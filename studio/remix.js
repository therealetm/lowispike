/* studio/remix.js (27 Dec 2026): Remix, "a video that worked, remade with you and your thing".
   Emmanuel, about a video he sent on 27 Dec 2026 of a program that remakes working videos for your own product: "that's exactly
   what I want the AI version of our Creator Studio to also do. So, implement it."
   One question per screen, each its own page on the Studio's stack (studio/pages.js), so the round Back goes exactly one question back:
     rx         1  Which video worked?       paste a link or pick a saved video (strongest first); "Your remixes"; "Prepare my 3 strongest"
     rx-why     2  Why it works              the hook, the shape, how they talk, the look; "Remake it"
     rx-thing   3  What is yours?            a photo of your thing, its name, what people get from it; kept as "My things" on this phone
     rx-you     4  What do you look like?    the person's own photos (the store "AI photo of me" uses, studio/ai-media.js)
     rx-script  5  Would you say it like this?   2 to 4 scenes: what you see, what you say (yours to change); the looks; the cost
     rx-make    6  These are your first pictures  -> "Make the videos": one status per scene, a failed one is tried again alone
     rx-done    7  Your video is ready       the scenes joined into one video with sound (studio/mp4-join-core.js); Save, Share
     rx-list       Your remixes              finished and unfinished ones; each opens where it stopped
   Nothing here spends a credit without a tap whose label says so, and nothing opens by itself: a finished picture or video shows on
   the page that is open, and "Watch your video" is a button.
   What stays where:
   - localStorage lowi.studio.remix.v1         the remixes (what was read, the words, where each one stands; no pictures)
   - localStorage lowi.studio.remix.things.v1  "My things": name and what people get from it
   - IndexedDB lowi-remix / files              the photos of the things, the first pictures, the scenes' videos, the joined video
   - localStorage lowi.ai.faces                the person's own photos (studio/ai-media.js)
   None of it is uploaded or backed up. A photo leaves the phone only inside the one request that makes a picture from it.
   Every rule (lists, limits, checks, the instructions for the AI, all words in EN / DE / ES) is studio/remix-core.js. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO, C = W.StudioRemixCore, P = W.StudioPages; if (!S || !C || !P || W.StudioRemix) return;
  var L = C.langOf(S.L), esc = S.esc, LIM = C.LIMITS, TKEY = 'lowi.studio.remix.things.v1';
  function t(k, o) { return C.t(k, L, o); }
  function AM() { return W.StudioAiMedia || {}; }
  function call(body) { var a = AM(); return a.call ? a.call(body) : Promise.reject(new Error('ai')); }
  function acc() { return (W.StudioAcc && W.StudioAcc.cur && W.StudioAcc.cur()) || {}; }
  function outLang() { return C.langOf(acc().lang || L); }
  function sw() { try { return (S.sw && S.sw()) || []; } catch (e) { return []; } }
  /* why something did not work, said once: the membership sheet, the credits page, or one calm line */
  function say(e) {
    var m = String(e && e.message || '');
    if (m === 'limit') return S.toast(t('limit'));
    if (m === 'claim') return S.toast(t('claim'));
    if (m === 'too_few_words') return S.toast(t('tooFew'));
    if ((m === 'credits' || m === 'members_only' || m === 'sign_in' || m === 'no_quota') && AM().why) return AM().why(e);
    S.toast(t('fail'));
  }
  var IC = {
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M10.5 9.2v5.6l4.4-2.8z" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 10h8M8 14h5"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.2-1.8h6.2L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
    chev: '<svg class="rx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  var SPIN = '<span class="st-spin rx-spin" aria-hidden="true"></span>';

  /* ---------------- files on this phone (IndexedDB; in memory where the phone has none) ---------------- */
  var DBP = null, MEM = {}, URLS = {}, noStore = false;
  function db() {
    if (!DBP) DBP = new Promise(function (ok) {
      try { var r = W.indexedDB.open('lowi-remix', 1); r.onupgradeneeded = function () { r.result.createObjectStore('files'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { noStore = true; ok(null); }; }
      catch (e) { noStore = true; ok(null); }
    });
    return DBP;
  }
  function put(k, v) {
    if (URLS[k]) { try { URL.revokeObjectURL(URLS[k]); } catch (e) { } delete URLS[k]; }
    return db().then(function (d) { if (!d) { MEM[k] = v; return; }
      return new Promise(function (ok) { try { var x = d.transaction('files', 'readwrite'); x.objectStore('files').put(v, k); x.oncomplete = function () { ok(); }; x.onerror = x.onabort = function () { MEM[k] = v; ok(); }; } catch (e) { MEM[k] = v; ok(); } }); });
  }
  function get(k) {
    return db().then(function (d) { if (!d || MEM[k] != null) return MEM[k];
      return new Promise(function (ok) { try { var q = d.transaction('files').objectStore('files').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(undefined); }; } catch (e) { ok(undefined); } }); });
  }
  /* everything whose name starts with `pre` */
  function del(pre) {
    Object.keys(MEM).forEach(function (k) { if (k.indexOf(pre) === 0) delete MEM[k]; });
    Object.keys(URLS).forEach(function (k) { if (k.indexOf(pre) === 0) { try { URL.revokeObjectURL(URLS[k]); } catch (e) { } delete URLS[k]; } });
    return db().then(function (d) { if (!d) return;
      return new Promise(function (ok) { try { var x = d.transaction('files', 'readwrite'); x.objectStore('files').delete(W.IDBKeyRange.bound(pre, pre + '\uffff')); x.oncomplete = x.onerror = x.onabort = function () { ok(); }; } catch (e) { ok(); } }); });
  }
  function keys() {
    return db().then(function (d) { if (!d) return Object.keys(MEM);
      return new Promise(function (ok) { try { var q = d.transaction('files').objectStore('files').getAllKeys(); q.onsuccess = function () { ok(q.result || []); }; q.onerror = function () { ok([]); }; } catch (e) { ok([]); } }); });
  }
  /* an address a picture or video element can show; '' when the file is not on this phone */
  function url(k) {
    if (URLS[k]) return Promise.resolve(URLS[k]);
    return get(k).then(function (v) { if (v == null) return ''; if (typeof v === 'string') return 'data:image/jpeg;base64,' + v; if (!URLS[k]) URLS[k] = URL.createObjectURL(v); return URLS[k]; });
  }
  function toBlob(b64, mime) { var bin = W.atob(b64), n = bin.length, u = new Uint8Array(n), i; for (i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return new Blob([u], {type: mime}); }

  /* ---------------- the remixes and "My things" ---------------- */
  var DR = null, TH = null;
  function drafts() { if (!DR) { var raw = '[]'; try { raw = localStorage.getItem(C.KEY) || '[]'; } catch (e) { } DR = C.draftsLoad(raw); } return DR; }
  function save(d) {
    if (d) d.up = Date.now();
    DR = drafts().sort(function (a, b) { return b.up - a.up; });
    DR.splice(LIM.drafts).forEach(function (x) { del('pic:' + x.id + ':'); del('clip:' + x.id + ':'); del('final:' + x.id); del('cut:' + x.id + ':'); });
    try { localStorage.setItem(C.KEY, JSON.stringify(DR)); } catch (e) { }
  }
  function byId(id) { return drafts().filter(function (d) { return d.id === id; })[0] || null; }
  function dropDraft(d) { DR = drafts().filter(function (x) { return x !== d; }); save(); del('pic:' + d.id + ':'); del('clip:' + d.id + ':'); del('final:' + d.id); del('cut:' + d.id + ':'); }
  function things() {
    if (!TH) { var a = []; try { a = JSON.parse(localStorage.getItem(TKEY) || '[]'); } catch (e) { a = []; }
      TH = (Array.isArray(a) ? a : []).map(function (x) { var v = C.inThing(x); return v && /^th[a-z0-9]+$/.test(String(x.id)) ? {id: String(x.id), name: v.name, gives: v.gives, ts: +x.ts || 0} : null; }).filter(Boolean).slice(0, LIM.things); }
    return TH;
  }
  function thingsSave() { TH.sort(function (a, b) { return b.ts - a.ts; }); TH.splice(LIM.things).forEach(function (x) { del('thing:' + x.id); }); try { localStorage.setItem(TKEY, JSON.stringify(TH)); } catch (e) { } }
  function thingOf(d) { return things().filter(function (x) { return x.id === d.thing; })[0] || null; }
  /* what the video is about: the person's thing, or only a topic when they show nothing */
  function noth(d) { return !thingOf(d) && !!d.noThing; }
  function see(d, x, k) { return C.seeOf(x, k || d.look, L, noth(d)); }
  function subj(d) { var th = thingOf(d); return th ? {name: th.name, gives: th.gives} : d.noThing && d.topic ? {name: d.topic, gives: '', none: true} : null; }
  function faces() { var a = AM(); return a.faces ? a.faces() : []; }
  /* files nobody points to any more (a remix that fell off the list, a thing that was removed) */
  function sweep() {
    keys().then(function (ks) { var ok = {}; drafts().forEach(function (d) { ok[d.id] = 1; }); things().forEach(function (x) { ok[x.id] = 1; });
      ks.forEach(function (k) { var id = String(k).split(':')[1]; if (!ok[id]) del(String(k)); }); });
  }
  /* is every picture and video the remix counts on still on this phone? What is gone is made again. */
  function verify(d) {
    return Promise.all(d.scenes.map(function (x, i) { return Promise.all([x.pic === 'ok' ? get('pic:' + d.id + ':' + i) : 1, x.vid === 'ok' ? get('clip:' + d.id + ':' + i) : 1]).then(function (r) {
      var lost = false; if (r[1] == null) { x.vid = 'none'; lost = true; } if (r[0] == null) { x.pic = 'none'; if (x.vid !== 'ok' && x.vid !== 'busy') x.vid = 'none'; lost = true; } return lost; }); })).then(function (l) {
      var lost = l.some(Boolean), at = d.at; if (!lost) return false;
      var n = C.revive(d); d.at = n.at; d.joined = n.joined; d.scenes.forEach(function (x, i) { x.err = n.scenes[i].err; }); save(d);
      return at === 'clips' || at === 'done';
    });
  }

  /* ---------------- credits (the server's numbers; nothing is taken on this side) ---------------- */
  var CR = null;
  function loadCR() { var a = AM(); if (!a.credits) return Promise.resolve(null); return a.credits().then(function (j) { if (j) { CR = j; paintCost(); } return j; }); }
  function owner() { return !!(CR && CR.owner); }
  /* the phone already knows the credits do not reach: the page where they are bought, without a call and without a message over it */
  function needCredits() { var a = AM(); if (a.buy) a.buy(); }
  function credLabel(n) { return owner() || !n ? '' : ' · ' + (n === 1 ? t('cred1') : t('credN', {n: n})); }
  function costHTML(d) {
    if (owner()) return '<p class="rx-fine rx-cost">' + esc(t('costFree')) + '</p>';
    var p = C.price(CR), n = d.scenes.length, c = C.cost(n, CR, false), short = CR && CR.credits < c.total;
    return '<p class="rx-fine rx-cost">' + esc(t(n === 1 ? 'cost1' : 'cost', {n: n, p: p.picture, v: p.video, t: c.total})) + (CR ? ' ' + esc(t('have', {n: CR.credits})) : '') + '</p>' +
      (short ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block rx-buy" data-am="buy">' + esc(t('buy')) + '</button>' : '');
  }
  function paintCost() { var hw = P.get('rx-how'), hd = hw && byId(hw.__rx), hb = hd && body('how', hd), hc = hb && hb.querySelector('.rx-howcost'); if (hc) hc.innerHTML = costHTML(hd); var mk = P.get('rx-make'), md = mk && byId(mk.__rx); if (md) paintMake(md); }   /* the script page shows no price any more: it stands on the choice page */

  /* ---------------- pages ---------------- */
  /* 27 Dec 2026 (third pass): the first page is the two ways to start ('start', page rx); picking a video that worked is its own page */
  function pid(step) { return step === 'start' ? 'rx' : step === 'home' ? 'rx-pick' : 'rx-' + step; }
  function page(step, d, html, o) {
    o = o || {};
    return P.push(pid(step), {title: t('title'), html: html, cls: 'rx-page rx-s-' + step, onClose: o.onClose, render: function (body, el) { el.__rx = d ? d.id : ''; body.setAttribute('data-step', step); if (o.after) o.after(body, el); }});
  }
  function body(step, d) { var el = P.get(pid(step)); return el && (!d || el.__rx === d.id) ? el.querySelector('.st-pg-b') : null; }
  function closeSteps(l) { l.forEach(function (k) { P.close('rx-' + k); }); }
  function q(h, sub) { return '<h2 class="rx-q">' + esc(h) + '</h2>' + (sub ? '<p class="rx-sub">' + esc(sub) + '</p>' : ''); }
  function foot(html) { return '<div class="rx-foot">' + html + '</div>'; }
  function primary(k, label, o) { o = o || {}; return '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-rx="' + k + '"' + (o.off ? ' disabled' : '') + '>' + (o.busy ? SPIN : '') + '<span>' + esc(label) + '</span></button>'; }
  function fill(el, key) { if (!el) return; url(key).then(function (u) { if (!u || !el.isConnected) return; if (el.tagName === 'IMG' || el.tagName === 'VIDEO') el.src = u; else el.style.backgroundImage = 'url("' + u + '")'; el.classList.add('has'); }); }
  /* a file that was shown before is there at once; a new one is filled in when it has been read */
  function fileAttr(key) { return URLS[key] ? ' src="' + URLS[key] + '" class="has"' : ' data-file="' + key + '"'; }
  function fillAll(b) { if (b) b.querySelectorAll('[data-file]').forEach(function (el) { fill(el, el.getAttribute('data-file')); }); }

  /* ---------- 1  Which video worked? ---------- */
  var BUSY = null;   /* {id, msg}: a video is being read; AUTO: {k, n, ok} while the three strongest are prepared */
  var AUTO = null, AUTOMSG = '', TOKEN = 0, HOMEMSG = '';   /* HOMEMSG: why the last reading did not work, said under the button */
  function homeSay(e) {
    var m = String(e && e.message || '');
    if (m === 'credits' || m === 'members_only' || m === 'sign_in') { HOMEMSG = ''; paintHome(); return say(e); }
    HOMEMSG = m === 'limit' ? t('limit') : m === 'too_few_words' ? t('tooFew') : m === 'badLink' ? t('badLink') : t('fail'); paintHome();
  }
  function srcRow(x) {
    var on = BUSY && BUSY.id === x.id, th = /^https:\/\/[^\s"'()\\<>]+$/.test(x.thumb) ? ' style="background-image:url(&quot;' + esc(x.thumb) + '&quot;)"' : '';
    var sub = [x.creator, x.views ? t('views', {n: S.fmtViews ? S.fmtViews(x.views) : x.views}) : '', x.has ? '' : t('noWords')].filter(Boolean).join(' · ');
    return '<button type="button" class="ld-row st-row rx-src" data-rx="src" data-id="' + esc(x.id) + '"' + (BUSY || AUTO ? ' disabled' : '') + '><span class="rx-th"' + th + '>' + (th ? '' : IC.play) + '</span>' +
      '<span class="ld-row-tx"><b>' + esc(x.hook || x.creator || x.link) + '</b><small>' + esc(on ? BUSY.msg : sub) + '</small></span>' + (on ? SPIN : IC.chev) + '</button>';
  }
  function homeHTML() {
    var src = C.sources(sw()), n = drafts().length, st = C.strongest(sw(), 3), th = things()[0], off = BUSY || AUTO ? ' disabled' : '', link = BUSY && BUSY.id === 'link';
    var o = q(t('q1')) +
      '<label class="ld-label" for="rxLink">' + esc(t('linkL')) + '</label><input class="ld-field" id="rxLink" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('linkPh')) + '"' + off + '>' +
      '<div class="rx-go">' + primary('read', t('readIt'), {off: BUSY || AUTO, busy: link}) + '</div>' +
      '<p class="rx-fine rx-msg' + (link || !HOMEMSG ? '' : ' rx-err') + '" id="rxMsg" role="status">' + esc(link ? BUSY.msg : HOMEMSG) + '</p>' +
      '<p class="ld-label">' + esc(t('savedL')) + '</p>';
    if (!src.length) return o + '<p class="rx-fine rx-none">' + esc(t('noSaved')) + '</p>';
    o += '<p class="rx-fine">' + esc(C.anyViews(src) ? t('strong') : t('noViews')) + '</p><div class="ld-list rx-srcs">' + src.map(srcRow).join('') + '</div>';
    if (st.length) o += '<div class="rx-auto"><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-rx="auto"' + off + '>' + (AUTO ? SPIN : '') + '<span>' + esc(AUTO ? t('autoRun', {k: AUTO.k, n: AUTO.n}) : t('auto', {n: st.length})) + '</span></button>' +
      '<p class="rx-fine" id="rxAuto" role="status">' + esc(AUTOMSG || (th ? t('autoS', {n: st.length, thing: th.name}) : t('autoS0', {n: st.length}))) + '</p></div>';
    return o;
  }
  function paintHome() { var b = body('home'); if (!b) return; var f = b.querySelector('#rxLink'), v = f ? f.value : ''; b.innerHTML = homeHTML(); f = b.querySelector('#rxLink'); if (f) f.value = v; }
  /* the first page: two ways to start, and everything made here */
  function startRow(k, ico, h, sub) { return '<button type="button" class="ld-row st-row rx-start" data-rx="' + k + '"><span class="ld-row-ico">' + ico + '</span><span class="ld-row-tx"><b>' + esc(h) + '</b><small>' + esc(sub) + '</small></span>' + IC.chev + '</button>'; }
  function startHTML() {
    return q(t('q0')) + '<div class="ld-list rx-starts">' + startRow('pick', IC.play, t('s1T'), t('s1S')) + startRow('free', IC.cam, t('s2T'), t('s2S')) + '</div>' +
      '<div class="ld-list rx-mine">' + startRow('list', IC.list, t('mine', {n: drafts().length}), t('mineS')) + '</div>';
  }
  function paintStart() { var b = body('start'); if (b) b.innerHTML = startHTML(); }
  function open() { page('start', null, startHTML()); loadCR(); sweep(); }
  function pagePick() { AUTOMSG = ''; HOMEMSG = ''; page('home', null, homeHTML(), {onClose: function () { TOKEN++; BUSY = null; }}); }
  /* from a saved video in the Swipe file ("Remake this video"): straight to why it works */
  function from(id) { if (!P.get('rx')) open(); pagePick(); readSaved(String(id)); }
  /* the words of a video (from the saved card, else read from its link), then why it works -> a new remix */
  function readSource(src, card, msg) {
    var w = C.wordsOf(card), seen = null;
    /* 27 Dec 2026 (second pass): where the video can be looked at (its link), the same request that writes its words down also notes
       the seconds, the cuts, the energy and how its first picture is set up. If that does not work, the saved words are enough. */
    var looked = src.link ? (msg(t(C.enough(w) ? 'watching' : 'reading')), S.ai({action: 'words', link: src.link, watch: true}).then(function (j) {
      var w1 = C.wordsOf(j); if (!C.enough(w1)) { if (C.enough(w)) return w; throw new Error('too_few_words'); } seen = C.seenOf(j.seen); return w1;
    }, function (e) { if (C.enough(w)) return w; throw e; })) : C.enough(w) ? Promise.resolve(w) : Promise.reject(new Error('too_few_words'));
    return looked.then(function (w2) {
      if (!C.enough(w2)) throw new Error('too_few_words');
      msg(t('thinking'));
      return call({action: 'remix_read', words: w2, lang: outLang(), seen: seen || undefined}).then(function (j) { var read = C.cleanRead(j.read, w2, seen || undefined); if (!read) throw new Error('ai'); return C.draftNew(src, w2, read); });
    });
  }
  function startRead(id, src, card) {
    if (BUSY || AUTO) return; var my = ++TOKEN; HOMEMSG = ''; BUSY = {id: id, msg: t(src.link ? (C.enough(C.wordsOf(card)) ? 'watching' : 'reading') : 'thinking')}; paintHome();
    readSource(src, card, function (m) { if (my === TOKEN && BUSY) { BUSY.msg = m; paintHome(); } }).then(function (d) {
      if (my !== TOKEN) return; BUSY = null; drafts().unshift(d); save(d); var f = D.getElementById('rxLink'); if (f) f.value = ''; paintHome(); pageWhy(d);
    }, function (e) { if (my !== TOKEN) return; BUSY = null; homeSay(e); });
  }
  function readLink() {
    var f = D.getElementById('rxLink'), link = C.linkOf(f ? f.value : ''); if (!link) { homeSay(new Error('badLink')); f = D.getElementById('rxLink'); if (f) f.focus(); return; }
    var card = (S.byLink && S.byLink(link)) || sw().filter(function (x) { return x && x.link === link; })[0] || null;
    startRead('link', {id: card ? card.id : '', link: link, creator: card ? card.creator || card.handle : '', views: card ? card.views : 0}, card);
  }
  function readSaved(id) {
    var card = sw().filter(function (x) { return x && String(x.id) === id; })[0]; if (!card) return;
    startRead(id, {id: card.id, link: C.linkOf(card.link), creator: card.creator || card.handle, views: card.views}, card);
  }

  /* ---------- 2  Why it works ---------- */
  function whyHTML(d) {
    var r = d.read, nums = [r.wps ? t('wpsL', {w: String(r.wps).replace('.', L === 'en' ? '.' : ',')}) : '', r.energy ? t('energyL', {e: C.energyName(r.energy, L)}) : '',
      r.sec ? (r.cuts.length ? t(r.cuts.length === 1 ? 'cutsOne' : 'cutsL', {c: r.cuts.length, s: Math.round(r.sec)}) : t('cutsNone')) : ''].filter(Boolean).join(' · ');
    var sec = function (b) { return b.to > 0 ? '<small class="rx-sec">' + esc(t('secs', {a: Math.round(b.from), b: Math.round(b.to)})) + '</small> ' : ''; }, fr = r.frameSay || (L === 'en' ? r.frame : '');
    return q(t('q2')) +
      '<section class="ld-card ld-card--flat rx-block"><p class="rx-k">' + esc(t('hookH')) + ' <small>' + esc(t('hookS')) + '</small></p><p class="rx-hook">' + esc(r.hook) + '</p>' + (r.why ? '<p class="rx-p">' + esc(r.why) + '</p>' : '') + '</section>' +
      '<section class="ld-card ld-card--flat rx-block"><p class="rx-k">' + esc(t('shapeH')) + '</p><ol class="rx-beats">' + r.beats.map(function (b) { return '<li>' + esc(C.beatName(b.k, L)) + '</li>'; }).join('') + '</ol>' +
      (r.beats.some(function (b) { return b.what || b.to > 0; }) ? '<ol class="rx-does">' + r.beats.map(function (b) { return '<li>' + sec(b) + esc(b.what || C.beatName(b.k, L)) + '</li>'; }).join('') + '</ol>' : '') + '</section>' +
      '<section class="ld-card ld-card--flat rx-block"><p class="rx-k">' + esc(t('voiceH')) + '</p><p class="rx-big">' + esc(C.voiceLine(r.voice, L)) + '</p>' + (nums ? '<p class="rx-p rx-nums">' + esc(nums) + '</p>' : '') + (r.voice.how ? '<p class="rx-p">' + esc(r.voice.how) + '</p>' : '') +
      (fr ? '<p class="rx-k rx-k2">' + esc(t('frameT')) + '</p><p class="rx-p">' + esc(fr) + '</p><p class="rx-fine rx-in">' + esc(t('frameS')) + '</p>' : '') +
      '<p class="rx-k rx-k2">' + esc(t('lookH')) + '</p><p class="rx-p">' + (r.look ? '<b>' + esc(C.lookName(r.look, L)) + '</b>' + (r.lookSay ? ' · ' + esc(r.lookSay) : '') : esc(r.lookSay || t('lookNone'))) + '</p></section>' +
      '<p class="rx-fine">' + esc(t('keep')) + '</p>' + foot(primary('remake', t('remake')));
  }
  function pageWhy(d) { page('why', d, whyHTML(d)); }

  /* ---------- 3  What is yours? ---------- */
  var FORM = null, SURE = '';   /* FORM: {photo (JPEG, base64), name, gives, auto}; SURE: the control that waits for its second tap */
  function thingHTML(d) {
    var l = things(), sel = d ? d.thing : '';
    var tiles = l.length ? '<p class="ld-label">' + esc(t('things')) + '</p><div class="rx-things">' + l.map(function (x) {
      return '<div class="rx-cell"><button type="button" class="rx-tile' + (x.id === sel ? ' is-on' : '') + '" data-rx="thing" data-id="' + x.id + '" aria-pressed="' + (x.id === sel) + '"><span class="rx-ph" data-file="thing:' + x.id + '"></span><b>' + esc(x.name) + '</b></button>' +
        '<button type="button" class="st-quiet rx-del' + (SURE === 'thing:' + x.id ? ' is-sure' : '') + '" data-rx="thingDel" data-id="' + x.id + '" aria-label="' + esc(t('thingDel', {name: x.name})) + '">' + esc(SURE === 'thing:' + x.id ? t('sure') : t('del')) + '</button></div>'; }).join('') + '</div><p class="ld-label">' + esc(t('thingNew')) + '</p>' : '';
    return q(t('q3'), t('q3s')) + tiles +
      '<div class="rx-form"><button type="button" class="rx-add' + (FORM.photo ? ' has' : '') + '" data-rx="photo" aria-label="' + esc(FORM.photo ? t('photo2') : t('photo')) + '"' + (FORM.photo ? ' style="background-image:url(data:image/jpeg;base64,' + FORM.photo + ')"' : '') + '>' + (FORM.photo ? '' : IC.cam + '<span>' + esc(t('photo')) + '</span>') + '</button>' +
      '<div class="rx-fields"><label class="ld-label" for="rxName">' + esc(t('nameL')) + '</label><input class="ld-field" id="rxName" maxlength="' + LIM.name + '" autocomplete="off" placeholder="' + esc(t('namePh')) + '" value="' + esc(FORM.name) + '">' +
      '<label class="ld-label" for="rxGives">' + esc(t('givesL')) + '</label><textarea class="ld-field rx-gives" id="rxGives" rows="2" maxlength="' + LIM.gives + '" placeholder="' + esc(t('givesPh')) + '">' + esc(FORM.gives) + '</textarea></div></div>' +
      (d ? '<label class="ld-label" for="rxTopic">' + esc(t('noThingL')) + '</label><input class="ld-field" id="rxTopic" maxlength="' + LIM.topic + '" autocomplete="off" aria-label="' + esc(t('topicL')) + '" placeholder="' + esc(t('topicL')) + '" value="' + esc(d.noThing ? d.topic : '') + '">' : '') +
      '<p class="rx-fine rx-err" id="rxThingErr" role="status">' + esc(noStore ? t('noStore') : '') + '</p>' +
      '<p class="rx-fine">' + esc(t('stays')) + '</p>' + foot(primary('thingNext', t('next')));
  }
  function paintThing(d) { var b = body('thing'); if (!b) return; b.innerHTML = thingHTML(d); fillAll(b); }
  function pageThing(d, auto) { FORM = {photo: '', name: '', gives: '', auto: auto || false}; SURE = ''; page('thing', d, thingHTML(d), {after: fillAll}); }
  /* the thing is chosen: on to the person's photos (or, for "Prepare my 3 strongest", back to that) */
  function useThing(d, id) {
    var th = things().filter(function (x) { return x.id === id; })[0]; if (!th) return; th.ts = Date.now(); thingsSave();
    if (FORM && FORM.auto) { P.close('rx-thing'); if (FORM.auto === 'free') { if (FREE) FREE.thing = id; return paintFree(); } return runAuto(); }
    if (d.thing !== id || d.noThing) { d.thing = id; d.noThing = false; d.topic = ''; resetScenes(d); }
    if (C.STEPS.indexOf(d.at) < C.STEPS.indexOf('you')) d.at = 'you'; save(d);
    paintThing(d);   /* Back from the next question finds the thing chosen and the form empty */
    pageYou(d);
  }
  function thingNext(d) {
    var err = D.getElementById('rxThingErr'), v = C.inThing({name: FORM.name, gives: FORM.gives}), sel = d && thingOf(d);
    var tp = D.getElementById('rxTopic'), topic = tp ? C.line(tp.value, LIM.topic) : '';
    if (d && !FORM.photo && !FORM.name && topic) {   /* nothing to show: the video is about this (creators often sell nothing) */
      if (!C.inThing({none: true, name: topic})) { if (err) err.textContent = t(topic.length < 2 ? 'needThing' : 'claimThing'); return; }
      if (d.thing || d.topic !== topic) resetScenes(d);
      d.thing = ''; d.noThing = true; d.topic = topic; if (C.looksFor(true).indexOf(d.look) < 0) d.look = 'hand'; if (C.STEPS.indexOf(d.at) < C.STEPS.indexOf('you')) d.at = 'you'; save(d); return pageYou(d);
    }
    if (!FORM.photo && !FORM.name && !FORM.gives && sel) return useThing(d, sel.id);   /* nothing new typed: the chosen one stays */
    if (!v || !FORM.photo) { if (err) err.textContent = t('needThing'); return; }
    if (C.issues(v.name + ' ' + v.gives).indexOf('health') >= 0) { if (err) err.textContent = t('claimThing'); return; }
    var id = 'th' + Date.now().toString(36), auto = FORM.auto;
    put('thing:' + id, FORM.photo).then(function () { things().unshift({id: id, name: v.name, gives: v.gives, ts: Date.now()}); thingsSave(); FORM = {photo: '', name: '', gives: '', auto: auto}; useThing(d, id); });
  }
  /* another thing or another script: the pictures and videos made for the old one are not this remix's any more */
  function resetScenes(d) { d.scenes = []; d.joined = ''; del('pic:' + d.id + ':'); del('clip:' + d.id + ':'); del('final:' + d.id); del('cut:' + d.id + ':'); }

  /* ---------- 4  What do you look like? ---------- */
  var WRITING = '', HINT = {};   /* HINT: what a look at each of the person's photos found ('', 'small', 'studio'), by photo */
  function hintKey(b64) { return b64.length + ':' + b64.slice(0, 48); }
  /* the photo's size and how even its rim is (a plain backdrop all around is a studio portrait); the photo stays on the phone */
  function photoStats(b64) {
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { try {
      var n = 48, cv = D.createElement('canvas'); cv.width = n; cv.height = n; var x = cv.getContext('2d'); x.drawImage(im, 0, 0, n, n); var px = x.getImageData(0, 0, n, n).data, l = [], i, j;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) if (j < 5 || ((i < 5 || i >= n - 5) && j < n * 0.6)) { var o = (j * n + i) * 4; l.push(0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]); }
      var m = l.reduce(function (a, v) { return a + v; }, 0) / l.length, sd = Math.sqrt(l.reduce(function (a, v) { return a + (v - m) * (v - m); }, 0) / l.length);
      ok({w: im.naturalWidth, h: im.naturalHeight, edge: sd}); } catch (e) { ok({w: im.naturalWidth, h: im.naturalHeight, edge: -1}); } };
      im.onerror = function () { ok(null); }; im.src = 'data:image/jpeg;base64,' + b64; });
  }
  function lookAtFaces(d) {
    faces().slice(0, LIM.faces).forEach(function (b64) { var k = hintKey(b64); if (HINT[k] != null) return; HINT[k] = '';
      photoStats(b64).then(function (st) { var h = st ? C.photoHint(st) : ''; if (h) { HINT[k] = h; paintYou(d); } }); });
  }
  function faceHint() { var h = ''; faces().slice(0, LIM.faces).forEach(function (b64) { h = h || HINT[hintKey(b64)] || ''; }); return h; }
  function youHTML(d) {
    var f = faces(), has = d.scenes.length >= C.minScenes(d), busy = WRITING === d.id, hint = faceHint();
    return q(t('q4'), t('q4s')) +
      '<div class="rx-faces">' + f.map(function (x, i) { return '<div class="rx-cell"><span class="rx-tile rx-face' + (i < LIM.faces ? ' is-on' : '') + '"><span class="rx-ph has" role="img" aria-label="' + esc(t('faceA', {k: i + 1})) + '" style="background-image:url(data:image/jpeg;base64,' + x + ')"></span></span>' +
        '<button type="button" class="st-quiet rx-del' + (SURE === 'face:' + i ? ' is-sure' : '') + '" data-rx="faceDel" data-i="' + i + '" aria-label="' + esc(t('faceDel')) + '">' + esc(SURE === 'face:' + i ? t('sure') : t('del')) + '</button></div>'; }).join('') +
      (f.length < 3 ? '<div class="rx-cell"><button type="button" class="rx-tile rx-add" data-rx="face">' + IC.cam + '<span>' + esc(t('face')) + '</span></button></div>' : '') + '</div>' +
      '<p class="rx-fine' + (busy ? '' : ' rx-err') + '" id="rxYouErr" role="status">' + esc(busy ? t('writing') : '') + '</p>' +
      '<p class="rx-fine' + (hint ? ' rx-hint' : '') + '" id="rxFaceHint" role="status">' + esc(hint ? t(hint === 'small' ? 'faceSmall' : 'faceStudio') : t('facePlain')) + '</p>' +
      '<p class="rx-fine">' + esc(t('onlyYou')) + ' ' + esc(t('stays')) + '</p>' + foot(primary('write', has ? t('next') : t('write'), {off: busy, busy: busy}));
  }
  function paintYou(d) { var b = body('you', d); if (b) b.innerHTML = youHTML(d); }
  function pageYou(d) { SURE = ''; page('you', d, youHTML(d)); lookAtFaces(d); }
  function writeScript(d) {
    var th = subj(d), free = d.kind === 'free'; if (!th) return Promise.reject(new Error('ai'));
    return call({action: 'remix_script', read: d.read, thing: th, me: C.styleOf(acc(), L), lang: outLang(), n: C.sceneCount(d.n, free), idea: d.idea || undefined, src: C.allWords(d.words)}).then(function (j) {
      var got = C.cleanScenes(j, {src: C.allWords(d.words), own: th.name + ' ' + th.gives + ' ' + (d.idea || ''), min: C.minScenes(d), none: !!th.none}); if (!got) throw new Error('ai');
      resetScenes(d); d.scenes = got.scenes.map(C.sceneNew); d.hooks = []; d.at = 'script';
      /* the look that fits the person's thing, with its reason; a look the person chose themselves stays */
      d.lookAi = got.look; d.lookWhy = got.lookWhy; if (got.look && !d.lookSet) d.look = got.look;
      if (C.looksFor(noth(d)).indexOf(d.look) < 0) d.look = 'hand';   /* nothing to show: only the looks that need no thing */
      save(d); return d;
    });
  }
  /* a failure said on the page, under what was tapped (the membership sheet and the credits page stay what they are) */
  function pageSay(e, id) {
    var m = String(e && e.message || ''), el = D.getElementById(id);
    if (!el || m === 'credits' || m === 'members_only' || m === 'sign_in' || m === 'no_quota') return say(e);
    el.textContent = m === 'limit' ? t('limit') : m === 'claim' ? t('claim') : t('fail');
  }
  function youNext(d) {
    var err = D.getElementById('rxYouErr'); if (!faces().length) { if (err) err.textContent = t('needFace'); return; }
    if (d.scenes.length >= C.minScenes(d)) { if (d.at === 'you' || d.at === 'thing' || d.at === 'why') { d.at = 'script'; save(d); } return pageScript(d); }
    if (WRITING) return; WRITING = d.id; paintYou(d);
    writeScript(d).then(function () { WRITING = ''; paintYou(d); if (body('you', d) && P.top() === P.get('rx-you')) pageScript(d); }, function (e) { WRITING = ''; paintYou(d); pageSay(e, 'rxYouErr'); });
  }

  /* ---------- 5  the script ---------- */
  var HOOKING = '', HOOKMSG = '';
  function problemText(p) { return p === 'long' ? t('eLong') : p === 'empty' ? t('eEmpty') : p === 'health' ? t('eHealth') : p === 'result' ? t('eResult') : p === 'review' ? t('eReview') : ''; }
  function sceneHTML(d, x, i) {
    var p = C.sayProblem(x.say), n = C.words(x.say);
    var bad = p && p !== 'empty';   /* words still to write are asked for in the field itself, not marked as a mistake */
    return '<section class="ld-card ld-card--flat rx-scene' + (bad ? ' is-bad' : '') + '" data-i="' + i + '"><p class="rx-k">' + esc(t('scene', {k: i + 1})) + ' · ' + esc(C.beatName(x.beat, L)) +
      (d.scenes.length > C.minScenes(d) ? '<button type="button" class="st-quiet rx-del' + (SURE === 'scene:' + i ? ' is-sure' : '') + '" data-rx="sceneDel" data-i="' + i + '" aria-label="' + esc(t('sceneDel', {k: i + 1})) + '">' + esc(SURE === 'scene:' + i ? t('sure') : t('del')) + '</button>' : '') + '</p>' +
      '<p class="rx-see"><b>' + esc(t('see')) + '</b> <span data-see="' + i + '">' + esc(see(d, x)) + '</span></p>' +
      '<label class="rx-saylab" for="rxSay' + i + '"><b>' + esc(t('say')) + '</b><small data-count="' + i + '">' + esc(t('count', {n: n, m: LIM.sayWords})) + '</small></label>' +
      '<div class="rx-idea"><textarea class="ld-field rx-say" id="rxSay' + i + '" data-say="' + i + '" rows="3" maxlength="400" placeholder="' + esc(t('eEmpty')) + '" aria-label="' + esc(t('sayA', {k: i + 1})) + '">' + esc(x.say) + '</textarea>' + micHTML('rxSay' + i) + '</div>' +
      '<p class="rx-fine rx-err" data-err="' + i + '" role="status">' + esc((bad ? problemText(p) : '') || (i === 0 ? HOOKMSG : '')) + '</p>' +
      (i === 0 ? '<button type="button" class="ld-btn ld-btn--glass rx-hookbtn" data-rx="hook" aria-label="' + esc(t('hookA')) + '"' + (HOOKING || WRITING ? ' disabled' : '') + '>' + (HOOKING === d.id ? SPIN + esc(t('hookBusy')) : esc(t('hookNew'))) + '</button>' : '') + '</section>';
  }
  /* "Another hook": new words for the first scene only; the rest of the script, the look and the pictures stay */
  function newHook(d) {
    var th = subj(d), x = d.scenes[0]; if (HOOKING || WRITING || !th || !x) return; HOOKING = d.id; HOOKMSG = ''; paintScript(d);
    var not = (d.hooks || []).concat([x.say]).filter(Boolean).slice(-LIM.hooks), o = {src: C.allWords(d.words), own: th.name + ' ' + th.gives + ' ' + (d.idea || ''), not: not};
    call({action: 'remix_hook', read: d.read, thing: th, me: C.styleOf(acc(), L), lang: outLang(), src: o.src, scenes: d.scenes.map(function (q) { return {say: q.say}; }), not: not}).then(function (j) {
      var say = C.cleanHook(j, o); if (!say) throw new Error('ai');
      d.hooks = not; x.say = say; if (x.vid !== 'none') { x.vid = 'none'; x.op = ''; x.err = ''; d.joined = ''; del('clip:' + d.id + ':0'); del('final:' + d.id); }
      HOOKING = ''; save(d); paintScript(d);
    }, function (e) { HOOKING = ''; var m = String(e && e.message || ''); HOOKMSG = m === 'limit' ? t('limit') : t('hookFail'); paintScript(d); if (m === 'members_only' || m === 'sign_in') say(e); });
  }
  /* how long: 2 scenes (about 15 seconds) unless the person wants 3 or 4; another length writes the words again */
  function lensHTML(d) {
    return '<p class="ld-label">' + esc(t('lenQ')) + '</p><div class="rx-looks rx-lens" role="group" aria-label="' + esc(t('lenQ')) + '">' + (d.kind === 'free' ? [1, 2, 3, 4] : [2, 3, 4]).map(function (n) {
      return '<button type="button" class="ld-chip" data-rx="len" data-i="' + n + '" aria-pressed="' + (d.scenes.length === n) + '" aria-label="' + esc(n === 1 ? t('clipA1', {s: C.secOf(n)}) : t('lenA', {n: n, s: C.secOf(n)})) + '"' + (WRITING || HOOKING ? ' disabled' : '') + '>' + esc(t('len', {s: C.secOf(n)})) + '</button>'; }).join('') +
      '</div><p class="rx-fine">' + esc(t('lenS')) + '</p>';
  }
  function setLen(d, n) {
    if (WRITING || HOOKING || n === d.scenes.length || n < C.minScenes(d) || n > LIM.scenesMax) return;
    var was = d.n; d.n = n; WRITING = d.id; HOOKMSG = ''; paintScript(d);
    writeScript(d).then(function () { WRITING = ''; paintScript(d); }, function (e) { WRITING = ''; d.n = was; paintScript(d); pageSay(e, 'rxScriptErr'); });
  }
  function needHTML(d) { var k = C.lookNeeds(d.look); return k ? t(k === 'outfit' ? 'lookOutfit' : k === 'app' ? 'lookApp' : 'lookDrama') : ''; }
  function fitHTML(d) { return d.lookAi && d.lookWhy ? t(noth(d) ? 'lookFit0' : 'lookFit', {look: C.lookName(d.lookAi, L, noth(d)), why: d.lookWhy}) : ''; }
  function looksHTML(d) {
    return '<p class="ld-label">' + esc(t('lookQ')) + '</p><div class="rx-looks" role="group" aria-label="' + esc(t('lookQ')) + '">' + C.looksFor(noth(d)).map(function (k) {
      return '<button type="button" class="ld-chip" data-rx="look" data-k="' + k + '" aria-pressed="' + (d.look === k) + '">' + esc(C.lookName(k, L, noth(d))) + (d.read.look === k ? '<small>' + esc(t('lookFound')) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
      (fitHTML(d) ? '<p class="rx-fine rx-fit">' + esc(fitHTML(d)) + '</p>' : '') + '<p class="rx-fine rx-hint" data-need role="status">' + esc(needHTML(d)) + '</p><p class="rx-fine">' + esc(t('lookS')) + '</p>';
  }
  function picsLeft(d) { return d.scenes.filter(function (x) { return x.pic !== 'ok'; }).length; }
  function scriptFootHTML(d) {
    var bad = WRITING === d.id || d.scenes.some(function (x) { return C.sayProblem(x.say); });   /* while the words are written again there is nothing to go on with */
    return primary('how', t('next'), {off: bad});   /* the words are right: now who films it (the price stands on that page, before anything is spent) */
  }
  function scriptFoot(d) { var b = body('script', d), f = b && b.querySelector('.rx-foot'), m = b && b.querySelector('.rx-more'); if (f) f.innerHTML = scriptFootHTML(d); if (m) m.innerHTML = rewriteHTML(d); }
  function rewriteHTML(d) { var on = WRITING === d.id; return '<button type="button" class="st-quiet rx-rewrite" data-rx="rewrite"' + (on ? ' disabled' : '') + '>' + esc(on ? t('writing') : t('rewrite')) + '</button>'; }
  function scriptHTML(d) { return q(t('q5'), t('q5s')) + '<div class="rx-scenes">' + d.scenes.map(function (x, i) { return sceneHTML(d, x, i); }).join('') + '</div>' + looksHTML(d) + lensHTML(d) + '<p class="rx-fine rx-err" id="rxScriptErr" role="status"></p><div class="rx-more">' + rewriteHTML(d) + '</div>' + foot(scriptFootHTML(d)); }
  function paintScript(d) { var b = body('script', d); if (!b) return; var y = b.parentNode.scrollTop, row = b.querySelector('.rx-looks'), x0 = row ? row.scrollLeft : 0; b.innerHTML = scriptHTML(d); b.parentNode.scrollTop = y; row = b.querySelector('.rx-looks'); if (row) row.scrollLeft = x0; }
  function pageScript(d) { SURE = ''; page('script', d, scriptHTML(d), {after: function (b) { var on = b.querySelector('.rx-looks [aria-pressed="true"]'), row = b.querySelector('.rx-looks'); if (on && row) row.scrollLeft = Math.max(0, on.offsetLeft - 16); }}); loadCR(); }
  var saveT = 0;
  function sayInput(d, el) {
    var i = +el.getAttribute('data-say'), x = d.scenes[i], b = body('script', d); if (!x || !b) return;
    var v = C.line(el.value, 1000); if (v === x.say) return;
    x.say = v; if (x.vid !== 'none') { x.vid = 'none'; x.op = ''; x.err = ''; d.joined = ''; del('clip:' + d.id + ':' + i); del('final:' + d.id); }
    var p = C.sayProblem(v), c = b.querySelector('[data-count="' + i + '"]'), e = b.querySelector('[data-err="' + i + '"]'), card = el.closest('.rx-scene');
    if (c) c.textContent = t('count', {n: C.words(v), m: LIM.sayWords}); if (e) e.textContent = p === 'empty' ? '' : problemText(p); if (card) card.classList.toggle('is-bad', !!p && p !== 'empty');
    scriptFoot(d); clearTimeout(saveT); saveT = setTimeout(function () { save(d); }, 400);
  }
  function setLook(d, k) {
    if (d.look === k || C.looksFor(noth(d)).indexOf(k) < 0) return; var b = body('script', d);
    d.look = k; d.lookSet = true; d.scenes.forEach(function (x) { x.pic = 'none'; x.vid = 'none'; x.op = ''; x.err = ''; }); d.joined = ''; del('pic:' + d.id + ':'); del('clip:' + d.id + ':'); del('final:' + d.id); save(d);
    if (!b) return;
    b.querySelectorAll('[data-rx="look"]').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-k') === k)); });
    d.scenes.forEach(function (x, i) { var s = b.querySelector('[data-see="' + i + '"]'); if (s) s.textContent = see(d, x, k); });
    var need = b.querySelector('[data-need]'); if (need) need.textContent = needHTML(d);
    scriptFoot(d);
  }
  /* ---------- who films it: the person with the Studio's camera, or the AI from their photos ---------- */
  function wordsOK(d) {
    if (WRITING === d.id) return false;
    clearTimeout(saveT); var bad = -1; d.scenes.forEach(function (x, i) { if (bad < 0 && C.sayProblem(x.say)) bad = i; });
    if (bad >= 0) { var f = D.getElementById('rxSay' + bad); if (f) { f.focus(); f.scrollIntoView({block: 'center'}); } return false; }
    save(d); return true;
  }
  function howHTML(d) {
    var card = function (k, ico, h, sub) { return '<button type="button" class="ld-card ld-card--flat rx-how" data-rx="' + k + '"><span class="rx-how-ico">' + ico + '</span><span class="rx-how-tx"><b>' + esc(h) + '</b><small>' + esc(sub) + '</small></span>' + IC.chev + '</button>'; };
    return q(t('qH'), t('howS')) + '<div class="rx-hows">' + card('film', IC.cam, t('filmT'), t('filmS')) + card('frames', IC.play, t('aiT'), t('aiS')) + '</div><div class="rx-howcost">' + costHTML(d) + '</div>';
  }
  function pageHow(d) { page('how', d, howHTML(d)); loadCR(); }
  /* I film it: the Studio's own camera (Talking's recorder: the words on the screen, the direction as its note), one scene after the other.
     Nothing is generated; the takes are Talking's takes and are cut and saved there. */
  /* 27 Dec 2026 (lead's review): a scene remembers the texts it was filmed with (x.sps), so changing a word afterwards does not make
     its take look missing; the page then says "Filmed with earlier words" and offers to film it again. */
  function spTexts(x) { var a = acc(), l = (a && a.spoken) || [], s0 = String(x.say || '').trim(), ids = x.sps || []; return l.filter(function (q2) { return q2 && (ids.indexOf(q2.id) >= 0 || String(q2.text || '').trim() === s0); }); }
  function spTaken(x) { var SP = W.StudioSpoken; return SP && SP.takes ? spTexts(x).filter(function (q2) { return SP.takes(q2.id) > 0; }) : []; }
  function spText(x) { return spTaken(x)[0] || spTexts(x)[0] || null; }
  function filmedAt(d, i) { return spTaken(d.scenes[i]).length > 0; }
  function filmedOld(d, i) { var x = d.scenes[i], s0 = String(x.say || '').trim(), l = spTaken(x); return l.length > 0 && !l.some(function (q2) { return String(q2.text || '').trim() === s0; }); }
  function filmedN(d) { var n = 0; d.scenes.forEach(function (x, i) { if (filmedAt(d, i)) n++; }); return n; }
  function filmHTML(d) {
    var next = -1; d.scenes.forEach(function (x, i) { if (next < 0 && !filmedAt(d, i)) next = i; });
    return q(t('qFilm'), t('qFilmS')) + '<div class="rx-scenes">' + d.scenes.map(function (x, i) { var done = filmedAt(d, i);
      return '<section class="ld-card ld-card--flat rx-scene"><p class="rx-k">' + esc(t('scene', {k: i + 1})) + (done ? '<span class="rx-filmed">' + IC.ok + esc(t(filmedOld(d, i) ? 'filmedOld' : 'filmed')) + '</span>' : '') + '</p>' +
        '<p class="rx-see"><b>' + esc(t('see')) + '</b> ' + esc(see(d, x)) + '</p><p class="rx-see rx-says"><b>' + esc(t('say')) + '</b> ' + esc(x.say) + '</p>' +
        '<button type="button" class="ld-btn ' + (i === next ? 'ld-btn--primary' : 'ld-btn--glass') + ' ld-btn--block rx-filmbtn" data-rx="filmGo" data-i="' + i + '">' + esc(t(done ? 'filmAgain' : 'filmGo', {k: i + 1})) + '</button></section>'; }).join('') + '</div>' +
      '<p class="rx-fine rx-err" id="rxFilmErr" role="status"></p>' +
      (filmedN(d) ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-rx="filmEdit">' + esc(t('filmEdit')) + '</button>' : '') + '<p class="rx-fine">' + esc(t('filmFine')) + '</p>';
  }
  var FILMOBS = null;
  function paintFilm(d) { var b = body('film', d); if (!b) return; var y = b.parentNode.scrollTop; b.innerHTML = filmHTML(d); b.parentNode.scrollTop = y; }
  function pageFilm(d) {
    if (!d.film) { d.film = true; save(d); paintList(); }
    var SP = W.StudioSpoken; try { if (SP && SP.load) SP.load(acc()); } catch (e) { }
    page('film', d, filmHTML(d), {onClose: function () { if (FILMOBS) { FILMOBS.disconnect(); FILMOBS = null; } }});
    /* the camera is the Studio's own screen over this page: when it has gone again, the page shows what was filmed */
    if (FILMOBS) FILMOBS.disconnect();
    if (W.MutationObserver) { var tm = 0; FILMOBS = new W.MutationObserver(function () { clearTimeout(tm); tm = setTimeout(function () { paintFilm(d); paintList(); }, 400); }); FILMOBS.observe(D.body, {childList: true}); }
    setTimeout(function () { paintFilm(d); }, 700);   /* the takes are read from the phone a moment after the page is there */
  }
  function filmGo(d, i) {
    var SP = W.StudioSpoken, x = d.scenes[i], err = D.getElementById('rxFilmErr'), ok = false; if (!x) return;
    try { ok = !!(SP && SP.record && SP.record(acc(), {text: x.say, notes: t('scene', {k: i + 1}) + ': ' + see(d, x)})); } catch (e) { ok = false; }
    if (ok) { var s0 = String(x.say || '').trim(), ids = (x.sps || []).slice(); (acc().spoken || []).forEach(function (q2) { if (q2 && String(q2.text || '').trim() === s0 && ids.indexOf(q2.id) < 0) ids.push(q2.id); }); x.sps = ids.slice(-6); save(d); }
    if (err) err.textContent = ok ? '' : t('filmNo');
  }
  function filmEdit(d) {
    var SP = W.StudioSpoken, l = (acc().spoken || []), at = -1; d.scenes.forEach(function (x, i) { var tx = spText(x); if (at < 0 && tx && filmedAt(d, i)) at = l.indexOf(tx); });
    if (SP && SP.feed && at >= 0) SP.feed(acc(), at);
  }
  /* ---------- Start from a photo: you, your thing if you show one, one sentence ---------- */
  var FREE = null, MIC = null;
  function micHTML(forId) { return W.SpeechRecognition || W.webkitSpeechRecognition ? '<button type="button" class="ld-btn ld-btn--glass rx-mic" data-rx="mic" data-for="' + forId + '" aria-pressed="false" aria-label="' + esc(t('micA')) + '">' + IC.mic + '</button>' : ''; }
  function mic(forId, btn) {
    if (MIC) { try { MIC.stop(); } catch (e) { } return; }
    var SR = W.SpeechRecognition || W.webkitSpeechRecognition, el = D.getElementById(forId); if (!SR || !el) return;
    var r = new SR(), base = el.value.trim() ? el.value.trim() + ' ' : '', off = function () { MIC = null; if (btn.isConnected) { btn.classList.remove('is-on'); btn.setAttribute('aria-pressed', 'false'); } };
    r.lang = {en: 'en-US', de: 'de-DE', es: 'es-ES'}[outLang()]; r.interimResults = true;
    r.onresult = function (ev) { var o = ''; for (var i = 0; i < ev.results.length; i++) o += ev.results[i][0].transcript; el.value = (base + o).slice(0, +el.getAttribute('maxlength') || 400); el.dispatchEvent(new Event('input', {bubbles: true})); };
    r.onend = off; r.onerror = off; MIC = r; btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true'); try { r.start(); } catch (e) { off(); }
  }
  function freeHTML() {
    var f = faces(), l = things(), busy = WRITING === 'free';
    return q(t('qF'), t('qFs')) + '<p class="ld-label">' + esc(t('youL')) + '</p><div class="rx-faces rx-faces-s">' + f.slice(0, LIM.faces).map(function (x, i) {
      return '<div class="rx-cell"><span class="rx-tile rx-face is-on"><span class="rx-ph has" role="img" aria-label="' + esc(t('faceA', {k: i + 1})) + '" style="background-image:url(data:image/jpeg;base64,' + x + ')"></span></span></div>'; }).join('') +
      (f.length < LIM.faces ? '<div class="rx-cell"><button type="button" class="rx-tile rx-add" data-rx="face">' + IC.cam + '<span>' + esc(t('face')) + '</span></button></div>' : '') + '</div>' +
      '<p class="ld-label">' + esc(t('thingL')) + '</p><div class="rx-looks" role="group" aria-label="' + esc(t('thingL')) + '"><button type="button" class="ld-chip" data-rx="freeThing" data-id="" aria-pressed="' + (!FREE.thing) + '">' + esc(t('none')) + '</button>' +
      l.map(function (x) { return '<button type="button" class="ld-chip" data-rx="freeThing" data-id="' + x.id + '" aria-pressed="' + (FREE.thing === x.id) + '">' + esc(x.name) + '</button>'; }).join('') +
      '<button type="button" class="ld-chip rx-chip-add" data-rx="freeAdd">+ ' + esc(t('thingAdd')) + '</button></div>' +
      '<label class="ld-label" for="rxIdea">' + esc(t('ideaL')) + '</label><div class="rx-idea"><textarea class="ld-field" id="rxIdea" rows="2" maxlength="' + LIM.idea + '" placeholder="' + esc(t('ideaPh')) + '">' + esc(FREE.idea) + '</textarea>' + micHTML('rxIdea') + '</div>' +
      '<p class="ld-label">' + esc(t('clipsL')) + '</p><div class="rx-looks rx-lens" role="group" aria-label="' + esc(t('clipsL')) + '">' + [1, 2, 3, 4].map(function (n) {
        return '<button type="button" class="ld-chip" data-rx="freeN" data-i="' + n + '" aria-pressed="' + (FREE.n === n) + '" aria-label="' + esc(n === 1 ? t('clipA1', {s: C.secOf(n)}) : t('clipA', {n: n, s: C.secOf(n)})) + '">' + n + '</button>'; }).join('') + '</div>' +
      '<p class="rx-fine' + (busy ? '' : ' rx-err') + '" id="rxFreeErr" role="status">' + esc(busy ? t('writing') : '') + '</p>' +
      '<p class="rx-fine">' + esc(t('onlyYou')) + ' ' + esc(t('stays')) + '</p>' +
      foot(primary('freeWrite', t('writeForMe'), {off: busy, busy: busy}) + '<button type="button" class="st-quiet rx-mine2" data-rx="freeMine"' + (busy ? ' disabled' : '') + '>' + esc(t('writeMine')) + '</button>');
  }
  function paintFree() { var b = body('free'); if (!b || !FREE) return; var el = b.querySelector('#rxIdea'); if (el) FREE.idea = el.value; b.innerHTML = freeHTML(); }
  function pageFree() { FREE = FREE || {thing: '', idea: '', n: 2}; page('free', null, freeHTML()); }
  function freeGo(mine) {
    var err = D.getElementById('rxFreeErr'), el = D.getElementById('rxIdea'), idea = C.line(el ? el.value : FREE.idea, LIM.idea); FREE.idea = idea;
    var tell = function (k) { if (err) { err.className = 'rx-fine rx-err'; err.textContent = t(k); } };
    if (WRITING) return; if (!faces().length) return tell('needFace'); if (C.words(idea) < 2) return tell('needIdea'); if (C.issues(idea).length) return tell('claim');
    var d = C.draftFree(), th = things().filter(function (x) { return x.id === FREE.thing; })[0];
    if (th) d.thing = th.id; else { d.noThing = true; d.topic = C.line(idea, LIM.topic); }
    d.idea = idea; d.n = FREE.n;
    var keep = function () { drafts().unshift(d); save(d); FREE = null; paintStart(); };
    if (mine) { for (var i = 0; i < d.n; i++) d.scenes.push(C.sceneNew({beat: i === 0 ? 'hook' : i === d.n - 1 ? 'ask' : 'show', act: '', say: ''})); keep(); P.close('rx-free'); return pageScript(d); }
    WRITING = 'free'; paintFree();
    writeScript(d).then(function () { WRITING = ''; var top = P.top() === P.get('rx-free'); keep(); P.close('rx-free'); if (top) pageScript(d); },
      function (e) { WRITING = ''; paintFree(); pageSay(e, 'rxFreeErr'); });
  }
  /* ---------- Continue this clip: the next one starts on this one's last picture ---------- */
  function lastFrame(blob) {
    return new Promise(function (ok, no) { var v = D.createElement('video'), u = URL.createObjectURL(blob), end = function (f, a) { URL.revokeObjectURL(u); f(a); };
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.onloadedmetadata = function () { v.currentTime = Math.max(0, (v.duration || 0) - 0.08); };
      v.onseeked = function () { try { var c = D.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(function (b) { if (b) end(ok, b); else end(no, new Error('frame')); }, 'image/jpeg', 0.92); } catch (e) { end(no, e); } };
      v.onerror = function () { end(no, new Error('frame')); }; v.src = u; });
  }
  var NEXT = null;   /* {id, i, busy}: the clip that is being continued */
  function nextHTML(d) {
    var busy = !!(NEXT && NEXT.busy);
    return q(t('qN'), t('qNs')) + '<label class="ld-label" for="rxNAct">' + esc(t('actL')) + '</label><input class="ld-field" id="rxNAct" maxlength="' + LIM.actChars + '" autocomplete="off" placeholder="' + esc(t('actPh')) + '">' +
      '<label class="ld-label" for="rxNSay">' + esc(t('sayL')) + '</label><div class="rx-idea"><textarea class="ld-field rx-say" id="rxNSay" rows="3" maxlength="400"></textarea>' + micHTML('rxNSay') + '</div>' +
      '<p class="rx-fine rx-err" id="rxNextErr" role="status"></p>' + foot(primary('nextGo', t('makeNext') + credLabel(C.price(CR).video), {off: busy, busy: busy}));
  }
  function pageNext(d, i) { NEXT = {id: d.id, i: i, busy: false}; page('next', d, nextHTML(d)); }
  function nextGo(d) {
    var err = D.getElementById('rxNextErr'), a = D.getElementById('rxNAct'), s2 = D.getElementById('rxNSay'), act = C.line(a ? a.value : '', LIM.actChars), sy = C.line(s2 ? s2.value : '', 1000), i = NEXT ? NEXT.i : -1;
    if (!NEXT || NEXT.busy || NEXT.id !== d.id || !d.scenes[i] || d.scenes.length >= LIM.scenesMax) return;
    var tell = function (m, bad) { if (err) { err.className = 'rx-fine' + (bad ? ' rx-err' : ''); err.textContent = m; } };
    var p = C.sayProblem(sy); if (p) return tell(problemText(p), true); if (C.issues(act).length) return tell(t('claim'), true);
    if (CR && !CR.owner && CR.credits < C.price(CR).video) return needCredits();
    NEXT.busy = true; tell(t('contBusy'), false);
    get('clip:' + d.id + ':' + i).then(function (b) { if (!b) throw new Error('gone'); return lastFrame(b); }).then(function (pic) {
      /* the clips after it move one place on, with their pictures and videos */
      var moves = [], j, mv = function (j) { return function () { return Promise.all([get('pic:' + d.id + ':' + j), get('clip:' + d.id + ':' + j)]).then(function (r) { return Promise.all([r[0] ? put('pic:' + d.id + ':' + (j + 1), r[0]) : 0, r[1] ? put('clip:' + d.id + ':' + (j + 1), r[1]) : 0]); }); }; };
      for (j = d.scenes.length - 1; j > i; j--) moves.push(mv(j));
      return moves.reduce(function (pr, f) { return pr.then(f); }, Promise.resolve()).then(function () { return del('clip:' + d.id + ':' + (i + 1)); }).then(function () { return put('pic:' + d.id + ':' + (i + 1), pic); });
    }).then(function () {
      var x = C.sceneNew({beat: 'show', act: act, say: sy}); x.pic = 'ok'; x.cont = true; d.scenes.splice(i + 1, 0, x); d.joined = ''; d.edit = ''; d.at = 'clips'; save(d);
      Object.keys(URLS).forEach(function (k) { if (k.indexOf('pic:' + d.id + ':') === 0 || k.indexOf('clip:' + d.id + ':') === 0) { try { URL.revokeObjectURL(URLS[k]); } catch (e) { } delete URLS[k]; } });
      NEXT = null; P.close('rx-next'); P.close('rx-done'); paintMake(d); paintList(); makeClip.said = 0; return makeClip(d, i + 1).then(loadCR);
    }, function () { if (NEXT) NEXT.busy = false; tell(t('contFail'), true); });
  }
  function toFrames(d) {
    clearTimeout(saveT);
    var bad = -1; d.scenes.forEach(function (x, i) { if (bad < 0 && C.sayProblem(x.say)) bad = i; });
    if (bad >= 0) { var f = D.getElementById('rxSay' + bad); if (f) { f.focus(); f.scrollIntoView({block: 'center'}); } return; }
    if (!faces().length) { pageYou(d); var ye = D.getElementById('rxYouErr'); if (ye) ye.textContent = t('needFace'); return; }
    if (!subj(d)) return pageThing(d);
    var left = picsLeft(d);
    if (left && CR && !CR.owner && CR.credits < left * C.price(CR).picture) return needCredits();
    if (C.STEPS.indexOf(d.at) < C.STEPS.indexOf('frames')) d.at = 'frames'; save(d); pageMake(d); startPics(d);
  }

  /* ---------- 6  the first pictures, then the videos ---------- */
  var RUN = {};   /* what is being made right now: 'rx…:0:pic' | 'rx…:0:vid' */
  function busyPic(d, i) { return !!RUN[d.id + ':' + i + ':pic']; }
  function anyPicBusy(d) { return d.scenes.some(function (x, i) { return busyPic(d, i); }); }
  function clipsPhase(d) { return d.at === 'clips' || d.at === 'done'; }
  function tileHTML(d, x, i) {
    var clips = clipsPhase(d), pb = busyPic(d, i), st, act = '', bad = '';   /* bad: what went wrong, said under the picture, never on it */
    if (!clips) {
      st = pb ? '<span class="rx-st">' + SPIN + esc(t('picWait')) + '</span>' : ''; if (!pb && x.pic === 'fail') bad = t('picFail');
      if (!pb && x.pic === 'ok' && !x.cont) act = '<button type="button" class="ld-btn ld-btn--glass rx-act" data-rx="picAgain" data-i="' + i + '"' + (anyPicBusy(d) ? ' disabled' : '') + '>' + esc(t('again') + credLabel(C.price(CR).picture)) + '</button>';
      else if (!pb && x.pic === 'fail') act = '<button type="button" class="ld-btn ld-btn--glass rx-act" data-rx="picAgain" data-i="' + i + '">' + esc(t('retry')) + '</button>';
    } else {
      st = x.vid === 'ok' ? '<span class="rx-st is-ok">' + IC.ok + esc(t('vOk')) + '</span>' : x.vid === 'busy' ? '<span class="rx-st">' + SPIN + esc(t('vBusy')) + '</span>' :
        x.vid === 'fail' ? '' : '<span class="rx-st">' + esc(t('vWait')) + '</span>';
      if (x.vid === 'fail') bad = t(x.err === 'start' ? 'vFail0' : 'vFail');
      if (x.vid === 'fail') act = '<button type="button" class="ld-btn ld-btn--glass rx-act" data-rx="vidAgain" data-i="' + i + '">' + esc(t('retry') + credLabel(C.price(CR).video)) + '</button>';
      else if (x.vid === 'ok' && d.scenes.length < LIM.scenesMax && !JOIN && !EDIT && !d.scenes.some(function (q2) { return q2.vid === 'busy'; })) act = '<button type="button" class="ld-btn ld-btn--glass rx-act" data-rx="cont" data-i="' + i + '">' + esc(t('cont')) + '</button>';
    }
    return '<figure class="rx-shot" data-i="' + i + '"><div class="rx-frame' + (pb ? ' is-busy' : '') + '">' + (x.pic === 'ok' ? '<img alt="' + esc(t('picA', {k: i + 1})) + '"' + fileAttr('pic:' + d.id + ':' + i) + '>' : '') + st + '</div>' +
      '<figcaption' + (bad ? ' class="is-bad" role="status"' : '') + '><b>' + esc(t('scene', {k: i + 1})) + '</b><span>' + esc(bad || x.say) + '</span></figcaption>' + act + '</figure>';
  }
  function makeFootHTML(d) {
    var n = d.scenes.length, left = picsLeft(d), p = C.price(CR), pr = C.progress(d);
    if (clipsPhase(d)) {
      var ed = EDIT && EDIT.id === d.id;   /* the cut is being made: said on the button, with how far it is */
      if (pr.vids === n) return primary('watch', ed ? t('editing', {p: EDIT.p}) : JOIN === d.id ? t('joining') : t('watch'), {off: JOIN === d.id || ed, busy: JOIN === d.id || ed});
      var waiting = d.scenes.filter(function (x) { return x.vid === 'none'; }).length;
      return (waiting && !d.scenes.some(function (x) { return x.vid === 'busy'; }) ? primary('videos', t('videos') + credLabel(waiting * p.video)) : '') + '<p class="rx-fine">' + esc(t('lClips', {k: pr.vids, n: n})) + '</p>';
    }
    if (anyPicBusy(d)) return primary('videos', pr.pics === n ? t('picWait') : t('picK', {k: pr.pics + 1, n: n}), {off: true, busy: true});   /* all there and one busy: "Again" */
    if (left) return primary('frames2', t('frames') + credLabel(left * p.picture));
    return primary('videos', t('videos') + credLabel(n * p.video)) + (owner() || !CR ? '' : '<p class="rx-fine">' + esc(t('have', {n: CR.credits})) + '</p>') +
      (CR && !CR.owner && CR.credits < n * p.video ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block rx-buy" data-am="buy">' + esc(t('buy')) + '</button>' : '');
  }
  function makeHTML(d) {
    var clips = clipsPhase(d), n = d.scenes.length, pr = C.progress(d), head = clips ? (pr.vids === n ? q(t('q7')) : q(t('q6v'), t('q6vs'))) : pr.pics < n ? q(t('q6w'), t('q6s')) : q(t('q6'), t('q6s'));
    return head + '<div class="rx-shots rx-n' + n + '">' + d.scenes.map(function (x, i) { return tileHTML(d, x, i); }).join('') + '</div>' + foot(makeFootHTML(d));
  }
  function paintMake(d) { var b = body('make', d); if (!b) return; var y = b.parentNode.scrollTop; b.innerHTML = makeHTML(d); fillAll(b); b.parentNode.scrollTop = y; }
  function pageMake(d) { page('make', d, makeHTML(d), {after: fillAll}); if (!CR) loadCR(); resume(d); }
  /* one first picture: the person's own photos, then the photo of their thing */
  function makePic(d, i) {
    var k = d.id + ':' + i + ':pic', x = d.scenes[i], th = thingOf(d), f = faces().slice(0, LIM.faces); if (RUN[k] || !x || (!th && !d.noThing) || !f.length || x.cont) return Promise.resolve();
    var had = x.pic === 'ok';   /* "Again": the picture that is there stays until the new one has come */
    RUN[k] = 1; x.vid = 'none'; x.op = ''; d.joined = ''; paintMake(d);
    var show = !!th && C.shows(d.look, i, d.scenes.length);   /* no thing: the picture shows only the person in the look */
    return (th ? get('thing:' + th.id) : Promise.resolve('')).then(function (photo) { if (th && !photo) throw new Error('ai');
      /* only the person's own photos and, where the thing shows, the photo of their thing. Of the video it learned from: the set-up of
         its first picture in words (scene 1 only), never a picture */
      return call({action: 'image', kind: 'scene', refs: f.concat(show ? [photo] : []), nMe: f.length, look: d.look, act: x.act || d.idea || '', thing: th ? th.name : '', show: show, frame: i === 0 ? d.read.frame || '' : ''}); })
      .then(function (j) { return put('pic:' + d.id + ':' + i, toBlob(j.image, j.mime || 'image/png')); })
      .then(function () { x.pic = 'ok'; }, function (e) {
        x.pic = had ? 'ok' : 'fail';
        if (/^(credits|members_only|sign_in|no_quota|limit)$/.test(String(e && e.message))) { if (!makePic.said) { makePic.said = 1; say(e); } } else if (had) S.toast(t('picFail')); })
      .then(function () { delete RUN[k]; save(d); paintMake(d); });
  }
  /* all missing first pictures, two at a time */
  function startPics(d) {
    var todo = []; d.scenes.forEach(function (x, i) { if (x.pic !== 'ok' && !busyPic(d, i)) todo.push(i); }); if (!todo.length) return;
    makePic.said = 0; var at = 0;
    function next() { if (at >= todo.length || makePic.said) return Promise.resolve(); var i = todo[at++]; return makePic(d, i).then(next); }
    Promise.all([next(), next()]).then(function () { loadCR(); });
  }
  /* one scene's video from its first picture; the job's name is kept so a reload fetches the video instead of paying again */
  function makeClip(d, i) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i]; if (RUN[k] || !x || x.pic !== 'ok') return Promise.resolve();
    /* 27 Dec 2026 (lead's review): the request carries a name of its own (rid) that is saved BEFORE it is sent, so a reload in the
       moment between asking and the answer finds the paid job again (video_find) instead of losing it */
    RUN[k] = 1; x.vid = 'busy'; x.op = ''; x.err = ''; x.rid = rid(); x.ask = Date.now(); d.joined = ''; save(d); paintMake(d);
    return url('pic:' + d.id + ':' + i).then(function (u) { return AM().b64(u, 1024); })
      .then(function (img) { return call({action: 'video', kind: 'scene', rid: x.rid, image: img, say: x.say, act: x.act || d.idea || '', pace: d.read.voice.pace, tone: d.read.voice.tone, lang: outLang()}); })
      .then(function (j) { x.op = String(j.op || ''); if (!x.op) throw new Error('ai'); x.rid = ''; save(d); delete RUN[k]; poll(d, i); },
        function (e) { delete RUN[k];
          /* nobody answered (the page is going away, or the line dropped after the request left): the job may have started and been
             paid for, so it is looked for by its request's name instead of being called failed. Offline, it never left. */
          if (noAnswer(e) && x.rid && W.navigator.onLine !== false) { makeClip.said = 1; save(d); paintMake(d); find(d, i, 0); return; }   /* and the scenes after it wait for the next tap */
          x.vid = 'fail'; x.err = 'start'; x.rid = ''; save(d); paintMake(d); if (!makeClip.said) { makeClip.said = 1; say(e); } });
  }
  function poll(d, i) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i], n = 0; if (RUN[k] || !x || x.vid !== 'busy' || !x.op) return;
    RUN[k] = 1;
    (function ask() {
      if (byId(d.id) !== d || d.scenes[i] !== x || x.vid !== 'busy') { delete RUN[k]; return; }
      n++; call({action: 'video_status', op: x.op}).then(function (s) {
        if (!s.done) { if (n < 150) return setTimeout(ask, POLL); delete RUN[k]; return; }
        if (s.failed || !s.video) { x.vid = 'fail'; x.op = ''; x.err = ''; delete RUN[k]; save(d); paintMake(d); loadCR(); return; }
        return put('clip:' + d.id + ':' + i, toBlob(s.video, 'video/mp4')).then(function () { x.vid = 'ok'; x.op = ''; delete RUN[k]; save(d); paintMake(d); paintList(); });
      }, function (e) {
        if (String(e && e.message) === 'not_found') { x.vid = 'fail'; x.op = ''; x.err = 'start'; delete RUN[k]; save(d); paintMake(d); return; }
        if (n < 150) setTimeout(ask, POLL * 1.5); else delete RUN[k];
      });
    })();
  }
  var POLL = 6000;
  /* the videos that were being made when the page went away are fetched again */
  function noAnswer(e) { var n = String(e && e.name || ''); return n === 'TypeError' || n === 'AbortError'; }   /* fetch itself failed; a server's "no" is an Error with its reason */
  function rid() { var a = 'abcdefghijklmnopqrstuvwxyz0123456789', o = '', b = new Uint8Array(20); (W.crypto || W.msCrypto).getRandomValues(b); for (var i = 0; i < b.length; i++) o += a[b[i] % 36]; return o; }
  function find(d, i, n) {
    var k = d.id + ':' + i + ':vid', x = d.scenes[i]; if (RUN[k] || !x || x.vid !== 'busy' || x.op || !x.rid) return;
    RUN[k] = 1;
    var lost = function () { delete RUN[k]; x.vid = 'none'; x.rid = ''; save(d); paintMake(d); loadCR(); };
    call({action: 'video_find', rid: x.rid}).then(function (j) {
      delete RUN[k]; if (byId(d.id) !== d || d.scenes[i] !== x || x.vid !== 'busy') return;
      if (j && j.op) { x.op = String(j.op); x.rid = ''; save(d); poll(d, i); return; }
      /* not there yet: the server writes the job down a few seconds after it was asked; after a minute it never started (nothing was paid, or it was given back) */
      if (n < 8 && Date.now() - (x.ask || 0) < 90000) setTimeout(function () { find(d, i, n + 1); }, FIND); else lost();
    }, function () { delete RUN[k]; if (n < 8) setTimeout(function () { find(d, i, n + 1); }, FIND * 2); else lost(); });
  }
  var FIND = 5000;
  function resume(d) { d.scenes.forEach(function (x, i) { if (x.vid !== 'busy') return; if (x.op) poll(d, i); else if (x.rid) find(d, i, 0); else { x.vid = 'none'; save(d); } }); }
  function startClips(d) {
    var todo = []; if (picsLeft(d) || anyPicBusy(d)) return;
    d.scenes.forEach(function (x, i) { if (x.vid === 'none' || x.vid === 'fail') todo.push(i); });
    if (todo.length && CR && !CR.owner && CR.credits < todo.length * C.price(CR).video) return needCredits();
    /* from here the words and the look are fixed: the questions behind this page close, Back leads out */
    d.at = 'clips'; save(d); closeSteps(['why', 'thing', 'you', 'script', 'how', 'film']); makeClip.said = 0; paintMake(d);
    /* one after the other; when one cannot start (no credits, a word the app does not allow) the rest wait for the next tap */
    todo.reduce(function (p, i) { return p.then(function () { if (!makeClip.said) return makeClip(d, i); }); }, Promise.resolve()).then(function () { save(d); paintMake(d); loadCR(); });
  }

  /* ---------- 7  the video ---------- */
  var JOIN = '', EDIT = null;   /* EDIT: {id, p}: the pauses are being cut and the captions set */
  var CAPY = 0.62, CAPS = 23;   /* where the captions sit (the lower middle, above the apps' own lines) and how big, in the Studio's text look */
  function cutKey(d, cap) { return 'cut:' + d.id + ':' + (cap ? 1 : 0); }
  function canEdit() { var sp = W.StudioSpoken, ed = W.StudioSpokenEdit; return !!(sp && sp._bake && sp._islands && sp._text && ed && ed.pauses && (W.AudioContext || W.webkitAudioContext)); }
  function soundOf(blob) {
    return blob.arrayBuffer().then(function (ab) { return new Promise(function (ok) { var AC = W.AudioContext || W.webkitAudioContext, ac = new AC(), end = function (b) { try { ac.close(); } catch (e) { } ok(b || null); };
      var p = ac.decodeAudioData(ab, function (b) { end(b); }, function () { end(null); }); if (p && p.catch) p.catch(function () { }); }); }).catch(function () { return null; });
  }
  /* the joined video with its pauses cut (studio/spoken-edit.js: the same rule as Talking's auto-edit) and, when `cap`, the words of
     each scene as captions in the Studio's own text look (studio/spoken.js), shown while they are spoken. The sound is not changed. */
  function makeCut(d, cap, onP) {
    if (!canEdit()) return Promise.reject(new Error('edit'));
    var SP = W.StudioSpoken;
    return Promise.all([get('final:' + d.id)].concat(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { if (!b) throw new Error('gone'); return b.arrayBuffer(); }); }))).then(function (l) {
      var blob = l[0], at = 0; if (!blob) throw new Error('gone');
      var sc = d.scenes.map(function (x, i) { var len = W.Mp4Join.info(l[i + 1]).picture.seconds, o = {say: x.say, a: at, b: at + len}; at += len; return o; });
      return soundOf(blob).then(function (buf) {
        var pieces = buf ? SP._islands(buf).list : [], cuts = W.StudioSpokenEdit.pauses(pieces, at, []).map(function (p) { return p.cut; }), keep = C.keepOf(cuts, at), plan = cap ? C.capPlan(sc, pieces) : [];
        var u = URL.createObjectURL(blob), look = {x: 0.5, y: CAPY, s: CAPS}, done = function () { URL.revokeObjectURL(u); };
        return SP._bake({blob: blob, url: u, ms: Math.round(at * 1000), mir: false, fit: false, text: '', bits: 8e6,
          pos: {x: 0.5, y: CAPY, s: CAPS, draw: function (x, s0, w, h, sec) { var c = C.capAt(plan, +sec || 0); if (c) SP._text(x, c, w, h, look); }}}, keep, onP, false)
          .then(function (out) { done(); if (!out || !out.size) throw new Error('edit'); return put(cutKey(d, cap), out); }, function (e) { done(); throw e; });
      });
    });
  }
  function editing(d, cap, paint) {
    EDIT = {id: d.id, p: 0}; paint();
    return makeCut(d, cap, function (p) { if (EDIT && EDIT.id === d.id && p !== EDIT.p) { EDIT.p = p; paint(); } }).then(function () { EDIT = null; return true; }, function () { EDIT = null; return false; });
  }
  /* the scenes' videos joined into one file with its sound (studio/mp4-join-core.js), then cut. Where joining is not possible they stay apart. */
  function finish(d) {
    if (JOIN || EDIT) return; JOIN = d.id; paintMake(d);
    Promise.all(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { if (!b) throw new Error('gone'); return b.arrayBuffer(); }); })).then(function (bufs) {
      var out = null; try { out = W.Mp4Join.join(bufs); } catch (e) { out = null; }
      d.edit = ''; del('cut:' + d.id + ':');
      if (!out) { d.joined = 'no'; return; }
      return put('final:' + d.id, new Blob([out], {type: 'video/mp4'})).then(function () { d.joined = 'yes'; JOIN = '';
        return editing(d, d.cap !== false, function () { paintMake(d); }).then(function (ok) { d.edit = ok ? 'yes' : 'no'; }); });
    }).then(function () { JOIN = ''; d.at = 'done'; save(d); paintMake(d); paintList(); pageDone(d); },
      function () { JOIN = ''; verify(d).then(function () { S.toast(t('gone')); paintMake(d); }); });
  }
  function doneHTML(d) {
    var can = !!(navigator.canShare && W.File);
    var busy = EDIT && EDIT.id === d.id, on = d.cap !== false;
    return q(t('q7')) + '<div class="rx-player"><video class="rx-video" playsinline controls preload="auto"' + (d.joined === 'yes' ? ' data-file="' + finalKey(d) + '"' : ' data-seq="0"') + '></video></div>' +
      (d.joined === 'no' ? '<p class="rx-fine">' + esc(t('apart')) + '</p>' : '') +
      /* the cut: its one switch (captions), and in words what was done or why not */
      (d.joined === 'yes' && d.edit === 'yes' ? '<button type="button" class="ld-row st-row rx-switch" data-rx="cap" role="switch" aria-checked="' + on + '" aria-label="' + esc(t(on ? 'capOnA' : 'capOffA')) + '"' + (busy ? ' disabled' : '') + '>' +
        '<span class="ld-row-tx"><b>' + esc(t('capT')) + '</b><small>' + esc(busy ? t('capBusy', {p: EDIT.p}) : t('editYes')) + '</small></span><span class="rx-onoff">' + (busy ? SPIN : esc(t(on ? 'on' : 'off'))) + '</span></button>'
        : d.joined === 'yes' && d.edit === 'no' ? '<p class="rx-fine">' + esc(t('editNo')) + '</p>' : '') +
      '<button type="button" class="ld-btn ld-btn--glass ld-btn--block rx-filmtoo" data-rx="filmToo">' + esc(t('filmToo')) + '</button>' +
      (W.StudioVM && W.StudioVM.add && d.joined === 'yes' ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block rx-tostudio" data-rx="toStudio">' + esc(t('toStudio')) + '</button><p class="rx-fine" id="rxStudioMsg" role="status"></p>' : '') +
      foot('<div class="rx-two"><button type="button" class="ld-btn ld-btn--primary" data-rx="save">' + esc(t('save')) + '</button>' + (can ? '<button type="button" class="ld-btn ld-btn--glass" data-rx="share">' + esc(t('share')) + '</button>' : '') + '</div>' +
        '<p class="rx-fine rx-tick">' + esc(t('aiTick')) + '</p><button type="button" class="st-quiet" data-rx="fresh">' + esc(t('fresh')) + '</button>');
  }
  /* which file is the finished video: the cut (with or without captions) when there is one, else the scenes as they were joined */
  function finalKey(d) { return d.edit === 'yes' ? cutKey(d, d.cap !== false) : 'final:' + d.id; }
  /* the captions switch: the other version is made once, then both are there */
  function setCap(d) {
    if (EDIT || d.edit !== 'yes') return; var want = d.cap === false;
    var show = function () { d.cap = want; save(d); pageDone(d); };
    get(cutKey(d, want)).then(function (b) { if (b) return show();
      editing(d, want, function () { paintDone(d); }).then(function (ok) { if (ok) return show(); paintDone(d); S.toast(t('fail')); }); });
  }
  function paintDone(d) { var b = body('done', d), sw = b && b.querySelector('.rx-switch'); if (!sw) return; var tmp = D.createElement('div'); tmp.innerHTML = doneHTML(d); var nw = tmp.querySelector('.rx-switch'); if (nw) sw.replaceWith(nw); }
  function pageDone(d) {
    page('done', d, doneHTML(d), {after: function (b) {
      var v = b.querySelector('video'); if (!v) return;
      if (d.joined === 'yes') { fill(v, finalKey(d)); }
      else {   /* the scenes one after the other */
        var at = 0, load = function (play) { url('clip:' + d.id + ':' + at).then(function (u) { if (!u || !v.isConnected) return; v.src = u; if (play) { var p = v.play(); if (p && p.catch) p.catch(function () { }); } }); };
        v.addEventListener('ended', function () { at = (at + 1) % d.scenes.length; load(at > 0); }); load(false);
      }
      v.addEventListener('loadeddata', function once() { v.removeEventListener('loadeddata', once); var p = v.play(); if (p && p.catch) p.catch(function () { }); });
    }, onClose: function () { }});
  }
  function nameOf(d) { var th = thingOf(d); return th ? th.name : d.topic || ''; }
  function files(d) {
    if (d.joined === 'yes') return get(finalKey(d)).then(function (b) { return b || get('final:' + d.id); }).then(function (b) {
      var webm = b && /webm/.test(b.type); return b ? [new File([b], webm ? C.fileName(nameOf(d)).replace(/\.mp4$/, '.webm') : C.fileName(nameOf(d)), {type: webm ? 'video/webm' : 'video/mp4'})] : []; });
    return Promise.all(d.scenes.map(function (x, i) { return get('clip:' + d.id + ':' + i).then(function (b) { return b ? new File([b], C.fileName(nameOf(d), i), {type: 'video/mp4'}) : null; }); })).then(function (l) { return l.filter(Boolean); });
  }
  function saveVideo(d) {
    files(d).then(function (l) { if (!l.length) return S.toast(t('gone'));
      l.forEach(function (f, i) { setTimeout(function () { var a = D.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }, i * 400); }); });
  }
  function shareVideo(d) {
    files(d).then(function (l) { if (!l.length) return S.toast(t('gone'));
      if (navigator.canShare && navigator.canShare({files: l})) return navigator.share({files: l}).catch(function () { });
      saveVideo(d); });
  }

  /* ---------- Your remixes ---------- */
  function listHTML() {
    var l = drafts();
    if (!l.length) return q(t('listT')) + '<p class="rx-fine rx-none">' + esc(t('listNone')) + '</p>';
    return q(t('listT')) + '<div class="ld-list rx-list">' + l.map(function (d) {
      var th = thingOf(d), from = d.kind === 'free' ? t('kindF') : d.src.creator ? t('from', {who: d.src.creator}) : t('fromLink'), has = d.scenes[0] && d.scenes[0].pic === 'ok';
      return '<div class="rx-item"><button type="button" class="ld-row st-row" data-rx="open" data-id="' + d.id + '"><span class="rx-th' + (d.at === 'done' ? ' is-done' : '') + '"' + (has ? ' data-file="pic:' + d.id + ':0"' : '') + '>' + (has ? '' : IC.play) + '</span>' +
        '<span class="ld-row-tx"><b>' + esc(th ? th.name : d.topic || from) + '</b><small>' + esc(C.draftLine(d, L)) + (th || d.topic ? ' · ' + esc(from) : '') + '</small></span>' + IC.chev + '</button>' +
        /* the same words filmed by the person: its own line in the same list */
        (d.film ? '<button type="button" class="ld-row st-row rx-filmrow" data-rx="openFilm" data-id="' + d.id + '"><span class="rx-th">' + IC.cam + '</span><span class="ld-row-tx"><b>' + esc(t('filmT')) + '</b><small>' + esc(t('lFilm', {k: filmedN(d), n: d.scenes.length})) + '</small></span>' + IC.chev + '</button>' : '') +
        '<button type="button" class="st-quiet rx-del' + (SURE === 'drop:' + d.id ? ' is-sure' : '') + '" data-rx="drop" data-id="' + d.id + '" aria-label="' + esc(t('delA')) + '">' + esc(SURE === 'drop:' + d.id ? t('delQ') : t('del')) + '</button></div>'; }).join('') + '</div>';
  }
  function paintList() { paintStart(); var b = body('list'); if (!b) return; b.innerHTML = listHTML(); fillAll(b); }
  function pageList() {
    SURE = ''; page('list', null, listHTML(), {after: fillAll});
    /* takes filmed with the Studio's camera are read from the phone a moment later: then their line is right */
    if (drafts().some(function (d) { return d.film; })) { try { if (W.StudioSpoken && W.StudioSpoken.load) W.StudioSpoken.load(acc()); } catch (e) { } setTimeout(paintList, 700); }
  }
  /* a remix opens where it stopped, with the questions before it behind it, so Back is always the question before */
  function openDraft(d) {
    verify(d).then(function (lost) {
      if (lost) S.toast(t('gone'));
      var at = d.at, i = function (k) { return C.STEPS.indexOf(k); };
      if (i(at) >= i('clips')) { closeSteps(['why', 'thing', 'you', 'script', 'how', 'film']); pageMake(d); if (at === 'done') pageDone(d); return; }
      if (d.kind === 'free') { pageScript(d); if (at !== 'script') pageMake(d); else if (d.film) { pageHow(d); pageFilm(d); } return; }   /* a video from a photo starts at its words */
      if (i(at) > i('thing') && !subj(d)) at = 'thing';
      pageWhy(d); if (at === 'why') return;
      pageThing(d); if (at === 'thing') return;
      pageYou(d); if (at === 'you') return;
      pageScript(d); if (at === 'script') { if (d.film) { pageHow(d); pageFilm(d); } return; }
      pageMake(d);
    });
  }

  /* ---------- Prepare my 3 strongest: the reading and the script for three saved videos, no picture, no video, no credit ---------- */
  function runAuto() {
    if (AUTO || BUSY) return; var th = things()[0]; if (!th) return pageThing(null, true);
    var st = C.strongest(sw(), 3), all = sw(), made = 0, stop = null; if (!st.length) return;
    AUTO = {k: 1, n: st.length}; AUTOMSG = ''; paintHome(); var my = ++TOKEN;
    st.reduce(function (p, x, k) { return p.then(function () {
      if (my !== TOKEN) return; AUTO.k = k + 1; paintHome();
      var card = all.filter(function (c) { return c && String(c.id) === x.id; })[0];
      return readSource({id: x.id, link: x.link, creator: x.creator, views: x.views}, card, function () { }).then(function (d) {
        d.thing = th.id; d.auto = true; drafts().unshift(d); save(d);
        return writeScript(d).then(function () { made++; }, function (e) { d.at = 'you'; save(d); made++; if (String(e && e.message) === 'limit') throw e; });
      }).catch(function (e) { if (/^(limit|members_only|sign_in)$/.test(String(e && e.message))) throw e; });
    }); }, Promise.resolve()).catch(function (e) { stop = e; }).then(function () {
      if (my !== TOKEN) { AUTO = null; return; }
      AUTO = null; AUTOMSG = made ? t('autoDone', {n: made}) : String(stop && stop.message) === 'limit' ? t('limit') : t('autoNone'); paintHome(); paintList();
      if (!made && stop && /^(members_only|sign_in)$/.test(String(stop.message))) say(stop);
    });
  }

  /* ---------------- taps and typing ---------------- */
  function cur(el) { var pg = el.closest('.rx-page'); return pg && pg.__rx ? byId(pg.__rx) : null; }
  /* a second tap within a few seconds does what the first one asked about */
  function twice(key, repaint) { if (SURE === key) { SURE = ''; return true; } SURE = key; repaint(); setTimeout(function () { if (SURE === key) { SURE = ''; repaint(); } }, 4000); return false; }
  function pickPhoto(max) { var a = AM(); if (!a.pick || !a.b64) return Promise.resolve(''); return a.pick().then(function (f) { return f ? a.b64(f, max) : ''; }).catch(function () { S.toast(t('fail')); return ''; }); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rx]'); if (!b || !b.closest('.rx-page')) return;
    var k = b.getAttribute('data-rx'), d = cur(b), i = +b.getAttribute('data-i'), id = b.getAttribute('data-id') || '';
    if (k === 'read') return readLink();
    if (k === 'src') return readSaved(id);
    if (k === 'list') return pageList();
    if (k === 'pick') return pagePick();
    if (k === 'free') return pageFree();
    if (k === 'freeThing') { if (FREE) { FREE.thing = id; paintFree(); } return; }
    if (k === 'freeAdd') return pageThing(null, 'free');
    if (k === 'freeN') { if (FREE) { FREE.n = i; paintFree(); } return; }
    if (k === 'freeWrite') return freeGo(false);
    if (k === 'freeMine') return freeGo(true);
    if (k === 'mic') return mic(b.getAttribute('data-for'), b);
    if (k === 'face' && !d) return pickPhoto(900).then(function (p) { if (!p) return; var f = faces(); f.push(p); AM().setFaces(f); paintFree(); });
    if (k === 'auto') return runAuto();
    if (k === 'open') { var o = byId(id); return o && openDraft(o); }
    if (k === 'openFilm') { var of = byId(id); return of && pageFilm(of); }
    if (k === 'drop') { var x = byId(id); if (!x || !twice('drop:' + id, paintList)) return; ['why', 'thing', 'you', 'script', 'make', 'done'].forEach(function (s) { var el = P.get('rx-' + s); if (el && el.__rx === id) P.close('rx-' + s); }); dropDraft(x); paintList(); return paintHome(); }
    if (k === 'photo') return pickPhoto(1024).then(function (p) { if (!p || !FORM) return; FORM.photo = p; paintThing(d); });
    if (k === 'thing') return useThing(d, id);
    if (k === 'thingDel') { if (!twice('thing:' + id, function () { paintThing(d); })) return; TH = things().filter(function (x2) { return x2.id !== id; }); thingsSave(); del('thing:' + id); return paintThing(d); }
    if (k === 'thingNext') return thingNext(d);
    if (!d) return;
    if (k === 'remake') { if (d.at === 'why') { d.at = 'thing'; save(d); } return pageThing(d); }
    if (k === 'face') return pickPhoto(900).then(function (p) { if (!p) return; var f = faces(); f.push(p); AM().setFaces(f); paintYou(d); lookAtFaces(d); });
    if (k === 'faceDel') { if (!twice('face:' + i, function () { paintYou(d); })) return; var f = faces(); f.splice(i, 1); AM().setFaces(f); return paintYou(d); }
    if (k === 'write') return youNext(d);
    if (k === 'look') return setLook(d, b.getAttribute('data-k'));
    if (k === 'len') return setLen(d, i);
    if (k === 'hook') return newHook(d);
    if (k === 'cap') return setCap(d);
    if (k === 'sceneDel') { if (d.scenes.length <= C.minScenes(d) || !twice('scene:' + i, function () { paintScript(d); })) return; var keep = d.scenes.slice(); keep.splice(i, 1); resetScenes(d); d.scenes = keep.map(C.sceneNew); save(d); return paintScript(d); }
    if (k === 'rewrite') { if (WRITING) return; WRITING = d.id; scriptFoot(d); return writeScript(d).then(function () { WRITING = ''; paintScript(d); }, function (er) { WRITING = ''; scriptFoot(d); say(er); }); }
    if (k === 'how') return wordsOK(d) && pageHow(d);
    if (k === 'film') return wordsOK(d) && pageFilm(d);
    if (k === 'filmToo') return pageFilm(d);
    if (k === 'filmGo') return filmGo(d, i);
    if (k === 'filmEdit') return filmEdit(d);
    if (k === 'cont') return pageNext(d, i);
    if (k === 'nextGo') return nextGo(d);
    if (k === 'toStudio') return files(d).then(function (l) { if (!l.length) return S.toast(t('gone')); W.StudioVM.add(l); var m = D.getElementById('rxStudioMsg'); if (m) m.textContent = t('inStudio'); });
    if (k === 'frames') return toFrames(d);
    if (k === 'frames2') { if (CR && !CR.owner && CR.credits < picsLeft(d) * C.price(CR).picture) return needCredits(); return startPics(d); }
    if (k === 'picAgain') { if (d.scenes[i] && d.scenes[i].pic === 'ok' && CR && !CR.owner && CR.credits < C.price(CR).picture) return needCredits(); makePic.said = 0; return makePic(d, i).then(loadCR); }
    if (k === 'videos') return startClips(d);
    if (k === 'vidAgain') { if (CR && !CR.owner && CR.credits < C.price(CR).video) return needCredits(); makeClip.said = 0; return makeClip(d, i).then(loadCR); }
    if (k === 'watch') return d.at === 'done' && (d.joined === 'no' || (d.joined === 'yes' && d.edit)) ? pageDone(d) : finish(d);
    if (k === 'save') return saveVideo(d);
    if (k === 'share') return shareVideo(d);
    if (k === 'fresh') { closeSteps(['done', 'make', 'next', 'film', 'how', 'script', 'free', 'you', 'thing', 'why', 'list', 'pick']); if (P.get('rx')) paintStart(); else open(); return; }
  });
  D.addEventListener('input', function (e) {
    var el = e.target; if (!el || !el.closest || !el.closest('.rx-page')) return;
    if (el.id === 'rxName' && FORM) { FORM.name = el.value; return; }
    if (el.id === 'rxGives' && FORM) { FORM.gives = el.value; return; }
    if (el.id === 'rxNSay' || el.id === 'rxNAct') { var ne = D.getElementById('rxNextErr'); if (ne) ne.textContent = ''; return; }
    if (el.id === 'rxIdea' && FREE) { FREE.idea = el.value; var fe = D.getElementById('rxFreeErr'); if (fe && WRITING !== 'free') fe.textContent = ''; return; }
    if (el.id === 'rxTopic') { var te = D.getElementById('rxThingErr'); if (te) te.textContent = ''; return; }
    if (el.hasAttribute('data-say')) { var d = cur(el); if (d) sayInput(d, el); }
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'rxLink') { e.preventDefault(); readLink(); } });

  W.StudioRemix = {open: open, from: from, list: pageList, count: function () { return drafts().length; }, title: function () { return t('rowT'); }, sub: function () { return t('rowS'); },
    _poll: function (ms) { POLL = ms; }, _find: function (ms) { FIND = ms; }, _noStore: function () { return noStore; }};
})(window, document);
