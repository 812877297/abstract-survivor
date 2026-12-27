/* ==========================================================================
 * V4.6.0 留存专项改造 —— 02_systems.js
 * 留存埋点 / 前30秒新手时间轴 / 命运卡 / 8 随机事件 / 场景互动 / 流派构筑 / 广告模拟
 * 规则：所有新增效果均为真实逻辑；广告仅网页测试环境模拟，不伪造上传或真实广告成功
 * ========================================================================== */

/* ---------- 留存埋点：本地缓冲 + 抽象上报接口（未配置服务器上传，明确标记本地测试） ---------- */
const V46_ANALYTICS = {
  source: 'local_test',
  uploadStatus: 'not_configured',
  endpoint: null,
  data: null,
  init: function(){
    const d = v46ReadJson(V46_SAVE_KEYS.analytics, null);
    if(d && Array.isArray(d.events)) this.data = d;
    else this.data = { source:'local_test', uploaded:false, uploadStatus:'not_configured', createdAt:Date.now(), events:[], totals:{} };
    if(!this.data.totals) this.data.totals = {};
    return this.data;
  },
  track: function(name, props){
    try{
      if(!this.data) this.init();
      // name 为保留字段（埋点事件名），props 中的业务字段改名/保留但不允许覆盖 name
      const ev = Object.assign({ ts:Date.now(), mode:(G && G.v46) ? G.v46.mode : (typeof MODE !== 'undefined' ? MODE : 'unknown'), runT:(G && G.v46) ? Number((G.t || 0).toFixed(1)) : 0, source:'local_test', uploaded:false }, props || {}, { name:name });
      this.data.events.push(ev);
      if(this.data.events.length > 600) this.data.events.splice(0, this.data.events.length - 600);
      this.data.totals[name] = (this.data.totals[name] || 0) + 1;
      this.data.updatedAt = Date.now();
      v46WriteJson(V46_SAVE_KEYS.analytics, this.data);
    }catch(e){}
    return true;
  },
  dump: function(){ if(!this.data) this.init(); return JSON.parse(JSON.stringify(this.data)); },
  summary: function(){
    const d = this.dump();
    const byMode = {};
    d.events.forEach(function(e){ const m = e.mode || 'unknown'; if(!byMode[m]) byMode[m] = {}; byMode[m][e.name] = (byMode[m][e.name] || 0) + 1; });
    return { source:'local_test', uploadStatus:'not_configured', uploaded:false, totalEvents:d.events.length, totals:d.totals, byMode:byMode };
  },
  // 抽象上报接口：当前仅保留扩展点，不发送请求、不把 uploaded 写成 true；接入后端后再实现
  flush: function(){ return Promise.resolve({ ok:false, uploaded:false, status:'not_configured', source:'local_test', reason:'V4.6 网页版未配置留存上报后端，数据仅保存在本地 localStorage' }); }
};
function v46AnalyticsTrack(name, props){ return V46_ANALYTICS.track(name, props); }

/* ---------- 通用小工具 ---------- */
const V46_UI = { menuModal: null }; // 菜单页（无 G）时模拟广告弹窗的临时状态
function v46State(){ return (typeof G !== 'undefined' && G && G.v46) ? G.v46 : null; }
function v46GetActiveModal(){ const s = v46State(); return (s && s.modal) ? s.modal : V46_UI.menuModal; }
function v46OpenMenuAdModal(slot, onDone, opts){
  opts = opts || {};
  V46_UI.menuModal = { type:'ad', slot:slot, startedAt:Date.now(), durMs:opts.durMs || 1800, onDone:onDone, title:opts.title || ('测试环境模拟广告 · ' + slot) };
  v46AnalyticsTrack('ad_show', { slot:slot, mode:'menu', env:'web-test-mock', mock:true });
  v46Sfx('event');
  return true;
}
function v46HasFate(id){ const s = v46State(); return !!(s && s.fates && s.fates[id]); }
function v46BuildLevel(id){ const s = v46State(); return (s && s.build && s.build[id]) ? s.build[id] : 0; }
function v46ClampPoint(x, y){
  try{
    const v = (typeof G !== 'undefined' && G && G.v45) ? G.v45 : null;
    if(v && v.arena){
      const a = v.arena, pad = 46;
      x = clamp(x, a.x + pad, a.x + a.w - pad);
      y = clamp(y, a.y + pad, a.y + a.h - pad);
    }
  }catch(e){}
  return { x:x, y:y };
}
function v46InMonitor(x, y){
  const s = v46State(); if(!s || !s.monitorZones || !s.monitorZones.length) return false;
  for(let i = 0; i < s.monitorZones.length; i++){
    const z = s.monitorZones[i]; if(!z) continue;
    if(dist2(x, y, z.x, z.y) <= z.r * z.r) return true;
  }
  return false;
}
/* 居中大字：按文案长度与屏宽自适应字号，避免长提示（尤其是出场 1.3 倍放大阶段）在窄屏两侧被裁切 */
function v46Center(text, color, life, base){
  try{
    if(typeof G === 'undefined' || !G) return;
    G.centers = G.centers || [];
    const txt = String(text), ww = (typeof W === 'number' && W > 0) ? W : 390, b = base || 20;
    const fs = Math.max(11, Math.min(b, Math.floor(ww * 0.84 / (1.32 * Math.max(1, txt.length)))));
    // 同一句正在飘就不再重复入队；新的 ⚠ 预警替换旧的 v46 ⚠ 预警，避免连续点名叠字
    const warn = txt.indexOf('⚠') === 0;
    G.centers = G.centers.filter(function(c){ return c && c.txt !== txt && !(warn && c.v46 && String(c.txt || '').indexOf('⚠') === 0); });
    G.centers.push({ txt: txt, life: life || 1.3, dur: life || 1.3, color: color || '#FFD23F', size: fs, v46: 1 });
  }catch(e){}
}
function v46Toast(text, color){
  try{
    if(typeof G !== 'undefined' && G){
      v46Center(String(text), color || '#FFD23F', 1.6, 22);
      if(G.v45 && typeof v45Say === 'function') { try{ v45Say(String(text), color || '#FFD23F', 1.6); }catch(e){} }
    }
  }catch(e){}
}
function v46Sfx(name){ try{ if(typeof sfx === 'function') sfx(name); }catch(e){} }
function v46Ring(x, y, max, color, lw){
  try{ if(typeof pushRing === 'function') pushRing({ x:x, y:y, r:0, max:max, life:0.42, dur:0.42, color:color || '#FFD23F', lw:lw || 7 }); }catch(e){}
}
function v46Burst(x, y, color, n, size){
  try{ if(typeof burst === 'function') burst(x, y, color, n || 10, size || 14); }catch(e){}
}

/* ---------- 新玩家识别：只对第一次进入 V4.6 的玩家播放整套新手加速 ---------- */
function v46FirstRunInfo(){
  const d = v46ReadJson(V46_SAVE_KEYS.firstRun, null);
  return d && typeof d === 'object' ? d : { tutDone:false };
}
function v46MarkTutorialDone(){
  const d = v46FirstRunInfo();
  if(!d.tutDone){ d.tutDone = true; d.at = Date.now(); v46WriteJson(V46_SAVE_KEYS.firstRun, d); }
  const s = v46State(); if(s){ s.tutorialActive = false; }
}

/* ---------- 每局初始化：由 startGame 包装器在开局完成后调用 ---------- */
function v46OnRunStart(game, modeTag){
  if(!game || !game.player) return;
  const isV45 = !!(game.v45);
  const hypeOn = !isV45; // V4.6.7：闯关模式不再赠送开局「试用期狂暴」，只保留经典割草模式
  const first = v46FirstRunInfo();
  const isNewbie = !first.tutDone;
  const classicOn = v46ClassicModeActive(game);
  const p = game.player;
  // 兼容 V4.5 缺失字段：升级三选一 / 羁绊依赖这些容器
  p.passives = p.passives || {};
  game.bonds = game.bonds || {};
  game.bondZones = game.bondZones || [];
  game.bondFx = game.bondFx || [];
  game.evoQueue = game.evoQueue || [];
  game.usedWeapons = game.usedWeapons || ['slipper'];
  game.usedWeapons = game.usedWeapons.slice();
  if(!game.usedWeapons.length) game.usedWeapons.push('slipper');
  if(!game.centers) game.centers = [];
  if(!game.banners) game.banners = [];
  if(!game.gems) game.gems = [];
  if(!game.chests) game.chests = [];
  if(!game.coinDrops) game.coinDrops = [];
  if(!game.items) game.items = [];
  // 关闭旧经典随机事件计时，由 V4.6 事件系统统一接管
  game.nextEventT = 999999;
  // V4.6.1 开局爽感：经典模式前期（V4.6.8 起 30 秒）额外拾取范围（结束时还原，避免永久改数值）；V4.6.7 起闯关模式不赠送
  const hypeMagnet = hypeOn ? V46_HYPE.magnetBonus : 0;
  try{ if(hypeMagnet) p.magnet = (p.magnet || 0) + hypeMagnet; }catch(e){}
  // 新玩家不再把同屏怪硬卡在 12 只，给前期脆皮怪潮留出割草空间，同时封顶防止堆怪
  try{ if(game.retention && isNewbie && game.retention.enemyCap < 30) game.retention.enemyCap = 30; }catch(e){}

  const v46 = {
    version: V46_VERSION,
    mode: isV45 ? 'v45' : 'classic',
    startedAt: v46Now(),
    tutorialActive: isNewbie,
    tutorialDoneAt: 0,
    isNewbieRun: isNewbie,
    // V4.6.12：经典模式加长阶段控制器（仅经典普通模式初始化 active；其他模式为 null，完全隔离）
    classic: classicOn ? {
      active: true,
      stage: 1,
      stageIndex: 0,
      stageId: 'newbie',
      stageStartedAt: 0,
      enteredOnce: false,
      completedStages: {},
      stageEvents: {},
      stageRewards: {},
      skippedEvents: [],
      eventLock: false,
      eventLockUntil: 0,
      bossWarned: false,
      bossStarted: false,
      bossPhase: 0,
      bossKilled: false,
      berserkUntil: 0,
      nextBerserkEliteT: 0,
      kpiSummonT: 0,
      eliteKills: {},
      finalWaveKilled: 0,
      finalWaveTotal: 0,
      stageBanner: null,
      lastReward: null,
      completedTracked: false,
      failTracked: false,
      // V4.6.12 P1：阶段奖励动画 / 结算评级战绩卡 / 动态难度 / 每日任务与成就进度
      rewardFx: null,
      rating: null,
      finishHpPct: 1,
      bossSec: 0,
      lowHpEvents: 0,
      lowHpCd: 0,
      dynAssist: false,
      dynFlow: false,
      dailyRun: false,
      dailyStage4: false,
      dailyBoss: false
    } : null,
    fates: {},
    fateOrder: [],
    fateOffers: 0,
    // V4.6.14：经典模式首张命运卡读取经典专属时间表（新玩家 38s / 老手 40s），避开 30 秒狂暴自动强化期
    nextFateT: classicOn ? ((isNewbie ? V46_CLASSIC.fateTimes.newbie[0] : V46_CLASSIC.fateTimes.veteran[0]) || 38) : (isNewbie ? V46_TIMELINE.firstFateAt : V46_TIMELINE.veteranFateAt),
    fatePending: null,   // V4.6.2：命运卡到点后先进入待选，不强制弹窗打断战斗
    chipEnter: {},       // V4.6.2：HUD 加成徽章入场动画时间戳
    build: { slipper:0, keyboard:0, moyu:0, scam:0, rage:0 },
    event: null,
    eventToast: null,
    eventsCompleted: 0,
    eventsFailed: 0,
    lastEventId: null,
    nextEventT: isNewbie ? V46_TIMELINE.firstEventAt : V46_TIMELINE.veteranEventAt,
    evtPickups: [],
    monitorZones: [],
    props: [],
    propFloor: 0,
    modal: null,
    paused: false,
    deathDenied: false,
    deathPromptPending: false,
    chestAd: null,
    adBusy: false,
    adBonusText: null,
    flags: { firstKill:false, firstUpgrade:false, firstEvent:false, firstDeath:false, alive10:false, alive30:false, stageClear:false, exit:false },
    timers: { spawnedFirstKill:false, droppedFirstXp:false, levelFallback:false, spawnedFirstElite:false },
    startPos: { x: p.x, y: p.y },
    moved: false,
    inMonitor: false,
    idleHealAcc: 0,
    moyuPulseT: 2.5,
    extraSpawnT: 1.2,
    chargeSeq: 0,
    ads: { reviveUsed:false, reviveOffered:false, doubleClaimed:false, chestUsed:0, dailyClaimed:false },
    hype: {
      earlyT: hypeOn ? V46_HYPE.duration : 0,
      magnetBonus: hypeMagnet,
      magnetRestored: !hypeOn,
      packs: 0,
      nextPackT: V46_HYPE.packStart,
      earlyKills: 0,
      bursts: 0,
      nextBurstAt: V46_HYPE.burstEvery,
      burstBusy: false,
      burstFx: null,
      started: true
    },
    _lastMode: (typeof MODE !== 'undefined' ? MODE : 'playing')
  };
  game.v46 = v46;
  // 场景互动物件：按当前主题 / 关卡主题配置投放 3 个
  try{ v46SpawnPropsForRun(game, isV45); }catch(e){}
  // 埋点：开局
  v46AnalyticsTrack('game_start', { tutorial:isNewbie, mode:v46.mode, stage: isV45 && game.v45.cfg ? game.v45.cfg.stageId : 'classic' });
  v46AnalyticsTrack('battle_start', { tutorial:isNewbie, mode:v46.mode, stage: isV45 && game.v45.cfg ? game.v45.cfg.stageId : 'classic' });
  v46AnalyticsTrack('hype_start', { mode:v46.mode, duration:hypeOn ? V46_HYPE.duration : 0, tutorial:isNewbie });
  // V4.6.2：不再在屏幕正中弹「试用期狂暴」大字打断开局；改为底部胶囊徽章 + 进度条常驻提示
}

/* ==========================================================================
 * V4.6.12 经典模式加长：阶段控制器 / 固定事件时间轴 / 阶段补给 / 精英调度
 * 兼容门槛：G.modeId==='normal' && !G.isDaily && !G.isChallenge && !G.v45
 * 其他模式（地狱/无尽/暴富/摸鱼/每日/好友挑战/闯关/隐藏关）完全不受影响
 * ========================================================================== */
