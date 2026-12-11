// ================= entities: cars, people, particles =================
const cars=[],peds=[],parts=[],props=[];
const MODELS={
 compact:{w:1.8,h:1.5,l:3.9,max:31,acc:12,mass:1000,cab:[0.56,-0.04],k:'car'},
 sedan:{w:1.95,h:1.45,l:4.6,max:37,acc:14,mass:1350,cab:[0.47,-0.12],k:'car'},
 suv:{w:2.05,h:1.85,l:4.8,max:34,acc:14,mass:1900,cab:[0.6,-0.18],k:'car'},
 sports:{w:2.0,h:1.18,l:4.45,max:52,acc:24,mass:1250,cab:[0.38,-0.2],k:'car',spoiler:1},
 van:{w:2.1,h:2.3,l:5.1,max:30,acc:10,mass:2300,k:'van'},
 truck:{w:2.45,h:3.2,l:7.4,max:25,acc:8,mass:5500,k:'truck'},
 taxi:{w:1.95,h:1.45,l:4.6,max:37,acc:15,mass:1350,cab:[0.47,-0.12],k:'car',taxi:1},
 police:{w:2.0,h:1.5,l:4.8,max:46,acc:21,mass:1500,cab:[0.47,-0.12],k:'car',police:1}
};
const TRAFFIC_MIX=['sedan','sedan','sedan','compact','compact','suv','suv','van','taxi','taxi','truck','sports'];
const PARK_MIX=['sedan','sedan','compact','compact','suv','suv','sports','van'];
const CARCOL=[0xe9e9e6,0xb6bbc1,0x232529,0x8c1d1d,0x1f4f8f,0x2e5a3c,0xc8b38b,0x5b2939,0x3c4e5e,0xcf862b,0x6b8fb6,0x9aa0a6].map(C3);
const SPORTCOL=[0xe2391c,0xffc21a,0x1f8fff,0x141414,0xf1f1f1,0x19b37a].map(C3);
const TIRE=C3(0x161718),DARK=C3(0x26282b),HEAD=C3(0xfff4d6),TAILD=C3(0x7a0d0d),TAILB=C3(0xff2a1a),BLUE=C3(0x1d5fd6);
let CIDN=0;
class Car{
  constructor(model,x,z,h,mode){
    this.id=++CIDN;this.model=model;this.m=MODELS[model];
    this.x=x;this.z=z;this.y=ground(x,z);this.h=h;this.vx=0;this.vz=0;this.av=0;this.yr=0;
    this.mode=mode;this.driver=mode!=='parked';
    this.col=model==='taxi'?C3(0xf2c230):model==='police'?C3(0xf1f3f6):model==='sports'?pick(SPORTCOL):pick(CARCOL);
    this.hp=100;this.dead=false;this.deadT=0;
    this.steer=0;this.steerIn=0;this.thrIn=0;this.hb=false;this.nitroOn=false;
    this.v=0;this.s=0;this.piece=null;this.nextDi=0;this.blocked=0;this.cruise=10.5+rnd()*4.5;
    this.brk=false;this.stuckT=0;this.revT=0;this.exitT=0;this.flash=rnd()*10;this.slip=0;this.vfs=0;
    this.inv=1/this.m.mass;this.invI=12/(this.m.mass*(this.m.l*this.m.l+this.m.w*this.m.w));
    this.losT=rnd()*0.3;this.losOK=false;this.chase=false;this.nav=null;this.prevNav=null;this.spot=null;this.mission=false;this.hitCd=0;
  }
  get spd(){return Math.hypot(this.vx,this.vz);}
  get vf(){return this.vx*Math.sin(this.h)+this.vz*Math.cos(this.h);}
}
let POL_MUL=1;

