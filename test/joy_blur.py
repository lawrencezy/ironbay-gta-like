# Interrupted touch: the window loses focus without pointerup or pointercancel.
from ib import Game

g = Game(844, 390, touch=True, mobile=True)
try:
    g.start()

    def stick(pid, dy):
        g.js("""([id,dy])=>{
          const app=document.getElementById('app');
          for(const [type,y] of [['pointerdown',300],['pointermove',300+dy]])
            app.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,
              clientX:150,clientY:y,bubbles:true}));
        }""", [pid, dy])
        g.adv(0.1)
        return g.js("()=>__ib.inp.y")

    assert stick(7, -70) == 1
    g.js("()=>{window.dispatchEvent(new Event('blur'));__ib.setPaused(true)}")
    assert g.js("()=>__ib.G.state") == 'pause'
    g.p.click('#resume')
    g.adv(0.5)
    state = g.js("""()=>[__ib.G.state,__ib.inp.y,__ib.joy.id,
                         document.getElementById('joy').classList.contains('on')]""")
    print('resume [state, inputY, stickId, visible]', state)
    assert state == ['play', 0, None, False]
    assert stick(8, 70) == -1
    print('fresh touch OK')
finally:
    errors = g.close()
assert not any('pageerror' in e for e in errors)
