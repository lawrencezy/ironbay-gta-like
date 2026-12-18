// ================= cinematic camera during story dialogue, look-back button, their settings =================
// While a story line is on screen and the player stands still, the camera drifts into a slow shot of them (orbit, over
// the shoulder, a low portrait); any input or movement gives the normal camera back at once. Setting: kv('fun').cine.
const FUNSET={cine:true};{const s=kv('fun');if(s&&typeof s.cine==='boolean')FUNSET.cine=s.cine;}
const DCAM={still:0,line:null,shot:null,n:0};
function idleForDialogue(dt){
  const c=player.car,moving=c?c.spd>1.2||inp.gas>0.05||inp.brk>0.05||Math.abs(inp.x)>0.1:Math.hypot(player.vx,player.vz)>0.4||Math.hypot(inp.x,inp.y)>0.1||player.state!=='foot';
  if(moving||inp.fire||cam.dragT>0)DCAM.still=0;else DCAM.still+=dt;
  return DCAM.still>0.6;
}
// how much of the way from (ax,ay,az) to (bx,by,bz) is free of buildings
function camClear(ax,ay,az,bx,by,bz){for(let i=1;i<=8;i++){const t=i/8,x=lerp(ax,bx,t),y=lerp(ay,by,t),z=lerp(az,bz,t);query(x,z,0.4,QB);
  for(const o of QB)if(o.k==='b'&&o.top>y&&x>o.x0-0.4&&x<o.x1+0.4&&z>o.z0-0.4&&z<o.z1+0.4)return Math.max(0.25,(i-1)/8);}return 1;}
function dialogueCam(dt){
  if(!FUNSET.cine||G.state!=='play'||!DLG.cur||!MS||!MS.story||!idleForDialogue(dt)){DCAM.shot=null;return false;}
  const tg=player.car||player,inCar=!!player.car,hy=tg.y+(inCar?1.1:1.45);
  if(DCAM.line!==DLG.cur||!DCAM.shot){DCAM.line=DLG.cur;const prev=DCAM.shot;
    DCAM.shot={k:DCAM.n++%3,t:0,a0:cam.yaw+(DCAM.n%2?0.7:-0.7),fx:prev?prev.x:cam.x,fy:prev?prev.y:cam.y,fz:prev?prev.z:cam.z,ftx:prev?prev.tx:cam.tx,fty:prev?prev.ty:cam.ty,ftz:prev?prev.tz:cam.tz};}
  const S=DCAM.shot;S.t+=dt;const h=inCar?tg.h:player.h;let x,y,z,tx=tg.x,ty=hy,tz=tg.z,r;
  if(S.k===0){r=inCar?8.5:5.2;const a=S.a0+S.t*0.11;x=tg.x-Math.sin(a)*r;z=tg.z-Math.cos(a)*r;y=hy+(inCar?1.6:0.5);}
  else if(S.k===1){const s=inCar?2.6:0.9,b=inCar?5.5:2.2;x=tg.x-Math.sin(h)*b+Math.cos(h)*s;z=tg.z-Math.cos(h)*b-Math.sin(h)*s;y=hy+(inCar?0.9:0.25);
    tx=tg.x+Math.sin(h)*9;tz=tg.z+Math.cos(h)*9;ty=hy-0.2;r=b;}
  else{const a=h+0.55+S.t*0.03;r=inCar?6.5:3.1;x=tg.x+Math.sin(a)*r;z=tg.z+Math.cos(a)*r;y=hy-(inCar?0.2:0.35);}
  const asp=cv.clientWidth/Math.max(1,cv.clientHeight),pk=clamp((1-asp)/0.55,0,1),rs=1+pk*0.35;x=tg.x+(x-tg.x)*rs;z=tg.z+(z-tg.z)*rs;  /* tall phone screens: step back a little */
  const f=camClear(tg.x,hy,tg.z,x,y,z);x=lerp(tg.x,x,f);z=lerp(tg.z,z,f);y=lerp(hy,y,f);
  const k=sstep(0,0.9,S.t);
  cam.x=lerp(S.fx,x,k);cam.y=lerp(S.fy,y,k);cam.z=lerp(S.fz,z,k);cam.tx=lerp(S.ftx,tx,k);cam.ty=lerp(S.fty,ty,k);cam.tz=lerp(S.ftz,tz,k);
  S.x=cam.x;S.y=cam.y;S.z=cam.z;S.tx=cam.tx;S.ty=cam.ty;S.tz=cam.tz;
  cam.fov=damp(cam.fov,clamp(2*Math.atan(Math.tan(0.62)/asp),0.6,1.05+pk*0.3),2,dt);cam.occ=1;
  return true;
}
function cineHud(dt){
  // the dialogue camera takes the camera only when nothing else has it
  if(!cam.shot&&FUNSET.cine&&G.state==='play'&&DLG.cur&&MS&&MS.story){if(idleForDialogue(dt))cam.shot=dialogueCam;}
  else if(cam.shot!==dialogueCam)DCAM.still=0;
  // look back: a hold button while driving in a chase or a race
  const c=player.car,lb=$('tLook');if(lb){const want=useTouch&&!!c&&!c.dead&&(heatLevel()>0||!!(MS&&(MS.cps||(MS.ents&&MS.ents.rivals))));if(lb._s!==want){lb._s=want;lb.hidden=!want;if(!want){btn.lb=false;lb.classList.remove('on');}}}
}
{const b=document.createElement('button');b.className='tb';b.id='tLook';b.hidden=true;b.textContent='后视';b.setAttribute('aria-label','按住看后面');($('touch')||$('app')).appendChild(b);
  const st=document.createElement('style');st.textContent='#tLook{right:calc(300px + var(--sr));bottom:calc(96px + var(--sb));width:52px;height:52px;font-size:13px}';document.head.appendChild(st);
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();btn.lb=true;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(_){}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{btn.lb=false;b.classList.remove('on');});}
// pause menu: a switch for the dialogue camera; the help card learns about B
{const o=document.createElement('div');o.className='opt';o.innerHTML='<span>剧情镜头<small>对话时站着不动，镜头会慢慢转到你身上</small></span><div class="seg" id="cineSeg"><button data-c="1">开</button><button data-c="0">关</button></div>';
  ($('opts')||document.querySelector('#pause .card')||$('app')).appendChild(o);const seg=o.querySelector('.seg'),sync=()=>{for(const b of seg.children)b.classList.toggle('on',(b.dataset.c==='1')===FUNSET.cine);};
  for(const b of seg.children)b.onclick=()=>{FUNSET.cine=b.dataset.c==='1';kvSet('fun',FUNSET);sync();};sync();
  const ul=document.querySelectorAll('#help .cols ul')[1];if(ul){const li=document.createElement('li');li.innerHTML='按住 <span class="k">B</span> 看后面（被追或比赛时手机上有「后视」）';ul.appendChild(li);}
  const note=document.querySelector('#help .note');if(note)note.appendChild(document.createTextNode(' 金色标志的坡道是特技飞跃，一共 10 个：冲上去够快会慢动作，落进黄框才算。完成第一个剧情任务后，「外」饭点到外卖、「医」铁湾中心医院和「计」计时赛也会开放。暂停里的「手机」可以回放剧情任务、看各种记录、给想去的地方设标记点。'));}
HOOKS.hud.push(cineHud);HOOKS.ib.FUNSET=FUNSET;HOOKS.ib.DCAM=DCAM;HOOKS.ib.dialogueCam=dialogueCam;
