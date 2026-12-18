# The "fun" features: stunt jumps, the delivery and ambulance activities, the phone panel, the camera extras.
# Usage: python3 fun.py [stunts] [acts] [phone] [cam]   (no argument: everything)
import sys
from ib import Game
parts = set(sys.argv[1:]) or {'stunts', 'acts', 'phone', 'cam'}
ok = True
def report(name, cond, extra=''):
    global ok
    print('%-12s %s %s' % (name, 'OK' if cond else 'FAILED', extra)); ok = ok and bool(cond)
QUIET = "()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=Math.max(I.G.story,1);I.G.heat=0;}"

# ---- stunt jumps: a sports car 40 m before each ramp, full throttle from a sensible speed ----
# Stay 2.5 m left of the canalE centreline to clear the helipad kiosk and parked helicopter.
RUN_UP = """const left=s.id==='canalE'?2.5:0;
  const x=r.x-r.dx*D-r.dz*left,z=r.z-r.dz*D+r.dx*left,h=Math.atan2(r.dx,r.dz);I.player.x=x+2;I.player.z=z;"""
JUMP = """([i,v,D])=>{const I=__ib,s=I.STUNTS[i],r=s.r;I.stuntReset();I.G.heat=0;if(I.player.car)I.exitCar(true);
  """ + RUN_UP + """
  const c=I.spawnCarNear('sports',x,z,h);I.enterCar(c);c.h=h;c.vx=r.dx*v;c.vz=r.dz*v;c.vfs=v;I.cam.yaw=h;
  const m0=I.G.money,n0=Object.keys(I.SJ.done).length;I.keys.KeyW=true;let L=null,slow=1,land=null;
  for(let k=0;k<700;k++){I.tick(1/30);slow=Math.min(slow,I.G.slow);if(I.SJ.cur&&!L)L={v:Math.hypot(c.vx,c.vz)};if(L&&!I.SJ.cur){land={x:c.x,z:c.z};break;}if(!L&&k>200)break;}
  I.keys.KeyW=false;for(let k=0;k<60;k++)I.tick(1/30);
  const res={name:s.name,launch:L&&+(L.v*3.6).toFixed(0),land:land&&[+land.x.toFixed(1),+land.z.toFixed(1)],dist:I.SJ.best[s.id]||0,done:!!I.SJ.done[s.id],cash:I.G.money-m0,slow:+slow.toFixed(2),n:Object.keys(I.SJ.done).length-n0};
  I.exitCar(true);const k=I.cars.indexOf(c);if(k>=0)I.cars.splice(k,1);return res}"""
