'use strict';
/* 25 Dec 2026: the editor is the box (DECISIONS.md "the editor is the box").
   Emmanuel, 25 Dec 2026: "It's good one tiny bit. It's confusing to set up what will be in what box."
   Before: a flat list of links with arrows; where a link ended up on the page (the big tile, a medium one, a small one, behind
   "More links", inside another link's box) had to be imagined. Now "Your page" in the editor IS the person's own box, drawn by
   the page's own drawing at the page's own sizes, in an edit state: a tap on a box changes that box, the free places are
   dashed boxes where the next link lands, a box with things inside opens downwards, "Move" swaps two boxes with two taps.
   This file holds: the rules (page-guide-core.js), the markup of the edit state, the three languages, the wiring, and that
   nothing of the flat list is left. Fixture people only (Lena, Tom, Ana); every address ends in .example. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const count = (s, re) => (s.match(re) || []).length;
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a + ' ... ' + b); return s.slice(i, j); };
const clone = x => JSON.parse(JSON.stringify(x));
const K = require('../page-kit-core.js');
const C = require('../page-guide-core.js');
const guide = read('page-guide.js'), gcore = read('page-guide-core.js'), kcss = read('page-kit.css'), pcss = read('profile-page.css');

const U = '00000000-0000-4000-8000-00000000c0c0';
/* a picture in our own storage, in this member's folder (the only kind a link may carry) */
const PIC = n => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/' + U + '/link-abcd' + String(n).padStart(4, '0') + '.jpg';
const L = (t, p, x) => Object.assign({ t, u: 'https://lena-kocht.example/' + p }, x);
const N = n => ({ links: Array.from({ length: n }, (_, i) => L('Link ' + i, 'p' + i)) });
/* Lena's page: a brand link with three things inside, three ordinary links, a podcast, two Instagram accounts, TikTok, her
   website as a symbol, a contact address she shows and a code */
const LENA = () => C.settle({
    bio: 'Low-carb dinners in 20 minutes. Berlin.',
    links: [L('Lena\'s Kitchen', '', { g: 'My brand', c: [L('Shop', 'shop', { ad: true }), L('Cookbook', 'book'), L('Courses', 'courses')] }), L('Agency', 'agency'), L('Walking Club', 'walk'), { t: 'Podcast', u: 'https://open.spotify.com/show/lenakocht' },
        { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }, { t: 'Lena\'s second kitchen', u: 'https://www.instagram.com/lenas.kitchen' }],
    social: { tiktok: 'https://www.tiktok.com/@lena.kocht', website: 'https://lena-kocht.example/about' },
    contact: { email: 'hallo@lena-kocht.example', show: true }, codes: [{ code: 'LENA10', brand: 'Knife shop' }]
}, { uid: U });
const KEYS = { t: 1, u: 1, s: 1, k: 1, ad: 1, f: 1, m: 1, p: 1, g: 1, c: 1 };
const shapeOk = kit => { for (const x of kit.links || []) { for (const k of Object.keys(x)) assert.ok(KEYS[k], 'a link has no field ' + k); for (const y of x.c || []) for (const k of Object.keys(y)) assert.ok(KEYS[k] && k !== 'c' && k !== 'g' && k !== 'k' && k !== 'f', 'a thing has no field ' + k); } assert.equal(K.clean(kit, { uid: U }).ok, true, 'the rule accepts it'); };
const SCREEN = { w: 390, h: 844, room: 358 };
const draw = (kit, st, scr) => { const B = C.editBento(kit, 5, scr || SCREEN, { l: 'en' }); return { B, html: C.editHTML(B, { name: 'Lena', link: 'lowispike.com/@lena', avatar: '', recipes: [] }, { l: 'en', kit, state: st || {} }) }; };
const tags = html => [...html.matchAll(/<button type="button" class="([^"]*)" data-pe="([a-z]+)"(?: data-ref="([^"]*)")?([^>]*)>/g)].map(m => ({ cls: m[1], act: m[2], ref: m[3] || '', rest: m[4] }));

test('every thing on the box knows where it comes from, and the page itself is drawn exactly as before', () => {
    const kit = LENA(), S = C.editSlots(kit, { l: 'en' });
    assert.equal(S.high.ref, 'l0'); assert.deepEqual(S.high.c.map(y => y.ref), ['l0.0', 'l0.1', 'l0.2']);
    assert.deepEqual(S.mid.map(x => x.ref), ['l1', 'l2', 'l3']); assert.deepEqual(S.soc.map(g => g.net + ':' + g.list.map(c => c.ref).join('+')), ['instagram:s:instagram+l4', 'tiktok:s:tiktok']);
    assert.deepEqual(S.small.map(x => x.ref + (x.fix ? '*' : '')), ['s:website*', 'x:mail*', 'x:codes*'], 'the website symbol, Contact and Codes keep their places');
    assert.deepEqual([C.linkAt('l12'), C.linkAt('l1.2'), C.linkAt('s:tiktok'), C.linkAt('')], [12, -1, -1, -1]); assert.deepEqual([C.thingAt('l3.4'), C.thingAt('l3'), C.thingAt('x:more')], [[3, 4], null, null]);
    for (const r of ['l0', 'l1', 'l3']) assert.equal(C.tileOf(S, r).t, kit.links[C.linkAt(r)].t, 'after settle links[i] IS tile l<i>');
    assert.deepEqual(['l0', 'l2', 'l4', 's:tiktok', 's:website', 'x:mail', 'l0.1', 'n:instagram', 'nope'].map(r => C.placeOf(S, r)), ['high', 'mid', 'soc:instagram', 'soc:tiktok', 'small', 'small', 'in:l0', '', '']);
    assert.equal(C.refOf(S, 'https://lena-kocht.example/book'), 'l0.1'); assert.equal(C.refOf(S, 'https://instagram.com/lenas.kitchen/'), 'l4'); assert.equal(C.refOf(S, 'https://tom-grillt.example/'), '');
    /* settle: the pin is gone, a plain account button is a symbol, a broken link is left out; and it never changes its input */
    const raw = { links: [L('A', 'a'), { t: 'TikTok', u: 'https://www.tiktok.com/@tom.grillt' }, { t: 'x', u: 'not a link' }, L('B', 'b', { f: true })] }, before = clone(raw), st = C.settle(raw, { uid: U });
    assert.deepEqual(raw, before); assert.deepEqual(st.links.map(x => x.t), ['B', 'A'], 'the pinned one is simply first'); assert.ok(!st.links.some(x => 'f' in x)); assert.equal(st.social.tiktok, 'https://www.tiktok.com/@tom.grillt');
    /* the page's own drawing does not know the editor: no ref, no fix, no dashed row, byte for byte the same slots and markup */
    const page = K.slots(kit, { l: 'en' }); assert.ok(!/"ref"|"fix"/.test(JSON.stringify(page)));
    const strip = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'ref' || k === 'fix' || k === 'edit' ? undefined : v))); assert.deepEqual(strip(K.slots(kit, { l: 'en', edit: true })), strip(page), 'the edit state adds names, it moves nothing');
    const B = K.bento(kit, 5, { w: 390, h: 844 }, { l: 'en' }), html = K.bentoHTML(B, { name: 'Lena', link: 'lowispike.com/@lena', avatar: '', recipes: [] }, { l: 'en' });
    assert.ok(!/data-pe=|pe-|data-ref=/.test(html)); assert.ok(!B.rows.some(r => r.k === 'fadd' || r.k === 'fsoc'));
    assert.match(read('page-kit-core.js'), /const ed = !!o\.edit,/); assert.match(read('page-kit-core.js'), /const S = o\.slots \|\| slots\(raw, o\)/);
});

