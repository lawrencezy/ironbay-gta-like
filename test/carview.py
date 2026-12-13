# Model viewer: one vehicle on an empty crossroads, seen from six sides, pasted into one sheet test/out/cv_<model>.png.
# Usage: python3 carview.py [model ...] [hour=15] [dmg=front|rear|side|all|dead] [night] [wet] [col=RRGGBB]
import sys, io, math
from PIL import Image
from ib import Game, OUT
args = sys.argv[1:]
opt = dict(a.split('=') for a in args if '=' in a)
flags = [a for a in args if a in ('night', 'wet')]
models = [a for a in args if '=' not in a and a not in flags and a != 'lineup'] or ['sports']
hour = float(opt.get('hour', 22.5 if 'night' in flags else 15))
VIEWS = [(35, 12, 7.2), (90, 6, 7.5), (145, 16, 7.4), (18, 42, 8.5), (8, 4, 6.5), (180, 10, 6.8)]
TW, TH = 560, 350
LINE = 'lineup' in args   # lineup: front and rear three-quarter views of every model named, in one sheet
if LINE: args.remove('lineup'); VIEWS = [(38, 14, 8.2), (148, 16, 8.2)]; TW, TH = 420, 262
if 'view' in opt:   # view=az,el,dist : one large picture instead of the sheet
    VIEWS = [tuple(float(v) for v in opt['view'].split(','))]; TW, TH = 1100, 640
g = Game(TW, TH)
g.start()
g.js("([h,w])=>{const I=__ib;I.G.hour=h;I.G.weather=w;I.G.weatherT=1e9;I.G.wet=w>=2?1:0;I.G.cloud=w?0.85:0.3;I.G.rainK=0;I.setQ(2);I.DLG.q.length=0;I.DLG.cur=null;I.setCallWait(1e9);document.getElementById('hud').hidden=true;}", [hour, 2 if 'wet' in flags else 0])
X, Z = 112.0, 112.0
line = Image.new('RGB', (TW * 4, TH * ((len(models) + 1) // 2))) if LINE else None
for mi, model in enumerate(models):
    g.js("""([m,x,z,dmg,col])=>{const I=__ib;I.cars.length=0;I.peds.length=0;I.player.x=x+80;I.player.z=z+3;
      const c=I.spawnCarNear(m,x,z,0.5);window.__c=c;if(col)c.col=[parseInt(col.slice(0,2),16)/255,parseInt(col.slice(2,4),16)/255,parseInt(col.slice(4,6),16)/255];
      if(dmg==='dead'){I.explode(c);}
      else if(dmg){const fx=Math.sin(c.h),fz=Math.cos(c.h),l=c.m.l/2,w=c.m.w/2;
        if(dmg==='front'||dmg==='all')I.carDent(c,30,c.x+fx*l,c.z+fz*l);
        if(dmg==='rear'||dmg==='all')I.carDent(c,30,c.x-fx*l,c.z-fz*l);
        if(dmg==='side'||dmg==='all'){I.carDent(c,22,c.x+fz*w+fx*0.3,c.z-fx*w+fz*0.3);I.carDent(c,22,c.x-fz*w-fx*0.6,c.z+fx*w-fz*0.6);}
        c.hp=40;}
      if(m==='police')c.siren=true;c.driver=true;}""", [model, X, Z, opt.get('dmg'), opt.get('col')])
    sheet = Image.new('RGB', (TW * min(3, len(VIEWS)), TH * (1 if len(VIEWS) < 4 else 2)))
    for i, (az, el, d) in enumerate(VIEWS):
        a = math.radians(az) + 0.5; e = math.radians(el)
        g.js("([x,y,z,tx,ty,tz])=>{const c=__ib.cam;c.x=x;c.y=y;c.z=z;c.tx=tx;c.ty=ty;c.tz=tz;c.fov=0.7;__ib.render(1/30);}",
             [X + math.sin(a) * math.cos(e) * d, 0.6 + math.sin(e) * d, Z + math.cos(a) * math.cos(e) * d, X, 0.6, Z])
        im = Image.open(io.BytesIO(g.p.screenshot()))
        if LINE: line.paste(im, (((mi % 2) * 2 + i) * TW, (mi // 2) * TH)); continue
        sheet.paste(im, ((i % 3) * TW, (i // 3) * TH))
    if LINE: continue
    name = 'cv_' + model + ('_' + opt['dmg'] if 'dmg' in opt else '') + ('_night' if 'night' in flags else '') + ('_wet' if 'wet' in flags else '')
    sheet.save(OUT / (name + '.png')); print('saved', name)
if LINE: line.save(OUT / 'cv_lineup.png'); print('saved cv_lineup')
sys.exit(1 if [e for e in g.close() if 'pageerror' in e] else 0)
