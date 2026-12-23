# What a gunfight feels like, measured on the game itself: a hit shows on the screen and a miss does not, the hurt arc points at
# the shooter, an empty gun is heard reloading, and the two story fights are neither a walkover nor a dead end.
import io, sys
from PIL import Image
from ib import Game
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-11s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
CALM = "()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.G.hour=13;I.G.weather=0;I.G.weatherT=1e9;}"
# one shot at a fresh man in dark clothes; the HUD is hidden for the picture (the X is read from the page before that)
SHOT = """()=>{const I=__ib,P=I.player,x=document.getElementById('gfX');I.cars.length=0;I.peds.length=0;I.cam.yaw=0.6;I.cam.dragT=5;const q=I.makeShooter(P.x+Math.sin(0.6)*11,P.z+Math.cos(0.6)*11,'thug','pistol');q.fireT=99;q.hp=500;
  for(let i=0;i<12;i++){q.fireT=99;I.tick(1/30);}I.render(1/30);const a=I.G.arms.pistol;a.mag=12;I.GUNST.cool=0;I.GUNST.reload=0;const y0=I.cam.ty,h0=q.hp;I.playerShoot();const hit=q.hp<h0;I.updateCamera(1/60);const kick=I.cam.ty-y0;I.tick(1/30);I.render(1/30);
  const c=e=>{const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]},X=c(x),T=c(document.getElementById('ret'));document.getElementById('hud').style.visibility='hidden';
  return {hit,kick,x:+x.style.opacity,off:Math.hypot(X[0]-T[0],X[1]-T[1]),at:T};}"""
# an open crossing with nobody about but the people the test puts there
CLEAR = "()=>{const I=__ib,P=I.player;P.x=112;P.z=112;P.vx=P.vz=0;P.hp=100;I.cars.length=0;I.peds.length=0;I.G.heat=0;I.G.simT+=1;}"
g = Game(844, 390); g.start(); g.js(CALM); g.adv(4)

# 1. pistol shots at a man 11 m off, until both have happened: a hit puts the X on him and turns him white, a miss does neither
g.js(CLEAR); r = {'hit': [], 'miss': [], 'kick': 0}; g.js("()=>{__ib.giveGun('pistol',400);__ib.G.wi='pistol'}")
def shot():
    q = g.js(SHOT); im = Image.open(io.BytesIO(g.p.screenshot())).convert('L'); g.js("()=>{document.getElementById('hud').style.visibility=''}")
    x, y = q['at']; box = im.crop((int(x) - 4, int(y) - 4, int(x) + 5, int(y) + 12)); q['light'] = sum(box.tobytes()) / (box.width * box.height)
    r['hit' if q['hit'] else 'miss'].append(q); r['kick'] = max(r['kick'], q['kick'])
for n in range(120):
    if len(r['hit']) >= 4 and len(r['miss']) >= 4: break
    shot()
report('hit', len(r['hit']) >= 4 and all(h['x'] > 0.9 and h['off'] < 30 and h['light'] > 150 for h in r['hit']), '%d hits, the X on him and him white (%s of 255)' % (len(r['hit']), [round(h['light']) for h in r['hit']]))
report('miss', len(r['miss']) >= 4 and all(h['x'] < 0.05 and h['light'] < 110 for h in r['miss']), '%d misses, no X and him still dark (%s)' % (len(r['miss']), [round(h['light']) for h in r['miss']]))
report('kick', 0.03 < r['kick'] < 0.4, 'the view jumps %.2f m at the target' % r['kick'])

