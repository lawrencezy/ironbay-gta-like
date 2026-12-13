// ================= vehicle bodies and wheels as meshes: lofted shells with real wheel arches, paint and glass (M.CAR in 10_gl.js) =================
// A body is lofted from rear to front through cross-sections of 11 points a side (from the middle of the floor, round the side, to the middle of the roof):
//   0 floor middle · 1 floor edge · 2 top of the wheel well · 3 sill / arch lip · 4 widest point · 5 upper side · 6 shoulder (belt line)
//   7 foot of the glass · 8 top of the glass · 9 roof edge · 10 roof middle        (on bonnet and boot 7-10 lie down flat as the lid)
// The shape comes from a few curves along the car, each a list of [z, value] (z in metres from the middle, + forward):
//   top: height of the centre line (bonnet, roof, boot) · belt: height of the shoulder · cab: 0 where there is no cabin, 1 under the roof
//   hw: half width, as a share of w/2 · bot: height of the underside
// Other fields: r wheel radius · gap arch clearance · rw roof half width (share of w/2) · pil pillars (z) · glassZ [z0,z1] side glass only there
//   lamps [z0,z1,j0,j1,part] shell faces that are lamps · paint(zm,j,side,roof,slope) -> [part,colour] for liveries · extra(g,S,U) more geometry
// The mesh is squeezed into a unit box and drawn at the model's w,h,l, so the damage code in the vertex shader works in metres.
const CARMESH_T0=performance.now();
const lin=pts=>z=>{if(z<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(z<=pts[i][0]){const a=pts[i-1],b=pts[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]||1);}return pts[pts.length-1][1];};
const CK={under:[0.035,0.036,0.04],trim:[0.06,0.062,0.066],chrome:[0.8,0.82,0.85],tyre:[0.045,0.046,0.05],rim:[0.72,0.74,0.77],rimD:[0.16,0.165,0.175],hub:[0.5,0.51,0.53],lamp:[1,1,1],
  cabin:[0.02,0.02,0.022],amber:[1,0.55,0.08],white:[0.93,0.93,0.9],steel:[0.34,0.35,0.37]};
