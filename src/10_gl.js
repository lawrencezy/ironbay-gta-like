// ================= renderer: WebGL2, instanced boxes, shadows, post =================
const cv=$('gl');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:true,stencil:false,powerPreference:'high-performance'});
if(!gl){$('nogl').hidden=false;$('title').hidden=true;throw new Error('WebGL2 unavailable');}
const EXT_F=gl.getExtension('EXT_color_buffer_float');
const EXT_A=gl.getExtension('EXT_texture_filter_anisotropic');
const MAX_S=gl.getParameter(gl.MAX_SAMPLES)||0;

const ROT_GLSL=`vec3 rot(vec3 p,float yw,float pt,float rl){
 float cr=cos(rl),sr=sin(rl);p=vec3(p.x*cr-p.y*sr,p.x*sr+p.y*cr,p.z);
 float cp=cos(pt),sp=sin(pt);p=vec3(p.x,p.y*cp-p.z*sp,p.y*sp+p.z*cp);
 float cy=cos(yw),sy=sin(yw);return vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);}`;
const ATLAS_ROWS=32; /* life: sign atlas is 4 x ATLAS_ROWS cells (15_tex.js) */
M.SHOP=24; /* life: shopfront (p1=0, shutters at night), market stall (p1=1, tarp by day), air conditioner (p1=2) */
M.CAR=25; /* meshes: vehicle bodies and wheels - paint, glass, lamps, tyres by the vertex part code (12_mesh.js, 34_carmesh.js) */
M.SOFT=26; /* meshes: matt, lit softly (people, foliage): instance colour x vertex tint */
M.ROOF=27; /* roof meshes: tiled slopes in the instance colour, gable ends in the wall colour packed in p1 */
M.BEACON=30; /* aircraft warning light on a roof mast: dim red by day, slow bright pulse at night (66_q16_roofs.js) */
M.AO=29; /* contact shading on the ground: a strip that darkens toward its local -z side and fades at its ends (66_q13_ao.js) */
M.HOUSE=28; /* house walls: weatherboards, one row of windows with rooms behind, a front door on the side the fraction names
               (.1 -x, .3 +x, .5 -z, .7 +z; +.05: in the last bay instead of the middle one; no fraction: no door, an upper floor) */
