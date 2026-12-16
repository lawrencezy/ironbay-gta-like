// 快艇: speedboats on the harbour water (铁湾游艇会 on the east quay, two more along the shore), police boats from two stars, 水上计时赛 with best time in kv('boat')
// Boats are Cars with m.k 'boat': carDyn / carStatic / carEffects / drawCar hand them to the functions below, so every car keeps its
// own rules (a car that comes down on the water still sinks; a boat never counts as sunk). Water is everything off the island, the
// canal between its bridges (the piers block it) and clear of the two ships at the quay; a boat that meets land, a quay or a ship
// stops there softly. Getting out puts you on the nearest bit of shore (a short fade and 游回岸边 when it is more than a few metres).
// Police on the water: the units ashore cannot arrest you (they wait at the quay and their officers shoot from there); from two
// stars a police boat comes after you (two boats from four stars) and can arrest you when you stop next to it; the helicopter still
// follows from three stars. Wrappers below are reassignments of the world's own functions (like 68_vigil's addHeat).
const WL=-1.2,BY=WL-0.45;   // water surface; a boat's y sits under it (so cars on the quay and the ground's own rules leave it alone)
MODELS.speedboat={w:2.3,h:2.4,l:6.4,max:30,acc:7.6,brk:6.5,rev:5.5,grip:6,mass:1500,k:'boat',bh:0.75,seat:0.86,rb:0.75};
MODELS.polboat={w:2.5,h:2.6,l:7.2,max:31,acc:7.6,brk:7,rev:5.5,grip:6,mass:2200,k:'boat',bh:0.8,seat:0.86,rb:0.35,pol:1};
ENGS.boat={f0:30,f1:118,r:[0.32,0.62,0.9],w1:'sawtooth',w2:'square',m2:0.55,m3:0.45,o2:0.5,lp:[300,1500],v:1.2,lope:0.35};
const BOATCOL=[0xf4f4f0,0xf4f4f0,0xd8322a,0x1d3f7a,0xf2c230,0x19a7a0,0x26282c].map(C3),BOATST=[0xd8322a,0x1f8fff,0xf2c230,0x19b37a,0x141414].map(C3);
const BW=C3(0xf2f2ee),BHULL=C3(0x23282f),BSEAT=C3(0xcdb58a),BFLOOR=C3(0x5d5f62),BCHR=C3(0xb8bcc2),BORG=C3(0xff6a1a),BNAVY=C3(0x183a74);
const BOAT={slots:[],pol:[],bustT:0,polT:3,wake:[],noBust:false};
const isBoat=c=>!!c&&c.m.k==='boat';
const boatPlayer=()=>isBoat(player.car)?player.car:null;

// ---- where the water is ----
const BSHIPS=[[698,24,724,150],[698,494,724,630]],BROCK=[-57,-59,-25,-27],BLIM=[-105,-105,865,865];
function isLand(x,z){
  if(x<BLIM[0]||x>BLIM[2]||z<BLIM[1]||z>BLIM[3])return true;   // the open sea ends here (the edge of the map)
  if(x>=XMIN&&x<=XMAX&&z>=ZMIN&&z<=ZMAX+10)return !(z>CANAL0+0.3&&z<CANAL1-0.3&&Math.abs(x-Math.round(x/P)*P)>R/2+0.3);
  for(const s of BSHIPS)if(x>s[0]&&x<s[2]&&z>s[1]&&z<s[3])return true;
  return x>BROCK[0]&&x<BROCK[2]&&z>BROCK[1]&&z<BROCK[3];
}
const landNear=(x,z,r)=>isLand(x,z)||isLand(x+r,z)||isLand(x-r,z)||isLand(x,z+r)||isLand(x,z-r);
function waterLOS(x0,z0,x1,z1,r){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/3);for(let i=1;i<n;i++){const t=i/n;if(landNear(lerp(x0,x1,t),lerp(z0,z1,t),r))return false;}return true;}
// hull points as shares of width and length: bow, shoulders, beam, stern corners
const BHP=[[0,0.5],[0.36,0.3],[-0.36,0.3],[0.5,-0.05],[-0.5,-0.05],[0.46,-0.5],[-0.46,-0.5]],HH=[0,0];
function hullHit(c,x,z,h){const cs=Math.cos(h),sn=Math.sin(h),m=c.m;
  for(const p of BHP){const lx=p[0]*m.w,lz=p[1]*m.l,px=x+lx*cs+lz*sn,pz=z-lx*sn+lz*cs;if(isLand(px,pz)){HH[0]=px;HH[1]=pz;return true;}}return false;}
// which way is open water from a point of land the hull touched
function landNormal(px,pz,cx,cz){let nx=(isLand(px-1.2,pz)?1:0)-(isLand(px+1.2,pz)?1:0),nz=(isLand(px,pz-1.2)?1:0)-(isLand(px,pz+1.2)?1:0);
  if(!nx&&!nz){nx=cx-px;nz=cz-pz;}const l=Math.hypot(nx,nz)||1;return [nx/l,nz/l];}

