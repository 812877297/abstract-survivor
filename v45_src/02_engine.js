/* ==================== V4.5 剧情闯关 · 存档 / 生命周期 / 战斗引擎 ==================== */
let V45_PENDING = null;
let V45_UI = { selStage:null, scroll:0, mapScroll:0, detailScroll:0, overlay:null, toast:null, toastT:0, lastMapLayout:null, touchStart:null };

function v45Today(){ try{ return todayStr(); }catch(e){ return new Date().toISOString().slice(0,10); } }
function v45DefProf(){
  return { unlocked:{}, stages:{}, noDeathStreak:0, streakStages:[], contracts:[], medals:[], storyFrags:0, mastery:0, skinShards:0,
    codex:{}, titles:[], frames:[], actions:[], hints:[], chapterNoDamage4:{}, duckSaved:0, routes:{},
    dungeon:{ clears:0, bestRooms:0, lastSeed:null, firstAt:0 }, dungeonRun:null,
    bossRush:{ clears:0, fails:0, bestTime:0, bestScore:0, bestHp:0, firstAt:0 },
    endingSeen:false, dailyRepeat:{ date:'', gold:0 }, titleSeen:{} };
}
function v45Profile(){
  if(!PROF.v45 || typeof PROF.v45 !== 'object') PROF.v45 = v45DefProf();
  const d = v45DefProf(), v = PROF.v45;
  for(const k in d){ if(v[k] === undefined) v[k] = d[k]; }
  if(!v.stages || typeof v.stages !== 'object') v.stages = {};
  if(!v.codex || typeof v.codex !== 'object') v.codex = {};
  if(!v.chapterNoDamage4 || typeof v.chapterNoDamage4 !== 'object') v.chapterNoDamage4 = {};
  if(!v.routes || typeof v.routes !== 'object') v.routes = {};
  if(!v.dailyRepeat || typeof v.dailyRepeat !== 'object') v.dailyRepeat = { date:'', gold:0 };
  if(!Array.isArray(v.contracts)) v.contracts = [];
  if(!Array.isArray(v.medals)) v.medals = [];
  if(!Array.isArray(v.titles)) v.titles = [];
  if(!Array.isArray(v.frames)) v.frames = [];
  if(!Array.isArray(v.actions)) v.actions = [];
  if(!Array.isArray(v.hints)) v.hints = [];
  if(!Array.isArray(v.streakStages)) v.streakStages = [];
  return v;
}
function v45StageRec(id, create){
  const v = v45Profile();
  if(!v.stages[id]){
    if(!create) return null;
    v.stages[id] = { stars:0, cleared:false, star3:false, plays:0, bestTime:0, bestScore:0, firstAt:0 };
  }
  return v.stages[id];
}
function v45StageCleared(id, prof){
  prof = prof || v45Profile();
  return !!(prof.stages && prof.stages[id] && prof.stages[id].cleared);
}
function v45StageStars(id, prof){
  prof = prof || v45Profile();
  return (prof.stages && prof.stages[id] && prof.stages[id].stars) || 0;
}
function v45UnlockProgress(id, prof){
  prof = prof || v45Profile(); const c = V45_STAGES[id]; if(!c) return '';
  if(!c.hidden) return '';
  if(c.unlockKey === 'streak') return '连续无死亡通关：' + Math.min(3, prof.noDeathStreak || 0) + ' / 3';
  if(c.unlockKey === 'contracts') return '特殊合同：' + (prof.contracts || []).length + ' / 5';
  if(c.unlockKey === 'ducks') return '3-3 救出摸鱼鸭：' + Math.min(3, prof.duckSaved || 0) + ' / 3';
  if(c.unlockKey === 'noDamageCh4'){ const n = v45ChapterStages(4).filter(s => prof.chapterNoDamage4 && prof.chapterNoDamage4[s]).length; return '第四章无伤通关：' + n + ' / 4'; }
  if(c.unlockKey === 'chapter5clear') return '通关 5-4 终极周一：' + (v45StageCleared('5-4', prof) ? '已完成' : '未完成');
  if(c.unlockKey === 'all3star'){ const n = V45_MAIN_LIST.filter(s => v45StageStars(s, prof) >= 3).length; return '主线三星：' + n + ' / 20'; }
  return c.unlockName || '';
}
function v45IsUnlocked(id, prof){
  prof = prof || v45Profile(); const c = V45_STAGES[id]; if(!c) return false;
  if(c.hidden){
    if(c.unlockKey === 'streak') return (prof.noDeathStreak || 0) >= 3;
    if(c.unlockKey === 'contracts') return (prof.contracts || []).length >= 5;
    if(c.unlockKey === 'ducks') return (prof.duckSaved || 0) >= 3;
    if(c.unlockKey === 'noDamageCh4') return v45ChapterStages(4).every(s => !!(prof.chapterNoDamage4 && prof.chapterNoDamage4[s]));
    if(c.unlockKey === 'chapter5clear') return v45StageCleared('5-4', prof);
    if(c.unlockKey === 'all3star') return V45_MAIN_LIST.every(s => v45StageStars(s, prof) >= 3);
    return false;
  }
  const prev = v45PrevStageId(id);
  if(!prev) return true;
  return v45StageCleared(prev, prof);
}
function v45UnlockedMap(prof){ prof = prof || v45Profile(); const m = {}; for(const id of V45_ALL_LIST) m[id] = v45IsUnlocked(id, prof); return m; }
function v45RouteOf(ch){
  const prof = v45Profile();
  const r = prof.routes[ch];
  return V45_ROUTES[r] ? r : 'safe';
}
function v45MasterRank(prof){
  prof = prof || v45Profile();
  const m = prof.mastery || 0, titles = [];
  if(m >= 20) titles.push('职场新人'); if(m >= 80) titles.push('摸鱼骨干'); if(m >= 180) titles.push('反卷先锋'); if(m >= 340) titles.push('职场生存大师'); if(m >= 520) titles.push('传奇打工人');
  return { mastery:m, titles:titles, next: m < 20 ? 20 : (m < 80 ? 80 : (m < 180 ? 180 : (m < 340 ? 340 : (m < 520 ? 520 : 0))) ) };
}
function v45PickModifier(pool, rng){
  const arr = (pool && pool.length) ? pool.slice() : V45_MOD_IDS.slice();
  const r = rng ? rng() : Math.random();
  return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
}
function v45StageModifierPool(cfg, routeId){
  // 新手第一关（1-1 安全路线）固定标准规则，避免开局随机到减半血等严苛异变劝退新玩家
  if(cfg && cfg.stageId === '1-1' && !cfg.hidden && (routeId || 'safe') === 'safe') return ['calm'];
  const r = V45_ROUTES[routeId] || V45_ROUTES.safe;
  const own = cfg.modifiers && cfg.modifiers.length ? cfg.modifiers : V45_MOD_IDS;
  const both = own.filter(m => r.mods.includes(m));
  if(both.length) return both;
  const fallback = r.mods.filter(m => own.includes(m));
  return fallback.length ? fallback : own.slice();
}
function v45StartStage(stageId, opts){
  opts = opts || {};
  const cfg = V45_STAGES[stageId]; if(!cfg) return false;
  const prof = v45Profile();
  if(!v45IsUnlocked(stageId, prof)){ v45Toast('未解锁：' + (cfg.unlockName || '先通关前置关卡')); sfx('deny'); return false; }
  if(MODE !== 'menu') return false;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  const routeId = V45_ROUTES[opts.route] ? opts.route : v45RouteOf(cfg.hidden ? 'h' : cfg.chapterId);
  const pool = v45StageModifierPool(cfg, routeId);
  const modifier = (opts.modifier && V45_MODIFIERS[opts.modifier] && pool.includes(opts.modifier)) ? opts.modifier : v45PickModifier(pool);
  V45_PENDING = { kind:'stage', stageId, route:routeId, modifier, seed: opts.seed };
  const cid = (PROF.char && v45CharUsable(PROF.char)) ? PROF.char : 'worker';
  try{ ensureAtlas(cid); loadCharSprites(cid); }catch(e){}
  try{ sfx('pick'); }catch(e){}
  startGame();
  return true;
}
function v45CharUsable(id){ try{ const c = charDef(id); return !!(c && charUnlocked(c)); }catch(e){ return id === 'worker'; } }

