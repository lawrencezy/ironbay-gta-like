# Headless smoke test of the built game: boots, renders, starts, drives. Usage: python3 test/smoke.py
import sys, time, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test' / 'out'; OUT.mkdir(parents=True, exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
# v0.7.0 appended 11 colliders (kiosks, the marina stand, the heli kiosk, the property boards), 65 palm trunks (66_q12_palms.js) and one parking spot (the taxi at the safehouse);
# the first 2722 colliders and 97 spots hash the same as v0.5.0-v0.6.2
WORLD_SIG = 'col 2798:5055243 spots 98:87194 glow 1103:1054157 bench 171:143866'
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--disable-default-apps']

def run(page, js, arg=None):
    return page.evaluate(js, arg)

def adv(page, sec, dt=1/30):
    page.evaluate("([s,dt])=>{for(let i=0;i<Math.round(s/dt);i++)__ib.tick(dt);__ib.render(dt);}", [sec, dt])

def main():
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        ctx.add_init_script('window.__NOLOOP=true;localStorage.clear();')
        page = ctx.new_page()
        page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        t0 = time.time(); page.goto(URL); page.wait_for_function('window.__ib', timeout=60000)
        print('boot %.1fs' % (time.time() - t0))
        info = run(page, "()=>({q:__ib.Q().name,rt:__ib.RT.ok,hdr:__ib.RT.hdr,ms:!!__ib.RT.ms,sh:__ib.SH.size,cars:__ib.cars.length,peds:__ib.peds.length})")
        print('init', info)
        adv(page, 0.5); page.screenshot(path=str(OUT / 's_title.png'))
        page.click('#go'); page.wait_for_timeout(500)
        adv(page, 3.0)
        st = run(page, "()=>({state:__ib.G.state,story:__ib.G.story,dlg:__ib.DLG.cur&&__ib.DLG.cur.text,call:__ib.DLG.call,ms:__ib.getMS()&&__ib.getMS().title,px:__ib.player.x,pz:__ib.player.z})")
        # the generated city must stay where it was in v0.5.0 (see HOOKS.ib.worldSig in src/24_facade.js)
        sig = run(page, "()=>__ib.worldSig()")
        if sig != WORLD_SIG: errs.append('pageerror: THE CITY MOVED - a seeded generator draws differently. got ' + sig)
        print('city signature', 'ok' if sig == WORLD_SIG else 'CHANGED')
        print('after start', st)
        page.screenshot(path=str(OUT / 's_start.png'))
        adv(page, 6.0)
        st = run(page, "()=>({dlg:__ib.DLG.cur&&__ib.DLG.cur.text,ms:__ib.getMS()&&[__ib.getMS().title,__ib.getMS().text],near:!!__ib.nearestCar()})")
        print('story', st)
        run(page, "()=>__ib.act('enter')"); adv(page, 0.5)
        print('in car', run(page, "()=>!!__ib.player.car&&__ib.player.car.model"))
        run(page, "()=>{__ib.keys.KeyW=true}")
        speeds = []
        for i in range(8):
            adv(page, 0.5)
            speeds.append(run(page, "()=>__ib.player.car?Math.round(__ib.player.car.spd*3.6):-1"))
        print('kmh each 0.5s', speeds)
        page.screenshot(path=str(OUT / 's_drive.png'))
        run(page, "()=>{__ib.keys.KeyW=false;__ib.keys.KeyS=true}"); adv(page, 2.0)
        print('after brake kmh', run(page, "()=>Math.round(__ib.player.car.spd*3.6)"))
        run(page, "()=>{__ib.keys.KeyS=false}")
        for q in (0, 1, 2):
            run(page, "q=>__ib.setQ(q)", q); adv(page, 0.2)
            page.screenshot(path=str(OUT / ('s_q%d.png' % q)))
        # perf of one tick+render at high quality
        ms = run(page, "()=>{const t=performance.now();for(let i=0;i<10;i++){__ib.tick(1/30);__ib.render(1/30);}return (performance.now()-t)/10}")
        print('ms per tick+render (swiftshader, q2): %.1f' % ms)
        b.close()
    print('ERRORS:' if errs else 'no errors')
    for e in errs[:30]: print('  ', e)
    return 1 if any(e.startswith('pageerror') for e in errs) else 0

if __name__ == '__main__':
    sys.exit(main())
