// A stand-in Firebase for the tests: phones (browser contexts) sharing one in-memory Firestore that applies
// the same membership rules, kidviews limits and document size as the real one.
const {chromium}=require('playwright');
const MOCK=`(()=>{const subs={};let authObj;
window.__snap=(k,data)=>{(subs[k]||[]).forEach(cb=>cb({exists:!!data,metadata:{hasPendingWrites:false},data:()=>data}))};
const em=()=>authObj.user&&authObj.user.email;
const ref=(c,id)=>({id,get:async()=>{const d=await fbGet(c,id,em());if(d==='DENIED')throw{code:'permission-denied'};return{exists:!!d,data:()=>d}},
 set:async d=>{const r=await fbSet(c,id,d,em());if(r)throw{code:r}},update:async p=>{const r=await fbUpdate(c,id,p,em());if(r)throw{code:r}},
 delete:async()=>{const r=await fbDel(c,id,em());if(r)throw{code:r}},
 onSnapshot(cb,err){const k=c+'/'+id;(subs[k]=subs[k]||[]).push(cb);fbGet(c,id,em()).then(d=>{if(d==='DENIED')err&&err();else cb({exists:!!d,metadata:{hasPendingWrites:false},data:()=>d})});return()=>{subs[k]=subs[k].filter(x=>x!==cb)}}});
const db={collection:c=>({doc:id=>ref(c,id||Math.random().toString(36).slice(2,14)),where:(f,op,v)=>({get:async()=>{const l=await fbQuery(v);return{empty:!l.length,docs:l.map(x=>({id:x.id,data:()=>x.data}))}}})}),
 runTransaction:async fn=>{let pend;await fn({get:r=>r.get(),update:(r,p)=>{pend=[r,p]}});if(pend)await pend[0].update(pend[1])}};
authObj={user:null,onAuthStateChanged(cb){this.cb=cb;setTimeout(()=>cb(this.user))},async signInWithPopup(){this.user={email:window.__email,uid:window.__email};this.cb(this.user)},async signOut(){this.user=null;this.cb(null)}};
window.firebase={apps:[],initializeApp(){this.apps.push(1)},auth:Object.assign(()=>authObj,{GoogleAuthProvider:class{}}),firestore:Object.assign(()=>db,{FieldValue:{arrayUnion:v=>({__op:'u',v}),arrayRemove:v=>({__op:'r',v})}})};
})()`;
// The same limits as kidviews in firestore.rules: without being a member, her page may change only
// wishes (up to 40), claims (up to 30) and pick (a map or null).
const kidOk=pt=>Object.keys(pt).every(k=>['wishes','claims','pick'].includes(k))
  &&(!('wishes' in pt)||(Array.isArray(pt.wishes)&&pt.wishes.length<=40))
  &&(!('claims' in pt)||(Array.isArray(pt.claims)&&pt.claims.length<=30))
  &&(!('pick' in pt)||pt.pick===null||(typeof pt.pick==='object'&&!Array.isArray(pt.pick)));
let fails=0;
const check=(label,ok,extra)=>{console.log((ok?'ok    ':'FAIL  ')+label+(extra!==undefined?'  | '+extra:''));if(!ok)fails++};
// What a document takes in Firestore, as its docs count it (strings are UTF-8 bytes + 1, numbers 8). Over
// 1 MiB the real one refuses the write, so this one does too.
const bytes=v=>typeof v==='string'?Buffer.byteLength(v)+1:typeof v==='number'?8:Array.isArray(v)?v.reduce((n,x)=>n+bytes(x),0)
  :v&&typeof v==='object'?Object.entries(v).reduce((n,[k,x])=>n+bytes(k)+bytes(x),0):1;