function v46ClassicModeActive(game){
  const g = game || (typeof G !== 'undefined' ? G : null);
  if(!V46_CLASSIC.enabled || !g || !g.player) return false;
  if(g.modeId !== 'normal' || g.isDaily || g.isChallenge || g.v45) return false;
  if(g.v46 && g.v46.mode && g.v46.mode !== 'classic') return false;
  return true;
}
function v46ClassicEnabled(){
  if(typeof G === 'undefined' || !G || !G.player) return false;
  const s = G.v46;
  if(!s || !s.classic || !s.classic.active) return false;
  if(G.modeId !== 'normal' || G.isDaily || G.isChallenge || G.v45) return false;
  return true;
}
function v46ClassicState(){ const s = v46State(); return (s && s.classic && s.classic.active) ? s.classic : null; }
function v46ClassicStageIndex(t){
  const tt = (typeof t === 'number') ? t : ((G && G.t) || 0);
  const ss = V46_CLASSIC.stages; let idx = 0;
  for(let i = 0; i < ss.length; i++){ if(tt >= ss[i].start) idx = i; }
  return idx;
}
function v46ClassicDynAdj(){
  // P1-09 阶段难度动态微调：只做温和的辅助/节奏修正，不改变 P0 基础数值表
  const s = v46State(), c = s && s.classic, p = (typeof G !== 'undefined' && G) ? G.player : null;
  if(!c || !c.active || !p) return { dmg:1, spawn:1 };
  let dmg = 1, spawn = 1;
  const revived = !!(G && G.reviveCount > 0);
  const low = c.lowHpEvents || 0;
  if(revived){ dmg *= 0.95; spawn *= 0.93; c.dynAssist = true; }
  if(low >= 3){ dmg *= 0.96; spawn *= 0.95; c.dynAssist = true; }
  const hpPct = p.hp / Math.max(1, p.maxHp);
  if(!s.isNewbieRun && !revived && (c.stageIndex || 0) >= 2 && hpPct > 0.85){ spawn *= 1.03; c.dynFlow = true; }
  dmg = Math.max(0.85, Math.min(1, dmg));
  spawn = Math.max(0.80, Math.min(1.05, spawn));
  return { dmg:dmg, spawn:spawn };
}
function v46ClassicMul(){
  if(!v46ClassicEnabled()) return V46_CLASSIC.stageMul[0];
  const base = V46_CLASSIC.stageMul[v46ClassicStageIndex()] || V46_CLASSIC.stageMul[0];
  const adj = v46ClassicDynAdj();
  return Object.assign({}, base, { dmg: base.dmg * adj.dmg, spawn: base.spawn * adj.spawn });
}
function v46ClassicSpawnMul(){
  if(!v46ClassicEnabled()) return 1;
  const c = v46ClassicState(); if(!c) return 1;
  let m = v46ClassicMul().spawn || 1;
  if(G.t < (c.berserkUntil || 0)) m *= V46_CLASSIC.berserk.spawnMul;
  return m;
}
function v46ClassicNormalCap(){
  if(!v46ClassicEnabled()) return 99999;
  const c = v46ClassicState(); if(!c) return 99999;
  if(c.bossStarted || c.bossWarned && G.t >= V46_CLASSIC.boss.warnAt) return V46_CLASSIC.bossCap;
  return v46ClassicMul().cap || 99999;
}
function v46ClassicBlockNormalSpawn(){
  if(!v46ClassicEnabled()) return false;
  const c = v46ClassicState();
  return !!(c && c.bossStarted);
}
function v46ClassicBossActive(b){
  return !!(b && b.v46Classic && typeof G !== 'undefined' && G && G.boss === b && !b.dead);
}
function v46ClassicHazardRoom(){
  return !G.hazards || G.hazards.length < V46_CLASSIC.boss.hazardCap;
}
function v46ClassicEventInterval(){
  if(v46ClassicEnabled()) return { min: V46_CLASSIC.eventIntervalMin, max: V46_CLASSIC.eventIntervalMax };
  return { min: V46_TIMELINE.eventIntervalMin, max: V46_TIMELINE.eventIntervalMax };
}
function v46ComputeNextFateT(s){
  s = s || v46State();
  if(s && v46ClassicEnabled()){
    const tms = (s.isNewbieRun ? V46_CLASSIC.fateTimes.newbie : V46_CLASSIC.fateTimes.veteran) || [];
    const idx = s.fateOffers || 0;
    if(idx < tms.length) return Math.max(tms[idx], (G.t || 0) + 1.5);
    return 999999;
  }
  return (G.t || 0) + 70;
}
function v46ClassicRandomEventBlocked(){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || !v46ClassicEnabled()) return false;
  if(c.eventLock || c.bossWarned || c.bossStarted) return true;
  if(G.t >= 256) return true; // 最终备战窗口不再开启新的随机事件
  if(s.fateOffers < 3 && s.nextFateT - G.t < 10 && s.nextFateT > G.t - 1.5) return true; // 让路给命运卡
  return false;
}
function v46ClassicTrack(name, extra){
  const s = v46State(), c = s && s.classic;
  const props = Object.assign({
    mode: 'normal',
    version: V46_VERSION,
    stage: c ? c.stage : 0,
    runT: (typeof G !== 'undefined' && G) ? Number(((G.t) || 0).toFixed(1)) : 0,
    playerLevel: (typeof G !== 'undefined' && G && G.player) ? (G.player.level || 1) : 1,
    kills: (typeof G !== 'undefined' && G) ? (G.kills || 0) : 0
  }, extra || {});
  v46AnalyticsTrack(name, props);
}
function v46ClassicHeal(rate){
  const p = G && G.player; if(!p) return 0;
  const before = p.hp;
  const amt = Math.max(1, Math.round(p.maxHp * rate));
  p.hp = Math.min(p.maxHp, p.hp + amt);
  return Math.max(0, Math.round(p.hp - before));
}
function v46ClassicDropChest(x, y, type){
  if(!G || !G.chests) return false;
  if(G.chests.length >= 30){ addGold(15); return false; }
  const cfg = V46_CLASSIC;
  const tx = (typeof x === 'number') ? x : G.player.x + 70;
  const ty = (typeof y === 'number') ? y : G.player.y;
  G.chests.push({ x:tx + rnd(-16, 16), y:ty + rnd(-16, 16), type:type || 'normal', t:0, dead:false, v46ClassicStage:true });
  v46Ring(tx, ty, 150, '#FFD23F', 6);
  return true;
}
function v46ClassicSpawnMob(type, opts){
  opts = opts || {};
  let x = opts.x, y = opts.y;
  if(x === undefined || y === undefined){
    const a = (opts.a !== undefined) ? opts.a : Math.random() * 6.283;
    const rmin = opts.rdMin || 170, rmax = opts.rdMax || 250;
    const rd = rmin + Math.random() * Math.max(0, rmax - rmin);
    const pt = v46ClampPoint(G.player.x + Math.cos(a) * rd, G.player.y + Math.sin(a) * rd);
    x = pt.x; y = pt.y;
  }
  const e = spawnEnemy(type, x, y);
  if(!e) return null;
  if(opts.hpMul) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * opts.hpMul));
  if(opts.dmgMul) e.dmg = Math.max(1, Math.round(e.dmg * opts.dmgMul));
  if(opts.spMul) e.sp = e.sp * opts.spMul;
  e.v46ClassicEvent = true;
  return e;
}
function v46ClassicSpawnRing(types, opts){
  opts = opts || {};
  const p = G.player, n = types.length, out = [];
  const a0 = Math.random() * 6.283;
  for(let i = 0; i < n; i++){
    const a = a0 + (i / Math.max(1, n)) * 6.283;
    const rdMin = opts.rdMin || 195, rdMax = opts.rdMax || 270;
    const rd = rdMin + ((i % 3) * (rdMax - rdMin)) / 3 + Math.random() * 12;
    const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
    const e = v46ClassicSpawnMob(types[i], Object.assign({ x:pt.x, y:pt.y }, opts.mob || {}));
    if(e) out.push(e);
  }
  return out;
}
function v46ClassicSpawnSpecial(type, opts){
  opts = opts || {};
  const p = G.player;
  const a = Math.random() * 6.283, rd = opts.rd || 225;
  const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
  const e = spawnEnemy(type, pt.x, pt.y);
  if(!e) return null;
  e.v46ClassicEvent = true;
  e.v46ClassicElite = opts.tag || 'elite';
  if(opts.hpMul) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * opts.hpMul));
  if(opts.hpAbs) e.hp = e.maxHp = Math.max(1, Math.round(opts.hpAbs));
  if(opts.dmgMul) e.dmg = Math.max(1, Math.round(e.dmg * opts.dmgMul));
  if(opts.dmgAbs) e.dmg = Math.round(opts.dmgAbs);
  if(opts.spAbs) e.sp = opts.spAbs;
  if(opts.rAbs) e.r = opts.rAbs;
  if(opts.xpAbs !== undefined) e.xp = opts.xpAbs;
  if(opts.glyph) e.glyph = opts.glyph;
  if(opts.color) e.color = opts.color;
  if(!G.enemies) G.enemies = [];
  return e;
}
function v46ClassicSpecials(){
  const c = v46ClassicState(); if(!c) return {};
  if(!c.specials) c.specials = {};
  return c.specials;
}

/* ---------- 阶段补给（自动发放、不暂停、不弹强化卡、只发一次） ---------- */
function v46ClassicGrantReward(time){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || c.stageRewards[time]) return false;
  const rw = V46_CLASSIC.rewards[time]; const info = V46_CLASSIC.rewardsInfo[time] || { name:'阶段补给', desc:'' };
  if(!rw) return false;
  c.stageRewards[time] = true;
  const p = G.player;
  const parts = [];
  if(rw.gold){ addGold(rw.gold); parts.push('G+' + rw.gold); }
  if(time === 90){
    const n = 6;
    for(let i = 0; i < n; i++){
      const a = i / n * 6.283 + 0.3, rd = 44 + (i % 2) * 16;
      if(!G.gems) G.gems = [];
      if(G.gems.length >= 700){ const old = G.gems.shift(); if(old) { old.xp = (old.xp || 1) + 4; } }
      G.gems.push({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, vx:0, vy:0, xp:4, r:6, big:false });
    }
    parts.push('经验豆×6');
  }
  if(rw.heal){
    const h = v46ClassicHeal(rw.heal);
    parts.push('回血+' + h);
  }
  if(time === 145 || time === 250){
    v46ClassicDropChest(p.x + 76, p.y, 'rare');
    parts.push(time === 250 ? '稀有宝箱' : '阶段宝箱');
  }
  if(time === 260){
    v46ClassicHeal(0.12); parts.push('回血12%');
    p.inv = Math.max(p.inv || 0, 2.0); parts.push('无敌2s');
    p.atkBuffT = Math.max(p.atkBuffT || 0, 10); parts.push('攻速↑10s');
  }
  c.lastReward = { t: time, name: info.name, text: parts.join(' · '), at: Number((G.t || 0).toFixed(1)) };
  c.rewardFx = { t: 0, dur: 1.5, time: time, name: info.name, text: parts.join(' · '), color: '#FFD23F' };
  v46ClassicTrack('classic_stage_reward', { time: time, reward: info.name, gold: rw.gold || 0, stage: c.stage });
  v46Toast('阶段奖励 · ' + info.name + '：' + parts.join(' · '), '#FFD23F');
  v46Ring(p.x, p.y, 210, '#FFD23F', 8);
  v46Burst(p.x, p.y, '#FFD23F', 14, 16);
  v46Sfx('ach');
  return true;
}

