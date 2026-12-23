# Real GPU check. This script runs on one of the owner's computers, sent there through lawrencezy/win-ai-2 (skill win-ai-devbox):
#   cd <win-ai-2> && export RELAY_BY=ironbay
#   python relay/ctl.py run <ironbay>/test/realgpu.job.json --attach <ironbay>/dist/index.html <ironbay>/test/realgpu.py --timeout 900 --get
# It opens the built game in headless Chrome on the real graphics card, plays three scenes at the three quality levels and on a
# phone-sized screen, and prints frame rates, the cost of one frame, start-up time and every shader or page error.
# The last line is `REALGPU OK` or `REALGPU FAIL: why` (the job expects the first). Pictures of each scene go to the out directory.
# Usage on the computer: python realgpu.py OUT_DIR index.html [other.html ...]   (more builds are measured the same way, to compare)
import sys, json, time, pathlib, platform
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
BUILDS = [pathlib.Path(a).resolve() for a in sys.argv[2:]]
ARGS = ['--ignore-gpu-blocklist', '--disable-background-networking', '--no-first-run'] + (['--use-angle=metal'] if platform.system() == 'Darwin' else [])
NOISE = ('ERR_', 'GPU stall due to ReadPixels', 'GL Driver Message', 'fonts.g')
RENDERER = "()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g&&g.getExtension('WEBGL_debug_renderer_info');return g?(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'webgl2, renderer hidden'):'no webgl2';}"
# frame times of the game's own loop over `n` frames
FRAMES = "(n)=>new Promise(res=>{const t=[];let last=performance.now();function f(now){t.push(now-last);last=now;if(t.length<n)requestAnimationFrame(f);else{t.shift();t.sort((a,b)=>a-b);const s=t.reduce((a,b)=>a+b,0);res({fps:+(1000*t.length/s).toFixed(1),p95:+t[Math.floor(t.length*0.95)].toFixed(1),max:+t[t.length-1].toFixed(1)});}}requestAnimationFrame(f);})"
QUIET = "()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.G.weatherT=1e9;}"
SCENES = {
    # downtown by day: the player's car drives a loop through traffic by itself
    'day': """()=>{const I=__ib;I.G.hour=15;I.G.weather=0;I.G.wet=0;I.G.rainK=0;if(I.player.car)I.exitCar(true);
      const c=I.spawnCarNear('sports',6*56+1.5,3*56,0);I.player.x=c.x+2.5;I.player.z=c.z;I.enterCar(c);
      const R=[[6,3],[6,6],[9,6],[9,3],[6,3]].map(p=>[p[0]*56,p[1]*56]);c.mode='ai';c.route=[];for(let r=0;r<8;r++)for(const p of R)c.route.push(p);c.wi=1;c.wr=9;c.maxV=24;c.driver=true;}""",
    # the same loop on a rainy night with five stars: police, lamps, wet road
    'rain_chase': """()=>{const I=__ib;I.G.hour=22;I.G.weather=2;I.G.wet=1;I.G.rainK=1;I.G.cloud=0.9;I.addHeat(5);}""",
    # on foot in the night market: the crowd
    'market': """()=>{const I=__ib;I.G.hour=21;I.G.weather=0;I.G.wet=0;I.G.rainK=0;I.G.heat=0;if(I.player.car)I.exitCar(true);I.player.x=5*56+28;I.player.z=9*56+20;I.player.h=0;}""",
    # a gunfight in the street: eight gang members, the trigger held down, nobody allowed to die
    'gunfight': """()=>{const I=__ib,P=I.player;I.G.hour=18.3;I.G.heat=0;if(P.car)I.exitCar(true);P.x=112;P.z=112;P.vx=P.vz=0;I.giveGun('smg',900);I.G.wi='smg';I.btn.fire=true;
      const T=[];for(let i=0;i<8;i++){const a=0.6+(i-3.5)*0.16,q=I.makeShooter(P.x+Math.sin(a)*(10+i%3*3),P.z+Math.cos(a)*(10+i%3*3),'thug',i%2?'smg':'pistol');q.alert=true;T.push(q);}
      I.cam.yaw=0.6;window.__gf=setInterval(()=>{P.hp=100;I.G.heat=0;I.G.arms.smg.ammo=900;I.cam.dragT=2;for(const q of T)if(!q.ko)q.hp=60;},50);}""",
}
fails = []; report = {}

