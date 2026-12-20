/* LOWiSPIKE: the free account and the Home Screen, asked at a good moment (13 Dec 2026).
   Emmanuel, after a follower could not get the app onto the Home Screen: "we have to make getting into the app extremely easy ...
   chill with the Add to Home Screen a little bit ... like the apps you can try out", with the Starter Story lesson he sent: the
   sign-up after the wow, never before it.
   A new person now goes into the app without an account (store-page.js Open, herb-start.js name step, index.html R2.tryApp; the
   phone is marked localStorage lowi.gate "try"). This file asks for the free account, never as a wall:
   - after their first real thing (a meal logged or checked, water, a move, a scan, a fast started): once, a few seconds after it settled;
   - on a later day, when they come back: once that day, when Home is quiet.
   Later = not again today. Places that need an account (the Studio, signing in) open the account form themselves (R2.showGate).
   Right after the account exists (index.html doSignup calls afterSignup), the Home Screen: in a phone's browser one calm sheet offers
   it, and "Show me how" opens the guide that carries the sign-in over (daily-ritual.js LowiRitual.openA2, LowiHandoff). In an app's
   own browser (TikTok, Instagram ...) the sheet offers Safari / the browser first, because Add to Home Screen does not exist there.
   Never over setup, the sign-in screen, the tour, the store page or any other sheet: it waits until the screen is quiet.
   Stored on this phone only: localStorage lowi.acask.v1 = { since: first day seen trying, day: last day asked, n: times asked } */
