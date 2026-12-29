/* life-tree.js (29 Nov 2026): the Tree of Life. Emmanuel: "I want to turn the tree into a family tree app, inside of our app ... you
   can select friends into your friends list or friends tree, but you can also have a family tree" and "people in the comfort of their
   solitude can go through questions how they want to be buried ... how they want to be remembered. Our app then secures this
   information until the person has actually died". Like Wakanda's and Avatar's tree of life.
   Three parts in one full screen:
   - Family tree: you on the trunk, children and grandchildren in the crown, parents and grandparents in the roots, friends as the
     leaves. People on LOWiSPIKE or anyone else (also family who already passed, with their years).
   - My last words: the wishes (one question at a time), messages, videos and files, and the keepers who may report your passing.
   - For me: what others left for you once it opened, and the people whose keeper you are (report a passing, or take it back).
   The server decides when words open (life_tree_20261129.sql); nothing here can open them early. Rules: life-tree-core.js.
   API: window.LowiLifeTree = { open({tab, add}), close(), isOpen(), ids(), refresh() } */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiLifeTree) return;
    const H = D.documentElement;
    const C = () => W.LowiLifeTreeCore;
    const li = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || H.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const S = {
        title: ['Tree of Life', 'Baum des Lebens', 'Árbol de la vida'],
        back: ['Back', 'Zurück', 'Atrás'],
        fromAcct: ['Birthday and passing come from their LOWiSPIKE account, you do not type them.', 'Geburtstag und Tod kommen aus ihrem LOWiSPIKE-Account, du tippst sie nicht ein.', 'El cumpleaños y el fallecimiento vienen de su cuenta de LOWiSPIKE, no los escribes.'],
        goneQ: ['Has passed away', 'Ist verstorben', 'Ha fallecido'],
        viaOf: ['{n}\'s {r}', '{r} von {n}', '{r} de {n}'],
        fromTree: ['From {n}\'s tree', 'Aus dem Baum von {n}', 'Del árbol de {n}'],
        fromTreeSub: ['{n} shares this part of the family with you. Only {n} can change it.', '{n} teilt diesen Teil der Familie mit dir. Nur {n} kann ihn ändern.', '{n} comparte contigo esta parte de la familia. Solo {n} puede cambiarla.'],
        askTitle: ['{n} added you to the family tree as {r}', '{n} hat dich als {r} zum Familienbaum hinzugefügt', '{n} te añadió al árbol familiar como {r}'],
        askSub: ['Join your trees? Then you both see each other\'s family. Your last words stay private.', 'Bäume verbinden? Dann seht ihr beide die Familie des anderen. Deine letzten Worte bleiben privat.', '¿Unir vuestros árboles? Así los dos veis la familia del otro. Tus últimas palabras siguen siendo privadas.'],
        join: ['Join our trees', 'Bäume verbinden', 'Unir los árboles'], notNow: ['Not now', 'Jetzt nicht', 'Ahora no'],
        asked: ['{n} is asked to join your trees.', '{n} wird gefragt, ob ihr eure Bäume verbindet.', 'Le preguntamos a {n} si quiere unir vuestros árboles.'],
        joinedWith: ['Joined trees', 'Verbundene Bäume', 'Árboles unidos'], unjoin: ['Separate', 'Trennen', 'Separar'],
        waiting: ['Waiting for an answer', 'Wartet auf Antwort', 'Esperando respuesta'],
        gTitle: ['Let {n} guide you', 'Lass dich von {n} begleiten', 'Deja que {n} te guíe'],
        gSub: ['{n} reads every question out loud and gives you ideas. Answer with a tap or in your own words.', '{n} liest dir jede Frage vor und gibt dir Ideen. Antworte mit einem Tipp oder in deinen eigenen Worten.', '{n} te lee cada pregunta en voz alta y te da ideas. Responde con un toque o con tus palabras.'],
        gStart: ['Start', 'Los geht\'s', 'Empezar'], gNext: ['Next', 'Weiter', 'Siguiente'], gSkip: ['Skip', 'Überspringen', 'Saltar'], gBack: ['Back', 'Zurück', 'Atrás'],
        gAgain: ['Listen again', 'Nochmal hören', 'Escuchar otra vez'], gOf: ['{a} of {b}', '{a} von {b}', '{a} de {b}'],
        gSound: ['Voice on or off', 'Stimme an oder aus', 'Voz sí o no'], gDone: ['Done', 'Fertig', 'Listo'],
        tTree: ['Family tree', 'Familienbaum', 'Árbol familiar'], tFriends: ['Friends tree', 'Freundesbaum', 'Árbol de amigos'],
        swapHint: ['Tap again for your {t}', 'Nochmal tippen für deinen {t}', 'Toca otra vez para tu {t}'],
        addFriend: ['Add a friend', 'Freund hinzufügen', 'Añadir a un amigo'],
        emptyFriends: ['Your friends tree is still empty. Add your friends.', 'Dein Freundesbaum ist noch leer. Füg deine Freunde hinzu.', 'Tu árbol de amigos aún está vacío. Añade a tus amigos.'],
        zoomHint: ['Pinch with two fingers to zoom. Tap Family tree again for your Friends tree.', 'Mit zwei Fingern zoomen. Tipp nochmal auf Familienbaum für deinen Freundesbaum.', 'Pellizca con dos dedos para hacer zoom. Toca Árbol familiar otra vez para tu árbol de amigos.'], tWords: ['My last words', 'Meine letzten Worte', 'Mis últimas palabras'], tMe: ['For me', 'Für mich', 'Para mí'],
        you: ['You', 'Du', 'Tú'],
        add: ['Add a person', 'Person hinzufügen', 'Añadir a alguien'],
        empty: ['Your family tree is still empty. Add your parents, grandparents, children and more.', 'Dein Familienbaum ist noch leer. Füg deine Eltern, Großeltern, Kinder und mehr hinzu.', 'Tu árbol familiar aún está vacío. Añade a tus padres, abuelos, hijos y más.'],
        signin: ['Sign in to keep your tree and your last words safe.', 'Melde dich an, damit dein Baum und deine letzten Worte sicher gespeichert sind.', 'Inicia sesión para guardar tu árbol y tus últimas palabras.'],
        offline: ['No connection. Try again in a moment.', 'Keine Verbindung. Versuch es gleich nochmal.', 'Sin conexión. Inténtalo de nuevo en un momento.'],
        who: ['Who do you want to add?', 'Wen möchtest du hinzufügen?', '¿A quién quieres añadir?'],
        search: ['Search by name', 'Nach Namen suchen', 'Buscar por nombre'],
        notApp: ['Someone not on LOWiSPIKE', 'Jemand ohne LOWiSPIKE', 'Alguien sin LOWiSPIKE'],
        notAppSub: ['Also family who already passed away', 'Auch Familie, die schon gestorben ist', 'También familia que ya falleció'],
        name: ['Name', 'Name', 'Nombre'], born: ['Born (year)', 'Geboren (Jahr)', 'Nació (año)'], died: ['Passed away (year)', 'Gestorben (Jahr)', 'Falleció (año)'],
        how: ['How is {n} related to you?', 'Wie ist {n} mit dir verwandt?', '¿Qué relación tiene {n} contigo?'],
        keeper: ['Keeper of my last words', 'Bewahrer meiner letzten Worte', 'Guardián de mis últimas palabras'],
        keeperSub: ['If you pass away, they can tell LOWiSPIKE. Then your last words reach your family. They get no message now.', 'Wenn du stirbst, können sie es LOWiSPIKE sagen. Dann erreichen deine letzten Worte deine Familie. Jetzt bekommen sie keine Nachricht.', 'Si falleces, pueden decírselo a LOWiSPIKE. Entonces tus últimas palabras llegan a tu familia. Ahora no reciben ningún mensaje.'],
        save: ['Save', 'Speichern', 'Guardar'], cancel: ['Cancel', 'Abbrechen', 'Cancelar'], done: ['Done', 'Fertig', 'Listo'],
        remove: ['Remove from my tree', 'Aus meinem Baum entfernen', 'Quitar de mi árbol'],
        profile: ['Open profile', 'Profil öffnen', 'Abrir perfil'],
        inTree: ['In your tree', 'In deinem Baum', 'En tu árbol'],
        addTree: ['Add to my tree', 'Zu meinem Baum', 'Añadir a mi árbol'],
        addTreeS: ['As family, a partner or a friend', 'Als Familie, Partner oder Freund', 'Como familia, pareja o amistad'],
        wordsIntro: ['Words for the people you love. They stay locked until you have passed away.', 'Worte für die Menschen, die du liebst. Sie bleiben verschlossen, bis du gestorben bist.', 'Palabras para quienes amas. Se quedan cerradas hasta que hayas fallecido.'],
        keepers: ['Your keepers', 'Deine Bewahrer', 'Tus guardianes'],
        noKeepers: ['Nobody can open your words yet. Pick at least one keeper from your tree.', 'Noch kann niemand deine Worte öffnen. Wähl mindestens einen Bewahrer aus deinem Baum.', 'Aún nadie puede abrir tus palabras. Elige al menos un guardián de tu árbol.'],
        pickKeepers: ['Choose keepers', 'Bewahrer wählen', 'Elegir guardianes'],
        noAppPeople: ['Keepers must be on LOWiSPIKE. Add someone from LOWiSPIKE to your tree first.', 'Bewahrer brauchen LOWiSPIKE. Füg zuerst jemanden von LOWiSPIKE zu deinem Baum hinzu.', 'Los guardianes deben estar en LOWiSPIKE. Primero añade a alguien de LOWiSPIKE a tu árbol.'],
        wishes: ['Your wishes', 'Deine Wünsche', 'Tus deseos'],
        msgs: ['Messages, videos and files', 'Nachrichten, Videos und Dateien', 'Mensajes, vídeos y archivos'],
        write: ['Write a message', 'Nachricht schreiben', 'Escribir un mensaje'], video: ['Record a video', 'Video aufnehmen', 'Grabar un vídeo'], file: ['Add a file or photo', 'Datei oder Foto hinzufügen', 'Añadir archivo o foto'],
        msgTitle: ['Title (optional)', 'Titel (optional)', 'Título (opcional)'], msgBody: ['Your message', 'Deine Nachricht', 'Tu mensaje'],
        to: ['For whom?', 'Für wen?', '¿Para quién?'], toAll: ['Everyone in my tree', 'Alle in meinem Baum', 'Todos en mi árbol'], toSome: ['Only these people', 'Nur diese Menschen', 'Solo estas personas'],
        toNote: ['Only people on LOWiSPIKE can open it.', 'Öffnen können es nur Menschen mit LOWiSPIKE.', 'Solo pueden abrirlo personas con LOWiSPIKE.'],
        ownWords: ['In your own words (optional)', 'In deinen eigenen Worten (optional)', 'Con tus palabras (opcional)'],
        papersNote: ['Never write passwords here. Say where they can be found.', 'Schreib hier nie Passwörter. Sag, wo man sie findet.', 'Nunca escribas contraseñas aquí. Di dónde encontrarlas.'],
        addAns: ['Add', 'Hinzufügen', 'Añadir'], del: ['Delete', 'Löschen', 'Eliminar'],
        tooBig: ['This file is bigger than 50 MB. Pick a shorter video or a smaller file.', 'Die Datei ist größer als 50 MB. Nimm ein kürzeres Video oder eine kleinere Datei.', 'El archivo pasa de 50 MB. Elige un vídeo más corto o un archivo más pequeño.'],
        uploading: ['Saving safely…', 'Wird sicher gespeichert…', 'Guardando de forma segura…'],
        saved: ['Saved. Locked until the day it is needed.', 'Gespeichert. Verschlossen bis zu dem Tag, an dem es gebraucht wird.', 'Guardado. Cerrado hasta el día en que haga falta.'],
        failed: ['That did not work. Try again.', 'Das hat nicht geklappt. Versuch es nochmal.', 'No funcionó. Inténtalo de nuevo.'],
        leftFor: ['Left for you', 'Für dich hinterlassen', 'Dejado para ti'],
        leftEmpty: ['Nothing here. When someone who loved you leaves words for you, you find them here.', 'Hier ist nichts. Wenn jemand, der dich geliebt hat, dir Worte hinterlässt, findest du sie hier.', 'Aquí no hay nada. Cuando alguien que te quiso te deje palabras, las encontrarás aquí.'],
        youKeep: ['You are the keeper for', 'Du bist Bewahrer für', 'Eres guardián de'],
        report: ['{n} has passed away', '{n} ist gestorben', '{n} ha fallecido'],
        sure: ['Are you sure?', 'Bist du sicher?', '¿Estás seguro?'],
        sureText: ['{n} gets a message first and can answer I\'m still here. If {n} does not answer within 7 days, the words open. If another keeper also tells us, they open after 2 days.', '{n} bekommt zuerst eine Nachricht und kann mit Ich bin noch da antworten. Antwortet {n} nicht innerhalb von 7 Tagen, öffnen sich die Worte. Sagt es noch ein Bewahrer, öffnen sie sich nach 2 Tagen.', '{n} recibe primero un mensaje y puede responder Sigo aquí. Si {n} no responde en 7 días, las palabras se abren. Si otro guardián también nos lo dice, se abren a los 2 días.'],
        yesReport: ['Yes, {n} has passed away', 'Ja, {n} ist gestorben', 'Sí, {n} ha fallecido'],
        reported: ['You told us. Opens on {d} unless {n} answers.', 'Du hast es uns gesagt. Öffnet sich am {d}, wenn {n} nicht antwortet.', 'Nos lo dijiste. Se abre el {d} si {n} no responde.'],
        takeBack: ['Take it back', 'Zurücknehmen', 'Retirar'],
        opened: ['Opened', 'Geöffnet', 'Abierto'],
        alarm: ['{b} told LOWiSPIKE that you passed away.', '{b} hat LOWiSPIKE gesagt, dass du gestorben bist.', '{b} le dijo a LOWiSPIKE que falleciste.'],
        alarmSub: ['If you are here, tap the button. Otherwise your last words open on {d}.', 'Wenn du da bist, tipp auf den Knopf. Sonst öffnen sich deine letzten Worte am {d}.', 'Si estás aquí, toca el botón. Si no, tus últimas palabras se abren el {d}.'],
        alive: ['I\'m still here', 'Ich bin noch da', 'Sigo aquí'],
        aliveDone: ['Good to have you. Nothing was opened.', 'Schön, dass du da bist. Es wurde nichts geöffnet.', 'Qué bien que sigas aquí. No se abrió nada.'],
        someone: ['Someone in your tree', 'Jemand aus deinem Baum', 'Alguien de tu árbol'],
        openFile: ['Open', 'Öffnen', 'Abrir'],
        voice: ['Voice', 'Stimme', 'Voz'], voiceT: ['A voice message', 'Eine Sprachnachricht', 'Un mensaje de voz'],
        voiceSub: ['Talk like a diary or your own little podcast. Tap the red button to start and again to stop. You can record as many as you like.', 'Sprich wie in ein Tagebuch oder deinen eigenen kleinen Podcast. Tipp auf den roten Knopf zum Starten und nochmal zum Stoppen. Du kannst so viele aufnehmen, wie du willst.', 'Habla como en un diario o tu propio pequeño podcast. Toca el botón rojo para empezar y otra vez para parar. Puedes grabar todos los que quieras.'],
        vStart: ['Start recording', 'Aufnahme starten', 'Empezar a grabar'], vStop: ['Stop recording', 'Aufnahme stoppen', 'Parar la grabación'], vAgain: ['Record again', 'Neu aufnehmen', 'Grabar otra vez'],
        vPlay: ['Play', 'Abspielen', 'Reproducir'], vPause: ['Stop', 'Stopp', 'Parar'],
        vNoMic: ['The microphone did not open. Allow the microphone for this app, then try again.', 'Das Mikrofon ging nicht auf. Erlaube das Mikrofon für diese App und versuch es nochmal.', 'El micrófono no se abrió. Permite el micrófono para esta app y vuelve a intentarlo.'],
        kVideo: ['Video', 'Video', 'Vídeo'], kAudio: ['Voice', 'Sprachnachricht', 'Voz'], kImage: ['Photo', 'Foto', 'Foto'], kPdf: ['Document', 'Dokument', 'Documento'], kFile: ['File', 'Datei', 'Archivo'],
        privacy: ['Only you can see this until it opens. LOWiSPIKE never shows it to anyone early.', 'Nur du siehst das, bis es sich öffnet. LOWiSPIKE zeigt es niemandem früher.', 'Solo tú lo ves hasta que se abra. LOWiSPIKE no se lo muestra a nadie antes.']
    };
    const tr = (k, v) => { let s = (S[k] || [k])[li()] || (S[k] || [k])[0]; if (v) Object.keys(v).forEach(n => { s = s.split('{' + n + '}').join(v[n]); }); return s; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const fmtDay = iso => { try { return new Date(iso).toLocaleDateString(['en-GB', 'de-DE', 'es-ES'][li()], { day: 'numeric', month: 'long' }); } catch (e) { return String(iso || '').slice(0, 10); } };
    const IC = {
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
        shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" fill="currentColor"/></svg>',
        lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1L19 8l-3-3L5 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
        cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 10l5-3v10l-5-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
        doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v5h5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-7M12 14l-4-3M12 14l4-3M12 10V6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        swap: '<svg class="tol-swap" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
        speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    /* ---------- server ---------- */
    async function sbc() {
        const x = W.LOWI_CLOUD_X; if (!x || !x.state || !x.client) return null;
        const st = x.state(); if (!st || !st.uid || !st.live) return null;
        return { sb: await x.client(), uid: st.uid };
    }
    const ok = r => { if (r && r.error) throw r.error; return r ? r.data : null; };
    const API = {
        async tree() { const c = await sbc(); if (!c) return null; return ok(await c.sb.from('life_tree').select('id,person,name,rel,born,died,gone,photo,keeper').order('created_at')) || []; },
        /* 30 Nov 2026: joined trees (life_tree_family_20261130.sql) */
        async asks() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('life_tree_asks')) || []; },
        async answer(asker, yes) { const c = await sbc(); if (!c) throw new Error('offline'); return ok(await c.sb.rpc('life_tree_answer', { asker, yes })); },
        async facts() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('life_tree_facts')) || []; },
        async joined() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('life_tree_joined')) || []; },
        async links() { const c = await sbc(); if (!c) return []; return ok(await c.sb.from('life_tree_links').select('a,b,status')) || []; },
        async ask(to) {
            const c = await sbc(); if (!c) return;
            const r = await c.sb.from('life_tree_links').insert({ a: c.uid, b: to }); if (r && r.error && !/duplicate|23505/.test(String(r.error.code || r.error.message))) throw r.error;
            try { const ss = await c.sb.auth.getSession(), tok = ss && ss.data && ss.data.session && ss.data.session.access_token; if (tok) await c.sb.functions.invoke('legacy-notify', { body: { a: 'ask', tok, to } }); } catch (e) { }
        },
        async unlink(o) { const c = await sbc(); if (!c) throw new Error('offline'); ok(await c.sb.from('life_tree_links').delete().or('and(a.eq.' + c.uid + ',b.eq.' + o + '),and(a.eq.' + o + ',b.eq.' + c.uid + ')')); },
        async people() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('life_tree_people')) || []; },
        async addPerson(p) { const c = await sbc(); if (!c) throw new Error('offline'); return ok(await c.sb.from('life_tree').insert(p).select('id').single()); },
        async updPerson(id, p) { const c = await sbc(); if (!c) throw new Error('offline'); ok(await c.sb.from('life_tree').update(p).eq('id', id)); },
        async delPerson(id) { const c = await sbc(); if (!c) throw new Error('offline'); ok(await c.sb.from('life_tree').delete().eq('id', id)); },
        async items() { const c = await sbc(); if (!c) return []; return ok(await c.sb.from('legacy_items').select('id,kind,qkey,title,body,file_path,file_name,file_type,file_size,to_all,to_people,created_at').order('created_at')) || []; },
        async saveWish(k, body) { const c = await sbc(); if (!c) throw new Error('offline'); const ex = ok(await c.sb.from('legacy_items').select('id').eq('kind', 'wish').eq('qkey', k).limit(1)) || [];
            if (ex.length) ok(await c.sb.from('legacy_items').update({ body, updated_at: new Date().toISOString() }).eq('id', ex[0].id)); else ok(await c.sb.from('legacy_items').insert({ kind: 'wish', qkey: k, body })); },
        async addItem(row) { const c = await sbc(); if (!c) throw new Error('offline'); return ok(await c.sb.from('legacy_items').insert(row).select('id').single()); },
        async delItem(it) { const c = await sbc(); if (!c) throw new Error('offline'); if (it.file_path) { try { await c.sb.storage.from('legacy').remove([it.file_path]); } catch (e) { } } ok(await c.sb.from('legacy_items').delete().eq('id', it.id)); },
        async upload(file) {
            const c = await sbc(); if (!c) throw new Error('offline');
            const ext = (String(file.name || '').match(/\.[a-z0-9]{1,6}$/i) || [''])[0].toLowerCase();
            const path = c.uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + ext;
            ok(await c.sb.storage.from('legacy').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false }));
            return path;
        },
        async fileUrl(path) { const c = await sbc(); if (!c) return ''; const d = ok(await c.sb.storage.from('legacy').createSignedUrl(path, 3600)); return d && d.signedUrl || ''; },
        async state() { const c = await sbc(); if (!c) return null; return ok(await c.sb.rpc('legacy_state', { o: c.uid })); },
        async alive() { const c = await sbc(); if (!c) throw new Error('offline'); return ok(await c.sb.rpc('legacy_alive')); },
        async keepings() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('legacy_keepings')) || []; },
        async inbox() { const c = await sbc(); if (!c) return []; return ok(await c.sb.rpc('legacy_inbox')) || []; },
        async report(o) {
            const c = await sbc(); if (!c) throw new Error('offline');
            const st = ok(await c.sb.rpc('legacy_report', { o }));
            try { const s = await c.sb.auth.getSession(), tok = s && s.data && s.data.session && s.data.session.access_token; if (tok) await c.sb.functions.invoke('legacy-notify', { body: { a: 'report', tok, owner: o } }); } catch (e) { }
            return st;
        },
        async withdraw(o) { const c = await sbc(); if (!c) throw new Error('offline'); return ok(await c.sb.rpc('legacy_withdraw', { o })); }
    };

    /* ---------- state ---------- */
    let ov = null, tab = 'tree', back = null, sheet = null, msg = '';
    /* 30 Nov 2026 (Emmanuel: "a family tree is still the family tree ... you click on family tree ... then friends tree appears"): one tree
       at a time, family or friends; tapping the open first tab (or holding it) flips between them. Remembered on this phone. */
    let fmode = 'family', holdT = 0, held = 0;
    try { if (localStorage.getItem('lowi.tol.mode') === 'friends') fmode = 'friends'; } catch (e) { }
    function flipMode() { fmode = fmode === 'friends' ? 'family' : 'friends'; try { localStorage.setItem('lowi.tol.mode', fmode); } catch (e) { } paint(); }
    const isFam = p => p.rel !== 'friend';
    const st = { tree: [], ppl: {}, items: [], keep: [], inbox: [], mine: null, asks: [], joined: [], links: [], loaded: false, busy: false };
    const KEY = () => 'lowispike.lifetree.v1:' + (((W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.state && W.LOWI_CLOUD_X.state()) || {}).uid || '');
    function cacheLoad() { try { const j = JSON.parse(localStorage.getItem(KEY()) || 'null'); if (j && Array.isArray(j.tree)) st.tree = j.tree.map(C().clean).filter(Boolean); } catch (e) { } }
    function cacheSave() { try { localStorage.setItem(KEY(), JSON.stringify({ tree: st.tree })); } catch (e) { } }
    async function load() {
        if (st.busy) return; st.busy = true;
        try {
            const t = await API.tree();
            if (t && !t.length) await importFriends();
            if (t) {
                const t2 = !t.length && st.imported ? await API.tree() : t;
                st.tree = t2.map(r => Object.assign(C().clean(r) || {}, { id: r.id })).filter(p => p && p.name);
                const ppl = await API.people(); st.ppl = {}; (ppl || []).forEach(p => { st.ppl[p.id] = p; });
                const res = await Promise.all([API.items(), API.keepings(), API.inbox(), API.state(), API.asks(), API.joined(), API.links(), API.facts()].map(p => p.catch(() => null)));
                st.items = res[0] || []; st.keep = res[1] || []; st.inbox = res[2] || []; st.mine = res[3]; st.asks = res[4] || []; st.joined = res[5] || []; st.links = res[6] || [];
                /* 30 Nov 2026 (Emmanuel: "we already have that data, so we can just use it ... why should I manually [say] when they passed
                   away? We already have that mechanism"): family on LOWiSPIKE get their birth year from their own account and their passing
                   from the keeper rule (life_tree_facts), never typed in */
                const F = {}; (res[7] || []).forEach(f => { F[f.person] = f; });
                st.tree.forEach(p => { const f = p.person && F[p.person]; if (!f) return; p.acct = true; if (f.born) p.born = f.born; p.gone = !!f.gone; p.died = f.gone ? (f.died || p.died) : null; });
                st.loaded = true; cacheSave();
            }
        } catch (e) { } finally { st.busy = false; }
        paint(); alarm();
    }
    /* once per account: the friends you added to the old Friends Tree (removed 5 Nov 2026, the list was kept) come back as Friends */
    async function importFriends() {
        const k = 'lowispike.lifetree.imported:' + (((W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.state && W.LOWI_CLOUD_X.state()) || {}).uid || '');
        try { if (localStorage.getItem(k)) return; } catch (e) { return; }
        let fr = []; try { fr = (W.LowiCellRoom && W.LowiCellRoom.friends && W.LowiCellRoom.friends()) || []; } catch (e) { }
        for (const f of fr.slice(0, 40)) { const row = C().clean({ person: String(f.uid || ''), name: f.n || '', rel: 'friend' }); if (row && row.person) { try { await API.addPerson({ person: row.person, name: row.name, rel: 'friend' }); st.imported = true; } catch (e) { } } }
        try { localStorage.setItem(k, '1'); } catch (e) { }
    }
    const ids = () => new Set(st.tree.filter(p => p.person).map(p => p.person));
    const signedIn = () => { try { const s = W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.state && W.LOWI_CLOUD_X.state(); return !!(s && s.uid && s.live); } catch (e) { return false; } };
    /* the user's own companion (as in the tutorial): name and picture */
    const compName = () => { try { const B = W.LowiBirthCompanion, c = B && B.get && B.get(); return (c && c.name) || (W.LowiDefaultName ? W.LowiDefaultName() : 'Misty'); } catch (e) { return 'Misty'; } };
    const compArt = size => { try { const B = W.LowiBirthCompanion; if (B && B.svg) return B.svg(null, { size }); } catch (e) { } return '<i class="tol-angel-fb"></i>'; };
    function myInfo() { let n = '', img = ''; try { const s = JSON.parse(localStorage.getItem('lowispike.v2') || '{}'); n = (s.user && s.user.name) || ''; img = (s.user && s.user.avatar) || ''; } catch (e) { } return { n: n || tr('you'), img: /^(https:|data:image\/)/.test(img) ? img : '' }; }
    function picOf(p) { const pp = p.person && st.ppl[p.person]; const u = (pp && pp.avatar) || p.photo || ''; return /^https:\/\//.test(u) ? u : ''; }
    const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
    const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return 'hsl(' + h + ',70%,78%)'; };

    /* ---------- the tree ---------- */
    function treeHTML() {
        const w = Math.min(560, (ov && ov.querySelector('.tol-body') ? ov.querySelector('.tol-body').clientWidth : W.innerWidth) - 24) || 340;
        const L = C().layout(st.tree, w, { size: w < 360 ? 58 : 64 });
        const tx = L.trunkX, top = L.rows.length ? L.rows[0].y : 0, bot = L.rows.length ? L.rows[L.rows.length - 1].y : 0;
        let paths = '';
        /* the tree itself, also where nobody sits yet: a glowing crown over the upper rows, side branches with leaves on every row
           above you, roots spreading out under the lowest one (like the tree of life in Avatar / Wakanda) */
        const meY = L.meY == null ? top : L.meY, crownTop = Math.max(10, top - 40);
        paths += '<ellipse class="tol-crown" cx="' + tx + '" cy="' + ((crownTop + meY) / 2) + '" rx="' + Math.round(w * 0.48) + '" ry="' + Math.max(70, Math.round((meY - crownTop) / 2 + 40)) + '"/>';
        L.rows.forEach((r, i) => {
            if (r.gen < 0) return;
            const yb = r.y + (r.gen === 0 ? -8 : 18);
            [-1, 1].forEach(sd => {
                const ex = tx + sd * w * (0.40 - (i % 2) * 0.05), ey = yb - 34;
                paths += '<path class="tol-side" d="M' + tx + ' ' + (yb + 16) + ' C ' + (tx + sd * w * 0.12) + ' ' + (yb + 6) + ', ' + (tx + sd * w * 0.25) + ' ' + (yb - 6) + ', ' + ex + ' ' + ey + '"/>';
                for (let k = 0; k < 3; k++) paths += '<circle class="tol-lf" cx="' + Math.round(ex - sd * k * 16) + '" cy="' + Math.round(ey + k * 5 - (k === 1 ? 8 : 0)) + '" r="' + (4 - k) + '"/>';
            });
        });
        [-0.42, -0.22, 0, 0.22, 0.42].forEach(f => { paths += '<path class="tol-rootd" d="M' + tx + ' ' + (bot + 30) + ' C ' + (tx + f * w * 0.4) + ' ' + (bot + 46) + ', ' + (tx + f * w * 0.8) + ' ' + (bot + 50) + ', ' + Math.round(tx + f * w) + ' ' + (bot + 62) + '"/>'; });
        /* the trunk from the deepest root to the highest branch, glowing; every person hangs on it by a soft branch */
        paths += '<path class="tol-trunk" d="M' + tx + ' ' + (bot + 40) + ' C ' + (tx - 6) + ' ' + ((bot + top) / 2) + ', ' + (tx + 6) + ' ' + ((bot + top) / 2) + ', ' + tx + ' ' + Math.max(8, top - 30) + '"/>';
        L.rows.forEach(r => r.items.forEach(it => {
            if (it.me) return;
            const dy = r.gen < 0 ? 26 : r.gen === 9 ? -10 : -22;
            paths += '<path class="tol-br' + (r.gen < 0 ? ' tol-root' : r.gen === 9 ? ' tol-leafbr' : '') + '" d="M' + tx + ' ' + (it.y + dy) + ' Q ' + ((tx + it.x) / 2) + ' ' + (it.y + dy * 0.4) + ', ' + it.x + ' ' + it.y + '"/>';
        }));
        const me = myInfo();
        const nodes = L.rows.map(r => r.items.map(it => {
            if (it.me) return '<div class="tol-node tol-me" style="left:' + it.x + 'px;top:' + it.y + 'px;--s:' + L.size + 'px"><span class="tol-pic">' + (me.img ? '<img src="' + esc(me.img) + '" alt="">' : '<b style="background:' + hue('me') + '">' + esc(initials(me.n)) + '</b>') + '</span><span class="tol-nm">' + esc(tr('you')) + '</span></div>';
            const p = it.p, img = picOf(p), yrs = C().years(p);
            return '<button type="button" class="tol-node' + (p.died ? ' tol-gone' : '') + (r.gen === 9 ? ' tol-leaf' : '') + '" data-tol="person" data-id="' + esc(p.id) + '" style="left:' + it.x + 'px;top:' + it.y + 'px;--s:' + L.size + 'px" aria-label="' + esc(p.name + ', ' + C().relLabel(p.rel, li()) + (yrs ? ', ' + yrs : '') + (p.keeper ? ', ' + tr('keeper') : '')) + '">' +
                '<span class="tol-pic">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<b style="background:' + hue(p.name) + '">' + esc(initials(p.name)) + '</b>') + (p.keeper ? '<i class="tol-keep">' + IC.shield + '</i>' : '') + '</span>' +
                '<span class="tol-nm">' + esc(p.name.split(' ')[0]) + '</span><small class="tol-rl">' + esc(yrs || C().relLabel(p.rel, li())) + '</small></button>';
        }).join('')).join('');
        return '<div class="tol-tree" style="height:' + L.h + 'px;width:' + w + 'px"><svg class="tol-svg" width="' + w + '" height="' + L.h + '" viewBox="0 0 ' + w + ' ' + L.h + '" aria-hidden="true"><defs><linearGradient id="tolG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3a8f7a"/><stop offset=".5" stop-color="#7ff3d6"/><stop offset="1" stop-color="#c9a7ff"/></linearGradient><radialGradient id="tolC" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="rgba(127,243,214,.22)"/><stop offset=".6" stop-color="rgba(140,110,230,.12)"/><stop offset="1" stop-color="rgba(140,110,230,0)"/></radialGradient></defs>' + paths + '</svg>' + nodes + '</div>';
    }
    /* everyone on the family tree: my own people, plus (once we joined) the people in my relatives' trees, titled from me
       (my cousin's sister is my cousin, my cousin's late father is my uncle), never twice (same account, or same first name in the
       same generation). Someone the family words cannot name is "Mayfall's Mom". */
    const myUid = () => { try { return ((W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.state && W.LOWI_CLOUD_X.state()) || {}).uid || ''; } catch (e) { return ''; } };
    const nk = n => String(n || '').trim().split(/\s+/)[0].toLowerCase();
    function treePeople() {
        const me = myUid(), Cc = C();
        const out = st.tree.map(p => Object.assign({}, p, { gen: Cc.genOf(p.rel), gone: !!(p.gone || p.died) }));
        const seen = new Set(out.map(p => p.person).filter(Boolean)); if (me) seen.add(me);
        const names = new Set(out.map(p => nk(p.name) + '|' + p.gen));
        const by = {}; (st.joined || []).forEach(r => { (by[r.via] = by[r.via] || []).push(r); });
        Object.keys(by).forEach(v => {
            const rows = by[v], mine = st.tree.find(p => p.person === v), aboutMe = rows.find(r => r.person === me);
            const myRel = mine ? mine.rel : aboutMe ? Cc.inverse(aboutMe.rel) : 'other_family';
            const vName = (mine && mine.name) || ((st.ppl[v] || {}).name) || '?';
            rows.forEach(r => {
                if (r.person && seen.has(r.person)) return;
                const rel = Cc.compose(myRel, r.rel); if (rel === 'me') return;
                const gen = rel ? Cc.genOf(rel) : Math.max(-4, Math.min(3, Cc.genOf(myRel) + Cc.genOf(r.rel)));
                const k2 = nk(r.name) + '|' + gen; if (names.has(k2)) return;
                names.add(k2); if (r.person) seen.add(r.person);
                out.push({ id: 'j:' + r.id, joined: true, via: v, viaName: vName, rel: rel || 'other_family', title: rel ? Cc.relLabel(rel, li()) : tr('viaOf', { n: vName.split(' ')[0], r: Cc.relLabel(r.rel, li()) }),
                    gen, name: r.name, born: r.born, died: r.died, gone: !!(r.gone || r.died), photo: r.photo || '', person: r.person || null, keeper: false });
            });
        });
        return out;
    }
    function askHTML() {
        const a = (st.asks || [])[0]; if (!a) return '';
        const n = (a.name || '?').split(' ')[0], r = C().relLabel(a.rel, li()) || '';
        return '<div class="tol-ask" role="alert"><b>' + esc(tr('askTitle', { n, r })) + '</b><p>' + esc(tr('askSub')) + '</p><div class="tol-gnav"><button type="button" class="tol-big" data-tol="join" data-o="' + esc(a.asker) + '">' + esc(tr('join')) + '</button><button type="button" class="tol-ghost" data-tol="nojoin" data-o="' + esc(a.asker) + '">' + esc(tr('notNow')) + '</button></div></div>';
    }
    function tabTree() {
        if (!signedIn()) return '<p class="tol-note">' + esc(tr('signin')) + '</p>';
        /* 30 Nov 2026 (Emmanuel: "it's quite boring ... I actually want this design"): the live painted Tree of Life (life-tree-art.js);
           the plain SVG tree stays only as the fallback when that file is missing */
        const art = W.LowiTreeArt ? '<div class="tol-art" id="tolArt"></div>' : treeHTML();
        const mine = st.tree.filter(p => fmode === 'friends' ? !isFam(p) : isFam(p));
        return art + alarmHTML() + (fmode === 'family' ? askHTML() : '') + (mine.length ? '' : '<p class="tol-note">' + esc(tr(fmode === 'friends' ? 'emptyFriends' : 'empty')) + '</p>') +
            '<button type="button" class="tol-big" data-tol="add">' + IC.plus + '<span>' + esc(tr(fmode === 'friends' ? 'addFriend' : 'add')) + '</span></button>';
    }

    /* ---------- my last words ---------- */
    function tabWords() {
        if (!signedIn()) return '<p class="tol-note">' + esc(tr('signin')) + '</p>';
        const keepers = st.tree.filter(p => p.keeper);
        const wish = k => st.items.find(i => i.kind === 'wish' && i.qkey === k);
        const files = st.items.filter(i => i.kind !== 'wish');
        const cn = compName();
        return alarmHTML() + '<p class="tol-lead">' + IC.lock + '<span>' + esc(tr('wordsIntro')) + '</span></p>' +
            '<button type="button" class="tol-guidecard" data-tol="guide"><span class="tol-angel">' + compArt(64) + '</span><span class="tol-gtx"><b>' + esc(tr('gTitle', { n: cn })) + '</b><small>' + esc(tr('gSub', { n: cn })) + '</small></span><span class="tol-gplay">' + IC.play + '</span></button>' +
            '<section class="tol-sec"><h3>' + esc(tr('keepers')) + '</h3>' +
            (keepers.length ? '<div class="tol-chips">' + keepers.map(p => '<span class="tol-chip">' + IC.shield + esc(p.name) + '</span>').join('') + '</div>' : '<p class="tol-warn">' + esc(tr('noKeepers')) + '</p>') +
            '<button type="button" class="tol-row" data-tol="keepers"><span>' + esc(tr('pickKeepers')) + '</span>' + IC.chev + '</button>' +
            '<p class="tol-small">' + esc(C().waitText(li())) + '</p></section>' +
            '<section class="tol-sec"><h3>' + esc(tr('wishes')) + '</h3><div class="tol-card">' + C().QKEYS.map(k => {
                const it = wish(k), txt = it ? C().wishText(k, it.body, li()) : '';
                return '<button type="button" class="tol-row tol-q" data-tol="wish" data-k="' + k + '"><span class="tol-ql">' + esc(C().question(k, li())) + (txt ? '<small>' + esc(txt) + '</small>' : '') + '</span><em>' + (txt ? '' : esc(tr('addAns'))) + '</em>' + IC.chev + '</button>';
            }).join('') + '</div></section>' +
            '<section class="tol-sec"><h3>' + esc(tr('msgs')) + '</h3>' +
            '<div class="tol-acts"><button type="button" class="tol-act" data-tol="write">' + IC.pen + '<span>' + esc(tr('write')) + '</span></button>' +
            '<button type="button" class="tol-act" data-tol="voice">' + IC.mic + '<span>' + esc(tr('voice')) + '</span></button>' +
            '<button type="button" class="tol-act" data-tol="video">' + IC.cam + '<span>' + esc(tr('video')) + '</span></button>' +
            '<button type="button" class="tol-act" data-tol="file">' + IC.doc + '<span>' + esc(tr('file')) + '</span></button></div>' +
            (files.length ? '<div class="tol-card">' + files.map(itemRow).join('') + '</div>' : '') +
            '<p class="tol-small">' + IC.lock + ' ' + esc(tr('privacy')) + '</p></section>';
    }
    const kindName = t => tr({ video: 'kVideo', audio: 'kAudio', image: 'kImage', pdf: 'kPdf', file: 'kFile' }[C().kindOfFile(t)]);
    function toLine(it) {
        if (it.to_all) return tr('toAll');
        return (it.to_people || []).map(u => { const p = st.tree.find(x => x.person === u); return p ? p.name : ''; }).filter(Boolean).join(', ') || tr('toSome');
    }
    function itemRow(it) {
        const head = it.kind === 'file' ? kindName(it.file_type) + (it.title ? ': ' + it.title : it.file_name ? ': ' + it.file_name : '') : (it.title || String(it.body || '').slice(0, 60));
        return '<div class="tol-item">' + (it.kind === 'file' && C().kindOfFile(it.file_type) === 'audio' ? playBtn(it.file_path) : '') + '<span class="tol-il"><b>' + esc(head) + '</b><small>' + esc(tr('to') + ' ' + toLine(it)) + '</small></span>' +
            '<button type="button" class="tol-del" data-tol="del" data-id="' + esc(it.id) + '">' + esc(tr('del')) + '</button></div>';
    }

    /* ---------- for me ---------- */
    function tabMe() {
        if (!signedIn()) return '<p class="tol-note">' + esc(tr('signin')) + '</p>';
        const by = {}; st.inbox.forEach(r => { (by[r.owner] = by[r.owner] || { n: r.owner_name || '?', img: r.owner_avatar, at: r.released_at, items: [] }).items.push(r); });
        const left = Object.keys(by).map(o => {
            const g = by[o];
            const wishes = g.items.filter(i => i.kind === 'wish'), rest = g.items.filter(i => i.kind !== 'wish');
            return '<article class="tol-left"><header>' + (g.img ? '<img src="' + esc(g.img) + '" alt="">' : '<b style="background:' + hue(g.n) + '">' + esc(initials(g.n)) + '</b>') + '<span><b>' + esc(g.n) + '</b><small>' + esc(tr('opened') + ' ' + fmtDay(g.at)) + '</small></span></header>' +
                rest.map(i => i.kind === 'file' && C().kindOfFile(i.file_type) === 'audio' ? '<div class="tol-vrow">' + playBtn(i.file_path) + '<span>' + esc(kindName(i.file_type) + (i.title ? ': ' + i.title : '')) + '</span></div>'
                    : i.kind === 'file' ? '<button type="button" class="tol-row" data-tol="openfile" data-path="' + esc(i.file_path) + '"><span>' + esc(kindName(i.file_type) + (i.title ? ': ' + i.title : i.file_name ? ': ' + i.file_name : '')) + '</span><em>' + esc(tr('openFile')) + '</em>' + IC.chev + '</button>'
                    : '<div class="tol-msg">' + (i.title ? '<b>' + esc(i.title) + '</b>' : '') + '<p>' + esc(i.body || '') + '</p></div>').join('') +
                (wishes.length ? '<dl class="tol-wl">' + wishes.map(i => '<dt>' + esc(C().question(i.qkey, li())) + '</dt><dd>' + esc(C().wishText(i.qkey, i.body, li())) + '</dd>').join('') + '</dl>' : '') + '</article>';
        }).join('');
        const keep = st.keep.map(k => {
            const s = k.state || {}, n = k.name || '?';
            const pic = /^https:\/\//.test(k.avatar || '') ? '<img src="' + esc(k.avatar) + '" alt="">' : '<b style="background:' + hue(n) + '">' + esc(initials(n)) + '</b>';
            const body = s.released ? '<p class="tol-small">' + esc(tr('opened')) + '</p>' : s.mine ? '<p class="tol-small">' + esc(tr('reported', { d: fmtDay(s.release_at), n })) + '</p><button type="button" class="tol-ghost" data-tol="withdraw" data-o="' + esc(k.owner) + '">' + esc(tr('takeBack')) + '</button>'
                : '<button type="button" class="tol-ghost tol-grave" data-tol="report" data-o="' + esc(k.owner) + '" data-n="' + esc(n) + '">' + esc(tr('report', { n })) + '</button>';
            return '<div class="tol-keepr"><header>' + pic + '<b>' + esc(n) + '</b></header>' + body + '</div>';
        }).join('');
        const me = myUid(), joinedRows = (st.links || []).map(l => { const o = l.a === me ? l.b : l.a, p = st.tree.find(x => x.person === o), n = (p && p.name) || ((st.ppl[o] || {}).name) || '?';
            return l.status === 'declined' ? '' : '<div class="tol-keepr tol-link"><header><b>' + esc(n) + '</b></header><p class="tol-small">' + esc(l.status === 'joined' ? tr('joinedWith') : tr('waiting')) + '</p><button type="button" class="tol-ghost" data-tol="unjoin" data-o="' + esc(o) + '">' + esc(tr('unjoin')) + '</button></div>'; }).join('');
        return alarmHTML() + askHTML() + '<section class="tol-sec"><h3>' + esc(tr('leftFor')) + '</h3>' + (left || '<p class="tol-note">' + esc(tr('leftEmpty')) + '</p>') + '</section>' +
            (keep ? '<section class="tol-sec"><h3>' + esc(tr('youKeep')) + '</h3>' + keep + '</section>' : '') +
            (joinedRows ? '<section class="tol-sec"><h3>' + esc(tr('joinedWith')) + '</h3>' + joinedRows + '</section>' : '');
    }

    /* ---------- someone reported me: the "I'm still here" card ---------- */
    function alarmHTML() {
        const s = st.mine; if (!s || !s.open || s.released) return '';
        const by = (s.by || []).filter(Boolean).join(', ') || tr('someone');
        return '<div class="tol-alarm" role="alert"><b>' + esc(tr('alarm', { b: by })) + '</b><p>' + esc(tr('alarmSub', { d: fmtDay(s.release_at) })) + '</p><button type="button" class="tol-big tol-alive" data-tol="alive">' + esc(tr('alive')) + '</button></div>';
    }
    /* outside the screen too: once per app start, if a report is open, the Tree of Life opens on it */
    let alarmed = false;
    function alarm() { const s = st.mine; if (!alarmed && s && s.open && !s.released) { alarmed = true; if (!ov) open({ tab: 'words' }); } }

    /* ---------- painting ---------- */
    function paint() {
        if (!ov) return;
        const b = ov.querySelector('.tol-body');
        const hasMe = st.keep.length || st.inbox.length || (st.asks || []).length || (st.links || []).length;
        ov.querySelector('.tol-tabs').innerHTML = [['tree', 'tTree'], ['words', 'tWords']].concat(hasMe || tab === 'me' ? [['me', 'tMe']] : []).map(t => { const tree = t[0] === 'tree', lab = tree ? tr(fmode === 'friends' ? 'tFriends' : 'tTree') : tr(t[1]), other = tr(fmode === 'friends' ? 'tTree' : 'tFriends');
            return '<button type="button" role="tab" class="tol-tab' + (tab === t[0] ? ' on' : '') + '" aria-selected="' + (tab === t[0]) + '" data-tol="tab" data-t="' + t[0] + '"' + (tree ? ' aria-label="' + esc(lab + '. ' + tr('swapHint', { t: other })) + '"' : '') + '>' + esc(lab) + (tree && tab === 'tree' ? IC.swap : '') + (t[0] === 'me' && (st.inbox.length || (st.asks || []).length) ? '<i class="tol-dot"></i>' : '') + '</button>'; }).join('');
        const y = b.scrollTop;
        b.classList.toggle('tol-full', tab === 'tree' && signedIn() && !!W.LowiTreeArt);
        b.innerHTML = (tab === 'tree' ? tabTree() : tab === 'words' ? tabWords() : tabMe()) + (msg ? '<p class="tol-toast" role="status">' + esc(msg) + '</p>' : '');
        const host = b.querySelector('#tolArt');
        if (host && W.LowiTreeArt) {
            const me = myInfo();
            try { W.LowiTreeArt.render(host, { mode: fmode, me: { img: me.img, name: me.n, label: tr('you') }, people: (fmode === 'friends' ? st.tree.filter(p => !isFam(p)) : treePeople()).map(p => { const yrs = C().years(p), title = p.title || C().relLabel(p.rel, li()); return { id: p.id, rel: p.rel, gen: p.gen, gone: !!(p.gone || p.died), joined: !!p.joined, name: p.name, img: picOf(p), keeper: p.keeper, died: !!p.died, sub: yrs ? title + ' · ' + yrs : title, label: p.name + ', ' + title + (yrs ? ', ' + yrs : '') + (p.keeper ? ', ' + tr('keeper') : '') }; }) }); } catch (e) { }
        }
        b.scrollTop = y;
    }
    function say(m) { msg = m; paint(); clearTimeout(say.t); say.t = setTimeout(() => { msg = ''; paint(); }, 3200); }

    /* ---------- inner sheets ---------- */
    function openSheet(html, onClick) {
        closeSheet();
        sheet = D.createElement('div'); sheet.setAttribute('data-rda', 'skip'); sheet.className = 'tol-sh'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
        sheet.innerHTML = '<div class="tol-shc"><button type="button" class="tol-shx" data-sh="close" aria-label="' + esc(tr('back')) + '">' + IC.back + '</button>' + html + '</div>';
        sheet.addEventListener('click', e => { if (e.target.closest('[data-sh="close"]')) { closeSheet(); return; } onClick && onClick(e); });
        /* 9 Dec 2026 (LS-NO-POPUPS-3): the sheet is a full page (sheet-page.css), no backdrop to tap. Inside Circle the tree sits in
           the Community page's layers, which kept Community's top bar over it: there the page goes on the body (tol-ov keeps the
           tree's colours and fields) and leaves with the tree. */
        if (inline) {
            sheet.classList.add('tol-ov', 'tol-shb'); D.body.appendChild(sheet);
            const host = ov, me = sheet;
            try { const mo = new MutationObserver(() => { if (sheet !== me) mo.disconnect(); else if (!host.isConnected || ov !== host) { mo.disconnect(); closeSheet(); } }); mo.observe(D.body, { childList: true, subtree: true }); } catch (e) { }
        } else ov.appendChild(sheet);
        /* no autofocus: on a phone it would pop the keyboard up at once and hide the round Back button (bottom-close.js steps away) */
        try { sheet.querySelector('.tol-shc').setAttribute('tabindex', '-1'); sheet.querySelector('.tol-shc').focus({ preventScroll: true }); } catch (e) { }
        return sheet;
    }
    function closeSheet() { if (sheet) { if (sheet.classList.contains('tol-gsh')) gStop(); if (sheet.__stop) sheet.__stop(); sheet.remove(); sheet = null; } }

    /* add a person: 1 who, 2 how related (+ keeper) */
    function addFlow(pre) {
        const draft = { person: null, name: '', photo: '', born: null, died: null, rel: fmode === 'friends' ? 'friend' : '', keeper: false };
        if (pre && pre.uid) { draft.person = pre.uid; draft.name = pre.n || ''; draft.photo = pre.img || ''; return relStep(draft); }
        let q = '';
        const list = () => { let rows = []; try { rows = (W.LowiPeopleDir && W.LowiPeopleDir.rows()) || []; } catch (e) { } const have = ids(); const s = q.trim().toLowerCase();
            return rows.filter(r => !have.has(r.uid) && (!s || String(r.n).toLowerCase().includes(s))).slice(0, 60); };
        const listHTML = () => list().map(r => '<button type="button" class="tol-pick" data-pick="' + esc(r.uid) + '">' + (r.img ? '<img src="' + esc(r.img) + '" alt="">' : '<b style="background:' + hue(r.n) + '">' + esc(initials(r.n)) + '</b>') + '<span>' + esc(r.n) + '</span>' + IC.chev + '</button>').join('');
        const sh = openSheet('<h2>' + esc(tr('who')) + '</h2><button type="button" class="tol-row tol-other" data-sh="other"><span>' + esc(tr('notApp')) + '<small>' + esc(tr('notAppSub')) + '</small></span>' + IC.chev + '</button>' +
            '<input type="search" class="tol-in" placeholder="' + esc(tr('search')) + '" aria-label="' + esc(tr('search')) + '" maxlength="40" autocomplete="off"><div class="tol-picks">' + listHTML() + '</div>', e => {
            const pk = e.target.closest('[data-pick]');
            if (pk) { const r = list().find(x => x.uid === pk.getAttribute('data-pick')); if (r) { draft.person = r.uid; draft.name = r.n; draft.photo = r.img || ''; relStep(draft); } return; }
            if (e.target.closest('[data-sh="other"]')) otherStep(draft);
        });
        sh.querySelector('.tol-in').addEventListener('input', e => { q = e.target.value || ''; sh.querySelector('.tol-picks').innerHTML = listHTML(); });
    }
    function otherStep(draft) {
        const sh = openSheet('<h2>' + esc(tr('notApp')) + '</h2><label class="tol-lab">' + esc(tr('name')) + '<input class="tol-in" name="n" maxlength="60" autocomplete="off" autocapitalize="words"></label>' +
            '<div class="tol-two"><label class="tol-lab">' + esc(tr('born')) + '<input class="tol-in" name="b" inputmode="numeric" maxlength="4" pattern="[0-9]*"></label><label class="tol-lab">' + esc(tr('died')) + '<input class="tol-in" name="d" inputmode="numeric" maxlength="4" pattern="[0-9]*"></label></div>' +
            '<button type="button" class="tol-big" data-sh="next">' + esc(tr('save')) + '</button>', e => {
            if (!e.target.closest('[data-sh="next"]')) return;
            const v = k => (sh.querySelector('[name="' + k + '"]').value || '').trim();
            draft.name = v('n').slice(0, 60); if (!draft.name) { sh.querySelector('[name="n"]').focus(); return; }
            draft.born = v('b') || null; draft.died = v('d') || null; relStep(draft);
        });
    }
    function relStep(draft, edit) {
        /* a friend needs no relation question; family chooses from the family relations only. App family members are keepers unless
           you turn it off (Emmanuel: "every family member is that ... I would have to toggle it off") */
        const friend = draft.rel === 'friend';
        if (friend && !edit) {
            const row = C().clean(draft); if (!row) return;
            (async () => { try { await API.addPerson({ name: row.name, rel: 'friend', born: row.born, died: row.died, keeper: false, person: row.person, photo: row.photo || null }); closeSheet(); tab = 'tree'; await load(); } catch (x) { say(tr('failed')); } })();
            return;
        }
        if (!edit && !friend && draft.person && draft.keepTouched == null) draft.keeper = true;
        /* one title per person (30 Nov 2026), grouped so the list stays easy to scan */
        const relBtns = () => friend ? '' : C().GROUPS.map(g => '<h3 class="tol-rgh">' + esc(g[1][li()]) + '</h3><div class="tol-rels">' + C().offered(g[0]).map(r => '<button type="button" class="tol-rel' + (draft.rel === r[0] ? ' on' : '') + '" data-rel="' + r[0] + '" aria-pressed="' + (draft.rel === r[0]) + '">' + esc(C().choiceLabel(r[0], li())) + '</button>').join('') + '</div>').join('');
        const goneHTML = () => friend || draft.person ? '' : '<label class="tol-keepsw tol-gonesw"><input type="checkbox" name="g"' + (draft.gone || draft.died ? ' checked' : '') + '><span><b>' + esc(tr('goneQ')) + '</b></span></label>';
        const keepHTML = () => draft.person && !(friend && !draft.keeper) ? '<label class="tol-keepsw"><input type="checkbox" name="k"' + (draft.keeper ? ' checked' : '') + '><span><b>' + IC.shield + esc(tr('keeper')) + '</b><small>' + esc(tr('keeperSub')) + '</small></span></label>' : '';
        const sh = openSheet('<h2>' + esc(friend ? draft.name : tr('how', { n: draft.name })) + '</h2>' + (friend ? '' : relBtns()) + goneHTML() + keepHTML() +
            (draft.person && !friend ? '<p class="tol-small">' + esc(tr('fromAcct')) + '</p>' : '') +
            (edit && !draft.person ? '<div class="tol-two"><label class="tol-lab">' + esc(tr('born')) + '<input class="tol-in" name="b" inputmode="numeric" maxlength="4" value="' + esc(draft.born || '') + '"></label><label class="tol-lab">' + esc(tr('died')) + '<input class="tol-in" name="d" inputmode="numeric" maxlength="4" value="' + esc(draft.died || '') + '"></label></div>' : '') +
            '<button type="button" class="tol-big" data-sh="save"' + (draft.rel ? '' : ' disabled') + '>' + esc(tr('save')) + '</button>' +
            (edit ? (draft.person ? '<button type="button" class="tol-ghost" data-sh="profile">' + esc(tr('profile')) + '</button>' : '') + '<button type="button" class="tol-ghost tol-grave" data-sh="remove">' + esc(tr('remove')) + '</button>' : ''), async e => {
            const r = e.target.closest('[data-rel]');
            if (r) { draft.rel = r.getAttribute('data-rel'); sh.querySelectorAll('[data-rel]').forEach(b => { const on = b === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); sh.querySelector('[data-sh="save"]').disabled = false; return; }
            if (e.target.closest('[data-sh="profile"]')) { const p = draft; close(); setTimeout(() => { try { W.LowiCommunity.openProfile(p.person, p.name); } catch (x) { } }, 200); return; }
            if (e.target.closest('[data-sh="remove"]')) { try { await API.delPerson(edit); st.tree = st.tree.filter(p => p.id !== edit); cacheSave(); closeSheet(); paint(); } catch (x) { say(tr('failed')); } return; }
            if (!e.target.closest('[data-sh="save"]') || !draft.rel) return;
            const kb = sh.querySelector('[name="k"]'); draft.keeper = !!(kb && kb.checked);
            const gb = sh.querySelector('[name="g"]'); draft.gone = !!(gb && gb.checked);
            if (edit && !draft.person) { const v = k => { const x = sh.querySelector('[name="' + k + '"]'); return x ? x.value.trim() : ''; }; draft.born = v('b') || null; draft.died = v('d') || null; }
            if (draft.person) { const o0 = st.tree.find(x => x.id === edit); draft.born = o0 && !o0.acct ? o0.born : null; draft.died = null; draft.gone = false; }   /* their account says it */
            const row = C().clean(draft); if (!row) return;
            const out = { name: row.name, rel: row.rel, born: row.born, died: row.died, gone: !!(draft.gone || row.died), keeper: row.keeper, person: row.person, photo: row.photo || null };
            try {
                if (edit) { await API.updPerson(edit, out); } else { const r2 = await API.addPerson(out); row.id = r2 && r2.id; }
                /* someone from LOWiSPIKE in my family tree is asked to join our trees (they decide) */
                const asking = !edit && out.person && out.rel !== 'friend' && !(st.links || []).some(l => l.a === out.person || l.b === out.person);
                if (asking) { try { await API.ask(out.person); } catch (x) { } }
                closeSheet(); tab = 'tree'; await load(); if (asking) say(tr('asked', { n: out.name.split(' ')[0] }));
            } catch (x) { say(tr('failed')); }
        });
    }
    function keepersSheet() {
        const app = st.tree.filter(p => p.person);
        if (!app.length) { openSheet('<h2>' + esc(tr('keepers')) + '</h2><p class="tol-note">' + esc(tr('noAppPeople')) + '</p><button type="button" class="tol-big" data-sh="add">' + IC.plus + '<span>' + esc(tr('add')) + '</span></button>', e => { if (e.target.closest('[data-sh="add"]')) { tab = 'tree'; paint(); addFlow(); } }); return; }
        openSheet('<h2>' + esc(tr('keepers')) + '</h2><p class="tol-small">' + esc(tr('keeperSub')) + '</p>' + app.map(p => '<label class="tol-keepsw"><input type="checkbox" data-kid="' + esc(p.id) + '"' + (p.keeper ? ' checked' : '') + '><span><b>' + esc(p.name) + '</b><small>' + esc(C().relLabel(p.rel, li())) + '</small></span></label>').join('') +
            '<button type="button" class="tol-big" data-sh="done">' + esc(tr('done')) + '</button>', async e => {
            if (!e.target.closest('[data-sh="done"]')) return;
            try {
                for (const box of sheet.querySelectorAll('[data-kid]')) { const p = st.tree.find(x => x.id === box.getAttribute('data-kid')); if (p && p.keeper !== box.checked) await API.updPerson(p.id, { keeper: box.checked }); }
                closeSheet(); await load();
            } catch (x) { say(tr('failed')); }
        });
    }
    function wishSheet(k) {
        const it = st.items.find(i => i.kind === 'wish' && i.qkey === k), w = it ? C().wishOf(it.body) : { c: '', t: '' };
        let pick = w.c;
        const ch = C().choices(k, li());
        const sh = openSheet('<h2>' + esc(C().question(k, li())) + '</h2>' + (ch.length ? '<div class="tol-rels">' + ch.map(c => '<button type="button" class="tol-rel' + (pick === c.id ? ' on' : '') + '" data-c="' + c.id + '" aria-pressed="' + (pick === c.id) + '">' + esc(c.label) + '</button>').join('') + '</div>' : '') +
            '<label class="tol-lab">' + esc(tr('ownWords')) + '<textarea class="tol-in tol-ta" rows="5" maxlength="4000">' + esc(w.t) + '</textarea></label>' + (k === 'papers' ? '<p class="tol-warn">' + esc(tr('papersNote')) + '</p>' : '') +
            '<button type="button" class="tol-big" data-sh="save">' + esc(tr('save')) + '</button>', async e => {
            const c = e.target.closest('[data-c]');
            if (c) { pick = pick === c.getAttribute('data-c') ? '' : c.getAttribute('data-c'); sh.querySelectorAll('[data-c]').forEach(b => { const on = b.getAttribute('data-c') === pick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return; }
            if (!e.target.closest('[data-sh="save"]')) return;
            try { await API.saveWish(k, C().wishBody(pick, sh.querySelector('textarea').value)); closeSheet(); await load(); say(tr('saved')); } catch (x) { say(tr('failed')); }
        });
    }
    function toPicker() {
        const app = st.tree.filter(p => p.person);
        return '<fieldset class="tol-to"><legend>' + esc(tr('to')) + '</legend><label class="tol-radio"><input type="radio" name="to" value="all" checked><span>' + esc(tr('toAll')) + '</span></label>' +
            (app.length ? '<label class="tol-radio"><input type="radio" name="to" value="some"><span>' + esc(tr('toSome')) + '</span></label><div class="tol-some" hidden>' + app.map(p => '<label class="tol-radio"><input type="checkbox" name="pp" value="' + esc(p.person) + '"><span>' + esc(p.name) + '</span></label>').join('') + '</div>' : '') +
            '<p class="tol-small">' + esc(tr('toNote')) + '</p></fieldset>';
    }
    function toOf(sh) {
        const some = sh.querySelector('[name="to"][value="some"]');
        if (!some || !some.checked) return { to_all: true, to_people: [] };
        const ppl = Array.from(sh.querySelectorAll('[name="pp"]:checked')).map(x => x.value);
        return ppl.length ? { to_all: false, to_people: ppl } : { to_all: true, to_people: [] };
    }
    function wireTo(sh) { sh.addEventListener('change', e => { if (e.target.name === 'to') { const s = sh.querySelector('.tol-some'); if (s) s.hidden = e.target.value !== 'some'; } }); }
    function writeSheet() {
        const sh = openSheet('<h2>' + esc(tr('write')) + '</h2><label class="tol-lab">' + esc(tr('msgTitle')) + '<input class="tol-in" name="t" maxlength="120"></label><label class="tol-lab">' + esc(tr('msgBody')) + '<textarea class="tol-in tol-ta" name="b" rows="8" maxlength="20000"></textarea></label>' + toPicker() +
            '<button type="button" class="tol-big" data-sh="save">' + esc(tr('save')) + '</button>', async e => {
            if (!e.target.closest('[data-sh="save"]')) return;
            const body = sh.querySelector('[name="b"]').value.trim(); if (!body) { sh.querySelector('[name="b"]').focus(); return; }
            try { await API.addItem(Object.assign({ kind: 'message', title: sh.querySelector('[name="t"]').value.trim() || null, body }, toOf(sh))); closeSheet(); await load(); say(tr('saved')); } catch (x) { say(tr('failed')); }
        });
        wireTo(sh);
    }
    function fileSheet(video) {
        const sh = openSheet('<h2>' + esc(tr(video ? 'video' : 'file')) + '</h2><label class="tol-pickfile">' + (video ? IC.cam : IC.doc) + '<span>' + esc(tr(video ? 'video' : 'file')) + '</span><input type="file" name="f" ' + (video ? 'accept="video/*" capture="user"' : 'accept="*/*"') + '></label><p class="tol-small tol-fname"></p>' +
            '<label class="tol-lab">' + esc(tr('msgTitle')) + '<input class="tol-in" name="t" maxlength="120"></label>' + toPicker() + '<button type="button" class="tol-big" data-sh="save" disabled>' + esc(tr('save')) + '</button>', async e => {
            if (!e.target.closest('[data-sh="save"]')) return;
            const f = sh.querySelector('[name="f"]').files[0]; if (!f) return;
            if (!C().fileOk(f)) { say(tr('tooBig')); return; }
            const btn = sh.querySelector('[data-sh="save"]'); btn.disabled = true; btn.textContent = tr('uploading');
            try {
                const path = await API.upload(f);
                await API.addItem(Object.assign({ kind: 'file', title: sh.querySelector('[name="t"]').value.trim() || null, file_path: path, file_name: String(f.name || '').slice(0, 160), file_type: String(f.type || '').slice(0, 100), file_size: f.size }, toOf(sh)));
                closeSheet(); await load(); say(tr('saved'));
            } catch (x) { btn.disabled = false; btn.textContent = tr('save'); say(tr('failed')); }
        });
        sh.querySelector('[name="f"]').addEventListener('change', e => { const f = e.target.files[0]; sh.querySelector('.tol-fname').textContent = f ? f.name + (C().fileOk(f) ? '' : ' · ' + tr('tooBig')) : ''; sh.querySelector('[data-sh="save"]').disabled = !(f && C().fileOk(f)); });
        wireTo(sh);
    }
    /* ---------- voice messages (30 Nov 2026, evening). Emmanuel: "the section with the family tree where you can ... leave your last
       words ... their own podcast voice note ... diary ... played later". Recorded here (the phone's own voice format), listened to before
       saving, saved like a file (private bucket "legacy", only the person until it opens), played in the app, here and in Left for you. */
    let vAudio = null, vPath = '';
    function playBtn(path) { return '<button type="button" class="tol-vplay' + (vPath === path && vAudio && !vAudio.paused ? ' on' : '') + '" data-tol="vplay" data-path="' + esc(path) + '" aria-label="' + esc(tr('vPlay')) + '">' + IC.play + '</button>'; }
    function vStopAll() { if (vAudio) { try { vAudio.pause(); } catch (e) { } } vAudio = null; vPath = ''; if (ov) ov.querySelectorAll('.tol-vplay.on').forEach(b => b.classList.remove('on')); }
    async function vPlay(btn) {
        const path = btn.getAttribute('data-path');
        if (vPath === path && vAudio && !vAudio.paused) { vStopAll(); return; }
        vStopAll(); vPath = path; btn.classList.add('on');
        try { const u = await API.fileUrl(path); if (!u || vPath !== path) return; vAudio = new Audio(u); vAudio.onended = vStopAll; await vAudio.play(); } catch (x) { vStopAll(); say(tr('failed')); }
    }
    function vMime() { const M = W.MediaRecorder; if (!M) return ''; return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].filter(m => { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
    function voiceSheet() {
        const R = { rec: null, stream: null, parts: [], blob: null, t0: 0, clk: 0, url: '', au: null };
        /* 1 Dec 2026 mic fix: leave the app's 'ambient' audio session before asking (iPhone refuses the microphone while it is set,
           mic-session.js) and give it back once when the microphone is released */
        const sessEnd = () => { if (R.sess) { R.sess = false; try { W.LowiMicSession && W.LowiMicSession.end(); } catch (e) { } } };
        const stopAll = () => { clearInterval(R.clk); if (R.stream) R.stream.getTracks().forEach(k => k.stop()); R.stream = null; sessEnd(); if (R.au) { try { R.au.pause(); } catch (e) { } } };
        const clock = ms => { const x = Math.floor(ms / 1000); return Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); };
        const sh = openSheet('<h2>' + esc(tr('voiceT')) + '</h2><p class="tol-small">' + esc(tr('voiceSub')) + '</p>' +
            '<div class="tol-vrec"><button type="button" class="tol-vbig" data-sh="rec" aria-label="' + esc(tr('vStart')) + '"><i></i></button><b class="tol-vclock">0:00</b>' +
            '<button type="button" class="tol-vplay tol-vlisten" data-sh="listen" aria-label="' + esc(tr('vPlay')) + '" hidden>' + IC.play + '</button></div>' +
            '<label class="tol-lab">' + esc(tr('msgTitle')) + '<input class="tol-in" name="t" maxlength="120"></label>' + toPicker() + '<button type="button" class="tol-big" data-sh="save" disabled>' + esc(tr('save')) + '</button>', async e => {
            const b = e.target.closest('[data-sh]'); if (!b) return; const k = b.getAttribute('data-sh');
            const big = sh.querySelector('.tol-vbig'), clk = sh.querySelector('.tol-vclock'), lis = sh.querySelector('.tol-vlisten'), sv = sh.querySelector('[data-sh="save"]');
            if (k === 'rec') {
                if (R.rec && R.rec.state === 'recording') { R.rec.stop(); return; }
                const mt = vMime(); if (!mt || !navigator.mediaDevices) { say(tr('vNoMic')); return; }
                if (!R.sess && W.LowiMicSession) { W.LowiMicSession.begin(); R.sess = true; }
                try { R.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: { ideal: 1 } } }); } catch (x) { sessEnd(); say(tr('vNoMic')); return; }
                if (R.au) { try { R.au.pause(); } catch (x) { } } lis.hidden = true; sv.disabled = true;
                R.parts = []; R.rec = new MediaRecorder(R.stream, { mimeType: mt, audioBitsPerSecond: 128000 });
                R.rec.ondataavailable = ev => { if (ev.data && ev.data.size) R.parts.push(ev.data); };
                R.rec.onstop = () => { stopAll(); R.blob = new Blob(R.parts, { type: mt.split(';')[0] }); if (R.url) URL.revokeObjectURL(R.url); R.url = URL.createObjectURL(R.blob);
                    big.classList.remove('on'); big.setAttribute('aria-label', tr('vAgain')); lis.hidden = false; sv.disabled = !R.blob.size; };
                R.rec.start(1000); R.t0 = Date.now(); big.classList.add('on'); big.setAttribute('aria-label', tr('vStop'));
                R.clk = setInterval(() => { const ms = Date.now() - R.t0; clk.textContent = clock(ms); if (ms > 15 * 60000 && R.rec.state === 'recording') R.rec.stop(); }, 250);
                return;
            }
            if (k === 'listen') { if (!R.url) return; if (R.au && !R.au.paused) { R.au.pause(); lis.classList.remove('on'); return; } R.au = new Audio(R.url); R.au.onended = () => lis.classList.remove('on'); lis.classList.add('on'); R.au.play().catch(() => lis.classList.remove('on')); return; }
            if (k === 'save') {
                if (!R.blob || !R.blob.size) return;
                const ext = /mp4/.test(R.blob.type) ? 'm4a' : /ogg/.test(R.blob.type) ? 'ogg' : 'webm', d = new Date();
                const f = new File([R.blob], 'voice-' + d.toISOString().slice(0, 10) + '.' + ext, { type: R.blob.type });
                if (!C().fileOk(f)) { say(tr('tooBig')); return; }
                sv.disabled = true; sv.textContent = tr('uploading');
                try {
                    const path = await API.upload(f);
                    await API.addItem(Object.assign({ kind: 'file', title: sh.querySelector('[name="t"]').value.trim() || null, file_path: path, file_name: f.name, file_type: f.type, file_size: f.size }, toOf(sh)));
                    stopAll(); closeSheet(); await load(); say(tr('saved'));
                } catch (x) { sv.disabled = false; sv.textContent = tr('save'); say(tr('failed')); }
            }
        });
        sh.__stop = stopAll;
        wireTo(sh);
    }
    /* ---------- the guided last words: the companion reads each question aloud, calmly, with ideas (30 Nov 2026) ---------- */
    let gAudio = null, gMute = false, gStep = 0;
    try { gMute = localStorage.getItem('lowi.tol.mute') === '1'; } catch (e) { }
    function gSay(k) {
        try { if (gAudio) gAudio.pause(); } catch (e) { }
        if (gMute) return;
        try { if (!gAudio) gAudio = new Audio(); gAudio.src = C().guideClip(k, li()); gAudio.currentTime = 0; const pr = gAudio.play(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { }
        const ang = sheet && sheet.querySelector('.tol-gangel'); if (ang) ang.classList.add('talk');
    }
    function gStop() { try { if (gAudio) { gAudio.pause(); } } catch (e) { } }
    function guide(i) {
        const keys = C().GUIDE_KEYS, k = keys[i], n = keys.length, q = C().QKEYS.includes(k), cn = compName();
        gStep = i;
        const it = q ? st.items.find(x => x.kind === 'wish' && x.qkey === k) : null, w = it ? C().wishOf(it.body) : { c: '', t: '' };
        let pick = w.c;
        const ch = q ? C().choices(k, li()) : [];
        const sh = openSheet('<div class="tol-guide">' +
            '<div class="tol-gtop"><span class="tol-gstep">' + (q ? esc(tr('gOf', { a: C().QKEYS.indexOf(k) + 1, b: C().QKEYS.length })) : '') + '</span>' +
            '<button type="button" class="tol-gsnd" data-sh="mute" aria-label="' + esc(tr('gSound')) + '" aria-pressed="' + !gMute + '">' + (gMute ? IC.mute : IC.speaker) + '</button></div>' +
            '<div class="tol-gangel" aria-label="' + esc(cn) + '"><i class="tol-halo"></i>' + compArt(108) + '</div>' +
            (q ? '<h2>' + esc(C().question(k, li())) + '</h2>' : '') +
            '<p class="tol-gsay">' + esc(C().guideSay(k, li())) + '</p>' +
            '<button type="button" class="tol-ghost tol-gagain" data-sh="again">' + IC.speaker + '<span>' + esc(tr('gAgain')) + '</span></button>' +
            (ch.length ? '<div class="tol-rels tol-gch">' + ch.map(c => '<button type="button" class="tol-rel' + (pick === c.id ? ' on' : '') + '" data-c="' + c.id + '" aria-pressed="' + (pick === c.id) + '">' + esc(c.label) + '</button>').join('') + '</div>' : '') +
            (q ? '<label class="tol-lab">' + esc(tr('ownWords')) + '<textarea class="tol-in tol-ta" rows="3" maxlength="4000">' + esc(w.t) + '</textarea></label>' + (k === 'papers' ? '<p class="tol-warn">' + esc(tr('papersNote')) + '</p>' : '') : '') +
            '<button type="button" class="tol-big" data-sh="next">' + esc(i === 0 ? tr('gStart') : i === n - 1 ? tr('gDone') : tr('gNext')) + '</button>' +
            (q ? '<div class="tol-gnav"><button type="button" class="tol-ghost" data-sh="prev">' + esc(tr('gBack')) + '</button><button type="button" class="tol-ghost" data-sh="skip">' + esc(tr('gSkip')) + '</button></div>' : '') +
            '</div>', async e => {
            const c = e.target.closest('[data-c]');
            if (c) { pick = pick === c.getAttribute('data-c') ? '' : c.getAttribute('data-c'); sh.querySelectorAll('[data-c]').forEach(b => { const on = b.getAttribute('data-c') === pick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return; }
            if (e.target.closest('[data-sh="again"]')) { gSay(k); return; }
            if (e.target.closest('[data-sh="mute"]')) { gMute = !gMute; try { localStorage.setItem('lowi.tol.mute', gMute ? '1' : '0'); } catch (x) { } const b = e.target.closest('[data-sh="mute"]'); b.innerHTML = gMute ? IC.mute : IC.speaker; b.setAttribute('aria-pressed', !gMute); if (gMute) gStop(); else gSay(k); return; }
            if (e.target.closest('[data-sh="prev"]')) { guide(Math.max(0, i - 1)); return; }
            if (e.target.closest('[data-sh="skip"]')) { guide(i + 1); return; }
            if (!e.target.closest('[data-sh="next"]')) return;
            if (q) {
                const txt = sh.querySelector('textarea').value;
                if ((pick || txt.trim()) && (pick !== w.c || txt.trim() !== w.t)) {
                    try { await API.saveWish(k, C().wishBody(pick, txt)); const body = C().wishBody(pick, txt); if (it) it.body = body; else st.items.push({ kind: 'wish', qkey: k, body }); } catch (x) { say(tr('failed')); return; }
                }
            }
            if (i >= n - 1) { gStop(); closeSheet(); load(); return; }
            guide(i + 1);
        });
        sh.classList.add('tol-gsh');
        gSay(k);
        if (gAudio) gAudio.onended = () => { const a = sheet && sheet.querySelector('.tol-gangel'); if (a) a.classList.remove('talk'); };
    }
    function reportSheet(o, n) {
        openSheet('<h2>' + esc(tr('sure')) + '</h2><p class="tol-small">' + esc(tr('sureText', { n })) + '</p><button type="button" class="tol-big tol-gravebig" data-sh="yes">' + esc(tr('yesReport', { n })) + '</button><button type="button" class="tol-ghost" data-sh="close">' + esc(tr('cancel')) + '</button>', async e => {
            if (!e.target.closest('[data-sh="yes"]')) return;
            try { await API.report(o); closeSheet(); await load(); } catch (x) { say(tr('failed')); }
        });
    }

    /* ---------- the screen ---------- */
    async function onClick(e) {
        const t = e.target.closest('[data-tol]'); if (!t || (sheet && sheet.contains(t))) return;
        const a = t.getAttribute('data-tol');
        if (a === 'close') { close(); return; }
        if (a === 'tab') { const nt = t.getAttribute('data-t'); if (nt === 'tree' && tab === 'tree') { if (Date.now() - held > 700) flipMode(); return; } tab = nt; paint(); ov.querySelector('.tol-body').scrollTop = 0; return; }
        if (a === 'add') { addFlow(); return; }
        if (a === 'person') {
            const id = t.getAttribute('data-id');
            if (/^j:/.test(id)) { const p = treePeople().find(x => x.id === id); if (p) openSheet('<h2>' + esc(p.name) + '</h2><p class="tol-lead"><span>' + esc(p.title + (C().years(p) ? ' · ' + C().years(p) : '')) + '</span></p><p class="tol-small">' + esc(tr('fromTree', { n: p.viaName.split(' ')[0] })) + '. ' + esc(tr('fromTreeSub', { n: p.viaName.split(' ')[0] })) + '</p>'); return; }
            const p = st.tree.find(x => x.id === id); if (p) relStep(Object.assign({}, p), p.id); return;
        }
        if (a === 'join' || a === 'nojoin') {
            const o = t.getAttribute('data-o'), q = (st.asks || []).find(x => x.asker === o);
            try {
                await API.answer(o, a === 'join');
                if (a === 'join' && q && !st.tree.some(p => p.person === o)) await API.addPerson({ person: o, name: (q.name || '?').slice(0, 60), rel: C().inverse(q.rel), keeper: true });
                st.asks = st.asks.filter(x => x.asker !== o); await load();
            } catch (x) { say(tr('failed')); }
            return;
        }
        if (a === 'unjoin') { try { await API.unlink(t.getAttribute('data-o')); await load(); } catch (x) { say(tr('failed')); } return; }
        if (a === 'keepers') { keepersSheet(); return; }
        if (a === 'guide') { guide(0); return; }
        if (a === 'wish') { wishSheet(t.getAttribute('data-k')); return; }
        if (a === 'write') { writeSheet(); return; }
        if (a === 'voice') { voiceSheet(); return; }
        if (a === 'vplay') { vPlay(t); return; }
        if (a === 'video' || a === 'file') { fileSheet(a === 'video'); return; }
        if (a === 'del') { const it = st.items.find(i => i.id === t.getAttribute('data-id')); if (!it) return; try { await API.delItem(it); await load(); } catch (x) { say(tr('failed')); } return; }
        if (a === 'report') { reportSheet(t.getAttribute('data-o'), t.getAttribute('data-n')); return; }
        if (a === 'withdraw') { try { await API.withdraw(t.getAttribute('data-o')); await load(); } catch (x) { say(tr('failed')); } return; }
        if (a === 'alive') { try { await API.alive(); st.mine = null; say(tr('aliveDone')); await load(); } catch (x) { say(tr('failed')); } return; }
        if (a === 'openfile') { const w = W.open('about:blank', '_blank'); if (w) { try { w.opener = null; } catch (x) { } }   /* the opened file can never reach back into the app's tab */ try { const u = await API.fileUrl(t.getAttribute('data-path')); if (u) { if (w) w.location = u; else location.href = u; } else if (w) w.close(); } catch (x) { if (w) w.close(); say(tr('failed')); } }
    }
    function onKey(e) { if (e.key !== 'Escape' || !ov) return; if (inline && !sheet) return; e.preventDefault(); if (sheet) closeSheet(); else close(); }
    /* 2 Dec 2026 (Emmanuel: "I want family tree to be out of the people section. Place it next to Ranking, in Circle ... People can't
       find it when it's inside People"): the tree is a tab of Circle's bar (Billiards · Ranking · Family tree). It draws inline in the
       rounded panel Ranking uses (community-rooms-ui.js paintTree, open({ host })), under the top menu bar and the Circle bar, which
       stay put. Every other door (a person card, Your details, a phone message, the tour) goes there too: Community, Circle, Family tree. */
    let inline = null, pending = null;
    const routable = () => !!(W.LowiRoomsUI && W.LowiRoomsUI.openOn && D.getElementById('tab-foryou') && typeof W.goTab === 'function');
    function closeDoors() {
        try { if (W.LowiPeopleDir && W.LowiPeopleDir.isOpen()) W.LowiPeopleDir.close(); } catch (e) { }
        try { if (W.LowiYourDetails && W.LowiYourDetails.isOpen()) W.LowiYourDetails.close(); } catch (e) { }
        try { if (W.LowiCommunityMe && W.LowiCommunityMe.isOpen && W.LowiCommunityMe.isOpen()) W.LowiCommunityMe.close(); } catch (e) { }
    }
    function open(o) {
        o = o || {};
        /* 28 Dec 2026: "Add to my tree" on a person's page (o.add) opens right there, over that page: sent to the Community's tree room it
           opened BEHIND the page you were on, so the tap looked dead. Back lands on the person again. */
        if (!o.host && !o.add && !ov && routable()) {
            if (o.tab) tab = o.tab;
            pending = o; closeDoors();
            try { W.LowiRoomsUI.openOn('tree'); return true; } catch (e) { pending = null; }
        }
        if (!o.host && !o.add && ov && inline) { closeDoors(); try { W.LowiRoomsUI.openOn('tree'); } catch (e) { } }
        if (o.tab) tab = o.tab;
        if (!C()) return false;
        if (ov && o.host && inline !== o.host) close();
        if (!ov) {
            inline = o.host || null;
            back = D.activeElement;
            ov = D.createElement('div'); ov.setAttribute('data-rda', 'skip'); /* it has its own Back; the helper's (index.html rdA) closed the page and its inner sheet in one tap */ ov.className = 'tol-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'tolTitle'); ov.setAttribute('data-noi18n', '');
            ov.innerHTML = '<header class="tol-head"><button type="button" class="tol-back" data-tol="close" aria-label="' + esc(tr('back')) + '">' + IC.back + '</button><h2 id="tolTitle">' + IC.tree + '<span>' + esc(tr('title')) + '</span></h2></header><div class="tol-tabs" role="tablist"></div><div class="tol-body"></div>';
            ov.addEventListener('click', onClick);
            /* holding the first tab also flips Family tree / Friends tree */
            ov.addEventListener('pointerdown', e => { const tb = e.target.closest('[data-t="tree"]'); if (!tb) return; clearTimeout(holdT); holdT = setTimeout(() => { held = Date.now(); tab = 'tree'; flipMode(); try { navigator.vibrate && navigator.vibrate(12); } catch (x) { } }, 520); });
            ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => ov.addEventListener(n, () => clearTimeout(holdT)));
            D.addEventListener('keydown', onKey, true);
            if (inline) { ov.classList.add('tol-inline'); ov.removeAttribute('aria-modal'); ov.setAttribute('role', 'region'); inline.appendChild(ov); }
            else { D.body.appendChild(ov); H.classList.add('tol-on'); }
            if (!st.loaded) cacheLoad();
        }
        paint();
        load().then(() => { if (ov && o.add && o.add.uid) { const p = st.tree.find(x => x.person === o.add.uid); if (p) relStep(Object.assign({}, p), p.id); else addFlow(o.add); } });
        return true;
    }
    function close() {
        if (!ov) return; closeSheet(); vStopAll();
        D.removeEventListener('keydown', onKey, true);
        ov.remove(); ov = null; inline = null; H.classList.remove('tol-on');
        try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) { }
    }

    /* ---------- doors from the rest of the app ---------- */
    /* the person card (community-chat.js .cp-card): one more round action, "Add to my tree" / "In your tree"; your own card: the tree */
    function decorate(card) {
        if (!card || card.querySelector('.cp-tol')) return;
        const acts = card.querySelector('.cp-acts'), uid = card.getAttribute('data-person'); if (!acts || !uid) return;
        let mine = ''; try { mine = String((W.LOWI_CLOUD_X && W.LOWI_CLOUD_X.state && W.LOWI_CLOUD_X.state().uid) || ''); } catch (e) { }
        if (/^bot|^nb-/.test(uid)) return;
        const isMe = uid === mine, inTree = ids().has(uid);
        const b = D.createElement('button'); b.type = 'button'; b.className = 'cp-act cp-tol'; b.setAttribute('data-sfx', 'none');
        b.innerHTML = '<i>' + IC.tree + '</i><span>' + esc(isMe ? tr('title') : inTree ? tr('inTree') : tr('addTree')) + (card.classList && card.classList.contains('pp-morecard') ? '<small>' + esc(tr('addTreeS')) + '</small>' : '') + '</span>';
        b.addEventListener('click', e => {
            e.preventDefault(); e.stopPropagation();
            const n = (card.querySelector('h2') && card.querySelector('h2').firstChild && card.querySelector('h2').firstChild.textContent || '').trim();
            const img = card.querySelector('.cp-photo img'); const src = img && /^https:\/\//.test(img.src) ? img.src : /^https:\/\//.test(card.getAttribute('data-img') || '') ? card.getAttribute('data-img') : '';   /* data-img: the profile's More page (28 Dec 2026) */
            try { if (W.LowiPeopleDir && W.LowiPeopleDir.isOpen()) W.LowiPeopleDir.close(); } catch (x) { }
            try { const o = card.closest('.cs-overlay'); const x = o && o.querySelector('[data-chat="select-close"],.cs-close,[aria-label="Close"]'); if (x) x.click(); } catch (x) { }
            setTimeout(() => open(isMe ? { tab: 'tree' } : { tab: 'tree', add: { uid, n, img: src } }), 120);
        });
        acts.appendChild(b);
    }
    try { new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.matches && n.matches('.cp-card')) decorate(n); else if (n.querySelectorAll) n.querySelectorAll('.cp-card').forEach(decorate); } }).observe(D.body, { childList: true, subtree: true }); } catch (e) { }
    /* a phone message about the tree (legacy-notify q "tree") and the start check: a report about me opens the screen */
    try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.n1go === 'tree') setTimeout(() => open({ tab: (st.mine && st.mine.open) ? 'words' : 'me' }), 300); }); } catch (e) { }
    /* at app start only one small call: is there an open report about me? (the rest loads when the screen opens) */
    function boot() { let n = 0; const t = setInterval(() => { n++; if (signedIn()) { clearInterval(t); API.state().then(s => { st.mine = s; alarm(); }, () => { }); } else if (n > 40) clearInterval(t); }, 1500); }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();

    W.LowiLifeTree = { open, close, isOpen: () => !!ov, inlineIn: h => !!ov && !!h && inline === h, takePending: () => { const o = pending; pending = null; return o || {}; }, ids, loaded: () => st.loaded, refresh: load, _api: API, _st: st, tr };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
