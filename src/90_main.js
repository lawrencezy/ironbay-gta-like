// ================= main: rules, simulation step, rendering, boot =================
const HOUR_SEC=25,SAVE_KEY='ironbay.save.v2';
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({v:2,money:G.money,stats:G.stats,qi:PERF.auto?PERF.uq:G.qi,sound:G.sound,music:G.music,drive:G.drive,camSens:G.camSens,showFps:G.showFps,tips:G.tips,story:G.story,camMode:G.camMode,radio:RADIO.st,up:G.up,photos:G.photos,paint:G.paint,arms:G.arms,wi:G.wi,armor:Math.round(G.armor)}));}catch(e){}}
function load(){try{let s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(!s){const o=JSON.parse(localStorage.getItem('ironbay.save.v1')||'null');if(o)s={money:o.money,stats:o.stats,qi:o.qi,sound:o.sound};}
  if(!s)return false;
  G.money=+s.money||0;if(s.stats&&typeof s.stats==='object')for(const k in G.stats)if(typeof s.stats[k]==='number')G.stats[k]=s.stats[k];
  if(s.qi>=0&&s.qi<=2)G.qi=s.qi;if(s.sound!=null)G.sound=!!s.sound;if(typeof s.music==='number')G.music=clamp(s.music,0,1);
  if(s.drive==='pedal'||s.drive==='stick')G.drive=s.drive;if(typeof s.camSens==='number')G.camSens=clamp(s.camSens,0.3,2);G.showFps=!!s.showFps;
  if(s.tips&&typeof s.tips==='object')G.tips=s.tips;if(s.story>=0&&s.story<=STORY.length)G.story=s.story|0;if(s.camMode>=0&&s.camMode<4)G.camMode=s.camMode|0;
  if(s.radio>=0&&s.radio<=STATIONS.length)RADIO.st=s.radio|0;
  if(s.up&&typeof s.up==='object')for(const k in G.up)G.up[k]=clamp((s.up[k]|0),0,3);
  if(s.photos&&typeof s.photos==='object')for(const k in s.photos)if(+k>=0&&+k<PHOTOS.length)G.photos[k]=1;
  if(s.paint>=0&&s.paint<PAINTS.length)G.paint=s.paint|0;
  if(s.arms&&typeof s.arms==='object')for(const k of WORDER)if(k!=='fist'&&s.arms[k]){const W=WEAPONS[k];G.arms[k]={mag:clamp(s.arms[k].mag|0,0,W.mag),ammo:clamp(s.arms[k].ammo|0,0,999)};}
  if(WORDER.includes(s.wi)&&gunOwned(s.wi))G.wi=s.wi;if(typeof s.armor==='number')G.armor=clamp(s.armor,0,100);return true;}catch(e){return false;}}

