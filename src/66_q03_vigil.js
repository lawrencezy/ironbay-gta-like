// ================= 治安巡逻 (ram fleeing suspects in a police car, level after level) and 街头突发 (random street events: 抢包 / 警匪追车 / 路边搭车) =================
// 治安巡逻 runs as a side mission (MS k 'vigil') so the HUD objective, timer, target beam and route just work; its own records live in kv('vigil').
// The street events keep their own small state (EV) and only borrow the objective pill when no mission is running.
// Heat: the suspect and the event's criminal car are mission cars (no heat for ramming them) and their byPlayer mark is cleared every step
// (no heat when they blow up); addHeat is wrapped to skip the heat from knocking the purse snatcher down and from bumping traffic on patrol.
const VGR={best:0,total:0,cash:0,runs:0,ev:{snatch:0,chase:0,lift:0},hint:0};
{const s=kv('vigil');if(s&&typeof s==='object'){for(const f of ['best','total','cash','runs','hint'])if(typeof s[f]==='number')VGR[f]=Math.max(0,Math.floor(s[f]));
  if(s.ev&&typeof s.ev==='object')for(const k in VGR.ev)if(typeof s.ev[k]==='number')VGR.ev[k]=Math.max(0,Math.floor(s.ev[k]));}}
function vgSave(){kvSet('vigil',VGR);}
const VG={ms:null,car:null,sus:null,lv:1,n:0,cash:0,away:0,pause:0,box:0,leave:[],done:[],seenCar:null,hintT:0};
const EV={k:null,next:75,last:null};
const VG_C3=[0.28,0.55,1],VG_RED=[1,0.22,0.2];
const vgD=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// ---- routes: a node list turned into lane points; extended ahead of the driver, away from the player when fleeing ----
function rtInit(c,nodes){c.vgN=nodes.map(n=>[n[0],n[1]]);c.route=laneRoute(c.vgN);c.wi=1;c.wr=9;c.loop=false;c.stopAt=false;c.done=false;}
function rtNext(last,prev,away){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z);let best=null,bs=-1e9;
  for(const [dx,dz] of DIRS){const a=last[0]+dx,b=last[1]+dz;if(!inGrid(a,b))continue;if(prev&&a===prev[0]&&b===prev[1])continue;
    const straight=prev&&a-last[0]===last[0]-prev[0]&&b-last[1]===last[1]-prev[1];
    const s=(away?Math.hypot(a-pk,b-pm):0)+rnd()*(away?1.4:1)+(straight?0.35:0);if(s>bs){bs=s;best=[a,b];}}
  return best||prev||last;
}
function rtExtend(c,away){
  if(!c.vgN)return;let ch=false;
  while(c.vgN.length-c.wi<5){const n=c.vgN.length;c.vgN.push(rtNext(c.vgN[n-1],c.vgN[n-2],away));ch=true;}
  if(c.vgN.length>12){const cut=c.vgN.length-12;c.vgN.splice(0,cut);c.wi=Math.max(1,c.wi-cut);ch=true;}
  if(ch){c.route=laneRoute(c.vgN);c.done=false;}
}
// a node about dmin..dmax from the player, out of sight if possible, with room on the road
function rtSpawnNode(dmin,dmax){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z);let fb=null;
  for(let t=0;t<60;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),x=k*P,z=m*P,d=Math.hypot(x-pp.x,z-pp.z);
    if(d<dmin||d>dmax||carNear(x,z,9))continue;if(inView(x,z)&&d<140&&t<40){fb=fb||[k,m];continue;}return [k,m];}
  return fb;
}
function placeOnNode(c,nodes){const r=laneRoute(nodes),a=r[0],b=r[1];c.x=a[0];c.z=a[1];c.y=ground(c.x,c.z);c.h=Math.atan2(b[0]-a[0],b[1]-a[1]);}
// cars that are done with: drive on and disappear once out of sight
function vgLeave(c,siren){if(!c||c.dead||cars.indexOf(c)<0)return;c.mission=false;c.siren=!!siren;c.hold=false;
  if(c.mode!=='ai'||!c.vgN){c.mode='ai';c.driver=true;const n=nodeOf(c.x,c.z);rtInit(c,[n,rtNext(n,null,false)]);}c.flee=false;c.maxV=14;if(VG.leave.indexOf(c)<0)VG.leave.push(c);}
function vgLeaveStep(){
  const pp=refPoint();
  for(let i=VG.leave.length-1;i>=0;i--){const c=VG.leave[i],j=cars.indexOf(c);
    if(j<0||c.dead||c.mode!=='ai'){VG.leave.splice(i,1);continue;}
    rtExtend(c,false);const d=Math.hypot(c.x-pp.x,c.z-pp.z);
    if((d>170&&!inView(c.x,c.z))||d>300){cars.splice(j,1);VG.leave.splice(i,1);}}
}
function vgDrop(c){if(!c)return;const i=cars.indexOf(c);if(i<0)return;if(c===player.car){c.mission=false;return;}
  const d=distTo(c.x,c.z);if(d>60&&!inView(c.x,c.z)||c.dead)cars.splice(i,1);else if(!c.dead&&c.driver)vgLeave(c,false);else c.mission=false;}
