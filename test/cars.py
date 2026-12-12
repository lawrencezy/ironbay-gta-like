# Cars: every model in a showroom (with the pickup, muscle car and e-scooter); damage from real crashes (crumpled front, dented
# side, broken lamps, cracked / missing glass, hanging / lost bumper) and the garage repair; traffic pulling over for a siren,
# waiting for a person on the road, honking at and passing the player's stopped car; the gearbox; the muscle car's power oversteer.
# Usage: python3 cars.py   (screenshots in test/out/cars_*.png; exits 1 on a failed check or a page error)
import sys, math
from ib import Game, OUT
g = Game()
g.start()
fails = []
def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what)
    if not ok: fails.append(what)
g.js("""()=>{const I=__ib;I.G.hour=11;I.G.cloud=0.2;I.G.weather=0;I.G.wet=0;I.G.weatherT=1e9;I.Q().traffic=0;I.Q().peds=0;I.setCallWait(1e9);
 I.DLG.q.length=0;I.DLG.cur=null;for(let i=I.cars.length-1;i>=0;i--)I.cars.splice(i,1);I.peds.length=0;}""")
def view(name, x, y, z, tx, ty, tz, fov=0.9):
    g.js("([x,y,z,tx,ty,tz,f])=>{const c=__ib.cam;Object.assign(c,{x,y,z,tx,ty,tz,fov:f});__ib.render(1/30);}", [x, y, z, tx, ty, tz, fov])
    g.p.screenshot(path=str(OUT / (name + '.png')))
def clear():
    g.js("()=>{const I=__ib;if(I.player.car)I.exitCar(true);for(let i=I.cars.length-1;i>=0;i--)I.cars.splice(i,1);I.peds.length=0;I.DEBRIS.length=0;}")
def steps(sec, dt=1/60):
    g.js("([s,dt])=>{for(let i=0;i<Math.round(s/dt);i++)__ib.tick(dt);}", [sec, dt])

# ---- 1) showroom: every model in a row, then the three new ones up close ----
print('showroom')
g.js("""()=>{const I=__ib;const ms=['compact','sedan','suv','sports','taxi','police','van','truck','bus','armored','moto','pickup','muscle','scooter'];
 const z0=5*56+0.5;let x=2*56+16;
 for(const m of ms){const c=new I.Car(m,x,z0,Math.PI/2+0.5,'parked');I.cars.push(c);x+=I.MODELS[m].l+2.4;}
 I.player.x=2*56+10;I.player.z=z0+6;}""")
view('cars_a', 2*56+14, 3.2, 5*56-9, 2*56+26, 0.8, 5*56, 0.8)
view('cars_b', 2*56+38, 3.2, 5*56-9, 2*56+50, 0.8, 5*56, 0.8)
view('cars_c', 2*56+64, 3.6, 5*56-10, 2*56+78, 0.8, 5*56, 0.8)
view('cars_top', 2*56+40, 40, 5*56-30, 2*56+40, 0, 5*56, 1.0)
clear()
X0, Z0 = 6*56+20, 5*56+1.0   # a quiet stretch of road for the rest
H = 2.55                       # nosed toward the camera
def local(x, z, h, lx, lz): return x + lx * math.cos(h) + lz * math.sin(h), z - lx * math.sin(h) + lz * math.cos(h)
def look(name, x, z, h, lx, lz, y, ty=0.7, fov=0.8):
    cx, cz = local(x, z, h, lx, lz); view(name, cx, y, cz, x, ty, z, fov)
g.js("""([x0,z0,h])=>{const I=__ib;const ms=[['pickup',0],['muscle',6.5],['scooter',12.4]];
 for(const [m,o] of ms){const c=new I.Car(m,x0+o,z0,h,'parked');c.driver=true;I.cars.push(c);if(m==='pickup')c.cargo=1;if(m==='scooter'){c.box=null;c.basket=true;}}
 I.player.x=x0-6;I.player.z=z0+12;}""", [X0, Z0, H])
