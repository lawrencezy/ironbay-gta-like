// ================= rain at night: lights mirrored on the wet ground =================
// Every lamp, neon sign, tail lamp and police light near the camera gets a long soft streak on the road at the place where its
// mirror image is seen: on the line from the camera to the light, hc/(hc+h) of the way (hc, h = heights of camera and light),
// stretched toward the viewer as on rough wet asphalt. Flat glow boxes in the additive batch; nothing is drawn when it is dry or day.
HOOKS.draw.push(()=>{
  const k=G.wet*ENV.nt;if(k<0.08)return;
  const hc=Math.max(0.6,cam.y),RNG=85;
  const streak=(x,y,z,w,r,g,b)=>{const dx=x-cam.x,dz=z-cam.z,d2=dx*dx+dz*dz;if(d2>RNG*RNG||d2<6)return;
    const t=hc/(hc+y),gx=cam.x+dx*t,gz=cam.z+dz*t;if(!inView(gx,gz))return;
    const d=Math.sqrt(d2),f=k*(1-d/RNG);BG.push(gx,0.045,gz,Math.atan2(dx,dz),w,0.02,clamp(2+d*t*0.9+y*0.3,3,18),0,r*f,g*f,b*f,M.GLOW);};
  // street lamps, signs, market lanterns: the static glows that hang above the ground, up to the height of a tall sign
  for(const e of GLW){const y=e[1];if(y<0.6||y>34)continue;const s=1.05+e[5]*0.04;streak(e[0],y,e[2],clamp(Math.max(e[4],e[6])*0.3+0.5,0.8,2.4),e[8]*s,e[9]*s,e[10]*s);}
  // cars: tail lamps (brighter under braking), the red and blue of a police car
  for(const c of cars){if(c.dead||!(c.driver||c===player.car))continue;const dx=c.x-cam.x,dz=c.z-cam.z;if(dx*dx+dz*dz>3600)continue;
    const fx=Math.sin(c.h),fz=Math.cos(c.h),hl=c.m.l/2,br=c.brk||c.brake>0.1||c.hb?1.5:0.6;
    streak(c.x-fx*hl,0.7,c.z-fz*hl,c.m.w*0.8,0.9*br,0.07*br,0.05*br);
    if(c.m.police&&(c.chase||c.siren)){const f=(G.simT*7+c.flash)%2<1;streak(c.x,c.m.h+0.2,c.z,2.2,f?1.3:0.1,0.12,f?0.15:1.5);}}
});
