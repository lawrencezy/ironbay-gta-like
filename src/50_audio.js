// ================= audio: synthesized effects, engine, sirens, weather, car radio =================
const AU={ctx:null};
function auInit(){
  if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{
    // master: gain -> gentle compressor -> make-up gain, so phone speakers get a full, unclipped mix (measured -28.5 LUFS before)
    const c=new AC();AU.ctx=c;const mg=c.createGain();mg.gain.value=G.sound?1:0;const cp=c.createDynamicsCompressor();
    cp.threshold.value=-20;cp.knee.value=12;cp.ratio.value=3.5;cp.attack.value=0.004;cp.release.value=0.25;const mk=c.createGain();mk.gain.value=1.35;
    mg.connect(cp);cp.connect(mk);mk.connect(c.destination);AU.mg=mg;AU.out=mk;
    const nb=c.createBuffer(1,c.sampleRate*1.5,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=nb;
    const loop=(type,freq,q)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(mg);s.start(0,Math.random());return {g,f};};
    // engine voice: saw + sub-octave through a low-pass, a sine an octave down for weight, and a slow tremolo for the muscle car's lope
    const eg=c.createGain();eg.gain.value=0;const ef=c.createBiquadFilter();ef.type='lowpass';ef.frequency.value=700;ef.Q.value=1.5;
    const am=c.createGain();am.gain.value=1;const lfo=c.createOscillator();lfo.frequency.value=6;const lg=c.createGain();lg.gain.value=0;lfo.connect(lg);lg.connect(am.gain);
    const o1=c.createOscillator();o1.type='sawtooth';const o2=c.createOscillator();o2.type='square';const g2=c.createGain();g2.gain.value=0.45;
    const o3=c.createOscillator();o3.type='sine';const g3=c.createGain();g3.gain.value=0;
    o1.connect(ef);o2.connect(g2);g2.connect(ef);o3.connect(g3);g3.connect(am);ef.connect(am);am.connect(eg);eg.connect(mg);o1.start();o2.start();o3.start();lfo.start();
    AU.eng={g:eg,f:ef,o1,o2,o3,g2,g3,lfo,lg};
    const sg=c.createGain();sg.gain.value=0;const so=c.createOscillator();so.type='triangle';so.connect(sg);sg.connect(mg);so.start();AU.sir={g:sg,o:so};
    AU.scr=loop('bandpass',1900,2.5);AU.wind=loop('lowpass',380);AU.rain=loop('highpass',1400);AU.rotor=loop('lowpass',160);
    const rb=c.createGain();rb.gain.value=0;const rf=c.createBiquadFilter();rf.type='lowpass';rf.frequency.value=7000;rb.connect(rf);rf.connect(mg);RADIO.bus=rb;
    const ws=c.createWaveShaper(),cv2=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cv2[i]=(3+40)*x*20*Math.PI/180/(Math.PI+40*Math.abs(x));}ws.curve=cv2;const wg=c.createGain();wg.gain.value=0.5;ws.connect(wg);wg.connect(rb);RADIO.dist=ws;
  }catch(e){AU.ctx=null;}
}
function setSound(on){G.sound=on;if(AU.mg)AU.mg.gain.setTargetAtTime(on?1:0,AU.ctx.currentTime,0.05);save();}
function tone(type,f0,f1,dur,vol,delay=0,dest){const c=AU.ctx,t=c.currentTime+delay,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(dest||AU.mg);o.start(t);o.stop(t+dur+0.05);}
function noise(dur,freq,vol,type='lowpass',delay=0,dest){const c=AU.ctx,t=c.currentTime+delay,s=c.createBufferSource();s.buffer=AU.nb;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;
  const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(dest||AU.mg);s.start(t,Math.random()*0.8);s.stop(t+dur+0.05);}