g.adv(0.05)
view('cars_new', X0 + 4, 3.0, Z0 - 11.5, X0 + 6.5, 0.7, Z0, 0.78)
look('cars_new_pickup', X0, Z0, H, -3.0, 5.2, 2.3)
look('cars_new_muscle', X0 + 6.5, Z0, H, 2.6, 4.8, 1.9, 0.6)
look('cars_new_muscle_rear', X0 + 6.5, Z0, H, -2.4, -4.8, 1.9, 0.6)
look('cars_new_scooter', X0 + 12.4, Z0, H, 1.9, 2.6, 1.6, 0.8)
g.js("()=>{const c=__ib.cars[2];c.box=[0.96,0.77,0.09];c.basket=false;}")
look('cars_new_scooter_box', X0 + 12.4, Z0, H, -1.6, -2.6, 1.7, 0.9)
for k in range(5):
    g.js("(k)=>{__ib.cars[0].cargo=k;}", k)
    look('cars_pickup_load%d' % k, X0, Z0, H, -2.2, -5.2, 4.0, 0.6)
clear()
# a hanging front bumper and a broken head lamp, then the same at night: the broken lamp stays dark, no beam from it
g.js("""([x0,z0,h])=>{const I=__ib;
 const a=new I.Car('sedan',x0,z0,h,'parked');a.col=[0.85,0.85,0.82];a.driver=true;I.cars.push(a);
 const b=new I.Car('sedan',x0+4.2,z0,h,'parked');b.col=[0.85,0.85,0.82];b.driver=true;I.cars.push(b);
 const fx=Math.sin(h),fz=Math.cos(h),L=a.m.l/2;I.carDent(a,13,a.x+0.75*fz+L*fx,a.z-0.75*fx+L*fz);a.hp=80;}""", [X0, Z0, H])
st = g.js("()=>{const d=__ib.cars[0].dm;return {f:+d.f.toFixed(2),bump:d.bf,side:d.sf,lamps:[d.h0,d.h1]}}")
print('   corner knock (13 hp):', st)
check(st['bump'] == 1 and st['lamps'][0] == 1, 'a corner knock leaves the bumper hanging and breaks the lamp on that side')
look('cars_bumper_hanging', X0, Z0, H, 1.2, 4.6, 1.2, 0.45)
g.js("()=>{__ib.G.hour=22.5;}")
view('cars_night_lamps', X0 + 2.1 + math.sin(H) * 12, 2.4, Z0 + math.cos(H) * 12, X0 + 2.1, 0.5, Z0, 0.85)
g.js("()=>{__ib.G.hour=11;}")
clear()

# ---- 2) damage from real crashes (carPair -> onImpact -> carDent), then the garage repair ----
print('crashes')
# a sedan driven into the side of a parked armoured truck at 60 km/h; an SUV into the left side of a parked sedan at 50 km/h
g.js("""([x0,z0])=>{const I=__ib;
 const wall=new I.Car('armored',x0+14,z0,0,'parked');I.cars.push(wall);
 const a=new I.Car('sedan',x0,z0,Math.PI/2,'parked');a.col=[0.12,0.3,0.6];I.cars.push(a);I.player.x=a.x;I.player.z=a.z+3;I.enterCar(a);a.vx=16.7;
 const b=new I.Car('sedan',x0+30,z0+0.5,Math.PI/2,'parked');b.col=[0.75,0.72,0.66];I.cars.push(b);
 const s=new I.Car('suv',x0+30.4,z0-8,0,'dyn');s.driver=true;s.vz=16;s.exitT=99;I.cars.push(s);
 window.__crash={a,b,s,wall};}""", [X0, Z0])
steps(2.0)
st = g.js("""()=>{const {a,b,s,wall}=window.__crash,f=c=>c.dm?{f:+c.dm.f.toFixed(2),r:+c.dm.r.toFixed(2),L:+c.dm.L.toFixed(2),R:+c.dm.R.toFixed(2),lamps:[c.dm.h0,c.dm.h1,c.dm.t0,c.dm.t1],bump:[c.dm.bf,c.dm.bb],glass:[c.dm.g0,c.dm.g1,c.dm.g2,c.dm.g3],hp:Math.round(c.hp)}:null;
  return {sedanFront:f(a),truckSide:f(wall),sedanSide:f(b),suv:f(s)}}""")
