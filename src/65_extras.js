// ================= extras: car upgrades, hidden photos, punching, map waypoint =================
// ---- upgrades for your own car (the red sports car from the safehouse), bought at the two garages ----
const UPGRADES=[
  {k:'eng',name:'发动机',desc:'极速和加速更强',price:[800,2000,4500]},
  {k:'grip',name:'轮胎和刹车',desc:'过弯抓地更好，刹车距离更短',price:[700,1800,4000]},
  {k:'nit',name:'氮气',desc:'氮气更耐用，回得更快',price:[600,1500,3500]},
  {k:'arm',name:'车身加固',desc:'更耐撞，不容易起火爆炸',price:[900,2200,5000]}];
const PAINTS=[0xe2391c,0x1e5bd8,0x16181b,0xf2f2f2,0xf2c230,0x2fa35a,0x7a3ad8,0xff7a1a,0x7fd3e8];
const PAINT_COST=100;
function applyUpgrades(c){
  if(!c||!c.mine)return;const b=MODELS[c.model],u=G.up;
  c.m=Object.assign({},b,{max:b.max*(1+0.05*u.eng),acc:b.acc*(1+0.1*u.eng),grip:b.grip*(1+0.07*u.grip),brk:b.brk*(1+0.12*u.grip)});
  const f=c.hpMax?c.hp/c.hpMax:1;c.hpMax=100+40*u.arm;c.hp=Math.max(1,Math.round(f*c.hpMax));
}
let shopAt=null;
function openShop(at){if(G.state!=='play'||!player.car)return;shopAt=at;G.state='shop';const c=player.car;c.gas=0;c.nitroOn=false;$('shop').hidden=false;renderShop();}
function closeShop(){$('shop').hidden=true;if(G.state==='shop')G.state='play';}
function renderShop(){
  if(shopAt===BLACK){const box=$('shopList');box.textContent='';$('shopPaint').hidden=true;$('shopFix').hidden=true;renderGunShop(box);return;}
  $('shopPaint').hidden=false;$('shopFix').hidden=false;
  const c=player.car;if(!c)return closeShop();
  $('shopT').textContent=(shopAt===BAO?'鲍记车行':'修车厂')+' · 改装';$('shopM').textContent='现金 $'+fmt(G.money);
  const box=$('shopList');box.textContent='';
  for(const u of UPGRADES){const lv=G.up[u.k],row=document.createElement('div');row.className='opt';
    const info=document.createElement('span');info.innerHTML='<b></b><small></small>';info.firstChild.textContent=u.name+'  '+'●'.repeat(lv)+'○'.repeat(3-lv);info.lastChild.textContent=u.desc;
    const b=document.createElement('button');b.className='btn'+(lv>=3||G.money<u.price[lv]?' o':'');
    if(lv>=3){b.textContent='已满级';b.disabled=true;}else{b.textContent='升级 $'+fmt(u.price[lv]);if(G.money<u.price[lv])b.disabled=true;}
    b.onclick=()=>buyUpgrade(u);row.append(info,b);box.appendChild(row);}
  const fix=$('shopFix');fix.textContent=c.hp>=c.hpMax-1?'车况良好':'修车 $'+REPAIR_COST;fix.disabled=c.hp>=c.hpMax-1||G.money<REPAIR_COST;
  $('shopPaint').disabled=G.money<PAINT_COST;
}
function buyUpgrade(u){const lv=G.up[u.k];if(lv>=3||G.money<u.price[lv])return;G.money-=u.price[lv];G.up[u.k]=lv+1;applyUpgrades(player.car);sfx('coin');save();renderShop();}
function paintCar(){const c=player.car;if(!c||G.money<PAINT_COST)return;G.money-=PAINT_COST;c.paintI=((c.paintI??-1)+1)%PAINTS.length;c.col=C3(PAINTS[c.paintI]);sfx('ok');
  if(c.mine)G.paint=c.paintI;save();renderShop();}
function fixCar(){const c=player.car;if(!c||c.hp>=c.hpMax-1||G.money<REPAIR_COST)return;G.money-=REPAIR_COST;c.hp=c.hpMax;c.burnT=0;G.nitro=1;sfx('coin');renderShop();}

