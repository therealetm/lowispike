'use strict';
/* 30 Dec 2026 (DECISIONS.md "the Creator Studio has no AI of its own"): the Studio's server functions ask the person's OWN assistant
   (supabase/functions/_shared/helper.ts). For tests that run a function against a pretend fetch: the database's side of an ask
   (studio_ask_state, studio_ask_put, the files beside it) with an assistant that answers at once.
     const ai = ownAi((ask) => ({...the answer...}), {on: true});
     fetch: const r = await ai.route(url, init); if (r) return r;
     body:  {...ai.name(), action: ...}      (the name of the tap the phone sends along)
   ask: {kind, step, place, title, prompt, format, files, links, uid}. Answering null or {why} means: it could not be done.
   {hold: true}: the assistant takes nothing until work() is called. {later: true}: the first request always waits (as in real life). .refuse = 'full' | 'day': the line takes no more. */
const { randomUUID } = require('node:crypto');
const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
function ownAi(brain, o = {}) {
  const open = [];
  const me = {
    on: o.on !== false, later: o.later === true, hold: o.hold === true, asks: [], files: {}, steps: {}, stops: [],
    name: () => ({ ask_id: randomUUID(), ui: 'en' }),
    /* the assistant works through what lies there */
    async work() { for (const [row, ask] of open.splice(0)) { if (row.state !== 'queued') continue; const a = await brain(ask, me.asks.indexOf(ask) + 1); if (row.state !== 'queued') continue; if (a && a.why && Object.keys(a).length === 1 || a == null) { row.state = 'failed'; row.why = a ? a.why : 'silent'; } else { row.state = 'done'; row.answer = a; } } },
    async route(u, init = {}) {
      u = String(u);
      if (u.endsWith('/rpc/studio_ask_state')) { const b = JSON.parse(init.body); return json({ asks: (me.steps[b.p_uid + b.p_ask] || []).map(x => ({ id: x.id, step: x.step, state: x.state, answer: x.answer, keep: x.keep, why: x.why })), line: { on: me.on } }); }
      if (u.endsWith('/rpc/studio_ask_put')) {
        const b = JSON.parse(init.body); if (!me.on) return json({ error: 'connect' }); if (me.refuse) return json({ error: me.refuse });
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
