// ================= detail: street furniture and facade detail, built at load time into the static sets =================
// the last value of a static item (e[15]) is its detail class (10_gl.js): 1 small, 2 tiny - dropped sooner with distance
const SD=(x,y,z,yw,sx,sy,sz,pt,c,m,lod=1,rl=0,p1=0)=>{ST.push([x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m,rl,p1,0,lod,undefined]);};
const SBD=(x0,y0,z0,x1,y1,z1,c,m,lod=1)=>{ST.push([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,0,x1-x0,y1-y0,z1-z0,0,c[0],c[1],c[2],m,0,0,0,lod,undefined]);};
const DT=mulberry32(5150); // own random stream: does not shift the city layout
const DET={shelter:C3(0x3a4048),glassS:C3(0x9fb4c0),roof:C3(0x2c3238)};
// a frame on one side of a block: o = point on the curb, n = into the block, t = along the curb; P(a,b) = o + n*a + t*b
function sideFrame(b,side){const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  return side===0?{ox:b.x0,oz:cz,nx:1,nz:0,tx:0,tz:1}:side===1?{ox:b.x1,oz:cz,nx:-1,nz:0,tx:0,tz:1}:side===2?{ox:cx,oz:b.z0,nx:0,nz:1,tx:1,tz:0}:{ox:cx,oz:b.z1,nx:0,nz:-1,tx:1,tz:0};}
const fpx=(F,a,c)=>F.ox+F.nx*a+F.tx*c,fpz=(F,a,c)=>F.oz+F.nz*a+F.tz*c;
// an axis-aligned box given in the side frame: a0..a1 into the block, c0..c1 along the curb
function fbox(F,a0,a1,y0,y1,c0,c1,col,m,lod=0){const xa=fpx(F,a0,c0),xb=fpx(F,a1,c1),za=fpz(F,a0,c0),zb=fpz(F,a1,c1);
  if(lod)SBD(Math.min(xa,xb),y0,Math.min(za,zb),Math.max(xa,xb),y1,Math.max(za,zb),col,m,lod);else SB(Math.min(xa,xb),y0,Math.min(za,zb),Math.max(xa,xb),y1,Math.max(za,zb),col,m);}
function fcol(F,a0,a1,c0,c1,top){const xa=fpx(F,a0,c0),xb=fpx(F,a1,c1),za=fpz(F,a0,c0),zb=fpz(F,a1,c1);COL(Math.min(xa,xb),Math.min(za,zb),Math.max(xa,xb),Math.max(za,zb),top,'b');}

