// ================= escalation: 特警 van at heat 4-5, officers behind roadblocks from heat 4, helicopter gunfire at 5 =================
MODELS.swat={w:2.3,h:2.45,l:5.6,max:33,acc:7,brk:10.5,rev:7,grip:11,mass:3400,k:'van'};
const SWAT={t:10,said:-99,said2:-99,hf:{t:4,n:0,bt:0,said:-99,shots:0}};
// the armoured van joins the chase like a patrol car and unloads officers with SMGs when it gets close
function spawnSwat(){
  const pp=player.car||player,[pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<30;t++){const k=clamp(pk+ri(-3,3),0,N),m=clamp(pm+ri(-3,3),0,N),x=k*P,z=m*P,d=Math.hypot(x-pp.x,z-pp.z);
    if(d<55||d>140)continue;if(d<100&&inView(x,z)&&t<20)continue;if(carNear(x,z,9))continue;
    const c=new Car('swat',x,z,Math.atan2(pp.x-x,pp.z-z),'police');c.swat=true;c.col=C3(0x1b2430);c.hp=c.hpMax=240;c.chase=true;c.nav=[k,m];cars.push(c);return c;}
  return null;
}
function dressSwat(q){q.swat=true;q.hp=120;q.runV=5.4;q.jk=C3(0x1c2430);q.shirt=C3(0x2a3342);q.pants=C3(0x161b24);q.tee=false;q.hs=4;q.cap=C3(0x20262e);q.shoe=C3(0x0e0e10);q.skirt=false;q.phone=false;}
function swatUnload(c){
  const fx=Math.sin(c.h),fz=Math.cos(c.h),cs=Math.cos(c.h),sn=Math.sin(c.h),back=c.m.l/2+0.8,n=heatLevel()>=5?4:3;c.cops=[];
  for(let i=0;i<n;i++){const lat=(i%2?-1:1)*(0.6+Math.floor(i/2)*1.3);let x=c.x-fx*back+cs*lat,z=c.z-fz*back-sn*lat;
    if(pointBlocked(x,z,0.4)){x=c.x+cs*(c.m.w/2+0.8)*(i%2?-1:1)-fx*i*0.6;z=c.z-sn*(c.m.w/2+0.8)*(i%2?-1:1)-fz*i*0.6;}
    const q=makeShooter(x,z,'cop','smg');dressSwat(q);q.home=c;q.side=i%2?-1:1;q.fireT=0.8+rnd()*1.2;q.hitCd=1.5;c.cops.push(q);}
  c.empty=true;c.driver=false;c.chase=false;c.gas=0;c.brake=1;c.unloadCd=14;c.vx*=0.3;c.vz*=0.3;sfx('door');
  if(G.simT-SWAT.said2>30){SWAT.said2=G.simT;toast('特警下车了！','r');}
}
// officers on foot behind each roadblock car, on the far side from the player
function roadblockCops(pc,dx,dz){const x=pc.x+dx*2.4,z=pc.z+dz*2.4;if(pointBlocked(x,z,0.4))return;
  const q=makeShooter(x,z,'cop',heatLevel()>=5&&rnd()<0.5?'smg':'pistol');q.post=pc;q.rb=pc;q.h=Math.atan2(-dx,-dz);q.fireT=1+rnd();}