/* 在 startGame 内被包装调用；V45_PENDING 有值时建立 V4.5 场景 */
function v45BeginPending(pending){
  if(!pending) return false;
  if(pending.kind === 'stage') return v45BeginStage(pending);
  if(pending.kind === 'rush') return v45BeginRush(pending);
  if(pending.kind === 'dungeon') return v45BeginDungeon(pending);
  return false;
}
function v45ClearInheritedStart(){
  const p = G.player;
  // 原 startGame 可能按经典模式施加了 halfHp/模式修正；V4.5 重置生命基线
  let baseMax = 100;
  try{ for(const s of SHOP){ const lv = (PROF.shop && PROF.shop[s.id]) || 0; if(lv > 0){ /* 重算较复杂：采用 startGame 后的 maxHp 并校正 halfHp 造成的异常 */ } } }catch(e){}
  const cDef = G.char || charDef(G.charId);
  // startGame 已经应用了商店和角色；如果受到 V4.1 制度/每日规则减半，恢复原血量
  if(!p._v45BaseMax){
    let restored = p.maxHp;
    if(G.ruleMods && G.ruleMods.halfHp) restored = Math.round(p.maxHp * 2);
    p.maxHp = Math.max(100, restored);
    p._v45BaseMax = p.maxHp;
  }
  p.xpMul = 1; p.dmgMul = Math.max(1, p.dmgMul || 1); p.goldMul = 1; p.speedMul = Math.max(1, p.speedMul || 1);
  p.hp = p.maxHp; p.inv = 1.2; p.deadAnim = false; p.victoryAnim = false; p.reviveUsed = 0; p.revived = 0;
  G.rule = null; G.ruleMods = defaultRuleMods(); G.cardId = null; G.cardRuleId = null;
  G.modeId = 'v45'; CUR_MODE = 'normal'; G.isDaily = false; G.isChallenge = false; G.daily = null; G.challenge = null;
  G.forcedMap = null; G.endlessStarted = false; G.bossFalling = null; G.boss = null; G.bossIntro = null; G.phaseBanner = null;
  G.bossDmg = 0; G.bossKillSec = null; G.bossKillHp = null; G.specialTitle = null; G.newBest = false; G.saved = false;
  G.facilities = []; G.facTurrets = []; G.bondZones = []; G.keyfalls = []; G.sonars = []; G.takeouts = []; G.hazards = [];
  G.enemies = []; G.projs = []; G.bombs = []; G.eprojs = []; G.gems = []; G.heals = []; G.chests = []; G.items = [];
  G.texts = []; G.parts = []; G.rings = []; G.banners = []; G.centers = []; G.coinDrops = []; G.skillFxList = [];
  G.bondFx = []; G.evoQueue = []; G.evoShow = null; G.bossBreak = null; G.chestReward = null; G.chestFx = null;
  G.kills = 0; G.combo = 0; G.comboT = 0; G.maxCombo = 0; G.gold = 0; G.dmgTaken = 0; G.dmgDone = 0; G.elitesKilled = 0;
  G.t = 0; G.clock = 0; G.chestT = 99999; G.rage = 0; G.rageT = 0; G.frenzy = false; G.event = null; G.nextEventT = 99999;
  G.tutHints = null; G.tutLevelup = false; G.usedSave = false; G.freezeAll = false; G.ended = false; G.idle = 0; G.idleT = 0.2;
  G.bankBonus = 0; G.banked = 0; G.usedWeapons = ['slipper']; G.achRun = []; G.achQueue = []; G.achShow = null;
  G.dailyQueue = []; G.dailyShow = null; G.revivePending = null; G.pauseReason = null;
  keys = {}; joy.on = false;
  return p;
}
function v45GiveBaseWeapons(p, weaponLevel){
  // 统一给剧情关卡一把拖鞋 + 一把键盘（避免只有拖鞋导致 BOSS 战刮痧）；等级按初始补给调整
  p.weapons = [{ id:'slipper', lvl: weaponLevel || 2, t:0.1, evolved:false, disabledT:0 }];
  p.weapons.push({ id:'keyboard', lvl: Math.max(1, (weaponLevel || 2) - 1), t:0.35, evolved:false, disabledT:0 });
  if(p.weapons[1].lvl > WEAPONS.keyboard.maxLvl) p.weapons[1].lvl = WEAPONS.keyboard.maxLvl;
  try{ codexUnlock('slipper', false); codexUnlock('keyboard', false); }catch(e){}
}
function v45SetupCommonPlayer(p){
  G.player.x = 0; G.player.y = 0; G.cam.x = 0; G.cam.y = 0;
}
function v45BeginStage(pending){
  const cfg = V45_STAGES[pending.stageId]; if(!cfg) return false;
  const prof = v45Profile();
  const routeId = pending.route || v45RouteOf(cfg.hidden ? 'h' : cfg.chapterId) || 'safe';
  const route = V45_ROUTES[routeId] || V45_ROUTES.safe;
  const modifier = pending.modifier && V45_MODIFIERS[pending.modifier] ? pending.modifier : v45PickModifier(v45StageModifierPool(cfg, routeId));
  const modDef = V45_MODIFIERS[modifier];
  const p = v45ClearInheritedStart();
  G.forcedMap = cfg.mapTheme || 'office';
  G.modeId = 'v45';
  // 玩家起点
  const ps = cfg.playerStart || [0,0];
  p.x = ps[0]; p.y = ps[1]; G.cam.x = p.x; G.cam.y = p.y;
  v45GiveBaseWeapons(p, route.startWeaponUp ? 3 : 2);
  // 生命/路线补给
  p.maxHp = Math.round(p.maxHp * (routeId === 'safe' ? 1.1 : 1));
  if(modifier === 'xpDoubleHalfHp'){ p.maxHp = Math.max(40, Math.round(p.maxHp * 0.5)); p.xpMul = 2; }
  p.hp = p.maxHp;
  const objectives = [];
  for(const o of (cfg.objectives || [])){
    let total = (o.count || 1);
    if(o.type === 'rescue') total = (o.npcs && o.npcs.length) ? o.npcs.length : total;
    if(o.type === 'escort') total = 100;
    if(o.type === 'boss' || o.type === 'escape') total = 1;
    objectives.push(Object.assign({}, o, { count:total, _countTotal:total, _total:total, _spawnedGoal:total, done:false, elapsed:0, _progress:0, _spawned:0, _dropCounter:0, _channeling:false }));
  }
  const v = G.v45 = {
    active:true, version:45, mode: cfg.hidden ? 'hidden' : 'story', hidden: !!cfg.hidden,
    stageId: cfg.stageId, cfg, chapterId: cfg.chapterId, routeId, route, modifier, modDef,
    objectives, elapsed:0, timeLeft: cfg.duration, stats:{ deaths:0, dmgTaken:0, waveHits:0, bonusCollected:0, bonusTotal:0,
      elitesSpawned:0, elitesKilled:0, bonusTotal:0, killsByTag:{}, dmgToObject:0, dmgToStruct:0, startAt: performance.now() },
    spawnAcc:0, wavesFired:{}, chaseT: cfg.chaseEliteEvery || 0,
    objects:[], pickups:[], npcs:[], mechs:[], safeZones:[], pulses:[], beams:[], glitchZones:[], circuits:[], conveyors:[],
    powerZones:[], boomQueue:[], arena: cfg.arena ? Object.assign({}, cfg.arena) : null, elevator:null, table:null,
    struct:null, escort:null, exits:[], wave:null, bossV45:null, bossDef:null, bossPhase:1,
    god:false, defBonus:0, finished:false, won:false, result:null, cleanupInfo:null, dropSeq:1,
    fileRainT:2.2, dangerZoneT:3.6, circuitT:2.8, sunT:4.0, currentT:4.2, glitchT:7.0, powerT:6.0, tableT:5.0
  };
  v.stats.bonusTotal = (cfg.bonus ? cfg.bonus.count : 0) + (route.extraBonus || 0);
  // 路线开局补给
  if(route.startHeal > 0){ for(let i=0;i<route.startHeal;i++) v45SpawnPickup('heal', p.x - 150 - i*40, p.y - 80, { label:'路线回血包', glyph:'血', color:'#22C55E' }); }
  if(route.extraBonus > 0){
    for(let i=0;i<route.extraBonus;i++){
      const a = -0.6 + i * 1.1, x = p.x + Math.cos(a) * 110, y = p.y + Math.sin(a) * 100 - 40;
      v45SpawnPickup('item', x, y, { label:'额外补给', glyph:'补', color:'#2ED3B7', itemKind:'supply', objKey:null, supplyOnly:true });
    }
  }
  if(route.chestOnStart && G.chests){ G.chests.push({ x:p.x + 115, y:p.y + 60, type:route.chestOnStart === 'rare' ? 'rare' : 'normal', t:0, dead:false }); }
  // 任务实体初始化
  v45InitObjectsAndObjectives(v, cfg, pending);
  // 主题机关与设施
  v45InitMechanics(v, cfg, routeId);
  // 随机事件（异变）：只用顶部横幅展示一次，避免与 center 提示重复叠字
  if(modifier === 'calm') v45Banner('标准规则 · 无额外异变');
  else v45Banner('本关异变：' + modDef.name + ' · ' + modDef.tip);
  // 玩家位置/碰撞收敛
  v45ClampPlayer(0.016);
  MODE = 'playing'; keys = {}; joy.on = false;
  try{ v45OnStageBeginHook(v); }catch(e){}
  return true;
}
function v45InitObjectsAndObjectives(v, cfg, pending){
  const p = G.player;
  const addObj = (kind, key) => v.objectives.find(o => o.key === key);
  for(const o of v.objectives){
    const ototal = o._countTotal || o.count || 1;
    if(o.type === 'destroy'){
      const pos = o.positions || [];
      for(let i=0;i<ototal;i++){
        const xy = pos[i] || [Math.cos(i / Math.max(1,ototal) * 6.283) * 240, Math.sin(i / Math.max(1,ototal) * 6.283) * 240];
        const hp = o.hp || 180;
        v.objects.push({ id: v.dropSeq++, kind:o.kind || 'printer', objKey:o.key, x:xy[0], y:xy[1], r: o.kind === 'safe' ? 34 : (o.kind === 'terminal' ? 32 : 38),
          hp, maxHp:hp, dead:false, t:0, shootT: rnd(2.4, 4.8), hitT:0, hitFx:0, label: v45ObjectLabel(o.kind) });
      }
    } else if(o.type === 'collect'){
      const pos = o.worldPositions || [];
      for(let i=0;i<pos.length && i<ototal;i++){
        v45SpawnPickup('item', pos[i][0], pos[i][1], { label:o.label, glyph:o.glyph || '件', color:o.color || '#FFD23F', itemKind:o.itemKind || 'item', objKey:o.key });
        o._spawned++;
      }
      const init = o.initial || 0;
      // V4.6.25 修复：循环上限在进入前冻结，避免 _spawned++ 让条件持续成立而一次性刷完全部目标物
      const initEnd = Math.min(ototal, o._spawned + init);
      for(let i=o._spawned; i<initEnd; i++){
        const a = -0.5 + i * 0.9;
        v45SpawnPickup('item', p.x + Math.cos(a) * 120, p.y + Math.sin(a) * 95, { label:o.label, glyph:o.glyph || '牌', color:o.color || '#4D96FF', itemKind:o.itemKind || 'item', objKey:o.key });
        o._spawned++;
      }
    } else if(o.type === 'defend'){
      const s = o.struct;
      v.struct = { kind:s.kind || 'workstation', name:s.name || '保护目标', objKey:o.key, x:s.x || 0, y:s.y || 0, r:s.r || 46, hp:s.hp || 900, maxHp:s.hp || 900, dead:false, t:0, flash:0 };
      v.stats.structHpStart = 1;
    } else if(o.type === 'activate'){
      const pos = o.positions || [];
      for(let i=0;i<ototal;i++){
        const xy = pos[i] || [Math.cos(i / Math.max(1,ototal) * 6.283) * 250, Math.sin(i / Math.max(1,ototal) * 6.283) * 200];
        v.objects.push({ id:v.dropSeq++, kind:'portal', objKey:o.key, x:xy[0], y:xy[1], r:38, hp:1, maxHp:1, dead:false, closed:false,
          t:0, channel:0, channeling:false, channelTime:o.channelTime || 1.6, spawnT: rnd(1.2, 2.6), label:'数据传送门', hitT:0 });
      }
      const exit = v.objectives.find(x => x.type === 'escape'); // none in activate stage except hidden
    } else if(o.type === 'rescue'){
      const npcs = o.npcs || [];
      for(const n of npcs){
        v.npcs.push({ id:n.id, name:n.name || '摸鱼鸭', objKey:o.key, x:n.x, y:n.y, r:20, hp:o.npcHp || 100, maxHp:o.npcHp || 100,
          glyph:n.glyph || '鸭', color:n.color || '#FFD23F', rescued:false, dead:false, progress:0, rescueTime:o.rescueTime || 2.0,
          rescuing:false, atkSpT:0.8, t:0, flash:0 });
      }
      v.stats.totalRescue = npcs.length;
    } else if(o.type === 'escort'){
      v.escort = { objKey:o.key, name:o.npcName || '鸭王', x:o.start[0], y:o.start[1], startX:o.start[0], startY:o.start[1],
        targetX:o.target[0], targetY:o.target[1], targetR:o.targetR || 78, r:24, hp:o.npcHp || 150, maxHp:o.npcHp || 150,
        glyph:o.glyph || '王', color:o.color || '#FFD23F', followSpeed:o.followSpeed || 140, arrived:false, dead:false, flash:0, atkSpT:1.2, t:0 };
      o._countTotal = 100; o.count = 100; o._spawnedGoal = 100;
    } else if(o.type === 'escape'){
      v.exits.push({ key:o.key, objKey:o.key, label:o.label || '出口', x:o.x, y:o.y, r:o.r || 78, requires:o.requires || [], active:false, wasActive:false, progress:0, t:0 });
    } else if(o.type === 'boss'){
      const sp = cfg.playerStart || [0,0];
      let bx = 0, by = sp[1] > 80 ? -150 : -215;
      if(v.arena) { bx = clamp(bx, v.arena.x + 80, v.arena.x + v.arena.w - 80); by = clamp(by, v.arena.y + 80, v.arena.y + v.arena.h - 80); }
      const b = v45SpawnBoss(o.bossId, bx, by, { hpMul: 1 });
      if(b){ v.bossV45 = b; o.count = 1; o._countTotal = 1; o.done = false; }
    }
  }
  // 额外奖励补给（标准关卡 bonus 拾取）
  if(cfg.bonus && cfg.bonus.count > 0){
    const positions = cfg.bonus.positions || [];
    for(let i=0;i<cfg.bonus.count;i++){
      const xy = positions[i] || [Math.cos(i * 2.1) * 150, Math.sin(i * 2.1) * 120];
      v45SpawnPickup('bonus', xy[0], xy[1], { label:cfg.bonus.label || '额外挑战物品', glyph:cfg.bonus.glyph || '★', color:cfg.bonus.color || '#FFD23F' });
    }
  }
  if(cfg.bonus && cfg.bonus.count > 0 && (v.route.extraBonus || 0) > 0){
    for(let i=0;i<v.route.extraBonus;i++){
      const a = 2.4 + i * 1.1;
      v45SpawnPickup('bonus', Math.cos(a) * 165, Math.sin(a) * 140, { label:'路线额外挑战物', glyph:cfg.bonus.glyph || '★', color:cfg.bonus.color || '#FFD23F' });
    }
  }
  // 2-2 KPI 监工：特殊精英（只生成 1 只，计入击杀目标）
  if(cfg.stageId === '2-2'){
    const e = v45SpawnEnemy('监工', 0, -225, { tag:'supervisor', glyph:'监工', color:'#E63946', spriteKey:'supervisor', name:'KPI 监工', hpMul:(cfg.supervisorHpMul || 1.5), scale:1, goal:null });
    if(e){ e.special = null; e.sp = 132; e.dmg = Math.max(22, Math.round(22 * (cfg.enemyDmgMul || 1.04))); e.v45BaseDmg = e.dmg; e.v45Tag = 'supervisor'; }
  }
  v45FixObjectiveTotals(v);
  // 5-2 四名董事精英
  if(cfg.stageId === '5-2' && cfg.spawnDirectors){
    for(const xy of cfg.spawnDirectors) v45SpawnElite('director', xy[0], xy[1], 'director');
  }
  // 危险路线：额外精英
  if(v.route.extraElites > 0){
    const et = v45EliteTypeForTheme(cfg.mapTheme);
    const q = v45SpawnPoint(260, 360);
    v45SpawnElite(et.type, q.x, q.y, 'dangerExtra', et);
  }
  // 4-3 / 5-3 等防守关需持续刷怪，开局先给一点
  if(v.struct){
    for(let i=0;i<3;i++){ const q = v45SpawnPoint(230, 330); v45SpawnEnemy('韭', q.x, q.y, { goal:'struct' }); }
  }
}
function v45ObjectLabel(kind){
  return ({ printer:'失控打印机', virus:'病毒节点', safe:'秘密保险柜', terminal:'考核终端', portal:'数据传送门', contractPrinter:'合同打印机' })[kind] || '目标设施';
}
function v45Banner(txt){ if(!G || !G.banners) return; G.banners.push({ text:txt, life:2.9, dur:2.9 }); }
function v45Say(txt, color, life){
  if(!G) return; const d = life || 1.5;
  if(G.centers.length < 6) G.centers.push({ txt, life:d, dur:d, color: color || '#FFD23F' });
}
function v45Popup(txt, x, y, color, size){
  if(!G) return;
  pushText({ x, y, vy:-64, text:txt, color:color || '#FFFFFF', size:size || 17, life:1.05, max:1.05, bold:true });
}
function v45HealPlayer(frac, label){
  const p = G.player; const amt = Math.round(p.maxHp * frac);
  const real = Math.min(amt, Math.max(0, p.maxHp - p.hp)); p.hp = Math.min(p.maxHp, p.hp + amt);
  if(real > 0){
    v45Popup((label || '回血') + ' +' + Math.round(real), p.x, p.y - 42, '#22C55E', 18);
    try{ burst(p.x, p.y, '#22C55E', 12, 18); }catch(e){}
  }
}
function v45SpawnPickup(kind, x, y, data){
  if(!G || !G.v45) return null;
  data = data || {};
  const pk = { id:G.v45.dropSeq++, kind, x, y, r:18, t:0, dead:false, glyph:data.glyph || '物', color:data.color || '#FFD23F',
    label:data.label || '', itemKind:data.itemKind || null, objKey:data.objKey || null, supplyOnly:!!data.supplyOnly, value:data.value || 0 };
  G.v45.pickups.push(pk);
  return pk;
}
function v45PickupLabel(pk){ return pk.label || ({ item:'收集物', bonus:'额外挑战物', heal:'回血包', treasure:'秘境宝箱' })[pk.kind] || '物品'; }

