'use strict';
/* 25 Dec 2026, every tile can have a picture: the APP side (page-kit-core.js, page-guide-core.js, page-guide.js, page-kit.js,
   profile-page.js, profile-page.css, page-kit.css; DECISIONS.md "every tile can have a picture").
   The server side has its own file (tests/page-pics-20261225.test.cjs). These tests pin:
   - the kit rule in the app is the server's rule for `p` (a link's own picture) and `g` (the small label), compared as text;
   - a tile draws p, else the recipe photo m, else its symbol, and never an address that is not in our own storage;
   - the big tile's label, the network tile's picture (the first channel that has one), every channel's own picture in the box;
   - the page keeps its sizes: the same rows with and without pictures;
   - the link sheet's ONE row "Picture": the upload path, the resize limits, nothing kept before our storage answered;
   - the bring-over: one call with only the ticked links' pictures, answers mapped back by `from`, never stopped by a failure,
     one console line with counts only;
   - three languages for every new word, and no new network call anywhere else.
   Fixture people only (Lena); hosts end in .example or are the other service's own picture host. No network: stand-ins only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), nodeCrypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js'), C = require('../page-guide-core.js'), I = require('../page-import-core.js');
const core = read('page-kit-core.js'), gcore = read('page-guide-core.js'), guide = read('page-guide.js'), kit = read('page-kit.js'), pp = read('profile-page.js'),
    css = read('profile-page.css'), kcss = read('page-kit.css'), sql = read('supabase/tx/page_kit_pics_20261225.sql'), check = read('supabase/tx/page_kit_pics_check_20261225.sql');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const count = (s, re) => (s.match(re) || []).length;
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a.slice(0, 50) + ' ... ' + b.slice(0, 50)); return s.slice(i, j); };
const U = '00000000-0000-4000-8000-00000000c0c0', U2 = '00000000-0000-4000-8000-00000000aaaa';
const BASE = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/', UGC = 'https://ugc.production.linktr.ee/';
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
/* a piece of a browser module run with stand-ins for everything it reaches (its own lines, not a copy) */
const run = (src, env, names) => new Function('env', 'with (env) { ' + src + '\nreturn { ' + names.join(', ') + ' }; }')(env);
const tick = ms => new Promise(r => setTimeout(r, ms || 0));

test('the picture rule is the server\'s rule: the same pattern and the same label limit, compared as text', () => {
    /* the pattern the database checks p against, as it is written in the SQL file */
    const m = /'(\^https:\/\/vnfwmifmsfecascwaody[^']*\/link-[^']*\$)'/.exec(sql); assert.ok(m, 'the SQL file carries the pattern');
    assert.equal(K.PIC_RE.source.replace(/\\\//g, '/'), m[1], 'page-kit-core.js PIC_RE is that pattern');
    assert.equal(K.PIC_RE.flags, '', 'no flag changes what it matches');
    /* the label: the same helper call with the same number */
    const lim = /page_kit_txt\(e->'g', (\d+), key \|\| '\.g'\)/.exec(sql); assert.ok(lim); assert.equal(K.LIM.tag, +lim[1]); assert.equal(K.LIM.tag, 16);
    /* the same order and the same answers: m is checked first, p wins, the reason is `photo`, the folder is the caller's own */
    assert.ok(sql.includes("perform public.page_kit_fail(key || '.p', 'photo')") && sql.includes("mm[1] <> p_uid::text") && sql.includes("g := (g - 'm') || jsonb_build_object('p'"));
    const cl = between(core, '    function clean(raw, o) {', '    function empty(kit) {');
    assert.ok(cl.indexOf("bad(at + '.m', 'photo')") < cl.indexOf("bad(at + '.p', 'photo')"), 'm is looked at before p');
    assert.match(cl, /const mm = typeof x\.p === 'string' \? PIC_RE\.exec\(x\.p\) : null; if \(mm && \(!o\.uid \|\| mm\[1\] === o\.uid\)\) \{ delete l\.m; l\.p = x\.p; \} else bad\(at \+ '\.p', 'photo'\)/);
    assert.match(cl, /const tag = text\(x\.g, LIM\.tag, at \+ '\.g'\); if \(tag\) l\.g = tag;/);
    /* the meal photo rule differs from it in one word only */
    assert.equal(K.PIC_RE.source.replace('link-', 'meal-'), K.MEAL_RE.source);
});

test('clean() keeps and refuses exactly the cases of the server\'s check file', () => {
    const me = /me text := '([^']+)'/.exec(check)[1], other = /other text := '([^']+)'/.exec(check)[1], base = /base text := '([^']+)'/.exec(check)[1];
    assert.equal(base, BASE);
    const val = e => e.split('||').map(s => s.trim()).map(s => (s === 'base' ? base : s === 'me' ? me : s === 'other' ? other : s.replace(/^'|'$/g, ''))).join('');
    /* kept */
    const own = base + me + '/link-0123456789abcdef0123.jpg'; assert.ok(check.includes("'p', base || me || '/link-0123456789abcdef0123.jpg', 'g', 'Sixteen letters!'"));
    let r = K.clean({ links: [{ t: 'Shop', u: 'https://lena-kocht.example/shop', p: own, g: 'Sixteen letters!' }] }, { uid: me });
    assert.equal(r.ok, true); assert.equal(r.kit.links[0].p, own); assert.equal(r.kit.links[0].g, 'Sixteen letters!');
    /* a meal photo and a link picture: the link picture is kept; a meal photo alone stays */
    assert.ok(check.includes('picture_wins_over_meal_photo') && check.includes('meal_photo_alone_kept'));
    r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', m: base + me + '/meal-abcd1234.jpg', p: base + me + '/link-0123456789abcdef0123.webp' }, { t: 'B', u: 'https://lena-kocht.example/b', m: base + me + '/meal-abcd1234.jpg' }] }, { uid: me });
    assert.equal(r.ok, true); assert.deepEqual(Object.keys(r.kit.links[0]).sort(), ['p', 't', 'u']); assert.deepEqual(Object.keys(r.kit.links[1]).sort(), ['m', 't', 'u']);
    /* refused, each with the field and the reason the server gives */
    const rows = [...check.matchAll(/\('(\w+)', '(p|g)', (.+?), 'page_kit\|links\.0\.(p|g)\|(\w+)'\)/g)];
    assert.deepEqual(rows.map(x => x[1]), ['foreign_folder_refused', 'foreign_host_refused', 'other_file_kind_refused', 'meal_name_as_picture_refused', 'query_string_refused', 'label_of_17_refused']);
    for (const [, name, key, expr, at, why] of rows) {
        const link = { t: 'Shop', u: 'https://lena-kocht.example/shop' }; link[key] = val(expr);
        const bad = K.clean({ links: [link] }, { uid: me });
        assert.equal(bad.ok, false, name); assert.deepEqual(bad.errors.map(e => e.at + '|' + e.why), ['links.0.' + at + '|' + why], name);
        assert.equal(key === 'p' ? bad.kit.links[0].p : undefined, undefined, name + ': a refused picture is not kept for drawing either');
    }
    assert.equal(K.len(val("'Seventeen letters'")), 17);
});

