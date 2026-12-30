'use strict';
/* 25 Dec 2026, a link can open like a box (DECISIONS.md "a link can open like a box"): a link may hold 1 to 6 things (`c`),
   its tile shows what is inside and opens a box in place, and the editor has "What is inside?".
   These tests pin:
   - the kit rule in the app is the server's rule for `c`, compared as text (supabase/tx/page_kit_box_20261225.sql), and that
     file is the pictures file's function line for line plus one block;
   - clean() keeps and refuses the same cases as the read-only check file, with the same field and reason;
   - the big tile's three pictures and its joined line, the opened box's tiles and their order, a medium, small and "More" tile
     that open the same box, hostile names that stay text;
   - a page WITHOUT `c` is drawn byte for byte as before (hashes taken from the code before this change), and the page's row
     heights do not know about `c`;
   - the editor's core rules (6 in a link, 24 on the page, no box inside a box), its words in three languages, Back one step,
     and no new network call.
   Fixture people only (Lena); hosts end in .example. No network: stand-ins only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), nodeCrypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), C = require('../page-guide-core.js');
const core = read('page-kit-core.js'), gcore = read('page-guide-core.js'), guide = read('page-guide.js'), pp = read('profile-page.js'), css = read('profile-page.css'), kcss = read('page-kit.css');
const sql = read('supabase/tx/page_kit_box_20261225.sql'), was = read('supabase/tx/page_kit_pics_20261225.sql'), check = read('supabase/tx/page_kit_box_check_20261225.sql');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const sqlCode = s => s.split('\n').filter(l => !/^\s*--/.test(l)).join('\n');
const count = (s, re) => (s.match(re) || []).length;
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a.slice(0, 50) + ' ... ' + b.slice(0, 50)); return s.slice(i, j); };
const U = '00000000-0000-4000-8000-00000000c0c0', U2 = '00000000-0000-4000-8000-00000000aaaa';
const BASE = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
const P = (n, uid) => BASE + (uid || U) + '/link-abcd' + String(n).padStart(4, '0') + '.jpg', M = n => BASE + U + '/meal-abcd' + String(n).padStart(4, '0') + '.jpg';
const O = { l: 'en', name: 'Lena', foot: true }, PHONE = { w: 390, h: 844 };
const recipes = n => Array.from({ length: n }, (_, i) => ({ src: M(i), title: 'Dish ' + (i + 1), a: 'Open the recipe Dish ' + (i + 1) }));
const person = n => ({ name: 'Lena', link: 'lowispike.com/@lena', about: true, avatar: '<b>L</b>', recipes: recipes(Math.min(n, 5)) });
const page = (k, n, box, o) => { const oo = Object.assign({ count: n }, O, o), B = K.bento(k, n, box || PHONE, oo); return { B, html: K.bentoHTML(B, person(n), oo) }; };
const noSvg = h => h.replace(/<svg[\s\S]*?<\/svg>/g, 'SVG');
const imgs = h => [...h.matchAll(/<img [^>]*src="([^"]*)"/g)].map(m => m[1]);
const LEGAL = { mode: 'link', url: 'https://lena-kocht.example/impressum', privacy_url: 'https://lena-kocht.example/datenschutz' };
/* the eleven-link creator of the bento tests, as twelve stored links: a picture where `pic(n)` gives one */
const eleven = pic => ({ v: 1, bio: 'Low-carb dinners in 20 minutes. Berlin.', legal: Object.assign({}, LEGAL), links: [
    { t: 'Lena\'s Kitchen', s: 'Cookbook · Shop · Courses', g: 'My brand', u: 'https://lena-kocht.example/' },
    { t: 'Agency', s: 'For brands', u: 'https://agentur.example/lena' },
    { t: 'Walking Club', s: 'Berlin', u: 'https://walking-club.example/' },
    { t: 'Newsletter', s: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/newsletter', k: 'news' },
    { t: 'Podcast', s: 'Satt & Glücklich', u: 'https://open.spotify.com/show/0abcDEF123', k: 'podcast' },
    { t: 'Amazon', s: 'My kitchen tools', u: 'https://www.amazon.de/shop/lena.kocht', k: 'shop', ad: true },
    { t: 'ClassFit', s: '1 month free', u: 'https://classfit.example/invite/?ref=LENA', ad: true },
    { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' },
    { t: 'Instagram: Lena\'s Kitchen', u: 'https://www.instagram.com/lenas.kitchen' },
    { t: 'TikTok', u: 'https://www.tiktok.com/@lena.kocht' },
    { t: 'TikTok: Lena\'s Kitchen', u: 'https://www.tiktok.com/@lenas.kitchen' },
    { t: 'YouTube', u: 'https://www.youtube.com/@lenakocht' }].map((x, i) => { const p = pic ? pic(i + 1) : ''; if (p) x.p = p; return x; }) });
/* what is inside Lena's brand: a shop, a cookbook, courses, and three more for the fuller boxes */
const THINGS = [{ t: 'Shop', u: 'https://lena-kocht.example/shop', s: 'Knives and pans', p: P(13), ad: true }, { t: 'Cookbook', u: 'https://lena-kocht.example/book', s: '60 fast dinners', p: P(14) }, { t: 'Courses', u: 'https://lena-kocht.example/courses', p: P(15) },
    { t: 'Cast-iron pan 28 cm', u: 'https://lena-kocht.example/shop/pan', s: 'Best seller', p: P(16), ad: true }, { t: 'Meal plan', u: 'https://lena-kocht.example/plan', p: P(17) }, { t: 'Gift card', u: 'https://gifts.example/lena', m: M(2) }];
const clone = o => JSON.parse(JSON.stringify(o));
/* the eleven-link page whose big link holds the first n things (its own second line taken away, so the names show) */
const boxed = (n, f) => { const k = eleven(P); k.links[0].c = clone(THINGS.slice(0, n)); delete k.links[0].s; if (f) f(k); return k; };
const L = x => ({ links: [Object.assign({ t: 'Shop', u: 'https://lena-kocht.example/shop' }, x)] });
const T = x => Object.assign({ t: 'Book', u: 'https://lena-kocht.example/book' }, x);
const first = r => (r.errors[0] ? r.errors[0].at + '|' + r.errors[0].why : '');
/* a piece of a browser module run with stand-ins for everything it reaches (its own lines, not a copy) */
const run = (src, env, names) => new Function('env', 'with (env) { ' + src + '\nreturn { ' + names.join(', ') + ' }; }')(env);
const sha = s => nodeCrypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

test('the box rule is the server\'s rule: the same limits, the same patterns, the same checks in the same order', () => {
    const blk = between(sql, '      -- 25 Dec 2026 (box): what is inside this link', '      arr := arr || jsonb_build_array(g);');
    /* the limits, as numbers in the SQL text */
    assert.equal(K.LIM.inside, +/if jsonb_array_length\(cx\) > (\d+) then perform public\.page_kit_fail\(key \|\| '\.c', 'many'\)/.exec(blk)[1]); assert.equal(K.LIM.inside, 6);
    assert.equal(K.LIM.insideAll, +/if inside > (\d+) then perform public\.page_kit_fail\(key \|\| '\.c', 'many'\)/.exec(blk)[1]); assert.equal(K.LIM.insideAll, 24);
    assert.equal(K.LIM.title, +/page_kit_txt\(ce->'t', (\d+), ckey \|\| '\.t'\)/.exec(blk)[1]); assert.equal(K.LIM.sub, +/page_kit_txt\(ce->'s', (\d+), ckey \|\| '\.s'\)/.exec(blk)[1]);
    assert.match(blk, /u := public\.page_kit_url\(ce->'u', ckey \|\| '\.u'\);/, 'a thing\'s link passes the same helper as a link\'s');
    /* the two picture patterns inside the block are the link's own, character for character */
    const pat = k => new RegExp("regexp_match\\(ce->>'" + k + "',\\s*'([^']+)'\\) else null end;\\s*if mm is null or p_uid is null or mm\\[1\\] <> p_uid::text then perform public\\.page_kit_fail\\(ckey \\|\\| '\\." + k + "', 'photo'\\); end if;").exec(blk)[1];
    assert.equal(K.PIC_RE.source.replace(/\\\//g, '/'), pat('p')); assert.equal(K.MEAL_RE.source.replace(/\\\//g, '/'), pat('m'));
    const link = k => new RegExp("regexp_match\\(e->>'" + k + "',\\s*'([^']+)'\\)").exec(was)[1];
    assert.equal(pat('p'), link('p')); assert.equal(pat('m'), link('m'));
    assert.ok(blk.includes("cg := (cg - 'm') || jsonb_build_object('p', ce->>'p');"), 'both sent: p wins, as on a link');
    /* the checks, in their order: SQL refuses at the first; the app names the same field and reason for each */
    const sqlOrder = [...blk.matchAll(/page_kit_fail\((c?key)(?: \|\| '([^']*)')?, '([a-z]+)'\)/g)].map(m => (m[1] === 'key' ? 'L' : 'T') + (m[2] || '') + '|' + m[3]);
    assert.deepEqual(sqlOrder, ['L.c|shape', 'L.c|many', 'L.c|many', 'T|shape', 'T.c|shape', 'T.u|need', 'T.t|need', 'T.m|photo', 'T.p|photo']);
    const js = between(core, '                    if (x.c != null) {', '                    out.push(l);');
    const jsOrder = [...js.matchAll(/bad\((at|ca)(?: \+ '([^']*)')?, '([a-z]+)'\)/g)].map(m => (m[1] === 'at' ? 'L' : 'T') + (m[2] || '') + '|' + m[3]);
    assert.deepEqual(jsOrder, sqlOrder, 'page-kit-core.js clean() checks the same things in the same order');
    assert.match(js, /if \(y\.c != null\) bad\(ca \+ '\.c', 'shape'\);/, 'no box inside a box'); assert.ok(blk.includes("if ce->'c' is not null and jsonb_typeof(ce->'c') <> 'null' then perform public.page_kit_fail(ckey || '.c', 'shape'); end if;"));
    assert.match(js, /const th = \{ t: ct, u: cu \}/, 'a thing is built from the listed keys only: every other key is dropped'); assert.ok(blk.includes("cg := jsonb_build_object('t', t, 'u', u);"));
    assert.ok(blk.includes("if jsonb_array_length(carr) > 0 then g := g || jsonb_build_object('c', carr); end if;"), 'an empty list stores nothing');
});

test('SQL: the function is the pictures file\'s, line for line, plus one line of variables and one block; create or replace only', () => {
    const fn = s => /create or replace function public\.page_kit_clean\(k jsonb, p_uid uuid\)[\s\S]*?\nend \$\$;\nrevoke all on function public\.page_kit_clean\(jsonb, uuid\) from public, anon, authenticated;\n/.exec(s)[0];
    const old = fn(was).split('\n'), now = fn(sql).split('\n'), added = []; let i = 0;
    for (const line of now) { if (line === old[i]) i++; else added.push(line); }
    assert.equal(i, old.length, 'every line of the pictures function is still there, in its order');
    assert.equal(added.length, 37); assert.equal(added.filter(l => /25 Dec 2026 \(box\)/.test(l)).length, 2, 'the variables and the block carry their date');
    assert.match(added[0], /^  cx jsonb; ce jsonb; carr jsonb; cg jsonb; j int; ckey text; inside int := 0;   -- 25 Dec 2026 \(box\)/);
    assert.ok(added.slice(1).every(l => /\b(cx|ce|carr|cg|ckey|inside)\b|^\s*(end if;|end loop;|'\^https:\/\/vnfw.*|.*page_kit_fail\(ckey.*)$|^\s*--/.test(l)), added.filter(l => !/\b(cx|ce|carr|cg|ckey|inside)\b|^\s*(end if;|end loop;)$|^\s*--|'\^https|page_kit_fail\(ckey/.test(l)).join('\n'));
    const at = now.indexOf(added[1]); assert.equal(now[at - 2].trim(), "g := (g - 'm') || jsonb_build_object('p', e->>'p');", 'the block sits after the link\'s own picture'); assert.equal(now[at + 36].trim(), 'arr := arr || jsonb_build_array(g);');
    const c = sqlCode(sql);
    assert.deepEqual(c.split('\n').filter(l => /^(create|revoke|notify|grant|alter|drop|insert|update|delete|truncate|select|do|comment|set)\b/.test(l)).map(l => l.split(' ')[0]), ['create', 'revoke', 'notify'], 'three statements');
    assert.ok(!/\b(grant|create table|create policy|alter|drop|insert|update|delete|truncate)\b/i.test(c));
    assert.ok(!/\banon\b/.test(c.replace('revoke all on function public.page_kit_clean(jsonb, uuid) from public, anon, authenticated;', '')), 'anon appears only where its rights are taken away');
    assert.match(sql, /language plpgsql immutable set search_path = '' as \$\$/); assert.ok(sql.includes('Safe to run twice: create or replace only.')); assert.ok(sql.includes('Run AFTER supabase/tx/page_kit_20261224.sql and supabase/tx/page_kit_pics_20261225.sql'));
    assert.ok(!/create or replace function public\.(page_kit_set|page_kit_me|page_kit_of|public_page|page_kit_txt|page_kit_url|page_kit_fail)\(/.test(sql), 'only page_kit_clean is replaced');
    const defs = fs.readdirSync(path.join(root, 'supabase/tx')).filter(f => /\.sql$/.test(f) && /create or replace function public\.page_kit_clean\(/.test(read('supabase/tx/' + f)));
    assert.deepEqual(defs.sort(), ['page_kit_20261224.sql', 'page_kit_box_20261225.sql', 'page_kit_order_20261225.sql', 'page_kit_pics_20261225.sql'], 'another file redefines page_kit_clean: start from the newest one');
    /* the check file: read-only, a made-up member, yes/no columns */
    const cc = sqlCode(check);
    assert.ok(!/\b(grant|revoke|create|alter|drop|insert|update|delete|truncate|notify)\b/i.test(cc), 'the check changes nothing');
    assert.match(cc.trim(), /^do \$\$[\s\S]*end \$\$;\nselect [\s\S]*;$/); assert.equal(count(cc, /set_config\(/g), 1); assert.ok(cc.includes("set_config('lowi.page_kit_box_check', r::text, false)"), 'its answers live in a session setting, not in a table');
    assert.ok(check.includes("'00000000-0000-4000-8000-0000000025b0'") && check.includes('made up'));
    const cols = [...check.slice(check.lastIndexOf('\nselect ')).matchAll(/ as ([a-z_0-9]+)[,\n]/g)].map(m => m[1]);
    assert.equal(cols.length, 29); assert.deepEqual(cols.slice(-5), ['live_rule_is_the_new_one', 'guests_cannot_call_the_rule', 'members_cannot_call_the_rule_directly', 'guests_cannot_save', 'nothing_was_stored']);
    for (const n of cols.slice(0, 24)) assert.ok(check.includes("'" + n + "'"), n + ' is answered by the block');
    assert.ok(!/linktr|ugc\.production/.test(sql + check), 'the database rule knows only our own storage');
    assert.ok(!fs.existsSync(path.join(root, 'supabase/tx-sql.txt')) || !/page_kit_box/.test(read('supabase/tx-sql.txt')), 'the deploy list is the lead\'s: this change does not queue itself');
});

test('clean() keeps and refuses the same cases as the check file, with the same field and reason', () => {
    const me = '00000000-0000-4000-8000-0000000025b0', other = U2, mine = BASE + me + '/', shop = { t: 'Shop', u: 'https://lena-kocht.example/shop' };
    const things = n => Array.from({ length: n }, (_, i) => ({ t: 'Thing ' + (i + 1), u: 'https://lena-kocht.example/' + (i + 1) }));
    /* kept */
    let r = K.clean({ links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', g: 'My brand', c: [
        { t: 'Shop', u: 'https://lena-kocht.example/shop', s: 'Knives and pans', p: mine + 'link-0123456789abcdef0123.jpg', ad: true },
        { t: 'Cookbook', u: 'https://lena-kocht.example/book', m: mine + 'meal-abcd1234.jpg' },
        { t: 'Courses', u: 'https://lena-kocht.example/courses', m: mine + 'meal-abcd1234.jpg', p: mine + 'link-0123456789abcdef0123.webp', k: 'shop', g: 'New', f: true }] }] }, { uid: me });
    assert.equal(r.ok, true); const c = r.kit.links[0].c;
    assert.deepEqual(c.map(y => y.t), ['Shop', 'Cookbook', 'Courses'], 'three_things_kept_in_order');
    assert.deepEqual(c[0], { t: 'Shop', u: 'https://lena-kocht.example/shop', s: 'Knives and pans', ad: true, p: mine + 'link-0123456789abcdef0123.jpg' }, 'line_picture_and_ad_kept');
    assert.equal(c[1].m, mine + 'meal-abcd1234.jpg', 'recipe_photo_kept'); assert.deepEqual(Object.keys(c[2]).sort(), ['p', 't', 'u'], 'picture_wins_over_recipe_photo, other_keys_of_a_thing_dropped');
    assert.equal(r.kit.links[0].g, 'My brand', 'link_keeps_its_own_keys');
    r = K.clean({ links: [Object.assign({}, shop, { c: things(6) }), Object.assign({}, shop, { u: 'https://lena-kocht.example/b' }), Object.assign({}, shop, { u: 'https://lena-kocht.example/c', c: [] }), Object.assign({}, shop, { u: 'https://lena-kocht.example/d', c: null }),
        Object.assign({}, shop, { u: 'https://lena-kocht.example/e', c: [{ t: '<img src=x onerror=alert(1)>', u: 'https://lena-kocht.example/x', s: '"><script>alert(1)</script>' }] })] }, { uid: me });
    assert.equal(r.ok, true); assert.equal(r.kit.links[0].c.length, 6, 'six_things_kept'); for (const i of [1, 2, 3]) assert.ok(!('c' in r.kit.links[i]), 'no_c_empty_c_and_null_c_store_nothing');
    assert.deepEqual(r.kit.links[4].c[0], { t: '<img src=x onerror=alert(1)>', u: 'https://lena-kocht.example/x', s: '"><script>alert(1)</script>' }, 'hostile_names_stay_text');
    const four = n => Array.from({ length: n }, (_, i) => Object.assign({}, shop, { u: 'https://lena-kocht.example/l' + (i + 1), c: things(6) }));
    r = K.clean({ links: four(4) }, { uid: me }); assert.equal(r.ok, true); assert.equal(r.kit.links.reduce((n, x) => n + x.c.length, 0), 24, 'twenty_four_on_a_page_kept');
    /* refused: the reason the check file expects for each, read from that file */
    const want = n => { const e = new RegExp("jsonb_build_object\\('" + n + "', sqlerrm = '([^']+)'\\)").exec(check); if (e) return e[1]; const i = check.indexOf("      ('" + n + "', "), m = i >= 0 ? /'(page_kit\|[^']+)'\)[,)]/.exec(check.slice(i)) : null; assert.ok(m, n + ' is in the check file'); return m[1]; };
    const refused = {
        seven_things_refused: things(7),
        box_inside_a_box_refused: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', c: [{ t: 'Deeper', u: 'https://lena-kocht.example/deeper' }] }],
        not_a_list_refused: { t: 'Shop', u: 'https://lena-kocht.example/shop' },
        thing_that_is_not_an_object_refused: ['https://lena-kocht.example/shop'],
        thing_without_a_name_refused: [{ u: 'https://lena-kocht.example/shop' }],
        thing_without_a_link_refused: [{ t: 'Shop' }],
        http_link_refused: [{ t: 'Shop', u: 'http://lena-kocht.example/shop' }],
        script_link_refused: [{ t: 'Shop', u: 'javascript:alert(1)' }],
        name_of_61_refused: [{ t: 'x'.repeat(61), u: 'https://lena-kocht.example/shop' }],
        line_of_41_refused: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', s: 'x'.repeat(41) }],
        foreign_picture_folder_refused: [shop, { t: 'Book', u: 'https://lena-kocht.example/book', p: BASE + other + '/link-0123456789abcdef0123.jpg' }],
        foreign_picture_host_refused: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', p: 'https://lena-kocht.example/storage/v1/object/public/media/' + me + '/link-0123456789abcdef0123.jpg' }],
        foreign_recipe_photo_refused: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', m: BASE + other + '/meal-abcd1234.jpg' }] };
    for (const n of Object.keys(refused)) { r = K.clean({ links: [Object.assign({}, shop, { c: refused[n] })] }, { uid: me }); assert.equal(r.ok, false, n); assert.equal('page_kit|' + first(r), want(n), n); }
    r = K.clean({ links: four(4).concat([Object.assign({}, shop, { u: 'https://lena-kocht.example/l5', c: [shop] })]) }, { uid: me });
    assert.equal(r.ok, false); assert.equal('page_kit|' + first(r), want('twenty_fifth_on_a_page_refused')); assert.equal(first(r), 'links.4.c|many');
    /* what the app does with a refused thing: it is left out (the rest of the page is still drawn), never passed on */
    r = K.clean(L({ c: things(7) }), { uid: me }); assert.equal(r.kit.links[0].c.length, 6);
    r = K.clean(L({ c: [T({ c: [T()] })] }), { uid: me }); assert.deepEqual(r.kit.links[0].c, [T()], 'the thing stays, without its own things');
    r = K.clean(L({ c: [T({ u: 'javascript:alert(1)' }), T({ t: 'Ok' })] }), { uid: me }); assert.deepEqual(r.kit.links[0].c, [T({ t: 'Ok' })]);
    r = K.clean(L({ c: [T({ p: BASE + other + '/link-abcd0001.jpg' })] }), { uid: me }); assert.deepEqual(r.kit.links[0].c, [T()], 'a foreign picture is never kept');
    r = K.clean(L({ c: [T({ u: 'nope' })] }), { uid: me }); assert.ok(!('c' in r.kit.links[0]), 'nothing good inside: no c');
    r = K.clean({ links: four(4).concat([Object.assign({}, shop, { u: 'https://lena-kocht.example/l5', c: [shop] })]) }, { uid: me }); assert.ok(!('c' in r.kit.links[4]) && r.kit.links.reduce((n, x) => n + (x.c || []).length, 0) === 24);
    /* cleaning twice changes nothing, and a kit with every limit used up is still under the size limit */
    const k1 = K.clean(boxed(6), { uid: U }).kit; assert.deepEqual(K.clean(k1, { uid: U }).kit, k1);
    const full = { bio: 'b'.repeat(160), links: Array.from({ length: 24 }, (_, i) => ({ t: 'x'.repeat(58) + String(i).padStart(2, '0'), s: 's'.repeat(40), g: 'g'.repeat(16), u: 'https://lena.example/' + 'p'.repeat(477) + String(i).padStart(2, '0'),
        c: i < 4 ? Array.from({ length: 6 }, (_, j) => ({ t: 'y'.repeat(60), s: 'z'.repeat(40), u: 'https://lena-kocht.example/' + 'q'.repeat(470) + i + '-' + j })) : undefined })) };
    r = K.clean(full, { uid: U }); assert.equal(r.ok, true); assert.ok(JSON.stringify(r.kit).length < K.LIM.size);
});

test('a link with things inside is always an ordinary tile: never a network symbol, never promoted', () => {
    const ig = { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' };
    assert.ok(K.promote({ links: [clone(ig)] }).social.instagram, 'alone it becomes the symbol');
    const k = K.promote({ links: [Object.assign(clone(ig), { c: [THINGS[0]] })] }); assert.ok(!k.social || !k.social.instagram); assert.equal(k.links.length, 1); assert.equal(k.links[0].c.length, 1);
    const S = K.slots({ links: [Object.assign(clone(ig), { c: [THINGS[0]] })] }, { l: 'en' }); assert.equal(S.soc.length, 0); assert.equal(S.high.kind, 'link'); assert.equal(S.high.ck, 'in:0');
    assert.deepEqual(C.finish(boxed(3)).links[0].c, boxed(3).links[0].c, 'the editor\'s tidy form keeps the things');
});

test('the big tile: the link\'s own picture, else three rounded pictures of what is inside; one line of their names with a chevron', () => {
    /* CHANGED 25 Dec 2026 (Emmanuel, about a brand tile that showed what is inside it: "it should be her store slash main page with her branding colors"): the big tile shows the link's OWN picture when it has one. Until then
       it showed the pictures of its first three things whenever one of them had a picture. The three squares stay for a link without a
       picture of its own. */
    const noOwn = n => boxed(n, k => { delete k.links[0].p; });
    const { B, html } = page(noOwn(3), 8), hi = B.slots.high, tile = between(html, '<button type="button" class="pb-t pb-high', '</button>');
    assert.equal(hi.ck, 'in:0'); assert.equal(hi.line, 'Shop · Cookbook · Courses'); assert.deepEqual(hi.c.map(y => [y.t, y.s, y.pic, y.ad]), [['Shop', 'Knives and pans', P(13), true], ['Cookbook', '60 fast dinners', P(14), false], ['Courses', '', P(15), false]]);
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): the tile says open or closed (aria-expanded), it opens no dialog */
    assert.match(tile, /^<button type="button" class="pb-t pb-high pb-k-link pb-hasq pb-q3 pb-in" data-pb="open" data-k="in:0" aria-expanded="false" aria-label="Lena&#39;s Kitchen: opens 4 links">/);
    assert.equal(noSvg(tile).replace(/^<button[^>]*>/, ''), '<i class="pb-big" aria-hidden="true">SVG</i><span class="pb-tx"><em class="pb-tag">My brand</em><b>Lena&#39;s Kitchen</b><small class="pb-inl"><span>Shop · Cookbook · Courses</span><i aria-hidden="true">SVG</i></small></span>' +
        '<span class="pb-hps" aria-hidden="true">' + [13, 14, 15].map(n => '<i class="pb-hq pb-k-link has-pic">SVG<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + P(n) + '"></i>').join('') + '</span>');
    assert.ok(!/<a [^>]*pb-high/.test(html), 'the big tile is a button now: the link itself is the first tile of its box');
    /* one thing, two things: as many squares; six things: still three, the first three */
    for (const [n, q, line] of [[1, 1, 'Shop'], [2, 2, 'Shop · Cookbook'], [6, 3, 'Shop · Cookbook · Courses']]) {
        const h = page(noOwn(n), 8).html, t = between(h, 'class="pb-t pb-high', '</button>'); assert.equal(count(t, /class="pb-hq /g), q, n + ' things'); assert.ok(t.includes(' pb-q' + q + ' ')); assert.ok(t.includes('<span>' + line + '</span>'));
        assert.ok(t.includes('opens ' + (n + 1) + ' links'), 'the link itself counts');
    }
    /* her own second line wins; the chevron stays */
    let t = between(page(boxed(3, k => { k.links[0].s = 'Everything I make'; }), 8).html, 'class="pb-t pb-high', '</button>'); assert.ok(t.includes('<small class="pb-inl"><span>Everything I make</span><i aria-hidden="true">'));
    /* a thing without a picture shows its symbol in its square; the others keep their pictures */
    t = between(page(boxed(3, k => { delete k.links[0].p; delete k.links[0].c[1].p; }), 8).html, 'class="pb-t pb-high', '</button>'); assert.deepEqual(imgs(t), [P(13), P(15)]); assert.equal(count(t, /class="pb-hq pb-k-link"/g), 1); assert.equal(count(t, /class="pb-hq pb-k-link has-pic"/g), 2);
    /* THE NEW RULE: the link has its own picture: that ONE picture, whatever is inside (things with pictures or without) */
    for (const kit of [boxed(3), boxed(3, k => { k.links[0].c.forEach(y => { delete y.p; }); })]) {
        t = between(page(kit, 8).html, 'class="pb-t pb-high', '</button>');
        assert.ok(t.startsWith('class="pb-t pb-high pb-k-link has-pic pb-brand pb-in" data-pb="open"'), t.slice(0, 90)); assert.ok(!t.includes('pb-hps')); assert.ok(t.includes('<i class="pb-hp" aria-hidden="true"><img class="pb-pic pb-lp pb-bp"')); assert.deepEqual(imgs(t), [P(1)]); assert.ok(t.includes('pb-inl'));
    }
    /* nothing has a picture at all: three symbol squares */
    t = between(page(boxed(3, k => { delete k.links[0].p; k.links[0].c.forEach(y => { delete y.p; }); }), 8).html, 'class="pb-t pb-high', '</button>'); assert.equal(count(t, /class="pb-hq pb-k-link"/g), 3); assert.deepEqual(imgs(t), []);
    /* a recipe photo is a picture too; an address that is not in our storage is never drawn */
    t = between(page(boxed(3, k => { delete k.links[0].p; delete k.links[0].c[0].p; k.links[0].c[0].m = M(4); }), 8).html, 'class="pb-t pb-high', '</button>'); assert.deepEqual(imgs(t), [M(4), P(14), P(15)]);
    const S = K.slots(boxed(1, k => { k.links[0].c[0].p = 'https://lena-kocht.example/pic.jpg'; }), { l: 'en' }); assert.equal(S.high.c[0].pic, '', 'only our own storage is a picture');
    S.high.c[0].pic = 'https://lena-kocht.example/pic.jpg'; assert.deepEqual(imgs(K.tileHTML(S.high, 'high', 'en') + K.boxHTML({ slots: S }, 'in:0', { l: 'en' })).filter(u => u !== P(1)), [], 'and the drawing checks again');
    /* the words in three languages */
    assert.deepEqual(['en', 'de', 'es'].map(l => K.t('inOpenA', l, { s: 'Lena', n: 4 })), ['Lena: opens 4 links', 'Lena: öffnet 4 Links', 'Lena: abre 4 enlaces']);
    /* its look: three squares of a fixed size from the tile's height, a line that may run on under them */
    assert.match(css, /\.pb-high\.pb-hasq \{ --pb-q: clamp\(40px, calc\(var\(--pb-high, 112px\) \* \.52\), 66px\); --pb-qg: 6px; gap: 8px; \}/);
    assert.match(css, /\.pb-hq \{[^}]*width: var\(--pb-q\); aspect-ratio: 1 \/ 1; overflow: hidden; border-radius: 16px;/); assert.match(css, /\.pb-hq\.has-pic > svg \{ display: none; \}/);
    assert.match(css, /\.pb-hasq\.pb-q3 \.pb-inl \{ margin-right: calc\(-1 \* \(3 \* var\(--pb-q\) \+ 2 \* var\(--pb-qg\) \+ 10px\)\); \}/);
});

test('the opened box: the link itself first, then one tile per thing, in rows of three', () => {
    const { B } = page(boxed(3), 8), box = K.boxHTML(B, 'in:0', { l: 'en' });
    /* changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."): a named group in the page, no dim layer, no dialog */
    assert.match(box, /^<div class="pb-box pb-inbox pb-k-link" role="group" aria-label="Lena&#39;s Kitchen" data-back-layer>/); assert.ok(!/pb-dim|aria-modal|role="dialog"/.test(box));
    assert.ok(noSvg(box).includes('<div class="pb-bh"><i class="pb-bhi has-pic" aria-hidden="true">SVG<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + P(1) + '"></i><b>Lena&#39;s Kitchen</b><button type="button" class="pb-x" data-pb="close"'), 'the title: the link\'s name with its picture, and the X');
    const tiles = [...box.matchAll(/<a class="(pb-t [^"]*)" href="([^"]*)"( target="_blank" rel="noopener nofollow")? aria-label="([^"]*)">([\s\S]*?)<\/a>/g)].map(m => ({ cls: m[1], u: m[2], ext: !!m[3], a: m[4], inner: noSvg(m[5]) }));
    assert.deepEqual(tiles.map(x => x.u), ['https://lena-kocht.example/', 'https://lena-kocht.example/shop', 'https://lena-kocht.example/book', 'https://lena-kocht.example/courses'], 'the link itself, then its things in their order');
    assert.ok(tiles.every(x => x.ext && /^pb-t pb-soc pb-chan pb-int pb-k-\w+ has-pic$/.test(x.cls)));
    assert.deepEqual(tiles.map(x => x.a), ['Website. lena-kocht.example (opens in a new tab)', 'Shop. Knives and pans. Advertising (opens in a new tab)', 'Cookbook. 60 fast dinners (opens in a new tab)', 'Courses (opens in a new tab)']);
    assert.equal(tiles[0].inner, '<img class="pb-bg pb-lp" alt="" loading="lazy" decoding="async" src="' + P(1) + '"><i class="pb-big" aria-hidden="true">SVG</i><span class="pb-tx"><b>Website</b><small><span>lena-kocht.example</span></small></span>');
    assert.equal(tiles[1].inner, '<img class="pb-bg pb-lp" alt="" loading="lazy" decoding="async" src="' + P(13) + '"><i class="pb-big" aria-hidden="true">SVG</i><span class="pb-tx"><b>Shop</b><small><em class="pb-ad">Ad</em><span>Knives and pans</span></small></span>');
    assert.equal(tiles[3].inner, '<img class="pb-bg pb-lp" alt="" loading="lazy" decoding="async" src="' + P(15) + '"><i class="pb-big" aria-hidden="true">SVG</i><span class="pb-tx"><b>Courses</b></span>', 'no line of its own and the same site: no address repeated');
    assert.deepEqual(['de', 'es'].map(l => /<b>([^<]*)<\/b><small><span>lena-kocht\.example/.exec(K.boxHTML(B, 'in:0', { l }))[1]), ['Website', 'Sitio web']);
    /* a thing on another site shows that site; a service we know is named instead of "Website" */
    const six = K.boxHTML(page(boxed(6), 8).B, 'in:0', { l: 'en' }); assert.ok(six.includes('<b>Gift card</b><small><span>gifts.example</span></small>')); assert.ok(six.includes('src="' + M(2) + '"'), 'a recipe photo is a thing\'s picture too');
    const amz = { links: [{ t: 'My kitchen tools', u: 'https://www.amazon.de/shop/lena.kocht', ad: true, c: [THINGS[3]] }] };
    assert.ok(K.boxHTML(K.bento(amz, 8, PHONE, O), 'in:0', { l: 'en' }).includes('<b>Amazon</b><small><em class="pb-ad">Ad</em><span>amazon.de</span></small>'));
    /* 2 tiles = two halves, 3 = one row, 4 = two and two, 5 = three and two, 6 = three and three, 7 = three and four */
    for (let n = 1; n <= 6; n++) { const h = K.boxHTML(page(boxed(n), 8).B, 'in:0', { l: 'en' }); assert.ok(h.includes('<div class="pb-ing pb-in-n' + (n + 1) + '">')); assert.equal(count(h, /<a class="pb-t pb-soc pb-chan pb-int/g), n + 1); }
    assert.match(css, /\.pb-ing \{ display: grid; grid-template-columns: repeat\(12, minmax\(0, 1fr\)\); gap: 6px; \}\n\.pb-ing > \* \{ grid-column: span 4; \}/);
    assert.match(css, /\.pb-in-n2 > \*, \.pb-in-n4 > \*, \.pb-in-n5 > :nth-child\(n\+4\) \{ grid-column: span 6; \}\n\.pb-in-n7 > :nth-child\(n\+4\) \{ grid-column: span 3; \}/);
    assert.match(css, /\.pb-narrow \.pb-in-n7 > :nth-child\(n\+4\) \{ grid-column: span 6; \}/, 'seven on the narrowest phone: three, two and two');
    assert.match(css, /\.pb-narrow \.pb-high\.pb-q3 \.pb-tx b \{ font-size: 16px; \}/, 'three squares on the narrowest phone: the name one size smaller, so it is not cut');
    assert.match(css, /\.pb-int \{ min-height: 150px;/); assert.match(css, /\.pb-in-n4 > \.pb-int, \.pb-in-n5 > \.pb-int, \.pb-in-n6 > \.pb-int, \.pb-in-n7 > \.pb-int \{ min-height: 122px; \}/);
    /* without pictures: symbols on the kind's tint, and the title's symbol */
    const bare = K.boxHTML(page(boxed(2, k => { delete k.links[0].p; k.links[0].c.forEach(y => { delete y.p; }); }), 8).B, 'in:0', { l: 'en' }); assert.deepEqual(imgs(bare), []); assert.ok(!bare.includes('has-pic')); assert.ok(noSvg(bare).includes('<div class="pb-bh"><i aria-hidden="true">SVG</i><b>'));
    /* nothing to open: no box */
    assert.equal(K.boxHTML(B, 'in:1', { l: 'en' }), ''); assert.equal(K.boxHTML(page(eleven(P), 8).B, 'in:0', { l: 'en' }), ''); assert.equal(K.boxHTML(B, 'in:x', { l: 'en' }), '');
});

test('hostile names stay text on the tile, in its spoken label and in the box', () => {
    const evil = '<img src=x onerror=alert(1)>', k = boxed(2, x => { x.links[0].t = evil + '"'; x.links[0].c[0].t = evil; x.links[0].c[0].s = '"><script>alert(1)</script>'; x.links[0].c[1].t = '\'" onclick="alert(1)'; });
    const { B, html } = page(K.clean(k, { uid: U }).kit, 8), box = K.boxHTML(B, 'in:0', { l: 'en' });
    for (const h of [html, box]) { assert.ok(!/<img src=x|<script|" onclick="alert/.test(h)); assert.ok(h.includes('&lt;img src=x onerror=alert(1)&gt;')); }
    assert.ok(box.includes('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;')); assert.ok(html.includes('aria-label="&lt;img src=x onerror=alert(1)&gt;&quot;: opens 3 links"'));
    assert.deepEqual(imgs(html + box).filter(u => u.indexOf(BASE) !== 0), [], 'every picture address is our own storage');
});

test('a medium, a small and a "More links" tile with things inside open the same box', () => {
    const k = boxed(3, x => { x.links[1].c = clone(THINGS.slice(3, 5)); x.links[5].c = clone(THINGS.slice(0, 2)); }), { B, html } = page(k, 8);
    assert.deepEqual([B.slots.high.ck, B.slots.mid[0].ck, B.slots.small.find(x => x.t === 'Amazon').ck], ['in:0', 'in:1', 'in:2'], 'numbered in the page\'s own order');
    const mid = between(html, '<button type="button" class="pb-t pb-mid', '</button>'), small = between(html, '<button type="button" class="pb-t pb-small', '</button>');
    assert.ok(mid.startsWith('<button type="button" class="pb-t pb-mid pb-k-link has-pic pb-in pb-stack" data-pb="open" data-k="in:1" aria-expanded="false" aria-label="Agency: opens 3 links">'), 'aria-expanded since 25 Dec 2026, see above');
    assert.equal(noSvg(mid).replace(/^<button[^>]*>/, ''), '<i class="pb-th has-pic" aria-hidden="true">SVG<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + P(2) + '"></i><span class="pb-tx"><b>Agency</b><small><span>For brands</span></small></span>', 'inside it looks as it did');
    assert.ok(small.startsWith('<button type="button" class="pb-t pb-small pb-k-shop has-pic pb-in pb-stack" data-pb="open" data-k="in:2" aria-expanded="false" aria-label="Amazon: opens 3 links">'));
    assert.ok(small.includes('<b class="pb-1w">Amazon</b><em class="pb-ad">Ad</em>'));
    const b1 = K.boxHTML(B, 'in:1', { l: 'en' }), b2 = K.boxHTML(B, 'in:2', { l: 'en' });
    assert.ok(b1.includes('aria-label="Agency"') && b1.includes('pb-in-n3') && b1.includes('href="https://agentur.example/lena"') && b1.includes('<b>Cast-iron pan 28 cm</b>'));
    assert.ok(b2.includes('aria-label="Amazon"') && b2.includes('<b>Amazon</b><small><em class="pb-ad">Ad</em><span>amazon.de</span></small>') && b2.includes('<b>Cookbook</b>'));
    /* the lid: the channel stack's own edge; on a small tile a low tab in the gap above, so the tile keeps its height */
    assert.match(css, /\.pb-stack \{ overflow: visible; margin-top: 7px; \}/); assert.match(css, /\.pb-small\.pb-stack \{ margin-top: 0; \}\n\.pb-small\.pb-stack::after \{ left: 10px; right: 10px; top: -5px; height: 4px;/);
    /* in "More links": the box tile opens the link's own box (the page puts it over the More box and goes back to it) */
    const many = eleven(P); many.links = many.links.slice(0, 7).concat(['Cookbook', 'Knife shop', 'Meal plan', 'Workshop', 'Press kit'].map((t, i) => ({ t, u: 'https://more' + i + '.example/', p: P(i + 20) })), many.links.slice(7));
    many.links.find(x => x.t === 'Knife shop').c = clone(THINGS.slice(3, 6));
    const Bm = K.bento(many, 8, PHONE, Object.assign({ count: 8 }, O)), inMore = Bm.slots.more.find(x => x.t === 'Knife shop'); assert.ok(inMore && inMore.ck === 'in:0');
    const more = K.boxHTML(Bm, 'more', { l: 'en' }); assert.ok(more.includes('<button type="button" class="pb-t pb-boxt pb-k-link has-pic pb-in pb-stack" data-pb="open" data-k="in:0" aria-expanded="false" aria-label="Knife shop: opens 4 links">'));
    assert.ok(K.boxHTML(Bm, 'in:0', { l: 'en' }).includes('aria-label="Knife shop"'));
    /* the page's code. changed 25 Dec 2026 (Emmanuel: "They should open not on top like a pop-up, but they should open below it like a pop-down."):
       the link's panel opens INSIDE the "More links" panel, under the row of its tile (level 2); one step back closes only that one; on the public page it is a second history step */
    const open = between(pp, '    function openBox(st, key, from, quiet) {', '    function closeBox(st, o) {'), close = between(pp, '    function closeBox(st, o) {', '    const boxed = ');
    assert.match(open, /const depth = depthOf\(st\), level = quiet \? quiet : from && st\.boxW && st\.boxW\.contains\(from\) \? 2 : 1;/);
    assert.match(open, /w\.className = 'pb-drop' \+ \(level === 2 \? ' pb-drop2' : ''\);/); assert.match(open, /if \(level === 2\) \{ st\.boxInW = w; st\.boxIn = key; \} else \{ st\.boxW = w; st\.box = key; \}/);
    assert.match(open, /if \(level > depth\) W\.history\.pushState\(\{ pbBox: level \}, ''\);/); assert.match(close, /const to = o\.all \? 0 : o\.to != null \? Math\.max\(0, Math\.min\(depth, o\.to\)\) : depth - 1;/, 'one step back by default');
    assert.match(pp, /if \(to < 2 && st\.boxInW\) \{ trig = unplace\(st\.boxInW, o\); st\.boxInW = null; st\.boxIn = ''; \}\n\s+if \(to < 1 && st\.boxW\) \{ trig = unplace\(st\.boxW, o\); st\.boxW = null; st\.box = ''; \}/);
    assert.match(pp, /if \(!s\.pbAll && depthOf\(st\) > d\) closeBox\(st, \{ popped: true, to: d \}\);/, 'the phone\'s Back: the page follows the level the history says');
    assert.ok(!/backUnder|boxUnder/.test(pp), 'the old way (the link\'s box replaced the More box and was put back) is gone');
    /* every panel opens downwards from under its tile's row now: no special case for the big tile */
    assert.ok(!/const down = |anchor\.offsetTop/.test(open)); assert.match(open, /row\.after\(w\); retrack\(g\);/);
    /* the same component as every box: Escape / its X / the tile / Back close it (pinned in page-bento-20261224) */
    assert.equal(count(code(pp), /function openBox\(/g), 1); assert.equal(count(code(core), /function boxWrap\(/g), 1); assert.match(core, /if \(\/\^in:\\d\+\$\/\.test\(key \|\| ''\)\)/);
});

test('one failing picture falls back alone: its square shows its symbol, the tile and the other pictures stay', () => {
    const f = between(pp, '    function picFail(im) {', "    D.addEventListener('click', e => {\n        const b = e.target && e.target.closest && e.target.closest('[data-pp]')");
    const cls = init => { const s = new Set(init); return { contains: c => s.has(c), remove: c => s.delete(c), add: c => s.add(c), has: c => s.has(c) }; };
    const got = {}, env = { D: { addEventListener: (n, fn, cap) => { if (n !== 'click') got[n] = { fn, cap }; } } }; run(f, env, ['picFail']);
    for (const own of ['pb-hq', 'pb-bhi']) {
        const sq = { classList: cls([own, 'has-pic']) }, tile = { classList: cls(['pb-t', 'pb-high', 'pb-hasq']) }; let gone = 0, askedTile = 0;
        const im = { tagName: 'IMG', classList: cls(['pb-pic', 'pb-lp']), closest: s => (s === '.pb-th, .pb-hq, .pb-bhi' ? sq : s === '.pb-t' ? (askedTile++, tile) : null), remove: () => { gone++; } };
        got.error.fn({ target: im }); assert.equal(gone, 1); assert.equal(sq.classList.has('has-pic'), false, own); assert.equal(askedTile, 0, 'the tile is not touched'); assert.equal(tile.classList.has('pb-hasq'), true);
    }
    /* a tile of the opened box (.pb-int) is a picture tile like a channel's: it becomes the symbol tile */
    const tile = { classList: cls(['pb-t', 'pb-int', 'has-pic']) }; let gone = 0;
    got.error.fn({ target: { tagName: 'IMG', classList: cls(['pb-bg', 'pb-lp']), closest: s => (s === '.pb-t' ? tile : null), remove: () => { gone++; } } }); assert.equal(gone, 1); assert.equal(tile.classList.has('has-pic'), false);
    assert.match(css, /\.pb-bhi\.has-pic > svg \{ display: none; \}/); assert.ok(!/onerror=/.test(core + pp));
});

test('a page without anything inside is drawn byte for byte as before', () => {
    /* sha256 (16 hex) of the page, its four boxes, its slots and its cleaned kit, from the code BEFORE this change (commit aa5e9456).
       Changed 25 Dec 2026 (Emmanuel: "YouTube, Instagram, TikTok. Those profile pictures are just repetitive. Would be better if we have
       our own internal design."): a network tile on the page no longer draws a photo or the small symbol chip. So the hashes are taken
       with the page's network tiles reduced on BOTH sides (NETN below takes the photo, the chip and "has-pic" out of them): the values
       here come from the code before that change (commit 30e5124d, whose output this test had found equal to aa5e9456's), reduced the
       same way. Everything else, the opened boxes with their channel pictures included, is still compared byte for byte. */
    const NETN = h => h.replace(/<(a|button)( type="button")? class="pb-t pb-soc(?! pb-chan)[^"]*"[\s\S]*?<\/\1>/g, m => m.replace(' has-pic', '').replace(/<img class="pb-bg[^"]*"[^>]*>/, '').replace(/<i class="pb-ci"[\s\S]*?<\/i>/, ''));
    /* the same day three network symbols were drawn again (the symbol is now the face of the tile): their old drawings are put back
       before hashing, so the comparison still holds for everything around them */
    const GLYPH = [['<path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8"/><path d="M14 3.5c.4 2.6 2.1 4.3 4.8 4.6"/>', ['tiktok', '<path d="M13.8 3v11.9a4.2 4.2 0 1 1-4.2-4.2"/><path d="M13.8 3c.4 2.9 2.3 4.8 5.3 5.1"/>']],
        ['<path d="M10.2 9.4l4.6 2.6-4.6 2.6z"/>', ['youtube', '<path d="M10.1 9.1l5 2.9-5 2.9z" fill="currentColor"/>']],
        ['<path d="M16.5 8.6c-.9-2-2.4-3.1-4.6-3.1-3.2 0-5.2 2.4-5.2 6.5s2 6.5 5.3 6.5c2.6 0 4.5-1.4 4.5-3.5 0-2-1.6-3.1-4-3.1-1.8 0-3 .8-3 2.1"/>', ['threads', '<path d="M17.9 8.1c-.9-2.6-2.9-4-5.8-4-4 0-6.4 2.8-6.4 7.9s2.5 7.9 6.5 7.9c3.2 0 5.5-1.9 5.5-4.4 0-2.4-2-3.8-5.2-3.8-2.2 0-3.5.9-3.5 2.4 0 1.3 1 2.2 2.6 2.2 2.2 0 3.4-1.6 3.4-4.5 0-2.2-1-3.3-2.8-3.3-1 0-1.8.4-2.4 1.2"/>']]];
    /* changed again 25 Dec 2026 (Emmanuel, on another link service's podcast preview: "you see how the preview looks like"): a link to
       one video or episode with an official player is now a button that opens its preview, not a link that leaves at once. The "old"
       page here has one such video. That one tile (and the three keys its slot gained) is left out on BOTH sides; its new markup is
       pinned in tests/page-play-20261225.test.cjs. Everything else is still compared byte for byte. */
    const MEDN = h => h.replace(/<a class="pb-t [^"]*" href="https:\/\/www\.youtube\.com\/watch\?v=abc123DEF45"[\s\S]*?<\/a>/g, '').replace(/<button type="button" class="pb-t [^"]*\bpb-med\b[^"]*"[\s\S]*?<\/button>/g, ''), /* 25 Dec 2026, later ("channels change places"): the slots also name all networks in page order (nets) for the editor's Move; the page draws nothing from it, so it is left out here like the three keys above */ noMedia = (k, v) => (k === 'media' || k === 'mk' || k === 'own' || k === 'nets' ? undefined : v);
    const WAS = { 'pics-en-390': 'f09fe1e7095092d4', 'pics-en-320': '0479785c3d245573', 'pics-de-390': '49ea42fa8c8f4d7b', 'pics-de-320': '3ecefacd7a7e6fb4', 'pics-es-390': 'ecb7b14d5738bba4', 'pics-es-320': '826a8e37ec9cf2c3',
        'plain-en-390': '86f99dde65372a0a', 'plain-en-320': '96879a8ff3ad2787', 'plain-de-390': '6581363493e98f80', 'plain-de-320': 'f74d5e9a93c7f6dd', 'plain-es-390': '31154e390a7bdfa7', 'plain-es-320': 'ae162f43712fda10',
        'sixteen-en-390': '6963feab12869209', 'sixteen-en-320': '90c474f4fec13013', 'sixteen-de-390': '0a2fab885ea58a50', 'sixteen-de-320': '8ce20718f708d569', 'sixteen-es-390': '0b1e96a9a86ca6da', 'sixteen-es-320': 'd0361c86062f4508',
        'old-en-390': '21d055c893bda5c6', 'old-en-320': 'a2b2dfc519af1552', 'old-de-390': '2d6a50e09feea4db', 'old-de-320': '5485337b36dc2143', 'old-es-390': '3a31402ca9734b22', 'old-es-320': '291bb036e655eaf9' };
    const sixteen = () => { const k = eleven(P); k.links = k.links.slice(0, 7).concat(['Cookbook', 'Knife shop', 'Meal plan', 'Workshop', 'Press kit'].map((t, i) => ({ t, u: 'https://more' + i + '.example/', p: P(i + 20) })), k.links.slice(7)); k.codes = [{ brand: 'Knife shop', code: 'LENA10', note: '10 % off' }]; return k; };
    const old = { v: 1, social: { instagram: 'https://www.instagram.com/lena.kocht' }, links: [{ t: 'Salmon bowl in 10 minutes', u: 'https://www.youtube.com/watch?v=abc123DEF45', m: M(3) }, { t: 'Newsletter', s: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/newsletter', k: 'news' }, { t: 'Walking Club', s: 'Berlin', u: 'https://walking-club.example/' }] };
    const now = {};
    for (const [name, k] of [['pics', eleven(P)], ['plain', eleven()], ['sixteen', sixteen()], ['old', old]]) for (const l of ['en', 'de', 'es']) for (const [bn, box] of [['390', { w: 390, h: 844 }], ['320', { w: 320, h: 568 }]]) {
        const o = { l, name: 'Lena', foot: true, count: 8 }, B = K.bento(k, 8, box, o); let h = K.bentoHTML(B, person(8), o); for (const key of ['more', 'codes', 'net:instagram', 'net:tiktok']) h += '|' + K.boxHTML(B, key, { l });
        /* changed again 25 Dec 2026 (Emmanuel, about a brand tile that showed what is inside it: "it should be her store slash main page with her branding colors"): the big tile with its own picture carries the class pb-brand and asks for that one picture so that its colour can be read. Exactly those two things are put back here. */
        h = h.replace(/ has-pic pb-brand/g, ' has-pic').replace(/<img class="pb-pic pb-lp pb-bp" crossorigin="anonymous" alt="" loading="lazy" decoding="async"/g, '<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async"');
        h = MEDN(NETN(h)); for (const [was, is] of GLYPH) { assert.ok(K.IC[is[0]].includes(is[1]), is[0]); h = h.split(is[1]).join(was); }
        h = h.replace(/ aria-expanded="false"/g, ' aria-haspopup="dialog"').replace(/<div class="pb-box([^"]*)" role="group" aria-label="([^"]*)" data-back-layer>/g, '<div class="pb-dim" data-pb="close" aria-hidden="true"></div><div class="pb-box$1" role="dialog" aria-modal="true" aria-label="$2" data-back-layer tabindex="-1">');
        now[name + '-' + l + '-' + bn] = sha(h + '|' + JSON.stringify(K.slots(k, { l }), noMedia) + '|' + JSON.stringify(K.clean(k, { uid: U })));
    }
    /* changed 25 Dec 2026 (same owner sentence): since the boxes open in the page, a tile that opens one says aria-expanded and the
       box is a named group without a dim layer. Exactly these two things are put back here; everything else is still byte for byte. */
    assert.deepEqual(now, WAS);
    /* and such a page has none of the new marks */
    const h = page(eleven(P), 8).html; assert.ok(!/pb-in\b|pb-hasq|pb-hps|pb-inl|data-k="in:/.test(h)); assert.ok(/<a class="pb-t pb-high pb-k-link has-pic pb-brand" href="https:\/\/lena-kocht\.example\/"/.test(h), 'the big tile without things is the plain link it was (25 Dec 2026: with the mark pb-brand, since it shows its own picture)');
    for (const x of [K.slots(eleven(P), { l: 'en' }).high].concat(K.slots(eleven(P), { l: 'en' }).mid)) assert.deepEqual(Object.keys(x), ['kind', 't', 's', 'u', 'icon', 'pic', 'g', 'ad', 'play']);
});

test('the page still fits one screen: the rows do not know about what is inside', () => {
    const sizes = [[390, 844], [393, 852], [320, 568], [820, 1180]], plain = eleven(P), kits = [boxed(1), boxed(3), boxed(6), boxed(3, k => { k.links[1].c = clone(THINGS.slice(3, 5)); k.links[5].c = clone(THINGS.slice(0, 2)); })];
    delete plain.links[0].s;
    for (const [w, h] of sizes) for (const l of ['en', 'de', 'es']) {
        const o = Object.assign({ count: 8 }, O, { l }), A = K.bento(plain, 8, { w, h }, o), shape = B => JSON.stringify(Object.assign({}, B, { slots: null }));
        /* the smallest phone scrolled a little before this change too (the tray's own scroll, pinned in page-bento-20261224): the same now */
        assert.equal(A.scroll, h < 600, w + 'x' + h);
        for (const k of kits) assert.equal(shape(K.bento(k, 8, { w, h }, o)), shape(A), w + 'x' + h + ' ' + l);
    }
    /* the numbers on an iPhone and on the smallest phone, as they were on 25 Dec 2026 before this change */
    const rows = (w, h) => K.bento(boxed(3), 8, { w, h }, Object.assign({ count: 8 }, O)).rows.map(r => r.k + ':' + r.h).join(' ');
    assert.equal(rows(390, 844), K.bento(eleven(P), 8, PHONE, Object.assign({ count: 8 }, O)).rows.map(r => r.k + ':' + r.h).join(' '));
    assert.ok(K.bento(boxed(3), 8, { w: 320, h: 568 }, Object.assign({ count: 8 }, O)).rows.every(r => r.k !== 'small' || r.h >= 44), 'a small tile is still 44 px to tap');
    const b = between(core, '    function bento(raw, recipes, box, o) {', '    function mosaic('); assert.ok(!/\.c\b|\.ck\b|hasIn/.test(code(b)), 'the solver never looks inside a link');
    /* three squares and the words side by side on the smallest phone: 3 x 40 + 2 x 4 next to at least 100 px of words */
    const B = K.bento(boxed(3), 8, { w: 320, h: 568 }, Object.assign({ count: 8 }, O)); assert.ok(B.inner - 2 - 20 - 8 - (3 * 40 + 2 * 4) >= 100, String(B.inner));
});

test('the editor\'s rules: 6 in a link, 24 on the page, a name from the address, nothing inside a thing', () => {
    let k = { links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Agency', u: 'https://agentur.example/lena' }] };
    assert.deepEqual(C.insideOf(k, 0), []); assert.equal(C.insideN(k), 0); assert.equal(C.insideRoom(k, 0), 6); assert.equal(C.insideFull(k, 0), '');
    /* a thing from its sheet's fields */
    assert.deepEqual(C.thingOf({ t: ' Shop ', u: 'lena-kocht.example/shop', s: 'Knives and pans', ad: true, p: P(13) }).thing, { t: 'Shop', u: 'https://lena-kocht.example/shop', s: 'Knives and pans', ad: true, p: P(13) });
    assert.deepEqual(C.thingOf({ t: 'Book', u: 'https://lena-kocht.example/book', m: M(2), p: '' }).thing, { t: 'Book', u: 'https://lena-kocht.example/book', m: M(2) });
    assert.deepEqual(C.thingOf({ t: 'Book', u: 'https://lena-kocht.example/book', m: M(2), p: P(3) }).thing, { t: 'Book', u: 'https://lena-kocht.example/book', p: P(3) }, 'one picture at most, the own one wins');
    assert.deepEqual(C.thingOf({ t: 'Book', u: 'https://lena-kocht.example/book', p: 'https://lena-kocht.example/a.jpg', c: [{ t: 'x', u: 'https://x.example/' }], k: 'shop' }).thing, { t: 'Book', u: 'https://lena-kocht.example/book' }, 'only our storage, never things of its own');
    assert.deepEqual(C.thingOf({ t: 'x', u: '' }), { at: 'u', why: 'e_need' }); assert.deepEqual(C.thingOf({ t: 'x', u: 'not a link' }), { at: 'u', why: 'e_url' }); assert.deepEqual(C.thingOf({ t: 'x', u: 'javascript:alert(1)' }), { at: 'u', why: 'e_url' });
    /* a name left empty: a word from the address, a service's own name, else the site's */
    assert.deepEqual(['https://lena-kocht.example/shop', 'https://lena-kocht.example/products/cast-iron-pan/', 'https://lena-kocht.example/p/12345', 'https://www.amazon.de/shop/lena.kocht', 'https://lena-kocht.example/'].map(u => C.thingOf({ u }).thing.t), ['Shop', 'Cast iron pan', 'Lena-kocht', 'Amazon', 'Lena-kocht']);
    assert.equal(C.thingOf({ t: 'x'.repeat(80), u: 'https://a.example/' }).thing.t.length, K.LIM.title); assert.equal(C.thingOf({ t: 'a', u: 'https://a.example/', s: 'y'.repeat(60) }).thing.s.length, K.LIM.sub);
    /* a new thing that earns money is marked by itself, as "Add a link" does; an edited one follows its switch */
    assert.equal(C.thingOf({ t: 'Tools', u: 'https://www.amazon.de/shop/lena.kocht' }, { fresh: true }).thing.ad, true); assert.ok(!('ad' in C.thingOf({ t: 'Tools', u: 'https://www.amazon.de/shop/lena.kocht' }).thing));
    /* add, change, move, remove: always a new kit */
    const k0 = clone(k); k = C.setThing(k, 0, -1, THINGS[0]); k = C.setThing(k, 0, -1, THINGS[1]); k = C.setThing(k, 0, -1, THINGS[2]); assert.deepEqual(k0, { links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Agency', u: 'https://agentur.example/lena' }] });
    assert.deepEqual(C.insideOf(k, 0).map(y => y.t), ['Shop', 'Cookbook', 'Courses']); assert.equal(C.insideN(k), 3); assert.equal(C.insideRoom(k, 0), 3);
    assert.deepEqual(C.insideOf(C.setThing(k, 0, 1, THINGS[4]), 0).map(y => y.t), ['Shop', 'Meal plan', 'Courses']);
    assert.deepEqual(C.insideOf(C.moveIn(k, 0, 2, 1), 0).map(y => y.t), ['Shop', 'Courses', 'Cookbook']); assert.deepEqual(C.moveIn(k, 0, 0, -1), k); assert.deepEqual(C.moveIn(k, 0, 2, 3), k);
    assert.deepEqual(C.insideOf(C.dropThing(k, 0, 1), 0).map(y => y.t), ['Shop', 'Courses']); assert.ok(!('c' in C.dropThing(C.dropThing(C.dropThing(k, 0, 0), 0, 0), 0, 0).links[0]), 'the last one gone: no c');
    /* six in one link */
    for (const y of THINGS.slice(3)) k = C.setThing(k, 0, -1, y);
    assert.equal(C.insideOf(k, 0).length, 6); assert.equal(C.insideRoom(k, 0), 0); assert.equal(C.insideFull(k, 0), 'link'); assert.deepEqual(C.setThing(k, 0, -1, T()), k, 'a seventh is not added');
    assert.equal(C.insideOf(C.setThing(k, 0, 5, T()), 0)[5].t, 'Book', 'changing one of the six still works');
    /* twenty-four on the page */
    let big = { links: Array.from({ length: 5 }, (_, i) => ({ t: 'L' + i, u: 'https://l' + i + '.example/' })) };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) big = C.setThing(big, i, -1, T({ u: 'https://lena-kocht.example/' + i + '-' + j }));
    assert.equal(C.insideN(big), 24); assert.equal(C.insideRoom(big, 4), 0); assert.equal(C.insideFull(big, 4), 'page'); assert.deepEqual(C.setThing(big, 4, -1, T()), big);
    assert.equal(K.clean(big, { uid: U }).ok, true, 'what the editor builds is what the rule accepts'); assert.equal(K.clean(k, { uid: U }).ok, true);
    /* the sheet and the box use these, not their own arithmetic. 25 Dec 2026, rewritten ("It's confusing to set up what will be in
       what box."): the list screen is gone; the sheet's checks are in thingApply, and the opened box asks the same insideFull */
    assert.match(guide, /const r = C\.thingOf\(v, \{ fresh \}\); if \(!r\.thing\) \{ failAt\(r\.at, r\.why\); return -1; \}/); assert.match(guide, /g\.kit = C\.setThing\(g\.kit, i, j, r\.thing\);/);
    assert.match(guide, /if \(fresh && !C\.insideRoom\(g\.kit, i\)\) \{ failAt\('t', C\.insideFull\(g\.kit, i\) === 'page' \? 'inPageFull' : 'inFull'\); return -1; \}/); assert.match(read('page-guide-core.js'), /const i = linkAt\(ref\), full = insideFull\(kit, i\);/);
});

test('the bring-over into a link: plain things, as many as fit, pictures by the same call', () => {
    const imp = { links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Shop', u: 'https://lena-kocht.example/shop/' }, { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', pic: 'https://ugc.production.linktr.ee/a2/news.png' },
        { t: 'Amazon', u: 'https://www.amazon.de/shop/lena.kocht', pic: 'https://ugc.production.linktr.ee/a5/amz.jpeg' }, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }, { t: 'Impressum', u: 'https://lena-kocht.example/impressum' }, { t: 'Newsletter again', u: 'https://lena-kocht.example/newsletter' }, { t: 'Bad', u: 'javascript:alert(1)' }],
        social: [{ u: 'https://www.youtube.com/@lenakocht' }], email: 'lena@lena-kocht.example', bio: 'Low-carb dinners.' };
    let k = { links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', c: clone(THINGS.slice(0, 4)) }] };
    const f = C.foundIn(imp, k, 0);
    assert.deepEqual(f.items.map(x => x.t), ['Newsletter', 'Amazon', 'Instagram', 'YouTube'], 'not the link itself, not what is inside already, no copy, no Impressum, no e-mail, no sentence');
    assert.ok(f.items.every(x => x.as === 'thing' && x.thing && x.thing.t === x.t)); assert.equal(f.room, 2); assert.deepEqual(f.off, { l4: true, s0: true }, 'the first two are ticked, the rest start without a tick');
    assert.equal(f.items[1].thing.ad, true, 'a shop address is marked Ad by itself'); assert.equal(f.items[2].icon, 'instagram'); assert.deepEqual(f.items[2].thing, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }, 'an account is a plain thing here');
    /* only the ticked ones' pictures are asked for (the same helper as the page's bring-over) */
    assert.deepEqual(C.picAsk(f.items, f.off, v => v), ['https://ugc.production.linktr.ee/a2/news.png', 'https://ugc.production.linktr.ee/a5/amz.jpeg']);
    const map = { 'https://ugc.production.linktr.ee/a2/news.png': P(40), 'https://ugc.production.linktr.ee/a5/amz.jpeg': 'https://lena-kocht.example/x.jpg' };
    const out = C.absorbIn(k, 0, f.items, f.off, map);
    assert.deepEqual(C.insideOf(out, 0).map(y => y.t + (y.p ? ' p' : '')), ['Shop p', 'Cookbook p', 'Courses p', 'Cast-iron pan 28 cm p', 'Newsletter p', 'Amazon'], 'a picture that is not in my folder is left out, the thing still comes');
    assert.equal(out.links.length, 1, 'nothing is added to the page itself'); assert.ok(!out.social && !out.bio && !out.contact && !out.legal); assert.equal(K.clean(out, { uid: U }).ok, true);
    /* more ticks than places: only what fits is filed */
    assert.equal(C.insideOf(C.absorbIn(k, 0, f.items, {}, {}), 0).length, 6); assert.deepEqual(C.foundIn(imp, k, 3), { items: [], off: {}, room: 0 });
    /* wiring: the same function and the same call; one line when a tick does not fit */
    assert.match(guide, /const f = g\.into \? C\.foundIn\(r, g\.kit, g\.sel\) : C\.found\(r, g\.kit\);/); assert.match(guide, /if \(g\.into\) \{ g\.kit = C\.absorbIn\(g\.kit, g\.sel, im\.items, im\.off, got\.map\);/);
    assert.match(guide, /if \(g\.into && im\.off\[arg\] && im\.items\.filter\(it => !im\.off\[it\.id\]\)\.length >= im\.room\) \{ toast\(tr\('inFoundFull'\)\); live\(tr\('inFoundFull'\)\); return; \}/);
    assert.equal(count(code(guide), /functions\/v1\/page-import/g), 1, 'still ONE call site to the import function');
});

/* 25 Dec 2026, rewritten the same day. Emmanuel: "It's good one tiny bit. It's confusing to set up what will be in what box."
   The row "What is inside? (optional)" on "Change this link" and its own list screen are gone: what is inside a link is set up
   where it shows, in the link's opened box on "Your page" (DECISIONS.md "the editor is the box"; tests/page-edit-20261225.test.cjs
   holds the new screen). What this test still holds: the thing's own small sheet with the SAME Picture row and ONE Save, Remove
   asks once in its own row, nothing reaches the page before a Save, and Back is one step everywhere. */
test('the editor: what is inside is set up in the opened box, a thing has its own small sheet, and Back is one step everywhere', () => {
    const link = between(guide, '        link: () => {', '        chan: () => {'), thing = between(guide, '        thing: () => {', '        codes: () => {');
    /* the list screen and its row are gone, with the handlers and the words only they used */
    assert.ok(!guide.includes('        inside: () => {'));
    for (const a of ['data-g="inside"', 'data-g="inup"', 'data-g="indown"', 'data-g="inbring"', "a === 'inside'", "a === 'inup'", "a === 'indown'", "a === 'inbring'", "push('inside'"]) assert.ok(!guide.includes(a), a);
    for (const k of ['inRow', 'inQ', 'inS', 'inNone', 'inAdd', 'inSee', 'inFirst']) assert.equal(C.TX[k], undefined, k + ' went with the list screen');
    /* the opened box says it: every thing is a button, the next free place is the dashed "Add inside", a full link says its limit in words */
    let kit = C.settle({ links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', c: THINGS.slice(0, 2) }, { t: 'Agency', u: 'https://agentur.example/lena' }] });
    const panel = k => C.editBoxHTML(C.editBento(k, 3, { w: 390, h: 844, room: 358 }, { l: 'en' }), 'l0', { l: 'en', kit: k, state: {} });
    let p = panel(kit); assert.equal(count(p, /data-pe="thing" data-ref="l0\.\d"/g), 2); assert.match(p, /class="pb-t pb-soc pb-chan pb-int pe-add pe-addt" data-pe="addin" data-ref="l0"><svg [^>]*>[^\n]*?<\/svg><span><b>Add inside<\/b>/); assert.ok(!p.includes('pe-note'));
    for (const y of THINGS.slice(2)) kit = C.setThing(kit, 0, -1, y);
    p = panel(kit); assert.equal(count(p, /data-pe="thing"/g), 6); assert.ok(!p.includes('data-pe="addin"')); assert.ok(p.includes('<p class="pe-note">' + C.TX.inFull[0] + '</p>'));
    assert.ok(!/href=|data-pb=|data-pp=/.test(p), 'in the editor nothing in the box is a link that leaves');
    /* a link with nothing inside yet: one clear row on its sheet, not behind "More" */
    assert.match(link, /\(plain && !has && C\.insideRoom\(g\.kit, i\) \? actRow\('addin', ICX\.type, tr\('inAddRow'\), tr\('inAddRowS'\)\) : ''\)/);
    assert.ok(!/actRow\(/.test(between(link, 'const moreBody = ', 'const plain = ')), 'not behind "More"');
    /* the thing's sheet: Name, Link, the SAME Picture row, More: second line and Ad; ONE Save */
    assert.match(thing, /field\(\{ v: 't', label: tr\('inName'\)[^}]*\}\) \+ field\(\{ v: 'u', label: tr\('lUrl'\)[^}]*\}\) \+\s*'<div id="pkPicBox">' \+ picBlock\(y\) \+ '<\/div>'/);
    assert.match(thing, /const moreBody = g\.more \? field\(\{ v: 's', label: tr\('lSub'\)[^}]*\}\) \+ sw\('ad', v\.ad, tr\('adSw'\), tr\('adS'\)\) : '';/); assert.match(thing, /go: \{ label: busy \? tr\('picUp'\) : tr\('save'\), fn: thingGo, busy \}/);
    assert.match(thing, /q: tr\(fresh \? 'thingAddQ' : 'thingQ'\), s: tr\('wIn', \{ t: bt \}\)/, 'its first line says in which box it is');
    /* Remove asks once, in its own row on the sheet; the bring-over is the quiet second way on a new thing */
    for (const a of ['data-g="inrm"', 'data-g="inrmyes"', 'data-g="inkeep"', "tr('inAskRm', { t })"]) assert.ok(thing.includes(a), a);
    assert.match(thing, /skip: fresh && IMPORT_ON && !busy \? \{ label: tr\('inBring'\), fn: \(\) => \{ g\.into = \{ sel: g\.sel \}; if \(!g\.ans\.src\) g\.ans\.src = 'linktree'; push\('paste'\); \} \} : null/);
    assert.equal(count(code(guide), /function picBlock\(/g), 1, 'the Picture row is not written twice'); assert.equal(count(code(guide), /function sendPhoto\(/g), 1); assert.equal(count(code(guide), /function pickPhoto\(/g), 1);
    assert.match(guide, /const PICV = \{ link: 1, thing: 1 \};\n    const picKey = \(\) => \(top\(\) === 'thing' \? g\.sel \+ ':' \+ g\.tsel : String\(g\.sel\)\);/);
    assert.match(guide, /if \(!PICV\[top\(\)\] \|\| picKey\(\) !== sel\) \{ dropUp\(\); return; \}/, 'a photo that arrives late never lands on another sheet');
    /* nothing reaches the page before a Save: the thing is written in thingApply, after the checks; the photo only sets the sheet's own value */
    const ap = between(guide, '    function thingApply() {', '    async function thingGo() {'), go = between(guide, '    async function thingGo() {', '    /* a row of a thing\'s sheet');
    assert.ok(ap.indexOf("if (g.up && g.up.sel === picKey() && g.up.state === 'up') return -1;") < ap.indexOf('g.kit = C.setThing(') && ap.indexOf('C.thingOf(v') < ap.indexOf('g.kit = C.setThing('));
    assert.match(go, /j = thingApply\(\); if \(j < 0\) return;\n        if \(g\.unsaved\) saveDraft\(\); else \{ const ok = await commit\(\); if \(g !== me\) return; if \(!ok\) return; \}/); assert.ok(!/g\.kit\b[^;]*=/.test(between(guide, '    async function sendPhoto(blob, url) {', '    /* a row\'s or the preview\'s picture did not load')));
    assert.match(go, /toBox\(\); showRef\('l' \+ i \+ '\.' \+ j\);/, 'after its Save the box is there again, open, with the thing in view');
    /* Back: run the editor's own push / restore / back with stand-ins */
    const src = between(guide, '    function push(v, keep) {', '    function startFlow(v) {') + between(guide, '    function back() {', '    function onClick(e) {');
    let paints = 0; const g = { stack: ['list', 'links'], keep: [], val: {}, err: {}, more: false, flow: '', flowBase: 0, unsaved: false, server: { links: [] }, kit: { links: [{ t: 'a', u: 'https://a.example/' }] }, busy: false, imp: null, into: null, ask: -1, leaving: false, picOpen: false, box: { open: 'l0', open2: '', mode: '' } };
    /* the box's own step back, as page-guide.js boxBack has it: out of Move, then the inner box, then the box */
    const boxBack = () => { const b = g.box; if (!{ links: 1, done: 1 }[g.stack[g.stack.length - 1]] || !b) return false; if (b.mode) { b.mode = ''; return true; } if (b.open2) { b.open2 = ''; return true; } if (b.open) { b.open = ''; return true; } return false; };
    assert.match(guide, /function boxBack\(\) \{\n        if \(!g \|\| !BOX\[top\(\)\] \|\| !g\.box\) return false; const b = g\.box;\n        if \(b\.mode\) \{[^\n]*return true; \}\n        if \(b\.open2\) \{[^\n]*return true; \}\n        if \(b\.open\) \{[^\n]*return true; \}\n        return false;\n    \}/);
    const env = { g, top: () => g.stack[g.stack.length - 1], paint: () => { paints++; }, dropUp: () => { }, clone, boxBack, leaveBox: () => { if (g.box) g.box.mode = ''; }, BOX: { links: 1, done: 1 } }; const f = run(src, env, ['push', 'restore', 'stepBack', 'toBox', 'back']);
    /* a thing's sheet opens from the opened box; Back is the box again, still open, and what was half typed is not kept */
    f.push('thing'); g.val = { t: 'half typed' }; assert.deepEqual(g.stack, ['list', 'links', 'thing']);
    assert.equal(f.back(), false); assert.deepEqual(g.stack, ['list', 'links']); assert.deepEqual(g.val, {}); assert.equal(g.box.open, 'l0', 'the box she was in is still open');
    /* on the box: Back leaves Move first, then closes the open box, then goes to the screen before; on the first screen it closes the editor */
    g.box.mode = 'move'; assert.equal(f.back(), false); assert.equal(g.box.mode, ''); assert.equal(g.box.open, 'l0'); assert.deepEqual(g.stack, ['list', 'links']);
    assert.equal(f.back(), false); assert.equal(g.box.open, ''); assert.deepEqual(g.stack, ['list', 'links']);
    assert.equal(f.back(), false); assert.deepEqual(g.stack, ['list']); assert.equal(g.box, null); assert.equal(f.back(), true, 'on the first screen Back closes the editor');
    /* "Change this link" left by Back: what a thing's Save stored meanwhile is not taken back */
    g.stack = ['list', 'links']; g.box = { open: '', open2: '', mode: '' }; g.flow = 'link'; g.flowBase = g.stack.length; f.push('link'); g.val = { t: 'typed name' }; g.kit.links[0].c = [T()];
    assert.equal(f.back(), false); assert.deepEqual(g.stack, ['list', 'links']); assert.equal(g.flow, ''); assert.deepEqual(g.kit.links[0].c, [T()]);
    /* what waits while another screen is open is there again (the mechanism "Your codes" and the bring-over use) */
    g.stack = ['list', 'links', 'thing']; g.val = { t: 'kept' }; f.push('paste', true); assert.deepEqual(g.val, {}); assert.equal(g.keep.length, 1); f.back(); assert.deepEqual(g.val, { t: 'kept' }); assert.equal(g.keep.length, 0);
    /* the bring-over's two screens from a new thing: Back from the tick list is the paste screen, then the thing's sheet (and its mode is over) */
    g.stack = ['list', 'links', 'thing', 'paste', 'found']; g.keep = []; g.flow = ''; g.into = { sel: 0 }; g.imp = { items: [] };
    f.back(); assert.deepEqual(g.stack, ['list', 'links', 'thing', 'paste']); assert.ok(g.into); f.back(); assert.deepEqual(g.stack, ['list', 'links', 'thing']); assert.equal(g.into, null);
    /* out of whatever is open, back onto the box: one call, nothing kept */
    g.stack = ['list', 'links', 'thing', 'paste', 'found']; g.into = { sel: 0 }; g.val = { t: 'x' }; f.toBox(); assert.deepEqual(g.stack, ['list', 'links']); assert.equal(g.into, null); assert.deepEqual(g.val, {});
    /* any other flow left by Back still forgets what its fields wrote */
    g.stack = ['list', 'bio']; g.flow = 'bio'; g.flowBase = 1; g.kit = { bio: 'typed' }; g.server = { bio: 'saved' }; f.back(); assert.deepEqual(g.kit, { bio: 'saved' });
    /* how many are inside: said where a page's links are named in one line */
    assert.match(guide, /x\.t \+ \(x\.c && x\.c\.length \? ' \(' \+ tr\('inN', \{ n: x\.c\.length \}\) \+ '\)' : ''\)/);
    /* the asking row is not a pop-up; the old list's own buttons went with it */
    assert.match(kcss, /\.pk-cfrow \{ padding: 12px 6px 4px 14px; border-color: rgba\(255,157,157,\.5\); \}/); assert.match(kcss, /\.pk-addbig\[disabled\] \{ opacity: \.45; cursor: default; \}/);
    for (const c of ['.pk-ib', '.pk-bin', '.pk-inrows', '.pk-infull', '.pk-lopen']) assert.ok(!code(kcss).includes(c + ' ') && !code(kcss).includes(c + '['), c + ' went with the list');
    assert.ok(!/confirm\(|alert\(|prompt\(/.test(code(guide)), 'no system question');
});

test('three languages for every new word, in plain words', () => {
    /* 25 Dec 2026, rewritten: inRow, inQ, inS, inNone, inAdd, inSee and inFirst were the words of the list screen, which is gone
       ("It's confusing to set up what will be in what box."); inAddRow, inAddRowS and inAddT are the words of the box */
    const keys = ['inN', 'inFull', 'inPageFull', 'thingAddQ', 'thingQ', 'inName', 'inNameP', 'inLinkP', 'inSubP', 'inAskRm', 'inKeep', 'inBring', 'inFoundQ', 'inFoundS', 'inFoundS1', 'inFoundAdd', 'inFoundNone', 'inFoundFull', 'inFoundTick', 'inFoundNothing', 'inAddRow', 'inAddRowS', 'inAddT'];
    const used = guide + read('page-guide-core.js').slice(read('page-guide-core.js').indexOf('    function editSlots('));
    for (const k of keys) {
        const a = C.TX[k]; assert.ok(Array.isArray(a) && a.length === 3, k); for (const s of a) { assert.ok(typeof s === 'string' && s.trim().length > 0, k); assert.ok(!/[\u2014\u2013]/.test(s), k + ': no dash'); }
        const ph = s => (s.match(/\{[a-z]\}/g) || []).sort().join(); assert.equal(ph(a[1]), ph(a[0]), k + ' de'); assert.equal(ph(a[2]), ph(a[0]), k + ' es');
        assert.ok(new RegExp("tr?\\((?:[^()]*\\? )?'" + k + "'|'" + k + "' : '|: '" + k + "'").test(used), k + ' is used');
    }
    assert.deepEqual(C.TX.inAddRow, ['Add something inside', 'Etwas hineinlegen', 'Añadir algo dentro']);
    assert.deepEqual(C.TX.inAddT, ['Add inside', 'Hineinlegen', 'Añadir dentro']); assert.deepEqual(['en', 'de', 'es'].map(l => C.t('inN', l, { n: 3 })), ['3 inside', '3 drin', '3 dentro']);
    assert.deepEqual(C.TX.inFull, ['A link holds 6 things. Remove one to add another.', 'In einen Link passen 6 Dinge. Entferne eins, um ein neues hinzuzufügen.', 'En un enlace caben 6 cosas. Quita una para añadir otra.']);
    assert.ok(C.TX.inFull.every(s => s.includes(String(K.LIM.inside))) && C.TX.inPageFull.every(s => s.includes(String(K.LIM.insideAll))), 'the numbers in the words are the rule\'s');
    assert.deepEqual(K.TX.inOpenA, ['{s}: opens {n} links', '{s}: öffnet {n} Links', '{s}: abre {n} enlaces']);
    assert.ok(!/\b(meal|meals|Mahlzeit|comida)\b/i.test(keys.map(k => C.TX[k].join(' ')).join(' ')));
});

test('no new network call, no new stored state, no build id touched', () => {
    /* the page's drawing and the rule: pure */
    assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|navigator\.sendBeacon/.test(code(core)));
    /* the editor: the same four functions of the database, the one import call, the one upload */
    assert.deepEqual([...new Set([...code(guide).matchAll(/rpc\('([a-z_]+)'/g)].map(m => m[1]))].sort(), ['page_fill_answer', 'page_fill_me', 'page_kit_me', 'page_kit_set', 'page_me', 'page_set']);   /* 30 Dec 2026: + the note about links the team brought over (tests/page-fill-20261230.test.cjs) */
    assert.equal(count(code(guide), /\bfetch\(/g), 1); assert.equal(count(code(guide), /io\(\)\.upload\(/g), 1); assert.equal(count(code(guide), /localStorage\.(setItem|getItem|removeItem)\(/g), 3, 'only the guide\'s draft, as before');
    /* the page: opening a box asks nobody */
    const box = between(pp, '    function dropBox(st) {', '    const boxed = '); assert.ok(!/fetch\(|rpc\(|\.from\(|localStorage/.test(box));
    assert.ok(!/in:\\d|inBoxHTML|thingsOf/.test(read('sw.js') + read('version.json')));
    /* things are part of the kit: no table, no function, no bucket of their own */
    assert.ok(!/create table|create policy|storage\.buckets/i.test(sqlCode(sql)));
    assert.ok(!fs.existsSync(path.join(root, 'supabase/functions/page-box')));
});

test('the documents say what a link can hold, where it is checked, and what a person sees', () => {
    const dec = read('DECISIONS.md'), i = dec.indexOf('## 25 Dec 2026: a link can open like a box'); assert.ok(i > 0); const sec = dec.slice(i);
    for (const w of ['page_kit_box_20261225.sql', 'page_kit_box_check_20261225.sql', '1 to 6', '24', 'no box inside a box', 'What is inside?', 'Add something', 'three', 'in:<n>', 'Website', 'one step', 'tests/page-box-20261225.test.cjs']) assert.ok(sec.includes(w), 'DECISIONS: ' + w);
    assert.ok(read('DATA_CONTRACTS.md').includes('page_kit_box_20261225.sql') && /\bc\b[^\n]*1 to 6/.test(read('DATA_CONTRACTS.md')));
    assert.ok(read('SCREEN_MAP.md').includes('What is inside?')); assert.ok(read('TESTING.md').includes('tests/page-box-20261225.test.cjs'));
    assert.ok(/a link can open like a box/i.test(read('TICKETS.md')));
    for (const f of ['DECISIONS.md', 'DATA_CONTRACTS.md', 'SCREEN_MAP.md', 'TESTING.md', 'TICKETS.md', 'page-kit-core.js', 'page-guide-core.js', 'page-guide.js', 'profile-page.js', 'profile-page.css', 'page-kit.css',
        'supabase/tx/page_kit_box_20261225.sql', 'supabase/tx/page_kit_box_check_20261225.sql', 'tests/page-box-20261225.test.cjs']) {
        const s = read(f); assert.ok(s.length > 0 && !/\n\n$/.test(s), f + ' does not end with a blank line');
    }
    /* fixture people and hosts only */
    const mine = read('tests/page-box-20261225.test.cjs') + sql + check;
    for (const h of [...mine.matchAll(/https:\/\/([a-z0-9.-]+)\//g)].map(m => m[1])) assert.ok(/\.example$|^vnfwmifmsfecascwaody\.supabase\.co$|^(www\.)?(instagram|tiktok|youtube|amazon)\.(com|de)$|^open\.spotify\.com$|^ugc\.production\.linktr\.ee$|^vnfwmifmsfecascwaodyXsupabase\.co$/.test(h), h);
});
