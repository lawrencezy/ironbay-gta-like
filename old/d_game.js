// ================= game: state, AI, missions, camera, HUD, input, audio =================
const $=id=>document.getElementById(id);
const G={state:'title',money:0,heat:0,hour:15.2,simT:0,seenT:0,bustT:0,evade:0,polSpawnT:0,overT:0,nitro:1,drift:0,driftIdle:0,
  stats:{missions:0,stolen:0,escaped:0,drift:0,top:0,lamps:0},rs:1,qi:IS_TOUCH?1:2,sound:true,tips:{}};
const QUAL=[{dpr:1,dist:230,traffic:16,peds:14},{dpr:1.5,dist:320,traffic:22,peds:22},{dpr:2,dist:440,traffic:28,peds:30}];
let Q=QUAL[G.qi];
const HOUR_SEC=25,SAVE_KEY='ironbay.save.v1';
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({money:G.money,stats:G.stats,qi:G.qi,sound:G.sound,tips:G.tips}));}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){G.money=+s.money||0;Object.assign(G.stats,s.stats||{});if(s.qi>=0&&s.qi<=2)G.qi=s.qi;if(s.sound!=null)G.sound=!!s.sound;G.tips=s.tips||{};return true;}}catch(e){}return false;}

// ---------- audio (all synthesized) ----------
const AU={ctx:null};
function auInit(){
  if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
    const c=new AC();AU.ctx=c;const mg=c.createGain();mg.gain.value=G.sound?0.55:0;mg.connect(c.destination);AU.mg=mg;
    const nb=c.createBuffer(1,c.sampleRate*1.2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=nb;
    const eg=c.createGain();eg.gain.value=0;const ef=c.createBiquadFilter();ef.type='lowpass';ef.frequency.value=700;ef.Q.value=1.5;
    const o1=c.createOscillator();o1.type='sawtooth';o1.frequency.value=60;const o2=c.createOscillator();o2.type='square';o2.frequency.value=30;const g2=c.createGain();g2.gain.value=0.45;
    o1.connect(ef);o2.connect(g2);g2.connect(ef);ef.connect(eg);eg.connect(mg);o1.start();o2.start();AU.eng={g:eg,f:ef,o1,o2};
    const sg=c.createGain();sg.gain.value=0;const so=c.createOscillator();so.type='triangle';so.frequency.value=700;so.connect(sg);sg.connect(mg);so.start();AU.sir={g:sg,o:so};
    const ns=c.createBufferSource();ns.buffer=nb;ns.loop=true;const bf=c.createBiquadFilter();bf.type='bandpass';bf.frequency.value=1900;bf.Q.value=2.5;const scg=c.createGain();scg.gain.value=0;ns.connect(bf);bf.connect(scg);scg.connect(mg);ns.start();AU.scr={g:scg};
    const am=c.createBufferSource();am.buffer=nb;am.loop=true;const af=c.createBiquadFilter();af.type='lowpass';af.frequency.value=360;const ag=c.createGain();ag.gain.value=0.03;am.connect(af);af.connect(ag);ag.connect(mg);am.start(0,0.3);
  }catch(e){AU.ctx=null;}
}
function setSound(on){G.sound=on;if(AU.mg)AU.mg.gain.setTargetAtTime(on?0.55:0,AU.ctx.currentTime,0.05);save();}
function tone(type,f0,f1,dur,vol,delay=0){const c=AU.ctx,t=c.currentTime+delay,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(AU.mg);o.start(t);o.stop(t+dur+0.05);}
function noise(dur,freq,vol,type='lowpass',delay=0){const c=AU.ctx,t=c.currentTime+delay,s=c.createBufferSource();s.buffer=AU.nb;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;
  const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(AU.mg);s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);}
function sfx(k,v=1){
  if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{switch(k){
    case 'crash':noise(0.35,900,0.5*v);noise(0.15,2500,0.2*v,'bandpass');break;
    case 'thud':noise(0.18,320,0.5*v);break;
    case 'clang':tone('triangle',420,180,0.4,0.25*v);noise(0.2,1800,0.2*v,'bandpass');break;
    case 'boom':noise(1.3,420,0.9);tone('sine',90,35,1.0,0.5);break;
    case 'horn':tone('square',392,392,0.38,0.07);tone('square',494,494,0.38,0.07);break;
    case 'coin':tone('sine',880,880,0.12,0.16);tone('sine',1320,1320,0.18,0.16,0.08);break;
    case 'ok':[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,0.22,0.16,i*0.09));break;
    case 'fail':tone('sawtooth',330,110,0.7,0.12);break;
    case 'alert':tone('square',990,990,0.09,0.08);tone('square',990,990,0.09,0.08,0.14);break;
    case 'door':noise(0.08,1200,0.25,'bandpass');break;
    case 'cp':tone('sine',1046,1568,0.15,0.18);break;
    case 'nitro':noise(0.5,3000,0.18,'highpass');break;
  }}catch(e){}
}
function auUpdate(){
  const c=AU.ctx;if(!c||!AU.eng)return;const t=c.currentTime,car=player.car,playing=G.state==='play';
  let eg=0,ef=600,f1=50;
  if(car&&playing&&!car.dead){const sp=Math.abs(car.vfs||0),gear=Math.min(5,Math.floor(sp/10)),rpm=(sp-gear*10)/10;f1=52+rpm*75+gear*10+(car.thrIn>0.1?8:0);eg=0.045+Math.abs(car.thrIn)*0.05;ef=420+Math.abs(car.thrIn)*1200+rpm*400;}
  AU.eng.o1.frequency.setTargetAtTime(f1,t,0.05);AU.eng.o2.frequency.setTargetAtTime(f1/2,t,0.05);AU.eng.g.gain.setTargetAtTime(eg,t,0.08);AU.eng.f.frequency.setTargetAtTime(ef,t,0.08);
  const pp=refPoint();let sd=1e9;for(const p of cars)if(p.mode==='police'&&p.chase&&!p.dead)sd=Math.min(sd,Math.hypot(p.x-pp.x,p.z-pp.z));
  AU.sir.g.gain.setTargetAtTime(playing&&sd<170?0.05*(1-sd/170):0,t,0.1);AU.sir.o.frequency.setTargetAtTime(760+230*Math.sin(G.simT*4.4),t,0.03);
  const sl=car?Math.abs(car.slip||0):0;AU.scr.g.gain.setTargetAtTime(playing&&car&&sl>4&&car.spd>8?Math.min(0.07,(sl-4)*0.012):0,t,0.05);
}

// ---------- input ----------
const keys=Object.create(null),btn={A:false,B:false},joy={id:null,ox:0,oy:0,vx:0,vy:0},drag={id:null,lx:0,ly:0};
const inp={x:0,y:0,hb:false,boost:false};
function readInput(){
  let x=0,y=0;
  if(keys.KeyA||keys.ArrowLeft)x-=1;if(keys.KeyD||keys.ArrowRight)x+=1;if(keys.KeyW||keys.ArrowUp)y+=1;if(keys.KeyS||keys.ArrowDown)y-=1;
  if(joy.id!==null){x+=joy.vx;y+=joy.vy;}
  const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
  inp.x=x;inp.y=y;inp.hb=!!(keys.Space||btn.B);inp.boost=!!(keys.ShiftLeft||keys.ShiftRight||btn.A);
}

// ---------- camera ----------
const cam={x:300,y:120,z:300,tx:300,ty:0,tz:300,yaw:-HPI,ptch:0,fov:1.1,dragT:0,dx:0,dy:0,shake:0,occ:1};
function refPoint(){return G.state==='title'?{x:330,z:300}:(player.car||player);}
function updateCamera(dt){
  if(G.state==='title'){const a=G.simT*0.04,cx=330,cz=300;cam.x=cx+Math.sin(a)*285;cam.z=cz+Math.cos(a)*285;cam.y=118;cam.tx=cx;cam.ty=22;cam.tz=cz;cam.fov=clamp(2*Math.atan(Math.tan(0.86)/(cv.clientWidth/Math.max(1,cv.clientHeight))),0.95,1.42);return;}
  const car=player.car,tgt=car||player;
  if(cam.dx||cam.dy){cam.yaw-=cam.dx*0.006;cam.ptch=clamp(cam.ptch+cam.dy*0.004,-0.22,0.75);cam.dx=cam.dy=0;cam.dragT=2.2;}
  cam.dragT-=dt;
  if(car){const v=car.vfs||0;if(cam.dragT<=0){cam.yaw+=angDiff(cam.yaw,car.h)*Math.min(1,dt*(2+Math.abs(v)*0.06));cam.ptch*=Math.exp(-dt*1.5);}}
  else if(cam.dragT<=0&&Math.hypot(player.vx,player.vz)>1.2)cam.yaw+=angDiff(cam.yaw,player.h)*Math.min(1,dt*1.1);
  const sp=car?car.spd:0,dist=car?(7+car.m.l*0.6+sp*0.05):4.6;
  const ly=tgt.y+(car?car.m.h*0.75:1.45);
  const el=(car?0.2:0.18)+cam.ptch,dh=dist*Math.cos(el),dv=dist*Math.sin(el)+(car?1.3:0.45);
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw);
  let ex=tgt.x-fx*dh,ez=tgt.z-fz*dh,ey=ly+dv;
  let fr=1;
  for(let i=1;i<=10;i++){const t=i/10,x=lerp(tgt.x,ex,t),z=lerp(tgt.z,ez,t),y=lerp(ly,ey,t);query(x,z,0.4,QB);let hit=false;
    for(const c of QB)if(c.k==='b'&&c.top>y&&x>c.x0-0.4&&x<c.x1+0.4&&z>c.z0-0.4&&z<c.z1+0.4){hit=true;break;}
    if(hit){fr=Math.max(0.12,(i-1)/10);break;}}
  cam.occ+=(fr-cam.occ)*Math.min(1,dt*(fr<cam.occ?16:2.5));
  ex=lerp(tgt.x,ex,cam.occ);ez=lerp(tgt.z,ez,cam.occ);ey=lerp(ly,ey,cam.occ);
  cam.x=ex;cam.z=ez;cam.y+=(ey-cam.y)*Math.min(1,dt*10);if(Math.abs(cam.y-ey)>6)cam.y=ey;
  cam.tx=tgt.x;cam.ty=ly;cam.tz=tgt.z;
  const asp=cv.clientWidth/Math.max(1,cv.clientHeight);
  let fov=clamp(2*Math.atan(Math.tan(0.86)/asp),0.95,1.42);
  if(car)fov+=clamp(sp/50,0,1)*0.16+(car.nitroOn?0.1:0);
  cam.fov+=(fov-cam.fov)*Math.min(1,dt*4);
  if(cam.shake>0){cam.x+=(rnd()-0.5)*cam.shake;cam.y+=(rnd()-0.5)*cam.shake;cam.shake*=Math.exp(-dt*6);if(cam.shake<0.01)cam.shake=0;}
}
function inView(x,z){const fx=cam.tx-cam.x,fz=cam.tz-cam.z,l=Math.hypot(fx,fz)||1,dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz)||1;return (dx*fx+dz*fz)/(d*l)>0.3;}
function carNear(x,z,r){for(const c of cars)if((c.x-x)**2+(c.z-z)**2<r*r)return true;return false;}
const distTo=(x,z)=>{const p=refPoint();return Math.hypot(x-p.x,z-p.z);};

