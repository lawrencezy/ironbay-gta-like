// ================= 帮派地盘: two rival gangs hold six parts of the city; their people hang about there, fight a 地盘争夺 to take a part, it pays every in-game day, and they come back for it =================
// Zones are block rectangles (corner flags in the owner's colour; tinted on the minimap and the big map). Gang members are team 'thug'
// shooters from 55_combat.js (makeShooter/fightUpdate/tactics) in gang colours, plus a few unarmed brawlers (state 'tfb', handled here).
// They stand in a group on a pavement of their zone; linger near them or hit them and the group attacks. Knock out 3 inside the zone
// and a 地盘争夺 starts: a side mission (MS k 'turf') with 3 waves on foot and by car, a time limit, and leaving the zone fails it.
// Owned zones pay at midnight (in-game). Now and then (player near an owned zone, nothing else running) a gang comes back: 保卫地盘 (2 waves).
// Nothing spawns during story missions or other activities; everything is cleared on respawn. State in kv('turf').
const GANGS=[
  {id:'feng',name:'黄蜂帮',col:'#f2b01e',c3:C3(0xf2b01e),jk:C3(0xe3a512),shirt:C3(0x151515),pants:C3(0x18181a),cap:C3(0x151515),car:C3(0x8a6106),
    taunt:['看什么看？这条街是黄蜂帮的！','黄蜂帮的地盘，外人滚远点。','再晃一下，蛰你一身包。']},
  {id:'lin',name:'青鳞会',col:'#19b8a6',c3:C3(0x19b8a6),jk:C3(0x0f8a7c),shirt:C3(0xf0efe8),pants:C3(0x1f2a33),cap:C3(0x14a594),car:C3(0x0b5a52),
    taunt:['兄弟，走错路了吧？','青鳞会的街，不欢迎生面孔。','数到三，还不走就别走了。']},
  {id:'me',name:'自家兄弟',col:'#46d86a',c3:C3(0x46d86a)}];
const TF_ME=2,TF_KILLS=3;
// [id, name, block i0,j0,i1,j1, holder at the start, pay per in-game day]
const ZONES=[['bshan','北山坡',0,0,1,2,0,500],['bmatou','北码头',11,0,11,2,0,600],['dongpo','东坡后街',9,6,10,7,0,600],
  ['xinan','西南街区',0,9,1,10,1,500],['laojie','南岸老街',3,9,4,10,1,550],['gongdi','工地片区',6,9,7,10,1,650]].map(([id,name,i0,j0,i1,j1,g0,inc])=>
  ({id,name,i0,j0,i1,j1,g0,inc,x0:i0*P,z0:j0*P,x1:(i1+1)*P,z1:(j1+1)*P,cx:(i0+i1+1)/2*P,cz:(j0+j1+1)/2*P,spots:[],flags:[]}));
const TF={own:{},taken:0,defended:0,lost:0,earned:0,hint:0,defT:300,
  groups:[],war:null,kills:{},cool:{},cur:-1,enterT:{},lastH:null,tgt:{x:0,z:0},seen:0};
{const s=kv('turf');if(s&&typeof s==='object'){
  if(s.own&&typeof s.own==='object')for(const Z of ZONES){const o=s.own[Z.id];if(o===0||o===1||o===2)TF.own[Z.id]=o;}
  for(const f of ['taken','defended','lost','earned','hint','defT'])if(typeof s[f]==='number'&&isFinite(s[f]))TF[f]=Math.max(0,Math.floor(s[f]));}}
for(const Z of ZONES)if(TF.own[Z.id]==null)TF.own[Z.id]=Z.g0;
const tfSave=()=>kvSet('turf',{own:TF.own,taken:TF.taken,defended:TF.defended,lost:TF.lost,earned:TF.earned,hint:TF.hint,defT:Math.round(TF.defT)});
const tfOwner=Z=>TF.own[Z.id];
const tfMine=()=>ZONES.filter(Z=>tfOwner(Z)===TF_ME);
const tfIn=(Z,x,z,m=0)=>x>Z.x0-m&&x<Z.x1+m&&z>Z.z0-m&&z<Z.z1+m;
const tfDist=(Z,x,z)=>Math.hypot(Math.max(Z.x0-x,0,x-Z.x1),Math.max(Z.z0-z,0,z-Z.z1));
const tfAlive=p=>!!p&&!p.ko&&!p.fled&&peds.indexOf(p)>=0;
const tfHex=(h,a)=>'rgba('+parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16)+','+a+')';

