/* studio/paywall.js (20 Dec 2026, Emmanuel: "make it so creator studio can be viewed but only used by members who pay (let me set the
   price)"). The Studio's one paywall sheet.
   - Everyone looks around the whole Studio: its tabs, the Swipe file, the Download cards, the School, every page that only shows
     things. Nothing opens by itself: a background request the server refuses (for example a check whether the server knows a
     feature) never brings up a sheet. Before 20 Dec 2026 such a check opened the full-page "Members only" wall the moment a
     non-member opened the Studio tab, so they saw a lock instead of the Studio.
   - The moment someone USES a tool (record, the gold Write, upload, AI pictures, the knowledge chat, a download, adding a video
     by link) this sheet comes up instead, in the app's teal glass: what members get, the price the owner set (cents and
     currency from the member function's status, which reads public.studio_settings), one "Become a member" (the existing Stripe
     checkout, studio/member.js buy) and "Not now". Members, the owner and everyone while the owner's payment lock is open never
     see it (decide() below; the server checks again in every Studio function).
   - Someone without an account gets the app's one sign-up sheet first (LowiOneDoor in the app around the Studio tab, else the
     Studio's own "Sign in or register" sheet with door-return.js). Once the account is there the paywall follows.
   - Before leaving for the door or for Stripe the wish is kept on the phone (localStorage lowi.studio.want, 2 hours): after
     paying they land back in the Studio on the same tab with "You're a member"; when the checkout was started from the app's
     Studio tab, the Studio page sends them back to the app (lowi.studio.reopen tells the app to open the Studio tab).
   The sheet lives in #mlock, so studio/pages.js closes it with the round Back, the phone's Back and Escape (one step). */
