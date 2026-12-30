'use strict';
/* 25 Dec 2026, Creator pages: the owner prepares a finished page in a real account and hands the account over
   (DECISIONS.md "the owner prepares a creator's page and hands it over"; supabase/functions/creator-prep, supabase/tx/creator_prep_20261225.sql,
   creator-prep-core.js, creator-prep.js, claim/). The owner: "I should be able to just simply sign in with her username and a password
   that you just make me ... Just link to claim in general, because I'm personally sending it to the individual", and
   "I want to do the least things I have to do possible".
   These tests pin the server's every path with stand-ins for the table, the admin API, the counter, the other page and our storage
   (no network, no project), the SQL text, and the client's rules and words. Fixture people only (Lena, lena@lena-kocht.example). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const C = require('../creator-prep-core.js'), K = require('../page-kit-core.js'), G = require('../page-guide-core.js'), IMP = require('../page-import-core.js');
const loaded = import(pathToFileURL(path.join(root, 'supabase/functions/creator-prep/handler.ts')).href).then(m => new Promise(r => setTimeout(() => r(m), 60)));

const OWNER = '00000000-0000-4000-8000-00000000000a', MEMBER = '00000000-0000-4000-8000-0000000000b0', GUEST = '00000000-0000-4000-8000-0000000000c0';
const FN = 'https://x.example/functions/v1/creator-prep';
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const PW = /^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){4}$/;
const PNG = n => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, n, 2, 3, 4]);
const PICHOST = 'https://ugc.production.linktr.ee/';
/* a Linktree page as the other service serves it: a button that is only a network account, a shop link, an Impressum, a podcast
   player, a plain link, each with a picture on that service's own picture host; no sentence of the person's own */
const TREE = o => '<html><head><meta name="description" content="Linktree. Make your link do more."></head><body><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: Object.assign({
    account: { description: 'Linktree. Make your link do more.', profilePictureUrl: PICHOST + 'me.png' },
    links: [
        { title: 'Instagram', url: 'https://www.instagram.com/lena.kocht', thumbnail: PICHOST + 'a.png' },
        { title: 'My pans, 10% off', url: 'https://www.amazon.de/shop/lenakocht?tag=lena-21', thumbnail: PICHOST + 'b.png' },
        { title: 'Impressum', url: 'https://lena-kocht.example/impressum' },
        { title: 'Open original link', url: 'https://podcasts.apple.com/de/podcast/lena-kocht/id123', thumbnail: PICHOST + 'c.png' },
        { title: 'Newsletter', url: 'https://lena-kocht.example/news', thumbnail: 'https://evil.example/x.png' },
        { title: 'All recipes', url: 'https://lena-kocht.example/rezepte', thumbnail: PICHOST + 'broken.png' }
    ],
    socialLinks: [{ type: 'TIKTOK', url: 'https://www.tiktok.com/@lena.kocht' }, { type: 'EMAIL_ADDRESS', url: 'mailto:hallo@lena-kocht.example' }]
}, o || {}) } }) + '</script></body></html>';

/* a stand-in for everything the function touches. Every call that would reach the admin API, the table or the counter is written down. */
function world() {
    let n = 0;
    const w = {
        now: Date.UTC(2026, 11, 25, 10, 0, 0), rows: [], users: {}, admin: [], ended: [], rate: [], rateOk: () => true, asked: [], ownerAsked: [], insertOk: true, handOk: true,
        sessions: { 'tok-owner': { id: OWNER, anon: false }, 'tok-member': { id: MEMBER, anon: false }, 'tok-guest': { id: GUEST, anon: true } },
        pages: {}, profiles: {}, kits: {}, pageCalls: [], pageOk: true, fetched: [], picked: [], stored: {}, tree: () => new Response(TREE(), { status: 200, headers: { 'content-type': 'text/html' } })
    };
    w.users[MEMBER] = { id: MEMBER, email: 'mia@mia-backt.example', password: 'her-own-password', prep: false };
    w.users[OWNER] = { id: OWNER, email: 'owner@owner.example', password: 'owner-password', prep: false };
    w.profiles[MEMBER] = { name: 'Mia' };
    const copy = r => (r ? Object.assign({}, r) : null);
    const bearer = req => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    w.io = {
        now: () => w.now,
        random: k => new Uint8Array(crypto.randomBytes(k)),
        user: async req => { w.asked.push(req.headers.get('authorization') || ''); return w.sessions[bearer(req)] || null; },
        isOwner: async req => { w.ownerAsked.push(req.headers.get('authorization') || ''); const s = w.sessions[bearer(req)]; return !!s && !s.anon && s.id === OWNER; },
        rate: async (bucket, subject, max, global) => { w.rate.push({ bucket, subject, max, global }); return w.rateOk(bucket, subject, w.rate.length); },
        db: {
            all: async () => w.rows.map(copy).reverse(),
            find: async (by, value) => copy(w.rows.find(r => r[by] === value)),
            insert: async row => { if (!w.insertOk || w.rows.some(r => r.user_id === row.user_id || r.username === row.username)) return false; w.rows.push(Object.assign({ created_at: new Date(w.now).toISOString(), claim_hash: null, claim_lock: null, handed_at: null }, row)); return true; },
            setLink: async (id, hash) => { const r = w.rows.find(x => x.user_id === id && !x.handed_at); if (!r) return null; r.claim_hash = hash; r.claim_lock = null; return copy(r); },
            lock: async (by, value, lock, stale) => { const r = w.rows.find(x => x[by] === value && !x.handed_at && (!x.claim_lock || x.claim_lock < stale)); if (!r) return null; r.claim_lock = lock; return copy(r); },
            unlock: async (id, lock) => { const r = w.rows.find(x => x.user_id === id && !x.handed_at && x.claim_lock === lock); if (r) r.claim_lock = null; },
            hand: async (id, at) => { if (!w.handOk) throw new Error('db'); const r = w.rows.find(x => x.user_id === id && !x.handed_at); if (!r) return null; r.handed_at = at; r.claim_hash = null; r.claim_lock = null; return copy(r); }
        },
        admin: {
            create: async (email, password, label) => { w.admin.push(['create', email]); if (Object.values(w.users).some(u => u.email === email)) return 'taken'; const id = '00000000-0000-4000-8000-' + String(++n).padStart(12, '0'); w.users[id] = { id, email, password, prep: true, label }; return { id }; },
            get: async id => { w.admin.push(['get', id]); const u = w.users[id]; return u ? { id: u.id, email: u.email, prep: u.prep } : null; },
            update: async (id, c) => { w.admin.push(['update', id, Object.keys(c).sort().join(',')]); const u = w.users[id]; if (!u) return 'fail'; if (c.email && Object.values(w.users).some(x => x.id !== id && x.email === c.email)) return 'taken'; u.password = c.password; if (c.email) u.email = c.email; if (c.handed) u.prep = false; return 'ok'; },
            remove: async id => { w.admin.push(['remove', id]); if (!w.users[id]) return false; delete w.users[id]; w.rows = w.rows.filter(r => r.user_id !== id); return true; }
        },
        endSessions: async id => { w.ended.push(id); return true; },
        pages: async ids => { const o = {}; ids.forEach(i => { if (w.pages[i]) o[i] = w.pages[i]; }); return o; },
        /* the SQL helper creator_prep_page, by its own rules: a listed account that is not handed over; the profiles row once;
           a kit only through the kit's own check for THAT account (page-kit-core.js clean holds the rules of page_kit_clean) */
        page: async (id, name, kit) => {
            w.pageCalls.push([id, name, kit === null ? null : JSON.parse(JSON.stringify(kit))]);
            if (!w.pageOk) return { ok: false, why: 'fail' };
            if (!w.rows.some(r => r.user_id === id && !r.handed_at)) return { ok: false, why: 'no' };
            if (!w.profiles[id]) w.profiles[id] = { name };
            if (kit === null) return { ok: true };
            if (w.profiles[id].test) return { ok: false, why: 'notallowed' };
            const c = K.clean(kit, { uid: id }); if (!c.ok || c.errors.length) return { ok: false, why: (c.errors[0] || {}).why || 'shape' };
            w.kits[id] = c.kit; return { ok: true, kit: JSON.parse(JSON.stringify(c.kit)) };
        },
        fetch: async (url, init) => { w.fetched.push([url, init && init.redirect]); return w.tree(url); },
        pic: async (url, init) => { w.picked.push([url, init && init.redirect]); if (/broken/.test(url)) return new Response('<svg/>', { status: 200 }); return new Response(PNG(url.charCodeAt(url.length - 5)), { status: 200, headers: { 'content-type': 'image/png' } }); },
        put: async (p, bytes, type) => { w.stored[p] = [bytes.length, type]; return true; }
    };
    return w;
}
async function ask(w, body, tok, o) {
    const { handle } = await loaded;
    const headers = Object.assign({ 'Content-Type': 'application/json', origin: 'https://lowispike.com', 'x-forwarded-for': '203.0.113.7' }, tok ? { authorization: 'Bearer ' + tok } : {}, (o && o.headers) || {});
    const res = await handle(new Request(FN, { method: (o && o.method) || 'POST', headers, body: (o && o.method) === 'GET' || (o && o.method) === 'OPTIONS' ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), w.io);
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (e) { json = null; }
    return { status: res.status, json, text, headers: res.headers };
}
const make = async (w, label, username, linktree) => (await ask(w, Object.assign({ action: 'create', label: label || 'Lena', username: username || 'lena.kocht' }, linktree ? { linktree } : {}), 'tok-owner')).json;
const tokenOf = link => link.split('#t=')[1];
const writes = w => w.admin.filter(a => a[0] !== 'get');

test('the handler logs nothing, in the code and when it runs', async () => {
    const h = read('supabase/functions/creator-prep/handler.ts'), i = read('supabase/functions/creator-prep/index.ts');
    assert.ok(!/console\s*\./.test(h), 'handler.ts has no console call');
    assert.ok(!/console\s*\./.test(i), 'index.ts has no console call');
    const w = world(), seen = [], keep = {};
    for (const k of ['log', 'info', 'warn', 'error', 'debug']) { keep[k] = console[k]; console[k] = (...a) => seen.push(a.join(' ')); }
    try {
        const made = await make(w, 'Lena', 'lena.kocht', 'linktr.ee/lena'); const link = (await ask(w, { action: 'handover', id: made.id }, 'tok-owner')).json.link;
        await ask(w, { action: 'peek', t: tokenOf(link) }); await ask(w, { action: 'claim', t: tokenOf(link), email: 'lena@lena-kocht.example', password: 'my-own-secret-9' });
        await ask(w, { action: 'list' }, 'tok-owner'); await ask(w, { action: 'list' }, 'tok-member'); await ask(w, '{not json', 'tok-owner');
    } finally { for (const k of Object.keys(keep)) console[k] = keep[k]; }
    assert.deepEqual(seen.filter(x => !/^\(node:\d+\)/.test(x)), [], 'only node itself may speak (its note about module types)');
});

test('the owner is decided by the database with the caller\'s own token; everyone else gets one and the same refusal', async () => {
    const acts = [{ action: 'list' }, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: 'linktr.ee/lena' }, { action: 'newpass', id: MEMBER }, { action: 'handover', id: MEMBER }, { action: 'cancel', id: MEMBER }, { action: 'remove', id: MEMBER }, { action: 'nonsense' }, { action: 'open', id: MEMBER }];
    const refusals = new Set();
    for (const tok of ['tok-member', 'tok-guest', 'tok-nobody', '']) {
        for (const body of acts) {
            const w = world(), r = await ask(w, body, tok);
            assert.equal(r.status, 403, JSON.stringify(body) + ' ' + tok); refusals.add(r.text);
            assert.deepEqual(w.admin, [], 'nothing asked of the admin API'); assert.equal(w.rows.length, 0); assert.deepEqual(w.rate, [], 'no counter spent on a stranger');
            assert.deepEqual([w.fetched, w.picked, w.pageCalls, Object.keys(w.stored)], [[], [], [], []], 'nothing read, nothing written');
            assert.equal(w.users[MEMBER].password, 'her-own-password');
        }
    }
    assert.deepEqual([...refusals], ['{"ok":false,"why":"no"}'], 'one answer for no token, a guest, a member and an unknown session');
    /* the two questions go out with exactly the token that came in, never with the service role */
    const w = world(); await ask(w, { action: 'list' }, 'tok-owner');
    assert.deepEqual(w.asked, ['Bearer tok-owner']); assert.deepEqual(w.ownerAsked, ['Bearer tok-owner']);
    /* a client flag decides nothing */
    const w2 = world(), r2 = await ask(w2, { action: 'list', owner: true, is_owner: true, role: 'owner', user_id: OWNER }, 'tok-member');
    assert.equal(r2.status, 403);
    const idx = read('supabase/functions/creator-prep/index.ts'), own = idx.slice(idx.indexOf('async isOwner(req)'), idx.indexOf('async rate('));
    assert.match(own, /rpc\/is_app_owner/); assert.match(own, /apikey: ANON, Authorization: auth/); assert.ok(!/SERVICE/.test(own.replace(/\/\/.*$/gm, '')), 'the owner question never uses the service role');
    assert.match(own, /=== true/);
});