// ---- places: pavement spots where a group stands (away from shops, garages and mission starts), flags at the zone's corners ----
{const away=[SAFE,BAO,BLACK,PSTATION,TVST,DROP,FOOD,HOSP,QUAY,SITES_POS.repair,...SITES,...PLACES.map(S=>({x:S.fx,z:S.fz})),...TRIALS,...STORY.filter(d=>d.at).map(d=>d.at)];
  for(const Z of ZONES){
    for(let i=Z.i0;i<=Z.i1;i++)for(let j=Z.j0;j<=Z.j1;j++)for(let side=0;side<4;side++)for(const off of [-12,0,12]){
      const q=sidePt(i,j,side,off,1.5),along=side<2?[0,1]:[1,0];
      if(pointBlocked(q.x,q.z,0.7)||!keepClear(q.x,q.z)||overWater(q.x,q.z)||away.some(a=>Math.hypot(a.x-q.x,a.z-q.z)<32))continue;
      Z.spots.push({x:q.x,z:q.z,ax:along[0],az:along[1]});}
    const cor=[[Z.i0,Z.j0,1,1],[Z.i1,Z.j0,-1,1],[Z.i0,Z.j1,1,-1],[Z.i1,Z.j1,-1,-1]];
    for(const [i,j,sx,sz] of cor){const bx=sx>0?i*P+R/2:(i+1)*P-R/2,bz=sz>0?j*P+R/2:(j+1)*P-R/2;
      for(const d of [2.2,3.4,5,7]){const x=bx+sx*d,z=bz+sz*2.2;if(pointBlocked(x,z,0.35)||overWater(x,z))continue;Z.flags.push({x,z,y:ground(x,z),ph:x*0.37});break;}}}}

// ---- gang members ----
function tfMember(x,z,g,kind,alert){
  const Gd=GANGS[g],q=makeShooter(x,z,'thug',kind==='smg'?'smg':'pistol');
  q.jk=Gd.jk;q.shirt=Gd.shirt;q.pants=Gd.pants;q.tee=true;q.cap=Gd.cap;q.hs=rnd()<0.6?4:q.fem?2:pick([0,3]);q.skirt=false;q.phone=false;
  q.hp=q.tfHp=kind==='brawl'?55:60;q.tf=g;q.alert=!!alert;q.fireT=1.2+rnd()*1.6;q.side=rnd()<0.5?1:-1;
  if(kind==='brawl'){q.tfb=1;q.state='tfb';q.fireT=99;}
  return q;
}
const tfKind=(war)=>{const r=rnd();return r<(war?0.15:0.25)?'brawl':r<(war?0.4:0.38)?'smg':'pistol';};
// unarmed members: run at you and throw punches (the swing uses drawPed's punch arm); in a car they stand off and wait
function tfBrawl(p,dt){
  if(p.punchT>0)p.punchT-=dt;
  if(p.stagT>0){staggerStep(p,dt);return;}
  if(!p.alert){p.amp*=0.9;p.run=0;p.look=Math.sin(G.simT*0.8+p.x)*0.4;return;}
  const tgt=player.car||player,dx=tgt.x-p.x,dz=tgt.z-p.z,d=Math.hypot(dx,dz)||1,want=player.car?3.4:1.1;
  if(d>want){const sp=d>6?5.1:3,ox=p.x,oz=p.z;p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;p.ph+=sp*dt*2.8;p.amp=sp>3.5?0.95:0.6;p.run=sp>3.5?1:0;pushOut(p,0.35);
    p.stuckT=Math.hypot(p.x-ox,p.z-oz)<sp*dt*0.3?(p.stuckT||0)+dt:0;if(p.stuckT>0.8){p.x+=-dz/d*p.side*sp*dt;p.z+=dx/d*p.side*sp*dt;pushOut(p,0.35);}}
  else{p.amp*=0.85;p.run=0;}
  p.h=dampAng(p.h,Math.atan2(dx,dz),10,dt);p.gunOut=false;p.cd=(p.cd||0)-dt;
  if(!player.car&&player.state==='foot'&&d<1.6&&p.cd<=0&&G.state==='play'){p.punchT=0.34;p.cd=1.1+rnd()*0.7;p.swing=0.15;sfx('punch',0.55);}
  if(p.swing>0){p.swing-=dt;if(p.swing<=0&&!player.car&&player.state==='foot'&&Math.hypot(player.x-p.x,player.z-p.z)<1.9){hurtPlayer(7);sfx('thud',0.6);cam.shake=Math.min(0.5,cam.shake+0.2);
    if(rnd()<0.18)knock(player,{vx:dx/d*4,vz:dz/d*4,spd:4},true);}}
}
{const _ls=lifeState;lifeState=function(p,dt){if(p.state==='tfb'){tfBrawl(p,dt);return;}return _ls(p,dt);};}
// knocking a member down with a car or a punch is gang business: no stars for it (carHitsPeople/punchStep ask right after the knock)
{const _ah=addHeat;addHeat=function(v){for(const p of peds)if(p.tf!=null&&p.state==='down'&&p.hitCd>0.999)return;return _ah(v);};}
// what a member goes through each frame: back to fists after getting up, hurt by a car that knocked it down, its kill counted
function tfWatch(p,dt){
  if(p.tfb&&p.state==='fight')p.state='tfb';
  const was=p.tfSt;p.tfSt=p.state;
  if(p.state==='down'&&was!=='down'&&!p.ko){const c=player.car;if(c&&c.spd>4.5&&Math.hypot(c.x-p.x,c.z-p.z)<7)shootPed(p,18+c.spd*3.2,c.x,c.z,true);}
  const hit=p.hp<p.tfHp||p.state==='down'||p.ko;p.tfHp=p.hp;
  if(p.ko&&!p.tfK){p.tfK=1;return 2;}
  return hit?1:0;
}