// ---- the boat itself ----
function spawnBoat(model,x,z,h,mode='parked'){
  const c=new Car(model,x,z,h,mode);c.y=BY;c.driver=mode!=='parked';
  if(model==='polboat'){c.col=BW;c.stripe=BNAVY;c.rider={};dressUp(c.rider);Object.assign(c.rider,{shirt:C3(0x2c4a7a),pants:C3(0x1c2533),jk:null,hs:4,cap:C3(0x1b2a44),skirt:false,phone:false});}
  else{c.col=pick(BOATCOL);c.stripe=pick(BOATST);if(c.stripe===c.col)c.stripe=BW;}
  cars.push(c);return c;
}
function boatBump(c,imp,x,z){
  if(c.hitCd>0)return;c.hitCd=0.3;wakeSplash(x,z,Math.min(1,imp/12));
  if(c===player.car||distTo(x,z)<40)sfx(imp>9?'crash':'thud',Math.min(1,imp/16));
  if(c===player.car)cam.shake=Math.min(0.8,cam.shake+imp*0.03);
  if(imp>7&&!c.dead){c.hp-=(imp-7)*2;if(c.hp<=0&&!c.boomT)c.boomT=0.05;}
}
function boatDyn(c,dt){
  const m=c.m,t=G.simT;
  if(c.dead){   // a wreck: drifts to a stop and goes down slowly (it is never 'sunk' the way a car is)
    c.sinkY=Math.min(2.6,(c.sinkY||0)+dt*0.3);const k=Math.exp(-1.5*dt);c.vx*=k;c.vz*=k;c.yr*=k;
    const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;if(!hullHit(c,nx,nz,c.h)){c.x=nx;c.z=nz;}else c.vx=c.vz=0;
    c.y=BY-c.sinkY;c.bp=damp(c.bp,0.12,0.6,dt);c.br=damp(c.br,0.22,0.6,dt);c.slip=0;c.vfs=0;return;}
  if(hullHit(c,c.x,c.z,c.h)){const n=landNormal(HH[0],HH[1],c.x,c.z);c.x+=n[0]*0.25;c.z+=n[1]*0.25;}   // pushed onto land by a collision
  const fx=Math.sin(c.h),fz=Math.cos(c.h);
  let vf=c.vx*fx+c.vz*fz,vl=c.vx*fz-c.vz*fx;
  const driven=c.driver&&c.mode!=='parked';
  let gas=0,brk=0,st=0,hb=false;if(driven){gas=c.gas;brk=c.brake;st=c.steerIn;hb=c.hb;}
  const boost=c.nitroOn&&driven?1:0,vmax=m.max*(c.mode==='pboat'?POL_MUL:1)*(1+0.2*boost);
  let a=0;
  if(gas>0){if(vf<-0.5)a+=m.brk*gas;else a+=m.acc*gas*Math.max(0,1-(Math.max(0,vf)/vmax)**3)*(1+0.5*boost);}
  const rv=driven&&((c.mode==='player'&&G.state==='play'&&!G.freeze)||c.revT>0);
  if(brk>0){if(vf>0.5)a-=m.brk*brk;else if(rv){if(vf>-m.rev)a-=m.acc*0.55*brk;}else if(vf<-0.5)a+=m.brk*brk;}
  a-=vf*(0.02+Math.abs(vf)*0.0028);   // the water holds it back
  let v2=vf+a*dt;
  if(!driven||(gas<0.01&&brk<0.01)){const fr=driven?0.9:2.4;v2-=Math.sign(v2)*Math.min(Math.abs(v2),fr*dt);}
  if(hb)v2-=Math.sign(v2)*Math.min(Math.abs(v2),2.6*dt);
  if(brk>0&&vf>0.5&&v2<0)v2=0;
  vf=v2;
  const sp=Math.abs(vf),dir=vf<-0.3?-1:1;
  c.steer=damp(c.steer,st,st===0?6:4.5,dt);
  // the rudder bites with speed or thrust; the 手刹 (cut and slide) turns it on the spot
  const auth=clamp(0.3+sp/8,0.3,1)*(driven&&(gas>0.05||sp>2)?1:0.4),rate=lerp(1.2,0.8,clamp(sp/m.max,0,1))*(hb?1.75:1);
  c.yr=damp(c.yr,driven?-c.steer*rate*auth*dir:0,hb?4.5:2.8,dt);
  vl*=Math.exp(-(hb?0.8:2.4)*dt);
  vf-=Math.sign(vf)*Math.min(Math.abs(vf),Math.abs(c.yr)*sp*0.05*(hb?2:1)*dt);
  c.vx=fx*vf+fz*vl;c.vz=fz*vf-fx*vl;
  c.av*=Math.exp(-3*dt);
  const nh=c.h+(c.yr+c.av)*dt,nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;
  if(!hullHit(c,nx,nz,nh)){c.x=nx;c.z=nz;c.h=nh;}
  else{   // land, a quay wall or a ship: stop against it (a little bounce, scrape along)
    const hx=HH[0],hz=HH[1],n=landNormal(hx,hz,c.x,c.z),vn=c.vx*n[0]+c.vz*n[1];
    let k=1;for(;k<=10;k++)if(!hullHit(c,nx+n[0]*0.1*k,nz+n[1]*0.1*k,nh))break;   // pushed back out along the shore's normal: it slides and can still turn
    if(k<=10){c.x=nx+n[0]*0.1*k;c.z=nz+n[1]*0.1*k;c.h=nh;}
    else if(!hullHit(c,c.x,c.z,nh))c.h=nh;else{c.yr*=-0.2;c.av=0;}
    if(vn<0){c.vx-=1.15*vn*n[0];c.vz-=1.15*vn*n[1];const tx=-n[1],tz=n[0],vt=c.vx*tx+c.vz*tz;c.vx-=vt*0.25*tx;c.vz-=vt*0.25*tz;if(-vn>2.5)boatBump(c,-vn,hx,hz);}
  }
  // on the water: bobbing, the bow up when it planes, leaning into turns
  const plane=clamp((sp-5)/14,0,1),wv=Math.sin(t*1.7+c.id)*0.5+Math.sin(t*2.9+c.x*0.2)*0.5;
  c.y=BY+0.05*wv*(1-0.6*plane)+0.1*plane;
  const along=(vf-(c.vfs||0))/dt;
  const ptT=-0.055*plane-clamp(along*0.004,-0.03,0.04)+0.018*Math.sin(t*1.3+c.id*2)*(1-0.5*plane);
  const rlT=-clamp(vf*c.yr*0.012,-0.17,0.17)+0.025*Math.sin(t*1.1+c.id)*(1-0.5*plane);
  c.bpv+=((ptT-c.bp)*40-c.bpv*8)*dt;c.bp+=c.bpv*dt;c.brv+=((rlT-c.br)*30-c.brv*7)*dt;c.br+=c.brv*dt;
  c.vfs=vf;c.slip=0;c.air=false;c.hy=0;c.spin+=vf*dt;if(c.hitCd>0)c.hitCd-=dt;
}
// wake: foam left on the water behind the stern, spray off the bow at speed (our own particles: the world's settle on the ground)
function wakeEmit(o){if(BOAT.wake.length>=170)BOAT.wake.shift();o.t=0;BOAT.wake.push(o);}
function wakeSplash(x,z,k){for(let i=0;i<5+k*10;i++)wakeEmit({x,z,y:WL+0.2,vx:(rnd()-0.5)*5,vy:2+rnd()*4*k,vz:(rnd()-0.5)*5,life:0.9,s0:0.4,s1:1,sp:1});}
function boatEffects(c,dt){
  const fx=Math.sin(c.h),fz=Math.cos(c.h),l=c.m.l;
  if(c.dead){c.deadT+=dt;if(c.deadT<6&&rnd()<dt*12)fxp('fire',c.x,WL+0.7-c.sinkY*0.4,c.z);if(c.deadT<14&&rnd()<dt*4)fxp('smoke',c.x,WL+1.2,c.z);return;}
  if(c.hp<40&&rnd()<dt*(c.hp<20?12:5))fxp('smoke',c.x-fx*l*0.45,WL+1.1,c.z-fz*l*0.45);
  if(c.hp<20){if(rnd()<dt*10)fxp('fire',c.x-fx*l*0.42,WL+0.9,c.z-fz*l*0.42);c.burnT=(c.burnT||0)+dt;if(c.burnT>9&&!c.boomT)c.boomT=0.05;}
  if(c.nitroOn&&rnd()<dt*50)fxp('nitro',c.x-fx*(l/2+0.5),WL+0.5,c.z-fz*(l/2+0.5),-fx*5+c.vx*0.8,-fz*5+c.vz*0.8);
  const sp=c.spd;if(sp<1.5||Math.hypot(c.x-cam.x,c.z-cam.z)>170)return;
  c.wkT=(c.wkT||0)-dt;
  if(c.wkT<=0){c.wkT=clamp(0.9/sp,0.045,0.3);const sx=c.x-fx*l*0.52,sz=c.z-fz*l*0.52,k=clamp(sp/20,0.25,1.2);
    wakeEmit({x:sx,z:sz,y:WL+0.03,vx:c.vx*0.15,vy:0,vz:c.vz*0.15,life:2.6+k,s0:c.m.w*0.6,s1:c.m.w*(1.3+k*1.4),yw:c.h,a0:0.45+0.25*k});}
  if(sp>8&&rnd()<dt*sp*1.1)for(const s of [-1,1]){const lx=s*c.m.w*0.42,lz=l*0.3,x=c.x+lx*fz+lz*fx,z=c.z-lx*fx+lz*fz,o=s*(2+sp*0.12);
    wakeEmit({x,z,y:WL+0.25,vx:fz*o+c.vx*0.3,vy:1.5+sp*0.12*rnd(),vz:-fx*o+c.vz*0.3,life:0.7,s0:0.3,s1:0.9,sp:1});}
}
function wakeStep(dt){const W2=BOAT.wake;for(let i=W2.length-1;i>=0;i--){const p=W2[i];p.t+=dt;
  if(p.sp){p.vy-=9.8*dt;p.y+=p.vy*dt;if(p.y<WL&&p.vy<0)p.t=p.life;}
  p.x+=p.vx*dt;p.z+=p.vz*dt;const k=Math.exp(-dt*1.2);p.vx*=k;p.vz*=k;if(p.t>=p.life)W2.splice(i,1);}}