function sfx(k,v=1){
  if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{switch(k){
    case 'crash':noise(0.35,900,0.5*v);noise(0.15,2500,0.2*v,'bandpass');break;
    case 'thud':noise(0.18,320,0.5*v);break;
    case 'clang':tone('triangle',420,180,0.4,0.25*v);noise(0.2,1800,0.2*v,'bandpass');break;
    case 'boom':noise(1.3,420,0.9);tone('sine',90,35,1.0,0.5);break;
    case 'horn':hornSound(player.car?hornKind(player.car):'car',v);break;
    case 'whoop':tone('sawtooth',520,1350,0.3,0.06);tone('sawtooth',1350,700,0.25,0.05,0.3);break;
    case 'glass':noise(0.28,5200,0.3*v,'highpass');noise(0.12,2600,0.18*v,'bandpass',0.02);for(let i=0;i<4;i++)tone('sine',2400+Math.random()*2600,1900+Math.random()*1400,0.07,0.035*v,0.03+i*0.05);break;
    case 'tink':tone('triangle',2600,1900,0.08,0.05*v);noise(0.05,4500,0.08*v,'highpass');break;
    case 'pop':noise(0.06,900,0.5*v);tone('sine',110,45,0.07,0.3*v);break;
    case 'coin':tone('sine',880,880,0.12,0.16);tone('sine',1320,1320,0.18,0.16,0.08);break;
    case 'ok':[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,0.22,0.16,i*0.09));break;
    case 'fail':tone('sawtooth',330,110,0.7,0.12);break;
    case 'alert':tone('square',990,990,0.09,0.08);tone('square',990,990,0.09,0.08,0.14);break;
    case 'door':noise(0.08,1200,0.25,'bandpass');break;
    case 'cp':tone('sine',1046,1568,0.15,0.18);break;
    case 'nitro':noise(0.5,3000,0.18,'highpass');break;
    case 'thunder':noise(2.2,160,0.7*v);noise(0.6,600,0.25*v,'lowpass',0.05);break;
    case 'land':noise(0.25,220,0.6*v);break;
    case 'jump':[660,880,1175].forEach((f,i)=>tone('triangle',f,f,0.15,0.12,i*0.07));break;
    case 'call':for(let i=0;i<2;i++){tone('sine',1320,1320,0.12,0.1,i*0.3);tone('sine',1580,1580,0.12,0.1,i*0.3+0.13);}break;
    case 'blip':tone('sine',1200,1500,0.05,0.06);break;
    case 'shot':noise(0.22,2400,0.75*v);noise(0.05,6000,0.3*v,'highpass');tone('sine',140,42,0.14,0.5*v);break;
    case 'smg':noise(0.1,2800,0.5*v);tone('sine',120,50,0.07,0.3*v);break;
    case 'click':tone('square',2200,2200,0.02,0.05);break;
    case 'reload':noise(0.04,3200,0.2,'bandpass');noise(0.05,2000,0.22,'bandpass',0.32);break;
    case 'punch':noise(0.09,650,0.5);tone('sine',130,60,0.09,0.3);break;
  }}catch(e){}
}
// ---- engine of the vehicle you drive: a voice per class and a gearbox (revs climb, drop on each upshift with a short throttle cut) ----
// f0 idle Hz, f1 at the limiter; r: where each gear shifts up, as a share of top speed; w1 w2 m2: oscillators and sub-octave level;
// m3: sine an octave down; o2: second oscillator's pitch ratio; lp: filter closed / open; v: loudness; lope: tremolo depth at idle
const ENGS={
 car:{f0:34,f1:98,r:[0.2,0.38,0.58,0.8],w1:'sawtooth',w2:'square',m2:0.45,m3:0,o2:0.5,lp:[420,1800],v:1,lope:0},
 sport:{f0:42,f1:132,r:[0.22,0.4,0.6,0.82],w1:'sawtooth',w2:'square',m2:0.32,m3:0,o2:0.5,lp:[520,2600],v:1.05,lope:0},
 muscle:{f0:27,f1:86,r:[0.26,0.48,0.74],w1:'sawtooth',w2:'square',m2:0.75,m3:0.6,o2:0.5,lp:[280,1250],v:1.3,lope:0.6},
 diesel:{f0:24,f1:64,r:[0.14,0.27,0.42,0.6,0.8],w1:'square',w2:'sawtooth',m2:0.5,m3:0.4,o2:0.5,lp:[240,850],v:1.15,lope:0.15},
 moto:{f0:56,f1:196,r:[0.18,0.34,0.52,0.72],w1:'sawtooth',w2:'square',m2:0.3,m3:0,o2:0.5,lp:[650,3000],v:0.9,lope:0},
 scoot:{elec:1,f0:150,f1:880,w1:'triangle',w2:'sine',m2:0.35,m3:0,o2:2.01,lp:[2400,3600],v:0.45,lope:0}};