# 2. shot from the front, right, back and left: the arc points there (screen angle, clockwise from the top)
bad = []
for k, want in enumerate((0, 90, 180, -90)):
    g.js(CLEAR); g.adv(1.2)
    a = g.js("""(k)=>{const I=__ib,P=I.player,yaw=2.1,f=[Math.sin(yaw),Math.cos(yaw)],r=[-Math.cos(yaw),Math.sin(yaw)],d=[f,r,[-f[0],-f[1]],[-r[0],-r[1]]][k];I.peds.length=0;I.cars.length=0;I.GF.arcs.length=0;
      const q=I.makeShooter(P.x+d[0]*12,P.z+d[1]*12,'thug','pistol');q.alert=true;P.hp=100;let t=0;
      while(P.hp>=100&&t++<900){I.cam.yaw=yaw;I.cam.dragT=5;I.cars.length=0;q.x=P.x+d[0]*12;q.z=P.z+d[1]*12;q.cov=q.flank=null;q.tacT=9;q.fireT=Math.min(q.fireT,0.02);I.tick(1/30);}
      I.cam.yaw=yaw;I.tick(1/30);const e=I.GF.elA.find(e=>+e.style.opacity>0.5);return e?+e.getAttribute('transform').slice(7,-1):null;}""", k)
    if a is None or abs((a - want + 180) % 360 - 180) > 12: bad.append((want, a))
report('arc', not bad, 'front, right, back, left' if not bad else 'wrong (wanted, got): %s' % bad)

# 3. a magazine emptied on nobody reloads by itself: heard going out and heard ready
g.js(CLEAR)
r = g.js("""()=>{const I=__ib,n0=I.GF.n.ready,a=I.G.arms.pistol,C=I.AU.ctx,F=[],mk=C&&C.createBiquadFilter;if(C)C.createBiquadFilter=function(){const f=mk.call(C);F.push(f);return f;};I.G.wi='pistol';a.mag=2;a.ammo=30;let t=0;I.keys.KeyQ=true;while(I.GF.n.ready===n0&&t<8){I.peds.length=0;I.cars.length=0;I.tick(1/30);t+=1/30;}I.keys.KeyQ=false;if(C)C.createBiquadFilter=mk;return {n:I.GF.n.ready-n0,t:+t.toFixed(1),mag:a.mag,heard:C&&C.state==='running'?F.filter(f=>f.type==='bandpass'&&Math.round(f.frequency.value)===3200).length:'no sound here'};}""")
report('reload', r['n'] == 1 and r['mag'] > 0 and r['heard'] in (1, 'no sound here'), str(r))

# 4. gang members hit someone who stands still in the open far more often than someone who has just moved
g.js(CLEAR)
r = g.js("""()=>{const I=__ib,P=I.player,q=I.makeShooter(P.x+13,P.z,'thug','pistol'),out={};q.alert=true;
  for(const [k,still] of [['moving',0],['still',1]]){let n=0;for(let i=0;i<240;i++){P.hp=100;I.cars.length=0;I.GF.still=still;q.x=P.x+13;q.z=P.z;q.los=true;q.losT=9;q.cov=q.flank=null;q.tacT=9;q.fireT=0;I.tick(1/60);if(P.hp<100)n++;}out[k]=+(n/240).toFixed(2);}return out;}""")
report('still', r['still'] > r['moving'] + 0.18, 'share of their shots that hit: %s' % r); g.close()

# 5. the two story fights, for a player who stands still and only holds the trigger, turning to whoever is nearest
FIGHT = """()=>{const I=__ib,P=I.player,M=I.getMS(),g=M.ents.gang,n0=g.length,tough=Math.min(...g.map(q=>q.hp));if(P.car)I.exitCar(true);P.hp=100;I.G.armor=0;I.G.wi=I.G.arms.smg?'smg':'pistol';let t=0,low=100,slow=1,wave=null;
  while(t<100){const a=I.aimTargets();if(!(a&&a.ped&&a.ped.team==='thug')){let b=null,bd=1e9;for(const q of g)if(!q.ko&&!q.fled){const d=Math.hypot(q.x-P.x,q.z-P.z);if(d<bd){bd=d;b=q;}}if(b){const w=Math.atan2(b.x-P.x,b.z-P.z),k=Math.atan2(Math.sin(w-I.cam.yaw),Math.cos(w-I.cam.yaw));I.cam.yaw+=Math.max(-0.06,Math.min(0.06,k));I.cam.dragT=2;}}
    I.keys.KeyQ=true;I.tick(1/30);t+=1/30;low=Math.min(low,P.hp);slow=Math.min(slow,I.G.slow||1);
    if(!wave&&g.length>n0)wave=g.slice(n0).map(q=>({d:Math.hypot(q.x-P.x,q.z-P.z),land:q.x>-18&&q.x<690&&q.z>-18&&q.z<712}));
    if(I.G.state!=='play'||!I.getMS()||I.getMS().step.t!=='fight')break;}
  I.keys.KeyQ=false;const won=I.G.state==='play'&&(!I.getMS()||I.getMS().step.t!=='fight');for(let i=0;i<60;i++){I.tick(1/30);slow=Math.min(slow,I.G.slow||1);}
  return {tough,t:+t.toFixed(1),low:Math.round(low),won,wave:wave?wave.length:0,near:wave?Math.round(Math.min(...wave.map(w=>w.d))):0,land:!!wave&&wave.every(w=>w.land),slow:+slow.toFixed(2),after:I.G.slow||1,ammo:I.G.arms[I.G.wi].mag+I.G.arms[I.G.wi].ammo,state:I.G.state};}"""
