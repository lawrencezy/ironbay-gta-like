// ================= missions: dialogue, story campaign, side jobs =================
// ---- dialogue: subtitles with portraits; a phone card for calls ----
const DLG={q:[],cur:null,t:0,call:null,callT:0};
function say(lines,call){for(const l of lines)DLG.q.push(l);if(call){DLG.call=call;DLG.callT=1.6;sfx('call');}}
function dlgBusy(){return !!(DLG.cur||DLG.q.length||DLG.callT>0);}
function dlgSkip(){if(DLG.callT>0){DLG.callT=0;return;}if(DLG.cur)DLG.t=0;}
function dlgStep(dt){
  if(DLG.callT>0){DLG.callT-=dt;return;}
  if(DLG.cur){DLG.t-=dt;if(DLG.t>0)return;DLG.cur=null;}
  if(DLG.q.length){const [who,text]=DLG.q.shift();DLG.cur={who,text};DLG.t=Math.max(2.4,text.length*0.2+0.8);DLG.shown=0;}
}

// ---- side jobs (repeatable) ----
const SITES=[
 {k:'del',name:'快递站',ch:'送',col:0xff8a3d,...SITES_POS.del,desc:'限时把包裹送到指定地点'},
 {k:'taxi',name:'出租车调度',ch:'客',col:0xffd000,...SITES_POS.taxi,desc:'开车接上乘客，按时送到目的地'},
 {k:'race',name:'海滨车会',ch:'赛',col:0x35d0ff,...SITES_POS.race,desc:'限时穿过全部检查点'},
 {k:'heist',name:'码头黑市',ch:'夺',col:0xff4f7a,...SITES_POS.heist,desc:'偷走一辆金色跑车，开进码头仓库'}
].map(s=>({...s,c3:C3(s.col),cd:0}));
const REPAIRS=[SITES_POS.repair,BAO],REPAIR_COST=150;
let MS=null;
function randDest(x,z,dmin,dmax){
  for(let i=0;i<80;i++){const b=BLK[ri(0,N-1)][ri(0,N-1)];if(b.d==='canal')continue;
    const side=ri(0,3),off=(rnd()-0.5)*18,p=sidePt(b.i,b.j,side,off);
    const road=side===0?NS_NAMES[b.i]:side===1?NS_NAMES[b.i+1]:side===2?EW_NAMES[b.j]:EW_NAMES[b.j+1];
    if(pointBlocked(p.x,p.z,0.6))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<dmin||d>dmax)continue;
    return {x:p.x,z:p.z,name:dname(b)+' · '+road};}
  return {x:SAFE.x,z:SAFE.z-6,name:'西岭 · 石桥路'};
}
function startJob(s){
  if(MS)return;const pp=player.car||player;
  if((s.k==='taxi'||s.k==='race')&&!player.car){toast('这个任务要先开上一辆车');return;}
  MS={side:true,k:s.k,site:s,stage:0,t:0,timed:false,c3:s.c3,tip:0,ents:{}};
  if(s.k==='del'){const d=randDest(s.x,s.z,170,430);MS.target=d;MS.limit=Math.round(Math.hypot(d.x-s.x,d.z-s.z)/12+30);MS.t=MS.limit;MS.timed=true;
    MS.reward=Math.round(260+Math.hypot(d.x-s.x,d.z-s.z)*1.6);MS.title='送货';MS.text='把包裹送到 '+d.name;}
  else if(s.k==='taxi'){const d=randDest(pp.x,pp.z,70,190);MS.target=d;MS.title='接乘客';MS.text='去 '+d.name+' 接乘客';
    const p=new Ped(nearestArea(d.x,d.z),0);p.x=d.x;p.z=d.z;p.state='wait';p.mission=true;p.h=rnd()*TAU;p.y=ground(d.x,d.z);peds.push(p);MS.ents.pax=p;}
  else if(s.k==='race'){buildRace(pp);}
  else if(s.k==='heist'){
    const cand=SPOTS.filter(sp=>{const d=Math.hypot(sp.x-s.x,sp.z-s.z);return d>230&&d<460&&!sp.model;}),sp=cand.length?pick(cand):pick(SPOTS);
    if(sp.car){const i=cars.indexOf(sp.car);if(i>=0)cars.splice(i,1);sp.car=null;}
    const c=new Car('sports',sp.x,sp.z,sp.h,'parked');c.col=C3(0xd8b13a);c.mission=true;cars.push(c);sp.used=true;
    MS.ents.car=c;MS.target={x:sp.x,z:sp.z,name:''};MS.title='夺车';MS.text='找到那辆金色跑车';}
  banner(s.name,s.desc,'y');sfx('ok');tip('mission');
}
function buildRace(pp){
  let [k,m]=nodeOf(pp.x,pp.z);let di=0,bd=9;
  for(let d=0;d<4;d++){const a=Math.abs(angDiff(player.car.h,Math.atan2(DIRS[d][0],DIRS[d][1])));if(a<bd&&inGrid(k+DIRS[d][0],m+DIRS[d][1])){bd=a;di=d;}}
  const cps=[];let len=Math.hypot(k*P-pp.x,m*P-pp.z);
  for(let n=0;n<9;n++){const o=[0,1,2,3].filter(d=>d!==OPP[di]&&inGrid(k+DIRS[d][0],m+DIRS[d][1]));di=(o.includes(di)&&rnd()<0.5)?di:pick(o);
    k+=DIRS[di][0];m+=DIRS[di][1];cps.push({x:k*P,z:m*P});len+=P;}
  MS.cps=cps;MS.ci=0;MS.limit=Math.round(len/17+14);MS.t=MS.limit;MS.timed=true;MS.reward=900;MS.title='街头竞速';MS.target=cps[0];MS.text='穿过检查点 1/'+cps.length;
}
function heistGrab(){MS.stage=1;MS.target={...DROP,name:'码头仓库'};MS.text='把跑车开进码头仓库';if(G.heat<2)G.heat=2;G.seenT=0;sfx('alert');toast('防盗警报响了！','r');}
function jobTick(dt){
  const pp=player.car||player,c=player.car,sp=c?c.spd:Math.hypot(player.vx,player.vz),near=(t,r)=>Math.hypot(pp.x-t.x,pp.z-t.z)<r;
  if(MS.timed){MS.t-=dt;if(MS.t<=0){endMission(false,'超时了');return;}}
  if(MS.k==='del'){if(near(MS.target,6)&&sp<9)endMission(true,'',MS.reward+Math.round(MS.t*8));}
  else if(MS.k==='taxi'){
    if(MS.stage===0){if(c&&near(MS.target,8)&&sp<3){
      const i=peds.indexOf(MS.ents.pax);if(i>=0)peds.splice(i,1);MS.ents.pax=null;MS.ents.car=c;
      const d=randDest(pp.x,pp.z,150,360);MS.target=d;MS.stage=1;MS.limit=Math.round(Math.hypot(d.x-pp.x,d.z-pp.z)/12+26);MS.t=MS.limit;MS.timed=true;
      MS.fare=Math.round(180+Math.hypot(d.x-pp.x,d.z-pp.z)*1.3);MS.tip=Math.round(MS.fare*0.5);MS.title='送乘客';MS.text='把乘客送到 '+d.name;sfx('door');toast('乘客上车了');}}
    else{if(c!==MS.ents.car){MS.away=(MS.away||0)+dt;if(MS.away>10){endMission(false,'乘客下车走了');return;}}else MS.away=0;
      if(c===MS.ents.car&&near(MS.target,8)&&sp<4)endMission(true,'',MS.fare+Math.round(MS.tip*clamp(MS.t/MS.limit*1.6,0,1)));}}
  else if(MS.k==='race'){
    if(!c){MS.away=(MS.away||0)+dt;if(MS.away>6){endMission(false,'比赛中下车了');return;}}else MS.away=0;
    if(near(MS.cps[MS.ci],10)){MS.ci++;sfx('cp');if(MS.ci>=MS.cps.length){endMission(true,'',MS.reward+Math.round(MS.t*25));return;}
      MS.target=MS.cps[MS.ci];MS.text='穿过检查点 '+(MS.ci+1)+'/'+MS.cps.length;MS.t+=2;}}
  else if(MS.k==='heist'){const car=MS.ents.car;
    if(MS.stage===0){MS.target.x=car.x;MS.target.z=car.z;}
    else{if(c!==car){MS.away=(MS.away||0)+dt;if(MS.away>25){endMission(false,'跑车被丢下了');return;}}else MS.away=0;
      if(c===car&&near(DROP,7.5)&&sp<6){const rw=Math.round(1600+20*car.hp);exitCar(true);const i=cars.indexOf(car);if(i>=0)cars.splice(i,1);endMission(true,'',rw);}}}
}