// Every instance is a unit shape (a cube, or a mesh from 12_mesh.js) scaled by iB.xyz, turned by yaw iA.w / pitch iB.w / roll iD.x, moved to iA.xyz.
// aC is the per-vertex tint (rgb) and part code (a) of a mesh; cubes leave it at the constant 1,1,1,0.
// A car body (M.CAR) carries its damage in iD.y / iD.z (packed by carBits in 34_carmesh.js): the ends fold in, the sides dent.
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;
layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;layout(location=4) in vec4 iC;layout(location=5) in vec4 iD;
layout(location=6) in vec4 aC;
uniform mat4 uVP,uLVP;uniform float uT;
out vec3 vW;out vec3 vN;out vec3 vL;out vec3 vLN;out vec4 vSh;out vec4 vT;
flat out vec4 vC;flat out vec3 vS;flat out float vSd;flat out vec4 vD;flat out float vPt;
${ROT_GLSL}
void main(){
 vec3 lp=aP*iB.xyz;vec3 ln=aN/max(iB.xyz,vec3(1e-4));float dg=0.;
 if(iC.w>24.5&&iC.w<25.5&&iD.y>0.5){
  int a=int(iD.y+0.5),b=int(iD.z+0.5);
  float f=float(a&31)/22.,r=float((a>>5)&31)/22.,dl=float((a>>10)&31)/22.,dr=float((a>>15)&31)/22.;
  float hl=iB.z*0.5,hw=iB.x*0.5,zl=(float(b&63)/63.-0.5)*iB.z,zr=(float((b>>6)&63)/63.-0.5)*iB.z;
  float kf=min(1.,f*1.5),kr=min(1.,r*1.5);
  float tf=clamp((lp.z-hl+1.3)/1.3,0.,1.),tr=clamp((-lp.z-hl+1.15)/1.15,0.,1.);
  float wr=sin(lp.x*6.1+lp.y*9.3+iA.x*3.)*0.5+0.5,up=smoothstep(0.38,0.62,aP.y);
  lp.z-=kf*tf*tf*(0.3+0.22*wr);lp.z+=kr*tr*tr*(0.26+0.18*wr);
  lp.y+=(kf*sin(tf*3.1416)*(0.07+0.1*wr)+kr*sin(tr*3.1416)*(0.06+0.08*wr))*up;
  lp.x*=1.-0.07*(kf*tf+kr*tr)*wr;
  float low=smoothstep(0.92,0.55,aP.y);
  float sl=exp(-pow((lp.z-zl)/0.62,2.))*min(0.3,dl*0.45)*smoothstep(0.,hw*0.85,lp.x)*low;
  float sr=exp(-pow((lp.z-zr)/0.62,2.))*min(0.3,dr*0.45)*smoothstep(0.,hw*0.85,-lp.x)*low;
  lp.x+=sr-sl;
  dg=clamp(kf*tf*1.3+kr*tr*1.3+(sl+sr)*5.,0.,1.);
 }
 if(iC.w>25.5&&iD.y>0.5){float ph=uT*1.5+iA.x*0.9+iA.z*0.7,k=(aP.y+0.6)*0.035*min(iB.y,3.);lp.x+=sin(ph)*k;lp.z+=cos(ph*0.83+1.3)*k*0.8;}   // leaves sway
 vec3 w=rot(lp,iA.w,iB.w,iD.x)+iA.xyz;vec3 n=rot(normalize(ln),iA.w,iB.w,iD.x);
 vW=w;vN=n;vL=lp;vLN=aN;vC=iC;vS=max(iB.xyz,vec3(1e-4));vD=iD;vT=vec4(aC.rgb,dg);vPt=aC.a;
 vSd=fract(sin(dot(iA.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);
 vSh=uLVP*vec4(w+n*0.07,1.);
 gl_Position=uVP*vec4(w,1.);
}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vW;in vec3 vN;in vec3 vL;in vec3 vLN;in vec4 vSh;in vec4 vT;
flat in vec4 vC;flat in vec3 vS;flat in float vSd;flat in vec4 vD;flat in float vPt;
uniform vec3 uCam,uSun,uSunC,uAmbS,uAmbG,uFog,uHor,uZen;
uniform float uIM,uFogK,uFogS,uT,uNt,uGlow,uEm,uWet,uShK,uShTx;
uniform vec4 uPL[4];uniform vec3 uPC[4],uPD[4];   // coloured lights near the camera: two police light bars, two brake lights. Place, strength; colour; facing (zero: all round)
uniform sampler2DShadow uShadow;uniform sampler2D uAtlas;
out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
// asphalt: fine grain, soft blotches, here and there a darker patch where the road was mended
vec3 asph(vec2 p){float pt=step(0.87,h21(floor(p*vec2(0.21,0.13)+3.7)))*step(0.12,fract(p.x*0.21+3.7))*step(0.1,fract(p.y*0.13+3.7));
 return vec3(0.2,0.205,0.22)*(0.86+0.1*vn(p*2.3)+0.09*vn(p*0.29))*(1.-0.1*pt);}
// the room behind a window (interior mapping): p = where the eye's ray enters, in metres from the lower left corner of the cell sz;
// D = the room's depth; d = the ray (along the wall, up, inward); hr = the room's random number. The colour of what the ray hits:
// back wall (with a door or shelf), side walls, ceiling or floor, darker toward the back.
vec3 roomC(vec2 p,vec2 sz,float D,vec3 d,float hr){
 float tx=d.x>0.?(sz.x-p.x)/max(d.x,1e-4):p.x/max(-d.x,1e-4),ty=d.y>0.?(sz.y-p.y)/max(d.y,1e-4):p.y/max(-d.y,1e-4),tz=D/max(d.z,1e-4),t=min(tx,min(ty,tz));
 vec3 h=vec3(p,0.)+d*t;
 vec3 wall=mix(vec3(0.8,0.73,0.62),vec3(0.58,0.69,0.75),step(0.55,hr))*(0.72+0.4*fract(hr*7.3));
 vec3 c=t==tz?wall:(t==tx?wall*0.76:(d.y>0.?vec3(0.92,0.92,0.88):vec3(0.37,0.32,0.27)));
 if(t==tz){vec2 q=h.xy/sz;c*=1.-0.38*step(abs(q.x-0.25-0.5*fract(hr*13.7)),0.11)*step(q.y,0.66);}
 return c*(1.-0.5*h.z/D);
}
// what a shiny surface mirrors: the sky, a band of far buildings along the horizon (lit windows at night), the road below
vec3 envR(vec3 R){
 float y=R.y;vec3 sky=mix(uHor,uZen,smoothstep(0.,0.6,y));
 float az=atan(R.z,R.x)*5.1,ai=floor(az);float bh=(0.04+0.2*h21(vec2(ai,3.7)))*step(0.25,h21(vec2(ai,9.1)));
 vec3 bld=mix(uAmbG*0.6+uAmbS*0.4,uHor,0.42)+uNt*vec3(0.55,0.4,0.2)*step(0.62,h21(floor(vec2(az*3.,y*46.))))*0.6;
 sky=mix(sky,bld,(1.-smoothstep(bh-0.012,bh+0.012,y))*0.85);
 vec3 gnd=vec3(0.17,0.175,0.19)*(uAmbS*0.9+uSunC*0.6*max(uSun.y,0.))+uAmbG*0.12;
 return mix(gnd,sky,smoothstep(-0.03,0.015,y));
}
// street lamps mirrored at night: they stand at the same two places in every 56 m block (20_world.js), 5.5 m up
float lampsR(vec3 P,vec3 R){
 if(R.y<0.1)return 0.;
 vec2 g=mod(P.xz+R.xz*((5.5-P.y)/R.y),56.),a=g-vec2(32.,49.9),b=g-vec2(49.9,24.);
 return (exp(-dot(a,a)*0.07)+exp(-dot(b,b)*0.07))*smoothstep(0.1,0.3,R.y);
}
float shadowAt(){
 if(uShK<0.001)return 1.;
 vec3 p=vSh.xyz/vSh.w*0.5+0.5;
 if(p.x<0.002||p.x>0.998||p.y<0.002||p.y>0.998||p.z>0.999)return 1.;
 float b=0.0006,t=uShTx;
 float s=texture(uShadow,vec3(p.xy+vec2(-0.7,-0.7)*t,p.z-b))+texture(uShadow,vec3(p.xy+vec2(0.7,-0.7)*t,p.z-b))
  +texture(uShadow,vec3(p.xy+vec2(-0.7,0.7)*t,p.z-b))+texture(uShadow,vec3(p.xy+vec2(0.7,0.7)*t,p.z-b));
 s*=0.25;vec2 e=smoothstep(vec2(0.),vec2(0.08),p.xy)*smoothstep(vec2(1.),vec2(0.92),p.xy);
 return mix(1.,s,e.x*e.y*uShK);
}
void main(){
 float mw=vC.w+0.001;int m=int(floor(mw));float prm=fract(mw);
 vec3 N=normalize(vN);vec3 col=vC.rgb*vT.rgb,em=vec3(0.);float sp=0.,shn=0.,met=0.,wrap=0.;
 vec3 V=uCam-vW;float dist=length(V);V/=dist;
 float fog=1.-exp(-pow(max(dist-uFogS,0.)*uFogK,2.));
 vec3 q=vL/(vS*0.5);
 if(m==10){float r=length(q.xz);o=vec4(0.,0.,0.,(1.-smoothstep(0.3,1.,r))*vC.r*(1.-fog));return;}
 if(m==29){float e=smoothstep(1.,-1.,q.z);o=vec4(0.02,0.02,0.03,vC.r*e*e*smoothstep(1.,0.8,abs(q.x))*(1.-0.4*uShK)*(1.-fog));return;}
 if(m==23){float e=smoothstep(1.,0.6,abs(q.x));o=vec4(0.04,0.04,0.045,vC.r*e*(1.-fog));return;}
 if(m==13){vec3 t=q-vLN*dot(q,vLN);float r=length(t);float a=(1.-smoothstep(0.15,1.,r))*prm;
  vec3 c=col*(mix(uAmbG,uAmbS,0.7)+uSunC*0.45);o=vec4(mix(c,uFog,fog),a*(1.-fog*0.7));return;}
 if(m==11||m==12||m==17||m==18||m==22){float I;
  if(m==11){vec3 t=q-vLN*dot(q,vLN);I=pow(max(1.-length(t),0.),1.6);}
  else if(m==17){float r=length(q.xz);I=smoothstep(0.66,0.86,r)*(1.-smoothstep(0.9,1.,r))+0.14*max(1.-r,0.);}
  else if(m==12){float t=clamp(q.z*0.5+0.5,0.,1.);float w=abs(abs(vLN.y)>0.5?q.x:q.y);I=(1.-t)*(1.-smoothstep(0.25,1.,w/(0.3+0.7*t)));I*=I;}
  else if(m==18){float w=abs(abs(vLN.x)>0.5?q.z:q.x);float t=clamp(q.y*0.5+0.5,0.,1.);I=max(1.-w,0.)*pow(1.-t,1.3);}
  else{I=1.-abs(q.y);}
  if(m==11||m==12)I*=smoothstep(1.5,9.,dist);
  o=vec4(col*I*uGlow*uEm*(1.-fog),1.);return;}
 if(m==7){o=vec4(mix(col*uEm,uFog,fog*0.75),1.);return;}
 if(m==30){float bt=fract(uT*0.42+h21(floor(vW.xz*0.5)));float k=smoothstep(0.,0.06,bt)*(1.-smoothstep(0.22,0.34,bt));
  o=vec4(mix(col*(0.25+0.75*k)*mix(0.5,1.7,uNt)*uEm,uFog,fog*0.6),1.);return;}
 float ao=1.;
 if(m==1||m==2){
  // building walls: 1 offices (a share of the towers are glass curtain walls), 2 flats. Windows are worked out from the wall's size;
  // behind each pane is a room (roomC), by day dim under the mirrored sky, at night lit or dark by the room's number.
  float v=vL.y+vS.y*0.5;
  if(abs(vLN.y)<0.5){
   bool fx=abs(vLN.x)>0.5;float wd=fx?vS.z:vS.x;float u=(fx?vL.z:vL.x)+wd*0.5;
   bool cwl=m==1&&vS.y>26.&&fract(vSd*7.31)<0.45;
   float cw=m==1?(cwl?1.9:2.7):3.8,ch=m==1?3.4:3.1;
   float nc=max(1.,floor(wd/cw));float cw2=wd/nc;
   vec2 cell=vec2(floor(u/cw2),floor(v/ch));vec2 f=vec2(fract(u/cw2),fract(v/ch));
   float wx=cwl?0.035:(m==1?0.1:0.27),wy=cwl?0.22:(m==1?0.2:0.28),wtp=cwl?0.97:0.86;
   float body=step(ch*0.95,v)*step(v,vS.y-0.7);
   float win=step(wx,f.x)*step(f.x,1.-wx)*step(wy,f.y)*step(f.y,wtp)*body;
   float fid=dot(floor(vLN+0.5),vec3(3.,0.,7.));
   float hh=h21(cell+vec2(vSd*91.7+fid,vSd*37.3));
   float lit=step(0.52,hh)*uNt;
   float fr=pow(1.-max(dot(N,V),0.),3.);
   float tv=fract(vSd*3.7);   // curtain walls come in teal, blue and bronze glass
   vec3 tint=cwl?(tv<0.4?vec3(0.06,0.2,0.23):tv<0.78?vec3(0.08,0.14,0.28):vec3(0.24,0.17,0.09)):vec3(0.1,0.14,0.19);
   vec3 gls=mix(tint,envR(reflect(-V,N)),(cwl?0.5:0.34)+0.5*fr);
   vec3 warm=mix(vec3(1.,0.76,0.42),vec3(0.78,0.9,1.),step(0.82,h21(cell+7.31)));
   // the ground floor of an office block: shop windows in bays of 4 m
   float bay=fract(u/4.),g=m==1?step(0.45,v)*step(v,ch*0.82)*step(0.06,bay)*step(bay,0.94):0.;
   float mk=max(win,g);
   if(!cwl){
    col*=1.-0.12*step(0.93,f.y)*step(ch*0.95,v);                                  // a line at every floor
    if(m==2){float bk=smoothstep(70.,25.,dist)*step(fract(vSd*5.1),0.5);col*=1.-0.08*bk*step(fract(v*5.2),0.16);   // courses of brick on half of the flats
     col*=1.+0.28*body*step(wx-0.03,f.x)*step(f.x,1.03-wx)*step(wy-0.035,f.y)*step(f.y,wy);}}   // window sills
   else{float sp2=(1.-step(wy,f.y)*step(f.y,wtp))*body;col=mix(col,mix(col*0.5,tint*2.2,0.35),sp2);    // the solid band between floors
    col=mix(col,vec3(0.09,0.1,0.11),body*(1.-step(wx,f.x)*step(f.x,1.-wx)));}                           // mullions
   col*=1.+0.1*step(vS.y-0.7,v)-0.18*step(vS.y-0.82,v)*step(v,vS.y-0.7);            // cornice
   if(mk>0.5){
    vec3 room=vec3(0.5,0.48,0.44);float hs=hh;
    if(uIM>0.5&&dist<150.){
     vec3 Tn=fx?vec3(-N.z,0.,N.x)*sign(vLN.x):vec3(N.z,0.,-N.x)*sign(vLN.z),d=vec3(-dot(V,Tn),-V.y,dot(V,N));
     vec3 rc;
     if(g>0.5){hs=h21(vec2(floor(u/4.)+vSd*31.,fid+2.));rc=roomC(vec2(bay*4.,v),vec2(4.,ch),7.,d,hs)*1.1;}
     else rc=roomC(vec2(f.x*cw2,f.y*ch),vec2(cw2,ch),m==1?5.:3.6,d,h21(cell+vec2(vSd*53.1+fid,4.7)));
     room=mix(room,rc,smoothstep(150.,85.,dist));}
    if(g>0.5)lit=step(0.28,hs)*uNt*1.25;
    else{
     // a blind or curtain part of the way down, in some rooms; the lintel's shadow on the pane
     float bl=h21(cell+vec2(9.1+fid,vSd*17.));
     if(!cwl&&bl>0.55&&f.y>wtp-(wtp-wy)*(0.2+0.65*fract(bl*5.3)))room=mix(vec3(0.84,0.81,0.74),vec3(0.55,0.62,0.66),step(0.8,bl));
     room*=1.-0.35*(1.-uNt)*step(wtp-0.06,f.y);}
    // frame and glazing bar
    float fe=g>0.5?min(min(bay-0.06,0.94-bay)*4.,min(v-0.45,ch*0.82-v)):min(min(f.x-wx,1.-wx-f.x)*cw2,min(f.y-wy,wtp-f.y)*ch);
    float frm=cwl?0.:1.-step(m==1?0.05:0.07,min(fe,m==2?abs(f.x-0.5)*cw2+0.035:9.));
    vec3 pane=mix(room*0.45,gls*0.7,0.3+0.5*fr);
    col=mix(pane,m==2?vec3(0.8,0.8,0.78):vec3(0.1,0.105,0.11),frm);
    em+=(gls*(cwl?0.5:0.36)*(0.25+0.75*fr)*(1.-uNt)+room*warm*lit*(0.7+0.5*h21(cell+2.13)))*(1.-frm);sp=(1.-frm)*0.9;
   }
  }else col*=0.78;
  if(prm<0.5)ao=0.68+0.32*clamp(v/4.,0.,1.);
 }else if(m==3||m==4){
  bool ax=m==3;float acr=ax?vL.z:vL.x,lo=ax?vL.x:vL.z;float hw=(ax?vS.z:vS.x)*0.5,hl=(ax?vS.x:vS.z)*0.5;
  col=asph(vW.xz);
  col=mix(col,vec3(0.92,0.71,0.13),step(abs(abs(acr)-0.2),0.08));
  col=mix(col,vec3(0.84),step(abs(abs(acr)-(hw-0.45)),0.09));
  float sg=ax?1.:-1.;
  float st=step(hl-1.25,lo)*step(lo,hl-0.7)*step(0.35,acr*sg)+step(lo,-hl+1.25)*step(-hl+0.7,lo)*step(0.35,-acr*sg);
  col=mix(col,vec3(0.86),min(st,1.)*step(abs(acr),hw-0.7));
  float mh=step(length(vec2(lo-hl*0.35,acr+hw*0.45)),0.42);col=mix(col,vec3(0.13),mh);
  sp=0.08;
 }else if(m==5){
  col=asph(vW.xz);
  float hx=vS.x*0.5,hz=vS.z*0.5;float dx=hx-abs(vL.x),dz=hz-abs(vL.z);
  float a=step(0.5,dx)*step(dx,2.9)*step(0.5,fract(vL.z*0.9))*step(2.95,dz);
  float b=step(0.5,dz)*step(dz,2.9)*step(0.5,fract(vL.x*0.9))*step(2.95,dx);
  col=mix(col,vec3(0.86),max(a,b));sp=0.08;
 }else if(m==6){
  vec2 p=vW.xz;float t=uT;
  vec3 n=normalize(vec3(sin(p.x*0.23+t*1.3)*0.05+sin(p.x*0.61+p.y*0.37+t*2.3)*0.03,1.,cos(p.y*0.19+t*1.1)*0.05+cos(p.x*0.41-p.y*0.53+t*1.9)*0.03));
  N=n;float fr=pow(1.-max(dot(n,V),0.),4.);
  col=mix(vec3(0.03,0.16,0.21),vec3(0.05,0.27,0.31),0.5+0.5*sin(p.x*0.03+p.y*0.05+t*0.2));
  // mirrors the sky and the skyline (lit windows at night); a broken band of sun glitter on the small ripples
  vec3 R=reflect(-V,n);em=mix(envR(R),mix(uHor,uZen,smoothstep(0.,0.6,R.y)),0.5)*(0.05+0.38*fr);
  float gl=pow(max(dot(R,uSun),0.),40.)*smoothstep(0.55,0.95,vn(p*1.9+vec2(t*0.7,-t*0.5)))*smoothstep(-0.02,0.08,uSun.y);
  em+=uSunC*gl*2.4;sp=2.2;
  // surf on the beach (the wet sand ends at z = ZMAX+10): a line of foam at the water's edge and broken lines rolling in
  float ds=p.y-${(ZMAX+10).toFixed(1)};
  if(ds>-1.&&ds<26.){float ends=smoothstep(${(XMIN-4).toFixed(1)},${(XMIN+8).toFixed(1)},p.x)*smoothstep(${(XMAX+4).toFixed(1)},${(XMAX-8).toFixed(1)},p.x);
   float br=vn(p*vec2(0.35,0.9)+vec2(0.,t*0.3)),ph=fract(ds*0.11+t*0.09+0.15*vn(p*0.07));
   float roll=smoothstep(0.8,0.96,ph)*(1.-smoothstep(0.96,1.,ph))*smoothstep(0.22,0.6,br)*exp(-ds*0.09);
   float edge=(1.-smoothstep(0.2,2.2+1.2*br,ds))*(0.55+0.45*vn(p*vec2(0.6,1.5)+vec2(t*0.2,0.)));
   float f=clamp(max(edge,roll*0.85),0.,1.)*ends;col=mix(col,vec3(0.82,0.88,0.88),f);em*=1.-0.7*f;sp*=1.-f;}
 }else if(m==8){float fr=pow(1.-max(dot(N,V),0.),3.);col=vec3(0.05,0.07,0.1);em=uHor*(0.15+0.6*fr);sp=1.4;}
 else if(m==9){col*=0.82+0.2*vn(vW.xz*0.55)+0.1*vn(vW.xz*3.1);}
 else if(m==14){col*=0.92+0.07*vn(vW.xz*1.3)+0.05*vn(vW.xz*7.);}
 else if(m==15){em=col*uNt*1.6;col*=0.55;}
 else if(m==16){if(abs(vLN.y)<0.5){bool fx=abs(vLN.x)>0.5;float u=fx?vL.z:vL.x;col*=0.8+0.2*step(0.5,fract(u*2.6));}}
 else if(m==19){col=asph(vW.xz)*1.08;float row=abs(abs(vL.z)-7.5);
  col=mix(col,vec3(0.82),step(fract(vW.x/3.),0.06)*step(row,2.8)*step(abs(vL.x),vS.x*0.5-2.));}
 else if(m==20){col*=0.9+0.1*h21(floor(vW.xz/2.6));col*=1.-0.16*max(step(fract(vW.x/2.6),0.04),step(fract(vW.z/2.6),0.04));}
 else if(m==21){
  if(vLN.z>0.5){vec2 uv=vec2(clamp(vL.x/vS.x+0.5,0.02,0.98),clamp(0.5-vL.y/vS.y,0.04,0.96));float id=vD.y;
   vec3 t=texture(uAtlas,(vec2(mod(id,4.),floor(id/4.))+uv)/vec2(4.,${ATLAS_ROWS}.)).rgb;col=t;em=t*(0.18+uNt*0.85);}
  else col*=0.55;
 }
 else if(m==24){
  if(vLN.z>0.5){vec2 f=vec2(vL.x/vS.x+0.5,vL.y/vS.y+0.5);float hs=h21(vec2(vSd*71.3,vSd*13.1));
   if(vD.y>1.5){vec2 q2=(f-vec2(0.36,0.5))*vec2(vS.x/vS.y,1.);float fan=step(length(q2),0.36)*(1.-step(length(q2),0.08));
    col=mix(col,vec3(0.2,0.21,0.22),fan*(0.6+0.4*step(0.5,fract(length(q2)*14.))));col=mix(col,col*0.7,step(0.78,f.x)*step(0.5,fract(f.y*9.)));}
   else if(vD.y<0.5){float nu=max(1.,floor(vS.x/5.+0.5)),ui=floor(f.x*nu);f.x=fract(f.x*nu);hs=h21(vec2(vSd*71.3+ui*3.7,vSd*13.1+ui));
    float shut=uNt*step(0.42,hs),fr=min(step(f.x,0.035)+step(0.965,f.x)+step(0.9,f.y),1.);
    float dr=step(abs(f.x-0.3-0.4*fract(hs*7.)),0.1)*step(f.y,0.86),sh=step(0.84,fract(f.y*3.6))*step(0.12,f.y)*(1.-dr),frs=pow(1.-max(dot(N,V),0.),3.);
    vec3 gls=mix(vec3(0.05,0.07,0.09),vec3(0.45,0.4,0.33),sh*0.6)*(1.-dr*0.5);
    vec3 rol=vec3(0.5,0.52,0.54)*(0.8+0.2*step(0.5,fract(f.y*vS.y*6.)));
    col=mix(mix(gls,rol,shut),col*0.75,fr);
    em=(1.-fr)*(1.-shut)*(uHor*(0.08+0.5*frs)*(1.-uNt)+uNt*vec3(1.,0.8,0.55)*(0.2+0.3*sh)*(0.7+0.5*h21(vec2(hs,3.1))));sp=(1.-shut)*(1.-fr)*1.2;}
   else{float op=smoothstep(0.3,0.7,uNt);vec3 tarp=mix(vec3(0.16,0.3,0.6),vec3(0.86,0.87,0.88),step(0.5,fract(f.x*7.)));
    col=mix(tarp,col,op);em=col*op*0.16;}}
  else col*=0.72;
 }
 else if(m==25){
  // vehicle meshes. part: 0 paint (instance colour) · 1-4 glass: windscreen, rear, left, right · 5 trim · 6 chrome · 7 8 head lamps · 9 10 tail lamps
  //  11 tyre · 12 wheel rim · 13 underside · 14 plate · 15 cabin · 16 paint in the vertex colour · 17 lamp that is always lit
  // vD.z >> 12: lamps broken (4 bits: head L R, tail L R), head lamps on, braking, reversing, burnt out · vD.w: glass state, 2 bits a pane
  int pt=int(vPt+0.5),fb=int(vD.z+0.5)>>12,gs=int(vD.w+0.5);bool dead=(fb&128)!=0;
  col=vT.rgb;
  if(pt==0){col*=vC.rgb;shn=1.;}
  else if(pt<=4){int g=(gs>>((pt-1)*2))&3;col=vec3(0.022,0.03,0.038);shn=1.7;
   if(g==2){col=vec3(0.008);shn=0.;}
   else if(g==1){   // cracked: the edges of a web of cells, finer toward the middle of the pane
    vec2 q=(pt<=2?vec2(vL.x,vL.y+vL.z*0.45):vec2(vL.z,vL.y))*4.2,ip=floor(q),fp=fract(q);float d1=9.,d2=9.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+vec2(h21(ip+o+vSd),h21(ip+o+vSd+7.7))-fp;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
    float ln=1.-smoothstep(0.,0.07,sqrt(d2)-sqrt(d1));col=mix(col,vec3(0.7,0.76,0.8),ln*0.9+0.12);shn=mix(shn,0.3,ln);}}
  else if(pt==5)shn=0.2;
  else if(pt==6){shn=1.4;met=1.;}
  else if(pt<=10){bool broke=((fb>>(pt-7))&1)!=0;
   if(broke||dead)col=pt<9?vec3(0.09,0.1,0.11):vec3(0.09,0.03,0.03);
   else if(pt<9){if((fb&16)!=0){col=vec3(1.,0.95,0.82);em=col*1.7;}else{col=vec3(0.78,0.8,0.8);shn=1.3;}}
   else{bool brk=(fb&32)!=0,rev=(fb&64)!=0;col=rev?vec3(1.,0.95,0.84):brk?vec3(1.,0.13,0.07):vec3(0.46,0.045,0.035);em=col*(rev?1.3:brk?1.9:0.25+0.5*uNt);if(!brk&&!rev)shn=0.7;}}
  else if(pt==11)shn=0.08;
  else if(pt==12){shn=1.1;met=0.8;}
  else if(pt==16)shn=1.;
  else if(pt==17)em=col*(0.6+1.2*uNt);
  if(dead){if(pt!=0)col*=0.2;shn*=0.12;met=0.;em=vec3(0.);}
  if(pt<11||pt>12)ao=0.62+0.38*smoothstep(0.,0.5,vL.y);
  float dg=vT.a;
  if(dg>0.01){vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fn,V)<0.)fn=-fn;N=normalize(mix(N,fn,min(1.,dg*2.5)));
   if(pt==0||pt==16){float sc=step(0.9,h21(vec2(floor(vL.z*5.+vL.x*2.),floor(vL.y*70.+vL.x*23.))))*step(0.35,dg);col=mix(col,mix(col*0.6,vec3(0.5,0.52,0.54),sc),dg*0.7);shn*=1.-0.55*dg;}}
 }
 else if(m==26)wrap=0.45;
 else if(m==27){
  if(vPt>1.5)col*=0.6;
  else if(vPt>0.5){float p=vD.y;col=vec3(floor(p/65536.),mod(floor(p/256.),256.),mod(p,256.))/255.;col*=0.93+0.07*step(0.22,fract(vL.y*4.2));}
  else{float rw=floor(vL.y*3.3);col*=(0.82+0.18*step(0.28,fract(vL.y*3.3)))*(0.92+0.08*h21(vec2(floor(vL.z*1.7+rw*0.5),rw)));}
 }
 else if(m==28){
  float v=vL.y+vS.y*0.5;
  if(abs(vLN.y)<0.5){
   bool fx=abs(vLN.x)>0.5;float wd=fx?vS.z:vS.x,u=(fx?vL.z:vL.x)+wd*0.5;
   float nc=max(1.,floor(wd/3.4)),cw2=wd/nc,ci=floor(u/cw2),x=(fract(u/cw2)-0.5)*cw2;   // x: metres from the middle of the bay
   float fid=dot(floor(vLN+0.5),vec3(3.,0.,7.));int side=fx?(vLN.x<0.?0:1):(vLN.z<0.?2:3);
   bool door=prm>0.05&&int(prm*5.)==side&&ci==(fract(prm*5.)>0.6?nc-1.:floor(nc*0.5));
   col*=0.93+0.07*step(0.22,fract(v*4.2));                                            // weatherboards
   if(prm>0.05){col*=1.-0.3*step(v,0.3);ao=0.7+0.3*clamp(v/3.,0.,1.);}                  // plinth
   if(door){
    if(abs(x)<0.64&&v<2.2){col=vec3(0.87,0.86,0.83);                                    // frame
     if(abs(x)<0.55&&v<2.1){float hd=h21(vec2(vSd*91.,fid));col=hd<0.3?vec3(0.5,0.12,0.1):hd<0.55?vec3(0.11,0.25,0.36):hd<0.8?vec3(0.34,0.22,0.12):vec3(0.14,0.3,0.2);
      col*=0.8+0.2*step(0.07,abs(abs(x)-0.27))*step(0.07,abs(v-1.05));                   // panels
      if(v>1.5&&v<1.86&&abs(x)<0.3){col=vec3(0.09,0.12,0.16);em=vec3(1.,0.8,0.5)*uNt*0.6;sp=0.8;}   // a pane, lit from the hall
      if(length(vec2(x-0.42,v-1.02))<0.045)col=vec3(0.8,0.7,0.4);}}                       // knob
    else if(abs(x)<0.9&&v<0.16)col=vec3(0.6,0.6,0.58);                                  // step
    if(length(vec2(x-0.92,v-2.02))<0.1){col=vec3(0.92);em=vec3(1.,0.82,0.55)*uNt*2.2;}   // porch lamp
   }else{
    float w1=min(2.3,vS.y-0.5),ww=min(0.95,cw2*0.3),fe=min(ww-abs(x),min(v-0.95,w1-v));
    if(fe>-0.09){
     if(fe<0.||abs(x)<0.03||abs(v-(0.95+w1)*0.5)<0.03)col=vec3(0.88,0.87,0.84);          // frame and glazing bars
     else{float hr=h21(vec2(ci+vSd*53.1+fid,4.7)),lit=step(0.42,hr)*uNt;
      vec3 room=vec3(0.5,0.48,0.44);
      if(uIM>0.5&&dist<110.){vec3 Tn=fx?vec3(-N.z,0.,N.x)*sign(vLN.x):vec3(N.z,0.,-N.x)*sign(vLN.z);
       room=mix(room,roomC(vec2(x+cw2*0.5,v),vec2(cw2,vS.y),3.6,vec3(-dot(V,Tn),-V.y,dot(V,N)),hr),smoothstep(110.,60.,dist));}
      float bl=h21(vec2(ci+9.1+fid,vSd*17.));if(bl>0.6&&v>w1-(w1-0.95)*(0.25+0.5*fract(bl*5.3)))room=vec3(0.84,0.8,0.72);   // a blind
      float fr=pow(1.-max(dot(N,V),0.),3.);vec3 gls=mix(vec3(0.1,0.14,0.19),envR(reflect(-V,N)),0.3+0.5*fr);
      col=mix(room*0.45,gls*0.7,0.3+0.5*fr);em=gls*0.3*(0.25+0.75*fr)*(1.-uNt)+room*vec3(1.,0.78,0.46)*lit*(0.75+0.4*fract(hr*9.));sp=0.9;}
    }else if(v>0.8&&v<0.86&&abs(x)<ww+0.16)col*=1.25;                                     // sill
   }
  }else col*=0.8;
 }
 float wt=uWet*step(0.5,N.y)*((m>=3&&m<=5)||m==19||m==20||m==0||m==14?1.:0.);
 col*=1.-0.4*wt;sp+=wt*1.5;
 float sh=shadowAt();
 float dif=max((dot(N,uSun)+wrap)/(1.+wrap),0.)*sh;
 vec3 amb=mix(uAmbG,uAmbS,N.y*0.5+0.5);
 vec3 c=col*(amb+uSunC*dif)*ao;
 for(int i=0;i<4;i++){if(uPL[i].w<0.001)continue;vec3 l=uPL[i].xyz-vW;float d=length(l);   // red and blue from a light bar, red from brake lights, on walls, cars, road
  bool dl=dot(uPD[i],uPD[i])>0.5;float cone=dl?smoothstep(0.,0.55,dot(-l/d,uPD[i]))*smoothstep(0.2,1.,d):smoothstep(0.8,3.5,d);
  c+=col*uPC[i]*uPL[i].w*cone*max(dot(N,l/d),0.)*smoothstep(26.,4.,d)/(1.+d*d*0.05)*ao;}
 if(sp>0.){vec3 H=normalize(uSun+V);c+=uSunC*pow(max(dot(N,H),0.),70.)*sp*0.6*sh;}
 if(shn>0.){
  vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);
  vec3 env=envR(R);if(uNt>0.05)env+=vec3(1.,0.74,0.42)*lampsR(vW,R)*uNt*1.5;
  vec3 H=normalize(uSun+V);float nh=max(dot(N,H),0.);
  vec3 spc=uSunC*(pow(nh,260.)*3.+pow(nh,48.)*0.5+pow(nh,10.)*0.1)*sh;
  if(met>0.)c=mix(c,col*(env*1.15+spc*1.4),met*0.92);
  else{float F=(0.1+0.9*fr)*min(shn,1.);c+=env*(F+(shn>1.2?0.22:0.))*ao+spc*(shn>1.2?0.45:shn);}
 }
 if(wt>0.){float fr=pow(1.-max(dot(N,V),0.),5.);c+=(uHor+uNt*vec3(0.3,0.21,0.11))*fr*wt*0.55;}   // wet ground mirrors the sky at a low angle, at night the glow of the lit city
 c+=em*uEm;
 o=vec4(mix(c,uFog,fog),1.);
}`;
const DVS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=2) in vec4 iA;layout(location=3) in vec4 iB;layout(location=4) in vec4 iC;layout(location=5) in vec4 iD;
uniform mat4 uLVP;
${ROT_GLSL}
void main(){float m=floor(iC.w+0.001);vec3 s=iB.xyz;if(m>9.5&&m<13.5||m>16.5&&m<18.5||m>21.5&&m<24.5)s=vec3(0.);
 gl_Position=uLVP*vec4(rot(aP*s,iA.w,iB.w,iD.x)+iA.xyz,1.);}`;