/* ---------- 固定事件处理 ---------- */
function v46ClassicFireEvent(id){
  const s = v46State(), c = s && s.classic, p = G.player;
  if(!c) return false;
  const sp = v46ClassicSpecials();
  if(id === 'first_order'){
    v46ClassicSpawnRing(['韭','韭','韭','韭'], { rdMin: 135, rdMax: 170, mob:{ hpMul:0.45, dmgMul:0.30 } });
    v46Toast('新人第一单：4 只韭菜来报到！', '#7ED957');
  } else if(id === 'first_ot'){
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','卷','卷','卷','卷'], { rdMin: 185, rdMax: 245 });
    v46Toast('第一批加班怪：韭菜 + 卷王混编来袭！', '#FFD23F');
  } else if(id === 'wave1'){
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭','韭'], { rdMin: 200, rdMax: 265, mob:{ hpMul:0.55, dmgMul:0.45 } });
    v46ClassicSpawnRing(['卷','卷','卷','卷'], { rdMin: 210, rdMax: 260, mob:{ hpMul:0.50, dmgMul:0.40 } });
    v46Toast('第一轮怪潮！20 只脆皮怪冲过来了', '#7ED957');
    v46Sfx('horn'); shake(6);
  } else if(id === 'juan_team'){
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷','卷','卷','卷','卷','卷','卷'], { rdMin: 205, rdMax: 280 });
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭','韭'], { rdMin: 190, rdMax: 250 });
    v46Toast('卷王小队登场：小心它们冲锋！', '#FF5B5B');
    v46Sfx('warn');
  } else if(id === 'supervisor'){
    const e = v46ClassicSpawnSpecial('主管', { tag:'supervisor', hpMul:1.5, dmgMul:1.1, xpAbs:1, rd:225, rAbs:34 });
    sp.supervisor = e;
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭'], { rdMin: 180, rdMax: 250 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷'], { rdMin: 200, rdMax: 260 });
    G.eliteWarn = { type:'主管', life:1.8, dur:1.8 };
    v46ClassicTrack('classic_elite_spawn', { elite:'supervisor', stage:c.stage });
    v46Toast('⚠ 主管突击！击败他领取奖金 G+12 · 经验+45', '#FF9F1C');
    v46Sfx('warn');
  } else if(id === 'kpi_warn'){
    for(let i = 0; i < 4; i++){
      if(!v46ClassicHazardRoom()) break;
      const a = i / 4 * 6.283 + Math.random() * 0.6, rd = 72 + Math.random() * 55;
      spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:96, t:0, dur:1.3, dmg:16, color:'#FF3B30' });
    }
    v46Toast('KPI 检查预警！注意脚下红圈', '#FF9F1C');
    v46Sfx('warn');
  } else if(id === 'kpi_trial'){
    const hp = Math.round(2400 * (1 + (G.t || 120) / 180));
    const e = v46ClassicSpawnSpecial('KPI', { tag:'kpi', hpAbs:hp, spAbs:62, dmgAbs:24, xpAbs:90, rd:230, rAbs:44 });
    sp.kpi = e; sp.kpiGeneration = e && e.generation; c.kpiSummonT = 5;
    v46ClassicSpawnRing(['催','催','催','催','催','催','催','催','催','催','催','催'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷','卷','卷'], { rdMin: 210, rdMax: 275 });
    G.eliteWarn = { type:'KPI', life:2.0, dur:2.0 };
    v46ClassicTrack('classic_elite_spawn', { elite:'kpi', stage:c.stage, hp:hp });
    v46Toast('⚠ KPI 审判！击败 KPI 精英掉落宝箱', '#FF3B30');
    v46Sfx('horn'); shake(8);
  } else if(id === 'kpi_wave'){
    v46ClassicSpawnRing(['催','催','催','催','催','催','催','催'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['钟','钟','钟','钟','钟','钟','钟','钟'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷'], { rdMin: 200, rdMax: 270 });
    v46Toast('KPI 怪潮：催、钟、卷混合来袭！', '#FF9F1C');
    v46Sfx('warn');
  } else if(id === 'client_change'){
    const ws = (p.weapons || []).filter(w => w && !w.evolved);
    if(ws.length){ const w = ws[ri(0, ws.length - 1)]; w.disabledT = Math.max(w.disabledT || 0, 6); v46Toast('甲方改需求：「' + ((WEAPONS[w.id] && WEAPONS[w.id].name) || w.id) + '」暂时 404 6 秒！', '#A855F7'); }
    else v46Toast('甲方改需求：追加一波需求怪！', '#A855F7');
    v46ClassicSpawnRing(['催','催','催','催','催','催','卷','卷'], { rdMin: 200, rdMax: 270 });
    v46Sfx('deny');
  } else if(id === 'client_siege'){
    const a = v46ClassicSpawnSpecial('甲', { tag:'clientA', hpMul:1.8, dmgMul:1.2, spAbs:68 * 0.75, xpAbs:65, rd:230, glyph:'甲A' });
    const b = v46ClassicSpawnSpecial('甲', { tag:'clientB', hpMul:1.3, dmgMul:1.1, spAbs:68 * 1.2, xpAbs:55, rd:250, glyph:'甲B' });
    sp.clientA = a; sp.clientB = b;
    G.eliteWarn = { type:'甲', life:1.8, dur:1.8 };
    v46ClassicTrack('classic_elite_spawn', { elite:'clientA', stage:c.stage });
    v46ClassicTrack('classic_elite_spawn', { elite:'clientB', stage:c.stage });
    v46Toast('⚠ 甲方围剿！两个甲方同时到场，全部击败掉落阶段宝箱', '#FF5B5B');
    v46Sfx('warn'); shake(8);
  } else if(id === 'supervisor_raid'){
    const e = v46ClassicSpawnSpecial('监工', { tag:'overseer', rd:230 });
    sp.overseer = e;
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷'], { rdMin: 190, rdMax: 260 });
    v46ClassicSpawnRing(['催','催','催','催'], { rdMin: 200, rdMax: 260 });
    G.eliteWarn = { type:'监工', life:1.8, dur:1.8 };
    v46ClassicTrack('classic_elite_spawn', { elite:'overseer', stage:c.stage });
    v46Toast('⚠ 监工来袭！击败掉落宝箱', '#E63946');
    v46Sfx('warn');
  } else if(id === 'all_berserk'){
    c.berserkUntil = (G.t || 0) + Math.max(0, V46_CLASSIC.berserk.until - V46_CLASSIC.berserk.at);
    c.nextBerserkEliteT = (G.t || 0) + 3.0;
    v46Toast('全员暴走！20 秒内刷怪 +18% · 怪速 +8% · 精英增多', '#FF3B30');
    v46Sfx('bossPhase'); shake(10);
  } else if(id === 'elite_duo'){
    const pool = ['领导','HR','KPI','主管'];
    for(let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    const a = v46ClassicSpawnSpecial(pool[0], { tag:'duoA', rd:220 });
    const b = v46ClassicSpawnSpecial(pool[1], { tag:'duoB', rd:250 });
    sp.duo = [a, b];
    G.eliteWarn = { type:'精英', life:1.8, dur:1.8 };
    v46ClassicTrack('classic_elite_spawn', { elite:'duo_' + pool[0], stage:c.stage });
    v46ClassicTrack('classic_elite_spawn', { elite:'duo_' + pool[1], stage:c.stage });
    v46Toast('⚠ 精英双人组（' + pool[0] + ' + ' + pool[1] + '）！全部击败奖励 G+15 · 经验+80', '#FFD23F');
    v46Sfx('warn');
  } else if(id === 'final_wave'){
    const list = v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭','韭', '卷','卷','卷','卷','卷','卷', '钟','钟','钟','钟','钟', '催','催','催','催','催'], { rdMin: 200, rdMax: 280 });
    c.finalWaveKilled = 0; c.finalWaveTotal = list.length;
    for(let i = 0; i < list.length; i++){ list[i].v46FinalWave = true; }
    v46Toast('最终怪潮！清完怪潮掉落宝箱', '#FF9F1C');
    v46Sfx('warn'); shake(8);
  } else if(id === 'board_elite'){
    const e = v46ClassicSpawnSpecial('领导', { tag:'board', hpMul:2.0, spAbs:60, dmgAbs:28, xpAbs:120, rd:235, rAbs:44, glyph:'董事', color:'#B91C1C' });
    sp.board = e;
    G.eliteWarn = { type:'董事', life:2.0, dur:2.0 };
    v46ClassicTrack('classic_elite_spawn', { elite:'board', stage:c.stage });
    v46Toast('⚠ 董事会通知：董事会精英到场！（不强求击败，Boss 仍会准时登场）', '#B388FF');
    v46Sfx('horn');
  } else if(id === 'boss_warn'){
    if(!c.bossWarned){
      c.bossWarned = true;
      const h = v46ClassicHeal(0.15);
      p.inv = Math.max(p.inv || 0, 2.0);
      v46ClassicTrack('classic_boss_warning', { stage:c.stage });
      v46Toast('⚠ 最终预警：周一 5 秒后降临！回血 +' + h + ' · 短暂无敌 2s', '#FF3B30');
      try{ if(typeof banner === 'function') banner('⚠️ 终极周一即将降临！'); }catch(err){}
      v46Sfx('warn'); vibrate(30);
    }
  } else if(id === 'boss'){
    v46ClassicSpawnBoss();
  }
  return true;
}

/* ---------- 270 秒 Boss：终极周一 · 最后的加班 ---------- */
function v46ClassicSpawnBoss(){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || c.bossStarted) return null;
  const p = G.player, B = V46_CLASSIC.boss;
  c.bossStarted = true; c.bossWarned = true; c.bossPhase = 1;
  c.bossElapsed = 0; c.bossFatigueAssist = false;
  if(!c.dailyBoss){ c.dailyBoss = true; try{ if(typeof dailyAdd === 'function') dailyAdd('classicBoss', 1); }catch(err){} }
  // Boss 登场优先级最高：中断尚未完成的随机事件，不再开启新随机事件
  if(s.event){ try{ v46EndEvent(false, 'Boss 登场'); }catch(err){} }
  s.nextEventT = 999999;
  G.fired = G.fired || {}; G.fired['boss'] = true; G.fired['bossWarn'] = true;
  const q = ringPos(0);
  const b = spawnEnemy('周一', q.x, q.y, 1);
  if(!b){ c.bossStarted = false; return null; }
  const bhp = Math.min(B.hpMax, B.hpBase + Math.max(0, (p.level || 1) - 1) * B.hpPerLevel);
  b.hp = b.maxHp = Math.round(bhp);
  b.sp = B.sp; b.dmg = B.dmg; b.xp = B.xp;
  b.phase = 1;
  b.atkT = { file:2.2, slam:3.6, summon:2.8, halo:0, zones:0, homing:0, elite:0 };
  b.weakT = 0; b.weakMax = 0; b.weakShow = 0; b.cast = null; b.breakT = 0;
  b.rageT = 0; b.rageMax = 0; b.rageEnded = false; b.rage = false; b.freeze = 0; b.atkGap = 0;
  b.v46Classic = true;
  b.v46BombT = 5.2; b.v46NameT = 4.0; b.v46NameStreak = 0;
  b.v46FinalT = 4.2; b.v46FinalUsed = false; b.v46FinalCast = null;
  G.boss = b;
  G.bossIntro = { life:1.25, dur:1.25 };
  for(let i = 0; i < 5; i++){
    const a = i / 5 * 6.283;
    const e = spawnEnemy('韭', b.x + Math.cos(a) * 85, b.y + Math.sin(a) * 85);
    if(e) e.v46BossAdd = true;
  }
  G.eprojs = G.eprojs || []; G.hazards = G.hazards || [];
  v46ClassicTrack('classic_boss_start', { bossHp:Math.round(bhp), bossPhase:1 });
  v46Toast('终极周一 · 最后的加班 降临！！', '#FF3B30');
  v46Sfx('bossPhase'); shake(20); vibrate(40);
  return b;
}
function v46ClassicBossFinalFire(b){
  const B = V46_CLASSIC.boss, F = B.final, p = G.player;
  if(!b || b.dead) return;
  b.flash = 0.4; shake(14); vibrate(30); v46Sfx('horn');
  for(let i = 0; i < F.count; i++){
    const a = i / F.count * 6.283 + 0.2;
    spawnEProj({ x:b.x + Math.cos(a) * 46, y:b.y + Math.sin(a) * 46, vx:Math.cos(a) * F.speed, vy:Math.sin(a) * F.speed, r:12, dmg:F.dmg, glyph:'清', color:'#FF3B30', life:4.4, rot:0, vr:0, dead:false });
  }
  pushRing({ x:b.x, y:b.y, r:0, max:340, life:0.45, dur:0.45, color:'#FF3B30', lw:12 });
  v46Center('年终清算！9 发弹幕四散！', '#FF3B30', 1.4, 22);
}
/* 由 04_runtime.js 在原始 updateBoss 每帧之后调用：Boss 阶段切换表现 + 经典专属技能（周报轰炸/董事会点名/年终清算） */
function v46ClassicBossUpdate(b, dt){
  const s = v46State(), c = s && s.classic;
  if(!c || !v46ClassicBossActive(b)) return;
  const B = V46_CLASSIC.boss, p = G.player;
  // 阶段切换表现（原版 bossPhase 已完成数值切换/击破硬直，这里只补经典版表现）
  if(c.bossPhase !== b.phase){
    c.bossPhase = b.phase;
    v46ClassicTrack('classic_boss_phase', { phase:b.phase, bossPhase:b.phase, hpPct: Math.round(b.hp / b.maxHp * 100) });
    if(b.phase === 2){
      G.eprojs = (G.eprojs || []).filter(function(_, i){ return i % 2 === 0; }); // 清理部分已有弹幕
      pushRing({ x:b.x, y:b.y, r:0, max:520, life:0.55, dur:0.55, color:'#B388FF', lw:12 });
      shake(16); vibrate(35);
      v46Center('董事会开始，谁也别想下班！', '#B388FF', 1.8, 24);
      b.v46NameT = 3.2; b.v46NameStreak = 0;
    } else if(b.phase === 3){
      shake(20); vibrate(45);
      if(typeof G.hitFlash !== 'undefined') G.hitFlash = 0.35;
      v46Center('最终清算 · 年终奖没了！！', '#FF3B30', 1.8, 24);
      pushRing({ x:b.x, y:b.y, r:0, max:360, life:0.5, dur:0.5, color:'#FF3B30', lw:12 });
      b.v46FinalT = 4.2; b.v46FinalUsed = false; b.v46FinalCast = null;
    }
  }
  // 弹幕数量上限 80（仅经典 Boss 战）
  if(G.eprojs && G.eprojs.length > B.eprojCap) G.eprojs.splice(0, G.eprojs.length - B.eprojCap);
  // P1-06：Boss 战超过 120 秒且血量低于 10% 时，触发一次疲劳击破（弱点暴露 4 秒）
  c.bossElapsed = (c.bossElapsed || 0) + dt;
  if(!c.bossFatigueAssist && c.bossElapsed >= 120 && !b.dead && b.hp > 0 && b.hp / b.maxHp <= 0.10){
    if(typeof V46_ORIG !== 'undefined' && typeof V46_ORIG.bossWeak === 'function'){
      V46_ORIG.bossWeak(b, 4.0, '加班疲劳');
      c.bossFatigueAssist = true;
      v46Toast('Boss 加班 120 秒撑不住了！弱点暴露 4 秒', '#FFD23F');
      v46Sfx('ach');
    }
  }
  if(b.freeze > 0) return;
  if(b.phase === 1){
    // 新增：周报轰炸（3 个红圈，1.2 秒后落下，半径 90，伤害 16，冷却 8 秒）
    b.v46BombT -= dt;
    if(b.v46BombT <= 0 && b.atkGap <= 0 && v46ClassicHazardRoom()){
      b.v46BombT = B.bomb.cd; b.flash = 0.3;
      for(let i = 0; i < B.bomb.count; i++){
        if(!v46ClassicHazardRoom()) break; // 危险区域硬上限 12：不足 3 个位置时能放几个放几个
        const a = i / B.bomb.count * 6.283 + Math.random() * 0.6, rd = 42 + Math.random() * 58;
        spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:B.bomb.r, t:0, dur:B.bomb.warn, dmg:B.bomb.dmg, color:'#FF3B30' });
      }
      v46Center('⚠ 周报轰炸！离开红圈', '#FF9F1C', 1.25, 22);
      v46Sfx('horn');
    }
  } else if(b.phase === 2){
    // 新增：董事会点名（脚下红圈，半径 115，1.0 秒预警，伤害 20，冷却 6.5 秒，最多连续 2 次）
    b.v46NameT -= dt;
    if(b.v46NameT <= 0 && b.atkGap <= 0 && v46ClassicHazardRoom()){
      const streak = (b.v46NameStreak || 0) + 1;
      spawnHazard({ x:p.x, y:p.y, r:B.nameCall.r, t:0, dur:B.nameCall.warn, dmg:B.nameCall.dmg, color:'#FF3B30' });
      const maxS = B.nameCall.maxStreak;
      if(streak >= maxS){ b.v46NameStreak = 0; b.v46NameT = B.nameCall.cd * 2; }
      else { b.v46NameStreak = streak; b.v46NameT = B.nameCall.cd; }
      v46Center('⚠ 董事会点名！离开脚下红圈', '#FF3B30', 1.15, 22);
      v46Sfx('horn');
    }
  } else if(b.phase === 3){
    // 新增：年终清算（1.4 秒预警，9 发弹幕，速度 210，单发伤害 18，每轮/每局仅一次）
    if(!b.v46FinalUsed){
      if(b.v46FinalCast){
        b.v46FinalCast.t += dt;
        if(b.v46FinalCast.t >= b.v46FinalCast.dur){
          b.v46FinalCast = null; b.v46FinalUsed = true;
          v46ClassicBossFinalFire(b);
        }
      } else {
        b.v46FinalT -= dt;
        if(b.v46FinalT <= 0 && b.atkGap <= 0){
          b.v46FinalCast = { t:0, dur:B.final.warn };
          v46Center('⚠ 周一年终清算蓄力中！1.4 秒后 9 发弹幕', '#FF3B30', B.final.warn, 20);
          pushRing({ x:b.x, y:b.y, r:0, max:210, life:B.final.warn, dur:B.final.warn, color:'#FF3B30', lw:8 });
          v46Sfx('horn');
        }
      }
    }
  }
}

/* 击杀回调：由 killEnemy 包装器在原始击杀逻辑之后调用（Boss 击杀与经典精英奖励） */
function v46ClassicOnKill(e){
  if(!e || !v46ClassicEnabled()) return;
  const s = v46State(), c = s && s.classic; if(!c) return;
  if(e.boss && e.v46Classic){
    c.bossKilled = true;
    v46ClassicTrack('classic_boss_kill', { phase: e.phase || 3, stage: c.stage });
    if(G.enemies){
      for(let i = 0; i < G.enemies.length; i++){
        const en = G.enemies[i];
        if(en && !en.dead && !en.boss && en.v46BossAdd){ en.dead = true; v46Burst(en.x, en.y, en.color || '#FFD23F', 8, en.r || 14); }
      }
    }
    return;
  }
  const tag = e.v46ClassicElite;
  if(tag && !c.eliteKills[tag]){
    c.eliteKills[tag] = true;
    v46ClassicTrack('classic_elite_kill', { elite: tag, stage: c.stage });
    if(tag === 'supervisor'){
      addGold(12); gainXp(45);
      v46Toast('主管突击已击败：G+12 · 经验+45', '#FFD23F');
      v46Ring(e.x, e.y, 190, '#FFD23F', 8); v46Burst(e.x, e.y, '#FFD23F', 18, 20);
      v46Sfx('ach'); shake(8);
    } else if(tag === 'kpi'){
      addGold(20);
      v46ClassicDropChest(e.x, e.y, 'rare');
      v46Toast('KPI 审判通过：G+20 · 宝箱掉落！', '#FF3B30');
      v46Ring(e.x, e.y, 210, '#FF3B30', 9); shake(10);
      v46Sfx('ach');
    } else if(tag === 'clientA' || tag === 'clientB'){
      if(c.eliteKills.clientA && c.eliteKills.clientB && !c.eliteKills.clientBonus){
        c.eliteKills.clientBonus = true;
        addGold(20);
        v46ClassicDropChest(e.x, e.y, 'rare');
        v46Toast('甲方围剿完成：G+20 · 阶段宝箱掉落！', '#FF5B5B');
        v46Ring(e.x, e.y, 230, '#FF5B5B', 9); shake(10);
        v46Sfx('ach');
      } else {
        v46Toast('已击退一只甲方，还剩另一只！', '#FF5B5B');
      }
    } else if(tag === 'overseer'){
      v46ClassicDropChest(e.x, e.y, 'normal');
      v46Toast('监工已被击退：掉落宝箱！', '#E63946');
      v46Sfx('ach');
    } else if(tag === 'duoA' || tag === 'duoB'){
      if(c.eliteKills.duoA && c.eliteKills.duoB && !c.eliteKills.duoBonus){
        c.eliteKills.duoBonus = true;
        addGold(15); gainXp(80);
        v46Toast('精英双人组击破：G+15 · 经验+80', '#FFD23F');
        v46Ring(e.x, e.y, 220, '#FFD23F', 9); shake(10);
        v46Sfx('ach');
      }
    } else if(tag === 'board'){
      addGold(30);
      const h = v46ClassicHeal(0.10);
      v46ClassicDropChest(e.x, e.y, 'rare');
      v46Toast('董事会精英倒下：G+30 · 回血+' + h + ' · 最终补给已掉落！', '#B388FF');
      v46Ring(e.x, e.y, 240, '#B388FF', 9); shake(12);
      v46Sfx('ach');
    }
  }
  if(e.v46FinalWave && !e.v46FinalWaveDead){
    e.v46FinalWaveDead = true;
    c.finalWaveKilled = (c.finalWaveKilled || 0) + 1;
    if(c.finalWaveKilled >= c.finalWaveTotal && !c.finalWaveRewarded){
      c.finalWaveRewarded = true;
      v46ClassicDropChest(e.x, e.y, 'normal');
      v46Toast('最终怪潮清理完毕：掉落宝箱！', '#FF9F1C');
      v46Sfx('ach');
    }
  }
}

/* ---------- 每帧阶段控制器（由 v46Update 在经典战斗中调用） ---------- */
function v46ClassicUpdate(dt){
  if(!v46ClassicEnabled()) return;
  const s = v46State(), c = s && s.classic, p = G.player;
  if(!c || !p) return;
  const T = G.t || 0;
  // 1) 阶段提示横幅 / 阶段奖励动画衰减
  if(c.stageBanner){ c.stageBanner.life -= dt; if(c.stageBanner.life <= 0) c.stageBanner = null; }
  if(c.rewardFx){
    c.rewardFx.t += dt;
    if(c.rewardFx.t >= c.rewardFx.dur) c.rewardFx = null;
    else if(G.eliteWarn) G.eliteWarn = null; // P1-07：奖励鎏金条展示期间收起通用精英预警条，避免与阶段横幅/奖励条叠字
  }
  // P1-09：记录低血量危机次数（间隔 12 秒），供动态微调辅助判断
  if(c.lowHpCd > 0) c.lowHpCd -= dt;
  if(p.hp > 0 && p.hp / Math.max(1, p.maxHp) < 0.25 && !(c.lowHpCd > 0)){
    c.lowHpCd = 12; c.lowHpEvents = (c.lowHpEvents || 0) + 1;
  }
  // 2) 事件锁到期
  if(c.eventLock && T >= c.eventLockUntil) c.eventLock = false;
  // 3) 阶段推进
  const idx = v46ClassicStageIndex(T);
  if(!c.enteredOnce || c.stageIndex !== idx){
    const prev = c.enteredOnce ? (c.stageIndex || 0) : 0;
    if(c.enteredOnce){
      for(let k = prev; k < idx; k++){
        const st = V46_CLASSIC.stages[k];
        if(st && !c.completedStages[st.id]){
          c.completedStages[st.id] = true;
          v46ClassicTrack('classic_stage_complete', { stage:st.id, stageKey:st.key, stageName:st.name });
        }
      }
    }
    c.stageIndex = idx; c.stage = idx + 1; c.stageId = V46_CLASSIC.stages[idx].key; c.stageStartedAt = V46_CLASSIC.stages[idx].start;
    const st = V46_CLASSIC.stages[idx];
    const cn = '一二三四五六'.charAt(idx);
    c.stageBanner = { title:'第' + cn + '阶段 · ' + st.name, sub:st.sub + ' · 目标：击败终极周一', color:st.color, life:1.6, dur:1.6 };
    v46ClassicTrack('classic_stage_enter', { stage:st.id, stageKey:st.key, stageName:st.name });
    if(c.enteredOnce){
      v46Sfx('milestone');
      v46Ring(p.x, p.y, 230, st.color, 8);
    }
    c.enteredOnce = true;
  }
  // P1-08：经典模式每日任务——本局首次到达第 4 阶段（145 秒甲方围剿）
  if(idx >= 3 && !c.dailyStage4){
    c.dailyStage4 = true;
    try{ if(typeof dailyAdd === 'function') dailyAdd('classicStage4', 1); }catch(err){}
  }
  // 4) 阶段奖励（到点自动发、只发一次、不暂停）
  const rk = [45, 90, 145, 200, 250, 260];
  for(let i = 0; i < rk.length; i++){
    if(T >= rk[i] && !c.stageRewards[rk[i]]) v46ClassicGrantReward(rk[i]);
  }
  // 5) 固定事件时间轴
  const evs = V46_CLASSIC.events;
  for(let i = 0; i < evs.length; i++){
    const ev = evs[i];
    if(c.stageEvents[ev.id] || T < ev.t) continue;
    c.stageEvents[ev.id] = true;
    if(T - ev.t > 6){
      // 测试快进/极端卡顿导致整段时间跳过：只记错过，不补刷怪潮，避免瞬间堆怪
      if(ev.id === 'boss') v46ClassicSpawnBoss();
      else if(ev.id === 'boss_warn' && !c.bossWarned){
        c.bossWarned = true;
        p.inv = Math.max(p.inv || 0, 2.0);
        v46ClassicTrack('classic_boss_warning', { stage:c.stage, skipped:true });
      } else c.skippedEvents.push(ev.id);
      continue;
    }
    try{ v46ClassicFireEvent(ev.id); }catch(err){ console.warn('[V4.6.12 classic event]', ev.id, err); }
    if(ev.id !== 'boss_warn' && ev.id !== 'boss'){ c.eventLock = true; c.eventLockUntil = T + 2.5; }
  }
  // 5.5) 随机精英与固定精英节点去重（避免同一时间两套/三套精英叠在一起）
  const eliteNodes = [75, 120, 175, 190, 230, 260];
  if(typeof G.nextElite === 'number'){
    for(let i = 0; i < eliteNodes.length; i++){
      const nt = eliteNodes[i];
      if(G.nextElite > T - 1 && G.nextElite > nt - 8 && G.nextElite < nt + 12){ G.nextElite = nt + 14; break; }
    }
  }
  // 6) KPI 精英持续召唤（每 5 秒 3~4 只催促怪，死亡/ Boss 登场即停止）
  const sp = v46ClassicSpecials();
  if(sp.kpi && (c.eliteKills.kpi || !liveEnemy(sp.kpi,sp.kpiGeneration) ||
      sp.kpi.v46ClassicElite !== 'kpi' || !G.enemies.includes(sp.kpi))) sp.kpi = null;
  if(sp.kpi && !c.bossStarted){
    c.kpiSummonT -= dt;
    if(c.kpiSummonT <= 0){
      c.kpiSummonT = 5;
      if(!G.enemies || G.enemies.length < 80){
        const n = ri(3, 4);
        for(let i = 0; i < n; i++){
          const a = Math.random() * 6.283;
          const pt = v46ClampPoint(sp.kpi.x + Math.cos(a) * 72, sp.kpi.y + Math.sin(a) * 72);
          const e = spawnEnemy('催', pt.x, pt.y);
          if(e) e.v46ClassicEvent = true;
        }
        v46Burst(sp.kpi.x, sp.kpi.y, '#FF3B30', 8, 14);
      }
    }
  }
  // 7) 全员暴走：20 秒内额外随机精英（最多每 8 秒 1 只），到点自动恢复
  if(T < (c.berserkUntil || 0) && T >= (c.nextBerserkEliteT || 0) && !c.bossStarted){
    c.nextBerserkEliteT = T + V46_CLASSIC.berserk.eliteEvery;
    if(G.enemies && G.enemies.length < 80){
      const pool = ['主管', 'HR', '领导'];
      const tp = pool[ri(0, pool.length - 1)];
      const e = v46ClassicSpawnMob(tp, { rdMin: 215, rdMax: 265 });
      if(e){ e.v46ClassicEvent = true; v46Burst(e.x, e.y, e.color, 12, 18); v46ClassicTrack('classic_elite_spawn', { elite:'berserk_' + tp, stage:c.stage }); }
    }
  }
}

/* 结算埋点 + P1 阶段评级 / 战绩卡数据 / 每日任务与专属成就 */
function v46ClassicRatingCompute(info){
  info = info || {};
  let score = 100;
  if(info.revived) score -= 18;
  const hp = (typeof info.hpPct === 'number') ? info.hpPct : 1;
  if(hp < 0.25) score -= 12; else if(hp < 0.5) score -= 6;
  const bs = info.bossSec || 0;
  if(bs > 120) score -= 15; else if(bs > 90) score -= 8;
  score = Math.max(0, Math.min(100, Math.round(score)));
  let grade = 'C', label = '勉强下班';
  if(score >= 88){ grade = 'S'; label = '摸鱼之神'; }
  else if(score >= 72){ grade = 'A'; label = '带薪卷王'; }
  else if(score >= 56){ grade = 'B'; label = '合格打工人'; }
  return { grade:grade, label:label, score:score, hpPct:Number(hp.toFixed(2)), bossSec:Number((bs || 0).toFixed(1)), revived:!!info.revived };
}
function v46ClassicUnlockAch(id){
  try{ if(typeof unlockAch === 'function') return !!unlockAch(id); }catch(err){}
  return false;
}
function v46ClassicDailyRun(s, c, dur){
  if(!c || c.dailyRun || !(dur >= 60)) return;
  c.dailyRun = true;
  try{ if(typeof dailyAdd === 'function') dailyAdd('classicRun', 1); }catch(err){}
}
function v46ClassicEndRatingLine(win){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || !win || !c.rating) return '';
  return '经典战绩卡 · 评价：' + c.rating.grade + '（' + c.rating.label + '）';
}
function v46ClassicEndFields(win){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || !G || !G.player) return [];
  const lv = G.player.level || 1;
  if(win && c.rating) return [['角色等级', 'Lv ' + lv], ['经典评级', c.rating.grade + ' · ' + c.rating.label + '（' + c.rating.score + '分）']];
  return [['角色等级', 'Lv ' + lv], ['经典进度', '第 ' + (c.stage || 1) + '/6 阶段 · ' + (c.bossStarted ? '已迎战终极周一' : '未到 Boss')], ['死因', s.deathCause || '被职场耗死了']];
}
function v46ClassicOnWin(){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || c.completedTracked) return;
  c.completedTracked = true;
  const dur = Number(((G && G.t) || 0).toFixed(1));
  const p = G && G.player;
  const hpPct = p ? Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp))) : 1;
  const revived = !!(G && G.reviveCount > 0);
  const bossSec = Number((c.bossElapsed || 0).toFixed(1));
  const rating = v46ClassicRatingCompute({ hpPct:hpPct, revived:revived, bossSec:bossSec });
  c.finishHpPct = Number(hpPct.toFixed(2)); c.bossSec = bossSec; c.rating = rating;
  if(G){ G.classicCompleted = true; G.classicFinishTime = dur; G.classicRating = rating; }
  v46ClassicTrack('classic_complete', { duration:dur, bossKillSec: G ? (G.bossKillSec || 0) : 0, stage: 6, bossPhase: 3, rating: rating.grade, bossSec: bossSec, revived: revived });
  v46ClassicTrack('classic_duration', { result:'win', duration:dur, rating: rating.grade });
  v46ClassicDailyRun(s, c, dur);
  v46ClassicUnlockAch('classic_clear');
  if(!revived) v46ClassicUnlockAch('classic_iron');
  if(rating.grade === 'S') v46ClassicUnlockAch('classic_s');
  if(c.rewardFx){ c.rewardFx = null; } // 通关演出期间不再叠奖励条
}
function v46ClassicOnFail(){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || c.failTracked || c.completedTracked) return;
  c.failTracked = true;
  const dur = Number(((G && G.t) || 0).toFixed(1));
  v46ClassicTrack('classic_fail', { duration:dur, stage: c.stage, bossStarted:!!c.bossStarted });
  v46ClassicTrack('classic_duration', { result:'fail', duration:dur });
  v46ClassicDailyRun(s, c, dur);
}

