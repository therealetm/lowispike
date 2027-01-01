/* LOWiSPIKE · Circle games bar (29 Oct 2026, owner request on the call).
   Emmanuel: "schmeißen wir die [Shuffle und Swipe] einfach bei Circle rein ... eine Untermenüleiste machen, so wie beim
   Supermarkt ... wenn man auf Circle drückt, kann man dann ein Spiel auswählen", "ohne dass man das Gefühl hat, es öffnet neue
   Fenster", "Ruhezeit · Updates bleiben still ... kannst du raushauen, und dann kann da das sein, dass man auf Shuffle drückt",
   "Billard, Mischen und Swipen zusammen in ein Spiele-Menü" and "der Freundesbaum kommt auch in das Menü".
   5 Nov 2026 (Emmanuel: "Friend's Tree might be even unnecessary, so we can nuke it ... It doesn't bring any value"): the
   Freundesbaum is gone from the bar and from the app. Three tabs: Billard · Mischen · Swipen.

   So the Circle view gets one menu bar (the Spiele bar) in the strip where the quiet-hours line sat, built like the Supermarkt bar:
     Billard (the Circle room itself, the default) · Mischen · Swipen.
   Mischen and Swipen are the Kochen games; they rise in a panel right under the bar while the Circle header and the bar stay put
   and stay tappable, so it never feels like a new window. Tapping Billard (or any Circle
   tab, or back) closes it again. Kochen's own Mischen | Swipen switch and its title row are hidden there, the bar replaces them. */