function carGeo(S){
  const g=new Geo(),W2=S.w/2,top=lin(S.top),belt=lin(S.belt),cab=lin(S.cab),hw=lin(S.hw),bot=lin(S.bot),ra=S.r+(S.gap??0.06),zF=S.top[S.top.length-1][0],zR=S.top[0][0];
  const wzs=S.wzs;
  function sect(z){
    const H=hw(z)*W2,U=bot(z),B0=belt(z),c=cab(z);let Ua=U;
    for(const zw of wzs){const d=Math.abs(z-zw);if(d<ra)Ua=Math.max(Ua,S.r+Math.sqrt(ra*ra-d*d));}
    const y3=Ua+0.035,y4=Math.max(U+0.44*(B0-U),Ua+0.06),y5=Math.max(B0-0.09,y4+0.015),Be=Math.max(B0,y5+0.015),T=Math.max(top(z),c>0?Be+0.05:0),Hr=Math.min(S.rw*W2,0.9*H);
    const h7=[0.915*H,Be+0.012],h8=[0.8*H,lerp(Be,T,0.6)],h9=[0.5*H,lerp(Be,T,0.94)];
    const c7=[0.915*H,Be+0.03],c8=[Hr,T-0.05],c9=[0.84*Hr,T-0.007],mx=(a,b)=>[lerp(a[0],b[0],c),lerp(a[1],b[1],c)];
    return [[0,U],[0.6*H,U],[0.63*H,Ua],[0.972*H,y3],[H,y4],[0.992*H,y5],[0.955*H,Be],mx(h7,c7),mx(h8,c8),mx(h9,c9),[0,T]];
  }
  // stations: every corner of every curve, the wheel arches as arcs, a pair for each pillar
  const zs=new Set();for(const k of ['top','belt','cab','hw','bot'])for(const p of S[k])zs.add(p[0]);
  for(const zw of wzs)for(let i=0;i<=8;i++)zs.add(zw+ra*Math.cos(i/8*PI));
  for(const p of S.pil||[]){zs.add(p-0.045);zs.add(p+0.045);}
  for(const z of S.cuts||[])zs.add(z);
  const Z=[...zs].filter(z=>z>=zR-1e-6&&z<=zF+1e-6).sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>0.012);
  const rings=Z.map(sect),cz0=S.cab.find(p=>p[1]>=1)[0],cz1=[...S.cab].reverse().find(p=>p[1]>=1)[0],czm=(cz0+cz1)/2;
  const lampAt=(zm,j,s)=>{for(const L of S.lamps||[])if(zm>=L[0]&&zm<=L[1]&&j>=L[2]&&j<=L[3])return L[4]+(L[4]===7||L[4]===9?(s>0?0:1):0);return -1;};
  for(let i=0;i<Z.length-1;i++){const a=rings[i],b=rings[i+1],za=Z[i],zb=Z[i+1],zm=(za+zb)/2,ca=cab(za),cb=cab(zb),roof=ca>0.999&&cb>0.999,slope=!roof&&(ca>0.001||cb>0.001);
    const pillar=(S.pil||[]).some(p=>Math.abs(zm-p)<0.05)||(S.glassZ&&(zm<S.glassZ[0]||zm>S.glassZ[1]));
    for(let j=0;j<10;j++)for(const s of [1,-1]){
      let part=0,col=WHITE3;const lp=lampAt(zm,j,s);
      if(lp>=0){part=lp;col=lp===17?CK.amber:CK.lamp;}
      else if(j<3){part=13;col=CK.under;}
      else{
        if(j===7){if(roof){if(!pillar)part=s>0?3:4;else if(S.pilTrim&&!S.glassZ){part=5;col=CK.trim;}}}
        else if(j>=8){if(slope)part=zm>czm?1:(S.noRear?0:2);else if(roof&&S.roofCol){part=16;col=S.roofCol;}}
        if(part===0&&S.paint){const r=S.paint(zm,j,s,roof,slope);if(r){part=r[0];col=r[1];}}}
      const q=[[s*a[j][0],a[j][1],za],[s*a[j+1][0],a[j+1][1],za],[s*b[j+1][0],b[j+1][1],zb],[s*b[j][0],b[j][1],zb]];
      g.face(s>0?q:q.reverse(),col,part);}}
  // the two ends, closed
  for(const [ring,z,front] of [[rings[rings.length-1],zF,true],[rings[0],zR,false]]){
    const loop=[];for(let j=0;j<=10;j++)loop.push([ring[j][0],ring[j][1],z]);for(let j=9;j>=1;j--)loop.push([-ring[j][0],ring[j][1],z]);
    const cn=[0,(ring[0][1]+ring[10][1])/2,z],ec=S.endCol&&S.endCol[front?0:1];
    for(let k=0;k<loop.length;k++){const p=loop[k],q=loop[(k+1)%loop.length];g.faceD([cn,p,q],[0,0,front?1:-1],ec?ec[1]:WHITE3,ec?ec[0]:0);}}
  const rf=rings[rings.length-1],rr=rings[0];
  const U={Z,rings,top,belt,hw,bot,cab,W2,zF,zR,cz0,cz1,
    // the flat ends, up to the shoulder: [bottom, top, half width]
    F:[rf[0][1],rf[6][1],rf[6][0]],R:[rr[0][1],rr[6][1],rr[6][0]],
    // a box on an end: centre x and width as shares of its half width, centre y and height as shares of its height; lamps (7, 9) come as a left / right pair
    end(front,fx,fy,fw,fh,col,part,out=0.012,th=0.03){const e=front?U.F:U.R,z=(front?zF:zR)+(front?1:-1)*out,y=lerp(e[0],e[1],fy),hh=(e[1]-e[0])*fh;
      if(fx)for(const s of [1,-1])g.box(s*fx*e[2],y,z,fw*e[2],hh,th,col,part+((part===7||part===9)&&s<0?1:0));else g.box(0,y,z,fw*e[2],hh,th,col,part);},
    topY(i,x){const r=rings[i];x=Math.abs(x);for(let j=6;j<10;j++){const a=r[j],b=r[j+1];if(x<=a[0]+1e-9&&x>=b[0]-1e-9)return a[1]+(b[1]-a[1])*(a[0]-x)/((a[0]-b[0])||1);}return r[6][1];},
    // paint laid on the upper surface: between two shares f0,f1 of the half width (one side: s = 1 or -1), from z0 to z1
    strip(f0,f1,z0,z1,s,col,part=16,lift=0.008){for(let i=0;i<Z.length-1;i++){const zm=(Z[i]+Z[i+1])/2;if(zm<z0||zm>z1)continue;const Ha=rings[i][4][0],Hb=rings[i+1][4][0];
      g.faceD([[s*f0*Ha,U.topY(i,f0*Ha)+lift,Z[i]],[s*f1*Ha,U.topY(i,f1*Ha)+lift,Z[i]],[s*f1*Hb,U.topY(i+1,f1*Hb)+lift,Z[i+1]],[s*f0*Hb,U.topY(i+1,f0*Hb)+lift,Z[i+1]]],[0,1,0],col,part);}}};
  if(S.extra)S.extra(g,S,U);
  // where the wheels sit (just inside the arch lip), and the middle of the roof (taxi sign, police lights)
  const tw=S.tw||0.3;S.wx=wzs.map((zw,i)=>i&&S.wxr?S.wxr:0.972*hw(zw)*W2-0.025-(i?S.twr||tw:tw)/2);S.roofZ=czm;S.roofY=top(czm);S.zF=zF;S.zR=zR;S.noseY=lerp(U.F[0],U.F[1],S.plF??0.3);S.tailY=lerp(U.R[0],U.R[1],S.plR??0.4);
  return g;
}
// ---- wheels: tyre, rim with five spokes on both faces; axle along x, so pitch spins it and yaw steers it ----
function geoWheel(seg,spokes){
  const g=new Geo(),P=[[-0.4,0],[-0.4,0.1],[-0.36,0.1],[-0.36,0.29],[-0.5,0.33],[-0.5,0.44],[-0.4,0.5],[0.4,0.5],[0.5,0.44],[0.5,0.33],[0.36,0.29],[0.36,0.1],[0.4,0.1],[0.4,0]];
  for(let k=0;k<seg;k++){const a0=k/seg*TAU,a1=(k+1)/seg*TAU,am=(a0+a1)/2,sp=spokes?Math.floor(k*spokes*2/seg)%2===0:true;
    for(let i=0;i<P.length-1;i++){const [x0,r0]=P[i],[x1,r1]=P[i+1],nx=-(r1-r0),nr=x1-x0;
      let col=CK.tyre,part=11;
      if(i===3||i===9){col=CK.rim;part=12;}else if(i===2||i===10){col=sp?CK.rim:CK.rimD;part=sp?12:15;}else if(i<2||i>10){col=CK.hub;part=12;}
      const q=[[x0,r0*Math.cos(a0),r0*Math.sin(a0)],[x0,r0*Math.cos(a1),r0*Math.sin(a1)],[x1,r1*Math.cos(a1),r1*Math.sin(a1)],[x1,r1*Math.cos(a0),r1*Math.sin(a0)]];
      g.faceD(q,[nx,nr*Math.cos(am),nr*Math.sin(am)],col,part);}}
  return g;
}
const WHEELN=meshBatch(geoWheel(20,5).mesh(42),300),WHEELF=meshBatch(geoWheel(10,0).mesh(50),460);