/* ---------- 测试辅助：设置经典测试局时间（设置后继续运行，由后续帧实时触发阶段/事件） ---------- */
function v46ClassicForceTime(t){
  if(!v46ClassicEnabled() || !G) return false;
  const tt = Math.max(0, Number(t) || 0);
  G.t = tt;
  return true;
}

/* ---------- 每帧逻辑更新：由 updateGame 包装器在两种模式的战斗更新前调用；返回 false 表示暂停 ---------- */
function v46Update(dt){
  const s = v46State(); if(!s || !G || !G.player) return true;
  if(!G.player.passives) G.player.passives = {};
  if(!G.bonds) G.bonds = {};
  if(!G.evoQueue) G.evoQueue = [];
  if(s.paused || s.modal) return false;
  if(typeof MODE !== 'undefined' && MODE !== 'playing') return false;
  if(G.gemHint && G.gemHint.modal) return true; // 已有经验豆说明弹窗时先不叠加新弹窗
  const p = G.player; if(!p || p.hp <= 0) return true;
  if(s.chestAd){ s.chestAd.life -= dt; if(s.chestAd.life <= 0) s.chestAd = null; }

  // 0-pre) V4.6.12 经典模式加长：阶段推进、阶段奖励、固定事件时间轴（仅经典普通模式）
  if(typeof v46ClassicUpdate === 'function' && v46ClassicEnabled()) v46ClassicUpdate(dt);

  // 0) V4.6.1 前期爽感：试用期狂暴计时 / 脆皮怪潮 / 连杀爆发特效
  if(s.hype){
    const h = s.hype;
    if(h.earlyT > 0){
      h.earlyT = Math.max(0, h.earlyT - dt);
      if(h.earlyT <= 0 && !h.magnetRestored){
        h.magnetRestored = true;
        if(p && h.magnetBonus) p.magnet = Math.max(0, (p.magnet || 0) - h.magnetBonus);
        pushTextSafe(p.x, p.y - 48, '试用期结束 · 靠构筑继续割！', '#FF9F1C', 16);
        v46Sfx('warn');
        // V4.6.15：狂暴结束 → 不再自动选卡；有累计待选就提示点下方胶囊自己选，没有则恢复正常三选一弹窗
        if(s.fateOffers < 3 && s.nextFateT && s.nextFateT < G.t + 3.5) s.nextFateT = G.t + 3.5;
        const v4615Pend = (G.pendingLv || 0);
        try{ if(typeof banner === 'function') banner(v4615Pend > 0 ? '试用期结束 · 点下方「升级待选」任选手动强化' : '试用期结束 · 恢复正常强化三选一'); }catch(err){}
      }
    }
    // 经典模式：15 波大怪潮保持整屏可割；V4.5 剧情关卡有独立目标，改成 6 波小怪潮兼顾手感与关卡节奏
    const isV45 = s.mode === 'v45';
    const maxPacks = isV45 ? V46_HYPE.v45MaxPacks : V46_HYPE.maxPacks;
    if(h.packs < maxPacks && G.t >= h.nextPackT && G.t <= V46_HYPE.packWindow && p.hp > 0){
      const v45cfg = (G.v45 && G.v45.cfg) ? G.v45.cfg : null;
      if(v45cfg && v45cfg.isBoss){ h.nextPackT = 99999; }
      else {
        const spawned = v46SpawnEarlyPack();
        if(!spawned) h.nextPackT = G.t + 0.8; // 场上脆皮怪已达上限时暂缓，避免堆怪卡顿
      }
    }
    if(h.burstFx){ h.burstFx.life -= dt; if(h.burstFx.life <= 0) h.burstFx = null; }
  }

  // 1) 时长埋点
  if(G.t >= 10 && !s.flags.alive10){ s.flags.alive10 = true; v46AnalyticsTrack('alive_10s', { mode:s.mode }); }
  if(G.t >= 30 && !s.flags.alive30){ s.flags.alive30 = true; v46AnalyticsTrack('alive_30s', { mode:s.mode }); if(s.tutorialActive) v46MarkTutorialDone(); }

  // 2) 新手 30 秒时间轴
  if(s.tutorialActive){
    if(!s.moved && (Math.abs(p.x - s.startPos.x) + Math.abs(p.y - s.startPos.y) > 26)) s.moved = true;
    if(G.t >= V46_TIMELINE.firstKillAt && !s.timers.spawnedFirstKill){
      s.timers.spawnedFirstKill = true;
      const base = p.x, by = p.y;
      for(let i = 0; i < 3; i++){
        const a = i / 3 * 6.283 + 0.5;
        const pt = v46ClampPoint(base + Math.cos(a) * 92, by + Math.sin(a) * 92);
        try{
          const e = spawnEnemy('韭', pt.x, pt.y);
          if(e){ e.hp = e.maxHp = Math.max(12, Math.round(e.hp * 0.55)); e.v46TutorialMob = true; e.xp = 2; }
        }catch(err){}
      }
    }
    if(G.t >= V46_TIMELINE.firstDropAt && !s.timers.droppedFirstXp){
      s.timers.droppedFirstXp = true;
      for(let i = 0; i < 6; i++){
        const a = i / 6 * 6.283 + 0.4, rd = 46 + (i % 2) * 18;
        try{ G.gems.push({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, vx:0, vy:0, xp:3, r:6, big:false }); }catch(err){}
      }
      pushTextSafe(p.x, p.y - 42, '经验豆！靠近自动拾取', '#2ED3B7', 16);
    }
    if(G.t >= V46_TIMELINE.firstLevelFallbackAt && !s.timers.levelFallback && !s.flags.firstUpgrade && !G.pendingLv && p.level < 2){
      s.timers.levelFallback = true;
      try{ gainXp(Math.max(1, p.xpNeed - p.xp + 1)); }catch(err){}
    }
    if(G.t >= V46_TIMELINE.firstEliteAt && !s.timers.spawnedFirstElite){
      s.timers.spawnedFirstElite = true;
      const a = Math.random() * 6.283, pt = v46ClampPoint(p.x + Math.cos(a) * 215, p.y + Math.sin(a) * 215);
      try{
        const e = spawnEnemy('甲', pt.x, pt.y);
        if(e){ e.v46TutorialElite = true; }
        v46Toast('精英出现！击败必掉宝箱', '#FF9F1C');
        if(typeof G.eliteWarn === 'undefined') G.eliteWarn = { type:'甲', life:2.0, dur:2.0 };
        v46Sfx('warn');
      }catch(err){}
    }
  }

  // 3) 命运卡（V4.6.3：恢复到点自动弹出并暂停战斗，保留平滑入场动画，不再用待选胶囊延迟）
  // V4.6.14/15：试用期狂暴（开局 30 秒）期间不弹命运卡，避免和开局升级待选提示抢节奏；狂暴结束后按 nextFateT 触发
  if(!s.modal && s.fateOffers < 3 && G.t >= s.nextFateT && !s.event && G.t > 3.5 && !(s.hype && s.hype.earlyT > 0) && !(typeof v46ClassicBlockNormalSpawn === 'function' && v46ClassicBlockNormalSpawn())){
    v46OpenFateModal();
  }

  // 4) 随机事件：不重叠，间隔 24-32 秒，完成/失败后清理
  if(s.eventToast){ s.eventToast.life -= dt; if(s.eventToast.life <= 0) s.eventToast = null; }
  if(s.event) v46UpdateEvent(dt);
  else if(!s.modal && G.t >= s.nextEventT && G.t >= 6 && !(typeof v46ClassicRandomEventBlocked === 'function' && v46ClassicRandomEventBlocked())){
    v46StartNextEvent();
  }

  // 5) 场景互动物件
  if(s.props && s.props.length) v46UpdateProps(dt);

  // 6) 命运卡监控区域与回血状态
  s.inMonitor = v46InMonitor(p.x, p.y);

  // 7) 流派：摸鱼流站立回血/减伤/脉冲
  const moyuL = v46BuildLevel('moyu');
  if(moyuL > 0){
    const standing = (G.idle || 0) > 0.55;
    if(standing && p.hp < p.maxHp - 0.1){
      const healRate = 1.5 * moyuL * (moyuL >= 3 ? 2 : 1);
      p.hp = Math.min(p.maxHp, p.hp + healRate * dt);
    }
    if(moyuL >= 3 && standing){
      s.moyuPulseT -= dt;
      if(s.moyuPulseT <= 0){
        s.moyuPulseT = 2.5;
        const R = 130 + 15 * moyuL;
        v46Ring(p.x, p.y, R, '#2ED3B7', 8);
        try{
          const cand = gridQuery(G.grid, p.x, p.y, R + 64).slice();
          for(let i = 0; i < cand.length; i++){
            const e = cand[i]; if(e.dead) continue;
            if(dist2(e.x, e.y, p.x, p.y) < (R + e.r) * (R + e.r)) damageEnemy(e, 16 * moyuL, p.x, p.y, 180, { weapon:'moyu_pulse', hitColor:'#2ED3B7', pop:false });
          }
        }catch(err){}
      }
    } else s.moyuPulseT = Math.min(s.moyuPulseT, 1.0);
  }

  // 8) 命运卡「疯狂加班」：怪物数量 +25%（周期性额外刷怪）
  if(v46HasFate('crazy')){
    s.extraSpawnT -= dt;
    if(s.extraSpawnT <= 0){
      s.extraSpawnT = 2.4;
      if(G.enemies && G.enemies.length < 90 && !(typeof v46ClassicBlockNormalSpawn === 'function' && v46ClassicBlockNormalSpawn())){
        const a = Math.random() * 6.283, rd = 300 + Math.random() * 90;
        const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
        try{ spawnEnemy('韭', pt.x, pt.y); }catch(err){}
      }
    }
  }

  // 9) 怪物信息分级实体逻辑：冲锋、召唤、偷经验、远程小标记
  v46UpdateEnemyBehaviors(dt);

  // V4.6.15：开局狂暴期升级只累积到「升级待选」胶囊（不自动选、不弹窗）；点胶囊或狂暴结束后手动三选一
  return true;
}

