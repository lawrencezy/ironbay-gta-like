// ================= facade detail: air-conditioner units under the windows, laundry on poles, water tanks and solar heaters on roofs =================
// Placed on the window grid the building shader draws (10_gl.js: BLD 2.7 x 3.4 m cells, BLD2 3.8 x 3.1 m), in the static set as small things.
const FAC={ac:0,laundry:0,tank:0,solar:0};
{
  const ACC=[0xdcdedb,0xd0d2cf,0xe8e8e2,0xc4c8c8].map(C3),POLE=C3(0x8a7a5a);
  const CLOTH=[0xe74c3c,0x3498db,0xf1c40f,0xecf0f1,0x2ecc71,0xff7aa8,0x34495e,0xf5f0e6,0x9b59b6,0xe67e22].map(C3);
  const TANKC=[0x2a6ab8,0xe8e8e8,0xb8bcc0,0x3a8ad8].map(C3),PANEL=C3(0x1a2638),STEEL=C3(0xc8ccd0);
  // walk every window cell of a face: cb(u along the face from its low end, v height of the floor line, cell width)
  const cells=(len,h,m,cb)=>{const cw=m===M.BLD?2.7:3.8,ch=m===M.BLD?3.4:3.1,nc=Math.max(1,Math.floor(len/cw)),cw2=len/nc;
    for(let f=1;f*ch+0.86*ch<=h-0.7;f++)for(let k=0;k<nc;k++)cb((k+0.5)*cw2,f*ch,cw2,ch);};
  for(const B of BLDS){
    const d=B.d;if(d==='tower')continue;
    const street=streetFaces(B),y0=0.17,m=B.m===M.BLD?M.BLD:M.BLD2;
    const faces=[{nx:-1,nz:0,wall:B.x0,a0:B.z0,a1:B.z1},{nx:1,nz:0,wall:B.x1,a0:B.z0,a1:B.z1},{nx:0,nz:-1,wall:B.z0,a0:B.x0,a1:B.x1},{nx:0,nz:1,wall:B.z1,a0:B.x0,a1:B.x1}];
    let nAC=0,nL=0;const maxAC=d==='house'?1:d==='beach'?4:10,pAC=d==='south'||d==='market'?0.28:d==='mid'?0.18:d==='beach'?0.12:0;
    for(const F of faces){const isSt=street.some(s=>s.nx===F.nx&&s.nz===F.nz),len=F.a1-F.a0,yaw=Math.atan2(F.nx,F.nz);
      if(d==='beach'&&F.nz!==1)continue; // the balconies face the sea
      const at=(u,out)=>F.nx?[F.wall+F.nx*out,F.a0+u]:[F.a0+u,F.wall+F.nz*out];
      if(d==='house'){if(isSt&&nAC<maxAC&&DT()<0.5&&len>4){const u=len*(0.2+DT()*0.6),[x,z]=at(u,0.2);SD(x,y0+0.6,z,yaw,0.8,0.55,0.38,0,pick(ACC,DT),M.SHOP,2,0,2);nAC++;FAC.ac++;}continue;}
      const k=isSt?1:0.35;
      cells(len,B.h,m,(u,v,cw2,ch)=>{
        if(nAC<maxAC&&DT()<pAC*k){const side=DT()<0.5?-1:1,uu=u+side*cw2*0.3,[x,z]=at(uu,0.2),yy=y0+v+(m===M.BLD?0.34:0.36);
          SD(x,yy,z,yaw,0.78,0.54,0.38,0,pick(ACC,DT),M.SHOP,2,0,2);nAC++;FAC.ac++;return;} // M.SHOP p1=2: the fan is drawn by the shader
        if((d==='south'||d==='market'||d==='mid'&&m===M.BLD2)&&isSt&&nL<3&&DT()<(d==='mid'?0.03:0.07)){
          const yy=y0+v+0.82,L=1.5,[px,pz]=at(u,L/2+0.05);SD(px,yy,pz,yaw,0.04,0.04,L,0,POLE,M.PLAIN,2);
          const n=2+Math.floor(DT()*3);for(let i=0;i<n;i++){const o=0.3+i*(L-0.4)/Math.max(1,n-1)*0.95,[cx,cz]=at(u,o),tall=DT()<0.4;
            SD(cx,yy-(tall?0.38:0.26),cz,yaw,0.03,tall?0.72:0.48,0.34,0,pick(CLOTH,DT),M.PLAIN,2);}
          nL++;FAC.laundry++;}});
    }
    // the roof: water tank on a stand, or a solar water heater facing the sun
    if(d==='house'||d==='south'||d==='market'||d==='mid'||d==='beach'){const w=B.x1-B.x0,dd=B.z1-B.z0,top=B.top;if(w<4||dd<4)continue;
      const r=DT();
      if(r<(d==='mid'?0.4:0.3)&&d!=='house'){const x=lerp(B.x0+1.5,B.x1-1.5,DT()),z=lerp(B.z0+1.5,B.z1-1.5,DT()),c=pick(TANKC,DT);
        SD(x,top+0.35,z,0,1.5,0.7,1.5,0,PL.metal,M.PLAIN,1);
        if(c===TANKC[2])SD(x,top+1.25,z,DT()*PI,2.2,1.05,1.05,0,c,M.PLAIN,1);else SD(x,top+1.45,z,0,1.25,1.5,1.25,0,c,M.PLAIN,1);FAC.tank++;}
      else if(r<0.62&&(d==='house'||d==='south'||d==='market')){const hs=d==='house',x=lerp(B.x0+1.6,B.x1-1.6,DT()),z=hs?B.z1-1.0:lerp(B.z0+1.4,B.z1-1.4,DT()),ty=hs?top+0.45:top;
        SD(x,ty+0.58,z,0,2.1,0.06,1.5,0.62,PANEL,M.GLASS,1);SD(x,ty+1.08,z-0.6,0,2.2,0.3,0.3,0,STEEL,M.PLAIN,1);
        for(const s of [-0.9,0.9])SD(x+s,ty+0.45,z-0.55,0,0.05,0.9,0.05,0,PL.metal,M.PLAIN,2);FAC.solar++;}
    }
  }
}
// test hooks: what the detail modules added, and the static sets' sizes (built on the first frame)
HOOKS.draw.push(()=>{if(!SG.chunks)SG.build();}); // the glow set is drawn only at night: build it with the first frame, not at dusk
// a signature of the generated city: colliders, parking spots, lights, benches. test/smoke.py compares it with the value of v0.5.0 -
// a change means a seeded generator (R0, DT ...) drew a different number of random numbers and every later building and prop has moved,
// which breaks missions, saves and the tests that use fixed places.
HOOKS.ib.worldSig=()=>{const sig=a=>{let s=0;for(const e of a){const v=Array.isArray(e)?e:[e.x0,e.z0,e.x1,e.z1,e.top,e.x,e.z];for(const n of v)if(typeof n==='number'&&isFinite(n))s=(s*1.0000001+n*1.37)%1e9;}return a.length+':'+Math.round(s);};
  return 'col '+sig(COLS)+' spots '+sig(SPOTS)+' glow '+sig(GLW)+' bench '+sig(BENCHES);};
HOOKS.ib.detail=()=>({stops:BUSSTOPS.length,bikes:BIKES.n,bikeRows:BIKES.rows,trees:TREES.street,banyans:TREES.banyan,neon:{...NEON},facade:{...FAC},
  stalls:MARKET.stalls.length,SO:SO.n,SG:SG.n,chunks:SO.chunks?SO.chunks.length:0});
HOOKS.ib.staticDrawn=()=>{const d=Q.dist*(G.state==='title'?1.45:1);let n=0,g=0,cn=0;
  for(const c of SO.chunks){const k=SO.cut(c,cam.x,cam.z,d);if(!k||c.k!==-1&&!sphereIn(FR,c.cx,c.cy,c.cz,c.r))continue;n+=k;cn++;}
  if(SG.chunks)for(const c of SG.chunks){const k=SG.cut(c,cam.x,cam.z,d*0.75);if(!k||c.k!==-1&&!sphereIn(FR,c.cx,c.cy,c.cz,c.r))continue;g+=k;}
  return {SO:n,SG:g,calls:cn,BO:BO.n,BA:BA.n,BG:BG.n,peds:peds.length,cars:cars.length};};
