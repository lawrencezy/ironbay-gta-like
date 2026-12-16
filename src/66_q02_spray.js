// ================= 喷漆店 (respray at the two garages to lose the police) and 抢劫便利店 (hold up four corner-shop kiosks) =================
// 喷漆: drive into 鲍记车行 / 修车厂 while wanted and out of the police's sight for a moment: the shutter rolls down, the car
// comes out in a new colour and repaired, the wanted level is gone. A respray during a story 'escape' step counts as
// escaping (storyTick sees heat 0 and moves on). Garages pulse pink on the minimap and the big map while wanted.
// 抢劫: four street kiosks with their own signs; armed and at the counter, 抢劫: the clerk puts their hands up and cash
// ticks into your pocket while you stay close (walk off to end early); heat 1 at once, 2 if you stay long. Sometimes the
// clerk grabs the phone instead. Each shop shuts for one in-game day afterwards: play clock and cooldowns in kv('holdup').

// ---- signs drawn into free cells of the sign atlas (15_tex.js), after the atlas was built ----
function addSignCell(key,main,bg,fg){
  if(ATLAS.cells[key]!=null)return ATLAS.cells[key];
  SIGN_DEFS.push([key,main,'',bg,fg]);const i=SIGN_DEFS.length-1;if(i>=4*ATLAS_ROWS)return ATLAS.cells.cvs??0;
  try{const cv2=document.createElement('canvas');cv2.width=256;cv2.height=64;const c=cv2.getContext('2d');
    c.fillStyle=bg;c.fillRect(0,0,256,64);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.strokeRect(4,4,248,56);
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';let s=36;do{c.font=`800 ${s}px ${FONT_ZH}`;s-=1;}while(c.measureText(main).width>232&&s>10);
    c.fillText(main,128,34);
    const prev=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,ATLAS.tex);
    gl.texSubImage2D(gl.TEXTURE_2D,0,(i%4)*256,Math.floor(i/4)*64,gl.RGBA,gl.UNSIGNED_BYTE,cv2);gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,prev);
  }catch(e){}
  ATLAS.cells[key]=i;return i;
}
// small sounds of our own, through the same mixer as sfx()
function spSfx(k){
  if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{if(k==='shutter'){for(let i=0;i<9;i++)noise(0.07,600+i*40,0.16,'bandpass',i*0.055);noise(0.25,180,0.35,'lowpass',0.5);}
    else if(k==='spray'){for(let i=0;i<3;i++)noise(0.38,5200,0.12,'highpass',i*0.45);}
    else if(k==='till'){tone('triangle',1760,1760,0.06,0.07);tone('sine',2640,2640,0.1,0.06,0.05);}
    else if(k==='alarm'){for(let i=0;i<4;i++){tone('square',880,1320,0.16,0.07,i*0.34);tone('square',1320,880,0.16,0.07,i*0.34+0.17);}}
  }catch(e){}
}

