// ================= 服装店: two clothes shops; try tops, trousers, hats, shoes and sunglasses on the player, buy and wear them; a whole new look shakes off a low wanted level =================
// 潮衣社 (市中心) and 阿芬时装 (中城): a shopfront with its sign, an awning, a glass door, shop windows and two mannequins in
// the store's outfits, a 衣 icon on the minimap and the big map, rows in the phone's 去哪玩. On foot at the door: 进店
// (touch pill / E). Inside (G.state 'wear', the world stands still) the camera turns round to face the player in the
// doorway and a panel lists 套装 / 上衣 / 裤子 / 帽子 / 鞋子 / 墨镜, 6–10 colourways each ($100–$1,500): a tap tries it on,
// 买下并穿上 buys every new piece tried on (a whole 套装 is 20% off), 离开 keeps what you own and drops the rest.
// The player's look is the ped's own colours (35_people.js); hats other than caps, sunglasses and a few top details
// (tie, hood, hi-vis bands, track stripes) are drawn through p.dress, called from drawPed.
// Wanted (1–2 stars) and out of the police's sight: walk in, change top + trousers + hat or sunglasses, walk out and stay
// unseen for a few seconds: the police lose you (like the respray, but on foot). 3+ stars: the clothes don't fool anyone.
// State in kv('wear'): pieces owned, what is worn, the hint, how many times a change of clothes lost the police.
const WEAR_SLOTS=[{k:'top',n:'上衣'},{k:'pants',n:'裤子'},{k:'hat',n:'帽子'},{k:'shoe',n:'鞋子'},{k:'gls',n:'墨镜'}];
const WEAR_ITEMS={
  top:[{id:'t0',n:'红夹克（原装）',p:0,jk:0xd9482b,sh:0xd9482b},
    {id:'t1',n:'白色T恤',p:100,sh:0xf0efe9},{id:'t2',n:'黑色T恤',p:120,sh:0x1c1d21},
    {id:'t3',n:'橙色花衬衫',p:260,sh:0xe8762c,x:'flower'},{id:'t4',n:'灰色连帽衫',p:320,sh:0x878c93,x:'hood'},
    {id:'t5',n:'牛仔外套',p:480,jk:0x3d5f8f,sh:0xf0efe9},{id:'t6',n:'红色运动外套',p:600,jk:0xc8202a,sh:0xf0efe9,x:'track'},
    {id:'t7',n:'荧光工装外套',p:400,jk:0xff8a1a,sh:0x6f747a,x:'vis'},{id:'t8',n:'黑色皮夹克',p:900,jk:0x16161a,sh:0x8a2323},
    {id:'t9',n:'藏青西装',p:1500,jk:0x1f2a44,sh:0xf3f2ee,x:'tie'}],
  pants:[{id:'p0',n:'深灰长裤（原装）',p:0,c:0x2a2f38},{id:'p1',n:'水洗牛仔裤',p:150,c:0x3b5b8c},{id:'p2',n:'黑色修身裤',p:220,c:0x121316},
    {id:'p3',n:'卡其裤',p:180,c:0xc2ad82},{id:'p4',n:'灰色运动裤',p:160,c:0x8c9096},{id:'p5',n:'军绿工装裤',p:260,c:0x56603c},
    {id:'p6',n:'白色休闲裤',p:320,c:0xeceadf},{id:'p7',n:'酒红灯芯绒',p:450,c:0x6e1f2a},{id:'p8',n:'藏青西裤',p:600,c:0x1f2a44}],
  hat:[{id:'h0',n:'不戴帽子',p:0,h:''},{id:'h1',n:'红色棒球帽',p:100,h:'cap',c:0xd9483b},{id:'h2',n:'黑色棒球帽',p:120,h:'cap',c:0x141414},
    {id:'h3',n:'白色棒球帽',p:150,h:'cap',c:0xf0f0f0},{id:'h4',n:'毛线帽',p:180,h:'beanie',c:0x3a3f47},{id:'h5',n:'渔夫帽',p:240,h:'bucket',c:0xc9b78f},
    {id:'h6',n:'黄色安全帽',p:300,h:'hard',c:0xf2c230},{id:'h7',n:'红色毛线帽',p:200,h:'beanie',c:0xb3262c},{id:'h8',n:'绅士礼帽',p:1200,h:'fedora',c:0x1a1a1d,c2:0x8a1f1f}],
  shoe:[{id:'s0',n:'白球鞋（原装）',p:0,c:0xf0f0f0},{id:'s1',n:'黑色帆布鞋',p:100,c:0x1a1a1a},{id:'s2',n:'红色跑鞋',p:260,c:0xd8302a},
    {id:'s3',n:'荧光绿跑鞋',p:300,c:0x7be04a},{id:'s4',n:'棕色工装靴',p:380,c:0x5a3a22},{id:'s5',n:'黑色皮鞋',p:700,c:0x0e0e10},{id:'s6',n:'金色限量款',p:1500,c:0xd9b44a}],
  gls:[{id:'g0',n:'不戴墨镜',p:0,g:0},{id:'g1',n:'黑框墨镜',p:120,g:1,f:0x111113,l:0x16171b},{id:'g2',n:'飞行员墨镜',p:480,g:2,f:0xd4af37,l:0x4a3524},
    {id:'g3',n:'蓝色反光镜',p:350,g:1,f:0x22252b,l:0x2f7fd8},{id:'g4',n:'圆框复古',p:220,g:3,f:0x6b4a2b,l:0x2a2220},
    {id:'g5',n:'白框潮镜',p:260,g:1,f:0xf2f2f2,l:0x1b1c20},{id:'g6',n:'红色运动镜',p:300,g:4,f:0xd8302a,l:0xff9a2a}]};
