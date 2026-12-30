/* Community-only rules. No health, XP, contacts, or room-routing decisions. */
(function(root){
'use strict';
const EMOJI = ['❤️','👏','🙏','🌱','✨'];
/* 28 Oct 2026 (Emmanuel: "komische Emojis ... manche wiederholen sich ... du kannst normale iOS Emojis nutzen"): the five
   stored reaction keys stay exactly as they are (old builds, the cloud's reactions table and any policy on it keep working,
   and every reaction ever made still counts), but each one is SHOWN as a plain system emoji, in this order. The app's icon
   swap (spirit.js symbols()) used to draw 👏 and 🙏 as the same hands icon; .cm-emo text is never swapped now. */
const SHOW = [['❤️','❤️',['Heart','Herz','Corazón']],['👏','👍',['Thumbs up','Daumen hoch','Me gusta']],['🌱','😋',['Yummy','Lecker','Delicioso']],['✨','🔥',['Fire','Feuer','Fuego']],['🙏','🙏',['Thanks','Danke','Gracias']]];
function glyph(key){const s=SHOW.find(x=>x[0]===key);return s?s[1]:'';}
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const type = v => /^[IE][NS][TF][JP]$/.test(String(v || '').toUpperCase()) ? String(v).toUpperCase() : '';
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 28 Dec 2026: a text cut to a length can end in half an emoji. The server refuses such a text every time (and encodeURIComponent throws on it), so the half goes. */
const whole = v => String(v == null ? '' : v).replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g,x=>x.length===2?x:'');
const image = v => /^https:\/\//.test(String(v || '')) || /^data:image\/(png|jpeg|webp);base64,/.test(String(v || '')) ? v : '';
/* Oct 16 (E-man, handoff Task 11): a chat photo is an ordinary message whose body carries '📷 <public URL>' from OUR media bucket (uid/chat-<id>.jpg). No schema change; older clients still read it as text, and only links from the app's own bucket ever render as a picture. */
const PHOTO_RE = /(^|\s)\u{1F4F7} (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/chat-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png))(?=\s|$)/u;
function photo(text, uid){ const s=String(text||''), m=PHOTO_RE.exec(s); if(!m||(uid&&m[3]!==uid))return null; const caption=(s.slice(0,m.index)+m[1]+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(); return {src:m[2],caption}; }
/* Oct 16 (E-man: "I can't even send voice notes"): a voice note is the same kind of message: '🎤 <public URL>#d=<seconds>', the file at
   <uid>/voice-<id>.<m4a|mp4|aac|webm|ogg> in the same media bucket. Older clients read it as text; only our own bucket links play. */
const VOICE_RE = /(^|\s)\u{1F3A4} (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/voice-[A-Za-z0-9_-]{4,80}\.(?:m4a|mp4|aac|webm|ogg))(?:#d=(\d{1,3}))?(?=\s|$)/u;
function voice(text, uid){ const s=String(text||''), m=VOICE_RE.exec(s); if(!m||(uid&&m[3]!==uid))return null; const rest=(s.slice(0,m.index)+m[1]+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(); return {src:m[2],dur:Math.min(600,+m[4]||0),rest}; }
function voiceBody(src, dur){ const s=String(src||''); if(!voice('\u{1F3A4} '+s))return ''; const d=Math.max(1,Math.min(600,Math.round(+dur||0))); return '\u{1F3A4} '+s+'#d='+d; }
function photoBody(src, caption){ const s=String(src||''); if(!photo('\u{1F4F7} '+s))return ''; const c=whole(String(caption||'').replace(/\s+/g,' ').trim().slice(0,600-s.length-4)); return '\u{1F4F7} '+s+(c?' '+c:''); }
/* 7 Nov 2026 (Emmanuel: "inside of the community, they should be able to flick through the images ... without having to open it ...
   like ... iMessage"): an album is a photo message whose first picture is <uid>/chat-<id>-1.jpg followed by ' \u29C9<n>' (2 to 8);
   pictures 2..n sit next to it as chat-<id>-2.jpg ... so the message stays short. Older clients read it as a photo with the first
   picture (the count shows in the caption). */
const ALBUM_RE = /(^|\s)\u{1F4F7} (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/chat-[A-Za-z0-9_-]{4,72})-1\.jpg \u29C9([2-8])(?=\s|$)/u;
function album(text, uid){ const s=String(text||''), m=ALBUM_RE.exec(s); if(!m||(uid&&m[3]!==uid))return null; const n=+m[4], srcs=[]; for(let k=1;k<=n;k++)srcs.push(m[2]+'-'+k+'.jpg');
 const caption=(s.slice(0,m.index)+m[1]+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(); return {srcs,caption}; }
function albumBody(src1, n, caption){ const s=String(src1||''); n=Math.floor(+n||0); if(n<2||n>8||!/-1\.jpg$/.test(s))return ''; const head='\u{1F4F7} '+s+' \u29C9'+n; if(!album(head))return '';
 const c=whole(String(caption||'').replace(/\s+/g,' ').trim().slice(0,Math.max(0,600-head.length-1))); return head+(c?' '+c:''); }
/* 22 Oct (Emmanuel: "As the admin, I should be able to pin things when I want to"): a pin is an ordinary message in the room whose
   body is '📌⁠pin:<message id> <short text>' (U+2060 after the pin), unpin is '📌⁠unpin'. No schema change: everyone in the room loads and
   gets it live like any message. The newest marker wins; markers never show as chat lines. Only the owner's app offers Pin
   (LowiOwnerAdmin.isOwner(), server is_app_owner()); typed text can never become a marker. Server-side check for the owner to run:
   supabase/proposals/chat_pin_20261022.sql. */
const PIN_MARK='\u{1F4CC}\u2060';
const PIN_RE=/^\u{1F4CC}\u2060(?:pin:([A-Za-z0-9_-]{1,80})(?: ([\s\S]*))?|(unpin))$/u;
function pinOf(text){const m=PIN_RE.exec(String(text||''));if(!m)return null;return m[3]?{unpin:true,id:'',text:''}:{unpin:false,id:m[1],text:String(m[2]||'').replace(/\s+/g,' ').trim().slice(0,200)};}
function pinBody(id,text){if(!/^[A-Za-z0-9_-]{1,80}$/.test(String(id||'')))return '';const t=String(text||'').replace(/\s+/g,' ').trim().slice(0,160);return PIN_MARK+'pin:'+id+(t?' '+t:'');}
function unpinBody(){return PIN_MARK+'unpin';}
/* the room's current pin from its loaded messages (newest marker wins), or null */
function pinned(messages){let best=null;for(const m of (messages||[])){if(!m||m.status||typeof m.t!=='string')continue;const p=pinOf(m.t);if(!p)continue;const ts=+m.ts||0;if(!best||ts>=best.ts)best={...p,mark:m.id,uid:m.uid,ts};}return best&&!best.unpin?best:null;}
/* Oct 22 (Seven: "Logging, sharing to the community"): a shared meal is the same kind of message: '🍽 <public URL>#l=<low|mid|high>&n=<dish, URI-encoded> <caption>',
   the photo at <uid>/meal-<id>.jpg in the same media bucket. Only that meal: photo, dish name, spike rating, the caption typed. Never weight or health data. */
const MEAL_RE = /(^|\s)\u{1F37D}\uFE0F? (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/([A-Za-z0-9_-]{6,64})\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png))#l=(low|mid|high)&n=([A-Za-z0-9%._~!*'()-]{1,400})(?=\s|$)/u;
function dish(v){ let s=''; try{ s=decodeURIComponent(String(v||'')); }catch(e){ s=''; } return s.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,80).replace(/[\ud800-\udbff]$/,''); }
function meal(text, uid){ const s=String(text||''), m=MEAL_RE.exec(s); if(!m||(uid&&m[3]!==uid))return null; const name=dish(m[5]); if(!name)return null; const caption=(s.slice(0,m.index)+m[1]+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim(); return {src:m[2],lvl:m[4],name,caption}; }
function mealBody(src, name, lvl, caption){ const n=dish(encodeURIComponent(whole(String(name||'').replace(/\s+/g,' ').trim().slice(0,80)))), l=lvl==='medium'?'mid':String(lvl||''); if(!n||!/^(low|mid|high)$/.test(l))return ''; const head='\u{1F37D} '+String(src||'')+'#l='+l+'&n='+encodeURIComponent(n).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase()); if(!meal(head))return ''; const c=whole(String(caption||'').replace(/\s+/g,' ').trim().slice(0,Math.max(0,600-head.length-1))); return head+(c?' '+c:''); }
function identity(row){ row=row||{}; return {t:row.share_personality === true ? type(row.personality) : '',s:row.share_sign === true && SIGNS.includes(row.sign) ? row.sign : ''}; }
function quiet(p, now){ p=p||{}; if(p.quietEnabled === false)return false;const hour=(now||new Date()).getHours(),a=Number.isInteger(+p.quietStart)?Math.max(0,Math.min(23,+p.quietStart)):22,b=Number.isInteger(+p.quietEnd)?Math.max(0,Math.min(23,+p.quietEnd)):8; return a===b || (a<b ? hour>=a&&hour<b : hour>=a||hour<b); }
function message(m){if(!m||typeof m.id!=='string'||!m.id||typeof m.uid!=='string'||!m.uid||typeof m.t!=='string')return null;return {...m,by:String(m.by||'Member').slice(0,40),t:m.t.slice(0,600),ts:Number.isFinite(+m.ts)&&+m.ts>0?+m.ts:Date.now(),re:typeof m.re==='string'?m.re:null};}
function visible(messages, outbox, blocks, uid){
 const map=new Map();
 for(const m of (messages||[])){ if(!m || !m.id || !m.uid || m.demo || m.bot || pinOf(m.t) || (blocks[m.uid]&&blocks[m.uid].blocked))continue;const safe=message(m);if(safe)map.set(String(m.id),safe); }
 /* 28 Dec 2026 (the owner: "we can even barely see that the picture didn't go through"): what is not sent yet stays the last thing in the room, however many messages came after it */
 let top=0;map.forEach(m=>{if(m.ts>top)top=m.ts;});
 for(const m of (outbox||[])){const safe=message(m);if(safe&&!pinOf(safe.t)&&m.uid===uid&&!map.has(String(m.id))){if(safe.ts<=top)safe.ts=++top;map.set(String(m.id),safe);}}
 return [...map.values()].sort((a,b)=>a.ts-b.ts || String(a.id).localeCompare(String(b.id)));
}
function read(storage,key,fallback){try{const v=JSON.parse(storage.getItem(key));return v&&typeof v==='object'?v:fallback;}catch(e){return fallback;}}
function write(storage,key,value){try{storage.setItem(key,JSON.stringify(value));return true;}catch(e){return false;}}
/* the files a message points at in the app's own media bucket, as bucket paths (an album: all its pictures) */
const MEDIA = 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/';
const mediaUrl = path => MEDIA+path;
function files(text){const al=album(text);const src=al?al.srcs:[(photo(text)||meal(text)||voice(text)||{}).src];return src.filter(x=>x&&x.indexOf(MEDIA)===0).map(x=>x.slice(MEDIA.length));}
/* Durable outbox: the ids survive a lost answer, so sending one again can never post it twice.
   28 Dec 2026 (the owner, about photos stuck on "Delivery not confirmed": "it should be going through always"): until then the outbox
   tried once and waited for a tap. Now it keeps trying by itself: after 2, 5, 12, 30 and then every 60 seconds, at once when the phone
   is back online or the app comes back to the front, and after a restart, for a day after the person last tapped send. It stops for a
   message the server refused three times, for one whose file is gone, and for a text the person is changing in the composer (held).
   This file only says what is due: community-chat.js runs the clock. */
const PAUSE=[2e3,5e3,12e3,3e4,6e4], LOUD=2, KEEP=864e5;
const auto=(m,now)=>!!m&&!m.refused&&!m.held&&(now||Date.now())-(m.at||m.ts)<KEEP;
/* how a waiting message looks: 'sending', 'waiting' (missed once, trying again) or 'failed' (the red one) */
function delivery(m,off){if(m.refused||off)return 'failed';if((m.tries||0)>=LOUD)return 'failed';if(m.status==='sending')return 'sending';return auto(m)?'waiting':'failed';}
function session(options){
 const {scope,storage,send,changed=()=>{},delivered=()=>{},room=()=>'',filesOf=()=>[],clock=()=>{}}=options,key='lowi.community.draft.v1:'+scope;
 const old=read(storage,key,{}); let draft=old.draft&&typeof old.draft.text==='string'?{text:old.draft.text.slice(0,600),reply:typeof old.draft.reply==='string'?old.draft.reply:null,retryId:old.draft.retryId}:{text:'',reply:null};
 let outbox=Array.isArray(old.outbox)?old.outbox.map(message).filter(m=>m&&m.uid===scope).map(m=>({...m,status:'unconfirmed',next:0})):[];
 const busy=new Set(),done=new Set(),tags=new Map(); let storageOK=true;
 const save=()=>{storageOK=write(storage,key,{draft,outbox});changed();};
 /* it is out: said once per message, whichever way the news came */
 const out=m=>{if(done.has(m.id))return;done.add(m.id);try{delivered({...m});}catch(e){}};
 function setDraft(text,reply){const was=draft.retryId,retry=outbox.find(m=>m.id===was);draft={text:String(text).slice(0,600),reply:reply||null,retryId:retry&&retry.t===String(text).trim()&&retry.re===(reply||null)?retry.id:null};if(retry&&!draft.retryId)retry.held=true;save();}
 function confirm(rows){const ids=new Set((rows||[]).filter(m=>m.uid===scope).map(m=>String(m.id)));const seen=outbox.filter(m=>ids.has(String(m.id)));if(!seen.length)return;outbox=outbox.filter(m=>!ids.has(String(m.id)));if(draft.retryId&&ids.has(String(draft.retryId)))draft={text:'',reply:null};save();seen.forEach(out);}
 function add(m){m.room=room()||'';const up=filesOf(m.t);if(up&&up.length)m.up=up.slice();Object.assign(m,tags.get(m.id)||{});tags.delete(m.id);outbox.push(m);return m;}
 /* own=true: the outbox itself tries again, so the composer stays as it is */
 async function submit(by,retryId,own){
  let m=photoIn&&!retryId?null:outbox.find(x=>x.id===(retryId||draft.retryId));
  if(!m&&photoIn){const pin=photoIn;photoIn=null;if(outbox.length>=20)throw new Error('outbox-full');m={id:pin.id||options.id(),uid:scope,by,t:pin.text,ts:Date.now(),rx:{},re:pin.reply||null,status:'sending'};if(pin.line)m.line=true;if(pin.md&&typeof pin.md==='object')m.md=pin.md;add(m);}
  if(!m){if(retryId)return null;const text=whole(draft.text).trim();if(!text)return null;if(pinOf(text))throw new Error('reserved');if(outbox.length>=20)throw new Error('outbox-full');m=add({id:options.id(),uid:scope,by,t:text,ts:Date.now(),rx:{},re:draft.reply||null,status:'sending'});}
  if(busy.has(m.id))return null;
  busy.add(m.id);m.status='sending';
  if(!own){m.at=Date.now();m.tries=0;m.no=0;delete m.refused;delete m.held;if(draft.text.trim()===m.t&&draft.reply===m.re)draft={text:'',reply:null};}save();
  try{const row=await send(m);if(!row||row.id!==m.id||row.uid!==scope)throw new Error('missing-ack');outbox=outbox.filter(x=>x.id!==m.id);if(draft.retryId===m.id)draft={text:'',reply:null};save();out(m);return row;}
  catch(e){if(outbox.some(x=>x.id===m.id)){m.status='unconfirmed';m.next=Date.now()+PAUSE[Math.min(m.tries||0,PAUSE.length-1)];m.tries=(m.tries||0)+1;if(e&&e.gone)m.gone=true;if(e&&e.refused&&(m.no=(m.no||0)+1)>=(e.gone?1:3))m.refused=true;
    if(!own&&!draft.text&&!photo(m.t)&&!voice(m.t)&&!meal(m.t)&&!m.line)draft={text:m.t,reply:m.re,retryId:m.id};save();}throw e;}
  finally{busy.delete(m.id);changed();clock();}
 }
 /* the ones that may go again by themselves; all=true: now, whatever their pause */
 const due=(all,now)=>outbox.filter(m=>!busy.has(m.id)&&auto(m,now)&&(all||(m.next||0)<=(now||Date.now())));
 function retry(all){return Promise.all(due(all).map(m=>submit(m.by,m.id,true).catch(()=>null)));}
 /* ms until the next one is due, or -1 when nothing waits */
 function wait(now){now=now||Date.now();const w=outbox.filter(m=>!busy.has(m.id)&&auto(m,now)).map(m=>Math.max(0,(m.next||0)-now));return w.length?Math.min(...w):-1;}
 /* a photo is written to the outbox before its picture is up (photo-box.js keeps the file): same ack, same retry; its body never lands in the text draft */
 let photoIn=null;
 /* Oct 25: a meal photo also carries md (5th argument), the poster's own meal details (whitelisted by meal-detail-core.js before it gets here) */
 function submitPhoto(by,text,id,reply){if(!photo(text,scope)&&!voice(text,scope)&&!meal(text,scope))return Promise.reject(new Error('bad-photo'));const md=arguments[4];if(id&&outbox.some(x=>x.id===id))return submit(by,id);photoIn={text,id,reply:reply||null,md:md&&meal(text,scope)?md:null};return submit(by);}
 /* Oct 16 (energy hits): one short line sent on its own (same outbox, ack and retry); it never touches or lands in the text draft */
 function submitLine(by,text){const t=whole(String(text||'').trim().slice(0,600));if(!t)return Promise.reject(new Error('empty'));photoIn={text:t,id:null,reply:null,line:true};return submit(by);}
 function discard(id){if(busy.has(id))return;outbox=outbox.filter(m=>m.id!==id);if(draft.retryId===id)draft={text:'',reply:null};save();}
 /* a small note that travels with the message with this id (what to do once it is out) */
 const tag=(id,o)=>{tags.set(id,o);};
 /* busy: a text is on its way. A picture takes longer and never blocks the composer */
 const texts=()=>outbox.some(m=>busy.has(m.id)&&!m.tries&&!files(m.t).length);
 return {setDraft,confirm,submit,submitPhoto,submitLine,discard,retry,wait,tag,state:()=>({draft:{...draft},outbox:outbox.map(m=>({...m})),storageOK,busy:texts()})};
}
/* Oct 20 (bug hunt BH-020): a photo upload takes seconds and the composer stays usable meanwhile. When it lands, only what went out
 with the photo leaves the composer: its caption (also as the start of a longer text) and the reply it answered. Anything typed or
 picked during the upload stays. sent/cur = {text, reply}. */
function afterCaption(sent, cur){
 const st=String(sent&&sent.text||''),ct=String(cur&&cur.text||''),sr=sent&&sent.reply||null,cr=cur&&cur.reply||null;
 let text=ct;if(st.trim()){if(ct===st||ct.trim()===st.trim())text='';else if(ct.startsWith(st))text=ct.slice(st.length).replace(/^\s+/,'');}
 return {text,reply:cr&&cr!==sr?cr:null};
}
/* 30 Dec 2026 (Emmanuel, about one person's photos filling the room: "if you post ... 3 stuff in the span of 1 hour ... it then turns into like
 a carousel ... So they don't fill up the community with just one picture"): the photo posts one person sends within SET_MS of the first
 one are ONE post to swipe through, at most SET_MAX pictures. list = the room's messages in time order, isPhoto(m) says which ones count.
 -> [{m}] in the same order; a set stands where its newest photo stands: {m: the newest, set: [newest ... oldest], key: the first one's id}.
 Nothing is changed or sent: every photo stays its own message with its own heart, menu and percent, also those posted before this. */
const SET_MS=36e5,SET_MAX=10;
function sets(list, isPhoto){
 const open=new Map(),at=new Map(),out=[];
 for(const m of (list||[])){ if(!m||!m.uid||!isPhoto(m))continue; let g=open.get(m.uid);
  if(!g||(+m.ts||0)-g.t>SET_MS||g.l.length>=SET_MAX){g={t:+m.ts||0,l:[]};open.set(m.uid,g);} g.l.push(m);at.set(m,g); }
 for(const m of (list||[])){ const g=at.get(m); if(!g||g.l.length<2)out.push({m}); else if(g.l[g.l.length-1]===m)out.push({m,set:g.l.slice().reverse(),key:g.l[0].id}); }
 return out;
}
const api={sets,SET_MS,SET_MAX,EMOJI,SHOW,glyph,SIGNS,type,esc,image,photo,photoBody,album,albumBody,voice,voiceBody,meal,mealBody,pinOf,pinBody,unpinBody,pinned,identity,quiet,message,visible,read,write,session,afterCaption,whole,files,mediaUrl,auto,delivery};
if(typeof module==='object'&&module.exports)module.exports=api;else root.LowiChatCore=api;
})(typeof window==='object'?window:globalThis);
