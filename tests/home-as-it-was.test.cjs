/* 13 Dec 2026 (Emmanuel, on his iPhone): four things at Home.
   1. "When I tap the world, the companion flies not through the stream, it flies off": every start of the game from Home is her going
      into the water and the stream carrying her (stream-ride.js launch); flying free is only inside the ride.
   2. "You go to the home screen, it should look like an aquarium, like nothing changed. It was chilling the whole time as you were
      gone": Home from the tab bar is instant (no galaxy warp, no dive, no fade, the same look, the ride's world kept).
   3. "the stone where the letter is ... it moves. It's not fixed to the other stone": stones stand on the rock the picture shows.
   4. "Mach die Muschel weg": the music shell is never shown (tests/jelly-things.test.cjs). */
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('13 Dec: from Home the game always starts in the water: a tap on the open sky launches her into the stream, never free flight', () => {
    const jh = read('jelly-home.js'), sr = read('stream-ride.js');
    assert.ok(!/LowiStreamRide\.fly\(/.test(jh), 'Home never asks the ride for free flight');
    assert.match(jh, /if \(sky\) \{[\s\S]{0,700}?took = !!\(W\.LowiStreamRide && LowiStreamRide\.tap\(rideFrom\(vw\)\)\)/, 'the open sky starts the ride like every other way');
    assert.ok(sr.includes('tap: at => tap(at), fly: at => tap(at), exit,'), 'fly() from old callers launches too');
    assert.ok(sr.includes('else launch(from && from.spots);') && sr.includes("G.w0 = G.j0.clone(); G.w0.y = Math.min(G.j0.y, G.h0 * .3);"), 'the launch dips her into the water under her first');
    /* the only ways into flyOut are from.fly (no caller from Home sets it) and inside the ride */
    const api = sr.slice(sr.indexOf('W.LowiStreamRide = {'));
    assert.ok(!/tap\(at, dir\)|tap\(at, fly\)/.test(api), 'no public way passes a flight direction');
});

test('13 Dec: back on Home from the tab bar it is as it was: no warp, no dive, no fade, the same look, the same world', () => {
    const wh = read('world-home.js'), hs = read('home-stream.js'), sr = read('stream-ride.js');
    assert.match(wh, /closest\('#rdDock \.rd-t\[data-rd="home"\]'\); if \(!b\) return;\s*try \{ if \(W\.LowiSections\) W\.LowiSections\.instant = true; \} catch \(x\) \{ \}/, 'the Home tab is instant, like the X and Back');
    assert.match(wh, /setTimeout\(\(\) => \{ if \(homeActive\(\) && st\.pull\) settle\(\); \}, 0\);\s*\}, true\);/, 'the camera is put back at once, in capture before the bar switches');
    assert.ok(hs.includes('(looked && k < 0.002 && want > 0.5))) k = want;'), 'his home is there at once, never faded in again');
    assert.ok(hs.includes('if (!seen) { seen = true; if (!looked) {'), 'only the very first look is ahead');
    assert.ok(sr.includes('const KEEP_MS = 600000;') && sr.includes('if (homeShown) R.grownNow();'), 'the ride\'s world is kept a while and, made again, does not grow again');
});

test('13 Dec: letter stones stand on the rock the picture shows, at Home and in the ride, the same size from Home\'s eye', () => {
    const sl = read('stone-letters.js'), sr = read('stream-ride.js');
    assert.ok(sl.includes('function spotOf(l, k) { const p = groundOf(l, k); return p ? fixed(p) : null; }'));
    assert.ok(sl.includes("return { x: p.x * kk, z: p.z * kk, y: eye * (1 - kk), k: kk };"), 'along the ray from the eye: it looks the same from Home');
    assert.ok(sl.includes('q = p && g.project(p.x, p.y, p.z, v), size = (l.id === \'mail\' ? MAIL_H : LETTER_H) * (p ? p.k : 1);'), 'at Home: its foot where the rock is, smaller by as much as it is nearer');
    assert.ok(sl.includes('return { x: p.x, y: p.y, z: p.z, h: (mail ? MAIL_H : LETTER_H) * p.k,'), 'the ride gets the same place');
    assert.ok(sr.includes('sp.position.set(+it.x, isFinite(it.y) ? +it.y : 0, +it.z);'), 'the ride puts it there');
    /* the same depth reading as the ride's own home (stream-ride.js panoDepth) */
    for (const line of ["if (r.wat && dy < -.01) return Math.min(300,", "r.b >= 255 ? 400 :", ".5 * Math.exp(r.b / 255 * 5.7262), .5, 300)", "read(fa, 480, 354), RA: read(ra, 512, 256)"]) assert.ok(sl.includes(line), line);
    assert.ok(sr.includes('FA = read(SET.tex.frontAux.image, 480, 354), RA = read(SET.tex.roundAux.image, 512, 256)'));
});