// ---- the models ----
const CARSPEC={};
// the usual face of a car: head lamps, grille and intake at the front; tail lamps and a dark strip at the back
function plainEnds(g,U,o={}){
  U.end(true,o.hx??0.66,o.hy??0.72,o.hw??0.5,o.hh??0.3,CK.lamp,7);U.end(true,0,o.gy??0.72,o.gw??0.62,o.gh??0.26,CK.trim,5,0.008);U.end(true,0,0.2,o.iw??1.3,0.24,CK.trim,5,0.008);
  U.end(false,o.tx??0.64,o.ty??0.74,o.tw??0.56,o.th??0.26,CK.lamp,9);U.end(false,0,0.16,1.5,0.2,CK.trim,5,0.008);
}
const mirrors=(g,x,y,z)=>{for(const s of [1,-1])g.box(s*x,y,z,0.2,0.11,0.12,WHITE3,0);};
// sports: a low mid-engined wedge - short nose, cabin far forward, wide hips, glass engine cover, a wing
CARSPEC.sports={r:0.33,gap:0.055,rw:0.62,pil:[-0.42],pilTrim:1,plF:0.42,plR:0.4,
  top:[[-2.225,0.8],[-2.14,0.875],[-1.38,0.9],[-0.5,1.175],[0,1.2],[0.22,1.185],[1.08,0.75],[1.8,0.63],[2.1,0.55],[2.225,0.46]],
  belt:[[-2.225,0.76],[-2.14,0.85],[-1.38,0.87],[-0.5,0.82],[0.22,0.77],[1.08,0.72],[1.8,0.61],[2.1,0.53],[2.225,0.45]],
  cab:[[-1.38,0],[-0.5,1],[0.22,1],[1.08,0]],
  hw:[[-2.225,0.82],[-2.1,0.94],[-1.8,0.995],[-1.4,1],[-0.4,0.96],[0.5,0.945],[1.4,0.985],[1.9,0.95],[2.1,0.87],[2.225,0.7]],
  bot:[[-2.225,0.36],[-2.02,0.26],[-1.85,0.17],[1.85,0.15],[2.05,0.17],[2.225,0.25]],
  lamps:[[1.82,2.2,5,6,7]],
  extra(g,S,U){
    mirrors(g,0.93,0.9,0.86);
    for(const s of [1,-1]){g.box(s*0.62,1.0,-2.0,0.07,0.2,0.2,CK.trim,5);                                // wing posts
      g.box(s*0.975,0.5,-0.7,0.05,0.17,0.38,CK.trim,5);                                                  // side intakes
      g.box(s*0.4,0.69,-2.232,0.74,0.055,0.03,CK.lamp,s>0?9:10);                                         // tail lamp bars
      g.box(s*0.36,0.42,-2.24,0.15,0.09,0.07,CK.chrome,6);}                                              // tail pipes
    g.box(0,1.11,-2.04,1.84,0.035,0.34,WHITE3,0,0,0.1);                                                   // wing
    g.box(0,0.34,2.235,1.1,0.13,0.03,CK.trim,5);g.box(0,0.24,2.2,1.5,0.03,0.16,CK.trim,5);                 // intake, splitter
    g.box(0,0.53,-2.228,1.5,0.3,0.02,CK.trim,5);g.box(0,0.38,-2.2,1.2,0.06,0.12,CK.trim,5);                // rear panel, diffuser
  }};