const ENGST={car:null,E:null,g:1,cut:0,t:0,rpm:0};HOOKS.ib.ENGST=ENGST;
function engClass(c){const m=c.m;return m.scoot?'scoot':m.k==='moto'?'moto':m.muscle?'muscle':m.k==='car'?(c.model==='sports'||c.model==='police'?'sport':'car'):'diesel';}
const engRpm=(E,g,sp,max)=>sp/(g<=E.r.length?E.r[g-1]*max/0.92:max*1.04);
// horns per class: [notes Hz, wave, length s, volume, repeats, low-pass]
const HORNS={car:[[392,494],'square',0.36,0.065],sport:[[554,698],'square',0.26,0.055],muscle:[[262,330],'sawtooth',0.45,0.08,1,1400],van:[[349,415],'square',0.4,0.065],
  air:[[156,196,233],'sawtooth',0.8,0.08,1,1600],moto:[[659],'square',0.2,0.055],scoot:[[1046],'square',0.07,0.035,2]};
function hornKind(c){const m=c.m;return m.scoot?'scoot':m.k==='moto'?'moto':(m.k==='truck'||m.k==='bus'||m.k==='armored')?'air':m.muscle?'muscle':(m.k==='van'||m.bed)?'van':c.model==='sports'?'sport':'car';}
function hornSound(kind,v=1,pan=0,long=false){
  if(!AU.ctx||!G.sound||AU.ctx.state!=='running')return;
  try{const H=HORNS[kind]||HORNS.car,c=AU.ctx;let dest=AU.mg;
    if(pan){const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(dest);dest=p;}
    if(H[5]){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=H[5];f.connect(dest);dest=f;}
    const dur=H[2]*(long?2.2:1),reps=H[4]||1;
    for(let r=0;r<reps;r++)for(const f of H[0])tone(H[1],f,f*(kind==='air'?1.01:1),dur,H[3]*v,r*(dur+0.06),dest);}catch(e){}
}
function engineVoice(E,car,t){const e=AU.eng;e.o1.type=E.w1;e.o2.type=E.w2;e.g2.gain.setTargetAtTime(E.m2,t,0.05);e.g3.gain.setTargetAtTime(E.m3,t,0.05);
  if(!G.sound||AU.ctx.state!=='running'||car.dead)return;
  if(E.elec){tone('sine',660,660,0.09,0.05);tone('sine',990,990,0.12,0.05,0.1);}   // the scooter powers on with a chime
  else{noise(0.4,260,0.14);tone('sawtooth',38,70,0.35,0.05);}}                     // starter, then it catches