const DFS=`#version 300 es
precision mediump float;void main(){}`;
const FSQ=`#version 300 es
layout(location=0) in vec2 aP;out vec2 vUV;void main(){vUV=aP*0.5+0.5;gl_Position=vec4(aP,0.,1.);}`;
const SKY_FS=`#version 300 es
precision highp float;
in vec2 vUV;out vec4 o;
uniform mat4 uIVP;uniform vec3 uCam,uSunD,uSunC,uZen,uHor,uAmb;uniform float uNt,uT,uCloud,uCloudQ,uEm;
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+vec2(17.1,9.3);a*=0.5;}return s;}
void main(){
 vec2 ndc=vUV*2.-1.;vec4 w=uIVP*vec4(ndc,1.,1.);vec3 d=normalize(w.xyz/w.w-uCam);
 float y=d.y;
 vec3 c=mix(uHor,uZen,smoothstep(-0.02,0.55,y));
 float s=max(dot(d,uSunD),0.);float up=smoothstep(-0.12,0.02,uSunD.y);
 c+=uSunC*(pow(s,900.)*5.*uEm+pow(s,10.)*0.22+pow(s,3.)*0.1)*up;   // disc, glow, and a wide soft halo
 // dusk and dawn: indigo zenith -> magenta-violet middle band -> orange-gold horizon on the sun's side
 float dk=smoothstep(0.42,0.08,uSunD.y)*smoothstep(-0.2,-0.03,uSunD.y);
 if(dk>0.001){vec2 hd=d.xz/max(length(d.xz),1e-4),sh=uSunD.xz/max(length(uSunD.xz),1e-4);float sd=0.5+0.5*dot(hd,sh);
  float lum=dot(uHor,vec3(0.3,0.5,0.2));
  float band=smoothstep(0.02,0.14,y)*(1.-smoothstep(0.2,0.52,y));
  c=mix(c,vec3(0.62,0.2,0.52)*(0.3+0.9*lum),band*dk*(0.32+0.3*(1.-sd)));
  c+=vec3(1.,0.46,0.14)*(0.3+0.9*lum)*dk*smoothstep(0.16,0.0,y)*smoothstep(-0.06,0.0,y)*(0.08+0.5*sd*sd*sd);}
 float mn=max(dot(d,normalize(vec3(-0.35,0.62,-0.45))),0.);
 c+=vec3(0.85,0.9,1.)*(pow(mn,1800.)*2.5*uEm+pow(mn,40.)*0.04)*uNt;
 if(uNt>0.01&&y>0.04){vec2 g=d.xz/(y+0.35)*240.;float st=hh(floor(g));c+=vec3(step(0.9968,st)*uNt*smoothstep(0.04,0.3,y)*(0.55+0.45*sin(uT*2.7+st*91.)))*(1.-uCloud);}
 if(uCloudQ>0.5&&y>0.0){
  vec2 cp=d.xz/(y+0.06)*0.55+vec2(uT*0.004,uT*0.0015);
  float n=fbm(cp*1.4);float dens=smoothstep(1.02-uCloud,1.32-uCloud*0.9,n)*smoothstep(0.0,0.18,y);
  vec3 cc=uAmb*1.25+uSunC*(0.45+0.9*pow(s,6.))*up;cc=mix(cc,uHor,0.25);
  if(dk>0.001){float hl=dot(uHor,vec3(0.3,0.5,0.2)),thin=1.-smoothstep(0.25,0.9,dens);   // dusk: the clouds take the low sun's pink and orange, brightest at their thin edges toward it
   cc=mix(cc,mix(vec3(0.95,0.42,0.5),vec3(1.,0.55,0.22),pow(s,2.))*(0.35+0.9*hl),dk*(0.45+0.35*s));
   cc+=uSunC*thin*pow(s,5.)*dk*0.9;}
  c=mix(c,cc,dens*0.92);
 }
 o=vec4(c,1.);
}`;
const BRIGHT_FS=`#version 300 es
precision highp float;in vec2 vUV;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uThr;
void main(){vec3 c=(texture(uTex,vUV+uPx*vec2(-1.,-1.)).rgb+texture(uTex,vUV+uPx*vec2(1.,-1.)).rgb+texture(uTex,vUV+uPx*vec2(-1.,1.)).rgb+texture(uTex,vUV+uPx*vec2(1.,1.)).rgb)*0.25;
 float l=max(c.r,max(c.g,c.b));o=vec4(c*(max(l-uThr,0.)/max(l,1e-4)),1.);}`;
