/* store/store.js (31 Dec 2026): the product page. Order: the hook, what you get, the AI and its code (before anything can be bought), the
   purchase with the account in the same step, the app as the next step, selling. After paying the files stand at the top.
   The session is the app's own (lowi.auth), so a buyer is signed in to the app too. */
(function () {
  'use strict';
  var W = window, D = document, C = W.LowiShopCore, S = W.LowiSeller, BOX = D.getElementById('sx');
  var URL0 = 'https://vnfwmifmsfecascwaody.supabase.co', KEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd', AUTH = 'lowi.auth', REF = 'lowi.shop.ref';   /* the app's public client key, never a secret */
  var get = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  /* the page is German first: his people are. Someone who chose a language in the app, or has a Spanish or English phone, gets theirs */
  var L = (function () { var l = (/[?&]l=(de|en|es)\b/.exec(location.search) || [])[1] || get('lowispike.lang') || navigator.language || 'de'; l = String(l).slice(0, 2).toLowerCase(); return l === 'es' || l === 'en' ? l : 'de'; })();
  var t = function (k, v) { return C.t(k, L, v); }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  D.documentElement.lang = L; D.getElementById('sxPriv').textContent = {en: 'Privacy', de: 'Datenschutz', es: 'Privacidad'}[L];
  var ref = C.refOf(location.search); if (ref) set(REF, JSON.stringify({c: ref, at: Date.now()}));
  var PAGE = null, ME = null, SIGNED = false, NEW = true, BUSY = false, ERR = '', PAID = '', DOOR = C.DOOR, FORM = {}, SHOW = false;
  var SB = null, LIB = null;
  function client() {
    if (SB) return Promise.resolve(SB);
    if (!LIB) LIB = new Promise(function (ok, no) { var s = D.createElement('script'); s.src = '../vendor/supabase-2.117.3.js'; s.onload = ok; s.onerror = function () { LIB = null; no(new Error('lib')); }; D.head.appendChild(s); });
    return LIB.then(function () { if (!SB) SB = W.supabase.createClient(URL0, KEY, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: AUTH, storage: W.localStorage}}); return SB; });
  }
  function session() { return get(AUTH) || SB ? client().then(function (sb) { return sb.auth.getSession(); }).then(function (r) { return r && r.data && r.data.session || null; }) : Promise.resolve(null); }
  function ask(body, token) { return fetch(URL0 + '/functions/v1/shop', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + (token || KEY)}, body: JSON.stringify(body)}).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); }); }
  function call(body) { return session().then(function (s) { if (!s) throw new Error('sign_in'); return ask(body, s.access_token); }); }

  var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var head = function (k, tag) { return '<' + (tag || 'h2') + ' class="sx-h' + (tag ? '' : ' sx-h2') + '">' + t(k).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</' + (tag || 'h2') + '>'; };
  var list = function (k) { return '<ul class="sx-list">' + t(k).map(function (x) { return '<li>' + TICK + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>'; };
  function price() { return PAGE && PAGE.cents ? C.money(PAGE.cents, PAGE.currency, L) : C.money(C.PRODUCT.cents, C.PRODUCT.currency, L); }
  var filled = function (k) { return ' value="' + esc(FORM[k] || '') + '"'; };
  function fields(only) {
    return '<div class="sx-f">' + (NEW && !only ? '<label class="sx-l">' + esc(t('name')) + '<input class="sx-in" name="name" autocomplete="given-name" maxlength="40"' + filled('name') + '></label>' : '') +
      '<label class="sx-l">' + esc(t(NEW && !only ? 'mail' : 'idl')) + '<input class="sx-in" name="email" type="' + (NEW && !only ? 'email' : 'text') + '" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"' + filled('email') + '></label>' +
      '<label class="sx-l">' + esc(t('pw')) + '<input class="sx-in" name="password" type="password" autocomplete="' + (NEW && !only ? 'new-password' : 'current-password') + '"' + (NEW && !only ? ' placeholder="' + esc(t('pwS')) + '"' : '') + filled('password') + '></label></div>' +
      (only ? '' : '<button type="button" class="sx-link" data-sx="flip">' + esc(t(NEW ? 'have' : 'fresh')) + '</button>');
  }
  function err() { return ERR ? '<p class="sx-err" role="alert" id="sxErr">' + esc(ERR) + '</p>' : ''; }
  function buyHTML() {
    var p = '<p class="sx-price"><b>' + esc(price()) + '</b> ' + esc(t('once')) + '</p>';
    if (!PAGE) return head('buyH') + p + '<p class="sx-s" role="status">' + esc(t('wait')) + '</p>';
    if (!PAGE.ready) return head('buyH') + p + '<p class="sx-p"><b>' + esc(t('soon')) + '</b><br>' + esc(t('soonS')) + '</p>';
    return head('buyH') + p + '<form id="sxForm" novalidate>' + (SIGNED ? '<p class="sx-p">' + esc(t('inAs')) + '</p>' : '<p class="sx-s">' + esc(t('acc')) + '</p>' + fields()) +
      '<label class="sx-ok"><input type="checkbox" name="agree"' + (FORM.agree ? ' checked' : '') + '><span>' + esc(t('agree')) + '</span></label>' + err() +
      '<button type="submit" class="sx-btn"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('wait') : t('buy', {p: price()})) + '</button><p class="sx-s">' + esc(t('pay')) + '</p></form>';
  }
  function yoursHTML() {
    if (ME && ME.owned) return '<section class="bx bx-k-green" id="sxYours"><div class="bx-t bx-high bx-end">' + head('yoursH', 'h1') + '<p class="sx-p">' + esc(t('yoursS')) + '</p>' + ME.files.map(function (f, i) { return '<a class="sx-btn' + (i ? ' is-quiet' : '') + '" data-kind="' + f.kind + '" href="' + esc(f.url) + '">' + esc(t(f.kind === 'pdf' ? 'dlPdf' : 'dlPrompt')) + '</a>'; }).join('') + '</div></section>';
    if (PAID) return '<section class="bx" id="sxYours"><div class="bx-t bx-high bx-end">' + (PAID === 'sign' ? '<p class="sx-p"><b>' + esc(t('signFiles')) + '</b></p><form id="sxIn" novalidate>' + fields(true) + err() + '<button type="submit" class="sx-btn"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('wait') : t('signIn')) + '</button></form>' : '<p class="sx-p" role="status"><b>' + esc(PAID === 'slow' ? t('slow') : t('wait')) + '</b>' + (PAID === 'slow' ? '<br>' + esc(t('slowS')) : '') + '</p>' + (PAID === 'slow' ? '<button type="button" class="sx-btn is-quiet" data-sx="again">' + esc(t('again')) + '</button>' : '')) + '</div></section>';
    return '';
  }
  W.addEventListener('lowi:invite', function () { if (BOX) draw(); });   /* the owner changed the code (../invite.js) */
  function draw() {
    var own = ME && ME.owned, mineOn = !!(ME && ME.code && (own || SHOW)), y = W.scrollY, a = D.activeElement, at = a && a.form && BOX.contains(a) ? '#' + a.form.id + ' [name="' + a.name + '"]' : '', pos = null; try { pos = at && a.selectionStart; } catch (e) { }
    BOX.innerHTML = yoursHTML() +
      (own ? '' : '<section class="bx"><div class="bx-t bx-high">' + head('hook', PAID ? '' : 'h1') + '<p class="sx-p"><b>' + esc(t('prod')) + '.</b> ' + esc(t('prodS')) + '</p><a class="sx-btn" href="#muse" data-sx="go">' + esc(t('get')) + '</a></div>' +
        (PAGE && PAGE.video ? '<div class="bx-t bx-low"><video class="sx-film" src="' + esc(PAGE.video) + '" controls playsinline preload="metadata"></video></div>' : '') +
        '<div class="bx-t bx-mid">' + '<h2 class="sx-h sx-h2"><span>' + esc(t('getsH')) + '</span></h2>' + list('gets') + '</div>' +
        '<div class="bx-t bx-low bx-end bx-k-yellow"><ul class="sx-facts">' + t('facts').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>') +
      '<section class="bx" id="muse"><div class="bx-t bx-mid bx-end bx-k-violet">' + head('museH') + '<p class="sx-p">' + esc(t('museS')) + '</p>' + (C.MUSE.code ? '<div class="sx-code"><span><small>' + esc(t('code')) + '</small><b>' + esc(C.MUSE.code) + '</b></span><button type="button" class="sx-mini" data-sx="code">' + esc(t('copy')) + '</button></div>' : '') + '<a class="sx-btn is-quiet" href="' + esc(C.MUSE.url) + '" target="_blank" rel="noopener">' + esc(t('museGo')) + '</a></div></section>' +
      (own ? '' : '<section class="bx" id="kaufen"><div class="bx-t bx-high bx-end">' + buyHTML() + '</div></section>') +
      (mineOn ? '<div id="sxMe"></div>' : '') +
      '<section class="bx" id="app"><div class="bx-t bx-mid bx-end bx-k-blue">' + head('appH') + '<p class="sx-p">' + esc(t('appS')) + '</p>' + list('app') + (DOOR.cents ? '<p class="sx-price">' + (DOOR.list > DOOR.cents ? '<s>' + esc(C.money(DOOR.list, DOOR.currency, L)) + '</s> ' : '') + '<b>' + esc(C.money(DOOR.cents, DOOR.currency, L)) + '</b> ' + esc(t('month')) + '</p>' : '') + '<p class="sx-s">' + esc(t('credit')) + ' ' + esc(t('freeApp')) + '</p><a class="sx-btn is-quiet" href="../studio/">' + esc(t('appGo')) + '</a></div></section>' +
      (mineOn ? '' : '<section class="bx" id="verdienen"><div class="bx-t bx-mid bx-end bx-k-yellow">' + head('sellH') + '<p class="sx-p">' + esc(t('sellS')) + '</p>' + S.steps(L, null) + '<button type="button" class="sx-btn is-quiet" data-sx="link">' + esc(t('linkGo')) + '</button>' + (SHOW === 'sign' ? '<form id="sxLink" novalidate>' + fields(false) + err() + '<button type="submit" class="sx-btn"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('wait') : t('linkGo')) + '</button></form>' : '') + '</div></section>');
    var m = D.getElementById('sxMe'); if (m) S.me(m, {lang: L, data: ME, call: call});
    W.scrollTo(0, y); a = at && BOX.querySelector(at); if (a) try { a.focus({preventScroll: true}); if (pos != null) a.setSelectionRange(pos, pos); } catch (e) { }
  }
  /* what is typed stays when the page is drawn again; the password only in memory */
  function read(f) { if (!f) return; ['name', 'email', 'password'].forEach(function (k) { if (f.elements[k]) FORM[k] = f.elements[k].value; }); if (f.elements.agree) FORM.agree = f.elements.agree.checked; }
  D.addEventListener('input', function (e) { if (e.target.form && BOX.contains(e.target)) read(e.target.form); });
  function fail(k, field) { BUSY = false; ERR = t(k); draw(); var e = D.getElementById('sxErr'), i = field && BOX.querySelector('form [name="' + field + '"]'); if (i) try { i.focus({preventScroll: true}); } catch (x) { } if (e) e.scrollIntoView({block: 'center'}); }
  /* the account: new or known. A guest of the app on this phone keeps everything: the guest becomes the account (as in the app's own sign-up) */
  function enter(only) {
    var fresh = NEW && !only, em = String(FORM.email || '').trim().toLowerCase(), pw = FORM.password || '', nm = String(FORM.name || '').trim();
    if (fresh && !nm) { fail('eName', 'name'); return Promise.resolve(false); }
    if (fresh ? !/^\S+@\S+\.\S+$/.test(em) : em.length < 3) { fail('eMail', 'email'); return Promise.resolve(false); }
    if (pw.length < (fresh ? 6 : 1)) { fail('ePw', 'password'); return Promise.resolve(false); }
    if (em.indexOf('@') < 0) em += '@prep.lowispike.com';   /* a prepared account signs in with its username (creator-prep-core.js signInId) */
    BUSY = true; ERR = ''; draw();
    return client().then(function (sb) {
      if (!fresh) return sb.auth.signInWithPassword({email: em, password: pw}).then(function (r) { if (r.error) throw r.error; });
      return sb.auth.getSession().then(function (r) { var c = r.data.session;
        if (c && c.user && c.user.is_anonymous) return sb.auth.updateUser({email: em, password: pw, data: {name: nm, lowi_test: false}}).then(function (x) { if (x.error) throw x.error; if (x.data.user) set('lowi.data.owner', x.data.user.id); return sb.auth.refreshSession(); });
        return sb.auth.signUp({email: em, password: pw, options: {data: {name: nm}}}).then(function (x) { if (x.error) throw x.error; if (!x.data.session) return sb.auth.signInWithPassword({email: em, password: pw}).then(function (z) { if (z.error) throw z.error; }); }); });
    }).then(function () { SIGNED = true; FORM.password = ''; return true; }).catch(function (e) {
      var m = String(e && e.message || ''); if (/already|registered|exists/i.test(m)) { NEW = false; FORM.password = ''; fail('eHas', 'password'); } else if (/invalid login|credentials/i.test(m)) fail('eWrong', 'password'); else if (/email/i.test(m) && /valid/i.test(m)) fail('eMail', 'email'); else fail('eFail'); return false; });
  }
  function buy() {
    if (BUSY) return; if (!FORM.agree) return fail('eAgree', 'agree');
    (SIGNED ? Promise.resolve(true) : enter()).then(function (ok) { if (!ok) return; BUSY = true; ERR = ''; draw();
      return call({action: 'buy', ref: C.kept(get(REF), Date.now()), agree: true, lang: L}).then(function (j) { if (j.owned) { BUSY = false; return mine().then(top); } if (!/^https:\/\//.test(j.url || '')) throw new Error('http'); location.href = j.url; })
        .catch(function (e) { if (String(e && e.message) === 'not_ready') { PAGE.ready = false; BUSY = false; draw(); } else { if (String(e && e.message) === 'sign_in') SIGNED = false; fail('eFail'); } }); });
  }
  function mine(link) { return call({action: 'mine', link: !!link}).then(function (j) { ME = j; SIGNED = true; draw(); return j; }); }
  function top() { W.scrollTo(0, 0); }
  function paid(id, n) {
    PAID = 'wait'; draw(); top();
    return ask({action: 'paid', session: id}).then(function (j) { if (!j.ok) throw new Error('open'); return session(); }).then(function (s) { if (!s || s.user && s.user.is_anonymous) { PAID = 'sign'; draw(); return; } return mine().then(function (m) { if (!m.owned) { PAID = 'sign'; ERR = ''; draw(); } else { PAID = ''; draw(); top(); } }); })
      .catch(function () { if (n < 5) return new Promise(function (ok) { setTimeout(ok, 2500); }).then(function () { return paid(id, n + 1); }); PAID = 'slow'; draw(); });
  }
  D.addEventListener('submit', function (e) { e.preventDefault(); if (BUSY) return; read(e.target);
    if (e.target.id === 'sxForm') return buy();
    if (e.target.id === 'sxIn') return enter(true).then(function (ok) { if (!ok) return; return mine().then(function (m) { BUSY = false; PAID = m.owned ? '' : PAID; draw(); top(); }).catch(function () { fail('eLoad'); }); });
    if (e.target.id === 'sxLink') return enter().then(function (ok) { if (ok) toLink(); });
  });
  function toLink() { BUSY = false; ERR = ''; mine(true).then(function () { SHOW = true; draw(); var m = D.getElementById('sxMe'); if (m) m.scrollIntoView(); }).catch(function () { SHOW = 'sign'; fail('eLoad'); }); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sx]'); if (!b) return; var k = b.getAttribute('data-sx');
    if (k === 'go') { e.preventDefault(); D.getElementById('muse').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
    if (k === 'flip') { NEW = !NEW; ERR = ''; draw(); }
    if (k === 'code') S.copy(C.MUSE.code).then(function () { S.flash(b, t('copied'), t('copy')); });
    if (k === 'again') paid(PAIDID, 4);
    if (k === 'link') { if (SIGNED) toLink(); else { SHOW = SHOW === 'sign' ? false : 'sign'; draw(); } }
  });
  var PAIDID = (/[?&]paid=(cs_[A-Za-z0-9_]+)/.exec(location.search) || [])[1] || '';
  draw();
  ask({action: 'page'}).then(function (j) { PAGE = j; draw(); }).catch(function () { PAGE = {ready: false, cents: 0}; draw(); });
  /* the Studio's price as it is charged (public.studio_price(), readable by everyone) */
  fetch(URL0 + '/rest/v1/rpc/studio_price', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY}, body: '{}'}).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.cents > 0) { DOOR = {cents: j.cents, currency: j.currency, list: j.list || 0}; draw(); } }).catch(function () { });
  if (PAIDID) { try { history.replaceState(null, '', location.pathname); } catch (e) { } paid(PAIDID, 0); }
  else session().then(function (s) { if (s && s.user && !s.user.is_anonymous) { SIGNED = true; draw(); return mine(); } }).catch(function () { });
})();