(function () {
  'use strict';
  var CUR = ['eur', 'usd', 'gbp', 'chf'];
  var WANT = 'lowi.studio.want', REOPEN = 'lowi.studio.reopen', WANT_MS = 2 * 3600e3;
  /* the tools: a tap on one of these is "using" the Studio. Everything else (tabs, rows that open pages, tiles, Back) is looking. */
  var USE = ['[data-h="go"]', '[data-h="camgo"]', '[data-h="film"]', '[data-h="rec"]', '[data-h="add"]', '[data-h="mUp"]', '[data-h="mic"]',
    '[data-h="pme"]', /* 29 Dec 2026: not the food video (pfood): it is made on the phone, costs nothing and is for everyone */ '[data-h="talkGo"]', '[data-h="dlTalk"]', '[data-h="dlCh"]', '[data-h="dlTx"]', '[data-h="dlVid"]',
    '[data-p="rec"]', '[data-p="new"]', '[data-sw="plus"]', '#cmShut'];
  var TX = {
    title: ['Members use the Studio', 'Mitglieder nutzen das Studio', 'Los miembros usan el Studio'],
    subAi: ['Looking around is free. To make videos with it, become a member.', 'Umschauen ist gratis. Um damit Videos zu machen, werde Mitglied.', 'Mirar es gratis. Para crear vídeos con él, hazte miembro.'],
    subView: ['Members see the full strategy and the transcript of every video.', 'Mitglieder sehen die ganze Strategie und das Transkript jedes Videos.', 'Los miembros ven la estrategia completa y la transcripción de cada vídeo.'],
    gets: ['What you get', 'Das bekommst du', 'Lo que obtienes'],
    g1: ['Your AI writes the text for every video', 'Deine KI schreibt den Text für jedes Video', 'Tu IA escribe el texto de cada vídeo'],
    g2: ['Film once for TikTok and YouTube', 'Einmal filmen für TikTok und YouTube', 'Graba una vez para TikTok y YouTube'],   /* 31 Dec 2026: the companion left the camera on 13 Dec */
    g6: ['Your own AI makes videos with your face', 'Deine eigene KI macht Videos mit deinem Gesicht', 'Tu propia IA hace vídeos con tu cara'],
    g7: ['The Creator Community', 'Die Creator Community', 'La comunidad Creator'],
    g3: ['The full strategy of every viral video', 'Die ganze Strategie jedes viralen Videos', 'La estrategia completa de cada vídeo viral'],
    g4: ['Ask your channels and PDFs anything', 'Frag deine Kanäle und PDFs alles', 'Pregunta lo que quieras a tus canales y PDFs'],
    g5: ['Every lesson of the Creator School', 'Alle Lektionen der Creator School', 'Todas las lecciones de la Creator School'],   /* 30 Dec 2026: one subscription for everything in here */
    month: ['a month', 'im Monat', 'al mes'],
    /* 30 Dec 2026 (night, Emmanuel): the price framing. The Muse credit is always EUR 21 (the Muse Power price), whatever the prices are. */
    credit: ['€21 Muse credit is inside this price.', '21 € Muse-Guthaben sind in diesem Preis drin.', 'Este precio incluye 21 € de crédito Muse.'],
    see: ['See what you can make', 'Sieh, was du machen kannst', 'Mira lo que puedes crear'],
    orig: ['The original', 'Das Original', 'El original'],
    remake: ['Made with the Studio', 'Mit dem Studio gemacht', 'Hecho con el Studio'],
    talkLine: ['Talk video, copied from {c}', 'Talkvideo, kopiert von {c}', 'Vídeo hablado, copiado de {c}'],
    foodLine: ['Food video, copied from {c}', 'Essensvideo, kopiert von {c}', 'Vídeo de comida, copiado de {c}'],
    views: ['{v} views', '{v} Aufrufe', '{v} visualizaciones'],
    end: ['Pay month by month. End it any time, right here in the Studio.', 'Du zahlst Monat für Monat. Kündigen geht jederzeit, direkt hier im Studio.', 'Pagas mes a mes. Puedes cancelar cuando quieras, aquí mismo en el Studio.'],   /* 30 Dec 2026: true since member.js mine() */
    welcome: ['You’re a member. Go ahead.', 'Du bist Mitglied. Leg los.', 'Ya eres miembro. Adelante.'],
    preview: ['Preview: this is what people see', 'Vorschau: Das sehen die Leute', 'Vista previa: esto es lo que ve la gente']
  };
  function lang(l) { return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function tx(k, l) { var a = TX[k]; return a ? a[lang(l)] : k; }
  /* 1200 + 'eur' + 'de' -> "12 €"; nothing for an unknown currency or no price */
  function price(cents, currency, l) {
    var c = String(currency || 'eur').toLowerCase(), n = (Number(cents) || 0) / 100; if (!(n > 0) || CUR.indexOf(c) < 0) return '';
    try { return n.toLocaleString(l === 'de' ? 'de-DE' : l === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: c.toUpperCase(), minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2}); } catch (e) { return c.toUpperCase() + ' ' + n; }
  }
  /* s = {signed, member: true | false | null (not known yet), owner, open} -> 'none' | 'door' | 'pay'
     'none' also while membership is not known yet: the server checks every Studio request itself and answers members_only. */
  function decide(s) {
    s = s || {};
    if (s.owner || s.member === true) return 'none';
    if (!s.signed) return 'door';
    if (s.open) return 'none';
    return s.member === false ? 'pay' : 'none';
  }
  /* the wish kept on the phone: {k: 'ai' | 'view', step: 'door' | 'pay', hub, at}; null when there is none or it is too old */
  function fresh(j, now) { return j && typeof j === 'object' && (j.step === 'door' || j.step === 'pay') && (now - (+j.at || 0)) >= 0 && (now - (+j.at || 0)) < WANT_MS ? j : null; }
  /* is this element (or one of its parents) a tool? */
  function tool(el) { return !!(el && el.closest && el.closest(USE.join(','))); }
  /* the framing: a list price only counts above the member price; with no list set, the opening pair (299 over 277) shows */
  function framing(cents, listCents) {
    var c = Number(cents) || 0, l = Number(listCents) || 0;
    if (!l && c === 27700) l = 29900;
    return {member: c, list: l > c ? l : 0, credit: 21};
  }
  var core = {CUR: CUR, USE: USE, TX: TX, WANT: WANT, REOPEN: REOPEN, WANT_MS: WANT_MS, price: price, decide: decide, fresh: fresh, tx: tx, framing: framing};
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }

  var W = window, D = document, H = D.documentElement;
  if (W.StudioPaywall) return;
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var HUB = /[?&]hub=1/.test(W.location.search);
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  function M() { return W.StudioMember || null; }
  function state() { var m = M(); return m && m.state ? m.state() : {signed: false, member: null, owner: false, open: false, done: false}; }
  function now() { return Date.now(); }
  function want() { try { return fresh(JSON.parse(localStorage.getItem(WANT) || 'null'), now()); } catch (e) { return null; } }
  function keep(k, step) { try { localStorage.setItem(WANT, JSON.stringify({k: k === 'view' ? 'view' : 'ai', step: step, hub: HUB, at: now()})); } catch (e) { } }
  function drop() { try { localStorage.removeItem(WANT); } catch (e) { } }

  var SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var IC = {
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    cam: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/>',
    map: '<path d="M4 19V10M10 19V5M16 19v-7M22 19H2"/>',
    ask: '<path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/>',
    cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.6V16c1.4 1.3 3.3 2 5.5 2s4.1-.7 5.5-2v-4.4"/>'
  };
  function ic(n) { return '<svg ' + SVG + '>' + IC[n] + '</svg>'; }
  var KIND = 'ai', PREVIEW = false, LAST_TAP = 0;

  /* the examples: real pairs from the member function's "examples" answer, asked for once per sheet opening */
  var PAIRS = null, PAIRS_ASKED = false;
  function pairsHTML() {
    if (!PAIRS || !PAIRS.length) return '';
    return '<p class="pw-lab">' + esc(tx('see', L)) + '</p><div class="pw-pairs">' + PAIRS.map(function (x) {
      var who = (x.creator || '') + (x.handle && x.handle !== x.creator ? ' ' + x.handle : ''), line = tx(x.kind === 'talk_video' ? 'talkLine' : 'foodLine', L).replace('{c}', who || x.handle || '') + (x.views ? ' · ' + tx('views', L).replace('{v}', Number(x.views).toLocaleString(L === 'de' ? 'de-DE' : 'en-US')) : '');
      return '<figure class="pw-pair"><div class="pw-dual"><a class="pw-orig" href="' + esc(x.link) + '" target="_blank" rel="noopener"><span>' + esc(tx('orig', L)) + '</span><b>' + esc(x.hook || who) + '</b></a>' +
        '<video class="pw-remake" src="' + esc(x.url) + '" playsinline preload="metadata" aria-label="' + esc(tx('remake', L)) + '"></video></div>' +
        '<figcaption>' + esc(line) + '</figcaption></figure>';
    }).join('') + '</div>';
  }
  function askPairs() {
    if (PAIRS_ASKED) return; PAIRS_ASKED = true;
    var sb = W.__studioSB; if (!sb || !sb.auth || !sb.auth.getSession) return;
    sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) return null;
      return fetch('https://vnfwmifmsfecascwaody.supabase.co/functions/v1/member', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd', Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify({action: 'examples'})});
    }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) { if (j && Array.isArray(j.pairs)) { PAIRS = j.pairs; paint(); } }).catch(function () {});
  }
  /* the price, clean: the struck list price stands in its own element, the member price's sign in its own span (30 Dec 2026:
     in Emmanuel's screenshot the euro sign of the member price rendered struck/overlapped) */
  function priceHTML(s) {
    var f = framing(s.cents, s.listCents), cur = s.currency, mp = price(f.member, cur, L); if (!mp) return '';
    var lp = f.list ? price(f.list, cur, L) : '';
    return (lp ? '<p class="pw-was"><s>' + esc(lp) + '</s></p>' : '') +
      '<p class="pw-price"><b>' + esc(mp) + '</b> <span>' + esc(tx('month', L)) + '</span></p>' +   /* the old line "your AI agent is separate" is gone: the credit is inside */
      '<p class="pw-sep">' + esc(tx('credit', L)) + '</p>';
  }
  function html() {
    var s = state(), p = price(s.cents, s.currency, L), m = M(), shared = !PREVIEW && KIND !== 'ai' && W.StudioShared && W.StudioShared();
    var sub = shared && m && m.text ? m.text('pBody') : tx(KIND === 'view' ? 'subView' : 'subAi', L);
    var go = m && m.text ? (s.busy ? m.text('opening') : s.done || PREVIEW ? m.text('go') : m.text('checking')) : 'Become a member';
    var no = m && m.text ? m.text('notNow') : 'Not now';
    return '<div class="pw-scrim" data-pw="x" aria-hidden="true"></div>' +
      '<div class="pw-card" role="dialog" aria-modal="true" aria-labelledby="pwh" aria-describedby="pws">' +
      '<span class="pw-grab" aria-hidden="true"></span>' +
      (PREVIEW ? '<p class="pw-pv">' + esc(tx('preview', L)) + '</p>' : '') +
      '<span class="pw-ic" aria-hidden="true">' + ic('star') + '</span>' +
      '<h2 id="pwh" class="pw-h">' + esc(tx('title', L)) + '</h2><p id="pws" class="pw-sub">' + esc(sub) + '</p>' +
      /* 31 Dec 2026: the price and the button first, what is in it below: nobody scrolls to decide, and the tab bar covers no button */
      priceHTML(s) +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block pw-go"' + (PREVIEW ? ' data-pw="x"' : ' data-mg="buy"') + (!PREVIEW && (s.busy || !s.done) ? ' disabled' : '') + '>' + esc(go) + '</button>' +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block pw-no" data-pw="x">' + esc(no) + '</button>' +
      (s.msg && !PREVIEW ? '<p class="pw-note" role="status">' + esc(s.msg) + '</p>' : '') +
      (p ? '<p class="pw-sep pw-end">' + esc(tx('end', L)) + '</p>' : '') +
      '<p class="pw-lab">' + esc(tx('gets', L)) + '</p><ul class="pw-gets">' +
      [['pen', 'g1'], ['cam', 'g2'], ['ask', 'g6'], ['map', 'g3'], ['ask', 'g4'], ['cap', 'g5'], ['ask', 'g7']].map(function (g) { return '<li>' + ic(g[0]) + '<span>' + esc(tx(g[1], L)) + '</span></li>'; }).join('') + '</ul>' +
      pairsHTML() + '</div>';
  }
  function el() {
    var m = D.getElementById('mlock');
    if (!m) { m = D.createElement('section'); m.id = 'mlock'; m.hidden = true; D.body.appendChild(m); }
    m.className = 'pw'; m.removeAttribute('data-ld-door');   /* a door's own ground would cover the Studio under the sheet */
    return m;
  }
  function paint() { var m = D.getElementById('mlock'); if (!m || m.hidden || !m.classList.contains('pw')) return false; var f = D.activeElement && m.contains(D.activeElement) ? (D.activeElement.classList.contains('pw-no') ? '.pw-no' : '.pw-go') : ''; m.innerHTML = html(); if (f) { var b = m.querySelector(f); if (b) try { b.focus({preventScroll: true}); } catch (e) { } } return true; }
  function open(kind, preview) {
    KIND = kind === 'view' ? 'view' : 'ai'; PREVIEW = !!preview;
    var m = el(); m.innerHTML = html(); m.hidden = false; askPairs();
    var b = m.querySelector(PREVIEW ? '.pw-no' : '.pw-go'); if (b && b.disabled) b = m.querySelector('.pw-no');
    if (b) try { b.focus({preventScroll: true}); } catch (e) { }
    return true;
  }
  function close() { var m = D.getElementById('mlock'); if (m && !m.hidden) m.hidden = true; PREVIEW = false; }
  /* the app's one sign-up sheet (one-door.js) lives in the app around the Studio tab: same site, so it can be asked directly */
  function appDoor() {
    try { var P = W.parent; if (!HUB || P === W || !P.LowiOneDoor || !P.LowiOneDoor.open) return false; if (!(P.LowiOneDoor.isOpen && P.LowiOneDoor.isOpen())) P.LowiOneDoor.open({why: 'studio'}); return true; } catch (e) { return false; }
  }
  /* show(kind): what a tap on a tool (or the server's members_only) leads to. Returns false when nothing is in the way. */
  function show(kind, o) {
    o = o || {};
    if (o.preview) return open(kind, true);
    var s = state(), d = decide(s);
    if (d === 'none' && !o.force) return false;
    if (d === 'door' || (!s.signed && o.force)) { keep(kind, 'door'); if (appDoor()) return true; var m = M(); return m && m.doorSheet ? (m.doorSheet(kind), true) : false; }
    return open(kind, false);
  }
  /* member.js buy() calls this right before it leaves for Stripe */
  function leaving() { keep(KIND, 'pay'); }

  /* a tap on a tool: the sheet instead of the tool, before the tool's own handler runs */
  D.addEventListener('click', function (e) {
    LAST_TAP = now();
    if (!tool(e.target)) return;
    var d = decide(state()); if (d === 'none') return;
    e.preventDefault(); e.stopImmediatePropagation();
    show('ai');
  }, true);
  D.addEventListener('pointerdown', function () { LAST_TAP = now(); }, true);
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') LAST_TAP = now(); }, true);
  /* "Not now", the dark area around the card */
  D.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('#mlock.pw [data-pw="x"]'); if (!x) return; e.preventDefault(); close(); }, false);
  /* a tap on a remake in the examples plays it here; a second tap pauses */
  D.addEventListener('click', function (e) { var v = e.target.closest && e.target.closest('#mlock.pw video.pw-remake'); if (!v) return; e.preventDefault(); if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }, false);
  /* did a person just tap inside the Studio? (a server "members_only" answer opens the sheet only then). Not the browser's own
     "user activation": a tap on the app's tab around the frame counts for the frame too, and the Studio's background checks run then. */
  function tapped() { return now() - LAST_TAP < 8000; }

  /* ---- after the door or the checkout: continue where they were ---- */
  var greeted = false;
  function toast(m) { if (W.LowiNotice) W.LowiNotice.show(m); }
  var tries = 0;
  function settle() {
    var w = want(), s = state(); if (!w || !s.done) return;
    var d = decide(s), back = /^#member-ok$/.test(W.location.hash || '') || w.step === 'pay';
    if (d === 'none') {
      drop();
      if (w.step === 'pay' && w.hub && !HUB && W.top === W) { try { localStorage.setItem(REOPEN, String(now())); } catch (e) { } W.location.replace('../'); return; }
      if (w.step === 'pay' && !greeted && (s.member === true || s.owner)) { greeted = true; toast(tx('welcome', L)); }
      return;
    }
    if (d === 'pay' && w.step === 'door') { drop(); open(w.k, false); return; }   /* just made an account: the paywall follows the sign-up */
    if (d === 'pay' && back && tries < 3) { tries++; setTimeout(function () { var m = M(); if (m && m.check) m.check(); }, 4000 * tries); return; }   /* Stripe tells about a new payment a moment late */
    if (d === 'pay' && tries >= 3) drop();
  }
  W.StudioPaywall = {show: show, close: close, redraw: paint, leaving: leaving, settle: settle, tapped: tapped, decide: function () { return decide(state()); }, isOpen: function () { var m = D.getElementById('mlock'); return !!(m && !m.hidden && m.classList.contains('pw')); }, core: core};
})();
