// ================= tactics: officers and gang members take cover, peek and shoot, sometimes flank; a short stagger when hit =================
const UF={x:0,z:0,t:-99},FLANK={who:null,until:0},CVQ=[],CVQ2=[];
// where the player's last shot went: armed people near it feel under fire
function underFire(x,z){UF.x=x;UF.z=z;UF.t=G.simT;}
function stagger(q,sx,sz){const dx=q.x-sx,dz=q.z-sz,d=Math.hypot(dx,dz)||1;q.stagT=0.3;q.svx=dx/d*1.7;q.svz=dz/d*1.7;q.fireT=Math.max(q.fireT||0,0.5);q.burst=0;}
function staggerStep(p,dt){
  p.stagT-=dt;const k=Math.max(0,p.stagT/0.3);p.x+=p.svx*k*dt;p.z+=p.svz*k*dt;pushOut(p,0.35);
  p.ck=Math.max(0,(p.ck||0)-dt*3);p.yo=-0.42*p.ck;p.bp=0.3*p.ck-0.32*Math.sin(k*PI);p.amp*=0.8;p.run=0;p.gunOut=true;
}
function crouch(p,want,dt){p.ck=damp(p.ck||0,want,9,dt);if(p.ck<0.01)p.ck=0;p.yo=-0.42*p.ck;p.bp=0.3*p.ck;}
function endCover(p){if(FLANK.who===p)FLANK.who=null;p.cov=null;p.flank=null;p.hid=false;if(p.ck||p.yo<0){p.ck=0;p.yo=0;p.bp=0;}}
// segment against an axis-aligned box (slab test)
function segBox(x0,z0,x1,z1,bx0,bz0,bx1,bz1){let t0=0,t1=1;const dx=x1-x0,dz=z1-z0;
  if(Math.abs(dx)<1e-9){if(x0<bx0||x0>bx1)return false;}else{let a=(bx0-x0)/dx,b=(bx1-x0)/dx;if(a>b){const t=a;a=b;b=t;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)return false;}
  if(Math.abs(dz)<1e-9){if(z0<bz0||z0>bz1)return false;}else{let a=(bz0-z0)/dz,b=(bz1-z0)/dz;if(a>b){const t=a;a=b;b=t;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)return false;}
  return true;}
