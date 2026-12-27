'use strict';
/* 25 Dec 2026, the same evening as "the editor is the box". Emmanuel: "Always fix the things you might trip over. Always."
   The rough edges that were only reported after the editor went live, fixed:
   - a message ("Not saved...") and the Undo bar lay OVER the row above the button: the foot now grows and they sit on it;
   - the visitor's "Get started" pill lay over the step bar and over "Move" in the editor: it is hidden there;
   - "New Instagram channel" filed a TikTok link under TikTok and read a name as a website: a name is that network's name,
     another network's link is refused in words;
   - links brought over from the box came without a word: one line says how many.
   Fixture people only; every address ends in .example. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const K = require('../page-kit-core.js');
const C = require('../page-guide-core.js');
const guide = code(read('page-guide.js')), kcss = code(read('page-kit.css')), door = code(read('one-door.css'));

test('the owner\'s rule is written down for the next agent', () => {
    const a = read('AGENTS.md');
    assert.match(a, /## Fix what you would warn about \(Emmanuel, 25 Dec 2026\)/);
    assert.match(a, /Always fix the things you might trip over\. Always\./);
});

test('a message and the Undo bar sit on the foot: the foot grows, no row is covered', () => {
    assert.match(guide, /function bars\(\)/);
    /* both bars are stacked from just above the button, and the foot is told how much room they take */
    assert.match(guide, /':scope > \.pk-undo'\), ov\.querySelector\(':scope > \.pk-msg\.on'\)/);
    assert.match(guide, /setProperty\('--pk-bars'/);
    assert.match(kcss, /\.pk-ed-ov \.pk-gfoot \{ padding-top: calc\(16px \+ var\(--pk-bars, 0px\)\); \}/);
    assert.match(kcss, /\.pk-ed-ov\.pk-typing \.pk-gfoot \{[^}]*padding-top: calc\(8px \+ var\(--pk-bars, 0px\)\)/);
    /* shown, hidden, the Undo bar's end and every repaint measure again */
    assert.ok((guide.match(/\bbars\(\)/g) || []).length >= 7, 'bars() runs where a bar appears, goes, and after a repaint');
    assert.match(guide, /g\.cur = d; bars\(\);/);
    /* the old way (a bar floating a fixed distance over the foot) is gone */
    assert.doesNotMatch(guide, /footH\(\)/);
});

test('the visitor\'s pill is not in the page editor', () => {
    /* changed 27 Dec 2026 (door-fit): the pill is gone from the app altogether, so there is nothing left to hide in the editor */
    assert.doesNotMatch(door, /#odPill|\.od-pill/);
    assert.doesNotMatch(read('one-door.js'), /mountPill|createElement\('button'\)/);
});

test('"New Instagram channel": a name is an Instagram name, another network is refused in words', () => {
    assert.match(guide, /const chanNet = \(\) => \(g\.addNet && g\.flow === 'add' \? g\.addNet : ''\)/);
    assert.match(guide, /function addRaw\(\)[^\n]*K\.socialUrl\(net, raw\)/);
    assert.match(guide, /function lookNow\(\) \{ return C\.look\(addRaw\(\)/);
    assert.match(guide, /if \(net\) \{ const kn = K\.known\(raw\); if \(!kn \|\| kn\.i !== net\) \{ g\.errV = \{ s: K\.socialName\(net, lang\(\)\) \}; return failAt\('add', 'chanBad'\); \} \}/);
    /* the field asks for that network's name or link, without the Instagram example under a TikTok title */
    assert.match(guide, /label: chanNet\(\) \? tr\('chanL', \{ s: K\.socialName\(chanNet\(\), lang\(\)\) \}\) : tr\('addL'\)/);
    assert.match(guide, /ph: chanNet\(\) \? '' : tr\('addP'\)/);
    /* what the rule rests on */
    assert.equal(K.socialUrl('instagram', '@lena.kocht'), 'https://www.instagram.com/lena.kocht');
    assert.equal(K.known(K.socialUrl('instagram', 'lena.kocht')).i, 'instagram');
    assert.equal(K.known(K.socialUrl('instagram', 'tiktok.com/@lena')).i, 'tiktok');
    for (const l of ['en', 'de', 'es']) assert.match(C.t('chanBad', l, { s: 'Instagram' }), /Instagram/);
});

test('links brought over from the box: one line says how many, in three languages', () => {
    assert.match(guide, /const nNew = nLinks\(g\.kit\) - n0; if \(BOX\[top\(\)\] && nNew > 0\)/);
    assert.deepEqual(['en', 'de', 'es'].map(l => C.t('broughtN', l, { n: 5 })), ['5 links added.', '5 Links hinzugefügt.', '5 enlaces añadidos.']);
    assert.deepEqual(['en', 'de', 'es'].map(l => C.t('brought1', l)), ['1 link added.', '1 Link hinzugefügt.', '1 enlace añadido.']);
});

test('an account whose link carries no name says "Channel" or "Profile", never the network\'s own host under its name', () => {
    const k = { social: { youtube: 'https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv', instagram: 'https://www.instagram.com/lena.kocht', twitch: 'https://www.twitch.tv/', spotify: 'https://open.spotify.com/user/lenakocht' }, links: [{ t: 'Shop', u: 'https://lena-kocht.example/shop' }] };
    const line = (l, net) => { const g = K.slots(k, { l }).soc.find(x => x.net === net); return /<small><span>([^<]*)<\/span><\/small>/.exec(K.socHTML(g, l, 'Lena'))[1]; };
    assert.deepEqual(['en', 'de', 'es'].map(l => line(l, 'youtube')), ['Channel', 'Kanal', 'Canal']);
    assert.equal(line('en', 'instagram'), '@lena.kocht', 'a name in the link is still shown');
    /* a fourth network is a small tile: the same word there */
    const S = K.slots(k, { l: 'de' }), small = S.mid.concat(S.small, S.more).filter(x => x.icon === 'spotify');
    assert.equal(small.length, 1); assert.equal(small[0].s, 'Profil');
    assert.doesNotMatch(code(read('page-kit-core.js')), /c\.s \|\| c\.h \|\| hostOf\(c\.u\)|c\.h \|\| c\.s \|\| hostOf\(c\.u\)/);
});
