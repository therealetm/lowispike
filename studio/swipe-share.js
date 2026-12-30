/* LOWiSPIKE Studio · Share a video into the Swipe file (16 Dec 2026, Emmanuel: "I could have also copied the link, put it into our app.
   It then gives us the text, which then is saved so it knows what's good. And then also how many views it's got ... this person can be
   used as a reference, as a swipe file. And also I can easily translate it into German and also remix it so it sounds something like how
   I write stuff ... you click on share and then there's a shortcut to the app that then does everything in the back end").
   - Share: both manifests carry a share_target (GET title / text / url). Android puts the installed app in the share sheet; the Studio
     opens with ?url= / ?text= (the link often sits inside text) and runs the flow at once. iPhone has no share target for web apps.
   - Paste link: one big button at the top of the Swipe file reads the clipboard inside the tap (navigator.clipboard.readText); when the
     phone says no, a small box opens to paste by hand.
   - The flow, no more taps: link -> studio-ai "words" -> one card in the Swipe file (cover, creator, caption, spoken words, text on
     screen, link, date, views when known; src 'share'). The owner's card goes into the Swipe file itself (DOC.swipe), everyone else's
     onto their own account (studio/accounts.js swipe). The same link again opens the card that is there ("Already in your Swipe file").
   - On the card: All videos from @creator (the reference: the Swipe file filtered to that creator), In English / German / Spanish
     (studio-ai "translate", kept on the card), Copy, and In my words (studio-ai "remix", in the person's own voice from 2 or 3 of their
     own captions kept on this phone). In my words shows only when the server answers that action; an old server (bad_action) hides it.
   - 19 Dec 2026: the languages are the picker of studio/langs.js (quick chips, "Your language" with type-ahead, any major language). */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioShare) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    paste: ['Paste link', 'Link einfügen', 'Pegar enlace'],
    pasteA: ['Paste a TikTok or Instagram link: the video is saved here with its words', 'TikTok- oder Instagram-Link einfügen: das Video wird hier mit seinem Text gespeichert', 'Pega un enlace de TikTok o Instagram: el vídeo se guarda aquí con su texto'],
    reading: ['Reading the video… (up to a minute)', 'Lese das Video… (bis zu einer Minute)', 'Leyendo el vídeo… (hasta un minuto)'],
    savedOk: ['Saved in your Swipe file', 'In deiner Swipe-Datei gespeichert', 'Guardado en tu archivo de swipe'],
    dup: ['Already in your Swipe file', 'Schon in deiner Swipe-Datei', 'Ya está en tu archivo de swipe'],
    noLink: ['No video link found. In TikTok tap Share, then Copy link.', 'Kein Videolink gefunden. In TikTok auf Teilen, dann Link kopieren.', 'No hay enlace de vídeo. En TikTok toca Compartir y luego Copiar enlace.'],
    badShare: ['Share a TikTok or Instagram video to save it here.', 'Teile ein TikTok- oder Instagram-Video, um es hier zu speichern.', 'Comparte un vídeo de TikTok o Instagram para guardarlo aquí.'],
    manual: ['Paste the link here', 'Link hier einfügen', 'Pega el enlace aquí'], save: ['Save', 'Speichern', 'Guardar'],
    limit: ['That is enough for today. Try again tomorrow.', 'Für heute ist genug. Morgen wieder.', 'Por hoy es suficiente. Mañana otra vez.'],
    fail: ['That did not work. Try again in a moment.', 'Das hat nicht geklappt. Versuch es gleich nochmal.', 'No funcionó. Inténtalo de nuevo en un momento.'],
    said: ['What is said', 'Was gesagt wird', 'Lo que se dice'], screen: ['Text on screen', 'Text im Bild', 'Texto en pantalla'], cap: ['Caption', 'Beschreibung', 'Descripción'],
    copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'],
    onlyCap: ['Only the caption could be read from this video.', 'Von diesem Video ließ sich nur die Beschreibung lesen.', 'De este vídeo solo se pudo leer la descripción.'],
    langs: ['Put it in another language', 'In eine andere Sprache bringen', 'Pasarlo a otro idioma'],
    en: ['In English', 'Auf Englisch', 'En inglés'], de: ['In German', 'Auf Deutsch', 'En alemán'], es: ['In Spanish', 'Auf Spanisch', 'En español'],
    orig: ['Original', 'Original', 'Original'], trWait: ['Translating…', 'Übersetze…', 'Traduciendo…'],
    mine: ['In my words', 'In meinen Worten', 'Con mis palabras'], mineS: ['The same text, the way you write', 'Derselbe Text, so wie du schreibst', 'El mismo texto, como tú escribes'],
    mineWait: ['Writing it your way…', 'Schreibe es auf deine Art…', 'Escribiéndolo a tu manera…'],
    howH: ['How do you write? Paste 2 or 3 of your own captions', 'Wie schreibst du? Füg 2 oder 3 deiner eigenen Beschreibungen ein', '¿Cómo escribes? Pega 2 o 3 de tus propias descripciones'],
    howS: ['One empty line between them. They stay on this phone.', 'Eine leere Zeile dazwischen. Sie bleiben auf diesem Handy.', 'Una línea vacía entre ellas. Se quedan en este móvil.'],
    howGo: ['Save and write', 'Speichern und schreiben', 'Guardar y escribir'], howEdit: ['Change my captions', 'Meine Beschreibungen ändern', 'Cambiar mis descripciones'],
    yours: ['Your version', 'Deine Version', 'Tu versión'],
    more: ['All videos from {h}', 'Alle Videos von {h}', 'Todos los vídeos de {h}'], moreS: ['{n} in your Swipe file', '{n} in deiner Swipe-Datei', '{n} en tu archivo de swipe'],
    rm: ['Remove from my Swipe file', 'Aus meiner Swipe-Datei entfernen', 'Quitar de mi archivo de swipe'], rmQ: ['Tap again to remove', 'Nochmal tippen zum Entfernen', 'Toca otra vez para quitar']
  };
  var t = function (k) { return T[k][I]; };
  var BUSY = false, MSG = '', SPIN = false, MANUAL = false, ORIG = '', SHOWN = {}, WORK = {}, REMIX = null, HOW = {};
  var VKEY = 'lowi.studio.voice.v1', NOKEY = 'lowi.studio.remix.no2'   /* 16 Dec 2026: the server knows remix now; phones that noted 'no' ask again at once */;

  /* ---------- the link in whatever was pasted or shared ---------- */
  function linkOf(text) {
    text = String(text || '');
    if (W.StudioWords && W.StudioWords.detect) { var d = W.StudioWords.detect(text), v = d.videos.filter(function (x) { return x.pf !== 'YouTube'; })[0]; return v ? v.url : ''; }
    var m = /https?:\/\/(?:[a-z0-9-]+\.)*(?:tiktok\.com|instagram\.com)\/[^\s<>"']+/i.exec(text); return m ? m[0].replace(/[),.;!?]+$/, '') : '';
  }
  function handleOf(j, link) {
    var h = String(j && j.handle || '').trim(), m = /tiktok\.com\/(@[\w.]+)/i.exec(link || '');
    if (h) return h.charAt(0) === '@' ? h : '@' + h;
    return m ? m[1].replace(/\.$/, '') : '';
  }
  function firstLine(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean)[0] || ''; }

  /* ---------- the Paste link box (under the search of the Swipe file, studio/index.html paintTop / paintHubTop) ---------- */
  var CLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></svg>';
  function boxHTML() {
    return '<button type="button" class="ld-btn ld-btn--primary ld-btn--block ss-paste" data-ss="paste" aria-label="' + esc(t('pasteA')) + '"' + (BUSY ? ' disabled' : '') + '>' + CLIP + '<span>' + esc(t('paste')) + '</span></button>' +
      (MSG ? '<p class="ss-st" role="status">' + (SPIN ? '<span class="vw-spin" aria-hidden="true"></span>' : '') + esc(MSG) + '</p>' : '') +
      (MANUAL && !BUSY ? '<div class="ss-in"><input class="ld-field" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t('manual')) + '" aria-label="' + esc(t('manual')) + '"><button type="button" class="ld-btn ld-btn--glass" data-ss="go">' + esc(t('save')) + '</button></div>' : '');
  }
  function mount(top) {
    var p = top && top.parentNode; if (!p) return;
    var box = p.querySelector(':scope > .ss-box');
    if (!box) { box = D.createElement('div'); box.className = 'ss-box'; box.innerHTML = boxHTML(); }
    if (box.previousElementSibling !== top) p.insertBefore(box, top.nextSibling);
  }
  function paint() { D.querySelectorAll('.ss-box').forEach(function (b) { var v = b.querySelector('.ss-in input'), keep = v ? v.value : ''; b.innerHTML = boxHTML(); var v2 = b.querySelector('.ss-in input'); if (v2 && keep) v2.value = keep; }); }
  function say(m, spin) { MSG = m || ''; SPIN = !!spin; paint(); }
  function focusIn() { setTimeout(function () { var i = D.querySelector('.ss-box .ss-in input'); try { if (i) i.focus(); } catch (e) { } }, 40); }

  /* the clipboard is read inside the tap (iPhone asks with its own Paste bubble); no permission or nothing there: the small box */
  function paste() {
    if (BUSY) return;
    var cb = W.navigator && navigator.clipboard;
    if (!cb || !cb.readText) { MANUAL = true; say(''); focusIn(); return; }
    var p; try { p = cb.readText(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(function (txt) {
      if (!linkOf(txt)) { MANUAL = true; say(t('noLink')); focusIn(); return; }
      MANUAL = false; return run(txt, 'paste');
    }, function () { MANUAL = true; say(''); focusIn(); });
  }

  /* ---------- the flow: link -> words -> saved card -> open ---------- */
  function run(text, from) {
    var link = linkOf(text);
    if (!link) { say(t(from === 'share' ? 'badShare' : 'noLink')); return Promise.resolve(null); }
    if (BUSY) return Promise.resolve(null);
    var have = S.byLink && S.byLink(link);
    if (have) { say(''); S.toast(t('dup')); S.openCard(have.id); return Promise.resolve(have); }
    BUSY = true; MANUAL = false; say(t('reading'), true);
    return S.ai({action: 'words', link: link}).then(function (j) {
      var h = handleOf(j, link), au = String(j.author || '').trim(), same = au.replace(/^@/, '').toLowerCase() === h.replace(/^@/, '').toLowerCase();
      var o = {id: 'V' + Date.now().toString(36).toUpperCase() + 'S', ts: Date.now(), src: 'share', link: link,
        creator: [au, h && !same ? h : ''].filter(Boolean).join(' ') || h, handle: h, views: Math.max(0, Math.round(+j.views || 0)),
        caption: String(j.caption || '').slice(0, 2200), transcript: String(j.transcript || '').slice(0, 6000), onscreen: String(j.onscreen || '').slice(0, 2000),
        transcribed: !!j.transcribed, thumb: String(j.thumb || ''), strategy: [], why: ''};
      o.hook = firstLine(o.onscreen) || firstLine(o.caption) || firstLine(o.transcript);
      return S.shareAdd(o).then(function () { BUSY = false; say(''); S.toast(t('savedOk')); S.openCard(o.id); return o; });
    }).catch(function (e) {
      BUSY = false; var m = String(e && e.message || '');
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { if (ORIG) try { history.replaceState(null, '', ORIG); } catch (x) { } say(''); W.StudioMember.sheet('ai'); return null; }   /* after signing in the app comes back to the shared link */
      say((W.StudioHelper && W.StudioHelper.why(e)) || (m === 'limit' ? t('limit') : m === 'bad_link' ? t('noLink') : t('fail'))); return null;
    });
  }

  /* ---------- the saved card (studio/index.html open(): a card with src 'share' draws this instead of the study rows) ---------- */
  function card(id) { return (S.sw ? S.sw() : []).filter(function (x) { return x.id === id; })[0] || null; }
  function shown(x) { var l = SHOWN[x.id]; return l && x.tr && x.tr[l] ? x.tr[l] : x; }
  function mainText(v) { return v.onscreen || v.transcript || v.caption || ''; }
  function block(k, txt, key) {
    return txt ? '<div class="vw-b"><div class="vw-bh"><b>' + esc(t(k)) + '</b><button type="button" class="pill" data-ss="copy" data-k="' + key + '">' + esc(t('copy')) + '</button></div><p class="vw-tx">' + esc(txt) + '</p></div>' : '';
  }
  function samples() { try { var a = JSON.parse(localStorage.getItem(VKEY) || '[]'); return Array.isArray(a) ? a.filter(function (s) { return typeof s === 'string' && s.trim(); }).slice(0, 5) : []; } catch (e) { return []; } }
  function cardHTML(x) {
    var v = shown(x), l = SHOWN[x.id] || '', w = WORK[x.id] || '', h = x.handle || ((String(x.creator || '').match(/@[\w.]+/) || [])[0] || '');
    if (REMIX === null) probe();
    var n = h ? (S.sw ? S.sw() : []).filter(function (c) { return (String(c.creator || '') + ' ' + (c.handle || '')).toLowerCase().indexOf(h.toLowerCase()) >= 0; }).length : 0;
    var chev = '<span class="ld-chev" aria-hidden="true">›</span>';
    var hw = HOW[x.id], sm = samples(), rmx = x.remix && x.remix.text;
    return '<div class="ss-card" data-id="' + esc(x.id) + '">' +
      (h ? '<div class="ld-list"><button type="button" class="ld-row st-row" data-ss="who" data-h="' + esc(h) + '"><span class="ld-row-tx"><b>' + esc(t('more').replace('{h}', h)) + '</b><small>' + esc(t('moreS').replace('{n}', n)) + '</small></span>' + chev + '</button></div>' : '') +
      langsHTML(x, l, w) +
      (w ? '<p class="ss-st" role="status"><span class="vw-spin" aria-hidden="true"></span>' + esc(t(w === 'tr' ? 'trWait' : 'mineWait')) + '</p>' : '') +
      (x.transcribed === false ? '<p class="note">' + esc(t('onlyCap')) + '</p>' : '') +
      block('screen', v.onscreen, 'onscreen') + block('said', v.transcript, 'transcript') + block('cap', v.caption, 'caption') +
      (REMIX ? '<div class="ss-mine">' + (rmx ? block('yours', x.remix.text, 'remix') : '') +
        (hw ? '' : '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-ss="mine"' + (w ? ' disabled' : '') + '>' + esc(t('mine')) + '</button><p class="note ss-c">' + esc(t('mineS')) + '</p>') +
        (hw ? '<label class="ld-label" for="ssHow">' + esc(t('howH')) + '</label><textarea id="ssHow" class="ld-field st-area" rows="6">' + esc(sm.join('\n\n')) + '</textarea><p class="note">' + esc(t('howS')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-ss="how">' + esc(t('howGo')) + '</button>'
          : sm.length ? '<button type="button" class="ss-link" data-ss="howedit">' + esc(t('howEdit')) + '</button>' : '') + '</div>' : '') +
      (x.own ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block ss-rm" data-ss="rm">' + esc(t('rm')) + '</button>' : '') +
      '</div>';
  }
  /* 19 Dec 2026 (any language, studio/langs.js): the quick chips (the app's language, the last ones used on this phone, English, German,
     Spanish, Japanese) and the field "Your language" with its matches. Without langs.js the three old chips stay. */
  function langsHTML(x, l, w) {
    var orig = l ? '<button type="button" class="pill" data-ss="lang" data-l=""' + (w ? ' disabled' : '') + '>' + esc(t('orig')) + '</button>' : '';
    if (W.StudioLangs && StudioLangs.html) return StudioLangs.html({id: 'ssLang-' + x.id, attr: 'data-ss="lang"', on: l, off: !!w, title: t('langs'), extra: orig});
    return '<div class="vw-tr"><b>' + esc(t('langs')) + '</b><div class="vw-chips">' + ['en', 'de', 'es'].map(function (k) { return '<button type="button" class="pill" data-ss="lang" data-l="' + k + '" aria-pressed="' + (l === k) + '"' + (w ? ' disabled' : '') + '>' + esc(t(k)) + '</button>'; }).join('') + orig + '</div></div>';
  }
  function repaint(id) {
    var x = card(id), el = D.querySelector('.ss-card[data-id="' + (W.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (!x || !el) return;
    var LG = W.StudioLangs, sel = LG && LG.keep ? LG.keep('ssLang-' + id) : null;   /* a redraw while the person types keeps the field */
    el.outerHTML = cardHTML(x); if (sel) LG.back('ssLang-' + id, sel);
  }
  function repaintAll() { D.querySelectorAll('.ss-card[data-id]').forEach(function (el) { repaint(el.getAttribute('data-id')); }); }

  /* does the server know "remix"? An empty text answers bad_request (nothing counted); an older server answers bad_action. Say nothing. */
  function probe() {
    REMIX = false;
    try { var no = +localStorage.getItem(NOKEY) || 0; if (Date.now() - no < 12 * 3600e3) return; } catch (e) { }
    var call = S.ai1 || S.ai;
    call({action: 'remix', text: ''}).then(function () { REMIX = true; repaintAll(); }, function (e) {
      var m = String(e && e.message || '');
      if (m === 'bad_action') { try { localStorage.setItem(NOKEY, String(Date.now())); } catch (x) { } return; }
      if (m === 'bad_request') { REMIX = true; repaintAll(); }
    });
  }
  function translate(x, to) {
    if (WORK[x.id]) return;
    if (!to) { delete SHOWN[x.id]; return repaint(x.id); }
    /* 19 Dec 2026: any language of studio/langs.js. `to` is a code of that list; en / de / es go to the server as before, every other
       language by its English name (an older server understands that too). A language the server refuses is said in words. */
    var LG = W.StudioLangs, row = LG && LG.get ? LG.get(to) : null, send = to;
    if (row) { to = row.c; send = LG.wire(to); } else if (['en', 'de', 'es'].indexOf(to) < 0) return;
    var keep = function () { if (LG && LG.remember) LG.remember(to); };   /* the last languages used come first among the chips */
    if (x.tr && x.tr[to]) { keep(); SHOWN[x.id] = to; return repaint(x.id); }
    var parts = [x.transcript || '', x.onscreen || '', x.caption || ''], SEP = '\n§§§\n';
    var one = function (s) { return s ? S.ai({action: 'translate', text: s.slice(0, 6000), to: send}).then(function (j) { return j.text || ''; }) : Promise.resolve(''); };
    var all = parts.join(SEP);
    WORK[x.id] = 'tr'; repaint(x.id);
    var p = all.length <= 5900 ? one(all).then(function (r) { var o = r.split(/\s*§§§\s*/); return o.length === 3 ? o : Promise.all(parts.map(one)); }) : Promise.all(parts.map(one));
    p.then(function (o) {
      var tr = {}; for (var k in (x.tr || {})) tr[k] = x.tr[k]; tr[to] = {transcript: parts[0] ? o[0] : '', onscreen: parts[1] ? o[1] : '', caption: parts[2] ? o[2] : ''};
      delete WORK[x.id]; SHOWN[x.id] = to; x.tr = tr; keep();
      return S.sharePatch(x.id, {tr: tr}).catch(function () { }).then(function () { repaint(x.id); });
    }, function (e) {
      delete WORK[x.id]; repaint(x.id); var m = String(e && e.message);
      S.toast(m === 'limit' ? t('limit') : (m === 'bad_lang' || m === 'bad_request') && LG && LG.notYet && ['en', 'de', 'es'].indexOf(to) < 0 ? LG.notYet(to) : t('fail'));
    });
  }
  function remix(x) {
    if (WORK[x.id]) return;
    var sm = samples(); if (!sm.length) { HOW[x.id] = true; repaint(x.id); setTimeout(function () { var a = D.getElementById('ssHow'); try { if (a) a.focus(); } catch (e) { } }, 40); return; }
    var v = shown(x), txt = mainText(v); if (!txt) return;
    WORK[x.id] = 'mine'; repaint(x.id);
    S.ai({action: 'remix', text: txt.slice(0, 3000), samples: sm}).then(function (j) {
      delete WORK[x.id]; var r = {text: String(j.text || '').slice(0, 4000), lang: SHOWN[x.id] || ''}; x.remix = r;
      return S.sharePatch(x.id, {remix: r}).catch(function () { }).then(function () { repaint(x.id); });
    }, function (e) {
      delete WORK[x.id]; var m = String(e && e.message || '');
      if (m === 'bad_action') { REMIX = false; try { localStorage.setItem(NOKEY, String(Date.now())); } catch (z) { } repaint(x.id); return; }
      if ((m === 'members_only' || m === 'sign_in') && W.StudioMember) { repaint(x.id); W.StudioMember.sheet('ai'); return; }
      repaint(x.id); S.toast(m === 'limit' ? t('limit') : t('fail'));
    });
  }
  function saveHow(x) {
    var a = D.getElementById('ssHow'), raw = a ? a.value : '';
    var list = String(raw).split(/\n\s*\n/).map(function (s) { return s.trim().slice(0, 600); }).filter(Boolean).slice(0, 5);
    try { localStorage.setItem(VKEY, JSON.stringify(list)); } catch (e) { }
    HOW[x.id] = false; if (list.length) remix(x); else repaint(x.id);
  }
  function copyBtn(b, x) {
    var k = b.getAttribute('data-k'), v = shown(x), txt = k === 'remix' ? (x.remix && x.remix.text) || '' : v[k] || '';
    var lab = t('copy'), done = function () { b.textContent = t('copied'); setTimeout(function () { b.textContent = lab; }, 1400); };
    (S.copy ? S.copy(txt) : navigator.clipboard.writeText(txt).then(function () { return true; })).then(function (ok) { if (ok !== false) done(); }, function () { });
  }
  function byCreator(h) {
    if (S.closeView) S.closeView();
    var hubSw = W.StudioHome && W.StudioHome.swipeHost && W.StudioHome.swipeHost();
    if (!(W.StudioPages && W.StudioPages.get && W.StudioPages.get('swipe')) && !hubSw && S.openSwipe) S.openSwipe();
    S.setQ(h);
  }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-ss]'); if (!b || b.disabled) return;
    var k = b.getAttribute('data-ss');
    if (k === 'paste') return paste();
    if (k === 'go') { var i = b.parentNode.querySelector('input'); return run(i ? i.value : '', 'paste'); }
    var c = b.closest('.ss-card'), x = c && card(c.getAttribute('data-id')); if (!x) return;
    if (k === 'lang') return translate(x, b.getAttribute('data-l'));
    if (k === 'copy') return copyBtn(b, x);
    if (k === 'who') return byCreator(b.getAttribute('data-h'));
    if (k === 'mine') return remix(x);
    if (k === 'how') return saveHow(x);
    if (k === 'howedit') { HOW[x.id] = true; return repaint(x.id); }
    if (k === 'rm') {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = t('rmQ'); setTimeout(function () { if (b.isConnected) { b.dataset.sure = ''; b.textContent = t('rm'); } }, 6000); return; }
      if (W.StudioAcc && StudioAcc.swipeDel) StudioAcc.swipeDel(x.id); if (S.closeView) S.closeView(); if (S.rebuild) S.rebuild(); S.render();
    }
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.closest && e.target.closest('.ss-in')) { e.preventDefault(); run(e.target.value, 'paste'); } });
  /* another phone (the cloud copy) brought new or changed own cards */
  if (W.StudioAcc && StudioAcc.onChange) StudioAcc.onChange(function () { if (S.rebuild) S.rebuild(); S.render(); });

  /* ---------- opened by the share sheet: ?url= / ?text= / ?title= ---------- */
  function fromShare() {
    var q; try { q = new URLSearchParams(W.location.search); } catch (e) { return; }
    var txt = ['url', 'text', 'title'].map(function (k) { return q.get(k) || ''; }).filter(Boolean).join(' ');
    if (!txt) return;
    ORIG = W.location.href;
    var go = function () {
      /* the share words leave the address once read (cam.js has already seen them), so a reload does not save it again */
      ['url', 'text', 'title'].forEach(function (k) { q.delete(k); }); var qs = q.toString();
      try { history.replaceState(null, '', W.location.pathname + (qs ? '?' + qs : '') + W.location.hash); } catch (e) { }
      if (!/[?&]hub=1/.test(W.location.search) && S.openSwipe) S.openSwipe();
      run(txt, 'share');
    };
    var r = S.ready ? S.ready() : Promise.resolve(), done = false, once = function () { if (!done) { done = true; go(); } };
    r.then(once, once); setTimeout(once, 12000);
  }
  if (!D.getElementById('ssCss')) { var st = D.createElement('style'); st.id = 'ssCss'; st.textContent =
    '.ss-box{margin:10px 0 12px}.ss-paste{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;font-size:17px}.ss-paste svg{width:22px;height:22px;flex:none}' +
    '.ss-st{margin:8px 2px 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px}.ss-in{display:flex;gap:8px;margin-top:8px}.ss-in input{flex:1;min-width:0}' +
    '.ss-card .vw-tr{margin:14px 0 4px}.ss-card .pill[disabled]{opacity:.6}.ss-mine{margin:16px 0 8px}.ss-mine .ld-btn{margin-top:6px}.ss-c{margin:6px 2px 0;text-align:center}' +
    '.ss-link{display:block;margin:10px auto 0;background:none;border:0;color:var(--muted,#aaa);font:inherit;font-size:14px;text-decoration:underline;min-height:44px;cursor:pointer}.ss-rm{margin-top:18px}' +
    '.ss-card textarea{width:100%;box-sizing:border-box}';
    D.head.appendChild(st); }
  W.StudioShare = {mount: mount, cardHTML: cardHTML, run: run, paste: paste, linkOf: linkOf, translate: translate, remix: remix, _T: T, _probe: function () { REMIX = null; }};
  fromShare();
})(window, document);