const WEAR_SETS=[{id:'suit',n:'西装',d:'藏青西装 · 西裤 · 皮鞋 · 黑框墨镜',on:{top:'t9',pants:'p8',hat:'h0',shoe:'s5',gls:'g1'}},
  {id:'sport',n:'运动服',d:'运动外套 · 运动裤 · 白帽 · 绿跑鞋 · 运动镜',on:{top:'t6',pants:'p4',hat:'h3',shoe:'s3',gls:'g6'}},
  {id:'work',n:'工装',d:'荧光外套 · 工装裤 · 安全帽 · 工装靴',on:{top:'t7',pants:'p5',hat:'h6',shoe:'s4',gls:'g0'}},
  {id:'home',n:'原装',d:'回城时那身：红夹克 · 深灰裤 · 白球鞋',on:{top:'t0',pants:'p0',hat:'h0',shoe:'s0',gls:'g0'}}];
const WEAR_DEF={top:'t0',pants:'p0',hat:'h0',shoe:'s0',gls:'g0'},WEAR_SET_OFF=0.8,WEAR_DIS=3.5;
const wearItem=(k,id)=>WEAR_ITEMS[k].find(i=>i.id===id)||WEAR_ITEMS[k][0];
for(const k in WEAR_ITEMS)for(const it of WEAR_ITEMS[k]){it.k=k;
  for(const f of ['jk','sh','c','c2','f','l'])if(it[f]!=null)it[f+'3']=C3(it[f]);}
const WEAR={openT:-1e9,own:{},on:{...WEAR_DEF},look:null,tab:'set',shop:null,enter:null,dis:null,tip:0,n:0,spent:0,hintT:0,anim:0,saveT:0};
for(const k in WEAR_DEF)WEAR.own[WEAR_DEF[k]]=1;
{const s=kv('wear');if(s&&typeof s==='object'){
  if(Array.isArray(s.own))for(const id of s.own)if(typeof id==='string'&&WEAR_SLOTS.some(S=>WEAR_ITEMS[S.k].some(i=>i.id===id)))WEAR.own[id]=1;
  if(s.on&&typeof s.on==='object')for(const S of WEAR_SLOTS){const id=s.on[S.k];if(typeof id==='string'&&WEAR.own[id]&&WEAR_ITEMS[S.k].some(i=>i.id===id))WEAR.on[S.k]=id;}
  for(const f of ['tip','n','spent'])if(typeof s[f]==='number'&&isFinite(s[f]))WEAR[f]=Math.max(0,Math.floor(s[f]));}}
const wearSave=()=>kvSet('wear',{own:Object.keys(WEAR.own),on:WEAR.on,tip:WEAR.tip,n:WEAR.n,spent:WEAR.spent});

