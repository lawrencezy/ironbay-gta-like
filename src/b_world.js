// ================= world: procedural island city =================
const ST=[],GLW=[],COLS=[],LAMPS=[],HEADS=[],SPOTS=[],AREAS=[],FOOT=[],BLK=[];
const S=(x,y,z,yw,sx,sy,sz,pt,c,m,tag)=>{ST.push([x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m,tag]);};
const SB=(x0,y0,z0,x1,y1,z1,c,m,tag)=>{ST.push([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,0,x1-x0,y1-y0,z1-z0,0,c[0],c[1],c[2],m,tag]);};
const GW=(x,y,z,sx,sy,sz,c,tag)=>{GLW.push([x,y,z,0,sx,sy,sz,0,c[0],c[1],c[2],M.GLOW,tag]);};
const COL=(x0,z0,x1,z1,top,k,ref)=>{const o={x0,z0,x1,z1,top,k,ref,on:true,q:0};COLS.push(o);return o;};
const PL={
 walk:C3(0xbab4a8),plaza:C3(0xd0c9bb),path:C3(0xcdb98e),asph:C3(0x34363a),dock:C3(0x4a4c50),grass:C3(0x5a893b),sand:C3(0xe3d09f),wet:C3(0xb7a378),
 base:C3(0x6c675f),rail:C3(0x8f949a),trunk:C3(0x6b4a2f),stone:C3(0x9a958b),water:C3(0x1a5a6a),ac:C3(0x9ea3a8),
 leaf:[0x4f7f3a,0x5f8f40,0x3e6c33,0x6e9440,0x7a8f3a].map(C3),leafA:[0xc4822f,0xd0a03a,0xa8502a].map(C3),
 tower:[0x35556e,0x2b3b4a,0x4f6f8c,0x8b969f,0x6a583f,0xb7b0a2,0x31505a,0x5d6670].map(C3),
 mid:[0x9a4e3a,0xc7b089,0xd6cdbd,0x878c91,0xb5623d,0x58636d,0xa59781,0x7b4737,0xc9a46b].map(C3),
 house:[0xece6da,0xf1d9a6,0xb7cfd8,0xe7b39f,0xd5cfc2,0xc8a27c,0xd9e3c9].map(C3),
 roof:[0x6b392d,0x3b3e43,0x584839,0x7b4a37,0x40505c].map(C3),
 pastel:[0xf4ebdd,0xf5ccb4,0xc6e2de,0xf1e2a2,0xf0c4c4,0xd8e8f2].map(C3),
 cont:[0xb8392a,0x2c7fb8,0xe39a1b,0x2f9a5a,0x7a4aa0,0xcf5a1a,0x1a8f84,0x7d878c,0xe3ddd0,0x3a4a8c].map(C3),
 wh:[0x8b9299,0x5a7083,0x96674c,0x76887a,0xa9a39a].map(C3),
 yel:C3(0xf2b705),red:C3(0xc23b2a),white:C3(0xeeeeea),dark:C3(0x232528),lamp:C3(0xffd9a0),metal:C3(0x50555b)
};
const NEON=[0xff3d7f,0x29d3ff,0xffd21f,0x7dff6a,0xff7a1f].map(C3);
// north-south roads (x = k*P) and east-west roads (z = m*P)
const NS_NAMES=['西堤路','石桥路','樱桃路','鼓楼路','钢厂路','中央大道','铁湾大道','钟楼路','渔人路','红砖路','船坞路','吊车路','东堤路'];
const EW_NAMES=['北堤路','北山街','松林街','剧院街','天际街','金融街','商贸街','银杏街','运河北街','运河南街','贝壳街','海风街','海滨大道'];
const PARKS=new Set(['2,4','8,1','3,10','9,5']),LOTS=new Set(['3,5','8,9','9,3','6,1']);
function district(i,j){
  if(j===CANAL_J)return 'canal';
  if(i===11)return 'docks';
  const k=i+','+j;
  if(k==='1,6')return 'safe';
  if(k==='5,5')return 'land';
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
  switch(b.d){case 'down':case 'land':return '市中心';case 'mid':case 'lot':return '中城';case 'docks':return '港口区';case 'park':return '公园';
    case 'beach':return '海滨';case 'south':return '南岸';case 'safe':return '西岭';case 'canal':return '运河';
    default:return b.j<=1?'北山':b.i<=1?'西岭':'东坡';}
}
const splitLots=(x0,z0,x1,z1,[nx,nz])=>{const o=[];for(let a=0;a<nx;a++)for(let c=0;c<nz;c++)o.push([lerp(x0,x1,a/nx),lerp(z0,z1,c/nz),lerp(x0,x1,(a+1)/nx),lerp(z0,z1,(c+1)/nz),a,c]);return o;};

