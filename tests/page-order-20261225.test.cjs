'use strict';
/* 25 Dec 2026: channels change places (DECISIONS.md "channels change places").
   Emmanuel, after the editor became the box: "Always fix the things you might trip over. Always." In Move every link could
   change places, but Instagram, TikTok and YouTube, a channel inside a network's box and the website answered "keeps its place".
   Now a network swaps with a network (kit.no, the one new key), two channels of one network swap, and the website swaps with a
   link (it becomes an ordinary link). What still keeps its place: Contact, Codes, "More links", an only network, an only channel.
   Fixture people only (Lena); every address ends in .example. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const clone = x => JSON.parse(JSON.stringify(x));
const K = require('../page-kit-core.js');
const C = require('../page-guide-core.js');
const guide = code(read('page-guide.js')), gcore = code(read('page-guide-core.js'));
const sql = read('supabase/tx/page_kit_order_20261225.sql'), was = read('supabase/tx/page_kit_box_20261225.sql'), check = read('supabase/tx/page_kit_order_check_20261225.sql');

const IG = 'https://www.instagram.com/lena.kocht', IG2 = 'https://www.instagram.com/lenas.kitchen', TT = 'https://www.tiktok.com/@lena.kocht', YT = 'https://www.youtube.com/@lenakocht', PIN = 'https://www.pinterest.com/lenakocht';
const LENA = () => C.settle({ social: { instagram: IG, tiktok: TT, youtube: YT, website: 'https://lena-kocht.example/' },
    links: [{ t: 'Shop', u: 'https://lena-kocht.example/shop' }, { t: 'Instagram: Lena\'s Kitchen', u: IG2 }, { t: 'Newsletter', u: 'https://lena-kocht.example/news' }] }, { uid: '00000000-0000-4000-8000-00000000c0c0' });
const nets = k => K.slots(k, { l: 'en' }).soc.map(n => n.net);
const chans = (k, net) => K.slots(k, { l: 'en' }).soc.find(n => n.net === net).list.map(c => c.h);

test('SQL: the rule is the box file\'s, line for line, plus one marked block; create or replace only', () => {
    const body = s => s.slice(s.indexOf('create or replace function public.page_kit_clean'));
    const block = /\n  -- 25 Dec 2026 \(order\):[\s\S]*?\n  end if;\n(?=\n  -- contact:)/;
    assert.match(body(sql), block); assert.equal(body(sql).replace(block, ''), body(was), 'only the marked block was added');
    assert.equal((sql.match(/create or replace function/g) || []).length, 1); assert.doesNotMatch(sql.replace(/--[^\n]*/g, ''), /\b(drop|alter|insert|update|delete|grant)\b\s/i);
    assert.match(sql, /revoke all on function public\.page_kit_clean\(jsonb, uuid\) from public, anon, authenticated;/);
    assert.ok(sql.includes('Safe to run twice: create or replace only.'));
    for (const w of ["x := k->'no';", "perform public.page_kit_fail('no', 'shape')", 'least(jsonb_array_length(x), 20)', "in ('instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify')", "jsonb_build_object('no', arr)"]) assert.ok(sql.includes(w), w);
    /* the names are the app's networks without the website */
    assert.deepEqual(K.SOCIAL.filter(s => s !== 'website'), ['instagram', 'tiktok', 'youtube', 'pinterest', 'facebook', 'x', 'threads', 'twitch', 'spotify']);
});

test('SQL check: read only, yes/no answers, nothing stored', () => {
    assert.match(check.trim(), /^-- Read only[\s\S]*do \$\$[\s\S]*end \$\$;\nselect [\s\S]*;$/);
    assert.ok(check.includes("set_config('lowi.page_kit_order_check', r::text, false)"));
    assert.doesNotMatch(check.replace(/--[^\n]*/g, ''), /\b(insert|update|delete|create|drop|alter|grant)\b\s/i);
    for (const a of ['order_kept', 'only_known_names_once', 'empty_result_stores_nothing', 'kit_without_order_unchanged', 'entries_after_the_20th_not_read', 'not_a_list_refused', 'live_rule_is_the_new_one', 'nothing_was_stored']) assert.ok(check.includes(' as ' + a), a);
    assert.ok(check.includes("me text := '00000000-0000-4000-8000-0000000025b0'"), 'a made-up member id that belongs to nobody');
});

