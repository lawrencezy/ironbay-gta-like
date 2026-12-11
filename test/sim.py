import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'index.html').as_uri()
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS, headless=True)
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script('window.__NOLOOP = true;')
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate('window.__ib.startGame()'); pg.wait_for_timeout(500)
    # simulate 60 s of game time without rendering, measure JS cost
    r = pg.evaluate('''(()=>{const ib=window.__ib;const t0=performance.now();
      const ids=ib.cars.filter(c=>c.mode==='traffic').slice(0,6).map(c=>c.id);
      const start={};for(const c of ib.cars)start[c.id]=[c.x,c.z];
      let maxCars=0,maxPeds=0;
      for(let i=0;i<1800;i++){ib.tick(1/30);maxCars=Math.max(maxCars,ib.cars.length);maxPeds=Math.max(maxPeds,ib.peds.length);}
      const ms=(performance.now()-t0)/1800;
      const modes={};for(const c of ib.cars)modes[c.mode]=(modes[c.mode]||0)+1;
      const blocked=ib.cars.filter(c=>c.mode==='traffic'&&c.blocked>5).length;
      const moving=ib.cars.filter(c=>c.mode==='traffic'&&c.v>2).length;
      const pstates={};for(const p of ib.peds)pstates[p.state]=(pstates[p.state]||0)+1;
      return {msPerTick:+ms.toFixed(3),maxCars,maxPeds,modes,blocked,moving,pstates,hour:ib.G.hour.toFixed(2)};})()''')
    print(json.dumps(r, ensure_ascii=False))
    # player drives around with steering noise for 40 s
    r2 = pg.evaluate('''(()=>{const ib=window.__ib;ib.enterCar(ib.nearestCar());let crashes=0,maxV=0;const t0=performance.now();
      for(let i=0;i<1200;i++){ib.keys.KeyW=true;ib.keys.KeyA=(i%180)>150;ib.keys.KeyD=(i%240)>215;ib.tick(1/30);const c=ib.player.car;if(c)maxV=Math.max(maxV,c.spd);}
      ib.keys.KeyW=ib.keys.KeyA=ib.keys.KeyD=false;const c=ib.player.car;
      return {ms:+((performance.now()-t0)/1200).toFixed(3),inCar:!!c,hp:c?Math.round(c.hp):null,maxKmh:Math.round(maxV*3.6),pos:c?[Math.round(c.x),Math.round(c.z)]:null,heat:ib.G.heat.toFixed(2),state:ib.G.state};})()''')
    print(json.dumps(r2, ensure_ascii=False))
    # heist + delivery mission sanity
    r3 = pg.evaluate('''(()=>{const ib=window.__ib;const out={};for(const k of ['del','taxi','race','heist']){ib.G.state='play';const m0=ib.getMS();if(m0){}
       ib.startMission(k);const m=ib.getMS();out[k]=m?{title:m.title,text:m.text,limit:m.limit||0,target:m.target?[Math.round(m.target.x),Math.round(m.target.z)]:null}:null;
       if(m){/* abort */ m.t=0.01;m.timed=true;ib.tick(1/30);} }return out;})()''')
    print(json.dumps(r3, ensure_ascii=False))
    print('pageerrors:', errs)
    b.close()
