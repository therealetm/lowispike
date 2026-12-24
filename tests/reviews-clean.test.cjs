'use strict';
/* 9 Dec 2026 (Emmanuel: "the whole feedback section doesn't even work. The voice note didn't work ... some of them I rejected, and it
   still stayed there. Now it has a big approve button ... I want to be able to delete those ones ... Even the back button doesn't
   work ... I actually don't want any pop-ups anymore"; and about the ask: "make them understand that the feedback is for the app in
   general. It's not a complaint ... This is a review that's going to go public ... like a Google review"; "5 minutes after someone has
   entered the app ... and only once ... If they click later, then obviously you do the later thing").
   What these tests hold: the owner's inbox is one page with a Back that is wired once; a rejected review leaves Waiting and has no
   Approve; Delete removes a review for good (or as far as the server allows, and never shows it again); voice notes play in the
   app's own player; the ask says what a public review is and where complaints go, in three languages, and comes 5 minutes in, once. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const C = require('../feedback-core.js');
const A = require('../review-ask.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const UI = read('feedback.js'), CSS = read('feedback.css'), ASK = read('review-ask.js'), ACSS = read('review-ask.css');
const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222';
const MEDIA = 'https://example.supabase.co/storage/v1/object/public/media/';

/* ---------- owner inbox: lists ---------- */
test('a review is waiting, on the website or rejected; a rejected one never counts as waiting', () => {
    assert.equal(C.reviewState({ hidden: false, approved: false }), 'wait');
    assert.equal(C.reviewState({ hidden: false, approved: true }), 'live');
    assert.equal(C.reviewState({ hidden: true, approved: false }), 'rej');
    assert.equal(C.reviewState({ hidden: true, approved: true }), 'rej', 'taken off the website');
    assert.deepEqual(C.reviewCounts([{ approved: true }, {}, { hidden: true }, { hidden: true, approved: true }]), { wait: 1, live: 1, rej: 2 });
});

test('a rejected review that its writer changed afterwards waits again (the owner sees the new one)', () => {
    const at = '2026-12-09T10:00:00Z', marks = { [U1]: { at } };
    assert.equal(C.reviewState({ user_id: U1, hidden: true, updated_at: at }, marks), 'rej');
    assert.equal(C.reviewState({ user_id: U1, hidden: true, updated_at: '2026-12-09T10:00:01Z' }, marks), 'rej', 'the reject itself is not a change');
    assert.equal(C.reviewState({ user_id: U1, hidden: true, updated_at: '2026-12-10T08:00:00Z' }, marks), 'wait');
    assert.equal(C.reviewState({ user_id: U2, hidden: true, updated_at: '2026-12-10T08:00:00Z' }, marks), 'rej', 'no mark on this phone: stays rejected');
    assert.equal(C.reviewNewer({ updated_at: 'nonsense' }, at), false);
});

