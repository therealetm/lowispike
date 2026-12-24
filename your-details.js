/* your-details.js (Oct 22 2026, account UI step 1). Emmanuel: "It's way too difficult to change your personal data ... I'm looking
   for where to update my weight and I can't find it." One place, "Your details", one tap from the profile overview: the
   header's weight / age / type and the first tile open it. Rows grouped Body, About you, Goals, Health, Account; each row
   shows the current value and opens the editor that already owns that data (nothing moved out of storage, nothing deleted):
   Weight -> Weight journey with Add weight open and today's value filled in; Height and BMI -> Weight & BMI; name, photo,
   birthday, goals, look-out-for, type -> their one small screen of Edit profile (page-guide.js, since 24 Dec 2026); gender, PCOS, blood
   pressure log -> the About you panel; private health -> the Health panel; email and password -> the Account panel.
   A panel opened from here comes back here on Back. Full screen, one fixed header with a single Back button.
   API: window.LowiYourDetails = { open(), close(), isOpen(), rows(), go(id) } */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement;
    if (W.LowiYourDetails) return;
    const T = {
        en: { life: 'Tree of Life', lifeTree: 'Family tree', lifeTreeSub: 'Your family and friends', lifeWords: 'My last words', lifeWordsSub: 'Locked until you have passed away', title: 'Your details', back: 'Back', body: 'Body', about: 'About you', goals: 'Goals', health: 'Health', account: 'Account',
            weight: 'Weight', height: 'Height', bmi: 'BMI', journey: 'Weight journey', journeySub: 'Start date, goal and your line',
            photo: 'Photo', name: 'Name', bday: 'Birthday', mbti: 'Personality type', gender: 'Gender', goalsRow: 'Your goals',
            conds: 'Anything we should look out for?', bp: 'Blood pressure log', priv: 'Private health details', privSub: 'Cycle tips. Only on this phone',
            email: 'Email', pw: 'Password', pwSub: 'Change or reset it', order: 'Community order', orderSub: 'Which section opens first',
            notSet: 'Not set', add: 'Add', on: 'On', off: 'Off', none: 'None of these', noAcct: 'Not saved to an account yet', set: 'Set',
            f: 'Woman', m: 'Man', n: 'Non-binary', x: 'Prefer not to say', hint: 'Tap a line to change it.', addW: 'Add weight', tile: 'Your details', tileSub: 'Weight, name, health', yrs: '{n} years' },
        de: { life: 'Baum des Lebens', lifeTree: 'Familienbaum', lifeTreeSub: 'Deine Familie und Freunde', lifeWords: 'Meine letzten Worte', lifeWordsSub: 'Verschlossen, bis du gestorben bist', title: 'Deine Daten', back: 'Zurück', body: 'Körper', about: 'Über dich', goals: 'Ziele', health: 'Gesundheit', account: 'Konto',
            weight: 'Gewicht', height: 'Größe', bmi: 'BMI', journey: 'Gewichtsreise', journeySub: 'Startdatum, Ziel und deine Linie',
            photo: 'Foto', name: 'Name', bday: 'Geburtstag', mbti: 'Persönlichkeitstyp', gender: 'Geschlecht', goalsRow: 'Deine Ziele',
            conds: 'Sollen wir auf etwas achten?', bp: 'Blutdruck-Log', priv: 'Private Gesundheitsdaten', privSub: 'Zyklus-Tipps. Nur auf diesem Handy',
            email: 'E-Mail', pw: 'Passwort', pwSub: 'Ändern oder zurücksetzen', order: 'Community-Reihenfolge', orderSub: 'Welcher Bereich zuerst öffnet',
            notSet: 'Nicht angegeben', add: 'Hinzufügen', on: 'An', off: 'Aus', none: 'Nichts davon', noAcct: 'Noch nicht in einem Konto gespeichert', set: 'Gesetzt',
            f: 'Frau', m: 'Mann', n: 'Nichtbinär', x: 'Keine Angabe', hint: 'Tippe auf eine Zeile, um sie zu ändern.', addW: 'Gewicht eintragen', tile: 'Deine Daten', tileSub: 'Gewicht, Name, Gesundheit', yrs: '{n} Jahre' },
        es: { life: 'Árbol de la vida', lifeTree: 'Árbol familiar', lifeTreeSub: 'Tu familia y tus amigos', lifeWords: 'Mis últimas palabras', lifeWordsSub: 'Cerradas hasta que hayas fallecido', title: 'Tus datos', back: 'Atrás', body: 'Cuerpo', about: 'Sobre ti', goals: 'Objetivos', health: 'Salud', account: 'Cuenta',
            weight: 'Peso', height: 'Altura', bmi: 'IMC', journey: 'Tu camino de peso', journeySub: 'Fecha de inicio, meta y tu línea',
            photo: 'Foto', name: 'Nombre', bday: 'Cumpleaños', mbti: 'Tipo de personalidad', gender: 'Género', goalsRow: 'Tus objetivos',
            conds: '¿Algo que debamos tener en cuenta?', bp: 'Registro de presión', priv: 'Datos de salud privados', privSub: 'Consejos del ciclo. Solo en este móvil',
            email: 'Correo', pw: 'Contraseña', pwSub: 'Cámbiala o restablécela', order: 'Orden de Comunidad', orderSub: 'Qué sección se abre primero',
            notSet: 'Sin indicar', add: 'Añadir', on: 'Sí', off: 'No', none: 'Nada de esto', noAcct: 'Aún no guardado en una cuenta', set: 'Indicado',
            f: 'Mujer', m: 'Hombre', n: 'No binario', x: 'Prefiero no decirlo', hint: 'Toca una línea para cambiarla.', addW: 'Añadir peso', tile: 'Tus datos', tileSub: 'Peso, nombre, salud', yrs: '{n} años' }
    };
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && LowiLang.get && LowiLang.get()) || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const tr = (k, v) => { let s = (T[lang()] || T.en)[k]; if (s === undefined) s = T.en[k] !== undefined ? T.en[k] : k; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const num = n => { const s = String(Math.round(n * 10) / 10); return lang() === 'en' ? s : s.replace('.', ','); };
    const R2 = () => W.LowiR2 || null;
    const S = () => { try { const r = R2(); return (r && r.S && r.S()) || null; } catch (e) { return null; } };
    const sv = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const IC = { back: sv('<path d="M15 5l-7 7 7 7"/>'), chev: sv('<path d="M9 5l7 7-7 7"/>') };

    /* ---- current values ---- */
    const loc = x => { try { return (W.LowiLang && LowiLang.t) ? LowiLang.t(x) : x; } catch (e) { return x; } };
    /* Oct 25: own entries typed at "I want" / "Anything we should look out for?" (own-entries.js, S.health.own, this phone only) */
    function ownOf(h) { const note = h && typeof h.condNote === 'string' ? h.condNote.trim() : ''; try { return W.LowiOwnEntries ? W.LowiOwnEntries.fold(h) : { goals: [], conds: [], left: note }; } catch (e) { return { goals: [], conds: [], left: note }; } }
    function tagLabel(k) { try { if (W.LowiTags && LowiTags.label) { const x = LowiTags.label(k); if (x) return loc(x); } const L = W.LowiTags, all = (L.goals || []).concat(L.conds || []), x = all.find(t => t[0] === k); return x ? loc(x[1]) : k; } catch (e) { return k; } }
    function isCond(k) { try { return !!(W.LowiTags && LowiTags.isCond && LowiTags.isCond(k)); } catch (e) { return false; } }
    function age(b) { const d = new Date(b + 'T12:00:00'); if (!b || isNaN(d)) return null; const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; }
    function weightKg(s) { const h = (s && s.health) || {}; const w = parseFloat(String(h.weight == null ? '' : h.weight).replace(',', '.')); return Number.isFinite(w) && w > 0 ? w : null; }
    function mbti() { try { const f = W.LowiFood; return (f && f.state && (f.state() || {}).mbti) || (f && f.meP && (f.meP() || {}).t) || ''; } catch (e) { return ''; } }
    function rows() {
        const s = S() || {}, u = s.user || {}, h = s.health || {}, kg = weightKg(s), cm = parseFloat(h.heightCm) || null;
        const unitLb = (() => { try { return LowiWeightJourney.core.journey(s).unit === 'lb'; } catch (e) { return false; } })();
        const wTxt = kg ? (unitLb ? num(kg * 2.2046226) + ' lb' : num(kg) + ' kg') : '';
        const bmi = kg && cm ? kg / Math.pow(cm / 100, 2) : null;
        const tags = Array.isArray(u.tags) ? u.tags : [], goals = tags.filter(t => !isCond(t)), conds = tags.filter(isCond);
        const a = age(u.bday); let bd = ''; if (u.bday) { try { bd = new Date(u.bday + 'T12:00:00').toLocaleDateString(lang() === 'de' ? 'de-DE' : lang() === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { bd = u.bday; } if (a != null) bd += ' · ' + tr('yrs', { n: a }); }
        let em = ''; try { em = (R2() && R2().email && R2().email()) || ''; } catch (e) { }
        return [
            ['body', [
                { id: 'weight', label: tr('weight'), val: wTxt, big: true },
                { id: 'height', label: tr('height'), val: cm ? Math.round(cm) + ' cm' : '' },
                { id: 'bmi', label: tr('bmi'), val: bmi ? num(bmi) : '' },
                { id: 'journey', label: tr('journey'), val: tr('journeySub'), sub: true }]],
            ['about', [
                { id: 'photo', label: tr('photo'), val: u.avatar ? tr('set') : '', photo: u.avatar || '' },
                { id: 'name', label: tr('name'), val: u.name || '' },
                { id: 'bday', label: tr('bday'), val: bd },
                { id: 'mbti', label: tr('mbti'), val: mbti() },
                { id: 'gender', label: tr('gender'), val: /^[fmnx]$/.test(u.gender || '') ? tr(u.gender) : '' }]],
            /* 29 Nov 2026 (Emmanuel: "I want to turn the tree into a family tree app ... the last message"): life-tree.js */
            ['life', [
                { id: 'lifeTree', label: tr('lifeTree'), val: tr('lifeTreeSub'), sub: true },
                { id: 'lifeWords', label: tr('lifeWords'), val: tr('lifeWordsSub'), sub: true }]],
            ['goals', [{ id: 'goals', label: tr('goalsRow'), val: goals.map(tagLabel).concat(ownOf(h).goals).join(', ') }]],   /* Oct 25: own entries too */
            ['health', [
                { id: 'conds', label: tr('conds'), val: (() => { const list = conds.map(tagLabel).concat(ownOf(h).conds), left = ownOf(h).left; if (left) list.push(left); return list.length ? list.join(', ') : u.noCond ? tr('none') : ''; })() },  /* Oct 23 own note, Oct 25 folded into the own chips (ownOf(h).left = what did not fit); this phone only */
                { id: 'bp', label: tr('bp'), val: h.bpOff ? tr('off') : tr('on') },
                { id: 'private', label: tr('priv'), val: tr('privSub'), sub: true }]],
            ['account', [
                { id: 'email', label: tr('email'), val: em || tr('noAcct') },
                { id: 'password', label: tr('pw'), val: em ? tr('pwSub') : '', sub: true, hide: !em },
                { id: 'order', label: tr('order'), val: tr('orderSub'), sub: true }]]
        ].filter(g => g[0] !== 'life' || W.LowiLifeTree);   /* no Tree of Life module, no empty section */
    }
    /* 13 Dec 2026 (Emmanuel: "when I set my profile from male to female, I should be able to see the period thingy ... I don't see it
       anywhere"): Gender is chosen right here, under its row (it used to jump into the Community profile, where the choice sat far down);
       Woman, Non-binary or Prefer not to say shows Period in the Fasting widget at once. The Blood pressure log switches here too. */
    let gOpen = false;
    function genderPick() {
        let g = ''; try { g = ((W.LowiR2 && LowiR2.S && LowiR2.S()) || {}).user.gender || ''; } catch (e) { }
        return '<div class="yd-gpick" role="group" aria-label="' + esc(tr('gender')) + '">' + ['f', 'm', 'n', 'x'].map(k => '<button type="button" class="yd-gchip' + (g === k ? ' on' : '') + '" data-yd-g="' + k + '" aria-pressed="' + (g === k) + '">' + esc(tr(k)) + '</button>').join('') + '</div>';
    }
    function rowHTML(r) {
        if (r.hide) return '';
        if (r.id === 'gender') return rowHTML(Object.assign({}, r, { id: 'genderPick' })).replace('data-yd-go="genderPick"', 'data-yd-go="gender" aria-expanded="' + gOpen + '"') + (gOpen ? genderPick() : '');
        const empty = !r.val;
        const pic = r.photo ? '<img class="yd-pic" src="' + esc(r.photo) + '" alt="">' : '';
        /* descriptive rows put their line under the label, so long German / Spanish labels never get cut on a 320 px phone */
        if (r.sub) return '<button type="button" class="yd-row yd-sub" data-yd-go="' + r.id + '"><span class="yd-l">' + esc(r.label) + '<small class="yd-s">' + esc(r.val) + '</small></span>' + IC.chev + '</button>';
        return '<button type="button" class="yd-row' + (r.big ? ' yd-big' : '') + (empty ? ' yd-empty' : '') + '" data-yd-go="' + r.id + '"><span class="yd-l">' + esc(r.label) + '</span>' +
            '<span class="yd-v">' + pic + esc(empty ? tr('add') : r.val) + '</span>' + IC.chev + '</button>';
    }
    function bodyHTML() {
        return '<p class="yd-hint">' + esc(tr('hint')) + '</p>' + rows().map(g => '<section class="yd-sec yd-s-' + g[0] + '"><h3>' + esc(tr(g[0])) + '</h3><div class="yd-card">' + g[1].map(rowHTML).join('') + '</div></section>').join('');
    }

    /* ---- the sheet ---- */
    let ov = null, back = null, sig = '', timer = 0, reopen = '', done = null;
    /* Oct 29 2026 settings hub: opened from the one settings page (open({ onDone })), closing Your details goes back there, also
       after a detour through one of its Profile parts (Back from Profile first, then the settings page) */
    function closeUser() {
        close(); const f = done; done = null; if (typeof f !== 'function') return;
        let tab = ''; try { tab = W.LowiHost && LowiHost.tab ? LowiHost.tab() : ''; } catch (e) { }
        if (tab === 'profile') { try { if (W.LowiSections && typeof LowiSections.close === 'function') LowiSections.close(); } catch (e) { } setTimeout(() => { try { f(); } catch (e) { } }, 160); return; }
        try { f(); } catch (e) { }
    }
    function render() { if (!ov) return; const html = bodyHTML() + '|' + lang(); if (html === sig) return; sig = html; ov.querySelector('.yd-ht').textContent = tr('title'); const b = ov.querySelector('.yd-back'); b.setAttribute('aria-label', tr('back')); b.querySelector('span').textContent = tr('back'); const sc = ov.querySelector('.yd-body'), top = sc.scrollTop; sc.innerHTML = bodyHTML(); sc.scrollTop = top; }
    function open(opts) {
        if (opts && typeof opts.onDone === 'function') done = opts.onDone;
        if (ov) { render(); return true; }
        back = D.activeElement; sig = '';
        ov = D.createElement('div'); ov.id = 'ydOv'; ov.className = 'yd-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'ydTitle'); ov.setAttribute('data-noi18n', ''); ov.setAttribute('lang', lang());
        ov.innerHTML = '<header class="yd-head"><button type="button" class="yd-back" data-yd-x data-sfx="close">' + IC.back + '<span></span></button><h2 class="yd-ht" id="ydTitle"></h2></header><div class="yd-body"></div>';
        D.body.appendChild(ov); H.classList.add('yd-on'); render();
        ov.addEventListener('click', e => { const t = e.target; if (t.closest('[data-yd-x]')) { e.preventDefault(); closeUser(); return; } const g = t.closest('[data-yd-go]'); if (g) { e.preventDefault(); go(g.getAttribute('data-yd-go')); return; } const gc = t.closest('[data-yd-g]'); if (gc) { e.preventDefault(); setGender(gc.getAttribute('data-yd-g')); } });
        clearInterval(timer); timer = setInterval(render, 900);
        try { ov.querySelector('.yd-back').focus({ preventScroll: true }); } catch (e) { }
        return true;
    }
    /* the profile's own handler (index.html H.gender: saves, takes PCOS away for men, repaints) does the writing */
    function setGender(k) {
        if (!/^[fmnx]$/.test(k)) return;
        const b = D.createElement('button'); b.type = 'button'; b.setAttribute('data-r3a', 'gender'); b.setAttribute('data-v', k); b.style.display = 'none'; D.body.appendChild(b); b.click(); b.remove();
        try { const S2 = W.LowiR2 && LowiR2.S && LowiR2.S(); if (S2 && S2.user && S2.user.gender !== k) { S2.user.gender = k; if (W.LowiR2.save) LowiR2.save(); } } catch (e) { }
        try { if (W.LowiCycleDoor && LowiCycleDoor.paint) LowiCycleDoor.paint(); } catch (e) { }
        try { W.dispatchEvent(new CustomEvent('lowi:state')); } catch (e) { }
        gOpen = false; sig = ''; render();
    }
    function close() {
        if (!ov) return; gOpen = false; const el = ov; ov = null; clearInterval(timer); H.classList.remove('yd-on');
        el.classList.add('yd-out'); setTimeout(() => el.remove(), 170);
        try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { }
    }
    /* click a hidden control so the owner's own handler runs (same trick index.html uses for the MBTI picker) */
    function fake(attr, v) { const b = D.createElement('button'); b.type = 'button'; b.setAttribute(attr, v); b.style.display = 'none'; D.body.appendChild(b); b.click(); b.remove(); }
    /* 24 Dec 2026 (one profile editor): each of these rows opens its ONE small screen (page-guide.js); the long Edit profile form
       they used to scroll into is gone. Back and Save come back here. */
    function screen(view) { try { if (W.LowiR2 && LowiR2.editProfile) return LowiR2.editProfile(view); } catch (e) { } return false; }
    function panel(k) {
        close(); reopen = k;
        try { if (W.LowiHost && LowiHost.tab && LowiHost.tab() !== 'profile' && typeof W.goTab === 'function') goTab('profile'); } catch (e) { }
        setTimeout(() => { try { W.LowiG2E && LowiG2E.open(k); } catch (e) { } }, 60);
    }
    function go(id) {
        switch (id) {
            case 'weight': if (W.LowiWeightJourney) LowiWeightJourney.open({ add: true }); else if (W.LowiBodyStats) LowiBodyStats.open(); return;
            case 'journey': if (W.LowiWeightJourney) LowiWeightJourney.open(); return;
            case 'height': case 'bmi': if (W.LowiBodyStats) LowiBodyStats.open(); return;
            case 'photo': case 'name': screen('me'); return;
            case 'bday': screen('bday'); return;
            case 'goals': screen('goals'); return;
            case 'conds': screen('health'); return;
            case 'mbti': if (!screen('mbti')) fake('data-r5', 'mbti-pick'); return; /* not data-r5=mbti: without data-v that one clears the type */
            case 'gender': gOpen = !gOpen; sig = ''; render(); return;
            case 'bp': fake('data-r3a', 'bpon'); sig = ''; setTimeout(render, 60); return;
            case 'order': panel('about'); return;
            case 'private': panel('health'); return;
            case 'email': case 'password': panel('acct'); return;
            case 'lifeTree': if (W.LowiLifeTree) LowiLifeTree.open({ tab: 'tree' }); return;
            case 'lifeWords': if (W.LowiLifeTree) LowiLifeTree.open({ tab: 'words' }); return;
        }
    }
    /* Back on a panel opened from here comes back to Your details */
    try { new MutationObserver(() => { if (reopen && !H.classList.contains('g2e-open')) { const was = reopen; reopen = ''; let tab = 'profile'; try { tab = W.LowiHost && LowiHost.tab ? LowiHost.tab() : 'profile'; } catch (e) { } if (tab === 'profile' && was) open(); } else if (reopen && H.getAttribute('data-g2e-k') && H.getAttribute('data-g2e-k') !== reopen) reopen = ''; }).observe(H, { attributes: true, attributeFilter: ['class', 'data-g2e-k'] }); } catch (e) { }
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && ov && !D.querySelector('.r2-ov.on:not(.off), #wjOv, .bs-ov')) closeUser(); });
    /* entry points: the header chips / Your details button / tile ([data-yd]) */
    D.addEventListener('click', e => {
        const t = e.target && e.target.closest && e.target.closest('[data-yd]'); if (!t || (ov && ov.contains(t))) return;
        e.preventDefault(); e.stopPropagation();
        const v = t.getAttribute('data-yd'); done = null; if (v === 'weight') go('weight'); else open();
    }, true);
    /* leaving Profile closes it */
    D.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#tabbar .tb')) { done = null; if (ov) close(); } }, true);
    W.LowiYourDetails = { open, close, isOpen: () => !!ov, rows, go, tr, _t: T };
})();