function pedDrop(p){if(!p)return;const i=peds.indexOf(p);if(i<0)return;if(distTo(p.x,p.z)>50&&!inView(p.x,p.z))peds.splice(i,1);else{p.mission=false;if(p.vgThief){p.vgThief=0;p.jog=0;p.spd=1.3;}if(p.state==='wait'||p.state==='walk'){p.state='ret';p.jog=0;}}}

// ---- heat: no stars for what these features ask you to do ----
const _vgAddHeat=addHeat;
addHeat=function(v){
  const t=EV.thief;if(t&&t.state==='down'&&t.hitCd>0.999)return;   // the purse snatcher you just knocked down (car or fist)
  if(VG.ms&&MS===VG.ms&&player.car===VG.car&&v===0.2)return;        // bumping traffic with the lights on (onImpact's 0.2)
  return _vgAddHeat(v);
};

// ================= 治安巡逻 =================
function vgStart(){
  if(MS)return;const c=player.car;
  if(c&&(c.model!=='police'||c.dead))return;
  if(heatLevel()>0){toast('先甩掉警察，才能接巡逻任务','r');return;}
  VG.lv=1;VG.n=0;VG.cash=0;VG.away=0;VG.sus=null;VG.box=0;VG.hp=null;
  MS={side:true,k:'vigil',site:{cd:0},stage:0,t:0,timed:false,c3:VG_C3,tip:0,ents:{},title:'治安巡逻',text:''};VG.ms=MS;
  if(c){VG.car=c;c.mission=true;MS.ents.car=c;c.siren=true;vgLevel();}
  else{let car=cars.find(o=>o.spot&&o.spot.model==='police'&&!o.dead&&vgD(o,PSTATION)<30);
    if(!car){const s=SPOTS.filter(s=>s.model==='police').sort((a,b)=>vgD(a,PSTATION)-vgD(b,PSTATION))[0]||{x:PSTATION.x,z:PSTATION.z+5,h:PI};
      car=new Car('police',s.x,s.z,s.h,'parked');if(s.model){if(s.car){const i=cars.indexOf(s.car);if(i>=0)cars.splice(i,1);}s.car=car;car.spot=s;}cars.push(car);}
    car.mission=true;VG.car=car;MS.ents.car=car;MS.text='坐进门口的警车';MS.target={x:car.x,z:car.z};}
  VGR.runs++;vgSave();
  banner('治安巡逻','开警车撞停逃犯的车，一个比一个难抓 · 下车 10 秒就收工','y');sfx('ok');tip('mission');
}
function vgLevel(){
  const lv=VG.lv,n0=rtSpawnNode(95,175);
  if(!n0){VG.pause=1;MS.stage=2;MS.timed=false;return;}
  const nodes=[n0,rtNext(n0,null,true)],model=lv<2?pick(['sedan','compact']):lv<4?pick(['suv','pickup','sedan']):pick(['muscle','sports','muscle']);
  const s=new Car(model,0,0,0,'ai');placeOnNode(s,nodes);
  s.col=pick([0x141516,0x232529,0x3a1a1e,0x2a2d33,0x4a4f55].map(C3));s.hp=s.hpMax=90+Math.min(lv-1,6)*16;s.mission=true;s.flee=true;s.vgSus=1;
  s.maxV=Math.min(17.5+lv*1.4,27);rtInit(s,nodes);cars.push(s);VG.sus=s;MS.ents.sus=s;VG.box=0;
  MS.stage=1;MS.limit=Math.round(Math.max(48,72-(lv-1)*3.5));MS.t=MS.limit;MS.timed=true;MS.title='治安巡逻 Lv.'+lv;
  MS.target={x:s.x,z:s.z};sfx('alert');toast(lv===1?'指挥中心：一辆嫌疑车辆在附近逃窜，撞停它！':'Lv.'+lv+' · 新的逃犯出现了，更快、更结实','y');
}
function vgCaught(how){
  const s=VG.sus,lv=VG.lv,pay=150+110*lv+Math.round(MS.t*4);G.money+=pay;VG.cash+=pay;VG.n++;
  VGR.total++;VGR.cash+=pay;VGR.best=Math.max(VGR.best,lv);vgSave();save();sfx('coin');sfx('ok');
  banner('嫌犯落网 · Lv.'+lv,how+' · +$'+fmt(pay)+'（剩 '+Math.ceil(MS.t)+'s 奖励 $'+Math.round(MS.t*4)+'）','y');
  if(s&&!s.dead){s.hp=Math.max(s.hp,22);s.burnT=0;s.boomT=0;VG.done.push({c:s,t:8});s.mission=false;s.flee=false;s.vgSus=0;s.mode='dyn';s.driver=true;s.exitT=1.2;s.gas=0;s.brake=1;}
  else if(s){s.mission=false;s.vgSus=0;}
  const car=VG.car;if(car&&!car.dead&&car.hp<car.hpMax){car.hp=Math.min(car.hpMax,car.hp+25);car.burnT=0;VG.hp=car.hp;}
  VG.sus=null;delete MS.ents.sus;VG.lv++;MS.stage=2;MS.timed=false;VG.pause=3.5;MS.target=null;MS.title='治安巡逻 Lv.'+VG.lv;
}
function vgOver(why,quit){ // ends the shift: a summary if anyone was caught, a fail otherwise (a plain end when you quit)
  if(!VG.ms)return;const n=VG.n,cash=VG.cash;
  if(n>0){banner('巡逻收工',(why?why+' · ':'')+'这一班抓了 '+n+' 个 · 收入 $'+fmt(cash)+' · 最高 Lv.'+VGR.best,'y');sfx('ok');}
  else if(quit){banner('巡逻结束','这一班没抓到人','y');sfx('blip');}
  else{banner('任务失败',why||'巡逻结束','bad');sfx('fail');}
  if(MS===VG.ms)MS=null;vgStop();save();
}
function vgStop(){if(VG.sus){vgDrop(VG.sus);VG.sus=null;}if(VG.car){VG.car.mission=false;VG.car=null;}VG.ms=null;}
function vgGone(){const n=VG.n,cash=VG.cash;vgStop();if(n>0)setTimeout(()=>toast('这一班抓了 '+n+' 个逃犯 · $'+fmt(cash),'y'),1200);}
function vgStep(dt){
  if(!VG.ms)return;
  if(MS!==VG.ms){vgGone();return;}
  const c=player.car,car=VG.car;
  if(MS.stage===0){if(car&&!car.dead){MS.target={x:car.x,z:car.z};if(c===car){car.siren=true;vgLevel();}}else vgOver('警车没了');return;}
  if(!car||car.dead){vgOver('警车报废了');return;}
  if(heatLevel()>=2){vgOver('你自己成了通缉犯，巡逻被叫停');return;}
  const s=VG.sus;
  if(s){s.byPlayer=0;if(cars.indexOf(s)<0){VG.sus=null;delete MS.ents.sus;MS.stage=2;MS.timed=false;VG.pause=1;return;}}
  if(c!==car){VG.hp=null;VG.away+=dt;MS.text='回到警车上（'+Math.max(0,Math.ceil(10-VG.away))+'s）';MS.target={x:car.x,z:car.z};if(VG.away>10)vgOver('下车收工了',true);return;}
  VG.away=0;
  // the patrol car is reinforced: most of the damage from ramming the suspect is given back (a wreck from it is called off)
  if(VG.hp!=null&&car.hp<VG.hp&&s&&vgD(car,s)<car.m.l+s.m.l){car.hp+=(VG.hp-car.hp)*0.65;if(car.hp>0&&car.boomT>0)car.boomT=0;}
  VG.hp=car.hp;
  if(MS.stage===2||!s){VG.pause-=dt;MS.text='指挥中心：下一个目标马上就到…';if(VG.pause<=0)vgLevel();return;}
  rtExtend(s,true);
  // only your rams count: most of what the suspect takes from walls and traffic on its own is given back
  vgOwnHits(s,c);
  // caught: wrecked, smoking badly, or boxed in with the police car right on it
  const d=vgD(c,s);
  if(s.spd<3&&d<11)VG.box+=dt;else VG.box=Math.max(0,VG.box-dt*0.5);
  if(s.dead){vgCaught('嫌犯的车报废了');return;}
  if(s.hp<=30){vgCaught('嫌犯的车被撞停了');return;}
  if(VG.box>3.5){vgCaught('嫌犯被逼停，投降了');return;}
  if(MS.t<=0.1){vgOver('逃犯跑掉了');return;}
  MS.target={x:s.x,z:s.z};
  MS.text='撞停逃犯 · 对方车况 '+Math.max(0,Math.round((s.hp-30)/(s.hpMax-30)*100))+'%'+(VG.box>0.5?' · 逼停中…':'');
}
function vgCtx(pp){
  if(VG.ms&&MS===VG.ms&&MS.stage>0&&!player.car)return {label:'结束巡逻',fn:()=>vgOver('收工了',true)};
  if(MS||G.story<1)return null;const c=player.car;
  if(c&&c.model==='police'&&!c.dead&&heatLevel()===0&&!REPAIRS.some(r=>Math.hypot(pp.x-r.x,pp.z-r.z)<7))return {label:'治安巡逻',fn:vgStart};
  if(!c&&Math.hypot(pp.x-PSTATION.x,pp.z-PSTATION.z)<6&&heatLevel()===0)return {label:'铁湾警察局：治安巡逻',fn:vgStart};
  return null;
}