// ---- dressing a ped (the player, a mannequin) in a look: colours on the ped, the rest drawn by p.dress (drawPed) ----
const WEAR_SILVER=C3(0xd9dde2),WEAR_TIE=C3(0xa8202a),WEAR_W=C3(0xf4f4f0),WEAR_FL=C3(0xffe066),WEAR_FL2=C3(0x2aa36b);
function wearApply(p,on){
  const t=wearItem('top',on.top),pa=wearItem('pants',on.pants),h=wearItem('hat',on.hat),s=wearItem('shoe',on.shoe),g=wearItem('gls',on.gls);
  p.shirt=t.sh3;p.jk=t.jk3||null;p.tee=true;p.pants=pa.c3;p.shoe=s.c3;p.skirt=false;
  if(h.h==='cap'){p.hs=4;p.cap=h.c3;}else if(h.h){p.hs=3;}else p.hs=p.hs0??0;
  p.wearX={x:t.x||'',top:t,hat:h.h==='cap'?null:h.h?h:null,gls:g.g?g:null};p.dress=wearDress;
}
// called from drawPed with its own part() (body space) and head() (head space, the face looks along +z)
function wearDress(p,head,part){
  const W=p.wearX;if(!W)return;const T=W.top;
  if(W.x==='tie'){part(0,1.22,0.15,0.07,0.38,0.02,WEAR_TIE,0);part(0,1.42,0.152,0.09,0.07,0.03,WEAR_TIE,0);
    for(const s of [-1,1])part(0.07*s,1.36,0.146,0.07,0.2,0.012,T.sh3,0);}
  else if(W.x==='hood'){part(0,1.47,-0.17,0.34,0.17,0.12,T.sh3,0);for(const s of [-1,1])part(0.05*s,1.33,0.146,0.02,0.16,0.012,WEAR_W,0);
    part(0,1.0,0.146,0.3,0.14,0.012,mulC(T.sh3,0.82),0);}
  else if(W.x==='vis'){for(const y of [1.0,1.22])part(0,y,0,0.515,0.05,0.295,WEAR_SILVER,0);for(const s of [-1,1])part(0.13*s,1.2,0.146,0.05,0.5,0.012,WEAR_SILVER,0);}
  else if(W.x==='track'){part(0,1.17,0.146,0.03,0.6,0.012,WEAR_W,0);for(const s of [-1,1])part(0.253*s,1.17,0,0.012,0.62,0.08,WEAR_W,0);}
  else if(W.x==='flower'){for(const [x,y,z,c] of [[-0.14,1.32,1,WEAR_FL],[0.1,1.24,1,WEAR_FL2],[-0.05,1.06,1,WEAR_FL],[0.15,0.98,1,WEAR_FL],[0.12,1.38,-1,WEAR_FL2],[-0.1,1.12,-1,WEAR_FL],[0.04,0.96,-1,WEAR_FL2]])
    part(x,y,0.142*z,0.07,0.07,0.012,c,0);}
  const H=W.hat;
  if(H){const c=H.c3;
    if(H.h==='beanie'){head(0,0.13,-0.01,0.31,0.16,0.31,c);head(0,0.22,-0.01,0.22,0.05,0.22,c);head(0,0.07,0,0.32,0.06,0.33,mulC(c,0.78));}
    else if(H.h==='bucket'){head(0,0.18,-0.01,0.29,0.12,0.3,c);head(0,0.12,0,0.46,0.025,0.47,mulC(c,0.9));}
    else if(H.h==='fedora'){head(0,0.24,-0.01,0.26,0.15,0.27,c);head(0,0.18,-0.01,0.275,0.04,0.285,H.c23||WEAR_TIE);head(0,0.155,0,0.46,0.025,0.46,c);}
    else if(H.h==='hard'){head(0,0.17,0,0.33,0.15,0.34,c);head(0,0.255,0,0.06,0.03,0.3,mulC(c,0.85));head(0,0.1,0.05,0.37,0.025,0.44,c);}}
  const Gl=W.gls;
  if(Gl){const f=Gl.f3,l=Gl.l3,g=Gl.g,lw=g===3?0.085:g===4?0.12:0.1,lh=g===2?0.08:g===3?0.075:g===4?0.055:0.065,ly=g===2?0.025:0.03;
    if(g===4)head(0,ly,0.146,0.27,lh,0.02,l);else for(const s of [-1,1])head(0.066*s,ly,0.146,lw,lh,0.02,l);
    head(0,ly+lh/2,0.15,g===2?0.25:0.27,g===2?0.014:0.022,0.016,f);if(g!==4)head(0,ly+0.01,0.15,0.04,0.016,0.016,f);
    for(const s of [-1,1])head(0.142*s,ly+0.02,0.06,0.016,0.018,0.17,f);}
}
player.hs0=player.hs;wearApply(player,WEAR.on);
// a moto rider is drawn through one shared object that copies the rider's fields: don't let the player's clothes stay on it
{const _dr=drawRider;drawRider=function(c,who){_dr(c,who);RIDER.dress=null;RIDER.wearX=null;};}

// ---- the two shops: a shopfront on a building in block (bi,bj) facing yaw ----
const WEAR_DEFS=[
  {id:'chao',name:'潮衣社',bi:5,bj:3,yaw:0,bg:'#16151c',fg:'#ff5fa2',awn:0xd8337a,area:'市中心',desc:'潮牌和西装，什么场合都有一身',mann:['suit','sport']},
  {id:'afen',name:'阿芬时装',bi:3,bj:7,yaw:0,bg:'#7a1f1f',fg:'#ffe7a8',awn:0x2f8a5a,area:'中城',desc:'街坊老店，工装运动装，便宜耐穿',mann:['work','sport']}];