// ---------- impacts, damage, heat ----------
function onImpact(c,sp,x,z,other){
  if(sp<2.5)return;
  if(sp>4)fxp('spark',x,c.y+0.6,z,c.vx,c.vz);
  if(c.hitCd<=0){c.hitCd=0.25;if(c===player.car||other===player.car||distTo(x,z)<40)sfx(sp>9?'crash':'thud',Math.min(1,sp/18));}
  const dmg=Math.max(0,sp-3.5)*(c.mode==='police'?1.1:1.5);
  if(dmg>0&&!c.dead){c.hp-=dmg;if(c.hp<=0){c.boomT=0.05;}}
  if(other===player.car)c.byPlayer=G.simT;
  if(c===player.car){
    cam.shake=Math.min(0.8,cam.shake+sp*0.03);
    if(MS&&MS.k==='taxi'&&MS.stage===1&&sp>7){MS.tip=Math.max(0,MS.tip-30);if(G.simT-(MS.gripe||0)>3){MS.gripe=G.simT;toast(pick(['乘客：慢点开！','乘客：我还想活着下车！','乘客：小费没了啊！']));}}
    if(other&&other.mode==='police'&&sp>4)addHeat(0.5);
    else if(other&&sp>12&&other.driver)addHeat(0.2);
  }
}
function explode(c){
  if(c.dead)return;c.dead=true;c.hp=0;c.deadT=0;c.nitroOn=false;c.col=C3(0x2a2624);c.boomT=0;
  const wasDriven=c.driver;c.driver=false;if(c.mode==='traffic')c.mode='dyn';if(c.mode==='police')c.chase=false;
  fxp('boom',c.x,c.y,c.z);sfx('boom');
  const d=distTo(c.x,c.z);if(d<70)cam.shake=Math.min(1.6,cam.shake+1.3*(1-d/70));
  for(const o of cars){if(o===c||o.dead)continue;const dd=Math.hypot(o.x-c.x,o.z-c.z);if(dd<7.5){const k=1-dd/7.5,nx=(o.x-c.x)/(dd||1),nz=(o.z-c.z)/(dd||1);
    if(o.mode==='traffic')toDyn(o);o.vx+=nx*11*k;o.vz+=nz*11*k;o.av+=(rnd()-0.5)*3*k;o.hp-=48*k;if(o.hp<=0&&!o.boomT)o.boomT=0.3+rnd()*0.4;}}
  for(const p of peds){const dd=Math.hypot(p.x-c.x,p.z-c.z);if(dd<6&&p.state!=='down')knock(p,{vx:(p.x-c.x)*3,vz:(p.z-c.z)*3,spd:10},false);}
  if(player.car===c){ejectPlayer();hurtPlayer(35);}
  else if(!player.car&&player.state==='foot'){const dd=Math.hypot(player.x-c.x,player.z-c.z);if(dd<6){knock(player,{vx:(player.x-c.x)*3,vz:(player.z-c.z)*3,spd:10},true);hurtPlayer(40*(1-dd/6));}}
  if(c===player.car||(c.byPlayer&&G.simT-c.byPlayer<4))addHeat(wasDriven?1:0.6);
  if(MS&&MS.car===c)endMission(false,'目标车辆被毁了');
}
function heatLevel(){return Math.floor(G.heat+1e-6);}
function addHeat(v){
  if(G.state!=='play')return;const b=heatLevel();G.heat=Math.min(5,G.heat+v);G.seenT=0;
  if(heatLevel()>b){sfx('alert');toast(heatLevel()>=3?'警方加派人手了！':'警方盯上你了','r');tip('heat');}
}
function hurtPlayer(d){if(G.state!=='play')return;player.hp-=d;player.hurtT=0.5;player.lastHurt=G.simT;if(player.hp<=0){player.hp=0;downed();}}

// ---------- player ----------
function playerDown(dt){
  const p=player;p.vy-=18*dt;p.yo+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
  if(p.yo<=0){p.yo=0;p.vy=0;const f=Math.exp(-5*dt);p.vx*=f;p.vz*=f;}
  if(p.state==='down')p.bp+=(p.bpT-p.bp)*Math.min(1,dt*9);else p.bp*=Math.exp(-8*dt);
  pushOut(p,0.35);p.t-=dt;
  if(p.t<=0){if(p.state==='down'){p.state='getup';p.t=0.6;}else{p.state='foot';p.bp=0;}}
  p.y=ground(p.x,p.z)+p.yo;p.amp*=0.9;
}
function playerFoot(dt){
  const p=player;if(p.state!=='foot'){playerDown(dt);return;}
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),rx=-fz,rz=fx;
  const mx=fx*inp.y+rx*inp.x,mz=fz*inp.y+rz*inp.x,mag=Math.min(1,Math.hypot(inp.x,inp.y)),spd=(inp.boost?7.2:3.5)*mag;
  if(mag>0.08)p.h+=angDiff(p.h,Math.atan2(mx,mz))*Math.min(1,dt*12);
  const ml=Math.hypot(mx,mz)||1,k=Math.min(1,dt*10);
  p.vx+=(mx/ml*spd-p.vx)*k;p.vz+=(mz/ml*spd-p.vz)*k;
  p.x+=p.vx*dt;p.z+=p.vz*dt;pushOut(p,0.4);
  for(const c of cars){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>40)continue;const n=circles(c,CA);
    for(let i=0;i<n;i++){const q=CA[i],ex=p.x-q[0],ez=p.z-q[1],rs=q[2]+0.4,d2=ex*ex+ez*ez;if(d2<rs*rs){const d=Math.sqrt(d2)||1e-3;p.x+=ex/d*(rs-d);p.z+=ez/d*(rs-d);}}}
  const sp=Math.hypot(p.vx,p.vz);p.ph+=sp*dt*2.7;p.amp=clamp(sp/3.5,0,1)*0.65;
  p.y=ground(p.x,p.z);
  if(p.hp<100&&G.simT-(p.lastHurt||0)>6)p.hp=Math.min(100,p.hp+dt*4);
}
function driveInput(){
  const c=player.car;if(c.dead){c.thrIn=0;c.nitroOn=false;return;}
  let thr=inp.y,st=inp.x;
  if(joy.id!==null){if(inp.y>-0.3)thr=Math.max(inp.y,Math.abs(inp.x)*0.65);st=Math.sign(inp.x)*Math.pow(Math.abs(inp.x),1.3);}
  c.thrIn=thr;c.steerIn=st;c.hb=inp.hb;
  const want=inp.boost&&G.nitro>0.03&&(c.vfs||0)>3;if(want&&!c.nitroOn)sfx('nitro');c.nitroOn=want;
}
function nearestCar(){let best=null,bd=1e9;for(const c of cars){if(c.dead||c.mode==='police'||c===player.car)continue;const d=Math.hypot(c.x-player.x,c.z-player.z)-c.m.l*0.32;if(d<3.6&&d<bd){bd=d;best=c;}}return best;}
function nearestArea(x,z){let best=AREAS[0],bd=1e9;for(const a of AREAS){const d=(clamp(x,a.x0,a.x1)-x)**2+(clamp(z,a.z0,a.z1)-z)**2;if(d<bd){bd=d;best=a;}}return best;}
function spawnPedAt(x,z,flee){const p=new Ped(nearestArea(x,z),0);p.x=x;p.z=z;if(flee){p.state='flee';p.t=2.5;const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz)||1;p.fx=dx/d;p.fz=dz/d;}else p.state='ret';peds.push(p);return p;}
function enterCar(c){
  if(c.mode==='traffic'||(c.mode==='dyn'&&c.driver)){
    const fx=Math.sin(c.h),fz=Math.cos(c.h);spawnPedAt(c.x+fz*(c.m.w/2+0.9),c.z-fx*(c.m.w/2+0.9),true);
    c.vx*=0.2;c.vz*=0.2;G.stats.stolen++;toast('车主报警了','r');addHeat(0.6);}
  c.mode='player';c.driver=true;c.hb=false;c.thrIn=0;c.steerIn=0;c.nitroOn=false;c.av=0;c.yr=0;
  if(c.spot){c.spot.car=null;c.spot.used=true;c.spot=null;}
  player.car=c;player.vx=player.vz=0;sfx('door');cam.yaw=c.h;cam.ptch=0;cam.dragT=0;tip('drive');
  if(MS&&MS.k==='heist'&&c===MS.car&&MS.stage===0)heistGrab();
}
function exitCar(force){
  const c=player.car;if(!c)return;
  if(!force&&c.spd>8){toast('先减速再下车');return;}
  c.mode='parked';c.driver=false;c.thrIn=0;c.hb=true;c.nitroOn=false;c.steerIn=0;
  const fx=Math.sin(c.h),fz=Math.cos(c.h),k=c.m.w/2+0.75;
  let px=c.x+fz*k,pz=c.z-fx*k;
  if(pointBlocked(px,pz,0.45)){px=c.x-fz*k;pz=c.z+fx*k;}
  if(pointBlocked(px,pz,0.45)){px=c.x-fx*(c.m.l/2+0.8);pz=c.z-fz*(c.m.l/2+0.8);}
  player.x=px;player.z=pz;player.h=c.h;player.vx=c.vx*0.3;player.vz=c.vz*0.3;player.y=ground(px,pz);player.state='foot';player.car=null;sfx('door');
}
function ejectPlayer(){if(!player.car)return;exitCar(true);knock(player,{vx:(rnd()-0.5)*8,vz:(rnd()-0.5)*8,spd:6},true);}