if 'stunts' in parts:
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start(); g.js(QUIET)
    # m/s at the start and metres before the ramp (the beach run-ups have umbrellas further back)
    setups = [(28, 30), (28, 30), (28, 40), (28, 40), (36, 40), (28, 40), (36, 40), (28, 40), (30, 40), (30, 40)]
    n = g.js("()=>__ib.STUNTS.length")
    for i in range(n):
        r = g.js(JUMP, [i, setups[i][0], setups[i][1]])
        report('jump %d' % (i + 1), r['done'] and r['slow'] < 0.4 and r['cash'] > 0,
               '%s: launch %s km/h, landed %s, %d m, +$%d, slowest %.2fx' % (r['name'], r['launch'], r['land'], r['dist'], r['cash'], r['slow']))
    st = g.js("()=>{const I=__ib;return {n:Object.keys(I.SJ.done).length,saved:JSON.parse(localStorage.getItem('ironbay.stunts')||'{}')}}")
    report('stunt save', st['n'] == n and len(st['saved'].get('done', {})) == n, '%d/%d done, saved %d' % (st['n'], n, len(st['saved'].get('done', {}))))
    # from a standstill with real throttle: the canal crossings in a sports car and in an ordinary sedan with nitro, a bike
    REAL = """([i,model,D,nitro])=>{const I=__ib,s=I.STUNTS[i],r=s.r;I.stuntReset();I.SJ.done={};I.G.heat=0;if(I.player.car)I.exitCar(true);
      """ + RUN_UP + """const c=I.spawnCarNear(model,x,z,h);I.enterCar(c);c.h=h;I.cam.yaw=h;I.G.nitro=1;
      I.keys.KeyW=true;if(nitro)I.keys.ShiftLeft=true;let L=null;for(let k=0;k<900;k++){I.tick(1/30);if(I.SJ.cur&&!L)L=Math.hypot(c.vx,c.vz)*3.6;if(L&&!I.SJ.cur)break;}
      I.keys.KeyW=false;I.keys.ShiftLeft=false;const res={jump:s.name,model,launch:L&&Math.round(L),done:!!I.SJ.done[s.id],hp:Math.round(c.hp)};I.exitCar(true);const k=I.cars.indexOf(c);if(k>=0)I.cars.splice(k,1);return res}"""
    # Start 180 m back (z=260), past the marina clubhouse that blocks the 250 m approach.
    canal_e = g.js("()=>__ib.STUNTS.findIndex(s=>s.id==='canalE')")
    runs = [g.js(REAL, a) for a in ([canal_e, 'sports', 180, 0], [6, 'sedan', 300, 1], [5, 'moto', 100, 0])]
    report('from rest', all(r['done'] and r['hp'] > 80 for r in runs), ', '.join('%s %s %s km/h hp %d' % (r['jump'], r['model'], r['launch'], r['hp']) for r in runs))
    # too slow: no slow motion, no bonus; and a car that comes down on the canal sinks
    g.js("()=>{__ib.SJ.done={};}")
    r = g.js(JUMP, [canal_e, 12, 12])
    report('too slow', not r['done'] and r['slow'] == 1, 'canal jump from 12 m/s, 12 m back: launch %s km/h, no slow motion' % r['launch'])
    sunk = g.js("""()=>{const I=__ib;I.stuntReset();if(I.player.car)I.exitCar(true);const c=I.spawnCarNear('sedan',300,476,0);I.player.x=300;I.player.z=470;I.enterCar(c);
      c.y=4;c.air=true;c.vy=0;for(let k=0;k<40;k++)I.tick(1/30);return {sunk:!!c.sunk,inCar:I.player.car===c}}""")
    report('canal sinks', sunk['sunk'] and not sunk['inCar'], str(sunk))
    # screenshot in the middle of a slow-motion jump (phone landscape)
    g.js("""()=>{const I=__ib,s=I.STUNTS[9],r=s.r,v=34;I.stuntReset();I.SJ.done={};if(I.player.car)I.exitCar(true);const D=40,x=r.x-r.dx*D,z=r.z-r.dz*D,h=Math.atan2(r.dx,r.dz);
      I.player.x=x+2;I.player.z=z;const c=I.spawnCarNear('sports',x,z,h);I.enterCar(c);c.h=h;c.vx=r.dx*v;c.vz=r.dz*v;c.vfs=v;I.cam.yaw=h;I.keys.KeyW=true;I.G.hour=16;
      for(let k=0;k<300&&!I.SJ.cur;k++)I.tick(1/30);}""")
    g.adv(1.6); g.shot('fun_jump_slowmo')
    g.js("()=>{__ib.keys.KeyW=false}")
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

