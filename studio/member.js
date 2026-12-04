/* member.js (3 Dec 2026, Emmanuel). First version locked the whole Studio at the door. Changed the same day ("Studio looks open ...
   when they tap a video, that's when Become a member appears"; shared links: "Sign in or register to view", not the payment page):
   - Everyone browses the Swipe file (playlists, thumbnails, views, creators). The data behind it is the preview from the server
     (studio_preview(), supabase/proposals/studio_open_preview_20261203.sql); the full strategy only reaches members and the owner.
   - Tapping a video as a non-member shows the start of it and this gate: Become a member (Stripe, price set by the owner).
   - Someone who came through a link the owner shared (?s=1 or a video link) gets "Sign in or register to view"; signed in, they read
     that access is being set up (the owner lets them in free under Members), with Become a member as the second option.
   Owner only: "Members" button with the monthly price (saved in Stripe, new checkouts use it at once) and free access per person. */
(function () {
  'use strict';
  var D = document, W = window, H = D.documentElement;
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/member', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) {} l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var TX = {
    title: ['Members only', 'Nur für Mitglieder', 'Solo para miembros'],
    full: ['Become a member to see the full strategy, the transcript and why it works.', 'Werde Mitglied und sieh die ganze Strategie, das Transkript und warum es wirkt.', 'Hazte miembro para ver la estrategia completa, la transcripción y por qué funciona.'],
    sTitle: ['Sign in or register to view', 'Melde dich an oder registriere dich', 'Inicia sesión o regístrate para verlo'],
    sBody: ['It’s free. Then open this link again.', 'Das ist kostenlos. Öffne danach diesen Link noch einmal.', 'Es gratis. Luego abre este enlace de nuevo.'],
    sGo: ['Sign in or register', 'Anmelden oder registrieren', 'Iniciar sesión o registrarse'],
    pTitle: ['Your access is being set up', 'Dein Zugang wird eingerichtet', 'Estamos activando tu acceso'],
    pBody: ['You’re signed in. Eman is letting you in. Open this link again in a little while.', 'Du bist angemeldet. Eman schaltet dich frei. Öffne den Link gleich noch einmal.', 'Ya has iniciado sesión. Eman te está dando acceso. Abre el enlace de nuevo en un rato.'],
    orBuy: ['Or become a member · {p} per month', 'Oder Mitglied werden · {p} pro Monat', 'O hazte miembro · {p} al mes'],
    body: ['Become a member to unlock the Swipe file, AI fill-in and your Agent file.', 'Werde Mitglied und schalte die Swipe-Datei, das KI-Ausfüllen und deine Agent-Datei frei.', 'Hazte miembro para desbloquear el archivo de swipe, el relleno con IA y tu archivo de agente.'],
    per: ['{p} per month', '{p} pro Monat', '{p} al mes'],
    go: ['Become a member', 'Mitglied werden', 'Hazte miembro'],
    back: ['Back to the app', 'Zurück zur App', 'Volver a la app'],
    checking: ['Checking…', 'Wird geprüft…', 'Comprobando…'],
    signin: ['Sign in to the app first, then come back here.', 'Melde dich zuerst in der App an und komm dann hierher zurück.', 'Inicia sesión en la app primero y vuelve aquí.'],
    fail: ['That didn’t work. Please try again.', 'Das hat nicht geklappt. Bitte versuch es noch einmal.', 'No ha funcionado. Inténtalo de nuevo.'],
    opening: ['Opening checkout…', 'Kasse wird geöffnet…', 'Abriendo el pago…'],
    members: ['Members', 'Mitglieder', 'Miembros'],
    price: ['Monthly price in €', 'Monatspreis in €', 'Precio mensual en €'],
    save: ['Save price', 'Preis speichern', 'Guardar precio'],
    saved: ['Saved. New checkouts cost {p} per month.', 'Gespeichert. Neue Käufe kosten {p} pro Monat.', 'Guardado. Los nuevos pagos cuestan {p} al mes.'],
    find: ['Search name or email', 'Name oder E-Mail suchen', 'Buscar nombre o correo'],
    letIn: ['Let in free', 'Gratis freischalten', 'Dar acceso gratis'],
    remove: ['Free access on · remove', 'Gratis frei · entfernen', 'Acceso gratis · quitar'],
    paid: ['Paid', 'Bezahlt', 'Pagado'],
    close: ['Close', 'Schließen', 'Cerrar'],
    noName: ['No name yet', 'Noch kein Name', 'Sin nombre'],
    vTitle: ['Sign in or register to view more', 'Melde dich an oder registriere dich, um mehr zu sehen', 'Inicia sesión o regístrate para ver más'],
    vBody: ['Members see every video, the full strategy and the transcript.', 'Mitglieder sehen jedes Video, die ganze Strategie und das Transkript.', 'Los miembros ven cada vídeo, la estrategia completa y la transcripción.'],
    aTitle: ['Sign in or register to use the AI', 'Melde dich an oder registriere dich, um die KI zu nutzen', 'Inicia sesión o regístrate para usar la IA'],
    aBody: ['New texts, Generate, AI pictures and read-aloud are for members.', 'Neue Texte, Generieren, KI-Bilder und Vorlesen sind für Mitglieder.', 'Textos nuevos, Generar, imágenes con IA y lectura en voz alta son para miembros.'],
    notNow: ['Not now', 'Jetzt nicht', 'Ahora no']
  };
  function t(k, p) { var a = TX[k]; return String(a[L === 'de' ? 1 : L === 'es' ? 2 : 0]).replace('{p}', p || ''); }
  function eur(c) { var n = (c || 0) / 100; try { return n.toLocaleString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0}); } catch (e) { return '€' + n; } }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var CENTS = 0, SBC = null, SIGNED = (function () { try { return !!localStorage.getItem('lowi.auth'); } catch (e) { return false; } })(), DONE = false, BUSY = false, MSG = '';

  /* the gate inside a video page (index.html open() calls this for non-members) */
  function gate(shared) {
    var price = CENTS ? eur(CENTS) : '', h, body, btns;
    if (!SIGNED) { h = t('sTitle'); body = t('sBody'); btns = '<a class="ml-go" href="../?door=studio">' + esc(t('sGo')) + '</a>'; }
    else if (shared) { h = t('pTitle'); body = t('pBody'); btns = '<button class="ml-go2" data-mg="buy"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : price ? t('orBuy', price) : t('go')) + '</button>'; }
    else { h = t('title'); body = t('full'); btns = (price ? '<p class="ml-price">' + esc(t('per', price)) + '</p>' : '') + '<button class="ml-go" data-mg="buy"' + (BUSY || !DONE ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : DONE ? t('go') : t('checking')) + '</button>'; }
    return '<div class="pv-gate" id="mgate" role="region" aria-labelledby="mgh"><div class="ml-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h2 id="mgh">' + esc(h) + '</h2><p class="ml-body">' + esc(body) + '</p>' + btns + (MSG ? '<p class="ml-note">' + esc(MSG) + '</p>' : '') + '</div>';
  }
  /* 3 Dec 2026 evening (Emmanuel: a proper full sheet, not the small toast): one sheet on screen for "view more" and for the AI */
  var MEM = null, SK = 'view';
  function sheetHTML() {
    var price = CENTS ? eur(CENTS) : '', ai = SK === 'ai', shared = !ai && W.StudioShared && W.StudioShared(), h, body, btns;
    if (!SIGNED) { h = t(ai ? 'aTitle' : 'vTitle'); body = t(ai ? 'aBody' : 'vBody'); btns = '<a class="ml-go" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="../?door=studio">' + esc(t('sGo')) + '</a>'; }
    else if (shared) { h = t('pTitle'); body = t('pBody'); btns = '<button class="ml-go" data-mg="buy"' + (BUSY ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : price ? t('orBuy', price) : t('go')) + '</button>'; }
    else { h = t('title'); body = t(ai ? 'aBody' : 'full'); btns = (price ? '<p class="ml-price">' + esc(t('per', price)) + '</p>' : '') + '<button class="ml-go" data-mg="buy"' + (BUSY || !DONE ? ' disabled' : '') + '>' + esc(BUSY ? t('opening') : DONE ? t('go') : t('checking')) + '</button>'; }
    return '<div class="ml-card" role="dialog" aria-modal="true" aria-labelledby="mlh"><div class="ml-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h1 id="mlh">' + esc(h) + '</h1><p class="ml-body">' + esc(body) + '</p>' + btns + (MSG ? '<p class="ml-note">' + esc(MSG) + '</p>' : '') + '<button class="ml-back" data-mg="x" style="background:none;border:0;font:inherit;cursor:pointer">' + esc(t('notNow')) + '</button></div>';
  }
  function sheet(kind) { SK = kind === 'ai' ? 'ai' : 'view'; MSG = ''; var m = D.getElementById('mlock'); if (!m) { m = D.createElement('div'); m.id = 'mlock'; D.body.appendChild(m); }
    m.hidden = false; m.innerHTML = sheetHTML(); var g = m.querySelector('.ml-go'); if (g) try { g.focus(); } catch (e) {} }
  function sheetRedraw() { var m = D.getElementById('mlock'); if (m && !m.hidden) m.innerHTML = sheetHTML(); }
  D.addEventListener('click', function (e) { var m = D.getElementById('mlock'); if (!m || m.hidden) return; if (e.target === m || e.target.closest('[data-mg="x"]')) { e.preventDefault(); m.hidden = true; } }, true);
  /* the AI (studio-ai, ai-media) answers members and the owner only; the server checks too. Non-members get the sheet, no call. */
  var F0 = W.fetch && W.fetch.bind(W);
  function aiCall(u, init) { if (!/\/functions\/v1\/(studio-ai|ai-media)(\?|$)/.test(u)) return false; var a = ''; try { a = JSON.parse(init && init.body || '{}').action || ''; } catch (e) {} return a !== 'profile' && a !== 'credits'; }
  function denied(st) { return new Response(JSON.stringify({ok: false, error: st === 401 ? 'sign_in' : 'members_only'}), {status: st, headers: {'Content-Type': 'application/json'}}); }
  if (F0) W.fetch = function (u, init) { var url = typeof u === 'string' ? u : u && u.url || '';
    if (!aiCall(url, init)) return F0(u, init);
    if (MEM === false) { sheet('ai'); return Promise.resolve(denied(SIGNED ? 403 : 401)); }
    return F0(u, init).then(function (r) { if (r.status === 403 || r.status === 401) r.clone().json().then(function (j) { if (j && (j.error === 'members_only' || j.error === 'sign_in')) { if (j.error === 'sign_in') SIGNED = false; MEM = false; sheet('ai'); } }, function () {}); return r; }); };
  function redraw() { sheetRedraw(); var g = D.getElementById('mgate'); if (!g) return; var shared = g.getAttribute('data-shared') === '1'; var w = D.createElement('div'); w.innerHTML = gate(shared); var n = w.firstChild; n.setAttribute('data-shared', shared ? '1' : '0'); g.replaceWith(n); }
  /* 4 Dec 2026 focused doors: "Sign in or register" goes to the app's one sign-in (../). Remember this exact page (a shared strategy keeps
     its key) so door-return.js on the app page brings the person straight back here once they hold an account. */
  D.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a.ml-go'); if (!a || String(a.getAttribute('href') || '').indexOf('../') !== 0) return;
    try { localStorage.setItem('lowi.door.return', JSON.stringify({u: location.href, at: Date.now()})); } catch (x) {} }, true);
  D.addEventListener('click', function (e) { var b = e.target.closest('[data-mg="buy"]'); if (b) { e.preventDefault(); buy(); } }, true);
  function session() {   /* the Studio's own Supabase client (index.html sets window.__studioSB), so tokens are refreshed in one place */
    if (!SIGNED) return Promise.resolve(null);
    return new Promise(function (ok) { var n = 0; (function wait() { if (W.__studioSB) { SBC = W.__studioSB; return SBC.auth.getSession().then(function (r) { ok(r && r.data && r.data.session || null); }).catch(function () { ok(null); }); } if (++n > 150) return ok(null); setTimeout(wait, 100); })(); });
  }
  function call(body) {
    return session().then(function (s) { if (!s) throw new Error('sign_in');
      return fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); });
  }
  function check() {
    call({action: 'status'}).then(function (j) { CENTS = j.cents || 0; DONE = true; MEM = !!(j.member || j.owner);
      if (j.member || j.owner) { var p = j.refresh && SBC ? SBC.auth.refreshSession().catch(function () {}) : Promise.resolve(); p.then(function () { if (W.StudioMemberReady) W.StudioMemberReady(); }); }
      if (/^#member-ok$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
      if (j.owner) adminButton(); redraw(); })
      .catch(function (e) { DONE = true; if (String(e && e.message) === 'sign_in') { SIGNED = false; MEM = false; } redraw(); });
  }
  function buy() {
    if (BUSY) return; BUSY = true; MSG = ''; redraw();
    call({action: 'checkout'}).then(function (j) { location.href = j.url; })
      .catch(function (e) { BUSY = false; if (String(e && e.message) === 'sign_in') SIGNED = false; MSG = SIGNED ? t('fail') : ''; redraw(); });
  }

  /* ---- owner only ---- */
  function adminButton() {
    var row = D.querySelector('.wrap .row'); if (!row || D.getElementById('mlab')) return;
    var b = D.createElement('button'); b.className = 'pill'; b.id = 'mlab'; b.textContent = t('members'); b.onclick = admin; row.appendChild(b);
  }
  function admin() {
    var s = D.createElement('div'); s.className = 'ml-admin'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true');
    s.innerHTML = '<div class="ml-sheet"><div class="ml-hd"><b>' + esc(t('members')) + '</b><button class="pill" data-x>' + esc(t('close')) + '</button></div>' +
      '<label class="ml-lab">' + esc(t('price')) + '<span class="ml-pr"><input id="mlpr" type="number" inputmode="decimal" min="1" max="1000" step="0.01" value="' + (CENTS / 100) + '"><button class="pill acc" id="mlps">' + esc(t('save')) + '</button></span></label><p class="ml-msg" id="mlpm"></p>' +
      '<input class="ml-find" id="mlf" type="search" placeholder="' + esc(t('find')) + '"><div class="ml-list" id="mll"><p class="ml-msg">' + esc(t('checking')) + '</p></div></div>';
    D.body.appendChild(s); var US = [];
    s.addEventListener('click', function (e) { if (e.target === s || e.target.hasAttribute('data-x')) s.remove(); });
    D.getElementById('mlps').onclick = function () { var v = Number(D.getElementById('mlpr').value), m = D.getElementById('mlpm'); this.disabled = true; var me = this;
      call({action: 'price', euros: v}).then(function (j) { CENTS = j.cents; m.textContent = t('saved', eur(j.cents)); }).catch(function () { m.textContent = t('fail'); }).then(function () { me.disabled = false; }); };
    function list() { var q = String(D.getElementById('mlf').value || '').toLowerCase();
      D.getElementById('mll').innerHTML = US.filter(function (u) { return !q || (u.name + ' ' + u.email).toLowerCase().indexOf(q) >= 0; }).slice(0, 200).map(function (u) {
        return '<div class="ml-u">' + (u.avatar && /^https:\/\//.test(u.avatar) ? '<img class="ml-av" src="' + esc(u.avatar) + '" alt="" loading="lazy">' : '<i class="ml-av">' + esc(String(u.name || u.email || '?').charAt(0).toUpperCase()) + '</i>') + '<span><b>' + esc(u.name || u.email || t('noName')) + '</b><small>' + esc(u.name ? u.email : '') + (u.paid ? ' · ' + esc(t('paid')) : '') + '</small></span>' +
          '<button class="pill' + (u.grant ? ' acc' : '') + '" data-u="' + esc(u.id) + '">' + esc(u.grant ? t('remove') : t('letIn')) + '</button></div>'; }).join(''); }
    D.getElementById('mlf').oninput = list;
    D.getElementById('mll').onclick = function (e) { var b = e.target.closest('[data-u]'); if (!b) return; var u = US.filter(function (x) { return x.id === b.getAttribute('data-u'); })[0]; if (!u) return; b.disabled = true;
      call({action: 'grant', uid: u.id, on: !u.grant}).then(function (j) { if (j.ok) u.grant = !u.grant; list(); }).catch(function () { b.disabled = false; }); };
    call({action: 'users'}).then(function (j) { US = (j.users || []).sort(function (a, b) { return (b.grant - a.grant) || String(a.name || a.email).localeCompare(String(b.name || b.email)); }); list(); })
      .catch(function () { D.getElementById('mll').innerHTML = '<p class="ml-msg">' + esc(t('fail')) + '</p>'; });
  }
  W.StudioMember = {check: check, sheet: sheet, ok: function () { return MEM; }, gate: function (shared) { return gate(shared).replace('id="mgate"', 'id="mgate" data-shared="' + (shared ? 1 : 0) + '"'); }};
  check();
})();
