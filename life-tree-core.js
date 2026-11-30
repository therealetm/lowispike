/* life-tree-core.js (29 Nov 2026): the pure rules of the Tree of Life (life-tree.js draws it). No DOM, no storage.
   Emmanuel: "a family tree app, inside of our app ... ours is better because people don't really think about death ... the last
   message ... how they want to be buried ... where ... how they want to be remembered" and "if the one person activates the button,
   and the person hasn't deactivated the button ... within 7 days, then the video still gets sent out".
   The release rule itself lives on the server (supabase/proposals/life_tree_20261129.sql legacy_release_at); WAIT_ONE / WAIT_TWO
   only say it in words. */
(function (root) {
    'use strict';
    const WAIT_ONE = 7, WAIT_TWO = 2; /* days: one keeper's report / after a second keeper's report */
    const MAX_FILE = 52428800;        /* 50 MB, the bucket's limit */

    /* relations. 30 Nov 2026 (Emmanuel: "I don't like how it's being lazy, uncle or aunt, sister or brother. No, everyone gets their own
       title. Mom, dad, sister, brother, like a family tree is supposed to be"): one title per person. Each entry:
       [id, generation (+ younger, - older, 0 your own row; 9 friend), [EN, DE, ES], up, down, sex, group, legacy].
       up / down is the path from you in the family (up to a shared ancestor, then down): mother = 1/0, sister = 1/1, aunt = 2/1,
       cousin = 2/2, niece = 1/2; it lets joined trees say how someone in a relative's tree is related to you (compose()).
       group sorts the choices on the screen; legacy entries (the first, gender-free words) stay readable for old rows but are no
       longer offered. */
    const REL = [
        ['mother', -1, ['Mom', 'Mama', 'Mamá'], 1, 0, 'f', 'up'], ['father', -1, ['Dad', 'Papa', 'Papá'], 1, 0, 'm', 'up'],
        ['stepmother', -1, ['Stepmom', 'Stiefmutter', 'Madrastra'], 1, 0, 'f', 'up'], ['stepfather', -1, ['Stepdad', 'Stiefvater', 'Padrastro'], 1, 0, 'm', 'up'],
        ['grandmother', -2, ['Grandma', 'Oma', 'Abuela'], 2, 0, 'f', 'up'], ['grandfather', -2, ['Grandpa', 'Opa', 'Abuelo'], 2, 0, 'm', 'up'],
        ['great_grandmother', -3, ['Great-grandma', 'Uroma', 'Bisabuela'], 3, 0, 'f', 'up'], ['great_grandfather', -3, ['Great-grandpa', 'Uropa', 'Bisabuelo'], 3, 0, 'm', 'up'],
        ['great_great_grandmother', -4, ['Great-great-grandma', 'Ururoma', 'Tatarabuela'], 4, 0, 'f', 'up'], ['great_great_grandfather', -4, ['Great-great-grandpa', 'Ururopa', 'Tatarabuelo'], 4, 0, 'm', 'up'],
        ['aunt', -1, ['Aunt', 'Tante', 'Tía'], 2, 1, 'f', 'up'], ['uncle', -1, ['Uncle', 'Onkel', 'Tío'], 2, 1, 'm', 'up'],
        ['mother_in_law', -1, ['Mother-in-law', 'Schwiegermutter', 'Suegra'], 1, 0, 'f', 'inlaw'], ['father_in_law', -1, ['Father-in-law', 'Schwiegervater', 'Suegro'], 1, 0, 'm', 'inlaw'],
        ['wife', 0, ['Wife', 'Ehefrau', 'Esposa'], 0, 0, 'f', 'side'], ['husband', 0, ['Husband', 'Ehemann', 'Esposo'], 0, 0, 'm', 'side'], ['partner', 0, ['Partner', 'Partner', 'Pareja'], 0, 0, '', 'side'],
        ['sister', 0, ['Sister', 'Schwester', 'Hermana'], 1, 1, 'f', 'side'], ['brother', 0, ['Brother', 'Bruder', 'Hermano'], 1, 1, 'm', 'side'],
        ['half_sister', 0, ['Half-sister', 'Halbschwester', 'Media hermana'], 1, 1, 'f', 'side'], ['half_brother', 0, ['Half-brother', 'Halbbruder', 'Medio hermano'], 1, 1, 'm', 'side'],
        ['stepsister', 0, ['Stepsister', 'Stiefschwester', 'Hermanastra'], 1, 1, 'f', 'side'], ['stepbrother', 0, ['Stepbrother', 'Stiefbruder', 'Hermanastro'], 1, 1, 'm', 'side'],
        ['cousin_f', 0, ['Cousin (she)', 'Cousine', 'Prima'], 2, 2, 'f', 'side'], ['cousin', 0, ['Cousin (he)', 'Cousin', 'Primo'], 2, 2, 'm', 'side'],
        ['sister_in_law', 0, ['Sister-in-law', 'Schwägerin', 'Cuñada'], 1, 1, 'f', 'inlaw'], ['brother_in_law', 0, ['Brother-in-law', 'Schwager', 'Cuñado'], 1, 1, 'm', 'inlaw'],
        ['daughter', 1, ['Daughter', 'Tochter', 'Hija'], 0, 1, 'f', 'down'], ['son', 1, ['Son', 'Sohn', 'Hijo'], 0, 1, 'm', 'down'],
        ['stepdaughter', 1, ['Stepdaughter', 'Stieftochter', 'Hijastra'], 0, 1, 'f', 'down'], ['stepson', 1, ['Stepson', 'Stiefsohn', 'Hijastro'], 0, 1, 'm', 'down'],
        ['niece', 1, ['Niece', 'Nichte', 'Sobrina'], 1, 2, 'f', 'down'], ['nephew', 1, ['Nephew', 'Neffe', 'Sobrino'], 1, 2, 'm', 'down'],
        ['daughter_in_law', 1, ['Daughter-in-law', 'Schwiegertochter', 'Nuera'], 0, 1, 'f', 'inlaw'], ['son_in_law', 1, ['Son-in-law', 'Schwiegersohn', 'Yerno'], 0, 1, 'm', 'inlaw'],
        ['granddaughter', 2, ['Granddaughter', 'Enkelin', 'Nieta'], 0, 2, 'f', 'down'], ['grandson', 2, ['Grandson', 'Enkel', 'Nieto'], 0, 2, 'm', 'down'],
        ['great_granddaughter', 3, ['Great-granddaughter', 'Urenkelin', 'Bisnieta'], 0, 3, 'f', 'down'], ['great_grandson', 3, ['Great-grandson', 'Urenkel', 'Bisnieto'], 0, 3, 'm', 'down'],
        ['other_family', 0, ['Other family', 'Andere Familie', 'Otra familia'], -1, -1, '', 'other'],
        ['friend', 9, ['Friend', 'Freund oder Freundin', 'Amigo o amiga'], -1, -1, '', 'friend'],
        /* the first words (29 Nov 2026), kept for rows made with them */
        ['parent', -1, ['Parent', 'Elternteil', 'Padre o madre'], 1, 0, '', 'up', 1], ['child', 1, ['Child', 'Kind', 'Hijo o hija'], 0, 1, '', 'down', 1],
        ['sibling', 0, ['Brother or sister', 'Bruder oder Schwester', 'Hermano o hermana'], 1, 1, '', 'side', 1],
        ['grandparent', -2, ['Grandparent', 'Großelternteil', 'Abuelo o abuela'], 2, 0, '', 'up', 1], ['grandchild', 2, ['Grandchild', 'Enkelkind', 'Nieto o nieta'], 0, 2, '', 'down', 1],
        ['great_grandparent', -3, ['Great-grandparent', 'Urgroßelternteil', 'Bisabuelo o bisabuela'], 3, 0, '', 'up', 1],
        ['great_great_grandparent', -4, ['Great-great-grandparent', 'Ururgroßelternteil', 'Tatarabuelo o tatarabuela'], 4, 0, '', 'up', 1],
        ['great_grandchild', 3, ['Great-grandchild', 'Urenkelkind', 'Bisnieto o bisnieta'], 0, 3, '', 'down', 1],
        ['aunt_uncle', -1, ['Aunt or uncle', 'Tante oder Onkel', 'Tío o tía'], 2, 1, '', 'up', 1], ['niece_nephew', 1, ['Niece or nephew', 'Nichte oder Neffe', 'Sobrino o sobrina'], 1, 2, '', 'down', 1]
    ];
    /* the title shown on the tree (the choice list may say more, like "Cousin (she)") */
    const SHOWN = { cousin_f: ['Cousin', 'Cousine', 'Prima'], cousin: ['Cousin', 'Cousin', 'Primo'] };
    const GROUPS = [['up', ['Parents and grandparents', 'Eltern und Großeltern', 'Padres y abuelos']], ['side', ['Partner, brothers, sisters, cousins', 'Partner, Geschwister, Cousins', 'Pareja, hermanos, primos']],
        ['down', ['Children and grandchildren', 'Kinder und Enkel', 'Hijos y nietos']], ['inlaw', ['In-laws', 'Angeheiratet', 'Familia política']], ['other', ['Other', 'Andere', 'Otros']]];
    const relOf = id => REL.find(x => x[0] === id) || null;
    /* how someone in a relative's tree is related to you: you -> X is a, X -> Y is b. Returns a relation id, or '' when the family
       words run out (then the screen says "Mayfall's mother" instead, which is always true). */
    function compose(a, b) {
        const A = relOf(a), B = relOf(b);
        if (!A || !B || A[3] < 0 || B[3] < 0 || A[6] === 'inlaw' || B[6] === 'inlaw') return '';
        if (A[0] === 'wife' || A[0] === 'husband' || A[0] === 'partner') { /* my partner's child is my stepchild, the rest are in-laws */
            if (B[3] === 0 && B[4] === 1) return B[5] === 'f' ? 'stepdaughter' : B[5] === 'm' ? 'stepson' : 'child';
            if (B[3] === 1 && B[4] === 0) return B[5] === 'f' ? 'mother_in_law' : B[5] === 'm' ? 'father_in_law' : '';
            if (B[3] === 1 && B[4] === 1) return B[5] === 'f' ? 'sister_in_law' : B[5] === 'm' ? 'brother_in_law' : '';
            return '';
        }
        if (B[0] === 'wife' || B[0] === 'husband' || B[0] === 'partner') { /* the partner of my mother is my stepparent, of my child an in-law */
            if (A[3] === 1 && A[4] === 0) return B[5] === 'f' ? 'stepmother' : B[5] === 'm' ? 'stepfather' : '';
            if (A[3] === 0 && A[4] === 1) return B[5] === 'f' ? 'daughter_in_law' : B[5] === 'm' ? 'son_in_law' : '';
            if (A[3] === 1 && A[4] === 1) return B[5] === 'f' ? 'sister_in_law' : B[5] === 'm' ? 'brother_in_law' : '';
            return '';
        }
        let u, d;
        if (A[4] === 0) { u = A[3] + B[3]; d = B[4]; }
        else if (B[3] <= A[4]) { u = A[3]; d = A[4] - B[3] + B[4]; }
        else { u = A[3] + B[3] - A[4]; d = B[4]; }
        if (u === 0 && d === 0) return 'me';
        const sex = B[5];
        const hit = REL.find(r => r[3] === u && r[4] === d && r[5] === sex && !r[7] && r[6] !== 'inlaw' && !/^(step|half_)/.test(r[0]));
        if (hit) return hit[0];
        const any = REL.find(r => r[3] === u && r[4] === d && r[7]);
        return any ? any[0] : '';
    }
    /* the other way round: X calls me their cousin, so X is my cousin too (sex unknown until I choose) */
    function inverse(id) {
        const A = relOf(id); if (!A) return 'other_family';
        if (A[6] === 'friend') return 'friend';
        if (A[6] === 'side' && A[3] === 0) return 'partner';
        if (A[3] < 0 || A[6] === 'inlaw') return 'other_family';
        const hit = REL.find(r => r[3] === A[4] && r[4] === A[3] && r[7]);
        if (hit) return hit[0];
        return A[3] === 2 && A[4] === 2 ? 'cousin' : 'other_family';
    }
    const RELS = REL.map(r => r[0]);
    const genOf = rel => { const r = REL.find(x => x[0] === rel); return r ? r[1] : 0; };
    const relLabel = (rel, li) => { const r = REL.find(x => x[0] === rel); return r ? ((SHOWN[rel] || r[2])[li] || r[2][0]) : ''; };
    const choiceLabel = (rel, li) => { const r = relOf(rel); return r ? r[2][li] || r[2][0] : ''; };
    const offered = group => REL.filter(r => !r[7] && r[6] === group);

    /* the last wishes: one question at a time, a few big choices and room for your own words */
    const Q = [
        ['burial', ['How do you want to be laid to rest?', 'Wie möchtest du beigesetzt werden?', '¿Cómo quieres que te despidan?'],
            [['buried', 'Buried', 'Begraben', 'Enterrado'], ['cremated', 'Cremated', 'Eingeäschert', 'Incinerado'], ['water', 'Ashes into the water', 'Asche ins Wasser', 'Cenizas al agua'],
             ['nature', 'Ashes in nature', 'Asche in der Natur', 'Cenizas en la naturaleza'], ['family', 'My family decides', 'Meine Familie entscheidet', 'Que decida mi familia']]],
        ['place', ['Where?', 'Wo?', '¿Dónde?'], []],
        ['ceremony', ['What kind of farewell?', 'Was für ein Abschied?', '¿Qué tipo de despedida?'],
            [['faith', 'With my faith', 'Mit meinem Glauben', 'Con mi fe'], ['quiet', 'Small and quiet', 'Klein und still', 'Pequeña y tranquila'], ['party', 'A celebration of my life', 'Ein Fest für mein Leben', 'Una fiesta de mi vida'],
             ['family', 'My family decides', 'Meine Familie entscheidet', 'Que decida mi familia']]],
        ['money', ['How much money should it cost?', 'Wie viel Geld darf es kosten?', '¿Cuánto dinero debería costar?'],
            [['little', 'As little as possible', 'So wenig wie möglich', 'Lo menos posible'], ['normal', 'A normal amount', 'Ein normaler Betrag', 'Una cantidad normal'],
             ['saved', 'I saved money for it', 'Ich habe Geld dafür gespart', 'Ahorré dinero para ello'], ['family', 'My family decides', 'Meine Familie entscheidet', 'Que decida mi familia']]],
        ['music', ['Which music or songs?', 'Welche Musik oder Lieder?', '¿Qué música o canciones?'], []],
        ['remember', ['How do you want to be remembered?', 'Wie soll man sich an dich erinnern?', '¿Cómo quieres que te recuerden?'], []],
        ['donate', ['Organ donation?', 'Organspende?', '¿Donación de órganos?'],
            [['yes', 'Yes', 'Ja', 'Sí'], ['no', 'No', 'Nein', 'No'], ['family', 'My family decides', 'Meine Familie entscheidet', 'Que decida mi familia']]],
        ['care', ['Who should look after what?', 'Wer soll sich um was kümmern?', '¿Quién debe cuidar de qué?'], []],
        ['papers', ['Where are your papers and accounts?', 'Wo sind deine Papiere und Konten?', '¿Dónde están tus papeles y cuentas?'], []],
        ['other', ['Anything else?', 'Sonst noch etwas?', '¿Algo más?'], []]
    ];
    const QKEYS = Q.map(q => q[0]);
    const question = (k, li) => { const q = Q.find(x => x[0] === k); return q ? q[1][li] || q[1][0] : ''; };
    const choices = (k, li) => { const q = Q.find(x => x[0] === k); return q ? q[2].map(c => ({ id: c[0], label: c[1 + li] || c[1] })) : []; };
    /* a wish is stored as JSON in body: {c: choice id, t: own words} */
    function wishOf(body) { try { const j = JSON.parse(body || '{}'); return { c: typeof j.c === 'string' ? j.c.slice(0, 24) : '', t: typeof j.t === 'string' ? j.t.slice(0, 4000) : '' }; } catch (e) { return { c: '', t: String(body || '').slice(0, 4000) }; } }
    function wishBody(c, t) { return JSON.stringify({ c: String(c || '').slice(0, 24), t: String(t || '').trim().slice(0, 4000) }); }
    function wishText(k, body, li) {
        const w = wishOf(body), ch = choices(k, li).find(x => x.id === w.c);
        return [ch ? ch.label : '', w.t].filter(Boolean).join(' · ');
    }

    /* a tree person as the app keeps it */
    function clean(p) {
        if (!p || typeof p !== 'object') return null;
        const name = String(p.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
        if (!name || !RELS.includes(p.rel)) return null;
        const yr = v => { const n = parseInt(v, 10); return n >= 1600 && n <= 2100 ? n : null; };
        const person = typeof p.person === 'string' && /^[0-9a-f-]{36}$/i.test(p.person) ? p.person : null;
        return { id: String(p.id || ''), person, name, rel: p.rel, born: yr(p.born), died: yr(p.died), gone: !!(p.gone || yr(p.died)), keeper: !!(p.keeper && person), photo: typeof p.photo === 'string' && /^https:\/\//.test(p.photo) ? p.photo.slice(0, 600) : '' };
    }
    const years = p => p.born || p.died ? (p.born || '?') + (p.died ? '–' + p.died : '') : '';

    /* where everyone sits: rows from the grandchildren (top, the crown) down to the grandparents (the roots), you in the middle
       of your own row with your partner beside you; friends are the leaves above everything. w = width of the tree area. */
    function layout(list, w, o) {
        o = o || {};
        const size = o.size || 64, gap = o.gap || 14, rowH = o.rowH || 112, cols = Math.max(2, Math.floor((w - gap) / (size + gap)));
        const by = {}; (list || []).forEach(p => { const g = genOf(p.rel); (by[g] = by[g] || []).push(p); });
        const order = [9, 3, 2, 1, 0, -1, -2, -3, -4];
        const rows = []; /* {gen, items:[{p|me, x}], y} */
        order.forEach(g => {
            let items = (by[g] || []).slice();
            if (g === 0) {
                const partner = items.filter(p => p.rel === 'partner'), rest = items.filter(p => p.rel !== 'partner');
                const left = [], right = partner.slice();
                rest.forEach((p, i) => (i % 2 ? right : left).push(p));
                items = left.reverse().concat([{ me: true }], right);
            }
            if (!items.length) return;
            for (let i = 0; i < items.length; i += cols) rows.push({ gen: g, items: items.slice(i, i + cols) });
        });
        let y = size / 2 + 26;
        rows.forEach(r => {
            const n = r.items.length, span = n * size + (n - 1) * gap, x0 = (w - span) / 2 + size / 2;
            r.y = y; r.items = r.items.map((it, i) => ({ p: it.me ? null : it, me: !!it.me, x: Math.round(x0 + i * (size + gap)), y }));
            y += rowH;
        });
        const meRow = rows.find(r => r.gen === 0) || null;
        return { rows, h: Math.round(y - rowH + size / 2 + 74), size, trunkX: Math.round(w / 2), meY: meRow ? meRow.y : null };
    }

    /* the words around the report, for the keeper and the owner */
    function waitText(li) {
        return [
            'When a keeper tells LOWiSPIKE you passed away, you get a message first. If you do not tap I\'m still here within ' + WAIT_ONE + ' days, your last words open for your tree. If two keepers tell us, they open after ' + WAIT_TWO + ' days.',
            'Wenn ein Bewahrer LOWiSPIKE sagt, dass du gestorben bist, bekommst du zuerst eine Nachricht. Tippst du nicht innerhalb von ' + WAIT_ONE + ' Tagen auf Ich bin noch da, öffnen sich deine letzten Worte für deinen Baum. Sagen es zwei Bewahrer, öffnen sie sich nach ' + WAIT_TWO + ' Tagen.',
            'Cuando un guardián le dice a LOWiSPIKE que falleciste, primero recibes un mensaje. Si no tocas Sigo aquí en ' + WAIT_ONE + ' días, tus últimas palabras se abren para tu árbol. Si lo dicen dos guardianes, se abren a los ' + WAIT_TWO + ' días.'
        ][li] || '';
    }
    const fileOk = f => !!f && f.size > 0 && f.size <= MAX_FILE;
    const kindOfFile = t => /^video\//.test(t || '') ? 'video' : /^audio\//.test(t || '') ? 'audio' : /^image\//.test(t || '') ? 'image' : /pdf/.test(t || '') ? 'pdf' : 'file';

    /* 30 Nov 2026 (Emmanuel: "in My last words there should be our companion guiding us through ... with their voice, for someone who's
       80 years old ... so they don't have to read ... and even get some ideas, like calmly guide them ... almost like an angel"):
       what the companion says before each question, in the tutorial's recorded voices (tools/last-words-voice/build.py records
       last-words-voice/<lang>/<key>-<sayHash>.mp3 from exactly these words, so a changed sentence needs a new clip). */
    const GUIDE = {
        intro: ['Hello. I am here with you. Let us go through your wishes together, calmly, one question at a time. There is no right or wrong answer, and you can stop whenever you like. Everything stays locked until the day it is needed.',
            'Hallo. Ich bin bei dir. Lass uns deine Wünsche gemeinsam durchgehen, ganz in Ruhe, eine Frage nach der anderen. Es gibt kein Richtig oder Falsch, und du kannst jederzeit aufhören. Alles bleibt verschlossen, bis es gebraucht wird.',
            'Hola. Estoy aquí contigo. Vamos a repasar tus deseos juntos, con calma, una pregunta cada vez. No hay respuestas buenas ni malas, y puedes parar cuando quieras. Todo queda cerrado hasta el día en que haga falta.'],
        burial: ['First: how would you like to be laid to rest? Some people want to be buried, some cremated. Others want their ashes in the sea or in nature. You can also let your family decide.',
            'Zuerst: Wie möchtest du beigesetzt werden? Manche möchten begraben werden, manche eingeäschert. Andere wünschen sich ihre Asche im Meer oder in der Natur. Du kannst es auch deiner Familie überlassen.',
            'Primero: ¿cómo te gustaría que te despidieran? Algunas personas quieren ser enterradas, otras incineradas. Otras quieren sus cenizas en el mar o en la naturaleza. También puedes dejar que decida tu familia.'],
        place: ['Where would you like that to be? Maybe where you grew up, a cemetery near your family, or a place you loved. Just say it in your own words.',
            'Wo soll das sein? Vielleicht dort, wo du aufgewachsen bist, auf einem Friedhof nahe deiner Familie, oder an einem Ort, den du geliebt hast. Sag es einfach in deinen eigenen Worten.',
            '¿Dónde te gustaría que fuera? Quizá donde creciste, en un cementerio cerca de tu familia o en un lugar que amaste. Dilo con tus propias palabras.'],
        ceremony: ['What kind of farewell feels right to you? With your faith, small and quiet, or a celebration of your life. Or your family decides.',
            'Welcher Abschied fühlt sich richtig an? Mit deinem Glauben, klein und still, oder ein Fest für dein Leben. Oder deine Familie entscheidet.',
            '¿Qué tipo de despedida te parece bien? Con tu fe, pequeña y tranquila, o una fiesta de tu vida. O que decida tu familia.'],
        money: ['How much should it cost? Some people say: as little as possible. Some have saved money for it. Saying it takes a weight off your family.',
            'Wie viel darf es kosten? Manche sagen: so wenig wie möglich. Manche haben dafür gespart. Wenn du es sagst, nimmt das deiner Familie eine Last ab.',
            '¿Cuánto debería costar? Algunas personas dicen: lo menos posible. Otras han ahorrado para ello. Decirlo le quita un peso a tu familia.'],
        music: ['Which music or songs would you like to be played? Maybe a song from your wedding, a hymn, or a song that always made you dance.',
            'Welche Musik oder welche Lieder sollen gespielt werden? Vielleicht ein Lied von deiner Hochzeit, ein Kirchenlied oder ein Lied, bei dem du immer getanzt hast.',
            '¿Qué música o canciones te gustaría que sonaran? Quizá una canción de tu boda, un himno o una canción con la que siempre bailabas.'],
        remember: ['How would you like to be remembered? Think of what should make people smile when they think of you: a story, a habit, something you always say.',
            'Wie soll man sich an dich erinnern? Denk daran, worüber die Menschen lächeln sollen, wenn sie an dich denken: eine Geschichte, eine Angewohnheit, ein Spruch von dir.',
            '¿Cómo te gustaría que te recordaran? Piensa en lo que debería hacer sonreír a la gente cuando piense en ti: una historia, una costumbre, una frase tuya.'],
        donate: ['Would you like to donate your organs? Yes, no, or your family decides. Whatever you choose is right.',
            'Möchtest du deine Organe spenden? Ja, nein, oder deine Familie entscheidet. Was du auch wählst, es ist richtig.',
            '¿Te gustaría donar tus órganos? Sí, no, o que decida tu familia. Elijas lo que elijas, está bien.'],
        care: ['Who should look after what? Maybe your home, a pet, your plants or special things you own. Write down who should have them.',
            'Wer soll sich um was kümmern? Vielleicht um dein Zuhause, ein Haustier, deine Pflanzen oder besondere Dinge, die dir gehören. Schreib auf, wer sie bekommen soll.',
            '¿Quién debe cuidar de qué? Quizá de tu casa, una mascota, tus plantas o cosas especiales que tienes. Escribe quién debe quedárselas.'],
        papers: ['Where can your family find your papers and accounts? Please never write passwords here. Just say where they can be found, for example in a folder at home.',
            'Wo findet deine Familie deine Papiere und Konten? Bitte schreib hier nie Passwörter. Sag nur, wo man sie findet, zum Beispiel in einem Ordner zu Hause.',
            '¿Dónde puede encontrar tu familia tus papeles y cuentas? Por favor, nunca escribas contraseñas aquí. Di solo dónde encontrarlos, por ejemplo en una carpeta en casa.'],
        other: ['Is there anything else you want to say? A last wish, a thank you, or a few words for someone special.',
            'Möchtest du noch etwas sagen? Einen letzten Wunsch, ein Dankeschön oder ein paar Worte für einen besonderen Menschen.',
            '¿Quieres decir algo más? Un último deseo, un agradecimiento o unas palabras para alguien especial.'],
        outro: ['Thank you. Your wishes are saved and locked until they are needed. You can change them any time.',
            'Danke. Deine Wünsche sind gespeichert und verschlossen, bis sie gebraucht werden. Du kannst sie jederzeit ändern.',
            'Gracias. Tus deseos están guardados y cerrados hasta que hagan falta. Puedes cambiarlos cuando quieras.']
    };
    const GUIDE_KEYS = ['intro'].concat(QKEYS, ['outro']);
    const LANGS = ['en', 'de', 'es'];
    const sayHash = t => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
    const guideSay = (k, li) => (GUIDE[k] || [])[li] || (GUIDE[k] || [''])[0];
    const guideClip = (k, li) => 'last-words-voice/' + LANGS[li] + '/' + k + '-' + sayHash(guideSay(k, li)) + '.mp3';

    const api = { SHOWN, GROUPS, relOf, compose, inverse, choiceLabel, offered, GUIDE, GUIDE_KEYS, sayHash, guideSay, guideClip, WAIT_ONE, WAIT_TWO, MAX_FILE, REL, RELS, genOf, relLabel, Q, QKEYS, question, choices, wishOf, wishBody, wishText, clean, years, layout, waitText, fileOk, kindOfFile };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LowiLifeTreeCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