/* ==================== V4.6.1 前期爽感：脆皮怪潮 + 连杀爆发 ==================== */
function v46SpawnEarlyPack(){
  const s = v46State(); if(!s || !G || !G.player || !s.hype) return 0;
  const h = s.hype, p = G.player;
  if(!G.enemies) return 0;
  let aliveEarly = 0;
  for(let i = 0; i < G.enemies.length; i++){ const e = G.enemies[i]; if(e && !e.dead && e.v46EarlyMob) aliveEarly++; }
  if(aliveEarly >= V46_HYPE.maxEarlyAlive) return 0;
  const idx = h.packs;
  const isV45 = s.mode === 'v45';
  let cnt = isV45 ? (4 + (idx >= 3 ? 1 : 0)) : (9 + Math.min(5, Math.floor(idx * 0.6)));
  if(G.enemies.length > 70) cnt = Math.min(cnt, 3);
  const types = [];
  for(let i = 0; i < cnt; i++){
    if(isV45){
      if(idx >= 3 && i === cnt - 1 && idx % 2 === 1) types.push('卷');
      else types.push('韭');
    }
    else if(idx >= 2 && i === cnt - 1 && idx % 3 === 0) types.push('卷');
    else if(idx >= 3 && i === cnt - 1 && idx % 4 === 1) types.push('钟');
    else types.push('韭');
  }
  let spawned = 0;
  for(let i = 0; i < types.length; i++){
    // 环形靠近玩家铺开（120~170px），保证同屏可见、拖鞋一穿一串
    const a = (i / types.length) * 6.283 + Math.random() * 0.35 + idx * 0.37;
    const rd = 122 + (i % 2) * 32 + Math.random() * 16;
    const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
    try{
      const e = spawnEnemy(types[i], pt.x, pt.y);
      if(e){
        e.hp = e.maxHp = Math.max(8, Math.round((e.maxHp || e.hp || 20) * V46_HYPE.hpMul));
        e.dmg = Math.max(1, Math.round((e.dmg || 8) * V46_HYPE.dmgMulMob));
        e.sp = (e.sp || 90) * V46_HYPE.speedMulMob;
        e.r = Math.max(9, (e.r || 12) * V46_HYPE.radiusMulMob);
        e.xp = types[i] === '韭' ? 2 : Math.max(2, Math.round((e.xp || 2) * 0.8));
        e.v46EarlyMob = true;
        if(idx === 0 && i < 3) e.v46TutorialMob = true;
        spawned++;
      }
    }catch(err){}
  }
  if(idx === 0) s.timers.spawnedFirstKill = true;
  h.packs++;
  h.nextPackT = V46_HYPE.packStart + h.packs * (isV45 ? V46_HYPE.v45PackInterval : V46_HYPE.packInterval);
  return spawned;
}
function v46HypeOnKill(e){
  try{
    const s = v46State(); if(!s || !G || !G.player || !s.hype) return;
    const h = s.hype;
    if(e && e.v46EarlyMob) h.earlyKills = (h.earlyKills || 0) + 1;
    // 试用期狂暴附加「击杀回血」：前期站撸/读提示也不至于被围死，30 秒后恢复常规节奏
    if(h.earlyT > 0 && G.player && G.player.hp > 0 && G.player.hp < G.player.maxHp){
      G.player.hp = Math.min(G.player.maxHp, G.player.hp + 0.65);
    }
    if(h.earlyT <= 0) return; // 试用期结束后回到常规连杀，避免整局数值膨胀/后期过于简单
    if(h.burstBusy) return;
    const combo = G.combo || 0;
    if(combo >= h.nextBurstAt) v46HypeBurst();
  }catch(err){ console.warn('[V4.6 hype kill]', err); }
}
function v46HypeBurst(){
  const s = v46State(); if(!s || !G || !G.player || !s.hype) return false;
  const h = s.hype; if(h.burstBusy) return false;
  const p = G.player, combo = G.combo || 0;
  // 每 15 连杀一次清场爆发；V4.6.2 收敛大字频率：仅第 1/7/13/19... 次出现大字+号角，其余只保留轻量光环
  const burstNo = (h.bursts || 0) + 1;
  const big = burstNo === 1 || burstNo % 6 === 1;
  const R = (V46_HYPE.burstRadius + (p.level || 1) * 6) * (big ? 1 : 0.82);
  const dmg = (V46_HYPE.burstBaseDmg + (p.level || 1) * V46_HYPE.burstLvlDmg + Math.min(24, (G.t || 0) * 0.3)) * (big ? 1 : 0.72);
  h.burstBusy = true;
  try{
    h.bursts = burstNo;
    const fxDur = big ? 0.5 : 0.38;
    h.burstFx = { x:p.x, y:p.y, R:R, life:fxDur, dur:fxDur };
    v46Ring(p.x, p.y, R, big ? '#FFD23F' : '#FFE066', big ? 12 : 8);
    v46Ring(p.x, p.y, R * 0.72, '#FF6B35', big ? 7 : 4);
    if(big){ v46Ring(p.x, p.y, R * 1.18, '#FFFFFF', 4); v46Burst(p.x, p.y, '#FFD23F', 22, 20); v46Burst(p.x, p.y, '#FF6B35', 14, 15); }
    else { v46Burst(p.x, p.y, '#FFE066', 8, 11); }
    try{ shake(big ? 7 : 3); if(typeof vibrate === 'function') vibrate(big ? 15 : 8); }catch(err){}
    v46Sfx(big ? 'horn' : 'pick');
    if(big){
      const collide = [20, 50, 100, 150, 250, 500, 666, 1000];
      // 若此刻已有原版里程碑/事件大字在屏，则本次不再叠一条「绷不住了！！」，避免文字重叠刷屏
      if(collide.indexOf(combo) < 0 && !(G.centers && G.centers.length)){
        G.centers = G.centers || [];
        G.centers.push({ txt:'绷不住了！！', life:0.72, dur:0.72, color:'#FFD23F', size:30 });
      }
      pushTextSafe(p.x, p.y - 40, '连杀爆发！+5 回血', '#FFE066', 15);
    }
    // 小爆发不再飘字，只留光环/粒子/回血，避免每 15 杀反复刷屏干扰走位
    const hit = function(e){
      if(!e || e.dead) return;
      if(dist2(e.x, e.y, p.x, p.y) < (R + (e.r || 12)) * (R + (e.r || 12))){
        damageEnemy(e, e.boss ? dmg * 0.25 : dmg, p.x, p.y, 420, { weapon:'hype_burst', hitColor:'#FFD23F', pop:false });
      }
    };
    if(typeof gridQuery === 'function' && G.grid){
      const cand = gridQuery(G.grid, p.x, p.y, R + 70).slice();
      for(let i = 0; i < cand.length; i++) hit(cand[i]);
    } else if(G.enemies){
      for(let i = 0; i < G.enemies.length; i++) hit(G.enemies[i]);
    }
    // 连杀爆发把附近经验豆吸到身边，下一帧自动拾取，形成“清场→升级”的爽快循环
    if(G.gems && G.gems.length){
      for(let i = 0; i < G.gems.length; i++){
        const g = G.gems[i]; if(!g || g.dead) continue;
        if(dist2(g.x, g.y, p.x, p.y) < (R + 120) * (R + 120)){
          const a = Math.random() * 6.283, rd = 14 + Math.random() * 14;
          g.x = p.x + Math.cos(a) * rd; g.y = p.y + Math.sin(a) * rd; g.vx = 0; g.vy = 0;
        }
      }
    }
    p.inv = Math.max(p.inv || 0, big ? 0.8 : 0.4);
    p.hp = Math.min(p.maxHp, p.hp + (big ? 5 : 2));
    h.nextBurstAt = Math.floor((G.combo || combo) / V46_HYPE.burstEvery) * V46_HYPE.burstEvery + V46_HYPE.burstEvery;
    v46AnalyticsTrack('hype_burst', { combo:combo, kills:G.kills || 0, t:Number((G.t || 0).toFixed(1)), mode:s.mode });
  }catch(err){ console.warn('[V4.6 hype burst]', err); }
  finally{ h.burstBusy = false; }
  return true;
}

