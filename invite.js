/* invite.js (2 Jan 2027, DECISIONS.md "The invite code is on the front page"): the owner's invite code for the assistant, where nobody can
   miss it. The owner: "no wonder people are not signing in with my code. It's not even there. It should be somewhere in the front page,
   unmissable", "obviously in our design, but just like [they have] it".
   Since the same day it stands only in the Studio, and only for somebody who has not used the assistant yet ("that's in two places ... just have
   it in the Creator Studio ... ideally for the ones that haven't already used [it]"): used() is told when the assistant has worked for them.
   One slim box (strip) at the top of the Studio; a tap opens the page (card): our creatures, the code as big
   as it fits, three short steps, one button. Its X, or "I have it already", puts it away on this phone for good. The page that says "Copied!"
   (copied.js) shows the same card inside the Studio, and a link to it elsewhere, to somebody who has no assistant yet.
   The code, the address and whether it still gives tokens come from the server (supabase/tx/invite_code_20270102.sql), so the owner can change
   them in the Studio under "Only you" without a release; OWN is only what stands here until the answer is in. When a code no longer gives
   tokens (gift false) nothing promises them any more: the same box then only leads to the assistant.
   Counted are taps, each once per phone and code, without any name or number of the person: copied, opened, has it already. Who really joined
   with the code is known only over there, and the owner's page says so. */
