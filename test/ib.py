# Shared helpers for the headless tests (Playwright + Chrome with SwiftShader).
import os, pathlib, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test' / 'out'; OUT.mkdir(parents=True, exist_ok=True)
URL = os.environ.get('IB_URL') or (ROOT / 'dist' / 'index.html').as_uri()   # IB_URL=file:///other/build/index.html runs the same test on another build
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--disable-default-apps']
NOISE = ('ERR_TUNNEL_CONNECTION_FAILED', 'GPU stall due to ReadPixels', 'GL Driver Message')

class Game:
    def __init__(self, w=1280, h=720, touch=False, mobile=False, scale=1, save=None):
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        self.ctx = self.b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=mobile, device_scale_factor=scale)
        init = 'window.__NOLOOP=true;localStorage.clear();'
        if save: init += 'localStorage.setItem("ironbay.save.v2",%r);' % save
        self.ctx.add_init_script(init)
        self.p = self.ctx.new_page(); self.errs = []
        self.p.on('pageerror', lambda e: self.errs.append('pageerror: ' + str(e)))
        self.p.on('console', lambda m: self.errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') and not any(n in m.text for n in NOISE) else None)
        self.p.goto(URL); self.p.wait_for_function('window.__ib', timeout=60000)
    def js(self, code, arg=None): return self.p.evaluate(code, arg)
    def adv(self, sec, dt=1/30):
        self.js("([s,dt])=>{for(let i=0;i<Math.round(s/dt);i++)__ib.tick(dt);__ib.render(dt);}", [sec, dt])
    def start(self):
        self.js("()=>__ib.startGame()"); self.p.wait_for_timeout(450); self.adv(0.1)
    def shot(self, name):
        self.js("()=>__ib.render(1/30)"); self.p.screenshot(path=str(OUT / (name + '.png')))
    def close(self):
        self.b.close(); self.pw.stop()
        bad = [e for e in self.errs]
        if bad: print('ERRORS:'); [print('  ', e) for e in bad[:20]]
        return bad