// ---------- traffic lane pieces ----------
function edgePiece(k,m,di){
  const [dx,dz]=DIRS[di],rx=-dz,rz=dx,ax=k*P,az=m*P;
  return {t:0,x0:ax+dx*R/2+rx*LANE,z0:az+dz*R/2+rz*LANE,x1:ax+dx*(P-R/2)+rx*LANE,z1:az+dz*(P-R/2)+rz*LANE,len:P-R,di,k,m,inter:false};
}
function turnPiece(k,m,di,d2){
  const [dx,dz]=DIRS[di],[ex,ez]=DIRS[d2],bx=k*P,bz=m*P,r1x=-dz,r1z=dx,r2x=-ez,r2z=ex;
  const x0=bx-dx*R/2+r1x*LANE,z0=bz-dz*R/2+r1z*LANE,x1=bx+ex*R/2+r2x*LANE,z1=bz+ez*R/2+r2z*LANE;
  if(di===d2)return {t:0,x0,z0,x1,z1,len:R,di:d2,k,m,inter:true};
  const cx=bx+(r1x+r2x)*LANE,cz=bz+(r1z+r2z)*LANE;
  let len=0,px=x0,pz=z0;for(let i=1;i<=8;i++){const u=i/8,a=(1-u)*(1-u),b=2*u*(1-u),c=u*u,x=a*x0+b*cx+c*x1,z=a*z0+b*cz+c*z1;len+=Math.hypot(x-px,z-pz);px=x;pz=z;}
  return {t:1,x0,z0,cx,cz,x1,z1,len,di:d2,k,m,inter:true};
}
const PP=[0,0,0];
function piecePos(pc,s){
  const u=clamp(s/pc.len,0,1);
  if(pc.t===0){PP[0]=lerp(pc.x0,pc.x1,u);PP[1]=lerp(pc.z0,pc.z1,u);PP[2]=Math.atan2(pc.x1-pc.x0,pc.z1-pc.z0);return PP;}
  const a=(1-u)*(1-u),b=2*u*(1-u),c=u*u;
  PP[0]=a*pc.x0+b*pc.cx+c*pc.x1;PP[1]=a*pc.z0+b*pc.cz+c*pc.z1;
  PP[2]=Math.atan2(2*(1-u)*(pc.cx-pc.x0)+2*u*(pc.x1-pc.cx),2*(1-u)*(pc.cz-pc.z0)+2*u*(pc.z1-pc.cz));return PP;
}
function chooseNext(k,m,di){
  const o=[];for(let d=0;d<4;d++){if(d===OPP[di])continue;if(inGrid(k+DIRS[d][0],m+DIRS[d][1]))o.push(d);}
  if(!o.length)return OPP[di];
  if(o.includes(di)&&rnd()<0.55)return di;
  return pick(o);
}
function lightState(k,m,di,t){
  if(nbr(k,m)<3)return 0;
  const ph=(t+((k*7+m*13)%10)*2)%20;
  if(di<2)return ph<8?0:ph<10?1:2;
  return ph<10?2:ph<18?0:1;
}
function trafficInit(c,k,m,di,s){c.mode='traffic';c.piece=edgePiece(k,m,di);c.s=s;c.v=c.cruise*0.7;c.nextDi=chooseNext(k+DIRS[di][0],m+DIRS[di][1],di);placeOnPiece(c);}
function placeOnPiece(c){const p=piecePos(c.piece,c.s);c.x=p[0];c.z=p[1];c.h=p[2];c.vx=Math.sin(c.h)*c.v;c.vz=Math.cos(c.h)*c.v;}
function advancePiece(c){
  const pc=c.piece;
  if(!pc.inter){const nk=pc.k+DIRS[pc.di][0],nm=pc.m+DIRS[pc.di][1];c.piece=turnPiece(nk,nm,pc.di,c.nextDi);}
  else{c.piece=edgePiece(pc.k,pc.m,pc.di);c.nextDi=chooseNext(pc.k+DIRS[pc.di][0],pc.m+DIRS[pc.di][1],pc.di);}
}
function trafficUpdate(c,dt,t){
  let target=c.cruise;const pc=c.piece;
  if(!pc.inter){
    const rem=pc.len-c.s,nk=pc.k+DIRS[pc.di][0],nm=pc.m+DIRS[pc.di][1],st=lightState(nk,nm,pc.di,t);
    if(st!==0&&rem<32&&!(st===1&&rem<6)){const sd=rem-1.2;target=Math.min(target,Math.max(0,sd)*0.85);if(sd<0.5)target=0;}
    if(c.nextDi!==pc.di&&rem<16)target=Math.min(target,6.5+rem*0.45);
  }else if(pc.t===1)target=Math.min(target,7);
  const fx=Math.sin(c.h),fz=Math.cos(c.h),strict=c.blocked<2.5;let gap=1e9;
  for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>420)continue;
    const ah=dx*fx+dz*fz;if(ah<=0)continue;const lat=Math.abs(dx*fz-dz*fx);if(lat>(c.m.w+o.m.w)*0.5+0.35)continue;
    if(!strict&&o.mode==='traffic'&&Math.abs(angDiff(c.h,o.h))>0.6)continue;
    const g=ah-(c.m.l+o.m.l)*0.5;if(g<gap)gap=g;}
  if(!player.car&&player.hp>0){const dx=player.x-c.x,dz=player.z-c.z,ah=dx*fx+dz*fz;if(ah>0&&ah<14&&Math.abs(dx*fz-dz*fx)<c.m.w*0.5+0.6){const g=ah-c.m.l*0.5-0.5;if(g<gap)gap=g;}}
  if(gap<1e8)target=Math.min(target,Math.max(0,gap-2.2)*1.1);
  if(c.v<target)c.v=Math.min(target,c.v+4*dt);else c.v=Math.max(target,c.v-9*dt);
  c.brk=target<c.v-0.3||c.v<0.3;
  c.blocked=(c.v<0.4&&gap<5)?c.blocked+dt:0;
  c.s+=c.v*dt;let guard=0;
  while(c.s>=c.piece.len&&guard++<4){c.s-=c.piece.len;advancePiece(c);}
  placeOnPiece(c);c.y=0;
}
function toDyn(c){if(c.mode!=='traffic')return;c.mode='dyn';c.av=0;c.yr=0;c.thrIn=0;c.steerIn=0;c.hb=true;c.exitT=2.5+rnd()*2.5;}

