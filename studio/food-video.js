/* LOWiSPIKE Studio · Food video, made on the phone (29 Dec 2026; the rules and the words: studio/food-video-core.js).
   One tap on "Make the video" (studio/ai-media.js, the Food video page) runs make():
     words  the script from the meal's title and its parts (in the app's language, no server needed)
     voice  the words as a spoken voice (supabase/functions/knowledge-voice "note"; if that cannot be had, the video is made without
            sound and says so: never a dead end)
     film   the phone draws the video: the person's own photo whole on a dark board, a slow push-in, each part's name written on in
            chalk (yellow) with a white arrow whose tip is on that part, exactly as long as the voice; recorded with its sound
     ready  the video, every shot as a picture, and all pictures on one sheet; kept on this phone (IndexedDB 'lowi-food-video', the
            last six) so it is still there after the app was closed.
   Nothing is uploaded, nothing costs credits, nothing is posted: Save and Post are the person's own taps. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioFoodCore; if (!S || !C || W.StudioFoodVideo) return;
  var SBURL = 'https://vnfwmifmsfecascwaody.supabase.co', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key, as in ai-media.js */
  var FONT = '"Chalkboard SE","Marker Felt","Segoe Print","Bradley Hand","Comic Sans MS",cursive', YELLOW = '#ffd84a', WHITE = '#f4f4ee', KEEP = 6;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, ease = function (p) { return 1 - (1 - p) * (1 - p); };

  /* ---------- kept on this phone ---------- */
  function db(mode, fn) {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open('lowi-food-video', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('meta'); r.result.createObjectStore('files'); };
        r.onsuccess = function () { var d = r.result, res; try { var tx = d.transaction(['meta', 'files'], mode); res = fn(tx.objectStore('meta'), tx.objectStore('files')); tx.oncomplete = function () { d.close(); ok(res && 'result' in res ? res.result : true); }; tx.onerror = tx.onabort = function () { d.close(); ok(null); }; } catch (e) { d.close(); ok(null); } };
        r.onerror = function () { ok(null); };
      } catch (e) { ok(null); }
    });
  }
  function list() { return db('readonly', function (m) { return m.getAll(); }).then(function (a) { return (Array.isArray(a) ? a : []).map(C.revive).filter(Boolean).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); }); }); }
  /* 1 Jan 2027: Safari keeps no Blob in a private tab (the save failed and the page said the phone was full). A file that cannot be kept as
     a Blob is kept as its bytes and becomes a Blob again when it is read. */
  function isBlob(v) { return !!(v && typeof v === 'object' && typeof v.arrayBuffer === 'function' && typeof v.size === 'number'); }
  function bytes(out) { var o = {}, ks = Object.keys(out || {}); return Promise.all(ks.map(function (k) { var v = out[k]; if (!isBlob(v)) { o[k] = v; return null; } return v.arrayBuffer().then(function (b) { o[k] = {__b: b, type: v.type || ''}; }); })).then(function () { return o; }); }
  function blobs(out) { if (!out || typeof out !== 'object') return out; var o = {}; Object.keys(out).forEach(function (k) { var v = out[k]; o[k] = v && v.__b ? new Blob([v.__b], {type: v.type}) : v; }); return o; }
  function files(id) { return db('readonly', function (_m, f) { return f.get(String(id)); }).then(blobs); }
  function drop(id) { return db('readwrite', function (m, f) { m.delete(String(id)); f.delete(String(id)); }); }
  function putMeta(j) { return db('readwrite', function (m) { m.put(j, j.id); }); }
  function keep(j, out) {
    var put = function (o) { return db('readwrite', function (m, f) { m.put(j, j.id); f.put(o, j.id); }); };
    return put(out).then(function (r) { return r || bytes(out).then(put, function () { return null; }); }).then(function (r) {
      if (!r) return false;
      return list().then(function (a) { return Promise.all(a.slice(KEEP).map(function (x) { return drop(x.id); })); }).then(function () { return true; });
    });
  }

  /* ---------- the voice ---------- */
  var noIn = false, HUSH = null;   /* the last voice was not asked for (nobody signed in, no member, no assistant connected); HUSH ends the wait */
  /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the person's own assistant speaks the words and the finished
     sound file is fetched here (studio/helper.js waits for it and shows how it stands). The video never waits for good: after four
     minutes, or with the button "Go on without a voice", it is made without sound and says so. */
  function voice(text, lang) {
    noIn = false; HUSH = null;
    var M = W.StudioMember; if (M && M.ok && M.ok() === false) { noIn = true; return Promise.resolve(null); }
    var sb = S.sb && S.sb(); if (!sb) { noIn = true; return Promise.resolve(null); }
    var ac2 = W.AbortController ? new AbortController() : null, quit, stop = new Promise(function (ok) { quit = function () { ok(null); if (ac2) ac2.abort(); }; }), late = setTimeout(function () { quit(); }, 240000);
    HUSH = quit;
    var ask = sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session; if (!s) { noIn = true; return null; }
      return fetch(SBURL + '/functions/v1/knowledge-voice', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: PUBKEY}, body: JSON.stringify({action: 'voice', text: text, lang: lang}), signal: ac2 ? ac2.signal : undefined, quiet: true})
        .then(function (r2) { if (r2.status === 428 || r2.status === 403) noIn = true; return r2.ok ? r2.json() : null; })
        .then(function (j) { return j && j.ok && j.url ? fetch(j.url).then(function (r3) { return r3.ok ? r3.arrayBuffer() : null; }) : null; });
    }).catch(function () { return null; });
    return Promise.race([ask, stop]).then(function (b) { clearTimeout(late); HUSH = null; return b; });
  }
  function decode(ac, buf) { return new Promise(function (ok) { if (!ac || !buf) return ok(null); try { var p = ac.decodeAudioData(buf, function (b) { ok(b); }, function () { ok(null); }); if (p && p.catch) p.catch(function () { ok(null); }); } catch (e) { ok(null); } }); }

  /* ---------- the picture ---------- */
  function recMime() { var M = W.MediaRecorder; if (!M) return ''; return ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(function (m) { try { return M.isTypeSupported(m); } catch (e) { return false; } })[0] || ''; }
  /* the photo is cut to the food first (C.crop), then set as large as the board allows; the places are measured on the cut photo */
  function scene(im, sc, sp, box) {
    var pw = im.naturalWidth, ph = im.naturalHeight, cr = C.crop(pw, ph, box, sp), mx = D.createElement('canvas').getContext('2d'); mx.font = '700 100px ' + FONT;
    var wide = sc.steps.map(function (s) { return Math.max(60, mx.measureText(s).width); }), pl = C.place(cr.sw, cr.sh, wide, C.spotsIn(sp, cr, pw, ph));   /* how wide each name is when written: two side by side share their row by it */
    return {im: im, cr: cr, fr: pl.fr, lay: pl.lay, steps: sc.steps, title: sc.title, px: null};
  }
  /* one size for all labels (the smallest that fits), so the board reads as one hand; names too long for four fifths of that share a
     second, smaller size: never more than two sizes on a board */
  function sizes(x, sn) {
    /* a name too wide for its place even at the smallest size is written by its first part (C.shortName), and only then smaller still */
    sn.names = sn.steps.map(function (s, i) { var L = sn.lay[i], wide = function (t, px) { x.font = '700 ' + px + 'px ' + FONT; return x.measureText(t).width > L.max; }; return wide(s, 40) ? C.shortName(s) : s; });
    var own = sn.lay.map(function (L, i) { return fit(x, sn.names[i], L.max, L.px, 40); }).map(function (o, i) { return o > 40 ? o : fit(x, sn.names[i], sn.lay[i].max, 40, 26); }), long = own.map(function (o, i) { return o < Math.round(sn.lay[i].px * 0.8); });
    var pick = function (want) { var v = own.filter(function (o, i) { return long[i] === want; }); return v.length ? Math.min.apply(null, v) : 0; }, big = pick(false), small = pick(true);
    if (big && small && big > Math.round(small * 1.5)) big = Math.round(small * 1.5);   /* 29 Dec 2026: the two sizes stay close, so no name shouts beside a whisper */
    return own.map(function (o, i) { return long[i] ? small : big; });
  }
  function rr(x, r, rad) { x.beginPath(); x.moveTo(r.x + rad, r.y); x.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, rad); x.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, rad); x.arcTo(r.x, r.y + r.h, r.x, r.y, rad); x.arcTo(r.x, r.y, r.x + r.w, r.y, rad); x.closePath(); }
  function fit(x, text, max, from, least) { var px = from; do { x.font = '700 ' + px + 'px ' + FONT; if (x.measureText(text).width <= max) break; px -= 2; } while (px > least); return px; }
  /* chalk: every line twice, the second a hair off and fainter, so it reads as chalk and not as a ruler */
  function chalk(x, pts, colour, width) {
    if (pts.length < 2) return;
    [[0, 0, 1], [1.6, -1.2, 0.45]].forEach(function (o) { x.beginPath(); x.moveTo(pts[0].x + o[0], pts[0].y + o[1]); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i].x + o[0], pts[i].y + o[1]); x.globalAlpha = o[2]; x.strokeStyle = colour; x.lineWidth = width; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); });
    x.globalAlpha = 1;
  }
  function written(x, text, cx, cy, px, colour, q) {
    x.font = '700 ' + px + 'px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'middle';
    var w = x.measureText(text).width, left = cx - w / 2;
    x.save(); x.beginPath(); x.rect(left - 6, cy - px, (w + 12) * q, px * 2); x.clip(); x.fillStyle = colour; x.fillText(text, left, cy); x.restore();
    return {w: w, left: left};
  }
  function label(x, sn, i, q, tip) {
    var L = sn.lay[i], text = (sn.names || sn.steps)[i], px = sn.px[i], m = written(x, text, L.x, L.y, px, YELLOW, clamp(q / 0.55));
    var uq = clamp((q - 0.3) / 0.35), pts = [], n = 14, k;
    for (k = 0; k <= Math.round(n * uq); k++) pts.push({x: m.left + m.w * k / n, y: L.y + px * 0.62 + Math.sin(k * 1.9 + i) * 3});
    chalk(x, pts, WHITE, 5);
    if (!tip) return;
    var aq = clamp((q - 0.45) / 0.55), from = {x: L.x, y: L.y + (L.top ? px * 0.62 + 16 : -px * 0.62 - 6)}, line = [], steps = 22, all = [];
    if (L.via) { for (k = 0; k < 6; k++) all.push({x: from.x, y: from.y + (L.via.y - from.y) * k / 6}); from = L.via; }   /* straight through the gap between the two labels in front */
    var bend = {x: (from.x + tip.x) / 2 + (tip.y - from.y) * 0.18, y: (from.y + tip.y) / 2};
    for (k = 0; k <= steps; k++) { var u = k / steps, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; all.push({x: a * from.x + b * bend.x + c * tip.x, y: a * from.y + b * bend.y + c * tip.y}); }
    line = all.slice(0, Math.round((all.length - 1) * aq) + 1);
    if (line.length < 2) return;
    x.beginPath(); x.moveTo(line[0].x, line[0].y); line.forEach(function (p) { x.lineTo(p.x, p.y); }); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke();
    chalk(x, line, WHITE, 7);
    if (aq >= 1) {   /* the head: its point is the arrow's last point, on the food */
      var p1 = line[line.length - 1], p0 = line[line.length - 3], ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      [0.5, -0.5].forEach(function (s) { chalk(x, [{x: p1.x - Math.cos(ang + s) * 34, y: p1.y - Math.sin(ang + s) * 34}, p1], WHITE, 7); });
    }
  }
  function draw(x, sn, shots, tt) {
    var si = C.shotAt(shots, tt), sh = shots[si], p = clamp((tt - sh.t0) / Math.max(0.01, sh.t1 - sh.t0)), fr = sn.fr;
    var z = 1, cx = fr.x + fr.w / 2, cy = fr.y + fr.h / 2;
    if (sh.k === 'hook') z = 1 + 0.1 * ease(p);
    else if (sh.k === 'step') { z = 1.04 + 0.06 * p; var tp = sn.lay[sh.i].tip; if (tp) { cx = tp.x; cy = tp.y; } }
    else if (sh.k === 'all') z = 1.06 - 0.06 * ease(p);
    else z = 1 + 0.05 * p;
    if (!sn.px) sn.px = sizes(x, sn);
    x.globalAlpha = 1; x.fillStyle = '#0f1513'; x.fillRect(0, 0, C.W, C.H);
    x.save(); rr(x, fr, 28); x.clip(); x.translate(cx, cy); x.scale(z, z); x.translate(-cx, -cy); x.drawImage(sn.im, sn.cr.sx, sn.cr.sy, sn.cr.sw, sn.cr.sh, fr.x, fr.y, fr.w, fr.h); x.restore();
    var at = function (t0) { return t0 ? {x: cx + (t0.x - cx) * z, y: cy + (t0.y - cy) * z} : null; };   /* where a part of the plate is right now */
    shots.forEach(function (s) { if (s.k !== 'step' || tt < s.t0) return; label(x, sn, s.i, clamp((tt - s.t0) / Math.min(1, (s.t1 - s.t0) * 0.85)), at(sn.lay[s.i].tip)); });
    /* the title: written in its own band at the top while the first sentence is said, and it stays */
    var tl = C.titleLines(sn.title), TB = C.TITLE, tq = si === 0 ? clamp(p / 0.6) : 1, ty = TB.y + TB.h / 2;
    if (tl.length === 1) written(x, tl[0], C.W / 2, ty, fit(x, tl[0], TB.w, 78, 40), WHITE, tq);
    else if (tl.length) { var tp = Math.min(fit(x, tl[0], TB.w, 60, 34), fit(x, tl[1], TB.w, 60, 34)); written(x, tl[0], C.W / 2, ty - tp * 0.57, tp, WHITE, clamp(tq * 2)); written(x, tl[1], C.W / 2, ty + tp * 0.57, tp, WHITE, clamp(tq * 2 - 1)); }
  }
  function blobOf(cv, type, q) { return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, type, q); }); }

  function film(sn, shots, buf, ac, onPct) {
    var mt = recMime(), total = shots[shots.length - 1].t1;
    return new Promise(function (ok, no) {
      var cv = D.createElement('canvas'); cv.width = C.W; cv.height = C.H; var x = cv.getContext('2d');
      draw(x, sn, shots, 0);
      var stream = cv.captureStream(30), src = null;
      if (buf && ac) { try { var dest = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = buf; src.connect(dest); var tr = dest.stream.getAudioTracks()[0]; if (tr) stream.addTrack(tr); } catch (e) { src = null; } }
      var rec, parts = [];
      try { rec = new MediaRecorder(stream, {mimeType: mt, videoBitsPerSecond: 6e6}); } catch (e2) { return no(new Error('device')); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
      rec.onerror = function () { no(new Error('device')); };
      rec.onstop = function () { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { } }); ok({cv: cv, x: x, blob: new Blob(parts, {type: mt.split(';')[0]})}); };
      rec.start(500); if (src) try { src.start(); } catch (e3) { }
      var t0 = performance.now(), tick = function () {
        var tt = (performance.now() - t0) / 1000;
        if (tt >= total) { draw(x, sn, shots, total - 0.001); setTimeout(function () { try { rec.stop(); } catch (e) { no(new Error('device')); } }, 120); return; }
        draw(x, sn, shots, tt); onPct(tt / total); setTimeout(tick, 33);
      };
      tick();
    });
  }
  /* every shot as it looks when it ends, and all of them on one sheet */
  function stills(cv, x, sn, shots) {
    var out = [], small = [], i = 0;
    var next = function () {
      if (i >= shots.length) return Promise.resolve();
      draw(x, sn, shots, shots[i].t1 - 0.001); i++;
      var th = D.createElement('canvas'); th.width = 360; th.height = 640; th.getContext('2d').drawImage(cv, 0, 0, 360, 640); small.push(th);
      return blobOf(cv, 'image/jpeg', 0.9).then(function (b) { if (b) out.push(b); return next(); });
    };
    return next().then(function () {
      var cols = Math.min(4, small.length), rows = Math.ceil(small.length / cols), sh = D.createElement('canvas'); sh.width = cols * 360 + (cols + 1) * 12; sh.height = rows * 640 + (rows + 1) * 12;
      var sx = sh.getContext('2d'); sx.fillStyle = '#0f1513'; sx.fillRect(0, 0, sh.width, sh.height);
      small.forEach(function (c, k) { sx.drawImage(c, 12 + (k % cols) * 372, 12 + Math.floor(k / cols) * 652); });
      return blobOf(sh, 'image/jpeg', 0.88).then(function (b) { return {stills: out, sheet: b}; });
    });
  }

  /* make(meal {food (base64 jpeg), title, steps, spots, box (where the food is, 0..1), read (false: the plate was not read), lang}, onJob) -> Promise<{job, out: {video, stills, sheet, text} | null}>
     It never rejects: a video that could not be made comes back as a job with `err` (a reason the page says in plain words). */
  function make(meal, onJob) {
    var AC = W.AudioContext || W.webkitAudioContext, ac = null; try { if (AC) { ac = new AC(); if (ac.resume) ac.resume(); } } catch (e) { ac = null; }   /* inside the tap, so the phone lets it sound later */
    var id = 'fv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), j = C.job(id, meal); j.ts = Date.now(); j.lang = meal.lang; j.read = meal.read !== false;
    var tell = function (ev) { j = C.step(j, ev); try { onJob(j); } catch (e) { } return j; };
    var end = function (out) { try { if (ac && ac.close) ac.close(); } catch (e) { } return {job: j, out: out || null}; };
    tell({});
    if (!recMime()) { tell({fail: 'device'}); return Promise.resolve(end()); }
    var sc = C.script(meal.title, meal.steps, meal.lang); if (!sc || !meal.food) { tell({fail: 'photo'}); return Promise.resolve(end()); }
    j.text = sc.text; putMeta(j);
    var im = new Image(), loaded = new Promise(function (ok) { im.onload = function () { ok(true); }; im.onerror = function () { ok(false); }; im.src = 'data:image/jpeg;base64,' + meal.food; });
    return loaded.then(function (fine) {
      if (!fine) { tell({fail: 'photo'}); putMeta(j); return end(); }
      tell({to: 'voice'});
      return voice(sc.text, sc.lang).then(function (raw) { return decode(ac, raw); }).then(function (buf) {
        if (buf) tell({voiced: true}); else if (noIn) { j.signIn = true; tell({}); }
        tell({to: 'film'});
        var shots = C.timeline(sc.parts, buf ? buf.duration : 0), sn = scene(im, sc, C.spots(meal.spots, sc.steps.length), meal.box);
        j.secs = Math.round(shots[shots.length - 1].t1 * 10) / 10;
        return film(sn, shots, buf, ac, function (p) { tell({pct: p}); }).then(function (r) {
          return stills(r.cv, r.x, sn, shots).then(function (st) {
            var out = {video: r.blob, stills: st.stills, sheet: st.sheet, text: sc.text};
            tell({to: 'ready'});
            return keep(j, out).then(function (saved) { j.kept = !!saved; return end(out); });
          });
        });
      });
    }).catch(function () { tell({fail: 'device'}); putMeta(j); return end(); });
  }

  W.StudioFoodVideo = {hush: function () { if (HUSH) HUSH(); }, make: make, list: list, files: files, drop: drop, can: function () { return !!recMime(); }, draw: draw, scene: scene};
})();