test('the app\'s rule keeps the order the same way the server does', () => {
    assert.deepEqual(K.clean({ social: { instagram: IG, tiktok: TT }, no: ['tiktok', 'instagram'] }).kit.no, ['tiktok', 'instagram']);
    const r = K.clean({ bio: 'Low-carb dinners', no: ['youtube', 'website', 'myspace', 'youtube', 7, null, { a: 1 }, 'instagram', '<script>'] });
    assert.equal(r.ok, true); assert.deepEqual(r.kit.no, ['youtube', 'instagram']);
    for (const v of [['website', 3], [], null]) assert.equal('no' in K.clean({ bio: 'x', no: v }).kit, false);
    assert.equal('no' in K.clean({ bio: 'x', no: Array(20).fill('myspace').concat(['tiktok']) }).kit, false, 'only the first 20 entries are read');
    assert.deepEqual(K.clean({ no: 'tiktok' }).errors, [{ at: 'no', why: 'shape' }]);
    assert.equal(K.empty({ no: ['tiktok'] }), true, 'an order alone is not a page');
});

test('the page: the networks the person ordered come first, the rest as before; a page without an order is as it was', () => {
    const k = LENA(); assert.deepEqual(nets(k), ['instagram', 'tiktok', 'youtube']);
    assert.deepEqual(nets(Object.assign({}, k, { no: ['youtube', 'tiktok', 'instagram'] })), ['youtube', 'tiktok', 'instagram']);
    assert.deepEqual(nets(Object.assign({}, k, { no: ['tiktok'] })), ['tiktok', 'instagram', 'youtube'], 'a partial order: named ones first');
    assert.deepEqual(nets(Object.assign({}, k, { no: ['pinterest', 'youtube'] })), ['youtube', 'instagram', 'tiktok'], 'a network she does not have changes nothing');
    /* a fourth network: the order decides which three get the tall boxes */
    const four = Object.assign({}, k, { social: Object.assign({}, k.social, { pinterest: PIN }) });
    assert.deepEqual(nets(four), ['instagram', 'tiktok', 'youtube']); assert.deepEqual(K.slots(four, { l: 'en' }).nets, ['instagram', 'tiktok', 'youtube', 'pinterest']);
    assert.deepEqual(nets(Object.assign({}, four, { no: ['pinterest'] })), ['pinterest', 'instagram', 'tiktok']);
    /* old pages: a plain account link after a titled one of its network is still the network's first account */
    const old = { links: [{ t: 'Instagram: Lena\'s Kitchen', u: IG2 }, { t: 'Instagram', u: IG }] };
    assert.deepEqual(chans(old, 'instagram'), ['@lena.kocht', '@lenas.kitchen']);
    assert.deepEqual(chans(Object.assign({ no: ['instagram'] }, old), 'instagram'), ['@lenas.kitchen', '@lena.kocht'], 'on a page arranged in Move the links\' own order holds');
});

