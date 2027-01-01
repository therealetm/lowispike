/* The Creator Studio's real server in one process (30 Dec 2026): the real function files (supabase/functions/<name>/*.ts), the real SQL
   (supabase/tx/*.sql) on a real Postgres in memory, a small store for files, and a stand-in assistant that works the way a person's own
   assistant does: it opens the address it was given, asks for work, and sends answers back. Nothing leaves this machine: every address
   outside is refused and counted. The app's own AI has no key here unless o.google is given (30 Dec 2026, evening): then a pretend one answers the instant things.
   Not part of `node --test`. By hand (needs @electric-sql/pglite and @electric-sql/pglite-pgvector beside it):
     cp <repo>/tools/e2e/*.mjs /tmp/sqltest/ && cd /tmp/sqltest && REPO=<repo> node studio-e2e.mjs */
import { PGlite } from '@electric-sql/pglite'; import { vector } from '@electric-sql/pglite-pgvector';
import fs from 'fs'; import os from 'os'; import path from 'path'; import http from 'http'; import crypto from 'crypto'; import { stripTypeScriptTypes } from 'module';
import { pathToFileURL } from 'url';
const REPO = (process.env.REPO || process.cwd()).replace(/\/$/, ''), SB = REPO + '/supabase/';
export const PEOPLE = { owner: '00000000-0000-4000-8000-000000000001', lena: '00000000-0000-4000-8000-000000000002', tom: '00000000-0000-4000-8000-000000000003', ana: '00000000-0000-4000-8000-000000000004' };   /* lena pays, tom was let in by the owner, ana is a normal user of the free app */

