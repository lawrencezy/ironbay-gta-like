// ================= world: procedural island city =================
const ST=[],GLW=[],COLS=[],LAMPS=[],HEADS=[],SPOTS=[],AREAS=[],FOOT=[],BLK=[],RAMPS=[],BREAK=[];
// life: buildings with their material and street side (facade detail, neon, shopfronts) and benches people sit on
const BLDS=[],BENCHES=[];
const S=(x,y,z,yw,sx,sy,sz,pt,c,m,tag,rl=0,p1=0)=>{ST.push([x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m,rl,p1,0,0,tag]);};
const SB=(x0,y0,z0,x1,y1,z1,c,m,tag)=>{ST.push([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,0,x1-x0,y1-y0,z1-z0,0,c[0],c[1],c[2],m,0,0,0,0,tag]);};
const GW=(x,y,z,sx,sy,sz,c,tag)=>{GLW.push([x,y,z,0,sx,sy,sz,0,c[0],c[1],c[2],M.GLOW,0,0,0,0,tag]);};
let HASHED=false; // colliders made after the spatial hash is built (detail modules) go straight into it
const COL=(x0,z0,x1,z1,top,k,ref)=>{const o={x0,z0,x1,z1,top,k,ref,on:true,q:0};COLS.push(o);if(HASHED)hashCol(o);return o;};
// a sign: front face (local +z) faces yaw direction; cell from the atlas
const SIGN=(x,y,z,yw,w,h,key,frame)=>{S(x,y,z,yw,w,h,0.22,0,frame||C3(0x202226),M.SIGN,undefined,0,ATLAS.cells[key]??0);};
const PL={
 walk:C3(0xbab4a8),plaza:C3(0xd0c9bb),path:C3(0xcdb98e),asph:C3(0x34363a),dock:C3(0x4a4c50),grass:C3(0x5a893b),sand:C3(0xe3d09f),wet:C3(0xb7a378),
 base:C3(0x6c675f),rail:C3(0x8f949a),trunk:C3(0x6b4a2f),stone:C3(0x9a958b),water:C3(0x1a5a6a),ac:C3(0x9ea3a8),dirt:C3(0x8a6f4e),
 leaf:[0x4f7f3a,0x5f8f40,0x3e6c33,0x6e9440,0x7a8f3a].map(C3),leafA:[0xc4822f,0xd0a03a,0xa8502a].map(C3),pine:[0x2f5a3a,0x355f33,0x2a4f36].map(C3),
 tower:[0x35556e,0x2b3b4a,0x4f6f8c,0x8b969f,0x6a583f,0xb7b0a2,0x31505a,0x5d6670].map(C3),
 mid:[0x9a4e3a,0xc7b089,0xd6cdbd,0x878c91,0xb5623d,0x58636d,0xa59781,0x7b4737,0xc9a46b].map(C3),
 house:[0xece6da,0xf1d9a6,0xb7cfd8,0xe7b39f,0xd5cfc2,0xc8a27c,0xd9e3c9].map(C3),
 roof:[0x6b392d,0x3b3e43,0x584839,0x7b4a37,0x40505c].map(C3),
 pastel:[0xf4ebdd,0xf5ccb4,0xc6e2de,0xf1e2a2,0xf0c4c4,0xd8e8f2].map(C3),
 cont:[0xb8392a,0x2c7fb8,0xe39a1b,0x2f9a5a,0x7a4aa0,0xcf5a1a,0x1a8f84,0x7d878c,0xe3ddd0,0x3a4a8c].map(C3),
 wh:[0x8b9299,0x5a7083,0x96674c,0x76887a,0xa9a39a].map(C3),
 yel:C3(0xf2b705),red:C3(0xc23b2a),white:C3(0xeeeeea),dark:C3(0x232528),lamp:C3(0xffd9a0),metal:C3(0x50555b),bin:C3(0x2f5a3c),hyd:C3(0xc8231e),wood:C3(0x8a5a35)
};
const SHOPS=['cvs','noodle','cafe','bbq','lotto','phone','pharm','lobster','netbar','gym','flower','hardware','paper','vet','tea','shoe','barber','fruit','bun'];
const ADS=['ad_beer','ad_food','ad_estate','ad_express','ad_live','ad_bank','ad_ebike','ad_date','ad_fm','ad_ins'];
const PARKS=new Set(['2,4','8,1','3,10','9,5']),LOTS=new Set(['3,5','8,9','9,3','6,1']);
const SPECIAL={'1,6':'safe','5,5':'land','2,9':'bao','7,10':'site','4,1':'police','9,10':'tv','5,9':'market'};
function district(i,j){
  if(j===CANAL_J)return 'canal';
  if(i===11)return 'docks';
  const k=i+','+j;
  if(SPECIAL[k])return SPECIAL[k];
  if(PARKS.has(k))return 'park';
  if(LOTS.has(k))return 'lot';
  const dc=Math.max(Math.abs(i-5.5),Math.abs(j-4.5));
  if(j<=7&&dc<=1.5)return 'down';
  if(j===11)return 'beach';
  if(j>=9)return 'south';
  if(j<=7&&dc<=3.5&&i>=2&&i<=9)return 'mid';
  return 'res';
}
function dname(b){
  switch(b.d){case 'down':case 'land':return '市中心';case 'mid':case 'lot':case 'police':return '中城';case 'docks':return '港口区';case 'park':return '公园';
    case 'beach':return '海滨';case 'south':case 'bao':case 'site':case 'tv':return '南岸';case 'market':return '南岸夜市';case 'safe':return '西岭';case 'canal':return '运河';
    default:return b.j<=1?'北山':b.i<=1?'西岭':'东坡';}
}
const splitLots=(x0,z0,x1,z1,[nx,nz])=>{const o=[];for(let a=0;a<nx;a++)for(let c=0;c<nz;c++)o.push([lerp(x0,x1,a/nx),lerp(z0,z1,c/nz),lerp(x0,x1,(a+1)/nx),lerp(z0,z1,(c+1)/nz),a,c]);return o;};

