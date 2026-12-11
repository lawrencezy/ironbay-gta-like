// ================= core: math, constants, renderer =================
const TAU=Math.PI*2,PI=Math.PI,HPI=Math.PI/2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;return d;};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R0=mulberry32(77031);
const rnd=Math.random;
const ri=(a,b,r=rnd)=>a+Math.floor(r()*(b-a+1));
const pick=(a,r=rnd)=>a[Math.floor(r()*a.length)];
const C3=h=>[((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255];
const mulC=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const mixC=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const fmt=n=>Math.round(n).toLocaleString('en-US');

// city layout: N x N blocks, roads R wide, grid pitch P
const N=12,R=12,P=52,BS=P-R,SW=3,LANE=2.6,W=N*P;
const XMIN=-16,XMAX=W+16,ZMIN=-16,ZMAX=W+38;
const CANAL_J=8,CANAL0=CANAL_J*P+R/2+2,CANAL1=(CANAL_J+1)*P-R/2-2;
const M={PLAIN:0,BLD:1,BLD2:2,ROADX:3,ROADZ:4,INTER:5,WATER:6,EMIS:7,GLASS:8,GRASS:9,SHADOW:10,GLOW:11,CONE:12,SMOKE:13,SAND:14,NLAMP:15,CONT:16,RING:17,BEAM:18,PARK:19,CONC:20};
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]],OPP=[1,0,3,2];
const inGrid=(k,m)=>k>=0&&k<=N&&m>=0&&m<=N;
const IS_TOUCH=matchMedia('(pointer:coarse)').matches;

// ---- mat4 (column major) ----
const m4={
 persp(o,fy,a,n,f){const t=1/Math.tan(fy/2),nf=1/(n-f);o.fill(0);o[0]=t/a;o[5]=t;o[10]=(f+n)*nf;o[11]=-1;o[14]=2*f*n*nf;return o;},
 look(o,ex,ey,ez,tx,ty,tz){let zx=ex-tx,zy=ey-ty,zz=ez-tz,l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
  let xx=zz,xy=0,xz=-zx;l=Math.hypot(xx,xz)||1;xx/=l;xz/=l;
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
  r(0,m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]);
  r(4,m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]);
  r(8,m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]);
  r(12,m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]);
  r(16,m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14]);
  r(20,m[3]-m[2],m[7]-m[6],m[11]-m[10],m[15]-m[14]);
}
function sphereIn(f,x,y,z,rad){for(let i=0;i<24;i+=4)if(f[i]*x+f[i+1]*y+f[i+2]*z+f[i+3]<-rad)return false;return true;}

// ---- WebGL2 ----
const cv=document.getElementById('gl');
const gl=cv.getContext('webgl2',{antialias:!IS_TOUCH,alpha:false,powerPreference:'high-performance'});
if(!gl){document.getElementById('nogl').hidden=false;document.getElementById('title').hidden=true;throw new Error('WebGL2 unavailable');}

