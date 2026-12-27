// 4.6.19. Keep the click path free of full-state serialization.
const screenPose={};
function snapPx(v){return Math.round(v*DPR)/DPR}
function deferPickSave(){if(G&&!G.v45)G.saveAfter=G.t+2.2}
function queueCheckpoint(g){
  const write=()=>{if(G===g&&!g.saved&&!g.saveAfter&&MODE==='playing'&&!document.hidden)save1()};
  if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(d=>{if(d.timeRemaining()>8)write()});
  else if(!g.boss&&g.enemies.length<60)setTimeout(write,80);
}

// A preferred route only weights future offers. It never grants an unearned tier.
let plan2='',fair2=null;
const routes2={
  slipper:['拖鞋流','移动调整射线','龙卷拖尾击退，首领只受伤'],
  keyboard:['键盘流','把追兵拉成一列','全网对线 · 穿透后分裂两枚键帽'],
  moyu:['摸鱼流','停下蓄力，查岗前移动','带薪休假 · 留下保护圈，出圈震荡'],
  runner:['牛马流','追咖啡，保持移动','永动牛马 · 最高五层，短停不掉层'],
  rage:['暴走流','残血暴击换护盾','彻底发疯 · 暴击护盾，冷却 9 秒'],
  scam:['资本流','囤金币，攒筹码收割','满筹码点收割 · 不花存款'],
  blame:['甩锅流','转身引怪撞替身','全员背锅 · 挡一次，破裂嘲讽']
};
function officeState(g){
  return g.office={plan:fair2?'':plan2,move:0,still:0,stacks:0,chips:0,uses:0,blocks:0,shield:0,shieldCd:0,
    vacationCd:0,lureCd:0,wakes:[],splitAt:0,echoAt:0,bonusUntil:0,stock:0,pmStep:0,pmDone:false,stamp:0,visits:0,deskStage:-1,
    routeStats:{move:0,rest:0,repeat:0,offers:0},room:null,bossLesson:0,lesson:null,seed:fair2&&fair2.seed};
}
function office(){return G&&G.v46?.classic?.active&&!G.v45?(G.office||officeState(G)):null}
function normDist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function note2(txt,color='#FFD166'){G.centers.push({txt,color,life:1.7,dur:1.7})}
function wave2(o,r,dmg,weapon,kb=0){
  v46Ring(o.x,o.y,r,'#5FD2CF',6);
  for(const e of G.enemies.slice()){
    if(!e.dead&&normDist(e,o)<e.r+r)damageEnemy(e,dmg,o.x,o.y,e.boss?0:kb,{weapon,hitColor:'#58D4DB'});
  }
}
function onOfficeKill(e){
  const a=office();if(!a)return;
  if(e.v46ClassicElite==='pm'){a.pmDone=true;a.box=null;a.echo=null;v46ClassicDropChest(e.x,e.y,'rare');note2('需求终结 · 稀有箱')}
  if(!e.boss&&G.v46.build.scam>=3&&G.gold>=200&&!(a.collectAt>G.t))a.chips=Math.min(40,a.chips+1);
}
function collect2(){
  const a=office();if(!a||a.chips<40||MODE!=='playing'||G.v46.paused||G.v46.modal||G.bossIntro||G.bossFalling)return;
  a.collectAt=G.t+9;a.chips=0;a.uses++;const p=G.player;
  const stocked=a.stock>=2;a.stock=0;
  if(stocked)for(const e of G.enemies)if(!e.dead&&!e.boss&&normDist(e,p)<390){e.kx=(p.x-e.x)*4;e.ky=(p.y-e.y)*4}
  if(stocked)a.cashBlast={x:p.x,y:p.y,at:G.t+.32};
  wave2(p,260,90+p.level*8,'harvest');note2(stocked?'囤货收割 · 聚怪后爆炸':'收割成功 · 仅消耗筹码');
}
function keyFan(e,pr){
  const a=office();if(!a||pr.copy2)return;
  const fan=G.v46.build.keyboard>=3&&pr.hit.size>=2&&G.t>=a.splitAt;
  if(!fan)return;
  a.splitAt=G.t+.28;
  for(const n of [-.54,.54])sendKey2(e,Math.atan2(pr.vy,pr.vx)+n,pr.dmg*.38,'split');
}
function sendKey2(o,angle,dmg,source){
  if(G.projs.length>=180)return;
  spawnProj({type:'key',x:o.x,y:o.y,vx:Math.cos(angle)*545,vy:Math.sin(angle)*545,r:11,rot:0,pierce:1,dmg,life:.68,hit:new Set(),copy2:source,v46NoScale:true});
}
function wake2(pr){
  const a=office();if(!a||G.v46.build.slipper<3||G.t<(a.wakeAt||0))return;
  a.wakeAt=G.t+.14;a.wakes.push({x:pr.x,y:pr.y,end:G.t+.65,damage:Math.min(55,pr.dmg*.16)});
}
function officeCritical(p){
  const a=office();if(!a||G.v46.build.rage<3||p.hp>p.maxHp*.5||G.t<a.shieldCd)return;
  a.shield=Math.ceil(p.maxHp*.18);a.shieldCd=G.t+9;a.shieldEnd=G.t+3.5;note2('彻底发疯 · 护盾 +'+a.shield);
}
function officeShield(p,d){
  const a=office();if(!a)return d;
  if(a.vacation&&normDist(a.vacation,p)<=84)d*=.45;
  if(a.shield>0&&a.shieldEnd>G.t){const used=Math.min(a.shield,d);a.shield-=used;d-=used;if(d<=0)p.inv=.45}
  return d;
}
function breakLure(a,b){
  const q=a.lure;if(!q)return;
  a.blocks++;a.lure=null;a.taunt={x:q.x,y:q.y,end:G.t+(b.blame>=3?1.8:.55)};
  wave2(q,140,(18+G.player.level*2)*b.blame,'decoy',140);
  if(a.printUntil>G.t){
    a.printUntil=0;
    for(let i=0;i<8;i++)sendKey2(q,i*Math.PI/4,25+G.player.level*2,'print');
    note2('打印机 × 甩锅 · 复印八连发');
  }
}
function officeTick(dt){
  const a=office();if(!a)return;
  const p=G.player,b=G.v46.build,t=G.t;
  if(p.moving){a.move+=dt;a.still=0;a.routeStats.move+=dt}
  else{a.still+=dt;a.routeStats.rest+=dt}
  if(b.runner){
    if(p.moving&&a.move>=1.15){a.stacks=Math.min(1+b.runner+(b.runner===3?1:0),a.stacks+1);a.move=0}
    if(a.still>(b.runner===3?1.25:.65)){a.move=0;a.decay=(a.decay||0)+dt;if(a.decay>=.6){a.stacks=Math.max(0,a.stacks-1);a.decay=0}}
    else a.decay=0;
  }
  if(b.blame&&p.moving&&t>=a.lureCd&&!a.lure){
    a.lure={x:p.x-p.dirx*44,y:p.y-p.diry*44,end:t+4};a.lureCd=t+12-1.6*b.blame;
  }
  if(a.lure){
    if(t>a.lure.end)a.lure=null;
    else for(const q of G.eprojs){if(!q.dead&&normDist(q,a.lure)<q.r+22){q.dead=true;breakLure(a,b);break}}
  }
  if(b.moyu>=3&&G.charge>=1&&!a.vacation&&t>=a.vacationCd){a.vacation={x:p.x,y:p.y,end:t+4};a.vacationCd=t+10}
  if(a.vacation&&(normDist(p,a.vacation)>84||t>=a.vacation.end)){
    if(normDist(p,a.vacation)>84)wave2(a.vacation,210,95+6*p.level,'vacation',220);a.vacation=null;
  }
  if(a.cashBlast&&t>=a.cashBlast.at){wave2(a.cashBlast,305,160+p.level*10,'stock',100);a.cashBlast=null}
  if(a.wakes.length){
    while(a.wakes.length&&a.wakes[0].end<=t)a.wakes.shift();
    for(const e of G.enemies.slice())if(!e.dead&&!(e.wakeCd>t)){
      const trail=a.wakes.find(z=>normDist(e,z)<e.r+37);
      if(trail){e.wakeCd=t+.38;damageEnemy(e,trail.damage,trail.x,trail.y,e.boss?0:180,{weapon:'wake',pop:false})}
    }
  }
  floorTick(a,p,dt);directorTick(a,p,dt);
}
function routeBoost(b,a){
  if(!a)return 1;
  const p=G.player;
  return 1+Math.min(.43,(b.slipper||0)*.032+(b.keyboard||0)*.046+(b.rage||0)*(p.hp<p.maxHp*.5?.09:.018)+
    (b.scam||0)*Math.min(200,G.gold)*.00016+a.stacks*.046+(b.blame||0)*.018+(b.moyu||0)*.014);
}

