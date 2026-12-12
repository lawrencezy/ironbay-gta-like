# Combat round 2: drive-by shooting, pickups, cover, the 特警 van, roadblock officers, helicopter gunfire, a 3-heat chase,
# arrests at low heat, and the in-car 射击 button on a phone. Usage: python3 combat2.py
import sys
from ib import Game
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-9s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
CLEAN = """()=>{const I=__ib;for(let i=I.cars.length-1;i>=0;i--)if(I.cars[i].mode==='police'||I.cars[i].swat)I.cars.splice(i,1);
  for(let i=I.peds.length-1;i>=0;i--)if(I.peds[i].team)I.peds.splice(i,1);I.G.heat=0;I.G.bustT=0;I.G.seenT=0;I.G.knownT=0;I.G.lastSeen=null;I.HELI.on=false;
  if(I.player.car)I.exitCar(true);I.player.hp=100;I.G.state='play';}"""
g = Game(); g.start()
g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.G.hour=13;I.giveGun('pistol',200);}")

# 1. drive-by: a police car ahead-left of the player's car, two stars; shoot from the car until it is wrecked
g.js("""()=>{const I=__ib;const c=I.spawnCarNear('sedan',224+3,180,0);I.player.x=c.x-2.5;I.player.z=c.z;I.enterCar(c);window.__my=c;
  const pc=new I.Car('police',224-3,198,Math.PI,'police');pc.chase=true;pc.unloadCd=1e9;I.cars.push(pc);window.__pc=pc;I.G.heat=2.2;I.G.seenT=0;}""")
g.adv(0.3)
n = 0
for i in range(40):
    if g.js("()=>window.__pc.dead"): break
    g.js("()=>{const I=__ib;I.player.hp=100;window.__pc.unloadCd=1e9;I.driveShoot();}"); n += 1
    if i == 2: g.shot('c2_driveby')
    g.adv(0.35)
r = g.js("()=>({dead:window.__pc.dead,heat:+__ib.G.heat.toFixed(1),shots:__ib.DB.n,side:__ib.DB.side})")
report('drivecar', r['dead'], 'police car wrecked after %d trigger pulls %s' % (n, r))
g.js(CLEAN)

# 2. drive-by at a gang member beside the car; a nearer passer-by and a gang member behind the car are never aimed at
g.js("""()=>{const I=__ib;const c=I.spawnCarNear('sedan',224+3,240,0);I.player.x=c.x-2.5;I.player.z=c.z;I.enterCar(c);
  window.__th=I.makeShooter(c.x+9,c.z+3,'thug','pistol');window.__th.alert=true;
  window.__back=I.makeShooter(c.x+1,c.z-9,'thug','pistol');window.__back.alert=false;
  const civ=I.peds.find(q=>!q.team);if(civ){civ.x=c.x+4;civ.z=c.z+4;civ.state='idle';civ.t=99;window.__civ=civ;}}""")
g.adv(0.2)
t0 = g.js("()=>{const t=__ib.driveTargets();return t&&t.ped?(t.ped===window.__th?'thug':t.ped===window.__back?'behind':'other'):null}")
n = 0
for i in range(20):
    if g.js("()=>window.__th.ko"): break
    g.js("()=>{__ib.player.hp=100;__ib.driveShoot();}"); n += 1; g.adv(0.35)
r = g.js("()=>({ko:window.__th.ko,civ:window.__civ?window.__civ.state:null,backKo:!!window.__back.ko})")
report('drivethug', t0 == 'thug' and r['ko'] and not r['backKo'] and r['civ'] != 'down', 'first target %s, gang member down after %d shots %s' % (t0, n, r))
g.js(CLEAN)