const BLUR_FS=`#version 300 es
precision highp float;in vec2 vUV;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;
void main(){vec3 c=texture(uTex,vUV).rgb*0.227;c+=(texture(uTex,vUV+uDir*1.385).rgb+texture(uTex,vUV-uDir*1.385).rgb)*0.316;
 c+=(texture(uTex,vUV+uDir*3.231).rgb+texture(uTex,vUV-uDir*3.231).rgb)*0.07;o=vec4(c,1.);}`;
const COMP_FS=`#version 300 es
precision highp float;in vec2 vUV;out vec4 o;
uniform sampler2D uScene,uB1,uB2;uniform float uBloom,uExpo,uSat,uCon,uVig,uSpeed,uHurt,uGray,uT,uRain,uAsp,uFl;uniform vec3 uLift,uGain,uFlC;uniform vec2 uSunP;uniform float uGr,uGrT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// raindrops on the lens: two grids of cells, most holding a drop that swells, slides a little and dries; each bends the picture behind it
vec3 lens(vec2 uv,float t){vec3 r=vec3(0.);
 for(int l=0;l<2;l++){float sc=l==0?5.:9.;vec2 a=vec2(uAsp,1.)*sc;vec2 p=uv*a;p.y+=float(l)*0.37;vec2 id=floor(p);float n=h21(id+float(l)*17.31);
  if(n<0.3)continue;float sp=0.06+0.12*h21(id+5.7),ph=fract(t*sp+n*7.);
  vec2 c=vec2(0.25+0.5*h21(id+3.1),0.3+0.5*h21(id+7.7));c.y-=step(0.75,n)*ph*ph*0.25;
  vec2 d=fract(p)-c;d.y*=1.25;float rr=(0.1+0.1*h21(id+1.3))*smoothstep(0.,0.12,ph)*(1.-smoothstep(0.7,1.,ph));
  float m=smoothstep(rr,rr*0.55,length(d));r.xy+=d*m/a;r.z=max(r.z,m);}
 return r;}
vec3 tm(vec3 x){vec3 k=vec3(0.7);vec3 a=max(x-k,0.);return min(x,k)+(1.-k)*(1.-exp(-a/(1.-k)));}
void main(){
 vec2 uv=vUV;vec3 L=vec3(0.);if(uRain>0.01){L=lens(uv,uT);uv-=L.xy*2.6*uRain;}vec3 c=texture(uScene,uv).rgb;
 c=c*(1.+L.z*0.25*uRain)+L.z*uRain*vec3(0.035,0.04,0.05);   // a drop gathers light: a little brighter than the picture around it
 if(uSpeed>0.001){vec2 d=uv-0.5;float m=smoothstep(0.26,0.62,length(d));vec3 acc=c;for(int i=1;i<=5;i++)acc+=texture(uScene,uv-d*float(i)*uSpeed*m).rgb;c=acc/6.;}
 c+=texture(uB1,uv).rgb*uBloom+texture(uB2,uv).rgb*uBloom*0.9;
 // looking into the sun: only if the sun disc itself is on screen and not behind a building (read from the scene), a thin
 // horizontal streak through it and a few tinted ghosts on the line from the sun through the middle of the picture
 // light shafts with the sun low: march from each pixel toward the sun, adding up how much sky brighter than the horizon
 // colour (uGrT, so backlit walls never count) lies on the way;
 // towers in between block it, so beams fan out from the gaps between buildings
 if(uGr>0.001){vec2 st=(uSunP-uv)*(0.85/22.),p=uv+st*h21(uv*917.+fract(uT*0.37));float w=1.,acc=0.;
  for(int i=0;i<22;i++){p+=st;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)break;acc+=min(max(dot(texture(uScene,p).rgb,vec3(0.3,0.55,0.15))/uGrT-1.,0.),2.)*w;w*=0.93;}
  float dd=length((uv-uSunP)*vec2(uAsp,1.));c+=uFlC*acc*uGr*uGrT*exp(-dd*1.1);}
 if(uFl>0.001){float vis=uFl;   // uFl already holds the sun's place on screen, the hour, rain, cloud and the towers in the way

  if(vis>0.001){vec2 A=vec2(uAsp,1.),d=(uv-uSunP)*A;
   c+=uFlC*(exp(-abs(d.y)*90.)*exp(-abs(d.x)*1.6)*0.45+exp(-length(d)*8.)*0.25)*vis;
   vec2 ax=vec2(0.5)-uSunP;
   for(int k=0;k<4;k++){float t=k==0?0.55:k==1?1.05:k==2?1.45:1.85,r=k==0?0.045:k==1?0.028:k==2?0.085:0.04;
    vec3 gc=k==0?vec3(1.,0.55,0.2):k==1?vec3(1.,0.3,0.7):k==2?vec3(0.25,0.8,1.):vec3(0.9,0.75,0.3);
    float l=length((uv-(uSunP+ax*t))*A);c+=gc*uFlC*(smoothstep(r,r*0.5,l)*0.08+smoothstep(r*1.05,r*0.9,l)*smoothstep(r*0.8,r*0.95,l)*0.07)*vis;}}}
 c=tm(c*uExpo);
 float l=dot(c,vec3(0.2126,0.7152,0.0722));
 c=mix(vec3(l),c,uSat*(1.-uGray));
 c=c*uGain+uLift*(1.-c);
 c=(c-0.5)*uCon+0.5;
 vec2 vd=uv-0.5;c*=1.-uVig*dot(vd,vd)*2.2;
 c=mix(c,vec3(l*1.2,l*0.22,l*0.18),uHurt*0.45*smoothstep(0.15,0.75,length(vd)));
 float g=fract(sin(dot(uv*vec2(1271.,918.)+uT,vec2(12.9898,78.233)))*43758.5453);c+=(g-0.5)*0.016;
 o=vec4(clamp(c,0.,1.),1.);
}`;
function mkProg(vs,fs,names){const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(const n of names)u[n]=gl.getUniformLocation(p,n);return {p,u};}
const BOX=mkProg(VS,FS,['uVP','uLVP','uCam','uSun','uSunC','uAmbS','uAmbG','uFog','uHor','uZen','uFogK','uFogS','uT','uNt','uGlow','uEm','uWet','uShK','uShTx','uShadow','uAtlas','uIM','uPL[0]','uPC[0]','uPD[0]']);
const DEP=mkProg(DVS,DFS,['uLVP']);
const SKY=mkProg(FSQ,SKY_FS,['uIVP','uCam','uSunD','uSunC','uZen','uHor','uAmb','uNt','uT','uCloud','uCloudQ','uEm']);
const BRIGHT=mkProg(FSQ,BRIGHT_FS,['uTex','uPx','uThr']);
const BLUR=mkProg(FSQ,BLUR_FS,['uTex','uDir']);
const COMP=mkProg(FSQ,COMP_FS,['uScene','uB1','uB2','uBloom','uExpo','uSat','uCon','uVig','uSpeed','uHurt','uGray','uT','uRain','uAsp','uLift','uGain','uFl','uFlC','uSunP','uGr','uGrT']);
gl.useProgram(BOX.p);gl.uniform1i(BOX.u.uShadow,1);gl.uniform1i(BOX.u.uAtlas,2);
gl.useProgram(COMP.p);gl.uniform1i(COMP.u.uScene,0);gl.uniform1i(COMP.u.uB1,1);gl.uniform1i(COMP.u.uB2,2);