test('Move: a network swaps with a network, never with a link', () => {
    const k = LENA(), S = C.editSlots(k, { l: 'en' }), before = clone(k);
    assert.deepEqual(['n:instagram', 'n:tiktok', 'n:youtube'].map(r => C.movable(S, r)), [true, true, true]);
    assert.equal(C.canSwap(S, 'n:instagram', 'n:youtube'), true); assert.equal(C.canSwap(S, 'n:instagram', 'l0'), false); assert.equal(C.canSwap(S, 'n:tiktok', 'n:tiktok'), false);
    const k2 = C.swap(k, 'n:instagram', 'n:youtube'); assert.deepEqual(k, before, 'never changes its input');
    assert.deepEqual(k2.no, ['youtube', 'tiktok', 'instagram']); assert.deepEqual(nets(k2), ['youtube', 'tiktok', 'instagram']);
    assert.deepEqual(Object.assign({}, k2, { no: undefined }), Object.assign({}, k, { no: undefined }), 'nothing but the order changes');
    assert.equal(K.clean(k2).ok, true); assert.deepEqual(K.clean(k2).kit.no, k2.no);
    /* an only network has nobody to swap with */
    const one = C.settle({ social: { instagram: IG }, links: [{ t: 'Shop', u: 'https://lena-kocht.example/shop' }] }), S1 = C.editSlots(one, { l: 'en' });
    assert.equal(C.movable(S1, 'n:instagram'), false);
    /* past the third a network is a small tile: it stands for its network */
    const four = C.settle(Object.assign({}, k, { social: Object.assign({}, k.social, { pinterest: PIN }) })), S4 = C.editSlots(four, { l: 'en' });
    assert.equal(C.netRef(S4, 's:pinterest'), 'n:pinterest'); assert.equal(C.netRef(S4, 'n:tiktok'), 'n:tiktok'); assert.equal(C.netRef(S4, 'l0'), ''); assert.equal(C.netRef(S4, 's:website'), '');
    assert.equal(C.movable(S4, 's:pinterest'), true); assert.deepEqual(nets(C.swap(four, 'n:pinterest', 'n:instagram')), ['pinterest', 'tiktok', 'youtube']);
});

test('Move: two channels of one network swap, the first account included, and the networks stay where they were', () => {
    const k = LENA(), S = C.editSlots(k, { l: 'en' }), refs = S.soc[0].list.map(c => c.ref);
    assert.deepEqual(refs, ['s:instagram', 'l1']); assert.equal(C.chanNet(S, 'l1'), 'instagram'); assert.equal(C.chanNet(S, 'l0'), '');
    assert.deepEqual(refs.map(r => C.movable(S, r)), [true, true]); assert.equal(C.movable(S, 's:tiktok'), false, 'a channel alone in its network');
    assert.equal(C.canSwap(S, 's:instagram', 'l1'), true); assert.equal(C.canSwap(S, 'l1', 'l0'), false); assert.equal(C.canSwap(S, 's:instagram', 's:tiktok'), false);
    const k2 = C.swap(k, 's:instagram', 'l1');
    assert.deepEqual(chans(k2, 'instagram'), ['@lenas.kitchen', '@lena.kocht']); assert.deepEqual(nets(k2), ['instagram', 'tiktok', 'youtube'], 'Instagram did not fall behind');
    assert.deepEqual(k2.links.map(x => x.t), ['Shop', 'Instagram: Lena\'s Kitchen', 'Instagram', 'Newsletter']); assert.equal('instagram' in k2.social, false); assert.deepEqual(k2.no, ['instagram', 'tiktok', 'youtube']);
    assert.equal(K.clean(k2).ok, true); assert.deepEqual(chans(C.settle(K.clean(k2).kit), 'instagram'), ['@lenas.kitchen', '@lena.kocht'], 'saved and read again: the same order');
    /* and back: two links now */
    const S2 = C.editSlots(k2, { l: 'en' }), r2 = S2.soc.find(n => n.net === 'instagram').list.map(c => c.ref); assert.deepEqual(r2, ['l1', 'l2']);
    const k3 = C.swap(k2, r2[0], r2[1]); assert.deepEqual(chans(k3, 'instagram'), ['@lena.kocht', '@lenas.kitchen']); assert.deepEqual(nets(k3), ['instagram', 'tiktok', 'youtube']);
    /* a full page: the first account cannot become a link, so it keeps its place and says so */
    const full = C.settle({ social: { instagram: IG }, links: Array.from({ length: 23 }, (_, i) => ({ t: 'Link ' + i, u: 'https://lena-kocht.example/p' + i })).concat([{ t: 'Instagram: Lena\'s Kitchen', u: IG2 }]) }), SF = C.editSlots(full, { l: 'en' });
    assert.equal((full.links || []).length, 24); assert.equal(C.movable(SF, 's:instagram'), false); assert.equal(C.canSwap(SF, 's:instagram', 'l23'), false);
});