function tree(x,z,s,kind=0){
  const y=0.17,th=(kind===1?1.4:2.0)*s;
  TRUNK.add(x,y+th*0.55,z,x*1.7+z*2.3,0.46*s,th*1.1,0.46*s,0,PL.trunk,M.SOFT);   // no R0() here: the city must stay where it was
  if(kind===1){const c=pick(PL.pine,R0);for(let k=0;k<3;k++){const w=(3.0-k*0.8)*s;CONE.add(x,y+th+0.8*s+k*1.1*s,z,R0()*TAU,w,1.7*s,w,0,mulC(c,1+k*0.08),M.SOFT,0,0,undefined,1);}}
  else{const c=kind===2?pick(PL.leafA,R0):pick(PL.leaf,R0);
    leafAt(x,y+th+1.1*s,z,R0()*TAU,3.3*s,2.7*s,3.3*s,c);
    leafAt(x+0.5*s,y+th+2.15*s,z-0.3*s,R0()*TAU,2.3*s,1.9*s,2.3*s,mulC(c,1.1));
    leafAt(x-0.6*s,y+th+1.6*s,z+0.5*s,R0()*TAU,2.0*s,1.7*s,2.0*s,mulC(c,0.92));}
  COL(x-0.35,z-0.35,x+0.35,z+0.35,y+th+3*s,'t');
}
function parapet(x0,z0,x1,z1,y0){SB(x0,y0,z0,x1,y0+0.9,z1,PL.rail,M.PLAIN);}
let LID=0;
function lamp(x,z,dx,dz){
  const id=++LID,tag='L'+id,y=0.15;
  POLE.add(x,y+2.8,z,0,0.24,5.6,0.24,0,PL.metal,M.PLAIN,0,0,tag);
  SB(x-0.17,y,z-0.17,x+0.17,y+0.5,z+0.17,PL.metal,M.PLAIN,tag);                                   // the foot
  POLE.add(x+dx*0.8,y+5.55,z+dz*0.8,Math.atan2(dx,dz),0.11,1.7,0.11,HPI,PL.metal,M.PLAIN,0,0,tag);   // the arm, thinning outward
  const hx=x+dx*1.6,hz=z+dz*1.6;
  LHEAD.add(hx,y+5.44,hz,Math.atan2(dx,dz),0.44,0.18,0.74,0,PL.lamp,M.NLAMP,0,0,tag);
  GW(hx,0.03,hz,12,0.02,12,[0.56,0.41,0.22],tag);GW(hx,y+5.3,hz,1.4,1.4,1.4,[0.5,0.38,0.2],tag);
  const L={id,tag,x,z,dx,dz,on:true,kind:'lamp'};L.col=COL(x-0.2,z-0.2,x+0.2,z+0.2,5.7,'brk',L);LAMPS.push(L);BREAK.push(L);
}
function streetProp(x,z,yw,kind){
  const tag='P'+(BREAK.length+1)+kind,o={tag,x,z,on:true,kind};
  if(kind==='bin'){SB(x-0.28,0.15,z-0.28,x+0.28,1.0,z+0.28,PL.bin,M.PLAIN,tag);SB(x-0.32,1.0,z-0.32,x+0.32,1.08,z+0.32,mulC(PL.bin,0.7),M.PLAIN,tag);o.col=COL(x-0.3,z-0.3,x+0.3,z+0.3,1.1,'brk',o);}
  else if(kind==='hyd'){SB(x-0.17,0.15,z-0.17,x+0.17,0.82,z+0.17,PL.hyd,M.PLAIN,tag);SB(x-0.24,0.6,z-0.08,x+0.24,0.7,z+0.08,PL.hyd,M.PLAIN,tag);SB(x-0.12,0.82,z-0.12,x+0.12,0.95,z+0.12,mulC(PL.hyd,0.8),M.PLAIN,tag);o.col=COL(x-0.2,z-0.2,x+0.2,z+0.2,1,'brk',o);}
  else{const cs=Math.cos(yw),sn=Math.sin(yw);S(x,0.62,z,yw,1.9,0.1,0.5,0,PL.wood,M.PLAIN);BENCHES.push({x,z,h:yw,by:null});S(x-sn*0.24,0.95,z-cs*0.24,yw,1.9,0.5,0.08,0,PL.wood,M.PLAIN);
    for(const s of [-0.8,0.8])S(x+cs*s,0.38,z-sn*s,yw,0.08,0.46,0.42,0,PL.metal,M.PLAIN);COL(x-0.6,z-0.6,x+0.6,z+0.6,1,'b');return;}
  BREAK.push(o);
}
function roofStuff(x0,z0,x1,z1,y,big,face){
  const w=x1-x0,d=z1-z0,n=ri(1,3,R0);
  for(let i=0;i<n;i++){const s=1.1+R0()*1.3;if(w<2*s+1||d<2*s+1)break;const x=lerp(x0+s,x1-s,R0()),z=lerp(z0+s,z1-s,R0());SB(x-s/2,y,z-s/2,x+s/2,y+0.8+R0()*0.8,z+s/2,PL.ac,M.PLAIN);}
  if(big&&R0()<0.5){const x=(x0+x1)/2,z=(z0+z1)/2,h=6+R0()*14;SB(x-0.15,y,z-0.15,x+0.15,y+h,z+0.15,PL.metal,M.PLAIN);S(x,y+h+0.2,z,0,0.45,0.45,0.45,0,C3(0xff2a1a),M.EMIS);}
  else if(!big&&R0()<0.3&&w>6&&d>6){const x=lerp(x0+2,x1-2,R0()),z=lerp(z0+2,z1-2,R0());SB(x-1.1,y,z-1.1,x+1.1,y+1.5,z+1.1,PL.metal,M.PLAIN);SB(x-1.4,y+1.5,z-1.4,x+1.4,y+3.7,z+1.4,C3(0x8a6a4a),M.PLAIN);}
  if(face!=null&&R0()<0.3&&Math.max(w,d)>9){
    const along=Math.abs(Math.sin(face))<0.5,x=(x0+x1)/2,z=(z0+z1)/2,L=Math.min(along?w:d,14)*0.85,hh=L/4;
    const ox=Math.sin(face)*(along?0:(w/2-1)),oz=Math.cos(face)*(along?(d/2-1):0);
    for(const s of [-0.35,0.35]){const px=x+ox+(along?s*L:0),pz=z+oz+(along?0:s*L);SB(px-0.12,y,pz-0.12,px+0.12,y+1.4,pz+0.12,PL.metal,M.PLAIN);}
    SIGN(x+ox,y+1.4+hh/2,z+oz,face,L,hh,pick(ADS,R0));
  }
}
function tower(x0,z0,x1,z1,h,col,face){
  let top=0.17+h;SB(x0,0.17,z0,x1,top,z1,col,M.BLD);
  let a0=x0,b0=z0,a1=x1,b1=z1;
  if(h>28&&R0()<0.6){const w=x1-x0,d=z1-z0,s=0.14+R0()*0.12,h2=h*(0.18+R0()*0.3);
    a0=x0+w*s;a1=x1-w*s;b0=z0+d*s;b1=z1-d*s;SB(a0,top,b0,a1,top+h2,b1,mulC(col,1.06),M.BLD+0.6);top+=h2;
    if(h>60&&R0()<0.5){const h3=h*0.12,c0=a0+(a1-a0)*0.2,c1=a1-(a1-a0)*0.2,e0=b0+(b1-b0)*0.2,e1=b1-(b1-b0)*0.2;SB(c0,top,e0,c1,top+h3,e1,col,M.BLD+0.6);a0=c0;a1=c1;b0=e0;b1=e1;top+=h3;}}
  if(R0()<0.35)SB(a0-0.05,top-1.0,b0-0.05,a1+0.05,top-0.4,b1+0.05,pick([0xbfe8ff,0xffe2a8,0xff8fb0].map(C3),R0),M.NLAMP);
  roofStuff(a0,b0,a1,b1,top,true,face);
  COL(x0,z0,x1,z1,top,'b');FOOT.push([x0,z0,x1,z1,top]);BLDS.push({x0,z0,x1,z1,h,top,m:M.BLD,d:'tower',face,col,rr:[a0,b0,a1,b1]});
}
// which way a lot faces the street: yaw of the outward normal of its outermost side
function lotFace(L,b){const o=[];if(L[0]<=b.ix0+0.01)o.push(-HPI);if(L[2]>=b.ix1-0.01)o.push(HPI);if(L[1]<=b.iz0+0.01)o.push(PI);if(L[3]>=b.iz1-0.01)o.push(0);return o.length?pick(o,R0):null;}
function shopSign(x0,z0,x1,z1,face,key){
  const w=Math.min((Math.abs(Math.sin(face))>0.5?z1-z0:x1-x0)-1.5,7.5);if(w<2.5)return;
  const cx=(x0+x1)/2,cz=(z0+z1)/2,ox=Math.sin(face),oz=Math.cos(face);
  const hx=Math.abs(ox)>0.5?(x1-x0)/2:0,hz=Math.abs(oz)>0.5?(z1-z0)/2:0;
  SIGN(cx+ox*(hx+0.14),3.7,cz+oz*(hz+0.14),face,w,w/4.2,key||pick(SHOPS,R0));
}
function genDown(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const dc=Math.max(Math.abs(b.i-5.5),Math.abs(b.j-4.5));
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[1,1],[2,1],[1,2],[2,2],[2,2]],R0))){
    const m=1.6,h=24+R0()*55+(1.6-dc)*28;tower(L[0]+m,L[1]+m,L[2]-m,L[3]-m,h,pick(PL.tower,R0),lotFace(L,b));}
}
let LANDMARK=null;
function genLand(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2,col=C3(0x2c4256);
  SB(cx-14,0.17,cz-14,cx+14,72,cz+14,col,M.BLD);
  SB(cx-10.5,72,cz-10.5,cx+10.5,124,cz+10.5,mulC(col,1.08),M.BLD+0.6);
  SB(cx-6.5,124,cz-6.5,cx+6.5,152,cz+6.5,mulC(col,1.15),M.BLD+0.6);
  SB(cx-7,150,cz-7,cx+7,151.2,cz+7,C3(0xbfe8ff),M.NLAMP);SB(cx-10.8,122.6,cz-10.8,cx+10.8,123.4,cz+10.8,C3(0xffe2a8),M.NLAMP);
  SB(cx-0.6,152,cz-0.6,cx+0.6,182,cz+0.6,PL.metal,M.PLAIN);
  LANDMARK={x:cx,y:182.6,z:cz};
  COL(cx-14,cz-14,cx+14,cz+14,182,'b');FOOT.push([cx-14,cz-14,cx+14,cz+14,182]);
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])tree(cx+sx*16.2,cz+sz*16.2,0.85);
}
function genMid(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[2,2],[2,2],[3,2],[2,3],[2,1],[1,2]],R0))){
    const m=0.8+R0()*0.8,h=9+R0()*26,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,col=pick(PL.mid,R0),mt=R0()<0.55?M.BLD:M.BLD2,face=lotFace(L,b);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,mt);let top=0.17+h;
    SB(x0-0.25,top,z0-0.25,x1+0.25,top+0.5,z1+0.25,mulC(col,0.8),M.PLAIN);top+=0.5;
    if(face!=null&&R0()<0.45)shopSign(x0,z0,x1,z1,face);
    roofStuff(x0,z0,x1,z1,top,false,face);COL(x0,z0,x1,z1,top,'b');FOOT.push([x0,z0,x1,z1,top]);BLDS.push({x0,z0,x1,z1,h,top,m:mt,d:'mid',face,col});
  }
}
function house(L,b){
  const [x0,z0,x1,z1,a]=L;
  const hw=7+R0()*3,hd=7+R0()*3,cx=(x0+x1)/2+(R0()-0.5)*2,cz=(z0+z1)/2+(R0()-0.5)*2,h=3.6+R0()*1.6,col=pick(PL.house,R0);
  const hx0=cx-hw/2,hx1=cx+hw/2,hz0=cz-hd/2,hz1=cz+hd/2;
  // walls with a front door toward the lot's street (M.HOUSE: the fraction names the side), an upper floor on some, pitched roofs.
  // The seeded generator is asked exactly as before v0.6.2 (the city must not move); what is new takes its chances from the place.
  SB(hx0,0.17,hz0,hx1,0.17+h,hz1,col,M.HOUSE+(a===0?0.1:0.3));let top=0.17+h,two=false;
  if(R0()<0.45){two=true;const h2=2.8+R0()*0.8,rx0=hx0+hw*0.2,rx1=hx1-hw*0.1,rz0=hz0+hd*0.1,rz1=hz1-hd*0.2;
    SB(rx0,top,rz0,rx1,top+h2,rz1,col,M.HOUSE);roofOn(rx0,rz0,rx1,rz1,top+h2,pick(PL.roof,R0),col);}
  {const rc=pick(PL.roof,R0);if(two)SB(hx0-0.3,top,hz0-0.3,hx1+0.3,top+0.22,hz1+0.3,rc,M.PLAIN);else roofOn(hx0,hz0,hx1,hz1,top,rc,col);}
  COL(hx0,hz0,hx1,hz1,top+3,'b');FOOT.push([hx0,hz0,hx1,hz1,top]);BLDS.push({x0:hx0,z0:hz0,x1:hx1,z1:hz1,h,top,m:M.BLD2,d:'house',face:null,col});
  for(const [tx,tz] of [[x0+1.6,z0+1.6],[x1-1.6,z0+1.6],[x0+1.6,z1-1.6],[x1-1.6,z1-1.6]])if(R0()<0.45)tree(tx,tz,0.75+R0()*0.4,R0()<0.12?2:R0()<0.25?1:0);
  if(R0()<0.45){
    if(a===0&&hx0-x0>5.8){SB(x0,0.17,cz-1.6,hx0,0.185,cz+1.6,PL.plaza,M.CONC);SPOTS.push({x:x0+2.8,z:cz,h:-HPI});}
    else if(a===1&&x1-hx1>5.8){SB(hx1,0.17,cz-1.6,x1,0.185,cz+1.6,PL.plaza,M.CONC);SPOTS.push({x:x1-2.8,z:cz,h:HPI});}
  }
}
function genRes(b){SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.grass,M.GRASS);for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,[2,2]))house(L,b);}
const SAFE={x:103.5,z:358,carX:99,carZ:358,carH:HPI,sx:101.8,sz:360.3};
function genSafe(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.grass,M.GRASS);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,[2,2]))if(L[4]===0)house(L,b);
  const wcol=C3(0xf3f1ea),x1=b.x1,cz=(b.z0+b.z1)/2;
  // the white house: a modern one with flat roofs. On the street side a window, a double garage and the front door (the last bay)
  SB(x1-21,0.17,cz-15,x1-9,5.4,cz,wcol,M.HOUSE+0.35);SB(x1-21.4,5.4,cz-15.4,x1-8.6,5.9,cz+0.4,C3(0x2f3338),M.PLAIN);
  SB(x1-19.5,5.9,cz-14,x1-13,8.8,cz-5,wcol,M.HOUSE);SB(x1-19.8,8.8,cz-14.3,x1-12.7,9.2,cz-4.7,C3(0x2f3338),M.PLAIN);
  SB(x1-9.03,0.17,cz-11.1,x1-8.86,2.75,cz-3.9,C3(0x3b4047),M.CONT);
  SB(x1-9,0.17,cz-9,x1-3,0.19,cz-3,PL.plaza,M.CONC);
  COL(x1-21,cz-15,x1-9,cz,9.2,'b');FOOT.push([x1-21,cz-15,x1-9,cz,9]);
  SB(x1-21,0.17,cz+3,x1-11,0.3,cz+13,PL.stone,M.PLAIN);SB(x1-20.5,0.17,cz+3.5,x1-11.5,0.27,cz+12.5,C3(0x2aa7c9),M.WATER);COL(x1-21,cz+3,x1-11,cz+13,0.3,'w');
  tree(x1-8,cz+4,1.0);tree(x1-8,cz+15,0.9,1);tree(b.ix0+4,cz+14,1.1,2);
}
const BAO=sidePt(2,9,2);
function genBao(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.dock,M.PLAIN);
  const cx=(b.x0+b.x1)/2,z0=b.iz0+5,col=C3(0xb8b2a6);
  SB(cx-10,0.17,z0,cx+10,6.5,z0+13,col,M.BLD2);SB(cx-10.4,6.5,z0-0.4,cx+10.4,7,z0+13.4,C3(0x8a3a2a),M.PLAIN);
  SB(cx-7,0.17,z0-0.06,cx+7,4.6,z0+0.04,C3(0x15171a),M.PLAIN);
  SIGN(cx,5.6,z0-0.2,PI,9,1.6,'bao',C3(0x5a1a14));
  COL(cx-10,z0,cx+10,z0+13,7,'b');FOOT.push([cx-10,z0,cx+10,z0+13,7]);
  for(const [tx,tz] of [[cx-13,z0+2],[cx-13,z0+3.2],[cx+13,z0+1.5]])SB(tx-0.4,0.17,tz-0.4,tx+0.4,0.75,tz+0.4,C3(0x161616),M.PLAIN);
  SPOTS.push({x:cx-13,z:z0+9,h:0},{x:cx+13,z:z0+9,h:0});
  for(const L of splitLots(b.ix0,b.iz0+20,b.ix1,b.iz1,[3,1])){const h=5+R0()*6,c=pick(PL.pastel,R0);SB(L[0]+0.6,0.17,L[1]+0.6,L[2]-0.6,0.17+h,L[3]-0.6,c,M.BLD2);COL(L[0]+0.6,L[1]+0.6,L[2]-0.6,L[3]-0.6,h,'b');FOOT.push([L[0]+0.6,L[1]+0.6,L[2]-0.6,L[3]-0.6,h]);}
}
const PSTATION=sidePt(4,1,3);
function genPolice(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const cx=(b.x0+b.x1)/2,z1=b.iz1-9,col=C3(0xe6e8ec);
  SB(cx-14,0.17,b.iz0+3,cx+14,13,z1,col,M.BLD);SB(cx-14.3,13,b.iz0+2.7,cx+14.3,13.6,z1+0.3,C3(0x1d4fa3),M.PLAIN);
  SB(cx-14.05,3.6,z1-0.02,cx+14.05,4.3,z1+0.08,C3(0x1d4fa3),M.PLAIN);
  SIGN(cx,7.4,z1+0.15,0,11,1.9,'police',C3(0x0d2a5a));
  SB(cx-0.15,13.6,b.iz0+8,cx+0.15,21,b.iz0+8.3,PL.metal,M.PLAIN);S(cx,21.3,b.iz0+8.15,0,0.5,0.5,0.5,0,C3(0x3d8bff),M.EMIS);
  COL(cx-14,b.iz0+3,cx+14,z1,14,'b');FOOT.push([cx-14,b.iz0+3,cx+14,z1,13]);
  for(let k=0;k<3;k++)SPOTS.push({x:cx-8+k*8,z:z1+4.5,h:PI,model:'police'});
}
const TVST=sidePt(9,10,2);
function genTV(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const cx=(b.x0+b.x1)/2,z0=b.iz0+7,col=C3(0xd8dbe0);
  SB(cx-13,0.17,z0,cx+13,16,z0+20,col,M.BLD);SB(cx-6,16,z0+6,cx+6,26,z0+16,mulC(col,0.95),M.BLD+0.6);
  SB(cx-0.8,26,z0+10.2,cx+0.8,58,z0+11.8,C3(0xc4161c),M.PLAIN);for(let k=0;k<4;k++)SB(cx-1.6,30+k*7,z0+10,cx+1.6,30.6+k*7,z0+12,PL.white,M.PLAIN);
  S(cx,58.5,z0+11,0,0.7,0.7,0.7,0,C3(0xff2a1a),M.EMIS);
  SIGN(cx,10,z0-0.15,PI,13,2.2,'tv',C3(0x8a0a10));
  COL(cx-13,z0,cx+13,z0+20,26,'b');FOOT.push([cx-13,z0,cx+13,z0+20,26]);
  tree(cx-16,z0-2,0.9);tree(cx+16,z0-2,0.9);
}
const SITE=sidePt(7,10,2);
function genSite(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.dirt,M.PLAIN);
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,fy=C3(0xd8d2c4);
  const fence=(x0,z0,x1,z1)=>{SB(x0,0.17,z0,x1,2.6,z1,fy,M.PLAIN);COL(x0,z0,x1,z1,2.6,'b');};
  fence(b.ix0,b.iz0,cx-6,b.iz0+0.3);fence(cx+6,b.iz0,b.ix1,b.iz0+0.3);fence(b.ix0,b.iz1-0.3,b.ix1,b.iz1);fence(b.ix0,b.iz0,b.ix0+0.3,b.iz1);fence(b.ix1-0.3,b.iz0,b.ix1,b.iz1);
  SIGN(cx-12,1.6,b.iz0-0.15,PI,8,1.9,'site',C3(0x6a5a10));SIGN(cx+12,1.6,b.iz0-0.15,PI,8,1.9,'ad_estate',C3(0x101014));
  const x0=cx-6,z0=cz-2,col=C3(0x9a9da2);
  for(let f=0;f<6;f++){const y=0.17+f*4;SB(x0-6,y+3.6,z0-6,x0+10,y+4,z0+10,col,M.PLAIN);
    for(const [px,pz] of [[-6,-6],[10,-6],[-6,10],[10,10],[2,-6],[2,10]])SB(x0+px-0.25,y,z0+pz-0.25,x0+px+0.25,y+3.6,z0+pz+0.25,col,M.PLAIN);}
  COL(x0-6,z0-6,x0+10,z0+10,24,'b');FOOT.push([x0-6,z0-6,x0+10,z0+10,24]);
  const tx=cx+12,tz=cz+10;SB(tx-0.8,0.17,tz-0.8,tx+0.8,40,tz+0.8,PL.yel,M.PLAIN);SB(tx-22,40,tz-0.7,tx+10,41.4,tz+0.7,PL.yel,M.PLAIN);SB(tx+6,37,tz-1.4,tx+10,40,tz+1.4,C3(0x606468),M.PLAIN);
  COL(tx-0.8,tz-0.8,tx+0.8,tz+0.8,40,'b');
  SB(b.ix0+2,0.17,b.iz1-8,b.ix0+8,2.8,b.iz1-3,C3(0x2f6fa8),M.BLD2);COL(b.ix0+2,b.iz1-8,b.ix0+8,b.iz1-3,3,'b');
  for(let k=0;k<4;k++)SB(cx+4+k*1.4,0.17,b.iz0+6,cx+4.8+k*1.4,0.5+k*0.2,b.iz0+9,C3(0x7a5a3a),M.PLAIN);
}
function genBeachfront(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[2,1],[1,1],[2,1]],R0))){
    const m=1.5,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,h=12+R0()*22,col=pick(PL.pastel,R0);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.BLD2);
    for(let k=1;k<Math.floor(h/3.1);k++){const y=0.17+k*3.1;SB(x0+0.4,y,z1,x1-0.4,y+0.16,z1+0.7,PL.white,M.PLAIN);}
    const top=0.17+h;SB(x0-0.2,top,z0-0.2,x1+0.2,top+0.5,z1+0.2,mulC(col,0.85),M.PLAIN);
    roofStuff(x0,z0,x1,z1,top+0.5,false,0);COL(x0,z0,x1,z1+0.7,top,'b');FOOT.push([x0,z0,x1,z1,top]);BLDS.push({x0,z0,x1,z1,h,top:top+0.5,m:M.BLD2,d:'beach',face:0,col});
  }
}
// the night market (22_market.js) replaces an old-town block, but draws the same random numbers, so the rest of the city stays as it was
function genMarketLot(b){const n=[ST.length,GLW.length,COLS.length,FOOT.length,BLDS.length];genSouth(b);ST.length=n[0];GLW.length=n[1];COLS.length=n[2];FOOT.length=n[3];BLDS.length=n[4];}
function genSouth(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[3,2],[2,2],[3,3]],R0))){
    const m=0.6,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,h=5+R0()*9,col=pick(R0()<0.5?PL.pastel:PL.mid,R0),face=lotFace(L,b);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.BLD2);SB(x0-0.2,0.17+h,z0-0.2,x1+0.2,0.57+h,z1+0.2,mulC(col,0.82),M.PLAIN);
    const ac=pick([0xd9483b,0x2f7fbf,0x2e9d6a,0xe8a33a,0x7a4a9a].map(C3),R0);
    if(L[1]===b.iz0)SB(x0+0.4,2.9,z0-1.4,x1-0.4,3.1,z0,ac,M.PLAIN);else if(L[3]===b.iz1)SB(x0+0.4,2.9,z1,x1-0.4,3.1,z1+1.4,ac,M.PLAIN);
    if(face!=null&&h>5.5&&R0()<0.75)shopSign(x0,z0,x1,z1,face);
    roofStuff(x0,z0,x1,z1,0.57+h,false,face);COL(x0,z0,x1,z1,h+0.6,'b');FOOT.push([x0,z0,x1,z1,h]);
    BLDS.push({x0,z0,x1,z1,h,top:0.57+h,m:M.BLD2,d:'south',face,col,awn:L[1]===b.iz0?PI:L[3]===b.iz1?0:null});
  }
}
const DROP=sidePt(11,5,0);
function genDocks(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.dock,M.PLAIN);
  const zm=(b.iz0+b.iz1)/2;
  if(b.j===5){
    const x0=b.ix0+4,x1=b.ix1-1.5,z0=b.iz0+1.5,z1=b.iz1-1.5,h=11,col=C3(0x5a7083);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.CONT);SB(x0-0.3,h+0.17,z0-0.3,x1+0.3,h+0.8,z1+0.3,mulC(col,0.7),M.PLAIN);
    SB(x0-0.12,0.17,DROP.z-4,x0+0.02,6.4,DROP.z+4,C3(0x1d2024),M.PLAIN);SB(x0-0.3,6.4,DROP.z-4.4,x0,6.9,DROP.z+4.4,PL.yel,M.PLAIN);
    SIGN(x0-0.2,8.4,DROP.z,-HPI,8,1.8,'warehouse',C3(0x1a2a3a));
    COL(x0,z0,x1,z1,h+0.8,'b');FOOT.push([x0,z0,x1,z1,h]);return;}
  const h=8+R0()*5,col=pick(PL.wh,R0),wx0=b.ix0+1.5,wx1=b.ix1-1.5,wz0=b.iz0+1.5,wz1=zm-1;
  SB(wx0,0.17,wz0,wx1,0.17+h,wz1,col,M.CONT);SB(wx0-0.3,0.17+h,wz0-0.3,wx1+0.3,0.77+h,wz1+0.3,mulC(col,0.72),M.PLAIN);
  COL(wx0,wz0,wx1,wz1,h+0.8,'b');FOOT.push([wx0,wz0,wx1,wz1,h]);
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){const cx=b.ix0+4+c*8.4,cz=zm+4+r*8.6,n=ri(1,3,R0);
    for(let k=0;k<n;k++)SB(cx-1.25,0.17+k*2.6,cz-3.05,cx+1.25,0.17+(k+1)*2.6,cz+3.05,pick(PL.cont,R0),M.CONT);
    COL(cx-1.25,cz-3.05,cx+1.25,cz+3.05,0.17+n*2.6,'b');FOOT.push([cx-1.25,cz-3.05,cx+1.25,cz+3.05,n*2.6]);}
}
function genPark(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.grass,M.GRASS);
  const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2;
  SB(b.ix0,0.17,cz-1.6,b.ix1,0.19,cz+1.6,PL.path,M.CONC);SB(cx-1.6,0.17,b.iz0,cx+1.6,0.19,b.iz1,PL.path,M.CONC);
  SB(cx-3.2,0.17,cz-3.2,cx+3.2,0.75,cz+3.2,PL.stone,M.PLAIN);SB(cx-2.7,0.2,cz-2.7,cx+2.7,0.7,cz+2.7,PL.water,M.WATER);
  SB(cx-0.4,0.75,cz-0.4,cx+0.4,2.3,cz+0.4,PL.stone,M.PLAIN);S(cx,2.4,cz,0,1.2,0.3,1.2,0,PL.stone,M.PLAIN);
  COL(cx-3.2,cz-3.2,cx+3.2,cz+3.2,2.3,'b');
  const qx=R0()<0.5?-1:1,qz=R0()<0.5?-1:1,px=cx+qx*9.5,pz=cz+qz*9.5;
  SB(px-6,0.17,pz-5,px+6,0.32,pz+5,PL.stone,M.PLAIN);SB(px-5.5,0.17,pz-4.5,px+5.5,0.29,pz+4.5,PL.water,M.WATER);COL(px-6,pz-5,px+6,pz+5,0.3,'w');
  for(let n=0;n<20;n++){const tx=lerp(b.ix0+1.5,b.ix1-1.5,R0()),tz=lerp(b.iz0+1.5,b.iz1-1.5,R0());
    if(Math.abs(tx-cx)<3||Math.abs(tz-cz)<3)continue;if(Math.abs(tx-px)<7.5&&Math.abs(tz-pz)<6.5)continue;tree(tx,tz,0.85+R0()*0.6,R0()<0.2?2:R0()<0.3?1:0);}
  for(const [bx,bz,yw] of [[cx-8,cz-2.6,0],[cx+8,cz+2.6,PI],[cx-2.6,cz+8,HPI],[cx+2.6,cz-8,-HPI]]){if(Math.abs(bx-px)<7&&Math.abs(bz-pz)<6)continue;streetProp(bx,bz,yw,'bench');}
}
function genLot(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.asph,M.PARK);
  const cz=(b.iz0+b.iz1)/2;
  for(const row of [-1,1])for(let x=Math.ceil((b.ix0+2)/3)*3+1.5;x<b.ix1-2;x+=3)SPOTS.push({x,z:cz+row*7.5,h:row<0?0:PI});
  SB(b.ix1-5,0.17,b.iz0+1,b.ix1-1,3,b.iz0+4,C3(0xe8e2d0),M.BLD2);COL(b.ix1-5,b.iz0+1,b.ix1-1,b.iz0+4,3,'b');
}
function genCanal(b){
  SB(b.x0,-0.36,b.z0,b.x1,0.15,b.z0+2,PL.walk,M.CONC);SB(b.x0,-0.36,b.z1-2,b.x1,0.15,b.z1,PL.walk,M.CONC);
  parapet(b.x0,b.z0+1.75,b.x1,b.z0+2,0.15);parapet(b.x0,b.z1-2,b.x1,b.z1-1.75,0.15);
  COL(b.x0,b.z0+1.75,b.x1,b.z1-1.75,0,'w');
}
// street furniture along one side of a block, avoiding corners, lamps and markers
const KEEP=[];const keepAway=(x,z,r)=>KEEP.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+r);
function furnish(b){
  const sides=[[b.x0+0.8,b.z0+6,b.x0+0.8,b.z1-6,HPI],[b.x1-0.8,b.z0+6,b.x1-0.8,b.z1-6,-HPI],[b.x0+6,b.z0+0.8,b.x1-6,b.z0+0.8,0],[b.x0+6,b.z1-0.8,b.x1-6,b.z1-0.8,PI]];
  for(const [ax,az,bx,bz,yw] of sides){const n=ri(0,2,R0);
    for(let k=0;k<n;k++){const t=R0(),x=lerp(ax,bx,t),z=lerp(az,bz,t);if(keepAway(x,z,1.2))continue;
      const r=R0(),kind=r<0.35?'bench':r<0.75?'bin':'hyd';streetProp(x,z,yw,kind);KEEP.push([x,z,1.2]);}}
}

