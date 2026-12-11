import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
OUT = ROOT / 'test' / 'out'
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS, headless=True)
    errs = []
    def mk(vp, mobile):
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script('window.__NOLOOP = true;'); pg.goto(URL); pg.wait_for_timeout(600); return pg
    st = lambda pg, n: pg.evaluate(f'(()=>{{for(let i=0;i<{n};i++)window.__ib.tick(1/30);window.__ib.render();}})()')
    pg = mk({'width': 1280, 'height': 720}, False)
    st(pg, 4); pg.screenshot(path=str(OUT / 'f_title.png'))
    pg.evaluate('window.__ib.startGame()'); pg.wait_for_timeout(500)
    pg.evaluate("(()=>{const ib=window.__ib;ib.player.x=372;ib.player.z=262;ib.cam.yaw=0.5;ib.cam.ptch=0.25;})()")
    st(pg, 20); pg.screenshot(path=str(OUT / 'f_downtown.png'))
    pg.evaluate("(()=>{const ib=window.__ib;ib.player.x=210;ib.player.z=612;ib.cam.yaw=0.1;ib.cam.ptch=0.15;ib.G.hour=19.0;})()")
    st(pg, 20); pg.screenshot(path=str(OUT / 'f_beach_dusk.png'))
    pg2 = mk({'width': 390, 'height': 844}, True)
    pg2.evaluate('window.__ib.startGame()'); pg2.wait_for_timeout(500); st(pg2, 10)
    pg2.evaluate("window.__ib.startMission('del')"); st(pg2, 5)
    pg2.screenshot(path=str(OUT / 'f_portrait.png'))
    pg2.evaluate("window.__ib.setPaused(true)"); pg2.wait_for_timeout(100); pg2.screenshot(path=str(OUT / 'f_portrait_pause.png'))
    print('pageerrors:', errs)
    b.close()
