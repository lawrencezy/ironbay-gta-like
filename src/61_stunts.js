// ================= stunts: unique stunt jumps (特技飞跃), slow motion and a side camera =================
// Ten marked jumps: the three old ramps plus seven built here. Leave one fast enough and time slows down while a
// side camera follows the car; land inside the jump's zone for the bonus. Progress lives in kv('stunts').
// Also here: canal water sinks cars, and its side rails stop them (they used to drive on the water).

// ---- small helpers for things added after the world was built ----
function addCol(x0,z0,x1,z1,top,k){const o={x0,z0,x1,z1,top,k,on:true,q:0};COLS.push(o);
  const i0=clamp(Math.floor((x0+HO)/HS),0,HD-1),i1=clamp(Math.floor((x1+HO)/HS),0,HD-1),j0=clamp(Math.floor((z0+HO)/HS),0,HD-1),j1=clamp(Math.floor((z1+HO)/HS),0,HD-1);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)HG[j*HD+i].push(o);return o;}
// boxes drawn each frame near the camera: [x,y,z,yaw,sx,sy,sz,pitch,r,g,b,mat]
const XBOX=[];
function xbox(list,x,z,rad){const g={x,z,rad,list};XBOX.push(g);return g;}
function drawXBoxes(){const dd=Q.dist+30;
  for(const g of XBOX){const dx=g.x-cam.x,dz=g.z-cam.z;if(dx*dx+dz*dz>dd*dd||!sphereIn(FR,g.x,2,g.z,g.rad))continue;
    for(const b of g.list)BO.push(b[0],b[1],b[2],b[3],b[4],b[5],b[6],b[7],b[8],b[9],b[10],b[11],b[12]||0,b[13]||0);}}
HOOKS.draw.push(drawXBoxes);
function mapPaint(fn){const c=mapImg.getContext('2d');c.save();c.setTransform(MAPS,0,0,MAPS,MAPO*MAPS,MAPO*MAPS);fn(c);c.restore();}

// the lip block of a ramp used to be as tall as the ramp: a car driving up met it with its nose while its middle was still
// low, and bounced back (carStatic compares a collider's top with the car's centre). Lower, it still stops cars and people
// coming at the lip from behind or the side at ground level.
const LIP=0.4;
for(const o of COLS)if(o.k==='ramp')for(const r of RAMPS){const lx=r.x+r.dx*r.len,lz=r.z+r.dz*r.len;if(lx>=o.x0-0.01&&lx<=o.x1+0.01&&lz>=o.z0-0.01&&lz<=o.z1+0.01){o.top=r.base+r.h*LIP;break;}}
// a ramp like the world's own (same look), built after load: ground() reads RAMPS, the lip gets a collider
function stuntRamp(x,z,dx,dz,len,w,h,base){
  const r={x,z,dx,dz,len,w,h,base};RAMPS.push(r);
  const a=Math.atan2(h,len),L=Math.hypot(len,h),t=0.5,yw=Math.atan2(dx,dz),cx=x+dx*len/2,cz=z+dz*len/2,cy=base+h/2-t/2*Math.cos(a);
  const wood=C3(0xc9a66b),dark=C3(0x8a6a44),post=C3(0x6a5038),list=[];
  list.push([cx,cy,cz,yw,w,t,L,-a,...wood,M.PLAIN],[x+dx*(len-0.6),base+h/2,z+dz*(len-0.6),yw,w,h,1.2,0,...dark,M.PLAIN]);
  for(const s of [-1,1])list.push([cx-dz*s*(w/2),cy+0.35,cz+dx*s*(w/2),yw,0.15,0.4,L,-a,...PL.yel,M.PLAIN]);
  for(const f of [0.4,0.72]){const hh=h*f,px=x+dx*len*f,pz=z+dz*len*f;for(const s of [-1,1])list.push([px-dz*s*(w/2-0.35),base+hh/2,pz+dx*s*(w/2-0.35),yw,0.3,hh,0.3,0,...post,M.PLAIN]);}
  xbox(list,cx,cz,len);
  const ex=x+dx*(len-1.2),ez=z+dz*(len-1.2),ex2=x+dx*len,ez2=z+dz*len,hw=w/2;
  addCol(Math.min(ex,ex2)-(dz?hw:0),Math.min(ez,ez2)-(dx?hw:0),Math.max(ex,ex2)+(dz?hw:0),Math.max(ez,ez2)+(dx?hw:0),base+h*LIP,'ramp');
  mapPaint(c=>{c.fillStyle='#e0b25a';c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx));c.fillRect(0,-w/2,len,w);c.restore();});
  return r;
}