function wearPlace(D){
  const faces=[];
  for(const B of BLDS){if(Math.floor((B.x0+B.x1)/2/P)!==D.bi||Math.floor((B.z0+B.z1)/2/P)!==D.bj)continue;
    for(const F of streetFaces(B))if(Math.abs(angDiff(F.yaw,D.yaw))<0.1&&F.a1-F.a0>=9)faces.push(F);}
  faces.sort((p,q)=>(q.a1-q.a0)-(p.a1-p.a0));
  for(const F of faces){const mid=(F.a0+F.a1)/2,half=(F.a1-F.a0)/2;
    for(let o=0;o<half-4;o+=0.5)for(const s of o?[1,-1]:[1]){const a=mid+o*s;
      const [fx,fz]=onFace(F,a,2.2);if(pointBlocked(fx,fz,0.6)||!keepClear(fx,fz)||pointBlocked(...onFace(F,a,0.9),0.4))continue;
      const S=Object.assign({},D,{F,a,fx,fz,c3:C3(parseInt(D.bg.slice(1),16)),man:[]});S.cell=addSignCell('wear_'+D.id,D.name,D.bg,D.fg);
      const L=[],at=(e,out)=>onFace(F,a+e,out),box=(e,out,y,sx,sy,sz,c,m,p1)=>{const [x,z]=at(e,out);L.push([x,y,z,F.yaw,sx,sy,sz,0,c[0],c[1],c[2],m,0,p1||0]);};
      const y0=ground(fx,fz),aw=C3(D.awn),dark=C3(0x1d1f24),frame=C3(0x2b2d33),warm=[1,0.88,0.66];
      // sign in a dark frame over the door, a lit strip under it; a striped awning; a glass door in a frame; two shop windows
      box(0,0.2,y0+3.75,6.6,1.6,0.08,frame,M.PLAIN);box(0,0.27,y0+3.75,6.2,1.36,0.12,[0.16,0.16,0.18],M.SIGN,S.cell);
      box(0,0.36,y0+3.0,5.8,0.06,0.1,warm,M.EMIS);
      for(let i=0;i<7;i++)box(-3+i,0.75,y0+2.86,1.0,0.1,1.3,i%2?WEAR_W:aw,M.PLAIN);box(0,1.42,y0+2.74,7.0,0.18,0.06,aw,M.PLAIN);
      box(0,0.07,y0+1.25,1.7,2.5,0.1,frame,M.PLAIN);box(0,0.13,y0+1.2,1.4,2.3,0.04,[0.62,0.78,0.86],M.GLASS);box(0.5,0.17,y0+1.15,0.06,0.5,0.05,[0.85,0.85,0.88],M.PLAIN);
      for(const e of [-2.55,2.55]){box(e,0.06,y0+1.45,2.4,2.0,0.1,frame,M.PLAIN);box(e,0.1,y0+1.45,2.2,1.8,0.04,[0.8,0.74,0.64],M.EMIS);
        box(e,0.13,y0+0.32,2.4,0.5,0.14,D.id==='chao'?[0.1,0.1,0.12]:[0.42,0.14,0.14],M.PLAIN);}
      // the mannequins on low plinths in front of the windows, in the shop's outfits
      D.mann.forEach((setId,i)=>{const e=i?2.2:-2.2,[mx,mz]=at(e,0.62);if(pointBlocked(mx,mz,0.35))return;
        box(e,0.62,y0+0.07,0.7,0.14,0.7,[0.82,0.8,0.76],M.PLAIN);
        const m={x:mx,z:mz,y:y0+0.14,h:F.yaw+(i?-0.35:0.35),ph:0,amp:0,run:0,bp:0,sc:1,state:'idle',skin:C3(0xe9e5dc),hair:C3(0xe9e5dc),hs:3,hs0:3,phone:false,fem:false,look:0};
        wearApply(m,WEAR_SETS.find(q=>q.id===setId).on);S.man.push(m);
        const [x0,z0]=at(e-0.4,0.25),[x1,z1]=at(e+0.4,1.0);addCol(Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1),1.9,'b');});
      S.list=L;xbox(L,fx,fz,5);return S;}}
  return null;
}
const WSHOPS=[];for(const D of WEAR_DEFS){const S=wearPlace(D);if(S)WSHOPS.push(S);}
const wearNear=pp=>{let b=null,bd=3.4;for(const S of WSHOPS){const d=Math.hypot(pp.x-S.fx,pp.z-S.fz);if(d<bd){bd=d;b=S;}}return b;};
const wearSeen=()=>G.seenT<1.2; // the police's own sight check, as the respray reads it (68_spray.js)

// ---- the shop panel ----
{const st=document.createElement('style');st.textContent=`
#wear{background:linear-gradient(90deg,rgba(5,7,10,0) 35%,rgba(5,7,10,.45));display:block;padding:0}
#app.wearing #hud,#app.wearing #touch{visibility:hidden}
.wrP{position:absolute;right:calc(12px + var(--sr));top:12px;bottom:12px;width:min(430px,52vw);display:flex;flex-direction:column;background:rgba(14,17,22,.93);border-radius:18px;box-shadow:0 16px 50px rgba(0,0,0,.5);overflow:hidden}
.wrH{display:flex;align-items:center;gap:10px;padding:12px 14px 8px}
.wrH div{flex:1}.wrH b{display:block;font:400 26px/1.05 "ZCOOL QingKe HuangYou",var(--zh);color:var(--y)}
.wrH small{font-size:13px;opacity:.75;font-variant-numeric:tabular-nums}
.wrX{min-height:42px;padding:0 16px;border-radius:12px;font-weight:700;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.3)}
.wrTabs{display:flex;gap:6px;padding:0 12px 8px;overflow-x:auto;flex:none;touch-action:pan-x}
.wrTabs button{flex:none;min-height:38px;min-width:52px;padding:0 10px;border-radius:10px;font-weight:700;font-size:14px;background:rgba(255,255,255,.07)}
.wrTabs button.on{background:var(--y);color:#111}
.wrG{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));align-content:start;gap:8px;padding:2px 12px 10px;touch-action:pan-y}
.wrI{position:relative;display:grid;grid-template-columns:34px 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;text-align:left;padding:8px;border-radius:12px;background:rgba(255,255,255,.06);min-height:58px}
.wrI.wide{grid-column:1/-1}
.wrI i{grid-row:1/3;width:34px;height:34px;border-radius:8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}
.wrI b{font-size:13px;line-height:1.2;font-weight:700}.wrI small{font-size:12px;opacity:.75;font-variant-numeric:tabular-nums}
.wrI.on{box-shadow:inset 0 0 0 3px var(--y);background:rgba(255,208,0,.12)}
.wrI em{position:absolute;right:6px;top:5px;font:700 10px var(--zh);font-style:normal;background:#3ddc84;color:#111;border-radius:6px;padding:0 5px}
.wrI em.n{background:rgba(255,255,255,.2);color:#fff}
.wrF{flex:none;padding:8px 12px 12px;border-top:1px solid rgba(255,255,255,.08)}
.wrS{font-size:13px;margin-bottom:8px;line-height:1.4}.wrS b{color:var(--y)}.wrS .r{color:#ff8a80}.wrS .g{color:#7be3a6}
.wrF .row{gap:8px;flex-wrap:nowrap}.wrF .btn{min-height:44px;padding:0 14px;font-size:15px}.wrF .btn:not(.o){flex:1}
.wrF .btn[disabled]{opacity:.5}
.wrK{font-size:11px;opacity:.55;margin-top:6px}
@media (max-aspect-ratio:1/1){#wear{background:linear-gradient(180deg,rgba(5,7,10,0) 35%,rgba(5,7,10,.45))}.wrP{left:calc(8px + var(--sl));right:calc(8px + var(--sr));top:auto;bottom:calc(8px + var(--sb));width:auto;height:min(52vh,520px)}}
@media (max-height:460px){.wrH{padding:8px 12px 6px}.wrH b{font-size:21px}.wrX{min-height:38px}.wrTabs{padding-bottom:6px}.wrTabs button{min-height:34px}.wrI{min-height:50px;padding:6px}.wrI i{width:28px;height:28px}.wrI{grid-template-columns:28px 1fr}.wrF{padding:6px 10px 8px}.wrS{margin-bottom:6px;font-size:12px}.wrF .btn{min-height:40px}}`;
  document.head.appendChild(st);}
