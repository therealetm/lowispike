'use strict';
/* 29 Nov 2026, Emmanuel: "this notification keeps appearing ... remove the update, the notification, so all the other people in my app
   don't get this notification ... from now on, only silent updates between me and you." */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');

test('the Tree of Life What\'s New is withdrawn: version.json carries no news newer than what every phone had already seen', () => {
    const v = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
    const ids = [v.news.id].concat((v.news.history || []).map(h => h.id));
    assert.ok(!ids.some(id => /tree-of-life/.test(id)), 'no tree-of-life card in version.json');
    const b = id => (String(id).match(/(\d{8}-\d{6})$/) || [])[1] || '';
    assert.ok(b(v.news.id) <= '20261129-213345', 'the news is an older, already announced entry');
});

test('bump-build refuses --news unless the owner asked for that one announcement', () => {
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'silent-'));
    const nf = path.join(tmp, 'news.json'); fs.writeFileSync(nf, JSON.stringify({ slug: 'x', tutorial: { none: 'just a test of the rule' }, text: { en: 'a', de: 'b', es: 'c' } }));
    const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'bump-build.cjs'), '--no-live', '--dry-run', '--news', nf], { cwd: root, encoding: 'utf8' });
    assert.strictEqual(r.status, 5, r.stderr + r.stdout);
    assert.match(r.stderr, /releases are silent only/);
    const ok = spawnSync(process.execPath, [path.join(root, 'scripts', 'bump-build.cjs'), '--no-live', '--dry-run', '--quiet'], { cwd: root, encoding: 'utf8' });
    assert.strictEqual(ok.status, 0, ok.stderr);
    assert.match(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), /Every release is silent \(Emmanuel, 29 Nov 2026/);
});
