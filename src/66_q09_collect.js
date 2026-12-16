// ================= 城市收集品 · 漂流瓶: 30 glowing bottles with a note inside, hidden all over the city (none on the map); rewards at 10/20/30, a 藏宝图 in the phone; kv('collect') =================
// Where: alleys inside the downtown blocks, the old town, parks, behind the TV station and the ferris wheel, on two ramp tops, the
// far corners, the canal towpath, under a quay crane, three in mid-air over stunt jumps (grab them while flying) and three that
// only a boat reaches. Each is a spinning sea-glass bottle that glows (seen from ~40 m); walk, drive, fly or sail into it.
// Rewards: 10 = cash + a supply crate at the safehouse door every in-game day (guns, ammo, Molotovs); 20 = cash + you always wake
// at home in full armour and the crate holds armour too; 30 = cash + 「海雾」, a tuned muscle car that waits at the kerb by the safehouse.
// Phone 记录: the count, the rewards, and a 藏宝图 ($2,000) that lists the districts of the ten nearest bottles still missing.
const CL_N=30,CL_MAP_PRICE=2000,CL_EACH=100,CL_TIERS=[{n:10,cash:2500,name:'安全屋补给箱',desc:'每天安全屋门口有一箱补给：手枪、冲锋枪、子弹、燃烧瓶'},
  {n:20,cash:6000,name:'防弹衣常备',desc:'每次在家醒来都穿着满格防弹衣，补给箱里也多一件防弹衣'},
  {n:30,cash:15000,name:'「海雾」',desc:'一辆调校过的肌肉车，停在安全屋门口；开丢了第二天又在那儿'}];
// [id, district (the 藏宝图 hint), x, z, y (null: on the ground), kind: f foot · r ramp top · a mid-air over a jump · b by boat, note]
const BOTTLES=[
 ['pool','西岭',83,369,null,'f','这瓶是我在码头捡的，现在换你捡到了。'],
 ['dt1','市中心',252.5,196.5,null,'f','外卖小哥说，最快的路都在小巷里。'],
 ['dt2','市中心',364.5,252.5,null,'f','如果你看到这张纸条，今晚去夜市吃碗糖水吧。'],
 ['tower','市中心',324,308,null,'f','铁湾中心大厦一共 47 层，我一层一层数过。'],
 ['mid','中城',532.5,420.5,null,'f','我跟老妈说在加班，其实在海边看船。'],
 ['old','南岸',358,532,null,'f','南岸的老楼要拆了，我们在楼下吃了最后一顿饭。'],
 ['park','公园',128.5,240.5,null,'f','公园的榕树比我爷爷还老，比我爷爷还爱讲古。'],
 ['bao','南岸',128,528,null,'f','鲍记的老板嘴上凶，修车从不多收钱。'],
 ['site','南岸',428,597.5,null,'f','工地第七层，有人在钢梁上写了「加油」。'],
 ['tv','南岸',532.5,600.5,null,'f','电视台的天线，台风天会唱歌。'],
 ['market','南岸夜市',308.5,529.5,null,'f','海鸥偷了我的煎饼，这事儿我记一辈子。'],
 ['tow','运河',400.5,455.9,null,'f','运河底下有一辆老爷车，我发誓。'],
 ['canalW','运河西口',-11.5,484,7.6,'a','如果飞得够高，铁湾就是一张明信片。'],
 ['canalE','运河东口',685,476,null,'b','桥洞下面最安静，连浪都说悄悄话。'],
 ['wheel','海滨',210,706,null,'f','摩天轮转一圈要十二分钟，够说一句真心话。'],
 ['sw','海滨',-12,707,null,'f','沙滩上写的字，潮水一来就替你保密。'],
 ['se','海滨',685,707,null,'f','从这儿往北看，能看到渔船一条条回港。'],
 ['rampW','海滨',114.8,694,3.45,'r','站在坡顶上，全海滨的人都在看你。'],
 ['fly','海滨',242,707.5,7.2,'a','我从摩天轮旁边飞过去的时候，有人在鼓掌。'],
 ['rampN','北岸长堤',329.2,-12.5,3.2,'r','北岸的风最大，适合大声说出你的愿望。'],
 ['nw','北岸长堤',-13.5,-13.5,null,'f','这是铁湾最西北的角落，再往前就只有海了。'],
 ['ne','港口区',686,-13.5,null,'f','第一份工资买了这瓶汽水，瓶子留给你。'],
 ['crane','港口区',684.5,220,null,'f','吊机司机老陈：三十年，从没吊歪过一个箱子。'],
 ['yard','港口区',641,543,null,'f','货柜里装着别人的梦，船开走就是远方。'],
 ['box','港口区',684.5,621,6.9,'a','从集装箱上面飞过去，这辈子值了。'],
 ['ship','港口区',694,90,null,'b','货轮的船员朝我挥手，我也挥了。'],
 ['bill','西岸长堤',-16.2,600,null,'f','广告牌后面风小，适合偷偷哭一会儿。'],
 ['north','北山',420.5,34.5,null,'f','北山的人起得早，五点就有人在晨跑。'],
 ['east','东坡',591.5,257,null,'f','东坡的坡太陡，单车冲下去就别想刹住。'],
 ['lh','灯塔礁',-41,-22,null,'b','灯塔守夜人：今晚海很平，船都会回来。']
].map(([id,d,x,z,y,k,note],i)=>({i,id,d,x,z,k,note,y:y!=null?y:k==='b'?WL+0.55:ground(x,z)+0.95,gy:k==='b'?WL:k==='a'?null:ground(x,z)}));
const CRATE={x:100.2,z:362.8},HAIWU={x:106.6,z:352,h:0};
const CL={got:{},map:0,paid:0,clock:0,crateAt:0,car:null,saveT:0,seen:false};
{const s=kv('collect');if(s&&typeof s==='object'){
  if(Array.isArray(s.got))for(const id of s.got)if(BOTTLES.some(b=>b.id===id))CL.got[id]=1;
  CL.map=s.map?1:0;if(typeof s.paid==='number')CL.paid=clamp(s.paid|0,0,3);
  for(const f of ['clock','crateAt'])if(typeof s[f]==='number'&&isFinite(s[f]))CL[f]=Math.max(0,s[f]);}}
