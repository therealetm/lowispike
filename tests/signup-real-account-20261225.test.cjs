'use strict';
/* 25 Dec 2026 (Emmanuel: "Remove the guards. ... I approve you to remove it."): the owner prepares pages for creators, also with
   the help of an automated browser. An account that signs up with an e-mail and a password is a real account: the sign-up clears
   the guest's test mark (lowi_test). What stays, on purpose: a GUEST made by an automated browser is still marked, so a check
   script never lands on the Ranking again (26 Oct 2026, tests/ranking-week-reset.test.cjs). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('signing up turns a guest into a real account: the test mark is cleared', () => {
    const at = html.indexOf('async function doSignup(form){');
    assert.ok(at > 0);
    const body = html.slice(at, html.indexOf('async function doSignin(form){', at));
    assert.match(body, /updateUser\(\{ email: em, password: pw, data: \{ name, lowi_test: false \} \}\)/);
    /* a brand-new sign-up never carried the mark */
    assert.match(body, /signUp\(\{ email: em, password: pw, options: \{ data: \{ name \} \} \}\)/);
});

test('a guest made by an automated browser is still marked as a test account', () => {
    assert.match(html, /function lowiAnonOpts\(\)\{ try \{ return navigator\.webdriver === true \? \{options:\{data:\{lowi_test:true\}\}\} : undefined; \}/);
});

test('the server takes the mark from the account itself on every profile write', () => {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'proposals', 'bot_flag_20261023.sql'), 'utf8');
    assert.match(sql, /new\.test:=public\.lowi_is_test\(new\.id\)/);
    assert.match(sql, /raw_user_meta_data->>'lowi_test'\)='true'/);
});
