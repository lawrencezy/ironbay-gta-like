# Free camera: pictures of the city from any point, without the HUD -> test/out/cam_<name>.png (several views are pasted into one sheet).
# Usage: python3 cam.py name x,y,z,tx,ty,tz [x,y,z,tx,ty,tz ...] [hour=15] [w=0|1|2 weather] [q=2] [size=960x540] [fov=1.0] [sim=3 seconds of city life first] [cols=2]
import sys, io
from PIL import Image
from ib import Game, OUT
args = sys.argv[1:]; opt = dict(a.split('=') for a in args if '=' in a)
name = args[0]; views = [[float(v) for v in a.split(',')] for a in args[1:] if '=' not in a]
W, H = (int(v) for v in opt.get('size', '960x540').split('x')); cols = int(opt.get('cols', 2 if len(views) > 1 else 1))
g = Game(W, H); g.start()
wth = int(opt.get('w', 0))
g.js("([h,w,q])=>{const I=__ib;I.G.hour=h;I.G.weather=w;I.G.weatherT=1e9;I.G.wet=w>=2?1:0;I.G.cloud=w?0.85:0.3;I.G.rainK=w>=2?1:0;I.setQ(q);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.setCallWait(1e9);document.getElementById('hud').hidden=true;}",
     [float(opt.get('hour', 15)), wth, int(opt.get('q', 2))])
rows = (len(views) + cols - 1) // cols; sheet = Image.new('RGB', (W * cols, H * rows))
for i, v in enumerate(views):
    # move the player (unseen, under the camera) so that traffic and people are placed round the view, let the city run, then look
    g.js("([x,y,z,tx,ty,tz])=>{const I=__ib;if(I.player.car)I.exitCar(true);I.player.x=tx;I.player.z=tz;I.player.y=-50;I.player.vx=I.player.vz=0;I.G.noCol=true;}", v)
    hour = g.js("()=>__ib.G.hour"); g.adv(float(opt.get('sim', 3))); g.js("(h)=>{__ib.G.hour=h}", hour)
    g.js("([x,y,z,tx,ty,tz,fov])=>{const I=__ib,c=I.cam;I.player.y=-50;c.x=x;c.y=y;c.z=z;c.tx=tx;c.ty=ty;c.tz=tz;c.fov=fov;I.render(1/30);}", v + [float(opt.get('fov', 1.0))])
    sheet.paste(Image.open(io.BytesIO(g.p.screenshot())), ((i % cols) * W, (i // cols) * H))
sheet.save(OUT / ('cam_' + name + '.png')); print('saved cam_' + name)
sys.exit(1 if [e for e in g.close() if 'pageerror' in e] else 0)
