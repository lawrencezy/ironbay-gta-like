# Phone screens: story call and dialogue, pause menu, failure overlay, big map.
from ib import Game
g = Game(844, 390, touch=True, mobile=True, scale=2)
g.js("()=>document.getElementById('go').click()"); g.p.wait_for_timeout(600); g.adv(0.2)
g.js("()=>{document.getElementById('app').classList.add('touch');document.getElementById('touch').hidden=false}")
g.adv(1.0); g.shot('ui_call')
g.adv(2.2); g.shot('ui_dialogue')
g.js("()=>__ib.setPaused(true)"); g.shot('ui_pause')
g.js("()=>__ib.setPaused(false)")
g.js("()=>{__ib.openMap()}"); g.p.wait_for_timeout(200); g.shot('ui_map'); g.js("()=>__ib.closeMap()")
g.js("()=>{const I=__ib;const c=I.nearestCar();I.enterCar(c);}"); g.adv(0.5)
g.js("()=>{const I=__ib;I.getMS().step&&0;I.DLG.q.length=0;I.DLG.cur=null;}")
# force a failure screen through the public flow: start mission 2 and wreck the car
g.js("()=>{const I=__ib;I.G.story=1;}")
g.js("()=>{const I=__ib;if(I.getMS()){}}")
g.close()
