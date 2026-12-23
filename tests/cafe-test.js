// Kitty points and upgrades: what they count, that they never touch the paw points, getting and wearing looks on
// both pages, made-up claims, and looks from two phones coming together.
const {start,check,U,W,dismiss,log,bal}=require('./standin.js');
(async()=>{
const {docs,dev,open,done}=await start();
const now=Date.now(),DAY=864e5;
const e=(id,x)=>({id,t:now,type:'earn',name:'Reading',icon:'📖',qty:1,unit:'hour',pts:100,status:'ok',big:true,...x});
const ACTS=[{id:'b1',icon:'🚲',name:'Bike ride',pts:100,unit:'hour',tiers:[{h:1,pts:100},{h:2,pts:300},{h:3,pts:500}]},{id:'b6',icon:'🎨',name:'Drawing',pts:100,unit:'hour'},{id:'b7',icon:'📖',name:'Reading',pts:100,unit:'hour'}];
// a cafe from before upgrades: no closet in it
const cafe=(log,x)=>({v:1,kid:'Lily',rate:100,goal:'rb10',updated:now,cfgAt:now,selfCap:50,weekCap:10,bigV:1,bigAt:now-90*DAY,actsV:2,tiersV:1,simpleV:1,kitty:2,shopV:1,cardV:1,
  acts:ACTS,rewards:[{id:'rb10',icon:'🎮',name:'$10 Roblox card',cost:1000,first:1},{id:'r2',icon:'🌙',name:'Stay up 30 min late',cost:200}],log,gone:[],...x});
const kp=p=>p.textContent('#upKp'),saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('pointquest.v1')));
const on=p=>p.$$eval('#ups [aria-pressed=true]',b=>b.map(x=>x.dataset.wear+x.dataset.on).join());
const up=async p=>{if(!await p.isVisible('#upOv'))await p.click('#cafeGo')},shut=async p=>{if(await p.isVisible('#upOv'))await p.click('#upOv [data-close]')};
const get=async(p,id)=>{await up(p);await p.click(`[data-get=${id}]`);await p.click('#msgBtns button:nth-child(2)');await W(60)};
const wear=async(p,id,n)=>{await up(p);await p.click(`[data-wear=${id}][data-on="${n}"]`);await W(60)};

