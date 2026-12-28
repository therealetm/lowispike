/* LOWiSPIKE Move: Mirror mode, deadlift (hip hinge) screen parts (Oct 23, 2026). Logic is in mirror-hinge-core.js; mirror-move.js
   owns the camera, the overlay and the lifecycle and calls in here when the routine is 'hinge'.
   - paint(): the side-view liquid-glass outline (same look as the front-view one), a bright "flat back" line along the back, a
     soft "hips back" arrow while it goes down, your own joints as dots while you get in place.
   - ui(): the card (set, reps, clean reps), the living rep bubble that pops on every rep (teal = clean, amber = a form cue),
     and Misty's little bubble with a line at each set. Speech: the rep number, the form cue, the set.
   - finishHTML(): the done sheet with sets, reps and clean reps, and the XP it paid or why none (d.xpNote, 27 Dec 2026). */
(function () {
    'use strict';
    const W = window, D = document, HC = W.LowiHingeCore;
    if (!HC) return;
    const rm = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const compName = () => { try { const c = W.LowiBirthCompanion && W.LowiBirthCompanion.get && W.LowiBirthCompanion.get(); return (c && c.name) || (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); } catch (e) { return (typeof window !== 'undefined' && window.LowiDefaultName ? window.LowiDefaultName() : 'Misty'); } };

    function placeArt(T, esc) {
        /* phone low on the floor, you side-on, 2.5 m away, hinging */
        return '<svg class="mm-art" viewBox="0 0 240 100" role="img" aria-label="' + esc(T('Phone low on the floor, you side-on, about 2.5 m away', 'Handy unten am Boden, du seitlich, etwa 2,5 m entfernt', 'Móvil abajo en el suelo, tú de lado, a unos 2,5 m')) + '"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M20 92h200" opacity=".35"/><rect x="40" y="64" width="13" height="24" rx="3"/><path d="M36 88h21" opacity=".5"/>' +
            '<circle cx="200" cy="40" r="8"/><path d="M193 46l-27 14M166 60l2 16l-4 16M166 60l-6 15l6 17M190 48l-2 30"/><circle cx="188" cy="80" r="5" opacity=".6"/>' +
            '<path d="M62 74l64 0" stroke-dasharray="4 6" opacity=".7"/><path d="M120 69l6 5-6 5" opacity=".7"/></g><text x="94" y="66" text-anchor="middle" fill="currentColor" font-size="13">2,5 m</text></svg>';
    }
    const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="5" r="2.2"/><path d="M15.5 7L8 11l1 5-1.5 5M8 11l-1.5 4.5L8 21M14.5 8l-.5 7"/><path d="M10 15.5h8"/></g></svg>';

    /* ---------- the outline ---------- */
    function stroke(c, pts, w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
    let shown = 0;
    function paint(c, s, view, now, opt) {
        opt = opt || {};
        const A = s.anchor, still = rm();
        /* ease the shown depth so a jump (you were faster than the guide) glides instead of snapping */
        shown += (s.depth - shown) * (still ? 1 : 0.35);
        const G = HC.ghost(A, HC.pose(shown, s.variant)), w = G.w;
        const aligning = s.phase === 'align' || s.phase === 'hold';
        const sync = s.phase === 'hold' || (s.a && (s.phase === 'follow') && Math.abs(s.a.tau - HC.pose(shown, s.variant).tau) < 12);
        const formWarn = s.form && (s.hint === 'backr');
        /* 28 Nov 2026: the clear figure (mirror-move.js LowiClearFigure): one bold outline, solid without the camera, tinted over it */
        const leg = [G.toe, G.ankle, G.knee, G.hip], arm = [G.sh, G.el, G.wr, G.hand];
        const tx = G.sh[0] - G.hip[0], ty = G.sh[1] - G.hip[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl * -G.dir, ny = tx / tl * -G.dir;
        const CF = W.LowiClearFigure;
        /* 29 Nov 2026 (Emmanuel: "the weights are missing ... it looks like the arm is pressing against the knee"): drawn in layers so it
           reads like a real lift. 1) the far leg and arm, darker, behind (sumo: the far foot set wide, so the wide stance shows),
           2) the body, 3) the barbell: a full-size plate (about 45 cm) on the bar in the hands, 4) the near arm on top with its own edge,
           so the straight arm hanging in front of the legs never melts into the knee. With the camera only the clear outline is drawn. */
        const solid = s.mode !== 'camera', dim = aligning && s.phase !== 'hold', sumo = s.variant === 'sumo';
        const back = sumo ? w * 1.25 : w * 0.28, sh2 = p => [p[0] - G.dir * back, p[1]];
        const farLeg = [sh2(G.toe), sh2(G.ankle), sumo ? [G.knee[0] - G.dir * w * 0.9, G.knee[1] - w * 0.15] : sh2(G.knee), G.hip];
        if (CF && solid) {
            CF(c, [{ line: [sh2(G.heel), farLeg[0]], w: w * 0.22 }, { line: farLeg.slice(1), w: w * 0.44 }, { line: [[G.sh[0] - G.dir * w * 0.12, G.sh[1]], [G.el[0] - G.dir * w * 0.12, G.el[1]], [G.wr[0] - G.dir * w * 0.12, G.wr[1]]], w: w * 0.26 }], w, { dim, solid, col: '196,150,52' });
        }
        if (CF) CF(c, [{ line: [G.heel, G.toe], w: w * 0.22 }, { line: leg.slice(1), w: w * 0.46 }, { line: [G.hip, G.sh], w: w * 0.96 }, { line: [G.sh, G.neck], w: w * 0.36 }, { circle: G.head, r: G.headR }].concat(solid ? [] : [{ line: arm.slice(0, 4), w: w * 0.28 }]), w,
            { sync, dim, solid });
        if (solid) {
            /* the bar sits in the hands; a plate's radius is about 0.125 of the body; it never sinks into the floor */
            const pr = (A.h || w * 6) * 0.125, floor = G.ankle[1] + (A.foot || w) * 0.08, cx = G.hand[0], cy = Math.min(G.hand[1], floor - pr);
            c.save();
            c.fillStyle = '#0a1020'; c.beginPath(); c.arc(cx, cy, pr + 3, 0, 6.283); c.fill();
            c.fillStyle = '#2b2b2e'; c.beginPath(); c.arc(cx, cy, pr, 0, 6.283); c.fill();
            c.strokeStyle = '#d9b26a'; c.lineWidth = Math.max(2, pr * 0.08); c.beginPath(); c.arc(cx, cy, pr * 0.86, 0, 6.283); c.stroke();
            c.fillStyle = '#4a4a50'; c.beginPath(); c.arc(cx, cy, pr * 0.5, 0, 6.283); c.fill();
            c.fillStyle = '#c3c9d1'; c.beginPath(); c.arc(cx, cy, pr * 0.14, 0, 6.283); c.fill();
            c.restore();
            /* the near arm, straight, hand closed on the bar */
            if (CF) CF(c, [{ line: [G.sh, G.el, G.wr, [cx, cy]], w: w * 0.3 }, { circle: [cx, cy], r: w * 0.2 }], w, { sync, dim, solid });
        }
        c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
        /* the flat back: a thick line along the back side of the torso, amber when the camera sees rounding */
        const off = w * 0.62, bk = [[G.hip[0] + nx * off, G.hip[1] + ny * off], [G.sh[0] + nx * off, G.sh[1] + ny * off]];
        stroke(c, bk, Math.max(6, w * 0.12), '#0a1020'); stroke(c, bk, Math.max(4, w * 0.08), formWarn ? '#ffb020' : '#ffffff');
        /* hips back: a bold arrow behind the hips while the outline goes down */
        if (s.phase === 'follow' && shown > 0.06 && shown < 0.96 && s.depth >= shown - 0.01) {
            const y = G.hip[1], x0 = G.hip[0] - G.dir * w * 0.55, x1 = x0 - G.dir * w * 0.9;
            for (const [lw, col] of [[Math.max(8, w * 0.13), '#0a1020'], [Math.max(5, w * 0.08), '#ffffff']]) { stroke(c, [[x0, y], [x1, y]], lw, col); stroke(c, [[x1 + G.dir * w * 0.24, y - w * 0.2], [x1, y], [x1 + G.dir * w * 0.24, y + w * 0.2]], lw, col); }
        }
        c.restore();
        /* proof the tracking is real: dots on your own joints (near side) while you get in place */
        if (aligning && opt.sm) {
            const S = HC.measure(opt.sm, view.W, view.H);
            if (S && S.seen) { c.fillStyle = 'rgba(255,255,255,.85)'; for (const k of ['ear', 'sh', 'el', 'wr', 'hip', 'knee', 'ankle', 'toe']) { const p = S[k]; if (p && S['ok' + k[0].toUpperCase() + k.slice(1)]) { c.beginPath(); c.arc(p[0], p[1], 4, 0, 6.283); c.fill(); } } }
        }
    }

    /* ---------- the card, the rep bubble, Misty ---------- */
    let key = '', lastCount = 0, lastSet = 0, lastSpokenHint = '', streak = 0, mistyT = 0, els = null;
    function reset() { key = ''; lastCount = 0; lastSet = 0; lastSpokenHint = ''; streak = 0; shown = 0; clearTimeout(mistyT); if (els) { els.rep.className = 'mh-rep'; els.misty.className = 'mh-misty'; } }
    function ensure(ov) {
        if (els && els.ov === ov) return els;
        const stage = ov.querySelector('.mm-stage');
        let rep = stage.querySelector('.mh-rep'), misty = stage.querySelector('.mh-misty');
        if (!rep) { rep = D.createElement('div'); rep.className = 'mh-rep'; rep.setAttribute('aria-hidden', 'true'); rep.innerHTML = '<b>0</b><small></small><i class="mh-burst"></i>'; stage.appendChild(rep); }
        if (!misty) { misty = D.createElement('div'); misty.className = 'mh-misty'; misty.setAttribute('aria-hidden', 'true'); misty.innerHTML = '<i class="mh-orb"><em></em><em></em></i><span class="mh-say"></span><i class="mh-cells"><em></em><em></em><em></em><em></em><em></em><em></em></i>'; stage.appendChild(misty); }
        els = { ov, rep, misty };
        return els;
    }
    function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    function mistySay(line, big) {
        if (!els) return;
        els.misty.querySelector('.mh-say').textContent = compName() + ': ' + line;
        els.misty.classList.add('on'); if (big) restart(els.misty, 'party');
        clearTimeout(mistyT); mistyT = setTimeout(() => { if (els) els.misty.classList.remove('on', 'party'); }, big ? 4200 : 2400);
    }
    function events(evs, d) {
        const T = d.T;
        for (const e of evs) {
            if (e.type === 'rep') {
                const b = els.rep; b.querySelector('b').textContent = e.inSet;
                b.classList.toggle('clean', !!e.clean); b.classList.toggle('fault', !e.clean);
                restart(b, 'pop');
                d.say(String(e.inSet), true);
                if (e.clean) { streak++; try { if (W.navigator.vibrate) W.navigator.vibrate(12); } catch (x) {} } else streak = 0;
                if (e.inSet === 1 && e.set === 1) mistySay(T('Here we go!', 'Los geht’s!', '¡Vamos!'));
                else if (e.clean && streak > 0 && streak % 3 === 0) mistySay(T(streak + ' clean in a row!', streak + ' saubere am Stück!', '¡' + streak + ' limpias seguidas!'));
            } else if (e.type === 'set') {
                const line = e.last ? T('All sets done. You looked after your back!', 'Alle Sätze geschafft. Gut auf deinen Rücken aufgepasst!', 'Todas las series. ¡Cuidaste tu espalda!')
                    : T('Set ' + e.set + ' done! ' + e.clean + ' of ' + e.reps + ' clean.', 'Satz ' + e.set + ' geschafft! ' + e.clean + ' von ' + e.reps + ' sauber.', '¡Serie ' + e.set + ' hecha! ' + e.clean + ' de ' + e.reps + ' limpias.');
                mistySay(line, true); restart(els.rep, 'setpop'); d.say(line, true); d.live(line);
            } else if (e.type === 'setstart') {
                els.rep.querySelector('b').textContent = '0'; els.rep.classList.remove('clean', 'fault');
                d.say(T('Set ' + e.set + '. Hips back, back long.', 'Satz ' + e.set + '. Hüfte nach hinten, Rücken lang.', 'Serie ' + e.set + '. Cadera atrás, espalda larga.'), true);
            } else if (e.type === 'cue') { d.say(e.text); d.live(e.text); lastSpokenHint = e.cue; }
        }
    }
    function ui(ov, s, flow, d) {
        const T = d.T, l = d.lang, R = flow.R || HC.ROUTINE;
        ensure(ov);
        const evs = flow.drain(); if (evs.length) events(evs, d);
        const aligning = s.phase === 'align' || s.phase === 'hold', resting = s.phase === 'rest', going = s.phase === 'follow' || s.phase === 'lost';
        els.rep.classList.toggle('on', going || resting);
        els.rep.querySelector('small').textContent = '/' + s.reps;
        const k = [s.phase, s.set, s.rep, s.hint, s.count, s.canHere, s.paused, s.mode, s.restLeft, s.clean].join('|');
        if (k === key) return; key = k;
        ov.querySelector('.mm-title b').textContent = HC.txt(R.n, l);
        ov.querySelector('.mm-title small').textContent = s.mode === 'camera' ? T('Camera on, stays on this device', 'Kamera an, bleibt auf dem Gerät', 'Cámara activa, se queda en el dispositivo') : T('Without camera', 'Ohne Kamera', 'Sin cámara');
        ov.querySelector('.mm-move b').textContent = aligning ? T('Get in place, side-on', 'In Position, seitlich', 'Colócate, de lado') : resting ? T('Rest', 'Pause', 'Descanso') : HC.txt(R.short, l) + ' · ' + T('Set ', 'Satz ', 'Serie ') + s.set + '/' + s.sets;
        ov.querySelector('.mm-left').textContent = aligning || s.phase === 'done' ? '' : resting ? s.restLeft + ' s' : s.rep + '/' + s.reps + ' ' + T('reps', 'Wdh.', 'rep.');
        ov.querySelector('.mm-cue').textContent = aligning ? HC.txt(R.place[1], l) : resting ? T('Next: set ', 'Gleich: Satz ', 'Ahora: serie ') + (s.set + 1) + ' · ' + s.reps + ' ' + T('reps', 'Wdh.', 'rep.') : s.cue;
        ov.querySelector('.mm-bar i').style.transform = 'scaleX(' + (resting ? 1 - s.restLeft / s.restTotal : s.done / s.totalReps).toFixed(3) + ')';
        const pill = ov.querySelector('.mm-pill'); pill.textContent = s.paused ? T('Paused', 'Pausiert', 'En pausa') : s.hintText;
        pill.className = 'mm-pill' + (s.hintText || s.paused ? ' on' : '') + (s.hint === 'good' || s.hint === 'hold' ? ' good' : '') + (s.hint === 'lost' || s.hint === 'dark' ? ' warn' : '') + (s.form ? ' form' : '');
        const cnt = ov.querySelector('.mm-count'); cnt.textContent = s.phase === 'count' ? s.count : ''; cnt.classList.toggle('on', s.phase === 'count');
        const meter = ov.querySelector('.mm-meter'), showM = s.mode === 'camera' && (going || resting) && s.done > 0;
        meter.hidden = !showM;
        if (showM) { meter.querySelector('span').textContent = T('Clean reps ', 'Saubere Wdh. ', 'Rep. limpias ') + s.clean + '/' + s.done; meter.querySelector('em').style.transform = 'scaleX(' + (s.clean / Math.max(1, s.done)).toFixed(2) + ')'; }
        ov.querySelector('[data-mm="here"]').hidden = !s.canHere;
        ov.querySelector('[data-mm="free"]').hidden = s.mode !== 'camera' || resting;
        const sk = ov.querySelector('[data-mm="skiprest"]'); if (sk) sk.hidden = !resting;
        const pb = ov.querySelector('[data-mm="pause"]'); pb.innerHTML = (s.paused ? d.ICON.play : d.ICON.pause) + '<span>' + d.esc(s.paused ? T('Resume', 'Weiter', 'Seguir') : T('Pause', 'Pause', 'Pausa')) + '</span>'; pb.hidden = aligning;
        /* voice: the count, the set, framing hints (form cues are spoken from their event) */
        if (s.phase === 'count' && s.count !== lastCount) { lastCount = s.count; d.say(String(s.count), true); }
        if (s.phase === 'follow' && s.set !== lastSet) { lastSet = s.set; if (s.set === 1) { const t = HC.txt(R.short, l) + '. ' + s.cue; d.say(t, true); d.live(t); } }
        if (s.hint !== lastSpokenHint) {
            lastSpokenHint = s.hint;
            if (s.hint && !s.form && s.hint !== 'good' && s.hint !== 'hold' && s.hint !== 'rest') { d.live(s.hintText); d.say(s.hintText); }
        }
    }
    function finishHTML(s, d) {
        const T = d.T, esc = d.esc, reps = s.done, clean = s.clean, cam = s.mode === 'camera';
        const line = cam ? T(reps + ' reps in ' + s.sets + ' sets, ' + clean + ' of them clean.', reps + ' Wiederholungen in ' + s.sets + ' Sätzen, ' + clean + ' davon sauber.', reps + ' repeticiones en ' + s.sets + ' series, ' + clean + ' limpias.')
            : T(reps + ' reps in ' + s.sets + ' sets with the outline.', reps + ' Wiederholungen in ' + s.sets + ' Sätzen mit dem Umriss.', reps + ' repeticiones en ' + s.sets + ' series con la silueta.');
        const sets = (s.history || []).map(h => '<li><b>' + esc(T('Set ', 'Satz ', 'Serie ') + h.set) + '</b><span>' + h.reps + ' ' + esc(T('reps', 'Wdh.', 'rep.')) + (cam ? ' · ' + h.clean + ' ' + esc(T('clean', 'sauber', 'limpias')) : '') + '</span></li>').join('');
        const name = HC.txt(HC.routineFor(s.variant).n, d.lang);
        return '<header class="mm-ph"><b>' + esc(T(name + ' done', name + ' geschafft', name + ' hecho')) + '</b><button type="button" class="mm-ic" data-mm="close" aria-label="' + esc(T('Close', 'Schließen', 'Cerrar')) + '">' + d.ICON.x + '</button></header>' +
            '<div class="mh-done"><p><b>' + esc(compName()) + ':</b> ' + esc(T('That is how you look after yourself.', 'So passt du gut auf dich auf.', 'Así te cuidas.')) + '</p></div>' +
            '<p class="mm-lead">' + esc(line) + ' ' + esc(T('Your camera is off again.', 'Deine Kamera ist wieder aus.', 'Tu cámara está apagada.')) + '</p>' + (d.xpNote ? '<p class="mm-xpnote' + (/^\+\d/.test(d.xpNote) ? ' mm-xpgot' : '') + '">' + esc(d.xpNote) + '</p>' : '') + '<ul class="mh-sets">' + sets + '</ul>' +
            '<div class="mm-acts"><button type="button" class="mm-btn mm-pri" data-mm="close">' + esc(T('Done', 'Fertig', 'Listo')) + '</button></div>';   /* 24 Dec 2026: one Done, back to the room */
    }

    /* Oct 24 2026: the three deadlifts as one centred row of one-word glass pills in the setup sheet (a radio group: the screen
       reader hears the full name, e.g. "Rumänisches Kreuzheben"), with the picked one's short line under it. */
    /* 24 Dec 2026 (tester: "Conventional" was clipped in its pill; a child does not know the three names): each style is a row with
       plain words ("Straight legs", "Classic", "Wide feet") and the proper name as the small second word. */
    function pickHTML(v, T, esc, l) {
        v = HC.vid(v);
        return '<div class="mh-var" role="radiogroup" aria-label="' + esc(T('Deadlift style', 'Kreuzheben-Variante', 'Tipo de peso muerto')) + '">' +
            HC.VORDER.map(k => { const V = HC.VARIANTS[k], on = k === v; return '<button type="button" class="mh-vb' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-mm="dlv" data-v="' + k + '" aria-label="' + esc(HC.txt(V.p, l) + ', ' + HC.txt(V.n, l)) + '"><b>' + esc(HC.txt(V.p, l)) + '</b><small>' + esc(HC.txt(V.w, l)) + '</small></button>'; }).join('') +
            '</div><p class="mh-vsub">' + esc(HC.txt(HC.VARIANTS[v].sub, l)) + '</p>';
    }

    /* the last deadlift you picked, on this device: just 'rdl' / 'conv' / 'sumo' */
    const PICK = 'lowi.mm.dl';
    const getPick = () => { let v = null; try { v = W.localStorage.getItem(PICK); } catch (e) {} return HC.vid(v); };
    const setPick = v => { try { W.localStorage.setItem(PICK, HC.vid(v)); } catch (e) {} };

    W.LowiMirrorHinge = { ID: HC.ID, getPick, setPick, ROUTINE: HC.ROUTINE, VORDER: HC.VORDER, vid: HC.vid, routineFor: HC.routineFor, ICON, placeArt, paint, ui, finishHTML, pickHTML, reset,
        makeFlow: (mode, lang, variant) => new HC.Flow({ mode, lang, variant }), measure: HC.measure };
})();