// ---------- AI: crashed traffic and police ----------
function dynAI(c,dt){c.thrIn=0;c.hb=true;
  if(c.driver&&!c.dead){c.exitT-=dt;if(c.exitT<=0&&c.spd<1){c.driver=false;c.mode='parked';const fx=Math.sin(c.h),fz=Math.cos(c.h);spawnPedAt(c.x+fz*(c.m.w/2+0.9),c.z-fx*(c.m.w/2+0.9),false);}}}
function navStep(c,goal){
  if(!c.nav)c.nav=nodeOf(c.x,c.z);
  if(Math.hypot(c.nav[0]*P-c.x,c.nav[1]*P-c.z)<9){
    const [k,m]=c.nav;let best=c.nav,bd=1e9;
    for(const [dx,dz] of DIRS){const a=k+dx,b=m+dz;if(!inGrid(a,b))continue;
      let d=Math.abs(a-goal[0])+Math.abs(b-goal[1]);if(c.prevNav&&a===c.prevNav[0]&&b===c.prevNav[1])d+=0.7;
      d+=Math.abs(angDiff(c.h,Math.atan2(dx,dz)))*0.15+rnd()*0.2;if(d<bd){bd=d;best=[a,b];}}
    c.prevNav=c.nav;c.nav=best;}
  return [c.nav[0]*P,c.nav[1]*P];
}
function steerTo(c,tx,tz,dt){
  const want=Math.atan2(tx-c.x,tz-c.z),da=angDiff(c.h,want),ad=Math.abs(da),vf=c.vfs||0;
  if(c.revT>0){c.revT-=dt;c.thrIn=-1;c.steerIn=clamp(da*2,-1,1);c.hb=false;return;}
  c.steerIn=clamp(-da*2.4,-1,1);c.thrIn=ad>1.3?0.35:1;c.hb=false;
  if(vf>15&&ad>0.65){c.thrIn=-0.5;if(ad>1)c.hb=true;}
  if(c.spd<1.5&&c.thrIn>0)c.stuckT+=dt;else c.stuckT=Math.max(0,c.stuckT-dt);
  if(c.stuckT>1.1){c.stuckT=0;c.revT=0.9+rnd()*0.5;}
}
function policeAI(c,dt){
  if(c.dead){c.thrIn=0;return;}
  const pp=player.car||player,dp=Math.hypot(pp.x-c.x,pp.z-c.z);
  c.losT-=dt;if(c.losT<=0){c.losT=0.3;c.losOK=dp<90&&los(c.x,c.z,pp.x,pp.z);}
  let tx,tz;
  if(c.chase){
    if(!player.car&&dp<12){c.thrIn=c.spd>1?-1:0;c.steerIn=0;c.hb=true;return;}
    if(dp<32&&c.losOK){const vx=player.car?player.car.vx:player.vx,vz=player.car?player.car.vz:player.vz;tx=pp.x+vx*0.35;tz=pp.z+vz*0.35;c.nav=null;}
    else{const goal=nodeOf(pp.x,pp.z),t=navStep(c,goal);tx=t[0];tz=t[1];
      if(c.nav[0]===goal[0]&&c.nav[1]===goal[1]&&Math.hypot(tx-c.x,tz-c.z)<12){tx=pp.x;tz=pp.z;}}
  }else{const t=navStep(c,c.leave||[0,0]);tx=t[0];tz=t[1];}
  steerTo(c,tx,tz,dt);
  if(c.chase&&!player.car&&dp<30)c.thrIn=Math.min(c.thrIn,0.45);
}
function spawnPolice(){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<24;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),x=k*P,z=m*P,d=Math.hypot(x-pp.x,z-pp.z);
    if(d<75||d>175)continue;if(d<125&&inView(x,z)&&t<16)continue;if(carNear(x,z,8))continue;
    const c=new Car('police',x,z,Math.atan2(pp.x-x,pp.z-z),'police');c.chase=true;c.nav=[k,m];cars.push(c);return c;}
  return null;
}
function policeTick(dt){
  const lvl=heatLevel(),pp=player.car||player;
  const chasing=cars.filter(c=>c.mode==='police'&&c.chase&&!c.dead);
  if(lvl>0){G.polSpawnT-=dt;const want=[0,1,2,3,5,7][lvl];if(chasing.length<want&&G.polSpawnT<=0){if(spawnPolice())G.polSpawnT=lvl>=3?2:3.5;}}
  let seen=false;for(const c of chasing){const d=Math.hypot(c.x-pp.x,c.z-pp.z);if(d<16||(d<75&&c.losOK))seen=true;}
  if(lvl>0){
    if(seen)G.seenT=0;else G.seenT+=dt;
    const need=6+lvl*2;G.evade=clamp(G.seenT/need,0,1);
    if(G.seenT>need){G.heat=lvl-1;G.seenT=0;
      if(heatLevel()===0){toast('甩掉警察了！','y');sfx('ok');G.stats.escaped++;for(const c of chasing){c.chase=false;c.leave=[ri(0,N),ri(0,N)];}}
      else toast('警戒降低了','y');}
  }else{G.heat=Math.max(0,G.heat-dt*0.03);G.evade=0;}
  const ps=player.car?player.car.spd:Math.hypot(player.vx,player.vz);let close=false;
  const br=player.car?8.5:14;for(const c of chasing)if(Math.hypot(c.x-pp.x,c.z-pp.z)<br&&c.spd<5)close=true;
  if(lvl>0&&close&&ps<2.6)G.bustT+=dt;else G.bustT=Math.max(0,G.bustT-dt*1.5);
  if(G.bustT>2.6)busted();
}

// ---------- world population ----------
let spawnT=0;
function spawnTraffic(pp){
  const [pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<10;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),di=ri(0,3);if(!inGrid(k+DIRS[di][0],m+DIRS[di][1]))continue;
    const s=rnd()*(P-R),q=piecePos(edgePiece(k,m,di),s),x=q[0],z=q[1],h=q[2],d=Math.hypot(x-pp.x,z-pp.z);
    if(d<60||d>185)continue;if(d<135&&inView(x,z)&&G.state!=='title')continue;if(carNear(x,z,9))continue;
    const c=new Car(pick(TRAFFIC_MIX),x,z,h,'traffic');trafficInit(c,k,m,di,s);cars.push(c);return c;}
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
    else if(c.mode==='police')rm=(d>(c.chase?260:130)&&!inView(c.x,c.z))||(c.dead&&d>120);
    else if(c.spot)rm=d>235;
    else rm=(d>(c.dead?140:230)&&!inView(c.x,c.z))||d>330;
    if(rm){if(c.spot)c.spot.car=null;cars.splice(i,1);}}
  let nt=0;for(const c of cars)if(c.mode==='traffic')nt++;
  for(let n=0;n<2&&nt<Q.traffic;n++)if(spawnTraffic(pp))nt++;
  for(const s of SPOTS){const d=Math.hypot(s.x-pp.x,s.z-pp.z);
    if(d<150){if(!s.tried){s.tried=true;if(!s.used&&!s.car&&rnd()<0.6&&!carNear(s.x,s.z,3)){const c=new Car(pick(PARK_MIX),s.x,s.z,s.h,'parked');c.spot=s;s.car=c;cars.push(c);}}}
    else if(d>240){s.tried=false;s.used=false;}}
  for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(!p.mission&&Math.hypot(p.x-pp.x,p.z-pp.z)>150)peds.splice(i,1);}
  if(peds.length<Q.peds){const near=AREAS.filter(a=>Math.hypot(clamp(pp.x,a.x0,a.x1)-pp.x,clamp(pp.z,a.z0,a.z1)-pp.z)<120);if(near.length)for(let n=0;n<3&&peds.length<Q.peds;n++)spawnPed(pp,near);}
  for(const L of LAMPS)if(!L.on&&Math.hypot(L.x-pp.x,L.z-pp.z)>200){L.on=true;L.col.on=true;SO.show(L.tag,true);SG.show(L.tag,true);}
  for(let i=props.length-1;i>=0;i--)if(props[i].L.on)props.splice(i,1);
  // pedestrians step aside from fast cars
  for(const p of peds){if(p.state!=='walk'&&p.state!=='idle'&&p.state!=='ret')continue;
    for(const c of cars){const sp=c.spd;if(sp<7||c.mode==='traffic')continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>110)continue;
      const along=(dx*c.vx+dz*c.vz)/sp;if(along<0)continue;const lat=Math.abs(dx*c.vz-dz*c.vx)/sp;if(lat<3.2){scare(p,c.x,c.z,c.vx,c.vz);break;}}}
}
function carHitsPeople(){
  for(const c of cars){const sp=c.spd;if(sp<2.2)continue;const fx=Math.sin(c.h),fz=Math.cos(c.h),hl=c.m.l*0.5+0.35,hw=c.m.w*0.5+0.35,r2=hl*hl+hw*hw;
    for(const p of peds){if(p.hitCd>0||p.state==='wait')continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>r2)continue;
      const lz=dx*fx+dz*fz,lx=dx*fz-dz*fx;if(Math.abs(lz)<hl&&Math.abs(lx)<hw&&p.yo<1){knock(p,c,false);sfx('thud',0.7);
        if(c===player.car){addHeat(1);c.vx*=0.94;c.vz*=0.94;}}}
    if(!player.car&&player.state==='foot'&&sp>4&&G.state==='play'){const dx=player.x-c.x,dz=player.z-c.z,lz=dx*fx+dz*fz,lx=dx*fz-dz*fx;
      if(Math.abs(lz)<hl&&Math.abs(lx)<hw){knock(player,c,true);hurtPlayer(sp*2.2);sfx('thud');cam.shake=0.6;}}}
}
function carEffects(c,dt){
  if(c.dead){c.deadT+=dt;if(c.deadT<9&&rnd()<dt*20)fxp('fire',c.x,c.y+1,c.z);if(c.deadT<20&&rnd()<dt*5)fxp('smoke',c.x,c.y+1.4,c.z);return;}
  const fx=Math.sin(c.h),fz=Math.cos(c.h);
  if(c.hp<40&&rnd()<dt*(c.hp<20?12:5))fxp('smoke',c.x+fx*c.m.l*0.35,c.y+1,c.z+fz*c.m.l*0.35);
  if(c.hp<20){if(rnd()<dt*10)fxp('fire',c.x+fx*c.m.l*0.38,c.y+0.9,c.z+fz*c.m.l*0.38);c.burnT=(c.burnT||0)+dt;if(c.burnT>9&&!c.boomT)c.boomT=0.05;}
  if(Math.abs(c.slip)>4.5&&c.spd>8&&rnd()<dt*30)fxp('tire',c.x-fx*c.m.l*0.4,c.y,c.z-fz*c.m.l*0.4);
  if(c.nitroOn&&rnd()<dt*60){const l=c.m.l*0.5+0.3;fxp('nitro',c.x-fx*l+fz*0.45,c.y+0.45,c.z-fz*l-fx*0.45,-fx*6+c.vx*0.8,-fz*6+c.vz*0.8);}
}
function scoring(dt){
  const c=player.car;if(!c||c.dead){G.drift=0;return;}
  const sl=Math.abs(c.slip),sp=c.spd;
  if(sl>3.8&&sp>9){G.drift+=sl*sp*dt*0.45;G.driftIdle=0;}
  else if(G.drift>0){G.driftIdle+=dt;if(G.driftIdle>0.8){const pts=Math.floor(G.drift);if(pts>=60){const cash=Math.round(pts/6);G.money+=cash;toast('漂移 +$'+cash,'y');sfx('coin');G.stats.drift=Math.max(G.stats.drift,pts);}G.drift=0;}}
  if(sp>16)for(const o of cars){if(o===c||o.dead||o.mode==='parked')continue;const dx=o.x-c.x,dz=o.z-c.z,d2=dx*dx+dz*dz;if(d2>40)continue;
    const d=Math.sqrt(d2)-(c.m.w+o.m.w)*0.5;if(d<1.3&&d>0.15&&(o.nm||0)<G.simT){o.nm=G.simT+4;if(Math.hypot(c.vx-o.vx,c.vz-o.vz)>14){G.money+=20;toast('擦肩而过 +$20','y');sfx('coin');}}}
  G.stats.top=Math.max(G.stats.top,Math.round(sp*3.6));
  if(c.nitroOn){G.nitro=Math.max(0,G.nitro-dt*0.28);if(G.nitro<=0)c.nitroOn=false;}else G.nitro=Math.min(1,G.nitro+dt*0.06);
}

