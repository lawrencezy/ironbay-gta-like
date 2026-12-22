// ================= 撞毁特写: ram a car to a wreck and the game cuts to it: slow motion, a camera beside the crash, cash, chains =================
// Any car you wreck by ramming (it dies within 1.5 s of your hit) is a takedown. A police car rammed hard (12 m/s
// and more between you) takes far more damage, so two or three good hits take one out of the chase. Each takedown
// pays (police $250, others $80, times the chain), and takedowns inside 12 s of each other chain up. The crash camera
// and the slow motion run at most every 4 s, never over a scripted shot or a stunt jump. Records in kv('takedown').
const TD={chain:0,lastT:-99,camT:-99,shot:null,slowEnd:0};
const TDR={n:0,cops:0,best:0};
{const s=kv('takedown');if(s&&typeof s==='object')for(const f in TDR)if(typeof s[f]==='number'&&isFinite(s[f]))TDR[f]=Math.max(0,Math.floor(s[f]));}
const tdSave=()=>kvSet('takedown',TDR);
onImpact=(orig=>function(c,sp,x,z,other){
  const pc=player.car;
  if(pc&&other===pc&&c!==pc&&!c.dead&&!c.mine){
    const rel=Math.hypot(c.vx-pc.vx,c.vz-pc.vz),hard=Math.max(sp,rel);
    if(c.mode==='police'&&hard>=12){c.hp-=(hard-8)*2.6;c.byPlayer=G.simT;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
    if(hard>=6){c.tdHit=G.simT;c.tdSp=hard;}}
  return orig.apply(this,arguments);
})(onImpact);
function tdStep(dt){
  const now=performance.now()/1000;
  for(const c of cars){if(c.td||c.mine||c===player.car||!(c.tdHit>G.simT-1.5))continue;
    if(c.dead||c.boomT>0||c.hp<=0){c.td=true;tdTakedown(c,now);}}
  if(TD.slowEnd&&now>TD.slowEnd){TD.slowEnd=0;if(!SJ.cur)SJ.slowT=1;}
  if(G.simT-TD.lastT>12)TD.chain=0;
}
function tdTakedown(c,now){
  const cop=c.mode==='police';TD.chain=G.simT-TD.lastT<=12?TD.chain+1:1;TD.lastT=G.simT;
  const cash=(cop?250:80)*TD.chain;G.money+=cash;TDR.n++;if(cop)TDR.cops++;if(TD.chain>TDR.best)TDR.best=TD.chain;tdSave();
  banner(TD.chain>1?'撞毁 ×'+TD.chain:'撞毁！',(cop?'警车':c.name||'对方的车')+' 报废 · +$'+fmt(cash),'y');sfx('coin');
  if(!G.tips.takedown){TIPS.takedown=u=>'把车撞到报废就算撞毁，12 秒内连着撞毁能翻倍；警车狠狠撞两三下就趴窝';tip('takedown');}
  // the crash camera: from beside the wreck, a little above, while time slows down
  if(cam.shot||SJ.cur||now-TD.camT<4||G.state!=='play')return;TD.camT=now;
  const a=Math.atan2(c.vx||0.01,c.vz||0.01)+HPI*(Math.random()<0.5?1:-1),D=9;
  let sx=c.x+Math.sin(a)*D,sz=c.z+Math.cos(a)*D;if(pointBlocked(sx,sz,0.5)){sx=c.x-Math.sin(a)*D;sz=c.z-Math.cos(a)*D;}
  TD.shot={x:sx,y:ground(sx,sz)+2.6,z:sz,car:c,end:now+1.25,tx:c.x,ty:c.y+0.6,tz:c.z};cam.shot=tdCam;
  SJ.slowT=0.3;TD.slowEnd=now+0.95;cam.shake=Math.min(1,cam.shake+0.5);
}
function tdCam(dt){
  const S=TD.shot,now=performance.now()/1000;if(!S||now>S.end||G.state!=='play'){TD.shot=null;return false;}
  const c=S.car,k=1-Math.exp(-dt*10);S.tx+=(c.x-S.tx)*k;S.ty+=(c.y+0.6-S.ty)*k;S.tz+=(c.z-S.tz)*k;
  cam.x=S.x;cam.y=S.y;cam.z=S.z;cam.tx=S.tx;cam.ty=S.ty;cam.tz=S.tz;cam.fov=damp(cam.fov,0.8,4,dt);cam.occ=1;return true;
}
HOOKS.step.push(tdStep);
HOOKS.reset.push(()=>{TD.chain=0;TD.shot=null;if(TD.slowEnd){TD.slowEnd=0;if(!SJ.cur)SJ.slowT=1;}if(cam.shot===tdCam)cam.shot=null;});
Object.assign(HOOKS.ib,{TD,TDR,tdTakedown});
