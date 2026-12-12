// ================= phone: replays of finished story missions, records, places to go =================
// Opened from the pause menu (button 手机). Everything is built here; no edits to the page shell.
{const st=document.createElement('style');st.textContent=`
#phone .ph{width:min(780px,100%);height:min(430px,100%);display:flex;flex-direction:column;background:#0f1216;border-radius:26px;box-shadow:0 0 0 6px #23272e,0 0 0 8px #3a3f47,0 20px 60px rgba(0,0,0,.6);overflow:hidden}
.phBar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:7px 22px 6px;font-size:13px;font-weight:700;background:#08090c;color:#cfd6dd;font-variant-numeric:tabular-nums}
.phBar i{font-style:normal;opacity:.7}
.phIn{flex:1;display:flex;min-height:0}
.phNav{display:flex;flex-direction:column;gap:8px;padding:12px;width:136px;flex:none;background:#14181d}
.phNav button{min-height:44px;border-radius:12px;font-weight:700;background:rgba(255,255,255,.06);text-align:left;padding:0 12px}
.phNav button.on{background:var(--y);color:#111}
.phNav .x{margin-top:auto;background:rgba(255,255,255,.12);text-align:center}
.phL{flex:1;overflow:auto;padding:10px 16px 16px;touch-action:pan-y}
.phH{font:400 21px/1.2 "ZCOOL QingKe HuangYou",var(--zh);color:var(--y);margin:8px 0 4px}
.phR{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:15px}
.phR span{flex:1}.phR small{display:block;font-size:12px;opacity:.6}
.phR .btn{min-height:38px;padding:0 14px;font-size:14px;border-radius:10px;flex:none}
.phR.off{opacity:.42}
.phN{font-size:13px;opacity:.7;margin:4px 0 6px}
.phG{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:4px 0 6px}
.phC{background:rgba(255,255,255,.06);border-radius:10px;padding:7px 10px;font-size:12px;opacity:.75}
.phC b{display:block;font-size:14px}.phC.ok{opacity:1;box-shadow:inset 0 0 0 2px rgba(255,208,0,.75)}
@media (max-height:460px){#phone{padding:8px}#phone .ph{height:100%}.phNav{width:112px;padding:8px;gap:6px}.phNav button{min-height:38px;font-size:14px}.phL{padding:6px 12px 12px}}`;document.head.appendChild(st);}
const PHONE=document.createElement('div');PHONE.id='phone';PHONE.className='modal';PHONE.hidden=true;
PHONE.innerHTML='<div class="ph" role="dialog" aria-label="手机"><div class="phBar"><b id="phT"></b><i>铁湾移动 5G</i><b id="phM"></b></div><div class="phIn"><nav class="phNav">'+
  '<button data-t="story">任务回放</button><button data-t="rec">记录</button><button data-t="go">去哪玩</button><button class="x" id="phX">收起手机</button></nav><div class="phL" id="phL"></div></div></div>';
$('app').appendChild(PHONE);
{const b=document.createElement('button');b.className='btn o';b.id='phoneBtn';b.textContent='手机';const r=$('resume');if(r)r.after(b);else{const row=document.querySelector('#pause .row');if(row)row.appendChild(b);}b.onclick=()=>openPhone();}
const PH={tab:'story'};
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function openPhone(tab){if(G.state==='play')setPaused(true);if(G.state!=='pause')return;PHONE.hidden=false;phoneTab(tab||PH.tab);}
function closePhone(){PHONE.hidden=true;}
function phoneTab(t){PH.tab=t;for(const b of PHONE.querySelectorAll('.phNav button[data-t]'))b.classList.toggle('on',b.dataset.t===t);
  const hh=Math.floor(G.hour),mi=Math.floor((G.hour-hh)*60);$('phT').textContent=String(hh).padStart(2,'0')+':'+String(mi).padStart(2,'0');$('phM').textContent='$'+fmt(G.money);
  const L=$('phL');L.textContent='';L.scrollTop=0;({story:phStory,rec:phRec,go:phGo})[t](L);}
for(const b of PHONE.querySelectorAll('.phNav button[data-t]'))b.onclick=()=>phoneTab(b.dataset.t);
$('phX').onclick=closePhone;
// Escape closes the phone first (before the pause menu handler sees it)
addEventListener('keydown',e=>{if(!PHONE.hidden&&(e.code==='Escape'||e.code==='KeyP')){e.stopImmediatePropagation();e.preventDefault();closePhone();}},true);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function phRow(L,title,sub,btnText,fn,off){const r=el('div','phR'+(off?' off':'')),s=el('span',null,title);if(sub)s.appendChild(el('small',null,sub));r.appendChild(s);
  if(btnText){const b=el('button','btn'+(fn?'':' o'),btnText);if(fn)b.onclick=fn;else b.disabled=true;r.appendChild(b);}L.appendChild(r);return r;}