// ---------- impacts, damage, heat ----------
function onImpact(c,sp,x,z,other){
  if(sp<2.5)return;
  if(sp>4)fxp('spark',x,c.y+0.6,z,c.vx,c.vz);
  if(c.hitCd<=0){c.hitCd=0.25;if(c===player.car||other===player.car||distTo(x,z)<40)sfx(sp>9?'crash':'thud',Math.min(1,sp/18));}
  const dmg=Math.max(0,sp-3.5)*(c.mode==='police'?1.1:1.5)*(c.mine?1-0.12*G.up.arm:1);
  if(dmg>0&&!c.dead){carDent(c,dmg,x,z);/* cars */c.hp-=dmg;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
  if(other===player.car)c.byPlayer=G.simT;
  if(c===player.car){
    cam.shake=Math.min(0.8,cam.shake+sp*0.03);
    if(MS&&MS.side&&MS.k==='taxi'&&MS.stage===1&&sp>7){MS.tip=Math.max(0,MS.tip-30);if(G.simT-(MS.gripe||0)>3){MS.gripe=G.simT;toast(pick(['乘客：慢点开！','乘客：我还想活着下车！','乘客：小费没了啊！']));}}
    if(other&&other.mode==='police'&&sp>4){if(c.spd+2>other.spd)addHeat(0.5);}else if(other&&sp>12&&other.driver&&!other.mission)addHeat(0.2); /* combat: a police car ramming you is not your crime */
    if(c.m.k==='moto'&&sp>9&&!c.air){ejectPlayer();hurtPlayer(Math.min(40,(sp-9)*4));}
  }
}
function onLand(c,imp){
  if(imp>3)fxp('dust',c.x,c.y,c.z);
  if(imp>6){sfx('land',Math.min(1,imp/14));if(c===player.car)cam.shake=Math.min(1,cam.shake+imp*0.04);}
  if(imp>12&&!c.dead){c.hp-=(imp-12)*4;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
  if(c===player.car&&c.airT>0.7){const cash=Math.round(c.airT*120);G.money+=cash;G.stats.jumps++;toast('飞跃 '+c.airT.toFixed(1)+' 秒 +$'+cash,'y');sfx('jump');}
  if(c.m.k==='moto'&&c===player.car&&imp>11){ejectPlayer();hurtPlayer(15);}
}
function explode(c){
  if(c.dead)return;c.dead=true;c.hp=0;c.deadT=0;c.nitroOn=false;c.col=C3(0x2a2624);c.boomT=0;
  const wasDriven=c.driver;c.driver=false;if(c.mode==='traffic'||c.mode==='ai')c.mode='dyn';if(c.mode==='police'){c.chase=false;c.block=false;}
  fxp('boom',c.x,c.y,c.z);sfx('boom');
  const d=distTo(c.x,c.z);if(d<70)cam.shake=Math.min(1.6,cam.shake+1.3*(1-d/70));
  for(const o of cars){if(o===c||o.dead)continue;const dd=Math.hypot(o.x-c.x,o.z-c.z);if(dd<7.5){const k=1-dd/7.5,nx=(o.x-c.x)/(dd||1),nz=(o.z-c.z)/(dd||1);
    if(o.mode==='traffic')toDyn(o);o.vx+=nx*11*k;o.vz+=nz*11*k;o.av+=(rnd()-0.5)*3*k;o.hp-=48*k;if(o.hp<=0&&!o.boomT)o.boomT=0.3+rnd()*0.4;}}
  for(const p of peds){const dd=Math.hypot(p.x-c.x,p.z-c.z);if(dd<6&&p.state!=='down')knock(p,{vx:(p.x-c.x)*3,vz:(p.z-c.z)*3,spd:10},false);}
  if(player.car===c){ejectPlayer();hurtPlayer(35);}
  else if(!player.car&&player.state==='foot'){const dd=Math.hypot(player.x-c.x,player.z-c.z);if(dd<6){knock(player,{vx:(player.x-c.x)*3,vz:(player.z-c.z)*3,spd:10},true);hurtPlayer(40*(1-dd/6));}}
  if(c===player.car||(c.byPlayer&&G.simT-c.byPlayer<4))addHeat(wasDriven&&!c.mission?1:0.4);
}
function heatLevel(){return Math.floor(G.heat+1e-6);}
function addHeat(v){
  if(G.state!=='play')return;const b=heatLevel();G.heat=Math.min(5,G.heat+v);G.seenT=0;
  G.knownT=Math.max(G.knownT||0,5+heatLevel()*1.5); // a crime is reported: for a while the police know where you are
  if(heatLevel()>b){sfx('alert');toast(heatLevel()>=3?'警方加派人手了！':'警方盯上你了','r');tip('heat');}
}
function hurtPlayer(d){if(G.state!=='play')return;if(G.armor>0){const a=Math.min(G.armor,d*0.85);G.armor-=a;d-=a;}player.hp-=d;player.hurtT=0.6;player.lastHurt=G.simT;if(player.hp<=0){player.hp=0;downed();}}

// ---------- the player ----------
function playerDown(dt){
  const p=player;p.vy-=18*dt;p.yo+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
  if(p.yo<=0){p.yo=0;p.vy=0;const f=Math.exp(-5*dt);p.vx*=f;p.vz*=f;}
  if(p.state==='down')p.bp+=(p.bpT-p.bp)*Math.min(1,dt*9);else p.bp*=Math.exp(-8*dt);
  pushOut(p,0.35);p.t-=dt;
  if(p.t<=0){if(p.state==='down'){p.state='getup';p.t=0.6;}else{p.state='foot';p.bp=0;p.air=false;}}
  p.y=ground(p.x,p.z)+p.yo;p.amp*=0.9;
}
function playerJump(){const p=player;if(p.state!=='foot'||p.air)return;p.air=true;p.vy=5.6;}
function playerFoot(dt){
  const p=player;if(p.state!=='foot'){playerDown(dt);return;}
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),rx=-fz,rz=fx;
  const mx=fx*inp.y+rx*inp.x,mz=fz*inp.y+rz*inp.x,mag=Math.min(1,Math.hypot(inp.x,inp.y));
  const stick=joy.id!==null,spd=mag<0.05?0:inp.boost?7.2:(stick&&mag>0.9)?5.4:stick?lerp(1.5,3.5,mag/0.9):3.5;
  if(p.aimT>0&&GUNST.lock)p.h=dampAng(p.h,Math.atan2(GUNST.lock.x-p.x,GUNST.lock.z-p.z),14,dt);else if(p.aimT>0)p.h=dampAng(p.h,cam.yaw,10,dt);else if(mag>0.08)p.h=dampAng(p.h,Math.atan2(mx,mz),12,dt);
  const ml=Math.hypot(mx,mz)||1,k=Math.min(1,dt*(p.air?2.5:10));
  p.vx+=(mx/ml*spd-p.vx)*k;p.vz+=(mz/ml*spd-p.vz)*k;
  p.x+=p.vx*dt;p.z+=p.vz*dt;
  const g=ground(p.x,p.z);
  if(p.air){p.vy-=20*dt;p.y+=p.vy*dt;if(p.y<=g){p.y=g;p.air=false;p.vy=0;}}else{if(g<p.y-0.4){p.air=true;p.vy=0;}else p.y=g;}
  pushOut(p,0.4);
  for(const c of cars){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>60)continue;const n=circles(c,CA);
    for(let i=0;i<n;i++){const q=CA[i],ex=p.x-q[0],ez=p.z-q[1],rs=q[2]+0.4,d2=ex*ex+ez*ez;if(d2<rs*rs){const d=Math.sqrt(d2)||1e-3;p.x+=ex/d*(rs-d);p.z+=ez/d*(rs-d);}}}
  const sp=Math.hypot(p.vx,p.vz);p.ph+=sp*dt*(sp>5?2.1:2.7);p.amp=clamp(sp/3.5,0,1)*0.65;p.run=sp>5?1:0;
  if(p.hp<100&&G.simT-(p.lastHurt||0)>6)p.hp=Math.min(100,p.hp+dt*4);
}
function driveInput(){
  const c=player.car;if(c.dead){c.gas=0;c.brake=1;c.nitroOn=false;return;}
  if(G.freeze){c.gas=0;c.brake=1;c.steerIn=0;c.hb=false;c.nitroOn=false;return;}
  c.gas=inp.gas;c.brake=inp.brk;c.hb=inp.hb;
  let st=inp.x;if(joy.id!==null)st=Math.sign(st)*Math.pow(Math.abs(st),1.25);c.steerIn=st;
  const want=inp.boost&&G.nitro>0.03&&(c.vfs||0)>3;if(want&&!c.nitroOn)sfx('nitro');c.nitroOn=want;
}
function nearestCar(){let best=null,bd=1e9;for(const c of cars){if(c.dead||c===player.car||(c.mode==='police'&&!c.block&&c.driver)||c.mode==='ai'||Math.abs(c.y-player.y)>1.5)continue;
  const dx=player.x-c.x,dz=player.z-c.z,fx=Math.sin(c.h),fz=Math.cos(c.h),lz=Math.abs(dx*fx+dz*fz)-c.m.l/2,lx=Math.abs(dx*fz-dz*fx)-c.m.w/2,d=Math.hypot(Math.max(0,lz),Math.max(0,lx));
  const pr=d-(c.mission||c.mine?1.2:0);if(d<2.5&&pr<bd){bd=pr;best=c;}}return best;}
function nearestArea(x,z){let best=AREAS[0],bd=1e9;for(const a of AREAS){const d=(clamp(x,a.x0,a.x1)-x)**2+(clamp(z,a.z0,a.z1)-z)**2;if(d<bd){bd=d;best=a;}}return best;}
function spawnPedAt(x,z,flee){const p=new Ped(nearestArea(x,z),0);p.x=x;p.z=z;if(flee){p.state='flee';p.t=2.5;const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz)||1;p.fx=dx/d;p.fz=dz/d;}else p.state='ret';peds.push(p);return p;}
function enterCar(c){
  if(c.mode==='traffic'||(c.mode==='dyn'&&c.driver)||(c.mode==='police'&&c.driver)){
    const fx=Math.sin(c.h),fz=Math.cos(c.h);spawnPedAt(c.x+fz*(c.m.w/2+0.9),c.z-fx*(c.m.w/2+0.9),true);
    c.vx*=0.2;c.vz*=0.2;G.stats.stolen++;toast(c.model==='police'?'你抢了警车！':'车主报警了','r');addHeat(c.model==='police'?1.2:0.6);}
  else if(c.model==='police'&&!c.mission)addHeat(1);
  c.mode='player';c.driver=true;c.hb=false;c.gas=0;c.brake=0;c.steerIn=0;c.nitroOn=false;c.av=0;c.chase=false;c.block=false;c.siren=false;
  if(c.spot){c.spot.car=null;c.spot.used=true;c.spot=null;}
  player.car=c;player.vx=player.vz=0;sfx('door');cam.dragT=0;tip('drive');
  if(MS&&MS.side&&MS.k==='heist'&&c===MS.ents.car&&MS.stage===0)heistGrab();
  if(AU.ctx&&RADIO.st<STATIONS.length)setTimeout(showRadio,700);
}
function exitCar(force){
  const c=player.car;if(!c)return;
  if(!force&&c.spd>8){toast('先减速再下车');return;}
  c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.hb=true;c.nitroOn=false;c.steerIn=0;
  const fx=Math.sin(c.h),fz=Math.cos(c.h),k=c.m.w/2+0.75;
  // Use the same vehicle clearance as playerFoot so a neighbour won't shove us on exit.
  function blocked(x,z){
    if(pointBlocked(x,z,0.45))return true;
    for(const other of cars){
      if(other===c||(x-other.x)**2+(z-other.z)**2>60)continue;
      const n=circles(other,CA);
      for(let i=0;i<n;i++){
        const q=CA[i];
        if((x-q[0])**2+(z-q[1])**2<(q[2]+0.4)**2)return true;
      }
    }
    return false;
  }
  let px=c.x+fz*k,pz=c.z-fx*k;
  if(blocked(px,pz)){px=c.x-fz*k;pz=c.z+fx*k;}
  if(blocked(px,pz)){px=c.x-fx*(c.m.l/2+0.8);pz=c.z-fz*(c.m.l/2+0.8);}
  player.x=px;player.z=pz;player.h=c.h;player.vx=c.vx*0.3;player.vz=c.vz*0.3;player.y=Math.max(ground(px,pz),c.y);player.air=player.y>ground(px,pz)+0.3;player.vy=0;player.state='foot';player.car=null;sfx('door');
}
function ejectPlayer(){if(!player.car)return;const c=player.car;exitCar(true);knock(player,{vx:c.vx*0.6+(rnd()-0.5)*6,vz:c.vz*0.6+(rnd()-0.5)*6,spd:6},true);}

