// ================= photo mode: from the pause menu, hide the HUD, turn the camera round the player (or the car),
// pick the hour, save the picture as a PNG with a small "铁湾 Iron Bay" in the corner. The game stays paused throughout. =================
const PHO={on:false,yaw:0,pt:0.25,d:8,h0:0,ptr:new Map(),pd:0,bar:null,msgT:0};
{
  const css=document.createElement('style');
  css.textContent=`#app.photo>*:not(#gl):not(#photoBar){visibility:hidden!important}
#photoBar{position:absolute;left:0;right:0;margin:0 auto;bottom:calc(10px + var(--sb));z-index:30;display:none;width:fit-content;max-width:calc(100% - 24px);
 background:var(--pan);padding:8px 14px;border-radius:14px;font-size:15px}
#photoBar .r{display:flex;gap:8px 14px;align-items:center;justify-content:center;flex-wrap:wrap}
#photoBar label{display:flex;gap:8px;align-items:center}
#photoBar input{width:150px}
#photoBar .btn{min-height:40px;padding:0 16px;font-size:15px}
@media (max-height:460px){#photoBar{padding:6px 10px}#photoBar .btn{min-height:36px}#phHint{display:none}}
#phHint{text-align:center;font-size:12px;opacity:.72;margin-top:4px}`;
  document.head.appendChild(css);
  const bar=document.createElement('div');bar.id='photoBar';
  bar.innerHTML='<div class="r"><label>时间 <input type="range" id="phHr" min="0" max="2390" step="10" aria-label="拍照时间"><b id="phHrT"></b></label>'
    +'<button class="btn" id="phSave">保存图片</button><button class="btn o" id="phX">退出拍照</button></div><div id="phHint"></div>';
  $('app').appendChild(bar);PHO.bar=bar;
  const b=document.createElement('button');b.className='btn o';b.id='photoBtn';b.textContent='拍照';
  const row=document.querySelector('#pause .row');if(row)row.appendChild(b);b.onclick=()=>photoOn();
  const hr=bar.querySelector('#phHr');
  hr.addEventListener('input',()=>{G.hour=+hr.value/100;photoClock();});
  bar.querySelector('#phSave').onclick=()=>photoSave();bar.querySelector('#phX').onclick=()=>photoOff();
  for(const el of [bar])el.addEventListener('pointerdown',e=>e.stopPropagation());
  // drag to turn, two fingers or the wheel to come closer or go further
  cv.addEventListener('pointerdown',e=>{if(!PHO.on)return;PHO.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});PHO.pd=0;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!PHO.on||!PHO.ptr.has(e.pointerId))return;const p=PHO.ptr.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(PHO.ptr.size===1){PHO.yaw-=dx*0.006;PHO.pt=clamp(PHO.pt+dy*0.004,-0.12,1.35);}
    else{const [a,c]=[...PHO.ptr.values()],d=Math.hypot(a.x-c.x,a.y-c.y);if(PHO.pd>0)PHO.d=clamp(PHO.d*PHO.pd/Math.max(d,1),1.8,70);PHO.pd=d;}});
  const up=e=>{PHO.ptr.delete(e.pointerId);PHO.pd=0;};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{if(!PHO.on)return;e.preventDefault();PHO.d=clamp(PHO.d*Math.exp(e.deltaY*0.0012),1.8,70);},{passive:false});
  addEventListener('keydown',e=>{if(!PHO.on)return;
    if(e.code==='Escape'||e.code==='KeyP'){e.stopImmediatePropagation();photoOff();}
    else if(e.code==='Enter'){e.stopImmediatePropagation();photoSave();}},true);
}
function photoRef(){return player.car||player;}
function photoClock(){const h=((G.hour%24)+24)%24,m=Math.floor(h%1*60);$('phHrT').textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(m).padStart(2,'0');}
function photoHint(t){$('phHint').textContent=t||(useTouch?'单指拖动转镜头，双指缩放':'拖动鼠标转镜头，滚轮缩放 · 回车保存 · Esc 退出');}
function photoOn(){
  if(G.state!=='pause'||PHO.on)return;PHO.on=true;PHO.h0=G.hour;
  const r=photoRef(),dx=cam.x-r.x,dz=cam.z-r.z,dh=Math.hypot(dx,dz)||1;
  PHO.yaw=Math.atan2(-dx,-dz);PHO.d=clamp(Math.hypot(dh,cam.y-(r.y||0)),3,30);PHO.pt=clamp(Math.atan2(cam.y-(r.y||0)-1,dh),-0.05,1.2);
  $('pause').hidden=true;$('app').classList.add('photo');PHO.bar.style.display='block';
  $('phHr').value=Math.round((((G.hour%24)+24)%24)*100);photoClock();photoHint();cam.shot=photoCam;
}
function photoOff(){
  if(!PHO.on)return;PHO.on=false;PHO.ptr.clear();G.hour=PHO.h0;if(cam.shot===photoCam)cam.shot=null;
  $('app').classList.remove('photo');PHO.bar.style.display='none';if(G.state==='pause')$('pause').hidden=false;
}
function photoCam(){
  if(!PHO.on)return false;const r=photoRef(),car=player.car,ty=(r.y||0)+(car?car.m.h*0.55:1.1);
  const fx=Math.sin(PHO.yaw),fz=Math.cos(PHO.yaw),ch=Math.cos(PHO.pt)*PHO.d,cy=Math.sin(PHO.pt)*PHO.d;
  cam.x=r.x-fx*ch;cam.z=r.z-fz*ch;cam.y=Math.max(ty+cy,ground(cam.x,cam.z)+0.35);
  for(const c of cars){if(c===car)continue;const dx=cam.x-c.x,dz=cam.z-c.z;if(dx*dx+dz*dz>64)continue;   // never inside a parked car: go over its roof
    const sn=Math.sin(c.h),cs=Math.cos(c.h),al=dx*sn+dz*cs,sd=dx*cs-dz*sn;if(Math.abs(al)<c.m.l/2+0.9&&Math.abs(sd)<c.m.w/2+0.9)cam.y=Math.max(cam.y,(c.y||0)+c.m.h+0.45);}cam.tx=r.x;cam.tz=r.z;cam.ty=ty;cam.inCar=false;
  if(PHO.msgT>0&&performance.now()>PHO.msgT){PHO.msgT=0;photoHint();}
  return true;
}
function photoSave(){
  if(!PHO.on)return;
  try{
    updateCamera(0);render();
    const w=cv.width,h=cv.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(cv,0,0);
    const s=Math.max(13,Math.round(h*0.026));x.font=`700 ${s}px "PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif`;x.textAlign='right';x.textBaseline='bottom';
    x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=s*0.4;x.fillStyle='rgba(255,255,255,.9)';x.fillText('铁湾 Iron Bay',w-s*0.9,h-s*0.7);
    c.toBlob(bl=>{if(!bl){photoHint('这个浏览器存不了图片');PHO.msgT=performance.now()+2500;return;}
      const a=document.createElement('a'),d=new Date();a.href=URL.createObjectURL(bl);
      a.download=`ironbay-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}${String(d.getSeconds()).padStart(2,'0')}.png`;
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      photoHint('图片已保存');PHO.msgT=performance.now()+2000;},'image/png');
  }catch(e){photoHint('保存没成功');PHO.msgT=performance.now()+2500;}
}
HOOKS.ib.photoOn=photoOn;HOOKS.ib.photoOff=photoOff;HOOKS.ib.photoSave=photoSave;HOOKS.ib.PHO=PHO;
