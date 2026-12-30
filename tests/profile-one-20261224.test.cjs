'use strict';
/* 24 Dec 2026, evening: ONE profile editor, and a profile that reads top to bottom (DECISIONS.md "one profile editor, a link is never
   shown twice"). Emmanuel, on three screenshots of his own profile:
   "This whole thing is still messy. Most people won't even scroll down. We need to unify everything. It's so confusing."
   and, on the profile view: "the social media should go somewhere else ... why are we doing circles when the whole time we were
   doing not circles ... Let's remove followers because our app is not about followers. We don't want to do that to people ... We
   should also have current weight and starting weight ... edit profile, share profile, and then the 3 dots ... even more confusing".
   What this file holds:
   - one way in: every "Edit profile" opens the one list (page-guide.js "list"); the long form and its handlers are gone
   - each section of the old form is one small screen, and what it stores did not change (the save code is run here)
   - a link is never shown twice: nothing pinned above the food, a plain network link is a symbol, 0 / 1 / 2 / 3 / 4 / 8 links
   - the profile view: link, symbols (rounded squares), sentence, chips, numbers (no followers; my weights), two buttons
   - weight privacy: mine on my own view, another member's only when their switch already sends it, never to a visitor
   - three languages for every word, no blue button, nothing under 14 px, 48 px targets */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const K = require('../page-kit-core.js'), C = require('../page-guide-core.js'), OE = require('../own-entries.js');
const idx = read('index.html'), g = read('page-guide.js'), pp = read('profile-page.js'), pk = read('page-kit.js'), yd = read('your-details.js');
const css = read('page-kit.css'), pcss = read('profile-page.css');
const count = (s, re) => (s.match(re) || []).length;