// ---- named places, kept clear of furniture ----
const SITES_POS={del:sidePt(3,4,1),taxi:sidePt(7,4,3),race:sidePt(5,11,3),heist:sidePt(10,3,1),repair:sidePt(8,2,3)};
for(const p of [SAFE,BAO,PSTATION,TVST,SITE,DROP,...Object.values(SITES_POS)])KEEP.push([p.x,p.z,4]);

// ---- blocks ----
for(let i=0;i<N;i++){BLK.push([]);for(let j=0;j<N;j++){
  const x0=i*P+R/2,x1=(i+1)*P-R/2,z0=j*P+R/2,z1=(j+1)*P-R/2;
  const b={i,j,x0,z0,x1,z1,ix0:x0+SW,iz0:z0+SW,ix1:x1-SW,iz1:z1-SW,d:district(i,j)};BLK[i].push(b);
  if(b.d==='canal'){genCanal(b);continue;}
  SB(x0,-0.36,z0,x1,0.15,z1,PL.walk,M.CONC);
  const cx=(x0+x1)/2,cz=(z0+z1)/2;
  KEEP.push([cx+4,z1-0.7,1.5]);if(b.d!=='safe')KEEP.push([x1-0.7,cz-4,1.5]);
  ({down:genDown,land:genLand,mid:genMid,res:genRes,safe:genSafe,beach:genBeachfront,south:genSouth,docks:genDocks,park:genPark,lot:genLot,bao:genBao,police:genPolice,tv:genTV,site:genSite,market:genMarketLot})[b.d](b);
  AREAS.push({x0:x0+1.5,z0:z0+1.5,x1:x1-1.5,z1:z1-1.5,b});
  lamp(cx+4,z1-0.7,0,1);if(b.d!=='safe')lamp(x1-0.7,cz-4,1,0);
  if(i===0)lamp(x0+0.7,cz+4,-1,0);
  if(j===0||j===CANAL_J+1)lamp(cx-4,z0+0.7,0,-1);
  if(b.d==='market')KEEP.push([308,z0+1,6.5],[308,z1-1,6.5]); // the lane's ends (22_market.js)
  if(b.d!=='docks'&&b.d!=='site')furnish(b);
}}

