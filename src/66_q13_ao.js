// ---- contact shading: things meet the ground ----
// A soft dark band round the foot of every building and house, and a round dark patch under trees, palms and lamp posts, drawn in
// the see-through pass without writing depth. It shows most at dusk and night, when there are no sun shadows, and is lighter
// where real sun shadows already darken the ground. Nothing here is a collider or a spot, and no seeded random is drawn, so the
// city does not move.
const AOL=[],AO=new StaticSet(AOL);
(function(){
  const band=(x,z,yw,len,wid,k)=>AOL.push([x,ground(x,z)+0.035,z,yw,len,0.02,wid,0,k,0,0,M.AO,0,0,0,0,undefined]);
  const blob=(x,z,d,k)=>AOL.push([x,ground(x,z)+0.04,z,0,d,0.02,d,0,k,0,0,M.SHADOW,0,0,0,0,undefined]);
  const E=1.5;
  for(const [x0,z0,x1,z1] of FOOT){const cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0;
    band(cx,z1+E/2,0,w+E,E,0.68);band(cx,z0-E/2,PI,w+E,E,0.68);band(x1+E/2,cz,HPI,d+E,E,0.68);band(x0-E/2,cz,-HPI,d+E,E,0.68);}
  for(const c of COLS)if(c.k==='t'){const s=c.x1-c.x0;blob((c.x0+c.x1)/2,(c.z0+c.z1)/2,clamp(s*5,2.8,6.5),0.5);}
  for(const l of LAMPS)blob(l.x,l.z,1.6,0.55);
  HOOKS.ib.AO=AOL.length;
})();