function vgOwnHits(s,by){if(s.vgHp!=null&&s.hp<s.vgHp&&!s.dead){const near=by&&vgD(s,by)<s.m.l+by.m.l+2;if(!near){s.hp+=(s.vgHp-s.hp)*0.8;if(s.hp>0&&s.boomT>0)s.boomT=0;}}s.vgHp=s.hp;}

// ================= 街头突发 =================
function evFree(){return G.state==='play'&&!MS&&!VG.ms&&heatLevel()===0&&G.story>=1&&!dlgBusy()&&!G.freeze&&player.hp>30;}
function evStart(kind){
  const car=player.car&&!player.car.dead?player.car:null;
  if(!kind){const w=car?{snatch:0.25,chase:0.4,lift:car.m.k==='moto'?0:0.35}:{snatch:0.6,chase:0.25,lift:0.15};if(EV.last)w[EV.last]*=0.3;
    let r=rnd()*(w.snatch+w.chase+w.lift);kind=r<w.snatch?'snatch':(r-=w.snatch)<w.chase?'chase':'lift';}
  const ok=kind==='snatch'?snatchStart():kind==='chase'?chaseStart():liftStart();
  if(ok){EV.k=kind;EV.last=kind;EV.t=0;sfx('alert');}
  return ok;
}
function evEnd(){
  const k=EV.k;if(!k)return;
  if(k==='snatch'){pedDrop(EV.thief);pedDrop(EV.victim);}
  else if(k==='chase'){const s=EV.crim;if(s&&!s.dead&&!EV.stopped)vgLeave(s,false);else if(s)s.mission=false;for(const o of EV.cops||[])vgLeave(o,false);}
  else if(k==='lift'){pedDrop(EV.ped);if(EV.car)EV.car.mission=false;}
  for(const f in EV)if(f!=='next'&&f!=='last')delete EV[f];
  EV.k=null;EV.next=120+rnd()*90;
}
function evStep(dt){
  vgLeaveStep();
  for(let i=VG.done.length-1;i>=0;i--){const o=VG.done[i];o.c.byPlayer=0;o.t-=dt;if(o.t<=0)VG.done.splice(i,1);}
  if(!EV.k){if(evFree()){EV.next-=dt;if(EV.next<=0&&!evStart())EV.next=12;}return;}
  // a mission, a side job or a patrol started (or the player got wanted before joining in): the event quietly goes away
  if(MS){if(EV.k==='lift'&&EV.st==='ride')toast('乘客：你有事就先忙吧，我自己走','r');evEnd();return;}
  if(VG.ms||(heatLevel()>0&&EV.st==='offer')){evEnd();return;}
  EV.t+=dt;
  if(EV.k==='snatch')snatchStep(dt);else if(EV.k==='chase')chaseStep(dt);else liftStep(dt);
}

