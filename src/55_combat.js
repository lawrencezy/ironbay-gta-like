// ================= combat: guns, auto-aim, shooters (police on foot, thugs), black market =================
const WEAPONS={
  fist:{k:'fist',name:'拳头'},
  pistol:{k:'pistol',name:'手枪',dmg:36,rate:0.3,range:42,mag:12,reload:1.1,auto:false,price:500,ammoPrice:60,pack:24,snd:'shot'},
  smg:{k:'smg',name:'冲锋枪',dmg:17,rate:0.085,range:34,mag:30,reload:1.5,auto:true,price:2500,ammoPrice:120,pack:60,snd:'smg'}};
const WORDER=['fist','pistol','smg'];
const ARMOR_PRICE=400;
const TRACERS=[];
const GUNST={cool:0,reload:0,lock:null,lockT:0,flash:0,reportT:0,lastShot:-99,dry:0};
function gunOwned(k){return k==='fist'||!!G.arms[k];}
function giveGun(k,ammo){const W=WEAPONS[k];if(!G.arms[k])G.arms[k]={mag:W.mag,ammo:0};G.arms[k].ammo+=ammo;G.wi=k;save();}
function cycleWeapon(dir=1){const L=WORDER.length;let i=WORDER.indexOf(G.wi);for(let n=0;n<L;n++){i=(i+dir+L)%L;if(wpnUsable(WORDER[i]))break;}G.wi=WORDER[i];GUNST.reload=0;ARMS.foot=null;sfx('blip');save();}
function armed(){return G.wi!=='fist'&&!WEAPONS[G.wi].melee&&!!G.arms[G.wi];}
// ---- who can be shot: people (not yet down) and cars, in front of the camera, in sight ----
function aimTargets(){
  const p=player,W=WEAPONS[G.wi],fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),R=W.range||30,lvl=heatLevel();let best=null,bs=1e9;
  for(const q of peds){if(q.state==='down'||q.state==='getup'||q.ko||q.hidden||q.hid)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>R||d<0.6)continue;
    const ang=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(ang>0.95)continue;if(d>4&&!los(p.x,p.z,q.x,q.z))continue;
    const sc=d+ang*22-(q.team==='thug'?18:q.team==='cop'&&lvl>0?14:0)+(q.ck>0.5?8:0);if(sc<bs){bs=sc;best={ped:q,x:q.x,y:q.y+1.25,z:q.z};}}
  for(const c of cars){if(c.dead||c===p.car)continue;const hostile=(c.mode==='police'&&lvl>0)||c.mission;if(!hostile)continue;
    const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz);if(d>R)continue;const ang=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(ang>0.8)continue;if(!los(p.x,p.z,c.x,c.z))continue;
    const sc=d+ang*22+6;if(sc<bs){bs=sc;best={car:c,x:c.x,y:c.y+0.9,z:c.z};}}
  return best;
}
function tracer(x0,y0,z0,x1,y1,z1,col,life=0.06,w=0.035){TRACERS.push({x0,y0,z0,x1,y1,z1,t:life,l:life,w,c:col||[1,0.86,0.5]});if(TRACERS.length>60)TRACERS.shift();}
function gunTip(o){const h=o.h,cs=Math.cos(h),sn=Math.sin(h),k=o.sc||1;return [o.x-0.33*k*cs+0.78*k*sn,(o.y||0)+1.42*k,o.z+0.33*k*sn+0.78*k*cs];}
// ---- the player fires one shot ----
function playerShoot(){
  const W=WEAPONS[G.wi],a=G.arms[G.wi];if(!a)return;
  if(W.pel||W.throw){armsFire(W,a);return;} // shotgun and Molotov: 64_arms.js
  if(GUNST.reload>0||GUNST.cool>0)return;
  if(a.mag<=0){if(a.ammo>0){GUNST.reload=W.reload;sfx('reload');}else if(G.simT-GUNST.dry>1.2){GUNST.dry=G.simT;sfx('click');toast('没子弹了，去黑市枪店买');}return;}
  a.mag--;GUNST.cool=W.rate;GUNST.flash=0.05;GUNST.lastShot=G.simT;sfx(W.snd);
  const p=player,t=aimTargets();GUNST.lock=t;GUNST.lockT=0.8;
  if(t)p.h=Math.atan2(t.x-p.x,t.z-p.z);else p.h=cam.yaw;p.aimT=0.9;
  const [gx,gy,gz]=gunTip(p);let hx,hy,hz;
  if(t){const d=Math.hypot(t.x-p.x,t.z-p.z),tv=t.ped?Math.hypot(t.ped.vx||0,t.ped.vz||0):t.car.spd,hit=rnd()<clamp(0.95-d*0.011-tv*0.02,0.3,0.96);
    const cv=hit&&t.ped?coverHit(t.ped,p.x,p.z,W.dmg):null;
    if(cv){hx=cv[0];hy=cv[1];hz=cv[2];}
    else if(hit){hx=t.x;hy=t.y;hz=t.z;if(t.ped)shootPed(t.ped,W.dmg,p.x,p.z,true);else shootCar(t.car,W.dmg,true);}
    else{hx=t.x+(rnd()-0.5)*2.2;hy=t.y+(rnd()-0.3)*1.5;hz=t.z+(rnd()-0.5)*2.2;}}
  else{const fx=Math.sin(p.h),fz=Math.cos(p.h);let d=2;for(;d<W.range;d+=1.5)if(pointBlocked(p.x+fx*d,p.z+fz*d,0.1))break;hx=p.x+fx*d;hy=gy+(rnd()-0.5)*0.3;hz=p.z+fz*d;if(d<W.range)fxp('spark',hx,hy,hz);}
  tracer(gx,gy,gz,hx,hy,hz);underFire(hx,hz);
  if(a.mag<=0&&a.ammo>0){GUNST.reload=W.reload;sfx('reload');}
  gunNoise(p.x,p.z);
}
// gunfire in public: people run, the police hear it, or someone calls them
function gunNoise(x,z){
  for(const q of peds)if(!q.team&&q.state!=='down'&&Math.hypot(q.x-x,q.z-z)<28)scare(q,x,z,q.x-x+0.01,q.z-z);
  if(heatLevel()===0){let cop=false;for(const c of cars)if(c.mode==='police'&&!c.dead&&Math.hypot(c.x-x,c.z-z)<70)cop=true;for(const q of peds)if(q.team==='cop'&&!q.ko&&Math.hypot(q.x-x,q.z-z)<70)cop=true;
    if(cop)addHeat(1.2);else if(!(MS&&MS.story&&MS.step&&MS.step.t==='fight')&&GUNST.reportT<=0)GUNST.reportT=4;}
}
function shootPed(q,dmg,sx,sz,byPlayer){
  if(q.ko||q.state==='down'&&q.ko)return;q.hp=(q.hp??40)-dmg;q.hurtT=0.25;q.hitT=G.simT;
  if(q.team==='thug'&&MS&&MS.ents)for(const k in MS.ents)for(const o of [].concat(MS.ents[k]||[]))if(o&&o.team==='thug')o.alert=true;
  if(q.hp<=0){const dx=q.x-sx,dz=q.z-sz,d=Math.hypot(dx,dz)||1;knock(q,{vx:dx/d*3.5,vz:dz/d*3.5,spd:3.5},false);q.ko=true;q.t=q.team||q.boss?1e9:40;q.gunOut=false;q.cov=null;q.flank=null;q.hid=false;q.ck=0;if(q.team)pickupDrop(q);
    if(byPlayer){if(q.team==='cop'){addHeat(heatLevel()<2?2-G.heat+0.2:0.8);G.stats.cops=(G.stats.cops||0)+1;}else if(!q.team&&!(MS&&MS.story))addHeat(0.4);}}
  else if(!q.team&&q.state!=='down')scare(q,sx,sz,q.x-sx+0.01,q.z-sz);
  else if(q.team){if(q.state==='walk')q.state='fight';if(q.state==='fight')stagger(q,sx,sz);}
}
function shootCar(c,dmg,byPlayer){c.hp-=dmg*0.55;fxp('spark',c.x,c.y+0.9,c.z);if(c.hp<=0&&!c.boomT&&!c.dead)c.boomT=0.05;if(byPlayer){c.byPlayer=G.simT;if(c.mode==='police')addHeat(0.25);}}
// ---- shooters: police officers on foot and gang members ----
function makeShooter(x,z,team,gun){
  const p=spawnPedAt(x,z,false);p.team=team;p.gun=gun||'pistol';p.state='fight';p.hp=team==='cop'?90:60;p.fireT=1+rnd();p.runV=team==='cop'?5.6:5;p.alert=team==='cop';
  if(team==='cop'){p.shirt=C3(0x2c4a7a);p.pants=C3(0x1c2533);p.jk=C3(0x1f3558);p.tee=true;p.hs=0;p.cap=C3(0x1b2a44);p.skirt=false;p.phone=false;p.shoe=C3(0x111111);p.dress=copDress;}
  else{p.jk=C3(0x17181b);p.shirt=C3(0x2a2b30);p.pants=C3(0x15161a);p.phone=false;p.skirt=false;p.hs=pick([0,3]);p.band=rnd()<0.5?pick(BANDS):null;p.dress=thugDress;}
  return p;
}
function fightUpdate(p,dt){
  const tgt=player.car||player,dx=tgt.x-p.x,dz=tgt.z-p.z,d=Math.hypot(dx,dz)||1,lvl=heatLevel();
  if(p.team==='cop'&&lvl===0){p.state='ret';p.gunOut=false;endCover(p);return;}
  if(!p.alert){p.amp*=0.9;p.run=0;p.look=Math.sin(G.simT*0.8+p.x)*0.4;p.gunOut=false;if(MS&&MS.step&&MS.step.t==='fight'&&d<60)p.alert=true;return;}
  if(p.stagT>0){staggerStep(p,dt);return;}
  // officers try to arrest an unarmed person on foot; they shoot from three stars, or from two at anyone armed or driving
  const shoots=p.team==='thug'||lvl>=3||(lvl>=2&&(armed()||!!player.car)),want=shoots?(p.team==='cop'?11:9):1.6;
  p.losT=(p.losT||0)-dt;if(p.losT<=0){p.losT=0.35;p.los=los(p.x,p.z,tgt.x,tgt.z);}
  p.noLosT=p.los&&d<40?0:(p.noLosT||0)+dt;
  if(p.team==='thug'&&p.noLosT>15&&!p.cov){p.fled=true;p.alert=false;p.gunOut=false;p.state='flee';p.t=30;endCover(p);const a=Math.atan2(-dx,-dz);p.fx=Math.sin(a);p.fz=Math.cos(a);return;}
  if(shoots){if(tactics(p,dt,tgt,d))return;}else endCover(p);
  let mv=0;
  // shooters hold their distance; an officer making an arrest walks right up (the arrest needs him within 2.6 m)
  if(d>(shoots?want+3:want+0.5)||!p.los){mv=d>24?p.runV:shoots?p.runV*0.75:Math.min(p.runV*0.75,1.2+d);}else if(d<want-4&&shoots)mv=-1.6;
  if(mv!==0){const ux=dx/d,uz=dz/d,sx=-uz*(p.side||1)*0.35;p.x+=(ux*Math.sign(mv)+sx)*Math.abs(mv)*dt;p.z+=(uz*Math.sign(mv)-ux*(p.side||1)*0.35)*Math.abs(mv)*dt;
    p.ph+=Math.abs(mv)*dt*2.8;p.amp=Math.abs(mv)>3?0.95:0.6;p.run=Math.abs(mv)>3?1:0;pushOut(p,0.35);
    const moved=Math.hypot(p.x-(p.lx??p.x),p.z-(p.lz??p.z));p.stuckT=moved<Math.abs(mv)*dt*0.3?(p.stuckT||0)+dt:0;if(p.stuckT>0.8){p.side=-(p.side||1);p.stuckT=0;}}
  else{p.amp*=0.85;p.run=0;}
  p.lx=p.x;p.lz=p.z;
  p.h=dampAng(p.h,Math.atan2(dx,dz),10,dt);p.gunOut=shoots&&d<30;
  if(shoots)npcFire(p,dt,tgt,d);
}
function npcFire(p,dt,tgt,d){
  if(!(p.los&&d<32&&G.state==='play'))return;
  p.fireT-=dt;if(p.fireT<=0){npcShoot(p,tgt,d);const W=WEAPONS[p.gun];p.fireT=(W.auto?1.1:1.5)+rnd()*1.0;if(W.auto){p.burst=p.swat?2:1;p.burstT=0.11;}}
  else if(p.burst>0){p.burstT-=dt;if(p.burstT<=0){p.burst--;p.burstT=0.11;npcShoot(p,tgt,d);}}
}
function npcShoot(p,tgt,d){
  const W=WEAPONS[p.gun],[gx,gy,gz]=gunTip(p),ps=player.car?player.car.spd:Math.hypot(player.vx,player.vz);
  const hit=rnd()<clamp((p.team==='thug'?0.5+GF.still*0.32:0.45)-d*0.013-ps*0.03,0.05,0.68);
  const hy=(tgt.y||0)+(player.car?0.9:1.2);let hx=tgt.x,hz=tgt.z;
  if(hit){if(player.car){player.car.hp-=W.dmg*0.15;player.car.byShot=G.simT;if(rnd()<0.15)hurtPlayer(4);if(player.car.hp<=0&&!player.car.boomT)player.car.boomT=0.05;}else hurtPlayer(W.dmg*0.2);}
  else{hx+=(rnd()-0.5)*3;hz+=(rnd()-0.5)*3;}
  tracer(gx,gy,gz,hx,hy+(hit?0:(rnd()-0.3)),hz,[1,0.7,0.45]);sfx(W.snd,clamp(1.2-d/45,0.15,0.9));p.flashT=0.05;
}
// police get out of their car when you stop near them, and get back in when you drive off
function copsUnload(c){if(c.swat){swatUnload(c);return;}
  const n=heatLevel()>=3?2:1+(rnd()<0.5?1:0),fx=Math.sin(c.h),fz=Math.cos(c.h);c.cops=[];
  for(let i=0;i<n;i++){const s=i?-1:1,k=c.m.w/2+0.7;const q=makeShooter(c.x+fz*k*s-fx*0.4,c.z-fx*k*s-fz*0.4,'cop','pistol');q.home=c;q.side=s;q.hitCd=1.5;c.cops.push(q);}
  c.empty=true;c.driver=false;c.chase=false;c.gas=0;c.brake=1;c.unloadCd=10;sfx('door');
}
function copsReturn(c,dt){
  c.gas=0;c.brake=1;c.steerIn=0;const pp=player.car||player,dp=Math.hypot(pp.x-c.x,pp.z-c.z),fleeing=player.car&&player.car.spd>6&&dp>26;
  let out=0,ko=0;for(const q of c.cops||[]){if(peds.indexOf(q)<0)continue;if(q.ko){ko++;continue;}
    if(fleeing||heatLevel()===0){const d=Math.hypot(q.x-c.x,q.z-c.z);if(d<3){const i=peds.indexOf(q);peds.splice(i,1);sfx('door',0.5);continue;}
      q.state='board';q.bx=c.x;q.bz=c.z;}out++;}
  if(out===0&&ko<(c.cops||[]).length){c.empty=false;c.cops=[];if(heatLevel()>0){c.driver=true;c.chase=true;}else{c.driver=true;c.leave=[ri(0,N),ri(0,N)];}}
  else if(out===0){c.empty=false;c.cops=[];c.mode='parked';c.siren=false;}
}
function boardUpdate(p,dt){if(p.cov||p.ck)endCover(p);const dx=p.bx-p.x,dz=p.bz-p.z,d=Math.hypot(dx,dz)||1;p.x+=dx/d*5*dt;p.z+=dz/d*5*dt;p.h=Math.atan2(dx,dz);p.ph+=5*dt*2.8;p.amp=0.95;p.run=1;p.gunOut=false;
  const pp=player.car||player;if(!(player.car&&player.car.spd>6)&&heatLevel()>0&&Math.hypot(pp.x-p.x,pp.z-p.z)<30)p.state='fight';}