// One source for the labels, trigger modes and actual payouts in the classic office.
const stations2={
  desk:{name:'电脑工位',glyph:'电',color:'#7456E8',cd:22,xp:30,gold:15},
  water:{name:'饮水机',glyph:'水',color:'#0C9488',cd:21,hp:15,boost:10},
  printer:{name:'打印机',glyph:'印',color:'#4276ED',cd:22,blast:420},
  coffee:{name:'咖啡机',glyph:'咖',color:'#AE512B',cd:20,boost:8},
  vending:{name:'售货机',glyph:'售',color:'#F87539',cd:24,hp:25,gold:15}
};
function initStations(game){
  if(!game.v46?.classic?.active)return;
  const a=officeState(game);
  game.v46.props=[];
  game.facilities=Object.entries(stations2).map(([id,d],i)=>{
    const angle=(i+.45)*Math.PI*.4;
    return {id,...d,x:game.player.x+Math.cos(angle)*242,y:game.player.y+Math.sin(angle)*242,cdMax:d.cd,cd:0,pulse:0,useCount:0,station:true};
  });
  a.ac={x:game.player.x,y:game.player.y-330};
}
function facilityHint(f){
  if(!f.station)return '点按或靠近';
  const v=[f.xp&&'经验+'+f.xp,f.gold&&'G+'+f.gold,f.hp&&'回血'+f.hp,f.boost&&'攻速↑'+f.boost+'s',f.blast&&'冲击波'].filter(Boolean);
  return '靠近/点按 · '+v.join(' ');
}
function coffeeRush(){
  if(!office()||!G.v46.build.runner)return;
  G.office.bonusUntil=G.t+5;note2('咖啡 × 牛马 · 冲刺 5 秒');
}
function stationEffect(f,p){
  if(f.hp)p.hp=Math.min(p.maxHp,p.hp+f.hp);
  if(f.gold)addGold(f.gold);
  if(f.xp)gainXp(f.xp);
  if(f.boost)p.atkBuffT=Math.max(p.atkBuffT||0,f.boost);
  if(f.id==='coffee')coffeeRush();
  if(f.blast){wave2(f,f.blast,110+p.level*11,'facility',260);G.office.printUntil=G.t+12}
  note2(f.name+' · '+facilityHint(f).split(' · ')[1]);
}
const floors2=[
  [16,39,'meeting','会议室','守住 6 秒拿箱'],
  [46,66,'rest','洗手间','安全回血 4 秒'],
  [82,103,'punch','打卡','连续踩 3 个点'],
  [107,127,'lift','电梯','安全换位'],
  [134,153,'rest','洗手间','安全回血 4 秒'],
  [159,181,'director','老板办公室','守住 5 秒拿金箱'],
  [190,212,'meeting','会议室','守住 6 秒拿箱'],
  [219,240,'punch','打卡','连续踩 3 个点'],
  [243,259,'lift','电梯','安全换位']
];
function liftPoint(p){
  if(G.boss||G.t>=265)return null;
  for(let i=0;i<20;i++){
    const angle=i*2.39996,q=v46ClampPoint(p.x+Math.cos(angle)*320,p.y+Math.sin(angle)*320);
    if(normDist(p,q)<190||G.hazards.some(h=>!h.done&&normDist(h,q)<h.r+65)||
      G.enemies.some(e=>!e.dead&&normDist(e,q)<e.r+85)||G.eprojs.some(e=>!e.dead&&normDist(e,q)<e.r+85)||
      G.office?.box&&normDist(G.office.box,q)<150)continue;
    return q;
  }
  return null;
}
function floorTick(a,p,dt){
  const i=floors2.findIndex(f=>G.t>=f[0]&&G.t<f[1]);a.safe=false;
  if(i<0||G.boss){a.room=null;return}
  if(i!==a.deskStage){
    a.deskStage=i;const [,end,id,title,tip]=floors2[i];
    const pos=v46ClampPoint(p.x+(i%2?105:-105),p.y-120);
    a.room={...pos,id,title,tip,end,progress:0,stamps:0,r:id==='punch'?43:80};note2(title+' · '+tip);
    a.ac=v46ClampPoint(p.x,p.y+172);
  }
  const r=a.room;if(!r)return;
  const inside=normDist(r,p)<r.r;
  if(r.id==='punch'&&r.until&&G.t>r.until){r.stamps=0;r.until=0}
  if(!inside){if(r.id!=='rest')r.progress=0;return}
  const gold=r.id==='director';
  r.progress+=dt;
  if(r.id==='lift'){
    const q=liftPoint(p);if(!q){r.tip='出口拥挤，稍候';return}
    p.x=q.x;p.y=q.y;G.cam.x=q.x;G.cam.y=q.y;G.prevCam1={...G.cam};p.inv=Math.max(1.2,p.inv);note2('安全换位 · 保护 1.2 秒');
  }else if(r.id==='rest'){
    a.safe=true;p.inv=Math.max(.12,p.inv);p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.045*dt);
    if(r.progress<4)return;note2('摸鱼结束 · 重新查岗');
  }else if(r.id==='punch'){
    r.stamps++;r.until=G.t+5;
    if(r.stamps<3){Object.assign(r,v46ClampPoint(p.x+(r.stamps===1?105:-96),p.y+70));return}
    a.stamp++;addGold(28);gainXp(18);note2('连续打卡 · G28 + 18 经验');
  }else{
    if(!r.started){r.started=true;v46ClassicSpawnRing(gold?['卷','卷','催','甲','饼']:['卷','卷','催','饼'],{rdMin:155,rdMax:225})}
    if(r.progress<(gold?5:6))return;
    v46ClassicDropChest(r.x,r.y,gold?'legend':'rare');note2(r.title+' · 宝箱到账');
  }
  a.visits++;a.room=null;
}
function directorTick(a,p,dt){
  const t=G.t;
  if(t>=146&&t<158&&!a.pmStarted){
    const e=v46ClassicSpawnSpecial('主管',{tag:'pm',rd:280,hpAbs:6900,dmgAbs:18,spAbs:52,glyph:'产品',color:'#A044C5',xpAbs:55});
    if(e){a.pmStarted=true;e.special=null;e.pm=true;a.nextPM=t+.5;note2('产品经理 · 躲开需求框')}
  }
  const pm=a.pmStarted&&!a.pmDone&&G.enemies.find(e=>e.pm&&!e.dead);
  if(pm&&!G.boss){
    if(a.box&&t>=a.box.end){
      const q=a.box;a.box=null;v46Ring(q.x,q.y,85,'#EF476F',7);
      if(Math.abs(p.x-q.x)<=75&&Math.abs(p.y-q.y)<=62)applyHit(17,'需求爆炸');
    }
    if(t>=a.nextPM){
      a.nextPM=t+2.8;
      switch(a.pmStep++%3){
        case 0:a.box={x:p.x,y:p.y,end:t+1.35};a.echo={x:pm.x,y:pm.y};note2('需求爆炸 · 离开方框');break;
        case 1:for(const dx of [-60,60])spawnEnemy('催',pm.x+dx,pm.y);note2('临时加功能 · 召唤催促怪');break;
        case 2:if(a.echo){pm.x=a.echo.x;pm.y=a.echo.y;a.echo=null;note2('回到第一版 · 只回溯位置')}break;
      }
    }
  }else{a.box=null;a.echo=null}
  const b=G.boss;if(!b||!b.v46Classic||b.dead){a.lesson=null;return}
  if(a.lesson&&a.lesson.phase!==b.phase)a.lesson=null;
  if(!a.lesson&&a.bossLesson!==b.phase&&G.pace.phase[b.phase-1]>(b.phase===3?4.2:2.3)&&
    !b.cast&&!b.v46FinalCast&&b.atkGap<=0&&!G.hazards.some(h=>!h.done)&&!(b.freeze>0)&&!(b.phase===3&&!b.v46FinalUsed)){
    a.bossLesson=b.phase;(a.lessons||(a.lessons=[])).push(b.phase);
    const text=['','画大饼 · 越过扩张圆环','全员开会 · 向外移动抵抗吸引','降本增效 · 回到收缩圈内'][b.phase];
    a.lesson={phase:b.phase,x:b.phase===3?p.x:b.x,y:b.phase===3?p.y:b.y,start:t,text,r:0};
    note2(text);
  }
  const l=a.lesson;if(!l)return;
  const age=t-l.start,d=normDist(l,p);
  l.r=l.phase===3?310-age*75:l.phase===1?30+age*145:235;
  if(l.phase===2&&age>.55&&d>1&&d<l.r){p.x+=(l.x-p.x)/d*dt*62;p.y+=(l.y-p.y)/d*dt*62}
  if(l.phase===1&&!l.hit&&age>.65&&Math.abs(d-l.r)<11){l.hit=true;applyHit(11,'画大饼')}
  if(age>=2.25){
    if(l.phase===3&&d>l.r)applyHit(17,'降本增效');
    b.atkGap=.45;a.lesson=null;
  }
}

