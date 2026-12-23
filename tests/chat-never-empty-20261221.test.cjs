'use strict';
/* 21 Dec 2026 (owner's screenshot at 01:40): Community showed "Chat" lit over a blurred galaxy with no box to type in.
   In the redesign the Room has no tab, so a closed chat with no other section open must reopen the chat itself. */
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'community-rooms-ui.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'redesign-p1.css'), 'utf8');

test('paint() reopens a closed chat when no section is open (redesign, not the My Store door)', () => {
  const i = src.indexOf('function paint(){');
  assert.ok(i > 0);
  const head = src.slice(i, i + 1200);
  assert.match(head, /if\(!chat&&!view&&pageActive\(\)&&D\.documentElement\.classList\.contains\('rd-p1'\)&&!D\.documentElement\.classList\.contains\('door-mystore'\)/);
  assert.match(head, /c\.thread\(true\)/);
  assert.match(head, /Date\.now\(\)-reopenAt>2000/, 'retries are spaced, no tight loop');
  assert.match(src, /let from='',wasOpen=false,roomTapAt=0,reopenAt=0;/);
});

test('the Room still has no tab of its own in the redesign (the reason for the guard)', () => {
  assert.match(css, /html\.rd-p1 \.rm-tabs \.rm-tab\[data-rm="room"\]/);
});

test('her Home never shows the old Daily Quest box in the redesign, with or without the ring (html.o8)', () => {
  assert.match(css, /html\.rd-p1:not\(\.o8-quest\) #f3Board/);
});

test('friends\' companions stay at night', () => {
  const fa = fs.readFileSync(path.join(__dirname, '..', 'friends-aquarium.js'), 'utf8');
  assert.doesNotMatch(fa, /if \(night\(\)\) return '';/);
});

test('iPhone Home Screen app: a page short by about the status bar is repaired, nothing else is', () => {
  const kb = fs.readFileSync(path.join(__dirname, '..', 'keyboard-fit.js'), 'utf8');
  assert.match(kb, /function shortPage\(o\)/);
  assert.match(kb, /st = W\.navigator\.standalone === true;/, 'iOS only');
  assert.match(kb, /if \(!ed\) \{ heal\(\);/, 'never while typing');
  assert.match(kb, /now - healAt < 3000 \|\| heals > 20/, 'rate limited');
  const sp = eval('(' + kb.slice(kb.indexOf('function shortPage(o)'), kb.indexOf('\n    }\n', kb.indexOf('function shortPage(o)')) + 6) + ')');
  assert.equal(sp({ standalone: true, editing: false, ih: 873, iw: 430, sh: 932 }), true, '59 pt short');
  assert.equal(sp({ standalone: true, editing: false, ih: 932, iw: 430, sh: 932 }), false, 'full screen');
  assert.equal(sp({ standalone: true, editing: true, ih: 873, iw: 430, sh: 932 }), false, 'typing');
  assert.equal(sp({ standalone: false, editing: false, ih: 873, iw: 430, sh: 932 }), false, 'Safari tab');
  assert.equal(sp({ standalone: true, editing: false, ih: 600, iw: 430, sh: 932 }), false, 'keyboard-sized gap');
  assert.equal(sp({ standalone: true, editing: false, ih: 380, iw: 900, sh: 430 }), false, 'landscape');
});

test('a sign-in coming back after the chat was drawn keeps the open chat open (its list gets filled)', () => {
  const cc = fs.readFileSync(path.join(__dirname, '..', 'community-chat.js'), 'utf8');
  const i = cc.indexOf('function ensureScope(){');
  const body = cc.slice(i, i + 900);
  assert.doesNotMatch(body, /threadOpen=false;/, 'no blind reset to closed');
  assert.match(body, /threadOpen=!!\(t0&&t0\.hasAttribute&&t0\.hasAttribute\('data-open'\)\);/);
});

test('21 Dec evening: no bedtime pop-up by itself in the redesign; a fresh launch takes a waiting build; the band repair re-measures', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /if \(!o\.force && document\.documentElement\.classList\.contains\("rd-p1"\)\) return null;/);
  assert.match(html, /if \(coldOn \|\| coldTouched \|\| !validBuild\(b\) \|\| updating \|\| performance\.now\(\) > COLD_MAX\) return;/);
  assert.match(html, /coldLoad\(v\.build\); clearUpd\(\); quietLoad\(v\.build\);/);
  assert.match(html, /if \(coldTouched \|\| updating \|\| document\.visibilityState !== "visible" \|\| navigator\.onLine === false \|\| quietBusy\(\)\) return;/, 'never under the fingers');
  const kb = fs.readFileSync(path.join(__dirname, '..', 'keyboard-fit.js'), 'utf8');
  assert.match(kb, /b\.style\.display = 'none'; void b\.offsetHeight; b\.style\.display = was;/);
  /* 23 Dec 2026, third try: the root is made taller by the missing part first, the older repairs only run if that did not help */
  assert.ok(kb.indexOf("H.style.setProperty('min-height', 'calc(100% + ' + (sh - ih) + 'px)')") > kb.indexOf('if (!shortPage({') && kb.indexOf("H.classList.add('kb-tall')") < kb.indexOf("b.style.display = 'none'"));
  assert.match(kb, /if \(D\.body\.style\.height !== px\) D\.body\.style\.height = px; if \(W\.scrollY \|\| W\.pageYOffset\) W\.scrollTo\(0, 0\);/);
  assert.match(kb, /keep\.forEach\(k => \{ try \{ k\[0\]\.scrollTop = k\[1\];/, 'scroll places are put back');
});