test('Move: the website swaps with a link and is an ordinary link afterwards', () => {
    const k = LENA(), S = C.editSlots(k, { l: 'en' });
    assert.equal(C.movable(S, 's:website'), true); assert.equal(C.canSwap(S, 's:website', 'l0'), true); assert.equal(C.canSwap(S, 's:website', 'n:tiktok'), false); assert.equal(C.canSwap(S, 's:website', 'x:mail'), false);
    const k2 = C.swap(k, 's:website', 'l0');
    assert.equal('website' in (k2.social || {}), false); assert.deepEqual(k2.links.map(x => x.t), ['Website', 'Instagram: Lena\'s Kitchen', 'Newsletter', 'Shop']); assert.equal(k2.links[0].u, 'https://lena-kocht.example/');
    assert.equal(C.editSlots(k2, { l: 'en' }).high.t, 'Website', 'it is the big box now'); assert.equal(K.clean(k2).ok, true);
    assert.deepEqual(C.swap(k, 'l0', 's:website'), k2, 'either one may be tapped first');
});

test('the editor: Move picks networks and channels, the sheet of a channel has "Move it", a channel is called by its account', () => {
    assert.match(guide, /ref = C\.netRef\(S, ref\) \|\| ref;/);
    assert.match(guide, /const anyMove = S => [^\n]*\|\| \(S\.nets \|\| \[\]\)\.length > 1 \|\| \(S\.soc \|\| \[\]\)\.some\(n => n\.list\.length > 1\);/);
    assert.match(guide, /C\.movable\(slotsNow\(\), 's:' \+ net\) \? '<div class="pk-hrows pe-acts">' \+ actRow\('cmove', ICX\.swap, tr\('moveIt'\), tr\('moveItS'\)\)/);
    assert.match(guide, /if \(arg === 'cmove'\) \{ g\.chanMove = true; chanGo\(\); g\.chanMove = false; \}/);
    assert.match(guide, /const S = slotsNow\(\), cn = C\.chanNet\(S, ref\); if \(cn\) \{[^\n]*String\(c\.h \|\| ''\)\.replace\(\/\^@\/, ''\)/);
    /* the network's box in Move: lit, pressed when picked, named for what a tap does */
    assert.match(gcore, /if \(st\.mode === 'move'\) \{ const can = movable\(S, ref\), picked = st\.from === ref, ok = !st\.from \|\| picked \|\| canSwap\(S, st\.from, ref\); c2 = can && ok \? ' pe-can' : ' pe-fix';/);
    assert.match(gcore, /const mr = netRef\(S, ref\) \|\| ref, can = movable\(S, ref\), picked = st\.from === mr/);
    for (const f of ['netRef', 'chanNet', 'movable', 'canSwap', 'swap']) assert.equal(typeof C[f], 'function', f);
});

test('what still keeps its place says so in three languages, without "only links"', () => {
    assert.deepEqual(['en', 'de', 'es'].map(l => C.t('moveFix', l, { t: 'Contact' })), ['Contact stays in this place. Tap one that is lit.', 'Contact bleibt an diesem Platz. Tippe auf eine, die leuchtet.', 'Contact se queda en este sitio. Toca una iluminada.']);
    const S = C.editSlots(LENA(), { l: 'en' }); assert.equal(C.movable(S, 'x:mail'), false); assert.equal(C.movable(S, 'x:codes'), false);
});

test('the server copy of the rules is the app\'s, and the papers name the change', () => {
    for (const [a, b, w] of [['page-kit-core.js', 'supabase/functions/creator-prep/kit-core.ts', 'if (raw.no != null) {'], ['page-guide-core.js', 'supabase/functions/creator-prep/guide-core.ts', 'function netRef(S, ref) {']]) { assert.ok(read(a).includes(w), a); assert.ok(read(b).includes(w), b + ' is the synced copy'); }
    const d = read('DECISIONS.md'); assert.match(d, /## 25 Dec 2026: channels change places/);
    for (const w of ['page_kit_order_20261225.sql', 'kit.no', 'tests/page-order-20261225.test.cjs']) assert.ok(d.includes(w), w);
    assert.ok(read('DATA_CONTRACTS.md').includes('page_kit_order_20261225.sql'));
});