// ---------- police: escape by leaving the search area unseen ----------
function policeTick(dt){
  const lvl=heatLevel(),pp=player.car||player;
  const chasing=cars.filter(c=>c.mode==='police'&&c.chase&&!c.dead);
  const units=cars.filter(c=>c.mode==='police'&&!c.dead&&(c.chase||c.empty)).length;
  if(lvl>0){G.polSpawnT-=dt;const want=[0,1,2,3,5,7][lvl];if(units<want&&G.polSpawnT<=0){if(spawnPolice(G.seenT<0.5))G.polSpawnT=lvl>=3?2:3.5;}}
  let seen=false;for(const c of chasing){const d=Math.hypot(c.x-pp.x,c.z-pp.z);if(d<16||(d<75&&c.losOK))seen=true;}
  for(const c of cars)if(c.mode==='police'&&c.block&&Math.hypot(c.x-pp.x,c.z-pp.z)<30)seen=true;
  if(HELI.on&&HELI.sees)seen=true;
  for(const q of peds)if(q.team==='cop'&&!q.ko&&q.state!=='ret'){const d=Math.hypot(q.x-pp.x,q.z-pp.z);if(d<12||(d<45&&q.los))seen=true;}
  if(G.knownT>0){G.knownT-=dt;seen=true;}
  if(lvl>0){
    G.searchR=40+lvl*14;
    if(seen||!G.lastSeen){G.seenT=0;G.lastSeen={x:pp.x,z:pp.z};G.evT=Math.max(0,(G.evT||0)-dt*2);G.evadeOut=false;}
    else{G.seenT+=dt;G.evadeOut=Math.hypot(pp.x-G.lastSeen.x,pp.z-G.lastSeen.z)>G.searchR;if(G.evadeOut)G.evT=(G.evT||0)+dt;}
    const need=4+lvl*1.6;G.evade=clamp((G.evT||0)/need,0,1);
    if((G.evT||0)>need){G.heat=lvl-1;G.evT=0;G.lastSeen={x:pp.x,z:pp.z};G.seenT=1;
      if(heatLevel()===0){toast('甩掉警察了！','y');sfx('ok');G.stats.escaped++;for(const c of chasing){c.chase=false;c.leave=[ri(0,N),ri(0,N)];}G.lastSeen=null;}
      else toast('警戒降低了','y');}
  }else{G.heat=Math.max(0,G.heat-dt*0.03);G.evade=0;G.lastSeen=null;G.evT=0;G.seenT=0;G.knownT=0;}
  const ps=player.car?player.car.spd:Math.hypot(player.vx,player.vz);let close=false;const br=player.car?10.5:14;
  for(const c of chasing)if(Math.hypot(c.x-pp.x,c.z-pp.z)<br&&c.spd<5)close=true;
  // Include full-height fences (like the 2.6 m site wall) when checking an officer's reach.
  for(const q of peds)if(q.team==='cop'&&!q.ko&&q.state==='fight'&&Math.hypot(q.x-pp.x,q.z-pp.z)<(player.car?4:2.6)
    &&losExact(q.x,q.z,pp.x,pp.z,2))close=true;
  if(lvl>0&&close&&ps<2.6)G.bustT+=dt;else G.bustT=Math.max(0,G.bustT-dt*1.5);
  if(G.bustT>2.6)busted();
}