function tree(x,z,s,autumn){
  const y=0.17,th=2.0*s;
  SB(x-0.18*s,y,z-0.18*s,x+0.18*s,y+th,z+0.18*s,PL.trunk,M.PLAIN);
  const c=autumn?pick(PL.leafA,R0):pick(PL.leaf,R0);
  S(x,y+th+1.1*s,z,R0()*TAU,2.6*s,2.3*s,2.6*s,0,c,M.PLAIN);
  S(x+0.2*s,y+th+2.4*s,z-0.1*s,R0()*TAU,1.7*s,1.3*s,1.7*s,0,mulC(c,1.1),M.PLAIN);
  COL(x-0.35,z-0.35,x+0.35,z+0.35,y+th+3*s,'t');
}
function parapet(x0,z0,x1,z1,y0){SB(x0,y0,z0,x1,y0+0.9,z1,PL.rail,M.PLAIN);}
let LID=0;
function lamp(x,z,dx,dz){
  const id=++LID,tag='L'+id,y=0.15;
  SB(x-0.11,y,z-0.11,x+0.11,y+5.6,z+0.11,PL.metal,M.PLAIN,tag);
  S(x+dx*0.8,y+5.55,z+dz*0.8,0,dx?1.7:0.12,0.12,dz?1.7:0.12,0,PL.metal,M.PLAIN,tag);
  const hx=x+dx*1.6,hz=z+dz*1.6;
  S(hx,y+5.42,hz,0,dx?0.7:0.4,0.16,dz?0.7:0.4,0,PL.lamp,M.NLAMP,tag);
  GW(hx,0.03,hz,12,0.02,12,[0.56,0.41,0.22],tag);
  GW(hx,y+5.3,hz,1.4,1.4,1.4,[0.5,0.38,0.2],tag);
  const L={id,tag,x,z,dx,dz,on:true};
  L.col=COL(x-0.2,z-0.2,x+0.2,z+0.2,5.7,'lamp',L);
  LAMPS.push(L);
}
function roofStuff(x0,z0,x1,z1,y,big){
  const w=x1-x0,d=z1-z0,n=ri(1,3,R0);
  for(let i=0;i<n;i++){const s=1.1+R0()*1.3;if(w<2*s+1||d<2*s+1)break;const x=lerp(x0+s,x1-s,R0()),z=lerp(z0+s,z1-s,R0());SB(x-s/2,y,z-s/2,x+s/2,y+0.8+R0()*0.8,z+s/2,PL.ac,M.PLAIN);}
  if(big&&R0()<0.5){const x=(x0+x1)/2,z=(z0+z1)/2,h=6+R0()*14;SB(x-0.15,y,z-0.15,x+0.15,y+h,z+0.15,PL.metal,M.PLAIN);S(x,y+h+0.2,z,0,0.45,0.45,0.45,0,C3(0xff2a1a),M.EMIS);}
  else if(!big&&R0()<0.3&&w>6&&d>6){const x=lerp(x0+2,x1-2,R0()),z=lerp(z0+2,z1-2,R0());SB(x-1.1,y,z-1.1,x+1.1,y+1.5,z+1.1,PL.metal,M.PLAIN);SB(x-1.4,y+1.5,z-1.4,x+1.4,y+3.7,z+1.4,C3(0x8a6a4a),M.PLAIN);}
  if(R0()<0.2&&Math.max(w,d)>8){
    const c=pick(NEON,R0),along=w>=d,x=(x0+x1)/2,z=(z0+z1)/2,L=Math.min(along?w:d,14)*0.8;
    SB(along?x-L/2:x-0.1,y,along?z-0.1:z-L/2,along?x+L/2:x+0.1,y+1.2,along?z+0.1:z+L/2,PL.metal,M.PLAIN);
    SB(along?x-L/2:x-0.2,y+1.2,along?z-0.2:z-L/2,along?x+L/2:x+0.2,y+4.2,along?z+0.2:z+L/2,c,M.NLAMP);
  }
}
function tower(x0,z0,x1,z1,h,col){
  let top=0.17+h;SB(x0,0.17,z0,x1,top,z1,col,M.BLD);
  let a0=x0,b0=z0,a1=x1,b1=z1;
  if(h>28&&R0()<0.6){const w=x1-x0,d=z1-z0,s=0.14+R0()*0.12,h2=h*(0.18+R0()*0.3);
    a0=x0+w*s;a1=x1-w*s;b0=z0+d*s;b1=z1-d*s;SB(a0,top,b0,a1,top+h2,b1,mulC(col,1.06),M.BLD+0.6);top+=h2;
    if(h>60&&R0()<0.5){const h3=h*0.12,c0=a0+(a1-a0)*0.2,c1=a1-(a1-a0)*0.2,e0=b0+(b1-b0)*0.2,e1=b1-(b1-b0)*0.2;SB(c0,top,e0,c1,top+h3,e1,col,M.BLD+0.6);a0=c0;a1=c1;b0=e0;b1=e1;top+=h3;}}
  if(R0()<0.35)SB(a0-0.05,top-1.0,b0-0.05,a1+0.05,top-0.4,b1+0.05,pick([0xbfe8ff,0xffe2a8,0xff8fb0].map(C3),R0),M.NLAMP);
  roofStuff(a0,b0,a1,b1,top,true);
  COL(x0,z0,x1,z1,top,'b');FOOT.push([x0,z0,x1,z1,top]);
}
function genDown(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const dc=Math.max(Math.abs(b.i-5.5),Math.abs(b.j-4.5));
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[1,1],[2,1],[1,2],[2,2],[2,2]],R0))){
    const m=1.6,h=24+R0()*55+(1.6-dc)*28;tower(L[0]+m,L[1]+m,L[2]-m,L[3]-m,h,pick(PL.tower,R0));}
}
let LANDMARK=null;
function genLand(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  const cx=(b.ix0+b.ix1)/2,cz=(b.iz0+b.iz1)/2,col=C3(0x2c4256);
  SB(cx-13,0.17,cz-13,cx+13,72,cz+13,col,M.BLD);
  SB(cx-10,72,cz-10,cx+10,124,cz+10,mulC(col,1.08),M.BLD+0.6);
  SB(cx-6.5,124,cz-6.5,cx+6.5,152,cz+6.5,mulC(col,1.15),M.BLD+0.6);
  SB(cx-7,150,cz-7,cx+7,151.2,cz+7,C3(0xbfe8ff),M.NLAMP);
  SB(cx-10.3,122.6,cz-10.3,cx+10.3,123.4,cz+10.3,C3(0xffe2a8),M.NLAMP);
  SB(cx-0.6,152,cz-0.6,cx+0.6,182,cz+0.6,PL.metal,M.PLAIN);
  LANDMARK={x:cx,y:182.6,z:cz};
  COL(cx-13,cz-13,cx+13,cz+13,182,'b');FOOT.push([cx-13,cz-13,cx+13,cz+13,182]);
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])tree(cx+sx*15.4,cz+sz*15.4,0.85);
}
function genMid(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[2,2],[2,2],[3,2],[2,3],[2,1],[1,2]],R0))){
    const m=0.8+R0()*0.8,h=9+R0()*26,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,col=pick(PL.mid,R0),mt=R0()<0.55?M.BLD:M.BLD2;
    SB(x0,0.17,z0,x1,0.17+h,z1,col,mt);let top=0.17+h;
    SB(x0-0.25,top,z0-0.25,x1+0.25,top+0.5,z1+0.25,mulC(col,0.8),M.PLAIN);top+=0.5;
    roofStuff(x0,z0,x1,z1,top,false);COL(x0,z0,x1,z1,top,'b');FOOT.push([x0,z0,x1,z1,top]);
  }
}
function house(L,b,side){
  const [x0,z0,x1,z1,a]=L;
  const hw=7+R0()*3,hd=7+R0()*3,cx=(x0+x1)/2+(R0()-0.5)*2,cz=(z0+z1)/2+(R0()-0.5)*2,h=3.6+R0()*1.6,col=pick(PL.house,R0);
  const hx0=cx-hw/2,hx1=cx+hw/2,hz0=cz-hd/2,hz1=cz+hd/2;
  SB(hx0,0.17,hz0,hx1,0.17+h,hz1,col,M.BLD2);let top=0.17+h;
  if(R0()<0.45){const h2=2.8+R0()*0.8,rx0=hx0+hw*0.2,rx1=hx1-hw*0.1,rz0=hz0+hd*0.1,rz1=hz1-hd*0.2;
    SB(rx0,top,rz0,rx1,top+h2,rz1,col,M.BLD2+0.6);SB(rx0-0.3,top+h2,rz0-0.3,rx1+0.3,top+h2+0.45,rz1+0.3,pick(PL.roof,R0),M.PLAIN);}
  SB(hx0-0.35,top,hz0-0.35,hx1+0.35,top+0.45,hz1+0.35,pick(PL.roof,R0),M.PLAIN);
  COL(hx0,hz0,hx1,hz1,top+3,'b');FOOT.push([hx0,hz0,hx1,hz1,top]);
  for(const [tx,tz] of [[x0+1.6,z0+1.6],[x1-1.6,z0+1.6],[x0+1.6,z1-1.6],[x1-1.6,z1-1.6]])if(R0()<0.45)tree(tx,tz,0.75+R0()*0.4,R0()<0.12);
  // driveway with a parked car facing the street
  if(R0()<0.45){
    if(a===0&&hx0-x0>5.8){SB(x0,0.17,cz-1.6,hx0,0.185,cz+1.6,PL.plaza,M.CONC);SPOTS.push({x:x0+2.8,z:cz,h:-HPI});}
    else if(a===1&&x1-hx1>5.8){SB(hx1,0.17,cz-1.6,x1,0.185,cz+1.6,PL.plaza,M.CONC);SPOTS.push({x:x1-2.8,z:cz,h:HPI});}
  }
}
function genRes(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.grass,M.GRASS);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,[2,2]))house(L,b);
}
const SAFE={x:96.5,z:330,carX:92.6,carZ:330,carH:HPI,sx:95.9,sz:333.4};
function genSafe(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.grass,M.GRASS);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,[2,2]))if(L[4]===0)house(L,b);
  // the safehouse: white two-storey with a garage facing east
  const wcol=C3(0xf3f1ea);
  SB(79,0.17,323,90,5.4,337,wcol,M.BLD2);SB(78.6,5.4,322.6,90.4,5.9,337.4,C3(0x2f3338),M.PLAIN);
  SB(80.5,5.9,324,87,8.8,333,wcol,M.BLD2+0.6);SB(80.2,8.8,323.7,87.3,9.2,333.3,C3(0x2f3338),M.PLAIN);
  SB(89.98,0.17,327.2,90.12,3.2,332.8,C3(0x3b4047),M.PLAIN);
  SB(90,0.17,327,95,0.19,333,PL.plaza,M.CONC);
  COL(79,323,90,337,9.2,'b');FOOT.push([79,323,90,337,9]);
  SB(80,0.17,340,90,0.3,350,PL.stone,M.PLAIN);SB(80.5,0.17,340.5,89.5,0.27,349.5,C3(0x2aa7c9),M.WATER);COL(80,340,90,350,0.3,'w');
  tree(92,341,1.0);tree(92,352,0.9);tree(66,350,1.1,true);
}
function genBeachfront(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[2,1],[1,1],[2,1]],R0))){
    const m=1.5,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,h=12+R0()*22,col=pick(PL.pastel,R0);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.BLD2);
    for(let k=1;k<Math.floor(h/3.1);k++){const y=0.17+k*3.1;SB(x0+0.4,y,z1,x1-0.4,y+0.16,z1+0.7,PL.white,M.PLAIN);}
    const top=0.17+h;SB(x0-0.2,top,z0-0.2,x1+0.2,top+0.5,z1+0.2,mulC(col,0.85),M.PLAIN);
    roofStuff(x0,z0,x1,z1,top+0.5,false);COL(x0,z0,x1+0,z1+0.7,top,'b');FOOT.push([x0,z0,x1,z1,top]);
  }
}
function genSouth(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.plaza,M.CONC);
  for(const L of splitLots(b.ix0,b.iz0,b.ix1,b.iz1,pick([[3,2],[2,2],[3,3]],R0))){
    const m=0.6,x0=L[0]+m,z0=L[1]+m,x1=L[2]-m,z1=L[3]-m,h=5+R0()*9,col=pick(R0()<0.5?PL.pastel:PL.mid,R0);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.BLD2);SB(x0-0.2,0.17+h,z0-0.2,x1+0.2,0.57+h,z1+0.2,mulC(col,0.82),M.PLAIN);
    const ac=pick([0xd9483b,0x2f7fbf,0x2e9d6a,0xe8a33a,0x7a4a9a].map(C3),R0);
    if(L[1]===b.iz0)SB(x0+0.4,2.9,z0-1.4,x1-0.4,3.1,z0,ac,M.PLAIN);else if(L[3]===b.iz1)SB(x0+0.4,2.9,z1,x1-0.4,3.1,z1+1.4,ac,M.PLAIN);
    roofStuff(x0,z0,x1,z1,0.57+h,false);COL(x0,z0,x1,z1,h+0.6,'b');FOOT.push([x0,z0,x1,z1,h]);
  }
}
const DROP={x:579.5,z:286};
function genDocks(b){
  SB(b.ix0,0.15,b.iz0,b.ix1,0.17,b.iz1,PL.dock,M.PLAIN);
  const zm=(b.iz0+b.iz1)/2;
  if(b.j===5){ // drop-off warehouse with a big door on the west side
    const x0=b.ix0+4,x1=b.ix1-1.5,z0=b.iz0+1.5,z1=b.iz1-1.5,h=11,col=C3(0x5a7083);
    SB(x0,0.17,z0,x1,0.17+h,z1,col,M.CONT);SB(x0-0.3,h+0.17,z0-0.3,x1+0.3,h+0.8,z1+0.3,mulC(col,0.7),M.PLAIN);
    SB(x0-0.12,0.17,DROP.z-4,x0+0.02,6.4,DROP.z+4,C3(0x1d2024),M.PLAIN);SB(x0-0.3,6.4,DROP.z-4.4,x0,6.9,DROP.z+4.4,PL.yel,M.PLAIN);
    COL(x0,z0,x1,z1,h+0.8,'b');FOOT.push([x0,z0,x1,z1,h]);return;}
  const h=8+R0()*5,col=pick(PL.wh,R0),wx0=b.ix0+1.5,wx1=b.ix1-1.5,wz0=b.iz0+1.5,wz1=zm-1;
  SB(wx0,0.17,wz0,wx1,0.17+h,wz1,col,M.CONT);SB(wx0-0.3,0.17+h,wz0-0.3,wx1+0.3,0.77+h,wz1+0.3,mulC(col,0.72),M.PLAIN);
  COL(wx0,wz0,wx1,wz1,h+0.8,'b');FOOT.push([wx0,wz0,wx1,wz1,h]);
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){const cx=b.ix0+4+c*8.2,cz=zm+4+r*8,n=ri(1,3,R0);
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
  const qx=R0()<0.5?-1:1,qz=R0()<0.5?-1:1,px=cx+qx*9,pz=cz+qz*9;
  SB(px-6,0.17,pz-5,px+6,0.32,pz+5,PL.stone,M.PLAIN);SB(px-5.5,0.17,pz-4.5,px+5.5,0.29,pz+4.5,PL.water,M.WATER);COL(px-6,pz-5,px+6,pz+5,0.3,'w');
  for(let n=0;n<18;n++){const tx=lerp(b.ix0+1.5,b.ix1-1.5,R0()),tz=lerp(b.iz0+1.5,b.iz1-1.5,R0());
    if(Math.abs(tx-cx)<3||Math.abs(tz-cz)<3)continue;if(Math.abs(tx-px)<7.5&&Math.abs(tz-pz)<6.5)continue;tree(tx,tz,0.85+R0()*0.6,R0()<0.2);}
  for(const [bx,bz,al] of [[cx-8,cz-2.6,1],[cx+8,cz+2.6,1],[cx-2.6,cz+8,0],[cx+2.6,cz-8,0]]){
    if(Math.abs(bx-px)<7&&Math.abs(bz-pz)<6)continue;
    SB(bx-(al?1.1:0.3),0.6,bz-(al?0.3:1.1),bx+(al?1.1:0.3),0.75,bz+(al?0.3:1.1),C3(0x8a5a35),M.PLAIN);}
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

// ---- blocks ----
for(let i=0;i<N;i++){BLK.push([]);for(let j=0;j<N;j++){
  const x0=i*P+R/2,x1=(i+1)*P-R/2,z0=j*P+R/2,z1=(j+1)*P-R/2;
  const b={i,j,x0,z0,x1,z1,ix0:x0+SW,iz0:z0+SW,ix1:x1-SW,iz1:z1-SW,d:district(i,j)};BLK[i].push(b);
  if(b.d==='canal'){genCanal(b);continue;}
  SB(x0,-0.36,z0,x1,0.15,z1,PL.walk,M.CONC);
  ({down:genDown,land:genLand,mid:genMid,res:genRes,safe:genSafe,beach:genBeachfront,south:genSouth,docks:genDocks,park:genPark,lot:genLot})[b.d](b);
  AREAS.push({x0:x0+1.5,z0:z0+1.5,x1:x1-1.5,z1:z1-1.5,b});
  const cx=(x0+x1)/2,cz=(z0+z1)/2;
  lamp(cx+4,z1-0.7,0,1);if(b.d!=='safe')lamp(x1-0.7,cz-4,1,0);
  if(i===0)lamp(x0+0.7,cz+4,-1,0);
  if(j===0||j===CANAL_J+1)lamp(cx-4,z0+0.7,0,-1);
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
// traffic signals: one per approach, on the far right corner, arm over the lane
for(let k=0;k<=N;k++)for(let m=0;m<=N;m++){
  if(nbr(k,m)<3)continue;
  for(let di=0;di<4;di++){const [dx,dz]=DIRS[di];if(!inGrid(k-dx,m-dz))continue;
    const rx=-dz,rz=dx,o=R/2+0.7,px=k*P+dx*o+rx*o,pz=m*P+dz*o+rz*o;
    if(px<XMIN+1||px>XMAX-1||pz<ZMIN+1||pz>W+R/2+30)continue;
    SB(px-0.12,0.15,pz-0.12,px+0.12,6.1,pz+0.12,PL.dark,M.PLAIN);
    const al=o-LANE+0.4;S(px-rx*al/2,6.0,pz-rz*al/2,0,rx?al:0.12,0.12,rz?al:0.12,0,PL.dark,M.PLAIN);
    HEADS.push({k,m,di,x:k*P+dx*o+rx*LANE,z:m*P+dz*o+rz*LANE,dx,dz});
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
const FW={x:200,y:19,z:W+24,r:16};
SB(FW.x-14,0.02,FW.z-4,FW.x+14,0.55,FW.z+4,C3(0x8a8f96),M.CONC);
for(const dz of [-1.8,1.8])for(const s of [-1,1]){const len=Math.hypot(8.5,FW.y-0.55);
  S(FW.x+s*4.25,(FW.y+0.55)/2,FW.z+dz,HPI,0.7,len,0.7,Math.atan2(-s*8.5,FW.y-0.55),C3(0xe8e4da),M.PLAIN);}
COL(FW.x-9.5,FW.z-2.6,FW.x+9.5,FW.z+2.6,22,'b');
SB(FW.x-3,0.55,FW.z-4,FW.x+3,3,FW.z-2.6,C3(0xd9483b),M.BLD2);
for(let x=24;x<W-20;x+=R0()*15+10){
  if(Math.abs(x-FW.x)<22)continue;const z=W+12+R0()*20;
  SB(x-0.06,0.02,z-0.06,x+0.06,2.5,z+0.06,PL.white,M.PLAIN);S(x,2.5,z,R0()*TAU,2.8,0.2,2.8,0,pick([0xff5a4a,0x2fa4e7,0xffd23a,0xffffff,0x35c08a].map(C3),R0),M.PLAIN);
  if(R0()<0.6)SB(x+0.6,0.02,z+0.4,x+2.4,0.07,z+1.3,pick([0xff7ab0,0x7ad3ff,0xfff07a].map(C3),R0),M.PLAIN);
  COL(x-0.15,z-0.15,x+0.15,z+0.15,2.6,'t');
}
for(const x of [120,330,520]){const z=W+30;
  for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]])SB(x+a*1.3-0.12,0.02,z+c*1.3-0.12,x+a*1.3+0.12,3,z+c*1.3+0.12,PL.white,M.PLAIN);
  SB(x-1.6,3,z-1.6,x+1.6,5.3,z+1.6,PL.red,M.PLAIN);SB(x-1.9,5.3,z-1.9,x+1.9,5.6,z+1.9,PL.white,M.PLAIN);COL(x-1.6,z-1.6,x+1.6,z+1.6,6,'b');}
AREAS.push({x0:30,z0:W+15,x1:FW.x-20,z1:W+30,beach:1},{x0:FW.x+20,z0:W+15,x1:W-30,z1:W+30,beach:1});
// quay cranes
function crane(cz){const y0=0.15,H=30;
  for(const lx of [631.2,638.8])for(const dz of [-5,5]){SB(lx-0.45,y0,cz+dz-0.45,lx+0.45,y0+H,cz+dz+0.45,PL.yel,M.PLAIN);COL(lx-0.5,cz+dz-0.5,lx+0.5,cz+dz+0.5,H,'b');}
  SB(630.5,y0+H,cz-5.6,639.5,y0+H+1.4,cz+5.6,PL.yel,M.PLAIN);
  for(const lx of [631.2,638.8])SB(lx-0.3,y0+12,cz-5,lx+0.3,y0+12.8,cz+5,PL.yel,M.PLAIN);
  SB(616,y0+H+1.4,cz-1.3,702,y0+H+2.8,cz+1.3,PL.yel,M.PLAIN);
  SB(626,y0+H+2.8,cz-3,636,y0+H+7.4,cz+3,C3(0xe8e2d0),M.BLD2);
  SB(660,y0+H-5,cz-0.8,662,y0+H+1.4,cz+0.8,PL.dark,M.PLAIN);
  S(634,y0+H+8,cz,0,0.4,0.4,0.4,0,C3(0xff2a1a),M.EMIS);}
for(const cz of [70,205,330,540])crane(cz);
function ship(z0,z1){const x0=664,x1=690;
  SB(x0,-4,z0,x1,3.5,z1,C3(0x2b2f3a),M.PLAIN);SB(x0-0.05,-1.5,z0-0.05,x1+0.05,-0.7,z1+0.05,C3(0x8a2a22),M.PLAIN);
  SB(x0+4,-4,z0-6,x1-4,3.5,z0,C3(0x2b2f3a),M.PLAIN);
  for(let z=z0+6;z<z1-26;z+=6.4)for(let x=x0+1.5;x<x1-3;x+=2.6)SB(x,3.5,z,x+2.5,3.5+ri(1,4,R0)*2.6,z+6.1,pick(PL.cont,R0),M.CONT);
  SB(x0+3,3.5,z1-18,x1-3,17,z1-8,PL.white,M.BLD2);SB(x0+1,15.5,z1-17,x1-1,16.4,z1-9,PL.white,M.PLAIN);
  SB(x0+9.5,17,z1-15,x1-9.5,24,z1-11,C3(0xc23b2a),M.PLAIN);}
ship(30,150);ship(460,590);
// lighthouse on a rock off the north-west corner
SB(-56,-2,-58,-26,0.7,-28,C3(0x6d6a66),M.PLAIN);SB(-50,-2,-52,-32,1.5,-34,C3(0x7a7672),M.PLAIN);
for(let k=0;k<6;k++)SB(-43.5+k*0.15,1.5+k*3.2,-45.5+k*0.15,-38.5-k*0.15,1.5+(k+1)*3.2,-40.5-k*0.15,k%2?PL.red:PL.white,M.PLAIN);
SB(-42.4,20.7,-44.4,-39.6,23,-41.6,C3(0xfff2c0),M.NLAMP);SB(-43,23,-45,-39,24,-41,PL.red,M.PLAIN);
const LIGHTHOUSE={x:-41,y:21.9,z:-43};
// sea
SB(-1600,-3,-1600,2200,-1.2,2200,C3(0x1a4f5e),M.WATER);

// ---- spatial hash of colliders ----
const HO=120,HS=16,HD=64,HG=Array.from({length:HD*HD},()=>[]);
for(const c of COLS){const i0=clamp(Math.floor((c.x0+HO)/HS),0,HD-1),i1=clamp(Math.floor((c.x1+HO)/HS),0,HD-1),j0=clamp(Math.floor((c.z0+HO)/HS),0,HD-1),j1=clamp(Math.floor((c.z1+HO)/HS),0,HD-1);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)HG[j*HD+i].push(c);}
let QSTAMP=0;
function query(x,z,r,out){QSTAMP++;out.length=0;
  const i0=clamp(Math.floor((x-r+HO)/HS),0,HD-1),i1=clamp(Math.floor((x+r+HO)/HS),0,HD-1),j0=clamp(Math.floor((z-r+HO)/HS),0,HD-1),j1=clamp(Math.floor((z+r+HO)/HS),0,HD-1);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const c of HG[j*HD+i]){if(c.q===QSTAMP||!c.on)continue;c.q=QSTAMP;
    if(c.x1>=x-r&&c.x0<=x+r&&c.z1>=z-r&&c.z0<=z+r)out.push(c);}
  return out;}
