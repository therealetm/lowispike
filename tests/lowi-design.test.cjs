'use strict';
/* 4 Dec 2026 design system: opt-in only, stable names that parallel door redesigns rely on. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = (f) => path.join(__dirname, '..', f);
const css = fs.readFileSync(R('lowi-design.css'), 'utf8');
const html = fs.readFileSync(R('index.html'), 'utf8');
const sw = fs.readFileSync(R('sw.js'), 'utf8');
// every rule is opt-in: :root tokens, [data-ld-door], .ld-* classes, keyframes, media
const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sels = [...body.matchAll(/(^|})\s*([^{}@][^{}]*?)\s*{/g)].map((m) => m[2].trim()).filter((s) => !/^(from|to|\d+%)$/.test(s) && s[0] !== '@');
for (const s of sels) for (const part of s.split(',')) {
  const p = part.trim();
  assert.ok(/^(:root|\[data-ld-door="[a-z]+"\]|\.ld-)/.test(p), 'not opt-in: ' + p);
}
for (const t of ['--ld-accent', '--ld-bg', '--ld-glass-fill', '--ld-rim', '--ld-font', '--ld-fs-body', '--ld-s4', '--ld-r-lg', '--ld-tap', '--ld-ease'])
  assert.ok(css.includes(t + ':'), 'token ' + t);
for (const d of ['world', 'studio', 'kitchen', 'move', 'chat', 'gap', 'sleep', 'water'])
  assert.ok(css.includes('[data-ld-door="' + d + '"]'), 'door ' + d);
for (const c of ['ld-shell', 'ld-head', 'ld-main', 'ld-col', 'ld-icon-btn', 'ld-back', 'ld-card', 'ld-row', 'ld-btn', 'ld-btn--primary', 'ld-choice', 'ld-chip', 'ld-seg', 'ld-field', 'ld-progress', 'ld-bars', 'ld-sheet'])
  assert.ok(css.includes('.' + c + ' ') || css.includes('.' + c + '{') || css.includes('.' + c + ','), 'class ' + c);
assert.ok(html.includes('href="lowi-design.css?v='));
assert.ok(html.includes('<script src="lowi-design.js?v='));
assert.ok(html.indexOf('lowi-design.js?v=') < html.indexOf('water-door.js?v='));
assert.ok(/STATIC\.push\("lowi-design\.css", "lowi-design\.js"\)/.test(sw));
// JS: does nothing on load, builds the shell
const made = [];
const el = () => { const e = { children: [], attrs: {}, className: '', innerHTML: '', appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; }, querySelector() { return null; } }; made.push(e); return e; };
const ctx = vm.createContext({ window: {}, document: { createElement: el } });
vm.runInContext(fs.readFileSync(R('lowi-design.js'), 'utf8'), ctx);
assert.strictEqual(made.length, 0, 'nothing built on load');
const LD = ctx.window.LowiDesign;
assert.strictEqual(LD.version, 1);
const s = LD.shell({ door: 'kitchen', title: 'Kitchen <&>' });
assert.strictEqual(s.root.className, 'ld-shell');
assert.strictEqual(s.root.attrs['data-ld-door'], 'kitchen');
assert.ok(s.head.innerHTML.includes('Kitchen &lt;&amp;&gt;'));
assert.ok(s.head.innerHTML.includes('ld-back'));
for (const n of ['back', 'close', 'water', 'gap', 'sleep', 'move', 'kitchen', 'chat', 'studio']) assert.ok(LD.icon(n).startsWith('<svg '), n);
assert.strictEqual(LD.icon('nope'), '');
console.log('lowi-design: ok');
