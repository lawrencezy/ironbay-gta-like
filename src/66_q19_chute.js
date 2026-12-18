// ================= 跳伞: jump out of the helicopter high up (or off a rooftop pad) and open a parachute =================
// Bail out: 下飞机 more than 20 m above what is below, over land, drops you into free fall and the helicopter falls on its own.
// On a rooftop pad, 下飞机 is a base jump: the canopy opens at once. In free fall the jump key / 「开伞」 opens it; land without one
// from high up and you go down. Under the canopy you glide forward, steer with the stick or A/D, W to dive faster, S to float.
// While in the air the player is above the rooftops, so walls only push when the player is below a building's top.
const PARA={on:false,open:false,t:0,top:0,fl:0,jumps:0,wreck:null};
const PARA_C1=[1,0.42,0.08],PARA_C2=[0.96,0.92,0.82],PARA_L=[0.12,0.12,0.13],PQ=[];
function paraStart(open){const p=player;PARA.on=true;PARA.open=!!open;PARA.t=0;PARA.top=p.y;p.air=true;p.state='foot';
  if(!G.tips.chute){TIPS.chute=u=>u?'在空中点「开伞」；开伞后左手摇杆转向，往前推下降更快':'在空中按空格开伞；开伞后 A/D 转向，W 下降更快，S 飘得更远';tip('chute');}}
const _exitCarP=exitCar;
exitCar=function(force){
  const c=player.car;
  if(force||!c||typeof isChop!=='function'||!isChop(c)||CHOP.wet)return _exitCarP(force);
  const gr=ground(c.x,c.z),alt=c.y-chopFloor(c.x,c.z,c.y),roof=c.landed&&alt<=0.6&&c.y>gr+1.2;
  if(!roof&&!(alt>20&&!c.landed))return _exitCarP(force);
  // out of the side door: the helicopter is left to itself (it comes down on its own)
  c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.fIn=c.tIn=c.lIn=0;
  const fx=Math.sin(c.h),fz=Math.cos(c.h),rx=fz,rz=-fx,p=player,s=roof?2.6:2.2;
  Object.assign(p,{x:c.x+rx*s,z:c.z+rz*s,y:c.y+(roof?0.4:-0.6),vx:c.vx*0.85+(roof?fx*4:0),vz:c.vz*0.85+(roof?fz*4:0),vy:roof?2.5:0,car:null,h:c.h,bp:0,yo:0});
  if(roof){p.x+=fx*2;p.z+=fz*2;}
  if(!roof)PARA.wreck=c;sfx('door');paraStart(roof);PARA.jumps++;
};
function paraWreck(){const c=PARA.wreck;if(!c)return;if(c.dead||!cars.includes(c)||c===player.car){PARA.wreck=null;return;}
  if(c.landed||c.y-chopFloor(c.x,c.z,c.y)<0.8){PARA.wreck=null;if(!CHOP.wet){explode(c);cam.shake=Math.max(cam.shake,0.4);}}}   // left to itself, it comes down hard
