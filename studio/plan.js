/* studio/plan.js (30 Dec 2026): how much video a week has, what one video uses of it, and what is left.
   Emmanuel: "Muse limits + the maths must be clear everywhere, so nobody has to ask me ... Before any generation, show the cost in seconds
   and the estimate left ... warn before, block or require explicit confirm when it would overuse, and offer the maths-friendly
   alternative (15s loop) in one tap."
   The numbers and the sums are studio/connect-core.js (PLAN, planOf, fitOf, okOf), the words are its lm.. words, what was used the
   server knows (studio-mcp "plan" and "jobs_pull"). Here are only the parts that show it:
     tileHTML()   the Studio's front page: "Video this week, 30 of 45 s left"
     open()       the page behind it: "How it adds up"
     lineHTML(x)  one line above Send in the two rooms: what the finished video will use
     cardHTML(j)  the confirm step on the preview, with the button that fits and the other way
   A number is never made up: until the server answered, only the plan itself is said. Every date is called an estimate. */
(function () {
  'use strict';
  var W = window, D = document, S = W.STUDIO, C = W.StudioConnectCore, P = W.StudioPages; if (!S || !C || !P || W.StudioPlan) return;
  var L = C.langOf(S.L), H = C.HELPER, esc = S.esc, PID = 'plan', KEY = 'lowi.studio.plan.v1';
  var X = null, SKEW = 0, busy = false, msg = '', coded = false, asked = 0, codeT = 0;
  function t(k, o) { o = o || {}; o.n = H.name; return C.t(k, L, o).replace(/(\d) s\b/g, '$1\u00a0s').replace(/(\d) × (\d+\u00a0s)/g, '$1\u00a0×\u00a0$2'); }      /* "15 s" stays on one line */
  function lead(s) { var i = s.indexOf('. ') + 1; return i ? '<b>' + esc(s.slice(0, i)) + '</b>' + esc(s.slice(i)) : esc(s); }
  function who() { try { var u = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); u = u && u.user; return u && u.id && !u.is_anonymous ? String(u.id) : ''; } catch (e) { return ''; } }
  /* the last answer stays on the phone, so the page does not start empty; another person's is never shown */
  (function () { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.who && o.who === who() && o.x) X = o.x; } catch (e) { } })();
  function now() { return Date.now() + SKEW; }
  function known() { return !!X; }
  function get() { return C.planOf(X || {}, now()); }
  /* the server's answer; at: its clock. An older server sends none: then nothing here pretends to know */
  function took(x, at) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.used)) return; var ms = Date.parse(at || ''); if (ms) SKEW = ms - Date.now();
    var was = JSON.stringify(X); X = {more: x.more === true, used: x.used, clips: Array.isArray(x.clips) ? x.clips : null, week: x.week || null}; try { localStorage.setItem(KEY, JSON.stringify({who: who(), x: X})); } catch (e) { } if (JSON.stringify(X) !== was) tell();
  }
  function tell() { paint(); if (W.StudioShelf && W.StudioShelf.redraw) W.StudioShelf.redraw(); var e = D.querySelector('.wk-tile'), w; if (e) { w = D.createElement('div'); w.innerHTML = tileHTML(); if (w.firstChild) e.replaceWith(w.firstChild); } }
  function load(more) {
    var CN = W.StudioConnect; if (!CN || !who()) return Promise.resolve(false); asked = Date.now();
    return CN.call(typeof more === 'boolean' ? {action: 'plan', more: more} : {action: 'plan'}).then(function (r) { took(r.plan, r.now); return true; }, function () { return false; });
  }
  /* Free or Pro (31 Dec 2026, Emmanuel: "We shouldn't confuse both, and it should be easily selected. Even in the main page"): two buttons, the
     same everywhere. The choice counts at once, the server keeps it. */
  function pickHTML() { var m = get().more; return '<div class="cs-plq"><span id="plQ">' + esc(t('plQ')) + '</span><span class="cs-pls" role="radiogroup" aria-labelledby="plQ">' + [[false, 'plFree'], [true, 'plPro']].map(function (x) { return '<button type="button" role="radio" data-h="planIs" data-k="' + (x[0] ? 1 : 0) + '" aria-checked="' + (m === x[0]) + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</span></div>'; }
  function choose(more) {
    if (busy || get().more === more) return; var was = X; busy = true; msg = ''; X = {more: more, used: X ? X.used : [], clips: X ? X.clips : null, week: null}; tell();
    load(more).then(function (ok) { busy = false; if (!ok) { X = was; msg = t('hoFail'); if (!body() && S.toast) S.toast(msg); } tell(); });
  }
  function day(ms) { try { return new Date(ms - SKEW).toLocaleDateString(L, {weekday: 'short', day: 'numeric', month: 'short'}); } catch (e) { return new Date(ms).toISOString().slice(0, 10); } }

  /* ---------- the bar: one compartment for each 15 seconds; what is left (30 Dec 2026, evening: like the bar of the day's AI right
     above it; before, a full bar meant "used up" here and "all left" there), and the lighter end is what this one takes ---------- */
  function barHTML(need) {
    var p = get(), out = '', i, a, b, n = need > 0 ? need : 0, pct = function (v) { return Math.max(0, Math.min(100, v / C.PLAN.sec * 100)); };
    for (i = 0; i < C.PLAN.loops; i++) { b = (p.more ? p.week : p.left) - i * C.PLAN.sec; a = p.more ? b : b - n; out += '<span class="wk-s"><i class="is-take" style="width:' + pct(b).toFixed(1) + '%"></i><i class="is-left" style="width:' + pct(a).toFixed(1) + '%"></i></span>'; }
    return '<span class="wk-bar' + (p.used + n > p.week ? ' is-over' : '') + '" aria-hidden="true">' + out + '</span>';
  }
  /* 1 Jan 2027, late (Emmanuel: "I want to see the timer ticking"): <lowi-timer at="seconds of the clock"> counts down by itself wherever it
     stands, every second, with the server's clock; `line`: in one line of text. Nothing else on the page has to be drawn again. */
  (function () {
    if (!W.customElements || !W.HTMLElement || W.customElements.get('lowi-timer')) return; var all = [], beat = 0, over = 0, two = function (n) { return (n < 10 ? '0' : '') + n; };
    function draw(e) {
      var at = +e.getAttribute('at') || 0, x = C.leftOf(at, now()), k = x.d ? ['d', 'h', 'm', 's'] : x.h ? ['h', 'm', 's'] : ['m', 's'], sig = k.join('');
      if (e.hasAttribute('line')) { e.textContent = (x.d ? x.d + '\u00a0' + C.t(x.d === 1 ? 'tkd1' : 'tkd', L) + ' ' : '') + (x.d || x.h ? two(x.h) + ':' : '') + two(x.m) + ':' + two(x.s); }
      else {
        if (e.__sig !== sig) { e.__sig = sig; e.innerHTML = k.map(function (u) { return '<span aria-hidden="true"><b></b><small></small></span>'; }).join(''); }
        k.forEach(function (u, i) { var c = e.children[i], v = u === 'd' ? String(x.d) : two(x[u]), n = C.t(u === 'd' && x.d === 1 ? 'tkd1' : 'tk' + u, L); if (c.firstChild.textContent !== v) c.firstChild.textContent = v; if (c.lastChild.textContent !== n) c.lastChild.textContent = n; });
      }
      var l = C.hmOf(at, L, now()); if (e.getAttribute('aria-label') !== l) e.setAttribute('aria-label', l);
      if (x.over && over !== at) { over = at; setTimeout(function () { tell(); load(); if (W.StudioShelf && W.StudioShelf.load) W.StudioShelf.load(true); }, 1200); }      /* the time is over: ask how it stands now */
    }
    function go() { if (!D.hidden) all.forEach(draw); }
    class T extends W.HTMLElement { connectedCallback() { all.push(this); draw(this); if (!beat) beat = setInterval(go, 1000); } disconnectedCallback() { all = all.filter(function (x) { return x !== this; }, this); if (!all.length) { clearInterval(beat); beat = 0; } } }
    W.customElements.define('lowi-timer', T); if (D.addEventListener) D.addEventListener('visibilitychange', go);
  })();
  function leftText() { var p = get(); return p.more ? t('lmMore') : t('lmLeft', {l: p.left, w: p.week}); }
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v5l3 2"/><path d="M4.500 9A8 8 0 1 1 4 13"/><path d="M4 4.500V9h4.500"/></svg>';
  function tileHTML() {
    var p = get(), r = p.more ? C.roomOf(p, hour()) : null;      /* 1 Jan 2027, late: Power has no bar here (three full ones stood beside a week that was used up) */
    if (r) return '<button type="button" class="bx-t bx-low bx-k-violet wk-tile' + (r.k === 'go' ? '' : ' is-full') + '" data-h="plan"><span class="bx-i wk-i" aria-hidden="true">' + ICON + '</span><span class="wk-tx"><b>' + esc(t(r.k === 'go' ? 'lmWeek' : r.k === 'hour' ? 'tkH' : 'tkW')) + '</b><small>' + (r.at ? esc(t('tkBack')) + ' ' + C.timerHTML(r.at, true) : esc(r.k === 'go' ? p.seven ? t('tk7', {c: p.seven.n}) : t('tkGoS') : t('tkNo'))) + '</small></span></button>';
    return '<button type="button" class="bx-t bx-low bx-k-violet wk-tile" data-h="plan" aria-label="' + esc(t('lmT') + ': ' + (p.more ? leftText() : t('lmLeftA', {l: p.left, w: p.week}))) + '"><span class="bx-i wk-i" aria-hidden="true">' + ICON + '</span><span class="wk-tx"><b>' + esc(t('lmWeek')) + '</b><small>' + esc(leftText()) + '</small>' + barHTML(0) + '</span></button>';
  }

  /* ---------- today's share of the app's own AI (30 Dec 2026, evening): ../ai-share.js draws the bar and keeps it true ---------- */
  var AI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13.500h6L10 21l8-10.500h-6z"/></svg>';
  function AS() { var A = W.LowiAiShare; if (A) A.load(); return A && A.get() ? A : null; }
  function aiHTML() { var A = AS(); return A ? '<button type="button" class="bx-t bx-low bx-k-teal wk-ait" data-h="plan" aria-label="' + esc(t('lmAi') + ': ' + A.say()) + '"><span class="bx-i wk-i" aria-hidden="true">' + AI + '</span>' + A.bar('ai') + '</button>' : '<span class="wk-ai0" hidden></span>'; }
  /* the number came after the page was drawn */
  W.addEventListener('lowi:ai-share', function () { var e = D.querySelector('.wk-ai0'), w; if (e) { w = D.createElement('div'); w.innerHTML = aiHTML(); if (w.firstChild) e.replaceWith(w.firstChild); } if (body()) paint(); });

  /* ---------- the page ---------- */
  function pageHTML() {
    var p = get(), o = '', site = H.get.replace(/^https:\/\//, ''), A = AS(), m = W.StudioMember && W.StudioMember.state ? W.StudioMember.state() : null;
    if (A) o += '<section class="ho-al wk-top">' + A.bar('ai') + ['lmAi1', 'lmAi2', 'lmAi3'].map(function (k) { return '<p>' + esc(t(k)) + '</p>'; }).join('') + (m && m.open === false && m.member === false && !m.owner ? '<p>' + esc(t('lmAi4')) + '</p><button type="button" class="wk-go" data-pl="join">' + esc(t('lmAiB')) + '</button>' : '') + '</section>';
    /* 1 Jan 2027: the same words as the box on the front page (StudioShelf.usedPage), so both can never say two things */
    o += '<section class="ho-al wk-top cs-used"><h2>' + esc(t('usT')) + '</h2>' + pickHTML() + (msg ? '<p class="cx-msg is-on" role="status">' + esc(msg) + '</p>' : '') + (W.StudioShelf && W.StudioShelf.usedPage ? W.StudioShelf.usedPage() : '') + (p.more ? '' : p.back.slice(0, 3).map(function (b) { return '<p class="wk-note">' + esc(t('lmBack', {x: b.sec, d: day(b.at)})) + '</p>'; }).join('')) + '<small>' + esc(t(p.more ? 'usHow' : 'usHowF', {a: C.HOUR})) + '</small></section>';
    if (!p.more) o += '<section class="ho-al wk-how"><ul class="wk-sum">' + ['lm1', 'lm2', 'lm3'].map(function (k) { return '<li><strong>' + esc(t(k)) + '</strong><small>' + esc(t(k + 's')) + '</small></li>'; }).join('') + '</ul></section>';
    o += '<section class="ho-al"><h2>' + esc(t('lmPrevT')) + '</h2><p>' + esc(t('lmPrevS')) + '</p></section>';
    if (H.code) o += '<section class="ho-al"><h2>' + esc(t('lmTokT')) + '</h2><p>' + esc(t('lmTokS', {c: H.code, g: site})) + '</p><p>' + esc(t('lmTokN')) + '</p><a class="ld-btn ld-btn--block ld-btn--glass" data-pl="get" href="' + esc(H.get) + '" target="_blank" rel="noopener"><span>' + esc(t('hoGet')) + '</span></a><button type="button" class="wk-go" data-pl="code">' + esc(t(coded ? 'hoCodeOk' : 'hoCodeGo', {c: H.code})) + '</button></section>';
    if (!p.more) o += '<section class="ho-al"><h2>' + esc(t('lmUpT')) + '</h2><p>' + esc(t('lmUpS')) + '</p></section>';
    return '<div class="cx ho wk">' + o + '<p class="ho-fine">' + esc(t(p.more ? 'plFineP' : 'lmFine')) + '</p></div>';
  }
  function body() { var e = P.get(PID); return e ? e.querySelector('.st-pg-b') : null; }
  function paint() { var b = body(), a = b && b.contains(D.activeElement) ? D.activeElement.getAttribute('data-pl') : '', f; if (!b) return; b.innerHTML = pageHTML(); if (a && (f = b.querySelector('[data-pl="' + a + '"]'))) try { f.focus({preventScroll: true}); } catch (e) { } }
  function copyCode() { S.copy(H.code).then(function (ok) { coded = !!ok; paint(); clearTimeout(codeT); if (ok) codeT = setTimeout(function () { coded = false; paint(); }, 3000); }); }
  function tap(e) {
    var b = e.target.closest ? e.target.closest('[data-pl]') : null; if (!b) return; var k = b.getAttribute('data-pl');
    if (k === 'join') return W.StudioMember && W.StudioMember.sheet('ai');
    if (k === 'get' || k === 'code') return copyCode();      /* the code is on the clipboard with the tap that opens the sign-up page */
  }
  function open() { msg = ''; P.push(PID, {title: t('lmT'), html: '', cls: 'cx-page ho-page', render: function (b) { b.addEventListener('click', tap); }}); paint(); load(); return true; }

  /* 1 Jan 2027: what is known before anything starts (Emmanuel: "Never start a job silently into a known wall"). The hour comes from the front page (StudioShelf) */
  function hour() { var H2 = W.StudioShelf; return H2 && H2.hour ? H2.hour() : null; }
  function at(ms) { return C.hmOf(ms / 1000, L, now()); }
  function lastText(p) { return t('lmUsed', {u: p.seven ? p.seven.sec : p.used}); }
  function weekLine(p) { return p.full ? '<p class="wk-note wk-full" role="status">' + esc(p.full.back ? t('ahFull', {t: at(p.full.back)}) : t('ahFull0')) + '</p>' : ''; }
  function aheadHTML(x, p) {
    var h = p.more ? hour() : null, a = p.full ? null : C.aheadOf(x.clips, h, now()), o = weekLine(p);
    if (x.parts > C.GEN) o += '<p class="wk-note">' + esc(t('ahPart', {r: Math.ceil(x.parts / C.GEN), m: C.GEN})) + '</p>';
    if (a) o += '<p class="wk-note">' + esc(a.now ? t('ahNow', {t: at(a.at * 1000)}) : h.n ? t('ahFit', {d: h.n, a: h.max, f: a.fit, t: at(a.at * 1000)}) : t('gnHour', {h: C.HOUR})) + '</p>';
    return o;
  }

  /* ---------- above Send ---------- need: the seconds of the finished video, 0: not known yet */
  function goHTML() { return ' <button type="button" class="wk-go" data-h="plan">' + esc(t('lmT')) + ' ›</button>'; }
  function lineHTML(need) {
    var p = get(), f = C.fitOf(p, need), h = p.more ? hour() : null; if (!asked) load();
    return '<p class="rx-fine wk-line' + (known() && need && f.over ? ' is-over' : '') + '">' + esc(!known() || !need ? t('lmSend0') : p.more ? t('lmUse', {x: need}) + ' ' + lastText(p) + (h ? ' ' + t('ahLine', {d: h.n, a: h.max}) : '') : t(f.over ? 'lmSendO' : 'lmSend', {x: need, l: p.left})) + goHTML() + '</p>' + (known() ? weekLine(p) : '');
  }

  /* ---------- the confirm step ---------- o: {sec (the server's secOf), busy, sure, held} -> {html, main, alt}; the taps are handoff.js */
  function cardHTML(o) {
    var p = get(), k = C.okOf(o.sec, p), f = k.fit, over = !f.ok, x = o.sec, b = function (a, label, cls, small) { return '<button type="button" class="ld-btn ld-btn--block ' + cls + (small ? ' wk-two' : '') + '" data-ho="' + a + '"' + (o.busy ? ' disabled' : '') + '><span>' + esc(label) + (small ? '<small>' + esc(small) + '</small>' : '') + '</span></button>'; };
    var h = '<section class="ho-al wk-ask' + (over ? ' is-over' : '') + '"' + (over ? ' role="alert"' : '') + '>' + (over && o.held ? '<p><b>' + esc(t('lmHeld')) + '</b></p>' : '') +
      '<p class="wk-say">' + (over ? lead(t(f.big ? 'lmBig' : 'lmOver', {x: k.need, l: p.left})) : '<b>' + esc(t('lmUse', {x: k.need})) + '</b> ' + esc(p.more ? lastText(p) : t('lmAfter', {l: p.left, a: f.after}))) + '</p>' + (over && !p.more ? barHTML(k.need) : '') +
      (x.parts > 0 && !over ? '<p class="wk-note">' + esc(t(x.parts > 1 ? 'ptAsk' : 'ptAsk1', {a: x.parts, s: (x.plan || []).join(' + ')}) + (x.parts > 1 && !x.tried ? ' ' + t('ptTry') : '')) + '</p>' : '') + (x.six && !over ? '<p class="wk-note">' + esc(t(x.six.moves > x.six.max ? 'gnAll' : 'gnSix', {a: x.six.shots, m: Math.min(x.six.moves, x.six.max), r: x.six.rounds})) + (x.six.rounds > 1 ? ' ' + esc(t('gnIf')) : '') + '</p>' : x.loop && x.all > x.loop ? '<p class="wk-note">' + esc(t('lmLoopS', {x: x.loop})) + '</p>' : '') + (over ? '' : aheadHTML(x, p)) + (k.main === 'wait' && f.when ? '<p class="wk-note">' + esc(t('lmWhen', {d: day(f.when)})) + '</p>' : '') +
      (over ? '<p class="wk-note">' + goHTML() + '</p>' : '') + '</section>';
    if (k.main === 'yes') h += b('yes', t('pvYes'), 'ld-btn--primary'); else if (k.main === 'loop') h += b('loop', t('lmLoop'), 'ld-btn--primary'); else if (k.main === 'short') h += b('short', t('lmShort'), 'ld-btn--primary', t('lmShortS'));
    if (k.alt === 'all') h += b(C.fitOf(p, x.all).ok ? 'all' : 'sureall', o.sure === 'sureall' ? t('lmSure2') : t('lmAll', {x: x.all}), 'ld-btn--glass'); else if (k.alt === 'six') h += b('six', t('gnBest', {m: x.six.max, x: x.six.one}), 'ld-btn--glass'); else if (k.alt === 'loop') h += b('loop', t('lmLoop'), 'ld-btn--glass'); else if (k.alt === 'short') h += b('short', t('lmShort'), 'ld-btn--glass', t('lmShortS'));
    else if (k.alt === 'sure') h += b('sure', o.sure === 'sure' ? t('lmSure2') : t('lmSure', {x: k.need}), 'ld-btn--glass');
    return h;
  }
  D.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('[data-h="planIs"]'); if (c) { e.preventDefault(); e.stopPropagation(); return choose(c.getAttribute('data-k') === '1'); } var b = e.target.closest && e.target.closest('[data-h="plan"]'); if (b) { e.preventDefault(); e.stopPropagation(); open(); } }, true);
  W.StudioPlan = {took: took, get: get, known: known, pickHTML: pickHTML, load: load, open: open, tileHTML: tileHTML, aiHTML: aiHTML, lineHTML: lineHTML, cardHTML: cardHTML, key: function () { return JSON.stringify(X); }, word: t};
})();
