// ================= vehicle activities: 外卖 (food delivery on a moto) and 急救 (ambulance) =================
// Both run as a side mission (MS with k 'food' / 'amb'), so the HUD objective, timer, route and target beam just work;
// the existing jobTick only counts the timer down for them and ends them with endMission() when it runs out.
// Levels, best streaks and totals live in kv('acts').
MODELS.ambulance=Object.assign({},MODELS.van,{max:40,acc:7,brk:10,grip:9.5,amb:1});
const ACTS={food:{lv:1,best:0,total:0},amb:{lv:1,best:0,total:0}};
{const s=kv('acts');if(s&&typeof s==='object')for(const k in ACTS)if(s[k])for(const f of ['lv','best','total'])if(typeof s[k][f]==='number')ACTS[k][f]=Math.max(f==='lv'?1:0,Math.floor(s[k][f]));}
function actSave(){kvSet('acts',ACTS);}
function freeSpot(x,z,r){for(let d=0;d<8;d+=0.5)for(let a=0;a<6.28;a+=0.4){const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(!pointBlocked(px,pz,r))return {x:px,z:pz};if(d===0)break;}return {x,z};}

// ---- places: the 饭点到外卖 station (its brand is on the billboards already) and 铁湾中心医院 ----
const FOOD={...sidePt(6,5,2),name:'饭点到外卖',c3:C3(0x1aa0e8),moto:C3(0x1aa0e8)};
FOOD.spot={x:FOOD.x-6,z:FOOD.z+0.4,h:HPI,model:'moto'};SPOTS.push(FOOD.spot);
{const kx=FOOD.x,kz=FOOD.z+2.5,body=C3(0xf2f4f6),top=C3(0x1a7fc0);
  xbox([[kx,0.15+1.2,kz,0,2.8,2.4,2.8,0,...body,M.PLAIN],[kx,2.65,kz,0,3.2,0.2,3.2,0,...top,M.PLAIN],
    [kx,1.5,kz-1.42,0,2.2,0.8,0.05,0,...C3(0x9ed8ff),M.GLASS]],kx,kz,4);
  // the box shader reads the atlas cell from p1, which xbox does not pass: the sign is drawn separately
  FOOD.sign={x:kx,z:kz-1.45};}
const HOSP={x:297.5,z:439.6,name:'铁湾中心医院',c3:C3(0xff5d6a)};
{const q=freeSpot(HOSP.x,HOSP.z,1.3);HOSP.x=q.x;HOSP.z=q.z;}
HOSP.spot={x:HOSP.x,z:HOSP.z,h:HPI,model:'ambulance'};SPOTS.push(HOSP.spot);
// the red cross: on the facade of the building behind the bay, lit at night
{let f=null,bd=1e9;for(const b of FOOT){if(HOSP.x<b[0]-2||HOSP.x>b[2]+2||b[3]>HOSP.z||HOSP.z-b[3]>8)continue;const d=HOSP.z-b[3];if(d<bd){bd=d;f=b;}}
  const fz=f?f[3]+0.15:HOSP.z-3,fx=f?clamp(HOSP.x,f[0]+2.5,f[2]-2.5):HOSP.x,red=C3(0xe8202a),wh=C3(0xf6f6f2);
  HOSP.cross={x:fx,z:fz};
  xbox([[fx,7.2,fz+0.1,0,3.6,3.6,0.2,0,...wh,M.EMIS],[fx,7.2,fz+0.25,0,1.1,2.8,0.12,0,...red,M.EMIS],[fx,7.2,fz+0.25,0,2.8,1.1,0.12,0,...red,M.EMIS],
    [fx,3.5,fz+1.3,0,7,0.25,2.6,0,...wh,M.PLAIN],[fx,4.2,fz+2.5,0,7,1.2,0.2,0,...red,M.PLAIN],[fx,4.2,fz+2.62,0,6.6,1.0,0.04,0,0.16,0.16,0.18,M.SIGN,0,ATLAS.cells.hosp??0]],fx,fz,8);}
mapPaint(c=>{c.fillStyle='#d85a64';c.fillRect(HOSP.cross.x-6,HOSP.cross.z-9,12,8);});