function wakeDraw(){for(const p of BOAT.wake){const u=p.t/p.life,s=lerp(p.s0,p.s1,u);
  if(p.sp)BA.push(p.x,p.y,p.z,p.t*0.7,s,s,s,0,0.88,0.94,1,M.SMOKE+clamp(0.55*(1-u),0,1)*0.95);
  else BA.push(p.x,p.y,p.z,p.yw,s,0.05,s*1.6,0,0.9,0.95,1,M.SMOKE+clamp(p.a0*(1-u),0,1)*0.95);}}

// ---- drawing: instanced boxes in the boat's frame (y 0 at the waterline), like drawCar ----
// the hull as one mesh (M.CAR): deep-V bottom (part 16, dark), painted topsides (part 0), white gunwale, foredeck and transom
// (part 16), a trim line at the chine (part 5). Built in the boat's frame (as drawBoat's boxes), y -0.4..0.86, then squeezed.
function geoHull(w,l){
  const g=new Geo(),NS=12,WH=[0.9,0.9,0.88],DK=[0.13,0.14,0.17],IN=[0.74,0.75,0.74],Y0=0.23,HY=1.26;
  const st=[];for(let i=0;i<=NS;i++){const t=i/NS,z=-l/2+t*l,bw=t<0.55?1:Math.sqrt(Math.max(0,1-((t-0.55)/0.45)**2)),b=w/2*Math.max(bw,0.001);
    const yd=0.62+0.2*Math.max(0,(t-0.55)/0.45)**1.4,yk=-0.38+0.34*Math.max(0,(t-0.62)/0.38)**1.6,yc=yk+0.24*(0.6+0.4*bw);
    st.push({t,z,b,yd,yk,yc,cb:b*0.86});}
  const P=(x,y,z)=>[x,y-Y0,z];
  for(let i=0;i<NS;i++){const a=st[i],c=st[i+1];
    for(const sd of [-1,1]){
      g.faceD([P(sd*a.b,a.yd,a.z),P(sd*a.cb,a.yc,a.z),P(sd*c.cb,c.yc,c.z),P(sd*c.b,c.yd,c.z)],[sd,0,0],WHITE3,0);          // topsides
      g.faceD([P(sd*a.cb,a.yc,a.z),P(0,a.yk,a.z),P(0,c.yk,c.z),P(sd*c.cb,c.yc,c.z)],[sd,-1,0],DK,16);                    // bottom
      g.faceD([P(sd*a.cb,a.yc,a.z),P(sd*a.cb*1.03,a.yc+0.04,a.z),P(sd*c.cb*1.03,c.yc+0.04,c.z),P(sd*c.cb,c.yc,c.z)],[sd,-0.3,0],WHITE3,5);   // spray rail
      if(c.t<=0.56){const ia=Math.max(0,a.b-0.15),ic=Math.max(0,c.b-0.15);
        g.faceD([P(sd*a.b,a.yd,a.z),P(sd*ia,a.yd,a.z),P(sd*ic,c.yd,c.z),P(sd*c.b,c.yd,c.z)],[0,1,0],WH,16);                 // gunwale
        g.faceD([P(sd*ia,a.yd,a.z),P(sd*ia,0.45,a.z),P(sd*ic,0.45,c.z),P(sd*ic,c.yd,c.z)],[-sd,0,0],IN,16);}                 // cockpit side
      else g.faceD([P(sd*a.b,a.yd,a.z),P(0,a.yd+0.06,a.z),P(0,c.yd+0.06,c.z),P(sd*c.b,c.yd,c.z)],[0,1,0],WH,16);}}           // foredeck, cambered
  const f=st.find(q=>q.t>0.55),fi=st.indexOf(f)-1,q=st[fi];   // the cockpit's front wall under the foredeck
  g.faceD([P(-q.b+0.15,0.45,q.z),P(q.b-0.15,0.45,q.z),P(q.b-0.15,q.yd,q.z),P(-q.b+0.15,q.yd,q.z)],[0,0,-1],IN,16);
  const s0=st[0];g.faceD([P(-s0.b,s0.yd,s0.z),P(-s0.cb,s0.yc,s0.z),P(0,s0.yk,s0.z),P(s0.cb,s0.yc,s0.z),P(s0.b,s0.yd,s0.z)],[0,0,-1],WH,16);   // transom
  return g;}