// ---- per-frame upkeep ----
function combatStep(dt){
  GUNST.cool-=dt;if(GUNST.flash>0)GUNST.flash-=dt;if(GUNST.lockT>0)GUNST.lockT-=dt;
  if(GUNST.reload>0){GUNST.reload-=dt;if(GUNST.reload<=0){const W=WEAPONS[G.wi],a=G.arms[G.wi];if(a){const n=Math.min(W.mag-a.mag,a.ammo);a.mag+=n;a.ammo-=n;}}}
  if(GUNST.reportT>0){GUNST.reportT-=dt;if(GUNST.reportT<=0&&heatLevel()===0&&G.state==='play'){toast('有人听到枪声报警了','r');addHeat(1);}}
  for(let i=TRACERS.length-1;i>=0;i--){TRACERS[i].t-=dt;if(TRACERS[i].t<=0)TRACERS.splice(i,1);}
  if(player.aimT>0)player.aimT-=dt;
  // aim preview for the reticle while holding a gun, on foot or in a car (drive-by)
  if(G.state==='play'&&armed()&&(player.car||player.state==='foot')){if(GUNST.lockT<=0){GUNST.scanT=(GUNST.scanT||0)-dt;if(GUNST.scanT<=0){GUNST.scanT=0.15;GUNST.lock=player.car?driveTargets():aimTargets();}}}else if(GUNST.lockT<=0)GUNST.lock=null;
  // held trigger
  if(G.state==='play'&&inp.fire&&armed()&&(player.car||player.state==='foot')){const W=WEAPONS[G.wi];if(W.auto||G.simT-GUNST.lastShot>W.rate*1.7){if(player.car)driveShoot();else playerShoot();}}
  // police cars at 3 stars and up shoot from the window
  const lvl=heatLevel();if(lvl>=3&&G.state==='play'){const pp=player.car||player;
    for(const c of cars){if(c.mode!=='police'||!c.chase||c.dead||c.empty)continue;const d=Math.hypot(c.x-pp.x,c.z-pp.z);if(d>26||!c.losOK)continue;
      c.shootT=(c.shootT??1.5)-dt;if(c.shootT<=0){c.shootT=(lvl>=4?1.1:1.7)+rnd()*0.9;npcShoot({x:c.x,y:c.y+0.4,z:c.z,h:Math.atan2(pp.x-c.x,pp.z-c.z),gun:'pistol',team:'cop',sc:1},pp,d);}}}
}
function combatDraw(){
  for(const t of TRACERS){const dx=t.x1-t.x0,dy=t.y1-t.y0,dz=t.z1-t.z0,hz=Math.hypot(dx,dz),L=Math.hypot(hz,dy);if(L<0.2)continue;
    const k=t.t/t.l;BO.push((t.x0+t.x1)/2,(t.y0+t.y1)/2,(t.z0+t.z1)/2,Math.atan2(dx,dz),t.w,t.w,L,-Math.atan2(dy,hz),t.c[0]*k,t.c[1]*k,t.c[2]*k,M.EMIS);}
  const flash=(o)=>{const [x,y,z]=gunTip(o);BG.push(x,y,z,0,0.9,0.9,0.9,0,1,0.75,0.35,M.GLOW);BO.push(x,y,z,o.h,0.16,0.16,0.16,0.6,1,0.9,0.55,M.EMIS);};
  if(GUNST.flash>0&&!player.car)flash(player);
  for(const q of peds)if(q.flashT>0){q.flashT-=0.016;flash(q);}
}
// ---- black market at the docks: guns, ammunition, body armour ----
const BLACK=sidePt(10,4,1);
function openGunShop(){if(G.state!=='play')return;shopAt=BLACK;G.state='shop';$('shop').hidden=false;renderShop();}
function renderGunShop(box){
  $('shopT').textContent='黑市枪店';$('shopM').textContent='现金 $'+fmt(G.money)+(G.armor>0?' · 防弹衣 '+Math.round(G.armor)+'%':'');
  const row=(name,desc,label,price,ok,fn)=>{const r=document.createElement('div');r.className='opt';const info=document.createElement('span');info.innerHTML='<b></b><small></small>';
    info.firstChild.textContent=name;info.lastChild.textContent=desc;const b=document.createElement('button');b.className='btn'+(ok&&G.money>=price?'':' o');b.textContent=label;b.disabled=!ok||G.money<price;
    b.onclick=()=>{if(G.money<price)return;G.money-=price;fn();sfx('coin');save();renderShop();};r.append(info,b);box.appendChild(r);};
  for(const k of WORDER){const W=WEAPONS[k],a=G.arms[k];if(!W.price)continue;
    if(W.melee){row(W.name,W.desc,a?'已有':'买 $'+fmt(W.price),W.price,!a,()=>{G.arms[k]={mag:0,ammo:0};G.wi=k;});continue;}
    if(W.throw){const n=a?a.mag:0;row(W.name,W.desc+' · 现有 '+n+'/'+W.mag,n>=W.mag?'带满了':'买 1 个 $'+W.price,W.price,n<W.mag,()=>{if(!G.arms[k])G.arms[k]={mag:0,ammo:0};G.arms[k].mag++;if(!n)G.wi=k;});continue;}
    if(!a)row(W.name,W.desc,'买 $'+fmt(W.price),W.price,true,()=>giveGun(k,W.pack));
    else row(W.name+'子弹','现有 '+(a.mag+a.ammo)+' 发','加 '+W.pack+' 发 $'+W.ammoPrice,W.ammoPrice,a.ammo<600,()=>{a.ammo+=W.pack;});}
  row('防弹衣','挡掉大部分子弹伤害，打烂了再来买',G.armor>=99?'已穿好':'穿上 $'+ARMOR_PRICE,ARMOR_PRICE,G.armor<99,()=>{G.armor=100;});
}
// the boss runs from you on foot, bending round walls
function escapeUpdate(p,dt){const pp=player.car||player,dx=p.x-pp.x,dz=p.z-pp.z,d=Math.hypot(dx,dz)||1;
  const wob=Math.sin(G.simT*0.6+(p.seed||0))*0.7,ux=dx/d,uz=dz/d,ax=ux*Math.cos(wob)-uz*Math.sin(wob),az=ux*Math.sin(wob)+uz*Math.cos(wob);
  const sp=d<45?4.6:2.4,ox=p.x,oz=p.z;p.x+=ax*sp*dt;p.z+=az*sp*dt;pushOut(p,0.35);p.x=clamp(p.x,XMIN+3,XMAX-3);p.z=clamp(p.z,ZMIN+3,ZMAX-3);
  if(Math.hypot(p.x-ox,p.z-oz)<sp*dt*0.3)p.seed=(p.seed||0)+1.7;p.h=Math.atan2(ax,az);p.ph+=sp*dt*2.8;p.amp=0.95;p.run=1;}

// ---- telling cops and thugs apart without colour: cops wear a peaked cap with a badge and a chest badge; thugs wear dark
// glasses and a gold chain, half of them a bandana. Drawn through p.dress from drawPed (35_people.js).
const COPCAP=C3(0x1b2a44),COPBAND=C3(0x0e1626),BADGE=C3(0xd8b24a),SHADES=C3(0x0b0b0d),BANDS=[0xb3242a,0x1d3f8f,0x151515].map(C3);
function copDress(p,head,part){head(0,0.19,-0.01,0.34,0.11,0.35,COPCAP);head(0,0.12,-0.005,0.315,0.06,0.315,COPBAND);
  head(0,0.095,0.2,0.27,0.025,0.15,SHADES);head(0,0.16,0.176,0.065,0.06,0.015,BADGE);part(0.12,1.37,0.15,0.07,0.08,0.015,BADGE,0);}
function thugDress(p,head,part){head(0,0.03,0.138,0.25,0.065,0.02,SHADES);part(0,1.43,0.148,0.2,0.03,0.015,BADGE,0);
  if(p.band){head(0,0.12,-0.01,0.315,0.1,0.315,p.band);head(0,0.1,-0.19,0.08,0.08,0.06,p.band);}}