const clSave=()=>kvSet('collect',{got:Object.keys(CL.got),map:CL.map,paid:CL.paid,clock:Math.round(CL.clock),crateAt:Math.round(CL.crateAt)});
const clCount=()=>Object.keys(CL.got).length;
function clChime(){if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{tone('sine',1568,1568,0.22,0.11);tone('sine',2093,2093,0.28,0.09,0.07);tone('triangle',2637,2637,0.4,0.06,0.14);tone('sine',3136,3136,0.5,0.03,0.22);noise(0.06,7000,0.05,'highpass');}catch(e){}}

// ---- picking one up, the rewards ----
function clTake(B){
  if(CL.got[B.id])return;CL.got[B.id]=1;const n=clCount();G.money+=CL_EACH;clChime();
  toast('收集品 '+n+'/'+CL_N,'y');setTimeout(()=>{if(G.state==='play')toast('漂流瓶：「'+B.note+'」');},700);
  for(let t=CL.paid;t<CL_TIERS.length;t++)if(n>=CL_TIERS[t].n){const T=CL_TIERS[t];CL.paid=t+1;G.money+=T.cash;
    if(t===0)CL.crateAt=CL.clock; // the first crate is waiting already
    if(t===1)G.armor=100;
    setTimeout(()=>{banner(n>=CL_N?'漂流瓶全找齐了':'收集品 '+T.n+'/'+CL_N,'+$'+fmt(T.cash)+' · 解锁'+T.name,'y');sfx('ok');},1200);
    setTimeout(()=>{if(G.state==='play')toast(T.desc,'y');},4400);}
  if(n===1&&!G.tips.collect2){G.tips.collect2=1;setTimeout(()=>{if(G.state==='play')toast('找到 10 / 20 / 30 个各有奖励 · 手机「记录」看进度');},3400);}
  save();clSave();
}
function clStep(dt){
  CL.clock+=dt;CL.saveT+=dt;if(CL.saveT>20){CL.saveT=0;if(CL.paid)clSave();}
  clCarStep();
  const c=player.car,pp=c||player;if(!c&&player.state!=='foot')return;
  const boat=c&&c.m.k==='boat',r=c?3.2:1.6;
  for(const B of BOTTLES){if(CL.got[B.id])continue;const dx=B.x-pp.x,dz=B.z-pp.z;
    if(!CL.seen&&dx*dx+dz*dz<40*40&&B.k!=='b'&&B.k!=='a'){CL.seen=true;TIPS.collect=()=>'看到发光的漂流瓶就过去捡：城里一共藏着 30 个，地图上不显示';tip('collect');}
    if(Math.abs(dx)>r||Math.abs(dz)>r||dx*dx+dz*dz>r*r)continue;
    const dy=B.y-pp.y;if(c?(dy<-1.5||dy>3.4):(dy<-0.5||dy>2.6))continue;
    if(B.k==='b'?!boat:boat)continue;
    clTake(B);}
  // the daily crate at the safehouse door
  if(CL.paid>=1&&CL.clock>=CL.crateAt&&!c&&Math.hypot(player.x-CRATE.x,player.z-CRATE.z)<1.5)clCrate();
}
function clCrate(){
  CL.crateAt=CL.clock+24*HOUR_SEC;const got=[];
  const gun=(k,n)=>{const W=WEAPONS[k];if(!W)return;if(!G.arms[k])G.arms[k]={mag:W.mag,ammo:0};G.arms[k].ammo=Math.min(999,G.arms[k].ammo+n);got.push(W.name+' +'+n);};
  gun('pistol',36);gun('smg',60);
  if(WEAPONS.molotov){if(!G.arms.molotov)G.arms.molotov={mag:0,ammo:0};G.arms.molotov.mag=Math.min(WEAPONS.molotov.mag*2,G.arms.molotov.mag+3);got.push('燃烧瓶 +3');}
  if(CL.paid>=2){G.armor=100;got.push('防弹衣');}
  if(G.wi==='fist')G.wi='pistol';sfx('reload');clChime();toast('安全屋补给：'+got.join(' · '),'y');save();clSave();
}
// ---- 「海雾」: a pearl-teal muscle car with gold stripes, tuned; back at the kerb by the safehouse whenever it is gone ----
function clCarStep(){
  if(CL.paid<3)return;const c=CL.car;
  if(c&&!c.dead&&cars.includes(c)){if(c===player.car&&!c.hello){c.hello=1;toast('「海雾」：收集品全找齐的奖励车','y');}return;}
  CL.car=null;const pp=player.car||player,d=Math.hypot(HAIWU.x-pp.x,HAIWU.z-pp.z);
  if(d>170||(d<60&&inView(HAIWU.x,HAIWU.z)))return;
  for(let i=cars.length-1;i>=0;i--){const o=cars[i];if(o.dead&&o!==player.car&&Math.hypot(o.x-HAIWU.x,o.z-HAIWU.z)<5)cars.splice(i,1);} // its own wreck, towed away
  if(cars.some(o=>Math.hypot(o.x-HAIWU.x,o.z-HAIWU.z)<5))return;
  const n=new Car('muscle',HAIWU.x,HAIWU.z,HAIWU.h,'parked');n.col=C3(0x23b3a5);n.stripe=C3(0xf2c230);n.haiwu=1;
  n.m=Object.assign({},MODELS.muscle,{max:60,acc:11,grip:13.2,brk:11.5});n.hpMax=n.hp=160;cars.push(n);CL.car=n;
}
// ---- drawing: the bottles (sea glass, a cork, a paper band), the crate when it waits ----
const CLG=[0.3,0.95,0.78],CLK=[0.55,0.36,0.2],CLP=[1,0.95,0.78];
function clDraw(){
  if(G.state==='title')return;const t=G.simT;
  for(const B of BOTTLES){if(CL.got[B.id])continue;const dx=B.x-cam.x,dz=B.z-cam.z,d2=dx*dx+dz*dz;if(d2>85*85||!sphereIn(FR,B.x,B.y,B.z,3))continue;
    const y=B.y+Math.sin(t*2.1+B.i)*0.12,a=t*1.7+B.i,tl=0.28*Math.sin(t*1.3+B.i);
    BO.push(B.x,y,B.z,a,0.4,0.62,0.4,0,CLG[0],CLG[1],CLG[2],M.EMIS,tl);
    let q=rotP(0,0.41,0,a,0,tl);BO.push(B.x+q[0],y+q[1],B.z+q[2],a,0.17,0.24,0.17,0,CLG[0]*0.8,CLG[1]*0.8,CLG[2]*0.8,M.EMIS,tl);
    q=rotP(0,0.58,0,a,0,tl);BO.push(B.x+q[0],y+q[1],B.z+q[2],a,0.2,0.11,0.2,0,CLK[0],CLK[1],CLK[2],M.PLAIN,tl);
    BO.push(B.x,y,B.z,a,0.42,0.15,0.42,0,CLP[0],CLP[1],CLP[2],M.EMIS,tl);
    const s=a*2.3;BO.push(B.x+Math.sin(s)*0.75,y+0.2+Math.sin(t*5+B.i)*0.25,B.z+Math.cos(s)*0.75,s,0.08,0.08,0.08,0.785,1,1,1,M.EMIS);
    const far=clamp((Math.sqrt(d2)-15)/30,0,1),gs=2.6+far*3.6,gk=1+far*0.5;BG.push(B.x,y,B.z,0,gs,gs,gs,0,0.1*gk,0.42*gk,0.34*gk,M.GLOW); // grows with distance: a spark at ~40 m
    if(B.gy!=null)BG.push(B.x,B.gy+(B.k==='b'?0.08:0.05),B.z,0,2.2,0.02,2.2,0,0.25,0.9,0.75,M.RING);}
  if(CL.paid>=1&&CL.clock>=CL.crateAt){const dx=CRATE.x-cam.x,dz=CRATE.z-cam.z;if(dx*dx+dz*dz<70*70){const gy=ground(CRATE.x,CRATE.z);
    BO.push(CRATE.x,gy+0.32,CRATE.z,0.3,0.95,0.62,0.62,0,0.55,0.38,0.2,M.PLAIN);BO.push(CRATE.x,gy+0.65,CRATE.z,0.3,1.0,0.07,0.66,0,0.45,0.3,0.16,M.PLAIN);
    BO.push(CRATE.x,gy+0.32,CRATE.z,0.3,0.2,0.64,0.64,0,CLG[0],CLG[1],CLG[2],M.EMIS);
    BG.push(CRATE.x,gy+0.6,CRATE.z,0,2,2,2,0,0.1,0.36,0.3,M.GLOW);BG.push(CRATE.x,gy+0.05,CRATE.z,0,2.4,0.02,2.4,0,0.25,0.9,0.75,M.RING);}}
}
// ---- phone: a 城市收集品 section in 记录, with the 藏宝图 ----
function clNearest(k){const pp=player.car||player;return BOTTLES.filter(B=>!CL.got[B.id]).map(B=>({B,d:Math.hypot(B.x-pp.x,B.z-pp.z)})).sort((a,b)=>a.d-b.d).slice(0,k);}
function clBuyMap(){if(CL.map||G.money<CL_MAP_PRICE)return false;G.money-=CL_MAP_PRICE;CL.map=1;sfx('coin');save();clSave();return true;}
{const _rec=phRec;
  phRec=function(L){_rec(L);const n=clCount(),h=el('div','phH','城市收集品 · 漂流瓶 '+n+'/'+CL_N);h.id='phCl';L.appendChild(h);
    L.appendChild(el('div','phN','发光的漂流瓶藏在城里各处，地图上不显示：小巷、坡顶、角落、码头，有的要飞车，有的要开船。每个 $'+CL_EACH+'。'));
    const g=el('div','phG');for(const T of CL_TIERS){const ok=CL.paid>=CL_TIERS.indexOf(T)+1,c=el('div','phC'+(ok?' ok':''));c.appendChild(el('b',null,T.n+' 个 · '+T.name));
      c.appendChild(document.createTextNode((ok?'✓ 已解锁 · ':'+$'+fmt(T.cash)+' · ')+T.desc));g.appendChild(c);}L.appendChild(g);
    if(n>=CL_N)return;
    if(!CL.map){phRow(L,'藏宝图 · $'+fmt(CL_MAP_PRICE),'买下后这里会列出离你最近的 10 个还没找到的漂流瓶在哪个区',G.money>=CL_MAP_PRICE?'买':'钱不够',
        G.money>=CL_MAP_PRICE?()=>{if(clBuyMap()){phoneTab('rec');const e=$('phCl'),Lc=$('phL');if(e&&Lc)Lc.scrollTop=e.offsetTop-8;}}:null);return;}
    L.appendChild(el('div','phN','藏宝图 · 离你最近的还没找到的：'));
    for(const {B,d} of clNearest(10))phRow(L,B.d,'约 '+(Math.round(d/10)*10)+' 米'+(B.k==='b'?' · 要开船':B.k==='a'?' · 在半空，要飞车':B.k==='r'?' · 在坡顶上':''));};
  const note=document.querySelector('#help .note');if(note)note.appendChild(document.createTextNode(' 城里还藏着 30 个发光的漂流瓶（地图上不显示），找齐 10 / 20 / 30 个各有奖励；手机「记录」看进度，也能买藏宝图。'));}
HOOKS.step.push(clStep);HOOKS.draw.push(clDraw);
HOOKS.reset.push(()=>{if(CL.paid>=2)G.armor=100;});
HOOKS.ib.collect={CL,BOTTLES,CRATE,HAIWU,CL_TIERS,clTake,clSave,clCrate,clBuyMap,clNearest,clCount};
