// ================= 今日挑战: three small goals a day, drawn from what the city offers; $500 each, $1500 more for all three =================
// Progress is measured from counters the game already keeps (cars stolen, jumps, escapes, missions, export deliveries,
// parachute jumps) against their values when the day's list was drawn, plus the day's best speed-camera reading and drift.
// The list is per calendar day on the player's device and lives in kv('daily'). It shows on the big map and the pause menu.
const DLY_DEF={
  steal:{t:'抢 3 辆车',n:3,v:()=>G.stats.stolen|0},
  export:{t:'港口收车单交 1 辆车',n:1,v:()=>EXP.n},
  speed:{t:'测速点跑出 140 km/h',n:140,best:'speed'},
  jump:{t:'开车飞跃 2 次',n:2,v:()=>G.stats.jumps|0},
  chute:{t:'从直升机或楼顶跳一次伞',n:1,v:()=>PARA.jumps},
  escape:{t:'甩掉警察 1 次',n:1,v:()=>G.stats.escaped|0},
  drift:{t:'一次漂移拿 300 分',n:300,best:'drift'},
  mission:{t:'完成 1 个任务或挑战',n:1,v:()=>G.stats.missions|0},
  bus:{t:'开公交跑完一趟线',n:1,v:()=>typeof BUSR!=='undefined'?BUSR.done:0,ok:()=>typeof BUSR!=='undefined'},
  cashvan:{t:'撞停一辆运钞车',n:1,v:()=>typeof CV!=='undefined'?CV.n:0,ok:()=>typeof CV!=='undefined'},
  hit:{t:'完成 1 份电话亭合约',n:1,v:()=>typeof HITR!=='undefined'?HITR.n:0,ok:()=>typeof HITR!=='undefined'},
  srace:{t:'赢 1 场路口飙车',n:1,v:()=>typeof SRR!=='undefined'?SRR.wins:0,ok:()=>typeof SRR!=='undefined'},
  valet:{t:'代客泊车停好 5 辆车',n:5,v:()=>typeof VALR!=='undefined'?VALR.cars:0,ok:()=>typeof VALR!=='undefined'},
  takedown:{t:'撞毁 3 辆车',n:3,v:()=>typeof TDR!=='undefined'?TDR.n:0,ok:()=>typeof TDR!=='undefined'}};
const DLY={day:'',keys:[],base:{},best:{speed:0,drift:0},done:[],all:false};
const dlyDay=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
{const s=kv('daily');if(s&&typeof s.day==='string'&&Array.isArray(s.keys)&&s.keys.length===3&&s.keys.every(k=>DLY_DEF[k])){
  DLY.day=s.day;DLY.keys=s.keys.slice();DLY.done=s.keys.map((_,i)=>!!(s.done&&s.done[i]));DLY.all=!!s.all;
  if(s.base&&typeof s.base==='object')for(const k in s.base)if(typeof s.base[k]==='number')DLY.base[k]=s.base[k];
  if(s.best&&typeof s.best==='object')for(const k of ['speed','drift'])if(typeof s.best[k]==='number')DLY.best[k]=s.best[k];}}
const dlySave=()=>kvSet('daily',{day:DLY.day,keys:DLY.keys,base:DLY.base,best:DLY.best,done:DLY.done,all:DLY.all});
function dlyNew(){const pool=Object.keys(DLY_DEF);DLY.keys=[];while(DLY.keys.length<3){const i=Math.floor(Math.random()*pool.length);DLY.keys.push(pool.splice(i,1)[0]);}
  DLY.day=dlyDay();DLY.base={};for(const k in DLY_DEF)if(DLY_DEF[k].v)DLY.base[k]=DLY_DEF[k].v();DLY.best={speed:0,drift:0};DLY.done=[false,false,false];DLY.all=false;dlySave();}
function dlyProg(k){const d=DLY_DEF[k];return d.best?DLY.best[d.best]:Math.max(0,d.v()-(DLY.base[k]??d.v()));}
let dlyT=0,dlyShown=false;
function dlyStep(dt){
  if(G.state!=='play'||G.story<1)return;
  if(G.drift>DLY.best.drift)DLY.best.drift=Math.floor(G.drift);
  dlyT-=dt;if(dlyT>0)return;dlyT=0.5;
  if(DLY.day!==dlyDay()){dlyNew();dlyShown=false;}
  if(!dlyShown){dlyShown=true;if(!DLY.all)setTimeout(()=>toast('今日挑战：'+DLY.keys.map((k,i)=>(DLY.done[i]?'✓':'')+DLY_DEF[k].t).join('、')+'（地图上能看）','y'),2500);}
  let ch=false;
  DLY.keys.forEach((k,i)=>{if(DLY.done[i]||dlyProg(k)<DLY_DEF[k].n)return;DLY.done[i]=true;ch=true;G.money+=500;sfx('coin');
    banner('今日挑战完成','「'+DLY_DEF[k].t+'」 +$500 · 还剩 '+DLY.done.filter(x=>!x).length+' 个');});
  if(ch&&!DLY.all&&DLY.done.every(Boolean)){DLY.all=true;G.money+=1500;setTimeout(()=>{banner('今天三个全做完了','奖金 +$1500 · 明天还有新的');sfx('ok');},2200);}
  if(ch){dlySave();save();}
}
const _scamHitD=scamHit;scamHit=function(c,car){_scamHitD(c,car);const v=Math.round(car.spd*3.6);if(v>DLY.best.speed){DLY.best.speed=v;dlySave();}};
const dlyLines=()=>['今日挑战'+(DLY.all?' · 全部完成':'')].concat(DLY.keys.map((k,i)=>{const d=DLY_DEF[k];
  return (DLY.done[i]?'✓ ':'· ')+d.t+(DLY.done[i]||d.n===1?'':'（'+Math.min(dlyProg(k),d.n)+'/'+d.n+'）');}));
function dlyMap(cx,to,dpr,big){
  if(!big||G.story<1||!DLY.keys.length)return;const w=cx.canvas.width/dpr,f=Math.round((w>450?13:11)*dpr),x0=8*dpr,y0=10*dpr+f*0.6;
  cx.font=`600 ${f}px ${FONT_ZH}`;cx.textAlign='left';cx.textBaseline='middle';const L=dlyLines();
  const bw=Math.max(...L.map(t=>cx.measureText(t).width))+12*dpr,bh=L.length*f*1.35+6*dpr;cx.fillStyle='rgba(8,12,16,.72)';cx.fillRect(x0-6*dpr,y0-f*0.75,bw,bh);
  L.forEach((t,i)=>{const y=y0+i*f*1.35;cx.lineWidth=3*dpr;cx.strokeStyle='rgba(0,0,0,.65)';cx.strokeText(t,x0,y);cx.fillStyle=i?(t[0]==='✓'?'#8a8f96':'#fff'):'#ffcf3a';cx.fillText(t,x0,y);});
  cx.textAlign='center';
}
const _pausedD=setPaused;setPaused=function(on){_pausedD(on);if(on&&G.state==='pause'&&DLY.keys.length&&G.story>=1){const el=$('stats');if(el)el.textContent+=' · '+dlyLines().join(' ').replace(/ · /g,' ');}};
HOOKS.step.push(dlyStep);HOOKS.map.push(dlyMap);
Object.assign(HOOKS.ib,{DLY,dlyNew});