// ---- groups hanging about in enemy zones ----
function tfFree(){return G.state==='play'&&G.story>=1&&!MS;}
function tfSpawnGroup(zi){
  const Z=ZONES[zi],pp=player.car||player;let best=null,bs=1e9;
  for(const s of Z.spots){const d=Math.hypot(s.x-pp.x,s.z-pp.z);if(d<38||d>125||(d<75&&inView(s.x,s.z)))continue;const sc=d+rnd()*30;if(sc<bs){bs=sc;best=s;}}
  if(!best)return null;
  const g=tfOwner(Z),n=zi===1?4:ri(3,4),grp={zi,g,mem:[],x:best.x,z:best.z,alert:false,warn:false,linger:0,far:0};
  const offs=[[-1.8,0],[-0.6,0.7],[0.6,-0.7],[1.8,0]];
  for(let k=0;k<n;k++){const [a,l]=offs[k],x=best.x+best.ax*a+best.az*l,z=best.z+best.az*a+best.ax*l;if(pointBlocked(x,z,0.4))continue;
    const q=tfMember(x,z,g,k===1?'brawl':tfKind(false),false);q.h=Math.atan2(best.x-x,best.z-z)+(rnd()-0.5)*0.6;grp.mem.push(q);}
  if(!grp.mem.length)return null;
  TF.groups.push(grp);return grp;
}
function tfDropGroup(grp,now){for(const p of grp.mem){const i=peds.indexOf(p);if(i<0)continue;if(now||(!p.ko&&distTo(p.x,p.z)>45&&!inView(p.x,p.z)))peds.splice(i,1);else{p.alert=false;}}
  const k=TF.groups.indexOf(grp);if(k>=0)TF.groups.splice(k,1);}
function tfAlert(grp,why){if(grp.alert)return;grp.alert=true;grp.far=0;for(const p of grp.mem)if(tfAlive(p))p.alert=true;
  if(why&&!MS)toast(GANGS[grp.g].name+'：'+why,'r');}
