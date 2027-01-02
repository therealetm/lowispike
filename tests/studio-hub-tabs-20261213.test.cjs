'use strict';
/* 2 Jan 2027: the row "Invite code" stands between the price and the shop (invite.js) */
/* 13 Dec 2026, fourth pass (Emmanuel: "the most valuable thing ... is the swipe file. And you've hidden it again ... a top bar menu bar
   ... just like in the community ... the camera button ... downloading transcripts, downloading whole YouTube ... big symbols so people
   understand ... other people shouldn't have access to my knowledge ... the downloaded videos should be saved to the phone ... remove
   stuff that doesn't work"): the Studio in the app's third tab is a top bar (Swipe file first, Camera, Download, the round picture
   for You) over one tab at a time. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HOME = R('studio/home.js'), HUB = R('studio/hub.css'), SH = R('studio/index.html'), VW = R('studio/video-words.js'), ST = R('studio/st.css');
const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i > 0, name); const j = src.indexOf('\n  function ', i + 10); return src.slice(i, j > 0 ? j : undefined); };

test('the top bar: Swipe file first and open by default, Camera, Download, then the round picture (You)', () => {
  const rail = fnBody(HOME, 'railHTML');
  /* changed 16 Dec 2026 (Emmanuel: "turn camera into creator ... Turn it to studio"): the middle tab is Studio, the creator space */
  const a = rail.indexOf("tabB('swipe'"), b = rail.indexOf("tabB('me'"), c = rail.indexOf("tabB('dl'"), d = rail.indexOf('class="st-pf');
  assert.ok(a > 0 && b > a && c > b && d > c, 'Swipe file, Studio, Download, You');
  assert.match(HOME, /var HT = 'swipe'/, 'the Swipe file is the tab you land on');
  assert.match(rail, /data-t="you" aria-label="' \+ esc\(t\('tYou'\)\)/, 'the round picture says what it is');
  assert.match(HOME, /if \(k === 'camgo'\) \{ try \{ W\.location\.href = W\.location\.pathname; \}/, 'the record button of the Studio tab opens the camera directly (no page in between)');
  assert.match(HOME, /if \(k === 'tab'\) \{ var nt = b\.dataset\.t;/);
  assert.match(fnBody(HOME, 'hubPaint'), /role="tablist"/); assert.match(fnBody(HOME, 'hubPaint'), /role="tabpanel"/);
  for (const k of ['tSwipe', 'tCam', 'tDl', 'tYou']) assert.match(HOME, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' EN/DE/ES');
});

test('the Swipe file draws inside its tab at once: big thumbnails, short names, views; the search and sort on top', () => {
  assert.match(HOME, /swipeHost: function \(\) \{ return SWH && SWH\.isConnected \? SWH : null; \}/);
  assert.match(SH, /function hubEl\(\) \{ var H = window\.StudioHome, el = H && H\.swipeHost && H\.swipeHost\(\); return el && TAB === 'swipe' \? el : null; \}/);
  assert.match(SH, /function paintHubTop\(top\)/);
  assert.match(SH, /if \(TAB === 'swipe' && !DATA\) \{ M\.innerHTML = '<div class="empty">' \+ esc\(t\('agLoading'\)\)/, 'loading, not "nothing here"');
  assert.match(SH, /'<span class="tt">' \+ esc\(nm\) \+ '<\/span>'/, 'a short name on every thumbnail');
  assert.match(SH, /function shortName\(x\)/);
  assert.match(ST, /\.tile \.tt\{position:absolute;/);
  assert.match(HUB, /\.st-hubsw \.pl-row\{grid-auto-columns:calc\(\(100% - 16px\) \/ 2\.4\)\}/, 'big thumbnails: two and a bit per row');
  assert.match(HOME, /repaint: function \(why\) \{ if \(why === 'swipe'\) return; soon\(\); \}/, 'the swipe list repaints itself, not the whole screen');
});

test('Download: one field, big symbols; the owner gets channel, transcript, video and Knowledge; everyone else only TikTok/Instagram words', () => {
  const p = fnBody(HOME, 'dlPaint');
  /* changed 30 Dec 2026 ("I added a link and there was no press button"): with a link in, the cards step aside for big buttons under it (tests/notice-20261230.test.cjs) */
  assert.match(p, /\(own && card \? dcard\('ch', 'chan', t\('chT'\)/, 'whole channel: owner only (the tx queue is owner only on the server)');
  assert.match(p, /dcard\('tx', 'words', t\('txT'\), t\(own \? 'txS' : 'txS2'\)/, 'transcript for everyone, the right promise for each');
  assert.match(p, /\(own \? \(!card \? '' : dcard\('vid', 'phone', t\('vT'\)/, 'saving a video: owner only (supabase/functions/dl is owner only)');
  assert.match(p, /\(own \? \(!card \? '' : dcard\('vid'[^\n]* \+ row\('know'/, "the owner's Knowledge never shows to anyone else");
  /* 27 Dec 2026 (night, Emmanuel: "Open this up so other people can also use it ... daily limits"): one YouTube video is for every
     member; only a whole channel or playlist stays the owner's */
  assert.match(p, /var yt = !own && d\.lists\.length > 0;/, 'one YouTube video is offered to everyone');
  assert.match(p, /if \(!own\) d = \{videos: d\.videos\.slice\(0, 1\), lists: \[\]/, 'a channel or playlist is not offered to others');
  assert.match(p, /yt \? t\('dYt'\)/);
  assert.match(HOME, /if \(b\.closest\('\.st-dc\.is-off'\)\) \{/, 'a card that cannot use the pasted link sends you back to the field');
  for (const k of ['chT', 'chS', 'chGo', 'chTalk', 'txT', 'txS', 'txS2', 'txGo', 'vT', 'vS', 'vGo', 'dlL', 'dlL2', 'dlPh', 'dlPaste', 'dlClear', 'dChan', 'dOne', 'dMany', 'dBad', 'dYt', 'dProf', 'kRow', 'kRowS', 'askS', 'askPh', 'askGo', 'yWork', 'yOwner', 'tBar'])
    assert.match(HOME, new RegExp('\\b' + k + ": \\['[^']+', '[^']+', '[^']+'\\]"), k + ' EN/DE/ES');
  assert.match(HOME, /chT: \['A whole YouTube channel'/); assert.match(HOME, /txT: \['Transcript of any video'/); assert.match(HOME, /vT: \['Download any video'/);
  for (const k of ['chan', 'words', 'phone', 'ask']) assert.match(HOME, new RegExp('\\n    ' + k + ": '<(rect|path)"), 'symbol ' + k);
});

test('each Download card opens its page with the link already in; the video goes to the phone through the save box', () => {
  const p = fnBody(HOME, 'dlPage');
  /* changed 19 Dec 2026 (creators: the pages show no flat job list, a started job opens the creators): the call takes jobs and onStarted too */
  assert.match(p, /SWd\.mount\(host, null, \{link: link, save: kind === 'vid', only: kind === 'vid' \? 'save' : '', auto: kind !== 'ch', note: owner\(\) \? '' : t\('txS2'\)[,}]/, 'others are told TikTok or Instagram, not YouTube');
  assert.match(VW, /esc\(OPT\.note \|\| t\('sub2'\)\)/);
  assert.match(p, /onClose: function \(\) \{ if \(host && SWd\.host\(\) === host\) SWd\.unmount\(\); \}/);
  assert.match(VW, /if \(HOST && OPT\.only === 'save'\)/, 'the video page shows the link and the save box only');
  assert.match(VW, /querySelector\('\[data-vs="go"\]'\)/, 'the save starts by itself once the link is in');
  assert.match(VW, /detect: detect/);
  assert.match(fnBody(HOME, 'talkGo'), /LV\.ask\(q\)/, 'Ask your channels uses the Knowledge answer of the live window');
});

test('You: account, About you, your work and the owner tools as rows; no AI pictures door anywhere in the tab', () => {
  const y = fnBody(HOME, 'youHTML');
  for (const k of ['about', 'mWork', 'mTalk', 'texts']) assert.ok(y.includes("row('" + k + "'"), k);
  assert.match(y, /data-h="accounts"/);
  /* 30 Dec 2026: the monthly price is the owner's first row (priceRow) */ assert.match(y, /if \(owner\(\)\) o \+= [^\n]*priceRow\(\) \+ inviteRow\(\) \+ shopRow\(\) \+ row\('agent'[^\n]*row\('aiuse'/, 'Monthly price, Shop and sellers (31 Dec 2026), Agent file and AI use for the owner only');
  for (const f of ['railHTML', 'youHTML', 'dlPaint', 'hubPaint']) assert.doesNotMatch(fnBody(HOME, f), /pics|pme|AI pictures/, f);
  assert.doesNotMatch(HOME, /function menuHTML|function topHTML|function wid\(/, 'the widget menu is gone');
});

/* 30 Dec 2026 (the bento look of the whole app, bento-app.css): the same heights, box corners instead of pills (rail and fields 24 -> 17,
   tabs 20 -> 13), active #1A3D4A -> #173b36, edge #6FE2D2 -> #5eead4 */
test('norm: rail 48/17, tabs 40/13, active #173b36 with the #5eead4 edge, input 48/17, chips 32/16, buttons 44/22, cards 20', () => {
  assert.match(HUB, /\.st-tabs\{[^}]*height:48px;padding:4px;border-radius:17px;background:var\(--nm-glass\)/);
  assert.match(HUB, /\.st-tab\{[^}]*height:40px;[^}]*border-radius:13px;/);
  assert.match(HUB, /\.st-tab\.is-on\{background:var\(--nm-act\);color:#fff;box-shadow:inset 0 0 0 1px var\(--nm-acc\)\}/);
  assert.match(HUB, /--nm-act:#173b36;--nm-acc:#5eead4/);
  assert.match(HUB, /\.st-dl-in\{[^}]*height:48px;[^}]*border-radius:17px;/);
  /* changed 20 Dec 2026 (studio-nav): the search and the sort are one pill (.st-qw); the 48/24 input norm is on the pill */
  assert.match(HUB, /\.st-qw\{[^}]*height:48px;[^}]*border-radius:17px;/);
  /* 29 Dec 2026, night (the bento box, tests/bento-20261229.test.cjs): the Download cards are compartments of the box. Before: .st-dc with padding 16, radius 20 and its own glass. */ assert.match(HUB, /\.bx-t\.st-dcb,[^{]*\{[^}]*min-height:146px;padding:12px/);
  assert.match(HUB, /\.st-dc \.st-dc-i,[^{]*\{width:44px;height:44px\}/, 'a lit symbol on each');
});

test('the bottom is never under the floating navigation, and only one blur layer (iPhone Safari)', () => {
  assert.match(HUB, /html\.st-hub\.st-menu #st\.ld-shell\{padding-bottom:calc\(var\(--nav-b,72px\) \+ 16px\)!important\}/);
  assert.match(HUB, /html\.st-hub\.st-menu:not\(\.st-paged\) #selbar\{bottom:var\(--nav-b,72px\)/, 'the Edit bar sits above the navigation too');
  assert.match(R('studio-frame.js'), /d\.documentElement\.style\.setProperty\('--nav-b'/);
  assert.match(R('studio-frame.js'), /e\.closest\('\.st-hubw,\.st-set,#stTourUI'\) && !d\.documentElement\.classList\.contains\('stt-page'\)/, 'the frame runs under the navigation while a tab is shown'); /* 30 Dec 2026, the Studio's guided tour (tests/studio-tour-20261230.test.cjs): also while its card stands over a tab */
  assert.doesNotMatch(HUB.replace(/\/\*[\s\S]*?\*\//g, ''), /:has\(/, 'no :has()');
  const blurs = HUB.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => /backdrop-filter/.test(l));
  for (const l of blurs) assert.match(l, /^\.st-tabs|^\s+-webkit-backdrop-filter:blur\(24px\)|^html\.st-hub \.ld-page,html\.st-hub \.st-page/, 'blur only on the rail and the page ground: ' + l.slice(0, 80));
  for (const sel of ['.bx-t.st-dcb,', '.st-hubsw .tile{', '.bx-t.ld-row{']) { const i = HUB.indexOf(sel); assert.ok(i > 0, sel); const r = HUB.slice(i, HUB.indexOf('}', i)); assert.doesNotMatch(r, /backdrop-filter|box-shadow:0 0/, sel); }
  assert.match(HUB, /@media \(prefers-reduced-motion:reduce\)\{html\.st-hub \.st-wb,html\.st-hub \.st-chip\{transition:none\}/);
});

test('the changed files load fresh (?v= bumped)', () => {
  /* 16 Dec 2026: hub.css changed again (the creator space of the Studio tab), so any version from 4 up */
  assert.match(SH, /<link rel="stylesheet" href="hub\.css\?v=([4-9]|\d{2,})">/);
  assert.match(SH, /<link rel="stylesheet" href="st\.css\?v=[2-9]">/);
  /* 14 Dec 2026: home.js changed again (the tab names fit in every language), so any version from 5 up */
  assert.match(SH, /<script src="home\.js\?v=([5-9]|\d{2,})"><\/script>/);
  /* changed 19 Dec 2026 (creators): video-words.js changed again, so any version from 4 up */
  assert.match(SH, /<script src="video-words\.js\?v=([4-9]|\d{2,})"><\/script>/);
});
