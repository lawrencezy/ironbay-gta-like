// ================= 出租车拉客: a shift of fares in any yellow taxi (one waits outside the safehouse): meter, tips, chains, levels =================
// The shift runs as a side mission (MS.k 'cab') with its own clock (MS.timed stays false, so jobTick never fails it): the clock
// running out, leaving the taxi or losing it ends the shift with a summary instead. Records and level live in kv('cab').
const CAB_LV=[0,5,10,20,35];                       // fares in total to reach Lv.1..5
const CAB_PERK=['','小费多两成','每送完一单，氮气加满','每单多给 6 秒','车费 ×1.5'];
const CABR={lv:1,total:0,best:0,cash:0,hint:0};
{const s=kv('cab');if(s&&typeof s==='object')for(const f in CABR)if(typeof s[f]==='number'&&isFinite(s[f]))CABR[f]=Math.max(f==='lv'?1:0,Math.floor(s[f]));CABR.lv=Math.min(CABR.lv,CAB_LV.length);}
function cabSave(){kvSet('cab',CABR);}
const CAB_C3=C3(0xf2c230),CAB_Y=[1,0.78,0.15],CAB_FREE=[0.2,1,0.4],CAB_BUSY=[1,0.25,0.15];
const CAB_GRIPE=['哎哟！看着点路！','师傅，慢点开！','我的腰啊……','这是开碰碰车吗？','再撞小费就没了！','我还想活着下车！'];
const CAB_GO=['师傅，去#，赶时间！','麻烦到#，谢谢。','去#，开快点哦。','#，能快就快！'];
const CAB_BAIL=['警察？！我就在这儿下！','我可不想进局子，停车！','你被通缉了？我走了！'];
const CAB_THANK=['又快又稳，好师傅！','坐你的车真舒服。','准点到，谢了师傅！'];
// a taxi rank of one outside the safehouse: at the kerb of the road east of the driveway, facing the near lane
const CAB_STAND={x:Math.round(SAFE.carX/P)*P-(LANE+2.4),z:SAFE.carZ+9,h:0,model:'taxi'};
for(let i=0;i<8&&pointBlocked(CAB_STAND.x,CAB_STAND.z,1.2);i++)CAB_STAND.z+=2;
SPOTS.push(CAB_STAND);PARK_MIX.push('taxi');       // and now and then a taxi among the parked cars

