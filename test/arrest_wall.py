# One-star arrest across the construction site fence, then at its open gate.
from ib import Game

g = Game()
try:
    g.start()
    result = g.js("""() => {
      const I=__ib, p=I.player, G=I.G;
      I.setCallWait(1e9);
      G.polSpawnT=30;
      I.addHeat(1);
      const cop=I.makeShooter(408,569.2,'cop','pistol');
      function waitAt(x) {
        // North fence spans z=570..570.3. Both actors stand clear of it.
        p.x=cop.x=x;
        p.z=571.2;
        cop.z=569.2;
        for(let i=0;i<90 && G.state==='play';i++) I.tick(1/30);
        return [G.state,G.bustT>0,cop.state,Math.hypot(p.x-cop.x,p.z-cop.z)];
      }
      const wall=waitAt(408);
      return [wall,G.state==='play'?waitAt(420):null];
    }""")
finally:
    errors = g.close()
print('wall, gate:', result)
wall, gate = result
assert wall[:3] == ['play', False, 'fight'] and wall[3] < 2.6, wall
assert gate[0] == 'busted' and gate[3] < 2.6, gate
assert not any('pageerror' in e for e in errors)