// ---- story: original characters and plot ----
const QUAYP=QUAY,PARKN=sidePt(2,4,2),WEST=sidePt(0,5,1),DOWN=sidePt(5,4,3);
const nodesRace=[[5,12],[6,12],[7,12],[8,12],[9,12],[10,12],[11,12],[11,11],[11,10],[11,9],[10,9],[9,9],[8,9],[8,10],[8,11],[8,12],[7,12],[6,12],[5,12]];
const STORY=[
 {ch:1,title:'到站',giver:'bao',call:true,first:true,retry:{x:SAFE.sx,z:SAFE.sz},
  pre:[['bao','阿野！到铁湾了吧？给你收拾的屋子，就是你脚边这栋白房子。'],['ye','表哥……电动车赔了，工作也丢了，现在就剩一个背包。'],
   ['bao','人来了就行。门口那辆红色跑车先借你开，来车行找我，过了运河大桥就到。'],['bao','开慢点！那车是客户的……开玩笑的，是我的。']],
  steps:[{t:'enter',which:'mine',text:'坐进门口的红色跑车'},
   {t:'say',bg:true,lines:[['ye','（铁湾比短视频里看着还大……）']]},
   {t:'goto',x:BAO.x,z:BAO.z,r:8,car:true,stop:true,text:'开到鲍记车行，跟着小地图上的路线'},
   {t:'say',lines:[['bao','哟，车没刮！比你开电动车强。'],['bao','铁湾就三样东西：码头、楼盘，还有堵车。'],['bao','想在这儿混口饭吃，得有辆好车、认识几个人。车行的活你先帮我跑着。'],['bao','对了，码头那边有个黑市，什么都卖。用不着最好，用得着……你自己掂量。']]}],
  reward:300},
 {ch:1,title:'试车',giver:'bao',at:BAO,retry:{x:BAO.x,z:BAO.z+3},
  pre:[['bao','有位客户的轿车修好了，你给送到市中心金融街。'],['bao','客户姓胡，脾气比发动机还大。车上多一道划痕，跑腿费就别想了。']],
  steps:[{t:'spawn',what:'car',model:'sedan',col:0xc8ccd2,x:BAO.x+9,z:BAO.z-2,h:HPI,as:'car'},
   {t:'enter',which:'car',text:'坐进那辆银色轿车'},
   {t:'deliver',x:DOWN.x,z:DOWN.z,r:8,minHp:70,time:150,text:'把车送到金融街，车况保持在 70% 以上'},
   {t:'say',lines:[['kehu','嗯……车况还行。刚才我在楼上看你过弯，挺稳。'],['kehu','跑腿费拿着吧。'],['ye','（这活儿比送外卖强多了。）']]}],
  reward:600},
 {ch:1,title:'家人们',giver:'k',call:true,retry:{x:SITES_POS.race.x,z:SITES_POS.race.z+8,car:'sports'},
  pre:[['k','家人们！今天直播间请来一位神秘新人，陪我跑一圈海滨大道！'],['ye','……我什么时候答应了？'],['k','老鲍说你车开得好。输了请全场奶茶，赢了这把钱你拿走！海滨车会门口见！']],
  steps:[{t:'goto',x:SITES_POS.race.x,z:SITES_POS.race.z,r:10,car:true,text:'开车去海滨车会门口'},
   {t:'race',nodes:nodesRace,rivals:[{name:'小K',col:0x39ff9a},{name:'阿彪',col:0xf1f1f1}],text:'跑赢小K'},
   {t:'say',lines:[['k','可以啊兄弟！直播间都炸了，礼物刷屏！'],['k','以后有好玩的活儿我叫你。对了，码头的霍姐在找司机，我把你号码给她了。']]}],
  reward:1000},
 {ch:2,title:'货',giver:'huo',call:true,retry:{x:QUAYP.x-14,z:QUAYP.z-30},
  pre:[['huo','你就是那个跑赢小K的？我是码头的霍姐。'],['huo','三号泊位有辆白色面包车，开去码头仓库。别开门，别多问。'],['ye','……里面是什么？'],['huo','冷冻带鱼。还有问题吗？']],
  steps:[{t:'spawn',what:'car',model:'van',col:0xf2f2f2,x:QUAYP.x,z:QUAYP.z,h:PI,as:'car'},
   {t:'goto',x:QUAYP.x,z:QUAYP.z,r:9,text:'去码头三号泊位'},
   {t:'enter',which:'car',text:'坐进白色面包车'},
   {t:'say',bg:true,lines:[['zhou','（喇叭）前面的白色面包车，靠边停车！'],['ye','冷冻带鱼也要查？！']]},
   {t:'escape',level:2,text:'甩掉警察'},
   {t:'deliver',x:DROP.x,z:DROP.z,r:8,minHp:15,text:'把面包车开进码头仓库'},
   {t:'say',lines:[['huo','甩掉警察还没把货磕坏，难得。'],['huo','带鱼是真的。箱底压着的东西……你就当没看见。'],['huo','老鲍是我老同学。你帮他，我就帮你。']]}],
  reward:1500},
 {ch:2,title:'跟车',giver:'bao',at:BAO,retry:{x:DOWN.x-20,z:DOWN.z+8,car:'compact'},
  pre:[['bao','金湾地产的人天天来西岭量房子，说要整片拆掉。'],['bao','他们老板钱总有辆黑色商务车，现在就在市中心。你远远跟着，看他去哪儿——别被发现。']],
  steps:[{t:'spawn',what:'tail',x:4*P,z:4*P+LANE,h:HPI,nodes:[[4,4],[5,4],[6,4],[6,5],[6,6],[6,7],[7,7],[8,7],[8,8],[8,9],[8,10],[7.5,10]],end:[SITE.x,SITE.z+9],as:'target'},
   {t:'goto',ent:'target',r:110,car:true,text:'找到那辆黑色商务车'},
   {t:'tail',ent:'target',near:12,far:95,text:'保持距离跟着它，别太近也别跟丢'},
   {t:'say',lines:[['ye','（他们开进了工地……围挡上写着"铁湾一号"。）'],['qian','西岭那片老房子，月底之前必须清空。用什么办法我不管。'],['ye','（得赶紧告诉表哥。）']]}],
  reward:1200},
 {ch:2,title:'拆台',giver:'bao',at:BAO,retry:{x:WEST.x+10,z:WEST.z,car:'suv'},
  pre:[['bao','钱总的人开着三辆黑车在西岭砸店，逼街坊们搬走！'],['bao','把他们的车撞废！撞完他们就没胆再来了。']],
  steps:[{t:'goto',x:WEST.x,z:WEST.z,r:60,car:true,text:'开车去西岭'},
   {t:'spawn',what:'thugs',n:3,as:'thugs'},
   {t:'destroy',ent:'thugs',text:'撞毁钱总手下的黑车'},
   {t:'say',lines:[['bao','干得漂亮！西岭的街坊都在楼上鼓掌呢。'],['bao','不过钱总肯定不会就这么算了。你最近小心点。']]}],
  reward:2000},
 {ch:3,title:'证据',giver:'zhou',call:true,night:true,retry:{x:6*P+6,z:2*P-20,car:'sports'},
  pre:[['zhou','陈野，对吧？我是周警官。你最近在码头干的事，我都知道。'],['zhou','但我更想抓钱总。今晚他的押运车会把一块硬盘送去码头，里面是行贿名单。'],
   ['zhou','把车拦下来，把硬盘交给我。之前的事，我可以当没看见。'],['ye','……我凭什么信你？'],['zhou','凭你没得选。']],
  steps:[{t:'spawn',what:'armored',x:6*P-LANE,z:1*P,h:0,nodes:[[6,1],[6,2],[7,2],[8,2],[9,2],[10,2],[10,3],[10,4],[10,5],[11,5]],as:'truck'},
   {t:'goto',ent:'truck',r:60,car:true,text:'追上钱总的押运车'},
   {t:'stop',ent:'truck',text:'撞停押运车（它到码头就晚了）'},
   {t:'enter',which:'truck',text:'抢下押运车'},
   {t:'escape',level:3,text:'甩掉警察'},
   {t:'goto',x:PARKN.x,z:PARKN.z,r:8,car:true,stop:true,text:'去北山公园见周警官'},
   {t:'say',lines:[['zhou','名单是真的……连我们局里都有人在上面。'],['zhou','我不能把它交回局里。你得帮我把它送出去。']]}],
  reward:3000},
 {ch:3,title:'天亮以前',giver:'zhou',at:PARKN,night:true,retry:{x:PARKN.x,z:PARKN.z+4,car:'sports'},
  pre:[['zhou','运河对面的铁湾电视台，有个记者我信得过。把硬盘直接交给她，让全城都看到。'],['zhou','钱总的人和局里那几个败类都在路上，路障、直升机……你会很难走。'],['ye','我送了三年外卖，还没误过一单。']],
  steps:[{t:'enter',which:'any',text:'找辆车'},
   {t:'heat',level:4},
   {t:'goto',x:TVST.x,z:TVST.z,r:9,car:true,text:'把硬盘送到铁湾电视台'},
   {t:'calm'},
   {t:'say',lines:[['news','本台独家：金湾地产涉嫌巨额行贿，"铁湾一号"项目即日起全面停工……'],['zhou','干得好，阿野。剩下的交给我们。'],
     ['bao','西岭保住了！走，今晚烧烤我请，老王烧烤，管够！'],['huo','铁湾欠你一个人情。码头的活，随时来。'],['k','家人们！今晚的大新闻，主角是我兄弟！']]}],
  reward:5000},
 // ---- chapter 4: he strikes back ----
 {ch:4,title:'回马枪',giver:'bao',call:true,retry:{x:BAO.x,z:BAO.z+50,car:'sports'},
  pre:[['bao','阿野！快来车行！钱总的人堵在门口，说要砸了我的店！'],['ye','新闻都出来了，他还敢？'],['bao','他是疯了！你快来！']],
  steps:[{t:'spawn',what:'gang',x:BAO.x,z:BAO.z-7,n:5,as:'gang'},
   {t:'goto',x:BAO.x,z:BAO.z-12,r:24,text:'赶去鲍记车行'},
   {t:'say',lines:[['bao','阿野！柜台下面有把老手枪，接着！'],['ye','……你一个修车的，怎么会有这个？'],['bao','别问！先把他们赶走！']]},
   {t:'give',w:'pistol',ammo:36},
   {t:'fight',ent:'gang',text:'打退钱总的打手'},
   {t:'say',lines:[['bao','……我这把老骨头，差点交代在这儿。'],['ye','钱总这是狗急跳墙了。'],['bao','新闻出来他就不见了，可他的人还在。你小心点。']]}],
  reward:2500},
 {ch:4,title:'码头交火',giver:'huo',call:true,retry:{x:12*P+2,z:QUAY.z-30,car:'sports'},
  pre:[['huo','钱总要跑路了。他的账本和现金，今晚从三号泊位装船。'],['huo','码头有他一队人看着货车，都带着家伙。'],['huo','人你来摆平，车开回我仓库。账本是钉死他的东西。']],
  steps:[{t:'spawn',what:'gang',x:QUAY.x,z:QUAY.z-3,n:6,gun:'smg',as:'gang'},
   {t:'spawn',what:'car',model:'truck',x:QUAY.x+1,z:QUAY.z+16,h:PI,col:0x2b2f36,as:'truck'},
   {t:'goto',x:QUAY.x,z:QUAY.z,r:45,car:true,text:'去码头三号泊位'},
   {t:'say',lines:[['huo','（电话）后备箱里给你留了把冲锋枪，比你那把小手枪好使。'],['huo','动静大点也没关系，码头今晚归我们。']]},
   {t:'give',w:'smg',ammo:90},
   {t:'fight',ent:'gang',text:'干掉看货的人'},
   {t:'enter',which:'truck',text:'开走货车'},
   {t:'escape',level:2,text:'甩掉警察'},
   {t:'deliver',x:DROP.x,z:DROP.z,r:9,minHp:1,text:'把货车开进码头仓库'},
   {t:'say',lines:[['huo','干净。账本在车上，钱总这回跑不掉了。'],['huo','周警官那边，我会让人把东西送过去。']]}],
  reward:3500},
 {ch:4,title:'收网',giver:'zhou',call:true,night:true,retry:{x:6*P+3,z:5*P+30,car:'sports'},
  pre:[['zhou','账本到了。钱总订了今晚的船，要从北边的私人码头溜走。'],['zhou','局里没人敢动他。阿野，这次我们一起。'],['ye','……要活的？'],['zhou','要活的。让他在法庭上把话说清楚。']],
  steps:[{t:'spawn',what:'bosscar',x:6*P-LANE,z:5*P,h:PI,nodes:[[6,5],[6,3],[5,3],[5,2],[4,2],[4,1],[3,1],[2,1],[1,1],[1,0]],as:'boss_car'},
   {t:'goto',ent:'boss_car',r:60,car:true,text:'追上钱总的车'},
   {t:'stop',ent:'boss_car',fail:'钱总上船跑了',text:'把钱总的车撞停'},
   {t:'spawn',what:'boss',from:'boss_car',guards:3,as:'boss'},
   {t:'catch',ent:'boss',text:'下车，抓住钱总（要活的）'},
   {t:'say',lines:[['qian','你知道我是谁吗？这座城一半的楼都是我盖的！'],['ye','知道。一个欠铁湾一大笔账的人。'],['zhou','钱金湾，你被捕了。'],
     ['news','本台消息：金湾地产董事长钱某昨夜在北港私人码头被警方控制……'],['k','家人们！我兄弟又上新闻了！'],['bao','这回烧烤管够，谁也别跟我抢单！']]}],
  reward:8000,last:true}
];
const CH_NAMES=['','第一章 · 落脚','第二章 · 码头','第三章 · 铁湾之夜','第四章 · 收网'];
function storyDef(){return G.story<STORY.length?STORY[G.story]:null;}
let callWait=0;
function startStory(retry){
  if(retry&&REPLAY.i!=null&&!MS){replayStory(REPLAY.i);return;}REPLAY.i=null;  /* fun: retry after a failed replay replays it */
  const d=storyDef();if(!d||MS)return;
  MS={story:true,def:d,si:-1,ents:{},c3:C3(0xffd36a),title:d.title,text:'',t:0,timed:false};
  if(retry&&d.retry){fadeTo(()=>{placeForRetry(d);beginStory(d,true);});return;}
  beginStory(d,false);
}
function beginStory(d,retry){
  if(d.night&&(G.hour>5&&G.hour<20.5))G.hour=21.2;
  banner((d.first?'':CH_NAMES[d.ch]+'  ')+'「'+d.title+'」',CHARS[d.giver].name+(d.call?' 来电':''),'y');
  if(!retry||d.first)say(d.pre,d.call?d.giver:null);else say(d.pre.slice(-1));
  MS.si=-1;nextStep();
}
function placeForRetry(d){
  clearMissionEnts();G.heat=0;G.seenT=0;for(let i=cars.length-1;i>=0;i--)if(cars[i].mode==='police')cars.splice(i,1);for(let i=peds.length-1;i>=0;i--)if(peds[i].team==='cop')peds.splice(i,1);
  if(player.car)exitCar(true);Object.assign(player,{state:'foot',hp:100,bp:0,yo:0,vy:0,vx:0,vz:0,x:d.retry.x,z:d.retry.z});player.y=ground(player.x,player.z);
  if(d.first&&!cars.some(c=>c.mine&&!c.dead))spawnPersonalCar();
  if(d.retry.car){const c=new Car(d.retry.car,d.retry.x+3,d.retry.z,0,'parked');cars.push(c);enterCar(c);}
  cam.occ=1;
}
function clearMissionEnts(){if(!MS)return;for(const k in MS.ents){const e=MS.ents[k];for(const o of [].concat(e||[])){if(!o)continue;
  if(o instanceof Car){if(o===player.car||o.mine){o.mission=false;continue;}const i=cars.indexOf(o);if(i>=0&&!(MS.keep&&MS.keep.has(o)))cars.splice(i,1);else o.mission=false;}
  else{const i=peds.indexOf(o);if(i>=0)peds.splice(i,1);}}}}
