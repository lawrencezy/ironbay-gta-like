# Long random play: the player's car drives itself at random across the city, crimes, weather and time change;
# checks for page errors, NaN positions and runaway entity counts. Usage: python3 soak.py [minutes of game time]
import sys, random
from ib import Game
mins = float(sys.argv[1]) if len(sys.argv) > 1 else 6
random.seed(7)
g = Game(); g.start()
g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;}")
AUTOPILOT = """(seed)=>{const I=__ib;let c=I.player.car;
  if(!c){const n=I.nearestCar();if(n)I.enterCar(n);else{const s=I.spawnCarNear(['sports','sedan','moto','suv','truck'][seed%5],I.player.x+3,I.player.z,0);I.player.x=s.x-2.6;I.enterCar(s);}c=I.player.car;}
  if(!c)return 'nocar';
  const k=Math.round(c.x/56),m=Math.round(c.z/56),R=[];let a=Math.max(0,Math.min(12,k)),b=Math.max(0,Math.min(12,m));
  for(let i=0;i<6;i++){if((seed+i)%2)a=Math.max(0,Math.min(12,a+((seed>>i)%3)-1));else b=Math.max(0,Math.min(12,b+((seed>>(i+1))%3)-1));R.push([a*56,b*56]);}
  c.mode='ai';c.route=R;c.wi=0;c.wr=9;c.maxV=18+(seed%20);c.driver=true;c.done=false;c.stopAt=false;c.loop=true;return 'ok';}"""
events = 0
for step in range(int(mins * 60 / 2)):
    r = random.random()
    if step % 8 == 0: g.js(AUTOPILOT, random.randrange(1 << 20))
    if r < 0.05: g.js("(h)=>{__ib.G.hour=h}", random.uniform(0, 24))
    elif r < 0.08: g.js("(w)=>{const G=__ib.G;G.weather=w;G.wet=w>=2?1:0;G.rainK=w>=2?1:0;G.cloud=w?0.8:0.3}", random.randrange(3))
    elif r < 0.12: g.js("(v)=>__ib.addHeat(v)", random.uniform(0.5, 2.5))
    elif r < 0.14: g.js("()=>{const I=__ib,c=I.cars.find(o=>o!==I.player.car&&!o.dead&&Math.hypot(o.x-I.player.x,o.z-I.player.z)<80);if(c)I.explode(c)}")
    elif r < 0.16: g.js("()=>{const I=__ib;if(I.player.car){I.player.car.mode='player';I.exitCar(true);}}")
    elif r < 0.18: g.js("()=>{const I=__ib;if(I.G.state==='play'&&!I.getMS()){for(const s of I.SITES)s.cd=0;I.startJob(['del','race','heist'][Math.floor(Math.random()*3)])}}")
    elif r < 0.19: g.js("()=>{const I=__ib;I.act('cam');I.act('horn');I.act('radio')}")
    elif r < 0.25: g.js("()=>{const I=__ib;if(I.player.car){I.player.car.mode='player';I.exitCar(true);}I.giveGun(Math.random()<0.5?'pistol':'smg',60);const t=I.makeShooter(I.player.x+10,I.player.z+4,Math.random()<0.5?'thug':'cop','pistol');t.alert=true;for(let i=0;i<8;i++)I.playerShoot();}")
    g.adv(2.0, 1/30)
    st = g.js("""()=>{const I=__ib,bad=[];for(const c of I.cars)if(!isFinite(c.x+c.z+c.h+c.vx+c.vz+c.y))bad.push('car '+c.model);for(const p of I.peds)if(!isFinite(p.x+p.z))bad.push('ped');
      const p=I.player;if(!isFinite(p.x+p.z+p.y))bad.push('player');if(!isFinite(I.cam.x+I.cam.y+I.cam.z))bad.push('cam');
      if(I.G.state==='failed'){document.getElementById('fail').hidden=true;I.G.state='play';}
      return {bad,cars:I.cars.length,peds:I.peds.length,pol:I.cars.filter(c=>c.mode==='police').length,state:I.G.state,heat:I.heatLevel(),ms:!!I.getMS(),hour:Math.round(I.G.hour)}}""")
    if st['bad'] or g.errs:
        print('PROBLEM at', step * 2, 's:', st, g.errs[:3]); break
    if step % 30 == 0: print('t=%4ds' % (step * 2), st)
g.shot('soak_end')
bad = g.close()
print('soak done' if not bad else 'soak had errors')
sys.exit(1 if bad else 0)