// exact line of sight past building footprints (the game's los() samples every 4 m)
function losExact(x0,z0,x1,z1,minTop=3){query((x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2+1,CVQ2);
  for(const b of CVQ2)if(b.k==='b'&&b.top>minTop&&segBox(x0,z0,x1,z1,b.x0,b.z0,b.x1,b.z1))return false;return true;}
// segment against a car's footprint grown by pad
function segCar(x0,z0,x1,z1,c,pad){const cs=Math.cos(c.h),sn=Math.sin(c.h),ax=x0-c.x,az=z0-c.z,bx=x1-c.x,bz=z1-c.z,hw=c.m.w/2+pad,hl=c.m.l/2+pad;
  return segBox(ax*cs-az*sn,ax*sn+az*cs,bx*cs-bz*sn,bx*sn+bz*cs,-hw,-hl,hw,hl);}
// the spot behind a car, seen from (tx,tz); o in -1..1 slides it along the car so several people can share it
const CSP=[0,0];
function carSpot(c,tx,tz,o=0){const dx=c.x-tx,dz=c.z-tz,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,cs=Math.cos(c.h),sn=Math.sin(c.h);
  const lx=Math.abs(ux*cs-uz*sn),lz=Math.abs(ux*sn+uz*cs),t=Math.min(lx>1e-3?c.m.w/2/lx:99,lz>1e-3?c.m.l/2/lz:99)+0.7;
  const nx=-uz,nz=ux,ext=Math.max(0,Math.abs(c.m.w/2*(nx*cs-nz*sn))+Math.abs(c.m.l/2*(nx*sn+nz*cs))-0.6)*o;
  CSP[0]=c.x+ux*t+nx*ext;CSP[1]=c.z+uz*t+nz*ext;return pointBlocked(CSP[0],CSP[1],0.35)?null:CSP;}
// which way along the car a person is, from where he stands
function carSide(p,c,tx,tz){const dx=c.x-tx,dz=c.z-tz,d=Math.hypot(dx,dz)||1;return clamp(((p.x-c.x)*-dz+(p.z-c.z)*dx)/d/2,-0.75,0.75);}
function coverCar(c){return c!==player.car&&c.m.k!=='moto'&&c.spd<1&&!c.sunk&&(c.dead||c.hp>=25);}
// best cover within reach: behind a stopped car, or along a wall next to a building corner (step past the corner to shoot)
function findCover(p,tx,tz){
  let best=null,bs=1e9;
  for(const c of cars){if(!coverCar(c)||Math.hypot(c.x-p.x,c.z-p.z)>13)continue;const o=carSide(p,c,tx,tz),s=carSpot(c,tx,tz,o);if(!s)continue;
    const dt=Math.hypot(s[0]-tx,s[1]-tz);if(dt<6||dt>30)continue;const sc=Math.hypot(s[0]-p.x,s[1]-p.z)+Math.abs(dt-13)*0.25;
    if(sc<bs){bs=sc;best={kind:'car',car:c,o,hx:s[0],hz:s[1],px:s[0],pz:s[1]};}}
  query(p.x,p.z,13,CVQ);
  for(const b of CVQ){if(b.k!=='b'||b.top<=3)continue;
    for(let i=0;i<4;i++){const cx=i&1?b.x1:b.x0,cz=i&2?b.z1:b.z0,sx=i&1?1:-1,sz=i&2?1:-1;if(Math.hypot(cx-p.x,cz-p.z)>14)continue;
      for(let w=0;w<2;w++){const hx=w?cx-sx*1.3:cx+sx*0.6,hz=w?cz+sz*0.6:cz-sz*1.3,px=w?cx+sx*0.8:cx+sx*0.6,pz=w?cz+sz*0.6:cz+sz*0.8;
        const dt=Math.hypot(hx-tx,hz-tz);if(dt<6||dt>30)continue;const sc=Math.hypot(hx-p.x,hz-p.z)+Math.abs(dt-13)*0.25+1;if(sc>=bs)continue;
        if(pointBlocked(hx,hz,0.35)||pointBlocked(px,pz,0.35))continue;
        if(losExact(tx,tz,hx,hz)||!losExact(tx,tz,px,pz))continue;
        bs=sc;best={kind:'wall',hx,hz,px,pz};}}}
  return best;
}
// a bullet at someone crouched behind a car usually hits the car
function coverHit(q,sx,sz,dmg){const C=q.cov;if(!C||C.kind!=='car'||(q.ck||0)<0.5||rnd()>0.8)return null;const c=C.car;
  const ax=c.x-sx,az=c.z-sz,bx=q.x-c.x,bz=q.z-c.z;if(ax*bx+az*bz<=0)return null;
  if(!c.dead){c.hp-=dmg*0.12;c.byPlayer=G.simT;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
  const x=c.x+bx*0.45,z=c.z+bz*0.45,y=c.y+c.m.h*0.8;fxp('spark',x,y,z);return [x,y,z];}
// move a person toward a point, round buildings and cars
function tacMove(p,x,z,v,dt){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<0.04){p.amp*=0.85;p.run=0;return 0;}const s=Math.min(d,v*dt);
  p.x+=dx/d*s;p.z+=dz/d*s;p.ph+=v*dt*2.8;p.amp=v>3?0.95:0.6;p.run=v>3?1:0;pushOut(p,0.35);pedOffCars(p);
  const moved=Math.hypot(p.x-(p.lx??p.x),p.z-(p.lz??p.z));p.stuckT=moved<s*0.3?(p.stuckT||0)+dt:0;p.lx=p.x;p.lz=p.z;return d;}
function pedOffCars(p){for(const c of cars){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>50)continue;const n=circles(c,CA);
  for(let i=0;i<n;i++){const q=CA[i],ex=p.x-q[0],ez=p.z-q[1],rs=q[2]+0.35,d2=ex*ex+ez*ez;if(d2<rs*rs){const d=Math.sqrt(d2)||1e-3;p.x+=ex/d*(rs-d);p.z+=ez/d*(rs-d);}}}}
function canFlank(p){return FLANK.who===null||FLANK.who===p||G.simT>FLANK.until||peds.indexOf(FLANK.who)<0||FLANK.who.ko;}
// flank: swing about 55 degrees round the target at the current range, then fight from there
function startFlank(p,tgt,d){endCover(p);const s=rnd()<0.5?1:-1,a=Math.atan2(p.x-tgt.x,p.z-tgt.z)+s*0.95,r=clamp(d,9,16);
  p.flank={a,r,t:4};FLANK.who=p;FLANK.until=G.simT+9;p.stuckT=0;return true;}
function flankStep(p,dt,tgt,d){const F=p.flank;F.t-=dt;
  const cur=Math.atan2(p.x-tgt.x,p.z-tgt.z),a=cur+clamp(angDiff(cur,F.a),-0.5,0.5),fx=tgt.x+Math.sin(a)*F.r,fz=tgt.z+Math.cos(a)*F.r;
  tacMove(p,fx,fz,p.runV,dt);p.h=dampAng(p.h,Math.atan2(fx-p.x,fz-p.z),10,dt);p.gunOut=true;crouch(p,0,dt);
  if(F.t<=0||p.stuckT>0.7||d<5||Math.abs(angDiff(cur,F.a))<0.12){p.flank=null;p.stuckT=0;p.fireT=Math.min(p.fireT,0.4);}
  return true;}
