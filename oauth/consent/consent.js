/* OAuth consent (29 Dec 2026): see index.html. Uses supabase-js auth.oauth when the bundled version has it,
   else the same Auth REST endpoints directly. Authorization id and tokens are never logged or stored. */
(function () {
  'use strict';
  var CFG = { url: 'https://vnfwmifmsfecascwaody.supabase.co', key: 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd' };
  var root = document.getElementById('ocRoot');
  var lang = 'en'; try { lang = (localStorage.getItem('lowi.lang') || localStorage.getItem('lowispike.lang') || navigator.language || 'en').slice(0, 2); } catch (e) {}
  if (['en', 'de', 'es'].indexOf(lang) < 0) lang = 'en';
  var TX = {
    title: ['Connect your AI?', 'Deine KI verbinden?', '¿Conectar tu IA?'],
    asks: ['{name} wants to connect to your LOWiSPIKE Studio.', '{name} möchte sich mit deinem LOWiSPIKE Studio verbinden.', '{name} quiere conectarse a tu Studio de LOWiSPIKE.'],
    can: ['Read your swipe file', 'Deine Swipe-Datei lesen', 'Leer tu archivo de swipe'],
    can2: ['Queue video scripts and see jobs you queued for it', 'Video-Skripte bereitlegen und deine Aufträge sehen', 'Dejar guiones y ver los trabajos que le pediste'],
    can3: ['Send finished videos back to your Studio', 'Fertige Videos in dein Studio zurücksenden', 'Devolver vídeos terminados a tu Studio'],
    cant: ['It cannot post anything or spend your credits. Only your tap does that.', 'Er kann nichts posten und keine Credits ausgeben. Das macht nur dein Tipp.', 'No puede publicar nada ni gastar tus créditos. Solo tu toque lo hace.'],
    back: ['Afterwards you go back to:', 'Danach geht es zurück zu:', 'Después volverás a:'],
    warn: ['The name is chosen by the assistant itself. Only approve if you started this connection.', 'Der Name kommt vom Assistenten selbst. Erlaube es nur, wenn du die Verbindung gestartet hast.', 'El nombre lo elige el propio asistente. Aprueba solo si tú iniciaste la conexión.'],
    yes: ['Approve', 'Erlauben', 'Aprobar'], no: ['Deny', 'Ablehnen', 'Rechazar'],
    signT: ['Sign in to LOWiSPIKE', 'Bei LOWiSPIKE anmelden', 'Inicia sesión en LOWiSPIKE'],
    signP: ['Use the account whose Studio your assistant should connect to.', 'Nimm das Konto, mit dessen Studio sich dein Assistent verbinden soll.', 'Usa la cuenta cuyo Studio debe conectar tu asistente.'],
    email: ['E-mail', 'E-Mail', 'Correo'], pw: ['Password', 'Passwort', 'Contraseña'], sign: ['Sign in', 'Anmelden', 'Entrar'],
    bad: ['That did not work. Check your e-mail and password.', 'Das hat nicht geklappt. Prüfe E-Mail und Passwort.', 'No ha funcionado. Revisa tu correo y contraseña.'],
    gone: ['This connection request is no longer valid. Start again from your assistant.', 'Diese Verbindungs-Anfrage gilt nicht mehr. Starte sie in deinem Assistenten neu.', 'Esta solicitud ya no es válida. Empieza otra vez desde tu asistente.'],
    wait: ['One moment…', 'Einen Moment…', 'Un momento…']
  };
  var LI = { en: 0, de: 1, es: 2 };
  function t(k, o) { var v = TX[k][LI[lang]]; if (o) v = v.replace('{name}', o); return v; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var aid = new URLSearchParams(location.search).get('authorization_id') || '';
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  if (!aid) { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; return; }
  var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'lowi.auth', storage: window.localStorage } });
  function rest(method, path, body) {
    return sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(CFG.url + '/auth/v1' + path, { method: method, cache: 'no-store', referrerPolicy: 'no-referrer',
        headers: { apikey: CFG.key, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error('fail'); return j; }); });
  }
  function details() {
    if (sb.auth.oauth && sb.auth.oauth.getAuthorizationDetails) return sb.auth.oauth.getAuthorizationDetails(aid).then(function (r) { if (r.error) throw r.error; return r.data; });
    return rest('GET', '/oauth/authorizations/' + encodeURIComponent(aid));
  }
  function decide(approve) {
    if (sb.auth.oauth && sb.auth.oauth.approveAuthorization) {
      var fn = approve ? sb.auth.oauth.approveAuthorization : sb.auth.oauth.denyAuthorization;
      return fn.call(sb.auth.oauth, aid, { skipBrowserRedirect: true }).then(function (r) { if (r.error) throw r.error; return r.data; });
    }
    return rest('POST', '/oauth/authorizations/' + encodeURIComponent(aid) + '/consent', { action: approve ? 'approve' : 'deny' });
  }
  function go(url) {
    var u; try { u = new URL(url); } catch (e) { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; return; }
    if (['javascript:', 'data:', 'vbscript:'].indexOf(u.protocol) >= 0) { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; return; }
    location.assign(u.href);
  }
  function showSignIn(err) {
    root.innerHTML = '<div class="oc-card"><h1>' + esc(t('signT')) + '</h1><p>' + esc(t('signP')) + '</p>' +
      (err ? '<p class="oc-err">' + esc(t('bad')) + '</p>' : '') +
      '<input id="ocEmail" type="email" autocomplete="email" placeholder="' + esc(t('email')) + '">' +
      '<input id="ocPw" type="password" autocomplete="current-password" placeholder="' + esc(t('pw')) + '">' +
      '<button class="oc-yes" id="ocSign">' + esc(t('sign')) + '</button></div>';
    document.getElementById('ocSign').onclick = function () {
      this.disabled = true;
      sb.auth.signInWithPassword({ email: document.getElementById('ocEmail').value.trim(), password: document.getElementById('ocPw').value })
        .then(function (r) { if (r.error || !r.data || !r.data.session) showSignIn(true); else load(); }, function () { showSignIn(true); });
    };
  }
  function showConsent(d) {
    var client = d.client || {}, name = client.name || 'Your assistant';
    var back = d.redirect_uri || client.redirect_uri || '';
    root.innerHTML = '<div class="oc-card"><h1>' + esc(t('title')) + '</h1>' +
      '<p class="oc-client">' + esc(t('asks', name)) + '</p><ul><li>' + esc(t('can')) + '</li><li>' + esc(t('can2')) + '</li><li>' + esc(t('can3')) + '</li></ul>' +
      '<p>' + esc(t('cant')) + '</p>' +
      (back ? '<p>' + esc(t('back')) + '</p><p class="oc-back">' + esc(back) + '</p>' : '') +
      '<p class="oc-warn">' + esc(t('warn')) + '</p>' +
      '<button class="oc-yes" id="ocYes">' + esc(t('yes')) + '</button><button class="oc-no" id="ocNo">' + esc(t('no')) + '</button></div>';
    function act(approve) {
      document.getElementById('ocYes').disabled = true; document.getElementById('ocNo').disabled = true;
      decide(approve).then(function (r) { if (r && r.redirect_url) go(r.redirect_url); else root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; },
        function () { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; });
    }
    document.getElementById('ocYes').onclick = function () { act(true); };
    document.getElementById('ocNo').onclick = function () { act(false); };
  }
  function load() {
    root.innerHTML = '<p class="oc-wait">' + esc(t('wait')) + '</p>';
    sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      if (!s || (s.user && s.user.is_anonymous)) { showSignIn(false); return; }
      details().then(function (d) {
        if (d && !d.authorization_id && d.redirect_url) { go(d.redirect_url); return; }
        if (!d || !d.client) { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; return; }
        showConsent(d);
      }, function () { root.innerHTML = '<div class="oc-card"><p>' + esc(t('gone')) + '</p></div>'; });
    }, function () { showSignIn(false); });
  }
  load();
})();