test('the dashed box stands where the next link lands: asked from the page\'s own placement, for 0 to 24 links', () => {
    let kit = {}; const seq = [];
    for (let n = 0; n <= K.LIM.links; n++) {
        const S = C.editSlots(kit, { l: 'en' }); seq.push(S.edit.land);
        assert.equal(S.edit.full, n >= K.LIM.links); assert.equal(S.edit.soc, true, 'no network yet: the dashed "Your channels" row is offered');
        if (n === 0) { assert.equal(S.high.kind, 'free'); assert.equal(S.edit.add, '', 'on an empty page the dashed BIG box is the way in'); }
        else { assert.notEqual(S.high.kind, 'free'); assert.equal(S.edit.add, S.edit.land === 'mid' ? 'mid' : 'end'); }
        if (n === K.LIM.links) break;
        const next = C.settle({ links: (kit.links || []).concat([L('Link ' + n, 'p' + n)]) }, { uid: U });
        assert.equal(C.placeOf(C.editSlots(next, { l: 'en' }), 'l' + n), S.edit.land, 'link ' + n + ' sits where the dashed box said');
        kit = next;
    }
    assert.deepEqual(seq.slice(0, 8), ['high', 'mid', 'mid', 'mid', 'small', 'small', 'small', 'more']); assert.ok(seq.slice(7, 24).every(x => x === 'more')); assert.equal(seq[24], 'full');
    /* a page with channels, Contact and Codes: still the page's own answer (the new link takes a small place, Contact waits behind "More links") */
    const lena = LENA(), S = C.editSlots(lena, { l: 'en' }); assert.equal(S.edit.soc, false); assert.equal(S.edit.land, 'small');
    const lena2 = C.settle(Object.assign({}, lena, { links: lena.links.concat([L('New', 'new')]) }), { uid: U }), S2 = C.editSlots(lena2, { l: 'en' }); assert.equal(C.placeOf(S2, 'l5'), 'small'); assert.equal(C.placeOf(S2, 'x:mail'), 'more'); assert.equal(S2.edit.land, 'more');
    assert.match(gcore, /land = placeOf\(K\.slots\(Object\.assign\(\{\}, k, \{ links: \(k\.links \|\| \[\]\)\.concat\(\[\{ t: '\+', u: GHOST \}\]\) \}\), \{ l: o\.l, edit: true \}\), 'l' \+ n\) \|\| 'more';/, 'the page is asked, nothing is counted twice');
    /* the words on the dashed boxes, as drawn */
    const say = k => [...draw(k).html.matchAll(/class="pb-t [^"]*pe-(?:add|free)[^"]*" data-pe="(add|full)"[^>]*>.*?<span><b>([^<]*)<\/b>(?:<small>([^<]*)<\/small>)?/g)].map(m => m[1] + ': ' + m[2] + ' / ' + (m[3] || ''));
    assert.deepEqual(say({}), ['add: Your main link / Shown big: your shop, your website.', 'add: Your channels / Instagram, TikTok, YouTube: paste your link.']);
    /* "here" only where the dashed box stands in the new row's own place; beside a row that already stands it says "the row above" */
    assert.deepEqual(say(C.settle(N(1))), ['add: Add a link / It lands here, in a medium box.', 'add: Your channels / Instagram, TikTok, YouTube: paste your link.']);
    assert.deepEqual(say(C.settle(N(2))), ['add: Add a link / It goes in the row above, as a medium box.', 'add: Your channels / Instagram, TikTok, YouTube: paste your link.']);
    assert.deepEqual(say(C.settle(N(4))).slice(-1), ['add: Add a link / It lands here, in a small box.']); assert.deepEqual(say(C.settle(N(5))).slice(-1), ['add: Add a link / It goes in the row above, as a small box.']);
    assert.deepEqual(say(lena), ['add: Add a link / It goes in the row above, as a small box.']); assert.deepEqual(say(lena2), ['add: Add a link / The first screen is full. It goes behind “More links”.']);
    /* the dashed row stands right under the row it speaks of: after the medium row, or at the end of the box under the small row */
    const order = k => draw(k).B.rows.map(r => r.k).join(' '); assert.match(order(C.settle(N(2))), /high mid fadd fsoc$/); assert.match(order(C.settle(N(5))), /high mid fsoc small fadd$/); assert.match(order(lena), /high mid soc small fadd$/);
    const full = C.settle(Object.assign(N(24), { social: { tiktok: 'https://www.tiktok.com/@lena.kocht' } })); assert.deepEqual(say(full), ['full: Your page is full / ' + C.TX.addFull[0]]); assert.ok(C.TX.addFull.every(s => s.includes(String(K.LIM.links))));
    /* an empty page: the header offers "Add a sentence", and nothing is a link that leaves */
    const empty = draw({}).html; assert.match(empty, /<button type="button" class="pe-bio pe-bioadd" data-pe="bio">.*?<span>Add a sentence<\/span><\/button>/); assert.ok(!/href=/.test(empty));
});

