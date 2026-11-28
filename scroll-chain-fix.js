/* LOWiSPIKE scroll chain fix (28 Nov 2026, Emmanuel, on his dad's Samsung: "the app looks completely unusable on his phone. There are some
   settings that can't even be reached because it's unscrollable").
   Android Chrome: a box with overflow auto (or the global overflow-x: hidden !important, which makes it one) and overscroll-behavior:
   contain takes the swipe even when it has nothing to scroll, and the sheet around it (the real scroller) never moves. Settings was such a
   box (.cme-body inside .r2-sh): a finger could not scroll it at all; iPhone Safari passes the swipe on, so it only broke on Android.
   On every touch, the boxes under the finger that cannot scroll themselves get overscroll-behavior-y: auto, so the swipe goes on to the
   one that can. A box that really scrolls keeps its own setting. Passive, no layout writes beyond that one inline style. */
(function (W, D) {
    'use strict';
    if (!W || !D || W.LowiScrollChain) return;
    function free(t) {
        for (let e = t && t.nodeType === 1 ? t : t && t.parentElement; e && e !== D.body && e !== D.documentElement; e = e.parentElement) {
            let cs; try { cs = W.getComputedStyle(e); } catch (x) { return; }
            const ob = cs.overscrollBehaviorY;
            if ((ob === 'contain' || ob === 'none') && /(auto|scroll|hidden)/.test(cs.overflowY) && e.scrollHeight <= e.clientHeight + 1) {
                e.style.overscrollBehaviorY = 'auto'; e.setAttribute('data-sc-free', '');
            }
        }
    }
    D.addEventListener('touchstart', e => { try { free(e.target); } catch (x) { } }, { capture: true, passive: true });
    W.LowiScrollChain = { free };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
