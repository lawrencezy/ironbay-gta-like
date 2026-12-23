// ================= 枪战手感: what a shot feels like, on both ends of it =================
// Firing kicks the camera up and jolts the gun arm. A hit turns the target white for a moment (drawPed reads hitT), pops a
// white X over it, chips off a little dust and clicks; a kill is a bigger red X and a thump, and the last man of a story
// gang goes down in slow motion. Being shot draws a red arc toward the shooter, thumps and jolts the camera. An empty gun
// is heard reloading, and heard again when it is ready. Standing still in the open lets gang members home in on you; the
// two story gangs take three pistol hits, head for cover as soon as it starts and get four or five more men when two are left.
// While the fight is near, the objective is a small diamond over the nearest man instead of the light beam on top of him.
const GF={kick:0,arm:0,x:0,xk:false,xq:null,still:0,arcs:[],hitS:-9,hurtS:-9,rel:null,slowEnd:0,n:{shot:0,hit:0,kill:0,hurt:0,ready:0}};
const GF_KICK={pistol:0.017,smg:0.0062,shotgun:0.034},GF_HP=95,GF_AMMO={pistol:36,smg:60};
function gfSfx(k,v=1){if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{switch(k){
    // a hit and a kill come a beat after the gunshot, so the shot does not cover them and the mix does not clip
    case 'hit':noise(0.05,2300,0.42*v,'bandpass',0.05);tone('triangle',1250,600,0.055,0.17*v,0.05);break;
    case 'kill':noise(0.15,520,0.42*v,'lowpass',0.06);tone('sine',210,56,0.22,0.4*v,0.06);tone('triangle',880,430,0.1,0.13*v,0.06);break;
    case 'hurt':noise(0.13,470,0.34*v);tone('sine',118,45,0.17,0.28*v);break;
    case 'ready':noise(0.03,2600,0.4*v,'bandpass');noise(0.05,1500,0.45*v,'bandpass',0.06);break;
  }}catch(e){}}
// ---- the marks on the screen: the X, and up to four arcs round the middle that point at whoever shot you ----
{const st=document.createElement('style');st.textContent='#gfX,#gfArcs{position:absolute;pointer-events:none}#gfX{left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;opacity:0;filter:drop-shadow(0 0 1px rgba(0,0,0,.9))}#gfX path{stroke:#fff;stroke-width:4.4;stroke-linecap:round;fill:none}#gfX.gfk path{stroke:#ff4436}#gfArcs{left:50%;top:50%;width:64vmin;height:64vmin;margin:-32vmin 0 0 -32vmin}#gfArcs path{fill:#ff3b30;opacity:0}';document.head.appendChild(st);
  const box=$('hud')||$('app'),a=document.createElement('div'),arc='M-44,-77 A89,89 0 0 1 44,-77 A210,210 0 0 0 -44,-77Z';
  a.innerHTML='<svg id="gfArcs" viewBox="-100 -100 200 200" aria-hidden="true">'+('<path d="'+arc+'"/>').repeat(4)+'</svg><svg id="gfX" viewBox="-22 -22 44 44" aria-hidden="true"><path d="M-15,-15L-6,-6M15,-15L6,-6M-15,15L-6,6M15,15L6,6"/></svg>';
  while(a.firstChild)box.appendChild(a.firstChild);GF.elX=$('gfX');GF.elA=[...$('gfArcs').children];}
// ---- the player's shots: kick, and what a hit does ----
const gfFired=(orig)=>function(){const a=G.arms[G.wi],W=WEAPONS[G.wi],m=a?a.mag:0;orig.apply(this,arguments);
  if(a&&W&&!W.throw&&a.mag<m){GF.n.shot++;GF.kick=Math.min(0.045,GF.kick+(GF_KICK[W.k]||0.012));GF.arm=1;if(W.auto)cam.shake=Math.max(cam.shake,0.045);}};
playerShoot=gfFired(playerShoot);driveShoot=gfFired(driveShoot);
armsArm=(orig=>function(a){a=orig(a);const u=GF.arm;   // up over the 45 ms of the muzzle flash, then back down
  return u>0&&armed()&&G.wi!=='molotov'?a-0.32*(u>0.65?(1-u)/0.35:u/0.65):a;})(armsArm);