# 3. pickups: an ammunition drop walked over and one driven over, a health and an armour pickup, then their respawn timer
r = g.js("""()=>{const I=__ib,p=I.player,a=I.G.arms.pistol,out={};I.DROPS.length=0;
  const fake={x:227,z:150,gun:'pistol',team:'cop'};let tries=0;while(I.DROPS.length===0&&tries++<50)I.pickupDrop(fake);out.dropped=I.DROPS.length;
  const before=a.ammo;p.x=I.DROPS[0].x;p.z=I.DROPS[0].z;p.y=0;for(let i=0;i<5;i++)I.tick(1/30);out.walk=a.ammo-before;
  fake.z=170;tries=0;while(I.DROPS.length===0&&tries++<50)I.pickupDrop(fake);const c=I.spawnCarNear('sedan',I.DROPS[0].x,I.DROPS[0].z-1.2,0);p.x=c.x-2.5;p.z=c.z;I.enterCar(c);
  const b2=a.ammo;for(let i=0;i<5;i++)I.tick(1/30);out.drive=a.ammo-b2;I.exitCar(true);
  const hp=I.PICKS.find(o=>o.kind==='hp'),ar=I.PICKS.find(o=>o.kind==='ar');
  p.hp=30;p.x=hp.x;p.z=hp.z;for(let i=0;i<5;i++)I.tick(1/30);out.hp=Math.round(p.hp);out.hpGone=hp.at>I.G.simT;
  I.G.armor=0;p.x=ar.x;p.z=ar.z;for(let i=0;i<5;i++)I.tick(1/30);out.armor=Math.round(I.G.armor);out.respawnIn=Math.round(ar.at-I.G.simT);out.n=I.PICKS.length;return out}""")
report('pickups', r['dropped'] and r['walk'] == 12 and r['drive'] == 12 and r['hp'] >= 79 and r['hpGone'] and r['armor'] == 50 and r['respawnIn'] > 100, str(r))
g.js("()=>{const I=__ib,o=I.PICKS.find(o=>o.kind==='hp');I.player.x=o.x+8;I.player.z=o.z;I.player.y=0.2;I.cam.yaw=Math.atan2(-8,0);o.at=0;}"); g.adv(0.5); g.shot('c2_pickup')
g.js(CLEAN)

# 4. cover: three gang members near a parked car, fired at now and then: they hide behind it, peek out and are staggered when hit
#    (traffic is kept off this stretch: a car being shunted along is no cover)
g.js("""()=>{const I=__ib,p=I.player;p.x=224;p.z=300;p.y=0;p.h=0;I.cam.yaw=0;I.spawnCarNear('sedan',225,318,Math.PI/2);
  window.__g3=[];for(let i=0;i<3;i++){const t=I.makeShooter(220+i*3,324+i*1.5,'thug','pistol');t.alert=true;t.hp=500;window.__g3.push(t);}}""")
seen = {'hide': 0, 'peek': 0, 'stag': 0}
NOTRAFFIC = "()=>{const I=__ib;for(let i=I.cars.length-1;i>=0;i--){const c=I.cars[i];if((c.mode==='traffic'||c.mode==='dyn')&&Math.hypot(c.x-224,c.z-312)<70)I.cars.splice(i,1);}}"
for i in range(40):
    g.js(NOTRAFFIC)
    g.js("()=>{__ib.player.hp=100;}")
    if i % 4 == 0: g.js("()=>__ib.playerShoot()")
    g.adv(0.3)
    r = g.js("()=>window.__g3.map(q=>[q.cov?q.cov.ph:'-',q.ck||0,q.stagT>0])")
    for ph, ck, st in r:
        if ph == 'hide' and ck > 0.5: seen['hide'] += 1
        if ph == 'peek': seen['peek'] += 1
        if st: seen['stag'] += 1
    if i == 14: g.shot('c2_cover')
report('cover', seen['hide'] > 0 and seen['peek'] > 0 and seen['stag'] > 0, 'samples crouched %(hide)d, peeking %(peek)d, staggered %(stag)d' % seen)
g.js(CLEAN)