// ---- running an activity ----
const ACT={ms:null,k:null};
function actBegin(k,title,c3){
  MS={side:true,k,site:{cd:0},stage:0,t:0,timed:false,c3,tip:0,ents:{},title,text:''};ACT.ms=MS;ACT.k=k;ACT.n=0;ACT.cash=0;ACT.hp=null;ACT.away=0;ACT.hitT=0;
  sfx('ok');tip('mission');
}
function actStop(){const k=ACT.k;if(!k)return;
  if(k==='amb'&&ACT.pats)for(const p of ACT.pats){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);}
  ACT.pats=null;ACT.ms=null;ACT.k=null;}
// the activity ended from outside (time ran out, busted, knocked down): tidy up and keep the records
function actGone(){const k=ACT.k,n=ACT.n;actStop();if(n>0)setTimeout(()=>toast(k==='food'?'这一轮送了 '+n+' 单':'这一班救了 '+n+' 人','y'),1200);}
function actFinish(title,sub){banner(title,sub,'y');sfx('ok');const m=MS;MS=null;if(m&&m.ents.car)m.ents.car.mission=false;actStop();save();}
function bumped(dt){const c=player.car;if(!c){ACT.hp=null;return 0;}const d=ACT.hp==null?0:ACT.hp-c.hp;ACT.hp=c.hp;ACT.hitT-=dt;return d;}

// ---- 外卖: a run of orders on the moto, tight timers, the tip shrinks with every knock ----
function startFood(){
  if(MS)return;const A=ACTS.food;actBegin('food','外卖 Lv.'+A.lv,FOOD.c3);
  MS.orders=3+Math.min(A.lv-1,4);MS.stage=0;
  const c=player.car;if(c&&c.m.k==='moto'){MS.ents.car=c;foodOrder();}
  else{let m=cars.find(o=>o.spot===FOOD.spot&&!o.dead);if(!m){m=new Car('moto',FOOD.spot.x,FOOD.spot.z,FOOD.spot.h,'parked');m.col=FOOD.moto;cars.push(m);}
    m.mission=true;MS.ents.car=m;MS.text='骑上门口的外卖摩托';MS.target={x:m.x,z:m.z};
    if(c)toast('外卖要骑摩托车送');}
  banner('饭点到外卖','Lv.'+A.lv+' · 这一轮 '+MS.orders+' 单，撞一下小费就少一点','y');
}
function foodOrder(){
  const A=ACTS.food,pp=player.car||player,d=randDest(pp.x,pp.z,110,290),dist=Math.hypot(d.x-pp.x,d.z-pp.z);
  MS.stage=1;MS.target=MS.order=d;MS.dest=d.name;MS.limit=Math.round(dist/(11.5+A.lv*0.5)+9);MS.t=MS.limit;MS.timed=true;MS.tip=18+A.lv*6;MS.fell=false;
  MS.title='外卖 Lv.'+A.lv+' · 第 '+(ACT.n+1)+'/'+MS.orders+' 单';sfx('blip');
}
function foodTick(dt){
  const c=player.car,m=MS.ents.car;
  if(MS.stage===0){if(m&&!m.dead){MS.target={x:m.x,z:m.z};if(c===m){foodOrder();toast('接单了！','y');}}else{endMission(false,'外卖摩托没了');}return;}
  if(!m||m.dead){endMission(false,'外卖摩托报废了');return;}
  if(c!==m){ACT.away+=dt;if(!MS.fell&&player.state!=='foot'){MS.fell=true;MS.tip=0;toast('摔车了！小费没了','r');}
    MS.text=(MS.fell?'扶起摩托车接着送':'回到摩托车上')+'（'+Math.max(0,Math.ceil(15-ACT.away))+'s）';MS.target={x:m.x,z:m.z};if(ACT.away>15){endMission(false,'外卖撒了一地');}return;}
  if(ACT.away>0)MS.target=MS.order;
  ACT.away=0;const hit=bumped(dt);
  if(hit>2.5&&MS.tip>0){MS.tip=Math.max(0,MS.tip-(hit>8?14:7));if(ACT.hitT<=0){ACT.hitT=1;toast('餐盒撞歪了 · 小费 $'+MS.tip,'r');}}
  MS.text='送到 '+MS.dest+' · 小费 $'+MS.tip;
  const t=MS.target;if(Math.hypot(c.x-t.x,c.z-t.z)<7&&c.spd<5){
    const A=ACTS.food,pay=40+15*A.lv+MS.tip+Math.round(MS.t*2);G.money+=pay;ACT.cash+=pay;ACT.n++;A.total++;A.best=Math.max(A.best,ACT.n);actSave();sfx('coin');
    toast('送达 +$'+pay+(MS.tip?'（小费 $'+MS.tip+'）':''),'y');
    if(ACT.n>=MS.orders){const bonus=150*A.lv;G.money+=bonus;A.lv++;actSave();actFinish('这一轮送完了','Lv.'+A.lv+' · 收入 $'+fmt(ACT.cash+bonus)+'（含奖励 $'+fmt(bonus)+'）');}
    else foodOrder();}
}

