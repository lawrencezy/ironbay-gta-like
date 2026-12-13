// ================= vehicles: models, physics, collisions, traffic lanes, drawing =================
const cars=[];
// max: top speed m/s, acc: launch acceleration, brk: braking, rev: reverse top speed, grip: lateral grip (m/s^2)
// soft: body pitch/roll scale · tail: power oversteer (muscle) · bed: open load bed (pickup) · scoot: electric scooter · seat: rider height
const MODELS={
 compact:{w:1.8,h:1.5,l:3.9,max:37,acc:7.2,brk:10,rev:8,grip:10.5,mass:1050,k:'car',cab:[-1.75,0.55,0.75,0.35],bh:0.62},
 sedan:{w:1.95,h:1.45,l:4.6,max:42,acc:7.6,brk:10.5,rev:8,grip:11,mass:1400,k:'car',cab:[-1.15,0.75,0.8,0.6],bh:0.6},
 suv:{w:2.05,h:1.85,l:4.8,max:40,acc:7.2,brk:10,rev:8,grip:10,mass:1950,k:'car',cab:[-2.05,0.9,0.6,0.2],bh:0.8},
 sports:{w:2.0,h:1.2,l:4.45,max:52,acc:9.8,brk:12,rev:9,grip:13,mass:1300,k:'car',cab:[-0.95,0.45,0.85,0.75],bh:0.5,spoiler:1},
 van:{w:2.1,h:2.3,l:5.1,max:34,acc:5.8,brk:9,rev:7,grip:8.5,mass:2300,k:'van'},
 truck:{w:2.45,h:3.2,l:7.4,max:29,acc:4.4,brk:7.5,rev:6,grip:7,mass:6000,k:'truck'},
 bus:{w:2.55,h:3.2,l:10.5,max:27,acc:3.8,brk:7,rev:5,grip:6.5,mass:11000,k:'bus'},
 taxi:{w:1.95,h:1.45,l:4.6,max:42,acc:7.6,brk:10.5,rev:8,grip:11,mass:1400,k:'car',cab:[-1.15,0.75,0.8,0.6],bh:0.6,taxi:1},
 police:{w:2.0,h:1.5,l:4.8,max:47,acc:9,brk:11.5,rev:9,grip:12,mass:1600,k:'car',cab:[-1.2,0.8,0.8,0.6],bh:0.62,police:1},
 armored:{w:2.4,h:2.7,l:6.2,max:31,acc:4.8,brk:8,rev:6,grip:7.5,mass:9000,k:'armored'},
 moto:{w:0.8,h:1.15,l:2.1,max:50,acc:11,brk:11,rev:2.5,grip:12.5,mass:260,k:'moto'},
 pickup:{w:2.0,h:1.9,l:5.3,max:39,acc:6.9,brk:9.5,rev:8,grip:9.8,mass:2100,k:'car',cab:[-0.75,1.2,0.62,0.08],bh:0.78,bed:1,soft:1.35},
 muscle:{w:2.02,h:1.3,l:4.9,max:54,acc:9.6,brk:10,rev:9,grip:11,mass:1650,k:'car',cab:[-1.6,0.65,0.7,0.75],bh:0.62,muscle:1,tail:1,soft:1.2},
 scooter:{w:0.7,h:1.15,l:1.75,max:12.5,acc:4.2,brk:7,rev:1.5,grip:11,mass:110,k:'moto',scoot:1,seat:0.2,rb:0.24}
};
const TRAFFIC_MIX=['sedan','sedan','sedan','compact','compact','suv','suv','van','taxi','taxi','truck','sports','moto','bus','pickup','pickup','muscle'];
const PARK_MIX=['sedan','sedan','compact','compact','suv','suv','sports','van','moto','pickup','muscle'];
const CARCOL=[0xe9e9e6,0xb6bbc1,0x232529,0x8c1d1d,0x1f4f8f,0x2e5a3c,0xc8b38b,0x5b2939,0x3c4e5e,0xcf862b,0x6b8fb6,0x9aa0a6].map(C3);
const SPORTCOL=[0xe2391c,0xffc21a,0x1f8fff,0x141414,0xf1f1f1,0x19b37a].map(C3);
const MUSCLECOL=[0xe8661c,0x1c3f94,0x121214,0xf2b705,0x1f6b3a,0xb01e1e,0x5a2a6e].map(C3);
const PICKCOL=[0xf0f0ec,0xf0f0ec,0xb9bdc2,0x3a3d42,0x2f4a37,0x6e2222,0xc9b48a].map(C3);
const SCOOTCOL=[0xf4f4f2,0xd8322a,0x6cc3e8,0xf2a6c0,0x1a1b1e,0xb6bbc1,0x8fd6b0,0xf2c230].map(C3);
const TIRE=C3(0x161718),RIM=C3(0x9aa0a6),DARK=C3(0x26282b),HEAD=C3(0xfff4d6),TAILD=C3(0x6a0d0d),TAILB=C3(0xff2a1a),BLUE=C3(0x1d5fd6),PLATE=C3(0xe8e8e0);
const HEADOFF=C3(0xcfcfc2),HEADX=C3(0x2e3236),TAILX=C3(0x2a0b0b),GLASSX=C3(0x050607),TRUCKBOX=C3(0xe6e4de),TRUCKDENT=C3(0xa6a49f),TAXIL=C3(0xfdf6d2),POLHOOD=C3(0x1d1f24),ARMBAND=C3(0xd8b13a);
const POLR=[1,0.12,0.1],POLRD=[0.4,0.07,0.07],POLB=[0.15,0.35,1],POLBD=[0.07,0.12,0.4];
let CIDN=0,POL_MUL=1;
class Car{
  constructor(model,x,z,h,mode){
    this.id=++CIDN;this.model=model;this.m=MODELS[model];
    this.x=x;this.z=z;this.y=ground(x,z);this.h=h;this.vx=0;this.vz=0;this.vy=0;this.av=0;this.yr=0;
    this.mode=mode;this.driver=mode!=='parked';
    this.col=model==='taxi'?C3(0xf2c230):model==='police'?C3(0xf1f3f6):model==='bus'?C3(0x2b8a5a):model==='armored'?C3(0x3d4650):model==='sports'?pick(SPORTCOL):
      model==='muscle'?pick(MUSCLECOL):model==='pickup'?pick(PICKCOL):model==='scooter'?pick(SCOOTCOL):pick(CARCOL);
    this.hp=model==='armored'?260:100;this.hpMax=this.hp;this.dead=false;this.deadT=0;
    this.steer=0;this.steerIn=0;this.gas=0;this.brake=0;this.hb=false;this.nitroOn=false;this.thrIn=0;
    this.v=0;this.s=0;this.piece=null;this.nextDi=0;this.blocked=0;this.cruise=10.5+rnd()*4.5;
    this.brk=false;this.stuckT=0;this.revT=0;this.exitT=0;this.flash=rnd()*10;this.slip=0;this.vfs=0;
    this.bp=0;this.bpv=0;this.br=0;this.brv=0;this.hy=0;this.hyv=0;this.spin=0;this.air=false;this.airT=0;this.gvy=0;
    this.inv=1/this.m.mass;this.invI=12/(this.m.mass*(this.m.l*this.m.l+this.m.w*this.m.w));
    this.losT=rnd()*0.3;this.losOK=false;this.chase=false;this.nav=null;this.prevNav=null;this.spot=null;this.mission=false;this.hitCd=0;this.boomT=0;
    // traffic: sideways offset from the lane centre (+ toward the kerb), siren / passing / honking state
    this.lat0=0;this.lat=0;this.latT=0;this.latV=0;this.pullT=0;this.otT=0;this.otObj=null;this.honkN=0;this.flashT=0;this.dm=null;
    modelExtras(this);
  }
  get spd(){return Math.hypot(this.vx,this.vz);}
  get vf(){return this.vx*Math.sin(this.h)+this.vz*Math.cos(this.h);}
}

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
  if(!o.length)return OPP[di];if(o.includes(di)&&rnd()<0.55)return di;return pick(o);
}
function lightState(k,m,di,t){
  if(nbr(k,m)<3)return 0;
  const ph=(t+((k*7+m*13)%10)*2)%20;
  if(di<2)return ph<8?0:ph<10?1:2;
  return ph<10?2:ph<18?0:1;
}
function trafficInit(c,k,m,di,s){c.mode='traffic';c.piece=edgePiece(k,m,di);c.s=s;c.v=c.cruise*0.7;c.lat=c.latT=c.lat0;c.latV=0;c.nextDi=chooseNext(k+DIRS[di][0],m+DIRS[di][1],di);placeOnPiece(c);}
// on the lane line, moved sideways by c.lat (right of the direction of travel is + : toward the kerb), turned the way it drifts
function placeOnPiece(c){const p=piecePos(c.piece,c.s);let x=p[0],z=p[1],h=p[2];
  if(c.lat){x-=Math.cos(h)*c.lat;z+=Math.sin(h)*c.lat;}
  if(c.latV)h-=Math.atan2(c.latV,Math.max(c.v,3));
  c.x=x;c.z=z;c.h=h;c.vx=Math.sin(h)*c.v;c.vz=Math.cos(h)*c.v;}