for k, v in st.items(): print('  ', k, v)
check(st['sedanFront'] and st['sedanFront']['f'] > 0.25 and sum(st['sedanFront']['lamps'][:2]) == 2, 'head-on at 60 km/h crumples the front and breaks both head lamps')
check(st['sedanSide'] and max(st['sedanSide']['L'], st['sedanSide']['R']) > 0.2, 'side impact at 50 km/h dents the side')
g.js("()=>{const I=__ib;I.exitCar(true);I.player.x+=0;}")
a = g.js("()=>{const a=window.__crash.a;return [a.x,a.z,a.h]}")
fx, fz = math.sin(a[2]), math.cos(a[2])
view('cars_crash_front', a[0] + fx * 5.2 - fz * 2.8, 1.9, a[1] + fz * 5.2 + fx * 2.8, a[0], 0.65, a[1], 0.8)
b = g.js("()=>{const b=window.__crash.b;return [b.x,b.z,b.h,b.dm&&b.dm.L>=b.dm.R?1:-1]}")
fx, fz = math.sin(b[2]), math.cos(b[2]); s = b[3]   # look at the dented side (local +x is the car's left)
view('cars_crash_side', b[0] + s * fz * 5.6 + fx * 1.0, 1.7, b[1] - s * fx * 5.6 + fz * 1.0, b[0], 0.75, b[1], 0.8)
# keep ramming the sedan's nose into the truck: the bumper hangs, then comes off; the windscreen goes
for i in range(3):
    g.js("""()=>{const {a,wall}=window.__crash,I=__ib;const dx=wall.x-a.x,dz=wall.z-a.z,d=Math.hypot(dx,dz);a.h=Math.atan2(dx,dz);a.x=wall.x-dx/d*7;a.z=wall.z-dz/d*7;a.vx=dx/d*12;a.vz=dz/d*12;a.yr=0;a.av=0;a.mode='dyn';a.driver=false;wall.vx=wall.vz=0;}""")
    steps(1.0)
st2 = g.js("()=>{const a=window.__crash.a;return {f:+a.dm.f.toFixed(2),bump:a.dm.bf,glass:a.dm.g0,debris:__ib.DEBRIS.length,hp:Math.round(a.hp)}}")
print('   after three more hits:', st2)
check(st2['bump'] >= 1 and st2['glass'] >= 1, 'repeated hits leave the bumper hanging or gone and the windscreen cracked')
a = g.js("()=>{const I=__ib,{a,wall}=window.__crash;I.cars.splice(I.cars.indexOf(wall),1);a.vx=a.vz=0;return [a.x,a.z,a.h]}")
look('cars_crash_front2', a[0], a[1], a[2], 2.4, 4.6, 1.9, 0.6)
# bullets: holes and a broken side window
g.js("()=>{const {b}=window.__crash;for(let i=0;i<5;i++){b.hp-=6;__ib.tick(1/60);}}")
print('   shot sedan:', g.js("()=>{const b=window.__crash.b;return {holes:b.dm.nh,glass:[b.dm.g0,b.dm.g1,b.dm.g2,b.dm.g3]}}"))
# repair at the garage (fix in the shop restores hp; the damage goes with it)
g.js("""()=>{const I=__ib,a=window.__crash.a;a.mode='parked';a.vx=a.vz=0;I.G.money=5000;I.player.x=a.x;I.player.z=a.z+3;I.enterCar(a);I.openShop(I.REPAIRS[0]);}""")
g.p.click('#shopFix'); g.js("()=>__ib.closeShop()"); steps(0.1)
rep = g.js("()=>{const a=window.__crash.a;return {hp:Math.round(a.hp),dm:a.dm}}")
check(rep['dm'] is None and rep['hp'] == 100, 'garage repair restores the hp and removes every dent, lamp, glass and bumper damage')
g.js("()=>{__ib.exitCar(true)}")
a = g.js("()=>{const a=window.__crash.a;return [a.x,a.z,a.h]}")
look('cars_repaired', a[0], a[1], a[2], 2.4, 4.6, 1.9, 0.6)
clear()

# ---- 3) traffic: pull over for a siren, wait for a person on the road, honk at and pass the player's stopped car ----
print('traffic')
K, Mm = 6, 5   # the eastbound lane of the road z = 5*56 between nodes (6,5) and (7,5)
g.js("""([k,m])=>{const I=__ib;window.__tr=[];
 for(const s of [26,15,4]){const c=new I.Car('sedan',0,0,0,'traffic');c.cruise=8;I.trafficInit(c,k,m,0,s);c.v=8;I.cars.push(c);window.__tr.push(c);}
 const p=new I.Car('police',0,0,Math.PI/2,'parked');p.driver=true;p.siren=true;p.x=k*56-52;p.z=m*56+0.6;I.cars.push(p);window.__pol=p;
 I.player.x=k*56+20;I.player.z=m*56+16;}""", [K, Mm])