function pushTextSafe(x, y, text, color, size){
  try{ if(typeof pushText === 'function') pushText({ x:x, y:y, vy:-54, text:text, color:color || '#FFD23F', size:size || 16, life:0.9, max:0.9, bold:true }); }catch(e){}
}

/* ==================== 命运卡（V4.6.3 到点自动弹出 · 平滑入场 · 必须三选一） ==================== */
function v46RollFateCards(){
  const s = v46State(); if(!s) return [];
  const pool = V46_FATES.filter(function(f){ return !s.fates[f.id]; });
  if(!pool.length) return [];
  for(let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, Math.min(3, pool.length));
}
function v46OpenFateModal(){
  const s = v46State(); if(!s || s.modal) return false;
  if(s.fateOffers >= 3) return false;
  const cards = v46RollFateCards(); if(!cards.length) return false;
  s.fateOffers++;
  s.fatePending = null;
  // openedAt 用于入场淡入/上滑动画，避免生硬弹出
  s.modal = { type:'fate', cards:cards, openedAt: v46Now(), mouseMoved: false };
  s.paused = true;
  v46AnalyticsTrack('fate_show', { offer:s.fateOffers, count:cards.length, mode:s.mode });
  v46AnalyticsTrack('fate_open', { offer:s.fateOffers, mode:s.mode, auto:true });
  v46Sfx('pick');
  return true;
}
function v46FateCardRects(cards){
  const n = Math.max(1, cards.length);
  if(typeof W === 'undefined' || W < 620){
    const w = Math.min(W - 28, 430), x = (W - w) / 2, gap = 9;
    const top = 104, bottom = H - 74;
    const h = Math.max(74, Math.min(100, Math.floor((bottom - top - gap * (n - 1)) / n)));
    const total = n * h + (n - 1) * gap;
    let y0 = Math.max(top, Math.floor((H - total) / 2 - 6));
    if(y0 + total > bottom) y0 = Math.max(72, bottom - total);
    return cards.map(function(c, i){ return { x:x, y:y0 + i * (h + gap), w:w, h:h }; });
  }
  const w = Math.min(250, (W - 120) / 3), gap = 18, h = Math.min(318, H * 0.52);
  const total = n * w + (n - 1) * gap, x0 = (W - total) / 2, y = (H - h) / 2 - 4;
  return cards.map(function(c, i){ return { x:x0 + i * (w + gap), y:y, w:w, h:h }; });
}
function v46ChooseFate(i){
  const s = v46State(); if(!s || !s.modal || s.modal.type !== 'fate') return false;
  const f = s.modal.cards[i]; if(!f) return false;
  v46ApplyFate(f.id);
  s.modal = null; s.paused = false; s.fatePending = null; s.nextFateT = v46ComputeNextFateT(s);
  v46Sfx('pick');
  return true;
}
function v46ApplyFate(id){
  const s = v46State(); if(!s || !G || !G.player) return false;
  const f = V46_FATE_MAP[id]; if(!f) return false;
  if(s.fates[id]) return false;
  s.fates[id] = true; s.fateOrder.push(id);
  const p = G.player;
  if(id === 'slipper'){
    p.speed = (p.speed || 100) * 0.88;
  } else if(id === 'programmer'){
    p.maxHp = Math.max(40, Math.round(p.maxHp * 0.9)); p.hp = Math.min(p.hp, p.maxHp);
  } else if(id === 'monitor'){
    const zones = [];
    for(let k = 0; k < 2; k++){
      const a = Math.random() * 6.283, rd = 165 + k * 75;
      const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
      zones.push({ x:pt.x, y:pt.y, r:110 });
    }
    s.monitorZones = zones;
  }
  v46AnalyticsTrack('fate_pick', { id:id, name:f.name, mode:s.mode, offer:s.fateOffers });
  v46Toast('命运卡 · ' + f.name + '：' + f.buff, f.color);
  v46Ring(p.x, p.y, 230, f.color, 8);
  v46Burst(p.x, p.y, f.color, 18, 20);
  v46Sfx('evo');
  return true;
}
function v46FateMods(){
  const s = v46State();
  const f = (s && s.fates) || {};
  return {
    salary: !!f.salary, slipper: !!f.slipper, moyu: !!f.moyu, monitor: !!f.monitor,
    programmer: !!f.programmer, yearEnd: !!f.yearEnd, crazy: !!f.crazy, license: !!f.license
  };
}

/* ==================== 随机事件 ==================== */
function v46StartNextEvent(){
  const s = v46State(); if(!s || s.event) return false;
  const pool = V46_EVENTS.filter(function(e){ return e.id !== s.lastEventId; });
  const def = pool[Math.floor(Math.random() * pool.length)] || V46_EVENTS[0];
  return v46StartEvent(def.id);
}
function v46StartEvent(id){
  const s = v46State(); if(!s || !G || !G.player || s.event) return false;
  const def = V46_EVENT_MAP[id]; if(!def) return false;
  const p = G.player;
  const ev = { id:def.id, def:def, status:'running', t:0, dur:def.dur, progress:0, goal:def.count || def.goal || 1, rewarded:false, ended:false, marked:[], zone:null, stayT:0, spawnT:0, closeT:0 };
  s.event = ev; s.lastEventId = def.id;
  if(!s.flags.firstEvent){ s.flags.firstEvent = true; v46AnalyticsTrack('first_event', { id:def.id, name:def.name, mode:s.mode, t:Number((G.t || 0).toFixed(1)) }); }
  v46AnalyticsTrack('event_start', { id:def.id, name:def.name, mode:s.mode });
  // 事件初始化
  if(def.kind === 'collect' || def.kind === 'pickup'){
    const n = def.count || 1;
    for(let i = 0; i < n; i++){
      const a = i / n * 6.283 + Math.random() * 0.5, rd = 105 + (i % 2) * 55;
      const pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
      s.evtPickups.push({ id: def.id + '_' + i, evId:def.id, x:pt.x, y:pt.y, glyph:def.glyphItem || def.glyph, color:def.color, label:def.label || def.name, t:0, dead:false, r: 20 });
    }
  } else if(def.id === 'boss_check'){
    const pt = v46ClampPoint(p.x + 225, p.y);
    try{
      const e = spawnEnemy('主管', pt.x, pt.y);
      if(e){ e.v46EvtId = ev.id; e.hp = e.maxHp = Math.round(e.maxHp * 0.72); e.dmg = Math.round(e.dmg * 0.8); ev.marked.push(e); ev.boss = e; }
    }catch(err){}
  } else if(def.id === 'client_req'){
    for(let i = 0; i < 4; i++){
      const a = i / 4 * 6.283 + 0.4, pt = v46ClampPoint(p.x + Math.cos(a) * 230, p.y + Math.sin(a) * 230);
      try{ const e = spawnEnemy('催', pt.x, pt.y); if(e){ e.v46EvtId = ev.id; ev.marked.push(e); } }catch(err){}
    }
  } else if(def.id === 'all_ot'){
    for(let i = 0; i < 6; i++){
      const a = i / 6 * 6.283 + 0.2, rd = 210 + (i % 2) * 55, pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
      try{ const e = spawnEnemy(i % 3 === 0 ? '卷' : '催', pt.x, pt.y); if(e){ e.v46EvtId = ev.id; e.v46EvtLabel = '加班怪'; ev.marked.push(e); } }catch(err){}
    }
  } else if(def.id === 'moyu_time'){
    ev.zone = { x:p.x, y:p.y, r:def.radius || 120 };
  }
  v46Toast('随机事件 · ' + def.name, def.color);
  v46Sfx('event');
  return true;
}
function v46UpdateEvent(dt){
  const s = v46State(), ev = s && s.event; if(!ev || ev.ended) return;
  const def = ev.def, p = G.player;
  ev.t += dt;
  // 事件拾取物动画 / 拾取
  for(let i = 0; i < s.evtPickups.length; i++){
    const pk = s.evtPickups[i]; if(pk.dead || pk.evId !== ev.id) continue;
    pk.t += dt;
    if(pk.kind === 'evt_bonus'){ // 年终奖拾取计时（不存在）
      // noop
    }
    const dx = p.x - pk.x, dy = p.y - pk.y, d = Math.hypot(dx, dy) || 1;
    if(d < 160){ const pull = 220 * (1 - d / 190) + 90; pk.x += dx / d * pull * dt; pk.y += dy / d * pull * dt; }
    if(d < p.r + 30){
      pk.dead = true;
      v46Burst(pk.x, pk.y, pk.color, 12, 16);
      v46Sfx('pick');
      v46EventProgress(ev, 1);
      if(!s.event) return; // 已完成
    }
  }
  if(def.kind === 'survive'){
    if(def.id === 'client_req'){
      ev.spawnT -= dt;
      if(ev.spawnT <= 0 && ev.t < ev.dur - 1.2){
        ev.spawnT = 2.2;
        for(let k = 0; k < 2; k++){
          const a = Math.random() * 6.283, pt = v46ClampPoint(p.x + Math.cos(a) * 235, p.y + Math.sin(a) * 235);
          try{ const e = spawnEnemy(Math.random() < 0.5 ? '催' : '钟', pt.x, pt.y); if(e){ e.v46EvtId = ev.id; ev.marked.push(e); } }catch(err){}
        }
      }
    }
    if(ev.t >= ev.dur) v46EndEvent(true, '坚持到底');
  } else if(def.kind === 'stay'){
    const z = ev.zone;
    if(z && dist2(p.x, p.y, z.x, z.y) <= z.r * z.r){
      ev.stayT += dt;
      ev.progress = Math.min(ev.goal, ev.stayT);
      if(ev.stayT >= ev.goal){ v46EndEvent(true, '摸鱼成功'); return; }
    }
    if(ev.t >= ev.dur) v46EndEvent(false, '离开摸鱼圈超时');
  } else if(def.id === 'system_crash' && def.kind === 'survive') { /* 不会走到，system_crash 是 collect */ }
  if(def.id === 'system_crash' && ev.status === 'running'){
    ev.spawnT -= dt;
    if(ev.spawnT <= 0){
      ev.spawnT = 3.0;
      const a = Math.random() * 6.283, rd = 130 + Math.random() * 90;
      let hx = p.x + Math.cos(a) * rd, hy = p.y + Math.sin(a) * rd;
      if(dist2(hx, hy, p.x, p.y) < 100 * 100){ hx = p.x + Math.cos(a) * 190; hy = p.y + Math.sin(a) * 190; }
      try{
        if(typeof spawnHazard === 'function') spawnHazard({ x:hx, y:hy, r:62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:'#EF4444' });
        else G.hazards.push({ x:hx, y:hy, r:62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:'#EF4444' });
      }catch(err){}
    }
  }
  if(ev.ended) return;
  // kill / collect / pickup / 未完成型超时失败
  if(ev.t >= ev.dur) v46EndEvent(false, '时间到');
}
function v46EventProgress(ev, n){
  if(!ev || ev.ended) return;
  ev.progress = Math.min(ev.goal, (ev.progress || 0) + (n || 1));
  if(ev.progress >= ev.goal) v46EndEvent(true, '目标完成');
}
function v46EventOnKill(e){
  const s = v46State(), ev = s && s.event; if(!ev || ev.ended || !e) return;
  if(e.v46EvtId !== ev.id) return;
  if(ev.def.kind === 'kill') v46EventProgress(ev, 1);
  else if(ev.def.id === 'boss_check'){
    // 反杀主管：直接成功并追加奖励
    v46GrantEventReward(ev.def, { bonusGold:12 });
    ev.rewarded = true;
    v46EndEvent(true, '反杀主管！额外 +G12');
  }
}
function v46GrantEventReward(def, extra){
  if(!def || !def.reward || !G || !G.player) return;
  const p = G.player, rw = def.reward, extraGold = (extra && extra.bonusGold) || 0;
  let txt = '事件完成：' + def.name + ' → ';
  const parts = [];
  if(rw.gold || extraGold){ const g = (rw.gold || 0) + extraGold; addGold(g); parts.push('G+' + g); }
  if(rw.heal){ const h = Math.round(p.maxHp * rw.heal); p.hp = Math.min(p.maxHp, p.hp + h); parts.push('回血+' + h); }
  if(rw.xp){ gainXp(rw.xp); parts.push('经验+' + rw.xp); }
  if(rw.item){ const kinds = (typeof ITEM_KINDS !== 'undefined' && ITEM_KINDS.length) ? ITEM_KINDS : null; if(kinds) spawnItem(p.x + 40, p.y, kinds[Math.floor(Math.random() * kinds.length)]); parts.push('随机道具'); }
  v46Toast(txt + parts.join(' '), def.color);
  v46Ring(p.x, p.y, 210, def.color, 8);
  v46Sfx('ach');
}
function v46EndEvent(success, reason){
  const s = v46State(), ev = s && s.event; if(!ev || ev.ended) return;
  ev.ended = true; ev.status = success ? 'success' : 'failed'; ev.reason = reason || '';
  // 清理事件拾取物与临时标记
  for(let i = 0; i < s.evtPickups.length; i++){
    if(s.evtPickups[i].evId === ev.id) s.evtPickups[i].dead = true;
  }
  s.evtPickups = s.evtPickups.filter(function(pk){ return !pk.dead; });
  if(ev.zone) ev.zone = null;
  for(let i = 0; i < ev.marked.length; i++){
    const e = ev.marked[i]; if(e && !e.dead){ e.v46EvtId = null; e.v46EvtLabel = null; }
  }
  if(success && !ev.rewarded){ ev.rewarded = true; v46GrantEventReward(ev.def); }
  if(success){
    s.eventsCompleted++;
    v46AnalyticsTrack('event_complete', { id:ev.id, name:ev.def.name, mode:s.mode });
    s.eventToast = { text:'事件完成：' + ev.def.name + (reason ? '（' + reason + '）' : ''), color:'#22C55E', life:2.4, dur:2.4 };
  } else {
    s.eventsFailed++;
    v46AnalyticsTrack('event_fail', { id:ev.id, name:ev.def.name, reason:reason || '', mode:s.mode });
    s.eventToast = { text:'事件失败：' + ev.def.name + '（' + (reason || '未完成') + '）', color:'#EF4444', life:2.2, dur:2.2 };
  }
  // 失败/完成都清理剩余事件怪标记（不强制移除已生成的怪）
  s.event = null;
  const iv = (typeof v46ClassicEventInterval === 'function') ? v46ClassicEventInterval() : { min:V46_TIMELINE.eventIntervalMin, max:V46_TIMELINE.eventIntervalMax };
  s.nextEventT = (G.t || 0) + (iv.min + Math.random() * (iv.max - iv.min));
  if(!success) v46Sfx('deny');
}

