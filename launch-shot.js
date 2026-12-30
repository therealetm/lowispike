/* LOWiSPIKE launch-shot.js (30 Dec 2026). The owner: "when opening the app, it takes too long for the app to open, and then it flashes,
   it opens, but then it flashes black, and then it flashes ... remove that weird animation transition from the app completely ... You
   know, you click and it's opened, you close and open."
   The app opens on the chat. Until today the first two or three seconds were a dark cover with falling stars while the app got ready
   behind it. Now the chat as it was last seen is on screen from the very first frame, and the living chat takes its place when it is
   ready, on the same spots, so there is nothing to see of the change.
   HOW: whenever the chat lies there the way the app opens (its first page, at the newest message, nothing open, nothing written), this
   file writes down what is on screen as plain boxes: every visible box with its place, size, colours, edges and corners, every line of
   text, every icon and picture address. index.html (#lwShellJs) draws those boxes inside #lwLaunch before anything else of the app is
   read. It is not a copy of the page's own markup: no names, no classes, no buttons, so nothing in the app can find it or act on it.
   Kept only on this phone (localStorage lowi.launch.shot), only for the person signed in (their id is on it) and only for this size of
   screen; signed out, another person or another size: it is not shown, and goes. What it holds is the public chat, never health data. */
(function () {
    'use strict';
    const W = window, D = document, H = D.documentElement, KEY = 'lowi.launch.shot', MAX = 260000;
    if (W.LowiShot) return;
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const n1 = v => { const x = Math.round(v * 100) / 100; return Object.is(x, -0) ? 0 : x; };
    const clear = c => !c || c === 'transparent' || /^rgba\([^)]*,\s*0\)$/.test(c);
    const SKIP = /^(SCRIPT|STYLE|TEMPLATE|LINK|META|NOSCRIPT|IFRAME|VIDEO|AUDIO|CANVAS|OBJECT|EMBED)$/;
    /* the little companions swim about: they are never where they were, so they come with the living chat */
    const LEAVE = '#lwLaunch,.cc-pet,.cg-galaxy,[data-shot="no"]';

    function boxCss(cs, W0, H0) {
        let s = '';
        const p = (k, v, d) => { if (v && v !== d) s += k + ':' + v + ';'; };
        const clip = cs.webkitBackgroundClip || cs.backgroundClip;
        if (!/text/.test(clip || '')) {
            if (!clear(cs.backgroundColor)) p('background-color', cs.backgroundColor);
            if (cs.backgroundImage !== 'none') { p('background-image', cs.backgroundImage); p('background-size', cs.backgroundSize, 'auto'); p('background-position', cs.backgroundPosition, '0% 0%'); p('background-repeat', cs.backgroundRepeat, 'repeat'); p('background-origin', cs.backgroundOrigin, 'padding-box'); }
            p('background-clip', clip, 'border-box');
        }
        for (const e of ['Top', 'Right', 'Bottom', 'Left']) { const w = parseFloat(cs['border' + e + 'Width']); if (w > 0 && cs['border' + e + 'Style'] !== 'none') s += 'border-' + e.toLowerCase() + ':' + w + 'px ' + cs['border' + e + 'Style'] + ' ' + cs['border' + e + 'Color'] + ';'; }
        const r = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
        if (r.some(x => x !== '0px')) s += 'border-radius:' + (r.every(x => /^[\d.]+px$|^[\d.]+%$/.test(x)) ? r.join(' ') : r.map(x => x.split(' ')[0]).join(' ') + ' / ' + r.map(x => x.split(' ')[1] || x.split(' ')[0]).join(' ')) + ';';
        p('box-shadow', cs.boxShadow, 'none');
        const mi = cs.webkitMaskImage || cs.maskImage;
        if (mi && mi !== 'none') { p('-webkit-mask-image', mi); p('mask-image', mi); const ms = cs.webkitMaskSize || cs.maskSize, mp = cs.webkitMaskPosition || cs.maskPosition, mr = cs.webkitMaskRepeat || cs.maskRepeat, mc = cs.webkitMaskClip || cs.maskClip, mx = cs.webkitMaskComposite || '', mo = cs.maskComposite || '', mg = cs.webkitMaskOrigin || cs.maskOrigin;
            for (const f of ['-webkit-mask-', 'mask-']) { p(f + 'size', ms); p(f + 'position', mp); p(f + 'repeat', mr); p(f + 'clip', mc); p(f + 'origin', mg); }
            p('-webkit-mask-composite', mx); p('mask-composite', mo); }
        if (+cs.opacity < 1) p('opacity', cs.opacity);
        p('filter', cs.filter, 'none'); p('mix-blend-mode', cs.mixBlendMode, 'normal'); p('clip-path', cs.clipPath, 'none');
        return s;
    }
    function fontCss(cs, base) {
        let s = 'font:' + (cs.fontStyle !== 'normal' ? cs.fontStyle + ' ' : '') + cs.fontWeight + ' ' + cs.fontSize + '/LH ' + (cs.fontFamily === base ? 'inherit' : cs.fontFamily).replace(/"/g, "'") + ';';
        if (/ inherit;$/.test(s)) s = 'font-weight:' + cs.fontWeight + ';font-size:' + cs.fontSize + ';line-height:LH;' + (cs.fontStyle !== 'normal' ? 'font-style:' + cs.fontStyle + ';' : '');
        if (cs.letterSpacing !== 'normal' && cs.letterSpacing !== '0px') s += 'letter-spacing:' + cs.letterSpacing + ';';
        if (cs.textShadow !== 'none') s += 'text-shadow:' + cs.textShadow + ';';
        if (cs.textTransform !== 'none') s += 'text-transform:' + cs.textTransform + ';';
        if (/underline|line-through/.test(cs.textDecorationLine || '')) s += 'text-decoration:' + cs.textDecorationLine + ';';
        if (cs.fontFeatureSettings && cs.fontFeatureSettings !== 'normal') s += 'font-feature-settings:' + cs.fontFeatureSettings.replace(/"/g, "'") + ';';
        if (cs.fontVariantNumeric && cs.fontVariantNumeric !== 'normal') s += 'font-variant-numeric:' + cs.fontVariantNumeric + ';';
        const fill = cs.webkitTextFillColor, clip = cs.webkitBackgroundClip || cs.backgroundClip;
        if (/text/.test(clip || '') && cs.backgroundImage !== 'none') s += 'background:' + cs.backgroundImage + ';-webkit-background-clip:text;background-clip:text;color:transparent;';
        else s += 'color:' + (fill && !clear(fill) ? fill : cs.color) + ';';
        return s;
    }
    /* an icon with the colours and strokes the app's style sheets give it, written onto the copy; only drawing, never a script or handler */
    const SVGP = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'fill-opacity', 'stroke-opacity', 'opacity', 'fill-rule', 'stop-color', 'stop-opacity', 'transform', 'transform-origin'];
    function svgHtml(sv) {
        const cl = sv.cloneNode(true), a = [sv, ...sv.querySelectorAll('*')], b = [cl, ...cl.querySelectorAll('*')];
        if (a.length > 60) return '';
        for (let i = 0; i < a.length; i++) {
            if (!b[i]) break; if (/^(script|foreignobject|style|animate|animatetransform|animatemotion|set)$/i.test(b[i].tagName)) { b[i].remove(); continue; }
            const cs = getComputedStyle(a[i]); let st = '';
            for (const k of SVGP) { const v = cs.getPropertyValue(k); if (v && v !== 'none' || (v && (k === 'fill' || k === 'stroke'))) { if (/^transform/.test(k) && (i === 0 || cs.transform === 'none')) continue; if (k === 'opacity' && v === '1') continue; st += k + ':' + v.replace(/"/g, "'") + ';'; } }
            for (const at of [...b[i].attributes]) if (/^on|^class$|^style$|^data-|^aria-|^role$|href$/i.test(at.name) && !(at.name === 'href' && /^#/.test(at.value))) b[i].removeAttribute(at.name);
            if (cs.display === 'none') st += 'display:none;';
            b[i].setAttribute('style', st);
        }
        cl.setAttribute('width', '100%'); cl.setAttribute('height', '100%'); cl.style.display = 'block'; cl.style.overflow = getComputedStyle(sv).overflow === 'hidden' ? 'hidden' : 'visible';
        return cl.outerHTML;
    }
    /* the visible lines of one text: [text, rect] */
    function lines(node) {
        const t = node.nodeValue; if (!t || !/\S/.test(t)) return [];
        const g = D.createRange(); g.selectNodeContents(node); const all = g.getClientRects(); if (!all.length) return [];
        const rs = [...all].filter(r => r.width > 0.3); if (!rs.length) return [];
        const tops = new Set(rs.map(r => Math.round(r.top))); if (tops.size === 1) return [[t.replace(/\s+/g, ' ').trim(), { left: Math.min(...rs.map(r => r.left)), top: rs[0].top, right: Math.max(...rs.map(r => r.right)), height: rs[0].height }]];
        const out = []; let cur = null;
        for (let i = 0; i < t.length && i < 1200;) {
            const c = t.codePointAt(i), k = c > 0xffff ? 2 : 1; g.setStart(node, i); g.setEnd(node, i + k); const r = g.getClientRects()[0]; const ch = t.slice(i, i + k); i += k;
            if (!r || !r.height) { if (cur) cur[0] += ch; continue; }
            if (!cur || Math.abs(r.top - cur[1].top) > r.height * .5) { cur = [ch, { left: r.left, top: r.top, right: r.right, height: r.height }]; out.push(cur); }
            else { cur[0] += ch; cur[1].right = Math.max(cur[1].right, r.right); cur[1].left = Math.min(cur[1].left, r.left); }
        }
        return out.map(([s, r]) => [s.replace(/\s+/g, ' ').trim(), r]).filter(x => x[0]);
    }
    function draw() {
        const VW = W.innerWidth, VH = W.innerHeight, bcs = getComputedStyle(D.body), base = bcs.fontFamily; let count = 0;
        const abs = (r, ox, oy) => 'left:' + n1(r.left - ox) + 'px;top:' + n1(r.top - oy) + 'px;';
        const text = (s, r, cs, ox, oy, extra) => { count++; return '<b style="' + esc(abs(r, ox, oy) + 'height:' + n1(r.height) + 'px;' + fontCss(cs, base).replace('LH', n1(r.height) + 'px') + (extra || '')) + '">' + esc(s) + '</b>'; };
        function pseudo(el, cs0, r0, ox, oy, w) {
            const cs = getComputedStyle(el, w); if (!cs || cs.content === 'none' || cs.content === 'normal' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .02) return '';
            const bw = parseFloat(cs.width) || 0, bh = parseFloat(cs.height) || 0; if (!bw || !bh) return '';
            if (cs.position !== 'absolute') {
                /* a sign in front of a word (the bar's icons, the camera): in the middle, above the word or beside it */
                if (w !== '::before' || cs.position === 'fixed' || !/grid|flex/.test(cs0.display)) return '';
                const css = boxCss(cs); if (!css) return ''; const col = /grid/.test(cs0.display) || /^column/.test(cs0.flexDirection), t = [...el.childNodes].find(c => (c.nodeType === 3 && /\S/.test(c.nodeValue)) || (c.nodeType === 1 && getComputedStyle(c).display !== 'none' && !/absolute|fixed/.test(getComputedStyle(c).position)));
                let q = null; if (t) { const g = D.createRange(); g.selectNode(t); if (t.nodeType === 3) g.selectNodeContents(t); q = g.getBoundingClientRect(); if (!q.top && !q.left) q = null; }
                const gap = parseFloat(col ? cs0.rowGap : cs0.columnGap) || 0, mx = r0.left + (r0.width - bw) / 2, my = r0.top + (r0.height - bh) / 2;
                /* in a grid its row says where it is: the browser gives the rows' real heights */
                const rows = /grid/.test(cs0.display) ? (cs0.gridTemplateRows || '').split(' ').map(parseFloat) : [];
                if (rows.length > 1 && rows.every(x => x >= 0)) { const pt = (parseFloat(cs0.borderTopWidth) || 0) + (parseFloat(cs0.paddingTop) || 0), room = r0.height - pt - (parseFloat(cs0.borderBottomWidth) || 0) - (parseFloat(cs0.paddingBottom) || 0), sum = rows.reduce((x, y) => x + y, 0) + gap * (rows.length - 1);
                    count++; return '<i style="' + esc(abs({ left: mx, top: r0.top + pt + (/center/.test(cs0.alignContent) ? (room - sum) / 2 : 0) + (rows[0] - bh) / 2 }, ox, oy) + 'width:' + n1(bw) + 'px;height:' + n1(bh) + 'px;' + css) + '"></i>'; }
                count++; return '<i style="' + esc(abs({ left: q && !col ? q.left - gap - (parseFloat(cs.marginRight) || 0) - bw : mx, top: q && col ? q.top - gap - (parseFloat(cs.marginBottom) || 0) - bh : my }, ox, oy) + 'width:' + n1(bw) + 'px;height:' + n1(bh) + 'px;' + css) + '"></i>';
            }
            if (cs0.position === 'static') return '';
            const border = cs.boxSizing === 'border-box' ? 0 : 1, ex = border * ((parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)), ey = border * ((parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0) + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0));
            const x = r0.left + (parseFloat(cs0.borderLeftWidth) || 0) + (parseFloat(cs.left) || 0) + (parseFloat(cs.marginLeft) || 0), y = r0.top + (parseFloat(cs0.borderTopWidth) || 0) + (parseFloat(cs.top) || 0) + (parseFloat(cs.marginTop) || 0);
            const css = boxCss(cs); if (!css) return ''; count++;
            const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' ');
            return '<i style="' + esc(abs({ left: x, top: y }, ox, oy) + 'width:' + n1(bw + ex) + 'px;height:' + n1(bh + ey) + 'px;' + (pad !== '0px 0px 0px 0px' ? 'padding:' + pad + ';' : '') + css + (cs.zIndex !== 'auto' ? 'z-index:' + cs.zIndex + ';' : '') + (cs.transform !== 'none' ? 'transform:' + cs.transform + ';transform-origin:' + cs.transformOrigin + ';' : '')) + '"></i>';
        }
        function walk(el, ox, oy, clip) {
            if (count > 1500 || SKIP.test(el.tagName) || el.matches(LEAVE)) return '';
            const cs = getComputedStyle(el); if (cs.display === 'none' || +cs.opacity < .02) return '';
            const r = el.getBoundingClientRect(), cut = cs.overflowX !== 'visible' || cs.overflowY !== 'visible', fixed = cs.position === 'fixed';
            if (fixed) clip = { l: 0, t: 0, r: VW, b: VH };
            const pad = 40, gone = r.right < clip.l - pad || r.left > clip.r + pad || r.bottom < clip.t - pad || r.top > clip.b + pad;
            if (gone && (cut || el.children.length === 0 || r.width * r.height > 0)) return '';
            const hid = cs.visibility === 'hidden';
            if (el.tagName === 'svg' || el.tagName === 'SVG') { if (hid || r.width < 1 || r.height < 1 || r.width > VW * .6 && r.height > VH * .6) return ''; const h = svgHtml(el); if (!h) return ''; count++; return '<i style="' + esc(abs(r, ox, oy) + 'width:' + n1(r.width) + 'px;height:' + n1(r.height) + 'px;color:' + cs.color + ';' + (+cs.opacity < 1 ? 'opacity:' + cs.opacity + ';' : '') + (cs.filter !== 'none' ? 'filter:' + cs.filter + ';' : '')) + '">' + h + '</i>'; }
            if (cs.display === 'contents') { let q = ''; for (const c of el.childNodes) if (c.nodeType === 1) q += walk(c, ox, oy, clip); return q; }
            const css = hid ? '' : boxCss(cs), z = cs.zIndex !== 'auto' ? 'z-index:' + cs.zIndex + ';' : '';
            const layer = cs.isolation === 'isolate' || cs.transform !== 'none' || (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none' || /transform|opacity|filter|z-index/.test(cs.willChange || '') || /paint|layout|strict|content/.test(cs.contain || '') || (cs.containerType && cs.containerType !== 'normal') || cs.position === 'sticky' || fixed;
            const own = !!css || cut || !!z || layer;
            let x = ox, y = oy, c2 = clip;
            if (own) { x = r.left + (parseFloat(cs.borderLeftWidth) || 0); y = r.top + (parseFloat(cs.borderTopWidth) || 0); }
            if (cut) c2 = { l: Math.max(clip.l, r.left), t: Math.max(clip.t, r.top), r: Math.min(clip.r, r.right), b: Math.min(clip.b, r.bottom) };
            let inner = '';
            if (el.tagName === 'IMG') {
                const src = el.currentSrc || el.src || ''; if (hid || !src || !el.complete || !el.naturalWidth || (/^data:/.test(src) && src.length > 40000) || /^blob:/.test(src)) return own && css ? '<i style="' + esc(abs(r, ox, oy) + 'width:' + n1(r.width) + 'px;height:' + n1(r.height) + 'px;' + css + z) + '"></i>' : '';
                count++; return '<img alt="" src="' + esc(src) + '" style="' + esc(abs(r, ox, oy) + 'width:' + n1(r.width) + 'px;height:' + n1(r.height) + 'px;object-fit:' + cs.objectFit + ';object-position:' + cs.objectPosition + ';' + css + z) + '">';
            }
            if (!hid) inner += pseudo(el, cs, r, x, y, '::before');
            if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) {
                const s = el.value || el.placeholder || '';
                if (s && !hid) { const pc = el.value ? cs : getComputedStyle(el, '::placeholder'), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, one = el.tagName === 'INPUT', bt = parseFloat(cs.borderTopWidth) || 0, pt = parseFloat(cs.paddingTop) || 0;
                    const top = one ? r.top + (r.height - lh) / 2 : r.top + bt + pt, left = r.left + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0);
                    inner += text(s.split('\n')[0], { left, top, height: lh }, cs, x, y, 'color:' + (pc && pc.color || cs.color) + ';' + (pc && +pc.opacity < 1 ? 'opacity:' + pc.opacity + ';' : '')); }
            } else for (const c of el.childNodes) {
                if (c.nodeType === 1) inner += walk(c, x, y, c2);
                else if (c.nodeType === 3 && !hid) {
                    const dots = cut && cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1;
                    for (const [s, q] of lines(c)) { if (q.top > c2.b + 4 || q.top + q.height < c2.t - 4) continue;
                        inner += text(s, q, cs, x, y, dots ? 'width:' + n1(r.right - (parseFloat(cs.borderRightWidth) || 0) - (parseFloat(cs.paddingRight) || 0) - q.left) + 'px;overflow:hidden;text-overflow:ellipsis;' : ''); }
                }
            }
            if (!hid) inner += pseudo(el, cs, r, x, y, '::after');
            if (!own) return inner; if (!inner && !css) return '';
            count++;
            return '<i style="' + esc(abs(r, fixed ? 0 : ox, fixed ? 0 : oy) + 'width:' + n1(r.width) + 'px;height:' + n1(r.height) + 'px;' + css + (cut ? 'overflow:hidden;' : '') + (layer && !z ? 'isolation:isolate;' : '') + z) + '">' + inner + '</i>';
        }
        let out = ''; const full = { l: 0, t: 0, r: VW, b: VH };
        for (const el of D.body.children) out += walk(el, 0, 0, full);
        const hcs = getComputedStyle(H), bg = [hcs, bcs].map(c => boxCss({ backgroundColor: c.backgroundColor, backgroundImage: c.backgroundImage, backgroundSize: c.backgroundSize, backgroundPosition: c.backgroundPosition, backgroundRepeat: c.backgroundRepeat, backgroundOrigin: c.backgroundOrigin, backgroundClip: 'border-box', borderTopLeftRadius: '0px', borderTopRightRadius: '0px', borderBottomRightRadius: '0px', borderBottomLeftRadius: '0px', boxShadow: 'none', opacity: '1', filter: 'none', mixBlendMode: 'normal', clipPath: 'none' })).filter(Boolean).pop() || '';
        return { html: '<div style="' + esc('position:absolute;left:0;top:0;width:' + VW + 'px;height:' + VH + 'px;overflow:hidden;font-family:' + base.replace(/"/g, "'") + ';' + bg) + '">' + out + '</div>', n: count };
    }

    const uid = () => { try { const a = JSON.parse(localStorage.getItem('lowi.auth') || 'null'); return (a && a.user && a.user.id) || ''; } catch (e) { return ''; } };
    /* the chat lies there exactly as the app opens it */
    function asOpens() {
        const c = H.classList;
        if (!c.contains('rd-com') || ['rd-studon', 'rd-wardon', 'rd-camon', 'rd-typing', 'rd-recing', 'gate-up', 'gate-boot', 'lsp-open', 'lowi-door', 'lw-boot', 'bw3-ride', 'lr-on'].some(k => c.contains(k))) return false;
        if (D.getElementById('lwLaunch') || !(W.LowiBoot && W.LowiBoot.done && W.LowiBoot.done())) return false;
        const seg = D.querySelector('.rm-tab[data-rm="chat"]'), list = D.getElementById('cmList'), inp = D.getElementById('cmInput');
        if (!list || !list.querySelector('.cm-msg') || !list.clientHeight || (seg && seg.getAttribute('aria-selected') !== 'true')) return false;
        if (list.scrollHeight - list.scrollTop - list.clientHeight > 4) return false;
        if (inp && (inp.value || D.activeElement === inp)) return false;
        if (list.querySelector('.is-pending')) return false;
        /* the middle of the screen, the top row and the bar are the chat's own, nothing lies over them */
        const at = (x, y) => D.elementFromPoint(x, y), mid = at(W.innerWidth / 2, W.innerHeight * .5), dock = D.getElementById('rdDock');
        if (!mid || !mid.closest('#tab-foryou')) return false;
        if (dock) { const d = dock.querySelector('.rd-tabs'), q = d && d.getBoundingClientRect(); if (q && q.height && !(e => e && dock.contains(e))(at(q.left + q.width / 2, q.top + q.height / 2))) return false; }
        return true;
    }
    let lastSig = '';
    function save(force) {
        try {
            if (!asOpens()) return '';
            const list = D.getElementById('cmList'), ms = list.querySelectorAll('.cm-msg'), last = ms[ms.length - 1], sig = [W.innerWidth, W.innerHeight, ms.length, last && last.id, list.scrollHeight, H.lang, H.getAttribute('data-ui') || ''].join('|');
            if (!force && sig === lastSig) return 'same';
            const o = draw(); if (o.n < 12 || o.html.length > MAX) return '';
            localStorage.setItem(KEY, JSON.stringify({ v: 1, t: Date.now(), u: uid(), w: W.innerWidth, h: W.innerHeight, l: (H.lang || '').slice(0, 2), html: o.html })); lastSig = sig; return 'saved';
        } catch (e) { return ''; }
    }
    /* in a quiet moment while the chat is up, and when the app is left */
    let t = 0; const later = ms => { clearTimeout(t); t = setTimeout(() => { if (D.hidden) return; (W.requestIdleCallback || (f => setTimeout(f, 1)))(() => save()); }, ms); };
    const start = () => { later(2500); setInterval(() => { if (!D.hidden) later(0); }, 20000); };
    if (W.LowiBoot && W.LowiBoot.done && !W.LowiBoot.done()) W.addEventListener('lowi:boot-ready', start, { once: true }); else start();
    D.addEventListener('visibilitychange', () => { if (D.visibilityState === 'hidden') save(); });
    W.addEventListener('pagehide', () => save());
    W.LowiShot = { key: KEY, draw, save, asOpens, clear: () => { try { localStorage.removeItem(KEY); } catch (e) { } lastSig = ''; } };
})();