test('one way in: every Edit profile opens the one list, or the small screen it names', () => {
    assert.match(idx, /R2\.editProfile = function\(view\)\{ try \{ return !!\(window\.LowiPageGuide && LowiPageGuide\.open && LowiPageGuide\.open\(view \? \{view\} : undefined\)\); \}/);
    assert.match(idx, /if \(v === "edit"\) \{ R2\.editProfile\(p\.getAttribute\("data-view"\) \|\| ""\); return; \}/, 'the Profile tab');
    assert.match(idx, /if \(v === "edit"\) \{ editHere\(b\.getAttribute\("data-view"\) \|\| ""\); return; \}/, 'the member card');
    assert.match(idx, /function editHere\(view\)\{ R2\.editProfile\(typeof view === "string" \? view : ""\); \}/);
    assert.match(idx, /function openEdit\(\)\{ editHere\(\); \}/);
    assert.match(idx, /class="r2-signpill" data-r2p="edit" data-view="bday"/, 'the star sign opens the birthday screen');
    assert.match(idx, /data-r3="edit" data-view="bday"><span class="r3-ti">/, '"Add your birthday" opens the birthday screen');
    assert.match(idx, /case "mbti-pick": if \(!\(window\.LowiPageGuide && LowiPageGuide\.open && LowiPageGuide\.open\(\{view:"mbti"\}\)\)\) mbtiSheet\(\); break;/);
    assert.match(pp, /function edit\(view\) \{[^]*?W\.LowiPageGuide\.open\(view \? \{ view \} : undefined\); return;/, 'my page');
    assert.match(pk, /function edit\(view\) \{ const G = W\.LowiPageGuide; return G && G\.open \? G\.open\(\{ view: view \|\| 'page' \}\) : null; \}/, 'my empty page, my Links tab');
    assert.match(yd, /function screen\(view\) \{ try \{ if \(W\.LowiR2 && LowiR2\.editProfile\) return LowiR2\.editProfile\(view\); \}/, 'Your details');
    for (const [id, view] of [['name', 'me'], ['bday', 'bday'], ['goals', 'goals'], ['conds', 'health']]) assert.ok(new RegExp("case '" + id + "': screen\\('" + view + "'\\); return;").test(yd), id);
    assert.match(g, /W\.LowiPageGuide = \{ open, refresh, _g: \(\) => g \};/);
    /* the screens that need no page and no account open at once; the page's own things wait for the server */
    assert.match(g, /const LOCAL = \{ list: 1, me: 1, bday: 1, goals: 1, health: 1, mbti: 1, weight: 1, pub: 1 \};/);
    assert.match(g, /if \(!local && !meId\(\)\) \{ toast\(tr\('signIn'\)\); return null; \}/);
});

test('the long form is gone: its markup, its Save, its handlers, its second switch, its styles', () => {
    for (const old of ['function editHTML', 'function saveEdit', 'function decorateEdit', 'data-r2p="saveedit"', '"saveedit"', 'r2eName', 'id="r2eB"', 'r2eSign', 'data-r2etag', 'data-r2enone', 'r2eOwnG', 'r2eOwnC', 'r2eCondNote',
        '"rmphoto"', 'r3-ewt', 'r3-bnote', 'r2-esign', 'r2-econd', '<h2>Edit profile</h2>', 'LowiPageKit.rowHTML', 'feedMoreMount']) assert.ok(!idx.includes(old), 'index.html still has ' + old);
    for (const old of ['openOwnMore', 'ownRowsHTML', 'pp-ownmore', 'pp-pubrow', 'edit-posts', "tr('followers')", "tr('moreMe')"]) assert.ok(!pp.includes(old), 'profile-page.js still has ' + old);
    assert.ok(!/function editAt|r2eName|r2-edit/.test(yd), 'Your details no longer scrolls into the form');
    /* the onboarding kept everything it shared with the form */
    for (const keep of ['function condBlock(', 'function ownAdd(inp)', 'e.target.closest("[data-r2tag]")', 'e.target.closest("[data-r2none]")', 'e.target.closest("[data-r2cy]")', 'return bad(bdx("chk"), q("y"));'])   /* 30 Dec 2026: the shopping step is out of the setup; the birthday page checks in three languages */
        assert.ok(idx.includes(keep), 'setup still has ' + keep);
});

test('the list: three groups, eleven rows at most, each opening one screen; no Save, one filled button only while the page is empty', () => {
    const a = g.indexOf('        list: () => {'), b = g.indexOf('        extras: () => {', a), list = g.slice(a, b);
    assert.ok(a > 0 && b > a);
    const order = [...list.matchAll(/row\('([a-z]+)',/g)].map(m => m[1]);
    assert.deepEqual(order, ['me', 'bio', 'links', 'extras', 'retry', 'bday', 'goals', 'mbti', 'health', 'pub', 'weight', 'settings']);
    assert.deepEqual([...list.matchAll(/group\('([a-z]+)', tr\('([a-zA-Z]+)'\)/g)].map(m => m[1] + ':' + m[2]), ['see:gSee', 'about:gAbout', 'who:gWho']);
    assert.match(list, /return \{ q: tr\('listQ'\), s: tr\('homeS'\), body: [^\n]*, go: null, skip: false \};/, 'no Save on the list');
    /* 30 Dec 2026 (DECISIONS.md "the owner fills a member's link page"): the note about links the team put there has one too; it is an either/or
       with the empty page's button, so the screen still never shows two */
    assert.equal(count(list, /ld-btn--primary/g), 2, 'one filled button on the screen: the note or the empty page, never both');
    assert.match(list, /const fl = g\.page === 'ok' && !g\.unsaved \? g\.filled : null/); assert.match(list, /if \(g\.page === 'ok' && !g\.unsaved\) see \+= [^\n]*\n\s+else if \(g\.page === 'ok'\) cta = /);
    assert.match(list, /else if \(g\.page === 'ok'\) cta = '<div class="pk-cta">[^\n]*data-g="row" data-a="guide">' \+ esc\(tc\('addLinks'\)\)/, 'and only for a page that is still empty');
    assert.deepEqual(C.TX.listQ, ['Your profile', 'Dein Profil', 'Tu perfil']);
    assert.deepEqual(C.TX.homeS, ['Tap what you want to change.', 'Tippe auf das, was du ändern willst.', 'Toca lo que quieras cambiar.']);
    assert.deepEqual(K.TX.addLinks[0], 'Add your links');
    /* a row is one line of at least 48 px: icon, name, what is there now */
    assert.match(css, /\.pk-row \{ display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px;/);
    assert.match(css, /\.pk-g\[data-view="list"\] \.pk-gfoot \{ display: none; \}/);
    assert.match(css, /@media \(max-width: 359px\) \{\n    \.pk-row \{ min-height: 56px; \}\n    \.pk-rt \{ flex-direction: column;/, 'a narrow phone: the value moves under the name');
    /* "See my page" costs the list no row */
    assert.match(g, /see\.className = 'pk-see'; see\.setAttribute\('data-g', 'row'\); see\.setAttribute\('data-a', 'see'\);/);
    /* every row leads somewhere */
    for (const arg of ['extras', 'guide', 'retry', 'settings', 'bio', 'links', 'see']) assert.ok(g.includes("arg === '" + arg + "'"), arg);
    assert.match(g, /if \(LOCAL\[arg\] && arg !== 'list'\) push\(arg\);/);
});

test('each section of the old form is one small screen: one question, at most two fields, one teal Save, a worded Back', () => {
    /* 25 Dec 2026, rewritten ("the editor is the box"; Emmanuel: "It's confusing to set up what will be in what box."): the editor's
       own home ("Change something") is gone, so these seven small screens end where "Your page" (links) begins */
    const a = g.indexOf('\n        me: () => {'), b = g.indexOf('        links: () => boxView(),', a), src = g.slice(a, b); assert.ok(a > 0 && b > a); assert.ok(!g.includes('        home: () => {'));
    const views = {}; for (const m of src.matchAll(/\n        ([a-z]+): \(\) => \{([^]*?)\n        \},/g)) views[m[1]] = m[2];
    assert.deepEqual(Object.keys(views), ['me', 'bday', 'goals', 'health', 'mbti', 'weight', 'pub']);
    for (const v of ['me', 'bday', 'goals', 'health']) { assert.ok(count(views[v], /field\(\{|ownRowHTML\(/g) <= 2, v + ': two fields at most'); assert.match(views[v], /go: \{ label: tr\('save'\), fn: \(\) => \{/, v + ' saves itself'); assert.match(views[v], /saved\(\); \} \}, skip: null/); }
    for (const v of ['mbti', 'weight', 'pub']) assert.match(views[v], /go: null, skip: null \};\s*$/, v + ': a tap is the save, no button');
    for (const v of Object.keys(views)) assert.ok(!/ld-btn--primary/.test(views[v]), v + ': the one filled button is the guide\'s own Save');
    assert.match(g, /const canBack = g\.stack\.length > 1 \|\| \(v !== 'list' && v !== 'wait' && \(!!LOCAL\[v\] \|\| v === 'links'\)\);/, 'a screen opened alone keeps its worded Back');
    assert.match(g, /else if \(a === 'back'\) \{ if \(back\(\) === true\) shut\(\); \}/);
    assert.match(g, /function leave\(\) \{ g\.err = \{\}; g\.val = \{\}; g\.more = false; if \(g\.stack\.length > 1\) \{ g\.stack\.pop\(\); paint\(\); \} else shut\(\); \}/, 'Back and Save go one step');
    /* the same checks, said at the field */
    assert.match(views.me, /if \(!String\(v\.name \|\| ''\)\.trim\(\)\) return failAt\('name', 'e_need'\);/);
    assert.match(views.me, /max: 40,/);
    assert.match(views.bday, /attrs: ' required min="1920-01-01" max="' \+ esc\(d\.today\) \+ '"'/);
    assert.match(views.bday, /if \(!pe\.bdayOk\(nb\)\) return failAt\('bday', nb \? 'e_bdayChk' : 'e_bdayNeed'\);/);
    assert.match(g, /if \(v === 'bday'\) \{ const n = g\.ov\.querySelector\('#pkSign'\); if \(n\) n\.innerHTML = signLine\(el\.value\); \}/, 'the star sign follows the date');
    assert.match(views.health, /esc\(tr\('healthHint'\)\)/);
    assert.deepEqual(C.TX.healthHint, ['Stays on this phone. A note for you, not medical advice.', 'Bleibt auf diesem Handy. Eine Notiz für dich, keine medizinische Beratung.', 'Se queda en este móvil. Es una nota para ti, no un consejo médico.']);
    assert.match(views.weight, /tr\('weightNeed'\)/); assert.equal(C.TX.weightNeed[0], 'Add your weight in Profile first');
    assert.match(views.weight, /PE\(\)\.get\(\)/); assert.match(g, /PE\(\)\.toggleWeight\(\); paint\(true\);/, 'the same switch as before (LowiR3.toggleWeight)');
    assert.match(views.mbti, /d\.types\.map\(x => '<button type="button" class="pk-type" data-g="type"/);
    assert.match(g, /else if \(a === 'type'\) \{ PE\(\)\.setMbti\(arg \|\| ''\);/);
    /* her own goal or note: the rules of own-entries.js, Enter adds, Save loses nothing typed */
    assert.match(g, /if \(e\.target\.getAttribute\('data-v'\) === 'own'\) \{ ownAdd\(false\); return; \}/);
    assert.match(g, /fn: \(\) => \{ if \(!ownAdd\(true\)\) return; PE\(\)\.saveGoals\(v\.sel, v\.list\); saved\(\); \}/);
    assert.match(g, /fn: \(\) => \{ if \(!ownAdd\(true\)\) return; PE\(\)\.saveHealth\(v\.sel, v\.list, v\.none\); saved\(\); \}/);
});

/* the save code of index.html (LowiR2.profileEdit), run as it is: what each small screen stores is what the form's one Save stored */
function bridge(state) {
    const a = idx.indexOf('function editDone(){'), b = idx.indexOf('/* Edit profile: the one list, or one of its small screens', a);
    assert.ok(a > 0 && b > a, 'the bridge is there');
    const log = { save: 0, push: 0, backup: 0, theme: 0, refresh: 0 };
    const CONDS = [['PCOS', 'PCOS'], ['IR', 'Insulin resistance'], ['Pre', 'Pre-diabetes']];
    const box = { R2: { S: () => state, save: () => log.save++, applyTheme: () => log.theme++, X: () => ({ pushProfile: () => log.push++, backupNow: () => log.backup++ }), refreshMe: () => log.refresh++ },
        LowiFood: { meP: () => ({}) },
        goalList: () => [['Energy', 'More energy'], ['Skin', 'Better skin'], ['Weight', 'Lose weight']], isCond: t => CONDS.some(c => c[0] === t),
        condsFor: (gender) => CONDS.filter(c => !(gender === 'm' && c[0] === 'PCOS')), signOf: b => (b ? { g: '*', n: 'Leo' } : null),
        bdayOk: b => /^\d{4}-\d\d-\d\d$/.test(b) && b >= '1920-01-01' && b <= '2026-12-24', cleanCondNote: x => String(x || '').trim(), todayISO: () => '2026-12-24',
        pickPhoto: f => f('data:image/png;base64,new'), setPhoto: u => { state.user.avatar = u; }, dropOld: () => {}, /* 29 Dec 2026: the whole photo of the old picture leaves the server (avatar-photo.js) */ console,
        LowiOwnEntries: OE, LowiMbti: { get: () => state.mbti || '', set: v => { state.mbti = v; }, types: () => [['INTJ', 'Architect']] } };
    box.window = box;
    vm.runInNewContext(idx.slice(a, b), box);
    return { PE: box.R2.profileEdit, log };
}

test('what each screen stores is unchanged: the same keys, the same rules, the same tail after every save', () => {
    const S = { user: { name: 'Lena', bday: '1990-03-01', tags: ['Energy', 'IR'], gender: 'f', noCond: false }, health: { own: { goals: ['sleep better'], conds: [] } } };
    const { PE, log } = bridge(S);
    let d = PE.get();
    assert.deepEqual([d.name, d.bday, d.goalsOn, d.condsOn, d.ownGoals, d.none, d.hasWeight, d.showWeight], ['Lena', '1990-03-01', ['Energy'], ['IR'], ['sleep better'], false, false, false]);
    /* name: trimmed, 40 at most, never emptied */
    assert.equal(PE.saveName('   '), false); assert.equal(S.user.name, 'Lena');
    assert.equal(PE.saveName('  ' + 'A'.repeat(60) + ' '), true); assert.equal(S.user.name, 'A'.repeat(40));
    /* birthday: required, checked, never cleared */
    assert.equal(PE.saveBday(''), false); assert.equal(PE.saveBday('1800-01-01'), false); assert.equal(S.user.bday, '1990-03-01');
    assert.equal(PE.saveBday('1961-07-30'), true); assert.equal(S.user.bday, '1961-07-30');
    /* goals: only the goal chips change; the conditions and the own notes stay as they are */
    PE.saveGoals(['Skin', 'Weight', 'Nonsense'], ['walk daily']);
    assert.deepEqual(S.user.tags, ['Skin', 'Weight', 'IR']); assert.deepEqual(S.health.own, { goals: ['walk daily'], conds: [] });
    /* health notes: only the conditions change; PCOS is mirrored into S.health as before; own notes live in S.health.own */
    PE.saveHealth(['PCOS'], ['Hashimoto'], false);
    assert.deepEqual(S.user.tags, ['Skin', 'Weight', 'PCOS']); assert.equal(S.health.pcos, true); assert.deepEqual(S.health.own, { goals: ['walk daily'], conds: ['Hashimoto'] }); assert.equal(S.user.noCond, false);
    /* "None of these" is only stored when nothing is picked and nothing is typed */
    PE.saveHealth([], [], true); assert.deepEqual(S.user.tags, ['Skin', 'Weight']); assert.equal(S.user.noCond, true); assert.equal(S.health.pcos, false);
    PE.saveHealth(['IR'], [], true); assert.equal(S.user.noCond, false);
    /* a note that did not fit in six chips is kept, never lost */
    S.health.condNote = 'Asthma'; S.health.own = { goals: [], conds: ['a', 'b', 'c', 'd', 'e', 'f'] }; PE.saveGoals(['Energy'], []);
    assert.equal(S.health.condNote, 'Asthma'); assert.deepEqual(S.health.own.conds, ['a', 'b', 'c', 'd', 'e', 'f']);
    /* nothing of it is in the account part */
    assert.ok(!JSON.stringify(S.user).includes('Hashimoto') && !JSON.stringify(S.user).includes('Asthma'));
    /* every save: store, theme, profile push, backup, header: once each */
    const n = log.save; assert.ok(n >= 6); assert.equal(log.push, n); assert.equal(log.backup, n); assert.equal(log.theme, n); assert.equal(log.refresh, n);
    /* photo and type */
    PE.photo(() => { }); assert.equal(S.user.avatar, 'data:image/png;base64,new'); PE.dropPhoto(); assert.equal(S.user.avatar, undefined);
    PE.setMbti('INTJ'); assert.equal(PE.get().mbti, 'INTJ');
    /* a man is not offered PCOS, and it is never mirrored for him */
    const M = { user: { name: 'Tom', bday: '1988-01-01', tags: [], gender: 'm' }, health: {} }, m = bridge(M).PE;
    assert.ok(!m.get().conds.some(c => c[0] === 'PCOS')); m.saveHealth(['PCOS', 'IR'], [], false); assert.deepEqual(M.user.tags, ['IR']); assert.equal(M.health.pcos, false);
    /* the keys, in the source: nothing new is written */
    const a = idx.indexOf('function editDone(){'), src = idx.slice(a, idx.indexOf('/* Edit profile: the one list', a));
    assert.deepEqual([...new Set([...src.matchAll(/s\.(user|health)\.([a-zA-Z]+) =/g)].map(x => x[1] + '.' + x[2]))].sort(), ['health.condNote', 'health.pcos', 'user.bday', 'user.name', 'user.noCond', 'user.tags']);
    assert.ok(!/localStorage|fetch\(|rpc\(/.test(src), 'the screens store through the app\'s own save, nothing else');
});

/* changed 24 Dec 2026, night (the page is one bento box; DECISIONS.md "the page is one bento box"; Emmanuel: "if someone opens a link
   tree, everything is in the first page, in the first click"): the Links tab, the symbol row and "Show all N links" are gone. The
   rule this test holds did not change: every link is on the page exactly ONCE, in the member's order. It is a tile in the tray now
   (the first one big), a network account is a channel tile, and past seven tiles the rest waits in the "+N more" box. */
test('a link is never shown twice: nothing above the food, every link button under Links; 0, 1, 2, 3, 4 and 8 links', () => {
    const o = { l: 'en', name: 'Lena' }, box = { w: 390, h: 844 }, M = { name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '', recipes: [] };
    const draw = k => { const B = K.bento(k, 0, box, o); return { B, page: K.bentoHTML(B, M, o), all: K.bentoHTML(B, M, o) + (B.slots.more.length ? K.boxHTML(B, 'more', o) : '') }; };
    for (const n of [0, 1, 2, 3, 4, 8]) {
        const k = { links: Array.from({ length: n }, (_, i) => ({ t: 'Link ' + (i + 1), u: 'https://lena-kocht.example/l' + i })) };
        const d = draw(k), S = d.B.slots;
        assert.equal(!!S.high, n > 0, n + ' links: the first one is the big tile');
        assert.equal(S.more.length, n > K.CAP ? n - (K.CAP - 1) : 0, n + ' links: seven tiles at most, the rest behind "+N more"');
        assert.equal(count(d.page, /class="pb-t pb-(high|mid|small)[^"]*" href="/g), Math.min(n, n > K.CAP ? K.CAP - 1 : K.CAP));
        assert.equal(count(d.all, /class="pb-t pb-(high|mid|small|boxt)[^"]*" href="/g), n); assert.equal(d.page.includes('+2 more'), n === 8);
        for (let i = 0; i < n; i++) assert.equal(count(d.all, new RegExp('>Link ' + (i + 1) + '<', 'g')), 1, 'Link ' + (i + 1) + ' is drawn once');
        if (n) assert.ok(d.all.indexOf('>Link 1<') < d.all.indexOf('>Link ' + n + '<') || n === 1, 'in the member\'s order');
        assert.equal(S.soc.length, 0, 'no channel tile for a link that is no network account');
    }
    /* his own case: ONE link, a plain "Instagram". It is one channel tile, and there is no other tile */
    const one = { links: [{ t: 'Instagram', u: 'https://www.instagram.com/lena.cooks' }] }, d1 = draw(one);
    assert.equal(d1.B.slots.high, null); assert.equal(count(d1.page, /class="pb-t /g), 1);
    assert.equal(count(d1.page, /class="pb-t pb-soc pb-k-instagram"/g), 1); assert.ok(d1.page.includes('href="https://www.instagram.com/lena.cooks"'));
    /* a network link she gave her own words to keeps them: they are the tile's line (they say something a symbol cannot) */
    const own = { links: [{ t: 'My recipes on Insta', u: 'https://www.instagram.com/lena.cooks' }] }, d2 = draw(own);
    assert.equal(count(d2.page, /class="pb-t /g), 1); assert.ok(d2.page.includes('<span>My recipes on Insta</span>') && d2.page.includes('@lena.cooks. My recipes on Insta (opens in a new tab)"'));
    /* a second account on the same network: one tile for the network, and it opens a box with both (the old page kept one as a button) */
    const two = { social: { instagram: 'https://www.instagram.com/lena.cooks' }, links: [{ t: 'Instagram', u: 'https://www.instagram.com/lena.privat' }] }, d3 = draw(two);
    assert.equal(count(d3.page, /class="pb-t /g), 1); assert.ok(d3.page.includes('data-pb="open" data-k="net:instagram"') && d3.page.includes('2 channels'));
    const inbox = K.boxHTML(d3.B, 'net:instagram', o); assert.equal(count(inbox, /class="pb-t pb-soc pb-chan/g), 2); assert.ok(inbox.includes('lena.cooks') && inbox.includes('lena.privat'), 'nothing is dropped');
    /* the same account twice (symbol and plain button): once */
    const same = { social: { instagram: 'https://www.instagram.com/lena.cooks' }, links: [{ t: 'Instagram', u: 'https://instagram.com/lena.cooks/' }] }, d4 = draw(same);
    assert.equal(d4.B.slots.soc[0].n, 1); assert.equal(count(d4.page, /class="pb-t /g), 1); assert.ok(!d4.page.includes('data-pb="open" data-k="net:instagram"'));
    /* what is saved is tidied the same way, so the list and the page agree */
    assert.deepEqual(C.tidy(one).links || [], []); assert.equal(C.tidy(one).social.instagram, 'https://www.instagram.com/lena.cooks');
    /* the words say where a link lands now */
    /* 25 Dec 2026, rewritten (Emmanuel: "It's confusing to set up what will be in what box."): the list and its one sentence about the
       order are gone. Each link says where it is, on its own sheet, and the dashed box says where the next one lands. */
    assert.equal(C.TX.linksS, undefined);
    assert.deepEqual([C.TX.wBig[0], C.TX.wMid[0], C.TX.wSmall[0], C.TX.wMore[0]], ['The big box on your page.', 'A medium box on your page.', 'A small box on your page.', 'Behind “More links” on your page.']);
    assert.deepEqual(C.TX.landMid, ['It lands here, in a medium box.', 'Er landet hier, in einer mittleren Kachel.', 'Va aquí, en una casilla mediana.']); assert.deepEqual(C.TX.landMidUp, ['It goes in the row above, as a medium box.', 'Er kommt in die Reihe darüber, als mittlere Kachel.', 'Va en la fila de arriba, como casilla mediana.']);
    assert.deepEqual(C.TX.landMore, ['The first screen is full. It goes behind “More links”.', 'Der erste Bildschirm ist voll. Er kommt hinter „Weitere Links“.', 'La primera pantalla está llena. Va detrás de «Más enlaces».']);
    for (const k of Object.keys(C.TX)) for (const s of C.TX[k]) assert.ok(!/top of your page|ganz oben auf deiner Seite|arriba en tu página|round symbol|rundes Symbol|Runde Symbole|redondo|Links tab|under “Links”|unter „Links“|en «Enlaces»/i.test(s), k + ': ' + s);
    assert.ok(!/is-feat/.test(read('page-kit-core.js').replace(/\/\*[\s\S]*?\*\//g, '')) && !/is-feat/.test(draw({ links: [{ t: 'A', u: 'https://lena-kocht.example/', f: true }] }).page), 'no link is drawn as the pinned one');
});

/* changed 24 Dec 2026, night (the page is one bento box; Emmanuel: "I like this Japanese bento box style ... Even the profile picture,
   everywhere, even the bio" and "I liked how we had it before where the profile picture was in the middle"): the stacked header
   (.pp-hero), the symbol row, the numbers row and the two big buttons are gone. The header compartment reads picture, name, link,
   sentence; the chips, the two food numbers and the weight are in the About box one tap away; the controls are small rounded
   squares in the header's corners. What this test holds did not change: that order, no circles for controls, no follower number,
   exactly two controls on my own page. */
test('the profile view reads top to bottom: picture, name, link, symbols, sentence, chips, numbers, two buttons', () => {
    const core = read('page-kit-core.js'), h0 = core.indexOf('    function headHTML('), head = core.slice(h0, core.indexOf('    function bentoHTML(', h0));
    assert.ok(h0 > 0); const at = x => { const i = head.indexOf(x); assert.ok(i > 0, x); return i; };
    /* changed 28 Dec 2026 (the owner on another member's page: "the world button there, so random. Even the follow button is so random"): the photo is a button of its own now, so the words are written first in the code; what is DRAWN keeps the order (next lines) */
    assert.ok(at('class="pb-av"') > 0 && at('class="pb-n"') < at('class="pb-l"') && at('class="pb-l"') < at('class="pb-bio"'), 'picture, name, link, sentence');
    const shown = K.headHTML({ name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '<b>L</b>' }, 'Low-carb dinners.', { l: 'en' });
    assert.ok(shown.indexOf('class="pb-av"') < shown.indexOf('<b>Lena</b>'), 'the picture comes first');
    const mem = K.headHTML({ name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '<b>L</b>', photo: 'See the photo', acts: '<div class="pb-do">ACTS</div>' }, 'Low-carb dinners.', { l: 'en' }), seq = ['data-pp="photo"', '<b>Lena</b>', 'lowispike.com/@lena', 'Low-carb dinners.', 'ACTS'].map(x => mem.indexOf(x));
    assert.ok(seq.every((n, i) => n > 0 && (!i || n > seq[i - 1])), 'photo, name, link, sentence, then the row of buttons');
    assert.ok(shown.indexOf('<b>Lena</b>') < shown.indexOf('lowispike.com/@lena') && shown.indexOf('lowispike.com/@lena') < shown.indexOf('Low-carb dinners.'));
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): About opens in the page under the header; the button says open or closed */
    assert.match(shown, /<button type="button" class="pb-me" data-pb="open" data-k="about" aria-expanded="false" aria-label="About Lena: opens the details">/);
    assert.ok(!/pp-hero|pp-name|pp-stats|pp-btns|symbolsHTML|introHTML|hasTabs|underHTML|buttonsHTML/.test(pp.replace(/\/\*[\s\S]*?\*\//g, '')), 'nothing of the stacked page is left in profile-page.js');
    /* the controls are rounded squares, the shape of every other tile here, never circles; the profile photo is the only circle */
    assert.match(pcss, /\.pb-sq \{[^}]*width: 44px; height: 44px;[^}]*border-radius: 14px;/);
    const round = [...pcss.matchAll(/(^|\n)([^{}\n]+) \{[^}]*border-radius: 50%/g)].map(m => m[2].trim());
    assert.deepEqual(round.filter(s => /pb-/.test(s)), ['.pb-av'], 'in the bento only the photo is round');
    assert.ok(K.bentoHTML(K.bento({ social: { tiktok: 'https://www.tiktok.com/@lena.cooks' } }, 0, { w: 390, h: 844 }, { l: 'de' }), { name: 'Lena' }, { l: 'de', name: 'Lena' }).includes('class="pb-t pb-soc pb-k-tiktok"'));
    /* no tabs: the recipes and the links are on one screen */
    assert.ok(!/role="tablist"|data-k="links" aria-selected/.test(core) && !/tabsHTML/.test(core + pp));
    /* the chips, the numbers and the weight: in the About box, in that order. No follower count, on any page of this module or on a profile card */
    assert.match(pp, /factsHTML\(st\) \+ statsHTML\(st\) \+ weightHTML\(st\) \+/);
    const a = pp.indexOf('    function statsHTML(st) {'), stats = pp.slice(a, pp.indexOf('    function cornersHTML(st) {', a));
    assert.ok(a > 0 && !/follow/i.test(stats.replace(/\/\*[\s\S]*?\*\//g, ''))); assert.ok(!/followers: \[/.test(pp));
    assert.match(stats, /k\.t\('oneRecipe', l\) : k\.t\('nRecipes', l, \{ n: many \? '60\+' : n \}\)/); assert.match(stats, /tr\('pctLine', \{ x: pc \}\)/);
    const fm = read('follow-meals.js'), f0 = fm.indexOf('    function profHTML(uid, n) {'), prof = fm.slice(f0, fm.indexOf('\n    }', f0));
    assert.ok(f0 > 0 && !/followersLine|fm-count/.test(prof), 'a profile card carries no follower count; following itself stays');
    assert.match(prof, /data-fm="toggle"/);
    /* my own page: exactly two controls, Edit and Share */
    const b0 = pp.indexOf("        if (p.mine) return '<span class=\"pb-cor pb-tr\">"), mine = pp.slice(b0, pp.indexOf("        return '';", b0));
    assert.ok(b0 > 0); assert.equal(count(mine, /<button /g), 2); assert.match(mine, /data-pp="edit" aria-label="' \+ esc\(tr\('editProfile'\)\)/); assert.match(mine, /data-pp="share-me" aria-label="' \+ esc\(tr\('shareProfile'\)\)/);
    assert.ok(!/data-pp="more"/.test(mine));
    /* a visitor and another member keep their actions: Follow (a labelled pill), Message, More; a visitor's Follow is in the About box */
    assert.match(pp, /data-pp="v-follow">/); assert.match(pp, /return '<div class="pb-do">' \+ follow \+ msg \+ more \+ '<\/div>';/);   /* changed 28 Dec 2026 (the owner on another member's page: "the world button there, so random. Even the follow button is so random"): one row under the name */
    assert.match(pp, /if \(st\.visitor \|\| st\.gone \|\| st\.blocked\) return '';/, 'the public page has no corner controls');
});

test('weight: Start and Now on my own page; another member only through their switch; never to a visitor; no goal, no BMI, no judgement', () => {
    const a = pp.indexOf('    function myWeights() {'), b = pp.indexOf('    function weightHTML(st) {'), c = pp.indexOf('    function statsHTML(st) {');
    const mine = pp.slice(a, b), draw = pp.slice(b, c);
    assert.ok(a > 0 && b > a && c > b);
    assert.match(draw, /function weightHTML\(st\) \{\n        if \(st\.visitor\) return '';/);
    /* changed 24 Dec 2026, night (the page is one bento box): the one number sits in its own row of the About box (… + '</div>') */
    assert.match(draw, /if \(!p\.mine\) \{ const w = parseFloat\(String\(p\.w == null \? '' : p\.w\)[^\n]*tr\('wNow'\)\) \+ '<\/div>' : ''; \}/, 'another member: one number, only when it was sent');
    assert.ok(!/wStart/.test(draw.slice(0, draw.indexOf('const m = myWeights()'))), 'never a start weight for someone else');
    /* the app only sends a weight while the member's own switch is on (and the public page is never given one) */
    assert.match(idx, /const w = \(u\.showWeight && S_\.health && S_\.health\.weight\) \? String\(S_\.health\.weight\)\.slice\(0, 8\) : "";/);
    assert.ok(!/(^|[^-a-z])weight|gewicht|peso/i.test(read('u/index.html')), 'the visitor page knows no weight');
    assert.ok(!/d\.w\b|d\.weight/.test(pp), 'and the public page\'s answer is never read for one');
    /* mine: the first and the newest weigh-in of my Weight journey, in my unit, from this phone */
    assert.match(mine, /const x = J\.stats\(S, \{\}\), unit = x\.journey\.unit === 'lb' \? 'lb' : 'kg', now = x\.latest \? x\.latest\.kg : null;/);
    assert.match(mine, /return \{ start: x\.startKg != null \? fmt\(x\.startKg, unit\) : '', now: now != null \? fmt\(now, unit\) : '' \};/);
    /* none yet: an invitation in words that opens the weigh-in, never a bare dash */
    /* changed 24 Dec 2026, night (the page is one bento box): the same button, in the About box (class pb-wrow pb-wadd) */
    assert.match(draw, /if \(!m\.start && !m\.now\) return '<button type="button" class="pb-wrow pb-wadd" data-pp="weight"><b>' \+ esc\(tr\('wAdd'\)\) \+ '<\/b><small>' \+ esc\(tr\('wAddS'\)\)/);
    assert.match(pp, /function aboutHTML\(st\) \{[\s\S]*?weightHTML\(st\)/, 'the weight is drawn in the About box only');
    assert.equal(count(pp.replace(/\/\*[\s\S]*?\*\//g, ''), /weightHTML\(st\)/g), 2, 'defined once, used once');
    const P = require('../profile-page.js');
    assert.deepEqual(P.TX.wStart, ['Start', 'Start', 'Inicio']); assert.deepEqual(P.TX.wNow, ['Now', 'Jetzt', 'Ahora']);
    assert.deepEqual(P.TX.wAdd, ['Add your weight', 'Gewicht eintragen', 'Añade tu peso']); assert.equal(P.TX.wAddS[0], 'Only you see it');
    assert.ok(!/goal|bmi|lost|verloren|perdid|pp-good|pp-bad|#ff|#30d158/i.test(mine + draw), 'two plain numbers');
    /* the weigh-in sheet opened from the profile comes back to it */
    assert.match(pp, /W\.LowiR2\.adopt\(el, \{ full: true, back: true \}\)/); assert.match(idx, /backing: !!o\.back,/);
    assert.match(idx, /R2\.close\(it\.ov, it\.backing \|\| it\.page \? "back" : undefined\)/);
});

test('three languages for every word; no blue button; nothing under 14 px; 48 px targets; reduced motion', () => {
    for (const k of Object.keys(C.TX)) { assert.equal(C.TX[k].length, 3, k); C.TX[k].forEach((s, i) => assert.ok(typeof s === 'string' && s.trim(), k + '[' + i + ']')); }
    const used = [...new Set([...g.matchAll(/\btr\('([A-Za-z0-9_]+)'/g)].map(m => m[1]))];
    assert.ok(used.length > 150); for (const k of used) assert.ok(C.TX[k], 'page-guide.js uses ' + k);
    for (const k of ['listQ', 'gSee', 'gAbout', 'gWho', 'rMe', 'rExtras', 'rBday', 'rGoals', 'rType', 'rHealth', 'rHealthS', 'rPub', 'rWeight', 'rSettings', 'meQ', 'bdayQ', 'goalsQ', 'healthQ', 'typeQ', 'weightQ', 'pubQ']) {
        const [en, de, es] = C.TX[k]; assert.ok(en !== de || /^(Name|Start|Codes)/.test(en), k + ' has German'); assert.ok(en !== es, k + ' has Spanish'); }
    /* the words of the list are short enough for one line */
    for (const k of ['rMe', 'hBio', 'rExtras', 'rBday', 'rGoals', 'rType', 'rHealth', 'rPub', 'rWeight', 'rSettings']) C.TX[k].forEach(s => assert.ok(s.length <= 28, k + ': ' + s));
    /* no blue, anywhere in the editor or on the page */
    for (const [name, s] of [['page-kit.css', css], ['profile-page.css', pcss], ['page-guide.js', g]]) assert.ok(!/#0a84ff|#007aff|#0b84ff|rgb\(10, ?132, ?255\)|r2-btn pri|dodgerblue/i.test(s), name + ' has a blue button');
    for (const m of css.matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 14, 'font-size ' + m[1] + 'px in page-kit.css');
    for (const sel of ['.pk-row', '.pk-chip', '.pk-see', '.pk-type']) assert.ok(new RegExp(sel.replace('.', '\\.') + ' \\{[^}]*min-height: (4[8-9]|[5-9][0-9])px').test(css), sel + ' is at least 48 px');
    /* changed 24 Dec 2026, night (the page is one bento box): the page's link is copied from the About box (a 44 px pill), a chip you
       can tap is 44 px, and the chips and numbers there are 14 px and up. On the tray itself the small print is 12 px at the least
       (Emmanuel's box needs eleven links on one screen): tests/page-bento-20261224.test.cjs holds that floor. */
    assert.match(pcss, /\.pb-pill \{[^}]*min-height: 44px;/); assert.match(pcss, /\.pb-fadd \{[^}]*min-height: 44px;/);
    assert.match(pcss, /\.pb-stats \{[^}]*font-size: 1[4-9](\.5)?px;/); assert.match(pcss, /\.pb-fact \{[^}]*font-size: 14px;/);
    for (const r of pcss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { if (!/\.pb-/.test(r[1])) continue; for (const m of r[2].matchAll(/font-size:\s*([0-9.]+)px/g)) assert.ok(+m[1] >= 12, 'font-size ' + m[1] + 'px in ' + r[1].trim()); }
    assert.match(css, /prefers-reduced-motion: reduce/);
    /* screen readers: the groups are named, the switches say their state, the symbols say where they lead */
    assert.match(g, /<div class="pk-card" role="group" aria-labelledby="pkG_' \+ id \+ '">/);
    assert.match(g, /aria-pressed="' \+ \(v\.sel\.indexOf\(c\[0\]\) >= 0\) \+ '"/);
    /* changed 24 Dec 2026, night (the page is one bento box): the symbol is a channel tile; it still says whose and where it leads */
    assert.ok(K.bentoHTML(K.bento({ social: { youtube: 'https://www.youtube.com/@lenakocht' } }, 0, { w: 390, h: 844 }, { l: 'es' }), { name: 'Lena' }, { l: 'es', name: 'Lena' }).includes('aria-label="Lena en YouTube, @lenakocht (se abre en otra pestaña)"'));
});
