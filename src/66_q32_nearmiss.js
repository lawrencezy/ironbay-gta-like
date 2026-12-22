// ================= 擦肩而过 chains: the old near-miss bonus (90_main: pass close and fast, $20) now chains =================
// Each near miss within 4 s of the last one raises the chain, and pays $20 times the chain. Any crash loses it.
// Instead of a toast, a glowing line above the speedometer counts the chain. Best chain in kv('nearmiss').
const NM={chain:0,lastT:-99,best:0,el:null,showT:0};
{const s=kv('nearmiss');if(s&&typeof s.best==='number'&&isFinite(s.best))NM.best=Math.max(0,Math.floor(s.best));}
{const st=document.createElement('style');st.textContent='#nmLine{position:absolute;right:calc(18px + var(--sr));bottom:calc(128px + var(--sb));font:800 20px/1 var(--st);color:#7dfcff;text-shadow:0 0 8px rgba(40,220,255,.7),0 2px 3px #000;opacity:0;transform:scale(.9);transition:opacity .25s,transform .15s;pointer-events:none;letter-spacing:.5px;white-space:nowrap}#nmLine.on{opacity:1;transform:scale(1)}#nmLine.pop{transform:scale(1.18)}';document.head.appendChild(st);
  NM.el=document.createElement('div');NM.el.id='nmLine';($('hud')||$('app')).appendChild(NM.el);}
function nmHit(){
  NM.chain=G.simT-NM.lastT<=4?NM.chain+1:1;NM.lastT=G.simT;const cash=20*NM.chain;G.money+=cash;NM.showT=2.4;sfx('coin');
  if(NM.chain>NM.best){NM.best=NM.chain;kvSet('nearmiss',{best:NM.best});}
  NM.el.textContent='擦肩而过'+(NM.chain>1?' ×'+NM.chain:'')+'  +$'+cash;NM.el.classList.add('pop');setTimeout(()=>NM.el.classList.remove('pop'),150);
  if(NM.chain===2&&!G.tips.nearmiss){TIPS.nearmiss=u=>'贴着别的车擦过去不碰到能连击：4 秒内接着擦，赏钱一次比一次多，一撞就断';tip('nearmiss');}}
function nmStep(dt){
  const c=player.car;NM.showT-=dt;
  if(NM.chain&&(G.simT-NM.lastT>4||!c||c.hitCd>0.15)){NM.chain=0;if(c&&c.hitCd>0.15)NM.showT=0;}
  const on=NM.showT>0;if(NM.el._on!==on){NM.el._on=on;NM.el.classList.toggle('on',on);}}
HOOKS.step.push(nmStep);
HOOKS.reset.push(()=>{NM.chain=0;NM.showT=0;});
Object.assign(HOOKS.ib,{NM,nmHit});
