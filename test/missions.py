# The four side jobs (delivery, taxi, race, car theft) from start to reward, with teleports.
import sys
from ib import Game
g = Game(); g.start()
g.js("()=>{const I=__ib;I.G.story=1;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;const c=I.nearestCar();I.enterCar(c);}")
g.adv(0.3)
TP = "([x,z])=>{const c=__ib.player.car;if(c){c.x=x;c.z=z;c.vx=c.vz=0;c.yr=0;}else{__ib.player.x=x;__ib.player.z=z;}}"
def ms(): return g.js("()=>{const m=__ib.getMS();return m?{k:m.k,stage:m.stage,t:m.target&&[m.target.x,m.target.z],text:m.text,cps:m.cps&&m.cps.map(p=>[p.x,p.z]),ci:m.ci}:null}")
def money(): return g.js("()=>__ib.G.money")
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-6s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and cond
# delivery
g.js("()=>{for(const s of __ib.SITES)s.cd=0;__ib.startJob('del')}"); m = ms(); m0 = money()
g.js(TP, m['t']); g.adv(0.5); report('del', ms() is None and money() > m0, '+$%d' % (money() - m0))
# taxi: pick up, then drop off
g.js("()=>{for(const s of __ib.SITES)s.cd=0;__ib.startJob('taxi')}"); m = ms()
g.js(TP, m['t']); g.adv(0.6); m = ms(); picked = m and m['stage'] == 1
m0 = money(); g.js(TP, m['t']); g.adv(0.6); report('taxi', picked and ms() is None and money() > m0, '+$%d' % (money() - m0))
# race through all checkpoints
g.js("()=>{for(const s of __ib.SITES)s.cd=0;__ib.startJob('race')}"); m = ms(); m0 = money()
for cp in m['cps']:
    g.js(TP, cp); g.adv(0.15)
report('race', ms() is None and money() > m0, '+$%d, %d checkpoints' % (money() - m0, len(m['cps'])))
# heist: walk to the gold car, take it, bring it to the warehouse
g.js("()=>{for(const s of __ib.SITES)s.cd=0;__ib.exitCar(true);__ib.startJob('heist')}"); g.adv(0.2)
car = g.js("()=>{const c=__ib.getMS().ents.car;return [c.x,c.z,c.h]}")
g.js("([x,z,h])=>{const I=__ib;I.player.x=x+Math.cos(h)*2.2;I.player.z=z-Math.sin(h)*2.2;}", car); g.adv(0.2)
near = g.js("()=>__ib.nearestCar()===__ib.getMS().ents.car")
g.js("()=>__ib.act('enter')"); g.adv(0.3); m = ms()
m0 = money(); g.js(TP, m['t']); g.adv(0.6)
report('heist', near and m['stage'] == 1 and ms() is None and money() > m0, '+$%d, heat %d' % (money() - m0, g.js("()=>__ib.heatLevel()")))
bad = g.close()
sys.exit(0 if ok and not any('pageerror' in e for e in bad) else 1)
