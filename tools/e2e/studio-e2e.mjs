/* Every AI action of the Creator Studio, as a paying member and as a member the owner let in, on the real server code (studio-world.mjs):
   connect once with the address the app hands out, then each action; counts what was asked of any AI provider and of the app's daily
   counters (both must be zero). By hand: see studio-world.mjs. */
import crypto from 'crypto'; import { world, assistant, PEOPLE } from './studio-world.mjs'; import { brain, WAV } from './studio-brain.mjs';
setTimeout(() => { console.log('stopped after ' + (process.env.MAX || 55) + ' s'); process.exit(2); }, (process.env.MAX || 55) * 1000);
let fails = 0; const ok = (c, m, x) => { if (!c) { fails++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } else console.log('ok  ', m); };
const w = await world({ log: !!process.env.LOG, lax: false, outside: (u) => u.hostname === 'www.youtube.com' && u.pathname === '/oembed' ? new Response(JSON.stringify({ title: 'Three soups in ten minutes', author_name: 'Aylin' }), { headers: { 'Content-Type': 'application/json' } }) : null });
const JPG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
/* the phone: one tap = one name; 202 -> watch -> the same request again */
async function tap(name, fn, body) {
  const id = body.run || crypto.randomUUID(), t0 = Date.now(), b = { ...body, ask_id: id, ui: 'en' }; let waits = 0, notes = [];
  for (let i = 0; i < 14; i++) {
    const r = await w.call(name, fn, i && b.audio ? { ...b, audio: '' } : b); if (r.status !== 202) return { ...r, id, waits, notes, ms: Date.now() - t0 };
    waits++; let seen = '';
    for (let k = 0; k < 60; k++) { const s = (await w.call(name, 'studio-mcp', { action: 'ask_state', ask: id, seen, wait: 10 })).body; seen = s.key; if (s.note && !notes.includes(s.note)) notes.push(s.note); if (s.state !== 'queued' && s.state !== 'working') break; }
  }
  return { status: 0, body: { error: 'never ended' }, id, waits };
}
const SEGS = [{ t: 'Nobody told me soup could be this fast', d: 2.4 }, { t: 'um', d: 0.4 }, { t: 'I cut one carrot and one onion', d: 2.1 }, { t: 'and ten minutes later my whole kitchen smelled like Sunday', d: 3.2 }];
const VID = 'nobody tells you this but the best soup of my life took ten minutes. i cut one carrot, one onion, i forgot the salt twice and my grandma still asked for the recipe. so if you are tired tonight, make this one and tell me what she says.';
const POOL = ['I cooked for one and ate for three', 'my grandma never measured anything and she was right', 'nobody told me soup could taste like a holiday', 'I burned the rice and invented dinner', 'the cheapest meal I know is also the best one', 'my mother called and asked for MY recipe'].map((t, i) => ({ id: 'P' + i, text: t, who: i % 2 ? '@aylin.example' : '@sam.example', views: 900000 - i * 1000, pl: [], kind: 'broll' }));
const READ = { hook: 'nobody tells you this but the best soup of my life took ten minutes.', hookKind: 'secret', why: 'It opens with a small secret and shows the pot at once.', beats: [{ k: 'hook', what: 'A small secret about cooking' }, { k: 'show', what: 'The pot, close to the camera' }, { k: 'ask', what: 'Asks people to try it' }], voice: { pace: 'fast', tone: ['warm'], how: 'Short sentences, like telling a friend.' }, look: 'kitchen', lookSay: 'At a kitchen counter, daylight.' };
const ACTIONS = [
  ['texts for clips', 'studio-ai', { action: 'write', run: 1, kind: 'broll', stream: false, lang: 'en', ask: 'soup in ten minutes', targets: [{ id: 'a', sec: 8 }, { id: 'b', sec: 10 }], pool: POOL, account: { id: 'x1', name: 'Lena', handle: 'lena.example', bio: 'I cook quick soups after work', about: 'Soups after work. Tired evenings, one pot.' } }, (b) => b.done.texts.length === 2 && b.done.texts.every((t) => t.text)],
  ['short texts (older way)', 'studio-ai', { action: 'captions', lang: 'en', clips: [{ sec: 8 }], examples: [{ screen: 'I cooked for one and ate for three' }], say: 'soup' }, (b) => b.texts && b.texts[0]],
  ['spoken lines', 'studio-ai', { action: 'spoken', lang: 'en', n: 3, examples: [{ screen: 'I cooked for one and ate for three' }], say: 'soup' }, (b) => b.texts && b.texts.length > 0],
  ['translate', 'studio-ai', { action: 'translate', text: 'Soup in ten minutes', to: 'de' }, (b) => /Suppe/.test(b.text)],
  ['the words of a YouTube video', 'studio-ai', { action: 'words', link: 'https://www.youtube.com/watch?v=abcdefghijk' }, (b) => /carrot/.test(b.transcript) && b.author === 'Aylin'],
  ['in your words', 'studio-ai', { action: 'remix', lang: 'en', text: VID, bio: 'I cook quick soups' }, (b) => b.ok && JSON.stringify(b).length > 40],
  ['a creator\'s style', 'studio-ai', { action: 'style', lang: 'en', text: 'Try my carrot soup tonight', who: '@aylin.example', examples: ['I cooked for one and ate for three', 'my grandma never measured anything', 'soup is a hug you can drink'] }, (b) => b.ok],
  ['how a video is built', 'studio-ai', { action: 'fill', lang: 'en', transcript: VID, link: 'https://www.tiktok.com/@aylin.example/video/7000000000000000001' }, (b) => b.ok && b.hook, 'owner'],
  ['a recording to text', 'studio-ai', { action: 'transcribe', audio: WAV.toString('base64') }, (b) => b.segs && b.segs.length === 2],
  ['the smart cut', 'studio-ai', { action: 'edit', hook: 'soup in ten minutes', segs: SEGS, target: 15 }, (b) => b.keep && b.keep.length > 1],
  ['food photo to labels', 'ai-media', { action: 'plan', room: 'studio', food: JPG, lang: 'en', spots: true }, (b) => b.title && b.steps.length >= 3 && b.spots],
  ['why a video works', 'ai-media', { action: 'remix_read', words: { transcript: VID, caption: 'soup' }, lang: 'en' }, (b) => b.read && b.read.hook],
  ['a script', 'ai-media', { action: 'remix_script', read: READ, thing: { name: 'my carrot soup', gives: 'dinner in ten minutes' }, lang: 'en', n: 2, me: {} }, (b) => b.scenes && b.scenes.length === 2],
  ['another first line', 'ai-media', { action: 'remix_hook', read: READ, thing: { name: 'my carrot soup', gives: 'dinner in ten minutes' }, lang: 'en', n: 2, me: {}, scenes: [{ say: 'I was so tired tonight.' }, { say: 'Try it and tell me.' }] }, (b) => b.say],
  ['the voice of a video', 'knowledge-voice', { action: 'voice', text: 'Carrot soup. One carrot, one onion, ten minutes.', lang: 'en' }, (b) => /asks/.test(b.url || '')],
  ['a question to the knowledge', 'knowledge', { action: 'ask', q: 'What makes a good first line?', lang: 'en' }, (b) => b.answer && b.answer.length > 10]
];
/* what lies in the knowledge: one made-up guide */
await w.x(`insert into public.knowledge_docs(id, owner, title, file_name, path, bytes, status, pages, chars, text, created_at) values ('30000000-0000-4000-8000-000000000001','${PEOPLE.owner}','First lines that work','lines.pdf','owner/lines.pdf',1000,'ready',1,200,'A good first line names one small true thing. Say it in ten words or less, then show the thing itself.',now()) on conflict do nothing;`).catch((e) => console.log('knowledge doc:', e.message));
await w.x(`insert into public.knowledge_chunks(key, n, text) select key, 0, 'A good first line names one small true thing.' from public.knowledge_items limit 1`).catch((e) => console.log('knowledge chunk:', e.message));
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, out = [];
for (const [name, what] of [['lena', 'the €99 member'], ['tom', 'the member who was let in'], ['owner', 'the owner']].filter((p) => !process.env.WHO || p[0] === process.env.WHO)) {
  console.log('--- ' + what);
  const r0 = await tap(name, 'studio-ai', { action: 'translate', text: 'Hi', to: 'de' }); ok(r0.status === 428 && r0.body.error === 'connect_first', 'nobody connected: the connect page is asked for, nothing else happens', r0);
  const p = (await w.call(name, 'studio-mcp', { action: 'pass_open' })).body, muse = assistant(p.url, brain, { wait: 20, idle: 300, pace: 30 }); let on = false;
  for (let i = 0; i < 40 && !on; i++) { on = (await w.call(name, 'studio-mcp', { action: 'link_state' })).body.on; if (!on) await new Promise((r) => setTimeout(r, 150)); } ok(on, 'one address opened by the assistant: connected for good', muse.dead && String(muse.dead));
  await w.call(name, 'studio-mcp', { action: 'line', open: true });
  for (const [title, fn, body, good, whom] of ACTIONS) {
    if (whom && whom !== name) continue; if (only && !only.test(title)) continue; const b = { ...body }; if (b.run === 1) b.run = crypto.randomUUID();
    const r = await tap(name, fn, b); let fine = r.status === 200; try { fine = fine && !!good(r.body); } catch { fine = false; } out.push([name, title, r.ms, r.waits]); ok(fine, title + ' (' + r.ms + ' ms, ' + r.waits + ' step' + (r.waits === 1 ? '' : 's') + ')', { status: r.status, body: r.body, says: muse.says.slice(-2) });
  }
  muse.on = false;
}
/* a normal user of the free app never gets here */
const a = await tap('ana', 'studio-ai', { action: 'translate', text: 'Hi', to: 'de' }); ok(a.status === 403, 'a person without a membership is refused', a);
const use = await w.usage(); ok(!use.length, 'the app\'s own daily AI counters stayed at zero', use);
ok(w.seen.provider === 0, 'calls to any AI provider: ' + w.seen.provider); console.log('outside addresses asked for:', [...new Set(w.seen.outside)].join(', ') || 'none');
console.log('asks done by their own assistant:', (await w.q("select kind, count(*)::int n from public.studio_ai_asks where state = 'done' group by 1 order by 1")).map((r) => r.kind + ' ' + r.n).join(', '));
console.log(fails ? fails + ' FAILED' : 'all fine'); setTimeout(() => process.exit(fails ? 1 : 0), 200);
