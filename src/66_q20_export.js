// ================= 港口收车单: the docks buy three kinds of car at a time; steal one off the street and drive it onto the quay =================
// The list is shown on the big map's corner and announced the first time you sit in a car it wants. Pay scales with the car's
// condition. Deliver all three and the buyer adds a bonus and writes a new list. The car is shipped: it is taken away.
const EXP_PAY={compact:700,sedan:850,suv:1000,sports:1600,van:900,pickup:950,muscle:1300,taxi:800,moto:750,truck:1200,scooter:450};
const EXP_ALL=Object.keys(EXP_PAY);
const EXP_AT={x:684.5,z:290,h:0};   // on the quay between two cranes, beside the coast road
const EXP={list:[],got:[],n:0,earned:0,lists:0,seen:null};
function expNew(){const pool=EXP_ALL.filter(m=>m!=='truck'||Math.random()<0.5);const out=[];
  while(out.length<3&&pool.length){const i=Math.floor(Math.random()*pool.length);out.push(pool.splice(i,1)[0]);}
  EXP.list=out;EXP.got=[false,false,false];}
{const s=kv('export');if(s&&Array.isArray(s.list)&&s.list.length===3&&s.list.every(m=>EXP_PAY[m])&&Array.isArray(s.got)){
  EXP.list=s.list.slice();EXP.got=s.list.map((_,i)=>!!s.got[i]);EXP.n=Math.max(0,s.n|0);EXP.earned=Math.max(0,s.earned|0);EXP.lists=Math.max(0,s.lists|0);}
 else expNew();}
const expSave=()=>kvSet('export',{list:EXP.list,got:EXP.got,n:EXP.n,earned:EXP.earned,lists:EXP.lists});
const expName=m=>(typeof GAR_NAMES!=='undefined'&&GAR_NAMES[m])||m;
function expWant(c){if(!c||c.mine||c.dead||c.mission||c.mode==='police'||(typeof isChop==='function'&&isChop(c)))return -1;
  for(let i=0;i<3;i++)if(!EXP.got[i]&&EXP.list[i]===c.model)return i;return -1;}
const expPrice=c=>Math.round(EXP_PAY[c.model]*(0.4+0.6*clamp(c.hp/(c.hpMax||100),0,1))/10)*10;
const expNear=(pp,r)=>Math.hypot(pp.x-EXP_AT.x,pp.z-EXP_AT.z)<r;
function expCtx(pp){const c=player.car;if(MS||G.story<1||!c||!expNear(pp,7))return null;const i=expWant(c);
  if(i<0)return c.mine||c.dead?null:{label:'收车单上没有这款车',fn:()=>toast('这次要的是：'+expLeft(),'r')};
  if(heatLevel()>0)return {label:'被盯着，先甩掉警察',fn:()=>toast('买家不收被警察追着的车','r')};
  return {label:'交车：'+expName(c.model)+' $'+expPrice(c),fn:expSell};}
