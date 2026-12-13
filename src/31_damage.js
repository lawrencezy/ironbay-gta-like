// ================= car damage: dents, broken lamps, cracked glass, hanging bumpers — they stay until the car is repaired =================
// c.dm is made at the first hit that costs hp, and dropped as soon as the hp is full again (garage repair):
//  f r L R  crumple at the front, rear, left (local +x) and right side, 0..1 (more saturates) · zL zR  where along the side the dent sits
//  h0 h1 t0 t1  head / tail lamp, left / right, broken · bf bb  front / rear bumper 0 on, 1 hanging, 2 gone · sf sb  the end that came loose
//  g0 g1 g2 g3  windscreen, rear, left, right glass: 0 whole, 1 cracked, 2 gone · cu cv / ru rv  where the front / rear crack starts
//  nh hx  bullet holes: count, [side, along, up] x 6
const DMK=1/38;   // hp of damage that crumples one end completely
const CRK=[0.86,0.9,0.93],FROST=[0.92,0.95,1],SCRAPE=C3(0xb9bdc1),HOLEC=C3(0x0b0b0c),SHARD=[0.75,0.88,0.95],SHARDR=[0.9,0.15,0.1];
function newDm(){return {f:0,r:0,L:0,R:0,zL:0,zR:0,h0:0,h1:0,t0:0,t1:0,bf:0,bb:0,sf:1,sb:1,g0:0,g1:0,g2:0,g3:0,cu:0,cv:0.4,ru:0,rv:0.4,nh:0,hx:null};}
// an impact that cost `dmg` hp at world point (x,z): share it between the ends and sides by where it landed
function carDent(c,dmg,x,z){
  if(c.dead||!(dmg>0))return;c._imp=true;
  const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),dx=x-c.x,dz=z-c.z,lz=dx*fx+dz*fz,lx=dx*fz-dz*fx;
  const u=lz/(m.l*0.5),v=lx/(m.w*0.5);
  let wf=Math.max(0,u)**4,wr=Math.max(0,-u)**4,wl=Math.max(0,v)**4,wq=Math.max(0,-v)**4,s=wf+wr+wl+wq;
  if(s<1e-4){wf=1;s=1;}
  const d=c.dm||(c.dm=newDm()),inc=dmg*DMK,iF=inc*wf/s,iB=inc*wr/s,iL=inc*wl/s,iR=inc*wq/s;
  const moto=m.k==='moto',car=m.k==='car',glass=!moto&&m.k!=='armored',bump=car||m.k==='van'||m.k==='armored'||m.k==='truck',lx0=m.w/2-0.32;
  if(iF>0){d.f=Math.min(1.4,d.f+iF);
    // a lamp breaks when the hit lands close to it, or once the whole end has caved in
    if(moto){if(iF>0.08||d.f>0.3)lampOff(c,d,'h0',1);}
    else{if(d.f>0.45||iF>0.09&&Math.abs(lx-lx0)<1)lampOff(c,d,'h0',1);if(d.f>0.45||iF>0.09&&Math.abs(lx+lx0)<1)lampOff(c,d,'h1',1);}
    if(bump){if(d.bf===0&&d.f>0.2){d.bf=1;d.sf=Math.abs(lx)>0.2?Math.sign(lx):(rnd()<0.5?-1:1);}if(d.bf===1&&(d.f>0.72||iF>0.42))bumperOff(c,d,1);}
    if(glass)glassUp(c,d,'g0',d.f>0.88?2:d.f>0.3?1:0);}
  if(iB>0){d.r=Math.min(1.4,d.r+iB);
    if(moto){if(iB>0.08||d.r>0.3)lampOff(c,d,'t0',-1);}
    else{if(d.r>0.45||iB>0.09&&Math.abs(lx-lx0)<1)lampOff(c,d,'t0',-1);if(d.r>0.45||iB>0.09&&Math.abs(lx+lx0)<1)lampOff(c,d,'t1',-1);}
    if(car){if(d.bb===0&&d.r>0.2){d.bb=1;d.sb=Math.abs(lx)>0.2?Math.sign(lx):(rnd()<0.5?-1:1);}if(d.bb===1&&(d.r>0.72||iB>0.42))bumperOff(c,d,-1);}
    if(glass)glassUp(c,d,'g1',d.r>0.88?2:d.r>0.3?1:0);}
  if(!moto){
    if(iL>0){const zc=clamp(lz,-m.l/2+0.8,m.l/2-0.8);d.zL=d.L>0?(d.zL*d.L+zc*iL)/(d.L+iL):zc;d.L=Math.min(1.4,d.L+iL);
      if(glass)glassUp(c,d,'g2',d.L>0.5?2:d.L>0.2?1:0);if(iL>0.09){if(lz>m.l/2-0.9)lampOff(c,d,'h0',1);else if(lz<-m.l/2+0.9)lampOff(c,d,'t0',-1);}}
    if(iR>0){const zc=clamp(lz,-m.l/2+0.8,m.l/2-0.8);d.zR=d.R>0?(d.zR*d.R+zc*iR)/(d.R+iR):zc;d.R=Math.min(1.4,d.R+iR);
      if(glass)glassUp(c,d,'g3',d.R>0.5?2:d.R>0.2?1:0);if(iR>0.09){if(lz>m.l/2-0.9)lampOff(c,d,'h1',1);else if(lz<-m.l/2+0.9)lampOff(c,d,'t1',-1);}}
    if(glass&&dmg>24&&rnd()<0.6)glassUp(c,d,'g0',1);   // a big knock cracks the windscreen wherever it lands
  }
}
// hp lost without a collision (bullets, a blast, a hard landing): holes in the body, now and then a window
function shotDamage(c){
  const d=c.dm||(c.dm=newDm()),m=c.m;if(m.k==='moto')return;
  if(!d.hx)d.hx=new Float32Array(18);
  if(d.nh<6){const i=d.nh++*3;d.hx[i]=rnd()<0.5?-1:1;d.hx[i+1]=rnd()*1.7-0.85;d.hx[i+2]=0.25+rnd()*0.5;}
  if(m.k!=='armored'&&rnd()<0.45){const k=pick(GLASSK);glassUp(c,d,k,d[k]===1&&rnd()<0.5?2:1);}
}
const GLASSK=['g2','g3','g2','g3','g1','g0'];
function glassUp(c,d,k,lv){
  if(lv<=d[k])return;
  if(d[k]===0){if(k==='g0'){d.cu=(rnd()-0.5)*0.5;d.cv=0.3+rnd()*0.35;}else if(k==='g1'){d.ru=(rnd()-0.5)*0.5;d.rv=0.3+rnd()*0.35;}}
  d[k]=lv;
  if(distTo(c.x,c.z)>60)return;
  const m=c.m,lz=k==='g0'?m.l*0.15:k==='g1'?-m.l*0.25:0,lx=k==='g2'?m.w*0.5:k==='g3'?-m.w*0.5:0;
  shards(c,lx,(m.bh||1.1)+0.55,lz,lv>1?12:5,SHARD);sfx('glass',lv>1?1:0.55);
}
function lampOff(c,d,k,end){
  if(d[k])return;d[k]=1;if(distTo(c.x,c.z)>60)return;
  const m=c.m,s=k==='h0'||k==='t0'?1:-1,lx=m.k==='moto'?0:s*(m.w/2-0.3);
  shards(c,lx,0.75,end*m.l*0.5,4,end>0?SHARD:SHARDR);sfx('tink',0.8);
}
function shards(c,lx,ly,lz,n,col){
  const fx=Math.sin(c.h),fz=Math.cos(c.h),x=c.x+lx*fz+lz*fx,z=c.z-lx*fx+lz*fz,y=c.y+ly;
  for(let i=0;i<n;i++)emit({x,y,z,vx:c.vx*0.5+(rnd()-0.5)*4,vy:1+rnd()*3,vz:c.vz*0.5+(rnd()-0.5)*4,life:0.7+rnd()*0.6,s0:0.08,s1:0.06,c:col,m:M.PLAIN,g:14});
}
// ---- loose parts: a bumper that came off lies on the road for a while, and gets kicked about ----
const DEBRIS=[];
function bumperOff(c,d,end){
  if(end>0)d.bf=2;else d.bb=2;
  const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),zz=end*(m.l/2-0.05);
  if(DEBRIS.length>=14)DEBRIS.shift();
  DEBRIS.push({x:c.x+fx*zz,y:c.y+0.45,z:c.z+fz*zz,h:c.h+(rnd()-0.5)*0.8,vx:c.vx*0.55+(rnd()-0.5)*3,vy:2+rnd()*2,vz:c.vz*0.55+(rnd()-0.5)*3,
    pt:0,rl:0,vp:(rnd()-0.5)*5,vr:(rnd()-0.5)*9,sx:m.w*0.98,sy:0.26,sz:0.12,t:0,rest:false});
  if(distTo(c.x,c.z)<60)sfx('clang',0.7);
}
function debrisStep(dt){
  for(let i=DEBRIS.length-1;i>=0;i--){const q=DEBRIS[i];q.t+=dt;
    if(q.t>50||Math.hypot(q.x-cam.x,q.z-cam.z)>260){DEBRIS.splice(i,1);continue;}
    if(!q.rest){q.vy-=18*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.pt+=q.vp*dt;q.rl+=q.vr*dt;
      const g=ground(q.x,q.z)+0.07;
      if(q.y<=g){q.y=g;if(q.vy<-2.5){q.vy*=-0.3;q.vx*=0.6;q.vz*=0.6;q.vp*=0.5;q.vr*=0.5;}else{q.vy=0;q.rest=true;}}}
    else{const k=Math.exp(-4*dt);q.vx*=k;q.vz*=k;q.x+=q.vx*dt;q.z+=q.vz*dt;q.pt=dampAng(q.pt,HPI,8,dt);q.rl=dampAng(q.rl,0,8,dt);q.y=ground(q.x,q.z)+0.07;
      // a car running over it sends it skidding
      for(const c of cars){const sp=c.spd;if(sp<3)continue;const dx=q.x-c.x,dz=q.z-c.z;if(dx*dx+dz*dz>(c.m.l*0.5+0.8)**2)continue;
        q.vx=c.vx*0.8+(rnd()-0.5)*2;q.vz=c.vz*0.8+(rnd()-0.5)*2;q.h+=(rnd()-0.5)*1.5;if(sp>8){q.rest=false;q.vy=1.5+sp*0.08;q.vr=(rnd()-0.5)*8;}if(distTo(q.x,q.z)<40)sfx('clang',0.35);break;}}
  }
}
function debrisDraw(){
  for(const q of DEBRIS){const dx=q.x-cam.x,dz=q.z-cam.z;if(dx*dx+dz*dz>22500||!sphereIn(FR,q.x,q.y,q.z,1.2))continue;
    BO.push(q.x,q.y,q.z,q.h,q.sx,q.sy,q.sz,q.pt,DARK[0],DARK[1],DARK[2],M.PLAIN,q.rl);}
}

