// ================= 防盗器: some parked cars go off when you break in =================
// Getting into a parked car that is not yours may set off its alarm (about one in three, more for the dear ones): the horn
// sounds in bursts and the indicators flash for about eight seconds, people nearby run, and if a police car or an officer
// is close while it sounds, they come for you. Driving off does not stop it; it runs out by itself.
const ALARM={car:null,t:0,beep:0,told:false,n:0};
const ALARM_HI={sports:0.55,muscle:0.5,suv:0.4,pickup:0.35};
function alarmCan(c){return c&&c.mode==='parked'&&!c.mine&&!c.mission&&!c.dead&&c.model!=='police'&&!c.m.amb&&!isBoat(c)&&!(typeof isChop==='function'&&isChop(c))&&!c.alarmTried;}
const _enterA=enterCar;
enterCar=function(c){
  const can=G.state==='play'&&!MS&&alarmCan(c);if(c)c.alarmTried=true;
  _enterA(c);
  if(can&&rnd()<(ALARM_HI[c.model]||0.3)){ALARM.car=c;ALARM.t=8;ALARM.beep=0;ALARM.told=false;ALARM.n++;toast('防盗器响了！快开走','r');
    for(const p of peds)if(Math.hypot(p.x-c.x,p.z-c.z)<28)scare(p,c.x,c.z,0,0);
    if(!G.tips.alarm){TIPS.alarm=()=>'停着的车有的装了防盗器，一撬就响；附近有警察的话会被盯上，赶紧开走';tip('alarm');}}
};
function alarmStep(dt){
  const c=ALARM.car;if(!c)return;if(c.dead||!cars.includes(c)||G.state==='title'){ALARM.car=null;return;}
  ALARM.t-=dt;if(ALARM.t<=0){ALARM.car=null;return;}
  ALARM.beep-=dt;if(ALARM.beep<=0){ALARM.beep=0.6;const pp=player.car||player,d=Math.hypot(pp.x-c.x,pp.z-c.z);if(d<90)hornSound(hornKind(c),Math.max(0.15,1-d/90)*0.8);}
  if(!ALARM.told&&G.state==='play'&&heatLevel()===0){
    let seen=false;for(const o of cars)if(o.mode==='police'&&!o.dead&&Math.hypot(o.x-c.x,o.z-c.z)<50){seen=true;break;}
    if(!seen)for(const p of peds)if(p.team==='cop'&&Math.hypot(p.x-c.x,p.z-c.z)<35){seen=true;break;}
    if(seen){ALARM.told=true;addHeat(1);toast('警察听到防盗器了','r');}}
}
function alarmDraw(){
  const c=ALARM.car;if(!c||Math.sin(G.simT*11)<0)return;const fx=Math.sin(c.h),fz=Math.cos(c.h),rx=fz,rz=-fx,hl=c.m.l/2-0.15,hw=c.m.w/2-0.12,y=(c.y||ground(c.x,c.z))+0.75;
  for(const a of [-1,1])for(const b of [-1,1])BO.push(c.x+fx*hl*a+rx*hw*b,y,c.z+fz*hl*a+rz*hw*b,c.h,0.28,0.16,0.16,0,3.2,1.6,0.25,M.EMIS);
}
HOOKS.step.push(alarmStep);HOOKS.draw.push(alarmDraw);HOOKS.reset.push(()=>{ALARM.car=null;});
Object.assign(HOOKS.ib,{ALARM});