// ---- one phone: what counts as a kitty point
// 100 + an hour that was cut to 40 by the weekly max (100 XP) + bonus 60 - 10 = 250; pending and spending don't count
const L=[e('a'),e('b',{pts:40,xp:100}),e('c',{type:'bonus',name:'Bonus',pts:60}),e('d',{type:'bonus',name:'Oops',pts:-10}),e('w',{status:'pending',by:'her'}),e('s',{type:'spend',name:'Stay up 30 min late',pts:50})];
const P=await dev('solo@gmail.com',U,{width:390,height:844},cafe(L));
await up(P);
check('past points count: XP after the max and bonus, not pending or spent',/ 250 kitty points/.test(await kp(P)),await kp(P));
check('the label at the top says the same',(await P.textContent('#cafeKp'))===(await kp(P)));
check('four upgrades, none owned',(await P.$$eval('#ups h3',x=>x.map(y=>y.textContent))).join()==='Sparkly eyes,Loaf mode,Toast,Firework yukata'&&!(await P.$('#ups [data-wear]')));
check('too dear: greyed out, says how many more',await P.$eval('[data-get=yukata]',b=>b.disabled&&b.textContent)==='250 more to go');
const paw=await bal(P);
await P.click('[data-get=toast]');
check('asks first, and says paw points stay',/uses 200 of her 250 kitty points\. Her paw points stay the same/.test(await P.textContent('#msgB')),await P.textContent('#msgB'));
await P.click('#msgBtns button:nth-child(1)');check('Not yet changes nothing',/ 250 /.test(await kp(P)));
await get(P,'toast');
check('toast is hers for 200, and starts as the add-on',/ 50 kitty points/.test(await kp(P))&&await on(P)==='toast1',`${await kp(P)} ${await on(P)}`);
check('paw points did not move',await bal(P)===paw&&(await saved(P)).log.length===L.length,await bal(P));
check('the kitty in the cafe wears it',(await P.$eval('#kit',x=>x.innerHTML))===(await P.$eval('#stage',x=>x.innerHTML)));
await wear(P,'toast',2);check('full change when she wants it',await on(P)==='toast2');
await wear(P,'toast',2);check('tap again takes it off',await on(P)==='');
check('nothing else can be had with 50',await P.$$eval('#ups [data-get]',b=>b.length===3&&b.every(x=>x.disabled)));
await shut(P);await log(P,'[data-act=b7]',1);await log(P,'[data-act=b7]',.5);
await up(P);check('earning adds the same number of kitty points',/ 200 kitty points/.test(await kp(P)),await kp(P));
await get(P,'loaf');await wear(P,'loaf',2);await wear(P,'toast',2);
check('two full changes: the newest stays full, the other is its add-on',await on(P)==='loaf1,toast2',await on(P));
await wear(P,'loaf',2);check('tapping the other full one swaps them',await on(P)==='loaf2,toast1',await on(P));
await P.click('[data-back=toast]');await W(60);
check('returning one gives its points back',/ 200 kitty points/.test(await kp(P))&&await on(P)==='loaf2',`${await kp(P)} ${await on(P)}`);
await P.keyboard.press('Escape');check('Escape closes it',!(await P.isVisible('#upOv')));
await P.reload();await W(200);await up(P);check('still there after a reload',/ 200 kitty points/.test(await kp(P))&&await on(P)==='loaf2');
await shut(P);
await P.click('#openParent');await P.click('#resetAll');await P.click('#msgBtns button:nth-child(2)');await P.click('#closeParent');await up(P);
check('Start over clears the looks too',/ 0 kitty points/.test(await kp(P))&&!(await P.$('#ups [data-wear]')),await kp(P));

// ---- shared: her page
const A=await dev('dad@gmail.com',U,{width:820,height:1180},cafe([e('a',{pts:500}),e('b',{pts:250})]));
await A.click('#openParent');await A.click('#famSign');await W(300);await A.click('#famStart');await W(300);await A.click('#kidMake');await W(400);
const key=(await A.inputValue('#kidLink')).split('kid=')[1],id=Object.keys(docs.cafes)[0],V=()=>docs.kidviews[key],C=()=>docs.cafes[id].state;
await A.click('#closeParent');await W(1200);
const Kd=await dev(null,U+'?kid='+key,{width:390,height:844});await W(600);
await up(Kd);check('her page: her kitty points, in her words',/ 750 kitty points/.test(await kp(Kd))&&/Every point you earn/.test(await Kd.innerText('#upOv'))&&!/Every point she/.test(await Kd.innerText('#upOv')),await kp(Kd));
await Kd.click('[data-get=eyes]');check('her page asks in her words',/your 750 kitty points\. Your paw points/.test(await Kd.textContent('#msgB')));
await Kd.click('#msgBtns button:nth-child(2)');await W(100);
check('it is on her kitty straight away',/ 550 /.test(await kp(Kd))&&await on(Kd)==='eyes1');
await W(1800);
check('the grown-ups\' phone took it in',(C().closet.eyes||{}).got>0&&V().claims.length===0,JSON.stringify(C().closet));
await up(A);check('and shows it',/ 550 /.test(await kp(A))&&await on(A)==='eyes1');await shut(A);
check('her page is the same after',/ 550 /.test(await kp(Kd))&&await on(Kd)==='eyes1'&&!(await Kd.$('[data-back]')));
check('her paw points are the same',await bal(Kd)==='750'&&await bal(A)==='750');

