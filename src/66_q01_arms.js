// ================= arms: a baseball bat (melee), a pump shotgun (pellet spread) and Molotov cocktails (thrown, fire on landing) =================
// Weapons live in WEAPONS / WORDER (55_combat.js); this block adds three more, their models in the hand, sounds, the fire,
// bats lying around the city, and the switch to a gun you can fire out of a car window when you get in with something else.
Object.assign(WEAPONS,{
  bat:{k:'bat',name:'球棒',melee:true,dmg:34,mag:0,price:120,desc:'挥一下比拳头狠得多，能把人打翻在地'},
  shotgun:{k:'shotgun',name:'霰弹枪',dmg:13,pel:7,spread:0.1,rate:0.85,range:17,mag:6,reload:2.2,auto:false,price:1800,ammoPrice:90,pack:12,snd:'shot',
    desc:'近距离一枪打倒一片，远了就散 · 弹仓 6 发，送 12 发'},
  molotov:{k:'molotov',name:'燃烧瓶',throw:true,rate:0.9,range:24,mag:5,price:150,desc:'扔出去落地起火，烧人也烧车'}});
WEAPONS.pistol.car=WEAPONS.smg.car=true; // the only two that make sense out of a car window (drive-by)
WEAPONS.pistol.desc='稳，准，便宜 · 弹匣 12 发，送 24 发子弹';WEAPONS.smg.desc='连发，近距离火力猛 · 弹匣 30 发，送 60 发子弹';
WORDER.splice(1,0,'bat');WORDER.push('shotgun','molotov');
const ARMS={foot:null,auto:null,throwT:0,rel:false,pend:null,emT:0,outT:0,pburn:0},BAT={t:0,hit:false},FLY=[],FIRES=[],BURN=[];
const WOODC=C3(0x5a3a22),BATC=C3(0xc99a62),GRIPC=C3(0x1c1c1c),BOTC=C3(0x3f6a3a),RAGC=C3(0xff9a3a),GUNC2=C3(0x2a2b30);
// a weapon can be picked: owned, a Molotov only while you have one left, and only guns for the car window while driving
function wpnUsable(k){if(k==='fist')return true;const a=G.arms[k],W=WEAPONS[k];if(!a||!W)return false;if(W.throw&&!(a.mag>0))return false;return !player.car||!!W.car;}
function anyArms(){for(const k in G.arms)if(G.arms[k])return true;return false;}
function wpnLabel(){const k=G.wi,W=WEAPONS[k],a=G.arms[k];if(k==='fist'||!a)return '拳头';if(W.melee)return W.name;if(W.throw)return W.name+'  ×'+a.mag;
  return W.name+'  '+a.mag+' / '+a.ammo+(GUNST.reload>0?'  换弹…':'');}
function atkLabel(){const W=WEAPONS[G.wi];return armed()?(W.throw?'扔':'开枪'):G.wi==='bat'&&G.arms.bat?'挥棒':'打';}
function selectWeapon(k){if(!wpnUsable(k)||G.wi===k)return false;G.wi=k;GUNST.reload=0;ARMS.foot=null;sfx('blip');save();return true;}
function asfx(k,v=1){if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{switch(k){
    case 'sg':noise(0.4,1500,0.95*v);noise(0.07,5200,0.4*v,'highpass');tone('sine',90,32,0.3,0.65*v);noise(0.05,2600,0.3*v,'bandpass',0.42);noise(0.07,1400,0.34*v,'bandpass',0.58);break;
    case 'swing':noise(0.2,900,0.22*v,'bandpass');break;
    case 'bat':noise(0.1,520,0.6*v);tone('triangle',240,90,0.12,0.3*v);break;
    case 'batcar':tone('triangle',380,170,0.3,0.22*v);noise(0.12,1600,0.3*v,'bandpass');break;
    case 'flick':noise(0.04,3800,0.12,'highpass');tone('sine',420,700,0.12,0.04);break;
    case 'burst':noise(0.7,650,0.7*v);noise(0.3,3200,0.25*v,'highpass');tone('sine',70,40,0.5,0.35*v);break;
  }}catch(e){}}