function v45SpawnPoint(minD, maxD){
  const v = G.v45, p = G.player; minD = minD || 300; maxD = maxD || 430;
  if(v && v.arena){
    const a = v.arena;
    if(v.cfg.spawnPoint === 'elevator'){
      for(let i=0;i<10;i++){
        const left = Math.random() < 0.5;
        const x = left ? a.x + 22 : a.x + a.w - 22;
        const y = rnd(a.y + 40, a.y + a.h - 40);
        if(dist2(x, y, p.x, p.y) > 130 * 130) return { x, y };
      }
      return { x:a.x + 24, y:a.y + a.h / 2 };
    }
    for(let i=0;i<14;i++){
      const e = Math.floor(Math.random() * 4); let x, y;
      if(e === 0){ x = a.x + rnd(24, a.w - 24); y = a.y + 24; }
      else if(e === 1){ x = a.x + rnd(24, a.w - 24); y = a.y + a.h - 24; }
      else if(e === 2){ x = a.x + 24; y = a.y + rnd(24, a.h - 24); }
      else { x = a.x + a.w - 24; y = a.y + rnd(24, a.h - 24); }
      if(dist2(x, y, p.x, p.y) > 160 * 160 || i > 9) return { x, y };
    }
  }
  const a = Math.random() * Math.PI * 2, rd = rnd(minD, maxD);
  return { x: p.x + Math.cos(a) * rd, y: p.y + Math.sin(a) * rd };
}
function v45EliteTypeForTheme(theme){
  if(theme === 'hell') return { type:'监工', glyph:'监工', color:'#E63946', spriteKey:'chaser' };
  if(theme === 'beach') return { type:'HR', glyph:'HR', color:'#FF4FA3', spriteKey:'hr' };
  if(theme === 'cyber') return { type:'KPI', glyph:'KPI', color:'#FF3B30', spriteKey:'kpi' };
  if(theme === 'board') return { type:'领导', glyph:'领导', color:'#3F3F46', spriteKey:'lead' };
  return { type:'甲', glyph:'甲', color:'#FF9F1C', spriteKey:'jia' };
}
function v45StoryMode(v){ return !!(v && (v.mode === 'story' || v.mode === 'hidden')); }
/* V4.6.26：剧情/隐藏 BOSS 战期间，按关卡配置缩放玩家受到的伤害（只影响 BOSS 存活时的受伤，不影响危险路线/连战/秘境） */
(function(){
  if(typeof hurtPlayer !== 'function') return;
  const baseHurtPlayer = hurtPlayer;
  hurtPlayer = function(dmg){
    const v = G && G.v45;
    if(v && v45StoryMode(v) && v.bossV45 && v.bossV45.hp > 0 && v.cfg && v.cfg.bossDmgTakenMul){
      dmg = Math.max(1, Math.round(dmg * v.cfg.bossDmgTakenMul));
    }
    return baseHurtPlayer.call(this, dmg);
  };
})();
function v45SpawnEnemy(type, x, y, opt){
  if(!G || !G.v45) return null;
  const v = G.v45; opt = opt || {};
  const e = spawnEnemy(type, x, y, opt.scale);
  if(!e) return null;
  e.v45 = true; e.v45BaseType = type;
  // V4.6.25：剧情/隐藏关卡统一基础强度 +6% 生命 / +4% 伤害（不作用于 BOSS 连战与随机秘境）
  if(v45StoryMode(v)){
    const sc = v.cfg || {};
    const hpScale = sc.enemyHpMul || 1.06;
    const dmgScale = sc.enemyDmgMul || 1.04;
    if(hpScale !== 1) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * hpScale));
    if(dmgScale !== 1) e.dmg = Math.max(1, Math.round(e.dmg * dmgScale));
  }
  if(opt.tag) e.v45Tag = opt.tag;
  if(opt.goal) e.v45Goal = opt.goal;
  if(opt.name) e.v45Name = opt.name;
  if(opt.hpMul){ e.hp = e.maxHp = Math.round(e.maxHp * opt.hpMul); }
  if(opt.r) e.r = opt.r;
  if(opt.glyph !== undefined || opt.color !== undefined || opt.shape !== undefined || opt.spriteKey){
    if(opt.glyph !== undefined) e.glyph = opt.glyph;
    if(opt.color !== undefined) e.color = opt.color;
    if(opt.shape !== undefined) e.shape = opt.shape;
    e.type = 'v45_' + (opt.spriteKey || ((e.v45Tag || 'x') + '_' + (opt.glyph || 'u')));
  }
  if(opt.tag === 'director'){
    e.elite = true; e.special = null; e.dmg = Math.max(1, Math.round(24 * (v45StoryMode(v) ? ((v.cfg && v.cfg.enemyDmgMul) || 1.04) : 1))); e.xp = 60; e.sp = Math.min(e.sp, 76);
    if(e.v45GlyphSet !== true) e.glyph = opt.glyph || e.glyph;
  }
  if(opt.tag === 'supervisor'){ e.elite = true; e.special = null; }
  if(opt.tag === 'printerFile'){ e.elite = false; e.hp = e.maxHp = Math.round(e.hp * 1.25); }
  if(opt.tag === 'glitchAdd'){ e.elite = false; }
  if(G.v45.routeId === 'danger' && e.elite && !e.v45DangerScaled){ e.hp = e.maxHp = Math.round(e.maxHp * 1.25); e.v45DangerScaled = true; }
  if(G.v45.modifier === 'enemyFast' && !e.v45Fast){ e.sp *= (e.boss ? 1.3 : 2); e.v45Fast = true; }
  if(v.mode === 'dungeon' && v.dungeon && v.dungeon.room && v.dungeon.room.affix){
    const af = v.dungeon.room.affix;
    if(af.hpMul && af.hpMul !== 1){ e.hp = e.maxHp = Math.round(e.maxHp * af.hpMul); }
    if(af.spMul && af.spMul !== 1){ e.sp *= af.spMul; }
    if(af.dmgMul && af.dmgMul !== 1){ e.dmg = Math.round(e.dmg * af.dmgMul); }
  }
  e.v45BaseDmg = e.dmg;
  if(e.elite || e.boss) v.stats.elitesSpawned++;
  return e;
}
function v45SpawnElite(type, x, y, tag, opt){
  opt = opt || {};
  const e = v45SpawnEnemy(type || opt.type || '监工', x, y, Object.assign({ tag: tag || 'elite', goal: opt.goal || null, glyph: opt.glyph, color: opt.color, spriteKey: opt.spriteKey, hpMul: opt.hpMul || 1 }, opt));
  if(e){
    if(tag === 'director'){
      const dHpMul = (G.v45 && G.v45.cfg && G.v45.cfg.directorHpMul) ? G.v45.cfg.directorHpMul : 1.25;
      e.glyph = '董'; e.color = '#B45309'; e.type = 'v45_director'; e.v45Name = '董事'; e.elite = true; e.special = null;
      e.r = Math.max(34, e.r); e.hp = e.maxHp = Math.round(e.maxHp * dHpMul); e.sp = 70; e.dmg = e.dmg || 24; e.v45BaseDmg = e.dmg; e.xp = 60;
    }
    if(tag === 'dungeonElite'){
      e.elite = true; e.special = null; e.v45Tag = 'dungeonElite'; e.type = 'v45_dungeonElite'; e.glyph = '秘'; e.color = '#A855F7';
      e.v45Name = opt.name || '秘境精英'; e.r = Math.max(30, e.r); e.xp = 48;
      if(opt.dmgMul) e.dmg = Math.round(e.dmg * opt.dmgMul);
      e.v45BaseDmg = e.dmg; e.v45BaseSp = e.sp;
    }
    if(G.v45.modifier === 'doubleElites' && tag !== 'director' && tag !== 'supervisor' && !opt.noDouble){
      const q = { x: clamp(x + rnd(-60, 60), (G.v45.arena ? G.v45.arena.x + 30 : -99999), (G.v45.arena ? G.v45.arena.x + G.v45.arena.w - 30 : 99999)), y: y + rnd(-40, 40) };
      v45SpawnEnemy(type || opt.type || '监工', q.x, q.y, Object.assign({}, opt, { tag: tag || 'elite', goal: opt.goal || null, glyph: opt.glyph, color: opt.color, spriteKey: opt.spriteKey, hpMul: opt.hpMul || 1, noDouble:true }));
    }
  }
  return e;
}
function v45SpawnBoss(cfgId, x, y, opt){
  const def = V45_BOSSES[cfgId]; if(!def) return null;
  opt = opt || {};
  const e = spawnEnemy('周一', x, y, 1);
  if(!e) return null;
  e.v45 = true; e.v45BaseType = '周一'; e.v45BossId = def.id; e.v45Def = def; e.v45Glyph = def.glyph; e.v45Name = def.name;
  e.type = 'v45boss_' + def.id; e.boss = true; e.elite = true; e.special = null; e.ranged = false;
  e.glyph = def.glyph; e.color = def.color; e.shape = 'square'; e.r = def.r;
  // V4.6.25：剧情/隐藏关卡 BOSS 生命 +10%、接触伤害 +4%；BOSS 连战/秘境保持各自原倍率
  const storyBoss = v45StoryMode(G.v45);
  const bCfg = (G.v45 && G.v45.cfg) || {};
  const bHpMul = (opt.hpMul || 1) * (storyBoss ? (bCfg.bossHpMul || 1.10) : 1);
  const bDmgMul = (opt.dmgMul || 1) * (storyBoss ? (bCfg.bossDmgMul || 1.04) : 1);
  e.maxHp = e.hp = Math.round((opt.hp || def.hp) * bHpMul);
  e.sp = def.sp; e.dmg = Math.round(def.dmg * 0.85 * bDmgMul); e.xp = 140; e.v45BaseDmg = e.dmg;
  e.phase = 1; e.v45Phase = 0; e.atkT = {}; e.cast = null; e.weakT = 0; e.weakMax = 0; e.weakShow = 0; e.breakT = 0;
  e.freeze = 0; e.atkGap = 0; e.rageT = 0; e.v45T = { file:2.1, hazard:3.0, summon:4.6, pulse:5.2, beam:4.0, barrage:2.3, latency:6.0, special:6.5 };
  if(G.v45.modifier === 'enemyFast'){ e.sp *= 1.3; e.v45Fast = true; }
  if(G.v45.routeId === 'danger'){ e.hp = e.maxHp = Math.round(e.maxHp * 1.15); }
  e.v45BaseSp = e.sp;
  G.boss = e; G.bossDmg = 0;
  v45Banner('BOSS 登场：' + def.name + '（' + def.title + '）');
  return e;
}