test('create: a real account on our placeholder address, a made password returned once, a profiles row, limits', async () => {
    const { DOMAIN, LIM, PW_ABC, makePassword } = await loaded;
    const w = world(), r = await ask(w, { action: 'create', label: '  Lena   Kocht ', username: ' Lena.Kocht ' }, 'tok-owner');
    assert.equal(r.status, 200); assert.deepEqual(Object.keys(r.json).sort(), ['id', 'label', 'links', 'ok', 'password', 'pictures', 'username']);
    assert.equal(r.json.label, 'Lena Kocht'); assert.equal(r.json.username, 'lena.kocht'); assert.match(r.json.password, PW); assert.deepEqual([r.json.links, r.json.pictures], [0, 0]);
    const u = w.users[r.json.id]; assert.equal(u.email, 'lena.kocht@' + DOMAIN); assert.equal(DOMAIN, 'prep.lowispike.com'); assert.equal(u.password, r.json.password); assert.equal(u.prep, true);
    assert.deepEqual(w.rows.map(x => [x.user_id, x.created_by, x.label, x.username, x.claim_hash, x.handed_at]), [[r.json.id, OWNER, 'Lena Kocht', 'lena.kocht', null, null]]);
    assert.ok(!JSON.stringify(w.rows).includes(r.json.password), 'the password is in no row');
    assert.deepEqual(w.rate, [{ bucket: 'prep-create:2026-12-25', subject: OWNER, max: 10, global: 10 }]);
    /* the profiles row is made at once, with the owner's name for the page, and no page is read when no Linktree was given */
    assert.deepEqual(w.pageCalls, [[r.json.id, 'Lena Kocht', null]]); assert.deepEqual(w.profiles[r.json.id], { name: 'Lena Kocht' }); assert.deepEqual([w.fetched, w.picked], [[], []]);
    /* strength: 20 signs from 31, drawn evenly: more than 80 bits; typeable: no sign people mix up */
    assert.equal(PW_ABC.length, 31); assert.ok(!/[ilo01]/.test(PW_ABC)); assert.equal(new Set(PW_ABC).size, 31);
    assert.ok(20 * Math.log2(31) >= 80, 'at least 80 bits');
    const many = new Set(); for (let i = 0; i < 300; i++) { const p = makePassword(k => new Uint8Array(crypto.randomBytes(k))); assert.match(p, PW); many.add(p); } assert.equal(many.size, 300);
    assert.equal(makePassword(k => new Uint8Array(k).fill(0)), 'aaaa-aaaa-aaaa-aaaa-aaaa'); assert.throws(() => makePassword(k => new Uint8Array(k).fill(255)), 'bytes that would be uneven are thrown away, never used');
    /* the same username again: refused before any account is made */
    const before = w.admin.length, again = await ask(w, { action: 'create', label: 'Other', username: 'lena.kocht', linktree: 'linktr.ee/lena' }, 'tok-owner');
    assert.deepEqual(again.json, { ok: false, why: 'taken' }); assert.equal(w.admin.length, before); assert.deepEqual(w.fetched, [], 'and before anything is read');
    /* an address somebody registered by hand: the admin API says so */
    w.users.squat = { id: 'squat', email: 'mia.backt@' + DOMAIN, password: 'x', prep: false };
    assert.deepEqual((await ask(w, { action: 'create', label: 'Mia', username: 'mia.backt' }, 'tok-owner')).json, { ok: false, why: 'taken' }); assert.equal(w.rows.length, 1);
    /* names and usernames that do not fit: nothing is made, no counter is spent */
    const spent = w.rate.length;
    for (const label of ['', '   ', 'x'.repeat(61), 5, null, ['Lena']]) assert.deepEqual((await ask(w, { action: 'create', label, username: 'ok.name' }, 'tok-owner')).json, { ok: false, why: 'name' }, JSON.stringify(label));
    for (const username of ['', 'ab', 'a'.repeat(31), '.lena', 'lena.', 'le..na', 'lena kocht', 'lena@kocht', 'léna', 'lena/kocht', '-lena', 'lena_', 'a.b-', 5, null, {}]) assert.deepEqual((await ask(w, { action: 'create', label: 'Lena', username }, 'tok-owner')).json, { ok: false, why: 'username' }, JSON.stringify(username));
    assert.equal(w.rate.length, spent); assert.equal(w.rows.length, 1);
    for (const username of ['abc', 'a1b', 'lena-kocht', 'lena_kocht.2', 'a'.repeat(30), '123']) { const x = world(); assert.equal((await ask(x, { action: 'create', label: 'L', username }, 'tok-owner')).json.ok, true, username); }
    /* the counter says no: nothing is made */
    const w3 = world(); w3.rateOk = () => false; const r3 = await ask(w3, { action: 'create', label: 'Lena', username: 'lena.kocht' }, 'tok-owner');
    assert.equal(r3.status, 429); assert.deepEqual(r3.json, { ok: false, why: 'limit' }); assert.deepEqual(w3.admin, []); assert.equal(w3.rows.length, 0);
    /* 20 not handed over is the most */
    const w4 = world(); for (let i = 0; i < LIM.open; i++) assert.equal((await make(w4, 'P' + i, 'page' + i)).ok, true);
    assert.deepEqual((await ask(w4, { action: 'create', label: 'One more', username: 'one.more' }, 'tok-owner')).json, { ok: false, why: 'full' });
    w4.rows[0].handed_at = new Date(w4.now).toISOString();
    assert.equal((await ask(w4, { action: 'create', label: 'One more', username: 'one.more' }, 'tok-owner')).json.ok, true, 'a handed-over page no longer counts');
    /* the row could not be written: the account that was made a moment ago goes again, and no password is given out */
    const w5 = world(); w5.insertOk = false; const r5 = await ask(w5, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: 'linktr.ee/lena' }, 'tok-owner');
    assert.deepEqual(r5.json, { ok: false, why: 'fail' }); assert.equal(w5.admin[0][0], 'create'); assert.equal(w5.admin[1][0], 'remove');
    assert.equal(Object.values(w5.users).filter(x => x.prep).length, 0); assert.deepEqual([w5.fetched, w5.pageCalls], [[], []]);
    /* the profiles row could not be made: the account is there all the same (the app makes the row at the first sign-in) */
    const w6 = world(); w6.pageOk = false; const r6 = await ask(w6, { action: 'create', label: 'Lena', username: 'lena.kocht' }, 'tok-owner');
    assert.equal(r6.json.ok, true); assert.ok(!('why' in r6.json));
    /* the account the function makes carries no test mark: only our own two marks, in the part of the account a member cannot write */
    const idx = read('supabase/functions/creator-prep/index.ts'), mk = idx.slice(idx.indexOf('async create(email, password, label)'), idx.indexOf('async get(uid)'));
    assert.match(mk, /user_metadata: \{ name: label \}, app_metadata: \{ lowi_prep: true, lowi_prep_label: label \}/); assert.ok(!/lowi_test|is_anonymous/.test(mk));
});