(function (W, D) {
  'use strict';
  if (!W || !D || W.LowiCircleGames) return;
  const H = D.documentElement;
  const li = () => { const l = (H.lang || (W.localStorage && localStorage.getItem('lowispike.lang')) || 'de').slice(0, 2); return l === 'en' ? 0 : l === 'es' ? 2 : 1; };
  const L = (en, de, es) => [en, de, es][li()];
  const GAMES = [
    { id: 'billard', ic: '\uD83C\uDFB1', t: () => L('Billiards', 'Billard', 'Billar') },
    /* 24 Nov 2026 (Emmanuel: "nobody's using Shuffle the game, on Swipe the game. Not even me ... nuke it"): off: no longer in the bar */
    { id: 'mischen', ic: '\uD83D\uDD00', t: () => L('Shuffle', 'Mischen', 'Mezclar'), view: 'shuffle', off: true },
    { id: 'swipen', ic: '\uD83C\uDCCF', t: () => L('Swipe', 'Swipen', 'Deslizar'), view: 'swipe', off: true },
    /* Nov 8 2026 (Emmanuel: "vielleicht haben wir einfach einen Challenge-Raum ... Weekly Challenge, wo jeder mitmachen kann ... wie
       bei wo Mission und Shuffle ist, weil das ja fast auch wie ein Spiel ist"): the creator's week plan as this week's challenge.
       Which plan runs is picked by calendar week from CHALLENGES.
       8 Nov 2026, later (Emmanuel: "when clicking on challenge, it opens a new page ... it's very important that it is in the same
       style ... so it doesn't feel like it's opening a new page"): it is drawn in place under the bar like the other games
       (challenge-week.js), lit in the bar; the page overlay stays only as a fallback without challenge-week.js. */
    /* 29 Nov 2026 (Emmanuel: "the challenge room ... remove it from there completely and put it into the supermarket"): off the bar; it
       now opens in the kitchen (fridge-kitchen.js scene 'challenge', the 🏆 button and the top of Cook). select('challenge') goes there. */
    { id: 'challenge', ic: '\uD83C\uDFC6', t: () => L('Challenge', 'Challenge', 'Reto'), panel: true, off: true },
    /* 23 Nov 2026 (Emmanuel: "put ranking into the menu bar from circle"): Ranking left the top bar and opens from here */
    { id: 'rank', ic: '\uD83E\uDD47', t: () => L('Ranking', 'Ranking', 'Ranking'), rank: true },
    /* 2 Dec 2026 (Emmanuel: "family tree ... next to Ranking, in Circle. So we have Billiards, Ranking, Family tree"): out of People, into
       this bar. It shows in the same panel as Ranking (community-rooms-ui.js view 'tree'), the bars stay on top */
    { id: 'tree', ic: '\uD83C\uDF33', t: () => L('Family tree', 'Familienbaum', 'Árbol familiar'), view2: 'tree' },
    /* 7 Dec 2026 (Emmanuel: "Secret Santa, LOWiSPIKE Edition ... in Circle as a Christmas event"): the family Secret Santa (santa/),
       shown in a frame under the bar; the same page opens alone from the WhatsApp link with no sign-in */
    /* 13 Dec 2026 (Emmanuel: "My family already has the link ... It doesn't have to be in the app anymore"): off the bar; the santa/ page
       keeps its own link and nothing in the app opens it */
    { id: 'santa', ic: '\uD83C\uDF84', t: () => L('Christmas', 'Weihnachten', 'Navidad'), santa: true, off: true }
  ];
  /* the weekly rotation: the newest entry whose start week has come runs; add a plan here and it takes over on its week by itself */
  const CHALLENGES = [{ from: '2026-W45', id: 'fakeaway' }];
  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
    return { y, w, key: y + '-W' + (w < 10 ? '0' : '') + w };
  }
  function challengeNow(d) {
    const k = isoWeek(d || new Date()).key;
    let c = null; CHALLENGES.forEach(x => { if (x.from <= k && (!c || x.from >= c.from)) c = x; });
    return c;
  }
  function openChallenge() {
    const c = challengeNow(); if (!c) return false;
    const P = W.LowiStorePicks;
    if (c.id === 'fakeaway' && P && P.fakeaway) { P.fakeaway({ ch: isoWeek(new Date()).w }); return true; }
    return false;
  }
  let cur = 'billard', busy = false;

  const tab = () => { try { if (W.LowiHost && LowiHost.tab) return LowiHost.tab(); } catch (e) { } const a = D.querySelector('#main>.tab.active'); return a ? a.id.replace('tab-', '') : ''; };
  /* 4 Nov 2026 (Emmanuel: "selecting a Circle item changes content in place instead of unexpectedly changing the whole
     interface"): a game panel opens and closes through a tab switch underneath (Kochen draws the game), and that switch played the
     normal sideways page slide: on iPhone-size WebKit the whole Community page slid away for about two seconds and then snapped
     back. Circle's own switches are instant (LowiSections.instant, the same flag the X and back use), so only the panel changes. */
  const go = t => { try { if (W.LowiSections) W.LowiSections.instant = true; } catch (e) { } try { if (typeof W.goTab === 'function') W.goTab(t); } catch (e) { } };
  const community = () => D.getElementById('tab-foryou');
  /* the Circle view: Community open on its Circle tab and no chat thread on top */
  function circleOn() {
    const c = community(); if (!c || !c.classList.contains('active')) return false;
    let t = ''; try { t = W.LowiRoomsUI && LowiRoomsUI.tab ? LowiRoomsUI.tab() : ''; } catch (e) { }
    if (t !== 'room') return false;
    const p = D.getElementById('cmPaneChat');
    return !!p && !p.hasAttribute('data-room');
  }
  /* 23 Nov 2026 (Emmanuel: "there needs to be the same menu bar on ranking ... you can't get out of ranking"): Ranking is a tab of
     this bar, so the bar stays on top while the ranking shows */
  function rankOn() {
    let c = null; try { c = community(); } catch (e) { return false; } if (!c || !c.classList.contains('active')) return false;
    try { return !!(W.LowiRoomsUI && LowiRoomsUI.view && LowiRoomsUI.view() === 'rank'); } catch (e) { return false; }
  }
  /* 2 Dec 2026: the Family tree tab, the same way */
  function treeOn() {
    let c = null; try { c = community(); } catch (e) { return false; } if (!c || !c.classList.contains('active')) return false;
    try { return !!(W.LowiRoomsUI && LowiRoomsUI.view && LowiRoomsUI.view() === 'tree'); } catch (e) { return false; }
  }
  /* a Circle game panel (Kochen rising over Circle) */
  function gameOn() {
    if (cur !== 'mischen' && cur !== 'swipen') return false;
    if (tab() !== 'shelf') return false;
    /* 5 Nov 2026: after the phone's back from Mischen the host's tab name can still say shelf for a moment; the bar then kept
       showing Mischen over Billard. Kochen must really be the open page. */
    const sh = D.getElementById('tab-shelf'); if (!sh || !sh.classList.contains('active')) return false;
    const c = community();
    return !!c && c.classList.contains('holo-under');
  }

  function barHTML() {
    /* 24 Nov 2026 (Emmanuel: "we removed things but you didn't ... It looks weird"): the bar has as many equal columns as games (--csp-n) */
    try { H.style.setProperty('--csp-n', String(GAMES.filter(g => !g.off).length)); } catch (e) { }
    return GAMES.filter(g => !g.off).map(g => '<button type="button" class="csp-tab" role="tab" data-csp="' + g.id + '" aria-selected="' + (g.id === cur) + '"><span aria-hidden="true">' + g.ic + '</span>' + (g.santa && santaBadge() ? '<i class="csp-dot" aria-hidden="true"></i>' : '') + '<b>' + g.t() + '</b></button>').join('');
  }
  function ensureBar() {
    const pane = D.getElementById('cmPaneChat'); if (!pane) return null;
    let bar = D.getElementById('cspBar');
    if (!bar || bar.parentElement !== pane) {
      if (bar) bar.remove();
      bar = D.createElement('nav');
      bar.id = 'cspBar'; bar.className = 'csp-bar'; bar.setAttribute('role', 'tablist');
      const room = D.getElementById('cpRoom'), st = D.getElementById('csStatus');
      if (room && room.parentElement === pane) pane.insertBefore(bar, room);
      else if (st && st.parentElement === pane) st.after(bar);
      else pane.insertBefore(bar, pane.firstChild ? pane.firstChild.nextSibling : null);
    }
    bar.setAttribute('aria-label', L('Games', 'Spiele', 'Juegos'));
    const key = li() + ':' + cur + ':' + santaBadge();
    if (bar.dataset.k !== key) { bar.innerHTML = barHTML(); bar.dataset.k = key; }
    return bar;
  }
  function measure(bar) {
    if (!bar) return;
    const r = bar.getBoundingClientRect();
    if (r.height > 4) H.style.setProperty('--csp-top', Math.round(r.bottom + 6) + 'px');
  }
  function sync() {
    if (busy) return;
    const rank = rankOn(), tree = treeOn(), circle = circleOn() || rank || tree, game = gameOn();
    if (rank) cur = 'rank'; else if (tree) cur = 'tree'; else if (cur === 'rank' || cur === 'tree') cur = 'billard';
    if (cur === 'santa' && !circle) cur = 'billard';
    santaPane(cur === 'santa');
    if ((cur === 'mischen' || cur === 'swipen') && !game) cur = 'billard';
    if (cur === 'challenge' && !circle) cur = 'billard';
    challengePane(circle && cur === 'challenge');
    H.classList.toggle('csp-circle', circle || game);
    H.classList.toggle('csp-game', game);
    if (circle || game) { const bar = ensureBar(); if (circle) measure(bar); watchPane(); }
    else { const bar = D.getElementById('cspBar'); if (bar && bar.dataset.k !== li() + ':billard') { bar.innerHTML = barHTML(); bar.dataset.k = li() + ':billard'; } }
    try { if (W.LowiRoomsUI && W.LowiRoomsUI.note) W.LowiRoomsUI.note(); } catch (e) { }   /* 9 Dec 2026: Back steps through the Circle games too */
  }
  /* the Weekly Challenge panel lives in Circle's pane, under the bar, while Challenge is the chosen tab */
  function challengePane(on) {
    H.classList.toggle('csp-chal', !!on);
    const C = W.LowiChallenge; if (!C) return;
    /* 29 Nov 2026: the challenge now lives in the kitchen; Circle only takes back a pane that sits in its own chat pane (it unmounted the
       kitchen's pane, so the challenge in the kitchen was empty on Emmanuel's dad's phone) */
    try { const cw = D.getElementById('cwkPane'); if (on) { const p = D.getElementById('cmPaneChat'); if (p && !cw) C.mount(p); } else if (cw && cw.closest('#cmPaneChat')) C.unmount(); } catch (e) { }
  }
  let watched = null;
  function watchPane() {
    const pane = D.getElementById('cmPaneChat');
    if (!pane || pane === watched) return;
    watched = pane;
    try { new MutationObserver(() => { if (!D.getElementById('cspBar') || D.getElementById('cspBar').parentElement !== watched) soon(); }).observe(pane, { childList: true }); } catch (e) { }
  }
  let raf = 0;
  const soon = () => { if (raf) return; raf = (W.requestAnimationFrame || setTimeout)(() => { raf = 0; sync(); }); };

  /* Secret Santa: the santa/ page in a frame from under the bar to the bottom; it goes away with any other tab or when Circle closes */
  const santaBadge = () => { try { return +(localStorage.getItem('santa.badge') || 0) > 0 ? 1 : 0; } catch (e) { return 0; } };
  /* 9 Dec 2026 (LS-NO-POPUPS-3): a full page (sheet-page.css) with the round Back top left: Back, Escape and the phone's Back return
     to the Circle tab it was opened from */
  let santaEl = null, santaFrom = 'billard';
  function santaPane(on) {
    H.classList.toggle('csp-santa', !!on);
    if (on && !santaEl) {
      santaEl = D.createElement('div'); santaEl.id = 'cspSanta'; santaEl.className = 'csp-santa-pane';
      santaEl.setAttribute('role', 'dialog'); santaEl.setAttribute('aria-modal', 'true'); santaEl.setAttribute('aria-label', L('Christmas', 'Weihnachten', 'Navidad'));
      const b = D.createElement('button'); b.type = 'button'; b.className = 'csp-santa-back'; b.setAttribute('aria-label', L('Back', 'Zurück', 'Atrás'));
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.addEventListener('click', santaBack);
      const f = D.createElement('iframe'); f.title = 'Secret Santa'; f.src = 'santa/?in=1&lang=' + ['en', 'de', 'es'][li()];
      santaEl.appendChild(b); santaEl.appendChild(f); D.body.appendChild(santaEl);
    } else if (!on && santaEl) { santaEl.remove(); santaEl = null; }
  }
  function santaBack() { if (!santaEl) return; const to = santaFrom && santaFrom !== 'santa' ? santaFrom : 'billard'; select(GAMES.some(g => g.id === to && !g.off) ? to : 'billard'); if (cur === 'santa') { cur = 'billard'; sync(); } }
  D.addEventListener('keydown', e => { if (e.key !== 'Escape' || !santaEl || e.defaultPrevented) return; const m = e.target && e.target.closest ? e.target.closest('[aria-modal="true"]') : null; if (m && m !== santaEl) return; e.preventDefault(); santaBack(); });
  function select(id) {
    const g = GAMES.find(x => x.id === id); if (!g) return;
    if (g.santa && g.off) { if (cur === 'santa') { cur = 'billard'; sync(); } return; }
    if (g.santa) { if (cur !== 'santa') santaFrom = cur; try { if (rankOn() || treeOn()) W.LowiRoomsUI.setTab(false); if (tab() === 'shelf') go('foryou'); } catch (e) { } cur = 'santa'; sync(); const b = D.getElementById('cspBar'); if (b) { b.dataset.k = ''; ensureBar(); } return; }
    if (g.rank) { try { if (tab() === 'shelf') go('foryou'); W.LowiRoomsUI && W.LowiRoomsUI.showView('rank'); } catch (e) { console.error(e); } cur = 'rank'; sync(); return; }
    if (g.view2) { try { if (tab() === 'shelf') go('foryou'); W.LowiRoomsUI && W.LowiRoomsUI.showView(g.view2); } catch (e) { console.error(e); } cur = id; sync(); return; }
    if (g.panel && W.LowiKitchen) { W.LowiKitchen.open(); return; } /* 1 Jan 2027: the Fakeaway week is out of the app; its door is the Kitchen */
    if (g.panel && !(W.LowiChallenge && W.LowiChallenge.mount)) { openChallenge(); return; }
    /* from Ranking back to a Circle game: Circle first */
    try { if (rankOn() || treeOn()) W.LowiRoomsUI.setTab(false); } catch (e) { }
    busy = true;
    try {
      if (g.panel) {
        if (tab() === 'shelf') go('foryou');
        cur = id;
      } else if (id === 'billard') {
        if (tab() === 'shelf') go('foryou');
        cur = id;
      } else {
        const bar = D.getElementById('cspBar'); if (bar && tab() !== 'shelf') measure(bar);
        cur = id;
        try { if (W.LowiFood && LowiFood.setView) LowiFood.setView(g.view); else if (typeof W.ckView === 'function') W.ckView(g.view); } catch (e) { }
        H.classList.add('csp-game', 'csp-circle');
        if (tab() !== 'shelf') go('shelf');
        try { if (W.LOWI_SHELF && LOWI_SHELF.showTab) LOWI_SHELF.showTab(); } catch (e) { }
        const sb = D.getElementById('shBody'); if (sb) sb.scrollTop = 0;
        reveal(id);
      }
    } finally { busy = false; }
    sync();
    const bar = D.getElementById('cspBar'); if (bar) { bar.dataset.k = ''; ensureBar(); }
  }

  /* 29 Oct sweep: on a short phone (iPhone SE) the game's own buttons (Swipen's Rückgängig row, Mischen's main button) opened
     under the floating bottom back button (#lwBX) until the panel was scrolled by hand. Once the game has drawn, scroll the
     panel just enough that its main control ends above the button. Stops as soon as the user scrolls or switches game. */
  const MAIN = { mischen: '#r5Go', swipen: '.r3k-b' };
  /* how far to scroll so a control whose bottom is at ctrlBottom ends gap px above a button whose top is at bxTop */
  function need(ctrlBottom, bxTop, gap) {
    if (!(ctrlBottom > 0) || !(bxTop > 0)) return 0;
    const d = Math.ceil(ctrlBottom - (bxTop - (gap == null ? 8 : gap)));
    return d > 0 ? d : 0;
  }
  function reveal(id) {
    const sel = MAIN[id]; if (!sel || !D) return;
    const sb0 = D.getElementById('shBody');
    let user = false;
    const mark = () => { user = true; };
    /* Kochen redraws (and resets its scroll) a few times while the game opens, so check again until it has settled;
       a finger or wheel on the panel means the user is scrolling: leave it from then on */
    if (sb0 && sb0.addEventListener) ['touchstart', 'pointerdown', 'wheel'].forEach(ev => sb0.addEventListener(ev, mark, { passive: true, once: true }));
    const step = () => {
      if (user || cur !== id || tab() !== 'shelf') return;
      const sb = D.getElementById('shBody'), bx = D.getElementById('lwBX');
      if (!sb || !bx) return;
      const bs = W.getComputedStyle ? W.getComputedStyle(bx) : null, br = bx.getBoundingClientRect();
      if (!br.width || (bs && (bs.display === 'none' || bs.visibility === 'hidden' || +bs.opacity === 0))) return;
      let bottom = 0;
      D.querySelectorAll('#tab-shelf ' + sel).forEach(b => { const r = b.getBoundingClientRect(); if (r.width > 4 && r.height > 4) bottom = Math.max(bottom, r.bottom); });
      const d = need(bottom, br.top);
      if (d > 0) sb.scrollTop = Math.min(sb.scrollTop + d, Math.max(0, sb.scrollHeight - sb.clientHeight));
    };
    /* 29 Oct 03:02 check: on a slow open the back button only fades in after ~3.9 s, so a check that ended at 3 s always found it
       hidden and never scrolled (Rückgängig stayed under it, a tap on Undo closed the game). Keep checking until 7 s. */
    [200, 600, 1200, 2000, 3000, 4000, 5000, 7000].forEach(t => setTimeout(step, t));
    /* Under load the button settled even later than 7 s. It shows by getting its class changed (on / bx-settle off), so also
       check again after each class change of the button (its fade-in can take over a second on a busy phone), for up to 15 s. */
    try {
      const bx0 = D.getElementById('lwBX');
      if (bx0 && W.MutationObserver) {
        const mo = new W.MutationObserver(() => [260, 700, 1400, 2500].forEach(t => setTimeout(step, t)));
        mo.observe(bx0, { attributes: true, attributeFilter: ['class'] });
        setTimeout(() => { try { mo.disconnect(); } catch (e) { } }, 15000);
      }
    } catch (e) { }
  }

  /* taps */
  D.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const b = t.closest('#cspBar [data-csp]');
    if (b) { e.preventDefault(); e.stopPropagation(); if (b.dataset.csp !== cur || b.dataset.csp === 'billard') select(b.dataset.csp); return; }
    /* a tap on the Circle header while a game panel is up: back to Circle first, then the tap does what it always does */
    if (H.classList.contains('csp-game') && tab() === 'shelf' && t.closest('#tab-foryou')) { busy = true; cur = 'billard'; go('foryou'); busy = false; soon(); }
    /* Kochen only redraws itself fully while it is the open tab; inside Circle we redraw after a source or category tap */
    if (H.classList.contains('csp-game') && t.closest('#ckBar [data-ck]')) setTimeout(() => { try { if (tab() === 'shelf' && W.LOWI_SHELF && LOWI_SHELF.showTab) LOWI_SHELF.showTab(); } catch (er) { } }, 0);
  }, true);

  function boot() {
    try {
      new MutationObserver(soon).observe(H, { attributes: true, attributeFilter: ['class', 'lang'] });
      const main = D.getElementById('main') || D.body;
      /* only the attributes that change the view: a tab opening (class on #main>.tab), a Community tab (aria-selected), a chat thread (data-room) */
      new MutationObserver(soon).observe(main, { attributes: true, subtree: true, attributeFilter: ['aria-selected', 'data-room'] });
      const mo = new MutationObserver(soon);
      D.querySelectorAll('#main>.tab').forEach(t => mo.observe(t, { attributes: true, attributeFilter: ['class'] }));
      new MutationObserver(soon).observe(D.body, { childList: true });
    } catch (e) { }
    W.addEventListener('resize', soon);
    setInterval(() => { if (H.classList.contains('csp-circle') || circleOn()) sync(); }, 1500);
    sync();
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
  W.LowiCircleGames = { select, sync, current: () => cur, circleOn, gameOn, GAMES, need, isoWeek, challengeNow, CHALLENGES };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
