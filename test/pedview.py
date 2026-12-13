# People viewer: the player and the nearest passers-by, standing, walking and running, from the front, the side and behind -> test/out/pv.png
# Usage: python3 pedview.py [hour=15]
import sys, io, math
from PIL import Image
from ib import Game, OUT
opt = dict(a.split('=') for a in sys.argv[1:] if '=' in a)
TW, TH = 420, 380
g = Game(TW, TH); g.start()
g.js("([h])=>{const I=__ib;I.G.hour=h;I.G.weather=0;I.G.weatherT=1e9;I.G.cloud=0.3;I.setQ(2);I.DLG.q.length=0;I.DLG.cur=null;I.setCallWait(1e9);document.getElementById('hud').hidden=true;}", [float(opt.get('hour', 15))])
X, Z = 112.0, 112.0
g.adv(2.0)
# stand the player and three passers-by in a row on an empty crossroads
n = g.js("""([x,z])=>{const I=__ib;I.cars.length=0;const P=I.peds.filter(p=>!p.team&&!p.mission).slice(0,3);I.peds.length=0;for(const p of P)I.peds.push(p);
  const all=[I.player,...P];all.forEach((p,i)=>{p.x=x+(i-1.5)*1.3;p.z=z;p.y=0;p.h=0;p.state=i?'wait':'foot';p.vx=p.vz=0;p.bp=0;p.yo=0;p.lf=null;});window.__all=all;return all.length;}""", [X, Z])
sheet = Image.new('RGB', (TW * 4, TH * 2))
POSES = [(0, 0, 0), (1.2, 0.6, 0), (2.4, 0.95, 1), (4.0, 0.6, 0)]   # phase, amplitude, run
VIEWS = [(0, 6, 4.6), (55, 8, 4.6), (125, 10, 4.6), (180, 6, 4.6)]
for i in range(8):
    ph, amp, run = POSES[i % 4]; az, el, d = VIEWS[i % 4] if i < 4 else VIEWS[(i + 1) % 4]
    g.js("([ph,amp,run])=>{window.__all.forEach((p,j)=>{p.ph=ph+j*0.9;p.amp=amp;p.run=run;});}", [ph, amp, run])
    a = math.radians(az); e = math.radians(el)
    g.js("([x,y,z,tx,ty,tz])=>{const c=__ib.cam;c.x=x;c.y=y;c.z=z;c.tx=tx;c.ty=ty;c.tz=tz;c.fov=0.75;__ib.render(1/30);}",
         [X + math.sin(a) * math.cos(e) * d, 1.0 + math.sin(e) * d, Z + math.cos(a) * math.cos(e) * d, X, 0.95, Z])
    sheet.paste(Image.open(io.BytesIO(g.p.screenshot())), ((i % 4) * TW, (i // 4) * TH))
sheet.save(OUT / 'pv.png'); print('saved pv', n)
sys.exit(1 if [e for e in g.close() if 'pageerror' in e] else 0)
