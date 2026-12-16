// 直升机: a civilian helicopter you fly (海港直升机坪 on the east quay, from story 1), arcade flight, police helicopter from one star while you fly, 空中观光 (five rings over landmarks) with best time in kv('heli')
// The helicopter is a Car with m.k 'heli' (like 69_boat's boats): carDyn / carStatic / carEffects / drawCar / driveInput hand it to the
// functions below. Its y is the bottom of the skids. Flight: touch = stick (forward/back, turn) + 升/降 on the gas/brake slots; keys
// W/S forward/back, A/D turn, Space up, Shift down. It levels itself and hovers with no input, stops at a ceiling, and the air
// cushions it near the ground, so landing is gentle. Buildings (colliders 'b', the two ships, the lighthouse) stop it; a hard hit
// damages it and it can burn and explode. It can land on any flat roof or ground; only on the ground can you get out (not over water).
// While it flies, ground units cannot arrest you and the police helicopter (45_ai's HELI) chases you from one star.
MODELS.heli={w:2.4,h:2.6,l:6.4,max:34,acc:6,brk:6,rev:10,grip:6,mass:2400,k:'heli',bh:1};
ENGS.heli={elec:1,f0:150,f1:300,w1:'sawtooth',w2:'triangle',m2:0.3,m3:0,o2:1.5,lp:[650,1500],v:0.55,lope:0};
const HPAD={x:684.5,z:412,h:PI,kx:685.5,kz:399.5,cx:681.2,cz:399.5};   // the pad, the heading it is parked at, the kiosk and where you stand at it
const CHOP={car:null,ceil:160,noBust:false,jx:0,jy:0,best:null,runs:0,ms:null,wet:false,lab:false,cost:300,alt:0,warned:false,altEl:null};
{const s=kv('heli');if(s&&typeof s==='object'){if(typeof s.best==='number'&&s.best>0)CHOP.best=s.best;CHOP.runs=Math.max(0,s.runs|0);}}
const CHW=C3(0xf2f2ee),CHR=C3(0xd8322a),CHB=C3(0x2a2d33),CHY=C3(0xffc21a);
const isChop=c=>!!c&&c.m.k==='heli';
const chopPlayer=()=>isChop(player.car)?player.car:null;
const chopOpen=()=>G.story>=1;