const CAB={ms:null,pax:null,n:0,cash:0,streak:0,run:0,hp:0,gripeT:0,lt:0,meter:0,tip:0,crash:0,lx:0,lz:0,refuseT:0,seen:null,hintT:0};
function cabCan(){return G.state==='play'&&!MS&&G.story>=1&&heatLevel()===0&&!G.freeze&&!SPRAY.job&&!(HOLD.run&&!HOLD.run.over)&&!(EV.k&&EV.st!=='offer');}
function cabStart(){
  const c=player.car;if(!c||!c.m.taxi||c.dead||!cabCan())return;
  MS={side:true,k:'cab',site:{cd:0},stage:1,t:0,limit:0,timed:false,c3:CAB_C3,tip:0,ents:{car:c},title:'',text:''};
  Object.assign(CAB,{ms:MS,pax:null,n:0,cash:0,streak:0,run:0,hp:c.hp,gripeT:0,lt:0,refuseT:0});
  cabFare();banner('铁湾出租车','Lv.'+CABR.lv+' · 停到招手的人旁边接客；开得又快又稳，小费才多','y');sfx('ok');tip('mission');
}
// a fare waving at the kerb, 60-170 m away
function cabFare(){
  const pp=player.car||player;let d=evSpot(60,170,true);
  if(!d){const q=randDest(pp.x,pp.z,60,170);d={a:nearestArea(q.x,q.z),s:0,x:q.x,z:q.z};}
  const p=new Ped(d.a,d.s);p.x=d.x;p.z=d.z;p.y=ground(p.x,p.z);p.state='wait';p.mission=true;p.cab=1;p.h=Math.atan2(pp.x-p.x,pp.z-p.z);peds.push(p);
  CAB.pax=p;CAB.lt=0;MS.stage=1;MS.target={x:p.x,z:p.z};MS.limit=Math.round(Math.hypot(p.x-pp.x,p.z-pp.z)/9+22);MS.t=MS.limit;sfx('blip');
}
function cabDropPax(){const p=CAB.pax;CAB.pax=null;if(p)pedDrop(p);}
function cabOut(c,flee){if(c)spawnPedAt(c.x+Math.cos(c.h)*(c.m.w/2+0.9),c.z-Math.sin(c.h)*(c.m.w/2+0.9),flee);}
function cabStop(){cabDropPax();CAB.ms=null;}
function cabSum(){return CAB.n?'拉了 '+CAB.n+' 单 · 收入 $'+fmt(CAB.cash)+' · 最长连单 '+CAB.run:'这一班没拉到客';}
function cabEnd(why){
  const m=MS,c=m&&m.ents.car;if(m&&m.stage===2)cabOut(c,false);
  MS=null;cabStop();cabSave();save();banner('收车了',(why?why+' · ':'')+cabSum(),CAB.n?'y':'bad');sfx(CAB.n?'ok':'fail');
}
// the shift ended from outside (busted, knocked down, respawn): tidy up and keep the records
function cabGone(){const s=cabSum(),n=CAB.n;cabStop();cabSave();if(n>0)setTimeout(()=>toast('出租车收车 · '+s,'y'),1200);}
function cabBoard(p,c){
  const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);CAB.pax=null;
  const d=randDest(p.x,p.z,150,330),dist=Math.hypot(d.x-p.x,d.z-p.z);
  MS.stage=2;MS.target=d;MS.dest=d.name;MS.limit=Math.round(dist/11+20+(CABR.lv>=4?6:0));MS.t=MS.limit;
  CAB.meter=8;CAB.tip=Math.round(25*(CABR.lv>=2?1.2:1));CAB.crash=0;CAB.lx=c.x;CAB.lz=c.z;CAB.hp=c.hp;CAB.gripeT=0;
  sfx('door');toast('乘客：'+pick(CAB_GO).replace('#',d.name),'y');
}
function cabDeliver(c){
  const left=Math.max(0,MS.t),meter=Math.round(CAB.meter),tp=Math.round(CAB.tip+Math.min(30,left*0.8)+(CAB.crash===0?10:0));
  CAB.streak++;CAB.run=Math.max(CAB.run,CAB.streak);const sb=Math.min(150,(CAB.streak-1)*20),pay=meter+tp+sb;
  G.money+=pay;CAB.cash+=pay;CAB.n++;CABR.total++;CABR.cash+=pay;CABR.best=Math.max(CABR.best,CAB.streak);
  if(CABR.lv>=3)G.nitro=1;
  cabOut(c,false);sfx('coin');
  toast('车费 $'+meter+' · 小费 $'+tp+(sb?' · 连单×'+CAB.streak+' +$'+sb:''),'y');
  setTimeout(()=>{if(CAB.ms)toast('乘客：'+(CAB.crash===0?pick(CAB_THANK):'总算到了……'));},900);
  let up=0;while(CABR.lv<CAB_LV.length&&CABR.total>=CAB_LV[CABR.lv]){CABR.lv++;up=CABR.lv;}
  if(up){const bonus=100*up;G.money+=bonus;CAB.cash+=bonus;CABR.cash+=bonus;banner('出租车 Lv.'+up,'解锁：'+CAB_PERK[up-1]+' · 奖励 $'+fmt(bonus),'y');sfx('ok');}
  else if(CAB.streak>=3&&CAB.streak%3===0)banner('连单 ×'+CAB.streak,'接着拉，连单奖励越来越多','y');
  cabSave();save();cabFare();
}
function cabTick(dt){
  const c=player.car,car=MS.ents.car,lvl=heatLevel();
  if(!car||car.dead||cars.indexOf(car)<0){cabEnd('出租车报废了');return;}
  if(c!==car){cabEnd('下车了');return;}
  MS.t-=dt;CAB.gripeT-=dt;CAB.refuseT-=dt;
  if(MS.t<=0){if(MS.stage===2)toast('乘客：太慢了，我自己走！','r');cabEnd('时间到了');return;}
  const pre='出租车 Lv.'+CABR.lv+' · 第 '+(CAB.n+1)+' 单  '+Math.ceil(MS.t)+'s';MS.title=pre;
  if(MS.stage===1){
    const p=CAB.pax;
    if(!p){if(lvl===0)cabFare();else{MS.target=null;MS.text='先甩掉警察，没人敢上你的车';}return;}
    if(peds.indexOf(p)<0||p.state!=='wait'){CAB.pax=null;if(peds.indexOf(p)>=0)pedDrop(p);toast('乘客被吓跑了，换一位','r');CAB.streak=0;if(lvl===0)cabFare();return;}
    MS.target={x:p.x,z:p.z};p.h=dampAng(p.h,Math.atan2(c.x-p.x,c.z-p.z),2,dt);
    const d=Math.hypot(p.x-c.x,p.z-c.z);MS.text=lvl>0?'先甩掉警察，没人敢上你的车':'接招手的乘客，停到他旁边'+(CAB.streak?' · 连单 '+CAB.streak:'');
    if(d<7.5&&c.spd<3){if(lvl>0){if(CAB.refuseT<=0){CAB.refuseT=6;toast('乘客：你被警察盯上了吧？我不坐！','r');}CAB.lt=0;}
      else{CAB.lt+=dt;if(CAB.lt>0.7)cabBoard(p,c);}}else CAB.lt=0;
    return;}
  // a passenger aboard: the police make them jump out; the meter ticks with the distance and the time; knocks cost the tip
  if(lvl>0){cabOut(c,true);toast('乘客：'+pick(CAB_BAIL),'r');CAB.streak=0;MS.stage=1;MS.target=null;MS.t=Math.max(MS.t,45);return;}
  const mv=Math.min(3,Math.hypot(c.x-CAB.lx,c.z-CAB.lz)),mul=CABR.lv>=5?1.5:1;CAB.lx=c.x;CAB.lz=c.z;
  CAB.meter+=(mv*0.22+dt*0.25)*mul;
  const hit=CAB.hp-c.hp;CAB.hp=c.hp;
  if(hit>2.5){CAB.crash++;CAB.tip=Math.max(0,CAB.tip-(hit>8?12:6));if(CAB.gripeT<=0){CAB.gripeT=2.5;toast('乘客：'+pick(CAB_GRIPE)+' · 小费 $'+Math.round(CAB.tip),'r');}}
  MS.text='送到 '+MS.dest;
  if(Math.hypot(c.x-MS.target.x,c.z-MS.target.z)<8&&c.spd<4)cabDeliver(c);
}
function cabStep(dt){
  // the first time in a taxi: say what it is good for
  const c=player.car;if(c!==CAB.seen){CAB.seen=c;if(c&&c.m.taxi&&!CABR.hint&&G.story>=1)CAB.hintT=2.5;}
  if(CAB.hintT>0){CAB.hintT-=dt;if(CAB.hintT<=0&&player.car&&player.car.m.taxi&&!MS){CABR.hint=1;cabSave();
    toast('开出租车可以拉客赚钱：'+(useTouch?'点「开始拉客」按钮':'按 E ')+'开始','y');}}
  if(!CAB.ms)return;
  if(MS!==CAB.ms){cabGone();return;}
  cabTick(dt);
}
function cabCtx(pp){
  const c=player.car;if(!c||!c.m.taxi||c.dead||!cabCan())return null;
  // the places with their own action keep it
  const near=(o,r)=>Math.hypot(pp.x-o.x,pp.z-o.z)<r,sd=storyDef();
  if((sd&&sd.at&&near(sd.at,7))||REPAIRS.some(r=>near(r,7))||SITES.some(s=>near(s,6))||near(SAFE,5))return null;
  return {label:'开始拉客',fn:cabStart};
}
function cabDraw(){
  if(G.state==='title')return;const t=G.simT;
  if(CAB.ms&&MS===CAB.ms){
    const p=CAB.pax;if(MS.stage===1&&p&&peds.indexOf(p)>=0){marker(p.x,p.z,CAB_Y,false);
      // a waving arm over the head
      const w=Math.sin(t*7)*0.5,s=Math.sin(p.h),co=Math.cos(p.h),k=p.sc||1,ax=p.x-co*0.34*k,az=p.z+s*0.34*k,sh=p.shirt||CAB_Y;
      BO.push(ax-co*Math.sin(w)*0.25,p.y+1.78*k,az+s*Math.sin(w)*0.25,p.h,0.13,0.62,0.14,0,sh[0],sh[1],sh[2],M.PLAIN,w);}
    if(MS.stage===2&&MS.target)beam(MS.target.x,MS.target.z,CAB_Y);
    // the roof sign of the shift taxi: green when it is free, red with a fare aboard
    const c=MS.ents.car;if(c&&!c.dead){const g=MS.stage===2?CAB_BUSY:CAB_FREE,r=rotP(0,c.m.h+0.45,0,c.h,c.bp,c.br);
      BG.push(c.x+r[0],c.y+c.hy+r[1],c.z+r[2],0,1.5,1.1,1.5,0,g[0]*0.7,g[1]*0.7,g[2]*0.7,M.GLOW);}}
  else if(!MS&&G.story>=1&&!player.car){const dx=CAB_STAND.x-cam.x,dz=CAB_STAND.z-cam.z;if(dx*dx+dz*dz<60*60&&CAB_STAND.car&&!CAB_STAND.car.dead)marker(CAB_STAND.car.x,CAB_STAND.car.z,CAB_Y,false);}
}
// the meter: a third line in the objective panel
const CABM=document.createElement('div');CABM.id='cabM';CABM.hidden=true;($('obj')||$('app')).appendChild(CABM);
{const st=document.createElement('style');st.textContent='#cabM{display:inline-flex;gap:10px;align-items:baseline;margin-top:4px;padding:2px 10px;border-radius:7px;background:#0b0c0e;box-shadow:inset 0 0 0 1px rgba(242,194,48,.55);font:700 14px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#ffd23a;font-variant-numeric:tabular-nums}#cabM b{color:#7dff9a;font-size:16px}#cabM i{font-style:normal;opacity:.8;font-family:var(--zh,sans-serif);font-weight:600;font-size:12px}';document.head.appendChild(st);}
function cabHud(){
  const on=!!(CAB.ms&&MS===CAB.ms&&G.state!=='title');show(CABM,on);if(!on)return;
  $('objT').classList.toggle('low',MS.t<10);
  const tx=MS.stage===2?'<i>计价</i> <b>$'+CAB.meter.toFixed(1)+'</b> <i>小费</i> $'+Math.round(CAB.tip)+(CAB.streak?' <i>连单</i> '+CAB.streak:''):'<i>空车</i>'+(CAB.streak?' <i>连单</i> '+CAB.streak:'')+' <i>今日</i> $'+fmt(CAB.cash);
  if(CABM._h!==tx){CABM._h=tx;CABM.innerHTML=tx;}
}
function cabMap(c,to,dpr,big){
  if(G.story<1||MS)return;const R2=c.canvas.width/2,ir=(big?9:6.5)*dpr,s=CAB_STAND,[sx,sy]=to(s.x,s.z);
  if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)return;iconChar(c,sx,sy,ir,'的','#f2c230');
  if(big&&c.canvas.width/dpr>450){c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign='left';c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText('出租车拉客',sx+ir+3*dpr,sy+ir*1.6);c.fillStyle='#fff';c.fillText('出租车拉客',sx+ir+3*dpr,sy+ir*1.6);c.textAlign='center';}
}
// phone: a line in 记录 and the taxi in 去哪玩; the help card learns about it
{const _rec=phRec,_go=phGo;
  phRec=function(L){_rec(L);L.appendChild(el('div','phH','出租车'));
    const nx=CABR.lv<CAB_LV.length?'再拉 '+(CAB_LV[CABR.lv]-CABR.total)+' 单升 Lv.'+(CABR.lv+1)+'（'+CAB_PERK[CABR.lv]+'）':'已满级';
    phRow(L,'铁湾出租车 · Lv.'+CABR.lv,'最长连单 '+CABR.best+' 单 · 一共拉了 '+CABR.total+' 单 · 收入 $'+fmt(CABR.cash)+' · '+nx);};
  phGo=function(L){_go(L);L.appendChild(el('div','phH','出租车'));const lock=G.story<1?'完成第一个剧情任务后开放':null;
    phRow(L,'出租车 · 安全屋门口',lock||'开上任何一辆黄色出租车，按「开始拉客」','导航',()=>{G.wp={x:CAB_STAND.x,z:CAB_STAND.z};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');},!!lock);};
  const note=document.querySelector('#help .note');if(note)note.appendChild(document.createTextNode(' 开上黄色出租车（安全屋门口就停着一辆）可以「开始拉客」：停到招手的人旁边，按时送到，少撞车小费多，连着拉有连单奖励。'));}
HOOKS.step.push(cabStep);HOOKS.ctx.push(cabCtx);HOOKS.draw.push(cabDraw);HOOKS.hud.push(cabHud);HOOKS.map.push(cabMap);
HOOKS.reset.push(()=>{if(CAB.ms&&MS===CAB.ms)MS=null;cabStop();});
HOOKS.ib.CAB=CAB;HOOKS.ib.CABR=CABR;HOOKS.ib.CAB_STAND=CAB_STAND;HOOKS.ib.cabStart=cabStart;HOOKS.ib.cabCan=cabCan;
