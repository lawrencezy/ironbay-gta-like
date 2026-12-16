// ================= 产业: six businesses for sale around the city; buy one and it earns money every in-game day, collected on a visit =================
// Each place has its name sign on an existing shopfront (gold frame once it is yours), a 旺铺出售 board on a post at the kerb
// (a waving flag once it is yours), and a 售 / 产 icon on the minimap and the big map. Buying and 收租 go through the context
// button (touch pill / E); the purchase is confirmed on the shop modal (#shop). Income accrues with play time (HOUR_SEC per
// hour), up to two days' worth per place. Perks: 浪花洗车行 repairs your car for free; 望海天台公寓 is a second safehouse
// (save and rest there; after being downed or busted you wake at the nearer of the two homes). All six: a one-time bonus.
// Phone: a 产业 page (nav button) and rows in 去哪玩. State in kv('props').
const PROP_DEFS=[
  {id:'stall',name:'榕树头夜市档',kind:'夜市档口',bi:5,bj:9,yaw:-HPI,price:3000,inc:1000,bg:'#c8202a',fg:'#fff3c4',area:'南岸',desc:'一排小吃档口，按晚收摊位费'},
  {id:'apt',name:'望海天台公寓',kind:'天台公寓',bi:9,bj:11,yaw:0,price:4500,inc:1200,bg:'#f2efe6',fg:'#1d4fa3',area:'海滨',desc:'楼顶加建的小屋，空房间租出去',
    perk:'第二个安全屋：可以在这儿存档回血；倒下或被抓之后，会在离得近的那个家醒来',perkShort:'第二个安全屋'},
  {id:'wash',name:'浪花洗车行',kind:'洗车行',bi:2,bj:2,yaw:0,price:5000,inc:1500,bg:'#1f78c8',fg:'#ffffff',area:'中城',desc:'街坊的车都开来这儿洗',
    perk:'自家店：开车过来免费修车、补满氮气',perkShort:'开车来免费修车'},
  {id:'pawn',name:'鸿记当铺',kind:'当铺',bi:7,bj:1,yaw:0,price:6500,inc:2100,bg:'#4a1810',fg:'#f2c230',area:'北山',desc:'收旧货，也收消息，不问来路'},
  {id:'ktv',name:'海潮卡拉OK',kind:'卡拉OK',bi:7,bj:6,yaw:0,price:8000,inc:2600,bg:'#160a24',fg:'#ff4fd8',area:'市中心',desc:'夜里最热闹的包厢，一直唱到天亮'},
  {id:'dock',name:'七号货仓',kind:'码头货仓',bi:11,bj:7,yaw:-HPI,price:10000,inc:3200,bg:'#2c3a48',fg:'#ffd000',area:'港口区',desc:'租给船公司堆货，箱子里装什么不归你管'}];
const PROP_BONUS=8000,PROP_DAYS=2; // income waits in the shop for up to two in-game days
const PROP={own:{},bank:{},full:{},earned:0,bonus:0,hint:0,saveT:0,hintT:0,last:null,modal:null};
{const s=kv('props');if(s&&typeof s==='object'){
  if(s.own&&typeof s.own==='object')for(const k in s.own)if(s.own[k])PROP.own[k]=1;
  if(s.bank&&typeof s.bank==='object')for(const k in s.bank)if(typeof s.bank[k]==='number'&&isFinite(s.bank[k]))PROP.bank[k]=Math.max(0,s.bank[k]);
  if(s.full&&typeof s.full==='object')for(const k in s.full)if(s.full[k])PROP.full[k]=1;
  for(const f of ['earned','bonus','hint'])if(typeof s[f]==='number'&&isFinite(s[f]))PROP[f]=Math.max(0,Math.floor(s[f]));}}
const propSave=()=>{const b={};for(const k in PROP.bank)b[k]=Math.round(PROP.bank[k]*100)/100;kvSet('props',{own:PROP.own,bank:b,full:PROP.full,earned:PROP.earned,bonus:PROP.bonus,hint:PROP.hint});};
const propCap=S=>S.inc*PROP_DAYS;
const propN=S=>Math.floor(PROP.bank[S.id]||0);