// ---- what is solid up there: building colliders, plus the ships and the lighthouse (drawn without colliders) ----
const CHOBS=[[698,24,724,150,14],[701,132,721,142,24.5],[698,494,724,630,14],[701,612,721,622,24.5],[-44,-46,-38,-40,24.5],[-56,-58,-26,-28,1.6]].map(a=>({x0:a[0],z0:a[1],x1:a[2],z1:a[3],top:a[4],k:'b'}));
const CHQ=[];
function chopBoxes(x,z,r){query(x,z,r,CHQ);for(const o of CHOBS)if(x+r>=o.x0&&x-r<=o.x1&&z+r>=o.z0&&z-r<=o.z1)CHQ.push(o);return CHQ;}
const chopWater=(x,z)=>overWater(x,z)||!isLand(x,z);
// the surface the skids would sit on: the ground, a roof or a deck under it, or a cushion of air over the water
function chopFloor(x,z,y,dead){
  let g=ground(x,z),wet=chopWater(x,z);if(wet)g=dead?WL-2.2:WL+2.4;
  for(const o of chopBoxes(x,z,0.3)){if(o.k!=='b'||o.top>y+1.2||o.top<=g)continue;if(x>=o.x0-0.2&&x<=o.x1+0.2&&z>=o.z0-0.2&&z<=o.z1+0.2){g=o.top;wet=false;}}
  CHOP.wet=wet;return g;
}
// points of the body (local x, z, radius, height above the skids) that walls stop: cabin, nose, tail, the rotor's tips
const CHPTS=[[0,0.2,1.5,0.6],[0,2.3,0.9,0.9],[0,-4.6,0.6,1.6],[0,-6.4,0.5,1.8],[5.4,0,0.4,3.1],[-5.4,0,0.4,3.1],[0,5.4,0.4,3.1],[0,-5.4,0.4,3.1]];
function chopWalls(c){
  const cs=Math.cos(c.h),sn=Math.sin(c.h);let worst=0;
  for(let i=0;i<CHPTS.length;i++){const p=CHPTS[i],r=p[2];let px=c.x+p[0]*cs+p[1]*sn,pz=c.z-p[0]*sn+p[1]*cs;const py=c.y+p[3];
    for(const o of chopBoxes(px,pz,r)){
      if(o.k!=='b'||o.top<=py-0.4||o.top<=c.y+1.2)continue;
      const qx=clamp(px,o.x0,o.x1),qz=clamp(pz,o.z0,o.z1);let dx=px-qx,dz=pz-qz;const d2=dx*dx+dz*dz;if(d2>=r*r)continue;
      let nx,nz,dep;
      if(d2>1e-9){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;dep=r-d;}
      else{const l=px-o.x0,rr=o.x1-px,t=pz-o.z0,b=o.z1-pz,mn=Math.min(l,rr,t,b);
        if(mn===l){nx=-1;nz=0;dep=l+r;}else if(mn===rr){nx=1;nz=0;dep=rr+r;}else if(mn===t){nx=0;nz=-1;dep=t+r;}else{nx=0;nz=1;dep=b+r;}}
      dep=Math.min(dep,3);c.x+=nx*dep;c.z+=nz*dep;px+=nx*dep;pz+=nz*dep;
      const vn=c.vx*nx+c.vz*nz;
      if(vn<0){c.vx-=1.35*vn*nx;c.vz-=1.35*vn*nz;const tx=-nz,tz=nx,vt=c.vx*tx+c.vz*tz;c.vx-=vt*0.3*tx;c.vz-=vt*0.3*tz;
        if(i>=4)c.yr+=(p[0]*nz-p[1]*nx>0?1:-1)*Math.min(1.5,-vn*0.12);   // a rotor strike twists it
        worst=Math.max(worst,-vn);}
    }}
  if(worst>2)chopHit(c,worst);
}
function chopHit(c,imp){
  if(c.hitCd>0)return;c.hitCd=0.3;
  if(c===player.car||distTo(c.x,c.z)<60)sfx(imp>8?'crash':'thud',Math.min(1,imp/14));
  fxp('spark',c.x,c.y+1.6,c.z,c.vx,c.vz);
  if(c===player.car)cam.shake=Math.min(1,cam.shake+imp*0.05);
  if(imp>6&&!c.dead){c.hp-=(imp-6)*3.2;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
}

// ---- flight ----
function chopDyn(c,dt){
  const t=G.simT,fx=Math.sin(c.h),fz=Math.cos(c.h),driven=c.driver&&c.mode==='player'&&!c.dead;
  c.spool=damp(c.spool||0,driven?1:0,driven?1.1:0.35,dt);c.rot=(c.rot||0)+dt*(4+30*c.spool);
  const sp=c.spool,fl=chopFloor(c.x,c.z,c.y,c.dead),alt=c.y-fl,live=driven&&G.state==='play';
  let vf=c.vx*fx+c.vz*fz,vl=c.vx*fz-c.vz*fx;
  const fIn=live?c.fIn||0:0,tIn=live?c.tIn||0:0,lIn=live?c.lIn||0:0;
  if(c.landed){
    if(alt>0.25)c.landed=false;   // the roof or the ground went away under it
    else if(driven&&lIn>0.1&&sp>0.85&&G.state==='play'){c.landed=false;c.vy=1.5+lIn*2;sfx('blip',0.4);}
  }
  if(c.landed){
    const k=Math.exp(-6*dt);vf*=k;vl*=k;c.yr*=Math.exp(-8*dt);c.vy=0;c.y=fl;
    if(driven&&sp>0.6)c.yr=damp(c.yr,-tIn*0.9,4,dt);   // it can turn on the spot with the rotor running
  }else if(c.dead){
    c.vy-=9.8*dt;vf*=Math.exp(-0.3*dt);vl*=Math.exp(-0.3*dt);c.yr=damp(c.yr,2.4,1.5,dt);
  }else{
    const lift=sp*(driven?1:0.75);   // with nobody at the controls it sinks slowly (the rotor still turns)
    const vT=fIn>0?fIn*m_heli.max:fIn*10;
    vf=damp(vf,vT*lift,fIn?0.85:0.6,dt);vl=damp(vl,0,1.5,dt);
    const rate=lerp(1.7,1.15,clamp(Math.abs(vf)/m_heli.max,0,1));
    c.yr=damp(c.yr,-tIn*rate,3.5,dt);
    let vyT=lIn>0?lIn*9:lIn<0?lIn*8:0;
    if(!driven)vyT=-3;
    vyT=Math.min(vyT,(CHOP.ceil-c.y)*0.7);
    c.vy=damp(c.vy,vyT*lift,2.4,dt)-(1-lift)*9.8*dt;
    // ground effect: the air under the rotor slows the last metres of the way down
    if(c.vy<0&&alt<6&&lift>0.5)c.vy=Math.max(c.vy,-(0.9+alt*1.3));
  }
  c.vx=fx*vf+fz*vl;c.vz=fz*vf-fx*vl;
  c.av*=Math.exp(-3*dt);c.h+=(c.yr+c.av)*dt;
  const px=c.x,pz=c.z;c.x+=c.vx*dt;c.z+=c.vz*dt;
  c.x=clamp(c.x,-180,860);c.z=clamp(c.z,-180,890);
  if(!c.landed||c.spd>0.05)chopWalls(c);
  c.y+=c.vy*dt;
  const fl2=chopFloor(c.x,c.z,c.y,c.dead);c.wet=CHOP.wet;
  if(c.y<=fl2&&!c.landed){   // touchdown (over the water it only meets the cushion of air; a wreck goes under)
    const imp=-c.vy,hs=c.spd;c.y=fl2;c.vy=0;
    if(c.wet&&c.dead){c.landed=true;fxp('splash',c.x,WL,c.z);sfx('crash',0.6);c.vx*=0.3;c.vz*=0.3;}
    else if(!c.wet){c.landed=true;
      const hard=Math.max(imp-6,0)*9+Math.max(hs-11,0)*4;
      if(imp>2.5||hs>6){fxp('dust',c.x,c.y,c.z);sfx(hard>0?'crash':'land',Math.min(1,0.3+imp/10));if(c===player.car)cam.shake=Math.min(1,cam.shake+imp*0.06);}
      if(hard>0&&!c.dead){c.hp-=hard;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
      if(c.dead&&imp>4){c.vx*=0.4;c.vz*=0.4;}}
  }
  if(c.landed&&c.y>fl2+0.05&&fl2<c.y-0.25)c.landed=false;
  if(c.landed)c.y=fl2;
  // looks: the nose dips when it pulls forward, it banks into turns and levels itself when you let go
  const along=(vf-(c.vfs||0))/Math.max(dt,1e-3);
  let ptT=c.landed?0:clamp(fIn*0.16+along*0.012,-0.2,0.28),rlT=c.landed?0:clamp(tIn*0.22*clamp(Math.abs(vf)/12,0.35,1)-vl*0.01,-0.3,0.3);
  if(!c.landed&&!c.dead){ptT+=0.012*Math.sin(t*1.3+c.id);rlT+=0.012*Math.sin(t*1.7+c.id*2);}
  if(c.dead&&!c.landed){ptT=0.35;rlT=0.4;}
  c.bp=damp(c.bp,ptT,3,dt);c.br=damp(c.br,rlT,3,dt);c.bpv=c.brv=0;
  c.vfs=vf;c.slip=0;c.air=!c.landed;c.airT=0;c.hy=0;c.hyv=0;c.gvy=0;c.spin+=vf*dt;if(c.hitCd>0)c.hitCd-=dt;
  c.alt=c.y-fl2;
  c.gas=driven?clamp(0.35+Math.max(0,lIn)*0.5+Math.abs(fIn)*0.25,0,1)*sp:0;c.brake=0;
}
const m_heli=MODELS.heli;
function chopEffects(c,dt){
  const fx=Math.sin(c.h),fz=Math.cos(c.h);
  if(c.dead){c.deadT+=dt;if(c.deadT<9&&rnd()<dt*16)fxp('fire',c.x,c.y+1.4,c.z);if(c.deadT<20&&rnd()<dt*5)fxp('smoke',c.x,c.y+2,c.z);return;}
  if(c.hp<40&&rnd()<dt*(c.hp<20?12:5))fxp('smoke',c.x-fx*1.5,c.y+2.6,c.z-fz*1.5,c.vx,c.vz);
  if(c.hp<20){if(rnd()<dt*9)fxp('fire',c.x-fx*1.2,c.y+2.4,c.z-fz*1.2);c.burnT=(c.burnT||0)+dt;if(c.burnT>9&&!c.boomT)c.boomT=0.05;}
  // rotor wash: dust kicked up off the ground under it
  if((c.spool||0)>0.6&&c.alt<7&&!c.wet&&Math.hypot(c.x-cam.x,c.z-cam.z)<90&&rnd()<dt*10*(1-c.alt/7)){const a=rnd()*TAU,r=3+rnd()*3;fxp('dust',c.x+Math.cos(a)*r,c.y-c.alt,c.z+Math.sin(a)*r);}
}

// ---- drawing: the police helicopter's shape (45_ai heliDraw) in the car's frame, civilian colours, y 0 at the skids ----
// the body as one mesh (M.CAR): a rounded cabin lofted through elliptical sections, glass by where a face sits (windscreen part 1,
// side windows 3 and 4), a tapering tail boom; built in the frame chopDraw uses (y 0 at the cabin's middle), then centred and squeezed
const CHOPG=(()=>{const g=new Geo(),NN=14,CX=0,CY=0.025,CZ=-2.14,
  S=[[-6.9,0.13,0.15,0.6],[-4.6,0.2,0.22,0.45],[-2.9,0.34,0.36,0.36],[-2.25,0.75,0.78,0.2],[-1.8,1.05,1.0,0.08],[-0.8,1.2,1.1,0],[0.4,1.2,1.1,0],[1.35,1.1,1.0,-0.06],
     [2.05,0.82,0.82,-0.16],[2.45,0.42,0.5,-0.26],[2.6,0.06,0.1,-0.3]];
  const ring=([z,rx,ry,yc])=>{const o=[];for(let j=0;j<NN;j++){const a=j/NN*TAU,cs=Math.cos(a),sn=Math.sin(a),e=0.8;
    o.push([Math.sign(cs)*Math.abs(cs)**e*rx-CX,yc+Math.sign(sn)*Math.abs(sn)**e*ry-CY,z-CZ]);}return o;};
  const R=S.map(ring);
  for(let i=0;i<R.length-1;i++)for(let j=0;j<NN;j++){const j2=(j+1)%NN,q=[R[i][j],R[i+1][j],R[i+1][j2],R[i][j2]];
    const mx=(q[0][0]+q[2][0])/2,my=(q[0][1]+q[2][1])/2+CY,mz=(q[0][2]+q[2][2])/2+CZ;
    let k=0;if(mz>0.75&&my>-0.35)k=1;else if(mz>-0.9&&mz<=0.75&&my>0.05&&my<0.85)k=mx>0?3:4;else if(my<-0.8&&mz>-2.3)k=13;
    g.faceD(q,[mx,my-(S[i][3]+S[i+1][3])/2,0],WHITE3,k);}
  const T=R[0];g.faceD(T.slice().reverse(),[0,0,-1],WHITE3,0);
  return meshBatch(g.mesh(36,[2.4,2.3,9.52]),12);})();
function chopDraw(c,near){
  const col=c.dead?c.col:(c.col||CHW),st=c.dead?DARK:(c.stripe||CHR),rot=c.rot||0,nt=ENV.nt;
  setFrame(c.x,c.y+1.56,c.z,c.h,c.bp,c.br);
  {const r=rotF(0,0.025,-2.14);CHOPG.push(dX+r[0],dY+r[1],dZ+r[2],c.h,2.4,2.3,9.52,c.bp,col[0],col[1],col[2],M.CAR,c.br,0,c.dead?524288:0,0);}
  cB(0,1.0,-6.6,0.15,1.6,1.1,st,M.PLAIN);for(const s of [-1,1])cB(s*1.1,-1.5,0,0.12,0.12,4.2,DARK,M.PLAIN);
  cB(0,1.3,0,0.4,0.5,0.4,DARK,M.PLAIN);
  if(near){for(const s of [-1,1]){cB(s*1.205,-0.42,-0.3,0.02,0.16,3.4,st,M.PLAIN);for(const z of [-1.3,1.3])cB(s*1.05,-1.22,z,0.1,0.6,0.1,DARK,M.PLAIN);}
    cB(0,0.32,-6.1,0.06,0.5,0.9,st,M.PLAIN);}
  for(const a of [0,HPI])cBx(0,1.6,0,0.35,0.06,13,DARK,M.PLAIN,0,rot+a,0);
  cB(0.35,1.0,-6.6,0.06,1.6,0.25,DARK,M.PLAIN,rot*1.7);
  if(!c.dead&&(c.spool||0)>0.2){const on=(G.simT*1.6+c.id)%1<0.2;cB(0,1.65,-6.65,0.14,0.14,0.14,on?[1,0.15,0.1]:[0.35,0.05,0.04],on?M.EMIS:M.PLAIN);
    if(on&&nt>0.2){const r=rotF(0,1.65,-6.65);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,2,2,2,0,0.8*nt,0.1*nt,0.08*nt,M.GLOW);}
    if(near){cB(1.22,-0.6,1.8,0.06,0.12,0.12,[0.1,1,0.3],M.EMIS);cB(-1.22,-0.6,1.8,0.06,0.12,0.12,[1,0.1,0.08],M.EMIS);}}
  if(CHOP.ms&&CHOP.ms.boat===c&&near){cB(-0.55,0.55,1.0,0.5,0.45,0.4,[0.9,0.7,0.5],M.PLAIN);cB(-0.55,0.15,0.9,0.6,0.5,0.5,[0.95,0.45,0.6],M.PLAIN);}   // the tourist in the front seat
}
function chopDrawAll(){
  if(G.state==='title')return;const hood=CAM_MODES[G.camMode].hood;
  for(const c of cars){if(!isChop(c))continue;if(c===player.car&&hood&&!c.dead&&cam.inCar)continue;
    const dx=c.x-cam.x,dz=c.z-cam.z,d2=dx*dx+dz*dz;if(d2>(Q.dist+40)**2||!sphereIn(FR,c.x,c.y+1.6,c.z,7.5))continue;chopDraw(c,d2<4900);}
}

// ---- the pad on the east quay: concrete square, yellow ring and H, lights at the corners, a wind sock, the kiosk ----
{
  const list=[],X=HPAD.x,Z=HPAD.z,pc=C3(0x4a4d52),wc=C3(0xeef0f0),sign=addSignCell('helipad','海港直升机','#1d2f4a','#ffffff');
  list.push([X,0.16,Z,0,10.4,0.04,10.4,0,...pc,M.CONC]);
  for(let i=0;i<16;i++){const a=i/16*TAU;list.push([X+Math.sin(a)*3.9,0.185,Z+Math.cos(a)*3.9,a,1.6,0.02,0.32,0,...CHY,M.PLAIN]);}
  list.push([X-1,0.19,Z,0,0.45,0.02,3,0,...wc,M.PLAIN],[X+1,0.19,Z,0,0.45,0.02,3,0,...wc,M.PLAIN],[X,0.19,Z,0,1.6,0.02,0.45,0,...wc,M.PLAIN]);
  for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1],[-1,0],[1,0]])list.push([X+a*5,0.24,Z+b*5,0,0.22,0.14,0.22,0,0.2,1,0.35,M.EMIS]);
  list.push([X+4.6,2,Z+6.2,0,0.08,4,0.08,0,...PL.white,M.PLAIN],[X+4.6,3.7,Z+6.9,0,0.35,0.35,1.4,0.15,1,0.42,0.1,M.PLAIN]);   // wind sock
  const x0=683.5,x1=688,z0=397.5,z1=401.5;
  list.push([(x0+x1)/2,1.4,(z0+z1)/2,0,x1-x0,2.5,z1-z0,0,...wc,M.BLD2],[(x0+x1)/2,2.8,(z0+z1)/2,0,x1-x0+1,0.3,z1-z0+1,0,...CHR,M.PLAIN]);
  list.push([x0-0.12,3.45,(z0+z1)/2,-HPI,4.6,1.1,0.22,0,0.2,0.2,0.2,M.SIGN,0,sign]);
  list.push([x0-0.06,1.1,(z0+z1)/2,0,0.1,1.7,1.6,0,0.08,0.09,0.1,M.PLAIN]);
  xbox(list,X,Z,14);addCol(x0,z0,x1,z1,2.95,'b');addCol(X+4.5,Z+6.1,X+4.7,Z+6.3,4,'pole');
  mapPaint(c=>{c.fillStyle='rgba(60,64,70,.9)';c.fillRect(X-5.2,Z-5.2,10.4,10.4);c.strokeStyle='#ffc21a';c.lineWidth=0.9;c.beginPath();c.arc(X,Z,3.9,0,TAU);c.stroke();
    c.fillStyle='#fff';c.fillRect(X-1.25,Z-1.5,0.5,3);c.fillRect(X+0.75,Z-1.5,0.5,3);c.fillRect(X-1,Z-0.25,2,0.5);c.fillStyle='rgba(30,32,36,.7)';c.fillRect(x0,z0,x1-x0,z1-z0);});
}
function chopSpawn(){
  const c=new Car('heli',HPAD.x,HPAD.z,HPAD.h,'parked');c.col=CHW;c.stripe=CHR;c.spool=0;c.rot=rnd()*TAU;c.landed=true;c.hp=c.hpMax=120;
  c.y=chopFloor(c.x,c.z,1);cars.push(c);CHOP.car=c;return c;
}
const chopAlive=()=>{const c=CHOP.car;return !!(c&&!c.dead&&cars.includes(c));};
function padStep(){
  const c=CHOP.car,pp=player.car||player,alive=chopAlive();
  if(alive){if(c!==player.car&&c.mode==='parked'&&Math.hypot(c.x-HPAD.x,c.z-HPAD.z)>40&&Math.hypot(c.x-pp.x,c.z-pp.z)>160&&!inView(c.x,c.z)){cars.splice(cars.indexOf(c),1);CHOP.car=null;}return;}   // left far away: flown back to the pad
  if(c&&cars.includes(c)&&c===player.car)return;
  const d=Math.hypot(HPAD.x-pp.x,HPAD.z-pp.z);if(d>200||(d<80&&inView(HPAD.x,HPAD.z)))return;
  if(c&&c.dead&&(d<150||(cars.includes(c)&&Math.hypot(c.x-HPAD.x,c.z-HPAD.z)<12)))return;   // after a crash a new one comes only while you are away (or buy one at the kiosk)
  if(cars.some(o=>Math.hypot(o.x-HPAD.x,o.z-HPAD.z)<6))return;
  chopSpawn();
}
function chopBuy(){
  if(chopAlive()){toast('直升机就在坪上');return;}
  if(cars.some(o=>o!==CHOP.car&&!isChop(o)&&Math.hypot(o.x-HPAD.x,o.z-HPAD.z)<6)){toast('停机坪被占着，先把那辆车挪开','r');return;}
  if(G.money<CHOP.cost){toast('钱不够（$'+CHOP.cost+'）','r');sfx('fail');return;}
  G.money-=CHOP.cost;save();const o=CHOP.car;if(o){const i=cars.indexOf(o);if(i>=0)cars.splice(i,1);}
  chopSpawn();sfx('coin');toast('新的直升机已经停在坪上','y');
}