// Draw floor markings below projectiles. Text and shape carry the same information as color.
function floorDraw(){
  const a=G.office;if(!a)return;
  const p=G.player;
  ctx.save();ctx.lineWidth=2;ctx.textAlign='center';ctx.textBaseline='middle';
  const carpet=(o,w,h,col)=>{
    ctx.fillStyle=col+'21';ctx.fillRect(o.x-w/2,o.y-h/2,w,h);ctx.setLineDash([8,5]);
    ctx.strokeStyle=col;ctx.strokeRect(o.x-w/2,o.y-h/2,w,h);ctx.setLineDash([]);
  };
  const circle=(o,r,col)=>{
    ctx.beginPath();ctx.arc(o.x,o.y,Math.max(1,r),0,Math.PI*2);ctx.fillStyle=col+'19';ctx.fill();ctx.strokeStyle=col;ctx.stroke();
  };
  const label=(o,dy,text,col)=>{
    ctx.font='bold 12px '+FONT;const w=Math.min(180,ctx.measureText(text).width+14);
    ctx.fillStyle=col;rr(o.x-w/2,o.y+dy-11,w,22,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(text,o.x,o.y+dy,w-8);
  };
  if(a.ac&&!G.boss){carpet(a.ac,256,78,'#13829A');label(a.ac,0,'❄ 空调 · 敌人减速','#165F77')}
  const r=a.room;
  if(r){
    const col=r.id==='director'?'#93233E':r.id==='rest'?'#137663':'#51409C';
    circle(r,r.r,col);ctx.setLineDash([5,4]);circle(r,r.r-7,col);ctx.setLineDash([]);
    label(r,-r.r-10,r.title+' · '+Math.ceil(r.end-G.t)+'s',col);
    if(r.progress>0&&r.id!=='punch'&&r.id!=='lift'){
      ctx.beginPath();ctx.arc(r.x,r.y,r.r,-Math.PI/2,6.283*r.progress/(r.id==='rest'?4:r.id==='director'?5:6)-Math.PI/2);ctx.lineWidth=5;ctx.strokeStyle=col;ctx.stroke();ctx.lineWidth=2;
    }
  }
  for(const w of a.wakes)circle(w,30,'#AA660A');
  if(a.lure){circle(a.lure,22,'#72419E');label(a.lure,0,'替身','#72419E')}
  if(a.taunt?.end>G.t)circle(a.taunt,125,'#743C97');
  if(a.vacation){circle(a.vacation,84,'#00796D');label(a.vacation,74,'带薪休假','#00796D')}
  if(a.shieldEnd>G.t&&a.shield>0)circle(p,37,'#B92F5F');
  if(a.echo)circle(a.echo,28,'#9938BF');
  if(a.box){carpet(a.box,150,124,'#AB153D');label(a.box,53,'改需求 '+Math.max(0,a.box.end-G.t).toFixed(1)+'s','#A51139')}
  if(a.lesson){const l=a.lesson;circle(l,l.r,l.phase===2?'#6941AE':'#A41C38')}
  ctx.restore();
}
function workHint(p){
  const a=G.office;if(!a)return '';
  if(a.lesson)return a.lesson.text;
  if(a.box)return '需求框 · 快离开虚线矩形';
  const r=a.room;
  if(r&&G.t>=r.end-21)return r.title+' '+arrow1(r,p)+' · '+r.tip+(r.id==='punch'?' '+r.stamps+'/3':r.progress>0?' '+r.progress.toFixed(1)+'s':'');
  if(a.shield>0&&a.shieldEnd>G.t)return '护盾 '+Math.ceil(a.shield)+' · '+(a.shieldEnd-G.t).toFixed(1)+'s';
  if(a.stacks)return '牛马 '+a.stacks+' 层 · 攻速 +'+a.stacks*6+'%';
  if(G.v46.build.scam===3)return '收割筹码 '+a.chips+'/40 · 囤货 '+a.stock+'/2';
  return '';
}

// Local challenge codes. The model stream is separate from presentation randomness.
var fairStream2, painting2;
let launch2=false,code2='';
function seedRandom2(){
  const s=fairStream2;
  if(!s||painting2)return Math.random.call(Math);
  s.state=(Math.imul(s.state,1664525)+1013904223)>>>0;
  return s.state/4294967296;
}
function begin2(id,code){
  if(code&&!/^419[0-9]{4}$/.test(code))return;
  panel1='';items1=[];PENDING_RULE=null;PENDING_DAILY=false;PENDING_CHALLENGE=null;
  plan2=id;launch2=true;
  fair2=code?{seed:code,state:Number(code)}:null;
  try{startGame()}finally{launch2=false;plan2='';fair2=null}
}
function routeMenu(button){
  const x=W/2,w=Math.min(324,W-22),left=x-w/2,y=Math.max(4,(H-514)/2);
  ctx.fillStyle='rgba(13,10,29,.93)';ctx.fillRect(0,0,W,H);
  const scale=Math.min(1,H/514),drawButton=button;
  if(scale<1){
    ctx.save();ctx.scale(1,scale);
    button=(...args)=>{drawButton(...args);const b=items1[items1.length-1];b.y*=scale;b.h*=scale};
  }
  try{
  const line=(s,h,c='#FBDB86',size=14)=>uiCenterText(s,x,y+h,w,800,size,c,'center');
  const cell=(s,i,j,f)=>button(s,left+i*(w+6)/3,y+j,(w-12)/3,f);
  if(panel1==='fair'){
    line('好友同局 · 4.6.19',32,'#FFF',22);
    line('打工人 · 普通办公室 · 零商店 · 固定种子',72);
    line('把七位码告诉好友，或清空后输入对方的码',98,'#CDC7E8',13);
    line(code2.slice(0,3)+' - '+code2.slice(3),151,'#FFF',26);
    for(let i=0;i<10;i++)cell(String(i===9?0:i+1),i%3,184+48*Math.floor(i/3),()=>{if(code2.length<7)code2+=String(i===9?0:i+1)});
    cell('退格',1,328,()=>code2=code2.slice(0,-1));cell('清空',2,328,()=>code2='');
    if(/^419[0-9]{4}$/.test(code2))button('开始同局挑战',left,y+380,w,()=>begin2('',code2));
    else line('请输入 419 开头的七位码',402);
    button('返回计划',left,y+430,w,()=>panel1='routes');return;
  }
  line('上班计划',18,'#FFF',21);
  line('点选开局 · 提高对应卡出现机会',46);
  Object.keys(routes2).forEach((id,i)=>{
    const [name,tip]=routes2[id];
    button(name+'   ·   '+tip,left,y+65+i*46,w,()=>begin2(id));
  });
  ['每日挑战','剧情闯关','好友同局','武器图鉴','个人战绩','返回'].forEach((s,i)=>cell(s,i%3,394+48*Math.floor(i/3),()=>{
    panel1='';
    if(i===2){code2=G?.report1?.code||String(4190000+Math.floor(Math.random.call(Math)*10000));panel1='fair'}
    else if(i===0){PENDING_CHALLENGE=null;startDailyRun()}
    else if(i!==5)v45ExitToMenuQuiet(['','v45map','','codex','stats'][i]);
  }));
  }finally{if(scale<1)ctx.restore()}
}
