// ================= 霓虹底灯: neon underglow for your own car, bought at either garage, colour changed there for free =================
// A row added to the garage's upgrade list (renderShop is wrapped): buy once for $1500, then cycle six colours.
// Drawn under the car you own (c.mine) as a lit strip round the sills and a glow on the road, stronger at night (ENV.nt).
// Turned on and off from the same row. State in kv('neon'): own, col index, on.
const NEON_COLS=[[0xff2fb4,'霓虹粉'],[0x23e6ff,'电光青'],[0x9b4dff,'迷幻紫'],[0x3dff7a,'荧光绿'],[0xff7a1d,'落日橙'],[0xffffff,'冷白']];
const NEON_PRICE=1500,NEO={own:false,col:0,on:true};
{const s=kv('neon');if(s&&typeof s==='object'){NEO.own=!!s.own;NEO.on=s.on!==false;if(Number.isInteger(s.col)&&s.col>=0&&s.col<NEON_COLS.length)NEO.col=s.col;}}
const neoSave=()=>kvSet('neon',NEO);
const neoRGB=()=>{const h=NEON_COLS[NEO.col][0];return [(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];};
renderShop=(orig=>function(){
  orig();if(shopAt===BLACK||!player.car||G.state!=='shop')return;
  const box=$('shopList'),row=document.createElement('div');row.className='opt';
  const info=document.createElement('span');info.innerHTML='<b></b><small></small>';
  info.firstChild.textContent='霓虹底灯'+(NEO.own?'  · '+NEON_COLS[NEO.col][1]:'');
  info.lastChild.textContent=NEO.own?'只装在你自己的车上 · 换颜色不要钱':'车底一圈霓虹灯，夜里开出去整条街都亮 · 装在你自己的车上';
  row.appendChild(info);
  const mk=(t,fn,dis)=>{const b=document.createElement('button');b.className='btn'+(dis?' o':'');b.textContent=t;b.disabled=!!dis;b.onclick=fn;row.appendChild(b);return b;};
  if(!NEO.own)mk('安装 $'+fmt(NEON_PRICE),neoBuy,G.money<NEON_PRICE);
  else{mk('换颜色',()=>{NEO.col=(NEO.col+1)%NEON_COLS.length;NEO.on=true;neoSave();sfx('blip');renderShop();});
    mk(NEO.on?'关灯':'开灯',()=>{NEO.on=!NEO.on;neoSave();sfx('click');renderShop();});}
  box.appendChild(row);
})(renderShop);
function neoBuy(){if(NEO.own||G.money<NEON_PRICE)return;G.money-=NEON_PRICE;NEO.own=true;NEO.on=true;neoSave();sfx('coin');save();
  toast('装好了：在改装店里可以随时换颜色','y');renderShop();}
function neoDraw(){
  if(!NEO.own||!NEO.on||G.state==='title')return;const [r,g,b]=neoRGB(),nt=typeof ENV.nt==='number'?ENV.nt:0.5,k=0.55+0.9*nt;
  for(const c of cars){if(!c.mine||c.dead||c.sunk)continue;const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz>220*220)continue;
    const w=c.m.w,l=c.m.l,cs=Math.cos(c.h),sn=Math.sin(c.h),y=c.y+0.16,fl=0.85+0.15*Math.sin(G.simT*7);
    for(const s of [-1,1])BO.push(c.x+cs*s*w*0.47,y,c.z-sn*s*w*0.47,c.h,0.06,0.05,l*0.8,0,r*k*fl,g*k*fl,b*k*fl,M.EMIS);   // the strips along the sills
    BO.push(c.x+sn*l*0.42,y,c.z+cs*l*0.42,c.h,w*0.8,0.05,0.06,0,r*k,g*k,b*k,M.EMIS);BO.push(c.x-sn*l*0.42,y,c.z-cs*l*0.42,c.h,w*0.8,0.05,0.06,0,r*k,g*k,b*k,M.EMIS);
    const gk=0.25+0.5*nt;BG.push(c.x,c.y+0.08,c.z,c.h,w*1.9,0.25,l*1.35,0,r*gk,g*gk,b*gk,M.GLOW);}
}
HOOKS.draw.push(neoDraw);
Object.assign(HOOKS.ib,{NEO,neoBuy});
