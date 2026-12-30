'use strict';
/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the Studio's server functions ask the person's OWN assistant
   (supabase/functions/_shared/helper.ts). For tests that run a function against a pretend fetch: the database's side of an ask
   (studio_ask_state, studio_ask_put, the files beside it) with an assistant that answers at once.
     const ai = ownAi((ask) => ({...the answer...}), {on: true});
     fetch: const r = await ai.route(url, init); if (r) return r;
     body:  {...ai.name(), action: ...}      (the name of the tap the phone sends along)
   ask: {kind, step, place, title, prompt, format, files, links, uid}. Answering null or {why} means: it could not be done.
   {hold: true}: the assistant takes nothing until work() is called. {later: true}: the first request always waits (as in real life). .refuse = 'full' | 'day': the line takes no more. */
/* 30 Dec 2026, evening (DECISIONS.md "instant things: the app's own AI again"): the instant things are answered by the app's own AI at Google
   and cost one of the daily share. Both are pretended here too: route() answers the two addresses, .quick holds what Google was asked
   ({model, prompt, files: [{mime, b64}], links: [{url, from, to}], format, conf}), .takes / .gives the share's counting. The answer comes
   from o.quick(ask, n), else from the same brain ({quick: true} in the ask); {http: 429, day: true} | {http: 400, say} | {cut: true, text}
   | {finish: 'SAFETY'} play its troubles. .share = {ok: false, why: 'mine', ...} is a share that is used up. o.noKey: a server without a key
   (env() leaves it out), so everything goes to the assistant. */
const { randomUUID } = require('node:crypto');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
function ownAi(brain, o = {}) {
  const open = [];
  const me = {
    quick: [], takes: [], gives: [], share: { ok: true, of: 20, used: 1, left: 19, member: false, owner: false, on: true, until: '2026-12-31T23:00:00Z' },
    on: o.on !== false, later: o.later === true, hold: o.hold === true, asks: [], files: {}, steps: {}, stops: [],
    name: () => ({ ask_id: randomUUID(), ui: 'en' }),
    /* the assistant works through what lies there */
    async work() { for (const [row, ask] of open.splice(0)) { if (row.state !== 'queued') continue; const a = await brain(ask, me.asks.indexOf(ask) + 1); if (row.state !== 'queued') continue; if (a && a.why && Object.keys(a).length === 1 || a == null) { row.state = 'failed'; row.why = a ? a.why : 'silent'; } else { row.state = 'done'; row.answer = a; } } },
    async route(u, init = {}) {
      u = String(u);
      if (u.endsWith('/rpc/ai_share_take')) { me.takes.push(JSON.parse(init.body)); return json(me.share); }
      if (u.endsWith('/rpc/ai_share_give')) { me.gives.push(JSON.parse(init.body)); return json(me.share); }
      if (/^https:\/\/generativelanguage\.googleapis\.com\//.test(u)) {
        const b = JSON.parse(init.body), parts = b.contents[0].parts, conf = b.generationConfig;
        const ask = { quick: true, model: decodeURIComponent((/models\/([^:]+):/.exec(u) || [])[1]), prompt: parts[parts.length - 1].text, conf, format: conf.responseSchema || null, key: new Headers(init.headers).get('x-goog-api-key'),
          files: parts.filter(p => p.inlineData).map(p => ({ mime: p.inlineData.mimeType, b64: p.inlineData.data })), links: parts.filter(p => p.fileData).map(p => ({ url: p.fileData.fileUri, from: p.videoMetadata && p.videoMetadata.startOffset, to: p.videoMetadata && p.videoMetadata.endOffset })) };
        me.quick.push(ask); const a = await (o.quick || brain)(ask, me.quick.length);
        if (a && a.http) return json({ error: { message: a.say || (a.http === 429 ? 'Quota exceeded' : 'no'), details: a.day ? [{ quotaId: 'GenerateRequestsPerDayPerProject' }] : a.http === 429 ? [{ retryDelay: '7s' }] : [] } }, a.http);
        if (a && a.finish) return json({ candidates: [{ finishReason: a.finish, content: { parts: [] } }] });
        return json({ candidates: [{ finishReason: a && a.cut ? 'MAX_TOKENS' : 'STOP', content: { parts: [{ text: 'a thought', thought: true }, { text: conf.responseSchema ? JSON.stringify(a) : String(a && a.text != null ? a.text : a || '') }] } }] });
      }
      if (u.endsWith('/rpc/studio_ask_state')) { const b = JSON.parse(init.body); return json({ asks: (me.steps[b.p_uid + b.p_ask] || []).map(x => ({ id: x.id, step: x.step, state: x.state, answer: x.answer, keep: x.keep, why: x.why })), line: { on: me.on } }); }
      if (u.endsWith('/rpc/studio_ask_put')) {
        const b = JSON.parse(init.body); if (!me.on && b.p_body.wait !== true) return json({ error: 'connect' });   /* studio_pack_20261230.sql: a batch may lie waiting */
        if (me.refuse) return json({ error: me.refuse });
        const ask = { uid: b.p_uid, name: b.p_ask, step: b.p_step, kind: b.p_kind, place: b.p_place, title: b.p_title, prompt: b.p_body.prompt, format: b.p_body.format, files: b.p_body.files || [], links: b.p_body.links || [], out: b.p_body.out || null, lang: b.p_body.lang, keep: b.p_keep };
        me.asks.push(ask); const row = { id: randomUUID(), step: b.p_step, keep: b.p_keep, state: 'queued', answer: null, why: null }; (me.steps[b.p_uid + b.p_ask] = me.steps[b.p_uid + b.p_ask] || []).push(row);
        open.push([row, ask]); if (!me.hold) await me.work();
        return me.hold || me.later || row.state === 'failed' ? json({ ...row, answer: null, state: 'queued' }) : json(row);
      }
      /* the page's Stop: what nobody finished yet is taken back */
      if (u.endsWith('/rpc/studio_ask_stop')) { const b = JSON.parse(init.body); me.stops.push(b.p_ask); for (const x of me.steps[b.p_uid + b.p_ask] || []) if (x.state === 'queued') x.state = 'stopped'; return json([]); }
      if (/\/storage\/v1\/object\/studio-assistant/.test(u)) { if ((init.method || 'GET') === 'POST') me.files[u.split('/studio-assistant/')[1]] = init.body; return json({}); }
      return null;
    }
  };
  return me;
}
module.exports = { ownAi };
