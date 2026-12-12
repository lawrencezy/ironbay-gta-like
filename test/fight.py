# Plays the two gang fights of chapter 4 for real: auto-aimed shots every 0.35 s while side-stepping. Reports survival.
import sys
from ib import Game
def fight(idx, label, armor):
    g = Game(); g.start()
    g.js("(a)=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.armor=a;}", armor)
    g.js("(i)=>{const I=__ib;I.G.story=i;I.setCallWait(0.05)}", idx); g.adv(0.3)
    # get to the fight: skip dialogue, teleport near
    for k in range(60):
        st = g.js("""()=>{const I=__ib,M=I.getMS();if(!M)return 'none';if(I.DLG.cur||I.DLG.callT>0)I.dlgSkip();const s=M.step;
          if(s.t==='goto'){let c=I.player.car;if(!c&&s.car){c=I.spawnCarNear('sports',I.player.x+3,I.player.z,0);I.player.x=c.x-2.5;I.enterCar(c);}
            const tg=M.target;if(c){c.x=tg.x;c.z=tg.z+28;c.vx=c.vz=0;}else{I.player.x=tg.x;I.player.z=tg.z+20;}}
          return s.t}""")
        g.adv(0.3)
        if st == 'fight': break
    g.js("()=>{const I=__ib;if(I.player.car)I.exitCar(true);if(!I.G.arms.pistol)I.giveGun('pistol',48);if(I.G.arms.smg)I.G.wi='smg';}")
    t = 0; side = 1
    while t < 90:
        # like a player: turn the camera towards the nearest gang member still up, strafe, keep firing
        g.js("(s)=>{const I=__ib,M=I.getMS(),p=I.player;let b=null,bd=1e9;if(M&&M.ents.gang)for(const q of M.ents.gang)if(!q.ko&&!q.fled){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q;}}if(b)I.cam.yaw=Math.atan2(b.x-p.x,b.z-p.z);I.cam.dragT=1;I.keys.KeyA=s<0;I.keys.KeyD=s>0;I.keys.KeyQ=true;I.playerShoot();}", side)
        g.adv(0.35); t += 0.35
        if int(t / 2) % 2 == 0: side = 1
        else: side = -1
        r = g.js("()=>{const I=__ib,M=I.getMS();return {state:I.G.state,hp:Math.round(I.player.hp),ar:Math.round(I.G.armor),left:M&&M.ents.gang?M.ents.gang.filter(q=>!q.ko).length:-1,step:M&&M.step&&M.step.t,ammo:I.G.arms[I.G.wi]?I.G.arms[I.G.wi].mag+I.G.arms[I.G.wi].ammo:0,wi:I.G.wi}}")
        if r['state'] != 'play' or r['step'] != 'fight': break
    g.js("()=>{__ib.keys.KeyA=false;__ib.keys.KeyD=false;__ib.keys.KeyQ=false}")
    print('%s (armour %d): %s after %.0f s -> %s' % (label, armor, 'WON' if r['step'] != 'fight' and r['state'] == 'play' else 'LOST', t, r))
    g.shot('fight_%d' % idx)
    g.close()
fight(8, '回马枪 5 thugs', 0)
fight(9, '码头交火 6 thugs', 0)