// saloon: three boxes - bonnet, cabin, boot (also the taxi; stretched a little it is the police car)
CARSPEC.sedan={r:0.33,rw:0.74,pil:[-0.28],pilTrim:1,
  top:[[-2.3,0.84],[-2.2,0.985],[-1.5,1.0],[-0.82,1.42],[0,1.45],[0.36,1.43],[1.18,0.99],[1.9,0.92],[2.18,0.85],[2.3,0.73]],
  belt:[[-2.3,0.8],[-2.2,0.94],[-1.5,0.96],[-0.82,0.955],[0.36,0.94],[1.18,0.94],[1.9,0.88],[2.18,0.81],[2.3,0.69]],
  cab:[[-1.5,0],[-0.82,1],[0.36,1],[1.18,0]],
  hw:[[-2.3,0.8],[-2.18,0.93],[-1.8,0.985],[-1,1],[1,1],[1.8,0.985],[2.15,0.93],[2.3,0.78]],
  bot:[[-2.3,0.42],[-2.12,0.3],[-1.92,0.22],[1.92,0.22],[2.12,0.28],[2.3,0.4]],
  lamps:[[2.15,2.3,5,5,7],[-2.3,-2.18,5,5,9]],
  extra(g,S,U){plainEnds(g,U);mirrors(g,S.w*0.5-0.03,1.02*S.h/1.45,1.1*S.l/4.6);}};
// hatchback: short nose, upright tail
CARSPEC.compact={r:0.31,rw:0.76,pil:[-0.42],pilTrim:1,
  top:[[-1.95,0.95],[-1.9,1.06],[-1.58,1.43],[-0.2,1.5],[0.26,1.47],[0.98,1.0],[1.58,0.93],[1.85,0.84],[1.95,0.72]],
  belt:[[-1.95,0.9],[-1.9,0.99],[-1.58,0.99],[0.26,0.96],[0.98,0.96],[1.58,0.89],[1.85,0.8],[1.95,0.68]],
  cab:[[-1.9,0],[-1.58,1],[0.26,1],[0.98,0]],
  hw:[[-1.95,0.84],[-1.85,0.95],[-1.5,0.99],[-0.8,1],[0.9,1],[1.5,0.985],[1.82,0.92],[1.95,0.78]],
  bot:[[-1.95,0.4],[-1.8,0.28],[-1.62,0.22],[1.62,0.22],[1.8,0.28],[1.95,0.4]],
  lamps:[[1.82,1.95,5,5,7],[-1.95,-1.85,5,5,9]],
  extra(g,S,U){plainEnds(g,U,{hw:0.46,gw:0.5});mirrors(g,0.87,1.04,0.9);}};
