/* member.js (3 Dec 2026, Emmanuel: "Lock these rooms so that only members can view them ... become a member to unlock it ... Stripe
   subscription"; "make sure they can't sneak in ... by going to the shortcuts"). The whole Studio page (Swipe file, Agent file, Profile,
   and every way in: Home shortcuts studio/#spoken #clip #rec, links, search, back) stays behind one lock until the member function
   (supabase/functions/member) says this person is a member or the owner. The data is locked on the server too: studio_config is
   readable only by members (supabase/proposals/studio_members_20261203.sql), the Agent file already only by the owner.
   Owner only: "Members" button with the monthly price (saved in Stripe, new checkouts use it at once) and free access per person. */
(function () {
  'use strict';
  var D = document, W = window, H = D.documentElement;
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/member', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) {} l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var TX = {
    title: ['Members only', 'Nur für Mitglieder', 'Solo para miembros'],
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
    close: ['Close', 'Schließen', 'Cerrar']
  };
  function t(k, p) { var a = TX[k]; return String(a[L === 'de' ? 1 : L === 'es' ? 2 : 0]).replace('{p}', p || ''); }
  function eur(c) { var n = (c || 0) / 100; try { return n.toLocaleString(L === 'de' ? 'de-DE' : L === 'es' ? 'es-ES' : 'en-IE', {style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0}); } catch (e) { return '€' + n; } }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var box = D.getElementById('mlock'), CENTS = 0, SBC = null;
  H.classList.add('mlocked');

  function draw(state, msg) {
    var price = CENTS ? '<p class="ml-price">' + esc(t('per', eur(CENTS))) + '</p>' : '';
    box.innerHTML = '<div class="ml-card" role="dialog" aria-modal="true" aria-labelledby="mlh">' +
      '<div class="ml-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h1 id="mlh">' + esc(t('title')) + '</h1><p class="ml-body">' + esc(t('body')) + '</p>' + price +
      (state === 'checking' ? '<p class="ml-note">' + esc(t('checking')) + '</p>' : '<button class="ml-go" id="mlgo"' + (state === 'busy' ? ' disabled' : '') + '>' + esc(state === 'busy' ? t('opening') : t('go')) + '</button>') +
      (msg ? '<p class="ml-note">' + esc(msg) + '</p>' : '') + '<a class="ml-back" href="../">' + esc(t('back')) + '</a></div>';
    var b = D.getElementById('mlgo'); if (b) b.onclick = buy;
  }
  function session() {   /* the Studio's own Supabase client (index.html sets window.__studioSB), so tokens are refreshed in one place */
    var has = false; try { has = !!localStorage.getItem('lowi.auth'); } catch (e) {} if (!has) return Promise.resolve(null);
    return new Promise(function (ok) { var n = 0; (function wait() { if (W.__studioSB) { SBC = W.__studioSB; return SBC.auth.getSession().then(function (r) { ok(r && r.data && r.data.session || null); }).catch(function () { ok(null); }); } if (++n > 150) return ok(null); setTimeout(wait, 100); })(); });
  }
  function call(body) {
    return session().then(function (s) { if (!s) throw new Error('sign_in');
      return fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); });
  }
  function unlock(j) {
    H.classList.remove('mlocked'); box.hidden = true; box.innerHTML = '';
    var p = j.refresh && SBC ? SBC.auth.refreshSession().catch(function () {}) : Promise.resolve();
    p.then(function () { if (W.StudioMemberReady) W.StudioMemberReady(); });
    if (/^#member-ok$/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (j.owner) adminButton();
  }
  function check() {
    draw('checking');
    call({action: 'status'}).then(function (j) { CENTS = j.cents || 0; if (j.member || j.owner) unlock(j); else draw('locked'); })
      .catch(function (e) { draw('locked', String(e && e.message) === 'sign_in' ? t('signin') : ''); });
  }
  function buy() {
    draw('busy');
    call({action: 'checkout'}).then(function (j) { location.href = j.url; })
      .catch(function (e) { draw('locked', String(e && e.message) === 'sign_in' ? t('signin') : t('fail')); });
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
        return '<div class="ml-u"><span><b>' + esc(u.name || u.email || u.id.slice(0, 8)) + '</b><small>' + esc(u.name ? u.email : '') + (u.paid ? ' · ' + esc(t('paid')) : '') + '</small></span>' +
          '<button class="pill' + (u.grant ? ' acc' : '') + '" data-u="' + esc(u.id) + '">' + esc(u.grant ? t('remove') : t('letIn')) + '</button></div>'; }).join(''); }
    D.getElementById('mlf').oninput = list;
    D.getElementById('mll').onclick = function (e) { var b = e.target.closest('[data-u]'); if (!b) return; var u = US.filter(function (x) { return x.id === b.getAttribute('data-u'); })[0]; if (!u) return; b.disabled = true;
      call({action: 'grant', uid: u.id, on: !u.grant}).then(function (j) { if (j.ok) u.grant = !u.grant; list(); }).catch(function () { b.disabled = false; }); };
    call({action: 'users'}).then(function (j) { US = (j.users || []).sort(function (a, b) { return (b.grant - a.grant) || String(a.name || a.email).localeCompare(String(b.name || b.email)); }); list(); })
      .catch(function () { D.getElementById('mll').innerHTML = '<p class="ml-msg">' + esc(t('fail')) + '</p>'; });
  }
  W.StudioMember = {check: check};
  check();
})();