const QB=[];
function pointBlocked(x,z,r){query(x,z,r,QB);for(const c of QB){const px=clamp(x,c.x0,c.x1),pz=clamp(z,c.z0,c.z1);if((x-px)**2+(z-pz)**2<r*r)return true;}return false;}
// circle push-out against static colliders; returns the last contact normal
function pushOut(o,rad){
  query(o.x,o.z,rad,QB);let hit=null;
  for(const c of QB){
    const px=clamp(o.x,c.x0,c.x1),pz=clamp(o.z,c.z0,c.z1);let dx=o.x-px,dz=o.z-pz;const d2=dx*dx+dz*dz;
    if(d2>=rad*rad)continue;let nx,nz,dep;
    if(d2>1e-9){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;dep=rad-d;}
    else{const l=o.x-c.x0,r=c.x1-o.x,t=o.z-c.z0,b=c.z1-o.z,mn=Math.min(l,r,t,b);
      if(mn===l){nx=-1;nz=0;dep=l+rad;}else if(mn===r){nx=1;nz=0;dep=r+rad;}else if(mn===t){nx=0;nz=-1;dep=t+rad;}else{nx=0;nz=1;dep=b+rad;}}
    o.x+=nx*dep;o.z+=nz*dep;hit={nx,nz,c};
  }
  return hit;
}
// line of sight across building colliders
function los(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/4);
  for(let i=1;i<n;i++){const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t);query(x,z,0.1,QB);
    for(const c of QB)if(c.top>3&&c.k==='b'&&x>=c.x0&&x<=c.x1&&z>=c.z0&&z<=c.z1)return false;}
  return true;}
