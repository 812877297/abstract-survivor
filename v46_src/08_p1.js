// Classic combat. Excess burst still deals positive damage, with no invulnerable transition.
function initPace(b){
  G.pace={phase:[0,0,0],files:0,breaks:0,calls:0,dodged:0,final:0,until:0};
  b.capacity=1450;b.lastHitAt=G.t;
}
function paceHit(b,d,weak){
  const dt=Math.max(0,G.t-b.lastHitAt);
  const available=Math.min(2000,b.capacity+dt*(G.t>320?2850:1650));
  const normal=Math.min(available,d);
  b.capacity=available-normal;b.lastHitAt=G.t;
  const extra=d-normal;
  return Math.min(b.hp,(normal+extra*(G.longFight?.015:.035))*(weak?1.28:1));
}
function paceNote(note,dur){Object.assign(G.pace,{note,until:G.t+dur})}
function paceWarnings(){
  const b=G.boss;
  if(!b||b.dead||!b.v46Classic)return;
  ctx.save();ctx.lineWidth=3;
  for(const h of G.hazards){
    if(h.kind!=='rollCall')continue;
    ctx.setLineDash([9,6]);
    ctx.strokeStyle=Math.hypot(G.player.x-h.x,G.player.y-h.y)>h.r+G.player.r*.6?'#117665':'#98203D';
    ctx.beginPath();ctx.arc(h.x,h.y,h.r+10,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#41152B';ctx.fillRect(h.x-22,h.y-14,44,28);
    ctx.fillStyle='#FFF';ctx.font='bold 14px '+FONT;ctx.textAlign='center';ctx.fillText('点名',h.x,h.y+3);
  }
  const f=b.v46FinalCast, c=b.cast;
  if(f||c&&c.type==='file'){
    ctx.translate(b.x,b.y);
    const ray=(a,color,len)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(40*Math.cos(a),40*Math.sin(a));ctx.lineTo(len*Math.cos(a),len*Math.sin(a));ctx.stroke()};
    ctx.setLineDash([12,6]);
    if(f)for(let i=0;i<9;i++){
      ctx.setLineDash([13,7]);ray(i*6.283/9+.2,'#D12F45',520);
      ctx.save();ctx.rotate((i+.5)*6.283/9+.2);ctx.setLineDash([]);
      ctx.strokeStyle='#107963';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(83,-7);
      ctx.lineTo(94,0);ctx.lineTo(83,7);ctx.stroke();ctx.restore();
    }
    else for(let i=-1;i<=1;i++)ray(c.ang+i*c.spread,'#D12F45',365);
  }
  ctx.restore();
}
const monitorBonus=.30;
let prefs1={},panel1='',items1=[],poster1=null,style1=0,ratio1=0,notice1='';
try{prefs1=JSON.parse(localStorage.getItem('abs_opts18')||'{}')||{}}catch(_){}
function flowLevel(){return G&&G.v46&&G.v46.build&&G.v46.build.moyu||0}
function grace1(){return flowLevel()?2.8+flowLevel():1.8}
function idleHint(p){
  if(inBreakZone(p))return '圈内免查岗 · 可移动';
  if(p.charMoyu||eventActive('boss_here'))return '查岗豁免';
  const remain=Math.max(0,grace1()-G.idle)+Math.max(0,G.idleT);
  return (G.charge>=1?'移动半秒释放 · ':'')+'查岗 −6 HP · '+remain.toFixed(1)+'s';
}
function flowMove(p,dt){
  const n=flowLevel();if(!n)return;
  if(!p.moving){
    G.releaseT=0;
    if(G.idle>=(p.charMoyu?1:2))G.charge=Math.min(1,(G.charge||0)+dt*(p.charMoyu?1:.65));
  }else{
    G.releaseT=(G.releaseT||0)+dt;
    if(G.releaseT>=.5&&G.charge>=1){
      G.charge=0;const r=135+18*n;
      v46Ring(p.x,p.y,r,'#2ED3B7',8);
      for(const e of G.enemies.slice())if(!e.dead&&dist2(e.x,e.y,p.x,p.y)<(r+e.r)**2)damageEnemy(e,20*n,p.x,p.y,180,{weapon:'moyu_pulse',pop:false});
    }
    if(G.charge<1)G.charge=0;
  }
}
function target1(p){
  let a=null, d=Infinity;
  const heal=p.hp<p.maxHp*.36&&!prefs1.noAid;
  for(const f of (G.facilities||[]).concat(G.v46&&G.v46.props||[])){
    if(f.cd>0||heal&&!['water','vending','coffee','stall'].includes(f.id))continue;
    const x=dist2(f.x,f.y,p.x,p.y);if(x<d){a=f;d=x}
  }
  return a;
}
function arrow1(e,p){
  const a=Math.atan2(e.y-p.y,e.x-p.x);
  return ['→','↘','↓','↙','←','↖','↑','↗'][Math.round(a*4/Math.PI+8)%8];
}
function objective1(p,c){
  const sp=c.specials||{}, k=sp.kpi;
  if(p.slowT>0)return '减速中 · '+p.slowT.toFixed(1)+'s';
  if(G.pendingLv&&G.pendingSince!=null&&G.t-G.pendingSince>=4&&!G.didPick)return '点下方强化 · 暂停页可选自动弹卡';
  if(G.flashFrom&&G.flashFrom.until>G.t)return '远程攻击来自 '+G.flashFrom.dir;
  if(k&&!k.dead)return 'KPI '+arrow1(k,p)+' '+Math.ceil(100*k.hp/k.maxHp)+'% · 召唤 '+c.kpiSummonT.toFixed(1)+'s';
  if(G.t>=175&&G.t<200){
    const n=+!!c.eliteKills.clientA + +!!c.eliteKills.clientB;
    if(n<2||G.t<180)return '双甲方 '+n+'/2 '+[sp.clientA,sp.clientB].filter(e=>e&&!e.dead).map(e=>arrow1(e,p)).join(' ');
  }
  if(G.t>=260&&G.t<270)return '周一还有 '+Math.ceil(270-G.t)+' 秒 · 精英可跳过';
  if(p.hp<p.maxHp*.36&&!prefs1.noAid){const a=target1(p);if(a)return '补给 '+(a.name||a.def.name)+' '+arrow1(a,p)}
  if(!G.moved1&&G.t<8)return ('ontouchstart' in window?'拖动':'WASD / 方向键')+'躲怪 · 武器自动打';
  if(G.t<6)return '撑过 4 分 30 秒，再击败终极周一';
  if(G.idle>.65||G.charge>=1)return idleHint(p);
  if(G.rage>=85&&!G.rageT)return '即将爆发 · 靠近怪群';
  if(G.rageEnd>G.t)return '爆发清怪 '+(G.kills-G.rageBase)+' · 生命变化 '+Math.round(p.hp-G.rageHp);
  return '';
}
function pickInfo(c,out){
  const p=G.player,ev=EVO[c.id],w=p.weapons.find(q=>q.id===c.id);
  if(c.kind==='psv'&&c.id==='auto'){
    out.desc=p.autoPick?'全图已覆盖 · 提升飞行速度':'经验豆和宝箱全图吸附';
    out.delta=[p.autoPick?(130+70*p.autoPick)+' → '+(200+70*p.autoPick)+' 速度':'飞行速度 200'];
  }
  if(ev&&c.kind!=='psv'&&c.kind!=='v46build'){
    const cap=WEAPONS[c.id].maxLvl,lv=w?w.lvl:0,n=p.passives[ev.need]||0;
    out.tag='武器 '+lv+' → '+Math.min(cap,lv+1);
    out.desc=ev.name+' · '+ev.desc;
    out.delta=[ev.needTxt+' '+Math.min(3,n)+'/3 · 武器满级 '+cap,out.delta[0]||''];
  }
  if(c.kind==='psv')for(const id in EVO)if(EVO[id].need===c.id){
    out.desc=EVO[id].name+' · 需武器满级及本项 3 级';
    out.tag='被动 '+(p.passives[c.id]||0)+' → '+((p.passives[c.id]||0)+1);
  }
  return out;
}
function fateInfo(f){
  const p=G.player,s=G.v46.build.scam||0;
  if(f.id==='slipper'){const n=p.speed*p.speedMul;return {...f,debuff:'移速 '+Math.round(n)+' → '+Math.round(n*.88)}}
  if(f.id==='salary'&&s)return {...f,buff:'金币 ×2 · 增伤'+(G.gold*s>=200?'已满':Math.floor(G.gold*s*.4)+'%')};
  return f;
}

