// ================= 电话亭合约: pick up a ringing payphone, get a name and a place, take the target down before he gets away =================
// Three payphones on the sidewalk (map icon 约). From story 1, on foot and with no mission running, answer one: a target
// stands somewhere 160-280 m away with two bodyguards. Get close or start shooting and he runs while the guards fight;
// take him down (gun, bat, car, anything) inside the time for the fee; let him get 320 m away and he is gone.
// Fees rise with each contract done. Side mission MS k 'hit'; records in kv('hit').
const HIT_BOOTHS=[[4,2,'北仓街电话亭'],[9,5,'公园路电话亭'],[5,9,'菜市口电话亭']].map(([i,j,name])=>({x:i*P-R/2-1.6,z:j*P+P/2,name}));
const HIT_NAMES=[['放高利贷的老周','欠了不该欠的人'],['码头的阿彪','私吞了一船货'],['做假账的会计','账本里写了太多名字'],['跳槽的保镖','把老板的行程卖了'],
  ['夜总会的黄经理','嘴巴太大'],['赛车场的庄家','赔率做手脚'],['开当铺的林叔','收了不该收的东西'],['船运公司的二当家','想自己坐大位']];
const HIT={ms:null,tgt:null,guards:[],fee:0,run:false,ring:0};
const HITR={n:0,total:0,fast:0};
{const s=kv('hit');if(s&&typeof s==='object')for(const f in HITR)if(typeof s[f]==='number'&&isFinite(s[f]))HITR[f]=Math.max(0,Math.floor(s[f]));}
const HIT_C=[1,0.32,0.28];
const hitSave=()=>kvSet('hit',HITR);
const hitNear=pp=>HIT_BOOTHS.find(b=>Math.hypot(pp.x-b.x,pp.z-b.z)<3);
function hitCtx(pp){
  if(MS||G.story<1||player.car)return null;const b=hitNear(pp);if(!b)return null;
  return {label:b.name+'：接电话（暗杀合约）',fn:()=>hitStart(b)};}
function hitStart(b){
  if(MS)return;const pick=HIT_NAMES[(HITR.n+Math.floor(Math.random()*HIT_NAMES.length))%HIT_NAMES.length];
  const d=randDest(b.x,b.z,160,280);HIT.fee=1200+Math.min(8,HITR.n)*250;HIT.run=false;
  const t=spawnPedAt(d.x,d.z,false);t.state='wait';t.boss=true;t.mission=true;t.hp=110;t.seed=Math.random()*9;t.h=Math.random()*TAU;
  t.jk=C3(pick[0].length%2?0x5a1d24:0x23304a);t.shirt=C3(0xf2efe6);t.pants=C3(0x1b1c22);t.hs=0;t.skirt=false;t.phone=true;t.fem=false;t.hit=true;
  HIT.tgt=t;HIT.guards=[];
  for(let i=0;i<2;i++){const a=t.h+(i?2.2:-2.2),q=makeShooter(d.x+Math.sin(a)*2.2,d.z+Math.cos(a)*2.2,'thug',i?'smg':'pistol');q.alert=false;q.mission=true;q.side=i?1:-1;HIT.guards.push(q);}
  MS={side:true,k:'hit',site:{cd:0},stage:1,t:180,limit:180,timed:true,c3:HIT_C,tip:0,ents:{},title:'暗杀合约 · '+pick[0],text:'找到 '+pick[0]+'（'+d.name+'）',target:{x:d.x,z:d.z}};
  HIT.ms=MS;MS.ents.guards=HIT.guards;
  banner('合约：'+pick[0],pick[1]+' · 酬金 $'+fmt(HIT.fee),'y');sfx('blip');
  if(!G.tips.hit){TIPS.hit=u=>'他身边有两个保镖。靠太近或开枪他就会跑，跑出 320 米就算丢了；开车撞也算';tip('hit');}
}
function hitClear(keepGuards){
  const t=HIT.tgt;if(t&&!t.ko&&t.state!=='down'){const i=peds.indexOf(t);if(i>=0)peds.splice(i,1);}else if(t)t.mission=false;
  for(const q of HIT.guards)q.mission=false;HIT.tgt=null;HIT.guards=[];HIT.ms=null;}
