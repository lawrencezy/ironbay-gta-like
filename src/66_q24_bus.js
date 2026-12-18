// ================= 公交司机: drive a bus line of five stops, stop at each, let the waiting people on =================
// Start at the 西岭公交总站 depot (a bus waits in the lane there) or in any bus you sit in. Each stop has a few people
// waiting and a time to make it; pull up within reach and nearly stop, and they get on. Fares are $35 a head, plus a
// bonus for time left; knocks cost a bit. Run out of time at a stop and the line ends with what you have earned.
// Runs as a side mission (MS k 'bus') so the objective pill, timer and target beam just work. Records in kv('bus').
const BUSD={x:2*P-R/2-1.6,z:7*P+P/2,bx:2*P-R/2+1.6,bz:7*P+P/2,bh:0,name:'西岭公交总站'};
const BUSR={runs:0,best:0,total:0,pax:0,done:0};
{const s=kv('bus');if(s&&typeof s==='object')for(const f in BUSR)if(typeof s[f]==='number')BUSR[f]=Math.max(0,Math.floor(s[f]));}
const BUS={ms:null,stops:[],i:0,dwell:0,cash:0,pax:0,hp:null,waiting:[]};
const BUS_C=[0.15,0.55,1];
function busCtx(pp){
  if(MS||G.story<1)return null;const c=player.car;
  if(c&&c.m.k==='bus'&&!c.dead)return {label:'开公交：跑一趟五站的线',fn:busStart};
  if(!c&&Math.hypot(pp.x-BUSD.x,pp.z-BUSD.z)<6)return {label:BUSD.name+'：开一趟线',fn:busStart};
  return null;}
function busStart(){
  if(MS)return;let c=player.car;
  MS={side:true,k:'bus',site:{cd:0},stage:0,t:0,timed:false,c3:BUS_C,tip:0,ents:{},title:'公交司机',text:''};BUS.ms=MS;
  BUS.i=0;BUS.cash=0;BUS.pax=0;BUS.dwell=0;BUS.hp=null;BUS.stops=[];BUS.waiting=[];
  let at=c||player;for(let i=0;i<5;i++){const d=randDest(at.x,at.z,i?100:70,i?210:160);BUS.stops.push(d);at=d;}
  if(c&&c.m.k==='bus'){MS.ents.car=c;busNext();}
  else{let b=busDepotCar();if(!b){b=new Car('bus',BUSD.bx,BUSD.bz,BUSD.bh,'parked');b.depot=true;cars.push(b);}
    b.mission=true;MS.ents.car=b;MS.stage=0;MS.text='坐上总站门口的公交车';MS.target={x:b.x,z:b.z};}
  banner('公交司机','五站，每站有人在等，停稳了他们才上车','y');sfx('ok');tip('mission');
  if(!G.tips.bus){TIPS.bus=u=>'开到站牌旁边（蓝色光柱），把车停稳，乘客自己上车；撞一下少一点钱';tip('bus');}
}
function busSpawnWait(d){const n=1+Math.floor(Math.random()*3),out=[];
  for(let k=0;k<n;k++){const p=new Ped(nearestArea(d.x,d.z),0);p.x=d.x+(k-1)*0.9;p.z=d.z+(Math.random()-0.5)*0.6;p.state='wait';p.mission=true;p.h=Math.random()*TAU;p.y=ground(p.x,p.z);peds.push(p);out.push(p);}
  return out;}
function busNext(){
  const d=BUS.stops[BUS.i],c=MS.ents.car,from=c||player,dist=Math.hypot(d.x-from.x,d.z-from.z);
  BUS.waiting=busSpawnWait(d);MS.ents.wait=BUS.waiting;MS.stage=1;MS.target=d;
  MS.limit=Math.round(dist/8.5+16);MS.t=MS.limit;MS.timed=true;MS.title='公交司机 · 第 '+(BUS.i+1)+'/5 站';MS.text='开到 '+d.name+' 站';BUS.dwell=0;sfx('blip');
}
function busClear(){for(const p of BUS.waiting){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);}BUS.waiting=[];}
function busSave(){kvSet('bus',BUSR);}
function busEnd(ok){
  const m=MS;busClear();if(m&&m.ents.car)m.ents.car.mission=false;MS=null;BUS.ms=null;
  BUSR.runs++;BUSR.total+=BUS.cash;BUSR.pax+=BUS.pax;if(BUS.cash>BUSR.best)BUSR.best=BUS.cash;busSave();
  if(ok){BUSR.done++;busSave();G.stats.missions++;banner('跑完一趟','载了 '+BUS.pax+' 人 · 共 $'+BUS.cash+(BUS.cash>=BUSR.best?' · 新纪录':''),'y');sfx('ok');}
  save();}
