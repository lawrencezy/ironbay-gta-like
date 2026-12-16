// ================= palms: a row of tall, leaning palm trees along the seafront (neon-seaside look; see art/art_direction in the task notes) =================
// One mesh (curved banded trunk, nine arched fronds, three coconuts), colours baked in, drawn with the leaves' sway (material SOFT, p1 1).
// Placed by coordinates only (no seeded random), after everything else, so the colliders go on the end of COLS and the city stays put.
function geoPalm(){
  const g=new Geo(),N=10,SIDES=7,H=8.2,lean=1.1,y0=-4.5;
  const ring=(t)=>{const cx=lean*t*t,cy=y0+H*t,r=0.24-0.09*t,o=[];for(let j=0;j<SIDES;j++){const a=j/SIDES*TAU;o.push([cx+Math.cos(a)*r,cy,Math.sin(a)*r]);}return o;};
  let prev=ring(0);
  for(let i=1;i<=N;i++){const cur=ring(i/N),k=i%2?0.47:0.39,c=[k,k*0.78,k*0.55];
    for(let j=0;j<SIDES;j++){const j2=(j+1)%SIDES;g.face([prev[j],prev[j2],cur[j2],cur[j]],c,0);}prev=cur;}
  const T=[lean,y0+H,0];
  for(let f=0;f<9;f++){const a=f/9*TAU+(f%2)*0.25,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx,L=3.2+(f%3)*0.35,up=f%3===1?0.9:0.55;
    const pt=u=>[T[0]+dx*L*u,T[1]+up*u*2-2.3*u*u,T[2]+dz*L*u];
    const sh=0.85+0.15*((f*5)%3)/2,col=[0.24*sh,0.46*sh,0.2*sh],mid=[0.3*sh,0.52*sh,0.22*sh];
    let pl=null;
    for(let s=0;s<=6;s++){const u=s/6,p=pt(u),w=0.62*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.08)),0.7)+0.02;
      const sp=[p[0],p[1]+0.08,p[2]],l=[p[0]+px*w,p[1]-0.12,p[2]+pz*w],r=[p[0]-px*w,p[1]-0.12,p[2]-pz*w];
      if(pl){g.face([pl[1],pl[0],l,sp],mid,0);g.face([pl[0],pl[1],sp,l],col,0);g.face([pl[2],pl[1],sp,r],mid,0);g.face([pl[1],pl[2],r,sp],col,0);}
      pl=[l,sp,r];}}
  for(let i=0;i<3;i++){const a=i*2.1;g.box(T[0]+Math.cos(a)*0.28,T[1]-0.32,Math.sin(a)*0.28,0.26,0.28,0.26,[0.36,0.27,0.14],0);}
  return g;}
const PALM=staticMesh(geoPalm().mesh(40,[9,9,9]));
const PALMS=[];
function palmAt(x,z,s){const h=Math.abs(Math.floor(x*3.7+z*1.3)),yw=(h%17)/17*TAU;
  PALM.add(x,0.02+4.5*s*1.0,z,yw,9*s,9*s,9*s,0,[1,1,1],M.SOFT,0,0,undefined,1);
  COL(x-0.3,z-0.3,x+0.3,z+0.3,8*s,'t');PALMS.push([x,z,s]);}
{ // the beach side of the seafront road, and the pavement on the town side of it
  const zs=W+R/2+SW+1.2,zn=W-R/2-SW+1.2;
  for(let x=22;x<W-14;x+=13){const s=0.92+((x*7)%5)*0.04;
    if(Math.abs(x-FW.x)<20)continue;
    if(!pointBlocked(x,zs,1.3))palmAt(x,zs,s);}
  for(let x=30;x<W-20;x+=26){if(!pointBlocked(x,zn,1.6))palmAt(x,zn,0.85+((x*3)%4)*0.04);}
}
HOOKS.ib.PALMS=PALMS;
