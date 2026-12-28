/* LOWiSPIKE share-in (browser). 20 Dec 2026. Rules, texts and the wait list: share-in-core.js. Server: supabase/functions/share-in.
   The owner, 19 Dec 2026: "I want the shortest of shortcuts from, you watch a video on TikTok and then you can just copy a link and
   you don't have to open the app. To post this video into the shared cross-platform FYP."
   What this file adds to For You (nothing on Home, no second feed, no new way to post: every link goes through the New post page's
   own Post button, so its checks, its XP and its marks stay the one path):
     1. "Paste link", a pill beside the round + of For You. One tap reads the clipboard (only in that tap, never by itself), finds
        the TikTok / YouTube / Instagram link, opens New post with it and presses Post as soon as the preview is there. A link that
        comes without a title waits for one line from the person, as it always did.
     2. A link the share sheet page (share-in/) could not hand to the server waits on this phone; it is posted the same way the next
        time For You is on screen.
     3. "Share from TikTok", a row on the New post page that opens the how-to page: the way that works today, the Android share sheet,
        and for iPhone the shortcut with the person's own share key (create, copy, new key, switch off). Back goes to New post.
   Before the server has the function, the key part says so politely and the rest works. */
(function (W) {
  'use strict';
  const C = W.LowiShareInCore, D = W.document;
  if (!C || !D || W.LowiShareIn) return;
  const $ = (s, r) => (r || D).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lang = () => { let l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || W.localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } return C.lang(l); };
  const t = k => C.t(k, lang());
  const H = () => W.LowiHost || null;
  const toast = (m, ms) => { try { const h = H(); if (h && h.toast) h.toast(m, ms); } catch (e) { /* no toast */ } };
  const IC = {
    paste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 7.5 12 3.5l4 4M6 12v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  /* ---------- 1. Paste link ---------- */
  const pillHTML = () => '<button type="button" class="si-paste" data-si="paste" data-noi18n aria-label="' + esc(t('pasteAria')) + '">' + IC.paste + '<span>' + esc(t('pasteBar')) + '</span></button>';
  /* For You builds its + through FYV.fabHTML() on every repaint: the pill rides behind it, so it is there whenever the + is */
  function wrap() {
    const F = W.FYV; if (!F || typeof F.fabHTML !== 'function' || F.fabHTML.__si) return;
    const f0 = F.fabHTML, f = function () { const s = f0.apply(this, arguments); try { W.setTimeout(drain, 700); } catch (e) { /* later */ } return s + pillHTML(); };
    f.__si = true; F.fabHTML = f;
  }
  function ensure() {
    wrap();
    const feed = D.getElementById('cmFeed'), fab = feed && $(':scope > .r3f-fab, :scope > .fyv-fab', feed);
    if (!fab) return;
    const old = $(':scope > .si-paste', feed);
    if (old) { const s = $('span', old); if (s && s.textContent !== t('pasteBar')) { s.textContent = t('pasteBar'); old.setAttribute('aria-label', t('pasteAria')); } return; }
    fab.insertAdjacentHTML('afterend', pillHTML());
  }
  const mineInFeed = url => { try { const CL = W.LOWI_CLOUD; return !!(CL && CL.posts && CL.posts().some(p => p && p.me && p.url && C.pick(p.url) === url)); } catch (e) { return false; } };
  async function paste() {
    let txt = null;
    try { txt = await W.navigator.clipboard.readText(); } catch (e) { txt = null; }
    /* the phone would not hand the clipboard over: New post has the field, where the phone's own Paste works */
    if (txt === null) { compose(''); return; }
    const url = C.pick(txt);
    if (!url) { toast(t('nolink'), 3600); return; }
    post(url);
  }
  function compose(url) { try { const T = W.TRIBE; if (T && T.compose) { T.compose(url || ''); return true; } } catch (e) { /* no composer */ } return false; }
  /* New post with the link in it; Post is pressed for the person the moment the page allows it (the same button, the same checks) */
  let autoStop = null;
  function post(url) {
    if (mineInFeed(url)) { toast(t('dup')); return false; }
    if (autoStop) autoStop('again');
    if (!compose(url)) return false;
    const sh = D.getElementById('sheet'); if (!sh) return false;
    const sub = $('.r3f-psub', sh) || $('.pg-head', sh);
    const note = D.createElement('p'); note.className = 'si-auto'; note.setAttribute('role', 'status'); note.textContent = t('auto');
    if (sub && sub.parentNode) sub.parentNode.insertBefore(note, sub.nextSibling); else sh.appendChild(note);
    const t0 = Date.now(); let done = false, iv = 0;
    const stop = why => {
      if (done) return; done = true; W.clearInterval(iv); autoStop = null;
      ['pointerup', 'pointercancel', 'keydown'].forEach((e) => sh.removeEventListener(e, touched, true));
      if (why === 'need') { const pb = D.getElementById('trPost'); note.textContent = t('needLine').replace('{post}', ((pb && pb.textContent) || 'Post').trim()); const c = D.getElementById('trCap'); if (c) try { c.focus(); } catch (e) { /* fine */ } }
      else if (why !== 'go') try { note.remove(); } catch (e) { /* gone */ } /* while Post runs its check the line stays; it leaves with the page */
    };
    const touched = () => stop('touch'); /* the person took over: nothing is posted for them any more */
    autoStop = stop;
    ['pointerup', 'pointercancel', 'keydown'].forEach((e) => sh.addEventListener(e, touched, true));
    iv = W.setInterval(() => {
      const b = D.getElementById('trPost'), i = D.getElementById('trUrl'), w = D.getElementById('sheetwrap');
      if (!b || !i || !sh.contains(b) || (w && !w.classList.contains('open'))) return stop('gone');
      if (C.pick(i.value) !== url) return stop('changed');
      if (!b.disabled) { stop('go'); b.click(); return; }
      const rest = D.getElementById('trRest');
      if (rest && rest.childElementCount > 0) return stop('need'); /* the preview is there and Post still waits: it needs a line */
      if (Date.now() - t0 > 15000) stop('slow');
    }, 120);
    return true;
  }

  /* ---------- 2. links that waited on this phone (share-in/ could not reach the server) ---------- */
  const qRead = () => { try { return C.qClean(JSON.parse(W.localStorage.getItem(C.QKEY) || '[]'), Date.now()); } catch (e) { return []; } };
  const qWrite = q => { try { if (q.length) W.localStorage.setItem(C.QKEY, JSON.stringify(q)); else W.localStorage.removeItem(C.QKEY); } catch (e) { /* full */ } };
  function drain() {
    const q = qRead(); if (!q.length) return false;
    const f = D.getElementById('fyFeed'), w = D.getElementById('sheetwrap'), CL = W.LOWI_CLOUD;
    if (!f || !f.offsetParent || (w && w.classList.contains('open')) || autoStop || D.visibilityState === 'hidden') return false;
    if (!CL || !CL.live || !CL.live()) return false;
    const x = C.qTake(q, Date.now()); qWrite(x.rest);
    if (!x.url || mineInFeed(x.url)) { if (x.rest.length) W.setTimeout(drain, 300); return false; }
    return post(x.url);
  }

  /* ---------- 3. the how-to page ---------- */
  const cfg = () => W.LOWI_CFG || {};
  const within = (p, ms) => Promise.race([p, new Promise(r => W.setTimeout(() => r(null), ms))]);
  async function token() {
    try { const x = W.LowiR2 && W.LowiR2.X && W.LowiR2.X(); const sb = x && await within(x.client(), 2500); const r = sb && await within(sb.auth.getSession(), 2500); const s = r && r.data && r.data.session; if (s && s.access_token) return s.access_token; } catch (e) { /* saved sign-in below */ }
    try { const a = JSON.parse(W.localStorage.getItem('lowi.auth') || 'null'); if (a && a.access_token) return a.access_token; } catch (e) { /* none */ }
    return '';
  }
  /* {status, j}; status 0 = no answer. Never throws. */
  async function call(body, signed) {
    const url = C.endpoint(cfg().url); if (!url || !cfg().key) return { status: 0, j: {} };
    try {
      const tk = signed ? await token() : '';
      if (signed && !tk) return { status: 401, j: { error: 'sign_in' } };
      const r = await within(W.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg().key, Authorization: 'Bearer ' + (tk || cfg().key) }, body: JSON.stringify(body) }), 20000);
      if (!r) return { status: 0, j: {} };
      let j = {}; try { j = await r.json(); } catch (e) { j = {}; }
      return { status: r.status, j: j && typeof j === 'object' ? j : {} };
    } catch (e) { return { status: 0, j: {} }; }
  }
  const isIOS = () => { try { const n = W.navigator; return /iPad|iPhone|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); } catch (e) { return false; } };
  const isOwner = () => { try { return !!(W.LowiOwnerAdmin && W.LowiOwnerAdmin.isOwner()); } catch (e) { return false; } };
  /* key: the key itself lives only here, while the page is open, right after it was made (the server keeps a hash and cannot show it) */
  const ST = { up: false, state: 'load', has: false, uses: 0, key: '', link: '', msg: '', busy: false, ios: false };
  const step = (n, html) => '<li><i aria-hidden="true">' + n + '</i><span>' + html + '</span></li>';
  function pageHTML() {
    const head = '<div class="pg-head"><button type="button" class="pg-back" data-si="back" data-no-bx aria-label="' + esc(t('back')) + '">' + IC.back + '<span>' + esc(t('back')) + '</span></button><b class="pg-title">' + esc(t('title')) + '</b><span class="pg-right"></span></div>';
    const now = '<section class="si-card"><h3>' + esc(t('nowT')) + '</h3><ol class="si-steps">' + step(1, esc(t('now1'))) + step(2, esc(t('now2'))) + '</ol></section>';
    let dev;
    if (!ST.ios) dev = '<section class="si-card"><h3>' + esc(t('andT')) + '</h3><ol class="si-steps">' + step(1, esc(t('and1'))) + step(2, esc(t('and2'))) + '</ol></section>';
    else {
      let key;
      if (ST.state === 'load') key = '<p class="si-msg" role="status">\u2026</p>';
      else if (ST.state === 'soon') key = '<p class="si-msg" role="status">' + esc(t('soon')) + '</p>';
      else {
        const line = ST.key ? t('keyOnce') : ST.has ? t('keyOn') + (ST.uses ? ' ' + C.STR[lang()].used(ST.uses) : '') : t('keyOff');
        key = '<h4>' + esc(t('keyT')) + '</h4><p class="si-why">' + esc(t('keyWhy')) + '</p>' +
          (ST.key ? '<div class="si-copy"><code id="siKey">' + esc(ST.key) + '</code><button type="button" class="si-b" data-si="copy-key">' + esc(t('copy')) + '</button></div>' : '') +
          '<p class="si-msg" role="status">' + esc(ST.msg || line) + '</p>' +
          '<div class="si-acts">' + (ST.has || ST.key ? '<button type="button" class="si-b" data-si="key-new"' + (ST.busy ? ' disabled' : '') + '>' + esc(t('fresh')) + '</button><button type="button" class="si-b si-quiet" data-si="key-off"' + (ST.busy ? ' disabled' : '') + '>' + esc(t('off2')) + '</button>'
            : '<button type="button" class="si-b si-main" data-si="key-new"' + (ST.busy ? ' disabled' : '') + '>' + esc(t('make')) + '</button>') + '</div>';
      }
      const byHand = '<ol class="si-steps">' + step(1, esc(t('h1'))) + step(2, esc(t('h2')) + '<span class="si-copy"><code id="siRecipe">' + esc(C.recipe(cfg().url, ST.key)).replace(/\n/g, '<br>') + '</code><button type="button" class="si-b" data-si="copy-recipe">' + esc(t('copy')) + '</button></span>') + step(3, esc(t('h3'))) + '</ol>';
      /* with the owner's signed shortcut: one button, then the key once. Without it the page stays short: the honest line, and the
         do-it-yourself way folded away (few will; "Works right now" above needs no setup) */
      const hand = ST.state === 'ok' ? '<details class="si-hand"' + (ST.key && !ST.link ? ' open' : '') + '><summary>' + esc(t('hand')) + '</summary>' + (ST.link ? '' : '<div class="si-key">' + key + '</div>') + byHand + '</details>' : '';
      dev = '<section class="si-card"><h3>' + esc(t('iosT')) + '</h3><p class="si-why">' + esc(t('iosWhy')) + '</p>' +
        (ST.link ? '<ol class="si-steps si-big">' + step(1, esc(t('add1')) + '<div class="si-key">' + key + '</div>') + step(2, esc(t('add2')) + '<a class="si-b si-main si-add" href="' + esc(ST.link) + '" target="_blank" rel="noopener">' + esc(t('add')) + '</a>') + step(3, esc(t('add3'))) + '</ol>'
          : '<div class="si-slot" id="siAddSlot"></div>' + (ST.state === 'ok' ? '' : '<div class="si-key">' + key + '</div>')) + hand + '</section>';
    }
    const own = isOwner() && ST.state === 'ok' ? '<section class="si-card si-owner"><h3>' + esc(t('ownerT')) + '</h3><div class="si-copy"><input class="input" id="siLink" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('ownerPh')) + '" value="' + esc(ST.link) + '"><button type="button" class="si-b" data-si="link-save">' + esc(t('save')) + '</button></div><p class="si-msg" id="siLinkMsg" role="status"></p></section>' : '';
    return '<div class="sheetbody si-page" data-noi18n>' + head + '<p class="si-sub">' + esc(t('sub')) + '</p>' + now + dev + own + '</div>';
  }
  function paintPage() {
    const h = H(), sh = D.getElementById('sheet'); if (!h || !sh) return;
    const keepLink = (D.getElementById('siLink') || {}).value, y = sh.scrollTop, was = ST.up && !!$('.si-page', sh), d0 = $('.si-hand', sh), wasOpen = !!(was && d0 && d0.open);
    h.openSheet(pageHTML());
    sh.classList.add('si-sheet'); try { if (W.LowiPage) W.LowiPage.on(); } catch (e) { /* plain sheet */ }
    if (wasOpen) { const d1 = $('.si-hand', sh); if (d1) d1.open = true; }
    if (was) { sh.scrollTop = y; const i = D.getElementById('siLink'); if (i && keepLink != null) i.value = keepLink; }
    ST.up = true;
  }
  const pageUp = () => { const sh = D.getElementById('sheet'), w = D.getElementById('sheetwrap'); return !!(ST.up && sh && $('.si-page', sh) && w && w.classList.contains('open')); };
  function openPage() {
    ST.ios = isIOS(); ST.state = ST.ios ? 'load' : 'ok'; ST.key = ''; ST.msg = ''; ST.busy = false;
    paintPage();
    if (!ST.ios && !isOwner()) return;
    Promise.all([call({ action: 'key_status' }, true), call({ action: 'shortcut' }, false)]).then(([k, s]) => {
      if (!pageUp()) return;
      if (s.status === 200 && s.j.ok && C.okShortcut(s.j.link)) ST.link = s.j.link; else if (s.status === 200) ST.link = '';
      if (k.status === 200 && k.j.ok) { ST.state = 'ok'; ST.has = !!k.j.has; ST.uses = +k.j.uses || 0; }
      else if (k.status === 401) { ST.state = 'ok'; ST.has = false; ST.msg = t('signin'); }
      else ST.state = 'soon'; /* the server does not know share-in yet (bad_action, 404) or cannot be reached */
      paintPage();
    });
  }
  function back() { ST.up = false; ST.key = ''; const sh = D.getElementById('sheet'); if (sh) sh.classList.remove('si-sheet'); if (!compose('')) { const h = H(); if (h) h.closeSheet(); } }
  async function keyNew() {
    if (ST.busy) return; ST.busy = true; ST.msg = ''; paintPage();
    const r = await call({ action: 'key_new' }, true); ST.busy = false;
    if (r.status === 200 && r.j.ok && C.okKey(r.j.key)) { ST.key = r.j.key; ST.has = true; ST.uses = 0; ST.msg = ''; }
    else ST.msg = r.status === 429 ? t('limit') : r.status === 401 ? t('signin') : t('fail');
    if (pageUp()) paintPage(); else ST.key = '';
  }
  async function keyOff() {
    if (ST.busy) return; ST.busy = true; paintPage();
    const r = await call({ action: 'key_revoke' }, true); ST.busy = false;
    if (r.status === 200 && r.j.ok) { ST.key = ''; ST.has = false; ST.uses = 0; ST.msg = t('keyGone'); } else ST.msg = t('fail');
    if (pageUp()) paintPage();
  }
  async function copy(text, btn) {
    let ok = false;
    try { await W.navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
    if (!ok) { try { const a = D.createElement('textarea'); a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-9999px;top:0'; D.body.appendChild(a); a.select(); ok = D.execCommand('copy'); a.remove(); } catch (e) { ok = false; } }
    if (btn && ok) { const o = t('copy'); btn.textContent = t('copied'); W.setTimeout(() => { if (btn.isConnected) btn.textContent = o; }, 1600); }
    return ok;
  }
  async function linkSave() {
    const i = D.getElementById('siLink'), m = D.getElementById('siLinkMsg'); if (!i) return;
    const v = i.value.trim();
    if (v && !C.okShortcut(v)) { if (m) m.textContent = t('badLink'); return; }
    const r = await call({ action: 'shortcut_set', link: v }, true);
    if (r.status === 200 && r.j.ok) { ST.link = v; if (pageUp()) paintPage(); const m2 = D.getElementById('siLinkMsg'); if (m2) m2.textContent = t('saved'); }
    else if (m) m.textContent = t('fail');
  }

  /* the row on the New post page (the page For You's + opens) */
  const rowHTML = () => '<button type="button" class="si-row" data-si="how" data-noi18n>' + '<span class="si-row-ic" aria-hidden="true">' + IC.out + '</span><span class="si-row-t"><b>' + esc(t('row')) + '</b><small>' + esc(t('rowSub')) + '</small></span>' + IC.chev + '</button>';
  function rowIn() {
    const sh = D.getElementById('sheet'), box = sh && $('.r3f-post', sh);
    if (!box || !$('#r3fCompose', box) || $('.si-row', box)) return;
    box.insertAdjacentHTML('beforeend', rowHTML());
  }
  function watch() {
    const sh = D.getElementById('sheet'); if (!sh || sh.__si) return; sh.__si = true;
    new W.MutationObserver(() => { if (!$('.si-page', sh)) { sh.classList.remove('si-sheet'); ST.up = false; ST.key = ''; } rowIn(); }).observe(sh, { childList: true });
    rowIn();
  }

  /* ---------- events ---------- */
  D.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-si]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.si;
    if (a === 'paste') paste();
    else if (a === 'how') openPage();
    else if (a === 'back') back();
    else if (a === 'key-new') keyNew();
    else if (a === 'key-off') keyOff();
    else if (a === 'copy-key') copy(ST.key, b);
    else if (a === 'copy-recipe') copy(C.recipe(cfg().url, ST.key), b);
    else if (a === 'link-save') linkSave();
  }, true);
  /* Back is one step: Escape (and the phone's Back, which sends it) on the how-to page goes to New post, not out of both */
  W.addEventListener('keydown', e => { if (e.key !== 'Escape' || !pageUp()) return; e.preventDefault(); e.stopImmediatePropagation(); back(); }, true);
  D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'visible') { ensure(); W.setTimeout(drain, 500); } });
  W.addEventListener('storage', e => { if (e && e.key === C.QKEY) W.setTimeout(drain, 300); });

  /* "Open For You" on the share sheet page lands here: ../?sharein=fy */
  function openForYou(tries) {
    tries = tries || 0;
    const h = D.documentElement.classList, busy = h.contains('gate-up') || h.contains('gate-boot') || h.contains('g1-touring');
    if (busy || typeof W.goTab !== 'function' || !W.TRIBE) { if (tries < 60) W.setTimeout(() => openForYou(tries + 1), 500); return; }
    try { W.goTab('foryou'); } catch (e) { /* stays where it is */ }
    W.setTimeout(() => { const b = $('.rm-tabs .rm-tab[data-rm="fy"]'); if (b) b.click(); else try { W.TRIBE.showFeed(); } catch (e) { /* no feed */ } }, 500);
  }
  function boot() {
    ensure(); watch();
    try { const u = new W.URL(W.location.href); if (u.searchParams.get('sharein') === 'fy') { u.searchParams.delete('sharein'); W.history.replaceState(W.history.state, '', u.pathname + (u.search || '') + u.hash); W.setTimeout(openForYou, 800); } } catch (e) { /* plain start */ }
    try { if (W.LowiLang && W.LowiLang.set && !W.LowiLang.__si) { const s0 = W.LowiLang.set; W.LowiLang.__si = true; W.LowiLang.set = function () { const r = s0.apply(this, arguments); try { W.setTimeout(ensure, 0); } catch (e) { /* later */ } return r; }; } } catch (e) { /* no dictionary */ }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
  W.addEventListener('load', () => { ensure(); watch(); });

  W.LowiShareIn = { paste, post, drain, open: openPage, ensure, _st: ST, _call: call };
})(window);