// ---------- missions ----------
const SITES=[
 {k:'del',name:'快递站',ch:'送',col:0xff8a3d,x:200.5,z:234,desc:'限时把包裹送到指定地点'},
 {k:'taxi',name:'出租车调度',ch:'客',col:0xffd000,x:390,z:252.5,desc:'开车接上乘客，按时送到目的地'},
 {k:'race',name:'海滨车会',ch:'赛',col:0x35d0ff,x:286,z:616.5,desc:'限时穿过全部检查点'},
 {k:'heist',name:'码头黑市',ch:'夺',col:0xff4f7a,x:564.5,z:182,desc:'偷走一辆金色跑车，开进码头仓库'}
].map(s=>({...s,c3:C3(s.col),cd:0}));
const REPAIRS=[{x:130,z:475.5},{x:442,z:148.5}],REPAIR_COST=150;
let MS=null;
function randDest(x,z,dmin,dmax){
  for(let i=0;i<80;i++){const b=BLK[ri(0,N-1)][ri(0,N-1)];if(b.d==='canal')continue;
    const side=ri(0,3),off=(rnd()-0.5)*18;let px,pz,road;
    if(side===0){px=b.x0+1.5;pz=(b.z0+b.z1)/2+off;road=NS_NAMES[b.i];}else if(side===1){px=b.x1-1.5;pz=(b.z0+b.z1)/2+off;road=NS_NAMES[b.i+1];}
    else if(side===2){px=(b.x0+b.x1)/2+off;pz=b.z0+1.5;road=EW_NAMES[b.j];}else{px=(b.x0+b.x1)/2+off;pz=b.z1-1.5;road=EW_NAMES[b.j+1];}
    if(pointBlocked(px,pz,0.6))continue;const d=Math.hypot(px-x,pz-z);if(d<dmin||d>dmax)continue;
    return {x:px,z:pz,name:dname(b)+' · '+road};}
  return {x:SAFE.x,z:SAFE.z-6,name:'西岭 · 石桥路'};
}
function startMission(s){
  if(MS)return;const pp=player.car||player;
  if((s.k==='taxi'||s.k==='race')&&!player.car){toast('这个任务要先开上一辆车');return;}
  MS={k:s.k,site:s,stage:0,t:0,timed:false,c3:s.c3,tip:0};
  if(s.k==='del'){const d=randDest(s.x,s.z,170,430);MS.target=d;MS.limit=Math.round(Math.hypot(d.x-s.x,d.z-s.z)/12+30);MS.t=MS.limit;MS.timed=true;
    MS.reward=Math.round(260+Math.hypot(d.x-s.x,d.z-s.z)*1.6);MS.title='送货';MS.text='把包裹送到 '+d.name;}
  else if(s.k==='taxi'){const d=randDest(pp.x,pp.z,70,190);MS.target=d;MS.title='接乘客';MS.text='去 '+d.name+' 接乘客';
    const a=nearestArea(d.x,d.z),p=new Ped(a,0);p.x=d.x;p.z=d.z;p.state='wait';p.mission=true;p.h=rnd()*TAU;p.y=ground(d.x,d.z);peds.push(p);MS.pax=p;}
  else if(s.k==='race'){buildRace(pp);}
  else if(s.k==='heist'){
    const cand=SPOTS.filter(sp=>{const d=Math.hypot(sp.x-s.x,sp.z-s.z);return d>230&&d<460;});const sp=cand.length?pick(cand):pick(SPOTS);
    if(sp.car){const i=cars.indexOf(sp.car);if(i>=0)cars.splice(i,1);sp.car=null;}
    const c=new Car('sports',sp.x,sp.z,sp.h,'parked');c.col=C3(0xd8b13a);c.mission=true;cars.push(c);sp.used=true;
    MS.car=c;MS.target={x:sp.x,z:sp.z,name:''};MS.title='夺车';MS.text='找到那辆金色跑车';}
  banner(s.name,s.desc,'y');sfx('ok');tip('mission');
}
function buildRace(pp){
  let [k,m]=nodeOf(pp.x,pp.z);let di=0,bd=9;
  for(let d=0;d<4;d++){const a=Math.abs(angDiff(player.car.h,Math.atan2(DIRS[d][0],DIRS[d][1])));if(a<bd&&inGrid(k+DIRS[d][0],m+DIRS[d][1])){bd=a;di=d;}}
  const cps=[];let len=Math.hypot(k*P-pp.x,m*P-pp.z);
  for(let n=0;n<9;n++){const o=[0,1,2,3].filter(d=>d!==OPP[di]&&inGrid(k+DIRS[d][0],m+DIRS[d][1]));di=(o.includes(di)&&rnd()<0.5)?di:pick(o);
    k+=DIRS[di][0];m+=DIRS[di][1];cps.push({x:k*P,z:m*P});len+=P;}
  MS.cps=cps;MS.ci=0;MS.limit=Math.round(len/17+14);MS.t=MS.limit;MS.timed=true;MS.reward=900;MS.title='街头竞速';MS.target=cps[0];MS.text='穿过检查点 1/'+cps.length;
}
function heistGrab(){MS.stage=1;MS.target={...DROP,name:'码头仓库'};MS.text='把跑车开进码头仓库';if(G.heat<2)G.heat=2;G.seenT=0;sfx('alert');toast('防盗警报响了！','r');}
function endMission(ok,msg,reward){
  if(!MS)return;const s=MS.site;
  if(ok){G.money+=reward;G.stats.missions++;banner('任务完成','+$'+fmt(reward),'y');sfx('ok');save();}
  else{banner('任务失败',msg||'','bad');sfx('fail');}
  if(MS.pax){const i=peds.indexOf(MS.pax);if(i>=0)peds.splice(i,1);}
  if(MS.car)MS.car.mission=false;
  s.cd=G.simT+(ok?20:8);MS=null;
}
function missionTick(dt){
  if(!MS)return;const pp=player.car||player,c=player.car,sp=c?c.spd:Math.hypot(player.vx,player.vz);
  const near=(t,r)=>Math.hypot(pp.x-t.x,pp.z-t.z)<r;
  if(MS.timed){MS.t-=dt;if(MS.t<=0){endMission(false,'超时了');return;}}
  if(MS.k==='del'){if(near(MS.target,5.5)&&sp<9)endMission(true,'',MS.reward+Math.round(MS.t*8));}
  else if(MS.k==='taxi'){
    if(MS.stage===0){if(c&&near(MS.target,7.5)&&sp<3){
      const i=peds.indexOf(MS.pax);if(i>=0)peds.splice(i,1);MS.pax=null;MS.car=c;
      const d=randDest(pp.x,pp.z,150,360);MS.target=d;MS.stage=1;MS.limit=Math.round(Math.hypot(d.x-pp.x,d.z-pp.z)/12+26);MS.t=MS.limit;MS.timed=true;
      MS.fare=Math.round(180+Math.hypot(d.x-pp.x,d.z-pp.z)*1.3);MS.tip=Math.round(MS.fare*0.5);MS.title='送乘客';MS.text='把乘客送到 '+d.name;sfx('door');toast('乘客上车了');}}
    else{if(c!==MS.car){MS.away=(MS.away||0)+dt;if(MS.away>10){endMission(false,'乘客下车走了');return;}}else MS.away=0;
      if(c===MS.car&&near(MS.target,7.5)&&sp<4){const tip=Math.round(MS.tip*clamp(MS.t/MS.limit*1.6,0,1));endMission(true,'',MS.fare+tip);}}}
  else if(MS.k==='race'){
    if(!c){MS.away=(MS.away||0)+dt;if(MS.away>6){endMission(false,'比赛中下车了');return;}}else MS.away=0;
    if(near(MS.cps[MS.ci],9)){MS.ci++;sfx('cp');if(MS.ci>=MS.cps.length){endMission(true,'',MS.reward+Math.round(MS.t*25));return;}
      MS.target=MS.cps[MS.ci];MS.text='穿过检查点 '+(MS.ci+1)+'/'+MS.cps.length;MS.t+=2;}}
  else if(MS.k==='heist'){
    if(MS.stage===0){MS.target.x=MS.car.x;MS.target.z=MS.car.z;}
    else{if(c!==MS.car){MS.away=(MS.away||0)+dt;if(MS.away>25){endMission(false,'跑车被丢下了');return;}}else MS.away=0;
      if(c===MS.car&&near(DROP,7)&&sp<6){const car=MS.car,rw=Math.round(1600+20*car.hp);exitCar(true);const i=cars.indexOf(car);if(i>=0)cars.splice(i,1);endMission(true,'',rw);}}}
}
function contextAction(){
  if(G.state!=='play'||player.state!=='foot')return null;const pp=player.car||player;
  if(!MS)for(const s of SITES)if(G.simT>=s.cd&&Math.hypot(pp.x-s.x,pp.z-s.z)<4.8)return {label:'接任务：'+s.name,fn:()=>startMission(s)};
  if(player.car)for(const r of REPAIRS)if(Math.hypot(pp.x-r.x,pp.z-r.z)<6.5)return {label:'修车 $'+REPAIR_COST,fn:repairCar};
  if(Math.hypot(pp.x-SAFE.x,pp.z-SAFE.z)<5)return {label:'存档并休息',fn:()=>{save();player.hp=100;toast('已存档，体力已恢复','y');sfx('coin');}};
  return null;
}
function repairCar(){const c=player.car;if(!c)return;if(c.hp>=99){toast('车况良好，不用修');return;}if(G.money<REPAIR_COST){toast('钱不够修车');return;}
  G.money-=REPAIR_COST;c.hp=100;c.burnT=0;G.nitro=1;toast('修好了，氮气也加满了','y');sfx('coin');}

