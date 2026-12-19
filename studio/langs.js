/* LOWiSPIKE Studio · any language (19 Dec 2026, Emmanuel: "when it comes to the section where we could translate, I want Japanese to be
   in it too, because I have Japan friends. In fact, either you can select your language. That means we should have basically every
   major language in there, or you just type your the beginning two letters of your language. It will then fill it out automatically.
   That way anyone can translate it into their language").
   One list, one picker, used wherever the Studio puts a text into another language (the saved video card, studio/swipe-share.js; the
   words of a video, studio/video-words.js).
   - LIST: the major languages, most spoken first. Each row: code, its own name in its own script, its English, German and Spanish
     name, and other names people type. The server keeps the same rows (supabase/functions/studio-ai/langs.ts, pinned by a test) and
     only ever writes a name from its own copy into the prompt.
   - find(): type-ahead. Two letters are enough ("ja", "Ja", "tü", "fr"), one sign in another script too ("日"). No accents, no case.
   - chips(): the quick chips: the app's language, the last languages this person used (kept on this phone), English, German, Spanish,
     and Japanese.
   - While the field has the keyboard: it moves to the top of its page, there is room under it for the matches, and the card's
     Previous / Next bar steps aside (html.lg-typing), so the keyboard and the bars never cover it.
   - html() + the listeners below: the chips, the small field "Your language" and the matches under it. A match is a button that carries
     the caller's own attribute (data-ss="lang" / data-vw="lang") and data-l=code, so the caller's click handler does the rest. Enter
     takes the first match.
   - wire(code): what goes to the server. en / de / es as before; every other language by its English name, which the server before this
     change understands as well, so a phone on the new app and an older server still translates. */