// ---- the jumps: ramp, landing zone [x0,z0,x1,z1], launch speed that starts the slow motion (m/s), camera side ----
const STUNTS=[
 {id:'beachE',kmh:90,name:'海滨东坡',ri:0,zone:[444,684,505,709],v:21,cs:1,cash:600},
 {id:'beachW',kmh:90,name:'海滨西坡',ri:1,zone:[52,684,100,709],v:21,cs:-1,cash:600},
 {id:'north',kmh:90,name:'北岸坡',ri:2,zone:[344,-17.5,405,-8],v:20,cs:-1,cash:500},
 {id:'quayN',kmh:90,name:'码头北段',r:[684.5,118,0,1,12,6,3,0.15],zone:[666,147,690,208],v:21,cs:1,cash:700},
 {id:'canalE',kmh:125,name:'运河东口',r:[684.5,440,0,1,12,6,4.2,0.15],zone:[664,497,690,548],v:28,cs:1,cash:1500},
 {id:'box',kmh:90,name:'码头集装箱',r:[684.5,598,0,1,12,6,4.2,0.15],zone:[640,629,690,702],v:23,cs:1,cash:1200},
 {id:'canalW',kmh:125,name:'运河西口',r:[-11.5,510,0,-1,12,6,4.2,0.15],zone:[-18,404,7,455],v:28,cs:-1,cash:1500},
 {id:'westN',kmh:90,name:'西岸长堤',r:[-11.5,342,0,-1,12,6,3,0.15],zone:[-18,268,7,318],v:20,cs:-1,cash:600},
 {id:'tower',kmh:105,name:'救生塔',r:[357,702,-1,0,12,5,4.2,0.02],zone:[262,695,326,711],v:24,cs:-1,cash:1000},
 {id:'wheel',kmh:105,name:'摩天轮',r:[268,707.5,-1,0,12,5,4.2,0.02],zone:[176,702,228,711.5],v:26,cs:-1,cash:1200,cam:[201,4.6,722]}
];
for(const s of STUNTS){s.r=s.ri!=null?RAMPS[s.ri]:stuntRamp(...s.r);const r=s.r;s.lx=r.x+r.dx*r.len;s.lz=r.z+r.dz*r.len;s.ly=r.base+r.h;}
// a stack of containers to clear on the quay (two high)
{const z0=620,z1=626.1,cols=[0xb8392a,0x2c7fb8,0xe39a1b,0x2f9a5a,0x3a4a8c,0xcf5a1a],list=[];
  for(let i=0;i<3;i++)for(let k=0;k<2;k++){const x=681.2+i*2.5,c=C3(cols[(i*2+k)%cols.length]);list.push([x+1.22,0.17+k*2.6+1.3,(z0+z1)/2,0,2.44,2.6,z1-z0,0,...c,M.CONT]);}
  xbox(list,684.9,623,8);addCol(681.2,z0,688.7,z1,0.17+5.2,'b');mapPaint(c=>{c.fillStyle='rgba(30,32,36,.55)';c.fillRect(681.2,z0,7.5,z1-z0);});}

// ---- canal water: the side rails stop cars, and a car that comes down on the water sinks ----
for(let i=0;i<N;i++){const x0=i*P+R/2,x1=(i+1)*P-R/2;addCol(x0,CANAL0-0.3,x1,CANAL0-0.05,1,'r');addCol(x0,CANAL1+0.05,x1,CANAL1+0.3,1,'r');}
addCol(XMIN,CANAL0-0.3,-R/2,CANAL0,1,'r');addCol(XMIN,CANAL1,-R/2,CANAL1+0.3,1,'r');addCol(W+R/2,CANAL0-0.3,XMAX,CANAL0,1,'r');addCol(W+R/2,CANAL1,XMAX,CANAL1+0.3,1,'r');
function overWater(x,z){return z>CANAL0-0.05&&z<CANAL1+0.05&&x>XMIN&&x<XMAX&&Math.abs(x-Math.round(x/P)*P)>R/2;}
function waterStep(){for(const c of cars)if(c.mode!=='traffic'&&!c.air&&!c.sunk&&overWater(c.x,c.z))c.y=-0.8;}  // carEffects sinks it next step

