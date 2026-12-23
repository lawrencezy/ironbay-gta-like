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
  p.sc=(p.fem?0.93:0.98)+rnd()*0.1;p.phone=rnd()<0.25;p.ss=!p.jk&&rnd()<0.45;p.pack=rnd()<0.2?pick(PACKS):null;
}
class Ped{
  constructor(area,s){this.area=area;this.s=s;this.dir=rnd()<0.5?1:-1;this.spd=1.05+rnd()*0.65;this.state='walk';dressUp(this);
    this.ph=rnd()*TAU;this.amp=0.5;this.run=0;
    const p=areaPos(area,s);this.x=p[0];this.z=p[1];this.h=SIDEH[p[2]]+(this.dir<0?PI:0);this.y=ground(this.x,this.z);
    this.yo=0;this.vx=0;this.vz=0;this.vy=0;this.bp=0;this.bpT=0;this.t=0;this.fx=0;this.fz=0;this.hitCd=0;this.look=0;}
}
const player={x:0,z:0,y:0.15,h:0,vx:0,vz:0,vy:0,ph:0,amp:0,run:0,bp:0,bpT:0,yo:0,hp:100,car:null,state:'foot',sc:1,hurtT:0,air:false,
  skin:C3(0xe0ac69),hair:C3(0x161616),shirt:C3(0xd9482b),pants:C3(0x2a2f38),shoe:C3(0xf0f0f0),hs:0,jk:C3(0xd9482b),tee:true,fem:false,skirt:false,phone:false,pack:C3(0x3b4a3a)};