/* ---------- 关卡公共区域 / 障碍 ---------- */
function v45ClampPlayer(dt){
  const v = G && G.v45; if(!v) return; const p = G.player;
  if(v.arena){
    const a = v.arena;
    p.x = clamp(p.x, a.x + p.r + 2, a.x + a.w - p.r - 2);
    p.y = clamp(p.y, a.y + p.r + 2, a.y + a.h - p.r - 2);
  }
  // 保护目标 / 核心实体碰撞（把玩家推开，不阻挡敌人）
  const solids = [];
  if(v.struct && !v.struct.dead) solids.push(v.struct);
  for(const o of v.objects){
    if(o.dead) continue;
    if(o.kind === 'portal' && !o.closed) solids.push(o);
    else if(o.kind === 'printer' || o.kind === 'virus' || o.kind === 'safe' || o.kind === 'terminal') solids.push({ x:o.x, y:o.y, r: Math.max(16, o.r * 0.62) });
  }
  for(const s of solids){
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1, minD = s.r + p.r - 4;
    if(d < minD){ const nx = dx / d, ny = dy / d; p.x = s.x + nx * minD; p.y = s.y + ny * minD; }
  }
  if(v.escort && !v.escort.dead){ /* escort 不阻挡玩家 */ }
  if(v.arena){ const a = v.arena; p.x = clamp(p.x, a.x + p.r + 2, a.x + a.w - p.r - 2); p.y = clamp(p.y, a.y + p.r + 2, a.y + a.h - p.r - 2); }
}

/* ---------- 任务进度 ---------- */
function v45FindObj(v, key){ return v.objectives.find(o => o.key === key); }
function v45ObjAdd(v, key, n){
  const o = v45FindObj(v, key); if(!o) return;
  n = (n === undefined ? 1 : n);
  if(o.type === 'collect' || o.type === 'destroy' || o.type === 'activate' || o.type === 'rescue'){
    const total = o._countTotal || o._spawnedGoal || o.count || 1;
    o._progress = Math.min(total, (o._progress || 0) + n);
    o.count = total;
    if(o._progress >= total) { if(!o.done){ o.done = true; v45Say('目标完成：' + o.label, '#22C55E', 1.2); try{ sfx('milestone'); }catch(e){} } }
  } else if(o.type === 'boss' || o.type === 'escape'){
    o._progress = 1; o.count = 1; o._countTotal = 1; if(!o.done) o.done = true;
  } else if(o.type === 'kill'){
    const total = o._countTotal || o._total || o._spawnedGoal || o.count || 1;
    o._progress = Math.min(total, (o._progress || 0) + n);
    o.count = total;
    if(o._progress >= total){ if(!o.done){ o.done = true; v45Say('目标完成：' + o.label, '#22C55E', 1.2); try{ sfx('milestone'); }catch(e){} } }
  } else if(o.type === 'survive' || o.type === 'defend'){
    // 由 v45UpdateObjectives 计时驱动
  }
}
function v45FixObjectiveTotals(v){
  for(const o of v.objectives){
    let total = o._countTotal || o._total || o._spawnedGoal || o.count || 1;
    if(o.type === 'rescue') total = (o.npcs && o.npcs.length) ? o.npcs.length : total;
    else if(o.type === 'escort') total = 100;
    else if(o.type === 'boss' || o.type === 'escape') total = 1;
    else if(o.type === 'survive' || o.type === 'defend') total = o._spawnedGoal || o.count || 1;
    o._countTotal = total; o._total = total; o._spawnedGoal = total; o.count = total;
    if(o._progress === undefined) o._progress = 0;
    if(o.elapsed === undefined) o.elapsed = 0;
    if(o.done === undefined) o.done = false;
  }
}
function v45ObjText(o){
  const total = o._countTotal || o._total || o.count || 1;
  if(o.type === 'survive') return Math.min(total, Math.floor(o.elapsed || 0)) + ' / ' + total + ' 秒';
  if(o.type === 'defend') return Math.min(total, Math.floor(o.elapsed || 0)) + ' / ' + total + ' 秒';
  if(o.type === 'escort') return Math.min(100, Math.floor((o._progress || 0))) + '%';
  if(o.type === 'escape') return o.done ? '已完成' : (o._unlocked ? '进入区域' : '等待前置目标');
  if(o.type === 'boss') return (o.done ? 1 : 0) + ' / 1';
  return Math.min(total, o._progress || 0) + ' / ' + total;
}
function v45ObjAllDone(v){ return v.objectives.length > 0 && v.objectives.every(o => o.done); }

function v45WaveSetup(v, cfg){
  const fac = cfg.facilities || [];
  if(fac.includes('waves')){
    const zs = cfg.umbrellaZones || [[-240,-150],[240,-150],[0,210]];
    for(const z of zs) v.safeZones.push({ x:z[0], y:z[1], r:98, label:'遮阳伞安全区' });
    v.wave = { nextT: cfg.waveFirst || 8, interval: cfg.waveInterval || 18, state:'idle', t:0, warnDur:2.0, activeDur:3.2, speed:410, x:0, hit:false, waveId:0, count:0 };
  }
}
function v45InSafeZone(x, y){
  const v = G && G.v45; if(!v) return false;
  for(const z of v.safeZones){ if(dist2(x, y, z.x, z.y) <= z.r * z.r) return true; }
  return false;
}
function v45InitMechanics(v, cfg, routeId){
  const fac = cfg.facilities || [];
  const arena = v.arena;
  const addMech = (type, x, y, opt) => {
    v.mechs.push(Object.assign({ type, x, y, r:34, used:false, useT:0, t:0, shootT: rnd(1.2, 2.6), label:'', glyph:'', color:'#FFD23F', effect:'' }, opt || {}));
  };
  const sp = cfg.playerStart || [0,0];
  if(fac.includes('coffee')) addMech('coffee', sp[0] + 135, sp[1] + 85, { label:'加班咖啡', glyph:'咖', color:'#B45309', effect:'atk' });
  if(fac.includes('vending')) addMech('vending', sp[0] - 135, sp[1] + 85, { label:'自动售货机', glyph:'售', color:'#FF6B35', effect:'heal' });
  if(fac.includes('stall')) addMech('stall', sp[0] + 150, sp[1] - 55, { label:'冰饮摊', glyph:'饮', color:'#0F766E', effect:'heal' });
  if(fac.includes('conveyor')) v.conveyors = [{ y:-235, h:110, dir:1, speed:96 }, { y:235, h:110, dir:-1, speed:96 }];
  if(fac.includes('circuit')){ v.circuits = [{ x:-220, y:0, r:62 }, { x:210, y:130, r:62 }, { x:-160, y:-140, r:62 }, { x:230, y:-140, r:62 }]; v.circuitT = 2.8; }
  if(fac.includes('hellServer')) v.hellServer = { x:315, y:-155, r:150, cd:5.8, t:2.4 };
  if(fac.includes('cannon')){
    if(arena){ addMech('cannon', arena.x + 60, arena.y + arena.h / 2); addMech('cannon', arena.x + arena.w - 60, arena.y + arena.h / 2); }
    else { addMech('cannon', -310, 150); addMech('cannon', 310, 150); }
  }
  if(fac.includes('turret')){
    const a = arena || { x:-370, y:-345, w:740, h:690 };
    addMech('turret', a.x + 48, a.y + 52); addMech('turret', a.x + a.w - 48, a.y + 52);
    addMech('turret', a.x + 48, a.y + a.h - 52); addMech('turret', a.x + a.w - 48, a.y + a.h - 52);
  }
  if(fac.includes('table')){
    const a = arena || { x:-370, y:-345, w:740, h:690 };
    v.table = { x: a.x + a.w / 2, y: a.y + a.h / 2, r: 132, t:0 };
    v.tableT = 5.2;
  }
  if(fac.includes('elevator') && arena){ v.elevator = { floor:1, floorTime:0, floorH:0 }; }
  if(fac.includes('waves')) v45WaveSetup(v, cfg);
  if(fac.includes('sunZone')) v.sunT = 4.0;
  if(fac.includes('glitch')){
    v.glitchZones = [{ x:-185, y:-85, r:92, glyph:'#' }, { x:190, y:75, r:90, glyph:'?' }, { x:0, y:-235, r:85, glyph:'%' }];
    v.glitchT = 7.0;
  }
  if(fac.includes('current')) v.currentT = 4.4;
  if(fac.includes('powerOut')) v.powerT = 6.2;
}

/* ---------- 主循环 ---------- */
function v45UpdateGame(dt){
  const v = G.v45; if(!v) return;
  if(v.finished){ G.clock += dt; updateFx(dt); return; }
  if(G.bossFalling){
    G.clock += dt; G.bossFalling.t += dt; updateFx(dt);
    if(G.bossFalling.t >= G.bossFalling.dur){
      G.bossFalling = null; G.freezeAll = false;
      if(typeof v45OnBossFallDone === 'function') v45OnBossFallDone();
    }
    return;
  }
  G.clock += dt; G.t += dt; v.elapsed += dt;
  if(v.dungeon) v.dungeon.elapsed = (v.dungeon.elapsed || 0) + dt;
  if(v.rush) v.rush.elapsed = (v.rush.elapsed || 0) + dt;
  v.timeLeft = Math.max(0, v.cfg.duration - v.elapsed);
  ELEV_UPDATE: {
    if(v.elevator){
      const f = 1 + Math.floor(v.elapsed / 15);
      if(f !== v.elevator.floor){ v.elevator.floor = f; v45Say('电梯上升：第 ' + f + ' 层', '#FFD23F', 1.6); try{ sfx('event'); }catch(e){} }
    }
  }
  updatePlayer(dt);
  v45ClampPlayer(dt);
  G.grid = buildEnemyGrid(96);
  updateWeapons(dt);
  updateProjs(dt);
  updateBombs(dt);
  updateEnemies(dt);
  if(v.finished || MODE !== 'playing'){ updateFx(dt); return; }
  if(G.bossFalling){ updateFx(dt); return; }
  updateEProjs(dt);
  updateGems(dt);
  if(v.finished || MODE !== 'playing'){ updateFx(dt); return; }
  updateSonars(dt); updateKeyfalls(dt); updateHazards(dt); updateBondZones(dt); updateTakeouts(dt); updateCoins(dt); updateItems(dt); updateChests(dt);
  if(v.finished || MODE !== 'playing'){ updateFx(dt); return; }
  v45UpdateWaves(dt);
  v45UpdateObjects(dt);
  v45UpdatePickups(dt);
  v45UpdateNPCs(dt);
  v45UpdateBoss(dt);
  v45UpdateBossEffects(dt);
  v45UpdateMechanics(dt);
  v45UpdateObjectives(dt);
  if(v.god && G.player && G.player.hp > 0){ G.player.hp = G.player.maxHp; }
  updateFx(dt);
  if(!v.finished) v45CheckEndConditions();
}
function v45UpdateWaves(dt){
  const v = G.v45, cfg = v.cfg, p = G.player; if(v.finished) return;
  // 周期性触发波次
  const waves = cfg.spawnWaves || [];
  for(let i=0;i<waves.length;i++){
    if(!v.wavesFired[i] && v.elapsed >= waves[i].t){
      v.wavesFired[i] = true;
      const units = waves[i].units || [];
      for(const u of units){ v45SpawnUnits(u[0], Math.max(1, Math.round(u[1] * 0.62)), 0); }
    }
  }
  // 持续刷怪
  const isBoss = !!cfg.isBoss;
  const cap = isBoss ? 8 : (v.struct ? 42 : 44);
  const earlyRamp = 0.55 + 0.45 * Math.min(1, v.elapsed / 45);
  const rate = (cfg.spawnRate || 1.2) * 0.62 * earlyRamp * (isBoss ? 0.42 : 1) * (G.modeId === 'v45' ? 1 : 1);
  v.spawnAcc += dt * rate;
  let guard = 0;
  while(v.spawnAcc >= 1 && G.enemies.length < cap && guard++ < 4){
    v.spawnAcc -= 1;
    const pool = (cfg.spawnPool && cfg.spawnPool.length) ? cfg.spawnPool : (cfg.enemies || ['韭','卷']);
    const type = pool[Math.floor(Math.random() * pool.length)];
    const q = v45SpawnPoint(280, 420);
    const goal = (v.struct && cfg.spawnGoal === 'structure' && !v.struct.dead && Math.random() < (cfg.spawnGoalRatio || 0.6)) ? 'struct' : null;
    v45SpawnEnemy(type, q.x, q.y, { goal });
  }
  if(v.spawnAcc > 3) v.spawnAcc = 3;
  // 追击精英（2-3 末位淘汰）
  if(cfg.chaseEliteEvery){
    v.chaseT -= dt;
    if(v.chaseT <= 0 && G.enemies.length < cap){
      v.chaseT = cfg.chaseEliteEvery * 1.35;
      const q = v45SpawnPoint(300, 360);
      v45SpawnEnemy(cfg.chaseElite || 'KPI', q.x, q.y, { tag:'chaser', glyph:'监工', color:'#E63946', spriteKey:'supervisor', hpMul:1.1, name:'追击监工' });
      v45Say('精英追击者出现！', '#FF3B30', 1.4); try{ sfx('warn'); }catch(e){}
    }
  }
}
function v45SpawnUnits(type, count, opt){
  if(!G || !G.v45) return;
  const v = G.v45; opt = opt || {};
  const d = EDEF[type]; if(!d) return;
  let n = count;
  if(d.elite && v.modifier === 'doubleElites' && !opt.noDouble) n = count * 2;
  let spawned = 0;
  for(let i=0;i<n;i++){
    if(G.enemies.length >= 110) break;
    const q = v45SpawnPoint(280, 420);
    const goal = (v.struct && !v.struct.dead && v.cfg.spawnGoal === 'structure' && Math.random() < (v.cfg.spawnGoalRatio || 0.6)) ? 'struct' : null;
    const e = v45SpawnEnemy(type, q.x, q.y, { goal });
    if(e) spawned++;
  }
  return spawned;
}