const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;
layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;layout(location=4) in vec4 iC;
uniform mat4 uVP;
out vec3 vW;out vec3 vN;out vec3 vL;out vec3 vLN;
flat out vec4 vC;flat out vec3 vS;flat out float vSd;
void main(){
 vec3 lp=aP*iB.xyz;
 float cy=cos(iA.w),sy=sin(iA.w),cp=cos(iB.w),sp=sin(iB.w);
 vec3 p=vec3(lp.x,lp.y*cp-lp.z*sp,lp.y*sp+lp.z*cp);
 vec3 n=vec3(aN.x,aN.y*cp-aN.z*sp,aN.y*sp+aN.z*cp);
 p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
 n=vec3(n.x*cy+n.z*sy,n.y,-n.x*sy+n.z*cy);
 vec3 w=p+iA.xyz;
 vW=w;vN=n;vL=lp;vLN=aN;vC=iC;vS=max(iB.xyz,vec3(1e-4));
 vSd=fract(sin(dot(iA.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
 gl_Position=uVP*vec4(w,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 vW;in vec3 vN;in vec3 vL;in vec3 vLN;
flat in vec4 vC;flat in vec3 vS;flat in float vSd;
uniform vec3 uCam,uSun,uSunC,uAmbS,uAmbG,uFog,uHor;
uniform float uFogK,uFogS,uT,uNt,uGlow;
out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 float mw=vC.w+0.001;int m=int(floor(mw));float prm=fract(mw);
 vec3 N=normalize(vN);vec3 col=vC.rgb,em=vec3(0.);float sp=0.;
 vec3 V=uCam-vW;float dist=length(V);V/=dist;
 float fog=1.-exp(-pow(max(dist-uFogS,0.)*uFogK,2.));
 vec3 q=vL/(vS*0.5);
 if(m==10){float r=length(q.xz);o=vec4(0.,0.,0.,(1.-smoothstep(0.3,1.,r))*vC.r*(1.-fog));return;}
 if(m==13){vec3 t=q-vLN*dot(q,vLN);float r=length(t);float a=(1.-smoothstep(0.15,1.,r))*prm;
  vec3 c=col*(mix(uAmbG,uAmbS,0.7)+uSunC*0.45);o=vec4(mix(c,uFog,fog),a*(1.-fog*0.7));return;}
 if(m==11||m==12||m==17||m==18){float I;
  if(m==11){vec3 t=q-vLN*dot(q,vLN);I=pow(max(1.-length(t),0.),1.6);}
  else if(m==17){float r=length(q.xz);I=smoothstep(0.66,0.86,r)*(1.-smoothstep(0.9,1.,r))+0.14*max(1.-r,0.);}
  else if(m==12){float t=clamp(q.z*0.5+0.5,0.,1.);float w=abs(abs(vLN.y)>0.5?q.x:q.y);I=(1.-t)*(1.-smoothstep(0.25,1.,w/(0.3+0.7*t)));I*=I;}
  else{float w=abs(abs(vLN.x)>0.5?q.z:q.x);float t=clamp(q.y*0.5+0.5,0.,1.);I=max(1.-w,0.)*pow(1.-t,1.3);}
  o=vec4(col*I*uGlow*(1.-fog),1.);return;}
 if(m==7){o=vec4(mix(col,uFog,fog*0.75),1.);return;}
 float ao=1.;
 if(m==1||m==2){
  float v=vL.y+vS.y*0.5;
  if(abs(vLN.y)<0.5){
   bool fx=abs(vLN.x)>0.5;float wd=fx?vS.z:vS.x;float u=(fx?vL.z:vL.x)+wd*0.5;
   float cw=m==1?2.7:3.8,ch=m==1?3.4:3.1;
   float nc=max(1.,floor(wd/cw));float cw2=wd/nc;
   vec2 cell=vec2(floor(u/cw2),floor(v/ch));vec2 f=vec2(fract(u/cw2),fract(v/ch));
   float wx=m==1?0.1:0.27,wy=m==1?0.2:0.28;
   float win=step(wx,f.x)*step(f.x,1.-wx)*step(wy,f.y)*step(f.y,0.86);
   win*=step(ch*0.95,v)*step(v,vS.y-0.7);
   float fid=dot(vLN,vec3(3.,0.,7.));
   float hh=h21(cell+vec2(vSd*91.7+fid,vSd*37.3));
   float lit=step(0.52,hh)*uNt;
   float fr=pow(1.-max(dot(N,V),0.),3.);
   vec3 gls=mix(vec3(0.12,0.17,0.23),uHor,0.3+0.5*fr);
   vec3 warm=mix(vec3(1.,0.76,0.42),vec3(0.78,0.9,1.),step(0.82,h21(cell+7.31)));
   col=mix(col,gls,win);em+=gls*win*0.2*(1.-uNt)+warm*win*lit*(0.75+0.5*h21(cell+2.13));sp=win*0.9;
   if(m==1){float g=step(0.45,v)*step(v,ch*0.82)*step(0.06,fract(u/4.))*step(fract(u/4.),0.94);col=mix(col,gls*0.9,g);em+=vec3(1.,0.84,0.6)*g*uNt*0.55;sp=max(sp,g*0.9);}
  }else col*=0.78;
  if(prm<0.5)ao=0.7+0.3*clamp(v/4.,0.,1.);
 }else if(m==3||m==4){
  bool ax=m==3;float acr=ax?vL.z:vL.x,lo=ax?vL.x:vL.z;float hw=(ax?vS.z:vS.x)*0.5,hl=(ax?vS.x:vS.z)*0.5;
  col=vec3(0.2,0.205,0.22)*(0.9+0.1*h21(floor(vW.xz*1.7)));
  col=mix(col,vec3(0.92,0.71,0.13),step(abs(abs(acr)-0.2),0.08));
  col=mix(col,vec3(0.84),step(abs(abs(acr)-(hw-0.45)),0.09));
  float sg=ax?1.:-1.;
  float st=step(hl-1.25,lo)*step(lo,hl-0.7)*step(0.35,acr*sg)+step(lo,-hl+1.25)*step(-hl+0.7,lo)*step(0.35,-acr*sg);
  col=mix(col,vec3(0.86),min(st,1.)*step(abs(acr),hw-0.7));sp=0.08;
 }else if(m==5){
  col=vec3(0.2,0.205,0.22)*(0.9+0.1*h21(floor(vW.xz*1.7)));
  float hx=vS.x*0.5,hz=vS.z*0.5;float dx=hx-abs(vL.x),dz=hz-abs(vL.z);
  float a=step(0.5,dx)*step(dx,2.9)*step(0.5,fract(vL.z*0.9))*step(2.95,dz);
  float b=step(0.5,dz)*step(dz,2.9)*step(0.5,fract(vL.x*0.9))*step(2.95,dx);
  col=mix(col,vec3(0.86),max(a,b));sp=0.08;
 }else if(m==6){
  vec2 p=vW.xz;float t=uT;
  vec3 n=normalize(vec3(sin(p.x*0.23+t*1.3)*0.05+sin(p.x*0.61+p.y*0.37+t*2.3)*0.03,1.,cos(p.y*0.19+t*1.1)*0.05+cos(p.x*0.41-p.y*0.53+t*1.9)*0.03));
  N=n;float fr=pow(1.-max(dot(n,V),0.),4.);
  col=mix(vec3(0.03,0.16,0.21),vec3(0.05,0.27,0.31),0.5+0.5*sin(p.x*0.03+p.y*0.05+t*0.2));
  em=uHor*(0.05+0.36*fr);sp=2.2;
 }else if(m==8){float fr=pow(1.-max(dot(N,V),0.),3.);col=vec3(0.05,0.07,0.1);em=uHor*(0.15+0.6*fr);sp=1.2;}
 else if(m==9){col*=0.84+0.24*h21(floor(vW.xz*0.9));}
 else if(m==14){col*=0.93+0.1*h21(floor(vW.xz*2.1));}
 else if(m==15){em=col*uNt*1.6;col*=0.55;}
 else if(m==16){if(abs(vLN.y)<0.5){bool fx=abs(vLN.x)>0.5;float u=fx?vL.z:vL.x;col*=0.8+0.2*step(0.5,fract(u*2.6));}}
 else if(m==19){col=vec3(0.22,0.225,0.24)*(0.92+0.08*h21(floor(vW.xz*1.7)));float row=abs(abs(vL.z)-7.5);
  col=mix(col,vec3(0.82),step(fract(vW.x/3.),0.06)*step(row,2.8)*step(abs(vL.x),vS.x*0.5-2.));}
 else if(m==20){col*=0.9+0.1*h21(floor(vW.xz/2.6));col*=1.-0.16*max(step(fract(vW.x/2.6),0.04),step(fract(vW.z/2.6),0.04));}
 float dif=max(dot(N,uSun),0.);
 vec3 amb=mix(uAmbG,uAmbS,N.y*0.5+0.5);
 vec3 c=col*(amb+uSunC*dif)*ao;
 if(sp>0.){vec3 H=normalize(uSun+V);c+=uSunC*pow(max(dot(N,H),0.),70.)*sp*0.6;}
 c+=em;
 o=vec4(mix(c,uFog,fog),1.);
}`;
const SKY_VS=`#version 300 es
layout(location=0) in vec2 aP;out vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,0.,1.);}`;
const SKY_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;
uniform mat4 uIVP;uniform vec3 uCam,uSunD,uSunC,uZen,uHor;uniform float uNt,uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 vec4 w=uIVP*vec4(vP,1.,1.);vec3 d=normalize(w.xyz/w.w-uCam);
 float y=d.y;
 vec3 c=mix(uHor,uZen,smoothstep(-0.02,0.55,y));
 float s=max(dot(d,uSunD),0.);
 c+=uSunC*(pow(s,900.)*5.+pow(s,10.)*0.22)*smoothstep(-0.12,0.02,uSunD.y);
 float mn=max(dot(d,normalize(vec3(-0.35,0.62,-0.45))),0.);
 c+=vec3(0.85,0.9,1.)*(pow(mn,1800.)*2.5+pow(mn,40.)*0.04)*uNt;
 if(uNt>0.01&&y>0.04){vec2 g=d.xz/(y+0.35)*240.;float st=h21(floor(g));c+=vec3(step(0.9968,st)*uNt*smoothstep(0.04,0.3,y)*(0.55+0.45*sin(uT*2.7+st*91.)));}
 o=vec4(c,1.);
}`;
function mkProg(vs,fs,names){const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(const n of names)u[n]=gl.getUniformLocation(p,n);return {p,u};}
const BOX=mkProg(VS,FS,['uVP','uCam','uSun','uSunC','uAmbS','uAmbG','uFog','uHor','uFogK','uFogS','uT','uNt','uGlow']);
const SKY=mkProg(SKY_VS,SKY_FS,['uIVP','uCam','uSunD','uSunC','uZen','uHor','uNt','uT']);

// unit cube
const cubeV=[],cubeI=[];
[[1,0,0,0,0,-1,0,1,0],[-1,0,0,0,0,1,0,1,0],[0,1,0,1,0,0,0,0,-1],[0,-1,0,1,0,0,0,0,1],[0,0,1,1,0,0,0,1,0],[0,0,-1,-1,0,0,0,1,0]].forEach((f,i)=>{
  const [nx,ny,nz,ax,ay,az,bx,by,bz]=f;
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])cubeV.push(nx*.5+ax*.5*s+bx*.5*t,ny*.5+ay*.5*s+by*.5*t,nz*.5+az*.5*s+bz*.5*t,nx,ny,nz);
  const o=i*4;cubeI.push(o,o+1,o+2,o,o+2,o+3);});