// ---- geometry ----
const cubeV=[],cubeI=[];
[[1,0,0,0,0,-1,0,1,0],[-1,0,0,0,0,1,0,1,0],[0,1,0,1,0,0,0,0,-1],[0,-1,0,1,0,0,0,0,1],[0,0,1,1,0,0,0,1,0],[0,0,-1,-1,0,0,0,1,0]].forEach((f,i)=>{
  const [nx,ny,nz,ax,ay,az,bx,by,bz]=f;
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])cubeV.push(nx*.5+ax*.5*s+bx*.5*t,ny*.5+ay*.5*s+by*.5*t,nz*.5+az*.5*s+bz*.5*t,nx,ny,nz);
  const o=i*4;cubeI.push(o,o+1,o+2,o,o+2,o+3);});
const cubeVB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cubeVB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cubeV),gl.STATIC_DRAW);
const cubeIB=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cubeIB);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(cubeI),gl.STATIC_DRAW);
const STRIDE=64;
gl.vertexAttrib4f(6,1,1,1,0);   // tint and part code of a cube (meshes bring their own per vertex)
// instances `ib` of the unit cube, or of a mesh (12_mesh.js: 10 floats a vertex - position, normal, tint, part code)
function mkVAO(ib,mesh,start=0){const v=gl.createVertexArray();gl.bindVertexArray(v);
  if(mesh){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
    gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,4,gl.FLOAT,false,40,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.ib);}
  else{gl.bindBuffer(gl.ARRAY_BUFFER,cubeVB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cubeIB);}
  gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let k=0;k<4;k++){gl.enableVertexAttribArray(2+k);gl.vertexAttribPointer(2+k,4,gl.FLOAT,false,STRIDE,start*STRIDE+k*16);gl.vertexAttribDivisor(2+k,1);}
  gl.bindVertexArray(null);return v;}