function tfGroups(dt){
  const pp=player.car||player,onFoot=!player.car&&player.state==='foot',slowCar=player.car&&player.car.spd<2,story=MS&&MS.story;
  for(let gi=TF.groups.length-1;gi>=0;gi--){const grp=TF.groups[gi],Z=ZONES[grp.zi];
    if(story||tfOwner(Z)!==grp.g){tfDropGroup(grp,!!story);continue;}
    let live=0,hit=false;
    for(const p of grp.mem){if(peds.indexOf(p)<0)continue;const w=tfWatch(p,dt);
      if(w===2){if(tfIn(Z,pp.x,pp.z,25)){const k=TF.kills[grp.zi]=(TF.kills[grp.zi]||0)+1;if(k<TF_KILLS&&!MS)toast(Z.name+'：打倒'+GANGS[grp.g].name+' '+k+'/'+TF_KILLS+(k===1?' · 再打倒几个，他们就会叫人来抢地盘':''),'y');}hit=true;}
      else if(w===1)hit=true;
      if(tfAlive(p))live++;}
    if(!live){tfDropGroup(grp,false);TF.cool[grp.zi]=50;continue;}
    const d=Math.hypot(pp.x-grp.x,pp.z-grp.z);
    // shots fired close by, a member hurt: the whole group turns on you
    if(hit)tfAlert(grp,null);
    else if(!grp.alert&&G.simT-GUNST.lastShot<0.25&&d<30)tfAlert(grp,'有人开枪！干他！');
    else if(!grp.alert&&!MS&&G.story>=1&&((onFoot&&d<11)||(slowCar&&d<9))){grp.linger+=dt;
      if(grp.linger>1.4&&!grp.warn){grp.warn=true;toast(GANGS[grp.g].name+'：'+pick(GANGS[grp.g].taunt),'r');sfx('blip');}
      if(grp.linger>7)tfAlert(grp,'给脸不要脸，上！');}
    else if(!grp.alert){grp.linger=Math.max(0,grp.linger-dt*0.6);if(grp.linger<=0)grp.warn=false;}
    if(grp.warn&&!grp.alert)for(const p of grp.mem)if(tfAlive(p)&&p.state!=='down')p.h=dampAng(p.h,Math.atan2(pp.x-p.x,pp.z-p.z),4,dt);
    // calm down once you are long gone; leave the city's memory when far away and out of sight
    if(grp.alert){grp.far=d>80?grp.far+dt:0;if(grp.far>8){grp.alert=false;grp.warn=false;grp.linger=0;for(const p of grp.mem)p.alert=false;}}
    if(d>150&&(!inView(grp.x,grp.z)||d>220))tfDropGroup(grp,true);
  }
  if(!tfFree()||TF.war)return;
  // keep one group in each enemy zone near you (two at most)
  TF.spT=(TF.spT||0)-dt;if(TF.spT>0||TF.groups.length>=2)return;TF.spT=0.8;
  let bz=-1,bd=1e9;ZONES.forEach((Z,i)=>{if(tfOwner(Z)===TF_ME||(TF.cool[i]||0)>0||TF.groups.some(g=>g.zi===i))return;const d=tfDist(Z,pp.x,pp.z);if(d<110&&d<bd){bd=d;bz=i;}});
  if(bz>=0)tfSpawnGroup(bz);
}

