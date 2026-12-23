// ================= drive-by: shooting out of the car window, auto-aimed at hostile targets =================
// a wide cone to the front and both sides; never backwards through the car. Uses the current gun's ammunition.
const DB_CONE=1.75,DB={side:1,armT:0,ah:0,wx:0,wy:0,wz:0,n:0};
// who a drive-by may aim at: police when wanted, gang members (mission enemies included) and hostile mission cars
function hostilePed(q,lvl){if(q.ko||q.hid||q.hidden||q.state==='down'||q.state==='getup')return false;return q.team==='thug'||(q.team==='cop'&&lvl>0&&q.state!=='ret');}
function hostileCar(c,lvl){if(c.dead||c===player.car||c.sunk)return false;if(c.mode==='police')return lvl>0;
  return !!c.mission&&c.mode==='ai'&&!c.name&&!(MS&&MS.step&&MS.step.t==='tail');}
function driveTargets(){
  const c=player.car;if(!c||!armed())return null;const W=WEAPONS[G.wi],R=W.range||30,lvl=heatLevel(),fx=Math.sin(c.h),fz=Math.cos(c.h);let best=null,bs=1e9;
  for(const q of peds){if(!hostilePed(q,lvl))continue;const dx=q.x-c.x,dz=q.z-c.z,d=Math.hypot(dx,dz);if(d>R||d<1.5)continue;
    const ang=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(ang>DB_CONE)continue;if(d>5&&!los(c.x,c.z,q.x,q.z))continue;
    const sc=d+ang*7+(q.ck>0.5?6:0);if(sc<bs){bs=sc;best={ped:q,x:q.x,y:q.y+1.2,z:q.z};}}
  for(const o of cars){if(!hostileCar(o,lvl))continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d>R||d<2)continue;
    const ang=Math.acos(clamp((dx*fx+dz*fz)/d,-1,1));if(ang>DB_CONE)continue;if(!los(c.x,c.z,o.x,o.z))continue;
    const sc=d+ang*7+3;if(sc<bs){bs=sc;best={car:o,x:o.x,y:o.y+0.9,z:o.z};}}
  return best;
}
// the open side window (side 1 = left, the driver's side; -1 = right)
function dbWindow(c,side){const m=c.m,cs=Math.cos(c.h),sn=Math.sin(c.h),moto=m.k==='moto';
  const lat=moto?0.42:m.w/2+0.05,fwd=moto?0.05:m.k==='car'?0.2:m.l*0.3;
  const y=moto?1.38:m.k==='car'?0.3+m.bh+(m.h-m.bh-0.3)*0.42:m.h*0.66;
  DB.wx=c.x+cs*lat*side+sn*fwd;DB.wz=c.z-sn*lat*side+cs*fwd;DB.wy=c.y+(c.hy||0)+y;}