# ---- activities, driven with teleports ----
if 'acts' in parts:
    g = Game(); g.start(); g.js(QUIET)
    g.js("()=>{const I=__ib;I.player.x=I.FOOD.x;I.player.z=I.FOOD.z;I.player.y=0.15}"); g.adv(0.2)
    a = g.js("()=>{const a=__ib.contextAction();return a&&a.label}")
    g.js("()=>__ib.contextAction().fn()"); g.adv(0.2)
    st = g.js("()=>{const M=__ib.getMS();return {k:M&&M.k,text:M&&M.text,orders:M&&M.orders}}")
    g.js("()=>{const I=__ib,m=I.getMS().ents.car;I.player.x=m.x+1;I.player.z=m.z;I.enterCar(m);}"); g.adv(0.3)
    m0 = g.js("()=>__ib.G.money")
    tips = []
    for k in range(st['orders'] or 0):
        r = g.js("""(k)=>{const I=__ib,M=I.getMS();if(!M||M.k!=='food')return null;const c=I.player.car,t=M.target,tip0=M.tip;
          if(k===1){c.hp-=6;I.tick(1/30);}const tip1=M.tip;c.x=t.x+2;c.z=t.z;c.vx=c.vz=0;for(let i=0;i<10;i++)I.tick(1/30);return {tip0,tip1,t:M.limit}}""", k)
        tips.append(r)
    end = g.js("()=>({ms:!!__ib.getMS(),lv:__ib.ACTS.food.lv,best:__ib.ACTS.food.best,money:__ib.G.money})")
    report('food', a == '饭点到外卖：接单' and st['k'] == 'food' and all(tips) and not end['ms'] and end['lv'] == 2 and end['money'] > m0 and tips[1]['tip1'] < tips[1]['tip0'],
           'ctx "%s", %d orders, limits %s s, a knock cut the tip %d->%d, +$%d, now Lv.%d' % (a, st['orders'], [t and t['t'] for t in tips], tips[1]['tip0'], tips[1]['tip1'], end['money'] - m0, end['lv']))
    g.shot('fun_food_done')
    # the ambulance: two levels, then leave the van to clock off
    g.js("()=>{const I=__ib;if(I.player.car)I.exitCar(true);I.player.x=I.HOSP.x;I.player.z=I.HOSP.z-2;I.player.y=0.15}"); g.adv(0.3)
    a = g.js("()=>{const a=__ib.contextAction();return a&&a.label}")
    g.js("()=>__ib.contextAction().fn()"); g.adv(0.2)
    g.js("()=>{const I=__ib,v=I.getMS().ents.car;I.player.x=v.x+2;I.player.z=v.z+2;I.enterCar(v);}"); g.adv(0.3)
    m0 = g.js("()=>__ib.G.money")
    lv = []
    for rnd in range(2):
        r = g.js("""()=>{const I=__ib,M=I.getMS();if(!M||M.k!=='amb')return null;const c=I.player.car,n=I.ACT.pats.filter(p=>!p.gone).length,lv=I.ACTS.amb.lv;
          for(const p of I.ACT.pats){if(p.gone)continue;c.x=p.x+2.5;c.z=p.z;c.vx=c.vz=0;for(let i=0;i<40&&!p.gone;i++)I.tick(1/30);}
          c.x=I.HOSP.x;c.z=I.HOSP.z;c.vx=c.vz=0;for(let i=0;i<10;i++)I.tick(1/30);return {n,lv,after:I.ACTS.amb.lv,load:M.load}}""")
        lv.append(r)
        if rnd == 0: g.shot('fun_amb')
    g.js("()=>{__ib.exitCar(true)}"); g.adv(11)
    end = g.js("()=>({ms:!!__ib.getMS(),lv:__ib.ACTS.amb.lv,best:__ib.ACTS.amb.best,money:__ib.G.money,pats:__ib.peds.filter(p=>p.patient).length,saved:JSON.parse(localStorage.getItem('ironbay.acts')||'{}')})")
    report('ambulance', a == '铁湾中心医院：急救出车' and all(lv) and lv[0]['after'] == 2 and lv[1]['after'] == 3 and lv[1]['n'] == 2 and not end['ms'] and end['pats'] == 0 and end['saved'].get('amb', {}).get('lv') == 3,
           'ctx "%s", rounds %s, +$%d, saved %s' % (a, [(r['n'], r['lv'], r['after']) for r in lv if r], end['money'] - m0, end['saved'].get('amb')))
    # 计时赛: all three routes with teleports from checkpoint to checkpoint (a gold time), then a slow lap
    res = []
    for i in range(3):
        r = g.js("""(i)=>{const I=__ib,T=I.TRIALS[i];if(I.player.car)I.exitCar(true);const c=I.spawnCarNear('sports',T.x+0.5,T.z+0.5,T.h);I.player.x=c.x+2;I.player.z=c.z;I.player.y=0.15;I.enterCar(c);
          for(let k=0;k<5;k++)I.tick(1/30);const a=I.contextAction(),label=a&&a.label;a.fn();const M=I.getMS(),m0=I.G.money;for(let k=0;k<100;k++)I.tick(1/30);
          const held=Math.hypot(c.x-T.x,c.z-T.z);for(const cp of M.cps){c.x=cp.x;c.z=cp.z;c.vx=c.vz=0;for(let k=0;k<12;k++)I.tick(1/30);}
          return {label,held:+held.toFixed(2),done:!I.getMS(),best:I.TRIAL.best[T.id],medal:I.TRIAL.medal[T.id],cash:I.G.money-m0}}""", i)
        res.append(r)
    slow = g.js("""()=>{const I=__ib,T=I.TRIALS[0],c=I.player.car;c.x=T.x;c.z=T.z;c.h=T.h;c.vx=c.vz=0;I.startTrial(T);const M=I.getMS();for(let k=0;k<100;k++)I.tick(1/30);
      for(let k=0;k<30*50;k++)I.tick(1/30);for(const cp of M.cps){c.x=cp.x;c.z=cp.z;c.vx=c.vz=0;for(let k=0;k<12;k++)I.tick(1/30);}
      return {done:!I.getMS(),el:+M.el.toFixed(1),best:I.TRIAL.best[T.id],medal:I.TRIAL.medal[T.id],saved:JSON.parse(localStorage.getItem('ironbay.trials')||'{}')}}""")
    report('time trials', all(r['label'] and r['label'].startswith('计时赛') and r['done'] and r['medal'] == 3 and r['held'] < 0.5 for r in res) and slow['done'] and slow['medal'] == 3 and slow['best'] < 20 and len(slow['saved'].get('best', {})) == 3,
           'gold on %s; a %.0f s lap keeps best %.1f s and gold; saved %s' % ([r['label'][4:] + ' $%d' % r['cash'] for r in res], slow['el'], slow['best'], slow['saved'].get('medal')))
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