// ---------- world population ----------
let spawnT=0;
function spawnTraffic(pp){
  const [pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<10;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),di=ri(0,3);if(!inGrid(k+DIRS[di][0],m+DIRS[di][1]))continue;
    const s=rnd()*(P-R),q=piecePos(edgePiece(k,m,di),s),x=q[0],z=q[1],h=q[2],d=Math.hypot(x-pp.x,z-pp.z);
    if(d<60||d>185)continue;if(d<135&&inView(x,z)&&G.state!=='title')continue;if(carNear(x,z,10))continue;
    const c=new Car(trafficModelAt(x,z)/* cars */,x,z,h,'traffic');trafficInit(c,k,m,di,s);cars.push(c);return c;}
  return null;
}
function spawnPed(pp,near){
  for(let t=0;t<6;t++){const a=pick(near),s=rnd()*2*((a.x1-a.x0)+(a.z1-a.z0)),q=areaPos(a,s),d=Math.hypot(q[0]-pp.x,q[1]-pp.z);
    if(d<30||d>125)continue;if(d<80&&inView(q[0],q[1])&&G.state!=='title')continue;peds.push(new Ped(a,s));return;}
}
function spawner(){
  const pp=refPoint();
  for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(c===player.car||c.mission||c.mine)continue;const d=Math.hypot(c.x-pp.x,c.z-pp.z);let rm;
    if(c.mode==='traffic')rm=d>215||(c.blocked>12&&d>45&&!inView(c.x,c.z));
    else if(c.mode==='police')rm=(d>(c.chase?260:130)&&!inView(c.x,c.z))||(c.dead&&d>120)||(c.block&&d>200);
    else if(c.spot)rm=d>235;
    else rm=(d>(c.dead?140:230)&&!inView(c.x,c.z))||d>330||(c.sunk&&c.sunkT>6);
    if(rm){if(c.spot)c.spot.car=null;cars.splice(i,1);}}
  let nt=0;for(const c of cars)if(c.mode==='traffic')nt++;
  for(let n=0;n<2&&nt<Q.traffic;n++)if(spawnTraffic(pp))nt++;
  for(const s of SPOTS){const d=Math.hypot(s.x-pp.x,s.z-pp.z);
    if(d<150){if(!s.tried){s.tried=true;if(!s.used&&!s.car&&(s.model||rnd()<0.6)&&!carNear(s.x,s.z,3)){const c=new Car(s.model||parkModelAt(s.x,s.z)/* cars */,s.x,s.z,s.h,'parked');c.spot=s;s.car=c;cars.push(c);}}}
    else if(d>240){s.tried=false;s.used=false;}}
  for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(!p.mission&&Math.hypot(p.x-pp.x,p.z-pp.z)>150)peds.splice(i,1);}
  if(peds.length<Q.peds){const near=AREAS.filter(a=>Math.hypot(clamp(pp.x,a.x0,a.x1)-pp.x,clamp(pp.z,a.z0,a.z1)-pp.z)<120);if(near.length)for(let n=0;n<3&&peds.length<Q.peds;n++)spawnPed(pp,near);}
  propsRestore(pp);
  for(const p of peds){if(p.state!=='walk'&&p.state!=='idle'&&p.state!=='ret')continue;
    for(const c of cars){const sp=c.spd;if(sp<7||c.mode==='traffic')continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>110)continue;
      const along=(dx*c.vx+dz*c.vz)/sp;if(along<0)continue;const lat=Math.abs(dx*c.vz-dz*c.vx)/sp;if(lat<3.2){scare(p,c.x,c.z,c.vx,c.vz);break;}}}
}
function carHitsPeople(){
  for(const c of cars){const sp=c.spd;if(sp<2.2||c.air&&c.y>2)continue;const fx=Math.sin(c.h),fz=Math.cos(c.h),hl=c.m.l*0.5+0.35,hw=c.m.w*0.5+0.35,r2=hl*hl+hw*hw;
    for(const p of peds){if(p.hitCd>0||p.state==='wait')continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>r2)continue;
      const lz=dx*fx+dz*fz,lx=dx*fz-dz*fx;if(Math.abs(lz)<hl&&Math.abs(lx)<hw&&p.yo<1){knock(p,c,false);sfx('thud',0.7);
        if(c===player.car){addHeat(1);c.vx*=0.94;c.vz*=0.94;}}}
    if(!player.car&&player.state==='foot'&&sp>4&&G.state==='play'&&!player.air){const dx=player.x-c.x,dz=player.z-c.z,lz=dx*fx+dz*fz,lx=dx*fz-dz*fx;
      if(Math.abs(lz)<hl&&Math.abs(lx)<hw){knock(player,c,true);hurtPlayer(sp*2.2);sfx('thud');cam.shake=0.6;}}}
}
function carEffects(c,dt){
  if(c.dead){c.deadT+=dt;if(c.deadT<9&&rnd()<dt*20)fxp('fire',c.x,c.y+1,c.z);if(c.deadT<20&&rnd()<dt*5)fxp('smoke',c.x,c.y+1.4,c.z);return;}
  const fx=Math.sin(c.h),fz=Math.cos(c.h);
  if(c.hp<40&&rnd()<dt*(c.hp<20?12:5))fxp('smoke',c.x+fx*c.m.l*0.35,c.y+1,c.z+fz*c.m.l*0.35);
  if(c.hp<20&&c.model!=='armored'){if(rnd()<dt*10)fxp('fire',c.x+fx*c.m.l*0.38,c.y+0.9,c.z+fz*c.m.l*0.38);c.burnT=(c.burnT||0)+dt;if(c.burnT>9&&!c.boomT)c.boomT=0.05;}
  if(!c.air&&Math.abs(c.slip)>4.5&&c.spd>8&&rnd()<dt*30)fxp('tire',c.x-fx*c.m.l*0.4,c.y,c.z-fz*c.m.l*0.4);
  if(c.nitroOn&&rnd()<dt*60){const l=c.m.l*0.5+0.3;fxp('nitro',c.x-fx*l+fz*0.45,c.y+0.45,c.z-fz*l-fx*0.45,-fx*6+c.vx*0.8,-fz*6+c.vz*0.8);}
  if(c.mode!=='traffic'&&Math.hypot(c.x-cam.x,c.z-cam.z)<110)skidsFor(c,dt);
  if(c.y<-0.7&&!c.sunk){c.sunk=true;c.sunkT=0;c.dead=true;c.driver=false;fxp('splash',c.x,-1,c.z);sfx('crash',0.8);
    if(c===player.car){exitCar(true);const s=nearestArea(c.x,c.z),q=nearestOnArea(s,c.x,c.z);player.x=q[1];player.z=q[2];player.y=ground(player.x,player.z);hurtPlayer(10);toast('车掉进水里了！','r');}}
  if(c.sunk){c.sunkT+=dt;c.y=Math.max(-4,c.y-dt*0.6);c.vx*=0.95;c.vz*=0.95;}
}
function scoring(dt){
  const c=player.car;if(!c||c.dead){G.drift=0;return;}
  const sl=Math.abs(c.slip),sp=c.spd;
  if(sl>3.8&&sp>9&&!c.air){G.drift+=sl*sp*dt*0.45;G.driftIdle=0;}
  else if(G.drift>0){G.driftIdle+=dt;if(G.driftIdle>0.8){const pts=Math.floor(G.drift);if(pts>=60){const cash=Math.round(pts/6);G.money+=cash;toast('漂移 +$'+cash,'y');sfx('coin');G.stats.drift=Math.max(G.stats.drift,pts);}G.drift=0;}}
  if(sp>16)for(const o of cars){if(o===c||o.dead||o.mode==='parked')continue;const dx=o.x-c.x,dz=o.z-c.z,d2=dx*dx+dz*dz;if(d2>40)continue;
    const d=Math.sqrt(d2)-(c.m.w+o.m.w)*0.5;if(d<1.3&&d>0.15&&(o.nm||0)<G.simT){o.nm=G.simT+4;if(Math.hypot(c.vx-o.vx,c.vz-o.vz)>14){G.money+=20;toast('擦肩而过 +$20','y');sfx('coin');}}}
  G.stats.top=Math.max(G.stats.top,Math.round(sp*3.6));
  const nu=c.mine?G.up.nit:0;if(c.nitroOn){G.nitro=Math.max(0,G.nitro-dt*0.26/(1+0.35*nu));if(G.nitro<=0)c.nitroOn=false;}else G.nitro=Math.min(1,G.nitro+dt*0.06*(1+0.5*nu));
  for(const r of RAMPS)if(Math.hypot(r.x-c.x,r.z-c.z)<30){tip('jump');break;}
}

// ---------- states ----------
function storyFailLater(why){if(!MS)return;if(MS.story){G.failAfter={title:MS.def.title,why};clearMissionEnts();MS=null;}else endMission(false,why);}
function busted(){if(G.state!=='play')return;$('toasts').textContent='';storyFailLater('被捕了');G.state='busted';G.overT=3.4;const fine=Math.min(G.money,Math.round(G.money*0.1)+100);G.money-=fine;
  if(player.car){player.car.gas=0;player.car.nitroOn=false;}banner('被捕了','罚款 $'+fmt(fine),'bad');sfx('fail');}
function downed(){if(G.state!=='play')return;$('toasts').textContent='';storyFailLater('你倒下了');G.state='downed';G.overT=3.4;const fee=Math.min(G.money,Math.round(G.money*0.08)+80);G.money-=fee;
  banner('你倒下了','医药费 $'+fmt(fee),'bad');sfx('fail');}