const WR=document.createElement('div');WR.id='wear';WR.className='modal';WR.hidden=true;
WR.innerHTML='<div class="wrP" role="dialog" aria-label="服装店"><div class="wrH"><div><b id="wrT"></b><small id="wrM"></small></div><button class="wrX" id="wrX">离开</button></div>'+
  '<div class="wrTabs" id="wrTabs"></div><div class="wrG" id="wrG"></div><div class="wrF"><div class="wrS" id="wrS"></div>'+
  '<div class="row"><button class="btn o" id="wrR">还原</button><button class="btn" id="wrB"></button></div><div class="wrK" id="wrK"></div></div></div>';
$('app').appendChild(WR);
const WR_TABS=[{k:'set',n:'套装'},...WEAR_SLOTS];
for(const T of WR_TABS){const b=document.createElement('button');b.dataset.k=T.k;b.textContent=T.n;b.onclick=()=>{if(wrGhost())return;WEAR.tab=T.k;sfx('blip');wearRender();};$('wrTabs').appendChild(b);}
// a tap on the touch pill opens the panel on pointerdown; its click lands on whatever is under the finger then: ignore it
const wrGhost=()=>performance.now()-WEAR.openT<450;
$('wrX').onclick=()=>{if(!wrGhost())wearClose();};$('wrR').onclick=()=>{if(wrGhost())return;WEAR.look={...WEAR.on};wearApply(player,WEAR.look);sfx('blip');wearRender();};$('wrB').onclick=()=>{if(!wrGhost())wearBuy();};
const wearHex=n=>'#'+n.toString(16).padStart(6,'0');
function wearSwatch(it){
  const k=it.k;
  if(k==='top')return it.jk!=null?`linear-gradient(90deg,${wearHex(it.jk)} 0 34%,${wearHex(it.jk===it.sh?it.sh:it.sh)} 34% 66%,${wearHex(it.jk)} 66%)`:wearHex(it.sh);
  if(k==='hat'||k==='shoe'||k==='pants')return it.c!=null?wearHex(it.c):'repeating-linear-gradient(45deg,#333 0 5px,#222 5px 10px)';
  if(k==='gls')return it.g?`radial-gradient(circle at 30% 50%,${wearHex(it.l)} 0 22%,transparent 24%),radial-gradient(circle at 70% 50%,${wearHex(it.l)} 0 22%,transparent 24%),linear-gradient(${wearHex(it.f)},${wearHex(it.f)}) center/80% 3px no-repeat,#d9d4c8`:'repeating-linear-gradient(45deg,#333 0 5px,#222 5px 10px)';
  return '#444';
}
// what the try-on costs: every piece not owned yet; a whole 套装 (all five pieces of one) at 20% off
function wearCost(look){let sum=0;for(const S of WEAR_SLOTS){const it=wearItem(S.k,look[S.k]);if(!WEAR.own[it.id])sum+=it.p;}
  const set=WEAR_SETS.find(q=>q.id!=='home'&&WEAR_SLOTS.every(S=>q.on[S.k]===look[S.k]));
  return {sum,set,total:set&&sum>0?Math.round(sum*WEAR_SET_OFF/10)*10:sum};}
