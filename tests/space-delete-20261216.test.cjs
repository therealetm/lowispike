/* 16 Dec 2026 (Emmanuel, with a picture of his Studio tab: "I need you to add a X toggle. When I click on the X toggle on any of
   these, it deletes the video because there's a lot of stuff there that I want to just delete. That shouldn't be there. That's saved
   for some reason. When I want to delete it, it needs to be actually deleted."). Every tile of the creator space (studio/space.js)
   has a round X; two taps delete the thing at its source: the phone's own stores, the account, the Swipe file. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SPACE = R('studio/space.js'), HUB = R('studio/hub.css'), SH = R('studio/index.html'), CAM = R('studio/cam.js'), ACC = R('studio/accounts.js'), SPK = R('studio/spoken.js'), HOME = R('studio/home.js');
const J = x => JSON.parse(JSON.stringify(x));
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); const j = src.indexOf('\n  function ', i + 10); return src.slice(i, j > 0 ? j : undefined); };
const eq = (a, b, m) => assert.deepEqual(J(a), J(b), m);   /* values from the page's own realm compare as plain data */
const tick = (n) => new Promise(r => setTimeout(r, n || 5));

/* a small IndexedDB: databases of stores with their own keys; a database that is not there is "created" (upgrade) like the real one */
function fakeIDB(dbs) {
  const log = {created: [], writes: 0};
  const req = (run) => { const q = {}; setTimeout(() => { try { q.result = run(); if (q.onsuccess) q.onsuccess(); } catch (e) { if (q.onerror) q.onerror(); } }, 0); return q; };
  return {log, dbs, open(name) {
    const r = {};
    setTimeout(() => {
      if (!dbs[name]) { let aborted = false; r.transaction = {abort() { aborted = true; }}; r.result = {createObjectStore() { log.created.push(name); }}; if (r.onupgradeneeded) r.onupgradeneeded(); if (aborted) { if (r.onerror) r.onerror(); return; } dbs[name] = {}; }
      const d = dbs[name];
      r.result = {close() { }, objectStoreNames: {contains: s => s in d},
        transaction(s, mode) { const tx = {}; let open = 0, ended = false; const end = () => setTimeout(() => { if (!open && !ended) { ended = true; if (tx.oncomplete) tx.oncomplete(); } }, 2);
          const wrap = (run) => { open++; const q = req(run), fire = q; const o = {}; Object.defineProperty(o, 'result', {get: () => fire.result});
            fire.onsuccess = () => { try { if (o.onsuccess) o.onsuccess(); } finally { open--; end(); } }; fire.onerror = () => { open--; if (o.onerror) o.onerror(); end(); }; return o; };
          tx.objectStore = () => ({
            get: k => wrap(() => d[s][k]),
            put: (v, k) => { assert.equal(mode, 'readwrite'); log.writes++; return wrap(() => { d[s][k] = v; }); },
            delete: k => { assert.equal(mode, 'readwrite'); log.writes++; return wrap(() => { delete d[s][k]; }); },
            openCursor: () => { const keys = Object.keys(d[s]); let i = 0; const o = {}; open++; const step = () => setTimeout(() => { if (i >= keys.length) { o.result = null; o.onsuccess(); open--; end(); return; } o.result = {value: d[s][keys[i]], continue() { i++; step(); }}; o.onsuccess(); }, 0); step(); return o; }
          });
          end(); return tx; }};
      if (r.onsuccess) r.onsuccess();
    }, 0);
    return r;
  }};
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function boot(lang, o) {
  o = o || {};
  const store = {}, toasts = [], lis = {};
  const D = {addEventListener: (k, f) => { (lis[k] = lis[k] || []).push(f); }, querySelector: () => null, getElementById: () => null};
  const W = {
    STUDIO: Object.assign({L: lang, esc, EYE: '<svg class="eye"></svg>', fmtViews: n => String(n || ''), sw: () => o.sw || [], cover: x => '<div class="cv" data-cover="' + esc(x.id) + '"></div>', toast: m => toasts.push(m)}, o.studio || {}),
    StudioAcc: Object.assign({avatar: () => '', list: () => [o.acc || {}], cur: () => o.acc || {}}, o.accApi || {}),
    StudioVM: o.vm || {rolls: () => o.rolls || []},
    StudioSpoken: o.spoken,
    localStorage: {getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }},
    location: {pathname: '/studio/', href: '/studio/?hub=1'},
    indexedDB: o.idb || null
  };
  vm.runInNewContext(SPACE, {window: W, document: D, URL: {createObjectURL: () => 'blob:x', revokeObjectURL: () => { }}, setTimeout, clearTimeout, Promise, JSON, Date, Math, parseInt, String, Array, Object});
  return {SP: W.StudioSpace, W, toasts, lis};
}
const NOW = 1797400000000, tid = ago => (NOW - ago).toString(36) + 'abcd';
const blob = n => ({size: n});
const PHONE = () => ({
  'lowi-studio-cam': {kv: {
    made: [{id: 'm1', ts: NOW - 10, kind: 'talk', text: 'Nobody tells you', thumb: 'data:a'}, {id: 'm2', ts: NOW - 20, kind: 'photo', text: '', thumb: ''}, {id: 'm3', ts: NOW - 30, kind: 'broll', text: 'Second', thumb: ''}],
    'tray.photo': [{id: tid(100), blob: blob(900), thumb: 'data:p1'}, {id: tid(200), blob: blob(800), thumb: 'data:p2'}],
    'tray.broll': [{id: tid(300), blob: blob(5e6), thumb: ''}, {id: tid(400), blob: blob(6e6), thumb: ''}],
    'sel.photo': tid(100), 'sel.broll': tid(300), still: blob(700)}},
  'lowi-spoken': {thumb: {}, takes: {k1: {id: 'k1', acc: 'a1', textId: 's2', text: 'Eggs', at: NOW - 50, raw: blob(9e6), out: blob(8e6), thumb: blob(4000)}, k2: {id: 'k2', acc: 'a1', textId: 's3', text: 'Pan', at: NOW - 60, raw: blob(9e6)}, k9: {id: 'k9', acc: 'zz', textId: 'q', text: 'not mine', at: 1, raw: blob(1)}}}
});
const ACCOUNT = () => ({id: 'a1', name: 'Sunny Kitchen', spoken: [{id: 's1', text: 'What my Sunday really looks like'}, {id: 's2', text: 'Eggs'}, {id: 's3', text: 'Pan'}],
  wins: [{t: 'Soup is a hug', ts: 5}], liked: [{t: 'You do not need a plan.', ts: 3}], drafts: [{text: 'an old note', ts: 1}]});

