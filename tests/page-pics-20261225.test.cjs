'use strict';
/* 25 Dec 2026, a picture for every link: the SERVER side (page-import-core.js, supabase/functions/page-import,
   supabase/tx/page_kit_pics_20261225.sql; DECISIONS.md "a link's picture comes over and lives in our storage").
   The owner wants a creator's page to look finished right after "Bring my links over": where she comes from every link has a small
   picture of her own. Pictures are COPIED into our own storage and never shown from the other service.
   These tests pin: which picture addresses the reader hands on (and that it only counts the rest), what counts as a picture (the
   bytes, never a header), how one picture is read, the second action of the function (who, how many, what is fetched, what is
   stored and where, the limit, no log line), and the SQL rule for the two new link keys.
   Fixture people only (Lena); hosts end in .example or are the other service's own. No network: every fetch is a stand-in. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const I = require('../page-import-core.js');
const ts = f => import(pathToFileURL(path.join(root, f)).href);
/* the two server files are loaded once, up front, and Node's own one-time notes about loading a .ts file are let through before
   any test starts to listen for log lines */
const ready = Promise.all([ts('supabase/functions/page-import/core.ts'), ts('supabase/functions/page-import/handler.ts')]).then(() => new Promise(r => setTimeout(r, 60)));
const U = '00000000-0000-4000-8000-00000000c0c0', U2 = '00000000-0000-4000-8000-00000000aaaa';
const UGC = 'https://ugc.production.linktr.ee/';
const BASE = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
const next = pp => '<html><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: pp } }) + '</script></html>';
const sha20 = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 20);

