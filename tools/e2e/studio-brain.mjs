/* What the stand-in assistant answers (30 Dec 2026): made-up, but it reads the work it was given and fills the shape it was asked for. */
function wav() { const n = 8000 * 3, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(i / 6)), 44 + i * 2); return b; }
export const WAV = wav();
const SAY = ['I came home so tired and one carrot saved my whole evening', 'my grandma tasted this soup and asked me for the recipe', 'nobody believed me until the pot was empty after ten minutes', 'I forgot the salt twice and they still wanted more', 'I used to order food every Monday until I tried this pot', 'the smell alone made my neighbour knock on my door', 'I made this soup by mistake and now it is our Friday', 'three spoons in and my brother stopped talking for once', 'I almost threw the onion away and it became the best part', 'my kitchen is tiny and this soup does not care at all'];
let turn = 0; const line = () => SAY[turn++ % SAY.length];
function fill(f, key = '', deep = 0) {
  if (!f || deep > 8) return null; if (f.enum) return f.enum[0];
  if (f.type === 'object') return Object.fromEntries(Object.entries(f.properties || {}).map(([k, v]) => [k, fill(v, k, deep + 1)]));
  if (f.type === 'array') return [fill(f.items, key, deep + 1), fill(f.items, key, deep + 1)];
  if (f.type === 'number' || f.type === 'integer') return 1; if (f.type === 'boolean') return true; return line();
}
export function brain(a) {
  const say = a.do || '', props = Object.keys((a.answer_format || {}).properties || {});
  if (process.env.SHOW) console.log('   [work]', a.kind, props.join(','), '|', say.slice(0, 160).replace(/\n/g, ' '));
  if (a.kind === 'translate') return { answer: { text: 'Suppe in zehn Minuten' } };
  if (a.kind === 'words') return { note: 'watching the video', answer: Object.assign(fill(a.answer_format), { transcript: 'I cut one carrot and one onion. Ten minutes later we ate.', onscreen: 'soup in ten minutes' }) };
  if (a.kind === 'transcribe') return { answer: { segs: [{ s: 0, e: 1.4, t: 'soup in ten minutes', f: false }, { s: 1.6, e: 2, t: 'um', f: true }] } };
  if (a.kind === 'edit') return { answer: { keep: [0, 2, 3], why: 'It starts with the surprise.' } };
  if (a.kind === 'food') return { answer: { title: 'Carrot soup', steps: ['Bowl', 'Carrot soup', 'Cream', 'Herbs'], places: [{ x: 50, y: 80 }, { x: 50, y: 55 }, { x: 40, y: 45 }, { x: 60, y: 40 }].map((p) => { const it = a.answer_format.properties.places; return it ? Object.assign(fill(it.items), p) : p; }), box: fill((a.answer_format.properties || {}).box) } };
  if (a.kind === 'voice') return { file: { buf: WAV, type: 'audio/wav' }, answer: { done: true } };
  if (a.kind === 'question') return { answer: { answer: 'A good first line names one small true thing [1].' } };
  if (a.kind === 'hook') return { answer: { say: 'I was too tired to cook tonight, so I did this.' } };
  if (a.kind === 'script') return { answer: Object.assign(fill(a.answer_format), { scenes: [['hook', 'You look up from the counter, one carrot in your hand.', 'I was too tired to cook tonight, so I did this instead.'], ['ask', 'You lift a spoon of soup and smile.', 'My carrot soup, ten minutes. Make it and tell me how it went.']].map((x) => ({ beat: x[0], act: x[1], say: x[2] })), look: 'kitchen', lookWhy: 'You eat it in the kitchen' }) };
  if (props.includes('beats')) return { answer: Object.assign(fill(a.answer_format), { hook: 'nobody tells you this but the best soup of my life took ten minutes.', hookKind: 'claim', why: 'It opens with a small secret and shows the pot at once.', beats: [{ k: 'hook', what: 'A small secret about cooking' }, { k: 'show', what: 'The pot, close to the camera' }, { k: 'ask', what: 'Asks people to try it' }], voice: { pace: 'fast', tone: ['warm'], how: 'Short sentences, like telling a friend.' }, look: 'kitchen', lookSay: 'At a kitchen counter, daylight.' }) };
  if (props.includes('drafts')) {      /* the texts: two lines each, the second one turns the first around */
    const n = Math.max(1, ...[...say.matchAll(/(?:SLOT|Slot|slot)\s*"?:?\s*(\d+)/g)].map((m) => +m[1]).filter((x) => x < 13)), c = Math.max(1, +(/(\d+) (?:drafts|candidates|versions)/.exec(say) || [])[1] || 2);
    return { note: 'writing your texts', answer: { drafts: Array.from({ length: n * Math.min(3, c) }, (_, i) => { const t = TWO[turn++ % TWO.length]; return { slot: (i % n) + 1, cand: Math.floor(i / n) + 1, map: 'tired evening -> soup', point: t[2], lines: [t[0], t[1]], outline: ['the evening', 'the pot', 'the turn'], got: t[2], twist: t[1].slice(0, 60), sense: 5, payoff: 5, niche: 5, safe: true, note: 'clear and true' }; }) } };
  }
  return { answer: fill(a.answer_format) };
}
const TWO = [['I was too tired to cook after work', 'so I made the soup everyone now asks me for', 'Being tired led to the best soup'], ['my boss kept me until eight on Monday', 'the pot was done before my shoes were off', 'Soup after work is faster than you think'], ['everybody told me soup is not a dinner', 'then they came back for a third bowl', 'Soup is a real dinner'],
  ['I only had one carrot and one onion left', 'my family fought about the last spoon', 'Little food can taste like a lot'], ['I promised myself to order food tonight', 'the delivery app is still open next to my empty bowl', 'Cooking won over ordering'], ['my grandma laughed at my ten minute soup', 'now she calls me for the recipe', 'Even grandma was convinced'],
  ['I forgot the soup while I took a call', 'it was the first time it tasted like hers', 'Waiting made the soup better'], ['the kitchen was a mess and so was my day', 'one pot fixed both before the news started', 'One pot is less mess'], ['I cook this soup when I have no plan', 'it turned out to be the only plan I keep', 'Soup is the plan']];
