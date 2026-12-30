'use strict';
/* 30 Nov 2026, Emmanuel: "I want my own Higgsfield ... turn that photo into a generated video of themselves cooking their food ... it cuts
   to a plate ... each food appearing ... picture to picture ... ends with the person taking a bite" and "generate ... the image of me
   sitting in the car ... always slightly different clothes" and "ideally I wouldn't carry the cost. They would carry the cost". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const FN = read('supabase/functions/ai-media/index.ts'), UI = read('studio/ai-media.js'), SQL = read('supabase/proposals/ai_credits_20261130.sql');

test('who pays: nobody pays the app; a picture is made on the person\'s own marketplace key or by their own assistant; nobody can give themselves credits', () => {
    /* rewritten 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"). Before: the owner was free and everyone else spent
       1 credit a picture on the app's own key (`const cost = way.own || me.owner ? 0 : RC.picCredits(way.provider); ... pay(...)`). The
       function takes nothing now; what is left of credits is giving back what an old job still held. */
    assert.doesNotMatch(FN, /ai_credit_take|const cost = |\bpay\(/); assert.match(FN, /async function refund\(uid: string, n: number\)/);
    assert.match(FN, /return out\(req, 200, \{ ok: true, owner: me\.owner, credits: \(r && r\[0\] && r\[0\]\.credits\) \|\| 0, picture: 0, video: 0 \}\);/);
    assert.match(SQL, /revoke all on function public\.ai_credit_take\(uuid, integer\) from public, anon, authenticated;/);
    assert.match(SQL, /revoke all on function public\.ai_credit_give\(uuid, integer\) from public, anon, authenticated;/);
    assert.match(SQL, /create policy ai_credits_read on public\.ai_credits for select to authenticated using \(uid = auth\.uid\(\)\);/);
    assert.doesNotMatch(SQL, /for (insert|update|all) to authenticated/);
});

