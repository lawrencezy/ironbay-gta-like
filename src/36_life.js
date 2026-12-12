// ================= life: who the city's people are and what they do =================
// Civilians get a role the first time the simulation sees them: joggers, old folks, people glued to their phones; most carry an umbrella
// for rain. Extra people are placed where life happens: groups chatting on the pavement, people waiting at bus stops, sitting on benches.
// Gunfire, explosions and crashes nearby are noticed: some run, some crouch and cover their heads, a few film it or call someone.
// Gang members and officers (p.team), the boss and mission people keep their own states: nothing here touches them.
const LIFE={groups:[],t:0,scanT:0,popT:0,shot:{t:-9,x:0,z:0},n:{shot:0,boom:0,crash:0},on:true};
const UMBC=[0x1b1d22,0x1b1d22,0x22305a,0xb8262a,0xe6e2d6,0x2f6f4a,0xd9a521,0x6e3f8f,0xd86a8c,0x3a8fc8,0x8a1f2a].map(C3);
const SPORTC=[0xff4d4d,0x2fd0ff,0xb6ff3a,0xff8a1f,0xf2f2f2,0xff5ab0,0x6a5cff].map(C3),SHORTC=[0x141414,0x1f2a44,0x2a2a2a,0x3a3a40].map(C3);
const GREYH=[0x9a9a9a,0xc8c8c8,0xe6e6e6,0x7a7a7a,0x1b1b1b].map(C3),OLDJK=[0x5a4a3a,0x3a4a5a,0x6a2a2a,0x4a5a3a,0x7a6a5a].map(C3);
const LSTAND={chat:1,bus:1,sit:1,gawk:1,film:1,browse:1,dance:1,vend:1,mwalk:1,cower:1};
const isCiv=p=>!p.team&&!p.boss&&!p.mission;
const INW=[[0,1],[-1,0],[0,-1],[1,0]]; // into the block from each side of a walking loop (areaPos side index)
function lifeRole(p){
  p.lf=1;if(!isCiv(p))return;
  p.tmp=rnd();p.sty=ri(0,3);p.umbC=rnd()<0.85?pick(UMBC):null;p.spd0=p.spd;
  if(p.state!=='walk')return;
  const h=G.hour,night=h>=22||h<5.5,morn=h>=5.5&&h<9.5,eve=h>=17&&h<21,a=p.area,park=!!a&&(!!a.beach||!!a.b&&a.b.d==='park');
  let jog=(morn||eve?0.12:night?0.015:0.05)*(park?2.5:1);const old=morn?0.22:night?0.03:0.11,phw=0.16;
  if(G.rainK>0.3)jog=0;
  const r=rnd();
  if(r<jog)makeJogger(p);else if(r<jog+old)makeOld(p);else if(r<jog+old+phw){p.phw=1;p.phone=true;p.spd=p.spd0=0.75+rnd()*0.3;}
}
function makeJogger(p){p.jog=1;p.spd=p.spd0=2.5+rnd()*0.9;p.shirt=pick(SPORTC);p.jk=null;p.pants=pick(SHORTC);p.phone=false;p.phw=0;p.umbC=null;p.skirt=false;
  p.hs=p.fem?2:pick([0,3,4]);p.cap=pick(SPORTC);p.shoe=pick(SHOE.slice(0,2));}
function makeOld(p){p.old=1;p.spd=p.spd0=0.55+rnd()*0.3;p.gait=0.3;p.lean=0.13;p.hair=pick(GREYH);p.hs=p.fem?pick([1,2,0]):pick([0,3,3]);p.sc=(p.sc||1)*0.96;
  p.cane=rnd()<0.3;p.sty=p.cane?0:3;p.phone=false;p.phw=0;p.skirt=false;if(rnd()<0.5)p.jk=pick(OLDJK);}
function toWalk(p){if(p.seatO&&p.seatO.by===p)p.seatO.by=null;p.seatO=null;p.state='ret';p.look=0;p.ges=0;p.nod=0;p.hop=0;p.grp=null;p.crk=0;p.stop=null;}
function fleeFrom(p,x,z,t){if(p.seatO&&p.seatO.by===p)p.seatO.by=null;p.seatO=null;const a=Math.atan2(p.x-x,p.z-z)+(rnd()-0.5)*0.9;p.fx=Math.sin(a);p.fz=Math.cos(a);
  p.state='flee';p.t=t;p.look=0;p.crk=0;p.hop=0;p.grp=null;p.reA=1;p.lflee=LIFE.t;}