test('create with a Linktree: the page is read once, filed like the guide with everything ticked, checked for the new account and stored', async () => {
    const { treeOf, LIM } = await loaded;
    const w = world(), r = await ask(w, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: ' linktr.ee/Lena ' }, 'tok-owner');
    assert.equal(r.status, 200); assert.deepEqual(Object.keys(r.json).sort(), ['id', 'label', 'links', 'ok', 'password', 'pictures', 'username']);
    const id = r.json.id, kit = w.kits[id];
    /* the address is built from the checked name, read once, and no redirect is followed */
    assert.deepEqual(w.fetched, [['https://linktr.ee/lena', 'manual']]);
    /* exactly what the app's guide makes of the same page when a person ticks everything (page-guide-core.js found / picAsk / picMap / absorb / finish) */
    const imp = await IMP.run('linktr.ee/lena', 'linktree', async () => new Response(TREE(), { status: 200, headers: { 'content-type': 'text/html' } }));
    const f = G.found(imp, {}), askd = G.picAsk(f.items, {}, v => IMP.picUrl(v, 'linktree'));
    assert.deepEqual(w.picked.map(x => x[0]).sort(), askd.slice().sort(), 'the same pictures are asked for'); assert.ok(w.picked.every(x => x[1] === 'manual'));
    const paths = Object.keys(w.stored), to = {}; let i = 0;
    for (const from of askd) { if (/broken/.test(from)) continue; const bytes = PNG(from.charCodeAt(from.length - 5)); to[from] = IMP.PIC_BASE + id + '/link-' + sha(bytes).slice(0, 20) + '.png'; i++; }
    assert.equal(paths.length, i); for (const p of paths) assert.match(p, new RegExp('^' + id + '/link-[0-9a-f]{20}\\.png$'), 'only into the NEW account\'s folder'); assert.ok(paths.every(p => w.stored[p][1] === 'image/png'));
    const want = K.clean(G.finish(G.absorb({}, f.items, {}, to)), { uid: id }).kit;
    assert.deepEqual(kit, want);
    /* in words: the network accounts are channels, the shop link carries "Ad", the Impressum is the Impressum, the podcast is a podcast */
    assert.equal(kit.social.tiktok, 'https://www.tiktok.com/@lena.kocht'); assert.equal(kit.contact.email, 'hallo@lena-kocht.example');
    assert.deepEqual(kit.legal, { mode: 'link', url: 'https://lena-kocht.example/impressum' });
    const by = Object.fromEntries(kit.links.map(l => [l.t, l]));
    assert.equal(by['My pans, 10% off'].ad, true); assert.match(by['My pans, 10% off'].p, new RegExp('/media/' + id + '/link-'));
    assert.equal(by.Podcast.k, 'podcast'); assert.equal(by.Podcast.u, 'https://podcasts.apple.com/de/podcast/lena-kocht/id123'); assert.ok(!by['Open original link']);
    assert.equal(by.Newsletter.k, 'news'); assert.ok(!by.Newsletter.p, 'a picture on another host is never read'); assert.ok(!w.picked.some(x => /evil/.test(x[0])));
    assert.ok(by['All recipes'] && !by['All recipes'].p, 'a picture that is no picture is left out, the link stays');
    assert.ok(by.Instagram && by.Instagram.p, 'an account that brought a picture stays a button with that picture');
    assert.ok(!('bio' in kit), 'the service\'s slogan is never her sentence'); assert.ok(!JSON.stringify(kit).includes('Make your link'));
    assert.ok(!JSON.stringify(kit).includes('linktr.ee'), 'no picture and no link of the other service is on the page');
    assert.equal(r.json.links, kit.links.length + Object.keys(kit.social).length); assert.equal(r.json.pictures, 3); assert.ok(r.json.links >= 5);
    /* stored only through the check, for the new account: first the profiles row, then the kit */
    assert.deepEqual(w.pageCalls.map(c => [c[0], c[1], c[2] === null]), [[id, 'Lena', true], [id, 'Lena', false]]);
    /* counted: one create, and the import counter once for the page and once for the pictures, on the owner */
    assert.deepEqual(w.rate.map(x => [x.bucket, x.subject, x.max, x.global]), [['prep-create:2026-12-25', OWNER, 10, 10], ['page-import:2026-12-25T10', OWNER, 10, 600], ['page-import:2026-12-25T10', OWNER, 10, 600]]);
    /* which names are read at all: page-import's own rule, and Linktree only */
    for (const ok of ['linktr.ee/lena', 'https://linktr.ee/lena', '@lena', 'lena', 'https://www.linktr.ee/lena.kocht']) assert.equal(treeOf(ok), ok, ok);
    for (const bad of ['https://beacons.ai/lena', 'beacons.ai/lena', 'https://evil.example/lena', 'http://169.254.169.254/', 'linktr.ee/lena/../x', 'linktr.ee/le na', 'x'.repeat(201), 5, {}, ['lena']]) {
        assert.equal(treeOf(bad), '', JSON.stringify(bad));
        const x = world(), a = await ask(x, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: bad }, 'tok-owner');
        assert.deepEqual(a.json, { ok: false, why: 'link' }); assert.deepEqual([x.admin, x.rate, x.fetched, x.rows], [[], [], [], []], 'nothing made, nothing counted, nobody asked');
    }
    for (const none of ['', null, undefined]) { const x = world(), a = await ask(x, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: none }, 'tok-owner'); assert.equal(a.json.ok, true); assert.deepEqual(x.fetched, []); }
    assert.ok(LIM.body >= 2000);
});

test('create with a Linktree that cannot be brought over: the account is made all the same, and one word says why', async () => {
    const go = async (set, linktree) => { const w = world(); set(w); const r = await ask(w, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: linktree || 'linktr.ee/lena' }, 'tok-owner'); return { w, r, id: r.json.id }; };
    const made = x => { assert.equal(x.r.status, 200); assert.equal(x.r.json.ok, true); assert.match(x.r.json.password, PW); assert.equal(x.w.rows.length, 1); assert.deepEqual(x.w.profiles[x.id], { name: 'Lena' }); assert.deepEqual([x.r.json.links, x.r.json.pictures], [0, 0]); assert.ok(!x.w.kits[x.id]); };
    let x = await go(w => { w.tree = () => new Response('gone', { status: 404 }); }); made(x); assert.equal(x.r.json.why, 'notfound');
    x = await go(w => { w.tree = () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }); }); made(x); assert.equal(x.r.json.why, 'empty');
    x = await go(w => { w.tree = () => new Response('', { status: 302, headers: { location: 'https://evil.example/' } }); }); made(x); assert.equal(x.r.json.why, 'redirect'); assert.equal(x.w.fetched.length, 1, 'the redirect is not followed');
    x = await go(w => { w.tree = () => { throw new Error('socket hang up at 10.0.0.1'); }; }); made(x); assert.equal(x.r.json.why, 'fetch'); assert.ok(!/socket|10\.0/.test(x.r.text));
    x = await go(w => { w.tree = () => new Response('oops', { status: 500 }); }); made(x); assert.equal(x.r.json.why, 'fetch');
    /* the import counter is full: the account is made, nobody is asked */
    x = await go(w => { w.rateOk = b => !/^page-import/.test(b); }); made(x); assert.equal(x.r.json.why, 'limit'); assert.deepEqual(x.w.fetched, []);
    /* the counter refuses only the pictures: the links come without them */
    x = await go(w => { w.rateOk = (b, s, n) => n < 3; }); assert.equal(x.r.json.ok, true); assert.ok(x.r.json.links >= 5); assert.equal(x.r.json.pictures, 0); assert.ok(!('why' in x.r.json)); assert.deepEqual(x.w.picked, []); assert.ok(x.w.kits[x.id].links.every(l => !l.p));
    /* our storage takes no picture: the same */
    x = await go(w => { w.io.put = async () => false; }); assert.ok(x.r.json.links >= 5); assert.equal(x.r.json.pictures, 0); assert.ok(x.w.kits[x.id].links.every(l => !l.p));
    /* the profiles row could not be made: nothing is read at all, and it says so */
    x = await go(w => { w.pageOk = false; }); assert.equal(x.r.json.ok, true); assert.equal(x.r.json.why, 'profile'); assert.deepEqual(x.w.fetched, []); assert.deepEqual([x.r.json.links, x.r.json.pictures], [0, 0]);
    /* an account the server would not let have a page (a test mark): nothing is stored, and it says so */
    x = await go(w => { const page = w.io.page; w.io.page = async (id, name, kit) => { const a = await page(id, name, kit); if (kit === null) w.profiles[id].test = true; return a; }; }); assert.equal(x.r.json.why, 'notallowed'); assert.ok(!x.w.kits[x.id]);
    /* our own check refuses what was found: nothing is stored unchecked */
    x = await go(w => { const page = w.io.page; w.io.page = async (id, name, kit) => (kit === null ? page(id, name, kit) : { ok: false, why: 'url', at: 'links.0.u' }); }); made(x); assert.equal(x.r.json.why, 'kit');
    /* a stored kit is never one the function wrote past the check: the handler has one way to store, io.page */
    const h = read('supabase/functions/creator-prep/handler.ts');
    assert.ok(!/page_kits|\/rest\/v1|fetch\(/.test(h.replace(/\/\/.*$/gm, '').replace(/io\.fetch/g, '')), 'the handler touches the database only through io');
    const idx = read('supabase/functions/creator-prep/index.ts');
    assert.ok(!/rest\/v1\/page_kits|rest\/v1\/rpc\/page_kit_set/.test(idx), 'and the function writes page_kits only through creator_prep_page');
    assert.match(idx, /rest\/v1\/rpc\/creator_prep_page", \{ method: "POST", signal: T\(\), headers: svc\(\), body: JSON\.stringify\(\{ p_user: id\(uid\), p_name: name, p_kit: kit \}\) \}/);
    const put = idx.slice(idx.indexOf('async put(path, bytes, type)'), idx.indexOf('Deno.serve'));
    assert.ok(put.includes('/link-[0-9a-f]{20}\\.(jpg|png|webp)$/i.exec(path)'), 'the one write to storage checks the path and the type once more');
});

