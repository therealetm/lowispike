/* LOWiSPIKE Studio · Video machine, phase 1: text tweeters (24 Nov 2026, Emmanuel: "I want my own editing app inside of this, but like
   almost automated ... upload that 60-second video and it will automatically be cut into different length ... 5 seconds ... 8 ... 13
   ... 21 ... I should be able to see all the chopped up versions, just like a TikTok profile ... the text on screen was already on
   there ... so the text doesn't cover the profile picture or the like button ... click on the video and move it with my finger ...
   these magnets ... clicks into the center ... a text on screen bio, I can just talk in there, just ramble ... the AI is able to take
   that text as their memory ... one is in I form, one is in U form ... one is teaching, one is relatable ... funny ... save all the
   clips into my gallery ... my daily task simply becomes clicking a button ... like GTA ... the CDs ... swipe through them").
   - Your style: the creator's own words (typed or spoken), kept per Studio account (StudioAcc.style), the AI's memory.
   - B-rolls: videos from the phone, kept ON THIS PHONE only (IndexedDB 'lowi-studio' / 'broll'), on a swipe shelf like CDs.
   - Cut & write: the picked B-roll is cut into 8 / 13 / 5 / 21 s pieces (plan()), each with its own style (I, you, general,
     teaching, relatable, funny); studio-ai "captions" writes one text per piece from the style + the picked playlist's videos.
   - Clips: a TikTok-profile grid. A clip opens the editor: the piece loops with its text; drag the text (it snaps to the centre
     lines and stays inside the safe zone that TikTok's buttons, name and caption never cover); edit the words, size and look.
   - Save: the piece is drawn with its text into a 1080x1920 video on the phone (canvas + MediaRecorder, sound kept where the
     browser allows), then "Save to phone" opens the share sheet (iPhone: Save Video). Nothing is uploaded.
   Phase 2 (spoken tweeters: camera, teleprompter) and phase 3 (3 for today per playlist) follow.
   24 Nov 2026, evening (Emmanuel: "switch from inspo to storage ... my B-rolls at the top ... swipe to see all the B-rolls, and then
   below that, I see the cut version. So it doesn't have to always cut my B-rolls again and again ... click on the button, they're all
   filled ... save ... going and posting"): every B-roll is cut ONCE, when it is added, and keeps its parts (st.cuts, per B-roll, texts
   and positions included). Studio > Profile has Inspo | B-rolls: the B-roll shelf on top, the chosen one's parts below, ✨ Fill texts
   (new texts every tap) and Save all. Made videos are not kept in the app (they go to the phone's gallery); only B-rolls use space. */