// the states added by this module; pedUpdate (35_people.js) calls this for any state it does not know
function lifeState(p,dt){
  if(!LSTAND[p.state])return;
  p.amp*=0.9;p.run=0;
  switch(p.state){
    case 'chat':{const g=p.grp;if(!g||g.gone){toWalk(p);break;}
      const s=g.spk&&g.spk!==p?g.spk:null;p.h=dampAng(p.h,Math.atan2(g.x-p.x,g.z-p.z),3,dt);
      p.look=s?clamp(angDiff(p.h,Math.atan2(s.x-p.x,s.z-p.z)),-0.9,0.9):0;
      p.ges=damp(p.ges||0,g.spk===p?1:0,4,dt);p.gph=(p.gph||0)+dt*(3+p.tmp*1.6);
      p.nod=s?Math.pow(Math.max(0,Math.sin(G.simT*2.1+p.tmp*20)),8)*0.25:0;
      p.hop=g.laugh>0?Math.abs(Math.sin(G.simT*15+p.tmp*5))*0.035:0;break;}
    case 'bus':case 'gawk':case 'browse':
      p.h=dampAng(p.h,p.face??p.h,4,dt);p.look=p.state==='gawk'?0:Math.sin(G.simT*0.55+p.tmp*9)*0.5;
      if(p.t!==undefined){p.t-=dt;if(p.t<=0){if(p.lfm&&p.state==='browse'){p.state='mwalk';p.mT=4+rnd()*6;}else toWalk(p);}}break;
    case 'film':p.h=dampAng(p.h,Math.atan2(p.ex-p.x,p.ez-p.z),5,dt);p.look=0;p.t-=dt;if(p.t<=0)toWalk(p);break;
    case 'sit':p.t-=dt;if(p.t<=0)toWalk(p);break;
    case 'cower':p.crk=Math.min(1,(p.crk||0)+dt*5);p.t-=dt;if(p.t<=0)fleeFrom(p,p.ex,p.ez,2+rnd()*2.5);break;
    case 'dance':danceUpdate(p,dt);break;
    case 'vend':p.h=dampAng(p.h,p.face??p.h,4,dt);break;
    case 'mwalk':marketWalk(p,dt);break;
  }
}
// ---- trouble nearby ----
function lifeEvent(kind,x,z){
  LIFE.n[kind]++;
  const R=kind==='boom'?60:kind==='shot'?42:24;
  for(const p of peds){
    if(!isCiv(p)||p.ko)continue;if(p.lf===undefined)lifeRole(p);
    const st=p.state;if(st==='down'||st==='getup'||st==='wait'||st==='vend'&&kind==='crash')continue;
    const d=Math.hypot(p.x-x,p.z-z);if(d>R)continue;
    if(kind==='crash'){
      if(st==='flee'||st==='cower'||st==='film'||st==='gawk'||st==='dance')continue;
      if(d<7){fleeFrom(p,x,z,1+rnd()*1.2);continue;}
      if(p.tmp<0.5||st==='sit'||st==='bus'||st==='chat'&&p.tmp<0.7){if(st==='sit'||st==='chat'){p.look=0;p.nod=0;if(p.grp)continue;}
        if(st!=='sit'){toWalk(p);p.state='gawk';p.face=Math.atan2(x-p.x,z-p.z);p.t=2.5+rnd()*4;}}
      else if(p.tmp>0.82&&d>9)startFilm(p,x,z,4+rnd()*5,false);
      continue;}
    // gunfire and explosions
    if(st==='cower'){p.t=Math.max(p.t,1.2+rnd()*2);p.ex=x;p.ez=z;continue;}
    if(st==='film'){if(d<16)fleeFrom(p,x,z,3+rnd()*3);else{p.t=Math.max(p.t,3);p.ex=x;p.ez=z;}continue;}
    if(st==='flee'&&LIFE.t-(p.lflee??-99)<4){if(p.t<2.5)fleeFrom(p,x,z,2.5+rnd()*3);continue;} // a plain scare() (the shooter's own) still gets a reaction
    const r=p.tmp;p.ex=x;p.ez=z;
    if(r<0.5||d<8&&r<0.8||p.jog)fleeFrom(p,x,z,3+rnd()*3.5);
    else if(r<0.8){toWalk(p);p.state='cower';p.t=2.5+rnd()*3;p.crk=0;p.ex=x;p.ez=z;}
    else if(d>13)startFilm(p,x,z,6+rnd()*7,rnd()<0.45);
    else fleeFrom(p,x,z,3+rnd()*3);
  }
}
function startFilm(p,x,z,t,call){toWalk(p);p.state='film';p.call=call;p.ex=x;p.ez=z;p.t=t;}
function lifeEvents(){
  for(const t of TRACERS)if(!t.lf){t.lf=1;const s=LIFE.shot;if(LIFE.t-s.t<0.6&&Math.hypot(t.x0-s.x,t.z0-s.z)<6)continue;s.t=LIFE.t;s.x=t.x0;s.z=t.z0;lifeEvent('shot',t.x0,t.z0);}
  const pp=player.car||player;
  for(const c of cars){
    if(c.dead){if(!c.lfB){c.lfB=1;if(!c.sunk)lifeEvent('boom',c.x,c.z);}continue;}
    const sp=c.spd;if(c.lfV!==undefined&&c.lfV-sp>6.5&&Math.abs(c.x-pp.x)+Math.abs(c.z-pp.z)<150)lifeEvent('crash',c.x,c.z);c.lfV=sp;}
}
// ---- groups chatting on the pavement ----
// where someone can appear without popping up in front of the player: far enough, out of view, or behind a building
function hiddenSpot(pp,x,z,dmin,dmax){const d=Math.hypot(x-pp.x,z-pp.z);return d>=dmin&&d<=dmax&&(d>78||!inView(x,z)||!los(cam.x,cam.z,x,z));}
function nearAreas(pp,r){const o=[];for(const a of AREAS)if(Math.hypot(clamp(pp.x,a.x0,a.x1)-pp.x,clamp(pp.z,a.z0,a.z1)-pp.z)<r)o.push(a);return o;}
function makeGroup(a,s,cx,cz,m){
  const R=0.5+0.1*m,a0=rnd()*TAU,g={x:cx,z:cz,mem:[],t:35+rnd()*55,spk:null,spkT:0,laugh:-5,gone:false};
  for(let i=0;i<m;i++){const an=a0+i*TAU/m+(rnd()-0.5)*0.35,p=new Ped(a,s);p.x=cx+Math.sin(an)*R;p.z=cz+Math.cos(an)*R;p.h=an+PI;
    p.state='chat';p.grp=g;p.lfx=1;p.lfv=1;lifeRole(p);g.mem.push(p);peds.push(p);}
  LIFE.groups.push(g);return g;}
