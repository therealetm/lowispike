/* studio/creator-community.js (30 Dec 2026, night, Emmanuel): the Creator Community. A creator-only room with the food
   community's shape: members post their OWN finished videos for accountability, feedback and support. Posting is never
   forced: nobody has to post to use the Studio. The gate is the Studio's own (members, the owner, or while the owner's
   payment lock is open); the server checks again in the studio_creator_* functions. Non-members see that it exists and
   what it is, nothing of the room itself. Copy is gentle, no shame language, like everywhere in the app. */
(function () {
  'use strict';
  var W = window, D = document; if (W.StudioCreatorCommunity) return;
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var TX = {
    title: ['Creator Community', 'Creator Community', 'Comunidad Creator'],
    sub: ['Post your videos, cheer each other on', 'Poste deine Videos, feuert euch an', 'Publica tus vídeos, animaos'],
    lead: ['Show your videos and ask the other creators.', 'Zeig deine Videos und frag die anderen Creator.', 'Enseña tus vídeos y pregunta a los demás creadores.'],
    locked: ['Members see the room and post here. Looking at the Studio stays free.', 'Mitglieder sehen den Raum und posten hier. Im Studio umschauen bleibt gratis.', 'Los miembros ven la sala y publican aquí. Mirar el Studio sigue siendo gratis.'],
    memberBtn: ['Become a member', 'Mitglied werden', 'Hazte miembro'],
    post: ['Post', 'Posten', 'Publicar'],
    ph: ['Ask something or tell us about your video', 'Frag etwas oder erzähl von deinem Video', 'Pregunta algo o cuenta de tu vídeo'],
    pick: ['Add a finished video', 'Fertiges Video dazu', 'Añadir un vídeo listo'], again: ['Try again', 'Noch mal versuchen', 'Reintentar'],
    none: ['Write something first.', 'Schreib zuerst etwas.', 'Escribe algo primero.'],
    empty: ['Nothing here yet. Write the first one.', 'Noch nichts hier. Schreib du das Erste.', 'Aún no hay nada. Escribe tú lo primero.'],
    wait: ['One moment…', 'Einen Moment…', 'Un momento…'],
    fail: ['That did not work. Try again.', 'Das hat nicht geklappt. Versuch es noch mal.', 'No ha funcionado. Inténtalo otra vez.'],
    love: ['Cheer', 'Anfeuern', 'Animar'],
    comments: ['Comments', 'Kommentare', 'Comentarios'],
    cph: ['Write kind feedback', 'Schreib freundliches Feedback', 'Escribe feedback amable'],
    send: ['Send', 'Senden', 'Enviar'],
    you: ['You', 'Du', 'Tú'],
    del: ['Delete', 'Löschen', 'Borrar'], del2: ['Tap again to delete', 'Noch mal tippen zum Löschen', 'Toca otra vez para borrar']
  };
  function t(k) { var a = TX[k]; return a ? a[L === 'de' ? 1 : L === 'es' ? 2 : 0] : k; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/studio-mcp', PUB = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  function call(body) {
    var sb = W.__studioSB; if (!sb || !sb.auth) return Promise.reject(new Error('sign_in'));
    return sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUB, Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); });
  }
  var ST = null;
  function member() { var m = W.StudioMember; return !!(m && m.state && (function () { var s = m.state(); return s.owner || s.member === true || s.open; })()); }
  function postHTML(x) {
    return '<article class="cc-post ld-card">' +
      '<header class="cc-head">' + (x.avatar && /^https:\/\//.test(x.avatar) ? '<img class="cc-av" src="' + esc(x.avatar) + '" alt="">' : '<i class="cc-av">' + esc(String(x.name || '?').charAt(0).toUpperCase()) + '</i>') +
      '<b>' + esc(x.mine ? t('you') : (x.name || '')) + '</b></header>' +
      (x.video_url ? '<video class="cc-vid" src="' + esc(x.video_url) + '" playsinline preload="metadata" controls></video>' : '') +
      (x.body ? '<p class="cc-body">' + esc(x.body) + '</p>' : '') +
      '<div class="cc-bar"><button type="button" class="ld-chip' + (x.loved ? ' is-on' : '') + '" data-cc="love" data-id="' + esc(x.id) + '" aria-pressed="' + !!x.loved + '">♥ ' + (+x.loves || 0) + ' · ' + esc(t('love')) + '</button>' +
      '<button type="button" class="ld-chip" data-cc="comments" data-id="' + esc(x.id) + '">' + esc(t('comments')) + ' (' + (x.comments || []).length + ')</button>' + (x.mine || (W.StudioMember && W.StudioMember.owner && W.StudioMember.owner()) ? '<button type="button" class="ld-chip" data-cc="del" data-id="' + esc(x.id) + '">' + esc(t('del')) + '</button>' : '') + '</div>' +
      '<div class="cc-comments" data-cbox="' + esc(x.id) + '" hidden>' +
      (x.comments || []).map(function (c) { return '<p class="cc-com"><b>' + esc(c.mine ? t('you') : (c.name || '')) + '</b> ' + esc(c.body) + '</p>'; }).join('') +
      '<span class="cc-crow"><input class="ld-field cc-cin" data-cin="' + esc(x.id) + '" maxlength="500" placeholder="' + esc(t('cph')) + '" aria-label="' + esc(t('cph')) + '"><button type="button" class="ld-btn ld-btn--glass" data-cc="send" data-id="' + esc(x.id) + '">' + esc(t('send')) + '</button></span></div></article>';
  }
  function paint() {
    if (!ST) return; var box = ST.box;
    if (!member()) { box.innerHTML = '<p class="cc-lead">' + esc(t('lead')) + '</p><p class="cc-lead">' + esc(t('locked')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-cc="join">' + esc(t('memberBtn')) + '</button>'; return; }
    if (ST.err) { box.innerHTML = '<p class="cc-lead" role="alert">' + esc(t('fail')) + '</p><button type="button" class="ld-btn ld-btn--glass ld-btn--block" data-cc="again">' + esc(t('again')) + '</button>'; return; }
    if (!ST.feed) { box.innerHTML = '<p class="cc-lead" role="status">' + esc(t('wait')) + '</p>'; return; }
    /* what is typed and what is open stays when the room is drawn again */
    var ta = box.querySelector('textarea[data-cc="body"]'), said = ta ? ta.value : '', at = box.querySelector('[data-cc="pick"]'), picked = at ? at.value : '', opened = [].map.call(box.querySelectorAll('[data-cbox]:not([hidden])'), function (n) { return n.getAttribute('data-cbox'); });
    if (ST.sent) { said = picked = ''; ST.sent = false; }
    var mine = (ST.jobs || []).filter(function (j) { return j.state === 'official_ready' && (j.files || []).some(function (x) { return /\/official\.mp4$/.test(x.path || ''); }); });
    box.innerHTML = '<p class="cc-lead">' + esc(t('lead')) + '</p>' +
      '<div class="cc-new ld-card">' + (mine.length ? '<select class="ld-field" data-cc="pick" aria-label="' + esc(t('pick')) + '"><option value="">' + esc(t('pick')) + '</option>' +
      mine.map(function (j) { var f = (j.files || []).filter(function (x) { return /\/official\.mp4$/.test(x.path || ''); })[0]; return f ? '<option value="' + esc(f.path) + '" data-job="' + esc(j.id) + '">' + esc(j.title || '') + '</option>' : ''; }).join('') + '</select>' : '') +
      '<textarea class="ld-field" data-cc="body" rows="2" maxlength="1000" placeholder="' + esc(t('ph')) + '" aria-label="' + esc(t('ph')) + '">' + esc(said) + '</textarea>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-cc="post">' + esc(t('post')) + '</button>' + (ST.msg ? '<p class="cc-msg" role="status">' + esc(ST.msg) + '</p>' : '') + '</div>' +
      (ST.feed.length ? ST.feed.map(postHTML).join('') : '<p class="cc-lead">' + esc(t('empty')) + '</p>');
    var s2 = box.querySelector('[data-cc="pick"]'); if (s2 && picked) s2.value = picked;
    opened.forEach(function (id) { var n = box.querySelector('[data-cbox="' + id + '"]'); if (n) n.hidden = false; });
  }
  function load() { if (!ST) return; ST.err = false; if (!ST.feed) paint();
    call({action: 'creator_feed'}).then(function (j) { if (!ST) return; ST.feed = (j.posts || []); if (j.locked) ST.feed = []; paint(); }).catch(function () { if (ST) { ST.err = !ST.feed; paint(); } });
    call({action: 'jobs_pull'}).then(function (j) { if (ST) { ST.jobs = j.jobs || []; paint(); } }).catch(function () {});
  }
  function open() {
    var P = W.StudioPages; if (!P) return;
    P.push('ccom', {title: t('title'), html: '<div class="cc" id="ccBox"></div>', render: function (body) {
      ST = {box: body.querySelector('#ccBox'), feed: null, jobs: [], msg: ''};
      body.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-cc]'); if (!b || b.disabled) return; var k = b.getAttribute('data-cc'), id = b.getAttribute('data-id');
        if (k === 'join') { if (W.StudioPaywall) W.StudioPaywall.show('ai'); return; }
        if (k === 'again') return load();
        if (k === 'comments') { var c = body.querySelector('[data-cbox="' + id + '"]'); if (c) c.hidden = !c.hidden; return; }
        if (k === 'del') { if (!b.__sure) { b.__sure = 1; b.textContent = t('del2'); return; } b.disabled = true; call({action: 'creator_remove', post: id}).then(function () { load(); }).catch(function () { b.disabled = false; }); return; }
        if (k === 'love') { var on = b.getAttribute('aria-pressed') !== 'true'; b.disabled = true;
          call({action: 'creator_love', post: id, on: on}).then(function () { load(); }).catch(function () { b.disabled = false; }); return; }
        if (k === 'send') { var inp = body.querySelector('[data-cin="' + id + '"]'), v = inp && inp.value.trim(); if (!v) return; b.disabled = true;
          call({action: 'creator_comment', post: id, body: v}).then(function () { load(); }).catch(function () { b.disabled = false; }); return; }
        if (k === 'post') { var sel = body.querySelector('[data-cc="pick"]'), ta = body.querySelector('[data-cc="body"]'), path = sel && sel.value || '', job = '';
          if (sel && path) { var opt = sel.options[sel.selectedIndex]; job = opt && opt.getAttribute('data-job') || ''; }
          if (!path && !(ta && ta.value.trim())) { ST.msg = t('none'); paint(); return; }
          b.disabled = true;
          call({action: 'creator_post', video_path: path || null, body: ta ? ta.value : '', job: job || null}).then(function () { ST.msg = ''; ST.sent = true; load(); }).catch(function () { ST.msg = t('fail'); paint(); }); return; }
      });
      load();
    }, onClose: function () { ST = null; }});
  }
  W.StudioCreatorCommunity = {open: open, title: function () { return t('title'); }, sub: function () { return t('sub'); },
    icon: function () { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12h.01M12 12h.01M16 12h.01"/><path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/></svg>'; }};
})();
