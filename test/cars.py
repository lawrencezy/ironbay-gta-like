# Car showroom: every model parked in a row, seen from a fixed camera (q2, daylight).
from ib import Game
g = Game()
g.start()
g.js("""()=>{const I=__ib;I.G.hour=11;I.G.cloud=0.2;I.G.weather=0;I.G.wet=0;
 const ms=['compact','sedan','suv','sports','taxi','police','van','truck','bus','armored','moto'];
 for(let i=I.cars.length-1;i>=0;i--)I.cars.splice(i,1);I.peds.length=0;
 const z0=5*56+0.5;let x=2*56+16;
 for(const m of ms){const c=new I.Car(m,x,z0,Math.PI/2+0.5,'parked');I.cars.push(c);x+=I.MODELS[m].l+2.4;}
 I.player.x=2*56+10;I.player.z=z0+6;}""")
def view(name, x, y, z, tx, ty, tz, fov=0.9):
    g.js("([x,y,z,tx,ty,tz,f])=>{const c=__ib.cam;Object.assign(c,{x,y,z,tx,ty,tz,fov:f});__ib.render(1/30);}", [x, y, z, tx, ty, tz, fov])
    g.p.screenshot(path=str(g.p and __import__('ib').OUT / (name + '.png')))
view('cars_a', 2*56+14, 3.2, 5*56-9, 2*56+26, 0.8, 5*56, 0.8)
view('cars_b', 2*56+38, 3.2, 5*56-9, 2*56+50, 0.8, 5*56, 0.8)
view('cars_c', 2*56+64, 3.6, 5*56-10, 2*56+78, 0.8, 5*56, 0.8)
view('cars_top', 2*56+40, 40, 5*56-30, 2*56+40, 0, 5*56, 1.0)
g.close()
