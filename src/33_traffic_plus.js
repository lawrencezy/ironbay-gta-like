// ================= traffic behaviour: make way for sirens, stop for people on the road, pass what blocks the lane, honk =================
const PG={who:null},SIRENS=[];let sirenAt=-1;
const PASS=3.5;   // how far a car moves over (into the oncoming half) to pass something standing in its lane
// people standing on the road surface ahead (never the pavement): the gap to the nearest one; PG.who says who it is
function peopleGap(c,fx,fz,gap){
  PG.who=null;const hw=c.m.w*0.5+0.7,hl=c.m.l*0.5;
  for(const p of peds){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>676)continue;const ah=dx*fx+dz*fz;if(ah<=0)continue;
    const lt=Math.abs(dx*fz-dz*fx);if(lt>hw&&!(ah<hl+1.8&&lt<hw+0.8))continue;   // a corridor ahead, a little wider at the bumper for corners
    if((p.yo||0)>1.2||p.y-(p.yo||0)>0.05)continue;
    const g=ah-hl-0.45;if(g<gap){gap=g;PG.who=p;}}
  if(!player.car&&player.hp>0&&G.state!=='title'){const dx=player.x-c.x,dz=player.z-c.z,ah=dx*fx+dz*fz;
    if(ah>0&&ah<24&&Math.abs(dx*fz-dz*fx)<hw&&player.y-(player.yo||0)<0.05+(player.air?2:0)){const g=ah-hl-0.5;if(g<gap){gap=g;PG.who=player;}}}
  return gap;
}
// police cars running with the siren on (the player's own too)
function sirensNow(){if(sirenAt===G.simT)return SIRENS;sirenAt=G.simT;SIRENS.length=0;
  for(const o of cars)if(o.model==='police'&&!o.dead&&o.driver&&(o.siren||(o.chase&&o.mode==='police'))&&o.spd>3)SIRENS.push(o);return SIRENS;}
