/* LOWiSPIKE: the free account and the Home Screen, asked at a good moment (13 Dec 2026).
   Emmanuel, after a follower could not get the app onto the Home Screen: "we have to make getting into the app extremely easy ...
   chill with the Add to Home Screen a little bit ... like the apps you can try out", with the Starter Story lesson he sent: the
   sign-up after the wow, never before it.
   A new person now goes into the app without an account (store-page.js Open, herb-start.js name step, index.html R2.tryApp; the
   phone is marked localStorage lowi.gate "try"). This file asks for the free account, never as a wall:
   - after their first real thing (a meal logged or checked, water, a move, a scan, a fast started): once, a few seconds after it settled;
   - on a later day, when they come back: once that day, when Home is quiet.
   Later = not again today. Places that need an account (the Studio, signing in) open the account form themselves (R2.showGate).
   What comes after the account (the Home Screen) is a step of the same page (one-door.js; 30 Dec 2026). The two sheets "What phone do you
   have?" and "Which browser?" that stood here are gone: the phone knows both, and Emmanuel wants "one continuous thing".
   Never over setup, the sign-in screen, the tour, the store page or any other sheet: it waits until the screen is quiet.
   Stored on this phone only: localStorage lowi.acask.v1 = { since: first day seen trying, day: last day asked, n: times asked } */
(function (W, D) {
  'use strict';
  if (!W || !D || W.LowiAccountAsk) return;
  const KEY = 'lowi.acask.v1', GATE = 'lowi.gate';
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
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const R2 = () => W.LowiR2 || null;
  const account = () => { try { return !!(R2() && R2().isAccount && R2().isAccount()); } catch (e) { return false; } };
  const trying = () => { try { const g = localStorage.getItem(GATE); return g === 'try' || g === 'skip'; } catch (e) { return false; } };
  const setupDone = () => { try { const s = R2() && R2().S && R2().S(); return !!(s && s.setupDone); } catch (e) { return false; } };
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05; };
  /* the screen is quiet: nothing of setup, sign-in, tour, store page, chat panel or any sheet or dialog is up */
  function busy() {
    if (D.visibilityState && D.visibilityState !== 'visible') return 'hidden';
    const H = D.documentElement.classList;
    for (const c of ['gate-up', 'gate-boot', 'lsp-open', 'g1-touring', 'rd-chat', 'b3-camon', 'mf-on']) if (H.contains(c)) return c;
    if (vis(D.getElementById('r2ob')) || vis(D.querySelector('.hs-ivov.on'))) return 'setup';
    try { const T = W.LowiTutorial; if (T && T.isOn && T.isOn()) return 'tour'; const why = T && T.busyBy && T.busyBy(); if (why) return why; } catch (e) { }
    for (const el of D.querySelectorAll('[aria-modal="true"], .r2-ov, #sheetwrap.open')) if (vis(el)) return '#' + (el.id || 'sheet');
    return '';
  }
  let waitT = 0;
  /* run fn once the screen has been quiet for a moment; give up after a minute (the next chance comes with the next real thing) */
  function whenQuiet(fn, delay) {
    clearTimeout(waitT); let quiet = 0, tries = 0;
    const tick = () => { if (busy()) quiet = 0; else quiet++; if (quiet >= 2) return fn(); if (++tries > 45) return; waitT = setTimeout(tick, 1400); };
    waitT = setTimeout(tick, delay == null ? 2500 : delay);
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
    return false;
  }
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
  W.LowiAccountAsk = { ask, busy, _wantAsk: wantAsk, _dayKey: dayKey };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
