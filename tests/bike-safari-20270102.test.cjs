'use strict';
/* 2 Jan 2027: a bike as what somebody has at home (it changes the day's plan and has its own workout), and an iPhone outside Safari is led to Safari. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = require('../coach-core.js'), LIB = JSON.parse(R('coach-library.json'));
const ids = (p, day, lib) => C.build(lib || LIB, Object.assign({ level: 1, mode: 'daily', equip: [], limits: [] }, p), {}, new Date(2027, 0, day || 2)).steps.map(s => s.id);

test('who has a bike rides instead of the walk; with a treadmill too they take turns; an older library still walks', () => {
  assert.ok(C.EQUIP.includes('bike'));
  const b = ids({ equip: ['bike'] }); assert.ok(b.includes('bike_block') && !b.includes('walk_block'));
  const w = ids({}); assert.ok(w.includes('walk_block') && !w.includes('bike_block')); assert.strictEqual(b.length, w.length);
  const two = [2, 3].map(d => ids({ equip: ['bike', 'treadmill'] }, d).includes('bike_block')); assert.notStrictEqual(two[0], two[1]);
  assert.ok(!ids({ equip: ['bike'], limits: ['wheelchair'] }).includes('bike_block')); assert.ok(ids({ equip: ['bike'], limits: ['balance'] }).includes('walk_block'));
  const old = Object.assign({}, LIB, { exercises: LIB.exercises.filter(e => e.id !== 'bike_block') }); assert.ok(ids({ equip: ['bike'] }, 2, old).includes('walk_block'));
  const ex = LIB.exercises.find(e => e.id === 'bike_block'); assert.strictEqual(ex.phases.reduce((a, p) => a + p.s, 0), 300); for (const l of ['de', 'es']) assert.ok(ex.i18n[l].name && ex.i18n[l].cue);
});
test('the bike is a workout with its own figure, place, words and body cards', () => {
  const h = R('index.html'), g = R('gym-room.js'), m = R('move-player.js');
  for (const k of ['bike_easy', 'bike_brisk', 'bike_cool']) { assert.match(h, new RegExp(k + ': \\{n:"')); assert.match(h, new RegExp(k + ': \\["')); assert.match(m, new RegExp(k + ": 'bike'")); }
  assert.match(h, /bike: \{n:"Bike Ride"/); assert.match(h, /\["bike", "Bike", "An exercise bike at home"/); assert.match(h, /^  bike: \[$/m);
  assert.match(g, /'walk', 'bike', 'lift'/); assert.match(g, /'tread', 'bike'\]\.map/); assert.match(m, /stage === 'bike'/); assert.match(R('coach.js'), /e_bike: \['Bike', 'Fahrrad', 'Bicicleta'\]/);
  assert.ok(!require('../mirror-move-core.js').cameraOk('bike'));
});
test('an iPhone outside Safari is led there, a guest with own things is not, and the box on Today can be put away', () => {
  const d = R('one-door.js'), IG = require('../install-guide.js'), iph = x => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605 ' + x + ' Mobile/15E148 Safari/604.1';
  const det = (IG.detect || IG.core && IG.core.detect); if (det) { assert.strictEqual(det(iph('CriOS/131'), 5).browser, 'crios'); assert.strictEqual(det(iph('FxiOS/131'), 5).browser, 'iosother'); assert.strictEqual(det(iph('Version/18.1'), 5).browser, 'safari'); }
  assert.match(d, /e\.device === 'ios' && \/\^\(crios\|iosother\)\$\/\.test/); assert.match(d, /!s\.stay && \(env\(\)\.inapp \|\| \(away\(\) && fresh\(\)\)\)/);
  assert.match(d, /data-od="outcopy"/); assert.match(d, /data-od-saf="x"/); assert.match(d, /lowi\.safari\.box/); assert.match(R('my-stats.js'), /LowiOneDoor\.safBox\(\)/);
  assert.doesNotMatch(d, /#join[^'\n]*(token|code)=/, 'the sign-in never travels in the address');
});