/* ---------- 任务实体：收集物 ---------- */
function v45UpdatePickups(dt){
  const v = G.v45, p = G.player, list = v.pickups; if(!list.length) return;
  const magR = Math.max(92, (p.magnet || 72) * 1.45);
  for(const pk of list){
    if(pk.dead) continue;
    pk.t += dt;
    const dx = p.x - pk.x, dy = p.y - pk.y, d = Math.hypot(dx, dy) || 1;
    // 任务收集物超时兜底：10 秒后缓慢飘向玩家，避免遗漏在角落导致卡关
    let goalPull = false;
    if(pk.kind === 'item' && pk.objKey && pk.t > 10){
      const go = v.objectives.find(o => o.key === pk.objKey);
      if(go && !go.done) goalPull = true;
    }
    const inMag = d < magR;
    const pullSpd = inMag ? 340 : (p.autoPick > 0 ? 250 + (p.autoPick || 0) * 60 : 92);
    if(inMag || p.autoPick > 0 || goalPull){ const step = Math.min(d, pullSpd * dt); pk.x += dx / d * step; pk.y += dy / d * step; }
    if(d < p.r + 26){
      if(pk.kind === 'heal' && p.hp >= p.maxHp - 0.5) continue; // 满血不吞回血包，留给受伤后拾取
      pk.dead = true;
      if(pk.kind === 'heal'){ v45HealPlayer(0.3, pk.label || '回血'); try{ sfx('pick'); }catch(e){} continue; }
      if(pk.kind === 'bonus'){
        v.stats.bonusCollected++;
        v45Popup('额外挑战 ' + Math.min(v.stats.bonusCollected, v.stats.bonusTotal) + '/' + v.stats.bonusTotal, p.x, p.y - 50, '#FFD23F', 18);
        try{ burst(p.x, p.y, '#FFD23F', 12, 20); sfx('pick'); }catch(e){}
        continue;
      }
      if(pk.kind === 'item'){
        if(pk.objKey){
          v45ObjAdd(v, pk.objKey, 1);
          if(pk.itemKind === 'supply') v45HealPlayer(0.08, '补给');
          v45Popup((pk.label || '收集') + ' +1', pk.x, pk.y - 24, pk.color || '#FFD23F', 18);
        } else {
          v45HealPlayer(pk.supplyOnly ? 0.12 : 0.08, pk.label || '补给');
        }
        try{ burst(pk.x, pk.y, pk.color || '#FFD23F', 10, 16); sfx('pick'); }catch(e){}
        continue;
      }
      if(pk.kind === 'treasure'){
        addGold(25 + (pk.value || 0)); v45HealPlayer(0.1, '宝箱回血');
        v45Popup('秘境金币 +25', pk.x, pk.y - 24, '#FFD23F', 18);
        if(v.dungeon && v.dungeon.overlay && v.dungeon.overlay.type === 'clear'){ v.dungeon.overlay.loot = (v.dungeon.overlay.loot || 0) + 1; }
        try{ burst(pk.x, pk.y, '#FFD23F', 14, 18); sfx('buy'); }catch(e){}
        continue;
      }
    }
  }
  v.pickups = list.filter(pk => !pk.dead);
}

/* ---------- 任务实体：可破坏设施 / 传送门 ---------- */
function v45DestroyObject(v, obj){
  if(obj.dead) return;
  obj.dead = true;
  const p = G.player;
  try{
    pushRing({ x:obj.x, y:obj.y, r:0, max:150, life:0.45, dur:0.45, color:obj.color || '#FF9F1C', lw:10 });
    burst(obj.x, obj.y, obj.color || '#FF9F1C', 26, 30); shake(10); sfx('boom');
  }catch(e){}
  v45Say('摧毁：' + (obj.label || v45ObjectLabel(obj.kind)), '#FFD23F', 1.2);
  if(obj.kind === 'virus'){ for(const e of G.enemies){ if(!e.dead) e.v45BuffT = 0; } }
  v45ObjAdd(v, obj.objKey, 1);
}
function v45UpdateObjects(dt){
  const v = G.v45, p = G.player, list = v.objects; if(!list.length) return;
  const buffRadius = 205;
  // virus 清空光环标记，等本轮重新赋值
  const viruses = list.filter(o => !o.dead && o.kind === 'virus');
  for(const e of G.enemies){
    if(e.dead) continue;
    if(e.v45BuffT > 0) e.v45BuffT = Math.max(0, e.v45BuffT - dt);
    if(viruses.length){
      let inAura = false;
      for(const vo of viruses){ if(dist2(e.x, e.y, vo.x, vo.y) < (buffRadius + e.r) * (buffRadius + e.r)){ inAura = true; break; } }
      if(inAura) e.v45BuffT = 0.25;
    }
    if(e.v45BaseDmg !== undefined){
      if(e.v45BuffT > 0){ e.dmg = Math.round(e.v45BaseDmg * 1.4); e.v45AuraActive = true; }
      else if(e.v45AuraActive){ e.v45AuraActive = false; e.dmg = e.v45BaseDmg; }
    }
  }
  for(const o of list){
    if(o.dead) continue;
    o.t += dt;
    if(o.hitT > 0) o.hitT -= dt;
    if(o.hitFx > 0) o.hitFx -= dt;
    if(o.kind === 'portal'){
      if(o.closed) continue;
      o.spawnT -= dt;
      if(o.spawnT <= 0){
        o.spawnT = v.cfg.portalEvery || 3.8;
        if(G.enemies.length < 90){
          const a = Math.random() * 6.283, x = o.x + Math.cos(a) * 48, y = o.y + Math.sin(a) * 48;
          const pool = v.cfg.spawnPool || v.cfg.enemies || ['韭'];
          const type = pool[Math.floor(Math.random() * pool.length)];
          v45SpawnEnemy(type, x, y, { goal: (v.struct && !v.struct.dead && Math.random() < 0.5) ? 'struct' : null });
        }
      }
      const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
      const solidD = o.r + p.r - 4;
      if(d < solidD){ p.x = o.x + dx / d * solidD; p.y = o.y + dy / d * solidD; }
      if(d < 88){
        o.channel += dt; o.channeling = true;
        if(o.channel >= o.channelTime){
          o.closed = true; o.dead = true; o.channeling = false;
          try{ pushRing({ x:o.x, y:o.y, r:0, max:170, life:0.5, dur:0.5, color:'#22D3EE', lw:11 }); burst(o.x, o.y, '#22D3EE', 22, 26); shake(9); sfx('milestone'); }catch(e){}
          v45Say('传送门已关闭！', '#22D3EE', 1.25);
          v45ObjAdd(v, o.objKey, 1);
        }
      } else {
        o.channeling = false;
        o.channel = Math.max(0, o.channel - dt * 0.65);
      }
      continue;
    }
    // 可破坏设施行为
    if(o.kind === 'printer'){
      o.shootT -= dt;
      if(o.shootT <= 0){
        o.shootT = 5.2;
        if(G.enemies.length < 80){
          const a = Math.random() * 6.283;
          const e = v45SpawnEnemy('韭', o.x + Math.cos(a) * 46, o.y + Math.sin(a) * 46, { tag:'printerFile', glyph:'件', color:'#B45309', spriteKey:'file', name:'文件怪' });
          if(e){ e.xp = 2; }
          try{ sfx('warn'); }catch(e){}
        }
        // 同时朝玩家喷一张文件
        const a2 = Math.atan2(p.y - o.y, p.x - o.x) + rnd(-0.2, 0.2);
        try{ spawnEProj({ x:o.x, y:o.y, vx:Math.cos(a2) * 190, vy:Math.sin(a2) * 190, r:10, dmg:10, glyph:'件', color:'#B45309', life:3.4, rot:rnd(0,6.28), vr:rnd(-5,5), dead:false }); }catch(e){}
      }
    } else if(o.kind === 'virus'){
      o.shootT -= dt;
      if(o.shootT <= 0){
        o.shootT = 5.0;
        if(G.enemies.length < 80){
          const a = Math.random() * 6.283;
          v45SpawnEnemy('韭', o.x + Math.cos(a) * 44, o.y + Math.sin(a) * 44, { tag:'glitchAdd', glyph:'?', color:'#A855F7', spriteKey:'glitch', name:'乱码怪', hpMul:1.2 });
        }
      }
    } else if(o.kind === 'terminal'){
      o.shootT -= dt;
      if(o.shootT <= 0){
        o.shootT = 5.4;
        const a2 = Math.atan2(p.y - o.y, p.x - o.x) + rnd(-0.25, 0.25);
        try{ spawnEProj({ x:o.x, y:o.y, vx:Math.cos(a2) * 200, vy:Math.sin(a2) * 200, r:10, dmg:11, glyph:'卷', color:'#FFD23F', life:3.4, rot:rnd(0,6.28), vr:rnd(-5,5), dead:false }); }catch(e){}
      }
    }
    // 玩家靠近才能造成伤害（V4.5 专属伤害逻辑，不依赖自动索敌）
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
    if(d < 102 + p.r * 0.4){
      const dps = (p.dmgMul || 1) * (78 + p.level * 9) * (p.atkBuffT > 0 ? 1.4 : 1);
      const real = Math.min(o.hp, dps * dt);
      o.hp -= real; v.stats.dmgToObject += real;
      if(o.hitT <= 0){
        o.hitT = 0.26; o.hitFx = 0.2;
        try{ pushText({ x:o.x + rnd(-12, 12), y:o.y - o.r - 6, vy:-60, text:String(Math.round(dps * 0.26)), color:'#FFFFFF', size:16, life:0.45, max:0.45, bold:true }); burst(o.x + rnd(-10, 10), o.y + rnd(-10, 10), o.color || '#FFD23F', 4, 12); }catch(e){}
      }
      if(o.hp <= 0){ o.hp = 0; v45DestroyObject(v, o); }
    }
  }
  // 清理已销毁对象；传送门关闭后保留已 dead 直到这里过滤
  if(list.some(o => o.dead)) v.objects = list.filter(o => !o.dead);
}

