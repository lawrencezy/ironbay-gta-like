// ---- the opening shot ----
// A new game opens on a 3.4 second shot: the camera starts high across the street, about 12 m up and 25 m out, looking down at
// Aya and the red car, and sinks into the usual follow camera behind him, turned so that he and the whole car are in frame.
// It blends toward whatever the follow camera computes each frame, so the hand-over has no cut. Any key, touch, drag or stick
// ends it at once.
const OPEN={t:-1,skip:false,sx:0,sy:0,sz:0,fx:0,fy:0,fz:0};
HOOKS.openShot=()=>{
  let a=null,best=9;for(const c of cars)if(c.mode!=='traffic'){const d=Math.hypot(c.x-player.x,c.z-player.z);if(d<best){best=d;a=c;}}   // the red car by the door
  if(!a)a={x:player.x+Math.sin(player.h)*3,z:player.z+Math.cos(player.h)*3};
  const fx=(player.x+a.x)/2,fz=(player.z+a.z)/2;
  cam.yaw=Math.atan2(a.x-player.x,a.z-player.z)+0.45;cam.ptch=0;cam.dragT=0;   // look past Aya at the car, the car a little to one side
  const bx=-Math.sin(cam.yaw),bz=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw);
  Object.assign(OPEN,{t:0,skip:false,sx:fx+bx*24+rx*6,sy:12,sz:fz+bz*24+rz*6,fx,fy:1,fz});
};
addEventListener('pointerdown',()=>{if(OPEN.t>=0)OPEN.skip=true;},true);
addEventListener('keydown',()=>{if(OPEN.t>=0)OPEN.skip=true;},true);
const _updCam=updateCamera;
updateCamera=function(dt){
  _updCam(dt);
  if(OPEN.t<0)return;
  if(G.state!=='play'||player.car||OPEN.skip||joy.id!==null||cam.dx||cam.dy){OPEN.t=-1;return;}
  OPEN.t+=dt;const T=3.4;if(OPEN.t>=T){OPEN.t=-1;return;}
  const u=OPEN.t/T,k=1-u*u*(3-2*u);   // 1 at the start, easing to 0
  cam.x=lerp(cam.x,OPEN.sx,k);cam.y=lerp(cam.y,OPEN.sy,k);cam.z=lerp(cam.z,OPEN.sz,k);
  cam.tx=lerp(cam.tx,OPEN.fx,k);cam.ty=lerp(cam.ty,OPEN.fy,k);cam.tz=lerp(cam.tz,OPEN.fz,k);cam.occ=1;
};
HOOKS.ib.OPEN=OPEN;