// ---- drawing helpers, called from drawCar with the car's frame set (cB / cBx) ----
const SEGZ=new Float32Array(12);
const dentAt=(z,zc,d)=>{const e=Math.abs(z-zc);return e<0.28?d:e<0.78?d*0.5:0;};
// a full-width block of the body from za to zb; side dents push its sides in (deepest in the middle), with a bare-metal scrape
function bodySlab(dm,yc,sy,za,zb,wd,cc,dc,trim){
  const dL=dm&&dm.L>0.07?Math.min(0.3,dm.L*0.45):0,dR=dm&&dm.R>0.07?Math.min(0.3,dm.R*0.45):0;
  if(!dL&&!dR){cB(0,yc,(za+zb)/2,wd,sy,zb-za,cc,M.PLAIN);return;}
  let n=0;SEGZ[n++]=za;SEGZ[n++]=zb;
  if(dL){const z=dm.zL;SEGZ[n++]=z-0.78;SEGZ[n++]=z-0.28;SEGZ[n++]=z+0.28;SEGZ[n++]=z+0.78;}
  if(dR){const z=dm.zR;SEGZ[n++]=z-0.78;SEGZ[n++]=z-0.28;SEGZ[n++]=z+0.28;SEGZ[n++]=z+0.78;}
  for(let i=0;i<n;i++)SEGZ[i]=clamp(SEGZ[i],za,zb);
  for(let i=1;i<n;i++){const v=SEGZ[i];let j=i-1;while(j>=0&&SEGZ[j]>v){SEGZ[j+1]=SEGZ[j];j--;}SEGZ[j+1]=v;}
  for(let i=0;i<n-1;i++){const a=SEGZ[i],b=SEGZ[i+1];if(b-a<0.01)continue;const mz=(a+b)/2,iL=dL?dentAt(mz,dm.zL,dL):0,iR=dR?dentAt(mz,dm.zR,dR):0;
    cB((iR-iL)/2,yc,mz,wd-iL-iR,sy,b-a,(iL||iR)&&!trim?dc:cc,M.PLAIN);}
  if(trim)return;
  if(dL&&dm.zL>za+0.3&&dm.zL<zb-0.3)cB(wd/2-dL+0.006,yc+sy*0.12,dm.zL,0.012,0.045,1.05,SCRAPE,M.PLAIN);
  if(dR&&dm.zR>za+0.3&&dm.zR<zb-0.3)cB(-(wd/2-dR+0.006),yc-sy*0.08,dm.zR,0.012,0.045,1.05,SCRAPE,M.PLAIN);
}
function trimSlab(dm,yc,sy,za,zb,wd,cc){bodySlab(dm,yc,sy,za,zb,wd,cc,cc,true);}
// a caved-in end of a car: the bonnet / boot lid folds up into a ridge and the nose / tail folds back
function crumpleEnd(dm,end,zE,zG,tY,yb,bh,w,col){
  const k=Math.min(1,(end>0?dm.f:dm.r)*1.5),len=Math.abs(zE-zG);if(len<0.3)return;
  const pk=0.06+k*0.26,zm=zG+(zE-zG)*0.55,a1=Math.abs(zm-zG),a2=Math.abs(zE-zm);
  cB(0,tY+pk/2+0.01,(zG+zm)/2,w*0.9,0.05,Math.hypot(a1,pk),col,M.PLAIN,-end*Math.atan2(pk,a1));
  cB(0,tY+pk/2+0.01,(zm+zE)/2,w*0.9,0.05,Math.hypot(a2,pk),DENTC,M.PLAIN,end*Math.atan2(pk,a2));
  crushFace(dm,end,zE,yb+bh*0.48,bh*0.8,w,col);
}
function crushFace(dm,end,zE,yc,sy,w,col){
  const k=Math.min(1,(end>0?dm.f:dm.r)*1.5),s0=end>0?dm.sf:dm.sb;
  for(let s=-1;s<=1;s+=2){const a=(s===s0?0.32:0.14)*k;cBx(s*w*0.25,yc,zE-end*0.05,w*0.5,sy,0.12,DENTC,M.PLAIN,0,end*s*a,0);}
}
// bumper: bolted on, hanging off one end (it swings and drags), or gone
function bumper(dm,end,y,z,w,c){
  const st=dm?(end>0?dm.bf:dm.bb):0;if(st===2)return;
  if(st===0){cB(0,y,z,w*0.98,0.26,0.12,DARK,M.PLAIN);return;}
  const s=end>0?dm.sf:dm.sb,L=w*0.98,hh=CARM[c.mesh||c.model]?0.15:0.26,sw=Math.sin(G.simT*9+c.id)*0.05*Math.min(1,c.spd/8),a=Math.asin(clamp((y-0.06)/L,0,1))*0.95+sw;
  const cx=-s*L/2+s*Math.cos(a)*L/2,cy=y-Math.sin(a)*L/2;
  cBx(cx,cy,z+end*0.06,L,hh,hh>0.2?0.12:0.07,DARK,M.PLAIN,0,-end*s*0.12,-s*a);
}
// glass of a car-shaped body: side windows gone (black) or cracked, cracked windscreen / rear window
function carGlassDamage(c,dm,near,tY,ch,cw,zf,ws,zr,rs,cz,roofL){
  const dead=c.dead,rl=Math.max(0.2,roofL);
  for(let s=-1;s<=1;s+=2){const g=dead?2:(s>0?dm.g2:dm.g3);if(!g)continue;const x=s*(cw/2+0.008);
    if(g===2)cB(x,tY+ch*0.47,cz,0.012,ch*0.78,rl*0.94,GLASSX,M.PLAIN);
    else if(near)sideCrack(x,tY+ch*0.5,cz+s*0.12*rl,Math.min(ch*0.7,rl*0.8)*0.5);}
  if(!near||!dm||dead)return;
  if(dm.g0===1)slopeCrack(1,tY,ch,zf,ws,cw,dm.cu,dm.cv);
  if(dm.g1===1){if(rs>0.05)slopeCrack(-1,tY,ch,zr,rs,cw,dm.ru,dm.rv);else flatCrack(dm.ru*cw,tY+ch*dm.rv,zr-0.05,ch*0.35,-1);}
}
// a flat upright pane facing forward (vans, trucks, buses): gone -> black, cracked -> a star
function flatGlassDamage(dm,near,gone,lv,x,y,z,wd,hh,c){
  if(gone){cB(x,y,z,wd,hh,0.012,GLASSX,M.PLAIN);return;}
  if(lv===1&&near&&dm)flatCrack(x+dm.cu*wd*0.8,y+(dm.cv-0.5)*hh*0.6,z,Math.min(wd,hh)*0.35,1);
}
function frost(lx,ly,lz,sx,sy,sz,pt){const r=rotF(lx,ly,lz);BA.push(dX+r[0],dY+r[1],dZ+r[2],dH,sx,sy,sz,dP+pt,FROST[0],FROST[1],FROST[2],M.SMOKE+0.6,dR);}
function sideCrack(x,y,z,r){for(let i=0;i<3;i++)cBx(x,y,z,0.014,0.02,r*(2-i*0.35),CRK,M.PLAIN,0.35+i*1.05,0,0);frost(x,y,z,0.02,r*1.6,r*1.6,0);}
function flatCrack(x,y,z,r,end){for(let i=0;i<3;i++)cBx(x,y,z,r*(2-i*0.35),0.02,0.014,CRK,M.PLAIN,0,0,0.35+i*1.05);frost(x,y,z+end*0.004,r*1.6,r*1.6,0.02,0);}
// sloped windscreen / rear window: lines across and up the glass with a ring round the impact (a web), and a frosted patch
function slopeCrack(end,tY,ch,zB,run,cw,cu,cv){
  const L=Math.hypot(run,ch),ny=run/L,nz=end*ch/L,pt=end*Math.atan2(ch,run),ey=ch/L,ez=-end*run/L;
  const x=cu*cw,y=tY+cv*ch+ny*0.012,z=zB-end*cv*run+nz*0.012,r=Math.min(cw,L)*0.3,q=r*0.45;
  cB(x,y,z,r*2.2,0.012,0.022,CRK,M.PLAIN,pt);cB(x,y,z,0.022,0.012,Math.min(r*1.8,L*0.9),CRK,M.PLAIN,pt);
  for(let s=-1;s<=1;s+=2){cB(x,y+s*q*ey,z+s*q*ez,q*1.25,0.012,0.02,CRK,M.PLAIN,pt);cB(x+s*q,y,z,0.02,0.012,q*1.25,CRK,M.PLAIN,pt);}
  frost(x,y+ny*0.004,z+nz*0.004,r*1.9,0.02,r*1.9,pt);
}
function bulletHoles(dm,m){
  const yb=0.3,top=m.k==='car'?yb+m.bh:m.h-0.35,hx=dm.hx;
  for(let i=0;i<dm.nh;i++){const s=hx[i*3];cB(s*(m.w/2+0.006),yb+hx[i*3+2]*(top-yb),hx[i*3+1]*m.l*0.42,0.012,0.075,0.075,HOLEC,M.PLAIN);}
}
// once per step: repaired cars lose their damage; hp lost without a knock counts as gunfire; hanging bumpers throw sparks; loose parts move
HOOKS.step.push(dt=>{
  for(const c of cars){
    if(c.dm&&!c.dead&&c.hp>=c.hpMax-1e-3)c.dm=null;
    if(c._hp!==undefined&&c.hp<c._hp-0.3&&!c._imp&&!c.dead)shotDamage(c);
    c._hp=c.hp;c._imp=false;
    const d=c.dm;if(d&&(d.bf===1||d.bb===1)&&c.spd>7&&rnd()<dt*14&&distTo(c.x,c.z)<70){const end=d.bf===1?1:-1,s=end>0?d.sf:d.sb,fx=Math.sin(c.h),fz=Math.cos(c.h),lx=s*c.m.w*0.45,lz=end*(c.m.l/2-0.1);
      fxp('spark',c.x+lx*fz+lz*fx,c.y+0.08,c.z-lx*fx+lz*fz,c.vx,c.vz);}
  }
  debrisStep(dt);
});
HOOKS.draw.push(debrisDraw);
HOOKS.reset.push(()=>{DEBRIS.length=0;});
HOOKS.ib.carDent=carDent;HOOKS.ib.DEBRIS=DEBRIS;HOOKS.ib.shotDamage=shotDamage;