// ---- her page while no grown-up has the app open
await A.close();
await get(Kd,'toast');for(const n of [2,2,1,2])await wear(Kd,'toast',n);
check('trying things on keeps one claim per look',V().claims.filter(c=>c.look).length===1&&await on(Kd)==='eyes1,toast2',await on(Kd));
await shut(Kd);await log(Kd,'[data-kact=b7]',.5);await up(Kd);
check('points on their way count too',/ 400 kitty points/.test(await kp(Kd)),await kp(Kd));
await get(Kd,'loaf');
check('and can be spent',/ 200 kitty points/.test(await kp(Kd)),await kp(Kd));
// made-up claims: a look she can't afford, one that isn't there, sizes that aren't there
await Kd.evaluate(([k,t])=>firebase.firestore().collection('kidviews').doc(k).update({claims:[...JSON.parse(t),{id:'z1',t:1e15,look:'yukata',on:1,get:1},{id:'z2',t:1,look:'__proto__',on:1,get:1},{id:'z3',t:2,look:'eyes',on:99}]}),[key,JSON.stringify(V().claims)]);
const A2=await open(A.context(),'dad@gmail.com',U);await W(200);await A2.click('#openParent');await A2.click('#famSign');await W(2200);await A2.click('#closeParent');
const c=C().closet;
check('all of it taken in',V().claims.length===0&&c.toast.got>0&&c.toast.on===2&&c.loaf.got>0,JSON.stringify(c));
check('a made-up one gives nothing',!(c.yukata||{}).got&&c.eyes.on===1&&Object.keys(c).sort().join()==='eyes,loaf,toast');
await up(A2);check('same points on both pages',await kp(A2)===await kp(Kd),`${await kp(A2)} / ${await kp(Kd)}`);
check('her 50 for reading went in as well',await bal(A2)==='800'&&await bal(Kd)==='800',await bal(A2));

// ---- two grown-up phones, one away
docs.cafes[id].members.push('mum@gmail.com');
const B=await dev('mum@gmail.com',U+'#cafe-'+id,{width:390,height:844});await B.click('#openParent');await B.click('#famSign');await W(900);await dismiss(B);await B.click('#closeParent');
await up(B);check('the other phone sees the same looks',await kp(B)===await kp(A2)&&await on(B)===await on(A2),await on(B));
const ctx=B.context();await B.close();
await wear(A2,'eyes',1);await W(1500);
// while away it changed a setting later than anything on the first phone, and put toast back to the hat
const B2=await open(ctx,'mum@gmail.com',U,s=>{s.weekCap=12;s.cfgAt=Date.now()+5e3;s.closet.toast={...s.closet.toast,on:1,m:Date.now()+5e3};return s});
await W(200);await B2.click('#openParent');await B2.click('#famSign');await W(2200);await B2.click('#closeParent');await up(B2);
check('each look keeps its own newest change',C().closet.eyes.on===0&&C().closet.toast.on===1&&C().weekCap===12,JSON.stringify(C().closet));
check('and both phones agree',await on(A2)===await on(B2),`${await on(A2)} / ${await on(B2)}`);
// a phone still on the page from before upgrades writes the cafe without a closet
const old=JSON.parse(JSON.stringify(C()));delete old.closet;old.cfgAt=Date.now()+9e3;
await B2.evaluate(([i,t])=>firebase.firestore().collection('cafes').doc(i).update({state:JSON.parse(t)}),[id,JSON.stringify(old)]);await W(2000);
check('an old page can\'t lose the looks',Object.keys(C().closet||{}).length===3&&C().closet.eyes.got>0);
// her page with a summary from an old page: a plain kitty, no upgrades, no errors
await shut(Kd);await A2.close();await B2.close();delete docs.kidviews[key].closet;await Kd.reload();await W(700);
check('her page with an old summary just leaves upgrades out',!(await Kd.isVisible('#cafeGo'))&&!(await Kd.isVisible('#cafeKp'))&&await bal(Kd)==='800'&&(await Kd.$eval('#kit',x=>x.innerHTML)).length>500);
await done();
})();