rows = []
for i in range(46):
    r = g.js("""()=>{const I=__ib,p=window.__pol;for(let j=0;j<6;j++){p.x+=22/60;p.vx=22;p.vz=0;p.h=Math.PI/2;I.tick(1/60);}
      return {px:p.x,cars:window.__tr.map(c=>({x:c.x,lat:c.lat,v:c.v,pull:c.pullT>0}))}}""")
    rows.append(r)
    if i == 15: view('cars_pullover', r['px'] - 9, 10, Mm * 56 - 1, r['px'] + 28, 0, Mm * 56 + 3, 0.85)
def at(i): return ' | '.join('lat %+.1f v %4.1f' % (c['lat'], c['v']) for c in rows[i]['cars'])
print('   police with siren closing at 79 km/h on the road centre; three cars in the lane (offset from lane centre, speed m/s):')
for i in (0, 10, 18, 26, 34, 45): print('   t=%.1fs police x-car0 x = %+5.1f m : %s' % (i * 0.1 + 0.1, rows[i]['px'] - rows[i]['cars'][0]['x'], at(i)))
maxlat = max(max(c['lat'] for c in r['cars']) for r in rows); minv = min(min(c['v'] for c in r['cars']) for r in rows[5:30])
check(maxlat > 1.6 and minv < 4.5, 'cars pull over to the kerb (%.1f m) and slow (%.1f m/s) for the siren' % (maxlat, minv))
steps(4.0)
back = g.js("()=>window.__tr.map(c=>+c.lat.toFixed(2))")
print('   4 s after it passed, offsets:', back)
check(all(abs(x) < 0.4 for x in back), 'they move back into the lane once it has gone by')
clear()
# a person standing in the lane: the car stops short and waits, nobody is knocked down
g.js("""([k,m])=>{const I=__ib;const c=new I.Car('sedan',0,0,0,'traffic');c.cruise=12;I.trafficInit(c,k,m,0,2);c.v=12;I.cars.push(c);window.__c=c;
  const fx=Math.sin(c.h),fz=Math.cos(c.h),p=I.addPed(c.x+fx*30,c.z+fz*30);p.state='idle';p.t=1e9;window.__p=p;I.player.x=c.x+12;I.player.z=c.z+12;}""", [K, Mm])
mind = 1e9
for i in range(30):
    r = g.js("()=>{for(let j=0;j<6;j++)__ib.tick(1/60);const c=window.__c,p=window.__p;return {d:Math.hypot(p.x-c.x,p.z-c.z)-c.m.l/2,v:c.v,st:p.state}}")
    mind = min(mind, r['d'])
print('   person on the road: closest bumper gap %.1f m, car speed now %.1f, person %s' % (mind, r['v'], r['st']))
check(mind > 1.0 and r['st'] == 'idle', 'traffic stops short of a person standing in the lane')
clear()
# the player's car stopped in the lane: honks within a few seconds, then pulls out and passes when the other half is clear
g.js("""([k,m])=>{const I=__ib;const pc=new I.Car('sports',k*56+26,m*56+3,Math.PI/2,'parked');I.cars.push(pc);I.player.x=pc.x;I.player.z=pc.z+2;I.enterCar(pc);
  const c=new I.Car('sedan',0,0,0,'traffic');c.cruise=10;I.trafficInit(c,k,m,0,1);c.v=10;I.cars.push(c);window.__c=c;window.__pc=pc;}""", [K, Mm])
trace = []
for i in range(120):
    r = g.js("()=>{for(let j=0;j<6;j++)__ib.tick(1/60);const c=window.__c,pc=window.__pc;return {rel:(c.x-pc.x),lat:c.lat,v:c.v,honks:c.honks||0,blocked:c.blocked}}")
    trace.append(r)
first_honk = next((i * 0.1 for i, r in enumerate(trace) if r['honks'] > 0), None)
passed = next((i * 0.1 for i, r in enumerate(trace) if r['rel'] > 6), None)
print('   held up by the player: first honk at %s s, honks %d, min offset %.1f m, passed at %s s, offset at the end %.1f' % (
    first_honk, trace[-1]['honks'], min(r['lat'] for r in trace), passed, trace[-1]['lat']))
check(first_honk is not None, 'a held-up car honks at the player')
check(passed is not None and abs(trace[-1]['lat']) < 0.6, 'it pulls out, passes the stopped car and gets back in lane')
clear()