test('Move: two links swap places, two things of one box swap places, and what keeps its place says so', () => {
    const kit = LENA(), S = C.editSlots(kit, { l: 'en' });
    /* 25 Dec 2026, later (Emmanuel: "Always fix the things you might trip over. Always."; DECISIONS.md "channels change places"):
       a network's box, a channel with a neighbour in its network and the website move too (tests/page-order-20261225.test.cjs).
       What still keeps its place: Contact, Codes, "More links", a network that is the only one, a channel that is alone. */
    assert.deepEqual(['l0', 'l1', 'l2', 'l3', 'l4', 's:instagram', 's:tiktok', 's:website', 'x:mail', 'x:codes', 'n:instagram', 'l0.0', 'l0.2'].map(r => C.movable(S, r)), [true, true, true, true, true, true, false, true, false, false, true, true, true]);
    assert.equal(C.canSwap(S, 'l0', 'l2'), true); assert.equal(C.canSwap(S, 'l1', 'l1'), false); assert.equal(C.canSwap(S, 'l1', 'l4'), false, 'a link and a channel do not swap'); assert.equal(C.canSwap(S, 'l1', 'x:mail'), false);
    assert.equal(C.canSwap(S, 'l0.0', 'l0.2'), true); assert.equal(C.canSwap(S, 'l0.0', 'l1'), false, 'a thing and a link do not swap: that is "Take it out"');
    /* a link alone on the page, a thing alone in its box: nothing to swap with */
    const one = C.settle({ links: [L('Only', 'only', { c: [L('Shop', 'shop')] })] }), S1 = C.editSlots(one, { l: 'en' }); assert.equal(C.movable(S1, 'l0'), false); assert.equal(C.movable(S1, 'l0.0'), false);
    /* the swap: a new kit, the big tile is simply the first link, what is inside goes with its link */
    const before = clone(kit), k2 = C.swap(kit, 'l0', 'l2'); assert.deepEqual(kit, before, 'never changes its input');
    assert.deepEqual(k2.links.map(x => x.t), ['Walking Club', 'Agency', 'Lena\'s Kitchen', 'Podcast', 'Lena\'s second kitchen']); assert.equal(k2.links[2].c.length, 3); shapeOk(k2);
    const S2 = C.editSlots(k2, { l: 'en' }); assert.equal(S2.high.t, 'Walking Club'); assert.equal(C.placeOf(S2, 'l2'), 'mid');
    assert.deepEqual(C.swap(kit, 'l0.0', 'l0.2').links[0].c.map(y => y.t), ['Courses', 'Cookbook', 'Shop']); shapeOk(C.swap(kit, 'l0.0', 'l0.2'));
    for (const [a, b] of [['l0', 'l0'], ['l0', 'l99'], ['l0.0', 'l1.0'], ['l0', 'l0.1'], ['s:tiktok', 'l1'], ['', 'l1']]) assert.deepEqual(C.swap(kit, a, b), kit, a + ' / ' + b + ' changes nothing');
    /* the box while moving: every link is lit, the rest rests and says why; the picked one is pressed */
    let t = tags(draw(kit, { mode: 'move' }).html); const by = r => t.find(x => x.ref === r);
    assert.ok(t.filter(x => x.ref && x.ref !== 'x:more').every(x => x.act === 'pick'), 'in Move a tap never opens a sheet');
    for (const r of ['l0', 'l1', 'l2', 'l3', 'n:instagram', 'n:tiktok', 's:website']) { assert.ok(/ pe-can/.test(by(r).cls), r); assert.ok(by(r).rest.includes('aria-pressed="false"') && by(r).rest.includes('aria-label="Move '), r); }
    for (const r of ['x:mail', 'x:codes']) { assert.ok(/ pe-fix/.test(by(r).cls) && !/ pe-can/.test(by(r).cls), r); assert.ok(by(r).rest.includes(': keeps its place"'), r); }
    t = tags(draw(kit, { mode: 'move', from: 'l1', fromT: 'Agency' }).html);
    assert.ok(/ pe-pick/.test(t.find(x => x.ref === 'l1').cls) && t.find(x => x.ref === 'l1').rest.includes('aria-pressed="true"')); assert.ok(t.find(x => x.ref === 'l2').rest.includes('aria-label="Swap Agency with Walking Club"'));
    assert.ok(!draw(kit, { mode: 'move' }).html.includes('class="pe-pen"'), 'no pencil while moving');
    /* a channel's own link belongs to its network (seen in the walk: a TikTok link typed into the Instagram channel was saved as "Instagram") */
    assert.equal(C.chanFits('instagram', K.socialUrl('instagram', 'tiktok.com/@lena.kocht')), false); assert.equal(C.chanFits('tiktok', 'https://www.instagram.com/lena.kocht'), false);
    for (const [n, v] of [['instagram', '@lena.kocht'], ['instagram', 'lena.kocht'], ['instagram', 'https://www.instagram.com/reel/abc'], ['youtube', 'youtu.be/abc'], ['tiktok', 'vm.tiktok.com/ZM1/'], ['website', 'instagram.com/lena.kocht'], ['instagram', 'https://lena-kocht.example/ig']]) assert.equal(C.chanFits(n, n === 'website' ? K.fixUrl(v) : K.socialUrl(n, v)), true, n + ' ' + v);
    assert.match(guide, /if \(!u \|\| !C\.chanFits\(net, u\)\) \{ g\.errV = \{ s: name \}; return failAt\('u', net === 'website' \? 'e_url' : 'chanBad'\); \}/);
    assert.deepEqual(C.TX.chanBad, ['That link is not from {s}.', 'Das ist kein {s}-Link.', 'Eso no es un enlace de {s}.']);
    /* a small box is one line of words from edge to edge: no pencil lies on its name (seen at 320x568: the pencil covered the end of "ClassFit") */
    assert.ok(pcss.includes('.pe-box .pb-small.pe-t > .pe-pen { display: none; }'));
    /* things of the opened box: lit together, a link outside is not their partner */
    const p = tags(C.editBoxHTML(draw(kit).B, 'l0', { l: 'en', kit, state: { mode: 'move', from: 'l0.0', fromT: 'Shop' } }));
    assert.ok(/ pe-pick/.test(p.find(x => x.ref === 'l0.0').cls)); assert.ok(/ pe-can/.test(p.find(x => x.ref === 'l0.2').cls)); assert.ok(/ pe-fix/.test(p.find(x => x.act === 'addin').cls) && p.find(x => x.act === 'addin').rest.includes('aria-disabled="true"'));
    /* two taps, no dragging: page-guide.js pick() */
    const pick = between(guide, '    function pick(ref) {', '    function moveOn(ref) {');
    assert.match(pick, /g\.kit = C\.swap\(g\.kit, from, ref\);/); assert.match(pick, /if \(!C\.canSwap\(S, b\.from, ref\)\) return say\(tr\('moveNo'\)\);/); assert.match(pick, /if \(!C\.movable\(S, ref\)\) return say\(nameOf\(ref\) \? tr\('moveFix', \{ t: nameOf\(ref\) \}\) : tr\('moveNo'\)\);/);
    assert.ok(!/dragstart|draggable|pointermove|touchmove|mousemove/.test(code(guide)), 'no drag anywhere in the editor');
});