// cover cycle: run to the spot, hide (crouched behind a car / round a corner), peek out and shoot, hide again
function coverStep(p,dt,tgt,d,uf){
  const C=p.cov;C.age+=dt;C.chk-=dt;
  if(C.chk<=0){C.chk=0.6;
    if(d<5.5||(!C.post&&(d>36||C.age>24||(uf>10&&C.ph!=='go')))){endCover(p);return false;}
    if(C.kind==='car'){const c=C.car;if(cars.indexOf(c)<0||c.spd>2||(!c.dead&&c.hp<25)){endCover(p);return false;}const s=carSpot(c,tgt.x,tgt.z,C.o||0);if(!s){endCover(p);return false;}C.hx=C.px=s[0];C.hz=C.pz=s[1];}
    else if(losExact(tgt.x,tgt.z,C.hx,C.hz)){endCover(p);return false;}
    if(!C.post&&C.ph!=='go'&&C.age>9&&canFlank(p)&&rnd()<0.2)return startFlank(p,tgt,d);}
  p.noLosT=0;
  if(C.ph==='go'){
    let gx=C.hx,gz=C.hz;
    if(C.kind==='car'&&Math.hypot(gx-p.x,gz-p.z)>0.6&&segCar(p.x,p.z,gx,gz,C.car,0.3)){ // go round the car, not through it
      const c=C.car,ux=gx-c.x,uz=gz-c.z,ul=Math.hypot(ux,uz)||1,nx=-uz/ul,nz=ux/ul,s=((p.x-c.x)*nx+(p.z-c.z)*nz)>=0?1:-1,R=Math.max(c.m.w,c.m.l)/2+1;
      gx=c.x+nx*s*R+ux/ul*R*0.5;gz=c.z+nz*s*R+uz/ul*R*0.5;}
    tacMove(p,gx,gz,p.runV,dt);p.h=dampAng(p.h,Math.atan2(gx-p.x,gz-p.z),12,dt);p.gunOut=false;crouch(p,0,dt);p.hid=false;
    if(Math.hypot(C.hx-p.x,C.hz-p.z)<0.45){C.ph='hide';C.t=0.7+rnd()*1.1;}
    else if((!C.post&&C.age>6)||p.stuckT>1.2){endCover(p);return false;}
    return true;}
  const peek=C.ph==='peek',gx=peek?C.px:C.hx,gz=peek?C.pz:C.hz;
  tacMove(p,gx,gz,2.6,dt);p.h=dampAng(p.h,Math.atan2(tgt.x-p.x,tgt.z-p.z),10,dt);p.gunOut=true;
  crouch(p,C.kind==='car'&&!peek?1:0,dt);
  p.hid=C.kind==='wall'&&!peek&&Math.hypot(C.hx-p.x,C.hz-p.z)<0.5;
  C.t-=dt;
  if(peek){npcFire(p,dt,tgt,d);if(C.t<=0&&!(p.burst>0)){C.ph='hide';C.t=0.8+rnd()*1.3;}}
  else if(C.t<=0&&d<60){C.ph='peek';C.t=1.4+rnd()*1.1;p.fireT=Math.min(p.fireT,0.25+rnd()*0.35);}
  return true;
}
// called from fightUpdate for people who shoot; returns true when it moved the person this step
function tactics(p,dt,tgt,d){
  const now=G.simT;
  if((now-UF.t<2.5&&Math.abs(p.x-UF.x)<10&&Math.abs(p.z-UF.z)<10)||now-(p.hitT??-99)<2.5)p.ufT=now;
  const uf=now-(p.ufT??-99);
  // officers posted at a roadblock hold their place behind the car
  if(p.post){const pc=p.post;if(pc.dead||!pc.block||cars.indexOf(pc)<0){p.post=null;if(p.cov&&p.cov.post)endCover(p);}
    else if(!p.cov&&d>=6){const o=carSide(p,pc,tgt.x,tgt.z),s=carSpot(pc,tgt.x,tgt.z,o);if(s)p.cov={kind:'car',car:pc,o,hx:s[0],hz:s[1],px:s[0],pz:s[1],ph:'go',t:0,age:0,chk:0.6,post:true};}}
  if(p.flank)return flankStep(p,dt,tgt,d);
  if(p.cov)return coverStep(p,dt,tgt,d,uf);
  if(p.ck)crouch(p,0,dt);p.hid=false;
  p.tacT=(p.tacT??rnd())-dt;if(p.tacT>0)return false;
  p.tacT=0.6+rnd()*0.6;
  if(uf<2.5&&d>6&&rnd()<(p.team==='cop'?0.8:0.65)){const c=findCover(p,tgt.x,tgt.z);if(c){c.ph='go';c.t=0;c.age=0;c.chk=0.6;p.cov=c;return coverStep(p,0,tgt,d,uf);}}
  if(d>8&&d<28&&uf<6&&canFlank(p)&&rnd()<0.12)return startFlank(p,tgt,d);
  return false;
}
HOOKS.ib.tactics={UF,FLANK,findCover,losExact,carSpot,coverHit,underFire};
