// A long history: past 400 entries the old ones shrink, and nothing she earned, spent or was paid may
// move because of it, on one phone or on two that sync. The five parts run side by side.
const {start,check,bytes,U,W,dismiss,bal:balText}=require('./standin.js');
const plain=s=>s.replace(/,/g,''),bal=async p=>plain(await balText(p));
const DAY=864e5,T0=Date.now()-9*DAY;
// n entries, newest first, an hour apart and all from before this week; over[i] changes entry i
const mk=(n,over={},tag='e')=>Array.from({length:n},(_,i)=>({id:tag+String(i).padStart(6,'0'),t:T0-i*36e5,type:'earn',name:'Did art',icon:'🎨',qty:1,unit:'time',pts:10,status:'ok',big:true,...over[i]}));
const cafe=(log,rewards)=>({v:1,kid:'Lily',rate:20,goal:'',selfCap:10,weekCap:10,actsV:2,tiersV:1,simpleV:1,kitty:2,shopV:1,cardV:1,bigV:1,bigAt:T0,updated:T0,gone:[],log,
  acts:[{id:'b2',icon:'🎒',name:'Empty school bag',pts:5,unit:'time'},{id:'b5',icon:'🚶',name:'Walking',pts:20,unit:'hour'}],
  rewards:rewards||[{id:'r1',icon:'🍦',name:'Ice cream trip',cost:60}]});
// the oldest entries, the first to shrink, are of every kind: 393 and 392 went over the weekly max (more XP than
// points), and 390 still waits for Count it
const MIX={399:{type:'spend',name:'Ice cream trip',icon:'🍦',pts:60},398:{type:'cash',name:'$2 cash',icon:'💵',pts:40},397:{type:'bonus',name:'Report card',icon:'🌟',pts:50},
  396:{type:'bonus',name:'Points taken away',icon:'⚠️',pts:-15},395:{type:'spend',name:'Sticker pack',status:'pending',pts:25},394:{pts:200},
  393:{pts:30,xp:80},392:{pts:0,xp:60},390:{pts:30,status:'pending'}};
// what the page should show, worked out here from whole entries
const sums=log=>{const ok=log.filter(e=>e.status==='ok'),n=(...t)=>ok.filter(e=>t.includes(e.type)).reduce((s,e)=>s+e.pts,0);
  const held=log.filter(e=>e.status==='pending'&&e.type==='spend').reduce((s,e)=>s+e.pts,0);
  const xp=ok.filter(e=>e.type==='earn').reduce((s,e)=>s+(e.xp==null?e.pts:e.xp),0);
  return[n('earn','bonus')-n('spend','cash')-held,xp,n('spend'),n('cash')].join(' ')};
// what the page does show: balance, all time (XP), spent on treats, paid out (as points)
const shown=p=>p.evaluate(()=>{const n=x=>x.textContent.replace(/,/g,''),b=[...document.querySelectorAll('#week b')].map(n);
  return[n(document.getElementById('bal')),parseInt(b[1]),parseInt(b[2]),Math.round(parseFloat(b[3].slice(1))*20)].join(' ')});
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('pointquest.v1')));
const once=log=>new Set(log.map(e=>e.id)).size===log.length;
const add=async(p,act)=>{await p.click(`[data-act=${act}]`);await p.click('#times [data-q="1"]');await dismiss(p)};
// wait until it's so (or 8 seconds have gone), so a slow computer doesn't fail a check
const until=async f=>{for(let i=0;i<80;i++){if(await f())return true;await W(100)}return false};
const signIn=async p=>{await p.click('#openParent');await p.click('#famSign');await W(250)};
const share=async(p,mum)=>{await signIn(p);await p.click('#famStart');await until(()=>p.isVisible('#famEmail'));await p.fill('#famEmail',mum);await p.click('#famAdd');await W(250);await p.click('#closeParent')};
const cafeOf=(docs,email)=>Object.keys(docs.cafes).find(id=>docs.cafes[id].members.includes(email));

