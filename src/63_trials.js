// ================= 计时赛: three fixed routes against the clock, best times and medals in kv('trials') =================
// Drive any car onto a start line and take the yellow button. Gold is about 5 % quicker than the game's own AI driver
// (measured: 市中心环线 42 s, 运河四桥 55 s). Runs as a side mission (k 'trial'): the checkpoint
// beams and the route come from MS.cps / MS.target like the 海滨车会 race; the clock counts up in the title.
const TRIALS=[
 {id:'down',name:'市中心环线',nodes:[[3,2],[8,2],[8,6],[5,6],[5,3],[3,3],[3,2]],medal:[40,47,57]},
 {id:'canal',name:'运河四桥',nodes:[[1,7],[1,10],[4,10],[4,7],[7,7],[7,10],[10,10],[10,7],[12,7]],medal:[52,61,74]},
 {id:'isle',name:'环岛赛',nodes:[[0,1],[0,12],[12,12],[12,0],[0,0]],medal:[92,108,130]}
];
for(const T of TRIALS){const [k,m]=T.nodes[0],[k1,m1]=T.nodes[1],dx=Math.sign(k1-k),dz=Math.sign(m1-m);
  T.x=k*P-dz*LANE-dx*9;T.z=m*P+dx*LANE-dz*9;T.h=Math.atan2(dx,dz);let len=0;
  for(let i=1;i<T.nodes.length;i++)len+=P*(Math.abs(T.nodes[i][0]-T.nodes[i-1][0])+Math.abs(T.nodes[i][1]-T.nodes[i-1][1]));T.len=len;}
