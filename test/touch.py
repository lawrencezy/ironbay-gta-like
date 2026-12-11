# Two-finger touch test on a phone-sized page: left thumb steers with the floating stick, right thumb holds the gas pedal.
from ib import Game
g = Game(844, 390, touch=True, mobile=True, scale=2)
cdp = g.ctx.new_cdp_session(g.p)
def touch(kind, pts):
    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts]})
def tick(s=0.5): g.adv(s)
# tap start
box = g.p.locator('#go').bounding_box(); touch('touchStart', [(0, (box['x'] + 20, box['y'] + 20))]); touch('touchEnd', []); g.p.wait_for_timeout(600); tick(0.3)
g.js("()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;}")
print('state', g.js("()=>__ib.G.state"), 'touch class', g.js("()=>document.getElementById('app').className"))
# walk: drag on the left half
touch('touchStart', [(0, (150, 300))]); tick(0.1)
touch('touchMove', [(0, (150, 230))]); tick(1.0)
p1 = g.js("()=>[__ib.player.x,__ib.player.z]")
touch('touchEnd', []); tick(0.2)
print('walked', p1, 'joy', g.js("()=>[__ib.joy.vx,__ib.joy.vy]"))
# enter car via the button
g.js("()=>{const I=__ib;const c=I.spawnCarNear('sports',I.player.x+2.6,I.player.z,0);}"); tick(0.2)
vis = g.js("()=>!document.getElementById('tEnter').hidden")
b = g.p.locator('#tEnter').bounding_box(); touch('touchStart', [(0, (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2))]); touch('touchEnd', []); tick(0.3)
print('enter button visible', vis, 'in car', g.js("()=>!!__ib.player.car"))
gas = g.p.locator('#tGas').bounding_box(); gx, gy = gas['x'] + gas['width'] / 2, gas['y'] + gas['height'] / 2
# hold gas with the right thumb, steer right with the left thumb after 1.5 s
touch('touchStart', [(1, (gx, gy))]); tick(1.5)
v1 = g.js("()=>Math.round(__ib.player.car.spd*3.6)"); h0 = g.js("()=>__ib.player.car.h")
touch('touchStart', [(1, (gx, gy)), (0, (150, 300))]); tick(0.05)
touch('touchMove', [(1, (gx, gy)), (0, (210, 300))]); tick(1.0)
r = g.js("()=>({kmh:Math.round(__ib.player.car.spd*3.6),steer:+__ib.player.car.steer.toFixed(2),dh:+(__ib.player.car.h).toFixed(2),joy:[+__ib.joy.vx.toFixed(2),+__ib.joy.vy.toFixed(2)],gasBtn:__ib.btn.gas})")
print('after 1.5 s gas: %d km/h; then steer right 1 s:' % v1, r, 'heading change', round(r['dh'] - h0, 2))
g.shot('touch_drive')
touch('touchEnd', []); tick(0.3)
print('released: gas', g.js("()=>__ib.btn.gas"), 'joy', g.js("()=>__ib.joy.id"))
# brake button reverses after stopping
brk = g.p.locator('#tBrk').bounding_box(); touch('touchStart', [(2, (brk['x'] + 30, brk['y'] + 30))]); tick(4.0)
print('hold brake 4 s -> forward speed', g.js("()=>+(__ib.player.car.vfs||0).toFixed(1)"))
touch('touchEnd', []); tick(0.2)
# camera drag on the right half
y0 = g.js("()=>__ib.cam.yaw"); touch('touchStart', [(3, (560, 150))]); touch('touchMove', [(3, (640, 150))]); tick(0.2); touch('touchEnd', [])
print('camera drag changed yaw by', round(g.js("()=>__ib.cam.yaw") - y0, 2))
g.close()
