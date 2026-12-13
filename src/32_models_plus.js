// ================= more vehicles: pickup (open bed with a load), muscle car, electric scooter; where they show up =================
const WOOD=C3(0xa8793f),WOODD=C3(0x7a5528),MELON=C3(0x2e7d32),MELOND=C3(0x1b4d1f),TARP=C3(0x2f6fb5),STRAP=C3(0xd8b13a),CARTON=C3(0xc9a874),BEDF=C3(0x2b2d30);
const STRIPEW=C3(0xf3f3ef),STRIPEK=C3(0x141416),CHROME=C3(0xc9ccd0);
const BOXCOL=[0xf5c518,0x1e88e5,0xf5c518,0xe53935].map(C3),QUILT=[0x2a3a6b,0x7a1f2b,0x3d4a2a].map(C3),HELM=[0xf2c230,0xe8e8e8,0xd9483b,0x2f7fbf,0xf28c28].map(C3),BASKET=C3(0x3b3e42),SEATC=C3(0x141414);
// per-car details chosen once: the pickup's load, the muscle car's stripes, the scooter's box / basket / quilt and its rider in a helmet
function modelExtras(c){const m=c.m;
  if(m.bed)c.cargo=ri(0,4);
  if(m.muscle){const dk=c.col[0]+c.col[1]+c.col[2]<0.9;c.stripe=rnd()<0.75?(dk||rnd()<0.6?STRIPEW:STRIPEK):null;c.mesh=c.stripe===STRIPEW?'muscle_w':c.stripe?'muscle_k':null;}
  if(m.scoot){c.box=rnd()<0.3?pick(BOXCOL):null;c.quilt=!c.box&&rnd()<0.18?pick(QUILT):null;c.basket=!c.box&&rnd()<0.45;
    c.cruise=7+rnd()*2.4;c.lat0=2.1;c.rider={};dressUp(c.rider);c.rider.hs=0;c.rider.helm=pick(HELM);}
}
function drawModelExtras(c,dm,near,tY,zBack,zFront,top){
  const m=c.m,w=m.w,yb=0.3,col=c.col;
  if(m.bed){
    // open bed behind the cab: side walls (pushed in where dented), tailgate, dark floor, and the load
    const z1=m.cab[0]-0.04,z0=zBack,L=z1-z0,zc=(z0+z1)/2,wt=tY+0.08,fl=yb+0.34;
    const dl=dm&&dm.L>0.07&&dm.zL<z1?Math.min(0.22,dm.L*0.4):0,dr=dm&&dm.R>0.07&&dm.zR<z1?Math.min(0.22,dm.R*0.4):0;
    cB(w/2-0.06-dl,(yb+wt)/2,zc,0.12,wt-yb,L,dl?DENTC:col,M.PLAIN);cB(-(w/2-0.06-dr),(yb+wt)/2,zc,0.12,wt-yb,L,dr?DENTC:col,M.PLAIN);
    cB(0,(yb+wt)/2,z0+0.06,w-0.02,wt-yb,0.12,dm&&dm.r>0.12?DENTC:col,M.PLAIN);cB(0,fl,zc,w-0.22,0.06,L-0.1,BEDF,M.PLAIN);
    cB(0,yb+0.15,zc,w-0.2,0.3,L-0.1,DARK,M.PLAIN);
    const y0=fl+0.03,iw=w-0.3;
    if(c.dead){}
    else if(c.cargo===1){cB(-iw*0.24,y0+0.24,zc+L*0.22,iw*0.46,0.48,L*0.4,WOOD,M.PLAIN);cB(iw*0.25,y0+0.2,zc+L*0.2,iw*0.44,0.4,L*0.36,WOODD,M.PLAIN);cB(0,y0+0.22,zc-L*0.24,iw*0.6,0.44,L*0.38,WOOD,M.PLAIN);
      if(near)cB(-iw*0.24,y0+0.49,zc+L*0.22,iw*0.47,0.03,0.06,WOODD,M.PLAIN);}
    else if(c.cargo===2){for(let i=0;i<6;i++){const a=i%3,b=i/3|0;cB((a-1)*iw*0.32,y0+0.17,zc+(b-0.5)*L*0.42,0.36,0.34,0.44,(a+b)%2?MELOND:MELON,M.PLAIN);}
      cB(-iw*0.15,y0+0.5,zc,0.36,0.32,0.44,MELON,M.PLAIN);cB(iw*0.17,y0+0.48,zc+0.1,0.36,0.3,0.44,MELOND,M.PLAIN);}
    else if(c.cargo===3){cB(0,y0+0.33,zc,iw,0.66,L-0.2,TARP,M.PLAIN);cB(0,y0+0.72,zc+L*0.05,iw*0.8,0.18,L*0.6,TARP,M.PLAIN);
      for(let s=-1;s<=1;s+=2)cB(0,y0+0.42,zc+s*L*0.25,iw+0.04,0.7,0.06,STRAP,M.PLAIN);}
    else if(c.cargo===4){cB(-iw*0.2,y0+0.45,zc-L*0.18,iw*0.5,0.9,L*0.45,CARTON,M.PLAIN);cB(iw*0.25,y0+0.3,zc+L*0.22,iw*0.42,0.6,L*0.4,CARTON,M.PLAIN);}
  }
  if(m.muscle){
    const cab=m.cab,zf=cab[1],zr=cab[0],ws=cab[2],rs=cab[3],caved=dm&&dm.f>0.08;
    if(!caved)cB(0,tY+0.07,zf+0.8,0.56,0.14,0.78,mulC(col,0.75),M.PLAIN);   // bonnet scoop
    if(!caved)cB(0,tY+0.08,zf+1.19,0.5,0.1,0.02,DARK,M.PLAIN);
    if(c.stripe&&!c.dead){const sc=c.stripe;for(let s=-1;s<=1;s+=2){const x=s*0.17;
      if(!caved)cB(x,tY+0.004,(zf+zFront)/2,0.17,0.01,zFront-zf-0.02,sc,M.PLAIN);
      cB(x,top-0.001,(zr+rs+zf-ws)/2,0.17,0.01,zf-ws-(zr+rs)+0.05,sc,M.PLAIN);
      cB(x,tY+0.004,(zBack+zr)/2,0.17,0.01,zr-zBack-0.02,sc,M.PLAIN);}}
    cB(0,tY+0.07,zBack+0.12,w*0.9,0.06,0.22,col,M.PLAIN,-0.22);   // ducktail
    if(!(dm&&dm.bb===2))for(let s=-1;s<=1;s+=2)cB(s*0.5,yb+0.05,zBack-0.03,0.09,0.08,0.2,CHROME,M.PLAIN);   // twin pipes
  }
}
// electric scooter: low deck, leg shield, seat over a rear body, small wheels; many carry a delivery box or a basket
function drawScooter(c,h0,t0,hl,tl){
  const col=c.col;
  cB(0,0.37,-0.04,0.34,0.07,0.84,DARK,M.PLAIN);
  cB(0,0.66,0.43,0.48,0.62,0.1,col,M.PLAIN,-0.18);cB(0,0.62,0.53,0.3,0.44,0.16,col,M.PLAIN,-0.25);
  cB(0,0.98,0.52,0.07,0.44,0.07,DARK,M.PLAIN,-0.3);cB(0,1.17,0.45,0.64,0.05,0.06,DARK,M.PLAIN);cB(0,1.11,0.5,0.3,0.12,0.14,col,M.PLAIN);
  cB(0,1.09,0.58,0.16,0.08,0.04,h0?HEADX:hl,h0?M.PLAIN:M.EMIS);
  for(let s=-1;s<=1;s+=2)cB(s*0.27,1.3,0.43,0.05,0.2,0.03,DARK,M.PLAIN);
  cB(0,0.56,-0.37,0.4,0.38,0.72,col,M.PLAIN);cB(0,0.77,-0.28,0.34,0.08,0.62,SEATC,M.PLAIN);
  cB(0,0.58,-0.74,0.16,0.08,0.05,t0?TAILX:tl,t0?M.PLAIN:M.EMIS);cB(0,0.4,-0.68,0.3,0.05,0.34,DARK,M.PLAIN);
  if(c.box)cB(0,1.05,-0.64,0.46,0.44,0.44,c.box,M.PLAIN);
  if(c.basket)cB(0,0.99,0.66,0.34,0.22,0.26,BASKET,M.PLAIN);
  if(c.quilt)cB(0,0.74,0.36,0.64,0.66,0.14,c.quilt,M.PLAIN,-0.15);
}
// scooter riders wear a helmet
HOOKS.draw.push(()=>{
  for(const c of cars){if(!c.m.scoot||!c.driver||c.dead||c===player.car||!c.rider)continue;const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz>4900||!sphereIn(FR,c.x,1.4,c.z,1.2))continue;
    const k=c.rider.sc||1,rl=c.br,hy=1.77*k,x2=-hy*Math.sin(rl),y2=hy*Math.cos(rl),hc=c.rider.helm,cs=Math.cos(c.h),sn=Math.sin(c.h),Y=c.y+(c.m.seat||0.35)-0.25,b=c.m.rb||0;
    BO.push(c.x-sn*b+x2*cs,Y+y2,c.z-cs*b-x2*sn,c.h,0.35*k,0.22*k,0.37*k,0,hc[0],hc[1],hc[2],M.PLAIN,rl);}
});
// ---- where they appear: e-scooters everywhere, most of all among the houses and the old shops of the south ----
function homeStreet(x,z){for(let i=0;i<4;i++){const bi=Math.floor((x+(i&1?6:-6))/P),bj=Math.floor((z+(i&2?6:-6))/P);
  if(bi>=0&&bi<N&&bj>=0&&bj<N){const d=BLK[bi][bj].d;if(d==='res'||d==='safe'||d==='south')return true;}}return false;}
