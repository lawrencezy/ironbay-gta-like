// ================= camera rig: smooth chase camera with modes =================
const cam={x:300,y:120,z:300,tx:300,ty:0,tz:300,yaw:-HPI,ptch:0,fov:1.1,dragT:0,dx:0,dy:0,shake:0,occ:1,d:5,hh:2,side:0.45,lh:1.45,inCar:false};
const CAM_MODES=[{name:'近景',foot:[3.4,0.12,0.5],car:[0.8,0.13]},{name:'标准',foot:[4.6,0.16,0.42],car:[1,0.17]},{name:'远景',foot:[7.5,0.3,0.1],car:[1.4,0.27]},{name:'车头',foot:[4.6,0.16,0.42],car:[1,0.17],hood:true}];
function cycleCam(){G.camMode=(G.camMode+1)%CAM_MODES.length;toast('视角：'+CAM_MODES[G.camMode].name+(CAM_MODES[G.camMode].hood&&!player.car?'（开车时生效）':''));save();}
function refPoint(){return G.state==='title'?TITLE.ref:(player.car||player);}
// ---- title screen: three slow shots of the city at dusk, taking turns - the skyline from a drone, a car driven toward the
// camera, a street corner. The game's name and buttons are on the left, so the subject is kept right of the middle. ----
const TITLE={ref:{x:330,z:310,y:0},k:-1,car:null,h:0,cx:336,cz:280,fade:1};
function titleCam(dt,asp){
  const T=12,t=G.simT+3,k=Math.floor(t/T)%3,u=(t%T)/T,e=u*u*(3-2*u),R=TITLE.ref;
  cam.fov=clamp(2*Math.atan(Math.tan(0.8)/asp),0.9,1.35);
  {const f=clamp(Math.min(u,1-u)*T/0.3,0,1);TITLE.fade=f*f*(3-2*f);}   // dip to black for a moment between shots
  if(k!==TITLE.k){TITLE.k=k;TITLE.car=null;
    if(k===1){let bd=1e9;   /* the car shot: the nearest moving car, a sports or muscle car if there is one about */for(const c of cars){if(c.dead||!c.driver||c.mode==='police'||c.m.k!=='car'||c.spd<5)continue;const d=Math.hypot(c.x-330,c.z-310)-(c.model==='sports'||c.model==='muscle'?160:0);if(d<bd){bd=d;TITLE.car=c;TITLE.h=c.h;}}}
    if(k===2){   // the downtown crossing with the most lights round it
      let bn=-1;for(let i=4;i<=8;i++)for(let j=3;j<=7;j++){let n=0;for(const g of GLW)if(g[1]<26&&Math.abs(g[0]-i*P)<46&&Math.abs(g[2]-j*P)<46)n++;if(n>bn){bn=n;TITLE.cx=i*P;TITLE.cz=j*P;}}}}
  const c=TITLE.car;
  if(k===1&&c&&!c.dead&&cars.includes(c)){
    TITLE.h=dampAng(TITLE.h,c.h,2.5,dt);const fx=Math.sin(TITLE.h),fz=Math.cos(TITLE.h),rx=fz,rz=-fx,d=7.6-1.6*e,sd=3.3-1.1*e;
    cam.x=c.x+fx*d-rx*sd;cam.z=c.z+fz*d-rz*sd;cam.y=0.9+0.35*e;
    const dx=c.x-cam.x,dz=c.z-cam.z,l=Math.hypot(dx,dz)||1;cam.tx=c.x+dz/l*1.9;cam.tz=c.z-dx/l*1.9;cam.ty=0.95;R.x=c.x;R.z=c.z;return;}
  if(k===2){const x=TITLE.cx,z=TITLE.cz;cam.x=x+0.1;cam.z=z+24-3*e;cam.y=1.05+0.5*e;cam.tx=x+2.5;cam.tz=z-40;cam.ty=8.5-1.5*e;R.x=x;R.z=z;return;}   // on the centre line, the traffic passes on both sides
  const a=G.simT*0.035+0.6;cam.x=330+Math.sin(a)*215;cam.z=310+Math.cos(a)*215;cam.y=60-12*e;cam.tx=330-Math.cos(a)*38;cam.tz=310+Math.sin(a)*38;cam.ty=38;R.x=330;R.z=310;
}
function inView(x,z){const fx=cam.tx-cam.x,fz=cam.tz-cam.z,l=Math.hypot(fx,fz)||1,dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz)||1;return (dx*fx+dz*fz)/(d*l)>0.3;}
function carNear(x,z,r){for(const c of cars)if((c.x-x)**2+(c.z-z)**2<r*r)return true;return false;}
const distTo=(x,z)=>{const p=refPoint();return Math.hypot(x-p.x,z-p.z);};
function lookBack(){return !!(player.car&&G.state==='play'&&(keys.KeyB||btn.lb));}  /* fun: hold B or the 后视 button */
function updateCamera(dt){
  const asp=cv.clientWidth/Math.max(1,cv.clientHeight);
  if(G.state==='title'){titleCam(dt,asp);return;}
  if(cam.shot){if(cam.shot(dt))return;cam.shot=null;}  /* fun: a scripted shot (stunt jump, dialogue) owns the camera while it returns true */
  const car=player.car,tgt=car||player,mode=CAM_MODES[G.camMode],lb=lookBack();
  if(cam.dx||cam.dy){const k=0.006*G.camSens;cam.yaw-=cam.dx*k;cam.ptch=clamp(cam.ptch+cam.dy*k*0.7,-0.22,0.8);cam.dx=cam.dy=0;cam.dragT=1.8;}
  cam.dragT-=dt;
  const sp=car?car.spd:0,pk=clamp((1-asp)/0.55,0,1);  /* pk: how portrait the screen is; a tall phone screen sees little side to side, so the camera widens and pulls back */
  if(car&&mode.hood&&!car.dead&&!lb){const m=car.m,fx=Math.sin(car.h),fz=Math.cos(car.h),off=m.k==='moto'?0.2:m.l/2-0.5,hy=m.k==='moto'?1.45:(m.bh||m.h*0.5)+0.62;
    cam.x=car.x+fx*off;cam.z=car.z+fz*off;cam.y=car.y+car.hy+hy+Math.sin(car.bp)*off;cam.yaw=car.h;cam.ptch=0;cam.dragT=0;cam.inCar=true;cam.occ=1;
    const la=30;cam.tx=cam.x+fx*la;cam.tz=cam.z+fz*la;cam.ty=cam.y-0.9-Math.tan(car.bp)*la;
    let fov=clamp(2*Math.atan(Math.tan(0.8)/asp),0.85,1.35+pk*0.2)+clamp((sp-8)/42,0,1)*0.16+(car.nitroOn?0.1:0);cam.fov=damp(cam.fov,fov,4,dt);
    cam.d=damp(cam.d??5,8,4,dt);if(cam.shake>0){cam.y+=(rnd()-0.5)*cam.shake*0.4;cam.shake*=Math.exp(-dt*6);if(cam.shake<0.01)cam.shake=0;}return;}
  // rig targets, eased so mode switches and getting in/out never snap
  let dT,elT,sideT,lhT;
  if(car){const m=car.m;dT=(m.l*0.95+2.6+m.h*0.9)*mode.car[0]+Math.min(sp,50)*0.035;elT=mode.car[1];sideT=0;lhT=m.h*0.55+0.25;}
  else{dT=mode.foot[0];elT=mode.foot[1];sideT=mode.foot[2];lhT=1.45;}
  dT*=1+pk*(car?0.45:0.25);if(!car)sideT*=1-pk*0.6;elT+=pk*0.05;
  if(!car&&PARA.on){sideT=0;if(PARA.open){dT+=4.5;elT=Math.max(0.04,elT-0.1);lhT=3.4;}else{dT+=2;elT+=0.2;}}   // under a canopy: back and low enough to see it
  const kk=cam.inCar!==!!car?2.2:4;cam.inCar=!!car;
  cam.d=damp(cam.d,dT,kk,dt);cam.el=damp(cam.el??elT,elT,kk,dt);cam.side=damp(cam.side,sideT,kk,dt);cam.lh=damp(cam.lh,lhT,kk,dt);
  if(car){
    const v=car.vfs||0;let want=car.h;
    if(sp>4&&v>0){const va=Math.atan2(car.vx,car.vz);want=car.h+angDiff(car.h,va)*0.65;}
    if(cam.dragT<=0){cam.yaw=dampAng(cam.yaw,want,2.2+Math.min(sp,40)*0.06,dt);cam.ptch=damp(cam.ptch,0,1.6,dt);}
    if(lb){cam.lbOn=true;cam.yaw=want+PI;cam.dragT=0;cam.ptch=0;}else if(cam.lbOn){cam.lbOn=false;cam.yaw=want;}  /* fun: look back while held, snap back on release */
  }else if(cam.dragT<=0&&Math.hypot(player.vx,player.vz)>1.2)cam.yaw=dampAng(cam.yaw,player.h,1.1,dt);
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),rx=-fz,rz=fx;
  // the camera hangs off a pivot on the car/player; it looks a little ahead of it, so the car sits below the middle of the screen
  const px=tgt.x+rx*cam.side,pz=tgt.z+rz*cam.side,ly=tgt.y+cam.lh;
  const ahead=car?clamp(sp*0.07,0,3)+1.2:0.4,tx=px+fx*ahead,tz=pz+fz*ahead;
  const el=cam.el+cam.ptch,dh=cam.d*Math.cos(el),dv=cam.d*Math.sin(el)+(car?0.55:0.3);
  let ex=px-fx*dh,ez=pz-fz*dh,ey=ly+dv;
  let fr=1;
  for(let i=1;i<=10;i++){const t=i/10,x=lerp(px,ex,t),z=lerp(pz,ez,t),y=lerp(ly,ey,t);query(x,z,0.4,QB);let hit=false;
    for(const c of QB)if(c.k==='b'&&c.top>y&&x>c.x0-0.4&&x<c.x1+0.4&&z>c.z0-0.4&&z<c.z1+0.4){hit=true;break;}
    if(hit){fr=Math.max(0.12,(i-1)/10);break;}}
  cam.occ+=(fr-cam.occ)*Math.min(1,dt*(fr<cam.occ?16:2.5));
  ex=lerp(px,ex,cam.occ);ez=lerp(pz,ez,cam.occ);ey=lerp(ly,ey,cam.occ);
  cam.x=ex;cam.z=ez;cam.y=damp(cam.y,ey,10,dt);if(Math.abs(cam.y-ey)>6)cam.y=ey;
  cam.tx=tx;cam.ty=ly;cam.tz=tz;
  let fov=clamp(2*Math.atan(Math.tan(0.77)/asp),0.82,1.3+pk*0.22);
  if(car)fov+=clamp((sp-8)/42,0,1)*0.13+(car.nitroOn?0.1:0);
  cam.fov=damp(cam.fov,fov,4,dt);
  if(car&&car.nitroOn)cam.shake=Math.max(cam.shake,0.05);
  if(cam.shake>0){cam.x+=(rnd()-0.5)*cam.shake;cam.y+=(rnd()-0.5)*cam.shake;cam.shake*=Math.exp(-dt*6);if(cam.shake<0.01)cam.shake=0;}
}