const fsVAO=gl.createVertexArray();gl.bindVertexArray(fsVAO);
const fsVB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fsVB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

class Batch{
  constructor(cap,mesh){this.cap=cap;this.f=new Float32Array(cap*16);this.n=0;this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.f.byteLength,gl.DYNAMIC_DRAW);
    this.cnt=mesh?mesh.n:36;this.vao=mkVAO(this.buf,mesh);this.up=false;}
  push(x,y,z,yw,sx,sy,sz,pt,r,g,b,m,rl=0,p1=0,p2=0,p3=0){if(this.n>=this.cap)return;const o=this.n++*16,f=this.f;
    f[o]=x;f[o+1]=y;f[o+2]=z;f[o+3]=yw;f[o+4]=sx;f[o+5]=sy;f[o+6]=sz;f[o+7]=pt;f[o+8]=r;f[o+9]=g;f[o+10]=b;f[o+11]=m;f[o+12]=rl;f[o+13]=p1;f[o+14]=p2;f[o+15]=p3;}
  pc(x,y,z,yw,sx,sy,sz,pt,c,m,rl=0){this.push(x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m,rl);}
  upload(){if(this.n){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.f,0,this.n*16);}this.up=true;}
  draw(){if(!this.n)return;if(!this.up)this.upload();gl.bindVertexArray(this.vao);gl.drawElementsInstanced(gl.TRIANGLES,this.cnt,gl.UNSIGNED_SHORT,0,this.n);}
}
// static world geometry, in 72 m chunks; built on first use so that modules after 20_world.js can still add to it at load time.
// e[15] of an item is its detail class: 0 normal, 1 small things (drawn to 42% of the view distance), 2 tiny (28%).
// A chunk holds its items in class order, so a far chunk draws only a prefix: still one draw call per chunk.
const LODK=[1,0.42,0.28];
class StaticSet{
  constructor(list,mesh){this.list=list;this.mesh=mesh;this.cnt=mesh?mesh.n:36;this.chunks=null;this.n=0;this.tags=new Map();}
  build(){
    const CH=108,list=this.list;  // 108 m chunks: about half the draw calls of 72 m for a few more instances
    const items=list.map((e,i)=>({e,i,l:e[15]|0,k:Math.max(e[4],e[6])>100?-1:Math.floor((e[0]+120)/CH)*100+Math.floor((e[2]+120)/CH)}));
    items.sort((a,b)=>a.k-b.k||a.l-b.l||a.i-b.i);
    const f=new Float32Array(Math.max(1,items.length)*16);this.chunks=[];let cur=null;
    items.forEach((o,i)=>{const e=o.e;for(let j=0;j<16;j++)f[i*16+j]=e[j]||0;
      if(e[16]!=null){let a=this.tags.get(e[16]);if(!a)this.tags.set(e[16],a=[]);a.push(i);}
      if(!cur||cur.k!==o.k){cur={k:o.k,start:i,count:0,nl:[0,0,0],x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,z0:1e9,z1:-1e9};this.chunks.push(cur);}
      cur.count++;cur.nl[Math.min(2,o.l)]++;const ex=Math.hypot(e[4],e[5],e[6])/2;
      cur.x0=Math.min(cur.x0,e[0]-ex);cur.x1=Math.max(cur.x1,e[0]+ex);cur.y0=Math.min(cur.y0,e[1]-ex);cur.y1=Math.max(cur.y1,e[1]+ex);cur.z0=Math.min(cur.z0,e[2]-ex);cur.z1=Math.max(cur.z1,e[2]+ex);});
    for(const c of this.chunks){c.cx=(c.x0+c.x1)/2;c.cy=(c.y0+c.y1)/2;c.cz=(c.z0+c.z1)/2;c.r=Math.hypot(c.x1-c.x0,c.y1-c.y0,c.z1-c.z0)/2;}
    this.f=f;this.orig=f.slice();this.n=items.length;
    this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);
  }
  // how many of a chunk's items to draw at this distance (dd = view distance; 0 = all)
  cut(c,cx,cz,dd){if(c.k===-1||!dd)return c.count;const d=Math.hypot(c.cx-cx,c.cz-cz)-c.r;if(d>dd)return 0;
    return c.nl[0]+(d<dd*LODK[1]?c.nl[1]+(d<dd*LODK[2]?c.nl[2]:0):0);}
  // sh (shadow pass only): skip chunks that lie beside or beyond the lit area as seen from the sun; they cannot cast into it
  draw(fr,cx,cz,dd,sh){if(!this.chunks)this.build();let n=0;
    for(const c of this.chunks){const cnt=this.cut(c,cx,cz,dd);if(!cnt)continue;if(c.k!==-1&&!sphereIn(fr,c.cx,c.cy,c.cz,c.r))continue;
      if(sh&&c.k!==-1){const dx=c.cx-sh.x,dz=c.cz-sh.z,a=dx*sh.ux+dz*sh.uz,m=sh.R+c.r;if(a<-m||Math.abs(dx*sh.uz-dz*sh.ux)>m)continue;}
      // The instance offset is fixed even when LOD changes the drawn prefix.
      if(!c.vao)c.vao=mkVAO(this.buf,this.mesh,c.start);
      gl.bindVertexArray(c.vao);
      gl.drawElementsInstanced(gl.TRIANGLES,this.cnt,gl.UNSIGNED_SHORT,0,cnt);n+=cnt;}
    return n;}
  show(tag,vis){if(!this.chunks)this.build();const a=this.tags.get(tag);if(!a)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
    for(const i of a){const o=i*16+4;for(let j=0;j<3;j++)this.f[o+j]=vis?this.orig[o+j]:0;gl.bufferSubData(gl.ARRAY_BUFFER,o*4,this.f,o,3);}}
}
const BO=new Batch(12000),BA=new Batch(2400),BG=new Batch(3200);