function advancePiece(c){
  const pc=c.piece;
  if(!pc.inter){const nk=pc.k+DIRS[pc.di][0],nm=pc.m+DIRS[pc.di][1];c.piece=turnPiece(nk,nm,pc.di,c.nextDi);}
  else{c.piece=edgePiece(pc.k,pc.m,pc.di);c.nextDi=chooseNext(pc.k+DIRS[pc.di][0],pc.m+DIRS[pc.di][1],pc.di);}
}
function trafficUpdate(c,dt,t){
  let target=c.cruise*(c.model==='bus'||c.model==='truck'?0.8:1);const pc=c.piece;let rem=99,red=false;
  if(!pc.inter){
    rem=pc.len-c.s;const nk=pc.k+DIRS[pc.di][0],nm=pc.m+DIRS[pc.di][1],st=lightState(nk,nm,pc.di,t);
    if(st!==0&&rem<34&&!(st===1&&rem<6)){red=true;const sd=rem-1.2-c.m.l*0.5+2.2;target=Math.min(target,Math.max(0,sd)*0.85);if(sd<0.5)target=0;}
    if(c.nextDi!==pc.di&&rem<16)target=Math.min(target,6.5+rem*0.45);
  }else if(pc.t===1)target=Math.min(target,c.m.l>6?5:7);
  const fx=Math.sin(c.h),fz=Math.cos(c.h),strict=c.blocked<2.5;let gap=1e9,blk=null;
  for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>500)continue;
    const ah=dx*fx+dz*fz;if(ah<=0)continue;const lat=Math.abs(dx*fz-dz*fx);if(lat>(c.m.w+o.m.w)*0.5+0.35)continue;
    if(!strict&&o.mode==='traffic'&&Math.abs(angDiff(c.h,o.h))>0.6)continue;
    const g=ah-(c.m.l+o.m.l)*0.5;if(g<gap){gap=g;blk=o;}}
  if(!player.car&&player.hp>0){const dx=player.x-c.x,dz=player.z-c.z,ah=dx*fx+dz*fz;if(ah>0&&ah<15&&Math.abs(dx*fz-dz*fx)<c.m.w*0.5+0.6){const g=ah-c.m.l*0.5-0.5;if(g<gap){gap=g;blk=player;}}}
  gap=peopleGap(c,fx,fz,gap);if(PG.who)blk=PG.who;
  if(gap<1e8)target=Math.min(target,Math.max(0,gap-2.2)*1.1);
  target=trafficMind(c,dt,target,gap,blk,rem,red,fx,fz);
  if(c.v<target)c.v=Math.min(target,c.v+4*dt);else c.v=Math.max(target,c.v-9*dt);
  c.brk=target<c.v-0.3||c.v<0.3;
  c.blocked=(c.v<0.4&&gap<5)?c.blocked+dt:0;
  // sideways toward the offset it wants; a car barely rolling can only edge over
  const lw=clamp((c.latT-c.lat)*1.8,-1,1)*Math.min(1.8,0.6+c.v*0.35);c.latV=damp(c.latV,lw,6,dt);c.lat+=c.latV*dt;
  if(Math.abs(c.latT-c.lat)<0.02&&Math.abs(c.latV)<0.05){c.lat=c.latT;c.latV=0;}
  const ph=c.h;c.s+=c.v*dt;let guard=0;
  while(c.s>=c.piece.len&&guard++<4){c.s-=c.piece.len;advancePiece(c);}
  placeOnPiece(c);c.y=0;c.yr=angDiff(ph,c.h)/dt;c.spin+=c.v/0.33*dt;
  if(c.m.k==='moto')c.br=damp(c.br,clamp(-c.v*c.yr*0.06,-0.5,0.5),6,dt);
  else c.br=damp(c.br,clamp(c.v*c.yr*0.008,-0.07,0.07),6,dt);
  c.bp=damp(c.bp,c.brk&&c.v>1?0.03:0,4,dt);
}
function toDyn(c){if(c.mode!=='traffic')return;c.mode='dyn';c.av=0;c.thrIn=0;c.steerIn=0;c.gas=0;c.brake=0.6;c.hb=false;c.exitT=2.5+rnd()*2.5;c.otT=0;c.pullT=0;}