function knock(p,c,isPlayer){
  const sp=c.spd;p.state='down';p.t=isPlayer?1.6:3+rnd()*1.5;
  p.vx=c.vx*0.75+(rnd()-0.5)*2;p.vz=c.vz*0.75+(rnd()-0.5)*2;p.vy=2+sp*0.12;p.yo=Math.max(p.yo||0,0.05);
  p.h=Math.atan2(-c.vx,-c.vz);p.bpT=-HPI;p.hitCd=1;
}
function pedUpdate(p,dt){
  if(p.hitCd>0)p.hitCd-=dt;
  switch(p.state){
    case 'walk':{p.s+=p.dir*p.spd*dt;const q=areaPos(p.area,p.s);const h=SIDEH[q[2]]+(p.dir<0?PI:0);
      p.h+=angDiff(p.h,h)*Math.min(1,dt*8);p.x=q[0];p.z=q[1];p.ph+=p.spd*dt*(p.jog?2.8:4.2);p.amp=p.jog?0.95:p.gait||0.5;p.run=p.jog?1:0;
      if(!p.jog&&rnd()<dt*0.04){p.state='idle';p.t=1.5+rnd()*4;}break;}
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
    default:lifeState(p,dt); // the city's own states (36_life.js): chat, bus, sit, cower, film, gawk, browse, dance, mwalk, vend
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
const PHONEC=C3(0x111111),TEEW=C3(0xf4f4f0),UMBS=C3(0x2a2b30),CANEC=C3(0x6a4a2c),SEAT0={roll:0},EYEC=C3(0x17171b),MOUTHC=C3(0x6e2a26),STRAPC=C3(0x1c1e22),PACKS=[0x3b4a3a,0x2b3a5c,0x5a2f2f,0x3a3a3e,0xb58a3c].map(C3);
// rounded parts for people near the camera: limbs and bodies, and a rounder shape for heads and hair
const PBODY=meshBatch(geoRBox(0.2).mesh(),1500),PHEAD=meshBatch(geoRBox(0.34).mesh(),260);
// life poses (set by pedPose for the city's own people): elbow and hand of the right arm (0..5) and the left arm (6..11), body space
const ARM=new Float32Array(12),POSE={m:0,phone:0,umb:null,cane:0,nod:0,lk:0};
function armSet(o,s,ex,ey,ez,hx,hy,hz){ARM[o]=ex*s;ARM[o+1]=ey;ARM[o+2]=ez;ARM[o+3]=hx*s;ARM[o+4]=hy;ARM[o+5]=hz;}
const armL=(ex,ey,ez,hx,hy,hz)=>{armSet(6,1,ex,ey,ez,hx,hy,hz);POSE.m|=2;},armR=(ex,ey,ez,hx,hy,hz)=>{armSet(0,-1,ex,ey,ez,hx,hy,hz);POSE.m|=1;};
function standStyle(p,free){ // free: bit 1 right arm free, bit 2 left arm free
  const sy=p.sty|0;
  if(sy===1&&free===3){armL(0.37,1.12,0.12,-0.1,1.2,0.22);armR(0.37,1.1,0.12,-0.1,1.17,0.24);}
  else if(sy===2){if(free&2)armL(0.5,1.2,-0.02,0.29,0.98,0.03);if(free&1)armR(0.5,1.2,-0.02,0.29,0.98,0.03);}
  else if(sy===3&&free===3){armL(0.37,1.12,-0.12,0.09,0.98,-0.22);armR(0.37,1.12,-0.12,0.09,0.96,-0.23);}
}
function pedPose(p,st){
  POSE.m=0;POSE.phone=0;POSE.umb=null;POSE.cane=0;POSE.nod=0;POSE.lk=0;
  const t=G.simT,ph=p.ph||0,sw=Math.sin(ph)*(p.amp||0);
  if(st==='down'||st==='getup'||st==='sit'&&!p.eat)return;
  if(st==='sit'){const e=0.5+0.5*Math.sin(t*1.7+(p.tmp||0)*9);armR(0.36,1.1,0.24,0.14,1.12+0.38*e,0.42-0.18*e);return;}
  if(st==='cower'){armL(0.42,1.7,0.22,0.12,1.86,0.08);armR(0.42,1.7,0.22,0.12,1.86,0.08);POSE.nod=0.45;return;}
  // umbrella in the rain (right hand), or a hand over the head; a walking stick
  const wet=G.rainK>0.25+0.25*(p.tmp||0)&&st!=='dance'&&st!=='vend';
  if(wet&&p.umbC){armR(0.36,1.14,0.1,0.18,1.3,0.32);POSE.umb=p.umbC;}
  else if(p.cane&&(st==='walk'||st==='idle')){armR(0.36,1.12,0.06,0.3,0.93,0.27);POSE.cane=1;}
  const run=(p.run||0)>0.5;
  if(run){for(const s of [-1,1]){if(s<0&&POSE.m&1)continue;const a=-sw*s*1.25,ex=0.36,ey=1.44-0.28*Math.cos(a),ez=-0.28*Math.sin(a);
    armSet(s<0?0:6,s,ex,ey,ez,ex-0.07,ey+0.12+0.05*Math.sin(a),ez+0.24);POSE.m|=s<0?1:2;}
    if(wet&&!p.umbC&&!(POSE.m&2))armL(0.4,1.62,0.18,0.12,1.88,0.05);return;}
  switch(st){
    case 'film':if(p.call){armL(0.47,1.4,0.16,0.2,1.64,0.06);POSE.phone=3;}else{armL(0.36,1.37,0.27,0.15,1.56,0.5);POSE.phone=2;POSE.nod=-0.05;}break;
    case 'chat':if(p.ges>0){const g=p.gph||0,k=p.ges;armL(0.42,1.14,0.16,0.24+0.09*Math.sin(g)*k,1.16+0.14*Math.max(0,Math.sin(g*1.7))*k,0.44);
        if(!(POSE.m&1))armR(0.42,1.14,0.16,0.24+0.09*Math.sin(g+2)*k,1.12+0.12*Math.max(0,Math.sin(g*1.3+1))*k,0.4);}
      else if(p.phone&&p.sty===0){armL(0.36,1.18,0.08,0.18,1.2,0.34);POSE.phone=1;POSE.nod=0.4;}
      else standStyle(p,POSE.m&1?2:3);
      POSE.nod+=p.nod||0;break;
    case 'dance':{const b=G.simT*2.2+(p.dph||0),u=Math.sin(b),v=Math.cos(b*0.5);
      armL(0.52,1.42+0.12*u,0.06,0.62,1.58+0.32*u,0.12+0.22*v);armR(0.52,1.42-0.12*u,0.06,0.62,1.58-0.32*u,0.12-0.22*v);POSE.lk=0.25*v;break;}
    case 'vend':{const b=t*3.1+(p.tmp||0)*7;armL(0.36,1.16,0.2,0.2,1.05,0.46+0.05*Math.sin(b));armR(0.36,1.16,0.2,0.2,1.07+0.06*Math.max(0,Math.sin(b*1.3)),0.44);POSE.nod=0.3;break;}
    case 'gawk':if(p.sty===3||p.sty===1)standStyle(p,POSE.m&1?2:3);else if(p.sty===2)standStyle(p,POSE.m&1?2:3);break;
    default:
      if(p.phone&&(st==='bus'||st==='browse'||st==='idle'||st==='mwalk'&&p.phw||st==='walk'&&p.phw)){armL(0.36,1.18,0.08,0.18,1.2,0.34);POSE.phone=1;POSE.nod=0.4;}
      else if(st==='walk'||st==='mwalk'||st==='ret'){if(p.old&&!POSE.cane&&!(POSE.m&1))standStyle({sty:3},3);}
      else standStyle(p,POSE.m&1?2:3);
  }
  if(wet&&!p.umbC&&!(POSE.m&2)&&st!=='chat')armL(0.4,1.62,0.18,0.12,1.88,0.05);
}
function drawPed(p,seat){
  const st=p.state;if(!seat&&st==='sit')seat=SEAT0;
  const civ=!!p.lf&&!p.team&&!p.boss&&!p.mission,lying=st==='down'||st==='getup';
  if(civ)pedPose(p,st);else{POSE.m=0;POSE.phone=0;POSE.umb=null;POSE.cane=0;POSE.nod=0;POSE.lk=0;}
  const cr=st==='cower'?clamp(p.crk||0,0,1):0,drop=cr*0.4,lean=lying?0:(p.lean||0)+cr*0.42,cl=Math.cos(lean),sl=Math.sin(lean);
  const k=p.sc||1,bp=(p.bp||0)+(p.run||0)*0.16*(p.amp||0),cb=Math.cos(bp),sb=Math.sin(bp),h=p.h,cs=Math.cos(h),sn=Math.sin(h);
  const bob=Math.abs(Math.sin(p.ph))*0.045*(p.amp||0);
  const X=p.x,Y=p.y+0.16*Math.abs(Math.sin(p.bp||0))+bob-(seat?(st==='sit'?0.32:0.25):0)+(p.hop||0),Z=p.z,rl=seat?seat.roll:0;
  // part centre in body space -> world: the upper body drops and leans about the hips, then body pitch about the feet, then yaw
  // near the camera the parts are rounded meshes (PBODY, PHEAD below), far away plain cubes
  const dxc=X-cam.x,dzc=Z-cam.z,nearP=dxc*dxc+dzc*dzc<2100,BB=nearP?PBODY:BO,BH=nearP?PHEAD:BO;
  const hf=p.hitT!=null&&p!==player?clamp(1.25-(G.simT-p.hitT)/(p.hitF||0.09),0,1):0;   // white for a moment when a bullet lands
  const part=(lx,ly,lz,sx,sy,sz,cc,pt,r2=0,yo=0,B=BB)=>{
    if(hf>0)cc=[lerp(cc[0],2.4,hf),lerp(cc[1],2.3,hf),lerp(cc[2],2.1,hf)];
    if((lean||drop)&&ly>0.83){const dy=ly-0.88;ly=0.88-drop+dy*cl-lz*sl;lz=dy*sl+lz*cl;pt+=lean;}
    lx*=k;ly*=k;lz*=k;
    if(rl){const c2=Math.cos(rl),s2=Math.sin(rl),x2=lx*c2-ly*s2;ly=lx*s2+ly*c2;lx=x2;}
    const y2=ly*cb-lz*sb,z2=ly*sb+lz*cb;B.push(X+lx*cs+z2*sn,Y+y2,Z-lx*sn+z2*cs,h+yo,sx*k,sy*k,sz*k,pt+bp,cc[0],cc[1],cc[2],M.SOFT,rl+r2);};
  // a box from point a to point b (body space)
  const limb=(ax,ay,az,bx,by,bz,w,d,cc)=>{const ux=bx-ax,uy=by-ay,uz=bz-az,L=Math.hypot(ux,uy,uz)||1e-4;
    part((ax+bx)/2,(ay+by)/2,(az+bz)/2,w,L,d,cc,Math.atan2(-uz,-uy),Math.asin(clamp(ux/L,-1,1)));};
  const sw=Math.sin(p.ph)*(p.amp||0),run=p.run||0,lc=p.skirt?p.skin:p.pants;
  // legs + shoes
  if(cr>0.01){for(const s of [-1,1]){const hy=0.88-drop,kx=(0.12+0.04*cr)*s,ky=0.46+0.04*cr,kz=0.34*cr,fz=0.12*cr;
      limb(0.12*s,hy,0,kx,ky,kz,0.2,0.22,lc);limb(kx,ky,kz,0.13*s,0.1,fz,0.19,0.21,lc);part(0.13*s,0.05,fz+0.06,0.21,0.1,0.32,p.shoe||SHOE[0],0);}
    if(p.skirt)part(0,0.78-drop,0.1*cr,0.52,0.36,0.34,p.pants,0);}
  else{const am=p.amp||0,fast=run>0.5;   // thigh and shin: the knee bends as the leg swings forward; sitting, the shins hang down
    for(const s of [-1,1]){const u=p.ph+(s>0?0:PI),a=seat?-1.38:Math.sin(u)*am*(fast?1.15:0.95),kb=seat?1.3:((fast?0.2:0.04)+(fast?1.05:0.8)*Math.max(0,-Math.cos(u)))*am,
      kx=0.12*s,ky=0.88-0.44*Math.cos(a),kz=-0.44*Math.sin(a),fy=ky-0.44*Math.cos(a+kb),fz=kz-0.44*Math.sin(a+kb);
      limb(kx,0.9,0,kx,ky,kz,0.2,0.22,p.jog?p.pants:lc);limb(kx,ky+0.02,kz,kx,fy,fz,0.18,0.2,p.jog?p.skin:lc);
      part(kx,fy-0.02,fz+0.06,0.21,0.11,0.33,p.shoe||SHOE[0],a+kb);}
    if(p.skirt)part(0,0.78,0,0.52,0.36,0.34,p.pants,0);}
  // torso
  const br=!seat&&(p.amp||0)<0.08?Math.sin(G.simT*2.1+p.sc*53)*0.011:0;   // standing still, the chest rises and falls a little
  const tc=p.jk||p.shirt;part(0,1.25+br*0.5,0,0.5+br,0.5+br,0.29+br,tc,0);part(0,0.95,0,0.43,0.24,0.25,p.pants,0);
  if(p.jk&&p.tee!==false)part(0,1.25,0.142,0.18,0.44,0.02,p.shirt===p.jk?TEEW:p.shirt,0,0,0,BO);
  // backpack (Aya always has one, about one walker in five): a rounded pack with a top flap and pocket, straps over the shoulders
  if(p.pack&&!seat){const pc=p.pack;part(0,1.24,-0.235,0.42,0.5,0.19,pc,0);part(0,1.45,-0.24,0.43,0.1,0.21,pc,0);part(0,1.1,-0.34,0.3,0.18,0.06,pc,0);
    for(const s of [-1,1]){part(0.13*s,1.25,0.152,0.07,0.46,0.025,STRAPC,0,0,0,BO);part(0.13*s,1.505,-0.02,0.075,0.03,0.33,STRAPC,0,0,0,BO);}}
  // arms + hands
  for(const s of [-1,1]){
    if(POSE.m&(s<0?1:2)){const o=s<0?0:6;limb(0.33*s,1.44,0,ARM[o],ARM[o+1],ARM[o+2],0.14,0.16,tc);limb(ARM[o],ARM[o+1],ARM[o+2],ARM[o+3],ARM[o+4],ARM[o+5],0.13,0.15,p.ss?p.skin:tc);
      part(ARM[o+3],ARM[o+4],ARM[o+5],0.135,0.15,0.14,p.skin,0);continue;}
    let a=-sw*s*0.85*(1+run*0.5);if(seat)a=-1.0;
    const phone=!civ&&p.phone&&(p.state==='idle'||p.state==='wait')&&s===1;if(phone)a=-2.3;
    if(s===-1&&p.punchT>0)a=-1.65*Math.sin(clamp(1-p.punchT/0.34,0,1)*PI);
    const gun=s===-1&&!seat&&(p.gunOut||(p===player&&p.aimT>0&&G.wi!=='fist'));if(gun)a=-1.5;if(s===-1&&p===player&&!seat)a=armsArm(a);
    // upper arm and forearm: a little bend at the elbow, more when running; straight when pointing, punching or holding a phone
    const eb=phone||gun||(s===-1&&p.punchT>0)?0:seat?0.55:0.14+0.5*run*(p.amp||0),a2=a-eb,ex=0.33*s,ey=1.44-0.27*Math.cos(a),ez=-0.27*Math.sin(a),hy2=ey-0.27*Math.cos(a2),hz2=ez-0.27*Math.sin(a2);
    limb(ex,1.46,0,ex,ey,ez,0.14,0.16,tc);limb(ex,ey+0.015,ez,ex,hy2,hz2,0.13,0.15,p.ss?p.skin:tc);
    part(ex,hy2-0.065*Math.cos(a2),hz2-0.065*Math.sin(a2),0.135,0.15,0.14,p.skin,a2);
    if(phone)part(0.3,1.44-0.66*Math.cos(a),-0.66*Math.sin(a),0.05,0.16,0.09,PHONEC,a);
    if(s===-1&&!seat&&(gun||p===player))armsModel(p,part,a,gun);}
  // things in hand: phone, umbrella, walking stick
  if(POSE.phone){const hx=ARM[9],hy=ARM[10],hz=ARM[11];
    if(POSE.phone===1)part(hx-0.02,hy+0.05,hz+0.03,0.09,0.02,0.16,PHONEC,-0.5);
    else if(POSE.phone===2)part(hx-0.02,hy+0.07,hz+0.04,0.17,0.09,0.02,PHONEC,0);
    else part(hx-0.05,hy+0.02,hz,0.02,0.15,0.08,PHONEC,0);
    if(ENV.nt>0.3&&POSE.phone>1)BG.push(X+(hx*cs+hz*sn)*k,Y+(hy+0.07-drop)*k,Z+(-hx*sn+hz*cs)*k,0,0.3,0.3,0.3,0,0.25,0.3,0.4,M.GLOW);}
  if(POSE.umb){const c=POSE.umb,hx=ARM[3],hy=ARM[4],hz=ARM[5],ux=-0.08,uy=2.16,uz=0.1;
    limb(hx,hy-0.1,hz,ux,uy,uz,0.035,0.035,UMBS);
    part(ux,uy,uz,1.14,0.06,1.14,c,0);part(ux,uy+0.03,uz,1.12,0.06,1.12,c,0,0,0.785);part(ux,uy+0.1,uz,0.4,0.1,0.4,c,0);part(ux,uy+0.2,uz,0.04,0.14,0.04,UMBS,0);}
  if(POSE.cane){const f=Math.sin(p.ph)*0.12;limb(ARM[3],ARM[4]+0.05,ARM[5],-0.32,0.02,0.36+f,0.045,0.045,CANEC);}
  // head + hair: nod, then turn
  const lk=(st==='flee'||st==='ret'||lying||st==='board'||st==='escape')?0:(p.look||0)+POSE.lk,nod=POSE.nod,hy=1.64+br;
  const cl2=Math.cos(lk),sl2=Math.sin(lk),cn=Math.cos(nod),snd=Math.sin(nod);
  const head=(ox,oy,oz,sx,sy,sz,cc,B=BH)=>{const y1=oy*cn-oz*snd,z0=oy*snd+oz*cn,x1=ox*cl2+z0*sl2,z1=-ox*sl2+z0*cl2;part(x1,hy+y1,z1,sx,sy,sz,cc,nod,0,lk,B);};
  head(0,0,0,0.27,0.3,0.27,p.skin);part(0,1.49,0,0.13,0.1,0.13,p.skin,0);
  if(nearP&&!p.helm){const bl=((G.simT+p.sc*91)%4.3)<0.1;   // eyes blink every few seconds; brows and a mouth up close
    for(const s of [-1,1]){head(0.065*s,0.025,0.131,0.04,bl?0.008:0.05,0.02,EYEC,BO);head(0.068*s,0.075,0.132,0.065,0.016,0.02,p.hair,BO);}
    head(0,-0.075,0.132,0.075,0.016,0.02,MOUTHC,BO);}
  const hc=p.hair;
  if(p.helm)head(0,0.07,-0.01,0.35,0.26,0.37,p.helm);
  else if(p.hs===0)head(0,0.11,-0.035,0.3,0.17,0.27,hc);
  else if(p.hs===1){head(0,0.11,-0.035,0.31,0.18,0.28,hc);head(0,-0.06,-0.14,0.3,0.4,0.09,hc);}
  else if(p.hs===2){head(0,0.11,-0.035,0.31,0.18,0.28,hc);head(0,0.04,-0.2,0.12,0.2,0.12,hc);}
  else if(p.hs===4){head(0,0.13,-0.01,0.31,0.14,0.31,p.cap);head(0,0.1,0.19,0.27,0.035,0.16,p.cap,BO);}
  if(p.dress)p.dress(p,head,part); // extra clothes: hats, sunglasses, top details (66_q10_wear.js)
  if(!seat)BA.push(X,ground(X,Z)+0.04,Z,0,0.85,0.02,0.85,0,0.3,0,0,M.SHADOW);
}