// what a driver does beyond keeping the lane; returns the speed it wants and sets c.latT (sideways offset it steers to)
function trafficMind(c,dt,target,gap,blk,rem,red,fx,fz){
  c.latT=c.lat0;if(c.flashT>0)c.flashT-=dt;
  // a siren coming up behind on this road: slow right down and pull over to the kerb until it has gone by
  for(const o of sirensNow()){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z,ah=dx*fx+dz*fz;
    if(ah>2||ah<-55||Math.abs(dx*fz-dz*fx)>9||o.vx*fx+o.vz*fz<2.5)continue;c.pullT=1.4;c.otT=0;c.otObj=null;break;}
  if(c.pullT>0){c.pullT-=dt;c.latT=c.lat0+(c.m.scoot?0.45:2.2);return Math.min(target,c.lat>c.lat0+1.5?1.2:4);}
  // passing something that stands in the lane (a stopped car, someone on the road): out, by, back in
  if(c.otT>0){c.otT+=dt;const o=c.otObj;let done=!o||c.otT>14||rem<6||(o.m&&o.spd>3);
    if(!done){const ol=o.m?o.m.l:0.8,rel=(o.x-c.x)*fx+(o.z-c.z)*fz;if(rel<-(ol+c.m.l)*0.5-2.5)done=true;}
    if(!done&&c.otT>0.3&&!passClear(c,fx,fz,8+c.v*1.4,o))done=true;
    if(done){c.otT=0;c.otObj=null;}else{c.latT=c.lat0-PASS;if(blk===o)target=Math.max(target,Math.min(1.6,Math.max(0,gap-0.9)*1.2));target=Math.min(target,7.5);}}
  else if(blk&&c.blocked>2.2&&!c.piece.inter&&gap<8&&passable(blk)&&rem-gap-c.m.l*0.5-(blk.m?blk.m.l:1)>11&&passClear(c,fx,fz,38,blk)){c.otT=0.01;c.otObj=blk;c.latT=c.lat0-PASS;}
  // held up: honk at the player soon (again and longer if nothing happens), at anyone else only after a long wait; flash the lamps
  if(c.blocked>0.9&&blk&&!(c.otT>0)){const pl=blk===player||blk===player.car,due=pl?1.2+c.honkN*2.6+(c.id%4)*0.3:9+c.honkN*7;
    if(c.blocked>due&&(pl||!(blk.mode==='traffic'&&blk.blocked>0)||c.blocked>30)){c.honkN++;honk(c,pl&&c.honkN>2);}}
  else if(c.blocked<=0)c.honkN=0;
  return target;
}
function passable(o){if(!o.m)return true;if(o.mode==='traffic')return false;return o.spd<1.2;}
// is the strip the car would move into free for `dist` metres (more for anything coming the other way)?
function passClear(c,fx,fz,dist,ign){
  const want=c.lat0-PASS-c.lat,hw=c.m.w*0.5;
  for(const o of cars){if(o===c||o===ign)continue;const dx=o.x-c.x,dz=o.z-c.z,ah=dx*fx+dz*fz;
    const reach=dist+(o.vx*fx+o.vz*fz<-1?o.spd*2.2:0);if(ah<-6||ah>reach)continue;
    if(Math.abs(-dx*fz+dz*fx-want)<hw+o.m.w*0.5+0.6)return false;}
  for(const p of peds){if(p===ign)continue;const dx=p.x-c.x,dz=p.z-c.z,ah=dx*fx+dz*fz;if(ah<-3||ah>dist)continue;if(Math.abs(-dx*fz+dz*fx-want)<hw+0.9)return false;}
  if(!player.car&&ign!==player){const dx=player.x-c.x,dz=player.z-c.z,ah=dx*fx+dz*fz;if(ah>-3&&ah<dist&&Math.abs(-dx*fz+dz*fx-want)<hw+0.9)return false;}
  return true;
}
function honk(c,long){
  c.flashT=0.35;c.honks=(c.honks||0)+1;const d=distTo(c.x,c.z);if(d>80)return;
  const fx=cam.tx-cam.x,fz=cam.tz-cam.z,fl=Math.hypot(fx,fz)||1,dx=c.x-cam.x,dz=c.z-cam.z,dl=Math.hypot(dx,dz)||1;
  hornSound(hornKind(c),clamp(1.2-d/65,0.15,1)*0.85,clamp((-dx*fz+dz*fx)/(dl*fl),-0.8,0.8),long);
}
// the horn button: honk (and flash), or in a police car switch the siren — then traffic makes way for you
function hornPress(){
  const c=player.car;if(!c)return;
  if(c.model==='police'&&!c.dead){c.siren=!c.siren;toast(c.siren?'警笛：开 · 车流会让路':'警笛：关');sfx(c.siren?'whoop':'blip');}
  else{sfx('horn');c.flashT=0.3;}
  for(const p of peds)if(Math.hypot(p.x-c.x,p.z-c.z)<12)scare(p,c.x,c.z,Math.sin(c.h),Math.cos(c.h));
}
HOOKS.step.push(dt=>{const c=player.car;if(c&&c.flashT>0)c.flashT-=dt;
  if(c&&c.model==='police'&&!c.dead){const k=kv('cars')||{};if(!k.siren){k.siren=1;kvSet('cars',k);toast(useTouch?'警车里按「警笛」开警笛，车流会让路':'警车里按 H 开警笛，车流会让路','y');}}});
// on phones the horn button says what it does: in a police car it is the siren
let hornBtn=null;
HOOKS.hud.push(()=>{if(!useTouch)return;const b=hornBtn||(hornBtn=$('tHorn'));if(!b)return;const t=player.car&&player.car.model==='police'?(player.car.siren?'关警笛':'警笛'):'喇叭';if(b.textContent!==t)b.textContent=t;});
HOOKS.ib.sirensNow=sirensNow;HOOKS.ib.addPed=(x,z)=>spawnPedAt(x,z,false);HOOKS.ib.hornPress=hornPress;HOOKS.ib.trafficInit=trafficInit;HOOKS.ib.edgePiece=edgePiece;
