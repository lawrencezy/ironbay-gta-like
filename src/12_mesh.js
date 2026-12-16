// ================= meshes: procedural triangle meshes, drawn by the same instances as the boxes (10_gl.js) =================
// A Geo collects faces (triangles or quads, counter-clockwise seen from outside), each with a tint and a part code;
// mesh() welds them into a vertex and an index buffer. Normals are given per corner, or worked out here:
// faces that meet at less than `crease` degrees are smoothed together, sharper edges stay hard.
class Mesh{constructor(v,i){gl.bindVertexArray(null);this.n=i.length;this.nv=v.length/10;
  this.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  this.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.STATIC_DRAW);}}
const WHITE3=[1,1,1];
// normal of a polygon (Newell), not normalised: its length is twice the area
function faceN(p){let x=0,y=0,z=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1]);}return [x,y,z,Math.hypot(x,y,z)];}
class Geo{
  constructor(){this.F=[];}
  face(p,c=WHITE3,k=0,n=null){this.F.push({p,c,k,n});return this;}
  // the same, turned so that it faces along d
  faceD(p,d,c,k,n){const m=faceN(p);if(m[0]*d[0]+m[1]*d[1]+m[2]*d[2]<0){p=p.slice().reverse();if(n)n=n.slice().reverse();}return this.face(p,c,k,n);}
  // a box from its centre and size, optionally turned about y (yaw) then tilted about x (pitch), all faces one colour
  box(x,y,z,sx,sy,sz,c,k=0,yaw=0,pitch=0){
    const cy=Math.cos(yaw),sy_=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const P=(a,b,d)=>{let lx=a*sx/2,ly=b*sy/2,lz=d*sz/2;const y2=ly*cp-lz*sp,z2=ly*sp+lz*cp;return [x+lx*cy+z2*sy_,y+y2,z-lx*sy_+z2*cy];};
    for(const [a,u,v] of [[0,1,2],[1,2,0],[2,0,1]])for(const s of [-1,1]){const q=[];
      for(const [e,f] of s>0?[[-1,-1],[1,-1],[1,1],[-1,1]]:[[-1,-1],[-1,1],[1,1],[1,-1]]){const t=[0,0,0];t[a]=s;t[u]=e;t[v]=f;q.push(P(t[0],t[1],t[2]));}
      this.face(q,c,k);}
    return this;}
  // faces of another Geo, each point passed through fn
  add(g,fn){for(const f of g.F)this.F.push({p:fn?f.p.map(fn):f.p,c:f.c,k:f.k,n:f.n});return this;}
  // norm [w,h,l]: the mesh is squeezed into a unit box (drawn again at that size by the instance scale)
  mesh(crease=38,norm=null){
    const F=this.F,cc=Math.cos(crease*PI/180),K=p=>Math.round(p[0]*4096)+','+Math.round(p[1]*4096)+','+Math.round(p[2]*4096);
    const fn=F.map(f=>faceN(f.p)),at=new Map();
    F.forEach((f,i)=>{if(f.n||fn[i][3]<1e-10)return;for(const p of f.p){const k=K(p);let a=at.get(k);if(!a)at.set(k,a=[]);a.push(i);}});
    const V=[],I=[],ix=new Map();
    F.forEach((f,i)=>{const n0=fn[i];if(n0[3]<1e-10)return;const ux=n0[0]/n0[3],uy=n0[1]/n0[3],uz=n0[2]/n0[3];
      const id=f.p.map((p,j)=>{let nx=0,ny=0,nz=0;
        if(f.n){nx=f.n[j][0];ny=f.n[j][1];nz=f.n[j][2];}
        else for(const g of at.get(K(p))){const m=fn[g];if((m[0]*ux+m[1]*uy+m[2]*uz)/m[3]>=cc){nx+=m[0];ny+=m[1];nz+=m[2];}}
        let px=p[0],py=p[1],pz=p[2];
        if(norm){px/=norm[0];py/=norm[1];pz/=norm[2];nx*=norm[0];ny*=norm[1];nz*=norm[2];}
        const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
        const key=Math.round(px*16384)+','+Math.round(py*16384)+','+Math.round(pz*16384)+','+Math.round(nx*127)+','+Math.round(ny*127)+','+Math.round(nz*127)+','+f.c[0].toFixed(3)+','+f.c[1].toFixed(3)+','+f.c[2].toFixed(3)+','+f.k;
        let v=ix.get(key);if(v===undefined){v=V.length/10;V.push(px,py,pz,nx,ny,nz,f.c[0],f.c[1],f.c[2],f.k);ix.set(key,v);}return v;});
      for(let j=1;j<id.length-1;j++)if(id[0]!==id[j]&&id[j]!==id[j+1]&&id[0]!==id[j+1])I.push(id[0],id[j],id[j+1]);});
    if(V.length/10>65535)throw new Error('mesh too big');
    return new Mesh(new Float32Array(V),new Uint16Array(I));}
}
// ---- unit shapes (they fill the box -0.5..0.5, like the cube) ----
// rounded box: flat faces, edges and corners rounded with radius b; the normals of a true rounded box
function geoRBox(b=0.12,col=WHITE3,part=0){
  const g=new Geo(),h=0.5-b,cs=[-0.5,-h,h,0.5];
  const P=q=>{const c=q.map(v=>clamp(v,-h,h)),d=[q[0]-c[0],q[1]-c[1],q[2]-c[2]],l=Math.hypot(d[0],d[1],d[2]);
    return l<1e-9?[q,null]:[[c[0]+d[0]/l*b,c[1]+d[1]/l*b,c[2]+d[2]/l*b],[d[0]/l,d[1]/l,d[2]/l]];};
  for(const [a,u,v] of [[0,1,2],[1,2,0],[2,0,1]])for(const s of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const pts=[],nr=[],ax=[0,0,0];ax[a]=s;
    for(const [e,f] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){const q=[0,0,0];q[a]=s*0.5;q[u]=cs[e];q[v]=cs[f];const r=P(q);pts.push(r[0]);nr.push(r[1]||ax);}
    g.faceD(pts,ax,col,part,nr);}
  return g;}