function spawnPersonalCar(){
  for(let i=cars.length-1;i>=0;i--)if(cars[i].mine||Math.hypot(cars[i].x-SAFE.carX,cars[i].z-SAFE.carZ)<3)cars.splice(i,1);
  const c=new Car(GAR.model,SAFE.carX,SAFE.carZ,SAFE.carH,'parked');c.mine=true;   /* the car in the 车库 (66_q18_garage.js) */
  if(G.paint!=null&&G.paint>=0||!GAR.col){c.paintI=G.paint??0;c.col=C3(PAINTS[c.paintI]);}else c.col=GAR.col.slice();applyUpgrades(c);c.hp=c.hpMax;cars.push(c);
}
function respawnAtSafe(){
  for(const f of HOOKS.reset)f();
  for(let i=cars.length-1;i>=0;i--)if(cars[i].mode==='police')cars.splice(i,1);
  for(let i=peds.length-1;i>=0;i--)if(peds[i].team==='cop')peds.splice(i,1);TRACERS.length=0;GUNST.reload=0;GUNST.lock=null;
  G.heat=0;G.bustT=0;G.seenT=0;G.evade=0;G.lastSeen=null;G.evT=0;G.knownT=0;HELI.on=false;
  if(player.car){player.car.mode='parked';player.car.driver=false;player.car.gas=0;}
  Object.assign(player,{state:'foot',hp:100,bp:0,yo:0,vy:0,car:null,vx:0,vz:0,x:SAFE.sx,z:SAFE.sz,h:PI,air:false});player.y=ground(player.x,player.z);
  if(!cars.some(c=>c.mine&&!c.dead&&Math.hypot(c.x-SAFE.carX,c.z-SAFE.carZ)<40))spawnPersonalCar();
  cam.yaw=PI-0.35;cam.ptch=0.05;cam.occ=1;cam.dragT=0;
}
let fading=false;
function fadeTo(fn){if(fading)return;fading=true;const f=$('fade');f.classList.add('on');setTimeout(()=>{fn();f.classList.remove('on');fading=false;},380);}

// ---------- simulation step ----------
function step(dt){
  G.simT+=dt;if(G.state==='play')G.hour=(G.hour+dt/HOUR_SEC)%24;
  const playing=G.state==='play';POL_MUL=0.92+0.05*heatLevel();
  G.freeze=!!(MS&&MS.story&&MS.countdown>0);
  if(playing){if(player.car)driveInput();else playerFoot(dt);}
  else if(G.state!=='title'){if(!player.car&&player.state!=='foot')playerDown(dt);if(player.car){player.car.gas=0;player.car.brake=1;}}
  for(const c of cars){
    if(c.mode==='traffic')trafficUpdate(c,dt,G.simT);
    else{if(c.mode==='police')policeAI(c,dt);else if(c.mode==='dyn')dynAI(c,dt);else if(c.mode==='ai'){if(c.hold){c.gas=0;c.brake=1;}else aiDrive(c,dt);}
      if(!c.sunk)carDyn(c,dt);}
    if(c.boomT>0){c.boomT-=dt;if(c.boomT<=0)explode(c);}
    carEffects(c,dt);
  }
  for(const c of cars)if(c.mode!=='traffic'&&!c.sunk)carStatic(c);
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)carPair(cars[i],cars[j]);
  carHitsPeople();
  for(const p of peds)pedUpdate(p,dt);
  partsStep(dt);propsStep(dt);
  if(playing){policeTick(dt);heliStep(dt);roadblockStep(dt);missionTick(dt);scoring(dt);weatherStep(dt);photosStep();wpStep();combatStep(dt);for(const f of HOOKS.step)f(dt);}
  punchStep(dt);
  dlgStep(dt);
  if(player.hurtT>0)player.hurtT-=dt;
  if(G.state==='busted'||G.state==='downed'){G.overT-=dt;if(G.overT<=0){G.overT=1e9;fadeTo(()=>{respawnAtSafe();G.state='play';$('banner').className='';if(G.failAfter){const f=G.failAfter;G.failAfter=null;G.state='failed';$('failT').textContent='「'+f.title+'」失败';$('failS').textContent=f.why;$('fail').hidden=false;}});}}
  spawnT-=dt;if(spawnT<=0){spawnT=0.3;spawner();}
}

// ---------- drawing the world ----------
function marker(x,z,c,diamond=true){BG.push(x,1.4,z,0,2.4,2.8,2.4,0,c[0]*0.35,c[1]*0.35,c[2]*0.35,M.GLOW);BG.push(x,0.24,z,0,3.8,0.02,3.8,0,c[0]*0.5,c[1]*0.5,c[2]*0.5,M.RING);
  if(diamond)BO.push(x,2.4+Math.sin(G.simT*2.2+x)*0.2,z,G.simT*1.6,0.62,0.62,0.62,0.785,c[0],c[1],c[2],M.EMIS);}