const cubeVB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cubeVB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cubeV),gl.STATIC_DRAW);
const cubeIB=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cubeIB);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(cubeI),gl.STATIC_DRAW);
function mkVAO(ib){const v=gl.createVertexArray();gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER,cubeVB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cubeIB);
  gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let k=0;k<3;k++){gl.enableVertexAttribArray(2+k);gl.vertexAttribPointer(2+k,4,gl.FLOAT,false,48,k*16);gl.vertexAttribDivisor(2+k,1);}
  gl.bindVertexArray(null);return v;}
const skyVAO=gl.createVertexArray();gl.bindVertexArray(skyVAO);
const skyVB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyVB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

// dynamic instance batch
class Batch{
  constructor(cap){this.cap=cap;this.f=new Float32Array(cap*12);this.n=0;this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.f.byteLength,gl.DYNAMIC_DRAW);this.vao=mkVAO(this.buf);}
  push(x,y,z,yw,sx,sy,sz,pt,r,g,b,m){if(this.n>=this.cap)return;const o=this.n++*12,f=this.f;f[o]=x;f[o+1]=y;f[o+2]=z;f[o+3]=yw;f[o+4]=sx;f[o+5]=sy;f[o+6]=sz;f[o+7]=pt;f[o+8]=r;f[o+9]=g;f[o+10]=b;f[o+11]=m;}
  pc(x,y,z,yw,sx,sy,sz,pt,c,m){this.push(x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m);}
  draw(){if(!this.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.f,0,this.n*12);gl.bindVertexArray(this.vao);gl.drawElementsInstanced(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0,this.n);}
}
// static, chunked instance set
class StaticSet{
  constructor(list){
    const CH=72;
    const items=list.map(e=>({e,k:Math.max(e[4],e[6])>100?-1:Math.floor((e[0]+120)/CH)*100+Math.floor((e[2]+120)/CH)}));
    items.sort((a,b)=>a.k-b.k);
    const f=new Float32Array(Math.max(1,items.length)*12);this.tags=new Map();this.chunks=[];let cur=null;
    items.forEach((o,i)=>{const e=o.e;for(let j=0;j<12;j++)f[i*12+j]=e[j];
      if(e[12]!=null){let a=this.tags.get(e[12]);if(!a)this.tags.set(e[12],a=[]);a.push(i);}
      if(!cur||cur.k!==o.k){cur={k:o.k,start:i,count:0,x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,z0:1e9,z1:-1e9};this.chunks.push(cur);}
      cur.count++;const ex=Math.hypot(e[4],e[5],e[6])/2;
      cur.x0=Math.min(cur.x0,e[0]-ex);cur.x1=Math.max(cur.x1,e[0]+ex);cur.y0=Math.min(cur.y0,e[1]-ex);cur.y1=Math.max(cur.y1,e[1]+ex);cur.z0=Math.min(cur.z0,e[2]-ex);cur.z1=Math.max(cur.z1,e[2]+ex);});
    for(const c of this.chunks){c.cx=(c.x0+c.x1)/2;c.cy=(c.y0+c.y1)/2;c.cz=(c.z0+c.z1)/2;c.r=Math.hypot(c.x1-c.x0,c.y1-c.y0,c.z1-c.z0)/2;}
    this.f=f;this.orig=f.slice();this.n=items.length;
    this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);this.vao=mkVAO(this.buf);
  }
  draw(fr,cx,cz,dd){gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);let n=0;
    for(const c of this.chunks){
      if(c.k!==-1){if(Math.hypot(c.cx-cx,c.cz-cz)-c.r>dd)continue;if(!sphereIn(fr,c.cx,c.cy,c.cz,c.r))continue;}
      for(let k=0;k<3;k++)gl.vertexAttribPointer(2+k,4,gl.FLOAT,false,48,c.start*48+k*16);
      gl.drawElementsInstanced(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0,c.count);n+=c.count;}
    return n;}
  show(tag,vis){const a=this.tags.get(tag);if(!a)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
    for(const i of a){const o=i*12+4;for(let j=0;j<3;j++)this.f[o+j]=vis?this.orig[o+j]:0;gl.bufferSubData(gl.ARRAY_BUFFER,o*4,this.f,o,3);}}
}
const BO=new Batch(9000),BA=new Batch(1500),BG=new Batch(2500);