test('every tile in all four sub-tabs has an X beside it, named Delete / Löschen / Eliminar; the X is never inside the tile', () => {
  for (const [l, w] of [['en', 'Delete'], ['de', 'Löschen'], ['es', 'Eliminar']]) {
    const { SP } = boot(l, {acc: ACCOUNT(), rolls: [{id: 'b1', name: 'kitchen.mp4', dur: 74, ts: 1}], sw: [{id: 'V1', own: true, creator: 'Fit Demo', ts: 9}]});
    Object.assign(SP.data(), {acc: 'a1', made: PHONE()['lowi-studio-cam'].kv.made, takes: [{id: 'k1', textId: 's2', text: 'Eggs', at: 5, thumb: null}], trayP: [{id: tid(100), thumb: ''}], trayB: [{id: tid(300), thumb: ''}]});
    const kinds = [];
    for (const sub of SP.subs) {
      const h = SP.foldHTML(ACCOUNT(), sub), cells = h.split('<div class="cs-cell">').slice(1);
      assert.ok(cells.length > 0, sub + ' has tiles');
      assert.equal(cells.length, (h.match(/class="cs-tile /g) || []).length, 'one cell per tile');
      for (const c of cells) {
        const m = c.match(/^<button type="button" class="cs-tile cs-(\w+)"[^>]*>[\s\S]*?<\/button><button type="button" class="cs-x" data-csx="(\w+)" data-id="([^"]*)"( data-tx="[^"]*")? aria-label="([^"]+)"><span>×<\/span><\/button><\/div>/);
        assert.ok(m, 'tile, then its X: ' + c.slice(0, 80)); assert.equal(m[1], m[2], 'the X knows the tile\'s kind'); kinds.push(m[2]);
        assert.ok(m[5].startsWith(w + ': '), l + ': ' + m[5]);
        assert.doesNotMatch(c.slice(0, c.indexOf('</button>')), /cs-x/, 'not inside the tile (a button in a button would open the tile)');
        assert.doesNotMatch(c.slice(c.indexOf('class="cs-x"')).split('>')[0], /data-h=/, 'the X is not one of the page\'s doors');
      }
    }
    eq([...new Set(kinds)].sort(), ['card', 'clip', 'liked', 'made', 'pic', 'roll', 'saved', 'take', 'talk'], 'every kind of tile');
  }
  const T = boot('en').SP._T;
  eq(J(T.del), ['Delete', 'Löschen', 'Eliminar']); eq(J(T.delQ), ['Delete?', 'Löschen?', '¿Eliminar?']); eq(J(T.gone), ['Deleted', 'Gelöscht', 'Eliminado']);
  assert.equal(T.delAgain.length, 3); assert.equal(T.delFail.length, 3);
});