const TRIAL={best:{},medal:{}};
{const s=kv('trials');if(s&&typeof s==='object'){if(s.best)for(const k in s.best)if(typeof s.best[k]==='number')TRIAL.best[k]=s.best[k];if(s.medal)for(const k in s.medal)TRIAL.medal[k]=clamp(s.medal[k]|0,0,3);}}
const MEDALS=['','铜牌','银牌','金牌'],MEDAL_CASH=[0,300,600,1200];
const tfmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function startTrial(T){
  const c=player.car;if(MS||!c)return;
  MS={side:true,k:'trial',site:{cd:0},stage:0,t:0,timed:false,c3:C3(0x35d0ff),tip:0,ents:{},title:'计时赛 · '+T.name,text:'准备…',trial:T,countdown:3,el:0};
  MS.cps=T.nodes.slice(1).map(([k,m])=>({x:k*P,z:m*P}));MS.ci=0;MS.target=MS.cps[0];
  c.x=T.x;c.z=T.z;c.h=T.h;c.vx=c.vz=0;c.yr=0;c.av=0;c.vfs=0;cam.yaw=T.h;TRIAL.ms=MS;sfx('blip');
  banner('计时赛 · '+T.name,(TRIAL.best[T.id]?'最快 '+tfmt(TRIAL.best[T.id])+' · ':'')+'金牌 '+tfmt(T.medal[0]),'y');
}
function trialStep(dt){
  const M=TRIAL.ms;if(!M)return;if(MS!==M){TRIAL.ms=null;return;}
  const T=M.trial,c=player.car;
  if(M.countdown>0){const before=Math.ceil(M.countdown);M.countdown-=dt;
    if(c){c.x=T.x;c.z=T.z;c.h=T.h;c.vx=c.vz=0;c.yr=0;c.vfs=0;}
    M.text=M.countdown>0?'准备… '+Math.ceil(M.countdown):'出发！';if(Math.ceil(M.countdown)!==before)sfx(M.countdown>0?'blip':'cp');return;}
  M.el+=dt;M.title='计时赛 · '+T.name+'  '+tfmt(M.el);
  if(!c){M.away=(M.away||0)+dt;M.text='回到车上（'+Math.max(0,Math.ceil(6-M.away))+'s）';if(M.away>6)endMission(false,'比赛中下车了');return;}M.away=0;
  if(M.el>T.medal[2]*2.2){endMission(false,'太慢了');return;}
  const cp=M.cps[M.ci];if(Math.hypot(c.x-cp.x,c.z-cp.z)<11){M.ci++;sfx('cp');
    if(M.ci>=M.cps.length){trialDone(M);return;}M.target=M.cps[M.ci];}
  M.text='检查点 '+(M.ci+1)+'/'+M.cps.length+(TRIAL.best[T.id]?' · 最快 '+tfmt(TRIAL.best[T.id]):'');
}
function trialDone(M){
  const T=M.trial,t=M.el,old=TRIAL.best[T.id],rec=!old||t<old,med=t<=T.medal[0]?3:t<=T.medal[1]?2:t<=T.medal[2]?1:0,had=TRIAL.medal[T.id]||0;
  let cash=old?50:200;for(let k=had+1;k<=med;k++)cash+=MEDAL_CASH[k];
  if(rec)TRIAL.best[T.id]=Math.round(t*10)/10;if(med>had)TRIAL.medal[T.id]=med;kvSet('trials',{best:TRIAL.best,medal:TRIAL.medal});
  G.money+=cash;G.stats.missions++;MS=null;TRIAL.ms=null;sfx('ok');save();
  banner((med?MEDALS[med]+' · ':'')+tfmt(t),T.name+(rec&&old?' · 新纪录':'')+(med<3?' · 金牌要 '+tfmt(T.medal[0]):'')+' · +$'+fmt(cash),'y');
}
function trialCtx(pp){
  if(MS||G.story<1||!player.car)return null;
  for(const T of TRIALS)if(Math.abs(pp.x-T.x)<9&&Math.abs(pp.z-T.z)<9)return {label:'计时赛：'+T.name,fn:()=>startTrial(T)};
  return null;
}
function trialDraw(){
  if(MS||G.story<1||G.state==='title')return;
  for(const T of TRIALS){const dx=T.x-cam.x,dz=T.z-cam.z;if(dx*dx+dz*dz>180*180||!sphereIn(FR,T.x,2,T.z,8))continue;
    const fx=Math.sin(T.h),fz=Math.cos(T.h),rx=-fz,rz=fx;
    // a chequered start line across the lane and a gantry over it
    for(let i=-3;i<3;i++)for(let j=0;j<2;j++){const w=(i+j)%2===0,ox=(i+0.5)*1.1,oz=j*1.1-0.55;BO.push(T.x+rx*ox+fx*oz,0.03,T.z+rz*ox+fz*oz,T.h,1.1,0.04,1.1,0,w?0.95:0.08,w?0.95:0.08,w?0.95:0.1,M.EMIS);}
    for(const s of [-1,1]){const o=-LANE+s*7.6;BO.push(T.x+rx*o,2.9,T.z+rz*o,T.h,0.32,5.8,0.32,0,0.15,0.16,0.18,M.PLAIN);}
    BO.push(T.x-rx*LANE,5.9,T.z-rz*LANE,T.h,15.5,0.55,0.32,0,0.21,0.82,1,M.EMIS);}
}
function trialMap(c,to,dpr,big){
  if(G.story<1||(MS&&!big))return;const R2=c.canvas.width/2,ir=(big?8:6)*dpr;
  for(const T of TRIALS){const [sx,sy]=to(T.x,T.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;iconChar(c,sx,sy,ir,'计','#35d0ff');
    if(big&&c.canvas.width/dpr>450){c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(T.name,sx+ir+3*dpr,sy);c.fillStyle='#fff';c.fillText(T.name,sx+ir+3*dpr,sy);c.textAlign='center';}}
}
HOOKS.step.push(trialStep);HOOKS.ctx.push(trialCtx);HOOKS.draw.push(trialDraw);HOOKS.map.push(trialMap);HOOKS.reset.push(()=>{TRIAL.ms=null;});
HOOKS.ib.TRIALS=TRIALS;HOOKS.ib.TRIAL=TRIAL;HOOKS.ib.startTrial=startTrial;