/* ---------- 任务实体：NPC 救援 / 护送 / 出口 ---------- */
function v45Fail(reason){
  const v = G && G.v45;
  if(v && v.mode === 'dungeon' && typeof v45DungeonFail === 'function') return v45DungeonFail(reason);
  if(v && v.mode === 'rush' && typeof v45RushFail === 'function') return v45RushFail(reason);
  v45FinishStage(false, reason);
}
function v45UpdateNPCs(dt){
  const v = G.v45, p = G.player;
  // 救援 NPC
  for(const n of v.npcs){
    if(n.dead || n.rescued) continue;
    n.t += dt; if(n.flash > 0) n.flash -= dt;
    const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy) || 1;
    if(n.hp <= 0){ n.dead = true; v45Fail(n.name + '被击倒'); return; }
    if(d < 76){
      n.rescuing = true;
      n.progress += dt;
      n.atkSpT -= dt;
      if(n.atkSpT <= 0){
        n.atkSpT = 1.55;
        if(G.enemies.length < 85){
          const q = v45SpawnPoint(260, 340);
          const e = v45SpawnEnemy('钟', q.x, q.y, { goal:'npc' });
          if(e){ e.v45GoalNpcId = n.id; e.v45GoalNpcDmg = 9; }
        }
      }
      if(n.progress >= n.rescueTime){
        n.rescued = true; n.rescuing = false; n.progress = n.rescueTime;
        v.stats.rescued++;
        try{ pushRing({ x:n.x, y:n.y, r:0, max:150, life:0.5, dur:0.5, color:'#FFD23F', lw:9 }); burst(n.x, n.y, '#FFD23F', 18, 22); sfx('milestone'); }catch(e){}
        v45Say('已救出 ' + n.name + '！', '#FFD23F', 1.4);
        v45ObjAdd(v, n.objKey, 1);
      }
    } else {
      n.rescuing = false;
      n.progress = Math.max(0, n.progress - dt * 0.55);
    }
  }
  // 护送对象
  const esc = v.escort;
  if(esc && !esc.dead){
    esc.t += dt; if(esc.flash > 0) esc.flash -= dt;
    if(esc.hp <= 0){ esc.dead = true; v45Fail(esc.name + '倒下了'); return; }
    const o = v45FindObj(v, esc.objKey);
    if(!esc.arrived){
      const dtx = esc.targetX - esc.x, dty = esc.targetY - esc.y, dtar = Math.hypot(dtx, dty) || 1;
      if(dtar <= esc.targetR){
        esc.arrived = true;
        if(o){ o._progress = 100; o.count = 100; if(!o.done){ o.done = true; v45Say(esc.name + '抵达终点！', '#22C55E', 1.5); try{ sfx('milestone'); }catch(e){} } }
        for(const e of G.enemies){ if(e.v45Goal === 'escort') e.v45Goal = null; }
        try{ pushRing({ x:esc.x, y:esc.y, r:0, max:220, life:0.55, dur:0.55, color:'#FFD23F', lw:11 }); burst(esc.x, esc.y, '#FFD23F', 22, 26); }catch(e){}
      } else {
        const dpx = p.x - esc.x, dpy = p.y - esc.y, dp = Math.hypot(dpx, dpy) || 1;
        if(dp > 86){
          const spd = Math.min(esc.followSpeed, 92 + (dp - 86) * 0.9);
          esc.x += dpx / dp * spd * dt; esc.y += dpy / dp * spd * dt;
        }
        if(v.arena){ esc.x = clamp(esc.x, v.arena.x + 30, v.arena.x + v.arena.w - 30); esc.y = clamp(esc.y, v.arena.y + 30, v.arena.y + v.arena.h - 30); }
        if(o){
          const total = Math.max(1, Math.hypot(esc.targetX - esc.startX, esc.targetY - esc.startY));
          const prog = clamp((total - dtar) / total, 0, 1) * 100;
          o._progress = Math.max(o._progress || 0, Math.min(99, Math.floor(prog)));
        }
        esc.atkSpT -= dt;
        if(esc.atkSpT <= 0){
          esc.atkSpT = 2.7;
          if(G.enemies.length < 85){
            const q = v45SpawnPoint(250, 330);
            const e = v45SpawnEnemy(['韭','卷','钟'][Math.floor(Math.random() * 3)], q.x, q.y, { goal:'escort' });
          }
        }
      }
    }
  }
  // 出口 / 安全区域
  for(const ex of v.exits){
    ex.t += dt;
    const ok = (ex.requires || []).every(k => { const o = v45FindObj(v, k); return !!(o && o.done); });
    if(ok && !ex.active){ ex.active = true; ex.wasActive = true; v45Say(ex.label + ' 已开启！', '#22D3EE', 1.6); try{ sfx('event'); }catch(e){} }
    const obj = v45FindObj(v, ex.objKey);
    if(obj && obj.done) continue;
    if(obj){ obj._unlocked = ex.active; }
    if(ex.active && dist2(p.x, p.y, ex.x, ex.y) < ex.r * ex.r){
      ex.progress += dt;
      if(ex.progress >= 0.35){
        if(obj){ obj._progress = 1; obj.count = 1; obj.done = true; }
        v45Say(ex.label + ' 达成！', '#22C55E', 1.4);
        try{ pushRing({ x:ex.x, y:ex.y, r:0, max:180, life:0.5, dur:0.5, color:'#22D3EE', lw:10 }); sfx('milestone'); }catch(e){}
      }
    } else ex.progress = 0;
  }
}

/* ---------- 目标推进 / 结算判定 ---------- */
function v45UpdateObjectives(dt){
  const v = G.v45, p = G.player;
  for(const o of v.objectives){
    if(o.type === 'survive'){
      if(o.elapsed < o.count){ o.elapsed = Math.min(o.count, o.elapsed + dt); o._progress = Math.floor(o.elapsed); if(o.elapsed >= o.count && !o.done){ o.done = true; v45Say('目标完成：' + o.label, '#22C55E', 1.2); try{ sfx('milestone'); }catch(e){} } }
    } else if(o.type === 'defend'){
      const s = v.struct;
      if(s && !s.dead && o.elapsed < o.count){ o.elapsed = Math.min(o.count, o.elapsed + dt); o._progress = Math.floor(o.elapsed); if(o.elapsed >= o.count && !o.done){ o.done = true; v45Say('目标完成：' + o.label, '#22C55E', 1.2); try{ sfx('milestone'); }catch(e){} } }
    } else if(o.type === 'boss'){
      const b = v.bossV45 || G.boss;
      if(b && b.dead && !o.done){ o._progress = 1; o.count = 1; o.done = true; }
    }
  }
}
function v45CheckEndConditions(){
  const v = G.v45; if(!v || v.finished) return;
  if(G.bossFalling) return;
  if(v.mode === 'dungeon'){ if(typeof v45DungeonCheckEnd === 'function') v45DungeonCheckEnd(); return; }
  if(v.mode === 'rush'){ return; }
  if(!G.player || G.player.hp <= 0){ return; }
  if(v.timeLeft <= 0 && !v45ObjAllDone(v)){ v45Fail('任务超时'); return; }
  if(v45ObjAllDone(v)) v45FinishStage(true, '任务完成');
}
function v45OnBossFallDone(){
  const v = G && G.v45; if(!v) return;
  if(v.mode === 'rush'){ if(typeof v45RushBossDefeated === 'function') v45RushBossDefeated(); return; }
  if(v.mode === 'dungeon'){ if(typeof v45DungeonCheckEnd === 'function') v45DungeonCheckEnd(); return; }
  v45CheckEndConditions();
}

