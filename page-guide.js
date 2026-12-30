/* page-guide.js, 24 Dec 2026: "My page" is a guide (DECISIONS.md "My page is a guide, and links come over from Linktree").
   Emmanuel, 24 Dec 2026: "The UI is confusing and overwhelming. I need you to simplify it. Ideally, so that a grandma can do this,
   or an 8-year-old, step by step ... we shouldn't do things that make the person have to think."
   It replaces the long form of the same morning (About you / Your links / Social / Discount codes / Contact / Impressum). There is
   no second way in: LowiPageKit.edit() opens this.
   - No saved page yet: the guide. ONE question per screen, at most one field (two where they belong together), ONE filled button,
     a worded Back and a quiet Skip, "Step 2 of 5". It saves once, on the last screen. Leaving keeps a draft on this phone
     (page-guide-core.js KEY) and coming back goes on where she was: nobody is asked "discard?".
   - A saved page: the simple home: rows with their value; each opens one small step and saves by itself. Remove has Undo.
   - "Bring my links over": the server reads her Linktree / Beacons page (supabase/functions/page-import); while that function is
     not there, or fails, the guide says so in words and goes on with "Add a link".
   Where a thing goes (button, round icon, contact, Impressum, "Ad") is decided in page-guide-core.js sort(), never asked.
   24 Dec 2026, evening: ONE profile editor (DECISIONS.md "one profile editor, a link is never shown twice"). Emmanuel, on three
   screenshots of his own profile: "This whole thing is still messy. Most people won't even scroll down. We need to unify
   everything. It's so confusing." The simple home of this file grew into the profile's single home, the LIST ("Your profile"):
   - "Edit profile" opens it. Short rows with their value in three quiet groups: What people see (photo and name, sentence, links,
     codes / e-mail / Impressum), About you (birthday, goals, personality type, health notes), Who sees what (who can see my page,
     weight in Community, Settings). Each row opens ONE small screen that saves itself. No Save on the list.
   - The long Edit profile form of index.html is gone; its sections are the small screens "me", "bday", "goals", "health", "mbti",
     "weight" here. What they read and write did not change: index.html LowiR2.profileEdit does it (same keys, same side effects).
   - A member whose page is still empty gets the list's ONLY filled button, "Add your links", which starts the guide.
   - The old home of this file only remains as "Change something" at the end of the guide (the draft), named "home" as before.
   25 Dec 2026: a link can open like a box (DECISIONS.md "a link can open like a box"). "Change this link" has one more row,
   "What is inside? (optional)". It opens the small screen "inside": the link's things (1 to 6), "Add something", up / down, a
   pencil and a bin that asks once, and "Bring them over from Linktree". A thing has its own sheet "thing": Name, Link, the SAME
   Picture row as a link (picBlock and its functions, keyed by picKey()), More: second line and Ad. That sheet's Save stores the
   thing; what was typed in "Change this link" waits (g.keep) and is there again after Back. Back is one step everywhere.
   No XP is paid here. Health notes are read from and written to this phone only (S.health), exactly as the old form did.
   25 Dec 2026, later: THE EDITOR IS THE BOX (DECISIONS.md "the editor is the box"). Emmanuel, on the finished page: "It's good
   one tiny bit. It's confusing to set up what will be in what box." The flat list "Your links" (arrows, "Move to the top"), the
   list "What is inside?" and "Change something" (the draft's home) are gone. In their place ONE screen, "Your page" (boxView;
   view 'links' on a saved page, 'done' as the guide's last step): the person's own box, drawn by the page's own drawing at
   the page's own sizes (page-guide-core.js editBento / editHTML / editBoxHTML over page-kit-core.js), in an edit state:
   - a tap on a box changes THAT box (its sheet); a box with things inside, a network and "+N more" open downwards as on the
     page, with a dashed "Add inside" / "Add a channel" at the end; dashed boxes are the free places and say what belongs there;
   - "Move" (always in view): tap a box, tap where it should go, the two swap; boxes that keep their place fade and say so;
   - a link's sheet: "Move it", "Add something inside", "Put it inside another box"; a thing's sheet: "Move it", "Take it out
     of <name>", Remove (asks once). What was typed is stored first, so nothing typed is lost;
   - Back and Escape go ONE step: out of Move, then the open box closes, then the screen before.
   API: LowiPageGuide.open({view}) · refresh() · _g() (the state, for the walk scripts).
   view: none = the list · 'me' | 'bday' | 'goals' | 'health' | 'mbti' | 'weight' | 'pub' = that small screen alone ·
   'page' = my page's things (the list, or the guide while the page is empty) · 'links' = Your page, the box (or the guide). */