/* ==================== 场景互动物件 ==================== */
function v46SpawnPropsForRun(game, isV45){
  const v46 = game.v46; if(!v46) return;
  const p = game.player;
  let theme = 'office';
  try{
    if(isV45 && game.v45 && game.v45.cfg && game.v45.cfg.mapTheme) theme = game.v45.cfg.mapTheme;
    else if(typeof themeId === 'function') theme = themeId();
  }catch(e){}
  const ids = V46_PROPS_BY_THEME[theme] || V46_PROPS_BY_THEME.office;
  v46.props = [];
  const baseA = Math.random() * 6.283;
  // 避免与 V4.5 关卡目标物 / 拾取物 / 设施重叠，优先放到干净位置
  const blockers = [];
  try{
    if(isV45 && game.v45){
      const v = game.v45, lists = [v.pickups, v.objects, v.npcs, v.mechs, v.exits, v.chests];
      for(let li = 0; li < lists.length; li++){
        const L = lists[li]; if(!L || !L.length) continue;
        for(let k = 0; k < L.length; k++){ const o = L[k]; if(o && !o.dead && !o.rescued && typeof o.x === 'number') blockers.push(o); }
      }
    }
    if(game.facilities){ for(let k = 0; k < game.facilities.length; k++){ const f = game.facilities[k]; if(f && typeof f.x === 'number') blockers.push(f); } }
  }catch(e){}
  const hitsBlocker = function(x, y){
    for(let bi = 0; bi < blockers.length; bi++){
      const o = blockers[bi], rad = 88 + (o.r || 16);
      if(dist2(x, y, o.x, o.y) < rad * rad) return true;
    }
    return false;
  };
  for(let i = 0; i < ids.length; i++){
    const def = V46_PROPS[ids[i]]; if(!def) continue;
    let best = null, bestScore = -1;
    for(let k = 0; k < 26; k++){
      const a = baseA + i * (6.283 / ids.length) + k * 0.41 + (Math.random() - 0.5) * 0.22;
      const rd = 248 + ((k * 41 + i * 67) % 104);
      const cx = p.x + Math.cos(a) * rd, cy = p.y + Math.sin(a) * rd;
      const pt = v46ClampPoint(cx, cy);
      if(Math.hypot(pt.x - p.x, pt.y - p.y) < 180) continue; // 保证开局不会立刻误触
      let clash = hitsBlocker(pt.x, pt.y);
      for(let j = 0; j < v46.props.length && !clash; j++){
        if(dist2(pt.x, pt.y, v46.props[j].x, v46.props[j].y) < 130 * 130) clash = true;
      }
      if(!clash){ best = pt; break; }
      // 记录最不拥挤的候选作为兜底
      let minD = 9999;
      for(let bi = 0; bi < blockers.length; bi++){ minD = Math.min(minD, Math.hypot(pt.x - blockers[bi].x, pt.y - blockers[bi].y) - (blockers[bi].r || 16)); }
      for(let j = 0; j < v46.props.length; j++){ minD = Math.min(minD, Math.hypot(pt.x - v46.props[j].x, pt.y - v46.props[j].y)); }
      if(minD > bestScore){ bestScore = minD; best = pt; }
    }
    if(!best){
      const a = baseA + i * (6.283 / ids.length), rd = 280;
      best = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
    }
    v46.props.push({ id:def.id, def:def, x:best.x, y:best.y, cd:0, pulse:0, uses:0, nextKill:10 });
  }
}
function v46UpdateProps(dt){
  const s = v46State(), p = G.player; if(!s || !s.props) return;
  for(let i = 0; i < s.props.length; i++){
    const pr = s.props[i];
    if(pr.cd > 0) pr.cd = Math.max(0, pr.cd - dt);
    if(pr.pulse > 0) pr.pulse = Math.max(0, pr.pulse - dt);
    if(pr.cd > 0) continue;
    if(p.hp <= 0 || p.deadAnim) continue;
    const rr = (p.r || 16) + 42;
    if(dist2(p.x, p.y, pr.x, pr.y) < rr * rr){
      v46UseProp(pr);
    }
  }
}
function v46UseProp(pr, force){
  const s = v46State(), p = G && G.player; if(!s || !p || !pr) return false;
  const def = pr.def; if(!def) return false;
  if(pr.cd > 0 && !force) return false;
  if(pr.id === 'printer'){
    pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    v46Ring(pr.x, pr.y, 96, '#4D96FF', 7);
    v46Burst(pr.x, pr.y, '#4D96FF', 16, 18);
    for(let i = 0; i < 6; i++){
      const a = i / 6 * 6.283 + 0.3;
      G.gems.push({ x:pr.x + Math.cos(a) * 28, y:pr.y + Math.sin(a) * 28, vx:Math.cos(a) * 70, vy:Math.sin(a) * 70, xp:2, r:6, big:false });
    }
    v46Toast('拍爆打印机：掉落经验豆 ×6', '#4D96FF');
    v46Sfx('boom');
  } else if(pr.id === 'vending'){
    if((G.gold || 0) < 8){ pr.cd = 1.6; v46Toast('自动售货机：金币不足（需 G8）', '#FF9B5C'); v46Sfx('deny'); return false; }
    G.gold -= 8; pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    const roll = Math.floor(Math.random() * 3);
    if(roll === 0){ const h = Math.round(p.maxHp * 0.22); p.hp = Math.min(p.maxHp, p.hp + h); v46Toast('自动售货机：回血 +' + h, '#22C55E'); }
    else if(roll === 1){ const kinds = (typeof ITEM_KINDS !== 'undefined' && ITEM_KINDS.length) ? ITEM_KINDS : null; if(kinds) spawnItem(pr.x + 46, pr.y, kinds[Math.floor(Math.random() * kinds.length)]); v46Toast('自动售货机：掉出随机道具！', '#FFD23F'); }
    else { p.inv = Math.max(p.inv || 0, 2.5); p.atkBuffT = Math.max(p.atkBuffT || 0, 6); v46Toast('自动售货机：无敌 2.5 秒 + 攻速提升', '#FFD23F'); }
    v46Ring(pr.x, pr.y, 88, '#FF6B35', 6); v46Sfx('buy');
  } else if(pr.id === 'coffee'){
    pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    p.atkBuffT = Math.max(p.atkBuffT || 0, 8);
    v46Toast('咖啡续命：攻速 +40%，持续 8 秒', '#8B5CF6');
    v46Ring(pr.x, pr.y, 88, '#8B5CF6', 6); v46Sfx('pick');
  } else if(pr.id === 'elevator'){
    if((G.kills || 0) < (pr.nextKill || 10)){ pr.cd = 0.8; v46Toast('电梯：本局击杀 ' + (G.kills || 0) + '/' + (pr.nextKill || 10) + ' 后启动', '#22D3EE'); return false; }
    pr.nextKill = (G.kills || 0) + 10;
    pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    s.propFloor = (s.propFloor || 0) + 1;
    p.inv = Math.max(p.inv || 0, 3.0);
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
    for(let i = 0; i < 7; i++){
      const a = i / 7 * 6.283;
      const pt = v46ClampPoint(pr.x + Math.cos(a) * 38, pr.y + Math.sin(a) * 38);
      G.gems.push({ x:pt.x, y:pt.y, vx:0, vy:0, xp:2, r:6, big:false });
    }
    v46Toast('电梯上升：到达 B' + s.propFloor + ' 层（护盾 3 秒 + 经验）', '#22D3EE');
    v46Ring(pr.x, pr.y, 150, '#22D3EE', 9); v46Sfx('event');
  } else if(pr.id === 'computer'){
    pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    const roll = Math.floor(Math.random() * 3);
    if(roll === 0){ p.atkBuffT = Math.max(p.atkBuffT || 0, 8); v46Toast('电脑：临时攻速 +40%', '#22C55E'); }
    else if(roll === 1){ p.inv = Math.max(p.inv || 0, 2.5); v46Toast('电脑：临时护盾 2.5 秒', '#4D96FF'); }
    else { addGold(12); v46Toast('电脑：远程转账 +G12', '#FFD23F'); }
    v46Ring(pr.x, pr.y, 92, '#22C55E', 6); v46Sfx('buy');
  } else if(pr.id === 'cabinet'){
    pr.cd = def.cd; pr.uses++; pr.pulse = 0.4;
    if(Math.random() < 0.6){
      for(let i = 0; i < 3; i++) G.coinDrops.push({ x:pr.x + rnd(-26, 26), y:pr.y + rnd(-26, 26), v:2, t:0, dead:false });
      for(let i = 0; i < 4; i++) G.gems.push({ x:pr.x + rnd(-26, 26), y:pr.y + rnd(-26, 26), vx:rnd(-40, 40), vy:rnd(-40, 40), xp:2, r:6, big:false });
      v46Toast('文件柜：翻出金币 + 经验豆', '#F59E0B');
    } else {
      const a = Math.random() * 6.283, pt = v46ClampPoint(pr.x + Math.cos(a) * 90, pr.y + Math.sin(a) * 90);
      try{ const e = spawnEnemy('监工', pt.x, pt.y); if(e){ e.v46PropElite = true; } }catch(err){}
      v46Toast('文件柜里窜出监工！击败有额外金币', '#E63946');
    }
    v46Ring(pr.x, pr.y, 90, '#F59E0B', 6); v46Sfx('chest');
  }
  pr.cd = pr.cd || def.cd;
  return true;
}

/* ==================== 五大流派构筑 ==================== */
function v46GrantBuild(id){
  const s = v46State(); if(!s || !G || !G.player) return false;
  const def = V46_BUILDS[id]; if(!def) return false;
  const lv = s.build[id] || 0;
  if(lv >= def.max) return false;
  s.build[id] = lv + 1;
  if(id === 'keyboard' && lv + 1 >= 3) G.player.crit = (G.player.crit || 0) + 0.08;
  v46AnalyticsTrack('build_pick', { id:id, name:def.name, level:lv + 1, mode:s.mode });
  v46Toast('流派构筑 · ' + def.name + ' Lv' + (lv + 1), def.color);
  v46Ring(G.player.x, G.player.y, 190, def.color, 7);
  v46Sfx('milestone');
  return true;
}
function v46RollBuildChoices(out, need){
  const s = v46State(); if(!s || !G || !G.player || !out) return;
  if(out.length >= need) return;
  const p = G.player;
  // 只在本局已经拥有对应武器 / 适合当流派核心时提供，避免给出完全无效的流派
  const pool = [];
  for(let i = 0; i < V46_BUILD_IDS.length; i++){
    const id = V46_BUILD_IDS[i], def = V46_BUILDS[id], lv = s.build[id] || 0;
    if(lv >= def.max) continue;
    if(id === 'slipper' && !p.weapons.some(function(w){ return w.id === 'slipper'; })) continue;
    if(id === 'keyboard' && !p.weapons.some(function(w){ return w.id === 'keyboard'; })) continue;
    if(id === 'scam' && lv === 0 && (G.gold || 0) < 6 && (G.t || 0) < 20) continue;
    const w = lv === 0 ? 1.6 : 1.2;
    pool.push({ kind:'v46build', id:id, w:w });
  }
  while(out.length < need && pool.length > 0){
    let sum = 0; for(let k = 0; k < pool.length; k++) sum += pool[k].w;
    let r = Math.random() * sum, idx = 0;
    for(let k = 0; k < pool.length; k++){ r -= pool[k].w; if(r <= 0){ idx = k; break; } idx = k; }
    out.push(pool.splice(idx, 1)[0]);
  }
}
function v46BuildChoiceView(c){
  const def = V46_BUILDS[c.id]; if(!def) return { glyph:'流', color:'#FFD23F', tag:'流派构筑', title:'流派构筑', desc:'', delta:[] };
  const s = v46State(), lv = (s && s.build && s.build[c.id]) || 0;
  const tier = def.tiers[Math.min(lv, def.tiers.length - 1)];
  return { glyph:def.glyph, color:def.color, tag:'流派 Lv' + lv + '→' + (lv + 1), title:def.name, desc:tier + ' · ' + def.desc, delta:[tier] };
}
function v46BuildChoiceDelta(c){
  const def = V46_BUILDS[c.id]; if(!def) return [];
  const s = v46State(), lv = (s && s.build && s.build[c.id]) || 0;
  return [def.tiers[Math.min(lv, def.tiers.length - 1)]];
}