(async()=>{
const {docs,bcast,dev,open,done}=await start();

const onePhone=async()=>{
  const P=await dev('one@gmail.com',U,null,cafe(mk(400)));
  check('one: 400 entries of 10 are 4000',await shown(P)==='4000 4000 0 0',await shown(P));
  await add(P,'b5');
  check('one: a 20 more makes 4020, not 4010',await shown(P)==='4020 4020 0 0',await shown(P));
  check('one: her level follows',await P.textContent('#lvlNum')==='4'&&/^980 more/.test(await P.textContent('#lvlNext')),await P.textContent('#lvlNext'));
  const s=await saved(P),last=s.log[400];
  check('one: the oldest shrank, the newest 400 did not',s.log.length===401&&!('name' in last)&&!('icon' in last)&&s.log[399].name==='Did art',JSON.stringify(last));
  await P.$eval('#tUndo',b=>b.click()); // not P.click: on a slow computer the message may be gone by now (points-test.js taps it)
  const u=await saved(P);
  check('one: Undo takes back the 20 only',await shown(P)==='4000 4000 0 0'&&u.log.length===400&&!u.log.some(e=>e.m),await shown(P));
  for(let i=0;i<3;i++)await add(P,'b2');
  await P.reload();
  check('one: the same after a reload',await shown(P)==='4015 4015 0 0',await shown(P));

  const log=mk(400,MIX),Q=await dev('mix@gmail.com',U,null,cafe(log));
  check('mix: starts as worked out by hand',await shown(Q)===sums(log),await shown(Q));
  for(let i=0;i<12;i++)await add(Q,'b2');
  const want=sums([...log,...Array(12).fill({type:'earn',pts:5,status:'ok'})]);
  check('mix: 12 more, and spent, paid out and points held back stay',await shown(Q)===want,await shown(Q)+' / '+want);
  await Q.click('#hist li:first-child [data-rm]');
  check('mix: removing one takes only its points',await bal(Q)===String(want.split(' ')[0]-5),await bal(Q));
};

const twoPhones=async()=>{
  const log=mk(400,MIX),base=cafe(log);
  const A=await dev('dad@gmail.com',U,{width:820,height:1180},base);await share(A,'mum@gmail.com');
  const id=cafeOf(docs,'dad@gmail.com'),cloud=()=>docs.cafes[id].state;
  let B=await dev('mum@gmail.com',U+'#cafe-'+id);await signIn(B);
  check('two: both start the same',await until(async()=>await shown(B)===sums(log))&&await shown(A)===sums(log),await shown(B));

  // mum's phone goes quiet still holding all 400 whole; dad logs 12, so 12 old ones shrink in the cloud
  const ctx=B.context();await B.close();
  for(let i=0;i<12;i++)await add(A,'b2');
  await until(()=>cloud().log.length===412);
  check('two: the cloud keeps all 412, 12 of them shrunk',cloud().log.length===412&&cloud().log.filter(e=>!e.name).length===12,cloud().log.length);
  // while she was away she had removed one that shrank (394, 200 points), counted another (390, 30 points)
  // and she logs a 20 before signing in
  B=await open(ctx,'mum@gmail.com',U,s=>{s.log=s.log.filter(e=>e.id!=='e000394');s.gone.push('e000394');
    Object.assign(s.log.find(e=>e.id==='e000390'),{status:'ok',m:Date.now()});return s});await add(B,'b5');await signIn(B);await B.click('#closeParent');
  const five={type:'earn',pts:5,status:'ok'},all=[...log.filter((e,i)=>i!==394).map((e,i)=>e.id==='e000390'?{...e,status:'ok'}:e),...Array(12).fill(five),{...five,pts:20}];
  const same=async()=>await shown(A)===sums(all)&&await shown(B)===sums(all);
  check('two: old entries count once, her changes to them too',await until(same),`${await shown(A)} / ${await shown(B)} / ${sums(all)}`);
  check('two: every id is in the cloud once',await until(()=>cloud().log.length===412)&&once(cloud().log),cloud().log.length);

  // both log at the same moment
  await Promise.all([add(A,'b2'),add(B,'b5')]);all.push(five,{...five,pts:20});
  check('two: both logging at once keeps both',await until(same),`${await shown(A)} / ${await shown(B)}`);

  // a phone still on the page from before this change writes the cloud cut to 400, whole ones only
  await until(()=>cloud().log.length===414);
  docs.cafes[id]={...docs.cafes[id],state:{...cloud(),log:cloud().log.slice(0,400)}};bcast('cafes',id);
  check('two: a phone on the old page cuts the cloud, the others put it back',await until(()=>cloud().log.length===414)&&await same()&&once(cloud().log),cloud().log.length);
  await W(1500);
  check('two: and then it stays put',cloud().log.length===414&&await same());

  // her page reads the same sums
  await A.click('#openParent');await A.click('#kidMake');await until(()=>Object.keys(docs.kidviews).length);
  const v=Object.values(docs.kidviews)[0],[b,life]=sums(all).split(' ');
  check('two: her page gets the same points and level',String(v.bal)===b&&String(v.life)===life,`${v.bal} ${v.life}`);
};

const startOver=async()=>{
  const A=await dev('redo@gmail.com',U,{width:820,height:1180},cafe(mk(5000)));await share(A,'redo2@gmail.com');
  const B=await dev('redo2@gmail.com',U+'#cafe-'+cafeOf(docs,'redo@gmail.com'));await signIn(B);await B.click('#closeParent');
  check('over: 5000 entries on both',await until(async()=>await bal(B)==='50000')&&await bal(A)==='50000',await bal(B));
  await A.click('#openParent');await A.click('#resetAll');await A.click('#msgBtns button:nth-child(2)');await A.click('#closeParent');
  check('over: Start over reaches the other phone',await until(async()=>await bal(B)==='0')&&await bal(A)==='0',`${await bal(A)} / ${await bal(B)}`);
  await add(B,'b7');const both=async()=>await bal(A)==='100'&&await bal(B)==='100',came=await until(both);await W(1500);
  check('over: and no old entry comes back',came&&await both(),`${await bal(A)} / ${await bal(B)}`);
};

const fullDoc=async()=>{
  // 18 pictures at the most they may take together (450,000), and entries up to about 8 KB from the cafe's limit
  const pic='data:image/jpeg;base64,'+'A'.repeat(24976),pics=Array.from({length:18},(_,i)=>({id:'p'+i,icon:'🎁',name:'Treat '+i,cost:100,img:pic}));
  const old=i=>{const{name,icon,qty,unit,...e}=i;return e},big=n=>cafe(mk(n).map((e,i)=>i<400?e:old(e)),pics);
  const n=400+Math.floor((992000-bytes(big(400)))/bytes(old(mk(1)[0])));
  const A=await dev('big@gmail.com',U,{width:820,height:1180},big(n));await share(A,'big2@gmail.com');
  const id=cafeOf(docs,'big@gmail.com');
  check('full: 450,000 of pictures and years of history fit in one document',!!id&&n>9000&&docs.cafes[id].state.log.length===n,`${n} entries, ${id&&bytes(docs.cafes[id])} bytes`);
  // 300 more, logged while offline, don't fit
  const ctx=A.context();await A.close();
  const P=await open(ctx,'big@gmail.com',U,(s,more)=>({...s,log:[...more,...s.log]}),mk(300,{},'n').map((e,i)=>({...e,t:T0+(300-i)*1000})));await signIn(P);
  check('full: too much says so and what to do',await until(async()=>/full/.test(await P.textContent('#cloud')))&&/Take a picture off/.test(await P.textContent('#tMsg')),await P.textContent('#cloud'));
  check('full: nothing is lost on the phone or in the cloud',await bal(P)===String((n+300)*10)&&docs.cafes[id].state.log.length===n,await bal(P));
  await P.click('#closeParent');await P.click('#openParent');await P.click('#edRw [data-id=p0] [data-pic]');await P.click('#msgBtns button:first-child');
  check('full: a picture off, and it all syncs',await until(()=>docs.cafes[id].state.log.length===n+300)&&await until(async()=>/Shared/.test(await P.textContent('#cloud'))),`${docs.cafes[id].state.log.length} entries, ${bytes(docs.cafes[id])} bytes`);
};

// a long history from when $1 was 20 points, the old ones already shrunk: all of it grows 5 times, once
const bigger=async()=>{
  const log=mk(450,MIX).map(({big,name,icon,qty,unit,...e},i)=>i<400?{...e,name,icon,qty,unit}:e),{bigV,bigAt,...old}=cafe(log);
  const A=await dev('grow@gmail.com',U,{width:820,height:1180},old);
  const want=sums(log).split(' ').map((x,i)=>i<3?x*5:+x).join(' '); // shown() counts what was paid out from its dollars, so that one stays
  check('bigger: all of a long history grows, and dollars stay',await shown(A)===want,await shown(A)+' / '+want);
  await add(A,'b2');await A.reload();
  const s=await saved(A);check('bigger: once, and every entry is kept',await bal(A)===String(+want.split(' ')[0]+25)&&s.rate===100&&s.log.length===451&&s.log.every(e=>e.big===true),await bal(A));
};

await Promise.all([onePhone,twoPhones,startOver,fullDoc,bigger].map(f=>f().catch(e=>check(f.name+' ran to the end',false,e.message.split('\n')[0]))));
await done();
})();