function ground(x,z){
  if(z>W+R/2)return 0.02;
  const ax=Math.abs(x-Math.round(x/P)*P),az=Math.abs(z-Math.round(z/P)*P);
  if((ax<R/2&&x>-R/2&&x<W+R/2)||(az<R/2&&z>-R/2&&z<W+R/2))return 0;
  return 0.15;
}
const nodeOf=(x,z)=>[clamp(Math.round(x/P),0,N),clamp(Math.round(z/P),0,N)];

// ---- static GPU sets ----
const SO=new StaticSet(ST),SG=new StaticSet(GLW);

// ---- map image (1.5 px per unit, world -120..860) ----
const MAPS=1.5,MAPO=120,MAPW=Math.round(980*MAPS);
const mapImg=document.createElement('canvas');mapImg.width=mapImg.height=MAPW;
{
  const c=mapImg.getContext('2d');c.scale(MAPS,MAPS);c.translate(MAPO,MAPO);
  c.fillStyle='#173b4a';c.fillRect(-MAPO,-MAPO,980,980);
  c.fillStyle='#d8c690';c.fillRect(XMIN,W+R/2,XMAX-XMIN,ZMAX-W-R/2);
  c.fillStyle='#55585c';c.fillRect(XMIN,ZMIN,XMAX-XMIN,CANAL0-ZMIN);c.fillRect(XMIN,CANAL1,XMAX-XMIN,W+R/2-CANAL1);
  const DC={down:'#9aa3ad',land:'#9aa3ad',mid:'#888a8e',res:'#6f8a5c',safe:'#6f8a5c',park:'#4e8a3c',docks:'#6a655e',beach:'#b0a58e',south:'#958e82',lot:'#3d3f43'};
  for(const row of BLK)for(const b of row){if(b.d==='canal'){c.fillStyle='#8a8d90';c.fillRect(b.x0,b.z0,b.x1-b.x0,2);c.fillRect(b.x0,b.z1-2,b.x1-b.x0,2);continue;}
    c.fillStyle='#a8a399';c.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);c.fillStyle=DC[b.d];c.fillRect(b.ix0,b.iz0,b.ix1-b.ix0,b.iz1-b.iz0);}
  c.fillStyle='rgba(30,32,36,.55)';for(const f of FOOT)c.fillRect(f[0],f[1],f[2]-f[0],f[3]-f[1]);
  c.fillStyle='#2b2d31';
  for(let m=0;m<=N;m++)c.fillRect(-R/2,m*P-R/2,W+R,R);
  for(let k=0;k<=N;k++)c.fillRect(k*P-R/2,-R/2,R,W+R);
  c.fillStyle='#6a655e';c.fillRect(W+R/2,ZMIN,XMAX-W-R/2,CANAL0-ZMIN);c.fillRect(W+R/2,CANAL1,XMAX-W-R/2,W+R/2-CANAL1);
}
