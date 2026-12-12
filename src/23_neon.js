// ================= neon and shopfronts: vertical neon signs, neon names, tower light strips; shops that roll their shutters down at night =================
const NEONV=['v_hotel','v_ktv','v_gold','v_dent','v_chess','v_teah','v_pharm','v_photo'];
const NEONH=['n_ktv','n_bar','n_hotpot','n_hotel','n_game','n_bbq','n_tea','n_fish','n_pool','n_noodle','n_sea','n_disco'];
function neonCol(key){const d=SIGN_DEFS.find(e=>e[0]===key);return d?C3(parseInt(d[4].slice(1),16)):[1,1,1];}
const NEON={v:0,h:0,strips:0,shops:0};
// the faces of a building that look onto a street: outward normal, yaw of that normal, wall coordinate, extent along the wall
function streetFaces(B){
  const i=Math.floor((B.x0+B.x1)/2/P),j=Math.floor((B.z0+B.z1)/2/P),b=BLK[i]&&BLK[i][j];if(!b)return [];const o=[];
  if(B.x0-b.ix0<2.6)o.push({nx:-1,nz:0,yaw:-HPI,wall:B.x0,a0:B.z0,a1:B.z1});
  if(b.ix1-B.x1<2.6)o.push({nx:1,nz:0,yaw:HPI,wall:B.x1,a0:B.z0,a1:B.z1});
  if(B.z0-b.iz0<2.6)o.push({nx:0,nz:-1,yaw:PI,wall:B.z0,a0:B.x0,a1:B.x1});
  if(b.iz1-B.z1<2.6)o.push({nx:0,nz:1,yaw:0,wall:B.z1,a0:B.x0,a1:B.x1});
  return o;}
const onFace=(F,a,out)=>F.nx?[F.wall+F.nx*out,a]:[a,F.wall+F.nz*out]; // [x,z] of a point on face F at 'a' along it, 'out' in front of it
for(const B of BLDS){
  const faces=streetFaces(B);if(!faces.length)continue;
  const h=B.h,d=B.d,y=0.17;
  // shopfronts on the ground floor: open by day, most shuttered at night (M.SHOP, 10_gl.js)
  if((d==='south'||d==='market'||d==='beach'||d==='mid'&&B.m===M.BLD2)&&h>4)for(const F of faces){
    const Lf=F.a1-F.a0-1,n=Math.max(1,Math.round(Lf/5.5)),uw=Lf/n,top=d==='south'&&B.awn!=null?2.78:2.9,fc=mulC(B.col,0.5);
    if(Lf<2.5)continue;
    for(let k=0;k<n;k++){const a=F.a0+0.5+uw*(k+0.5),[x,z]=onFace(F,a,0.06);SD(x,y+top/2,z,F.yaw,uw-0.45,top,0.12,0,fc,M.SHOP,1);NEON.shops++;}}
  // vertical neon signs at a corner, sticking out over the pavement, readable from both ways along the street
  const pv=d==='tower'?0.35:d==='south'||d==='market'?0.55:d==='mid'?0.45:0;
  if(pv&&h>=6.5&&DT()<pv){const F=pick(faces,DT),key=pick(NEONV,DT),L=d==='tower'?7.5:clamp(h-4.6,2.6,6),w=L/4,yc=(d==='tower'?5.2:3.9)+L/2;
    const a=DT()<0.5?F.a0+0.9:F.a1-0.9,[x,z]=onFace(F,a,w/2+0.2),tyaw=F.nx?0:HPI,cell=ATLAS.cells[key],frame=C3(0x15151a);
    for(const s of [0,PI]){const ox=Math.sin(tyaw+s)*0.07,oz=Math.cos(tyaw+s)*0.07;S(x+ox,yc,z+oz,tyaw+s,L,w,0.1,0,frame,M.SIGN,undefined,HPI,cell);}
    const c=mulC(neonCol(key),0.32);GW(x,yc,z,F.nx?w+1.2:1.2,L+1.2,F.nx?1.2:w+1.2,c);NEON.v++;}
  // neon names over the first floor
  const ph=d==='south'||d==='market'?0.3:d==='mid'||d==='tower'?0.3:0;
  if(ph&&h>=8&&DT()<ph){const F=pick(faces,DT),Lf=F.a1-F.a0,w=Math.min(6.5,Lf-4.4);if(w>=2.6){const key=pick(NEONH,DT),hh=w/4,a=(F.a0+F.a1)/2,[x,z]=onFace(F,a,0.13);
    SIGN(x,y+5.3+hh/2,z,F.yaw,w,hh,key,C3(0x15151a));const [gx,gz]=onFace(F,a,0.6);GW(gx,y+5.3+hh/2,gz,F.nx?1:w+1,hh+1,F.nx?w+1:1,mulC(neonCol(key),0.22));NEON.h++;}}
  // light strips up the corners of towers and round their crowns (night only)
  if(d==='tower'&&h>30&&DT()<0.55){const c=pick([[0.2,0.75,1],[1,0.3,0.75],[1,0.82,0.45],[0.75,0.6,1],[0.4,1,0.75]],DT),k=0.55,cc=mulC(c,k),yt=y+h;
    for(const [cx,cz] of [[B.x0,B.z0],[B.x1,B.z0],[B.x0,B.z1],[B.x1,B.z1]])GW(cx,y+h/2+2,cz,0.5,h-4,0.5,cc);
    GW((B.x0+B.x1)/2,yt-0.6,B.z0,B.x1-B.x0,0.5,0.5,cc);GW((B.x0+B.x1)/2,yt-0.6,B.z1,B.x1-B.x0,0.5,0.5,cc);
    GW(B.x0,yt-0.6,(B.z0+B.z1)/2,0.5,0.5,B.z1-B.z0,cc);GW(B.x1,yt-0.6,(B.z0+B.z1)/2,0.5,0.5,B.z1-B.z0,cc);NEON.strips++;}
}
