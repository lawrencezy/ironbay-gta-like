# The "fun" features: stunt jumps, the delivery and ambulance activities, the phone panel, the camera extras.
# Usage: python3 fun.py [stunts] [acts] [phone] [cam]   (no argument: everything)
import sys
from ib import Game
parts = set(sys.argv[1:]) or {'stunts', 'acts', 'phone', 'cam'}
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-12s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
QUIET = "()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=Math.max(I.G.story,1);I.G.heat=0;}"

# ---- stunt jumps: a sports car 40 m before each ramp, full throttle from a sensible speed ----
JUMP = """([i,v])=>{const I=__ib,s=I.STUNTS[i],r=s.r;I.stuntReset();I.G.heat=0;if(I.player.car)I.exitCar(true);
  const D=40,x=r.x-r.dx*D,z=r.z-r.dz*D,h=Math.atan2(r.dx,r.dz);I.player.x=x+2;I.player.z=z;
  const c=I.spawnCarNear('sports',x,z,h);I.enterCar(c);c.h=h;c.vx=r.dx*v;c.vz=r.dz*v;c.vfs=v;I.cam.yaw=h;
  const m0=I.G.money,n0=Object.keys(I.SJ.done).length;I.keys.KeyW=true;let L=null,slow=1,land=null;
  for(let k=0;k<700;k++){I.tick(1/30);slow=Math.min(slow,I.G.slow);if(I.SJ.cur&&!L)L={v:Math.hypot(c.vx,c.vz)};if(L&&!I.SJ.cur){land={x:c.x,z:c.z};break;}if(!L&&k>200)break;}
  I.keys.KeyW=false;for(let k=0;k<60;k++)I.tick(1/30);
  const res={name:s.name,launch:L&&+(L.v*3.6).toFixed(0),land:land&&[+land.x.toFixed(1),+land.z.toFixed(1)],dist:I.SJ.best[s.id]||0,done:!!I.SJ.done[s.id],cash:I.G.money-m0,slow:+slow.toFixed(2),n:Object.keys(I.SJ.done).length-n0};
  I.exitCar(true);const k=I.cars.indexOf(c);if(k>=0)I.cars.splice(k,1);return res}"""
if 'stunts' in parts:
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start(); g.js(QUIET)
    speeds = [28, 28, 28, 28, 36, 28, 36, 28, 30, 30]   # m/s at the start, 40 m before the ramp
    n = g.js("()=>__ib.STUNTS.length")
    for i in range(n):
        r = g.js(JUMP, [i, speeds[i]])
        report('jump %d' % (i + 1), r['done'] and r['slow'] < 0.4 and r['cash'] > 0,
               '%s: launch %s km/h, landed %s, %d m, +$%d, slowest %.2fx' % (r['name'], r['launch'], r['land'], r['dist'], r['cash'], r['slow']))
    st = g.js("()=>{const I=__ib;return {n:Object.keys(I.SJ.done).length,saved:JSON.parse(localStorage.getItem('ironbay.stunts')||'{}')}}")
    report('stunt save', st['n'] == n and len(st['saved'].get('done', {})) == n, '%d/%d done, saved %d' % (st['n'], n, len(st['saved'].get('done', {}))))
    # too slow: no slow motion, no bonus; and a car that comes down on the canal sinks
    g.js("()=>{__ib.SJ.done={};}")
    r = g.js(JUMP, [4, 12])
    report('too slow', not r['done'] and r['slow'] == 1, 'canal jump from 12 m/s: launch %s, no slow motion' % r['launch'])
    sunk = g.js("""()=>{const I=__ib;I.stuntReset();if(I.player.car)I.exitCar(true);const c=I.spawnCarNear('sedan',300,476,0);I.player.x=300;I.player.z=470;I.enterCar(c);
      c.y=4;c.air=true;c.vy=0;for(let k=0;k<40;k++)I.tick(1/30);return {sunk:!!c.sunk,inCar:I.player.car===c}}""")
    report('canal sinks', sunk['sunk'] and not sunk['inCar'], str(sunk))
    # screenshot in the middle of a slow-motion jump (phone landscape)
    g.js("""()=>{const I=__ib,s=I.STUNTS[9],r=s.r,v=34;I.stuntReset();I.SJ.done={};if(I.player.car)I.exitCar(true);const D=40,x=r.x-r.dx*D,z=r.z-r.dz*D,h=Math.atan2(r.dx,r.dz);
      I.player.x=x+2;I.player.z=z;const c=I.spawnCarNear('sports',x,z,h);I.enterCar(c);c.h=h;c.vx=r.dx*v;c.vz=r.dz*v;c.vfs=v;I.cam.yaw=h;I.keys.KeyW=true;I.G.hour=17.2;
      for(let k=0;k<300&&!I.SJ.cur;k++)I.tick(1/30);}""")
    g.adv(1.1); g.shot('fun_jump_slowmo')
    g.js("()=>{__ib.keys.KeyW=false}")
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