// ---- getting in and out ----
const _enterCarH=enterCar;
enterCar=function(c){
  if(!isChop(c))return _enterCarH(c);
  if(!chopOpen()){toast('海港直升机：完成第一个剧情任务后开放','r');sfx('fail');return;}
  _enterCarH(c);c.landed=c.landed!==false;cam.yaw=c.h;
  if(!G.tips.heli){TIPS.heli=u=>u?'开直升机：左手摇杆前后飞、左右转；右手「升」「降」；松手会自己悬停。落地后点「下飞机」':'开直升机：W/S 前后，A/D 转向，空格上升，Shift 下降；松手自动悬停。落地后按 F 下飞机';tip('heli');}
};
const _exitCarH=exitCar;
exitCar=function(force){
  const c=player.car;if(!isChop(c))return _exitCarH(force);
  const fl=chopFloor(c.x,c.z,c.y),alt=c.y-fl,gr=ground(c.x,c.z),wet=CHOP.wet;
  if(!force){
    if(wet){toast('水面上没法下飞机，先飞到陆地上');return;}
    if(!c.landed||alt>0.6){toast('先降落再下飞机');return;}
    if(c.spd>3){toast('先停稳再下飞机');return;}
    if(c.y>gr+1.2){toast('楼顶上下不去，降到地面再下飞机');return;}
    _exitCarH(false);return;}
  // thrown out (a crash, an explosion): you land on the ground below it
  c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.fIn=c.tIn=c.lIn=0;
  const high=c.y-gr;let q={x:c.x,z:c.z};if(chopWater(c.x,c.z))q=shoreSpot(c.x,c.z);
  else if(pointBlocked(q.x,q.z,0.5)){for(let r=1;r<=12;r++){let ok=false;for(let a=0;a<12;a++){const x=c.x+Math.cos(a/12*TAU)*r,z=c.z+Math.sin(a/12*TAU)*r;if(!pointBlocked(x,z,0.5)&&!chopWater(x,z)){q={x,z};ok=true;break;}}if(ok)break;}}
  Object.assign(player,{x:q.x,z:q.z,vx:c.vx*0.3,vz:c.vz*0.3,vy:0,air:false,state:'foot',car:null,h:c.h});player.y=ground(q.x,q.z);sfx('door');
  if(high>2)hurtPlayer(Math.min(45,high*1.5));
};

