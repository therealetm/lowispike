'use strict';
/* Tree of Life (29 Nov 2026). Emmanuel: "I want to turn the tree into a family tree app, inside of our app" and "the last message ...
   how they want to be buried ... where ... how they want to be remembered. Our app then secures this information until the person
   has actually died" and "if the one person activates the button, and the person hasn't deactivated the button ... within 7 days,
   then the video still gets sent out". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../life-tree-core.js');
/* changed 30 Nov 2026: + the great-grandparents, great-great-grandparents and great-grandchildren (life_tree_generations_20261130.sql) */
const SQL = read('supabase/proposals/life_tree_20261129.sql') + read('supabase/proposals/life_tree_generations_20261130.sql') + read('supabase/proposals/life_tree_family_20261130.sql'); /* changed 30 Nov 2026 (night): + one title per person */
const JS = read('life-tree.js');

test('relations cover family (roots to crown) and friends, each in three languages', () => {
    for (const r of ['partner', 'child', 'parent', 'sibling', 'grandparent', 'grandchild', 'aunt_uncle', 'cousin', 'niece_nephew', 'other_family', 'friend']) assert.ok(C.RELS.includes(r), r);
    C.REL.forEach(r => assert.ok(r[2].length === 3 && r[2].every(Boolean), r[0]));
    assert.ok(C.genOf('grandparent') < C.genOf('parent') && C.genOf('parent') < C.genOf('partner') && C.genOf('partner') < C.genOf('child') && C.genOf('child') < C.genOf('grandchild'));
    /* the server knows the same list */
    for (const r of C.RELS) assert.ok(SQL.includes("'" + r + "'"), 'sql ' + r);
});

test('layout: friends on top as leaves, then children, you in your row with your partner beside you, ancestors as roots', () => {
    const L = C.layout([
        { id: '1', name: 'Kofi', rel: 'child' }, { id: '2', name: 'Ama', rel: 'grandparent' }, { id: '3', name: 'Fru', rel: 'partner' },
        { id: '4', name: 'Mum', rel: 'parent' }, { id: '5', name: 'Benji', rel: 'sibling' }, { id: '6', name: 'Merve', rel: 'friend' }], 360);
    assert.deepStrictEqual(L.rows.map(r => r.gen), [9, 1, 0, -1, -2]);
    const me = L.rows.find(r => r.gen === 0).items;
    const iMe = me.findIndex(x => x.me), iP = me.findIndex(x => x.p && x.p.rel === 'partner');
    assert.strictEqual(iP, iMe + 1, 'partner right beside you');
    assert.ok(me.every(x => x.x > 0 && x.x < 360), 'everyone inside the width');
    assert.ok(L.rows.every((r, i) => !i || r.y > L.rows[i - 1].y), 'rows go down');
    const many = C.layout(Array.from({ length: 12 }, (_, i) => ({ id: 'c' + i, name: 'C' + i, rel: 'child' })), 340);
    assert.ok(many.rows.filter(r => r.gen === 1).length >= 2, 'a long row wraps instead of leaving the screen');
    assert.ok(many.rows.flatMap(r => r.items).every(x => x.x >= 0 && x.x <= 340));
    const empty = C.layout([], 360);
    assert.strictEqual(empty.rows.length, 1); assert.ok(empty.rows[0].items[0].me, 'an empty tree still shows you');
});

test('clean(): names and years are checked, keepers need an app account', () => {
    assert.strictEqual(C.clean({ name: '  ', rel: 'child' }), null);
    assert.strictEqual(C.clean({ name: 'X', rel: 'boss' }), null);
    const g = C.clean({ name: 'Grandma <b>Ama</b>', rel: 'grandparent', born: '1931', died: 2009, keeper: true });
    assert.strictEqual(g.name, 'Grandma bAma/b'); assert.strictEqual(g.born, 1931); assert.strictEqual(g.died, 2009); assert.strictEqual(g.keeper, false, 'no account, no keeper');
    assert.strictEqual(C.years(g), '1931–2009');
    const k = C.clean({ name: 'Kofi', rel: 'child', person: '00000000-0000-4000-8000-000000000001', keeper: true });
    assert.strictEqual(k.keeper, true);
    assert.strictEqual(C.clean({ name: 'Y', rel: 'child', born: 99 }).born, null);
});

