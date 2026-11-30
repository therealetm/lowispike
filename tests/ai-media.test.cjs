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

test('who pays: the owner is free, everyone else spends a credit per picture, a failed picture gives it back; nobody can give themselves credits', () => {
    assert.match(FN, /if \(!me\.owner\) \{ if \(!\(await pay\(me\.uid, 1\)\)\) return out\(req, 402, \{ error: "credits" \}\); paid = 1; \}/);
    assert.match(FN, /await refund\(me\.uid, paid\);/);
    assert.match(SQL, /revoke all on function public\.ai_credit_take\(uuid, integer\) from public, anon, authenticated;/);
    assert.match(SQL, /revoke all on function public\.ai_credit_give\(uuid, integer\) from public, anon, authenticated;/);
    assert.match(SQL, /create policy ai_credits_read on public\.ai_credits for select to authenticated using \(uid = auth\.uid\(\)\);/);
    assert.doesNotMatch(SQL, /for (insert|update|all) to authenticated/);
});

test('pictures: a 9:16 photo of the same person, the plate filling up step by step from the meal photo, the person taking a bite', () => {
    assert.match(FN, /kind === "me"/); assert.match(FN, /imageConfig: \{ aspectRatio: "9:16" \}/);
    assert.match(FN, /Show the plate with ONLY these parts on it: /);
    assert.match(FN, /takes a happy first bite of the meal/);
    assert.match(FN, /if \(r\.status === 429\) throw new Error\(\/quota\|billing\/i\.test/, 'Google billing off says so');
    assert.match(UI, /noQuota: \['AI pictures are not switched on yet: Google needs billing turned on/);
});

test('the phone builds the food video (picture to picture, push-in and a pop, the bite last and longest) and never uploads it', () => {
    assert.match(UI, /return i === ims\.length - 1 \? \(bite \? 2\.6 : 2\.0\) : 1\.1;/);
    assert.match(UI, /new MediaRecorder\(cv\.captureStream\(30\), \{mimeType: mt, videoBitsPerSecond: 8e6\}\)/);
    assert.match(UI, /var FK = 'lowi\.ai\.faces';/, 'your face photos stay on this phone');
    assert.match(read('studio/accounts.js'), /data-acc="food"/);
    assert.match(read('studio/spoken.js'), /if \(k === 'aiphoto'\) return W\.StudioAiMedia\.openMe\(\{onUse:/);
    assert.match(read('studio/index.html'), /<script src="ai-media\.js\?v=\d+"><\/script>/);
});
