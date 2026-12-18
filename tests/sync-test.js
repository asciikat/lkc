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
(async()=>{
const docs={cafes:{},kidviews:{}};const pages=[];
const isMem=(c,id,e)=>{const d=docs[c][id];if(!d)return false;const cafe=c==='cafes'?d:docs.cafes[d.cafe];return !!(e&&cafe&&cafe.members.includes(e))};
const bcast=(c,id)=>{for(const p of pages)p.evaluate(([k,d])=>window.__snap(k,d),[c+'/'+id,docs[c][id]||null]).catch(()=>{})};
const b=await chromium.launch();
async function dev(email,url,vp){
  const ctx=await b.newContext({viewport:vp||{width:390,height:844}});const p=await ctx.newPage();
  p.on('pageerror',e=>console.log('ERR',email,e.message));
  await p.exposeFunction('fbGet',(c,id,e)=>{const d=docs[c][id];if(!d)return null;if(c==='kidviews')return d;return isMem(c,id,e)?d:'DENIED'});
  await p.exposeFunction('fbSet',(c,id,d,e)=>{if(c==='cafes'&&!d.members.includes(e))return'permission-denied';if(c==='kidviews'&&!(docs.cafes[d.cafe]&&docs.cafes[d.cafe].members.includes(e)))return'permission-denied';docs[c][id]=JSON.parse(JSON.stringify(d));bcast(c,id)});
  await p.exposeFunction('fbUpdate',(c,id,pt,e)=>{const d=docs[c][id];if(!d)return'not-found';
    if(!isMem(c,id,e)){if(!(c==='kidviews'&&Object.keys(pt).every(k=>k==='wishes')&&pt.wishes.length<=40))return'permission-denied'}
    for(const[k,v]of Object.entries(pt)){if(v&&v.__op==='u'){if(!d[k].includes(v.v))d[k].push(v.v)}else if(v&&v.__op==='r')d[k]=d[k].filter(x=>x!==v.v);else d[k]=JSON.parse(JSON.stringify(v))}bcast(c,id)});
  await p.exposeFunction('fbDel',(c,id,e)=>{if(!isMem(c,id,e))return'permission-denied';delete docs[c][id];bcast(c,id)});
  await p.exposeFunction('fbQuery',v=>Object.entries(docs.cafes).filter(([i,d])=>d.members.includes(v)).map(([id,data])=>({id,data})));
  await p.addInitScript(`window.__email=${JSON.stringify(email)};`+MOCK);
  await p.goto(url);pages.push(p);return p;
}
const U='file://'+require('path').resolve(__dirname,'..','index.html');
const log=async(p,act,plus)=>{await p.click(`[data-act=${act}]`);for(let i=0;i<plus;i++)await p.click('#plus');await p.click('#logGo');await p.click('#msgBtns button')};
const A=await dev('dad@gmail.com',U,{width:820,height:1180});
await A.click('#openParent');await A.click('#famSign');await A.waitForTimeout(300);await A.click('#famStart');await A.waitForTimeout(300);
await A.fill('#sName','Lily');
console.log('kidBox visible',await A.isVisible('#kidBox'),'|',await A.textContent('#kidStatus'));
await A.click('#kidMake');await A.waitForTimeout(400);
const link=await A.inputValue('#kidLink');console.log('link',link.replace(/^.*\?/,'?'));
await A.click('#closeParent');await log(A,'b1',4);await A.waitForTimeout(2200);
const key=link.split('kid=')[1];
const Kd=await dev(null,U+'?kid='+key,{width:820,height:1180});await Kd.waitForTimeout(600);
console.log('kid:',await Kd.textContent('#title'),'| bal',await Kd.textContent('#bal'),await Kd.textContent('#dol'),'| settings visible',await Kd.isVisible('#openParent'),'| acts visible',await Kd.isVisible('#acts'),'| hello',await Kd.textContent('#kidHello'));
await Kd.click('[data-wi="🦄"]');await Kd.fill('#wName','Unicorn plushie');await Kd.fill('#wWhy','It sparkles');await Kd.click('#wGo');await Kd.waitForTimeout(500);await Kd.click('#msgBtns button');
await A.waitForTimeout(400);
console.log('parent sees wishes:',await A.$$eval('#wishes .rw h3',e=>e.map(x=>x.textContent)),'|',await A.textContent('#wishT'));
await A.click('[data-wshop]');await A.fill('#wsCost','300');await A.click('#wsGo');await A.waitForTimeout(2500);
console.log('kid wish status:',await Kd.textContent('#wishes .st'),'| kid shop has unicorn:',(await Kd.$$eval('#shop h3',e=>e.map(x=>x.textContent))).includes('Unicorn plushie'));
await log(A,'b3',0);await A.waitForTimeout(2500);console.log('kid bal after parent logs reading:',await Kd.textContent('#bal'));
// tamper attempt from kid page
const t=await Kd.evaluate(async k=>{try{await firebase.firestore().collection('kidviews').doc(k).update({bal:99999});return 'allowed'}catch(e){return e.code}},key);
console.log('kid tampering bal:',t);
await A.screenshot({path:'/tmp/lkc-ipad-parent.png',fullPage:true});
await Kd.screenshot({path:'/tmp/lkc-ipad-kid.png',fullPage:true});
await Kd.setViewportSize({width:390,height:844});await Kd.screenshot({path:'/tmp/lkc-phone-kid.png',fullPage:true});
await A.setViewportSize({width:1440,height:900});await A.screenshot({path:'/tmp/lkc-desk-parent.png'});
// turn off link
await A.setViewportSize({width:820,height:1180});await A.click('#openParent');await A.click('#kidOff');await A.click('#msgBtns button:nth-child(2)');await A.waitForTimeout(500);
console.log('after off, kid says:',await Kd.textContent('#kidHello'));
await b.close();})();
