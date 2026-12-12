# The city's life: people (roles, groups, bus stops, umbrellas, reactions), the night market, neon, street detail.
# Screenshots into test/out/life_*.png; prints counts and fails (exit 1) when a behaviour is missing or the page errors.
# Usage: python3 life.py [shots] [people] [market] [perf]   (default: all)
import sys, json, statistics
from ib import Game
which = sys.argv[1:] or ['shots', 'people', 'market', 'perf']
fails = []
def check(ok, what):
    print(('ok    ' if ok else 'FAIL  ') + what)
    if not ok: fails.append(what)
def setup(g, hour, weather=0, q=2):
    g.js("([h,w,q])=>{const I=__ib;I.G.hour=h;I.G.weather=w;I.G.weatherT=1e9;I.G.wet=w>=2?1:0;I.G.cloud=w?0.9:0.3;I.G.rainK=w>=2?1:0;I.setQ(q);I.DLG.q.length=0;I.DLG.cur=null;I.DLG.callT=0;I.setCallWait(1e9);}", [hour, weather, q])
def at(g, x, z, yaw, sec=1.5, ptch=0.1):
    g.js("([x,z,y,p])=>{const I=__ib;if(I.player.car)I.exitCar(true);I.player.x=x;I.player.z=z;I.player.vx=I.player.vz=0;I.player.h=y;I.cam.yaw=y;I.cam.ptch=p;}", [x, z, yaw, ptch]); g.adv(sec)
def approach(g, pts, yaw, step=1.2):
    for (x, z) in pts: at(g, x, z, yaw, step)
counts = lambda g: g.js("()=>__ib.life.counts()")
RES = (232.5, 9, 0.0)                  # west pavement of a residential block (4,0) by a bus stop, looking south
DOWN = (5 * 56 + 3, 2 * 56 + 30, 0.0)  # downtown avenue, looking south
MK = (308, 508, 0.0)                    # the night market's north gate
# come from behind the view, facing away from it, so that people are placed where the camera will look (nobody pops up in view)
def arrive(g, spot, back=(120, 60)):
    x, z, yaw = spot; dx, dz = -__import__('math').sin(yaw), -__import__('math').cos(yaw)
    approach(g, [(x + dx * b, z + dz * b) for b in back], yaw + 3.14159, 1.5); at(g, x, z, yaw, 2.5)

if 'shots' in which:
    g = Game(); g.start()
    print('static', json.dumps(g.js("()=>__ib.detail()")))
    for tag, hour, w in (('day', 10.5, 0), ('night', 22.0, 0), ('rain', 17.0, 2)):
        setup(g, hour, w)
        arrive(g, RES); g.shot('life_res_' + tag)
        arrive(g, DOWN); g.shot('life_down_' + tag)
        arrive(g, MK, (150, 100, 50)); g.shot('life_market_' + tag)
        at(g, 308, 524, 0.0, 2.0); g.shot('life_lane_' + tag)
    errs = g.close(); check(not errs, 'no page errors (shots)')

