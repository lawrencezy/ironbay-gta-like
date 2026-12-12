// ================= people: pedestrians, the player, animation =================
const peds=[];
const SKIN=[0xf1c9a5,0xe0ac69,0xc68642,0x8d5524,0xffdbac,0xd4a373].map(C3);
const HAIR=[0x1b1b1b,0x1b1b1b,0x3b2a1e,0x6b4a2b,0xa67b4a,0xd9c27a,0x888888].map(C3);
const SHIRT=[0xe74c3c,0x3498db,0xf1c40f,0xecf0f1,0x2ecc71,0x9b59b6,0x34495e,0xe67e22,0x1abc9c,0xff7aa8,0x2c3e50,0xf5f0e6].map(C3);
const PANTS=[0x2c3e50,0x34495e,0x1f2a36,0x5d4037,0x7f8c8d,0x0d0d0d,0x3b5b8c,0xc8b89a].map(C3);
const GUNC=C3(0x15161a);
const SHOE=[0x1a1a1a,0xf0f0f0,0x5a3a22,0x2a2a33].map(C3);
function areaPos(a,s){const w=a.x1-a.x0,d=a.z1-a.z0,per=2*(w+d);s=((s%per)+per)%per;
  if(s<w)return [a.x0+s,a.z0,0];s-=w;if(s<d)return [a.x1,a.z0+s,1];s-=d;if(s<w)return [a.x1-s,a.z1,2];s-=w;return [a.x0,a.z1-s,3];}
const SIDEH=[HPI,0,-HPI,PI];
function nearestOnArea(a,x,z){const w=a.x1-a.x0,d=a.z1-a.z0;
  const cx=clamp(x,a.x0,a.x1),cz=clamp(z,a.z0,a.z1);const dl=cx-a.x0,dr=a.x1-cx,dt=cz-a.z0,db=a.z1-cz,mn=Math.min(dl,dr,dt,db);
  if(mn===dt)return [cx-a.x0,cx,a.z0];if(mn===dr)return [w+(cz-a.z0),a.x1,cz];if(mn===db)return [w+d+(a.x1-cx),cx,a.z1];return [2*w+d+(a.z1-cz),a.x0,cz];}
function dressUp(p){
  p.skin=pick(SKIN);p.hair=pick(HAIR);p.shirt=pick(SHIRT);p.pants=pick(PANTS);p.shoe=pick(SHOE);
  p.fem=rnd()<0.5;p.hs=p.fem?pick([1,1,2,2,0]):pick([0,0,0,3,4]);p.skirt=p.fem&&rnd()<0.35;p.jk=rnd()<0.3?pick(SHIRT):null;p.cap=pick([0xd9483b,0x1d4fa3,0x141414,0xf2c230].map(C3));
  p.sc=(p.fem?0.93:0.98)+rnd()*0.1;p.phone=rnd()<0.25;
}
class Ped{
  constructor(area,s){this.area=area;this.s=s;this.dir=rnd()<0.5?1:-1;this.spd=1.05+rnd()*0.65;this.state='walk';dressUp(this);
    this.ph=rnd()*TAU;this.amp=0.5;this.run=0;
    const p=areaPos(area,s);this.x=p[0];this.z=p[1];this.h=SIDEH[p[2]]+(this.dir<0?PI:0);this.y=ground(this.x,this.z);
    this.yo=0;this.vx=0;this.vz=0;this.vy=0;this.bp=0;this.bpT=0;this.t=0;this.fx=0;this.fz=0;this.hitCd=0;this.look=0;}
}
const player={x:0,z:0,y:0.15,h:0,vx:0,vz:0,vy:0,ph:0,amp:0,run:0,bp:0,bpT:0,yo:0,hp:100,car:null,state:'foot',sc:1,hurtT:0,air:false,
  skin:C3(0xe0ac69),hair:C3(0x161616),shirt:C3(0xd9482b),pants:C3(0x2a2f38),shoe:C3(0xf0f0f0),hs:0,jk:C3(0xd9482b),tee:true,fem:false,skirt:false,phone:false};