shootPed=(orig=>function(q,dmg,sx,sz,byPlayer){
  const was=!!q.ko;q.hitF=dmg>=30?0.09:0.04;orig.apply(this,arguments);if(was||!byPlayer)return;   // a burst flickers, a heavy round flashes
  const kill=!!q.ko;if(dmg<10&&!kill)return;   // the ticks of a fire only flash
  const dx=q.x-sx,dz=q.z-sz,d=Math.hypot(dx,dz)||1,n=kill?9:5;
  GF.n[kill?'kill':'hit']++;GF.x=kill?0.36:0.2;GF.xk=kill;GF.xq=q;
  for(let i=0;i<n;i++)emit({x:q.x,y:(q.y||0)+1.05+rnd()*0.4,z:q.z,vx:dx/d*1.6+(rnd()-0.5)*2.4,vy:0.5+rnd()*1.6,vz:dz/d*1.6+(rnd()-0.5)*2.4,life:0.28+rnd()*0.22,s0:0.12,s1:0.4,c:[0.84,0.82,0.78],m:M.SMOKE,g:2,a0:0.8});
  if(kill){q.vx*=1.35;q.vz*=1.35;}
  if(kill||G.simT-GF.hitS>0.05){GF.hitS=G.simT;gfSfx(kill?'kill':'hit');}
  if(kill&&gfLast()&&!SJ.cur&&!cam.shot){SJ.slowT=0.35;GF.slowEnd=G.simT+0.24;}
})(shootPed);
const gfFight=()=>MS&&MS.story&&MS.step&&MS.step.t==='fight'?MS.ents[MS.step.ent]:null;
const gfLast=()=>{const g=gfFight();return !!g&&!!MS.gfW&&g.every(q=>q.ko||q.fled);};
// ---- being shot at ----
const gfWatch=(orig,from)=>function(){const c=player.car,h=player.hp+G.armor,ch=c?c.hp:0;orig.apply(this,arguments);
  if(player.hp+G.armor<h-1e-3||(c&&c.hp<ch-1e-3)){const s=from(arguments);gfHurt(s.x,s.z,!!c);}};
npcShoot=gfWatch(npcShoot,a=>a[0]);heliRound=gfWatch(heliRound,()=>HELI);
function gfHurt(x,z,inCar){
  GF.n.hurt++;const pp=player.car||player,a=Math.atan2(x-pp.x,z-pp.z),old=GF.arcs.find(o=>Math.abs(angDiff(o.a,a))<0.4);
  if(old){old.x=x;old.z=z;old.t=0.9;}else{if(GF.arcs.length>=4)GF.arcs.shift();GF.arcs.push({x,z,a,t:0.9});}
  cam.shake=Math.min(0.5,cam.shake+(inCar?0.06:0.13));if(G.simT-GF.hurtS>0.12){GF.hurtS=G.simT;if(inCar)sfx('tink',2);else gfSfx('hurt');}
}
// ---- the two story gangs: tougher, off to cover at the first shot, and more come running when two are left ----
spawnFor=(orig=>function(s){orig.apply(this,arguments);if(s.what==='gang')for(const q of MS.ents[s.as])q.hp=GF_HP;})(spawnFor);
const gfDry=(x,z,r)=>x>XMIN+2&&x<XMAX-2&&z>ZMIN+2&&z<ZMAX-2&&isLand(x,z)&&!pointBlocked(x,z,r);
function gfWave(g,n){
  // a spot 24 to 34 m off that the player cannot see right now: off camera first, else behind a building
  let bx=0,bz=0,bs=-1;for(let i=0;i<60;i++){const a=rnd()*TAU,r=24+rnd()*10,x=player.x+Math.sin(a)*r,z=player.z+Math.cos(a)*r;
    if(!gfDry(x,z,0.8)||carNear(x,z,3))continue;const sc=(inView(x,z)?0:2)+(losExact(x,z,player.x,player.z)?0:1)+rnd()*0.5;if(sc>bs){bs=sc;bx=x;bz=z;}}
  if(bs<0)return;
  for(let i=0;i<n;i++){let x=bx,z=bz;for(let k=0;k<14;k++){const a=rnd()*TAU,r=1+rnd()*3.5,tx=bx+Math.sin(a)*r,tz=bz+Math.cos(a)*r;if(gfDry(tx,tz,0.4)&&(k>9||!inView(tx,tz))){x=tx;z=tz;break;}}
    const q=makeShooter(x,z,'thug',i===0?'smg':'pistol');q.alert=true;q.mission=true;q.side=i%2?1:-1;q.hp=GF_HP;q.fireT=1.2+rnd();g.push(q);}
  for(const k of ['pistol','smg'])if(G.arms[k])G.arms[k].ammo=Math.min(999,G.arms[k].ammo+GF_AMMO[k]);   // enough to finish it without hunting for boxes
  toast('又来了一拨人！子弹 +'+(GF_AMMO[G.wi]||GF_AMMO.pistol),'r');sfx('alert');
}
function gfStep(dt){
  const g=gfFight(),pp=player.car||player;
  if(g&&MS.gf!==MS.si){MS.gf=MS.si;MS.gfW=false;MS.gfx=MS.gfz=0;for(const q of g){q.ufT=G.simT;q.tacT=rnd()*0.5;MS.gfx+=q.x/g.length;MS.gfz+=q.z/g.length;}}
  if(g&&!MS.gfW&&g.filter(q=>!q.ko&&!q.fled).length<=2){MS.gfW=true;if(Math.hypot(pp.x-MS.gfx,pp.z-MS.gfz)<60)gfWave(g,Math.max(4,g.length-1));}   // drive off and nobody follows
  // nobody sulks out of sight: five seconds without seeing the player and a man comes looking; four times in vain and he clears off
  if(g)for(const q of g){if(q.ko||q.fled)continue;if(q.los){q.gfNo=q.gfTry=0;continue;}q.gfNo=(q.gfNo||0)+dt;if(q.gfNo<5)continue;
    q.gfNo=-3;endCover(q);q.tacT=5;q.ufT=-99;q.gfTry=(q.gfTry||0)+1;
    if(q.gfTry>3){const a=Math.atan2(q.x-pp.x,q.z-pp.z);q.fled=true;q.alert=q.gunOut=false;q.state='flee';q.t=30;q.fx=Math.sin(a);q.fz=Math.cos(a);}}
  // never a dead end: with every gun empty in the middle of it, one more box turns up
  if(g&&G.state==='play'&&!WORDER.some(k=>{const a=G.arms[k],W=WEAPONS[k];return a&&!W.melee&&a.mag+a.ammo>0;})){const k=G.arms.smg?'smg':'pistol',a=G.arms[k],n=GF_AMMO[k];if(a){a.ammo+=n;toast('兜里又摸出一盒子弹 +'+n,'y');sfx('reload');GUNST.reload=WEAPONS[k].reload;G.wi=k;}}
  const c=player.car,sp=c?c.spd:Math.hypot(player.vx,player.vz);GF.still=c||sp>1.2?Math.max(0,GF.still-dt*3):Math.min(1,GF.still+dt/2.5);
  if(GF.slowEnd&&G.simT>GF.slowEnd){GF.slowEnd=0;if(!SJ.cur)SJ.slowT=1;}
  // the click when the magazine is in
  if(GUNST.reload>0)GF.rel=G.wi;else if(GF.rel){const a=G.arms[G.wi];if(GF.rel===G.wi&&a&&a.mag>0){GF.n.ready++;gfSfx('ready');}GF.rel=null;}
}
updateCamera=(orig=>function(dt){orig.apply(this,arguments);
  if(GF.kick>2e-4){cam.ty+=Math.tan(GF.kick)*Math.hypot(cam.tx-cam.x,cam.tz-cam.z);GF.kick*=Math.exp(-dt*(G.wi==='smg'?8:11));}else GF.kick=0;
  if(GF.arm>0)GF.arm=Math.max(0,GF.arm-dt*8);})(updateCamera);
