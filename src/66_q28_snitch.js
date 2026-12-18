// ================= 线人: three street informants who make your wanted level go away, for a price =================
// From story 1. Each stands on a sidewalk (map icon 线). On foot near one while wanted: pay $350 per level, then stay
// close for 5 seconds while he makes the call; walk off and the deal is off (no refund: he keeps the money). Done,
// the chase is called off like a respray. Each informant then lies low for 4 minutes of play. Records in kv('snitch').
const SN_DEF=[[7,4,'老鬼'],[3,10,'阿灿'],[11,7,'码头三叔']].map(([i,j,name])=>({x:i*P-R/2-1.6,z:j*P+P/2,name,ped:null,cd:0}));
const SN={job:null};
const SNR={n:0,paid:0};
{const s=kv('snitch');if(s&&typeof s==='object')for(const f in SNR)if(typeof s[f]==='number'&&isFinite(s[f]))SNR[f]=Math.max(0,Math.floor(s[f]));}
const SN_C=[0.95,0.75,0.2];
const snCost=()=>350*Math.max(1,heatLevel());
const snNear=pp=>SN_DEF.find(s=>Math.hypot(pp.x-s.x,pp.z-s.z)<3.2);
function snCtx(pp){
  if(G.story<1||player.car||SN.job)return null;const s=snNear(pp);if(!s)return null;
  if(s.cd>G.simT)return {label:s.name+' · 正在避风头',fn:()=>toast(s.name+'：最近风声紧，过几分钟再来','r')};
  if(heatLevel()===0)return {label:s.name+'：现在没人找你',fn:()=>toast(s.name+'：被通缉了再来找我，价钱好商量','y')};
  const cost=snCost();if(G.money<cost)return {label:s.name+'：撤掉通缉要 $'+fmt(cost),fn:()=>toast('钱不够，'+s.name+'不赊账','r')};
  return {label:'找'+s.name+'撤掉通缉 $'+fmt(cost),fn:()=>snStart(s,cost)};}
function snStart(s,cost){G.money-=cost;SN.job={s,t:5,cost};SNR.paid+=cost;sfx('coin');toast(s.name+'收了钱，正在打电话…站着别走','y');}
function snStep(dt){
  const pp=player.car||player;
  for(const s of SN_DEF){const d=Math.hypot(pp.x-s.x,pp.z-s.z);
    if(G.story>=1&&d<90&&(!s.ped||peds.indexOf(s.ped)<0)){const p=new Ped(nearestArea(s.x,s.z),0);p.x=s.x-0.6;p.z=s.z;p.y=ground(p.x,p.z);p.state='wait';p.mission=true;p.h=HPI;
      p.jk=C3(0x3b3226);p.shirt=C3(0x8a7a52);p.pants=C3(0x22201c);p.cap=C3(0x2a2a2a);p.hs=0;p.skirt=false;p.phone=true;p.fem=false;peds.push(p);s.ped=p;}
    if(s.ped&&d>140){const i=peds.indexOf(s.ped);if(i>=0)peds.splice(i,1);s.ped=null;}
    if(s.ped&&s.ped.state!=='wait'&&!s.ped.ko)s.cd=Math.max(s.cd,G.simT+30);}   // scared off: he will not deal for a while
  const J=SN.job;if(!J)return;
  if(player.car||Math.hypot(player.x-J.s.x,player.z-J.s.z)>6){SN.job=null;toast('你走开了，'+J.s.name+'把电话挂了（钱不退）','r');return;}
  J.t-=dt;if(J.t>0)return;
  SN.job=null;J.s.cd=G.simT+240;SNR.n++;snSave();
  G.heat=0;G.bustT=0;G.seenT=0;G.evade=0;G.evT=0;G.knownT=0;G.lastSeen=null;
  for(const o of cars)if(o.mode==='police'&&o.chase){o.chase=false;o.leave=[ri(0,N),ri(0,N)];}
  G.stats.escaped++;banner('通缉撤了',J.s.name+'打了个电话，警察收队了','y');sfx('ok');save();
}
const snSave=()=>kvSet('snitch',SNR);
function snDraw(){
  if(G.state==='title'||G.story<1)return;
  for(const s of SN_DEF){const dx=s.x-cam.x,dz=s.z-cam.z;if(dx*dx+dz*dz>80*80)continue;
    if(!player.car&&heatLevel()>0&&s.cd<=G.simT)marker(s.x,s.z,SN_C);}
  const J=SN.job;if(J){const s=J.s,g=ground(s.x,s.z),f=1-J.t/5;   // a bar over his head while he talks
    BO.push(s.x-0.6,g+2.35,s.z,cam.yaw+HPI,0.05,0.12,1.4,0,0.15,0.15,0.15,M.PLAIN);
    BO.push(s.x-0.6,g+2.35,s.z,cam.yaw+HPI,0.06,0.14,1.4*f,0,...SN_C,M.EMIS);}
}
function snMap(cx,to,dpr,big){
  if(G.story<1)return;const R2=cx.canvas.width/2,ir=(big?8:5.5)*dpr,hot=heatLevel()>0;
  if(!hot&&!big)return;
  for(const s of SN_DEF){const [sx,sy]=to(s.x,s.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;iconChar(cx,sx,sy,ir,'线',s.cd>G.simT?'#777':'#e0b23a');}
}
HOOKS.ctx.push(snCtx);HOOKS.step.push(snStep);HOOKS.draw.push(snDraw);HOOKS.map.push(snMap);
HOOKS.reset.push(()=>{SN.job=null;});
Object.assign(HOOKS.ib,{SN,SNR,SN_DEF,snStart});