// a spot on a pavement loop near the player: {a,s,x,z}
function evSpot(dmin,dmax,road){
  const pp=player.car||player,near=nearAreas(pp,dmax);if(!near.length)return null;
  for(let i=0;i<40;i++){const a=pick(near),per=2*((a.x1-a.x0)+(a.z1-a.z0)),s=rnd()*per,q=areaPos(a,s),d=Math.hypot(q[0]-pp.x,q[1]-pp.z);
    if(d<dmin||d>dmax||pointBlocked(q[0],q[1],0.5))continue;
    if(road){const ex=q[0]-Math.round(q[0]/P)*P,ez=q[1]-Math.round(q[1]/P)*P;if(Math.min(Math.abs(ex),Math.abs(ez))>R/2+2.5)continue;}
    return {a,s,x:q[0],z:q[1]};}
  return null;
}
// ---- 抢包: a thief runs down the pavement with a bag; catch him on foot (run into him), punch him or knock him down ----
function snatchStart(){
  const pp=player.car||player,d=evSpot(28,70);if(!d)return false;
  const a=d.a,q=[d.s,d.x,d.z];
  const v=new Ped(a,q[0]);v.x=q[1];v.z=q[2];v.y=ground(v.x,v.z);v.state='wait';v.mission=true;v.h=Math.atan2(pp.x-v.x,pp.z-v.z);peds.push(v);
  const pAt=s=>{const r=areaPos(a,s);return {x:r[0],z:r[1]};},dir=vgD(pAt(q[0]+6),pp)>vgD(pAt(q[0]-6),pp)?1:-1;
  const t=new Ped(a,q[0]+dir*3);t.dir=dir;t.state='walk';t.jog=1;t.spd=5.1;t.mission=true;t.vgThief=1;
  t.shirt=C3(0x1e2126);t.jk=C3(0x2b2f36);t.pants=C3(0x15171b);t.cap=C3(0x101113);t.hs=3;t.fem=false;t.skirt=false;t.phone=false;peds.push(t);
  EV.thief=t;EV.victim=v;EV.st='offer';EV.flipT=0;
  toast('街头突发：有人抢包了！追上那个穿黑衣服的小偷','r');
  return true;
}
function snatchStep(dt){
  const t=EV.thief,v=EV.victim,pp=player.car||player;
  if(!t||peds.indexOf(t)<0){evEnd();return;}
  const d=vgD(t,pp);
  if(EV.st==='offer'){if(d<30){EV.st='on';EV.t=0;}else if(EV.t>28||d>160){toast('小偷跑没影了','r');evEnd();return;}}
  else if(EV.st==='on'&&(EV.t>40||d>110)){toast('小偷跑掉了','r');evEnd();return;}
  if(EV.st==='done'){if(EV.t>4)evEnd();return;}
  // caught: on foot, run into him; or he is down (a punch, a car, a shot). A punch that is about to land is resolved here, so nobody 'calls the police' on you
  if(player.punchHit===t&&player.punchHitT<=dt+1e-9&&t.state!=='down'&&Math.hypot(t.x-player.x,t.z-player.z)<2.6){player.punchHit=null;const fx=Math.sin(player.h),fz=Math.cos(player.h);knock(t,{vx:fx*5.5,vz:fz*5.5,spd:5.5},false);sfx('thud',0.8);cam.shake=Math.min(0.5,cam.shake+0.25);}
  if(t.state!=='down'&&!player.car&&player.state==='foot'&&d<1.25){knock(t,{vx:player.vx*1.2,vz:player.vz*1.2,spd:6},false);sfx('punch');cam.shake=Math.min(0.5,cam.shake+0.3);}
  if(t.state==='down'||t.state==='getup'){
    t.t=Math.max(t.t,5);t.mission=false;const pay=140+ri(0,8)*10;G.money+=pay;VGR.ev.snatch++;vgSave();save();sfx('coin');sfx('ok');
    const near=v&&peds.indexOf(v)>=0&&vgD(v,pp)<70;
    banner('抓住小偷了','包还给了失主 · +$'+pay,'y');toast(near?'失主：太谢谢你了！里面有我一个月的工资':'失主打电话来道谢：好人一生平安！','y');
    if(v){v.mission=false;v.h=Math.atan2(pp.x-v.x,pp.z-v.z);}EV.st='done';EV.t=0;return;}
  // keep him running along the pavement: back on his loop after a scare, and turn round when you cut him off
  if(t.state==='flee'&&t.t>0.6)t.t=0.6;
  if(t.state==='idle')t.state='walk';
  if(t.state==='ret'){t.area=nearestArea(t.x,t.z);const q=nearestOnArea(t.area,t.x,t.z),dx=q[1]-t.x,dz=q[2]-t.z,dq=Math.hypot(dx,dz);
    if(dq<0.6){t.s=q[0];t.state='walk';}else{const k=Math.min(dq,3.4*dt)/dq;t.x+=dx*k;t.z+=dz*k;t.h=Math.atan2(dx,dz);t.amp=0.95;t.run=1;t.ph+=5*dt*2.9;}}
  if(t.state==='walk'){t.jog=1;t.spd=EV.st==='on'?5.2:4.4;EV.flipT-=dt;
    if(EV.flipT<=0&&d<22){const r=areaPos(t.area,t.s+t.dir*7),ah={x:r[0],z:r[1]};if(vgD(ah,pp)<d-1.5){t.dir=-t.dir;EV.flipT=2.8;}}}
  if(v&&v.state==='wait')v.h=dampAng(v.h,Math.atan2(t.x-v.x,t.z-v.z),3,dt);
}