// ---------- states ----------
function busted(){if(G.state!=='play')return;G.state='busted';G.overT=3.4;const fine=Math.min(G.money,Math.round(G.money*0.1)+100);G.money-=fine;
  if(player.car){player.car.thrIn=0;player.car.nitroOn=false;}banner('被捕了','罚款 $'+fmt(fine),'bad');sfx('fail');if(MS)endMission(false,'被捕了');$('banner').className='on bad';}
function downed(){if(G.state!=='play')return;G.state='downed';G.overT=3.4;const fee=Math.min(G.money,Math.round(G.money*0.08)+80);G.money-=fee;
  banner('你被撞晕了','医药费 $'+fmt(fee),'bad');sfx('fail');if(MS)endMission(false,'你倒下了');$('banner').className='on bad';}
function respawnAtSafe(){
  for(let i=cars.length-1;i>=0;i--)if(cars[i].mode==='police')cars.splice(i,1);
  G.heat=0;G.bustT=0;G.seenT=0;G.evade=0;
  if(player.car){player.car.mode='parked';player.car.driver=false;player.car.thrIn=0;}
  Object.assign(player,{state:'foot',hp:100,bp:0,yo:0,vy:0,car:null,vx:0,vz:0,x:SAFE.sx,z:SAFE.sz,h:PI});player.y=ground(player.x,player.z);
  if(!cars.some(c=>c.mine&&!c.dead&&Math.hypot(c.x-SAFE.carX,c.z-SAFE.carZ)<40)){
    for(let i=cars.length-1;i>=0;i--)if(cars[i].mine)cars.splice(i,1);
    for(let i=cars.length-1;i>=0;i--)if(Math.hypot(cars[i].x-SAFE.carX,cars[i].z-SAFE.carZ)<3)cars.splice(i,1);
    const c=new Car('sports',SAFE.carX,SAFE.carZ,SAFE.carH,'parked');c.col=C3(0xe2391c);c.mine=true;cars.push(c);}
  cam.yaw=PI-0.35;cam.ptch=0.08;cam.occ=1;cam.dragT=0;
}
let fading=false;
function fadeTo(fn){if(fading)return;fading=true;const f=$('fade');f.classList.add('on');setTimeout(()=>{fn();f.classList.remove('on');fading=false;},380);}

// ---------- simulation step ----------
function step(dt){
  G.simT+=dt;if(G.state==='play')G.hour=(G.hour+dt/HOUR_SEC)%24;
  const playing=G.state==='play';POL_MUL=0.92+0.05*heatLevel();
  if(playing){if(player.car)driveInput();else playerFoot(dt);}
  else if(G.state!=='title'){if(!player.car&&player.state!=='foot')playerDown(dt);if(player.car){player.car.thrIn=0;player.car.hb=true;}}
  for(const c of cars){
    if(c.mode==='traffic')trafficUpdate(c,dt,G.simT);
    else{if(c.mode==='police')policeAI(c,dt);else if(c.mode==='dyn')dynAI(c,dt);carDyn(c,dt);}
    if(c.boomT>0){c.boomT-=dt;if(c.boomT<=0)explode(c);}
    carEffects(c,dt);
  }
  for(const c of cars)if(c.mode!=='traffic')carStatic(c);
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)carPair(cars[i],cars[j]);
  carHitsPeople();
  for(const p of peds)pedUpdate(p,dt);
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt;if(p.t>=p.life){parts.splice(i,1);continue;}
    p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<0.08&&p.g>0){p.y=0.08;p.vy*=-0.3;p.vx*=0.7;p.vz*=0.7;}
    const dr=Math.exp(-dt*(p.m===M.SMOKE?0.8:0.3));p.vx*=dr;p.vz*=dr;}
  for(const q of props)if(q.p<HPI-0.03){q.vp+=5*dt;q.p=Math.min(HPI-0.03,q.p+q.vp*dt);}
  if(playing){policeTick(dt);missionTick(dt);scoring(dt);}
  if(G.state==='busted'||G.state==='downed'){G.overT-=dt;if(G.overT<=0){G.overT=1e9;fadeTo(()=>{respawnAtSafe();G.state='play';$('banner').className='';});}}
  spawnT-=dt;if(spawnT<=0){spawnT=0.3;spawner();}
}