const busDepotCar=()=>cars.find(o=>o.depot&&!o.dead&&o.mode==='parked'&&Math.hypot(o.x-BUSD.bx,o.z-BUSD.bz)<25);
function busDepot(){   // a bus waits in the lane at the depot while you are near; it goes when you are far and nobody took it
  const pp=player.car||player,d=Math.hypot(pp.x-BUSD.bx,pp.z-BUSD.bz);
  if(d<140&&G.story>=1&&!busDepotCar()&&!(MS&&MS.k==='bus')&&(d>30||!inView(BUSD.bx,BUSD.bz))&&!carNear(BUSD.bx,BUSD.bz,7)){const b=new Car('bus',BUSD.bx,BUSD.bz,BUSD.bh,'parked');b.depot=true;cars.push(b);}
  if(d>240)for(let i=cars.length-1;i>=0;i--){const o=cars[i];if(o.depot&&o.mode==='parked'&&o!==player.car&&!o.mission)cars.splice(i,1);}}
function busStep(dt){
  busDepot();if(!BUS.ms)return;
  if(MS!==BUS.ms){   // ended from outside: out of time, busted, knocked down
    busClear();BUS.ms=null;BUSR.runs++;BUSR.total+=BUS.cash;BUSR.pax+=BUS.pax;busSave();
    if(BUS.pax)setTimeout(()=>toast('这一趟载了 '+BUS.pax+' 人，挣了 $'+BUS.cash,'y'),1200);return;}
  const c=player.car,bus=MS.ents.car;
  if(!bus||bus.dead){endMission(false,'公交车毁了');return;}
  if(MS.stage===0){if(c===bus){bus.mission=true;busNext();}return;}
  if(c!==bus){MS.text='回到公交车上';MS.target={x:bus.x,z:bus.z};return;}
  const d=BUS.stops[BUS.i];MS.target=d;MS.text='开到 '+d.name+' 站';
  if(BUS.hp!=null&&bus.hp<BUS.hp-2){BUS.cash=Math.max(0,BUS.cash-15);toast('撞了一下，乘客不高兴 -$15','r');}BUS.hp=bus.hp;
  const near=Math.hypot(bus.x-d.x,bus.z-d.z)<9.5;
  if(near&&bus.spd<2.2){BUS.dwell+=dt;MS.text='乘客上车中…';
    if(BUS.dwell>1.6){const n=BUS.waiting.length,fare=n*35+Math.round(MS.t*4);busClear();
      BUS.pax+=n;BUS.cash+=fare;G.money+=fare;sfx('coin');toast('上来 '+n+' 人 +$'+fare,'y');
      BUS.i++;if(BUS.i>=BUS.stops.length){MS.timed=false;busEnd(true);return;}busNext();}}
  else BUS.dwell=0;
  if(near&&bus.spd>=2.2&&bus.spd<8&&!BUS.slow){BUS.slow=true;toast('停稳了乘客才上车','y');}if(!near)BUS.slow=false;
}
function busDraw(){
  if(G.state==='title')return;
  if(!MS&&G.story>=1&&!player.car)marker(BUSD.x,BUSD.z,BUS_C);
  // the depot sign and the stop poles of the line
  const pole=(x,z)=>{const g=ground(x,z);BO.push(x,g+1.4,z,0,0.12,2.8,0.12,0,0.3,0.32,0.36,M.PLAIN);BO.push(x,g+2.6,z,0,0.9,0.6,0.08,0,...BUS_C,M.EMIS);};
  {const dx=BUSD.x-cam.x,dz=BUSD.z-cam.z;if(dx*dx+dz*dz<150*150)pole(BUSD.x-1.2,BUSD.z+3);}
  if(BUS.ms&&MS===BUS.ms&&MS.stage===1){const d=BUS.stops[BUS.i];if(d)pole(d.x+1.4,d.z);}
}
function busMap(cx,to,dpr,big){
  if(G.story<1||(MS&&!big))return;const R2=cx.canvas.width/2,ir=(big?9:6)*dpr,[sx,sy]=to(BUSD.x,BUSD.z);
  if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)return;iconChar(cx,sx,sy,ir,'巴','#2a8cff');
  if(big&&cx.canvas.width/dpr>450){cx.font=`600 ${Math.round(12*dpr)}px ${FONT_ZH}`;cx.textAlign='left';cx.textBaseline='middle';cx.lineWidth=3*dpr;cx.strokeStyle='rgba(0,0,0,.6)';
    cx.strokeText(BUSD.name,sx+ir+4*dpr,sy);cx.fillStyle='#fff';cx.fillText(BUSD.name,sx+ir+4*dpr,sy);cx.textAlign='center';}
}
HOOKS.ctx.push(busCtx);HOOKS.step.push(busStep);HOOKS.draw.push(busDraw);HOOKS.map.push(busMap);
HOOKS.reset.push(()=>{if(BUS.ms){busClear();}});
Object.assign(HOOKS.ib,{BUS,BUSR,BUSD,busStart});