// ---- hidden photos of the old town: 24 spots off the beaten track, $250 each, a bonus for all ----
const PHOTOS=[];
{
  const spot=(x,z)=>{for(let r=0;r<6;r+=0.75)for(let a=0;a<6.28;a+=0.785){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(!pointBlocked(px,pz,0.7)){PHOTOS.push({x:px,z:pz,y:ground(px,pz)+1.15});return;}if(r===0)break;}};
  for(const k of PARKS){const [i,j]=k.split(',').map(Number);spot((i+0.5)*P+9,(j+0.5)*P+7);}
  for(const k of LOTS){const [i,j]=k.split(',').map(Number);spot(i*P+R/2+3,j*P+R/2+3);}
  for(const x of [60,330,470,610])spot(x,W+22);
  spot(FW.x+9,W+17);
  for(const z of [120,300,460])spot(QX0+4,z);
  for(const x of [100,300,520])spot(x,CANAL0-2.5);
  spot(420,-9);spot(-9,200);
  spot(PSTATION.x+3,PSTATION.z+18);spot(TVST.x-14,TVST.z-3);spot(SITE.x+16,SITE.z-2);
}
function photosStep(){
  if(G.state!=='play')return;const pp=player.car||player,r=player.car?4.2:2.6;
  for(let i=0;i<PHOTOS.length;i++){if(G.photos[i])continue;const q=PHOTOS[i];
    if(Math.abs(q.x-pp.x)<r&&Math.abs(q.z-pp.z)<r&&Math.hypot(q.x-pp.x,q.z-pp.z)<r&&Math.abs(q.y-1.15-pp.y)<3){
      G.photos[i]=1;const n=Object.keys(G.photos).length;G.money+=250;sfx('coin');
      if(n>=PHOTOS.length){G.money+=5000;banner('老照片全找齐了','老城的样子都在这儿了 · +$5,000');sfx('ok');}
      else toast('找到一张老照片 '+n+'/'+PHOTOS.length+'  +$250','y');save();}}
}
function photosDraw(){
  const t=G.simT;
  for(let i=0;i<PHOTOS.length;i++){if(G.photos[i])continue;const q=PHOTOS[i],dx=q.x-cam.x,dz=q.z-cam.z;if(dx*dx+dz*dz>4900||!sphereIn(FR,q.x,q.y,q.z,1))continue;
    const y=q.y+Math.sin(t*2+i)*0.12,a=t*1.4+i;
    BO.push(q.x,y,q.z,a,0.78,0.62,0.04,0,0.96,0.93,0.86,M.EMIS);
    BO.push(q.x+Math.sin(a)*0.03,y+0.04,q.z+Math.cos(a)*0.03,a,0.62,0.4,0.04,0,0.55,0.42,0.28,M.EMIS);
    BG.push(q.x,y,q.z,0,2.2,2.2,2.2,0,0.45,0.34,0.16,M.GLOW);}
}

// ---- punching on foot ----
function punch(){
  if(batSwing())return; // the bat: 64_arms.js
  const p=player;if(p.car||p.state!=='foot'||p.punchT>0)return;p.punchT=0.34;sfx('punch');
  const fx=Math.sin(p.h),fz=Math.cos(p.h);let best=null,bd=2.1;
  for(const q of peds){if(q.state==='down'||q.hitCd>0)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>0.35){bd=d;best=q;}}
  p.punchHit=best;p.punchHitT=0.11;
}
function punchStep(dt){
  const p=player;if(p.punchT>0)p.punchT-=dt;if(!p.punchHit)return;p.punchHitT-=dt;if(p.punchHitT>0)return;
  const q=p.punchHit;p.punchHit=null;if(G.state!=='play'||q.state==='down'||Math.hypot(q.x-p.x,q.z-p.z)>2.6)return;
  const fx=Math.sin(p.h),fz=Math.cos(p.h);knock(q,{vx:fx*5.5,vz:fz*5.5,spd:5.5},false);sfx('thud',0.8);cam.shake=Math.min(0.5,cam.shake+0.25);
  let cop=false;for(const c of cars)if(c.mode==='police'&&!c.dead&&Math.hypot(c.x-p.x,c.z-p.z)<45)cop=true;
  for(const o of peds)if(o!==q&&Math.hypot(o.x-p.x,o.z-p.z)<14)scare(o,p.x,p.z,fx,fz);
  if(cop)addHeat(1);else if(rnd()<0.3){toast('有路人报警了','r');addHeat(0.6);}
}

// ---- waypoint: tap the big map ----
const BMV={s:1,ox:0,oz:0,x0:0,z0:0};
function setWaypointAt(px,py){
  const x=BMV.x0+(px-BMV.ox)/BMV.s,z=BMV.z0+(py-BMV.oz)/BMV.s;
  if(G.wp&&Math.hypot(G.wp.x-x,G.wp.z-z)<25){G.wp=null;toast('已取消标记点');drawBigMap();return;}
  // snap to the nearest road so the route and the beam sit where you can drive
  const k=clamp(Math.round(x/P),0,N),m=clamp(Math.round(z/P),0,N),dxr=Math.abs(x-k*P),dzr=Math.abs(z-m*P);
  let sx=x,sz=z;if(dxr<dzr){sx=k*P;sz=clamp(z,0,N*P);}else{sz=m*P;sx=clamp(x,0,N*P);}
  if(x>QX0-4&&x<XMAX+2){sx=QX0+4;sz=clamp(z,0,N*P);}else if(z>W+R/2)sz=Math.min(z,W+24),sx=clamp(x,30,W-30);
  G.wp={x:sx,z:sz};sfx('blip');toast('已设置标记点，跟着紫色路线走');drawBigMap();
}
function wpStep(){if(!G.wp||G.state!=='play')return;const pp=player.car||player;if(Math.hypot(pp.x-G.wp.x,pp.z-G.wp.z)<16){G.wp=null;toast('到达标记点','y');sfx('cp');}}