const expLeft=()=>EXP.list.filter((m,i)=>!EXP.got[i]).map(expName).join('、');
function expSell(){
  const c=player.car,i=expWant(c);if(i<0)return;const pay=expPrice(c);
  exitCar(true);const k=cars.indexOf(c);if(k>=0)cars.splice(k,1);
  const p=player;p.x=EXP_AT.x-3.2;p.z=EXP_AT.z;p.y=ground(p.x,p.z);
  EXP.got[i]=true;EXP.n++;EXP.earned+=pay;G.money+=pay;G.stats.stolen=(G.stats.stolen|0)+1;sfx('coin');
  if(EXP.got.every(Boolean)){const bonus=2000;G.money+=bonus;EXP.earned+=bonus;EXP.lists++;
    banner('整单交齐','奖金 $'+bonus+' · 买家写了张新单');setTimeout(()=>{expNew();expSave();toast('新收车单：'+expLeft(),'y');},1800);}
  else banner('交车 +$'+pay,expName(c.model)+' 装船了 · 还差：'+expLeft());
  EXP.seen=null;expSave();save();
}
function expStep(){
  if(G.state!=='play'||G.story<1||MS)return;const c=player.car;
  if(c&&c!==EXP.seen&&expWant(c)>=0){EXP.seen=c;toast('港口收车单要这辆'+expName(c.model)+'：开到港口码头交车','y');
    if(!G.tips.export){TIPS.export=u=>'港口收车单：街上偷到单子上的车，开到地图上的「收」点'+(u?'点按钮':'按 E')+'交车，车况越好钱越多';tip('export');}}
}
function expDraw(){
  if(G.state==='title'||G.story<1||MS)return;const c=player.car;if(expWant(c)<0||!expNear(c,90))return;
  // a green box on the quay, pulsing, while you sit in a car the list wants
  const {x,z,h}=EXP_AT,fx=Math.sin(h),fz=Math.cos(h),rx=fz,rz=-fx,y=ground(x,z)+0.04,L=3.2,Wd=1.7,k=0.75+0.25*Math.sin(G.simT*4),col=[0.2*k,1*k,0.45*k];
  BO.push(x+fx*L,y,z+fz*L,h,Wd*2+0.2,0.05,0.2,0,...col,M.EMIS);BO.push(x-fx*L,y,z-fz*L,h,Wd*2+0.2,0.05,0.2,0,...col,M.EMIS);
  BO.push(x+rx*Wd,y,z+rz*Wd,h,0.2,0.05,L*2,0,...col,M.EMIS);BO.push(x-rx*Wd,y,z-rz*Wd,h,0.2,0.05,L*2,0,...col,M.EMIS);
  BO.push(x,y+3.2+0.3*Math.sin(G.simT*3),z,G.simT,0.5,0.5,0.5,0,...col,M.EMIS);   // a beacon you can see from the road
}
function expMap(cx,to,dpr,big){
  if(G.story<1||(MS&&!big))return;const R2=cx.canvas.width/2,ir=(big?9:6)*dpr,[sx,sy]=to(EXP_AT.x,EXP_AT.z);
  const hot=expWant(player.car)>=0;if(!big&&!hot&&Math.hypot(sx-R2,sy-R2)>R2-ir-2)return;
  let ax=sx,ay=sy;if(!big){const d=Math.hypot(sx-R2,sy-R2),m=R2-ir-2;if(d>m){ax=R2+(sx-R2)/d*m;ay=R2+(sy-R2)/d*m;}}   // pinned to the rim while you drive a wanted car
  iconChar(cx,ax,ay,ir,'收',hot?'#36e07a':'#2a9d5c');
  if(big){const w=cx.canvas.width/dpr,f=Math.round((w>450?13:11)*dpr),x0=8*dpr,y0=cx.canvas.height-8*dpr;cx.font=`600 ${f}px ${FONT_ZH}`;cx.textAlign='left';cx.textBaseline='middle';
    const lines=['港口收车单'].concat(EXP.list.map((m,i)=>(EXP.got[i]?'✓ ':'· ')+expName(m)+' $'+EXP_PAY[m]));
    const bw=Math.max(...lines.map(t=>cx.measureText(t).width))+12*dpr,bh=lines.length*f*1.35+6*dpr;cx.fillStyle='rgba(8,12,16,.72)';cx.fillRect(x0-6*dpr,y0-bh+f*0.55,bw,bh);
    lines.forEach((t,i)=>{const y=y0-(lines.length-1-i)*f*1.35;cx.lineWidth=3*dpr;cx.strokeStyle='rgba(0,0,0,.65)';cx.strokeText(t,x0,y);cx.fillStyle=i?(t[0]==='✓'?'#8a8f96':'#fff'):'#36e07a';cx.fillText(t,x0,y);});
    cx.textAlign='center';}
}
HOOKS.ctx.push(expCtx);HOOKS.step.push(expStep);HOOKS.draw.push(expDraw);HOOKS.map.push(expMap);
Object.assign(HOOKS.ib,{EXP,expSell,expNew});