// Versioned, scope-local graph. Preserve enemy links and projectile hit maps.
function pack1(run){
  const seen=new Map(),nodes=[];
  function visit(v){
    if(v==null||typeof v!=='object')return v;
    if(seen.has(v))return [seen.get(v)];
    const id=nodes.length;seen.set(v,id);
    const type=Array.isArray(v)?1:v instanceof Map?2:v instanceof Set?3:0;
    const data=[];nodes.push([type,data]);
    if(type===2)for(const [k,z] of v)data.push([visit(k),visit(z)]);
    else if(type)for(const z of v)data.push(visit(z));
    else for(const k of Object.keys(v)){
      if(v===run&&['grid','texts','parts','rings','cwMap','_runStartPromise','metrics1','_runSessionId'].includes(k))continue;
      if(typeof v[k]!=='function')data.push([k,visit(v[k])]);
    }
    return [id];
  }
  visit(run);return JSON.stringify({v:18,nodes,mode:MODE});
}
function unpack1(raw){
  const {v,nodes,mode}=JSON.parse(raw);if(v!==18)throw Error('version');
  const objects=nodes.map(([n])=>n===1?[]:n===2?new Map():n===3?new Set():{});
  const get=x=>Array.isArray(x)?objects[x[0]]:x;
  nodes.forEach(([n,rows],i)=>{
    const obj=objects[i];
    for(const a of rows){
      if(n===1)obj.push(get(a));
      else if(n===2)obj.set(get(a[0]),get(a[1]));
      else if(n===3)obj.add(get(a));
      else if(!['__proto__','constructor','prototype'].includes(a[0]))obj[a[0]]=get(a[1]);
    }
  });
  const g=objects[0];if(!g.player||!g.player.hp||!g.v46||!g.runId||g.saved)throw Error('invalid');
  return {g,mode};
}
function key1(){return v42SaveKey()+'_classic18'}
function checksum1(raw){let x=1;for(let i=0;i<raw.length;i++)x=(Math.imul(x,31)+raw.charCodeAt(i))>>>0;return x}
function valid1(data){if(!data)return false;const i=data.indexOf('|');return i>0&&checksum1(data.slice(i+1))===Number(data.slice(0,i))}
let offer1=null,scope1='',pendingSave1=false,saveIssue1=false;
function save1(){
  pendingSave1=false;
  if(!v46ClassicEnabled()||G.saved||G.player.hp<=0||G.bossFalling||G.v46.modal&&G.v46.modal.type!=='fate'||!['playing','levelup','paused'].includes(MODE))return;
  try{
    const k=key1(),raw=pack1(G),v=checksum1(raw)+'|'+raw,prev=localStorage.getItem(k);
    if(valid1(prev)&&prev!==v)localStorage.setItem(k+'.prev',prev);
    localStorage.setItem(k,v);
    saveIssue1=localStorage.getItem(k)!==v;scope1='';
  }catch(_){saveIssue1=true}
}
function find1(){
  const k=key1();if(k===scope1)return;
  scope1=k;offer1=null;
  for(const j of [k,k+'.prev'])try{
    const data=localStorage.getItem(j);if(!valid1(data))continue;
    const z=unpack1(data.slice(data.indexOf('|')+1));
    if((PROF.recent||[]).some(a=>a.runId===z.g.runId)||JSON.parse(localStorage.getItem(v42SettleKey())||'{}')[z.g.runId])continue;
    offer1=z;break;
  }catch(_){}
}
function restore1(){
  if(!offer1||scope1!==key1())return;
  const {g,mode}=offer1;offer1=null;
  const a=g.healthAudit;G=g;CUR_MODE=g.modeId;_drng=null;
  auditHealth(g,g.player);Object.assign(g.healthAudit,a);
  g.char=charDef(g.charId||g.char.id)||g.char;
  for(const e of g.enemies)enemyGeneration=Math.max(enemyGeneration,e.generation||0);
  g.texts=[];g.parts=[];g.rings=[];g.grid=buildEnemyGrid(120);g.cwT=0;
  if(g.v46.modal)g.v46.modal.openedAt=v46Now();
  MODE=mode==='levelup'?'levelup':g.v46.modal?'playing':'paused';
  g.pausedByBlur=true;clearInputs();lastTs=0;resumePending=false;g.recovered=true;
  SPLASH.done=true;menuModal=null;END_TAB='summary';panel1='';
}
function settle1(win){
  const r=G.report1={runId:G.runId,win,revives:G.reviveCount||0,gain:G.banked||0,bonus:G.bankBonus||0,kills:G.kills,seconds:G.t,mode:G.modeId,dominant:Object.entries(G.dmgBy||{}).sort((a,b)=>b[1]-a[1])[0]?.[0]||'slipper'};
  if(v46ClassicEnabled()){
    try{for(const k of [key1(),key1()+'.prev'])localStorage.removeItem(k)}catch(_){}
    offer1=null;
  }
  return r;
}
function rng1(){
  if(!G||!G.random1||MODE==='menu'||G.saved)return Math.random();
  const r=G.random1;r.state=(Math.imul(r.state,1664525)+1013904223)>>>0;
  return r.state/4294967296;
}
function loop1(raw){
  const g=G,m=g.metrics1||(g.metrics1={wall:0,play:0,logic:0,paint:0,long:0,peak:0,frames:[],pause:0});
  if(g.v46&&(g.v46.paused||g.v46.modal)){m.pause+=raw;g.acc1=0;return}
  if(raw>.35){MODE='paused';g.pausedByBlur=true;clearInputs();g.acc1=0;save1();return}
  const begin=performance.now(),start=g.t;
  m.wall+=raw;if(raw>.04)m.long++;
  m.frames.push(Math.round(raw*1000));if(m.frames.length>240)m.frames.shift();
  m.peak=Math.max(m.peak,g.enemies.length+g.eprojs.length+g.projs.length+g.gems.length);
  g.acc1=Math.min(.1,(g.acc1||0)+raw);
  const step=1/30;
  for(let i=0;i<3&&g.acc1>=step-1e-9&&MODE==='playing'&&g===G;i++){
    g.acc1-=step;updateGame(step);
    if(g.v46&&(g.v46.paused||g.v46.modal)){g.acc1=0;break}
  }
  m.play+=g.t-start;m.logic+=performance.now()-begin;
  if(v46ClassicEnabled()&&g.lastStage1!==g.v46.classic.stage){g.lastStage1=g.v46.classic.stage;pendingSave1=true}
  if(g.pace&&g.boss&&!g.boss.dead&&g.lastPhase1!==g.boss.phase){g.lastPhase1=g.boss.phase;pendingSave1=true}
  if(pendingSave1)save1();
}