// ---- 地盘争夺 (take a zone) and 保卫地盘 (keep one): a side mission with waves ----
function tfFootSpot(dmin,dmax){let fb=null;for(let i=0;i<14;i++){const s=evSpot(dmin,dmax,false);if(!s)continue;if(!inView(s.x,s.z))return s;fb=fb||s;}return fb;}
function tfStart(zi,kind,g){
  if(MS||TF.war)return false;const Z=ZONES[zi],def=kind==='def';g=g??(def?Z.g0:tfOwner(Z));if(g===TF_ME)return false;
  const Gd=GANGS[g],limit=def?120:180;
  MS={side:true,k:'turf',site:{cd:0},stage:0,t:limit,limit,timed:true,c3:Gd.c3,tip:0,ents:{cars:[]},title:(def?'保卫地盘 · ':'地盘争夺 · ')+Z.name,text:''};
  const W=TF.war={kind,zi,g,ms:MS,wave:0,waves:def?2:3,ents:[],cars:[],pause:0,away:0,n:0};
  // the members already there join the first wave
  for(let i=TF.groups.length-1;i>=0;i--){const grp=TF.groups[i];if(grp.zi!==zi)continue;for(const p of grp.mem)if(tfAlive(p)){p.alert=true;p.mission=true;W.ents.push(p);}TF.groups.splice(i,1);}
  tfWave(W);TF.kills[zi]=0;
  if(def)banner('保卫地盘 · '+Z.name,Gd.name+'来抢地盘了！打退两波人 · 跑远了地盘就丢了','bad');
  else banner('地盘争夺 · '+Z.name,Gd.name+'叫人来了：顶住三波，把他们打光 · 离开地盘就算输','y');
  sfx('alert');tip('mission');return true;
}
const TF_WAVES={war:[[3,0],[1,1],[2,1]],def:[[3,0],[1,1]]};
function tfWave(W){
  const [foot,ncar]=TF_WAVES[W.kind][W.wave],pp=player.car||player;
  const need=W.wave===0?Math.max(1,foot-W.ents.filter(tfAlive).length):foot;
  for(let i=0;i<need;i++){const s=tfFootSpot(28,55);if(!s)continue;const q=tfMember(s.x,s.z,W.g,tfKind(true),true);q.mission=true;W.ents.push(q);}
  for(let i=0;i<ncar;i++){
    const n0=rtSpawnNode(85,150);if(!n0){for(let k=0;k<3;k++){const s=tfFootSpot(30,60);if(s){const q=tfMember(s.x,s.z,W.g,tfKind(true),true);q.mission=true;W.ents.push(q);}}continue;}
    let nodes=nodePath(n0,nodeOf(pp.x,pp.z));if(nodes.length<2)nodes.push(rtNext(n0,null,false));
    const c=new Car('suv',0,0,0,'ai');placeOnNode(c,nodes);c.route=laneRoute(nodes);c.wi=1;c.wr=9;c.stopAt=true;c.maxV=18;
    c.col=GANGS[W.g].car;c.mission=true;c.tfCrew=3;c.tfAge=0;c.tfStuck=0;c.tfRe=0;cars.push(c);W.cars.push(c);W.ms.ents.cars.push(c);}
  if(W.wave>0)toast('第 '+(W.wave+1)+' 波：'+GANGS[W.g].name+(ncar?'开车来了！':'又来人了！'),'r');
}
function tfUnload(W,c){
  const fx=Math.sin(c.h),fz=Math.cos(c.h),k=c.m.w/2+0.8;
  for(let i=0;i<(c.tfCrew||0);i++){const s=i%2?-1:1,back=(i>>1)*1.3;let x=c.x+fz*k*s-fx*back,z=c.z-fx*k*s-fz*back;
    if(pointBlocked(x,z,0.4)){x=c.x-fz*k*s-fx*back;z=c.z+fx*k*s-fz*back;}
    const q=tfMember(x,z,W.g,tfKind(true),true);q.mission=true;q.h=c.h;W.ents.push(q);}
  c.tfCrew=0;c.mode='parked';c.driver=false;c.gas=0;c.brake=1;c.mission=false;sfx('door');
  const i=W.ms.ents.cars.indexOf(c);if(i>=0)W.ms.ents.cars.splice(i,1);
}
function tfWarStep(dt){
  const W=TF.war;if(!W)return;
  if(MS!==W.ms){tfWarGone();return;}
  const Z=ZONES[W.zi],pp=player.car||player;
  GUNST.reportT=0; // a gang war: nobody here calls the police about the shooting
  for(const p of W.ents)if(peds.indexOf(p)>=0)tfWatch(p,dt);
  // a member who is stuck far off and out of sight for 15 s gives up (no pathfinding, so this keeps a wave from hanging)
  for(const p of W.ents){if(!tfAlive(p))continue;const far=Math.hypot(p.x-pp.x,p.z-pp.z)>40&&!inView(p.x,p.z);p.tfFar=far?(p.tfFar||0)+dt:0;
    if(p.tfFar>15){p.fled=true;const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);}}
  // the cars on their way: unload next to you, when stuck, or when they have been driving too long; a wreck takes its crew with it
  for(let i=W.cars.length-1;i>=0;i--){const c=W.cars[i];
    if(cars.indexOf(c)<0||c.dead||c.sunk){W.cars.splice(i,1);const k=W.ms.ents.cars.indexOf(c);if(k>=0)W.ms.ents.cars.splice(k,1);c.mission=false;continue;}
    if(!c.tfCrew){W.cars.splice(i,1);continue;}
    c.byPlayer=0;c.tfAge+=dt;const d=Math.hypot(c.x-pp.x,c.z-pp.z);c.tfStuck=c.spd<1?c.tfStuck+dt:0;
    if(d<17||(c.done&&d<45)||(c.tfStuck>3&&d<60)||c.tfAge>40){tfUnload(W,c);W.cars.splice(i,1);continue;}
    c.tfRe+=dt;if(c.tfRe>4&&(c.done||d>50)){c.tfRe=0;const a=nodeOf(c.x,c.z),b=nodeOf(pp.x,pp.z);let nodes=nodePath(a,b);
      if(nodes.length>=2){c.route=laneRoute(nodes);c.wi=1;c.done=false;}}}
  const alive=W.ents.filter(tfAlive),crew=W.cars.reduce((s,c)=>s+(c.tfCrew||0),0),left=alive.length+crew;
  // the zone: leave it for 10 s (40 m of slack when defending) and it is lost
  const inside=tfIn(Z,pp.x,pp.z,W.kind==='def'?40:8);
  if(!inside){W.away+=dt;if(W.away>10){tfWarEnd(false,W.kind==='def'?'你跑远了':'离开了'+Z.name);return;}}else W.away=Math.max(0,W.away-dt*2);
  if(W.pause>0){W.pause-=dt;MS.text='第 '+(W.wave+1)+'/'+W.waves+' 波马上就到…';if(W.pause<=0)tfWave(W);}
  else if(left===0){W.wave++;if(W.wave>=W.waves){tfWarEnd(true);return;}W.pause=3.5;MS.t+=10;sfx('ok');toast('这一波打退了！+10s','y');}
  else MS.text='第 '+(W.wave+1)+'/'+W.waves+' 波 · 打倒'+GANGS[W.g].name+' · 还剩 '+left+' 人';
  if(!inside)MS.text='回到'+Z.name+'里！（'+Math.max(0,Math.ceil(10-W.away))+'s）';
  // the target beam: on the nearest of them (a car on its way counts), or the zone when you are outside
  let tg=null,bd=1e9;
  if(inside){for(const p of alive){const d=Math.hypot(p.x-pp.x,p.z-pp.z);if(d<bd){bd=d;tg=p;}}for(const c of W.cars){const d=Math.hypot(c.x-pp.x,c.z-pp.z);if(d<bd){bd=d;tg=c;}}}
  if(!inside||!tg){TF.tgt.x=Z.cx;TF.tgt.z=Z.cz;}else{TF.tgt.x=tg.x;TF.tgt.z=tg.z;}
  MS.target=inside&&(!tg||bd<9)?null:TF.tgt;
}
function tfDropWarPeds(W,now){
  for(const p of W.ents){const i=peds.indexOf(p);if(i<0)continue;
    if(now||(!p.ko&&distTo(p.x,p.z)>45&&!inView(p.x,p.z))){peds.splice(i,1);continue;}
    p.mission=false;if(p.ko)continue;p.alert=false;p.fled=true;
    const a=Math.atan2(p.x-player.x,p.z-player.z);p.fx=Math.sin(a);p.fz=Math.cos(a);endCover(p);p.state='flee';p.t=6;}
  for(const c of W.cars){if(now){const i=cars.indexOf(c);if(i>=0&&c!==player.car)cars.splice(i,1);}else{c.tfCrew=0;vgDrop(c);}}
  W.ents.length=0;W.cars.length=0;
}
function tfWarEnd(ok,why){
  const W=TF.war;if(!W)return;const Z=ZONES[W.zi],Gd=GANGS[W.g];
  if(ok&&W.kind==='war'){const pay=1200+Z.inc;TF.own[Z.id]=TF_ME;TF.taken++;G.money+=pay;G.stats.missions++;
    banner('拿下 '+Z.name+'！',Gd.name+'被赶走了 · +$'+fmt(pay)+' · 以后每天 0 点收保护费 $'+fmt(Z.inc),'y');sfx('coin');
    if(TF.defT<150)TF.defT=150+rnd()*120;}
  else if(ok){const pay=600+Math.round(MS.t*5);TF.defended++;G.money+=pay;banner('守住了 '+Z.name,Gd.name+'灰溜溜地走了 · +$'+fmt(pay),'y');sfx('coin');}
  else if(W.kind==='def'){TF.own[Z.id]=W.g;TF.lost++;banner('地盘丢了',Z.name+' 被'+Gd.name+'抢走了'+(why?' · '+why:''),'bad');sfx('fail');}
  else{banner('争夺失败',why||'',"bad");sfx('fail');}
  tfDropWarPeds(W,false);if(MS===W.ms)MS=null;TF.war=null;TF.cool[W.zi]=ok?0:60;TF.kills[W.zi]=0;
  save();tfSave();
}
// the mission ended from outside (time ran out, downed, busted: endMission already said so): a defended zone is lost
function tfWarGone(now){
  const W=TF.war;if(!W)return;const Z=ZONES[W.zi];
  if(W.kind==='def'){TF.own[Z.id]=W.g;TF.lost++;setTimeout(()=>toast(Z.name+' 被'+GANGS[W.g].name+'抢走了','r'),1300);}
  tfDropWarPeds(W,!!now);if(MS===W.ms)MS=null;TF.war=null;TF.cool[W.zi]=60;TF.kills[W.zi]=0;tfSave();
}