// suv: tall two-box, big wheels, roof rails
CARSPEC.suv={r:0.38,gap:0.07,rw:0.8,pil:[-0.25,-1.35],pilTrim:1,
  top:[[-2.4,1.02],[-2.35,1.2],[-2.12,1.79],[-0.5,1.85],[0.52,1.82],[1.28,1.24],[2,1.15],[2.3,1.03],[2.4,0.88]],
  belt:[[-2.4,0.98],[-2.35,1.16],[-2.12,1.2],[0.52,1.18],[1.28,1.18],[2,1.1],[2.3,0.99],[2.4,0.84]],
  cab:[[-2.35,0],[-2.12,1],[0.52,1],[1.28,0]],
  hw:[[-2.4,0.86],[-2.3,0.95],[-1.9,0.99],[-1,1],[1.2,1],[1.9,0.99],[2.25,0.94],[2.4,0.8]],
  bot:[[-2.4,0.54],[-2.22,0.4],[-2.02,0.3],[2.02,0.3],[2.22,0.38],[2.4,0.52]],
  lamps:[[2.25,2.4,5,5,7],[-2.4,-2.3,5,5,9]],
  extra(g,S,U){plainEnds(g,U,{hy:0.74,gy:0.74,gw:0.7,gh:0.3,ty:0.78,th:0.22,tw:0.4,tx:0.72});mirrors(g,1.0,1.28,1.2);
    for(const s of [1,-1])g.box(s*0.66,1.88,-0.8,0.05,0.05,2.3,CK.trim,5);}};
// muscle car: long bonnet with a scoop, short deck, fastback, fat rear tyres; stripes in the variants muscle_w / muscle_k
function muscleSpec(stripe){return {r:0.34,rw:0.72,twr:0.38,
  top:[[-2.45,0.84],[-2.37,0.95],[-1.95,0.98],[-0.72,1.28],[-0.15,1.3],[0.12,1.29],[0.88,0.96],[1.9,0.91],[2.3,0.87],[2.45,0.76]],
  belt:[[-2.45,0.8],[-2.37,0.91],[-1.95,0.945],[-0.72,0.94],[0.12,0.93],[0.88,0.92],[1.9,0.88],[2.3,0.84],[2.45,0.72]],
  cab:[[-1.95,0],[-0.72,1],[0.12,1],[0.88,0]],
  hw:[[-2.45,0.87],[-2.35,0.96],[-1.9,1],[-0.8,0.98],[0.8,0.97],[1.7,0.99],[2.3,0.96],[2.45,0.85]],
  bot:[[-2.45,0.42],[-2.26,0.3],[-2.06,0.22],[2.06,0.22],[2.26,0.3],[2.45,0.42]],
  extra(g,S,U){
    U.end(true,0.7,0.62,0.36,0.34,CK.lamp,7);U.end(true,0,0.62,1.0,0.36,CK.trim,5,0.008);U.end(true,0,0.14,1.5,0.2,CK.chrome,6,0.02,0.06);
    U.end(false,0.58,0.72,0.7,0.2,CK.lamp,9);U.end(false,0,0.14,1.6,0.2,CK.chrome,6,0.02,0.06);
    mirrors(g,0.96,1.0,0.8);
    g.box(0,0.985,1.55,0.56,0.1,0.8,WHITE3,0);g.box(0,0.99,1.955,0.5,0.07,0.02,CK.trim,5);                 // bonnet scoop
    g.box(0,1.0,-2.36,1.76,0.05,0.2,WHITE3,0,0,-0.25);                                                    // ducktail
    for(const s of [1,-1])g.box(s*0.52,0.33,-2.47,0.1,0.09,0.2,CK.chrome,6);                             // twin pipes
    if(stripe)for(const s of [1,-1]){U.strip(0.07,0.27,0.9,2.44,s,stripe);U.strip(0.07,0.27,-0.72,0.12,s,stripe);U.strip(0.07,0.27,-2.44,-1.96,s,stripe);}
  }};}
