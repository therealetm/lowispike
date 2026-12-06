/* LOWiSPIKE world · the app registry's helpers: the bridge to your working apps, and the landing page for any app
   that is not rebuilt yet. Rebuilt apps live in native-a.js and native-b.js and register themselves in L.mods.
   Strangler plan: a bridged app keeps working exactly as today, inside the world's frame, until its native version replaces it. */
(function () {
'use strict';
const L = window.L, $ = L.$;
L.mods = {};

/* a round glass feature bubble that opens the working app (inside the world on our sites, in a new tab elsewhere) */
L.featBtn = (a, label, icon, h) => {
  const inner = '<span class="gb" style="--h:' + (h || a.h) + '">' + L.ic(icon) + '</span><b>' + L.esc(label) + '</b>';
  return L.canFrame ? '<button class="fb" data-live="' + a.id + '" aria-label="' + L.esc(label + ', in ' + a.name) + '">' + inner + '</button>'
    : '<a class="fb" href="' + L.webUrl(a.id) + '" target="_blank" rel="noopener" aria-label="' + L.esc(label + ', in ' + a.name + ' (opens in a new tab)') + '">' + inner + '</a>';
};
L.fgrid = (items) => '<div class="fgrid" style="--c:' + (items.length <= 4 ? Math.max(1, items.length) : 3) + '">' + items.join('') + '</div>';
L.bindLive = root => L.$$('[data-live]', root).forEach(b => b.onclick = () => L.go('live-' + b.dataset.live));
L.openPill = (a, text) => L.canFrame ? '<button class="pill go" data-live="' + a.id + '">' + L.ic('play') + L.esc(text || 'Open ' + (a.short || a.name)) + '</button>'
  : '<a class="pill go" href="' + L.webUrl(a.id) + '" target="_blank" rel="noopener">' + L.ic('out') + L.esc(text || 'Open ' + (a.short || a.name)) + '</a>';

/* ---------- the landing page for an app that still runs in its old home ---------- */
L.landing = (body, a) => {
  const f = a.feat || [];
  body.innerHTML = '<div class="hero"><span class="gb xl float" style="--h:' + a.h + '">' + L.ic(a.ic) + '</span><h2>' + L.esc(a.name) + '</h2><p class="sub">' + L.esc(a.tag) + '</p></div>' +
    (f.length > 1 ? '<div class="q">What is inside</div><div class="card">' + L.fgrid(f.map(x => L.featBtn(a, x[0], x[1]))) + '</div>' : '') +
    '<div class="row">' + L.openPill(a) + '</div>' +
    (L.canFrame ? '' : '<p class="fine" style="text-align:center">This preview opens your live app in a new tab. On lowispike.com it opens right here, inside the world.</p>');
  L.bindLive(body);
};

/* ---------- the frame around a working app ---------- */
L.openLive = a => {
  $('#liveTtl').innerHTML = '<span>' + L.esc(a.name) + '</span><small>' + L.esc(a.place || a.tag) + '</small>';
  $('#liveBack').onclick = L.back;
  const out = $('#liveOut'); out.href = L.webUrl(a.id);
  const hold = $('#liveHold');
  if (hold.dataset.id === a.id && hold.querySelector('iframe')) return;
  hold.dataset.id = a.id;
  hold.innerHTML = '<div class="spin" role="status" aria-label="Opening"></div><iframe title="' + L.esc(a.name) + '" src="' + L.liveUrl(a.id) + '" allow="camera; microphone; geolocation; clipboard-write; fullscreen" loading="eager"></iframe>';
  const fr = hold.querySelector('iframe'), sp = hold.querySelector('.spin');
  fr.addEventListener('load', () => { if (sp) sp.remove(); });
  setTimeout(() => { if (sp && sp.parentNode) sp.remove(); }, 9000);
};
L.closeLive = () => { const hold = $('#liveHold'); if (hold && hold.dataset.id) { hold.dataset.id = ''; hold.innerHTML = ''; } };
})();