const HULLH={};   // per boat model: the hull mesh
function hullMesh(m){return HULLH[m.l+'x'+m.w]||(HULLH[m.l+'x'+m.w]=meshBatch(geoHull(m.w,m.l).mesh(28,[m.w,1.26,m.l]),12));}
function drawBoat(c,near){
  const m=c.m,l=m.l,w=m.w,col=c.col,dead=c.dead,pol=!!m.pol,st=c.stripe||BW,nt=ENV.nt;
  setFrame(c.x,c.y+0.45,c.z,c.h,c.bp,c.br);
  {const r=rotF(0,0.23,0),dg=dead?[col[0]*0.3,col[1]*0.3,col[2]*0.3]:col;hullMesh(m).push(dX+r[0],dY+r[1],dZ+r[2],c.h,w,1.26,l,c.bp,dg[0],dg[1],dg[2],M.CAR,c.br,0,dead?524288:0,0);}
  for(let s=-1;s<=1;s+=2)cB(s*(w/2+0.006),0.42,-l*0.2,0.02,0.1,l*0.56,st,M.PLAIN);   // a stripe along each side
  if(pol){
    cB(0,0.47,-l*0.25,w*0.84,0.02,l*0.42,BFLOOR,M.PLAIN);
    cB(0,0.95,-l*0.02,w*0.82,0.92,l*0.3,BW,M.PLAIN);              // wheelhouse
    cB(0,1.18,-l*0.02,w*0.86,0.34,l*0.31,col,M.GLASS);
    cB(0,1.43,-l*0.02,w*0.88,0.06,l*0.33,BNAVY,M.PLAIN);
    const on=!dead&&(c.chase||c.siren),f=(G.simT*7+c.flash)%2<1;
    cB(0.33,1.55,-l*0.02,0.55,0.17,0.3,on&&f?POLR:POLRD,on&&f?M.EMIS:M.PLAIN);cB(-0.33,1.55,-l*0.02,0.55,0.17,0.3,on&&!f?POLB:POLBD,on&&!f?M.EMIS:M.PLAIN);
    if(on){const r=rotF(f?0.33:-0.33,1.8,-l*0.02),gc=f?POLR:POLB;BG.push(dX+r[0],dY+r[1],dZ+r[2],0,5,5,5,0,gc[0]*0.9,gc[1]*0.9,gc[2]*0.9,M.GLOW);}
    cB(0,0.75,-l/2-0.2,0.6,0.75,0.5,BHULL,M.PLAIN);
  }else{
    cB(0,0.47,-l*0.2,w*0.82,0.02,l*0.52,BFLOOR,M.PLAIN);           // cockpit floor
    cB(0,0.78,l*0.03,0.78,0.6,0.55,BW,M.PLAIN);                    // console
    cB(0,1.2,l*0.075,0.95,0.36,0.05,col,M.GLASS,-0.5);             // windscreen
    cB(0,0.65,-l*0.15,w*0.74,0.32,0.6,BSEAT,M.PLAIN);              // seats
    cB(0,0.65,-l*0.39,w*0.82,0.32,0.55,BSEAT,M.PLAIN);
    cB(0,0.62,-l/2-0.28,0.55,0.75,0.48,BHULL,M.PLAIN);            // outboard
    if(near){cB(0,0.86,-l/2-0.28,0.57,0.12,0.5,st,M.PLAIN);cB(0,-0.05,-l/2-0.32,0.16,0.6,0.2,BHULL,M.PLAIN);
      for(let s=-1;s<=1;s+=2)cB(s*w*0.26,0.86,l*0.3,0.04,0.04,l*0.2,BCHR,M.PLAIN);
      cB(0,0.92,-l*0.27,w*0.74,0.4,0.1,BSEAT,M.PLAIN);}
  }
  if(!dead&&near){   // running lights: red to port (left), green to starboard, white aft
    const k=nt>0.25?1:0.35;cB(w*0.32,0.8,l*0.37,0.08,0.08,0.08,[k,0.08,0.06],M.EMIS);cB(-w*0.32,0.8,l*0.37,0.08,0.08,0.08,[0.08,k,0.3],M.EMIS);
    if(nt>0.25){for(const [x,cc] of [[w*0.32,[0.6,0.05,0.04]],[-w*0.32,[0.05,0.6,0.25]]]){const r=rotF(x,0.84,l*0.37);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,1.1,1.1,1.1,0,cc[0]*nt,cc[1]*nt,cc[2]*nt,M.GLOW);}
      const r=rotF(0,1.3,-l*0.4);BG.push(dX+r[0],dY+r[1],dZ+r[2],0,0.9,0.9,0.9,0,0.6*nt,0.6*nt,0.55*nt,M.GLOW);}}
  if(!dead&&(c===player.car||c.driver)&&Math.hypot(c.x-cam.x,c.z-cam.z)<90)drawRider(c,c===player.car?player:(c.rider||(c.rider=(()=>{const r={};dressUp(r);return r;})())));
}