// ---------- car physics ----------
function carDyn(c,dt){
  const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h);
  let vf=c.vx*fx+c.vz*fz,vl=c.vx*fz-c.vz*fx;
  const driven=c.driver&&!c.dead&&(c.mode==='player'||c.mode==='police'||c.mode==='dyn');
  const thr=driven?c.thrIn:0,hb=driven?c.hb:true,st=driven?c.steerIn:0;
  const boost=c.nitroOn&&driven?1:0;
  const vmax=m.max*(1+0.32*boost)*(c.mode==='police'?POL_MUL:1);
  let a=0;
  if(thr>0.02){if(vf<-0.5)a=22*thr;else a=m.acc*thr*Math.max(0,1-vf/vmax)*(1+0.9*boost)+boost*5;}
  else if(thr<-0.02){if(vf>0.5)a=-24*(-thr);else a=-m.acc*0.7*(-thr)*Math.max(0,1+vf/(vmax*0.32));}
  vf+=a*dt;
  vf-=vf*(0.05+Math.abs(vf)*0.0022)*dt;
  if(Math.abs(thr)<0.02){const r=Math.min(Math.abs(vf),2.2*dt);vf-=Math.sign(vf)*r;}
  if(hb){const r=Math.min(Math.abs(vf),(driven?5:7)*dt);vf-=Math.sign(vf)*r;}
  c.steer+=(st-c.steer)*Math.min(1,dt*7);
  const av=Math.abs(vf),maxY=(2.4-1.15*clamp(av/40,0,1))*(hb&&driven?1.45:1);
  c.yr=-c.steer*maxY*clamp(av/5,0,1)*(vf<0?-1:1);
  const grip=!driven?6:hb?1.3:(Math.abs(vl)>7?3.5:9);
  const vl2=vl*Math.exp(-grip*dt);
  if(!hb)vf+=Math.sign(vf)*(Math.abs(vl)-Math.abs(vl2))*0.55;
  vl=vl2;
  c.vx=fx*vf+fz*vl;c.vz=fz*vf-fx*vl;
  c.av*=Math.exp(-3.5*dt);c.h+=(c.yr+c.av)*dt;
  c.x+=c.vx*dt;c.z+=c.vz*dt;
  c.slip=vl;c.vfs=vf;
  const gy=ground(c.x,c.z);c.y+=(gy-c.y)*Math.min(1,dt*12);
  if(c.hitCd>0)c.hitCd-=dt;
}
const QC=[];
function carStatic(c){
  const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),rad=m.w*0.5+0.08,off=Math.max(0,m.l*0.5-rad),n=m.l>6?3:2;
  for(let s=0;s<n;s++){
    const o=n===2?(s?off:-off):(s-1)*off;let cx=c.x+fx*o,cz=c.z+fz*o;
    query(cx,cz,rad,QC);
    for(const k of QC){
      const px=clamp(cx,k.x0,k.x1),pz=clamp(cz,k.z0,k.z1);const dx=cx-px,dz=cz-pz,d2=dx*dx+dz*dz;
      if(d2>=rad*rad)continue;
      if(k.k==='lamp'&&c.spd>4.5){knockLamp(k.ref,c);continue;}
      let nx,nz,dep;
      if(d2>1e-8){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;dep=rad-d;}
      else{const l=cx-k.x0,r=k.x1-cx,t=cz-k.z0,b=k.z1-cz,mn=Math.min(l,r,t,b);
        if(mn===l){nx=-1;nz=0;dep=l+rad;}else if(mn===r){nx=1;nz=0;dep=r+rad;}else if(mn===t){nx=0;nz=-1;dep=t+rad;}else{nx=0;nz=1;dep=b+rad;}}
      c.x+=nx*dep;c.z+=nz*dep;cx+=nx*dep;cz+=nz*dep;
      impStatic(c,cx-nx*rad-c.x,cz-nz*rad-c.z,nx,nz);
    }
  }
}
function impStatic(c,rx,rz,nx,nz){
  const w=c.yr+c.av,vpx=c.vx+w*rz,vpz=c.vz-w*rx,vn=vpx*nx+vpz*nz;
  if(vn>=0)return;
  const cr=rz*nx-rx*nz,j=-1.25*vn/(c.inv+cr*cr*c.invI);
  c.vx+=j*nx*c.inv;c.vz+=j*nz*c.inv;c.av+=j*cr*c.invI*0.6;
  const tx=-nz,tz=nx,vt=vpx*tx+vpz*tz,ct=rz*tx-rx*tz;let jt=-vt/(c.inv+ct*ct*c.invI)*0.35;jt=clamp(jt,-0.4*j,0.4*j);
  c.vx+=jt*tx*c.inv;c.vz+=jt*tz*c.inv;c.av+=jt*ct*c.invI*0.6;c.av=clamp(c.av,-3,3);
  onImpact(c,-vn,c.x+rx,c.z+rz,null);
}
const CA=[[0,0,0],[0,0,0],[0,0,0]],CB=[[0,0,0],[0,0,0],[0,0,0]];
function circles(c,out){const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),rad=m.w*0.5+0.05,off=Math.max(0,m.l*0.5-rad),n=m.l>6?3:2;
  for(let s=0;s<n;s++){const o=n===2?(s?off:-off):(s-1)*off;out[s][0]=c.x+fx*o;out[s][1]=c.z+fz*o;out[s][2]=rad;}return n;}