const vol=(x,z)=>clamp(1-Math.hypot(x-cam.x,z-cam.z)/90,0.15,1);
// ---- baseball bat: the punch button / Q swings it (65_extras punch() hands over here) ----
function batSwing(){
  if(G.wi!=='bat'||!G.arms.bat)return false;const p=player;if(BAT.t>0||p.car||p.state!=='foot')return true;
  BAT.t=0.5;BAT.hit=false;asfx('swing');
  // turn to the nearest person in a wide arc in front, so the swing lands
  const fx=Math.sin(p.h),fz=Math.cos(p.h);let best=null,bd=3.2;
  for(const q of peds){if(q.state==='down'||q.ko||q.hidden)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>-0.1){bd=d;best=q;}}
  if(best)p.h=Math.atan2(best.x-p.x,best.z-p.z);return true;
}
function batHit(){
  const p=player,fx=Math.sin(p.h),fz=Math.cos(p.h);let best=null,bd=2.7;
  for(const q of peds){if(q.state==='down'||q.ko||q.hidden||q.hid||(q.mission&&!q.team&&!q.boss))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>0.3){bd=d;best=q;}}
  if(best){const q=best,W=WEAPONS.bat;shootPed(q,W.dmg,p.x,p.z,true);if(!q.ko&&q.state!=='down')knock(q,{vx:fx*6.5,vz:fz*6.5,spd:6.5},false);else if(q.ko){q.vx+=fx*2;q.vz+=fz*2;}
    asfx('bat');sfx('thud',0.7);cam.shake=Math.min(0.6,cam.shake+0.3);
    for(const o of peds)if(o!==q&&Math.hypot(o.x-p.x,o.z-p.z)<16)scare(o,p.x,p.z,fx,fz);
    if(q.team==='cop')addHeat(heatLevel()<1?1.1:0.3);
    else if(!q.team){let cop=false;for(const c of cars)if(c.mode==='police'&&!c.dead&&Math.hypot(c.x-p.x,c.z-p.z)<45)cop=true;for(const o of peds)if(o.team==='cop'&&!o.ko&&Math.hypot(o.x-p.x,o.z-p.z)<30)cop=true;
      if(cop)addHeat(1);else if(rnd()<0.35&&!(MS&&MS.story)){toast('有路人报警了','r');addHeat(0.6);}}
    return;}
  // no one there: a car in front takes a dent
  for(const c of cars){if(c.dead||c.sunk)continue;const hx=p.x+fx*1.5,hz=p.z+fz*1.5,d=Math.hypot(c.x-hx,c.z-hz);if(d>Math.max(c.m.w,c.m.l)*0.55)continue;
    if(c.mission&&!hostileCar(c,heatLevel()))continue;
    carDent(c,7,hx,hz);c.hp-=4;if(c.hp<=0&&!c.boomT)c.boomT=0.05;c.byPlayer=G.simT;fxp('spark',hx,p.y+1,hz);asfx('batcar');
    if(c.mode==='police')addHeat(heatLevel()<1?1:0.2);break;}
}
// ---- shotgun: seven pellets in a narrow cone; whatever is first along each one takes it ----
function sgTip(o){const h=o.h,cs=Math.cos(h),sn=Math.sin(h);return [o.x-0.33*cs+1.3*sn,(o.y||0)+1.42,o.z+0.33*sn+1.3*cs];}
function rayHitPed(q,ox,oz,ux,uz){const rx=q.x-ox,rz=q.z-oz,al=rx*ux+rz*uz;if(al<=0)return -1;const pe=Math.abs(rx*uz-rz*ux);return pe<0.45?al:-1;}
function rayHitCar(c,ox,oz,ux,uz){const cs=Math.cos(c.h),sn=Math.sin(c.h),rx=ox-c.x,rz=oz-c.z;
  const o1=rx*cs-rz*sn,o2=rx*sn+rz*cs,d1=ux*cs-uz*sn,d2=ux*sn+uz*cs,hw=c.m.w/2+0.1,hl=c.m.l/2+0.1;let t0=0,t1=1e9;
  for(const [o,d,h] of [[o1,d1,hw],[o2,d2,hl]]){if(Math.abs(d)<1e-6){if(Math.abs(o)>h)return -1;continue;}let a=(-h-o)/d,b=(h-o)/d;if(a>b){const t=a;a=b;b=t;}t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return -1;}
  return t0;}