// cylinder along y, radius r0 at the bottom and r1 at the top
function geoCyl(n=10,r0=0.5,r1=0.5,col=WHITE3,part=0,caps=true){
  const g=new Geo(),sl=(r0-r1);
  for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const na=[ca,sl,sa],nb=[cb,sl,sb];
    g.face([[ca*r0,-0.5,sa*r0],[ca*r1,0.5,sa*r1],[cb*r1,0.5,sb*r1],[cb*r0,-0.5,sb*r0]],col,part,[na,na,nb,nb]);
    if(caps){g.face([[0,0.5,0],[cb*r1,0.5,sb*r1],[ca*r1,0.5,sa*r1]],col,part);g.face([[0,-0.5,0],[ca*r0,-0.5,sa*r0],[cb*r0,-0.5,sb*r0]],col,part);}}
  return g;}
// sphere from an icosahedron, split `sub` times; jitter pushes the corners in and out (lumpy foliage, rocks)
function geoIco(sub=1,jitter=0,seed=1,col=WHITE3,part=0,smooth=true){
  const t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l);});
  let T=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let s=0;s<sub;s++){const mid=new Map(),M2=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;let i=mid.get(k);if(i===undefined){const p=[0,1,2].map(j=>V[a][j]+V[b][j]),l=Math.hypot(...p);i=V.length;V.push(p.map(x=>x/l));mid.set(k,i);}return i;};
    const N=[];for(const [a,b,c] of T){const ab=M2(a,b),bc=M2(b,c),ca=M2(c,a);N.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]);}T=N;}
  const rn=mulberry32(seed),R=V.map(()=>0.5*(1-jitter*rn())),g=new Geo();
  for(const [a,b,c] of T){const p=[a,b,c].map(i=>V[i].map(x=>x*R[i]));g.faceD(p,p[0],col,part,smooth&&!jitter?[V[a],V[b],V[c]]:null);}
  return g;}
// a clump of leaves: a lumpy ball, each facet its own shade, darker underneath
function geoLeaf(seed){
  const b=geoIco(1,0.3,seed),g=new Geo(),rn=mulberry32(seed*7+3);
  for(const f of b.F){const cy=(f.p[0][1]+f.p[1][1]+f.p[2][1])/3,k=0.8+0.42*(cy+0.5)+(rn()-0.5)*0.14;g.face(f.p,[k,k,k],0);}
  return g;}
