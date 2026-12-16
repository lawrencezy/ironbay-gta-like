// ================= AI: police search, helicopter, roadblocks, scripted drivers =================
function dynAI(c,dt){c.gas=0;c.brake=0.6;c.hb=false;
  if(c.driver&&!c.dead){c.exitT-=dt;if(c.exitT<=0&&c.spd<1){c.driver=false;c.mode='parked';const fx=Math.sin(c.h),fz=Math.cos(c.h);spawnPedAt(c.x+fz*(c.m.w/2+0.9),c.z-fx*(c.m.w/2+0.9),false);}}}
function navStep(c,goal){
  if(!c.nav)c.nav=nodeOf(c.x,c.z);
  if(Math.hypot(c.nav[0]*P-c.x,c.nav[1]*P-c.z)<10){
    const [k,m]=c.nav;let best=c.nav,bd=1e9;
    for(const [dx,dz] of DIRS){const a=k+dx,b=m+dz;if(!inGrid(a,b))continue;
      let d=Math.abs(a-goal[0])+Math.abs(b-goal[1]);if(c.prevNav&&a===c.prevNav[0]&&b===c.prevNav[1])d+=0.7;
      d+=Math.abs(angDiff(c.h,Math.atan2(dx,dz)))*0.15+rnd()*0.2;if(d<bd){bd=d;best=[a,b];}}
    c.prevNav=c.nav;c.nav=best;}
  return [c.nav[0]*P,c.nav[1]*P];
}
// steer toward a point; maxV caps the speed, slowing for sharp corners
function steerTo(c,tx,tz,dt,maxV=99){
  const want=Math.atan2(tx-c.x,tz-c.z),da=angDiff(c.h,want),ad=Math.abs(da),vf=c.vfs||0;
  c.hb=false;c.nitroOn=false;
  if(c.revT>0){c.revT-=dt;c.gas=0;c.brake=1;c.steerIn=clamp(da*2,-1,1);return;}
  c.steerIn=clamp(-da*2.4,-1,1);
  const vCorner=ad>1.2?7:ad>0.6?13:99,v=Math.min(maxV,vCorner);
  if(vf>v+1.5){c.gas=0;c.brake=clamp((vf-v)/6,0.3,1);}else{c.gas=ad>1.3?0.4:1;c.brake=0;}
  if(vf>15&&ad>1)c.hb=true;
  if(c.spd<1.5&&c.gas>0)c.stuckT+=dt;else c.stuckT=Math.max(0,c.stuckT-dt);
  if(c.stuckT>1.1){c.stuckT=0;c.revT=0.9+rnd()*0.5;}
}
function policeAI(c,dt){
  if(c.dead){c.gas=0;c.brake=1;return;}
  if(c.empty){copsReturn(c,dt);return;}if(c.unloadCd>0)c.unloadCd-=dt;
  if(c.block){c.gas=0;c.brake=1;c.hb=true;const pp=player.car||player,d=Math.hypot(pp.x-c.x,pp.z-c.z);c.blockT=(c.blockT||0)+dt;
    if(d<28)c.near=true;if((c.near&&d>40)||c.blockT>45){c.block=false;c.chase=heatLevel()>0;}return;}
  const pp=player.car||player,dp=Math.hypot(pp.x-c.x,pp.z-c.z);
  c.losT-=dt;if(c.losT<=0){c.losT=0.3;c.losOK=dp<90&&los(c.x,c.z,pp.x,pp.z);}
  let tx,tz,cap=c.chase?99:16;
  if(c.chase){
    // the 特警 van stops further out and unloads as soon as you slow down
    const ur=c.swat?26:player.car?16:20,us=c.swat?7:3;if(dp<ur&&(!player.car||player.car.spd<us)&&!(c.unloadCd>0)&&c.spd<(c.swat?7:5)){copsUnload(c);return;}
    if(!player.car&&dp<12){c.gas=0;c.brake=c.spd>1?1:0;c.steerIn=0;c.hb=true;return;}
    const seenNow=G.seenT<0.5;
    if(seenNow&&dp<34&&c.losOK){const vx=player.car?player.car.vx:player.vx,vz=player.car?player.car.vz:player.vz;tx=pp.x+vx*0.35;tz=pp.z+vz*0.35;c.nav=null;
      // pull up next to a slow car to arrest; at one star never ram, from two stars ram cars that flee
      const pv=Math.hypot(vx,vz);if(player.car&&(pv<4||heatLevel()<2))cap=Math.max(0,(dp-6.5)*0.9)+(pv<4?0:pv);
      if(!player.car)cap=Math.min(cap,Math.max(0,(dp-9)*1.1)+1.5);
      // up to three stars they push and box you in rather than ram at full speed
      else if(pv>5&&heatLevel()<=3&&dp<14&&Math.sin(c.h)*vx+Math.cos(c.h)*vz>0)cap=Math.min(cap,pv+4);}
    else{const ls=seenNow||!G.lastSeen?pp:G.lastSeen,goal=nodeOf(ls.x,ls.z),t=navStep(c,goal);tx=t[0];tz=t[1];
      if(seenNow&&c.nav[0]===goal[0]&&c.nav[1]===goal[1]&&Math.hypot(tx-c.x,tz-c.z)<12){tx=pp.x;tz=pp.z;}
      if(!seenNow&&c.nav[0]===goal[0]&&c.nav[1]===goal[1]&&Math.hypot(tx-c.x,tz-c.z)<12)c.nav=[clamp(goal[0]+ri(-2,2),0,N),clamp(goal[1]+ri(-2,2),0,N)];}
  }else{const t=navStep(c,c.leave||[0,0]);tx=t[0];tz=t[1];}
  // coming the other way at the player's car: keep right and pass alongside (no head-on crashes), then turn round;
  // up to three stars, close in no faster than about 8 m/s, so contact is a shove rather than a wreck
  if(c.chase&&player.car&&dp<35){const pc=player.car,pv=pc.spd,fx=Math.sin(c.h),fz=Math.cos(c.h),rx=(pp.x-c.x)/(dp||1),rz=(pp.z-c.z)/(dp||1);
    if(pv>5&&fx*pc.vx+fz*pc.vz<-0.5*pv&&fx*rx+fz*rz>0){tx-=fz*5;tz+=fx*5;}
    else if(heatLevel()<=3){const close=(c.vx-pc.vx)*rx+(c.vz-pc.vz)*rz;
      if(close>8&&dp<(close*close-64)/18+8){if(pc.vx*rx+pc.vz*rz<-0.3*pv)cap=99;else cap=Math.min(cap,Math.max(0,c.spd-(close-8)*1.5));}}}
  if(c.swat)cap=Math.min(cap,dp<45?13:21); // the heavy van takes corners slowly
  steerTo(c,tx,tz,dt,cap);if(cap<1&&c.spd<1.5){c.gas=0;c.brake=1;c.stuckT=0;}
  if(c.chase&&!player.car&&dp<30)c.gas=Math.min(c.gas,0.45);
}
function spawnPolice(near){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<24;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),x=k*P,z=m*P,d=Math.hypot(x-pp.x,z-pp.z);
    if(d<(near?50:75)||d>(near?130:175))continue;if(d<110&&inView(x,z)&&t<16)continue;if(carNear(x,z,8))continue;
    const c=new Car('police',x,z,Math.atan2(pp.x-x,pp.z-z),'police');c.chase=true;c.nav=[k,m];cars.push(c);return c;}
  return null;
}
// ---- helicopter: joins at heat 3+, sees the player from above ----
const HELI={on:false,x:0,y:70,z:0,vx:0,vz:0,h:0,rot:0,sees:false,leave:false};
function heliStep(dt){
  const lvl=heatLevel(),pp=refPoint();
  if(lvl>=3&&G.state==='play'&&!HELI.on){HELI.on=true;HELI.leave=false;const a=rnd()*TAU;HELI.x=pp.x+Math.sin(a)*170;HELI.z=pp.z+Math.cos(a)*170;HELI.y=75;HELI.vx=HELI.vz=0;}
  if(HELI.on&&lvl<3)HELI.leave=true;
  if(!HELI.on)return;
  let tx,tz;
  if(HELI.leave){tx=HELI.x+(HELI.x-pp.x)*2;tz=HELI.z+(HELI.z-pp.z)*2;if(Math.hypot(HELI.x-pp.x,HELI.z-pp.z)>320){HELI.on=false;return;}}
  else{const ls=G.seenT<0.5||!G.lastSeen?pp:G.lastSeen,a=G.simT*0.3;tx=ls.x+Math.sin(a)*16;tz=ls.z+Math.cos(a)*16;}
  const dx=tx-HELI.x,dz=tz-HELI.z,d=Math.hypot(dx,dz)||1,vmax=24,want=Math.min(vmax,d*0.8);
  HELI.vx=damp(HELI.vx,dx/d*want,1.2,dt);HELI.vz=damp(HELI.vz,dz/d*want,1.2,dt);
  HELI.x+=HELI.vx*dt;HELI.z+=HELI.vz*dt;HELI.y=damp(HELI.y,HELI.leave?90:42,0.5,dt);
  const sp=Math.hypot(HELI.vx,HELI.vz);if(sp>1)HELI.h=dampAng(HELI.h,Math.atan2(HELI.vx,HELI.vz),2,dt);
  HELI.rot+=dt*28;
  HELI.sees=!HELI.leave&&Math.hypot(pp.x-HELI.x,pp.z-HELI.z)<52;
}
function heliDraw(){
  if(!HELI.on)return;const X=HELI.x,Y=HELI.y,Z=HELI.z,h=HELI.h,pt=clamp(Math.hypot(HELI.vx,HELI.vz)*0.012,0,0.25);
  const B=(lx,ly,lz,sx,sy,sz,c,m,yw=h,p=pt)=>{const r=rotP(lx,ly,lz,h,pt,0);BO.push(X+r[0],Y+r[1],Z+r[2],yw,sx,sy,sz,p,c[0],c[1],c[2],m);};
  const col=C3(0x1d3f7a),wh=C3(0xe8e8ec);
  {const r=rotP(0,0.025,-2.14,h,pt,0);CHOPG.push(X+r[0],Y+r[1],Z+r[2],h,2.4,2.3,9.52,pt,col[0],col[1],col[2],M.CAR,0,0,0,0);}   // the body mesh of 66_q11_heli.js
  B(0,1.0,-6.6,0.15,1.6,1.1,wh,M.PLAIN);for(const s of [-1,1]){B(s*1.205,-0.42,-0.3,0.02,0.16,3.4,wh,M.PLAIN);B(s*1.1,-1.5,0,0.12,0.12,4.2,DARK,M.PLAIN);}
  B(0,1.3,0,0.4,0.5,0.4,DARK,M.PLAIN);
  for(const a of [0,HPI])B(0,1.6,0,0.35,0.06,13,DARK,M.PLAIN,h+HELI.rot+a,pt);
  B(0.35,1.0,-6.6,0.06,1.6,0.25,DARK,M.PLAIN,h,HELI.rot*1.7);
  const f=(G.simT*3)%1<0.15;if(f){const r=rotP(0,-0.9,2.3,h,pt,0);BG.push(X+r[0],Y+r[1],Z+r[2],0,2.5,2.5,2.5,0,1,0.2,0.15,M.GLOW);}
  if(ENV.nt>0.3&&!HELI.leave){const pp=refPoint(),k=ENV.nt;const tx=HELI.sees?pp.x:X+Math.sin(G.simT)*15,tz=HELI.sees?pp.z:Z+Math.cos(G.simT*0.8)*15;
    const dx=tx-X,dz=tz-Z,dh=Math.hypot(dx,dz),L=Math.hypot(dh,Y),yw=Math.atan2(dx,dz),p=Math.atan2(Y,dh);
    BG.push(X+dx/2,Y/2,Z+dz/2,yw,6,6,L,p,0.55*k,0.55*k,0.5*k,M.CONE);BG.push(tx,0.2,tz,0,9,0.02,9,0,0.6*k,0.6*k,0.55*k,M.GLOW);}
}
// ---- roadblocks across the road ahead at heat 3+ ----
let RB_T=15;
function roadblockStep(dt){
  if(heatLevel()<3||!player.car){RB_T=Math.max(RB_T,8);return;}RB_T-=dt;if(RB_T>0)return;RB_T=28;
  const c=player.car;if(c.spd<8)return;
  const ax=Math.abs(c.vx)>Math.abs(c.vz),dx=ax?Math.sign(c.vx):0,dz=ax?0:Math.sign(c.vz),[k,m]=nodeOf(c.x,c.z);
  const k2=k+dx*2,m2=m+dz*2;if(!inGrid(k2,m2)||!inGrid(k2+dx,m2+dz))return;
  const mx=(k2+dx*0.5)*P,mz=(m2+dz*0.5)*P;if(Math.hypot(mx-c.x,mz-c.z)<60||inView(mx,mz)&&Math.hypot(mx-c.x,mz-c.z)<90)return;
  for(const s of [-1,1]){const rx=-dz,rz=dx,x=mx+rx*s*3.2,z=mz+rz*s*3.2;if(carNear(x,z,4))continue;
    const pc=new Car('police',x,z,Math.atan2(dx,dz)+HPI+s*0.5,'police');pc.block=true;pc.siren=true;pc.chase=false;pc.vx=pc.vz=0;cars.push(pc);if(heatLevel()>=4)roadblockCops(pc,dx,dz);}
  toast('前方有警方路障！','r');
}
// ---- scripted drivers for missions: follow a list of waypoints ----
function laneRoute(nodes){ // node list -> points in the right-hand lane
  const pts=[];for(let i=0;i<nodes.length;i++){const [k,m]=nodes[i],nx=nodes[Math.min(i+1,nodes.length-1)],pv=nodes[Math.max(i-1,0)];
    let dx=nx[0]-k,dz=nx[1]-m;if(!dx&&!dz){dx=k-pv[0];dz=m-pv[1];}
    pts.push([k*P-dz*LANE,m*P+dx*LANE]);}
  return pts;
}
function nodePath(a,b){ // Manhattan path between two nodes, long axis first
  const out=[[a[0],a[1]]];let [k,m]=a;const sx=Math.sign(b[0]-k),sz=Math.sign(b[1]-m),xf=Math.abs(b[0]-k)>=Math.abs(b[1]-m);
  if(xf){while(k!==b[0]){k+=sx;out.push([k,m]);}while(m!==b[1]){m+=sz;out.push([k,m]);}}
  else{while(m!==b[1]){m+=sz;out.push([k,m]);}while(k!==b[0]){k+=sx;out.push([k,m]);}}
  return out;
}
function aiDrive(c,dt){
  if(c.dead){c.gas=0;c.brake=1;return;}
  if(!c.route||!c.route.length){c.gas=0;c.brake=1;return;}
  if(c.stopAt&&c.wi>=c.route.length){c.gas=0;c.brake=1;c.hb=false;c.steerIn=0;return;}
  const p=c.route[Math.min(c.wi,c.route.length-1)];
  if(Math.hypot(p[0]-c.x,p[1]-c.z)<(c.wr||9)){c.wi++;if(c.wi>=c.route.length){if(c.loop)c.wi=0;else{c.done=true;if(c.stopAt)return;c.wi=c.route.length-1;}}}
  const q=c.route[Math.min(c.wi,c.route.length-1)];
  let maxV=c.maxV||16;
  // brake ahead of the next corner, so the car arrives slow enough to make the turn
  const last=c.wi>=c.route.length-1;
  if(!last||c.loop){const prev=c.wi>0?c.route[c.wi-1]:[c.x,c.z],nx=c.route[(c.wi+1)%c.route.length],turn=Math.abs(angDiff(Math.atan2(q[0]-prev[0],q[1]-prev[1]),Math.atan2(nx[0]-q[0],nx[1]-q[1])));
    if(turn>0.45){const vt=turn>1.2?9.5:15,dq=Math.hypot(q[0]-c.x,q[1]-c.z);maxV=Math.min(maxV,Math.sqrt(vt*vt+2*8.5*Math.max(0,dq-(c.wr||9))));}}
  else if(c.stopAt){const dq=Math.hypot(q[0]-c.x,q[1]-c.z);maxV=Math.min(maxV,Math.sqrt(2*6*dq)+1);}
  // stuck for long out of sight: put it back on its route, as a driver who found a way round would be
  if(c.spd<1.5)c.lostT=(c.lostT||0)+dt;else c.lostT=0;
  if(c.lostT>5&&!inView(c.x,c.z)&&distTo(c.x,c.z)>35){const nx=c.route[Math.min(c.wi+1,c.route.length-1)];c.x=q[0];c.z=q[1];c.h=Math.atan2(nx[0]-q[0],nx[1]-q[1])||c.h;c.vx=c.vz=0;c.yr=0;c.lostT=0;c.revT=0;}
  if(c.rubber){const pp=player.car||player,dd=Math.hypot(pp.x-c.x,pp.z-c.z),ahead=(c.prog||0)>(G.raceProg||0);maxV*=ahead?clamp(1.05-dd/400,0.8,1.05):clamp(1+dd/250,1,1.25);}
  if(c.flee){const pp=player.car||player,dd=Math.hypot(pp.x-c.x,pp.z-c.z);if(dd<35)maxV*=1.35;}
  steerTo(c,q[0],q[1],dt,maxV);
  if(c.nitroAI&&c.spd>10&&Math.abs(c.steerIn)<0.2){c.nitroOn=true;}
}
