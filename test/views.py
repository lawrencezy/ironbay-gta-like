# A set of looks: title, day, dusk beach, night rain chase, phone landscape/portrait. Saves PNGs to test/out.
import sys
from ib import Game, OUT
def setup(g, hour, weather=0, q=2):
    g.js("([h,w,q])=>{const I=__ib;I.G.hour=h;I.G.weather=w;I.G.weatherT=1e9;I.G.wet=w>=2?1:0;I.G.cloud=w?0.85:0.3;I.G.rainK=w>=2?1:0;I.setQ(q);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.setCallWait(1e9);}", [hour, weather, q])
def drive_to(g, x, z, h, model='sports', sec=2.5, keys=('KeyW',)):
    g.js("([x,z,h,m])=>{const I=__ib;if(I.player.car)I.exitCar(true);const c=I.spawnCarNear(m,x,z,h);I.player.x=x+2.5;I.player.z=z;I.enterCar(c);I.cam.yaw=h;}", [x, z, h, model])
    g.js("(k)=>{for(const x of k)__ib.keys[x]=true}", list(keys)); g.adv(sec); g.js("(k)=>{for(const x of k)__ib.keys[x]=false}", list(keys))
which = sys.argv[1:] or ['title', 'day', 'beach', 'night', 'phone', 'portrait']
if 'title' in which:
    g = Game(); g.adv(1.0); g.shot('v_title'); g.close()
if 'day' in which:
    g = Game(); g.start(); setup(g, 10.5)
    g.js("()=>{const I=__ib;I.player.x=5*56+10;I.player.z=4*56-9;I.player.h=0;I.cam.yaw=0.4;}"); g.adv(1.5); g.shot('v_day_foot')
    drive_to(g, 5*56 - 40, 4*56 + 1.5, 1.5708, 'sedan', 2.0); g.shot('v_day_drive'); g.close()
if 'beach' in which:
    g = Game(); g.start(); setup(g, 18.6)
    drive_to(g, 140, 672 + 1.5, 1.5708, 'sports', 3.0); g.shot('v_beach_dusk'); g.close()
if 'night' in which:
    g = Game(); g.start(); setup(g, 22.5, 2)
    drive_to(g, 3*56 + 1.5, 2*56, 0.0, 'sports', 2.5)
    g.js("()=>{__ib.addHeat(3.2)}"); g.adv(4.0); g.shot('v_night_rain_chase')
    setup(g, 22.5, 0); g.adv(0.5); g.shot('v_night_clear'); g.close()
if 'phone' in which:
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start(); setup(g, 15.0, 0, 1)
    g.js("()=>document.getElementById('app').classList.add('touch')"); g.js("()=>{document.getElementById('touch').hidden=false}")
    g.adv(1.0); g.shot('v_phone_foot')
    drive_to(g, 5*56 - 40, 4*56 + 1.5, 1.5708, 'sports', 2.0); g.shot('v_phone_drive'); g.close()
if 'portrait' in which:
    g = Game(390, 844, touch=True, mobile=True, scale=2); g.start(); setup(g, 15.0, 0, 1)
    g.js("()=>document.getElementById('app').classList.add('touch')"); g.js("()=>{document.getElementById('touch').hidden=false}")
    drive_to(g, 5*56 - 40, 4*56 + 1.5, 1.5708, 'sports', 2.0); g.shot('v_portrait_drive'); g.close()