CARSPEC.muscle=muscleSpec(null);CARSPEC.muscle_w=muscleSpec([0.95,0.95,0.93]);CARSPEC.muscle_k=muscleSpec([0.07,0.07,0.075]);
// pickup: the cab and the nose; the open bed behind it is built of boxes (32_models_plus.js)
CARSPEC.pickup={r:0.37,gap:0.07,rw:0.8,pilTrim:1,noRear:1,wxr:0.87,
  top:[[-0.79,1.86],[0.2,1.9],[0.56,1.87],[1.22,1.3],[2.1,1.21],[2.5,1.1],[2.65,0.92]],
  belt:[[-0.79,1.2],[0.56,1.2],[1.22,1.2],[2.1,1.15],[2.5,1.05],[2.65,0.88]],
  cab:[[-0.79,1],[0.56,1],[1.22,0]],
  hw:[[-0.79,1],[1.5,1],[2.2,0.99],[2.5,0.95],[2.65,0.84]],
  bot:[[-0.79,0.44],[2.3,0.44],[2.5,0.5],[2.65,0.62]],
  lamps:[[2.5,2.65,5,5,7]],
  extra(g,S,U){U.end(true,0.68,0.7,0.44,0.3,CK.lamp,7);U.end(true,0,0.66,0.8,0.42,CK.trim,5,0.008);U.end(true,0,0.12,1.7,0.22,CK.steel,5,0.03,0.08);
    mirrors(g,1.02,1.32,1.12);g.box(0,1.55,-0.795,1.2,0.42,0.02,CK.cabin,2);
    for(const s of [1,-1])g.box(s*0.86,0.98,-2.655,0.16,0.3,0.03,CK.lamp,s>0?9:10);}};
// van: one box with a short nose, windows along the side
CARSPEC.van={r:0.34,rw:0.84,pil:[0.7,-0.5,-1.6],pilTrim:1,
  top:[[-2.55,1.5],[-2.5,2.2],[-2.3,2.3],[1.3,2.3],[1.62,2.24],[2.22,1.42],[2.45,1.28],[2.55,1.05]],
  belt:[[-2.55,1.25],[-2.5,1.32],[1.62,1.32],[2.22,1.36],[2.45,1.24],[2.55,1.0]],
  cab:[[-2.5,0],[-2.3,1],[1.62,1],[2.22,0]],
  hw:[[-2.55,0.9],[-2.45,0.97],[-2,1],[2,1],[2.4,0.96],[2.55,0.84]],
  bot:[[-2.55,0.5],[-2.35,0.36],[-2.15,0.3],[2.15,0.3],[2.35,0.36],[2.55,0.5]],
  lamps:[[2.4,2.55,5,5,7],[-2.55,-2.45,4,5,9]],
  extra(g,S,U){U.end(true,0.68,0.62,0.4,0.24,CK.lamp,7);U.end(true,0,0.62,0.7,0.2,CK.trim,5,0.008);U.end(true,0,0.16,1.5,0.26,CK.trim,5,0.008);
    U.end(false,0.8,0.5,0.2,0.4,CK.lamp,9);U.end(false,0,0.1,1.6,0.18,CK.trim,5,0.008);mirrors(g,1.07,1.5,1.9);}};
// armoured truck: a strongbox on wheels - slit windows, a yellow band, a roof hatch
CARSPEC.armored={r:0.45,gap:0.08,rw:0.9,glassZ:[1.55,2.25],noRear:1,
  top:[[-3.1,1.3],[-3.05,2.6],[-2.9,2.7],[1.85,2.7],[2.1,2.64],[2.5,1.75],[2.95,1.6],[3.1,1.3]],
  belt:[[-3.1,1.25],[-3.05,1.9],[2.1,1.9],[2.5,1.7],[2.95,1.55],[3.1,1.25]],
  cab:[[-3.05,0],[-2.9,1],[2.1,1],[2.5,0]],
  hw:[[-3.1,0.94],[-3,0.99],[2.6,1],[2.95,0.97],[3.1,0.88]],
  bot:[[-3.1,0.62],[-2.9,0.46],[2.75,0.46],[2.95,0.52],[3.1,0.66]],
  lamps:[[2.95,3.1,5,5,7],[-3.1,-3,4,5,9]],
  paint:(zm,j)=>j===4&&zm>-2.9&&zm<2.4?[16,[0.85,0.69,0.23]]:null,
  extra(g,S,U){U.end(true,0.7,0.62,0.36,0.26,CK.lamp,7);U.end(true,0,0.6,0.8,0.3,CK.trim,5,0.008);U.end(true,0,0.12,1.8,0.24,CK.steel,5,0.03,0.1);
    U.end(false,0.82,0.3,0.16,0.3,CK.lamp,9);U.end(false,0,0.08,1.8,0.16,CK.steel,5,0.03,0.1);mirrors(g,1.26,2.0,2.2);
    g.box(0,2.74,-0.4,1.2,0.1,1.6,CK.steel,5);g.box(0,2.2,-3.105,0.7,0.6,0.02,CK.steel,5);}};