test('Put it inside another box, and take it out again: one step each way, with the limits in the rule', () => {
    const kit = LENA(), S = C.editSlots(kit, { l: 'en' });
    assert.deepEqual(['l0', 'l1', 'l3', 'l4', 's:website', 'x:mail'].map(r => C.canInto(S, kit, r)), [false, true, true, false, false, false], 'a box with things inside does not go into another box');
    assert.deepEqual(C.intoTargets(S, kit, 'l1'), ['l0', 'l2', 'l3']);
    const before = clone(kit), r = C.putInside(kit, 'l1', 'l0'); assert.deepEqual(kit, before);
    assert.equal(r.into, 'l0'); assert.deepEqual(r.kit.links.map(x => x.t), ['Lena\'s Kitchen', 'Walking Club', 'Podcast', 'Lena\'s second kitchen']); assert.deepEqual(r.kit.links[0].c[3], { t: 'Agency', u: 'https://lena-kocht.example/agency' }); shapeOk(r.kit);
    assert.equal(C.putInside(kit, 'l3', 'l1').into, 'l1'); assert.equal(C.putInside(kit, 'l1', 'l3').into, 'l2', 'the box moved up one when the link before it went in');
    /* a thing is plainer than a link: the small label and the kind stay behind, the picture and "Ad" come along */
    const rich = C.settle({ links: [L('Box', 'box'), L('Rich', 'rich', { s: 'Second line', ad: true, g: 'Label', k: 'shop', p: PIC(7) })] }, { uid: U }); assert.equal(rich.links[1].p, PIC(7));
    const th = C.putInside(rich, 'l1', 'l0').kit.links[0].c[0]; assert.deepEqual(th, { t: 'Rich', u: 'https://lena-kocht.example/rich', s: 'Second line', p: PIC(7), ad: true });
    assert.deepEqual(C.takeOut(C.putInside(rich, 'l1', 'l0').kit, 0, 0).kit.links[1], { t: 'Rich', u: 'https://lena-kocht.example/rich', s: 'Second line', ad: true, p: PIC(7) }, 'out again: a link with its picture, its line and "Ad"');
    /* refused: itself, a box that is full, a link that holds things */
    assert.equal(C.putInside(kit, 'l1', 'l1'), null); assert.equal(C.putInside(kit, 'l0', 'l1'), null); assert.equal(C.putInside(kit, 'l9', 'l1'), null);
    let six = kit; for (const n of ['a', 'b', 'c']) six = C.setThing(six, 0, -1, L('T' + n, 't' + n)); assert.equal(C.insideOf(six, 0).length, K.LIM.inside);
    assert.equal(C.putInside(six, 'l1', 'l0'), null, 'six in one link'); assert.ok(!C.intoTargets(C.editSlots(six, { l: 'en' }), six, 'l1').includes('l0'));
    let all = { links: Array.from({ length: 6 }, (_, i) => L('L' + i, 'l' + i)) }; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) all = C.setThing(all, i, -1, L('T' + i + j, 't' + i + '-' + j)); all = C.settle(all, { uid: U });
    assert.equal(C.insideN(all), K.LIM.insideAll); assert.equal(C.putInside(all, 'l5', 'l4'), null, '24 inside on the page'); assert.equal(C.canInto(C.editSlots(all, { l: 'en' }), all, 'l5'), false);
    /* and out again: right after the link it was in, a link of its own; the last one out closes the box */
    const o = C.takeOut(r.kit, 0, 3); assert.equal(o.ref, 'l1'); assert.deepEqual(o.kit.links.map(x => x.t), kit.links.map(x => x.t), 'in and out again: the page as it was'); assert.deepEqual(o.kit.links[1], kit.links[1]); shapeOk(o.kit);
    const lone = C.settle({ links: [L('Box', 'box', { c: [L('Shop', 'shop', { ad: true })] })] }), o2 = C.takeOut(lone, 0, 0); assert.ok(!('c' in o2.kit.links[0])); assert.equal(o2.kit.links[1].t, 'Shop'); assert.equal(o2.kit.links[1].ad, true); shapeOk(o2.kit);
    assert.equal(C.takeOut(kit, 0, 9), null); assert.equal(C.takeOut(kit, 1, 0), null);
    const full = C.settle(Object.assign(N(24), {})); full.links[0].c = [L('Shop', 'shop')]; assert.equal(C.takeOut(full, 0, 0), null, 'a page with 24 links has no room for one more');
    /* the box while choosing: the boxes that can take it are lit, everything else rests */
    const t = tags(draw(kit, { mode: 'into', from: 'l1', fromT: 'Agency', targets: C.intoTargets(S, kit, 'l1') }).html);
    for (const x of ['l0', 'l2', 'l3']) { assert.ok(/ pe-can/.test(t.find(y => y.ref === x).cls), x); assert.ok(t.find(y => y.ref === x).rest.includes('aria-label="Put Agency inside ')); }
    assert.ok(/ pe-fix pe-pick/.test(t.find(y => y.ref === 'l1').cls)); assert.ok(/ pe-fix/.test(t.find(y => y.ref === 'n:instagram').cls));
    /* page-guide.js: one tap puts it in and Undo takes it back; "Take it out" is one row on the thing's sheet */
    const pick = between(guide, '    function pick(ref) {', '    function moveOn(ref) {');
    assert.match(pick, /r = C\.putInside\(g\.kit, b\.from, ref\); if \(!r\) return say\(tr\('intoNo'\)\);/); assert.match(pick, /g\.kit = r\.kit; g\.undo = before;/); assert.match(pick, /undoBar\(tr\('intoDone', \{ a, b: t \}\)\)/);
    const act = between(guide, '    function thingAct(a) {', '    /* the bring-over into a link is over');
    assert.match(act, /r = C\.takeOut\(g\.kit, i, j\);\n            if \(!r\) \{ toast\(tr\('addFull'\)\); return; \}/); assert.match(act, /g\.undo = before;/); assert.match(act, /undoBar\(tr\('outDone', \{ a: name \}\)\)/);
});