def errors_of(page, bag, label):
    page.on('pageerror', lambda e: bag.append(label + ' pageerror: ' + str(e)[:300]))
    page.on('console', lambda m: bag.append(label + ' console.' + m.type + ': ' + m.text[:300]) if m.type == 'error' and not any(n in m.text for n in NOISE) else None)

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', headless=True, args=ARGS)
    for build in BUILDS:
        name = build.stem; r = report[name] = {}; errs = []
        # --- the game's own loop on a desktop-sized page ---
        ctx = b.new_context(viewport={'width': 1280, 'height': 720}); ctx.add_init_script('try{localStorage.clear()}catch(e){}')
        page = ctx.new_page(); errors_of(page, errs, name)
        t0 = time.time(); page.goto(build.as_uri())
        try: page.wait_for_function('window.__ib', timeout=90000)
        except Exception as e: fails.append(name + ': the game did not start (' + str(e)[:120] + ') ' + ' | '.join(errs[:3])); ctx.close(); continue
        r['boot_s'] = round(time.time() - t0, 2); r['renderer'] = page.evaluate(RENDERER); r['version'] = page.evaluate("()=>(document.getElementById('ver')||{}).textContent||''")
        if 'swiftshader' in r['renderer'].lower() or 'llvmpipe' in r['renderer'].lower(): fails.append(name + ': not a real graphics card: ' + r['renderer'])
        page.evaluate("()=>__ib.startGame()"); page.wait_for_timeout(900); page.evaluate(QUIET)
        for scene, js in SCENES.items():
            page.evaluate(js); page.wait_for_timeout(2500); row = {}
            for q in (2, 1, 0):
                page.evaluate("q=>__ib.setQ(q)", q); page.wait_for_timeout(700); row['q%d' % q] = page.evaluate(FRAMES, 180)
            page.evaluate("()=>__ib.setQ(2)"); page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / ('gpu_%s_%s.jpg' % (name, scene))), type='jpeg', quality=82)
            r[scene] = row
            if row['q2']['fps'] < 50: fails.append('%s: %s at high quality runs at %s fps' % (name, scene, row['q2']['fps']))
        page.evaluate("()=>{clearInterval(window.__gf);__ib.btn.fire=false;}"); ctx.close()
        # --- a phone in landscape (844 x 390 at 3x, touch): the quality the game picks by itself ---
        ctx = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=3, is_mobile=True, has_touch=True); ctx.add_init_script('try{localStorage.clear()}catch(e){}')
        page = ctx.new_page(); errors_of(page, errs, name + ' phone'); page.goto(build.as_uri()); page.wait_for_function('window.__ib', timeout=90000)
        page.evaluate("()=>__ib.startGame()"); page.wait_for_timeout(900); page.evaluate(QUIET); page.evaluate(SCENES['day']); page.wait_for_timeout(2500)
        r['phone_day'] = dict(page.evaluate(FRAMES, 180), q=page.evaluate("()=>__ib.G.qi"))
        page.screenshot(path=str(OUT / ('gpu_%s_phone.jpg' % name)), type='jpeg', quality=82); ctx.close()
        # --- the cost of one frame with the loop stopped: 40 x (step + draw), then wait for the card ---
        ctx = b.new_context(viewport={'width': 1280, 'height': 720}); ctx.add_init_script('window.__NOLOOP=true;try{localStorage.clear()}catch(e){}')
        page = ctx.new_page(); errors_of(page, errs, name + ' cost'); page.goto(build.as_uri()); page.wait_for_function('window.__ib', timeout=90000)
        page.evaluate("()=>__ib.startGame()"); page.wait_for_timeout(600); page.evaluate(QUIET)
        cost = {}
        for scene in ('day', 'rain_chase'):
            page.evaluate(SCENES[scene]); page.evaluate("()=>{for(let i=0;i<90;i++)__ib.tick(1/30);__ib.setQ(2);__ib.render(1/30);}")
            cost[scene] = page.evaluate("""()=>{const g=document.getElementById('gl').getContext('webgl2'),px=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);
              const t=performance.now();for(let i=0;i<40;i++){__ib.tick(1/60);__ib.render(1/60);}g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return +((performance.now()-t)/40).toFixed(2);}""")
        r['ms_per_frame_q2'] = cost; ctx.close()
        r['errors'] = errs[:12]
        if errs: fails.append('%s: %d errors, first: %s' % (name, len(errs), errs[0]))
    b.close()
for name, r in report.items():   # a few short lines: fps (95th-percentile frame time in ms) at high / medium / low quality
    print('%s %s | %s | start %ss' % (name, r.get('version', ''), r.get('renderer', '')[:70], r.get('boot_s')))
    for scene in SCENES:
        if scene in r: print('  %-11s' % scene + '  '.join('%s %s fps (p95 %s ms)' % (k, v['fps'], v['p95']) for k, v in r[scene].items()))
    if 'phone_day' in r: print('  phone day   q%(q)s %(fps)s fps (p95 %(p95)s ms)' % r['phone_day'])
    if 'ms_per_frame_q2' in r: print('  one frame at high quality: ' + ', '.join('%s %s ms' % kv for kv in r['ms_per_frame_q2'].items()))
    for e in r.get('errors', []): print('  ERROR ' + e)
print('REALGPU OK' if not fails else 'REALGPU FAIL: ' + ' ; '.join(fails))
sys.exit(1 if fails else 0)