// roofs, on a unit base with the ridge along z: part 0 the tiled slopes, part 1 the gable ends (drawn in the wall colour),
// part 2 the board under the eaves. The slopes start a little above the base, so the roof has an edge.
function geoRoof(hip){
  const g=new Geo(),e=0.5,k=0.07,r=hip?0.22:e,A=(x,y,z)=>[x,y,z];
  for(const s of [-1,1]){
    g.faceD([A(s*e,k,-e),A(s*e,k,e),A(0,1,r),A(0,1,-r)],[s,1,0],WHITE3,0);                 // slope
    g.faceD([A(s*e,0,-e),A(s*e,0,e),A(s*e,k,e),A(s*e,k,-e)],[s,0,0],WHITE3,2);              // its edge
    if(hip)g.faceD([A(-e,k,s*e),A(e,k,s*e),A(0,1,s*r)],[0,1,s],WHITE3,0);                   // hipped end: a tiled triangle
    else g.faceD([A(-e,k,s*e),A(e,k,s*e),A(0,1,s*e)],[0,0,s],WHITE3,1);                     // gable end: wall
    g.faceD([A(-e,0,s*e),A(e,0,s*e),A(e,k,s*e),A(-e,k,s*e)],[0,0,s],WHITE3,2);}
  g.faceD([A(-e,0,-e),A(e,0,-e),A(e,0,e),A(-e,0,e)],[0,-1,0],WHITE3,2);
  return g;}
// ---- registries: dynamic mesh batches are emptied and drawn every frame, static mesh sets are built once (render in 90_main.js) ----
const MB=[],SM=[];
function meshBatch(mesh,cap){const b=new Batch(cap,mesh);MB.push(b);return b;}
// static things made of a mesh: list entries have the same 17 fields as ST (20_world.js)
function staticMesh(mesh){const list=[],s=new StaticSet(list,mesh);SM.push(s);s.add=(x,y,z,yw,sx,sy,sz,pt,c,m,lod=0,rl=0,tag,p1=0)=>{list.push([x,y,z,yw,sx,sy,sz,pt,c[0],c[1],c[2],m,rl,p1,0,lod,tag]);};return s;}
// trees: two clumps of leaves (they sway: p1 = 1), a cone for conifers, a tapering trunk
const LEAF=[staticMesh(geoLeaf(11).mesh(24)),staticMesh(geoLeaf(29).mesh(24))],CONE=staticMesh(geoCyl(8,0.5,0.02,WHITE3,0,true).mesh(30)),TRUNK=staticMesh(geoCyl(7,0.5,0.34).mesh(50));
const ROOFG=staticMesh(geoRoof(false).mesh(4)),ROOFH=staticMesh(geoRoof(true).mesh(4)),pk3=c=>Math.round(c[0]*255)*65536+Math.round(c[1]*255)*256+Math.round(c[2]*255);
// a pitched roof over a box: ridge along the longer side, eaves overhanging, hipped on some (by place, not by the seeded generator);
// rc roof colour, wc the walls' colour for the gable ends; now and then a chimney
function roofOn(x0,z0,x1,z1,y,rc,wc){const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,lng=w>d,span=(lng?d:w)+0.9,len=(lng?w:d)+0.9,hgt=span*0.28+0.35,hs=Math.abs(Math.floor(cx*3.1+cz*1.7));
  (hs%5<2?ROOFH:ROOFG).add(cx,y,cz,lng?HPI:0,span,hgt,len,0,rc,M.ROOF,0,0,undefined,pk3(wc));
  if(hs%3===0){const ox=lng?(hs%2?1:-1)*w*0.22:0,oz=lng?0:(hs%2?1:-1)*d*0.22;ST.push([cx+ox,y+hgt*0.75,cz+oz,0,0.62,hgt*0.9,0.62,0,0.52,0.25,0.2,M.PLAIN,0,0,0,0,undefined]);}}
// street furniture: round tapering poles (lamp posts, signal masts, their arms) and rounded lamp heads; a knocked-down lamp hides
// its pieces in every set by its tag (showTag)
const POLE=staticMesh(geoCyl(8,0.5,0.36).mesh(50)),LHEAD=staticMesh(geoRBox(0.25).mesh());
function showTag(tag,vis,glow){SO.show(tag,vis);if(glow)SG.show(tag,vis);for(const s of SM)s.show(tag,vis);}
const leafAt=(x,y,z,yw,sx,sy,sz,c,lod=0)=>LEAF[(Math.abs(x*7+z*13)|0)&1].add(x,y,z,yw,sx,sy,sz,0,c,M.SOFT,lod,0,undefined,1);