// ---- the places: a shopfront of a building in block (bi,bj) facing yaw (the dock: the west wall of genDocks' warehouse) ----
function propPlace(D){
  const b=BLK[D.bi]&&BLK[D.bi][D.bj];if(!b)return null;const faces=[];
  if(D.bi===N-1)faces.push({nx:-1,nz:0,yaw:-HPI,wall:b.ix0+1.5,a0:b.iz0+1.5,a1:(b.iz0+b.iz1)/2-1});
  else for(const B of BLDS){if(Math.floor((B.x0+B.x1)/2/P)!==D.bi||Math.floor((B.z0+B.z1)/2/P)!==D.bj)continue;
    for(const F of streetFaces(B))if(Math.abs(angDiff(F.yaw,D.yaw))<0.1&&F.a1-F.a0>=8)faces.push(F);}
  faces.sort((p,q)=>(q.a1-q.a0)-(p.a1-p.a0));
  for(const F of faces){
    // pavement depth from the wall to the kerb
    const kerb=F.nx<0?F.wall-(D.bi*P+R/2):F.nx>0?(D.bi+1)*P-R/2-F.wall:F.nz<0?F.wall-(D.bj*P+R/2):(D.bj+1)*P-R/2-F.wall;
    const pOut=clamp(kerb-0.7,1.6,4.5),mid=(F.a0+F.a1)/2,half=(F.a1-F.a0)/2;
    for(let o=0;o<half-3;o+=0.5)for(const s of o?[1,-1]:[1]){const a=mid+o*s;
      const [fx,fz]=onFace(F,a,2.2),[px,pz]=onFace(F,a+1.6,pOut);
      if(pointBlocked(fx,fz,0.6)||!keepClear(fx,fz)||pointBlocked(px,pz,0.3))continue;
      const S=Object.assign({},D,{F,a,fx,fz,px,pz,c3:C3(parseInt(D.bg.slice(1),16)),tx:F.nx?0:1,tz:F.nx?1:0});
      S.cell=addSignCell('prop_'+D.id,D.name,D.bg,D.fg);
      // the name sign over the shopfront (centred on the wall, over the old shop sign there: shopSign() in 20_world.js),
      // in a frame that turns gold when the place is yours; a warm strip of light under it
      const am=mid,w=Math.min(7.5,(F.a1-F.a0)-1.5),h=w/4.2,y=3.7,[sx,sz]=onFace(F,am,0.26),[bx,bz]=onFace(F,am,0.2),[lx,lz]=onFace(F,am,0.34);
      S.frame=[bx,y,bz,F.yaw,w+0.4,h+0.34,0.08,0,0.16,0.17,0.19,M.PLAIN];
      S.list=[S.frame,[sx,y,sz,F.yaw,w,h,0.12,0,0.16,0.16,0.18,M.SIGN,0,S.cell],[lx,y-h/2-0.12,lz,F.yaw,w*0.9,0.06,0.1,0,1,0.86,0.6,M.EMIS]];
      xbox(S.list,sx,sz,w/2+1);
      return S;}}
  return null;
}
const PLACES=[];for(const D of PROP_DEFS){const S=propPlace(D);if(S)PLACES.push(S);}
const PROP_SALE=addSignCell('prop_sale','旺铺出售','#d8262c','#ffffff');
for(const k in PROP.own)if(!PLACES.some(S=>S.id===k))delete PROP.own[k];
for(const S of PLACES)if(PROP.bank[S.id]>propCap(S))PROP.bank[S.id]=propCap(S);
const propById=id=>PLACES.find(S=>S.id===id);
const propOwned=()=>PLACES.filter(S=>PROP.own[S.id]).length;
function propPaint(S){const f=S.frame;if(PROP.own[S.id]){f[8]=0.95;f[9]=0.72;f[10]=0.18;}else{f[8]=0.16;f[9]=0.17;f[10]=0.19;}}
for(const S of PLACES)propPaint(S);

