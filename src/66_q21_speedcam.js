// ================= 测速点: eight speed cameras over long straight roads; drive under one fast to set its record =================
// Each camera hangs over a mid-block stretch on an arm from a roadside pole. Crossing its line in a car flashes it and shows the
// speed; beating the camera's record at 100 km/h or more pays $5 a km/h over the old one (the first time: over 100).
// Records live in kv('speedcam'). The cameras show on the maps (测), the big map lists the records.
const CAMS_DEF=[['z',3,2,'北山大道'],['z',6,8,'运河桥'],['z',9,3,'码头路'],['z',1,10,'西南直道'],['x',4,4,'中城横街'],['x',8,7,'港口横街'],['x',2,11,'海滨横街'],['z',12,6,'海岸公路']];
const SCAM=[],SCR={best:{},paid:0};
{const s=kv('speedcam');if(s&&s.best&&typeof s.best==='object')for(const k in s.best)if(typeof s.best[k]==='number')SCR.best[k]=Math.max(0,Math.min(999,s.best[k]|0));
 if(s&&typeof s.paid==='number')SCR.paid=Math.max(0,s.paid|0);}
function scamBuild(){if(SCAM.length)return;const Q=[];
  for(const [ax,k,m,name] of CAMS_DEF){const id=ax+k+'_'+m;
    const c=ax==='z'?{ax,id,name,x:k*P,z:m*P+P/2}:{ax,id,name,x:k*P+P/2,z:m*P};
    query(c.x,c.z,3,Q);if(Q.some(b=>b.k==='b'))continue;   // only where the road is clear
    // the pole on the right-hand kerb, the arm across the road
    c.side=k===N&&ax==='z'?-1:1;c.px=ax==='z'?c.x+c.side*(R/2+0.9):c.x;c.pz=ax==='z'?c.z:c.z+(R/2+0.9);c.flash=0;c.last=null;SCAM.push(c);}}
function scamSave(){kvSet('speedcam',{best:SCR.best,paid:SCR.paid});}
function scamStep(dt){
  scamBuild();const car=player.car;
  for(const c of SCAM){c.flash=Math.max(0,c.flash-dt);
    if(!car||G.state!=='play'||car.dead){c.last=null;continue;}
    const s=c.ax==='z'?car.z-c.z:car.x-c.x,lat=c.ax==='z'?Math.abs(car.x-c.x):Math.abs(car.z-c.z);
    if(lat>R/2+1.5||Math.abs(s)>12){c.last=null;continue;}
    if(c.last!=null&&Math.sign(c.last)!==Math.sign(s)&&s!==0)scamHit(c,car);c.last=s;}
}
function scamHit(c,car){
  const v=Math.round(car.spd*3.6);if(v<25)return;c.flash=0.35;sfx('blip',0.6);
  const old=SCR.best[c.id]||0;
  if(v>old){SCR.best[c.id]=v;let pay=0;if(v>=100)pay=(v-Math.max(old,100))*5;
    if(pay>0){G.money+=pay;SCR.paid+=pay;sfx('coin');}
    banner(v+' km/h',c.name+'测速 · '+(old?'新纪录，原来 '+old:'第一次测速')+(pay?' · +$'+pay:v<100?' · 过 100 有赏钱':''));scamSave();save();}
  else toast(c.name+'测速 '+v+' km/h · 纪录 '+old,'y');
  if(!G.tips.speedcam){TIPS.speedcam=u=>'测速点：全城 8 个，开车从底下冲过去就测速，破纪录（100 km/h 以上）有赏钱，地图上标「测」';tip('speedcam');}
}
function scamDraw(){
  if(G.state==='title')return;const pp=player.car||player;
  for(const c of SCAM){if(Math.hypot(c.px-pp.x,c.pz-pp.z)>160)continue;const g=ground(c.px,c.pz),H=5.6,dark=[0.16,0.17,0.19];
    BO.push(c.px,g+H/2,c.pz,0,0.22,H,0.22,0,...dark,M.PLAIN);
    // the arm reaches over the near half of the road, the camera box hangs from its end looking down the road
    const al=R/2+0.4;let ax,az,yaw;if(c.ax==='z'){ax=c.px-c.side*al/2;az=c.pz;yaw=HPI;}else{ax=c.px;az=c.pz-al/2;yaw=0;}
    BO.push(ax,g+H-0.15,az,yaw,0.14,0.14,al,0,...dark,M.PLAIN);
    const ex=c.ax==='z'?c.px-c.side*al*0.8:c.px,ez=c.ax==='z'?c.pz:c.pz-al*0.8;
    BO.push(ex,g+H-0.55,ez,c.ax==='z'?0:HPI,0.5,0.45,0.8,0,0.85,0.72,0.12,M.PLAIN);
    const blink=0.5+0.5*Math.sin(G.simT*5),f=c.flash/0.35;
    BO.push(ex,g+H-0.3,ez,0,0.16,0.12,0.16,0,1,0.15*blink,0.1*blink,M.EMIS);
    if(f>0)BO.push(ex,g+H-0.8,ez,0,1.3*f+0.2,1.3*f+0.2,1.3*f+0.2,0,4*f,4*f,4*f,M.EMIS);}
}
function scamMap(cx,to,dpr,big){
  if(G.story<1||(MS&&!big))return;const R2=cx.canvas.width/2,ir=(big?7:5)*dpr;
  for(const c of SCAM){const [sx,sy]=to(c.x,c.z);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;iconChar(cx,sx,sy,ir,'测','#ffcf3a');
    if(big&&cx.canvas.width/dpr>450&&SCR.best[c.id]){cx.font=`600 ${Math.round(10*dpr)}px ${FONT_ZH}`;cx.textAlign='left';cx.textBaseline='middle';cx.lineWidth=3*dpr;cx.strokeStyle='rgba(0,0,0,.6)';
      const t=SCR.best[c.id]+'';cx.strokeText(t,sx+ir+2*dpr,sy);cx.fillStyle='#ffcf3a';cx.fillText(t,sx+ir+2*dpr,sy);cx.textAlign='center';}}
}
HOOKS.step.push(scamStep);HOOKS.draw.push(scamDraw);HOOKS.map.push(scamMap);
Object.assign(HOOKS.ib,{SCAM,SCR,scamHit});