function hitStep(dt){
  HIT.ring+=dt;if(!HIT.ms)return;
  if(MS!==HIT.ms){hitClear();return;}   // out of time, busted or knocked down: the mission is already over
  const t=HIT.tgt;if(!t||peds.indexOf(t)<0){endMission(false,'目标不见了');hitClear();return;}
  MS.target={x:t.x,z:t.z};
  if(t.state==='down'&&!HIT.wasDown){HIT.wasDown=true;const c=player.car;   // run down: hurts as hard as the car was going
    if(c&&Math.hypot(c.x-t.x,c.z-t.z)<8){t.hp-=Math.abs(c.spd)*8;if(t.hp<=0){t.ko=true;t.t=1e9;}}}
  if(t.state!=='down')HIT.wasDown=false;
  if(t.ko||t.hp<=0){const fee=HIT.fee,quick=MS.limit-MS.t<60;HITR.n++;HITR.total+=fee;if(quick)HITR.fast++;hitSave();
    endMission(true,'',fee);banner('合约完成','+$'+fmt(fee)+(quick?' · 干净利落':''),'y');addHeat(1);hitClear();return;}
  const pp=player.car||player,d=Math.hypot(t.x-pp.x,t.z-pp.z);
  const spooked=d<22||t.hp<110||HIT.guards.some(q=>q.alert||q.ko)||GUNST.lastShot>G.simT-0.2&&d<60;
  if(!HIT.run&&spooked){HIT.run=true;t.state='escape';for(const q of HIT.guards)q.alert=true;toast(MS.title.split(' · ')[1]+' 发现你了，在跑！','r');sfx('alert');}
  if(HIT.run){if(t.state!=='escape'&&t.state!=='down'&&t.state!=='getup'&&!t.ko)t.state='escape';
    MS.text=d>200?'他快跑掉了！ '+Math.round(d)+' 米':'追上去，干掉他';if(d>320){endMission(false,'目标跑掉了');hitClear();}}
  else MS.text=d<60?'他就在前面，身边有保镖':'找到目标';
}
function hitDraw(){
  if(G.state==='title')return;const tt=G.simT;
  for(const b of HIT_BOOTHS){const dx=b.x-cam.x,dz=b.z-cam.z;if(dx*dx+dz*dz>160*160)continue;const g=ground(b.x,b.z),bx=b.x-1.15;
    BO.push(bx,g+1.15,b.z,0,0.55,2.3,1.0,0,0.18,0.2,0.24,M.PLAIN);          // the box
    BO.push(bx+0.29,g+1.3,b.z,0,0.04,1.5,0.8,0,0.32,0.42,0.48,M.PLAIN);      // glass front
    BO.push(bx,g+2.34,b.z,0,0.6,0.18,1.05,0,...HIT_C,M.EMIS);              // lit roof band
    BO.push(bx+0.2,g+1.35,b.z,0,0.14,0.32,0.22,0,0.08,0.08,0.09,M.PLAIN);   // the phone
    if(!MS&&G.story>=1){const ring=Math.sin(tt*18)>0&&(tt%3)<1.1;if(ring)BG.push(bx,g+2.5,b.z,0,1.6,1.6,1.6,0,0.6,0.15,0.12,M.GLOW);
      if(!player.car&&dx*dx+dz*dz<70*70)marker(b.x,b.z,HIT_C);}}
  const t=HIT.tgt;if(HIT.ms&&t&&!t.ko&&MS===HIT.ms){const y=(t.y||0)+2.45+Math.sin(tt*5)*0.08;BO.push(t.x,y,t.z,tt*2,0.26,0.26,0.26,0.785,...HIT_C,M.EMIS);}
}
function hitMap(cx,to,dpr,big){
  if(G.story<1)return;const R2=cx.canvas.width/2,ir=(big?9:6)*dpr;
  if(!MS)for(const b of HIT_BOOTHS){const [sx,sy]=to(b.x,b.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;iconChar(cx,sx,sy,ir,'约','#e0463e');}
}
HOOKS.ctx.push(hitCtx);HOOKS.step.push(hitStep);HOOKS.draw.push(hitDraw);HOOKS.map.push(hitMap);
HOOKS.reset.push(()=>{if(HIT.ms||HIT.tgt)hitClear();});
Object.assign(HOOKS.ib,{HIT,HITR,HIT_BOOTHS,hitStart});
