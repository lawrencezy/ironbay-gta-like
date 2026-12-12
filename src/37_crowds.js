// ================= crowds: the night market crowd, and square dancing (广场舞) in a car park in the evening =================
const CROWD={t:0,dance:null};
const APRON=[0xf4f4ee,0xf4f4ee,0xd83a2a,0x2a5ad8].map(C3);
function marketOpen(){const h=G.hour;return h>=18.3||h<1.5;}
// ---- the market crowd ----
function marketWalk(p,dt){
  const M=MARKET,sp=(p.spd0||1.1)*0.75;
  p.z+=p.mdir*sp*dt;p.x=damp(p.x,p.mx,1.5,dt);p.h=dampAng(p.h,p.mdir>0?0:PI,6,dt);p.ph+=sp*dt*4.2;p.amp=0.42;p.run=0;p.look=Math.sin(G.simT*0.8+p.tmp*7)*0.35;
  p.mT-=dt;
  if(p.mT<=0&&!p.leave){p.mT=3+rnd()*7;const west=p.mx<M.cx;let best=null;
    for(const s of M.stalls)if((s.face>0)===west&&Math.abs(s.z-p.z)<1.3){best=s;break;}
    if(best&&rnd()<0.65){p.state='browse';p.face=best.face+PI;p.t=3+rnd()*7;return;}}
  if(p.z<M.zin0&&p.mdir<0||p.z>M.zin1&&p.mdir>0){if(p.leave||rnd()<0.3){p.lfm=0;toWalk(p);}else{p.mdir=-p.mdir;p.mx=laneX();}}
}
function laneX(){const M=MARKET;return rnd()<0.5?M.lx0+0.9+(rnd()-0.5)*0.5:M.lx1-0.9+(rnd()-0.5)*0.5;}
function marketPed(x,z){const p=new Ped(MARKET.b&&AREAS.find(a=>a.b===MARKET.b)||nearestArea(x,z),0);p.x=x;p.z=z;p.lfm=1;p.lfv=1;lifeRole(p);peds.push(p);return p;}
function marketCrowd(pp){
  const M=MARKET,d=Math.hypot(pp.x-M.x,pp.z-M.z),open=marketOpen()&&G.rainK<0.6;
  let n=0,nv=0;for(const p of peds)if(p.lfm){if(!open&&p.state!=='flee'&&p.state!=='cower'){p.lfm=0;p.leave=true;if(p.state!=='mwalk')toWalk(p);continue;}n++;if(p.state==='vend')nv++;}
  if(!open||d>135)return;
  const budget=[10,16,24][G.qi]||16;if(n>=budget)return;
  // vendors behind their stalls
  for(const s of M.stalls){if(n>=budget||nv>=Math.ceil(budget*0.4))break;if(s.by&&s.by.state==='vend'&&peds.indexOf(s.by)>=0)continue;
    if(!hiddenSpot(pp,s.vx,s.vz,6,135))continue;
    const p=marketPed(s.vx,s.vz);p.state='vend';p.face=s.face;p.h=s.face;s.by=p;p.shirt=pick(APRON);p.jk=pick(SHIRT);p.tee=true;p.phone=false;p.umbC=null;if(rnd()<0.4){p.hs=4;p.cap=C3(0xf4f4ee);}
    n++;nv++;}
  // people eating at the tables
  for(const t of M.tables)for(const s of t.seats){if(n>=budget)break;if(!seatFree(s)||rnd()<0.45)continue;if(!hiddenSpot(pp,s.x,s.z,6,135))continue;
    const p=marketPed(s.x,s.z);sitOn(p,s,25+rnd()*50);p.eat=true;p.umbC=null;n++;}
  // and people strolling along the stalls
  for(let k=0;k<4&&n<budget;k++){const x=laneX(),z=lerp(M.zin0+1,M.zin1-1,rnd());if(!hiddenSpot(pp,x,z,6,135))continue;
    const p=marketPed(x,z);p.state='mwalk';p.mx=x;p.mdir=rnd()<0.5?1:-1;p.mT=rnd()*4;p.h=p.mdir>0?0:PI;n++;}
}
// ---- square dancing: a dozen neighbours in rows in the car park, the leader facing them ----
const DANCE=(()=>{const b=BLK[3][5],cz=(b.iz0+b.iz1)/2,x=b.ix0+6;lamp(x-1.2,cz-4.6,1,0);return {b,x,z:cz,face:-HPI,on:false,mem:[]};})();
function danceUpdate(p,dt){const D=DANCE,b=G.simT*2.2,o=Math.sin(b*0.5)*0.32,sx=Math.cos(p.face),sz=-Math.sin(p.face);
  p.x=p.hx+sx*o;p.z=p.hz+sz*o;p.h=p.face+Math.sin(b*0.5)*0.35;p.ph=b*0.5;p.amp=0.22;p.run=0;p.hop=Math.abs(Math.sin(b))*0.03;
  if(!D.on){p.hop=0;toWalk(p);}}