test('pictures: a 9:16 photo of the same person, the plate filling up step by step from the meal photo, the person taking a bite', () => {
    assert.match(FN, /kind === "me"/); assert.match(FN, /Vertical 9:16 phone selfie for a talking video/); assert.match(FN, /Food photo, top-down or 45 degrees, vertical 9:16/);
    /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the shape 9:16 is asked for in the words and in the marketplace's own
       field; before it was Google's imageConfig, and Google's refusal (billing off) had its own sentences for the owner. */
    assert.equal(require('../studio/remix-core.js').falImageInput('a picture', ['QUJD']).aspect_ratio, '9:16'); assert.doesNotMatch(FN, /imageConfig|billing \? "no_quota"/);
    assert.match(FN, /Show the plate with ONLY these parts on it: /);
    assert.match(FN, /takes a happy first bite of the meal/);
    assert.match(UI, /offAll: \['AI pictures are not switched on yet\. Nothing was taken\.', 'KI-Bilder sind noch nicht eingeschaltet\. Es wurde nichts abgezogen\.', 'Las imágenes con IA aún no están activadas\. No se cobró nada\.'\]/);
    assert.match(UI, /S\.toast\(\/\^\(not_configured\|no_quota\|no_model\)\$\/\.test\(m\) \? t\('offAll'\) :/, 'one sentence for everybody, the owner too'); assert.doesNotMatch(UI, /Google needs billing/);
});

test('the phone builds the food video (picture to picture, push-in and a pop, the bite last and longest) and never uploads it', () => {
    assert.match(UI, /return i === ims\.length - 1 \? \(bite \? 2\.6 : 2\.0\) : 1\.1;/);
    assert.match(UI, /new MediaRecorder\(cv\.captureStream\(30\), \{mimeType: mt, videoBitsPerSecond: 8e6\}\)/);
    assert.match(UI, /var FK = 'lowi\.ai\.faces';/, 'your face photos stay on this phone');
    /* changed 30 Nov 2026: the Studio profile looks like Instagram / TikTok (highlights row, create sheet, icon tabs) */
    /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the round Food button is a row of the ☰ menu */
    /* changed 10 Dec 2026 (owner message 13: one Studio screen, DECISIONS.md "10 Dec 2026: the Studio is one screen"): no ☰ menu; the food video is a row of the AI pictures page */
    const hm = read('studio/home.js'); assert.match(hm, /row\('pfood', 'food', t\('pFood'\), t\('pFoodS'\)\)/); assert.match(hm, /if \(k === 'pfood'\) return W\.StudioAiMedia && W\.StudioAiMedia\.openFood\(\);/);
    /* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the Spoken picture tools left with the old Spoken screen (Save picture → Save all); "Pictures of me" is a row of the AI pictures page */
    assert.doesNotMatch(read('studio/spoken.js'), /data-sp="aiphoto"/); /* 30 Dec 2026: "Pictures of me" and "Buy credits" were the app's own maker, which is gone, so their rows are gone too (they opened a page that could not make anything). Before: row('pme', ...) */ assert.doesNotMatch(hm, /row\('(pme|pcred)'/);
    assert.match(read('studio/index.html'), /<script src="ai-media\.js\?v=\d+"><\/script>/);
});

/* 30 Nov 2026 (later), Emmanuel: "It's a web app ... for the rest of the questions ... You tell me": Google Veo through the same key for
   video, Stripe for credit packs (50 / 120 / 260 credits for 4.99 / 9.99 / 19.99 EUR), a picture 1 credit, an 8 s video 20. */
test('AI video: started on the server, fetched only by who started it, a failed one gives back what it held', () => {
    /* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): started at the marketplace on the person's own key only. Before: VIDEO_PRICE = 20 credits and Google's predictLongRunning. */
    assert.doesNotMatch(FN, /VIDEO_PRICE|predictLongRunning/); assert.match(FN, /await fetch\("https:\/\/queue\.fal\.run\/" \+ m\.fal!\.app, \{ method: "POST"/);
    assert.match(FN, /if \(!job \|\| job\.uid !== me\.uid\) return out\(req, 404, \{ error: "not_found" \}\);/);
    assert.match(FN, /await refund\(job\.uid, job\.paid\);/);
    assert.match(read('supabase/proposals/ai_jobs_20261130.sql'), /alter table public\.ai_jobs enable row level security;   -- no policies/);
    assert.match(UI, /if \(k === 'vmove' \|\| k === 'vtalk'\)/);
});

test('Stripe: the price lives on the server, the webhook checks Stripe\'s signature and adds each paid checkout once', () => {
    const PK = read('supabase/functions/_shared/packs.ts'), BUY = read('supabase/functions/credits-buy/index.ts'), WH = read('supabase/functions/stripe-webhook/index.ts'), SQ = read('supabase/proposals/ai_jobs_20261130.sql');
    assert.match(PK, /s: \{ credits: 50, cents: 499/); assert.match(PK, /m: \{ credits: 120, cents: 999/); assert.match(PK, /l: \{ credits: 260, cents: 1999/);
    assert.match(BUY, /const pack = PACKS\[String\(b\.pack \|\| ""\)\]; if \(!pack\) return out\(req, 400, \{ error: "bad_pack" \}\);/, 'the phone only names the pack');
    assert.match(WH, /const want = await hmac\(secret, t \+ "\." \+ body\); if \(!v1s\.some\(\(v\) => same\(v, want\)\)\) return new Response\("signature", \{ status: 400 \}\);/);
    assert.match(WH, /if \(s\.payment_status !== "paid"\) return new Response\("ok"\);/);
    assert.match(SQ, /exception when unique_violation then return false;/, 'the same checkout twice adds nothing');
    assert.match(SQ, /revoke all on function public\.credit_purchase_apply\(text, uuid, integer, integer, text\) from public, anon, authenticated;/);
    assert.doesNotMatch(BUY + WH, /sk_(live|test)_[A-Za-z0-9]/, 'no Stripe key in the code');
});