// ---- controls: read straight from keys / buttons / the stick (the stick's forward-back too, which the pedal layout drops) ----
addEventListener('pointermove',e=>{if(joy.id===null||e.pointerId!==joy.id)return;let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const r=Math.hypot(dx,dy),RR=56;if(r>RR){dx*=RR/r;dy*=RR/r;}CHOP.jx=dx/RR;CHOP.jy=-dy/RR;},true);
const _driveInputH=driveInput;
driveInput=function(){
  const c=player.car;if(!isChop(c))return _driveInputH();
  c.hb=false;c.nitroOn=false;c.brake=0;
  if(c.dead||G.freeze){c.fIn=c.tIn=c.lIn=0;c.steerIn=0;return;}
  let f=0,t=0,l=0;
  if(keys.KeyW||keys.ArrowUp)f+=1;if(keys.KeyS||keys.ArrowDown)f-=1;if(keys.KeyA||keys.ArrowLeft)t-=1;if(keys.KeyD||keys.ArrowRight)t+=1;
  if(keys.Space||btn.gas)l+=1;if(keys.ShiftLeft||keys.ShiftRight||btn.brk)l-=1;
  if(joy.id!==null){const dz=v=>Math.abs(v)<0.12?0:(v-Math.sign(v)*0.12)/0.88;f+=dz(CHOP.jy);t+=dz(CHOP.jx);}else{CHOP.jx=CHOP.jy=0;}
  c.fIn=clamp(f,-1,1);c.tIn=clamp(t,-1,1);c.lIn=clamp(l,-1,1);c.steerIn=c.tIn;
};

