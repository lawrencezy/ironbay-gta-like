// ================= the night market (南岸夜市): a lane of food stalls through block 5,9 with string lights and lanterns =================
// Static: lane, gates, shophouses, stalls (tarped by day, lit at night - M.SHOP with p1=1), tables and stools, string lights.
// The crowd (vendors, customers, people eating) comes at night (37_crowds.js); steam and food on the counters are drawn near it.
const MARKET=(()=>{
  const b=BLK[5][9],y=0.15,lx0=303,lx1=313,cx=(lx0+lx1)/2,z0=b.z0,z1=b.z1;
  const M0={b,lx0,lx1,cx,z0,z1,zin0:b.iz0+1.5,zin1:b.iz1-1.5,stalls:[],tables:[],bulbs:[],x:cx,z:(z0+z1)/2};
  const brick=C3(0x9a5a44),brick2=C3(0x7a4636),red=C3(0xb8141c),gold=C3(0xe8b84a);
  SB(lx0-0.5,y,b.iz0-0.01,lx1+0.5,y+0.025,b.iz1+0.01,brick,M.CONC);
  // shophouses on both sides of the lane, two or three floors, shops facing the lane and the street
  const sides=[[b.ix0+0.6,lx0-2.9,HPI],[lx1+2.9,b.ix1-0.6,-HPI]];
  for(const [hx0,hx1,face] of sides){let z=b.iz0+0.6;
    for(const L of [11.2,12.2,11.4]){const za=z,zb=z+L-0.5,h=6.2+(DT()<0.5?3.1:0)+DT()*0.6,col=pick([0xe8dcc4,0xd8c8a8,0xc8d4cc,0xe4c8b0,0xb8c4cc].map(C3),DT);
      SB(hx0,y,za,hx1,y+h,zb,col,M.BLD2);SB(hx0-0.25,y+h,za-0.25,hx1+0.25,y+h+0.45,zb+0.25,mulC(col,0.78),M.PLAIN);
      COL(hx0,za,hx1,zb,h+0.5,'b');FOOT.push([hx0,za,hx1,zb,h]);BLDS.push({x0:hx0,z0:za,x1:hx1,z1:zb,h,top:y+h+0.45,m:M.BLD2,d:'market',face,col});
      // eave over the stalls on the lane side, with red lanterns under it
      const ex=face>0?hx1:hx0,dir=face>0?1:-1;
      S(ex+dir*0.7,y+3.35,(za+zb)/2,face,zb-za,0.08,1.5,-0.22,brick2,M.PLAIN);
      for(let k=0;k<3;k++){const lz=lerp(za+1.5,zb-1.5,k/2),lx=ex+dir*1.25;
        SBD(lx-0.02,y+2.95,lz-0.02,lx+0.02,y+3.2,lz+0.02,PL.dark,M.PLAIN,2);S(lx,y+2.7,lz,0,0.42,0.5,0.42,0,red,M.NLAMP);
        SBD(lx-0.24,y+2.43,lz-0.24,lx+0.24,y+2.47,lz+0.24,gold,M.PLAIN,2);GW(lx,y+2.7,lz,1.6,1.6,1.6,[0.55,0.08,0.05]);}
      z+=L;}}
  // gates at both ends of the lane
  for(const [gz,face] of [[b.iz0-0.2,PI],[b.iz1+0.2,0]]){
    for(const gx of [lx0-0.3,lx1+0.3]){SB(gx-0.3,y,gz-0.3,gx+0.3,y+5.6,gz+0.3,red,M.PLAIN);SB(gx-0.42,y,gz-0.42,gx+0.42,y+0.5,gz+0.42,C3(0x4a4440),M.PLAIN);COL(gx-0.3,gz-0.3,gx+0.3,gz+0.3,5.6,'pole');}
    SB(lx0-1.2,y+5.3,gz-0.35,lx1+1.2,y+5.75,gz+0.35,red,M.PLAIN);SB(lx0-1.6,y+5.75,gz-0.55,lx1+1.6,y+5.95,gz+0.55,C3(0x2a2a2e),M.PLAIN);
    for(const s of [face,face+PI])SIGN(cx,y+4.55,gz+Math.cos(s)*0.32,s,6.4,1.3,'market',red);
    for(const gx of [lx0+0.6,lx1-0.6]){S(gx,y+4.6,gz,0,0.55,0.62,0.55,0,red,M.NLAMP);GW(gx,y+4.6,gz,2,2,2,[0.6,0.1,0.06]);}}
  // stalls along both sides, facing the lane
  const kinds=['s_skewer','s_tofu','s_fried','s_sweet','s_oyster','s_milk','s_chick','s_noodle','s_pancake','s_squid','s_ice','s_potato'];
  const awn=[0xc8302a,0x2a6ab8,0xe8a828,0x2a8a5a,0xd8d8d0,0xc8562a].map(C3),body=[0xd8402a,0xf2f0e8,0x3a7ac8,0xe8b030,0x2a9a6a].map(C3);
  let ki=Math.floor(DT()*12);
  for(const [fx,face] of [[lx0,HPI],[lx1,-HPI]]){const dir=face>0?1:-1;
    for(let k=0;k<11;k++){const sz=b.iz0+2.2+k*2.95,kind=kinds[ki++%kinds.length],ac=pick(awn,DT),bc=pick(body,DT);
      if(sz>b.iz1-2)break;
      const ccx=fx-dir*0.55; // counter centre
      S(ccx,y+0.47,sz,face,2.5,0.94,1.1,0,bc,M.SHOP,undefined,0,1);
      SD(ccx,y+0.97,sz,face,2.6,0.06,1.2,0,C3(0xc8ccd0),M.PLAIN,1);
      S(fx-dir*0.75,y+2.62,sz,face,2.9,0.07,2.5,0.22,ac,M.PLAIN);
      for(const o of [-1.35,1.35])SD(fx+dir*0.35,y+1.25,sz+o,0,0.06,2.3,0.06,0,PL.metal,M.PLAIN,2);
      SIGN(fx-dir*0.3,y+3.05,sz,face,1.9,0.48,kind,C3(0x1a1a1a));
      SD(fx+dir*0.05,y+2.26,sz,0,0.16,0.16,0.16,0,C3(0xfff2c8),M.NLAMP,2);GW(fx+dir*0.2,y+1.6,sz,2.4,2.4,2.4,[0.5,0.4,0.24]);
      COL(Math.min(ccx-0.55,ccx+0.55),sz-1.25,Math.max(ccx-0.55,ccx+0.55),sz+1.25,1.0,'b');
      M0.stalls.push({x:fx,z:sz,face,kind,vx:fx-dir*1.55,vz:sz,cx:fx+dir*0.75,cz:sz,steam:/skewer|tofu|fried|noodle|squid|potato|pancake|chick/.test(kind),c:bc,by:null});}}
  // folding tables with plastic stools down the middle (south half)
  for(const tz of [532.5,536.8,541.1,545.4]){const tx=cx+(DT()-0.5)*0.6;
    SD(tx,y+0.72,tz,0,1.25,0.05,0.8,0,C3(0xe8e4dc),M.PLAIN,1);SD(tx,y+0.36,tz,0,0.1,0.7,0.1,0,PL.metal,M.PLAIN,2);
    const seats=[];for(const [ox,oz] of [[-0.95,-0.22],[-0.95,0.22],[0.95,-0.22],[0.95,0.22]]){const sc=pick([0xd82a2a,0x2a5ad8,0xe8c020].map(C3),DT);
      SD(tx+ox,y+0.21,tz+oz,0,0.36,0.42,0.36,0,sc,M.PLAIN,2);seats.push({x:tx+ox*0.92,z:tz+oz,h:ox<0?HPI:-HPI,by:null});}
    COL(tx-0.65,tz-0.42,tx+0.65,tz+0.42,0.8,'b');M0.tables.push({x:tx,z:tz,seats});}
  // string lights zig-zagging across the lane
  const bulb=[0xfff0c8,0xff5a4a,0xffd23a,0x5aff8a,0x4ab8ff,0xff7ad8].map(C3);
  for(let s=0;s<8;s++){const za=b.iz0+2.6+s*4.6,zb=za+2.3,xa=lx0-2.4,xb=lx1+2.4,L=Math.hypot(xb-xa,zb-za),yw=Math.atan2(xb-xa,zb-za),n=13;
    SD((xa+xb)/2,y+4.85,(za+zb)/2,yw,0.025,0.025,L,0,PL.dark,M.PLAIN,2);
    for(let k=1;k<n;k++){const t=k/n,bx=lerp(xa,xb,t),bz=lerp(za,zb,t),by=y+4.85-Math.sin(t*PI)*0.35-0.08,c=bulb[(k+s)%bulb.length];
      SD(bx,by,bz,0,0.13,0.15,0.13,0,c,M.NLAMP,2);if(k%4===2)GW(bx,by,bz,1.1,1.1,1.1,mulC(c,0.45));M0.bulbs.push([bx,by,bz]);}}
  // on the map: the lane and the new shophouses
  {const c=mapImg.getContext('2d');c.setTransform(MAPS,0,0,MAPS,MAPO*MAPS,MAPO*MAPS);c.fillStyle='#c0704e';c.fillRect(lx0,b.iz0,lx1-lx0,b.iz1-b.iz0);
    c.fillStyle='rgba(30,32,36,.55)';for(const [hx0,hx1] of sides)c.fillRect(hx0,b.iz0+0.6,hx1-hx0,b.iz1-b.iz0-1.2);c.setTransform(1,0,0,1,0,0);}
  KEEP.push([cx,z0+1.5,6],[cx,z1-1.5,6]);
  return M0;
})();