// ---------- drawing ----------
function drawCar(c){
  const m=c.m,h=c.h,cs=Math.cos(h),sn=Math.sin(h),X=c.x,Y=c.y,Z=c.z,w=m.w,l=m.l,ht=m.h,yb=0.32,col=c.col,nt=ENV.nt;
  const Pp=(lx,ly,lz,sx,sy,sz,cc,mat,yw=h,pt=0)=>BO.push(X+lx*cs+lz*sn,Y+ly,Z-lx*sn+lz*cs,yw,sx,sy,sz,pt,cc[0],cc[1],cc[2],mat);
  const lit=!c.dead&&(c.driver||c===player.car),hl=lit&&nt>0.25?HEAD:C3(0xcfcfc2),tl=lit&&(c.brk||c.thrIn<-0.1)?TAILB:TAILD;
  let top=ht,cz=0;
  if(m.k==='car'){
    const bh=ht*0.42,ch=ht-bh-yb-0.07,cl=l*m.cab[0];cz=l*m.cab[1];
    Pp(0,yb+bh/2,0,w,bh,l,col,M.PLAIN);Pp(0,yb+bh+ch/2,cz,w*0.86,ch,cl,col,M.GLASS);Pp(0,yb+bh+ch+0.035,cz,w*0.88,0.07,cl*0.9,col,M.PLAIN);
    Pp(0,yb+0.15,l/2-0.04,w*0.98,0.24,0.12,DARK,M.PLAIN);Pp(0,yb+0.15,-l/2+0.04,w*0.98,0.24,0.12,DARK,M.PLAIN);
    for(const s of [-1,1]){Pp(s*(w/2-0.32),yb+bh*0.62,l/2+0.01,0.42,0.15,0.06,hl,M.EMIS);Pp(s*(w/2-0.28),yb+bh*0.68,-l/2-0.01,0.38,0.13,0.06,tl,M.EMIS);}
    top=yb+bh+ch+0.07;
    if(m.spoiler){Pp(0,yb+bh+0.32,-l/2+0.22,w*0.92,0.06,0.36,col,M.PLAIN);for(const s of [-1,1])Pp(s*0.6,yb+bh+0.15,-l/2+0.22,0.08,0.3,0.12,DARK,M.PLAIN);}
    if(m.taxi)Pp(0,top+0.13,cz,0.75,0.24,0.28,C3(0xfdf6d2),M.NLAMP);
    if(m.police){const on=c.chase&&!c.dead,f=(G.simT*7+c.flash)%2<1;
      Pp(0.33,top+0.09,cz,0.55,0.17,0.3,on&&f?[1,0.12,0.1]:[0.4,0.07,0.07],on&&f?M.EMIS:M.PLAIN);
      Pp(-0.33,top+0.09,cz,0.55,0.17,0.3,on&&!f?[0.15,0.35,1]:[0.07,0.12,0.4],on&&!f?M.EMIS:M.PLAIN);
      for(const s of [-1,1])Pp(s*(w/2+0.005),yb+bh*0.55,0,0.02,0.2,l*0.72,BLUE,M.PLAIN);
      Pp(0,yb+bh+0.005,l*0.33,w*0.9,0.02,l*0.25,C3(0x1d1f24),M.PLAIN);
      if(on){const gx=f?0.33:-0.33,gc=f?[1,0.15,0.1]:[0.15,0.35,1];BG.push(X+gx*cs+cz*sn,Y+top+0.35,Z-gx*sn+cz*cs,0,4.5,4.5,4.5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}}
  }else if(m.k==='van'){
    const bh=ht-yb;Pp(0,yb+bh/2,0,w,bh,l,col,M.PLAIN);Pp(0,yb+bh*0.74,l*0.33,w*1.01,bh*0.3,l*0.3,col,M.GLASS);Pp(0,yb+bh*0.74,-l*0.12,w*1.01,bh*0.22,l*0.42,col,M.GLASS);
    Pp(0,yb+0.15,l/2-0.03,w*0.98,0.26,0.12,DARK,M.PLAIN);
    for(const s of [-1,1]){Pp(s*(w/2-0.3),yb+0.55,l/2+0.01,0.4,0.16,0.06,hl,M.EMIS);Pp(s*(w/2-0.2),yb+0.7,-l/2-0.01,0.3,0.25,0.06,tl,M.EMIS);}
  }else{
    Pp(0,yb+1.1,l/2-1.1,w,2.2,2.2,col,M.PLAIN);Pp(0,yb+1.65,l/2-0.55,w*1.01,0.85,1.15,col,M.GLASS);
    Pp(0,yb+1.55,-1.05,w*1.03,ht-yb-0.1,l-2.5,C3(0xe6e4de),M.PLAIN);Pp(0,yb+0.15,l/2-0.03,w*0.98,0.28,0.12,DARK,M.PLAIN);
    for(const s of [-1,1]){Pp(s*(w/2-0.3),yb+0.55,l/2+0.01,0.42,0.16,0.06,hl,M.EMIS);Pp(s*(w/2-0.2),yb+0.6,-l/2-0.01,0.3,0.25,0.06,tl,M.EMIS);}
  }
  const wz=l/2-(l>6?1.15:0.8),wx=w/2-0.13,st=c.steer*0.45;
  for(const s of [-1,1]){Pp(s*wx,0.33,wz,0.3,0.64,0.64,TIRE,M.PLAIN,h-st);Pp(s*wx,0.33,-wz,0.3,0.64,0.64,TIRE,M.PLAIN);if(l>6)Pp(s*wx,0.33,-wz+1.3,0.3,0.64,0.64,TIRE,M.PLAIN);}
  BA.push(X,Y+0.04,Z,h,w+0.5,0.02,l+0.5,0,0.5,0,0,M.SHADOW);
  if(lit&&nt>0.25){const k=nt;BG.push(X+sn*(l/2+7.4),Y+0.05,Z+cs*(l/2+7.4),h,5.6,0.02,14.8,0,0.5*k,0.44*k,0.33*k,M.CONE);}
}
function drawPed(p){
  const h=p.h,cs=Math.cos(h),sn=Math.sin(h),bp=p.bp||0,cb=Math.cos(bp),sb=Math.sin(bp),k=p.sc||1,X=p.x,Y=p.y+0.16*Math.abs(sb),Z=p.z;
  const part=(lx,ly,lz,sx,sy,sz,cc,pt)=>{lx*=k;ly*=k;lz*=k;const y2=ly*cb-lz*sb,z2=ly*sb+lz*cb;BO.push(X+lx*cs+z2*sn,Y+y2,Z-lx*sn+z2*cs,h,sx*k,sy*k,sz*k,pt+bp,cc[0],cc[1],cc[2],M.PLAIN);};
  const sw=Math.sin(p.ph)*p.amp;
  for(const s of [-1,1]){const a=sw*s;part(0.12*s,0.88-0.42*Math.cos(a),-0.42*Math.sin(a),0.2,0.84,0.22,p.pants,a);}
  part(0,1.17,0,0.5,0.62,0.28,p.shirt,0);
  for(const s of [-1,1]){const a=-sw*s*0.85;part(0.33*s,1.44-0.3*Math.cos(a),-0.3*Math.sin(a),0.14,0.6,0.16,p.jacket?p.shirt:p.skin,a);}
  part(0,1.64,0,0.27,0.29,0.27,p.skin,0);part(0,1.8,-0.02,0.29,0.08,0.3,p.hair,0);
  if(p===player)part(0,1.86,0.06,0.31,0.05,0.36,C3(0x1d1f24),0);
  BA.push(X,ground(X,Z)+0.04,Z,0,0.9,0.02,0.9,0,0.38,0,0,M.SHADOW);
}
function marker(x,z,c){BG.push(x,1.4,z,0,2.4,2.8,2.4,0,c[0]*0.35,c[1]*0.35,c[2]*0.35,M.GLOW);BG.push(x,0.24,z,0,5,0.02,5,0,c[0]*0.9,c[1]*0.9,c[2]*0.9,M.RING);
  BO.push(x,2.4+Math.sin(G.simT*2.2+x)*0.2,z,G.simT*1.6,0.62,0.62,0.62,0.785,c[0],c[1],c[2],M.EMIS);}
function beam(x,z,c,r=7){BG.push(x,28,z,0,2.6,56,2.6,0,c[0]*0.55,c[1]*0.55,c[2]*0.55,M.BEAM);BG.push(x,0.24,z,0,r,0.02,r,0,c[0],c[1],c[2],M.RING);}
function drawWorldExtras(){
  const t=G.simT,nt=ENV.nt;
  if(G.state!=='title'){
    if(!MS)for(const s of SITES)if(t>=s.cd)marker(s.x,s.z,s.c3);
    if(player.car)for(const r of REPAIRS)marker(r.x,r.z,[0.45,0.95,0.6]);
    BG.push(SAFE.x,0.24,SAFE.z,0,3.6,0.02,3.6,0,0.55,0.55,0.55,M.RING);
    if(MS){const tg=MS.target;
      if(MS.k==='race'){for(let i=MS.ci;i<Math.min(MS.ci+2,MS.cps.length);i++){const cp=MS.cps[i],k=i===MS.ci?1:0.35;beam(cp.x,cp.z,mulC(MS.c3,k),12);
        for(const [a,b] of [[-6.5,-6.5],[6.5,6.5],[-6.5,6.5],[6.5,-6.5]])BO.push(cp.x+a,2.2,cp.z+b,0,0.5,4.4,0.5,0,MS.c3[0]*k,MS.c3[1]*k,MS.c3[2]*k,M.EMIS);}}
      else if(tg)beam(tg.x,tg.z,MS.c3);}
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
  for(const q of props){const sp=Math.sin(q.p),cp=Math.cos(q.p),Ln=5.6;BO.push(q.x+Math.sin(q.h)*sp*Ln/2,0.15+cp*Ln/2+0.11,q.z+Math.cos(q.h)*sp*Ln/2,q.h,0.22,Ln,0.22,q.p,PL.metal[0],PL.metal[1],PL.metal[2],M.PLAIN);}
  for(const p of parts){const u=p.t/p.life,s=lerp(p.s0,p.s1,u);
    if(p.m===M.SMOKE)BA.push(p.x,p.y,p.z,p.t*0.7,s,s,s,0,p.c[0],p.c[1],p.c[2],M.SMOKE+clamp(p.a0*(1-u),0,1)*0.95);
    else if(p.m===M.GLOW){const k=1-u;BG.push(p.x,p.y,p.z,0,s,s,s,0,p.c[0]*k,p.c[1]*k,p.c[2]*k,M.GLOW);}
    else BO.push(p.x,p.y,p.z,p.t*5,s,s,s,p.t*4,p.c[0],p.c[1],p.c[2],p.m);}
}
const VP=new Float32Array(16),PR=new Float32Array(16),VW=new Float32Array(16),IVP=new Float32Array(16),FR=new Float32Array(24);
function render(){
  const cw=cv.clientWidth||innerWidth,ch=cv.clientHeight||innerHeight,dpr=Math.min(devicePixelRatio||1,Q.dpr)*G.rs;
  const W2=Math.max(2,Math.round(cw*dpr)),H2=Math.max(2,Math.round(ch*dpr));
  if(cv.width!==W2||cv.height!==H2){cv.width=W2;cv.height=H2;}
  gl.viewport(0,0,W2,H2);
  const env=skyEnv(G.hour);
  m4.persp(PR,cam.fov,W2/H2,0.35,Q.dist*(G.state==='title'?2.4:1.7));m4.look(VW,cam.x,cam.y,cam.z,cam.tx,cam.ty,cam.tz);m4.mul(VP,PR,VW);m4.inv(IVP,VP);frustum(VP,FR);
  BO.n=BA.n=BG.n=0;
  const dd=Q.dist*(G.state==='title'?1.45:1);
  for(const c of cars){const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz<dd*dd&&sphereIn(FR,c.x,1.5,c.z,c.m.l))drawCar(c);}
  for(const p of peds){const dx=p.x-cam.x,dz=p.z-cam.z;if(dx*dx+dz*dz<dd*dd*0.5&&sphereIn(FR,p.x,1,p.z,1.5))drawPed(p);}
  if(!player.car&&G.state!=='title')drawPed(player);
  drawWorldExtras();
  gl.clearColor(env.fog[0],env.fog[1],env.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.useProgram(SKY.p);const su=SKY.u;
  gl.uniformMatrix4fv(su.uIVP,false,IVP);gl.uniform3f(su.uCam,cam.x,cam.y,cam.z);gl.uniform3fv(su.uSunD,env.sunD);gl.uniform3fv(su.uSunC,env.sunC);
  gl.uniform3fv(su.uZen,env.zen);gl.uniform3fv(su.uHor,env.hor);gl.uniform1f(su.uNt,env.nt);gl.uniform1f(su.uT,G.simT);
  gl.bindVertexArray(skyVAO);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);
  gl.useProgram(BOX.p);const u=BOX.u;
  gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3f(u.uCam,cam.x,cam.y,cam.z);gl.uniform3fv(u.uSun,env.sun);gl.uniform3fv(u.uSunC,env.sunC);
  gl.uniform3fv(u.uAmbS,env.ambS);gl.uniform3fv(u.uAmbG,env.ambG);gl.uniform3fv(u.uFog,env.fog);gl.uniform3fv(u.uHor,env.hor);
  const fs=dd*0.2;gl.uniform1f(u.uFogS,fs);gl.uniform1f(u.uFogK,1.5/(dd*0.95-fs));gl.uniform1f(u.uT,G.simT);gl.uniform1f(u.uNt,env.nt);gl.uniform1f(u.uGlow,1);
  SO.draw(FR,cam.x,cam.z,dd);BO.draw();
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);BA.draw();
  gl.blendFunc(gl.ONE,gl.ONE);
  if(env.nt>0.02){gl.uniform1f(u.uGlow,env.nt);SG.draw(FR,cam.x,cam.z,dd*0.75);gl.uniform1f(u.uGlow,1);}
  BG.draw();
  gl.disable(gl.BLEND);gl.depthMask(true);
}