function spawnGroup(pp,near){
  for(let t=0;t<10;t++){const a=pick(near),w=a.x1-a.x0,d=a.z1-a.z0,s=rnd()*2*(w+d),q=areaPos(a,s),side=q[2];
    const along=side===0||side===2?q[0]-a.x0:q[1]-a.z0,len=side===0||side===2?w:d;if(along<5||along>len-5)continue;
    const n=INW[side],off=a.beach?3:1.2,cx=q[0]+n[0]*off,cz=q[1]+n[1]*off;
    if(!hiddenSpot(pp,cx,cz,30,108)||pointBlocked(cx,cz,1.3)||keepAway(cx,cz,0.6))continue;
    return makeGroup(a,s,cx,cz,ri(2,4));}
  return null;}
function groupsStep(dt){
  for(let i=LIFE.groups.length-1;i>=0;i--){const g=LIFE.groups[i];g.t-=dt;g.spkT-=dt;g.laugh-=dt;
    if(g.spkT<=0){g.spk=g.mem.length?pick(g.mem):null;g.spkT=1.8+rnd()*4;}
    if(g.laugh<-6&&rnd()<dt*0.12)g.laugh=1.1;
    if(g.t<=0||g.mem.length<2||G.rainK>0.5){g.gone=true;for(const m of g.mem)if(m.state==='chat'&&m.grp===g)toWalk(m);LIFE.groups.splice(i,1);}}
}
// ---- bus stops and benches ----
const seatFree=s=>!s.by||s.by.state!=='sit'||s.by.seatO!==s||peds.indexOf(s.by)<0;
function sitOn(p,seat,t){p.x=seat.x;p.z=seat.z;p.h=seat.h;p.state='sit';p.seatO=seat;seat.by=p;p.t=t;}
function spawnWaiter(st){const a=st.area;if(!a)return null;const p=new Ped(a,0);p.lfx=1;p.lfv=1;p.stop=st;
  const seat=st.seats.find(seatFree);
  if(seat&&rnd()<0.5)sitOn(p,seat,40+rnd()*80);
  else{const o=(rnd()-0.5)*2.8;p.x=st.wx+st.tx*o;p.z=st.wz+st.tz*o;p.state='bus';p.face=st.h+(rnd()-0.5)*0.7;p.h=p.face;p.t=35+rnd()*90;}
  lifeRole(p);peds.push(p);return p;}