function auUpdate(){
  const c=AU.ctx;if(!c||!AU.eng)return;const t=c.currentTime,car=player.car,playing=G.state==='play',dtA=clamp(t-(ENGST.t||t),0,0.1);ENGST.t=t;
  let eg=0,ef=600,f1=50,lf=6,ld=0;
  if(car&&playing&&!car.dead){
    const E=ENGS[engClass(car)],m=car.m,sp=Math.abs(car.vfs||0),gas=car.gas;
    if(ENGST.car!==car||ENGST.E!==E){ENGST.car=car;ENGST.E=E;ENGST.g=1;ENGST.cut=0;engineVoice(E,car,t);}
    let rpm;
    if(E.elec){rpm=clamp(sp/m.max,0,1.1);f1=E.f0+(E.f1-E.f0)*rpm;eg=(0.012+gas*0.022+rpm*0.014)*E.v*1.4;ef=E.lp[0]+(E.lp[1]-E.lp[0])*gas;}
    else{
      let g=ENGST.g;rpm=engRpm(E,g,sp,m.max);
      if((rpm>0.93&&gas>0.2||rpm>1.02)&&g<=E.r.length){g++;ENGST.cut=0.13;rpm=engRpm(E,g,sp,m.max);}
      else if(g>1&&rpm<0.4){g--;rpm=engRpm(E,g,sp,m.max);}
      if((car.vfs||0)<-0.3&&gas<0.1){g=1;rpm=engRpm(E,1,sp,m.max);}   // reversing (not a car spinning round under power)
      ENGST.g=g;
      if(sp<1.5)rpm=Math.max(rpm,gas*0.55);                                  // revving at a standstill
      if(gas>0.85&&sp<9&&(m.tail||car.brake>0.5))rpm=Math.max(rpm,0.78);      // wheelspin
      rpm=clamp(rpm,0,1.05);
      const cut=ENGST.cut>0;if(cut)ENGST.cut-=dtA;
      f1=E.f0+(E.f1-E.f0)*rpm+(gas>0.1?2:0);
      eg=(0.032+gas*0.05+rpm*0.018)*E.v*(cut?0.4:1);
      ef=(E.lp[0]+(E.lp[1]-E.lp[0])*clamp(0.3*rpm+0.7*gas,0,1))*(cut?0.55:1);
      lf=f1*0.25;ld=E.lope*(1-0.7*rpm);}
    ENGST.rpm=rpm;
  }else ENGST.car=null;
  if(c.state!=='running')return;   // paused / not started: scheduling would only pile up automation events
  const e=AU.eng,E=ENGST.E,o2r=E?E.o2:0.5;
  e.o1.frequency.setTargetAtTime(f1,t,0.035);e.o2.frequency.setTargetAtTime(f1*o2r,t,0.035);e.o3.frequency.setTargetAtTime(f1*0.5,t,0.035);
  e.g.gain.setTargetAtTime(eg,t,0.06);e.f.frequency.setTargetAtTime(ef,t,0.06);e.lfo.frequency.setTargetAtTime(lf,t,0.05);e.lg.gain.setTargetAtTime(ld,t,0.08);
  const pp=refPoint();let sd=1e9;for(const p of cars)if((p.mode==='police'&&(p.chase||p.siren)||p===car&&p.siren&&p.model==='police')&&!p.dead)sd=Math.min(sd,Math.hypot(p.x-pp.x,p.z-pp.z));
  AU.sir.g.gain.setTargetAtTime(playing&&sd<170?0.05*(1-sd/170):0,t,0.1);AU.sir.o.frequency.setTargetAtTime(760+230*Math.sin(G.simT*4.4),t,0.03);
  // tyres: squeal with sideways slip, hard braking at speed, the handbrake or wheelspin; a car sliding close by counts too
  let sq=0;
  if(car&&playing&&!car.dead&&!car.air&&car.m.k!=='moto'){const sl=Math.abs(car.slip||0),sp=car.spd;
    if(sp>5)sq=clamp((sl-3)/7,0,1);if(car.brake>0.8&&(car.vfs||0)>14)sq=Math.max(sq,0.3);if(car.hb&&sp>6)sq=Math.max(sq,0.5);
    if(car.gas>0.85&&sp<9&&(car.m.tail||car.brake>0.5))sq=Math.max(sq,0.6);}
  if(playing)for(const o of cars){if(o===car||o.mode==='traffic'||o.air||o.dead)continue;const d=Math.hypot(o.x-pp.x,o.z-pp.z);if(d>45)continue;
    const s=clamp((Math.abs(o.slip||0)-4)/7,0,1)*(1-d/45);if(s>sq)sq=s;}
  AU.scr.g.gain.setTargetAtTime(playing?sq*0.075:0,t,0.04);AU.scr.f.frequency.setTargetAtTime(1500+sq*700+Math.random()*120,t,0.03);
  AU.wind.g.gain.setTargetAtTime(playing?0.02+(car?Math.min(car.spd/50,1)*0.05:0):0,t,0.2);
  AU.rain.g.gain.setTargetAtTime(playing?G.rainK*(car?0.05:0.08):0,t,0.3);
  const hd=HELI.on?Math.hypot(HELI.x-pp.x,HELI.z-pp.z):1e9;AU.rotor.g.gain.setTargetAtTime(playing&&hd<200?0.25*(1-hd/200)*(0.6+0.4*Math.abs(Math.sin(G.simT*22))):0,t,0.02);
  radioUpdate();
}
// ---- car radio: three stations of procedurally composed songs ----
const STATIONS=[
 {name:'铁湾 FM 88.6',sub:'夜行电子',bpm:[96,112],scale:[0,2,3,5,7,8,10],kit:'synth',prog:[[0,5,3,4],[0,3,4,4],[5,3,0,4],[0,6,5,4]]},
 {name:'码头摇滚台 101.2',sub:'油门踩到底',bpm:[128,152],scale:[0,2,3,5,7,8,10],kit:'rock',prog:[[0,5,6,4],[0,3,4,5],[0,6,3,4]]},
 {name:'慢摇 Lo-fi 93.7',sub:'堵车专用',bpm:[72,86],scale:[0,2,4,5,7,9,11],kit:'lofi',prog:[[1,4,0,0],[0,5,1,4],[3,4,2,5]]}];