// ---- state ----
const SJ={done:{},best:{},cur:null,shot:null,onS:null,onT:-9,wasAir:false,slowT:1,box:null};
{const s=kv('stunts');if(s&&typeof s==='object'){if(s.done)for(const k in s.done)if(STUNTS.some(o=>o.id===k))SJ.done[k]=1;if(s.best)for(const k in s.best)if(typeof s.best[k]==='number')SJ.best[k]=s.best[k];}}
function stuntSave(){kvSet('stunts',{done:SJ.done,best:SJ.best});}
const stuntCount=()=>Object.keys(SJ.done).length;
function onStuntRamp(c){for(const s of STUNTS){const r=s.r,dx=c.x-r.x,dz=c.z-r.z,u=dx*r.dx+dz*r.dz;if(u<-0.5||u>r.len+1)continue;if(Math.abs(-dx*r.dz+dz*r.dx)>r.w/2+0.4)continue;return s;}return null;}
function onStuntRampNear(c,d){for(const s of STUNTS){if(SJ.done[s.id])continue;const r=s.r,dx=r.x-c.x,dz=r.z-c.z;if(dx*dx+dz*dz<d*d&&c.vx*r.dx+c.vz*r.dz>4&&dx*r.dx+dz*r.dz>0)return s;}return null;}
const inZone=(s,x,z)=>x>=s.zone[0]&&x<=s.zone[2]&&z>=s.zone[1]&&z<=s.zone[3];