function knock(p,c,isPlayer){
  const sp=c.spd;p.state='down';p.t=isPlayer?1.6:3+rnd()*1.5;
  p.vx=c.vx*0.75+(rnd()-0.5)*2;p.vz=c.vz*0.75+(rnd()-0.5)*2;p.vy=2+sp*0.12;p.yo=Math.max(p.yo||0,0.05);
  p.h=Math.atan2(-c.vx,-c.vz);p.bpT=-HPI;p.hitCd=1;
}
function pedUpdate(p,dt){
  if(p.hitCd>0)p.hitCd-=dt;
  switch(p.state){
    case 'walk':{p.s+=p.dir*p.spd*dt;const q=areaPos(p.area,p.s);const h=SIDEH[q[2]]+(p.dir<0?PI:0);
      p.h+=angDiff(p.h,h)*Math.min(1,dt*8);p.x=q[0];p.z=q[1];p.ph+=p.spd*dt*4.2;p.amp=0.5;p.run=0;
      if(rnd()<dt*0.04){p.state='idle';p.t=1.5+rnd()*4;}break;}
    case 'idle':p.amp*=0.9;p.t-=dt;p.look=Math.sin(G.simT*0.7+p.s)*0.5;if(p.t<=0){p.state='walk';p.look=0;}break;
    case 'wait':p.amp*=0.9;p.look=Math.sin(G.simT*0.9+p.s)*0.6;break;
    case 'flee':{p.t-=dt;const sp=5.4;p.x+=p.fx*sp*dt;p.z+=p.fz*sp*dt;p.h=Math.atan2(p.fx,p.fz);p.ph+=sp*dt*2.9;p.amp=0.95;p.run=1;pushOut(p,0.35);
      if(p.t<=0)p.state='ret';break;}
    case 'ret':{const q=nearestOnArea(p.area,p.x,p.z),dx=q[1]-p.x,dz=q[2]-p.z,d=Math.hypot(dx,dz);
      if(d<0.3){p.s=q[0];p.state='walk';break;}
      const sp=1.8;p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;p.h=Math.atan2(dx,dz);p.ph+=sp*dt*4;p.amp=0.6;p.run=0;pushOut(p,0.35);break;}
    case 'down':{p.vy-=18*dt;p.yo+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;
      if(p.yo<=0){p.yo=0;p.vy=0;const f=Math.exp(-5*dt);p.vx*=f;p.vz*=f;}
      p.bp+=(p.bpT-p.bp)*Math.min(1,dt*9);pushOut(p,0.3);p.t-=dt;if(p.t<=0){p.state='getup';p.t=0.6;}break;}
    case 'fight':fightUpdate(p,dt);break;
    case 'board':boardUpdate(p,dt);break;
    case 'escape':escapeUpdate(p,dt);break;
    case 'getup':p.bp*=Math.exp(-8*dt);p.t-=dt;if(p.t<=0&&(p.team||p.boss)){p.bp=0;p.state=p.boss?'escape':'fight';break;}if(p.t<=0){p.bp=0;p.state='flee';p.t=2.5;const a=rnd()*TAU;p.fx=Math.sin(a);p.fz=Math.cos(a);}break;
  }
  p.y=ground(p.x,p.z)+(p.yo||0);
}
function scare(p,ax,az,vx,vz){
  if(p.team||p.boss)return;
  if(p.state==='down'||p.state==='getup'||p.state==='wait'||p.state==='flee')return;
  const v=Math.hypot(vx,vz)||1;let px=-vz/v,pz=vx/v;if((p.x-ax)*px+(p.z-az)*pz<0){px=-px;pz=-pz;}
  p.fx=px;p.fz=pz;p.state='flee';p.t=1.2+rnd()*0.8;
}
// ---- drawing ----
function drawPed(p,seat){
  const k=p.sc||1,bp=(p.bp||0)+(p.run||0)*0.16*(p.amp||0),cb=Math.cos(bp),sb=Math.sin(bp),h=p.h,cs=Math.cos(h),sn=Math.sin(h);
  const bob=Math.abs(Math.sin(p.ph))*0.045*(p.amp||0);
  const X=p.x,Y=p.y+0.16*Math.abs(Math.sin(p.bp||0))+bob-(seat?0.25:0),Z=p.z,rl=seat?seat.roll:0;
  // part centre in body space -> world; body pitch about the feet, then yaw
  const part=(lx,ly,lz,sx,sy,sz,cc,pt)=>{lx*=k;ly*=k;lz*=k;
    if(rl){const c2=Math.cos(rl),s2=Math.sin(rl),x2=lx*c2-ly*s2;ly=lx*s2+ly*c2;lx=x2;}
    const y2=ly*cb-lz*sb,z2=ly*sb+lz*cb;BO.push(X+lx*cs+z2*sn,Y+y2,Z-lx*sn+z2*cs,h,sx*k,sy*k,sz*k,pt+bp,cc[0],cc[1],cc[2],M.PLAIN,rl);};
  const sw=Math.sin(p.ph)*(p.amp||0),run=p.run||0;
  // legs + shoes
  for(const s of [-1,1]){let a=sw*s*(1+run*0.4);if(seat)a=-1.25;
    const cy=0.88-0.42*Math.cos(a),cz=-0.42*Math.sin(a);part(0.12*s,cy,cz,0.2,0.84,0.22,p.skirt?p.skin:p.pants,a);
    part(0.12*s,0.88-0.82*Math.cos(a)-0.06*Math.sin(a),-0.82*Math.sin(a)+0.06*Math.cos(a),0.21,0.1,0.32,p.shoe||SHOE[0],a);}
  if(p.skirt)part(0,0.78,0,0.52,0.36,0.34,p.pants,0);
  // torso
  const tc=p.jk||p.shirt;part(0,1.17,0,0.5,0.62,0.28,tc,0);
  if(p.jk&&p.tee!==false)part(0,1.2,0.142,0.2,0.5,0.02,p.shirt===p.jk?C3(0xf4f4f0):p.shirt,0);
  // arms + hands
  for(const s of [-1,1]){let a=-sw*s*0.85*(1+run*0.5);if(seat)a=-1.0;
    const phone=p.phone&&(p.state==='idle'||p.state==='wait')&&s===1;if(phone)a=-2.3;
    if(s===-1&&p.punchT>0)a=-1.65*Math.sin(clamp(1-p.punchT/0.34,0,1)*PI);
    const gun=s===-1&&!seat&&(p.gunOut||(p===player&&p.aimT>0&&G.wi!=='fist'));if(gun)a=-1.5;
    part(0.33*s,1.44-0.27*Math.cos(a),-0.27*Math.sin(a),0.14,0.54,0.16,tc,a);
    part(0.33*s,1.44-0.6*Math.cos(a),-0.6*Math.sin(a),0.12,0.13,0.13,p.skin,a);
    if(phone)part(0.3,1.44-0.66*Math.cos(a),-0.66*Math.sin(a),0.05,0.16,0.09,C3(0x111111),a);
    if(gun)part(0.33*s,1.44-0.74*Math.cos(a),-0.74*Math.sin(a),0.07,0.3,0.13,GUNC,a);}
  // head + hair
  const lk=p.look||0,hy=1.64;
  part(0,hy,0,0.27,0.29,0.27,p.skin,0);
  const hc=p.hair;
  if(p.hs===0)part(0,1.8,-0.02,0.29,0.08,0.3,hc,0);
  else if(p.hs===1){part(0,1.8,-0.02,0.3,0.09,0.31,hc,0);part(0,1.6,-0.15,0.3,0.42,0.06,hc,0);}
  else if(p.hs===2){part(0,1.8,-0.02,0.3,0.09,0.31,hc,0);part(0,1.66,-0.2,0.1,0.22,0.1,hc,0);}
  else if(p.hs===4){part(0,1.82,0,0.3,0.08,0.31,p.cap,0);part(0,1.79,0.2,0.28,0.03,0.16,p.cap,0);}
  if(!seat)BA.push(X,ground(X,Z)+0.04,Z,0,0.85,0.02,0.85,0,0.3,0,0,M.SHADOW);
}
