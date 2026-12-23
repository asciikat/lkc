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
(async()=>{
const docs={cafes:{},kidviews:{}};const pages=[];
const isMem=(c,id,e)=>{const d=docs[c][id];if(!d)return false;const cafe=c==='cafes'?d:docs.cafes[d.cafe];return !!(e&&cafe&&cafe.members.includes(e))};
const bcast=(c,id)=>{for(const p of pages)p.evaluate(([k,d])=>window.__snap(k,d),[c+'/'+id,docs[c][id]||null]).catch(()=>{})};
const b=await chromium.launch();
async function dev(email,url,vp){
  const ctx=await b.newContext({viewport:vp||{width:390,height:844}});const p=await ctx.newPage();
  p.on('pageerror',e=>{console.log('ERR',email,e.message);fails++});
  await p.exposeFunction('fbGet',(c,id,e)=>{const d=docs[c][id];if(!d)return null;if(c==='kidviews')return d;return isMem(c,id,e)?d:'DENIED'});
  await p.exposeFunction('fbSet',(c,id,d,e)=>{if(c==='cafes'&&!d.members.includes(e))return'permission-denied';if(c==='kidviews'&&!(docs.cafes[d.cafe]&&docs.cafes[d.cafe].members.includes(e)))return'permission-denied';docs[c][id]=JSON.parse(JSON.stringify(d));bcast(c,id)});
  await p.exposeFunction('fbUpdate',(c,id,pt,e)=>{const d=docs[c][id];if(!d)return'not-found';
    if(!isMem(c,id,e)){if(!(c==='kidviews'&&kidOk(pt)))return'permission-denied'}
    for(const[k,v]of Object.entries(pt)){if(v&&v.__op==='u'){if(!d[k].includes(v.v))d[k].push(v.v)}else if(v&&v.__op==='r')d[k]=d[k].filter(x=>x!==v.v);else d[k]=JSON.parse(JSON.stringify(v))}bcast(c,id)});
  await p.exposeFunction('fbDel',(c,id,e)=>{if(!isMem(c,id,e))return'permission-denied';delete docs[c][id];bcast(c,id)});
  await p.exposeFunction('fbQuery',v=>Object.entries(docs.cafes).filter(([i,d])=>d.members.includes(v)).map(([id,data])=>({id,data})));
  await p.addInitScript(`window.__email=${JSON.stringify(email)};`+MOCK);
  await p.goto(url);pages.push(p);return p;
}
const U='file://'+require('path').resolve(__dirname,'..','index.html');
const W=ms=>new Promise(r=>setTimeout(r,ms));
// close whatever popped up after logging: the message dialog or the milestone party
const dismiss=async p=>{for(const s of ['#yayGo','#msgBtns button']){if(await p.isVisible(s))await p.click(s)}};
// tap an activity, then a time
const log=async(p,sel,h)=>{await p.click(sel);await p.click(`#times [data-q="${h}"]`);await W(300);await dismiss(p)};
const chips=p=>p.$$eval('#times button',e=>e.map(x=>x.querySelector('b').textContent+' '+x.querySelector('small').innerText.replace(/\s+/g,' ')).join(' | '));
const bal=p=>p.textContent('#bal');

// ---- grown-up phone: share, name her, make her link
const A=await dev('dad@gmail.com',U,{width:820,height:1180});
await A.click('#openParent');await A.click('#famSign');await W(300);await A.click('#famStart');await W(300);
await A.fill('#sName','Lily');
check('her own view box shows once shared',await A.isVisible('#kidBox'));
await A.click('#kidMake');await W(400);
const link=await A.inputValue('#kidLink');const key=link.split('kid=')[1];
check('her link made',/^[A-Za-z0-9]+$/.test(key||''),link.replace(/^.*\?/,'?'));
check('her daily limit shows 50',(await A.inputValue('#kCap'))==='50');
await A.click('#closeParent');

// ---- bike special: 2 hours in one go = $3 = 300 points at 100 points for $1
check('just the three activities',(await A.$$eval('#acts .act span',e=>e.map(x=>x.textContent))).join()==='Bike ride,Drawing,Reading');
check('bike button says up to $5',(await A.textContent('[data-act=b1] small'))==='Up to $5',await A.textContent('[data-act=b1] small'));
check('activity buttons come before the jar and the bars',await A.evaluate(()=>{const y=i=>document.getElementById(i).getBoundingClientRect().top;return y('acts')<y('jar')&&y('acts')<y('bal')}));
await A.click('[data-act=b1]');
check('one-tap times with the bike special',(await chips(A))==='30 min 50 points ($0.50) | 1 hour 100 points ($1) | 2 hours 300 points ($3) | 3 hours 500 points ($5)',await chips(A));
await A.click('#logOther');
check('1 hour hint: keep going to 2 hours',/2 hours in one go = 300 points \(\$3\)/.test(await A.textContent('#logHint')),await A.textContent('#logHint'));
for(let i=0;i<2;i++)await A.click('#plus');
check('1.5 hours pays the step below',/^= 100 points/.test(await A.textContent('#logPrev')),await A.textContent('#logPrev'));
for(let i=0;i<2;i++)await A.click('#plus');
check('2 hours = 300 points',/= 300 points \(\$3\)/.test(await A.textContent('#logPrev')),await A.textContent('#logPrev'));
await A.click('#logGo');await W(300);await dismiss(A);
check('balance after the 2-hour ride',await bal(A)==='300',await bal(A));
check('kitty bar shows the prize',(await A.isVisible('#aim'))&&(await A.textContent('#aimName'))==='Giant kitty plushie',await A.textContent('#aimN'));
await W(1800);

// ---- her page
const Kd=await dev(null,U+'?kid='+key,{width:820,height:1180});await W(700);
check('her page: name, points, no Settings',(await Kd.textContent('#title'))==="Lily's Little Kitty Cafe"&&await bal(Kd)==='300'&&!(await Kd.isVisible('#openParent'))&&!(await Kd.isVisible('#acts')));
check('her page: kitty bar and her own buttons',(await Kd.isVisible('#aim'))&&(await Kd.isVisible('#kacts')),await Kd.textContent('#kSelfNote'));

// she logs a small thing (30 minutes of reading): counts at once
await log(Kd,'[data-kact=b7]',.5);
check('her 50 shows straight away on her page',await bal(Kd)==='350',await bal(Kd));
await W(1500);
check('grown-up phone took it in',await bal(A)==='350',await bal(A));
check('grown-up history says she added it',/she added it/.test(await A.textContent('#hist li:first-child')),await A.textContent('#hist li:first-child small'));
check('her claims were cleared',(docs.kidviews[key].claims||[]).length===0);
check('her page still 350 after the grown-up took it',await bal(Kd)==='350',await bal(Kd));

// she logs something bigger than what's left today: waits for Count it
await Kd.click('[data-kact=b1]');
check('her times say a grown-up checks it',(await Kd.$$eval('#times button',e=>e.every(x=>/a grown-up checks it/.test(x.textContent)))),await chips(Kd));
await Kd.click('#logOther');
check('her hint: a grown-up checks this one',/grown-up checks this one/.test(await Kd.textContent('#logHint')),await Kd.textContent('#logHint'));
await Kd.click('#logGo');await W(300);
check('her message: sent to your grown-ups',(await Kd.textContent('#msgT'))==='Sent to your grown-ups!');
await dismiss(Kd);await W(1500);
check('bigger one waits on the grown-up phone',await bal(A)==='350'&&await A.isVisible('#hist [data-ok]'),await A.textContent('#hist li:first-child'));
check('her page shows it waiting',/Waiting for a grown-up/.test(await Kd.textContent('#hist')));
await A.click('#hist [data-ok]');await W(1800);
check('Count it adds it',await bal(A)==='450'&&await bal(Kd)==='450',`${await bal(A)} / ${await bal(Kd)}`);

// ---- she picks her prize
check('the shop: Roblox card first, then five treats',(await Kd.$$eval('#shop h3',e=>e.map(x=>x.textContent))).join()==='$10 Roblox card,Stay up 30 min late,Ice cream trip,Anime keychain,Anime book or manga,Giant kitty plushie,Cash');
await Kd.click('[data-aim=k6]');await W(1500);
check('her page aims for the keychain',(await Kd.textContent('#aimName'))==='Anime keychain');
check('grown-up goal follows her pick',(await A.textContent('#aimName'))==='Anime keychain'&&/Her prize/.test(await A.textContent('[data-rid=k6]')));
check('pick cleared after',docs.kidviews[key].pick==null);

// ---- milestone party: 450 of 500 is past ¾ already (quiet); a 3-hour ride (+500) reaches it, a party on both
await A.click('[data-act=b1]');await A.click('#times [data-q="3"]');await W(400);
check('grown-up party at 100%',await A.isVisible('#yay')&&/DID IT/.test(await A.textContent('#yayT')),await A.textContent('#yayT'));
await A.screenshot({path:'/tmp/lkc-party-parent.png'});
await A.click('#yayGo');await W(1800);
check('her party at 100%',await Kd.isVisible('#yay')&&(await Kd.textContent('#yayT'))==='YOU DID IT!!!',await Kd.textContent('#yayB'));
await Kd.screenshot({path:'/tmp/lkc-party-kid.png'});
await Kd.click('#yayGo');

// ---- a note on her page
await A.click('#openParent');await A.click('[data-st="🎉"]');await A.fill('#nText','So proud of your big bike ride!');await A.click('#nGo');await W(1500);
check('her page shows the note',(await Kd.isVisible('#noteCard'))&&(await Kd.textContent('#noteTxt'))==='So proud of your big bike ride!'&&(await Kd.textContent('#noteStk'))==='🎉');
check('note marked new',await Kd.isVisible('#noteNew'));

// ---- pictures: drop one on the Rewards box in Settings, then on a shop card
const drop=(p,sel,color)=>p.evaluate(async([sel,color])=>{
  const c=document.createElement('canvas');c.width=400;c.height=300;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,400,300);x.fillStyle='#fff';x.beginPath();x.arc(200,150,90,0,7);x.fill();
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));const f=new File([blob],'kitty-backpack.png',{type:'image/png'});
  const dt=new DataTransfer();dt.items.add(f);const el=document.querySelector(sel);
  for(const t of ['dragover','drop'])el.dispatchEvent(new DragEvent(t,{dataTransfer:dt,bubbles:true,cancelable:true}));
},[sel,color]);
await drop(A,'#rwPanel h2','#b98bff');await W(500);
check('drop opens the new treat box with the picture',(await A.isVisible('#rwOv'))&&(await A.$('#rwPicBox img'))!==null);
check('name comes from the file',(await A.inputValue('#rwName'))==='Kitty backpack',await A.inputValue('#rwName'));
await A.screenshot({path:'/tmp/lkc-new-treat.png'});
await A.fill('#rwCost','1250');await A.click('#rwGo');await W(300);
check('new treat in Settings with its picture',(await A.$$('#edRw .pb img')).length===1);
await A.click('#closeParent');
await drop(A,'[data-rid=k1]','#ff4fa3');await W(500);
check('drop on a shop card changes its picture',(await A.$('[data-rid=k1] img.pic'))!==null);
check('shop shows the new treat picture',(await A.$$('#shop img.pic')).length===2);
const sz=await A.evaluate(()=>JSON.parse(localStorage.getItem('pointquest.v1')).rewards.filter(r=>r.img).map(r=>r.img.length));
check('pictures are small',sz.every(n=>n<30000),sz.join(', ')+' chars');
await W(1800);
check('her page shows the pictures',(await Kd.$$('#shop img.pic')).length===2);