// ---- render targets ----
function mkTex(w,h,hdr,filt=gl.LINEAR){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  if(hdr)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filt);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
function mkFB(tex,depth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(depth)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return ok?f:null;}
const RT={w:0,h:0,key:'',hdr:false,list:[]};
function freeRT(){for(const o of RT.list){if(o instanceof WebGLTexture)gl.deleteTexture(o);else if(o instanceof WebGLFramebuffer)gl.deleteFramebuffer(o);else if(o instanceof WebGLRenderbuffer)gl.deleteRenderbuffer(o);}RT.list=[];RT.ok=false;}
function setupRT(w,h){
  const key=w+'x'+h+':'+Q.msaa;if(RT.key===key)return RT.ok;freeRT();RT.key=key;RT.w=w;RT.h=h;
  const L=RT.list,rb=(fmt,s)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);if(s)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h);L.push(r);return r;};
  for(const hdr of EXT_F?[true,false]:[false]){
    RT.hdr=hdr;const ct=mkTex(w,h,hdr);L.push(ct);const dep=rb(gl.DEPTH_COMPONENT24,0);
    const fb=mkFB(ct,dep);if(!fb){freeRT();RT.key=key;continue;}L.push(fb);RT.scene=fb;RT.sceneT=ct;RT.ms=null;
    const s=Math.min(Q.msaa,MAX_S);
    if(s>1){const cr=rb(hdr?gl.RGBA16F:gl.RGBA8,s),dr=rb(gl.DEPTH_COMPONENT24,s);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,cr);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dr);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){RT.ms=f;L.push(f);}else gl.deleteFramebuffer(f);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
    const w4=Math.max(1,w>>2),h4=Math.max(1,h>>2),w8=Math.max(1,w>>3),h8=Math.max(1,h>>3);
    RT.bw=[w4,w8];RT.bh=[h4,h8];RT.bt=[];RT.bf=[];
    for(const [bw,bh] of [[w4,h4],[w4,h4],[w8,h8],[w8,h8]]){const t=mkTex(bw,bh,hdr);L.push(t);const f=mkFB(t,null);L.push(f);RT.bt.push(t);RT.bf.push(f);}
    RT.ok=RT.bf.every(Boolean);if(RT.ok)return true;freeRT();RT.key=key;
  }
  return false;
}
// shadow map
const SH={size:0,tex:null,fb:null,LV:new Float32Array(16),LP:new Float32Array(16),LVP:new Float32Array(16),FR:new Float32Array(24)};
function mkDepthTex(s){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);return t;}
const SH_DUMMY=mkDepthTex(1);
function setupShadow(size){
  if(SH.size===size)return;if(SH.tex){gl.deleteTexture(SH.tex);gl.deleteFramebuffer(SH.fb);SH.tex=SH.fb=null;}SH.size=size;if(!size)return;
  SH.tex=mkDepthTex(size);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,SH.tex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.deleteFramebuffer(f);gl.deleteTexture(SH.tex);SH.tex=null;SH.size=0;}else SH.fb=f;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function lightMatrix(cx,cz,Rr,sun){
  const D=420,size=SH.size||1024,tx=2*Rr/size;
  // light basis (same as m4.look), snap the centre to whole shadow texels
  let zx=sun[0],zy=sun[1],zz=sun[2];let xx=zz,xz=-zx,l=Math.hypot(xx,xz)||1;xx/=l;xz/=l;
  const yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;
  const pr=cx*xx+cz*xz,pu=cx*yx+cz*yz,dr=Math.round(pr/tx)*tx-pr,du=Math.round(pu/tx)*tx-pu;
  cx+=xx*dr+yx*du;const cy=yy*du;cz+=xz*dr+yz*du;
  m4.look(SH.LV,cx+sun[0]*D,cy+sun[1]*D,cz+sun[2]*D,cx,cy,cz);
  m4.ortho(SH.LP,-Rr,Rr,-Rr,Rr,20,D+260);m4.mul(SH.LVP,SH.LP,SH.LV);frustum(SH.LVP,SH.FR);
  return 1/size;
}

