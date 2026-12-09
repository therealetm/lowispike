/* Dec 9 2026, voice-clip audit. The app voice builder (tools/app-voice/build.py) records what tools/app-voice/phrases.cjs
   collects and removes every clip nothing collects. A module that speaks through LowiVoice but is not collected would have
   its recorded lines removed at the next build and drop silently to the phone voice (coach.js was such a module until Dec 9).
   So every module that uses LowiVoice must be read by phrases.cjs, by its own name or its pure "-core" part. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP = /^(node_modules|vendor|\.git|tests|tools|app-voice|tutorial-voice|assets)$/;
const NOT_SPEAKERS = new Set(['app-voice.js', 'app-voice-data.js']);

function speakers() {
  const out = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!SKIP.test(f.name)) walk(p); continue; }
      if (!/\.(js|html)$/.test(f.name) || NOT_SPEAKERS.has(f.name)) continue;
      const src = fs.readFileSync(p, 'utf8');
      if (/\bLowiVoice\b/.test(src)) out.push(path.relative(ROOT, p).split(path.sep).join('/'));
    }
  })(ROOT);
  return out;
}

test('every module that speaks through LowiVoice is collected by phrases.cjs', () => {
  const ph = fs.readFileSync(path.join(ROOT, 'tools', 'app-voice', 'phrases.cjs'), 'utf8');
  const list = speakers();
  assert.ok(list.includes('index.html') && list.includes('coach.js'), 'the scan found the known speakers: ' + list.join(', '));
  const missing = list.filter(f => {
    const base = path.basename(f).replace(/\.(js|html)$/, '');
    return !(ph.includes("'" + path.basename(f) + "'") || ph.includes(base + '-core.js') || ph.includes("'" + base + ".js'"));
  });
  assert.deepStrictEqual(missing, [], 'these modules speak but phrases.cjs does not collect them, so their clips would be removed: ' + missing.join(', '));
});
