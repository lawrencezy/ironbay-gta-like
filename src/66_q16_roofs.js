// ---- rooftops and skyline ----
// Roofs that the title drone and a driver looking up can see: a parapet round the edge, a dark plant room on many towers,
// masts with blinking red aircraft lights on tall ones, and a stepped spire on a few of the tallest. Which buildings get
// what comes from a hash of the roof's corners, not from the seeded randoms, so the city does not move. Everything goes
// into the static opaque set before it is first built; no collider, spot or glow entry is added.
(function(){
  const hsh=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v);};
  const DARK=C3(0x2c2f35),RED=[1.7,0.1,0.06];
  let n=0,nb=0;
  const beacon=(x,y,z)=>{S(x,y,z,0,0.55,0.55,0.55,0,RED,M.BEACON);nb++;};
  for(const b of BLDS){if(b.d!=='tower'&&b.d!=='mid')continue;
    const [x0,z0,x1,z1]=b.rr||[b.x0,b.z0,b.x1,b.z1],w=x1-x0,d=z1-z0,y=b.top,cx=(x0+x1)/2,cz=(z0+z1)/2;
    if(w<5||d<5)continue;
    const r1=hsh(x0+3.1,z0),r2=hsh(z1,x1+7.7),r3=hsh(x1,z0+1.9);n++;
    // parapet: a low wall round the roof edge, a shade darker than the walls
    if(b.d==='mid'||r1<0.8){const t=0.3,h=0.95,pc=mulC(b.col,0.8);
      S(cx,y+h/2,z0+t/2,0,w,h,t,0,pc,M.PLAIN);S(cx,y+h/2,z1-t/2,0,w,h,t,0,pc,M.PLAIN);
      S(x0+t/2,y+h/2,cz,0,t,h,d-2*t,0,pc,M.PLAIN);S(x1-t/2,y+h/2,cz,0,t,h,d-2*t,0,pc,M.PLAIN);}
    if(b.d!=='tower')continue;
    let top=y;
    // plant room: a dark box set in from the edges
    if(r2<0.65){const ew=w*(0.42+0.2*r3),ed=d*(0.42+0.2*r1),eh=2.4+3.2*r2;
      S(cx+(r3-0.5)*(w-ew)*0.6,y+eh/2,cz+(r1-0.5)*(d-ed)*0.6,0,ew,eh,ed,0,DARK,M.PLAIN);top=y+eh;}
    // a stepped spire on a few of the tallest
    if(y>70&&r1<0.55){let s=Math.min(w,d)*0.34,yy=top;
      for(let k=0;k<3;k++){const h=4+k*2.5;S(cx,yy+h/2,cz,0,s,h,s,0,k?DARK:mulC(b.col,0.9),M.PLAIN);yy+=h;s*=0.55;}
      const h=10+8*r3;S(cx,yy+h/2,cz,0,0.3,h,0.3,0,PL.metal,M.PLAIN);beacon(cx,yy+h+0.25,cz);continue;}
    // masts with blinking red lights on tall towers, set toward a corner (the centre may hold the older antenna)
    if(y>38&&r3<0.75){for(const [fx,fz,hk] of r2<0.4?[[0.22,0.25,1],[0.78,0.72,0.6]]:[[0.25+0.5*r1,0.75,1]]){
      const mx=x0+w*fx,mz=z0+d*fz,h=(5+11*r3)*hk;S(mx,y+h/2,mz,0,0.24,h,0.24,0,PL.metal,M.PLAIN);beacon(mx,y+h+0.25,mz);}}
  }
  HOOKS.ib.ROOFS=[n,nb];
})();
