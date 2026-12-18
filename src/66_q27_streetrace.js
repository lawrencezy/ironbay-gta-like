// ================= 路口飙车: now and then a street racer flashes you while you drive; take the bet and race them over six junctions =================
// From story 1, in an ordinary car, with no mission and no wanted level: every 2-4 minutes of driving a challenger calls
// you out (toast, 20 s to accept from the action button). Accept and you both line up at the nearest junction, a 3-2-1,
// then six junction checkpoints on a random route. Your stake goes in up front; beat them and you get double back.
// Side mission MS k 'srace' (not in jobTick: run here). Records in kv('srace').
const SR_RIVALS=[['改装店阿杰',0xff3d8b],['夜车手莉莉',0x37e0ff],['白色鬼影',0xf2f2f2],['香槟色的老曹',0xd9b46a],['橙色闪电',0xff8a1d],['船厂小马',0x7cff5a]];
const SR={next:150+Math.random()*90,inv:null,invT:0,ms:null,rival:null,stake:0,cps:[],ci:0,cd:0,away:0};
const SRR={n:0,wins:0,won:0};
{const s=kv('srace');if(s&&typeof s==='object')for(const f in SRR)if(typeof s[f]==='number'&&isFinite(s[f]))SRR[f]=Math.max(0,Math.floor(s[f]));}
const SR_C=[1,0.3,0.7],SR_NO=['bus','truck','heli','boat','armored','van'];
const srSave=()=>kvSet('srace',SRR);
const srCarOk=c=>c&&!c.dead&&!SR_NO.includes(c.m.k);
const srStake=()=>Math.max(200,Math.min(1500,Math.floor(G.money*0.1/100)*100));
function srCtx(pp){
  if(!SR.inv||MS||!srCarOk(player.car))return null;const st=srStake();
  if(G.money<st)return {label:'钱不够跟 '+SR.inv[0]+' 赌（要 $'+fmt(st)+'）',fn:()=>{toast('身上要有 $'+fmt(st)+' 才能下注','r');}};
  return {label:'接受飙车：跟 '+SR.inv[0]+' 赌 $'+fmt(st),fn:srStart};}