test('the function reads, sorts and copies with the app\'s own files, never with a copy that drifted', async () => {
    const want = require('../scripts/sync-creator-prep-core.cjs').files();
    assert.deepEqual(Object.keys(want).sort(), ['core.ts', 'guide-core.ts', 'kit-core.ts', 'page-import.ts']);
    for (const f of Object.keys(want)) assert.equal(read('supabase/functions/creator-prep/' + f), want[f], f + ': run node scripts/sync-creator-prep-core.cjs');
    assert.equal(read('supabase/functions/creator-prep/core.ts'), read('supabase/functions/page-import/core.ts'));
    assert.equal(read('supabase/functions/creator-prep/page-import.ts'), read('supabase/functions/page-import/handler.ts'));
    assert.ok(read('supabase/functions/creator-prep/guide-core.ts').includes(read('page-guide-core.js'))); assert.ok(read('supabase/functions/creator-prep/kit-core.ts').includes(read('page-kit-core.js')));
    /* the module the function loads behaves as the app's file does */
    const GT = (await import(pathToFileURL(path.join(root, 'supabase/functions/creator-prep/guide-core.ts')).href)).default;
    const imp = IMP.parse(TREE(), 'linktree');
    assert.deepEqual(GT.finish(GT.absorb({}, GT.found(imp, {}).items, {}, {})), G.finish(G.absorb({}, G.found(imp, {}).items, {}, {})));
    const h = read('supabase/functions/creator-prep/handler.ts');
    assert.match(h, /import \{ LIM as IMP, norm, picUrl, run \} from "\.\/core\.ts";/); assert.match(h, /import \{ pics \} from "\.\/page-import\.ts";/); assert.match(h, /import G from "\.\/guide-core\.ts";/);
    assert.ok(!/__NEXT_DATA__|instagram|tiktok|impressum|socialLinks|thumbnail/i.test(h.replace(/\/\/.*$/gm, '')), 'no parser and no sorting rule of its own');
    /* every file of the folder goes out with the function (supabase/tx-deploy.sh sends each .ts in it) */
    assert.deepEqual(fs.readdirSync(path.join(root, 'supabase/functions/creator-prep')).sort(), ['core.ts', 'guide-core.ts', 'handler.ts', 'index.ts', 'kit-core.ts', 'page-import.ts']);
});

test('the shared reading rules: the service\'s slogan is never "Your sentence", and "Open original link" on a podcast host is "Podcast"', () => {
    const page = o => '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: o } }) + '</script>';
    const one = [{ title: 'A', url: 'https://lena-kocht.example/a' }];
    for (const slogan of ['Linktree. Make your link do more.', 'Linktree. Make your link do more', 'linktree. make your link do more.', '  Linktree.  Make your link do more. Join Lena on Linktree.', 'Linktree Make your link do more.']) {
        assert.equal(IMP.parse(page({ account: { description: slogan }, links: one }), 'linktree').bio, '', slogan);
        assert.equal(IMP.parse('<meta property="og:description" content="' + slogan + '">' + page({ links: one }), 'linktree').bio, '', 'from the page head: ' + slogan);
    }
    assert.equal(IMP.parse('<meta name="description" content="Linktree. Make your link do more.">' + page({ account: { description: 'I cook for four.' }, links: one }), 'linktree').bio, 'I cook for four.');
    for (const own of ['I cook. Find me on Linktree.', 'Make your dinner do more', 'Linktree fan since 2020']) assert.equal(IMP.parse(page({ account: { description: own }, links: one }), 'linktree').bio, own);
    assert.equal(G.found(IMP.parse(page({ account: { description: 'Linktree. Make your link do more.' }, links: one }), 'linktree'), {}).items.some(x => x.as === 'bio'), false, 'the guide offers no sentence then');
    const t = u => IMP.parse(page({ links: [{ title: 'Open original link', url: u }] }), 'linktree').links[0].t;
    for (const u of ['https://podcasts.apple.com/de/podcast/x/id1', 'https://open.spotify.com/show/abc', 'https://open.spotify.com/episode/abc?si=1', 'https://lena.podigee.io/', 'https://anchor.fm/lena', 'https://podcasters.spotify.com/pod/show/lena', 'https://lena.podbean.com/e/1', 'https://music.amazon.de/podcasts/abc']) assert.equal(t(u), 'Podcast', u);
    for (const u of ['https://lena-kocht.example/podcast', 'https://open.spotify.com/track/abc', 'https://open.spotify.com/playlist/abc', 'https://www.youtube.com/watch?v=abc', 'https://www.amazon.de/dp/B0']) assert.equal(t(u), 'Open original link', u);
    assert.equal(IMP.parse(page({ links: [{ title: 'My show', url: 'https://podcasts.apple.com/de/podcast/x/id1' }] }), 'linktree').links[0].t, 'My show', 'a title of her own stays');
    assert.equal(G.found(IMP.parse(page({ links: [{ title: 'Open original link', url: 'https://podcasts.apple.com/de/podcast/x/id1' }] }), 'linktree'), {}).items[0].t, 'Podcast');
    /* the server's copy of the rules is the same text (scripts/sync-page-import-core.cjs) */
    const src = /\/\* @core:start \*\/\n([\s\S]*?)\/\* @core:end \*\//.exec(read('page-import-core.js'))[1];
    assert.ok(read('supabase/functions/page-import/core.ts').includes(src)); assert.ok(src.includes('const SLOGAN = ') && src.includes('const NO_TITLE = '));
});

test('list: the owner sees name, username and state; never an e-mail, a password or a token', async () => {
    const w = world(), a = await make(w, 'Lena', 'lena.kocht'), b = await make(w, 'Mia', 'mia.backt'), c = await make(w, 'Noor', 'noor');
    w.pages[a.id] = { name: 'Lena kocht', handle: 'lena', public: true }; w.pages[b.id] = { name: '', handle: 'mia', public: false };
    const link = (await ask(w, { action: 'handover', id: b.id }, 'tok-owner')).json.link;
    const l2 = (await ask(w, { action: 'handover', id: c.id }, 'tok-owner')).json.link;
    assert.equal((await ask(w, { action: 'claim', t: tokenOf(l2), email: 'noor@noor-isst.example', password: 'noor-secret-77' })).json.ok, true);
    const r = await ask(w, { action: 'list' }, 'tok-owner');
    assert.equal(r.status, 200);
    const by = Object.fromEntries(r.json.preps.map(p => [p.username, p]));
    assert.deepEqual(Object.keys(by.noor).sort(), ['created_at', 'handed_at', 'handle', 'id', 'label', 'public', 'state', 'username']);
    assert.deepEqual([by['lena.kocht'].state, by['lena.kocht'].handle, by['lena.kocht'].public], ['ready', 'lena', true]);
    assert.deepEqual([by['mia.backt'].state, by['mia.backt'].handle, by['mia.backt'].public], ['link', 'mia', false]);
    assert.equal(by.noor.state, 'handed'); assert.ok(by.noor.handed_at);
    for (const leak of ['@', 'prep.lowispike.com', 'noor-isst', tokenOf(link), sha(tokenOf(link)), a.password, 'claim_hash', 'password']) assert.ok(!r.text.includes(leak), 'the list never carries ' + leak);
    assert.deepEqual(w.rate[w.rate.length - 1], { bucket: 'prep-owner:2026-12-25T10', subject: OWNER, max: 120, global: 240 });
});

test('newpass: a fresh password for a prepared account, the old sign-ins end; never for anyone else', async () => {
    const w = world(), a = await make(w), r = await ask(w, { action: 'newpass', id: a.id }, 'tok-owner');
    assert.deepEqual(Object.keys(r.json).sort(), ['ok', 'password', 'username']); assert.match(r.json.password, PW); assert.notEqual(r.json.password, a.password);
    assert.equal(w.users[a.id].password, r.json.password); assert.equal(w.users[a.id].email, 'lena.kocht@prep.lowispike.com'); assert.deepEqual(w.ended, [a.id]);
    assert.deepEqual(w.admin.slice(-2), [['get', a.id], ['update', a.id, 'password']], 'only the password is changed');
    /* an id that is in no row: a member, the owner, a made-up one, rubbish. The admin API is not even asked to look. */
    for (const id of [MEMBER, OWNER, GUEST, '00000000-0000-4000-8000-00000000ffff', 'lena.kocht', "' or 1=1 --", '', null, 5, [a.id], { id: a.id }, a.id + ' ', MEMBER.toUpperCase()]) {
        for (const action of ['newpass', 'handover', 'cancel', 'remove']) {
            const n = w.admin.length, x = await ask(w, { action, id }, 'tok-owner');
            assert.deepEqual(x.json, { ok: false, why: 'state' }, action + ' ' + JSON.stringify(id)); assert.equal(w.admin.length, n, 'no admin call for ' + JSON.stringify(id));
        }
    }
    assert.equal(w.users[MEMBER].password, 'her-own-password'); assert.equal(w.users[OWNER].password, 'owner-password');
    /* an email, a username or another id next to a good id changes nothing about which account is meant */
    const n = w.admin.length; await ask(w, { action: 'newpass', id: a.id, user_id: MEMBER, email: 'mia@mia-backt.example', username: 'mia' }, 'tok-owner');
    assert.deepEqual(w.admin.slice(n).map(x => x[1]), [a.id, a.id]); assert.equal(w.users[MEMBER].password, 'her-own-password');
});