// ---- wish list still works
await Kd.click('[data-wi="🦄"]');await Kd.fill('#wName','Unicorn plushie');await Kd.fill('#wWhy','It sparkles');await Kd.click('#wGo');await W(500);await dismiss(Kd);
await W(400);
check('grown-up sees her wish',(await A.$$eval('#wishes .rw h3',e=>e.map(x=>x.textContent))).includes('Unicorn plushie'));
await A.click('[data-wshop]');await A.fill('#wsCost','1500');await A.click('#wsGo');await W(2200);
check('her wish is in the shop',/In the shop for 1,500/.test(await Kd.textContent('#wishes .st'))&&(await Kd.$$eval('#shop h3',e=>e.map(x=>x.textContent))).includes('Unicorn plushie'));

// ---- her page can't change her points
const t=await Kd.evaluate(async k=>{try{await firebase.firestore().collection('kidviews').doc(k).update({bal:99999});return 'allowed'}catch(e){return e.code}},key);
check('her page cannot change bal',t==='permission-denied',t);
const t2=await Kd.evaluate(async k=>{try{await firebase.firestore().collection('kidviews').doc(k).update({claims:[{id:'zz',t:Date.now(),act:'b1',qty:999}]});return 'allowed'}catch(e){return e.code}},key);
await W(1800);
const big=await A.evaluate(()=>JSON.parse(localStorage.getItem('pointquest.v1')).log.find(e=>e.id==='czz'));
check('a made-up claim is clamped and waits for Count it',t2==='allowed'&&big&&big.qty===12&&big.status==='pending',big&&`${big.qty}h ${big.pts} ${big.status}`);