// ---- sky, light and grading by hour and weather ----
const KF=[ // hour, zenith, horizon, sun colour, sun intensity, sky ambient, ground ambient, exposure, lift, gain, saturation
 [0,0x04070f,0x0b1322,0x6d86b8,0.26,0x26304a,0x101116,1.3,0x020610,0xffeedd,1.08],
 [4.6,0x060a16,0x121b30,0x6d86b8,0.24,0x26304a,0x101116,1.3,0x020610,0xffeedd,1.08],
 [5.8,0x1c2a4a,0x7a5a6a,0xff9a6a,0.15,0x343a52,0x18161a,1.2,0x060410,0xfff0e6,1.1],
 [6.9,0x3d6aa8,0xf2a46e,0xffb27a,0.6,0x5a6a86,0x2a2420,1.06,0x05040c,0xfff1dc,1.16],
 [8.6,0x3f7ccb,0xaecbe6,0xfff0d8,0.86,0x8597b0,0x4a443c,1.04,0x020408,0xfffaf2,1.15],
 [13,0x3474c4,0xbcd6ec,0xffffff,0.92,0x8a9cb6,0x4e4840,1.04,0x020409,0xfffcf6,1.15],
 [16.6,0x3c72b8,0xd8cdb0,0xffe6bc,0.86,0x8494ac,0x4a443c,1.05,0x040409,0xfff2e2,1.18],
 [18.3,0x34497a,0xf59a5a,0xff8a45,0.66,0x5a5c78,0x352a26,1.06,0x06040c,0xffe8cc,1.2],
 [19.2,0x1c2448,0xb0566a,0xff6a50,0.25,0x3a3a58,0x201a1e,1.15,0x050412,0xfff0dc,1.12],
 [20.2,0x0a1024,0x2a2440,0x6d86b8,0.24,0x262c46,0x101116,1.28,0x020612,0xffeedd,1.08],
 [24,0x04070f,0x0b1322,0x6d86b8,0.26,0x26304a,0x101116,1.3,0x020610,0xffeedd,1.08]];
const ENV={zen:[0,0,0],hor:[0,0,0],sunC:[0,0,0],ambS:[0,0,0],ambG:[0,0,0],fog:[0,0,0],sun:[0,1,0],sunD:[0,1,0],nt:0,expo:1,lift:[0,0,0],gain:[1,1,1],sat:1,shK:1,fogMul:1};
function skyEnv(h){
  let i=0;while(i<KF.length-2&&KF[i+1][0]<=h)i++;
  const a=KF[i],b=KF[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1),mx=ia=>mixC(C3(a[ia]),C3(b[ia]),t);
  const rk=G.rainK,ck=clamp((G.cloud-0.35)/0.6,0,1);
  ENV.zen=mx(1);ENV.hor=mx(2);let si=lerp(a[4],b[4],t)*(1-0.35*ck-0.4*rk);ENV.sunC=mulC(mx(3),si);
  ENV.ambS=mulC(mx(5),1.05);ENV.ambG=mulC(mx(6),1.5);
  const dayT=(h-6)/13,ang=dayT*PI,elev=Math.sin(ang);
  const sd=[Math.cos(ang)*0.85,Math.sin(ang),0.5];let l=Math.hypot(...sd);ENV.sunD=sd.map(v=>v/l);
  const md=[-0.35,0.62,-0.45];l=Math.hypot(...md);const mdn=md.map(v=>v/l);
  const k=sstep(-0.1,0.08,elev);const ld=mixC(mdn,ENV.sunD,k);l=Math.hypot(...ld);ENV.sun=ld.map(v=>v/l);
  ENV.nt=1-sstep(-0.06,0.16,elev);
  if(rk>0||ck>0){const gray=mixC([0.55,0.58,0.62],[0.09,0.1,0.13],ENV.nt),w=Math.max(rk*0.85,ck*0.45);
    ENV.zen=mixC(ENV.zen,mulC(gray,0.85),w);ENV.hor=mixC(ENV.hor,gray,w);ENV.ambS=mixC(ENV.ambS,mulC(gray,0.9),w*0.6);}
  ENV.fog=mixC(ENV.hor,ENV.zen,0.12);ENV.fogMul=1+rk*0.9;
  ENV.expo=lerp(a[7],b[7],t);ENV.lift=mulC(mx(8),1);ENV.gain=mx(9);ENV.sat=lerp(a[10],b[10],t)*(1-0.25*rk);
  ENV.shK=sstep(0.03,0.2,elev)*(1-0.7*rk-0.3*ck);
  if(rk>0)ENV.gain=mixC(ENV.gain,[0.95,0.985,1.03],rk*0.7); /* life: rain grades a little cooler */
  return ENV;
}
