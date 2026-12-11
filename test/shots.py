import sys, json, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
OUT = ROOT / 'test' / 'out'
OUT.mkdir(parents=True, exist_ok=True)
mode = sys.argv[1] if len(sys.argv) > 1 else 'desktop'

ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl']

def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS, headless=True)
        if mode == 'phone':
            ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        page = ctx.new_page()
        logs = []
        page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
        page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
        page.add_init_script('window.__NOLOOP = true;')
        page.goto(URL)
        page.wait_for_timeout(800)
        ok = page.evaluate('!!window.__ib')
        print('booted:', ok)
        if not ok:
            print('\n'.join(logs)); b.close(); return
        def step(n, dt=1/30):
            page.evaluate(f'(()=>{{for(let i=0;i<{n};i++)window.__ib.tick({dt});window.__ib.render();}})()')
        def shot(name):
            page.screenshot(path=str(OUT / f'{mode}_{name}.png'))
            print('shot', name)
        step(5); shot('01_title')
        page.evaluate('window.__ib.startGame()'); page.wait_for_timeout(600)
        step(20); shot('02_foot')
        info = page.evaluate('(()=>{const ib=window.__ib;return {cars:ib.cars.length,peds:ib.peds.length,p:[ib.player.x,ib.player.z],near:!!ib.nearestCar(),state:ib.G.state}})()')
        print('info', info)
        # walk toward the car (west)
        page.evaluate("window.__ib.keys.KeyW=true"); step(8); page.evaluate("window.__ib.keys.KeyW=false")
        step(4); shot('03_walk')
        r = page.evaluate("(()=>{const ib=window.__ib;const c=ib.nearestCar();if(c){ib.enterCar(c);return c.model}return null})()")
        print('entered', r)
        step(10); shot('04_incar')
        # drive: reverse out then forward
        page.evaluate("window.__ib.keys.KeyW=true"); step(25); page.evaluate("window.__ib.keys.KeyD=true"); step(16); page.evaluate("window.__ib.keys.KeyD=false")
        step(70); shot('05_driving')
        st = page.evaluate("(()=>{const c=window.__ib.player.car;return c?{x:c.x,z:c.z,spd:c.spd,hp:c.hp}:null})()")
        print('car', st)
        page.evaluate("window.__ib.keys.KeyW=false")
        page.evaluate("window.__ib.addHeat(2.2)"); step(120); shot('06_police')
        pol = page.evaluate("window.__ib.cars.filter(c=>c.mode==='police').map(c=>[Math.round(c.x),Math.round(c.z),Math.round(c.spd)])")
        print('police', pol, 'heat', page.evaluate('window.__ib.heatLevel()'))
        page.evaluate("window.__ib.G.heat=0;for(const c of window.__ib.cars)if(c.mode==='police')c.chase=false")
        page.evaluate("window.__ib.G.hour=21.5"); step(10); shot('07_night')
        page.evaluate("window.__ib.G.hour=18.6"); step(4); shot('08_sunset')
        page.evaluate("window.__ib.startMission('race')"); step(20); shot('09_race')
        print('MS', page.evaluate("(()=>{const m=window.__ib.getMS();return m?{k:m.k,t:m.t,text:m.text}:null})()"))
        page.evaluate("window.__ib.openMap()"); page.wait_for_timeout(100); shot('10_map')
        page.evaluate("window.__ib.closeMap()")
        # crash test: drive into a wall hard
        page.evaluate("(()=>{const c=window.__ib.player.car;c.hp=5;})()")
        page.evaluate("window.__ib.keys.KeyW=true"); step(90); page.evaluate("window.__ib.keys.KeyW=false"); step(30); shot('11_after')
        print('state', page.evaluate("(()=>{const ib=window.__ib;return {st:ib.G.state,car:!!ib.player.car,hp:ib.player.hp,money:ib.G.money}})()"))
        page.evaluate("window.__ib.setPaused(true)"); page.wait_for_timeout(100); shot('12_pause')
        errs = [l for l in logs if 'error' in l.lower() and 'fonts.g' not in l and 'ERR_' not in l]
        print('LOGS:'); print('\n'.join(logs[-30:]))
        print('ERRORS:', len(errs))
        b.close()

run()
