// ================= 车库: drive any car you like to the spot at your door and keep it as your own car =================
// The car in the garage is the one spawnPersonalCar() puts at SAFE.car* (90_main.js): it takes the 改装车间 upgrades, the minimap
// shows it, and it waits at home after a respawn. Kept in kv('garage') as {model, col}; a paint job at the 车间 (G.paint) wins over col.
const GAR_NAMES={compact:'小车',sedan:'轿车',suv:'SUV',sports:'跑车',van:'面包车',truck:'卡车',bus:'公交车',taxi:'出租车',moto:'摩托',
  pickup:'皮卡',muscle:'肌肉车',scooter:'小电驴',ambulance:'救护车'};
const GAR={model:'sports',col:null,n:0};
{const s=kv('garage');if(s&&typeof s==='object'){if(GAR_NAMES[s.model]&&MODELS[s.model])GAR.model=s.model;
  if(Array.isArray(s.col)&&s.col.length===3&&s.col.every(v=>typeof v==='number'&&v>=0&&v<=1))GAR.col=s.col.slice();if(s.n>=0)GAR.n=Math.min(99,s.n|0);}}
function garCan(c){return !!(c&&!c.mine&&!c.dead&&GAR_NAMES[c.model]&&!c.mission);}
function garNear(pp,r){return Math.hypot(pp.x-SAFE.carX,pp.z-SAFE.carZ)<r;}
function garCtx(pp){
  const c=player.car;if(MS||G.story<1||!garCan(c)||!garNear(pp,6))return null;
  if(heatLevel()>0)return {label:'被盯着，先甩掉警察',fn:()=>toast('警察在找你，车库先别开','r')};
  return {label:'收进车库：'+GAR_NAMES[c.model],fn:garStash};
}
function garStash(){
  const c=player.car;if(!garCan(c))return;
  const old=cars.find(o=>o.mine&&o!==c);if(old){old.mine=false;if(old!==player.car&&garNear(old,9)&&old.mode==='parked'){const i=cars.indexOf(old);if(i>=0)cars.splice(i,1);}}
  c.mine=true;GAR.model=c.model;GAR.col=[c.col[0],c.col[1],c.col[2]];GAR.n++;G.paint=null;c.paintI=undefined;
  applyUpgrades(c);c.hp=c.hpMax;c.burnT=0;kvSet('garage',GAR);save();
  banner('新车入库',GAR_NAMES[c.model]+' 现在是你的车了');sfx('coin');
  toast(old?'旧车开出去了，停在门口这辆以后就是你的':'改装车间的升级也装上了','y');
}
function garStep(){
  if(G.state!=='play'||G.story<1||MS)return;const c=player.car;
  if(garCan(c)&&garNear(c,30)){if(!TIPS.garage)TIPS.garage=u=>'开着喜欢的车停到家门口的橙色车位，'+(u?'点':'按 E ')+'「收进车库」，它就成了你的车';tip('garage');}
}
function garDraw(){
  if(G.state==='title'||G.story<1||MS)return;const c=player.car;if(!garCan(c)||!garNear(c,70))return;
  // an orange parking box on the road at the door, pulsing, only while you sit in a car that could go in
  const x=SAFE.carX,z=SAFE.carZ,h=SAFE.carH,fx=Math.sin(h),fz=Math.cos(h),rx=fz,rz=-fx,y=ground(x,z)+0.04,L=2.9,Wd=1.45,k=0.75+0.25*Math.sin(G.simT*4);
  const col=[1*k,0.48*k,0.12*k];
  BO.push(x+fx*L,y,z+fz*L,h,Wd*2+0.2,0.05,0.2,0,...col,M.EMIS);BO.push(x-fx*L,y,z-fz*L,h,Wd*2+0.2,0.05,0.2,0,...col,M.EMIS);
  BO.push(x+rx*Wd,y,z+rz*Wd,h,0.2,0.05,L*2,0,...col,M.EMIS);BO.push(x-rx*Wd,y,z-rz*Wd,h,0.2,0.05,L*2,0,...col,M.EMIS);
}
HOOKS.ctx.push(garCtx);HOOKS.step.push(garStep);HOOKS.draw.push(garDraw);
Object.assign(HOOKS.ib,{GAR,garStash});