// ---- 急救: pick up people lying hurt around the city, bring them to the hospital; more of them each level ----
function startAmb(){
  if(MS)return;const A=ACTS.amb;actBegin('amb','急救 Lv.'+A.lv,HOSP.c3);ACT.pats=[];MS.load=0;
  const c=player.car;
  if(c&&c.m.amb){MS.ents.car=c;ambRound();}
  else{let a=cars.find(o=>o.spot===HOSP.spot&&!o.dead);if(!a){a=new Car('ambulance',HOSP.spot.x,HOSP.spot.z,HOSP.spot.h,'parked');cars.push(a);}
    a.mission=true;MS.ents.car=a;MS.stage=0;MS.text='坐进救护车';MS.target={x:a.x,z:a.z};}
  banner('铁湾中心医院','急救 Lv.'+A.lv+' · 把伤员送回医院，车上最多三人','y');
}
function ambRound(){
  const A=ACTS.amb,n=Math.min(A.lv,5);MS.stage=1;MS.title='急救 Lv.'+A.lv;MS.left=n;MS.saved=0;
  for(let i=0;i<n;i++){const d=randDest(HOSP.x,HOSP.z,90,300),p=new Ped(nearestArea(d.x,d.z),0);
    p.x=d.x;p.z=d.z;p.y=ground(d.x,d.z);p.state='wait';p.mission=true;p.patient=true;p.bp=p.bpT=-HPI;p.h=rnd()*TAU;p.where=d.name;peds.push(p);ACT.pats.push(p);}
  MS.t=35+n*16;MS.limit=MS.t;MS.timed=true;sfx('alert');toast(n+' 位伤员等着救护车','y');
}
function ambTick(dt){
  const c=player.car,a=MS.ents.car;
  if(MS.stage===0){if(a&&!a.dead){MS.target={x:a.x,z:a.z};if(c===a){ambRound();}}else endMission(false,'救护车没了');return;}
  if(!a||a.dead){endMission(false,'救护车报废了');return;}
  if(c!==a){ACT.away+=dt;MS.text='回到救护车上（'+Math.max(0,Math.ceil(10-ACT.away))+'s）';MS.target={x:a.x,z:a.z};
    if(ACT.away>10){const n=ACT.n;if(n>0){actFinish('急救收工','这一班救了 '+n+' 人 · 收入 $'+fmt(ACT.cash));}else endMission(false,'离开了救护车');}return;}
  ACT.away=0;const hit=bumped(dt);
  if(hit>5&&MS.load>0&&ACT.hitT<=0){ACT.hitT=1.5;MS.t=Math.max(1,MS.t-3);toast('病人被颠了一下 -3s','r');}
  const sp=c.spd;
  // pick up: stop next to someone lying on the pavement
  if(MS.load<3)for(const p of ACT.pats){if(p.gone)continue;const d=Math.hypot(p.x-c.x,p.z-c.z);
    if(d<6.5&&sp<3){p.lt=(p.lt||0)+dt;if(p.lt>0.8){p.gone=true;const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);MS.load++;MS.left--;MS.t+=8;sfx('door');toast('伤员上车了（车上 '+MS.load+' 人）+8s','y');}}else p.lt=0;}
  // drop off at the hospital bay
  if(MS.load>0&&Math.hypot(c.x-HOSP.x,c.z-HOSP.z)<9&&sp<4){const A=ACTS.amb,pay=MS.load*(60+30*A.lv)+Math.round(MS.t*3);G.money+=pay;ACT.cash+=pay;ACT.n+=MS.load;MS.saved+=MS.load;A.total+=MS.load;A.best=Math.max(A.best,ACT.n);
    MS.load=0;actSave();sfx('coin');toast('送到医院 +$'+pay,'y');
    if(MS.left<=0){const bonus=200*A.lv;G.money+=bonus;ACT.cash+=bonus;A.lv++;actSave();banner('急救 Lv.'+(A.lv-1)+' 完成','下一级：'+Math.min(A.lv,5)+' 位伤员 · 奖励 +$'+fmt(bonus),'y');sfx('ok');ambRound();return;}}
  // where to next: the nearest one still lying there, or the hospital when the van is full or nobody is left
  let best=null,bd=1e9;if(MS.load<3)for(const p of ACT.pats){if(p.gone)continue;const d=Math.hypot(p.x-c.x,p.z-c.z);if(d<bd){bd=d;best=p;}}
  if(best&&!(MS.load>0&&Math.hypot(HOSP.x-c.x,HOSP.z-c.z)<bd*0.6)){MS.target={x:best.x,z:best.z};MS.text='去接伤员 · '+best.where+(MS.load?' · 车上 '+MS.load+' 人':'');}
  else{MS.target={x:HOSP.x,z:HOSP.z};MS.text=(MS.load>=3?'车满了，':'')+'送回铁湾中心医院 · 车上 '+MS.load+' 人';}
  ACT.siren=(ACT.siren||0)-dt;if(ACT.siren<=0){ACT.siren=1;if(AU.ctx&&G.sound&&AU.ctx.state==='running'){tone('square',960,960,0.42,0.03);tone('square',770,770,0.42,0.03,0.5);}}
}

