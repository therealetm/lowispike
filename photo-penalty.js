/* photo-penalty.js (31 Dec 2026, DECISIONS.md "the same meal twice costs 100 XP"). The owner: "He sent in the same [salad], so he gets a
   penalty. Send him a notification that he gets a penalty, and he gets 100 points deducted, and he has to remove the image to get his points
   back" and "do it in a way where I can report it, so that I [don't] have to always go through you. Just the admin can do that."
   - The owner: hold a meal photo in the chat, Report message: ownerHTML() is the first thing there. One tap gives it, one tap takes it back.
     The server asks who is tapping on every call (supabase/tx/photo_penalty_20261231.sql).
   - The person: a phone notification (n1-push penalty.ts) and one red note in the app; both open the page with the photo, what it cost and
     Remove photo. The photo gone, the XP are back by themselves. It also stands in Your XP (ranking.js).
   - The points: one entry in the one ledger, {amt: 0, pen: what was really taken, src: 'penalty', eventId: 'penalty:<message>:<time>'}, and
     `back` (a time) once they returned. The entry stays, so two phones on one account can never book or return it twice. amt stays 0: every
     sum over what was earned is still what was earned. Levels never go down (the level floor is untouched).
   1 Jan 2027 (the owner: a button only for them in Report message): "Not a meal" turns one posted photo into a snack. The photo stays, its
   card says Snack, nobody is notified (supabase/tx/photo_snack_20270101.sql). The person's phone corrects the ledger: {amt: 0, pen: what
   the photo had paid more than a snack, src: 'snack', for: its day, eventId: 'snack:<message>:<time>'}, `back` and `gave` when it is a meal again.
   window.LowiPhotoPenalty = { ownerHTML(id, name), look(force), open(id), push(), settle } */