function carPair(a,b){
  const dx=a.x-b.x,dz=a.z-b.z,rr=(a.m.l+b.m.l)*0.5+0.4;if(dx*dx+dz*dz>rr*rr)return;
  const ka=a.mode==='traffic',kb=b.mode==='traffic';if(ka&&kb)return;
  const na=circles(a,CA),nb=circles(b,CB);let dep=0,nx=0,nz=0,cx=0,cz=0;
  for(let i=0;i<na;i++)for(let j=0;j<nb;j++){const p=CA[i],q=CB[j],ex=p[0]-q[0],ez=p[1]-q[1],rs=p[2]+q[2],d2=ex*ex+ez*ez;
    if(d2<rs*rs){const d=Math.sqrt(d2)||1e-3,dp=rs-d;if(dp>dep){dep=dp;nx=ex/d;nz=ez/d;cx=q[0]+nx*q[2];cz=q[1]+nz*q[2];}}}
  if(dep<=0)return;
  const rax=cx-a.x,raz=cz-a.z,rbx=cx-b.x,rbz=cz-b.z,wa=a.yr+a.av,wb=b.yr+b.av;
  const vn=(a.vx+wa*raz-b.vx-wb*rbz)*nx+(a.vz-wa*rax-b.vz+wb*rbx)*nz;
  if(ka&&-vn>3.2)toDyn(a);if(kb&&-vn>3.2)toDyn(b);
  const ia=a.mode==='traffic'?0:a.inv,ib=b.mode==='traffic'?0:b.inv,iia=ia?a.invI:0,iib=ib?b.invI:0,tot=ia+ib;if(!tot)return;
  a.x+=nx*dep*ia/tot;a.z+=nz*dep*ia/tot;b.x-=nx*dep*ib/tot;b.z-=nz*dep*ib/tot;
  if(vn>=0)return;
  const cra=raz*nx-rax*nz,crb=rbz*nx-rbx*nz,j=-1.3*vn/(ia+ib+cra*cra*iia+crb*crb*iib);
  a.vx+=j*nx*ia;a.vz+=j*nz*ia;a.av=clamp(a.av+j*cra*iia*0.6,-3,3);
  b.vx-=j*nx*ib;b.vz-=j*nz*ib;b.av=clamp(b.av-j*crb*iib*0.6,-3,3);
  onImpact(a,-vn*0.8,cx,cz,b);onImpact(b,-vn*0.8,cx,cz,a);
}

