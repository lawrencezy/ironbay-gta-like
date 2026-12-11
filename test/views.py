import sys, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
OUT = ROOT / 'test' / 'out'
OUT.mkdir(parents=True, exist_ok=True)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
which = sys.argv[1] if len(sys.argv) > 1 else 'all'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS, headless=True)
    def page_for(phone):
        if phone:
            ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        pg = ctx.new_page()
        logs = []
        pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None)
        pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
        pg.add_init_script('window.__NOLOOP = true;')
        pg.goto(URL); pg.wait_for_timeout(600)
        return pg, logs
    def step(pg, n, dt=1/30):
        pg.evaluate(f'(()=>{{for(let i=0;i<{n};i++)window.__ib.tick({dt});window.__ib.render();}})()')

    if which in ('all', 'night'):
        pg, logs = page_for(False)
        pg.evaluate('window.__ib.startGame()'); pg.wait_for_timeout(500); step(pg, 3)
        pg.evaluate("(()=>{const ib=window.__ib;ib.player.x=82;ib.player.z=158;ib.cam.yaw=Math.PI;ib.G.hour=22;})()")
        step(pg, 30); pg.screenshot(path=str(OUT / 'v_night_street.png')); print('night ok')
        pg.evaluate("(()=>{const ib=window.__ib;ib.player.x=300;ib.player.z=600;ib.cam.yaw=0;ib.cam.ptch=0.35;})()")
        step(pg, 30); pg.screenshot(path=str(OUT / 'v_night_beach.png'))
        pg.evaluate("(()=>{const ib=window.__ib;ib.G.hour=11;})()"); step(pg, 5); pg.screenshot(path=str(OUT / 'v_day_beach.png'))
        pg.evaluate("(()=>{const ib=window.__ib;ib.player.x=624;ib.player.z=300;ib.cam.yaw=Math.PI/2;ib.cam.ptch=0.3;})()")
        step(pg, 20); pg.screenshot(path=str(OUT / 'v_day_docks.png'))
        print('\n'.join(logs))
    if which in ('all', 'chase'):
        pg, logs = page_for(False)
        pg.evaluate('window.__ib.startGame()'); pg.wait_for_timeout(500); step(pg, 3)
        pg.evaluate("(()=>{const ib=window.__ib;ib.enterCar(ib.nearestCar());})()")
        pg.evaluate("window.__ib.keys.KeyS=true"); step(pg, 25); pg.evaluate("window.__ib.keys.KeyS=false")
        pg.evaluate("window.__ib.addHeat(3.1)")
        # drive north along the street for a while
        pg.evaluate("window.__ib.keys.KeyW=true")
        for i in range(12):
            step(pg, 15)
            info = pg.evaluate("(()=>{const ib=window.__ib,c=ib.player.car;return {x:Math.round(c.x),z:Math.round(c.z),h:+c.h.toFixed(2),v:Math.round(c.spd),hp:Math.round(c.hp),pol:ib.cars.filter(o=>o.mode==='police').map(o=>Math.round(Math.hypot(o.x-c.x,o.z-c.z)))}})()")
            print(info)
        pg.screenshot(path=str(OUT / 'v_chase.png'))
        pg.evaluate("window.__ib.keys.KeyW=false")
        step(pg, 120)
        print('bust', pg.evaluate("window.__ib.G.bustT"), pg.evaluate("window.__ib.G.state"))
        pg.screenshot(path=str(OUT / 'v_chase2.png'))
        print('\n'.join(logs))
    if which in ('all', 'phone'):
        pg, logs = page_for(True)
        step(pg, 3); pg.screenshot(path=str(OUT / 'v_phone_title.png'))
        pg.evaluate('window.__ib.startGame()'); pg.wait_for_timeout(500); step(pg, 10)
        pg.screenshot(path=str(OUT / 'v_phone_foot.png'))
        pg.evaluate("(()=>{const ib=window.__ib;ib.enterCar(ib.nearestCar());ib.btn.A=true;})()")
        pg.evaluate("window.__ib.keys.KeyW=true"); step(pg, 40)
        pg.screenshot(path=str(OUT / 'v_phone_car.png'))
        print('\n'.join(logs))
    b.close()