if 'people' in which:
    g = Game(); g.start()
    # a morning by the park: joggers, old folks, groups, bus stops, benches
    setup(g, 7.2); best = {}
    at(g, 2 * 56 + 28, 4 * 56 - 9, 1.57, 0.2); g.js("()=>{__ib.peds.length=0;}")  # everyone respawns with a morning role
    for k in range(10):
        at(g, 2 * 56 + 28 + (k % 2) * 30, 4 * 56 - 9, 1.57, 2.0)
        c = counts(g)
        for key in ('groups', 'extras'): best[key] = max(best.get(key, 0), c[key])
        for key in ('jog', 'old', 'phone'): best[key] = max(best.get(key, 0), c['roles'][key])
        for key in ('chat', 'bus', 'sit'): best[key] = max(best.get(key, 0), c['states'].get(key, 0))
    print('morning', json.dumps(best))
    check(best['groups'] >= 1 and best['chat'] >= 2, 'groups chatting on the pavement')
    check(best['jog'] >= 1, 'joggers in the morning')
    check(best['old'] >= 1, 'old folks out walking')
    check(best['phone'] >= 1, 'people walking with their phones')
    check(best['bus'] + best['sit'] >= 1, 'people waiting at bus stops or sitting on benches')
    # rain: umbrellas up, groups break up
    setup(g, 15.0, 2); g.adv(2.0); c = counts(g)
    walkers = c['states'].get('walk', 0) + c['states'].get('idle', 0) + c['states'].get('ret', 0)
    print('rain', json.dumps({'umbrellasUp': c['umbrellasUp'], 'walkers': walkers, 'groups': c['groups'], 'civ': c['civ']}))
    check(c['umbrellasUp'] >= max(3, 0.5 * walkers), 'umbrellas up in the rain')
    at(g, 2 * 56 + 28, 4 * 56 - 9, 1.57, 0.3); g.shot('life_rain_people')
    setup(g, 15.0, 0)
    # an explosion near a crowd: some run, some crouch and cover their heads, a few film or call
    x0, z0 = 5 * 56, 4 * 56  # a downtown crossing; people stand along the four roads 14-26 m away
    at(g, x0 - 45, z0 + 3, 1.57, 1.0)
    g.js("([x,z])=>{const I=__ib;for(let i=0;i<24;i++){const a=(i%4)*1.5708,r=14+Math.floor(i/4)*2.5,o=(i%8<4?3:-3);"
         "I.life.make(x+Math.cos(a)*r-Math.sin(a)*o,z+Math.sin(a)*r+Math.cos(a)*o,Math.atan2(-Math.cos(a),-Math.sin(a)),'bus',{});}}", [x0, z0])
    g.js("([x,z])=>{const I=__ib;const c=I.spawnCarNear('sedan',x,z,0);c.mode='parked';c.hp=-1;I.explode(c);}", [x0, z0])
    g.adv(0.25); c = counts(g)
    st = c['states']; r = {'flee': st.get('flee', 0), 'cower': st.get('cower', 0), 'film': c['film'], 'call': c['call'], 'down': st.get('down', 0), 'boom': c['events']['boom']}
    print('after explosion', json.dumps(r))
    check(r['boom'] >= 1, 'explosion noticed')
    check(r['flee'] >= 3, 'people run from an explosion')
    check(r['cower'] >= 1, 'people crouch and cover their heads')
    check(r['film'] + r['call'] >= 1, 'someone films or calls')
    g.js("([x,z])=>{const C=__ib.cam;C.x=x-20;C.y=6;C.z=z-14;C.tx=x;C.ty=1;C.tz=z;C.fov=1.0;}", [x0, z0]); g.shot('life_boom_reactions')
    g.adv(8.0); c = counts(g); print('8 s later', json.dumps(c['states']))
    check(c['states'].get('cower', 0) == 0, 'cowering people get up and go')
    # gunfire from the player: a pistol shot with people around
    g.js("()=>{const I=__ib;I.giveGun('pistol',24);}")
    x1, z1 = 7 * 56, 2 * 56
    at(g, x1 - 30, z1 + 3, 1.57, 1.0)
    g.js("([x,z])=>{const I=__ib;for(let i=0;i<10;i++)I.life.make(x-22+i*2.2,z+(i%2?5:-5),i%2?3.14:0,'bus',{});}", [x1, z1])
    n0 = counts(g)['events']['shot']
    g.js("()=>{const I=__ib;I.cam.yaw=1.57;I.GUNST.cool=0;I.GUNST.reload=0;I.playerShoot();}"); g.adv(0.2); c = counts(g)
    print('after a shot', json.dumps({'shot': c['events']['shot'], 'flee': c['states'].get('flee', 0), 'cower': c['states'].get('cower', 0), 'film': c['film'] + c['call']}))
    check(c['events']['shot'] > n0, 'gunfire noticed')
    check(c['states'].get('flee', 0) + c['states'].get('cower', 0) >= 3, 'people react to gunfire')
    # a crash: the player's car into a wall at speed
    n0 = counts(g)['events']['crash']
    g.js("()=>{const I=__ib;const c=I.spawnCarNear('sedan',5*56+28,4*56-1.5,Math.PI);I.player.x=c.x+2.5;I.player.z=c.z;I.enterCar(c);c.vx=0;c.vz=-22;}")
    g.adv(2.0); c = counts(g); print('crashes', c['events']['crash'])
    check(c['events']['crash'] > n0, 'a crash is noticed')
    errs = g.close(); check(not errs, 'no page errors (people)')

