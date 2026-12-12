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
    const eg=c.createGain();eg.gain.value=0;const ef=c.createBiquadFilter();ef.type='lowpass';ef.frequency.value=700;ef.Q.value=1.5;
    const o1=c.createOscillator();o1.type='sawtooth';const o2=c.createOscillator();o2.type='square';const g2=c.createGain();g2.gain.value=0.45;
    o1.connect(ef);o2.connect(g2);g2.connect(ef);ef.connect(eg);eg.connect(mg);o1.start();o2.start();AU.eng={g:eg,f:ef,o1,o2};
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
    case 'horn':tone('square',392,392,0.38,0.07);tone('square',494,494,0.38,0.07);break;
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
function auUpdate(){
  const c=AU.ctx;if(!c||!AU.eng)return;const t=c.currentTime,car=player.car,playing=G.state==='play';
  let eg=0,ef=600,f1=50;
  if(car&&playing&&!car.dead){const sp=Math.abs(car.vfs||0),gear=Math.min(5,Math.floor(sp/11)),rpm=(sp-gear*11)/11,moto=car.m.k==='moto';
    f1=(moto?78:50)+rpm*(moto?120:75)+gear*10+(car.gas>0.1?8:0);eg=0.04+car.gas*0.05;ef=420+car.gas*1300+rpm*400;}
  AU.eng.o1.frequency.setTargetAtTime(f1,t,0.05);AU.eng.o2.frequency.setTargetAtTime(f1/2,t,0.05);AU.eng.g.gain.setTargetAtTime(eg,t,0.08);AU.eng.f.frequency.setTargetAtTime(ef,t,0.08);
  const pp=refPoint();let sd=1e9;for(const p of cars)if(p.mode==='police'&&(p.chase||p.siren)&&!p.dead)sd=Math.min(sd,Math.hypot(p.x-pp.x,p.z-pp.z));
  AU.sir.g.gain.setTargetAtTime(playing&&sd<170?0.05*(1-sd/170):0,t,0.1);AU.sir.o.frequency.setTargetAtTime(760+230*Math.sin(G.simT*4.4),t,0.03);
  const sl=car?Math.abs(car.slip||0):0;AU.scr.g.gain.setTargetAtTime(playing&&car&&sl>4&&car.spd>8&&!car.air?Math.min(0.07,(sl-4)*0.012):0,t,0.05);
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
function radioName(){return RADIO.st>=STATIONS.length?'电台已关闭':STATIONS[RADIO.st].name+' · 《'+RADIO.song.title+'》';}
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