# ---- activities, driven with teleports ----
if 'acts' in parts:
    g = Game(); g.start(); g.js(QUIET)
    g.js("()=>{const I=__ib;I.player.x=I.FOOD.x;I.player.z=I.FOOD.z;I.player.y=0.15}"); g.adv(0.2)
    a = g.js("()=>{const a=__ib.contextAction();return a&&a.label}")
    g.js("()=>__ib.contextAction().fn()"); g.adv(0.2)
    st = g.js("()=>{const M=__ib.getMS();return {k:M&&M.k,text:M&&M.text,orders:M&&M.orders}}")
    g.js("()=>{const I=__ib,m=I.getMS().ents.car;I.player.x=m.x+1;I.player.z=m.z;I.enterCar(m);}"); g.adv(0.3)
    m0 = g.js("()=>__ib.G.money")
    tips = []
    for k in range(st['orders'] or 0):
        r = g.js("""(k)=>{const I=__ib,M=I.getMS();if(!M||M.k!=='food')return null;const c=I.player.car,t=M.target,tip0=M.tip;
          if(k===1){c.hp-=6;I.tick(1/30);}const tip1=M.tip;c.x=t.x+2;c.z=t.z;c.vx=c.vz=0;for(let i=0;i<10;i++)I.tick(1/30);return {tip0,tip1,t:M.limit}}""", k)
        tips.append(r)
    end = g.js("()=>({ms:!!__ib.getMS(),lv:__ib.ACTS.food.lv,best:__ib.ACTS.food.best,money:__ib.G.money})")
    report('food', a == '饭点到外卖：接单' and st['k'] == 'food' and all(tips) and not end['ms'] and end['lv'] == 2 and end['money'] > m0 and tips[1]['tip1'] < tips[1]['tip0'],
           'ctx "%s", %d orders, limits %s s, a knock cut the tip %d->%d, +$%d, now Lv.%d' % (a, st['orders'], [t and t['t'] for t in tips], tips[1]['tip0'], tips[1]['tip1'], end['money'] - m0, end['lv']))
    g.shot('fun_food_done')
    # the ambulance: two levels, then leave the van to clock off
    g.js("()=>{const I=__ib;if(I.player.car)I.exitCar(true);I.player.x=I.HOSP.x;I.player.z=I.HOSP.z-2;I.player.y=0.15}"); g.adv(0.3)
    a = g.js("()=>{const a=__ib.contextAction();return a&&a.label}")
    g.js("()=>__ib.contextAction().fn()"); g.adv(0.2)
    g.js("()=>{const I=__ib,v=I.getMS().ents.car;I.player.x=v.x+2;I.player.z=v.z+2;I.enterCar(v);}"); g.adv(0.3)
    m0 = g.js("()=>__ib.G.money")
    lv = []
    for rnd in range(2):
        r = g.js("""()=>{const I=__ib,M=I.getMS();if(!M||M.k!=='amb')return null;const c=I.player.car,n=I.ACT.pats.filter(p=>!p.gone).length,lv=I.ACTS.amb.lv;
          for(const p of I.ACT.pats){if(p.gone)continue;c.x=p.x+2.5;c.z=p.z;c.vx=c.vz=0;for(let i=0;i<40&&!p.gone;i++)I.tick(1/30);}
          c.x=I.HOSP.x;c.z=I.HOSP.z;c.vx=c.vz=0;for(let i=0;i<10;i++)I.tick(1/30);return {n,lv,after:I.ACTS.amb.lv,load:M.load}}""")
        lv.append(r)
        if rnd == 0: g.shot('fun_amb')
    g.js("()=>{__ib.exitCar(true)}"); g.adv(11)
    end = g.js("()=>({ms:!!__ib.getMS(),lv:__ib.ACTS.amb.lv,best:__ib.ACTS.amb.best,money:__ib.G.money,pats:__ib.peds.filter(p=>p.patient).length,saved:JSON.parse(localStorage.getItem('ironbay.acts')||'{}')})")
    report('ambulance', a == '铁湾中心医院：急救出车' and all(lv) and lv[0]['after'] == 2 and lv[1]['after'] == 3 and lv[1]['n'] == 2 and not end['ms'] and end['pats'] == 0 and end['saved'].get('amb', {}).get('lv') == 3,
           'ctx "%s", rounds %s, +$%d, saved %s' % (a, [(r['n'], r['lv'], r['after']) for r in lv if r], end['money'] - m0, end['saved'].get('amb')))
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

sys.exit(0 if ok else 1)