// ---- roads ----
for(let k=0;k<=N;k++)for(let m=0;m<=N;m++){
  SB(k*P-R/2,-0.2,m*P-R/2,k*P+R/2,0,m*P+R/2,PL.asph,M.INTER);
  if(k<N)SB(k*P+R/2,-0.2,m*P-R/2,(k+1)*P-R/2,0,m*P+R/2,PL.asph,M.ROADX);
  if(m<N){const z0=m*P+R/2,z1=(m+1)*P-R/2;
    if(m===CANAL_J){SB(k*P-R/2,-0.75,z0,k*P+R/2,0,z1,PL.asph,M.ROADZ);
      SB(k*P-R/2,0,CANAL0-0.5,k*P-R/2+0.25,1.0,CANAL1+0.5,PL.rail,M.PLAIN);SB(k*P+R/2-0.25,0,CANAL0-0.5,k*P+R/2,1.0,CANAL1+0.5,PL.rail,M.PLAIN);
      COL(k*P-R/2,CANAL0,k*P-R/2+0.25,CANAL1,1,'r');COL(k*P+R/2-0.25,CANAL0,k*P+R/2,CANAL1,1,'r');
      SB(k*P-R/2+0.8,-1.6,CANAL0-1,k*P+R/2-0.8,-0.75,CANAL1+1,PL.base,M.PLAIN);
      for(const zz of [CANAL0+9,CANAL1-9])SB(k*P-3,-3,zz-1,k*P+3,-0.75,zz+1,PL.base,M.PLAIN);}
    else SB(k*P-R/2,-0.2,z0,k*P+R/2,0,z1,PL.asph,M.ROADZ);}
}
const nbr=(k,m)=>DIRS.reduce((n,[dx,dz])=>n+(inGrid(k+dx,m+dz)?1:0),0);
// traffic signals: one per approach on the far right corner, arm over the lane, plate with the cross street
for(let k=0;k<=N;k++)for(let m=0;m<=N;m++){
  if(nbr(k,m)<3)continue;
  for(let di=0;di<4;di++){const [dx,dz]=DIRS[di];if(!inGrid(k-dx,m-dz))continue;
    const rx=-dz,rz=dx,o=R/2+0.7,px=k*P+dx*o+rx*o,pz=m*P+dz*o+rz*o;
    if(px<XMIN+1||px>XMAX-1||pz<ZMIN+1||pz>W+R/2+30)continue;
    POLE.add(px,3.13,pz,0,0.27,5.96,0.27,0,PL.dark,M.PLAIN);SB(px-0.19,0.15,pz-0.19,px+0.19,0.6,pz+0.19,PL.dark,M.PLAIN);
    const al=o-LANE+0.4;POLE.add(px-rx*al/2,6.0,pz-rz*al/2,Math.atan2(-rx,-rz),0.14,al,0.14,HPI,PL.dark,M.PLAIN);
    HEADS.push({k,m,di,x:k*P+dx*o+rx*LANE,z:m*P+dz*o+rz*LANE,dx,dz});
    SIGN(px-dx*0.15,3.5,pz-dz*0.15,Math.atan2(-dx,-dz),2.3,0.56,di<2?'ns'+k:'ew'+m,C3(0x10306a));
    COL(px-0.2,pz-0.2,px+0.2,pz+0.2,6,'pole');}
}

