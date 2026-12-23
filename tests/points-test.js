// The points on their own (no sharing): the three activities, the weekly max, and moving an older save over.
// The clock starts on a Wednesday so "Yesterday" and "this week" mean the same on any day it runs. The page comes
// from a small local server because storage on file:// pages can lose a write over a reload.
const {chromium}=require('playwright');
const html=require('fs').readFileSync(require('path').resolve(__dirname,'..','index.html'));
const srv=require('http').createServer((q,a)=>{const ok=q.url==='/';a.writeHead(ok?200:404,{'Content-Type':'text/html; charset=utf-8'});a.end(ok?html:'')});
let fails=0;
const check=(label,ok,extra)=>{console.log((ok?'ok    ':'FAIL  ')+label+(extra!==undefined?'  | '+extra:''));if(!ok)fails++};
const WED=new Date(2026,0,7,12),day=n=>new Date(2026,0,7+n,12).getTime();
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${srv.address().port}`;
const b=await chromium.launch();
async function open(save){
  const ctx=await b.newContext({viewport:{width:820,height:1180},...(save?{storageState:{cookies:[],origins:[{origin:U,localStorage:[{name:'pointquest.v1',value:JSON.stringify(save)}]}]}}:{})});
  const p=await ctx.newPage();await ctx.clock.install({time:WED});
  p.on('pageerror',e=>{console.log('ERR',e.message);fails++});
  await p.goto(U+'/');return p}
const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('pointquest.v1')));
const bal=p=>p.textContent('#bal');
const dismiss=async p=>{for(const s of ['#yayGo','#msgBtns button'])if(await p.isVisible(s))await p.click(s)};
// tap an activity (and maybe a day), then a time; returns what the time said it was worth
const log=async(p,id,h,d)=>{await p.click(`[data-act=${id}]`);if(d)await p.click(`#when [data-d="${d}"]`);const b=`#times [data-q="${h}"]`,t=await p.textContent(b+' small');await p.click(b);await dismiss(p);return t};
const names=async p=>(await p.$$eval('#acts .act span',e=>e.map(x=>x.textContent))).join();