const SONG_A=['凌晨三点的','海风里的','霓虹以南的','红绿灯下的','旧城的','运河边的','码头的','加速中的','雨夜的','西岭的','单行道上的','十字路口的','最后一班车的'];
const SONG_B=['回声','告白','漫游','你','月亮','飞鸟','烟火','秘密','长街','未眠人','车灯','夏天','风'];
const RADIO={st:0,bus:null,dist:null,next:0,step:0,song:null,vol:0};
const mtof=n=>440*Math.pow(2,(n-69)/12);
function newSong(){const st=STATIONS[RADIO.st],r=Math.random;
  RADIO.song={bpm:lerp(st.bpm[0],st.bpm[1],r()),root:40+Math.floor(r()*8),prog:pick(st.prog),motif:Array.from({length:16},()=>r()<0.62?Math.floor(r()*8):-1),
    arp:Array.from({length:16},()=>Math.floor(r()*4)),bars:28+8*Math.floor(r()*3),title:pick(SONG_A)+pick(SONG_B),swing:st.kit==='lofi'?0.18:0};
  RADIO.step=0;}
function radioName(){return RADIO.st>=STATIONS.length?'电台已关闭':STATIONS[RADIO.st].name+(RADIO.song?' · 《'+RADIO.song.title+'》':'');}
function radioNext(){RADIO.st=(RADIO.st+1)%(STATIONS.length+1);G.radio=RADIO.st;if(RADIO.st<STATIONS.length){newSong();if(AU.ctx)RADIO.next=AU.ctx.currentTime+0.1;}showRadio();save();}
function showRadio(){const el=$('radio');if(!el)return;el.textContent=radioName();el.classList.add('on');clearTimeout(showRadio.t);showRadio.t=setTimeout(()=>el.classList.remove('on'),3200);}
function radioUpdate(){
  const c=AU.ctx;if(!c||!RADIO.bus)return;const t=c.currentTime;
  const on=G.state==='play'&&player.car&&!player.car.dead&&RADIO.st<STATIONS.length&&G.sound;
  RADIO.bus.gain.setTargetAtTime(on?0.42*G.music:0,t,on?0.4:0.15);
  if(!on){RADIO.next=Math.max(RADIO.next,t);return;}
  if(!RADIO.song)newSong();
  if(RADIO.next<t-0.3)RADIO.next=t+0.05;
  const s=RADIO.song,sd=60/s.bpm/4;
  while(RADIO.next<t+0.18){schedStep(RADIO.step,RADIO.next+((RADIO.step%2)?s.swing*sd:0));RADIO.next+=sd;RADIO.step++;
    if(RADIO.step>=s.bars*16){newSong();RADIO.next+=sd*4;jingle(RADIO.next-sd*3);setTimeout(showRadio,400);break;}}
}
function jingle(t){[0,4,7,12].forEach((n,i)=>note('triangle',mtof(72+n),t+i*0.09,0.2,0.08,3000));}
function note(type,f,t,dur,vol,cut,dest){const c=AU.ctx,o=c.createOscillator();o.type=type;o.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  let n=o;if(cut){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut;o.connect(fl);n=fl;}n.connect(g);g.connect(dest||RADIO.bus);o.start(t);o.stop(t+dur+0.05);}
function drum(kind,t,v=1){const c=AU.ctx;
  if(kind==='k'){const o=c.createOscillator();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+0.12);const g=c.createGain();g.gain.setValueAtTime(0.9*v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.28);o.connect(g);g.connect(RADIO.bus);o.start(t);o.stop(t+0.3);}
  else{const s=c.createBufferSource();s.buffer=AU.nb;const f=c.createBiquadFilter();f.type=kind==='s'?'bandpass':'highpass';f.frequency.value=kind==='s'?1800:7500;
    const g=c.createGain(),d=kind==='s'?0.18:kind==='o'?0.22:0.045;g.gain.setValueAtTime((kind==='s'?0.45:0.12)*v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);s.connect(f);f.connect(g);g.connect(RADIO.bus);s.start(t,Math.random());s.stop(t+d+0.02);
    if(kind==='s')note('triangle',190,t,0.08,0.18*v);}
}
function schedStep(step,t){
  const s=RADIO.song,st=STATIONS[RADIO.st],kit=st.kit,b16=step%16,bar=Math.floor(step/16),sc=st.scale,sd=60/s.bpm/4;
  const deg=s.prog[bar%4],intro=bar<4,outro=bar>=s.bars-2,part=Math.floor(bar/8)%2;
  const nt=(d,oct)=>s.root+12*oct+sc[((d%7)+7)%7]+12*Math.floor(d/7);
  const chord=[nt(deg,1),nt(deg+2,1),nt(deg+4,1)];
  if(kit==='synth'){
    if(!outro){if(b16%8===0)drum('k',t);if(!intro&&(b16===4||b16===12))drum('s',t,0.8);if(b16%2===0)drum('h',t,0.8);if(b16===14&&!intro)drum('o',t,0.7);}
    if(b16%2===0&&!outro)note('sawtooth',mtof(nt(deg,0)+(b16%4===2?12:0)),t,sd*1.6,0.12,520);
    if(b16===0)for(const n of chord)note('sawtooth',mtof(n+12),t,sd*15,0.035,1300);
    if(!intro&&part===1)note('square',mtof(chord[s.arp[b16]%3]+24),t,sd*0.9,0.035,2600);
    const m=s.motif[b16];if(!intro&&part===0&&m>=0&&b16%2===0)note('triangle',mtof(nt(deg+m,3)),t,sd*1.8,0.07,3000);
  }else if(kit==='rock'){
    if(!outro){if(b16===0||b16===6||b16===8||(b16===11&&part))drum('k',t);if(b16===4||b16===12)drum('s',t);if(b16%2===0)drum('h',t,1.2);if(b16===0&&bar%8===0)drum('o',t,1.5);}
    if(b16%2===0&&!outro){const r=nt(deg,1);for(const n of [r,r+7])note('sawtooth',mtof(n),t,sd*(b16%4===0?1.8:0.9),0.06,2400,RADIO.dist);note('square',mtof(nt(deg,0)),t,sd*1.5,0.08,700);}
    const m=s.motif[b16];if(part===1&&!intro&&m>=0)note('square',mtof(nt(deg+m,3)),t,sd*1.2,0.04,3400);
  }else{
    if(!outro){if(b16===0||b16===10)drum('k',t,0.7);if(b16===4||b16===12)drum('s',t,0.45);if(b16%2===0)drum('h',t,0.55);}
    if(b16===0||b16===8)note('sine',mtof(nt(deg,1)-12),t,sd*7,0.16);
    if(b16===0||b16===6)for(const n of [...chord,nt(deg+6,1)]){note('sine',mtof(n+12),t,sd*10,0.04);note('triangle',mtof(n+24),t,sd*4,0.012);}
    const m=s.motif[b16];if(!intro&&m>=0&&b16%4===2)note('sine',mtof(nt(deg+m,3)),t,sd*3,0.05);
    if(Math.random()<0.25){const c=AU.ctx,src=c.createBufferSource();src.buffer=AU.nb;const g=c.createGain();g.gain.setValueAtTime(0.03,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.01);src.connect(g);g.connect(RADIO.bus);src.start(t,Math.random());src.stop(t+0.02);}
  }
}
