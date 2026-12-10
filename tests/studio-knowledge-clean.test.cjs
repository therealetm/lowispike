// 9 Dec 2026 (Emmanuel: "I should be able to delete and add agent files ... the knowledge space, it looks very dirty. It looks very
// scattered ... Notebook LM is what we're trying to defeat ... make it organized"): Studio > Knowledge is one tidy page: one chat,
// one Add button, one row per source grouped by kind, and the owner's agent files can be added, edited and deleted there.
/* changed 10 Dec 2026 (owner message 13: one Studio screen ...): the chat with Misty is gone (questions go through the dock field: Ask your
   Knowledge), so Knowledge has no Talk button and no per-source Ask; Add has no Agent file option; Back is the Studio's one round Back.
   Tests 1, 2, 4, 5 and 6 pin that; 3 and 7 are unchanged. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const j = R('studio/knowledge.js'), fn = R('supabase/functions/knowledge/index.ts');

/* runs the tab for real against a tiny pretend page: ROOT.innerHTML is what the person would see */
function boot(level, data, lang) {
  const calls = [], root = {innerHTML: '', contains: () => true}, listeners = {};
  const el = () => ({style: {}, classList: {add() {}, remove() {}, toggle() {}, contains: () => false}, setAttribute() {}, addEventListener() {}, appendChild() {}, hidden: true, innerHTML: '', querySelector: () => null, querySelectorAll: () => []});
  const body = el(), D = {getElementById: () => null, createElement: el, head: el(), body, hidden: false, addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }};
  const res = (jn, ok) => Promise.resolve({ok: ok !== false, status: ok === false ? 400 : 200, json: () => Promise.resolve(jn), text: () => Promise.resolve(JSON.stringify(jn))});
  const W = {document: D, addEventListener() {}, localStorage: {getItem: () => null, setItem() {}}, location: {hash: ''}, history: {pushState() {}, back() {}, go() {}},
    STUDIO: {L: lang || 'en', esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), tab: () => 'knowledge', tok: () => Promise.resolve('t'), SBURL: 'https://x.invalid', PUBKEY: 'k', toast: m => calls.push({toast: m})}};
  const fetch = (u, init) => {
    const b = typeof init.body === 'string' ? JSON.parse(init.body) : {}; calls.push({u: u.replace('https://x.invalid', ''), b});
    if (/rpc\/agent_file_mine/.test(u)) return res(level === 'owner' ? {status: 'owner', cards: data.ag} : {status: 'locked'});
    if (/rpc\/agent_file_save/.test(u)) { if (b.p_delete) data.ag = data.ag.filter(c => c.id !== b.p_id); else data.ag.push({id: b.p_id, title: b.p_title, text: b.p_body}); return res(null); }
    if (b.action === 'list') return res({ok: true, level, tx: data.tx, pdf: data.pdf, can: data.can});
    if (b.action === 'remove') { data.pdf = data.pdf.filter(p => p.id !== b.id); return res({ok: true}); }
    return res({ok: true});
  };
  new Function('window', 'document', 'fetch', 'localStorage', 'navigator', 'location', 'history', 'setTimeout', 'FormData', j)(W, D, fetch, W.localStorage, {}, W.location, W.history, setTimeout, function () {});
  const click = (kn, id, f) => { const b = {dataset: {kn, id, f}}; listeners.click.forEach(h => h({target: {closest: () => b}, preventDefault() {}, stopPropagation() {}})); };
  return {W, root, calls, click, data, tick: () => new Promise(r => setTimeout(r, 20))};
}
const DATA = () => ({tx: [{id: 'tx:1', kind: 'channel', title: 'A channel', count: 42}, {id: 'tx:2', kind: 'links', title: 'Old <b>batch</b>', count: 1, hidden: true}],
  pdf: [{id: 'pdf:1', kind: 'pdf', title: 'A book', count: 128, bytes: 4300000, status: 'ready'}], ag: [{id: 'c1', title: 'Hook remix', text: 'one two three'}], can: ['rename']});

