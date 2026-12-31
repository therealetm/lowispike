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
    lead: ['Your finished videos, seen by the other creators. Post when you have something: nobody has to post, ever.', 'Deine fertigen Videos, gesehen von den anderen Creatorn. Poste, wenn du etwas hast: Niemand muss je posten.', 'Tus vídeos terminados, vistos por los demás creadores. Publica cuando tengas algo: nadie tiene que publicar, nunca.'],
    locked: ['Members see the room and post here. Looking at the Studio stays free.', 'Mitglieder sehen den Raum und posten hier. Im Studio umschauen bleibt gratis.', 'Los miembros ven la sala y publican aquí. Mirar el Studio sigue siendo gratis.'],
    memberBtn: ['Become a member', 'Mitglied werden', 'Hazte miembro'],
    post: ['Post', 'Posten', 'Publicar'],
    ph: ['Say something about your video, if you like', 'Sag etwas zu deinem Video, wenn du magst', 'Di algo sobre tu vídeo, si quieres'],
    pick: ['Pick one of your finished videos', 'Wähle eines deiner fertigen Videos', 'Elige uno de tus vídeos terminados'],
    none: ['No finished video yet. Your finished videos land here to share.', 'Noch kein fertiges Video. Deine fertigen Videos landen hier zum Teilen.', 'Aún no hay vídeo terminado. Tus vídeos terminados llegan aquí para compartir.'],
    empty: ['Nothing here yet. The first video starts it.', 'Noch nichts hier. Das erste Video startet es.', 'Aún no hay nada. El primer vídeo lo empieza.'],
    wait: ['One moment…', 'Einen Moment…', 'Un momento…'],
    fail: ['That did not work. Try again.', 'Das hat nicht geklappt. Versuch es noch mal.', 'No ha funcionado. Inténtalo otra vez.'],
    love: ['Cheer', 'Anfeuern', 'Animar'],
    comments: ['Comments', 'Kommentare', 'Comentarios'],
    cph: ['Write kind feedback', 'Schreib freundliches Feedback', 'Escribe feedback amable'],
    send: ['Send', 'Senden', 'Enviar'],
    you: ['You', 'Du', 'Tú']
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
      '<button type="button" class="ld-chip" data-cc="comments" data-id="' + esc(x.id) + '">' + esc(t('comments')) + ' (' + (x.comments || []).length + ')</button></div>' +
      '<div class="cc-comments" data-cbox="' + esc(x.id) + '" hidden>' +
      (x.comments || []).map(function (c) { return '<p class="cc-com"><b>' + esc(c.mine ? t('you') : (c.name || '')) + '</b> ' + esc(c.body) + '</p>'; }).join('') +
      '<span class="cc-crow"><input class="ld-field cc-cin" data-cin="' + esc(x.id) + '" maxlength="500" placeholder="' + esc(t('cph')) + '" aria-label="' + esc(t('cph')) + '"><button type="button" class="ld-btn ld-btn--glass" data-cc="send" data-id="' + esc(x.id) + '">' + esc(t('send')) + '</button></span></div></article>';
  }
  function paint() {
    if (!ST) return; var box = ST.box;
    if (!member()) { box.innerHTML = '<p class="cc-lead">' + esc(t('lead')) + '</p><p class="cc-lead">' + esc(t('locked')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-cc="join">' + esc(t('memberBtn')) + '</button>'; return; }
    if (!ST.feed) { box.innerHTML = '<p class="cc-lead" role="status">' + esc(t('wait')) + '</p>'; return; }
    var mine = (ST.jobs || []).filter(function (j) { return j.state === 'official_ready'; });
    box.innerHTML = '<p class="cc-lead">' + esc(t('lead')) + '</p>' +
      '<div class="cc-new ld-card"><select class="ld-field" data-cc="pick" aria-label="' + esc(t('pick')) + '"><option value="">' + esc(mine.length ? t('pick') : t('none')) + '</option>' +
      mine.map(function (j) { var f = (j.files || []).filter(function (x) { return /\/official\.mp4$/.test(x.path || ''); })[0]; return f ? '<option value="' + esc(f.path) + '" data-job="' + esc(j.id) + '">' + esc(j.title || '') + '</option>' : ''; }).join('') + '</select>' +
      '<textarea class="ld-field" data-cc="body" rows="2" maxlength="1000" placeholder="' + esc(t('ph')) + '"></textarea>' +
      '<button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-cc="post">' + esc(t('post')) + '</button>' + (ST.msg ? '<p class="cc-msg" role="status">' + esc(ST.msg) + '</p>' : '') + '</div>' +
      (ST.feed.length ? ST.feed.map(postHTML).join('') : '<p class="cc-lead">' + esc(t('empty')) + '</p>');
  }
  function load() { if (!ST) return; ST.feed = null; paint();
    call({action: 'creator_feed'}).then(function (j) { if (!ST) return; ST.feed = (j.posts || []); if (j.locked) ST.feed = []; paint(); }).catch(function () { if (ST) { ST.feed = []; paint(); } });
    if (W.StudioConnect) { /* my finished videos come with the jobs the hand-off already loads */ }
    call({action: 'jobs_pull'}).then(function (j) { if (ST) { ST.jobs = j.jobs || []; paint(); } }).catch(function () {});
  }
  function open() {
    var P = W.StudioPages; if (!P) return;
    P.push('ccom', {title: t('title'), html: '<div class="cc" id="ccBox"></div>', on: function (body) {
      ST = {box: body.querySelector('#ccBox'), feed: null, jobs: [], msg: ''};
      body.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-cc]'); if (!b || b.disabled) return; var k = b.getAttribute('data-cc'), id = b.getAttribute('data-id');
        if (k === 'join') { if (W.StudioPaywall) W.StudioPaywall.show('ai'); return; }
        if (k === 'comments') { var c = body.querySelector('[data-cbox="' + id + '"]'); if (c) c.hidden = !c.hidden; return; }
        if (k === 'love') { var on = b.getAttribute('aria-pressed') !== 'true'; b.disabled = true;
          call({action: 'creator_love', post: id, on: on}).then(function () { load(); }).catch(function () { b.disabled = false; }); return; }
        if (k === 'send') { var inp = body.querySelector('[data-cin="' + id + '"]'), v = inp && inp.value.trim(); if (!v) return; b.disabled = true;
          call({action: 'creator_comment', post: id, body: v}).then(function () { load(); }).catch(function () { b.disabled = false; }); return; }
        if (k === 'post') { var sel = body.querySelector('[data-cc="pick"]'), ta = body.querySelector('[data-cc="body"]'), path = sel && sel.value || '', job = '';
          if (sel && path) { var opt = sel.options[sel.selectedIndex]; job = opt && opt.getAttribute('data-job') || ''; }
          if (!path && !(ta && ta.value.trim())) { ST.msg = t('none'); paint(); return; }
          b.disabled = true;
          call({action: 'creator_post', video_path: path || null, body: ta ? ta.value : '', job: job || null}).then(function () { ST.msg = ''; load(); }).catch(function () { ST.msg = t('fail'); paint(); }); return; }
      });
      load();
    }, off: function () { ST = null; }});
  }
  W.StudioCreatorCommunity = {open: open, title: function () { return t('title'); }, sub: function () { return t('sub'); },
    icon: function () { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12h.01M12 12h.01M16 12h.01"/><path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/></svg>'; }};
})();
