// ================= 秘籍: classic cheat codes. Type them on a keyboard while playing, or pick them from the phone's 记录 page =================
const CHEATS=[
 {c:'TIEWAN',n:'钢铁之躯',d:'满血，防弹衣加满',f:()=>{player.hp=100;G.armor=100;player.hurtT=0;}},
 {c:'HUOLI',n:'火力全开',d:'所有武器和弹药',f:()=>{for(const [k,a] of [['pistol',120],['smg',240],['shotgun',48]])if(WEAPONS[k])giveGun(k,a);
   if(WEAPONS.bat&&!G.arms.bat)G.arms.bat={mag:0,ammo:0};if(WEAPONS.molotov){if(!G.arms.molotov)G.arms.molotov={mag:0,ammo:0};G.arms.molotov.mag=Math.max(G.arms.molotov.mag,10);}
   G.wi=WEAPONS.smg?'smg':'pistol';save();}},
 {c:'QINGBAI',n:'清清白白',d:'通缉清零',f:()=>{G.heat=0;G.bustT=0;G.seenT=99;G.knownT=0;G.evade=0;for(const o of cars)if(o.mode==='police'&&o.chase){o.chase=false;o.leave=[ri(0,N),ri(0,N)];}}},
 {c:'NAOSHI',n:'闹市',d:'通缉加两星',f:()=>{addHeat(Math.min(5,heatLevel()+2)-G.heat+0.05);}},
 {c:'SAICHE',n:'说走就走',d:'面前出现一辆跑车',f:()=>{const p=player,fx=Math.sin(p.car?p.car.h:p.h),fz=Math.cos(p.car?p.car.h:p.h);
   let d=6;for(;d<16;d+=2)if(!pointBlocked(p.x+fx*d,p.z+fz*d,1.4)&&!overWater(p.x+fx*d,p.z+fz*d))break;
   if(d>=16){toast('前面没地方放车','r');return false;}const c=new Car('sports',p.x+fx*d,p.z+fz*d,p.car?p.car.h:p.h,'parked');cars.push(c);}},
 {c:'XIAYU',n:'说变就变',d:'换个天气',f:()=>{G.weather=(G.weather+1)%3;G.weatherT=3*HOUR_SEC;}},
 {c:'YESHEN',n:'日夜颠倒',d:'白天变夜晚，夜晚变白天',f:()=>{G.hour=(G.hour>=6.5&&G.hour<19)?22:11;}},
];
const CHEAT={buf:'',used:kv('cheats')||{n:0}};
function useCheat(ch){
  if(G.state!=='play'&&G.state!=='pause')return;
  if(ch.f()===false)return;
  CHEAT.used.n++;kvSet('cheats',CHEAT.used);sfx('ok');banner('秘籍「'+ch.n+'」',ch.d,'y');
}
addEventListener('keydown',e=>{if(G.state!=='play'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const m=/^Key([A-Z])$/.exec(e.code);if(!m)return;
  CHEAT.buf=(CHEAT.buf+m[1]).slice(-10);for(const ch of CHEATS)if(CHEAT.buf.endsWith(ch.c)){CHEAT.buf='';useCheat(ch);e.stopImmediatePropagation();e.preventDefault();return;}
  // mid-code: swallow the letter so it doesn't pause, open the map or press E while typing
  for(let k=2;k<=CHEAT.buf.length;k++){const t=CHEAT.buf.slice(-k);if(CHEATS.some(ch=>ch.c.startsWith(t))){e.stopImmediatePropagation();e.preventDefault();return;}}},true);
function phCheat(L){L.appendChild(el('div','phH','秘籍'));
  L.appendChild(el('div','phN','电脑上边玩边直接打字母就能用（不用按回车）；手机点「用」。用过 '+CHEAT.used.n+' 次。'));
  for(const ch of CHEATS)phRow(L,ch.c+' · '+ch.n,ch.d,'用',()=>{closePhone();setPaused(false);useCheat(ch);});}
{const nb=document.createElement('button');nb.dataset.t='cheat';nb.textContent='秘籍';PHONE.querySelector('.phNav').insertBefore(nb,$('phX'));nb.onclick=()=>phoneTab('cheat');
  const _tab=phoneTab;phoneTab=function(t){if(t!=='cheat')return _tab(t);
    PH.tab=t;for(const b of PHONE.querySelectorAll('.phNav button[data-t]'))b.classList.toggle('on',b.dataset.t===t);
    const hh=Math.floor(G.hour),mi=Math.floor((G.hour-hh)*60);$('phT').textContent=String(hh).padStart(2,'0')+':'+String(mi).padStart(2,'0');$('phM').textContent='$'+fmt(G.money);
    const L=$('phL');L.textContent='';L.scrollTop=0;phCheat(L);};}
HOOKS.ib.cheat={CHEATS,CHEAT,useCheat};
