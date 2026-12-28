/* Uses the existing auth client. Messages are read and written in this phone's support room (host.room(), community-rooms.js). */
(function(root){
'use strict';
function create(host, changed){
 let phase='idle',error='',flight=null,epoch=0,edits=[],reactionBusy=new Set();
 const uid=()=>host.state().uid||'';
 const still=id=>id&&id===uid();
 const room=()=>{try{const r=host.room&&host.room();return typeof r==='string'&&r?r:'all';}catch(e){return 'all';}};
 let flightRoom='';
 const state=()=>({uid:uid(),phase,error,realtime:host.state().chatRealtime||'connecting'});
 async function request(query){const ctl=new AbortController();let timer;try{return await Promise.race([typeof query.abortSignal==='function'?query.abortSignal(ctl.signal):query,new Promise((_,reject)=>{timer=setTimeout(()=>{ctl.abort();reject(new Error('timeout'));},12000);})]);}finally{clearTimeout(timer);}}
 const result=async q=>{const r=await request(q);if(r.error)throw r.error;return r.data;};
 function map(r,reactions){const rx={};(reactions||[]).filter(x=>x.message_id===r.id).forEach(x=>(rx[x.emoji]=rx[x.emoji]||[]).push(x.who||'Member'));return {id:r.id,uid:r.user_id,by:r.who||'Member',t:r.body||'',ts:Date.parse(r.created_at)||Date.now(),re:r.reply_to||null,rx,md:r.meal&&typeof r.meal==='object'?r.meal:null};}
 const fields='id,user_id,who,body,reply_to,created_at,room,meal'; /* Oct 25: meal = the poster's meal details (messages.meal jsonb) */
 function notify(event){if(flight&&event&&event.id){const m=host.messages().find(m=>m.id===event.id);edits.push({id:event.id,type:event.type,message:m||null});}changed();}
 /* 22 Oct: the room's newest pin markers, also when they are older than the last 300 messages (a failed lookup just means no extra rows) */
 async function pinRows(sb,rm){try{return await result(sb.from('messages').select(fields).eq('room',rm).like('body','\u{1F4CC}\u2060%').order('created_at',{ascending:false}).limit(3));}catch(e){return [];}}
 function reset(){epoch++;flight=null;edits=[];phase='idle';error='';reactionBusy.clear();}
 async function reload(){
  const id=uid();if(!id)return false;if(flight&&flightRoom===room())return flight;if(flight){epoch++;flight=null;}const rm=room();flightRoom=rm;
  const turn=epoch;phase='loading';error='';edits=[];changed();
  const task=(async()=>{try{
   const sb=await host.client();
   /* Oct 28 (Emmanuel: "Chat einfach wirklich nur für Menschen"): bot accounts' messages and reactions stay out (chat-humans-core.js, by id and server flag) */
   const HU=root.LowiChatHumans,notBots=q=>HU?q.not('user_id','in',HU.notIn(120)):q;
   const [rows1,rx1,pins]=await Promise.all([result(notBots(sb.from('messages').select(fields).eq('room',rm)).order('created_at',{ascending:false}).limit(300)),result(sb.from('reactions').select('message_id,user_id,who,emoji').limit(10000)),pinRows(sb,rm)]);
   const rows0=HU?HU.keep(rows1):rows1,rx=HU?HU.keepRx(rx1):rx1;
   const seen=new Set((rows0||[]).map(r=>r.id)),rows=(rows0||[]).concat((pins||[]).filter(r=>r&&!seen.has(r.id)&&!(HU&&HU.isBotAuthor(r))).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))));
   if(!still(id)||turn!==epoch||rm!==room())return false;
   const merged=new Map((rows||[]).slice().reverse().map(r=>[r.id,map(r,rx)]));
   for(const e of edits){if(e.message)merged.set(e.id,e.message);else merged.delete(e.id);}
   const touched=new Set(edits.map(e=>e.id)),current=host.reactions();
   const mergedRx=(rx||[]).filter(r=>!touched.has(r.message_id)).concat(current.filter(r=>touched.has(r.message_id)&&merged.has(r.message_id)));
   host.replace([...merged.values()].sort((a,b)=>a.ts-b.ts),mergedRx);phase='ready';changed();return true;
  }catch(e){if(still(id)&&turn===epoch){phase='error';error='load';changed();}return false;}finally{if(turn===epoch){flight=null;edits=[];}}})();
  flight=task;return task;
 }
 /* 28 Dec 2026 (DECISIONS.md "a photo in the chat always goes out"): what the server's answer means for the message.
    DETAIL: something in the meal details or a text is not accepted; the photo then goes without its details rather than not at all.
    NO: the server will not take it as it is (e.refused, the outbox stops after three of these). Everything else is worth another try. */
 const DETAIL=/^(22|23514|PGRST204|42703)/, NO=/^(22|2350[23]|23514|42501)/;
 const codeOf=e=>String(e&&(e.code||e.statusCode)||''), oldKey=e=>/^PGRST30[13]$/.test(codeOf(e))||/jwt|unauthorized/i.test(String(e&&e.message||''));
 async function fresh(sb,e){if(oldKey(e)&&sb.auth&&typeof sb.auth.refreshSession==='function')try{await request(sb.auth.refreshSession());}catch(x){}}
 async function send(m){
  const id=uid(),rm=m.room||room();if(!still(m.uid)||!id)throw new Error('auth');const sb=await host.client();if(!still(id))throw new Error('auth');
  // A prior insert may have committed even when its response never arrived.
  const find=()=>result(sb.from('messages').select(fields).eq('id',m.id).eq('user_id',id).maybeSingle());
  const put=md=>result(sb.from('messages').insert(Object.assign({id:m.id,user_id:id,room:rm,who:root.LowiChatCore.whole(m.by.slice(0,40)),body:m.t,reply_to:m.re},md?{meal:md}:{})).select(fields).single());
  let row=null,md=m.md&&typeof m.md==='object'?m.md:null;
  try{row=await find();
   while(!row){try{row=await put(md);break;}catch(e){if(codeOf(e)==='23505'){row=await find();break;}if(md&&DETAIL.test(codeOf(e))){md=null;continue;}throw e;}}
  }catch(e){if(NO.test(codeOf(e)))e.refused=true;await fresh(sb,e);throw e;}
  if(!still(id)||!row||row.id!==m.id||row.user_id!==id||row.body!==m.t||row.reply_to!==(m.re||null))throw new Error('missing-ack');
  const msg=map(row,host.reactions());if(rm===room())host.upsert(msg);changed();return msg;
 }
 /* one file into the media bucket, up to a minute per try. The same path is written over, so a second try never leaves a second picture */
 async function upload(path,blob,types){const sb=await host.client();let err=null;
  for(const ct of types&&types.length?types:['image/jpeg']){let t;try{
    const up=await Promise.race([sb.storage.from('media').upload(path,blob,{contentType:ct,upsert:true,cacheControl:'31536000'}),new Promise((_,no)=>{t=setTimeout(()=>no(new Error('timeout')),60000);})]);
    if(up&&!up.error)return true;err=(up&&up.error)||new Error('upload');}catch(e){err=e;}finally{clearTimeout(t);}
   if(!/^4(00|15)$/.test(codeOf(err)))break;}
  if(codeOf(err)==='413')err.refused=true;await fresh(sb,err);throw err;}
 async function remove(mid){
  const id=uid(),m=host.messages().find(m=>m.id===mid);if(!id||!m||m.uid!==id)throw new Error('owner');const sb=await host.client();if(!still(id))throw new Error('auth');
  const rows=await result(sb.from('messages').delete().eq('id',mid).eq('user_id',id).select('id'));
  if(!still(id)||!rows||!rows.some(r=>r.id===mid))throw new Error('missing-delete-ack');host.remove(mid);changed();
 }
 async function react(mid,emoji,name){
  const id=uid(),key=mid+':'+emoji;if(!id||!root.LowiChatCore.EMOJI.includes(emoji)||reactionBusy.has(key))return;
  if(!host.messages().some(m=>m.id===mid))return;reactionBusy.add(key);
  const before=host.reactions().filter(x=>x.message_id===mid&&x.user_id===id&&x.emoji===emoji),had=before.length>0;
  const without=()=>host.reactions().filter(x=>!(x.message_id===mid&&x.user_id===id&&x.emoji===emoji));
  host.setReactions(without().concat(had?[]:[{message_id:mid,user_id:id,who:name,emoji}]));changed();
  try{const sb=await host.client();if(!still(id))throw new Error('auth');if(had)await result(sb.from('reactions').delete().match({message_id:mid,user_id:id,emoji}));else await result(sb.from('reactions').insert({message_id:mid,user_id:id,who:name.slice(0,40),emoji}));}
  catch(e){if(still(id)){host.setReactions(without().concat(before));changed();}throw e;}
  finally{reactionBusy.delete(key);}
 }
 async function table(name,action){const id=uid();if(!id)throw new Error('auth');const sb=await host.client();if(!still(id))throw new Error('auth');const data=await result(action(sb.from(name),id));if(!still(id))throw new Error('auth');return data;}
 return {state,reload,send,upload,remove,react,notify,reset,table,reactionBusy:(id,em)=>reactionBusy.has(id+':'+em)};
}
if(typeof module==='object'&&module.exports)module.exports={create};else root.LowiCommunityCloud={create};
})(typeof window==='object'?window:globalThis);