// ---- the weekly max ($10 = 1,000 points): 950 so far, so only 50 of the next 500 count as money
const lvl=p=>p.textContent('#lvlNext');
check('both pages show the week',(await A.textContent('#wkN'))==='$9.50 of $10'&&(await Kd.textContent('#wkN'))==='950 of 1,000 paw points',await A.textContent('#wkN')+' / '+await Kd.textContent('#wkN'));
await A.click('#hist [data-ok]');await W(1800);
check('Count it stops at the weekly max',await bal(A)==='1,000'&&await bal(Kd)==='1,000',`${await bal(A)} / ${await bal(Kd)}`);
check('the rest is XP on both pages',(await lvl(A))==='1,050 more XP to level 3'&&(await lvl(Kd))===(await lvl(A)),await lvl(Kd));
check('her page says the week is full',/Weekly max reached/.test(await Kd.textContent('#wkMsg')),await Kd.textContent('#wkMsg'));
await A.click('#openParent');await A.fill('#kCap','2500');await A.click('#closeParent');await W(1500);
await Kd.click('[data-kact=b7]');
check('her times: XP only now',/30 min 50 XP \|/.test(await chips(Kd))&&/still get all the XP/.test(await Kd.textContent('#logHint')),await chips(Kd));
await Kd.click('#times [data-q="0.5"]');await W(300);
check('her message is about XP',(await Kd.textContent('#msgT'))==='+50 XP!',await Kd.textContent('#msgT'));
await dismiss(Kd);await W(1500);
check('her own logging past the max gives XP, no money',await bal(A)==='1,000'&&await bal(Kd)==='1,000'&&(await lvl(A))==='1,000 more XP to level 3'&&(await lvl(Kd))===(await lvl(A)),await lvl(Kd));
check('history shows it as XP',/\+50 XP/.test(await Kd.textContent('#hist li:first-child .pts')));
// something she tapped just before it was taken off the list still counts, from the last summary
docs.kidviews[key].acts.push({id:'old',icon:'🎒',name:'Empty school bag',pts:25,unit:'time'});docs.kidviews[key].claims=[{id:'oldc',t:Date.now(),act:'old',qty:1}];bcast('kidviews',key);await W(1500);
check('a claim for a removed activity is not lost',/Empty school bag/.test(await A.textContent('#hist')));
// the same for a starter treat she picked just before the shop got smaller
docs.kidviews[key].rewards.push({id:'k5',icon:'🎀',name:'Cat ear headband',cost:800});docs.kidviews[key].pick={id:'k5',t:Date.now()};bcast('kidviews',key);await W(1800);
check('a starter treat she picked just before comes back',(await A.textContent('#aimName'))==='Cat ear headband'&&(await Kd.textContent('#aimName'))==='Cat ear headband');

