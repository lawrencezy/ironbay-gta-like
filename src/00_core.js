// ================= core: constants, math, shared state =================
const VER='0.8.21'
// extension points for feature modules: push functions here instead of editing the main loop
//  step(dt) while playing · draw() each frame · hud(dt) each frame · ctx() returns {label,fn} or null · reset() on respawn
//  map(c,to,dpr,big) draws on the minimap (big=false) / big map (big=true) · ib: extra test hooks merged into window.__ib
const HOOKS={step:[],draw:[],hud:[],ctx:[],reset:[],map:[],ib:{}};
// a small persistent store per feature, separate from the main save: kv(name) reads, kvSet(name,obj) writes
function kv(name){try{return JSON.parse(localStorage.getItem('ironbay.'+name)||'null');}catch(e){return null;}}
function kvSet(name,obj){try{localStorage.setItem('ironbay.'+name,JSON.stringify(obj));}catch(e){}};
const TAU=Math.PI*2,PI=Math.PI,HPI=Math.PI/2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;return d;};
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const dampAng=(a,b,k,dt)=>a+angDiff(a,b)*(1-Math.exp(-k*dt));
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R0=mulberry32(77031);
const rnd=Math.random;
const ri=(a,b,r=rnd)=>a+Math.floor(r()*(b-a+1));
const pick=(a,r=rnd)=>a[Math.floor(r()*a.length)];
const C3=h=>[((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255];
const mulC=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const mixC=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const fmt=n=>Math.round(n).toLocaleString('en-US');
const css=c=>`rgb(${c[0]*255|0},${c[1]*255|0},${c[2]*255|0})`;

// city layout: N x N blocks, roads R wide, grid pitch P
const N=12,R=14,P=56,BS=P-R,SW=3,LANE=3.0,W=N*P;
const XMIN=-18,XMAX=W+18,ZMIN=-18,ZMAX=W+40;
const CANAL_J=8,CANAL0=CANAL_J*P+R/2+2,CANAL1=(CANAL_J+1)*P-R/2-2;
const M={PLAIN:0,BLD:1,BLD2:2,ROADX:3,ROADZ:4,INTER:5,WATER:6,EMIS:7,GLASS:8,GRASS:9,SHADOW:10,GLOW:11,CONE:12,SMOKE:13,SAND:14,NLAMP:15,CONT:16,RING:17,BEAM:18,PARK:19,CONC:20,SIGN:21,RAIN:22,SKID:23};
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]],OPP=[1,0,3,2];
const inGrid=(k,m)=>k>=0&&k<=N&&m>=0&&m<=N;
const IS_TOUCH=matchMedia('(pointer:coarse)').matches;
// point on the sidewalk of block (i,j): side 0 west, 1 east, 2 north, 3 south
function sidePt(i,j,side,off=0,inset=1.5){
  const x0=i*P+R/2,x1=(i+1)*P-R/2,z0=j*P+R/2,z1=(j+1)*P-R/2,cx=(x0+x1)/2,cz=(z0+z1)/2;
  if(side===0)return {x:x0+inset,z:cz+off};if(side===1)return {x:x1-inset,z:cz+off};
  if(side===2)return {x:cx+off,z:z0+inset};return {x:cx+off,z:z1-inset};
}

// shared game state (filled in by the other modules)
const G={state:'title',money:0,heat:0,hour:18.9,startHour:16,simT:0,seenT:0,bustT:0,evade:0,polSpawnT:0,overT:0,nitro:1,drift:0,driftIdle:0,air:0,
  stats:{missions:0,stolen:0,escaped:0,drift:0,top:0,lamps:0,jumps:0,story:0},rs:1,qi:IS_TOUCH?1:2,sound:true,music:0.6,drive:'pedal',camSens:1,showFps:false,tips:{},
  story:0,weather:0,weatherT:0,wet:0,cloud:0.35,rainK:0,lastSeen:null,searchR:0,radio:0,camMode:0,
  up:{eng:0,grip:0,nit:0,arm:0},photos:{},wp:null,arms:{},wi:'fist',armor:0};
