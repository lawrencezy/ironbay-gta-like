// ================= 街头运钞车: now and then an armoured cash van drives through town; ram or shoot it to a stop and grab the bags =================
// About every four to six minutes of free play (no mission running) a van joins the traffic out of sight and is announced.
// It shows on the maps as 钞. Damage it past a third and it stalls: the guard runs, the back doors pop and four or five
// cash bags fall out, and the alarm brings the police (two levels). Walk or drive over a bag to take it. The bags go after
// a minute; an untouched van drives off after a few minutes. Totals live in kv('cashvan').
const CV={car:null,next:150,age:0,bags:[],n:0,total:0,hp0:0};
{const s=kv('cashvan');if(s&&typeof s==='object'){CV.n=Math.max(0,s.n|0);CV.total=Math.max(0,s.total|0);}}
const CV_GOLD=[1,0.82,0.25];
function cvSpawn(){
  const pp=refPoint(),[pk,pm]=nodeOf(pp.x,pp.z);
  for(let t=0;t<30;t++){const k=clamp(pk+ri(-4,4),0,N),m=clamp(pm+ri(-4,4),0,N),di=ri(0,3);if(!inGrid(k+DIRS[di][0],m+DIRS[di][1]))continue;
    const s=rnd()*(P-R),q=piecePos(edgePiece(k,m,di),s),d=Math.hypot(q[0]-pp.x,q[1]-pp.z);
    if(d<90||d>190||inView(q[0],q[1])||carNear(q[0],q[1],12))continue;
    const c=new Car('armored',q[0],q[1],q[2],'traffic');trafficInit(c,k,m,di,s);c.mission=true;c.cashvan=true;c.col=C3(0x3c4a3e);cars.push(c);return c;}
  return null;}