// ---- per frame ----
function tfStep(dt){
  const pp=player.car||player;
  for(const k in TF.cool)if(TF.cool[k]>0)TF.cool[k]-=dt;
  tfGroups(dt);tfWarStep(dt);
  if(TF.groups.some(g=>g.alert&&Math.hypot(g.x-pp.x,g.z-pp.z)<70))GUNST.reportT=0;
  // midnight: protection money from every zone you hold
  if(TF.lastH!=null&&G.hour+12<TF.lastH){const mine=tfMine();if(mine.length){const n=mine.reduce((s,Z)=>s+Z.inc,0);G.money+=n;TF.earned+=n;
    toast('新的一天 · '+mine.length+' 块地盘的保护费 +$'+fmt(n),'y');sfx('coin');save();tfSave();}}
  TF.lastH=G.hour;
  // which zone you are in: a word when you walk into one
  let cur=-1;ZONES.forEach((Z,i)=>{if(tfIn(Z,pp.x,pp.z))cur=i;});
  if(cur!==TF.cur){TF.cur=cur;if(cur>=0&&G.story>=1&&!MS){const Z=ZONES[cur],o=tfOwner(Z);
    if(G.simT-(TF.enterT[cur]??-99)>45){TF.enterT[cur]=G.simT;toast(o===TF_ME?'自家地盘 · '+Z.name:'进入'+GANGS[o].name+'的地盘 · '+Z.name,o===TF_ME?'y':'');}
    if(o!==TF_ME&&!TF.hint){TF.hint=1;tfSave();setTimeout(()=>toast('打倒 '+TF_KILLS+' 个'+GANGS[o].name+'的人，就能开打「地盘争夺」，抢下来天天收保护费','y'),1600);}}}
  // a war: enough of them knocked out while you are in their zone
  if(!TF.war&&tfFree()&&!EV.k)for(let i=0;i<ZONES.length;i++){if((TF.kills[i]||0)>=TF_KILLS&&tfOwner(ZONES[i])!==TF_ME&&tfIn(ZONES[i],pp.x,pp.z,25)){tfStart(i,'war');break;}}
  // they come back for one of yours, now and then, when you are close by and free
  if(!TF.war&&tfMine().length){TF.defT-=dt;if(TF.defT<=0){TF.defT=20;
    if(tfFree()&&!EV.k&&!VG.ms&&heatLevel()===0&&!dlgBusy()&&!G.freeze&&player.hp>40){
      const Z=tfMine().find(Z=>tfDist(Z,pp.x,pp.z)<30);if(Z&&tfStart(ZONES.indexOf(Z),'def'))TF.defT=300+rnd()*240;}}}
  TF.saveT=(TF.saveT||0)+dt;if(TF.saveT>20){TF.saveT=0;tfSave();}
}
function tfReset(){
  if(TF.war)tfWarGone(true);
  for(const grp of TF.groups.slice())tfDropGroup(grp,true);
  TF.kills={};TF.cur=-1;TF.defT=Math.max(TF.defT,60);
}