// ---- buying (on the shop modal), collecting, the perks ----
function propCtx(pp){
  if(MS||G.story<1)return null;const inCar=!!player.car;let S=null,bd=1e9;
  for(const s of PLACES){const d=Math.hypot(pp.x-s.fx,pp.z-s.fz);if(d<(inCar?8:3.6)&&d<bd){bd=d;S=s;}}
  if(!S)return null;const n=propN(S);
  if(!PROP.own[S.id])return {label:'旺铺出售 · '+S.name+' $'+fmt(S.price),fn:()=>openProp(S)};
  if(S.id==='wash'&&inCar){const c=player.car,hurt=c.hp<c.hpMax-1||G.nitro<0.98;if(!hurt&&n<1)return null;
    return {label:n>=1?'收租 $'+fmt(n)+(hurt?' · 免费修车':''):'免费修车',fn:()=>{if(propN(S)>=1)propCollect(S);if(hurt)propFix();}};}
  if(S.id==='apt'&&!inCar)return {label:n>=1?'收租 $'+fmt(n)+' · 存档休息':'存档并休息',fn:()=>{if(propN(S)>=1)propCollect(S);propRest();}};
  if(n>=1)return {label:'收租 $'+fmt(n),fn:()=>propCollect(S)};
  return null;
}
function propCollect(S){const n=propN(S);if(!PROP.own[S.id]||n<1)return;
  PROP.bank[S.id]-=n;G.money+=n;PROP.earned+=n;PROP.full[S.id]=0;toast(S.name+' 收租 +$'+fmt(n),'y');sfx('coin');save();propSave();}
function propRest(){save();player.hp=100;toast('已存档，体力已恢复','y');sfx('coin');}
function propFix(){const c=player.car;if(!c)return;c.hp=c.hpMax;c.burnT=0;G.nitro=1;toast('自家洗车行：洗干净、修好了，氮气也加满了','y');sfx('ok');}
function openProp(S){
  if(G.state!=='play'||!S||PROP.own[S.id])return;
  if(heatLevel()>0){toast('被警察盯着，没人敢跟你谈生意——先甩掉警察','r');sfx('fail');return;}
  G.state='shop';PROP.modal=S;if(player.car){player.car.gas=0;player.car.nitroOn=false;}
  $('shopT').textContent='旺铺出售 · '+S.name;$('shopM').textContent=S.area+' · '+S.kind+' · 现金 $'+fmt(G.money);
  $('shopPaint').hidden=true;$('shopFix').hidden=true;$('shopX').textContent='再想想';
  const box=$('shopList');box.textContent='';
  const row=(t,s,btn)=>{const r=document.createElement('div');r.className='opt';const i=document.createElement('span');i.innerHTML='<b></b><small></small>';
    i.firstChild.textContent=t;i.lastChild.textContent=s;r.appendChild(i);if(btn)r.appendChild(btn);box.appendChild(r);};
  row(S.desc,'每天进账 $'+fmt(S.inc)+'（游戏里一天约 10 分钟）· 钱攒在店里，最多攒 $'+fmt(propCap(S))+'，回来「收租」');
  if(S.perk)row('附送好处',S.perk);
  const ok=G.money>=S.price,b=document.createElement('button');b.className='btn'+(ok?'':' o');b.id='propBuy';
  b.textContent=ok?'买下 $'+fmt(S.price):'还差 $'+fmt(S.price-G.money);b.disabled=!ok;b.onclick=()=>propBuy(S);
  row('售价 $'+fmt(S.price),'大约玩 '+Math.round(S.price/S.inc*24*HOUR_SEC/60)+' 分钟回本'+(useTouch?'':' · Enter 买下，E 离开'),b);
  $('shop').hidden=false;if(ok&&!useTouch)try{b.focus();}catch(e){}
}
function propBuy(S){
  if(!S||PROP.own[S.id]||G.money<S.price)return;
  G.money-=S.price;PROP.own[S.id]=1;PROP.bank[S.id]=0;PROP.full[S.id]=0;propPaint(S);closeShop();
  banner('买下了 '+S.name,'每天进账 $'+fmt(S.inc)+(S.perkShort?' · '+S.perkShort:'')+' · 钱攒在店里，记得回来收租');sfx('coin');
  if(!PROP.bonus&&propOwned()>=PLACES.length){PROP.bonus=1;G.money+=PROP_BONUS;
    setTimeout(()=>{banner('半条街都认得你了','六处产业全部到手 · 奖励 $'+fmt(PROP_BONUS));sfx('ok');},3400);}
  save();propSave();
}
// the apartment as a second home: after being downed or busted, wake at whichever home is nearer to where it happened
{const _resp=respawnAtSafe;
  respawnAtSafe=function(){const st=G.state,L=PROP.last;_resp();
    const A=propById('apt');if(!A||!PROP.own.apt||(st!=='busted'&&st!=='downed')||!L)return;
    if(Math.hypot(L.x-A.fx,L.z-A.fz)>=Math.hypot(L.x-SAFE.x,L.z-SAFE.z))return;
    player.x=A.fx;player.z=A.fz;player.y=ground(player.x,player.z);player.h=A.F.yaw;cam.yaw=A.F.yaw-0.35;
    setTimeout(()=>toast('在望海天台公寓醒来','y'),500);};}