test('the last wishes: burial, place, farewell, money, music, remembered, donation, care, papers, anything else, in three languages', () => {
    assert.deepStrictEqual(C.QKEYS, ['burial', 'place', 'ceremony', 'money', 'music', 'remember', 'donate', 'care', 'papers', 'other']);
    C.Q.forEach(q => { assert.ok(q[1].every(Boolean), q[0]); q[2].forEach(c => assert.ok(c.length === 4 && c.every(Boolean), q[0] + ' ' + c[0])); });
    assert.deepStrictEqual(C.choices('burial', 0).map(c => c.id), ['buried', 'cremated', 'water', 'nature', 'family']);
    const b = C.wishBody('water', ' In the sea near Accra ');
    assert.strictEqual(C.wishText('burial', b, 0), 'Ashes into the water · In the sea near Accra');
    assert.strictEqual(C.wishText('burial', b, 1), 'Asche ins Wasser · In the sea near Accra');
    assert.strictEqual(C.wishText('music', C.wishBody('', 'Bob Marley'), 2), 'Bob Marley');
    assert.match(JS, /k === 'papers' \? '<p class="tol-warn">' \+ esc\(tr\('papersNote'\)\)/, 'never passwords: say where to find them');
});

test('release rule on the server: keepers only, the owner is asked first, 7 days for one keeper, 2 days after a second', () => {
    assert.strictEqual(C.WAIT_ONE, 7); assert.strictEqual(C.WAIT_TWO, 2);
    assert.match(SQL, /\(select at from r where n = 1\) \+ interval '7 days',\s*\(select at from r where n = 2\) \+ interval '2 days'\)/);
    assert.match(SQL, /if not exists \(select 1 from life_tree where owner = o and person = me and keeper\) then raise exception 'not a keeper'/);
    assert.match(SQL, /update legacy_claims set cancelled_at = now\(\), cancelled_by = 'owner' where owner = auth\.uid\(\) and cancelled_at is null/, 'I\'m still here cancels every report');
    assert.match(SQL, /and exists \(select 1 from life_tree t where t\.owner = o and t\.person = legacy_claims\.claimer and t\.keeper\)/, 'a report counts only while its author is still a keeper');
    /* nobody but the owner reads the rows; reading after release goes through definer functions that check the tree and the item's people */
    assert.match(SQL, /create policy legacy_items_owner on public\.legacy_items for all to authenticated using \(owner = auth\.uid\(\)\) with check \(owner = auth\.uid\(\)\);/);
    assert.doesNotMatch(SQL, /create policy [a-z_]+ on public\.legacy_items for select/);
    assert.match(SQL, /select auth\.uid\(\) is not null and public\.legacy_released\(o\)\s*and exists \(select 1 from life_tree t where t\.owner = o and t\.person = auth\.uid\(\)\)\s*and \(all_ or auth\.uid\(\) = any\(ppl\)\)/);
    assert.match(SQL, /insert into storage\.buckets \(id, name, public, file_size_limit\) values \('legacy', 'legacy', false, 52428800\)/, 'files in a private bucket');
    assert.match(SQL, /create policy legacy_obj_read on storage\.objects for select[\s\S]*legacy_can_read\(i\.owner, i\.to_all, i\.to_people\)/);
    assert.match(SQL, /-- no insert \/ update \/ delete policy: only the functions below write here/);
    /* the words say the same */
    assert.match(C.waitText(0), /within 7 days[\s\S]*after 2 days/);
    assert.match(C.waitText(1), /7 Tagen[\s\S]*2 Tagen/); assert.match(C.waitText(2), /7 días[\s\S]*2 días/);
});