function inCar(c,x,z){const cs=Math.cos(c.h),sn=Math.sin(c.h),rx=x-c.x,rz=z-c.z;return Math.abs(rx*cs-rz*sn)<c.m.w/2+0.1&&Math.abs(rx*sn+rz*cs)<c.m.l/2+0.1;}
function armsFire(W,a){if(W.pel)sgFire(W,a);else if(W.throw)throwMolotov(W,a);}
function sgFire(W,a){
  if(GUNST.reload>0||GUNST.cool>0)return;
  if(a.mag<=0){if(a.ammo>0){GUNST.reload=W.reload;sfx('reload');}else if(G.simT-GUNST.dry>1.2){GUNST.dry=G.simT;sfx('click');toast('没子弹了，去黑市枪店买');}return;}
  a.mag--;GUNST.cool=W.rate;GUNST.flash=0.07;GUNST.lastShot=G.simT;asfx('sg');cam.shake=Math.min(0.6,cam.shake+0.22);
  const p=player,t=aimTargets();GUNST.lock=t;GUNST.lockT=0.8;
  if(t)p.h=Math.atan2(t.x-p.x,t.z-p.z);else p.h=cam.yaw;p.aimT=0.9;
  const [gx,gy,gz]=sgTip(p),R=W.range,lvl=heatLevel(),fx=Math.sin(p.h),fz=Math.cos(p.h),C=[];
  for(const q of peds){if(q.state==='down'||q.ko||q.hidden||q.hid||(q.mission&&!q.team&&!q.boss))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
    if(d>R+0.5||d<0.3||(dx*fx+dz*fz)<d*0.8)continue;if(d>3&&!los(p.x,p.z,q.x,q.z))continue;C.push({ped:q,dmg:0,n:0});}
  for(const c of cars){if(c.dead||c===p.car||c.sunk||(c.mission&&!hostileCar(c,lvl)))continue;const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);
    if(d>R+4||(dx*fx+dz*fz)<-2)continue;C.push({car:c,dmg:0,n:0});}
  for(let i=0;i<W.pel;i++){const ah=p.h+(rnd()-0.5)*2*W.spread,ux=Math.sin(ah),uz=Math.cos(ah);let bt=R,bo=null;
    for(const o of C){const tt=o.ped?rayHitPed(o.ped,p.x,p.z,ux,uz):rayHitCar(o.car,p.x,p.z,ux,uz);if(tt>=0&&tt<bt){bt=tt;bo=o;}}
    let wall=false;for(let d=1;d<bt;d+=1)if(pointBlocked(p.x+ux*d,p.z+uz*d,0.05)){bt=d;bo=null;wall=true;break;}
    const hx=p.x+ux*bt,hz=p.z+uz*bt,hy=bo?(bo.ped?bo.ped.y+0.9+rnd()*0.7:bo.car.y+0.5+rnd()*0.6):gy+(rnd()-0.6)*0.6;
    if(bo){bo.dmg+=W.dmg*(1-0.55*bt/R);bo.n++;bo.hx=hx;bo.hz=hz;}else if(wall)fxp('spark',hx,hy,hz);
    tracer(gx,gy,gz,hx,hy,hz,[1,0.8,0.45],0.05,0.022);}
  for(const o of C){if(!o.n)continue;
    if(o.ped){const q=o.ped,cv=coverHit(q,p.x,p.z,o.dmg);if(cv)continue;shootPed(q,o.dmg,p.x,p.z,true);
      if(q.ko){q.vx+=fx*3;q.vz+=fz*3;}else if(o.dmg>=40&&q.state!=='down')knock(q,{vx:fx*4.5,vz:fz*4.5,spd:4.5},false);}
    else{shootCar(o.car,o.dmg,true);try{shotDamage(o.car);}catch(e){}}}
  underFire(t?t.x:p.x+fx*8,t?t.z:p.z+fz*8);
  if(a.mag<=0&&a.ammo>0){GUNST.reload=W.reload;sfx('reload');}
  gunNoise(p.x,p.z);
}
// ---- Molotov cocktail: thrown in an arc at the locked target, or ahead; bursts into a pool of fire ----
function throwMolotov(W,a){
  const p=player;if(GUNST.cool>0||ARMS.throwT>0||p.car||p.state!=='foot')return;
  if(!(a.mag>0)){if(G.simT-GUNST.dry>1.2){GUNST.dry=G.simT;toast('燃烧瓶用完了，去黑市枪店买');}return;}
  a.mag--;GUNST.cool=W.rate;GUNST.lastShot=G.simT;save();
  const t=aimTargets();GUNST.lock=t;GUNST.lockT=0.8;p.h=t?Math.atan2(t.x-p.x,t.z-p.z):cam.yaw;p.aimT=0.45;
  let tx,tz;if(t){const ld=t.ped?0.4:0.3,vx=t.ped?(t.ped.vx||0):t.car.vx||0,vz=t.ped?(t.ped.vz||0):t.car.vz||0;tx=t.x+vx*ld;tz=t.z+vz*ld;}
  else{const fx=Math.sin(p.h),fz=Math.cos(p.h);let d=2;for(;d<15;d+=1)if(pointBlocked(p.x+fx*d,p.z+fz*d,0.2))break;tx=p.x+fx*(d-0.8);tz=p.z+fz*(d-0.8);}
  ARMS.throwT=0.4;ARMS.rel=false;ARMS.pend={tx,tz};asfx('flick');
}
function launch(){
  const p=player,o=ARMS.pend;ARMS.pend=null;ARMS.rel=true;if(!o)return;const cs=Math.cos(p.h),sn=Math.sin(p.h);
  const x=p.x-0.3*cs+0.3*sn,z=p.z+0.3*sn+0.3*cs,y=p.y+2.0,ty=ground(o.tx,o.tz)+0.15,d=Math.hypot(o.tx-x,o.tz-z),T=clamp(d/15,0.4,1.2),g=14;
  FLY.push({x,y,z,vx:(o.tx-x)/T,vz:(o.tz-z)/T,vy:(ty-y+0.5*g*T*T)/T,t:0,sp:rnd()*6});
  if(G.arms.molotov&&G.arms.molotov.mag<=0)ARMS.outT=0.5;
}
function burst(x,z){
  const y=ground(x,z);asfx('burst',vol(x,z));sfx('glass',vol(x,z));for(let i=0;i<22;i++)fxp('fire',x+(rnd()-0.5)*3,y+0.3,z+(rnd()-0.5)*3);fxp('smoke',x,y+1,z);
  if(FIRES.length>=4)FIRES.shift();const F={x,z,y,t:6.5,r:3.2,tick:0.35,em:0};FIRES.push(F);
  const lvl=heatLevel();
  for(const q of peds){if(q.ko||q.hidden||(q.mission&&!q.team&&!q.boss))continue;const d=Math.hypot(q.x-x,q.z-z);if(d>F.r+0.4)continue;
    shootPed(q,24,x,z,true);setBurn(q);if(!q.ko&&q.state!=='down')knock(q,{vx:(q.x-x)*1.5,vz:(q.z-z)*1.5,spd:5},false);}
  for(const c of cars){if(c.dead||c.sunk||(c.mission&&!hostileCar(c,lvl)&&c!==player.car))continue;if(Math.hypot(c.x-x,c.z-z)<F.r+c.m.w*0.5)shootCar(c,55,true);}
  if(!player.car&&player.state==='foot'&&Math.hypot(player.x-x,player.z-z)<F.r){hurtPlayer(14);ARMS.pburn=1.2;}
  underFire(x,z);gunNoise(x,z);
  const dc=Math.hypot(x-cam.x,z-cam.z);if(dc<40)cam.shake=Math.min(0.8,cam.shake+0.35*(1-dc/40));
}
function setBurn(q){if(!(q.burnT>0))BURN.push(q);q.burnT=2.4;}
function armsStep(dt){
  // bat swing
  if(BAT.t>0){BAT.t-=dt;if(!BAT.hit&&BAT.t<=0.3){BAT.hit=true;if(G.state==='play'&&!player.car&&player.state==='foot')batHit();}}
  // throw: the bottle leaves the hand part way through the swing of the arm
  if(ARMS.throwT>0){ARMS.throwT-=dt;if(ARMS.pend&&ARMS.throwT<=0.18){if(G.state==='play'&&!player.car&&player.state==='foot')launch();else ARMS.pend=null;}}
  if(ARMS.outT>0){ARMS.outT-=dt;if(ARMS.outT<=0&&G.wi==='molotov'&&!wpnUsable('molotov'))cycleWeapon(1);}
  else if(G.wi==='molotov'&&!player.car&&!(ARMS.throwT>0)&&!wpnUsable('molotov'))G.wi='fist'; // none left (e.g. after loading a save)
  // bottles in the air
  for(let i=FLY.length-1;i>=0;i--){const b=FLY[i],ox=b.x,oz=b.z;b.t+=dt;b.vy-=14*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    let hit=b.y<=ground(b.x,b.z)+0.1||b.t>3;
    if(!hit&&pointBlocked(b.x,b.z,0.12)){hit=true;b.x=ox;b.z=oz;}
    if(!hit&&b.t>0.12)for(const c of cars){if(c.dead||c===player.car)continue;if(Math.abs(c.x-b.x)<3.5&&Math.abs(c.z-b.z)<3.5&&b.y<c.y+c.m.h+0.1&&inCar(c,b.x,b.z)){hit=true;break;}}
    if(hit){FLY.splice(i,1);burst(b.x,b.z);}}
  // fires: flames, damage every 0.35 s to whoever stands in them
  const lvl=heatLevel();
  for(let i=FIRES.length-1;i>=0;i--){const F=FIRES[i];F.t-=dt;if(F.t<=-14){FIRES.splice(i,1);continue;}if(F.t<=0)continue;
    const k=Math.min(1,F.t/1.2);F.em+=dt*30*k;while(F.em>=1){F.em--;const a=rnd()*TAU,r=Math.sqrt(rnd())*F.r*0.85;fxp('fire',F.x+Math.cos(a)*r,F.y+0.15,F.z+Math.sin(a)*r);}
    if(rnd()<dt*3)fxp('smoke',F.x+(rnd()-0.5)*F.r,F.y+1.2,F.z+(rnd()-0.5)*F.r);
    F.tick-=dt;if(F.tick>0)continue;F.tick=0.35;
    for(const q of peds){if(q.ko||q.hidden||(q.mission&&!q.team&&!q.boss))continue;if(Math.hypot(q.x-F.x,q.z-F.z)>F.r)continue;shootPed(q,9,F.x,F.z,true);setBurn(q);}
    for(const c of cars){if(c.dead||c.sunk||(c.mission&&!hostileCar(c,lvl)&&c!==player.car))continue;if(Math.hypot(c.x-F.x,c.z-F.z)>F.r+c.m.w*0.5)continue;c.hp-=7;if(c!==player.car)c.byPlayer=G.simT;if(c.hp<=0&&!c.boomT)c.boomT=0.05;if(rnd()<0.5)fxp('smoke',c.x,c.y+1,c.z);}
    if(G.state==='play'&&!player.car&&player.state==='foot'&&Math.hypot(player.x-F.x,player.z-F.z)<F.r){hurtPlayer(6);ARMS.pburn=1.2;}}
  // people (and you) on fire for a moment
  ARMS.emT-=dt;const em=ARMS.emT<=0;if(em)ARMS.emT=0.07;
  for(let i=BURN.length-1;i>=0;i--){const q=BURN[i];q.burnT-=dt;if(q.burnT<=0||peds.indexOf(q)<0){q.burnT=0;BURN.splice(i,1);continue;}if(em)fxp('fire',q.x,q.y+0.5+rnd()*0.8,q.z);}
  if(ARMS.pburn>0){ARMS.pburn-=dt;if(em&&!player.car)fxp('fire',player.x,player.y+0.5+rnd()*0.8,player.z);}
  // in a car only the pistol or the SMG can be fired out of the window: switch to one on the way in, back on the way out
  if(G.state==='play'){
    if(player.car){if(G.wi!=='fist'&&!(WEAPONS[G.wi]&&WEAPONS[G.wi].car)){const g=G.arms.smg?'smg':G.arms.pistol?'pistol':'fist';ARMS.foot=G.wi;ARMS.auto=g;G.wi=g;GUNST.reload=0;}}
    else if(ARMS.foot){if(G.wi===ARMS.auto&&wpnUsable(ARMS.foot))G.wi=ARMS.foot;ARMS.foot=null;}}
  // bats lying about: walk over one to pick it up
  if(G.state==='play'&&!G.arms.bat&&!player.car&&player.state==='foot')for(const o of BATS){if(Math.abs(o.x-player.x)<1.3&&Math.abs(o.z-player.z)<1.3){G.arms.bat={mag:0,ammo:0};if(G.wi==='fist')G.wi='bat';save();sfx('coin');
    toast('捡到一根球棒'+(useTouch?' · 点「换武器」切换':' · Tab 或数字键 2 切换'),'y');break;}}
}
// ---- the arm pose and the weapon in the right hand (called from drawPed in 35_people.js) ----
function armsArm(a){
  if(G.wi==='bat'&&BAT.t>0){const u=1-BAT.t/0.5;return u<0.3?lerp(-0.4,-2.75,u/0.3):u<0.55?lerp(-2.75,-0.85,(u-0.3)/0.25):lerp(-0.85,-0.4,(u-0.55)/0.45);}
  if(ARMS.throwT>0){const u=1-ARMS.throwT/0.4;return u<0.4?lerp(-0.5,-2.9,u/0.4):lerp(-2.9,-1.0,Math.min(1,(u-0.4)/0.35));}
  if(G.wi==='bat'&&G.arms.bat)return a*0.4-0.35;
  return a;
}
function armsModel(p,part,a,gun){
  const me=p===player;if(!me&&!gun)return;const k=me?G.wi:(p.gun||'pistol');if(k==='fist'||(me&&!G.arms[k]))return;
  const ca=Math.cos(a),sa=Math.sin(a),P=(L,o,sx,sy,sz,c)=>part(-0.33,1.44-L*ca+o*sa,-L*sa-o*ca,sx,sy,sz,c,a);
  if(k==='pistol')P(0.74,0,0.07,0.3,0.13,GUNC);
  else if(k==='smg'){P(0.8,0,0.08,0.46,0.13,GUNC);P(0.76,0.14,0.05,0.07,0.2,GUNC2);}
  else if(k==='shotgun'){P(0.98,-0.02,0.06,0.86,0.07,GUNC);P(0.98,0.06,0.07,0.62,0.06,GUNC2);P(0.92,0.07,0.09,0.22,0.11,WOODC);P(0.44,0.06,0.08,0.3,0.13,WOODC);}
  else if(k==='bat'){P(0.66,0,0.065,0.18,0.065,GRIPC);P(0.86,0,0.07,0.36,0.07,BATC);P(1.18,0,0.1,0.42,0.1,BATC);}
  else if(k==='molotov'){const n=G.arms.molotov?G.arms.molotov.mag:0;if(ARMS.rel&&ARMS.throwT>0||n<=0&&!(ARMS.throwT>0))return;
    P(0.7,0,0.11,0.2,0.11,BOTC);P(0.85,0,0.05,0.12,0.05,BOTC);P(0.94,0,0.07,0.09,0.07,RAGC);
    const L=0.97,ly=1.44-L*ca,lz=-L*sa,cs=Math.cos(p.h),sn=Math.sin(p.h),f=0.28+0.06*Math.sin(G.simT*23);
    BG.push(p.x-0.33*cs+lz*sn,p.y+ly,p.z+0.33*sn+lz*cs,0,f,f,f,0,1,0.55,0.15,M.GLOW);}
}
// ---- drawing: bottles in the air, the fires, the bats on the ground, the shotgun's muzzle flash ----
function armsDraw(){
  for(const b of FLY){const sp=b.sp+b.t*14;BO.push(b.x,b.y,b.z,sp*0.3,0.11,0.24,0.11,sp,BOTC[0],BOTC[1],BOTC[2],M.PLAIN);BG.push(b.x,b.y+0.1,b.z,0,0.5,0.5,0.5,0,1,0.5,0.12,M.GLOW);}
  for(const F of FIRES){const dx=F.x-cam.x,dz=F.z-cam.z;if(dx*dx+dz*dz>6400)continue;
    const sc=F.t>0?1:clamp(1+F.t/14,0,1);BA.push(F.x,F.y+0.035,F.z,0.6,F.r*1.9,0.02,F.r*1.9,0,0.55*sc,0,0,M.SHADOW);
    if(F.t>0){const k=Math.min(1,F.t/1.2)*(0.85+0.15*Math.sin(G.simT*17+F.x)),s=F.r*2.6;BG.push(F.x,F.y+0.9,F.z,0,s,2.2,s,0,0.9*k,0.38*k,0.08*k,M.GLOW);}}
  if(!G.arms.bat)for(const o of BATS){const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>3600||!sphereIn(FR,o.x,0.5,o.z,1.2))continue;const y=ground(o.x,o.z)+0.08,h=o.h;
    BO.push(o.x,y,o.z,h,0.1,0.1,0.95,0,BATC[0],BATC[1],BATC[2],M.PLAIN);BO.push(o.x-Math.sin(h)*0.52,y,o.z-Math.cos(h)*0.52,h,0.07,0.07,0.2,0,GRIPC[0],GRIPC[1],GRIPC[2],M.PLAIN);
    BG.push(o.x,0.3,o.z,0,1.4,0.02,1.4,0,0.7,0.5,0.25,M.RING);}
  if(GUNST.flash>0&&G.wi==='shotgun'&&!player.car){const [x,y,z]=sgTip(player);BG.push(x,y,z,0,0.8,0.8,0.8,0,1,0.72,0.3,M.GLOW);BO.push(x,y,z,player.h,0.24,0.24,0.24,0.6,1,0.9,0.55,M.EMIS);}
}
// bats left lying in a few back streets (sidewalk spots, kept clear of furniture)
const BATS=[];
for(const [i,j,s] of [[2,9,3],[7,2,3],[9,7,1],[4,5,2],[10,3,2]]){if(BATS.length>=3)break;for(const off of [0,4,-4,8,-8,12,-12]){const q=sidePt(i,j,s,off);if(!pointBlocked(q.x,q.z,0.9)){BATS.push({x:q.x,z:q.z,h:0.6+i});break;}}}
function armsMap(c,to,dpr,big){if(G.arms.bat||!big)return;for(const o of BATS){const [x,y]=to(o.x,o.z);c.fillStyle='#c99a62';c.strokeStyle='rgba(0,0,0,.75)';c.lineWidth=dpr;
  c.save();c.translate(x,y);c.rotate(0.7);c.fillRect(-1.6*dpr,-6*dpr,3.2*dpr,12*dpr);c.strokeRect(-1.6*dpr,-6*dpr,3.2*dpr,12*dpr);c.restore();}}