// ---- per frame: income, the cap reminder, the first hint ----
function propStep(dt){
  const pp=player.car||player;PROP.last={x:pp.x,z:pp.z};const day=24*HOUR_SEC;let any=false;
  for(const S of PLACES){if(!PROP.own[S.id])continue;any=true;const cap=propCap(S),b=PROP.bank[S.id]||0;
    PROP.bank[S.id]=Math.min(cap,b+S.inc*dt/day);
    if(PROP.bank[S.id]>=cap&&!PROP.full[S.id]){PROP.full[S.id]=1;propSave();if(!MS)toast(S.name+' 的钱攒满了（$'+fmt(cap)+'），去收租吧','y');}}
  PROP.saveT+=dt;if(any&&PROP.saveT>15){PROP.saveT=0;propSave();}
  if(!PROP.hint&&G.story>=1&&!MS&&heatLevel()===0){PROP.hintT+=dt;if(PROP.hintT>25){PROP.hint=1;propSave();
    toast('城里有六处旺铺出售（地图上的红色「售」）：买下来天天有进账','y');}}
}
const PROP_GOLD=[1,0.78,0.22],PROP_GREEN=[0.24,0.86,0.52];
function propDraw(){
  if(G.state==='title'||G.story<1)return;const t=G.simT;
  for(const S of PLACES){const dx=S.px-cam.x,dz=S.pz-cam.z;if(dx*dx+dz*dz>130*130||!sphereIn(FR,S.px,2,S.pz,3))continue;
    const own=PROP.own[S.id],y0=ground(S.px,S.pz);
    if(!own){
      // the 旺铺出售 board on its post, a gold diamond turning over it
      BO.push(S.px,y0+1.1,S.pz,S.F.yaw,0.09,2.2,0.09,0,0.55,0.57,0.6,M.PLAIN);
      BO.push(S.px,y0+2.05,S.pz,S.F.yaw,1.9,0.5,0.07,0,0.16,0.16,0.18,M.SIGN,0,PROP_SALE);
      const yy=y0+2.95+Math.sin(t*2.2+S.px)*0.15;BO.push(S.px,yy,S.pz,t*1.6,0.42,0.42,0.42,0.785,...PROP_GOLD,M.EMIS);
      BG.push(S.px,yy,S.pz,0,1.6,1.6,1.6,0,0.4,0.3,0.08,M.GLOW);
    }else{
      // a flag in the shop's colours on a taller pole; a green diamond at the door while there is money to collect
      BO.push(S.px,y0+1.8,S.pz,S.F.yaw,0.08,3.6,0.08,0,0.85,0.85,0.88,M.PLAIN);BO.push(S.px,y0+3.65,S.pz,0,0.16,0.16,0.16,0,...PROP_GOLD,M.EMIS);
      const w=Math.sin(t*3.1+S.px)*0.22,fx=S.px+S.tx*0.62,fz=S.pz+S.tz*0.62;
      BO.push(fx,y0+3.2,fz,S.F.yaw+w,1.15,0.7,0.04,0,...S.c3,M.PLAIN);BO.push(fx,y0+3.2,fz,S.F.yaw+w,1.17,0.18,0.05,0,...PROP_GOLD,M.PLAIN);
      if(propN(S)>=100&&!MS){const yy=y0+2.3+Math.sin(t*2.6+S.fx)*0.14;BO.push(S.fx,yy,S.fz,t*1.8,0.4,0.4,0.4,0.785,...PROP_GREEN,M.EMIS);
        BG.push(S.fx,yy,S.fz,0,1.5,1.5,1.5,0,0.08,0.34,0.2,M.GLOW);}}}
}
function propMap(c,to,dpr,big){
  if(G.state==='title'||G.story<1)return;const R2=c.canvas.width/2,ir=(big?9:6)*dpr,wide=c.canvas.width/dpr>450,k=0.5+0.5*Math.sin(G.simT*5);
  for(const S of PLACES){const [sx,sy]=to(S.fx,S.fz);if(!big&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)continue;
    const own=PROP.own[S.id],n=propN(S);
    if(own&&n>=propCap(S)*0.5){c.beginPath();c.arc(sx,sy,ir*(1.25+0.3*k),0,TAU);c.lineWidth=2*dpr;c.strokeStyle=`rgba(61,220,132,${(0.4+0.5*k).toFixed(2)})`;c.stroke();}
    iconChar(c,sx,sy,ir,own?(S.id==='apt'?'家':'产'):'售',own?'#ffd23f':'#ff5a4a',own?'#111':'#fff');
    if(big&&wide){const tx=own?S.name+(n>=1?' · 待收 $'+fmt(n):''):S.name+' · 出售 $'+fmt(S.price),rt=sx>c.canvas.width*0.8;
      c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign=rt?'right':'left';c.textBaseline='middle';const x=rt?sx-ir-3*dpr:sx+ir+3*dpr;
      c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(tx,x,sy);c.fillStyle=own?'#ffe08a':'#fff';c.fillText(tx,x,sy);c.textAlign='center';}}
}
// the shop modal is shared: put its own close button's words back once ours is closed
function propHud(){if(PROP.modal&&$('shop').hidden){PROP.modal=null;$('shopX').textContent='开走';}}
HOOKS.step.push(propStep);HOOKS.ctx.push(propCtx);HOOKS.draw.push(propDraw);HOOKS.map.push(propMap);HOOKS.hud.push(propHud);

