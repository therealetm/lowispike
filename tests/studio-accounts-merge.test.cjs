/* 4 Dec 2026 (Eman: Studio accounts vanished after a split second): account copies are merged by id, never replaced by a smaller one */
const test = require('node:test'), assert = require('node:assert');
const fs=require('fs'),vm=require('vm');
function run(local,best,cloud){
 const store={}; if(local)store['lowi.studio.accounts.v1']=JSON.stringify(local); if(best)store['lowi.studio.accounts.v1.best']=JSON.stringify(best);
 const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]};
 let pushed=null, el={addEventListener(){},style:{},querySelectorAll:()=>[],classList:{add(){},remove(){},contains(){}}};
 const doc={addEventListener(){},getElementById:()=>null,querySelector:()=>null,createElement:()=>el,body:el,head:el,documentElement:el};
 const win={document:doc,localStorage:ls,setTimeout:(f)=>{f();return 1},clearTimeout(){},STUDIO:{esc:x=>x,$:()=>null,L:'en',t:k=>k,tab:()=>'x',render(){},toast(){},sw:()=>[],hue:()=>1,sb:()=>null}};
 win.window=win; const ctx=vm.createContext(Object.assign(win,{console,JSON,Date,Math,Promise,Object,Array,String,Number,navigator:{},location:{href:'https://x/studio/'}}));
 try{vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','studio','accounts.js'),'utf8'),ctx);}catch(e){console.log('ERR',e.message);}
 return {store, win};
}
async function cl(local,best,cloudDoc){ const r=run(local,best,null); let up=null;
 const sb={rpc:()=>Promise.resolve({data:false}),auth:{getSession:()=>Promise.resolve({data:{session:{user:{id:'u'}}}})},from:()=>({select:()=>({eq:()=>({maybeSingle:()=>Promise.resolve({data:cloudDoc?{doc:cloudDoc}:null})})}),upsert:(o)=>{up=o.doc;return Promise.resolve({})}})};
 r.win.StudioAcc.cloud(sb); await new Promise(s=>setImmediate(s)); await new Promise(s=>setImmediate(s));
 return {local:JSON.parse(r.store['lowi.studio.accounts.v1']||'null'), up}; }
async function cl(local,best,cloudDoc){ const r=run(local,best,null); let up=null;
 const sb={rpc:()=>Promise.resolve({data:false}),auth:{getSession:()=>Promise.resolve({data:{session:{user:{id:'u'}}}})},from:()=>({select:()=>({eq:()=>({maybeSingle:()=>Promise.resolve({data:cloudDoc?{doc:cloudDoc}:null})})}),upsert:(o)=>{up=o.doc;return Promise.resolve({})}})};
 r.win.StudioAcc.cloud(sb); await new Promise(s=>setImmediate(s)); await new Promise(s=>setImmediate(s));
 return {local:JSON.parse(r.store['lowi.studio.accounts.v1']||'null'), up}; }
const real = {t: 1, cur: 'a1', list: [{id: 'a1', name: 'Food', handle: '@f', inspo: ['x']}, {id: 'a2', name: 'Gym', bio: 'b'}]};
const blank = {t: 9, cur: 'b', list: [{id: 'b', name: 'My account', handle: '', bio: '', inspo: [], drafts: []}]};
const names = d => Array.from(d.list, a => a.name);
test('a blank phone copy gets the accounts back from the spare copy', () => {
  const r = run(blank, real); assert.deepStrictEqual(names(JSON.parse(r.store['lowi.studio.accounts.v1'])), ['Food', 'Gym']); });
test('a newer but smaller cloud copy never removes accounts; the union is pushed', async () => {
  const x = await cl(real, null, {t: 50, cur: 'n', list: [{id: 'n', name: 'My account', drafts: [{id: 'd', text: 'hi'}]}]});
  assert.deepStrictEqual(names(x.local).sort(), ['Food', 'Gym', 'My account']); assert.deepStrictEqual(names(x.up).sort(), ['Food', 'Gym', 'My account']); });
test('an empty or blank phone takes the cloud accounts and pushes nothing blank', async () => {
  let x = await cl(blank, null, real); assert.deepStrictEqual(names(x.local), ['Food', 'Gym']); assert.strictEqual(x.up, null);
  x = await cl(null, null, real); assert.deepStrictEqual(names(x.local), ['Food', 'Gym']); });
test('an account deleted on another phone stays deleted', async () => {
  const x = await cl(real, real, Object.assign({}, real, {t: 60, list: [real.list[0]], gone: ['a2']})); assert.deepStrictEqual(names(x.local), ['Food']); });