// ---- drawing: corner flags in the owner's colour, a mark over each enemy of a war ----
function tfDraw(){
  if(G.state==='title')return;const t=G.simT;
  for(const Z of ZONES){const o=tfOwner(Z),c=GANGS[o].c3,warZ=TF.war&&ZONES[TF.war.zi]===Z;
    for(const f of Z.flags){const dx=f.x-cam.x,dz=f.z-cam.z;if(dx*dx+dz*dz>120*120||!sphereIn(FR,f.x,2,f.z,3))continue;
      BO.push(f.x,f.y+1.9,f.z,0,0.08,3.8,0.08,0,0.75,0.76,0.78,M.PLAIN);
      const w=Math.sin(t*3+f.ph)*0.25;BO.push(f.x+0.6,f.y+3.35,f.z,w,1.15,0.68,0.04,0,c[0],c[1],c[2],warZ&&(t*4|0)%2?M.EMIS:M.PLAIN);
      BO.push(f.x+0.6,f.y+3.05,f.z,w,1.17,0.1,0.05,0,0.12,0.12,0.13,M.PLAIN);}}
  const W=TF.war;if(!W)return;const c=GANGS[W.g].c3;
  for(const p of W.ents){if(!tfAlive(p))continue;const dx=p.x-cam.x,dz=p.z-cam.z;if(dx*dx+dz*dz>90*90)continue;
    BO.push(p.x,p.y+2.3+Math.sin(t*4+p.x)*0.1,p.z,t*2,0.3,0.3,0.3,0.785,c[0],c[1],c[2],M.EMIS);}
}
// ---- the map: each zone tinted in its owner's colour (dashed edge while it is someone else's); names on the big map ----
function tfMap(c,to,dpr,big){
  if(G.state==='title')return;const wide=c.canvas.width/dpr>450,fl=(G.simT*4|0)%2;
  c.save();
  for(const Z of ZONES){const o=tfOwner(Z),col=GANGS[o].col,warZ=TF.war&&ZONES[TF.war.zi]===Z;
    const pts=[to(Z.x0,Z.z0),to(Z.x1,Z.z0),to(Z.x1,Z.z1),to(Z.x0,Z.z1)];
    c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();
    c.fillStyle=tfHex(col,warZ?(fl?0.42:0.18):big?0.26:0.24);c.fill();
    c.setLineDash(o===TF_ME?[]:[5*dpr,4*dpr]);c.lineWidth=(big?2:1.5)*dpr;c.strokeStyle=tfHex(col,0.9);c.stroke();c.setLineDash([]);
    if(big&&wide){const [sx,sy]=to(Z.cx,Z.cz),fs=Math.round(11*dpr);c.font=`700 ${fs}px ${FONT_ZH}`;c.textAlign='center';c.textBaseline='middle';
      const l1=Z.name,l2=o===TF_ME?'自家地盘 · $'+fmt(Z.inc)+'/天':GANGS[o].name;
      for(const [tx,yy,fc] of [[l1,sy-fs*0.6,'#fff'],[l2,sy+fs*0.65,o===TF_ME?'#b8ffc8':tfHex(col,1)]]){c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText(tx,sx,yy);c.fillStyle=fc;c.fillText(tx,sx,yy);}}}
  c.restore();
}
HOOKS.step.push(tfStep);HOOKS.draw.push(tfDraw);HOOKS.map.unshift(tfMap);HOOKS.reset.push(tfReset);