// ---- 任务回放 ----
function phStory(L){
  const why=MS?'任务进行中，先完成或放弃当前任务':heatLevel()>0?'被警方追捕时不能回放':'';
  L.appendChild(el('div','phN',why||'重玩已经完成的剧情任务：不影响剧情进度，只记最快用时。'));
  let ch=0;
  STORY.forEach((d,i)=>{
    if(d.ch!==ch){ch=d.ch;L.appendChild(el('div','phH',CH_NAMES[ch]));}
    const done=i<G.story,best=REPLAY.best[i];
    phRow(L,'「'+d.title+'」',done?(CHARS[d.giver].name+(best?' · 最快 '+mmss(best):' · 还没有回放记录')):'未解锁',done?'回放':'',done&&!why?()=>{closePhone();setPaused(false);replayStory(i);}:null,!done);});
}
// ---- 记录 ----
function phRec(L){
  const n=stuntCount();L.appendChild(el('div','phH','特技飞跃 '+n+'/'+STUNTS.length));
  const g=el('div','phG');for(const s of STUNTS){const ok=!!SJ.done[s.id],c=el('div','phC'+(ok?' ok':''));c.appendChild(el('b',null,s.name));c.appendChild(document.createTextNode(ok?'✓ '+(SJ.best[s.id]||0)+' 米':'未完成'));g.appendChild(c);}
  L.appendChild(g);
  L.appendChild(el('div','phH','活动'));
  const F=ACTS.food,A=ACTS.amb;
  phRow(L,'饭点到外卖 · Lv.'+F.lv,'一轮最多连送 '+F.best+' 单 · 一共送了 '+F.total+' 单');
  phRow(L,'铁湾中心医院急救 · Lv.'+A.lv,'一班最多救 '+A.best+' 人 · 一共救了 '+A.total+' 人');
  L.appendChild(el('div','phH','计时赛'));
  for(const T of TRIALS){const b=TRIAL.best[T.id],md=TRIAL.medal[T.id]||0;
    phRow(L,T.name+(md?' · '+MEDALS[md]:''),(b?'最快 '+tfmt(b)+' · ':'还没跑过 · ')+'金 '+tfmt(T.medal[0])+' / 银 '+tfmt(T.medal[1])+' / 铜 '+tfmt(T.medal[2]));}
  const race=STORY.findIndex(d=>d.steps.some(s=>s.t==='race'));
  if(race>=0)phRow(L,'海滨赛道（剧情「'+STORY[race].title+'」）',REPLAY.best[race]?'回放最快 '+mmss(REPLAY.best[race]):'回放这段剧情来刷新纪录');
  L.appendChild(el('div','phH','剧情与收集'));
  phRow(L,'剧情 '+Math.min(G.story,STORY.length)+'/'+STORY.length,G.story>=STORY.length?'已通关':'下一段：「'+STORY[G.story].title+'」');
  phRow(L,'老照片 '+Object.keys(G.photos).length+'/'+PHOTOS.length,'找到一张 $250，找齐再奖 $5,000');
  L.appendChild(el('div','phH','统计'));
  const S=G.stats;phRow(L,'完成任务 '+S.missions+' · 抢车 '+S.stolen+' · 甩掉警察 '+S.escaped,'飞跃 '+S.jumps+' 次 · 最高时速 '+S.top+' km/h · 最佳漂移 '+S.drift+' 分');
}
// ---- 去哪玩: set a map marker on a place and go ----
function phGo(L){
  const go=(x,z)=>()=>{G.wp={x,z};closePhone();setPaused(false);toast('已设置标记点，跟着紫色路线走');sfx('blip');};
  L.appendChild(el('div','phN','点「导航」在地图上设标记点。'));
  L.appendChild(el('div','phH','活动'));
  const lock=G.story<1?'完成第一个剧情任务后开放':null;
  phRow(L,'饭点到外卖 · 金融街',lock||'骑摩托送外卖，限时，撞一下小费就少一点','导航',go(FOOD.x,FOOD.z),!!lock);
  phRow(L,'铁湾中心医院 · 运河北街',lock||'开救护车把伤员送回医院；也可以开上任何一辆救护车出车','导航',go(HOSP.x,HOSP.z),!!lock);
  for(const T of TRIALS)phRow(L,'计时赛 · '+T.name,lock||'开车停到起点线上按黄色按钮 · '+(TRIAL.best[T.id]?'最快 '+tfmt(TRIAL.best[T.id]):'金牌 '+tfmt(T.medal[0])),'导航',go(T.x,T.z),!!lock);
  for(const s of SITES)phRow(L,s.name,lock||s.desc,'导航',go(s.x,s.z),!!lock);
  const left=STUNTS.filter(s=>!SJ.done[s.id]);
  L.appendChild(el('div','phH',left.length?'特技飞跃（还差 '+left.length+' 个）':'特技飞跃（全部完成）'));
  for(const s of (left.length?left:STUNTS)){const r=s.r;phRow(L,s.name,'冲上坡道时至少 '+s.kmh+' km/h，落进黄框里','导航',go(r.x-r.dx*25,r.z-r.dz*25));}
  L.appendChild(el('div','phH','改装和补给'));
  phRow(L,'鲍记车行 · 修车厂','开自己的红色跑车去改装、换颜色','导航',go(BAO.x,BAO.z));
  phRow(L,'黑市枪店 · 码头',G.story<1?'完成第一个剧情任务后开放':'手枪、冲锋枪、子弹、防弹衣','导航',go(BLACK.x,BLACK.z),G.story<1);
  phRow(L,'安全屋 · 西岭','存档、回血','导航',go(SAFE.x,SAFE.z));
}
HOOKS.ib.openPhone=openPhone;HOOKS.ib.closePhone=closePhone;HOOKS.ib.phoneTab=phoneTab;HOOKS.ib.replayStory=replayStory;HOOKS.ib.REPLAY=REPLAY;