export async function world(o = {}) {
  const db = new PGlite({ extensions: { vector } }), x = (s) => db.exec(s), q = async (s, p) => (await db.query(s, p)).rows;
  await x(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create schema auth; create schema storage; create schema extensions; create schema net; create schema cron; create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text); create table cron.job (jobid bigint, jobname text, schedule text);
    create function net.http_post(url text, headers jsonb default '{}', body jsonb default '{}', timeout_milliseconds int default 1000) returns bigint language sql as $$ select 1::bigint $$;
    create function cron.schedule(a text, b text, c text) returns bigint language sql as $$ select 1::bigint $$; create function cron.unschedule(a text) returns boolean language sql as $$ select true $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, raw_app_meta_data jsonb default '{}'::jsonb, raw_user_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false, created_at timestamptz default now());
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select coalesce(auth.jwt() ->> 'role', 'anon') $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now());
    create function storage.foldername(t text) returns text[] language sql as $$ select string_to_array(t, '/') $$;
    create table public.app_admins (user_id uuid primary key); create table public.app_config (key text primary key, value jsonb);
    create function public.is_app_owner() returns boolean language sql stable security definer as $$ select exists (select 1 from public.app_admins where user_id = auth.uid()) $$;
    create table public.ai_usage (day date not null, subject text not null, feature text not null, n int not null default 0, primary key (day, subject, feature));
    create table public.ai_credits (user_id uuid primary key, credits int not null default 0, updated_at timestamptz default now());
    create table public.studio_config (id text primary key, data jsonb, updated_at timestamptz default now()); create table public.studio_cards_full (id text primary key, card jsonb);
    create table public.studio_accounts (user_id uuid primary key, doc jsonb, updated_at timestamptz default now()); create table public.n1_push (uid uuid, endpoint text, p256dh text, auth text, lang text, tz text);`);
  const until = new Date(Date.now() + 20 * 864e5).toISOString();
  await x(`insert into auth.users(id, email, raw_app_meta_data) values ('${PEOPLE.owner}','owner@lowi.example','{}'),('${PEOPLE.lena}','lena@lowi.example','{"lowi_member_until":"${until}"}'),('${PEOPLE.tom}','tom@lowi.example','{"lowi_member_grant":true}'),('${PEOPLE.ana}','ana@lowi.example','{}'); insert into public.app_admins values ('${PEOPLE.owner}');`);
  const say = o.log ? console.log : () => {}, loaded = [];
  for (const f of (o.sql || SQL)) { try { await x(fs.readFileSync(SB + (f.includes('/') ? f : 'tx/' + f), 'utf8').replace(/create extension if not exists (pg_net|pg_cron)[^;]*;/gi, '')); loaded.push(f); } catch (e) { say('SQL', f, e.message); if (!o.lax) throw new Error(f + ': ' + e.message); await x('rollback').catch(() => {}); } }

  /* ---------- the store ---------- */
  const files = new Map(), seen = { outside: [], provider: 0, fn: {}, work: 0 };
  /* ---------- PostgREST, as much of it as the functions use ---------- */
  const COLS = {}, cols = async (t) => COLS[t] || (COLS[t] = Object.fromEntries((await q(`select column_name c, udt_name u from information_schema.columns where table_schema = 'public' and table_name = $1`, [t])).map((r) => [r.c, r.u])));
  const FN = {}, fnOf = async (n) => FN[n] || (FN[n] = (await q(`select p.proargnames a, p.proretset s, t.typname r, (select array_agg(ty.typname order by i.ord) from unnest(p.proargtypes) with ordinality i(oid, ord) join pg_type ty on ty.oid = i.oid) ty, t.typtype tt from pg_proc p join pg_type t on t.oid = p.prorettype join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = $1`, [n]))[0] || null);
  const lit = (v) => v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : Array.isArray(v) || typeof v === 'object' ? "'" + JSON.stringify(v).replace(/'/g, "''") + "'" : "'" + String(v).replace(/'/g, "''") + "'";
  const arr = (v) => v == null ? 'null' : 'array[' + v.map(lit).join(',') + ']::text[]', id = (s) => '"' + String(s).replace(/"/g, '') + '"';
  let turn = Promise.resolve(); const one = (f) => { const p = turn.then(f, f); turn = p.catch(() => {}); return p; };
  const asRole = (who, f) => one(async () => {   /* one connection: one request at a time, each as its own person */
    await x(`set role ${who.role}; select set_config('request.jwt.claims', ${lit(JSON.stringify(who.claims))}, false);`); try { return await f(); } finally { await x(`reset role; select set_config('request.jwt.claims', '', false);`); } });
  async function claimsOf(auth) {
    const m = /^Bearer (\S+)$/.exec(auth || ''), tk = m ? m[1] : ''; if (tk === 'service') return { role: 'service_role', claims: { role: 'service_role' } };
    const uid = /^tok-/.test(tk) ? PEOPLE[tk.slice(4)] : ''; if (!uid) return { role: 'anon', claims: { role: 'anon' } };
    const u = (await one(() => q('select raw_app_meta_data m, is_anonymous a from auth.users where id = $1', [uid])))[0]; return { role: 'authenticated', claims: { sub: uid, role: 'authenticated', is_anonymous: !!(u && u.a), app_metadata: u ? u.m : {} } };
  }
  async function rest(req, u, body) {
    const who = await claimsOf(req.headers.authorization), p = u.pathname.slice('/rest/v1/'.length), json = body ? JSON.parse(body) : null;
    if (p.startsWith('rpc/')) {
      const n = p.slice(4), f = await one(() => fnOf(n)); if (!f) return [404, { code: 'PGRST202', message: 'no function ' + n }];
      const args = Object.entries(json || Object.fromEntries(u.searchParams)).map(([k, v]) => { const i = (f.a || []).indexOf(k), ty = i >= 0 ? f.ty[i] : ''; if (i < 0) throw Object.assign(new Error('no argument ' + k + ' in ' + n), { http: 404 }); return id(k) + ' => ' + (ty.startsWith('_') ? arr(v) : lit(v) + '::' + ty); }).join(', ');
      const r = await asRole(who, () => q(f.s || f.tt === 'c' ? `select * from public.${id(n)}(${args})` : `select public.${id(n)}(${args}) r`)); const v = f.s || f.tt === 'c' ? r : r[0].r; return [200, v === null ? { buf: Buffer.from('null'), type: 'application/json' } : v];
    }
    const t = p.split('/')[0], cs = await one(() => cols(t)); if (!Object.keys(cs).length) return [404, { code: '42P01', message: 'no table ' + t }];
    const val = (c, v) => { const ty = cs[c]; return ty && ty.startsWith('_') ? arr(v) : (v !== null && /^json/.test(ty) ? "'" + JSON.stringify(v).replace(/'/g, "''") + "'" : lit(v)) + (ty ? '::' + ty : ''); };
    const where = []; let sel = '*', order = '', lim = '', off = '', conf = '';
    for (const [k, v] of u.searchParams) {
      if (k === 'select') sel = v.split(',').map((c) => c === '*' ? '*' : /->/.test(c) ? c.replace(/^(\w+)->>?(\w+).*$/, (_m, a, b) => `${id(a)} ->> '${b}' as ${id(b)}`) : id(c.split(':').pop())).join(','); else if (k === 'order') order = ' order by ' + v.split(',').map((c) => { const s = c.split('.'); return id(s[0]) + (s[1] === 'desc' ? ' desc nulls last' : ''); }).join(','); else if (k === 'limit') lim = ' limit ' + (+v || 0); else if (k === 'offset') off = ' offset ' + (+v || 0); else if (k === 'on_conflict') conf = v;
      else {
        const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|in|is|like|ilike|ov)\.([\s\S]*)$/.exec(v); if (!m) throw Object.assign(new Error('filter ' + k + '=' + v), { http: 400 });
        const c = id(k), a = m[3], cast = cs[k] ? '::' + cs[k] : ''; let e = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }[m[2]] ? `${c} ${{ eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }[m[2]]} ${lit(a)}${cast}` : m[2] === 'in' ? `${c} in (${a.replace(/^\(|\)$/g, '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).filter(Boolean).map((z) => lit(z.replace(/^"|"$/g, '')) + cast).join(',') || 'null'})` : m[2] === 'is' ? `${c} is ${a === 'null' ? 'null' : a === 'true' ? 'true' : 'false'}` : m[2] === 'ov' ? `${c} && ${lit(a)}::${cs[k]}` : `${c} ${m[2]} ${lit(a.replace(/\*/g, '%'))}`;
        where.push(m[1] ? `not (${e})` : e);
      }
    }
    const W = where.length ? ' where ' + where.join(' and ') : '', back = /return=representation/.test(req.headers.prefer || ''), T = 'public.' + id(t);
    const run = async () => {
      if (req.method === 'GET' || req.method === 'HEAD') return q(`select ${sel} from ${T}${W}${order}${lim}${off}`);
      if (req.method === 'DELETE') return q(`delete from ${T}${W} returning *`);
      if (req.method === 'PATCH') return q(`update ${T} set ${Object.entries(json).map(([c, v]) => id(c) + ' = ' + val(c, v)).join(', ')}${W} returning *`);
      const rows = [].concat(json), ks = Object.keys(rows[0] || {}), up = /merge-duplicates/.test(req.headers.prefer || ''), ig = /ignore-duplicates/.test(req.headers.prefer || '');
      const key = conf || (await q(`select string_agg(a.attname, ',') k from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = '${T}'::regclass and i.indisprimary`))[0].k;
      return rows.length ? q(`insert into ${T} (${ks.map(id).join(',')}) values ${rows.map((r) => '(' + ks.map((c) => val(c, r[c])).join(',') + ')').join(',')}${up ? ` on conflict (${key}) do update set ${ks.map((c) => id(c) + ' = excluded.' + id(c)).join(', ')}` : ig ? ' on conflict do nothing' : ''} returning *`) : [];
    };
    const r = await asRole(who, run); return [req.method === 'POST' ? 201 : 200, req.method === 'GET' || back ? r : null];
  }
  async function store(req, u, buf) {
    const p = decodeURIComponent(u.pathname.slice('/storage/v1/object/'.length)), type = req.headers['content-type'] || '', j = () => { try { return JSON.parse(buf.toString() || '{}'); } catch { return {}; } };
    if (p === 'copy') { const b = j(), k = b.bucketId + '/' + b.sourceKey; if (!files.has(k)) return [404, { error: 'gone' }]; files.set(b.bucketId + '/' + b.destinationKey, files.get(k)); return [200, { Key: b.destinationKey }]; }
    if (p.startsWith('upload/sign/')) { const k = p.slice(12); if (req.method === 'POST') return [200, { url: '/object/upload/sign/' + k + '?token=up' }]; files.set(k, { buf, type }); return [200, { Key: k }]; }
    if (p.startsWith('sign/')) { const k = p.slice(5); if (req.method === 'GET') return files.has(k) ? [200, files.get(k)] : [400, { error: 'gone' }];
      const b = j(); if (Array.isArray(b.paths)) return [200, b.paths.map((n) => files.has(k + '/' + n) ? { path: n, signedURL: '/object/sign/' + k + '/' + n + '?token=dl' } : { path: n, error: 'not found', signedURL: null })]; return files.has(k) ? [200, { signedURL: '/object/sign/' + k + '?token=dl' }] : [400, { error: 'not found' }]; }
    if (p.startsWith('list/')) { const k = p.slice(5), pre = j().prefix || ''; return [200, [...files.keys()].filter((n) => n.startsWith(k + '/' + pre)).map((n) => ({ name: n.slice((k + '/' + pre).length).replace(/^\//, ''), id: n, metadata: { size: files.get(n).buf.length, mimetype: files.get(n).type } })).filter((n) => !n.name.includes('/'))]; }
    if (req.method === 'DELETE') { (j().prefixes || [p.split('/').slice(1).join('/')]).forEach((n) => files.delete(p.split('/')[0] + '/' + n)); return [200, []]; }
    if (req.method === 'POST' || req.method === 'PUT') { files.set(p, { buf, type }); return [200, { Key: p }]; }
    return files.has(p) ? [200, files.get(p)] : [404, { error: 'not found' }];
  }

  /* ---------- the functions themselves ---------- */
  let base = ''; const env = { SUPABASE_SERVICE_ROLE_KEY: 'service', SUPABASE_ANON_KEY: 'anon', ...(o.google ? { GEMINI_API_KEY: 'made-up' } : {}), FAL_KEY: 'made-up', TX_TICK: 'tick' }, handlers = {}, F0 = globalThis.fetch;
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c); const buf = Buffer.concat(chunks), u = new URL(req.url, base), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const send = (s, b) => { if (b && b.buf) { res.writeHead(s, { ...H, 'content-type': b.type }); return res.end(b.buf); } res.writeHead(s, { ...H, 'content-type': 'application/json' }); res.end(b === null ? '' : JSON.stringify(b)); };
    try {
      if (req.method === 'OPTIONS' && !u.pathname.startsWith('/functions/')) return send(200, {});
      if (u.pathname === '/auth/v1/user') { const w = await claimsOf(req.headers.authorization); return w.claims.sub ? send(200, { id: w.claims.sub, email: 'x@lowi.example', is_anonymous: false, app_metadata: w.claims.app_metadata, user_metadata: {}, aud: 'authenticated', role: 'authenticated', created_at: '2026-01-01T00:00:00Z' }) : send(401, { msg: 'no' }); }
      if (u.pathname.startsWith('/rest/v1/')) return send(...await rest(req, u, buf.toString()));
      if (u.pathname.startsWith('/storage/v1/object/')) return send(...await store(req, u, buf));
      const m = /^\/functions\/v1\/([a-z-]+)/.exec(u.pathname);
      if (m && handlers[m[1]]) {
        const ac = new AbortController(); res.on('close', () => { if (!res.writableEnded) ac.abort(); });
        const r = await handlers[m[1]](new Request(base + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : buf, signal: ac.signal }));
        if (req.method !== 'OPTIONS') { let a = ''; try { a = JSON.parse(buf.toString()).action || ''; } catch { } const k = m[1] + (a ? ':' + a : '') + ' ' + r.status; seen.fn[k] = (seen.fn[k] || 0) + 1; if (o.log && !/ask_state|:line/.test(k)) say('  ', k); }
        const h = Object.fromEntries(r.headers); h['access-control-allow-origin'] = '*'; delete h['content-length']; res.writeHead(r.status, h); if (r.body) for await (const c of r.body) res.write(c); return res.end();
      }
      if (o.extra) { const r = await o.extra(req, u, buf); if (r) return send(...r); }
      send(404, { error: 'nothing here: ' + u.pathname });
    } catch (e) { say('ERR', req.method, req.url.slice(0, 160), e.message); if (!res.headersSent) send(e.http || 500, { message: e.message }); else res.end(); }
  });
  await new Promise((r) => server.listen(o.port || 0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port; env.SUPABASE_URL = base;
  globalThis.fetch = (u, i) => {
    const h = new URL(typeof u === 'string' ? u : u.url || u); if (h.origin === base) return F0(u, i);
    /* 30 Dec 2026, evening: the app's own AI for the instant things, a pretend one: o.google({do, answer_format, kind, model}) -> {answer} or {http} */
    if (o.google && h.hostname === 'generativelanguage.googleapis.com') { const b = JSON.parse(i.body), low = (f) => f && typeof f === 'object' ? Array.isArray(f) ? f.map(low) : Object.fromEntries(Object.entries(f).map(([k, v]) => [k, k === 'type' && typeof v === 'string' ? v.toLowerCase() : low(v)])) : f, f = low((b.generationConfig || {}).responseSchema), ps = Object.keys((f || {}).properties || {}), has = (k) => ps.includes(k);
      const kind = has('transcript') ? 'words' : has('segs') ? 'transcribe' : has('keep') ? 'edit' : has('places') || has('steps') && has('title') ? 'food' : has('scenes') ? 'script' : has('answer') ? 'question' : has('beats') || has('drafts') ? '' : ps.join() === 'say' ? 'hook' : ps.join() === 'text' ? 'translate' : '';
      const say = (b.contents[0].parts || []).map((p) => p.text || '').join('\n'), r = o.google({ do: say, answer_format: f, kind, model: h.pathname }) || {}; seen.google = (seen.google || 0) + 1;
      return new Promise((ok) => setTimeout(() => ok(r.http ? new Response(JSON.stringify({ error: { message: 'quota' } }), { status: r.http }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(r.answer) }] }, finishReason: 'STOP' }] }), { headers: { 'Content-Type': 'application/json' } })), o.slow || 120)); }
    seen.outside.push(h.hostname); if (/generativelanguage|googleapis|openai|anthropic|fal\.run|fal\.ai/i.test(h.hostname)) seen.provider++;
    const r = o.outside && o.outside(h, i); return r ? Promise.resolve(r) : Promise.reject(new Error('outside is closed: ' + h.hostname));
  };
  globalThis.Deno = { env: { get: (k) => env[k] }, serve: (h) => { handlers.__last = h; } }; globalThis.EdgeRuntime = { waitUntil: (p) => { Promise.resolve(p).catch((e) => say('late', e.message)); } };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fn-'));
  for (const n of o.functions || ['studio-mcp', 'studio-ai', 'ai-media', 'knowledge', 'knowledge-voice', 'tx']) {
    const src = SB + 'functions/' + n + '/', dir = path.join(tmp, n); fs.mkdirSync(dir);
    for (const f of fs.readdirSync(src).filter((z) => z.endsWith('.ts'))) fs.writeFileSync(path.join(dir, f.replace(/\.ts$/, '.mjs')), stripTypeScriptTypes(fs.readFileSync(src + f, 'utf8')).replace(/from "\.\/([\w-]+)\.ts"/g, 'from "./$1.mjs"'));
    await import(pathToFileURL(path.join(dir, 'index.mjs')).href); handlers[n] = handlers.__last;
  }
  return { base, db, q: (s, p) => one(() => q(s, p)), x: (s) => one(() => x(s)), files, seen, loaded, env, close: () => { server.close(); globalThis.fetch = F0; fs.rmSync(tmp, { recursive: true, force: true }); return db.close(); },
    usage: () => one(() => q('select feature, sum(n)::int n from public.ai_usage group by 1 order by 1')),
    call: (name, fn, body) => F0(base + '/functions/v1/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-' + name, apikey: 'anon' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) })), F0 };
}
export const SQL = ['studio_lock_20261208.sql', 'ai_take_members_20261230.sql', 'studio_engine_20261210.sql', 'studio_connect_20261227.sql', 'studio_claude_bridge_20261229.sql', 'studio_connect_yes_20261229.sql', 'studio_connect_pass_20261229.sql', 'studio_job_flow_20261229.sql', 'studio_me_20261229.sql', 'studio_connect_state_many_20261229.sql', 'studio_me_place_20261229.sql', 'studio_me_scan_20261231.sql', 'studio_voice_again_20261231.sql', 'studio_job_six_20261231.sql', 'studio_job_six_20261231.sql', 'studio_pass_one_link_20261229.sql', 'studio_job_official_20261230.sql',
  'tx_queue_20261204.sql', 'tx_what_20261205.sql', 'tx_skipped_20261205.sql', 'tx_creators_20261219.sql', 'tx_state_20261223.sql', 'knowledge_20261205.sql', 'knowledge_chat_20261205.sql', 'knowledge_index_20261205.sql', 'studio_ai_asks_20261230.sql', 'studio_pack_20261230.sql', 'studio_video_seconds_20261230.sql', 'ai_share_20261230.sql', 'studio_job_retry_20261230.sql', 'studio_job_text_20261230.sql', 'studio_job_pick_source_20261231.sql', 'studio_job_break_20261231.sql', 'studio_hour_20261231.sql', 'studio_broll_n_20261231.sql', 'studio_job_sent_20261231.sql', 'studio_job_parts_20261231.sql', 'studio_talk_route_20261231.sql', 'studio_job_look_20261231.sql', 'studio_seconds_plan_20270101.sql', 'studio_job_edit_20270101.sql', 'studio_day_film_20270101.sql', 'studio_axiom_20270101.sql', 'studio_week_20270101.sql', 'studio_usage_20270101.sql'];