test('made: the note leaves the phone\'s list and nothing else does; no database is ever created', async () => {
  const idb = fakeIDB(PHONE()), a = ACCOUNT(), { SP } = boot('en', {acc: a, idb});
  await SP.load(a);
  eq(J(SP.counts(a)), {vid: 6, pho: 3, idea: 4, sav: 0});
  assert.equal(await SP.remove(a, 'made', 'm1'), true);
  eq(idb.dbs['lowi-studio-cam'].kv.made.map(x => x.id), ['m2', 'm3']);
  eq(J(SP.counts(a)), {vid: 5, pho: 3, idea: 4, sav: 0}, 'the numbers follow at once');
  assert.equal(await SP.remove(a, 'made', 'm2'), true, 'a photo made with the camera');
  eq(J(SP.counts(a)), {vid: 5, pho: 2, idea: 4, sav: 0});
  assert.equal(await SP.remove(a, 'made', 'nope'), false, 'nothing to delete says so');
  assert.equal(idb.dbs['lowi-studio-cam'].kv['tray.photo'].length, 2); assert.equal(Object.keys(idb.dbs['lowi-spoken'].takes).length, 3);
  /* a phone without the camera's store: nothing is created, nothing is deleted */
  const empty = fakeIDB({}), e = boot('en', {acc: a, idb: empty});
  assert.equal(await e.SP.remove(a, 'made', 'm1'), false); assert.equal(await e.SP.remove(a, 'pic', 'x'), false);
  eq(empty.log.created, []); eq(Object.keys(empty.dbs), []);
  assert.doesNotMatch(SPACE, /createObjectStore|deleteDatabase/);
});

test('clip and pic: the tray entry goes with its file; the one in use moves on (picture) or is cleared (clip), like the camera\'s own X', async () => {
  const idb = fakeIDB(PHONE()), a = ACCOUNT(), { SP } = boot('en', {acc: a, idb}), kv = idb.dbs['lowi-studio-cam'].kv;
  await SP.load(a);
  assert.equal(await SP.remove(a, 'pic', tid(100)), true);
  eq(kv['tray.photo'].map(x => x.id), [tid(200)], 'the list no longer holds the picture or its blob');
  assert.equal(kv['sel.photo'], tid(200), 'the next picture is the one in use');
  assert.ok('still' in kv, 'while pictures are left the old single picture is not touched');
  assert.equal(await SP.remove(a, 'clip', tid(400)), true, 'a clip that is not in use');
  eq(kv['tray.broll'].map(x => x.id), [tid(300)]); assert.equal(kv['sel.broll'], tid(300), 'the clip in use stays in use');
  assert.equal(await SP.remove(a, 'clip', tid(300)), true);
  eq(kv['tray.broll'], []); assert.equal(kv['sel.broll'], '', 'no clip in use (studio/cam.js trayDrop writes the same)');
  assert.equal(await SP.remove(a, 'pic', tid(200)), true, 'the last picture');
  eq(kv['tray.photo'], []); assert.ok(!('sel.photo' in kv)); assert.ok(!('still' in kv), 'and the old single picture, so nothing can come back');
  eq(J(SP.counts(a)), {vid: 4, pho: 1, idea: 4, sav: 0});
  assert.equal(kv.made.length, 3, 'the made notes are untouched');
  /* the camera: an emptied tray stays empty (before, the old picture or the Spoken thumbnail came back as picture 1) */
  assert.match(fnBody(CAM, 'trayLoad'), /var first = TRAY\.photo\.length \|\| Array\.isArray\(r\[0\]\) \? null : \(r\[4\] && r\[4\]\.size \? Promise\.resolve\(r\[4\]\) : spokenThumb\(\)\);/);
  const drop = fnBody(CAM, 'trayDrop');
  assert.match(drop, /if \(m === 'broll' && RT\.clipSel === id\) \{ RT\.clipSel = ''; keptPut\('sel\.broll', ''\); \}/); assert.match(drop, /keptPut\('sel\.photo', nx\.id\)/);
});