// ---- moorings: three at the 铁湾游艇会 pontoon on the east quay, one on the north promenade, one on the west ----
const MARINA={x:684.5,z:242,gx:703,gz:268};
const MOOR=[{x:691.6,z:258,h:PI},{x:691.6,z:270,h:PI},{x:691.6,z:282,h:PI},{x:174,z:-19.7,h:HPI},{x:-19.7,z:250,h:0}];
for(const s of MOOR)BOAT.slots.push(s);
{ // the clubhouse kiosk on the quay, fenders on the quay wall, a flag; the start gate of the water run is drawn per frame (it bobs)
  const x0=682.5,x1=686.5,z0=238.5,z1=245.5,list=[],wc=C3(0xeef0f0),rc=C3(0x19a7a0),sign=addSignCell('marina','铁湾游艇会','#0f5a66','#ffffff');
  list.push([(x0+x1)/2,1.65,(z0+z1)/2,0,x1-x0,3,z1-z0,0,...wc,M.BLD2],[(x0+x1)/2,3.3,(z0+z1)/2,0,x1-x0+1.4,0.3,z1-z0+1.4,0,...rc,M.PLAIN]);
  list.push([x1+0.12,3.95,(z0+z1)/2,HPI,5.6,1.3,0.22,0,0.2,0.2,0.2,M.SIGN,0,sign]);
  list.push([x1+0.06,1.2,(z0+z1)/2,0,0.1,1.9,2.4,0,0.06,0.07,0.08,M.PLAIN],[x1+0.08,1.7,z0+1.1,0,0.12,0.7,0.7,0,...BORG,M.PLAIN]);
  list.push([688.6,3.6,250,0,0.12,7,0.12,0,...PL.white,M.PLAIN],[688.6,6.6,250.9,0,0.05,0.9,1.6,0,...rc,M.PLAIN]);
  for(const s of MOOR.slice(0,3))for(const dz of [-1.6,1.6])list.push([690.12,-0.45,s.z+dz,0,0.3,0.8,0.5,0,0.1,0.1,0.11,M.PLAIN]);
  xbox(list,686,262,30);addCol(x0,z0,x1,z1,3.3,'b');
  mapPaint(c=>{c.fillStyle='rgba(30,32,36,.55)';c.fillRect(x0,z0,x1-x0,z1-z0);c.fillStyle='#e8e2d0';for(const s of MOOR.slice(0,3))c.fillRect(690.4,s.z-3,2.4,6);});
}
function rectDistTo(c,x,z){const dx=x-c.x,dz=z-c.z,fx=Math.sin(c.h),fz=Math.cos(c.h),lz=Math.abs(dx*fx+dz*fz)-c.m.l/2,lx=Math.abs(dx*fz-dz*fx)-c.m.w/2;return Math.hypot(Math.max(0,lz),Math.max(0,lx));}
function slotsStep(){
  const pp=player.car||player;
  for(const s of BOAT.slots){const c=s.car,alive=c&&!c.dead&&cars.includes(c);
    if(alive&&c!==player.car&&c.mode==='parked'&&Math.hypot(c.x-s.x,c.z-s.z)>40&&Math.hypot(c.x-pp.x,c.z-pp.z)>120)s.car=null;   // left far away: the club puts out another
    if(s.car&&alive)continue;
    const d=Math.hypot(s.x-pp.x,s.z-pp.z);if(d>200||(d<70&&inView(s.x,s.z)))continue;
    if(cars.some(o=>Math.hypot(o.x-s.x,o.z-s.z)<5))continue;
    s.car=spawnBoat('speedboat',s.x,s.z,s.h);
  }
}
function rentBoat(){
  const s=BOAT.slots.slice(0,3).find(s=>!(s.car&&!s.car.dead&&cars.includes(s.car)&&Math.hypot(s.car.x-s.x,s.car.z-s.z)<4));
  if(!s)return;if(cars.some(o=>Math.hypot(o.x-s.x,o.z-s.z)<4.5)){toast('泊位被占着，先把那边的船挪开','r');return;}
  if(G.money<50){toast('钱不够（$50）','r');sfx('fail');return;}
  G.money-=50;save();s.car=spawnBoat('speedboat',s.x,s.z,s.h);sfx('coin');toast('快艇已备好，在码头边上船','y');
}

// ---- getting in and out ----
const _nearestCar=nearestCar;
nearestCar=function(){
  let best=_nearestCar(),bd=best?rectDistTo(best,player.x,player.z):1e9;
  for(const c of cars){if(!isBoat(c)||c.dead||c===player.car||(c.mode==='pboat'&&c.driver))continue;const dy=player.y-c.y;if(dy<0||dy>2.6)continue;
    const d=rectDistTo(c,player.x,player.z);if(d<2.5&&d<bd){bd=d;best=c;}}
  return best;
};
// the nearest place to stand ashore: the island's edge next to the boat, then the first free spot around it
function shoreSpot(x,z){
  const cx=clamp(x,XMIN+0.7,XMAX-0.7),cz=clamp(z,ZMIN+0.7,ZMAX-0.7);
  for(let r=0;r<=24;r+=0.8)for(let a=0;a<16;a++){const px=cx+Math.cos(a/16*TAU)*r,pz=cz+Math.sin(a/16*TAU)*r;
    if(px<XMIN+0.5||px>XMAX-0.5||pz<ZMIN+0.5||pz>ZMAX-0.5||!isLand(px,pz)||overWater(px,pz)||pointBlocked(px,pz,0.5))continue;return {x:px,z:pz};if(r===0)break;}
  return {x:SAFE.sx,z:SAFE.sz};
}
const _exitCar=exitCar;
exitCar=function(force){
  const c=player.car;if(!isBoat(c))return _exitCar(force);
  if(!force&&c.spd>8){toast('先减速再下船');return;}
  c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.hb=false;c.nitroOn=false;c.steerIn=0;
  const q=shoreSpot(c.x,c.z),d=Math.hypot(q.x-c.x,q.z-c.z),put=()=>{Object.assign(player,{x:q.x,z:q.z,h:Math.atan2(q.x-c.x,q.z-c.z),vx:0,vz:0,vy:0,air:false,state:'foot',car:null});player.y=ground(q.x,q.z);};
  if(d<7){put();sfx('door');}
  else{put();wakeSplash(c.x,c.z,0.6);sfx('thud',0.5);toast('游回了岸边','y');if(!force)fadeTo(()=>{});}
};