await Promise.all([
// ---- a week of logging
(async()=>{const p=await open();
  check('new cafe: three activities',await names(p)==='Bike ride,Drawing,Reading');
  check('Roblox card is first and costs a full week',/^\$10 Roblox card1,000 points/.test((await p.textContent('#shop .rw h3'))+(await p.textContent('#shop .rw .cost'))));
  check('new cafe: saving for the Roblox card',(await p.textContent('#aimName'))==='$10 Roblox card'&&(await p.textContent('#aimN'))==='0 / 1,000',await p.textContent('#aimN'));
  await log(p,'b7',.5);check('30 minutes of reading = 50',await bal(p)==='50',await bal(p));
  await log(p,'b6',1);check('an hour of drawing = 100',await bal(p)==='150',await bal(p));
  await log(p,'b1',3);check('3-hour ride = 500',await bal(p)==='650',await bal(p));
  check('second 3-hour ride: 350 points fit, all 500 are XP',await log(p,'b1',3)==='350 points + 500 XP'&&await bal(p)==='1,000',await bal(p));
  check('then XP only',await log(p,'b1',3)==='500 XP'&&await bal(p)==='1,000',await p.textContent('#hist li:first-child .pts'));
  check('XP kept counting (1,650)',(await p.textContent('#lvlNext'))==='850 more XP to level 3',await p.textContent('#lvlNext'));
  check('the bar says it is full',(await p.textContent('#wkN'))==='$10 of $10'&&/max reached/.test(await p.textContent('#wkMsg')));
  await p.click('#tUndo');check('Undo takes the XP back',(await p.textContent('#lvlNext'))==='100 more XP to level 2',await p.textContent('#lvlNext'));
  // a bonus by hand is on top
  await p.click('#openParent');await p.fill('#bPts','200');await p.click('#bGo');await p.click('#closeParent');
  check('a bonus is on top of the max',await bal(p)==='1,200'&&(await p.textContent('#wkN'))==='$10 of $10');
  // spending does not make room
  await p.click('[data-buy=r2]');await p.click('#msgBtns button:nth-child(2)');
  check('spending does not free up the week',await log(p,'b6',1)==='100 XP'&&await bal(p)==='1,000',await bal(p));
  // the max can be changed; taking an entry off makes room again
  await p.click('#openParent');await p.fill('#sMax','');check('an empty box changes nothing',(await S(p)).weekCap===10);
  await p.fill('#sMax','11');check('Settings explains it',/\$11 \(1,100 points\)/.test(await p.textContent('#maxNote')),await p.textContent('#maxNote'));await p.click('#closeParent');
  check('raising it makes room',await log(p,'b6',1)==='100 points ($1)'&&await bal(p)==='1,100');
  await p.click('#hist li:has-text("Drawing") [data-rm]');check('removing an entry makes room',(await p.textContent('#wkN'))==='$10 of $11',await p.textContent('#wkN'));
  // Monday
  await p.clock.setSystemTime(new Date(2026,0,12,9));await p.reload();
  check('Monday starts at $0',(await p.textContent('#wkN'))==='$0 of $11',await p.textContent('#wkN'));
  check('Yesterday (Sunday) still belongs to last week',await log(p,'b1',3,1)==='100 points + 500 XP'&&(await p.textContent('#wkN'))==='$0 of $11');
  check('today is a new week',await log(p,'b1',3)==='500 points ($5)'&&(await p.textContent('#wkN'))==='$5 of $11');
})(),
// ---- bigger numbers while the other phone is still on the old page (20 points for $1): whatever it sends, in the old
// numbers or already in the new ones, ends up worth the same in dollars, once, whichever phone looks at it
(async()=>{const p=await open();const r=await p.evaluate(()=>{
    const t=Date.now()-36e5,C=o=>JSON.parse(JSON.stringify(o)),earn=(id,pts,o)=>({id,t,type:'earn',name:'Reading',icon:'📖',qty:1,unit:'hour',pts,status:'ok',...o});
    const old={v:1,kid:'Lily',rate:20,selfCap:10,weekCap:10,goal:'r4',cfgAt:1000,updated:1000,actsV:2,tiersV:1,simpleV:1,kitty:2,shopV:1,gone:[],
      acts:[{id:'b1',icon:'🚲',name:'Bike ride',pts:20,unit:'hour',tiers:[{h:1,pts:20},{h:2,pts:60},{h:3,pts:100}]},{id:'b7',icon:'📖',name:'Reading',pts:20,unit:'hour'}],
      rewards:[{id:'r1',icon:'🍦',name:'Ice cream trip',cost:60},{id:'r4',icon:'🐱',name:'Giant kitty plushie',cost:600}],
      log:[earn('a',20),earn('b',5,{xp:20}),{id:'c',t,type:'bonus',name:'Bonus points',icon:'🌟',pts:10,status:'ok'},earn('p',20,{status:'pending'})]};
    const sum=d=>d.log.reduce((n,e)=>e.status==='ok'?n+(e.type==='earn'||e.type==='bonus'?e.pts:-e.pts):n,0),usdOf=d=>sum(d)/d.rate,out={};
    const mine=kittify(C(old)),again=kittify(C(mine));
    out.once=[sum(mine),mine.rate,mine.log.find(e=>e.id==='b').xp,JSON.stringify(again)===JSON.stringify(mine)].join();
    const two=kittify(C(old));two.bigAt=mine.bigAt;out.same=JSON.stringify(two)===JSON.stringify(mine);
    // saving for: the starter plushie gives way to the Roblox card once; another prize, none, or a changed r4 stays
    const g=o=>kittify({...C(old),...o}).goal,back=C(mine);back.goal='r4';
    out.goal=[mine.goal,kittify(back).goal,g({goal:'r1'}),g({goal:''})||'none',g({rewards:[{id:'r4',icon:'🚲',name:'New bike',cost:600}]})].join();
    // it logged and counted something before it got the new prices
    const a=C(old);a.log.push(earn('n1',60,{name:'Bike ride',qty:2}),{id:'n2',t:Date.now(),type:'spend',name:'Ice cream trip',icon:'🍦',pts:60,status:'ok'},{id:'n3',t:Date.now(),type:'cash',name:'$1 cash',icon:'💵',pts:20,status:'ok'});
    Object.assign(a.log.find(e=>e.id==='p'),{status:'ok',m:Date.now()});const A=kittify(merge(mine,a));out.before=[usdOf(A),usdOf(a)].join();
    // it logged with the new prices, as its old page doesn't mark them
    const b=C(mine);b.log.push(earn('n4',100),{id:'n5',t:Date.now(),type:'spend',name:'Ice cream trip',icon:'🍦',pts:300,status:'ok'});const B=kittify(merge(mine,b));out.after=[sum(B),sum(b)].join();
    // it changed a setting before it got them, so its old prices win
    const c=C(old);c.cfgAt=Date.now()+5;c.rewards[0].cost=80;c.log.push(earn('n6',20));const D=kittify(merge(mine,c));out.cfg=[D.rate,D.rewards.find(x=>x.id==='r1').cost,D.selfCap,usdOf(D),usdOf(c)].join();
    return out});
  check('bigger numbers: once, the same on two phones',r.once==='175,100,100,true'&&r.same,r.once);
  check('saving for: the plushie becomes the Roblox card, once',r.goal==='rb10,r4,r1,none,r4',r.goal);
  check('the old page logged at the old prices',r.before==='1.75,1.75',r.before);
  check('the old page logged at the new prices',r.after==='-25,-25',r.after);
  check('the old page changed a setting',r.cfg==='100,400,50,2.75,2.75',r.cfg);
})(),
// ---- an older save: five activities and the $10 bike special, with her own rewards, points and rate
(async()=>{const old={v:1,kid:'Lily',rate:10,goal:'k8',updated:day(-1),cfgAt:day(-1),selfCap:15,actsV:2,tiersV:1,kitty:2,gone:[],
    acts:[{id:'b1',icon:'🚲',name:'Bike ride',pts:20,unit:'hour',tiers:[{h:1,pts:10},{h:2,pts:50},{h:3,pts:100}]},{id:'b2',icon:'🎒',name:'Empty school bag',pts:5,unit:'time'},{id:'b3',icon:'🎨',name:'Did art',pts:10,unit:'time'}],
    // her own treat, untouched starters (r5 and k11 go, k1 is one of the five), and starters somebody changed or she is saving for
    rewards:[{id:'mine',icon:'🎁',name:'Art set',cost:300},{id:'r5',icon:'🌸',name:'Kitty sticker pack',cost:50},{id:'k11',icon:'☕',name:'Cat café visit',cost:600},{id:'k1',icon:'📖',name:'Anime book or manga',cost:220},
      {id:'k9',icon:'🧋',name:'Bubble tea trip',cost:90},{id:'k5',icon:'🎀',name:'Pink cat ears',cost:160},{id:'k3',icon:'🧸',name:'Little kitty plushie',cost:300,img:'data:image/png;base64,iVBORw0KGgo='},{id:'k8',icon:'🎨',name:'Anime drawing kit',cost:400}],
    log:[{id:'z',t:day(0),type:'earn',name:'Bike ride',icon:'🚲',qty:1,unit:'hour',pts:40,status:'ok'},{id:'y',t:day(-20),type:'earn',name:'Did art',icon:'🎨',qty:1,unit:'time',pts:500,status:'ok'}]};
  const p=await open(old);
  check('older save: three activities at its own rate',await names(p)==='Bike ride,Drawing,Reading'&&(await p.textContent('[data-act=b1] small'))==='Up to $5',await p.textContent('[data-act=b1] small'));
  check('older save: 5 times the points, rewards kept',await bal(p)==='2,700'&&/Art set/.test(await p.textContent('#shop'))&&/Did art/.test(await p.textContent('#hist')),await bal(p));
  check('older save: this week counts toward $10',(await p.textContent('#wkN'))==='$4 of $10',await p.textContent('#wkN'));
  const shop=await p.$$eval('#shop [data-rid]',e=>e.map(x=>x.dataset.rid).sort().join());
  check('smaller shop: only untouched starters go',shop==='k1,k3,k5,k8,k9,mine,rb10',shop);
  check('older save: Roblox card first, at its own rate',(await p.textContent('#shop .rw h3'))==='$10 Roblox card'&&(await p.textContent('#shop .rw .cost'))==='500 points'&&(await S(p)).goal==='k8',await p.textContent('#shop .rw .cost'));
  await log(p,'b7',1);const s=await S(p);
  check('older save: cfgAt moves by 1 for each change',s.cfgAt===day(-1)+5&&s.shopV===1&&s.cardV===1&&s.goalV===1&&s.simpleV===1&&s.bigV===1&&s.selfCap===75,s.cfgAt-day(-1));
  check('older save: prices and the rate grow together',s.rate===50&&s.rewards.find(r=>r.id==='mine').cost===1500&&s.rewards.find(r=>r.id==='k9').cost===450&&s.acts.find(a=>a.id==='b1').tiers.map(t=>t.pts).join()==='50,150,250',s.rate);
  await p.reload();check('older save: grows only once',await bal(p)==='2,750'&&(await S(p)).rate===50,await bal(p));
  // the other length, for anything between
  await p.click('[data-act=b7]');await p.click('#logOther');await p.click('#minus');
  check('Other length: 45 minutes',(await p.textContent('#qty'))==='45 min'&&!(await p.isVisible('#times')),await p.textContent('#logPrev'));
  await p.click('#logGo');await dismiss(p);
  // a double tap on an activity doesn't log a time by accident
  const n=(await S(p)).log.length,bx=await p.locator('#acts [data-act=b7]').boundingBox();await p.mouse.dblclick(bx.x+bx.width/2,bx.y+bx.height/2);await p.waitForTimeout(100);
  check('a double tap logs nothing',(await S(p)).log.length===n);
  await p.keyboard.press('Escape');
  const at=await(async()=>{await p.click('[data-act=b7]');const c=await p.locator('#times button').first().boundingBox();await p.click('#logOv [data-close]');return c})();
  await p.click('[data-act=b7]');await p.mouse.click(at.x+at.width/2,at.y+at.height/2);
  check('a tap right as the box opens logs nothing',(await S(p)).log.length===n&&await p.isVisible('#logOv'));
  await p.click('#logOv [data-close]');
  // the card can be taken out and stays out
  await p.click('#openParent');await p.click('#edRw [data-id=rb10] [data-del]');await p.click('#closeParent');await p.reload();
  check('deleting the card sticks',!/Roblox/.test(await p.textContent('#shop')));
  // later changes stay
  await p.click('#openParent');await p.click('#addAct');await p.click('#closeParent');await p.reload();
  check('an activity added later stays',await names(p)==='Bike ride,Drawing,Reading,New activity',await names(p));
})()]);
await b.close();srv.close();
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exitCode=fails?1:0;
})();