// ---- coast, beach, harbour ----
SB(XMIN,-6,ZMIN,XMAX,-0.36,CANAL0,PL.base,M.PLAIN);
SB(XMIN,-6,CANAL1,XMAX,-0.36,W+R/2,PL.base,M.PLAIN);
const prom=(x0,z0,x1,z1)=>SB(x0,-0.36,z0,x1,0.15,z1,PL.walk,M.CONC);
prom(XMIN,ZMIN,-R/2,CANAL0);prom(XMIN,CANAL1,-R/2,W+R/2);
prom(W+R/2,ZMIN,XMAX,CANAL0);prom(W+R/2,CANAL1,XMAX,W+R/2);
prom(-R/2,ZMIN,W+R/2,-R/2);
parapet(XMIN,ZMIN,XMIN+0.3,CANAL0,0.15);parapet(XMIN,CANAL1,XMIN+0.3,W+R/2,0.15);
parapet(XMIN,ZMIN,XMAX,ZMIN+0.3,0.15);
parapet(XMIN,CANAL0-0.3,-R/2,CANAL0,0.15);parapet(XMIN,CANAL1,-R/2,CANAL1+0.3,0.15);
parapet(W+R/2,CANAL0-0.3,XMAX,CANAL0,0.15);parapet(W+R/2,CANAL1,XMAX,CANAL1+0.3,0.15);
for(let z=10;z<W;z+=14){if(z>CANAL0-3&&z<CANAL1+3)continue;SB(XMAX-0.9,0.15,z-0.3,XMAX-0.3,0.75,z+0.3,PL.dark,M.PLAIN);}
for(let x=20;x<W;x+=44)if(x%3)lamp(x,ZMIN+1.2,0,1);
COL(-300,-300,XMIN,ZMAX+300,99,'edge');COL(XMAX,-300,XMAX+300,ZMAX+300,99,'edge');
COL(-300,-300,XMAX+300,ZMIN,99,'edge');COL(-300,ZMAX,XMAX+300,ZMAX+300,99,'edge');
COL(XMIN-1,CANAL0,-R/2,CANAL1,0,'w');COL(W+R/2,CANAL0,XMAX+1,CANAL1,0,'w');
// beach
SB(XMIN,-1.0,W+R/2,XMAX,0.02,ZMAX,PL.sand,M.SAND);
SB(XMIN,-1.6,ZMAX,XMAX,-0.78,ZMAX+10,PL.wet,M.SAND);
const FW={x:210,y:19,z:W+25,r:16};
SB(FW.x-14,0.02,FW.z-4,FW.x+14,0.55,FW.z+4,C3(0x8a8f96),M.CONC);
for(const dz of [-1.8,1.8])for(const s of [-1,1]){const len=Math.hypot(8.5,FW.y-0.55);
  S(FW.x+s*4.25,(FW.y+0.55)/2,FW.z+dz,HPI,0.7,len,0.7,Math.atan2(-s*8.5,FW.y-0.55),C3(0xe8e4da),M.PLAIN);}