CHEAT = r"""()=>{const I=__ib,MS=I.getMS(),pc=I.player.car;if(!MS)return 'none';const s=MS.step;if(!s)return 'nostep';
 const tp=(c,x,z)=>{c.x=x;c.z=z;c.vx=c.vz=0;c.yr=0;c.vfs=0;};
 const needCar=()=>{if(I.player.car)return I.player.car;const c=I.spawnCarNear('sports',I.player.x+3,I.player.z,0);I.player.x=c.x-2.5;I.enterCar(c);return c;};
 if(I.DLG.cur||I.DLG.callT>0)I.dlgSkip();
 switch(s.t){
  case 'enter':{let want=s.which==='mine'?I.cars.find(o=>o.mine):s.which==='any'?null:MS.ents[s.which];
    if(!want){needCar();break;}if(pc&&pc!==want)I.exitCar(true);I.player.x=want.x+Math.cos(want.h)*2.4;I.player.z=want.z-Math.sin(want.h)*2.4;I.player.y=want.y;I.enterCar(want);break;}
  case 'goto':{let c=I.player.car;if(s.car)c=needCar();const tg=MS.target;if(!tg)break;if(c)tp(c,tg.x,tg.z);else{I.player.x=tg.x;I.player.z=tg.z;}break;}
  case 'deliver':{const mc=MS.ents.car;if(I.player.car!==mc)break;tp(mc,s.x,s.z);break;}
  case 'race':{if(MS.countdown>0)break;const cp=MS.cps[MS.ci];if(pc)tp(pc,cp.x,cp.z);break;}
 }
 return s.t;}"""