const tooBig=(id,d)=>bytes(d)+bytes('kidviews')+bytes(id)+16+32>1048576;
async function start(){
const docs={cafes:{},kidviews:{}};const pages=[];
const isMem=(c,id,e)=>{const d=docs[c][id];if(!d)return false;const cafe=c==='cafes'?d:docs.cafes[d.cafe];return !!(e&&cafe&&cafe.members.includes(e))};
const bcast=(c,id)=>{for(const p of pages)p.evaluate(([k,d])=>window.__snap(k,d),[c+'/'+id,docs[c][id]||null]).catch(()=>{})};
const b=await chromium.launch();
// a phone of its own; seed is what its browser already has saved
async function dev(email,url,vp,seed){
  const ctx=await b.newContext({viewport:vp||{width:390,height:844}});
  return seed?open(ctx,email,url,(_,x)=>x,seed):open(ctx,email,url)}
// The page on that phone (again, after closing it). edit(saved, arg) returns what the phone should have saved
// instead, for a seed or for what happened while it was away. It runs on a plain page first, not in an init
// script: one that touches localStorage as a page starts makes Chromium lose that page's storage now and then.
async function open(ctx,email,url,edit,arg){const p=await ctx.newPage();
  if(edit){await p.goto(U.replace('index.html','manifest.webmanifest'));
    await p.evaluate(`(()=>{const k='pointquest.v1';localStorage.setItem(k,JSON.stringify((${edit})(JSON.parse(localStorage.getItem(k)),${JSON.stringify(arg)})))})()`)}
  p.on('pageerror',e=>{console.log('ERR',email,e.message);fails++});
  await p.exposeFunction('fbGet',(c,id,e)=>{const d=docs[c][id];if(!d)return null;if(c==='kidviews')return d;return isMem(c,id,e)?d:'DENIED'});
  await p.exposeFunction('fbSet',(c,id,d,e)=>{if(c==='cafes'&&!d.members.includes(e))return'permission-denied';if(c==='kidviews'&&!(docs.cafes[d.cafe]&&docs.cafes[d.cafe].members.includes(e)))return'permission-denied';if(tooBig(id,d))return'invalid-argument';docs[c][id]=JSON.parse(JSON.stringify(d));bcast(c,id)});
  await p.exposeFunction('fbUpdate',(c,id,pt,e)=>{if(!docs[c][id])return'not-found';const d={...docs[c][id]};
    if(!isMem(c,id,e)){if(!(c==='kidviews'&&kidOk(pt)))return'permission-denied'}
    for(const[k,v]of Object.entries(pt)){if(v&&v.__op==='u'){if(!d[k].includes(v.v))d[k]=[...d[k],v.v]}else if(v&&v.__op==='r')d[k]=d[k].filter(x=>x!==v.v);else d[k]=JSON.parse(JSON.stringify(v))}
    if(tooBig(id,d))return'invalid-argument';docs[c][id]=d;bcast(c,id)});
  await p.exposeFunction('fbDel',(c,id,e)=>{if(!isMem(c,id,e))return'permission-denied';delete docs[c][id];bcast(c,id)});
  await p.exposeFunction('fbQuery',v=>Object.entries(docs.cafes).filter(([i,d])=>d.members.includes(v)).map(([id,data])=>({id,data})));
  await p.addInitScript(`window.__email=${JSON.stringify(email)};`+MOCK);
  await p.goto(url);pages.push(p);return p;
}
const done=async()=>{await b.close();console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exitCode=fails?1:0};
return{docs,bcast,dev,open,done}}
const U='file://'+require('path').resolve(__dirname,'..','index.html');
const W=ms=>new Promise(r=>setTimeout(r,ms));
// close whatever popped up after logging: the message dialog or the milestone party
const dismiss=async p=>{for(const s of ['#yayGo','#msgBtns button']){if(await p.isVisible(s))await p.click(s)}};
const log=async(p,sel,plus)=>{await p.click(sel);for(let i=0;i<plus;i++)await p.click('#plus');await p.click('#logGo');await W(300);await dismiss(p)};
const bal=p=>p.textContent('#bal');
module.exports={start,check,bytes,U,W,dismiss,log,bal};