// ---- camera: behind and above, follows the heading; 近景/标准/远景 change the distance, 车头 is the cockpit ----
const _updateCameraH=updateCamera;
updateCamera=function(dt){
  const c=chopPlayer();if(!c||G.state==='title'||cam.shot)return _updateCameraH(dt);
  const asp=cv.clientWidth/Math.max(1,cv.clientHeight),mode=CAM_MODES[G.camMode],sp=c.spd;
  if(cam.dx||cam.dy){const k=0.006*G.camSens;cam.yaw-=cam.dx*k;cam.ptch=clamp(cam.ptch+cam.dy*k*0.7,-0.22,0.8);cam.dx=cam.dy=0;cam.dragT=1.8;}
  cam.dragT-=dt;
  if(mode.hood&&!c.dead&&!lookBack()){const r=rotP(0,1.95,2.35,c.h,c.bp,c.br),fx=Math.sin(c.h),fz=Math.cos(c.h);
    cam.x=c.x+r[0];cam.y=c.y+1.56+r[1];cam.z=c.z+r[2];cam.yaw=c.h;cam.ptch=0;cam.dragT=0;cam.inCar=true;cam.occ=1;
    const la=30;cam.tx=cam.x+fx*la;cam.tz=cam.z+fz*la;cam.ty=cam.y-3-Math.tan(c.bp)*la;
    cam.fov=damp(cam.fov,clamp(2*Math.atan(Math.tan(0.82)/asp),0.85,1.35),4,dt);cam.d=damp(cam.d??5,8,4,dt);
    if(cam.shake>0){cam.y+=(rnd()-0.5)*cam.shake*0.4;cam.shake*=Math.exp(-dt*6);if(cam.shake<0.01)cam.shake=0;}return;}
  const kd=[0.8,1,1.45,1][G.camMode]||1,dT=(13+Math.min(sp,35)*0.12)*kd,elT=0.3+(c.landed?-0.08:0);
  const first=!cam.inCar||!cam.chop;cam.inCar=true;cam.chop=true;
  cam.d=damp(cam.d,dT,first?2.2:3,dt);cam.el=damp(cam.el??elT,elT,3,dt);cam.side=damp(cam.side,0,4,dt);cam.lh=damp(cam.lh,2.2,4,dt);
  let want=c.h;if(sp>6&&(c.vfs||0)>0){const va=Math.atan2(c.vx,c.vz);want=c.h+angDiff(c.h,va)*0.4;}
  if(cam.dragT<=0){cam.yaw=dampAng(cam.yaw,want,2+Math.min(sp,30)*0.03,dt);cam.ptch=damp(cam.ptch,0,1.2,dt);}
  if(lookBack()){cam.lbOn=true;cam.yaw=want+PI;cam.dragT=0;cam.ptch=0;}else if(cam.lbOn){cam.lbOn=false;cam.yaw=want;}
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),px=c.x,pz=c.z,ly=c.y+2.2;
  const el=cam.el+cam.ptch,dh=cam.d*Math.cos(el),dv=cam.d*Math.sin(el)+1;
  let ex=px-fx*dh,ez=pz-fz*dh,ey=ly+dv,fr=1;
  for(let i=1;i<=10;i++){const u=i/10,x=lerp(px,ex,u),z=lerp(pz,ez,u),y=lerp(ly,ey,u);let hit=false;
    for(const o of chopBoxes(x,z,0.4))if(o.k==='b'&&o.top>y&&x>o.x0-0.4&&x<o.x1+0.4&&z>o.z0-0.4&&z<o.z1+0.4){hit=true;break;}
    if(hit){fr=Math.max(0.12,(i-1)/10);break;}}
  cam.occ+=(fr-cam.occ)*Math.min(1,dt*(fr<cam.occ?16:2.5));
  ex=lerp(px,ex,cam.occ);ez=lerp(pz,ez,cam.occ);ey=Math.max(lerp(ly,ey,cam.occ),ground(ex,ez)+0.8);
  if(Math.hypot(cam.x-ex,cam.z-ez)>40||Math.abs(cam.y-ey)>25){cam.x=ex;cam.y=ey;cam.z=ez;}
  else{const k=1-Math.exp(-dt*12);cam.x+=(ex-cam.x)*k;cam.y+=(ey-cam.y)*k;cam.z+=(ez-cam.z)*k;}
  const ahead=3+clamp(sp*0.08,0,3);cam.tx=px+fx*ahead;cam.ty=ly-0.4;cam.tz=pz+fz*ahead;
  cam.fov=damp(cam.fov,clamp(2*Math.atan(Math.tan(0.8)/asp),0.85,1.32)+clamp((sp-10)/30,0,1)*0.1,4,dt);
  if(cam.shake>0){cam.x+=(rnd()-0.5)*cam.shake;cam.y+=(rnd()-0.5)*cam.shake;cam.shake*=Math.exp(-dt*6);if(cam.shake<0.01)cam.shake=0;}
};