function srStart(){
  const pc=player.car;if(MS||!SR.inv||!srCarOk(pc))return;
  const [name,col]=SR.inv;SR.inv=null;SR.stake=srStake();G.money-=SR.stake;
  let [k,m]=nodeOf(pc.x,pc.z),di=0,bd=9;
  for(let d=0;d<4;d++){const a=Math.abs(angDiff(pc.h,Math.atan2(DIRS[d][0],DIRS[d][1])));if(a<bd&&inGrid(k+DIRS[d][0],m+DIRS[d][1])){bd=a;di=d;}}
  const sx=k*P,sz=m*P,h=Math.atan2(DIRS[di][0],DIRS[di][1]),fx=Math.sin(h),fz=Math.cos(h),cps=[];
  for(let n=0;n<6;n++){const o=[0,1,2,3].filter(d=>d!==OPP[di]&&inGrid(k+DIRS[d][0],m+DIRS[d][1]));di=n===0?di:(o.includes(di)&&rnd()<0.55)?di:pick(o);
    k+=DIRS[di][0];m+=DIRS[di][1];cps.push({x:k*P,z:m*P});}
  for(let i=cars.length-1;i>=0;i--){const o=cars[i];if(o!==pc&&!o.mission&&o.mode!=='police'&&Math.hypot(o.x-sx,o.z-sz)<16)cars.splice(i,1);}
  // line up side by side just before the junction
  pc.x=sx+fz*2.2-fx*3;pc.z=sz-fx*2.2-fz*3;pc.h=h;pc.vx=pc.vz=0;pc.yr=0;cam.yaw=h;
  const r=new Car('sports',sx-fz*2.2-fx*3,sz+fx*2.2-fz*3,h,'ai');r.col=C3(col);r.name=name;r.mission=true;r.route=cps.map(p=>[p.x,p.z]);r.wi=0;r.wr=11;
  r.maxV=32+Math.min(6,SRR.wins);r.rubber=true;r.stopAt=true;r.hold=true;r.hp=r.hpMax=Math.max(r.hpMax||0,180);cars.push(r);
  SR.rival=r;SR.cps=cps;SR.ci=0;SR.cd=3;SR.away=0;
  MS={side:true,k:'srace',site:{cd:0},stage:1,t:0,timed:false,c3:SR_C,tip:0,ents:{rival:r},title:'路口飙车 · '+name,text:'准备…',target:cps[0]};SR.ms=MS;
  banner('路口飙车','赌注 $'+fmt(SR.stake)+' · 六个路口，先到为赢','y');sfx('blip');
}
function srEnd(){const r=SR.rival;if(r){r.mission=false;r.hold=false;r.rubber=false;}SR.rival=null;SR.ms=null;G.raceProg=0;}
function srStep(dt){
  const c=player.car;
  if(!SR.ms){
    if(SR.inv){SR.invT-=dt;if(SR.invT<=0||MS||!srCarOk(c)||heatLevel()>0){SR.inv=null;}}
    else if(!MS&&G.story>=1&&srCarOk(c)&&heatLevel()===0&&Math.abs(c.spd)>3){SR.next-=dt;
      if(SR.next<=0){SR.next=120+Math.random()*120;SR.inv=pick(SR_RIVALS);SR.invT=20;sfx('horn');toast(SR.inv[0]+' 冲你闪大灯：敢不敢比一把？','y');
        if(!G.tips.srace){TIPS.srace=u=>'按动作键接受，你们会在最近的路口并排起步，先穿过六个路口的赢双倍赌注';tip('srace');}}}
    return;}
  if(MS!==SR.ms){srEnd();return;}
  const r=SR.rival,pp=c||player;
  if(SR.cd>0){SR.cd-=dt;r.hold=SR.cd>0;if(c){c.vx*=0.5;c.vz*=0.5;}
    if(Math.floor(SR.cd+dt)!==Math.floor(SR.cd)&&SR.cd>0)sfx('blip');MS.text=SR.cd>0?'准备… '+Math.ceil(SR.cd):'出发！';if(SR.cd<=0)sfx('cp');return;}
  if(!c){SR.away+=dt;if(SR.away>6){endMission(false,'比赛中下车了');srEnd();return;}}else SR.away=0;
  if(r.dead){SRR.n++;SRR.wins++;SRR.won+=SR.stake;srSave();endMission(true,'',SR.stake*2);toast(r.name+' 的车废了，算你赢','y');srEnd();return;}
  G.raceProg=SR.ci;r.prog=r.wi;if(r.done&&!r.finT)r.finT=G.simT;
  const cp=SR.cps[SR.ci];
  if(Math.hypot(pp.x-cp.x,pp.z-cp.z)<11){SR.ci++;sfx('cp');
    if(SR.ci>=SR.cps.length){SRR.n++;
      if(!r.finT){SRR.wins++;SRR.won+=SR.stake;srSave();endMission(true,'',SR.stake*2);banner('赢了 '+r.name,'+$'+fmt(SR.stake*2)+' · 共赢 '+SRR.wins+' 场','y');}
      else{srSave();endMission(false,'输给了 '+r.name+'，赌注没了');}
      srEnd();return;}
    MS.target=SR.cps[SR.ci];}
  if(r.finT){SRR.n++;srSave();endMission(false,r.name+' 先到了，赌注没了');srEnd();return;}
  const ahead=r.wi>SR.ci||r.wi===SR.ci&&Math.hypot(r.x-cp.x,r.z-cp.z)<Math.hypot(pp.x-cp.x,pp.z-cp.z);
  MS.text=(ahead?'第 2 名':'领先')+' · 路口 '+(SR.ci+1)+'/'+SR.cps.length;
}
function srDraw(){
  if(!SR.ms||MS!==SR.ms)return;const t=G.simT,r=SR.rival;
  for(let i=SR.ci;i<Math.min(SR.cps.length,SR.ci+2);i++){const p=SR.cps[i],g=ground(p.x,p.z),a=i===SR.ci?1:0.35;   // a pair of glowing posts at the next junctions
    for(const s of [-1,1])BO.push(p.x+s*6.5,g+2,p.z,0,0.3,4,0.3,0,SR_C[0]*a,SR_C[1]*a,SR_C[2]*a,M.EMIS);
    if(i===SR.ci)BG.push(p.x,g+3.5,p.z,0,5,5,5,0,0.4,0.1,0.3,M.GLOW);}
  if(r&&!r.dead){const y=r.y+r.m.h+0.6+Math.sin(t*5)*0.06;BO.push(r.x,y,r.z,t*2,0.22,0.22,0.22,0.785,...SR_C,M.EMIS);}
}
function srMap(cx,to,dpr,big){
  const r=SR.rival;if(!SR.ms||!r||r.dead)return;const R2=cx.canvas.width/2,ir=(big?8:5)*dpr;
  let [sx,sy]=to(r.x,r.z);if(!big){const d=Math.hypot(sx-R2,sy-R2),m=R2-ir-2;if(d>m){sx=R2+(sx-R2)/d*m;sy=R2+(sy-R2)/d*m;}}iconChar(cx,sx,sy,ir,'飙','#ff4db3');
}
HOOKS.ctx.push(srCtx);HOOKS.step.push(srStep);HOOKS.draw.push(srDraw);HOOKS.map.push(srMap);
HOOKS.reset.push(()=>{SR.inv=null;if(SR.ms)srEnd();});
Object.assign(HOOKS.ib,{SR,SRR,srStart});
