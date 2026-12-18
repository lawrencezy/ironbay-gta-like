// ================= 代客泊车: a shift at the 海景大酒店 valet stand: park guests' cars in the lit stall of the car park =================
// From story 1, on foot at the valet podium beside the lot (block 6,1): five cars, one at a time. Each pulls up at the
// hotel kerb; get in, put it in the lit stall (inside 1.5 m, square to the stall either way round, stopped) before the
// clock runs out, get out, run back for the next. Pay: $70 a car plus time left, less for every dent. Bodywork lost
// costs money; wreck one and the shift ends. Side mission MS k 'valet'; records in kv('valet').
const VAL={x:7*P-R/2-1.6,z:1.5*P-6,name:'海景大酒店',kerb:[[7*P+LANE,1.5*P,PI],[7*P+LANE,1.5*P+9,PI]]};
const VALR={shifts:0,cars:0,best:0,total:0};
{const s=kv('valet');if(s&&typeof s==='object')for(const f in VALR)if(typeof s[f]==='number'&&isFinite(s[f]))VALR[f]=Math.max(0,Math.floor(s[f]));}
const VAL_C=[0.3,0.9,1],VAL_MODELS=['sedan','compact','suv','sports','muscle','pickup'];
const V={ms:null,i:0,car:null,stall:null,cash:0,hp0:0,parked:false,kerb:0,gone:[],shift:5};
const valSave=()=>kvSet('valet',VALR);
function valCtx(pp){
  if(MS||G.story<1||player.car)return null;if(Math.hypot(pp.x-VAL.x,pp.z-VAL.z)>3.2)return null;
  return {label:VAL.name+'：代客泊车（一班 '+V.shift+' 辆）',fn:valStart};}
function valStall(){   // an empty stall in the lot, not right next to the last one
  const lot=SPOTS.filter(s=>s.x>6*P&&s.x<7*P&&s.z>P&&s.z<2*P&&!cars.some(c=>!c.dead&&Math.hypot(c.x-s.x,c.z-s.z)<2.4));
  if(!lot.length)return null;const far=lot.filter(s=>!V.stall||Math.hypot(s.x-V.stall.x,s.z-V.stall.z)>6);return pick(far.length?far:lot);}
function valStart(){
  if(MS)return;V.i=0;V.cash=0;V.gone=[];V.kerb=0;
  MS={side:true,k:'valet',site:{cd:0},stage:0,t:0,timed:false,c3:VAL_C,tip:0,ents:{},title:'代客泊车',text:''};V.ms=MS;
  banner('代客泊车',VAL.name+' · 五位客人，停进亮着的车位','y');sfx('ok');
  if(!G.tips.valet){TIPS.valet=u=>'把车停进亮着的车位：车身摆正、停稳，然后下车跑回酒店门口接下一辆；撞一下扣钱';tip('valet');}
  valNext();}
function valNext(){
  const [x,z,h]=VAL.kerb[V.kerb++%2];
  for(let i=cars.length-1;i>=0;i--){const o=cars[i];if(o!==player.car&&!o.mission&&o.mode!=='police'&&Math.hypot(o.x-x,o.z-z)<6)cars.splice(i,1);}
  const c=new Car(VAL_MODELS[V.i%VAL_MODELS.length],x,z,h,'parked');c.mission=true;c.valet=true;cars.push(c);
  V.car=c;V.hp0=c.hp;V.parked=false;V.stall=valStall();
  if(!V.stall){valEnd(true);return;}
  MS.ents.car=c;MS.stage=1;MS.limit=40;MS.t=40;MS.timed=true;MS.title='代客泊车 · 第 '+(V.i+1)+'/'+V.shift+' 辆';MS.text='去酒店门口，开走客人的车';MS.target={x,z};sfx('blip');}
function valEnd(ok){
  const m=MS;if(V.car){V.car.mission=false;}V.car=null;V.ms=null;MS=null;
  VALR.shifts++;VALR.total+=V.cash;if(V.cash>VALR.best)VALR.best=V.cash;valSave();
  if(ok){G.stats.missions++;banner('下班了','停了 '+V.i+' 辆车 · 共 $'+V.cash+(V.cash>=VALR.best&&V.cash>0?' · 新纪录':''),'y');sfx('ok');}
  save();}
