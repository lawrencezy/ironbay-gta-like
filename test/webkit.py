# The game in Safari's engine (Playwright WebKit) on an iPhone-sized touch screen, lying and standing. Runs on the owner's Mac through
# lawrencezy/win-ai-2 (skill win-ai-devbox), fetches the engine into a temporary folder and removes it again:
#   cd <win-ai-2> && export RELAY_BY=ironbay
#   python relay/ctl.py run <ironbay>/test/webkit.job.json --attach <ironbay>/dist/index.html <ironbay>/test/realgpu.py <ironbay>/test/webkit.py --timeout 560 --get
# It plays the gunfight of realgpu.py and prints the frame rate, how often the hit mark / the hurt arc / the white flash were on, and every
# page error. The last line is `WEBKIT OK` or `WEBKIT FAIL why`; the pictures go to the out directory.
# It is Safari's engine on a Mac, not a real iPhone: the speed says nothing about a phone.
# Usage on the computer: python webkit.py OUT_DIR index.html|https://... realgpu.py
import sys, pathlib, re
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
URL = sys.argv[2] if sys.argv[2].startswith('http') else pathlib.Path(sys.argv[2]).resolve().as_uri()
SCENE = re.search(r"'gunfight': \"\"\"(.*?)\"\"\"", open(sys.argv[3], encoding='utf-8').read(), re.S).group(1)
WATCH = """()=>new Promise(done=>{const I=__ib,x=document.getElementById('gfX'),t=[];let last=performance.now(),X=0,A=0,W=0;
  function f(now){t.push(now-last);last=now;if(+x.style.opacity>0.5)X++;if(I.GF.elA.some(e=>+e.style.opacity>0.3))A++;if(I.peds.some(q=>q.hitT!=null&&I.G.simT-q.hitT<0.05))W++;
    if(t.length<240)return requestAnimationFrame(f);t.shift();t.sort((a,b)=>a-b);
    done({fps:Math.round(1000*t.length/t.reduce((a,b)=>a+b,0)),p95:Math.round(t[Math.floor(t.length*0.95)]),mark:X,arc:A,flash:W,n:I.GF.n,quality:I.G.qi,ver:document.getElementById('ver').textContent,audio:I.AU.ctx&&I.AU.ctx.state});}
  requestAnimationFrame(f);})"""
bad = []
with sync_playwright() as pw:
    b = pw.webkit.launch(headless=True); print('webkit', b.version, URL[:80])
    for tag, w, h in (('lying', 844, 390), ('standing', 390, 844)):
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True); p = ctx.new_page()
        p.on('pageerror', lambda e: bad.append(tag + ' pageerror ' + str(e)[:300]))
        p.on('console', lambda m: bad.append(tag + ' console ' + m.text[:200]) if m.type == 'error' and 'fonts.g' not in m.text and 'Failed to load' not in m.text else None)
        p.goto(URL); p.wait_for_function('window.__ib', timeout=90000); p.evaluate("()=>__ib.startGame()"); p.wait_for_timeout(1200)
        p.evaluate("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;}"); p.evaluate(SCENE); p.wait_for_timeout(1500)
        r = p.evaluate(WATCH); print(tag, r)
        if min(r['mark'], r['arc'], r['flash'], r['n']['hit']) <= 5: bad.append(tag + ' marks missing')
        p.screenshot(path=str(OUT / ('webkit_%s.jpg' % tag)), type='jpeg', quality=82); ctx.close()
    b.close()
print('WEBKIT OK' if not bad else 'WEBKIT FAIL ' + '; '.join(bad[:6]))
