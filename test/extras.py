# Car upgrades shop, hidden photos, punching and the map waypoint.
import sys
from ib import Game
g = Game(); g.start()
g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.G.money=9000;}")
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-9s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
# upgrades: drive the own car to the garage, buy, paint, repair
r = g.js("""()=>{const I=__ib,c=I.cars.find(o=>o.mine);I.player.x=c.x+Math.cos(c.h)*2.2;I.player.z=c.z-Math.sin(c.h)*2.2;I.enterCar(c);
  c.x=I.REPAIRS[0].x;c.z=I.REPAIRS[0].z;c.vx=c.vz=0;const a=I.contextAction();return {label:a&&a.label,max0:c.m.max,hp0:c.hpMax}}""")
g.adv(0.1)
g.js("()=>__ib.contextAction().fn()"); g.adv(0.1)
st = g.js("()=>__ib.G.state"); g.shot('x_shop')
g.js("()=>{for(const b of document.querySelectorAll('#shopList button'))b.click()}")
g.js("()=>document.getElementById('shopPaint').click()")
after = g.js("()=>{const I=__ib,c=I.player.car;return {up:I.G.up,max:c.m.max,hp:c.hpMax,money:I.G.money,col:c.col}}")
g.js("()=>document.getElementById('shopX').click()")
report('shop', r['label'] == '改装车间' and st == 'shop' and after['up']['eng'] == 1 and after['max'] > r['max0'] and after['hp'] > r['hp0'] and g.js("()=>__ib.G.state") == 'play',
       'label %s, engine %s->%.1f m/s, hp max %d->%d, money left %d' % (r['label'], r['max0'], after['max'], r['hp0'], after['hp'], after['money']))
# photos
n = g.js("()=>__ib.PHOTOS.length")
m0 = g.js("()=>__ib.G.money")
g.js("()=>{const I=__ib,q=I.PHOTOS[3],c=I.player.car;c.x=q.x+1;c.z=q.z;c.vx=c.vz=0;}"); g.adv(0.2)
got = g.js("()=>Object.keys(__ib.G.photos).length"); m1 = g.js("()=>__ib.G.money")
blocked = g.js("()=>__ib.PHOTOS.filter(q=>!isFinite(q.y)).length")
report('photos', n == 24 and got == 1 and m1 - m0 == 250 and blocked == 0, '%d placed, picked 1, +$%d' % (n, m1 - m0))
# punch a pedestrian standing in front
g.js("()=>{const I=__ib;I.exitCar(true);}"); g.adv(0.3)
pd = g.js("""()=>{const I=__ib,p=I.player,q=I.peds.find(o=>o.state==='walk')||I.peds[0];p.x=q.x+0.9;p.z=q.z+0.4;p.y=q.y;p.h=Math.atan2(q.x-p.x,q.z-p.z);p.vx=p.vz=0;I.punch();return I.peds.indexOf(q)}""")
g.adv(0.4)
down = g.js("(i)=>__ib.peds[i].state", pd)
report('punch', down in ('down', 'getup', 'flee'), 'pedestrian state after punch: %s' % down)
# waypoint from the big map
g.js("()=>__ib.openMap()"); g.p.wait_for_timeout(150)
g.js("()=>{const B=__ib.BMV,x=6*56+20,z=7*56+3;__ib.setWaypointAt(B.ox+(x-B.x0)*B.s,B.oz+(z-B.z0)*B.s)}")
wp = g.js("()=>__ib.G.wp"); g.shot('x_map_wp'); g.js("()=>__ib.closeMap()")
g.adv(0.2); g.shot('x_wp_world')
g.js("(w)=>{const p=__ib.player;p.x=w.x+3;p.z=w.z;}", wp); g.adv(0.3)
report('waypoint', wp and (abs(wp['x'] - 336) < 0.01 or abs(wp['z'] - 392) < 0.01) and g.js("()=>__ib.G.wp") is None, 'snapped to %s, cleared on arrival' % wp)
bad = g.close()
sys.exit(0 if ok and not any('pageerror' in e for e in bad) else 1)