// ---- 警匪追车: a criminal car with two police cars behind it comes past; ram it to a stop to help ----
function chaseStart(){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z),ds=[0,1,2,3].sort(()=>rnd()-0.5);
  for(const back of [3,4,2])for(const di of ds){const [dx,dz]=DIRS[di],sk=pk-dx*back,sm=pm-dz*back;
    if(!inGrid(sk,sm)||!inGrid(sk-dx,sm-dz))continue;const sx=sk*P,sz=sm*P;if(Math.hypot(sx-pp.x,sz-pp.z)<85||carNear(sx,sz,7))continue;
    const nodes=[];for(let i=0;i<=back;i++)nodes.push([sk+dx*i,sm+dz*i]);if(inGrid(pk+dx,pm+dz))nodes.push([pk+dx,pm+dz]);
    const s=new Car(pick(['muscle','sports','sedan']),0,0,0,'ai');placeOnNode(s,nodes);s.col=pick([0x121315,0x1c1d22,0x2a1416].map(C3));
    s.mission=true;s.flee=true;s.maxV=21;s.hp=s.hpMax=110;rtInit(s,nodes);cars.push(s);
    const cops=[];for(const back2 of [13,25]){const x=s.x-Math.sin(s.h)*back2,z=s.z-Math.cos(s.h)*back2;if(pointBlocked(x,z,1.2)||carNear(x,z,4))continue;
      const o=new Car('police',x,z,s.h,'ai');o.siren=true;o.vgCop=1;o.route=[[s.x,s.z]];o.wi=0;o.wr=2.5;o.maxV=22;cars.push(o);cops.push(o);}
    EV.crim=s;EV.cops=cops;EV.st='offer';EV.hit=false;EV.stopped=false;EV.box=0;
    toast('街头突发：警匪追车往你这边来了！撞停那辆黑车有奖励','r');
    return true;}
  return false;
}
function chaseStep(dt){
  const s=EV.crim,pp=player.car||player;if(!s||cars.indexOf(s)<0){evEnd();return;}
  if(s.byPlayer){EV.hit=true;s.byPlayer=0;}
  const d=vgD(s,pp);
  if(!EV.stopped){
    rtExtend(s,EV.st==='on');
    if(EV.st!=='on'||!player.car)vgOwnHits(s,null);else vgOwnHits(s,player.car);
    if(EV.st==='offer'&&d<45){EV.st='on';}
    const pc=player.car;if(s.spd<3&&pc&&vgD(s,pc)<11)EV.box+=dt;else EV.box=Math.max(0,EV.box-dt*0.5);
    if(s.dead||s.hp<=30||EV.box>3.5){EV.stopped=true;EV.t=0;
      if(!s.dead){s.hp=Math.max(s.hp,22);s.burnT=0;s.boomT=0;s.hold=true;VG.done.push({c:s,t:12});}
      if(EV.hit){const pay=260+ri(0,6)*20;G.money+=pay;VGR.ev.chase++;vgSave();save();sfx('coin');sfx('ok');banner('协助警方','嫌犯被拦下了 · 奖励 +$'+pay,'y');toast('警察：多谢配合！这次记你一功','y');}
      else toast('警方截住了嫌犯','y');
      return;}
    if(EV.t>80||d>260){if(EV.st==='on')toast('嫌犯甩掉了警察','r');evEnd();return;}
  }else{
    if(EV.t>1.5&&!s.dead&&s.mode==='ai'){s.mode='dyn';s.driver=true;s.exitT=0.5;s.hold=false;s.mission=false;}
    if(EV.t>9||d>200){evEnd();return;}
  }
  // the police cars: stay behind the criminal, then pull up next to it once it is stopped
  const fx=Math.sin(s.h),fz=Math.cos(s.h);
  (EV.cops||[]).forEach((o,i)=>{if(o.dead||cars.indexOf(o)<0)return;const gap=EV.stopped?7+i*6:10+i*9,tx=s.x-fx*gap,tz=s.z-fz*gap,dd=Math.hypot(tx-o.x,tz-o.z);
    o.hold=EV.stopped&&dd<5;o.route=[[tx,tz]];o.wi=0;o.wr=2.5;o.stopAt=false;o.maxV=EV.stopped?Math.min(10,dd):clamp(s.spd+(dd-4)*0.7,5,30);});
}