function valStep(dt){
  for(let i=cars.length-1;i>=0;i--){const o=cars[i];if(o.valetDone&&o!==player.car&&(Math.hypot(o.x-cam.x,o.z-cam.z)>200))cars.splice(i,1);}
  if(!V.ms)return;
  if(MS!==V.ms){   // out of time or busted: what was earned stays
    if(V.car)V.car.mission=false;V.car=null;V.ms=null;VALR.shifts++;VALR.total+=V.cash;valSave();
    if(V.i)setTimeout(()=>toast('这一班停了 '+V.i+' 辆，挣了 $'+V.cash,'y'),1200);return;}
  const c=V.car,s=V.stall,pc=player.car;
  if(!c||c.dead||c.hp<=0){endMission(false,'客人的车毁了');return;}
  if(!V.parked){
    if(pc!==c){MS.text=V.i===0&&!c.moved?'去酒店门口，开走客人的车':'回到客人的车上';MS.target={x:c.x,z:c.z};return;}
    c.moved=true;MS.target={x:s.x,z:s.z};
    const d=Math.hypot(c.x-s.x,c.z-s.z),a=Math.min(Math.abs(angDiff(c.h,s.h)),Math.abs(angDiff(c.h,s.h+PI)));
    MS.text=d<6?(a>0.35?'摆正车身':Math.abs(c.spd)>0.8?'停稳':'再往里一点'):'停进亮着的车位';
    if(d<1.5&&a<0.35&&Math.abs(c.spd)<0.8){V.parked=true;MS.timed=false;
      const dent=Math.max(0,Math.round((V.hp0-c.hp)*2)),pay=Math.max(10,70+Math.round(MS.t*3)-dent);V.cash+=pay;G.money+=pay;V.i++;VALR.cars++;sfx('coin');
      toast('停好了 +$'+pay+(dent?'（磕碰扣 $'+dent+'）':MS.t>25?' · 漂亮':''),'y');
      if(V.i>=V.shift){c.mission=false;c.valetDone=true;MS.text='下车';}else{MS.text='下车，跑回酒店门口接下一辆';MS.target={x:VAL.kerb[V.kerb%2][0],z:VAL.kerb[V.kerb%2][1]};}}
    return;}
  if(pc===c)return;   // parked: get out
  c.mission=false;c.valetDone=true;
  if(V.i>=V.shift){valEnd(true);return;}
  valNext();
}
function valDraw(){
  if(G.state==='title'||G.story<1)return;const t=G.simT;
  {const dx=VAL.x-cam.x,dz=VAL.z-cam.z;if(dx*dx+dz*dz<140*140){const g=ground(VAL.x,VAL.z);   // the valet podium and its lit sign
    BO.push(VAL.x,g+0.55,VAL.z,0,0.7,1.1,0.5,0,0.2,0.18,0.16,M.PLAIN);BO.push(VAL.x,g+1.16,VAL.z,0,0.8,0.12,0.6,0,...VAL_C,M.EMIS);
    BO.push(VAL.x+0.2,g+1.9,VAL.z,0,0.08,1.6,0.08,0,0.3,0.3,0.32,M.PLAIN);BO.push(VAL.x+0.2,g+2.6,VAL.z,0,0.1,0.5,1.4,0,...VAL_C,M.EMIS);
    if(!MS&&!player.car&&dx*dx+dz*dz<70*70)marker(VAL.x,VAL.z,VAL_C);}}
  if(V.ms&&MS===V.ms&&!V.parked&&V.stall){const s=V.stall,g=ground(s.x,s.z),k=0.6+0.4*Math.sin(t*5),cs=Math.cos(s.h),sn=Math.sin(s.h);
    // the stall outline: two long sides and the far end
    for(const sd of [-1,1])BO.push(s.x+cs*sd*1.25,g+0.04,s.z-sn*sd*1.25,s.h,0.12,0.05,4.6,0,VAL_C[0]*k,VAL_C[1]*k,VAL_C[2]*k,M.EMIS);
    BO.push(s.x+sn*2.3,g+0.04,s.z+cs*2.3,s.h,2.6,0.05,0.12,0,VAL_C[0]*k,VAL_C[1]*k,VAL_C[2]*k,M.EMIS);
    BG.push(s.x,g+0.6,s.z,0,3,1.2,5,0,0.05,0.2,0.25,M.GLOW);}
}
function valMap(cx,to,dpr,big){
  if(G.story<1||(MS&&!big))return;const R2=cx.canvas.width/2,ir=(big?9:6)*dpr,[sx,sy]=to(VAL.x,VAL.z);
  if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)return;iconChar(cx,sx,sy,ir,'泊','#3fd2ff');}
HOOKS.ctx.push(valCtx);HOOKS.step.push(valStep);HOOKS.draw.push(valDraw);HOOKS.map.push(valMap);
HOOKS.reset.push(()=>{if(V.car)V.car.mission=false;V.car=null;V.ms=null;});
Object.assign(HOOKS.ib,{V,VALR,VAL,valStart});