(function (W, D) {
  'use strict';
  if (!W || !D || W.LowiAccountAsk) return;
  const KEY = 'lowi.acask.v1', GATE = 'lowi.gate';
  const UA = (W.navigator && navigator.userAgent) || '';
  const TX = {
    en: { h: 'Save your progress', p: 'A free account keeps {c} and everything you log safe, on any phone. It takes 20 seconds.', go: 'Create free account', have: 'I already have an account', later: 'Later',
      ih: 'Put it on your Home Screen?', ip: 'Then LOWiSPIKE opens like an app, full screen, and you stay signed in.', show: 'Show me how', not: 'Not now',
      qp: 'What phone do you have?', qpS: 'Then you see how to put LOWiSPIKE on your Home Screen, step by step.', qb: 'Which browser are you using right now?', qbS: 'The steps are different in each one.', pIos: 'iPhone', pIpad: 'iPad', pAnd: 'Android', bSafari: 'Safari', bChrome: 'Chrome', bSamsung: 'Samsung Internet', bFirefox: 'Firefox', bEdge: 'Edge', bIn: 'Inside TikTok or Instagram',
      sh: 'Open it in Safari', sp: 'Your account is saved. In Safari you can put LOWiSPIKE on your Home Screen and stay signed in.', bh: 'Open it in your browser', bp: 'Your account is saved. In your phone’s browser you can put LOWiSPIKE on your Home Screen and stay signed in.', safari: 'Open in Safari', copy: 'Copy link', copied: 'Link copied. Paste it in Safari.', copiedB: 'Link copied. Paste it in your browser.' },
    de: { h: 'Fortschritt sichern', p: 'Mit einem kostenlosen Konto bleiben {c} und alles, was du einträgst, sicher, auf jedem Handy. Dauert 20 Sekunden.', go: 'Kostenloses Konto erstellen', have: 'Ich habe schon ein Konto', later: 'Später',
      ih: 'Auf den Home-Bildschirm legen?', ip: 'Dann öffnet sich LOWiSPIKE wie eine App, im Vollbild, und du bleibst angemeldet.', show: 'Zeig mir wie', not: 'Jetzt nicht',
      qp: 'Welches Handy hast du?', qpS: 'Dann siehst du Schritt für Schritt, wie LOWiSPIKE auf deinen Home-Bildschirm kommt.', qb: 'Welchen Browser nutzt du gerade?', qbS: 'Die Schritte sind in jedem anders.', pIos: 'iPhone', pIpad: 'iPad', pAnd: 'Android', bSafari: 'Safari', bChrome: 'Chrome', bSamsung: 'Samsung Internet', bFirefox: 'Firefox', bEdge: 'Edge', bIn: 'In TikTok oder Instagram',
      sh: 'In Safari öffnen', sp: 'Dein Konto ist gesichert. In Safari kannst du LOWiSPIKE auf den Home-Bildschirm legen und bleibst angemeldet.', bh: 'Im Browser öffnen', bp: 'Dein Konto ist gesichert. Im Browser deines Handys kannst du LOWiSPIKE auf den Home-Bildschirm legen und bleibst angemeldet.', safari: 'In Safari öffnen', copy: 'Link kopieren', copied: 'Link kopiert. Füg ihn in Safari ein.', copiedB: 'Link kopiert. Füg ihn in deinem Browser ein.' },
    es: { h: 'Guarda tu progreso', p: 'Con una cuenta gratis, {c} y todo lo que registras quedan a salvo, en cualquier móvil. Son 20 segundos.', go: 'Crear cuenta gratis', have: 'Ya tengo una cuenta', later: 'Más tarde',
      ih: '¿La pones en tu pantalla de inicio?', ip: 'Así LOWiSPIKE se abre como una app, a pantalla completa, y sigues con tu sesión.', show: 'Muéstrame cómo', not: 'Ahora no',
      qp: '¿Qué móvil tienes?', qpS: 'Así ves paso a paso cómo poner LOWiSPIKE en tu pantalla de inicio.', qb: '¿Qué navegador usas ahora mismo?', qbS: 'Los pasos cambian en cada uno.', pIos: 'iPhone', pIpad: 'iPad', pAnd: 'Android', bSafari: 'Safari', bChrome: 'Chrome', bSamsung: 'Samsung Internet', bFirefox: 'Firefox', bEdge: 'Edge', bIn: 'Dentro de TikTok o Instagram',
      sh: 'Ábrela en Safari', sp: 'Tu cuenta está guardada. En Safari puedes poner LOWiSPIKE en tu pantalla de inicio y seguir con tu sesión.', bh: 'Ábrela en tu navegador', bp: 'Tu cuenta está guardada. En el navegador de tu móvil puedes poner LOWiSPIKE en tu pantalla de inicio y seguir con tu sesión.', safari: 'Abrir en Safari', copy: 'Copiar enlace', copied: 'Enlace copiado. Pégalo en Safari.', copiedB: 'Enlace copiado. Pégalo en tu navegador.' }
  };
  /* ---------- pure parts (tests/account-ask.test.cjs) ---------- */
  const dayKey = d => { d = new Date(d == null ? Date.now() : d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const days = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
  /* should the account be asked now? why: 'first' (their first real thing) | 'back' (they came back on a later day) */
  function wantAsk(st, ctx) {
    const c = ctx || {}, s = st || {};
    if (!c.trying || c.account || !c.setupDone) return false;
    /* 13 Dec 2026 (Emmanuel: "they can play 2 rounds, and then it takes them to the registration"): every second finished ride
       round asks, whatever else was asked today; Later still lets them keep playing */
    if (c.why === 'rounds') return (c.rounds || 0) >= 2 && (c.rounds || 0) % 2 === 0;
    if (s.day === c.today) return false;                       /* at most once a day; Later = not again today */
    if ((s.n || 0) >= 3 && s.day && days(s.day, c.today) < 3) return false;   /* after three Laters: every third day at most */
    if (c.why === 'back') return !!s.since && s.since < c.today;
    return c.why === 'first';
  }
  const lang = () => { let l = ''; try { l = (W.LowiLang && LowiLang.get && LowiLang.get()) || localStorage.getItem('lowispike.lang') || navigator.language || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2).toLowerCase(); return TX[l] ? l : 'en'; };
  const t = (k, o) => String((TX[lang()] || TX.en)[k] || TX.en[k] || k).replace(/\{(\w+)\}/g, (m, n) => (o && o[n] != null ? o[n] : m));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ios = () => /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && ((W.navigator && navigator.maxTouchPoints) || 0) > 1);
  const android = () => /Android/i.test(UA);
  const inapp = () => /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|Bytedance|BytedanceWebview|trill_|Snapchat|LinkedInApp|Pinterest|Line\//i.test(UA);
  const standalone = () => { try { return !!(navigator.standalone || (W.matchMedia && matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const R2 = () => W.LowiR2 || null;
  const account = () => { try { return !!(R2() && R2().isAccount && R2().isAccount()); } catch (e) { return false; } };
  const trying = () => { try { const g = localStorage.getItem(GATE); return g === 'try' || g === 'skip'; } catch (e) { return false; } };
  const setupDone = () => { try { const s = R2() && R2().S && R2().S(); return !!(s && s.setupDone); } catch (e) { return false; } };
  function companion() { try { const I = W.LowiHerbIdentity; const c = I && I.current && I.current(); if (c && c.name) return c.name; } catch (e) { } try { const s = R2().S(); if (s && s.herb && s.herb.name) return s.herb.name; } catch (e) { } return 'Misty'; }
  function art() { try { const B = W.LowiBirthCompanion; if (B && B.has && B.has() && B.svg) return '<div class="aa-art" aria-hidden="true">' + B.svg(null, { size: 96 }) + '</div>'; } catch (e) { } return ''; }
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05; };
  /* the screen is quiet: nothing of setup, sign-in, tour, store page, chat panel or any sheet or dialog is up */
  function busy() {
    if (D.visibilityState && D.visibilityState !== 'visible') return 'hidden';
    const H = D.documentElement.classList;
    for (const c of ['gate-up', 'gate-boot', 'lsp-open', 'g1-touring', 'rd-chat', 'b3-camon', 'mf-on']) if (H.contains(c)) return c;
    if (vis(D.getElementById('r2ob')) || vis(D.querySelector('.hs-ivov.on')) || vis(D.getElementById('aaSheet'))) return 'setup';
    try { const T = W.LowiTutorial; if (T && T.isOn && T.isOn()) return 'tour'; const why = T && T.busyBy && T.busyBy(); if (why) return why; } catch (e) { }
    for (const el of D.querySelectorAll('[aria-modal="true"], .r2-ov, #sheetwrap.open')) if (vis(el)) return '#' + (el.id || 'sheet');
    return '';
  }
  let waitT = 0, sheet = null;
  /* run fn once the screen has been quiet for a moment; give up after a minute (the next chance comes with the next real thing) */
  function whenQuiet(fn, delay) {
    clearTimeout(waitT); let quiet = 0, tries = 0;
    const tick = () => { if (busy()) quiet = 0; else quiet++; if (quiet >= 2) return fn(); if (++tries > 45) return; waitT = setTimeout(tick, 1400); };
    waitT = setTimeout(tick, delay == null ? 2500 : delay);
  }
  function css() {
    if (D.getElementById('aaCss')) return;
    const st = D.createElement('style'); st.id = 'aaCss';
    st.textContent = '.aa-ov{position:fixed;inset:0;z-index:2147482500;display:flex;align-items:flex-end;justify-content:center;background:var(--r2-scrim,rgba(0,0,0,.45))}' +
      '.aa-sh{width:100%;max-width:480px;box-sizing:border-box;padding:22px 22px calc(18px + env(safe-area-inset-bottom,0px));border-radius:28px 28px 0 0;background:var(--r2-sheet,#0e111a);color:var(--r2-ink,#f8f5ed);text-align:center;box-shadow:0 -12px 40px rgba(0,0,0,.35)}' +
      '.aa-ov.in .aa-sh{animation:aaUp .32s cubic-bezier(.2,.8,.2,1)}@keyframes aaUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}' +
      '.aa-art{width:96px;height:96px;margin:-4px auto 6px}.aa-art svg{width:100%;height:100%}' +
      '.aa-sh h2{margin:4px 0 8px;font-size:21px;line-height:1.2;font-weight:700}.aa-sh p{margin:0 auto 18px;max-width:34ch;color:var(--r2-mut,#a19c90);font-size:15px;line-height:1.4}' +
      '.aa-sh .r2-btn{margin-top:10px}.aa-sh .r2-link{display:block;margin:8px auto 0;min-height:44px}' +
      '@media (prefers-reduced-motion: reduce){.aa-ov.in .aa-sh{animation:none}}';
    D.head.appendChild(st);
  }
  function close() { const o = sheet; sheet = null; if (o) o.remove(); D.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape' && sheet) { e.preventDefault(); const b = sheet.querySelector('[data-aa="later"],[data-aa="not"]'); if (b) b.click(); else close(); } }
  function open(inner, label) {
    close(); css();
    const o = D.createElement('div'); o.className = 'aa-ov' + (reduced() ? '' : ' in'); o.id = 'aaSheet'; o.setAttribute('data-noi18n', '');
    o.innerHTML = '<div class="aa-sh" role="dialog" aria-modal="true" aria-labelledby="aaH">' + inner + '</div>';
    o.addEventListener('click', e => { if (e.target === o) { const b = o.querySelector('[data-aa="later"],[data-aa="not"]'); if (b) b.click(); else close(); } });
    D.body.appendChild(o); sheet = o; D.addEventListener('keydown', onKey, true);
    const f = o.querySelector('.r2-btn.pri'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { }
    o.setAttribute('data-aa-open', label || '');
    return o;
  }
  /* ---------- the account ---------- */
  function ask(why) {
    const cur = read();
    if (!wantAsk(cur, { trying: trying(), account: account(), setupDone: setupDone(), today: dayKey(), why, rounds: cur.r || 0 })) return false;
    const s = read(); s.day = dayKey(); s.n = (s.n || 0) + 1; write(s);
    /* 20 Dec 2026 (one-door; Emmanuel: "we need to make a universal because it's getting too much and annoying"): the question IS the one
       sign-up sheet now (one-door.js), with its own line on top, not a sheet that leads to another screen. Same moments, same
       "not again today": closing it is "Later". */
    try { const Dr = W.LowiOneDoor; if (Dr && Dr.open && W.LowiOneDoorHost) { Dr.open({ why: 'keep', focus: false }); return true; } } catch (x) { }
    const o = open(art() + '<h2 id="aaH">' + esc(t('h')) + '</h2><p>' + esc(t('p', { c: companion() })) + '</p>' +
      '<button type="button" class="r2-btn pri big" data-aa="go">' + esc(t('go')) + '</button>' +
      '<button type="button" class="r2-btn ghost big" data-aa="later">' + esc(t('later')) + '</button>' +
      '<button type="button" class="r2-link in" data-aa="have">' + esc(t('have')) + '</button>', 'account');
    o.addEventListener('click', e => { const b = e.target.closest('[data-aa]'); if (!b) return; const a = b.getAttribute('data-aa');
      if (a === 'later') { close(); return; }
      if (a === 'go' || a === 'have') { close(); try { R2().showGate(a === 'go' ? 'signup' : 'signin'); } catch (x) { } } });
    return true;
  }
  /* ---------- the Home Screen, right after the account exists ---------- */
  /* 13 Dec 2026, later (Emmanuel: "after they registered ... that's when you hit them with: what phone do you have? what browser do
     you use? and then, based on that, the tutorial on how to add it to the Home Screen"): two questions, then the guide for exactly
     that phone and browser (install-guide.js, through daily-ritual.js openA2). Not now on either question ends it for this visit. */
  const BROWSERS = { ios: [['safari', 'bSafari'], ['crios', 'bChrome'], ['inapp', 'bIn']], android: [['chrome', 'bChrome'], ['samsung', 'bSamsung'], ['firefox', 'bFirefox'], ['edge', 'bEdge'], ['inapp', 'bIn']] };
  const ipad = () => /iPad/.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && (navigator.maxTouchPoints || 0) > 1);
  function notNow() { close(); try { sessionStorage.setItem('lowi.a2hs.x', '1'); } catch (x) { } }   /* and the Today note stays away for this visit */
  function askBrowser(dev) {
    const o = open('<h2 id="aaH">' + esc(t('qb')) + '</h2><p>' + esc(t('qbS')) + '</p>' +
      BROWSERS[dev].map(b => '<button type="button" class="r2-btn ghost big" data-aa="br" data-v="' + b[0] + '">' + esc(t(b[1])) + '</button>').join('') +
      '<button type="button" class="r2-link in" data-aa="not">' + esc(t('not')) + '</button>', 'browser');
    o.addEventListener('click', e => { const b = e.target.closest('[data-aa]'); if (!b) return; const a = b.getAttribute('data-aa');
      if (a === 'not') return notNow();
      if (a === 'br') { const v = b.getAttribute('data-v'); close(); try { if (W.LowiRitual && LowiRitual.openA2) LowiRitual.openA2({ dev, browser: v }); } catch (x) { } } });
    return true;
  }
  function homeScreen() {
    if (standalone() || !(ios() || android()) || !account()) return false;
    const o = open(art() + '<h2 id="aaH">' + esc(t('qp')) + '</h2><p>' + esc(t('qpS')) + '</p>' +
      '<button type="button" class="r2-btn ghost big" data-aa="dev" data-v="ios">' + esc(t(ipad() ? 'pIpad' : 'pIos')) + '</button>' +
      '<button type="button" class="r2-btn ghost big" data-aa="dev" data-v="android">' + esc(t('pAnd')) + '</button>' +
      '<button type="button" class="r2-link in" data-aa="not">' + esc(t('not')) + '</button>', 'phone');
    o.addEventListener('click', e => { const b = e.target.closest('[data-aa]'); if (!b) return; const a = b.getAttribute('data-aa');
      if (a === 'not') return notNow();
      if (a === 'dev') askBrowser(b.getAttribute('data-v')); });
    return true;
  }
  function afterSignup() { whenQuiet(homeScreen, 2800); }
  /* ---------- when ---------- */
  function first() { if (wantAsk(read(), { trying: trying(), account: account(), setupDone: setupDone(), today: dayKey(), why: 'first' })) whenQuiet(() => ask('first'), 3500); }
  ['lowi:meal-logged', 'lowi:care', 'lowi:scan-verdict', 'lowi:water', 'lowi:mirror-done', 'lowi:fast-start'].forEach(n => W.addEventListener(n, first));
  D.addEventListener('lowi:meal-logged', first);
  function rounds(n) { if (wantAsk(read(), { trying: trying(), account: account(), setupDone: setupDone(), today: dayKey(), why: 'rounds', rounds: n })) whenQuiet(() => ask('rounds'), 1200); }
  /* a finished ride round (not quit) counts; the second one asks for the free account */
  W.addEventListener('lowi:ride-finish', e => { if (e && e.detail && e.detail.quit) return; const s = read(); s.r = (s.r || 0) + 1; write(s); rounds(s.r); });
  function boot() {
    if (!trying() || account()) return;
    const s = read(); if (!s.since && setupDone()) { s.since = dayKey(); write(s); }
    if (wantAsk(read(), { trying: true, account: false, setupDone: setupDone(), today: dayKey(), why: 'back' })) whenQuiet(() => ask('back'), 8000);
  }
  if (D.readyState === 'complete') setTimeout(boot, 4000); else W.addEventListener('load', () => setTimeout(boot, 4000));
  W.addEventListener('lowi:setup-done', () => { const s = read(); if (!s.since) { s.since = dayKey(); write(s); } });
  W.LowiAccountAsk = { ask, afterSignup, homeScreen, askBrowser, close, busy, _wantAsk: wantAsk, _TX: TX, _dayKey: dayKey };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