(function (root, factory) {
  var core = factory();
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }
  if (!root.LowiPhotoPenalty) root.LowiPhotoPenalty = core.boot(root);
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var AMT = 100, KEY = 'lowi.penalty.told.v1', HOLD = 10 * 6e4;
  var T = {
    oT: ['Same meal again?', 'Schon wieder dasselbe Essen?', '¿Otra vez la misma comida?'],
    oS: ['{w} loses 100 XP and gets a message. The XP come back when the photo is removed.', '{w} verliert 100 XP und bekommt eine Nachricht. Die XP kommen zurück, sobald das Foto gelöscht ist.', '{w} pierde 100 XP y recibe un mensaje. Los XP vuelven cuando se borre la foto.'],
    oB: ['Give penalty: −100 XP', 'Strafe geben: −100 XP', 'Penalizar: −100 XP'], oOnly: ['Only you see this', 'Nur du siehst das', 'Solo lo ves tú'],
    onT: ['Penalty given: −100 XP', 'Strafe gegeben: −100 XP', 'Penalización puesta: −100 XP'],
    onS: ['{w} gets a message. When the photo is removed, the XP come back by themselves.', '{w} bekommt eine Nachricht. Ist das Foto gelöscht, kommen die XP von allein zurück.', '{w} recibe un mensaje. Cuando se borre la foto, los XP vuelven solos.'],
    offB: ['Take the penalty back', 'Strafe zurücknehmen', 'Quitar la penalización'],
    offT: ['Taken back', 'Zurückgenommen', 'Penalización quitada'], offS: ['{w} has the 100 XP again.', '{w} hat die 100 XP wieder.', '{w} tiene otra vez los 100 XP.'],
    kT: ['Just a snack?', 'Nur ein Snack?', '¿Solo un tentempié?'],
    kS: ['The photo stays. It counts as a snack: 10 XP instead of its percent. {w} gets no message.', 'Das Foto bleibt. Es zählt als Snack: 10 XP statt der Prozente. {w} bekommt keine Nachricht.', 'La foto se queda. Cuenta como tentempié: 10 XP en vez de su porcentaje. {w} no recibe ningún mensaje.'],
    kB: ['Not a meal', 'Keine Mahlzeit', 'No es una comida'],
    konT: ['Counts as a snack now', 'Zählt jetzt als Snack', 'Ahora cuenta como tentempié'],
    konS: ['The extra XP are taken back when {w} opens the app.', 'Die XP zu viel gehen zurück, sobald {w} die App öffnet.', 'Los XP de más se quitan cuando {w} abra la app.'],
    koffB: ['It is a meal', 'Doch eine Mahlzeit', 'Sí es una comida'],
    koffT: ['Counts as a meal again', 'Zählt wieder als Mahlzeit', 'Vuelve a contar como comida'], koffS: ['{w} gets the XP back when the app is opened.', '{w} bekommt die XP zurück, sobald die App geöffnet wird.', '{w} recupera los XP al abrir la app.'],
    fail: ['That did not work. Please try again.', 'Das hat nicht geklappt. Bitte versuch es noch mal.', 'No ha funcionado. Inténtalo de nuevo.'], gone: ['This photo is not there any more.', 'Dieses Foto gibt es nicht mehr.', 'Esta foto ya no está.'],
    pT: ['Same meal posted twice', 'Zweimal dasselbe Essen', 'La misma comida dos veces'],
    nS: ['−{n} XP. Remove the photo and you get them back.', '−{n} XP. Foto löschen, und sie sind zurück.', '−{n} XP. Borra la foto y vuelven.'], nB: ['Show me', 'Zeig mir', 'Ver'],
    pS: ['This meal was already posted. That costs {n} XP.', 'Dieses Essen war schon gepostet. Das kostet {n} XP.', 'Esta comida ya estaba publicada. Eso cuesta {n} XP.'],
    pH: ['Remove the photo and your {n} XP come back right away. One meal, one photo.', 'Lösch das Foto, dann sind deine {n} XP sofort zurück. Ein Essen, ein Foto.', 'Borra la foto y tus {n} XP vuelven enseguida. Una comida, una foto.'],
    pB: ['Remove photo', 'Foto löschen', 'Borrar la foto'], pW: ['Removing…', 'Wird gelöscht…', 'Borrando…'], pQ: ['Not the same meal? Write it in the chat.', 'Nicht dasselbe Essen? Schreib es in den Chat.', '¿No es la misma comida? Escríbelo en el chat.'],
    okT: ['Photo removed', 'Foto gelöscht', 'Foto borrada'], okS: ['Your {n} XP are back.', 'Deine {n} XP sind zurück.', 'Tus {n} XP han vuelto.'], none: ['Nothing open. Your XP are complete.', 'Nichts offen. Deine XP sind vollständig.', 'Nada pendiente. Tus XP están completos.']
  };
  function evId(r) { return 'penalty:' + r.id + ':' + Math.round(+r.at || 0); }
  function rows(v) { return (Array.isArray(v) ? v : []).filter(function (r) { return r && r.id && +r.at > 0 && +r.amt > 0; }); }
  /* the server's list against this phone's ledger. S is changed in place; returns {took, gave}: XP that moved now */
  function settle(S, list, now, day) {
    var out = { took: 0, gave: 0 }; if (!S || !Array.isArray(S.ledger)) return out;
    rows(list).forEach(function (r) {
      var id = evId(r), e = S.ledger.filter(function (x) { return x && x.eventId === id; })[0], xp = Math.max(0, +S.xp || 0);
      if (!e && !(+r.back > 0)) {
        var pen = Math.min(xp, Math.round(+r.amt)); S.xp = xp - pen; out.took += pen;
        S.ledger.push({ ts: now, day: day, amt: 0, label: 'Same meal posted twice', src: 'penalty', eventId: id, pen: pen });
      } else if (e && +r.back > 0 && !e.back) { var g = Math.max(0, +e.pen || 0); e.back = now; S.xp = xp + g; out.gave += g; }
    });
    return out;
  }
  /* photos the owner turned into a snack, against this phone's ledger. Takes what that one photo had paid more than what is still standing that
     day without it: a snack's 10 XP, or the best other photo. env = {F: LowiFoodPoints, pct(meal, lvl), ai(src)} */
  function snacks(S, list, now, day, env) {
    var out = { took: 0, gave: 0 }, F = env && env.F; if (!S || !Array.isArray(S.ledger) || !F) return out;
    var l = (Array.isArray(list) ? list : []).filter(function (r) { return r && r.id && +r.at > 0 && +r.posted > 0; });
    var own = function (r) { return F.worth({ pct: env.pct(r.meal, r.lvl), one: F.one(r.meal) }); };
    l.forEach(function (r) {
      var id = 'snack:' + r.id + ':' + Math.round(+r.at), e = S.ledger.filter(function (x) { return x && x.eventId === id; })[0], xp = Math.max(0, +S.xp || 0), d = F.dayKey(+r.posted), paid = F.today(S.ledger, +r.posted).paid, w = own(r);
      if (!e && !(+r.back > 0)) {
        if (!paid) return;      /* this phone has not seen that day's points yet: later */
        var off = l.filter(function (x) { return !(+x.back > 0) && F.dayKey(+x.posted) === d; }).map(own), sum = 0, keep = F.ONE;
        S.ledger.forEach(function (x) { if (!x || x.src !== F.SRC || (x.day || F.dayKey(x.ts)) !== d) return; sum += +x.amt || 0; if (sum < w && off.indexOf(sum) < 0) keep = Math.max(keep, sum); });
        (r.rest || []).forEach(function (x) { if (F.dayKey(+x.at) === d) keep = Math.max(keep, F.worth({ pct: env.pct(x.meal, x.lvl), one: F.one(x.meal), ai: env.ai(x.src) })); });
        var pen = paid > w ? 0 : Math.min(xp, Math.max(0, paid - keep)); S.xp = xp - pen; out.took += pen;
        S.ledger.push({ ts: now, day: day, amt: 0, label: 'Photo counts as a snack', src: 'snack', eventId: id, pen: pen, for: d });
      } else if (e && +r.back > 0 && !e.back) { var g = Math.min(+e.pen || 0, Math.max(0, w - paid)); e.back = now; e.gave = g; S.xp = xp + g; out.gave += g; }
    });
    return out;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var core = { T: T, AMT: AMT, evId: evId, settle: settle, snacks: snacks };

  core.boot = function (W) {
    var D = W.document, LIST = [], SNK = [], at = 0, who = '', busy = null, page = null;
    var WAIT = ['gate-up', 'gate-boot', 'g1-touring', 'lr-on', 'lr-wait', 'rd-studcam', 'rd-camon', 'rd-typing', 'hn-rite', 'evc-open', 'herb-evolving'];
    function lang() { var l = ''; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || ''; } catch (e) { } l = String(l || D.documentElement.lang || 'en').slice(0, 2); return l === 'de' ? 1 : l === 'es' ? 2 : 0; }
    function t(k, o) { var s = T[k][lang()]; for (var x in o) s = s.split('{' + x + '}').join(o[x]); return s; }
    function X() { return W.LOWI_CLOUD_X; }
    function uid() { try { var s = X() && X().state && X().state(); return s && s.live && s.uid ? String(s.uid) : ''; } catch (e) { return ''; } }
    async function rpc(name, args) { var sb = await X().client(), r = await sb.rpc(name, args || {}); if (r.error) throw r.error; return r.data; }

    /* ---------- the owner's part of "Report message" ---------- */
    function css() {
      if (D.getElementById('lppCss')) return; var s = D.createElement('style'); s.id = 'lppCss';
      s.textContent = '.lpp-own{display:grid;gap:12px;margin:0 0 26px;padding:16px;border-radius:20px;border:1px solid rgba(255,120,120,.5);background:rgba(120,20,30,.28);color:#fff}.lpp-own.is-off{border-color:rgba(111,226,210,.45);background:rgba(14,60,66,.5)}' +
        '.lpp-own.is-sn{border-color:rgba(255,255,255,.26);background:rgba(255,255,255,.06)}.cs-sheet .lpp-own.is-sn .lpp-b{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.34)}.lpp-own small{font-size:12.5px;color:rgba(255,255,255,.72)}.lpp-own b{font-size:19px;line-height:1.25}.cs-sheet .lpp-own p{margin:0;font-size:15.5px;line-height:1.4;color:rgba(255,255,255,.88)}' +
        '.cs-sheet .lpp-b{width:100%;min-height:52px;border-radius:15px;font-size:17px;font-weight:750;color:#fff;border:0;background:#d8323f}.cs-sheet .lpp-b.is-q{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.28)}.cs-sheet .lpp-b:disabled{opacity:.6}' +
        '.lpp-pg{display:grid;gap:14px;color:#fff}.lpp-pg h2{margin:0}.cs-sheet .lpp-pg p{margin:0;font-size:17px;line-height:1.42;color:rgba(255,255,255,.9)}.lpp-pg img{display:block;width:100%;max-height:34vh;object-fit:contain;border-radius:18px;background:rgba(255,255,255,.05)}.cs-sheet .lpp-pg .lpp-s{font-size:14px;color:rgba(255,255,255,.7)}' +
        '.cs-sheet .lpp-b:focus-visible{outline:2px solid #fff;outline-offset:2px}';
      D.head.appendChild(s);
    }
    function own(st, name, id, sn) {
      var n = { w: name }, h = sn ? (st === 'on' ? ['konT', 'konS', 'koffB', 'back'] : st === 'off' ? ['koffT', 'koffS', '', ''] : ['kT', 'kS', 'kB', 'give']) : st === 'on' ? ['onT', 'onS', 'offB', 'back'] : st === 'off' ? ['offT', 'offS', '', ''] : ['oT', 'oS', 'oB', 'give'];
      return '<small>' + esc(t('oOnly')) + '</small><b>' + esc(t(h[0])) + '</b><p>' + esc(t(h[1], n)) + '</p>' + (h[2] ? '<button type="button" class="lpp-b' + (st === 'on' ? ' is-q' : '') + '" data-lpp="' + h[3] + '" data-sfx="none">' + esc(t(h[2])) + '</button>' : '') + '<p class="lpp-m" role="status" hidden></p>';
    }
    function ownerHTML(id, name) {
      css(); name = String(name || '').trim() || '?';
      var ask = function (sn) { rpc(sn ? 'snack_state' : 'penalty_state', { p_msg: String(id) }).then(function (on) { var b = box(id, sn); if (b && on === true && !b.__did) paint(b, 'on'); }, function () { }); };
      setTimeout(function () { ask(''); ask('1'); }, 0);
      return ['', '1'].map(function (sn) { return '<section class="lpp-own' + (sn ? ' is-sn' : '') + '" data-lpp-id="' + esc(id) + '" data-lpp-n="' + esc(name) + '" data-lpp-sn="' + sn + '">' + own('', name, id, sn) + '</section>'; }).join('');
    }
    function box(id, sn) { return [].slice.call(D.querySelectorAll('.lpp-own')).filter(function (b) { return b.getAttribute('data-lpp-id') === String(id) && (b.getAttribute('data-lpp-sn') || '') === (sn || ''); })[0]; }
    function paint(b, st) { b.classList.toggle('is-off', st === 'off'); b.innerHTML = own(st, b.getAttribute('data-lpp-n'), b.getAttribute('data-lpp-id'), b.getAttribute('data-lpp-sn')); }
    async function act(b, give) {
      var sn = b.getAttribute('data-lpp-sn'), id = b.getAttribute('data-lpp-id'), btn = b.querySelector('.lpp-b'), m = b.querySelector('.lpp-m'); if (btn.disabled) return; btn.disabled = true; b.__did = 1; m.hidden = true;
      var why = 'fail'; try { var r = await rpc((sn ? 'snack_' : 'penalty_') + (give ? 'give' : 'back'), { p_msg: id }); if (r && r.ok && sn) W.dispatchEvent(new CustomEvent('lowi:snack', { detail: { id: id, on: !!r.on } })); if (r && r.ok) return paint(b, r.on ? 'on' : 'off'); if (r && r.why === 'gone') why = 'gone'; } catch (e) { }
      btn.disabled = false; m.textContent = t(why); m.hidden = false;
    }

    /* ---------- the person's part ---------- */
    function told() { try { var o = JSON.parse(W.localStorage.getItem(KEY) || '[]'); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
    function tell(id) { var o = told(); if (o.indexOf(id) < 0) { o.push(id); try { W.localStorage.setItem(KEY, JSON.stringify(o.slice(-40))); } catch (e) { } } }
    function live() { return LIST.filter(function (r) { return !(+r.back > 0); }); }
    function book() {
      var V = W.LowiVitalsBridge, S = V && V.state && V.state(); if (!S) return { took: 0, gave: 0 };
      var d = new Date(), day = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), n = S.ledger ? S.ledger.length : 0, r = settle(S, LIST, Date.now(), day), A = W.LowiAmpel, AI = W.LowiAiPhoto, sn = A && A.raw ? snacks(S, SNK, Date.now(), day, { F: W.LowiFoodPoints, pct: function (m, l) { return A.raw(m, l); }, ai: function (u) { return !!(AI && AI.of && AI.of(u)); } }) : { took: 0, gave: 0 };
      if (r.took || r.gave || sn.took || sn.gave || (S.ledger && S.ledger.length !== n)) {
        try { if (W.LowiHerbCore) W.LowiHerbCore.sync(S); } catch (e) { } V.save();
        try { W.dispatchEvent(new CustomEvent('lowi:state', { detail: { unaward: { src: 'penalty' } } })); } catch (e) { }
        try { X().pushProfile(); } catch (e) { }
      }
      return r;
    }
    /* asks the server, at most every ten minutes, and books what changed */
    function look(force) {
      var u = uid(); if (!u || W.navigator.onLine === false) return Promise.resolve(false); if (busy) return busy;
      if (who !== u) { who = u; LIST = []; SNK = []; at = 0; } if (!force && Date.now() - at < HOLD) return Promise.resolve(true);
      busy = Promise.all([rpc('my_penalties'), rpc('my_snacks').catch(function () { return null; })]).then(function (a) { busy = null; if (uid() !== u) return false; at = Date.now(); LIST = rows(a[0]); if (Array.isArray(a[1])) SNK = a[1]; var r = book(); if (r.gave && !page && W.LowiNotice) W.LowiNotice.show(t('okS', { n: r.gave }), { kind: 'ok' }); note(0); return true; }, function () { busy = null; return false; });
      return busy;
    }
    function free() { var h = D.documentElement.classList; return !D.hidden && !page && !D.getElementById('r2ob') && !WAIT.some(function (c) { return h.contains(c); }); }
    /* once per penalty: the app's red card. It stays until it is tapped */
    function note(n) {
      var o = told(), r = live().filter(function (x) { return o.indexOf(evId(x)) < 0; })[0]; if (!r || !W.LowiNotice) return;
      if (!free()) { if (n < 60) setTimeout(function () { note(n + 1); }, 4000); return; }
      tell(evId(r)); W.LowiNotice.show(t('nS', { n: r.amt }), { kind: 'err', title: t('pT'), action: { t: t('nB'), fn: function () { open(r.id); } } });
    }
    function pageHTML(st, r) {
      var n = { n: r ? r.amt : AMT }; if (st === 'ok') return '<h2>' + esc(t('okT')) + '</h2><p role="status">' + esc(t('okS', n)) + '</p>'; if (!r) return '<h2>XP</h2><p>' + esc(t('none')) + '</p>';
      return '<h2>' + esc(t('pT')) + '</h2>' + (/^https:\/\/[^\s"'<>]+$/.test(r.pic || '') ? '<img src="' + esc(r.pic) + '" alt="">' : '') + '<p>' + esc(t('pS', n)) + '</p><p>' + esc(t('pH', n)) + '</p><button type="button" class="lpp-b" data-lpp="remove" data-sfx="none">' + esc(t('pB')) + '</button><p class="lpp-m" role="alert" hidden></p><p class="lpp-s">' + esc(t('pQ')) + '</p>';
    }
    function open(id) {
      css(); var l = live(), r = l.filter(function (x) { return x.id === id; })[0] || l[0] || null; if (r) tell(evId(r)); if (!W.LowiR2 || !W.LowiR2.sheet) return; try { if (W.LowiRanking && W.LowiRanking.closeXp) W.LowiRanking.closeXp(); } catch (e) { }   /* opened from Your XP: that list lies on top of every page */
      var ov = W.LowiR2.sheet('<div class="cs-sheet" data-noi18n data-sfx="none"><div class="lpp-pg" data-lpp-id="' + esc(r ? r.id : '') + '">' + pageHTML('', r) + '</div></div>', { cls: 'cs-overlay' }); return ov;
    }
    async function drop(pg) {
      var id = pg.getAttribute('data-lpp-id'), btn = pg.querySelector('.lpp-b'), m = pg.querySelector('.lpp-m'), r = LIST.filter(function (x) { return x.id === id; })[0]; if (btn.disabled) return; btn.disabled = true; btn.textContent = t('pW'); m.hidden = true; page = pg;
      try {
        var sb = await X().client(), a = await sb.from('messages').delete().eq('id', id).eq('user_id', uid()).select('id'); if (a.error) throw a.error;
        try { X().community.remove(id); } catch (e) { }
        if (busy) await busy; await look(true); var still = live().some(function (x) { return x.id === id; }); if (still) throw new Error('still');
        pg.innerHTML = pageHTML('ok', r);
      } catch (e) { btn.disabled = false; btn.textContent = t('pB'); m.textContent = t('fail'); m.hidden = false; }
      page = null;
    }
    /* a tapped phone notification: waits for the start gate and the sign-in */
    function push(n) {
      n = n || 0; if (!free() || !uid() || !W.LowiR2) { if (n < 60) setTimeout(function () { push(n + 1); }, 500); return; }
      look(true).then(function () { if (W.LowiNotice && W.LowiNotice.now && W.LowiNotice.now() && live()[0]) W.LowiNotice.close(); open(); });
    }
    D.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('[data-lpp]'); if (!b) return; e.preventDefault(); var k = b.getAttribute('data-lpp');
      if (k === 'remove') drop(b.closest('.lpp-pg')); else if (k === 'open') open(b.getAttribute('data-lpp-id')); else act(b.closest('.lpp-own'), k === 'give');
    });
    D.addEventListener('visibilitychange', function () { if (!D.hidden) setTimeout(function () { look(false); }, 2500); });
    (function first(n) { setTimeout(function () { if (uid()) look(false); else if (n < 40) first(n + 1); }, n ? 3000 : 7000); })(0);
    return { ownerHTML: ownerHTML, look: look, open: open, push: push, settle: settle, _live: live };
  };
  return core;
});