// ---- phone: a 产业 page, and the places in 去哪玩 ----
function phProp(L){
  const lock=G.story<1?'完成第一个剧情任务后开放':null,go=S=>lock?null:()=>{G.wp={x:S.fx,z:S.fz};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');};
  L.appendChild(el('div','phN',lock||'买下的产业每天都有进账（游戏里一天约 10 分钟）。钱攒在店里，最多攒两天，记得回去收租。'));
  const own=propOwned(),wait=PLACES.reduce((s,S)=>s+(PROP.own[S.id]?propN(S):0),0);
  L.appendChild(el('div','phH','我的产业 '+own+'/'+PLACES.length));
  phRow(L,'待收 $'+fmt(wait)+' · 累计收租 $'+fmt(PROP.earned),PROP.bonus?'六处全部到手，奖励已领':'六处全部买下再奖 $'+fmt(PROP_BONUS));
  for(const S of PLACES.slice().sort((a,b)=>a.price-b.price)){const n=propN(S);
    if(PROP.own[S.id])phRow(L,S.name+' · '+S.area,'待收 $'+fmt(n)+' / $'+fmt(propCap(S))+' · 每天 $'+fmt(S.inc)+(S.perkShort?' · '+S.perkShort:''),'导航',go(S));
    else phRow(L,S.name+' · 出售中',S.kind+' · 售价 $'+fmt(S.price)+' · 每天 $'+fmt(S.inc)+(S.perkShort?' · '+S.perkShort:''),'导航',go(S),!!lock);}
}
{const nb=document.createElement('button');nb.dataset.t='prop';nb.textContent='产业';const nav=PHONE.querySelector('.phNav');nav.insertBefore(nb,$('phX'));nb.onclick=()=>phoneTab('prop');
  const _tab=phoneTab;phoneTab=function(t){if(t!=='prop')return _tab(t);
    PH.tab=t;for(const b of PHONE.querySelectorAll('.phNav button[data-t]'))b.classList.toggle('on',b.dataset.t===t);
    const hh=Math.floor(G.hour),mi=Math.floor((G.hour-hh)*60);$('phT').textContent=String(hh).padStart(2,'0')+':'+String(mi).padStart(2,'0');$('phM').textContent='$'+fmt(G.money);
    const L=$('phL');L.textContent='';L.scrollTop=0;phProp(L);};
  const _go=phGo;phGo=function(L){_go(L);const lock=G.story<1?'完成第一个剧情任务后开放':null;
    L.appendChild(el('div','phH','产业（'+propOwned()+'/'+PLACES.length+'）'));
    for(const S of PLACES.slice().sort((a,b)=>a.price-b.price))phRow(L,S.name+' · '+S.area,lock||(PROP.own[S.id]?'你的'+S.kind+' · 待收 $'+fmt(propN(S)):'出售中 · $'+fmt(S.price)+' · 每天 $'+fmt(S.inc)),'导航',
      lock?null:()=>{G.wp={x:S.fx,z:S.fz};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');},!!lock);};}
HOOKS.ib.phoneTab=phoneTab;
HOOKS.ib.prop={PROP,PLACES,propCtx,propBuy,propCollect,openProp,propStep,propSave,propById,respawn:()=>respawnAtSafe()};