// ---------- people ----------
const SKIN=[0xf1c9a5,0xe0ac69,0xc68642,0x8d5524,0xffdbac,0xd4a373].map(C3);
const HAIR=[0x1b1b1b,0x3b2a1e,0x6b4a2b,0xa67b4a,0xd9c27a,0x888888].map(C3);
const SHIRT=[0xe74c3c,0x3498db,0xf1c40f,0xecf0f1,0x2ecc71,0x9b59b6,0x34495e,0xe67e22,0x1abc9c,0xff7aa8,0x2c3e50].map(C3);
const PANTS=[0x2c3e50,0x34495e,0x1f2a36,0x5d4037,0x7f8c8d,0x0d0d0d,0x3b5b8c].map(C3);
function areaPos(a,s){const w=a.x1-a.x0,d=a.z1-a.z0,per=2*(w+d);s=((s%per)+per)%per;
  if(s<w)return [a.x0+s,a.z0,0];s-=w;if(s<d)return [a.x1,a.z0+s,1];s-=d;if(s<w)return [a.x1-s,a.z1,2];s-=w;return [a.x0,a.z1-s,3];}
const SIDEH=[HPI,0,-HPI,PI];
function nearestOnArea(a,x,z){const w=a.x1-a.x0,d=a.z1-a.z0;
  const cx=clamp(x,a.x0,a.x1),cz=clamp(z,a.z0,a.z1);const dl=cx-a.x0,dr=a.x1-cx,dt=cz-a.z0,db=a.z1-cz,mn=Math.min(dl,dr,dt,db);
  if(mn===dt)return [cx-a.x0,cx,a.z0];if(mn===dr)return [w+(cz-a.z0),a.x1,cz];if(mn===db)return [w+d+(a.x1-cx),cx,a.z1];return [2*w+d+(a.z1-cz),a.x0,cz];}