// desktop: number keys pick a weapon (1 fists, 2 bat, 3 pistol, 4 SMG, 5 shotgun, 6 Molotov)
addEventListener('keydown',e=>{if(G.state!=='play'||e.repeat)return;const m=/^Digit([1-9])$/.exec(e.code);if(!m)return;const k=WORDER[+m[1]-1];if(!k)return;
  if(!selectWeapon(k)&&G.wi!==k)toast(WEAPONS[k].name+(G.arms[k]?(player.car?'不能在车里用':'用完了'):'还没有，去黑市枪店买'));});
{const b=$('tWpn');if(b)b.textContent='武器';}
HOOKS.step.push(armsStep);HOOKS.draw.push(armsDraw);HOOKS.map.push(armsMap);
HOOKS.reset.push(()=>{FLY.length=0;FIRES.length=0;for(const q of BURN)q.burnT=0;BURN.length=0;BAT.t=0;ARMS.throwT=0;ARMS.pend=null;ARMS.rel=false;ARMS.pburn=0;
  if(ARMS.foot&&G.arms[ARMS.foot]&&(!WEAPONS[ARMS.foot].throw||G.arms[ARMS.foot].mag>0))G.wi=ARMS.foot;ARMS.foot=null;});
HOOKS.ib.arms={ARMS,BAT,FLY,FIRES,BATS,batSwing,sgFire,throwMolotov,burst,wpnUsable,wpnLabel,atkLabel,selectWeapon,armsArm};

