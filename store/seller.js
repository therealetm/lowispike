/* store/seller.js (31 Dec 2026): the seller's own page (link, share, sales, money, the month's fee) and the owner's (files, sellers, what
   is owed). Drawn into any box: the product page draws them, and studio/shop.js opens them as pages of the Studio.
   me(box, {call, lang, data}), owner(box, {call, lang}); call(body) asks the function `shop` with the person's own session. */
(function () {
  'use strict';
  var W = window, D = document, C = W.LowiShopCore; if (!C || W.LowiSeller) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  function day(at, l) { try { return new Date(at).toLocaleDateString(l === 'de' ? 'de-DE' : l === 'es' ? 'es-ES' : 'en-GB', {day: 'numeric', month: 'long'}); } catch (e) { return ''; } }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(function () { return old(text); });
    return Promise.resolve(old(text));
  }
  function old(text) { var a = D.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; D.body.appendChild(a); a.select(); try { D.execCommand('copy'); } catch (e) { } a.remove(); }
  function flash(b, word, back) { b.textContent = word; clearTimeout(b.__t); b.__t = setTimeout(function () { b.textContent = back; }, 1800); }
  /* the steps; sold = null: only the steps, no bar of one's own */
  function steps(l, me) {
    var t = function (k, v) { return C.t(k, l, v); }, n = me ? me.sold : null, li = function (title, sub, word, part, isWord) { return '<li class="sl-st"><b>' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</b><strong' + (isWord ? ' class="is-word"' : '') + '>' + esc(word) + '</strong><span class="sl-bar" aria-hidden="true"><i style="width:' + Math.round(Math.max(0, Math.min(1, part)) * 100) + '%"></i></span></li>'; };
    var pc = function (r) { return l === 'en' ? r + '%' : r + '\u00a0%'; };
    var a = C.STEPS.map(function (s, i) { return li(i ? t('sN', {n: s.at}) : t('sStart'), t('ofEach'), pc(s.rate), n == null ? s.rate / 45 : i ? n / s.at : 1); });
    a.splice(1, 0, li(t('sFeeS'), '', t('sFee'), n == null ? .3 : me.month / C.WAIVE, true));
    return '<ol class="sl-steps">' + a.join('') + '</ol><p class="sx-s">' + esc(t('rule')) + '</p>';
  }
  function meHTML(j, l) {
    var t = function (k, v) { return C.t(k, l, v); }, d = C.ladder(j.sold), pc = function (r) { return l === 'en' ? r + '%' : r + '\u00a0%'; }, usd = function (c) { return C.money(c, 'usd', l); };
    return '<section class="bx"><div class="bx-t bx-high"><p class="sl-lab">' + esc(t('myLink')) + '</p><div class="sx-code is-link"><span><b>' + esc(C.link(j.code).replace('https://', '')) + '</b></span></div><button type="button" class="sx-btn" data-sl="copy">' + esc(t('copyL')) + '</button><a class="sx-btn is-quiet" href="' + esc(C.link(j.code)) + '" target="_blank" rel="noopener">' + esc(t('seePage')) + '</a></div>' +
      '<div class="bx-t bx-mid"><p class="sl-lab">' + esc(t('myShare')) + '</p><p class="sl-big">' + pc(d.rate) + '</p><span class="sl-bar" style="display:block" role="img" aria-label="' + esc(d.next ? t(d.left === 1 ? 'toNext1' : 'toNext', {n: d.left, r: d.next.rate}) : t('top')) + '"><i style="width:' + Math.round(d.part * 100) + '%"></i></span><p class="sx-s">' + esc(d.next ? t(d.left === 1 ? 'toNext1' : 'toNext', {n: d.left, r: d.next.rate}) : t('top')) + '</p></div>' +
      '<div class="bx-t bx-3 bx-low bx-k-blue"><p class="sl-lab">' + esc(t('sold')) + '</p><p class="sl-num">' + (+j.sold || 0) + '</p>' + (j.start ? '<p class="sx-s">' + esc(t('ofWhich', {n: j.start})) + '</p>' : '') + '</div>' +
      '<div class="bx-t bx-3 bx-low bx-k-yellow"><p class="sl-lab">' + esc(t('earned')) + '</p><p class="sl-num">' + esc(usd(j.earned)) + '</p></div>' +
      '<div class="bx-t bx-3 bx-low bx-k-green"><p class="sl-lab">' + esc(t('open')) + '</p><p class="sl-num">' + esc(usd(Math.max(0, j.earned - j.paid))) + '</p></div>' +
      '<div class="bx-t bx-3 bx-low bx-k-grey"><p class="sl-lab">' + esc(t('paidOut')) + '</p><p class="sl-num">' + esc(usd(j.paid)) + '</p></div>' +
      '<div class="bx-t bx-mid bx-k-pink"><p class="sl-lab">' + esc(t('feeM')) + '</p><p class="sl-num">' + esc(j.waived ? t('feeYes') : t('fee0', {n: Math.min(2, +j.month || 0)})) + '</p><p class="sx-s">' + esc(j.waived && j.credit ? t('feeCr', {p: C.money(j.credit.cents, j.credit.currency, l)}) : t('feeNo')) + '</p></div>' +
      '<div class="bx-t bx-low bx-k-violet bx-end"><p class="sl-lab">' + esc(t('lastH')) + '</p>' + (j.sales && j.sales.length ? '<ul class="sl-rows">' + j.sales.map(function (s) { return '<li><span>' + esc(day(s.at, l)) + ' <small>' + esc(s.refunded ? t('back') : pc(s.rate)) + '</small></span><b>' + esc(s.refunded ? usd(0) : usd(s.commission)) + '</b></li>'; }).join('') + '</ul>' : '<p class="sx-p"><b>' + esc(t('none')) + '</b><br>' + esc(t('noneS')) + '</p>') + '<p class="sx-s">' + esc(t('how')) + '</p></div></section>' +
      '<section class="bx"><div class="bx-t bx-end"><h2 class="sx-h sx-h2">' + C.t('sellH', l).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</h2>' + steps(l, j) + '</div></section>';
  }
  function waiting(box, l) { box.innerHTML = '<p class="sx-p" role="status">' + esc(C.t('wait', l)) + '</p>'; }
  function failed(box, l, retry) { box.innerHTML = '<p class="sx-err" role="alert">' + esc(C.t('eLoad', l)) + '</p><button type="button" class="sx-btn is-quiet">' + esc(C.t('again', l)) + '</button>'; box.querySelector('button').onclick = retry; }
  function me(box, o) {
    var l = o.lang; box.classList.add('sl');
    function draw(j) { box.innerHTML = meHTML(j, l); var b = box.querySelector('[data-sl="copy"]'); b.onclick = function () { copy(C.link(j.code)).then(function () { flash(b, C.t('copied', l), C.t('copyL', l)); }); }; }
    if (o.data) return draw(o.data);
    waiting(box, l); o.call({action: 'mine', link: true}).then(function (j) { if (box.isConnected) draw(j); }).catch(function () { if (box.isConnected) failed(box, l, function () { me(box, o); }); });
  }
  /* ---- the owner ---- */
  function owner(box, o) {
    var l = o.lang, t = function (k, v) { return C.t(k, l, v); }, usd = function (c) { return C.money(c, 'usd', l); }, J = null, NOTE = {}, ADDED = {}; box.classList.add('sl');
    function file(kind, title, miss) { var f = (J.files || []).filter(function (x) { return x.kind === kind; })[0];
      return '<div class="sl-file"><span><b>' + esc(title) + '</b><small' + (f || kind === 'video' ? '' : ' class="is-miss"') + '>' + esc(NOTE[kind] || (f ? f.name : miss)) + '</small></span><button type="button" class="sx-mini" data-up="' + kind + '" aria-label="' + esc(title + ': ' + t(f ? 'swap' : 'put')) + '">' + esc(t(f ? 'swap' : 'put')) + '</button></div>'; }
    function one(s) { var due = s.earned - s.paid, pc = l === 'en' ? s.rate + '%' : s.rate + '\u00a0%';
      return '<div class="bx-t bx-mid" data-uid="' + esc(s.uid) + '"><p class="sl-who" style="margin:0"><span>' + esc(s.name || t('noName')) + '</span><span>' + pc + '</span></p>' +
        '<ul class="sl-rows"><li><span>' + esc(t('sold')) + '</span><b>' + s.sold + '</b></li><li><span>' + esc(t('earned')) + '</span><b>' + esc(usd(s.earned)) + '</b></li><li><span>' + esc(t('owe')) + '</span><b>' + esc(usd(Math.max(0, due))) + '</b></li><li><span>' + esc(t('fee')) + '</span><b>' + esc(s.waived ? t('feeGone') : s.month + ' / 2') + '</b></li></ul>' +
        (due > 0 ? '<button type="button" class="sx-btn is-quiet" data-pay="' + due + '">' + esc(t('pay1', {p: usd(due)})) + '</button>' : '') +
        '<label class="sl-lab" style="display:block;margin-top:14px" for="sn' + esc(s.uid) + '">' + esc(t('startN')) + '</label><div class="sl-n"><input class="sx-in" id="sn' + esc(s.uid) + '" type="number" min="0" step="1" inputmode="numeric" value="' + (+s.start || 0) + '"><button type="button" class="sx-mini" data-start>' + esc(NOTE[s.uid] || t('save')) + '</button></div>' +
        (s.sales.length ? '<details><summary class="sx-link">' + esc(t('lastH')) + '</summary><ul class="sl-rows">' + s.sales.map(function (x) { return '<li><span>' + esc(day(x.at, l)) + ' <small>' + esc(x.refunded ? t('back') : usd(x.commission)) + '</small></span>' + (x.refunded ? '' : '<button type="button" class="sx-mini" data-undo="' + esc(x.id) + '">' + esc(t('undo')) + '</button>') + '</li>'; }).join('') + '</ul></details>' : '') + '</div>'; }
    /* who only looked at their link is not in the list; the search finds everyone */
    function shown() { return J.sellers.filter(function (s) { return s.sold || s.earned || s.paid || s.sales.length || ADDED[s.uid]; }); }
    function draw() {
      var due = J.sellers.reduce(function (a, s) { return a + Math.max(0, s.earned - s.paid); }, 0);
      box.innerHTML = '<section class="bx"><div class="bx-t bx-3 bx-mid bx-k-yellow"><p class="sl-lab">' + esc(t('owe')) + '</p><p class="sl-num">' + esc(usd(due)) + '</p></div><div class="bx-t bx-3 bx-mid bx-k-blue"><p class="sl-lab">' + esc(t('allSold')) + '</p><p class="sl-num">' + J.all + '</p></div>' +
        '<div class="bx-t bx-end">' + file('pdf', t('fPdf'), t('fNone')) + file('prompt', t('fPrompt'), t('fNone')) + file('video', t('fVideo'), t('fVid0')) + '<input type="file" hidden data-file></div></section>' +
        '<section class="bx"><div class="bx-t bx-low"><h2 class="sx-h sx-h2">' + esc(t('sellers')) + '</h2>' + (shown().length ? '' : '<p class="sx-p">' + esc(t('noSell')) + '</p>') + '<label class="sl-lab" style="display:block;margin-top:12px" for="slq">' + esc(t('add')) + '</label><p class="sx-s">' + esc(t('addS')) + '</p><input class="sx-in" id="slq" style="margin-top:8px" type="search" autocomplete="off"><div data-found></div></div>' + shown().map(one).join('') + '</section>' +
        '<a class="sx-btn is-quiet" href="https://lowispike.com/store/" target="_blank" rel="noopener">' + esc(t('seePage')) + '</a>';
      box.querySelector('#slq').oninput = function () { find(this.value); };
      box.querySelector('[data-file]').onchange = function () { if (this.files[0]) put(this.getAttribute('data-file'), this.files[0]); };
    }
    function load() { return o.call({action: 'sellers'}).then(function (j) { J = j; if (box.isConnected) draw(); }); }
    function start() { waiting(box, l); load().catch(function () { if (box.isConnected) failed(box, l, start); }); }
    var ft = 0; function find(q) { clearTimeout(ft); ft = setTimeout(function () { var f = box.querySelector('[data-found]'); if (!f) return; if (q.trim().length < 2) { f.innerHTML = ''; return; }
      o.call({action: 'people', q: q}).then(function (j) { f.innerHTML = '<ul class="sl-rows">' + (j.people.length ? j.people.map(function (p) { return '<li><span>' + esc(p.name || t('noName')) + '<br><small>' + esc(p.email) + '</small></span><button type="button" class="sx-mini" data-add="' + esc(p.uid) + '">' + esc(t('addB')) + '</button></li>'; }).join('') : '<li>' + esc(t('nobody')) + '</li>') + '</ul>'; }).catch(function () { f.innerHTML = '<p class="sx-err" role="alert">' + esc(t('eLoad')) + '</p>'; }); }, 300); }
    function put(kind, f) {
      NOTE[kind] = t('putting'); draw(); var P = '';
      o.call({action: 'upload', kind: kind, name: f.name}).then(function (j) { P = j.path; return fetch(j.url, {method: 'PUT', headers: {'Content-Type': f.type || 'application/octet-stream'}, body: f}); }).then(function (r) { if (!r.ok) throw new Error('put'); return o.call({action: 'uploaded', kind: kind, path: P, name: f.name}); })
        .then(function () { delete NOTE[kind]; return load(); }).catch(function () { NOTE[kind] = t('eLoad'); if (box.isConnected) draw(); });
    }
    /* the money buttons ask for a second tap */
    function sure(b, go) { if (!b.__sure) { b.__sure = 1; b.textContent = t('pay2'); return; } b.disabled = true; go().then(function (j) { if (j && j.ok === false) throw new Error('no'); return load(); }).catch(function () { b.disabled = false; b.__sure = 0; b.textContent = t('eLoad'); }); }
    if (!box.__sl) { box.__sl = 1; box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || !J) return; var w = b.closest('[data-uid]'), uid = w && w.getAttribute('data-uid');
      if (b.dataset.up) { var i = box.querySelector('input[type="file"]'); i.setAttribute('data-file', b.dataset.up); i.value = ''; i.click(); return; }
      if (b.dataset.pay) return sure(b, function () { return o.call({action: 'payout', uid: uid, cents: +b.dataset.pay}); });
      if (b.dataset.undo) return sure(b, function () { return o.call({action: 'undo', id: b.dataset.undo}); });
      if (b.dataset.add) { b.disabled = true; ADDED[b.dataset.add] = 1; o.call({action: 'start', uid: b.dataset.add, n: (J.sellers.filter(function (s) { return s.uid === b.dataset.add; })[0] || {}).start || 0}).then(load).then(function () { var n = box.querySelector('[data-uid="' + b.dataset.add + '"]'); if (n) n.scrollIntoView({block: 'center'}); }).catch(function () { b.disabled = false; b.textContent = t('again'); }); return; }
      if (b.hasAttribute('data-start')) { var n = Number(w.querySelector('input').value); b.disabled = true; o.call({action: 'start', uid: uid, n: Math.max(0, Math.round(n) || 0)}).then(function (j) { if (!j.ok) throw new Error('no'); NOTE[uid] = t('saved'); return load(); }).then(function () { setTimeout(function () { delete NOTE[uid]; var x = box.querySelector('[data-uid="' + uid + '"] [data-start]'); if (x) x.textContent = t('save'); }, 1800); }).catch(function () { b.disabled = false; b.textContent = t('again'); }); }
    }); }
    start();
  }
  W.LowiSeller = {me: me, owner: owner, steps: steps, copy: copy, flash: flash};
})();
