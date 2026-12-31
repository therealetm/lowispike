/* studio/cam-layers.js (12 Dec 2026, owner: "the best content creation camera ... my companion floats around me ... I snap my fingers
   and like a hologram my picture appears"). What can be in a take besides the camera picture: one small registry.
   The camera (studio/cam.js) always records the camera's own picture, untouched, at full quality. A layer (her, the holograms) never
   changes that file. It draws itself live over the preview, keeps a small track (plain JSON) of what it did during the take, and
   draws itself again from that track into every finished video (studio/cam-maker.js), at the finished video's own size.
   So a layer is as sharp in the saved video as the camera picture, and one take makes TikTok 9:16 and YouTube 16:9.

   Pixels: "camera pixels" are the camera picture upright as the lens sees it (never mirrored). A map() turns them into the pixels
   of a target: the stage on the screen, or one finished video. A selfie target is mirrored; map() does that, a layer only has to
   flip what must stay readable (use M.mir).

   A layer: {
     id, order,                      lower order is drawn first (under)
     pick: {icon, name, sub},        optional: it is one of the things the camera's 3D button offers (name, sub: [en, de, es])
     on(),                           is it switched on (only layers that are on get live(), a track and a place in the video)
     set(bool),                      switch it; may return a Promise (models to load). The camera switches the other pick layers off.
     mount(env),                     once, when the camera screen is built (env: below)
     live(now, M, env),              every preview frame while the camera shows; env.rec = {t} while recording (t: seconds of the take)
     recStart(info), recStop(),      a take starts / ends; recStop returns the track (plain JSON) or null
     prepare(track, info),           before the videos are made; may return a Promise. info: {camW, camH, mir, dur}
     seek(t, track),                 optional: something slow this frame needs (a video's next picture); return a Promise, or nothing.
                                     The maker waits for it before draw(). Times only go forward within one video.
     draw(x, M, t, track),           one frame of a finished video: take time t (seconds). Same t, same picture (no clocks, no random).
     done()                          after the videos are made: free what prepare() took
   env (mount, live): {stage, video, overlay(), level(), hint(text), lang, cam(), crops(), dual()}
     stage     the 9:16 frame on the screen (an element; the camera picture covers it), video the camera's <video>
     overlay() a 2D context over the stage, cleared before every live(): draw in target pixels through M (M.X, M.Y, M.S)
     level()   the microphone's loudness right now, 0..1 (0 without a microphone)
     cam()     {w, h, mir}: the camera picture in camera pixels and whether the preview is mirrored
     crops()   {v, h}: the parts of the camera picture the 9:16 and the 16:9 video will show (camera pixels)
     dual()    true when the creator wants both videos: keep what matters inside both crops
   }
   A layer that throws is skipped (and logged once); it never stops the camera or a save. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && !root.StudioCamLayers) root.StudioCamLayers = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var LIST = [], WARNED = {};
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function even(n) { return Math.max(2, Math.floor(n / 2) * 2); }

  /* the largest part of a w x h picture with the shape a (width / height), centred on (fx, fy) (0..1, default the middle) as far as
     it can move; whole even pixels (video encoders want them) */
  function box(w, h, a, fx, fy) {
    var cw = w, ch = w / a; if (ch > h) { ch = h; cw = h * a; }
    cw = even(Math.min(w, cw)); ch = even(Math.min(h, ch));
    return {x: clamp(Math.round((fx == null ? 0.5 : fx) * w - cw / 2), 0, w - cw), y: clamp(Math.round((fy == null ? 0.5 : fy) * h - ch / 2), 0, h - ch), w: cw, h: ch};
  }
  /* the two finished pictures of one take: v = TikTok 9:16, h = YouTube 16:9. Held upright, the wide one is the picture's whole
     width: a band the creator moves up and down (f.hy 0..1). */
  function crops(w, h, f) { f = f || {}; return {v: box(w, h, 9 / 16, f.vx, f.vy), h: box(w, h, 16 / 9, f.hx, f.hy)}; }
  /* the part of the camera picture a tw x th target shows when the picture covers it, centred (CSS object-fit: cover) */
  function cover(w, h, tw, th) {
    var a = tw / th, cw = w, ch = w / a; if (ch > h) { ch = h; cw = h * a; }
    return {x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch};
  }
  /* 31 Dec 2026: the whole camera picture inside the target: the same kind of crop, larger than the picture, so map() works as it is */
  function whole(w, h, tw, th) {
    var a = tw / th, cw = w, ch = w / a; if (ch < h) { ch = h; cw = h * a; }
    return {x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch};
  }
  /* camera pixels -> target pixels. crop: the part of the camera picture the target shows (camera pixels, the target's shape) */
  function map(camW, camH, crop, outW, outH, mir) {
    var k = outW / crop.w;
    return {camW: camW, camH: camH, crop: crop, outW: outW, outH: outH, mir: !!mir, k: k,
      X: function (x) { return (mir ? crop.x + crop.w - x : x - crop.x) * k; },
      Y: function (y) { return (y - crop.y) * k; },
      S: function (n) { return n * k; },
      cx: function (X) { return mir ? crop.x + crop.w - X / k : crop.x + X / k; },
      cy: function (Y) { return crop.y + Y / k; },
      /* is this camera point inside the target (with a margin in camera pixels) */
      has: function (x, y, m) { m = m || 0; return x >= crop.x - m && x <= crop.x + crop.w + m && y >= crop.y - m && y <= crop.y + crop.h + m; }};
  }

  /* a timeline: {k: ['x', 'y', ...], t: [seconds...], v: [[values...], ...]}. Numbers glide between two samples, anything else
     (words, flags) holds the earlier sample's value. */
  function timeline(keys) {
    var d = {k: keys.slice(), t: [], v: []};
    return {data: d, push: function (t, vals) { if (d.t.length && t <= d.t[d.t.length - 1]) t = d.t[d.t.length - 1] + 1e-4; d.t.push(Math.round(t * 1e4) / 1e4); d.v.push(vals); }};
  }
  function at(d, t) {
    var n = d && d.t ? d.t.length : 0, o = {}; if (!n) return null;
    var lo = 0, hi = n - 1;
    if (t <= d.t[0]) hi = 0; else if (t >= d.t[n - 1]) lo = n - 1;
    else { while (hi - lo > 1) { var m = (lo + hi) >> 1; if (d.t[m] <= t) lo = m; else hi = m; } }
    if (hi < lo) lo = hi;
    var a = d.v[lo], b = d.v[Math.max(lo, hi)], span = d.t[Math.max(lo, hi)] - d.t[lo], f = span > 0 ? clamp((t - d.t[lo]) / span, 0, 1) : 0;
    for (var i = 0; i < d.k.length; i++) { var p = a[i], q = b[i]; o[d.k[i]] = typeof p === 'number' && typeof q === 'number' ? p + (q - p) * f : p; }
    return o;
  }

  function warn(l, fn, e) { var k = l.id + ':' + fn; if (WARNED[k]) return; WARNED[k] = 1; try { console.warn('cam layer ' + k, e); } catch (x) { } }
  function call(l, fn, args) { try { return typeof l[fn] === 'function' ? l[fn].apply(l, args || []) : undefined; } catch (e) { warn(l, fn, e); return undefined; } }
  function isOn(l) { return !!call(l, 'on'); }
  function add(def) {
    if (!def || !def.id) return null;
    LIST = LIST.filter(function (l) { return l.id !== def.id; }); LIST.push(def);
    LIST.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    if (ENV) call(def, 'mount', [ENV]);
    return def;
  }
  function get(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return null; }
  var ENV = null;
  function mount(env) { ENV = env; LIST.forEach(function (l) { call(l, 'mount', [env]); }); }
  function live(now, M, env) { LIST.forEach(function (l) { if (isOn(l)) call(l, 'live', [now, M, env]); }); }
  function recStart(info) { LIST.forEach(function (l) { if (isOn(l)) call(l, 'recStart', [info || {}]); }); }
  function recStop() { var out = {}; LIST.forEach(function (l) { if (!isOn(l)) return; var tr = call(l, 'recStop'); if (tr != null) out[l.id] = tr; }); return out; }
  /* before the videos are made: every layer with a track gets ready; one that cannot is left out of the videos */
  function prepare(tracks, info) {
    tracks = tracks || {}; var ok = {};
    return Promise.all(LIST.map(function (l) {
      if (tracks[l.id] == null) return null;
      var p; try { p = typeof l.prepare === 'function' ? l.prepare(tracks[l.id], info || {}) : null; } catch (e) { warn(l, 'prepare', e); return null; }
      return Promise.resolve(p).then(function () { ok[l.id] = tracks[l.id]; }, function (e) { warn(l, 'prepare', e); });
    })).then(function () { return ok; });
  }
  function draw(x, M, t, tracks) {
    if (!tracks) return;
    LIST.forEach(function (l) { if (tracks[l.id] == null || typeof l.draw !== 'function') return; x.save(); try { l.draw(x, M, t, tracks[l.id]); } catch (e) { warn(l, 'draw', e); } x.restore(); });
  }
  /* what the layers must fetch before this frame can be drawn: a Promise, or null when nothing has to wait */
  function seek(t, tracks) {
    var ps = null;
    LIST.forEach(function (l) { if (!tracks || tracks[l.id] == null || typeof l.seek !== 'function') return; var p; try { p = l.seek(t, tracks[l.id]); } catch (e) { warn(l, 'seek', e); return; }
      if (p && typeof p.then === 'function') (ps = ps || []).push(p.then(function () { }, function (e) { warn(l, 'seek', e); })); });
    return ps ? Promise.all(ps) : null;
  }
  function done(tracks) { LIST.forEach(function (l) { if (tracks && tracks[l.id] != null) call(l, 'done'); }); }
  /* the 3D button's choices; choosing one switches the others off (the phone runs one of them at a time) */
  function picks() { return LIST.filter(function (l) { return !!l.pick; }); }
  function chosen() { var p = picks(); for (var i = 0; i < p.length; i++) if (isOn(p[i])) return p[i].id; return ''; }
  function choose(id) {
    var ps = [];
    picks().forEach(function (l) { if (l.id === id) ps.push(call(l, 'set', [true])); else if (isOn(l)) ps.push(call(l, 'set', [false])); });
    var settle = function (p) { return Promise.resolve(p).then(function () { }, function () { }); };
    return Promise.all(ps.map(settle)).then(function () { return chosen(); });
  }
  function hasTrack(tracks) { for (var k in tracks || {}) if (tracks[k] != null) return true; return false; }

  return {add: add, get: get, list: function () { return LIST.slice(); }, mount: mount, live: live, recStart: recStart, recStop: recStop, prepare: prepare,
    draw: draw, seek: seek, done: done, picks: picks, chosen: chosen, choose: choose, hasTrack: hasTrack,
    box: box, crops: crops, cover: cover, whole: whole, map: map, timeline: timeline, at: at, _reset: function () { LIST = []; ENV = null; WARNED = {}; }};
});