// ---- bus stop shelters: open to the street, bench at the back, a lit advert; people wait here (36_life.js) ----
const BUSSTOPS=[];
function busStop(b,side,off){
  const F=sideFrame(b,side),y=0.15,L=3.6,c0=off-L/2,c1=off+L/2,face=Math.atan2(-F.nx,-F.nz);
  fbox(F,0.75,2.85,y+2.35,y+2.47,c0-0.15,c1+0.15,DET.roof,M.PLAIN);                       // roof
  fbox(F,0.85,2.8,y+2.28,y+2.35,c0,c1,C3(0xfff0c8),M.NLAMP,1);                              // light under the roof
  fbox(F,2.66,2.74,y,y+2.35,c0,c1,DET.glassS,M.GLASS);                                    // glass back
  for(const c of [c0+0.05,c1-0.05]){fbox(F,2.62,2.78,y,y+2.35,c-0.06,c+0.06,DET.shelter,M.PLAIN,1);fbox(F,0.88,1.0,y,y+2.35,c-0.05,c+0.05,DET.shelter,M.PLAIN,1);
    fbox(F,1.9,2.66,y+0.3,y+2.2,c-0.03,c+0.03,DET.glassS,M.GLASS,1);}                       // posts and side glass
  SIGN(fpx(F,2.6,off),y+1.72,fpz(F,2.6,off),face,2.9,0.72,pick(['ad_market','ad_phone','ad_express','ad_live','ad_ebike','ad_date','ad_beer'],DT));
  fbox(F,2.15,2.55,y+0.42,y+0.5,c0+0.4,c1-0.4,PL.wood,M.PLAIN,1);                           // bench
  for(const c of [c0+0.6,c1-0.6])fbox(F,2.25,2.45,y,y+0.42,c-0.04,c+0.04,PL.metal,M.PLAIN,2);
  // the stop sign on its pole, readable from both directions along the street
  const pc=c1+0.9,px=fpx(F,0.5,pc),pz=fpz(F,0.5,pc),along=Math.atan2(F.tx,F.tz);
  SBD(px-0.05,y,pz-0.05,px+0.05,y+2.9,pz+0.05,PL.metal,M.PLAIN,1);
  for(const s of [0,PI])SIGN(px+F.tx*0.04*(s?-1:1),y+2.55,pz+F.tz*0.04*(s?-1:1),along+s,1.5,0.38,'bus',C3(0x10306a));
  GW(fpx(F,1.8,off),y+1.2,fpz(F,1.8,off),3.4,2.2,4.6,[0.32,0.28,0.2]);
  fcol(F,2.6,2.8,c0,c1,2.5);fcol(F,0.86,1.02,c0-0.06,c0+0.06,2.5);fcol(F,0.86,1.02,c1-0.06,c1+0.06,2.5);COL(px-0.1,pz-0.1,px+0.1,pz+0.1,2.9,'pole');
  const seats=[];for(const c of [off-0.75,off+0.75])seats.push({x:fpx(F,2.38,c),z:fpz(F,2.38,c),h:face,by:null});
  BUSSTOPS.push({b,side,x:fpx(F,1.8,off),z:fpz(F,1.8,off),h:face,wx:fpx(F,0.95,off),wz:fpz(F,0.95,off),tx:F.tx,tz:F.tz,seats,area:AREAS.find(a=>a.b===b),n:0});
  KEEP.push([fpx(F,1.6,off),fpz(F,1.6,off),3]);
}
for(const row of BLK)for(const b of row){
  if(!['down','mid','res','south','beach','market','safe'].includes(b.d))continue;
  if(DT()>(b.d==='res'||b.d==='safe'?0.22:0.4))continue;
  for(let t=0;t<4;t++){const side=Math.floor(DT()*4),off=(DT()-0.5)*20,F=sideFrame(b,side);
    if(b.d==='beach'&&side===3||b.d==='market'&&(side===2||side===3))continue;
    let ok=true;for(let c=-3.5;c<=3.5;c+=1.75)if(keepAway(fpx(F,1.5,off+c),fpz(F,1.5,off+c),1.3)||pointBlocked(fpx(F,1.8,off+c),fpz(F,1.8,off+c),0.9)){ok=false;break;}
    if(ok){busStop(b,side,off);break;}}
}

// ---- parked e-bikes and shared bicycles in rows on the pavement, angled toward the street ----
const BIKES={rows:0,n:0};
function bikeAt(x,z,yw,kind,c){const cs=Math.cos(yw),sn=Math.sin(yw),P_=(lx,ly,lz,sx,sy,sz,col,pt=0)=>SD(x+lx*cs+lz*sn,ly,z-lx*sn+lz*cs,yw,sx,sy,sz,pt,col,M.PLAIN,2);
  const y=0.15,tire=C3(0x18191b);
  if(kind===0){P_(0,y+0.25,-0.5,0.09,0.46,0.46,tire);P_(0,y+0.25,0.55,0.09,0.46,0.46,tire);P_(0,y+0.56,-0.12,0.32,0.4,1.05,c);P_(0,y+0.86,0.45,0.3,0.62,0.16,c,-0.2);P_(0,y+1.14,0.52,0.62,0.06,0.06,tire);}
  else{P_(0,y+0.31,-0.48,0.05,0.6,0.6,tire);P_(0,y+0.31,0.5,0.05,0.6,0.6,tire);P_(0,y+0.62,0,0.06,0.14,0.92,c);P_(0,y+0.9,-0.3,0.16,0.06,0.26,tire);P_(0,y+0.92,0.52,0.5,0.05,0.05,tire);}
  BIKES.n++;}
{const EB=[0xf0f0ec,0xd83a2a,0x2a5ad8,0x1a1a1e,0xf28ab8,0x3ab8a8,0x8a8e94].map(C3),SH=[0xf2c230,0xf28a2e,0x2a8ad8,0x3ac85a].map(C3);
 for(const row of BLK)for(const b of row){
  const p=b.d==='down'||b.d==='mid'||b.d==='market'?0.55:b.d==='south'?0.45:b.d==='res'||b.d==='beach'?0.15:0;if(!p||DT()>p)continue;
  for(let t=0;t<4;t++){const side=Math.floor(DT()*4),F=sideFrame(b,side),n=4+Math.floor(DT()*4),c0=(DT()-0.5)*24,len=n*0.72;
    if(b.d==='market'&&(side===2||side===3)||b.d==='beach'&&side===3)continue;
    let ok=true;for(let c=c0-len/2;c<=c0+len/2;c+=0.9)if(keepAway(fpx(F,2.4,c),fpz(F,2.4,c),0.9)||pointBlocked(fpx(F,2.45,c),fpz(F,2.45,c),0.5)){ok=false;break;}
    if(!ok)continue;
    const kind=DT()<0.45?1:0,sc=pick(SH,DT),dirx=-F.nx*0.71+F.tx*0.71,dirz=-F.nz*0.71+F.tz*0.71,yw=Math.atan2(dirx,dirz);
    for(let k=0;k<n;k++){if(DT()<0.12)continue;const c=c0-len/2+k*0.72+0.36;bikeAt(fpx(F,2.45,c),fpz(F,2.45,c),yw+(DT()-0.5)*0.12,kind,kind?sc:pick(EB,DT));}
    KEEP.push([fpx(F,2.4,c0),fpz(F,2.4,c0),len/2+0.4]);BIKES.rows++;break;}
 }}
