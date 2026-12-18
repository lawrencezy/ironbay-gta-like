# A wrecked personal car must not block the first objective of 到站 on replay.
from ib import Game

g = Game(save='{"story":1}')
try:
    g.start()
    assert g.js("""()=>{
      const I=__ib;
      I.explode(I.cars.find(c=>c.mine));
      return !I.heatLevel() && I.replayStory(0);
    }""")
    g.p.wait_for_function("__ib.getMS()?.step?.t === 'enter'")
    g.adv(1)
    result = g.js("""()=>{
      const I=__ib, cars=I.cars.filter(c=>c.mine), c=cars[0], m=I.getMS();
      Object.assign(I.player,{x:c.x+2*Math.cos(c.h),z:c.z-2*Math.sin(c.h),y:c.y});
      const canEnter=I.nearestCar()===c;
      if(canEnter)I.enterCar(c);
      I.tick(1/30);
      return [cars.length,!!c.dead,canEnter,m.step.t,I.G.story];
    }""")
    print('cars, dead, enterable, step, story:', result)
    assert result == [1, False, True, 'goto', 1]
finally:
    errors = g.close()
assert not errors