function stuntStep(dt){
  waterStep();
  const c=player.car,J=SJ.cur;
  if(J){
    J.t+=dt;if(c===J.car&&c.y>J.top)J.top=c.y;
    if(!c||c!==J.car||J.car.dead){stuntEnd(false,J.car&&J.car.sunk?'掉进水里了':'翻车了');return;}
    // on a bike the rider soaks up the landing (onLand throws riders off above 11 m/s)
    if(c.air&&c.m.k==='moto'&&c.vy<-10.4&&c.y-ground(c.x,c.z)<2.5)c.vy=-10.4;
    if(!c.air){const z=inZone(J.s,c.x,c.z);if(z)stuntEnd(true);else stuntEnd(false,overWater(c.x,c.z)?'掉进水里了':'没落在终点区');}
    else if(J.t>7)stuntEnd(false,'飞太久了');
    SJ.wasAir=true;return;}
  if(!c||c.dead){SJ.wasAir=false;SJ.onS=null;return;}
  if(!G.tips.stunt&&onStuntRampNear(c,70)){TIPS.stunt=()=>'金色标志的是特技飞跃：冲上坡道够快会慢动作，落进黄框才算数';tip('stunt');}
  if(!c.air){const s=onStuntRamp(c);if(s){SJ.onS=s;SJ.onT=G.simT;SJ.onV=c.vx*s.r.dx+c.vz*s.r.dz;}}
  else if(!SJ.wasAir&&SJ.onS&&G.simT-SJ.onT<0.25){const s=SJ.onS,v=c.vx*s.r.dx+c.vz*s.r.dz;if(v>=s.v&&c.vy>0.5)stuntStart(s,c);}
  SJ.wasAir=c.air;
}
function stuntStart(s,c){
  const r=s.r,vh=Math.hypot(c.vx,c.vz),gl=ground((s.zone[0]+s.zone[2])/2,(s.zone[1]+s.zone[3])/2),T=(c.vy+Math.sqrt(c.vy*c.vy+44*Math.max(0,c.y-gl)))/22;
  const range=vh*T,ux=c.vx/vh,uz=c.vz/vh,px=-r.dz*s.cs,pz=r.dx*s.cs,apex=c.y+c.vy*c.vy/44;
  // the camera waits beside the middle of the flight, a little towards the landing, and pans with the car
  const D=clamp(range*0.42,13,24),mx=c.x+ux*range*0.6,mz=c.z+uz*range*0.6;
  SJ.cur={s,car:c,t:0,x0:c.x,z0:c.z,top:c.y,v:vh,hp0:c.hp};
  SJ.shot=s.cam?{x:s.cam[0],y:s.cam[1],z:s.cam[2]}:{x:mx+px*D,y:clamp(lerp(c.y,apex,0.55)+1.2,2.5,10),z:mz+pz*D};Object.assign(SJ.shot,{tx:c.x,ty:c.y+0.8,tz:c.z,t:0,end:0,car:c});
  SJ.slowT=0.35;cam.shot=stuntCam;sfx('jump');
}
function stuntEnd(ok,why){
  const J=SJ.cur;SJ.cur=null;SJ.slowT=1;if(SJ.shot)SJ.shot.end=ok?0.9:1.3;
  const s=J.s,dist=Math.round(Math.hypot(J.car.x-s.lx,J.car.z-s.lz));
  if(!ok){toast('特技飞跃失败：'+why,'r');return;}
  // a landing inside the zone is a clean one: it costs the car at most a few points, not the full hard-landing damage
  const c=J.car;if(c&&!c.dead&&c.hp<J.hp0-8){c.hp=J.hp0-8;if(c.hp>20)c.burnT=0;}
  const first=!SJ.done[s.id],rec=dist>(SJ.best[s.id]||0);SJ.done[s.id]=1;if(rec)SJ.best[s.id]=dist;stuntSave();
  const cash=first?s.cash:100;G.money+=cash;sfx('ok');
  const n=stuntCount();banner('特技飞跃 '+n+'/'+STUNTS.length,s.name+' · '+dist+' 米 · +$'+fmt(cash)+(!first&&rec?' · 新纪录':''),'y');
  if(first&&n===STUNTS.length){G.money+=10000;setTimeout(()=>{banner('全部特技飞跃完成','铁湾最野的车手 · +$10,000','y');sfx('ok');},3400);}
  save();
}
// side camera: fixed spot beside the flight, follows the car, a slower zoom; ends a moment after the landing
function stuntCam(dt){
  const S=SJ.shot;if(!S)return false;const c=S.car;
  if(!SJ.cur){S.end-=dt;if(S.end<=0||!c){SJ.shot=null;return false;}}
  S.t+=dt;const k=1-Math.exp(-dt*9);S.tx+=(c.x-S.tx)*k;S.ty+=(c.y+0.8-S.ty)*k;S.tz+=(c.z-S.tz)*k;
  cam.x=S.x;cam.y=S.y;cam.z=S.z;cam.tx=S.tx;cam.ty=S.ty;cam.tz=S.tz;
  const d=Math.hypot(c.x-S.x,c.z-S.z),asp=cv.clientWidth/Math.max(1,cv.clientHeight);
  cam.fov=damp(cam.fov,clamp(2*Math.atan(Math.tan(0.5)/asp*clamp(18/d,0.7,1.5)),0.45,1.1),3,dt);cam.occ=1;
  return true;
}
// slow motion eases in and out on the real clock; a letterbox while the side camera runs
const LBOX=document.createElement('div');LBOX.id='lbox';$('app').insertBefore(LBOX,$('hud')||null);
{const st=document.createElement('style');st.textContent='#lbox{position:absolute;inset:0;pointer-events:none}#lbox::before,#lbox::after{content:"";position:absolute;left:0;right:0;height:9vh;background:#000;transform:scaleY(0);transition:transform .35s}#lbox::before{top:0;transform-origin:top}#lbox::after{bottom:0;transform-origin:bottom}#lbox.on::before,#lbox.on::after{transform:scaleY(1)}#app.cine #touch .tb,#app.cine #joyHint{opacity:.25}#app.cine #tl,#app.cine #tr,#app.cine #speedo,#app.cine #obj{opacity:.4}';document.head.appendChild(st);}
function stuntHud(dt){
  const t=G.state==='play'?SJ.slowT:1,g=G.slow||1;G.slow=t<g?Math.max(t,g-dt*3):Math.min(t,g+dt*1.6);if(Math.abs(G.slow-1)<1e-3)G.slow=1;
  const on=!!SJ.shot&&cam.shot===stuntCam;if(LBOX._on!==on){LBOX._on=on;LBOX.classList.toggle('on',on);$('app').classList.toggle('cine',on);}
}
function stuntReset(){SJ.cur=null;SJ.shot=null;SJ.slowT=1;G.slow=1;if(cam.shot===stuntCam)cam.shot=null;}

