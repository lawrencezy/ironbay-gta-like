// ================= effects: particles, skid marks, breakable props, weather =================
const parts=[],props=[];
function emit(o){if(parts.length>=420)parts.shift();o.t=0;parts.push(o);}
function fxp(kind,x,y,z,vx=0,vz=0){
  if(kind==='spark')for(let i=0;i<6;i++)emit({x,y,z,vx:vx*0.3+(rnd()-0.5)*8,vy:2+rnd()*4,vz:vz*0.3+(rnd()-0.5)*8,life:0.3+rnd()*0.3,s0:0.14,s1:0.03,c:[1,0.85,0.45],m:M.EMIS,g:14});
  else if(kind==='smoke')emit({x:x+(rnd()-0.5)*0.6,y,z:z+(rnd()-0.5)*0.6,vx:vx*0.2+(rnd()-0.5),vy:1.4+rnd(),vz:vz*0.2+(rnd()-0.5),life:1.8,s0:0.7,s1:2.6,c:[0.3,0.3,0.32],m:M.SMOKE,g:-0.3,a0:0.55});
  else if(kind==='tire')emit({x,y:y+0.3,z,vx:(rnd()-0.5)*1.5,vy:0.5+rnd()*0.5,vz:(rnd()-0.5)*1.5,life:0.9,s0:0.5,s1:2.1,c:[0.85,0.85,0.88],m:M.SMOKE,g:-0.2,a0:0.3});
  else if(kind==='dust')emit({x,y:y+0.3,z,vx:(rnd()-0.5)*3,vy:0.8+rnd(),vz:(rnd()-0.5)*3,life:1.1,s0:0.6,s1:2.4,c:[0.78,0.68,0.5],m:M.SMOKE,g:-0.1,a0:0.4});
  else if(kind==='fire')emit({x:x+(rnd()-0.5)*0.8,y,z:z+(rnd()-0.5)*0.8,vx:(rnd()-0.5),vy:2+rnd()*2,vz:(rnd()-0.5),life:0.5+rnd()*0.3,s0:1.1,s1:0.3,c:[1,0.45,0.1],m:M.GLOW,g:-1});
  else if(kind==='nitro')emit({x,y,z,vx,vy:0.3,vz,life:0.2,s0:0.6,s1:0.15,c:[0.35,0.6,1],m:M.GLOW,g:0});
  else if(kind==='water')emit({x:x+(rnd()-0.5)*0.3,y,z:z+(rnd()-0.5)*0.3,vx:(rnd()-0.5)*2.2,vy:7+rnd()*3,vz:(rnd()-0.5)*2.2,life:1.1,s0:0.22,s1:0.5,c:[0.75,0.85,0.95],m:M.SMOKE,g:9.8,a0:0.6});
  else if(kind==='splash')for(let i=0;i<14;i++)emit({x,y,z,vx:(rnd()-0.5)*8,vy:4+rnd()*5,vz:(rnd()-0.5)*8,life:1,s0:0.5,s1:1.3,c:[0.85,0.92,1],m:M.SMOKE,g:9.8,a0:0.7});
  else if(kind==='boom'){
    for(let i=0;i<26;i++)emit({x,y:y+0.5,z,vx:(rnd()-0.5)*14,vy:2+rnd()*9,vz:(rnd()-0.5)*14,life:0.5+rnd()*0.5,s0:1.8,s1:0.4,c:[1,0.5,0.12],m:M.GLOW,g:6});
    for(let i=0;i<14;i++)emit({x:x+(rnd()-0.5)*2,y:y+1,z:z+(rnd()-0.5)*2,vx:(rnd()-0.5)*4,vy:2+rnd()*3,vz:(rnd()-0.5)*4,life:2.6,s0:1.5,s1:5,c:[0.18,0.18,0.2],m:M.SMOKE,g:-0.5,a0:0.75});
    for(let i=0;i<10;i++)emit({x,y:y+0.8,z,vx:(rnd()-0.5)*16,vy:4+rnd()*8,vz:(rnd()-0.5)*16,life:1.6,s0:0.35,s1:0.3,c:[0.15,0.15,0.16],m:M.PLAIN,g:18});
  }
}
function partsStep(dt){
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt;if(p.t>=p.life){parts.splice(i,1);continue;}
    p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<0.08&&p.g>0){p.y=0.08;p.vy*=-0.3;p.vx*=0.7;p.vz*=0.7;}
    const dr=Math.exp(-dt*(p.m===M.SMOKE?0.8:0.3));p.vx*=dr;p.vz*=dr;}
}
function partsDraw(){
  for(const p of parts){const u=p.t/p.life,s=lerp(p.s0,p.s1,u);
    if(p.m===M.SMOKE)BA.push(p.x,p.y,p.z,p.t*0.7,s,s,s,0,p.c[0],p.c[1],p.c[2],M.SMOKE+clamp(p.a0*(1-u),0,1)*0.95);
    else if(p.m===M.GLOW){const k=1-u;BG.push(p.x,p.y,p.z,0,s,s,s,0,p.c[0]*k,p.c[1]*k,p.c[2]*k,M.GLOW);}
    else BO.push(p.x,p.y,p.z,p.t*5,s,s,s,p.t*4,p.c[0],p.c[1],p.c[2],p.m);}
}
// ---- skid marks: ring buffer of short dark strips on the ground ----
const SKN=520,SKD=new Float32Array(SKN*6);let skI=0,skN=0;
function addSkid(x,z,y,h,len,a){const o=(skI%SKN)*6;SKD[o]=x;SKD[o+1]=y;SKD[o+2]=z;SKD[o+3]=h;SKD[o+4]=len;SKD[o+5]=G.simT+a;skI++;skN=Math.min(SKN,skN+1);}
function skidsFor(c,dt){
  const sl=Math.abs(c.slip),sp=c.spd,hard=c.brake>0.6&&(c.vfs||0)>8,spin=c.gas>0.9&&sp<6&&c.mode==='player'&&c.brake>0.5;
  if(c.air||c.m.k==='moto'||!(sl>3.5&&sp>6||hard||(c.hb&&sp>5)||spin)){c.skL=null;return;}
  const fx=Math.sin(c.h),fz=Math.cos(c.h),bx=c.x-fx*(c.m.l*0.5-0.8),bz=c.z-fz*(c.m.l*0.5-0.8);
  for(const s of [-1,1]){const x=bx+fz*s*(c.m.w/2-0.15),z=bz-fx*s*(c.m.w/2-0.15),key=s<0?'skA':'skB',p=c[key];
    if(p){const d=Math.hypot(x-p[0],z-p[1]);if(d>0.5){addSkid((x+p[0])/2,(z+p[1])/2,c.y+0.025,Math.atan2(x-p[0],z-p[1]),d,0.55);c[key]=[x,z];}}else c[key]=[x,z];}
  c.skL=1;
}
function skidsDraw(){
  for(let i=0;i<skN;i++){const o=i*6,age=G.simT-SKD[o+5]+0.55,a=clamp(0.55-age/60,0,0.55);if(a<=0.01)continue;
    const dx=SKD[o]-cam.x,dz=SKD[o+2]-cam.z;if(dx*dx+dz*dz>14400)continue;
    BA.push(SKD[o],SKD[o+1],SKD[o+2],SKD[o+3],0.26,0.01,SKD[o+4]+0.05,0,a,0,0,M.SKID);}
}
// ---- breakable street props: lamps, bins, hydrants ----
function knockProp(o,c){
  if(!o.on)return;o.on=false;o.col.on=false;SO.show(o.tag,false);if(o.kind==='lamp')SG.show(o.tag,false);
  const sp=c.spd;
  if(o.kind==='lamp'){props.push({kind:'pole',x:o.x,z:o.z,h:Math.atan2(c.vx,c.vz),p:0,vp:1.2+sp*0.06,o});fxp('spark',o.x,1,o.z,c.vx,c.vz);sfx('clang',Math.min(1,sp/20));if(c===player.car)G.stats.lamps++;}
  else if(o.kind==='bin'){props.push({kind:'bin',x:o.x,y:0.6,z:o.z,vx:c.vx*0.8+(rnd()-0.5)*3,vy:4+sp*0.15,vz:c.vz*0.8+(rnd()-0.5)*3,h:rnd()*TAU,p:0,vp:(rnd()-0.5)*12,o});sfx('thud',0.6);}
  else if(o.kind==='hyd'){props.push({kind:'hyd',x:o.x,z:o.z,t:0,o});fxp('splash',o.x,0.8,o.z);sfx('clang',0.6);}
  c.vx*=0.9;c.vz*=0.9;
}
function propsStep(dt){
  for(const q of props){
    if(q.kind==='pole'){if(q.p<HPI-0.03){q.vp+=5*dt;q.p=Math.min(HPI-0.03,q.p+q.vp*dt);}}
    else if(q.kind==='bin'){if(q.y>0.45||q.vy>0){q.vy-=18*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.p+=q.vp*dt;if(q.y<0.45){q.y=0.45;q.vy*=-0.25;q.vx*=0.6;q.vz*=0.6;q.vp*=0.5;}}}
    else if(q.kind==='hyd'){q.t+=dt;if(q.t<18&&rnd()<dt*40)fxp('water',q.x,0.9,q.z);}
  }
}
function propsDraw(){
  for(const q of props){
    if(q.kind==='pole'){const sp=Math.sin(q.p),cp=Math.cos(q.p),Ln=5.6;BO.push(q.x+Math.sin(q.h)*sp*Ln/2,0.15+cp*Ln/2+0.11,q.z+Math.cos(q.h)*sp*Ln/2,q.h,0.22,Ln,0.22,q.p,PL.metal[0],PL.metal[1],PL.metal[2],M.PLAIN);}
    else if(q.kind==='bin')BO.push(q.x,q.y,q.z,q.h,0.56,0.85,0.56,q.p,PL.bin[0],PL.bin[1],PL.bin[2],M.PLAIN);
    else if(q.kind==='hyd'){BO.push(q.x,0.25,q.z,0,0.3,0.2,0.3,0,PL.hyd[0],PL.hyd[1],PL.hyd[2],M.PLAIN);if(q.t<18)BA.push(q.x,0.05,q.z,0,4,0.02,4,0,0.25,0,0,M.SHADOW);}
  }
}
function propsRestore(pp){
  for(const o of BREAK)if(!o.on&&Math.hypot(o.x-pp.x,o.z-pp.z)>200){o.on=true;o.col.on=true;SO.show(o.tag,true);if(o.kind==='lamp')SG.show(o.tag,true);}
  for(let i=props.length-1;i>=0;i--)if(props[i].o.on)props.splice(i,1);
}
// ---- weather: clear / cloudy / rain, with rain streaks around the camera ----
const RAIN_N=420,RAIN=new Float32Array(RAIN_N*3);for(let i=0;i<RAIN_N;i++){RAIN[i*3]=(rnd()-0.5)*60;RAIN[i*3+1]=rnd()*24;RAIN[i*3+2]=(rnd()-0.5)*60;}
const WEATHER_NAMES=['晴','多云','雨'];
function weatherStep(dt){
  G.weatherT-=dt;
  if(G.weatherT<=0){G.weatherT=(2+rnd()*3)*HOUR_SEC;const w=G.weather,r=rnd();
    G.weather=w===0?(r<0.6?0:r<0.88?1:2):w===1?(r<0.4?0:r<0.7?1:2):(r<0.2?0:r<0.7?1:2);}
  const tc=[0.32,0.72,0.95][G.weather],tr=G.weather===2?1:0;
  G.cloud=damp(G.cloud,tc,0.05,dt);G.rainK=damp(G.rainK,tr,0.06,dt);G.wet=G.rainK>G.wet?damp(G.wet,G.rainK,0.2,dt):damp(G.wet,G.rainK,0.015,dt);
  if(G.rainK>0.6&&rnd()<dt*0.025){G.flash=0.25;setTimeout(()=>sfx('thunder'),600+rnd()*1500);}
  if(G.flash>0)G.flash-=dt;
}
function rainDraw(dt){
  const k=G.rainK;if(k<0.03)return;const n=Math.floor(RAIN_N*k*(Q.dist>300?1:0.6)),fall=24*dt,cx=cam.x,cz=cam.z,cy=cam.y;
  const c=0.16+0.1*(1-ENV.nt);
  for(let i=0;i<n;i++){const o=i*3;RAIN[o+1]-=fall;if(RAIN[o+1]<-4){RAIN[o+1]+=26;RAIN[o]=(rnd()-0.5)*60;RAIN[o+2]=(rnd()-0.5)*60;}
    BG.push(cx+RAIN[o],cy-6+RAIN[o+1],cz+RAIN[o+2],0,0.025,0.9,0.025,0.12,c,c*1.05,c*1.15,M.RAIN);}
}