(function (W, make) { var o = make(W); if (typeof module === 'object' && module.exports) module.exports = o; })(typeof window !== 'undefined' ? window : null, function (W) {
  'use strict';
  var OWN = {name: 'Muse', code: 'W73XF8', url: 'https://muse.ai/join', gift: true}, HOURS = 48;
  var T = {
    sH: ['Get {n} with this code', 'Hol dir {n} mit diesem Code', 'Consigue {n} con este código'], sS: ['1 billion tokens for you', '1 Milliarde Tokens für dich', '1000 millones de tokens para ti'],
    sH0: ['Get {n}', 'Hol dir {n}', 'Consigue {n}'], sS0: ['The AI that makes your videos here', 'Die KI, die hier deine Videos macht', 'La IA que hace aquí tus vídeos'],
    h: ['LOWiSPIKE works with {n}', 'LOWiSPIKE arbeitet mit {n}', 'LOWiSPIKE funciona con {n}'], s: ['{n} is the AI that makes your videos and fills in your Kitchen.', '{n} ist die KI, die deine Videos macht und deine Küche ausfüllt.', '{n} es la IA que hace tus vídeos y rellena tu cocina.'],
    use: ['Use this code', 'Nimm diesen Code', 'Usa este código'], both: ['You and LOWiSPIKE each get 1 billion {n} tokens.', 'Du und LOWiSPIKE bekommen je 1 Milliarde {n}-Tokens.', 'Tú y LOWiSPIKE recibís 1000 millones de tokens de {n} cada uno.'],
    copy: ['Copy', 'Kopieren', 'Copiar'], ok: ['Copied', 'Kopiert', 'Copiado'], bad: ['Copying did not work. Write it down.', 'Kopieren ging nicht. Schreib ihn ab.', 'No se pudo copiar. Apúntalo.'],
    s1: ['Get {n}', '{n} holen', 'Consigue {n}'], s2: ['Open Settings in {n}', 'In {n} die Einstellungen öffnen', 'Abre Ajustes en {n}'], s3: ['Put in the code {c}', 'Code {c} eingeben', 'Escribe el código {c}'], soon: ['Do it in the first {h} hours, then it counts.', 'Mach es in den ersten {h} Stunden, nur dann zählt es.', 'Hazlo en las primeras {h} horas, solo así cuenta.'],
    go: ['Copy code and get {n}', 'Code kopieren und {n} holen', 'Copiar código y conseguir {n}'], go0: ['Get {n}', '{n} holen', 'Conseguir {n}'], have: ['I have {n} already', 'Ich habe {n} schon', 'Ya tengo {n}'], x: ['Put this away', 'Das hier wegräumen', 'Quitar esto'], title: ['Get {n}', '{n} holen', 'Conseguir {n}'],
    oT: ['Invite code', 'Einladungscode', 'Código de invitación'], oC: ['Your code', 'Dein Code', 'Tu código'], oU: ['Where the button goes', 'Wohin der Knopf führt', 'Adónde lleva el botón'], oG: ['The code still gives tokens', 'Der Code gibt noch Tokens', 'El código aún da tokens'], oGS: ['Off: people only see “Get {n}”, without the code and without a promise.', 'Aus: Man sieht nur „{n} holen“, ohne Code und ohne Versprechen.', 'Apagado: solo se ve «Conseguir {n}», sin código y sin promesa.'],
    oB: ['Save', 'Speichern', 'Guardar'], oOk: ['Saved. Everyone sees it now.', 'Gespeichert. Alle sehen es jetzt.', 'Guardado. Ya lo ven todos.'], oNo: ['That did not work. Check the code and try again.', 'Das hat nicht geklappt. Prüf den Code und versuch es nochmal.', 'No ha funcionado. Revisa el código e inténtalo otra vez.'],
    oN: ['With this code', 'Mit diesem Code', 'Con este código'], nC: ['copied it', 'haben ihn kopiert', 'lo copiaron'], nO: ['opened {n}', 'haben {n} geöffnet', 'abrieron {n}'], nH: ['had {n} already', 'hatten {n} schon', 'ya tenían {n}'], oW: ['How many really joined stands only in {n}: Invite friends.', 'Wie viele wirklich dabei sind, steht nur in {n}: Freunde einladen.', 'Cuántos se unieron de verdad solo sale en {n}: Invitar amigos.'], oR: ['{a} copied it, {b} opened {n}', '{a} kopiert, {b} haben {n} geöffnet', '{a} lo copiaron, {b} abrieron {n}'], oR0: ['Change it, see who used it', 'Ändern und sehen, wer ihn nutzt', 'Cambiarlo y ver quién lo usa'],
    oE: ['The numbers did not load.', 'Die Zahlen wurden nicht geladen.', 'No se cargaron los números.']
  };
  /* only what can be a code and a safe address is taken; anything else keeps what was there */
  function clean(j) { j = j || {}; var c = String(j.code || '').trim().toUpperCase(), u = String(j.url || '').trim(); return /^[A-Z0-9]{4,16}$/.test(c) && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w./?=&%-]*)?$/i.test(u) ? {name: OWN.name, code: c, url: u, gift: j.gift !== false} : null; }
  function say(k, li, v) { var s = T[k][li] || T[k][0]; v = v || {}; v.n = OWN.name; v.h = HOURS; Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }
  var core = {OWN: OWN, T: T, HOURS: HOURS, clean: clean, say: say};
  var D = W && W.document; if (!D || W.LowiInvite) return core;

  var BASE = 'https://vnfwmifmsfecascwaody.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd', K1 = 'lowi.invite.v1', K2 = 'lowi.invite.have', K3 = 'lowi.invite.told', K4 = 'lowi.invite.used';
  var NOW = null, AT = 0, UP = null, SRC = (D.currentScript && D.currentScript.src) || '', IMG = (SRC ? SRC.replace(/[^/]*$/, '') : '') + 'media/muse-friends.webp';
  function ls(k, v) { try { if (v === undefined) return W.localStorage.getItem(k); W.localStorage.setItem(k, v); } catch (e) { } return null; }
  try { NOW = clean(JSON.parse(ls(K1) || 'null')); } catch (e) { }
  function get() { return NOW || OWN; }
  function li() { var l = String(ls('lowispike.lang') || W.navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
  function t(k, v) { return esc(say(k, li(), v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function rpc(name, body, token) { return W.fetch(BASE + name, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + (token || KEY)}, body: JSON.stringify(body || {})}).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); }).then(function (x) { return x ? JSON.parse(x) : null; }); }
  /* asked once in ten minutes at most; a phone without net keeps the last one */
  function load() { if (Date.now() - AT < 6e5) return; AT = Date.now(); rpc('invite_get').then(function (j) { take(j); }, function () { }); }
  function take(j) { var c = clean(j); if (!c || JSON.stringify(c) === JSON.stringify(get())) return; NOW = c; ls(K1, JSON.stringify(c)); changed(); }
  /* the other places that name the code read it from these two (studio/connect-core.js HELPER, store/shop-core.js MUSE): one truth. Without tokens no code */
  function give() { var g = get(), a = W.StudioConnectCore && W.StudioConnectCore.HELPER, b = W.LowiShopCore && W.LowiShopCore.MUSE; if (a) { a.code = g.gift ? g.code : ''; a.get = g.url; } if (b) { b.code = g.gift ? g.code : ''; b.url = g.url; } }
  function changed() { give(); D.querySelectorAll('[data-mg-slot]').forEach(fill); if (UP && !UP.own) UP.paint(); try { W.dispatchEvent(new CustomEvent('lowi:invite')); } catch (e) { } }
  function who() { try { var u = JSON.parse(ls('lowi.auth') || 'null'); return String(u && u.user && u.user.id || ''); } catch (e) { return ''; } }
  function have() { var u = who(); return ls(K2) === '1' || !!u && ls(K4) === u; }
  /* the assistant has worked for this account: it opened a job, sent something back or is connected */
  function used() { var u = who(); if (!u || ls(K4) === u) return; ls(K4, u); changed(); }
  function usedBy(l) { if ((l || []).some(function (j) { return j && (j.started_at || j.preview_at || j.official_at || /^(working|preview_ready|approved|official_ready)$/.test(j.state || '')); })) used(); }
  function told(kind) { var c = get().code, k = c + ':' + kind, a = (ls(K3) || '').split(' '); if (a.indexOf(k) >= 0) return; ls(K3, a.concat(k).slice(-12).join(' ').trim()); rpc('invite_tap', {p_code: c, p_kind: kind}).catch(function () { }); }

  var SV = function (p, n) { return '<svg viewBox="0 0 24 24" width="' + (n || 22) + '" height="' + (n || 22) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var COPY = '<path d="M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z"/><path d="M5 15H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1"/>', TICK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>', X = '<path d="M6 6l12 12M18 6L6 18"/>';
  /* the slim box. '' for somebody who has it */
  function strip() {
    if (have()) return ''; var g = get();
    return '<div class="mg-strip" data-noi18n><button type="button" class="mg-open" data-mg="open"><span class="mg-pic" aria-hidden="true"><img src="' + IMG + '" alt="" width="900" height="340" decoding="async"></span><span class="mg-tx"><b>' + t(g.gift ? 'sH' : 'sH0') + '</b>' + (g.gift ? '<strong>' + esc(g.code) + '</strong>' : '') + '<small>' + t(g.gift ? 'sS' : 'sS0') + '</small></span></button><button type="button" class="mg-x" data-mg="have" aria-label="' + t('x') + '">' + SV(X, 20) + '</button></div>';
  }
  function fill(e) { var h = strip(); if (e.__mg === h) return; e.__mg = h; e.innerHTML = h; e.hidden = !h; }
  /* the whole thing. small: inside another page (copied.js), so without "I have it already" */
  function card(small) {
    var g = get(), c = {c: g.code};
    return '<div class="mg-card' + (small ? ' is-small' : '') + '" data-noi18n><img class="mg-art" src="' + IMG + '" alt="" width="900" height="340" decoding="async">' +
      (g.gift ? '<button type="button" class="mg-code" data-mg="copy" aria-label="' + t('copy') + ': ' + esc(g.code.split('').join(' ')) + '"><strong>' + esc(g.code) + '</strong><i>' + SV(COPY, 26) + '</i></button><p class="mg-said" role="status">' + t('use') + '</p>' : '') +
      '<h2 tabindex="-1">' + t('h') + '</h2><p class="mg-s">' + t('s') + (g.gift ? ' <b>' + t('both') + '</b>' : '') + '</p>' +
      (g.gift ? '<ol>' + ['s1', 's2', 's3'].map(function (k, i) { return '<li><b aria-hidden="true">' + (i + 1) + '</b><span>' + t(k, c) + (i === 2 ? '<small>' + t('soon') + '</small>' : '') + '</span></li>'; }).join('') + '</ol>' : '') +
      '<a class="mg-go" data-mg="go" href="' + esc(g.url) + '" target="_blank" rel="noopener">' + t(g.gift ? 'go' : 'go0') + '</a>' + (small ? '' : '<button type="button" class="mg-have" data-mg="have">' + t('have') + '</button>') + '</div>';
  }
  function copy(x) {
    function old() { var a = D.createElement('textarea'), ok = false; a.value = x; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; D.body.appendChild(a); a.select(); try { ok = D.execCommand('copy'); } catch (e) { } a.remove(); return ok; }
    try { return W.navigator.clipboard.writeText(x).then(function () { return true; }, old); } catch (e) { return Promise.resolve(old()); }
  }
  function open() {
    if (UP) return; var R = W.LowiR2, H = '<div class="mg-page" data-noi18n></div>', paint = function () { var b = D.querySelector('.mg-page'); if (b) b.innerHTML = card(); };
    if (W.StudioPages) { W.StudioPages.push('invite', {title: say('title', li()), cls: 'mg-pg', html: H, render: paint, onClose: function () { UP = null; }}); UP = {paint: paint, close: function () { UP = null; W.StudioPages.close('invite'); }}; return; }
    if (!R || !R.sheet) { W.open(get().url, '_blank', 'noopener'); return; }
    var s = R.sheet(H, {full: true, cls: 'mg-ov', onClose: function () { UP = null; }}); UP = {paint: paint, close: function () { UP = null; try { R.close(s); } catch (e) { } }}; paint();
  }
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-mg]') : null; if (!b) return; var k = b.getAttribute('data-mg'), g = get();
    if (k === 'open') open();
    else if (k === 'have') { told('have'); ls(K2, '1'); changed(); if (UP) UP.close(); }
    else if (k === 'copy' || k === 'go') {
      if (k === 'go') told('open'); if (!g.gift) return;
      var c = b.closest('.mg-card'), p = c && c.querySelector('.mg-said'), i = c && c.querySelector('.mg-code i');
      copy(g.code).then(function (ok) { if (ok) told('copy'); if (p) { p.textContent = say(ok ? 'ok' : 'bad', li()); p.classList.toggle('is-on', ok); } if (i && ok) i.innerHTML = SV(TICK, 26); });
    }
  });

  /* ---------- the owner's page (studio/home.js, under "Only you") ---------- */
  function token() { var sb = W.__studioSB; if (!sb || !sb.auth) return Promise.reject(new Error('sign_in')); return sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in'); return s.access_token; }); }
  var N = null;
  function counts() { return token().then(function (k) { return rpc('invite_count', {}, k); }).then(function (j) { N = j; if (j) take(j); return j; }); }
  function owner() {
    W.StudioPages.push('invite-own', {title: say('oT', li()), cls: 'mg-pg', html: '<div class="mg-own" data-noi18n></div>', render: function (b) {
      var box = b.querySelector('.mg-own'), g = get();
      box.innerHTML = '<form class="mg-f"><label>' + t('oC') + '<input name="code" value="' + esc(g.code) + '" maxlength="16" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><label class="mg-sw"><input type="checkbox" name="gift"' + (g.gift ? ' checked' : '') + '><span>' + t('oG') + '<small>' + t('oGS') + '</small></span></label><label>' + t('oU') + '<input name="url" type="url" value="' + esc(g.url) + '" autocomplete="off" spellcheck="false"></label><button type="submit" class="mg-go">' + t('oB') + '</button><p class="mg-said" role="status"></p></form><section class="mg-n"><h2>' + t('oN') + '</h2><div class="mg-nums"></div><p>' + t('oW') + '</p></section>';
      var f = box.querySelector('form'), p = f.querySelector('.mg-said');
      function nums() { var e = box.querySelector('.mg-nums'); if (N && e) e.innerHTML = [['copy', 'nC'], ['open', 'nO'], ['have', 'nH']].map(function (x) { return '<div><b>' + (+N[x[0]] || 0) + '</b><span>' + t(x[1]) + '</span></div>'; }).join(''); }
      function fail() { var e = box.querySelector('.mg-nums'); if (e) e.innerHTML = '<p>' + t('oE') + '</p>'; }
      nums(); counts().then(nums, fail);
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); var c = clean({code: f.code.value, url: f.url.value, gift: f.gift.checked}); function no() { p.textContent = say('oNo', li()); p.classList.remove('is-on'); } if (!c) return no();
        token().then(function (k) { return rpc('invite_set', {p_code: c.code, p_url: c.url, p_gift: c.gift}, k); }).then(function (j) { take(j); f.code.value = c.code; p.textContent = say('oOk', li()); p.classList.add('is-on'); N = null; return counts().then(nums, fail); }).catch(no);
      });
    }});
  }
  function ownSub() { return N ? say('oR', li(), {a: +N.copy || 0, b: +N.open || 0}) : say('oR0', li()); }

  function slot() { return '<div data-mg-slot>' + strip() + '</div>'; }
  W.LowiInvite = {get: get, strip: strip, used: used, usedBy: usedBy, card: card, open: open, slot: slot, have: have, take: take, refresh: changed, owner: owner, ownTitle: function () { return say('oT', li()); }, ownSub: ownSub, counts: counts, core: core};
  W.addEventListener('storage', function (e) { if (e.key === K1) try { NOW = clean(JSON.parse(e.newValue || 'null')); } catch (x) { } if (e.key === K1 || e.key === K2 || e.key === K4 || e.key === 'lowispike.lang') changed(); });
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible') load(); }); setTimeout(load, 1200); give();
  return core;
});
