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
const log=async(p,id,plus,d)=>{await p.click(`[data-act=${id}]`);for(let i=0;i<Math.abs(plus);i++)await p.click(plus<0?'#minus':'#plus');if(d)await p.click(`#when [data-d="${d}"]`);const t=await p.textContent('#logPrev');await p.click('#logGo');await dismiss(p);return t};
const names=async p=>(await p.$$eval('#acts .act span',e=>e.map(x=>x.textContent))).join();

await Promise.all([
// ---- a week of logging
(async()=>{const p=await open();
  check('new cafe: three activities',await names(p)==='Bike ride,Drawing,Reading');
  await log(p,'b7',-2);check('30 minutes of reading = 10',await bal(p)==='10',await bal(p));
  await log(p,'b6',0);check('an hour of drawing = 20',await bal(p)==='30',await bal(p));
  await log(p,'b1',8);check('3-hour ride = 100',await bal(p)==='130',await bal(p));
  check('second 3-hour ride: 70 points fit, all 100 are XP',await log(p,'b1',8)==='= 70 points + 100 XP'&&await bal(p)==='200',await bal(p));
  check('then XP only',await log(p,'b1',8)==='= 100 XP'&&await bal(p)==='200',await p.textContent('#hist li:first-child .pts'));
  check('XP kept counting (330)',(await p.textContent('#lvlNext'))==='170 more XP to level 3',await p.textContent('#lvlNext'));
  check('the bar says it is full',(await p.textContent('#wkN'))==='$10 of $10'&&/max reached/.test(await p.textContent('#wkMsg')));
  await p.click('#tUndo');check('Undo takes the XP back',(await p.textContent('#lvlNext'))==='20 more XP to level 2',await p.textContent('#lvlNext'));
  // a bonus by hand is on top
  await p.click('#openParent');await p.fill('#bPts','40');await p.click('#bGo');await p.click('#closeParent');
  check('a bonus is on top of the max',await bal(p)==='240'&&(await p.textContent('#wkN'))==='$10 of $10');
  // spending does not make room
  await p.click('[data-buy=r2]');await p.click('#msgBtns button:nth-child(2)');
  check('spending does not free up the week',await log(p,'b6',0)==='= 20 XP'&&await bal(p)==='200',await bal(p));
  // the max can be changed; taking an entry off makes room again
  await p.click('#openParent');await p.fill('#sMax','');check('an empty box changes nothing',(await S(p)).weekCap===10);
  await p.fill('#sMax','11');check('Settings explains it',/\$11 \(220 points\)/.test(await p.textContent('#maxNote')),await p.textContent('#maxNote'));await p.click('#closeParent');
  check('raising it makes room',await log(p,'b6',0)==='= 20 points ($1.00)'&&await bal(p)==='220');
  await p.click('#hist li:has-text("Drawing") [data-rm]');check('removing an entry makes room',(await p.textContent('#wkN'))==='$10 of $11',await p.textContent('#wkN'));
  // Monday
  await p.clock.setSystemTime(new Date(2026,0,12,9));await p.reload();
  check('Monday starts at $0',(await p.textContent('#wkN'))==='$0 of $11',await p.textContent('#wkN'));
  check('Yesterday (Sunday) still belongs to last week',await log(p,'b1',8,1)==='= 20 points + 100 XP'&&(await p.textContent('#wkN'))==='$0 of $11');
  check('today is a new week',await log(p,'b1',8)==='= 100 points ($5.00)'&&(await p.textContent('#wkN'))==='$5 of $11');
})(),
// ---- an older save: five activities and the $10 bike special, with her own rewards, points and rate
(async()=>{const old={v:1,kid:'Lily',rate:10,goal:'r4',updated:day(-1),cfgAt:day(-1),selfCap:15,actsV:2,tiersV:1,kitty:2,gone:[],
    acts:[{id:'b1',icon:'🚲',name:'Bike ride',pts:20,unit:'hour',tiers:[{h:1,pts:10},{h:2,pts:50},{h:3,pts:100}]},{id:'b2',icon:'🎒',name:'Empty school bag',pts:5,unit:'time'},{id:'b3',icon:'🎨',name:'Did art',pts:10,unit:'time'}],
    rewards:[{id:'mine',icon:'🎁',name:'Art set',cost:300}],
    log:[{id:'z',t:day(0),type:'earn',name:'Bike ride',icon:'🚲',qty:1,unit:'hour',pts:40,status:'ok'},{id:'y',t:day(-20),type:'earn',name:'Did art',icon:'🎨',qty:1,unit:'time',pts:500,status:'ok'}]};
  const p=await open(old);
  check('older save: three activities at its own rate',await names(p)==='Bike ride,Drawing,Reading'&&/1h \$1 · 2h \$3 · 3h \$5/.test(await p.textContent('[data-act=b1] small')),await p.textContent('[data-act=b1] small'));
  check('older save: no points lost, rewards kept',await bal(p)==='540'&&/Art set/.test(await p.textContent('#shop'))&&/Did art/.test(await p.textContent('#hist')),await bal(p));
  check('older save: this week counts toward $10',(await p.textContent('#wkN'))==='$4 of $10',await p.textContent('#wkN'));
  await log(p,'b7',0);const s=await S(p);
  check('older save: cfgAt moves by 1 only',s.cfgAt===day(-1)+1&&s.simpleV===1&&s.selfCap===15);
  // later changes stay
  await p.click('#openParent');await p.click('#addAct');await p.click('#closeParent');await p.reload();
  check('an activity added later stays',await names(p)==='Bike ride,Drawing,Reading,New activity',await names(p));
})()]);
await b.close();srv.close();
console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exitCode=fails?1:0;
})();