function beam(x,z,c,r=7){const k=clamp((Math.hypot(x-cam.x,z-cam.z)-6)/40,0.12,1)*0.55;BG.push(x,28,z,0,2.6,56,2.6,0,c[0]*k,c[1]*k,c[2]*k,M.BEAM);BG.push(x,0.24,z,0,r*0.8,0.02,r*0.8,0,c[0]*0.55,c[1]*0.55,c[2]*0.55,M.RING);}
function drawWorldExtras(){
  const t=G.simT,nt=ENV.nt;
  if(G.state!=='title'){
    const sd=storyDef();if(!MS&&sd&&sd.at)marker(sd.at.x,sd.at.z,[1,0.83,0.42]);
    if(!MS&&G.story>=1)for(const s of SITES)if(t>=s.cd)marker(s.x,s.z,s.c3);
    if(player.car)for(const r of REPAIRS)marker(r.x,r.z,[0.45,0.95,0.6],false);
    BG.push(SAFE.x,0.24,SAFE.z,0,3.6,0.02,3.6,0,0.55,0.55,0.55,M.RING);
    if(!MS&&G.wp)beam(G.wp.x,G.wp.z,[0.77,0.55,1]);
    if(MS){
      if(MS.cps&&MS.ci<MS.cps.length){for(let i=MS.ci;i<Math.min(MS.ci+2,MS.cps.length);i++){const cp=MS.cps[i],k=i===MS.ci?1:0.35;beam(cp.x,cp.z,mulC(MS.c3,k),12);
        for(const [a,b] of [[-7,-7],[7,7],[-7,7],[7,-7]])BO.push(cp.x+a,2.2,cp.z+b,0,0.5,4.4,0.5,0,MS.c3[0]*k,MS.c3[1]*k,MS.c3[2]*k,M.EMIS);}}
      else if(MS.target)beam(MS.target.x,MS.target.z,MS.c3);
      else if(G.wp)beam(G.wp.x,G.wp.z,[0.77,0.55,1]);
      for(const k in MS.ents){for(const o of [].concat(MS.ents[k]||[])){if(!(o instanceof Car)||o===player.car||o.dead)continue;const c=o.name?[0.35,0.82,1]:[1,0.36,0.32];
        BO.push(o.x,o.y+o.m.h+1.4+Math.sin(t*4)*0.15,o.z,t*2,0.55,0.55,0.55,0.785,c[0],c[1],c[2],M.EMIS);}}
    }
  }
  for(const hd of HEADS){const dx=hd.x-cam.x,dz=hd.z-cam.z;if(dx*dx+dz*dz>16900||!sphereIn(FR,hd.x,5,hd.z,2))continue;
    const st=lightState(hd.k,hd.m,hd.di,t),col=st===0?[0.25,1,0.45]:st===1?[1,0.75,0.1]:[1,0.18,0.12],y=5.35+(st===2?0.38:st===1?0:-0.38),bx=hd.x-hd.dx*0.25,bz=hd.z-hd.dz*0.25;
    BO.push(hd.x,5.35,hd.z,0,hd.dx?0.4:0.48,1.25,hd.dx?0.48:0.4,0,0.13,0.14,0.15,M.PLAIN);
    BO.push(bx,y,bz,0,hd.dx?0.06:0.3,0.3,hd.dx?0.3:0.06,0,col[0],col[1],col[2],M.EMIS);
    if(nt>0.2)BG.push(bx,y,bz,0,1.5,1.5,1.5,0,col[0]*0.5*nt,col[1]*0.5*nt,col[2]*0.5*nt,M.GLOW);}
  {const dx=FW.x-cam.x,dz=FW.z-cam.z;if(dx*dx+dz*dz<(Q.dist+20)**2){const rot=t*0.12,n=16,r=FW.r;
    BO.push(FW.x,FW.y,FW.z,0,1.6,1.6,4.2,0,0.85,0.85,0.82,M.PLAIN);
    for(let i=0;i<n;i++){const a=rot+i*TAU/n,ca=Math.cos(a),sa=Math.sin(a),b=a+PI/n,seg=2*r*Math.sin(PI/n),lc=i%3===0?[1,0.3,0.55]:i%3===1?[0.3,0.8,1]:[1,0.85,0.3],on=nt>0.3;
      for(const zo of [-1.5,1.5]){BO.push(FW.x+ca*r/2,FW.y+sa*r/2,FW.z+zo,HPI,0.22,r,0.22,HPI-a,0.92,0.92,0.9,M.PLAIN);
        BO.push(FW.x+Math.cos(b)*r,FW.y+Math.sin(b)*r,FW.z+zo,HPI,0.35,seg,0.35,-b,on?lc[0]:0.95,on?lc[1]:0.95,on?lc[2]:0.93,on?M.EMIS:M.PLAIN);}
      const gc=i%4===0?[0.85,0.25,0.2]:i%4===1?[0.2,0.5,0.85]:i%4===2?[0.95,0.75,0.2]:[0.3,0.7,0.5];
      BO.push(FW.x+ca*r,FW.y+sa*r-1.5,FW.z,0,2.1,1.8,2.3,0,gc[0],gc[1],gc[2],M.PLAIN);}}}
  if(LANDMARK&&Math.sin(t*3)>0.2){BO.push(LANDMARK.x,LANDMARK.y,LANDMARK.z,0,0.8,0.8,0.8,0,1,0.15,0.1,M.EMIS);BG.push(LANDMARK.x,LANDMARK.y,LANDMARK.z,0,7,7,7,0,0.9,0.12,0.08,M.GLOW);}
  if(nt>0.15){const a=t*0.9,L=LIGHTHOUSE,k=nt;BG.push(L.x+Math.sin(a)*36,L.y,L.z+Math.cos(a)*36,a,2.4,2.4,72,0,k*0.6,k*0.55,k*0.4,M.CONE);BG.push(L.x,L.y,L.z,0,6,6,6,0,k*0.7,k*0.6,k*0.4,M.GLOW);}
  photosDraw();combatDraw();for(const f of HOOKS.draw)f();propsDraw();partsDraw();skidsDraw();heliDraw();
}
const VP=new Float32Array(16),PR=new Float32Array(16),VW=new Float32Array(16),IVP=new Float32Array(16),FR=new Float32Array(24);
const PLB=new Float32Array(16),PCB=new Float32Array(12),PDB=new Float32Array(12);   // police light spill, filled each frame
let GRS=0,GRK=0.12,GRT=0.8;let FLO=1;const FLQ=[];   // lens flare: how much of the sun is clear of the towers, and a query buffer
let LENSR=0;   // how much rain sits on the lens (eases in and out)
function render(dt){
  const cw=cv.clientWidth||innerWidth,ch=cv.clientHeight||innerHeight,dpr=Math.min(devicePixelRatio||1,Q.dpr)*G.rs;
  const W2=Math.max(2,Math.round(cw*dpr)),H2=Math.max(2,Math.round(ch*dpr));
  if(cv.width!==W2||cv.height!==H2){cv.width=W2;cv.height=H2;}
  const env=skyEnv(G.hour),title=G.state==='title',dd=Q.dist*(title?1.45:1);
  m4.persp(PR,cam.fov,W2/H2,0.35,dd*1.7);m4.look(VW,cam.x,cam.y,cam.z,cam.tx,cam.ty,cam.tz);m4.mul(VP,PR,VW);m4.inv(IVP,VP);frustum(VP,FR);
  BO.n=BA.n=BG.n=0;BO.up=BA.up=BG.up=false;for(const b of MB){b.n=0;b.up=false;}
  const hood=!!(player.car&&CAM_MODES[G.camMode].hood&&!player.car.dead);
  for(const c of cars){if(hood&&c===player.car)continue;const dx=c.x-cam.x,dz=c.z-cam.z,d2=dx*dx+dz*dz;if(d2<dd*dd&&sphereIn(FR,c.x,1.5,c.z,c.m.l))drawCar(c,d2<3600);}
  for(const p of peds){const dx=p.x-cam.x,dz=p.z-cam.z;if(dx*dx+dz*dz<dd*dd*0.5&&sphereIn(FR,p.x,1,p.z,1.5))drawPed(p);}
  if(!title){if(!player.car)drawPed(player);else if(player.car.m.k==='moto')drawRider(player.car,player);/* cars */}
  for(const c of cars)if(c.m.k==='moto'&&c!==player.car&&c.driver&&!c.dead){const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz<6400){if(!c.rider){c.rider={};dressUp(c.rider);}drawRider(c,c.rider);}}
  drawWorldExtras();rainDraw(dt||0.016);
  // shadow map from the sun
  const post=Q.post&&setupRT(W2,H2);setupShadow(Q.shadow);
  const shOn=!!SH.fb&&env.shK>0.02&&!title;let shTx=0;
  if(shOn){const fx=cam.tx-cam.x,fz=cam.tz-cam.z,fl=Math.hypot(fx,fz)||1;shTx=lightMatrix(cam.tx+fx/fl*Q.shR*0.4,cam.tz+fz/fl*Q.shR*0.4,Q.shR,env.sun);{const hl=Math.hypot(env.sun[0],env.sun[2])||1;SHC.x=cam.tx+fx/fl*Q.shR*0.4;SHC.z=cam.tz+fz/fl*Q.shR*0.4;SHC.ux=env.sun[0]/hl;SHC.uz=env.sun[2]/hl;SHC.R=Q.shR*1.42;}
    gl.bindFramebuffer(gl.FRAMEBUFFER,SH.fb);gl.viewport(0,0,SH.size,SH.size);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
    gl.useProgram(DEP.p);gl.uniformMatrix4fv(DEP.u.uLVP,false,SH.LVP);SO.draw(SH.FR,0,0,0,SHC);BO.draw();for(const b of MB)b.draw();for(const s of SM)s.draw(SH.FR,0,0,0,SHC);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.cullFace(gl.BACK);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,post?(RT.ms||RT.scene):null);gl.viewport(0,0,W2,H2);
  const fl=G.flash>0?1+G.flash*2.5:1;
  gl.clearColor(env.fog[0],env.fog[1],env.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  const em=post&&RT.hdr?1.7:1;
  gl.useProgram(SKY.p);const su=SKY.u;
  gl.uniformMatrix4fv(su.uIVP,false,IVP);gl.uniform3f(su.uCam,cam.x,cam.y,cam.z);gl.uniform3fv(su.uSunD,env.sunD);gl.uniform3fv(su.uSunC,env.sunC);
  gl.uniform3fv(su.uZen,mulC(env.zen,fl));gl.uniform3fv(su.uHor,mulC(env.hor,fl));gl.uniform3fv(su.uAmb,env.ambS);gl.uniform1f(su.uNt,env.nt);gl.uniform1f(su.uT,G.simT);
  gl.uniform1f(su.uCloud,G.cloud);gl.uniform1f(su.uCloudQ,Q.clouds);gl.uniform1f(su.uEm,em);
  gl.bindVertexArray(fsVAO);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);
  gl.useProgram(BOX.p);const u=BOX.u;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shOn?SH.tex:SH_DUMMY);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,ATLAS.tex);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uLVP,false,SH.LVP);gl.uniform3f(u.uCam,cam.x,cam.y,cam.z);gl.uniform3fv(u.uSun,env.sun);gl.uniform3fv(u.uSunC,mulC(env.sunC,fl));
  gl.uniform3fv(u.uAmbS,mulC(env.ambS,fl));gl.uniform3fv(u.uAmbG,env.ambG);gl.uniform3fv(u.uFog,env.fog);gl.uniform3fv(u.uHor,env.hor);gl.uniform3fv(u.uZen,env.zen);
  const fs=dd*0.2;gl.uniform1f(u.uFogS,fs);gl.uniform1f(u.uFogK,1.5*env.fogMul*(title?0.62:1)/(dd*0.95-fs));gl.uniform1f(u.uT,G.simT);gl.uniform1f(u.uNt,env.nt);gl.uniform1f(u.uGlow,1);
  {PLB.fill(0);PDB.fill(0);let n=0;   // coloured light near the camera: police light bars that are on, then cars braking in the dark
   const near=(ok,R)=>{let d0=1e9,d1=1e9,c0=null,c1=null;for(const c of cars){if(!ok(c))continue;const d=(c.x-cam.x)**2+(c.z-cam.z)**2;if(d>R*R)continue;
     if(d<d0){d1=d0;c1=c0;d0=d;c0=c;}else if(d<d1){d1=d;c1=c;}}return [c0,c1];};
   for(const c of near(c=>c.m.police&&!c.dead&&(c.chase||c.siren),70)){if(!c)continue;const f=(G.simT*7+c.flash)%2<1,k=(0.25+0.75*env.nt)*2.0;
    PLB.set([c.x,(c.y||0)+c.m.h+0.4,c.z,k],n*4);PCB.set(f?[1,0.07,0.04]:[0.08,0.22,1],n*3);n++;}
   n=2;if(env.nt>0.2)for(const c of near(c=>!c.dead&&c.m.k!=='boat'&&c.m.k!=='heli'&&(c.driver||c===player.car)&&(c.brk||c.brake>0.1||c.hb),40)){if(!c)continue;
    const sn=Math.sin(c.h),cs=Math.cos(c.h),b=c.m.l/2+0.15;
    PLB.set([c.x-sn*b,(c.y||0)+Math.min(0.85,c.m.h*0.55),c.z-cs*b,1.4*env.nt],n*4);PCB.set([1,0.06,0.03],n*3);PDB.set([-sn,0,-cs],n*3);n++;}
   gl.uniform4fv(u['uPL[0]'],PLB);gl.uniform3fv(u['uPC[0]'],PCB);gl.uniform3fv(u['uPD[0]'],PDB);}
  gl.uniform1f(u.uIM,G.qi>=1?1:0);gl.uniform1f(u.uEm,em);gl.uniform1f(u.uWet,G.wet*(1-env.nt*0.2));gl.uniform1f(u.uShK,shOn?env.shK:0);gl.uniform1f(u.uShTx,shTx);
  SO.draw(FR,cam.x,cam.z,dd);BO.draw();for(const b of MB)b.draw();for(const s of SM)s.draw(FR,cam.x,cam.z,dd);
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);AO.draw(FR,cam.x,cam.z,dd*0.6);BA.draw();
  gl.blendFunc(gl.ONE,gl.ONE);
  if(env.nt>0.02){gl.uniform1f(u.uGlow,env.nt*(1+G.wet*0.6));SG.draw(FR,cam.x,cam.z,dd*0.75);gl.uniform1f(u.uGlow,1);}
  BG.draw();
  gl.disable(gl.BLEND);gl.depthMask(true);
  if(post){
    if(RT.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.scene);gl.blitFramebuffer(0,0,W2,H2,0,0,W2,H2,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);}
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(fsVAO);
    const pass=(fb,w,h,prog,tex,setU)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.useProgram(prog.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);setU(prog.u);gl.drawArrays(gl.TRIANGLES,0,3);};
    const [w4,w8]=RT.bw,[h4,h8]=RT.bh;
    pass(RT.bf[0],w4,h4,BRIGHT,RT.sceneT,u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uPx,1/W2,1/H2);gl.uniform1f(u.uThr,RT.hdr?0.95:0.82);});
    pass(RT.bf[1],w4,h4,BLUR,RT.bt[0],u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uDir,1/w4,0);});
    pass(RT.bf[0],w4,h4,BLUR,RT.bt[1],u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uDir,0,1/h4);});
    pass(RT.bf[2],w8,h8,BRIGHT,RT.bt[0],u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uPx,1/w4,1/h4);gl.uniform1f(u.uThr,0);});
    pass(RT.bf[3],w8,h8,BLUR,RT.bt[2],u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uDir,1/w8,0);});
    pass(RT.bf[2],w8,h8,BLUR,RT.bt[3],u=>{gl.uniform1i(u.uTex,0);gl.uniform2f(u.uDir,0,1/h8);});
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W2,H2);gl.useProgram(COMP.p);const c=COMP.u;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,RT.sceneT);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,RT.bt[0]);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,RT.bt[2]);gl.activeTexture(gl.TEXTURE0);
    const car=player.car,spd=car?car.spd:0;
    gl.uniform1f(c.uBloom,0.55+env.nt*0.45);gl.uniform1f(c.uExpo,env.expo*(title?TITLE.fade:1));gl.uniform1f(c.uSat,env.sat);gl.uniform1f(c.uCon,1.06);gl.uniform1f(c.uVig,0.4);
    gl.uniform1f(c.uSpeed,title?0:(car&&car.nitroOn?0.014:clamp((spd-30)/25,0,1)*0.008));
    gl.uniform1f(c.uHurt,clamp(Math.max(player.hurtT/0.6,(30-player.hp)/30),0,1));gl.uniform1f(c.uGray,G.state==='busted'||G.state==='downed'?0.85:0);gl.uniform1f(c.uT,G.simT%100);
    // drops on the lens in the rain: out in the open (or in the car, as the windscreen), never on the title
    LENSR+=((title||G.state==='wear'?0:clamp(G.rainK*1.4-0.2,0,1)*(cam.y>ground(cam.x,cam.z)+90?0.4:1))-LENSR)*Math.min(1,(dt||0.016)*0.8);
    gl.uniform1f(c.uRain,LENSR);gl.uniform1f(c.uAsp,W2/Math.max(1,H2));
    gl.uniform3fv(c.uLift,env.lift);gl.uniform3fv(c.uGain,env.gain);
    {const sd=env.sunD,px=cam.x+sd[0]*1000,py=cam.y+sd[1]*1000,pz=cam.z+sd[2]*1000;   // the sun on screen, for the lens flare
     const cx=VP[0]*px+VP[4]*py+VP[8]*pz+VP[12],cy=VP[1]*px+VP[5]*py+VP[9]*pz+VP[13],cw=VP[3]*px+VP[7]*py+VP[11]*pz+VP[15];
     let fl=0,ux=0,uy=0;if(cw>0){const nx=cx/cw,ny=cy/cw;ux=nx*0.5+0.5;uy=ny*0.5+0.5;fl=clamp((1.15-Math.max(Math.abs(nx),Math.abs(ny)))/0.25,0,1)*clamp((sd[1]+0.03)/0.08,0,1)*(1-env.nt)*(1-G.rainK)*(1-0.8*clamp((G.cloud-0.35)/0.6,0,1));}
     if(fl>0){let o=1;const hl=Math.hypot(sd[0],sd[2])||1e-3;for(let i=1;i<110;i++){const s=i*5,x=cam.x+sd[0]*s/hl,z=cam.z+sd[2]*s/hl,y=cam.y+sd[1]*s/hl;if(y>190)break;query(x,z,0.1,FLQ);let h=false;for(const b of FLQ)if(b.k==='b'&&b.top>y&&x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1){h=true;break;}if(h){o=0;break;}}FLO+=(o-FLO)*Math.min(1,(dt||0.016)*10);fl*=FLO;}
     /* light shafts: sun low and in front (it may be just off screen), dry, not overcast; strength eased so it never pops */
     {let gr=0;if(cw>0){const nx=cx/cw,ny=cy/cw;gr=clamp((2.4-Math.max(Math.abs(nx),Math.abs(ny)))/0.9,0,1)*clamp((sd[1]+0.03)/0.07,0,1)*clamp((0.6-sd[1])/0.3,0,1)*(1-env.nt)*(1-G.rainK)*(1-0.85*clamp((G.cloud-0.3)/0.6,0,1));}
      GRS+=(gr-GRS)*Math.min(1,(dt||0.016)*3);gl.uniform1f(c.uGr,GRS*GRK);const hl=env.hor[0]*0.3+env.hor[1]*0.55+env.hor[2]*0.15;gl.uniform1f(c.uGrT,Math.max(0.02,GRT*hl));}
     gl.uniform1f(c.uFl,fl);gl.uniform2f(c.uSunP,ux,uy);gl.uniform3fv(c.uFlC,env.sunC);}
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
}

