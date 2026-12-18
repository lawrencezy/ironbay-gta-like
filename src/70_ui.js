// ================= UI: HUD, minimap, dialogue, menus, touch and keyboard input =================
const keys=Object.create(null),btn={gas:false,brk:false,hb:false,nit:false,spr:false,fire:false},joy={id:null,ox:0,oy:0,vx:0,vy:0},drag={id:null,lx:0,ly:0};
const inp={x:0,y:0,gas:0,brk:0,hb:false,boost:false,jump:false,fire:false};
let useTouch=IS_TOUCH;
function readInput(){
  let x=0,y=0;
  if(keys.KeyA||keys.ArrowLeft)x-=1;if(keys.KeyD||keys.ArrowRight)x+=1;if(keys.KeyW||keys.ArrowUp)y+=1;if(keys.KeyS||keys.ArrowDown)y-=1;
  let jx=0,jy=0;if(joy.id!==null){jx=joy.vx;jy=joy.vy;}
  const pedal=G.drive==='pedal';
  if(player.car&&pedal){x+=jx;inp.gas=Math.max(y>0?1:0,btn.gas?1:0);inp.brk=Math.max(y<0?1:0,btn.brk?1:0);}
  else{x+=jx;y+=jy;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
    if(player.car){if(joy.id!==null&&y>-0.3)y=Math.max(y,Math.abs(x)*0.65);inp.gas=Math.max(0,y);inp.brk=Math.max(0,-y);}}
  inp.x=clamp(x,-1,1);inp.y=clamp(y,-1,1);
  inp.hb=!!((player.car&&keys.Space)||btn.hb);inp.fire=!!(keys.KeyQ||btn.fire);inp.boost=!!(keys.ShiftLeft||keys.ShiftRight||btn.nit||btn.spr);
}
// ---- HUD ----
const setText=(el,t)=>{if(el._t!==t){el._t=t;el.textContent=t;}};
const setW=(el,f)=>{const v=Math.round(clamp(f,0,1)*1000)/10+'%';if(el._w!==v){el._w=v;el.style.width=v;}};
const show=(el,on)=>{if(el._s!==on){el._s=on;el.hidden=!on;}};
let shownMoney=0,bannerT=0;
function toast(msg,cls){const box=$('toasts'),el=document.createElement('div');el.className='toast'+(cls?' '+cls:'');el.textContent=msg;box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),2800);}
function banner(t,s,kind){$('bT').textContent=t;$('bS').textContent=s||'';$('banner').className='on'+(kind==='bad'?' bad':'');bannerT=3.2;}
const TIPS={start:u=>u?'左半屏拖动走路，靠近车辆点「上车」':'WASD 移动，靠近车辆按 F 上车',
  drive:u=>u?(G.drive==='pedal'?'左手拖动转向，右手踩「油门」「刹车」；「手刹」甩尾，「氮气」加速':'摇杆开车；「手刹」甩尾，「氮气」加速'):'W 油门、S 刹车/倒车、A D 转向；空格手刹，Shift 氮气，C 切视角，R 换电台',
  heat:()=>'警察只追最后看见你的地方：离开红色搜索圈，再躲一会儿就能甩掉',mission:()=>'跟着光柱和小地图上的路线走',jump:()=>'黄色坡道可以飞车！飞得越远奖励越多'};
const tipHold=()=>IS_TOUCH&&innerHeight>innerWidth&&!!DLG.cur;
function showTip(text,sec=7){const el=$('tip');if(tipHold()){showTip.pend=[text,sec];el.hidden=true;return;}showTip.pend=null;el.textContent=text;el.hidden=false;clearTimeout(showTip.t);showTip.t=setTimeout(()=>{el.hidden=true;},sec*1000);}
function tip(k){if(G.tips[k])return;G.tips[k]=1;save();setTimeout(()=>showTip(TIPS[k](useTouch)),k==='start'?900:300);}
const mm=$('mm'),mmc=mm.getContext('2d');
function gpsRoute(x0,z0,x1,z1){const [k0,m0]=nodeOf(x0,z0),[k1,m1]=nodeOf(x1,z1),pts=[[x0,z0],[k0*P,m0*P]];
  if(Math.abs(k1-k0)>=Math.abs(m1-m0))pts.push([k1*P,m0*P]);else pts.push([k0*P,m1*P]);pts.push([k1*P,m1*P],[x1,z1]);return pts;}
