# Plays the whole story with cheats (teleports, instant wins), mission by mission. Prints each step; fails on page errors or mission failure.
import sys
from ib import Game
g = Game()
g.start()
g.js("()=>{__ib.Q().traffic=8;__ib.Q().peds=8;}")
CHEAT = r"""()=>{const I=__ib,MS=I.getMS(),pc=I.player.car;if(!MS)return 'none';const s=MS.step;if(!s)return 'nostep';
 const tp=(c,x,z)=>{c.x=x;c.z=z;c.vx=c.vz=0;c.yr=0;c.vfs=0;};
 const needCar=()=>{if(I.player.car)return I.player.car;const c=I.spawnCarNear('sports',I.player.x+3,I.player.z,0);I.player.x=c.x-2.5;I.enterCar(c);return c;};
 if(I.DLG.cur||I.DLG.callT>0)I.dlgSkip();
 switch(s.t){
  case 'enter':{let want=s.which==='mine'?I.cars.find(o=>o.mine):s.which==='any'?null:MS.ents[s.which];
    if(!want){needCar();break;}if(pc&&pc!==want)I.exitCar(true);I.player.x=want.x+Math.cos(want.h)*2.4;I.player.z=want.z-Math.sin(want.h)*2.4;I.player.y=want.y;I.enterCar(want);break;}
  case 'goto':{let c=I.player.car;if(s.car)c=needCar();const tg=MS.target;if(!tg)break;
    if(s.ent){const e=MS.ents[s.ent];if(c)tp(c,e.x-Math.sin(e.h)*25,e.z-Math.cos(e.h)*25);else{I.player.x=e.x;I.player.z=e.z-20;}}
    else if(c)tp(c,tg.x,tg.z);else{I.player.x=tg.x;I.player.z=tg.z;}break;}
  case 'deliver':{const mc=MS.ents.car;if(I.player.car!==mc)break;tp(mc,s.x,s.z);break;}
  case 'escape':I.G.heat=0;break;
  case 'race':{if(MS.countdown>0)break;const cp=MS.cps[MS.ci];if(pc)tp(pc,cp.x,cp.z);break;}
  case 'tail':{const t=MS.ents[s.ent];if(pc)tp(pc,t.x-Math.sin(t.h)*30,t.z-Math.cos(t.h)*30);break;}
  case 'destroy':{for(const o of MS.ents[s.ent])if(!o.dead){I.explode(o);break;}break;}
  case 'stop':{const t=MS.ents[s.ent];if(t.hp>=160)t.hp=150;break;}
  case 'fight':{for(const q of MS.ents[s.ent])if(!q.ko)I.shootPed(q,999,I.player.x,I.player.z,true);break;}
  case 'catch':{const b=MS.ents[s.ent];if(I.player.car)I.exitCar(true);I.player.x=b.x+1;I.player.z=b.z;I.player.y=b.y;I.player.state='foot';break;}
 }
 return s.t+(s.text?(' '+s.text):'');}"""
total_errs = 0
for i in range(11):
    d = g.js("(i)=>{const I=__ib;I.G.story=i;const d=I.STORY[i];return {title:d.title,call:!!d.call,at:d.at||null}}", i)
    if d['at']:
        g.js("(a)=>{const I=__ib;if(I.player.car)I.exitCar(true);I.player.x=a.x;I.player.z=a.z+1;I.player.y=0.15;}", d['at'])
        g.adv(0.2)
        a = g.js("()=>{const a=__ib.contextAction();if(a&&a.story){a.fn();return a.label}return null}")
        if not a: print('mission', i, 'could not start at', d['at']); sys.exit(1)
    else:
        g.js("()=>__ib.setCallWait(0.1)"); g.adv(0.5)
    seen = []
    for k in range(400):
        st = g.js(CHEAT)
        if not seen or seen[-1] != st: seen.append(st)
        g.adv(0.4)
        state = g.js("()=>__ib.G.state")
        if state == 'failed':
            why = g.js("()=>document.getElementById('failS').textContent")
            print('MISSION %d %s FAILED at step %r: %s' % (i + 1, d['title'], seen[-1], why)); sys.exit(1)
        if g.js("()=>!__ib.getMS()") and k > 2: break
    ok = g.js("()=>__ib.G.story")
    print('mission %d %-5s %s  steps: %s' % (i + 1, d['title'], 'DONE' if ok == i + 1 else 'NOT DONE (story=%d)' % ok, ' | '.join(x for x in seen if x not in ('none',))[:300]))
    if ok != i + 1: sys.exit(1)
g.shot('story_end')
print('money', g.js("()=>__ib.G.money"))
bad = g.close()
sys.exit(1 if any('pageerror' in e for e in bad) else 0)
