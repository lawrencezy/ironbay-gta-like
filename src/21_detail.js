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