// ---- the rest of the world's own functions that meet a helicopter ----
const _carDynH=carDyn;carDyn=function(c,dt){if(c.m.k==='heli')chopDyn(c,dt);else _carDynH(c,dt);};
const _carStaticH=carStatic;carStatic=function(c){if(c.m.k!=='heli')_carStaticH(c);};
const _carEffectsH=carEffects;carEffects=function(c,dt){if(c.m.k==='heli')chopEffects(c,dt);else _carEffectsH(c,dt);};
const _drawCarH=drawCar;drawCar=function(c,near){if(c.m.k!=='heli')_drawCarH(c,near);};   // drawn in chopDrawAll (the world's culling looks at y 1.5)
const _engClassH=engClass;engClass=function(c){return c.m.k==='heli'?'heli':_engClassH(c);};
const _engineVoiceH=engineVoice;engineVoice=function(E,car,t){if(E!==ENGS.heli)return _engineVoiceH(E,car,t);
  const e=AU.eng;e.o1.type=E.w1;e.o2.type=E.w2;e.g2.gain.setTargetAtTime(E.m2,t,0.05);e.g3.gain.setTargetAtTime(E.m3,t,0.05);
  if(!G.sound||AU.ctx.state!=='running'||car.dead)return;noise(1.2,500,0.1);tone('sawtooth',50,160,1.6,0.035);};   // the turbine winds up
const _hornKindH=hornKind;hornKind=function(c){return c.m.k==='heli'?'air':_hornKindH(c);};
const _auUpdateH=auUpdate;auUpdate=function(){_auUpdateH();
  const c=AU.ctx;if(!c||!AU.rotor||c.state!=='running'||G.state!=='play')return;const pp=refPoint();let g=0;
  for(const o of cars)if(isChop(o)&&!o.dead&&(o.spool||0)>0.05){const d=Math.hypot(o.x-pp.x,o.z-pp.z,o.y-(pp.y||0));if(d<160)g=Math.max(g,o.spool*(o===player.car?0.3:0.26*(1-d/160)));}
  if(HELI.on){const d=Math.hypot(HELI.x-pp.x,HELI.z-pp.z);if(d<200)g=Math.max(g,0.25*(1-d/200));}
  if(g>0)AU.rotor.g.gain.setTargetAtTime(g*(0.6+0.4*Math.abs(Math.sin(G.simT*22))),c.currentTime,0.02);};
// no arrests from the ground while it flies; no roadblocks; no drift or near-miss cash in the air; the GPS line goes straight
const _policeTickH=policeTick;policeTick=function(dt){const c=chopPlayer();if(!c||c.landed)return _policeTickH(dt);CHOP.noBust=true;try{_policeTickH(dt);}finally{CHOP.noBust=false;}G.bustT=0;};
const _bustedH=busted;busted=function(){if(CHOP.noBust)return;_bustedH();};
const _roadblockStepH=roadblockStep;roadblockStep=function(dt){if(chopPlayer()){RB_T=Math.max(RB_T,8);return;}_roadblockStepH(dt);};
const _scoringH=scoring;scoring=function(dt){if(chopPlayer()){G.drift=0;return;}_scoringH(dt);};
const _gpsRouteH=gpsRoute;gpsRoute=function(x0,z0,x1,z1){return chopPlayer()?[[x0,z0],[x1,z1]]:_gpsRouteH(x0,z0,x1,z1);};
// the police helicopter: up from one star while you fly, it climbs with you and keeps you in sight from up to 60 m away
const _heliStepH=heliStep;
heliStep=function(dt){
  const c=chopPlayer(),lvl=heatLevel();
  if(!c||c.landed||lvl<1||G.state!=='play')return _heliStepH(dt);
  if(!HELI.on||HELI.leave){if(!HELI.on){const a=rnd()*TAU;HELI.x=c.x+Math.sin(a)*170;HELI.z=c.z+Math.cos(a)*170;HELI.y=Math.max(60,c.y+20);HELI.vx=HELI.vz=0;toast('警方直升机追上来了！','r');sfx('alert');}HELI.on=true;HELI.leave=false;}
  const seen=G.seenT<0.5||!G.lastSeen,ls=seen?c:G.lastSeen,a=G.simT*0.45,tx=ls.x+Math.sin(a)*18,tz=ls.z+Math.cos(a)*18;
  const dx=tx-HELI.x,dz=tz-HELI.z,d=Math.hypot(dx,dz)||1,want=Math.min(29,d*0.9);
  HELI.vx=damp(HELI.vx,dx/d*want,1.3,dt);HELI.vz=damp(HELI.vz,dz/d*want,1.3,dt);HELI.x+=HELI.vx*dt;HELI.z+=HELI.vz*dt;
  HELI.y=damp(HELI.y,clamp((seen?c.y:HELI.y)+14,40,CHOP.ceil+12),0.8,dt);
  if(Math.hypot(HELI.vx,HELI.vz)>1)HELI.h=dampAng(HELI.h,Math.atan2(HELI.vx,HELI.vz),2,dt);HELI.rot+=dt*28;
  HELI.sees=Math.hypot(c.x-HELI.x,c.z-HELI.z)<60&&Math.abs(HELI.y-c.y)<50;
};

