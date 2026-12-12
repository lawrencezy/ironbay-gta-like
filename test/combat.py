# Guns: buying at the black market, shooting a gang member, armour, police getting out of their cars and shooting.
import sys
from ib import Game
g = Game(); g.start()
g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.G.money=9000;I.G.hour=13;}")
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-8s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
# buy a pistol and armour
g.js("()=>{const I=__ib;I.player.x=I.BLACK.x;I.player.z=I.BLACK.z;I.player.y=0.15;}"); g.adv(0.2)
lab = g.js("()=>{const a=__ib.contextAction();if(a)a.fn();return a&&a.label}")
g.shot('c_gunshop')
g.js("()=>{for(const b of document.querySelectorAll('#shopList button'))if(!b.disabled&&/买 \\$500|穿上/.test(b.textContent))b.click()}")
st = g.js("()=>({arms:__ib.G.arms,wi:__ib.G.wi,armor:__ib.G.armor,money:__ib.G.money})")
g.js("()=>document.getElementById('shopX').click()")
report('shop', lab == '黑市枪店' and st['arms'].get('pistol') and st['wi'] == 'pistol' and st['armor'] == 100, '%s -> %s' % (lab, st))
# a gang member 9 m in front: shoot until he drops
g.js("()=>{const I=__ib,p=I.player;p.x=4*56+20;p.z=4*56-8.5;p.h=Math.PI/2;I.cam.yaw=Math.PI/2;I.G.heat=0;window.__t=I.makeShooter(p.x+9,p.z,'thug','pistol');window.__t.alert=true;}")
shots = 0
for i in range(14):
    g.js("()=>__ib.playerShoot()"); shots += 1; g.adv(0.35)
    if g.js("()=>window.__t.ko"): break
g.shot('c_shootout')
r = g.js("()=>({ko:window.__t.ko,mag:__ib.G.arms.pistol.mag,ammo:__ib.G.arms.pistol.ammo,hp:Math.round(__ib.player.hp),armor:Math.round(__ib.G.armor),heat:__ib.heatLevel()})")
report('shoot', r['ko'], 'thug down after %d shots; %s' % (shots, r))
# police: two stars, the player stands still on foot, waits for officers
g.js("()=>{const I=__ib;I.G.armor=0;I.player.hp=100;I.addHeat(2.2);}")
seen_cops = 0; hurt = False; t = 0
for i in range(90):
    g.adv(0.5); t += 0.5
    r = g.js("()=>({cops:__ib.peds.filter(q=>q.team==='cop'&&!q.ko).length,hp:Math.round(__ib.player.hp),state:__ib.G.state,bust:+__ib.G.bustT.toFixed(1),tr:__ib.TRACERS.length})")
    seen_cops = max(seen_cops, r['cops']); hurt = hurt or r['hp'] < 100
    if seen_cops and i % 4 == 0: g.shot('c_cops')
    if r['state'] != 'play': break
report('police', seen_cops > 0 and (hurt or r['state'] in ('busted', 'downed')), 'officers on foot: %d, player hp %d, state %s after %.1fs' % (seen_cops, r['hp'], r['state'], t))
bad = g.close()
sys.exit(0 if ok and not any('pageerror' in e for e in bad) else 1)