// ---------- physics ----------
function carDyn(c,dt){
  // parked and settled: nothing to integrate (most of the cars near you are parked)
  if(c.mode==='parked'&&!c.air&&c.vx*c.vx+c.vz*c.vz<4e-4&&Math.abs(c.av)+Math.abs(c.yr)<2e-3&&Math.abs(c.bpv)+Math.abs(c.brv)+Math.abs(c.hyv)<2e-3&&Math.abs(c.bp)+Math.abs(c.br)+Math.abs(c.hy)<0.03){
    c.vx=c.vz=0;c.slip=0;c.vfs=0;c.rest=true;if(c.hitCd>0)c.hitCd-=dt;return;}
  c.rest=false;
  const m=c.m,px=c.x,pz=c.z,fx=Math.sin(c.h),fz=Math.cos(c.h);
  let vf=c.vx*fx+c.vz*fz,vl=c.vx*fz-c.vz*fx;
  const driven=c.driver&&!c.dead&&c.mode!=='parked';
  let gas=0,brk=0,st=0,hb=false;
  if(driven){gas=c.gas;brk=c.brake;st=c.steerIn;hb=c.hb;}else{brk=c.mode==='parked'||c.dead?1:0.5;}
  const boost=c.nitroOn&&driven?1:0,vmax=m.max*(1+0.22*boost)*(c.mode==='police'?POL_MUL:1),air=c.air;
  if(!air){
    let a=0;
    if(gas>0){if(vf<-0.5)a+=m.brk*gas;else{a+=m.acc*gas*Math.max(0,1-(Math.max(0,vf)/vmax)**3)*(1+0.6*boost)+boost*3;if(m.tail&&vf<10)a*=0.86;}}   // muscle: wheelspin off the line
    // the brake reverses only for a driver who means it (you, or an AI backing out); parked, crashed and waiting cars hold still
    const rv=driven&&((c.mode==='player'&&G.state==='play'&&!G.freeze)||c.revT>0);
    if(brk>0){if(vf>0.5)a-=m.brk*brk;else if(rv){if(vf>-m.rev)a-=m.acc*0.6*brk;}else if(vf<-0.5)a+=m.brk*brk;}
    a-=vf*(0.01+Math.abs(vf)*0.0006);
    let v2=vf+a*dt;
    const coast=gas<0.01&&brk<0.01;
    if(coast||hb){const fr=hb?4.2:0.7;v2-=Math.sign(v2)*Math.min(Math.abs(v2),fr*dt);}
    if(brk>0&&vf>0.5&&v2<0)v2=0;
    if(brk>0&&!rv&&gas<0.01&&Math.abs(v2)<=0.5)v2=0;
    vf=v2;
  }
  const sp=Math.abs(vf);
  // power oversteer (muscle): with the throttle down the rear steps out; lift off and it grips again
  const tail=m.tail&&!hb&&!air&&vf>0?m.tail*clamp((gas-0.45)*2.2,0,1)*clamp((sp-4)/5,0,1)*clamp((44-sp)/14,0,1):0;
  c.steer=damp(c.steer,st,st===0?10:6.5,dt);
  const maxSteer=lerp(0.62,0.15,Math.pow(clamp(sp/(m.max*0.85),0,1),0.8)),delta=c.steer*maxSteer,L=m.l*0.62;
  let wt=-vf*Math.tan(delta)/L;
  const wmax=(m.grip*1.5*(hb?0.8:1)*(1+0.3*tail))/Math.max(sp,2);wt=clamp(wt,-wmax,wmax);
  const beta=Math.atan2(vl,Math.max(sp,1));
  if(!air){wt+=(hb?-0.5:(gas>0.5&&Math.abs(vl)>4?1.7:2.4)*(1-0.25*tail))*beta*Math.min(sp/8,1);if(hb&&sp>6)wt+=-c.steer*1.5*Math.min(sp/14,1);if(tail)wt+=-c.steer*0.8*tail*Math.min(sp/14,1);}
  c.yr=damp(c.yr,air?c.yr*0.98:wt,air?0.5:(hb?4:11),dt);
  if(!air){
    let grip=hb?1.4:(Math.abs(vl)>6?3.6:11);if(m.k==='moto'&&!hb)grip=14;if(tail)grip*=1-0.35*tail;
    // grip turns the velocity rather than creating speed: keep its size, minus tyre scrub while sliding
    const vl2=vl*Math.exp(-grip*dt);
    if(!hb){const nv=Math.sqrt(Math.max(0,vf*vf+vl*vl-vl2*vl2));vf=(vf<0?-1:1)*nv;}
    vf-=Math.sign(vf)*Math.min(Math.abs(vf),Math.abs(vl)*0.45*dt);
    vl=vl2;
  }
  c.vx=fx*vf+fz*vl;c.vz=fz*vf-fx*vl;
  c.av*=Math.exp(-3.5*dt);c.h+=(c.yr+c.av)*dt;
  c.x+=c.vx*dt;c.z+=c.vz*dt;
  // body motion: pitch under braking/acceleration, roll in turns, heave on bumps
  const along=(vf-c.vfs)/dt,lat=vf*c.yr,soft=m.soft||1;
  let ptT=clamp(-along*0.006*soft,-0.07*soft,0.07*soft),rlT=clamp(lat*0.008*soft,-0.09*soft,0.09*soft);
  if(m.k==='moto')rlT=clamp(-lat*0.06,-0.7,0.7);
  const g=ground(c.x,c.z);
  if(!air){const gs=(ground(c.x+fx,c.z+fz)-ground(c.x-fx,c.z-fz))/2;ptT+=-Math.atan(gs);}
  else ptT=-Math.atan2(c.vy,Math.max(sp,6))*0.6;
  c.bpv+=((ptT-c.bp)*90-c.bpv*13)*dt;c.bp+=c.bpv*dt;c.brv+=((rlT-c.br)*(m.k==='moto'?40:80)-c.brv*(m.k==='moto'?9:12))*dt;c.br+=c.brv*dt;
  c.hyv+=(-c.hy*120-c.hyv*11)*dt;c.hy+=c.hyv*dt;
  c.spin+=vf/0.33*dt;c.slip=vl;c.vfs=vf;
  // vertical: drive over ramps and fly off them
  if(c.air){
    c.vy-=22*dt;c.y+=c.vy*dt;c.airT+=dt;
    if(c.y<=g){const imp=-c.vy;c.y=g;c.vy=0;c.air=false;c.hyv-=imp*0.35;onLand(c,imp);}
  }else{
    const dy=g-c.y;
    if(dy<-0.3){c.air=true;c.vy=Math.max(c.gvy,0);c.airT=0;}
    else if(dy>0.6){c.x=px;c.z=pz;c.vx*=-0.2;c.vz*=-0.2;}
    else{c.gvy=lerp(c.gvy,dy/dt,0.5);if(dy>0.05)c.hyv+=dy*8;c.y=g;}
  }
  if(c.hitCd>0)c.hitCd-=dt;
}
const QC=[];
function carStatic(c){if(G.noCol||c.rest)return;   // a parked car at rest cannot have moved into anything
  const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),rad=m.w*0.5+0.08,off=Math.max(0,m.l*0.5-rad),n=m.l>9?4:m.l>6?3:2;
  for(let s=0;s<n;s++){
    const o=n===2?(s?off:-off):lerp(-off,off,s/(n-1));let cx=c.x+fx*o,cz=c.z+fz*o;
    query(cx,cz,rad,QC);
    for(const k of QC){
      if(k.top<c.y+0.25)continue;
      const px=clamp(cx,k.x0,k.x1),pz=clamp(cz,k.z0,k.z1);const dx=cx-px,dz=cz-pz,d2=dx*dx+dz*dz;
      if(d2>=rad*rad)continue;
      if(k.k==='brk'&&c.spd>4){knockProp(k.ref,c);continue;}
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
  c.yr*=0.7;
  onImpact(c,-vn,c.x+rx,c.z+rz,null);
}
const CA=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],CB=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
function circles(c,out){const m=c.m,fx=Math.sin(c.h),fz=Math.cos(c.h),rad=m.w*0.5+0.05,off=Math.max(0,m.l*0.5-rad),n=m.l>9?4:m.l>6?3:2;
  for(let s=0;s<n;s++){const o=n===2?(s?off:-off):lerp(-off,off,s/(n-1));out[s][0]=c.x+fx*o;out[s][1]=c.z+fz*o;out[s][2]=rad;}return n;}
