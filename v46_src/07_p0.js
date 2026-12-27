// P0: pooled objects can outlive their identity through cached targets.
let enemyGeneration=0, hitOrigin='';
function liveEnemy(e,generation){
  return !!e && !e.dead && generation!=null && e.generation===generation &&
    Number.isFinite(e.x) && Number.isFinite(e.y);
}
function reportBadEnemy(type,at){
  if(!G) return;
  G.invalidEnemies=(G.invalidEnemies||0)+1;
  if(!G.firstInvalid) G.firstInvalid={type,at,time:G.t};
}
function validateEnemy(e,at){
  if(Number.isFinite(e.x)&&Number.isFinite(e.y)&&
     Math.abs(e.x)<1e12 && Math.abs(e.y)<1e12 && Number.isFinite(e.sp) && Number.isFinite(e.kx||0)&&Number.isFinite(e.ky||0)&&
     !Number.isNaN(e.kx)&&!Number.isNaN(e.ky)) return true;
  e.dead=true; reportBadEnemy(e.type,at); return false;
}
function invalidateRefs(e){
  if(G.cwMap) G.cwMap.delete(e);
  const evt=G.v46 && G.v46.event;
  if(evt && evt.marked){ const i=evt.marked.indexOf(e); if(i>=0) evt.marked.splice(i,1); if(evt.boss===e) evt.boss=null; }
  const s=G.v46, special=s&&s.classic&&s.classic.specials;
  if(special) for(const key in special) if(special[key]===e) special[key]=null;
  // Even a stale spatial grid entry must remain dead until spawn reinitializes it.
}
function applyHit(amount,src){
  const prev=hitOrigin; hitOrigin=src;
  try { hurtPlayer(amount); } finally { hitOrigin=prev; }
}
function loseHealth(amount,src){
  const p=G.player, lost=Math.min(Math.max(0,p.hp),amount);
  if(G.healthAudit)G.healthAudit.takingDamage=true;
  p.hp-=lost;
  if(G.healthAudit)G.healthAudit.takingDamage=false;
  if(!lost) return;
  G.dmgTaken=(G.dmgTaken||0)+lost;
  if(G.v45&&G.v45.stats) G.v45.stats.dmgTaken=(G.v45.stats.dmgTaken||0)+lost;
  const ledger=G.hitLedger||(G.hitLedger=[]);
  ledger.push({t:G.t,src,lost});
  while(ledger.length && ledger[0].t<G.t-8) ledger.shift();
}
function hitSummary(){
  const list=(G.hitLedger||[]).filter(h=>G.t-h.t<=8);
  if(!list.length) return '';
  const sums=new Map();
  for(const h of list) sums.set(h.src,(sums.get(h.src)||0)+h.lost);
  const top=[...sums].sort((a,b)=>b[1]-a[1])[0];
  return '最后一击 '+list[list.length-1].src+' · 近8秒最高 '+top[0]+' −'+Math.round(top[1]);
}
function recordRevival(source){
  G.usedSave=true; if(G.v46) G.v46.deathCause='';
  G.reviveCount=(G.reviveCount||0)+1;
  (G.revivals||(G.revivals=[])).push({id:G.reviveCount,source,t:G.t});
}
function exemptIdle(p){return p.charMoyu || eventActive('boss_here') || inBreakZone(p)}
function inBreakZone(p){
  const ev=G.v46 && G.v46.event, z=ev&&ev.zone;
  return !!(z && ev.id==='moyu_time' && !ev.ended && dist2(p.x,p.y,z.x,z.y)<=z.r*z.r);
}