COL(FW.x-9.5,FW.z-2.6,FW.x+9.5,FW.z+2.6,22,'b');
SB(FW.x-3,0.55,FW.z-4,FW.x+3,3,FW.z-2.6,C3(0xd9483b),M.BLD2);
// jump ramps: start point, direction, length, width, height
function ramp(x,z,dx,dz,len,w,h,base){
  const r={x,z,dx,dz,len,w,h,base};RAMPS.push(r);
  const a=Math.atan2(h,len),L=Math.hypot(len,h),t=0.5,yw=Math.atan2(dx,dz);
  const cx=x+dx*len/2,cz=z+dz*len/2,cy=base+h/2-t/2*Math.cos(a);
  S(cx,cy,cz,yw,w,t,L,-a,C3(0xc9a66b),M.PLAIN);
  S(x+dx*(len-0.6),base+h/2,z+dz*(len-0.6),yw,w,h,1.2,0,C3(0x8a6a44),M.PLAIN);
  for(const s of [-1,1])S(cx-dz*s*(w/2),cy+0.35,cz+dx*s*(w/2),yw,0.15,0.4,L,-a,PL.yel,M.PLAIN);
  const ex=x+dx*(len-1.2),ez=z+dz*(len-1.2),ex2=x+dx*len,ez2=z+dz*len,hw=w/2;
  COL(Math.min(ex,ex2)-(dz?hw:0),Math.min(ez,ez2)-(dx?hw:0),Math.max(ex,ex2)+(dz?hw:0),Math.max(ez,ez2)+(dx?hw:0),base+h,'ramp');
}
ramp(418,W+22,1,0,12,6.5,2.6,0.02);ramp(126,W+22,-1,0,12,6.5,2.6,0.02);ramp(318,ZMIN+5.5,1,0,12,6,2.2,0.15);
for(let x=24;x<W-20;x+=R0()*15+10){
  if(Math.abs(x-FW.x)<22||Math.abs(x-412)<22||Math.abs(x-120)<22)continue;const z=W+12+R0()*20;
  SB(x-0.06,0.02,z-0.06,x+0.06,2.5,z+0.06,PL.white,M.PLAIN);S(x,2.5,z,R0()*TAU,2.8,0.2,2.8,0,pick([0xff5a4a,0x2fa4e7,0xffd23a,0xffffff,0x35c08a].map(C3),R0),M.PLAIN);
  if(R0()<0.6)SB(x+0.6,0.02,z+0.4,x+2.4,0.07,z+1.3,pick([0xff7ab0,0x7ad3ff,0xfff07a].map(C3),R0),M.PLAIN);
  COL(x-0.15,z-0.15,x+0.15,z+0.15,2.6,'t');
}
for(const x of [88,330,540]){const z=W+30;
  for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]])SB(x+a*1.3-0.12,0.02,z+c*1.3-0.12,x+a*1.3+0.12,3,z+c*1.3+0.12,PL.white,M.PLAIN);
  SB(x-1.6,3,z-1.6,x+1.6,5.3,z+1.6,PL.red,M.PLAIN);SB(x-1.9,5.3,z-1.9,x+1.9,5.6,z+1.9,PL.white,M.PLAIN);COL(x-1.6,z-1.6,x+1.6,z+1.6,6,'b');}
