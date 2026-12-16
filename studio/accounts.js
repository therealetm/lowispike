/* LOWiSPIKE Studio accounts (22 Nov 2026, Emmanuel: "I manage multiple accounts ... click on the name and switch from account to
   account, like TikTok or YouTube"). Each account: picture, name, @handle, bio, numbers from its profile link, About you (how you
   write), its own best videos (myViral), the texts you liked (♥, the only taste the AI gets) and the texts you saved (wins).
   - Saved on this phone (lowi.studio.accounts.v1, a spare copy in .best) and, signed in, in public.studio_accounts (one row per
     person, only they can read it). Copies are MERGED by account id: nothing can replace the list with a smaller one; an account
     removed with "Delete this account" stays away (A.gone).
   10 Dec 2026 (owner message 13: one Studio screen): this file is data only. The screen, About you, Accounts and Your texts are drawn
   by studio/home.js. Gone: the ☰ menu sheet, the drafts page and idea editor, the Inspo picker, the pocket / point-of-view / style
   rows and their brief. Kept for rollback, with no UI: styles, styleId, pockets, pocket, pocketI, povMix, vmLast, vmRot, vmTpl, spSeen.
   New fields (migrated once, on load): about (the selected style's text, else a.style), lang (Texts in), mode (broll | talk),
   dnaView (what the AI knows about you, from the last run); vmSeen is capped at 200. */