class Ped{
  constructor(area,s){this.area=area;this.s=s;this.dir=rnd()<0.5?1:-1;this.spd=1.05+rnd()*0.65;this.state='walk';
    this.skin=pick(SKIN);this.hair=pick(HAIR);this.shirt=pick(SHIRT);this.pants=pick(PANTS);this.ph=rnd()*TAU;this.amp=0.5;this.sc=0.92+rnd()*0.16;
    const p=areaPos(area,s);this.x=p[0];this.z=p[1];this.h=SIDEH[p[2]]+(this.dir<0?PI:0);this.y=ground(this.x,this.z);
    this.yo=0;this.vx=0;this.vz=0;this.vy=0;this.bp=0;this.bpT=0;this.t=0;this.fx=0;this.fz=0;this.hitCd=0;this.wait=false;}
}
const player={x:0,z:0,y:0.15,h:0,vx:0,vz:0,ph:0,amp:0,bp:0,bpT:0,yo:0,vy:0,hp:100,car:null,down:0,sc:1,hurtT:0,
  skin:C3(0xe0ac69),hair:C3(0x161616),shirt:C3(0xd9482b),pants:C3(0x2a2f38),jacket:true};
function knock(p,c,isPlayer){
  const sp=c.spd;p.state='down';p.t=isPlayer?1.6:3+rnd()*1.5;
  p.vx=c.vx*0.75+(rnd()-0.5)*2;p.vz=c.vz*0.75+(rnd()-0.5)*2;p.vy=2+sp*0.12;p.yo=Math.max(p.yo||0,0.05);
  p.h=Math.atan2(-c.vx,-c.vz);p.bpT=-HPI;p.hitCd=1;
}
function pedUpdate(p,dt){
  if(p.hitCd>0)p.hitCd-=dt;
  switch(p.state){
    case 'walk':{p.s+=p.dir*p.spd*dt;const q=areaPos(p.area,p.s);const h=SIDEH[q[2]]+(p.dir<0?PI:0);
      p.h+=angDiff(p.h,h)*Math.min(1,dt*8);p.x=q[0];p.z=q[1];p.ph+=p.spd*dt*4.2;p.amp=0.5;
      if(rnd()<dt*0.04){p.state='idle';p.t=1+rnd()*3;}break;}
    case 'idle':p.amp*=0.9;p.t-=dt;if(p.t<=0)p.state='walk';break;
    case 'wait':p.amp*=0.9;break;
    case 'flee':{p.t-=dt;const sp=5.2;p.x+=p.fx*sp*dt;p.z+=p.fz*sp*dt;p.h=Math.atan2(p.fx,p.fz);p.ph+=sp*dt*3.2;p.amp=0.9;pushOut(p,0.35);
      if(p.t<=0)p.state='ret';break;}
    case 'ret':{const q=nearestOnArea(p.area,p.x,p.z),dx=q[1]-p.x,dz=q[2]-p.z,d=Math.hypot(dx,dz);
      if(d<0.3){p.s=q[0];p.state='walk';break;}
      const sp=1.8;p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;p.h=Math.atan2(dx,dz);p.ph+=sp*dt*4;p.amp=0.6;pushOut(p,0.35);break;}
    case 'down':{p.vy-=18*dt;p.yo+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
      if(p.yo<=0){p.yo=0;p.vy=0;const f=Math.exp(-5*dt);p.vx*=f;p.vz*=f;}
      p.bp+=(p.bpT-p.bp)*Math.min(1,dt*9);pushOut(p,0.3);p.t-=dt;if(p.t<=0){p.state='getup';p.t=0.6;}break;}
    case 'getup':p.bp*=Math.exp(-8*dt);p.t-=dt;if(p.t<=0){p.bp=0;p.state='flee';p.t=2.5;const a=rnd()*TAU;p.fx=Math.sin(a);p.fz=Math.cos(a);}break;
  }
  p.y=ground(p.x,p.z)+(p.yo||0);
}
function scare(p,ax,az,vx,vz){ // run sideways away from a moving threat
  if(p.state==='down'||p.state==='getup'||p.state==='wait'||p.state==='flee')return;
  const v=Math.hypot(vx,vz)||1;let px=-vz/v,pz=vx/v;if((p.x-ax)*px+(p.z-az)*pz<0){px=-px;pz=-pz;}
  p.fx=px;p.fz=pz;p.state='flee';p.t=1.2+rnd()*0.8;
}