test('the Reviews tab shows one list at a time; Rejected has no Approve, only Back to waiting and Delete', () => {
    assert.match(UI, /const v = R\.rows\.filter\(x => rvState\(x\) === R\.filter\);/);
    assert.match(UI, /\[\['wait', r\.wait\], \['live', r\.live\], \['rej', r\.rejL\]\]/);
    const row = UI.slice(UI.indexOf('function revRow(x)'), UI.indexOf('function paintRv()'));
    assert.match(row, /st === 'wait' \? '<button type="button" class="fbk-btn fbk-pri" data-rv="ok"/, 'Approve only while waiting');
    assert.equal((row.match(/data-rv="ok"/g) || []).length, 1);
    assert.match(row, /'<button type="button" class="fbk-btn" data-rv="wait"' \+ off \+ '>' \+ esc\(r\.toWait\)/);
    assert.match(row, /class="fbk-btn fbk-rvdel" data-rv="del"/, 'Delete on every review');
    assert.match(UI, /if \(a === 'del' && !b\.classList\.contains\('armed'\)\) \{ armDel\(b\); return; \}/, 'two taps');
    assert.match(UI, /R = \{ rows: \[\], filter: 'wait'/, 'opens on Waiting');
});

/* ---------- delete ---------- */
function fakeSb(o) {
    o = o || {};
    const log = [];
    return { log,
        from: t => ({ delete: () => ({ eq: (c, v) => ({ select: async cols => { log.push(['delete', t, c, v, cols]); if (o.rowErr) return { data: null, error: o.rowErr }; return { data: o.rowKept ? [] : [{ user_id: v }], error: null }; } }) }) }),
        storage: { from: b => ({ remove: async ps => { log.push(['remove', b, ps.slice()]); if (o.fileErr) return { data: null, error: o.fileErr }; return { data: o.fileKept ? [] : ps.map(name => ({ name })), error: null }; } }) } };
}
test('the voice file of a review: only that person\'s own review-*.ext in the media bucket', () => {
    assert.equal(C.reviewFile(MEDIA + U1 + '/review-1765000000000.m4a', U1), U1 + '/review-1765000000000.m4a');
    assert.equal(C.reviewFile(MEDIA + U1 + '/review-1765000000000.webm?x=1', U1), U1 + '/review-1765000000000.webm');
    assert.equal(C.reviewFile(MEDIA + U1 + '/review-1765000000000.m4a', U2), null, 'another person\'s folder');
    assert.equal(C.reviewFile(MEDIA + U1 + '/avatar.jpg', U1), null);
    assert.equal(C.reviewFile(MEDIA + U1 + '/../' + U2 + '/review-1765000000000.m4a', U1), null);
    assert.equal(C.reviewFile(null, U1), null);
});
test('delete for good: the row first (counted from what the server returned), then its voice file', async () => {
    const sb = fakeSb(), r = await C.removeReview(sb, { user_id: U1, voice_url: MEDIA + U1 + '/review-1765000000000.m4a' });
    assert.deepEqual(r, { ok: true, file: 'gone', path: U1 + '/review-1765000000000.m4a' });
    assert.deepEqual(sb.log[0], ['delete', 'app_reviews', 'user_id', U1, 'user_id']);
    assert.deepEqual(sb.log[1], ['remove', 'media', [U1 + '/review-1765000000000.m4a']]);
    const t = fakeSb(), r2 = await C.removeReview(t, { user_id: U2, voice_url: null });
    assert.deepEqual(r2, { ok: true, file: 'none', path: null }); assert.equal(t.log.length, 1, 'a text review has no file call');
});
test('no delete right yet: nothing is reported as gone and the file is not touched', async () => {
    for (const o of [{ rowErr: { code: '42501', message: 'permission denied for table app_reviews' } }, { rowKept: true }]) {
        const sb = fakeSb(o), r = await C.removeReview(sb, { user_id: U1, voice_url: MEDIA + U1 + '/review-1765000000000.m4a' });
        assert.equal(r.ok, false); assert.equal(r.why, 'denied'); assert.ok(!sb.log.some(x => x[0] === 'remove'));
    }
    assert.equal((await C.removeReview(null, { user_id: U1 })).why, 'offline');
    const kept = await C.removeReview(fakeSb({ fileKept: true }), { user_id: U1, voice_url: MEDIA + U1 + '/review-1765000000000.m4a' });
    assert.equal(kept.ok, true); assert.equal(kept.file, 'kept', 'the row is gone, the file is remembered for another try');
});
test('where the server refuses, the review is taken off the website, leaves the inbox for good and is deleted later by itself', () => {
    assert.match(UI, /else if \(res\.why === 'denied' \|\| res\.why === 'missing'\) \{/);
    assert.match(UI, /update\(\{ hidden: true \}\)\.eq\('user_id', uid\)\.select\('user_id,updated_at'\)/);
    assert.match(UI, /mark\(uid, \{ del: 1, at: u\.data\[0\]\.updated_at/);
    const load = UI.slice(UI.indexOf('async function loadReviews()'), UI.indexOf('function revRow(x)'));
    assert.match(load, /if \(!k \|\| !k\.del\) \{ keep\.push\(x\); continue; \}/);
    assert.match(load, /if \(C\.reviewNewer\(x, k\.at\)\) \{ delete m\[x\.user_id\]; changed = true; keep\.push\(x\); continue; \}/, 'a new review from that person shows again');
    assert.match(load, /res = await C\.removeReview\(c, x\)/, 'the delete is tried again each time the inbox loads');
    for (const l of ['en', 'de', 'es']) assert.match(UI.slice(UI.indexOf('    const RV = {')), new RegExp(l + ': \\{ tabFb: [^\\n]*\\n(?:[^\\n]*\\n){0,6}?\\s+delLocal: \'[^\\n]*app_reviews_delete_20261209\\.sql'), l);
});
test('server proposal: the owner (nobody else) may delete reviews and their voice files; a changed rejected review waits again', () => {
    const s = read('supabase/proposals/app_reviews_delete_20261209.sql');
    assert.match(s, /grant delete on public\.app_reviews to authenticated;/);
    assert.match(read('supabase/proposals/app_reviews_20261123.sql'), /create policy app_reviews_owner_all on public\.app_reviews for all to authenticated using \(public\.is_app_owner\(\)\)/, 'the only policy that covers delete is the owner\'s');
    assert.match(s, /create policy "owner deletes review voice notes" on storage\.objects for delete to authenticated\s+using \(bucket_id = 'media' and public\.is_app_owner\(\) and name ~ '\^\[0-9a-f-\]\{36\}\/review-/);
    assert.match(s, /new\.approved := false; new\.approved_at := null; new\.hidden := false;/);
    assert.match(s, /else new\.approved := old\.approved; new\.approved_at := old\.approved_at; new\.hidden := old\.hidden; end if;/, 'a member still cannot unhide by a no-op update');
    assert.match(read('TICKETS.md'), /app_reviews_delete_20261209\.sql/);
});

/* ---------- the page and Back ---------- */
test('Send feedback and the inbox are full pages: no dimmed backdrop, no panel sliding up; Back is wired once, in the shell', () => {
    assert.match(UI, /o\.className = 'fbk-ov fbk-page ' \+ cls;/);
    assert.match(UI, /class="fbk-x fbk-back" data-fbk="close" data-bx aria-label="' \+ esc\(BACK\[lang\(\)\] \|\| BACK\.en\)/);
    assert.match(UI, /o\.addEventListener\('click', e => \{ const b = e\.target\.closest\('\[data-fbk="close"\]'\); if \(b && o\.contains\(b\)\) closeShell\(false\); \}\);/);
    assert.doesNotMatch(UI, /a === 'close'/, 'no page handles close a second time (a declined "leave?" would ask twice)');
    assert.doesNotMatch(UI, /document\.addEventListener\('click'/, 'tabs are handled on the page itself');
    assert.doesNotMatch(CSS, /fbk-up|translateY\(40px\)|align-items: flex-end/, 'nothing slides up');
    assert.match(CSS, /\.fbk-ov \{[^}]*position: fixed; inset: 0;[^}]*flex-direction: column;/);
    assert.match(CSS, /\.fbk-head > \.fbk-x\.lw-bx-src \{ visibility: hidden; \}/, 'the round Back takes its place, the title does not jump');
    assert.match(read('bottom-close.js'), /\[data-close\],\[data-bx\]'/, 'bottom-close.js presses a [data-bx] button');
    for (const w of ['Zur\\u00fcck', 'Atr\\u00e1s']) assert.ok(UI.includes(w), w);
});

/* ---------- voice notes ---------- */
test('voice notes play in the app\'s own player: started in the tap, sound session on auto, length never shown as 00:00', () => {
    assert.doesNotMatch(UI.slice(UI.indexOf('OWNER INBOX')), /<audio controls/, 'no browser player in the inbox');
    assert.match(UI, /\(u\(r\.voice_path\) \? playerHTML\(u\(r\.voice_path\), r\.voice_secs, rv\(\)\.play\) : ''\)/);
    assert.match(UI, /\(x\.voice_url \? playerHTML\(x\.voice_url, 0, r\.play\) : ''\)/);
    const tp = UI.slice(UI.indexOf('function togglePlay(box)'), UI.indexOf('/* ---------- page shell'));
    assert.ok(tp.indexOf('PL.held = micHold();') > 0 && tp.indexOf('PL.held = micHold();') < tp.indexOf('pr = a.play()'), 'audio session before play');
    assert.doesNotMatch(tp, /await /, 'play() runs inside the tap');
    assert.match(UI, /a\.onerror = \(\) => \{ if \(PL\.a === a\) playFail\(\); \};/);
    assert.equal(C.voiceLen(Infinity, 28), 28); assert.equal(C.voiceLen(NaN, 0), 0); assert.equal(C.voiceLen(17.2, 0), 17.2); assert.equal(C.voiceLen(undefined, '12'), 12);
    for (const l of ['en', 'de', 'es']) assert.match(UI.slice(UI.indexOf('    const RV = {')), new RegExp(l + ': \\{ tabFb: [^\\n]*\\n(?:[^\\n]*\\n){0,7}?\\s+playFail: \''), l);
    assert.match(ASK, /const MS = W\.LowiMicSession; if \(MS && !playSess\) \{ try \{ MS\.begin\(\); playSess = true; \}/, 'the review form plays its voice note the same way');
});

/* ---------- the new ask ---------- */
test('the ask comes 5 minutes in, never at the start, once; only Later asks again, 3 days on', () => {
    assert.equal(A.ASK_AFTER, 5 * 60 * 1000);
    assert.match(ASK, /if \(D\.visibilityState === 'visible'\) openMs \+= Math\.min\(6000, Math\.max\(0, now - lastT\)\); lastT = now;\n\s+if \(openMs < ASK_AFTER\) return;/);
    assert.doesNotMatch(ASK, /setTimeout\(\(\) => \{ tick\(\)/, 'no ask 12 seconds after opening any more');
    const now = 1.8e12, day = 864e5;
    assert.equal(A.due({}, now, false), true);
    assert.equal(A.due({ shown: now - 10 * day }, now, false), false, 'shown once and not answered with Later: never again');
    assert.equal(A.due({ shown: now - 10 * day, later: now - 10 * day + 5000 }, now, false), true, 'Later asks again');
    assert.equal(A.due({ shown: now - day, later: now - day + 5000 }, now, false), false, 'but not before 3 days');
    assert.equal(A.due({ shown: now - 10 * day, later: now - 10 * day + 5000, never: 1 }, now, false), false);
    assert.equal(A.due({ done: 1 }, now, true), false);
    assert.equal(A.due({ shown: now - 2 * day }, now, true), true, 'an unsent review reminds');
    /* 24 Dec 2026 (Emmanuel: "Remove all these random notifications and pop-ups"): the ask is off (review-ask.js ASK_OFF = true), so
       the card is never drawn and "shown" is never written; the rules above are kept for the day the switch is turned back. */
    assert.match(ASK, /if \(ASK_OFF \|\| card\) return; asked = true; put\(\{ shown: Date\.now\(\) \}\);/);
    assert.equal(A.ASK_OFF, true);
    assert.match(ASK, /async function tick\(\) \{\n    if \(ASK_OFF\) return;/);
    assert.match(ASK, /if \(!ASK_OFF\) setInterval\(tick, 5000\);/);
    assert.match(ASK, /p\.remove\(\); if \(!st\(\)\.done\) put\(\{ later: Date\.now\(\) \}\); \}/, 'leaving the form unsent = Later');
});
test('the old ask is withdrawn: new state and draft keys, the old draft is dropped, only a review sent since counts', () => {
    assert.equal(A.KEY, 'lowi.review.v3'); assert.equal(A.OLD, 'lowi.review.v2'); assert.equal(A.DKEY, 'lowi.review.draft3');
    assert.match(ASK, /if \(localStorage\.getItem\(OLD_DRAFT\) != null\) \{ localStorage\.removeItem\(OLD_DRAFT\); dropBlob\(\); \}/);
    assert.equal(A.isNew({ updated_at: '2026-12-08T20:00:00Z' }), false, 'a review written for the old ask does not stop the new one');
    assert.equal(A.isNew({ updated_at: '2026-12-10T08:00:00Z' }), true);
    assert.equal(A.isNew(null), false);
    assert.match(ASK, /if \(r && r\.data && isNew\(r\.data\) && page && !hasDraft\(\)\) \{ had = r\.data;/, 'old words are never put back into the form');
    assert.match(ASK, /const paid = \(\) => !!\(\(jget\(OLD\) \|\| \{\}\)\.done\);/); assert.match(ASK, /\(xp \? '<span class="rva-xp">\+' \+ REVIEW_XP/, 'no second XP promise');
});
test('the words: a public review of the app as a whole, like a Google review; complaints and wishes go to Feedback, and where that is', () => {
    const need = { en: [/public review/i, /Google review/, /as a whole/, /website/, /decide to join/, /Feedback/, /Settings › Send feedback/],
        de: [/öffentliche Bewertung/i, /Google-Bewertung/, /insgesamt/, /Webseite/, /mitmachen/, /Feedback/, /Einstellungen › Feedback senden/],
        es: [/reseña pública/i, /reseña de Google/, /en general/, /web/, /se unen/, /Comentarios/, /Ajustes › Enviar comentarios/] };
    const settings = read('home-settings-sleep-v2.js');
    for (const l of ['en', 'de', 'es']) {
        const t = A.TX[l], all = [t.title, A.SAY[l], t.notHere, t.fb, t.fbWhere, t.h, t.lead].join(' ');
        for (const re of need[l]) assert.match(all, re, l + ' ' + re);
        assert.ok(A.SAY[l].length <= 190, l + ': the card text stays short');
        assert.ok(t.notHere.length <= 70 && t.fbWhere.length <= 60, l + ': one short line each');
        assert.doesNotMatch(all + t.ph + t.s2, /could be better|besser sein könnte|podría mejorar|needs your support|braucht deine Unterstützung|necesita tu apoyo/, l + ': nothing that invites a complaint or reads like a private note');
        const row = t.fbWhere.split('› ')[1].replace(/\.$/, '');
        assert.ok(settings.includes("feedback: '" + row.replace(/ñ/g, '\\u00f1') + "'") || settings.includes("feedback: '" + row + "'"), l + ': the row is really called "' + row + '" in Settings');
        for (const k of Object.keys(A.TX.en)) assert.ok(typeof t[k] === 'string' && t[k], l + '.' + k);
    }
    assert.match(ASK, /if \(e\.target\.closest\('\[data-rv-fb\]'\)\) \{ closeCard\(\); put\(\{ later: Date\.now\(\) \}\); openFeedback\(\); return; \}/, 'the line is a button that opens Feedback');
    assert.match(ASK, /if \(e\.target\.closest\('\[data-rv-fb\]'\)\) \{ close\(\); openFeedback\(\); return; \}/);
    assert.match(ASK, /box\.innerHTML = '<p class="rvp-lead">' \+ esc\(t\('lead'\)\) \+ '<\/p>' \+ fbLine\(\) \+/, 'on the form it stands before the first question');
});
test('the review form is a page with Back top-left; the card fades in and does not slide', () => {
    assert.match(ASK, /class="rvp-back" data-rvp="close" data-bx aria-label="' \+ esc\(t\('backL'\)\)/);
    assert.doesNotMatch(ASK, /class="rvp-x"/);
    assert.match(ACSS, /@keyframes rvaIn\{from\{opacity:0\}to\{opacity:1\}\}\n/);
    assert.match(ACSS, /\.rvp-head>\.rvp-back\.lw-bx-src\{visibility:hidden\}/);
    assert.match(ASK, /function quiet\(\) \{ return !D\.querySelector\('[^']*\.fbk-ov[^']*'\); \}/, 'never over the feedback pages');
});
test('no real names or review texts in the code, tests or docs of this change', () => {
    for (const f of ['feedback.js', 'feedback-core.js', 'review-ask.js', 'tests/reviews-clean.test.cjs', 'supabase/proposals/app_reviews_delete_20261209.sql'])
        assert.doesNotMatch(read(f), new RegExp(['Ant' + 'je', 'Boa' + 'teng', 'Eleo' + 'nora', 'Zugriff auf mein ' + 'Handy'].join('|')), f);
});
