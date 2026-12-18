"""Drive from the safehouse alongside the parked taxi and get out."""
from ib import Game

g = Game(640, 360)
try:
    g.start()
    g.adv(9)
    keys = g.p.keyboard
    keys.press('f')
    assert g.js("()=>__ib.player.car?.mine")
    keys.down('w')
    keys.down('d')
    g.adv(0.7)
    keys.up('w')
    g.adv(1.1)
    keys.up('d')
    g.adv(1.8)
    keys.press('f')
    assert g.js("()=>!__ib.player.car")
    # A clear exit should not require a collision correction on the next frame.
    shift = g.js("""()=>{
        const p=__ib.player, x=p.x, z=p.z;
        __ib.tick(1/30);
        return Math.hypot(p.x-x,p.z-z);
    }""")
    print(f'First frame after exit: {shift:.3f} m')
    assert shift < 0.05, 'player pushed away on exit'
finally:
    errors = g.close()
assert not any('pageerror' in e for e in errors)
