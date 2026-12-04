/* 4 Dec 2026: FHP door (Full Health Page: For You + your Feed with profile and weight journey) */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = (...p) => path.join(__dirname, '..', ...p);
test('fhp door: own manifest, icons, short link, opens Community with For You and Feed only', () => {
  const m = JSON.parse(fs.readFileSync(R('doors/fhp.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, '../?door=fhp'); assert.strictEqual(m.id, '../?door=fhp'); assert.strictEqual(m.short_name, 'FHP');
  for (const sz of [180, 192, 512]) assert.ok(fs.existsSync(R('doors/fhp/icon-' + sz + '.png')));
  const page = fs.readFileSync(R('fhp/index.html'), 'utf8');
  assert.match(page, /location\.replace\('\.\.\/\?door=fhp'/); assert.ok(page.includes('https://lowispike.com/fhp/'));
  assert.ok(fs.readFileSync(R('index.html'), 'utf8').includes('fhp:["FHP","foryou"]'));
  const dm = fs.readFileSync(R('door-mode.js'), 'utf8');
  assert.match(dm, /door\.id === 'fhp'\) keepFhp\(\)/);
  assert.match(dm, /html\.door-fhp \.rm-tabs \.rm-tab\[data-rm="chat"\]/);
  assert.notStrictEqual(fs.readFileSync(R('doors/fhp/icon-180.png')).toString('base64'), fs.readFileSync(R('doors/chat/icon-180.png')).toString('base64'));
});