test('the owner sees no chat, one Add button and every source once: grouped, with its kind and size', async () => {
  const k = boot('owner', DATA()); k.W.StudioKnowledge.render(k.root); await k.tick();
  const h = k.root.innerHTML;
  assert.strictEqual(h.split('data-kn="talk"').length - 1, 0); assert.strictEqual(h.split('data-kn="addpage"').length - 1, 1);
  assert.strictEqual(h.split('class="kx-row').length - 1, 4);
  assert.match(h, /Channel · 42 videos/); assert.match(h, /PDF · 128 pages · 4\.1 MB/); assert.match(h, /Agent file · 3 words/); assert.match(h, /hidden from Misty/);
  assert.match(h, /The AI reads these 2 sources when it writes and answers\./);   // the hidden batch and the agent file are not counted
  assert.match(h, /Old &lt;b>batch&lt;\/b>/);   // names are escaped
  assert.doesNotMatch(h, /data-kn="(del|dl|hide|one)"/);   // a closed row shows no buttons: the list stays tidy
  ['All<span>4', 'Videos<span>2', 'PDFs<span>1', 'Agent files<span>1'].forEach(x => assert.ok(h.includes(x), x));
});
test('a tap on a row opens its buttons; delete asks once in the row (no pop-up) and then deletes', async () => {
  const k = boot('owner', DATA()); k.W.StudioKnowledge.render(k.root); await k.tick();
  k.click('open', 'pdf:1'); let h = k.root.innerHTML;
  ['dl', 'ren', 'del'].forEach(x => assert.ok(h.includes('data-kn="' + x + '" data-id="pdf:1"'), x)); assert.ok(!h.includes('data-kn="one"'), 'no per-source Ask: the dock asks');
  k.click('del', 'pdf:1'); h = k.root.innerHTML;
  assert.match(h, /Delete this PDF\? Misty stops using it\./); assert.match(h, /data-kn="delyes"/); assert.match(h, /data-kn="delno"/);
  assert.ok(!k.calls.some(c => c.b && c.b.action === 'remove'));
  k.click('delno', 'pdf:1'); assert.doesNotMatch(k.root.innerHTML, /delyes/);
  k.click('del', 'pdf:1'); k.click('delyes', 'pdf:1'); await k.tick();
  assert.ok(k.calls.some(c => c.b && c.b.action === 'remove' && c.b.id === 'pdf:1')); assert.doesNotMatch(k.root.innerHTML, /A book/);
  assert.doesNotMatch(j, /W\.confirm/);
});
test('agent files: the owner copies, edits and deletes them here; deleting calls agent_file_save with p_delete', async () => {
  const k = boot('owner', DATA()); k.W.StudioKnowledge.render(k.root); await k.tick();
  k.click('open', 'ag:c1'); const h = k.root.innerHTML;
  ['agcopy', 'agedit', 'del'].forEach(x => assert.ok(h.includes('data-kn="' + x + '" data-id="ag:c1"'), x));
  k.click('del', 'ag:c1'); assert.match(k.root.innerHTML, /Delete this agent file\?/);
  k.click('delyes', 'ag:c1'); await k.tick();
  const d = k.calls.find(c => /agent_file_save/.test(c.u || ''));
  assert.deepStrictEqual(d.b, {p_id: 'c1', p_delete: true}); assert.doesNotMatch(k.root.innerHTML, /Hook remix/);
  // adding: the same database function the Agent tab uses, a new id, name and text both needed
  assert.match(j, /if \(!title \|\| !text\) return S\.toast\(t\('agNeed'\)\);/);
  assert.match(j, /rpc\('agent_file_save', \{p_id: cid, p_title: title, p_body: text\}\)/);
});
test('members see the sources but no Add, no Delete and no agent files; Rename only shows when the server offers it', async () => {
  const d = DATA(); d.tx = d.tx.filter(x => !x.hidden);
  const k = boot('member', d, 'de'); k.W.StudioKnowledge.render(k.root); await k.tick();
  let h = k.root.innerHTML;
  assert.doesNotMatch(h, /addpage/); assert.doesNotMatch(h, /Hook remix/); assert.match(h, /Quellen/); assert.doesNotMatch(h, /Mit Misty über Content reden/); assert.match(h, /Die KI liest diese 2 Quellen, wenn sie schreibt und antwortet\./);
  assert.ok(!k.calls.some(c => /agent_file/.test(c.u || '')));
  k.click('open', 'pdf:1'); h = k.root.innerHTML; assert.match(h, /data-kn="dl"/); assert.doesNotMatch(h, /data-kn="(del|ren|hide)"/);
  const d2 = DATA(); delete d2.can;
  const o = boot('owner', d2); o.W.StudioKnowledge.render(o.root); await o.tick(); o.click('open', 'pdf:1');
  assert.doesNotMatch(o.root.innerHTML, /data-kn="ren"/); assert.match(o.root.innerHTML, /data-kn="del"/);
});
test('empty and failed states say in words what is missing', async () => {
  const k = boot('owner', {tx: [], pdf: [], ag: []}); k.W.StudioKnowledge.render(k.root);
  assert.match(k.root.innerHTML, /Loading…/); await k.tick();
  assert.match(k.root.innerHTML, /No sources yet/); assert.match(k.root.innerHTML, /Add a PDF or a video link\./); assert.match(k.root.innerHTML, /Nothing for the AI to read yet\./);
  const m = boot('none', {tx: [], pdf: [], ag: []}, 'es'); m.W.StudioKnowledge.render(m.root); await m.tick();
  assert.match(m.root.innerHTML, /Aún no hay fuentes/); assert.doesNotMatch(m.root.innerHTML, /addpage/);
  const p = boot('owner', DATA()); p.W.StudioKnowledge.render(p.root); await p.tick(); p.data.pdf = []; p.click('retry'); await p.tick(); p.click('f', '', 'pdf');
  assert.match(p.root.innerHTML, /No PDFs yet\./);
});
test('Add is a full page with the one round Back, never a sheet: PDF or a video or channel link (no Agent file option)', () => {
  assert.match(j, /el\.id = 'kxpage'/); assert.match(j, /data-kn="back" aria-label="/);
  assert.match(j, /opt\('add', 'pdf'[^]*?opt\('golink', 'video'/); assert.doesNotMatch(j, /opt\('goagent'/);
  /* the Studio's page stack (studio/pages.js) owns the history step and the round Back; Knowledge steps back inside itself */
  assert.doesNotMatch(j, /history\.pushState\(\{kx: p\}, ''\)/); assert.match(j, /back: function \(\) \{ if \(ST\.page\) \{ step\(\); return true; \} return false; \}/);
  assert.match(R('studio/pages.js'), /if \(el\.id === 'kxpage' && W\.StudioKnowledge && W\.StudioKnowledge\.back\) \{ W\.StudioKnowledge\.back\(\); return; \}/);
  assert.match(j, /StudioWords\.mount\(WHOST, jobExtra\)/);
  // every new line exists in English, German and Spanish
  const T = j.slice(j.indexOf('var T = {'), j.indexOf('var t = function'));
  (T.match(/\w+: \[[^\]]*\]/g) || []).forEach(x => assert.strictEqual((x.match(/'(?:[^'\\]|\\.)*'/g) || []).length, 3, x.slice(0, 40)));
});
test('server: rename is owner only, PDFs only, and the list says the server can do it', () => {
  const after = fn.slice(fn.indexOf('if (w.level !== "owner") return out(req, 403, { error: "owner_only" });\n    if (body.action === "remove")'));
  assert.ok(after.indexOf('body.action === "rename"') > 0);
  assert.match(fn, /if \(!id\.startsWith\("pdf:"\) \|\| !UUID\.test\(id\.slice\(4\)\) \|\| !title\) return out\(req, 400/);
  assert.match(fn, /knowledge_docs\?id=eq\." \+ id\.slice\(4\), \{ method: "PATCH", body: \{ title \} \}/);
  assert.match(fn, /can: \["rename"\]/);
});