beam=(orig=>function(x,z,c,r){
  if(gfFight()&&MS.target&&x===MS.target.x&&z===MS.target.z&&Math.hypot(x-player.x,z-player.z)<45){
    BO.push(x,ground(x,z)+2.3+Math.sin(G.simT*4)*0.07,z,G.simT*2,0.24,0.24,0.24,0.785,c[0],c[1],c[2],M.EMIS);return;}
  return orig.apply(this,arguments);})(beam);
function gfHud(dt){
  const e=GF.elX;
  if(GF.x>0){GF.x-=dt;const q=GF.xq,m=VP,x=q.x,y=(q.y||0)+(q.ko?0.9:1.25),z=q.z,w=m[3]*x+m[7]*y+m[11]*z+m[15],T=GF.xk?0.36:0.2,u=1-Math.max(0,GF.x)/T;
    if(w>0.1&&GF.x>0){const sx=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,sy=(m[1]*x+m[5]*y+m[9]*z+m[13])/w,k=(GF.xk?1.25:0.9)*(1+0.5*Math.max(0,1-u*3));
      e.style.transform=`translate(${((sx*0.5+0.5)*innerWidth).toFixed(1)}px,${((0.5-sy*0.5)*innerHeight).toFixed(1)}px) scale(${k.toFixed(2)})`;e.style.opacity=(u<0.6?1:(1-u)/0.4).toFixed(2);e.setAttribute('class',GF.xk?'gfk':'');}
    else e.style.opacity=0;}
  else if(e.style.opacity!=='0')e.style.opacity='0';
  const pp=player.car||player;
  for(let i=0;i<4;i++){const o=GF.arcs[i],p=GF.elA[i];if(!o){if(p._o){p._o=0;p.style.opacity=0;}continue;}
    o.t-=dt;o.a=Math.atan2(o.x-pp.x,o.z-pp.z);p._o=1;p.setAttribute('transform','rotate('+(angDiff(o.a,cam.yaw)*180/PI).toFixed(1)+')');p.style.opacity=clamp(o.t/0.45,0,0.92).toFixed(2);}
  while(GF.arcs.length&&GF.arcs[0].t<=0)GF.arcs.shift();
}
HOOKS.step.push(gfStep);HOOKS.hud.push(gfHud);
HOOKS.reset.push(()=>{GF.kick=GF.arm=GF.x=GF.still=0;GF.arcs.length=0;GF.rel=null;if(GF.slowEnd){GF.slowEnd=0;if(!SJ.cur)SJ.slowT=1;}});
Object.assign(HOOKS.ib,{GF,gfHurt});