// roadside billboards on legs
function billboard(x,z,yw,key){const cs=Math.cos(yw),sn=Math.sin(yw);for(const s of [-3.4,3.4]){const px=x+cs*s,pz=z-sn*s;SB(px-0.2,0.02,pz-0.2,px+0.2,6.2,pz+0.2,PL.metal,M.PLAIN);COL(px-0.3,pz-0.3,px+0.3,pz+0.3,6,'pole');}
  SIGN(x,7.6,z,yw,10,2.5,key,C3(0x18191c));}
billboard(260,W+R/2+3,PI,'ad_beer');billboard(560,W+R/2+3,PI,'ad_date');billboard(40,W+R/2+3,PI,'ad_live');
billboard(160,ZMIN+4,0,'ad_food');billboard(480,ZMIN+4,0,'ad_fm');billboard(XMIN+4,230,HPI,'ad_bank');billboard(XMIN+4,600,HPI,'ad_ins');
AREAS.push({x0:30,z0:W+15,x1:FW.x-20,z1:W+30,beach:1},{x0:FW.x+20,z0:W+15,x1:W-30,z1:W+30,beach:1});
// quay cranes and ships
const QX0=W+R/2,QX1=XMAX;
function crane(cz){const y0=0.15,H=30,l0=QX0+1.2,l1=QX1-1.2;
  for(const lx of [l0,l1])for(const dz of [-5,5]){SB(lx-0.45,y0,cz+dz-0.45,lx+0.45,y0+H,cz+dz+0.45,PL.yel,M.PLAIN);COL(lx-0.5,cz+dz-0.5,lx+0.5,cz+dz+0.5,H,'b');}
  SB(QX0+0.5,y0+H,cz-5.6,QX1-0.5,y0+H+1.4,cz+5.6,PL.yel,M.PLAIN);
  for(const lx of [l0,l1])SB(lx-0.3,y0+12,cz-5,lx+0.3,y0+12.8,cz+5,PL.yel,M.PLAIN);
  SB(QX0-14,y0+H+1.4,cz-1.3,QX1+62,y0+H+2.8,cz+1.3,PL.yel,M.PLAIN);
  SB(QX0-4,y0+H+2.8,cz-3,QX0+6,y0+H+7.4,cz+3,C3(0xe8e2d0),M.BLD2);
  SB(QX1+20,y0+H-5,cz-0.8,QX1+22,y0+H+1.4,cz+0.8,PL.dark,M.PLAIN);
  S(QX0+4,y0+H+8,cz,0,0.4,0.4,0.4,0,C3(0xff2a1a),M.EMIS);}
for(const cz of [70,220,350,580])crane(cz);
function ship(z0,z1){const x0=QX1+8,x1=QX1+34;
  SB(x0,-4,z0,x1,3.5,z1,C3(0x2b2f3a),M.PLAIN);SB(x0-0.05,-1.5,z0-0.05,x1+0.05,-0.7,z1+0.05,C3(0x8a2a22),M.PLAIN);
  SB(x0+4,-4,z0-6,x1-4,3.5,z0,C3(0x2b2f3a),M.PLAIN);
  for(let z=z0+6;z<z1-26;z+=6.4)for(let x=x0+1.5;x<x1-3;x+=2.6)SB(x,3.5,z,x+2.5,3.5+ri(1,4,R0)*2.6,z+6.1,pick(PL.cont,R0),M.CONT);
  SB(x0+3,3.5,z1-18,x1-3,17,z1-8,PL.white,M.BLD2);SB(x0+1,15.5,z1-17,x1-1,16.4,z1-9,PL.white,M.PLAIN);
  SB(x0+9.5,17,z1-15,x1-9.5,24,z1-11,C3(0xc23b2a),M.PLAIN);}
