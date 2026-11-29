/* LOWiSPIKE: Home ring icons as real line drawings (29 Nov 2026).
   Emmanuel (his dad's Xiaomi): "The symbols are still black? Told you to make them all white like on iPhone ... On Android you can barely
   see it." The cart, drop, runner and timer were painted as a white box cut out by a mask (home-orbit-v2.css --o8-i-*). That phone's own
   dark mode darkens white backgrounds, so those four turned black, while the chat, moon and camera (inline SVG lines in currentColor)
   stayed white. Here the same drawings are put in as inline SVG lines (white, currentColor) and the masked box is switched off, so every
   ring icon is drawn the same way and stays white on every phone. Re-applied when a bubble repaints its contents. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiO8Icons) return;
    const SPOTS = [['#whHud [data-orbit="fuel"] .wh-cell-tx', 'fuel'], ['#whHud [data-orbit="water"] .wh-cell-tx', 'water'], ['#whHud [data-orbit="move"] .wh-cell-tx', 'move'], ['#spHome #spFast[data-orbit] .sp-fast-copy', 'gap']];
    const cache = {};
    function svgFor(k) {
        if (cache[k] != null) return cache[k];
        let v = ''; try { v = getComputedStyle(D.documentElement).getPropertyValue('--o8-i-' + k) || ''; } catch (e) { v = ''; }
        const i = v.indexOf('data:image/svg+xml,'); if (i < 0) return '';
        let raw = v.slice(i + 19); const end = raw.lastIndexOf('</svg>') >= 0 ? -1 : raw.search(/["']?\s*\)\s*$/); if (end >= 0) raw = raw.slice(0, end);
        let s = ''; try { s = decodeURIComponent(raw); } catch (e) { return ''; } s = s.slice(0, s.lastIndexOf('</svg>') + 6);
        s = s.replace(/stroke='black'/g, "stroke='currentColor'").replace(/stroke="black"/g, 'stroke="currentColor"').replace(/fill='black'/g, "fill='currentColor'")
            .replace('<svg ', '<svg class="o8-ico o8-ico-l" aria-hidden="true" focusable="false" ');
        return (cache[k] = /^<svg[\s\S]*<\/svg>\s*$/.test(s.trim()) ? s.trim() : '');
    }
    let busy = false;
    function apply() {
        if (busy) return; busy = true;
        try {
            for (const [q, k] of SPOTS) {
                const el = D.querySelector(q); if (!el) continue;
                if (el.querySelector(':scope > .o8-ico-l')) continue;
                const s = svgFor(k); if (!s) continue;
                el.insertAdjacentHTML('afterbegin', s); el.classList.add('o8-has-l');
            }
        } catch (e) { }
        busy = false;
    }
    const st = D.createElement('style'); st.id = 'o8IconsCss';
    st.textContent = 'html.o8.wh-home #whHud .o8-has-l::before,html.o8.wh-home #spHome .o8-has-l::before{content:none!important;display:none!important}' +
        'html.o8.wh-home .o8-has-l>.o8-ico-l{display:block;order:-2;flex:none;width:calc(var(--o8-d) * .30);height:calc(var(--o8-d) * .30);margin:0 auto 1px;color:#fff;filter:drop-shadow(0 1px 3px rgba(0,30,80,.6))}';
    (D.head || D.documentElement).appendChild(st);
    let raf = 0; const soon = () => { if (raf) return; raf = (W.requestAnimationFrame || setTimeout)(() => { raf = 0; apply(); }); };
    function watch() { const h = D.getElementById('whHud') || D.getElementById('tab-home'); if (!h) { setTimeout(watch, 800); return; } apply(); try { new MutationObserver(soon).observe(h, { childList: true, subtree: true }); } catch (e) { } const sp = D.getElementById('spHome'); if (sp && sp !== h) try { new MutationObserver(soon).observe(sp, { childList: true, subtree: true }); } catch (e) { } }
    if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', watch); else watch();
    W.LowiO8Icons = { apply, svgFor };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