// ---- phone: a 地盘 section in 记录, the zones in 去哪玩 ----
{const _rec=phRec,_go=phGo;
  const go=Z=>()=>{const [k,m]=nodeOf(Z.cx,Z.cz);G.wp={x:k*P,z:m*P};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');};
  phRec=function(L){_rec(L);const mine=tfMine(),pay=mine.reduce((s,Z)=>s+Z.inc,0);
    L.appendChild(el('div','phH','帮派地盘 '+mine.length+'/'+ZONES.length));
    phRow(L,mine.length?'每天 0 点收保护费 $'+fmt(pay):'还没有自己的地盘','累计收了 $'+fmt(TF.earned)+' · 抢下 '+TF.taken+' 次 · 守住 '+TF.defended+' 次 · 被抢走 '+TF.lost+' 次');
    for(const Z of ZONES){const o=tfOwner(Z);phRow(L,Z.name+' · '+(o===TF_ME?'你的':GANGS[o].name),o===TF_ME?'每天 $'+fmt(Z.inc):'打下来每天 $'+fmt(Z.inc));}};
  phGo=function(L){_go(L);const lock=G.story<1?'完成第一个剧情任务后开放':null;
    L.appendChild(el('div','phH','帮派地盘（'+tfMine().length+'/'+ZONES.length+'）'));
    for(const Z of ZONES){const o=tfOwner(Z);phRow(L,Z.name+' · '+(o===TF_ME?'你的地盘':GANGS[o].name),lock||(o===TF_ME?'每天 0 点收保护费 $'+fmt(Z.inc)+' · 常有人来抢，守住它':'打倒 '+TF_KILLS+' 个帮众开打「地盘争夺」· 拿下每天 $'+fmt(Z.inc)),'导航',lock?null:go(Z),!!lock);}};}
HOOKS.ib.turf={TF,ZONES,GANGS,tfStart,tfWarEnd,tfSpawnGroup,tfReset,tfSave,
  members:()=>peds.filter(p=>p.tf!=null&&peds.indexOf(p)>=0),
  setOwner:(i,o)=>{TF.own[ZONES[i].id]=o;tfSave();},
  inZone:i=>{const pp=player.car||player;return tfIn(ZONES[i],pp.x,pp.z);}};
