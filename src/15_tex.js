// ================= textures: sign atlas (canvas text) and character portraits =================
const NS_NAMES=['西堤路','石桥路','樱桃路','鼓楼路','钢厂路','中央大道','铁湾大道','钟楼路','渔人路','红砖路','船坞路','吊车路','东堤路'];
const EW_NAMES=['北堤路','北山街','松林街','剧院街','天际街','金融街','商贸街','银杏街','运河北街','运河南街','贝壳街','海风街','海滨大道'];
const FONT_ZH='"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","Source Han Sans SC",sans-serif';
// [key, main text, tagline, background, text colour]  (all brands are made up)
const SIGN_DEFS=[
 ['cvs','便利店 24H','','#1f8a4c','#ffffff'],['bao','鲍记车行','','#b8312a','#ffe08a'],['noodle','铁湾面馆','','#7a1f1a','#fff4e0'],['cafe','海风咖啡','','#5a3b28','#f6e3c4'],
 ['bbq','老王烧烤','','#141414','#ff9a3a'],['lotto','好运彩票','','#c4161c','#ffe14a'],['phone','手机维修','','#1f5fbf','#ffffff'],['pharm','铁湾药房','','#178a52','#ffffff'],
 ['lobster','麻辣小龙虾','','#d6261c','#fff8e8'],['netbar','星辰网吧','','#25215c','#6ff3ff'],['gym','健身房','','#151515','#ffd000'],['flower','花与猫','','#f4b6c8','#4a1f2c'],
 ['hardware','五金杂货','','#e3822a','#1d1a16'],['paper','铁湾日报','','#f4f1ea','#141414'],['vet','宠物医院','','#178f8a','#ffffff'],['tea','奶茶研究所','','#efe0c8','#6b3e1f'],
 ['shoe','修鞋配钥匙','','#5f666e','#ffffff'],['barber','理发','','#21345e','#ffffff'],['fruit','水果超市','','#b7d43a','#1d2a10'],['bun','包子铺','','#fbf7ee','#c4161c'],
 ['ad_beer','铁湾啤酒','一口上头','#d9a521','#2a1a08'],['ad_food','饭点到外卖','30 分钟必达*','#1aa0e8','#ffffff'],['ad_estate','金湾地产','铁湾一号 · 拆旧迎新','#1b1b1f','#e8c46a'],
 ['ad_express','海狮快递','使命必达（大概）','#f2d13a','#1a1a1a'],['ad_live','直播间','家人们 冲！','#ff3d7f','#ffffff'],['ad_bank','铁湾银行','贷款秒批 还款随缘','#0e4a7a','#ffffff'],
 ['ad_ebike','电动车','充电五分钟 堵车两小时','#2ccf8a','#0d2a1d'],['ad_date','相亲网','找个人陪你堵车','#ff7aa8','#ffffff'],['ad_fm','铁湾 FM 88.6','开车就听它','#141414','#ffd000'],
 ['ad_ins','稳当保险','撞了也不慌','#c62828','#ffffff']];
NS_NAMES.forEach((n,i)=>SIGN_DEFS.push(['ns'+i,n,'','#1d4fa3','#ffffff']));
EW_NAMES.forEach((n,i)=>SIGN_DEFS.push(['ew'+i,n,'','#1d4fa3','#ffffff']));
SIGN_DEFS.push(['police','铁湾警察局','','#123a7a','#ffffff'],['tv','铁湾电视台','','#e8e8ec','#c4161c'],['warehouse','码头仓库','','#3a4a5a','#ffd000'],
 ['club','海滨车会','','#0a6aa8','#ffffff'],['depot','快递站','','#f28a2e','#ffffff'],['taxi','出租车调度','','#f2c230','#1a1a1a'],['garage','修车厂','','#2c2f33','#7fe0a0'],
 ['site','金湾地产 · 施工重地','','#f2b705','#141414'],['hosp','铁湾中心医院','急诊 · 24 小时','#d81f2a','#ffffff'],['swat','特警','铁湾警察局','#0e1626','#ffffff']);