function trafficModelAt(x,z){return rnd()<(homeStreet(x,z)?0.34:0.14)?'scooter':pick(TRAFFIC_MIX);}
function parkModelAt(x,z){return rnd()<(homeStreet(x,z)?0.3:0.1)?'scooter':pick(PARK_MIX);}
// rows of parked scooters at the kerb outside shops and homes, nosed in at an angle, clear of lamps, benches and the walking line;
// they have their own short-range spawner (they are small: no need to place them 150 m away like parked cars)
const KERB=[];
{const RS=mulberry32(4471),ANG=[0.6,-0.6,HPI-0.6,HPI+0.6];
  for(const row of BLK)for(const b of row){if(!(b.d==='mid'||b.d==='south'||b.d==='res'||b.d==='down'))continue;
    for(let side=0;side<4;side++){if(RS()>(b.d==='down'?0.15:0.25))continue;
      const n=2+Math.floor(RS()*2),off=(RS()-0.5)*20,h=ANG[side],fx=Math.sin(h),fz=Math.cos(h);
      for(let k=0;k<n;k++){const p=sidePt(b.i,b.j,side,off+(k-(n-1)/2)*1.45,0.62);
        if(pointBlocked(p.x,p.z,0.4)||pointBlocked(p.x+fx*0.75,p.z+fz*0.75,0.3)||pointBlocked(p.x-fx*0.75,p.z-fz*0.75,0.3)||keepAway(p.x,p.z,0.8))continue;
        KERB.push({x:p.x,z:p.z,h:h+(RS()-0.5)*0.15,model:'scooter',kerb:1,car:null,tried:false,used:false});}}}
}
let kerbT=0;
HOOKS.step.push(dt=>{kerbT-=dt;if(kerbT>0||window.__spawnOff)return;kerbT=0.5;const pp=refPoint();
  for(const s of KERB){const d=Math.hypot(s.x-pp.x,s.z-pp.z);
    if(d<85){if(!s.tried){s.tried=true;if(!s.used&&!s.car&&rnd()<0.8){const c=new Car('scooter',s.x,s.z,s.h,'parked');c.spot=s;s.car=c;cars.push(c);}}}
    else if(d>125){s.tried=false;s.used=false;const c=s.car;if(c&&c.spot===s&&c.mode==='parked'&&!c.mission){const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);s.car=null;}}}});