// ---- police on the water ----
const BRING=[[-80,-80],[330,-62],[765,-62],[765,330],[765,765],[330,765],[-80,765],[-80,330]],BRCUM=[0];
for(let i=0;i<BRING.length;i++){const a=BRING[i],b=BRING[(i+1)%BRING.length];BRCUM.push(BRCUM[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
const brLen=(i,j)=>{const P0=BRCUM[BRING.length],d=Math.abs(BRCUM[i]-BRCUM[j]);return Math.min(d,P0-d);};
// where to head for a point on the water: straight there if the way is clear, else round the island by the ring of open-sea points
function waterNav(c,tx,tz){
  if(c.navP&&G.simT<c.navNext&&c.navGoal&&Math.hypot(c.navGoal[0]-tx,c.navGoal[1]-tz)<25)return c.navP;
  c.navNext=G.simT+0.4;c.navGoal=[tx,tz];
  if(waterLOS(c.x,c.z,tx,tz,1.6))return c.navP=[tx,tz];
  let bi=-1,bc=1e9;const tv=BRING.map(p=>waterLOS(tx,tz,p[0],p[1],1.6));
  for(let i=0;i<BRING.length;i++){const p=BRING[i];if(!waterLOS(c.x,c.z,p[0],p[1],1.6))continue;
    for(let j=0;j<BRING.length;j++){if(!tv[j])continue;const q=BRING[j],cost=Math.hypot(p[0]-c.x,p[1]-c.z)+brLen(i,j)+Math.hypot(q[0]-tx,q[1]-tz);if(cost<bc){bc=cost;bi=i;}}}
  return c.navP=bi<0?[tx,tz]:BRING[bi];
}
// keep off the land just ahead: try headings either side of the wanted one
function waterAvoid(c,tx,tz){
  const want=Math.atan2(tx-c.x,tz-c.z),L=Math.min(Math.hypot(tx-c.x,tz-c.z),8+c.spd*0.7);
  const free=a=>{for(const k of [0.5,1]){if(landNear(c.x+Math.sin(a)*L*k,c.z+Math.cos(a)*L*k,2.2))return false;}return true;};
  if(free(want))return null;
  for(const d of [0.4,-0.4,0.8,-0.8,1.2,-1.2,1.7,-1.7,2.3,-2.3]){const a=want+d;if(free(a))return [c.x+Math.sin(a)*L,c.z+Math.cos(a)*L];}
  return null;
}
function spawnPolBoat(pp){
  for(let t=0;t<40;t++){const a=rnd()*TAU,d=115+rnd()*70,x=pp.x+Math.sin(a)*d,z=pp.z+Math.cos(a)*d;
    if(x>XMIN-10&&x<XMAX+10&&z>ZMIN-10&&z<ZMAX+20)continue;if(landNear(x,z,6))continue;if(t<28&&inView(x,z))continue;
    const h=Math.atan2(pp.x-x,pp.z-z);const c=spawnBoat('polboat',x,z,h,'pboat');if(hullHit(c,x,z,h)){cars.splice(cars.indexOf(c),1);continue;}
    c.chase=true;c.hp=c.hpMax=140;BOAT.pol.push(c);return c;}
  return null;
}
function polBoatStep(dt){
  const lvl=heatLevel(),pb=boatPlayer(),pp=player.car||player;
  BOAT.pol=BOAT.pol.filter(c=>cars.includes(c));
  const want=pb&&lvl>=2?(lvl>=4?2:1):0;let n=0;for(const c of BOAT.pol)if(!c.dead&&!c.leave)n++;
  if(n<want){BOAT.polT-=dt;if(BOAT.polT<=0){BOAT.polT=7;if(spawnPolBoat(pp)){toast('水警出动了！','r');sfx('alert');}}}else BOAT.polT=Math.min(BOAT.polT,3);
  let close=false;
  for(const c of BOAT.pol){
    if(c.dead){c.gas=0;c.brake=1;c.chase=false;continue;}
    if(c===player.car)continue;
    c.idleT=pb?0:(c.idleT||0)+dt;if(lvl===0||c.idleT>15)c.leave=true;else if(pb)c.leave=false;
    const dp=Math.hypot(pp.x-c.x,pp.z-c.z);c.chase=!c.leave;c.siren=c.chase;
    let tx,tz,cap=99;
    if(c.leave){tx=c.x+(c.x-pp.x)*2;tz=c.z+(c.z-pp.z)*2;tx=clamp(tx,BLIM[0]+20,BLIM[2]-20);tz=clamp(tz,BLIM[1]+20,BLIM[3]-20);cap=14;}
    else if(pb){const lead=clamp(dp/30,0,1)*0.8;tx=pp.x+pb.vx*lead;tz=pp.z+pb.vz*lead;
      if(dp<30)cap=pb.spd+(lvl>=3?7:2.5)+Math.max(0,dp-12)*0.4;          // up to two stars they shadow you and box you in; from three they ram
      if(dp<8&&pb.spd<3)cap=0;}
    else{tx=pp.x;tz=pp.z;cap=dp<40?0:10;}  // you got out: they wait off the shore
    const nv=waterNav(c,tx,tz);tx=nv[0];tz=nv[1];const av=waterAvoid(c,tx,tz);if(av){tx=av[0];tz=av[1];}
    steerTo(c,tx,tz,dt,cap);if(cap<1&&c.spd<1.5){c.gas=0;c.brake=1;c.stuckT=0;}
    if(pb&&!c.leave){if(dp<75&&lvl>0&&los(c.x,c.z,pp.x,pp.z))G.knownT=Math.max(G.knownT||0,0.4);if(dp<9&&pb.spd<2.6)close=true;}
  }
  BOAT.bustT=close&&lvl>0?BOAT.bustT+dt:Math.max(0,BOAT.bustT-dt*1.5);
}
const _policeTick=policeTick;
policeTick=function(dt){
  if(!boatPlayer())return _policeTick(dt);
  BOAT.noBust=true;try{_policeTick(dt);}finally{BOAT.noBust=false;}
  G.bustT=BOAT.bustT;if(G.bustT>2.6)busted();
};
const _busted=busted;busted=function(){if(BOAT.noBust)return;_busted();};
const _roadblockStep=roadblockStep;roadblockStep=function(dt){if(boatPlayer()){RB_T=Math.max(RB_T,8);return;}_roadblockStep(dt);};
const _gpsRoute=gpsRoute;gpsRoute=function(x0,z0,x1,z1){return boatPlayer()?[[x0,z0],[x1,z1]]:_gpsRoute(x0,z0,x1,z1);};

// ---- the rest of the world's own functions that meet a boat ----
const _carDyn=carDyn;carDyn=function(c,dt){if(c.m.k==='boat')boatDyn(c,dt);else _carDyn(c,dt);};
const _carStatic=carStatic;carStatic=function(c){if(c.m.k!=='boat')_carStatic(c);};
const _carEffects=carEffects;carEffects=function(c,dt){if(c.m.k==='boat')boatEffects(c,dt);else _carEffects(c,dt);};
const _drawCar=drawCar;drawCar=function(c,near){if(c.m.k==='boat')drawBoat(c,near);else _drawCar(c,near);};
const _engClass=engClass;engClass=function(c){return c.m.k==='boat'?'boat':_engClass(c);};
const _hornKind=hornKind;hornKind=function(c){return c.m.k==='boat'?'air':_hornKind(c);};
// the canal's sinking (61_stunts) is for cars: a boat in the canal keeps floating
const _waterStep=waterStep;waterStep=function(){let ys=null;for(const c of cars)if(c.m.k==='boat')(ys||(ys=[])).push(c,c.y);_waterStep();if(ys)for(let i=0;i<ys.length;i+=2)ys[i].y=ys[i+1];};

// ---- 水上计时赛 · 港湾一圈: from the club's start gate, round both ships (through the gaps by the quay), into the canal mouth ----
const BRUN={id:'harbour',name:'港湾一圈',x:703,z:268,h:PI,
  cps:[[706,180],[694,95],[705,-30],[770,40],[770,250],[700,400],[686,476],[694,560],[712,665],[775,560],[705,268]],medal:[74,83,98]};
const BR={best:null,medal:0,ms:null};
{const s=kv('boat');if(s&&typeof s==='object'){if(typeof s.best==='number'&&s.best>0)BR.best=s.best;BR.medal=clamp(s.medal|0,0,3);}}
function startBoatRun(){
  const c=player.car;if(MS||!isBoat(c)||c.dead)return;
  MS={side:true,k:'boatrun',site:{cd:0},stage:0,t:0,timed:false,c3:C3(0x35d0ff),tip:0,ents:{},title:'水上计时赛 · '+BRUN.name,text:'准备…',countdown:3,el:0,ci:0,boat:c};
  MS.target={x:BRUN.cps[0][0],z:BRUN.cps[0][1]};BR.ms=MS;boatHold(c);sfx('blip');
  banner('水上计时赛 · '+BRUN.name,(BR.best?'最快 '+tfmt(BR.best)+' · ':'')+'金牌 '+tfmt(BRUN.medal[0]),'y');
}
function boatHold(c){c.x=BRUN.x;c.z=BRUN.z;c.h=BRUN.h;c.vx=c.vz=0;c.yr=0;c.av=0;c.vfs=0;cam.yaw=BRUN.h;}
function boatRunStep(dt){
  const ms=BR.ms;if(!ms)return;if(MS!==ms){BR.ms=null;return;}
  const c=player.car;
  if(ms.countdown>0){const before=Math.ceil(ms.countdown);ms.countdown-=dt;if(c===ms.boat)boatHold(c);
    ms.text=ms.countdown>0?'准备… '+Math.ceil(ms.countdown):'出发！';if(Math.ceil(ms.countdown)!==before)sfx(ms.countdown>0?'blip':'cp');return;}
  ms.el+=dt;ms.title='水上计时赛 · '+BRUN.name+'  '+tfmt(ms.el);
  if(ms.boat.dead){endMission(false,'快艇毁了');return;}
  if(c!==ms.boat){ms.away=(ms.away||0)+dt;ms.text='回到快艇上（'+Math.max(0,Math.ceil(6-ms.away))+'s）';if(ms.away>6)endMission(false,'比赛中下船了');return;}ms.away=0;
  if(ms.el>BRUN.medal[2]*2.2){endMission(false,'太慢了');return;}
  const cp=BRUN.cps[ms.ci];if(Math.hypot(c.x-cp[0],c.z-cp[1])<12){ms.ci++;sfx('cp');
    if(ms.ci>=BRUN.cps.length){boatRunDone(ms);return;}ms.target={x:BRUN.cps[ms.ci][0],z:BRUN.cps[ms.ci][1]};}
  ms.text=(ms.ci===BRUN.cps.length-1?'冲向终点':'浮标 '+(ms.ci+1)+'/'+(BRUN.cps.length-1))+(BR.best?' · 最快 '+tfmt(BR.best):'');
}
function boatRunDone(ms){
  const t=ms.el,old=BR.best,rec=!old||t<old,med=t<=BRUN.medal[0]?3:t<=BRUN.medal[1]?2:t<=BRUN.medal[2]?1:0,had=BR.medal;
  let cash=old?50:200;for(let k=had+1;k<=med;k++)cash+=MEDAL_CASH[k];
  if(rec)BR.best=Math.round(t*10)/10;if(med>had)BR.medal=med;kvSet('boat',{best:BR.best,medal:BR.medal});
  G.money+=cash;G.stats.missions++;MS=null;BR.ms=null;sfx('ok');save();
  banner((med?MEDALS[med]+' · ':'')+tfmt(t),BRUN.name+(rec&&old?' · 新纪录':'')+(med<3?' · 金牌要 '+tfmt(BRUN.medal[0]):'')+' · +$'+fmt(cash),'y');
}

// ---- hooks ----
function boatCtx(pp){
  if(MS||G.state!=='play')return null;const c=player.car;
  if(isBoat(c)&&!c.dead&&Math.hypot(pp.x-BRUN.x,pp.z-BRUN.z)<16)return {label:'水上计时赛：'+BRUN.name,fn:startBoatRun};
  if(!c&&Math.hypot(pp.x-MARINA.x-3,pp.z-MARINA.z)<5){
    const free=BOAT.slots.slice(0,3).some(s=>!(s.car&&!s.car.dead&&cars.includes(s.car)&&Math.hypot(s.car.x-s.x,s.car.z-s.z)<4));
    if(free)return {label:'游艇会：再要一艘快艇 $50',fn:rentBoat};}
  return null;
}
function boatStep(dt){
  slotsStep();polBoatStep(dt);boatRunStep(dt);wakeStep(dt);
  const c=player.car;if(isBoat(c)&&!G.tips.boat){TIPS.boat=u=>u?'开快艇：和开车一样，油门/刹车/转向，手刹急转；靠岸点「下车」上岸':'开快艇：W/S 油门刹车，A/D 转向，空格急转；靠岸按 F 上岸';tip('boat');}
}
function buoy(x,z,col,s=1){const y=WL+0.3*s+Math.sin(G.simT*2+x*0.7+z)*0.06;BO.push(x,y,z,0,0.8*s,0.9*s,0.8*s,0,col[0],col[1],col[2],M.PLAIN);
  BO.push(x,y+0.55*s,z,0,0.25*s,0.3*s,0.25*s,0,1,0.85,0.4,M.EMIS);}
function boatDraw(){
  if(G.state==='title')return;wakeDraw();
  const dx=BRUN.x-cam.x,dz=BRUN.z-cam.z;
  if(dx*dx+dz*dz<220*220&&sphereIn(FR,BRUN.x,2,BRUN.z,12)){   // the start gate: two posts on buoys, a lit bar over the water, a chequered line
    for(const s of [-1,1]){const x=BRUN.x+s*7;buoy(x,BRUN.z,BORG,1.6);BO.push(x,WL+3,BRUN.z,0,0.3,5,0.3,0,0.85,0.85,0.88,M.PLAIN);}
    BO.push(BRUN.x,WL+5.6,BRUN.z,0,14.6,0.55,0.32,0,0.21,0.82,1,M.EMIS);
    for(let i=-6;i<6;i++){const w=i%2===0;BO.push(BRUN.x+(i+0.5)*1.1,WL+0.05,BRUN.z,0,1.1,0.06,0.5,0,w?0.95:0.08,w?0.95:0.08,w?0.95:0.1,M.EMIS);}}
  const rm=BR.ms;if(rm&&MS===rm&&rm.ci<BRUN.cps.length){
    for(let i=rm.ci;i<Math.min(rm.ci+2,BRUN.cps.length);i++){const cp=BRUN.cps[i],k=i===rm.ci?1:0.4;
      for(const [a,b] of [[-7,-7],[7,7],[-7,7],[7,-7]])buoy(cp[0]+a,cp[1]+b,mulC(BORG,k),1.2);}}
}
function boatMap(c,to,dpr,big){
  const R2=c.canvas.width/2,ir=(big?9:6)*dpr,[sx,sy]=to(MARINA.x+6,MARINA.z+20);
  if(big||Math.hypot(sx-R2,sy-R2)<=R2-ir-2){iconChar(c,sx,sy,ir,'艇','#4fd3e8');
    if(big){c.font=`600 ${Math.round(12*dpr)}px ${FONT_ZH}`;c.textAlign='right';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';const t='游艇会 · 水上计时赛',tx=sx-ir-4*dpr;c.strokeText(t,tx,sy);c.fillStyle='#fff';c.fillText(t,tx,sy);c.textAlign='center';}}
  for(const o of cars)if(isBoat(o)&&!o.dead&&o!==player.car){const [bx,by]=to(o.x,o.z);if(!big&&Math.hypot(bx-R2,by-R2)>R2-3)continue;
    if(o.mode==='pboat'&&o.chase){c.beginPath();c.arc(bx,by,(big?4:3.6)*dpr,0,TAU);c.fillStyle=(G.simT*6|0)%2?'#ff3b30':'#3d8bff';c.fill();}
    else if(!big&&o.mode==='parked'){c.fillStyle='#bff3fa';c.fillRect(bx-2*dpr,by-2*dpr,4*dpr,4*dpr);}}
}
function boatHud(){
  const car=player.car;let lab=null;
  if(isBoat(car))lab='下船';else if(!car&&player.state==='foot'&&G.state==='play'){const nc=nearestCar();if(isBoat(nc))lab='上船';}
  if(!lab)return;
  if(useTouch)setText($('tEnter'),lab);else if(!contextAction()&&lab==='上船'){setText($('pl'),'上船');}
}
HOOKS.step.push(boatStep);HOOKS.ctx.push(boatCtx);HOOKS.draw.push(boatDraw);HOOKS.map.push(boatMap);HOOKS.hud.push(boatHud);
HOOKS.reset.push(()=>{BR.ms=null;BOAT.bustT=0;for(const c of BOAT.pol){const i=cars.indexOf(c);if(i>=0&&c!==player.car)cars.splice(i,1);}BOAT.pol.length=0;BOAT.wake.length=0;});
HOOKS.ib.boat={BOAT,BR,BRUN,MOOR,MARINA,isLand,hullHit,spawnBoat,spawnPolBoat,startBoatRun,rentBoat,shoreSpot,waterNav,waterAvoid,boatPlayer,WL,BY};