// lorry: cab in front, a white box behind on a dark chassis
CARSPEC.truck={r:0.45,gap:0.08,rw:0.86,noRear:1,endCol:[null,[5,CK.trim]],
  top:[[1.5,2.5],[2.5,2.55],[2.85,2.5],[3.45,1.7],[3.6,1.55],[3.7,1.2]],
  belt:[[1.5,1.62],[2.85,1.62],[3.45,1.62],[3.6,1.5],[3.7,1.15]],
  cab:[[1.5,1],[2.85,1],[3.45,0]],
  hw:[[1.5,0.99],[3.3,0.99],[3.6,0.95],[3.7,0.86]],
  bot:[[1.5,0.62],[3.5,0.62],[3.7,0.72]],
  lamps:[[3.6,3.7,4,5,7]],
  extra(g,S,U){U.end(true,0.7,0.4,0.36,0.3,CK.lamp,7);U.end(true,0,0.44,0.86,0.4,CK.trim,5,0.008);U.end(true,0,0.06,1.8,0.2,CK.steel,5,0.03,0.1);mirrors(g,1.32,1.9,3.2);
    // the load box: sides cut into strips so that dents show; chassis rails, tanks, tail lamps
    const x=S.w*0.515,y0=0.95,y1=S.h,z0=-3.65,z1=1.42,n=10,c=[0.9,0.89,0.87];
    for(let i=0;i<n;i++){const a=lerp(z0,z1,i/n),b=lerp(z0,z1,(i+1)/n);
      for(const s of [1,-1])g.faceD([[s*x,y0,a],[s*x,y1,a],[s*x,y1,b],[s*x,y0,b]],[s,0,0],c,16);
      g.faceD([[-x,y1,a],[x,y1,a],[x,y1,b],[-x,y1,b]],[0,1,0],c,16);g.faceD([[-x,y0,a],[x,y0,a],[x,y0,b],[-x,y0,b]],[0,-1,0],CK.under,13);}
    g.faceD([[-x,y0,z0],[x,y0,z0],[x,y1,z0],[-x,y1,z0]],[0,0,-1],c,16);g.faceD([[-x,y0,z1],[x,y0,z1],[x,y1,z1],[-x,y1,z1]],[0,0,1],c,16);
    g.box(0,0.72,-1.1,1.0,0.3,5.1,CK.under,13);for(const s of [1,-1]){g.box(s*0.95,0.62,0.4,0.5,0.5,1.0,CK.steel,5);g.box(s*0.95,0.78,-3.67,0.3,0.14,0.04,CK.lamp,s>0?9:10);}
    g.box(0,0.55,-3.66,2.2,0.12,0.08,CK.steel,5);}};
// bus: a long box of windows
CARSPEC.bus={r:0.45,gap:0.08,rw:0.9,pil:[3.9,2.6,1.3,0,-1.3,-2.6,-3.9],pilTrim:1,noRear:1,
  top:[[-5.25,1.5],[-5.2,3.0],[-5,3.14],[4.7,3.14],[4.95,3.05],[5.2,1.5],[5.25,1.2]],
  belt:[[-5.25,1.45],[-5.2,1.55],[4.95,1.55],[5.2,1.45],[5.25,1.15]],
  cab:[[-5.2,0],[-5,1],[4.95,1],[5.2,0]],
  hw:[[-5.25,0.93],[-5.15,0.99],[5.05,0.99],[5.25,0.93]],
  bot:[[-5.25,0.6],[-5.05,0.42],[5.05,0.42],[5.25,0.56]],
  lamps:[[-5.25,-5.15,4,5,9]],
  paint:(zm,j)=>j===5&&Math.abs(zm)<5?[16,CK.white]:null,
  extra(g,S,U){U.end(true,0.74,0.3,0.3,0.14,CK.lamp,7);U.end(true,0,0.08,1.9,0.12,CK.trim,5,0.02,0.06);U.end(false,0,0.1,1.9,0.14,CK.trim,5,0.02,0.06);U.end(false,0,0.6,1.5,0.5,CK.trim,5,0.006);
    mirrors(g,1.36,2.2,5.0);g.box(0,3.17,0,2.3,0.08,9.2,CK.white,16);for(const z of [2.0,-2.6])g.box(-1.277,1.5,z,0.02,1.9,1.1,CK.trim,5);}};