// Reset ownership on suspension, never convert an old drag into a card choice.
let inputSuspended=false, resumePending=false, prevInputMode='', resumeUntil=0;
function trySkillInput(source){
  const p=G.player, n=G.skillCasts||0, cd=p.skillCd||0;
  useSkill();
  const ok=(G.skillCasts||0)>n;
  const log=G.skillInputs||(G.skillInputs=[]);
  log.push({t:G.t,source,hit:true,before:cd,after:p.skillCd,ok});
  if(log.length>32)log.shift();
  if(!ok && cd<=0)G.centers.push({txt:'当前无法释放技能',dur:.8,life:.8});
}
function clearInputs(){
  keys={}; joy.on=false; joy.id=null; volDrag=null;
}
function suspendInputs(){
  clearInputs(); inputSuspended=true;
  resumePending=!!(G && (MODE==='playing'||MODE==='levelup'||MODE==='revive'||MODE==='richshop'));
}
function wakeInputs(){
  inputSuspended=false; lastTs=0;
}
function syncInput(ts){
  if(MODE!=='playing'||(G&&G.v46&&G.v46.modal)) {
    joy.on=false; joy.id=null;
  }
  if(resumePending&&!inputSuspended&&!document.hidden){
    if(!G||MODE==='menu'||MODE==='over'||MODE==='win'||MODE==='paused') resumePending=false;
    else if(MODE==='playing'&&!(G.v46 && (G.v46.modal||G.v46.paused))){
      MODE='paused'; G.pausedByBlur=true; resumePending=false;
    }
  }
  if(['paused','levelup','revive','richshop'].includes(prevInputMode)&&MODE==='playing') { lastTs=0; resumeUntil=ts+500; }
  if(MODE!=='playing') resumeUntil=0;
  prevInputMode=MODE;
}
window.addEventListener('blur',suspendInputs,true);
window.addEventListener('focus',wakeInputs,true);
window.addEventListener('pageshow',wakeInputs,true);
document.addEventListener('visibilitychange',()=>document.hidden?suspendInputs():wakeInputs(),true);
window.addEventListener('pointerdown',e=>{
  if(!document.hidden && inputSuspended) wakeInputs();
  if(MODE==='playing') resumeUntil=0;
},true);
window.addEventListener('keydown',e=>{
  if(e.repeat && /^(?:[1-4]|Enter| |Escape)$/.test(e.key)){
    e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  if(MODE==='playing') resumeUntil=0;
},true);
cvs.addEventListener('lostpointercapture',e=>{ if(joy.id===e.pointerId) endJoy(e); });

function drawPriorityMessage(){
  const msgs=G.banners.concat(G.centers);
  if(compactBattle() && G.v46.activeBanner) msgs.push(G.v46.activeBanner);
  let best=null,priority=-1;
  for(const m of msgs){
    const text=m.txt||m.text;
    if(!text||m.life<=0) continue;
    const rank=/⚠|离开|点名|预警|躲开|红圈|蓄力/.test(text)?4:
      /精英|甲方|审判|怪潮|击破|宝箱/.test(text)?3:/进化|阶段|觉醒/.test(text)?2:1;
    if(rank>=priority){ priority=rank; best=m; }
  }
  if(!best) return;
  const s=G.v46,c=s&&s.classic;
  if(s&&s.modal) return;
  if(!compactBattle() && priority<4 && c && (c.stageBanner||c.rewardFx)) return;
  const text=(best.txt||best.text).replace(/ · 回血\+0(?!\d)/g,'');
  const top=compactBattle()?119:typeof v4616HudStackY==='function'?v4616HudStackY():90;
  const y=Math.min(H*.5-94,Math.max(top+14,H*.28));
  if(priority<4 && y<top+10) return;
  const w=Math.min(W-24,560);
  ctx.save();
  const size=Math.min(18,Math.max(11,Math.floor((w-26)/text.length)));
  uiPanel((W-w)/2,y-14,w,28,12,{fill:'rgba(20,17,38,.91)',stroke:priority===4?'#FF6565':'#AC8D56',noShadow:true});
  uiCenterText(text,W/2,y,w-22,800,size,priority===4?'#FFB1A1':'#FFE6AD','center');
  ctx.restore();
}
function drawRunSummary(x,y,w,bottom,win){
  const rv=v4616BuildRunReview({kind:'classic',win});
  const stats=[['存活时间',fmtTime(G.t)],['总击杀',G.kills],['最高连杀',G.maxCombo],['本局入账','G'+(G.banked||0)]];
  const raw=G.banked||0,bonus=G.bankBonus||0;
  const lines=['战斗 G'+(raw-bonus)+' + 奖励 G'+bonus+' · 余额 G'+(PROF.gold||0)];
  if(G.achRun&&G.achRun.length) lines.push('成就 '+G.achRun.slice(0,2).map(id=>(achDef(id)||{}).name).join('、')+(G.achRun.length>2?' 等'+G.achRun.length+'项':''));
  lines.push(...v4616ReviewLines(rv,true).slice(0,2));
  lines.push('BOSS '+rv.bossResult+' · 成功复活 '+G.reviveCount+' 次 · 承伤 '+Math.round(G.dmgTaken||0));
  if(!win) lines.push(hitSummary()||rv.failReason);
  lines.push('建议 '+rv.recommend);
  const room=bottom-y, cw=(w-24)/4, hh=Math.min(58,room*.24);
  stats.forEach(([label,value],i)=>{
    const cx=x+12+i*cw;
    uiPanel(cx+2,y,cw-4,hh,9,{fill:'#17142B',stroke:'#4A4266',noShadow:true});
    uiCenterText(String(value),cx+cw/2,y+hh*.36,cw-8,900,Math.min(18,cw*.21),i===3?UI.GOLD:UI.TEXT,'center');
    uiCenterText(label,cx+cw/2,y+hh*.75,cw-6,600,10,UI.MUTED,'center');
  });
  const step=Math.min(25,(room-hh-4)/lines.length);
  lines.forEach((line,i)=>uiCenterText(line,x+16,y+hh+4+(i+.5)*step,w-32,700,Math.min(13,step*.73),i===0?UI.GOLD:i===lines.length-1?'#9DE7DB':UI.TEXT,'left'));
}
function compactBattle(){
  return !!(G && !G.v45 && G.v46 && G.v46.classic && G.v46.classic.active && MODE==='playing');
}
function drawCompactBattle(){
  const p=G.player,s=G.v46,c=s.classic,b=G.boss&&!G.boss.dead?G.boss:null;
  const stage=V46_CLASSIC.stages[c.stageIndex||0]||V46_CLASSIC.stages[0];
  const w=Math.min(620,W-82),x=(W-w-54)/2, cx=x+w/2;
  const box=(xx,y,ww,h,stroke)=>uiPanel(xx,y,ww,h,13,{fill:'rgba(20,18,40,.95)',stroke,lw:1.4,noShadow:true});
  const label=(t,xx,y,m,color,align='center',fs=12)=>uiCenterText(t,xx,y,m,800,fs,color,align);
  ctx.save();
  box(x,10,w,73,stage.color);
  label('Lv.'+p.level+'   ♥ '+Math.ceil(p.hp)+'/'+p.maxHp,x+12,26,w*.48,'#8EE3B7','left',13);
  label('击杀 '+G.kills+'   G'+G.gold,x+w-12,26,w*.46,UI.GOLD,'right');
  const ratio=b?clamp(b.hp/b.maxHp,0,1):Math.min(1,G.t/270);
  ctx.fillStyle='#4B4864'; ctx.fillRect(x+12,39,w-24,4);
  ctx.fillStyle=b?'#FF6479':stage.color; ctx.fillRect(x+12,39,(w-24)*ratio,4);
  label(b?'周一 · '+['','正常上班','董事会','最终清算'][b.phase]:stage.id+'/6  '+stage.name,x+12,55,w*.49,UI.TEXT,'left');
  label(b?Math.ceil(100*ratio)+'% · '+fmtTime(G.t):'距周一 '+fmtTime(Math.ceil(Math.max(0,270-G.t))),x+w-12,55,w*.42,UI.GOLD,'right');
  const status=(G.rageT>0?'狂暴 '+Math.ceil(G.rageT)+'s':'绷 '+Math.floor(G.rage||0)+'%')+
    '   经验 '+Math.floor(100*p.xp/Math.max(1,p.xpNeed))+'%   '+G.combo+' 连杀';
  label(status,cx,71,w-18,'#C8C1E8','center',10.5);
  const a=pauseBtnRect();box(a.x,a.y,a.w,a.h,'#797195');
  ctx.fillStyle='#FFF';ctx.fillRect(a.cx-7,a.cy-8,5,16);ctx.fillRect(a.cx+2,a.cy-8,5,16);
  const ev=s.event, cast=b&&(b.v46FinalCast||b.cast);
  let goal='';
  if(cast)goal=(b.v46FinalCast?'年终清算':cast.type==='file'?'文件投掷 · 可打断':cast.type==='meeting'?'开会':'蓄力')+'  '+Math.max(0,cast.dur-cast.t).toFixed(1)+'s';
  else if(b&&b.weakT>0)goal='弱点暴露 '+b.weakT.toFixed(1)+'s';
  else if(ev&&ev.def)goal=ev.def.name+' · '+(ev.zone?'留圈 '+ev.stayT.toFixed(1)+'/'+ev.goal+'s':ev.def.desc)+' · '+Math.ceil(ev.dur-ev.t)+'s';
  else if(G.t<5)goal=('ontouchstart' in window?'拖动':'WASD / 方向键')+'移动 · 自动攻击 · 躲开红圈';
  else if(G.t<20&&G.retention&&G.retention.newbie)goal='新手保护 −25% · '+Math.ceil(20-G.t)+'s';
  else if(c.stageBanner)goal=stage.sub;
  else if(G.t>=250&&!b)goal='备战 · 董事会精英可跳过';
  else if(G.event)goal=G.event.name||G.event.tip||'';
  else if(!getSet().simpleMode){
    goal=(s.fateOrder||[]).map(id=>V46_FATE_MAP[id].name).concat(V46_BUILD_IDS.filter(id=>s.build[id]).map(id=>V46_BUILDS[id].name+s.build[id])).join(' · ');
  }
  if(goal){box(cx-w/2,89,w,25,'#635990');label(goal,cx,102,w-15,'#F1EAFF')}
  drawPriorityMessage();
  drawClassicControls(p,W<620);
  if(G.bossIntro)drawBossIntro();
  ctx.restore();
}
function auditHealth(g,p){
  const a=g.healthAudit={initial:p.hp,initialMax:p.maxHp,healed:0,restored:0,adjustments:0,maxDelta:0};
  let hp=p.hp,max=p.maxHp;
  Object.defineProperties(p,{
    hp:{enumerable:true,configurable:true,get(){return hp},set(value){
      const diff=value-hp;
      if(diff>0)a[hp<=0?'restored':'healed']+=diff;
      else if(!a.takingDamage)a.adjustments+=diff;
      hp=value;
    }},
    maxHp:{enumerable:true,configurable:true,get(){return max},set(value){a.maxDelta+=value-max;max=value}}
  });
}