function wearWhole(a,b){return a.top!==b.top&&a.pants!==b.pants&&(a.hat!==b.hat||a.gls!==b.gls);}
function wearRender(){
  const S=WEAR.shop;if(!S)return;const look=WEAR.look;
  setText($('wrT'),S.name);setText($('wrM'),S.area+' · 服装店 · 现金 $'+fmt(G.money));
  for(const b of $('wrTabs').children)b.classList.toggle('on',b.dataset.k===WEAR.tab);
  const G2=$('wrG');G2.textContent='';
  const tile=(sw,name,sub,on,badge,fn,wide)=>{const b=document.createElement('button');b.className='wrI'+(on?' on':'')+(wide?' wide':'');
    const i=document.createElement('i');i.style.background=sw;const n=document.createElement('b');n.textContent=name;const s=document.createElement('small');s.textContent=sub;
    b.append(i,n,s);if(badge){const e=document.createElement('em');e.textContent=badge;if(badge!=='穿着')e.className='n';b.appendChild(e);}b.onclick=()=>{if(!wrGhost())fn();};G2.appendChild(b);return b;};
  if(WEAR.tab==='set'){
    for(const q of WEAR_SETS){const on=WEAR_SLOTS.every(s=>look[s.k]===q.on[s.k]),c=wearCost(q.on),worn=WEAR_SLOTS.every(s=>WEAR.on[s.k]===q.on[s.k]);
      const t=wearItem('top',q.on.top),sw=t.jk!=null?wearHex(t.jk):wearHex(t.sh);
      tile(`linear-gradient(${sw} 0 55%,${wearHex(wearItem('pants',q.on.pants).c)} 55%)`,q.n+'套装',q.d+' · '+(c.sum?(c.set?'整套八折 $'+fmt(c.total):'$'+fmt(c.sum)):'都有了'),on,worn?'穿着':c.sum?'':'已有',
        ()=>{WEAR.look={...q.on};wearApply(player,WEAR.look);sfx('blip');wearRender();},true);}
  }else for(const it of WEAR_ITEMS[WEAR.tab]){const own=!!WEAR.own[it.id];
    tile(wearSwatch(it),it.n,own?(it.p?'已买':'免费'):'$'+fmt(it.p),look[WEAR.tab]===it.id,WEAR.on[WEAR.tab]===it.id?'穿着':own?'已有':'',
      ()=>{WEAR.look[WEAR.tab]=it.id;wearApply(player,WEAR.look);sfx('blip');wearRender();});}
  const on=G2.querySelector('.wrI.on');if(on&&on.scrollIntoView)try{on.scrollIntoView({block:'nearest'});}catch(e){}
  // the summary: what it costs, what a change does to a wanted level
  const c=wearCost(look),same=WEAR_SLOTS.every(s=>look[s.k]===WEAR.on[s.k]),lv=heatLevel(),b=$('wrB'),sm=$('wrS');sm.textContent='';
  const line=(t,cls)=>{const d=document.createElement('div');if(cls)d.className=cls;d.textContent=t;sm.appendChild(d);};
  if(c.sum>0)line('试穿 '+WEAR_SLOTS.filter(s=>!WEAR.own[look[s.k]]).length+' 件新的 · '+(c.set?'整套八折，':'')+'共 $'+fmt(c.total)+(G.money<c.total?' · 还差 $'+fmt(c.total-G.money):''),G.money<c.total?'r':null);
  else line(same?'点一件试穿，满意就买下穿上':'都是你的衣服，离开时直接穿上');
  if(lv>0){const w=wearWhole(WEAR.enter,look);
    line(lv>2?'通缉 '+lv+' 星：风头太紧，换衣服骗不过警察':w?'整身换了：出门躲开警察视线几秒，他们就认不出你':'被通缉（'+lv+' 星）：换掉上衣、裤子，再换顶帽子或副墨镜，出门就能脱身',lv>2?'r':w?'g':null);}
  b.textContent=c.sum>0?(G.money>=c.total?'买下并穿上 $'+fmt(c.total):'钱不够'):same?'就穿这身':'穿上';
  b.disabled=c.sum>0&&G.money<c.total;b.classList.toggle('o',b.disabled);
  setText($('wrK'),useTouch?'':'← → 选款 · ↑ ↓ 换类 · Enter 买下穿上 · E 离开');
}
function wearOpen(S){
  if(G.state!=='play'||!S||player.car||player.state!=='foot')return;
  if(heatLevel()>0&&wearSeen()){toast('警察正盯着你，进店会被认出来——先甩开他们的视线','r');sfx('fail');return;}
  G.state='wear';WEAR.shop=S;WEAR.openT=performance.now();WEAR.enter={...WEAR.on};WEAR.look={...WEAR.on};WEAR.dis=null;WEAR.tab=WEAR.tab||'set';WEAR.anim=0;
  Object.assign(player,{x:S.fx,z:S.fz,vx:0,vz:0,amp:0,ph:0,run:0,aimT:0,gunOut:false,punchT:0,h:S.F.yaw});player.y=ground(player.x,player.z);
  $('app').classList.add('wearing');WR.hidden=false;cam.shot=wearCam;sfx('door');wearRender();
  if(!useTouch)try{$('wrB').focus();}catch(e){}
}
function wearBuy(){
  const S=WEAR.shop;if(!S||G.state!=='wear')return;const look=WEAR.look,c=wearCost(look);
  if(c.sum>0){if(G.money<c.total){toast('钱不够，还差 $'+fmt(c.total-G.money),'r');sfx('fail');return;}
    G.money-=c.total;WEAR.spent+=c.total;for(const s of WEAR_SLOTS)WEAR.own[look[s.k]]=1;sfx('coin');toast((c.set?c.set.n+'套装 · ':'')+'买下了 -$'+fmt(c.total),'y');}
  else sfx('ok');
  WEAR.on={...look};wearApply(player,WEAR.on);save();wearSave();wearRender();
}
function wearClose(){
  const S=WEAR.shop;if(!S)return;
  for(const s of WEAR_SLOTS)if(WEAR.own[WEAR.look[s.k]])WEAR.on[s.k]=WEAR.look[s.k]; // what you own you walk out in; the rest goes back on the rail
  wearApply(player,WEAR.on);wearSave();
  WR.hidden=true;$('app').classList.remove('wearing');if(cam.shot===wearCam)cam.shot=null;
  cam.yaw=S.F.yaw;cam.ptch=0.08;cam.occ=1;cam.dragT=0;player.h=S.F.yaw;if(G.state==='wear')G.state='play';WEAR.shop=null;sfx('door');
  const lv=heatLevel(),E=WEAR.enter,changed=WEAR_SLOTS.some(s=>E[s.k]!==WEAR.on[s.k]);
  if(lv>0&&changed){
    if(!wearWhole(E,WEAR.on))toast('只换了几件，警察还认得你：上衣、裤子，再加帽子或墨镜都得换','r');
    else if(lv>2)toast('风头太紧（'+lv+' 星），换身衣服也骗不过警察','r');
    else{WEAR.dis={t:0};toast('换了身行头——别让警察看见，几秒后他们就认不出你了','y');}}
}
// the camera turns round in the doorway and frames the player beside the panel
function wearCam(){
  const S=WEAR.shop;if(G.state!=='wear'||!S)return false;
  const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,asp=w/Math.max(1,h),r=WR.firstChild.getBoundingClientRect();
  const port=asp<1;let H,nx=0,ny=0;
  if(port){const pb=clamp((h-r.top)/h,0,0.7);H=2.6/Math.max(0.35,1-pb);ny=pb;}else{const pf=clamp((w-r.left)/w,0,0.6);H=2.85;nx=-pf;}
  const D=port?3.8:3.3,fov=2*Math.atan(H/2/D),fx=Math.sin(S.F.yaw),fz=Math.cos(S.F.yaw),Rx=fz,Rz=-fx,hw=H/2*asp,hh=H/2,py=ground(S.fx,S.fz)+1.0;
  cam.x=S.fx+fx*D;cam.z=S.fz+fz*D;cam.y=py+0.25;
  cam.tx=S.fx-Rx*nx*hw;cam.tz=S.fz-Rz*nx*hw;cam.ty=py-ny*hh;cam.fov=fov;cam.yaw=S.F.yaw+PI;cam.dragT=0;
  // passers-by standing between the camera and the player step aside along the pavement (the city is paused meanwhile)
  for(const q of peds){if(q.team||q.boss||q.mission)continue;const ox=q.x-S.fx,oz=q.z-S.fz,along=ox*fx+oz*fz,side=ox*Rx+oz*Rz;
    if(along>-0.8&&along<D+1&&Math.abs(side)<1.6){const k=side<0?-1:1;q.x+=Rx*k*(3.2-Math.abs(side));q.z+=Rz*k*(3.2-Math.abs(side));}}
  return true;
}
// ---- context button, per frame: the slow turn in the doorway, the disguise taking hold, the first hint ----
function wearCtx(pp){
  if(player.car||player.state!=='foot')return null;if(MS&&!(MS.step&&MS.step.t==='escape'))return null;
  const S=wearNear(pp);if(!S)return null;
  if(heatLevel()>0&&wearSeen())return {label:'进店：先甩开警察视线',fn:()=>{toast('警察正盯着你，进店会被认出来——先甩开他们的视线','r');sfx('fail');}};
  return {label:(heatLevel()>0&&heatLevel()<=2?'进店换装脱身 · ':'进店 · ')+S.name,fn:()=>wearOpen(S)};
}
function wearStep(dt){
  const D=WEAR.dis;
  if(D){const lv=heatLevel();
    if(lv===0)WEAR.dis=null;
    else if(G.seenT<0.5||lv>2){WEAR.dis=null;toast('被警察认出来了！换装没骗过他们','r');sfx('fail');}
    else{D.t+=dt;if(D.t>=WEAR_DIS){WEAR.dis=null;
      G.heat=0;G.bustT=0;G.seenT=0;G.evade=0;G.evT=0;G.knownT=0;G.lastSeen=null;
      for(const o of cars)if(o.mode==='police'&&o.chase){o.chase=false;o.leave=[ri(0,N),ri(0,N)];}
      G.stats.escaped++;WEAR.n++;wearSave();save();banner('改头换面','警察认不出你了 · 通缉已清除');sfx('ok');}}}
  if(!WEAR.tip&&!MS&&heatLevel()===0&&G.state==='play'){WEAR.hintT+=dt;const pp=player.car||player;
    if(WEAR.hintT>45||WSHOPS.some(S=>Math.hypot(pp.x-S.fx,pp.z-S.fz)<45)){WEAR.tip=1;wearSave();
      toast('城里有两家服装店（地图上紫色的「衣」）：换身行头；被通缉时整身换装还能甩掉警察','y');}}
}
const WDM=document.createElement('div');WDM.className='meter';WDM.id='wearM';WDM.hidden=true;WDM.style.top='auto';WDM.style.bottom='30%';
WDM.innerHTML='<span>换装脱身：别让警察看见你</span><i><b style="background:#b06cff"></b></i>';$('hud').appendChild(WDM);
function wearHud(dt){
  const on=!!(WEAR.dis&&G.state==='play');show(WDM,on);if(on)setW(WDM.querySelector('b'),WEAR.dis.t/WEAR_DIS);
  if(G.state==='wear'&&WEAR.shop){WEAR.anim+=dt;player.h=WEAR.shop.F.yaw+0.55*Math.sin(WEAR.anim*0.8);player.amp=0;player.ph=0;}
  else if(WEAR.shop){WR.hidden=true;$('app').classList.remove('wearing');if(cam.shot===wearCam)cam.shot=null;WEAR.shop=null;} // the state was changed under us
}
const WEAR_PURP=[0.69,0.42,1];
function wearDraw(){
  if(G.state==='title')return;const dd=Math.min(Q.dist,120),t=G.simT;
  for(const S of WSHOPS){const dx=S.fx-cam.x,dz=S.fz-cam.z;if(dx*dx+dz*dz>dd*dd||!sphereIn(FR,S.fx,2,S.fz,5))continue;
    for(const m of S.man)drawPed(m);
    if(G.state==='play'&&!MS&&!player.car&&dx*dx+dz*dz<70*70){const yy=ground(S.fx,S.fz)+2.25+Math.sin(t*2.2+S.fx)*0.14;
      BO.push(S.fx,yy,S.fz,t*1.6,0.42,0.42,0.42,0.785,...WEAR_PURP,M.EMIS);BG.push(S.fx,yy,S.fz,0,1.5,1.5,1.5,0,0.25,0.12,0.38,M.GLOW);}}
}
function wearMap(c,to,dpr,big){
  if(G.state==='title')return;const R2=c.canvas.width/2,ir=(big?9:6)*dpr,lv=heatLevel(),hot=lv>0&&lv<=2,k=0.5+0.5*Math.sin(G.simT*6);
  for(const S of WSHOPS){let [sx,sy]=to(S.fx,S.fz);
    if(!big){const dx=sx-R2,dy=sy-R2,d=Math.hypot(dx,dy),lim=R2-ir-2;if(d>lim){if(!hot)continue;sx=R2+dx/d*lim;sy=R2+dy/d*lim;}}
    if(hot){c.beginPath();c.arc(sx,sy,ir*(1.3+0.35*k),0,TAU);c.lineWidth=2.5*dpr;c.strokeStyle=`rgba(176,108,255,${(0.45+0.5*k).toFixed(2)})`;c.stroke();}
    iconChar(c,sx,sy,ir,'衣','#b06cff','#fff');
    if(big&&c.canvas.width/dpr>450){const tx=S.name+(hot?' · 换装甩通缉':' · 服装店'),rt=sx>c.canvas.width*0.8;
      c.font=`600 ${Math.round(11*dpr)}px ${FONT_ZH}`;c.textAlign=rt?'right':'left';c.textBaseline='middle';const x=rt?sx-ir-3*dpr:sx+ir+3*dpr;
      c.lineWidth=3*dpr;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(tx,x,sy);c.fillStyle=hot?'#d9b8ff':'#fff';c.fillText(tx,x,sy);c.textAlign='center';}}
}
function wearReset(){WEAR.dis=null;if(WEAR.shop){WR.hidden=true;$('app').classList.remove('wearing');if(cam.shot===wearCam)cam.shot=null;WEAR.shop=null;}}
// keys while the panel is open: ← → pieces, ↑ ↓ (or Tab) categories, Enter buys, E / Esc leaves; nothing reaches the game
addEventListener('keydown',e=>{
  if(G.state!=='wear'||!WEAR.shop)return;e.stopImmediatePropagation();const k=e.code;
  if(['Escape','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Tab','Enter','Space'].includes(k))e.preventDefault();
  if(e.repeat&&(k==='Escape'||k==='KeyE'||k==='Enter'))return;
  if(k==='Escape'||k==='KeyE'){wearClose();return;}
  if(k==='Enter'||k==='Space'){wearBuy();return;}
  const ti=WR_TABS.findIndex(T=>T.k===WEAR.tab);
  if(k==='ArrowUp'||k==='KeyW'||k==='Tab'&&e.shiftKey){WEAR.tab=WR_TABS[(ti+WR_TABS.length-1)%WR_TABS.length].k;sfx('blip');wearRender();return;}
  if(k==='ArrowDown'||k==='KeyS'||k==='Tab'){WEAR.tab=WR_TABS[(ti+1)%WR_TABS.length].k;sfx('blip');wearRender();return;}
  if(k==='ArrowLeft'||k==='KeyA'||k==='ArrowRight'||k==='KeyD'){const d=k==='ArrowLeft'||k==='KeyA'?-1:1;
    if(WEAR.tab==='set'){const i=WEAR_SETS.findIndex(q=>WEAR_SLOTS.every(s=>WEAR.look[s.k]===q.on[s.k])),q=WEAR_SETS[((i<0?(d>0?-1:0):i)+d+WEAR_SETS.length)%WEAR_SETS.length];WEAR.look={...q.on};}
    else{const L=WEAR_ITEMS[WEAR.tab],i=L.findIndex(it=>it.id===WEAR.look[WEAR.tab]);WEAR.look[WEAR.tab]=L[(i+d+L.length)%L.length].id;}
    wearApply(player,WEAR.look);sfx('blip');wearRender();}
},true);
HOOKS.step.push(wearStep);HOOKS.ctx.push(wearCtx);HOOKS.draw.push(wearDraw);HOOKS.hud.push(wearHud);HOOKS.map.push(wearMap);HOOKS.reset.push(wearReset);
// ---- phone: the shops in 去哪玩 ----
{const _go=phGo;phGo=function(L){_go(L);L.appendChild(el('div','phH','服装店'));
  for(const S of WSHOPS)phRow(L,S.name+' · '+S.area,S.desc+' · 被通缉（≤2 星）时整身换装能甩掉警察','导航',
    ()=>{G.wp={x:S.fx,z:S.fz};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');});};}
HOOKS.ib.wear={WEAR,WSHOPS,WEAR_ITEMS,WEAR_SETS,wearOpen,wearClose,wearBuy,wearCtx,wearApply,wearCost,wearStep,wearCam,wearRender,wearSave,
  near:pp=>wearNear(pp||player),tryOn:(k,id)=>{WEAR.look[k]=id;wearApply(player,WEAR.look);wearRender();},trySet:id=>{WEAR.look={...WEAR_SETS.find(q=>q.id===id).on};wearApply(player,WEAR.look);wearRender();}};