// sky & light by hour of day
const KF=[[0,0x04070f,0x0b1322,0x6d86b8,0.26,0x26304a,0x101116],[4.6,0x060a16,0x121b30,0x6d86b8,0.24,0x26304a,0x101116],
 [5.8,0x1c2a4a,0x7a5a6a,0xff9a6a,0.15,0x343a52,0x18161a],[6.9,0x3d6aa8,0xf2a46e,0xffb27a,0.55,0x5a6a86,0x2a2420],
 [8.6,0x3f7ccb,0xaecbe6,0xfff0d8,0.74,0x7088a8,0x3a3630],[13,0x3474c4,0xbcd6ec,0xffffff,0.78,0x7890b0,0x3e3a34],
 [16.6,0x3c72b8,0xd8cdb0,0xffe6bc,0.74,0x7086a2,0x3c3630],[18.3,0x34497a,0xf59a5a,0xff8a45,0.6,0x5a5c78,0x352a26],
 [19.2,0x1c2448,0xb0566a,0xff6a50,0.25,0x3a3a58,0x201a1e],[20.2,0x0a1024,0x2a2440,0x6d86b8,0.24,0x262c46,0x101116],
 [24,0x04070f,0x0b1322,0x6d86b8,0.26,0x26304a,0x101116]];
