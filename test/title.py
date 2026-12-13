# The title screen's three shots (skyline, a car coming toward the camera, a street corner), two moments of each, with the
# title text over them as a visitor sees it -> test/out/title_reel.png.  Usage: python3 title.py [phone]
import sys, io
from PIL import Image
from ib import Game, OUT
phone = 'phone' in sys.argv
W, H = (844, 390) if phone else (1280, 720)
g = Game(W, H, touch=phone, mobile=phone, scale=1)
TIMES = [1.5, 7, 11, 18, 23, 31]   # seconds on the title screen; the shot changes at 9, 21, 33 ...
sheet = Image.new('RGB', (W // 2 * 3, H // 2 * 2)); now = 0
for i, t in enumerate(TIMES):
    g.adv(t - now); now = t
    info = g.js("()=>({k:Math.floor((__ib.G.simT+3)/12)%3,cars:__ib.cars.length,cam:[__ib.cam.x,__ib.cam.y,__ib.cam.z].map(v=>Math.round(v))})")
    print('t=%s' % t, info)
    sheet.paste(Image.open(io.BytesIO(g.p.screenshot())).resize((W // 2, H // 2)), ((i % 3) * (W // 2), (i // 3) * (H // 2)))
sheet.save(OUT / 'title_reel.png'); print('saved title_reel')
sys.exit(1 if [e for e in g.close() if 'pageerror' in e] else 0)