# ---- the phone: from the pause menu, records, and a story mission replayed (and retried after a failure) ----
if 'phone' in parts:
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start(); g.js(QUIET)
    g.js("()=>{const I=__ib;I.G.story=3;I.G.money=4321;I.SJ.done.beachE=1;I.SJ.best.beachE=41;}")
    g.p.click('#pz'); g.p.wait_for_timeout(150); g.p.click('#phoneBtn'); g.p.wait_for_timeout(150)
    rows = g.js("()=>[...document.querySelectorAll('#phL .phR')].map(r=>[r.querySelector('span').firstChild.textContent,!!r.querySelector('button:not([disabled])')])")
    g.shot('fun_phone_story')
    g.p.click('.phNav button[data-t=rec]'); g.p.wait_for_timeout(100); g.shot('fun_phone_rec')
    g.js("()=>{const L=document.getElementById('phL');L.scrollTop=L.scrollHeight}"); g.shot('fun_phone_rec2')
    rec = g.js("()=>document.getElementById('phL').textContent")
    g.p.click('.phNav button[data-t=go]'); g.p.wait_for_timeout(100); g.shot('fun_phone_go')
    report('phone', g.js("()=>__ib.G.state") == 'pause' and len(rows) == 11 and sum(1 for r in rows if r[1]) == 3 and '特技飞跃 1/10' in rec,
           'replay rows %d (playable %d), records show "%s"' % (len(rows), sum(1 for r in rows if r[1]), rec[:40]))
    # replay 「家人们」 (the race) from the phone, play it through with teleports
    g.p.click('.phNav button[data-t=story]'); g.p.wait_for_timeout(100)
    g.js("()=>{for(const r of document.querySelectorAll('#phL .phR'))if(r.querySelector('span').firstChild.textContent==='「家人们」')r.querySelector('button').click()}"); g.p.wait_for_timeout(600)
    st = g.js("()=>{const M=__ib.getMS();return {state:__ib.G.state,replay:!!(M&&M.replay),title:M&&M.title,phone:document.getElementById('phone').hidden}}")
    for k in range(200):
        g.js(CHEAT); g.adv(0.4)
        if g.js("()=>!__ib.getMS()") and k > 2: break
    res = g.js("()=>({story:__ib.G.story,best:__ib.REPLAY.best,banner:document.getElementById('bS').textContent,saved:localStorage.getItem('ironbay.replays')})")
    report('replay', st['replay'] and st['title'] == '家人们' and st['phone'] and res['story'] == 3 and '2' in res['best'] and '用时' in res['banner'],
           'replayed 「%s」, story still %d, %s, saved %s' % (st['title'], res['story'], res['banner'], res['saved']))
    # a replay that fails offers 重试, which replays the same mission again
    g.js("()=>{__ib.replayStory(1)}"); g.p.wait_for_timeout(600); g.adv(0.5)
    for k in range(20):
        if g.js("()=>{const M=__ib.getMS();return M&&M.step&&M.step.t}") == 'deliver': break
        g.js(CHEAT); g.adv(0.3)
    g.js("()=>{const M=__ib.getMS();M.ents.car.hp=10;}"); g.adv(0.5)
    f = g.js("()=>({state:__ib.G.state,why:document.getElementById('failS').textContent})")
    g.p.click('#retry'); g.p.wait_for_timeout(600); g.adv(0.3)
    again = g.js("()=>{const M=__ib.getMS();return M&&M.replay&&M.ri}")
    report('replay retry', f['state'] == 'failed' and again == 1, 'failed (%s), retry replays mission %s' % (f['why'], again))
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

# ---- camera: the dialogue shot when standing still, the look-back ----
if 'cam' in parts:
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start()
    for k in range(30):   # the first mission's call rings, then its lines come up
        g.adv(0.5)
        if g.js("()=>!!__ib.DLG.cur"): break
    d = g.js("()=>{const I=__ib;return {dlg:!!I.DLG.cur,story:!!(I.getMS()&&I.getMS().story)}}")
    g.adv(1.3)
    c1 = g.js("()=>({shot:__ib.cam.shot===__ib.dialogueCam,x:__ib.cam.x,z:__ib.cam.z})")
    g.shot('fun_dialogue_cam')
    g.js("()=>{__ib.keys.KeyW=true}"); g.adv(0.3); g.js("()=>{__ib.keys.KeyW=false}")
    c2 = g.js("()=>({shot:!!__ib.cam.shot})")
    g.js("()=>{__ib.FUNSET.cine=false}"); g.adv(2)
    c3 = g.js("()=>({shot:!!__ib.cam.shot})")
    report('dialogue cam', d['dlg'] and d['story'] and c1['shot'] and not c2['shot'] and not c3['shot'], 'on while standing during the call, off on input and when switched off')
    g.js(QUIET)
    lb = g.js("""()=>{const I=__ib,c=I.spawnCarNear('sports',I.player.x+3,I.player.z,0);I.player.x=c.x-2.5;I.enterCar(c);for(let i=0;i<30;i++)I.tick(1/30);
      const y0=I.cam.yaw;I.keys.KeyB=true;I.tick(1/30);const y1=I.cam.yaw;I.addHeat(1.2);I.tick(1/30);const btnShown=!document.getElementById('tLook').hidden;
      I.keys.KeyB=false;I.tick(1/30);const y2=I.cam.yaw;const d=(a,b)=>Math.abs(((b-a)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);
      return {back:+d(c.h+Math.PI,y1).toFixed(2),front:+d(c.h,y2).toFixed(2),btn:btnShown}}""")
    g.js("()=>{__ib.keys.KeyB=true}"); g.adv(0.1); g.shot('fun_lookback'); g.js("()=>{__ib.keys.KeyB=false}")
    report('look back', lb['back'] < 0.3 and lb['front'] < 0.5 and lb['btn'], 'yaw off from straight back %.2f, after release off from forward %.2f, 后视 shown when wanted' % (lb['back'], lb['front']))
    bad = g.close(); ok = ok and not any('pageerror' in e for e in bad)

sys.exit(0 if ok else 1)
