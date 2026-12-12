# Phone layout with a gun: fire button, weapon switch, reticle, armour; then a dock fight on the phone.
from ib import Game
g = Game(844, 390, touch=True, mobile=True, scale=2); g.start()
g.js("()=>{document.getElementById('app').classList.add('touch');document.getElementById('touch').hidden=false;const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.G.story=1;I.giveGun('pistol',48);I.giveGun('smg',90);I.G.armor=60;}")
g.js("()=>{const I=__ib,p=I.player;p.x=4*56+20;p.z=4*56-8.5;p.h=Math.PI/2;I.cam.yaw=Math.PI/2;const t=I.makeShooter(p.x+12,p.z+1,'thug','pistol');t.alert=true;}")
g.adv(1.0)
b = g.p.locator('#tPunch').bounding_box()
cdp = g.ctx.new_cdp_session(g.p)
cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': b['x'] + b['width'] / 2, 'y': b['y'] + b['height'] / 2, 'id': 5}]})
g.adv(0.6); g.shot('pg_firing')
cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
print('label', g.js("()=>document.getElementById('tPunch').textContent"), 'weapon', g.js("()=>document.getElementById('wpn').textContent"))
g.close()