test('the admin API, the page helper and the picture folder only ever get an id that came out of a row or out of the admin API itself', async () => {
    const h = read('supabase/functions/creator-prep/handler.ts');
    const calls = [...h.matchAll(/io\.admin\.(get|update|remove)\(([^,)]+)/g)].map(m => m[2].trim());
    assert.ok(calls.length >= 5);
    for (const c of calls) assert.ok(c === 'row.user_id' || c === 'made.id', 'io.admin is called with ' + c);
    assert.ok(!/io\.admin\.\w+\(\s*body\./.test(h)); assert.ok(!/io\.endSessions\(\s*(body|me)\./.test(h));
    assert.equal([...h.matchAll(/io\.admin\.create\(/g)].length, 1); assert.match(h, /io\.admin\.create\(placeholder\(username\), password, name\)/);
    assert.match(h, /const id = made\.id\.toLowerCase\(\)/); assert.match(h, /await bring\(io, me\.id, id, name, tree, hour\)/);
    for (const m of h.matchAll(/io\.page\(([^,)]+)/g)) assert.equal(m[1].trim(), 'id'); assert.match(h, /pics\(ask, id, io\)/);
    /* and whatever the request says, a kit lands only in the account that was made in this very call */
    const w = world(), r = await ask(w, { action: 'create', label: 'Lena', username: 'lena.kocht', linktree: 'linktr.ee/lena', id: MEMBER, user_id: MEMBER, uid: MEMBER }, 'tok-owner');
    assert.deepEqual(Object.keys(w.kits), [r.json.id]); assert.ok(Object.keys(w.stored).every(p => p.indexOf(r.json.id + '/') === 0)); assert.deepEqual(w.profiles[MEMBER], { name: 'Mia' });
});

test('handover: a link whose token is stored only as its hash, replaced by a new one, taken back by cancel, and it never expires', async () => {
    const w = world(), a = await make(w), r = await ask(w, { action: 'handover', id: a.id }, 'tok-owner');
    assert.deepEqual(Object.keys(r.json).sort(), ['link', 'ok']); assert.match(r.json.link, /^https:\/\/lowispike\.com\/claim\/#t=[A-Za-z0-9_-]{43}$/);
    const t1 = tokenOf(r.json.link);
    assert.equal(w.rows[0].claim_hash, sha(t1)); assert.ok(!JSON.stringify(w.rows).includes(t1), 'the token itself is stored nowhere');
    assert.equal(Buffer.from(t1, 'base64url').length, 32, '32 random bytes');
    assert.equal((await ask(w, { action: 'peek', t: t1 })).json.ok, true);
    /* a new link replaces the old one */
    const t2 = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
    assert.notEqual(t2, t1); assert.deepEqual((await ask(w, { action: 'peek', t: t1 })).json, { ok: false }); assert.equal((await ask(w, { action: 'peek', t: t2 })).json.ok, true);
    assert.deepEqual((await ask(w, { action: 'claim', t: t1, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' })).json, { ok: false, why: 'link' });
    /* no expiry: more than a year later it still works */
    w.now += 400 * 86400 * 1000;
    assert.equal((await ask(w, { action: 'peek', t: t2 })).json.ok, true);
    const sql = read('supabase/tx/creator_prep_20261225.sql'); assert.ok(!/claim_expires|expires/i.test(sql), 'no expiry column');
    assert.ok(!/expir/i.test(read('supabase/functions/creator-prep/handler.ts')), 'the handler knows no expiry');
    /* cancel: the link stops working, the account stays as it was */
    assert.deepEqual((await ask(w, { action: 'cancel', id: a.id }, 'tok-owner')).json, { ok: true });
    assert.equal(w.rows[0].claim_hash, null); assert.deepEqual((await ask(w, { action: 'peek', t: t2 })).json, { ok: false });
    assert.equal(w.users[a.id].email, 'lena.kocht@prep.lowispike.com'); assert.equal(w.users[a.id].password, a.password, 'the username and password still work');
    assert.deepEqual(writes(w).filter(x => x[0] !== 'create'), [], 'handover and cancel change no account');
});

test('peek: a name and whether the page is public for a good link; one and the same answer for every other', async () => {
    const w = world(), a = await make(w, 'Lena', 'lena.kocht'), t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
    assert.deepEqual((await ask(w, { action: 'peek', t })).json, { ok: true, name: 'Lena', handle: '', public: false }, 'before she has a link name: the owner\'s name for her');
    w.pages[a.id] = { name: 'Lena kocht', handle: 'lena', public: true };
    const good = await ask(w, { action: 'peek', t });
    assert.deepEqual(good.json, { ok: true, name: 'Lena kocht', handle: 'lena', public: true });
    assert.ok(!/@|prep\.lowispike|lena\.kocht|0000/.test(good.text), 'no address, username or id');
    assert.equal(good.headers.get('cache-control'), 'no-store');
    /* two counters per look: the caller (only ever as part of a hash) and the link */
    const two = w.rate.slice(-2);
    assert.deepEqual(two.map(x => [x.bucket, x.max, x.global]), [['prep-peek-ip:2026-12-25T10', 60, 600], ['prep-peek:2026-12-25T10', 30, 600]]);
    assert.match(two[0].subject, /^[0-9a-f]{32}$/); assert.ok(!two[0].subject.includes('203')); assert.equal(two[1].subject, sha(t).slice(0, 32));
    /* never existed, malformed, another length, a hash instead of a token, a taken-back one: byte for byte the same */
    const other = crypto.randomBytes(32).toString('base64url'), seen = new Set();
    for (const bad of [other, '', 'x', t + 'A', t.slice(1), sha(t), null, 5, [t], { t }, t.replace(/.$/, '!')]) { const r = await ask(w, { action: 'peek', t: bad }); assert.equal(r.status, 200); seen.add(r.text); }
    await ask(w, { action: 'cancel', id: a.id }, 'tok-owner'); seen.add((await ask(w, { action: 'peek', t })).text);
    assert.deepEqual([...seen], ['{"ok":false}']);
    /* over the limit: 429, and nothing was looked up */
    const w2 = world(); w2.rateOk = () => false; const r2 = await ask(w2, { action: 'peek', t: other });
    assert.equal(r2.status, 429); assert.deepEqual(r2.json, { ok: false, why: 'limit' });
});

test('claim: once, with her own e-mail and password; then the account is hers alone', async () => {
    const w = world(), a = await make(w), t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
    /* an unknown link says "link" whatever else is in the request: nothing about an e-mail can be learned without a real link */
    const other = crypto.randomBytes(32).toString('base64url');
    for (const body of [{ email: 'mia@mia-backt.example', password: 'long-enough-1' }, { email: 'nonsense', password: 'x' }, {}]) assert.deepEqual((await ask(w, Object.assign({ action: 'claim', t: other }, body))).json, { ok: false, why: 'link' });
    /* the e-mail: the sign-up rule, and never one of our placeholder addresses */
    for (const email of ['', 'lena', 'lena@', 'lena@x', 'le na@lena-kocht.example', 'x@prep.lowispike.com', 'x@PREP.lowispike.com', 'x@a.prep.lowispike.com', 'x@prep.lowispike.com.', 'a'.repeat(250) + '@x.example', 5, null])
        assert.deepEqual((await ask(w, { action: 'claim', t, email, password: 'my-own-secret-9' })).json, { ok: false, why: 'email' }, JSON.stringify(email));
    for (const password of ['', 'short77', 'x'.repeat(73), 12345678, null]) assert.deepEqual((await ask(w, { action: 'claim', t, email: 'lena@lena-kocht.example', password })).json, { ok: false, why: 'password' }, JSON.stringify(password));
    assert.deepEqual(writes(w).filter(x => x[0] !== 'create'), [], 'nothing was changed by any of these'); assert.equal(w.rows[0].handed_at, null);
    /* an e-mail that already has an account: said so (as sign-up does), the link stays good */
    assert.deepEqual((await ask(w, { action: 'claim', t, email: 'mia@mia-backt.example', password: 'my-own-secret-9' })).json, { ok: false, why: 'taken' });
    assert.equal(w.rows[0].handed_at, null); assert.equal(w.rows[0].claim_lock, null, 'the lock is given back'); assert.equal(w.rows[0].claim_hash, sha(t));
    assert.equal(w.users[MEMBER].password, 'her-own-password'); assert.equal(w.users[a.id].email, 'lena.kocht@prep.lowispike.com');
    /* the real one */
    const r = await ask(w, { action: 'claim', t, email: ' Lena@Lena-Kocht.example ', password: 'my-own-secret-9' });
    assert.equal(r.status, 200); assert.equal(r.text, '{"ok":true}');
    assert.deepEqual([w.users[a.id].email, w.users[a.id].password, w.users[a.id].prep], ['lena@lena-kocht.example', 'my-own-secret-9', false]);
    assert.equal(w.rows[0].claim_hash, null); assert.equal(w.rows[0].claim_lock, null); assert.ok(w.rows[0].handed_at);
    assert.deepEqual(w.ended, [a.id], 'every sign-in that existed ends, the owner\'s too');
    assert.ok(!JSON.stringify(w.rows).includes('lena-kocht.example'), 'her e-mail is not kept in our table'); assert.ok(!JSON.stringify(w.rows).includes('my-own-secret'));
    assert.deepEqual(w.admin.slice(-2), [['get', a.id], ['update', a.id, 'email,handed,password']]);
    /* a second use of the link */
    assert.deepEqual((await ask(w, { action: 'claim', t, email: 'thief@thief.example', password: 'thief-secret-1' })).json, { ok: false, why: 'link' });
    assert.deepEqual((await ask(w, { action: 'peek', t })).json, { ok: false });
    assert.equal(w.users[a.id].email, 'lena@lena-kocht.example');
    /* the counters: caller and link, 10 an hour per link */
    const c = w.rate.filter(x => /^prep-claim/.test(x.bucket)).slice(0, 2);
    assert.deepEqual(c.map(x => [x.bucket, x.max, x.global]), [['prep-claim-ip:2026-12-25T10', 20, 300], ['prep-claim:2026-12-25T10', 10, 300]]);
    const w2 = world(), b = await make(w2), t2 = tokenOf((await ask(w2, { action: 'handover', id: b.id }, 'tok-owner')).json.link);
    w2.rateOk = bucket => !/^prep-claim:/.test(bucket);
    const lim = await ask(w2, { action: 'claim', t: t2, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' });
    assert.equal(lim.status, 429); assert.deepEqual(lim.json, { ok: false, why: 'limit' }); assert.equal(w2.users[b.id].email, 'lena.kocht@prep.lowispike.com');
});

test('claim: two at the same moment, only one wins; a lock that was left behind runs out', async () => {
    const w = world(), a = await make(w), t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
    const [x, y] = await Promise.all([ask(w, { action: 'claim', t, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' }), ask(w, { action: 'claim', t, email: 'thief@thief.example', password: 'thief-secret-1' })]);
    assert.equal([x, y].filter(r => r.json.ok).length, 1, 'exactly one');
    const win = x.json.ok ? 'lena@lena-kocht.example' : 'thief@thief.example';
    assert.equal(w.users[a.id].email, win); assert.equal(w.admin.filter(c => c[0] === 'update').length, 1, 'the account was changed once');
    /* a lock from a call that died: busy for two minutes, then free again */
    const w2 = world(), b = await make(w2), t2 = tokenOf((await ask(w2, { action: 'handover', id: b.id }, 'tok-owner')).json.link);
    w2.rows[0].claim_lock = new Date(w2.now - 30000).toISOString();
    assert.deepEqual((await ask(w2, { action: 'claim', t: t2, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' })).json, { ok: false, why: 'busy' });
    assert.equal(w2.users[b.id].email, 'lena.kocht@prep.lowispike.com');
    w2.now += 121000;
    assert.deepEqual((await ask(w2, { action: 'claim', t: t2, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' })).json, { ok: true });
    /* the account is hers but the row could not be closed: the link is dead all the same, and the next look closes the row */
    const w3 = world(), c = await make(w3), t3 = tokenOf((await ask(w3, { action: 'handover', id: c.id }, 'tok-owner')).json.link);
    w3.handOk = false;
    assert.deepEqual((await ask(w3, { action: 'claim', t: t3, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' })).json, { ok: true });
    w3.handOk = true; w3.now += 121000;
    assert.deepEqual((await ask(w3, { action: 'claim', t: t3, email: 'thief@thief.example', password: 'thief-secret-1' })).json, { ok: false, why: 'link' });
    assert.equal(w3.users[c.id].email, 'lena@lena-kocht.example'); assert.ok(w3.rows[0].handed_at);
});

test('claim_self: only the prepared account itself, with its own session', async () => {
    const w = world(), a = await make(w); w.sessions['tok-prep'] = { id: a.id, anon: false };
    const t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
    /* a member, the owner, a guest, nobody: refused like every other stranger, nothing touched */
    for (const tok of ['tok-member', 'tok-owner', 'tok-guest', 'tok-nobody', '']) {
        const n = w.admin.length, r = await ask(w, { action: 'claim_self', email: 'thief@thief.example', password: 'thief-secret-1', id: a.id, user_id: a.id }, tok);
        assert.equal(r.status, 403); assert.deepEqual(r.json, { ok: false, why: 'no' }); assert.equal(w.admin.length, n);
    }
    for (const email of ['x', 'x@prep.lowispike.com']) assert.deepEqual((await ask(w, { action: 'claim_self', email, password: 'my-own-secret-9' }, 'tok-prep')).json, { ok: false, why: 'email' });
    assert.deepEqual((await ask(w, { action: 'claim_self', email: 'lena@lena-kocht.example', password: 'short' }, 'tok-prep')).json, { ok: false, why: 'password' });
    assert.deepEqual((await ask(w, { action: 'claim_self', email: 'mia@mia-backt.example', password: 'my-own-secret-9' }, 'tok-prep')).json, { ok: false, why: 'taken' });
    assert.equal(w.rows[0].handed_at, null); assert.equal(w.rows[0].claim_hash, sha(t), 'the link she was sent still works after a typing mistake');
    const r = await ask(w, { action: 'claim_self', email: 'lena@lena-kocht.example', password: 'my-own-secret-9' }, 'tok-prep');
    assert.equal(r.text, '{"ok":true}');
    assert.deepEqual([w.users[a.id].email, w.users[a.id].password, w.users[a.id].prep], ['lena@lena-kocht.example', 'my-own-secret-9', false]);
    assert.ok(w.rows[0].handed_at); assert.equal(w.rows[0].claim_hash, null, 'the open link is gone with it'); assert.deepEqual(w.ended, [a.id]);
    assert.deepEqual(w.admin.slice(-1), [['update', a.id, 'email,handed,password']], 'the account that is changed is the caller\'s own');
    assert.deepEqual((await ask(w, { action: 'peek', t })).json, { ok: false });
    /* a second time, and a member who has no row */
    assert.equal((await ask(w, { action: 'claim_self', email: 'again@lena-kocht.example', password: 'my-own-secret-9' }, 'tok-prep')).status, 403);
    assert.equal(w.users[a.id].email, 'lena@lena-kocht.example'); assert.equal(w.users[MEMBER].email, 'mia@mia-backt.example');
    const cl = w.rate.filter(x => x.subject === a.id); assert.deepEqual([cl[0].bucket, cl[0].max], ['prep-claim:2026-12-25T10', 10]);
});

test('after hand-over nothing works any more for that account, for the owner too', async () => {
    for (const how of ['claim', 'claim_self']) {
        const w = world(), a = await make(w); w.sessions['tok-prep'] = { id: a.id, anon: false };
        const t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
        assert.equal((await ask(w, how === 'claim' ? { action: 'claim', t, email: 'lena@lena-kocht.example', password: 'my-own-secret-9' } : { action: 'claim_self', email: 'lena@lena-kocht.example', password: 'my-own-secret-9' }, how === 'claim' ? '' : 'tok-prep')).json.ok, true);
        const n = w.admin.length;
        for (const action of ['newpass', 'handover', 'cancel', 'remove']) assert.deepEqual((await ask(w, { action, id: a.id }, 'tok-owner')).json, { ok: false, why: 'state' }, how + ' ' + action);
        assert.equal(w.admin.length, n, 'the admin API is not asked for a handed-over account');
        assert.ok(w.users[a.id], 'her account is still there'); assert.equal(w.users[a.id].password, 'my-own-secret-9');
        assert.equal((await ask(w, { action: 'list' }, 'tok-owner')).json.preps[0].state, 'handed');
        /* the page helper is closed for her account too: nothing of ours can write her profile or her page any more */
        assert.deepEqual(await w.io.page(a.id, 'Other', { bio: 'x' }), { ok: false, why: 'no' });
        /* the username is not free again, so nobody can be handed a look-alike */
        assert.deepEqual((await ask(w, { action: 'create', label: 'Lena 2', username: 'lena.kocht' }, 'tok-owner')).json, { ok: false, why: 'taken' });
    }
});

test('an account that no longer carries our placeholder address is never touched, whatever the row says', async () => {
    for (const change of [u => { u.email = 'lena@lena-kocht.example'; }, u => { u.prep = false; }, u => { u.email = 'other.name@prep.lowispike.com'; }]) {
        const w = world(), a = await make(w), t = tokenOf((await ask(w, { action: 'handover', id: a.id }, 'tok-owner')).json.link);
        change(w.users[a.id]); const pw = w.users[a.id].password, em = w.users[a.id].email;
        for (const action of ['newpass', 'handover', 'remove']) { const x = world(), b = await make(x); change(x.users[b.id]); assert.deepEqual((await ask(x, { action, id: b.id }, 'tok-owner')).json, { ok: false, why: 'state' }, action); assert.deepEqual(writes(x).filter(c => c[0] !== 'create'), []); assert.ok(x.rows[0].handed_at, 'the row is closed'); assert.ok(x.users[b.id]); }
        assert.deepEqual((await ask(w, { action: 'claim', t, email: 'thief@thief.example', password: 'thief-secret-1' })).json, { ok: false, why: 'link' });
        assert.deepEqual([w.users[a.id].email, w.users[a.id].password], [em, pw]); assert.deepEqual(writes(w).filter(c => c[0] !== 'create'), []);
    }
});

test('remove: only a prepared account that was never handed over', async () => {
    const w = world(), a = await make(w), b = await make(w, 'Mia', 'mia.backt');
    assert.deepEqual((await ask(w, { action: 'remove', id: a.id }, 'tok-owner')).json, { ok: true });
    assert.ok(!w.users[a.id]); assert.deepEqual(w.rows.map(r => r.user_id), [b.id]); assert.ok(w.users[MEMBER] && w.users[OWNER]);
    assert.deepEqual(w.admin.filter(c => c[0] === 'remove'), [['remove', a.id]]);
    assert.deepEqual((await ask(w, { action: 'remove', id: a.id }, 'tok-owner')).json, { ok: false, why: 'state' }, 'gone is gone');
});

test('requests that are no requests', async () => {
    const w = world();
    assert.equal((await ask(w, null, 'tok-owner', { method: 'GET' })).status, 405);
    const o = await ask(w, null, '', { method: 'OPTIONS' }); assert.equal(o.status, 200); assert.equal(o.headers.get('access-control-allow-origin'), 'https://lowispike.com');
    assert.equal((await ask(w, null, '', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), 'https://therealetm.github.io');
    for (const body of ['{not json', '[]', '"x"', 'null', '{}', '{"action":5}', JSON.stringify({ action: 'list', pad: 'x'.repeat(2100) })]) { const r = await ask(w, body, 'tok-owner'); assert.equal(r.status, 400, body.slice(0, 20)); assert.deepEqual(r.json, { ok: false, why: 'body' }); }
    /* when something underneath breaks: one plain answer, no detail */
    w.io.db.all = async () => { throw new Error('relation "creator_preps" does not exist at character 15'); };
    const r = await ask(w, { action: 'list' }, 'tok-owner'); assert.equal(r.status, 500); assert.equal(r.text, '{"ok":false,"why":"fail"}');
});

test('index.ts: keys only from the environment, the counter is asked closed, every id is checked again before it is part of an address', () => {
    const i = read('supabase/functions/creator-prep/index.ts');
    assert.match(i, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/); assert.match(i, /Deno\.env\.get\("SUPABASE_ANON_KEY"\)/); assert.match(i, /Deno\.env\.get\("SUPABASE_URL"\)/);
    assert.ok(!/eyJ[A-Za-z0-9_-]{10,}|sb_secret_|service_role\s*[:=]\s*["']/.test(i), 'no key in the file');
    const rate = i.slice(i.indexOf('async rate('), i.indexOf('db: {'));
    assert.match(rate, /catch \(_e\) \{ return false; \}/); assert.match(rate, /=== true/); assert.ok(!/return true/.test(rate), 'a counter that does not answer is a no');
    for (const m of i.matchAll(/admin\/users\/" \+ ([a-z(]+\)?)/g)) assert.ok(m[1] === 'id(uid)' || m[1] === 'u', 'an admin address is built from a checked id: ' + m[1]);
    assert.match(i, /const id = \(v: string\) => \{ if \(!UID\.test\(v\)\) throw new Error\("id"\); return v\.toLowerCase\(\); \};/);
    assert.match(i, /email_confirm: true/); assert.match(i, /lowi_prep: false, lowi_prep_label: null/);
    assert.ok((i.match(/handed_at=is\.null/g) || []).length >= 3, 'a change of a row is only for a row that is not handed over');
    assert.match(i, /WHY IT CANNOT BE TURNED INTO A WAY TO TAKE OVER SOMEONE'S ACCOUNT/);
    assert.match(i, /import \{ handle \} from "\.\/handler\.ts";/);
});

test('the SQL: a table only the function can read or write, helpers that only know listed accounts, and the check', () => {
    const sql = read('supabase/tx/creator_prep_20261225.sql'), code = sql.replace(/^\s*--.*$/gm, '');
    assert.match(code, /create table if not exists public\.creator_preps \(/);
    assert.match(code, /user_id\s+uuid primary key references auth\.users ?\(id\) on delete cascade/);
    assert.match(code, /created_by\s+uuid not null/); assert.match(code, /claim_hash\s+text/); assert.match(code, /handed_at\s+timestamptz/);
    assert.match(code, /alter table public\.creator_preps enable row level security;/);
    assert.match(code, /revoke all on (table )?public\.creator_preps from public, anon, authenticated;/);
    assert.ok(!/create policy/i.test(code), 'no policy'); assert.ok(!/grant[^;]*on (table )?public\.creator_preps to (anon|authenticated|public)/i.test(code));
    assert.ok(!/\bdrop\b|\btruncate\b|\bupdate public\./i.test(code), 'it drops nothing and changes no row of anyone');
    assert.equal((code.match(/create (unique )?index /g) || []).length, (code.match(/create (unique )?index if not exists/g) || []).length);
    const fn = /create or replace function public\.creator_prep_end_sessions\(p_user uuid\)[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(code)[1];
    assert.match(fn, /public\.creator_preps/); assert.match(fn, /delete from auth\.sessions/);
    assert.match(code, /revoke all on function public\.creator_prep_end_sessions\(uuid\) from public, anon, authenticated;/); assert.match(code, /grant execute on function public\.creator_prep_end_sessions\(uuid\) to service_role;/);
    /* the page helper: a listed account that is not handed over, the profiles row once, and a kit only through the kit's own check */
    const pg = /create or replace function public\.creator_prep_page\(p_user uuid, p_name text, p_kit jsonb\)[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(code)[1];
    const at = s => { const k = pg.indexOf(s); assert.ok(k >= 0, s); return k; };
    assert.ok(at('from public.creator_preps c where c.user_id = p_user and c.handed_at is null') < at('insert into public.profiles (id, name)'));
    assert.match(pg, /insert into public\.profiles \(id, name\) values \(p_user, [^;]*\) on conflict \(id\) do nothing;/);
    assert.ok(at('public.page_person_ok(p_user)') < at('k := public.page_kit_clean(p_kit, p_user);')); assert.ok(at('k := public.page_kit_clean(p_kit, p_user);') < at('insert into public.page_kits (user_id, kit, updated_at) values (p_user, k, now())'));
    assert.ok(!/values \(p_user, p_kit/.test(pg), 'what is stored is what the check returned');
    assert.match(code, /revoke all on function public\.creator_prep_page\(uuid, text, jsonb\) from public, anon, authenticated;/); assert.match(code, /grant execute on function public\.creator_prep_page\(uuid, text, jsonb\) to service_role;/);
    assert.equal((code.match(/security definer set search_path = ''/g) || []).length, 2);
    /* the new folder claim/ is a word nobody can take as a link name: the same list in both files */
    const list = s => [.../function public\.page_reserved[\s\S]*?\$\$([\s\S]*?)\$\$/.exec(s)[1].matchAll(/'([a-z0-9._-]+)'/g)].map(m => m[1]);
    assert.deepEqual(list(sql), list(read('supabase/tx/public_page_20261220.sql'))); assert.ok(list(sql).includes('claim'));
    const chk = read('supabase/tx/creator_prep_check_20261225.sql'), c2 = chk.replace(/^\s*--.*$/gm, '');
    assert.ok(!/\b(insert into|update |delete from|create |alter |drop |grant |revoke |truncate )/i.test(c2.replace(/'[^']*'/g, "''")), 'the check only reads');
    for (const col of ['table_exists', 'row_security_on', 'no_policy', 'guests_cannot_read', 'guests_cannot_write', 'members_cannot_read', 'members_cannot_write', 'the_function_can', 'guests_cannot_end_sessions', 'members_cannot_end_sessions', 'sessions_end_only_for_listed_accounts', 'links_are_kept_as_hashes_only', 'no_email_password_or_token_column', 'claim_is_no_link_name', 'guests_cannot_fill_a_page', 'members_cannot_fill_a_page', 'a_page_is_filled_only_for_listed_accounts_and_checked_first'])
        assert.match(chk, new RegExp('\\bas ' + col + '\\b'), col);
    for (const f of ['supabase/tx/creator_prep_20261225.sql', 'supabase/tx/creator_prep_check_20261225.sql', 'supabase/functions/creator-prep/handler.ts', 'supabase/functions/creator-prep/index.ts'])
        assert.ok(!/\n\n$/.test(read(f)) && !/(lena|mia)@|eyJ[A-Za-z0-9]{8}/i.test(read(f)), f);
});

/* ---------------- the app ---------------- */
test('the username rule is one rule: the server, the app, the sign-in sheet and the table agree', async () => {
    const { DOMAIN, USER_RE, usernameOk, mailOk, passOk } = await loaded, D = require('../one-door.js');
    assert.equal(C.DOMAIN, DOMAIN); assert.equal(C.USER_RE.source, USER_RE.source); assert.equal(D.USER_RE.source, USER_RE.source);
    assert.ok(read('supabase/tx/creator_prep_20261225.sql').includes("username ~ '" + USER_RE.source.replace('(?:', '(') + "'"), 'the table checks the same pattern');
    for (const s of ['abc', 'lena.kocht', 'lena-kocht_2', 'a'.repeat(30), '', 'ab', 'a'.repeat(31), 'Lena', 'lena.', '.lena', 'le..na', 'lena kocht', 'lena@x', 'léna']) assert.equal(C.usernameOk(s), usernameOk(s), s);
    for (const s of ['abc', 'lena.kocht', 'a'.repeat(30), 'ab', 'a'.repeat(31), 'lena.', 'lena kocht', 'lena@x']) assert.equal(D.userOk(s), usernameOk(s), s);
    for (const e of ['lena@lena-kocht.example', 'x@prep.lowispike.com', 'x@a.prep.lowispike.com', 'x', '', 'a@b.c']) assert.equal(C.mailOk(e), mailOk(e), e);
    for (const p of ['', 'short77', 'eightchr', 'x'.repeat(72), 'x'.repeat(73)]) assert.equal(C.passOk(p), passOk(p), p);
});

test('sign-in: a username becomes its placeholder address, an e-mail is sent exactly as typed', () => {
    assert.equal(C.signInId('lena.kocht'), 'lena.kocht@prep.lowispike.com'); assert.equal(C.signInId('  Lena.Kocht '), 'lena.kocht@prep.lowispike.com');
    for (const e of ['lena@lena-kocht.example', 'mia+food@mia-backt.example', 'a@b.c', 'lena@prep.lowispike.com', 'not an email', 'ab', 'lena.', 'a@', '@a', '']) assert.equal(C.signInId(e), e, e);
    assert.equal(C.signInId('Lena@Lena-Kocht.EXAMPLE'), 'lena@lena-kocht.example', 'only what the app did before: trimmed, small letters');
    assert.equal(C.isUsername('lena.kocht'), true); assert.equal(C.isUsername('lena@lena-kocht.example'), false); assert.equal(C.isUsername('le'), false);
    assert.equal(C.isPrepEmail('x@prep.lowispike.com'), true); assert.equal(C.isPrepEmail('X@PREP.LOWISPIKE.COM'), true); assert.equal(C.isPrepEmail('x@sub.prep.lowispike.com'), true);
    assert.equal(C.isPrepEmail('x@lowispike.com'), false); assert.equal(C.isPrepEmail('x@notprep.lowispike.com'), false); assert.equal(C.isPrepEmail('prep.lowispike.com@lena-kocht.example'), false);
    assert.equal(C.usernameOf('lena.kocht@prep.lowispike.com'), 'lena.kocht'); assert.equal(C.usernameOf('lena@lena-kocht.example'), '');
    const html = read('index.html');
    assert.match(html, /const typed = form\.email\.value\.trim\(\)\.toLowerCase\(\), em = window\.LowiPrepCore \? LowiPrepCore\.signInId\(typed\) : typed, pw = form\.password\.value;/);
    assert.match(html, /LowiPrepCore\.isPrepEmail\(em\)\) return showErr\(form, "That email doesn't look right\."\);/, 'sign-up never takes a placeholder address');
    assert.match(html, /<link rel="stylesheet" href="creator-prep\.css\?v=[^"]+">\n<script src="creator-prep-core\.js\?v=[^"]+"><\/script>\n<script src="creator-prep\.js\?v=[^"]+"><\/script>/);
    assert.ok(html.indexOf('<script src="owner-admin.js?') < html.indexOf('<script src="creator-prep-core.js?'), 'after the module that knows who the owner is');
});

test('the sign-in sheet: "Email or username" in three languages, and a username never leads to "create an account"', () => {
    const D = require('../one-door.js'), js = read('one-door.js');
    assert.deepEqual(D.TX.email, ['Email or username', 'E-Mail oder Benutzername', 'Correo o usuario']);
    assert.equal(D.TX.userWrong.length, 3); assert.match(D.TX.userWrong[0], /username/i); assert.match(D.TX.userWrong[1], /Benutzername/); assert.match(D.TX.userWrong[2], /usuario/);
    assert.equal(D.idOk('lena.kocht'), true); assert.equal(D.idOk('lena@lena-kocht.example'), true); assert.equal(D.idOk('le'), false); assert.equal(D.idOk('lena kocht'), false);
    assert.equal(D.mailOk('lena.kocht'), false, 'the e-mail rule itself is unchanged');
    /* changed 30 Dec 2026 (one page to get in): new or not is the first question, so nothing leads from a wrong log-in to a new account by
       itself; a wrong username gets its own sentence and no "Forgot password?" button (there is no mailbox to send to) */
    const wrong = js.indexOf("'userWrong'", js.indexOf("step === 'login'"));
    assert.ok(wrong > 0 && /userOk\(/.test(js.slice(wrong - 260, wrong)), 'a wrong username gets its own sentence');
    assert.doesNotMatch(js.slice(wrong, wrong + 400), /setStep\(s, '(new|name)'/, 'and never leads to "create an account"');
    /* "Forgot password?" for a username: who can help, and nothing is sent */
    const pr = read('pw-reset.js'), at = pr.search(/isUsername\(em\) \|\| [A-Za-z.]*isPrepEmail\(em\)/);
    assert.ok(at > 0 && at < pr.indexOf('resetPasswordForEmail'), 'checked before any reset is asked for');
    /* changed 30 Dec 2026: the sentence stands on the page itself (one-door.js userReset) */
    const row = D.TX.userReset; assert.equal(row.length, 3);
    assert.match(row[0], /^A username has no email for a link\. Ask the person who made this page for you for a new password\.$/);
    assert.ok(/Benutzername/.test(row[1]) && /usuario/.test(row[2]), 'German and Spanish for it');
    assert.match(js, /r === 'user' \? 'userReset'/); assert.ok(C.TXT.en.userForgot, 'the page kit still has its own line');
});

test('the owner\'s screen and the prepared account\'s line: every word in English, German and Spanish', () => {
    const keys = Object.keys(C.TXT.en).sort();
    for (const l of ['de', 'es']) assert.deepEqual(Object.keys(C.TXT[l]).sort(), keys, l);
    for (const l of ['en', 'de', 'es']) for (const k of keys) { const v = C.TXT[l][k], s = typeof v === 'function' ? v(k === 'pageReady' ? 3 : 'Lena') : v; assert.ok(typeof s === 'string' && s.trim().length > 1, l + '.' + k); assert.ok(!/undefined|\bnull\b|—/.test(s), l + '.' + k); }
    const same = keys.filter(k => typeof C.TXT.en[k] === 'string' && C.TXT.de[k] === C.TXT.en[k] && C.TXT.es[k] === C.TXT.en[k]);
    assert.deepEqual(same.filter(k => !/^(nameL|treePh)$/.test(k)), [], 'translated');
    assert.equal(C.TXT.en.signHow, 'Sign in with this username and password to build and check the page.');
    assert.match(C.TXT.en.handStill, /this username and password still work\.$/);
    assert.match(C.TXT.en.handHow, /opens this link once and sets (her|their) own e-mail and password\. After that only (she|they) can sign in\./);
    assert.equal(C.TXT.en.mine, 'Make this account yours'); assert.equal(C.TXT.en.prepLine('Lena'), 'Prepared page: Lena'); assert.equal(C.TXT.de.prepLine('Lena'), 'Vorbereitete Seite: Lena'); assert.equal(C.TXT.es.prepLine('Lena'), 'Página preparada: Lena');
    for (const l of ['en', 'de', 'es']) assert.ok(!/14|days|Tage|días/.test(C.TXT[l].handHow + C.TXT[l].handStill), 'no 14 days anywhere');
    assert.equal(C.why('de', 'taken'), C.TXT.de.e_taken); assert.equal(C.why('en', 'taken', true), C.TXT.en.m_taken); assert.equal(C.why('es', 'whatever'), C.TXT.es.e_fail); assert.equal(C.why('fr', 'no'), C.TXT.en.e_no);
    assert.match(C.why('en', 'link'), /linktr\.ee\/name/); assert.match(C.why('de', 'link'), /Linktree/);
    assert.equal(C.stateText('en', { state: 'ready' }), C.TXT.en.ready); assert.equal(C.stateText('de', { state: 'link' }), C.TXT.de.link); assert.equal(C.stateText('es', { state: 'handed' }, '25 dic 2026'), C.TXT.es.handed('25 dic 2026'));
    /* the new page has two fields; the username is made from the name, and the next one is tried when it is taken */
    assert.equal(C.suggest('Lena Kocht'), 'lena.kocht'); assert.equal(C.suggest('x'.repeat(50)).length, 30);
    for (const s of ['Lena Kocht', 'Ö', '....', '', 'L', '  Zoë & Jürgen Groß!! ', 'a b c d e f g h i j k l m n o p q r s t u v w x y z']) for (const n of [1, 2, 6, 12]) assert.equal(C.usernameOk(C.nth(C.suggest(s), n)), true, s + ' ' + n);
    assert.deepEqual([1, 2, 3].map(n => C.nth('lena.kocht', n)), ['lena.kocht', 'lena.kocht.2', 'lena.kocht.3']);
    assert.equal(C.madeText('en', { links: 10 }), 'Page ready: 10 links'); assert.equal(C.madeText('en', { links: 1 }), 'Page ready: 1 link'); assert.equal(C.madeText('de', { links: 10 }), 'Seite fertig: 10 Links'); assert.equal(C.madeText('es', { links: 10 }), 'Página lista: 10 enlaces');
    assert.equal(C.madeText('en', { links: 0, why: 'notfound', asked: true }), C.TXT.en.treeNone); assert.equal(C.madeText('de', { links: 0, why: 'fetch', asked: true }), C.TXT.de.treeNo); assert.equal(C.madeText('en', { links: 0 }), '', 'no Linktree asked for: nothing to say');
    assert.ok(C.TXT.de.treeNo.includes(G.TX.bring[1]) && C.TXT.en.treeNo.includes(G.TX.bring[0]) && C.TXT.es.treeNo.includes(G.TX.bring[2]), 'it names the guide\'s own button');
    /* who is "a prepared account": only the mark the server sets, in the part of the account a member cannot write */
    assert.deepEqual(C.prepOf({ email: 'lena.kocht@prep.lowispike.com', app_metadata: { lowi_prep: true, lowi_prep_label: 'Lena' } }), { label: 'Lena', username: 'lena.kocht' });
    for (const u of [null, {}, { app_metadata: {} }, { app_metadata: { lowi_prep: false, lowi_prep_label: 'Lena' } }, { app_metadata: { lowi_prep: 'true' } }, { user_metadata: { lowi_prep: true } }]) assert.equal(C.prepOf(u), null);
    const ui = read('creator-prep.js');
    assert.ok(!/localStorage\.setItem|sessionStorage\.setItem/.test(ui), 'a password or a link is kept only in the page\'s memory');
    assert.ok(!/console\s*\./.test(ui));
    const form = ui.slice(ui.indexOf('function newHTML()'), ui.indexOf('const kv ='));
    assert.deepEqual([...form.split('const FILL = ')[0].matchAll(/<input name="([a-z]+)"/g)].map(m => m[1]), ['label', 'linktree'], 'two fields: the name and the Linktree');   /* 30 Dec 2026: the search for somebody who is already in the app is a form of its own (tests/page-fill-20261230.test.cjs) */
    assert.match(ui, /username: C\.nth\(C\.suggest\(label\), n\) \}, linktree \? \{ linktree \} : \{\}\)/); assert.match(ui, /if \(res\.ok \|\| res\.why !== 'taken'\) break;/);
    for (const a of ['list', 'create', 'newpass', 'handover', 'cancel', 'remove', 'claim_self']) assert.ok(ui.includes("'" + a + "'"), a);
    const css = read('creator-prep.css'); assert.match(css, /focus-visible|min-height/); assert.match(css, /\.cpg-made/);
    /* seen on the walk: an error stayed under a corrected field; typing clears it */
    assert.match(read('creator-prep.js'), /addEventListener\('input', e => \{ const f = e\.target && e\.target\.closest && e\.target\.closest\('form\[data-cpform\]'\); if \(f && !ST\.busy\) say\(f, ''\); \}\)/);
});

test('the hand-over page: the token leaves the address bar first, nothing from a third party, no log line', () => {
    const html = read('claim/index.html'), js = read('claim/claim.js'), css = read('claim/claim.css');
    assert.match(html, /<meta name="referrer" content="no-referrer">/); assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
    const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
    /* seen on the walk at 320 px in German: "Verbergen" lay over the end of the typed password; the field keeps room for the button */
    assert.match(css, /\.cl-fl\.pw input \{ padding-right: 118px; \}/); assert.match(css, /\.cl-card \.cl-err \{[^}]*color: #ffb4b4/, 'an error is red, not the card\'s grey');
    /* found on the walk, 25 Dec 2026: a second link pasted into the same tab changes only the part after "#"; the page reads it afresh */
    assert.match(js, /addEventListener\('hashchange', function \(\) \{ if \(C && C\.hasToken\(C\.tokenFrom\(location\.hash, ''\)\)\) location\.reload\(\); \}\)/);
    assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'(;|$)/); assert.match(csp, /style-src 'self'(;|$)/); assert.match(csp, /form-action 'none'/); assert.match(csp, /base-uri 'none'/);
    assert.ok(!/unsafe-inline|unsafe-eval|\*/.test(csp));
    assert.deepEqual([...new Set((csp.match(/https:\/\/[^\s;]+/g) || []))], ['https://vnfwmifmsfecascwaody.supabase.co'], 'our own server and nobody else');
    const body = html.replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(body), 'no inline script'); assert.ok(!/<style|\sstyle="|\son[a-z]+=/.test(body));
    const files = [...body.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
    for (const f of files) { assert.ok(/^(\.\.\/)?[a-z0-9][a-z0-9./-]*$/i.test(f) || f === '../', 'a file of this site: ' + f); if (f !== '../') assert.ok(fs.existsSync(path.join(root, 'claim', f)), f); }
    assert.deepEqual([...new Set(js.match(/https?:\/\/[^\s'"]+/g) || [])], ['https://lowispike.com/claim/#t=<token>;', 'https://vnfwmifmsfecascwaody.supabase.co'].filter(u => js.includes(u)));
    assert.ok(!/https?:\/\//.test(css) && !/@import|url\(/.test(css));
    assert.ok(!/console\s*\./.test(js), 'no log line'); assert.ok(!/sessionStorage|document\.cookie|innerHTML|document\.write|eval\(/.test(js), 'the token is kept nowhere, and nothing is drawn from text as markup');
    const take = js.indexOf('C.tokenFrom(location.hash, location.search)'), clear = js.indexOf("history.replaceState(null, '', location.pathname)"), first = js.indexOf('function post(');
    assert.ok(take > 0 && clear > take && first > clear, 'taken, then cleared, before anything is asked');
    assert.ok(!/localStorage\.setItem\([^)]*token/.test(js));
    assert.match(js, /if \(accountHere\(\)\) \{ done\(page, email, 'other'\); return; \}/, 'another account on this phone: this page signs nobody in');
    assert.match(js, /localStorage\.setItem\('lowi\.acct\.enter', r\.data\.user\.id\)/);
    const langs = ['en', 'de', 'es'].map(l => { const m = new RegExp('\\n        ' + l + ': \\{([\\s\\S]*?)\\n            [a-zA-Z_]+: \'[^\\n]*\' \\}').exec(js); assert.ok(m, l); return [...m[0].matchAll(/(\w+): '/g)].map(x => x[1]).sort().join(','); });
    assert.equal(langs[0], langs[1]); assert.equal(langs[0], langs[2]); assert.ok(langs[0].split(',').length >= 28);
    /* the link's token: after the #, or ?t= for a messenger that breaks the # */
    const t = crypto.randomBytes(32).toString('base64url');
    assert.equal(C.tokenFrom('#t=' + t, ''), t); assert.equal(C.tokenFrom('', '?t=' + t), t);
    for (const bad of ['#t=' + t.slice(1), '#t=' + t + 'A', '', '#t=', '#t=' + t.replace(/.$/, '!')]) assert.equal(C.tokenFrom(bad, ''), '', bad);
    assert.equal(C.hasToken(t), true); assert.equal(C.hasToken(t + 'A'), false);
    const PP = require('../profile-page.js'); assert.ok((PP.core || PP).RESERVED.includes('claim'), 'nobody can take "claim" as a link name');
});