// ---- 空中观光: take a tourist from the pad through five rings over the landmarks and land back on the pad in time ----
const TOUR={name:'空中观光',limit:120,cash:500,first:500,ring:7.5,
  rings:[{x:722,y:21,z:350,n:'码头吊机',s:'哇，吊臂就在头顶上！'},{x:560,y:12,z:476,n:'运河桥',s:'贴着桥面飞过去，刺激！'},{x:532,y:68,z:588,n:'电视塔',s:'这就是天天上直播的那座塔？'},
    {x:210,y:45,z:697,n:'海滨摩天轮',s:'从上面看摩天轮，比坐它还过瘾。'},{x:308,y:128,z:350,n:'中心大楼',s:'整个铁湾都在脚下了！'}]};
{let px=HPAD.x,pz=HPAD.z;for(const r of TOUR.rings){r.yw=Math.atan2(r.x-px,r.z-pz);px=r.x;pz=r.z;}}
function startTour(){
  const c=player.car;if(MS||!isChop(c)||c.dead||!chopOpen())return;
  MS={side:true,k:'tour',site:{cd:0},stage:0,t:TOUR.limit,timed:true,c3:C3(0x7ad3ff),tip:0,ents:{},title:TOUR.name,text:'',ci:0,boat:c,el:0};
  MS.target={x:TOUR.rings[0].x,z:TOUR.rings[0].z};CHOP.ms=MS;tourText(MS);sfx('door');
  say([['kehu','师傅，带我在铁湾上空转一圈：五个景点，飞完送我回坪上。'+(CHOP.best?'听说最快有人 '+tfmt(CHOP.best)+' 就飞完了。':'')]]);
  banner(TOUR.name,'穿过 5 个光环，再降落回停机坪 · 限时 '+TOUR.limit+' 秒','y');
}
function tourText(ms){const r=TOUR.rings[ms.ci];ms.text=r?'光环 '+(ms.ci+1)+'/5 · '+r.n+' · 高度 '+Math.round(r.y)+'m':'送游客回停机坪降落';}
function tourStep(dt){
  const ms=CHOP.ms;if(!ms)return;if(MS!==ms){CHOP.ms=null;return;}
  const c=player.car;ms.el+=dt;
  if(ms.boat.dead){endMission(false,'直升机毁了');CHOP.ms=null;return;}
  if(c!==ms.boat){ms.away=(ms.away||0)+dt;ms.text='回到直升机上（'+Math.max(0,Math.ceil(6-ms.away))+'s）';if(ms.away>6){endMission(false,'游客被丢下了');CHOP.ms=null;}return;}
  if(ms.away){ms.away=0;tourText(ms);}
  const r=TOUR.rings[ms.ci];
  if(r){if(Math.hypot(c.x-r.x,c.y+1.5-r.y,c.z-r.z)<TOUR.ring+1){ms.ci++;sfx('cp');toast('游客：'+r.s);const nx=TOUR.rings[ms.ci];ms.target=nx?{x:nx.x,z:nx.z}:{x:HPAD.x,z:HPAD.z};tourText(ms);}}
  else if(c.landed&&Math.hypot(c.x-HPAD.x,c.z-HPAD.z)<7&&c.spd<2)tourDone(ms);
}
function tourDone(ms){
  const t=ms.el,old=CHOP.best,rec=!old||t<old,cash=TOUR.cash+Math.round(Math.max(0,ms.t)*6)+(CHOP.runs?0:TOUR.first);
  if(rec)CHOP.best=Math.round(t*10)/10;CHOP.runs++;kvSet('heli',{best:CHOP.best,runs:CHOP.runs});
  G.money+=cash;G.stats.missions++;MS=null;CHOP.ms=null;sfx('ok');save();
  say([['kehu','太值了！下次还坐你的飞机。']]);
  banner('空中观光 · '+tfmt(t),(rec&&old?'新纪录 · ':'')+'+$'+fmt(cash),'y');
}