// ---------- HUD ----------
const setText=(el,t)=>{if(el._t!==t){el._t=t;el.textContent=t;}};
const setW=(el,f)=>{const v=Math.round(clamp(f,0,1)*1000)/10+'%';if(el._w!==v){el._w=v;el.style.width=v;}};
const show=(el,on)=>{if(el._s!==on){el._s=on;el.hidden=!on;}};
let shownMoney=0,bannerT=0,useTouch=IS_TOUCH;
function toast(msg,cls){const box=$('toasts'),el=document.createElement('div');el.className='toast'+(cls?' '+cls:'');el.textContent=msg;box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),2600);}
function banner(t,s,kind){$('bT').textContent=t;$('bS').textContent=s||'';$('banner').className='on'+(kind==='bad'?' bad':'');bannerT=3;}
const TIPS={start:useTouch=>useTouch?'左下拖动移动，靠近车辆点「上车」':'WASD 移动，靠近车辆按 F 上车',
  drive:u=>u?'摇杆开车，按住「氮气」加速，「漂移」甩尾':'Shift 氮气，空格漂移，F 下车',
  heat:()=>'躲开警车视线一段时间，警戒就会下降',mission:()=>'跟着光柱和小地图上的路线走'};
function tip(k){if(G.tips[k])return;G.tips[k]=1;save();setTimeout(()=>toast(TIPS[k](useTouch)),k==='start'?900:300);}
const mm=$('mm'),mmc=mm.getContext('2d');
function gpsRoute(x0,z0,x1,z1){const [k0,m0]=nodeOf(x0,z0),[k1,m1]=nodeOf(x1,z1),pts=[[x0,z0],[k0*P,m0*P]];
  if(Math.abs(k1-k0)>=Math.abs(m1-m0))pts.push([k1*P,m0*P]);else pts.push([k0*P,m1*P]);pts.push([k1*P,m1*P],[x1,z1]);return pts;}
const css=c=>`rgb(${c[0]*255|0},${c[1]*255|0},${c[2]*255|0})`;
function iconChar(c,x,y,r,ch,fill,text){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();c.lineWidth=r*0.18;c.strokeStyle='rgba(0,0,0,.6)';c.stroke();
  c.fillStyle=text||'#111';c.font=`700 ${Math.round(r*1.15)}px ${getComputedStyle(document.body).fontFamily}`;c.textAlign='center';c.textBaseline='middle';c.fillText(ch,x,y+r*0.05);}