ship(30,150);ship(500,630);
const QUAY={x:QX0+5,z:545};
SB(-56,-2,-58,-26,0.7,-28,C3(0x6d6a66),M.PLAIN);SB(-50,-2,-52,-32,1.5,-34,C3(0x7a7672),M.PLAIN);
for(let k=0;k<6;k++)SB(-43.5+k*0.15,1.5+k*3.2,-45.5+k*0.15,-38.5-k*0.15,1.5+(k+1)*3.2,-40.5-k*0.15,k%2?PL.red:PL.white,M.PLAIN);
SB(-42.4,20.7,-44.4,-39.6,23,-41.6,C3(0xfff2c0),M.NLAMP);SB(-43,23,-45,-39,24,-41,PL.red,M.PLAIN);
const LIGHTHOUSE={x:-41,y:21.9,z:-43};
// side-job kiosks with signs
{const k=(p,face,key)=>{const ox=Math.sin(face),oz=Math.cos(face),bx=p.x-ox*2.4,bz=p.z-oz*2.4;
  SB(bx-1.4,0.15,bz-1.4,bx+1.4,2.6,bz+1.4,C3(0xe8e4da),M.PLAIN);SB(bx-1.6,2.6,bz-1.6,bx+1.6,2.8,bz+1.6,C3(0x2c2f33),M.PLAIN);
  SIGN(bx+ox*1.42,3.4,bz+oz*1.42,face,3.4,0.85,key);COL(bx-1.4,bz-1.4,bx+1.4,bz+1.4,2.8,'b');};
 k(SITES_POS.del,HPI,'depot');k(SITES_POS.taxi,0,'taxi');k(SITES_POS.race,0,'club');k(SITES_POS.repair,0,'garage');}
SB(-1600,-3,-1600,2200,-1.2,2200,C3(0x1a4f5e),M.WATER);

// ---- spatial hash of colliders ----
const HO=120,HS=16,HD=64,HG=Array.from({length:HD*HD},()=>[]);
function hashCol(c){const i0=clamp(Math.floor((c.x0+HO)/HS),0,HD-1),i1=clamp(Math.floor((c.x1+HO)/HS),0,HD-1),j0=clamp(Math.floor((c.z0+HO)/HS),0,HD-1),j1=clamp(Math.floor((c.z1+HO)/HS),0,HD-1);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)HG[j*HD+i].push(c);}
for(const c of COLS)hashCol(c);HASHED=true;
let QSTAMP=0;
function query(x,z,r,out){QSTAMP++;out.length=0;
  const i0=clamp(Math.floor((x-r+HO)/HS),0,HD-1),i1=clamp(Math.floor((x+r+HO)/HS),0,HD-1),j0=clamp(Math.floor((z-r+HO)/HS),0,HD-1),j1=clamp(Math.floor((z+r+HO)/HS),0,HD-1);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const c of HG[j*HD+i]){if(c.q===QSTAMP||!c.on)continue;c.q=QSTAMP;
    if(c.x1>=x-r&&c.x0<=x+r&&c.z1>=z-r&&c.z0<=z+r)out.push(c);}
  return out;}
const QB=[];
function pointBlocked(x,z,r){query(x,z,r,QB);for(const c of QB){if(c.k==='ramp')continue;const px=clamp(x,c.x0,c.x1),pz=clamp(z,c.z0,c.z1);if((x-px)**2+(z-pz)**2<r*r)return true;}return false;}
function pushOut(o,rad){
  query(o.x,o.z,rad,QB);let hit=null;
  for(const c of QB){
    if(c.k==='ramp'&&(o.y||0)>c.top-0.6)continue;
    const px=clamp(o.x,c.x0,c.x1),pz=clamp(o.z,c.z0,c.z1);let dx=o.x-px,dz=o.z-pz;const d2=dx*dx+dz*dz;
    if(d2>=rad*rad)continue;let nx,nz,dep;
    if(d2>1e-9){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;dep=rad-d;}
    else{const l=o.x-c.x0,r=c.x1-o.x,t=o.z-c.z0,b=c.z1-o.z,mn=Math.min(l,r,t,b);
      if(mn===l){nx=-1;nz=0;dep=l+rad;}else if(mn===r){nx=1;nz=0;dep=r+rad;}else if(mn===t){nx=0;nz=-1;dep=t+rad;}else{nx=0;nz=1;dep=b+rad;}}
    o.x+=nx*dep;o.z+=nz*dep;hit={nx,nz,c};
  }
  return hit;
}
function los(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/4);
  for(let i=1;i<n;i++){const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t);query(x,z,0.1,QB);
    for(const c of QB)if(c.top>3&&c.k==='b'&&x>=c.x0&&x<=c.x1&&z>=c.z0&&z<=c.z1)return false;}
  return true;}
function ground(x,z){
  let g;
  if(z>W+R/2)g=0.02;
  else{const ax=Math.abs(x-Math.round(x/P)*P),az=Math.abs(z-Math.round(z/P)*P);
    g=((ax<R/2&&x>-R/2&&x<W+R/2)||(az<R/2&&z>-R/2&&z<W+R/2))?0:0.15;}
  for(const r of RAMPS){const dx=x-r.x,dz=z-r.z,u=dx*r.dx+dz*r.dz;if(u<0||u>r.len)continue;const v=Math.abs(-dx*r.dz+dz*r.dx);if(v>r.w/2)continue;g=Math.max(g,r.base+r.h*u/r.len);}
  return g;
}
const nodeOf=(x,z)=>[clamp(Math.round(x/P),0,N),clamp(Math.round(z/P),0,N)];

// ---- static GPU sets ----
const SO=new StaticSet(ST),SG=new StaticSet(GLW);

// ---- map image (1.5 px per unit) ----
const MAPS=1.5,MAPO=120,MAPW=Math.round(1000*MAPS);
const mapImg=document.createElement('canvas');mapImg.width=mapImg.height=MAPW;
{
  const c=mapImg.getContext('2d');c.scale(MAPS,MAPS);c.translate(MAPO,MAPO);
  c.fillStyle='#173b4a';c.fillRect(-MAPO,-MAPO,1000,1000);
  c.fillStyle='#d8c690';c.fillRect(XMIN,W+R/2,XMAX-XMIN,ZMAX-W-R/2);
  c.fillStyle='#55585c';c.fillRect(XMIN,ZMIN,XMAX-XMIN,CANAL0-ZMIN);c.fillRect(XMIN,CANAL1,XMAX-XMIN,W+R/2-CANAL1);
  const DC={down:'#9aa3ad',land:'#9aa3ad',mid:'#888a8e',res:'#6f8a5c',safe:'#6f8a5c',park:'#4e8a3c',docks:'#6a655e',beach:'#b0a58e',south:'#958e82',lot:'#3d3f43',bao:'#7a6a5a',police:'#5b7bb0',tv:'#a8a0b0',site:'#9a7a4e',market:'#a0684e'};
  for(const row of BLK)for(const b of row){if(b.d==='canal'){c.fillStyle='#8a8d90';c.fillRect(b.x0,b.z0,b.x1-b.x0,2);c.fillRect(b.x0,b.z1-2,b.x1-b.x0,2);continue;}
    c.fillStyle='#a8a399';c.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);c.fillStyle=DC[b.d];c.fillRect(b.ix0,b.iz0,b.ix1-b.ix0,b.iz1-b.iz0);}
  c.fillStyle='rgba(30,32,36,.55)';for(const f of FOOT)c.fillRect(f[0],f[1],f[2]-f[0],f[3]-f[1]);
  c.fillStyle='#2b2d31';
  for(let m=0;m<=N;m++)c.fillRect(-R/2,m*P-R/2,W+R,R);
  for(let k=0;k<=N;k++)c.fillRect(k*P-R/2,-R/2,R,W+R);
  c.fillStyle='#6a655e';c.fillRect(W+R/2,ZMIN,XMAX-W-R/2,CANAL0-ZMIN);c.fillRect(W+R/2,CANAL1,XMAX-W-R/2,W+R/2-CANAL1);
  c.fillStyle='#e0b25a';for(const r of RAMPS){c.save();c.translate(r.x,r.z);c.rotate(Math.atan2(r.dz,r.dx));c.fillRect(0,-r.w/2,r.len,r.w);c.restore();}
}