// ---- trees: street trees in tree pits along some pavements, and banyans with hanging roots in parks and gardens ----
const TREES={street:0,banyan:0};
function treeD(x,z,s){const y=0.17,th=2.1*s,c=pick(PL.leaf,DT);
  SB(x-0.17*s,y,z-0.17*s,x+0.17*s,y+th,z+0.17*s,PL.trunk,M.PLAIN);
  S(x,y+th+1.0*s,z,DT()*TAU,2.4*s,2.0*s,2.4*s,0,c,M.PLAIN);S(x+0.4*s,y+th+1.9*s,z-0.2*s,DT()*TAU,1.7*s,1.4*s,1.7*s,0,mulC(c,1.12),M.PLAIN);
  COL(x-0.3,z-0.3,x+0.3,z+0.3,y+th+3*s,'t');TREES.street++;}
function banyan(x,z,s){const y=0.17,th=2.6*s,c=C3(0x2f5a2a),bark=C3(0x6a5a4a);
  SB(x-0.42*s,y,z-0.42*s,x+0.42*s,y+th,z+0.42*s,bark,M.PLAIN);S(x,y+0.5*s,z,0.6,1.2*s,1.0*s,1.2*s,0,bark,M.PLAIN);
  S(x,y+th+0.8*s,z,DT()*TAU,5.6*s,1.5*s,5.6*s,0,c,M.PLAIN);S(x+0.8*s,y+th+1.7*s,z-0.5*s,DT()*TAU,4.0*s,1.3*s,4.0*s,0,mulC(c,1.15),M.PLAIN);
  S(x-1.2*s,y+th+0.4*s,z+0.9*s,DT()*TAU,3.4*s,1.0*s,3.4*s,0,mulC(c,0.9),M.PLAIN);
  for(let k=0;k<4;k++){const a=k/4*TAU+DT()*0.5,r=(1.2+DT()*1.3)*s,L=(1.2+DT()*1.1)*s;SD(x+Math.sin(a)*r,y+th+0.1*s-L/2,z+Math.cos(a)*r,0,0.05,L,0.05,0,bark,M.PLAIN,1);}
  COL(x-0.5*s,z-0.5*s,x+0.5*s,z+0.5*s,y+th+2*s,'t');TREES.banyan++;}
{for(const row of BLK)for(const b of row){
  // street trees
  const p=b.d==='res'||b.d==='safe'?0.27:b.d==='south'||b.d==='mid'?0.18:b.d==='beach'||b.d==='down'?0.13:0;
  if(p)for(let side=0;side<4;side++){if(DT()>p)continue;const F=sideFrame(b,side),bn=b.d==='south'&&DT()<0.5;
    for(let c=-16;c<=16;c+=10.5){const x=fpx(F,0.95,c),z=fpz(F,0.95,c);if(keepAway(x,z,1.5)||pointBlocked(x,z,0.8))continue;
      if(bn)banyan(x,z,0.55);else treeD(x,z,0.8+DT()*0.25);KEEP.push([x,z,1.2]);}}
  // banyans in parks and some gardens
  if(b.d==='park'||b.d==='res'&&DT()<0.25)for(let t=0,n=0;t<14&&n<(b.d==='park'?3:1);t++){const x=lerp(b.ix0+4,b.ix1-4,DT()),z=lerp(b.iz0+4,b.iz1-4,DT()),s=b.d==='park'?0.95+DT()*0.25:0.75;
    if(pointBlocked(x,z,3.2*s))continue;banyan(x,z,s);n++;}
}}