function nextStep(){
  const d=MS.def;MS.si++;
  if(MS.si>=d.steps.length){storyDone();return;}
  const s=d.steps[MS.si];MS.step=s;MS.stT=0;MS.text=s.text||MS.text;MS.target=null;MS.timed=false;
  switch(s.t){
    case 'say':say(s.lines);if(s.bg)nextStep();break;
    case 'spawn':spawnFor(s);nextStep();break;
    case 'heat':G.heat=Math.max(G.heat,s.level);G.seenT=0;G.knownT=10;nextStep();break;
    case 'calm':G.heat=0;for(const c of cars)if(c.mode==='police'){c.chase=false;c.block=false;c.leave=[ri(0,N),ri(0,N)];}nextStep();break;
    case 'escape':G.heat=Math.max(G.heat,s.level);G.seenT=0;G.knownT=8;sfx('alert');break;
    case 'deliver':if(s.time){MS.t=s.time;MS.limit=s.time;MS.timed=true;}MS.target={x:s.x,z:s.z};break;
    case 'goto':if(s.x!=null)MS.target={x:s.x,z:s.z};break;
    case 'race':setupStoryRace(s);break;
    case 'tail':MS.close=0;MS.lost=0;break;
    case 'give':{const had=!!G.arms[s.w];giveGun(s.w,s.ammo);toast((had?'子弹 +':'拿到了'+WEAPONS[s.w].name+'，子弹 ')+s.ammo+(useTouch?' · 按「开枪」射击':' · 按 Q 射击，按住连发'),'y');nextStep();break;}
    case 'fight':for(const q of MS.ents[s.ent])q.alert=true;sfx('alert');break;
  }
}
function spawnFor(s){
  if(s.what==='car'){for(let i=cars.length-1;i>=0;i--)if(Math.hypot(cars[i].x-s.x,cars[i].z-s.z)<4&&cars[i]!==player.car)cars.splice(i,1);
    const c=new Car(s.model,s.x,s.z,s.h,'parked');if(s.col)c.col=C3(s.col);c.mission=true;cars.push(c);MS.ents[s.as]=c;}
  else if(s.what==='tail'){const c=new Car('suv',s.x,s.z,s.h,'ai');c.col=C3(0x141518);c.mission=true;c.route=laneRoute(s.nodes);c.route.push(s.end);c.wi=0;c.maxV=12.5;c.stopAt=true;c.wr=8;c.hold=true;cars.push(c);MS.ents[s.as]=c;}
  else if(s.what==='armored'){const c=new Car('armored',s.x,s.z,s.h,'ai');c.mission=true;c.route=laneRoute(s.nodes);c.route.push([DROP.x-6,DROP.z]);c.wi=0;c.wr=12;c.maxV=13;c.stopAt=true;c.hold=true;cars.push(c);MS.ents[s.as]=c;}
  else if(s.what==='gang'){const arr=[];for(let i=0;i<s.n;i++){const a=i/s.n*TAU+0.4,r=4+(i%3)*3.5;const q=makeShooter(s.x+Math.cos(a)*r,s.z+Math.sin(a)*r*0.6,'thug',i%2&&s.gun?s.gun:'pistol');q.alert=false;q.mission=true;q.side=i%2?1:-1;arr.push(q);}MS.ents[s.as]=arr;}
  else if(s.what==='bosscar'){const c=new Car('suv',s.x,s.z,s.h,'ai');c.col=C3(0x101114);c.hp=c.hpMax=260;c.mission=true;c.route=laneRoute(s.nodes);const e=s.nodes[s.nodes.length-1];c.route.push([e[0]*P,e[1]*P-12]);c.wi=0;c.maxV=21;c.stopAt=true;c.hold=true;cars.push(c);MS.ents[s.as]=c;}
  else if(s.what==='boss'){const c=MS.ents[s.from],fx=Math.sin(c.h),fz=Math.cos(c.h);const b=spawnPedAt(c.x-fz*2,c.z+fx*2,false);b.state='escape';b.boss=true;b.mission=true;b.hp=150;b.seed=1;
    b.jk=C3(0x1d1f2a);b.shirt=C3(0xf4f4f0);b.pants=C3(0x1d1f2a);b.hs=0;b.hair=C3(0x777777);b.skirt=false;b.phone=false;b.fem=false;MS.ents[s.as]=b;
    const gs=[];for(let i=0;i<(s.guards||0);i++){const q=makeShooter(c.x+fz*(2+i)*(i%2?1:-1),c.z-fx*(2+i),'thug',i?'pistol':'smg');q.alert=true;q.mission=true;gs.push(q);}MS.ents.guards=gs;}
  else if(s.what==='thugs'){const loops=[[[0,4],[2,4],[2,7],[0,7]],[[1,5],[3,5],[3,7],[1,7]],[[0,5],[2,5],[2,6],[0,6]]],arr=[];
    for(let i=0;i<s.n;i++){const L=loops[i%loops.length],[k,m]=L[0],c=new Car('suv',k*P,m*P,0,'ai');c.col=C3(0x18191c);c.hp=55;c.mission=true;c.route=laneRoute([...L,L[0]]);c.loop=true;c.wi=1;c.maxV=14;c.flee=true;cars.push(c);arr.push(c);}
    MS.ents[s.as]=arr;}
}
function setupStoryRace(s){
  MS.cps=s.nodes.slice(1).map(([k,m])=>({x:k*P,z:m*P}));MS.ci=0;MS.target=MS.cps[0];
  const st=s.nodes[0],arr=[];
  s.rivals.forEach((r,i)=>{const c=new Car('sports',st[0]*P+(i?-6:6),st[1]*P-(i?3:0),HPI,'ai');c.col=C3(r.col);c.name=r.name;c.mission=true;
    c.route=MS.cps.map(p=>[p.x,p.z]);c.wi=0;c.wr=11;c.maxV=34+i*2;c.rubber=true;c.stopAt=true;c.hold=true;cars.push(c);arr.push(c);});
  MS.ents.rivals=arr;
  if(player.car){const pc=player.car;pc.x=st[0]*P;pc.z=st[1]*P+3.5;pc.h=HPI;pc.vx=pc.vz=0;pc.yr=0;cam.yaw=HPI;}
  MS.countdown=3;sfx('blip');
}
function storyTick(dt){
  const s=MS.step;if(!s)return;MS.stT+=dt;
  const pp=player.car||player,c=player.car,sp=c?c.spd:Math.hypot(player.vx,player.vz);
  const ent=s.ent?MS.ents[s.ent]:null;
  if(MS.timed){MS.t-=dt;if(MS.t<=0){failStory('超时了');return;}}
  const mc=MS.ents.car;if(mc&&mc.dead&&s.t!=='say'&&MS.si<MS.def.steps.length-1&&(s.t==='enter'||s.t==='deliver'||s.t==='escape')){failStory('车被毁了');return;}
  switch(s.t){
    case 'say':if(!dlgBusy())nextStep();break;
    case 'enter':{const want=s.which==='mine'?cars.find(o=>o.mine):s.which==='any'?null:MS.ents[s.which];
      if(want&&want.dead&&s.which!=='mine'){failStory('车被毁了');return;}
      if(want)MS.target={x:want.x,z:want.z};
      if(c&&(!want||c===want)){if(s.which==='car'||s.which==='truck')MS.ents.car=c;nextStep();}break;}
    case 'goto':{const tg=ent?{x:ent.x,z:ent.z}:MS.target;MS.target=tg;
      if(s.car&&!c){MS.text='先找一辆车';break;}MS.text=s.text;
      if(Math.hypot(pp.x-tg.x,pp.z-tg.z)<s.r&&(!s.stop||sp<4)){if(ent)ent.hold=false;nextStep();}break;}
    case 'deliver':{if(c!==mc){MS.text='回到车上';MS.away=(MS.away||0)+dt;if(MS.away>20){failStory('车被丢下了');return;}break;}MS.away=0;MS.text=s.text;
      if(mc.hp<s.minHp){failStory(s.minHp>50?'车被撞坏了，客户不收':'车被毁了');return;}
      if(Math.hypot(pp.x-s.x,pp.z-s.z)<s.r&&sp<6){MS.timed=false;nextStep();}break;}
    case 'escape':{if(c&&mc&&c!==mc&&MS.def.steps[MS.si+1]&&MS.def.steps[MS.si+1].t==='deliver'){MS.text='回到车上';}else MS.text=s.text;
      if(heatLevel()===0){toast('甩掉了！','y');nextStep();}break;}
    case 'race':{
      if(MS.countdown>0){MS.countdown-=dt;MS.text=MS.countdown>0?'准备… '+Math.ceil(MS.countdown):'出发！';
        for(const r of MS.ents.rivals)r.hold=MS.countdown>0;
        if(Math.floor(MS.countdown+dt)!==Math.floor(MS.countdown)&&MS.countdown>0)sfx('blip');if(MS.countdown<=0)sfx('cp');break;}
      if(!c){MS.away=(MS.away||0)+dt;if(MS.away>6){failStory('比赛中下车了');return;}}else MS.away=0;
      G.raceProg=MS.ci;
      for(const r of MS.ents.rivals){r.prog=r.wi;if(r.done&&!r.finT)r.finT=G.simT;}
      if(Math.hypot(pp.x-MS.cps[MS.ci].x,pp.z-MS.cps[MS.ci].z)<11){MS.ci++;sfx('cp');
        if(MS.ci>=MS.cps.length){const beat=MS.ents.rivals.filter(r=>r.finT).length;if(beat===0){toast('第 1 名！','y');nextStep();}else failStory('跑输了，奶茶钱记你账上');return;}
        MS.target=MS.cps[MS.ci];}
      let place=1;for(const r of MS.ents.rivals){const rp=r.finT?999:r.wi;if(rp>MS.ci||(rp===MS.ci&&Math.hypot(r.x-MS.cps[MS.ci].x,r.z-MS.cps[MS.ci].z)<Math.hypot(pp.x-MS.cps[MS.ci].x,pp.z-MS.cps[MS.ci].z)))place++;}
      MS.text=`${s.text} · 第 ${place} 名 · 检查点 ${MS.ci+1}/${MS.cps.length}`;break;}
    case 'tail':{const t=ent;if(t.dead){failStory('目标车被毁了');return;}MS.target={x:t.x,z:t.z};if(!c){MS.text='上车继续跟';}
      const d=Math.hypot(pp.x-t.x,pp.z-t.z);MS.tailD=d;
      if(d<s.near)MS.close+=dt;else MS.close=Math.max(0,MS.close-dt*0.5);
      if(d>s.far)MS.lost+=dt;else MS.lost=0;
      if(MS.close>3.5){failStory('靠太近，被发现了');return;}
      if(MS.lost>6){failStory('跟丢了');return;}
      if(t.done&&t.spd<1){MS.tailD=null;nextStep();}
      else if(c)MS.text=s.text+(d<s.near*1.6?' · 太近了！':d>s.far*0.8?' · 快跟丢了！':'');break;}
    case 'destroy':{const arr=ent,left=arr.filter(o=>!o.dead&&o.hp>0).length;MS.text=`${s.text}（还剩 ${left} 辆）`;
      const live=arr.find(o=>!o.dead);MS.target=live?{x:live.x,z:live.z}:null;if(left===0){toast('全部撞废了！','y');nextStep();}break;}
    case 'fight':{const arr=ent,left=arr.filter(q=>!q.ko&&!q.fled&&peds.indexOf(q)>=0).length;MS.text=`${s.text}（还剩 ${left} 个）`;
      if(left===0&&arr.some(q=>q.fled))toast('剩下的人跑了','y');
      let nb=null,nd=1e9;for(const q of arr)if(!q.ko&&!q.fled){const d=Math.hypot(q.x-pp.x,q.z-pp.z);if(d<nd){nd=d;nb=q;}}MS.target=nb?{x:nb.x,z:nb.z}:null;
      if(left===0){toast('都放倒了！','y');nextStep();}break;}
    case 'catch':{const b=ent;MS.target={x:b.x,z:b.z};const d=Math.hypot(player.x-b.x,player.z-b.z);
      if(c){MS.text=Math.hypot(pp.x-b.x,pp.z-b.z)<25?'下车追！':s.text;}else MS.text=s.text+' · '+Math.round(d)+'m';
      if(!c&&player.state==='foot'&&d<2.6){b.state='wait';b.h=Math.atan2(player.x-b.x,player.z-b.z);toast('抓住了！','y');nextStep();}
      else if(Math.hypot(pp.x-b.x,pp.z-b.z)>190){failStory('让他跑了');return;}break;}
    case 'stop':{const t=ent;MS.target={x:t.x,z:t.z};
      if(t.done&&!t.stalled){failStory(s.fail||'押运车到了码头');return;}
      if(t.hp<160&&!t.stalled){t.stalled=true;t.mode='parked';t.driver=false;t.gas=0;t.brake=1;const fx=Math.sin(t.h),fz=Math.cos(t.h);spawnPedAt(t.x+fz*2,t.z-fx*2,true);toast((t.model==='armored'?'押运车':'钱总的车')+'被撞停了！','y');nextStep();}
      else MS.text=`${s.text} · 车况 ${Math.max(0,Math.round((t.hp-160)/100*100))}%`;break;}
  }
}
function storyDone(){
  if(MS.replay){replayDone();return;}  /* fun: a replay from the phone does not move the story on */
  const d=MS.def;G.money+=d.reward;G.stats.missions++;G.stats.story=G.story+1;
  if(d.last){banner('全剧终','铁湾还在，你的故事也还在 · 奖励 $'+fmt(d.reward),'y');setTimeout(()=>toast('自由模式：零活、电台、飞跃坡道都在等你','y'),3600);}
  else banner('任务完成','+$'+fmt(d.reward),'y');
  sfx('ok');MS.keep=new Set([player.car].filter(Boolean));clearMissionEnts();MS=null;G.story++;callWait=12;save();
  if(G.story===1)setTimeout(()=>toast('地图上的彩色圆点是零活，金色「剧」是下一段剧情','y'),3800);
}
// ---- replays from the phone: a finished mission played again from its retry point, timed; best times in kv('replays') ----
const REPLAY={i:null,best:{}};
{const s=kv('replays');if(s&&s.best)for(const k in s.best)if(typeof s.best[k]==='number')REPLAY.best[k]=s.best[k];}
function replayStory(i){
  const d=STORY[i];if(!d||MS||i>=G.story||fading)return false;REPLAY.i=i;
  MS={story:true,replay:true,ri:i,def:d,si:-1,ents:{},c3:C3(0xffd36a),title:d.title,text:'',t:0,timed:false};
  fadeTo(()=>{if(!MS||!MS.replay)return;placeForRetry(d);beginStory(d,true);MS.t0=G.simT;});return true;
}
function replayDone(){
  const i=MS.ri,d=MS.def,tm=G.simT-(MS.t0??G.simT),old=REPLAY.best[i],rec=!old||tm<old,ts=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  if(rec){REPLAY.best[i]=Math.round(tm*10)/10;kvSet('replays',{best:REPLAY.best});}
  banner('回放完成','「'+d.title+'」用时 '+ts(tm)+(rec?' · 新纪录':' · 最快 '+ts(old)),'y');sfx('ok');
  MS.keep=new Set([player.car].filter(Boolean));clearMissionEnts();MS=null;REPLAY.i=null;callWait=Math.max(callWait,12);
}
function failStory(why){
  if(!MS)return;sfx('fail');banner('任务失败',why,'bad');
  const d=MS.def;clearMissionEnts();MS=null;
  if(G.state==='play'){G.state='failed';$('failT').textContent='「'+d.title+'」失败';$('failS').textContent=why;$('fail').hidden=false;}
}
function endMission(ok,msg,reward){
  if(!MS)return;
  if(MS.story){if(!ok)failStory(msg);return;}
  const s=MS.site;
  if(ok){G.money+=reward;G.stats.missions++;banner('任务完成','+$'+fmt(reward),'y');sfx('ok');save();}
  else{banner('任务失败',msg||'','bad');sfx('fail');}
  if(MS.ents.pax){const i=peds.indexOf(MS.ents.pax);if(i>=0)peds.splice(i,1);}
  if(MS.ents.car)MS.ents.car.mission=false;
  s.cd=G.simT+(ok?20:8);MS=null;
}
function missionTick(dt){
  if(MS){if(MS.story)storyTick(dt);else jobTick(dt);return;}
  const d=storyDef();
  if(d&&d.call&&G.state==='play'&&heatLevel()===0&&!dlgBusy()){callWait-=dt;if(callWait<=0)startStory(false);}
}
function contextAction(){
  if(G.state!=='play'||player.state!=='foot')return null;const pp=player.car||player;
  for(const f of HOOKS.ctx){const a=f(pp);if(a)return a;}
  if(!MS){const d=storyDef();if(d&&d.at&&Math.hypot(pp.x-d.at.x,pp.z-d.at.z)<5.5)return {label:'开始剧情：'+d.title,fn:()=>startStory(false),story:true};}
  if(!MS&&G.story>=1)for(const s of SITES)if(G.simT>=s.cd&&Math.hypot(pp.x-s.x,pp.z-s.z)<5)return {label:'接零活：'+s.name,fn:()=>startJob(s)};
  if(player.car)for(const r of REPAIRS)if(Math.hypot(pp.x-r.x,pp.z-r.z)<7)return player.car.mine&&heatLevel()===0?{label:'改装车间',fn:()=>openShop(r)}:{label:'修车 $'+REPAIR_COST,fn:repairCar};
  if(G.story>=1&&Math.hypot(pp.x-BLACK.x,pp.z-BLACK.z)<5)return {label:'黑市枪店',fn:openGunShop};
  if(Math.hypot(pp.x-SAFE.x,pp.z-SAFE.z)<5)return {label:'存档并休息',fn:()=>{save();player.hp=100;toast('已存档，体力已恢复','y');sfx('coin');}};
  return null;
}
function repairCar(){const c=player.car;if(!c)return;if(c.hp>=c.hpMax-1){toast('车况良好，不用修');return;}if(G.money<REPAIR_COST){toast('钱不够修车');return;}
  G.money-=REPAIR_COST;c.hp=c.hpMax;c.burnT=0;G.nitro=1;toast('修好了，氮气也加满了','y');sfx('coin');}