// ================= 喷漆店 =================
const SPRAY={job:null,cost:[0,150,250,400,600,800],tip:!!(kv('spray')||{}).tip};
const sprayCost=()=>SPRAY.cost[clamp(heatLevel(),1,5)];
const sprayName=r=>r===BAO?'鲍记车行':'修车厂';
function sprayAt(pp){for(const r of REPAIRS)if(Math.hypot(pp.x-r.x,pp.z-r.z)<7)return r;return null;}
// the police's own sight check (policeTick): seenT is 0 while any unit sees you or a fresh report says where you are
const spraySeen=()=>G.seenT<1.2;
function sprayCtx(pp){
  if(SPRAY.job)return {label:'喷漆中…',fn:()=>{}};
  const c=player.car;if(!c||c.dead||heatLevel()<=0)return null;
  const r=sprayAt(pp);if(!r)return null;
  if(c.model==='police'||c.model==='swat')return {label:'警车不接',fn:()=>{toast('警车可不敢碰，换辆车再来','r');sfx('fail');}};
  if(spraySeen())return {label:'喷漆：先甩开警察视线',fn:()=>{toast('警察正盯着你，进门会被认出来——先甩开他们的视线','r');sfx('fail');}};
  const cost=sprayCost();return {label:'喷漆甩掉通缉 $'+cost,fn:()=>startSpray(r,cost)};
}
function startSpray(r,cost){
  const c=player.car;if(!c||SPRAY.job||heatLevel()<=0)return;
  if(G.money<cost){toast('钱不够，喷漆要 $'+cost,'r');sfx('fail');return;}
  G.money-=cost;c.vx=c.vz=0;c.av=0;c.nitroOn=false;
  SPRAY.job={c,r,t:0,x:c.x,z:c.z,h:c.h,cost,done:false,name:sprayName(r)};spSfx('shutter');sfx('door');
}
function applySpray(J){
  J.done=true;const c=J.c;let i=ri(0,PAINTS.length-1);if(PAINTS[i]===undefined||i===c.paintI)i=(i+1+ri(0,PAINTS.length-2))%PAINTS.length;
  c.paintI=i;c.col=C3(PAINTS[i]);if(c.mine)G.paint=i;c.hp=c.hpMax;c.burnT=0;
  G.heat=0;G.bustT=0;G.seenT=0;G.evade=0;G.evT=0;G.knownT=0;G.lastSeen=null;
  for(const o of cars)if(o.mode==='police'&&o.chase){o.chase=false;o.leave=[ri(0,N),ri(0,N)];}
  G.stats.escaped++;spSfx('spray');save();
}
function endSpray(){SPRAY.job=null;}
function sprayStep(dt){
  if(!SPRAY.tip&&heatLevel()>0&&player.car&&!MS){SPRAY.tip=true;kvSet('spray',{tip:1});
    setTimeout(()=>toast('被通缉时开去喷漆（地图上粉色「喷」）能甩掉警察','y'),1500);}
  const J=SPRAY.job;if(!J)return;J.t+=dt;const c=J.c;
  if(player.car!==c||c.dead){if(!J.done){G.money+=J.cost;toast('喷漆取消，钱退给你了');}endSpray();return;}
  c.x=J.x;c.z=J.z;c.h=J.h;c.vx=c.vz=0;c.av=0;c.yr=0;c.vfs=0;c.nitroOn=false;G.bustT=0;
  if(!J.done&&J.t>=1.1)applySpray(J);
  if(J.t>=2.05&&!J.up){J.up=true;spSfx('shutter');sfx('ok');banner('焕然一新','通缉已清除 · 新车漆 · 车也修好了 · -$'+J.cost,'y');}
  if(J.t>=2.7)endSpray();
}
// the roller shutter over the screen, driven by sim time so it also plays in the step-by-step tests
const SHUT=document.createElement('div');SHUT.id='sprShut';SHUT.hidden=true;
SHUT.innerHTML='<style>#sprShut{position:absolute;left:0;right:0;top:0;height:100%;z-index:29;pointer-events:none;display:grid;place-items:center;'+
  'background:repeating-linear-gradient(180deg,#6b737b 0 13px,#4b5158 13px 16px,#7a828a 16px 24px);box-shadow:0 6px 18px rgba(0,0,0,.6);border-bottom:10px solid #2c3035}'+
  '#sprShut div{font:800 clamp(20px,5vmin,34px) '+FONT_ZH.replace(/"/g,"'")+';color:#ffe08a;background:rgba(20,22,26,.82);padding:10px 22px;border-radius:12px;text-align:center;line-height:1.35}'+
  '#sprShut small{display:block;font-size:.5em;color:#fff;opacity:.85;font-weight:600}</style><div><span></span><small></small></div>';
$('app').appendChild(SHUT);
function sprayHud(){
  const J=SPRAY.job;if(!J){if(!SHUT.hidden)SHUT.hidden=true;return;}
  const t=J.t,f=t<0.5?sstep(0,0.5,t):t<2.05?1:1-sstep(2.05,2.6,t);
  SHUT.hidden=false;SHUT.style.transform=`translateY(${(-100*(1-f)).toFixed(1)}%)`;
  setText(SHUT.querySelector('span'),J.name+(J.done?' · 喷好了':' · 喷漆中…'));
  setText(SHUT.querySelector('small'),J.done?'警察认不出这辆车了':'换个颜色，顺手修车');
}
function sprayMap(c,to,dpr,big){
  if(heatLevel()<=0||G.state==='title')return;
  const R2=c.canvas.width/2,ir=(big?11:7.5)*dpr,k=0.5+0.5*Math.sin(G.simT*6);
  for(const r of REPAIRS){let [sx,sy]=to(r.x,r.z);
    if(!big){const dx=sx-R2,dy=sy-R2,d=Math.hypot(dx,dy),lim=R2-ir-2;if(d>lim){sx=R2+dx/d*lim;sy=R2+dy/d*lim;}}
    c.beginPath();c.arc(sx,sy,ir*(1.3+0.35*k),0,TAU);c.lineWidth=2.5*dpr;c.strokeStyle=`rgba(255,79,216,${(0.45+0.5*k).toFixed(2)})`;c.stroke();
    iconChar(c,sx,sy,ir,'喷','#ff4fd8');
    if(big){c.font=`700 ${Math.round(12*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.textBaseline='middle';const tx=sx+ir*1.7+3*dpr,ty=sy-ir*1.7;
      c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText('喷漆甩通缉',tx,ty);c.fillStyle='#ff9be8';c.fillText('喷漆甩通缉',tx,ty);c.textAlign='center';}}
}
function sprayDraw(){if(heatLevel()<=0||G.state==='title')return;for(const r of REPAIRS)beam(r.x,r.z,[1,0.31,0.85],6);}

// ================= 抢劫便利店 =================
// [id, name, block i, block j, which way the shop faces (yaw of the wall's outward normal), sign colours]
const HOLD_DEFS=[['aming','阿明士多',6,10,0,'#c8202a','#fff3c4'],['linli','好邻里便利店',3,6,-HPI,'#1f6fb8','#ffffff'],
  ['faji','发记小卖部',5,2,HPI,'#f2c230','#5a1a10'],['jiefang','街坊士多',1,10,HPI,'#1f8a4c','#ffffff']];
const HOLD={shops:[],run:null,clock:0,cd:{},saveT:0,n:0,total:0};
{const s=kv('holdup');if(s&&typeof s==='object'){if(typeof s.clock==='number'&&isFinite(s.clock))HOLD.clock=Math.max(0,s.clock);
  for(const f of ['n','total'])if(typeof s[f]==='number'&&isFinite(s[f]))HOLD[f]=Math.max(0,Math.floor(s[f]));
  if(s.cd&&typeof s.cd==='object')for(const k in s.cd)if(typeof s.cd[k]==='number'&&isFinite(s.cd[k]))HOLD.cd[k]=s.cd[k];}}
const holdSave=()=>kvSet('holdup',{clock:Math.round(HOLD.clock*10)/10,cd:HOLD.cd,n:HOLD.n,total:HOLD.total});
const keepClear=(x,z)=>!KEEP.some(k=>(k[0]-x)**2+(k[1]-z)**2<(k[2]+1.2)**2);
function holdPlace([id,name,bi,bj,yaw,bg,fg]){
  // the street face of a building in block (bi,bj) looking along yaw; the kiosk goes where the pavement in front is clear
  let best=null;
  for(const B of BLDS){if(Math.floor((B.x0+B.x1)/2/P)!==bi||Math.floor((B.z0+B.z1)/2/P)!==bj)continue;
    for(const F of streetFaces(B)){if(Math.abs(angDiff(F.yaw,yaw))>0.1||F.a1-F.a0<6)continue;const mid=(F.a0+F.a1)/2;
      for(let o=0;o<(F.a1-F.a0)/2-2.4;o+=0.5)for(const s of o?[1,-1]:[1]){const a=mid+o*s;
        const ok=[-1.2,0,1.2].every(e=>{const [x,z]=onFace(F,a+e,0.7);return !pointBlocked(x,z,0.55);})&&(()=>{const [x,z]=onFace(F,a,2.6);return !pointBlocked(x,z,0.6)&&keepClear(x,z);})();
        if(ok&&(!best||o<best.o)){best={F,a,o};}if(ok)break;}}}
  if(!best)return null;
  const {F,a}=best,S={id,name,F,a,yaw:F.yaw,nx:F.nx,nz:F.nz};const at=(e,out)=>onFace(F,a+e,out);
  [S.x,S.z]=at(0,0.65);[S.fx,S.fz]=at(0,2.3);S.cell=addSignCell('hold_'+id,name,bg,fg);
  // the kiosk: side panels, an awning with the sign, a counter at the front, shelves of goods on the wall, a drinks fridge
  const W=2.8,D=1.3,cb=C3(parseInt(bg.slice(1),16)),wood=C3(0xe9e2d2),dark=C3(0x2a2c30),L=[];
  const box=(e,out,y,sx,sy,sz,c,m,p1)=>{const [x,z]=at(e,out);L.push([x,y,z,F.yaw,sx,sy,sz,0,c[0],c[1],c[2],m,0,p1||0]);};
  for(const s of [-1,1])box(s*W/2,D/2,1.4,0.12,2.5,D,mulC(cb,0.8),M.PLAIN);
  box(0,D/2+0.12,2.68,W+0.3,0.14,D+0.5,cb,M.PLAIN);
  box(0,D+0.4,2.98,W+0.1,0.62,0.22,dark,M.SIGN,S.cell);
  box(0,D-0.3,0.66,W-0.3,0.98,0.5,wood,M.PLAIN);box(0,D-0.3,1.18,W-0.1,0.06,0.62,mulC(cb,0.9),M.PLAIN);
  box(0,D-0.12,2.52,W-0.4,0.06,0.1,[1,0.93,0.75],M.EMIS);
  box(0,0.06,1.5,W-0.3,2.0,0.08,dark,M.PLAIN);
  const goods=[0xe74c3c,0xf1c40f,0x3498db,0x2ecc71,0xff7aa8,0xe67e22,0xecf0f1,0x9b59b6].map(C3);let gi=id.length;
  for(const y of [0.95,1.45,1.95]){box(-0.15,0.2,y-0.2,W-0.9,0.04,0.3,mulC(wood,0.8),M.PLAIN);
    for(let e=-1.05;e<0.8;e+=0.3)box(e,0.2,y-0.06+((gi*7)%3)*0.02,0.22,0.24+((gi*5)%3)*0.04,0.2,goods[(gi++)%goods.length],M.PLAIN);}
  box(1.0,0.4,1.0,0.66,1.7,0.6,C3(0xd8dde2),M.PLAIN);box(1.0,0.72,1.05,0.56,1.4,0.04,C3(0x9ed8ff),M.GLASS);
  xbox(L,S.x,S.z,3);
  {const [x0,z0]=at(-W/2,0),[x1,z1]=at(W/2,D);addCol(Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1),2.8,'b');}
  mapPaint(c=>{c.fillStyle=bg;c.fillRect(S.x-2.5,S.z-2.5,5,5);});
  // the clerk: drawn here, not one of the city's people (they never wander off or get run over)
  const p=new Ped(AREAS[0],0);[p.x,p.z]=at(-0.35,0.42);p.h=F.yaw;p.y=ground(p.x,p.z);p.state='vend';p.face=F.yaw;p.lf=1;p.tmp=0.35;p.amp=0;p.run=0;S.clerk=p;
  return S;
}
for(const d of HOLD_DEFS){const S=holdPlace(d);if(S)HOLD.shops.push(S);}
const holdOpen=S=>!(HOLD.cd[S.id]>HOLD.clock);
function holdNear(pp){let b=null,bd=3.4;for(const S of HOLD.shops){const d=Math.hypot(pp.x-S.fx,pp.z-S.fz);if(d<bd){bd=d;b=S;}}return b;}
function holdCtx(pp){
  if(player.car)return null;const R=HOLD.run;
  if(R&&!R.over)return R.refused?null:{label:'拿钱走人 $'+fmt(R.cash),fn:()=>holdEnd(true)};
  if(MS)return null;const S=holdNear(pp);if(!S)return null;
  if(!holdOpen(S))return {label:S.name+' · 刚被抢过',fn:()=>{const h=Math.max(1,Math.ceil((HOLD.cd[S.id]-HOLD.clock)/HOUR_SEC));toast('老板还在惊魂未定，约 '+h+' 小时后再来','r');}};
  if(!armed())return {label:'抢劫：要先拿枪',fn:()=>{toast(Object.keys(G.arms).length?'先把枪拿出来再说（切换武器）':'空手可吓不住老板——先去黑市弄把枪','r');sfx('fail');}};
  return {label:'抢劫 '+S.name,fn:()=>holdStart(S)};
}
function holdStart(S){
  if(HOLD.run&&HOLD.run.over){const o=HOLD.run.S.clerk;o.state='vend';o.call=false;HOLD.run=null;}
  if(HOLD.run||!armed()||player.car||!holdOpen(S))return;
  const night=G.hour<6||G.hour>=22,total=Math.round((ri(26,48)+(night?8:0))*10);
  const R=HOLD.run={S,t:0,cash:0,total,dur:9,refused:rnd()<0.14,over:false,endT:0,lv2:false};
  HOLD.cd[S.id]=HOLD.clock+24*HOUR_SEC;holdSave(); // one in-game day of play
  player.h=Math.atan2(S.x-player.x,S.z-player.z);if(typeof GUNST!=='undefined')GUNST.lock=null;
  lifeEvent('shot',S.x,S.z);
  if(R.refused){S.clerk.state='film';S.clerk.call=true;S.clerk.ex=player.x;S.clerk.ez=player.z;spSfx('alarm');toast('「休想！」老板一把按响了警铃','r');
    if(G.heat<2)addHeat(2.05-G.heat);R.over=true;R.endT=4;return;}
  S.clerk.state='cower';S.clerk.crk=0;toast('「别开枪！钱都给你！」','y');sfx('alert');
  if(G.heat<1)addHeat(1.05-G.heat);
}
function holdEnd(left){
  const R=HOLD.run;if(!R||R.over)return;R.over=true;R.endT=3;player.gunOut=false;
  if(R.cash>0){toast((R.cash>=R.total?'收银机空了，':'')+'抢到 $'+fmt(R.cash)+(left?'，快跑！':''),'y');sfx('coin');HOLD.n++;HOLD.total+=R.cash;holdSave();}
  else toast('什么都没拿到','r');
  save();
}
function holdStep(dt){
  HOLD.clock+=dt;HOLD.saveT+=dt;if(HOLD.saveT>15){HOLD.saveT=0;if(HOLD.shops.some(S=>!holdOpen(S))||HOLD.run)holdSave();}
  const R=HOLD.run;if(!R)return;const S=R.S,cl=S.clerk;
  if(R.over){R.endT-=dt;if(R.endT<=0){cl.state='vend';cl.call=false;HOLD.run=null;}return;}
  R.t+=dt;const d=Math.hypot(player.x-S.fx,player.z-S.fz);
  if(player.car||player.state!=='foot'||d>4.6||!armed()){holdEnd(d>4.6);return;}
  player.gunOut=true;if(Math.hypot(player.vx,player.vz)<0.8)player.h=dampAng(player.h,Math.atan2(S.x-player.x,S.z-player.z),10,dt); // gun on the clerk
  const want=Math.min(R.total,Math.floor(R.total*R.t/R.dur/10)*10);
  if(want>R.cash){G.money+=want-R.cash;R.cash=want;spSfx('till');}
  if(!R.lv2&&R.t>5.5){R.lv2=true;if(G.heat<2)addHeat(2.05-G.heat);}
  if(R.cash>=R.total)holdEnd(false);
}
const HOLDM=document.createElement('div');HOLDM.className='meter';HOLDM.id='holdM';HOLDM.hidden=true;HOLDM.style.top='auto';HOLDM.style.bottom='26%';
HOLDM.innerHTML='<span></span><i><b style="background:#3ddc84"></b></i>';$('hud').appendChild(HOLDM);
function holdHud(){
  const R=HOLD.run,on=!!(R&&!R.over&&G.state==='play');show(HOLDM,on);if(!on)return;
  setText(HOLDM.firstChild,'抢劫中 $'+fmt(R.cash)+' / $'+fmt(R.total)+' · 走开就收手');setW(HOLDM.querySelector('b'),R.cash/R.total);
}
function holdDraw(){
  if(G.state==='title')return;const dd=Math.min(Q.dist,140);
  for(const S of HOLD.shops){const p=S.clerk,dx=p.x-cam.x,dz=p.z-cam.z;if(dx*dx+dz*dz>dd*dd||!sphereIn(FR,p.x,1,p.z,1.5))continue;
    if(p.state==='film')p.h=Math.atan2(p.ex-p.x,p.ez-p.z);else p.h=S.yaw;drawPed(p);
    if(!HOLD.run&&holdOpen(S)&&armed()&&!player.car&&!MS&&dx*dx+dz*dz<60*60)BO.push(S.fx,2.2+Math.sin(G.simT*2.2)*0.15,S.fz,G.simT*1.6,0.45,0.45,0.45,0.785,0.24,0.86,0.52,M.EMIS);}
}
function holdMap(c,to,dpr,big){
  if(G.state==='title')return;const R2=c.canvas.width/2,ir=(big?8:6)*dpr;
  for(const S of HOLD.shops){const [sx,sy]=to(S.x,S.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;const open=holdOpen(S);
    c.globalAlpha=open?1:0.45;iconChar(c,sx,sy,ir,'抢',open?'#3ddc84':'#8a9098');c.globalAlpha=1;
    if(big&&c.canvas.width/dpr>450){const t=S.name+(open?'':' · 打烊');c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.textBaseline='middle';c.lineWidth=3*dpr;
      c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(t,sx+ir+3*dpr,sy);c.fillStyle='#fff';c.fillText(t,sx+ir+3*dpr,sy);c.textAlign='center';}}
}
function holdReset(){player.gunOut=false;const R=HOLD.run;if(R){R.S.clerk.state='vend';R.S.clerk.call=false;HOLD.run=null;}holdSave();}

HOOKS.step.push(sprayStep,holdStep);HOOKS.ctx.push(sprayCtx,holdCtx);HOOKS.draw.push(sprayDraw,holdDraw);HOOKS.hud.push(sprayHud,holdHud);
HOOKS.map.push(sprayMap,holdMap);HOOKS.reset.push(()=>{SPRAY.job=null;},holdReset);
Object.assign(HOOKS.ib,{SPRAY,startSpray,sprayCtx,HOLD,holdStart,holdEnd,holdCtx});
