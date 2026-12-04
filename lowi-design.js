/* LOWiSPIKE design system helpers (4 Dec 2026). Pairs with lowi-design.css; docs in DESIGN_SYSTEM.md.
   Does nothing on load. Doors built in JS (water-door.js, sleep-door.js ...) call these so every door gets the same
   shell, header, back button and icons. STABLE API: add functions, never rename or change the meaning of one. */
(function (w) {
  'use strict';
  var SVG = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  /* one icon style for every door: 24 px grid, 1.8 stroke, round caps, currentColor (same as the Home orbit icons) */
  var ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    more: '<circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    undo: '<path d="M9 5L4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"/>',
    water: '<path d="M12 3.5c3.2 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.3-6 5.5-10z"/>',
    gap: '<path d="M12 9v4.5l3 2M9.5 2.5h5M12 21.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z"/>',
    sleep: '<path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z"/>',
    move: '<circle cx="14.6" cy="4.3" r="2" fill="currentColor" stroke="none"/><path d="M13 7.6 11 12.8M11 12.8l2.6 3-1 4.7M11 12.8l-2.4 3.6-3.2 1M13 7.6l3.2 2 2.4-1.4M13 7.6l-3 1-1.6 2.6"/>',
    kitchen: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16.5 3c-1.9 0-3 2.2-3 5.5 0 2 1 3 3 3V21"/>',
    chat: '<path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12z"/>',
    studio: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"/>'
  };
  function icon(name, cls) {
    var p = ICONS[name]; if (!p) return '';
    return '<svg ' + SVG + (cls ? ' class="' + cls + '"' : '') + '>' + p + '</svg>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* shell({door, title, back, backLabel, action, id}) -> {root, head, main, col}. back: function, or false for no back button;
     action: {icon, label, onClick}. The caller appends root (usually to document.body) and fills col. */
  function shell(o) {
    o = o || {};
    var root = document.createElement('div');
    root.className = 'ld-shell'; root.setAttribute('data-ld-door', o.door || 'world');
    if (o.id) root.id = o.id;
    var head = document.createElement('header'); head.className = 'ld-head';
    var left = o.back === false ? '<span class="ld-spacer"></span>' :
      '<button type="button" class="ld-icon-btn ld-back" aria-label="' + esc(o.backLabel || 'Back') + '">' + icon('back') + '</button>';
    var right = o.action ? '<button type="button" class="ld-icon-btn ld-act" aria-label="' + esc(o.action.label || '') + '">' + icon(o.action.icon || 'more') + '</button>' :
      '<span class="ld-spacer"></span>';
    head.innerHTML = left + '<h1 class="ld-head-title">' + esc(o.title || '') + '</h1>' + right;
    var main = document.createElement('main'); main.className = 'ld-main';
    var col = document.createElement('div'); col.className = 'ld-col'; main.appendChild(col);
    root.appendChild(head); root.appendChild(main);
    var b = head.querySelector('.ld-back'); if (b && typeof o.back === 'function') b.addEventListener('click', o.back);
    var a = head.querySelector('.ld-act'); if (a && o.action && typeof o.action.onClick === 'function') a.addEventListener('click', o.action.onClick);
    return { root: root, head: head, main: main, col: col };
  }
  w.LowiDesign = { version: 1, doors: ['world', 'studio', 'kitchen', 'move', 'chat', 'gap', 'sleep', 'water'], icons: ICONS, icon: icon, shell: shell, esc: esc };
})(window);