const ENV={zen:[0,0,0],hor:[0,0,0],sunC:[0,0,0],ambS:[0,0,0],ambG:[0,0,0],fog:[0,0,0],sun:[0,1,0],sunD:[0,1,0],nt:0};
function skyEnv(h){
  let i=0;while(i<KF.length-2&&KF[i+1][0]<=h)i++;
  const a=KF[i],b=KF[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);
  const mx=(ia)=>mixC(C3(a[ia]),C3(b[ia]),t);
  ENV.zen=mx(1);ENV.hor=mx(2);const si=lerp(a[4],b[4],t);ENV.sunC=mulC(mx(3),si);ENV.ambS=mulC(mx(5),0.9);ENV.ambG=mulC(mx(6),1.15);
  const dayT=(h-6)/13,ang=dayT*PI,elev=Math.sin(ang);
  const sd=[Math.cos(ang)*0.85,Math.sin(ang),0.5];let l=Math.hypot(...sd);ENV.sunD=sd.map(v=>v/l);
  const md=[-0.35,0.62,-0.45];l=Math.hypot(...md);const mdn=md.map(v=>v/l);
  const k=sstep(-0.1,0.08,elev);const ld=mixC(mdn,ENV.sunD,k);l=Math.hypot(...ld);ENV.sun=ld.map(v=>v/l);
  ENV.nt=1-sstep(-0.06,0.16,elev);
  ENV.fog=mixC(ENV.hor,ENV.zen,0.12);
  return ENV;
}