// ---- 路边搭车: a broken-down car at the kerb, its driver waving; stop next to them and drive them where they need to go ----
function liftStart(){
  const pp=player.car||player;
  for(let i=0;i<6;i++){const d=evSpot(50,115,true);if(!d)return false;
    const kx=Math.round(d.x/P)*P,kz=Math.round(d.z/P)*P,ex=d.x-kx,ez=d.z-kz,ns=Math.abs(ex)<Math.abs(ez);
    const cx=ns?kx+Math.sign(ex||1)*(LANE+2.4):d.x,cz=ns?d.z:kz+Math.sign(ez||1)*(LANE+2.4),h=ns?(ex>0?PI:0):(ez>0?HPI:-HPI);
    if(pointBlocked(cx,cz,1.3)||carNear(cx,cz,6))continue;
    const car=new Car(pick(['compact','sedan','van','compact']),cx,cz,h,'parked');car.hp=34;car.mission=true;car.vgBroken=1;cars.push(car);
    const a=d.a,q=[d.s,d.x,d.z],p=new Ped(a,q[0]);p.x=q[1];p.z=q[2];p.y=ground(p.x,p.z);p.state='wait';p.mission=true;p.h=Math.atan2(cx-p.x,cz-p.z);peds.push(p);
    EV.ped=p;EV.car=car;EV.st='offer';EV.lt=0;EV.hintT=0;
    toast('街头突发：路边有人车坏了在招手，开车停到他旁边载他一程','y');
    return true;}
  return false;
}
function liftStep(dt){
  const pp=player.car||player,c=player.car;
  if(EV.st==='offer'){const p=EV.ped;if(!p||peds.indexOf(p)<0){evEnd();return;}const d=vgD(p,pp);
    if(EV.t>70||d>220){if(d<220)toast('搭车的人等不到车，走了');evEnd();return;}
    p.h=dampAng(p.h,Math.atan2(pp.x-p.x,pp.z-p.z),2,dt);
    if(d<7&&(!c||c.m.k==='moto')){EV.hintT-=dt;if(EV.hintT<=0){EV.hintT=8;toast(c?'摩托车载不了人，换辆车来':'车主：能开辆车来载我一程吗？');}}
    if(c&&!c.dead&&c.m.k!=='moto'&&d<7.5&&c.spd<3){EV.lt+=dt;if(EV.lt>0.7){
      const dest=randDest(p.x,p.z,150,330),dist=Math.hypot(dest.x-p.x,dest.z-p.z),i=peds.indexOf(p);if(i>=0)peds.splice(i,1);
      EV.ped=null;EV.ride=c;EV.dest=dest;EV.dist=dist;EV.st='ride';EV.t=0;EV.lim=Math.round(dist/11+26);EV.away=0;EV.car.mission=false;sfx('door');
      toast('乘客：太好了！麻烦送我到 '+dest.name,'y');}}else EV.lt=0;
    return;}
  if(EV.st==='done'){evEnd();return;}
  // riding
  const left=EV.lim-EV.t,dest=EV.dest;
  const out=why=>{const r=EV.ride;if(r){spawnPedAt(r.x+Math.cos(r.h)*(r.m.w/2+0.9),r.z-Math.sin(r.h)*(r.m.w/2+0.9),false);}toast(why,'r');EV.st='done';};
  if(c!==EV.ride){EV.away+=dt;if(EV.away>8||!EV.ride||EV.ride.dead){out('乘客：我还是自己走吧');}return;}
  EV.away=0;
  if(left<=0){out('乘客：太慢了，我自己打车去');return;}
  if(Math.hypot(c.x-dest.x,c.z-dest.z)<8&&c.spd<4){const pay=Math.round(90+EV.dist*0.75+left*3);G.money+=pay;VGR.ev.lift++;vgSave();save();sfx('coin');sfx('ok');
    spawnPedAt(c.x+Math.cos(c.h)*(c.m.w/2+0.9),c.z-Math.sin(c.h)*(c.m.w/2+0.9),false);
    banner('送到了','乘客塞给你一个红包 · +$'+pay,'y');toast('乘客：谢谢你，好心人！','y');EV.st='done';}
}