// ---- screenshots: phone, iPad, computer, light and dark
for(const [p,who] of [[A,'parent'],[Kd,'kid']]){
  for(const [w,h,n] of [[390,844,'phone'],[820,1180,'ipad'],[1440,900,'desk']]){
    await p.setViewportSize({width:w,height:h});
    for(const scheme of ['light','dark']){await p.emulateMedia({colorScheme:scheme});await W(150);await p.screenshot({path:`/tmp/lkc-${n}-${who}-${scheme}.png`,fullPage:true})}
  }
  await p.emulateMedia({colorScheme:'light'});await p.setViewportSize({width:820,height:1180});
}
// the log box on both pages
for(const [p,sel,who] of [[A,'[data-act=b1]','parent'],[Kd,'[data-kact=b1]','kid']]){await p.setViewportSize({width:390,height:844});await p.click(sel);
  for(const scheme of ['light','dark']){await p.emulateMedia({colorScheme:scheme});await W(150);await p.screenshot({path:`/tmp/lkc-log-${who}-${scheme}.png`})}
  await p.click('#logOv [data-close]');await p.emulateMedia({colorScheme:'light'});await p.setViewportSize({width:820,height:1180})}
// Settings is a fixed panel, so make the window as tall as the panel to see all of it
await A.click('#openParent');
for(const [w,n] of [[390,'phone'],[1440,'desk']])for(const scheme of ['light','dark']){
  await A.emulateMedia({colorScheme:scheme});await A.setViewportSize({width:w,height:900});
  const h=await A.evaluate(()=>document.getElementById('parent').scrollHeight);
  await A.setViewportSize({width:w,height:h});await W(150);await A.screenshot({path:`/tmp/lkc-${n}-settings-${scheme}.png`});
}
await A.emulateMedia({colorScheme:'light'});await A.setViewportSize({width:820,height:1180});

// ---- turn off her link
await A.click('#kidOff');await A.click('#msgBtns button:nth-child(2)');await W(500);
check('her page after the link is off',/turned off/.test(await Kd.textContent('#kidHello'))&&!(await Kd.isVisible('#aim')));
await b.close();
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exitCode=fails?1:0;
})();