// ---------- particles & props ----------
function emit(o){if(parts.length>=360)parts.shift();o.t=0;parts.push(o);}
function fxp(kind,x,y,z,vx=0,vz=0){
  if(kind==='spark')for(let i=0;i<6;i++)emit({x,y,z,vx:vx*0.3+(rnd()-0.5)*8,vy:2+rnd()*4,vz:vz*0.3+(rnd()-0.5)*8,life:0.3+rnd()*0.3,s0:0.14,s1:0.03,c:[1,0.85,0.45],m:M.EMIS,g:14});
  else if(kind==='smoke')emit({x:x+(rnd()-0.5)*0.6,y,z:z+(rnd()-0.5)*0.6,vx:vx*0.2+(rnd()-0.5),vy:1.4+rnd(),vz:vz*0.2+(rnd()-0.5),life:1.8,s0:0.7,s1:2.6,c:[0.3,0.3,0.32],m:M.SMOKE,g:-0.3,a0:0.55});
  else if(kind==='tire')emit({x,y:y+0.3,z,vx:(rnd()-0.5)*1.5,vy:0.5+rnd()*0.5,vz:(rnd()-0.5)*1.5,life:0.9,s0:0.5,s1:2.0,c:[0.85,0.85,0.88],m:M.SMOKE,g:-0.2,a0:0.32});
  else if(kind==='fire')emit({x:x+(rnd()-0.5)*0.8,y,z:z+(rnd()-0.5)*0.8,vx:(rnd()-0.5),vy:2+rnd()*2,vz:(rnd()-0.5),life:0.5+rnd()*0.3,s0:1.1,s1:0.3,c:[1,0.45,0.1],m:M.GLOW,g:-1});
  else if(kind==='nitro')emit({x,y,z,vx,vy:0.3,vz,life:0.2,s0:0.6,s1:0.15,c:[0.35,0.6,1],m:M.GLOW,g:0});
  else if(kind==='boom'){
    for(let i=0;i<26;i++)emit({x,y:y+0.5,z,vx:(rnd()-0.5)*14,vy:2+rnd()*9,vz:(rnd()-0.5)*14,life:0.5+rnd()*0.5,s0:1.8,s1:0.4,c:[1,0.5,0.12],m:M.GLOW,g:6});
    for(let i=0;i<14;i++)emit({x:x+(rnd()-0.5)*2,y:y+1,z:z+(rnd()-0.5)*2,vx:(rnd()-0.5)*4,vy:2+rnd()*3,vz:(rnd()-0.5)*4,life:2.6,s0:1.5,s1:5,c:[0.18,0.18,0.2],m:M.SMOKE,g:-0.5,a0:0.75});
    for(let i=0;i<10;i++)emit({x,y:y+0.8,z,vx:(rnd()-0.5)*16,vy:4+rnd()*8,vz:(rnd()-0.5)*16,life:1.6,s0:0.35,s1:0.3,c:[0.15,0.15,0.16],m:M.PLAIN,g:18});
  }
}
function knockLamp(L,c){
  if(!L.on)return;L.on=false;L.col.on=false;SO.show(L.tag,false);SG.show(L.tag,false);
  props.push({x:L.x,z:L.z,h:Math.atan2(c.vx,c.vz),p:0,vp:1.2+c.spd*0.06,L});
  fxp('spark',L.x,1,L.z,c.vx,c.vz);sfx('clang',Math.min(1,c.spd/20));c.vx*=0.86;c.vz*=0.86;
  if(c===player.car)G.stats.lamps=(G.stats.lamps||0)+1;
}