let conflict1=null;
function advice1(win,rv){
  if(win)return G.pace&&!G.pace.final?'让老板没说完最后一句':G.reviveCount?'挑战 · 不用复活再赢一次':'挑战 · 暂停页开启完整机制战';
  const p=G.player;
  if((p.skillCd||0)<=0&&G.char.id==='worker'&&G.char.hasSkill&&!G.bossFalling)return '下次残血点续命咖啡 · 本次倒下时可用';
  if(hitSummary().includes('查岗'))return '查岗前移动一步，离圈后重新计时';
  if(G.boss)return '点名离开虚线圈，清算沿短绿线穿过';
  return rv.recommend;
}
function detail1(win){
  const s=G.v46&&G.v46.classic;
  if(!s||!s.active)return modeDef(G.modeId).name;
  const st=V46_CLASSIC.stages[s.stageIndex||0];
  if(G.pace)return '备战 04:30 · 决战 '+s.bossElapsed.toFixed(1)+'s · 打断 '+G.pace.breaks+' 次';
  const next=V46_CLASSIC.stages[(s.stageIndex||0)+1];
  return st.name+' · 距'+(next?next.name:'周一')+' '+Math.max(0,Math.ceil(st.end-G.t))+'秒';
}
function renderPoster1(){
  const a=document.createElement('canvas');a.width=720;a.height=ratio1?1280:960;
  const c=a.getContext('2d'),h=a.height,r=G.report1;
  const ink=style1?'#153C36':'#221638',accent=style1?'#8BF1CA':'#FFCE46';
  c.fillStyle=ink;c.fillRect(0,0,720,h);c.fillStyle='#FFFAEF';c.fillRect(36,36,648,h-72);
  c.fillStyle=accent;c.fillRect(36,36,648,148);
  function row(t,y,size,color=ink){c.fillStyle=color;c.font='900 '+size+'px '+FONT;c.textAlign='center';c.fillText(t,360,y,570)}
  row(style1?'准时下班证明':'绩效考核报告',129,62);
  row('匿名员工   /   '+modeDef(G.modeId).name,245,32);
  row(r.win?(G.classicRating?.label||'顺利下班'):'再战周一',h*.38,65);
  row(fmtTime(r.seconds),h*.51,109);
  row(r.kills+' 击杀     ·     '+v4616WeaponDisplayName(r.dominant),h*.61,34);
  row('复活 '+r.revives+' 次     /     入账 G'+r.gain,h*.70,32);
  c.strokeStyle=ink;c.setLineDash([10,9]);c.beginPath();c.moveTo(80,h*.77);c.lineTo(640,h*.77);c.stroke();
  row('抽象割草    ·    绷不住了',h-129,32);row('NO. '+r.runId,h-82,22);
  poster1=a;
}
function export1(){
  const done=t=>notice1=t;
  try{
    if(typeof hostEnv!=='undefined'&&hostEnv.saveImage)return hostEnv.saveImage(poster1,done);
    const link=document.createElement('a');link.download='survivor-'+G.runId+'.png';link.href=poster1.toDataURL('image/png');
    if(!('download' in link)||/MicroMessenger/i.test(navigator.userAgent)){
      const img=document.createElement('img');img.src=link.href;
      img.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#141225;z-index:999999';
      img.onclick=()=>img.remove();document.body.appendChild(img);done('长按保存 · 轻触关闭');return;
    }
    document.body.appendChild(link);link.click();link.remove();done('已请求下载，请检查下载列表');
  }catch(_){done('当前无法导出，请截图保存')}
}
function layer1(){
  items1=[];
  if(!SPLASH.done)return;
  if(panel1==='poster'&&MODE!=='win'&&MODE!=='over'||panel1==='options'&&MODE!=='paused'){panel1='';poster1=null}
  function button(label,x,y,w,fn){
    items1.push({x,y,w,h:42,fn});
    uiPanel(x,y,w,42,12,{fill:'#211C36',stroke:'#F9CA58',lw:1.4,noShadow:true});
    uiCenterText(label,x+w/2,y+21,w-10,800,14,'#FFE6A4','center');
  }
  const x=W/2,y=H/2;
  if(MODE==='menu'&&!panel1&&!menuModal&&menuPage==='main'){
    find1();
    if(offer1)button('继续 '+fmtTime(offer1.g.t),12,H-54,126,restore1);
    return;
  }
  if(MODE==='paused'&&!panel1&&v46ClassicEnabled()){
    button(saveIssue1?'存储不足 · 设置':'战斗设置',x-68,6,136,()=>panel1='options');return;
  }
  if(!panel1)return;
  ctx.fillStyle='rgba(15,11,31,.97)';ctx.fillRect(0,0,W,H);
  if(panel1==='poster'){
    const h=Math.min(H-146,(W-26)*poster1.height/poster1.width),w=h*poster1.width/poster1.height;
    ctx.drawImage(poster1,x-w/2,12,w,h);
    const bw=Math.min(154,x-16);
    button(style1?'下班证明':'考核报告',x-bw-4,H-102,bw,()=>{style1^=1;renderPoster1()});
    button(ratio1?'9 : 16':'3 : 4',x+4,H-102,bw,()=>{ratio1^=1;renderPoster1()});
    button('返回',x-bw-4,H-52,bw,()=>{panel1='';poster1=null});
    button('保存海报',x+4,H-52,bw,export1);
    uiCenterText(notice1,x,H-120,W-24,700,12,'#fff','center');
  }else{
    const opts=[['autoPick','升级自动暂停'],['noAid','隐藏补给指引'],['silent','关闭音效'],['noMusic','关闭音乐'],['noBuzz','关闭震动'],['longFight','完整机制战 · 生命 +45%']];
    opts.forEach(([k,name],i)=>button(name+'   '+(prefs1[k]?'开':'关'),x-146,y-210+i*54,292,()=>{
      prefs1[k]=!prefs1[k];
      if(!G.pace)G.longFight=!!prefs1.longFight;
      try{localStorage.setItem('abs_opts18',JSON.stringify(prefs1))}catch(_){}
    }));
    const m=G.metrics1;
    if(m&&m.frames.length)uiCenterText('帧间隔 P95 '+m.frames.slice().sort((a,b)=>a-b)[Math.ceil(.95*m.frames.length)-1]+'ms · 实体峰值 '+m.peak,x,y+131,300,600,13,'#FFF','center');
    uiCenterText(G.pace?'战斗长度下局生效':'完整机制战须在首领登场前开启',x,y+154,300,600,12,'#C6BCF8','center');
    button('保存进度并返回暂停页',x-146,y+180,292,()=>{save1();panel1=''});
  }
}
window.addEventListener('pointerdown',e=>{
  /* V4.6.36：首页「更多玩法与设置」面板打开时，放行给新版菜单接管，避免旧的隐形 home 热区（hero 等）吞掉点击 */
  try{
    if(!panel1 && window.__muse34 && typeof window.__muse34.moreOpen === 'function' && window.__muse34.moreOpen()) return;
  }catch(_){}
  if(!panel1&&!items1.length)return;
  const r=cvs.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  const b=items1.find(q=>pointInRect({x,y},q));
  if(!panel1&&!b)return;
  e.preventDefault();e.stopImmediatePropagation();if(b){items1=[];b.fn()}
},true);
window.addEventListener('keydown',e=>{
  if(!panel1)return;
  if(e.key==='Escape'){panel1='';items1=[];poster1=null}
  e.preventDefault();e.stopImmediatePropagation();
},true);
function mergeDamage1(e,d,weak,crit){
  const b=e.float1;
  if(b&&G.t-b.t<.1){
    b.sum+=d;
    const label=G.texts.find(t=>t.bucket===b);if(label)label.text=(weak?'弱点 ':'')+Math.round(b.sum);
    return false;
  }
  e.float1={t:G.t,sum:d};return true;
}

