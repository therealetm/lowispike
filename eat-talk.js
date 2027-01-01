/* LOWiSPIKE: the quick way to fill the Kitchen (1 Jan 2027). NOT LOADED BY THE APP, and the server answers "off" (lowi-ai, EAT_ON).
   Somebody talks, types, photographs a receipt or picks the bank's file, and the app's own AI reads it in seconds. It worked and was live
   for some hours. The owner, the same day: "I do like the Gemini thing. It was really quick. Maybe we can keep that for the future when I
   actually make money ... right now ... it's always their coins being used to generate stuff". So the Kitchen is filled by tapping food
   (eat-core.js, no AI at all) or by the person's own assistant (supabase/functions/eat-in).
   To bring it back for people who pay: EAT_ON in supabase/functions/lowi-ai/index.ts, this file in index.html and sw.js before
   eat-kitchen.js, and a tile there that shows LowiEatTalk({...}).html() and hands its taps to act(). privacy.html names Google for it again.
   k: { E: LowiEat, t(key, values) of the Kitchen falling back to S here, esc, SV, IC, lg(), prof(), heard(h): what to do with the answer } */
(function (root) {
    'use strict';
    const S = {
        mic: ['Start talking', 'Jetzt erzählen', 'Empezar a hablar'],
        stop: ['Done talking', 'Fertig erzählt', 'Ya está'],
        listen: ['I am listening', 'Ich höre zu', 'Te escucho'],
        drop: ['Stop and throw away', 'Abbrechen und löschen', 'Cancelar y borrar'],
        or: ['Or instead:', 'Oder so:', 'O bien:'],
        type: ['Type it', 'Tippen', 'Escribir'],
        shot: ['Receipt photo', 'Foto vom Kassenbon', 'Foto del ticket'],
        file: ['Bank file', 'Datei der Bank', 'Archivo del banco'],
        limit: ['Free, up to {n} times a day, 3 minutes each.', 'Kostenlos, bis zu {n}-mal am Tag, je 3 Minuten.', 'Gratis, hasta {n} veces al día, 3 minutos cada vez.'],
        priv: ['An AI from Google reads it. What it finds is kept on this phone only.', 'Eine KI von Google liest es. Was sie findet, bleibt nur auf diesem Handy.', 'Lo lee una IA de Google. Lo que encuentra se queda solo en este móvil.'],
        typeP: ['For example: two rolls with cheese in the morning, a döner at noon, pasta at night, cola every day …', 'Zum Beispiel: morgens zwei Brötchen mit Käse, mittags ein Döner, abends Nudeln, jeden Tag Cola …', 'Por ejemplo: dos panecillos con queso, un döner al mediodía, pasta de noche, cola cada día …'],
        send: ['Done', 'Fertig', 'Listo'],
        work: ['Reading what you told me. This takes a few seconds.', 'Ich lese, was du erzählt hast. Das dauert ein paar Sekunden.', 'Leo lo que me contaste. Tarda unos segundos.'],
        hintH: ['Say it all in one go, in your own words:', 'Sag alles auf einmal, in deinen Worten:', 'Dilo todo de una vez, con tus palabras:'],
        h1: ['What you eat and drink on a normal day', 'Was du an einem normalen Tag isst und trinkst', 'Qué comes y bebes en un día normal'],
        h2: ['Where you buy it and what it costs', 'Wo du es kaufst und was es kostet', 'Dónde lo compras y cuánto cuesta'],
        h3: ['Allergies, medicine, what you never eat', 'Allergien, Medikamente, was du nie isst', 'Alergias, medicinas, lo que nunca comes'],
        h4: ['Your goal and your food money per week', 'Dein Ziel und dein Essensgeld pro Woche', 'Tu meta y tu dinero para comida a la semana'],
        again: ['Try again', 'Nochmal versuchen', 'Probar otra vez'],
        eMic: ['The microphone is off for this app. Allow it in your phone settings, or type instead.', 'Das Mikrofon ist für diese App aus. Erlaub es in den Handy-Einstellungen oder tipp es.', 'El micrófono está apagado para esta app. Permítelo en los ajustes o escríbelo.'],
        eNet: ['That did not go through. What you said is still here.', 'Das kam nicht durch. Was du gesagt hast, ist noch da.', 'No se pudo enviar. Lo que dijiste sigue aquí.'],
        eLimit: ['That was enough for today. Tomorrow it is free again.', 'Für heute ist Schluss. Morgen geht es wieder.', 'Por hoy es suficiente. Mañana puedes otra vez.'],
        eBusy: ['Too many people are talking right now. Try again in a few minutes.', 'Gerade erzählen zu viele. Versuch es in ein paar Minuten nochmal.', 'Ahora hay demasiada gente. Prueba en unos minutos.'],
        eSign: ['Sign in first, then I can listen.', 'Melde dich zuerst an, dann kann ich zuhören.', 'Entra primero y podré escucharte.'],
        eFood: ['I found no food in that. Tell me what you eat on a normal day.', 'Darin habe ich kein Essen gefunden. Sag mir, was du an einem normalen Tag isst.', 'No encontré comida ahí. Dime qué comes en un día normal.'],
        eFile: ['I cannot read that file. I need the CSV file from your bank, or take a photo of the list.', 'Diese Datei kann ich nicht lesen. Ich brauche die CSV-Datei deiner Bank, oder fotografier die Liste.', 'No puedo leer ese archivo. Necesito el CSV de tu banco, o haz una foto de la lista.'],
        eShort: ['That was very short. Tell me a bit more.', 'Das war sehr kurz. Erzähl mir etwas mehr.', 'Fue muy corto. Cuéntame un poco más.'],
        signin: ['Sign in', 'Anmelden', 'Entrar'],
        ok: ['OK', 'OK', 'OK']
    };
    const LIMIT = 6, MAX = 180;   /* how often a day and how many seconds (supabase/functions/lowi-ai LIMITS.eat) */
    if (typeof module === 'object' && module.exports) { module.exports = { S, LIMIT, MAX }; return; }
    const W = root, D = W.document;
    W.LowiEatTalk = function (k) {
        const { E, t, esc, SV, IC, lg, prof } = k;
        /* T: the one talk. mode '' | 'rec' | 'work' | 'type'; err: a key of S; keep: what is sent again after a failure */
        const T = { mode: '', err: '', keep: null, text: '', rec: null, at: 0, tick: 0, gen: 0 };
        const clock = () => { const s = Math.min(MAX, Math.floor((Date.now() - T.at) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
        function talkHTML() {
            const B = W.LowiNotice && W.LowiNotice.box, err = T.err && B ? B({ text: t(T.err), button: T.err === 'eSign' ? t('signin') : T.keep && /^(eNet|eBusy)$/.test(T.err) ? t('again') : t('ok'), attr: 'data-ek="' + (T.err === 'eSign' ? 'signin' : T.keep && /^(eNet|eBusy)$/.test(T.err) ? 'again' : 'clear') + '"' }) : '';
            if (T.mode === 'work') return '<p class="ek-work" role="status"><i class="ek-spin" aria-hidden="true"></i>' + esc(t('work')) + '</p>';
            if (T.mode === 'rec') return '<div class="ek-rec"><p role="status"><i class="ek-dot" aria-hidden="true"></i>' + esc(t('listen')) + ' <b class="ek-clock">' + clock() + '</b></p><span class="ek-lev" aria-hidden="true"><i></i></span><button type="button" class="bx-btn ek-mic" data-ek="stop">' + SV(IC.stop) + '<span>' + esc(t('stop')) + '</span></button><button type="button" class="ek-link" data-ek="drop">' + esc(t('drop')) + '</button></div>' + hints();
            if (T.mode === 'type') return err + '<label class="ek-lab" for="ekText">' + esc(t('hintH')) + '</label><textarea id="ekText" class="ek-in" rows="6" maxlength="8000" placeholder="' + esc(t('typeP')) + '">' + esc(T.text) + '</textarea><button type="button" class="bx-btn" data-ek="send">' + esc(t('send')) + '</button><button type="button" class="ek-link" data-ek="speak">' + esc(t('mic')) + '</button>' + small();
            return err + '<button type="button" class="bx-btn ek-mic" data-ek="mic">' + SV(IC.mic) + '<span>' + esc(t('mic')) + '</span></button>' + hints() +
                '<div class="ek-or" role="group" aria-label="' + esc(t('or')) + '"><button type="button" data-ek="type">' + SV(IC.pen, 20) + '<span>' + esc(t('type')) + '</span></button><button type="button" data-ek="shot">' + SV(IC.cam, 20) + '<span>' + esc(t('shot')) + '</span></button><button type="button" data-ek="file">' + SV(IC.file, 20) + '<span>' + esc(t('file')) + '</span></button></div>' + small();
        }
        const hints = () => '<div class="ek-hints"><p>' + esc(t('hintH')) + '</p><ul>' + ['h1', 'h2', 'h3', 'h4'].map(k => '<li>' + esc(t(k)) + '</li>').join('') + '</ul></div>';
        const small = () => '<p class="ek-small">' + esc(t('limit', { n: LIMIT })) + ' ' + esc(t('priv')) + '</p>';
        function talkDraw() { D.querySelectorAll('[data-ek-talk]').forEach(el => { el.innerHTML = talkHTML(); }); }
        const mime = () => { const M = W.MediaRecorder; if (!M || !M.isTypeSupported) return ''; return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].filter(x => { try { return M.isTypeSupported(x); } catch (e) { return false; } })[0] || ''; };
        function micStart() {
            if (T.mode === 'rec' || T.mode === 'work') return; T.err = ''; T.keep = null; const gen = ++T.gen, nav = W.navigator;
            if (!nav.mediaDevices || !nav.mediaDevices.getUserMedia || !W.MediaRecorder) { T.err = 'eMic'; T.mode = 'type'; talkDraw(); return; }
            let AC = null; try { const A = W.AudioContext || W.webkitAudioContext; AC = A ? new A() : null; if (AC && AC.resume) AC.resume().catch(() => { }); } catch (e) { AC = null; }
            try { if (W.LowiMicSession && W.LowiMicSession.begin) W.LowiMicSession.begin(); } catch (e) { }
            nav.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(s => {
                if (gen !== T.gen) { s.getTracks().forEach(x => x.stop()); return; }
                const mt = mime(); let mr; try { mr = mt ? new W.MediaRecorder(s, { mimeType: mt, audioBitsPerSecond: 48000 }) : new W.MediaRecorder(s); } catch (e) { mr = new W.MediaRecorder(s); }
                const r = { mr, s, ac: AC, parts: [], mt: mr.mimeType || mt || 'audio/mp4', drop: false, raf: 0 }; T.rec = r; T.mode = 'rec'; T.at = Date.now();
                mr.ondataavailable = e => { if (e.data && e.data.size) r.parts.push(e.data); };
                mr.onstop = () => { const secs = (Date.now() - T.at) / 1000; free(r); if (r.drop) { T.mode = ''; talkDraw(); return; } if (secs < 2 || !r.parts.length) { T.mode = ''; T.err = 'eShort'; talkDraw(); return; } const b = new Blob(r.parts, { type: r.mt }); b64(b).then(x => read({ audio: x, mime: r.mt })); };
                mr.start(500); talkDraw(); level(r); clearInterval(T.tick); T.tick = setInterval(() => { D.querySelectorAll('.ek-clock').forEach(c => { c.textContent = clock(); }); if ((Date.now() - T.at) / 1000 >= MAX) micStop(false); }, 500);
            }).catch(() => { if (gen !== T.gen) return; try { if (AC) AC.close(); } catch (e) { } try { W.LowiMicSession.end(); } catch (e) { } T.err = 'eMic'; T.mode = ''; talkDraw(); });
        }
        /* the line that moves is the real loudness: still when nobody speaks */
        function level(r) {
            if (!r.ac) return; let an; try { an = r.ac.createAnalyser(); an.fftSize = 512; r.ac.createMediaStreamSource(r.s).connect(an); } catch (e) { return; } const buf = new Uint8Array(an.fftSize);
            (function step() { if (T.rec !== r) return; an.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; } const w = Math.round(Math.min(1, Math.sqrt(sum / buf.length) * 5) * 100); D.querySelectorAll('.ek-lev i').forEach(i => { i.style.transform = 'scaleX(' + Math.max(.02, w / 100) + ')'; }); r.raf = requestAnimationFrame(step); })();
        }
        function free(r) { clearInterval(T.tick); cancelAnimationFrame(r.raf); try { r.s.getTracks().forEach(x => x.stop()); } catch (e) { } try { if (r.ac) r.ac.close(); } catch (e) { } try { W.LowiMicSession.end(); } catch (e) { } if (T.rec === r) T.rec = null; }
        function micStop(drop) { const r = T.rec; T.gen++; if (!r) return; r.drop = !!drop; try { if (r.mr.state !== 'inactive') r.mr.stop(); else r.mr.onstop(); } catch (e) { free(r); T.mode = ''; talkDraw(); } }
        const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result || '').split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(b); });
        function choose(kind) {
            const i = D.createElement('input'); i.type = 'file'; i.accept = kind === 'shot' ? 'image/*' : '.csv,.txt,text/csv,text/plain'; i.style.display = 'none'; D.body.appendChild(i);
            i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (!f) return; if (kind === 'shot') shrink(f).then(x => read({ image: x })).catch(() => fail('eFile')); else if (f.size > 8e6) fail('eFile'); else f.text().then(x => { const b = E.bank(x); if (b) read({ text: b.text }); else fail('eFile'); }).catch(() => fail('eFile')); };
            i.click();
        }
        function shrink(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = D.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', .85).split(',')[1]; if (d) ok(d); else no(new Error('image')); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); }; im.src = u; }); }
        function fail(k) { T.err = k; T.mode = T.text && k !== 'eFile' ? 'type' : ''; talkDraw(); }
        async function read(body) {
            T.keep = body; T.err = ''; T.mode = 'work'; talkDraw(); const gen = ++T.gen;
            const A = W.LowiAsk, call = A && A.call; let j = null, code = '';
            try { j = call ? await Promise.race([call(Object.assign({ action: 'eat', lang: lg() }, body)), new Promise((ok, no) => setTimeout(() => no(Object.assign(new Error('slow'), { code: 'slow' })), 75000))]) : null; if (!j) code = 'fail'; } catch (e) { code = String(e && e.code || 'fail'); }
            if (gen !== T.gen) return;
            if (!j) { T.mode = ''; fail(code === 'limit' ? 'eLimit' : code === 'busy' || code === 'not_configured' ? 'eBusy' : code === 'sign_in' ? 'eSign' : 'eNet'); return; }
            const was = prof(), had = E.ready(was), h = E.clean(j.heard), some = h.items.length || h.avoid || h.care || h.goal || h.budget != null || h.blood || h.never;
            if (!h.items.length && !had || !some) { T.keep = null; fail('eFood'); return; }
            T.keep = null; T.text = ''; T.mode = ''; k.heard(j.heard);
        }
        function act(a) {
            const x = D.getElementById('ekText');
            if (a === 'mic' || a === 'speak') { if (x) T.text = x.value; T.mode = ''; micStart(); } else if (a === 'stop') micStop(false); else if (a === 'drop') micStop(true);
            else if (a === 'type') { T.mode = 'type'; T.err = ''; talkDraw(); const y = D.getElementById('ekText'); if (y) y.focus(); }
            else if (a === 'send') { T.text = x ? x.value.trim() : ''; if (T.text.length < 8) fail('eShort'); else read({ text: T.text }); }
            else if (a === 'shot' || a === 'file') choose(a); else if (a === 'again') { if (T.keep) read(T.keep); } else if (a === 'clear') { T.err = ''; talkDraw(); } else return false;
            return true;
        }
        return { html: talkHTML, act, draw: talkDraw, close: () => { if (T.rec) micStop(true); }, state: T };
    };
})(typeof window !== 'undefined' ? window : null);