test('take: the recording is deleted on the phone through studio/spoken.js, and checked; without it the record is deleted here', async () => {
  const idb = fakeIDB(PHONE()), a = ACCOUNT(), dropped = [];
  const spoken = {drop: id => { dropped.push(id); delete idb.dbs['lowi-spoken'].takes[id]; return Promise.resolve(); }};
  const { SP } = boot('en', {acc: a, idb, spoken});
  await SP.load(a);
  eq(SP.lists(a).idea.map(x => x.k + ':' + x.text), ['talk:What my Sunday really looks like', 'saved:Soup is a hug', 'saved:an old note', 'liked:You do not need a plan.']);
  assert.equal(await SP.remove(a, 'take', 'k1'), true); eq(dropped, ['k1']);
  eq(Object.keys(idb.dbs['lowi-spoken'].takes), ['k2', 'k9'], 'the video, its finished copy and its picture were one record; another account\'s is untouched');
  eq(SP.lists(a).vid.filter(x => x.k === 'take').map(x => x.id), ['k2']);
  assert.ok(SP.lists(a).idea.some(x => x.k === 'talk' && x.id === 's2'), 'its text is an idea to film again');
  /* a drop that did not delete is not reported as deleted */
  const lazy = boot('en', {acc: a, idb, spoken: {drop: () => Promise.resolve()}});
  assert.equal(await lazy.SP.remove(a, 'take', 'k2'), false); assert.ok(idb.dbs['lowi-spoken'].takes.k2);
  /* no Spoken screen loaded: the same record, deleted here */
  const alone = boot('en', {acc: a, idb});
  assert.equal(await alone.SP.remove(a, 'take', 'k2'), true); eq(Object.keys(idb.dbs['lowi-spoken'].takes), ['k9']);
  /* studio/spoken.js: its own copy goes too, and a take being finished in the background is never written back */
  assert.match(SPK, /drop: function \(id\) \{ TAKES\.filter\(function \(k\) \{ return k\.id === id; \}\)\.forEach\(function \(k\) \{ k\.gone = 1; dropTake\(k\); \}\); var p = takeDel\(id\); paint\(\); return p; \},/);
  assert.match(SPK, /function takePut\(tk\) \{ if \(tk && tk\.gone\) return Promise\.resolve\(\);/);
  assert.match(SPK, /function dropTake\(tk\) \{ if \(!tk\) return; TAKES = TAKES\.filter\(function \(k\) \{ return k !== tk; \}\); takeDel\(tk\.id\);/);
});

test('roll: the B-roll\'s own delete (file, cut parts, shelf); only gone when the shelf no longer lists it', async () => {
  let rolls = [{id: 'b1', name: 'kitchen.mp4', dur: 74, ts: 2}, {id: 'b2', name: 'garden.mp4', dur: 26, ts: 1}]; const calls = [];
  const a = ACCOUNT(), b = boot('en', {acc: a, vm: {rolls: () => rolls, del: id => { calls.push(id); rolls = rolls.filter(r => r.id !== id); return Promise.resolve(); }}});
  let painted = 0; b.SP.on(() => painted++);
  assert.equal(await b.SP.remove(a, 'roll', 'b1'), true); eq(calls, ['b1']); assert.equal(painted, 1, 'the page is drawn again');
  eq(b.SP.lists(a).vid.map(x => x.id), ['b2']);
  const stuck = boot('en', {acc: a, vm: {rolls: () => rolls, del: () => Promise.resolve()}});
  assert.equal(await stuck.SP.remove(a, 'roll', 'b2'), false);
  const broken = boot('en', {acc: a, vm: {rolls: () => rolls, del: () => Promise.reject(new Error('x'))}});
  assert.equal(await broken.SP.remove(a, 'roll', 'b2'), false);
  const VM = R('studio/video-machine.js');
  assert.match(VM, /var bDel = function \(id\) \{ return tx\('readwrite', function \(s\) \{ s\.delete\(id\); \}\)\.then\(function \(\) \{ return mDelRoll\(id\); \}\); \};/, 'the stored video and its cut parts');
  assert.match(VM, /add: addFiles, whole: whole, del: del,/ /* 30 Dec 2026 (DECISIONS.md "Copy a video in which nobody talks"): whole = one finished video as one part. Before: without it */);
});

/* studio/accounts.js for real, on a small fake phone */
function accounts(doc, best) {
  const ls = {}; if (doc) ls['lowi.studio.accounts.v1'] = JSON.stringify(doc); if (best) ls['lowi.studio.accounts.v1.best'] = JSON.stringify(best);
  const sigs = [], W = {STUDIO: {L: 'en', esc, t: k => k, toast: () => { }, hue: () => 1}};
  const localStorage = {getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; }};
  vm.runInNewContext(ACC, {window: W, localStorage, setTimeout: () => 0, clearTimeout: () => { }, Date, JSON, Math, String, Array, Object, Promise});
  return {A: W.StudioAcc, ls, read: () => JSON.parse(ls['lowi.studio.accounts.v1']), sigs};
}
const DOC = (t) => ({t, cur: 'a1', list: [{id: 'a1', name: 'Sunny Kitchen', about: 'I cook.', lang: 'en', mode: 'talk',
  spoken: [{id: 's1', text: 'What my Sunday really looks like', at: 100}, {id: 's2', text: 'Eggs', at: 100}, {id: 's5', text: 'You do not need a plan.', at: 100}, {id: 's6', text: 'you do  not need a plan.', at: 100}],
  wins: [{t: 'Soup is a hug', s: 'clip', ts: 100}, {t: 'You do not need a plan.', s: 'clip', ts: 100}], liked: [{t: 'You do not need a plan.', s: 'clip', ts: 100}, {t: 'Cook once, eat twice', s: 'clip', ts: 100}], drafts: [{id: 'd1', text: 'an old note', ts: 100}]}]});

test('ideas: a deleted text leaves the account everywhere it was kept (liked, saved, notes, texts to film without a recording)', () => {
  const x = accounts(DOC(1000)), a = x.A.cur();
  let changed = 0; x.A.onChange(() => changed++);
  /* the creator space names the texts to film: only the ones without a recording (s5 has one here) */
  const b = boot('en', {acc: a, accApi: {textDel: x.A.textDel, cur: x.A.cur}});
  Object.assign(b.SP.data(), {acc: 'a1', takes: [{id: 'k5', textId: 's5', text: 'You do not need a plan.', at: 1}]});
  eq(b.SP.lists(a).idea.map(i => i.k + ':' + i.text), ['talk:What my Sunday really looks like', 'talk:Eggs', 'talk:you do not need a plan.', 'saved:Soup is a hug', 'saved:an old note', 'liked:Cook once, eat twice']);
  return b.SP.remove(a, 'talk', 's6', 'you do not need a plan.').then(ok => {
    assert.equal(ok, true); assert.ok(changed > 0, 'the page and the Swipe file hear about it');
    const d = x.read().list[0];
    eq(d.spoken.map(s => s.id), ['s1', 's2', 's5'], 'the text to film is gone; the one that HAS a recording stays (delete the recording to delete that)');
    eq(d.liked.map(s => s.t), ['Cook once, eat twice']); eq(d.wins.map(s => s.t), ['Soup is a hug']);
    assert.ok(x.read().textGone.length === 2 && x.read().textGone.every(g => /^a1\|/.test(g.k) && g.at > 0), 'a mark for the text and one for the text to film');
    assert.doesNotMatch(JSON.stringify(x.read().textGone), /plan/, 'the mark does not keep the words');
    return b.SP.remove(a, 'saved', '', 'an old note');
  }).then(ok => {
    assert.equal(ok, true); eq(x.read().list[0].drafts, []);
    return b.SP.remove(a, 'liked', '', 'Cook once, eat twice');
  }).then(ok => {
    assert.equal(ok, true); eq(x.read().list[0].liked, []);
    eq(b.SP.lists(x.A.cur()).idea.map(i => i.k + ':' + i.text), ['talk:What my Sunday really looks like', 'talk:Eggs', 'saved:Soup is a hug'], 'the others are untouched');
    return b.SP.remove(a, 'liked', '', 'never there');
  }).then(ok => {
    assert.equal(ok, false);
    eq(JSON.parse(x.ls['lowi.studio.accounts.v1.best']).list[0].liked, [], 'the spare copy on the phone forgets it too');
  });
});

test('a deleted text does not come back from another phone, the cloud copy or the spare copy; liked again later, it stays', () => {
  const x = accounts(DOC(1000));
  assert.equal(x.A.textDel('You do not need a plan.', ['s1']), 3, 'the like, the saved copy and the text to film s1');
  const mine = x.read(), at = mine.textGone[0].at;
  /* another phone never saw the delete and saved LATER: its whole account copy would win the merge */
  const stale = DOC(mine.t + 5000); stale.list[0].liked.push({t: 'Liked on the other phone', s: 'clip', ts: at + 10});
  const y = accounts(stale, mine), d = y.A.cur();
  eq(d.liked.map(s => s.t), ['Cook once, eat twice', 'Liked on the other phone'], 'the deleted like stays deleted; what the other phone added is kept');
  eq(d.wins.map(s => s.t), ['Soup is a hug']); eq(d.spoken.map(s => s.id), ['s2', 's5', 's6']);
  assert.equal(y.read().textGone.length, 2, 'the marks travel with the document');
  /* the cloud copy: same merge */
  const z = accounts(mine); let up = null;
  const sb = {auth: {getSession: () => Promise.resolve({data: {session: {user: {id: 'u1'}}}})}, from: () => ({select: () => ({eq: () => ({maybeSingle: () => Promise.resolve({data: {doc: stale}})})}), upsert: row => { up = row; return Promise.resolve({}); }, delete: () => ({eq: () => ({eq: () => ({eq: () => Promise.resolve({})})})})})};
  z.A.cloud(sb);
  return tick(20).then(() => {
    eq(z.A.cur().liked.map(s => s.t), ['Cook once, eat twice', 'Liked on the other phone']);
    assert.ok(up && up.doc.textGone.length === 2 && !up.doc.list[0].liked.some(s => /plan/.test(s.t)), 'and the cloud copy is corrected');
    /* liked again after the delete: a new like, newer than the mark */
    const again = DOC(mine.t + 9000); again.list[0].liked = [{t: 'You do not need a plan.', s: 'clip', ts: at + 60000}]; again.textGone = mine.textGone;
    eq(accounts(again).A.cur().liked.map(s => s.t), ['You do not need a plan.']);
    assert.match(fnBody(ACC, 'merge'), /o\.list = list\.map\(function \(a\) \{ return ungone\(a, tg\); \}\); o\.textGone = [\s\S]*\.slice\(-GONEMAX\); \}/);
    assert.match(ACC, /var GONEMAX = 400;/);
    assert.match(fnBody(ACC, 'textDel'), /persist\(\); sigs\.forEach\(function \(s\) \{ sig\(s\[0\], s\[1\], s\[2\], false\); \}\);/, 'saved, pushed to the cloud copy, and the anonymous like / save row is taken back');
  });
});