// Sample reachable exits instead of staggering every pair of elites.
function blocked1(p,r){
  const range=Math.min(195,p.speed*p.speedMul*.85*(p.slowT>0?.62:1));
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=p.x+Math.cos(a)*range,y=p.y+Math.sin(a)*range;
    if(range<r+p.r)continue;
    if(!G.hazards.some(h=>!h.done&&h.dur-h.t<1.35&&dist2(x,y,h.x,h.y)<(h.r+p.r)**2)
       && !G.eprojs.some(q=>!q.dead&&dist2(x,y,q.x+q.vx*.8,q.y+q.vy*.8)<(q.r+p.r)**2))return false;
  }
  return true;
}
function overlay1(){
  if(!compactBattle())return;
  const p=G.player;
  ctx.save();
  for(const e of G.enemies){
    if(e.dead||!e.elite||e.boss)continue;
    if(e.special==='hr'&&e.spT<.8&&e.spT>0){
      ctx.setLineDash([6,4]);ctx.strokeStyle='#80295D';ctx.lineWidth=3;
      ctx.strokeRect(e.x-37,e.y-37,74,74);ctx.setLineDash([]);
      uiCenterText('减速 '+e.spT.toFixed(1),e.x,e.y+55,100,900,13,'#982353','center');
    }
  }
  if(G.edgeUntil>G.t&&!lowFx()&&!AUTO_LOW){
    ctx.lineWidth=5;ctx.strokeStyle='#FFC743';ctx.beginPath();ctx.arc(p.x,p.y,p.r+14,0,6.284);ctx.stroke();
  }
  ctx.restore();
}
