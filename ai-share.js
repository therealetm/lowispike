/* ai-share.js (30 Dec 2026, DECISIONS.md "instant things: the app's own AI again"): what is still free today, as a bar.
   Emmanuel: "the pictures that the people send in the community, the group, there should be like a progress bar where they see how many
   pictures left based on the credits. They should be able to see how many free credits they still have for that day. And I guess the more
   people use the free credits, the less they get".
   One number for everything the app's own AI does at once: a photo check here, the Studio's quick buttons there. The server counts
   (public.ai_share_*, DATA_CONTRACTS.md "The daily share"); this file only shows what the server said last.
     took(x)      an answer that carries the number: {limit|of, left, until, member, owner}
     load()       ask the server (ai_share_me); at most once in two minutes, unless now is true
     get()        {of, left, until, member, owner} or null: not known (then nothing is shown, never a guess)
     bar(kind)    '' or the bar's HTML; kind 'photo' (the chat, the camera) or 'ai' (the Studio). Every bar on the page follows by itself.
     say(kind)    the same in words · zero()  true when nothing is left · when()  the hour it is full again
   Used by the app (community-chat.js, cam-sheet.js) and the Studio (studio/plan.js, studio/helper.js). */
(function (W, D) {
  'use strict';
  if (!W || W.LowiAiShare) return;
  var KEY = 'lowi.aishare.v1', NOW = null, askedAt = 0, asking = null;
  var T = {
    photo: ['Photo checks today', 'Foto-Checks heute', 'Fotos hoy'], ai: ['AI today', 'KI heute', 'IA hoy'],
    left: ['{n} of {m} left', 'noch {n} von {m}', 'quedan {n} de {m}'], free: ['no limit', 'ohne Grenze', 'sin límite'],
    zero: ['empty, new at {t}', 'leer, neu ab {t}', 'agotado hasta las {t}'], zero0: ['used up for today', 'für heute aufgebraucht', 'agotado por hoy']
  };
  function lang() { var l = ''; try { l = (W.STUDIO && W.STUDIO.L) || (W.LOWI_LANG && String(W.LOWI_LANG)) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || ''; } catch (e) { l = D.documentElement.lang || ''; } l = String(l).toLowerCase(); return l.indexOf('de') === 0 ? 1 : l.indexOf('es') === 0 ? 2 : 0; }
  function t(k, o) { var s = T[k][lang()]; return o ? s.replace(/\{(\w)\}/g, function (m, n) { return o[n] != null ? o[n] : m; }) : s; }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function client() { try { if (W.STUDIO && W.STUDIO.sb) return Promise.resolve(W.STUDIO.sb()); var X = W.LOWI_CLOUD_X; return X && X.client ? Promise.resolve(X.client()) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } }
  function clean(x) {
    if (!x || typeof x !== 'object') return null; var of = Number(x.of != null ? x.of : x.limit), left = Number(x.left); if (!(of > 0) || !(left >= 0)) return null;
    return {of: Math.round(of), left: Math.min(Math.round(of), Math.round(left)), until: typeof x.until === 'string' && Date.parse(x.until) ? x.until : '', member: x.member === true, owner: x.owner === true};
  }
  function fresh(x) { return !!x && (x.until ? Date.now() < Date.parse(x.until) : false); }
  function get() { if (!NOW) try { NOW = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { NOW = null; } return fresh(NOW) ? NOW : null; }
  function took(x) {
    var n = clean(x); if (!n) return; if (!n.until) { var o = get(); if (!o) return; n.until = o.until; n.member = o.member; n.owner = o.owner; }
    var was = JSON.stringify(NOW); NOW = n; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { } if (JSON.stringify(n) !== was) tell();
  }
  function tell() {
    Array.prototype.forEach.call(D.querySelectorAll('.ais[data-ais]'), function (e) { var h = bar(e.getAttribute('data-ais')), w; if (!h) return; w = D.createElement('div'); w.innerHTML = h; if (w.firstChild && w.firstChild.outerHTML !== e.outerHTML) e.replaceWith(w.firstChild); });
    try { W.dispatchEvent(new CustomEvent('lowi:ai-share', {detail: get()})); } catch (e) { }
  }
  function load(now) {
    if (asking) return asking; if (!now && Date.now() - askedAt < 120000) return Promise.resolve(get()); askedAt = Date.now();
    asking = client().then(function (sb) { return sb && sb.rpc ? sb.auth.getSession().then(function (s) { return s && s.data && s.data.session ? sb.rpc('ai_share_me') : null; }) : null; })
      .then(function (r) { asking = null; if (r && r.data) took(r.data); return get(); }, function () { asking = null; return get(); });
    return asking;
  }
  function zero() { var x = get(); return !!x && !x.owner && x.left <= 0; }
  function when() { var x = get(); if (!x || !x.until) return ''; try { return new Date(x.until).toLocaleTimeString(['en', 'de', 'es'][lang()], {hour: '2-digit', minute: '2-digit'}); } catch (e) { return ''; } }
  function say() { var x = get(); return !x ? '' : x.owner ? t('free') : x.left > 0 ? t('left', {n: x.left, m: x.of}) : when() ? t('zero', {t: when()}) : t('zero0'); }
  function bar(kind) {
    var x = get(); if (!x) return ''; var k = kind === 'photo' ? 'photo' : 'ai', p = x.owner ? 100 : Math.round(x.left / x.of * 100);
    return '<div class="ais' + (zero() ? ' is-zero' : '') + '" data-ais="' + k + '" role="group" aria-label="' + esc(t(k) + ': ' + say()) + '"><span class="ais-t" aria-hidden="true"><b>' + esc(t(k)) + '</b><i>' + esc(say()) + '</i></span><span class="ais-b" aria-hidden="true"><u style="width:' + p + '%"></u></span></div>';
  }
  /* the look: one line of words, one thin bar under it; nothing to tap */
  var st = D.createElement('style'); st.setAttribute('data-tb-keep', '1');
  st.textContent = '.ais{display:block;margin:0;font-family:inherit;color:#fff}.ais-t{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;line-height:17px}.ais-t b{font-weight:650;color:#d9e6e2;white-space:nowrap}.ais-t i{font-style:normal;font-weight:650;color:#fff;font-variant-numeric:tabular-nums;text-align:right}' +
    '.ais-b{display:block;height:5px;margin-top:4px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden}.ais-b u{display:block;height:100%;border-radius:3px;background:#5eead4;text-decoration:none}.ais.is-zero .ais-t i{color:#ffcf8a}';
  (D.head || D.documentElement).appendChild(st);
  /* the photo check tells what is left with every answer (meal-photo.js setLeft) */
  W.addEventListener('lowi:photo-left', function (e) { var d = e && e.detail; if (d && !d.quiet) took(d); });
  W.LowiAiShare = {took: took, load: load, get: get, bar: bar, say: say, zero: zero, when: when};
})(typeof window === 'undefined' ? null : window, typeof document === 'undefined' ? null : document);