// life (21-23): neon shop signs (style n), vertical signs (v), night market stalls, bus stops; all names made up
SIGN_DEFS.push(['n_ktv','星海 KTV','','#0b0a14','#ff4fd8','n'],['n_bar','夜猫酒吧','','#0a0c14','#38e8ff','n'],['n_hotpot','老街火锅','','#120808','#ff5a3a','n'],
 ['n_hotel','海景宾馆','','#0a0e12','#7dff9a','n'],['n_game','电玩城','','#0c0816','#ffd23a','n'],['n_bbq','深夜烧烤','','#120a06','#ffae3a','n'],
 ['n_tea','糖水铺','','#0e0a12','#ff8ac8','n'],['n_fish','烤鱼','','#06100e','#4affd0','n'],['n_pool','桌球','','#080c14','#6ab8ff','n'],
 ['n_noodle','通宵粥粉面','','#100a08','#ffe14a','n'],['n_sea','海鲜大排档','','#060c12','#4ac8ff','n'],['n_disco','不夜城','','#10061a','#c77dff','n'],
 ['v_hotel','海景旅馆','','#0a0e12','#7dff9a','nv'],['v_ktv','歌舞厅','','#12061a','#ff4fd8','nv'],['v_gold','金银首饰','','#140c04','#ffd23a','nv'],
 ['v_dent','牙科诊所','','#06101a','#7fd8ff','nv'],['v_chess','棋牌室','','#120606','#ff5a3a','nv'],['v_teah','老字号茶楼','','#100c06','#ffc46a','nv'],
 ['v_pharm','大药房','','#04140c','#5aff9a','nv'],['v_photo','照相馆','','#0c0c14','#ffffff','nv'],
 ['s_skewer','烤串','','#7a1a0c','#ffe0a0'],['s_tofu','臭豆腐','','#1c1c1c','#ffd23a'],['s_fried','炒粉','','#6a3a08','#ffe14a'],['s_sweet','糖水','','#6a1a3a','#ffc0dc'],
 ['s_oyster','生蚝','','#0c2a5a','#bfe8ff'],['s_milk','奶茶','','#4a2a14','#f6e3c4'],['s_chick','炸鸡','','#6a4a08','#ffe14a'],['s_noodle','凉皮','','#6a140c','#ffffff'],
 ['s_pancake','煎饼','','#3a2a10','#ffd8a0'],['s_squid','铁板鱿鱼','','#0c2a4a','#ffe14a'],['s_ice','冰粉','','#0a3a3a','#c8ffff'],['s_potato','烤红薯','','#3a1a0a','#ffb870'],
 ['market','铁湾夜市','南岸 · 每晚六点开市','#b8141c','#ffe08a'],['bus','公交站','南岸夜市 · 海滨大道 · 码头','#1d6fbf','#ffffff'],
 ['ad_market','南岸夜市','每晚六点 · 不见不散','#b8141c','#ffe08a'],['ad_phone','新手机','夜景随手拍 越拍越清楚','#16161c','#9fe8ff']);