# 5. heat 5 on foot: the 特警 van arrives and unloads officers with SMGs; 6. the helicopter fires now and then
g.js("()=>{const I=__ib,p=I.player;p.x=5*56+8;p.z=4*56+8;p.y=0.15;I.G.heat=5;I.G.seenT=0;I.G.knownT=40;I.G.armor=100;}")
van = None; unloaded = None; heli0 = g.js("()=>__ib.SWAT.hf.shots"); hshot = False; t = 0
for i in range(120):
    g.js("()=>{const I=__ib;I.player.hp=100;I.G.armor=100;I.G.bustT=0;}")
    g.adv(0.5); t += 0.5
    r = g.js("""()=>{const I=__ib,p=I.player,v=I.cars.filter(c=>c.swat&&c.mode==='police');
      return {van:v.length,d:v.length?Math.round(Math.min(...v.map(c=>Math.hypot(c.x-p.x,c.z-p.z)))):null,out:I.peds.filter(q=>q.swat&&q.gun==='smg').length,
        hs:I.SWAT.hf.shots,tr:I.TRACERS.filter(x=>x.w>0.06).length,st:I.G.state}}""")
    if r['van'] and van is None: van = t; print('          van on the way at %.1fs, %s m away' % (t, r['d']))
    if r['out'] >= 3 and unloaded is None: unloaded = t; g.adv(0.8); g.shot('c2_swat')
    if r['tr'] and not hshot: hshot = True; g.shot('c2_heli')
    if unloaded and r['hs'] - heli0 >= 6 and hshot: break
report('swat', van is not None and unloaded is not None, 'van spawned at %ss, officers out at %ss' % (van, unloaded))
report('heli', r['hs'] - heli0 > 0, 'helicopter rounds fired: %d, tracer captured %s' % (r['hs'] - heli0, hshot))
g.js(CLEAN)

# 7. heat 4 in a fast car: a roadblock ahead with officers on foot behind the cars
g.js("""()=>{const I=__ib;const c=I.spawnCarNear('sports',2*56+3,1*56,0);I.player.x=c.x-2.5;I.player.z=c.z;I.enterCar(c);c.vz=22;c.vx=0;I.G.heat=4.2;I.G.seenT=0;
  I.cam.yaw=0;I.cam.dragT=0;for(let i=0;i<20;i++)I.updateCamera(0.05);I.roadblockStep();}""")
g.adv(0.2)
r = g.js("()=>{const I=__ib;const rb=I.cars.filter(c=>c.block);return {cars:rb.length,officers:I.peds.filter(q=>q.rb&&rb.includes(q.rb)).length}}")
report('roadblock', r['cars'] >= 1 and r['officers'] >= 1, str(r))
g.js(CLEAN)

# 8. a 3-heat chase for a minute: the car drives itself round a loop at ~85 km/h and never brakes for traffic, so
#    its own crashes into traffic and walls are repaired, and no roadblocks are set (it cannot steer round them; they are
#    checked above); the heat is held at three stars (its own crimes, like running people over, would raise it);
#    what the police do to it (rams, gunfire) must not wreck it
g.js("""()=>{const I=__ib;const c=I.spawnCarNear('sports',6*56+1.5,3*56,0);I.player.x=c.x+2.5;I.player.z=c.z;I.enterCar(c);window.__cc=c;
  const R=[];for(let r=0;r<8;r++)for(const [k,m] of [[6,3],[6,6],[9,6],[9,3]])R.push([k*56,m*56]);c.mode='ai';c.route=R;c.wi=1;c.wr=9;c.maxV=24;c.driver=true;
  I.G.heat=3.3;I.G.seenT=0;I.G.knownT=10;I.player.hp=100;I.G.armor=0;window.__pol=0;window.__own=0;I.setRoadblockTimer(1e9);
  window.__tick=I.tick;I.tick=function(dt){const c=window.__cc,h0=c.hp;window.__tick(dt);const d=h0-c.hp;if(d<=0||c.dead)return;
    const shot=c.byShot&&I.G.simT-c.byShot<0.05;let pol=false;for(const o of I.cars)if(o!==c&&o.mode==='police'&&Math.hypot(o.x-c.x,o.z-c.z)<7)pol=true;
    if(shot||pol)window.__pol+=d;else{window.__own+=d;c.hp+=d;}};}""")
for i in range(60):
    g.js("()=>{const I=__ib;for(let i=0;i<30;i++){I.tick(1/30);I.G.heat=Math.min(Math.max(I.G.heat,3),3.99);}}")
    r = g.js("()=>({st:__ib.G.state,hp:Math.round(__ib.player.hp),car:Math.round(window.__cc.hp),dead:window.__cc.dead,lvl:__ib.heatLevel(),police:Math.round(window.__pol),own:Math.round(window.__own)})")
    if i % 15 == 14: print('          chase %2ds %s' % (i + 1, r))
    if r['st'] != 'play' or r['dead']: break