function benchSeat(bn){if(!bn.seats){const cs=Math.cos(bn.h),sn=Math.sin(bn.h);bn.seats=[-0.45,0.45].map(o=>({x:bn.x+cs*o+sn*0.06,z:bn.z-sn*o+cs*0.06,h:bn.h,by:null}));}return bn.seats.find(seatFree);}
function spawnSitter(bn,seat){const p=new Ped(nearestArea(bn.x,bn.z),0);p.lfx=1;p.lfv=1;sitOn(p,seat,50+rnd()*100);p.state='walk';lifeRole(p);
  if(!p.old&&rnd()<0.45)makeOld(p);p.state='sit';p.eat=false;peds.push(p);return p;}
// ---- keeping it lively: roles for new people, extra people where they belong, the street's reactions ----
function lifeScan(){
  const pp=refPoint(),wet=G.rainK>0.4;
  for(const p of peds){if(!p.lf||!isCiv(p))continue;const st=p.state;
    if(st==='ret'&&p.reA){p.area=nearestArea(p.x,p.z);p.reA=0;}
    if(st==='ret'&&inLane(p.x,p.z)){const M=MARKET;p.state='mwalk';p.leave=true;p.mdir=p.z<M.z?-1:1;p.mT=1e9;p.mx=p.x<M.lx0-0.6||p.x>M.lx1+0.6?p.x:p.x<M.cx?M.lx0+0.9:M.lx1-0.9;}
    if(st==='walk'&&p.spd0&&!p.jog)p.spd=p.spd0*(wet?(p.umbC?1.12:1.45):1);
    if(st==='sit'&&G.rainK>0.3&&!p.stop&&!p.lfm)toWalk(p);
    if(!LSTAND[st]||st==='cower')continue;
    // stepping out of the way of a car coming at them (the walkers are handled by the spawner)
    for(const c of cars){const sp=c.spd;if(sp<7||c.mode==='traffic')continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>110)continue;
      const along=(dx*c.vx+dz*c.vz)/sp;if(along<0)continue;const lat=Math.abs(dx*c.vz-dz*c.vx)/sp;if(lat<3.2){toWalk(p);scare(p,c.x,c.z,c.vx,c.vz);p.reA=1;break;}}
  }
  if(Math.hypot(pp.x-(LIFE.px??pp.x),pp.z-(LIFE.pz??pp.z))>150)for(const bn of BENCHES)bn.roll=undefined;LIFE.px=pp.x;LIFE.pz=pp.z;
  // visitors who are back to plain walking leave once nobody sees them, so the crowd does not grow while the player stays put
  const most=Q.peds+Math.round(lifeCap()*0.5);
  for(let i=peds.length-1;i>=0&&peds.length>most;i--){const p=peds[i];if(!p.lfv||p.state!=='walk'||!isCiv(p))continue;
    const d=Math.hypot(p.x-pp.x,p.z-pp.z);if(d>35&&(d>80||!inView(p.x,p.z)))peds.splice(i,1);}
}
// inside the night market, people leave along the lane instead of through the walls
function inLane(x,z){const M=MARKET;return x>M.lx0-2.9&&x<M.lx1+2.9&&z>M.zin0+0.5&&z<M.zin1-0.5;}
function lifeCap(){return Math.round(Q.peds*0.4);}
function lifePopulate(){
  const pp=refPoint(),h=G.hour,late=h>=1&&h<5;
  for(const g of LIFE.groups)g.mem=g.mem.filter(m=>m.state==='chat'&&m.grp===g&&peds.indexOf(m)>=0);
  let extra=0;for(const p of peds)if(p.lfx&&LSTAND[p.state])extra++;
  const cap=lifeCap();if(extra>=cap)return;
  // groups
  const gmax=Math.max(1,Math.round(cap/4))*(late?0.5:1);
  if(LIFE.groups.length<gmax&&G.rainK<0.3&&rnd()<0.6){const near=nearAreas(pp,115);if(near.length){const g=spawnGroup(pp,near);if(g)extra+=g.mem.length;}}
  // bus stops
  for(const st of BUSSTOPS){if(extra>=cap)break;const d=Math.hypot(st.x-pp.x,st.z-pp.z);if(d>112||d<20)continue;
    let n=0;for(const p of peds)if(p.stop===st&&(p.state==='bus'||p.state==='sit'))n++;
    const want=h>=6.5&&h<21.5?2+(st.b.d==='down'||st.b.d==='mid'?1:0):late?0:1;
    if(n<want&&hiddenSpot(pp,st.x,st.z,20,112)&&rnd()<0.5){if(spawnWaiter(st))extra++;}}
  // benches
  if(G.rainK<0.2&&!late)for(const bn of BENCHES){if(extra>=cap)break;const d=Math.hypot(bn.x-pp.x,bn.z-pp.z);if(d>92||d<24)continue;
    if(bn.roll===undefined)bn.roll=rnd();if(bn.roll>0.38)continue;const seat=benchSeat(bn);if(!seat||bn.seats.some(s=>!seatFree(s)))continue;
    if(hiddenSpot(pp,bn.x,bn.z,24,92)){spawnSitter(bn,seat);extra++;bn.roll=1;}}
}
HOOKS.step.push(dt=>{
  if(!LIFE.on)return;LIFE.t+=dt;
  for(const p of peds)if(p.lf===undefined)lifeRole(p);
  lifeEvents();groupsStep(dt);
  LIFE.scanT-=dt;if(LIFE.scanT<=0){LIFE.scanT=0.3;lifeScan();}
  LIFE.popT-=dt;if(LIFE.popT<=0){LIFE.popT=1;lifePopulate();}
});
HOOKS.reset.push(()=>{for(const g of LIFE.groups)g.gone=true;LIFE.groups.length=0;});
// test hooks: __ib.life.counts(), __ib.life.event('boom',x,z), __ib.life.group(x,z,n), __ib.life.populate()
HOOKS.ib.life={
  counts:()=>{const o={peds:peds.length,civ:0,roles:{jog:0,old:0,phone:0,umbrella:0},states:{},groups:LIFE.groups.length,events:{...LIFE.n},umbrellasUp:0,extras:0,stops:BUSSTOPS.length,benches:BENCHES.length};
    const wetNow=G.rainK;for(const p of peds){o.states[p.state]=(o.states[p.state]||0)+1;if(!p.lf||!isCiv(p))continue;o.civ++;
      if(p.jog)o.roles.jog++;if(p.old)o.roles.old++;if(p.phw)o.roles.phone++;if(p.umbC)o.roles.umbrella++;if(p.lfx&&LSTAND[p.state])o.extras++;
      if(p.umbC&&wetNow>0.25+0.25*(p.tmp||0)&&!['cower','sit','down','getup','dance','vend'].includes(p.state))o.umbrellasUp++;}
    o.film=peds.filter(p=>p.state==='film'&&!p.call).length;o.call=peds.filter(p=>p.state==='film'&&p.call).length;return o;},
  event:(k,x,z)=>lifeEvent(k,x,z),
  group:(x,z,n)=>{const a=nearestArea(x,z),q=nearestOnArea(a,x,z);return makeGroup(a,q[0],x,z,n||3).mem.length;},
  populate:()=>{lifePopulate();lifeScan();},
  stops:()=>BUSSTOPS.map(s=>({x:s.x,z:s.z,h:s.h,d:s.b.d})),
  set:(k,v)=>{LIFE[k]=v;},LIFE,
  // a person in a given state for close-ups: o = {old, jog, phone, sty, call, umb, ...}
  make:(x,z,h,state,o={})=>{const p=new Ped(nearestArea(x,z),0);p.x=x;p.z=z;p.h=h;p.state='walk';lifeRole(p);
    if(o.old)makeOld(p);if(o.jog)makeJogger(p);Object.assign(p,o);p.state=state;p.face=h;p.t=1e9;p.lfx=1;p.ex=x+Math.sin(h)*20;p.ez=z+Math.cos(h)*20;p.crk=1;
    if(state==='walk'){const q=nearestOnArea(p.area,x,z);p.s=q[0];}peds.push(p);return peds.length-1;}
};