function iconChar(c,x,y,r,ch,fill,text){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();c.lineWidth=r*0.18;c.strokeStyle='rgba(0,0,0,.6)';c.stroke();
  c.fillStyle=text||'#111';c.font=`700 ${Math.round(r*1.15)}px ${FONT_ZH}`;c.textAlign='center';c.textBaseline='middle';c.fillText(ch,x,y+r*0.05);}
function drawMinimap(){
  const S=mm.clientWidth||140,dpr=Math.min(2,devicePixelRatio||1),px=Math.max(64,Math.round(S*dpr));if(mm.width!==px){mm.width=mm.height=px;}
  const c=mmc,R2=px/2,pp=player.car||player,sp=player.car?player.car.spd:0;
  const zoom=(player.car?lerp(1.1,0.68,clamp(sp/45,0,1)):1.6)*(px/150),rot=-HPI-Math.atan2(Math.cos(cam.yaw),Math.sin(cam.yaw)),cr=Math.cos(rot),sr=Math.sin(rot);
  const to=(x,z)=>{const dx=x-pp.x,dz=z-pp.z;return [R2+(dx*cr-dz*sr)*zoom,R2+(dx*sr+dz*cr)*zoom];};
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);c.save();c.beginPath();c.arc(R2,R2,R2,0,TAU);c.clip();
  c.fillStyle='#173b4a';c.fillRect(0,0,px,px);
  c.save();c.translate(R2,R2);c.rotate(rot);c.scale(zoom,zoom);c.translate(-pp.x,-pp.z);c.drawImage(mapImg,-MAPO,-MAPO,MAPW/MAPS,MAPW/MAPS);
  if(heatLevel()>0&&G.lastSeen&&G.seenT>0.5){c.beginPath();c.arc(G.lastSeen.x,G.lastSeen.z,G.searchR,0,TAU);c.fillStyle=(G.simT*2|0)%2?'rgba(255,59,48,.22)':'rgba(61,139,255,.22)';c.fill();c.lineWidth=2*dpr/zoom;c.strokeStyle='rgba(255,90,80,.8)';c.stroke();}
  const goal=MS&&MS.target?MS.target:(!MS||!MS.target)&&G.wp?G.wp:null,goalCol=MS&&MS.target?css(MS.c3):'#c58cff';
  if(goal){const tg=goal,pts=gpsRoute(pp.x,pp.z,tg.x,tg.z);c.strokeStyle=goalCol;c.lineWidth=4*dpr/zoom;c.lineJoin='round';c.globalAlpha=0.85;c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();c.globalAlpha=1;}
  c.restore();
  const ir=7*dpr;
  const icon=(x,z,ch,fill,edge)=>{let [sx,sy]=to(x,z);const dx=sx-R2,dy=sy-R2,d=Math.hypot(dx,dy),lim=R2-ir-2;if(d>lim){if(!edge)return;sx=R2+dx/d*lim;sy=R2+dy/d*lim;}iconChar(c,sx,sy,ir,ch,fill);};
  const sd=storyDef();if(!MS&&sd&&sd.at)icon(sd.at.x,sd.at.z,'剧','#ffd36a',true);
  if(!MS&&G.story>=1)for(const s of SITES)if(G.simT>=s.cd)icon(s.x,s.z,s.ch,css(s.c3),false);
  icon(SAFE.x,SAFE.z,'家','#f4f1ea',true);for(const r of REPAIRS)icon(r.x,r.z,'修','#7fe0a0',false);if(G.story>=1)icon(BLACK.x,BLACK.z,'枪','#ff9a3d',false);
  const dot=(x,z,col,r=3.6)=>{const [sx,sy]=to(x,z);if(Math.hypot(sx-R2,sy-R2)<R2-3){c.beginPath();c.arc(sx,sy,r*dpr,0,TAU);c.fillStyle=col;c.fill();}};
  for(const o of cars){if(o.mode==='police'&&(o.chase||o.block)&&!o.dead)dot(o.x,o.z,(G.simT*6|0)%2?'#ff3b30':'#3d8bff');
    else if(o.mine&&!o.dead&&o!==player.car){const [sx,sy]=to(o.x,o.z);if(Math.hypot(sx-R2,sy-R2)<R2-3){c.fillStyle='#ff6a3d';c.fillRect(sx-3*dpr,sy-3*dpr,6*dpr,6*dpr);}}
    else if(o.mission&&o!==player.car&&!o.dead)dot(o.x,o.z,o.name?'#5ad1ff':'#ff5d52',4.2);}
  if(HELI.on){const [sx,sy]=to(HELI.x,HELI.z);if(Math.hypot(sx-R2,sy-R2)<R2-3){c.fillStyle='#ff3b30';c.fillRect(sx-4*dpr,sy-1*dpr,8*dpr,2*dpr);c.fillRect(sx-1*dpr,sy-4*dpr,2*dpr,8*dpr);}}
  if(goal){const [sx0,sy0]=to(goal.x,goal.z),dx=sx0-R2,dy=sy0-R2,d=Math.hypot(dx,dy),lim=R2-ir-2,k=d>lim?lim/d:1;
    c.beginPath();c.arc(R2+dx*k,R2+dy*k,ir*(0.8+0.15*Math.sin(G.simT*6)),0,TAU);c.fillStyle=goalCol;c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();}
  for(const f of HOOKS.map)f(c,to,dpr,false);
  const hh=player.car?player.car.h:player.h,a=Math.atan2(Math.cos(hh),Math.sin(hh))+rot;
  c.save();c.translate(R2,R2);c.rotate(a+HPI);c.beginPath();c.moveTo(0,-8*dpr);c.lineTo(6*dpr,7*dpr);c.lineTo(0,4*dpr);c.lineTo(-6*dpr,7*dpr);c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=1.5*dpr;c.strokeStyle='#111';c.stroke();c.restore();
  const [nx,ny]=to(pp.x,pp.z-1000),nd=Math.hypot(nx-R2,ny-R2)||1;
  c.fillStyle='#fff';c.font=`800 ${11*dpr}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('N',R2+(nx-R2)/nd*(R2-9*dpr),R2+(ny-R2)/nd*(R2-9*dpr));
  c.restore();
}
const LABELS=[['市中心',330,232],['中城',150,150],['港口区',650,390],['运河',330,476],['海滨',460,700],['南岸',330,560],['北山',330,30],['西岭',44,330],['东坡',596,250],['灯塔',-14,-52]];
function drawBigMap(){
  const cvs=$('bm'),r=cvs.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);cvs.width=Math.max(2,r.width*dpr|0);cvs.height=Math.max(2,r.height*dpr|0);
  const c=cvs.getContext('2d'),x0=-72,z0=-78,ww=820,wh=820,s=Math.min(cvs.width/ww,cvs.height/wh),ox=(cvs.width-ww*s)/2,oz=(cvs.height-wh*s)/2,to=(x,z)=>[ox+(x-x0)*s,oz+(z-z0)*s];
  Object.assign(BMV,{s:s/dpr,ox:ox/dpr,oz:oz/dpr,x0,z0});
  c.fillStyle='#173b4a';c.fillRect(0,0,cvs.width,cvs.height);
  c.save();c.translate(ox,oz);c.scale(s,s);c.translate(-x0,-z0);c.drawImage(mapImg,-MAPO,-MAPO,MAPW/MAPS,MAPW/MAPS);
  const pp=player.car||player;
  if(MS&&MS.target){const pts=gpsRoute(pp.x,pp.z,MS.target.x,MS.target.z);c.strokeStyle=css(MS.c3);c.lineWidth=5/s*dpr;c.lineJoin='round';c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();}
  c.restore();
  c.font=`700 ${Math.round(14*dpr)}px ${FONT_ZH}`;c.textAlign='center';c.textBaseline='middle';
  for(const [t,x,z] of LABELS){const [sx,sy]=to(x,z);c.lineWidth=4*dpr;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(t,sx,sy);c.fillStyle='#fff';c.fillText(t,sx,sy);}
  const ir=10*dpr,lab=(x,z,ch,fill,name)=>{const [sx,sy]=to(x,z);iconChar(c,sx,sy,ir,ch,fill);if(name){c.font=`600 ${Math.round(12*dpr)}px ${FONT_ZH}`;const rt=sx>cvs.width*0.7;c.textAlign=rt?'right':'left';const tx=rt?sx-ir-4*dpr:sx+ir+4*dpr;c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(name,tx,sy);c.fillStyle='#fff';c.fillText(name,tx,sy);c.textAlign='center';}};
  const sd=storyDef();if(sd&&sd.at)lab(sd.at.x,sd.at.z,'剧','#ffd36a','剧情：'+sd.title);
  if(G.story>=1)for(const st of SITES)lab(st.x,st.z,st.ch,css(st.c3),st.name);
  lab(SAFE.x,SAFE.z,'家','#f4f1ea','安全屋');lab(BAO.x,BAO.z,'修','#7fe0a0','鲍记车行');lab(SITES_POS.repair.x,SITES_POS.repair.z,'修','#7fe0a0','修车厂');
  lab(DROP.x,DROP.z,'仓','#cfd6dd','码头仓库');if(G.story>=1)lab(BLACK.x,BLACK.z,'枪','#ff9a3d','黑市枪店');lab(TVST.x,TVST.z,'台','#e8e8ec','电视台');lab(PSTATION.x,PSTATION.z,'警','#9db8ff','警察局');
  for(const rp of RAMPS){const [sx,sy]=to(rp.x,rp.z);c.fillStyle='#e0b25a';c.beginPath();c.moveTo(sx,sy-6*dpr);c.lineTo(sx+6*dpr,sy+5*dpr);c.lineTo(sx-6*dpr,sy+5*dpr);c.fill();}
  if(MS&&MS.target){const [sx,sy]=to(MS.target.x,MS.target.z);c.beginPath();c.arc(sx,sy,ir*0.9,0,TAU);c.fillStyle=css(MS.c3);c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();}
  if(G.wp&&!(MS&&MS.target)){const pts=gpsRoute(pp.x,pp.z,G.wp.x,G.wp.z);c.save();c.strokeStyle='#c58cff';c.lineWidth=3*dpr;c.lineJoin='round';c.beginPath();pts.forEach((q,i)=>{const [a,b]=to(q[0],q[1]);i?c.lineTo(a,b):c.moveTo(a,b);});c.stroke();c.restore();}
  if(G.wp){const [sx,sy]=to(G.wp.x,G.wp.z);c.fillStyle='#c58cff';c.strokeStyle='#111';c.lineWidth=2*dpr;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-8*dpr,sy-16*dpr);c.arc(sx,sy-18*dpr,8*dpr,PI*0.85,PI*2.15);c.closePath();c.fill();c.stroke();}
  for(const o of cars)if(o.mode==='police'&&o.chase&&!o.dead){const [sx,sy]=to(o.x,o.z);c.beginPath();c.arc(sx,sy,4*dpr,0,TAU);c.fillStyle='#ff3b30';c.fill();}
  for(const f of HOOKS.map)f(c,to,dpr,true);
  const [px,py]=to(pp.x,pp.z),hh=player.car?player.car.h:player.h;c.save();c.translate(px,py);c.rotate(Math.atan2(Math.cos(hh),Math.sin(hh))+HPI);
  c.beginPath();c.moveTo(0,-11*dpr);c.lineTo(8*dpr,9*dpr);c.lineTo(0,5*dpr);c.lineTo(-8*dpr,9*dpr);c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=2*dpr;c.strokeStyle='#111';c.stroke();c.restore();
}
const avCv=$('dlgAv'),callCv=$('callAv');
function updateHUD(dt){
  if(bannerT>0){bannerT-=dt;if(bannerT<=0&&G.state!=='busted'&&G.state!=='downed')$('banner').className='';}
  // dialogue and calls
  if(DLG.callT>0&&DLG.call){show($('call'),true);if(callCv._id!==DLG.call){callCv._id=DLG.call;drawAvatar(callCv,DLG.call);setText($('callN'),CHARS[DLG.call].name+' 来电');}}else show($('call'),false);
  if(DLG.cur){show($('dlg'),true);const ch=CHARS[DLG.cur.who]||CHARS.kehu;if(avCv._id!==DLG.cur.who){avCv._id=DLG.cur.who;drawAvatar(avCv,DLG.cur.who);}
    setText($('dlgN'),ch.name);$('dlgN').style.color=ch.col;DLG.shown=Math.min(DLG.cur.text.length,(DLG.shown||0)+dt*30);setText($('dlgT'),DLG.cur.text.slice(0,Math.ceil(DLG.shown)));}
  else show($('dlg'),false);
  /* portrait phones: a tip waits while someone is talking, so the top of the screen holds at most two boxes */
  {const el=$('tip');if(!el.hidden&&tipHold()){showTip.pend=[el.textContent,5];el.hidden=true;clearTimeout(showTip.t);}else if(showTip.pend&&!tipHold())showTip(...showTip.pend);}
  if(G.state==='title'||G.state==='pause')return;
  shownMoney+=(G.money-shownMoney)*Math.min(1,dt*6);if(Math.abs(G.money-shownMoney)<1)shownMoney=G.money;
  setText($('money'),'$'+fmt(shownMoney));
  const hh=Math.floor(G.hour),mi=Math.floor((G.hour-hh)*12)*5;setText($('clk'),String(hh).padStart(2,'0')+':'+String(mi).padStart(2,'0')+' '+WEATHER_NAMES[G.weather]);
  const lvl=heatLevel(),hb=$('heat').children;for(let i=0;i<5;i++){const on=i<lvl;if(hb[i]._on!==on){hb[i]._on=on;hb[i].className=on?'on':'';}}
  const chasing=lvl>0&&G.seenT<0.5;if($('heat')._c!==chasing){$('heat')._c=chasing;$('heat').className=chasing?'chase':'';}
  setW($('hp').firstElementChild,player.hp/100);show($('ar'),G.armor>0.5);if(G.armor>0.5)setW($('ar').firstElementChild,G.armor/100);
  const anyGun=anyArms();show($('wpn'),anyGun&&(!player.car||!useTouch)); /* combat: shown in the car on keyboards (drive-by) */
  if(anyGun)setText($('wpn'),wpnLabel());
  {const r=$('ret'),L=GUNST.lock,on=!!(L&&armed()&&(player.car||player.state==='foot'));show(r,on); /* combat: also for the drive-by */
    if(on){const m=VP,x=L.ped?L.ped.x:L.car.x,y=L.y,z=L.ped?L.ped.z:L.car.z,cw=m[3]*x+m[7]*y+m[11]*z+m[15];
      if(cw>0.1){const sx=(m[0]*x+m[4]*y+m[8]*z+m[12])/cw,sy=(m[1]*x+m[5]*y+m[9]*z+m[13])/cw;r.style.transform=`translate(${((sx*0.5+0.5)*innerWidth).toFixed(1)}px,${((0.5-sy*0.5)*innerHeight).toFixed(1)}px)`;
        r.classList.toggle('hot',!!(L.ped&&(L.ped.team==='thug'||L.ped.team==='cop'))||!!L.car);}else show(r,false);}}
  const car=player.car,app=$('app'),ic=!!car;if(app._ic!==ic){app._ic=ic;app.classList.toggle('incar',ic);setText($('joyHint'),ic&&G.drive==='pedal'?'左右拖动\n转向':'按住拖动\n移动');}
  show($('chp'),!!car);if(car)setW($('chp').firstElementChild,car.hp/car.hpMax);
  show($('speedo'),!!car);if(car){setText($('spd'),String(Math.round(car.spd*3.6)));setW($('nit').firstElementChild,G.nitro);}
  if(MS){show($('obj'),true);const pp=player.car||player,d=MS.target?Math.hypot(MS.target.x-pp.x,MS.target.z-pp.z):0;
    setText($('objT'),(MS.story?'「'+MS.title+'」':MS.title)+(MS.timed?'  '+Math.ceil(MS.t)+'s':''));setText($('objS'),MS.text+(MS.target&&d>12?' · '+Math.round(d)+'m':''));$('objT').classList.toggle('low',MS.timed&&MS.t<10);}
  else if(G.wp){show($('obj'),true);const pp=player.car||player;setText($('objT'),'标记点');setText($('objS'),Math.round(Math.hypot(G.wp.x-pp.x,G.wp.z-pp.z))+'m · 再点一下地图上的标记可以取消');$('objT').classList.remove('low');}
  else show($('obj'),false);
  const tail=MS&&MS.story&&MS.tailD!=null&&MS.step&&MS.step.t==='tail';show($('mbar'),!!tail);
  if(tail){const s=MS.step,f=clamp((MS.tailD-s.near)/(s.far-s.near),0,1);$('mbarK').style.left=(f*100).toFixed(1)+'%';}
  const live=G.state==='play';show($('bust'),live&&G.bustT>0.05);if(G.bustT>0.05)setW($('bust').querySelector('b'),G.bustT/2.6);
  show($('evade'),live&&lvl>0&&G.evade>0.02);if(lvl>0){setW($('evade').querySelector('b'),G.evade);setText($('evadeT'),G.evadeOut?'已离开搜索范围，保持隐蔽':'离开红色搜索圈');}
  const ca=contextAction(),nc=!car&&player.state==='foot'?nearestCar():null;
  if(useTouch){const pedal=G.drive==='pedal';
    show($('tGas'),!!car&&pedal);show($('tBrk'),!!car&&pedal);show($('tHb'),!!car);show($('tNit'),!!car);show($('tRad'),!!car);show($('tHorn'),!!car);
    show($('tJump'),!car);show($('tSpr'),!car);show($('tPunch'),!car);setText($('tPunch'),atkLabel());$('tPunch').classList.toggle('gun',armed());
    show($('tWpn'),!car&&anyArms());show($('tEnter'),!!car||!!nc);setText($('tEnter'),car?'下车':'上车');
    show($('tAct'),!!ca);if(ca)setText($('tAct'),ca.label);show($('prompt'),false);
  }else{let t='';if(ca)t='E|'+ca.label;else if(nc)t='F|上车';
    show($('prompt'),!!t);if(t){const [k,l]=t.split('|');setText($('pk'),k);setText($('pl'),l);}}
  if(G.showFps)setText($('fps'),Math.round(1/Math.max(1e-3,PERF.avg))+' fps · '+Q.name+(PERF.auto?'(自动)':'')+' · '+cv.width+'×'+cv.height+' '+Math.round(G.rs*100)+'%'+(Q.post?'':' · 无后处理'));
  for(const f of HOOKS.hud)f(dt);
  drawMinimap();
}
// ---- flow ----
function enableTouch(){if(useTouch&&$('app').classList.contains('touch'))return;useTouch=true;$('app').classList.add('touch');if(G.state!=='title')$('touch').hidden=false;}
function setPaused(on){
  if(on&&G.state==='play'){G.state='pause';$('pause').hidden=false;
    const d=storyDef();$('stats').textContent=`剧情：${d?CH_NAMES[d.ch]+' · 「'+d.title+'」':'已通关'} · 完成任务 ${G.stats.missions} · 抢车 ${G.stats.stolen} 次 · 甩掉警察 ${G.stats.escaped} 次 · 飞跃 ${G.stats.jumps} 次 · 最高时速 ${G.stats.top} km/h · 老照片 ${Object.keys(G.photos).length}/${PHOTOS.length}`;
    syncSeg();if(AU.ctx)AU.ctx.suspend().catch(()=>{});}
  else if(!on&&G.state==='pause'){G.state='play';$('pause').hidden=true;if(AU.ctx)AU.ctx.resume().catch(()=>{});}
}
function syncSeg(){
  for(const b of $('qSeg').children)b.classList.toggle('on',+b.dataset.q===G.qi);
  for(const b of $('sSeg').children)b.classList.toggle('on',(b.dataset.s==='1')===G.sound);
  for(const b of $('dSeg').children)b.classList.toggle('on',b.dataset.d===G.drive);
  for(const b of $('fSeg').children)b.classList.toggle('on',(b.dataset.f==='1')===G.showFps);
  $('mVol').value=Math.round(G.music*100);$('cSens').value=Math.round(G.camSens*100);
}
function openMap(){if(G.state!=='play')return;G.state='map';$('bigmap').hidden=false;drawBigMap();}
function closeMap(){$('bigmap').hidden=true;if(G.state==='map')G.state='play';}
function act(k){
  if(G.state!=='play')return;
  if(k==='enter'){if(player.car)exitCar(false);else if(player.state==='foot'){const c=nearestCar();if(c)enterCar(c);}}
  else if(k==='use'){const a=contextAction();if(a)a.fn();else if(DLG.cur)dlgSkip();}
  else if(k==='horn'&&player.car)hornPress();/* cars: honk, or the siren in a police car */
  else if(k==='jump'&&!player.car)playerJump();
  else if(k==='attack'&&!player.car){if(armed())playerShoot();else punch();}
  else if(k==='weapon')cycleWeapon(1);
  else if(k==='cam')cycleCam();
  else if(k==='radio'&&player.car)radioNext();
}
function setupUI(){
  $('go').onclick=startGame;
  for(const id of ['help1','help2'])$(id).onclick=()=>{$('help').hidden=false;};
  $('helpX').onclick=()=>{$('help').hidden=true;};
  $('pz').onclick=()=>setPaused(true);$('resume').onclick=()=>setPaused(false);
  $('home').onclick=()=>{if(G.heat>=1){toast('被警方追捕时不能回安全屋');setPaused(false);return;}if(MS){toast('任务进行中，先完成或放弃任务');setPaused(false);return;}setPaused(false);fadeTo(respawnAtSafe);};
  for(const b of $('qSeg').children)b.onclick=()=>{G.qi=+b.dataset.q;Q=QUAL[G.qi];G.rs=1;PERF.auto=0;save();syncSeg();};
  for(const b of $('sSeg').children)b.onclick=()=>{setSound(b.dataset.s==='1');syncSeg();};
  for(const b of $('dSeg').children)b.onclick=()=>{G.drive=b.dataset.d;save();syncSeg();};
  for(const b of $('fSeg').children)b.onclick=()=>{G.showFps=b.dataset.f==='1';$('fps').hidden=!G.showFps;save();syncSeg();};
  $('mVol').oninput=e=>{G.music=+e.target.value/100;save();};$('cSens').oninput=e=>{G.camSens=+e.target.value/100;save();};
  $('retry').onclick=()=>{$('fail').hidden=true;G.state='play';startStory(true);};
  $('giveup').onclick=()=>{$('fail').hidden=true;G.state='play';callWait=40;};
  $('dlg').addEventListener('pointerdown',e=>{e.stopPropagation();dlgSkip();});
  mm.addEventListener('pointerdown',e=>{e.stopPropagation();openMap();});$('bmX').onclick=closeMap;
  $('bm').addEventListener('pointerdown',e=>{const r=$('bm').getBoundingClientRect();setWaypointAt(e.clientX-r.left,e.clientY-r.top);});
  $('shopX').onclick=closeShop;$('shopFix').onclick=fixCar;$('shopPaint').onclick=paintCar;
  const hold=(id,k)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();btn[k]=true;el.classList.add('on');try{el.setPointerCapture(e.pointerId);}catch(_){}});
    const rel=()=>{btn[k]=false;el.classList.remove('on');};for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,rel);};
  const tap=(id,fn)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn();el.classList.add('on');setTimeout(()=>el.classList.remove('on'),140);});};
  {const el=$('tPunch');el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();btn.fire=true;el.classList.add('on');act('attack');try{el.setPointerCapture(e.pointerId);}catch(_){}});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>{btn.fire=false;el.classList.remove('on');});}
  $('wpn').addEventListener('pointerdown',e=>{e.stopPropagation();act('weapon');});
  hold('tGas','gas');hold('tBrk','brk');hold('tHb','hb');hold('tNit','nit');hold('tSpr','spr');
  tap('tEnter',()=>act('enter'));tap('tJump',()=>act('jump'));tap('tWpn',()=>act('weapon'));tap('tHorn',()=>act('horn'));tap('tAct',()=>act('use'));tap('tCam',()=>act('cam'));tap('tRad',()=>act('radio'));
  const app=$('app'),knob=$('knob'),jb=$('joy');
  app.addEventListener('pointerdown',e=>{
    if(G.state!=='play'||e.target.closest('button,canvas#mm,.modal,#dlg'))return;
    if(e.pointerType==='touch'||e.pointerType==='pen'){enableTouch();
      if(e.clientX<innerWidth*0.45&&joy.id===null){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.vx=joy.vy=0;jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';knob.style.transform='';jb.classList.add('on');$('joyHint').hidden=true;}
      else if(drag.id===null){drag.id=e.pointerId;drag.lx=e.clientX;drag.ly=e.clientY;}}
    else{drag.id=e.pointerId;drag.lx=e.clientX;drag.ly=e.clientY;}
  });
  addEventListener('pointermove',e=>{
    if(e.pointerId===joy.id){let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const pedalCar=player.car&&G.drive==='pedal';if(pedalCar)dy=0;
      const r=Math.hypot(dx,dy),RR=56;if(r>RR){dx*=RR/r;dy*=RR/r;}joy.vx=dx/RR;joy.vy=-dy/RR;knob.style.transform=`translate(${dx}px,${dy}px)`;}
    else if(e.pointerId===drag.id){cam.dx+=e.clientX-drag.lx;cam.dy+=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY;}
  });
  const releaseJoy=()=>{joy.id=null;joy.vx=joy.vy=0;jb.classList.remove('on');};
  const up=e=>{if(e.pointerId===joy.id)releaseJoy();if(e.pointerId===drag.id)drag.id=null;};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  addEventListener('keydown',e=>{
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&G.state!=='title')e.preventDefault();
    if(e.repeat){keys[e.code]=true;return;}keys[e.code]=true;
    if(G.state==='title'){if(e.code==='Enter')startGame();return;}
    if(G.state==='shop'){if(e.code==='Escape'||e.code==='KeyE')closeShop();return;}
    if(e.code==='Escape'||e.code==='KeyP'){if(G.state==='map')closeMap();else if(!$('help').hidden)$('help').hidden=true;else setPaused(G.state==='play');return;}
    if(e.code==='KeyM'){if(G.state==='map')closeMap();else openMap();return;}
    if(e.code==='KeyF')act('enter');else if(e.code==='KeyE'||e.code==='Enter')act('use');else if(e.code==='KeyH')act('horn');
    else if(e.code==='Space'&&!player.car)act('jump');else if(e.code==='KeyQ')act('attack');else if(e.code==='Tab')act('weapon');else if(e.code==='KeyC')act('cam');else if(e.code==='KeyR')act('radio');
  });
  addEventListener('keyup',e=>{keys[e.code]=false;});
  addEventListener('blur',()=>{releaseJoy();for(const k in keys)keys[k]=false;for(const k in btn)btn[k]=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='play')setPaused(true);});
  const portrait=()=>{$('rot').hidden=!(IS_TOUCH&&innerHeight>innerWidth);};portrait();addEventListener('resize',portrait);
  $('fps').hidden=!G.showFps;
  const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Big+Shoulders+Stencil+Display:wght@700;800&family=ZCOOL+QingKe+HuangYou&display=swap';document.head.appendChild(fl);
}