g.js("()=>{const I=__ib;I.tick=window.__tick;I.setRoadblockTimer(15);const c=window.__cc;c.mode='player';c.route=null;}")
report('chase3', r['st'] == 'play' and not r['dead'] and r['hp'] > 0, 'after %ds: %s (police damage %d, own crashes repaired %d)' % (i + 1, r, r['police'], r['own']))
g.js(CLEAN)

# 9. one or two stars, unarmed on foot (gun owned but put away): a patrol car pulls up, the officer walks up and arrests, nobody shoots
g.js("()=>{const I=__ib,p=I.player;I.G.wi='fist';p.x=226;p.z=252;p.y=0;const pc=new I.Car('police',221,300,Math.PI,'police');pc.chase=true;I.cars.push(pc);I.G.heat=1.6;I.G.seenT=0;I.G.knownT=10;}")
fired = 0
for i in range(80):
    g.adv(0.5)
    r = g.js("()=>({st:__ib.G.state,hp:Math.round(__ib.player.hp),cops:__ib.peds.filter(q=>q.team==='cop'&&!q.ko).length,tr:__ib.TRACERS.length,bust:+__ib.G.bustT.toFixed(1)})")
    fired += r['tr']
    if r['st'] != 'play': break
report('arrest', r['st'] == 'busted' and fired == 0 and r['hp'] == 100, 'after %.1fs: %s, tracers seen %d' % ((i + 1) * 0.5, r, fired))
bad = g.close()
ok = ok and not any('pageerror' in e for e in bad)

# 10. phone: the 射击 button in the car does not clash with the other controls, and fires
g = Game(844, 390, touch=True, mobile=True, scale=2); g.start()
g.js("()=>{document.getElementById('app').classList.add('touch');document.getElementById('touch').hidden=false;const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.G.hour=15;I.giveGun('pistol',48);}")
g.js("()=>{const I=__ib;const c=I.spawnCarNear('sports',224+3,180,0);I.player.x=c.x-2.5;I.player.z=c.z;I.enterCar(c);const pc=new I.Car('police',224-3,200,Math.PI,'police');pc.chase=true;pc.unloadCd=1e9;I.cars.push(pc);I.G.heat=2.2;}")
g.adv(1.0)
boxes = g.js("""()=>{const out={};for(const el of document.querySelectorAll('#touch .tb, #speedo')){if(el.hidden||el.offsetParent===null)continue;const r=el.getBoundingClientRect();out[el.id]=[r.left,r.top,r.right,r.bottom];}return out}""")
clash = [k for k, b in boxes.items() if k != 'tShoot' and 'tShoot' in boxes and b[0] < boxes['tShoot'][2] and boxes['tShoot'][0] < b[2] and b[1] < boxes['tShoot'][3] and boxes['tShoot'][1] < b[3]]
g.shot('c2_phone_car')
cdp = g.ctx.new_cdp_session(g.p)
m0 = g.js("()=>__ib.G.arms.pistol.mag")
if 'tShoot' in boxes:
    b = boxes['tShoot']; cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': (b[0] + b[2]) / 2, 'y': (b[1] + b[3]) / 2, 'id': 7}]})
    g.adv(0.05); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); g.adv(0.2)
m1 = g.js("()=>__ib.G.arms.pistol.mag")
g.js("()=>{const I=__ib;I.exitCar(true);}"); g.adv(0.3)
onfoot = g.js("()=>!document.getElementById('tShoot').hidden")
report('phone', 'tShoot' in boxes and not clash and m1 == m0 - 1 and not onfoot, 'button %s, clashes %s, mag %d -> %d, shown on foot %s' % ([round(x) for x in boxes.get('tShoot', [])], clash, m0, m1, onfoot))
bad = g.close()
ok = ok and not any('pageerror' in e for e in bad)
print('combat2 passed' if ok else 'combat2 FAILED')
sys.exit(0 if ok else 1)