# your own siren: in a police car the horn button switches it on, and the car ahead makes way for you
g.js("""([k,m])=>{const I=__ib;const p=new I.Car('police',k*56+2,m*56+3,Math.PI/2,'parked');I.cars.push(p);I.player.x=p.x;I.player.z=p.z+2;I.enterCar(p);
  const c=new I.Car('sedan',0,0,0,'traffic');c.cruise=8;I.trafficInit(c,k,m,0,16);c.v=8;I.cars.push(c);window.__c=c;I.hornPress();I.keys.KeyW=true;}""", [K, Mm])
sir = []
for i in range(25):
    sir.append(g.js("()=>{for(let j=0;j<6;j++)__ib.tick(1/60);const c=window.__c,p=__ib.player.car;if(p.x>c.x-8)__ib.keys.KeyW=false;return {siren:p.siren,lat:c.lat,v:c.v,gap:c.x-p.x}}"))
g.js("()=>{__ib.keys.KeyW=false;__ib.hornPress();}")
print('   your siren on: %s; car ahead moved over %.1f m, slowed to %.1f m/s; siren off again: %s' % (sir[0]['siren'], max(s['lat'] for s in sir), min(s['v'] for s in sir), not g.js("()=>__ib.player.car.siren")))
check(sir[0]['siren'] and max(s['lat'] for s in sir) > 1.5, 'the horn in a police car is the siren, and traffic makes way for you')
clear()

# ---- 4) gearbox (revs drop on each upshift) and the muscle car's power oversteer ----
print('engine and handling')
g.js("()=>{__ib.G.noCol=true;}")
for model in ('sedan', 'muscle', 'scooter'):
    g.js("([m,x,z])=>{const I=__ib;const c=new I.Car(m,x,z,Math.PI/2,'parked');I.cars.push(c);I.player.x=x;I.player.z=z+2;I.enterCar(c);I.keys.KeyW=true;}", [model, 2*56+10, 6*56+1.5])
    seq = []
    for i in range(70):
        seq.append(g.js("()=>{for(let j=0;j<6;j++)__ib.tick(1/60);const E=__ib.ENGST;return [E.g,+E.rpm.toFixed(2),Math.round(__ib.player.car.spd*3.6)]}"))
    g.js("()=>{__ib.keys.KeyW=false;}")
    shifts = [(seq[i - 1][1], seq[i][1], seq[i][2]) for i in range(1, len(seq)) if seq[i][0] > seq[i - 1][0]]
    print('   %-7s gears %s; upshifts (rpm before -> after @ km/h): %s' % (model, sorted(set(s[0] for s in seq)), ', '.join('%.2f->%.2f@%d' % s for s in shifts)))
    if model == 'scooter': check(not shifts, 'the e-scooter has no gears')
    else: check(len(shifts) >= 2 and all(b < a for a, b, _ in shifts), '%s shifts up and the revs drop each time' % model)
    clear()
res = {}
for model in ('sports', 'muscle'):
    g.js("([m,x,z])=>{const I=__ib;const c=new I.Car(m,x,z,Math.PI/2,'parked');I.cars.push(c);I.player.x=x;I.player.z=z+2;I.enterCar(c);c.vx=60/3.6;c.vfs=c.vx;}", [model, 2*56+10, 6*56+1.5])
    g.js("()=>{const k=__ib.keys;k.KeyW=true;k.KeyD=true;}")
    out = []
    for i in range(12): out.append(g.js("()=>{for(let j=0;j<6;j++)__ib.tick(1/60);const c=__ib.player.car;return [Math.abs(c.slip),Math.abs(c.yr),c.spd*3.6]}"))
    g.js("()=>{const k=__ib.keys;k.KeyW=false;k.KeyD=false;}")
    res[model] = (max(o[0] for o in out), max(o[1] for o in out))
    print('   %-7s full throttle + full right from 60 km/h for 1.2 s: peak slip %.1f m/s, peak yaw %.2f rad/s' % (model, res[model][0], res[model][1]))
    clear()
check(res['muscle'][0] > res['sports'][0] * 1.5 and res['muscle'][0] > 3.5, 'the muscle car steps its tail out under power, the sports car does not')
errs = g.close()
if errs: fails.append('page errors')
print('FAILED: ' + '; '.join(fails) if fails else 'all car checks passed')
sys.exit(1 if fails else 0)