/* ---------- 结算与进度 ---------- */
function v45EvalStar2(v){
  const p = G.player, s = v.stats;
  if(s.deaths > 0 || G.usedSave || p.revived) return false;
  const t = v.cfg.star2 || { type:'noDeath' };
  if(t.type === 'noDeath') return true;
  if(t.type === 'timeUnder') return v.elapsed <= t.value;
  return true;
}
function v45EvalStar3(v){
  const p = G.player, s = v.stats, t = v.cfg.star3 || {};
  if(t.type === 'bonusAll') return v.stats.bonusTotal > 0 && v.stats.bonusCollected >= v.stats.bonusTotal;
  if(t.type === 'timeUnder') return v.elapsed <= t.value;
  if(t.type === 'noDamage') return s.dmgTaken <= 0;
  if(t.type === 'noWaveHit') return s.waveHits <= 0;
  if(t.type === 'structHp'){ const st = v.struct; return !!(st && !st.dead && st.hp / st.maxHp >= (t.value || 0.8)); }
  if(t.type === 'npcHpAbove'){
    if(v.escort && !v.escort.dead) return v.escort.hp / v.escort.maxHp >= (t.value || 0.85);
    if(v.npcs.length){ return v.npcs.every(n => !n.dead && n.hp / n.maxHp >= (t.value || 0.9)); }
    return false;
  }
  if(t.type === 'kills') return G.kills >= (t.value || 0);
  if(t.type === 'noHit') return s.dmgTaken <= 0;
  return false;
}
function v45GrantLine(res, txt){ res.rewards.push(txt); }
function v45AddTitle(prof, title, res){ if(!title) return; if(!prof.titles.includes(title)){ prof.titles.push(title); if(res) v45GrantLine(res, '称号「' + title + '」'); } }
function v45AddFrame(prof, f, res){ if(!f) return; if(!prof.frames.includes(f)){ prof.frames.push(f); if(res) v45GrantLine(res, V45_FRAME_NAMES[f] || ('头像框「' + f + '」')); } }
function v45AddAction(prof, a, res){ if(!a) return; if(!prof.actions.includes(a)){ prof.actions.push(a); if(res) v45GrantLine(res, V45_ACTION_NAMES[a] || ('动作「' + a + '」')); } }
function v45AddHint(prof, h, res){ if(!h) return; if(!prof.hints.includes(h)){ prof.hints.push(h); if(res) v45GrantLine(res, '隐藏线索：' + h); } }
function v45GrantReward(prof, rw, res, opts){
  rw = rw || {}; opts = opts || {};
  const goldMul = opts.goldMul || 1;
  if(rw.gold){ const g = Math.round(rw.gold * goldMul); PROF.gold = (PROF.gold || 0) + g; v45GrantLine(res, '金币 +' + g); }
  if(rw.mastery){ prof.mastery = (prof.mastery || 0) + rw.mastery; v45GrantLine(res, '熟练度 +' + rw.mastery); }
  if(rw.skinShard){ prof.skinShards = (prof.skinShards || 0) + rw.skinShard; v45GrantLine(res, '皮肤碎片 +' + rw.skinShard); }
  if(rw.storyFrag){ prof.storyFrags = (prof.storyFrags || 0) + rw.storyFrag; v45GrantLine(res, '隐藏剧情碎片 +' + rw.storyFrag); }
  if(rw.codex && V45_CODEX_NAMES[rw.codex] && !prof.codex[rw.codex]){ prof.codex[rw.codex] = 1; v45GrantLine(res, '图鉴解锁：' + V45_CODEX_NAMES[rw.codex]); }
  if(rw.medal){ if(!prof.medals.includes(rw.medal)){ prof.medals.push(rw.medal); const c = v45ChapterById(rw.medal); v45GrantLine(res, '章节勋章「' + (c ? c.name : ('第' + rw.medal + '章')) + '」'); } }
  if(rw.contract){ if(!prof.contracts.includes(rw.contract)){ prof.contracts.push(rw.contract); const c = v45ChapterById(rw.contract); v45GrantLine(res, '特殊合同「' + (c ? c.name : ('第' + rw.contract + '章')) + '」 ' + prof.contracts.length + '/5'); } }
  if(rw.title) v45AddTitle(prof, rw.title, res);
  if(rw.frame) v45AddFrame(prof, rw.frame, res);
  if(rw.action) v45AddAction(prof, rw.action, res);
  if(rw.hint) v45AddHint(prof, rw.hint, res);
}
function v45CheckMeta(prof, res){
  if((prof.medals || []).length >= 5){ if(!prof.titles.includes('公司合伙人')){ prof.titles.push('公司合伙人'); v45GrantLine(res, '称号「公司合伙人」'); } }
  if(prof.endingSeen && V45_MAIN_LIST.every(id => prof.stages[id] && prof.stages[id].cleared) && V45_HIDDEN_LIST.every(id => prof.stages[id] && prof.stages[id].cleared)){
    if(!prof.titles.includes('V4.5 全通关')){ prof.titles.push('V4.5 全通关'); v45GrantLine(res, '称号「V4.5 全通关」'); }
  }
}
function v45FinishStage(won, reason){
  const v = G && G.v45; if(!v || v.finished) return;
  v.finished = true; v.won = !!won; v.reason = reason || '';
  const res = { kind: v.mode, stageId:v.stageId, name:v.cfg.name, win:!!won, reason:reason || '', stars:0, starDetail:[], rewards:[], newUnlocks:[], newChapters:[],
    firstClear:false, stats:Object.assign({}, v.stats), elapsed:v.elapsed, timeSec:Math.max(1, Math.round(v.elapsed || 0)), kills:G.kills, gold:G.gold, objectives:v.objectives.map(o => ({ type:o.type, key:o.key, label:o.label, done:!!o.done, text:v45ObjText(o), count:o._countTotal || o.count || 1 })),
    routeId:v.routeId, modifier:v.modifier, modDef:v.modDef, hidden:!!v.cfg.hidden, chapterId:v.chapterId, isBoss:!!v.cfg.isBoss, ending:false, elevator:null, unlockHint:'' };
  const prof = v45Profile();
  const beforeUnlocked = v45UnlockedMap(prof);
  const rec = v45StageRec(v.stageId, true);
  rec.plays = (rec.plays || 0) + 1;
  if(won){
    const s2 = v45EvalStar2(v), s3raw = v45EvalStar3(v), s3 = s2 && s3raw;
    const stars = 1 + (s2 ? 1 : 0) + (s3 ? 1 : 0);
    res.stars = stars;
    res.starDetail = [
      { label:'完成主任务', ok:true, text:'完成主任务' },
      { label:v.cfg.star2Text || '不死亡完成', ok:!!s2, text:v.cfg.star2Text || '不死亡完成' },
      { label:v.cfg.star3Text || '完成额外挑战', ok:!!s3raw, text:v.cfg.star3Text || '完成额外挑战' }
    ];
    rec.firstAt = rec.firstAt || Date.now();
    if(v.stats.deaths === 0 && !G.usedSave && !G.player.revived){
      prof.noDeathStreak = (prof.noDeathStreak || 0) + 1;
      if(!prof.streakStages.includes(v.stageId)) prof.streakStages.push(v.stageId);
    } else {
      prof.noDeathStreak = 0;
    }
    // 章节无伤标记（不计隐藏）
    if(!v.hidden && v.chapterId === 4 && v.stats.dmgTaken <= 0){ prof.chapterNoDamage4[v.stageId] = true; }
    if(v.stageId === '3-3' && v.objectives.some(o => o.type === 'rescue' && o.done)){ prof.duckSaved = Math.max(prof.duckSaved || 0, 3); }
    if(v.cfg.ending){ prof.endingSeen = true; res.ending = true; }
    // 首通奖励
    if(!rec.cleared){
      rec.cleared = true;
      res.firstClear = true;
      const route = V45_ROUTES[v.routeId] || V45_ROUTES.safe;
      v45GrantReward(prof, v.cfg.rewards.first, res, { goldMul: route.goldMul });
      // 本局掉落金币折算（50%，上限 120，受路线倍率）
      const dropGain = Math.min(120, Math.round((G.gold || 0) * 0.5 * (route.goldMul || 1) * (v.routeId === 'danger' ? 1.2 : 1)));
      if(dropGain > 0){ PROF.gold = (PROF.gold || 0) + dropGain; v45GrantLine(res, '关卡掉落金币 +' + dropGain); }
      // extra bonus supply from route
      if(v.routeId === 'reward' && v.cfg.rewards.first.skinShard) { /* 奖励路线碎片图鉴加成体现在 3 星皮肤碎片 */ }
    } else {
      // 重复通关小额金币，每日上限 60
      const today = v45Today();
      if(!prof.dailyRepeat || prof.dailyRepeat.date !== today) prof.dailyRepeat = { date: today, gold: 0 };
      const maxDaily = 60;
      const base = (v.cfg.rewards.repeat && v.cfg.rewards.repeat.gold) || 6;
      const can = Math.max(0, maxDaily - (prof.dailyRepeat.gold || 0));
      const g = Math.min(base, can);
      if(g > 0){ PROF.gold = (PROF.gold || 0) + g; prof.dailyRepeat.gold = (prof.dailyRepeat.gold || 0) + g; v45GrantLine(res, '重复通关金币 +' + g + '（今日重复 ' + prof.dailyRepeat.gold + '/' + maxDaily + '）'); }
      const mastery = (v.cfg.rewards.repeat && v.cfg.rewards.repeat.mastery) || 1;
      prof.mastery = (prof.mastery || 0) + mastery; v45GrantLine(res, '熟练度 +' + mastery);
      if(g <= 0) v45GrantLine(res, '今日重复金币已达上限（60）');
    }
    // 三星一次性奖励
    if(stars >= 3 && !rec.star3){
      rec.star3 = true;
      const s3rw = Object.assign({}, v.cfg.rewards.star3 || {});
      if(v.routeId === 'reward' && (s3rw.skinShard || v.cfg.rewards.first.skinShard) && v.route.fragBonus){ /* route bonus */ }
      if(v.routeId === 'reward' && (s3rw.skinShard || 0) === 0 && v.route.fragBonus){ s3rw.skinShard = v.route.fragBonus; }
      v45GrantReward(prof, s3rw, res, { goldMul: 1 });
    }
    if(stars >= 3) rec.threeStar = true;
    rec.stars = Math.max(rec.stars || 0, stars);
    rec.cleared = true;
    if(!rec.bestTime || v.elapsed < rec.bestTime) rec.bestTime = Math.round(v.elapsed);
    // 章节 BOSS 首通电梯动画
    if(rec.firstClear && v.cfg.isBoss && !v.cfg.hidden && v.chapterId >= 1){
      const nextCh = v45ChapterById(v.chapterId + 1);
      if(nextCh) res.elevator = { from:v.chapterId, to:v.chapterId + 1, fromName:v45ChapterById(v.chapterId).name, toName:nextCh.name, preview:nextCh.preview };
      else if(v.chapterId === 5) res.ending = true;
    }
    // 永久路线选择记忆
    prof.routes[v.hidden ? 'h' : v.chapterId] = v.routeId;
  } else {
    prof.noDeathStreak = 0;
    res.starDetail = [{ label:'任务失败原因', ok:false, text:reason || '未完成' }];
  }
  // 新解锁清单
  const afterUnlocked = v45UnlockedMap(prof);
  for(const id of V45_ALL_LIST){ if(afterUnlocked[id] && !beforeUnlocked[id]) res.newUnlocks.push(id); }
  const curChMax = v.hidden ? 0 : v.chapterId;
  for(const c of V45_CHAPTERS){ if(c.id <= 5 && v45StageCleared(v45ChapterStages(c.id)[0], prof) && !v.hidden && v.chapterId === c.id - 1 && rec.cleared){ /* handled by unlock */ } }
  if(won && v.cfg.isBoss && !v.cfg.hidden && rec.firstClear && v.chapterId < 5){ const nxt = v45ChapterStages(v.chapterId + 1)[0]; if(nxt && res.newUnlocks.indexOf(nxt) < 0) res.newUnlocks.push(nxt); }
  v45CheckMeta(prof, res);
  if(v.cfg.hidden && rec.firstClear && v.cfg.unlockKey){ rec.cleared = true; }
  rec.lastResult = { win:!!won, stars:res.stars, at:Date.now(), reason:reason || '' };
  v.result = res;
  try{ saveProf(); }catch(e){}
  // 清理战场临时状态（保留结算需要的 v.result / 配置）
  v45CleanupField(v);
  MODE = won ? 'win' : 'over';
  try{ sfx(won ? 'win' : 'over'); }catch(e){}
  return res;
}
function v45CleanupField(v){
  try{
    if(G){
      G.enemies = []; G.eprojs = []; G.projs = []; G.bombs = []; G.hazards = []; G.keyfalls = []; G.sonars = [];
      G.banners = []; G.centers = []; G.chests = []; G.items = []; G.heals = []; G.coinDrops = []; G.bondZones = []; G.takeouts = [];
      G.boss = null; G.bossFalling = null; G.bossIntro = null; G.freezeAll = false; G.event = null; G.pendingLv = 0; G.choices = null;
      for(const w of G.player.weapons) w.disabledT = 0;
    }
    const v = G.v45; if(v){ v.pulses = []; v.beams = []; v.boomQueue = []; v.pickups = []; v.powerZones = []; v.wave = null; v.mobs = []; v.escort = null; }
    if(typeof v45OnStageCleanup === 'function') v45OnStageCleanup(v);
  }catch(e){}
}
function v45OnPlayerDie(){
  const v = G && G.v45; if(!v || v.finished) return;
  v.stats.deaths = (v.stats.deaths || 0) + 1;
  const p = G.player; p.hp = 0; p.deadAnim = true; p.deadFrame = 3; p.victoryAnim = false;
  try{ ensureCharAction(G.charId || 'worker', 'death'); }catch(e){}
  G.combo = 0; G.frenzy = false; G.hazards = []; G.keyfalls = [];
  v45Fail('你倒下了');
}
function v45OnEnemyKilled(e){
  const v = G && G.v45; if(!v || v.finished || !e) return;
  const baseType = e.v45BaseType || e.type;
  const isBoss = !!e.boss;
  if(e.elite && !isBoss) v.stats.elitesKilled = (v.stats.elitesKilled || 0) + 1;
  // 击杀类目标
  for(const o of v.objectives){
    if(o.type === 'kill'){
      if(o.filter){ if(baseType === o.filter || e.type === o.filter || e.v45Tag === o.filter) v45ObjAdd(v, o.key, 1); }
      else if(o.filterTag === 'director'){ if(e.v45Tag === 'director') v45ObjAdd(v, o.key, 1); }
      else v45ObjAdd(v, o.key, 1);
    }
    if(o.type === 'collect' && o.dropEvery && o.dropFilter){
      if(baseType === o.dropFilter || e.type === o.dropFilter){
        o._dropCounter = (o._dropCounter || 0) + 1;
        if(o._dropCounter >= o.dropEvery && o._spawned < o.count){
          o._dropCounter -= o.dropEvery;
          v45SpawnPickup('item', e.x, e.y, { label:o.label, glyph:o.glyph || '牌', color:o.color || '#4D96FF', itemKind:o.itemKind || 'item', objKey:o.key });
          o._spawned++;
        }
      }
    }
    if(o.type === 'boss' && e.v45BossId && (o.bossId === e.v45BossId || (v.mode === 'rush' && o.key === 'rushboss'))){
      v45ObjAdd(v, o.key, 1);
    }
  }
  if(e.v45Tag === 'supervisor'){
    v45Say('KPI 监工被击败！', '#FFD23F', 1.4);
  }
  // 异变：死亡爆炸
  if(v.modifier === 'deathBoom' && !isBoss && !e.v45BoomQueued){
    e.v45BoomQueued = true;
    v.boomQueue.push({ x:e.x, y:e.y, t:0.48, dur:0.48, r:82, dmg:18, done:false });
  }
  if(v.mode === 'dungeon' && v.dungeon){ v.dungeon.kills = (v.dungeon.kills || 0) + 1; }
  if(v.mode === 'rush' && v.rush){ v.rush.kills = (v.rush.kills || 0) + 1; }
  if(isBoss && v.v45BossKilledHook){ /* reserved */ }
}
function v45DamageStructure(dmg, srcX, srcY){
  const v = G && G.v45; const s = v && v.struct; if(!v || !s || s.dead || v.finished) return;
  s.hp -= dmg; s.flash = 0.18; if(v.stats) v.stats.dmgToStruct += dmg;
  if(s.hp <= 0){
    s.hp = 0; s.dead = true;
    try{ pushRing({ x:s.x, y:s.y, r:0, max:220, life:0.6, dur:0.6, color:'#FF3B30', lw:14 }); burst(s.x, s.y, '#FF3B30', 30, 32); shake(18); sfx('boom'); }catch(e){}
    v45Fail(s.name + '被摧毁');
  }
}
function v45DamageNpc(n, dmg){
  const v = G && G.v45; if(!v || !n || n.rescued || n.dead || v.finished) return;
  n.hp -= dmg; n.flash = 0.18;
  if(n.hp <= 0){
    n.hp = 0; n.dead = true;
    try{ pushRing({ x:n.x, y:n.y, r:0, max:150, life:0.5, dur:0.5, color:'#FF3B30', lw:10 }); burst(n.x, n.y, '#FF3B30', 18, 22); sfx('over'); }catch(e){}
    v45Fail(n.name + '倒下了');
  }
}
function v45DamageEscort(dmg){
  const v = G && G.v45; const n = v && v.escort; if(!v || !n || n.arrived || n.dead || v.finished) return;
  n.hp -= dmg; n.flash = 0.18;
  if(n.hp <= 0){ n.hp = 0; n.dead = true; v45Fail(n.name + '倒下了'); }
}