function scaleSpec(B,kz,ky){const zc=a=>a.map(p=>[p[0]*kz,p[1]]),zy=a=>a.map(p=>[p[0]*kz,p[1]*ky]);
  return Object.assign({},B,{top:zy(B.top),belt:zy(B.belt),bot:zy(B.bot),cab:zc(B.cab),hw:zc(B.hw),pil:(B.pil||[]).map(z=>z*kz),lamps:(B.lamps||[]).map(L=>[L[0]*kz-0.01,L[1]*kz+0.01,L[2],L[3],L[4]])});}
// police car: the saloon a little longer and taller, dark bonnet and boot, a blue band along the doors
{const POLD=[0.1,0.105,0.12],POLBL=[0.11,0.36,0.82];
 CARSPEC.police=Object.assign(scaleSpec(CARSPEC.sedan,4.8/4.6,1.5/1.45),{
  paint:(zm,j)=>j===4&&Math.abs(zm)<1.75?[16,POLBL]:null,
  extra(g,S,U){plainEnds(g,U);mirrors(g,S.w*0.5-0.03,1.02*S.h/1.45,1.1*S.l/4.6);U.end(true,0,0.2,1.5,0.3,CK.trim,5,0.05,0.1);
    for(const s of [1,-1]){U.strip(0,0.5,U.cz1+0.86,U.zF-0.02,s,POLD);U.strip(0.5,0.8,U.cz1+0.86,U.zF-0.14,s,POLD);U.strip(0,0.5,U.zR+0.1,U.cz0-0.7,s,POLD);U.strip(0.5,0.8,U.zR+0.12,U.cz0-0.7,s,POLD);}}});}
const CARM={};
for(const k in CARSPEC){const m=MODELS[k.split('_')[0]],wz=m.l/2-(m.l>8?1.6:m.l>6?1.15:0.8),S=Object.assign({w:m.w,h:m.h,l:m.l,wzs:m.l>6?[wz,-wz,-wz+1.35]:[wz,-wz]},CARSPEC[k]);
  CARM[k]=meshBatch(carGeo(S).mesh(S.crease??40,[m.w,m.h,m.l]),k==='sedan'?110:k==='bus'||k==='truck'||k==='armored'?24:60);CARM[k].S=S;}
CARM.taxi=CARM.sedan;
// damage, lamps and glass of a car, packed into the three spare instance values of its body (unpacked in the shaders of 10_gl.js)
const CBITS=[0,0,0];
function carBits(c,dm,headOn,braking,rev){
  const q=v=>Math.min(31,Math.round(v*22)),dead=c.dead;let p1=0,p2=0,p3=0,fl=0;
  if(dm){p1=q(dm.f)|q(dm.r)<<5|q(dm.L)<<10|q(dm.R)<<15;
    p2=Math.round(clamp(dm.zL/c.m.l+0.5,0,1)*63)|Math.round(clamp(dm.zR/c.m.l+0.5,0,1)*63)<<6;
    fl=(dm.h0?1:0)|(dm.h1?2:0)|(dm.t0?4:0)|(dm.t1?8:0);p3=dm.g0|dm.g1<<2|dm.g2<<4|dm.g3<<6;}
  if(headOn)fl|=16;if(braking)fl|=32;if(rev)fl|=64;if(dead){fl|=128;p3=170;}
  CBITS[0]=p1;CBITS[1]=p2+fl*4096;CBITS[2]=p3;return CBITS;
}
HOOKS.ib.CARM=CARM;HOOKS.ib.CARSPEC=CARSPEC;HOOKS.ib.carMeshMs=performance.now()-CARMESH_T0;   // how long building the meshes took at start-up
