# Driving feel metrics: acceleration, top speed, braking, steering, handbrake. Prints numbers, saves a few frames.
import sys
from ib import Game
model = sys.argv[1] if len(sys.argv) > 1 else 'sports'
g = Game()
g.start()
g.js("""(model)=>{const I=__ib;I.G.hour=12;for(let i=I.cars.length-1;i>=0;i--)I.cars.splice(i,1);I.peds.length=0;
  window.__spawnOff=true;
  const c=new I.Car(model,20,6*56+1.5,Math.PI/2,'parked');I.cars.push(c);I.player.x=20;I.player.z=6*56+4;I.enterCar(c);
  I.G.heat=0;}""", model)
# keep the spawner from adding traffic: shrink quality traffic counts
g.js("()=>{const q=__ib.Q();q.traffic=0;q.peds=0;}")
def st(): return g.js("()=>{const c=__ib.player.car;return {v:c.vfs||0,spd:c.spd,x:c.x,z:c.z,h:c.h,slip:c.slip||0,yr:c.yr,cam:[__ib.cam.x,__ib.cam.y,__ib.cam.z],fov:__ib.cam.fov}}")
def hold(keys, sec, dt=1/60):
    g.js("(k)=>{for(const x of ['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft'])__ib.keys[x]=false;for(const x of k)__ib.keys[x]=true;}", keys)
    out = []
    n = int(round(sec / dt))
    for i in range(n // 6):
        g.js("(dt)=>{for(let i=0;i<6;i++)__ib.tick(dt)}", dt)
        out.append(st())
    return out
# 1) launch
tr = hold(['KeyW'], 9)
t100 = next((i * 0.1 for i, s in enumerate(tr) if s['spd'] * 3.6 >= 100), None)
print(model, '0-100 km/h: %s s' % (('%.1f' % t100) if t100 else '>9'), ' speed after 3s/6s/9s: %d / %d / %d km/h' % (tr[29]['spd'] * 3.6, tr[59]['spd'] * 3.6, tr[-1]['spd'] * 3.6))
s0 = tr[-1]
g.js("()=>__ib.render(1/60)"); g.p.screenshot(path=str(__import__('ib').OUT / ('drive_fast_%s.png' % model)))
cam = s0['cam']; import math
print('  camera behind car at speed: dist %.1f m, height %.1f m, fov %.2f' % (math.hypot(cam[0] - s0['x'], cam[2] - s0['z']), cam[1], s0['fov']))
# 2) brake from current speed
tr = hold(['KeyS'], 4)
stop = next((i for i, s in enumerate(tr) if s['spd'] < 0.5), None)
d = math.hypot(tr[stop]['x'] - s0['x'], tr[stop]['z'] - s0['z']) if stop is not None else -1
print('  braking from %d km/h: %.1f s, %.0f m' % (s0['spd'] * 3.6, (stop or 40) * 0.1, d))
# reverse
tr = hold(['KeyS'], 2)
print('  reverse after 2 s: %d km/h (v=%.1f)' % (tr[-1]['spd'] * 3.6, tr[-1]['v']))
# 3) steering at several speeds, no gas, with static collisions off (open space)
import math
g.js("()=>{__ib.G.noCol=true}")
def reset(speed_kmh):
    g.js("(v)=>{const c=__ib.player.car;c.x=20;c.z=6*56+1.5;c.h=Math.PI/2;c.vx=v/3.6;c.vz=0;c.yr=0;c.av=0;c.vfs=v/3.6;c.steer=0;c.slip=0;}", speed_kmh)
def t90(tr):
    for i, s in enumerate(tr):
        if abs(s['h'] - math.pi / 2) >= math.pi / 2: return (i + 1) * 0.1
    return None
for v in (30, 60, 100, 150):
    reset(v); tr = hold(['KeyD'], 4)
    k = t90(tr); s = tr[min(len(tr) - 1, 9)]
    print('  steer at %3d km/h (no gas): 90 deg in %s s, at 1 s: speed %3d yaw %.2f rad/s radius %.0f m slip %.1f' % (v, ('%.1f' % k) if k else '>4', s['spd'] * 3.6, abs(s['yr']), s['spd'] / max(1e-3, abs(s['yr'])), s['slip']))
for v in (60, 100):
    reset(v); tr = hold(['KeyD', 'Space'], 0.8)
    s = tr[-1]
    print('  handbrake + D at %d km/h: after 0.8 s speed %d, heading %d deg, slip %.1f m/s' % (v, s['spd'] * 3.6, math.degrees(abs(s['h'] - math.pi / 2)), s['slip']))
    tr = hold(['KeyW'], 1.2); s = tr[-1]
    print('     then gas 1.2 s: speed %d, slip %.1f, heading %d' % (s['spd'] * 3.6, s['slip'], math.degrees(abs(s['h'] - math.pi / 2))))
g.close()