// ---- per frame ----
function vgFrame(dt){
  vgStep(dt);evStep(dt);
  // the first time in a police car: say what it is good for
  const c=player.car;if(c!==VG.seenCar){VG.seenCar=c;if(c&&c.model==='police'&&!VGR.hint&&G.story>=1){VG.hintT=3.5;}}
  if(VG.hintT>0){VG.hintT-=dt;if(VG.hintT<=0&&player.car&&player.car.model==='police'&&!MS){VGR.hint=1;vgSave();
    toast(heatLevel()>0?'开警车可以接「治安巡逻」：先甩掉警察，再按'+(useTouch?'「治安巡逻」按钮':' E'):'开警车可以接「治安巡逻」：按'+(useTouch?'「治安巡逻」按钮':' E')+'开始','y');}}
}
const LIFT_C=[1,0.78,0.2];
function vgDraw(){
  if(G.state==='title')return;const t=G.simT;
  if(!MS&&G.story>=1&&!player.car)marker(PSTATION.x,PSTATION.z,VG_C3);
  const dia=(x,y,z,c)=>{BO.push(x,y+Math.sin(t*4)*0.15,z,t*2,0.5,0.5,0.5,0.785,c[0],c[1],c[2],M.EMIS);BG.push(x,y,z,0,1.8,1.8,1.8,0,c[0]*0.4,c[1]*0.4,c[2]*0.4,M.GLOW);};
  if(EV.k==='snatch'){const th=EV.thief;if(th&&EV.st!=='done'&&peds.indexOf(th)>=0){dia(th.x,th.y+2.3,th.z,VG_RED);
      const s=Math.sin(th.h),co=Math.cos(th.h),sw=Math.sin(th.ph||0)*0.12;BO.push(th.x+co*0.42+s*sw,th.y+0.85,th.z-s*0.42+co*sw,th.h,0.14,0.32,0.38,0,0.62,0.18,0.42,M.PLAIN);}
    const v=EV.victim;if(v&&EV.st!=='done'&&peds.indexOf(v)>=0)BO.push(v.x,v.y+2.25+Math.abs(Math.sin(t*5))*0.18,v.z,0,0.14,0.42,0.14,0,1,0.8,0.2,M.EMIS);}
  if(EV.k==='chase'&&EV.crim&&!EV.stopped&&!EV.crim.dead){const s=EV.crim;dia(s.x,s.y+s.m.h+1.4,s.z,VG_RED);}
  if(EV.k==='lift'){
    if(EV.st==='offer'&&EV.ped){const p=EV.ped;marker(p.x,p.z,LIFT_C,false);
      // a waving arm over the head, and the hazard lights of the broken car
      const w=Math.sin(t*7)*0.5,s=Math.sin(p.h),co=Math.cos(p.h),k=p.sc||1,ax=p.x-co*0.34*k,az=p.z+s*0.34*k;
      BO.push(ax-co*Math.sin(w)*0.25,p.y+1.78*k,az+s*Math.sin(w)*0.25,p.h,0.13,0.62,0.14,0,p.shirt[0],p.shirt[1],p.shirt[2],M.PLAIN,w);
      const car=EV.car;if(car&&!car.dead&&(t*2.2)%1<0.5){const m=car.m,fx=Math.sin(car.h),fz=Math.cos(car.h);
        for(const e of [1,-1])for(const sd of [1,-1]){const lx=sd*(m.w/2-0.25),lz=e*(m.l/2+0.02),x=car.x+lx*fz+lz*fx,z=car.z-lx*fx+lz*fz;
          BO.push(x,car.y+0.75,z,car.h,0.22,0.12,0.06,0,1,0.62,0.1,M.EMIS);if(ENV.nt>0.2)BG.push(x,car.y+0.75,z,0,1.2,1.2,1.2,0,0.6,0.35,0.05,M.GLOW);}}}
    if(EV.st==='ride'&&EV.dest)beam(EV.dest.x,EV.dest.z,LIFT_C);}
}
function vgHud(){
  if(MS||!EV.k||G.state==='title')return;const el=$('obj');if(!el)return;
  const pp=player.car||player;let T='',S='',tg=null,low=false;
  if(EV.k==='snatch'&&EV.st!=='done'&&EV.thief){tg=EV.thief;T='抓小偷'+(EV.st==='on'?'  '+Math.max(0,Math.ceil(40-EV.t))+'s':'');S=(player.car?'撞倒他，或者下车追上去':'追上去撞倒他，或者打倒他')+(useTouch?'':'（Shift 冲刺）');low=EV.st==='on'&&40-EV.t<10;}
  else if(EV.k==='chase'&&!EV.stopped&&EV.crim){tg=EV.crim;T='警匪追车';S='撞停那辆黑车，帮警察一把 · 车况 '+Math.max(0,Math.round((EV.crim.hp-30)/(EV.crim.hpMax-30)*100))+'%';}
  else if(EV.k==='lift'&&EV.st==='offer'&&EV.ped){tg=EV.ped;T='路边搭车';S='开车停到招手的人旁边';}
  else if(EV.k==='lift'&&EV.st==='ride'){tg=EV.dest;const l=Math.max(0,Math.ceil(EV.lim-EV.t));T='送乘客  '+l+'s';S=player.car===EV.ride?'送到 '+EV.dest.name:'回到车上（'+Math.max(0,Math.ceil(8-EV.away))+'s）';low=l<10;}
  if(!T)return;
  const d=tg?Math.hypot(tg.x-pp.x,tg.z-pp.z):0;show(el,true);setText($('objT'),T);setText($('objS'),S+(tg&&d>12?' · '+Math.round(d)+'m':''));$('objT').classList.toggle('low',low);
}
function vgMap(c,to,dpr,big){
  if(G.story<1)return;const R2=c.canvas.width/2,ir=(big?9:6.5)*dpr;
  const icon=(x,z,ch,fill,edge,name)=>{let [sx,sy]=to(x,z);if(!big){const dx=sx-R2,dy=sy-R2,dd=Math.hypot(dx,dy),lim=R2-ir-2;if(dd>lim){if(!edge)return;sx=R2+dx/dd*lim;sy=R2+dy/dd*lim;}}
    iconChar(c,sx,sy,ir,ch,fill);if(big&&name&&c.canvas.width/dpr>450){c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(name,sx+ir+3*dpr,sy);c.fillStyle='#fff';c.fillText(name,sx+ir+3*dpr,sy);c.textAlign='center';}};
  const dot=(x,z,col,r)=>{let [sx,sy]=to(x,z);if(!big){const dx=sx-R2,dy=sy-R2,dd=Math.hypot(dx,dy),lim=R2-r*dpr-2;if(dd>lim){sx=R2+dx/dd*lim;sy=R2+dy/dd*lim;}}
    c.beginPath();c.arc(sx,sy,r*dpr,0,TAU);c.fillStyle=col;c.fill();c.lineWidth=1.5*dpr;c.strokeStyle='#111';c.stroke();};
  if(!MS){if(big)icon(PSTATION.x+16,PSTATION.z,'巡','#5d8cff',false,'治安巡逻');else icon(PSTATION.x,PSTATION.z,'巡','#5d8cff',false);}
  const flash=(G.simT*5|0)%2;
  if(EV.k==='snatch'&&EV.thief&&EV.st!=='done')dot(EV.thief.x,EV.thief.z,flash?'#ff3b30':'#ff8a80',big?5:4.5);
  if(EV.k==='chase'){for(const o of EV.cops||[])if(!o.dead&&cars.indexOf(o)>=0)dot(o.x,o.z,flash?'#ff3b30':'#3d8bff',3.4);if(EV.crim&&!EV.stopped)dot(EV.crim.x,EV.crim.z,'#ff3b30',big?5.5:5);}
  if(EV.k==='lift'){if(EV.st==='offer'&&EV.ped)icon(EV.ped.x,EV.ped.z,'搭','#ffc733',true,'路边搭车');
    if(EV.st==='ride'&&EV.dest){const pp=player.car||player,pts=gpsRoute(pp.x,pp.z,EV.dest.x,EV.dest.z);
      c.save();c.strokeStyle='#ffc733';c.globalAlpha=0.85;c.lineWidth=(big?4:3)*dpr;c.lineJoin='round';c.beginPath();pts.forEach((q,i)=>{const [a,b]=to(q[0],q[1]);i?c.lineTo(a,b):c.moveTo(a,b);});c.stroke();c.restore();
      dot(EV.dest.x,EV.dest.z,'#ffc733',big?7:6);}}
}
function vgReset(){if(VG.ms&&MS===VG.ms)MS=null;vgStop();evEnd();VG.done.length=0;EV.next=Math.max(EV.next,60);}
HOOKS.step.push(vgFrame);HOOKS.ctx.push(vgCtx);HOOKS.draw.push(vgDraw);HOOKS.hud.push(vgHud);HOOKS.map.push(vgMap);HOOKS.reset.push(vgReset);
// phone: records and the place to go
{const _rec=phRec,_go=phGo;
  phRec=function(L){_rec(L);L.appendChild(el('div','phH','治安'));const E=VGR.ev;
    phRow(L,'治安巡逻 · 最高 Lv.'+VGR.best,'一共抓了 '+VGR.total+' 个逃犯 · 巡逻收入 $'+fmt(VGR.cash));
    phRow(L,'街头突发','抓小偷 '+E.snatch+' 次 · 帮警察拦车 '+E.chase+' 次 · 载路人 '+E.lift+' 次');};
  phGo=function(L){_go(L);L.appendChild(el('div','phH','治安'));const lock=G.story<1?'完成第一个剧情任务后开放':null;
    phRow(L,'铁湾警察局 · 治安巡逻',lock||'开警车撞停逃犯；也可以开上任何一辆警车接活（要先甩掉警察）','导航',()=>{G.wp={x:PSTATION.x,z:PSTATION.z};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');},!!lock);};}
HOOKS.ib.vigil={VG,EV,VGR,vgStart,vgOver,evStart,evEnd,PSTATION,next:v=>{EV.next=v;},sus:()=>VG.sus};