/* ---------- 主循环补充：机关、脉冲、光束、异变、炸弹 ---------- */
function v45UpdateBossEffects(dt){
  const v = G.v45, p = G.player;
  if(!v || v.finished) return;
  // 扩散脉冲（会议桌 / BOSS）
  for(let i=v.pulses.length-1; i>=0; i--){
    const q = v.pulses[i]; if(!q) continue;
    q.r += (q.speed || 300) * dt;
    if(!q.hit && p.inv <= 0){
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      const th = q.thickness || 28;
      if(Math.abs(d - q.r) <= th + p.r * 0.4){ q.hit = true; hurtPlayer(q.dmg); if(v.finished) return; }
    }
    if(q.r >= q.maxR) v.pulses.splice(i, 1);
  }
  // 延迟爆炸
  for(let i=v.boomQueue.length-1; i>=0; i--){
    const b = v.boomQueue[i]; if(!b) continue;
    b.t -= dt;
    if(b.t <= 0){
      if(!b.done){
        b.done = true;
        try{ pushRing({ x:b.x, y:b.y, r:0, max:b.r, life:0.35, dur:0.35, color:'#FF3B30', lw:8 }); burst(b.x, b.y, '#FF3B30', 16, b.r * 0.3); shake(6); sfx('boom'); }catch(e){}
        if(dist2(p.x, p.y, b.x, b.y) < (b.r + p.r * 0.5) * (b.r + p.r * 0.5)){ hurtPlayer(b.dmg); if(v.finished) return; }
      }
      v.boomQueue.splice(i, 1);
    }
  }
  // 网络电流束
  for(let i=v.beams.length-1; i>=0; i--){
    const b = v.beams[i]; if(!b) continue;
    b.t += dt;
    const total = b.warn + b.active + 0.08;
    if(!b.hit && b.t >= b.warn && b.t < b.warn + b.active){
      if(v45PointSegDist(p.x, p.y, b.x1, b.y1, b.x2, b.y2) <= b.width + p.r * 0.5){
        b.hit = true; hurtPlayer(b.dmg); if(v.finished) return;
      }
    }
    if(b.t >= total) v.beams.splice(i, 1);
  }
  // 危险地带：断电区域
  for(let i=v.powerZones.length-1; i>=0; i--){
    const z = v.powerZones[i]; if(!z) continue;
    z.t += dt; z.tick -= dt;
    if(z.tick <= 0){
      z.tick = 1.0;
      if(dist2(p.x, p.y, z.x, z.y) < (z.r + p.r * 0.3) * (z.r + p.r * 0.3)){ p.slowT = Math.max(p.slowT || 0, 0.7); hurtPlayer(7); if(v.finished) return; }
    }
    if(z.t >= z.dur) v.powerZones.splice(i, 1);
  }
}
function v45PointSegDist(px, py, x1, y1, x2, y2){
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / l2; t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}
function v45AddBeam(x1, y1, x2, y2, opt){
  const v = G && G.v45; if(!v || v.beams.length > 8) return;
  opt = opt || {};
  v.beams.push({ x1, y1, x2, y2, t:0, warn:opt.warn || 0.8, active:opt.active || 0.45, width:opt.width || 24, dmg:opt.dmg || 16, color:opt.color || '#22D3EE', hit:false, label:opt.label || '' });
}
function v45AimBeamFrom(bx, by, px, py, opt){
  // 从 BOSS/点 指向玩家当前位置（预警线固定方向/终点）
  const dx = px - bx, dy = py - by, d = Math.hypot(dx, dy) || 1;
  const len = Math.min(900, d + 260);
  v45AddBeam(bx, by, bx + dx / d * len, by + dy / d * len, opt);
}
function v45InPowerZone(x, y){
  const v = G && G.v45; if(!v) return false;
  for(const z of v.powerZones){ if(dist2(x, y, z.x, z.y) < z.r * z.r) return true; }
  return false;
}
function v45UpdateMechanics(dt){
  const v = G.v45, p = G.player, fac = v.cfg.facilities || []; if(v.finished) return;
  // 流水线
  for(const cv of v.conveyors){
    for(const e of G.enemies){
      if(e.dead || e.boss) continue;
      if(Math.abs(e.y - cv.y) < cv.h * 0.5) e.x += cv.dir * cv.speed * 0.5 * dt;
    }
    if(Math.abs(p.y - cv.y) < cv.h * 0.5){ p.x += cv.dir * cv.speed * 2.1 * dt; }
  }
  // 危险电路
  if(v.circuits.length){
    v.circuitT -= dt;
    if(v.circuitT <= 0){
      v.circuitT = 3.1;
      const zs = v.circuits.filter(z => dist2(z.x, z.y, p.x, p.y) > 90 * 90);
      const z = zs[Math.floor(Math.random() * zs.length)] || v.circuits[Math.floor(Math.random() * v.circuits.length)];
      try{ spawnHazard({ x:z.x, y:z.y, r:z.r + 18, t:0, dur:0.95, dmg:14, color:'#FFD23F' }); sfx('warn'); }catch(e){}
    }
  }
  // 地狱过载服务器范围脉冲
  if(v.hellServer){
    const s = v.hellServer; s.t -= dt;
    if(s.t <= 0){
      s.t = s.cd;
      try{ spawnHazard({ x:s.x, y:s.y, r:s.r, t:0, dur:1.15, dmg:16, color:'#FF6B35' }); sfx('warn'); }catch(e){}
    }
  }
  // 日光灼烧区
  if(fac.includes('sunZone')){
    v.sunT -= dt;
    if(v.sunT <= 0){
      v.sunT = 5.2;
      for(let i=0;i<2;i++){
        const a = Math.random() * 6.283, rd = rnd(80, 230);
        let x = p.x + Math.cos(a) * rd, y = p.y + Math.sin(a) * rd;
        if(v.arena){ x = clamp(x, v.arena.x + 60, v.arena.x + v.arena.w - 60); y = clamp(y, v.arena.y + 60, v.arena.y + v.arena.h - 60); }
        try{ spawnHazard({ x, y, r:92, t:0, dur:1.25, dmg:14, color:'#FF9F1C' }); }catch(e){}
      }
      try{ sfx('warn'); }catch(e){}
    }
  }
  // 乱码区
  if(fac.includes('glitch')){
    v.glitchT -= dt;
    if(v.glitchT <= 0){
      v.glitchT = 8.5;
      const a = Math.random() * 6.283, rd = rnd(70, 250);
      let x = p.x + Math.cos(a) * rd, y = p.y + Math.sin(a) * rd;
      if(v.arena){ x = clamp(x, v.arena.x + 70, v.arena.x + v.arena.w - 70); y = clamp(y, v.arena.y + 70, v.arena.y + v.arena.h - 70); }
      v.glitchZones.push({ x, y, r:88, glyph:['#','?','%','@','&'][Math.floor(Math.random() * 5)] });
      if(v.glitchZones.length > 7) v.glitchZones.shift();
    }
    for(const z of v.glitchZones){
      if(dist2(p.x, p.y, z.x, z.y) < z.r * z.r){
        p.slowT = Math.max(p.slowT || 0, 0.22);
      }
    }
  }
  // 网络电流束
  if(fac.includes('current')){
    v.currentT -= dt;
    if(v.currentT <= 0){
      v.currentT = 4.9;
      const a = Math.random() * 6.283, rd = rnd(60, 170);
      const tx = p.x + rnd(-40, 40), ty = p.y + rnd(-40, 40);
      let sx = p.x + Math.cos(a) * 420, sy = p.y + Math.sin(a) * 420;
      if(v.arena){ sx = clamp(sx, v.arena.x + 20, v.arena.x + v.arena.w - 20); sy = clamp(sy, v.arena.y + 20, v.arena.y + v.arena.h - 20); }
      v45AddBeam(sx, sy, tx, ty, { warn:0.85, active:0.45, width:24, dmg:16, color:'#22D3EE', label:'网络电流' });
      try{ sfx('warn'); }catch(e){}
    }
  }
  // 断电区域
  if(fac.includes('powerOut')){
    v.powerT -= dt;
    if(v.powerT <= 0){
      v.powerT = 6.8;
      const a = Math.random() * 6.283, rd = rnd(60, 250);
      let x = Math.cos(a) * rd, y = Math.sin(a) * rd;
      if(v.arena){ x = clamp(x, v.arena.x + 100, v.arena.x + v.arena.w - 100); y = clamp(y, v.arena.y + 100, v.arena.y + v.arena.h - 100); }
      v.powerZones.push({ x, y, r:122, t:0, dur:4.4, tick:0.2 });
      if(v.powerZones.length > 3) v.powerZones.shift();
      v45Say('断电区域出现！设施暂时失效', '#A855F7', 1.35); try{ sfx('warn'); }catch(e){}
    }
  }
  // 遮阳伞 / 海浪
  if(v.wave){
    const w = v.wave;
    if(w.state === 'idle'){
      w.nextT -= dt;
      if(w.nextT <= 0){
        w.state = 'warn'; w.t = 0; w.hit = false; w.waveId++; w.count++;
        w.x = p.x - 620;
        v45Say('海浪预警！快躲进遮阳伞安全区！', '#0EA5E9', 1.8);
        try{ sfx('warn'); }catch(e){}
      }
    } else if(w.state === 'warn'){
      w.t += dt;
      if(w.t >= w.warnDur){ w.state = 'active'; w.t = 0; }
    } else if(w.state === 'active'){
      w.t += dt;
      w.x += w.speed * dt;
      const half = 74;
      if(Math.abs(p.x - w.x) <= half + p.r && !v45InSafeZone(p.x, p.y)){
        if(p.inv <= 0 && !w.hit){
          w.hit = true; v.stats.waveHits++;
          hurtPlayer(16);
          p.x += 85; p.slowT = Math.max(p.slowT || 0, 0.8);
          v45Say('被海浪拍飞！', '#0EA5E9', 1.1);
        }
      } else if(v45InSafeZone(p.x, p.y) && Math.abs(p.x - w.x) <= half + p.r && !w.safePop){
        w.safePop = true; v45Say('遮阳伞安全区：安全！', '#22C55E', 0.9);
      }
      // 强击退 + 伤害敌人
      for(const e of G.enemies){
        if(e.dead) continue;
        if(Math.abs(e.x - w.x) <= half + e.r){
          e.kx += 1900 * dt; e.v45WaveHit = w.waveId;
          if(!e._v45WaveDmg || e._v45WaveDmg !== w.waveId){
            e._v45WaveDmg = w.waveId;
            try{ damageEnemy(e, e.boss ? 60 : 36, w.x, e.y, 900, { weapon:'wave', hitColor:'#0EA5E9' }); }catch(e2){}
          }
        }
      }
      if(w.x > p.x + 660 || w.t >= w.activeDur){
        w.state = 'idle'; w.nextT = w.interval; w.t = 0; w.safePop = false;
      }
    }
  }
  // 会议室桌子脉冲
  if(v.table){
    v.tableT -= dt;
    if(v.tableT <= 0){
      v.tableT = 6.4;
      const tb = v.table;
      v.pulses.push({ x:tb.x, y:tb.y, r:tb.r, maxR:580, speed:300, dmg:16, thickness:30, hit:false, color:'#FFD23F', label:'会议冲击' });
      try{ pushRing({ x:tb.x, y:tb.y, r:0, max:tb.r, life:0.35, dur:0.35, color:'#FFD23F', lw:8 }); sfx('warn'); }catch(e){}
    }
  }
  // 消耗型互动设施 & 炮台
  for(const m of v.mechs){
    m.t += dt;
    if(m.type === 'coffee' || m.type === 'vending' || m.type === 'stall'){
      if(m.used) continue;
      const off = v45InPowerZone(m.x, m.y);
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if(!off && d < m.r + 36){
        m.useT += dt;
        if(m.useT >= 0.4){
          m.used = true; m.useT = 0;
          if(m.type === 'coffee'){ p.atkBuffT = Math.max(p.atkBuffT || 0, 10); v45Say('加班咖啡：攻速 +40% 持续 10 秒', '#B45309', 1.3); }
          else if(m.type === 'vending'){ v45HealPlayer(0.3, '自动售货机'); }
          else { v45HealPlayer(0.35, '冰饮摊'); p.atkBuffT = Math.max(p.atkBuffT || 0, 4); }
          try{ pushRing({ x:m.x, y:m.y, r:0, max:130, life:0.4, dur:0.4, color:m.color, lw:8 }); burst(m.x, m.y, m.color, 12, 18); sfx('pick'); }catch(e){}
        }
      } else m.useT = Math.max(0, m.useT - dt * 1.5);
    } else if(m.type === 'cannon' || m.type === 'turret'){
      if(v45InPowerZone(m.x, m.y)){ m.off = true; continue; }
      m.off = false;
      m.shootT -= dt;
      if(m.shootT <= 0 && dist2(p.x, p.y, m.x, m.y) < 980 * 980){
        m.shootT = m.type === 'cannon' ? 3.2 : 3.0;
        const base = Math.atan2(p.y - m.y, p.x - m.x);
        const n = m.type === 'cannon' ? 2 : 1;
        for(let i=0;i<n;i++){
          const a = base + (i - (n - 1) / 2) * 0.2 + rnd(-0.06, 0.06);
          try{ spawnEProj({ x:m.x, y:m.y, vx:Math.cos(a) * 200, vy:Math.sin(a) * 200, r:11, dmg: m.type === 'cannon' ? 12 : 10, glyph:'件', color: m.type === 'cannon' ? '#B45309' : '#FFD23F', life:4.4, rot:rnd(0,6.28), vr:rnd(-6,6), dead:false }); }catch(e){}
        }
      }
    }
  }
  // 异变：文件雨 / 危险地带
  if(v.modifier === 'fileRain'){
    v.fileRainT -= dt;
    if(v.fileRainT <= 0){
      v.fileRainT = 2.5;
      for(let i=0;i<2;i++){
        let x = p.x + rnd(-150, 150), y = p.y + rnd(-150, 150);
        if(v.arena){ x = clamp(x, v.arena.x + 40, v.arena.x + v.arena.w - 40); y = clamp(y, v.arena.y + 40, v.arena.y + v.arena.h - 40); }
        try{ spawnHazard({ x, y, r:70, t:0, dur:1.05, dmg:12, color:'#B45309' }); }catch(e){}
      }
    }
  }
  if(v.modifier === 'dangerZones'){
    v.dangerZoneT -= dt;
    if(v.dangerZoneT <= 0){
      v.dangerZoneT = 4.7;
      const a = Math.random() * 6.283, rd = rnd(90, 250);
      let x = p.x + Math.cos(a) * rd, y = p.y + Math.sin(a) * rd;
      if(v.arena){ x = clamp(x, v.arena.x + 70, v.arena.x + v.arena.w - 70); y = clamp(y, v.arena.y + 70, v.arena.y + v.arena.h - 70); }
      try{ spawnHazard({ x, y, r:86, t:0, dur:1.5, dmg:14, color:'#E63946' }); }catch(e){}
    }
  }
  v45ClampPlayer(dt);
}