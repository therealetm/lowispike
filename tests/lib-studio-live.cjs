'use strict';
/* 10 Dec 2026 (owner message 13: one Studio screen): runs studio/live-core.js + studio/live.js for real in a pretend page with a pretend
   server (no network, no accounts). Used by tests/studio-live.test.cjs and tests/studio-chat.test.cjs.
   server(body, url, n) returns a Response (or throws). Timers run at once (the 50 ms replay and the 3 s recovery poll), the 1 s clock
   never ticks.
   30 Dec 2026: with door(body) the phone's studio/helper.js runs too (the real one: it waits for the person's own assistant and sends the
   same request again); door answers what studio-mcp would ({action: 'ask_state' | 'ask_stop'}). Its slow clocks (from 1.5 s) never hold
   a test up. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LC_SRC = R('studio/live-core.js'), LIVE_SRC = R('studio/live.js'), HELP_SRC = R('studio/helper.js');
const enc = new TextEncoder();
function sse(chunks, status) {
  return new Response(new ReadableStream({ start(c) { chunks.forEach((ch) => c.enqueue(enc.encode(ch))); c.close(); } }), { status: status || 200, headers: { 'content-type': 'text/event-stream' } });
}
function js(obj, status) { return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json' } }); }
const frame = (type, data) => 'event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n';
function harness(opt) {
  opt = opt || {};
  const store = Object.assign({}, opt.store || {}), calls = [], got = [], ends = [], gates = [], asks = [];
  const ctx = {
    console, TextDecoder, TextEncoder, ReadableStream, Response, Headers, AbortController,
    setTimeout: (f, ms) => { if (opt.door && ms >= 1500) { const t = setTimeout(f, ms); t.unref(); return t; } return setTimeout(f, 0); }, clearTimeout, setInterval: () => 0, clearInterval: () => { },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { onLine: opt.offline ? false : true }, matchMedia: () => ({ matches: !!opt.reduced }), document: opt.door ? { hidden: false, body: null, addEventListener() { } } : {},
    fetch: async (url, init) => { if (init.signal && init.signal.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' }); const body = JSON.parse(init.body); calls.push({ url: String(url), body, headers: init.headers }); return opt.server(body, String(url), calls.length); }
  };
  ctx.window = ctx;
  ctx.STUDIO = { L: opt.L || 'en', esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), tok: () => Promise.resolve('tk'), SBURL: 'https://sb.test', PUBKEY: 'pk' };
  if (opt.noStream) ctx.ReadableStream = undefined;
  const said = [];
  if (opt.door) Object.assign(ctx, { DOMException, StudioConnectCore: require('../studio/connect-core.js'), StudioConnect: { call: async (b) => { said.push(b); return opt.door(b); }, links: async () => 0 } });
  vm.createContext(ctx); vm.runInContext(LC_SRC, ctx); if (opt.door) vm.runInContext(HELP_SRC, ctx); vm.runInContext(LIVE_SRC, ctx);
  const LV = ctx.StudioLive; let sig = opt.sig || 'S1';
  LV.hook({ sig: () => sig, text: (d, run) => got.push({ d, run }), done: (fin, run) => ends.push({ fin, run }), gate: () => gates.push(1), askWrite: (q) => asks.push(q) });
  const host = { attrs: {}, hidden: false, innerHTML: '', className: '', setAttribute(k, v) { this.attrs[k] = String(v); }, addEventListener() { }, querySelector() { return null; } };
  return {
    ctx, LV, calls, got, ends, gates, asks, store, host, said,
    setSig: (s) => { sig = s; },
    wait: async (pred, ms) => { const end = Date.now() + (ms || 5000); while (!pred() && Date.now() < end) await new Promise((r) => setTimeout(r, 1)); return pred(); },   /* up to ms (5 s) */
    plain: (x) => JSON.parse(JSON.stringify(x))
  };
}
module.exports = { harness, sse, js, frame, LC_SRC, LIVE_SRC };