if 'market' in which:
    g = Game(); g.start()
    setup(g, 21.0)
    approach(g, [(308, 340), (308, 380), (308, 420), (308, 450), (308, 480)], 0.0, 1.5)
    at(g, 308, 506, 0.0, 2.0); m = g.js("()=>__ib.crowd.market()"); print('market', json.dumps(m))
    check(m['stalls'] == 22 and m['tables'] == 4, 'market stalls and tables built')
    check(m['people'] >= 10 and m['vendors'] >= 4, 'market crowd at night')
    check(m['eating'] >= 2 and m['strolling'] >= 2, 'people eat and stroll at the market')
    at(g, 308, 522, 0.0, 3.0); g.shot('life_market_crowd')
    # the dancers, in the evening
    setup(g, 19.4); d = g.js("()=>__ib.crowd.dance()")
    approach(g, [(d['x'] + 150, d['z']), (d['x'] + 110, d['z']), (d['x'] + 70, d['z']), (d['x'] + 40, d['z'] - 6)], -1.57, 1.5)
    d = g.js("()=>__ib.crowd.dance()"); print('dance', json.dumps(d))
    check(d['on'] and d['n'] >= 6, 'square dancing in the evening')
    g.js("([x,z])=>{const C=__ib.cam;C.x=x+16;C.y=4;C.z=z-9;C.tx=x+3;C.ty=1;C.tz=z;C.fov=0.9;}", [d['x'], d['z']]); g.shot('life_dance')
    # the market by day: no crowd
    setup(g, 12.0); g.adv(3.0); m = g.js("()=>__ib.crowd.market()")
    check(m['vendors'] == 0, 'market closed by day')
    # phone landscape at the market at night
    errs = g.close(); check(not errs, 'no page errors (market)')
    g = Game(844, 390, touch=True, mobile=True, scale=2); g.start(); setup(g, 21.5, 0, 1)
    g.js("()=>{document.getElementById('app').classList.add('touch');document.getElementById('touch').hidden=false}")
    approach(g, [(308, 360), (308, 420), (308, 470)], 0.0, 1.5); at(g, 308, 512, 0.0, 2.5); g.shot('life_phone_market')
    errs = g.close(); check(not errs, 'no page errors (phone)')

if 'perf' in which:
    g = Game(); g.start()
    print('static', json.dumps(g.js("()=>__ib.detail()")))
    for name, x, z, yaw, hour in (('res_day', RES[0], RES[1], RES[2], 10.5), ('down_night', DOWN[0], DOWN[1], DOWN[2], 22.0), ('market_night', MK[0], MK[1], MK[2], 21.0)):
        setup(g, hour)
        arrive(g, (x, z, yaw))
        for q in (0, 1, 2):
            g.js("q=>__ib.setQ(q)", q); g.adv(0.5); at(g, x, z, yaw, 0.3)
            ms = [g.js("()=>{const t=performance.now();for(let i=0;i<8;i++){__ib.tick(1/30);__ib.render(1/30);}return (performance.now()-t)/8}") for k in range(3)]
            d = g.js("()=>__ib.staticDrawn()")
            print('perf %-12s q%d  %.1f ms per tick+render   drawn static %d (%d chunks), glow %d, boxes %d, people %d' % (name, q, statistics.median(ms), d['SO'], d['calls'], d['SG'], d['BO'], d['peds']))
    errs = g.close(); check(not errs, 'no page errors (perf)')

print('FAILED: ' + '; '.join(fails) if fails else 'all life checks passed')
sys.exit(1 if fails else 0)