const _jumpP=playerJump;
playerJump=function(){if(PARA.on){if(!PARA.open&&player.y-ground(player.x,player.z)>2.5){PARA.open=true;PARA.t=0;sfx('door');}return;}_jumpP();};
function paraInside(p){query(p.x,p.z,0.4,PQ);for(const b of PQ)if(b.k==='b'&&b.top>p.y&&p.x>b.x0-0.4&&p.x<b.x1+0.4&&p.z>b.z0-0.4&&p.z<b.z1+0.4)return b;return null;}
const _footP=playerFoot;
playerFoot=function(dt){
  const p=player;if(!PARA.on||p.state!=='foot'){PARA.on=false;return _footP(dt);}
  PARA.t+=dt;const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),rx=-fz,rz=fx;
  if(!PARA.open){   // free fall: a little sideways control, air drag, fast drop
    const mx=fx*inp.y+rx*inp.x,mz=fz*inp.y+rz*inp.x,k=Math.min(1,dt*0.9);
    p.vx+=(mx*9-p.vx)*k;p.vz+=(mz*9-p.vz)*k;p.vy=Math.max(-48,p.vy-20*dt);if(Math.hypot(mx,mz)>0.1)p.h=dampAng(p.h,Math.atan2(mx,mz),4,dt);
  }else{            // canopy: glide where you face, turn with the stick's side, dive or float with its forward-back
    const tin=clamp(inp.x,-1,1),pull=clamp(inp.y,-1,1);p.h+=tin*1.5*dt;
    const sp=8.5+pull*3.5,want=-(3.6+pull*2.2),hx=Math.sin(p.h),hz=Math.cos(p.h),k=Math.min(1,dt*1.6);
    p.vx+=(hx*sp-p.vx)*k;p.vz+=(hz*sp-p.vz)*k;p.vy+=(want-p.vy)*Math.min(1,dt*(PARA.t<0.8?2.2:3));
    if(PARA.t<0.4)cam.shake=Math.max(cam.shake,0.15);
  }
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;
  if(paraInside(p)){const b=paraInside(p);if(p.y>b.top-1.2&&p.vy<0){   // touched a roof: slide off its nearest edge, keep coming down
      const ex=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],i=ex.indexOf(Math.min(...ex));const push=Math.min(dt*14,ex[i]+0.6);
      if(i===0)p.x-=push;else if(i===1)p.x+=push;else if(i===2)p.z-=push;else p.z+=push;p.y=Math.max(p.y,b.top-0.9);}
    else pushOut(p,0.4);}
  const g=ground(p.x,p.z);p.amp=PARA.open?0.15:0.5;p.run=0;p.ph+=dt*(PARA.open?2:7);
  if(p.y<=g){const v=-p.vy;p.y=g;p.vy=0;p.air=false;PARA.on=false;PARA.open=false;
    if(v>15){hurtPlayer(Math.round((v-15)*7));if(G.state==='play'){p.vx*=0.2;p.vz*=0.2;toast('摔得不轻','r');}}
    else{const f=Math.hypot(p.vx,p.vz)>6?0.35:0.6;p.vx*=f;p.vz*=f;if(PARA.t>1.5){const cash=Math.round(Math.min(400,(PARA.top-g)*2.5));G.money+=cash;toast('落地 +$'+cash,'y');sfx('coin');}}}
};
function paraHud(){const el=$('tJump');if(!el)return;const want=PARA.on&&!PARA.open?'开伞':'跳';if(el.textContent!==want)el.textContent=want;}
function paraDraw(){
  if(!PARA.on||!PARA.open||G.state==='title')return;const p=player,h=p.h,fx=Math.sin(h),fz=Math.cos(h),rx=Math.cos(h),rz=-Math.sin(h);
  const o=clamp(PARA.t/0.6,0.15,1),R=3.1*o,base=p.y+1.7+2.6*o,N=7;
  for(let i=0;i<N;i++){const a=(i/(N-1)-0.5)*1.9,lx=Math.sin(a)*R,ly=Math.cos(a)*R*0.55,c=i%2?PARA_C2:PARA_C1;
    BO.push(p.x+rx*lx,base+ly,p.z+rz*lx,h,R*0.33,0.1,1.9*o,0,...c,M.PLAIN,-a);}
  // four lines from the canopy's outer cells to the shoulders
  for(const sd of [-1,1])for(const fb of [-0.6,0.6]){const a=sd*0.95,ax=Math.sin(a)*R,ay=base+Math.cos(a)*R*0.55,bx=sd*0.25,by=p.y+1.45;
    const mx=(ax+bx)/2,my=(ay+by)/2,len=Math.hypot(ax-bx,ay-by),tilt=Math.atan2(ax-bx,ay-by);
    BO.push(p.x+rx*mx+fx*fb*0.6,my,p.z+rz*mx+fz*fb*0.6,h,0.022,len,0.022,0,...PARA_L,M.PLAIN,-tilt);}
}
HOOKS.step.push(paraWreck);HOOKS.draw.push(paraDraw);HOOKS.hud.push(paraHud);HOOKS.reset.push(()=>{PARA.on=false;PARA.open=false;PARA.wreck=null;});
Object.assign(HOOKS.ib,{PARA,paraStart});
