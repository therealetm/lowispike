/* back-stack.js (9 Dec 2026, Emmanuel: "When I click into the kitchen or any bubble, the back button ... is always sending me directly
   into the home page ... sometimes I just want to go back once ... check every back button so they work sensibly").
   The rule: Back (the round Back top left, the phone's Back, the edge swipe, Escape, and Done / finish buttons) goes exactly ONE step
   back, to the screen you came from. Home only when Home is the screen before. No galaxy or world flight on the way back.
   This is the one shared list of screens opened over another one. A screen that has no Back of its own inside it (a door opened from a
   Home bubble: Kitchen, Water, Sleep, Fasting, Workout Lab, the camera) pushes itself here with the function that closes it and brings
   back what was under it. Screens with their own Back keep it: the round Back presses that first (bottom-close.js) and only asks this
   list when the screen on top has none; the phone's Back the same (back-swipe.js) before its old fallback (Home).
   API (also for the Community side, see COORD-back.md):
     push(id, close, {label})  a screen opened; close() must bring the one before back. The same id again moves it to the top.
     drop(id)                  the screen closed on its own: forget it, close() is not called.
     back()                    close the top screen, one step. true when something closed.
     top(), size(), has(id), ids() */
(function (W) {
    'use strict';
    if (!W || W.LowiBackStack) return;
    const list = [];
    const at = id => list.findIndex(e => e.id === id);
    function push(id, close, o) {
        if (!id || typeof close !== 'function') return null;
        const i = at(id); if (i >= 0) list.splice(i, 1);
        const e = { id: String(id), close, label: (o && o.label) || '', at: Date.now() };
        list.push(e); if (list.length > 24) list.shift();
        return e.id;
    }
    function drop(id) { const i = at(id); if (i < 0) return false; list.splice(i, 1); return true; }
    let busy = false;
    function back() {
        if (busy) return false;
        const e = list.pop(); if (!e) return false;
        busy = true;
        try { e.close(); } catch (x) { try { console.error(x); } catch (y) { } } finally { busy = false; }
        return true;
    }
    /* Escape (a keyboard) on a screen in this list that has no Escape of its own (Water, Sleep, Fasting opened from a Home bubble did
       nothing): once every other handler had its turn and nothing closed, it is the same one step as the round Back */
    const D = W.document;
    const snap = () => { try { const B = W.LowiBackSwipe; return (B && B.sig ? B.sig() : '') + '#' + list.length; } catch (e) { return String(list.length); } };
    if (D && D.addEventListener) {
        let k0 = null;
        D.addEventListener('keydown', e => { if (e && (e.key === 'Escape' || e.key === 'Esc')) k0 = { e, s: snap() }; }, true);
        W.addEventListener('keydown', e => {
            if (!e || !(e.key === 'Escape' || e.key === 'Esc')) return;
            const k = k0; k0 = null;
            if (!k || k.e !== e || !e.isTrusted || !list.length || e.defaultPrevented) return;   /* back-swipe's own Escape is not a key */
            const t = e.target; if (t && t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
            setTimeout(() => { if (list.length && snap() === k.s) back(); }, 120);
        });
    }
    W.LowiBackStack = {
        push, drop, back,
        top: () => { const e = list[list.length - 1]; return e ? { id: e.id, label: e.label } : null; },
        size: () => list.length,
        has: id => at(id) >= 0,
        ids: () => list.map(e => e.id)
    };
})(typeof window !== 'undefined' ? window : null);