rs = []
for idx in (8, 9) * 3:
    g = Game(844, 390); g.start(); g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;}"); g.js("(i)=>{const I=__ib;I.G.story=i;I.setCallWait(0.05)}", idx); g.adv(0.3)
    for i in range(60):
        st = g.js("""()=>{const I=__ib,M=I.getMS();if(!M)return 'none';if(I.DLG.cur||I.DLG.callT>0)I.dlgSkip();const s=M.step;
          if(s.t==='goto'){let c=I.player.car;if(!c&&s.car){c=I.spawnCarNear('sports',I.player.x+3,I.player.z,0);I.player.x=c.x-2.5;I.enterCar(c);}
            const t=M.target;if(c){c.x=t.x;c.z=t.z+28;c.vx=c.vz=0;}else{I.player.x=t.x;I.player.z=t.z+20;}}return s.t}""")
        if st == 'fight': break
        g.adv(0.3)
    rs.append(g.js(FIGHT)); bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)
won = [r for r in rs if r['won']]; lows = sorted(r['low'] for r in rs); ts = sorted(r['t'] for r in rs)
report('pace', ts[2] > 9 and lows[3] < 80, 'six fights, %.0f to %.0f s; lowest health of someone who never moves: %s' % (ts[0], ts[-1], lows))
report('no dead end', won and all(r['t'] < 99 and r['ammo'] > 0 for r in rs), '%d won, the rest lost, none dragged on; rounds left %s' % (len(won), [r['ammo'] for r in rs]))
report('gang', all(r['tough'] >= 90 for r in rs) and all(r['wave'] >= 4 and r['near'] >= 15 and r['land'] for r in won), 'more came: %s, nearest %s m off, on dry land' % ([r['wave'] for r in rs], [r['near'] for r in rs]))
# (the last man may also run off when he cannot find the player: then there is nothing to slow down)
report('last man', any(r['slow'] < 0.6 for r in won) and all(r['after'] == 1 for r in rs), 'in slow motion, then normal speed again: %s' % [(r['slow'], r['after']) for r in won])

# 6. every gun empty in the middle of it: another box of rounds turns up, once
g = Game(844, 390); g.start(); g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=8;I.setCallWait(0.05)}"); g.adv(0.3)
for i in range(60):
    st = g.js("()=>{const I=__ib,M=I.getMS();if(!M)return 'none';if(I.DLG.cur||I.DLG.callT>0)I.dlgSkip();if(M.step.t==='goto'){I.player.x=M.target.x;I.player.z=M.target.z+20;}return M.step.t}")
    if st == 'fight': break
    g.adv(0.3)
r = g.js("()=>{const I=__ib,a=I.G.arms.pistol;I.G.wi='pistol';a.mag=a.ammo=0;for(let i=0;i<60;i++){I.player.hp=100;I.tick(1/30);}return a.mag+a.ammo}")
report('no rounds', r == 36, '%s rounds two seconds later' % r); bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)
print('all gun feel checks passed' if ok else 'gunfeel FAILED'); sys.exit(0 if ok else 1)