/* ---------- the assistant ----------
   It knows nothing but the address it was handed. `brain(work)` -> {answer} | {why} | {file: {buf, type}, answer}. */
export function assistant(url, brain, o = {}) {
  const me = { on: true, done: [], key: '', says: [], videos: {} }, get = (u, h) => fetch(u, { headers: h || {} }).then((r) => r.json());
  const F = globalThis.fetch;
  async function loop() {
    const page = await get(url); me.says.push(page.hello || JSON.stringify(page).slice(0, 200));
    if (o.stay !== false) { const k = await get((page.stay_connected.key.match(/https?:\/\/\S+\/key\?name=/) || [''])[0] + 'Muse'); if (!k.access_token) throw new Error('no key: ' + JSON.stringify(k)); me.key = k.access_token; me.mcp = k.mcp; }
    while (me.on) {
      const w = await F(me.mcp + '/work?wait=' + (o.wait || 20), { headers: { Authorization: 'Bearer ' + me.key } }).then((r) => r.json()).catch((e) => ({ error: e.message })); if (!me.on) break;
      const l = w.work || w.asks || w.list || []; if (w.error) { me.says.push(w.error); await new Promise((r) => setTimeout(r, 300)); }
      for (const a of l) {
        if (o.pace) await new Promise((r) => setTimeout(r, o.pace)); const r = await brain(a); if (!r) continue;
        if (r.note) await F(me.mcp + '/answer', { method: 'POST', headers: { Authorization: 'Bearer ' + me.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: a.id, note: r.note }) }).then(() => new Promise((z) => setTimeout(z, o.pace || 0)));
        if (r.file) await F(a.make_file.put_it_at, { method: 'PUT', headers: { 'Content-Type': r.file.type }, body: r.file.buf });
        const back = await F(me.mcp + '/answer', { method: 'POST', headers: { Authorization: 'Bearer ' + me.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: a.id, answer: r.answer, why: r.why }) }).then((z) => z.json());
        me.done.push({ kind: a.kind || a.what, back }); if (back.ok === false) { me.says.push(back.note); console.log('   [the assistant is told]', back.note); }
      }
      const v = w.video_waiting;      /* a whole video: it opens the address and says that it has it (it makes nothing here) */
      if (v && v.open && !me.videos[v.open + v.step]) { me.videos[v.open + v.step] = v; const pg = await get(v.open); me.says.push('video: ' + (pg.steps || []).length + ' steps'); await get(v.open + '/progress?stage=picked_up').catch((e) => me.says.push(e.message)); }
      if (!l.length && w.again !== 'now') await new Promise((r) => setTimeout(r, o.idle || 400));
    }
  }
  me.run = loop().catch((e) => { me.dead = e; console.log('the assistant stopped:', e.message); }); return me;
}