function carPair(a,b){
  const dx=a.x-b.x,dz=a.z-b.z,rr=(a.m.l+b.m.l)*0.5+0.4;if(dx*dx+dz*dz>rr*rr)return;
  if(Math.abs(a.y-b.y)>1.6)return;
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

// ---------- drawing ----------
// parts attached to the body pitch and roll with it; the car being drawn sits in these (no closures per car per frame)
// (its rotation is worked out once per car: rotF is rotP with the sines and cosines kept)
let dX=0,dY=0,dZ=0,dH=0,dP=0,dR=0,fCr=1,fSr=0,fCp=1,fSp=0,fCy=1,fSy=0;
function setFrame(x,y,z,h,p,r){dX=x;dY=y;dZ=z;dH=h;dP=p;dR=r;fCr=Math.cos(r);fSr=Math.sin(r);fCp=Math.cos(p);fSp=Math.sin(p);fCy=Math.cos(h);fSy=Math.sin(h);}
function rotF(x,y,z){const x1=x*fCr-y*fSr,y1=x*fSr+y*fCr,y2=y1*fCp-z*fSp,z2=y1*fSp+z*fCp;RP[0]=x1*fCy+z2*fSy;RP[1]=y2;RP[2]=-x1*fSy+z2*fCy;return RP;}
function cB(lx,ly,lz,sx,sy,sz,cc,mat,pt=0,p1=0){const r=rotF(lx,ly,lz);BO.push(dX+r[0],dY+r[1],dZ+r[2],dH,sx,sy,sz,dP+pt,cc[0],cc[1],cc[2],mat,dR,p1);}
function cBx(lx,ly,lz,sx,sy,sz,cc,mat,pt,yo,rl){const r=rotF(lx,ly,lz);BO.push(dX+r[0],dY+r[1],dZ+r[2],dH+yo,sx,sy,sz,dP+pt,cc[0],cc[1],cc[2],mat,dR+rl,0);}
const DENTC=[0,0,0],TRIMC=[0,0,0];
function drawCar(c,near){
  const m=c.m,h=c.h,w=m.w,l=m.l,ht=m.h,yb=0.3,col=c.col,nt=ENV.nt;
  setFrame(c.x,c.y+c.hy,c.z,h,c.bp,c.br);
  const cs=fCy,sn=fSy;
  let dm=c.dm;if(dm&&!c.dead&&c.hp>=c.hpMax-1e-3)c.dm=dm=null;   // repaired
  const lit=!c.dead&&(c.driver||c===player.car),flashing=lit&&c.flashT>0,hl=(lit&&nt>0.25)||flashing?HEAD:HEADOFF,braking=lit&&(c.brk||c.brake>0.1||c.hb),tl=braking?TAILB:TAILD;
  const rev=lit&&(c.vfs||0)<-0.5,dead=c.dead;
  // broken lamps: front-left, front-right, rear-left, rear-right (left is local +x)
  const h0=dead||!!(dm&&dm.h0),h1=dead||!!(dm&&dm.h1),t0=dead||!!(dm&&dm.t0),t1=dead||!!(dm&&dm.t1);
  DENTC[0]=col[0]*0.62;DENTC[1]=col[1]*0.62;DENTC[2]=col[2]*0.62;TRIMC[0]=col[0]*0.82;TRIMC[1]=col[1]*0.82;TRIMC[2]=col[2]*0.82;
  const cF=dm?Math.min(1,dm.f*1.5):0,cR=dm?Math.min(1,dm.r*1.5):0;   // how far each end is caved in (shows early, saturates)
  let top=ht,cz=0,zFront=l/2,zBack=-l/2,lampY=0,tailY=0;
  const cm=CARM[c.mesh||c.model],MS_=cm&&cm.S;
  if(cm){
    // a lofted body (34_carmesh.js): one instance; dents, lamps and glass are worked out in the shader from carBits
    const B=carBits(c,dm,hl===HEAD,braking,rev);
    zFront=l/2-cF*0.36;zBack=-l/2+cR*0.32;cz=MS_.roofZ;top=MS_.roofY;
    cm.push(dX,dY,dZ,h,w,ht,l,dP,col[0],col[1],col[2],M.CAR,dR,B[0],B[1],B[2]);
    if(near&&!dead){if(!dm||dm.f<0.5)cB(0,MS_.noseY,zFront+0.02,0.46,0.12,0.02,PLATE,M.PLAIN);if(!dm||dm.r<0.5)cB(0,MS_.tailY,zBack-0.02,0.46,0.12,0.02,PLATE,M.PLAIN);}
    if(dm&&!dead){if(dm.bf===1)bumper(dm,1,yb+0.14,zFront-0.03,w*0.8,c);if(dm.bb===1)bumper(dm,-1,yb+0.14,zBack+0.03,w*0.8,c);}
    if(m.bed)drawModelExtras(c,dm,near,yb+m.bh,zBack,zFront,top);
    if(m.taxi)cB(0,top+0.1,cz,0.7,0.2,0.26,TAXIL,M.NLAMP);
    if(m.k==='bus'&&near)SIGNB(c,0,2.86,4.99-cF*0.36,1.9,0.42,'ad_fm');
    if(m.police){const on=(c.chase||c.siren)&&!dead,f=(G.simT*7+c.flash)%2<1;
      cB(0.33,top+0.07,cz,0.55,0.15,0.28,on&&f?POLR:POLRD,on&&f?M.EMIS:M.PLAIN);
      cB(-0.33,top+0.07,cz,0.55,0.15,0.28,on&&!f?POLB:POLBD,on&&!f?M.EMIS:M.PLAIN);
      if(on){const gx=f?0.33:-0.33,gc=f?POLR:POLB,r=rotF(gx,top+0.35,cz);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,4.5,4.5,4.5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}}
  }else if(m.k==='car'){
    const bh=m.bh,cab=m.cab,zr=cab[0],zf=cab[1],ws=cab[2],rs=cab[3],ch=ht-bh-yb,cw=w*0.86,tY=yb+bh;
    zFront=l/2-cF*Math.min(0.55,(l/2-zf)*0.38);zBack=-l/2+cR*Math.min(0.45,(zr+l/2)*0.42);
    const zb0=m.bed?zr-0.04:zBack;
    bodySlab(dm,yb+bh/2,bh,zb0,zFront,w,col,DENTC);
    trimSlab(dm,yb+bh*0.32,bh*0.2,Math.max(zb0,-l*0.49),Math.min(zFront,l*0.49),w+0.03,TRIMC);
    const roofL=zf-ws-(zr+rs);cz=(zf-ws+zr+rs)/2;
    const gone=dead,g0=gone||!!(dm&&dm.g0===2),g1=gone||!!(dm&&dm.g1===2);
    cB(0,tY+ch/2,cz,cw,ch,Math.max(0.2,roofL),col,M.GLASS);
    cB(0,tY+ch+0.03,cz,cw+0.04,0.07,Math.max(0.2,roofL)+0.06,col,M.PLAIN);
    // sloped glass as thick boxes whose outer face is the slope: the rest sinks into body and cabin, filling the side triangles
    const wl=Math.hypot(ws,ch),rl=Math.hypot(rs,ch),wt=ws*ch/wl,rt=rs*ch/rl;
    cB(0,tY+ch/2-ws/wl*wt/2,zf-ws/2-ch/wl*wt/2,cw,wt,wl,g0?GLASSX:col,g0?M.PLAIN:M.GLASS,Math.atan2(ch,ws));
    if(rs>0.05)cB(0,tY+ch/2-rs/rl*rt/2,zr+rs/2+ch/rl*rt/2,cw,rt,rl,g1?GLASSX:col,g1?M.PLAIN:M.GLASS,-Math.atan2(ch,rs));
    else cB(0,tY+ch/2,zr,cw,ch,0.08,g1?GLASSX:col,g1?M.PLAIN:M.GLASS);
    if(dm||dead)carGlassDamage(c,dm,near,tY,ch,cw,zf,ws,zr,rs,cz,roofL);
    if(cF>0.12)crumpleEnd(dm,1,zFront,zf,tY,yb,bh,w,col);
    if(cR>0.12&&!m.bed)crumpleEnd(dm,-1,zBack,zr,tY,yb,bh,w,col);
    bumper(dm,1,yb+0.14,zFront-0.03,w,c);bumper(dm,-1,yb+0.14,zBack+0.03,w,c);
    lampY=yb+bh*0.64;tailY=yb+bh*0.7;
    for(let s=-1;s<=1;s+=2){
      const hb=s>0?h0:h1,tb=s>0?t0:t1;
      cB(s*(w/2-0.32),lampY,zFront+0.01,0.44,0.15,0.06,hb?HEADX:hl,hb?M.PLAIN:M.EMIS);cB(s*(w/2-0.28),tailY,zBack-0.01,0.4,0.14,0.06,tb?TAILX:rev?HEAD:tl,tb?M.PLAIN:M.EMIS);
      if(near)cB(s*(cw/2+0.12),tY+0.12,zf-ws-0.1,0.18,0.12,0.1,col,M.PLAIN);}
    if(near){if(!dm||!dm.bf)cB(0,yb+0.3,zFront+0.02,0.5,0.14,0.03,PLATE,M.PLAIN);if(!dm||!dm.bb)cB(0,yb+0.3,zBack-0.02,0.5,0.14,0.03,PLATE,M.PLAIN);}
    top=tY+ch+0.07;
    if(m.spoiler){cB(0,tY+0.3,zBack+0.25,w*0.92,0.06,0.36,col,M.PLAIN);for(let s=-1;s<=1;s+=2)cB(s*0.6,tY+0.13,zBack+0.25,0.08,0.26,0.12,DARK,M.PLAIN);}
    if(m.bed||m.muscle)drawModelExtras(c,dm,near,tY,zBack,zFront,top);
    if(m.taxi)cB(0,top+0.13,cz,0.75,0.24,0.28,TAXIL,M.NLAMP);
    if(m.police){const on=(c.chase||c.siren)&&!dead,f=(G.simT*7+c.flash)%2<1;
      cB(0.33,top+0.09,cz,0.55,0.17,0.3,on&&f?POLR:POLRD,on&&f?M.EMIS:M.PLAIN);
      cB(-0.33,top+0.09,cz,0.55,0.17,0.3,on&&!f?POLB:POLBD,on&&!f?M.EMIS:M.PLAIN);
      for(let s=-1;s<=1;s+=2)cB(s*(w/2+0.005),yb+bh*0.55,0,0.02,0.2,l*0.72,BLUE,M.PLAIN);
      cB(0,yb+bh+0.005,zf+0.4,w*0.92,0.02,l*0.22,POLHOOD,M.PLAIN);
      if(on){const gx=f?0.33:-0.33,gc=f?POLR:POLB,r=rotF(gx,top+0.35,cz);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,4.5,4.5,4.5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}}
  }else if(m.k==='van'||m.k==='armored'){
    const bh=ht-yb;zFront=l/2-cF*0.45;zBack=-l/2+cR*0.4;
    bodySlab(dm,yb+bh/2,bh,zBack,zFront,w,col,DENTC);
    const gf=zFront-l*0.03,g0=dead||!!(dm&&dm.g0===2);
    cB(0,yb+bh*0.76,gf-l*0.11,w*1.01,bh*0.26,l*0.22,col,M.GLASS);
    if(m.k==='van')cB(0,yb+bh*0.76,-l*0.12,w*1.01,bh*0.2,l*0.42,col,M.GLASS);
    else{cB(0,yb+bh+0.06,0,w*0.7,0.12,l*0.5,mulC(col,0.8),M.PLAIN);cB(0,yb+bh*0.45,0,w*1.02,0.3,l*0.9,ARMBAND,M.PLAIN);}
    if(m.k==='van'&&(dm||dead))flatGlassDamage(dm,near,g0,dm?dm.g0:0,0,yb+bh*0.76,gf+0.006,w*0.9,bh*0.24,c);
    if(cF>0.12)crushFace(dm,1,zFront,yb+bh*0.3,bh*0.55,w,col);
    bumper(dm,1,yb+0.15,zFront-0.03,w,c);
    lampY=yb+0.6;tailY=yb+0.75;
    for(let s=-1;s<=1;s+=2){const hb=s>0?h0:h1,tb=s>0?t0:t1;
      cB(s*(w/2-0.3),lampY,zFront+0.01,0.42,0.16,0.06,hb?HEADX:hl,hb?M.PLAIN:M.EMIS);cB(s*(w/2-0.2),tailY,zBack-0.01,0.3,0.25,0.06,tb?TAILX:tl,tb?M.PLAIN:M.EMIS);}
  }else if(m.k==='truck'){
    zFront=l/2-cF*0.4;zBack=-l/2+cR*0.4;
    const cabZ=(l/2-2.2+zFront)/2,cabL=zFront-(l/2-2.2);
    cB(0,yb+1.1,cabZ,w,2.2,cabL,col,M.PLAIN);cB(0,yb+1.7,zFront-0.55,w*1.01,0.85,1.15,col,M.GLASS);
    const bz1=1.4,bz0=zBack+0.05;bodySlab(dm,yb+1.6,ht-yb-0.1,bz0,bz1,w*1.03,TRUCKBOX,TRUCKDENT);
    bumper(dm,1,yb+0.15,zFront-0.03,w,c);
    if(dm||dead)flatGlassDamage(dm,near,dead||!!(dm&&dm.g0===2),dm?dm.g0:0,0,yb+1.75,zFront+0.03,w*0.9,0.7,c);
    if(cF>0.12)crushFace(dm,1,zFront,yb+0.55,0.6,w,col);
    lampY=yb+0.55;tailY=yb+0.6;
    for(let s=-1;s<=1;s+=2){const hb=s>0?h0:h1,tb=s>0?t0:t1;
      cB(s*(w/2-0.3),lampY,zFront+0.01,0.42,0.16,0.06,hb?HEADX:hl,hb?M.PLAIN:M.EMIS);cB(s*(w/2-0.2),tailY,zBack-0.01,0.3,0.25,0.06,tb?TAILX:tl,tb?M.PLAIN:M.EMIS);}
  }else if(m.k==='bus'){
    const bh=ht-yb;zFront=l/2-cF*0.45;zBack=-l/2+cR*0.4;
    bodySlab(dm,yb+bh/2,bh,zBack,zFront,w,col,DENTC);cB(0,yb+bh*0.68,(zFront+zBack)/2,w*1.01,bh*0.36,(zFront-zBack)*0.94,col,M.GLASS);
    const g0=dead||!!(dm&&dm.g0===2);
    cB(0,yb+bh*0.62,zFront+0.005,w*0.92,bh*0.55,0.04,g0?GLASSX:col,g0?M.PLAIN:M.GLASS);cB(0,yb+bh+0.05,0,w*0.95,0.1,l*0.9,PLATE,M.PLAIN);
    cB(w/2+0.01,yb+bh*0.45,l*0.38-cF*0.45,0.02,bh*0.8,1.1,POLHOOD,M.PLAIN);
    if(dm&&!g0)flatGlassDamage(dm,near,false,dm.g0,0,yb+bh*0.62,zFront+0.03,w*0.88,bh*0.5,c);
    if(cF>0.12)crushFace(dm,1,zFront,yb+0.5,0.7,w,col);
    lampY=yb+0.55;tailY=yb+0.7;
    for(let s=-1;s<=1;s+=2){const hb=s>0?h0:h1,tb=s>0?t0:t1;
      cB(s*(w/2-0.35),lampY,zFront+0.01,0.45,0.18,0.06,hb?HEADX:hl,hb?M.PLAIN:M.EMIS);cB(s*(w/2-0.25),tailY,zBack-0.01,0.3,0.3,0.06,tb?TAILX:tl,tb?M.PLAIN:M.EMIS);}
    if(near)SIGNB(c,0,yb+bh*0.93,zFront+0.03,1.9,0.42,'ad_fm');
  }else if(m.scoot){
    drawScooter(c,h0,t0,hl,tl);
  }else{ // motorbike
    cB(0,0.62,0,0.18,0.18,1.5,DARK,M.PLAIN);cB(0,0.86,0.25,0.42,0.3,0.62,col,M.PLAIN);cB(0,0.88,-0.35,0.34,0.14,0.62,TIRE,M.PLAIN);
    cB(0,1.12,0.72,0.66,0.05,0.05,DARK,M.PLAIN);cB(0,0.98,0.86,0.2,0.16,0.12,h0?HEADX:hl,h0?M.PLAIN:M.EMIS);cB(0,0.78,-0.9,0.16,0.1,0.06,t0?TAILX:tl,t0?M.PLAIN:M.EMIS);
  }
  if(dm&&near&&dm.nh)bulletHoles(dm,m);
  // wheels (do not tilt with the body)
  const st=c.steer*0.45;
  if(m.scoot){wheel(c,0,0.62,st,0.24,0.1,near,cs,sn);wheel(c,0,-0.6,0,0.24,0.12,near,cs,sn);}
  else if(m.k==='moto'){wheel(c,0,0.72,st,0.32,0.14,near,cs,sn);wheel(c,0,-0.72,0,0.32,0.16,near,cs,sn);}
  else if(MS_){const zs=MS_.wzs,r=MS_.r,tw=MS_.tw||0.3;
    for(let i=0;i<zs.length;i++)for(let s=-1;s<=1;s+=2)wheel(c,s*MS_.wx[i],zs[i],i?0:st,r,i?MS_.twr||tw:tw,near,cs,sn);}
  else{const wz=l/2-(l>8?1.6:l>6?1.15:0.8),wx=w/2-0.13,r=m.k==='truck'||m.k==='bus'||m.k==='armored'?0.45:m.bed?0.37:0.33,rw=m.muscle?0.38:0.3;
    for(let s=-1;s<=1;s+=2){wheel(c,s*wx,wz,st,r,0.3,near,cs,sn);wheel(c,s*(wx+(rw-0.3)*0.5),-wz,0,r,rw,near,cs,sn);if(l>6)wheel(c,s*wx,-wz+1.35,0,r,0.3,near,cs,sn);}}
  BA.push(dX,c.y+0.05,dZ,h,w+0.4,0.02,l+0.4,0,0.28,0,0,M.SHADOW);
  // head-lamp beam and glows: only from lamps that still work
  const moto=m.k==='moto',nh=moto?(h0?0:2):(h0?0:1)+(h1?0:1);
  if(lit&&(nt>0.25||flashing)&&!c.air&&nh>0){const k=Math.max(nt,flashing?0.6:0)*nh/2;
    if(nt>0.25)BG.push(dX+sn*(l/2+7.4),c.y+0.05,dZ+cs*(l/2+7.4),h,5.6*(nh>1?1:0.7),0.02,14.8,0,0.5*k,0.44*k,0.33*k,M.CONE);
    if(near)for(let s=-1;s<=1;s+=2){if(moto?s<0:(s>0?h0:h1))continue;const r=rotF(moto?0:s*(w/2-0.32),moto?(m.scoot?1.09:0.98):yb+0.4,moto?zFront-(m.scoot?0.25:0.05):zFront+0.15);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,0.9,0.9,0.9,0,0.9*k,0.85*k,0.7*k,M.GLOW);}}
  if(braking&&nt>0.2&&near)for(let s=-1;s<=1;s+=2){if(moto?s<0||t0:(s>0?t0:t1))continue;const r=rotF(moto?0:s*(w/2-0.28),moto?(m.scoot?0.58:0.78):yb+0.5,zBack-(moto?0.02:0.15));BG.push(dX+r[0],dY+r[1],dZ+r[2],0,0.8,0.8,0.8,0,0.9*nt,0.1*nt,0.05*nt,M.GLOW);}
}
// a wheel mesh (34_carmesh.js): the tyre and rim spin about the axle (pitch); the far ones have fewer sides and a plain rim
function wheel(c,lx,lz,steer,r,tw,near,cs,sn){const yw=c.h-steer,x=c.x+lx*cs+lz*sn,z=c.z-lx*sn+lz*cs,y=c.y+r;
  (near?WHEELN:WHEELF).push(x,y,z,yw,tw,r*2,r*2,c.spin,0,0,0,M.CAR,0,0,c.dead?524288:0,0);}
function SIGNB(c,lx,ly,lz,w,h,key){const r=rotP(lx,ly,lz,c.h,c.bp,c.br);BO.push(c.x+r[0],c.y+c.hy+r[1],c.z+r[2],c.h,w,h,0.04,c.bp,0.2,0.2,0.2,M.SIGN,c.br,ATLAS.cells[key]);}