function actStep(dt){
  // keep the brand colours on the vehicles parked at the two places
  for(const c of cars){if(c.painted)continue;if(c.model==='ambulance'){c.col=C3(0xf4f4f0);c.painted=1;}else if(c.spot===FOOD.spot){c.col=FOOD.moto;c.painted=1;}}
  if(!ACT.ms)return;
  if(MS!==ACT.ms){actGone();return;}
  if(ACT.k==='food')foodTick(dt);else if(ACT.k==='amb')ambTick(dt);
}
function actCtx(pp){
  if(MS||G.story<1)return null;const c=player.car;
  if(Math.hypot(pp.x-FOOD.x,pp.z-FOOD.z)<6&&(!c||c.m.k==='moto'))return {label:'饭点到外卖：接单',fn:startFood};
  if(c&&c.m.amb&&!c.dead&&!REPAIRS.some(r=>Math.hypot(pp.x-r.x,pp.z-r.z)<7))return {label:'急救出车',fn:startAmb};
  if(!c&&Math.hypot(pp.x-HOSP.x,pp.z-HOSP.z)<6)return {label:'铁湾中心医院：急救出车',fn:startAmb};
  return null;
}
const AMB_RED=[0.86,0.1,0.12],AMB_R1=[1,0.12,0.1],AMB_R0=[0.45,0.08,0.08],AMB_B1=[0.2,0.4,1],AMB_B0=[0.08,0.12,0.4];
function actDraw(){
  if(G.state==='title')return;const t=G.simT;
  if(!MS&&G.story>=1){marker(FOOD.x,FOOD.z,[0.1,0.63,0.91]);if(!player.car)marker(HOSP.x,HOSP.z,[1,0.36,0.42]);}
  {const s=FOOD.sign,dx=s.x-cam.x,dz=s.z-cam.z;if(dx*dx+dz*dz<160*160&&sphereIn(FR,s.x,3.4,s.z,2))BO.push(s.x,3.4,s.z,PI,3.4,0.85,0.22,0,0.13,0.13,0.15,M.SIGN,0,ATLAS.cells.ad_food??0);}
  {const s=HOSP.cross,dx=s.x-cam.x,dz=s.z-cam.z;if(ENV.nt>0.2&&dx*dx+dz*dz<300*300)BG.push(s.x,7.2,s.z+0.6,0,7,7,3,0,0.8*ENV.nt,0.12*ENV.nt,0.14*ENV.nt,M.GLOW);}
  if(ACT.k==='amb'&&ACT.pats)for(const p of ACT.pats){if(p.gone)continue;const dx=p.x-cam.x,dz=p.z-cam.z;if(dx*dx+dz*dz>200*200)continue;const y=p.y+2.2+Math.sin(t*3)*0.15;
    BO.push(p.x,y,p.z,t*1.5,0.22,0.8,0.22,0,1,0.16,0.18,M.EMIS);BO.push(p.x,y,p.z,t*1.5,0.8,0.22,0.22,0,1,0.16,0.18,M.EMIS);BG.push(p.x,y,p.z,0,2.4,2.4,2.4,0,0.5,0.08,0.08,M.GLOW);}
  // ambulance details: red stripes, crosses, a light bar that flashes on a call
  for(const c of cars){if(!c.m.amb||c.dead)continue;const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz>90*90||!sphereIn(FR,c.x,1.5,c.z,4))continue;
    const m=c.m,h=c.h,X=c.x,Y=c.y+c.hy,Z=c.z,bp=c.bp,br=c.br,red=AMB_RED;
    const B=(lx,ly,lz,sx,sy,sz,cc,mat)=>{const r=rotP(lx,ly,lz,h,bp,br);BO.push(X+r[0],Y+r[1],Z+r[2],h,sx,sy,sz,bp,cc[0],cc[1],cc[2],mat,br);};
    for(const s of [-1,1]){B(s*(m.w/2+0.012),1.05,0,0.02,0.26,m.l*0.96,red,M.PLAIN);B(s*(m.w/2+0.015),1.65,-m.l*0.22,0.02,0.62,0.2,red,M.PLAIN);B(s*(m.w/2+0.015),1.65,-m.l*0.22,0.02,0.2,0.62,red,M.PLAIN);}
    B(0,1.6,-m.l/2-0.012,0.62,0.2,0.02,red,M.PLAIN);B(0,1.6,-m.l/2-0.012,0.2,0.62,0.02,red,M.PLAIN);
    const on=ACT.k==='amb'&&c===MS.ents.car&&c.driver,f=(t*6)%2<1;
    B(0.36,2.42,m.l*0.3,0.6,0.16,0.3,on&&f?AMB_R1:AMB_R0,on&&f?M.EMIS:M.PLAIN);B(-0.36,2.42,m.l*0.3,0.6,0.16,0.3,on&&!f?AMB_B1:AMB_B0,on&&!f?M.EMIS:M.PLAIN);
    if(on){const r=rotP(f?0.36:-0.36,2.7,m.l*0.3,h,bp,br),gc=f?AMB_R1:AMB_B1;BG.push(X+r[0],Y+r[1],Z+r[2],0,4.5,4.5,4.5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}}
}
function actMap(c,to,dpr,big){
  if(G.story<1)return;const R2=c.canvas.width/2,ir=(big?10:7)*dpr;
  const icon=(x,z,ch,fill,name)=>{const [sx,sy]=to(x,z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)return;iconChar(c,sx,sy,ir,ch,fill);
    if(big&&name){c.font=`600 ${Math.round(12*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(name,sx+ir+4*dpr,sy);c.fillStyle='#fff';c.fillText(name,sx+ir+4*dpr,sy);c.textAlign='center';}};
  const wide=big&&c.canvas.width/dpr>450;  // a phone-sized big map has no room for long names
  if(big||!MS){icon(FOOD.x,FOOD.z,'外','#1aa0e8',wide?'饭点到外卖':null);icon(HOSP.x,HOSP.z,'医','#ff5d6a',wide?'铁湾中心医院':'医院');}
  if(ACT.k==='amb'&&ACT.pats)for(const p of ACT.pats){if(p.gone)continue;const [sx,sy]=to(p.x,p.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-4*dpr)continue;
    c.fillStyle='#ff3b45';c.fillRect(sx-4*dpr,sy-1.3*dpr,8*dpr,2.6*dpr);c.fillRect(sx-1.3*dpr,sy-4*dpr,2.6*dpr,8*dpr);}
}
// startGame() drops every parked car the title screen spawned but left their spots marked as taken, so those spots
// (these two, the lot by downtown...) stayed empty for good; respawnAtSafe() runs right after, and so does this
function spotsFree(){for(const s of SPOTS)if(s.car&&cars.indexOf(s.car)<0){s.car=null;s.tried=false;}}
HOOKS.step.push(actStep);HOOKS.ctx.push(actCtx);HOOKS.draw.push(actDraw);HOOKS.map.push(actMap);HOOKS.reset.push(()=>{if(ACT.ms&&MS===ACT.ms)MS=null;actStop();spotsFree();});
HOOKS.ib.ACTS=ACTS;HOOKS.ib.ACT=ACT;HOOKS.ib.FOOD=FOOD;HOOKS.ib.HOSP=HOSP;HOOKS.ib.startFood=startFood;HOOKS.ib.startAmb=startAmb;