/* bytes that ARE a picture, and bytes that only claim to be one */
const fill = (head, n) => { const b = new Uint8Array(n || 600).fill(7); b.set(head); return b; };
const JPG = n => fill([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46], n);
const PNG = n => fill([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52], n);
const WEBP = (n, kind) => fill([...Buffer.from('RIFF'), 0x24, 0, 0, 0, ...Buffer.from('WEBP' + (kind || 'VP8 '))], n);
const SVG = new Uint8Array(Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>'));
const HTML = new Uint8Array(Buffer.from('<!doctype html><html><body><script>alert(1)</script>' + 'x'.repeat(200) + '</body></html>'));
const GIF = fill([...Buffer.from('GIF89a')]);

/* addresses that must never be read, whatever they are called */
const BAD = ['https://lena:pw@ugc.production.linktr.ee/a.jpg', 'https://lena@ugc.production.linktr.ee/a.jpg', 'https://ugc.production.linktr.ee:8443/a.jpg', 'https://ugc.production.linktr.ee:443/a.jpg', 'http://ugc.production.linktr.ee/a.jpg',
    'https://127.0.0.1/a.jpg', 'https://169.254.169.254/latest/meta-data', 'https://[::1]/a.jpg', 'https://localhost/a.jpg', 'https://lena-kocht.example/a.jpg', 'https://linktr.ee/a.jpg', 'https://production.linktr.ee/a.jpg',
    'https://evil.ugc.production.linktr.ee/a.jpg', 'https://ugc.production.linktr.ee.evil.example/a.jpg', 'https://ugc.production.linktr.ee@evil.example/a.jpg', 'https://evil.example/ugc.production.linktr.ee/a.jpg',
    'https://evil.example/?u=https://ugc.production.linktr.ee/a.jpg', 'https://evil.example\\@ugc.production.linktr.ee/a.jpg', 'https://ugc.production.linktr.ee\\@evil.example/a.jpg', 'https://ugc.production.linktr.ee./a.jpg',
    'https://ugc.production.linktr.\u0435\u0435/a.jpg', 'https://ugc\u3002production.linktr.ee/a.jpg', 'https://ugc.production.linktr.ee/a b.jpg', 'https://ugc.production.linktr.ee/a\n.jpg', 'https://ugc.production.linktr.ee\n/a.jpg', 'https://ugc.production.linktr.ee/\u0000',
    'https://ugc.production.linktr.ee', 'https://ugc.production.linktr.ee/', 'https://ugc.production.linktr.ee?x=1', '//ugc.production.linktr.ee/a.jpg', 'ugc.production.linktr.ee/a.jpg', 'ftp://ugc.production.linktr.ee/a.jpg',
    'data:image/png;base64,iVBORw0KGgo=', 'javascript:alert(1)', 'file:///etc/passwd', 'blob:https://ugc.production.linktr.ee/x', 'https://ugc.production.linktr.ee/' + 'a'.repeat(500), 'x', '', '   ', null, undefined, 5, {}, ['https://ugc.production.linktr.ee/a.jpg']];

test('the list of picture hosts is one constant, and it says that no live page has confirmed it yet', () => {
    assert.deepEqual(I.PIC_HOSTS, { linktree: ['ugc.production.linktr.ee'], beacons: [] });
    const js = read('page-import-core.js');
    assert.equal(js.split('const PIC_HOSTS = ').length, 2, 'one list');
    const note = js.slice(js.indexOf('const PIC_HOSTS = ') - 700, js.indexOf('const PIC_HOSTS = '));
    assert.match(note, /NOT CONFIRMED AGAINST A LIVE PAGE YET \(25 Dec 2026\)/); assert.match(note, /picsSkipped/);
    assert.ok(!/ugc\.production|linktr\.ee/.test(read('supabase/functions/page-import/handler.ts')), 'the handler holds no host of its own');
    assert.ok(!/["'`]ugc\.production/.test(read('supabase/functions/page-import/index.ts')), 'index.ts names the host only in its comment');
    assert.deepEqual([I.LIM.pics, I.LIM.picBytes, I.LIM.picMs, I.LIM.picsAtOnce, I.LIM.picsMs], [24, 1500000, 5000, 4, 20000]);
    assert.equal(I.PIC_BASE, BASE); assert.deepEqual(I.PIC_KINDS, { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' });
});

test('which picture address may be read: https on a listed host, nothing else', () => {
    for (const [v, out] of [[UGC + 'abc/t1.jpeg', UGC + 'abc/t1.jpeg'], [UGC + '0d1f-4a44_lena.jpeg?io=true&size=thumbnail-stack_v1_0', UGC + '0d1f-4a44_lena.jpeg?io=true&size=thumbnail-stack_v1_0'],
        ['  HTTPS://UGC.Production.Linktr.ee/Abc/T1.PNG  ', UGC + 'Abc/T1.PNG'], [UGC + 'a/../b.webp', UGC + 'b.webp']]) {
        assert.equal(I.picUrl(v), out, v); assert.equal(I.picUrl(v, 'linktree'), out, v);
        assert.equal(I.picUrl(v, 'beacons'), '', 'not a Beacons host'); assert.equal(I.picUrl(v, 'constructor'), ''); assert.equal(I.picUrl(v, '__proto__'), '');
    }
    for (const v of BAD) { assert.equal(I.picUrl(v), '', JSON.stringify(v)); assert.equal(I.picUrl(v, 'linktree'), '', JSON.stringify(v)); }
    /* whatever comes out is that host, https, no port, no name, however the URL is read */
    for (const v of [UGC + 'a.jpg', UGC + 'a/b/c.png?x=https://evil.example#@evil.example']) { const u = new URL(I.picUrl(v)); assert.equal(u.protocol + u.hostname + u.port + u.username + u.password, 'https:ugc.production.linktr.ee'); }
});

test('the reader says where a picture is only for a listed https address, and only counts the rest', () => {
    const L = (title, thumbnail, extra) => Object.assign({ id: 1, type: 'CLASSIC', title, url: 'https://lena-kocht.example/' + encodeURIComponent(title), thumbnail }, extra || {});
    const bad = BAD.filter(v => typeof v === 'string' && v.trim());
    const links = [L('Good', UGC + 'abc/t1.jpeg?io=true&size=thumbnail-stack_v1_0'), L('None'), L('Null', null), L('Number', 7), L('Object', { url: UGC + 'x.jpg' }), L('Blank', '  '),
        L('Second place', 'https://lena-kocht.example/t.png', { modifiers: { thumbnailUrl: UGC + 'abc/t2.png' } }), L('Other key', undefined, { thumbnailUrl: UGC + 'abc/t3.webp' }),
        Object.assign(L('Heading', 'https://lena-kocht.example/h.png'), { type: 'HEADER' }), Object.assign(L('Locked', 'https://lena-kocht.example/l.png'), { locked: true }),
        Object.assign(L('Join', 'https://lena-kocht.example/j.png'), { url: 'https://linktr.ee/register' })].concat(bad.map((v, i) => L('Bad ' + i, v)));
    const r = I.parse(next({ account: { username: 'lena.cooks', description: 'Low carb', profilePictureUrl: UGC + 'abc/pic.jpeg' }, links }), 'linktree');
    assert.deepEqual(Object.keys(r).sort(), ['avatar', 'bio', 'links', 'picsSkipped', 'social']);
    assert.equal(r.avatar, UGC + 'abc/pic.jpeg');
    const by = t => r.links.find(l => l.t === t);
    assert.deepEqual(by('Good'), { t: 'Good', u: 'https://lena-kocht.example/Good', pic: UGC + 'abc/t1.jpeg?io=true&size=thumbnail-stack_v1_0' });
    assert.equal(by('Second place').pic, UGC + 'abc/t2.png', 'the first listed address among the places a picture can sit');
    assert.equal(by('Other key').pic, UGC + 'abc/t3.webp');
    for (const t of ['None', 'Null', 'Number', 'Object', 'Blank']) assert.deepEqual(Object.keys(by(t)), ['t', 'u'], t + ': no picture, no error');
    for (let i = 0; i < bad.length; i++) assert.deepEqual(Object.keys(by('Bad ' + i)), ['t', 'u'], bad[i]);
    assert.equal(r.links.length, 8 + bad.length, 'a heading, a locked link and a link back to the service are still left out');
    assert.equal(r.picsSkipped, bad.length, 'one for each link whose picture is somewhere we do not read; left-out links and empty values count nothing');
    assert.equal(typeof r.picsSkipped, 'number');
    assert.ok(r.links.every(l => l.pic === undefined || I.picUrl(l.pic, 'linktree') === l.pic), 'every pic passes the same check again');
    /* her own photo: taken only from a listed host; a refused one is counted and that is all */
    for (const v of bad.slice(0, 12)) { const a = I.parse(next({ account: { profilePictureUrl: v }, links: [L('Good', UGC + 'a.jpg')] }), 'linktree'); assert.equal(a.avatar, undefined, v); assert.equal(a.picsSkipped, 1, v); assert.ok(!JSON.stringify(a).includes(v), 'the refused address is not handed on'); }
    assert.equal(I.parse(next({ profilePictureUrl: UGC + 'p.png', links: [L('Good')] }), 'linktree').avatar, UGC + 'p.png', 'also when it sits beside the links');
    for (const acc of [null, 5, [], { profilePictureUrl: null }, { profilePictureUrl: { url: UGC + 'p.png' } }, { profilePictureUrl: 9 }]) { const a = I.parse(next({ account: acc, links: [L('Good')] }), 'linktree'); assert.equal(a.avatar, undefined); assert.equal(a.picsSkipped, 0); assert.equal(a.links.length, 1); }
    /* a shape nobody has seen (the generic walk): the same rule */
    const odd = '<script type="application/json">' + JSON.stringify({ data: { user: { profilePictureUrl: UGC + 'me.jpg' }, blocks: [{ title: 'A', url: 'https://lena-kocht.example/a', thumbnail: UGC + 'a.jpg' }, { title: 'B', url: 'https://lena-kocht.example/b', thumbnail: 'https://cdn.lena-kocht.example/b.jpg' }, { title: 'C', url: 'https://lena-kocht.example/c' }] } }) + '</script>';
    let w = I.parse(odd, 'linktree'); assert.deepEqual(w.links, [{ t: 'A', u: 'https://lena-kocht.example/a', pic: UGC + 'a.jpg' }, { t: 'B', u: 'https://lena-kocht.example/b' }, { t: 'C', u: 'https://lena-kocht.example/c' }]); assert.equal(w.avatar, UGC + 'me.jpg'); assert.equal(w.picsSkipped, 1);
    w = I.parse(odd, 'beacons'); assert.ok(w.links.every(l => !l.pic) && !w.avatar, 'Beacons has no listed host: nothing is handed on'); assert.equal(w.picsSkipped, 3);
    /* the fixtures: Linktree carries one link picture and her photo; plain anchors carry none */
    const fx = n => read('tests/fixtures/page-import/' + n + '.html');
    const lt = I.parse(fx('linktree'), 'linktree'); assert.equal(lt.avatar, UGC + 'abc/pic.jpeg'); assert.deepEqual(lt.links.filter(l => l.pic).map(l => [l.t, l.pic]), [['Kochclub Musterstadt e. V.', UGC + 'abc/t1.jpeg']]); assert.equal(lt.picsSkipped, 0);
    const an = I.parse(fx('anchors'), 'beacons'); assert.equal(an.picsSkipped, 0); assert.equal(an.avatar, undefined); assert.ok(an.links.every(l => !l.pic));
    /* rubbish never throws and always carries the count */
    for (const g of ['', 'x', null, undefined, 5, {}, '<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"links":[{"title":"t","url":"https://lena-kocht.example/","thumbnail":[1,2],"modifiers":"x"}],"account":"x"}}}</script>'])
        assert.equal(I.parse(g, 'linktree').picsSkipped, 0, String(g).slice(0, 30));
});

test('what a picture is: its first bytes, never a name or a header', () => {
    assert.equal(I.picKind(JPG()), 'jpg'); assert.equal(I.picKind(PNG()), 'png');
    for (const k of ['VP8 ', 'VP8L', 'VP8X']) assert.equal(I.picKind(WEBP(0, k)), 'webp', k);
    const no = [SVG, HTML, GIF, fill([...Buffer.from('BM')]), fill([0, 0, 0, 0x1c, ...Buffer.from('ftypavif')]), fill([...Buffer.from('RIFF'), 0x24, 0, 0, 0, ...Buffer.from('WAVEfmt ')]), fill([...Buffer.from('RIFF'), 0x24, 0, 0, 0, ...Buffer.from('WEBPJUNK')]),
        fill([...Buffer.from('%PDF-1.7')]), fill([0x4d, 0x5a]), fill([...Buffer.from('PK')]), new Uint8Array(Buffer.from('\ufeff<svg xmlns="http://www.w3.org/2000/svg"></svg>')), new Uint8Array(Buffer.from('   \n<svg></svg>          ')),
        new Uint8Array(0), new Uint8Array([0xff, 0xd8, 0xff]), fill([0xff, 0xd8]), fill([0x89, 0x50, 0x4e, 0x47]), fill([]), null, undefined, 'x', {}];
    for (const b of no) assert.equal(I.picKind(b), '', String(b && b.length));
});

/* a stand-in for the picture host: answers from a table and remembers every call */
function host(table) {
    const calls = []; let now = 0, most = 0;
    const f = async (url, init) => {
        calls.push({ url, init }); now++; most = Math.max(most, now);
        try {
            const a = typeof table === 'function' ? table(url, init, calls.length) : table[url];
            if (!a) return new Response('nope', { status: 404 });
            if (a.wait) await new Promise(r => setTimeout(r, a.wait));
            if (a.hang) return await new Promise((_, rej) => { init.signal.addEventListener('abort', () => rej(new Error('aborted'))); });
            if (a.throws) throw new Error('dns');
            return new Response(a.body == null ? null : a.body, { status: a.status || 200, headers: a.headers || { 'content-type': 'image/jpeg' } });
        } finally { now--; }
    };
    return { f, calls, most: () => most };
}

test('reading one picture: the address is checked again, no redirect is followed, 5 seconds, 1.5 MB, no cookies', async () => {
    const A = UGC + 'abc/t1.jpeg';
    let n = host({ [A]: { body: JPG() } }), r = await I.fetchPic(A, n.f);
    assert.equal(r.ok, true); assert.equal(r.ext, 'jpg'); assert.equal(r.type, 'image/jpeg'); assert.deepEqual(Buffer.from(r.bytes), Buffer.from(JPG()), 'the bytes as they came');
    const init = n.calls[0].init; assert.equal(n.calls.length, 1); assert.equal(n.calls[0].url, A);
    assert.equal(init.redirect, 'manual'); assert.equal(init.credentials, 'omit'); assert.equal(init.method, 'GET'); assert.ok(init.signal);
    assert.deepEqual(Object.keys(init.headers).sort(), ['Accept', 'User-Agent'], 'no cookie, no authorization, no referrer'); assert.equal(init.headers.Accept, 'image/jpeg,image/png,image/webp'); assert.equal(init.headers['User-Agent'], I.UA);
    /* an address that is not on the list is not asked at all */
    for (const v of BAD) { n = host({}); assert.deepEqual(await I.fetchPic(v, n.f), { ok: false, why: 'link' }, JSON.stringify(v)); assert.equal(n.calls.length, 0, JSON.stringify(v)); }
    /* a redirect is not followed, not even to the same host */
    for (const loc of ['https://evil.example/a.jpg', 'http://169.254.169.254/latest/meta-data', UGC + 'other.jpg', '/other.jpg']) for (const status of [301, 302, 303, 307, 308]) {
        n = host({ [A]: { status, headers: { location: loc } }, [UGC + 'other.jpg']: { body: JPG() } }); assert.deepEqual(await I.fetchPic(A, n.f), { ok: false, why: 'redirect' }, loc); assert.deepEqual(n.calls.map(c => c.url), [A], loc);
    }
    assert.deepEqual(await I.fetchPic(A, async () => ({ type: 'opaqueredirect', status: 0, headers: new Headers(), body: null })), { ok: false, why: 'redirect' }, 'the browser kind of unfollowed redirect');
    /* the header may say anything: the bytes decide, both ways */
    for (const [body, type] of [[SVG, 'image/jpeg'], [SVG, 'image/svg+xml'], [HTML, 'image/png'], [HTML, 'image/webp'], [GIF, 'image/gif'], [new Uint8Array(0), 'image/jpeg'], [new Uint8Array([0xff, 0xd8, 0xff]), 'image/jpeg']])
        assert.deepEqual(await I.fetchPic(A, host({ [A]: { body, headers: { 'content-type': type } } }).f), { ok: false, why: 'type' }, type);
    for (const [body, type, ext, mime] of [[JPG(), 'text/html', 'jpg', 'image/jpeg'], [PNG(), 'image/jpeg', 'png', 'image/png'], [WEBP(), 'application/octet-stream', 'webp', 'image/webp'], [PNG(), '', 'png', 'image/png']]) {
        r = await I.fetchPic(A, host({ [A]: { body, headers: type ? { 'content-type': type } : {} } }).f); assert.equal(r.ext, ext); assert.equal(r.type, mime);
    }
    /* too big: by its announced size, and cut off while reading when no size was announced */
    assert.deepEqual(await I.fetchPic(A, host({ [A]: { body: JPG(2000), headers: { 'content-length': '1500001' } } }).f), { ok: false, why: 'big' });
    r = await I.fetchPic(A, host({ [A]: { body: JPG(1500000) } }).f); assert.equal(r.ok, true, 'exactly 1.5 MB is fine'); assert.equal(r.bytes.length, 1500000);
    assert.deepEqual(await I.fetchPic(A, host({ [A]: { body: JPG(1500001) } }).f), { ok: false, why: 'big' });
    let pulled = 0; const endless = () => new ReadableStream({ pull(c) { const b = new Uint8Array(65536).fill(120); if (!pulled++) b.set([0xff, 0xd8, 0xff, 0xe0]); c.enqueue(b); } }, { highWaterMark: 1 });
    assert.deepEqual(await I.fetchPic(A, async () => new Response(endless(), { status: 200, headers: { 'content-type': 'image/jpeg' } })), { ok: false, why: 'big' }); assert.ok(pulled < 40, 'reading stopped near 1.5 MB (' + pulled + ' chunks)');
    assert.deepEqual(await I.fetchPic(A, host({ [A]: { body: JPG(5000) } }).f, { max: 4999 }), { ok: false, why: 'big' });
    /* slow: the answer never comes, or the body stalls */
    let t0 = Date.now(); assert.deepEqual(await I.fetchPic(A, host({ [A]: { hang: true } }).f, { ms: 60 }), { ok: false, why: 'slow' }); assert.ok(Date.now() - t0 < 1500);
    t0 = Date.now(); assert.deepEqual(await I.fetchPic(A, async () => new Response(new ReadableStream({ start(c) { c.enqueue(JPG(100)); } }), { status: 200 }), { ms: 60 }), { ok: false, why: 'slow' }); assert.ok(Date.now() - t0 < 1500);
    /* gone, an error, a broken network */
    assert.deepEqual(await I.fetchPic(A, host({}).f), { ok: false, why: 'notfound' });
    for (const status of [201, 204, 206, 401, 403, 429, 500, 503]) assert.deepEqual(await I.fetchPic(A, host({ [A]: { status, body: status === 204 ? null : JPG() } }).f), { ok: false, why: 'fetch' }, String(status));
    assert.deepEqual(await I.fetchPic(A, host({ [A]: { throws: true } }).f), { ok: false, why: 'fetch' });
});

test('the server runs the same picture rules: core.ts is the core, with its picture parts handed out', async () => {
    const part = s => { const m = /\/\* @core:start \*\/\n([\s\S]*?)\/\* @core:end \*\//.exec(s); assert.ok(m); return m[1]; };
    const js = read('page-import-core.js'), core = read('supabase/functions/page-import/core.ts');
    assert.equal(part(core), part(js), 'run: node scripts/sync-page-import-core.cjs');
    assert.match(core, /\nexport \{ [^}]*\bPIC_HOSTS, PIC_BASE, PIC_KINDS,[^}]*\bpicUrl, picKind, fetchPic,[^}]* \};\n$/);
    const T = await ts('supabase/functions/page-import/core.ts');
    assert.deepEqual(T.PIC_HOSTS, I.PIC_HOSTS); assert.equal(T.PIC_BASE, I.PIC_BASE); assert.deepEqual(T.LIM, I.LIM);
    for (const v of BAD.concat([UGC + 'abc/t1.jpeg'])) assert.equal(T.picUrl(v), I.picUrl(v), JSON.stringify(v));
    for (const b of [JPG(), PNG(), WEBP(), SVG, HTML, GIF]) assert.equal(T.picKind(b), I.picKind(b));
    assert.deepEqual(await T.fetchPic(UGC + 'a.jpg', host({ [UGC + 'a.jpg']: { body: SVG } }).f), { ok: false, why: 'type' });
    assert.equal((core.match(/fetchImpl\(/g) || []).length, 2, 'the page and a picture: the only two places the core asks anyone');
    /* a picture is only ever read through picUrl's own result, never through what was handed in */
    assert.match(part(js), /const u = picUrl\(url\); if \(!u\) return no\('link'\);/); assert.match(part(js), /fetchImpl\(u, \{ method: 'GET', redirect: 'manual', credentials: 'omit'/);
});

/* the function's world for one test: who is signed in, the counter, the picture host, our storage; and every console line */
function world(table, o) {
    o = o || {}; const w = { rates: [], puts: [], logs: [], page: [], pic: host(table || {}) };
    w.io = { user: async req => { const a = req.headers.get('authorization') || ''; return a === 'Bearer me' ? { id: U, anon: false } : a === 'Bearer other' ? { id: U2, anon: false } : a === 'Bearer odd' ? { id: '../x', anon: false } : a === 'Bearer guest' ? { id: U, anon: true } : null; },
        rate: async (bucket, subject, max, global) => { w.rates.push({ bucket, subject, max, global }); return !o.over; },
        fetch: async (url, init) => { w.page.push(url); return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }); },
        now: () => Date.UTC(2026, 11, 25, 10, 30), pic: w.pic.f,
        put: async (p, bytes, type) => { w.puts.push({ p, bytes: Buffer.from(bytes), type }); if (o.putHangs) return new Promise(() => { }); if (o.putThrows) throw new Error('storage'); return o.putFails ? false : true; } };
    return w;
}
async function quiet(w, f) {
    const keep = {}, names = ['log', 'info', 'warn', 'error', 'debug', 'trace'];
    /* Node's own notes ("(node:123) ExperimentalWarning ...") are not the function's lines and pass through */
    for (const k of names) { keep[k] = console[k]; console[k] = (...a) => { if (typeof a[0] === 'string' && /^\(node:\d+\) /.test(a[0])) return keep[k](...a); w.logs.push([k].concat(a)); }; }
    try { return await f(); } finally { for (const k of names) console[k] = keep[k]; }
}
const post = (H, w, body, auth, method) => quiet(w, () => H.handle(new Request('https://x.example/functions/v1/page-import', { method: method || 'POST', headers: Object.assign({ 'content-type': 'application/json', origin: 'https://www.lowispike.com' }, auth ? { authorization: 'Bearer ' + auth } : {}),
    body: typeof body === 'string' ? body : JSON.stringify(body) }), w.io));

test('the second action: members only, at most 24, and an address that is not listed is never asked', async () => {
    await ready; const H = await ts('supabase/functions/page-import/handler.ts');
    const A = UGC + 'abc/t1.jpeg', none = w => assert.equal(w.rates.length + w.pic.calls.length + w.puts.length + w.page.length + w.logs.length, 0);
    /* no session, an anonymous (guest) session, somebody unknown: 401 before anything is counted, read or stored */
    for (const auth of ['', 'guest', 'someone-else']) { const w = world({ [A]: { body: JPG() } }), res = await post(H, w, { pics: [A] }, auth); assert.equal(res.status, 401, auth); assert.deepEqual(await res.json(), { ok: false, why: 'signin' }); none(w); }
    { const w = world({ [A]: { body: JPG() } }), res = await post(H, w, { pics: [A] }, 'odd'); assert.equal(res.status, 401, 'a member id that is not an id never becomes a folder'); none(w); }
    /* more than 24: refused whole, nothing counted, nobody asked */
    { const w = world({}), res = await post(H, w, { pics: Array.from({ length: 25 }, (_, i) => UGC + 'p' + i + '.jpg') }, 'me'); assert.equal(res.status, 400); assert.deepEqual(await res.json(), { ok: false, why: 'many' }); none(w); assert.equal(H.STATUS.many, 400); }
    /* not a list of addresses */
    for (const body of ['{"pics":"' + A + '"}', '{"pics":{}}', '{"pics":[]}', '{"pics":null}', '{"pics":[5]}', '{"pics":["' + A + '",null]}', '{"pics":[["' + A + '"]]}', '{"pics":', JSON.stringify({ pics: [A], pad: 'x'.repeat(14000) })]) {
        const w = world({ [A]: { body: JPG() } }), res = await post(H, w, body, 'me'); assert.equal(res.status, 400, body.slice(0, 30)); assert.deepEqual(await res.json(), { ok: false, why: 'body' }); none(w);
    }
    { const w = world({}), res = await post(H, w, { pics: Array.from({ length: 24 }, (_, i) => UGC + 'p' + i + '-' + 'a'.repeat(440) + '.jpg') }, 'me'); assert.equal(res.status, 200, '24 long addresses fit into one call'); assert.equal((await res.json()).pics.length, 24); }
    /* nothing but addresses we do not read: answered one by one, costs nothing, reaches nobody */
    { const bad = BAD.filter(v => typeof v === 'string').slice(0, 24), w = world({}), res = await post(H, w, { pics: bad }, 'me'), j = await res.json();
        assert.equal(res.status, 200); assert.equal(j.ok, true); assert.deepEqual(j.pics.map(p => p.why), bad.map(() => 'link')); assert.deepEqual(j.pics.map(p => p.from), bad.map(v => v.slice(0, 500))); none(w); }
    /* mixed: the listed one is read, the others are not asked at all */
    { const w = world({ [A]: { body: JPG() } }), res = await post(H, w, { pics: ['https://evil.example/a.jpg', A, 'http://169.254.169.254/latest', 'https://ugc.production.linktr.ee.evil.example/a.jpg'] }, 'me'), j = await res.json();
        assert.deepEqual(j.pics.map(p => p.why || 'ok'), ['link', 'ok', 'link', 'link']); assert.deepEqual(w.pic.calls.map(c => c.url), [A]); assert.equal(w.rates.length, 1); assert.equal(w.page.length, 0, 'the page fetch is not used by this action'); }
    /* the first action still answers as before, now with the places of the pictures */
    { const w = world({}); w.io.fetch = async () => new Response(read('tests/fixtures/page-import/linktree.html'), { status: 200, headers: { 'content-type': 'text/html' } });
        const res = await post(H, w, { url: 'linktr.ee/lena.cooks' }, 'me'), j = await res.json(); assert.equal(j.ok, true); assert.equal(j.avatar, UGC + 'abc/pic.jpeg'); assert.equal(j.picsSkipped, 0); assert.equal(j.links.filter(l => l.pic).length, 1); assert.equal(w.pic.calls.length + w.puts.length, 0, 'reading a page copies nothing'); }
    { const w = world({}), res = await post(H, w, { pics: [A] }, 'me', 'PUT'); assert.equal(res.status, 405); none(w); }
});

test('the second action: only real pictures are stored, under the caller\'s own folder, named by their bytes', async () => {
    await ready; const H = await ts('supabase/functions/page-import/handler.ts');
    const a = n => UGC + 'abc/' + n, sqlRule = new RegExp(/regexp_match\(e->>'p',\s*'([^']+)'\)/.exec(read('supabase/tx/page_kit_pics_20261225.sql'))[1]);
    const table = { [a('one.jpeg')]: { body: JPG() }, [a('two.png')]: { body: PNG(900), headers: { 'content-type': 'image/png' } }, [a('three')]: { body: WEBP(700), headers: { 'content-type': 'text/plain' } },
        [a('svg.jpg')]: { body: SVG, headers: { 'content-type': 'image/jpeg' } }, [a('svg.svg')]: { body: SVG, headers: { 'content-type': 'image/svg+xml' } }, [a('page.png')]: { body: HTML, headers: { 'content-type': 'image/png' } }, [a('anim.gif')]: { body: GIF, headers: { 'content-type': 'image/gif' } },
        [a('huge.jpg')]: { body: JPG(1500001) }, [a('claims-huge.jpg')]: { body: JPG(), headers: { 'content-type': 'image/jpeg', 'content-length': '99999999' } },
        [a('moved.jpg')]: { status: 302, headers: { location: a('one.jpeg') } }, [a('away.jpg')]: { status: 301, headers: { location: 'https://evil.example/x.jpg' } }, [a('broken.jpg')]: { status: 500 }, [a('down.jpg')]: { throws: true } };
    const list = ['one.jpeg', 'two.png', 'three', 'svg.jpg', 'svg.svg', 'page.png', 'anim.gif', 'huge.jpg', 'claims-huge.jpg', 'moved.jpg', 'away.jpg', 'broken.jpg', 'down.jpg', 'gone.jpg', 'one.jpeg'].map(a);
    const w = world(table), res = await post(H, w, { pics: list }, 'me'), j = await res.json();
    assert.equal(res.status, 200); assert.equal(res.headers.get('cache-control'), 'no-store'); assert.equal(res.headers.get('access-control-allow-origin'), 'https://www.lowispike.com');
    assert.deepEqual(Object.keys(j), ['ok', 'pics']); assert.equal(j.pics.length, list.length); assert.deepEqual(j.pics.map(p => p.from), list, 'one answer per address, in the order sent');
    for (const p of j.pics) assert.deepEqual(Object.keys(p), p.to ? ['from', 'to'] : ['from', 'why'], 'an address and ours, or an address and a short why: never a byte of what was read');
    const good = [['jpg', JPG(), 'image/jpeg'], ['png', PNG(900), 'image/png'], ['webp', WEBP(700), 'image/webp']];
    good.forEach(([ext, bytes], i) => { assert.equal(j.pics[i].to, BASE + U + '/link-' + sha20(bytes) + '.' + ext); assert.match(j.pics[i].to, sqlRule, 'exactly what page_kit_clean accepts as p'); assert.equal(sqlRule.exec(j.pics[i].to)[1], U); });
    assert.deepEqual(j.pics.slice(3).map(p => p.why || 'ok'), ['type', 'type', 'type', 'type', 'big', 'big', 'redirect', 'redirect', 'fetch', 'fetch', 'notfound', 'ok']);
    assert.equal(j.pics[14].to, j.pics[0].to, 'the same address twice is one picture');
    /* what reached our storage: the three real pictures, once each, the caller's folder, the type of the bytes (four are read at a
       time, so the order they arrive in is not fixed) */
    assert.deepEqual(w.puts.map(p => [p.p, p.type]).sort(), good.map(([ext, bytes, type]) => [U + '/link-' + sha20(bytes) + '.' + ext, type]).sort());
    for (const [ext, bytes] of good) assert.deepEqual(w.puts.find(p => p.p.endsWith('.' + ext)).bytes, Buffer.from(bytes), 'the bytes unchanged');
    for (const p of w.puts) assert.match(p.p, /^00000000-0000-4000-8000-00000000c0c0\/link-[0-9a-f]{20}\.(jpg|png|webp)$/);
    /* who was asked: each listed address once, a redirect's target never */
    assert.deepEqual(w.pic.calls.map(c => c.url).sort(), [...new Set(list)].sort()); assert.ok(!w.pic.calls.some(c => /evil/.test(c.url)));
    for (const c of w.pic.calls) { assert.equal(c.init.redirect, 'manual'); assert.equal(c.init.credentials, 'omit'); assert.deepEqual(Object.keys(c.init.headers).sort(), ['Accept', 'User-Agent']); }
    /* one call = one take of the bring-over's own counter; and not one line is logged */
    assert.deepEqual(w.rates, [{ bucket: 'page-import:2026-12-25T10', subject: U, max: 10, global: 600 }]); assert.deepEqual(w.logs, []); assert.equal(w.page.length, 0);
    /* another member gets her own folder for the same picture; the name is the same because the bytes are */
    { const w2 = world(table), j2 = await (await post(H, w2, { pics: [a('one.jpeg')] }, 'other')).json(); assert.equal(j2.pics[0].to, BASE + U2 + '/link-' + sha20(JPG()) + '.jpg'); assert.deepEqual(w2.puts.map(p => p.p), [U2 + '/link-' + sha20(JPG()) + '.jpg']); }
    /* over the limit: 429, nobody asked, nothing stored */
    { const w3 = world(table, { over: true }), r3 = await post(H, w3, { pics: [a('one.jpeg')] }, 'me'); assert.equal(r3.status, 429); assert.deepEqual(await r3.json(), { ok: false, why: 'limit' }); assert.equal(w3.pic.calls.length + w3.puts.length, 0); assert.equal(w3.rates.length, 1); }
    /* our storage says no, or breaks: said in a word, the call goes on */
    for (const o of [{ putFails: true }, { putThrows: true }]) { const w4 = world(table, o), j4 = await (await post(H, w4, { pics: [a('one.jpeg'), a('two.png')] }, 'me')).json(); assert.deepEqual(j4, { ok: true, pics: [{ from: a('one.jpeg'), why: 'store' }, { from: a('two.png'), why: 'store' }] }); assert.deepEqual(w4.logs, []); }
});

test('the second action: four at a time, 20 seconds in all, and what did not finish is "slow"', async () => {
    await ready; const H = await ts('supabase/functions/page-import/handler.ts');
    const list = Array.from({ length: 24 }, (_, i) => UGC + 'p' + i + '.jpg');
    /* 24 pictures: never more than four requests in the air */
    let w = world(() => ({ wait: 8, body: JPG() })), got = await quiet(w, () => H.pics(list, U, w.io));
    assert.equal(w.pic.most(), 4); assert.equal(w.pic.calls.length, 24); assert.ok(got.every(p => p.to)); assert.equal(w.puts.length, 24);
    w = world(() => ({ body: JPG() })); await quiet(w, () => H.pics(list.slice(0, 2), U, w.io)); assert.ok(w.pic.most() <= 2);
    /* one picture that never answers costs its own time only */
    w = world(url => (url === list[0] ? { hang: true } : { body: JPG() })); let t0 = Date.now(); got = await quiet(w, () => H.pics(list.slice(0, 3), U, w.io, { ms: 60 }));
    assert.deepEqual(got.map(p => p.why || 'ok'), ['slow', 'ok', 'ok']); assert.ok(Date.now() - t0 < 1500);
    /* the whole call has one clock: when it is over, the rest is "slow" and is not even asked */
    w = world(() => ({ wait: 100, body: JPG() })); t0 = Date.now(); got = await quiet(w, () => H.pics(list, U, w.io, { ms: 1000, total: 350 }));
    assert.equal(got.length, 24); assert.ok(got.slice(0, 4).every(p => p.to), 'the first four finished'); assert.ok(got.slice(16).every(p => p.why === 'slow'), 'the last ones did not'); assert.ok(got.every(p => p.to || p.why === 'slow'));
    assert.ok(w.pic.calls.length < 24, 'not all were asked (' + w.pic.calls.length + ')'); assert.ok(Date.now() - t0 < 1500); assert.equal(w.puts.length, got.filter(p => p.to).length);
    /* everything hangs: the call still ends in time */
    w = world(() => ({ hang: true })); t0 = Date.now(); got = await quiet(w, () => H.pics(list, U, w.io, { ms: 5000, total: 120 })); assert.ok(got.every(p => p.why === 'slow')); assert.ok(Date.now() - t0 < 1500); assert.equal(w.puts.length, 0);
    /* our own storage hangs: the same clock ends it */
    w = world(() => ({ body: JPG() }), { putHangs: true }); t0 = Date.now(); got = await quiet(w, () => H.pics(list.slice(0, 2), U, w.io, { total: 120 })); assert.deepEqual(got.map(p => p.why), ['slow', 'slow']); assert.ok(Date.now() - t0 < 1500);
    /* called with something that is not a member id, nothing is asked and nothing stored */
    w = world(() => ({ body: JPG() })); got = await quiet(w, () => H.pics(list.slice(0, 2), '../' + U2, w.io)); assert.deepEqual(got.map(p => p.why), ['link', 'link']); assert.equal(w.pic.calls.length + w.puts.length, 0);
    assert.deepEqual(w.logs, []);
});

test('index.ts: the one write goes to the caller\'s folder only; the header says what is read, what is stored and why it is no open door', () => {
    const idx = read('supabase/functions/page-import/index.ts'), h = read('supabase/functions/page-import/handler.ts'), core = read('supabase/functions/page-import/core.ts');
    assert.ok(!/console\.(log|info|warn|error|debug|trace)/.test(idx + h + core), 'nothing is logged');
    assert.ok(idx.includes('pic: (url, init) => fetch(url, init),'));
    /* the write: service role, the path and the type checked once more, upsert, cached for a year */
    const put = idx.slice(idx.indexOf('async put(path, bytes, type) {'), idx.indexOf('Deno.serve('));
    assert.ok(put.includes('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\/link-[0-9a-f]{20}\\.(jpg|png|webp)$/i.exec(path)'));
    assert.ok(put.includes('type !== ({ jpg: "image/jpeg", png: "image/png", webp: "image/webp" }'));
    assert.ok(put.includes('fetch(URL0 + "/storage/v1/object/media/" + path, { method: "POST"') && put.includes('"Content-Type": type') && put.includes('"x-upsert": "true"') && put.includes('"cache-control": "max-age=31536000"') && put.includes('Authorization: "Bearer " + SERVICE'));
    assert.equal((idx + h).split('storage/v1/object/media/').length, 2, 'one write, one bucket');
    assert.ok(!/svg|gif/i.test(put) && !/image\/\*/.test(idx + h + core), 'no other kind of file');
    /* the handler builds the name from the member id and the hash, never from the request */
    assert.ok(h.includes('const path = uid + "/link-" + hex(await crypto.subtle.digest("SHA-256", r.bytes as unknown as BufferSource)).slice(0, 20) + "." + r.ext;'));
    assert.ok(h.includes('const r = (await fetchPic(u, io.pic, { ms, max: o && o.max })) as Pic;') && h.includes('u: UID.test(uid) ? (picUrl(from, "") as string) : ""'), 'checked again on the server');
    assert.ok(h.includes('if (list.length > LIM.pics) return out({ ok: false, why: "many" });') && h.includes('Math.min(LIM.picsAtOnce, todo.length)'));
    assert.equal((h.match(/io\.rate\("page-import:" \+ hour, me\.id, LIM\.perHour, LIM\.allPerHour\)/g) || []).length, 2, 'both actions take from the same counter');
    assert.deepEqual([...new Set((idx + h + core).match(/Deno\.env\.get\("[A-Z_]+"\)/g))].sort(), ['Deno.env.get("SUPABASE_ANON_KEY")', 'Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")', 'Deno.env.get("SUPABASE_URL")'], 'no new secret');
    const head = idx.slice(0, idx.indexOf('import { handle }'));
    for (const s of ['POST {pics: [address, ...]}', '{ok:true, pics:[{from, to} | {from, why}]}', 'What it reads:', 'What it stores:', 'Why this is neither a general fetcher nor an upload of arbitrary files:', 'NOT yet confirmed against a live page',
        'redirect: "manual"', '1.5 MB', '5 seconds', 'at most 4 at a time and 20 seconds', 'by their first bytes', 'never SVG', 'link-<first 20 hex of', 'upsert', 'no log line', 'the caller chooses neither folder', 'one call = one take'])
        assert.ok(head.includes(s), 'the header says: ' + s);
});

test('SQL: a link keeps p (its picture in the person\'s own folder of our storage) and g (a label of at most 16); nothing else changes', () => {
    const sql = read('supabase/tx/page_kit_pics_20261225.sql'), old = read('supabase/tx/page_kit_20261224.sql');
    const code = s => s.split('\n').filter(l => !/^\s*--/.test(l)).join('\n');
    /* the two rules */
    assert.ok(sql.includes("s := public.page_kit_txt(e->'g', 16, key || '.g');\n      if s is not null then g := g || jsonb_build_object('g', s); end if;"), 'g: text, 16, the same text rule as every other string');
    const rule = k => { const m = new RegExp("regexp_match\\(e->>'" + k + "',\\s*'([^']+)'\\) else null end;\\s*if mm is null or p_uid is null or mm\\[1\\] <> p_uid::text then perform public\\.page_kit_fail\\(key \\|\\| '\\." + k + "', 'photo'\\); end if;").exec(sql); assert.ok(m, k + ' rule'); return m[1]; };
    assert.equal(rule('p'), '^https://vnfwmifmsfecascwaody\\.supabase\\.co/storage/v1/object/public/media/([A-Za-z0-9_-]{6,64})/link-[A-Za-z0-9_-]{4,80}\\.(?:jpe?g|webp|png)$');
    assert.equal(rule('p'), rule('m').replace('/meal-', '/link-'), 'the same folder rule as the meal photo: the folder is the member id, compared with the caller');
    assert.ok(sql.includes("g := (g - 'm') || jsonb_build_object('p', e->>'p');"), 'both sent: p is kept');
    const P = new RegExp(rule('p')), mine = I.PIC_BASE + U + '/link-';
    for (const v of [mine + '0123456789abcdef0123.jpg', mine + 'abcd.jpeg', mine + 'ab_cd-12.webp', mine + 'x'.repeat(80) + '.png']) { assert.match(v, P); assert.equal(P.exec(v)[1], U); }
    for (const v of [mine + '0123456789abcdef0123.svg', mine + '0123456789abcdef0123.gif', mine + '0123456789abcdef0123.jpg?x=1', mine + '0123456789abcdef0123.jpg#x', mine + 'abc.jpg', mine + 'x'.repeat(81) + '.png', I.PIC_BASE + U + '/meal-abcd1234.jpg', I.PIC_BASE + U + '/x/link-abcd1234.jpg',
        I.PIC_BASE + U + '/../' + U2 + '/link-abcd1234.jpg', I.PIC_BASE + 'link-abcd1234.jpg', mine.replace('https:', 'http:') + 'abcd1234.jpg', 'https://lena-kocht.example/storage/v1/object/public/media/' + U + '/link-abcd1234.jpg',
        'https://vnfwmifmsfecascwaodyXsupabase.co/storage/v1/object/public/media/' + U + '/link-abcd1234.jpg', mine + 'abcd1234.jpg\n', ' ' + mine + 'abcd1234.jpg', UGC + 'abc/t1.jpeg']) assert.ok(!P.test(v), v);
    /* the function is the 24 Dec 2026 one, line for line, plus the two blocks */
    const fn = s => /create or replace function public\.page_kit_clean\(k jsonb, p_uid uuid\)[\s\S]*?\nend \$\$;\nrevoke all on function public\.page_kit_clean\(jsonb, uuid\) from public, anon, authenticated;\n/.exec(s)[0];
    const was = fn(old).split('\n'), now = fn(sql).split('\n'), added = []; let i = 0;
    for (const line of now) { if (line === was[i]) i++; else added.push(line); }
    assert.equal(i, was.length, 'every line of the old function is still there, in its order');
    assert.equal(added.length, 11); assert.equal(added.filter(l => /^\s*-- 25 Dec 2026: /.test(l)).length, 2, 'both blocks carry their date');
    assert.ok(added.every(l => /^\s*--/.test(l) || /e->'[pg]'|e->>'p'|'\^https:\/\/vnfw|key \|\| '\.p'|jsonb_build_object\('[pg]'|^\s*end if;$/.test(l)), added.join('\n'));
    /* create or replace only: no table, no row, no grant; nothing for a guest */
    const c = code(sql);
    assert.deepEqual(c.split('\n').filter(l => /^(create|revoke|notify|grant|alter|drop|insert|update|delete|truncate|select|do|comment|set)\b/.test(l)).map(l => l.split(' ')[0]), ['create', 'revoke', 'notify'], 'three statements');
    assert.match(c, /^create or replace function public\.page_kit_clean\(k jsonb, p_uid uuid\)\n/m);
    assert.ok(!/\b(grant|create table|create policy|alter|drop|insert|update|delete|truncate)\b/i.test(c));
    assert.ok(!/\banon\b/.test(c.replace('revoke all on function public.page_kit_clean(jsonb, uuid) from public, anon, authenticated;', '')), 'anon appears only where its rights are taken away');
    assert.match(sql, /language plpgsql immutable set search_path = '' as \$\$/); assert.ok(sql.includes('Safe to run twice: create or replace only.')); assert.ok(sql.includes('Run AFTER supabase/tx/page_kit_20261224.sql'));
    assert.ok(!/create or replace function public\.(page_kit_set|page_kit_me|page_kit_of|public_page|page_kit_txt|page_kit_url|page_kit_fail)\(/.test(sql), 'only page_kit_clean is replaced');
    const defs = fs.readdirSync(path.join(root, 'supabase/tx')).filter(f => /\.sql$/.test(f) && /create or replace function public\.page_kit_clean\(/.test(read('supabase/tx/' + f)));
    /* changed 25 Dec 2026 ("a link can open like a box"): page_kit_box_20261225.sql is the newest definition (this file's, line for line, plus c;
       tests/page-box-20261225.test.cjs compares the two) */
    assert.deepEqual(defs.sort(), ['page_kit_20261224.sql', 'page_kit_box_20261225.sql', 'page_kit_order_20261225.sql', 'page_kit_pics_20261225.sql'], 'another file redefines page_kit_clean: start from the newest one');
    /* the check file: read-only, a made-up member, the cases the lead asked for */
    const chk = read('supabase/tx/page_kit_pics_check_20261225.sql'), cc = code(chk);
    assert.ok(!/\b(grant|revoke|create|alter|drop|insert|update|delete|truncate|notify)\b/i.test(cc), 'the check changes nothing');
    assert.match(cc.trim(), /^do \$\$[\s\S]*end \$\$;\nselect [\s\S]*;$/); assert.equal((cc.match(/set_config\(/g) || []).length, 1); assert.ok(cc.includes("set_config('lowi.page_kit_pics_check', r::text, false)"), 'its answers live in a session setting, not in a table');
    assert.ok(chk.includes("'00000000-0000-4000-8000-0000000025c5'") && chk.includes('made up'));
    for (const n of ['own_folder_kept', 'label_of_16_kept', 'picture_wins_over_meal_photo', 'meal_photo_alone_kept', 'foreign_folder_refused', 'foreign_host_refused', 'other_file_kind_refused', 'meal_name_as_picture_refused', 'query_string_refused', 'label_of_17_refused',
        'live_rule_is_the_new_one', 'guests_cannot_call_the_rule', 'members_cannot_call_the_rule_directly', 'guests_cannot_save', 'nothing_was_stored']) assert.ok(new RegExp('as ' + n + '[,\\n]').test(chk), n);
    assert.equal(Array.from('Seventeen letters').length, 17); assert.equal(Array.from('Sixteen letters!').length, 16); assert.ok(chk.includes("'Seventeen letters', 'page_kit|links.0.g|long'") && chk.includes("'Sixteen letters!'"));
    assert.ok(!/linktr|ugc\.production/.test(sql + chk), 'the database rule knows only our own storage');
});

test('the papers and the fixtures: written down, made-up people only, no file ends with a blank line', () => {
    const dec = read('DECISIONS.md'), dc = read('DATA_CONTRACTS.md'), tk = read('TICKETS.md'), te = read('TESTING.md');
    assert.ok(dec.includes("## 25 Dec 2026: a link's picture comes over and lives in our storage"));
    const d = dec.slice(dec.indexOf("## 25 Dec 2026: a link's picture comes over and lives in our storage")).split('\n## ')[0];
    for (const s of ['ugc.production.linktr.ee', 'has not been confirmed against a live page yet', '1.5 MB', 'at most 24 addresses', 'JPEG, PNG or WebP', 'Never SVG', 'link-<first 20 hex of the SHA-256 of the bytes>', 'Copied, never hot-linked', 'page_kit_pics_20261225.sql', 'separate steps', 'picsSkipped', 'follows no redirect', 'one call = one take']) assert.ok(d.includes(s), 'DECISIONS: ' + s);
    for (const s of ['page_kit_pics_20261225.sql', '`p`', '`g`', '{pics: [address, ...]}', '`many`', '`store`', 'picsSkipped', 'PIC_HOSTS']) assert.ok(dc.includes(s), 'DATA_CONTRACTS: ' + s);
    assert.ok(te.includes('tests/page-pics-20261225.test.cjs')); assert.ok(tk.includes('LS-PAGE-PICS') && tk.includes('page_kit_pics_check_20261225.sql') && tk.includes('page-kit-core.js'));
    const mine = ['tests/page-pics-20261225.test.cjs', 'supabase/tx/page_kit_pics_20261225.sql', 'supabase/tx/page_kit_pics_check_20261225.sql', 'supabase/functions/page-import/index.ts', 'supabase/functions/page-import/handler.ts', 'page-import-core.js', 'DECISIONS.md', 'DATA_CONTRACTS.md', 'TESTING.md', 'TICKETS.md'];
    for (const f of mine) { const s = read(f); assert.ok(!/\n\s*\n$/.test(s) && !/\n\n$/.test(s), f + ' ends with a blank line'); }
    /* hosts named in the server files: .example, the other service's own, our own project and the app's own origins */
    for (const f of mine.slice(1, 6)) for (const m of read(f).matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) assert.ok(/\.example$|^(www\.|ugc\.production\.)?linktr\.ee$|^beacons\.ai$|^vnfwmifmsfecascwaody\.supabase\.co$|^therealetm\.github\.io$/i.test(m[1]), f + ': ' + m[1]);
});