/* 10 Dec 2026 (owner message 13: "one interface ... the generating replaces the texts"): this file is the B-roll ENGINE only: the phone's
   store of B-rolls, cutting (5 / 7 / 10 / 15 s, new B-rolls at 7 s), the 1080x1920 renderer, the make queue and the share sheet.
   studio/home.js draws the one Studio screen and the Part page from window.StudioVM; studio/live.js writes the texts. Gone from here:
   the home / clips / part / editor views, For You, the AI chat, Texts and style, the Library, Built from, the old text writer.
   A re-cut starts with EMPTY parts (no text carried over); Save no longer feeds the AI's taste (likes do). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioVM) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0;
  var T = {
    btn: ['🎬 Video machine', '🎬 Videomaschine', '🎬 Máquina de vídeos'],
    noCam: ['The camera is not available here.', 'Die Kamera ist hier nicht verfügbar.', 'La cámara no está disponible aquí.'],
    noRec: ['This browser cannot make videos. Open Studio in Safari or Chrome.', 'Dieser Browser kann keine Videos machen. Öffne Studio in Safari oder Chrome.', 'Este navegador no puede hacer vídeos. Abre Studio en Safari o Chrome.'],
    vfMaking: ['Making…', 'Wird gemacht…', 'Creando…'],
    vidDl: ['Video downloaded', 'Video heruntergeladen', 'Vídeo descargado'],
    vidFail: ['Could not save this video. Try again.', 'Dieses Video konnte nicht gespeichert werden. Versuch es noch einmal.', 'No se pudo guardar el vídeo. Inténtalo otra vez.'],
    vidReady: ['Video ready: tap ↓ Save again', 'Video fertig: tipp nochmal auf ↓ Speichern', 'Vídeo listo: toca ↓ Guardar otra vez'],
    vidShared: ['Video shared', 'Video geteilt', 'Vídeo compartido']
  };
  var t = function (k, p) { var s = T[k][I]; return p != null ? s.replace('{p}', p) : s; };
  var STYLES = ['I', 'you', 'general', 'teaching', 'relatable', 'funny'];
  /* ---------- pure: cut plan (Fibonacci lengths the feed likes) ---------- */
  var LENS = [8, 13, 5, 21];
  /* 10 Dec 2026 (Emmanuel: "what if I want to actually post the long B-roll video, like the 60 seconds of it, and just slap on a text on
     screen ... What if I want to variate the seconds of the videos that have been cut ... I have no control over that"): asked for, a
     B-roll stays whole (one video, up to WHOLE s) or is cut into the seconds you name (one length, or several in turn; a rest of at
     least half a part, 3 s or more, is kept as a last shorter part). With nothing asked it is cut as before. */
  var WHOLE = 120;
  function plan(dur, opt) {
    var out = [], at = 0, k = 0, guard = 0; dur = Math.max(0, +dur || 0);
    var piece = function (from, len) { return {start: Math.round(from * 100) / 100, end: Math.round((from + len) * 100) / 100, sec: Math.max(1, Math.round(len)), style: STYLES[out.length % STYLES.length]}; };
    if (opt && opt.whole) { if (dur >= 2) { out.push(piece(0, Math.min(dur, WHOLE))); out[0].style = 'general'; } return out; }
    if (opt && opt.lens && opt.lens.length) {
      var ls = opt.lens.map(function (x) { return Math.max(3, Math.min(60, Math.round(+x) || 0)); });
      while (guard++ < 60) { var want = ls[k % ls.length], rest = dur - at; if (rest < want) { if (out.length && rest >= Math.max(3, want / 2)) out.push(piece(at, rest)); break; } out.push(piece(at, want)); at += want; k++; }
      if (!out.length && dur >= 2) { out.push(piece(0, dur)); out[0].style = 'general'; }
      return out;
    }
    while (dur - at >= 5 && guard++ < 40) {
      var left = dur - at, len = 0;
      for (var j = 0; j < LENS.length; j++) { var c = LENS[(k + j) % LENS.length]; if (c <= left) { len = c; k = (k + j + 1) % LENS.length; break; } }
      if (!len) break;
      out.push({start: Math.round(at * 100) / 100, end: Math.round((at + len) * 100) / 100, sec: len, style: STYLES[out.length % STYLES.length]});
      at += len;
    }
    if (!out.length && dur >= 2) out.push({start: 0, end: dur, sec: Math.round(dur), style: 'general'});
    return out;
  }
  /* the safe zone, as shares of the 9:16 frame (TikTok / Reels: top tabs, right buttons, bottom name + caption) */
  var SAFE = {l: 0.08, r: 0.84, t: 0.14, b: 0.68};
  function snap(v, to, d) { return Math.abs(v - to) < d ? to : v; }
  /* 9 Dec 2026 (Emmanuel: "the magic number is probably 5 seconds ... they can pick 6 seconds or 7 ... 8 seconds or 10"): a new B-roll is cut
     into parts of 5 s; the row under the B-rolls cuts it into another length. */
  var LEN_DEF = 7, LEN_OPTS = [5, 7, 10, 15];   /* 10 Dec 2026: 7 s leaves room for a setup and a punchline */
  function wordsN(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  /* the server sizes a text by seconds (about 2.5 words a second minus one second): the seconds that give a text of n words */
  function secForWords(n) { return Math.max(3, Math.min(60, Math.round((+n || 0) / 2.5) + 1)); }
  /* n items of a list, starting at start and going round (so every tap takes the next ones) */
  function rotate(list, start, n) { var out = [], l = (list || []).length; if (!l) return out; start = ((+start || 0) % l + l) % l; for (var i = 0; i < n; i++) out.push(list[(start + i) % l]); return out; }
  /* Record: the hook stays on screen, the rest becomes notes as short bullet points to talk freely from */
  function hookNotes(text) {
    var s = String(text || '').replace(/\r/g, '').trim(); if (!s) return {hook: '', notes: ''};
    var lines = s.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean), hook = '', rest = [];
    var sent = function (l) { l = l.replace(/(\d)\.(\d)/g, '$1\u2024$2'); return (l.match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || [l]).map(function (x) { return x.trim().replace(/\u2024/g, '.'); }).filter(Boolean); };   /* 2.5 hours stays one sentence */
    if (lines.length > 1) { hook = lines[0]; lines.slice(1).forEach(function (l) { rest = rest.concat(sent(l)); }); }
    else { var ss = sent(lines[0]); if (ss.length > 1) { hook = ss[0]; rest = ss.slice(1); } else hook = lines[0]; }
    return {hook: hook, notes: rest.map(function (x) { return '• ' + x.replace(/[.…]+$/, ''); }).join('\n')};
  }
  var core = {plan: plan, SAFE: SAFE, snap: snap, LENS: LENS, STYLES: STYLES, WHOLE: WHOLE, LEN_DEF: LEN_DEF, LEN_OPTS: LEN_OPTS, wordsN: wordsN, secForWords: secForWords, rotate: rotate, hookNotes: hookNotes};
  W.StudioVMCore = core;

  /* ---------- the phone's own store for B-rolls ---------- */
  /* 10 Dec 2026 (phase 6, the Studio crash on iPhone): one connection for the whole visit, not a new one per read */
  var dbP = null;
  function db() { return dbP || (dbP = new Promise(function (res, rej) { var r = W.indexedDB.open('lowi-studio', 2); r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('broll')) d.createObjectStore('broll', {keyPath: 'id'}); if (!d.objectStoreNames.contains('made')) d.createObjectStore('made', {keyPath: 'id'}); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { dbP = null; rej(r.error); }; })); }
  function tx(mode, fn, store) { return db().then(function (d) { return new Promise(function (res, rej) { var x = d.transaction(store || 'broll', mode), st = x.objectStore(store || 'broll'), out = fn(st); x.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; x.onerror = function () { rej(x.error); }; }); }); }
  /* 10 Dec 2026 (phase 6, owner: the Studio crashes when opening on iPhone): the shelf is read WITHOUT the videos. getAll() handed every
     B-roll's whole video (and every made video) to the page at once; now a cursor keeps only name, length and cover, and a B-roll's video
     is read from the phone when something really plays or makes it (need()). */
  var bMeta = function () { return tx('readonly', function (s) { var out = [], rq = s.openCursor(); rq.onsuccess = function () { var cu = rq.result; if (!cu) return; var v = cu.value || {}, o = {}; for (var k in v) if (k !== 'blob') o[k] = v[k]; out.push(o); cu.continue(); }; return {result: out}; }); };
  var bGet = function (id) { return tx('readonly', function (s) { return s.get(id); }).then(function (o) { return o && o.blob || null; }); };
  /* a record read without its video is never written back without it (that would wipe the video) */
  var bPut = function (o) { if (o && !o.blob) return Promise.resolve(); return tx('readwrite', function (s) { s.put(o); }); };
  function need(r) { if (!r || r.blob || r.blob === false) return Promise.resolve(r); return r._need || (r._need = bGet(r.id).then(function (b) { r.blob = b || false; return r; }, function () { r._need = null; return r; })); }
  var bDel = function (id) { return tx('readwrite', function (s) { s.delete(id); }).then(function () { return mDelRoll(id); }); };
  /* 24 Nov 2026, night (Emmanuel: "why is it that a done video, I have to always click on make video? This is already done"): a finished
     video is kept on the phone (one per part, replaced when the part changes), so after closing the app it is still one tap to save */
  /* 10 Dec 2026 (phase 6): the made videos of ONE B-roll (its ids are "<roll>:<i>"), read when that B-roll is shown, never all at once */
  var mOf = function (rollId) { return tx('readonly', function (s) { return s.getAll(W.IDBKeyRange.bound(rollId + ':', rollId + ':\uffff')); }, 'made'); };
  var mPut = function (rollId, i, m) { return tx('readwrite', function (s) { s.put({id: rollId + ':' + i, roll: rollId, i: i, k: m.k, b: m.b, ts: Date.now()}); }, 'made').catch(function () { }); };
  var mDelRoll = function (rollId) { return tx('readwrite', function (s) { var rq = s.openCursor(); rq.onsuccess = function () { var cu = rq.result; if (!cu) return; if (cu.value.roll === rollId) cu.delete(); cu.continue(); }; }, 'made').catch(function () { }); };
  var madeLoaded = {};
  function loadMade(rollId) { if (!rollId || madeLoaded[rollId]) return Promise.resolve(); madeLoaded[rollId] = true; return mOf(rollId).then(function (l) { (l || []).forEach(function (o) { var m = MADE[o.roll] = MADE[o.roll] || {}; if (!m[o.i]) m[o.i] = {b: o.b, k: o.k}; }); }, function () { }); }

  /* ---------- state ---------- */
  var SKEY = 'lowi.vm.v1', st = {sel: '', pl: '', lang: S.L, sess: null, cuts: {}}, rolls = [], urls = {}, made = {}, LIS = [];
  try { var o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && typeof o === 'object') st = Object.assign(st, o); } catch (e) { }
  if (!st.cuts || typeof st.cuts !== 'object') st.cuts = {};
  /* 24 Nov 2026, evening (Emmanuel: "once I've saved something, that should be in a different folder ... repurpose them on different
     platforms ... tell which one has already been used"): every saved video is remembered as a recipe (B-roll, part, text, place, size),
     never as a file, so the Used folder costs no space and any used video can be made and saved again */
  if (!Array.isArray(st.used)) st.used = [];
  /* 25 Nov 2026 (Emmanuel: "it also saves my size and my positioning preference, so I don't have to redo them all the time") */
  if (!st.pref || typeof st.pref !== 'object') st.pref = {size: 24, x: 0.5, y: 0.42, look: 'plain'};
  /* 29 Nov 2026 (Emmanuel: "a title on screen section where I can write a title ... save it ... click on activate ... every time it
     generates me a text on screen, it will also generate me that title text ... at the top ... in black writing"): one saved line, on or
     off, drawn small at the top of every part (previews, editor, For You and the saved video) */
  if (!st.title || typeof st.title !== 'object') st.title = {text: '', on: false, col: '#000000'};
  if (LEN_OPTS.indexOf(+st.len) < 0) st.len = LEN_DEF;
  function titleOn() { return !!(st.title && st.title.on && String(st.title.text || '').trim()); }
  function ckey(c) { var k = [c.start, c.end, c.text, c.x, c.y, c.size, c.look]; if (c.font || c.color || c.align) k.push(c.font || '', c.color || '', c.align || ''); if (titleOn()) k.push('T', String(st.title.text).trim(), st.title.col || ''); return JSON.stringify(k); }
  /* the made video of part i, only while it still matches the part as it is now (24 Nov 2026 bug: a changed size saved the old video) */
  function got(i) { var c = st.sess && st.sess.clips[i], m = made[i]; return c && m && m.k === ckey(c) ? m.b : null; }
  /* 25 Nov 2026 (Emmanuel: "if I save something, there can be a check mark that I've used it"): a part counts as saved while it shows
     a text you saved; moving or resizing it keeps the ✓ (only new words make it new) */
  function tkey(c) { return JSON.stringify([c.start, c.end, String(c.text || '').trim()]); }
  st.used.forEach(function (u) { if (u && u.c && !u.t) u.t = tkey(u.c); });
  function isUsed(c) { if (!c || !String(c.text || '').trim()) return false; var k = tkey(c), id = st.sess && st.sess.id; return st.used.some(function (u) { return u.roll === id && u.t === k; }); }
  function markUsed(idxs) { var now = Date.now(); idxs.forEach(function (i) { var c = st.sess.clips[i], k = ckey(c), tk = tkey(c); if (c && c.text && W.StudioAcc && StudioAcc.win) StudioAcc.win(c.text, 'clip');   /* Your texts > Saved only: never the AI's taste (10 Dec 2026) */ if (st.used.some(function (u) { return u.roll === st.sess.id && u.t === tk; })) { st.used.forEach(function (u) { if (u.roll === st.sess.id && u.t === tk) u.ts = now; }); return; } st.used.unshift({roll: st.sess.id, k: k, t: tk, ts: now, c: JSON.parse(JSON.stringify(c))}); }); st.used = st.used.slice(0, 300); keep(); refresh('saved'); }
  if (st.sess && st.sess.id && !st.cuts[st.sess.id]) st.cuts[st.sess.id] = st.sess.clips;   /* the one session of the first version becomes that B-roll's parts */
  if (st.sess && st.cuts[st.sess.id]) st.sess = {id: st.sess.id, clips: st.cuts[st.sess.id]};
  function keep() { try { localStorage.setItem(SKEY, JSON.stringify({sel: st.sel, pl: st.pl, lang: st.lang, sess: st.sess ? {id: st.sess.id} : null, cuts: st.cuts, used: st.used, pref: st.pref, title: st.title, len: st.len})); } catch (e) { } }
  var MADE = {};
  /* the parts of one B-roll: cut once, then kept */
  function useRoll(id) {
    var r = roll(id); if (!r) return false;
    if (!st.cuts[id] || !st.cuts[id].length) st.cuts[id] = plan(r.dur, {lens: [LEN_DEF]}).map(dress);   /* 10 Dec 2026: a new B-roll is cut at 7 s */
    st.sel = id; if (!st.sess || st.sess.id !== id || st.sess.clips !== st.cuts[id]) st.sess = {id: id, clips: st.cuts[id]}; made = MADE[id] = MADE[id] || {}; keep(); if (LOADED) loadMade(id).then(function () { refresh('make'); }); return true;
  }
  /* 10 Dec 2026: cut one B-roll again, whole or into other seconds (asked for in the chat). Its parts start empty in your size and place;
     videos already made from the old parts are dropped from the phone's store (they no longer match), saved ones stay in your gallery
     and in ✓ Used. */
  function dress(c) { return Object.assign(c, {text: '', x: st.pref.x, y: st.pref.y, size: st.pref.size, look: st.pref.look}, st.pref.font ? {font: st.pref.font} : {}, st.pref.color ? {color: st.pref.color} : {}, st.pref.align ? {align: st.pref.align} : {}); }
  function recut(id, opt) {
    var r = roll(id); if (!r) return null; var next = plan(r.dur, opt && (opt.whole || opt.lens) ? opt : undefined).map(dress); if (!next.length) return null;
    st.cuts[id] = next; JOBS = JOBS.filter(function (j) { return j.r !== id; }); Object.keys(WANT1).forEach(function (k) { if (k.indexOf(id + ':') === 0) delete WANT1[k]; });
    MADE[id] = {}; mDelRoll(id);
    if (st.sess && st.sess.id === id) { st.sess = {id: id, clips: next}; made = MADE[id]; FR = []; }
    keep(); return next;
  }
  /* 25 Nov 2026 (Emmanuel: "I'm trying to change the text manually ... it's buggy ... keep snapping back or snapping out"): the editor is
     never drawn again from the background (a video being made, a save): that rebuilt the text box under the finger and closed the
     keyboard. Only its button follows; the editor's own buttons still redraw it. */
  /* the length of one B-roll's parts (0 = mixed or whole), and cutting it into another one: the texts stay, part by part */
  function lenOf(id) { var cs = st.cuts[id] || []; if (!cs.length) return st.len; var s0 = cs[0].sec; if (cs.length === 1) return LEN_OPTS.indexOf(s0) >= 0 && roll(id) && roll(id).dur < s0 * 1.5 ? s0 : 0; return cs.slice(0, -1).every(function (c) { return c.sec === s0; }) ? s0 : 0; }
  function cutTo(id, n) {
    n = +n; if (LEN_OPTS.indexOf(n) < 0) return null; st.len = n; var old = (st.cuts[id] || []).map(function (c) { return c.text; });
    if (!roll(id)) { keep(); return null; }
    var nx = recut(id, {lens: [n]}); if (!nx) { keep(); return null; }
    old.forEach(function (x) { if (x) seen(x); });   /* 10 Dec 2026: no text is carried over; the old ones only help the next run avoid them */
    keep(); return nx;
  }
  var url = function (r) { if (!r || !r.blob) return ''; if (!urls[r.id]) urls[r.id] = URL.createObjectURL(r.blob); return urls[r.id]; };
  var roll = function (id) { return rolls.filter(function (r) { return r.id === id; })[0] || null; };

  /* ---------- B-rolls ---------- */
  function meta(file) {
    return new Promise(function (res) {
      var v = D.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
      var done = function (thumb) { res({dur: v.duration || 0, thumb: thumb || ''}); URL.revokeObjectURL(u); };
      v.onloadedmetadata = function () { v.currentTime = Math.min(1, (v.duration || 1) / 3); };
      v.onseeked = function () { try { var c = D.createElement('canvas'), k = 240 / Math.max(v.videoWidth, v.videoHeight); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', 0.7)); } catch (e) { done(''); } };
      v.onerror = function () { done(''); }; setTimeout(function () { done(''); }, 8000);
    });
  }
  /* 25 Nov 2026 (Emmanuel: "when I upload a B-roll, I don't see any loading ... it shouldn't just start generating"): a placeholder
     with a spinner shows on the shelf while each B-roll is read, stored and cut; no text is written until you tap the gold Write button */
  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []); if (!files.length) return;
    ADDING += files.length; refresh('add');
    files.reduce(function (p, f) { return p.then(function () { return meta(f).then(function (m) { var o = {id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: f.name, blob: f, dur: m.dur, thumb: m.thumb, ts: Date.now()}; rolls.unshift(o); st.sel = o.id; return bPut(o).then(function () { useRoll(o.id); }); }).then(function () { ADDING = Math.max(0, ADDING - 1); refresh('add'); }, function (e) { ADDING = Math.max(0, ADDING - 1); throw e; }); }); }, Promise.resolve())
      .then(function () { keep(); refresh('add'); }, function () { ADDING = 0; S.toast('✕'); refresh('add'); });
  }

  /* 30 Dec 2026: one finished video as ONE part with its text on it (a silent AI video that came without text, studio/handoff.js).
     -> its id; it lies in "My clips" like every other one */
  function whole(file, text) {
    return (LOADED ? Promise.resolve() : loadRolls()).then(function () { return meta(file); }).then(function (m) {
      if (!(m.dur >= 2)) throw new Error('video');
      var o = {id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name, blob: file, dur: m.dur, thumb: m.thumb, ts: Date.now()}; rolls.unshift(o); st.sel = o.id;
      return bPut(o).then(function () { useRoll(o.id); recut(o.id, {whole: true}); setText(o.id, 0, String(text || '').slice(0, 600)); refresh('add'); return o.id; });
    });
  }

  function acc() { return W.StudioAcc && StudioAcc.cur ? StudioAcc.cur() : null; }
  function accSave() { try { if (W.StudioAcc && StudioAcc.save) StudioAcc.save(); } catch (e) { } }
  function cover(ctx, v, w, h) { var vw = v.videoWidth || w, vh = v.videoHeight || h, k = Math.max(w / vw, h / vh), dw = vw * k, dh = vh * k; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh); }

  /* ---------- making the video on the phone ---------- */
  function wrap(ctx, text, max) {
    var out = []; String(text || '').split('\n').forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = ''; if (!words.length) { out.push(''); return; }
      words.forEach(function (w) { var test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > max && line) { out.push(line); line = w; } else line = test; }); out.push(line);
    }); return out;
  }
  /* the same font for the editor and the saved video (iPhone canvases know system-ui; -apple-system alone could fall back to another font) */
  /* lines are at most this wide, so a centred text already sits inside the safe zone (8% left, 16% right) and opening a finished
     part never nudges it (a nudge counted as an edit and made the video again) */
  var MAXW = 2 * Math.min(0.5 - SAFE.l, SAFE.r - 0.5) * 0.97;
  var FONT = 'system-ui, -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif';
  /* 25 Nov 2026 (Emmanuel, showing Instagram's story text editor: "This is exactly how it should feel"): fonts, colours, alignment and a
     box per paragraph, chosen in the toolbar above the keyboard; the video draws exactly this */
  var FONTS = {sf: ['700', null], serif: ['500', 'ui-serif, "New York", Georgia, "Times New Roman", serif'], round: ['800', 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif'],
    mono: ['600', 'ui-monospace, "SF Mono", Menlo, "Courier New", monospace'], cond: ['800', '"Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif']};
  var FORDER = ['sf', 'serif', 'round', 'mono', 'cond'], COLORS = ['#ffffff', '#000000', '#ffd84a', '#ff5fa2', '#5ac8fa', '#3dffa0', '#ff453a'], ALIGNS = ['center', 'left', 'right'];
  function fontFam(c) { var f = FONTS[c.font] || FONTS.sf; return f[1] || FONT; }
  function fontOf(c, fs) { var f = FONTS[c.font] || FONTS.sf; return f[0] + ' ' + fs + 'px ' + (f[1] || FONT); }
  function isLight(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return true; var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 150; }
  function drawText(ctx, c, w, h) {
    var fs = c.size * w / 390, lh = fs * 1.25, col = c.color || '#ffffff', al = c.align || 'center', bw = w * MAXW;
    ctx.font = fontOf(c, fs); ctx.textBaseline = 'middle';
    var ls = []; String(c.text || '').split('\n').forEach(function (para, pi) { wrap(ctx, para, bw).forEach(function (l) { ls.push({l: l, p: pi, w: ctx.measureText(l).width}); }); });
    var cx = c.x * w, left = cx - bw / 2, y0 = c.y * h - (ls.length - 1) * lh / 2, ax = al === 'left' ? left : al === 'right' ? left + bw : cx;
    ctx.textAlign = al;
    if (c.look === 'box') {
      var px = fs * 0.35, fg = isLight(col) ? '#000' : '#fff', i = 0;
      while (i < ls.length) {
        var j = i, pw = 0; while (j < ls.length && ls[j].p === ls[i].p) { pw = Math.max(pw, ls[j].w); j++; }
        if (pw > 0) { var bx = al === 'left' ? left - px : al === 'right' ? left + bw - pw - px : cx - pw / 2 - px; ctx.fillStyle = col; round(ctx, bx, y0 + i * lh - lh / 2 - fs * 0.08, pw + px * 2, (j - i) * lh + fs * 0.16, fs * 0.18); ctx.fill(); }
        i = j;
      }
      ctx.fillStyle = fg; ls.forEach(function (o, k) { if (o.l) ctx.fillText(o.l, ax, y0 + k * lh); });
    } else {
      var light = isLight(col);
      ls.forEach(function (o, k) { if (!o.l) return; var y = y0 + k * lh;
        if (light) { ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.12; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = fs * 0.3; ctx.strokeText(o.l, ax, y); }
        else { ctx.shadowColor = 'rgba(255,255,255,.45)'; ctx.shadowBlur = fs * 0.25; }
        ctx.shadowBlur = light ? 0 : ctx.shadowBlur; ctx.fillStyle = col; ctx.fillText(o.l, ax, y); ctx.shadowBlur = 0; });
    }
    drawTitle(ctx, w, h);
  }
  /* the title on screen: small, centred, at the top (under TikTok's Following | For You, above the safe zone) */
  var TTL_Y = 0.113, TTL_SIZE = 13;
  function drawTitle(ctx, w, h) {
    if (!titleOn()) return; var fs = TTL_SIZE * w / 390, col = st.title.col || '#000000', txt = String(st.title.text).trim();
    ctx.save(); ctx.font = '600 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowBlur = 0;
    var ls = wrap(ctx, txt, w * 0.86).slice(0, 2), lh = fs * 1.2, y0 = TTL_Y * h - (ls.length - 1) * lh / 2;
    if (!isLight(col)) { ctx.shadowColor = 'rgba(255,255,255,.35)'; ctx.shadowBlur = fs * 0.25; }
    ctx.fillStyle = col; ls.forEach(function (l, k) { ctx.fillText(l, w / 2, y0 + k * lh); }); ctx.restore();
  }
  function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function mime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  /* one video element draws every clip. iPhones only let a video play by itself once a finger has started it (and never in Low Power
     Mode), so the first tap anywhere in Studio starts it once; from then on the clips are made in the background (24 Nov 2026 bug:
     "it keeps saying 0 out of 5") */
  /* 24 Nov 2026, night (Emmanuel: "You broke my app? Nothing is working after closing & opening", a black screen): making a video
     next to a 4K B-roll can use more memory than iOS allows; it then kills the app, and the app reopened straight into Studio and
     started again. Now nothing is made in the background until a finger touches Studio in this visit, and if the last visit died while
     making a video (the flag below is still there), it waits for the "Tap to make the videos" button. */
  var BUSY = 'lowi.vm.busy', CRASHED = false, TAPPED = false;
  try { CRASHED = !!localStorage.getItem(BUSY); localStorage.removeItem(BUSY); } catch (e) { }
  function busyOn() { try { localStorage.setItem(BUSY, String(Date.now())); } catch (e) { } }
  function busyOff() { try { localStorage.removeItem(BUSY); } catch (e) { } }
  var RV = null;
  function rv() { if (!RV) { RV = D.createElement('video'); RV.playsInline = true; RV.setAttribute('playsinline', ''); RV.preload = 'auto'; RV.muted = true; RV.setAttribute('muted', ''); } return RV; }
  /* 10 Dec 2026 (phase 6): on the camera screen (studio/cam.js) no tap wakes the B-roll engine: nothing plays or makes a video before
     the old screen is opened (owner tools) and the user asks for it */
  function unlock() { if (W.StudioCam && W.StudioCam.on && W.StudioCam.on()) return; if (!TAPPED) { TAPPED = true; if (!CRASHED) setTimeout(queue, 400); } var v = rv(); if (v.__ok) return; try { if (!v.getAttribute('src') && st.sess && roll(st.sess.id) && url(roll(st.sess.id))) v.src = url(roll(st.sess.id)); var pr = v.play(); if (pr && pr.then) pr.then(function () { v.__ok = 1; if (!qRun) v.pause(); if (qErr) { qErr = 0; refresh(); setTimeout(queue, 50); } }, function () { }); } catch (e) { } }
  if (D.addEventListener) { D.addEventListener('touchend', unlock, true); D.addEventListener('click', unlock, true); }   /* the taps iPhones count as a real tap */
  /* 24 Nov 2026, night (Emmanuel: "the video ... stopping every like 2 seconds ... moving, stopping ... like a video with a bad
     connection"): recording the screen in real time (MediaRecorder) froze whenever the phone hiccuped. Where the phone can (WebCodecs:
     iPhone iOS 16.4+, Chrome), every frame is now built on its own exact 1/30 s timestamp and written into the MP4 (vendor mp4-muxer),
     so a slow moment only makes saving slower, never the video choppy. Older phones keep the old recorder. */
  var FPS = 30, CV = null, PIN = null;   /* one canvas for every video, not a new 8 MB one each time */
  function wcOK() { return !!(W.VideoEncoder && W.VideoFrame && W.HTMLVideoElement && 'requestVideoFrameCallback' in W.HTMLVideoElement.prototype); }
  function canMake() { return wcOK() || !!mime(); }
  var muxP = null;
  function loadMux() { if (W.Mp4Muxer) return Promise.resolve(); return muxP || (muxP = new Promise(function (res, rej) { var sc = D.createElement('script'); sc.src = '../vendor/mp4-muxer-5.1.3.js'; sc.onload = res; sc.onerror = function () { muxP = null; rej(new Error('mux')); }; D.head.appendChild(sc); })); }
  function render(c, onP, rid) {
    busyOn(); var done = function (x) { busyOff(); return x; }, bad = function (e) { busyOff(); throw e; };
    return render0(c, onP, rid).then(done, bad);
  }
  function render0(c, onP, rid) {
    var r0 = roll(rid || (st.sess && st.sess.id));
    if (r0 && !r0.blob) return need(r0).then(function (r1) { if (!r1 || !r1.blob) throw new Error('video'); return render0(c, onP, rid); });
    if (!wcOK()) return renderRec(c, onP, rid);
    return renderWC(c, onP, rid).catch(function (e) { if (e && (e.name === 'NotAllowedError' || e.message === 'video')) throw e; return mime() ? renderRec(c, onP, rid) : Promise.reject(e); });
  }
  /* 10 Dec 2026: a part of up to 30 s as before (10 Mbit/s); longer ones (a whole B-roll, up to 2 min) with less, so the finished file
     stays under about 70 MB in the phone's memory */
  function rate(c) { var d = c.end - c.start; return d > 60 ? 4.5e6 : d > 30 ? 6e6 : 10e6; }
  function renderWC(c, onP, rid) {
    var W0 = 1080, H0 = 1920, cfg = {codec: 'avc1.640028', width: W0, height: H0, bitrate: rate(c), framerate: FPS, avc: {format: 'avc'}};
    return loadMux().then(function () { return W.VideoEncoder.isConfigSupported(cfg); }).then(function (sup) {
      if (!sup || !sup.supported) { cfg.codec = 'avc1.42002a'; return W.VideoEncoder.isConfigSupported(cfg); } return sup; }).then(function (sup) {
      if (!sup || !sup.supported) throw new Error('nocodec');
      return new Promise(function (res, rej) {
        var r = roll(rid || st.sess.id); if (!r) return rej(new Error('norec'));
        var M = W.Mp4Muxer, tgt = new M.ArrayBufferTarget(), mux = new M.Muxer({target: tgt, video: {codec: 'avc', width: W0, height: H0, frameRate: FPS}, fastStart: 'in-memory'});
        var dead = false, fail = function (e) { if (dead) return; dead = true; try { v.pause(); } catch (x) { } try { enc.close(); } catch (x) { } rej(e); };
        var enc = new W.VideoEncoder({output: function (ch, meta) { mux.addVideoChunk(ch, meta); }, error: fail}); enc.configure(cfg);
        var cv = CV || (CV = D.createElement('canvas')); cv.width = W0; cv.height = H0; var ctx = cv.getContext('2d');
        var dur = Math.max(0.2, c.end - c.start), total = Math.round(dur * FPS), k = 0, v = rv(), cb = 0;
        /* one frame per 1/30 s step of the B-roll's own time; a step the phone skipped repeats the picture before it */
        var put = function (upTo) {
          while (k < total && k / FPS <= upTo + 1e-6) { cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); var f = new W.VideoFrame(cv, {timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS)}); enc.encode(f, {keyFrame: k % (FPS * 2) === 0}); f.close(); k++; }
          if (onP) onP(Math.min(99, Math.round(k / total * 100)));
        };
        /* 25 Nov 2026: iPhones pause the video when the app goes to the background; when it is back it plays on, and if nothing moves
           for 12 s the video stops with a reason (the button then says "Tap to go on") instead of hanging */
        var lastK = -1, lastT = Date.now(), wd = setInterval(function () { if (dead) return clearInterval(wd); if (D.visibilityState !== 'visible') { lastT = Date.now(); return; }
          if (k !== lastK) { lastK = k; lastT = Date.now(); return; } if (Date.now() - lastT > 3000 && v.paused && enc.encodeQueueSize <= 2) v.play().catch(function () { }); if (Date.now() - lastT > 12000) { clearInterval(wd); fail(new Error('stall')); } }, 1000);
        var finish = function () { clearInterval(wd); if (dead) return; dead = true; try { v.pause(); if (cb && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(cb); } catch (x) { }
          enc.flush().then(function () { enc.close(); mux.finalize(); res(new Blob([tgt.buffer], {type: 'video/mp4'})); }, function (e) { rej(e); }); };
        var tick = function (_now, md) {
          if (dead) return; var t = (md && md.mediaTime != null ? md.mediaTime : v.currentTime) - c.start; put(Math.min(t, dur));
          if (k >= total || v.ended || t >= dur) { put(dur); return finish(); }
          if (enc.encodeQueueSize > 6) { v.pause(); var wait = function () { if (dead) return; if (enc.encodeQueueSize > 2) return setTimeout(wait, 30); v.play().then(function () { cb = v.requestVideoFrameCallback(tick); }, fail); }; return wait(); }
          cb = v.requestVideoFrameCallback(tick);
        };
        v.onloadedmetadata = v.onseeked = v.onerror = null; v.onerror = function () { fail(new Error('video')); };
        var go = function () { v.onseeked = null; put(0); v.playbackRate = 0.75; cb = v.requestVideoFrameCallback(tick); v.play().then(function () { v.__ok = 1; }, fail); };
        var seek = function () { v.onseeked = go; v.currentTime = c.start; };
        if (v.getAttribute('src') !== url(r)) { v.onloadedmetadata = seek; v.src = url(r); } else if (v.readyState >= 1) setTimeout(seek, 0); else v.onloadedmetadata = seek;
      });
    });
  }
  function renderRec(c, onP, rid) {
    return new Promise(function (res, rej) {
      var mt = mime(), r = roll(rid || st.sess.id); if (!mt || !r) return rej(new Error('norec'));
      var W0 = 1080, H0 = 1920, cv = D.createElement('canvas'); cv.width = W0; cv.height = H0; var ctx = cv.getContext('2d');
      /* 24 Nov 2026 (Emmanuel: "it's not saving the videos"): iPhones refuse to play a video with sound unless a finger just
         tapped, so clips are drawn muted (they are made in the background now) and posted with a sound added on TikTok */
      var v = rv(); v.onloadedmetadata = v.onseeked = v.onerror = null; if (v.getAttribute('src') !== url(r)) v.src = url(r); else if (v.readyState >= 1) setTimeout(function () { v.currentTime = c.start; }, 0);
      var stream = cv.captureStream(30), ac = null;
      var rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: Math.min(8e6, rate(c))}), parts = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onstop = function () { try { if (ac) ac.close(); } catch (e) { } res(new Blob(parts, {type: mt.split(';')[0]})); };
      var draw = function () { cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); if (onP) onP(Math.min(99, Math.round((v.currentTime - c.start) / (c.end - c.start) * 100))); if (v.currentTime >= c.end || v.ended) { v.pause(); if (rec.state !== 'inactive') rec.stop(); return; } requestAnimationFrame(draw); };
      v.onloadedmetadata = function () { v.currentTime = c.start; };
      v.onseeked = function () { if (rec.state !== 'inactive') return; v.onseeked = null; cover(ctx, v, W0, H0); drawText(ctx, c, W0, H0); rec.start(250); v.play().then(function () { v.__ok = 1; requestAnimationFrame(draw); }, function (e) { try { rec.stop(); } catch (x) { } rej(e); }); };
      v.onerror = function () { rej(new Error('video')); };
    });
  }
  /* the clips are made one after the other in the background as soon as they exist (and again after an edit), so Save is one tap */
  var JOBS = [], qRoll = '', ADDING = 0, qHold = 0, qNow = -1, qPc = 0, qRun = false, qErr = CRASHED ? 1 : 0, FR = [], MK = null;
  /* 25 Nov 2026 (Emmanuel: "I went to a different B-roll to save those ... is it now still showing me that it's saving the older stuff on
     the other B-roll? ... I should be able to multi-work, on all B-rolls ... move around the app without being stuck on just one thing"):
     one queue for every B-roll (JOBS: B-roll + part). It keeps making while you pick another B-roll or work elsewhere in Studio; each
     B-roll's cover says how many are left, and a line on top says which one is being made. Before, the list held only part numbers,
     so after switching B-roll they pointed at the other B-roll's parts. */
  function madeOf(rid, i) { var c = st.cuts[rid] && st.cuts[rid][i], m = MADE[rid] && MADE[rid][i]; return c && m && m.k === ckey(c) ? m.b : null; }
  function jobsLeft(rid) { return JOBS.filter(function (j) { return (!rid || j.r === rid) && st.cuts[j.r] && st.cuts[j.r][j.i] && st.cuts[j.r][j.i].text && roll(j.r) && !madeOf(j.r, j.i); }); }
  function queue() {
    if (!TAPPED || qRun || qErr || qHold || !canMake()) return;
    JOBS = jobsLeft();   /* finished ones leave the list */
    var j = JOBS[0]; if (!j) return;
    var rid = j.r, i = j.i, c = st.cuts[rid][i], snap0 = ckey(c), mm = MADE[rid] = MADE[rid] || {};
    qRun = true; qNow = i; qRoll = rid; qPc = 0; refresh('make');
    render(c, function (pc) { qPc = pc; refresh('pc'); }, rid)
      .then(function (blob) { mm[i] = {b: blob, k: snap0}; mPut(rid, i, mm[i]); if (WANT1[rid + ':' + i]) { delete WANT1[rid + ':' + i]; if (ckey(c) === snap0) S.toast(t('vidReady')); } }, function () { qErr = 1; delete WANT1[rid + ':' + i]; S.toast(t('vidFail')); })
      .then(function () { qRun = false; qNow = -1; qRoll = ''; refresh('make'); setTimeout(queue, 50); });
  }
  function fileOf(blob, i) { var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm'; return new File([blob], 'lowispike-clip-' + (i + 1) + '.' + ext, {type: blob.type}); }
  /* 2 Dec 2026, night: a share the phone refuses (iPhone: NotAllowedError) now downloads instead of doing nothing; a cancel stays a
     cancel; anything else says so. One video says "Video geteilt" like Spoken's Bild geteilt. */
  function share(files, wd) {
    wd = wd || {shared: t('vidShared'), dl: t('vidDl'), fail: t('vidFail')};
    if (!files.length) return Promise.resolve(false);
    var dl = function () { files.forEach(function (f) { var u = URL.createObjectURL(f), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }); if (files.length === 1) S.toast(wd.dl); return true; };
    var can = false; try { can = !!(navigator.share && navigator.canShare && navigator.canShare({files: files})); } catch (e) { can = false; }
    if (can) return navigator.share({files: files}).then(function () { if (files.length === 1) S.toast(wd.shared); return true; }, function (e) { if (e && e.name === 'AbortError') return false; if (e && e.name === 'NotAllowedError') return dl(); S.toast(wd.fail); return false; });
    return Promise.resolve(dl());
  }
  /* one part on its own, from the grid or For You: made → the share sheet with only this video; not made yet → made first (it jumps the
     queue and clears a stuck "tap to make"), then the button says Save video again and a second tap saves it (iPhone only opens the
     share sheet right after a tap, and making takes about as long as the clip) */
  var WANT1 = {};
  function saveOne(i) {
    var ss = st.sess, c = ss && ss.clips[i]; if (!c || !String(c.text || '').trim()) return Promise.resolve(false);
    var gb = got(i); if (gb) return share([fileOf(gb, i)]).then(function (ok) { if (ok) markUsed([i]); return ok; });
    if (!canMake()) { S.toast(t('noRec')); return Promise.resolve(false); }
    var rid = ss.id; WANT1[rid + ':' + i] = 1;
    if (!(qRun && qRoll === rid && qNow === i)) { JOBS = JOBS.filter(function (j) { return !(j.r === rid && j.i === i); }); JOBS.unshift({r: rid, i: i}); }
    qErr = 0; CRASHED = false; TAPPED = true; unlock(); setTimeout(queue, 60); S.toast(t('vfMaking')); refresh('make'); return Promise.resolve(false);
  }
  var LOADED = false;   /* the shelf was read from the phone at least once (so "no video yet" is known, not assumed) */
  function loadRolls() { return bMeta().then(function (l) { LOADED = true; rolls = (l || []).sort(function (a, b) { return b.ts - a.ts; }); Object.keys(st.cuts).forEach(function (id) { if (!roll(id)) delete st.cuts[id]; }); if (!roll(st.sel) && rolls[0]) st.sel = rolls[0].id; if (st.sel) useRoll(st.sel); return loadMade(st.sel); }); }
  /* Studio > Profile > B-rolls: the shelf, the chosen B-roll's parts, Fill texts, Save all */
  /* keep a part's text inside the safe zone, measured the way the video draws it */
  var MC = null;
  function clampClip(c) {
    if (!c) return; var cx = (MC || (MC = D.createElement('canvas'))).getContext('2d'), w = 1080, h = 1920, fs = c.size * w / 390, lh = fs * 1.25;
    cx.font = fontOf(c, fs); var ls = wrap(cx, c.text, w * MAXW), mw = 0; ls.forEach(function (l) { mw = Math.max(mw, cx.measureText(l).width); });
    var hw = mw / 2 / w + 0.01, hh = ls.length * lh / 2 / h + 0.01;
    c.x = Math.round(Math.min(SAFE.r - hw, Math.max(SAFE.l + hw, c.x)) * 1000) / 1000; c.y = Math.round(Math.min(SAFE.b - hh, Math.max(SAFE.t + hh, c.y)) * 1000) / 1000;
    if (hw * 2 > SAFE.r - SAFE.l) c.x = (SAFE.l + SAFE.r) / 2;
  }
  /* each part's preview is the B-roll picture with the text drawn by the same drawText() as the video: what you see is what you save */
  var IMGS = {};
  function allSet(fn) { if (!st.sess) return; st.sess.clips.forEach(function (c) { fn(c); clampClip(c); }); var n = st.sess.clips.length || 1;
    st.pref.x = Math.round(st.sess.clips.reduce(function (m, c) { return m + c.x; }, 0) / n * 1000) / 1000; st.pref.y = Math.round(st.sess.clips.reduce(function (m, c) { return m + c.y; }, 0) / n * 1000) / 1000; }
  var FRK = {};   /* thumbnails by start second, for the Used folder */
  /* ---------- 10 Dec 2026 (owner message 13): the engine's API for studio/home.js ---------- */
  function refresh(k) { LIS.forEach(function (f) { try { f(k || 'state'); } catch (e) { } }); }
  function seen(s) { if (W.StudioAcc && StudioAcc.seen) StudioAcc.seen(s); }
  function sess() { return st.sess && roll(st.sess.id) ? st.sess : null; }
  /* each part's picture, read once from the B-roll (the first part's picture also replaces the B-roll's cover, often black on iPhones) */
  function frames() {
    var ss = sess(), r = ss && roll(ss.id); if (!r) return;
    if (!r.blob) { if (r.blob !== false) need(r).then(function (r1) { if (r1 && r1.blob) frames(); }); return; }
    var key = ss.id + ':' + ss.clips.length + ':' + (ss.clips[0] ? ss.clips[0].sec : 0);
    if (FR.id === key && ss.clips.every(function (_c, k) { return FR[k]; })) return;
    if (FR.id !== key) { FR = []; FR.id = key; }
    /* 10 Dec 2026 (owner: the Studio crashes when opening): one reader per video at a time. Every refresh('frame') used to start
       another hidden <video> of the whole B-roll while the pictures were still being read, until the iPhone ran out of memory. */
    if (FR.busy) return;
    var mine = FR, cs = ss.clips, i = 0, v = D.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; mine.busy = 1;
    var done = function () { if (!v) return; mine.busy = 0; v.onseeked = v.onloadedmetadata = v.onerror = null; try { v.removeAttribute('src'); v.load(); } catch (e) { } v = null; };
    v.onerror = done; v.src = url(r); setTimeout(done, 30000);   /* a seek that never answers frees the reader too */
    var next = function () { while (i < cs.length && FR[i]) i++; if (!v || i >= cs.length || FR !== mine) return done(); v.currentTime = Math.min(cs[i].start + 0.2, (r.dur || 1) - 0.05); };
    v.onseeked = function () { if (FR !== mine || !cs[i]) return done(); try { var c = D.createElement('canvas'); c.width = 270; c.height = 480; cover(c.getContext('2d'), v, 270, 480); FR[i] = c.toDataURL('image/jpeg', 0.75); FRK[r.id + ':' + cs[i].start] = FR[i];
        if (i === 0 && !r.tf) { r.thumb = FR[0]; r.tf = 1; bPut(r).catch(function () { }); } refresh('frame'); } catch (e) { } i++; next(); };
    v.onloadedmetadata = next;
  }
  /* one part drawn on a canvas: its picture, then the text by the same drawText() as the saved video (what you see is what you save) */
  function drawPart(cv, i, o) {
    var ss = sess(), c = ss && ss.clips[i]; if (!cv || !c) return;
    var x = cv.getContext('2d'), w = cv.width, h = cv.height; x.fillStyle = '#111'; x.fillRect(0, 0, w, h);
    var src = FR[i]; if (src) { var im = IMGS[src]; if (!im) { im = IMGS[src] = new Image(); im.onload = function () { refresh('frame'); }; im.src = src; } if (im.complete && im.naturalWidth) x.drawImage(im, 0, 0, w, h); }
    if (o && o.noText) return; if (c.text) drawText(x, o && o.text != null ? Object.assign({}, c, {text: o.text}) : c, w, h); else drawTitle(x, w, h);
  }
  /* a part's text from the AI or from the Part page: the old one only goes into vmSeen (so the next run avoids it); its made video
     no longer matches (ckey) and its ✓ saved mark goes with the old words (tkey) */
  function setText(rid, i, text, x) {
    var cs = st.cuts[rid], c = cs && cs[i]; if (!c) return false; text = String(text == null ? '' : text);
    var old = String(c.text || '').trim(); if (old && old !== text.trim()) seen(old);
    c.text = text; if (x) { if ('why' in x) c.why = x.why || null; if ('alts' in x) c.alts = Array.isArray(x.alts) ? x.alts.slice(0, 6) : []; }
    clampClip(c); if (MADE[rid]) delete MADE[rid][i]; keep(); accSave(); refresh('text'); return true;
  }
  /* a part's "why" alone (a part the run kept: nothing passed the Editor), its words, made video and ✓ untouched (review, 10 Dec 2026) */
  function setWhy(rid, i, why, alts) { var cs = st.cuts[rid], c = cs && cs[i]; if (!c) return false; c.why = why || null; if (Array.isArray(alts)) c.alts = alts.slice(0, 6); keep(); accSave(); refresh('text'); return true; }
  /* Save all: make every part with a text that has no matching video yet, one after the other, then one share sheet with all of them */
  function saveState() {
    var ss = sess(); if (!ss) return {n: 0, ready: 0, idx: [], making: false, k: 0};
    var idx = ss.clips.map(function (_c, i) { return i; }).filter(function (i) { return String(ss.clips[i].text || '').trim(); });
    return {n: idx.length, ready: idx.filter(function (i) { return got(i); }).length, idx: idx, making: !!MK, k: MK ? MK.k : 0, saved: idx.length > 0 && idx.every(function (i) { return isUsed(ss.clips[i]); })};
  }
  function makeAll() {
    var ss = sess(); if (!ss || MK) return Promise.resolve(false);
    var s0 = saveState(), need = s0.idx.filter(function (i) { return !got(i); }); if (!need.length) return Promise.resolve(true);
    if (!canMake()) { S.toast(t('noRec')); return Promise.resolve(false); }
    TAPPED = true; unlock(); MK = {k: s0.ready + 1, n: s0.n}; qHold++; refresh('save');
    var rid = ss.id, idle = new Promise(function (res) { (function w() { if (!qRun) res(); else setTimeout(w, 120); })(); });
    return need.reduce(function (p, i) { return p.then(function () { var c = ss.clips[i]; return render(c, function () { }, rid).then(function (b) { (MADE[rid] = MADE[rid] || {})[i] = {b: b, k: ckey(c)}; mPut(rid, i, MADE[rid][i]); if (MK) MK.k = Math.min(MK.n, MK.k + 1); refresh('save'); }); }); }, idle)
      .then(function () { MK = null; qHold--; refresh('save'); setTimeout(queue, 50); return true; }, function () { MK = null; qHold--; S.toast(t('noRec')); refresh('save'); return false; });
  }
  function saveAll() { var ss = sess(); if (!ss) return Promise.resolve(false); var s0 = saveState(), ix = s0.idx.filter(function (i) { return got(i); });
    return share(ix.map(function (i) { return fileOf(got(i), i); })).then(function (ok) { if (ok) markUsed(ix); return ok; }); }
  /* Record yourself saying it: the Spoken camera with the first line on screen and the rest as notes */
  function recPart(i, rid) { var cs = st.cuts[rid || (st.sess && st.sess.id)], c = cs && cs[i]; if (!c || !String(c.text || '').trim()) return false;
    if (!W.StudioSpoken || !StudioSpoken.record || !acc()) { S.toast(t('noCam')); return false; }
    var hn = hookNotes(c.text); return StudioSpoken.record(acc(), {text: hn.hook, notes: hn.notes}); }
  function del(id) { return bDel(id).then(function () { rolls = rolls.filter(function (r) { return r.id !== id; }); delete st.cuts[id]; delete MADE[id]; st.used = st.used.filter(function (u) { return u.roll !== id; }); JOBS = JOBS.filter(function (j) { return j.r !== id; });
    if (urls[id]) { try { URL.revokeObjectURL(urls[id]); } catch (e) { } delete urls[id]; } if (st.sel === id) { st.sel = rolls[0] ? rolls[0].id : ''; st.sess = null; if (st.sel) useRoll(st.sel); } FR = []; keep(); refresh('del'); }); }
  W.StudioVM = {
    ready: function () { return loadRolls().then(function () { refresh('load'); }); }, loaded: function () { return LOADED; },
    rolls: function () { return rolls; }, blob: function (id) { return bGet(id); },   /* 27 Dec 2026: the clip itself, for a sharp picture of the person (studio/remix.js useMine) */
    adding: function () { return ADDING; }, add: addFiles, whole: whole, del: del,
    sel: function () { var ss = sess(); return ss ? ss.id : ''; }, pick: function (id) { var ok = useRoll(id); refresh('pick'); return ok; },
    parts: function () { var ss = sess(); return ss ? ss.clips : []; }, partsOf: function (rid) { return st.cuts[rid] || []; },
    secOf: function (rid) { return lenOf(rid || st.sel); }, cut: function (n) { var ss = sess(); if (!ss) return null; var nx = cutTo(ss.id, n); FR = []; refresh('cut'); return nx; },
    sig: function (rid) { var cs = st.cuts[rid || st.sel] || []; return (rid || st.sel) + '|' + (cs[0] ? cs[0].sec : 0) + '|' + cs.length; },
    frames: frames, drawPart: drawPart, drawText: drawText, drawTitle: drawTitle, clampClip: clampClip, setText: setText, setWhy: setWhy,
    pref: function () { return st.pref; }, title: function () { return st.title; }, keep: keep,
    /* the look counts for every part: size, Plain | Box, place, the line on top */
    look: function (fn) { allSet(fn); keep(); refresh('look'); },
    isSaved: function (i) { var ss = sess(); return !!(ss && isUsed(ss.clips[i])); }, got: got, canMake: canMake,
    saveState: saveState, makeAll: makeAll, saveAll: saveAll, saveOne: function (i) { return saveOne(i); }, making: function () { return {run: qRun, roll: qRoll, i: qNow, pc: qPc}; },
    recPart: recPart, url: function (id) { return url(roll(id)); }, roll: roll,
    on: function (f) { if (typeof f === 'function') LIS.push(f); },
    recNext: function () { if (!LOADED) { loadRolls().then(function () { if (LOADED) W.StudioVM.recNext(); }); return true; } var cs = (sess() || {clips: []}).clips, i = -1; cs.forEach(function (c, k) { if (i < 0 && c.text && !isUsed(c)) i = k; }); if (i < 0) cs.forEach(function (c, k) { if (i < 0 && c.text) i = k; }); return i >= 0 ? recPart(i) : false; },
    label: function () { return t('btn'); }, core: core, _T: T
  };
})(window, document);