test('the kit rule beyond the check file: p wins but a bad m is still refused, text only, and nothing else new is stored', () => {
    /* a bad meal photo beside a good picture: still an error (the server looks at m first) */
    let r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', m: 'https://cdn.other.example/x.jpg', p: P(1) }] }, { uid: U });
    assert.deepEqual(r.errors.map(e => e.at + '|' + e.why), ['links.0.m|photo']); assert.equal(r.kit.links[0].p, P(1)); assert.equal(r.kit.links[0].m, undefined);
    /* not a string, an empty value, a list: no picture, and only a real value is an error */
    for (const p of [null, '', undefined]) { r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', p }] }, { uid: U }); assert.equal(r.ok, true); assert.equal('p' in r.kit.links[0], false); }
    for (const p of [7, true, [P(1)], { u: P(1) }, P(1) + ' ', ' ' + P(1), P(1).replace('https:', 'http:'), P(1).replace('/public/media/', '/public/avatars/'), P(1).replace('.jpg', '.gif'), P(1).replace('link-', 'link-../'), BASE + U + '/x/link-abcd0001.jpg', P(1) + '#x', P(1).replace('vnfwmifmsfecascwaody', 'vnfwmifmsfecascwaodz'), P(1).replace('.supabase.co', '.supabase.co.evil.example')]) {
        r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', p }] }, { uid: U }); assert.equal(r.ok, false, String(p)); assert.equal(r.kit.links[0].p, undefined, String(p));
    }
    /* another member's folder: refused when I save; when a page is only READ (no uid) any member's own folder of OUR storage draws */
    assert.equal(K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', p: P(1, U2) }] }, { uid: U }).ok, false);
    assert.equal(K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', p: P(1, U2) }] }).kit.links[0].p, P(1, U2));
    /* the label: text, trimmed, 16 at most; too long is cut for drawing and reported for saving */
    r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', g: '  My   brand ' }] }, { uid: U }); assert.equal(r.kit.links[0].g, K.txt('  My   brand '));
    r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', g: 'Seventeen letters' }] }, { uid: U }); assert.deepEqual(r.errors.map(e => e.at + '|' + e.why), ['links.0.g|long']); assert.equal(K.len(r.kit.links[0].g), 16);
    for (const g of [null, '', '   ', 5, ['x']]) assert.equal('g' in K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', g }] }, { uid: U }).kit.links[0], false, String(g));
    /* a full link keeps exactly these keys; the import's own address and anything else is dropped */
    r = K.clean({ links: [{ t: 'A', u: 'https://lena-kocht.example/a', s: 'b', g: 'c', k: 'shop', ad: true, p: P(2), pic: UGC + 'x.jpg', img: UGC + 'y.jpg', thumbnail: 'z' }] }, { uid: U });
    assert.equal(r.ok, true); assert.deepEqual(Object.keys(r.kit.links[0]).sort(), ['ad', 'g', 'k', 'p', 's', 't', 'u']);
    assert.deepEqual(Object.keys(K.LIM).filter(k => /^(tag|label|g|p|pic\w*)$/i.test(k)), ['tag']);
});

test('old pages stay correct: a kit without p and g is unchanged, and a link with a picture stays a link', () => {
    /* promote(): a bare network account becomes that network's symbol, but never when it carries a picture */
    const bare = K.promote({ links: [{ t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }] });
    assert.deepEqual(bare.social, { instagram: 'https://www.instagram.com/lena.kocht' }); assert.equal((bare.links || []).length, 0);
    for (const extra of [{ p: P(8) }, { m: M(1) }]) {
        const k = K.promote({ links: [Object.assign({ t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }, extra)] });
        assert.equal(k.links.length, 1, JSON.stringify(extra)); assert.equal(k.social && k.social.instagram, undefined); assert.deepEqual(k.links[0], Object.assign({ t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }, extra));
    }
    /* changed 25 Dec 2026 ("a link can open like a box"): a link with things inside (c) stays a link too */
    /* 25 Dec 2026, later ("channels change places"): the same conditions, written in two steps (cn = a channel of that network, net = one that may become its symbol) */
    assert.match(core, /const cn = x && !x\.ad && !x\.k && !x\.c \? profileOf\(x\.u\) : '', net = cn && !x\.s && !x\.m && !x\.p \? cn : '';/);
    /* the guide's tidy() and finish() (before every save) keep it too, and the save passes the kit rule */
    const k = eleven(P), f = C.finish(k), r = K.clean(f, { uid: U });
    assert.equal(r.ok, true, JSON.stringify(r.errors)); assert.equal(r.kit.links.length, 12); assert.deepEqual(r.kit.links.map(x => x.p), k.links.map(x => x.p)); assert.equal(r.kit.social, undefined);
    assert.deepEqual(C.moveLink(k, 3, 0).links[0], k.links[3], 'moving a link keeps its picture');
    /* without p and g: no picture markup, no pill, the same slots as the same kit ever had */
    const old = eleven(), html = page(old, 8).html.replace(/<div class="pb-c pb-rec[\s\S]*?<\/div><\/div>/, '');
    old.links[0] = { t: 'Lena\'s Kitchen', s: 'Cookbook · Shop · Courses', u: 'https://lena-kocht.example/' };
    const h2 = page(old, 0).html;
    assert.ok(!/has-pic|pb-lp|pb-tag|pb-hp|<img/.test(h2), 'no picture, no label: today\'s tiles'); assert.ok(html.includes('pb-tag'));
    assert.deepEqual(K.slots(old, O).soc.map(g => g.pic), ['', '', '']); assert.equal(K.slots(old, O).high.pic, '');
    assert.match(noSvg(h2), /<a class="pb-t pb-high pb-k-link" href="https:\/\/lena-kocht\.example\/" target="_blank" rel="noopener nofollow" aria-label="[^"]*"><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx"><b>Lena&#39;s Kitchen<\/b><small><span>Cookbook · Shop · Courses<\/span><\/small><\/span><\/a>/);
});

test('a tile draws the link\'s own picture, else the recipe photo, else the symbol', () => {
    assert.equal(K.picOf({ p: P(1), m: M(1) }), P(1)); assert.equal(K.picOf({ m: M(1) }), M(1)); assert.equal(K.picOf({}), ''); assert.equal(K.picOf(null), '');
    const k = eleven(P); k.links[1] = { t: 'Agency', s: 'For brands', u: 'https://agentur.example/lena', m: M(3) }; delete k.links[2].p;
    const S = K.slots(k, O); assert.equal(S.high.pic, P(1)); assert.deepEqual(S.mid.map(x => x.pic), [M(3), '', P(4)]); assert.deepEqual(S.small.map(x => x.pic), [P(5), P(6), P(7)]);
    const h = noSvg(page(k, 0).html);
    /* the big tile: words on the left, ONE rounded picture on the right, the symbol still in the markup beside it */
    /* changed 25 Dec 2026 (Emmanuel: "it should be her store slash main page with her branding colors"): the big tile with its own picture is marked pb-brand and asks for that picture so that its colour can be read (crossorigin, class pb-bp) */
    assert.match(h, /<a class="pb-t pb-high pb-k-link has-pic pb-brand" href="https:\/\/lena-kocht\.example\/" target="_blank" rel="noopener nofollow" aria-label="Lena&#39;s Kitchen\. My brand\. Cookbook · Shop · Courses \(opens in a new tab\)"><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx"><em class="pb-tag">My brand<\/em><b>Lena&#39;s Kitchen<\/b><small><span>Cookbook · Shop · Courses<\/span><\/small><\/span><i class="pb-hp" aria-hidden="true"><img class="pb-pic pb-lp pb-bp" crossorigin="anonymous" alt="" loading="lazy" decoding="async" src="[^"]+\/link-abcd0001\.jpg"><\/i><\/a>/);
    /* a medium tile: the picture in the 40 px square (recipe photo here), the symbol under it; one without a picture is today's tile */
    assert.ok(h.includes('<i class="pb-th has-pic" aria-hidden="true">SVG<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + M(3) + '"></i><span class="pb-tx"><b>Agency</b>'));
    assert.ok(h.includes('<i class="pb-th" aria-hidden="true">SVG</i><span class="pb-tx"><b>Walking Club</b>'));
    /* a small tile: the 28 px square */
    assert.ok(h.includes('<i class="pb-th pb-ths has-pic" aria-hidden="true">SVG<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + P(5) + '"></i><span class="pb-tx"><b class="pb-1w">Podcast</b>'));
    /* every picture: lazy, decoded off the main thread, empty alt (the tile's label says the words), no inline handler */
    /* changed 25 Dec 2026 (Emmanuel: "YouTube, Instagram, TikTok. Those profile pictures are just repetitive. Would be better if we have
       our own internal design."): the three network tiles draw no photo any more, so the page has three pictures fewer (it was ">= 12") */
    const tags = [...page(k, 8).html.matchAll(/<img [^>]*>/g)].map(m => m[0]); assert.ok(tags.length >= 9); assert.ok(!tags.some(t => /link-abcd00(08|09|10|11|12)\.jpg/.test(t)), 'no network account\'s picture on the page');
    for (const t of tags) { assert.ok(t.includes(' alt="" loading="lazy" decoding="async" src="https://'), t); assert.ok(!/ on\w+=|srcset|style=/.test(t), t); }
    /* a recipe photo on the big tile (an old page) is the same rounded picture, and a video link's play mark sits on it */
    const v = page({ links: [{ t: 'Salmon bowl in 10 minutes', u: 'https://www.youtube.com/watch?v=abc123DEF45', m: M(2) }] }, 0).html;
    assert.match(noSvg(v), /<i class="pb-hp" aria-hidden="true"><img class="pb-pic pb-lp pb-bp" [^>]*src="[^"]*meal-abcd0002\.jpg"><i class="pb-play" aria-hidden="true">SVG<\/i><\/i>/); assert.equal(count(v, /pb-play/g), 1);
    /* profile-page.js draws through the core only: the same four calls, no picture markup of its own */
    assert.equal(count(code(pp), /k\.bentoHTML\(/g), 4); assert.ok(!/pb-hp|pb-tag|class="pb-pic/.test(pp));
});

test('never a foreign address: hostile picture values stay out of the markup, through the rule and past it', () => {
    const hostile = [UGC + 'a1/brand.jpeg', 'https://cdn.other.example/pic.jpg', 'https://lena-kocht.example/storage/v1/object/public/media/' + U + '/link-abcd0001.jpg', 'data:image/png;base64,AAAA', 'javascript:alert(1)',
        '//evil.example/x.jpg', P(1) + '?x=1', P(1) + '" onerror="alert(1)', '"><script>alert(1)</script>', P(1).replace('.jpg', '.svg'), BASE + U + '/avatar.jpg', 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/sign/media/' + U + '/link-abcd0001.jpg'];
    for (const bad of hostile) {
        /* through the page's own path (it cleans what it draws) */
        const k = { links: [{ t: 'Shop', u: 'https://lena-kocht.example/', p: bad }, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht', p: bad }, { t: 'Insta two', u: 'https://www.instagram.com/lenas.kitchen', p: bad }, { t: 'B', u: 'https://b.example/', m: bad }, { t: 'C', u: 'https://c.example/', p: bad }] };
        const d = page(k, 0), all = d.html + K.boxHTML(d.B, 'net:instagram', O);
        assert.ok(!all.includes('<img'), bad); assert.ok(!all.includes('has-pic'), bad); assert.ok(!all.includes('onerror') && !all.includes('<script'), bad);
        /* past the rule: a slot object handed straight to the drawing (as if a caller forgot to clean) */
        const x = { kind: 'link', t: 'Shop', s: 'x', u: 'https://lena-kocht.example/', icon: 'link', pic: bad, g: '', ad: false, play: false };
        for (const size of ['high', 'mid', 'small', 'boxt']) { const t = K.tileHTML(x, size, 'en'); assert.ok(!t.includes('<img') && !t.includes('has-pic'), size + ' ' + bad); }
        const g = { net: 'instagram', name: 'Instagram', icon: 'instagram', n: 1, pic: bad, list: [{ u: 'https://www.instagram.com/lena.kocht', h: '@lena.kocht', t: '', s: '', pic: bad }] };
        assert.ok(!K.socHTML(g, 'en', 'Lena').includes('<img'), bad);
    }
    assert.equal(K.ownPic(P(1)), true); assert.equal(K.ownPic(M(1)), true); for (const bad of hostile) assert.equal(K.ownPic(bad), false, bad);
    /* the import's own address never becomes markup: the tick list draws a symbol, and the guide's thumbs ask the same question */
    assert.match(guide, /const thumb = \(icon, pic\) => \{ const ok = !!pic && K\.ownPic\(pic\);/);
    assert.ok(!/it\.pic[^;]*<img|esc\(it\.pic\)/.test(guide), 'the other page\'s picture address is never written into the page');
    assert.match(between(guide, '        found: () => {', '        add: () => {'), /thumb\(it\.icon\) \+/);
    /* every picture a link can draw comes from picHTML, which asks ownPic() */
    assert.match(core, /const picHTML = \(src, cls\) => \(ownPic\(src\) \? '<img class="' \+ cls \+ ' pb-lp" alt="" loading="lazy" decoding="async" src="' \+ esc\(src\) \+ '">' : ''\);/);
    const draw = code(between(core, '    const picHTML = ', '    function gridHTML('));
    assert.ok(!/imgHTML\((x|g|c)\.(pic|m|p)\b/.test(draw), 'no link picture is drawn any other way');
});

test('the big tile\'s small label: a pill in the page\'s own colour, only on the big tile, escaped, and said aloud', () => {
    const k = eleven(P); k.links[1].g = 'Not shown'; k.links[4].g = 'Nor this';
    assert.equal(K.clean(k, { uid: U }).ok, true, 'a label on another link is stored, it is just not drawn');
    const h = page(k, 0).html; assert.equal(count(h, /class="pb-tag"/g), 1); assert.ok(h.includes('<em class="pb-tag">My brand</em><b>Lena&#39;s Kitchen</b>')); assert.ok(!h.includes('Not shown') && !h.includes('Nor this'));
    /* no label, no pill */
    const n = eleven(P); delete n.links[0].g; assert.ok(!page(n, 0).html.includes('pb-tag'));
    /* escaped */
    const x = eleven(P); x.links[0].g = '<b>"x"</b>'; const hx = page(x, 0).html; assert.ok(hx.includes('<em class="pb-tag">&lt;b&gt;&quot;x&quot;&lt;/b&gt;</em>')); assert.ok(!hx.includes('<b>"x"</b>'));
    /* the spoken label: name, label, line; a label that only repeats the name or the line is not said twice */
    assert.ok(h.includes('aria-label="Lena&#39;s Kitchen. My brand. Cookbook · Shop · Courses (opens in a new tab)"'));
    const same = eleven(P); same.links[0].g = 'lena\'s kitchen'; assert.ok(page(same, 0).html.includes('aria-label="Lena&#39;s Kitchen. Cookbook · Shop · Courses (opens in a new tab)"'));
    /* the look: the page's teal with dark ink, 12 px (the page's floor), capitals, one line */
    const rule = /\.pb-tag \{([^}]*)\}/.exec(css)[1];
    assert.match(rule, /background: var\(--pb-teal\); color: #04222a;/); assert.match(rule, /font-size: 12px; font-weight: 800;/); assert.match(rule, /text-transform: uppercase;/); assert.match(rule, /white-space: nowrap;/); assert.match(rule, /text-overflow: ellipsis;/);
    assert.ok(!/#f6c933|yellow/i.test(css), 'not the preview\'s yellow');
});

test('a network tile wears the first channel that has a picture; in the opened box every channel wears its own', () => {
    /* two Instagram channels, only the second has a picture; TikTok has two pictures; YouTube none */
    const k = eleven(n => (n === 9 || n === 10 || n === 11 ? P(n) : ''));
    /* (a bare account without a picture is that network's symbol, and symbols come first, as before the pictures) */
    const S = K.slots(k, O); assert.deepEqual(S.soc.map(g => g.net + ':' + g.n), ['instagram:2', 'youtube:1', 'tiktok:2']);
    assert.deepEqual(S.soc.map(g => g.pic), [P(9), '', P(10)]); assert.deepEqual(S.soc[0].list.map(c => c.pic), ['', P(9)]);
    /* with a picture on every account they are all links and keep the order the person gave them */
    assert.deepEqual(K.slots(eleven(P), O).soc.map(g => g.net + ':' + g.n + ':' + g.pic.slice(-8)), ['instagram:2:0008.jpg', 'tiktok:2:0010.jpg', 'youtube:1:0012.jpg']);
    const d = page(k, 0), h = noSvg(d.html);
    /* changed 25 Dec 2026 (Emmanuel: "YouTube, Instagram, TikTok. Those profile pictures are just repetitive. Would be better if we have
       our own internal design."): this asserted that the page's network tile is filled by the first channel's picture with the symbol in
       a small chip. Now the tile is our own design: the symbol on its lit badge, the name, the handle or "2 channels", and NO photo,
       with or without a picture in the data (the data still carries it: S.soc[].pic above). */
    assert.match(h, /<button type="button" class="pb-t pb-soc pb-k-instagram pb-stack" data-pb="open" data-k="net:instagram"[^>]*><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx"><b>Instagram<\/b><small><span>2 channels<\/span><\/small><\/span><\/button>/);
    assert.match(h, /<a class="pb-t pb-soc pb-k-youtube" href="https:\/\/www\.youtube\.com\/@lenakocht"[^>]*><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx">/);
    for (const m of h.matchAll(/<(a|button)( type="button")? class="pb-t pb-soc[^"]*"[\s\S]*?<\/\1>/g)) assert.ok(!/<img|has-pic|pb-ci|pb-bg/.test(m[0]), m[0].slice(0, 120));
    assert.deepEqual(imgs(d.html), [], 'this page has pictures on network accounts only: none is drawn on the page');
    /* the opened box: each channel its own picture, or its tinted tile */
    const box = noSvg(K.boxHTML(d.B, 'net:instagram', O));
    assert.match(box, /<a class="pb-t pb-soc pb-chan pb-k-instagram" href="https:\/\/www\.instagram\.com\/lena\.kocht"[^>]*><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx"><b>lena\.kocht<\/b>/);
    assert.match(box, /<a class="pb-t pb-soc pb-chan pb-k-instagram has-pic" href="https:\/\/www\.instagram\.com\/lenas\.kitchen"[^>]*><img class="pb-bg pb-lp" [^>]*src="[^"]*link-abcd0009\.jpg"><i class="pb-big" aria-hidden="true">SVG<\/i><span class="pb-tx"><b>lenas\.kitchen<\/b>/);
    const tt = K.boxHTML(d.B, 'net:tiktok', O); assert.deepEqual(imgs(tt), [P(10), P(11)]);
    /* the same account as a symbol and as a button with a picture is one channel, and it keeps the button's picture */
    const one = K.slots({ social: { instagram: 'https://www.instagram.com/lena.kocht' }, links: [{ t: 'Shop', u: 'https://lena-kocht.example/' }, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht', p: P(8) }] }, O);
    assert.equal(one.soc.length, 1); assert.equal(one.soc[0].n, 1); assert.equal(one.soc[0].pic, P(8));
    /* a fourth network is an ordinary tile. Changed 25 Dec 2026 (same words of Emmanuel's): it asserted that this tile keeps its
       picture; a network's tile shows the network's symbol wherever it stands, so the tile carries no picture (the kit still does) */
    const four = K.slots({ links: [{ t: 'Shop', u: 'https://lena-kocht.example/' }].concat(['https://www.instagram.com/lena.kocht', 'https://www.tiktok.com/@lena.kocht', 'https://www.youtube.com/@lenakocht', 'https://www.pinterest.com/lenakocht'].map((u, i) => ({ t: 'N' + i, u, p: P(20 + i) }))) }, O);
    assert.equal(four.soc.length, 3); assert.ok([].concat(four.mid, four.small).some(x => x.icon === 'pinterest' && x.pic === ''));
    /* "+N more": the rest of the links keep their pictures in the box */
    const many = eleven(P); many.links = many.links.slice(0, 7).concat(['Cookbook', 'Knife shop', 'Meal plan', 'Workshop', 'Press kit'].map((t, i) => ({ t, u: 'https://more' + i + '.example/', p: P(30 + i) })), many.links.slice(7));
    const dm = page(many, 8), more = K.boxHTML(dm.B, 'more', O); assert.ok(imgs(more).length >= 4); for (const s of imgs(more)) assert.ok(K.PIC_RE.test(s), s);
});

test('the page keeps its sizes: the same rows with and without pictures, at every size walked', () => {
    for (const box of [{ w: 390, h: 844 }, { w: 393, h: 852 }, { w: 320, h: 568 }, { w: 820, h: 1180 }, { w: 390, h: 844, top: 47, bottom: 34 }]) for (const n of [0, 3, 8]) for (const l of ['en', 'de', 'es']) {
        const a = K.bento(eleven(), n, box, { l, name: 'Lena', foot: true, count: n }), b = K.bento(eleven(P), n, box, { l, name: 'Lena', foot: true, count: n });
        assert.deepEqual(b.rows.map(r => r.k + ':' + r.h), a.rows.map(r => r.k + ':' + r.h), JSON.stringify(box) + ' ' + n + ' ' + l); assert.equal(b.template, a.template); assert.equal(b.fits, a.fits);
    }
    /* the big tile's height reaches its picture as one custom property on the tray: nothing is measured in the browser */
    const d = page(eleven(P), 8), hr = d.B.rows.find(r => r.k === 'high'); assert.ok(hr && hr.h >= 64);
    assert.ok(d.html.includes('<div class="pb-tray" style="grid-template-rows:' + d.B.template + ';--pb-high:' + hr.h + 'px">'));
    /* every picture box has its size from the stylesheet before the picture arrives */
    const hp = /\.pb-hp \{([^}]*)\}/.exec(css)[1];
    assert.match(hp, /flex: none;/); assert.match(hp, /width: clamp\(52px, calc\(var\(--pb-high, 112px\) \* \.68\), 104px\); aspect-ratio: 1 \/ 1;/); assert.match(hp, /border-radius: 16px;/); assert.match(hp, /overflow: hidden;/);
    assert.match(css, /\.pb-th \{ flex: 0 1 40px; [^}]*aspect-ratio: 1 \/ 1; overflow: hidden; border-radius: 11px;/); assert.match(css, /\.pb-ths \{ flex: none; width: 28px; height: 28px;/);
    assert.match(css, /\.pb-pic \{ width: 100%; height: 100%; object-fit: cover; display: block; \}/); assert.match(css, /\.pb-bg \{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; \}/);
    assert.match(css, /\.pb-th\.has-pic > \.pb-pic \{ position: absolute; inset: 0; \}/);
    /* nothing under 12 px came with the pictures */
    for (const m of css.matchAll(/\.pb-[^{}]*\{[^}]*font-size:\s*([\d.]+)px/g)) assert.ok(+m[1] >= 12, m[0].slice(0, 60));
});

test('a picture that does not load falls back to the symbol: no broken-image mark, no empty square', () => {
    /* the symbol is always in the markup beside the picture and only hidden while the picture is there */
    assert.match(css, /\.pb-th\.has-pic > svg, \.pb-high\.has-pic > \.pb-big, \.pb-soc\.has-pic > \.pb-big \{ display: none; \}/);
    assert.match(css, /\.pb-hp \{[^}]*display: none;[^}]*\}\s*\n\.pb-high\.has-pic > \.pb-hp \{ display: block; \}/);
    /* changed 25 Dec 2026 (Emmanuel: "Would be better if we have our own internal design."): the small symbol chip (.pb-ci) of a network
       tile with a photo is gone with the photo; the page's network tile always shows its symbol */
    assert.ok(!/\.pb-ci\b/.test(css) && !/pb-ci/.test(read('page-kit-core.js')));
    /* one listener for the whole document, on the way down (error and load do not bubble); it takes the picture out and the tile is the symbol tile again */
    const f = between(pp, '    function picFail(im) {', "    D.addEventListener('click', e => {\n        const b = e.target && e.target.closest && e.target.closest('[data-pp]')");
    assert.match(f, /im\.remove\(\); if \(th\) th\.classList\.remove\('has-pic'\); if \(tile\) tile\.classList\.remove\('has-pic'\);/);
    assert.match(f, /im\.classList\.contains\('pb-lp'\)/); assert.match(f, /D\.addEventListener\('error', e => \{ const im = linkPic\(e\); if \(im\) picFail\(im\); \}, true\);/);
    assert.ok(!/fetch\(|\.src\s*=|setTimeout|new Image/.test(f), 'nothing is asked again');
    /* run it against a stand-in tile */
    const cls = init => { const s = new Set(init); return { contains: c => s.has(c), remove: c => s.delete(c), add: c => s.add(c), has: c => s.has(c) }; };
    const th = { classList: cls(['pb-th', 'has-pic']) }, tile = { classList: cls(['pb-t', 'pb-mid', 'has-pic']) }; let gone = 0;
    /* changed 25 Dec 2026 ("a link can open like a box"): the picture's own square may also be one of the big tile's three (.pb-hq) or the
       opened box's title (.pb-bhi), which fall back alone; a thumbnail (.pb-th) still takes its tile with it, as asserted below */
    const im = { tagName: 'IMG', classList: cls(['pb-pic', 'pb-lp']), closest: s => (s === '.pb-th, .pb-hq, .pb-bhi' ? th : s === '.pb-t' ? tile : null), remove: () => { gone++; } };
    const got = {}, env = { D: { addEventListener: (n, fn, cap) => { if (n !== 'click') got[n] = { fn, cap }; } } };
    run(f, env, ['picFail']);
    assert.equal(got.error.cap, true); assert.equal(got.load.cap, true);
    got.load.fn({ target: im }); assert.equal(im.classList.has('is-in'), true);
    got.error.fn({ target: { tagName: 'IMG', classList: cls(['pb-bg']) } }); assert.equal(gone, 0, 'a recipe photo is not its business');
    got.error.fn({ target: im }); assert.equal(gone, 1); assert.equal(th.classList.has('has-pic'), false); assert.equal(tile.classList.has('has-pic'), false);
    /* the editor's rows and preview do the same */
    assert.match(guide, /function onPicError\(e\) \{ const im = e\.target; if \(!im \|\| im\.tagName !== 'IMG' \|\| !im\.classList \|\| !im\.classList\.contains\('pk-lp'\)\) return; const th = im\.parentNode; im\.remove\(\); if \(th && th\.classList\) th\.classList\.remove\('has-pic'\); \}/);
    assert.ok(guide.includes("ov.addEventListener('error', onPicError, true);")); assert.match(kcss, /\.pk-th\.has-pic > svg, \.pk-pv\.has-pic > svg \{ visibility: hidden; \}/);
    assert.ok(!/onerror=/.test(core + guide + pp), 'no inline handler anywhere');
});

test('a chosen photo: made small and written new on the phone, to media/<my id>/link-<random>.jpg', () => {
    /* the limits */
    assert.equal(C.PIC.side, 800); assert.equal(C.PIC.q, 0.85); assert.equal(C.PIC.max, 400000); assert.equal(C.PIC.ms, 25000); assert.equal(C.PIC.n, 24);
    assert.deepEqual(C.PIC.steps[0], [C.PIC.side, C.PIC.q]); assert.ok(C.PIC.steps.length >= 3);
    for (let i = 1; i < C.PIC.steps.length; i++) { const a = C.PIC.steps[i - 1], b = C.PIC.steps[i]; assert.ok(b[0] <= a[0] && b[0] * b[1] < a[0] * a[1], 'each step is smaller'); assert.ok(b[0] <= 800 && b[1] <= 0.85 && b[1] >= 0.6); }
    /* the size it is drawn at: longest side 800 at most, the shape kept, never made bigger */
    assert.deepEqual(C.picFit(4000, 3000, 800), { w: 800, h: 600 }); assert.deepEqual(C.picFit(3000, 4000, 800), { w: 600, h: 800 }); assert.deepEqual(C.picFit(640, 480, 800), { w: 640, h: 480 });
    assert.deepEqual(C.picFit(800, 800, 800), { w: 800, h: 800 }); assert.deepEqual(C.picFit(10000, 10, 800), { w: 800, h: 1 }); assert.deepEqual(C.picFit(0, 0, 800), { w: 1, h: 1 }); assert.deepEqual(C.picFit(1201, 801), { w: 800, h: 534 });
    /* what is opened at all */
    assert.equal(C.picKind({ type: 'image/jpeg', size: 3e6 }), 'ok'); assert.equal(C.picKind({ type: 'image/heic', size: 3e6 }), 'ok'); assert.equal(C.picKind({ type: 'image/jpeg', size: C.PIC.src + 1 }), 'big');
    for (const f of [null, {}, { type: 'text/plain', size: 10 }, { type: 'application/pdf', size: 10 }, { type: '', size: 10 }, { type: 'image/jpeg', size: 0 }, { type: 'video/mp4', size: 10 }, { type: 'image/', size: 10 }]) assert.equal(C.picKind(f), 'type', JSON.stringify(f));
    /* the name: 20 hex characters from random bytes, nothing a person typed; the path is my folder and nothing else */
    const id = C.picId(nodeCrypto.randomBytes(10)); assert.match(id, /^[a-f0-9]{20}$/); assert.equal(C.picId(new Uint8Array([0, 1, 255, 16, 171, 9, 8, 7, 6, 5])), '0001ff10ab0908070605');
    const p = C.picPath(U, id); assert.equal(p, U + '/link-' + id + '.jpg'); assert.ok(K.PIC_RE.test(BASE + p), 'what is uploaded is what the kit rule accepts');
    for (const bad of [['', id], [U, ''], [U, 'abc'], [U, id.toUpperCase()], [U + '/x', id], ['../' + U, id], [U, id + '0'], [U, '../../../../etc/passwd0']]) assert.equal(C.picPath(bad[0], bad[1]), '', JSON.stringify(bad));
    assert.equal(C.picIs(BASE + p, U, p), true); assert.equal(C.picIs(BASE + p, U2, p), false); assert.equal(C.picIs(BASE + p, U, C.picPath(U, '0'.repeat(20))), false); assert.equal(C.picIs(UGC + p, U, p), false); assert.equal(C.picIs(null, U), false); assert.equal(C.picIs(BASE + p, '', p), false);
    /* the browser part: pictures only, drawn on white, written as JPEG, every step of C.PIC tried */
    const sh = between(guide, '    function pickPhoto() {', '    /* the upload.');
    assert.match(sh, /inp\.type = 'file'; inp\.accept = 'image\/\*';/); assert.ok(!/capture|multiple/.test(code(sh)));
    assert.match(sh, /for \(const st of C\.PIC\.steps\) \{\s*const d = C\.picFit\(w, h, st\[0\]\), cv = D\.createElement\('canvas'\); cv\.width = d\.w; cv\.height = d\.h;/);
    assert.match(sh, /cx\.fillStyle = '#fff'; cx\.fillRect\(0, 0, d\.w, d\.h\); cx\.drawImage\(im, 0, 0, d\.w, d\.h\);/); assert.match(sh, /cv\.toBlob\(res, 'image\/jpeg', st\[1\]\)/);
    assert.match(sh, /blob\.size <= C\.PIC\.max\) return blob;/); assert.match(sh, /throw new Error\('big'\);/);
    /* changed 25 Dec 2026 ("a link can open like a box"): the Picture row also lives on a thing's sheet; picKey() names the sheet that is open */
    assert.match(sh, /const me = g, sel = picKey\(\), kind = C\.picKind\(file\);\s*if \(kind !== 'ok'\) return picFail\(kind === 'big' \? 'e_picBig' : 'e_picType'\);/);
    assert.ok(!/FileReader|readAsDataURL|file\.name|\.name\b/.test(code(sh)), 'the file\'s own name and bytes are never sent');
});

test('the storage call: only my own folder, only link-<20 hex>.jpg, only a JPEG; anything else is refused before it is sent', async () => {
    const src = between(kit, '    const UP_RE = ', '    const missingFn = ');
    const calls = []; let answer = { data: { path: 'x' }, error: null };
    const sb = { storage: { from: b => ({ upload: async (p, blob, opt) => { calls.push({ b, p, type: blob.type, opt }); if (answer instanceof Error) throw answer; return answer; }, getPublicUrl: p => ({ data: { publicUrl: BASE + p } }) }) } };
    const env = { X: () => ({ client: async () => sb }), meId: () => U, within: (p) => p };
    const { upload } = run(src, env, ['upload']);
    const id = '0123456789abcdef0123', good = U + '/link-' + id + '.jpg', jpeg = { type: 'image/jpeg', size: 1000 };
    assert.deepEqual(await upload(good, jpeg), { ok: true, url: BASE + good });
    assert.deepEqual(calls, [{ b: 'media', p: good, type: 'image/jpeg', opt: { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' } }]);
    /* refused without a call */
    for (const [p, b] of [[U2 + '/link-' + id + '.jpg', jpeg], [U + '/meal-' + id + '.jpg', jpeg], [U + '/link-' + id + '.png', jpeg], [U + '/link-' + id + '.jpg', { type: 'image/png', size: 9 }], [U + '/../' + U2 + '/link-' + id + '.jpg', jpeg], ['link-' + id + '.jpg', jpeg], [U + '/link-' + id + '.jpg', null], [U + '/x/link-' + id + '.jpg', jpeg], [U + '/link-ABCDEF0123456789abcd.jpg', jpeg]]) {
        assert.deepEqual(await upload(p, b), { ok: false, why: 'path' }, p);
    }
    assert.equal(calls.length, 1);
    /* our storage says no, or the connection drops: an answer in words for the sheet, never an exception */
    answer = { data: null, error: { message: 'new row violates row-level security policy' } }; assert.deepEqual(await upload(good, jpeg), { ok: false, why: 'store' });
    answer = new TypeError('Failed to fetch'); assert.deepEqual(await upload(good, jpeg), { ok: false, why: 'net' });
    env.meId = () => ''; assert.deepEqual(await upload(good, jpeg), { ok: false, why: 'auth' }); assert.equal(calls.length, 3);
    /* page-kit.js makes exactly this one storage call, and hands it to the guide beside rpc */
    assert.equal(count(code(kit), /\.storage\.from\(/g), 2, 'upload and the address of what was uploaded'); assert.equal(count(code(kit), /\.upload\(/g), 1); assert.equal(count(code(kit), /fetch\(/g), 0);
    assert.ok(kit.includes('io: { rpc, meId, toast, lang, missingFn, upload } };'));
});

test('the link sheet: nothing reaches the link before our storage answered, and only the address of exactly that file', async () => {
    const src = between(guide, '    async function sendPhoto(blob, url) {', '    /* a row\'s or the preview\'s picture did not load');
    const mk = (answer, o) => {
        const fails = [], lives = [], sent = [];
        const env = { g: { uid: U, sel: 0, val: { p: '', m: M(1) }, up: null }, C: Object.assign({}, C, { PIC: Object.assign({}, C.PIC, { ms: (o && o.ms) || 500 }) }), K, W: { crypto: nodeCrypto.webcrypto, navigator: { onLine: !(o && o.off) } }, Uint8Array,
            within: (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]), io: () => ({ upload: (path, blob) => { sent.push({ path, blob }); return typeof answer === 'function' ? answer(path) : answer; } }),
            /* 25 Dec 2026 ("a link can open like a box"): the sheet that is open is named by picKey(); here it is the link's */
            PICV: { link: 1, thing: 1 }, picKey: () => String(env.g.sel),
            top: () => 'link', paintPic: () => { }, live: m => lives.push(m), tr: k => k, dropUp: () => { env.g.up = null; }, picFail: (why, blob, url) => { fails.push(why); env.g.up = { state: 'err', why, blob, url }; } };
        return Object.assign(run('async function sendPhoto' + src.slice(src.indexOf('(')), env, ['sendPhoto']), { env, fails, lives, sent });
    };
    const blob = { type: 'image/jpeg', size: 1234 };
    /* while it is on its way: the link has no picture yet, the state says "uploading" */
    let hold; let t = mk(() => new Promise(r => { hold = r; })); const run1 = t.sendPhoto(blob, 'blob:x');
    await tick(5); assert.equal(t.env.g.val.p, ''); assert.equal(t.env.g.val.m, M(1)); assert.equal(t.env.g.up.state, 'up'); assert.equal(t.sent.length, 1);
    assert.match(t.sent[0].path, new RegExp('^' + U + '/link-[a-f0-9]{20}\\.jpg$')); assert.equal(t.sent[0].blob, blob);
    hold({ ok: true, url: BASE + t.sent[0].path }); await run1;
    assert.equal(t.env.g.val.p, BASE + t.sent[0].path); assert.equal(t.env.g.val.m, '', 'the recipe photo makes way'); assert.equal(t.env.g.up.state, 'ok'); assert.deepEqual(t.lives, ['picDone']); assert.deepEqual(t.fails, []);
    /* an answer that is not the address of exactly this file in my folder is not a picture */
    for (const url of [P(1, U2), UGC + 'a.jpg', BASE + U + '/link-' + '0'.repeat(20) + '.jpg', BASE + U + '/meal-abcd0001.jpg', '', null, 'javascript:alert(1)']) {
        t = mk({ ok: true, url }); await t.sendPhoto(blob, 'blob:x'); assert.equal(t.env.g.val.p, '', String(url)); assert.equal(t.env.g.val.m, M(1)); assert.deepEqual(t.fails, ['e_picUp'], String(url));
    }
    /* our storage said no / no connection / no answer in time: words, the photo kept for "Try again", the link untouched */
    t = mk({ ok: false, why: 'store' }); await t.sendPhoto(blob, 'blob:x'); assert.deepEqual(t.fails, ['e_picUp']); assert.equal(t.env.g.up.blob, blob); assert.equal(t.env.g.val.p, '');
    t = mk({ ok: false, why: 'net' }); await t.sendPhoto(blob, 'blob:x'); assert.deepEqual(t.fails, ['e_picNet']);
    t = mk({ ok: false, why: 'store' }, { off: true }); await t.sendPhoto(blob, 'blob:x'); assert.deepEqual(t.fails, ['e_picNet']);
    t = mk(() => new Promise(() => { }), { ms: 30 }); await t.sendPhoto(blob, 'blob:x'); assert.deepEqual(t.fails, ['e_picNet']); assert.equal(t.env.g.val.p, '');
    t = mk(() => Promise.reject(new Error('boom'))); await t.sendPhoto(blob, 'blob:x'); assert.deepEqual(t.fails, ['e_picNet']);
    /* she left the sheet (or chose something else) meanwhile: a late answer changes nothing */
    t = mk(() => new Promise(r => { hold = r; })); const late = t.sendPhoto(blob, 'blob:x'); await tick(5); t.env.g.up = null; hold({ ok: true, url: BASE + t.sent[0].path }); await late; assert.equal(t.env.g.val.p, '');
    /* the sheet: ONE Picture control with three choices; the old strip under "More" is gone; Save rests while a photo uploads */
    /* changed 25 Dec 2026 ("a link can open like a box"): the link's view ends where "What is inside?" (inside) begins, and picBlock takes only
       the thing it draws for (x): which sheet is open is picKey()'s business. Still ONE Picture control in the file, used once per sheet. */
    /* 25 Dec 2026, rewritten ("the editor is the box"; Emmanuel: "It's confusing to set up what will be in what box."): "What is inside?"
       as its own screen is gone, the link's view ends where a channel's sheet (chan) begins; and the sheet's checks moved from linkGo into
       linkApply, which Save and the sheet's rows ("Move it", "Put it inside another link", "Add something inside") all go through */
    const view = between(guide, '        link: () => {', '        chan: () => {'), block = between(guide, '    function picBlock(x) {', '    /* only the Picture block and the Save button');
    assert.equal(count(code(guide), /tr\('lPic'\)/g), 1); assert.equal(count(view, /picBlock\(x\)/g), 1); assert.equal(count(code(guide), /function picBlock\(/g), 1); assert.ok(!/data-at="m"|pk-picauto|picAuto/.test(code(guide)));
    assert.ok(!/picBlock|pk-pics|tr\('lPic'\)/.test(between(view, 'const moreBody = ', 'const plain = ')), 'not behind "More"');
    assert.match(block, /btn\('picfile', mode === 'own', ICX\.camera, tr\('picFile'\)\) \+ btn\('picrec', mode === 'rec', ICX\.plate, tr\('picRecipe'\), [\s\S]*?\) \+ btn\('picnone', mode === 'none', ICX\.nopic, tr\('picNone'\)\)/);
    assert.match(block, /role="alert"/); assert.match(block, /data-g="picretry"/); assert.match(block, /tr\('picNoRecipes'\)/); assert.match(block, /K\.ownPic\(v\.p\) \? v\.p : K\.ownPic\(v\.m\) \? v\.m : ''/);
    assert.match(view, /go: \{ label: busy \? tr\('picUp'\) : tr\('save'\), fn: linkGo, busy \}/);
    const go = between(guide, '    function linkApply() {', '    function linkGo() {');
    /* changed 25 Dec 2026 ("a link can open like a box"): the upload is the open sheet's (picKey()) */
    assert.match(go, /if \(g\.up && g\.up\.sel === picKey\(\) && g\.up\.state === 'up'\) return false;/); assert.match(guide, /function linkGo\(\) \{ const n = \(g\.kit\.links \|\| \[\]\)\.length; if \(!linkApply\(\)\) return;/); assert.match(guide, /function linkAct\(a\) \{\n[^\n]*if \(!linkApply\(\)\) return;/); assert.match(go, /delete x\.p; delete x\.m; if \(v\.p\) x\.p = v\.p; else if \(v\.m\) x\.m = v\.m;/);
    assert.match(go, /const tag = C\.cut\(v\.g, K\.LIM\.tag\); if \(tag\) x\.g = tag; else delete x\.g;/);
    /* the small label: only for the link that is the page's big tile, 16 characters with a counter, its placeholder and help */
    assert.match(view, /\(big \? field\(\{ v: 'g', label: tr\('lTag'\), val: v\.g, ph: tr\('lTagP'\), max: K\.LIM\.tag, [^}]*count: true, hint: tr\('lTagS'\)/);
    assert.match(guide, /function isBig\(i\) \{ try \{ const x = \(g\.kit\.links \|\| \[\]\)\[i\], hi = K\.slots\(C\.finish\(g\.kit\), \{ l: lang\(\) \}\)\.high;/);
    /* a recipe photo may only be one of my own; Back drops an upload that is under way */
    assert.match(guide, /else if \(a === 'pic'\) \{ if \(!K\.MEAL_RE\.test\(arg \|\| ''\)\) return; g\.val\.m = arg; g\.val\.p = '';/); assert.match(between(guide, '    function back() {', '    function onClick(e) {'), /dropUp\(\); g\.picOpen = false;/);
    /* targets and type in the sheet: 48 px rows, 16 px words, the ring rests under reduced motion */
    assert.match(kcss, /\.pk-pc \{[^}]*min-height: 48px;[^}]*font-size: 16px;/); assert.match(kcss, /\.pk-pv \{[^}]*width: 76px; height: 76px;/);
    assert.match(kcss, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.pk-ring \{ animation: none;/);
    for (const m of kcss.matchAll(/\.pk-(?:pc|pv|picrow|pcs|ring|picf|file)[^{}]*\{[^}]*font-size:\s*([\d.]+)px/g)) assert.ok(+m[1] >= 14, m[0].slice(0, 60));
});

test('the bring-over finds each link\'s picture address, asks only for the ticked ones, and maps the answers back by `from`', () => {
    const imp = { ok: true, bio: 'Low-carb dinners.', avatar: UGC + 'av/lena.jpeg', picsSkipped: 1, social: [{ k: 'youtube', u: 'https://www.youtube.com/@lenakocht' }, { k: 'instagram', u: 'https://www.instagram.com/lena.kocht' }],
        links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', pic: UGC + 'a1/brand.jpeg' }, { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', pic: UGC + 'a2/news.png' }, { t: 'Walking Club', u: 'https://walking-club.example/', pic: UGC + 'a3/club.webp' },
            { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht', pic: UGC + 'a4/ig.jpeg' }, { t: 'Podcast', u: 'https://open.spotify.com/show/0abcDEF123' }, { t: 'TikTok', u: 'https://www.tiktok.com/@lena.kocht', pic: UGC + 'a6/tt.jpeg' },
            { t: 'Same picture', u: 'https://same.example/', pic: UGC + 'a1/brand.jpeg' }, { t: 'Odd', u: 'https://odd.example/', pic: 'https://cdn.other.example/x.jpg' }, { t: 'Num', u: 'https://num.example/', pic: 7 }, { t: 'Long', u: 'https://long.example/', pic: UGC + 'x'.repeat(600) + '.jpg' }] };
    const f = C.found(imp, {}), by = Object.fromEntries(f.items.map(i => [i.t, i]));
    assert.equal(by['Lena\'s Kitchen'].pic, UGC + 'a1/brand.jpeg'); assert.equal(by.Podcast.pic, undefined); assert.equal(by.Num.pic, undefined); assert.equal(by.Long.pic, undefined);
    assert.equal(by.TikTok.as, 'social'); assert.equal(by.TikTok.pic, UGC + 'a6/tt.jpeg');
    /* the same account as a symbol and as a button: one row, and the button's picture is kept for it */
    assert.equal(f.items.filter(i => i.icon === 'instagram').length, 1); assert.equal(by.Instagram.pic, UGC + 'a4/ig.jpeg');
    assert.ok(!f.items.some(i => /av\/lena/.test(JSON.stringify(i))), 'her profile photo is not taken over');
    for (const it of f.items) assert.equal(it.raw && it.raw.pic, undefined, 'the address stays beside the thing, it is never filed');
    /* which are asked for: ticked, a listed picture host, each once, at most 24 */
    const ok = v => I.picUrl(v, 'linktree'), off = {}; off[by['Walking Club'].id] = true;
    const ask = C.picAsk(f.items, off, ok);
    assert.deepEqual(ask, [UGC + 'a4/ig.jpeg', UGC + 'a1/brand.jpeg', UGC + 'a2/news.png', UGC + 'a6/tt.jpeg']);
    assert.deepEqual(C.picAsk(f.items, {}, () => ''), []); assert.deepEqual(C.picAsk(f.items, {}, null), []); assert.deepEqual(C.picAsk(f.items, Object.fromEntries(f.items.map(i => [i.id, true])), ok), []);
    const many = Array.from({ length: 40 }, (_, i) => ({ id: 'l' + i, as: 'link', pic: UGC + 'p/' + i + '.jpg' })); assert.equal(C.picAsk(many, {}, ok).length, 24); assert.equal(C.PIC.n, I.LIM.pics);
    /* the answers: only for an address that was asked, only a `to` in MY folder of OUR storage; the rest is "no picture" */
    const to = n => BASE + U + '/link-' + String(n).repeat(20) + '.jpg';
    const ans = { ok: true, pics: [{ from: ask[0], why: 'big' }, { from: ask[1], to: to(1) }, { from: ask[2], to: P(2, U2) }, { from: ask[3], to: to(3) }, { from: UGC + 'never/asked.jpg', to: to(4) }, { from: ask[1], to: to(5) }, null, { to: to(6) }, { from: ask[2], to: UGC + 'a2/news.png' }] };
    const got = C.picMap(ans, ask, U); assert.deepEqual(got.map, { [ask[1]]: to(1), [ask[3]]: to(3) }); assert.deepEqual([got.asked, got.copied, got.failed], [4, 2, 2]);
    for (const bad of [null, undefined, { ok: false, why: 'limit' }, { ok: true }, { ok: true, pics: 'x' }, { ok: 'yes', pics: [{ from: ask[1], to: to(1) }] }]) assert.deepEqual(C.picMap(bad, ask, U), { map: {}, asked: 4, copied: 0, failed: 4 });
    assert.deepEqual(C.picMap(ans, ask, '').map, {}, 'without knowing who I am nothing counts');
    /* filing: a link gets its picture; an unticked one is not filed; a failed one comes without; nothing but p is added */
    const k = C.absorb({}, f.items, off, got.map), L = Object.fromEntries(k.links.map(l => [l.t, l]));
    assert.equal(L['Lena\'s Kitchen'].p, to(1)); assert.equal(L.Newsletter.p, undefined); assert.equal(L['Walking Club'], undefined); assert.equal(L.Podcast.p, undefined); assert.equal(L['Same picture'].p, to(1));
    /* a network account that brought a picture stays a link, so its tile can wear it; one whose picture failed is the symbol as before */
    assert.deepEqual(L.TikTok, { t: 'TikTok', u: 'https://www.tiktok.com/@lena.kocht', p: to(3) }); assert.equal(k.social.tiktok, undefined); assert.equal(k.social.instagram, 'https://www.instagram.com/lena.kocht'); assert.equal(k.social.youtube, 'https://www.youtube.com/@lenakocht');
    const r = K.clean(C.finish(k), { uid: U }); assert.equal(r.ok, true, JSON.stringify(r.errors)); assert.equal(r.kit.links.find(l => l.t === 'TikTok').p, to(3));
    const S = K.slots(r.kit, O); assert.equal(S.soc.find(g => g.net === 'tiktok').pic, to(3)); assert.equal(S.soc.find(g => g.net === 'instagram').pic, ''); assert.equal(S.high.pic, to(1));
    assert.ok(!JSON.stringify(r.kit).includes('linktr.ee'), 'no address of the other service is stored');
    /* without answers the bring-over files exactly what it filed before pictures existed */
    const plain = { ok: true, bio: imp.bio, social: imp.social, links: imp.links.map(x => ({ t: x.t, u: x.u })) };
    assert.deepEqual(C.absorb({}, f.items, off), C.absorb({}, C.found(plain, {}).items, off)); assert.deepEqual(C.absorb({}, f.items, off, { [ask[1]]: UGC + 'x.jpg' }), C.absorb({}, f.items, off));
});

test('"Add these to my page": ONE call with the pictures, never stopped by a failure, one console line with counts only', async () => {
    const src = between(guide, '    async function importCall(body, list, ms) {', '    async function bring() {') + between(guide, '    async function addFound() {', '    /* ---- saving ---- */');
    const imp = { ok: true, picsSkipped: 2, social: [], links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/', pic: UGC + 'a1/brand.jpeg' }, { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', pic: UGC + 'a2/news.png' },
        { t: 'Walking Club', u: 'https://walking-club.example/', pic: UGC + 'a3/club.webp' }, { t: 'Podcast', u: 'https://open.spotify.com/show/0abcDEF123' }] };
    const to = n => BASE + U + '/link-' + String(n).repeat(20) + '.jpg';
    const mk = (answer, o) => {
        o = o || {}; const f = C.found(o.imp || imp, {}), calls = [], info = [], painted = [], lives = [];
        const im = { items: f.items, over: 0, off: o.off ? { [f.items.find(i => i.t === o.off).id]: true } : {}, src: 'linktree', skipped: o.skipped == null ? 2 : o.skipped };
        const env = { g: { uid: U, kit: {}, imp: im, ans: {}, busy: false, stack: ['have', 'paste', 'found'] }, C: Object.assign({}, C, { PIC: Object.assign({}, C.PIC, { ms: o.ms || 400 }) }), K, IMP: () => I, JSON, String, Array, Math,
            W: { LOWI_CFG: { url: 'https://vnfwmifmsfecascwaody.supabase.co/', key: 'public-key' }, LOWI_CLOUD_X: { client: async () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'tok' } } }) } }) } },
            within: (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]),
            fetch: (u, init) => { const body = JSON.parse(init.body); calls.push({ u, method: init.method, auth: init.headers.Authorization, body }); return answer(body); },
            top: () => env.g.stack[env.g.stack.length - 1], paint: () => painted.push(env.g.busy), live: m => lives.push(m), tr: k => k, advance: a => { env.g.stack.push('add:' + a); },
            /* 25 Dec 2026 ("fix what you would warn about"): back on the box, addFound says how many links came over; here the
               next screen is a step of the guide, so nothing is said */
            nLinks: k => ((k.links || []).length + Object.keys(k.social || {}).length), BOX: {}, toast: m => lives.push('toast:' + m),
            console: { info: (...a) => info.push(a), log: (...a) => info.push(a), warn: (...a) => info.push(a), error: (...a) => info.push(a) } };
        return Object.assign(run(src, env, ['addFound', 'importCall']), { env, calls, info, painted, lives, f });
    };
    const json = (j, status) => Promise.resolve({ status: status || 200, json: async () => j });
    /* some come over, one does not */
    let t = mk(b => json({ ok: true, pics: b.pics.map((from, i) => (i === 1 ? { from, why: 'big' } : { from, to: to(i + 1) })) }), { off: 'Walking Club' });
    await t.addFound();
    assert.equal(t.calls.length, 1, 'one call'); assert.equal(t.calls[0].u, 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/page-import'); assert.equal(t.calls[0].method, 'POST'); assert.equal(t.calls[0].auth, 'Bearer tok');
    assert.deepEqual(t.calls[0].body, { pics: [UGC + 'a1/brand.jpeg', UGC + 'a2/news.png'] }, 'only the ticked links\' pictures, and nothing else in the body');
    assert.deepEqual(t.env.g.kit.links.map(l => [l.t, l.p]), [['Lena\'s Kitchen', to(1)], ['Newsletter', undefined], ['Podcast', undefined]]);
    assert.deepEqual(t.painted, [true], 'one calm line while it runs'); assert.deepEqual(t.lives, ['picsOver']); assert.equal(t.env.g.busy, false); assert.equal(t.env.g.imp, null); assert.deepEqual(t.env.g.stack.slice(-1), ['add:next']);
    /* the one line: counts, and no address in it */
    assert.equal(t.info.length, 1); assert.deepEqual(t.info[0], ['[page] pictures brought over', { asked: 2, copied: 1, failed: 1, skipped: 2 }]); assert.ok(!/https?:|linktr|supabase|\.jpe?g|\.png/.test(JSON.stringify(t.info)));
    /* all fine and nothing skipped: no line at all */
    t = mk(b => json({ ok: true, pics: b.pics.map((from, i) => ({ from, to: to(i + 1) })) }), { skipped: 0 }); await t.addFound(); assert.deepEqual(t.info, []); assert.equal(t.env.g.kit.links.filter(l => l.p).length, 3);
    /* the hourly limit, a broken answer, a dropped connection, no answer in time: the links come over without pictures, nobody is stopped */
    for (const [name, answer, ms] of [['limit', () => json({ ok: false, why: 'limit' }, 429)], ['not json', () => Promise.resolve({ status: 502, json: async () => { throw new Error('x'); } })], ['down', () => Promise.reject(new TypeError('Failed to fetch'))],
        ['wrong shape', () => json({ ok: true, links: [] })], ['never', () => new Promise(() => { }), 40], ['throws', () => { throw new Error('boom'); }]]) {
        t = mk(answer, { ms }); await t.addFound();
        assert.equal(t.calls.length, 1, name); assert.deepEqual(t.env.g.kit.links.map(l => l.t), ['Lena\'s Kitchen', 'Newsletter', 'Walking Club', 'Podcast'], name); assert.ok(t.env.g.kit.links.every(l => !l.p), name);
        assert.deepEqual(t.env.g.stack.slice(-1), ['add:next'], name); assert.equal(t.env.g.busy, false, name);
        assert.deepEqual(t.info, [['[page] pictures brought over', { asked: 3, copied: 0, failed: 3, skipped: 2 }]], name);
    }
    /* no picture among the ticked links: no second call at all, the same step as ever */
    t = mk(() => { throw new Error('must not be called'); }, { imp: { ok: true, links: imp.links.map(x => ({ t: x.t, u: x.u })) }, skipped: 0 }); await t.addFound();
    assert.equal(t.calls.length, 0); assert.deepEqual(t.painted, []); assert.equal(t.env.g.kit.links.length, 4); assert.deepEqual(t.info, []);
    /* she went Back while the pictures were on their way: the late answer changes nothing */
    let hold; t = mk(() => new Promise(r => { hold = r; })); const p = t.addFound(); await tick(10); t.env.g.stack.pop(); t.env.g.busy = false;
    hold({ status: 200, json: async () => ({ ok: true, pics: [] }) }); await p; assert.deepEqual(t.env.g.kit, {}); assert.deepEqual(t.env.g.stack, ['have', 'paste']);
    /* a second tap while it runs does nothing */
    t = mk(b => json({ ok: true, pics: [] })); t.env.g.busy = true; await t.addFound(); assert.equal(t.calls.length, 0);
    /* the first action still asks as before, through the same one call */
    t = mk(() => json({ ok: true, links: [{ t: 'A', u: 'https://a.example/' }] })); assert.deepEqual(await t.importCall({ url: 'linktr.ee/lena', src: 'linktree' }, 'links'), { ok: true, links: [{ t: 'A', u: 'https://a.example/' }] });
    assert.deepEqual(t.calls[0].body, { url: 'linktr.ee/lena', src: 'linktree' });
    assert.match(guide, /const r = await importCall\(\{ url: raw, src \}, 'links'\);/);
    /* the screen while it runs: the line, a resting button, resting ticks, no "Add none of them" */
    const view = between(guide, '        found: () => {', '        add: () => {');
    assert.match(view, /s: g\.busy \? tr\('picsOver'\) : tr\('foundS'\)/); assert.match(view, /go: \{ label: g\.busy \? tr\('picsOver'\) : tr\('foundAdd'\), fn: addFound, busy: g\.busy \}/); assert.match(view, /skip: g\.busy \? null : /);
    assert.match(guide, /else if \(a === 'tick'\) \{ const im = g\.imp; if \(!im \|\| g\.busy\) return;/);
    assert.ok(!/avatar/.test(src + view + between(gcore, '    function found(imp, kit) {', '    const halfLegal = ')), 'the profile photo of the other page is not touched in this phase');
});

test('three languages for every new word, in plain words; "recipe" is the word', () => {
    const keys = ['picsOver', 'picFile', 'picRecipe', 'picNone', 'picIsOwn', 'picIsRecipe', 'picIsNone', 'picWhich', 'picNoRecipes', 'picUp', 'picDone', 'picRetry', 'e_picType', 'e_picBig', 'e_picNet', 'e_picUp', 'lTag', 'lTagP', 'lTagS', 'lPic', 'picMeal', 'e_photo'];
    for (const k of keys) {
        const a = C.TX[k]; assert.ok(Array.isArray(a) && a.length === 3, k);
        for (const s of a) { assert.ok(typeof s === 'string' && s.trim() === s && s.length >= 4 && s.length <= 90, k + ': ' + s); assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(s), k); }
        assert.equal(new Set(a).size, 3, k + ' is said in each language');
    }
    /* the words as asked */
    assert.equal(C.TX.lPic[0], 'Picture'); assert.equal(C.TX.picFile[0], 'Choose a photo'); assert.equal(C.TX.picRecipe[0], 'One of my recipes'); assert.equal(C.TX.picNone[0], 'No picture');
    assert.equal(C.TX.lTag[0], 'Small label'); assert.equal(C.TX.lTagP[0], 'My brand'); assert.equal(C.TX.lTagS[0], 'Shown on your big link'); assert.equal(C.TX.picsOver[0], 'Bringing your pictures over…');
    assert.deepEqual(C.TX.picFile.slice(1), ['Foto auswählen', 'Elegir una foto']); assert.deepEqual(C.TX.picsOver.slice(1), ['Deine Bilder kommen mit…', 'Trayendo tus imágenes…']);
    /* the label's placeholder fits its own limit in every language; the uploading line fits the Save button of a 320 px phone */
    for (const s of C.TX.lTagP) assert.ok(K.len(s) <= K.LIM.tag, s); for (const s of C.TX.picUp.concat(C.TX.picsOver)) assert.ok(s.length <= 28, s);
    /* every error is a sentence that says what to do; none blames, none uses a code */
    for (const k of ['e_picType', 'e_picBig', 'e_picNet', 'e_picUp']) for (const s of C.TX[k]) { assert.ok(/[.!]$/.test(s), s); assert.ok(!/error|fehler|failed|fehlgeschlagen|upload failed|4\d\d|5\d\d/i.test(s), s); }
    /* Emmanuel, 25 Dec 2026: "We call it recipe": no new word says meal */
    for (const k of keys) { assert.ok(!/\bmeal/i.test(C.TX[k][0]), k); assert.ok(!/essensfoto|mahlzeit/i.test(C.TX[k][1]), k); assert.ok(!/foto de comida/i.test(C.TX[k][2]), k); }
    /* every key the new code asks for exists */
    for (const m of (between(guide, '    /* ---- 25 Dec 2026: the link sheet\'s ONE row "Picture" ---- */', '    function impGo() {') + between(guide, '    async function addFound() {', '    /* ---- saving ---- */')).matchAll(/tr\('(\w+)'/g)) assert.ok(C.TX[m[1]], m[1]);
    for (const k of ['e_picType', 'e_picBig', 'e_picNet', 'e_picUp']) assert.ok(guide.includes("'" + k + "'"), k);
});

test('no new network call anywhere else, no new stored state, no new file to ship', () => {
    /* page-guide.js: still ONE fetch (our own function), now for both of its actions; nothing else that talks to a server */
    assert.equal(count(code(guide), /fetch\(/g), 1); assert.match(guide, /fetch\(String\(cfg\.url\)\.replace\(\/\\\/\$\/, ''\) \+ '\/functions\/v1\/page-import'/);
    assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource|\.storage\.from\(|importScripts/.test(code(guide)));
    assert.equal(count(code(guide), /io\(\)\.upload\(/g), 1); assert.deepEqual([...new Set([...code(guide).matchAll(/rpc\('(\w+)'/g)].map(m => m[1]))].filter(n => /pic|photo|upload/i.test(n)), []);
    /* the pure cores and the drawing reach nothing */
    for (const [n, s] of [['page-kit-core.js', core], ['page-guide-core.js', gcore]]) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|\.storage\b|localStorage|document\.|new Image/.test(code(s)), n);
    /* profile-page.js: the same calls as before the pictures */
    assert.equal(count(code(pp), /fetch\(/g), 1); assert.equal(count(code(pp), /\.from\('/g), 3); assert.ok(!/\.storage\.from\(|\.upload\(/.test(code(pp)));
    /* the visitor page loads the drawing and no editor: nobody can upload there */
    const u = read('u/index.html'); assert.ok(u.includes('page-kit-core.js') && u.includes('profile-page.js')); assert.ok(!u.includes('page-guide'));
    /* a picture is drawn from our own storage host and from nowhere else: no other picture host is named in the drawing */
    assert.ok(!/linktr\.ee|beacons\.ai|ugc\.production/.test(code(core) + code(pp) + css)); assert.ok(!/url\(/.test(code(css).replace(/url\(#[^)]*\)/g, '')));
    /* nothing new is remembered on the phone for pictures, and no new file has to be shipped or cached */
    assert.ok(!/localStorage\.setItem\([^)]*pic/i.test(guide));
    const sw = read('sw.js'), idx = read('index.html');
    for (const f of ['page-kit-core.js', 'profile-page.js', 'page-kit.js', 'page-import-core.js', 'page-guide-core.js', 'page-guide.js', 'profile-page.css', 'page-kit.css']) assert.ok(sw.includes(f) && (idx.includes(f) || f === 'page-kit-core.js'), f);
    assert.ok(!fs.existsSync(path.join(root, 'page-pics.js')) && !fs.existsSync(path.join(root, 'page-pics.css')));
});

test('the documents say what a person can choose, where it is stored, what is written new, and that nothing is hot-linked', () => {
    const dec = read('DECISIONS.md'), i = dec.indexOf('## 25 Dec 2026: every tile can have a picture'); assert.ok(i > 0); const sec = dec.slice(i);
    for (const w of ['Choose a photo', 'One of my recipes', 'No picture', 'Small label', '800', 'JPEG', '400 kB', 'media/<', 'link-', 'hot-linked', 'Bringing your pictures over', 'console', 'symbol', 'page-pics-app-20261225.test.cjs']) assert.ok(sec.includes(w), w);
    const dc = read('DATA_CONTRACTS.md'); assert.ok(dc.includes('LowiPageKitCore.clean') && dc.includes('PIC_RE') && !dc.includes('does NOT know `p` / `g` yet'));
    assert.ok(read('SCREEN_MAP.md').includes('every tile can have a picture')); assert.ok(read('TESTING.md').includes('tests/page-pics-app-20261225.test.cjs'));
    const tk = read('TICKETS.md'); for (const w of ['a box the creator fills by hand', 'profile photo', 'deleting a copied picture', 'against a real', 'claim link']) assert.ok(tk.toLowerCase().includes(w.toLowerCase()), w);
    for (const f of ['DECISIONS.md', 'DATA_CONTRACTS.md', 'SCREEN_MAP.md', 'TESTING.md', 'TICKETS.md', 'ONBOARDING.md', 'page-kit-core.js', 'page-guide-core.js', 'page-guide.js', 'page-kit.js', 'profile-page.js', 'profile-page.css', 'page-kit.css', 'tests/page-pics-app-20261225.test.cjs']) {
        const s = read(f); assert.ok(s.length > 0 && !/\n\n$/.test(s), f + ' does not end with a blank line');
    }
});