const QUAL=[
  {name:'低',dpr:1,dist:230,traffic:16,peds:14,shadow:0,shR:0,post:false,msaa:0,clouds:0},
  {name:'中',dpr:1.5,dist:320,traffic:22,peds:22,shadow:1024,shR:70,post:true,msaa:0,clouds:1},
  {name:'高',dpr:2,dist:440,traffic:28,peds:30,shadow:2048,shR:100,post:true,msaa:4,clouds:1}];
let Q=QUAL[G.qi];

// ---- mat4 (column major) ----
const m4={
 persp(o,fy,a,n,f){const t=1/Math.tan(fy/2),nf=1/(n-f);o.fill(0);o[0]=t/a;o[5]=t;o[10]=(f+n)*nf;o[11]=-1;o[14]=2*f*n*nf;return o;},
 ortho(o,l,r,b,t,n,f){o.fill(0);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o;},
 look(o,ex,ey,ez,tx,ty,tz){let zx=ex-tx,zy=ey-ty,zz=ez-tz,l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
  let xx=zz,xy=0,xz=-zx;l=Math.hypot(xx,xz);if(l<1e-6){xx=1;xz=0;l=1;}xx/=l;xz/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  o[0]=xx;o[1]=yx;o[2]=zx;o[3]=0;o[4]=xy;o[5]=yy;o[6]=zy;o[7]=0;o[8]=xz;o[9]=yz;o[10]=zz;o[11]=0;
  o[12]=-(xx*ex+xy*ey+xz*ez);o[13]=-(yx*ex+yy*ey+yz*ez);o[14]=-(zx*ex+zy*ey+zz*ez);o[15]=1;return o;},
 mul(o,a,b){for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;},
 inv(o,a){const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
  const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
  let det=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!det)return o;det=1/det;
  o[0]=(a11*b11-a12*b10+a13*b09)*det;o[1]=(a02*b10-a01*b11-a03*b09)*det;o[2]=(a31*b05-a32*b04+a33*b03)*det;o[3]=(a22*b04-a21*b05-a23*b03)*det;
  o[4]=(a12*b08-a10*b11-a13*b07)*det;o[5]=(a00*b11-a02*b08+a03*b07)*det;o[6]=(a32*b02-a30*b05-a33*b01)*det;o[7]=(a20*b05-a22*b02+a23*b01)*det;
  o[8]=(a10*b10-a11*b08+a13*b06)*det;o[9]=(a01*b08-a00*b10-a03*b06)*det;o[10]=(a30*b04-a31*b02+a33*b00)*det;o[11]=(a21*b02-a20*b04-a23*b00)*det;
  o[12]=(a11*b07-a10*b09-a12*b06)*det;o[13]=(a00*b09-a01*b07+a02*b06)*det;o[14]=(a31*b01-a30*b03-a32*b00)*det;o[15]=(a20*b03-a21*b01+a22*b00)*det;return o;}
};
function frustum(m,out){
  const r=(i,a,b,c,d)=>{const l=Math.hypot(a,b,c)||1;out[i]=a/l;out[i+1]=b/l;out[i+2]=c/l;out[i+3]=d/l;};
  r(0,m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]);r(4,m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]);
  r(8,m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]);r(12,m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]);
  r(16,m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14]);r(20,m[3]-m[2],m[7]-m[6],m[11]-m[10],m[15]-m[14]);
}
function sphereIn(f,x,y,z,rad){for(let i=0;i<24;i+=4)if(f[i]*x+f[i+1]*y+f[i+2]*z+f[i+3]<-rad)return false;return true;}
// same rotation order as the shaders: roll (z), then pitch (x), then yaw (y)
const RP=[0,0,0];
function rotP(x,y,z,yw,pt,rl){
  const cr=Math.cos(rl),sr=Math.sin(rl),x1=x*cr-y*sr,y1=x*sr+y*cr;
  const cp=Math.cos(pt),sp=Math.sin(pt),y2=y1*cp-z*sp,z2=y1*sp+z*cp;
  const cy=Math.cos(yw),sy=Math.sin(yw);RP[0]=x1*cy+z2*sy;RP[1]=y2;RP[2]=-x1*sy+z2*cy;return RP;
}
const $=id=>document.getElementById(id);