function driveShoot(){
  const c=player.car,W=WEAPONS[G.wi],a=G.arms[G.wi];if(!c||!a||c.dead||G.state!=='play'||!armed())return;
  if(GUNST.reload>0||GUNST.cool>0)return;
  if(a.mag<=0){if(a.ammo>0){GUNST.reload=W.reload;sfx('reload');}else if(G.simT-GUNST.dry>1.2){GUNST.dry=G.simT;sfx('click');toast('没子弹了，去黑市枪店买');}return;}
  a.mag--;GUNST.cool=W.rate;GUNST.flash=0.05;GUNST.lastShot=G.simT;sfx(W.snd);DB.n++;
  const t=driveTargets();GUNST.lock=t;GUNST.lockT=0.8;DB.armT=0.9;
  // no target: out of the window toward where the camera looks, kept inside the cone
  let ah=t?Math.atan2(t.x-c.x,t.z-c.z):c.h+clamp(angDiff(c.h,cam.yaw),-DB_CONE,DB_CONE);
  const ux=Math.sin(ah),uz=Math.cos(ah),lat=ux*Math.cos(c.h)-uz*Math.sin(c.h);
  DB.side=lat<-0.3?-1:1;DB.ah=angDiff(c.h,ah);dbWindow(c,DB.side);
  const mx=DB.wx+ux*0.85,my=DB.wy+0.04,mz=DB.wz+uz*0.85;let hx,hy,hz;
  if(t){const d=Math.hypot(t.x-c.x,t.z-c.z),tv=t.ped?Math.hypot(t.ped.vx||0,t.ped.vz||0):t.car.spd,hit=rnd()<clamp(0.92-d*0.012-c.spd*0.012-tv*0.02,0.22,0.9);
    const cv=hit&&t.ped?coverHit(t.ped,c.x,c.z,W.dmg):null;
    if(cv){hx=cv[0];hy=cv[1];hz=cv[2];}
    else if(hit){hx=t.x;hy=t.y;hz=t.z;if(t.ped)shootPed(t.ped,W.dmg,c.x,c.z,true);else shootCar(t.car,W.dmg,true);}
    else{hx=t.x+(rnd()-0.5)*2.4;hy=t.y+(rnd()-0.3)*1.5;hz=t.z+(rnd()-0.5)*2.4;}}
  else{let d=3;for(;d<W.range;d+=1.5)if(pointBlocked(mx+ux*d,mz+uz*d,0.1))break;hx=mx+ux*d;hy=my+(rnd()-0.5)*0.3;hz=mz+uz*d;if(d<W.range)fxp('spark',hx,hy,hz);}
  tracer(mx,my,mz,hx,hy,hz);underFire(hx,hz);
  if(a.mag<=0&&a.ammo>0){GUNST.reload=W.reload;sfx('reload');}
  gunNoise(c.x,c.z);
}
// the arm and gun out of the window while shooting, and the muzzle flash
function drivebyDraw(){
  const c=player.car;if(!c||c.dead||DB.armT<=0||!armed())return;
  let ah=c.h+DB.ah;const L=GUNST.lock;if(L&&GUNST.lockT>0){const tx=L.ped?L.ped.x:L.car.x,tz=L.ped?L.ped.z:L.car.z;ah=Math.atan2(tx-c.x,tz-c.z);
    const lat=Math.sin(ah)*Math.cos(c.h)-Math.cos(ah)*Math.sin(c.h);if(Math.abs(angDiff(c.h,ah))>DB_CONE)ah=c.h+DB.ah;else if(lat*DB.side<-0.3)ah=c.h+DB.ah;}
  dbWindow(c,DB.side);const ux=Math.sin(ah),uz=Math.cos(ah),x=DB.wx,y=DB.wy,z=DB.wz,tc=player.jk||player.shirt;
  BO.push(x+ux*0.26,y,z+uz*0.26,ah,0.15,0.15,0.56,0,tc[0],tc[1],tc[2],M.PLAIN);
  BO.push(x+ux*0.58,y,z+uz*0.58,ah,0.12,0.13,0.13,0,player.skin[0],player.skin[1],player.skin[2],M.PLAIN);
  BO.push(x+ux*0.7,y+0.06,z+uz*0.7,ah,0.07,0.13,0.3,0,GUNC[0],GUNC[1],GUNC[2],M.PLAIN);
  if(GUNST.flash>0){const fx=x+ux*0.92,fz=z+uz*0.92;BG.push(fx,y+0.06,fz,0,0.9,0.9,0.9,0,1,0.75,0.35,M.GLOW);BO.push(fx,y+0.06,fz,ah,0.16,0.16,0.16,0.6,1,0.9,0.55,M.EMIS);}
}
HOOKS.step.push(dt=>{if(DB.armT>0)DB.armT-=dt;if(!player.car)DB.armT=0;});
HOOKS.draw.push(drivebyDraw);
// the 射击 button: only in a car, only with a gun in hand; shows the rounds left
HOOKS.hud.push(()=>{const el=$('tShoot');if(!el)return;const in_=!!player.car&&armed()&&G.state==='play',on=useTouch&&in_;show(el,on);
  if(on){const a=G.arms[G.wi];setText($('tShootN'),GUNST.reload>0?'换弹…':a.mag+'/'+a.ammo);}
  if(in_&&!G.tips.driveby){TIPS.driveby=u=>u?'有枪时开车，按「射击」从车窗开枪，自动瞄准前方和两侧的敌人':'开车时按 Q 从车窗开枪，自动瞄准前方和两侧的敌人';tip('driveby');}});
{const el=$('tShoot');if(el){
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();btn.fire=true;el.classList.add('on');driveShoot();try{el.setPointerCapture(e.pointerId);}catch(_){}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>{btn.fire=false;el.classList.remove('on');});}}
// Q while driving fires at once (holding it keeps firing through the held-trigger check in combatStep)
addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat&&G.state==='play'&&player.car)driveShoot();});
HOOKS.reset.push(()=>{DB.armT=0;});
HOOKS.ib.driveShoot=driveShoot;HOOKS.ib.driveTargets=driveTargets;HOOKS.ib.DB=DB;
