// ---- neon roof trim ----
// Some towers and mid-rise blocks wear a neon tube round the top of their walls, in magenta, cyan, warm orange or violet: dark
// glass by day, lit at night (material 15 glows with the night factor and blooms). Beachfront blocks get it more often. Which
// buildings, and which colour, come from a hash of the footprint, not from the seeded randoms, so the city does not move.
// The tubes go into the static opaque set before it is first built; no collider, spot or glow entry is added.
(function(){
  const NEON3=[[1,0.25,0.64],[0.15,0.9,1],[1,0.7,0.28],[0.6,0.36,1]];
  const hsh=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v);};
  let n=0;
  for(const b of BLDS){if(b.d==='house')continue;
    const r=hsh(b.x0,b.z0),beach=b.z1>W-70;if(r>(beach?0.7:0.32))continue;
    const c=NEON3[(hsh(b.z1,b.x1)*4)|0].map(v=>v*2.2),y=b.top-0.4,o=0.17,w=b.x1-b.x0,d=b.z1-b.z0;
    for(const yy of b.top-b.h>30||b.top>30?[y,y-1.3]:[y]){
      S((b.x0+b.x1)/2,yy,b.z0-o,0,w+2*o,0.34,0.14,0,c,M.NLAMP);S((b.x0+b.x1)/2,yy,b.z1+o,0,w+2*o,0.34,0.14,0,c,M.NLAMP);
      S(b.x0-o,yy,(b.z0+b.z1)/2,0,0.14,0.34,d,0,c,M.NLAMP);S(b.x1+o,yy,(b.z0+b.z1)/2,0,0.14,0.34,d,0,c,M.NLAMP);}
    n++;}
  HOOKS.ib.NEONTRIM=n;
})();
