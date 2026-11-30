'use strict';
/* 30 Nov 2026 (night), Emmanuel: "everyone gets their own title. Mom, dad, sister, brother, like a family tree is supposed to be" and
   "if my cousin now opens this account and I already selected him to be my cousin, shouldn't he see my siblings? ... only if I allow
   ... my cousin would write her dead dad, and then he should obviously appear somewhere in my family tree also". */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../life-tree-core.js');
const SQL = read('supabase/proposals/life_tree_family_20261130.sql'), JS = read('life-tree.js');

test('one title per person in three languages; the old gender-free words still read but are not offered', () => {
    for (const r of ['mother', 'father', 'sister', 'brother', 'son', 'daughter', 'grandmother', 'grandfather', 'aunt', 'uncle', 'niece', 'nephew', 'cousin', 'cousin_f', 'wife', 'husband', 'great_great_grandmother', 'stepsister'])
        assert.ok(C.offered(C.relOf(r)[6]).some(x => x[0] === r), 'offered ' + r);
    assert.strictEqual(C.relLabel('mother', 0), 'Mom'); assert.strictEqual(C.relLabel('father', 1), 'Papa'); assert.strictEqual(C.relLabel('cousin_f', 1), 'Cousine'); assert.strictEqual(C.relLabel('cousin_f', 0), 'Cousin');
    for (const r of ['parent', 'sibling', 'aunt_uncle', 'child']) { assert.ok(C.RELS.includes(r)); assert.ok(!C.GROUPS.some(g => C.offered(g[0]).some(x => x[0] === r)), 'not offered ' + r); }
    C.REL.forEach(r => assert.ok(r[2].every(Boolean) && SQL.includes("'" + r[0] + "'"), r[0]));
});

test('joined trees name people from me: my cousin\'s sister is my cousin, her late father my uncle, my sister\'s son my nephew', () => {
    const cases = [['cousin', 'sister', 'cousin_f'], ['cousin_f', 'father', 'uncle'], ['sister', 'son', 'nephew'], ['mother', 'sister', 'aunt'], ['mother', 'mother', 'grandmother'],
        ['aunt', 'daughter', 'cousin_f'], ['wife', 'mother', 'mother_in_law'], ['brother', 'wife', 'sister_in_law'], ['son', 'daughter', 'granddaughter'], ['sister', 'mother', 'mother'], ['sister', 'brother', 'brother']];
    cases.forEach(([a, b, want]) => assert.strictEqual(C.compose(a, b), want, a + ' + ' + b));
    assert.strictEqual(C.compose('son', 'father'), 'me', 'my son\'s father is me: never drawn twice');
    assert.strictEqual(C.inverse('cousin_f'), 'cousin'); assert.strictEqual(C.inverse('grandson'), 'grandparent'); assert.strictEqual(C.inverse('mother'), 'child');
});

test('the server: you may only ask someone in your own family tree, only they answer, either can undo; joined rows never carry keepers or words', () => {
    assert.match(SQL, /create policy ltl_ask on public\.life_tree_links for insert to authenticated with check \(\s*a = auth\.uid\(\) and status = 'asked'\s*and exists \(select 1 from public\.life_tree t where t\.owner = auth\.uid\(\) and t\.person = b and t\.rel <> 'friend'\)\);/);
    assert.match(SQL, /where a = asker and b = auth\.uid\(\) and status = 'asked';/);
    assert.match(SQL, /create policy ltl_undo on public\.life_tree_links for delete to authenticated using \(auth\.uid\(\) in \(a, b\)\);/);
    assert.match(SQL, /returns table \(via uuid, id uuid, person uuid, name text, rel text, born smallint, died smallint, gone boolean, photo text\)/);
    assert.match(SQL, /where l\.status = 'joined' and auth\.uid\(\) in \(l\.a, l\.b\) and t\.rel <> 'friend'/);
    assert.doesNotMatch(SQL.slice(SQL.indexOf('life_tree_joined()')), /keeper|legacy_items/);
});

test('the app: adding family from LOWiSPIKE asks them (with one push), the asked person joins or not, joined people are drawn with titles from me', () => {
    assert.match(JS, /if \(asking\) \{ try \{ await API\.ask\(out\.person\); \} catch \(x\) \{ \} \}/);
    assert.match(JS, /c\.sb\.functions\.invoke\('legacy-notify', \{ body: \{ a: 'ask', tok, to \} \}\)/);
    assert.match(read('supabase/functions/legacy-notify/index.ts'), /if \(b\.a === "ask"\) return await ask\(b\);/);
    assert.match(JS, /const rel = Cc\.compose\(myRel, r\.rel\); if \(rel === 'me'\) return;/);
    assert.match(JS, /await API\.answer\(o, a === 'join'\);/);
    assert.match(JS, /'<label class="tol-keepsw tol-gonesw"><input type="checkbox" name="g"'/, 'passed away without a year');
});

test('family on LOWiSPIKE: the birth year comes from their account and the passing from the keeper rule, never typed; only between connected family, only the year', () => {
    const F = read('supabase/proposals/life_tree_facts_20261130.sql');
    assert.match(F, /substring\(\(\(v::jsonb\)->'user'->>'bday'\) from '\^\(\\d\{4\}\)'\)/, 'only the year');
    assert.match(F, /exists \(select 1 from life_tree t2 where t2\.owner = t\.person and t2\.person = auth\.uid\(\)\)/);
    assert.match(F, /l\.status = 'joined'/);
    assert.match(F, /gone := legacy_released\(r\.person\);/);
    assert.match(JS, /const goneHTML = \(\) => friend \|\| draft\.person \? '' :/);
    assert.match(JS, /\(edit && !draft\.person \? '<div class="tol-two">/);
    assert.match(JS, /fromAcct: \['Birthday and passing come from their LOWiSPIKE account/);
});