// ---- what the player sees: a gold sign over each jump not yet done, the landing zone when it matters ----
const SIGN_DONE=[0.85,0.85,0.8],SIGN_TODO=[1,0.78,0.2];
function stuntDraw(){
  if(G.state==='title')return;const t=G.simT,c=player.car,J=SJ.cur;
  for(const s of STUNTS){const r=s.r,dx=r.x-cam.x,dz=r.z-cam.z;if(dx*dx+dz*dz>200*200)continue;
    const done=SJ.done[s.id],col=done?SIGN_DONE:SIGN_TODO,yw=Math.atan2(r.dx,r.dz),bx=r.x-r.dx*3,bz=r.z-r.dz*3;
    if(sphereIn(FR,bx,3,bz,4)){for(const q of [-1,1]){const px=bx-r.dz*q*(r.w/2+0.6),pz=bz+r.dx*q*(r.w/2+0.6);
        BO.push(px,1.4,pz,yw,0.18,2.8,0.18,0,0.2,0.2,0.22,M.PLAIN);BO.push(px,2.9,pz,yw,0.9,0.5,0.08,0,col[0],col[1],col[2],M.EMIS);}
      if(!done){const y=4.6+Math.sin(t*2.4)*0.25,a=t*1.5;BO.push(r.x+r.dx*2,y,r.z+r.dz*2,a,1.1,0.22,0.22,0.6,1,0.78,0.2,M.EMIS);BO.push(r.x+r.dx*2,y,r.z+r.dz*2,a,1.1,0.22,0.22,-0.6,1,0.78,0.2,M.EMIS);
        BG.push(r.x+r.dx*2,y,r.z+r.dz*2,0,3,3,3,0,0.5,0.38,0.08,M.GLOW);}}
    const show=J?J.s===s:c&&!c.dead&&Math.hypot(c.x-r.x,c.z-r.z)<90&&(c.vx*r.dx+c.vz*r.dz)>4;
    if(show){const Z=s.zone,x0=Z[0],z0=Z[1],x1=Z[2],z1=Z[3],y=ground((x0+x1)/2,(z0+z1)/2)+0.06,k=0.55+0.45*Math.sin(t*6),r1=k,g1=0.82*k,b1=0.25*k;
      BO.push((x0+x1)/2,y,z0,0,x1-x0,0.05,0.45,0,r1,g1,b1,M.EMIS);BO.push((x0+x1)/2,y,z1,0,x1-x0,0.05,0.45,0,r1,g1,b1,M.EMIS);
      BO.push(x0,y,(z0+z1)/2,0,0.45,0.05,z1-z0,0,r1,g1,b1,M.EMIS);BO.push(x1,y,(z0+z1)/2,0,0.45,0.05,z1-z0,0,r1,g1,b1,M.EMIS);
      for(let q=0;q<4;q++)BG.push(q&1?x1:x0,1.2,q&2?z1:z0,0,1.6,2.4,1.6,0,0.6,0.45,0.1,M.GLOW);}
  }
}
function stuntMap(c,to,dpr,big){
  const R2=c.canvas.width/2,ir=(big?7:5.5)*dpr;
  for(const s of STUNTS){const done=SJ.done[s.id];if(!big&&done)continue;const [sx,sy]=to(s.r.x+s.r.dx*s.r.len/2,s.r.z+s.r.dz*s.r.len/2);
    if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;iconChar(c,sx,sy,ir,'飞',done?'#8d8a80':'#ffc42e');}
}
HOOKS.step.push(stuntStep);HOOKS.hud.push(stuntHud);HOOKS.draw.push(stuntDraw);HOOKS.map.push(stuntMap);HOOKS.reset.push(stuntReset);
HOOKS.ib.STUNTS=STUNTS;HOOKS.ib.SJ=SJ;HOOKS.ib.overWater=overWater;HOOKS.ib.stuntReset=stuntReset;