(function (root) {
    'use strict';
    const W = root, D = W.document, K = W.LowiPageKitCore, C = W.LowiPageGuideCore;
    if (!D || !K || !C || W.LowiPageGuide) return;
    const esc = K.esc, IC = K.IC, clone = C.clone;
    const PK = () => W.LowiPageKit || {}, io = () => PK().io || {};
    const lang = () => (io().lang ? io().lang() : 'en');
    const tr = (k, v) => C.t(k, lang(), v), tc = (k, v) => K.t(k, lang(), v);
    /* 25 Dec 2026: a short message is shown ON this screen (.pk-msg). The app's own toast lies under a page like this one and
       was never seen here ("Not saved. Try again in a moment." included); it is still used once this screen is leaving. */
    const toast = m => { try { if (g && g.ov && g.ov.isConnected && !g.leaving) return msgBar(m); } catch (e) { } try { io().toast(m); } catch (e) { } };
    /* 25 Dec 2026 (owner: "Always fix the things you might trip over. Always."): a message and the Undo bar used to float
       OVER the last row above the button. Now the foot grows by their height (--pk-bars, page-kit.css) and they sit on it:
       nothing of the page is covered, and the rows above scroll up as they always could. */
    function bars() {
        try {
            const ov = g.ov, f = ov.querySelector('.pk-gfoot'), has = !!(f && f.offsetHeight), base = has ? f.offsetHeight - (ov.__bars || 0) : 76;
            let y = base - 6, sum = 0;
            for (const b of [ov.querySelector(':scope > .pk-undo'), ov.querySelector(':scope > .pk-msg.on')]) { if (!b) continue; b.style.bottom = y + 'px'; const h = b.offsetHeight + 8; y += h; sum += h; }
            ov.__bars = has && sum ? sum + 6 : 0; ov.style.setProperty('--pk-bars', ov.__bars + 'px');
        } catch (e) { }
    }
    function msgBar(m) {
        let bar = g.ov.querySelector(':scope > .pk-msg');
        if (!bar) { bar = D.createElement('div'); bar.className = 'pk-msg'; bar.setAttribute('role', 'status'); bar.setAttribute('data-noi18n', ''); g.ov.appendChild(bar); }
        const N = W.LowiNotice, x = N ? N.inner(m) : null;   /* 30 Dec 2026: the app's one notice (notice.js), standing in this screen's own bar */
        if (x) { bar.className = 'pk-msg lwn-in is-' + x.kind; bar.innerHTML = x.html; } else bar.textContent = m;
        bar.classList.add('on'); bars(); clearTimeout(bar.__t);
        let ms = 4500; try { if (N) ms = N.stay(m, x.kind === 'err' ? 'info' : x.kind, x.kind === 'err' ? 9000 : 0); } catch (e) { ms = 4500; }
        bar.__t = setTimeout(() => { bar.classList.remove('on'); bars(); }, ms);
    }
    const rpc = (n, a) => io().rpc(n, a), meId = () => (io().meId ? io().meId() : '');
    const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    const IMP = () => W.LowiPageImportCore || null;
    /* the profile's own things: index.html reads and writes them (LowiR2.profileEdit), the page's switch is profile-page.js' */
    const PE = () => (W.LowiR2 && W.LowiR2.profileEdit) || null, PP = () => W.LowiProfilePage || null, OE = () => W.LowiOwnEntries || null;
    /* a word of the app's own English lists (goal chips, star signs, type names) in the person's language */
    const loc = x => { try { return W.LowiLang && W.LowiLang.t ? W.LowiLang.t(x) : x; } catch (e) { return x; } };
    const ln = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
    /* the screens that need no page and no account: they open at once */
    const LOCAL = { list: 1, me: 1, bday: 1, goals: 1, health: 1, mbti: 1, weight: 1, pub: 1 };
    const ICX = {
        person: ln('<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.8-3.8 3.8-5.8 7.5-5.8s6.7 2 7.5 5.8"/>'),
        cake: ln('<path d="M4 20.5h16M5.5 20.5v-7h13v7M5.5 16.5c2.2 1.5 4.3 1.5 6.5 0s4.3-1.5 6.5 0M12 13.5v-4"/><path d="M12 6.8c1-.9 1-2 0-3.3-1 1.3-1 2.4 0 3.3z"/>'),
        target: ln('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>'),
        type: ln('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
        heart: ln('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>'),
        scale: ln('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M8 9.5a5.5 5.5 0 0 1 8 0M12 12l1.8-2.6"/>'),
        gear: ln('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"/>'),
        x: ln('<path d="M7 7l10 10M17 7L7 17"/>'),
        camera: ln('<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>'),
        plate: ln('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/>'),
        nopic: ln('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M5.5 18.5l13-13"/>'),
        box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/></svg>',
        boxOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" stroke="none"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#04222a"/></svg>',
        tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.3"/></svg>',
        doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3.5h8l4 4v13H6z"/><path d="M9 12h6M9 16h6"/></svg>',
        eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
        inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.5v10M8 9.5l4 4 4-4"/><path d="M4 14.5v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
        /* 25 Dec 2026 ("the editor is the box"): two boxes change places · something goes into a box · something comes out of it */
        swap: ln('<path d="M4 8.5h13M13.5 5l3.5 3.5-3.5 3.5"/><path d="M20 15.5H7M10.5 12L7 15.5l3.5 3.5"/>'),
        into: ln('<rect x="3.5" y="9.5" width="17" height="11" rx="3.5"/><path d="M12 2.5v9M8.5 8l3.5 3.5L15.5 8"/>'),
        out: ln('<rect x="3.5" y="11.5" width="17" height="9" rx="3.5"/><path d="M12 14V3.5M8.5 7L12 3.5 15.5 7"/>')
    };

    let g = null;   /* the open guide: see open() */
    const top = () => g.stack[g.stack.length - 1];
    /* the guide's own steps ("Step 2 of 5"): until its last screen, "This is your page"; what opens from there is a change, not a step */
    const guided = () => g.unsaved && (top() === 'done' || g.stack.indexOf('done') < 0);
    /* "Your page", the box: 'links' on a saved page, 'done' as the guide's last step */
    const BOX = { links: 1, done: 1 };
    const kit = () => g.kit;
    const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
    function set(o, path, v) { const p = path.split('.'); let a = o; for (let i = 0; i < p.length - 1; i++) { if (a[p[i]] == null || typeof a[p[i]] !== 'object') a[p[i]] = {}; a = a[p[i]]; } a[p[p.length - 1]] = v; }
    const nLinks = k => ((k.links || []).length + Object.keys(k.social || {}).length);
    /* something is on the page already, so an empty "Paste a link" field means "go on" */
    const some = k => !!(nLinks(k) || (k.contact && k.contact.email) || K.hasLegal(k));
    /* 24 Dec 2026: "Bring my links over" has its server part (supabase/functions/page-import, deployed 24 Dec 2026). While this is
       false the guide starts at "Add a link" (4 steps), the first question and the home row are not shown; nothing offers what cannot work. */
    const IMPORT_ON = true;
    /* Beacons answers a server's request with 403 (checked 24 Dec 2026), so it is not offered: no choice, no "on Beacons instead". */
    const BEACONS_ON = false;
    const FIRST = () => (IMPORT_ON ? C.FIRST : 'add');
    const srcName = () => C.SRC_NAME[g.ans.src === 'beacons' ? 'beacons' : 'linktree'];

    /* ---- the draft on this phone ---- */
    function saveDraft() { if (!g || !g.unsaved || !g.started) return; try { localStorage.setItem(C.KEY, C.pack({ uid: g.uid, at: Date.now(), kit: g.kit, ans: g.ans, stack: g.stack })); } catch (e) { } }
    function dropDraft() { try { localStorage.removeItem(C.KEY); } catch (e) { } }
    function readDraft(uid) { try { return C.read(localStorage.getItem(C.KEY), uid, Date.now()); } catch (e) { return null; } }

    /* ---- small pieces ---- */
    const errP = at => (g.err[at] ? '<p class="pk-err" role="alert" id="pkErr_' + at.replace(/\W/g, '_') + '">' + esc(tr(C.TX[g.err[at]] ? g.err[at] : 'e_other', g.errV || null)) + '</p>' : '');
    /* one field. o: {f: kit path (written through) | v: scratch name, label, val, ph, type, mode, cap, auto, max, hint, half, area, count} */
    function field(o) {
        const at = o.f || o.v, id = 'pkf_' + at.replace(/\W/g, '_'), val = o.val == null ? '' : String(o.val), bad = !!g.err[at];
        const bind = o.f ? 'data-f="' + esc(o.f) + '"' : 'data-v="' + esc(o.v) + '"';
        const common = ' class="ld-field' + (o.area ? ' pk-area' : '') + '" id="' + id + '" ' + bind + ' maxlength="' + (o.max || 500) + '" placeholder="' + esc(o.ph || '') + '"' + (o.attrs || '') + (bad ? ' aria-invalid="true" aria-describedby="pkErr_' + at.replace(/\W/g, '_') + '"' : '');
        return '<div class="pk-f' + (o.half ? ' pk-half' : '') + (bad ? ' is-bad' : '') + '" data-at="' + esc(at) + '"><label for="' + id + '">' + esc(o.label) + '</label>' +
            (o.area ? '<textarea' + common + ' rows="3" autocapitalize="sentences" enterkeyhint="done">' + esc(val) + '</textarea>' :
                '<input' + common + ' type="' + (o.type || 'text') + '" inputmode="' + (o.mode || 'text') + '" autocapitalize="' + (o.cap || 'none') + '" autocomplete="' + (o.auto || 'off') + '" autocorrect="off" spellcheck="false" enterkeyhint="' + (o.enter || 'next') + '" value="' + esc(val) + '">') +
            (o.count ? '<p class="pk-count" aria-hidden="true"><span data-count="' + esc(at) + '">' + K.len(val) + '</span>/' + o.max + '</p>' : '') +
            errP(at) + (o.hint ? '<p class="pk-hint">' + esc(o.hint) + '</p>' : '') + '</div>';
    }
    const choice = (a, label, sub, ic) => '<button type="button" class="pk-choice" data-g="pick" data-a="' + a + '">' + (ic ? '<i aria-hidden="true">' + ic + '</i>' : '') + '<span><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><em aria-hidden="true">' + IC.chev + '</em></button>';
    const sw = (name, on, label, sub) => '<button type="button" class="pk-sw" role="switch" aria-checked="' + !!on + '" data-g="sw" data-a="' + name + '"><span class="pk-swtx"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="pp-sw" aria-hidden="true"></span></button>';
    /* a row's small square: the symbol, and over it the link's picture when it has one (25 Dec 2026). Only an address in OUR
       storage is ever drawn (K.ownPic); a picture that does not load is taken out and the symbol shows (onPicError). */
    const thumb = (icon, pic) => { const ok = !!pic && K.ownPic(pic); return '<i class="pk-th' + (ok ? ' has-pic' : '') + '" aria-hidden="true">' + (IC[icon] || ICX[icon] || IC.link) + (ok ? '<img class="pk-lp" alt="" loading="lazy" decoding="async" src="' + esc(pic) + '">' : '') + '</i>'; };
    const mini = (icon, title, sub) => '<div class="pk-mini">' + thumb(icon) + '<span class="pk-lt"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><em class="pk-ok" aria-hidden="true">' + IC.check + '</em></div>';
    function myMeals() { try { const PP = W.LowiProfilePage; return (PP && PP.myMeals ? PP.myMeals() : []).filter(m => m && K.MEAL_RE.test(m.src)).slice(0, 12); } catch (e) { return []; } }
    function myName() { try { const PP = W.LowiProfilePage, p = (PP._pages() || []).find(s => s.p && s.p.mine) || PP._feed(); return (p && p.p && p.p.n) || ''; } catch (e) { return ''; } }
    /* where a thing goes, in one short line (only when it is not a plain button) */
    const whereLine = r => (r.as === 'social' ? tr('asSocial') : r.as === 'mail' ? tr('asMail') : r.as === 'legal' ? tr('asLegal') : r.as === 'privacy' ? tr('asPrivacy') : r.as === 'dup' ? tr('asDup') : r.as === 'link' && r.ad ? tr('asAd') : '');

    /* ---- the screens. Each: { q, s, body, go: {label, fn} | null, skip: {label, fn} | null | false, focus } ---- */
    function advance(a) {
        const from = top(), nv = C.next(from, a, C.finish(g.kit));
        if (g.flow) { if (C.inFlow(g.flow, nv)) push(nv); else endFlow(true); return; }
        push(nv);
    }
    /* keep: what was typed on the screen she leaves waits (25 Dec 2026: "Change this link" while she is in "What is inside?") and
       is there again when she comes back to it (restore) */
    function push(v, keep) { if (keep) g.keep.push({ at: g.stack.length - 1, val: g.val, more: g.more }); leaveBox(); g.err = {}; g.val = {}; g.more = false; g.stack.push(v); paint(); }
    function restore() {
        const at = g.stack.length - 1; while (g.keep.length && g.keep[g.keep.length - 1].at > at) g.keep.pop();
        const kp = g.keep[g.keep.length - 1]; if (kp && kp.at === at) { g.keep.pop(); g.val = kp.val; g.more = kp.more; }
    }
    /* one step back inside a flow, after a small screen stored its thing itself */
    function stepBack() { dropUp(); g.picOpen = false; g.err = {}; g.val = {}; g.more = false; g.ask = -1; if (g.stack.length > 1) g.stack.pop(); restore(); paint(); }
    /* out of whatever is open, back onto the box */
    function toBox() { dropUp(); g.picOpen = false; g.err = {}; g.val = {}; g.more = false; g.ask = -1; g.flow = ''; g.keep = []; g.into = null; const at = Math.max(g.stack.lastIndexOf('links'), g.stack.lastIndexOf('done')); if (at >= 0) g.stack.length = at + 1; }
    function startFlow(v) { g.flow = v; g.flowBase = g.stack.length; push(v); }
    /* a small flow opened from the home is over: back on the screen it came from; a saved page saves itself */
    async function endFlow(save) {
        const base = g.flowBase; g.flow = ''; g.err = {}; g.val = {}; g.keep = [];
        if (save && !g.unsaved) { const ok = await commit(); if (!ok) return; }
        g.stack.length = Math.max(1, base); paint();
    }
    /* a small screen of the profile is done: one step back (the list, or wherever she came from when it was opened alone) */
    function shut() { if (!g) return; g.leaving = true; try { W.LowiR2.back(g.ov); } catch (e) { } }
    function leave() { g.err = {}; g.val = {}; g.more = false; if (g.stack.length > 1) { g.stack.pop(); paint(); } else shut(); }
    function mine() { try { PP() && PP().refreshMe && PP().refreshMe(); } catch (e) { } }
    function saved() { toast(tr('saved')); live(tr('saved')); mine(); leave(); }
    const need = (at, v) => { if (String(v == null ? '' : v).trim()) return true; g.err[at] = 'e_need'; return false; };
    const failAt = (at, why) => { g.err = {}; g.err[at] = why; paint(); focusField(at); };
    function focusField(at) { try { const n = g.ov.querySelector('[data-at="' + at + '"] input, [data-at="' + at + '"] textarea'); if (n) { n.focus(); if (at === 'own') n.scrollIntoView({ block: 'nearest' }); } } catch (e) { } }
    const legalStart = mode => { const o = g.kit.legal || {}, L = mode === 'form' ? Object.assign({}, o, { mode: 'form', biz: true }) : { mode: 'link', url: o.mode === 'link' ? o.url || '' : '' }; if (o.privacy_url) L.privacy_url = o.privacy_url; if (mode === 'form') { delete L.url; if (!L.email && g.kit.contact && g.kit.contact.email) L.email = g.kit.contact.email; } g.kit.legal = L; };

    /* ---------------- "Your page": the box in its edit state (25 Dec 2026, "the editor is the box") ----------------
       g.box: { open: the ref of the opened box ('l<i>' | 'n:<net>' | 'x:more'), open2: the one opened inside "More links",
       mode: '' | 'move' | 'into', from / fromT: the picked thing and its name, targets: the boxes that can take it,
       say: the last thing that happened (the status line), flash: the ref that just came or moved, anim: the ref whose panel
       opens with motion, focus: the ref the keyboard focus goes to, y: where the screen was scrolled when a sheet opened }.
       The refs are page-guide-core.js's (C.editSlots). The box is drawn again after every change; nothing is kept in the DOM. */
    const boxSt = () => (g.box || (g.box = { open: '', open2: '', mode: '', from: '', fromT: '', targets: [], say: '', flash: '', anim: '', focus: '', y: 0 }));
    const slotsNow = () => C.editSlots(g.kit, { l: lang() });
    const reduced = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const scroller = () => g.ov.querySelector('.r2-sh');
    /* the name the person knows a thing by */
    function nameOf(ref) {
        /* a channel is called by its account name ("lena.kocht"), not by its network twice ("Instagram and Instagram: ...") */
        try { const S = slotsNow(), cn = C.chanNet(S, ref); if (cn) { const c = S.soc.find(n => n.net === cn).list.find(x => x.ref === ref), h = c && String(c.h || '').replace(/^@/, ''); if (h) return h; } } catch (e) { }
        const i = C.linkAt(ref), t = C.thingAt(ref), L = g.kit.links || [];
        if (i >= 0) return (L[i] && (L[i].t || K.hostOf(L[i].u))) || '';
        if (t) { const y = C.insideOf(g.kit, t[0])[t[1]]; return (y && (y.t || K.hostOf(y.u))) || ''; }
        const m = /^[sn]:([a-z]+)$/.exec(ref || ''); if (m) return K.socialName(m[1], lang());
        return ref === 'x:mail' ? tc('contact') : ref === 'x:codes' ? tc('codes') : '';
    }
    const actRow = (a, ic, label, sub) => '<button type="button" class="pk-hrow" data-g="act" data-a="' + a + '"><i aria-hidden="true">' + ic + '</i><span class="pk-lt"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><em aria-hidden="true">' + IC.chev + '</em></button>';
    /* what my page shows that is not in the kit (the name, the photo, the recipes): the page's own (profile-page.js pageParts) */
    function pageParts() { try { const p = PP() && PP().pageParts && PP().pageParts(); if (p) return p; } catch (e) { } return { name: myName(), link: '', avatar: '', recipes: [], count: 0 }; }
    /* is there anything that can change places at all? (two ordinary links, or two things in one box) */
    const anyMove = S => C.tilesOf(S).some(x => C.movable(S, x.ref) || (x.c || []).some(y => C.movable(S, y.ref))) || (S.nets || []).length > 1 || (S.soc || []).some(n => n.list.length > 1);
    /* the screen is left for a sheet: it remembers where it was scrolled; a mode ends */
    function leaveBox() { if (!g || !BOX[top()]) return; const b = boxSt(); try { b.y = scroller().scrollTop; } catch (e) { } b.mode = ''; b.from = ''; b.fromT = ''; b.targets = []; b.say = ''; }
    /* what the status line says while Move or "Put it inside" is on */
    function sayNow() { const b = boxSt(); return b.say || (b.mode === 'into' ? tr('intoPick', { t: b.fromT }) : b.from ? tr('moveTo', { t: b.fromT }) : tr('movePick')); }
    /* the status line says it (again): a tap that could not do anything is answered where the person is looking */
    function sayLine(m) { const b = boxSt(); if (m) b.say = m; const n = g.ov.querySelector('#peSay'); if (n) { n.textContent = ''; n.textContent = sayNow(); n.classList.remove('pe-again'); void n.offsetWidth; n.classList.add('pe-again'); } else toast(sayNow()); }
    /* so that ref is in view when the box is drawn next: its box (and "More links") opens, and it lights up once */
    function showRef(ref) {
        const b = boxSt(), S = slotsNow(), p = C.placeOf(S, ref); if (!p) return;
        if (p.indexOf('in:') === 0) { const box = p.slice(3); if (C.placeOf(S, box) === 'more') { b.open = 'x:more'; b.open2 = box; } else { b.open = box; b.open2 = ''; } }
        else if (p === 'more') { b.open = 'x:more'; b.open2 = ''; }
        else if (p.indexOf('soc:') === 0) { b.open = 'n:' + p.slice(4); b.open2 = ''; }
        b.flash = ref; b.focus = ref;
    }
    function boxView() {
        const b = boxSt(), l = lang(), draft = g.unsaved;
        const k2 = C.settle(g.kit, { uid: g.uid }); if (JSON.stringify(k2) !== JSON.stringify(g.kit)) g.kit = k2;
        const parts = pageParts(), scrW = W.innerWidth || 390, scrH = W.innerHeight || 0;
        const mode = K.modeOf({ w: scrW, h: scrH }, { edit: true }, slotsNow());
        g.ov.classList.add('pe-wide'); g.ov.classList.toggle('pe-lg', mode === 'lg'); g.ov.classList.toggle('pe-two', mode === 'two');
        let room = Math.min(scrW, 520) - 32; try { room = g.ov.querySelector('.pk-edit').clientWidth || room; } catch (e) { }
        const B = g.B = C.editBento(g.kit, parts.count, { w: scrW, h: scrH, room, avail: scrH - 66 - 78 - (draft ? 134 : 78) }, { l }), S = B.slots, canMove = anyMove(S);
        /* what was open is gone (removed, emptied): nothing is open */
        if (b.open && !C.editBoxHTML(B, b.open, { l, kit: g.kit, state: b })) { b.open = ''; b.open2 = ''; }
        if (b.open2 && (b.open !== 'x:more' || !C.editBoxHTML(B, b.open2, { l, kit: g.kit, state: b }))) b.open2 = '';
        if (b.mode === 'move' && !canMove) { b.mode = ''; b.from = ''; }
        if (b.mode === 'into') { b.targets = C.intoTargets(S, g.kit, b.from); if (!b.targets.length) { b.mode = ''; b.from = ''; } }
        const st = Object.assign({}, b, { me: !!PE() }), busy = !!b.mode, k = g.kit, L = k.legal || {};
        const row = (a, ic, label, val) => '<button type="button" class="pk-hrow" data-g="row" data-a="' + a + '"><i aria-hidden="true">' + ic + '</i><span class="pk-lt"><b>' + esc(label) + '</b><small>' + esc(val) + '</small></span><em aria-hidden="true">' + IC.chev + '</em></button>';
        const also = '<h3 class="pk-gl pe-alsoh" id="peAlso">' + esc(tr('also')) + '</h3><div class="pk-hrows pe-also" role="group" aria-labelledby="peAlso">' +
            row('codes', ICX.tag, tr('hCodes'), (k.codes || []).map(c => c.code).join(', ') || tr('hNone')) + row('mail', IC.mail, tr('hMail'), (k.contact && k.contact.email) || tr('hNone')) +
            row('legal', ICX.doc, tr('hLegal'), K.hasLegal(k) ? (L.mode === 'link' ? K.hostOf(L.url) : tr('hLegalForm')) : tr('hNone')) +
            (IMPORT_ON && !S.edit.full ? row('import', ICX.inbox, tr('hImport'), tr('alsoImportS')) : '') + '</div>';
        const half = C.halfLegal(g.kit) ? '<p class="pk-hint">' + esc(tr('doneHalf')) + '</p>' : '';
        const priv = draft && g.on === false ? (g.handle ? sw('pub', g.pub, tr('privSw'), tr('privLine')) : '<p class="pk-hint pk-priv">' + esc(tr('privWhere')) + '</p>') : '';
        return { q: tr(draft ? 'doneQ' : 'boxQ'), s: tr(b.mode === 'move' ? 'moveS' : b.mode === 'into' ? 'intoS2' : canMove ? 'boxS' : 'boxS1'), box: true, canMove,
            body: '<div class="pe-box' + (busy ? ' pe-busy pe-is-' + b.mode : '') + '" id="peBox" role="group" aria-label="' + esc(tr('boxA')) + '">' + C.editHTML(B, parts, { l, kit: g.kit, state: st }) + '</div>' + (busy ? '' : also + half + priv),
            foot: busy ? '<p class="pe-say" id="peSay" role="status" aria-live="polite">' + esc(sayNow()) + '</p><button type="button" class="ld-btn ' + (b.mode === 'move' ? 'ld-btn--primary' : 'ld-btn--glass') + ' ld-btn--block pe-done" data-g="pedone">' + esc(tr(b.mode === 'move' ? 'moveDone' : 'cancel')) + '</button>' : null,
            go: draft ? { label: g.busy ? tr('saving') : tr('doneSave'), fn: saveAll, busy: g.busy } : null, skip: null };
    }
    /* ---- the opened boxes: put in after every drawing, under the row of their tile (the page's own .pb-drop) ---- */
    function rowOf(trig, level) {
        if (level === 2) { const y = trig.offsetTop, all = Array.prototype.filter.call(trig.parentNode.children, x => !x.classList.contains('pb-drop') && Math.abs(x.offsetTop - y) < 2); return all.length ? all : [trig]; }
        let r = trig; while (r.parentNode && r.parentNode.classList && !r.parentNode.classList.contains('pb-tray') && !r.parentNode.classList.contains('pb-pane')) r = r.parentNode;
        return [r];
    }
    /* the tray has one fixed track per row: the panel gets a track of its own, the row above gives up its gap (as on the page) */
    function retrack(gr) {
        try {
            if (!gr || !gr.style) return; const T = String(gr.style.gridTemplateRows || '').match(/[^\s(]+(?:\([^)]*\))?/g) || []; if (!T.length) return;
            const gap = parseFloat(W.getComputedStyle(gr).rowGap) || 0, out = []; let i = 0;
            for (const c of gr.children) {
                if (c.classList.contains('pb-drop')) { out.push('auto'); continue; }
                const tk = T[i++] || 'auto', nx = c.nextElementSibling;
                out.push(nx && nx.classList.contains('pb-drop') ? tk.replace(/([\d.]+)px/, (m, n) => Math.max(0, n - gap) + 'px') : tk);
            }
            gr.style.gridTemplateRows = out.join(' ');
        } catch (e) { }
    }
    const tileEl = (root, ref, inPanel) => Array.prototype.find.call(root.querySelectorAll('[data-ref]'), n => n.getAttribute('data-ref') === ref && (inPanel == null || !!n.closest('.pb-drop') === inPanel)) || null;
    function placeOpen(root, ref, level, quick) {
        const b = boxSt(), html = C.editBoxHTML(g.B, ref, { l: lang(), kit: g.kit, state: b }), trig = html ? tileEl(root, ref, level === 2) : null; if (!trig) return null;
        const rows = rowOf(trig, level), row = rows[rows.length - 1], gr = row.parentNode;
        const w = D.createElement('div'); w.className = 'pb-drop' + (level === 2 ? ' pb-drop2' : ''); w.innerHTML = '<div class="pb-dropin">' + html + '</div>';
        for (const r of rows) r.classList.add('pb-openrow');
        row.after(w); if (level === 1) retrack(gr);
        try { const a = trig.getBoundingClientRect(), c = w.getBoundingClientRect(); w.style.setProperty('--pb-tie', Math.round(Math.max(26, Math.min(c.width - 26, a.left + a.width / 2 - c.left))) + 'px'); } catch (e) { }
        if (quick) { w.classList.add('pb-now', 'is-open'); void w.offsetHeight; w.classList.remove('pb-now'); }
        else { void w.offsetHeight; w.classList.add('is-open'); }
        return w;
    }
    /* the panel's end comes into view above the foot; its tile stays in view */
    function reveal(w) {
        try {
            const sc = scroller(), foot = g.ov.querySelector('.pk-gfoot'), a = sc.getBoundingClientRect(), H = w.firstElementChild.scrollHeight, r = w.getBoundingClientRect();
            const bottom = a.bottom - (foot ? foot.offsetHeight : 0) - 8, end = r.top + H + 12, rowTop = w.previousElementSibling.getBoundingClientRect().top, dy = end > bottom ? Math.min(end - bottom, rowTop - a.top - 70) : 0;
            if (dy > 2) sc.scrollBy({ top: dy, behavior: reduced() ? 'auto' : 'smooth' });
        } catch (e) { }
    }
    /* a box comes into view between the top band and the foot (the browser's own scrollIntoView does not know that the foot
       lies over the page) */
    function intoView(el) {
        try {
            const sc = scroller(), foot = g.ov.querySelector('.pk-gfoot'), a = sc.getBoundingClientRect(), r = el.getBoundingClientRect();
            const top = a.top + 72, bottom = a.bottom - (foot ? foot.offsetHeight : 0) - 10, dy = r.bottom > bottom ? Math.min(r.bottom - bottom, r.top - top) : r.top < top ? r.top - top : 0;
            if (Math.abs(dy) > 2) sc.scrollBy({ top: dy, behavior: reduced() ? 'auto' : 'smooth' });
        } catch (e) { }
    }
    /* after the box is drawn: the open boxes and the big tile's own colour. -> what happens once the screen is scrolled to
       its place: the new panel comes into view, the new thing lights up, the focus goes to its tile (true when it did) */
    function afterBox() {
        const root = g.ov.querySelector('#peBox'), b = boxSt(); if (!root) return null;
        let w1 = null, w2 = null;
        if (b.open) w1 = placeOpen(root, b.open, 1, b.anim !== b.open);
        if (w1 && b.open2) w2 = placeOpen(root, b.open2, 2, b.anim !== b.open2);
        /* the big tile takes its colour from its own picture, as on the page: profile-page.js reads it when the picture has
           loaded (its listener hears every page's pictures, this box's too); a picture that is already there is read now */
        try { const pp = PP(); if (pp && pp.brandLight) root.querySelectorAll('img.pb-bp').forEach(im => { if (im.complete && im.naturalWidth) pp.brandLight(im); }); } catch (e) { }
        const anim = b.anim && b.anim === b.open2 ? w2 : b.anim && b.anim === b.open ? w1 : null, flash = b.flash, focus = b.focus;
        b.anim = ''; b.flash = ''; b.focus = '';
        return () => {
            if (anim) setTimeout(() => { if (anim.isConnected) reveal(anim); }, 30);
            const fl = flash ? tileEl(root, flash) : null;
            if (fl) { fl.classList.add('pe-new'); if (!anim) intoView(fl); setTimeout(() => { fl.classList.remove('pe-new'); }, 1800); }
            const fo = focus ? tileEl(root, focus) : null; if (fo) { try { fo.focus({ preventScroll: true }); return true; } catch (e) { } }
            return false;
        };
    }
    /* the box again, where it is: the scroll position stays, the focus goes to `ref` */
    function paintBox(ref) { if (!g || !BOX[top()]) return; if (ref) boxSt().focus = ref; paint(true); }
    /* one step back on the box: out of Move, then the box inside "More links" closes, then the open box. -> true when it did something */
    function boxBack() {
        if (!g || !BOX[top()] || !g.box) return false; const b = g.box;
        if (b.mode) { const ref = b.from; b.mode = ''; b.from = ''; b.fromT = ''; b.targets = []; b.say = ''; paintBox(ref); if (!ref) { try { (g.ov.querySelector('.pe-move') || g.ov.querySelector('#pkQ')).focus({ preventScroll: true }); } catch (e) { } } return true; }
        if (b.open2) { const ref = b.open2; b.open2 = ''; paintBox(ref); return true; }
        if (b.open) { const ref = b.open; b.open = ''; paintBox(ref); return true; }
        return false;
    }
    function store() { if (g.unsaved) saveDraft(); else commit(); }
    /* a tap on the box. b: the button, a: what it does (data-pe), ref: what it is (data-ref) */
    function onBox(btn) {
        const a = btn.getAttribute('data-pe'), ref = btn.getAttribute('data-ref') || '', b = boxSt(), off = btn.getAttribute('aria-disabled') === 'true';
        if (a === 'close') { const lvl2 = !!btn.closest('.pb-drop2'); const r = lvl2 ? b.open2 : b.open; if (lvl2) b.open2 = ''; else { b.open = ''; b.open2 = ''; } return paintBox(r); }
        if (a === 'full') { toast(tr('addFull')); return; }
        if (a === 'pick') return pick(ref);
        if (b.mode && a === 'open' && ref !== 'x:more') return pick(ref);
        if (b.mode && a !== 'open') { sayLine(''); return; }
        if (a === 'open') {
            const inner = !!btn.closest('.pb-drop');
            if (inner) { b.open2 = b.open2 === ref ? '' : ref; b.anim = b.open2; }
            else { b.open = b.open === ref ? '' : ref; b.open2 = ''; b.anim = b.open; }
            return paintBox(ref);
        }
        b.focus = ref;
        if (a === 'tile') {
            const i = C.linkAt(ref), m = /^s:([a-z]+)$/.exec(ref);
            if (i >= 0) { g.sel = i; g.keep = []; startFlow('link'); }
            else if (m) { g.net = m[1]; startFlow('chan'); }
        }
        else if (a === 'thing') { const t = C.thingAt(ref); if (!t) return; g.sel = t[0]; g.tsel = t[1]; g.ask = -1; push('thing'); }
        else if (a === 'go') { if (ref === 'x:codes') push('codes'); else startFlow('mail'); }
        else if (a === 'add') { g.recent = []; g.addNet = ''; startFlow('add'); }
        else if (a === 'addchan') { g.recent = []; g.addNet = ref.slice(2); startFlow('add'); }
        else if (a === 'addin') { const i = C.linkAt(ref); if (i < 0) return; g.sel = i; g.tsel = -1; g.ask = -1; push('thing'); }
        else if (a === 'me') { if (PE()) push('me'); }
        else if (a === 'bio') startFlow('bio');
        else if (a === 'rec') toast(tr('recNote'));
    }
    /* Move and "Put it inside": a tap on a box while one of them is on */
    function pick(ref) {
        const b = boxSt(), S = slotsNow(), say = m => sayLine(m);
        if (b.mode === 'into') {
            if (b.targets.indexOf(ref) < 0) return say(tr('intoNo'));
            const before = clone(g.kit), a = b.fromT, t = nameOf(ref), r = C.putInside(g.kit, b.from, ref); if (!r) return say(tr('intoNo'));
            g.kit = r.kit; g.undo = before; b.mode = ''; b.from = ''; b.fromT = ''; b.targets = []; b.say = ''; store();
            showRef(r.into + '.' + (C.insideOf(g.kit, C.linkAt(r.into)).length - 1)); b.anim = b.open2 || b.open;
            paint(true); undoBar(tr('intoDone', { a, b: t })); return;
        }
        if (b.mode !== 'move') return;
        ref = C.netRef(S, ref) || ref;   /* a network's box, also its small tile past the third, is 'n:<net>' */
        if (!C.movable(S, ref)) return say(nameOf(ref) ? tr('moveFix', { t: nameOf(ref) }) : tr('moveNo'));
        if (!b.from) { b.from = ref; b.fromT = nameOf(ref); b.say = ''; return paintBox(ref); }
        if (b.from === ref) { b.from = ''; b.fromT = ''; b.say = ''; return paintBox(ref); }
        if (!C.canSwap(S, b.from, ref)) return say(tr('moveNo'));
        const a = b.fromT, t = nameOf(ref), from = b.from;
        const links = C.linkAt(from) >= 0 && C.linkAt(ref) >= 0 && !C.chanNet(S, ref), things = !!C.thingAt(ref), web = from === 's:website' || ref === 's:website';
        g.kit = C.swap(g.kit, from, ref);
        /* an open box that changed places is still the open one. Two networks keep their names, two channels stay in their
           network's box; the website is a link afterwards, where the other link was, and that link is the last one now. */
        let lit = ref;
        if (links || things) { const re = r => (r === from ? ref : r === ref ? from : r); b.open = re(b.open); b.open2 = re(b.open2); }
        else if (web) { const other = from === 's:website' ? ref : from, last = 'l' + ((g.kit.links || []).length - 1); if (b.open === other) b.open = last; lit = other; }
        else if (!/^n:/.test(ref)) lit = '';
        b.from = ''; b.fromT = ''; b.say = tr('moved', { a, b: t }); b.flash = lit; store(); paintBox(lit || ref);
    }
    function moveOn(ref) { const b = boxSt(); b.mode = 'move'; b.from = ref || ''; b.fromT = ref ? nameOf(ref) : ''; b.say = ''; b.targets = []; }

    const VIEW = {
        have: () => ({ q: tr('haveQ'), s: tr('haveS'), body: '<div class="pk-choices">' + choice('linktree', tr('haveLt'), '', ICX.inbox) + (BEACONS_ON ? choice('beacons', tr('haveBe'), '', ICX.inbox) : '') + choice('no', tr('haveNo'), '', IC.plus) + '</div>', go: null, skip: false,
            pick: a => { if (a === 'no') { g.ans.src = ''; advance('no'); } else { g.ans.src = a; advance(a); } } }),
        paste: () => {
            const s = srcName(), be = g.ans.src === 'beacons';
            return { q: tr('pasteQ', { s }), s: g.busy ? tr('readingS', { s }) : '', focus: 'imp',
                body: field({ v: 'imp', label: tr('pasteL', { s }), val: g.val.imp, ph: tr(be ? 'pasteBeP' : 'pasteLtP'), mode: 'url', max: 200, enter: 'go' }),
                go: { label: g.busy ? tr('reading') : tr('bring'), fn: bring, busy: g.busy },
                skip: g.flow ? (BEACONS_ON ? { label: tr(be ? 'onLt' : 'onBe'), fn: () => { g.ans.src = be ? 'linktree' : 'beacons'; g.err = {}; paint(); } } : false) : { label: tr('skipOwn'), fn: () => advance('skip') } };
        },
        found: () => {
            const im = g.imp || { items: [], over: 0, off: {} }, into = g.into ? (g.kit.links || [])[g.sel] || {} : null;
            const rows = im.items.map(it => {
                const on = !im.off[it.id], line = it.as === 'bio' ? tr('asBio') : it.as === 'link' ? (it.ad ? tr('asAd') : it.sub) : it.as === 'thing' ? it.sub : whereLine(it);
                return '<button type="button" class="pk-tick" role="checkbox" aria-checked="' + on + '" data-g="tick" data-a="' + esc(it.id) + '" aria-label="' + esc(tr(into ? 'inFoundTick' : 'foundTick', { t: it.t })) + '">' + thumb(it.icon) + '<span class="pk-lt"><b>' + esc(it.t) + '</b>' + (line ? '<small>' + esc(line) + '</small>' : '') + '</span><em class="pk-box" aria-hidden="true">' + (on ? ICX.boxOn : ICX.box) + '</em></button>';
            }).join('');
            /* 25 Dec 2026: while the ticked links' pictures come over, one calm line and a resting button; nothing else changes */
            /* 25 Dec 2026 ("a link can open like a box"): the same list, for what goes INSIDE one link: as many ticks as still fit */
            if (into) return { q: tr('inFoundQ'), s: g.busy ? tr('picsOver') : tr(im.room === 1 ? 'inFoundS1' : 'inFoundS', { t: into.t || K.hostOf(into.u), n: im.room }), body: '<div class="pk-ticks' + (g.busy ? ' is-busy' : '') + '">' + rows + '</div>',
                go: { label: g.busy ? tr('picsOver') : tr('inFoundAdd'), fn: addFound, busy: g.busy }, skip: g.busy ? null : { label: tr('inFoundNone'), fn: () => { g.imp = null; intoDone(); paint(); } } };
            return { q: tr('foundQ'), s: g.busy ? tr('picsOver') : tr('foundS'), body: '<div class="pk-ticks' + (g.busy ? ' is-busy' : '') + '">' + rows + '</div>' + (im.over ? '<p class="pk-hint">' + esc(tr('foundMore', { n: im.over })) + '</p>' : ''),
                go: { label: g.busy ? tr('picsOver') : tr('foundAdd'), fn: addFound, busy: g.busy },
                skip: g.busy ? null : { label: tr('foundNone'), fn: () => { g.imp = null; advance('skip'); } } };
        },
        add: () => {
            const n = nLinks(g.kit), list = g.unsaved || g.flow ? (g.recent || []).slice(-1).map(x => mini(x.icon, x.t, x.where)).join('') : '';
            return { q: chanNet() ? tr('addChanQ', { s: K.socialName(chanNet(), lang()) }) : tr(guided() && g.ans.imported ? 'addQ2' : 'addQ'), s: n ? tr(n === 1 ? 'addHave1' : 'addHave', { n }) : tr('addS'), focus: 'add',
                body: (list ? '<div class="pk-minis">' + list + '</div>' : '') + field({ v: 'add', label: chanNet() ? tr('chanL', { s: K.socialName(chanNet(), lang()) }) : tr('addL'), val: g.val.add, ph: chanNet() ? '' : tr('addP'), mode: 'url', max: 500, enter: 'done' }) + '<div class="pk-prevbox" id="pkPrev" aria-live="polite">' + prevHTML() + '</div>',
                go: { label: addLabel(), fn: addGo }, skip: g.flow ? null : { label: tr('skip'), fn: () => advance('skip'), hidden: !!(some(g.kit) && !String(g.val.add || '').trim()) } };
        },
        code: () => ({ q: tr('codeQ'), s: tr('codeS'), body: '<div class="pk-choices">' + choice('yes', tr('yes'), '', ICX.tag) + choice('no', tr('no')) + '</div>', go: null, skip: false, pick: a => advance(a) }),
        code2: () => {
            const have = (g.kit.codes || []), full = have.length >= K.LIM.codes, typing = String(g.val.brand || '').trim() || String(g.val.code || '').trim();
            const list = g.unsaved && have.length ? '<div class="pk-minis">' + have.slice(-1).map(c => mini('tag', c.brand + ' · ' + c.code)).join('') + '</div>' : '';
            const moreF = !g.unsaved ? '<button type="button" class="pk-morebtn" data-g="more" aria-expanded="' + !!g.more + '">' + esc(tr(g.more ? 'less' : 'more')) + (g.more ? IC.up : IC.down) + '</button>' +
                (g.more ? field({ v: 'note', label: tr('cNote'), val: g.val.note, ph: tr('cNoteP'), max: K.LIM.note, cap: 'sentences' }) + field({ v: 'curl', label: tr('cUrl'), val: g.val.curl, mode: 'url', max: K.LIM.url }) : '') : '';
            return { q: tr(g.unsaved && have.length ? 'code2More' : 'code2Q'), focus: 'brand',
                body: list + (full ? '<p class="pk-hint">' + esc(tr('codesFull')) + '</p>' : '<div class="pk-two">' + field({ v: 'brand', label: tr('cBrand'), val: g.val.brand, ph: tr('cBrandP'), max: K.LIM.brand, cap: 'words', half: true }) + field({ v: 'code', label: tr('cCode'), val: g.val.code, ph: tr('cCodeP'), max: K.LIM.code, cap: 'characters', half: true, enter: 'done' }) + '</div>' + moreF),
                go: full || (g.unsaved && have.length && !typing) ? { label: tr('next'), fn: () => advance('next') } : { label: tr('codeAdd'), fn: codeGo },
                skip: g.flow ? null : { label: tr('skip'), fn: () => advance('skip'), hidden: !!(have.length && !typing) } };
        },
        bio: () => ({ q: tr('bioQ'), s: tr('bioS'),
            body: field({ f: 'bio', label: tr('bioL'), val: g.kit.bio, max: K.LIM.bio, area: true, count: true }) +
                '<div class="pk-exs">' + C.BIO_EX.map((k, i) => '<button type="button" class="pk-ex" data-g="ex" data-a="' + i + '" aria-label="' + esc(tr('bioExA', { t: tr(k) })) + '">' + esc(tr(k)) + '</button>').join('') + '</div>',
            go: { label: tr(g.flow ? 'save' : 'next'), fn: () => { g.kit.bio = K.txt(g.kit.bio || ''); if (K.len(g.kit.bio) > K.LIM.bio) return failAt('bio', 'e_long'); advance('next'); } },
            skip: g.flow ? null : { label: tr('skip'), fn: () => advance('skip') } }),
        earn: () => ({ q: tr('earnQ'), s: tr('earnS'), body: '<div class="pk-choices">' + choice('yes', tr('yes'), tr('earnYesS')) + choice('no', tr('no'), tr('earnNoS')) + '</div>', go: null, skip: false, pick: a => advance(a) }),
        hasimp: () => ({ q: tr('hasQ'), s: tr('hasS'), body: '<div class="pk-choices">' + choice('link', tr('hasLink'), '', IC.link) + choice('make', tr('hasMake'), '', ICX.doc) + '</div>', go: null,
            skip: g.flow ? null : { label: tr('skip'), fn: () => advance('skip') }, pick: a => { legalStart(a === 'make' ? 'form' : 'link'); advance(a); } }),
        implink: () => ({ q: tr('impLQ'), focus: 'legal.url', body: field({ f: 'legal.url', label: tr('impLL'), val: (g.kit.legal || {}).url, ph: tr('impLP'), mode: 'url', max: K.LIM.url, enter: 'done' }),
            go: { label: tr(g.flow ? 'save' : 'next'), fn: () => { const v = String((g.kit.legal || {}).url || '').trim(); if (!v) return failAt('legal.url', 'e_need'); const u = K.fixUrl(v); if (!u) return failAt('legal.url', 'e_url'); g.kit.legal.url = u; g.kit.legal.mode = 'link'; advance('next'); } },
            skip: g.flow ? null : { label: tr('skip'), fn: () => { g.kit.legal.mode = 'none'; advance('skip'); } } }),
        gname: () => ({ q: tr('gNameQ'), s: tr('gNameS'), focus: 'legal.name', body: field({ f: 'legal.name', label: tr('gNameL'), val: (g.kit.legal || {}).name, max: K.LIM.name, cap: 'words', auto: 'name', enter: 'done' }),
            go: { label: tr('next'), fn: () => { if (!need('legal.name', g.kit.legal.name)) return failAt('legal.name', 'e_need'); advance('next'); } }, skip: formSkip() }),
        gstreet: () => ({ q: tr('gStreetQ'), focus: 'legal.street',
            body: field({ f: 'legal.street', label: tr('gStreetL'), val: g.kit.legal.street, max: K.LIM.street, cap: 'words', auto: 'street-address' }) + field({ f: 'legal.co', label: tr('gCoL'), val: g.kit.legal.co, max: K.LIM.co, cap: 'words', hint: tr('gCoS'), enter: 'done' }),
            go: { label: tr('next'), fn: () => { if (!need('legal.street', g.kit.legal.street)) return failAt('legal.street', 'e_need'); advance('next'); } }, skip: formSkip() }),
        gcity: () => ({ q: tr('gCityQ'), focus: 'legal.zip',
            body: '<div class="pk-two pk-zipcity">' + field({ f: 'legal.zip', label: tr('gZipL'), val: g.kit.legal.zip, max: K.LIM.zip, auto: 'postal-code', half: true }) + field({ f: 'legal.city', label: tr('gCityL'), val: g.kit.legal.city, max: K.LIM.city, cap: 'words', auto: 'address-level2', half: true, enter: 'done' }) + '</div>',
            go: { label: tr('next'), fn: () => { g.err = {}; const a = need('legal.zip', g.kit.legal.zip), b = need('legal.city', g.kit.legal.city); if (!a || !b) { paint(); return focusField(a ? 'legal.city' : 'legal.zip'); } advance('next'); } }, skip: formSkip() }),
        gmail: () => ({ q: tr('gMailQ'), s: tr('gMailS'), focus: 'legal.email', body: field({ f: 'legal.email', label: tr('gMailL'), val: g.kit.legal.email, ph: tr('gMailP'), type: 'email', mode: 'email', auto: 'email', max: K.LIM.email, enter: 'done' }),
            go: { label: tr('next'), fn: () => { const v = String(g.kit.legal.email || '').trim(); if (v && !K.okMail(v)) return failAt('legal.email', 'e_mail'); g.kit.legal.email = v; advance('next'); } },
            skip: { label: tr('skip'), fn: () => { g.kit.legal.email = ''; advance('skip'); } } }),
        gvat: () => ({ q: tr('gVatQ'), body: '<div class="pk-choices">' + choice('small', tr('gVatSmall'), tr('gVatSmallS')) + choice('vat', tr('gVatYes')) + choice('unsure', tr('gVatUnsure'), tr('gVatUnsureS')) + '</div>', go: null, skip: false,
            pick: a => { const L = g.kit.legal; if (a === 'small') { L.small = true; delete L.vat; } else if (a === 'unsure') { delete L.small; delete L.vat; } else delete L.small; advance(a); } }),
        gvatid: () => ({ q: tr('gVatIdQ'), focus: 'legal.vat', body: field({ f: 'legal.vat', label: tr('gVatIdL'), val: g.kit.legal.vat, ph: tr('gVatIdP'), max: K.LIM.vat, cap: 'characters', enter: 'done' }),
            go: { label: tr(g.flow ? 'save' : 'next'), fn: () => { if (!need('legal.vat', g.kit.legal.vat)) return failAt('legal.vat', 'e_need'); g.kit.legal.vat = K.txt(g.kit.legal.vat); advance('next'); } },
            skip: { label: tr('skip'), fn: () => { delete g.kit.legal.vat; advance('skip'); } } }),
        /* the guide's last step IS the box, in its edit state (25 Dec 2026, "the editor is the box"): boxView() */
        done: () => boxView(),
        /* ---- the list: the profile's ONE home ---- */
        wait: () => ({ q: tr('title'), s: tr('loading'), body: '', go: null, skip: false }),
        list: () => {
            const pe = PE(), d = pe ? pe.get() : null, k = g.kit || {}, n = nLinks(k), L = k.legal || {}, pp = PP(), my = pp && pp._my ? pp._my() : {};
            const row = (a, ic, label, val, o) => '<button type="button" class="pk-row' + (o && o.cls ? ' ' + o.cls : '') + '" data-g="row" data-a="' + a + '"><i aria-hidden="true">' + ic + '</i><span class="pk-rt"><b>' + esc(label) + '</b><small>' + esc(val) + '</small></span><em aria-hidden="true">' + IC.chev + '</em></button>';
            const group = (id, label, rows) => (rows ? '<h3 class="pk-gl" id="pkG_' + id + '">' + esc(label) + '</h3><div class="pk-card" role="group" aria-labelledby="pkG_' + id + '">' + rows + '</div>' : '');
            const pic = d && d.avatar && /^(https:|data:image\/)/.test(d.avatar) ? '<img alt="" src="' + esc(d.avatar) + '">' : ICX.person;
            const names = (k.links || []).map(x => x.t + (x.c && x.c.length ? ' (' + tr('inN', { n: x.c.length }) + ')' : '')).concat(Object.keys(k.social || {}).map(x => K.socialName(x, lang()))).join(', ');
            const extras = [(k.codes || []).map(c => c.code).join(', '), (k.contact && k.contact.email) || '', K.hasLegal(k) ? tr('hLegal') : ''].filter(Boolean).join(' · ');
            let see = '', cta = '';
            /* 30 Dec 2026: the team brought links over for this person: said once, on top, with the way on and the way back */
            const fl = g.page === 'ok' && !g.unsaved ? g.filled : null, open = !!(my.server === 'yes' && !(my.on && my.handle));
            const told = fl ? '<div class="pk-cta pk-filled" role="note"><p>' + esc(fl.n > 1 ? tr('fillN', { n: fl.n }) : tr('fill1')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-g="filled" data-a="' + (open ? 'pub' : 'ok') + '">' + esc(tr(open ? 'fillPub' : 'fillOk')) + '</button>' +
                (fl.undo ? '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="filled" data-a="out">' + esc(tr('fillOut')) + '</button></div>' : '') + '</div>' : '';
            /* what people see */
            if (d) see += row('me', pic, tr('rMe'), d.name || tr('rNoName'), { cls: d.avatar ? 'has-pic' : '' });
            if (g.page === 'ok' && !g.unsaved) see += row('bio', IC.pen, tr('hBio'), k.bio || tr('hNone')) + row('links', IC.link, tr('hLinks', { n }), names || tr('hNone')) + row('extras', ICX.tag, tr('rExtras'), extras || tr('hNone'));
            else if (g.page === 'ok') cta = '<div class="pk-cta"><p>' + esc(tr('ctaS')) + '</p><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-g="row" data-a="guide">' + esc(tc('addLinks')) + '</button></div>';
            else if (g.page === 'wait') see += '<p class="pk-rowline pk-loading" role="status">' + esc(tr('loading')) + '</p>';
            else if (g.page === 'err') see += row('retry', IC.link, tr('rPageErr'), tr('retry'));
            /* about you */
            let about = '';
            if (d) {
                const z = d.sign, goals = d.goalsOn.map(t => { const x = d.goals.find(y => y[0] === t); return x ? loc(x[1]) : ''; }).filter(Boolean).concat(d.ownGoals);
                about = row('bday', ICX.cake, tr('rBday'), d.bday ? bdayText(d.bday) + (z ? ' · ' + loc(z.n) : '') : tr('rNotSet')) + row('goals', ICX.target, tr('rGoals'), goals.join(', ') || tr('rNotSet')) +
                    (d.types.length ? row('mbti', ICX.type, tr('rType'), d.mbti || tr('rNotSet')) : '') + row('health', ICX.heart, tr('rHealth'), tr('rHealthS'));
            }
            /* who sees what */
            let who = '';
            if (g.page === 'ok' && my.server === 'yes') who += row('pub', ICX.eye, tr('rPub'), my.on && my.handle ? tr('rPubOn') : tr('rPubOff'));
            if (d) who += row('weight', ICX.scale, tr('rWeight'), !d.hasWeight ? tr('rWeightNone') : d.showWeight ? tr('rOn') : tr('rOff'));
            if (W.LowiCommunityMe && W.LowiCommunityMe.open) who += row('settings', ICX.gear, tr('rSettings'), tr('rSettingsS'));
            return { q: tr('listQ'), s: tr('homeS'), body: told + group('see', tr('gSee'), see) + cta + group('about', tr('gAbout'), about) + group('who', tr('gWho'), who), go: null, skip: false };
        },
        /* codes, contact e-mail, Impressum: the three things only someone who earns with the page needs, one row on the list */
        extras: () => {
            const k = g.kit, L = k.legal || {};
            const row = (a, ic, label, val) => '<button type="button" class="pk-hrow" data-g="row" data-a="' + a + '"><i aria-hidden="true">' + ic + '</i><span class="pk-lt"><b>' + esc(label) + '</b><small>' + esc(val) + '</small></span><em aria-hidden="true">' + IC.chev + '</em></button>';
            return { q: tr('rExtras'), s: tr('extrasS'), body: '<div class="pk-hrows">' + row('codes', ICX.tag, tr('hCodes'), (k.codes || []).map(c => c.code).join(', ') || tr('hNone')) + row('mail', IC.mail, tr('hMail'), (k.contact && k.contact.email) || tr('hNone')) +
                row('legal', ICX.doc, tr('hLegal'), K.hasLegal(k) ? (L.mode === 'link' ? K.hostOf(L.url) : tr('hLegalForm')) : tr('hNone')) + '</div>', go: null, skip: false };
        },
        /* ---- the profile's small screens (the sections of the old Edit profile form; LowiR2.profileEdit stores them as before) ---- */
        me: () => {
            const d = PE().get(), v = g.val; if (v.name == null) v.name = d.name;
            const has = !!d.avatar, av = has && /^(https:|data:image\/)/.test(d.avatar) ? '<img alt="" src="' + esc(d.avatar) + '">' : '<span>' + esc((d.name || '?').charAt(0).toUpperCase()) + '</span>';
            return { q: tr('meQ'),
                body: '<div class="pk-photo"><div class="pk-av" aria-hidden="true">' + av + '</div><div class="pk-photoacts"><button type="button" class="ld-btn ld-btn--glass" data-g="photo">' + esc(tr(has ? 'mePhoto' : 'mePhotoAdd')) + '</button>' +
                    (has ? '<button type="button" class="pk-rm" data-g="nophoto">' + esc(tr('mePhotoRm')) + '</button>' : '') + '</div></div>' +
                    field({ v: 'name', label: tr('meName'), val: v.name, ph: tr('meNameP'), max: 40, cap: 'words', auto: 'given-name', enter: 'done' }),
                go: { label: tr('save'), fn: () => { if (!String(v.name || '').trim()) return failAt('name', 'e_need'); PE().saveName(v.name); saved(); } }, skip: null };
        },
        bday: () => {
            const pe = PE(), d = pe.get(), v = g.val; if (v.bday == null) v.bday = d.bday;
            return { q: tr('bdayQ'), s: tr('bdayS'),
                body: field({ v: 'bday', label: tr('rBday'), val: v.bday, type: 'date', auto: 'bday', enter: 'done', attrs: ' required min="1920-01-01" max="' + esc(d.today) + '"' }) + '<p class="pk-sign" id="pkSign" aria-live="polite">' + signLine(v.bday) + '</p>',
                go: { label: tr('save'), fn: () => { const nb = String(v.bday || ''); if (!pe.bdayOk(nb)) return failAt('bday', nb ? 'e_bdayChk' : 'e_bdayNeed'); pe.saveBday(nb); saved(); } }, skip: null };
        },
        goals: () => {
            const d = PE().get(), v = g.val; if (!v.sel) { v.sel = d.goalsOn.slice(); v.list = d.ownGoals.slice(); v.kind = 'goals'; }
            return { q: tr('goalsQ'), s: tr('goalsS'), body: chipsHTML(d.goals, v) + ownRowHTML('goals', v),
                go: { label: tr('save'), fn: () => { if (!ownAdd(true)) return; PE().saveGoals(v.sel, v.list); saved(); } }, skip: null };
        },
        health: () => {
            const d = PE().get(), v = g.val; if (!v.sel) { v.sel = d.condsOn.slice(); v.list = d.ownConds.slice(); v.none = d.none; v.kind = 'conds'; }
            return { q: tr('healthQ'), s: tr('healthS'), body: chipsHTML(d.conds, v, true) + ownRowHTML('conds', v) + '<p class="pk-hint pk-private">' + esc(tr('healthHint')) + '</p>',
                go: { label: tr('save'), fn: () => { if (!ownAdd(true)) return; PE().saveHealth(v.sel, v.list, v.none); saved(); } }, skip: null };
        },
        mbti: () => {
            const d = PE().get(), PS = W.LowiProfileShare, l = lang();
            let test = ''; try { if (!d.mbti && PS && PS.testLink && PS.testUI) { const u = PS.testUI(l); test = '<a class="pk-q2 pk-test" href="' + esc(PS.testLink(l)) + '" target="_blank" rel="noopener noreferrer">' + esc(u.ask) + IC.out + '</a>' + (u.note ? '<p class="pk-hint">' + esc(u.note) + '</p>' : ''); } } catch (e) { test = ''; }
            return { q: tr('typeQ'), s: tr('typeS'),
                body: '<div class="pk-types" role="group" aria-label="' + esc(tr('rType')) + '">' + d.types.map(x => '<button type="button" class="pk-type" data-g="type" data-a="' + esc(x[0]) + '" aria-pressed="' + (d.mbti === x[0]) + '"><b>' + esc(x[0]) + '</b><small>' + esc(loc(x[1])) + '</small></button>').join('') + '</div>' +
                    (d.mbti ? '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="type" data-a="">' + esc(tr('typeRm')) + '</button></div>' : test), go: null, skip: null };
        },
        weight: () => {
            const d = PE().get();
            return { q: tr('weightQ'), s: tr('weightS'),
                body: d.hasWeight ? sw('weight', d.showWeight, tr('weightSw'), tr(d.showWeight ? 'weightOn' : 'weightOff')).replace('data-g="sw"', 'data-g="wsw"') :
                    '<p class="pk-hint pk-need">' + esc(tr('weightNeed')) + '</p><button type="button" class="ld-btn ld-btn--glass ld-btn--block pk-addbig" data-g="wadd">' + IC.plus + '<span>' + esc(tr('weightAdd')) + '</span></button>', go: null, skip: null };
        },
        pub: () => {
            const pp = PP(), my = pp && pp._my ? pp._my() : {}, on = !!(my.on && my.handle);
            return { q: tr('pubQ'), s: tr(on ? 'pubOnS' : 'privLine'),
                body: sw('pubnow', on, tr('privSw'), on && pp.myLink ? String(pp.myLink() || '').replace(/^https:\/\//, '') : tr('pubOffS')).replace('data-g="sw"', 'data-g="pubsw"'), go: null, skip: null };
        },
        /* "Your page" of a saved page: the same box */
        links: () => boxView(),
        /* "Change this link". 25 Dec 2026 ("every tile can have a picture"): ONE row "Picture" with three choices (Choose a
           photo · One of my recipes · No picture), and, for the link that is the page's big tile, the "Small label".
           v.p = the link's own picture, v.m = a recipe photo; one of them at most. Nothing reaches the page before this
           sheet's Save. 25 Dec 2026 ("the editor is the box"): one line under the title says where this link is on the
           page, and three rows do what the list's arrows did, where it is seen: "Move it", "Add something inside", "Put it
           inside another box" (each stores what was typed first: linkApply). */
        link: () => {
            const i = g.sel, x = (g.kit.links || [])[i] || {}, v = g.val, ref = 'l' + i;
            if (v.t == null) { Object.assign(v, { t: x.t || '', u: x.u || '', s: x.s || '', ad: !!x.ad, m: x.p ? '' : x.m || '', p: x.p || '', g: x.g || '' }); dropUp(); g.picOpen = false; }
            const up = g.up && g.up.sel === picKey() ? g.up : null, busy = !!(up && up.state === 'up'), big = isBig(i) || !!x.g, S = slotsNow(), tile = C.tileOf(S, ref);
            const moreBody = g.more ? field({ v: 's', label: tr('lSub'), val: v.s, ph: tr('lSubP'), max: K.LIM.sub, cap: 'sentences' }) + sw('ad', v.ad, tr('adSw'), tr('adS')) : '';
            const plain = !!tile && tile.kind === 'link' && !tile.fix, has = !!(x.c && x.c.length);
            const acts = (C.movable(S, ref) ? actRow('move', ICX.swap, tr('moveIt'), tr('moveItS')) : '') +
                (plain && !has && C.insideRoom(g.kit, i) ? actRow('addin', ICX.type, tr('inAddRow'), tr('inAddRowS')) : '') +
                (C.canInto(S, g.kit, ref) ? actRow('into', ICX.into, tr('into'), tr('intoS')) : '');
            return { q: tr('linkQ'), s: C.whereLine(S, ref, lang()),
                body: field({ v: 't', label: tr('lTitle'), val: v.t, max: K.LIM.title, cap: 'sentences' }) + field({ v: 'u', label: tr('lUrl'), val: v.u, mode: 'url', max: K.LIM.url, enter: 'done' }) +
                    '<div id="pkPicBox">' + picBlock(x) + '</div>' +
                    (big ? field({ v: 'g', label: tr('lTag'), val: v.g, ph: tr('lTagP'), max: K.LIM.tag, cap: 'sentences', count: true, hint: tr('lTagS'), enter: 'done' }) : '') +
                    '<button type="button" class="pk-morebtn" data-g="more" aria-expanded="' + !!g.more + '">' + esc(tr(g.more ? 'less' : 'more')) + (g.more ? IC.up : IC.down) + '</button>' + moreBody +
                    (acts ? '<div class="pk-hrows pe-acts">' + acts + '</div>' : '') +
                    '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="rm" data-i="' + i + '">' + esc(tr('remove')) + '</button></div>',
                go: { label: busy ? tr('picUp') : tr('save'), fn: linkGo, busy }, skip: null };
        },
        /* a network's symbol (an account pasted once): it has its address and nothing else */
        chan: () => {
            const net = g.net, soc = g.kit.social || {}, v = g.val, name = K.socialName(net, lang()); if (v.u == null) v.u = K.socialShow(net, soc[net] || '');
            return { q: tr('chanQ'), s: C.whereLine(slotsNow(), 's:' + net, lang()), focus: '',
                body: field({ v: 'u', label: net === 'website' ? tr('lUrl') : tr('chanL', { s: name }), val: v.u, mode: 'url', max: K.LIM.url, enter: 'done' }) +
                    /* 25 Dec 2026 ("channels change places"): a channel and the website move like a link does */
                    (C.movable(slotsNow(), 's:' + net) ? '<div class="pk-hrows pe-acts">' + actRow('cmove', ICX.swap, tr('moveIt'), tr('moveItS')) + '</div>' : '') +
                    '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="rmsoc" data-a="' + esc(net) + '">' + esc(tr('remove')) + '</button></div>',
                go: { label: tr('save'), fn: chanGo }, skip: null };
        },
        /* one thing inside link g.sel: g.tsel is its place, -1 a new one. The Picture row is the link sheet's own (picBlock).
           25 Dec 2026 ("the editor is the box"): it opens from the opened box. A thing that is there has "Move it" (with a
           neighbour), "Take it out of <name>" and Remove, which asks once in its own row; a new one has the quiet
           "Bring them over from Linktree". */
        thing: () => {
            const c = C.insideOf(g.kit, g.sel), j = g.tsel, fresh = !(j >= 0 && j < c.length), y = fresh ? {} : c[j], v = g.val, box = (g.kit.links || [])[g.sel] || {}, bt = box.t || K.hostOf(box.u);
            if (v.t == null) { Object.assign(v, { t: y.t || '', u: y.u || '', s: y.s || '', ad: !!y.ad, m: y.p ? '' : y.m || '', p: y.p || '' }); dropUp(); g.picOpen = false; }
            const up = g.up && g.up.sel === picKey() ? g.up : null, busy = !!(up && up.state === 'up'), t = y.t || K.hostOf(y.u);
            const moreBody = g.more ? field({ v: 's', label: tr('lSub'), val: v.s, ph: tr('inSubP'), max: K.LIM.sub, cap: 'sentences' }) + sw('ad', v.ad, tr('adSw'), tr('adS')) : '';
            const acts = fresh ? '' : (c.length > 1 ? actRow('tmove', ICX.swap, tr('moveIt'), tr('moveItS')) : '') + actRow('out', ICX.out, tr('out', { t: bt }), tr('outS'));
            const rm = fresh ? '' : g.ask === j ? '<div class="pk-lrow pk-cfrow" role="group" aria-labelledby="pkCfQ"><p class="pk-cfq" id="pkCfQ">' + esc(tr('inAskRm', { t })) + '</p><div class="pk-lacts"><button type="button" class="pk-rm pk-rmyes" data-g="inrmyes">' + esc(tr('remove')) + '</button><button type="button" class="pk-q2 pk-keep" data-g="inkeep">' + esc(tr('inKeep')) + '</button></div></div>' :
                '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="inrm" aria-label="' + esc(tr('removeA', { t })) + '">' + esc(tr('remove')) + '</button></div>';
            return { q: tr(fresh ? 'thingAddQ' : 'thingQ'), s: tr('wIn', { t: bt }), focus: fresh ? 't' : '',
                body: field({ v: 't', label: tr('inName'), val: v.t, ph: tr('inNameP'), max: K.LIM.title, cap: 'sentences' }) + field({ v: 'u', label: tr('lUrl'), val: v.u, ph: tr('inLinkP'), mode: 'url', max: K.LIM.url, enter: 'done' }) +
                    '<div id="pkPicBox">' + picBlock(y) + '</div>' +
                    '<button type="button" class="pk-morebtn" data-g="more" aria-expanded="' + !!g.more + '">' + esc(tr(g.more ? 'less' : 'more')) + (g.more ? IC.up : IC.down) + '</button>' + moreBody +
                    (acts ? '<div class="pk-hrows pe-acts">' + acts + '</div>' : '') + rm,
                go: { label: busy ? tr('picUp') : tr('save'), fn: thingGo, busy },
                skip: fresh && IMPORT_ON && !busy ? { label: tr('inBring'), fn: () => { g.into = { sel: g.sel }; if (!g.ans.src) g.ans.src = 'linktree'; push('paste'); } } : null };
        },
        codes: () => {
            const a = g.kit.codes || [];
            return { q: tr('codesQ'), s: a.length ? tr('codeS') : tr('codesNone'),
                body: (a.length < K.LIM.codes ? '<button type="button" class="ld-btn ld-btn--glass ld-btn--block pk-addbig" data-g="row" data-a="code2">' + IC.plus + '<span>' + esc(tr('codeA')) + '</span></button>' : '<p class="pk-hint">' + esc(tr('codesFull')) + '</p>') +
                    '<div class="pk-lrows">' + a.map((c, i) => '<div class="pk-lrow pk-lrow1">' + thumb('tag') + '<span class="pk-lt"><b>' + esc(c.code) + '</b><small>' + esc(c.brand + (c.note ? ' · ' + c.note : '')) + '</small></span><button type="button" class="pk-rm" data-g="rmcode" data-i="' + i + '" aria-label="' + esc(tr('removeA', { t: c.code })) + '">' + esc(tr('remove')) + '</button></div>').join('') + '</div>', go: null, skip: false };
        },
        mail: () => {
            const c = g.kit.contact || {}, v = g.val; if (v.mail == null) { v.mail = c.email || ''; v.show = !!c.show; }
            return { q: tr('mailQ'), s: tr('mailS'), focus: 'mail', body: field({ v: 'mail', label: tr('gMailL'), val: v.mail, ph: tr('gMailP'), type: 'email', mode: 'email', auto: 'email', max: K.LIM.email, enter: 'done' }) + sw('show', v.show, tr('mailShow')),
                go: { label: tr('save'), fn: () => { const m = String(v.mail || '').trim(); if (m && !K.okMail(m)) return failAt('mail', 'e_mail'); const o = Object.assign({}, g.kit.contact); if (m) { o.email = m; if (v.show) o.show = true; else delete o.show; } else { delete o.email; delete o.show; } g.kit.contact = o; advance('next'); } }, skip: null };
        },
        imp: () => {
            const L = g.kit.legal || {}, form = L.mode === 'form', v = g.val;
            if (v.privacy_url == null) Object.assign(v, { stage: L.stage || '', country: L.country || '', phone: L.phone || '', resp: L.resp || '', privacy_url: L.privacy_url || '', email_show: L.email_show !== false });
            const moreBody = g.more ? (form ? field({ v: 'stage', label: tr('gStage'), val: v.stage, max: K.LIM.stage, cap: 'words' }) + field({ v: 'country', label: tr('gCountry'), val: v.country, max: K.LIM.country, cap: 'words', auto: 'country-name' }) +
                field({ v: 'phone', label: tr('gPhone'), val: v.phone, max: K.LIM.phone, type: 'tel', mode: 'tel', auto: 'tel' }) + field({ v: 'resp', label: tr('gResp'), val: v.resp, max: K.LIM.resp, cap: 'words' }) : '') +
                field({ v: 'privacy_url', label: tr('gPriv'), val: v.privacy_url, mode: 'url', max: K.LIM.url, enter: 'done' }) + (form && L.email ? sw('email_show', v.email_show, tr('gMailShow')) : '') : '';
            return { q: tr('impQ'), s: form ? tr('impIsForm') : tr('impIsLink') + ' ' + K.hostOf(L.url),
                body: '<div class="pk-hrows">' + (form ? '<button type="button" class="pk-hrow" data-g="impsee"><i aria-hidden="true">' + ICX.eye + '</i><span class="pk-lt"><b>' + esc(tr('impSee')) + '</b></span><em aria-hidden="true">' + IC.chev + '</em></button>' : '') +
                    '<button type="button" class="pk-hrow" data-g="row" data-a="hasimp"><i aria-hidden="true">' + IC.pen + '</i><span class="pk-lt"><b>' + esc(tr('impChange')) + '</b></span><em aria-hidden="true">' + IC.chev + '</em></button></div>' +
                    '<button type="button" class="pk-morebtn" data-g="more" aria-expanded="' + !!g.more + '">' + esc(tr(g.more ? 'less' : 'more')) + (g.more ? IC.up : IC.down) + '</button>' + moreBody +
                    '<div class="pk-quietrow"><button type="button" class="pk-rm" data-g="imprm">' + esc(tr('impRemove')) + '</button></div>',
                go: g.more ? { label: tr('save'), fn: impGo } : null, skip: null };
        }
    };
    const formSkip = () => (g.flow ? null : { label: tr('skip'), fn: () => advance('skip') });

    /* ---- the profile's small screens: their pieces ---- */
    function bdayText(b) { try { const d = new Date(b + 'T12:00:00'); if (isNaN(d)) return b; return d.toLocaleDateString(lang() === 'de' ? 'de-DE' : lang() === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long' }); } catch (e) { return b; } }
    function signLine(b) { const z = PE() && PE().signOf(b); return z ? '<span aria-hidden="true">' + esc(z.g) + '</span> ' + esc(loc(z.n)) : esc(tr('bdaySignNone')); }
    /* the chips of Goals / Health notes: the app's own options, then her own entries (a tap on one removes it), then "None of these" */
    function chipsHTML(list, v, none) {
        const o = OE(), l = lang();
        return '<div class="pk-chips" role="group" aria-label="' + esc(tr(v.kind === 'conds' ? 'rHealth' : 'rGoals')) + '">' + list.map(c => '<button type="button" class="pk-chip" data-g="chip" data-a="' + esc(c[0]) + '" aria-pressed="' + (v.sel.indexOf(c[0]) >= 0) + '">' + esc(loc(c[1])) + '</button>').join('') +
            v.list.map(x => '<button type="button" class="pk-chip pk-own" data-g="ownrm" data-a="' + esc(x) + '" aria-label="' + esc(o ? o.tx('rm', l, x) : x) + '"><span>' + esc(x) + '</span>' + ICX.x + '</button>').join('') +
            (none ? '<button type="button" class="pk-chip pk-none" data-g="none" aria-pressed="' + !!(v.none && !v.sel.length && !v.list.length) + '">' + esc(tr('healthNone')) + '</button>' : '') + '</div>';
    }
    function ownRowHTML(kind, v) {
        const o = OE(), l = lang(); if (!o) return '';
        return '<div class="pk-addrow">' + field({ v: 'own', label: tr('ownL'), val: v.own || '', ph: o.tx(kind + 'Ph', l), max: o.LEN || 40, cap: 'sentences', enter: 'done' }) + '<button type="button" class="ld-btn ld-btn--glass pk-addbtn" data-g="ownadd">' + esc(o.tx('add', l)) + '</button></div>';
    }
    /* what she typed becomes a chip (the rules of own-entries.js: six at most, 40 characters, no copies; a listed option is picked
       instead of copied). quiet: on Save, so nothing typed is lost. -> false when it could not be added and she should see why */
    function ownAdd(quiet) {
        const v = g.val, o = OE(), d = PE().get(); if (!o) return true;
        const txt = o.clean(v.own == null ? '' : v.own); if (!txt) { if (!quiet) focusField('own'); return true; }
        const list = v.kind === 'conds' ? d.conds : d.goals, same = list.find(c => loc(c[1]).toLowerCase() === txt.toLowerCase() || String(c[1]).toLowerCase() === txt.toLowerCase());
        if (same) { if (v.sel.indexOf(same[0]) < 0) v.sel.push(same[0]); }
        else { const r = o.add(v.list, txt); if (r.why === 'full') { g.errV = null; g.err = { own: 'e_ownFull' }; paint(true); focusField('own'); return false; } if (r.added) v.list = r.list; }
        if (v.kind === 'conds') v.none = false;
        v.own = ''; g.err = {}; paint(true); if (!quiet) focusField('own'); return true;
    }

    /* ---- "Add a link": the pasted thing shown as it will look ---- */
    /* 25 Dec 2026: under "New Instagram channel" a name ("lena.kocht", "@lena.kocht") is an Instagram name, as it is in the
       channel's own sheet; a link from another network is refused there in words (addGo), never filed somewhere else. */
    const chanNet = () => (g.addNet && g.flow === 'add' ? g.addNet : '');
    function addRaw() { const raw = String(g.val.add || '').trim(), net = chanNet(); if (!net || !raw) return raw; let u = ''; try { u = K.socialUrl(net, raw) || ''; } catch (e) { u = ''; } return u || raw; }
    function lookNow() { return C.look(addRaw(), g.kit, { from: 'paste' }); }
    function addLabel() { const r = lookNow(); return r.as === 'none' && some(g.kit) && !g.flow ? tr('next') : r.as === 'mail' ? tr('addMailBtn') : tr('addBtn'); }
    function prevHTML() {
        const r = lookNow(); if (r.as === 'none' || r.as === 'bad' || r.as === 'full') return '';
        if (chanNet()) { const kn = K.known(addRaw()); if (!kn || kn.i !== chanNet()) return ''; }   /* another network's link is refused here: no preview that says it will be added */
        /* 25 Dec 2026 ("the editor is the box"): an ordinary link says which box it will be (the page's own rule, asked once more) */
        let land = ''; if (r.as === 'link' && !r.ad) { try { const k = C.whereKey(slotsNow().edit.land); land = k ? tr(k) : ''; } catch (e) { land = ''; } }
        const line = whereLine(r) || land;
        if (r.as === 'link') return '<div class="pk-prev">' + thumb(r.icon) + '<div class="pk-prevtx"><label for="pkf_addT">' + esc(tr('addTitleL')) + '</label><input class="ld-field" id="pkf_addT" data-v="addT" type="text" autocapitalize="sentences" autocomplete="off" enterkeyhint="done" maxlength="' + K.LIM.title + '" value="' + esc(g.val.addT != null ? g.val.addT : r.t) + '">' + (line ? '<small>' + esc(line) + '</small>' : '') + '</div></div>';
        return '<div class="pk-prev">' + thumb(r.icon) + '<div class="pk-prevtx"><b>' + esc(r.as === 'legal' ? tc('imprint') : r.as === 'privacy' ? tc('privacy') : r.t) + '</b>' + (line ? '<small>' + esc(line) + '</small>' : '') + '</div></div>';
    }
    /* typing in the field: the preview and the button's word follow, the field keeps its focus */
    function syncAdd() {
        const box = g.ov.querySelector('#pkPrev'), b = g.ov.querySelector('.pk-next'); if (!box) return;
        const r = lookNow(), key = r.as + '|' + (r.u || '') + '|' + (r.icon || '');
        if (box.getAttribute('data-k') !== key) { g.val.addT = null; box.innerHTML = prevHTML(); box.setAttribute('data-k', key); }
        if (b) b.textContent = addLabel();
        const sk = g.ov.querySelector('.pk-gskip'); if (sk && !g.flow) sk.hidden = !!(some(g.kit) && r.as === 'none');
    }
    function addGo() {
        const raw = addRaw(), r0 = lookNow(), net = chanNet();
        if (r0.as === 'none') { if (some(g.kit) && !g.flow) return advance('next'); return failAt('add', 'addNeed'); }
        if (net) { const kn = K.known(raw); if (!kn || kn.i !== net) { g.errV = { s: K.socialName(net, lang()) }; return failAt('add', 'chanBad'); } }
        if (r0.as === 'bad') return failAt('add', 'addBad');
        if (r0.as === 'full') return failAt('add', 'addFull');
        if (r0.as === 'dup') { g.val = {}; g.err = {}; toast(tr('asDup')); paint(); return focusField('add'); }
        const r = C.sort(g.kit, raw, { from: 'paste', t: g.val.addT });
        g.kit = r.kit; g.recent = (g.recent || []).concat([{ icon: r.icon, t: r.as === 'legal' ? tc('imprint') : r.as === 'privacy' ? tc('privacy') : r.t, where: whereLine(r) }]);
        g.val = {}; g.err = {}; live(tr('added'));
        if (g.flow) {
            /* back on the box: the new thing is in view (its box opens) and lights up once */
            if (BOX[g.stack[g.flowBase - 1]]) { g.kit = C.settle(g.kit, { uid: g.uid }); const ref = r.u ? C.refOf(slotsNow(), r.u) : ''; if (ref) { showRef(ref); boxSt().anim = boxSt().open2 || boxSt().open; } }
            endFlow(true); return;
        }
        paint(); focusField('add');
    }
    function codeGo() {
        g.err = {}; const v = g.val, a = need('brand', v.brand), b = need('code', v.code);
        if (!a || !b) { paint(); return focusField(a ? 'code' : 'brand'); }
        const c = { brand: C.cut(v.brand, K.LIM.brand), code: C.cut(v.code, K.LIM.code) }, note = C.cut(v.note, K.LIM.note), raw = String(v.curl || '').trim();
        if (note) c.note = note;
        if (raw) { const u = K.fixUrl(raw); if (!u) return failAt('curl', 'e_url'); c.u = u; }
        g.kit.codes = (g.kit.codes || []).concat([c]); g.val = {}; live(tr('added'));
        if (g.flow) { endFlow(true); return; }
        paint(); focusField('brand');
    }
    /* ---- 25 Dec 2026: the link sheet's ONE row "Picture" ---- */
    /* is link i the page's one big tile? (the first link that is not a network account; K.slots decides, as the page does) */
    function isBig(i) { try { const x = (g.kit.links || [])[i], hi = K.slots(C.finish(g.kit), { l: lang() }).high; return !!x && !!hi && hi.kind === 'link' && C.same(hi.u, x.u); } catch (e) { return i === 0; } }
    /* the Picture row lives on two sheets since 25 Dec 2026: a link's ("link") and a thing's inside a link ("thing"). picKey()
       names the one that is open, so a photo that arrives late never lands on another sheet. */
    const PICV = { link: 1, thing: 1 };
    const picKey = () => (top() === 'thing' ? g.sel + ':' + g.tsel : String(g.sel));
    const picOwner = () => (top() === 'thing' ? C.insideOf(g.kit, g.sel)[g.tsel] : (g.kit.links || [])[g.sel]) || {};
    function dropUp() { const u = g && g.up; if (u && u.url) { try { URL.revokeObjectURL(u.url); } catch (e) { } } if (g) g.up = null; }
    function picBlock(x) {
        const v = g.val, up = g.up && g.up.sel === picKey() ? g.up : null, busy = !!(up && up.state === 'up'), err = up && up.state === 'err' ? up.why : '', meals = myMeals();
        /* what the small preview shows: the photo just chosen (from this phone, while it uploads and after), else the saved picture, else the symbol */
        const local = up && up.url && (busy || err || up.to === v.p) ? up.url : '', pic = local || (K.ownPic(v.p) ? v.p : K.ownPic(v.m) ? v.m : '');
        const mode = busy ? 'up' : v.p ? 'own' : v.m ? 'rec' : 'none', sym = IC[K.iconOf({ k: x.k, u: K.fixUrl(String(v.u || '')) || x.u })] || IC.link;
        /* a network's own link (a channel): its tile on the page is the network's symbol; say where a picture shows */
        const nu = K.fixUrl(String(v.u || '')) || x.u, net = !x.ad && !x.k && !(x.c && x.c.length) ? K.profileOf(nu) : '', netNote = net && net !== 'website' && K.SOCIAL.indexOf(net) >= 0 ? '<p class="pk-hint pk-pnet">' + esc(tr('picNet', { s: K.socialName(net, lang()) })) + '</p>' : '';
        const btn = (a, on, ic, label, more) => '<button type="button" class="pk-pc' + (on ? ' is-on' : '') + '" data-g="' + a + '"' + (busy ? ' disabled' : '') + (more || '') + '><i aria-hidden="true">' + ic + '</i><span>' + esc(label) + '</span>' + (on ? '<em aria-hidden="true">' + IC.check + '</em>' : '') + '</button>';
        const strip = g.picOpen && !busy ? (meals.length ? '<div class="pk-pics" id="pkRecs" role="radiogroup" aria-label="' + esc(tr('picWhich')) + '">' +
            meals.map(m => '<button type="button" class="pk-pic" role="radio" aria-checked="' + (v.m === m.src) + '" data-g="pic" data-a="' + esc(m.src) + '" aria-label="' + esc(tr('picMeal') + (m.title ? ': ' + m.title : '')) + '"><img alt="" loading="lazy" decoding="async" src="' + esc(m.src) + '"></button>').join('') + '</div>' :
            '<p class="pk-hint" id="pkRecs">' + esc(tr('picNoRecipes')) + '</p>') : '';
        return '<div class="pk-f pk-picf' + (err ? ' is-bad' : '') + '" data-at="p"><span class="pk-lab" id="pkPicL">' + esc(tr('lPic')) + '</span>' +
            '<div class="pk-picrow"><i class="pk-pv' + (pic ? ' has-pic' : '') + (busy ? ' is-up' : '') + '" aria-hidden="true">' + sym + (pic ? '<img class="pk-lp" alt="" decoding="async" src="' + esc(pic) + '">' : '') + (busy ? '<b class="pk-ring"></b>' : '') + '</i>' +
            '<div class="pk-pcs" role="group" aria-labelledby="pkPicL" aria-describedby="pkPicS">' + btn('picfile', mode === 'own', ICX.camera, tr('picFile')) + btn('picrec', mode === 'rec', ICX.plate, tr('picRecipe'), ' aria-expanded="' + !!(g.picOpen && !busy) + '" aria-controls="pkRecs"') + btn('picnone', mode === 'none', ICX.nopic, tr('picNone')) + '</div></div>' +
            strip + (err ? '<p class="pk-err" role="alert">' + esc(tr(err)) + '</p>' + (up.blob ? '<button type="button" class="pk-q2 pk-retry" data-g="picretry">' + esc(tr('picRetry')) + '</button>' : '') :
                '<p class="pk-hint pk-pst" id="pkPicS">' + esc(tr(mode === 'up' ? 'picUp' : mode === 'own' ? 'picIsOwn' : mode === 'rec' ? 'picIsRecipe' : 'picIsNone')) + '</p>') + netNote + '</div>';
    }
    /* only the Picture block and the Save button are drawn again, so what was typed in the fields, the focus and the scroll position stay */
    function paintPic(focus) {
        if (!g || !PICV[top()]) return; const box = g.ov.querySelector('#pkPicBox'); if (!box) return;
        box.innerHTML = picBlock(picOwner());
        const busy = !!(g.up && g.up.sel === picKey() && g.up.state === 'up'), b = g.ov.querySelector('.pk-next');
        if (g.cur && g.cur.go) g.cur.go.busy = busy;
        if (b) { b.textContent = tr(busy ? 'picUp' : 'save'); b.disabled = busy; if (busy) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); }
        if (focus) { try { (box.querySelector(focus) || box.querySelector('.pk-pc:not([disabled])')).focus({ preventScroll: true }); } catch (e) { } }
    }
    /* "Choose a photo": the phone's own picker, pictures only */
    function pickPhoto() {
        const me = g, sel = picKey(), inp = D.createElement('input');
        inp.type = 'file'; inp.accept = 'image/*'; inp.className = 'pk-file'; inp.setAttribute('aria-hidden', 'true'); inp.tabIndex = -1;
        inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (f && g === me && PICV[top()] && picKey() === sel) usePhoto(f); });
        try { g.ov.querySelectorAll('.pk-file').forEach(n => n.remove()); } catch (e) { }
        g.ov.appendChild(inp); inp.click();
    }
    const picFail = (why, blob, url) => { if (g.up && g.up.url && g.up.url !== url) dropUp(); g.up = { sel: picKey(), state: 'err', why, blob: blob || null, url: url || '' }; paintPic(blob ? '.pk-retry' : ''); };
    /* the photo is written new on this phone: longest side 800 px at most, on white, JPEG; smaller steps while it is over the limit
       (C.PIC). What leaves the phone is only that new picture: no place, no camera, no file name. */
    function loadImg(file) {
        return new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(url); res(im); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('type')); }; im.src = url; });
    }
    async function shrink(file) {
        const im = await loadImg(file), w = im.naturalWidth, h = im.naturalHeight; if (!(w > 0 && h > 0)) throw new Error('type');
        for (const st of C.PIC.steps) {
            const d = C.picFit(w, h, st[0]), cv = D.createElement('canvas'); cv.width = d.w; cv.height = d.h;
            const cx = cv.getContext('2d'); if (!cx) throw new Error('type');
            cx.fillStyle = '#fff'; cx.fillRect(0, 0, d.w, d.h); cx.drawImage(im, 0, 0, d.w, d.h);
            const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', st[1]));
            if (blob && blob.type === 'image/jpeg' && blob.size > 0 && blob.size <= C.PIC.max) return blob;
        }
        throw new Error('big');
    }
    async function usePhoto(file) {
        const me = g, sel = picKey(), kind = C.picKind(file);
        if (kind !== 'ok') return picFail(kind === 'big' ? 'e_picBig' : 'e_picType');
        dropUp(); const tok = {}; g.up = { sel, state: 'up', tok, url: '' }; g.picOpen = false; paintPic(); live(tr('picUp'));
        let blob = null, why = '';
        try { blob = await shrink(file); } catch (e) { why = e && e.message === 'big' ? 'e_picBig' : 'e_picType'; }
        if (g !== me || !g.up || g.up.tok !== tok) return;
        if (!blob) return picFail(why);
        sendPhoto(blob, URL.createObjectURL(blob));
    }
    /* the upload. The link gets the picture only when OUR storage answered with the address of exactly this file in MY folder. */
    async function sendPhoto(blob, url) {
        const me = g, sel = picKey(), tok = {}; g.up = { sel, state: 'up', tok, blob, url }; paintPic();
        let id = ''; try { id = C.picId(W.crypto.getRandomValues(new Uint8Array(10))); } catch (e) { id = ''; }
        const path = C.picPath(g.uid, id); let r = null;
        if (path) { try { r = await within(io().upload(path, blob), C.PIC.ms); } catch (e) { r = { ok: false, why: 'net' }; } }
        if (g !== me || !g.up || g.up.tok !== tok) return;
        if (!PICV[top()] || picKey() !== sel) { dropUp(); return; }
        if (r && r.ok && C.picIs(r.url, g.uid, path)) { g.val.p = r.url; g.val.m = ''; g.up = { sel, state: 'ok', url, to: r.url }; paintPic('[data-g="picfile"]'); live(tr('picDone')); return; }
        let off = false; try { off = W.navigator.onLine === false; } catch (e) { off = false; }
        picFail(off || (r && r.why === 'net') ? 'e_picNet' : 'e_picUp', blob, url);
    }
    /* a row's or the preview's picture did not load: it is taken out, the symbol under it shows */
    function onPicError(e) { const im = e.target; if (!im || im.tagName !== 'IMG' || !im.classList || !im.classList.contains('pk-lp')) return; const th = im.parentNode; im.remove(); if (th && th.classList) th.classList.remove('has-pic'); }
    /* what was typed on "Change this link" goes into the link. -> false when something is missing (and says where) */
    function linkApply() {
        const v = g.val, i = g.sel, a = (g.kit.links || []).slice(), x = Object.assign({}, a[i]); g.err = {};
        if (g.up && g.up.sel === picKey() && g.up.state === 'up') return false;   /* the photo is still on its way: Save rests */
        if (!need('t', v.t)) { failAt('t', 'e_need'); return false; }
        const u = K.fixUrl(String(v.u || '')); if (!u) { failAt('u', String(v.u || '').trim() ? 'e_url' : 'e_need'); return false; }
        x.t = C.cut(v.t, K.LIM.title); x.u = u; const s = C.cut(v.s, K.LIM.sub); if (s) x.s = s; else delete x.s; if (v.ad) x.ad = true; else delete x.ad;
        /* the picture: the link's own photo, or a recipe photo, or none; never both */
        delete x.p; delete x.m; if (v.p) x.p = v.p; else if (v.m) x.m = v.m;
        const tag = C.cut(v.g, K.LIM.tag); if (tag) x.g = tag; else delete x.g;
        a[i] = x; g.kit.links = a; return true;
    }
    function linkGo() { const n = (g.kit.links || []).length; if (!linkApply()) return; dropUp(); g.kit = C.settle(g.kit, { uid: g.uid }); if ((g.kit.links || []).length !== n && g.box) { g.box.open = ''; g.box.open2 = ''; } endFlow(true); }
    /* a row of "Change this link" that does something with the link on the box: what was typed is stored first, then the box
       is there again and the thing happens on it. a: 'move' | 'into' | 'addin' */
    function linkAct(a) {
        const u0 = String(((g.kit.links || [])[g.sel] || {}).u || ''); if (!linkApply()) return;
        dropUp(); const u = (g.kit.links || [])[g.sel].u; g.kit = C.settle(g.kit, { uid: g.uid });
        /* the link may have changed its place in the list (an address that is a network's account now): find it again */
        const S = slotsNow(), ref = C.refOf(S, u) || C.refOf(S, u0), i = C.linkAt(ref); store(); toBox();
        const b = boxSt();
        if (a === 'addin' && i >= 0 && !C.thingAt(ref)) { g.sel = i; g.tsel = -1; g.ask = -1; b.focus = ref; push('thing'); return; }
        if (a === 'move' && C.movable(S, ref)) { showRef(ref); b.flash = ''; moveOn(ref); }
        else if (a === 'into' && C.canInto(S, g.kit, ref)) { showRef(ref); b.flash = ''; b.mode = 'into'; b.say = ''; b.from = ref; b.fromT = nameOf(ref); b.targets = C.intoTargets(S, g.kit, ref); if (b.open !== 'x:more') { b.open = ''; b.open2 = ''; } }
        paint(true);
    }
    /* a network's symbol: its address */
    function chanGo() {
        const net = g.net, raw = String(g.val.u || '').trim(), name = K.socialName(net, lang()); g.err = {};
        if (!raw) return failAt('u', 'e_need');
        const u = net === 'website' ? K.fixUrl(raw) : K.socialUrl(net, raw); if (!u || !C.chanFits(net, u)) { g.errV = { s: name }; return failAt('u', net === 'website' ? 'e_url' : 'chanBad'); }
        g.kit.social = Object.assign({}, g.kit.social, { [net]: u });
        /* "Move it" on this sheet: what was typed is kept, the box is there again and this one is picked */
        if (g.chanMove) { g.chanMove = false; const ref = 's:' + net; store(); toBox(); if (C.movable(slotsNow(), ref)) { showRef(ref); boxSt().flash = ''; moveOn(ref); } paint(); return; }
        endFlow(true);
    }
    /* what was typed on a thing's sheet goes into the thing. -> its place, or -1 when something is missing (and says where) */
    function thingApply() {
        const v = g.val, i = g.sel, j = g.tsel, c = C.insideOf(g.kit, i), fresh = !(j >= 0 && j < c.length); g.err = {};
        if (g.up && g.up.sel === picKey() && g.up.state === 'up') return -1;
        const r = C.thingOf(v, { fresh }); if (!r.thing) { failAt(r.at, r.why); return -1; }
        if (fresh && !C.insideRoom(g.kit, i)) { failAt('t', C.insideFull(g.kit, i) === 'page' ? 'inPageFull' : 'inFull'); return -1; }
        g.kit = C.setThing(g.kit, i, j, r.thing);
        return fresh ? C.insideOf(g.kit, i).length - 1 : j;
    }
    /* a thing's Save: it is stored now (a saved page: on the server; a draft: on this phone), then the box is there again,
       open, with the thing in view */
    async function thingGo() {
        const me = g, i = g.sel, fresh = !(g.tsel >= 0 && g.tsel < C.insideOf(g.kit, i).length), j = thingApply(); if (j < 0) return;
        if (g.unsaved) saveDraft(); else { const ok = await commit(); if (g !== me) return; if (!ok) return; }
        live(tr(fresh ? 'added' : 'saved')); dropUp(); toBox(); showRef('l' + i + '.' + j); if (fresh) boxSt().anim = boxSt().open2 || boxSt().open; paint(true);
    }
    /* a row of a thing's sheet: 'tmove' (it changes places with a neighbour) | 'out' (it becomes a box of its own again) */
    function thingAct(a) {
        const i = g.sel, j = thingApply(); if (j < 0) return; dropUp();
        if (a === 'out') {
            const before = clone(g.kit), name = nameOf('l' + i + '.' + j), r = C.takeOut(g.kit, i, j);
            if (!r) { toast(tr('addFull')); return; }
            g.kit = r.kit; g.undo = before; store(); toBox(); const b = boxSt(); if (!C.insideOf(g.kit, i).length && b.open === 'l' + i) b.open = '';
            showRef(r.ref); paint(true); undoBar(tr('outDone', { a: name })); return;
        }
        store(); toBox(); const ref = 'l' + i + '.' + j; showRef(ref); boxSt().flash = ''; if (C.movable(slotsNow(), ref)) moveOn(ref);
        paint(true);
    }
    /* the bring-over into a link is over (filed, none wanted): back on the box, that link open */
    function intoDone() { const i = g.sel; toBox(); g.busy = false; const n = C.insideOf(g.kit, i).length; if (n) showRef('l' + i + '.' + (n - 1)); }
    function impGo() {
        const v = g.val, L = Object.assign({}, g.kit.legal); g.err = {};
        const raw = String(v.privacy_url || '').trim(), pu = raw ? K.fixUrl(raw) : ''; if (raw && !pu) return failAt('privacy_url', 'e_url');
        if (L.mode === 'form') { for (const k of ['stage', 'country', 'phone', 'resp']) { const s = C.cut(v[k], K.LIM[k]); if (s) L[k] = s; else delete L[k]; } if (v.email_show === false) L.email_show = false; else delete L.email_show; }
        if (pu) L.privacy_url = pu; else delete L.privacy_url;
        g.kit.legal = L; g.more = false; g.val = {};
        if (g.unsaved) { paint(); toast(tr('saved')); } else commit().then(() => paint());
    }

    /* ---- "Bring my links over" ---- */
    /* the ONE call to our page-import function, for both of its actions: body {url, src} reads the other page (answer with
       `links`), body {pics: [...]} (25 Dec 2026) copies the ticked links' pictures into my folder of our storage (answer with
       `pics`). `list` names the array a good answer must carry; ms: how long the request itself may take. */
    async function importCall(body, list, ms) {
        const cfg = W.LOWI_CFG || {}, x = W.LOWI_CLOUD_X; if (!cfg.url || !x || !x.client) return { ok: false, why: 'off' };
        try {
            const sb = await within(x.client(), 8000), r = await within(sb.auth.getSession(), 8000), s = r && r.data && r.data.session;
            if (!s || !s.access_token) return { ok: false, why: 'off' };
            const res = await within(fetch(String(cfg.url).replace(/\/$/, '') + '/functions/v1/page-import', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token, apikey: cfg.key || '' }, body: JSON.stringify(body) }), ms || 20000);
            let j = null; try { j = await res.json(); } catch (e) { j = null; }
            if (j && j.ok === true && Array.isArray(j[list || 'links'])) return j;
            if (res.status !== 404 && j && j.ok === false && typeof j.why === 'string') return { ok: false, why: j.why };
            return { ok: false, why: 'off' };
        } catch (e) { return { ok: false, why: 'off' }; }
    }
    async function bring() {
        if (g.busy) return; const me = g, src = g.ans.src === 'beacons' ? 'beacons' : 'linktree', raw = String(g.val.imp || '').trim();
        if (!raw) return failAt('imp', 'impEmpty');
        const P = IMP(); if (P && !P.norm(raw, src)) { g.errV = { s: srcName(), p: tr(src === 'beacons' ? 'pasteBeP' : 'pasteLtP') }; return failAt('imp', 'impLink'); }
        g.busy = true; g.err = {}; paint(); live(tr('readingS', { s: srcName() }));
        const r = await importCall({ url: raw, src }, 'links');
        if (g !== me || top() !== 'paste') return;
        g.busy = false;
        if (r.ok) {
            /* 25 Dec 2026: brought over INTO a link (g.into): the same answer, read as things for that link */
            const f = g.into ? C.foundIn(r, g.kit, g.sel) : C.found(r, g.kit);
            if (f.items.length) { g.imp = { items: f.items, over: f.over || 0, off: f.off || {}, room: f.room || 0, src, skipped: +r.picsSkipped > 0 ? Math.floor(+r.picsSkipped) : 0 }; g.err = {}; g.stack.push('found'); paint(); return; }
            return failAt('imp', g.into ? 'inFoundNothing' : 'impBad');
        }
        if (/^(link|notfound|empty|redirect|big)$/.test(r.why)) return failAt('imp', 'impBad');
        if (g.flow) return failAt('imp', r.why === 'limit' ? 'impLimit' : 'impOff');
        g.ans.note = r.why === 'limit' ? 'impLimit' : 'impOff'; advance('skip');
    }

    /* "Add these to my page" (25 Dec 2026: the pictures come along). The ticked LINKS' picture addresses go in ONE call; each
       answer with `to` becomes that link's picture, everything else (a `why`, an error, the hourly limit, no answer within
       25 seconds) means: carry on without that picture. The person is never stopped and never shown a picture error; when
       something was left out, one console line says how many, with no address in it. Her profile photo is not taken over. */
    async function addFound() {
        const im = g.imp; if (!im || g.busy) return; const me = g, P = IMP();
        let ask = []; try { ask = P && P.picUrl ? C.picAsk(im.items, im.off, v => P.picUrl(v, im.src)) : []; } catch (e) { ask = []; }
        let got = { map: {}, asked: ask.length, copied: 0, failed: ask.length };
        if (ask.length) {
            g.busy = true; paint(); live(tr('picsOver'));
            let r = null; try { r = await within(importCall({ pics: ask }, 'pics', C.PIC.ms), C.PIC.ms); } catch (e) { r = null; }
            if (g !== me || g.imp !== im || top() !== 'found') return;
            g.busy = false; got = C.picMap(r, ask, g.uid);
        }
        if (got.failed || im.skipped) { try { console.info('[page] pictures brought over', { asked: got.asked, copied: got.copied, failed: got.failed, skipped: im.skipped || 0 }); } catch (e) { } }
        if (g.into) { g.kit = C.absorbIn(g.kit, g.sel, im.items, im.off, got.map); g.imp = null; intoDone(); if (g.unsaved) saveDraft(); else commit(); live(tr('added')); paint(); return; }
        const n0 = nLinks(g.kit); g.kit = C.absorb(g.kit, im.items, im.off, got.map); g.ans.imported = true; g.imp = null; advance('next');
        /* back on the box (not in the first-time steps, whose next screen counts them): one line says how many came over */
        const nNew = nLinks(g.kit) - n0; if (BOX[top()] && nNew > 0) { const m = tr(nNew === 1 ? 'brought1' : 'broughtN', { n: nNew }); toast(m); live(m); }
    }

    /* ---- saving ---- */
    function showErrors(errors) { const e = (errors || [])[0]; toast(tr(e && C.TX['e_' + e.why] ? 'e_' + e.why : 'notSaved')); }
    /* a saved page: this change goes to the server now. -> true when it is stored */
    function commit() { const me = g; g.q = (g.q || Promise.resolve(true)).then(() => (g === me ? commit1() : false), () => false); return g.q; }
    async function commit1() {
        const me = g, r = K.clean(C.finish(g.kit), { uid: g.uid }), sent = JSON.stringify(r.kit);
        if (!r.ok) { showErrors(r.errors); g.kit = clone(g.server || {}); paint(); return false; }
        if (sent === JSON.stringify(g.server || {})) return true;
        let res = null; try { res = await rpc('page_kit_set', { p_kit: r.kit }); } catch (e) { res = null; }
        if (g !== me) return false;
        if (res && res.ok) {
            g.server = K.clean(res.kit).kit;
            /* taps made while this was on its way stay: the next save carries them */
            if (JSON.stringify(K.clean(C.finish(g.kit), { uid: g.uid }).kit) === sent) g.kit = clone(g.server);
            try { W.LowiProfilePage.kitSaved(clone(g.server)); } catch (e) { }
            live(tr('saved')); return true;
        }
        if (res && res.why) showErrors([res]); else toast(tr('notSaved'));
        g.kit = clone(g.server || {}); paint(); return false;
    }
    /* the guide's ONE save, on its last screen */
    async function saveAll() {
        if (g.busy) return; const me = g, r = K.clean(C.finish(g.kit), { uid: g.uid });
        if (!r.ok) { showErrors(r.errors); return; }
        g.busy = true; paint(true);
        let res = null, err = null; try { res = await rpc('page_kit_set', { p_kit: r.kit }); } catch (e) { err = e; }
        if (g !== me) return; g.busy = false;
        if (!(res && res.ok)) { if (res && res.why) showErrors([res]); else toast(tr(io().missingFn && io().missingFn(err) ? 'soon' : 'notSaved')); paint(true); return; }
        const saved = K.clean(res.kit).kit; g.server = saved; g.kit = clone(saved); g.unsaved = false; dropDraft();
        if (g.pub && g.handle) { try { const p = await rpc('page_set', { p_on: true, p_handle: null }); if (p && p.ok) { g.on = true; try { W.LowiProfilePage.setMine(p); } catch (e) { } } } catch (e) { } }
        try { W.LowiProfilePage.kitSaved(clone(saved)); } catch (e) { }
        toast(tr('saved')); seePage();
    }
    /* out of the guide and onto my own page */
    function seePage() {
        const R = W.LowiR2, ov = g.ov, uid = g.uid || meId(); g.leaving = true;
        try { R.back(ov); } catch (e) { }
        setTimeout(() => { try { const PP = W.LowiProfilePage, t = R.top && R.top(); if (PP && !(t && t.classList && t.classList.contains('pp-ov') && t.querySelector('.pp-page[data-uid="' + uid + '"]'))) PP.open(uid); } catch (e) { } }, 380);
    }

    /* ---- remove, with Undo instead of a question ---- */
    function removeWith(change) {
        const before = clone(g.kit); change(); g.undo = before;
        if (g.unsaved) saveDraft(); else commit();
        paint(BOX[top()]); undoBar();
    }
    function undoBar(msg) {
        let bar = g.ov.querySelector('.pk-undo'); if (bar) bar.remove();
        bar = D.createElement('div'); bar.className = 'pk-undo'; bar.setAttribute('role', 'status');
        bar.innerHTML = '<span>' + esc(msg || tr('removed')) + '</span><button type="button" data-g="undo">' + esc(tr('undo')) + '</button>';
        g.ov.appendChild(bar); bars(); clearTimeout(g.undoT); const me = g; g.undoT = setTimeout(() => { if (g === me) { g.undo = null; } bar.remove(); if (g === me) bars(); }, 7000);
    }
    function live(m) { let n = D.getElementById('pkLive'); if (!n) { n = D.createElement('div'); n.id = 'pkLive'; n.className = 'pk-live'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); D.body.appendChild(n); } n.textContent = ''; setTimeout(() => { n.textContent = m; }, 30); }

    /* ---- drawing one screen ---- */
    function paint(keep) {
        if (!g || !g.ov) return; const box = g.ov.querySelector('.pk-edit'); if (!box) return;
        const v = top(), onBoxV = !!BOX[v];
        let y = 0; try { y = keep ? g.ov.querySelector('.r2-sh').scrollTop : onBoxV ? boxSt().y : 0; } catch (e) { y = 0; }
        /* "Your page" uses the screen it has (a tablet's column, a computer's two panes); every other screen is the phone column */
        if (!onBoxV) g.ov.classList.remove('pe-wide', 'pe-lg', 'pe-two');
        const d = (VIEW[v] || VIEW.list)(), step = guided() ? C.VIEWS[v] : 0;
        const note = g.ans.note && v === 'add' ? '<p class="pk-note" role="status">' + esc(tr(g.ans.note)) + '</p>' : g.resumed ? '<p class="pk-note" role="status">' + esc(tr('resumed')) + '</p>' : '';
        g.resumed = false;
        /* a small screen opened on its own (from a chip on my page, from Your details) still has its worded Back: it closes the screen */
        const canBack = g.stack.length > 1 || (v !== 'list' && v !== 'wait' && (!!LOCAL[v] || v === 'links'));
        box.innerHTML = '<div class="pk-g" data-view="' + v + '">' +
            '<div class="pk-gbody">' + note + '<h2 class="pk-q" id="pkQ" tabindex="-1">' + esc(d.q) + '</h2>' + (d.s ? '<p class="pk-qs">' + esc(d.s) + '</p>' : '') + d.body + '</div>' +
            '<div class="pk-gfoot' + (d.foot ? ' pe-foot' : '') + '">' + (d.foot || '') + (!d.foot && d.go ? '<button type="button" class="ld-btn ld-btn--primary ld-btn--block pk-next" data-g="next"' + (d.go.busy ? ' disabled aria-busy="true"' : '') + '>' + esc(d.go.label) + '</button>' : '') +
            (!d.foot && (canBack || d.skip) ? '<div class="pk-grow">' + (canBack ? '<button type="button" class="pk-gback" data-g="back">' + IC.back + '<span>' + esc(tr('back')) + '</span></button>' : '<span></span>') + (d.skip ? '<button type="button" class="pk-gskip" data-g="skip"' + (d.skip.hidden ? ' hidden' : '') + '>' + esc(d.skip.label) + '</button>' : '') + '</div>' : '') + '</div></div>';
        g.cur = d; bars();
        /* "Step 2 of 5" sits beside the round Back, outside the part that scrolls */
        let bar = g.ov.querySelector(':scope > .pk-gtop');
        if (step) { if (!bar) { bar = D.createElement('div'); bar.className = 'pk-gtop'; bar.setAttribute('data-noi18n', ''); bar.innerHTML = '<span class="pk-gstep"></span><i class="pk-gbar" aria-hidden="true"><b></b></i>'; g.ov.appendChild(bar); } const off = IMPORT_ON ? 0 : 1; bar.firstChild.textContent = tr('step', { n: step - off, m: C.STEPS - off }); bar.querySelector('b').style.width = Math.round((step - off) / (C.STEPS - off) * 100) + '%'; }
        else if (bar) bar.remove();
        /* "See my page" sits beside the round Back on the list, outside the part that scrolls (it costs the list no row) */
        let see = g.ov.querySelector(':scope > .pk-see');
        if (v === 'list' && g.page === 'ok' && !g.unsaved) { if (!see) { see = D.createElement('button'); see.type = 'button'; see.className = 'pk-see'; see.setAttribute('data-g', 'row'); see.setAttribute('data-a', 'see'); see.setAttribute('data-noi18n', ''); g.ov.appendChild(see); } see.innerHTML = '<span>' + esc(tr('hSee')) + '</span>' + IC.chev; }
        else if (see) see.remove();
        /* "Move" sits beside the round Back on "Your page", outside the part that scrolls: always in view */
        let mv = g.ov.querySelector(':scope > .pe-move');
        if (onBoxV && d.canMove && boxSt().mode !== 'into') { const on = boxSt().mode === 'move'; if (!mv) { mv = D.createElement('button'); mv.type = 'button'; mv.className = 'pe-move'; mv.setAttribute('data-g', 'pemove'); mv.setAttribute('data-noi18n', ''); g.ov.appendChild(mv); } mv.setAttribute('aria-pressed', String(on)); mv.innerHTML = ICX.swap + '<span>' + esc(tr(on ? 'moveDone' : 'move')) + '</span>'; }
        else if (mv) mv.remove();
        g.ov.classList.toggle('pe-hasmove', !!(onBoxV && d.canMove));
        /* "Step 5 of 5" ends where Move begins, whatever the language makes of the word */
        try { if (mv && mv.isConnected) g.ov.style.setProperty('--pe-movew', mv.offsetWidth + 'px'); } catch (e) { }
        const late = onBoxV ? afterBox() : null;
        try { g.ov.querySelector('.r2-sh').setAttribute('aria-label', d.q || tr('listQ')); g.ov.querySelector('.r2-sh').scrollTop = y; } catch (e) { }
        const focused = late ? late() : false;
        if (keep) return;   /* a repaint in place (a chip, a switch): the scroll position stays, the focus is the caller's */
        if (v === 'add') { const p = g.ov.querySelector('#pkPrev'), r = lookNow(); if (p) p.setAttribute('data-k', r.as + '|' + (r.u || '') + '|' + (r.icon || '')); }
        saveDraft();
        /* where the keyboard focus goes: the one field of the screen, else the question (so a screen reader reads it) */
        if (focused) return;
        try { const f = !g.busy && d.focus && !Object.keys(g.err).length ? g.ov.querySelector('[data-at="' + d.focus + '"] input, [data-at="' + d.focus + '"] textarea') : null; if (f) f.focus({ preventScroll: true }); else if (!Object.keys(g.err).length) g.ov.querySelector('#pkQ').focus({ preventScroll: true }); } catch (e) { }
    }
    /* Back: one screen back. On the first screen the page closes; the draft stays on this phone. */
    function back() {
        if (!g || g.leaving) return true;
        /* on "Your page" Back is ONE step too: out of Move, then the open box closes, then the screen before */
        if (boxBack()) return false;
        if (g.stack.length <= 1) return true;
        if (g.busy) g.busy = false;
        dropUp(); g.picOpen = false; g.ask = -1;
        if (BOX[top()]) g.box = null;
        g.stack.pop(); g.err = {}; g.val = {}; g.more = false;
        if (top() === 'found' && !g.imp) g.stack.pop();
        if (g.into && g.stack.indexOf('paste') < 0) g.into = null;
        restore();
        /* a flow left by Back forgets what its fields wrote into the page. "Change this link" writes nothing before its Save (its
           fields are a scratch copy), and what "What is inside?" stored is stored: nothing to forget there. */
        if (g.flow && g.stack.length <= g.flowBase) { const was = g.flow; g.flow = ''; g.keep = []; if (!g.unsaved && was !== 'link' && was !== 'chan' && was !== 'add') g.kit = clone(g.server || {}); }
        paint(); return false;
    }
    function onClick(e) {
        /* "Your page": a tap on the box (25 Dec 2026). Nothing on it is a link that leaves. */
        const pe = g && e.target.closest ? e.target.closest('[data-pe]') : null; if (pe && BOX[top()]) { e.preventDefault(); onBox(pe); return; }
        const b = e.target.closest && e.target.closest('[data-g]'); if (!b || !g || b.disabled) return;
        e.preventDefault();
        const a = b.getAttribute('data-g'), arg = b.getAttribute('data-a'), i = +b.getAttribute('data-i'), d = g.cur || {};
        if (a === 'next') { if (d.go && !d.go.busy) d.go.fn(); }
        else if (a === 'skip') { if (d.skip) d.skip.fn(); }
        else if (a === 'filled') filledAnswer(arg, b);
        else if (a === 'back') { if (back() === true) shut(); }
        else if (a === 'pick') { if (d.pick) d.pick(arg); }
        else if (a === 'tick') { const im = g.imp; if (!im || g.busy) return;
            /* into a link: only as many ticks as still fit; one more is refused in one line */
            if (g.into && im.off[arg] && im.items.filter(it => !im.off[it.id]).length >= im.room) { toast(tr('inFoundFull')); live(tr('inFoundFull')); return; }
            im.off[arg] = !im.off[arg]; const on = !im.off[arg]; b.setAttribute('aria-checked', String(on)); const box = b.querySelector('.pk-box'); if (box) box.innerHTML = on ? ICX.boxOn : ICX.box; }
        else if (a === 'ex') { g.kit.bio = tr(C.BIO_EX[+arg]); paint(); try { const f = g.ov.querySelector('[data-f="bio"]'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } catch (x) { } }
        else if (a === 'more') { g.more = !g.more; paint(); try { g.ov.querySelector('.pk-morebtn').focus(); } catch (x) { } }
        else if (a === 'sw') { if (arg === 'pub') g.pub = !g.pub; else g.val[arg] = !g.val[arg]; b.setAttribute('aria-checked', String(arg === 'pub' ? g.pub : !!g.val[arg])); }
        else if (a === 'row') {
            if (LOCAL[arg] && arg !== 'list') push(arg);
            else if (arg === 'extras') push('extras');
            else if (arg === 'guide') startGuide();
            else if (arg === 'retry') { g.page = 'wait'; paint(); load(); }
            else if (arg === 'settings') { shut(); setTimeout(() => { try { W.LowiCommunityMe.open(); } catch (x) { } }, 300); }
            else if (arg === 'bio') startFlow('bio'); else if (arg === 'links') { g.box = null; push('links'); } else if (arg === 'codes') push('codes'); else if (arg === 'mail') startFlow('mail');
            else if (arg === 'legal') { if (K.hasLegal(g.kit)) push('imp'); else startFlow('hasimp'); } else if (arg === 'hasimp') startFlow('hasimp');
            else if (arg === 'import') { if (!g.ans.src) g.ans.src = 'linktree'; startFlow('paste'); } else if (arg === 'add') { g.recent = []; g.addNet = ''; startFlow('add'); } else if (arg === 'code2') startFlow('code2');
            else if (arg === 'see') seePage();
        }
        /* ---- 25 Dec 2026, "the editor is the box": Move, and the rows of a link's and a thing's sheet ---- */
        else if (a === 'pemove') { const bx = boxSt(); if (bx.mode === 'move') { bx.mode = ''; bx.from = ''; bx.fromT = ''; bx.say = ''; } else moveOn(''); paint(true); try { g.ov.querySelector('.pe-move').focus({ preventScroll: true }); } catch (x) { } }
        else if (a === 'pedone') { boxBack(); try { (g.ov.querySelector('.pe-move') || g.ov.querySelector('#pkQ')).focus({ preventScroll: true }); } catch (x) { } }
        else if (a === 'act') { if (arg === 'cmove') { g.chanMove = true; chanGo(); g.chanMove = false; } else if (arg === 'tmove' || arg === 'out') thingAct(arg); else linkAct(arg); }
        /* a thing inside a link: Remove asks once, in its own row */
        else if (a === 'inrm') { g.ask = g.tsel; paint(true); try { g.ov.querySelector('.pk-rmyes').focus({ preventScroll: true }); } catch (x) { } }
        else if (a === 'inkeep') { g.ask = -1; paint(true); try { g.ov.querySelector('[data-g="inrm"]').focus({ preventScroll: true }); } catch (x) { } }
        else if (a === 'inrmyes') { const bi = g.sel; g.ask = -1; g.kit = C.dropThing(g.kit, bi, g.tsel); store(); live(tr('removed')); dropUp(); toBox(); boxSt().focus = 'l' + bi; paint(true); }
        else if (a === 'rm') {
            const wasLink = top() === 'link'; if (wasLink) { dropUp(); g.flow = ''; g.stack.length = Math.max(1, g.flowBase); g.val = {}; }
            /* the boxes after it move up one place: the open one stays the open one */
            if (g.box) { const sh = r => { const k = C.linkAt(r); return k < 0 ? r : k === i ? '' : k > i ? 'l' + (k - 1) : r; }; g.box.open = sh(g.box.open); g.box.open2 = g.box.open ? sh(g.box.open2) : ''; }
            removeWith(() => { g.kit.links = (g.kit.links || []).filter((_, k) => k !== i); });
        }
        else if (a === 'rmsoc') { if (top() === 'chan') { g.flow = ''; g.stack.length = Math.max(1, g.flowBase); g.val = {}; } removeWith(() => { const s = Object.assign({}, g.kit.social); delete s[arg]; g.kit.social = s; }); }
        else if (a === 'rmcode') removeWith(() => { g.kit.codes = (g.kit.codes || []).filter((_, k) => k !== i); });
        else if (a === 'imprm') { g.stack.pop(); removeWith(() => { g.kit.legal = Object.assign({}, g.kit.legal, { mode: 'none' }); }); }
        else if (a === 'impsee') { try { PK().legal(C.finish(g.kit), myName(), b); } catch (x) { } }
        else if (a === 'undo') { if (!g.undo) return; g.kit = g.undo; g.undo = null; const bar = g.ov.querySelector('.pk-undo'); if (bar) bar.remove(); bars(); if (g.unsaved) saveDraft(); else commit(); paint(BOX[top()]); if (BOX[top()]) { try { g.ov.querySelector('#pkQ').focus({ preventScroll: true }); } catch (x) { } } }
        else if (a === 'pic') { if (!K.MEAL_RE.test(arg || '')) return; g.val.m = arg; g.val.p = ''; dropUp(); paintPic('.pk-pic[aria-checked="true"]'); }
        else if (a === 'picfile') pickPhoto();
        else if (a === 'picrec') { g.picOpen = !g.picOpen; if (g.up && g.up.state === 'err') dropUp(); paintPic('[data-g="picrec"]'); }
        else if (a === 'picnone') { g.val.p = ''; g.val.m = ''; g.picOpen = false; dropUp(); paintPic('[data-g="picnone"]'); }
        else if (a === 'picretry') { const u = g.up; if (u && u.blob) sendPhoto(u.blob, u.url); }
        else if (a === 'retry') load();
        /* ---- the profile's small screens ---- */
        else if (a === 'photo') { const me = g; PE().photo(() => { mine(); if (g === me && top() === 'me') paint(true); }); }
        else if (a === 'nophoto') { PE().dropPhoto(); toast(tr('mePhotoGone')); mine(); paint(true); }
        else if (a === 'chip') { const v = g.val, k = v.sel.indexOf(arg); if (k >= 0) v.sel.splice(k, 1); else { v.sel.push(arg); v.none = false; } b.setAttribute('aria-pressed', String(k < 0)); const n = g.ov.querySelector('.pk-none'); if (n) n.setAttribute('aria-pressed', String(!!(v.none && !v.sel.length && !v.list.length))); }
        else if (a === 'none') { const v = g.val; v.none = !(b.getAttribute('aria-pressed') === 'true'); if (v.none) { v.sel = []; v.list = []; } paint(true); try { g.ov.querySelector('.pk-none').focus({ preventScroll: true }); } catch (x) { } }
        else if (a === 'ownrm') { const v = g.val; v.list = v.list.filter(x => x !== arg); paint(true); focusField('own'); }
        else if (a === 'ownadd') ownAdd(false);
        else if (a === 'type') { PE().setMbti(arg || ''); live(tr('saved')); mine(); leave(); }
        else if (a === 'wsw' || a === 'wadd') {
            if (a === 'wadd') { try { PP().openWeight(true); } catch (x) { } return; }
            PE().toggleWeight(); paint(true); try { g.ov.querySelector('[data-g="wsw"]').focus({ preventScroll: true }); } catch (x) { }
        }
        else if (a === 'pubsw') { const me = g; b.disabled = true; Promise.resolve(PP().pubToggle()).then(() => { if (g === me && top() === 'pub') paint(true); }, () => { if (g === me) paint(true); }); }
    }
    function onInput(e) {
        const el = e.target, f = el && el.getAttribute && el.getAttribute('data-f'), v = el && el.getAttribute && el.getAttribute('data-v'); if (!g || (!f && !v)) return;
        if (f) { set(g.kit, f, el.value); saveDraft(); } else g.val[v] = el.value;
        const at = f || v, c = g.ov.querySelector('[data-count="' + at + '"]'); if (c) c.textContent = K.len(el.value);
        if (g.err[at]) { delete g.err[at]; const box = el.closest('.pk-f'); if (box) { box.classList.remove('is-bad'); const p = box.querySelector('.pk-err'); if (p) p.remove(); el.removeAttribute('aria-invalid'); } }
        if (v === 'add') syncAdd();
        if (v === 'bday') { const n = g.ov.querySelector('#pkSign'); if (n) n.innerHTML = signLine(el.value); }
        if (v === 'brand' || v === 'code') { const d = (VIEW.code2)(), b = g.ov.querySelector('.pk-next'), sk = g.ov.querySelector('.pk-gskip'); g.cur = d; if (b) b.textContent = d.go.label; if (sk) sk.hidden = !d.skip || !!d.skip.hidden; }
    }

    /* ---- opening ---- */
    /* the guide starts (the list's one filled button, or my empty page's prompt): a draft goes on where she stopped */
    function startGuide() {
        g.started = true; g.flow = '';
        const base = g.stack.indexOf('list') >= 0 ? ['list'] : [], d = readDraft(g.uid);
        let st = [FIRST()];
        if (d) { g.kit = d.kit; g.ans = d.ans; st = (IMPORT_ON ? d.stack : d.stack.filter(v => v !== 'have' && v !== 'paste' && v !== 'found')); if (!st.length) st = [FIRST()]; g.resumed = st.length > 1; }
        g.stack = base.concat(st); g.err = {}; g.val = {}; paint();
    }
    /* the note about links the team brought over: "Looks good" / "Make my page public" (the note goes, the switch opens) / "Take them out again" */
    async function filledAnswer(arg, b) {
        const me = g; if (!me.filled || me.filled.busy) return; me.filled.busy = true; b.disabled = true; let r = null;
        try { r = await rpc('page_fill_answer', { p_keep: arg !== 'out' }); } catch (e) { r = null; }
        if (g !== me) return;
        if (!r || (r.ok !== true && !r.why)) { me.filled.busy = false; b.disabled = false; toast(tr('notSaved')); return; }
        me.filled = null;
        if (arg === 'out') { if (r.ok) { toast(tr('fillGone')); try { PP().kitSaved && PP().kitSaved(r.kit || {}); } catch (e) { } } me.page = 'wait'; me.want = 'list'; me.stack = ['list']; paint(); load(); return; }
        if (arg === 'pub') { push('pub'); return; }
        paint(true);
    }
    /* the page's own things: my kit, and whether the page is public. The list does not wait for it. */
    async function load() {
        const me = g; let r = null, err = null;
        /* did the team put links here for this person? Asked at the same time; no answer (an older server, no network) = no note */
        const filled = (async () => { try { const f = await within(rpc('page_fill_me'), 4000); return f && typeof f === 'object' && !Array.isArray(f) ? { n: +f.n || 0, undo: !!f.undo } : null; } catch (e) { return null; } })();
        try { r = await rpc('page_kit_me'); if (!r || typeof r !== 'object') throw new Error('old'); } catch (e) { err = e; }
        if (g !== me) return;
        const local = !!LOCAL[g.want];
        if (err) {
            const gone = (io().missingFn && io().missingFn(err)) || /old/.test(String(err && err.message));
            if (gone) { PK().status && PK().status('no'); g.page = 'none'; } else g.page = 'err';
            if (!local) {
                if (gone) { toast(tr('soon')); shut(); return; }
                const box = g.ov.querySelector('.pk-edit');
                if (box) box.innerHTML = '<div class="pk-g"><div class="pk-gbody"><h2 class="pk-q">' + esc(tr('title')) + '</h2><p class="pk-qs pk-loaderr" role="alert">' + esc(tr('loadErr')) + '</p></div><div class="pk-gfoot"><button type="button" class="ld-btn ld-btn--primary ld-btn--block" data-g="retry">' + esc(tr('retry')) + '</button></div></div>';
                return;
            }
            if (top() === 'list') paint(true);
            return;
        }
        PK().status && PK().status('yes');
        const kit = C.tidy(K.clean(r.kit).kit); g.on = !!r.on;
        try { const m = await within(rpc('page_me'), 6000); if (g !== me) return; if (m && typeof m === 'object') { g.handle = m.handle || ''; g.on = !!m.on; } } catch (e) { }
        try { const pp = PP(); if (pp && pp.loadMine) await within(pp.loadMine(), 6000); } catch (e) { }
        if (g !== me) return;
        me.filled = await filled;
        if (g !== me) return;
        g.page = 'ok';
        if (!K.empty(kit)) { g.server = kit; g.kit = clone(kit); g.unsaved = false; dropDraft(); } else { g.server = null; g.kit = {}; g.unsaved = true; }
        if (local) { if (top() === 'list') paint(true); return; }
        /* a way in that meant the page ("My page", "Edit my links", the prompt on my empty page) */
        if (g.unsaved) { g.stack = []; startGuide(); return; }
        g.stack = [g.want === 'links' ? 'links' : 'list']; paint();
    }
    function open(o) {
        const R = W.LowiR2; if (!R || !R.sheet) return null;
        const want = o && typeof o.view === 'string' && o.view ? o.view : 'list', local = !!LOCAL[want];
        if (local && want !== 'pub' && !PE()) return null;
        if (!local && !meId()) { toast(tr('signIn')); return null; }
        if (g && g.ov && g.ov.isConnected) return g.ov;
        if (!local && PK().status && PK().status() === 'no') { toast(tr('soon')); return null; }
        const signed = !!meId() && !(PK().status && PK().status() === 'no');
        const me = { ov: null, uid: meId(), want, page: signed ? 'wait' : 'none', started: false, kit: {}, server: null, unsaved: true, stack: [local ? want : 'wait'], ans: { src: '', imported: false, note: '' }, err: {}, val: {}, more: false, flow: '', flowBase: 0, on: null, handle: '', pub: false, imp: null, busy: false, recent: [], undo: null, keep: [], tsel: -1, ask: -1, into: null, box: null, B: null, net: '', addNet: '' };
        const vv = () => {
            try {
                const V = W.visualViewport, h = V ? V.height : W.innerHeight, typing = !!D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName) && me.ov.contains(D.activeElement);
                me.ov.classList.toggle('pk-typing', h < 480 && typing);
                /* the keyboard takes the lower part of the screen: the page ends where the keyboard begins, so the field and the button stay in view */
                if (V && h < W.innerHeight - 60) { me.ov.style.setProperty('--pk-h', Math.round(h) + 'px'); me.ov.style.setProperty('height', Math.round(h) + 'px', 'important'); me.ov.style.setProperty('top', Math.round(V.offsetTop) + 'px', 'important'); me.ov.style.setProperty('bottom', 'auto', 'important'); }
                else { me.ov.style.removeProperty('--pk-h'); me.ov.style.removeProperty('height'); me.ov.style.removeProperty('top'); me.ov.style.removeProperty('bottom'); }
            } catch (e) { }
        };
        /* the screen was turned or resized: "Your page" is laid out again for the screen it has now (not while someone types) */
        let rsT = 0; const rs = () => { clearTimeout(rsT); rsT = setTimeout(() => { if (g === me && !g.leaving && BOX[top()] && !(D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName))) paint(true); }, 160); };
        const ov = R.sheet('<div class="pk-edit" data-noi18n data-sfx="none"></div>', { cls: 'pk-ed-ov pp-more-ov',
            onClose: () => { if (g === me) { clearTimeout(me.undoT); g = null; } clearTimeout(rsT); try { W.removeEventListener('resize', rs); } catch (e) { } try { W.visualViewport && W.visualViewport.removeEventListener('resize', vv); W.visualViewport && W.visualViewport.removeEventListener('scroll', vv); } catch (e) { } },
            guard: () => (g === me ? back() : true) });
        if (!ov) return null;
        me.ov = ov; g = me;
        try { ov.setAttribute('data-rda', 'skip'); ov.querySelector('.r2-sh').setAttribute('aria-label', tr('listQ')); } catch (e) { }
        ov.addEventListener('click', onClick); ov.addEventListener('input', onInput); ov.addEventListener('error', onPicError, true);
        ov.addEventListener('keydown', e => {
            if (e.key !== 'Enter' || !e.target || e.target.tagName !== 'INPUT' || !g || g !== me) return; e.preventDefault();
            if (e.target.getAttribute('data-v') === 'own') { ownAdd(false); return; }   /* her own goal or note: Enter adds it, Save stays a tap */
            const d = g.cur || {}; if (d.go && !d.go.busy) d.go.fn();
        });
        ov.addEventListener('focusin', () => { vv(); }); ov.addEventListener('focusout', () => setTimeout(vv, 60));
        try { W.addEventListener('resize', rs); } catch (e) { }
        try { W.visualViewport && W.visualViewport.addEventListener('resize', vv); W.visualViewport && W.visualViewport.addEventListener('scroll', vv); } catch (e) { }
        paint();
        if (me.page === 'wait') load();
        return ov;
    }
    /* something the list shows changed elsewhere (the page was switched on, a weigh-in): the open list or switch screen follows */
    function refresh() { if (g && g.ov && g.ov.isConnected && !g.leaving && (top() === 'list' || top() === 'pub' || top() === 'weight')) paint(true); }
    try { W.addEventListener('lowi:body-weighin', () => setTimeout(() => { mine(); refresh(); }, 80)); } catch (e) { }

    W.LowiPageGuide = { open, refresh, _g: () => g };
})(typeof window !== 'undefined' ? window : globalThis);
