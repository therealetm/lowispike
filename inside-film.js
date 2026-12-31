/* inside-film.js (30 Dec 2026, DECISIONS.md "films of the world inside you"). Emmanuel: "We could be using ai videos within our app ... Really
   showcasing the metabolic world inside ur body cellular." and "your Opus 5.6, you can generate videos with just code".
   Four short films, made by us with code (no video service, no person, nothing bought): sugar rushing in, fiber slowing it, insulin opening
   the cell, a moving muscle taking sugar. They answer the question a LOWiSCORE leaves open: why?
   - tile(pct, lvl): one row with a still picture, for the page that shows the score (the meal page). Nothing plays by itself.
   - open(kind): one page, one film at a time, one short sentence under it, one button. The person's own tap started it, so the film runs;
     Reduce Motion, "save data" and a phone that refuses show the picture with a Play button instead. No sound, no countdown.
   What is said is general and true for everybody: no number, no promise, nothing about this person's body.
   Films: media/inside/<name>.mp4 + .jpg + -s.jpg, 720 x 900, 6 or 7 seconds, made to loop (tools/inside-film/README.md). window.LowiInsideFilm = { tile, open, close, isOpen, plan, TX } */
(function (root) {
    'use strict';
    const TX = {
        tile: ['See what happens inside you', 'Sieh, was in dir passiert', 'Mira qué pasa dentro de ti'], tileS: ['Short film', 'Kurzer Film', 'Película corta'],
        title: ['Inside you', 'In deinem Körper', 'Dentro de ti'], back: ['Back', 'Zurück', 'Atrás'], next: ['Next', 'Weiter', 'Siguiente'], done: ['Done', 'Fertig', 'Listo'], play: ['Play', 'Abspielen', 'Reproducir'],
        of: ['Film {i} of {n}', 'Film {i} von {n}', 'Película {i} de {n}'], miss: ['The film did not load. Check your internet and tap Play.', 'Der Film hat nicht geladen. Prüf dein Internet und tippe auf Abspielen.', 'La película no se cargó. Revisa tu internet y toca Reproducir.'],
        rush: ['Sugar rushes in', 'Der Zucker kommt schnell', 'El azúcar llega rápido'], rushS: ['White bread, sweets and juice turn into sugar fast. A lot of it reaches your blood at once.', 'Weißbrot, Süßes und Saft werden schnell zu Zucker. Viel davon kommt auf einmal in dein Blut.', 'El pan blanco, los dulces y el zumo se vuelven azúcar enseguida. Mucho llega de golpe a tu sangre.'],
        slow: ['Fiber slows the sugar', 'Ballaststoffe bremsen Zucker', 'La fibra frena el azúcar'], slowS: ['Vegetables and beans work like a net. The sugar gets through bit by bit.', 'Gemüse und Bohnen wirken wie ein Netz. Der Zucker kommt nur nach und nach durch.', 'Las verduras y las legumbres son como una red. El azúcar pasa poco a poco.'],
        door: ['Insulin is the key', 'Insulin ist der Schlüssel', 'La insulina es la llave'], doorS: ['It opens the door of a cell. The sugar goes in and becomes energy.', 'Es öffnet die Tür einer Zelle. Der Zucker geht hinein und wird zu Energie.', 'Abre la puerta de una célula. El azúcar entra y se convierte en energía.'],
        move: ['Moving helps', 'Bewegung hilft', 'Moverte ayuda'], moveS: ['Muscles that work take in sugar too. A short walk after eating is a good start.', 'Muskeln, die arbeiten, holen sich auch Zucker. Ein kurzer Spaziergang nach dem Essen ist ein guter Anfang.', 'Los músculos que trabajan también toman azúcar. Un paseo corto después de comer es un buen comienzo.']
    };
    const DIR = 'media/inside/', V = '1';
    /* the story of this plate: a friendly one starts with the net, every other one with the rush */
    const calm = (pct, lvl) => (pct != null && isFinite(pct) ? +pct >= 80 : lvl === 'low');
    const plan = kind => (kind === 'calm' ? ['slow', 'door', 'move'] : ['rush', 'door', 'slow', 'move']);
    if (typeof module === 'object' && module.exports) { module.exports = { TX, plan, calm, DIR }; return; }
    const D = root.document; if (!D || root.LowiInsideFilm) return;
    const li = () => { let l = ''; try { l = (root.LowiLang && root.LowiLang.get && root.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const t = (k, v) => String(TX[k][li()]).replace(/\{(\w)\}/g, (m, x) => (v && v[x] != null ? v[x] : m));
    /* <name>.jpg = the film's first picture (no jump when it starts), <name>-s.jpg = the one that tells the story by itself */
    const file = (n, e) => DIR + n + '.' + e + '?v=' + V, tells = n => file(n + '-s', 'jpg');
    const still = () => { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!(root.navigator.connection && root.navigator.connection.saveData); } catch (e) { return false; } };
    const PLAY = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg>';
    const BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    function css() {
        if (D.getElementById('ifmCss')) return; const s = D.createElement('style'); s.id = 'ifmCss'; s.setAttribute('data-tb-keep', '');
        s.textContent = 'button.ifm-t{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:72px;margin:14px 0 0;padding:8px 14px 8px 8px;border:1px solid rgba(214,232,255,.22);border-radius:16px;background:#0b1412;color:#fff;font-family:inherit;text-align:left;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
            'button.ifm-t i{position:relative;flex:none;display:grid;place-items:center;width:56px;height:56px;border-radius:12px;overflow:hidden;background:#050908}button.ifm-t img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 35%}button.ifm-t svg{position:relative;width:26px;height:26px;color:#fff;filter:drop-shadow(0 1px 3px #000)}' +
            'button.ifm-t>span{flex:1;min-width:0;display:grid;gap:2px}button.ifm-t b{font-size:16px;line-height:1.25;font-weight:750;overflow-wrap:anywhere}button.ifm-t small{font-size:14px;line-height:1.3;color:rgba(255,255,255,.72)}button.ifm-t em{flex:none;font-style:normal;font-size:24px;line-height:1;color:rgba(255,255,255,.6)}button.ifm-t:active{transform:scale(.985)}button.ifm-t:focus-visible{outline:2px solid #4ff5d2;outline-offset:2px}' +
            '.ifm-p{position:fixed;inset:0;display:flex;flex-direction:column;box-sizing:border-box;background:#050908;color:#fff;font-family:var(--font,-apple-system,system-ui,sans-serif);padding:calc(env(safe-area-inset-top,0px) + 8px) 0 calc(env(safe-area-inset-bottom,0px) + 14px);overflow:hidden;overscroll-behavior:contain}.ifm-p *{box-sizing:border-box}' +
            '.ifm-h{flex:none;display:grid;grid-template-columns:46px 1fr 46px;align-items:center;gap:8px;padding:0 14px 8px}.ifm-h b{font-size:18px;font-weight:750;text-align:center}.ifm-h button{display:grid;place-items:center;width:46px;height:46px;padding:0;border:1px solid rgba(214,232,255,.22);border-radius:14px;background:#101413;color:#fff;cursor:pointer}.ifm-h small{font-size:14px;color:rgba(255,255,255,.72);text-align:right;white-space:nowrap}' +
            '.ifm-f{position:relative;flex:1 1 auto;min-height:0;display:grid;place-items:center}.ifm-f{container-type:size}.ifm-f video,.ifm-f img{position:absolute;inset:0;margin:auto;width:100%;height:100%;object-fit:contain}@supports (width:1cqw){.ifm-f video,.ifm-f img{width:min(100cqw,80cqh);height:min(125cqw,100cqh);-webkit-mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent)}}.ifm-f video{opacity:0}.ifm-p.run .ifm-f video{opacity:1}.ifm-f button{position:relative;display:flex;align-items:center;gap:10px;min-height:56px;padding:0 24px;border:0;border-radius:16px;background:#4ff5d2;color:#04231c;font-family:inherit;font-size:18px;font-weight:750;line-height:1;cursor:pointer}.ifm-p.run .ifm-f button,.ifm-p.wait .ifm-f button{display:none}' +
            '.ifm-b{flex:none;width:100%;max-width:560px;margin:0 auto;padding:12px 20px 0;min-height:136px}.ifm-b h2{margin:0 0 6px;font-size:24px;line-height:1.2;font-weight:800}.ifm-b p{margin:0;font-size:17px;line-height:1.4;color:rgba(255,255,255,.86)}.ifm-b p[role=alert]{margin-top:8px;padding:10px 12px;border-radius:12px;background:#3a1313;color:#fff;font-size:15px}.ifm-b p[hidden]{display:none}' +
            '.ifm-n{flex:none;width:calc(100% - 40px);max-width:520px;min-height:56px;margin:14px auto 0;border:0;border-radius:16px;background:#4ff5d2;color:#04231c;font-family:inherit;font-size:18px;font-weight:750;cursor:pointer}.ifm-p button:active{transform:scale(.985)}.ifm-p button:focus-visible{outline:2px solid #fff;outline-offset:3px}' +
            '@media (max-height:640px){.ifm-b h2{font-size:20px}.ifm-b p{font-size:15px}.ifm-b{min-height:112px;padding-top:8px}.ifm-n{margin-top:8px}}@media (prefers-reduced-motion:reduce){.ifm-p button:active,button.ifm-t:active{transform:none}}';
        D.head.appendChild(s);
    }
    function tile(pct, lvl) {
        css(); const k = calm(pct, lvl) ? 'calm' : 'rush';
        return '<button type="button" class="ifm-t" data-ifm="' + k + '" data-noi18n><i aria-hidden="true"><img alt="" loading="lazy" decoding="async" src="' + tells(plan(k)[0]) + '">' + PLAY + '</i><span><b>' + esc(t('tile')) + '</b><small>' + esc(t('tileS')) + '</small></span><em aria-hidden="true">›</em></button>';
    }
    let P = null;
    function topZ() { let z = 260; D.querySelectorAll('[data-lowi-page],.lm-page,.r2-ov.on').forEach(e => { const v = parseInt(e.style.zIndex || root.getComputedStyle(e).zIndex, 10); if (v >= z && v < 100000) z = v + 1; }); return z; }
    function say(m) { const p = P && P.el.querySelector('[role=alert]'); if (p) { p.hidden = !m; p.textContent = m || ''; } }
    function run(tapped) {
        const p = P; if (!p) return; const v = p.v, n = p.i; say('');
        if (!tapped && still()) return;
        p.el.classList.add('wait'); clearTimeout(p.late); p.late = setTimeout(() => { if (P === p && p.i === n && !p.el.classList.contains('run')) stuck(); }, 12000);
        const src = file(p.list[n], 'mp4'); if (v.getAttribute('src') !== src) v.src = src;
        let r = null; try { r = v.play(); } catch (e) { return stuck(); }
        /* refused (low power mode): the picture and a Play button, no message; a film that cannot be fetched says so ("error" below) */
        if (r && r.catch) r.catch(() => { if (P === p && p.i === n && !v.error) p.el.classList.remove('wait'); });
    }
    function stuck() { const p = P; if (!p) return; clearTimeout(p.late); p.el.classList.remove('wait', 'run'); say(t('miss')); }
    function show(i) {
        const p = P; if (!p) return; p.i = i; const k = p.list[i], q = s => p.el.querySelector(s); clearTimeout(p.late);
        p.el.classList.remove('run', 'wait'); try { p.v.pause(); p.v.removeAttribute('src'); p.v.load(); } catch (e) { }
        q('.ifm-f img').src = still() ? tells(k) : file(k, 'jpg'); q('.ifm-h small').textContent = (i + 1) + ' / ' + p.list.length; q('.ifm-h small').setAttribute('aria-label', t('of', { i: i + 1, n: p.list.length }));
        q('.ifm-b h2').textContent = t(k); q('.ifm-b p').textContent = t(k + 'S'); q('.ifm-n').textContent = t(i < p.list.length - 1 ? 'next' : 'done'); say('');
        if (p.list[i + 1] && root.Image) new root.Image().src = file(p.list[i + 1], 'jpg');
        run(false);
    }
    function open(kind) {
        if (P) return P.el; css(); const el = D.createElement('div'), from = D.activeElement;
        el.className = 'ifm-p'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('title')); el.setAttribute('data-lowi-page', 'inside'); el.setAttribute('data-rda', 'skip'); el.setAttribute('data-noi18n', ''); el.setAttribute('data-sfx', 'none'); el.style.zIndex = String(topZ());
        el.innerHTML = '<div class="ifm-h"><button type="button" class="ifm-back" data-ifm-a="back" aria-label="' + esc(t('back')) + '">' + BACK + '</button><b>' + esc(t('title')) + '</b><small></small></div>' +
            '<div class="ifm-f"><img alt="" decoding="async"><video muted loop playsinline webkit-playsinline disablepictureinpicture preload="auto" aria-hidden="true" tabindex="-1"></video><button type="button" data-ifm-a="play">' + PLAY + '<span>' + esc(t('play')) + '</span></button></div>' +
            '<div class="ifm-b" aria-live="polite"><h2></h2><p></p><p role="alert" hidden></p></div><button type="button" class="ifm-n" data-ifm-a="next"></button>';
        D.body.appendChild(el); const v = el.querySelector('video'); v.muted = true;
        P = { el, v, i: 0, list: plan(kind), from, late: 0 };
        v.addEventListener('playing', () => { if (P && P.v === v && v.getAttribute('src')) { clearTimeout(P.late); P.el.classList.remove('wait'); P.el.classList.add('run'); say(''); } });
        v.addEventListener('error', () => { if (P && P.v === v && v.getAttribute('src')) stuck(); });
        el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ifm-a]'); if (!b || !P) return; const a = b.getAttribute('data-ifm-a'); if (a === 'play') { if (v.error) { v.removeAttribute('src'); v.load(); } run(true); } else if (a === 'next' && P.i < P.list.length - 1) show(P.i + 1); else back(); });
        el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); return; } if (e.key !== 'Tab') return; const f = [...el.querySelectorAll('button')].filter(b => b.offsetParent !== null), i = f.indexOf(D.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } });
        try { const S = root.LowiBackStack; if (S && S.push) S.push('inside', () => close(true), { label: t('back') }); } catch (e) { }
        show(0); try { el.querySelector('.ifm-n').focus({ preventScroll: true }); } catch (e) { }
        return el;
    }
    /* one step back: the film before is not a step, the page is */
    function back() { try { const S = root.LowiBackStack; if (S && S.top && S.top() && S.top().id === 'inside') { S.back(); return; } } catch (e) { } close(); }
    function close(viaStack) {
        const p = P; if (!p) return false; P = null; clearTimeout(p.late);
        if (viaStack !== true) { try { const S = root.LowiBackStack; if (S && S.drop) S.drop('inside'); } catch (e) { } }
        try { p.v.pause(); p.v.removeAttribute('src'); p.v.load(); } catch (e) { }
        p.el.remove(); try { if (p.from && p.from.isConnected && p.from.focus) p.from.focus({ preventScroll: true }); } catch (e) { }
        return true;
    }
    D.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-ifm]'); if (!b) return; e.preventDefault(); open(b.getAttribute('data-ifm')); });
    /* the phone goes to the background: the film rests, and runs on when the person is back */
    D.addEventListener('visibilitychange', () => { if (!P || !P.el.classList.contains('run')) return; try { if (D.hidden) P.v.pause(); else { const r = P.v.play(); if (r && r.catch) r.catch(() => { }); } } catch (e) { } });
    root.LowiInsideFilm = { tile, open, close, isOpen: () => !!P, plan, TX };
})(typeof window !== 'undefined' ? window : globalThis);