function danceCrew(pp){
  const D=DANCE,h=G.hour,d=Math.hypot(pp.x-D.x,pp.z-D.z),want=h>=18.5&&h<21.6&&G.rainK<0.3&&d<140;
  D.mem=D.mem.filter(p=>p.state==='dance'&&peds.indexOf(p)>=0);
  if(!want){D.on=false;return;}
  if(D.mem.length||!hiddenSpot(pp,D.x,D.z,40,140))return;
  D.on=true;const rows=G.qi>=2?3:G.qi===1?3:2,cols=G.qi>=2?4:3,a=AREAS.find(q=>q.b===D.b)||nearestArea(D.x,D.z);
  const mk=(x,z,face,lead)=>{const p=new Ped(a,0);p.x=p.hx=x;p.z=p.hz=z;p.face=face;p.h=face;p.state='dance';p.lfx=0;p.lfd=1;p.lfv=1;lifeRole(p);
    if(!lead&&rnd()<0.75){p.fem=true;p.skirt=rnd()<0.3;p.hs=pick([1,2,0]);}if(rnd()<0.5)makeOld(p);p.state='dance';p.lean=0.04;p.umbC=null;p.phone=false;
    p.shirt=pick([0xd83a5a,0xe8a83a,0x3ab8a8,0xf4f4ee,0xa83ad8].map(C3));p.jk=null;D.mem.push(p);peds.push(p);};
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)mk(D.x+1.8+r*1.7,D.z+(c-(cols-1)/2)*1.6,D.face,false);
  mk(D.x-0.6,D.z,-D.face,true);
}
// ---- per-frame touches: steam over the stalls, food on the counters, the dancers' loudspeaker ----
const FOODC={s_skewer:[0xa8451c,0xd8702a],s_tofu:[0x3a2a1a,0xc8a050],s_fried:[0xd8a040,0x8a5a2a],s_sweet:[0xf0e0c8,0xd84a7a],s_oyster:[0xd8d0c0,0x8a8a80],s_milk:[0xe8d8b8,0x6b3e1f],
  s_chick:[0xd88a2a,0xb86a1a],s_noodle:[0xe8c870,0xc83a2a],s_pancake:[0xe8c878,0x6a8a3a],s_squid:[0xe8b89a,0xc8402a],s_ice:[0xc8f0f0,0xe85a8a],s_potato:[0x8a3a1a,0xf2a040]};
for(const k in FOODC)FOODC[k]=FOODC[k].map(C3);
HOOKS.draw.push(()=>{
  const nt=ENV.nt,M=MARKET,dx=M.x-cam.x,dz=M.z-cam.z;
  if(nt>0.3&&dx*dx+dz*dz<9000&&sphereIn(FR,M.x,2,M.z,30))for(const s of M.stalls){const ex=s.x-cam.x,ez=s.z-cam.z;if(ex*ex+ez*ez>4900)continue;
    const dir=s.face>0?1:-1,x=s.x-dir*0.55,c=FOODC[s.kind];
    for(let k=0;k<3;k++){const cc=c[k&1],z=s.z-0.8+k*0.8;BO.push(x+dir*0.15*(k-1),1.06,z,k*0.7,0.34,0.08,0.3,0,cc[0],cc[1],cc[2],M.PLAIN);}
    if(/skewer|squid|potato/.test(s.kind)){BO.push(x-dir*0.1,1.03,s.z,0,1.6,0.03,0.45,0,1,0.42,0.12,M.EMIS);}}
  const D=DANCE;if(D.on&&D.mem.length){const ex=D.x-1.5-cam.x,ez=D.z+1.4-cam.z;if(ex*ex+ez*ez<6400){BO.push(D.x-1.5,0.5,D.z+1.4,0.4,0.42,0.62,0.36,0,0.12,0.12,0.14,M.PLAIN);
    const k=0.6+0.4*Math.abs(Math.sin(G.simT*4.4));BO.push(D.x-1.5+Math.sin(0.4)*0.19,0.62,D.z+1.4+Math.cos(0.4)*0.19,0.4,0.22,0.22,0.02,0,0.2*k,0.9*k,0.5*k,M.EMIS);}}
});
HOOKS.step.push(dt=>{
  CROWD.t-=dt;const pp=refPoint();
  if(CROWD.t<=0){CROWD.t=1;marketCrowd(pp);danceCrew(pp);}
  // steam and smoke from the cooking stalls at night
  if(marketOpen()&&ENV.nt>0.2&&Math.hypot(pp.x-MARKET.x,pp.z-MARKET.z)<95)for(const s of MARKET.stalls){if(!s.steam||rnd()>dt*2.6)continue;const dir=s.face>0?1:-1,bbq=/skewer|squid|potato/.test(s.kind);
    emit({x:s.x-dir*(0.5+rnd()*0.2),y:1.2,z:s.z+(rnd()-0.5)*1.2,vx:dir*0.25+(rnd()-0.5)*0.3,vy:0.8+rnd()*0.5,vz:(rnd()-0.5)*0.3,life:1.7,s0:0.3,s1:1.5,c:bbq?[0.62,0.6,0.6]:[0.92,0.92,0.94],m:M.SMOKE,g:-0.25,a0:bbq?0.32:0.26});}
});
HOOKS.ib.crowd={market:()=>({open:marketOpen(),stalls:MARKET.stalls.length,tables:MARKET.tables.length,bulbs:MARKET.bulbs.length,
  people:peds.filter(p=>p.lfm).length,vendors:peds.filter(p=>p.lfm&&p.state==='vend').length,eating:peds.filter(p=>p.lfm&&p.state==='sit').length,
  strolling:peds.filter(p=>p.lfm&&(p.state==='mwalk'||p.state==='browse')).length,x:MARKET.x,z:MARKET.z}),
  dance:()=>({on:DANCE.on,n:DANCE.mem.length,x:DANCE.x,z:DANCE.z}),tick:()=>{const pp=refPoint();marketCrowd(pp);danceCrew(pp);}};