test('one line says where a thing is on the page, in three languages', () => {
    const kit = LENA(), S = C.editSlots(kit, { l: 'en' });
    assert.deepEqual(['l0', 'l1', 's:website', 'l4', 's:tiktok', 'l0.1', 'n:instagram'].map(r => C.whereLine(S, r, 'en')), ['The big box on your page.', 'A medium box on your page.', 'A small box on your page.', 'A channel in your Instagram box.', 'A channel in your TikTok box.', 'Inside Lena\'s Kitchen.', '']);
    assert.equal(C.whereLine(S, 'l0', 'de'), 'Die große Kachel auf deiner Seite.'); assert.equal(C.whereLine(S, 'l4', 'de'), 'Ein Kanal in deiner Instagram-Kachel.'); assert.equal(C.whereLine(S, 'l0.1', 'es'), 'Dentro de Lena\'s Kitchen.');
    const many = C.settle(N(12)), Sm = C.editSlots(many, { l: 'en' }); assert.equal(C.whereLine(Sm, 'l9', 'en'), 'Behind “More links” on your page.'); assert.equal(C.whereLine(Sm, 'l9', 'es'), 'Detrás de «Más enlaces» en tu página.');
    assert.deepEqual(['high', 'mid', 'small', 'more', 'soc:tiktok', 'in:l0', '', 'full'].map(C.whereKey), ['wBig', 'wMid', 'wSmall', 'wMore', 'wSoc', 'wIn', '', '']);
    /* it is the first line of every sheet that changes one thing, and of "Add a link" before the link is added */
    assert.match(guide, /return \{ q: tr\('linkQ'\), s: C\.whereLine\(S, ref, lang\(\)\),/); assert.match(guide, /return \{ q: tr\('chanQ'\), s: C\.whereLine\(slotsNow\(\), 's:' \+ net, lang\(\)\),/); assert.match(guide, /q: tr\(fresh \? 'thingAddQ' : 'thingQ'\), s: tr\('wIn', \{ t: bt \}\)/);
    assert.match(guide, /C\.whereKey\(slotsNow\(\)\.edit\.land\)/, 'the "Add a link" preview says where the new link will sit');
});

test('the edit state\'s markup: the page\'s own drawing, every box a button, nothing that leaves', () => {
    const kit = LENA(), { B, html } = draw(kit), t = tags(html);
    assert.ok(!/<a |href=|data-pp=|data-pb=|data-pk=|data-k=|aria-haspopup=|target=/.test(html), 'no link, none of the page\'s own taps');
    assert.equal(count(html, /class="pb-t /g), t.filter(x => /(^| )pb-t( |$)/.test(x.cls)).length, 'every tile is a button of the editor');
    assert.deepEqual(t.map(x => x.act + (x.ref ? ' ' + x.ref : '')), ['me', 'bio', 'open l0', 'tile l1', 'tile l2', 'tile l3', 'open n:instagram', 'open n:tiktok', 'tile s:website', 'go x:mail', 'go x:codes', 'add']);
    /* the recipes are not changed here: a tap says where they come from */
    const none = C.editHTML(C.editBento({}, 0, SCREEN, { l: 'en' }), { name: 'Ana', link: 'lowispike.com/@ana', avatar: '', recipes: [] }, { l: 'en', kit: {}, state: {} });
    assert.deepEqual(tags(none).map(x => x.act), ['me', 'bio', 'rec', 'add', 'add']); assert.ok(none.includes('<span>Add your first recipe</span>')); assert.match(guide, /else if \(a === 'rec'\) toast\(tr\('recNote'\)\);/);
    /* a box that opens says so and keeps the page's arrow; a box that a tap changes carries the pencil, drawn in the markup */
    const tag = r => t.find(x => x.ref === r);
    assert.ok(tag('l0').rest.includes('aria-expanded="false"') && tag('l0').rest.includes('aria-label="Lena&#39;s Kitchen: open it to change what is inside"')); assert.ok(tag('n:instagram').rest.includes('aria-label="Instagram: open it to change its channels"'));
    assert.ok(tag('l1').rest.includes('aria-label="Change Agency"')); assert.equal(count(html, /<u class="pe-pen" aria-hidden="true"><svg /g), 2 + 6, 'the name, the sentence and the six boxes a tap changes');
    assert.ok(!/url\(/.test(code(pcss).replace(/url\(#[^)]*\)/g, '')) && !/url\(/.test(code(kcss)), 'no picture is loaded by a style sheet');
    /* the header: photo and name are one button, the sentence another */
    assert.match(html, /<button type="button" class="pe-hb" data-pe="me" aria-label="Change your photo and name"><span class="pb-av">/); assert.match(html, /<button type="button" class="pe-bio" data-pe="bio" aria-label="Change your sentence: Low-carb dinners in 20 minutes\. Berlin\."><span class="pb-bio">/);
    /* the open box: marked on its tile, and the flash of a thing that just came */
    assert.ok(/ pb-open/.test(tags(draw(kit, { open: 'l0' }).html).find(x => x.ref === 'l0').cls)); assert.ok(tags(draw(kit, { open: 'l0' }).html).find(x => x.ref === 'l0').rest.includes('aria-expanded="true"'));
    assert.ok(/ pe-new/.test(tags(draw(kit, { flash: 'l2' }).html).find(x => x.ref === 'l2').cls));
    /* a link's opened box: its name is a button (the link itself), every thing a button, the next free place dashed */
    let p = C.editBoxHTML(B, 'l0', { l: 'en', kit, state: {} }), pt = tags(p);
    assert.deepEqual(pt.map(x => x.act + (x.ref ? ' ' + x.ref : '')), ['tile l0', 'close', 'tile l0', 'thing l0.0', 'thing l0.1', 'thing l0.2', 'addin l0']); assert.ok(!/href=|data-pb=/.test(p)); assert.ok(p.includes('<b>Add inside</b>'));
    /* a network's box: its channels, and "Add a channel" */
    p = C.editBoxHTML(B, 'n:instagram', { l: 'en', kit, state: {} }); pt = tags(p);
    assert.deepEqual(pt.map(x => x.act + (x.ref ? ' ' + x.ref : '')), ['close', 'tile s:instagram', 'tile l4', 'addchan n:instagram']); assert.ok(p.includes('<b>Add a channel</b>'));
    assert.equal(C.editBoxHTML(B, 'n:tiktok', { l: 'en', kit, state: {} }).includes('data-pe="addchan" data-ref="n:tiktok"'), true, 'a network with one channel opens too, to add a second');
    assert.equal(C.editBoxHTML(B, 'l1', { l: 'en', kit, state: {} }), '', 'a link without things has no box: its sheet has "Add something inside"');
    /* "More links": the same box as on the page, every link in it a button; a link with things opens inside it */
    const many = C.settle(Object.assign(N(12), {})); many.links[9].c = [L('Shop', 'shop')]; const dm = draw(many), more = C.editBoxHTML(dm.B, 'x:more', { l: 'en', kit: many, state: {} });
    assert.ok(tags(dm.html).some(x => x.act === 'open' && x.ref === 'x:more')); assert.deepEqual(tags(more).filter(x => x.ref).map(x => x.act + ' ' + x.ref), ['tile l6', 'tile l7', 'tile l8', 'open l9', 'tile l10', 'tile l11']);
    assert.deepEqual(tags(C.editBoxHTML(dm.B, 'l9', { l: 'en', kit: many, state: {} })).filter(x => x.ref).map(x => x.act + ' ' + x.ref), ['tile l9', 'tile l9', 'thing l9.0', 'addin l9']);
    /* the big box is the store in its own colours in the editor too (DECISIONS.md "the big tile is the store, in its own colours"):
       its own picture, the colours the page read from it, and its opened box wears them; the page reads them, the editor only keeps them */
    const shop = C.settle({ links: [L('Lena\'s Kitchen', '', { p: PIC(1), c: [L('Shop', 'shop')] }), L('Agency', 'agency')] }, { uid: U }); K.setBrand(PIC(1), '#c2410c');
    const ds = draw(shop), bigTag = /<button type="button" class="pb-t pb-high[^>]*>/.exec(ds.html)[0], lit = K.brandStyle(PIC(1)); assert.ok(lit && lit.startsWith('--pb-k:'));
    assert.ok(/ pb-brand is-lit /.test(bigTag) && bigTag.includes(' style="' + lit + '"') && bigTag.includes('data-pe="open" data-ref="l0"')); assert.ok(ds.html.includes('<img class="pb-pic pb-lp pb-bp" crossorigin="anonymous"'));
    assert.ok(C.editBoxHTML(ds.B, 'l0', { l: 'en', kit: shop, state: {} }).startsWith('<div class="pb-box pb-inbox pb-k-link" style="' + lit + '"')); K.setBrand(PIC(1), '');
    assert.match(guide, /root\.querySelectorAll\('img\.pb-bp'\)\.forEach\(im => \{ if \(im\.complete && im\.naturalWidth\) pp\.brandLight\(im\); \}\);/); assert.match(read('profile-page.js'), /function brandLight\(im\) \{/);
    /* German and Spanish are drawn from the same words */
    const de = C.editHTML(C.editBento(kit, 5, SCREEN, { l: 'de' }), { name: 'Lena', link: 'lowispike.com/@lena', avatar: '', recipes: [] }, { l: 'de', kit, state: {} }); assert.ok(de.includes('aria-label="Agency ändern"') && de.includes('<b>Link hinzufügen</b>'));
    const es = C.editHTML(C.editBento({}, 0, SCREEN, { l: 'es' }), { name: 'Ana', link: 'lowispike.com/@ana', avatar: '', recipes: [] }, { l: 'es', kit: {}, state: {} }); assert.ok(es.includes('<b>Tu enlace principal</b>') && es.includes('<span>Añadir una frase</span>'));
});

test('the box has the screen it is on: a phone column, the tablet column, two panes on a computer', () => {
    const kit = LENA();
    const phone = C.editBento(kit, 5, { w: 320, h: 568, room: 288 }, { l: 'en' }), tab = C.editBento(kit, 5, { w: 820, h: 1180, room: 688 }, { l: 'en' }), desk = C.editBento(kit, 5, { w: 1440, h: 900, room: 1128, avail: 600 }, { l: 'en' });
    assert.deepEqual([phone.mode, tab.mode, desk.mode], ['', 'lg', 'two']); assert.equal(phone.w, 288); assert.equal(tab.w, K.SIZE.lg.maxW); assert.equal(desk.w, K.SIZE.two.maxW);
    assert.ok(desk.rows.some(r => r.p === 'l') && desk.rows.some(r => r.p === 'r'), 'two panes, as the page has them'); assert.ok(!phone.rows.some(r => r.p));
    /* the dashed rows go through the page's own solver, so a pane still ends where the other ends */
    for (const B of [phone, tab, desk]) assert.ok(B.rows.some(r => r.k === 'fadd'), B.mode);
    assert.ok(C.editBento({}, 0, SCREEN, { l: 'en' }).rows.some(r => r.k === 'fsoc'));
    /* a computer that is too low for one screen still gets two panes (the editor scrolls), never the page's pressed fallback */
    const low = C.editBento(C.settle(N(12)), 5, { w: 1440, h: 900, room: 1128, avail: 300 }, { l: 'en' }); assert.equal(low.mode, 'two'); assert.ok(low.rows.some(r => r.p === 'r'));
    assert.match(guide, /g\.ov\.classList\.add\('pe-wide'\); g\.ov\.classList\.toggle\('pe-lg', mode === 'lg'\); g\.ov\.classList\.toggle\('pe-two', mode === 'two'\);/); assert.match(guide, /if \(!onBoxV\) g\.ov\.classList\.remove\('pe-wide', 'pe-lg', 'pe-two'\);/);
    assert.match(kcss, /\.pk-ed-ov\.pe-wide\.pe-lg \.r2-sh > \.r2-shb \{ max-width: 688px !important; \}/); assert.match(kcss, /\.pk-ed-ov\.pe-wide\.pe-two \.r2-sh > \.r2-shb \{ max-width: 1128px !important; \}/);
    assert.match(guide, /W\.addEventListener\('resize', /, 'turning the phone or resizing the window draws the box again');
});

test('three languages for every word of the box, in plain words; "box" is the word', () => {
    const keys = ['boxQ', 'boxS', 'boxS1', 'boxA', 'also', 'move', 'moveDone', 'moveS', 'intoS2', 'movePick', 'moveTo', 'moved', 'moveFix', 'moveNo', 'moveA', 'moveHereA', 'fixA', 'moveIt', 'moveItS', 'into', 'intoS', 'intoPick', 'intoDone', 'intoNo', 'intoA', 'cancel', 'out', 'outS', 'outDone',
        'inAddRow', 'inAddRowS', 'inAddT', 'addChan', 'addChanQ', 'freeBig', 'freeBigS', 'freeSocS', 'landMid', 'landSmall', 'landMidUp', 'landSmallUp', 'landMore', 'fullT', 'wBig', 'wMid', 'wSmall', 'wMore', 'wSoc', 'wIn', 'chanQ', 'chanL', 'chanBad', 'recNote', 'meA', 'bioA', 'bioAdd', 'openA', 'netA', 'moreEA', 'alsoImportS'];
    const used = code(guide) + code(gcore.slice(gcore.indexOf('    const linkAt = ref =>')));
    for (const k of keys) {
        const a = C.TX[k]; assert.ok(Array.isArray(a) && a.length === 3, k);
        for (const s of a) { assert.ok(typeof s === 'string' && s.trim().length > 0, k); assert.ok(!/[\u2014\u2013]/.test(s), k + ': no dash'); assert.ok(!/\p{Extended_Pictographic}/u.test(s), k + ': no emoji'); assert.ok(s.length <= 80, k + ' is short: ' + s); }
        const ph = s => (s.match(/\{[a-z]\}/g) || []).sort().join(); assert.equal(ph(a[1]), ph(a[0]), k + ' de'); assert.equal(ph(a[2]), ph(a[0]), k + ' es');
        assert.ok(used.includes("'" + k + "'"), k + ' is used');
    }
    assert.deepEqual(C.TX.boxS, ['Tap a box to change it. To swap two boxes, tap Move.', 'Tippe auf eine Kachel, um sie zu ändern. Zum Tauschen tippe auf Verschieben.', 'Toca una casilla para cambiarla. Para intercambiar dos, toca Mover.']);
    assert.deepEqual(C.TX.moveTo, ['Now tap where {t} should go. The two swap places.', 'Tippe jetzt dahin, wo {t} hin soll. Die beiden tauschen die Plätze.', 'Ahora toca dónde debe ir {t}. Las dos cambian de sitio.']);
    assert.deepEqual(C.TX.intoDone, ['{a} is now inside {b}.', '{a} liegt jetzt in {b}.', '{a} está ahora dentro de {b}.']);
    assert.deepEqual(C.TX.recNote, ['Your recipes come from the food photos you post in Chat.', 'Deine Rezepte kommen von den Essensfotos, die du im Chat teilst.', 'Tus recetas salen de las fotos de comida que publicas en el chat.']);
    /* his word: "what will be in what box". Nothing a person reads in the editor says "tile" */
    for (const k of Object.keys(C.TX)) assert.ok(!/\btiles?\b/i.test(C.TX[k][0]), k + ': ' + C.TX[k][0]);
    /* no follower counts, and "Recipes" stays the word */
    for (const k of keys) for (const s of C.TX[k]) assert.ok(!/follower|Follower|seguidor|\bmeals?\b|Mahlzeit|\bcomidas\b/i.test(s.replace(/fotos de comida/, '')), k + ': ' + s);
});

test('nothing of the flat list is left: no list of links, no arrows, no "Change something", no picture of the page that cannot be tapped', () => {
    const g = code(guide);
    for (const v of ['home', 'inside']) assert.ok(!new RegExp('\\n        ' + v + ': \\(\\) => ').test(guide), 'no screen ' + v);
    assert.ok(guide.includes('        done: () => boxView(),') && guide.includes('        links: () => boxView(),'), 'the guide\'s last step and "Your page" are the same box');
    for (const a of ['data-g="up"', 'data-g="down"', 'data-g="totop"', 'data-g="edit"', 'data-g="inside"', 'data-g="inup"', 'data-g="indown"', "a === 'up'", "a === 'down'", "a === 'totop'", "push('home'", "'home'", 'C.moveLink(', 'C.moveIn(', 'previewHTML', 'pk-previn', 'pk-lopen', 'pk-tophint']) assert.ok(!g.includes(a), a + ' is gone');
    for (const k of ['doneChange', 'doneEmpty', 'donePrev', 'linksQ', 'linksS', 'linksNone', 'up', 'down', 'toTop', 'toTopS', 'isTopS', 'inRow', 'inQ', 'inS', 'inNone', 'inAdd', 'inSee', 'inFirst', 'hImportS']) assert.equal(C.TX[k], undefined, k + ' went with the list');
    for (const c of ['.pk-lopen', '.pk-ib', '.pk-bin', '.pk-inrows', '.pk-infull', '.pk-prevframe', '.pk-previn', '.pk-hrows2', '.pk-h3']) assert.ok(!new RegExp(c.replace('.', '\\.') + '[ ,:\\[{]').test(code(kcss)), c + ' went with the list');
    /* an old draft that was left on "Change something" opens on the box, which was the screen before it */
    const now = Date.parse('2026-12-25T10:00:00Z'); assert.deepEqual(C.read(JSON.stringify({ v: 1, uid: U, at: now, kit: {}, stack: ['add', 'bio', 'done', 'home'] }), U, now).stack, ['add', 'bio', 'done']);
    /* the first screen ("My page", page-guide.js list) still leads there with one row */
    assert.match(guide, /row\('links', IC\.link, tr\('hLinks', \{ n \}\), names \|\| tr\('hNone'\)\)/);
});

test('wiring: a tap on the box, Back one step, the line that says what to tap, and a message that can be seen', () => {
    /* a tap on the box is the editor's, only on the box's own screens */
    assert.match(guide, /const pe = g && e\.target\.closest \? e\.target\.closest\('\[data-pe\]'\) : null; if \(pe && BOX\[top\(\)\]\) \{ e\.preventDefault\(\); onBox\(pe\); return; \}/); assert.match(guide, /const BOX = \{ links: 1, done: 1 \};/);
    const on = between(guide, '    function onBox(btn) {', '    /* Move and "Put it inside": a tap on a box while one of them is on */');
    for (const a of ['close', 'full', 'pick', 'open', 'tile', 'thing', 'go', 'add', 'addchan', 'addin', 'me', 'bio', 'rec']) assert.ok(on.includes("a === '" + a + "'"), a);
    for (const m of (gcore.slice(gcore.indexOf('    const TILE_RE')).matchAll(/data-pe="([a-z]+)"/g))) assert.ok(on.includes("a === '" + m[1] + "'"), 'the box draws data-pe="' + m[1] + '" and onBox knows it');
    /* opening: one box at a time, a second level only inside "More links"; the panel is the page's own pop-down */
    assert.match(on, /if \(inner\) \{ b\.open2 = b\.open2 === ref \? '' : ref; b\.anim = b\.open2; \}\n            else \{ b\.open = b\.open === ref \? '' : ref; b\.open2 = ''; b\.anim = b\.open; \}/);
    /* Back and Escape: out of Move, then the inner box, then the box, then the screen before. One step each. */
    const back = between(guide, '    function back() {', '    function onClick(e) {'); assert.ok(back.indexOf('if (boxBack()) return false;') > 0 && back.indexOf('if (boxBack()) return false;') < back.indexOf('if (g.stack.length <= 1) return true;'));
    assert.match(back, /if \(!g\.unsaved && was !== 'link' && was !== 'chan' && was !== 'add'\) g\.kit = clone\(g\.server \|\| \{\}\);/, 'a sheet that stores on its own Save has nothing to take back');
    /* Move: a worded square button beside Back, pressed while on; while on, the foot says what to tap next and holds ONE button */
    const paint = between(guide, '    function paint(keep) {', '    /* Back: one screen back.');
    assert.match(paint, /mv\.className = 'pe-move'; mv\.setAttribute\('data-g', 'pemove'\)/); assert.match(paint, /mv\.setAttribute\('aria-pressed', String\(on\)\)/);
    assert.match(guide, /foot: busy \? '<p class="pe-say" id="peSay" role="status" aria-live="polite">' \+ esc\(sayNow\(\)\) \+ '<\/p><button type="button" class="ld-btn ' \+ \(b\.mode === 'move' \? 'ld-btn--primary' : 'ld-btn--glass'\) \+ ' ld-btn--block pe-done" data-g="pedone">'/);
    assert.match(kcss, /\.pe-move \{[^}]*min-height: 48px;[^}]*border-radius: 14px;/); assert.match(kcss, /\.pe-foot \.pe-done \{ min-height: 54px; font-size: 17px; \}/);
    for (const r of [...code(kcss).matchAll(/([^{}]*\.pe-[^{}]*)\{([^{}]*)\}/g), ...code(pcss).matchAll(/([^{}]*\.pe-[^{}]*)\{([^{}]*)\}/g)]) assert.ok(!/border-radius:\s*(50%|999px|9999px)/.test(r[2]), 'no circle for a control: ' + r[1].trim());
    /* a message: inside the editor's own layer (the app's toast lies under a full page), said aloud, gone by itself, over the foot */
    const msg = between(guide, '    function msgBar(m) {', '    const rpc = ');
    assert.match(guide, /const toast = m => \{ try \{ if \(g && g\.ov && g\.ov\.isConnected && !g\.leaving\) return msgBar\(m\); \} catch \(e\) \{ \} try \{ io\(\)\.toast\(m\); \} catch \(e\) \{ \} \};/);
    assert.match(msg, /bar\.className = 'pk-msg'; bar\.setAttribute\('role', 'status'\); bar\.setAttribute\('data-noi18n', ''\); g\.ov\.appendChild\(bar\);/); /* 25 Dec 2026, later ("Always fix the things you might trip over"): the message no longer floats over the row above the foot; the foot grows and it sits on it (bars(), tests/page-edit-fixes-20261225.test.cjs) */ assert.match(msg, /bar\.classList\.add\('on'\); bars\(\);/); assert.match(msg, /setTimeout\(/);
    assert.match(kcss, /\.pk-msg \{ position: absolute; z-index: 10;/);
    /* a failing save says so on this screen and keeps what the server has */
    assert.match(guide, /if \(res && res\.why\) showErrors\(\[res\]\); else toast\(tr\('notSaved'\)\);/); assert.equal(C.TX.notSaved.length, 3);
    /* nothing opens by itself, nothing is dragged, nothing new is stored or called */
    assert.ok(!/setInterval\(/.test(code(guide)), 'nothing ticks or opens by itself');
    assert.equal(count(code(guide), /rpc\('page_kit_set', \{ p_kit: r\.kit \}\)/g), 2, 'the same two places save the page as before: a saved page\'s own Save, and the guide\'s last step'); assert.equal(count(code(guide), /functions\/v1\//g), 1, 'and one call to the bring-over');
    assert.ok(!/fetch\(|XMLHttpRequest|localStorage|document\./.test(code(gcore)), 'the rules and the markup are pure');
    /* reduced motion: what moves in the box moves only for people who did not ask for less; the opening panel follows the page */
    assert.match(pcss, /@media \(prefers-reduced-motion: no-preference\) \{\n    \.pe-box \.pe-new \{ transition: box-shadow \.5s ease; \}\n    \.pe-busy \.pe-pick, \.pe-busy \.pe-fix\.pe-pick \{ transform: scale\(\.955\); transition: transform \.16s ease; \}\n\}/);
    assert.match(kcss, /@media \(prefers-reduced-motion: reduce\) \{\n    \.pk-msg \{ transition: none; transform: none; \}\n    \.pe-foot \.pe-say\.pe-again \{ animation: none; \}\n\}/); assert.match(guide, /const reduced = \(\) => /);
    /* type: the edit state draws in the box at the box's sizes (12 px floor, as the page), the screen around it at 14 px and up */
    for (const r of code(pcss).matchAll(/([^{}]*\.pe-[^{}]*)\{([^{}]*)\}/g)) for (const m of r[2].matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 12, r[1].trim() + ': ' + m[1]);
    for (const m of code(kcss).matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 14, 'page-kit.css: ' + m[1]);
    /* the copies the server function reads are the app's own files */
    assert.ok(read('supabase/functions/creator-prep/guide-core.ts').includes('function editSlots(kit, o) {') && read('supabase/functions/creator-prep/kit-core.ts').includes('const ed = !!o.edit,'));
});

test('the data shape and the rule are untouched by everything the editor does', () => {
    let kit = LENA(); shapeOk(kit);
    const steps = [k => C.swap(k, 'l0', 'l1'), k => C.putInside(k, 'l2', 'l1').kit, k => C.swap(k, 'l1.0', 'l1.3'), k => C.takeOut(k, 1, 0).kit, k => C.setThing(k, 2, -1, L('Gift card', 'gift')), k => C.swap(k, 'l3', 'l0'), k => C.settle(k, { uid: U })];
    for (const f of steps) { const before = clone(kit), next = f(kit); assert.deepEqual(kit, before, 'no step changes the kit it was given'); kit = next; shapeOk(kit); assert.deepEqual(Object.keys(kit).sort(), ['bio', 'codes', 'contact', 'links', 'social']); }
    assert.equal(kit.bio, 'Low-carb dinners in 20 minutes. Berlin.'); assert.equal(kit.codes[0].code, 'LENA10'); assert.equal(kit.contact.email, 'hallo@lena-kocht.example'); assert.equal(Object.keys(kit.social).length, 3);
    /* no SQL and no server function came with this change */
    assert.ok(!fs.readdirSync(path.join(root, 'supabase/tx')).some(f => /edit|editor/.test(f) && /20261225/.test(f)));
    /* the documents say it */
    const dec = read('DECISIONS.md'); assert.ok(dec.includes('the editor is the box') && dec.includes('It\'s confusing to set up what will be in what box.'));
    assert.ok(read('SCREEN_MAP.md').includes('the editor is the box')); assert.ok(read('TESTING.md').includes('tests/page-edit-20261225.test.cjs')); assert.ok(read('ARCHITECTURE.md').includes('editBento'));
});
