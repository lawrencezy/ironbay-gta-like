# Engine sound, measured: records the game's output (AU.out) in real time while a car launches, then checks the recording:
# the engine note follows the gearbox (it drops at every upshift), the muscle car is louder with a lope at idle, the e-scooter
# is a quiet whine that rises with speed. Needs ffmpeg, numpy and scipy. Usage: python3 cars_sound.py  (about a minute)
import sys, base64, json, subprocess, tempfile, os
import numpy as np, scipy.io.wavfile as wavfile, scipy.signal as ss
import ib
ib.ARGS.append('--autoplay-policy=no-user-gesture-required')
from ib import Game
fails = []
def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what)
    if not ok: fails.append(what)
g = Game()
g.start()
if g.js("()=>__ib.AU.ctx&&__ib.AU.ctx.state") != 'running':
    print('audio context not running: cannot record'); g.close(); sys.exit(1)
g.js("""()=>{const I=__ib;I.setCallWait(1e9);I.DLG.q.length=0;I.DLG.cur=null;I.G.music=0;I.RADIO.st=99;I.Q().traffic=0;I.Q().peds=0;I.G.noCol=true;
 window.__spawnOff=true;I.G.weather=0;I.G.rainK=0;I.G.weatherT=1e9;}""")
tmp = tempfile.mkdtemp()
def record(model):
    g.js("""(m)=>{const I=__ib;if(I.player.car)I.exitCar(true);for(let i=I.cars.length-1;i>=0;i--)I.cars.splice(i,1);I.peds.length=0;
      const c=new I.Car(m,30,6*56+1.5,Math.PI/2,'parked');I.cars.push(c);I.player.x=30;I.player.z=6*56+3;I.enterCar(c);
      const A=I.AU;window.__log=[];const dest=A.ctx.createMediaStreamDestination();A.out.connect(dest);window.__dest=dest;
      const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000});window.__chunks=[];rec.ondataavailable=e=>window.__chunks.push(e.data);rec.start(200);window.__rec=rec;
      const t0=A.ctx.currentTime;let last=performance.now();window.__run=true;
      const f=()=>{if(!window.__run)return;const now=performance.now(),dt=Math.min(0.05,(now-last)/1000);last=now;I.tick(dt);const c=I.player.car;
        if(c)window.__log.push([A.ctx.currentTime-t0,c.spd*3.6,I.ENGST.g,I.ENGST.rpm]);requestAnimationFrame(f);};requestAnimationFrame(f);}""", model)
    g.p.wait_for_timeout(1500); g.js("()=>{__ib.keys.KeyW=true}"); g.p.wait_for_timeout(7000); g.js("()=>{__ib.keys.KeyW=false}"); g.p.wait_for_timeout(1500)
    g.js("()=>{window.__run=false;window.__rec.stop();}"); g.p.wait_for_timeout(500)
    b64 = g.js("async()=>{const b=new Blob(window.__chunks,{type:'audio/webm'});const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)}")
    g.js("()=>{__ib.AU.out.disconnect(window.__dest);}")
    webm, wav = os.path.join(tmp, model + '.webm'), os.path.join(tmp, model + '.wav')
    open(webm, 'wb').write(base64.b64decode(b64))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', webm, '-ac', '1', '-ar', '22050', wav], check=True)
    r, x = wavfile.read(wav)
    return r, x.astype(float) / 32768, np.array(g.js("()=>window.__log"))
ENG = g.js("()=>({car:[34,98],muscle:[27,86]})")
def pitch(r, x, t, lo=10, hi=110):   # the voice has a sub-octave, so the period found is two engine cycles: report x2
    seg = x[int(t * r):int(t * r) + int(0.12 * r)]; seg = seg - seg.mean(); ac = np.correlate(seg, seg, 'full')[len(seg) - 1:]
    l0, l1 = int(r / hi), int(r / lo); return 2 * r / (l0 + np.argmax(ac[l0:l1]))
levels = {}
for model, cls in (('sedan', 'car'), ('muscle', 'muscle')):
    r, x, log = record(model)
    b, a = ss.butter(4, 400 / (r / 2)); xl = ss.filtfilt(b, a, x)
    f0, f1 = ENG[cls]; on = (log[:, 0] > 1.7) & (log[:, 0] < 8.3)
    good = tot = 0
    for t in np.arange(1.8, 8.3, 0.25):
        j = min(np.searchsorted(log[:, 0], t), len(log) - 1); exp = f0 + (f1 - f0) * log[j, 3] + 2; got = pitch(r, xl, t)
        tot += 1; good += abs(got - exp) / exp < 0.1
    shifts = [log[i, 0] for i in range(1, len(log)) if log[i, 2] > log[i - 1, 2]]
    drops = [pitch(r, xl, s - 0.17) / max(1, pitch(r, xl, s + 0.05)) for s in shifts]
    levels[model] = 20 * np.log10(np.sqrt((x[int(2 * r):int(8 * r)] ** 2).mean()))
    print('%-7s gears up at %s s; pitch before/after each upshift x%s; pitch within 10%% of the engine model %d/%d; level %.1f dBFS, peak %.2f' % (
        model, ', '.join('%.1f' % s for s in shifts), ', '.join('%.2f' % d for d in drops), good, tot, levels[model], abs(x).max()))
    check(len(shifts) >= 2 and all(d > 1.08 for d in drops), '%s: the engine note drops at every upshift' % model)
    check(good >= 0.8 * tot, '%s: the recorded engine note follows revs and gears' % model)
    check(abs(x).max() < 0.99, '%s: no clipping' % model)
    if model == 'muscle':
        seg = x[int(0.4 * r):int(1.4 * r)]; n = int(0.01 * r); env = np.sqrt(np.convolve(seg ** 2, np.ones(n) / n, 'same')); e = env - env.mean()
        fr = np.fft.rfftfreq(len(e), 1 / r); P = np.abs(np.fft.rfft(e)); band = (fr > 3) & (fr < 14)
        print('        idle lope: envelope depth %.2f, strongest at %.1f Hz' % (e.std() / env.mean(), fr[band][np.argmax(P[band])]))
        check(e.std() / env.mean() > 0.25, 'muscle: lumpy idle (the lope)')
check(levels['muscle'] > levels['sedan'] + 3, 'the muscle car is louder than the sedan (%.1f dB)' % (levels['muscle'] - levels['sedan']))
r, x, log = record('scooter')
f, t, Z = ss.stft(x, r, nperseg=4096, noverlap=2048); P = np.abs(Z); band = (f > 100) & (f < 1200); good = tot = 0
for ti in np.arange(2.0, 8.3, 0.5):
    k = np.argmin(abs(t - ti)); j = min(np.searchsorted(log[:, 0], ti), len(log) - 1); exp = 150 + 730 * log[j, 3]
    tot += 1; good += abs(f[band][np.argmax(P[band, k])] - exp) / exp < 0.08
lv = 20 * np.log10(np.sqrt((x[int(2 * r):int(8 * r)] ** 2).mean()))
print('scooter whine follows speed in %d/%d windows; gears used %s; level %.1f dBFS' % (good, tot, sorted(set(int(v) for v in log[:, 2])), lv))
check(good >= 0.8 * tot, 'scooter: an electric whine that rises with speed')
check(lv < levels['sedan'] - 6, 'scooter: much quieter than a car (%.1f dB)' % (lv - levels['sedan']))
errs = g.close()
if errs: fails.append('page errors')
print('FAILED: ' + '; '.join(fails) if fails else 'all sound checks passed')
sys.exit(1 if fails else 0)