function drawMinimap(){
  const S=mm.clientWidth||140,dpr=Math.min(2,devicePixelRatio||1),px=Math.max(64,Math.round(S*dpr));if(mm.width!==px){mm.width=mm.height=px;}
  const c=mmc,R2=px/2,pp=player.car||player,sp=player.car?player.car.spd:0;
  const zoom=(player.car?lerp(1.15,0.7,clamp(sp/45,0,1)):1.6)*(px/150),rot=-HPI-Math.atan2(Math.cos(cam.yaw),Math.sin(cam.yaw));
  const cr=Math.cos(rot),sr=Math.sin(rot);
  const to=(x,z)=>{const dx=x-pp.x,dz=z-pp.z;return [R2+(dx*cr-dz*sr)*zoom,R2+(dx*sr+dz*cr)*zoom];};
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);c.save();c.beginPath();c.arc(R2,R2,R2,0,TAU);c.clip();
  c.fillStyle='#173b4a';c.fillRect(0,0,px,px);
  c.save();c.translate(R2,R2);c.rotate(rot);c.scale(zoom,zoom);c.translate(-pp.x,-pp.z);c.drawImage(mapImg,-MAPO,-MAPO,MAPW/MAPS,MAPW/MAPS);
  if(MS&&MS.target){const tg=MS.target,pts=gpsRoute(pp.x,pp.z,tg.x,tg.z);c.strokeStyle=css(MS.c3);c.lineWidth=4*dpr/zoom;c.lineJoin='round';c.globalAlpha=0.85;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();c.globalAlpha=1;}
  c.restore();
  const ir=7*dpr;
  const icon=(x,z,ch,fill,edge)=>{let [sx,sy]=to(x,z);const dx=sx-R2,dy=sy-R2,d=Math.hypot(dx,dy),lim=R2-ir-2;if(d>lim){if(!edge)return;sx=R2+dx/d*lim;sy=R2+dy/d*lim;}iconChar(c,sx,sy,ir,ch,fill);};
  if(!MS)for(const s of SITES)if(G.simT>=s.cd)icon(s.x,s.z,s.ch,css(s.c3),true);
  icon(SAFE.x,SAFE.z,'家','#f4f1ea',true);for(const r of REPAIRS)icon(r.x,r.z,'修','#7fe0a0',false);
  for(const o of cars){if(o.mode==='police'&&o.chase&&!o.dead){const [sx,sy]=to(o.x,o.z);if(Math.hypot(sx-R2,sy-R2)<R2-3){c.beginPath();c.arc(sx,sy,3.6*dpr,0,TAU);c.fillStyle=(G.simT*6|0)%2?'#ff3b30':'#3d8bff';c.fill();}}
    else if(o.mine&&!o.dead&&o!==player.car){const [sx,sy]=to(o.x,o.z);if(Math.hypot(sx-R2,sy-R2)<R2-3){c.fillStyle='#ff6a3d';c.fillRect(sx-3*dpr,sy-3*dpr,6*dpr,6*dpr);}}}
  if(MS&&MS.target){const [sx0,sy0]=to(MS.target.x,MS.target.z),dx=sx0-R2,dy=sy0-R2,d=Math.hypot(dx,dy),lim=R2-ir-2,k=d>lim?lim/d:1;
    c.beginPath();c.arc(R2+dx*k,R2+dy*k,ir*(0.8+0.15*Math.sin(G.simT*6)),0,TAU);c.fillStyle=css(MS.c3);c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();}
  const a=Math.atan2(Math.cos(player.car?player.car.h:player.h),Math.sin(player.car?player.car.h:player.h))+rot;
  c.save();c.translate(R2,R2);c.rotate(a+HPI);c.beginPath();c.moveTo(0,-8*dpr);c.lineTo(6*dpr,7*dpr);c.lineTo(0,4*dpr);c.lineTo(-6*dpr,7*dpr);c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=1.5*dpr;c.strokeStyle='#111';c.stroke();c.restore();
  const [nx,ny]=to(pp.x,pp.z-1000),nd=Math.hypot(nx-R2,ny-R2)||1,nrx=R2+(nx-R2)/nd*(R2-9*dpr),nry=R2+(ny-R2)/nd*(R2-9*dpr);
  c.fillStyle='#fff';c.font=`800 ${11*dpr}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('N',nrx,nry);
  c.restore();
}
const LABELS=[['市中心',286,206],['中城',140,140],['港口区',604,360],['运河',300,442],['海滨',430,652],['南岸',320,515],['北山',300,28],['西岭',40,300],['东坡',548,230],['灯塔',-41,-64]];
function drawBigMap(){
  const cvs=$('bm'),r=cvs.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);cvs.width=Math.max(2,r.width*dpr|0);cvs.height=Math.max(2,r.height*dpr|0);
  const c=cvs.getContext('2d'),x0=-70,z0=-75,ww=770,wh=760,s=Math.min(cvs.width/ww,cvs.height/wh),ox=(cvs.width-ww*s)/2,oz=(cvs.height-wh*s)/2;
  const to=(x,z)=>[ox+(x-x0)*s,oz+(z-z0)*s];
  c.fillStyle='#173b4a';c.fillRect(0,0,cvs.width,cvs.height);
  c.save();c.translate(ox,oz);c.scale(s,s);c.translate(-x0,-z0);c.drawImage(mapImg,-MAPO,-MAPO,MAPW/MAPS,MAPW/MAPS);
  const pp=player.car||player;
  if(MS&&MS.target){const pts=gpsRoute(pp.x,pp.z,MS.target.x,MS.target.z);c.strokeStyle=css(MS.c3);c.lineWidth=5/s*dpr;c.lineJoin='round';c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();}
  c.restore();
  c.font=`700 ${Math.round(14*dpr)}px ${getComputedStyle(document.body).fontFamily}`;c.textAlign='center';c.textBaseline='middle';
  for(const [t,x,z] of LABELS){const [sx,sy]=to(x,z);c.lineWidth=4*dpr;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(t,sx,sy);c.fillStyle='#fff';c.fillText(t,sx,sy);}
  const ir=10*dpr,lab=(x,z,ch,fill,name)=>{const [sx,sy]=to(x,z);iconChar(c,sx,sy,ir,ch,fill);if(name){c.font=`600 ${Math.round(12*dpr)}px ${getComputedStyle(document.body).fontFamily}`;c.textAlign='left';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(name,sx+ir+4*dpr,sy);c.fillStyle='#fff';c.fillText(name,sx+ir+4*dpr,sy);c.textAlign='center';}};
  for(const st of SITES)lab(st.x,st.z,st.ch,css(st.c3),st.name);
  lab(SAFE.x,SAFE.z,'家','#f4f1ea','安全屋');for(const r of REPAIRS)lab(r.x,r.z,'修','#7fe0a0','修车厂');lab(DROP.x,DROP.z,'仓','#cfd6dd','码头仓库');
  if(MS&&MS.target){const [sx,sy]=to(MS.target.x,MS.target.z);c.beginPath();c.arc(sx,sy,ir*0.9,0,TAU);c.fillStyle=css(MS.c3);c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();}
  for(const o of cars)if(o.mode==='police'&&o.chase&&!o.dead){const [sx,sy]=to(o.x,o.z);c.beginPath();c.arc(sx,sy,4*dpr,0,TAU);c.fillStyle='#ff3b30';c.fill();}
  const [px,py]=to(pp.x,pp.z),hh=player.car?player.car.h:player.h;c.save();c.translate(px,py);c.rotate(Math.atan2(Math.cos(hh),Math.sin(hh))+HPI);
  c.beginPath();c.moveTo(0,-11*dpr);c.lineTo(8*dpr,9*dpr);c.lineTo(0,5*dpr);c.lineTo(-8*dpr,9*dpr);c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();c.restore();
}
function updateHUD(dt){
  if(bannerT>0){bannerT-=dt;if(bannerT<=0&&G.state==='play')$('banner').className='';}
  if(G.state==='title'||G.state==='pause')return;
  shownMoney+=(G.money-shownMoney)*Math.min(1,dt*6);if(Math.abs(G.money-shownMoney)<1)shownMoney=G.money;
  setText($('money'),'$'+fmt(shownMoney));
  const hh=Math.floor(G.hour),mi=Math.floor((G.hour-hh)*12)*5;setText($('clk'),String(hh).padStart(2,'0')+':'+String(mi).padStart(2,'0'));
  const lvl=heatLevel(),hb=$('heat').children;for(let i=0;i<5;i++){const on=i<lvl;if(hb[i]._on!==on){hb[i]._on=on;hb[i].className=on?'on':'';}}
  const chasing=lvl>0&&G.evade<0.05;if($('heat')._c!==chasing){$('heat')._c=chasing;$('heat').className=chasing?'chase':'';}
  setW($('hp').firstElementChild,player.hp/100);
  const car=player.car;show($('chp'),!!car);if(car)setW($('chp').firstElementChild,car.hp/100);
  show($('speedo'),!!car);if(car){setText($('spd'),String(Math.round(car.spd*3.6)));setW($('nit').firstElementChild,G.nitro);}
  if(MS){show($('obj'),true);const pp=player.car||player,d=MS.target?Math.hypot(MS.target.x-pp.x,MS.target.z-pp.z):0;
    setText($('objT'),MS.title+(MS.timed?'  '+Math.ceil(MS.t)+'s':''));setText($('objS'),MS.text+(MS.target?' · '+Math.round(d)+'m':''));$('objT').classList.toggle('low',MS.timed&&MS.t<10);}
  else show($('obj'),false);
  show($('bust'),G.bustT>0.05);if(G.bustT>0.05)setW($('bust').querySelector('b'),G.bustT/2.6);
  show($('evade'),lvl>0&&G.evade>0.04);if(lvl>0)setW($('evade').querySelector('b'),G.evade);
  const ca=contextAction(),nc=!car&&player.state==='foot'?nearestCar():null;
  if(useTouch){
    setText($('bA'),car?'氮气':'冲刺');show($('bB'),!!car);show($('bH'),!!car);
    show($('bE'),!!car||!!nc);setText($('bE'),car?'下车':'上车');
    show($('bX'),!!ca);if(ca)setText($('bX'),ca.label);show($('prompt'),false);
  }else{
    let t='';if(ca)t='E|'+ca.label;else if(nc)t='F|上车';
    show($('prompt'),!!t);if(t){const [k,l]=t.split('|');setText($('pk'),k);setText($('pl'),l);}
  }
  drawMinimap();
}

// ---------- flow ----------
function enableTouch(){if(useTouch&&$('app').classList.contains('touch'))return;useTouch=true;$('app').classList.add('touch');if(G.state!=='title')$('touch').hidden=false;}
function startGame(){
  if(G.state!=='title')return;auInit();
  $('title').hidden=true;$('hud').hidden=false;if(useTouch){$('touch').hidden=false;$('app').classList.add('touch');}
  fadeTo(()=>{G.state='play';G.hour=G.startHour;for(let i=cars.length-1;i>=0;i--)if(cars[i].mode!=='traffic')cars.splice(i,1);peds.length=0;
    respawnAtSafe();spawnT=0;for(let i=0;i<6;i++)spawner();tip('start');});
}
function setPaused(on){
  if(on&&G.state==='play'){G.state='pause';$('pause').hidden=false;
    $('stats').textContent=`完成任务 ${G.stats.missions} · 抢车 ${G.stats.stolen} 次 · 甩掉警察 ${G.stats.escaped} 次 · 最高时速 ${G.stats.top} km/h · 最佳漂移 ${G.stats.drift} 分`;
    syncSeg();if(AU.ctx)AU.ctx.suspend().catch(()=>{});}
  else if(!on&&G.state==='pause'){G.state='play';$('pause').hidden=true;if(AU.ctx)AU.ctx.resume().catch(()=>{});}
}
function syncSeg(){for(const b of $('qSeg').children)b.classList.toggle('on',+b.dataset.q===G.qi);for(const b of $('sSeg').children)b.classList.toggle('on',(b.dataset.s==='1')===G.sound);}
function openMap(){if(G.state!=='play')return;G.state='map';$('bigmap').hidden=false;drawBigMap();}
function closeMap(){$('bigmap').hidden=true;if(G.state==='map')G.state='play';}
function act(k){
  if(G.state!=='play')return;
  if(k==='enter'){if(player.car)exitCar(false);else if(player.state==='foot'){const c=nearestCar();if(c)enterCar(c);}}
  else if(k==='use'){const a=contextAction();if(a)a.fn();}
  else if(k==='horn'&&player.car){sfx('horn');const c=player.car;for(const p of peds)if(Math.hypot(p.x-c.x,p.z-c.z)<12)scare(p,c.x,c.z,Math.sin(c.h),Math.cos(c.h));}
}
function setupUI(){
  $('go').onclick=startGame;
  for(const id of ['help1','help2'])$(id).onclick=()=>{$('help').hidden=false;};
  $('helpX').onclick=()=>{$('help').hidden=true;};
  $('pz').onclick=()=>setPaused(true);$('resume').onclick=()=>setPaused(false);
  $('home').onclick=()=>{if(G.heat>=1){toast('被警方追捕时不能回安全屋');setPaused(false);return;}setPaused(false);fadeTo(respawnAtSafe);};
  for(const b of $('qSeg').children)b.onclick=()=>{G.qi=+b.dataset.q;Q=QUAL[G.qi];G.rs=1;save();syncSeg();};
  for(const b of $('sSeg').children)b.onclick=()=>{setSound(b.dataset.s==='1');syncSeg();};
  mm.addEventListener('pointerdown',e=>{e.stopPropagation();openMap();});$('bmX').onclick=closeMap;
  const hold=(el,k)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();btn[k]=true;el.classList.add('on');try{el.setPointerCapture(e.pointerId);}catch(_){}});
    const rel=()=>{btn[k]=false;el.classList.remove('on');};for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,rel);};
  const tap=(el,fn)=>el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn();el.classList.add('on');setTimeout(()=>el.classList.remove('on'),140);});
  hold($('bA'),'A');hold($('bB'),'B');tap($('bE'),()=>act('enter'));tap($('bH'),()=>act('horn'));tap($('bX'),()=>act('use'));
  const app=$('app'),knob=$('knob'),jb=$('joy');
  app.addEventListener('pointerdown',e=>{
    if(G.state!=='play'||e.target.closest('button,canvas#mm,.modal'))return;
    if(e.pointerType==='touch'||e.pointerType==='pen'){enableTouch();
      if(e.clientX<innerWidth*0.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.vx=joy.vy=0;jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';knob.style.transform='';jb.classList.add('on');$('joyHint').hidden=true;}
      else if(drag.id===null){drag.id=e.pointerId;drag.lx=e.clientX;drag.ly=e.clientY;}}
    else{drag.id=e.pointerId;drag.lx=e.clientX;drag.ly=e.clientY;}
  });
  addEventListener('pointermove',e=>{
    if(e.pointerId===joy.id){let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const r=Math.hypot(dx,dy),RR=52;if(r>RR){dx*=RR/r;dy*=RR/r;}joy.vx=dx/RR;joy.vy=-dy/RR;knob.style.transform=`translate(${dx}px,${dy}px)`;}
    else if(e.pointerId===drag.id){cam.dx+=e.clientX-drag.lx;cam.dy+=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY;}
  });
  const up=e=>{if(e.pointerId===joy.id){joy.id=null;joy.vx=joy.vy=0;jb.classList.remove('on');}if(e.pointerId===drag.id)drag.id=null;};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  addEventListener('keydown',e=>{
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&G.state!=='title')e.preventDefault();
    if(e.repeat){keys[e.code]=true;return;}keys[e.code]=true;
    if(G.state==='title'){if(e.code==='Enter')startGame();return;}
    if(e.code==='Escape'||e.code==='KeyP'){if(G.state==='map')closeMap();else if(!$('help').hidden)$('help').hidden=true;else setPaused(G.state==='play');return;}
    if(e.code==='KeyM'){if(G.state==='map')closeMap();else openMap();return;}
    if(e.code==='KeyF')act('enter');else if(e.code==='KeyE'||e.code==='Enter')act('use');else if(e.code==='KeyH')act('horn');
  });
  addEventListener('keyup',e=>{keys[e.code]=false;});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false;btn.A=btn.B=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='play')setPaused(true);});
  const portrait=()=>{$('rot').hidden=!(IS_TOUCH&&innerHeight>innerWidth);};portrait();addEventListener('resize',portrait);
  const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Big+Shoulders+Stencil+Display:wght@700;800&family=ZCOOL+QingKe+HuangYou&display=swap';document.head.appendChild(fl);
}

// ---------- loop ----------
let last=0,pfAcc=0,pfN=0;
function tick(dt){
  if(G.state==='play'||G.state==='title'||G.state==='busted'||G.state==='downed'){readInput();const n=Math.ceil(dt/0.02),h=dt/n;for(let i=0;i<n;i++)step(h);}
  updateCamera(dt);updateHUD(dt);auUpdate();
  pfAcc+=dt;pfN++;if(pfAcc>2){const avg=pfAcc/pfN;if(avg>0.026&&G.rs>0.6)G.rs=Math.max(0.6,G.rs-0.1);else if(avg<0.018&&G.rs<1)G.rs=Math.min(1,G.rs+0.05);pfAcc=0;pfN=0;}
}
function frame(now){
  if(!window.__NOLOOP)requestAnimationFrame(frame);
  const dt=last?Math.min(0.05,(now-last)/1000):1/60;last=now;
  tick(dt);render();
}
function start(data){
  load();
  if(data&&typeof data==='object'){if(typeof data.money==='number')G.money=data.money;if(data.stats&&typeof data.stats==='object')Object.assign(G.stats,data.stats);if(typeof data.hour==='number')G.hour=data.hour;}
  Q=QUAL[G.qi];shownMoney=G.money;G.startHour=typeof data?.hour==='number'?data.hour:16;G.hour=17.7;
  try{window.claude?.hot?.snapshot?.(()=>({money:G.money,stats:G.stats,hour:G.hour}));}catch(e){}
  setupUI();syncSeg();
  player.x=SAFE.sx;player.z=SAFE.sz;
  for(let i=0;i<8;i++)spawner();
  for(let i=0;i<30;i++)step(1/30);
  window.__ib={G,cars,peds,player,cam,keys,btn,inp,tick,render,step,startGame,act,enterCar,exitCar,nearestCar,startMission:k=>startMission(SITES.find(s=>s.k===k)),addHeat,getMS:()=>MS,setPaused,openMap,closeMap,heatLevel,SITES,SAFE,explode};
  if(!window.__NOLOOP)requestAnimationFrame(frame);else render();
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
