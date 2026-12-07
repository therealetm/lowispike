/* LOWiSPIKE · a light tap you feel (8 Nov 2026).
   Emmanuel: "füge mal so Vibrationen hinzu, wenn möglich ... Like the phone vibrating ... in the appropriate spot."
   Where it is felt: switching a tab or section (Circle bar, Community tabs), the main action of a screen (Posten, Ich bin dabei, a
   tick in the Challenge), switches, and Speichern / Teilen on a post. Android and most browsers: navigator.vibrate (a 10 ms tick).
   iPhone (Safari has no vibrate): iOS 18 gives the system tick when a switch-style checkbox is toggled, so a hidden one is toggled
   through its label. Older iPhones simply feel nothing. Off with localStorage lowi.haptics = '0'. */
(function (W, D) {
  'use strict';
  if (!W || !D || W.LowiHaptic) return;
  const SEL = '#cspBar [data-csp],[role="tab"],.rm-tab,.csp-tab,[data-r3f="post"],#trPost,.cwk-go,.cwk-tick,.toggle,.fy-act,.tr-pick,.shs-copy,.shs-wa,.stp-chip,[data-act="close-sheet"]';
  let last = 0, lbl = null;
  const off = () => { try { return W.localStorage.getItem('lowi.haptics') === '0'; } catch (e) { return false; } };
  function iosTick() {
    if (!lbl) {
      const id = 'lwHapticSw';
      lbl = D.createElement('label'); lbl.setAttribute('for', id); lbl.setAttribute('aria-hidden', 'true');
      lbl.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const inp = D.createElement('input'); inp.type = 'checkbox'; inp.id = id; inp.setAttribute('switch', ''); inp.tabIndex = -1;
      lbl.appendChild(inp); D.body.appendChild(lbl);
    }
    lbl.click();
  }
  function tap() {
    if (off()) return;
    const t = Date.now(); if (t - last < 60) return; last = t;
    try { if (navigator.vibrate && navigator.vibrate(10)) return; } catch (e) { }
    try { if (/iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) iosTick(); } catch (e) { }
  }
  /* 7 Dec 2026 (Emmanuel: "I also want vibrations in my app ... so the person is also feeling things as he's playing"):
     buzz(pattern) is felt on Android at any moment (a catch, a hit, a landing in the ride). An iPhone ticks only when the finger itself
     lands on a switch's label: since iOS 26.5 a click from script (iosTick above) is not felt any more. So attach(el) lays a clear label
     inside a surface or a button (the ride, Home's bubbles and their blooms): every real tap there is felt, and the tap still reaches the
     element, the label being inside it (the switch's own click is stopped, so nothing is pressed twice). */
  let lastB = 0;
  function buzz(p, force) {
    if (off()) return false;
    const t = Date.now(); if (!force && t - lastB < 45) return false; lastB = t;
    try { return !!(navigator.vibrate && navigator.vibrate(p)); } catch (e) { return false; }
  }
  const IOS = () => { try { return /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; } };
  function attach(el, o) {
    if (!el || !el.appendChild || !IOS()) return null;
    for (const c of el.children) if (c.hasAttribute && c.hasAttribute('data-lw-hx')) return c;
    const l = D.createElement('label'); l.setAttribute('data-lw-hx', ''); l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'position:absolute;inset:0;margin:0;padding:0;border-radius:inherit;z-index:' + ((o && o.z) || 1) + ';-webkit-tap-highlight-color:transparent;touch-action:' + ((o && o.touch) || 'manipulation');
    const i = D.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
    i.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;margin:0;visibility:hidden;pointer-events:none';
    i.addEventListener('click', e => { e.stopPropagation(); if (off()) e.preventDefault(); });
    l.appendChild(i);
    try { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; } catch (e) { }
    el.appendChild(l); return l;
  }
  /* Home's bubbles and the small bubbles that bloom from them are rebuilt often: they get their label when they appear */
  const WATCH = '#whHud .wh-cell, .hb2-bloom button.hb2-orb';
  let scanAsk = 0;
  function scan() { scanAsk = 0; try { D.querySelectorAll(WATCH).forEach(b => attach(b)); } catch (e) { } }
  if (IOS() && W.MutationObserver) {
    const go = () => { try { new MutationObserver(() => { if (!scanAsk) scanAsk = (W.requestAnimationFrame || setTimeout)(scan); }).observe(D.body, { childList: true, subtree: true }); scan(); } catch (e) { } };
    if (D.body) go(); else D.addEventListener('DOMContentLoaded', go, { once: true });
  }
  D.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest || !e.isTrusted) return;
    if (t.closest('#lwHapticSw') || (lbl && lbl.contains(t)) || t.closest('[data-lw-hx]')) return;   /* a label of attach() is felt by itself */
    if (t.closest(SEL)) tap();
  }, true);
  W.LowiHaptic = { tap, buzz, attach, SEL, WATCH };
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