test('card: a Saved video leaves the person\'s own Swipe file through the Swipe file\'s own remove', async () => {
  const a = ACCOUNT(), asked = []; let sw = [{id: 'V1', own: true, creator: 'Fit Demo', ts: 9}, {id: 'V2', own: true, creator: 'Calm Coach', ts: 8}];
  const b = boot('en', {acc: a, studio: {sw: () => sw, shareDel: id => { asked.push(id); const n = sw.length; sw = sw.filter(x => x.id !== id); return Promise.resolve(sw.length < n); }}});
  assert.equal(await b.SP.remove(a, 'card', 'V1'), true); eq(asked, ['V1']); eq(b.SP.lists(a).sav.map(x => x.id), ['V2']);
  assert.equal(await b.SP.remove(a, 'card', 'V1'), false);
  const sd = fnBody(SH, 'shareDel');
  assert.match(sd, /if \(x\.own\) \{ if \(!window\.StudioAcc \|\| !StudioAcc\.swipeDel\) return Promise\.resolve\(false\); StudioAcc\.swipeDel\(id\);/, 'the same call as "Remove from my Swipe file"');
  assert.match(R('studio/swipe-share.js'), /StudioAcc\.swipeDel\(x\.id\)/);
  assert.match(fnBody(ACC, 'swipeDel').split('\n')[0], /A\.swipeGone = \(A\.swipeGone \|\| \[\]\)\.concat\(\[id\]\)\.slice\(-300\); persist\(\);/, 'and it stays away on the other phones');
  assert.match(sd, /if \(x\.src !== 'share' \|\| x\.builtin \|\| !\(OWNER && FULL && SB\)\) return Promise\.resolve\(false\);/, 'nobody but the owner deletes from the shared Swipe file, and only a card saved from a link');
  assert.match(sd, /var was = \(DOC\.swipe \|\| \[\]\)\.slice\(\); delOne\(id\);\n    return save\(\)\.then\([\s\S]*function \(\) \{ DOC\.swipe = was; return false; \}\);/, 'a failed save puts the card back and reports it');
  assert.match(SH, /shareAdd: shareAdd, sharePatch: sharePatch, shareDel: shareDel,/);
});

/* a tile's X as the page has it */
function xBtn(k, id) {
  const span = {textContent: '×'}, at = {'data-csx': k, 'data-id': id, 'aria-label': 'Delete: Video you made'}, cls = new Set(['cs-x']);
  const b = {disabled: false, isConnected: true, classList: {add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c)}, getAttribute: n => (n in at ? at[n] : null), setAttribute: (n, v) => { at[n] = v; },
    querySelector: () => span, closest: s => (s === '.cs-x' ? b : null)};
  return {b, span, at, cls};
}
test('two taps: the first turns the X red and asks, the second deletes; another tap, Escape or 4 s cancel; a toast says Deleted', async () => {
  for (const [l, q, gone, again] of [['en', 'Delete?', 'Deleted', 'Tap again to delete'], ['de', 'Löschen?', 'Gelöscht', 'Nochmal tippen zum Löschen'], ['es', '¿Eliminar?', 'Eliminado', 'Toca otra vez para eliminar']]) {
    const idb = fakeIDB(PHONE()), a = ACCOUNT(), bt = boot(l, {acc: a, idb}), x = xBtn('made', 'm1'), kv = idb.dbs['lowi-studio-cam'].kv;
    await bt.SP.load(a);
    const click = (target) => { const e = {target, preventDefault() { e.pd = 1; }, stopPropagation() { e.sp = 1; }}; bt.lis.click.forEach(f => f(e)); return e; };
    const e1 = click(x.b);
    assert.ok(e1.pd && e1.sp, 'the tap stays on the X: the tile under it does not open');
    assert.ok(x.cls.has('is-sure')); assert.equal(x.span.textContent, q); assert.equal(x.at['aria-label'], again);
    await tick(20); assert.equal(kv.made.length, 3, 'one tap deletes nothing');
    /* a tap anywhere else takes the red away and goes on to do what it does */
    const e2 = click({closest: () => null});
    assert.ok(!e2.pd && !e2.sp); assert.ok(!x.cls.has('is-sure')); assert.equal(x.span.textContent, '×'); assert.equal(x.at['aria-label'], 'Delete: Video you made');
    click(x.b); bt.lis.keydown.forEach(f => f({key: 'Escape'})); assert.ok(!x.cls.has('is-sure'), 'Escape');
    /* another X: the red moves there */
    const y = xBtn('made', 'm3'); click(x.b); click(y.b); assert.ok(!x.cls.has('is-sure') && y.cls.has('is-sure')); await tick(20); assert.equal(kv.made.length, 3);
    click(y.b); await tick(60);
    eq(kv.made.map(m => m.id), ['m1', 'm2'], 'the second tap on the same X deletes that one only');
    eq(bt.toasts, [gone]);
    /* nothing happened: it says so, and nothing is called deleted */
    const z = xBtn('made', 'zz'); click(z.b); click(z.b); await tick(60); assert.equal(bt.toasts.length, 2); assert.notEqual(bt.toasts[1], gone);
  }
  assert.match(SPACE, /ARM_MS = 4000/); assert.match(fnBody(SPACE, 'arm'), /ARM_T = setTimeout\(disarm, ARM_MS\);/);
  assert.match(fnBody(SPACE, 'tapX'), /if \(BUSY\) return; if \(ARM !== b\) return arm\(b\);/, 'one delete at a time');
  assert.match(fnBody(SPACE, 'tapX'), /c \? c\.querySelector\('\.cs-tile'\) : D\.getElementById\('back'\); if \(el\) try \{ el\.focus\(\{preventScroll: true\}\);/, 'the focus goes to the tile that took its place, else to the folder page\'s Back (29 Dec 2026, front page; before: the tab)');
  assert.match(SPACE, /D\.addEventListener\('click', function \(e\) \{[^\n]*\}, true\);/, 'before the page\'s own tap handler');
  assert.doesNotMatch(SPACE, /confirm\(/, 'no dialog');
});

test('the look: a 44 px target in the tile\'s top right corner, clear of its label bottom left; Reduce Motion', () => {
  assert.match(HUB, /\.cs-cell\{position:relative;min-width:0\}\n\.cs-cell>\.cs-tile\{width:100%\}/, 'the tile still fills its place in the grid');
  assert.match(HUB, /\.cs-x\{position:absolute;top:0;right:0;z-index:3;box-sizing:border-box;min-width:44px;height:44px;/);
  assert.match(HUB, /\.cs-x span\{[^}]*min-width:28px;height:28px;[^}]*border-radius:14px;[^}]*background:rgba\(3,16,26,\.74\)/, 'a round dark disc that reads on any picture');
  assert.match(HUB, /\.cs-x\.is-sure span\{padding:0 9px;background:#d6143a;border-color:#fff;/, 'red when it asks');
  assert.match(HUB, /\.cs-bd\{position:absolute;left:7px;bottom:6px;/, 'the tile\'s own label is bottom left');
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): nothing lies over the tiles any more: the record button is a compartment of the front page. Before: .cs-recw fixed above them. */
  assert.doesNotMatch(HUB, /cs-recw/); assert.doesNotMatch(SPACE, /cs-recw/);
  assert.match(HUB, /\.cs-x:focus-visible span\{outline:2px solid var\(--nm-acc\);outline-offset:2px\}/);
  assert.match(HUB, /@media \(prefers-reduced-motion:reduce\)\{\.cs-x span\{transition:none\}\}/);
  assert.match(HUB, /\.cs-tx\{[^}]*padding:36px 8px 28px;/, 'a text tile keeps its words below the X');
  assert.doesNotMatch(HUB.slice(HUB.indexOf('space-delete')), /backdrop-filter|animation:/);
});

test('loaded fresh: the changed files are asked for again; the page\'s own doors are unchanged', () => {
  assert.ok(+(SH.match(/<script src="space\.js\?v=(\d+)"><\/script>/) || [])[1] >= 2, 'space.js from 2 up (the files changed again the same day)'); assert.ok(+(SH.match(/<link rel="stylesheet" href="hub\.css\?v=(\d+)">/) || [])[1] >= 6, 'hub.css from 6 up (20 Dec 2026: changed again, studio-nav)');
  assert.match(SH, /<script src="accounts\.js\?v=19"><\/script>/); /* 27 Dec 2026 (Make a video (AI): captions in the Studio's text look, StudioSpoken._text): spoken.js is asked for again, v32 */ assert.ok(+(SH.match(/<script src="spoken\.js\?v=(\d+)"><\/script>/) || [])[1] >= 32, 'spoken.js from 32 up'); assert.ok(+(SH.match(/<script src="cam\.js\?v=(\d+)"><\/script>/) || [])[1] >= 11, 'cam.js from 11 up');
  assert.match(HOME, /if \(W\.StudioSpace\) W\.StudioSpace\.on\(soon\);/, 'the page is drawn again after a delete through the door it already had');
  assert.match(SPACE, /W\.StudioSpace = \{html: html, fold: openFold, foldHTML: foldHTML, folded: function \(\) \{ return FOLD; \}, load: load, counts: counts, lists: lists, openMade: openMade, useTray: useTray, remove: remove, _tapX: tapX,/);
  assert.match(ACC, /swipeDel: swipeDel, textDel: textDel, _goneKey: goneKey\};/);
});
