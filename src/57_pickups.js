// ================= pickups: ammunition dropped by officers and gang members; health and armour around the city =================
const DROPS=[],PICKS=[],PICK_RESPAWN=150;
// fixed health (hp) and armour (ar) pickups on sidewalks: [block i, block j, side, kind]
for(const [i,j,s,kind] of [[1,3,1,'hp'],[5,2,3,'hp'],[8,6,0,'hp'],[3,10,2,'hp'],[6,5,0,'ar'],[10,6,1,'ar'],[2,6,3,'ar']]){
  for(const off of [0,4,-4,8,-8,12,-12]){const q=sidePt(i,j,s,off);if(!pointBlocked(q.x,q.z,0.9)){PICKS.push({x:q.x,z:q.z,kind,at:0});break;}}}
// a knocked-out officer or gang member sometimes leaves a box of rounds for his gun
function pickupDrop(q){const ch=q.swat?0.75:q.team==='thug'?0.6:0.5;if(rnd()>ch)return;
  const gun=q.gun==='smg'?'smg':'pistol';if(DROPS.length>=14)DROPS.shift();
  DROPS.push({x:q.x+(rnd()-0.5)*0.8,z:q.z+(rnd()-0.5)*0.8,gun,n:gun==='smg'?30:12,t:45});}
function takeAmmo(o){const k=G.arms[o.gun]?o.gun:G.arms.pistol?'pistol':G.arms.smg?'smg':G.arms.shotgun?'shotgun':null;if(!k)return false;
  const a=G.arms[k],n=k===o.gun?o.n:WEAPONS[k].mag;if(a.ammo>=999)return false;a.ammo=Math.min(999,a.ammo+n);
  toast(WEAPONS[k].name+'子弹 +'+n,'y');sfx('reload');return true;}
function pickupsStep(dt){
  const c=player.car,pp=c||player,r=c?Math.max(1.7,c.m.l*0.5):1.2,ok=G.state==='play'&&(c||player.state==='foot');
  for(let i=DROPS.length-1;i>=0;i--){const o=DROPS[i];o.t-=dt;if(o.t<=0){DROPS.splice(i,1);continue;}
    if(ok&&Math.abs(o.x-pp.x)<r&&Math.abs(o.z-pp.z)<r&&Math.hypot(o.x-pp.x,o.z-pp.z)<r&&takeAmmo(o))DROPS.splice(i,1);}
  if(!ok)return;
  for(const o of PICKS){if(G.simT<o.at||Math.abs(o.x-pp.x)>r||Math.abs(o.z-pp.z)>r||Math.hypot(o.x-pp.x,o.z-pp.z)>r)continue;
    if(o.kind==='hp'){if(player.hp>=99.5)continue;player.hp=Math.min(100,player.hp+50);toast('体力 +50','y');}
    else{if(G.armor>=99.5)continue;G.armor=Math.min(100,G.armor+50);toast('防弹衣 +50','y');save();}
    sfx('coin');o.at=G.simT+PICK_RESPAWN;}
}
const PK_HP=[0.95,0.96,0.97],PK_GR=[0.2,1,0.4],PK_AR=[0.16,0.36,0.85],PK_AR2=[0.08,0.16,0.4],PK_AM=[0.36,0.4,0.22],PK_AM2=[1,0.8,0.25];
function pickupsDraw(){
  const t=G.simT;
  for(const o of PICKS){if(t<o.at)continue;const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>4900||!sphereIn(FR,o.x,0.8,o.z,1))continue;
    const y=ground(o.x,o.z)+0.75+Math.sin(t*2.4+o.x)*0.08,h=t*1.5;
    if(o.kind==='hp'){BO.push(o.x,y,o.z,h,0.4,0.4,0.4,0,PK_HP[0],PK_HP[1],PK_HP[2],M.PLAIN);
      BO.push(o.x,y,o.z,h,0.12,0.3,0.42,0,PK_GR[0],PK_GR[1],PK_GR[2],M.EMIS);BO.push(o.x,y,o.z,h,0.3,0.12,0.42,0,PK_GR[0],PK_GR[1],PK_GR[2],M.EMIS);
      BO.push(o.x,y,o.z,h,0.42,0.3,0.12,0,PK_GR[0],PK_GR[1],PK_GR[2],M.EMIS);BO.push(o.x,y,o.z,h,0.42,0.12,0.3,0,PK_GR[0],PK_GR[1],PK_GR[2],M.EMIS);
      BG.push(o.x,y,o.z,0,1.5,1.5,1.5,0,0.08,0.4,0.15,M.GLOW);BG.push(o.x,0.24,o.z,0,1.8,0.02,1.8,0,0.15,0.7,0.3,M.RING);}
    else{BO.push(o.x,y,o.z,h,0.46,0.5,0.2,0,PK_AR[0],PK_AR[1],PK_AR[2],M.PLAIN);
      for(let s=-1;s<=1;s+=2)BO.push(o.x+Math.cos(h)*s*0.15,y+0.31,o.z-Math.sin(h)*s*0.15,h,0.11,0.13,0.2,0,PK_AR[0],PK_AR[1],PK_AR[2],M.PLAIN);
      BO.push(o.x,y-0.12,o.z,h,0.47,0.07,0.21,0,PK_AR2[0]*2,PK_AR2[1]*2,PK_AR2[2]*2,M.EMIS);
      BG.push(o.x,y,o.z,0,1.5,1.5,1.5,0,0.1,0.2,0.55,M.GLOW);BG.push(o.x,0.24,o.z,0,1.8,0.02,1.8,0,0.2,0.4,1,M.RING);}}
  for(const o of DROPS){const dx=o.x-cam.x,dz=o.z-cam.z;if(dx*dx+dz*dz>3600)continue;if(o.t<6&&(t*6|0)%2)continue;
    const y=ground(o.x,o.z)+0.35+Math.sin(t*3+o.x)*0.05,h=t*1.8;
    BO.push(o.x,y,o.z,h,0.34,0.2,0.24,0,PK_AM[0],PK_AM[1],PK_AM[2],M.PLAIN);BO.push(o.x,y+0.02,o.z,h,0.35,0.05,0.25,0,PK_AM2[0],PK_AM2[1],PK_AM2[2],M.EMIS);
    BG.push(o.x,y,o.z,0,0.9,0.9,0.9,0,0.45,0.32,0.08,M.GLOW);}
}
// small dots for health and armour on the minimap and the big map
function pickupsMap(c,to,dpr,big){const R=(big?3.2:2.4)*dpr;
  for(const o of PICKS){if(G.simT<o.at)continue;const [x,y]=to(o.x,o.z);c.beginPath();c.arc(x,y,R,0,TAU);c.fillStyle=o.kind==='hp'?'#4cd07d':'#5aa7ff';c.fill();c.lineWidth=dpr;c.strokeStyle='rgba(0,0,0,.7)';c.stroke();}}
HOOKS.step.push(pickupsStep);HOOKS.draw.push(pickupsDraw);HOOKS.map.push(pickupsMap);
HOOKS.reset.push(()=>{DROPS.length=0;});
HOOKS.ib.DROPS=DROPS;HOOKS.ib.PICKS=PICKS;HOOKS.ib.pickupDrop=pickupDrop;