// ---------- flow ----------
function startGame(){
  if(G.state!=='title')return;auInit();
  $('title').hidden=true;$('hud').hidden=false;if(useTouch){$('touch').hidden=false;$('app').classList.add('touch');}
  fadeTo(()=>{G.state='play';G.hour=G.startHour;for(let i=cars.length-1;i>=0;i--)if(cars[i].mode!=='traffic')cars.splice(i,1);peds.length=0;
    respawnAtSafe();spawnT=0;for(let i=0;i<6;i++)spawner();callWait=2.5;tip('start');if(G.story===0&&HOOKS.openShot)HOOKS.openShot();});
}
const SHC={x:0,z:0,ux:0,uz:1,R:100};  // shadow caster cull: lit-area centre, horizontal sun direction, radius
const PERF={avg:1/60,acc:0,n:0,rd:0,slow:0,auto:0};
let last=0;
function tick(dt){
  if(G.state==='play'||G.state==='title'||G.state==='busted'||G.state==='downed'){readInput();const sd=dt*(G.slow||1)/* fun: slow motion */,n=Math.ceil(sd/0.02),h=sd/n;for(let i=0;i<n;i++)step(h);}
  else dlgStep(dt);
  updateCamera(dt);updateHUD(dt);auUpdate();
  const rd=PERF.rd||dt;PERF.rd=0;PERF.acc+=rd;PERF.n++;if(PERF.acc>2){PERF.avg=PERF.acc/PERF.n;if(PERF.avg>0.026&&G.rs>0.6)G.rs=Math.max(0.6,G.rs-0.1);else if(PERF.avg<0.018&&G.rs<1)G.rs=Math.min(1,G.rs+0.05);
    // under 25 fps for two windows (4 s), or under 30 at the lowest render scale: step the quality tier down (not saved, so the player's own pick stays theirs)
    if(G.state==='play'&&(PERF.avg>0.04||G.rs<=0.6&&PERF.avg>0.033)&&G.qi>0){if(++PERF.slow>=2){if(!PERF.auto)PERF.uq=G.qi;G.qi--;Q=QUAL[G.qi];G.rs=0.85;PERF.slow=0;PERF.auto=1;toast('画面太卡，已自动降到「'+Q.name+'」画质');}}else PERF.slow=0;
    PERF.acc=0;PERF.n=0;}
}
function frame(now){
  if(!window.__NOLOOP)requestAnimationFrame(frame);
  const dt=last?Math.min(0.05,(now-last)/1000):1/60;PERF.rd=last?Math.min(1,(now-last)/1000):0;last=now;
  tick(dt);render(dt);
}
function start(data){
  load();if(/[?&]fps=1/.test(location.search))G.showFps=true;  // ?fps=1: frame counter for phone screenshots
  if(data&&typeof data==='object'){if(typeof data.money==='number')G.money=data.money;if(data.stats&&typeof data.stats==='object')Object.assign(G.stats,data.stats);if(typeof data.hour==='number')G.startHour=data.hour;if(typeof data.story==='number')G.story=clamp(data.story|0,0,STORY.length);}
  Q=QUAL[G.qi];shownMoney=G.money;G.hour=18.9;G.weatherT=3*HOUR_SEC;
  try{window.claude?.hot?.snapshot?.(()=>({money:G.money,stats:G.stats,hour:G.hour,story:G.story}));}catch(e){}
  setupUI();syncSeg();$('ver').textContent='v'+VER;if(G.story>0||G.money>0)$('go').textContent='继续游戏';
  player.x=SAFE.sx;player.z=SAFE.sz;
  for(let i=0;i<8;i++)spawner();
  for(let i=0;i<30;i++)step(1/30);
  window.__ib={G,cars,peds,player,cam,keys,btn,inp,joy,tick,render,step,startGame,act,enterCar,exitCar,nearestCar,startJob:k=>startJob(SITES.find(s=>s.k===k)),startStory,addHeat,getMS:()=>MS,setPaused,openMap,closeMap,heatLevel,SITES,SAFE,explode,STORY,HELI,RT,SH,Q:()=>Q,setQ:i=>{G.qi=i;Q=QUAL[i];},DLG,RADIO,radioNext,RAMPS,BAO,TVST,Car,MODELS,ENV,updateCamera,respawnAtSafe,dlgSkip,WEAPONS,giveGun,playerShoot,makeShooter,GUNST,BLACK,openGunShop,aimTargets,shootPed,cycleWeapon,TRACERS,openShop,closeShop,PHOTOS,REPAIRS,punch,setWaypointAt,applyUpgrades,BMV,UPGRADES,contextAction,storyDef,setCallWait:v=>{callWait=v;},AU,spawnCarNear:(m,x,z,h)=>{const c=new Car(m,x,z,h||0,'parked');cars.push(c);return c;}};Object.assign(window.__ib,HOOKS.ib);
  if(!window.__NOLOOP)requestAnimationFrame(frame);else render();
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