/* ==================== 怪物行为分级（冲锋预警 / 召唤动作 / 偷经验 / 远程标识） ==================== */
function v46MarkEnemyArchetype(e){
  if(!e || e.elite || e.boss) return;
  if(e.v46Archetype) return;
  const t = e.type || '';
  const r = Math.random();
  if(t === '饼'){ e.v46Archetype = 'ranged'; e.ranged = true; return; }
  if(t === '卷' && r < 0.27){ e.v46Archetype = 'charge'; e.v46ChargeT = 2.2 + Math.random() * 1.5; e.v46ChargeState = 'idle'; e.v46ChargeDur = 0; e.v46ChargeDx = 0; e.v46ChargeDy = 0; e.v46SpeedBase = e.sp; return; }
  if(t === '催' && r < 0.4){ e.v46Archetype = 'summon'; e.v46SummonT = 3.6 + Math.random() * 2.2; e.v46SummonAnim = 0; return; }
  if(t === '钟' && r < 0.36){ e.v46Archetype = 'steal'; e.v46StolenXp = 0; e.v46StealGlow = 0; return; }
}
function v46UpdateEnemyBehaviors(dt){
  const s = v46State(), p = G && G.player; if(!s || !p || !G.enemies) return;
  const list = G.enemies;
  for(let i = 0; i < list.length; i++){
    const e = list[i]; if(!e || e.dead) continue;
    // 受击短血条计时
    if(e.v46HpShow > 0) e.v46HpShow = Math.max(0, e.v46HpShow - dt);
    if(e.v46ChargeWarn > 0 && e.v46ChargeState !== 'warn') e.v46ChargeWarn = Math.max(0, e.v46ChargeWarn - dt);
    if(e.v46Archetype === 'charge'){
      e.v46ChargeT -= dt;
      if(e.v46ChargeState === 'warn'){
        e.v46ChargeWarn = Math.max(0, e.v46ChargeDur - e.v46ChargeElapsed || 0.1);
        e.v46ChargeElapsed += dt;
        if(e.v46ChargeElapsed >= e.v46ChargeDur){
          e.v46ChargeState = 'dash'; e.v46ChargeElapsed = 0; e.v46ChargeWarn = 0.35;
          e.sp = (e.v46SpeedBase || e.sp) * 3.2;
          v46Sfx('warn');
        }
        continue; // 蓄力时站定
      }
      if(e.v46ChargeState === 'dash'){
        e.v46ChargeElapsed += dt;
        if(e.v46ChargeElapsed >= 0.38){
          e.v46ChargeState = 'idle'; e.sp = e.v46SpeedBase || e.sp;
          e.v46ChargeT = 2.6 + Math.random() * 1.4; e.v46ChargeWarn = 0;
        }
        continue;
      }
      if(e.v46ChargeT <= 0){
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        if(d > 70 && d < 360){
          e.v46ChargeState = 'warn'; e.v46ChargeDur = 0.62; e.v46ChargeElapsed = 0; e.v46ChargeWarn = 0.62;
          e.v46ChargeDx = dx / d; e.v46ChargeDy = dy / d;
          // 面向玩家冲刺前先定身，让预警可读
          e.sp = 0;
          v46Sfx('warn');
        } else e.v46ChargeT = 0.6;
      }
    } else if(e.v46Archetype === 'summon'){
      if(e.v46SummonAnim > 0){
        e.v46SummonAnim -= dt;
        if(e.v46SummonAnim <= 0){
          v46Ring(e.x, e.y, 118, '#B388FF', 7);
          v46Burst(e.x, e.y, '#B388FF', 12, 16);
          for(let k = 0; k < 2; k++){
            if(G.enemies.length >= 104) break;
            const a = Math.random() * 6.283, pt = v46ClampPoint(e.x + Math.cos(a) * 48, e.y + Math.sin(a) * 48);
            try{ spawnEnemy('韭', pt.x, pt.y); }catch(err){}
          }
          pushTextSafe(e.x, e.y - e.r - 16, '召唤小怪！', '#B388FF', 14);
        }
        e.sp = 0;
        continue;
      }
      e.v46SummonT -= dt;
      if(e.v46SummonT <= 0 && dist2(e.x, e.y, p.x, p.y) < 520 * 520){
        e.v46SummonAnim = 0.75; e.v46SummonT = 6.2 + Math.random() * 2;
        pushTextSafe(e.x, e.y - e.r - 16, '召唤中…', '#B388FF', 14);
      }
    } else if(e.v46Archetype === 'steal'){
      if(e.v46StealGlow > 0) e.v46StealGlow = Math.max(0, e.v46StealGlow - dt);
      // 优先偷附近经验豆
      let best = null, bd = 230 * 230;
      if(G.gems && G.gems.length){
        for(let g = 0; g < G.gems.length; g++){
          const gem = G.gems[g]; if(!gem || gem.dead) continue;
          const dd = dist2(e.x, e.y, gem.x, gem.y);
          if(dd < bd){ bd = dd; best = gem; }
        }
      }
      if(best){
        const dx = best.x - e.x, dy = best.y - e.y, d = Math.hypot(dx, dy) || 1;
        // 抵消原有朝玩家移动：直接朝豆子快速移动
        const sp = 132;
        e.x += dx / d * sp * dt; e.y += dy / d * sp * dt;
        if(d < (e.r + 14)){
          best.dead = true;
          e.v46StolenXp = (e.v46StolenXp || 0) + (best.xp || 1);
          e.v46StealGlow = 0.9; e.xp = (e.xp || 1) + Math.round((best.xp || 1) * 1.5);
          pushTextSafe(e.x, e.y - e.r - 14, '偷豆！', '#C084FC', 15);
          v46Sfx('deny');
        }
      }
    }
  }
}

/* ==================== 广告模拟流程（网页测试环境） ==================== */
function v46OpenAdModal(slot, onDone, opts){
  const s = v46State(); if(!s) return v46OpenMenuAdModal(slot, onDone, opts);
  opts = opts || {};
  s.modal = { type:'ad', slot:slot, startedAt:Date.now(), durMs: opts.durMs || 1800, onDone:onDone, title: opts.title || ('测试环境模拟广告 · ' + slot) };
  if(typeof MODE !== 'undefined' && MODE === 'playing') s.paused = true;
  s.adBusy = true;
  v46AnalyticsTrack('ad_show', { slot:slot, mode:s.mode, env:'web-test-mock', mock:true });
  v46Sfx('event');
  return true;
}
function v46AdRemainMs(){
  const m = v46GetActiveModal(); if(!m || m.type !== 'ad') return 0;
  return Math.max(0, m.durMs - (Date.now() - m.startedAt));
}
function v46AdComplete(){
  const m0 = v46GetActiveModal(); if(!m0 || m0.type !== 'ad') return false;
  if(v46AdRemainMs() > 0) return false;
  const slot = m0.slot, cb = m0.onDone;
  const s = v46State();
  if(s && s.modal === m0){ s.modal = null; s.paused = false; s.adBusy = false; }
  else if(V46_UI.menuModal === m0){ V46_UI.menuModal = null; }
  else { s.modal = null; s.paused = false; s.adBusy = false; }
  v46AnalyticsTrack('ad_watch', { slot:slot, mode: s ? s.mode : 'menu', env:'web-test-mock', mock:true });
  if(typeof cb === 'function') cb();
  return true;
}
function v46AdCancel(){
  const m = v46GetActiveModal(); if(!m || m.type !== 'ad') return false;
  const s = v46State();
  if(s && s.modal === m){
    if(m.slot === 'revive' && s.deathPromptPending){
      s.modal = { type:'deathPrompt' }; s.paused = true; s.adBusy = false; return true;
    }
    s.modal = null; s.paused = false; s.adBusy = false;
    return true;
  }
  V46_UI.menuModal = null;
  return true;
}
function v46PromptDeath(){
  const s = v46State(); if(!s || !G || !G.player) return false;
  if(s.ads.reviveUsed || s.deathDenied) return false;
  if(s.modal && s.modal.type !== 'deathPrompt') return false;
  s.deathPromptPending = true;
  s.ads.reviveOffered = true;
  s.modal = { type:'deathPrompt' };
  s.paused = true;
  G.player.hp = 1; G.player.deadAnim = false;
  v46AnalyticsTrack('ad_show', { slot:'revive_prompt', mode:s.mode, env:'web-test-mock', mock:true });
  v46Sfx('warn');
  return true;
}
function v46AcceptDeathAd(){
  const s = v46State(); if(!s || !s.modal || s.modal.type !== 'deathPrompt') return false;
  const runAtRequest = G;
  v46OpenAdModal('revive', function(){
    if(G !== runAtRequest) return;
    v46ApplyRevive();
  }, { title:'测试环境模拟广告 · 复活' });
  return true;
}
function v46DeclineDeathAd(){
  const s = v46State(); if(!s) return;
  s.deathDenied = true; s.deathPromptPending = false;
  s.modal = null; s.paused = false;
  if(G && G.player) G.player.hp = 0;
  if(!s.flags.firstDeath){ s.flags.firstDeath = true; v46AnalyticsTrack('first_death', { mode:s.mode, t:Number(((G.t)||0).toFixed(1)) }); }
  if(typeof V46_ORIG !== 'undefined' && V46_ORIG.playerDie) V46_ORIG.playerDie();
}
function v46ApplyRevive(){
  const s = v46State(), p = G && G.player; if(!s || !p) return false;
  if(s.ads.reviveUsed || s.deathDenied || MODE !== 'playing') return false;
  recordRevival('rewarded');
  s.ads.reviveUsed = true; s.deathDenied = false; s.deathPromptPending = false; s.modal = null; s.paused = false;
  p.hp = Math.max(1, Math.round(p.maxHp * 0.5));
  p.inv = Math.max(p.inv || 0, 3.0);
  p.deadAnim = false; p.deadFrame = 0;
  if(G.enemies){
    for(let i = 0; i < G.enemies.length; i++){
      const e = G.enemies[i]; if(!e || e.dead || e.boss) continue;
      if(dist2(e.x, e.y, p.x, p.y) < 230 * 230){ e.dead = true; }
    }
  }
  if(G.eprojs) G.eprojs = [];
  if(G.hazards) G.hazards = [];
  v46AnalyticsTrack('ad_revive_success', { mode:s.mode, env:'web-test-mock', mock:true });
  v46Toast('模拟广告复活成功！50% 生命 + 3 秒无敌', '#FFD23F');
  v46Ring(p.x, p.y, 260, '#FFD23F', 10);
  v46Sfx('evo');
  return true;
}
function v46OpenDoubleAd(){
  const s = v46State(); if(!s || s.ads.doubleClaimed) return false;
  v46OpenAdModal('double', function(){
    const ss = v46State(); if(!ss) return;
    ss.ads.doubleClaimed = true; ss.adBonusText = '模拟广告·通关奖励翻倍：金币 +25';
    try{ if(typeof PROF !== 'undefined' && PROF){ PROF.gold = (PROF.gold || 0) + 25; saveProf(); } }catch(e){}
    v46AnalyticsTrack('ad_double_reward', { mode:ss.mode, env:'web-test-mock', mock:true, gold:25 });
    v46Toast('模拟广告：通关奖励翻倍 +G25', '#FFD23F');
  }, { title:'测试环境模拟广告 · 通关双倍奖励' });
  return true;
}
function v46OpenChestAd(){
  const s = v46State(); if(!s || !s.chestAd || s.chestAd.used) return false;
  v46OpenAdModal('chest', function(){
    const ss = v46State(); if(!ss || !ss.chestAd || ss.chestAd.used) return;
    ss.chestAd.used = true;
    addGold(15);
    const p = G.player;
    for(let i = 0; i < 5; i++){ const a = i / 5 * 6.283; G.gems.push({ x:p.x + Math.cos(a) * 30, y:p.y + Math.sin(a) * 30, vx:0, vy:0, xp:3, r:6, big:false }); }
    v46AnalyticsTrack('ad_chest_reward', { mode:ss.mode, env:'web-test-mock', mock:true });
    v46Toast('模拟广告：宝箱额外奖励 G+15 + 经验豆 ×5', '#FFD23F');
  }, { title:'测试环境模拟广告 · 宝箱额外奖励' });
  return true;
}
function v46OpenDailyAd(){
  if(v46GetActiveModal()) return false;
  v46OpenMenuAdModal('daily', function(){
    const d = v46ReadJson(V46_SAVE_KEYS.adDaily, {});
    const today = v46Today();
    if(d.date === today){ try{ if(typeof showMenuToast === 'function') showMenuToast('今日翻倍奖励已领取', '#FFD23F'); }catch(e){} return; }
    d.date = today; d.gold = 20; v46WriteJson(V46_SAVE_KEYS.adDaily, d);
    try{ if(typeof PROF !== 'undefined' && PROF){ PROF.gold = (PROF.gold || 0) + 20; saveProf(); } }catch(e){}
    const ss = v46State(); if(ss) ss.ads.dailyClaimed = true;
    v46AnalyticsTrack('ad_daily_reward', { mode:ss ? ss.mode : 'menu', env:'web-test-mock', mock:true, gold:20 });
    try{ if(typeof showMenuToast === 'function') showMenuToast('测试环境模拟广告：每日奖励翻倍 +G20', '#FFD23F'); }catch(e){}
  }, { title:'测试环境模拟广告 · 每日奖励翻倍' });
  return true;
}