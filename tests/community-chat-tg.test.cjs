'use strict';
/* 21 Oct 2026, Community room in the exact Eden/Telegram layout, brand dark theme instead of white. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const js=read('community-chat.js'),css=read('community-tg.css'),html=read('index.html'),sw=read('sw.js');
/* reuse the chat UI test's DOM fixture as is, so both suites drive the same fake page */
const ui=read('tests/community-chat-ui.test.cjs');
const fixture=new Function('require','assert','fs','vm','path','__dirname','K',ui.slice(ui.indexOf('function fixture(){'),ui.indexOf('\ntest('))+'\nreturn fixture;')(require,assert,fs,vm,path,path.join(__dirname),require('../community-chat-core.js'));

test('room top bar: back and members on one row (22 Oct: no centre pill), no pinned bar until the admin pins',()=>{
 const f=fixture(),m=f.el.innerHTML;
 assert.match(m,/class="cg-thead cr-head"[\s\S]*class="cg-x cr-back"[\s\S]*class="cr-srt"><b id="cgThreadTitle"><\/b>[\s\S]*id="crCname"[\s\S]*class="cr-members" id="crMembers" data-chat="members"[\s\S]*<\/header><div class="cr-pin" id="crPin" hidden><\/div>/);
 assert.doesNotMatch(m,/class="cr-id"|class="cr-ic"/,'the sparkle pill with the room title is gone');
 assert.match(m,/id="crLink"/,'connection state is kept for screen readers');
 f.scope('a');
 assert.equal(f.nodes.crCname.textContent,'LOWiSPIKE Community');
 assert.equal(f.nodes.crPin.innerHTML,'','nothing pinned: no fake welcome pin');assert.equal(f.nodes.crPin.hidden,true);
 assert.doesNotMatch(js,/Welcome to the galaxy/);
 assert.equal(f.nodes.crMembers.attrs['aria-expanded'],'false');
 f.click({chat:'members'});assert.equal(f.nodes.crMembers.attrs['aria-expanded'],'true');assert('open' in f.nodes.crCrew.dataset);
 assert.match(f.nodes.crCrew.innerHTML,/Recent voices/,'the members list never opens empty');
 f.click({chat:'members'});assert.equal(f.nodes.crMembers.attrs['aria-expanded'],'false');
});
/* changed 13 Dec 2026 (Emmanuel: "We don't want any timestamp, so it looks more active ... no timestamp to when the person sent a message"):
   the footer keeps the actions button, the time is gone */
test('bubble: sender name on top, reply quote, a footer with the actions button and no time',()=>{
 const f=fixture(),out=f.win.LowiCommunity.messageHTML({id:'m',uid:'b',by:'Same name',t:'Hello https://example.com',ts:Date.now(),rx:{}},[]);
 assert.match(out,/<div class="cm-bub[^"]*"[^>]*>[\s\S]*cs-name[\s\S]*Hello[\s\S]*<div class="cm-foot">[\s\S]*data-chat="more"[\s\S]*<\/button><\/div>/);
 assert.doesNotMatch(out,/<time/,'no time anywhere on the message');
 assert.doesNotMatch(out,/class="cs-by"[^]*?<time[^]*?<\/div>[^]*?cm-foot/,'the time is no longer in the name row');
});
test('room strings exist in English, German and Spanish',()=>{
 for(const k of ['roomCommunity','roomMembers','roomPinned','pinMsg','unpinMsg','pinGo','pinFailed','pinGone','roomMsg','roomNoCrew']){const m=js.match(new RegExp('[ ,]'+k+":\\['([^']+)','([^']+)','([^']+)'\\]"));assert(m,k);}
});
test('room composer: photo button moves left of the field in the room (DOM order too), right of it in the galaxy',()=>{
 assert.match(js,/const left=!!threadOpen&&!selN;if\(left&&ph\.nextElementSibling!==inp\)inp\.parentNode\.insertBefore\(ph,inp\)/);
 assert.match(js,/threadOpen\?tr\('roomMsg'\):tr\('message'\)/,'the room field says Message again (28 Dec 2026, owner; 22 Nov to then LOWiSPIKE)');
});
test('Telegram sheet is scoped to the room, loads after the other community sheets, is precached, and never uses white borders',()=>{
 const i=html.indexOf('community-tg.css');assert(i>html.indexOf('community-room.css')&&i>html.indexOf('community-composer.css')&&i>html.indexOf('community-chat.css'));
 assert.match(sw,/"community-tg\.css"/);
 const body=css.replace(/\/\*[\s\S]*?\*\//g,'');
 for(const r of body.split('}')){const sel=r.split('{').slice(-2)[0].trim();if(!sel||sel.startsWith('@')||/^--|:[^{]*;/.test(sel))continue;for(const s of sel.split(/,(?![^(]*\))/))assert.match(s,/#cmPaneChat\[data-spirit-chat\]|#cmPaneChat#cmPaneChat\[data-room\]|html\.cr-room/,'unscoped: '+s);}
 assert.doesNotMatch(body,/border[^;{}]*:(?:[^;{}]*)(#fff\b|#ffffff|white|rgba\(255,\s*255,\s*255,\s*\.[5-9])/i,'glowing brand edges, not white borders');
 assert.match(body,/\.cr-pin::before\{[^}]*background:var\(--cr-acc-strong\)/,'pinned bar in brand colours (item 37: Brain cyan by night, deep cyan by day)');
});