// helicopter door gunner at heat 5: short, inaccurate bursts with bright tracers
function heliRound(){
  const pp=player.car||player,vx=player.car?player.car.vx:player.vx,vz=player.car?player.car.vz:player.vz,X=HELI.x,Y=HELI.y-0.7,Z=HELI.z;
  const tx=pp.x+vx*0.25,tz=pp.z+vz*0.25,hit=rnd()<(player.car?0.16:0.2);let hx,hy,hz;
  if(hit){hx=tx;hz=tz;hy=(pp.y||0)+(player.car?0.9:1.1);}else{const a=rnd()*TAU,r=1.6+rnd()*3.6;hx=tx+Math.sin(a)*r;hz=tz+Math.cos(a)*r;hy=ground(hx,hz)+0.05;}
  tracer(X,Y,Z,hx,hy,hz,[1,0.42,0.25],0.16,0.075);fxp('spark',hx,hy+0.05,hz);if(!hit&&rnd()<0.5)fxp('dust',hx,0,hz);SWAT.hf.shots++;
  sfx('smg',clamp(1.1-Math.hypot(X-pp.x,Z-pp.z)/80,0.2,0.8));
  if(hit){if(player.car){const c=player.car;c.hp-=5;c.byShot=G.simT;if(rnd()<0.2)hurtPlayer(3);if(c.hp<=0&&!c.boomT)c.boomT=0.05;}else hurtPlayer(5);}
}
function swatStep(dt){
  const lvl=heatLevel();
  if(lvl>=4){SWAT.t-=dt;let n=0;for(const c of cars)if(c.swat&&!c.dead&&c.mode==='police')n++;
    if(n<(lvl>=5?2:1)&&SWAT.t<=0){const c=spawnSwat();SWAT.t=c?24:3;if(c&&G.simT-SWAT.said>40){SWAT.said=G.simT;toast('特警出动了！','r');}}}
  else SWAT.t=Math.max(SWAT.t,8);
  // roadblock officers whose roadblock is gone get back in the car
  for(let i=peds.length-1;i>=0;i--){const q=peds[i];if(!q.rb||q.ko)continue;const pc=q.rb;
    if(!q.post&&q.state==='fight'&&(pc.dead||cars.indexOf(pc)<0||lvl===0)){q.rb=null;continue;}
    if(!q.post&&q.state==='fight'&&!(pc.block)&&Math.hypot(q.x-(player.car||player).x,q.z-(player.car||player).z)>30){endCover(q);q.state='board';q.bx=pc.x;q.bz=pc.z;}
    if(q.state==='board'&&Math.hypot(q.x-q.bx,q.z-q.bz)<1.6){peds.splice(i,1);continue;}}
  const H=SWAT.hf;
  if(!(HELI.on&&!HELI.leave&&lvl>=5&&HELI.sees&&G.state==='play')){H.t=Math.max(H.t,2.5);H.n=0;return;}
  if(H.n>0){H.bt-=dt;if(H.bt<=0){H.bt=0.12;H.n--;heliRound();}return;}
  H.t-=dt;if(H.t<=0){H.t=3.5+rnd()*3;H.n=5+ri(0,3);H.bt=0;if(G.simT-H.said>45){H.said=G.simT;toast('直升机开火了！','r');}}
}
// the van's own look on top of the plain van body: light bar, bull bar, a white band and the police lettering
const SW_WH=[0.9,0.91,0.94],SW_R=[1,0.12,0.1],SW_R0=[0.4,0.07,0.07],SW_B=[0.15,0.35,1],SW_B0=[0.07,0.12,0.4];
function swPart(c,lx,ly,lz,sx,sy,sz,col,mat){const r=rotP(lx,ly,lz,c.h,c.bp,c.br);BO.push(c.x+r[0],c.y+(c.hy||0)+r[1],c.z+r[2],c.h,sx,sy,sz,c.bp,col[0],col[1],col[2],mat,c.br);}
function swatDraw(){
  for(const c of cars){if(!c.swat||c.dead)continue;const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz>16900||!sphereIn(FR,c.x,1.5,c.z,c.m.l))continue;
    const m=c.m,top=m.h,on=!!(c.chase||c.empty||c.siren),f=(G.simT*7+c.flash)%2<1;
    swPart(c,0.45,top+0.1,m.l*0.24,0.66,0.18,0.34,on&&f?SW_R:SW_R0,on&&f?M.EMIS:M.PLAIN);
    swPart(c,-0.45,top+0.1,m.l*0.24,0.66,0.18,0.34,on&&!f?SW_B:SW_B0,on&&!f?M.EMIS:M.PLAIN);
    swPart(c,0,0.62,m.l/2+0.14,m.w*0.92,0.46,0.14,DARK,M.PLAIN);
    for(let s=-1;s<=1;s+=2){swPart(c,s*(m.w/2+0.006),0.9,0,0.02,0.18,m.l*0.94,SW_WH,M.PLAIN);
      const r=rotP(s*(m.w/2+0.035),1.42,-m.l*0.1,c.h,c.bp,c.br);BO.push(c.x+r[0],c.y+(c.hy||0)+r[1],c.z+r[2],c.h+s*HPI,2.7,0.64,0.04,0,0.2,0.2,0.2,M.SIGN,0,ATLAS.cells.swat??ATLAS.cells.police);}
    if(on){const gc=f?SW_R:SW_B,r=rotP(f?0.45:-0.45,top+0.4,m.l*0.24,c.h,c.bp,c.br);BG.push(c.x+r[0],c.y+(c.hy||0)+r[1],c.z+r[2],0,5,5,5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}}
}
HOOKS.step.push(swatStep);HOOKS.draw.push(swatDraw);
HOOKS.reset.push(()=>{SWAT.t=10;SWAT.hf.n=0;SWAT.hf.t=4;});
HOOKS.ib.SWAT=SWAT;HOOKS.ib.spawnSwat=spawnSwat;HOOKS.ib.roadblockStep=()=>{RB_T=0;roadblockStep(0);};HOOKS.ib.setRoadblockTimer=v=>{RB_T=v;};