function cvStep(dt){
  // the bags: picked up on foot or in a car, gone after a minute
  for(let i=CV.bags.length-1;i>=0;i--){const b=CV.bags[i];b.t-=dt;
    if(b.vy!=null){b.vy-=20*dt;b.y+=b.vy*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;const g=ground(b.x,b.z)+0.25;if(b.y<=g){b.y=g;b.vy=null;}}
    const pp=player.car||player;if(b.vy==null&&Math.hypot(pp.x-b.x,pp.z-b.z)<(player.car?2.6:1.4)){G.money+=b.v;CV.total+=b.v;sfx('coin');toast('钱袋 +$'+b.v,'y');CV.bags.splice(i,1);
      if(!CV.bags.length){cvSave();save();}continue;}
    if(b.t<=0)CV.bags.splice(i,1);}
  const c=CV.car;
  if(c){CV.age+=dt;
    if(!cars.includes(c)){CV.car=null;CV.next=200+rnd()*120;return;}   // drove out of range
    if(!c.stalled&&(c.dead||c.hp<175)){cvBurst(c);return;}
    if(!c.stalled&&CV.age>200&&!inView(c.x,c.z)){cars.splice(cars.indexOf(c),1);CV.car=null;CV.next=200+rnd()*120;return;}
    if(c.stalled&&CV.age>90&&!inView(c.x,c.z)&&distTo(c.x,c.z)>80){const i=cars.indexOf(c);if(i>=0&&c!==player.car)cars.splice(i,1);CV.car=null;CV.next=240+rnd()*120;}
    return;}
  if(G.state!=='play'||MS||G.story<1||heatLevel()>0)return;
  CV.next-=dt;if(CV.next>0)return;
  const v=cvSpawn();if(!v){CV.next=20;return;}
  CV.car=v;CV.age=0;CV.hp0=v.hp;toast('一辆运钞车开进了附近的街区：小地图上找「钞」，把它撞停','y');sfx('blip');
  if(!G.tips.cashvan){TIPS.cashvan=u=>'运钞车：撞它或者朝它开枪，撞停了后门会掉出钱袋，'+(u?'走过去或开车压过去':'走过去或开车压过去')+'就能捡；会招来警察';tip('cashvan');}
}
function cvBurst(c){
  c.stalled=true;c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.mission=false;const fx=Math.sin(c.h),fz=Math.cos(c.h);
  if(!c.dead)spawnPedAt(c.x+fz*2,c.z-fx*2,true);
  const n=4+(rnd()<0.5?1:0),bx=c.x-fx*(c.m.l/2+0.6),bz=c.z-fz*(c.m.l/2+0.6);
  for(let i=0;i<n;i++){const a=c.h+PI+(rnd()-0.5)*1.4,sp=3+rnd()*3;CV.bags.push({x:bx,z:bz,y:ground(bx,bz)+1.2,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp,vy:3+rnd()*2,t:60,v:250+Math.floor(rnd()*8)*50});}
  CV.n++;cvSave();if(G.heat<2)addHeat(2-G.heat);sfx('alert');banner('运钞车撞停了','钱袋掉了一地，快捡 · 警察已经在路上','y');
}
function cvSave(){kvSet('cashvan',{n:CV.n,total:CV.total});}
function cvDraw(){
  if(G.state==='title')return;const t=G.simT;
  for(const b of CV.bags){const dx=b.x-cam.x,dz=b.z-cam.z;if(dx*dx+dz*dz>150*150)continue;const bob=b.vy==null?Math.sin(t*3+b.x)*0.05:0;
    BO.push(b.x,b.y+bob,b.z,t*0.8+b.z,0.55,0.5,0.45,0,0.55,0.5,0.32,M.PLAIN);BO.push(b.x,b.y+0.3+bob,b.z,t*0.8+b.z,0.25,0.12,0.25,0,0.4,0.36,0.22,M.PLAIN);
    BO.push(b.x,b.y+0.02+bob,b.z,t*0.8+b.z,0.3,0.3,0.47,0,...CV_GOLD,M.EMIS);
    if(b.t>10||Math.sin(t*10)>0)BG.push(b.x,b.y+0.3,b.z,0,1.8,1.8,1.8,0,0.5,0.4,0.1,M.GLOW);}
  const c=CV.car;if(c&&!c.stalled&&!c.dead){const fx=Math.sin(c.h),fz=Math.cos(c.h),y=c.y+c.m.h+0.12,k=(t*3)%1<0.5;   // an amber beacon on the roof
    BO.push(c.x-fx*0.6,y,c.z-fz*0.6,c.h,0.35,0.2,0.35,0,k?1.6:0.5,k?1:0.3,0.1,M.EMIS);
    // a health bar over it once you have hit it
    if(c.hp<CV.hp0-1){const f=clamp((c.hp-175)/(CV.hp0-175),0,1);BO.push(c.x,y+1.4,c.z,cam.yaw+HPI,0.06,0.14,2*f,0,1,0.3+0.5*f,0.2,M.EMIS);}}
}
function cvMap(cx,to,dpr,big){
  const c=CV.car,R2=cx.canvas.width/2,ir=(big?9:6)*dpr;
  const mark=(x,z,ch,fill,pin)=>{let [sx,sy]=to(x,z);if(!big){const d=Math.hypot(sx-R2,sy-R2),m=R2-ir-2;if(d>m){if(!pin)return;sx=R2+(sx-R2)/d*m;sy=R2+(sy-R2)/d*m;}}iconChar(cx,sx,sy,ir,ch,fill);};
  if(c&&!c.dead&&!c.stalled)mark(c.x,c.z,'钞','#ffcf3a',true);
  for(const b of CV.bags)mark(b.x,b.z,'$','#7ee08a',false);
}
HOOKS.step.push(cvStep);HOOKS.draw.push(cvDraw);HOOKS.map.push(cvMap);
HOOKS.reset.push(()=>{CV.bags.length=0;});
Object.assign(HOOKS.ib,{CV,cvSpawn,cvBurst});
