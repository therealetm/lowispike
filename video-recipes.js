/* video-recipes.js: recipes made from cooking videos (30 Dec 2026).
   The owner: "there are recipes in there that are very valuable. Or maybe we extract it and then put it into like a things to cook, you
   know, things you can cook that are insulin friendly." / "if we put it on the For You page, it needs to be spread out and silently put
   on the For You page" / "a lot of the videos are repetitive from the same creator".
   The server (supabase/functions/video-recipes) turns the saved words of a video into one insulin-friendly recipe in EN, DE and ES and
   keeps it; this file reads the finished ones (public.video_recipes_list) and shows them in two places:
   - the recipe list (Cook, not on screen since 1 Jan 2027): rows in the one recipe list, with the video's picture and "Video by @name"; a tap opens the recipe's page.
   - For You: ONE a day, never the same creator twice in a row while there is another one (spread()), posted as LOWiSPIKE, no
     notification, no badge. The play button opens the video at its creator, as with every For You video.
   Nothing here is written to an account. The list is kept on the phone for 12 hours (localStorage lowi.vr.v1). */
(function (root, factory) {
  var core = factory();
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }
  if (root.LowiVideoRecipes) return;
  root.LowiVideoRecipes = core.boot(root);
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var DAY = 864e5, START = Date.UTC(2026, 11, 30, 6), AHEAD = 5, KEEP = 30, HOLD = 12 * 36e5, KEY = 'lowi.vr.v1';
  var T = {
    by: ['Video by {w}', 'Video von {w}', 'Vídeo de {w}'], byNo: ['From a video', 'Aus einem Video', 'De un vídeo'],
    low: ['Insulin-friendly', 'Insulinfreundlich', 'Apto para la insulina'], need: ['You need', 'Du brauchst', 'Necesitas'], how: ['How to make it', 'So geht’s', 'Así se hace'],
    cook: ['Cook it', 'Kochen', 'Cocinar'], watch: ['Watch the video', 'Video ansehen', 'Ver el vídeo'], open: ['Open the recipe', 'Rezept öffnen', 'Abrir la receta']
  };
  function str(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* only what a recipe may hold reaches the page */
  function clean(raw) {
    var seen = {};
    return (Array.isArray(raw) ? raw : []).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      var id = String(x.id), url = String(x.url || ''), n = str(x.n, 80), e = Array.isArray(x.e) ? x.e : [];
      if (!/^\d{1,12}$/.test(id) || seen[id] || !n || !/^https:\/\/([a-z]+\.)?(tiktok|instagram)\.com\/[^\s"'<>]{2,200}$/.test(url)) return null;
      var ing = (Array.isArray(x.ing) ? x.ing : []).map(function (i, k) { return { n: str(i && i.n, 60), q: str(i && i.q, 30), e: str(e[k], 60) }; }).filter(function (i) { return i.n; });
      var steps = (Array.isArray(x.steps) ? x.steps : []).map(function (s) { return str(s, 260); }).filter(Boolean);
      if (ing.length < 2 || steps.length < 2) return null; seen[id] = 1;
      var img = String(x.img || ''), by = String(x.by || '').toLowerCase();
      return { id: id, url: url, n: n, by: /^[\w.]{1,40}$/.test(by) ? by : '', img: /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/tiktok\/\d{8,25}\.(jpg|webp|png)$/.test(img) ? img : '', ing: ing, steps: steps, swap: str(x.swap, 170), post: x.p === true };
    }).filter(Boolean);
  }
  /* the order for For You: the creator with the most left goes next, never the one who was just on */
  function spread(list) {
    var by = {}, keys = [], out = [], last = '';
    list.forEach(function (x) { var k = x.by || '#' + x.id; if (!by[k]) { by[k] = []; keys.push(k); } by[k].push(x); });
    while (out.length < list.length) {
      var best = '';
      keys.forEach(function (k) { if (by[k].length && k !== last && (!best || by[k].length > by[best].length)) best = k; });
      if (!best) best = last;   /* only this creator is left */
      out.push(by[best].shift()); last = best;
    }
    return out;
  }
  /* what For You shows at this moment: one more each day, the newest KEEP of them */
  function posts(list, now) {
    var a = spread(list.filter(function (x) { return x.img && !x.post; })), out = [];   /* 31 Dec 2026: what a member posted is on For You already */   /* a card without its picture would be an empty card */
    for (var i = 0; i < a.length; i++) {
      var ts = START + (i - AHEAD) * DAY; if (ts > now) break;
      var x = a[i], v = /\/(\d{8,25})\.\w+$/.exec(x.img);
      out.push({ id: 'vr-' + x.id, vr: x.id, ts: ts, plat: 'tiktok', url: x.url, who: 'LOWiSPIKE', cap: x.n, vis: 'tribe', meta: { thumb: x.img, vid: v ? v[1] : '', handle: x.by ? '@' + x.by : '' } });   /* no spike level here: the card would turn it into a percentage nobody measured */
    }
    return out.slice(-KEEP).reverse();
  }
  /* the shape the Kitchen's recipe list knows */
  function asRecipe(x) { return { id: 'vr:' + x.id, vr: x.id, n: x.n, e: '', r: 'ja', img: x.img, by: x.by, ing: x.ing.map(function (i) { return { n: i.n, g: '', q: i.q, en: i.e }; }), prep: [], make: x.steps.slice(), steps: x.steps.slice() }; }

  /* 31 Dec 2026 (the owner: "when someone sends their own link ... it doesn't get turned into what you made"): the recipe behind a
     member's own post, found by the video's number, or by the same link */
  function vidOf(s) { var m = /\/(?:video|photo|v)\/(\d{8,25})/.exec(String(s || '')) || /\/media\/tiktok\/(\d{8,25})\./.exec(String(s || '')); return m ? m[1] : ''; }
  function bare(u) { return String(u || '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase(); }
  function forPost(p, list) {
    if (!p || !p.url || !/(tiktok|instagram)\.com\//i.test(p.url)) return null; var m = p.meta || {}, v = /^\d{8,25}$/.test(String(m.vid || '')) ? String(m.vid) : vidOf(p.url) || vidOf(m.thumb), u = bare(p.url);
    return list.filter(function (x) { return (v && (vidOf(x.url) === v || vidOf(x.img) === v)) || bare(x.url) === u; })[0] || null;
  }

  var core = { forPost: forPost, T: T, KEY: KEY, START: START, AHEAD: AHEAD, KEEP: KEEP, clean: clean, spread: spread, posts: posts, asRecipe: asRecipe };

  core.boot = function (W) {
    var D = W.document, L = null, LANG = '', P = null, TRIED = 0, VER = (/[?&]v=([\w-]+)/.exec(D.currentScript && D.currentScript.src || '') || [])[1] || '';
    function lang() { var l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; }
    function t(k, v) { var s = T[k][{ en: 0, de: 1, es: 2 }[lang()]]; return v ? s.replace('{w}', v) : s; }
    function byLine(x) { return x.by ? t('by', '@' + x.by) : t('byNo'); }
    function stored() { try { var o = JSON.parse(W.localStorage.getItem(KEY) || 'null'); return o && o.l === lang() ? o : null; } catch (e) { return null; } }
    function list() { if (L && LANG === lang()) return L; var o = stored(); L = clean(o && o.list); LANG = lang(); return L; }
    /* asks at most every 12 hours; while the server is still working through the videos (few so far) once an hour */
    function load(again) {
      var l = lang(), c = W.LOWI_CFG || {}, o = stored(), n = list().length;
      if (P) return P;
      if ((!again && o && Date.now() - o.at < (n < 20 ? 36e5 : HOLD) && Date.now() >= o.at) || !c.url || !c.key || Date.now() - TRIED < 60000) return Promise.resolve(false);
      TRIED = Date.now();
      P = W.fetch(c.url + '/rest/v1/rpc/video_recipes_list', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_lang: l }) })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { P = null; if (!Array.isArray(j) || l !== lang()) return false; var a = clean(j), more = a.length !== n; L = a; LANG = l; try { W.localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), l: l, list: j })); } catch (e) { /* full: it is asked again next time */ } if (more) try { D.dispatchEvent(new W.CustomEvent('lowi-vr')); } catch (e) { } return more; }, function () { P = null; return false; });
      return P;
    }
    function get(id) { id = String(id).replace(/^vr[:-]/, ''); return list().filter(function (x) { return x.id === id; })[0] || null; }
    function post(id) { return /^vr-\d/.test(String(id)) ? posts(list(), Date.now()).filter(function (p) { return p.id === id; })[0] || null : null; }
    function feed() { load(); if (list().length) css(); return posts(list(), Date.now()); }
    function sized(u) { return W.LowiTikTok && W.LowiTikTok.sized ? W.LowiTikTok.sized(u, 720, 540) : u; }
    function css() {
      if (D.getElementById('vrCss')) return; var b = D.createElement('link'), s = D.createElement('style'); s.id = 'vrCss';
      b.rel = 'stylesheet'; b.href = 'bento.css' + (VER ? '?v=' + VER : ''); D.head.appendChild(b);   /* the bento parts; asked for when the first list is, so they are there before a page opens */
      s.textContent = '.vr{max-width:720px;margin:0 auto;padding:0 0 8px}.vr .bx-t{padding:14px}.vr-pic{padding:0!important;aspect-ratio:4/3;max-height:46vh}.vr-pic img{display:block;width:100%;height:100%;object-fit:cover}' +
        '.vr h2{margin:0;font-size:24px;font-weight:800;line-height:1.18;letter-spacing:-.01em;color:#fff;overflow-wrap:anywhere}.vr h3{margin:0 0 8px;font-size:17px;font-weight:800;color:#fff}.vr-l{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:8px;font-size:15px;color:#e8edf2}' +
        '.vr-low{padding:4px 10px;border-radius:9px;background:#9be38a;color:#08210a;font-weight:800;font-size:14px}.vr p{margin:8px 0 0;font-size:15px;line-height:1.4;color:#e8edf2}' +
        '.vr ul,.vr ol{list-style:none;margin:0;padding:0}.vr li{display:flex;gap:12px;align-items:flex-start;padding:9px 0;font-size:17px;line-height:1.35;color:#fff;border-top:1px solid rgba(255,255,255,.12)}.vr li:first-child{border-top:0}' +
        '.vr ul b{flex:1;min-width:0;font-weight:600;overflow-wrap:anywhere}.vr ul span{flex:none;max-width:46%;text-align:right;color:#ffd76a;font-weight:700}.vr ol i{width:30px;height:30px;border-radius:9px}.vr ol span{flex:1;min-width:0;padding-top:3px}' +
        'button.vr-chip{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;min-height:44px;margin:4px 0 2px;padding:0 10px 0 14px;border:1px solid rgba(155,227,138,.6);border-radius:12px;background:rgba(155,227,138,.16);color:#fff;font:700 15px/1.2 inherit;font-family:inherit;pointer-events:auto;cursor:pointer}.vr-chip svg{width:16px;height:16px}' +
        '.vr-go{display:grid;gap:8px;margin-top:8px}.vr-go .bx-btn{text-decoration:none}';
      D.head.appendChild(s);
    }
    /* 30 Dec 2026 (cook-film.js): this dish as a video with you in it, under the page's own two buttons */
    function film(x) { return x.img && W.LowiCookFilm ? W.LowiCookFilm.button({ src: sized(x.img), title: x.n, steps: x.ing.map(function (i) { return i.n; }) }) : ''; }
    function html(x, cook) {
      return '<div class="vr" data-noi18n><div class="bx">' + (x.img ? '<div class="bx-t bx-top bx-k-amber vr-pic"><img alt="" src="' + esc(sized(x.img)) + '" data-full="' + esc(x.img) + '" onerror="if(this.src!==this.dataset.full)this.src=this.dataset.full;else this.parentNode.hidden=true"></div>' : '') +
        '<div class="bx-t bx-high bx-k-green' + (x.img ? '' : ' bx-top') + '"><h2>' + esc(x.n) + '</h2><div class="vr-l"><span class="vr-low">' + esc(t('low')) + '</span><span>' + esc(byLine(x)) + '</span></div>' + (x.swap ? '<p>' + esc(x.swap) + '</p>' : '') + '</div>' +
        '<div class="bx-t bx-mid bx-k-yellow"><h3>' + esc(t('need')) + '</h3><ul>' + x.ing.map(function (i) { return '<li><b>' + esc(i.n) + '</b>' + (i.q ? '<span>' + esc(i.q) + '</span>' : '') + '</li>'; }).join('') + '</ul></div>' +
        '<div class="bx-t bx-mid bx-end bx-k-teal"><h3>' + esc(t('how')) + '</h3><ol>' + x.steps.map(function (s, i) { return '<li><i class="bx-i" aria-hidden="true">' + (i + 1) + '</i><span>' + esc(s) + '</span></li>'; }).join('') + '</ol></div></div>' +
        '<div class="vr-go">' + (cook ? '<button type="button" class="bx-btn" data-vr="cook">' + esc(t('cook')) + '</button>' : '') + '<button type="button" class="bx-btn' + (cook ? ' is-ghost' : '') + '" data-vr="watch">' + esc(t('watch')) + '</button></div>' + film(x) + '</div>';
    }
    /* the recipe's page. cook: what "Cook it" does (the Kitchen gives it); without it the video is the main button */
    function open(id, cook) {
      var x = get(id), R = W.LowiR2; if (!x || !R || !R.sheet) return false; css();
      var ov = R.sheet(html(x, typeof cook === 'function' || !!W.LowiCook), { full: true, cls: 'vr-ov' }); if (R.xBottom) R.xBottom(ov);
      ov.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('[data-vr]'); if (!b) return;
        if (b.getAttribute('data-vr') === 'cook') { if (typeof cook === 'function') { R.close(ov); cook('vr:' + x.id); } else W.LowiCook.open(asRecipe(x)); return; }   /* 1 Jan 2027: from For You too: cook-slides.js */
        var p = post('vr-' + x.id) || { url: x.url, meta: {} };
        if (W.LowiTikTok && W.LowiTikTok.open && W.LowiTikTok.open(p, b)) return;
        try { W.open(x.url, '_blank', 'noopener'); } catch (er) { }
      });
      return true;
    }
    /* For You: the way from the video to its recipe */
    function chip(p) {
      var x = p && p.vr ? get(p.vr) : forPost(p, list());
      if (!x) { var o = stored(); if (p && p.url && /(tiktok|instagram)\.com\//i.test(p.url) && o && p.ts > o.at - 2 * 36e5 && Date.now() - o.at > 15 * 60000) load(true); return ''; }   /* a fresh link: its recipe takes some minutes, so the list is asked again now and then */
      css(); return chipHTML(x);
    }
    function chipHTML(x) { return '<button type="button" class="vr-chip" data-vropen="' + esc(x.id) + '" aria-label="' + esc(t('open') + ': ' + x.n) + '"><span>' + esc(t('open')) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>'; }
    D.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-vropen]'); if (!b) return; e.preventDefault(); e.stopPropagation(); open(b.getAttribute('data-vropen')); }, true);
    /* the first list arrives while For You is on screen: it is drawn once more */
    D.addEventListener('lowi-vr', function () { try { if (W.TRIBE && W.TRIBE.renderForYou && D.getElementById('fyFeed')) { var f = D.getElementById('fyFeed'); if (!f.scrollTop) W.TRIBE.renderForYou(D.getElementById('cmFeed') || undefined); } } catch (e) { /* not on screen */ } });
    return { load: load, list: list, get: get, post: post, feed: feed, recipes: function () { load(); if (list().length) css(); return list().map(asRecipe); }, open: open, chip: chip, by: function (id) { var x = get(id); return x ? byLine(x) : ''; }, _core: core };
  };
  return core;
});