HOOKS.ib.KERB=KERB;
// riders sit on motorbikes and scooters (one object reused, no copy per frame)
const RIDER={},SEAT={roll:0};
function drawRider(c,who){const m=c.m,b=m.rb||0;Object.assign(RIDER,who);RIDER.x=c.x-Math.sin(c.h)*b;RIDER.z=c.z-Math.cos(c.h)*b;RIDER.y=c.y+(m.seat??0.35);RIDER.h=c.h;
  RIDER.amp=0;RIDER.run=0;RIDER.bp=0;RIDER.ph=0;RIDER.punchT=0;RIDER.gunOut=false;SEAT.roll=c.br;drawPed(RIDER,SEAT);}
// ---- the muscle car: smoke off the line, and the exhaust pops when you lift off at high revs ----
HOOKS.step.push(dt=>{
  const c=player.car;if(!c||c.dead||!c.m.tail||c.air){if(c)c._g=c.gas;return;}
  const fx=Math.sin(c.h),fz=Math.cos(c.h),sp=c.spd;
  if(c.gas>0.85&&sp<10&&(c.vfs||0)>-0.3){for(let s=-1;s<=1;s+=2){const lx=s*(c.m.w/2-0.15),lz=-c.m.l/2+0.8,x=c.x+lx*fz+lz*fx,z=c.z-lx*fx+lz*fz;
      if(rnd()<dt*22)fxp('tire',x,c.y,z);const k=s<0?'skA':'skB',p=c['mk'+k];if(p){const d=Math.hypot(x-p[0],z-p[1]);if(d>0.5){addSkid((x+p[0])/2,(z+p[1])/2,c.y+0.025,Math.atan2(x-p[0],z-p[1]),d,0.55);p[0]=x;p[1]=z;}}else c['mk'+k]=[x,z];}}
  else{c.mkskA=null;c.mkskB=null;}
  if((c._g||0)>0.7&&c.gas<0.1&&(c.vfs||0)>13){c.popN=2+ri(0,2);c.popT=0.03;}
  if(c.popN>0){c.popT-=dt;if(c.popT<=0){c.popN--;c.popT=0.06+rnd()*0.14;sfx('pop',0.7+rnd()*0.3);
    for(let s=-1;s<=1;s+=2){const lx=s*0.46,lz=-c.m.l/2-0.2,x=c.x+lx*fz+lz*fx,z=c.z-lx*fx+lz*fz;emit({x,y:c.y+0.38,z,vx:-fx*3+c.vx,vy:0.2,vz:-fz*3+c.vz,life:0.12,s0:0.45,s1:0.1,c:[1,0.55,0.15],m:M.GLOW,g:0});}}}
  c._g=c.gas;
});
HOOKS.ib.trafficModelAt=trafficModelAt;HOOKS.ib.parkModelAt=parkModelAt;
