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
    r = pg.evaluate('''(()=>{const ib=window.__ib,out=[];const T=n=>{for(let i=0;i<n;i++)ib.tick(1/30)};
      const tp=(x,z)=>{const c=ib.player.car;if(c){c.x=x;c.z=z;c.vx=c.vz=0;}else{ib.player.x=x;ib.player.z=z;}};
      ib.enterCar(ib.nearestCar());T(5);
      // delivery
      ib.startMission('del');let m=ib.getMS();const m0=ib.G.money;tp(m.target.x+2,m.target.z);T(10);out.push(['del',!ib.getMS(),ib.G.money-m0]);
      // taxi
      for(const s of ib.SITES)s.cd=0;
      ib.startMission('taxi');m=ib.getMS();tp(m.target.x+3,m.target.z);T(15);m=ib.getMS();out.push(['taxi-stage',m&&m.stage,m&&m.text]);
      const m1=ib.G.money;tp(m.target.x+3,m.target.z);T(10);out.push(['taxi',!ib.getMS(),ib.G.money-m1]);
      // race
      for(const s of ib.SITES)s.cd=0;
      ib.startMission('race');m=ib.getMS();const n=m.cps.length;const m2=ib.G.money;
      for(let i=0;i<n;i++){const cp=ib.getMS()&&ib.getMS().cps[i];if(!cp)break;tp(cp.x,cp.z);T(3);}
      out.push(['race',!ib.getMS(),ib.G.money-m2,n]);
      // heist
      for(const s of ib.SITES)s.cd=0;
      ib.exitCar(true);T(3);
      ib.startMission('heist');m=ib.getMS();const car=m.car;ib.player.x=car.x+2.2;ib.player.z=car.z;T(3);
      const nc=ib.nearestCar();out.push(['heist-near',nc===car]);ib.enterCar(car);T(3);m=ib.getMS();out.push(['heist-stage',m&&m.stage,ib.heatLevel()]);
      const m3=ib.G.money;tp(579.5-5,286);T(10);out.push(['heist',!ib.getMS(),ib.G.money-m3,!!ib.player.car,ib.cars.includes(car)]);
      return out;})()''')
    for row in r: print(row)
    print('pageerrors:', errs)
    b.close()
