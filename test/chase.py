# Police chase simulation: the player's car drives itself around a loop; reports police behaviour and the escape.
import sys
from ib import Game
g = Game(); g.start()
g.js("()=>{const I=__ib;I.G.hour=14;I.setCallWait(1e9);I.DLG.q.length=0;}")
g.js("""()=>{const I=__ib;const c=I.spawnCarNear('sports',6*56+1.5,3*56,0);I.player.x=c.x+2.5;I.player.z=c.z;I.enterCar(c);
 const nodes=[[6,3],[6,6],[9,6],[9,3],[6,3]];const R=[];for(const [k,m] of nodes)R.push([k*56,m*56]);
 c.mode='ai';c.route=[];for(let r=0;r<6;r++)for(const p of R)c.route.push(p);c.wi=1;c.wr=9;c.maxV=26;c.driver=true;}""")
g.js("()=>__ib.addHeat(2.2)")
mind = 1e9; log = []
for t in range(45):
    g.adv(1.0)
    # the autopilot is rough: on about a third of the runs (v0.5.0 just the same) the car was wrecked before the minute was over
    # and the script died on a missing car. The test is about the police, so the car is kept alive.
    r = g.js("""()=>{const I=__ib,pc=I.player.car,pol=I.cars.filter(c=>c.mode==='police');if(pc.hp<60)pc.hp=60;
      const ch=pol.filter(c=>c.chase&&!c.dead);let md=1e9;for(const c of ch)md=Math.min(md,Math.hypot(c.x-pc.x,c.z-pc.z));
      return {heat:+I.G.heat.toFixed(2),lvl:I.heatLevel(),pol:pol.length,chase:ch.length,dead:pol.filter(c=>c.dead).length,md:Math.round(md),seen:+I.G.seenT.toFixed(1),ev:+I.G.evade.toFixed(2),state:I.G.state,bust:+I.G.bustT.toFixed(1),spd:Math.round(pc.spd*3.6),heli:I.HELI.on,hp:Math.round(pc.hp)}}""")
    mind = min(mind, r['md'])
    if t % 5 == 4: print(t + 1, r)
    if r['state'] != 'play': print('state', r['state']); break
print('closest police distance', mind)
# phase 2: stop the autopilot, park, and see if the police arrive and arrest
g.js("()=>{const c=__ib.player.car;c.mode='player';c.route=null;__ib.addHeat(1)}")
for t in range(25):
    g.adv(1.0)
    r = g.js("()=>({lvl:__ib.heatLevel(),bust:+__ib.G.bustT.toFixed(1),state:__ib.G.state,chase:__ib.cars.filter(c=>c.mode==='police'&&c.chase).length})")
    if t % 5 == 4: print('parked', t + 1, r)
    if r['state'] != 'play': print('state ->', r['state']); break
g.shot('chase_end')
g.close()