(function (root, factory) {
  var core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root && root.document) core._dom(root, root.document);
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  /* code | own name | English | German | Spanish | other names people type */
  var RAW = [
    'en|English|English|Englisch|inglés|',
    'zh|中文|Chinese|Chinesisch|chino|mandarin,简体中文,普通话,汉语,zhongwen',
    'hi|हिन्दी|Hindi|Hindi|hindi|',
    'es|Español|Spanish|Spanisch|español|castellano',
    'fr|Français|French|Französisch|francés|',
    'ar|العربية|Arabic|Arabisch|árabe|عربي',
    'bn|বাংলা|Bengali|Bengalisch|bengalí|bangla',
    'pt|Português|Portuguese|Portugiesisch|portugués|',
    'ru|Русский|Russian|Russisch|ruso|russkiy',
    'ur|اردو|Urdu|Urdu|urdu|',
    'id|Bahasa Indonesia|Indonesian|Indonesisch|indonesio|',
    'de|Deutsch|German|Deutsch|alemán|',
    'ja|日本語|Japanese|Japanisch|japonés|nihongo,にほんご,jp',
    'sw|Kiswahili|Swahili|Suaheli|suajili|swahili',
    'mr|मराठी|Marathi|Marathi|maratí|',
    'te|తెలుగు|Telugu|Telugu|telugu|',
    'tr|Türkçe|Turkish|Türkisch|turco|',
    'ta|தமிழ்|Tamil|Tamil|tamil|',
    'yue|粵語|Cantonese|Kantonesisch|cantonés|广东话,廣東話',
    'vi|Tiếng Việt|Vietnamese|Vietnamesisch|vietnamita|',
    'ko|한국어|Korean|Koreanisch|coreano|hangugeo,kr',
    'fa|فارسی|Persian|Persisch|persa|farsi',
    'ha|Hausa|Hausa|Hausa|hausa|',
    'it|Italiano|Italian|Italienisch|italiano|',
    'th|ไทย|Thai|Thai|tailandés|',
    'gu|ગુજરાતી|Gujarati|Gujarati|guyaratí|',
    'pa|ਪੰਜਾਬੀ|Punjabi|Punjabi|panyabí|panjabi',
    'jv|Basa Jawa|Javanese|Javanisch|javanés|',
    'kn|ಕನ್ನಡ|Kannada|Kannada|canarés|',
    'pl|Polski|Polish|Polnisch|polaco|',
    'uk|Українська|Ukrainian|Ukrainisch|ucraniano|',
    'ml|മലയാളം|Malayalam|Malayalam|malayalam|',
    'my|မြန်မာ|Burmese|Birmanisch|birmano|myanmar',
    'tl|Filipino|Filipino|Filipino|filipino|tagalog',
    'am|አማርኛ|Amharic|Amharisch|amárico|',
    'yo|Yorùbá|Yoruba|Yoruba|yoruba|',
    'or|ଓଡ଼ିଆ|Odia|Odia|odia|oriya',
    'uz|Oʻzbekcha|Uzbek|Usbekisch|uzbeko|',
    'ps|پښتو|Pashto|Paschtu|pastún|',
    'ig|Igbo|Igbo|Igbo|igbo|',
    'ro|Română|Romanian|Rumänisch|rumano|',
    'nl|Nederlands|Dutch|Niederländisch|neerlandés|holandés,holländisch',
    'az|Azərbaycanca|Azerbaijani|Aserbaidschanisch|azerbaiyano|',
    'ms|Bahasa Melayu|Malay|Malaiisch|malayo|',
    'ne|नेपाली|Nepali|Nepalesisch|nepalí|',
    'ku|Kurdî|Kurdish|Kurdisch|kurdo|',
    'si|සිංහල|Sinhala|Singhalesisch|cingalés|',
    'km|ខ្មែរ|Khmer|Khmer|jemer|',
    'so|Soomaali|Somali|Somali|somalí|',
    'el|Ελληνικά|Greek|Griechisch|griego|',
    'hu|Magyar|Hungarian|Ungarisch|húngaro|',
    'cs|Čeština|Czech|Tschechisch|checo|',
    'sv|Svenska|Swedish|Schwedisch|sueco|',
    'he|עברית|Hebrew|Hebräisch|hebreo|iw',
    'kk|Қазақша|Kazakh|Kasachisch|kazajo|',
    'zu|isiZulu|Zulu|Zulu|zulú|',
    'sr|Српски|Serbian|Serbisch|serbio|srpski',
    'bg|Български|Bulgarian|Bulgarisch|búlgaro|',
    'ca|Català|Catalan|Katalanisch|catalán|',
    'hr|Hrvatski|Croatian|Kroatisch|croata|',
    'da|Dansk|Danish|Dänisch|danés|',
    'fi|Suomi|Finnish|Finnisch|finés|finlandés',
    'sk|Slovenčina|Slovak|Slowakisch|eslovaco|',
    'no|Norsk|Norwegian|Norwegisch|noruego|nb',
    'lt|Lietuvių|Lithuanian|Litauisch|lituano|',
    'sl|Slovenščina|Slovenian|Slowenisch|esloveno|',
    'lv|Latviešu|Latvian|Lettisch|letón|',
    'et|Eesti|Estonian|Estnisch|estonio|',
    'sq|Shqip|Albanian|Albanisch|albanés|',
    'hy|Հայերեն|Armenian|Armenisch|armenio|',
    'ka|ქართული|Georgian|Georgisch|georgiano|',
    'mn|Монгол|Mongolian|Mongolisch|mongol|',
    'af|Afrikaans|Afrikaans|Afrikaans|afrikáans|',
    'bs|Bosanski|Bosnian|Bosnisch|bosnio|',
    'mk|Македонски|Macedonian|Mazedonisch|macedonio|',
    'lo|ລາວ|Lao|Laotisch|lao|',
    'is|Íslenska|Icelandic|Isländisch|islandés|',
    'ga|Gaeilge|Irish|Irisch|irlandés|',
    'zh-TW|繁體中文|Traditional Chinese|Traditionelles Chinesisch|chino tradicional|繁体中文,taiwan'
  ];
  var UI = {en: 0, de: 1, es: 2}, CORE = ['en', 'de', 'es'], KEY = 'lowi.studio.langs.v1';
  function norm(s) {
    s = String(s == null ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); } catch (e) { }
    return s.replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ə/g, 'e').replace(/['’ʻ`().,]/g, '').replace(/[\s_-]+/g, ' ').trim();
  }
  var LIST = RAW.map(function (r) {
    var p = r.split('|'), o = {c: p[0], n: p[1], en: p[2], de: p[3], es: p[4], a: p[5] ? p[5].split(',') : []};
    o.k = [o.n, o.en, o.de, o.es].concat(o.a).map(norm);   /* every name, ready to match; 0 own, 1 en, 2 de, 3 es */
    return o;
  });
  var BY = {}; LIST.forEach(function (o) { BY[o.c.toLowerCase()] = o; });
  function get(code) { return BY[String(code == null ? '' : code).toLowerCase()] || null; }
  function ui(l) { return UI[l] == null ? 'en' : l; }
  /* the language's name in the app's language ("Japanese", "Japanisch", "japonés") */
  function name(code, l) { var o = get(code); return o ? o[ui(l)] : ''; }
  /* the chip: "In Japanese", "Auf Japanisch", "En japonés" */
  function label(code, l) { var n = name(code, l); return n ? ['In ', 'Auf ', 'En '][UI[ui(l)]] + n : ''; }
  /* a code or a full name ("ja", "Japanese", "japanisch", "日本語") -> its row; anything else -> null. The server does the same. */
  function resolve(v) {
    var q = norm(v), c = String(v == null ? '' : v).trim().toLowerCase(); if (!q || q.length > 40) return null;
    if (BY[c]) return BY[c];
    for (var i = 0; i < LIST.length; i++) if (LIST[i].k.indexOf(q) >= 0) return LIST[i];
    return null;
  }
  /* enough typed to look? Two letters, or one sign of a script that is not Latin */
  function enough(q) { q = norm(q); return q.length >= 2 || /[^\u0000-\u024f]/.test(q); }
  function find(query, l, max) {
    var q = norm(query); if (!enough(q)) return [];
    var at = 1 + UI[ui(l)], out = [], code = String(query).trim().toLowerCase();
    LIST.forEach(function (o, i) {
      var s = 9, j, w;
      if (o.c.toLowerCase() === q || o.c.toLowerCase() === code) s = 0;
      else {
        for (j = 0; j < o.k.length && s > 1; j++) {
          var k = o.k[j]; if (!k) continue;
          if (k.indexOf(q) === 0) s = Math.min(s, j === 0 || j === at ? 1 : 2);
          else { w = k.split(' '); for (var m = 1; m < w.length; m++) if (w[m].indexOf(q) === 0) s = Math.min(s, 3); }
        }
        if (s === 9 && q.length >= 3) for (j = 0; j < o.k.length; j++) if (o.k[j].indexOf(q) > 0) { s = 4; break; }
      }
      if (s < 9) out.push([s, i, o]);
    });
    out.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return out.slice(0, max || 4).map(function (x) { return x[2]; });
  }
  /* the quick chips: the app's language, the last ones used, English / German / Spanish, Japanese. Codes, no doubles. */
  function chips(app, recent, max) {
    var out = [], add = function (c) { var o = get(c); if (o && out.indexOf(o.c) < 0) out.push(o.c); };
    add(ui(app)); (recent || []).slice(0, 2).forEach(add); CORE.forEach(add); add('ja');
    return out.slice(0, max || 6);
  }
  function recentOf(raw) { var a; try { a = JSON.parse(raw || '[]'); } catch (e) { a = []; } return (Array.isArray(a) ? a : []).map(function (c) { var o = get(c); return o ? o.c : ''; }).filter(function (c, i, all) { return c && all.indexOf(c) === i; }).slice(0, 5); }
  function recentWith(list, code) { var o = get(code); if (!o) return list.slice(0, 5); return [o.c].concat(list.filter(function (c) { return c !== o.c; })).slice(0, 5); }
  /* what goes to the server in `to` */
  function wire(code) { var o = get(code); return !o ? '' : CORE.indexOf(o.c) >= 0 ? o.c : o.en; }
  var T = {
    title: ['Put it in another language', 'In eine andere Sprache bringen', 'Pasarlo a otro idioma'],
    yours: ['Your language', 'Deine Sprache', 'Tu idioma'],
    ph: ['Type 2 letters: ja, fr, tü', '2 Buchstaben: ja, fr, tü', 'Escribe 2 letras: ja, fr, tü'],
    none: ['No language found. Try its English name.', 'Keine Sprache gefunden. Versuch den englischen Namen.', 'No se encontró el idioma. Prueba su nombre en inglés.'],
    sug: ['Matching languages', 'Passende Sprachen', 'Idiomas que coinciden'],
    notYet: ['{n} is not ready yet. English, German and Spanish work.', '{n} geht noch nicht. Englisch, Deutsch und Spanisch gehen.', '{n} aún no está listo. Inglés, alemán y español funcionan.']
  };
  var core = {LIST: LIST, CORE: CORE, KEY: KEY, T: T, norm: norm, get: get, name: name, label: label, resolve: resolve, enough: enough, find: find, chips: chips, recentOf: recentOf, recentWith: recentWith, wire: wire, _dom: function () { }};

  /* ---------- the picker on the page ---------- */
  core._dom = function (W, D) {
    if (W.StudioLangs) return;
    var S = W.STUDIO || {}, L = ui(S.L), I = UI[L];
    var esc = S.esc || function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
    var t = function (k) { return T[k][I]; }, VAL = {};
    function recent() { try { return recentOf(W.localStorage.getItem(KEY)); } catch (e) { return []; } }
    function remember(code) { try { W.localStorage.setItem(KEY, JSON.stringify(recentWith(recent(), code))); } catch (e) { } }
    function sugHTML(q, attr, off) {
      if (!enough(q)) return '';
      var m = find(q, L, 4);
      if (!m.length) return '<p class="note lg-no">' + esc(t('none')) + '</p>';
      return m.map(function (o, i) {
        var own = o.n, mine = o[L];
        return '<button type="button" class="lg-m' + (i ? '' : ' lg-m1') + '" ' + attr + ' data-l="' + esc(o.c) + '"' + (off ? ' disabled' : '') + '><b lang="' + esc(o.c) + '">' + esc(own) + '</b>' + (norm(own) === norm(mine) ? '' : '<span>' + esc(mine) + '</span>') + '<i aria-hidden="true">›</i></button>';
      }).join('');
    }
    /* o: {id (unique on the page), attr ('data-ss="lang"'), on (the code shown now), off (busy), title, extra (html after the chips)} */
    function html(o) {
      o = o || {}; var attr = o.attr || 'data-lg-pick', id = o.id || 'lgIn', q = VAL[id] || '', dis = o.off ? ' disabled' : '';
      var list = chips(L, recent()); if (o.on && get(o.on) && list.indexOf(get(o.on).c) < 0) list = [get(o.on).c].concat(list).slice(0, 6);
      return '<div class="vw-tr lg"><b>' + esc(o.title || t('title')) + '</b><div class="vw-chips">' +
        list.map(function (c) { return '<button type="button" class="pill" ' + attr + ' data-l="' + c + '" aria-pressed="' + (!!o.on && get(o.on) && get(o.on).c === c) + '"' + dis + '>' + esc(label(c, L)) + '</button>'; }).join('') + (o.extra || '') + '</div>' +
        '<div class="lg-f"><label class="lg-l" for="' + esc(id) + '">' + esc(t('yours')) + '</label><input id="' + esc(id) + '" class="lg-in" type="text" maxlength="30" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" placeholder="' + esc(t('ph')) + '" value="' + esc(q) + '" data-lg-attr="' + esc(attr) + '"' + dis + '></div>' +
        '<div class="lg-sug" role="group" aria-label="' + esc(t('sug')) + '">' + sugHTML(q, attr, o.off) + '</div></div>';
    }
    function sugOf(inp) { var b = inp.closest('.lg'); return b && b.querySelector('.lg-sug'); }
    /* the field and its matches stay above the keyboard: the field goes to the top of what its page shows (under the round Back) */
    function show(inp) {
      var f = inp.closest('.lg-f') || inp, calm = false, sc = f.parentNode;
      try { calm = W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
      while (sc && sc !== D.body && sc !== D.documentElement) { var oy = ''; try { oy = W.getComputedStyle(sc).overflowY; } catch (e) { } if ((oy === 'auto' || oy === 'scroll') && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentNode; }
      if (!sc || sc === D.body || sc === D.documentElement) sc = D.scrollingElement || D.documentElement;
      var top = sc === (D.scrollingElement || D.documentElement) ? 0 : sc.getBoundingClientRect().top, want = Math.max(top + 10, 76), by = f.getBoundingClientRect().top - want;
      if (Math.abs(by) < 2) return;
      try { sc.scrollBy({top: by, behavior: calm ? 'auto' : 'smooth'}); } catch (e) { sc.scrollTop += by; }
    }
    D.addEventListener('input', function (e) {
      var inp = e.target; if (!inp || !inp.classList || !inp.classList.contains('lg-in')) return;
      VAL[inp.id] = inp.value; var s = sugOf(inp); if (s) s.innerHTML = sugHTML(inp.value, inp.getAttribute('data-lg-attr') || '', false);
    });
    D.addEventListener('keydown', function (e) {
      var inp = e.target; if (e.key !== 'Enter' || e.isComposing || !inp || !inp.classList || !inp.classList.contains('lg-in')) return;
      e.preventDefault(); var s = sugOf(inp), b = s && s.querySelector('.lg-m'); if (b) b.click();
    });
    /* a match was taken (the caller's own handler translates): the field is empty the next time it is drawn */
    D.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('.lg-m'); if (!b) return; var box = b.closest('.lg'), inp = box && box.querySelector('.lg-in'); if (inp) { delete VAL[inp.id]; try { inp.blur(); } catch (x) { } } }, true);
    var away = 0;
    D.addEventListener('focusin', function (e) {
      var inp = e.target; if (!inp || !inp.classList || !inp.classList.contains('lg-in')) return;
      clearTimeout(away); var box = inp.closest('.lg'); if (box) box.classList.add('lg-open'); D.documentElement.classList.add('lg-typing');
      setTimeout(function () { if (D.activeElement === inp) show(inp); }, 280);
    });
    D.addEventListener('focusout', function (e) {
      var inp = e.target; if (!inp || !inp.classList || !inp.classList.contains('lg-in')) return;
      var box = inp.closest('.lg'); away = setTimeout(function () { if (D.activeElement === inp) return; if (box) box.classList.remove('lg-open'); D.documentElement.classList.remove('lg-typing'); }, 320);
    });
    var vv = W.visualViewport; if (vv && vv.addEventListener) vv.addEventListener('resize', function () { var a = D.activeElement; if (a && a.classList && a.classList.contains('lg-in')) show(a); });
    if (!D.getElementById('lgCss')) { var st = D.createElement('style'); st.id = 'lgCss'; st.textContent =
      '.lg-f{display:flex;align-items:center;gap:10px;margin:10px 0 0}.lg-l{flex:none;font-size:15px;font-weight:600}' +
      '.lg-in{flex:1;min-width:0;width:100%;box-sizing:border-box;min-height:46px;border-radius:14px;border:1px solid var(--line2,rgba(255,255,255,.18));background:rgba(255,255,255,.06);color:var(--ink,#fff);font:inherit;font-size:16px;padding:0 14px}' +
      '.lg-in::placeholder{color:var(--muted,#9aa);opacity:.9}.lg-in:focus{outline:2px solid var(--acc,#5fe6d0);outline-offset:1px}.lg-in[disabled]{opacity:.6}' +
      '.lg-sug{display:flex;flex-direction:column;gap:6px;margin:8px 0 0}.lg-sug:empty{display:none}' +
      '.lg-m{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:48px;padding:6px 14px;border-radius:14px;border:1px solid var(--line2,rgba(255,255,255,.18));background:rgba(255,255,255,.06);color:var(--ink,#fff);font:inherit;font-size:16px;text-align:left;cursor:pointer}' +
      '.lg-m b{font-weight:700;overflow-wrap:anywhere}.lg-m span{flex:1;min-width:0;color:var(--muted,#9aa);overflow-wrap:anywhere}.lg-m b:only-of-type:nth-last-child(2){flex:1}.lg-m i{flex:none;font-style:normal;opacity:.6}' +
      '.lg-m1{border-color:var(--acc,#5fe6d0);background:rgba(95,230,208,.12)}.lg-m[disabled]{opacity:.6}.lg-no{margin:2px 2px 0}' +
      '.lg .pill{min-height:44px}.lg.lg-open{padding-bottom:38vh}html.lg-typing .view .vnav{display:none}@media (max-width:340px){.lg-f{flex-direction:column;align-items:stretch;gap:6px}}';
      D.head.appendChild(st); }
    core.html = html; core.remember = remember; core.recent = recent;
    core.notYet = function (code) { return t('notYet').replace('{n}', name(code, L) || String(code || '')); };
    core.keep = function (id) { var a = D.activeElement; return a && a.id === id && a.classList.contains('lg-in') ? [a.selectionStart, a.selectionEnd] : null; };   /* before a redraw ... */
    core.back = function (id, sel) { if (!sel) return; var a = D.getElementById(id); if (!a) return; try { a.focus({preventScroll: true}); a.setSelectionRange(sel[0], sel[1]); } catch (e) { } };   /* ... and after it: the person keeps typing */
    W.StudioLangs = core;
  };
  return core;
});
