/* course.js: mini courses on For You (30 Dec 2026).
   The owner: "we can send courses onto the For You page, our own courses ... it looks like it was just posted, but it's been posted by the
   owner ... Send a notification, you know, and then people can go through it, like a mini advert ... a course that was posted internally
   that lives on the For You page and only disappears not by swipe but by clicking done."
   - The card: the newest course a person has not finished stands on top of For You (TRIBE.renderForYou asks top()). It is part of the
     page, nothing pops up. Done puts it away; it is then a row at the end of For You (end()), so nobody loses it.
   - The course: one page, one video at a time, Back and Next, the place is remembered. Our own videos play here; a link opens at its
     creator, as everywhere on For You (fy-embed.js).
   - The owner only: a row on the New post page opens "New mini course": title, videos from the phone or links, one line each, the switch
     for one notification (n1-push course.ts: once per phone, never at night, only to people who allowed it). The words are translated.
   Server: public.courses, courses_list / course_save / course_drop (supabase/tx/courses_20261230.sql). No XP. */
(function (root, factory) {
  var core = factory();
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }
  if (root.LowiCourse) return;
  root.LowiCourse = core.boot(root);
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var KEY = 'lowi.course.v1', HOLD = 10 * 6e4, MAX = 12, BIG = 50 * 1024 * 1024;
  var T = {
    tag: ['Mini course by LOWiSPIKE', 'Mini-Kurs von LOWiSPIKE', 'Minicurso de LOWiSPIKE'], n: ['{n} videos', '{n} Videos', '{n} vídeos'], n1: ['1 video', '1 Video', '1 vídeo'], min: ['{n} min', '{n} Min.', '{n} min'],
    start: ['Start', 'Starten', 'Empezar'], on: ['Go on with video {n}', 'Weiter mit Video {n}', 'Seguir con el vídeo {n}'], again: ['Watch again', 'Noch mal ansehen', 'Ver otra vez'], done: ['Done', 'Fertig', 'Hecho'],
    of: ['Video {k} of {n}', 'Video {k} von {n}', 'Vídeo {k} de {n}'], back: ['Back', 'Zurück', 'Atrás'], next: ['Next video', 'Nächstes Video', 'Siguiente vídeo'], watch: ['Watch at its creator', 'Beim Creator ansehen', 'Ver en su creador'],
    put: ['Put away. You find it at the very end of For You.', 'Weggelegt. Du findest ihn ganz am Ende von „Für dich“.', 'Guardado. Lo encuentras al final de «Para ti».'], old: ['Mini courses you finished', 'Deine fertigen Mini-Kurse', 'Minicursos que terminaste'],
    gone: ['This mini course is not there any more', 'Diesen Mini-Kurs gibt es nicht mehr', 'Este minicurso ya no está'],
    mk: ['Mini course for everyone', 'Mini-Kurs für alle', 'Minicurso para todos'], mkS: ['A few videos in order. It stays on top until people tap Done.', 'Ein paar Videos der Reihe nach. Er bleibt oben, bis man auf Fertig tippt.', 'Unos vídeos en orden. Se queda arriba hasta que toquen Hecho.'],
    ttl: ['New mini course', 'Neuer Mini-Kurs', 'Nuevo minicurso'], what: ['What is it about?', 'Worum geht es?', '¿De qué trata?'], ex: ['What I eat in a day', 'Was ich an einem Tag esse', 'Lo que como en un día'],
    vids: ['Your videos, in this order', 'Deine Videos, in dieser Reihenfolge', 'Tus vídeos, en este orden'], none: ['No video yet. Add the first one.', 'Noch kein Video. Füge das erste hinzu.', 'Aún no hay vídeos. Añade el primero.'],
    line: ['One short line (optional)', 'Ein kurzer Satz (freiwillig)', 'Una frase corta (opcional)'], phone: ['+ From my phone', '+ Vom Handy', '+ De mi móvil'], link: ['+ Link', '+ Link', '+ Enlace'], linkP: ['Paste a TikTok, Instagram or YouTube link', 'TikTok-, Instagram- oder YouTube-Link einfügen', 'Pega un enlace de TikTok, Instagram o YouTube'],
    add: ['Add', 'Hinzufügen', 'Añadir'], up: ['Move up', 'Nach oben', 'Subir'], off: ['Remove', 'Entfernen', 'Quitar'], tell: ['Send a notification', 'Benachrichtigung senden', 'Enviar una notificación'], tellS: ['Once, never at night, only to people who allowed it.', 'Einmal, nie nachts, nur an Leute, die es erlaubt haben.', 'Una vez, nunca de noche, solo a quien lo permitió.'],
    post: ['Post for everyone', 'Für alle posten', 'Publicar para todos'], going: ['Uploading {k} of {n}…', 'Lädt hoch: {k} von {n} …', 'Subiendo {k} de {n}…'], last: ['Almost there…', 'Gleich fertig …', 'Casi listo…'],
    live: ['It is live, on top of For You.', 'Er ist da, ganz oben in „Für dich“.', 'Ya está, arriba en «Para ti».'], big: ['“{f}” is over 50 MB. Cut it shorter in your photos app, then add it again.', '„{f}“ ist größer als 50 MB. Kürze es in deiner Foto-App und füge es noch mal hinzu.', '“{f}” pesa más de 50 MB. Recórtalo en tu app de fotos y añádelo otra vez.'],
    badL: ['This is not a TikTok, Instagram or YouTube link.', 'Das ist kein TikTok-, Instagram- oder YouTube-Link.', 'Esto no es un enlace de TikTok, Instagram o YouTube.'], full: ['Twelve videos are the most.', 'Mehr als zwölf Videos gehen nicht.', 'Doce vídeos es el máximo.'],
    fail: ['It did not go through. Everything is still here, tap again.', 'Das hat nicht geklappt. Alles ist noch da, tippe noch mal.', 'No se ha enviado. Todo sigue aquí, toca otra vez.'], need: ['A title and one video, then it can go.', 'Ein Titel und ein Video, dann kann es losgehen.', 'Un título y un vídeo, y listo.'],
    own: ['Only you see this', 'Nur du siehst das', 'Solo lo ves tú'], del: ['Delete course', 'Kurs löschen', 'Borrar curso'], sure: ['Tap again to delete', 'Zum Löschen noch mal tippen', 'Toca otra vez para borrar'], deld: ['Deleted.', 'Gelöscht.', 'Borrado.']
  };
  var MEDIA = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/[A-Za-z0-9_\/-]+\.(mp4|mov|webm)$/, PIC = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/[A-Za-z0-9_\/-]+\.(jpg|webp|png)$/;
  var LINK = /^https:\/\/(?:(?:[a-z]+\.)?(?:tiktok|instagram|youtube)\.com\/[^\s"'<>]{2,250}|youtu\.be\/[A-Za-z0-9_?=&-]{6,80})$/;
  function str(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function words(o, l, n) { o = o && typeof o === 'object' ? o : {}; return str(o[l] || o.en || o.de || o.es, n); }
  /* only what a course may hold reaches the page */
  function clean(raw, l) {
    return (Array.isArray(raw) ? raw : []).map(function (x) {
      if (!x || !/^[0-9a-f-]{36}$/.test(String(x.id))) return null;
      var t = words(x.t, l, 80), it = (Array.isArray(x.items) ? x.items : []).map(function (i) {
        var v = String(i && i.v || ''), own = MEDIA.test(v); if (!own && !LINK.test(v)) return null;
        return { v: v, own: own, p: PIC.test(String(i.p || '')) ? i.p : '', c: words(i.c, l, 140), s: Math.max(0, Math.min(9999, +i.s || 0)) };
      }).filter(Boolean).slice(0, MAX);
      return t && it.length ? { id: x.id, at: +x.at || 0, t: t, items: it } : null;
    }).filter(Boolean);
  }
  /* a pasted link: the first one in the text, without what the platform hangs on behind the ? (YouTube keeps v=) */
  function linkOf(s) {
    var m = /https?:\/\/[^\s"'<>]+/.exec(String(s || '')), u = m ? m[0].replace(/^http:/, 'https:') : ''; if (!u) return '';
    if (!/youtu/.test(u)) u = u.split('?')[0]; else { var v = /[?&]v=([\w-]{6,20})/.exec(u); u = v ? 'https://www.youtube.com/watch?v=' + v[1] : u.split('?')[0]; }
    return LINK.test(u) ? u : '';
  }
  /* one text of lines goes to the translator and comes back as lines; anything else than the same number of lines is not used */
  function lines(txt, n) { var a = String(txt || '').split('\n').map(function (x) { return str(x, 200); }); return a.length === n ? a : null; }
  var core = { T: T, KEY: KEY, clean: clean, linkOf: linkOf, lines: lines, MAX: MAX, BIG: BIG };

  core.boot = function (W) {
    var D = W.document, LIST = null, ST = null, P = null, AT = 0, TRIED = 0, VER = (/[?&]v=([\w-]+)/.exec(D.currentScript && D.currentScript.src || '') || [])[1] || '', DR = null, ARM = '';
    function lang() { var l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || D.documentElement.lang || 'en'; } catch (e) { l = 'en'; } l = String(l).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; }
    function t(k, o) { var s = T[k][{ en: 0, de: 1, es: 2 }[lang()]]; for (var x in o) s = s.split('{' + x + '}').join(o[x]); return s; }
    function st() { if (ST) return ST; try { ST = JSON.parse(W.localStorage.getItem(KEY) || 'null'); } catch (e) { ST = null; } if (!ST || typeof ST !== 'object') ST = {}; ST.done = ST.done || {}; ST.step = ST.step || {}; if (!Array.isArray(ST.list)) ST.list = []; return ST; }
    function save() { try { W.localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { /* full: it is asked again next time */ } }
    function list() { return clean(st().list, lang()); }
    function get(id) { return list().filter(function (x) { return x.id === id; })[0] || null; }
    function cfg() { return W.LOWI_CFG || {}; }
    function owner() { try { return !!(W.LowiOwnerAdmin && W.LowiOwnerAdmin.isOwner && W.LowiOwnerAdmin.isOwner()); } catch (e) { return false; } }
    function toast(m) { try { (W.LowiR2 && W.LowiR2.toast ? W.LowiR2.toast : W.LowiHost.toast)(m); } catch (e) { } }
    /* asks at most every ten minutes, only while For You is on the screen (or a notification was tapped) */
    function load(now) {
      var c = cfg(), s = st(); if (P) return P;
      if (!c.url || !c.key || (!now && (Date.now() - (s.at || 0) < HOLD && Date.now() >= (s.at || 0) || Date.now() - TRIED < 30000))) return Promise.resolve(false);
      TRIED = Date.now();
      P = W.fetch(c.url + '/rest/v1/rpc/courses_list', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: '{}' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { P = null; if (!Array.isArray(j)) return false; var was = JSON.stringify(s.list); s.list = j; s.at = Date.now(); save(); if (JSON.stringify(j) !== was) repaint(); return true; }, function () { P = null; return false; });
      return P;
    }
    /* never moves the page under a person who is reading further down: it is there the next time For You is drawn */
    function repaint(top) { var f = D.getElementById('fyFeed'); if (!f || (!top && f.scrollTop > 40)) return; try { W.TRIBE.renderForYou(); } catch (e) { } if (top) { f = D.getElementById('fyFeed'); if (f) f.scrollTop = 0; } }

    /* ---------- the card on For You ---------- */
    function mins(x) { var s = x.items.reduce(function (a, i) { return a + i.s; }, 0); return s >= 30 ? ' · ' + t('min', { n: Math.max(1, Math.round(s / 60)) }) : ''; }
    function count(x) { return (x.items.length === 1 ? t('n1') : t('n', { n: x.items.length })) + mins(x); }
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
    function img(i, k) { var s = W.LowiTikTok && W.LowiTikTok.sized && /\/tiktok\//.test(i.p) ? W.LowiTikTok.sized(i.p, 360, 640) : i.p; return i.p ? '<img alt="" decoding="async" src="' + esc(s) + '" data-full="' + esc(i.p) + '" onerror="if(this.src!==this.dataset.full)this.src=this.dataset.full;else this.remove()">' : '<b>' + k + '</b>'; }
    function pics(x) { return x.items.slice(0, 4).map(function (i, k) { return '<span class="fcs-p">' + img(i, k + 1) + '</span>'; }).join(''); }
    function card(x) {
      var at = Math.min(st().step[x.id] || 0, x.items.length - 1);
      return '<section class="fcs bx" data-noi18n data-fcs-id="' + x.id + '" aria-label="' + esc(t('tag')) + '"><button type="button" class="bx-t bx-top bx-high bx-k-amber fcs-pics is-' + Math.min(4, x.items.length) + '" data-fcs="open" aria-label="' + esc(x.t) + '">' + pics(x) + '</button>' +
        '<div class="bx-t bx-mid bx-k-teal fcs-w"><span class="fcs-tag">' + esc(t('tag')) + '</span><h2>' + esc(x.t) + '</h2><p>' + esc(count(x)) + '</p></div>' +
        '<div class="bx-t bx-low bx-end bx-k-teal fcs-b"><button type="button" class="bx-btn" data-fcs="open">' + esc(at ? t('on', { n: at + 1 }) : t('start')) + '</button><button type="button" class="bx-btn is-ghost" data-fcs="done">' + esc(t('done')) + '</button>' +
        (owner() ? '<button type="button" class="fcs-own" data-fcs="del"><span>' + esc(t('own')) + '</span><b>' + esc(t('del')) + '</b></button>' : '') + '</div></section>';
    }
    function top() { load(); css(); var s = st(), x = list().filter(function (c) { return !s.done[c.id]; })[0]; return x ? card(x) : ''; }
    function end() { var s = st(), a = list().filter(function (c) { return s.done[c.id]; }); if (!a.length) return ''; return '<div class="fcs-old" data-noi18n><b>' + esc(t('old')) + '</b>' + a.map(function (x) { return '<button type="button" class="bx-t bx-low" data-fcs="open" data-id="' + x.id + '"><span class="fcs-p">' + img(x.items[0], 1) + '</span><span class="fcs-ot"><b>' + esc(x.t) + '</b><span>' + esc(count(x)) + '</span></span></button>'; }).join('') + '</div>'; }

    /* ---------- the course, one video at a time ---------- */
    var OV = null, CUR = null, K = 0;
    function open(id, k) {
      var x = get(id), R = W.LowiR2; if (!x || !R || !R.sheet || OV) return false; css(); CUR = x; K = Math.max(0, Math.min(x.items.length - 1, k == null ? st().done[id] ? 0 : st().step[id] || 0 : k));
      OV = R.sheet('<div class="fcs-pg" data-noi18n></div>', { full: true, cls: 'fcs-ov', onClose: function () { stop(); OV = null; CUR = null; repaint(); } });
      OV.addEventListener('click', tap); page(true); return true;
    }
    function stop() { var v = OV && OV.querySelector('video'); if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } } }
    function page(play) {
      var b = OV && OV.querySelector('.fcs-pg'), x = CUR, i = x && x.items[K], n = x ? x.items.length : 0, last = K === n - 1; if (!b || !i) return; stop();
      st().step[x.id] = K; save();
      b.innerHTML = '<div class="bx"><div class="bx-t bx-top bx-mid bx-k-teal fcs-w"><h2>' + esc(x.t) + '</h2><p>' + esc(t('of', { k: K + 1, n: n })) + '</p><div class="fcs-bar" aria-hidden="true">' + x.items.map(function (_, j) { return '<i' + (j <= K ? ' class="on"' : '') + '></i>'; }).join('') + '</div></div>' +
        (i.own ? '<div class="bx-t bx-high bx-k-amber fcs-v"><video playsinline controls preload="metadata"' + (i.p ? ' poster="' + esc(i.p) + '"' : '') + ' src="' + esc(i.v) + '"></video></div>'
          : '<button type="button" class="bx-t bx-high bx-k-amber fcs-v" data-fcs="out" aria-label="' + esc(t('watch')) + '">' + img(i, K + 1) + '<span class="fcs-out">' + PLAY + esc(t('watch')) + '</span></button>') +
        (i.c ? '<div class="bx-t bx-low bx-k-teal"><p class="fcs-c">' + esc(i.c) + '</p></div>' : '') +
        '<div class="bx-t bx-low bx-end bx-k-teal fcs-b' + (K ? ' is-2' : '') + '">' + (K ? '<button type="button" class="bx-btn is-ghost" data-fcs="prev">' + esc(t('back')) + '</button>' : '') + '<button type="button" class="bx-btn" data-fcs="' + (last ? 'done' : 'next') + '">' + esc(t(last ? 'done' : 'next')) + '</button></div></div>';
      for (var sc = b; sc && sc !== D.body; sc = sc.parentNode) if (sc.scrollTop) sc.scrollTop = 0;   /* Next stands at the bottom: the next video starts at the top */
      var v = b.querySelector('video');
      if (v && play) { var p = v.play(); if (p && p.catch) p.catch(function () { }); }   /* the tap on Start or Next is the tap for this video */
    }
    function done(id) { var s = st(), R = W.LowiR2; s.done[id] = Date.now(); delete s.step[id]; save(); if (OV) R.close(OV); repaint(true); toast(t('put')); }

    /* ---------- the owner: a new course ---------- */
    var MK = null;
    function make() {
      var R = W.LowiR2; if (!owner() || !R || !R.sheet || MK) return; css(); DR = DR || { t: '', a: [], tell: true, link: false, msg: '', busy: '' };
      MK = R.sheet('<div class="fcs-pg fcs-mk" data-noi18n></div>', { full: true, cls: 'fcs-ov', onClose: function () { MK = null; if (DR) setTimeout(function () { var f = onFy() && D.querySelector('#cmFeed .r3f-fab'); if (f) f.click(); }, 80); } });   /* Back is one step: the New post page it was opened from; the half-finished course is kept */
      MK.addEventListener('click', tap); MK.addEventListener('change', pick); MK.addEventListener('input', function (e) { var a = e.target.getAttribute('data-f'); if (a === 't') DR.t = e.target.value; else if (a === 'c') DR.a[+e.target.getAttribute('data-n')].c = e.target.value; ready(); });
      draw();
    }
    function ok() { return !!(DR && str(DR.t, 80) && DR.a.length && !DR.busy); }
    function ready() { var b = MK && MK.querySelector('[data-fcs="post"]'), n = MK && MK.querySelector('.fcs-need'); if (b) b.disabled = !ok(); if (n) n.hidden = ok() || !!DR.busy; }
    function draw() {
      var b = MK && MK.querySelector('.fcs-pg'); if (!b) return; var d = DR.busy ? ' disabled' : '';
      b.innerHTML = '<div class="bx"><div class="bx-t bx-top bx-mid bx-k-teal"><h2>' + esc(t('ttl')) + '</h2><label class="fcs-l" for="fcsT">' + esc(t('what')) + '</label><input class="fcs-in" id="fcsT" data-f="t" maxlength="80" autocomplete="off" placeholder="' + esc(t('ex')) + '" value="' + esc(DR.t) + '"' + d + '></div>' +
        '<div class="bx-t bx-mid bx-k-amber"><h3>' + esc(t('vids')) + '</h3>' + (DR.a.length ? '<ol class="fcs-list">' + DR.a.map(function (i, n) { return '<li><span class="fcs-p">' + (i.pic ? '<img alt="" src="' + esc(i.pic) + '">' : '<b>' + (n + 1) + '</b>') + '</span><div><input class="fcs-in" data-f="c" data-n="' + n + '" maxlength="140" autocomplete="off" aria-label="' + esc(t('line')) + ' ' + (n + 1) + '" placeholder="' + esc(t('line')) + '" value="' + esc(i.c) + '"' + d + '><span class="fcs-rowb">' + (n ? '<button type="button" data-fcs="up" data-n="' + n + '"' + d + '>' + esc(t('up')) + '</button>' : '') + '<button type="button" data-fcs="off" data-n="' + n + '"' + d + '>' + esc(t('off')) + '</button></span></div></li>'; }).join('') + '</ol>' : '<p class="fcs-none">' + esc(t('none')) + '</p>') +
        '<div class="fcs-add"><label class="bx-btn is-ghost' + (DR.busy ? ' is-off' : '') + '">' + esc(t('phone')) + '<input type="file" accept="video/*" multiple' + d + '></label><button type="button" class="bx-btn is-ghost" data-fcs="link"' + d + '>' + esc(t('link')) + '</button></div>' +
        (DR.link ? '<div class="fcs-add is-link"><input class="fcs-in" id="fcsL" type="url" autocomplete="off" placeholder="' + esc(t('linkP')) + '" aria-label="' + esc(t('linkP')) + '"' + d + '><button type="button" class="bx-btn" data-fcs="add"' + d + '>' + esc(t('add')) + '</button></div>' : '') + '</div>' +
        '<button type="button" class="bx-t bx-low bx-k-teal fcs-tell' + (DR.tell ? ' on' : '') + '" role="switch" aria-checked="' + DR.tell + '" data-fcs="tell"' + d + '><span><b>' + esc(t('tell')) + '</b><small>' + esc(t('tellS')) + '</small></span><i aria-hidden="true"></i></button>' +
        '<div class="bx-t bx-low bx-end bx-k-teal"><p class="fcs-msg" role="status"' + (DR.msg ? '' : ' hidden') + '>' + esc(DR.msg) + '</p><p class="fcs-need">' + esc(t('need')) + '</p><button type="button" class="bx-btn" data-fcs="post">' + esc(DR.busy || t('post')) + '</button></div></div>';
      ready();
    }
    /* a small still of the video and its length, made on the phone */
    function still(url) {
      return new Promise(function (res) {
        var v = D.createElement('video'), over = false, fin = function (o) { if (over) return; over = true; clearTimeout(tm); try { v.removeAttribute('src'); v.load(); } catch (e) { } res(o || {}); }, tm = setTimeout(fin, 6000);
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onerror = function () { fin(); };
        v.onloadeddata = function () { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch (e) { fin(); } };
        v.onseeked = function () { try { var c = D.createElement('canvas'), k = Math.min(1, 540 / v.videoWidth); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); var s = Math.round(v.duration) || 0; c.toBlob(function (b) { fin({ blob: b, s: s }); }, 'image/jpeg', .8); } catch (e) { fin(); } };
        v.src = url;
      });
    }
    function pick(e) {
      if (e.target.type !== 'file') return; var fs = [].slice.call(e.target.files || []); DR.msg = '';
      (function go() { var f = fs.shift(); if (!f) return draw(); if (DR.a.length >= MAX) { DR.msg = t('full'); return draw(); } if (f.size > BIG) { DR.msg = t('big', { f: str(f.name, 40) }); return go(); }
        var u = W.URL.createObjectURL(f); still(u).then(function (o) { W.URL.revokeObjectURL(u); DR.a.push({ f: f, c: '', s: o.s || 0, blob: o.blob || null, pic: o.blob ? W.URL.createObjectURL(o.blob) : '' }); if (MK) draw(); go(); }); })();
    }
    function addLink() {
      var i = MK.querySelector('#fcsL'), u = linkOf(i && i.value); if (!u) { DR.msg = t('badL'); return draw(); } if (DR.a.length >= MAX) { DR.msg = t('full'); return draw(); }
      var it = { v: u, c: '', s: 0, pic: '' }; DR.a.push(it); DR.link = false; DR.msg = ''; draw();
      if (W.LowiTikTok && W.LowiTikTok.isTikTok(u)) W.LowiTikTok.meta(u).then(function (m) { if (m && PIC.test(String(m.thumb || ''))) { it.pic = m.thumb; if (MK && !DR.busy) draw(); } });
    }
    /* the title and the lines in all three languages; without an answer everybody reads what was typed */
    function translate(a) {
      var c = cfg(), out = {}; return Promise.all(['en', 'de', 'es'].map(function (l) {
        return W.fetch(c.url + '/functions/v1/lowi-ai', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'translate', to: l, lang: l, text: a.join('\n') }) })
          .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { out[l] = lines(j && j.text, a.length); }, function () { });
      })).then(function () { return out; });
    }
    function send() {
      if (!ok()) return; var sb = null, uid = '', id = Date.now().toString(36), up = [], n = DR.a.length, say = function (m) { DR.busy = m; if (MK) draw(); };
      DR.msg = ''; say(t('going', { k: 1, n: n }));
      function put(name, blob, type) { var path = uid + '/course-' + id + '-' + name; return sb.storage.from('media').upload(path, blob, { contentType: type, upsert: true, cacheControl: '31536000' }).then(function (r) { if (r.error) throw r.error; return sb.storage.from('media').getPublicUrl(path).data.publicUrl; }); }
      function one(k) {
        if (k >= n) return Promise.resolve(); var i = DR.a[k]; say(t('going', { k: k + 1, n: n }));
        var ext = i.f ? /quicktime/.test(i.f.type) ? 'mov' : /webm/.test(i.f.type) ? 'webm' : 'mp4' : '';
        return (i.v ? Promise.resolve(i.v) : put(k + '.' + ext, i.f, i.f.type || 'video/mp4')).then(function (v) { i.v = v; return i.blob && !i.purl ? put(k + '.jpg', i.blob, 'image/jpeg') : i.purl || (PIC.test(i.pic) ? i.pic : ''); })
          .then(function (p) { i.purl = p; up.push({ v: i.v, p: p, s: i.s }); return one(k + 1); });
      }
      return W.LOWI_CLOUD_X.client().then(function (c) { sb = c; return sb.auth.getSession(); }).then(function (r) { uid = r.data.session.user.id; return one(0); })
        .then(function () { say(t('last')); return translate([str(DR.t, 80)].concat(DR.a.map(function (i) { return str(i.c, 140) || '-'; }))); })
        .then(function (tr) {
          var L = lang(), w = function (k, typed) { var o = {}; ['en', 'de', 'es'].forEach(function (l) { o[l] = l === L || !tr[l] ? typed : tr[l][k]; }); return o; };
          return sb.rpc('course_save', { p: { title: w(0, str(DR.t, 80)), tell: DR.tell, items: up.map(function (i, k) { var c = str(DR.a[k].c, 140); return { v: i.v, p: i.p, s: i.s, c: c ? w(k + 1, c) : {} }; }) } });
        }).then(function (r) { if (r.error) throw r.error; DR = null; if (MK) W.LowiR2.close(MK); return load(true); }).then(function () { return new Promise(function (go) { setTimeout(go, 400); }); }).then(function () { fy(); repaint(true); toast(t('live')); })
        .catch(function (e) { try { console.info('[LOWiSPIKE] course', e && (e.message || e)); } catch (x) { } if (DR) { DR.busy = ''; DR.msg = t('fail'); if (MK) draw(); else toast(t('fail')); } });
    }
    function onFy() { try { return D.getElementById('tab-foryou').classList.contains('active') && W.LowiRoomsUI.view() === 'fy'; } catch (e) { return false; } }
    function fy() { if (onFy()) return; try { (W.lowiOpen || W.goTab)('foryou'); } catch (e) { } setTimeout(function () { try { W.cmSeg('feed'); } catch (e) { } }, 350); }
    function drop(id, b) {
      if (ARM !== id) { ARM = id; b.querySelector('b').textContent = t('sure'); setTimeout(function () { ARM = ''; if (b.isConnected) b.querySelector('b').textContent = t('del'); }, 4000); return; }
      ARM = ''; var x = get(id); W.LOWI_CLOUD_X.client().then(function (sb) { return sb.rpc('course_drop', { p_id: id }).then(function (r) { if (r.error) throw r.error; var a = []; x.items.forEach(function (i) { [i.v, i.p].forEach(function (u) { var m = /\/media\/([^/]+\/course-[^/]+)$/.exec(u); if (m) a.push(m[1]); }); }); if (a.length) sb.storage.from('media').remove(a).then(function () { }, function () { }); }); })
        .then(function () { st().list = st().list.filter(function (c) { return c.id !== id; }); save(); repaint(true); toast(t('deld')); }, function () { toast(t('fail')); });
    }

    /* ---------- taps ---------- */
    function tap(e) {
      var b = e.target.closest && e.target.closest('[data-fcs]'); if (!b || b.disabled) return; var a = b.getAttribute('data-fcs'), n = +b.getAttribute('data-n'), host = b.closest('[data-fcs-id]'), id = b.getAttribute('data-id') || (host && host.getAttribute('data-fcs-id')) || (CUR && CUR.id);
      e.preventDefault(); e.stopPropagation();
      if (a === 'open') return open(id); if (a === 'done') return done(id); if (a === 'del') return drop(id, b); if (a === 'make') return make();
      if (a === 'next') { K++; return page(true); } if (a === 'prev') { K--; return page(false); }
      if (a === 'out') { var i = CUR.items[K], p = { url: i.v, plat: 'tiktok', meta: { thumb: i.p, vid: (/\/(\d{8,25})\.\w+$/.exec(i.p) || [])[1] || '' } }; if (W.LowiTikTok && W.LowiTikTok.isTikTok(i.v) && W.LowiTikTok.open && W.LowiTikTok.open(p, b)) return; try { W.open(i.v, '_blank', 'noopener'); } catch (er) { } return; }
      if (!DR || DR.busy) return;
      if (a === 'off') { DR.a.splice(n, 1); return draw(); } if (a === 'up') { DR.a.splice(n - 1, 0, DR.a.splice(n, 1)[0]); return draw(); }
      if (a === 'link') { DR.link = !DR.link; draw(); var f = MK.querySelector('#fcsL'); if (f) f.focus(); return; } if (a === 'add') return addLink(); if (a === 'tell') { DR.tell = !DR.tell; return draw(); } if (a === 'post') return send();
    }
    D.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.fcs,.fcs-old,.fcs-row')) tap(e); });
    /* the owner's row on the New post page (the page For You's + opens) */
    function row() {
      var sh = D.getElementById('sheet'), box = sh && sh.querySelector('.r3f-post'); if (!box || !box.querySelector('#r3fCompose') || box.querySelector('.fcs-row') || !owner()) return; css();
      box.insertAdjacentHTML('beforeend', '<button type="button" class="fcs-row bx-t bx-low bx-k-amber" data-fcs="make" data-noi18n><i class="bx-i" aria-hidden="true">' + PLAY + '</i><span><b>' + esc(t('mk')) + '</b><small>' + esc(t('mkS')) + '</small></span></button>');
    }
    function watch() { var sh = D.getElementById('sheet'); if (!sh || sh.__fcs) return; sh.__fcs = true; new W.MutationObserver(row).observe(sh, { childList: true }); row(); }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', watch); else watch();
    /* a tapped notification (lis-push.js, course:<id>) */
    function show(id) { fy(); var go = function () { if (!open(id)) toast(t('gone')); }; if (get(id)) return setTimeout(go, 500); load(true).then(go); }

    function css() {
      if (D.getElementById('fcsCss')) return; var b = D.createElement('link'), s = D.createElement('style'); s.id = 'fcsCss';
      b.rel = 'stylesheet'; b.href = 'bento.css' + (VER ? '?v=' + VER : ''); D.head.appendChild(b);
      s.textContent = '.fcs{margin:0 0 12px!important}.fcs-pics{display:grid!important;gap:5px;padding:5px!important;grid-template-columns:repeat(4,minmax(0,1fr))}.fcs-pics.is-1{grid-template-columns:minmax(0,1fr)}.fcs-pics.is-2{grid-template-columns:repeat(2,minmax(0,1fr))}.fcs-pics.is-3{grid-template-columns:repeat(3,minmax(0,1fr))}' +
        '.fcs-p{position:relative;display:grid;place-items:center;overflow:hidden;border-radius:12px;background:linear-gradient(160deg,#3a2a18,#141414);aspect-ratio:9/16;color:#ffb866;font-size:20px}.fcs-pics .fcs-p{max-height:230px;width:100%}.fcs-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
        '.fcs .bx-btn{color:#04211f!important;font-weight:800!important}.fcs .bx-btn.is-ghost{color:#fff!important}' +
        '.fcs h2,.fcs-pg h2{margin:0;font-size:22px;font-weight:800;line-height:1.2;color:#fff;overflow-wrap:anywhere}.fcs-pg h3{margin:0 0 8px;font-size:17px;font-weight:800;color:#fff}.fcs-tag{display:block;margin:0 0 4px;font-size:14px;font-weight:700;color:#5eead4}.fcs-w p{margin:4px 0 0;font-size:15px;color:#e8edf2}' +
        '.fcs-b{display:grid!important;gap:8px}.fcs-b.is-2{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}.fcs-own{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:0 6px;border:0;background:none;color:#cfd8df;font:500 14px/1.2 inherit;font-family:inherit}.fcs-own b{color:#ff9d95;font-weight:700}' +
        '.fcs-pg{max-width:560px;margin:0 auto;padding:0 0 8px}.fcs-bar{display:flex;gap:5px;margin-top:10px}.fcs-bar i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.2)}.fcs-bar i.on{background:#5eead4}' +
        '.fcs-v{padding:5px!important;display:grid!important;place-items:center}.fcs-v video,.fcs-v img{display:block;width:100%;height:max(210px,min(56vh,620px,100vh - 420px));height:max(210px,min(56dvh,620px,100dvh - 420px));object-fit:contain;border-radius:11px;background:#000}.fcs-v>b{display:grid;place-items:center;height:40vh}.fcs-out{display:flex;align-items:center;gap:8px;min-height:44px;font-size:17px;font-weight:800;color:#fff}.fcs-out svg{width:26px;height:26px;color:#ffb866}.fcs-c{margin:0;font-size:17px;line-height:1.4;color:#fff;overflow-wrap:anywhere}' +
        '.fcs-l{display:block;margin:12px 0 6px;font-size:15px;font-weight:700;color:#e8edf2}.fcs-in{box-sizing:border-box;width:100%;min-height:48px;padding:0 12px;border:1px solid rgba(255,255,255,.3);border-radius:12px;background:#0b0b0b;color:#fff;font:500 16px/1.3 inherit;font-family:inherit}.fcs-in::placeholder{color:#a9b4bd}' +
        '.fcs-list{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:10px}.fcs-list li{display:grid;grid-template-columns:62px minmax(0,1fr);gap:10px;align-items:start}.fcs-list .fcs-p{width:62px}.fcs-rowb{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.fcs-rowb button{min-height:44px;padding:0 12px;white-space:nowrap;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font:600 15px/1 inherit;font-family:inherit}' +
        '.fcs-none,.fcs-need,.fcs-msg{margin:0 0 10px;font-size:15px;line-height:1.4;color:#e8edf2}.fcs-msg{color:#ffd76a;font-weight:700}.fcs-add{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:8px}.fcs-add.is-link{margin-top:8px}.fcs-add label{position:relative;overflow:hidden}.fcs-add label input{position:absolute;inset:0;opacity:0;font-size:0}.fcs-add .is-off{opacity:.55}' +
        '.fcs-tell{display:flex!important;align-items:center;gap:14px}.fcs-tell span{flex:1;min-width:0}.fcs-tell b,.fcs-row b{display:block;font-size:17px;font-weight:800;color:#fff}.fcs-tell small,.fcs-row small{display:block;margin-top:3px;font-size:14px;line-height:1.35;color:#d5dde3}.fcs-tell i{flex:none;position:relative;width:52px;height:30px;border-radius:10px;background:rgba(255,255,255,.22)}.fcs-tell i::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:8px;background:#fff}.fcs-tell.on i{background:#2dd4bf}.fcs-tell.on i::after{left:25px}' +
        '.fcs-row{display:flex!important;align-items:center;gap:12px;margin-top:10px!important}.fcs-row span{flex:1;min-width:0}.fcs-old{width:min(300px,74vw);margin:18px 0 0;text-align:left;display:grid;gap:8px}.fcs-old>b{font-size:16px;color:#fff}.fcs-old .bx-t{display:flex;align-items:center;gap:12px;padding:8px}.fcs-old .fcs-p{flex:none;width:40px}.fcs-ot{min-width:0}.fcs-ot b{display:block;font-size:16px;color:#fff;overflow-wrap:anywhere}.fcs-ot span{font-size:14px;color:#d5dde3}';
      D.head.appendChild(s);
    }
    return { top: top, end: end, open: open, show: show, make: make, load: load, list: list };
  };
  return core;
});