// ---- hooks ----
function chopCtx(pp){
  if(G.state!=='play')return null;const c=player.car;
  if(isChop(c)&&!c.dead&&!MS&&c.landed&&Math.hypot(pp.x-HPAD.x,pp.z-HPAD.z)<14&&chopOpen())return {label:'空中观光：接游客',fn:startTour};
  if(!c&&Math.hypot(pp.x-HPAD.cx,pp.z-HPAD.cz)<4.5){
    if(!chopOpen())return {label:'海港直升机（完成第一个剧情任务后开放）',fn:()=>{toast('完成第一个剧情任务后开放');sfx('blip');}};
    if(!chopAlive())return {label:'海港直升机：再要一架 $'+CHOP.cost,fn:chopBuy};}
  return null;
}
function chopStep(dt){
  padStep();tourStep(dt);
  const c=chopPlayer();
  if(c&&!c.dead&&!c.landed&&heatLevel()>0&&!CHOP.warned){CHOP.warned=true;toast('通缉中起飞：警方直升机会一直跟着你','r');}
  if(!c||heatLevel()===0)CHOP.warned=false;
}
const _hb=()=>$('tHb'),_tn=()=>$('tNit');
function chopHud(){
  const car=player.car,inH=isChop(car)&&G.state!=='title';
  if(!CHOP.altEl){const s=$('speedo');if(s){const e=document.createElement('div');e.id='hAlt';e.style.cssText='font-size:14px;font-weight:700;margin-top:4px;opacity:.9';e.hidden=true;s.appendChild(e);CHOP.altEl=e;}}
  const ae=CHOP.altEl;
  if(ae){show(ae,inH);if(inH){CHOP.alt=Math.max(0,Math.round(car.y-ground(car.x,car.z)));setText(ae,'高度 '+CHOP.alt+' m'+(car.y>=CHOP.ceil-0.5?' · 已到顶':''));}}
  show($('nit'),!inH);
  if(useTouch){
    if(inH){show($('tGas'),true);show($('tBrk'),true);show(_hb(),false);show(_tn(),false);show($('tHorn'),false);setText($('tGas'),'升');setText($('tBrk'),'降');setText($('tEnter'),'下飞机');
      setText($('joyHint'),'拖动：前后飞\n左右转向');
      if(joy.id!==null){const k=$('knob');k.style.transform=`translate(${(CHOP.jx*56).toFixed(1)}px,${(-CHOP.jy*56).toFixed(1)}px)`;}
      CHOP.lab=true;}
    else{if(CHOP.lab){CHOP.lab=false;setText($('tGas'),'油门');setText($('tBrk'),'刹车');setText($('joyHint'),car&&G.drive==='pedal'?'左右拖动\n转向':'按住拖动\n移动');}
      if(!car&&player.state==='foot'&&G.state==='play'&&isChop(nearestCar()))setText($('tEnter'),'上直升机');}
  }else if(!car&&player.state==='foot'&&G.state==='play'&&!contextAction()&&isChop(nearestCar()))setText($('pl'),'上直升机');
}
function chopMap(c,to,dpr,big){
  const R2=c.canvas.width/2,ir=(big?9:6)*dpr,[sx,sy]=to(HPAD.x,HPAD.z);
  if(big||Math.hypot(sx-R2,sy-R2)<=R2-ir-2){iconChar(c,sx,sy,ir,'机',chopOpen()?'#7ad3ff':'#8a9099');
    if(big){c.font=`600 ${Math.round(12*dpr)}px ${FONT_ZH}`;c.textAlign='right';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';const t='海港直升机坪 · 空中观光',tx=sx-ir-4*dpr;c.strokeText(t,tx,sy+ir*1.6);c.fillStyle='#fff';c.fillText(t,tx,sy+ir*1.6);c.textAlign='center';}}
  const ch=CHOP.car;if(ch&&!ch.dead&&ch!==player.car&&cars.includes(ch)&&Math.hypot(ch.x-HPAD.x,ch.z-HPAD.z)>12){const [hx,hy]=to(ch.x,ch.z);if(big||Math.hypot(hx-R2,hy-R2)<R2-4){c.fillStyle='#7ad3ff';c.fillRect(hx-3*dpr,hy-3*dpr,6*dpr,6*dpr);}}
  const ms=CHOP.ms;if(ms&&MS===ms)for(let i=ms.ci+1;i<TOUR.rings.length;i++){const r=TOUR.rings[i],[rx,ry]=to(r.x,r.z);if(!big&&Math.hypot(rx-R2,ry-R2)>R2-5)continue;c.beginPath();c.arc(rx,ry,(big?6:4)*dpr,0,TAU);c.lineWidth=2*dpr;c.strokeStyle='rgba(122,211,255,.8)';c.stroke();}
  const hc=chopPlayer();
  if(hc&&!big){   // altitude on the minimap: a gauge up the left edge and the height in metres
    const a=clamp((hc.y-ground(hc.x,hc.z))/CHOP.ceil,0,1),x=R2*0.32,y0=R2*1.55,y1=R2*0.45;
    c.lineCap='round';c.lineWidth=5*dpr;c.strokeStyle='rgba(0,0,0,.45)';c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke();
    c.strokeStyle='#7ad3ff';c.beginPath();c.moveTo(x,y0);c.lineTo(x,lerp(y0,y1,a));c.stroke();c.lineCap='butt';
    const t='↑'+Math.round(hc.y-ground(hc.x,hc.z))+'m';c.font=`800 ${Math.round(11*dpr)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText(t,R2,R2*1.72);c.fillStyle='#fff';c.fillText(t,R2,R2*1.72);}
}
function ringDraw(r,k,cur){
  const R=TOUR.ring,n=16,seg=2*PI*R/n*1.08,cs=Math.cos(r.yw),sn=Math.sin(r.yw),rx=-cs,rz=sn;   // right = (-cos, sin)
  const col=cur?[0.48*k+0.1,0.85*k,1*k]:[0.9*k,0.75*k,0.3*k];
  for(let i=0;i<n;i++){const a=i/n*TAU,ox=Math.cos(a)*R,oy=Math.sin(a)*R;BO.push(r.x+rx*ox,r.y+oy,r.z+rz*ox,r.yw,seg,0.55,0.55,0,col[0],col[1],col[2],M.EMIS,HPI-a,0);}
  if(cur){const p=0.5+0.5*Math.sin(G.simT*5);BG.push(r.x,r.y,r.z,0,R*1.4,R*1.4,R*1.4,0,0.1*p,0.25*p,0.35*p,M.GLOW);}
}
function chopDrawHook(){
  chopDrawAll();
  const ms=CHOP.ms;if(!ms||MS!==ms)return;
  for(let i=ms.ci;i<Math.min(ms.ci+2,TOUR.rings.length);i++){const r=TOUR.rings[i],dx=r.x-cam.x,dz=r.z-cam.z;if(dx*dx+dz*dz>(Q.dist+120)**2||!sphereIn(FR,r.x,r.y,r.z,TOUR.ring+1))continue;ringDraw(r,i===ms.ci?1:0.5,i===ms.ci);}
  if(ms.ci>=TOUR.rings.length)BG.push(HPAD.x,0.3,HPAD.z,0,9,0.02,9,0,0.5,0.85,1,M.RING);
}
HOOKS.step.push(chopStep);HOOKS.ctx.push(chopCtx);HOOKS.draw.push(chopDrawHook);HOOKS.map.push(chopMap);HOOKS.hud.push(chopHud);
HOOKS.reset.push(()=>{CHOP.ms=null;CHOP.jx=CHOP.jy=0;const c=CHOP.car;if(c&&cars.includes(c)&&(c===player.car||!c.landed||c.dead)){if(c===player.car){c.mode='parked';c.driver=false;}const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);CHOP.car=null;}});
// phone: the pad in 去哪玩
{const _go=phGo;phGo=function(L){_go(L);const lock=chopOpen()?null:'完成第一个剧情任务后开放';
  L.appendChild(el('div','phH','直升机'));
  phRow(L,'海港直升机坪 · 港口区',lock||('开直升机，接游客「空中观光」'+(CHOP.best?' · 最快 '+tfmt(CHOP.best):'')),'导航',lock?null:()=>{G.wp={x:HPAD.cx-2,z:HPAD.cz};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');},!!lock);};}
HOOKS.ib.heli={CHOP,HPAD,TOUR,chopSpawn,chopBuy,chopFloor,chopPlayer,startTour,isChop,padStep};