test('phone messages: the owner is warned at once (and reminded), the tree hears once the words open', () => {
    const f = read('supabase/functions/legacy-notify/index.ts');
    assert.match(f, /import \{ push, type Row \} from "\.\.\/n1-push\/logic\.ts";/);
    assert.match(f, /claim: \{ en: \["Are you still here\?"/);
    assert.match(f, /cancelled_at=is\.null&pushed_at=is\.null/, 'once per report');
    assert.match(f, /\[first \+ 864e5, first \+ 5 \* 864e5\]/, 'reminders after 1 and 5 days');
    assert.match(f, /if \(cs\.some\(\(c: \{ release_pushed_at: string \| null \}\) => c\.release_pushed_at\)\) continue;/, 'the opening push goes out once');
    assert.match(SQL, /select cron\.schedule\('legacy-notify-tick', '17 \* \* \* \*'/);
    assert.match(JS, /c\.sb\.functions\.invoke\('legacy-notify', \{ body: \{ a: 'report', tok, owner: o \} \}\)/);
    assert.match(read('index.html'), /if \(q === "tree"\) \{ if \(window\.LowiLifeTree\) LowiLifeTree\.open\(\{\}\); return; \}/, 'tapping the push opens the tree');
});

test('the screen: three tabs, the I\'m still here card, keepers, messages / videos / files, opened words and reports', () => {
    for (const k of ['tTree', 'tWords', 'tMe', 'alive', 'keeper', 'keeperSub', 'write', 'video', 'file', 'leftFor', 'youKeep', 'report', 'sureText', 'takeBack', 'notApp', 'tooBig', 'privacy']) assert.match(JS, new RegExp('\\b' + k + ': \\[\'[^\']'), k);
    const S = /const S = (\{[\s\S]*?\n    \});/.exec(JS)[1];
    const strings = require('vm').runInNewContext('(' + S + ')');
    for (const [k, v] of Object.entries(strings)) assert.ok(Array.isArray(v) && v.length === 3 && v.every(Boolean), k + ' in EN / DE / ES');
    assert.match(JS, /accept="video\/\*" capture="user"/, 'record a video with the front camera');
    assert.match(JS, /if \(!C\(\)\.fileOk\(f\)\) \{ say\(tr\('tooBig'\)\); return; \}/);
    assert.match(JS, /function alarm\(\) \{ const s = st\.mine; if \(!alarmed && s && s\.open && !s\.released\)/, 'a report about me opens the screen once');
    assert.match(JS, /API\.state\(\)\.then\(s => \{ st\.mine = s; alarm\(\); \}/, 'checked at every app start');
    assert.doesNotMatch(JS, /\p{Extended_Pictographic}/u, 'drawn icons, no emoji');
});

test('doors: People (top button), the person card (Add to my tree), Your details (Tree of Life rows); loaded and cached', () => {
    const pd = read('people-directory.js');
    /* 2 Dec 2026: the My family tree card left People; the tree is Circle's third tab (tests/circle-family-tree.test.cjs) */
    assert.doesNotMatch(pd, /class="pd-tree" data-pd="tree"/);
    assert.doesNotMatch(pd, /data-pd="tree"\]'\)\) \{ close/);
    assert.match(pd, /if \(T && T\.loaded && T\.loaded\(\)\) return new Set\(Array\.from\(T\.ids\(\)\)\.map\(String\)\);/, '"In your tree" means the Tree of Life');
    assert.match(JS, /b\.className = 'cp-act cp-tol'/);
    assert.match(JS, /isMe \? tr\('title'\) : inTree \? tr\('inTree'\) : tr\('addTree'\)/);
    const yd = read('your-details.js');
    assert.match(yd, /\{ id: 'lifeTree', label: tr\('lifeTree'\)/); assert.match(yd, /case 'lifeWords': if \(W\.LowiLifeTree\) LowiLifeTree\.open\(\{ tab: 'words' \}\); return;/);
    for (const l of ['en', 'de', 'es']) assert.match(yd, new RegExp(l + ": \\{ life: '[^']+', lifeTree: '[^']+', lifeTreeSub: '[^']+', lifeWords: '[^']+', lifeWordsSub: '[^']+'"));
    const ix = read('index.html');
    for (const f of ['life-tree.css', 'life-tree-core.js', 'life-tree.js']) assert.match(ix, new RegExp(f.replace('.', '\\.') + '\\?v='));
    /* changed 30 Nov 2026: + life-tree-art.js (the painted tree) */
    assert.match(read('sw.js'), /STATIC\.push\("life-tree-core\.js", "life-tree-art\.js", "life-tree\.js", "life-tree\.css"\)/);
    assert.match(read('life-tree.css'), /@media \(prefers-reduced-motion:reduce\)/);
});

test('the old Friends Tree friends come back once as Friends (nothing is lost)', () => {
    assert.match(JS, /async function importFriends\(\)/);
    assert.match(JS, /await API\.addPerson\(\{ person: row\.person, name: row\.name, rel: 'friend' \}\)/);
    assert.match(JS, /if \(t && !t\.length\) await importFriends\(\);/);
});

/* 30 Nov 2026, evening, Emmanuel: "at least the section with the family tree where you can ... leave your last words ... their own podcast
   voice note ... diary ... played later" */
test('My last words records voice messages (a diary / own podcast), saves them privately and plays them in the app', () => {
    const LT = fs.readFileSync(path.join(__dirname, '..', 'life-tree.js'), 'utf8');
    assert.match(LT, /data-tol="voice">' \+ IC\.mic/);
    assert.match(LT, /function voiceSheet\(\)/);
    assert.match(LT, /const path = await API\.upload\(f\);\n\s+await API\.addItem\(Object\.assign\(\{ kind: 'file', title:[^\n]*file_type: f\.type/);
    assert.match(LT, /C\(\)\.kindOfFile\(it\.file_type\) === 'audio' \? playBtn\(it\.file_path\)/, 'own list plays it');
    assert.match(LT, /C\(\)\.kindOfFile\(i\.file_type\) === 'audio' \? '<div class="tol-vrow">' \+ playBtn\(i\.file_path\)/, 'Left for you plays it');
    assert.match(LT, /if \(sheet\.__stop\) sheet\.__stop\(\);/, 'closing stops the microphone');
    for (const k of ['voice', 'voiceT', 'voiceSub', 'vStart', 'vStop', 'vAgain', 'vPlay', 'vNoMic']) assert.match(LT, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k);
});