const ATLAS={cells:{},tex:null};
(()=>{
  const cv2=document.createElement('canvas');cv2.width=1024;cv2.height=64*ATLAS_ROWS;const c=cv2.getContext('2d');
  c.fillStyle='#222';c.fillRect(0,0,1024,cv2.height);
  SIGN_DEFS.slice(0,4*ATLAS_ROWS).forEach(([key,main,sub,bg,fg,sty=''],i)=>{
    const x=(i%4)*256,y=Math.floor(i/4)*64;ATLAS.cells[key]=i;
    c.fillStyle=bg;c.fillRect(x,y,256,64);
    const neon=sty.includes('n');
    // neon: a glowing tube frame and glowing letters; otherwise a faint inner frame
    if(neon){c.save();c.shadowColor=fg;c.shadowBlur=10;c.strokeStyle=fg;c.globalAlpha=0.7;c.lineWidth=2.5;c.strokeRect(x+5,y+5,246,54);c.restore();}
    else{c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2;c.strokeRect(x+4,y+4,248,56);}
    c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    const fit=(txt,size,maxW,weight)=>{let s=size;do{c.font=`${weight} ${s}px ${FONT_ZH}`;s-=1;}while(c.measureText(txt).width>maxW&&s>10);};
    const glow=f=>{if(neon){c.save();c.shadowColor=fg;c.shadowBlur=12;f();c.restore();c.save();c.fillStyle='#ffffff';c.globalAlpha=0.35;f();c.restore();}else f();};
    if(sty.includes('v')){ // vertical: the sign is rolled 90 degrees in the world, so each character is turned and the first one sits at the right end
      const ch=[...main],n=ch.length,cw=236/n,fs=Math.min(50,cw*0.9);c.font=`800 ${fs}px ${FONT_ZH}`;
      ch.forEach((t,k)=>glow(()=>{c.save();c.translate(x+246-(k+0.5)*cw,y+32);c.rotate(HPI);c.fillText(t,0,2);c.restore();}));}
    else if(sub){fit(main,30,232,'800');glow(()=>c.fillText(main,x+128,y+24));fit(sub,15,232,'600');c.globalAlpha=0.92;c.fillText(sub,x+128,y+49);c.globalAlpha=1;}
    else{fit(main,36,232,'800');glow(()=>c.fillText(main,x+128,y+34));}
  });
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv2);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(EXT_A)gl.texParameterf(gl.TEXTURE_2D,EXT_A.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(EXT_A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  ATLAS.tex=t;
})();

// ---- character portraits: blocky faces drawn on a 16x16 grid ----
const CHARS={
 ye:{name:'阿野',col:'#ffd000'},bao:{name:'老鲍',col:'#ff9a5a'},huo:{name:'霍姐',col:'#ff6b8a'},k:{name:'小K',col:'#5ad1ff'},
 zhou:{name:'周警官',col:'#9db8ff'},qian:{name:'钱总',col:'#e3c77a'},kehu:{name:'客户',col:'#cfd6dd'},news:{name:'新闻',col:'#ffffff'},thug:{name:'打手',col:'#ff8a80'}};
function drawAvatar(cvs,id){
  const c=cvs.getContext('2d'),s=cvs.width/16,R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*s,y*s,w*s,h*s);};
  const bgs={ye:'#3a2a1c',bao:'#2d3a2a',huo:'#3a1d2a',k:'#1d2f3a',zhou:'#1d2440',qian:'#2a2620',kehu:'#2a2d33',news:'#3a1414',thug:'#2a1a1a'};
  R(0,0,16,16,bgs[id]||'#222');
  if(id==='news'){R(2,3,12,9,'#e8e8ec');R(3,4,10,7,'#1d4fa3');R(4,6,8,1,'#ffffff');R(4,8,6,1,'#ffffff');R(6,12,4,2,'#9aa0a6');R(4,14,8,1,'#9aa0a6');return;}
  const skin={ye:'#d9a066',bao:'#e3b083',huo:'#f1c9a5',k:'#f4c79d',zhou:'#d9a46c',qian:'#efc8a0',kehu:'#e0b48a',thug:'#c98a5a'}[id]||'#e0b48a';
  const shirt={ye:'#d9482b',bao:'#7a5230',huo:'#1d1d22',k:'#39ff9a',zhou:'#1f3f8f',qian:'#5b5f66',kehu:'#8a8f96',thug:'#262626'}[id];
  R(2,13,12,3,shirt);R(6,12,4,1,skin);
  R(4,4,8,9,skin);
  const eye=(y,col='#111')=>{R(5,y,2,1,col);R(9,y,2,1,col);};
  switch(id){
    case 'ye':R(3,2,10,3,'#141414');R(3,4,2,3,'#141414');R(11,4,1,2,'#141414');eye(7);R(7,10,2,1,'#8a3a2a');R(5,13,6,1,'#f2f2f2');break;
    case 'bao':R(4,3,8,2,'#9aa0a6');eye(7);R(5,9,6,1,'#4a3020');R(6,11,4,1,'#8a3a2a');R(4,13,8,1,'#c8a05a');break;
    case 'huo':R(3,2,10,3,'#0c0c10');R(3,4,2,7,'#0c0c10');R(11,4,2,7,'#0c0c10');eye(7);R(7,10,2,1,'#d0103a');R(3,10,1,2,'#f2c94c');R(12,10,1,2,'#f2c94c');break;
    case 'k':R(3,1,10,4,'#f4e27a');R(4,0,2,2,'#f4e27a');R(9,0,2,2,'#f4e27a');R(4,7,8,2,'#101010');R(7,10,2,1,'#c0504a');R(12,9,2,4,'#222');break;
    case 'zhou':R(3,2,10,3,'#16244a');R(2,4,12,1,'#0d1630');R(7,3,2,1,'#f2c94c');eye(7);R(5,6,2,1,'#5a4030');R(9,6,2,1,'#5a4030');R(6,10,4,1,'#7a3a2a');R(7,13,2,3,'#e8e8ec');break;
    case 'qian':R(4,2,8,3,'#2a2622');R(4,4,1,2,'#2a2622');R(5,7,2,1,'#c8a05a');R(9,7,2,1,'#c8a05a');R(7,7,2,1,'#c8a05a');eye(7,'#111');R(6,10,4,1,'#8a4a3a');R(7,13,2,3,'#a0141c');break;
    case 'thug':R(4,3,8,1,'#141414');eye(7);R(6,10,4,1,'#5a2a1a');R(3,8,1,3,'#141414');break;
    default:R(4,2,8,2,'#3b2a1e');eye(7);R(6,10,4,1,'#8a4a3a');
  }
}