(function () {
  'use strict';
  var S = window.STUDIO; if (!S || window.StudioAcc) return;
  var KEY = 'lowi.studio.accounts.v1', L = S.L, SWMAX = 60;   /* SWMAX: at most this many own Swipe file cards (16 Dec 2026) */
  var W = {
    myAcc: ['My account', 'Mein Account', 'Mi cuenta'],
    likeA: ['Like this text', 'Text liken', 'Me gusta este texto'], unlikeA: ['Remove like', 'Like entfernen', 'Quitar me gusta'],
    likedT: ['♥ Text kept in your likes', '♥ Text bei deinen Likes gespeichert', '♥ Texto guardado en tus me gusta'], unlikedT: ['Like removed', 'Like entfernt', 'Me gusta quitado'],
    cloudLater: ['Saved on this phone. The cloud copy will follow.', 'Auf diesem Handy gespeichert. Die Cloud-Kopie folgt.', 'Guardado en este móvil. La copia en la nube llegará.']
  };
  var t = function (k) { var r = W[k]; return r ? r[L === 'de' ? 1 : L === 'es' ? 2 : 0] : S.t(k); };
  var A = {t: 0, cur: '', list: []}, SB = null, UID = '', saveT = 0, signed = false, LIS = [];
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && Array.isArray(raw.list)) A = raw; } catch (e) {}
  /* 4 Dec 2026 bugs: a blank account is never saved or pushed until the person changes something; a copy with content always wins
     over a blank one; the richest copy this phone has seen is kept in KEY + '.best', so a wipe can never lose it */
  var BEST = KEY + '.best';
  var MYN = W.myAcc.map(function (x) { return x.toLowerCase(); });
  function blankAcc(a) { if (!a) return true; for (var k in a) { if (k === 'id') continue; var v = a[k];
      if (k === 'name') { if (v && MYN.indexOf(String(v).trim().toLowerCase()) < 0) return false; continue; }
      if (k === 'lang' || k === 'mode' || k === 'about') { if (k === 'about' && v) return false; continue; }   /* the migration's defaults alone are still blank */
      if (v == null || v === '' || v === false || v === 0) continue; if (Array.isArray(v) && !v.length) continue;
      if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue; return false; } return true; }
  function merge(x, y) { var ds = [x, y].filter(function (d) { return d && Array.isArray(d.list); }); if (!ds.length) return null;
    ds.sort(function (p, q) { return (q.t || 0) - (p.t || 0); });
    var gone = {}; ds.forEach(function (d) { (d.gone || []).forEach(function (id) { gone[id] = 1; }); });
    var at = {}, list = [];
    ds.forEach(function (d) { d.list.forEach(function (a) { if (!a || !a.id || gone[a.id]) return;
      if (at[a.id] != null) { if (blankAcc(list[at[a.id]]) && !blankAcc(a)) list[at[a.id]] = a; return; } at[a.id] = list.length; list.push(a); }); });
    if (list.some(function (a) { return !blankAcc(a); })) list = list.filter(function (a) { return !blankAcc(a); });
    var o = {}; for (var k in ds[0]) if (k !== 'seed') o[k] = ds[0][k];
    o.t = ds[0].t || 0; o.list = list; o.gone = Object.keys(gone);
    o.cur = ds.map(function (d) { return d.cur; }).filter(function (id) { return list.some(function (a) { return a.id === id; }); })[0] || (list[0] ? list[0].id : '');
    /* 16 Dec 2026 (swipe-share): the videos this person saved into their Swipe file from a shared or pasted link, merged by card id
       like the accounts (the newest copy of a card wins); a card removed on one phone stays removed (swipeGone) */
    if (ds.some(function (d) { return Array.isArray(d.swipe) || Array.isArray(d.swipeGone); })) {
      var sg = {}, sat = {}, sw = []; ds.forEach(function (d) { (d.swipeGone || []).forEach(function (id) { sg[id] = 1; }); });
      ds.forEach(function (d) { (d.swipe || []).forEach(function (c) { if (!c || !c.id || sg[c.id]) return; if (sat[c.id] != null) { if ((c.at || 0) > (sw[sat[c.id]].at || 0)) sw[sat[c.id]] = c; return; } sat[c.id] = sw.length; sw.push(c); }); });
      o.swipe = sw.sort(function (p, q) { return (q.ts || 0) - (p.ts || 0); }).slice(0, SWMAX); o.swipeGone = Object.keys(sg).slice(-300); }
    return o; }
  function same(p, q) { return !!p && !!q && JSON.stringify(p.list || []) === JSON.stringify(q.list || []) && String(p.gone || []) === String(q.gone || []) && JSON.stringify(p.swipe || []) === JSON.stringify(q.swipe || []); }
  function real(d) { return !!d && Array.isArray(d.list) && d.list.some(function (a) { return !blankAcc(a); }); }
  function saveBest(d) { try { var b = JSON.parse(localStorage.getItem(BEST) || 'null'), m = merge(b, d); if (m && real(m)) localStorage.setItem(BEST, JSON.stringify(m)); } catch (e) {} }
  try { var bk = JSON.parse(localStorage.getItem(BEST) || 'null'), m0 = merge(A, bk); if (m0 && !same(m0, A)) { A = m0; localStorage.setItem(KEY, JSON.stringify(A)); } saveBest(A); } catch (e) {}
  try { signed = !!localStorage.getItem('lowi.auth'); } catch (e) {}

  /* ---------- 10 Dec 2026 migration (idempotent) ---------- */
  function appLang() { var l = ''; try { var vm = JSON.parse(localStorage.getItem('lowi.vm.v1') || 'null'); l = vm && vm.lang; } catch (e) {} return ['en', 'de', 'es'].indexOf(l) >= 0 ? l : (['en', 'de', 'es'].indexOf(L) >= 0 ? L : 'en'); }
  function migrate(a) {
    if (!a) return a;
    if (typeof a.about !== 'string') { var sel = Array.isArray(a.styles) ? a.styles.filter(function (x) { return x && x.id === a.styleId; })[0] || a.styles[0] : null; a.about = String((sel && sel.text) || a.style || '').slice(0, 4000); }
    if (['en', 'de', 'es'].indexOf(a.lang) < 0) a.lang = appLang();
    if (a.mode !== 'broll' && a.mode !== 'talk') a.mode = 'broll';
    if (Array.isArray(a.vmSeen) && a.vmSeen.length > 200) a.vmSeen = a.vmSeen.slice(0, 200);
    if (a.talk && !Array.isArray(a.talk)) a.talk = [];
    return a;
  }
  A.list.forEach(migrate);

  function cur() {
    for (var i = 0; i < A.list.length; i++) if (A.list[i].id === A.cur) return A.list[i];
    if (!A.list.length) { var nid = 'a' + Date.now().toString(36); A.list.push(migrate({id: nid, name: t('myAcc'), handle: '', bio: '', inspo: [], drafts: []})); A.cur = nid; A.seed = true; }   /* kept in memory only, never saved over a real copy */
    return A.list[0];
  }
  function label(a) { return a ? (a.handle || a.name || '') : ''; }
  function persist() { A.t = Date.now(); delete A.seed; try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} saveBest(A); clearTimeout(saveT); saveT = setTimeout(push, 600); }
  /* 23 Nov 2026: the cloud copy failing says so once and tries again a little later */
  var failSaid = false, retryT = 0, merged = false;
  function push() { if (!SB || !UID || A.seed || !merged) return; SB.from('studio_accounts').upsert({user_id: UID, doc: A, updated_at: new Date().toISOString()}).then(function (r) {
    if (r && r.error) { if (!failSaid) { failSaid = true; S.toast(t('cloudLater')); } clearTimeout(retryT); retryT = setTimeout(push, 60000); } else { failSaid = false; clearTimeout(retryT); } }, function () { clearTimeout(retryT); retryT = setTimeout(push, 60000); }); }
  function changed() { LIS.forEach(function (f) { try { f(); } catch (e) {} }); }
  function cloud(sb) {
    SB = sb; sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) return; UID = s.user.id;
      return sb.from('studio_accounts').select('doc').eq('user_id', UID).maybeSingle().then(function (q) { if (q && q.error) return; var d = q && q.data && q.data.doc;
        var m = merge(A.seed ? null : A, d); merged = true; if (!m) return;
        if (!same(m, A)) { A = m; A.list.forEach(migrate); try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} saveBest(A); changed(); }
        if (real(m) && !same(m, d)) { A.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(A)); } catch (e) {} push(); } }); }).catch(function () {});
  }
  function avatar(a, size) { var n = (a && (a.name || a.handle) || '?').replace(/^@/, ''), h = S.hue((a && a.id) || 'x'), esc = S.esc;
    return a && a.avatar ? '<span class="av" style="width:' + size + 'px;height:' + size + 'px;background-image:url(&quot;' + esc(a.avatar) + '&quot;)"></span>'
      : '<span class="av" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .42) + 'px;background:linear-gradient(150deg,hsl(' + h + ' 55% 46%),hsl(' + ((h + 50) % 360) + ' 55% 26%))">' + esc(n.charAt(0).toUpperCase()) + '</span>'; }
  function items(SW) { var a = cur(); if (!a) return []; var by = {}; SW.forEach(function (x) { by[x.id] = x; }); return (a.inspo || []).map(function (id) { return by[id]; }).filter(Boolean); }

  /* ---------- accounts ---------- */
  function list() { cur(); return A.list; }
  function use(id) { if (!A.list.some(function (a) { return a.id === id; })) return false; A.cur = id; persist(); changed(); return true; }
  function update(id, o) {
    var a = id ? A.list.filter(function (q) { return q.id === id; })[0] : null;
    if (!a) { a = migrate({id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), inspo: [], ts: Date.now()}); A.list.push(a); }
    for (var k in o) a[k] = o[k];
    if (a.handle) a.handle = String(a.handle).replace(/^@?/, '@').replace(/^@$/, '');
    A.cur = a.id; persist(); changed(); return a; }
  function remove(id) { A.gone = (A.gone || []).concat([id]); A.list = A.list.filter(function (q) { return q.id !== id; }); if (A.cur === id) A.cur = A.list[0] ? A.list[0].id : ''; persist(); changed(); }
  /* a TikTok / Instagram profile link -> {name, handle, bio, avatar, followers, likes} (studio-ai "profile", unchanged) */
  function fetchProfile(link) {
    if (!/^https:\/\/([a-z0-9-]+\.)*(tiktok\.com\/@|instagram\.com\/)/i.test(String(link || ''))) return Promise.reject(new Error('link'));
    return S.ai({action: 'profile', link: link}).then(function (j) { return j.profile || {}; });
  }
  /* the old named styles stay as data; About you is one text now */
  function style() { var a = cur(); return a ? String(a.about || '') : ''; }
  function addDraft(txt) { var a = cur(); txt = String(txt || '').trim(); if (!a || !txt) return false; a.drafts = a.drafts || []; a.drafts.unshift({id: 'd' + Date.now().toString(36), text: txt.slice(0, 4000), ts: Date.now()}); persist(); return true; }
  /* a saved text (a video you saved): kept in Your texts > Saved. 10 Dec 2026: never sent to the AI as taste (likes are the taste) */
  function win(text, src, pk) { var a = cur(); text = String(text || '').trim().slice(0, 300); if (!a || !text) return;
    a.wins = (a.wins || []).filter(function (w) { return w.t !== text; }); a.wins.unshift({t: text, s: src || '', p: pk || '', ts: Date.now()}); a.wins = a.wins.slice(0, 30); persist(); if (!/^like/.test(src || '')) sig('save', text, src, true); }
  /* a text that was replaced: kept (last 200) only so the next run avoids it */
  function seen(text) { var a = cur(), k = String(text || '').trim().slice(0, 300); if (!a || !k) return; a.vmSeen = (a.vmSeen || []).filter(function (x) { return x !== k; }); a.vmSeen.unshift(k); a.vmSeen = a.vmSeen.slice(0, 200); }

  /* ---------- ♥ (1 Dec 2026): the words of a text, kept on the account; the owner's view counts them without names ---------- */
  function likedL(a) { a = a || cur(); if (!a) return []; if (!Array.isArray(a.liked)) a.liked = []; return a.liked; }
  function likeKey(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 600); }
  function isLiked(text) { var k = likeKey(text); return !!k && likedL().some(function (x) { return x.t === k; }); }
  function sig(kind, text, src, on) { var k = likeKey(text); if (!SB || !UID || !k) return;
    try { var q = on ? SB.from('studio_text_likes').upsert({user_id: UID, kind: kind, src: src === 'spoken' ? 'spoken' : 'clip', text: k}, {onConflict: 'user_id,kind,text_hash', ignoreDuplicates: true})
      : SB.from('studio_text_likes').delete().eq('user_id', UID).eq('kind', kind).eq('text', k);
      q.then(function () { }, function () { }); } catch (e) { } }
  function like(text, src, pk) { var a = cur(), k = likeKey(text); if (!a || !k) return false; var l = likedL(a), on = !l.some(function (x) { return x.t === k; });
    if (on) { l.unshift({t: k, s: src === 'spoken' ? 'spoken' : 'clip', p: pk || '', ts: Date.now()}); a.liked = l.slice(0, 300); }
    else a.liked = l.filter(function (x) { return x.t !== k; });
    persist(); sig('like', k, src, on); S.toast(t(on ? 'likedT' : 'unlikedT')); W0.forEach(function (f) { try { f(); } catch (e) {} }); return on; }
  function likeBtn(attr, val, text, extra) { var on = isLiked(text); return '<button type="button" class="st-heart' + (on ? ' is-on' : '') + '" ' + attr + '="like" ' + val + ' aria-pressed="' + on + '" aria-label="' + S.esc(t(on ? 'unlikeA' : 'likeA')) + '"' + (extra || '') + '>' + (on ? '♥' : '♡') + '</button>'; }
  var W0 = [];
  function onLikes(f) { if (typeof f === 'function') W0.push(f); }
  /* ---------- 16 Dec 2026 (swipe-share): this person's own cards in the Swipe file (studio/swipe-share.js saves them) ---------- */
  function swipe() { return (Array.isArray(A.swipe) ? A.swipe : []).slice(); }
  function swipeAdd(c) { if (!c || !c.id) return false; c.at = Date.now(); A.swipe = [c].concat(swipe().filter(function (x) { return x.id !== c.id; })).slice(0, SWMAX); persist(); return true; }
  function swipeSet(id, o) { var hit = false; A.swipe = swipe().map(function (x) { if (x.id !== id) return x; hit = true; var y = {}; for (var k in x) y[k] = x[k]; for (var k2 in o) y[k2] = o[k2]; y.at = Date.now(); return y; }); if (hit) persist(); return hit; }
  function swipeDel(id) { A.swipe = swipe().filter(function (x) { return x.id !== id; }); A.swipeGone = (A.swipeGone || []).concat([id]).slice(-300); persist(); }
  window.StudioAcc = {cur: cur, save: persist, list: list, use: use, update: update, remove: remove, fetchProfile: fetchProfile, label: label, avatar: avatar, items: items, cloud: cloud, onChange: function (f) { if (typeof f === 'function') LIS.push(f); },
    like: like, isLiked: isLiked, likeBtn: likeBtn, liked: likedL, onLikes: onLikes, win: win, seen: seen, addDraft: addDraft, style: style, migrate: migrate, signed: function () { return signed; },
    swipe: swipe, swipeAdd: swipeAdd, swipeSet: swipeSet, swipeDel: swipeDel};
})();
