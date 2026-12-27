/* ============================================================
 * V4.5.0 剧情闯关 · 运行时（连战 / 秘境 / 结算 / 覆盖层 / 交互 / 测试 API）
 * ============================================================ */

/* ---------- 常量 ---------- */
V45_MODIFIERS.calm = { id:'calm', name:'标准规则', glyph:'·', color:'#94A3B8', tip:'无额外异变', fresh:false };
const V45_DUNGEON_AFFIX = {
  berserk: { id:'berserk', name:'狂暴', glyph:'怒', color:'#FF3B30', desc:'敌人伤害 +25%', dmgMul:1.25 },
  swift: { id:'swift', name:'疾行', glyph:'风', color:'#22D3EE', desc:'敌人移速 +35%', spMul:1.35 },
  tough: { id:'tough', name:'硬化', glyph:'盾', color:'#60A5FA', desc:'敌人生命 +35%', hpMul:1.35 },
  eliteUp: { id:'eliteUp', name:'精英强化', glyph:'精', color:'#A855F7', desc:'精英生命与伤害提升', hpMul:1.15, eliteHpMul:1.5, eliteDmgMul:1.25 },
  fileRain: { id:'fileRain', name:'文件雨', glyph:'雨', color:'#FFD23F', desc:'场地周期降下文件雨', modifier:'fileRain' }
};
const V45_DUNGEON_AFFIX_LIST = Object.keys(V45_DUNGEON_AFFIX);
const V45_FAC_BY_THEME = { office:['conveyor'], hell:['circuit'], beach:['sunZone'], cyber:['glitch'], board:['table'] };
const V45_ROOM_TYPE_GLYPH = { battle:'战', elite:'精', boss:'王', treasure:'宝', event:'?', shop:'商' };
const V45_ROOM_TYPE_NAME = { battle:'战斗房', elite:'精英房', boss:'BOSS 房', treasure:'宝箱房', event:'奇遇房', shop:'补给商店' };
const V45_BADGE_RUSH = { id:'rush3', name:'连战三连破', desc:'单次 BOSS 连战击破 3 位 BOSS' };
const V45_BADGE_DUNGEON = { id:'dungeon4', name:'秘境探险家', desc:'通关一次 4 间随机秘境' };

/* ---------- 通用小工具 ---------- */
function v45Clone(o){ try{ return JSON.parse(JSON.stringify(o)); }catch(e){ return null; } }
function v45SeedRng(seed){
  let h = 2166136261 >>> 0;
  const str = String(seed);
  for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function v45Shuffle(arr, rng){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){ const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function v45WrapLines(text, maxW, fs, weight){
  ctx.save(); ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
  const raw = String(text || ''); const lines = [];
  let line = '';
  for(const ch of raw){
    if(ch === '\n'){ lines.push(line); line = ''; continue; }
    const test = line + ch;
    if(ctx.measureText(test).width > maxW && line){ lines.push(line); line = ch; } else line = test;
  }
  if(line) lines.push(line);
  ctx.restore();
  return lines.length ? lines : [''];
}

/* ---------- 快照：武器 / 被动 / 属性 ---------- */
function v45SnapshotBuild(){
  const p = G && G.player; if(!p) return null;
  return {
    level: p.level, xp: p.xp, xpNeed: p.xpNeed,
    hp: Math.round(p.hp), maxHp: p.maxHp,
    weapons: v45Clone(p.weapons) || [],
    passives: v45Clone(p.passives) || {},
    gold: G.gold || 0, kills: G.kills || 0, dmgTaken: G.dmgTaken || 0,
    r: p.r, speed: p.speed, speedMul: p.speedMul, dmgMul: p.dmgMul, cdMul: p.cdMul,
    crit: p.crit, areaMul: p.areaMul, durMul: p.durMul, magnet: p.magnet, autoPick: p.autoPick
  };
}
function v45ApplyBuild(s){
  if(!s || !G || !G.player) return;
  const p = G.player;
  if(s.level) p.level = s.level;
  if(s.xp !== undefined) p.xp = s.xp;
  if(s.xpNeed) p.xpNeed = s.xpNeed;
  if(s.weapons && s.weapons.length){ p.weapons = v45Clone(s.weapons); }
  if(s.passives){ p.passives = v45Clone(s.passives); }
  if(s.maxHp){ p.maxHp = s.maxHp; }
  if(s.r){ p.r = s.r; }
  if(s.speed){ p.speed = s.speed; }
  for(const k of ['speedMul','dmgMul','cdMul','crit','areaMul','durMul','magnet','autoPick']){
    if(s[k] !== undefined) p[k] = s[k];
  }
  p.hp = clamp(s.hp !== undefined ? s.hp : p.maxHp, 1, p.maxHp);
  if(s.gold !== undefined) G.gold = s.gold;
  if(s.kills !== undefined) G.kills = s.kills;
  if(s.dmgTaken !== undefined) G.dmgTaken = s.dmgTaken;
  G.pendingLv = 0; G.choices = null;
}
function v45MakeObjectivesFor(cfg){
  const arr = [];
  for(const o of (cfg.objectives || [])){
    let total = o.count || 1;
    if(o.type === 'rescue') total = (o.npcs && o.npcs.length) ? o.npcs.length : total;
    if(o.type === 'escort') total = 100;
    if(o.type === 'boss' || o.type === 'escape') total = 1;
    arr.push(Object.assign({}, o, { count:total, _countTotal:total, _total:total, _spawnedGoal:total, done:false, elapsed:0, _progress:0, _spawned:0, _dropCounter:0, _channeling:false }));
  }
  return arr;
}
function v45ResetField(v, cfg){
  v.cfg = cfg; v.stageId = null; v.hidden = false; v.isBossCfg = !!cfg.isBoss;
  v.objectives = v45MakeObjectivesFor(cfg);
  v.elapsed = 0; v.timeLeft = cfg.duration; v.wavesFired = {}; v.spawnAcc = 0;
  v.finished = false; v.won = false; v.reason = ''; v.result = null;
  v.objects = []; v.pickups = []; v.npcs = []; v.mechs = []; v.safeZones = [];
  v.pulses = []; v.beams = []; v.glitchZones = []; v.circuits = []; v.conveyors = [];
  v.powerZones = []; v.boomQueue = []; v.struct = null; v.escort = null; v.exits = [];
  v.wave = null; v.table = null; v.elevator = null; v.hellServer = null; v.arena = null;
  v.bossV45 = null; v.bossDef = null; v.bossPhase = 1;
  const prevStats = v.stats || {};
  v.stats = { deaths:0, dmgTaken:prevStats.dmgTaken || 0, waveHits:0, bonusCollected:0, bonusTotal:0, elitesSpawned:0, elitesKilled:prevStats.elitesKilled || 0, killsByTag:{}, dmgToObject:0, dmgToStruct:0, startAt: performance.now() };
  const g = G;
  g.enemies = []; g.projs = []; g.bombs = []; g.eprojs = []; g.gems = []; g.heals = [];
  g.chests = []; g.items = []; g.hazards = []; g.keyfalls = []; g.sonars = []; g.takeouts = [];
  g.coinDrops = []; g.banners = []; g.centers = []; g.texts = []; g.parts = []; g.rings = [];
  g.bondZones = []; g.boss = null; g.bossFalling = null; g.bossIntro = null;
  g.facilities = []; g.facTurrets = []; g.skillFxList = []; g.bondFx = []; g.evoQueue = []; g.evoShow = null;
  g.chestReward = null; g.chestFx = null; g.dailyShow = null; g.achShow = null; g.rageT = 0; g.frenzy = false;
  g.freezeAll = false; g.pendingLv = 0; g.choices = null; g.event = null; g.revivePending = null;
  g.t = 0; g.clock = 0; g.combo = 0; g.comboT = 0; g.hitFlash = 0;
  g.kills = g.kills || 0;
  g.forcedMap = cfg.mapTheme || 'office';
  MODE = 'playing'; keys = {}; joy.on = false;
  if(G.player){ G.player.x = 0; G.player.y = 0; G.player.inv = Math.max(G.player.inv || 0, 1.0); }
  if(G.cam){ G.cam.x = 0; G.cam.y = 0; }
  if(typeof v45ClampPlayer === 'function'){ try{ v45ClampPlayer(0.016); }catch(e){} }
}

/* ============================================================
 * BOSS 连战
 * ============================================================ */
/* ---------- BOSS 连战 ---------- */
function v45StripModifierBanner(){
  if(!G) return;
  try{ G.banners = (G.banners || []).filter(function(b){ return String(b.text || '').indexOf('本关异变') < 0; }); }catch(e){}
  try{ G.centers = (G.centers || []).filter(function(c){ return String(c.txt || '').indexOf('本关异变') < 0; }); }catch(e){}
}
function v45RushCfg(run, idx){
  const bossId = run.bosses[idx];
  const def = V45_BOSSES[bossId] || { name:'神秘 BOSS', glyph:'王', hp:1200 };
  const themes = ['office','hell','beach','cyber','board'];
  const theme = themes[(idx + (run.seed || '').length) % themes.length];
  const cfg = {
    stageId: '__rush_' + run.seed + '_' + idx, chapterId: 0, order: idx + 1, hidden: false,
    name: '连战 · ' + def.name, icon: def.glyph || '王', mapTheme: theme,
    desc: 'BOSS 连战第 ' + (idx + 1) + ' / 3 场：' + def.name,
    duration: 180, enemies: ['韭','卷'], spawnRate: 0.22, spawnPool: ['韭','卷'],
    spawnWaves: [], objectives: [{ type:'boss', key:'rushboss', label:'击败 ' + def.name, count:1, bossId: bossId }],
    facilities: [], bonus: null, isBoss: true, bossId: bossId,
    rewards: { first:{ gold:0, mastery:0 }, repeat:{ gold:0, mastery:0 }, star3:{} },
    star2: { type:'noDeath' }, star3: { type:'timeUnder', value:120 },
    playerStart: [0,0], modifiers: ['calm']
  };
  return v45Cfg(cfg);
}
function v45RushScaleBoss(v, idx){
  const b = v && v.bossV45; if(!b) return;
  const def = V45_BOSSES[v.rush.bosses[idx]]; const mul = [1, 1.18, 1.38][idx] || 1.38;
  b.maxHp = Math.round(def.hp * mul); b.hp = b.maxHp;
  if(b.v45Def) b.v45Def = Object.assign({}, b.v45Def, { hp: b.maxHp });
}
function v45RushSaveSnapshot(){
  const v = G && G.v45; if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
  const prof = v45Profile();
  prof.rushRun = {
    active: true, seed: v.rush.seed, bosses: v.rush.bosses.slice(), index: v.rush.index,
    startAt: v.rush.startAt, elapsed: Math.round(v.rush.elapsed || 0),
    kills: v.rush.kills || 0, killsTotal: G.kills || 0,
    build: v45SnapshotBuild(), hp: Math.round(G.player.hp), maxHp: G.player.maxHp,
    gold: G.gold || 0, savedAt: Date.now()
  };
  saveProf();
}
function v45StartBossRush(){
  const prof = v45Profile();
  if(prof.rushRun && prof.rushRun.active && prof.rushRun.bosses && prof.rushRun.index < prof.rushRun.bosses.length){
    return v45ResumeRush();
  }
  return v45StartBossRushNew();
}
function v45StartBossRushNew(){
  if(MODE !== 'menu' && MODE !== 'v45overlay' && MODE !== 'over' && MODE !== 'win') return false;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  const prof = v45Profile(); prof.rushRun = null;
  const seed = 'rush-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 99999).toString(36);
  V45_PENDING = { kind:'rush', seed: seed, newRun: true };
  startGame();
  return true;
}
function v45ResumeRush(){
  const prof = v45Profile();
  if(!prof.rushRun || !prof.rushRun.active || !prof.rushRun.bosses || !prof.rushRun.bosses.length) return false;
  if(MODE !== 'menu') return false;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  V45_PENDING = { kind:'rush', seed: prof.rushRun.seed, resume: true };
  startGame();
  return true;
}
function v45BeginRush(pending){
  const prof = v45Profile();
  let run = null;
  if(pending && pending.resume && prof.rushRun && prof.rushRun.active){
    const s = prof.rushRun;
    run = {
      seed: s.seed, bosses: s.bosses.slice(), index: Math.max(0, Math.min(s.bosses.length - 1, s.index || 0)),
      kills: s.kills || 0, startAt: s.startAt || Date.now(), elapsed: s.elapsed || 0, active: true, build: s.build || null
    };
  } else {
    const rng = v45SeedRng(pending && pending.seed ? pending.seed : ('rush-' + Date.now()));
    const pool = v45Shuffle(V45_MAIN_BOSS_IDS.slice(), rng).slice(0, 3);
    run = { seed: (pending && pending.seed) || ('rush-' + Date.now()), bosses: pool, index: 0, kills: 0, startAt: Date.now(), elapsed: 0, active: true, build: null };
  }
  const idx = Math.max(0, Math.min(run.bosses.length - 1, run.index));
  run.index = idx;
  const cfg = v45RushCfg(run, idx);
  V45_STAGES[cfg.stageId] = cfg;
  const ok = v45BeginStage({ stageId: cfg.stageId, route: 'safe', modifier: 'calm' });
  if(!ok || !G || !G.v45) return false;
  const v = G.v45;
  v.mode = 'rush'; v.rush = run; v.stageId = null; v.isBossCfg = true;
  v45StripModifierBanner();
  const p = G.player;
  if(pending && pending.resume && prof.rushRun){
    v45ApplyBuild(run.build || prof.rushRun.build);
    if(prof.rushRun.hp !== undefined) p.hp = clamp(prof.rushRun.hp, 1, p.maxHp);
    if(prof.rushRun.gold !== undefined) G.gold = prof.rushRun.gold;
    if(prof.rushRun.killsTotal !== undefined) G.kills = prof.rushRun.killsTotal;
  } else {
    p.hp = p.maxHp; G.gold = 0; G.kills = 0;
  }
  v45RushScaleBoss(v, idx);
  v45RushSaveSnapshot();
  return true;
}
function v45RushLoadNext(v, idx){
  const run = v.rush; if(!run) return;
  run.index = idx;
  const cfg = v45RushCfg(run, idx);
  V45_STAGES[cfg.stageId] = cfg;
  v45ResetField(v, cfg);
  v.mode = 'rush'; v.rush = run; v.stageId = null; v.isBossCfg = true;
  v.modifier = 'calm'; v.modDef = V45_MODIFIERS.calm;
  v45InitObjectsAndObjectives(v, cfg, null);
  v45FixObjectiveTotals(v);
  v45InitMechanics(v, cfg, 'safe');
  v45RushScaleBoss(v, idx);
  const p = G.player; p.hp = Math.min(p.maxHp, Math.max(1, p.hp)); p.inv = Math.max(p.inv || 0, 1.0);
  V45_UI.overlay = null;
  MODE = 'playing';
  v45RushSaveSnapshot();
  const def = V45_BOSSES[run.bosses[idx]];
  try{ v45Banner('连战第 ' + (idx + 1) + ' / 3 场：' + (def ? def.name : 'BOSS')); }catch(e){}
}
function v45RushAdvance(){
  const v = G && G.v45;
  if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
  V45_UI.overlay = null;
  v45RushLoadNext(v, v.rush.index);
}
function v45RushBossDefeated(){
  const v = G && G.v45;
  if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
  const run = v.rush;
  v45HealPlayer(0.2, '连战恢复');
  v45CleanupField(v);
  run.index++;
  if(run.index >= run.bosses.length){ v45RushFinishRun(true, '三位 BOSS 全部击破！'); return; }
  v45RushSaveSnapshot();
  const nextDef = V45_BOSSES[run.bosses[run.index]];
  const nextTheme = ['办公室','地狱','海滩','赛博','董事会'][run.index % 5];
  V45_UI.overlay = {
    type: 'rush_next', runIndex: run.index, bossId: run.bosses[run.index],
    title: '连 战 胜 利 ！', subtitle: '已恢复 20% 生命 · 即将迎战：' + (nextDef ? nextDef.name : '下一位 BOSS'),
    lines: ['第 ' + (run.index) + ' / 3 场已通过', '下一场：' + (nextDef ? nextDef.name : 'BOSS'), '场地：' + nextTheme, '武器 / 被动 / 等级将全部继承']
  };
  MODE = 'v45overlay';
}
function v45RushFail(reason){
  const v = G && G.v45; if(!v || v.mode !== 'rush' || v.finished) return;
  v45RushFinishRun(false, reason || '连战失败');
}
function v45RushFinishRun(won, reason){
  const v = G && G.v45; if(!v || v.finished) return;
  v.finished = true; v.won = !!won; v.reason = reason || '';
  const run = v.rush || { bosses:[], index:0, kills:0, startAt:Date.now() };
  const prof = v45Profile();
  if(!prof.bossRush) prof.bossRush = { clears:0, fails:0, bestTime:0, bestScore:0, bestHp:0, firstAt:0 };
  if(!Array.isArray(prof.rushBadges)) prof.rushBadges = [];
  const timeSec = Math.max(1, Math.round((Date.now() - (run.startAt || Date.now())) / 1000));
  const cleared = Math.max(0, Math.min(run.bosses.length, won ? run.bosses.length : run.index));
  const score = Math.round((G.kills || 0) * 8 + cleared * 140 + (won ? 260 : 0));
  const res = {
    kind: 'rush', win: !!won, name: 'BOSS 连战', reason: reason || '', bosses: run.bosses.slice(),
    cleared: cleared, total: run.bosses.length || 3, timeSec: timeSec, score: score,
    rewards: [], newUnlocks: [], badges: []
  };
  if(won){
    prof.bossRush.clears = (prof.bossRush.clears || 0) + 1;
    if(!prof.bossRush.bestTime || timeSec < prof.bossRush.bestTime) prof.bossRush.bestTime = timeSec;
    if(score > (prof.bossRush.bestScore || 0)) prof.bossRush.bestScore = score;
    prof.bossRush.bestHp = Math.max(prof.bossRush.bestHp || 0, Math.round(G.player.hp));
    if(!prof.bossRush.firstAt) prof.bossRush.firstAt = Date.now();
    const gold = 180;
    PROF.gold = (PROF.gold || 0) + gold;
    prof.mastery = (prof.mastery || 0) + 25;
    prof.skinShards = (prof.skinShards || 0) + 2;
    res.rewards.push('金币 +' + gold, '武器熟练度 +25', '皮肤碎片 +2', '连战积分 +' + score);
    if(!prof.rushBadges.includes(V45_BADGE_RUSH.id)){
      prof.rushBadges.push(V45_BADGE_RUSH.id);
      res.badges.push(V45_BADGE_RUSH.name);
      res.rewards.push('徽章：' + V45_BADGE_RUSH.name);
    }
  } else {
    prof.bossRush.fails = (prof.bossRush.fails || 0) + 1;
    res.rewards.push('已击破 ' + cleared + ' / ' + (run.bosses.length || 3) + ' 位 BOSS');
  }
  prof.rushRun = null;
  v.result = res;
  saveProf();
  v45CleanupField(v);
  MODE = won ? 'win' : 'over';
}

/* ============================================================
 * 随机秘境
 * ============================================================ */
function v45DungeonGenRooms(seed){
  const rng = v45SeedRng('dungeon|' + seed);
  const themes = v45Shuffle(['office','hell','beach','cyber','board'], rng);
  const themeSeq = [themes[0], themes[1], themes[2], themes[3]];
  const midPool = ['battle','elite','event','treasure','shop','battle','event','treasure'];
  const mids = v45Shuffle(midPool, rng).filter(function(t, i, arr){ return arr.indexOf(t) === i; }).slice(0, 2);
  const types = ['battle', mids[0], mids[1], 'boss'];
  const namePool = {
    battle: ['裁员风暴','工位突围','加班浪潮','绩效围城'],
    elite: ['主管拦截','精英巡楼','绩效考核官'],
    boss: ['秘境守门人','顶楼隐秘会议室','深渊裁决'],
    treasure: ['遗落的奖金箱','茶水间宝库'],
    event: ['神秘补给站','楼层奇遇'],
    shop: ['深夜补给车','便利店盲盒']
  };
  const rooms = types.map(function(type, idx){
    const theme = themeSeq[idx];
    const affixId = (type === 'battle' || type === 'elite' || type === 'boss') && rng() < (type === 'boss' ? 0.8 : 0.55) ? V45_DUNGEON_AFFIX_LIST[Math.floor(rng() * V45_DUNGEON_AFFIX_LIST.length)] : null;
    const count = type === 'battle' ? (10 + Math.floor(rng() * 5) + idx * 2) : (type === 'elite' ? 6 : 0);
    const names = namePool[type] || ['秘境地牢'];
    const name = names[Math.floor(rng() * names.length)];
    const bossId = type === 'boss' ? V45_MAIN_BOSS_IDS[Math.floor(rng() * V45_MAIN_BOSS_IDS.length)] : null;
    return { idx:idx, type:type, theme:theme, affixId:affixId, name:name, glyph:V45_ROOM_TYPE_GLYPH[type] || '门', desc:V45_ROOM_TYPE_NAME[type], count:count, bossId:bossId };
  });
  return rooms;
}
function v45DungeonRoomCfg(room, seed){
  const stageId = '__dgn_' + seed + '_' + room.idx;
  const cfg = {
    stageId: stageId, chapterId: 0, order: room.idx + 1, hidden: false,
    name: '秘境 · ' + room.name, icon: room.glyph, mapTheme: room.theme,
    desc: room.desc || '', duration: 160, enemies: ['韭','卷','钟'], spawnRate: 0, spawnPool: ['韭','卷','钟'],
    spawnWaves: [], objectives: [], facilities: [], bonus: null,
    rewards: { first:{ gold:0, mastery:0 }, repeat:{ gold:0, mastery:0 }, star3:{} },
    star2: { type:'noDeath' }, star3: { type:'timeUnder', value:120 },
    playerStart: [0,0], modifiers: ['calm']
  };
  if(room.type === 'battle'){
    cfg.spawnRate = 1.15; cfg.spawnPool = ['韭','卷','钟'];
    cfg.spawnWaves = [{ t:0, units:[['韭',5],['卷',2]] }, { t:9, units:[['钟',3],['韭',4]] }, { t:19, units:[['卷',2],['钟',2]] }];
    cfg.objectives = [{ type:'kill', key:'clear', label:'清理秘境敌人', count: room.count }];
  } else if(room.type === 'elite'){
    cfg.spawnRate = 0;
    cfg.objectives = [{ type:'kill', key:'clear', label:'击败秘境精英与守卫', count: room.count }];
  } else if(room.type === 'boss'){
    const def = V45_BOSSES[room.bossId] || { name:'秘境 BOSS' };
    cfg.duration = 210; cfg.isBoss = true; cfg.bossId = room.bossId;
    cfg.spawnRate = 0.30; cfg.spawnPool = ['韭','卷'];
    cfg.spawnWaves = [{ t:0, units:[['韭',3]] }];
    cfg.objectives = [{ type:'boss', key:'boss', label:'击败秘境 BOSS · ' + def.name, count:1, bossId: room.bossId }];
  } else if(room.type === 'treasure'){
    cfg.objectives = [{ type:'collect', key:'chests', label:'收集秘境宝箱', count:2, itemKind:'treasure', glyph:'箱', color:'#FFD23F' }];
  }
  if(room.type === 'battle' || room.type === 'elite' || room.type === 'boss'){
    const fac = V45_FAC_BY_THEME[room.theme];
    if(fac) cfg.facilities = fac.slice();
  }
  return v45Cfg(cfg);
}
function v45DungeonSpawnElite(v, room){
  const et = v45EliteTypeForTheme(room.theme);
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  const hpMul = af && af.eliteUp ? 1.5 : (af && af.hpMul ? af.hpMul : 1.15);
  const dmgMul = af && af.eliteUp ? 1.25 : (af && af.dmgMul ? af.dmgMul : 1.1);
  for(let i=0;i<2;i++){
    const q = v45SpawnPoint(250 + i * 80, 350 + i * 60);
    const e = v45SpawnElite(et.type, q.x, q.y, 'dungeonElite', {
      glyph: et.glyph, color: et.color, spriteKey: et.spriteKey,
      hpMul: hpMul, dmgMul: dmgMul, name: '秘境精英'
    });
    if(e){
      e.elite = true; e.v45Tag = 'dungeonElite';
      e.v45BaseDmg = e.dmg; e.v45BaseSp = e.sp;
    }
  }
  for(let i=0;i<4;i++){
    const q = v45SpawnPoint(230, 330);
    v45SpawnEnemy(['韭','卷'][i % 2], q.x, q.y, {});
  }
}
function v45DungeonSpawnChests(v){
  const spots = [[-190, 55], [185, -70]];
  for(const sp of spots){
    v45SpawnPickup('item', G.player.x + sp[0], G.player.y + sp[1], {
      label: '秘境宝箱', glyph: '箱', color: '#FFD23F', itemKind: 'treasure', objKey: 'chests'
    });
  }
}
function v45DungeonSaveSnapshot(){
  const v = G && G.v45; if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
  const prof = v45Profile();
  prof.dungeonRun = {
    active: true, seed: v.dungeon.seed, index: v.dungeon.index,
    elapsed: Math.round(v.dungeon.elapsed || 0), startedAt: v.dungeon.startedAt || Date.now(),
    kills: v.dungeon.kills || 0, killsTotal: G.kills || 0,
    gold: G.gold || 0, totalGold: v.dungeon.totalGold || 0,
    build: v45SnapshotBuild(), hp: Math.round(G.player.hp), maxHp: G.player.maxHp,
    savedAt: Date.now()
  };
  saveProf();
}
function v45StartDungeonNew(seed){
  if(MODE !== 'menu' && MODE !== 'v45overlay' && MODE !== 'over' && MODE !== 'win') return false;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  const prof = v45Profile(); prof.dungeonRun = null;
  const s = seed || ('d' + Date.now().toString(36) + Math.floor(Math.random() * 99999).toString(36));
  V45_PENDING = { kind:'dungeon', seed: s, newRun: true };
  startGame();
  return true;
}
function v45ResumeDungeon(){
  const prof = v45Profile();
  if(!prof.dungeonRun || !prof.dungeonRun.seed) return false;
  if(MODE !== 'menu') return false;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  V45_PENDING = { kind:'dungeon', seed: prof.dungeonRun.seed, resume: true };
  startGame();
  return true;
}
function v45BeginDungeon(pending){
  const prof = v45Profile();
  let run = null, saved = null;
  if(pending && pending.resume && prof.dungeonRun && prof.dungeonRun.seed){
    saved = prof.dungeonRun;
    const idx = Math.max(0, Math.min(3, saved.index || 0));
    run = {
      seed: saved.seed, rooms: v45DungeonGenRooms(saved.seed), index: idx,
      kills: saved.kills || 0, elapsed: saved.elapsed || 0, startedAt: saved.startedAt || Date.now(),
      active: true, totalGold: saved.totalGold || 0, roomWonPending: false
    };
  } else {
    const seed = (pending && pending.seed) || ('d' + Date.now().toString(36));
    run = { seed: seed, rooms: v45DungeonGenRooms(seed), index: 0, kills: 0, elapsed: 0, startedAt: Date.now(), active: true, totalGold: 0, roomWonPending: false };
  }
  const idx = Math.max(0, Math.min(run.rooms.length - 1, run.index));
  run.index = idx;
  const room = run.rooms[idx];
  const cfg = v45DungeonRoomCfg(room, run.seed);
  V45_STAGES[cfg.stageId] = cfg;
  const ok = v45BeginStage({ stageId: cfg.stageId, route: 'safe', modifier: 'calm' });
  if(!ok || !G || !G.v45) return false;
  const v = G.v45;
  v.mode = 'dungeon'; v.dungeon = run; v.stageId = null; v.isBossCfg = !!cfg.isBoss;
  v45StripModifierBanner();
  const p = G.player;
  if(saved){
    v45ApplyBuild(saved.build);
    if(saved.hp !== undefined) p.hp = clamp(saved.hp, 1, p.maxHp);
    if(saved.gold !== undefined) G.gold = saved.gold;
    if(saved.killsTotal !== undefined) G.kills = saved.killsTotal;
    v.dungeon.elapsed = saved.elapsed || 0;
  } else {
    p.hp = p.maxHp; G.gold = 24; G.kills = 0;
  }
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  v.modifier = (af && af.modifier) ? af.modifier : 'calm';
  v.modDef = af ? { id:af.id, name:af.name, tip:af.desc, color:af.color } : V45_MODIFIERS.calm;
  v.elapsed = 0; v.timeLeft = cfg.duration;
  if(room.type === 'elite'){
    v45DungeonSpawnElite(v, room);
  } else if(room.type === 'boss'){
    const b = v.bossV45;
    if(b && af){
      if(af.hpMul && af.hpMul !== 1){ b.maxHp = Math.round(b.maxHp * af.hpMul); b.hp = b.maxHp; }
      if(af.dmgMul && af.dmgMul !== 1){ b.dmg = Math.round(b.dmg * af.dmgMul); }
    }
    if(b){ b.v45BaseDmg = b.dmg; b.v45BaseSp = b.sp; }
  } else if(room.type === 'treasure'){
    v45DungeonSpawnChests(v);
  }
  v45DungeonSaveSnapshot();
  if(room.type === 'event') v45DungeonOpenEvent(v);
  else if(room.type === 'shop') v45DungeonOpenShop(v);
  else { MODE = 'playing'; try{ v45Banner('随机秘境 · 第 ' + (idx + 1) + ' 间：' + room.name); }catch(e){} }
  return true;
}
function v45DungeonLoadRoom(v, idx){
  const run = v.dungeon; if(!run) return;
  run.index = idx; run.roomWonPending = false;
  const room = run.rooms[idx];
  const cfg = v45DungeonRoomCfg(room, run.seed);
  V45_STAGES[cfg.stageId] = cfg;
  v45ResetField(v, cfg);
  v.mode = 'dungeon'; v.dungeon = run; v.stageId = null; v.isBossCfg = !!cfg.isBoss;
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  v.modifier = (af && af.modifier) ? af.modifier : 'calm';
  v.modDef = af ? { id:af.id, name:af.name, tip:af.desc, color:af.color } : V45_MODIFIERS.calm;
  v45InitObjectsAndObjectives(v, cfg, null);
  v45FixObjectiveTotals(v);
  if(room.type === 'elite'){
    v45DungeonSpawnElite(v, room);
  } else if(room.type === 'boss'){
    const b = v.bossV45;
    if(b && af){
      if(af.hpMul && af.hpMul !== 1){ b.maxHp = Math.round(b.maxHp * af.hpMul); b.hp = b.maxHp; }
      if(af.dmgMul && af.dmgMul !== 1){ b.dmg = Math.round(b.dmg * af.dmgMul); }
    }
    if(b){ b.v45BaseDmg = b.dmg; b.v45BaseSp = b.sp; }
  } else if(room.type === 'treasure'){
    v45DungeonSpawnChests(v);
  }
  if(['battle','elite','boss'].includes(room.type) && cfg.facilities && cfg.facilities.length){
    v45InitMechanics(v, cfg, 'safe');
  }
  V45_UI.overlay = null;
  v45DungeonSaveSnapshot();
  if(room.type === 'event') v45DungeonOpenEvent(v);
  else if(room.type === 'shop') v45DungeonOpenShop(v);
  else { MODE = 'playing'; try{ v45Banner('第 ' + (idx + 1) + ' 间：' + room.name); }catch(e){} }
}
function v45DungeonAdvanceRoom(){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
  const run = v.dungeon;
  if(run.index >= run.rooms.length - 1){ v45DungeonFinishRun(true, '秘境通关！'); return; }
  V45_UI.overlay = null;
  v45DungeonLoadRoom(v, run.index + 1);
}
function v45DungeonCheckEnd(){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || v.finished) return;
  if(MODE !== 'playing') return;
  if(v.timeLeft <= 0){ v45DungeonFail('秘境房间超时'); return; }
  if(v45ObjAllDone(v)) v45DungeonRoomWon();
}
function v45DungeonRoomWon(){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
  const run = v.dungeon;
  if(run.roomWonPending) return;
  run.roomWonPending = true;
  const room = run.rooms[run.index];
  const goldGain = 16 + (room.type === 'elite' ? 16 : 0) + (room.type === 'boss' ? 44 : 0) + (room.type === 'treasure' ? 32 : 0);
  G.gold = (G.gold || 0) + goldGain;
  run.totalGold = (run.totalGold || 0) + goldGain;
  v45HealPlayer(0.12, '秘境恢复');
  v45CleanupField(v);
  if(run.index >= run.rooms.length - 1){ v45DungeonFinishRun(true, '秘境通关！'); return; }
  const nextRoom = run.rooms[run.index + 1];
  V45_UI.overlay = {
    type: 'dungeon_clear', room: room, nextIdx: run.index + 1, nextRoom: nextRoom, goldGain: goldGain,
    title: '房 间 清 理 完 成 ！',
    subtitle: '金币 +' + goldGain + ' · 恢复 12% 生命',
    lines: ['已完成：' + V45_ROOM_TYPE_NAME[room.type] + ' · ' + room.name, '下一间：' + V45_ROOM_TYPE_NAME[nextRoom.type] + ' · ' + nextRoom.name, '地图主题：' + ({office:'办公室',hell:'地产地狱',beach:'海滩团建',cyber:'赛博内卷',board:'顶层董事会'}[nextRoom.theme] || nextRoom.theme) + (nextRoom.affixId ? ' · 词缀：' + V45_DUNGEON_AFFIX[nextRoom.affixId].name : '')]
  };
  MODE = 'v45overlay';
}
function v45DungeonFail(reason){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || v.finished) return;
  v45DungeonFinishRun(false, reason || '秘境挑战失败');
}
function v45DungeonFinishRun(won, reason){
  const v = G && G.v45; if(!v || v.finished) return;
  v.finished = true; v.won = !!won; v.reason = reason || '';
  const run = v.dungeon || { seed:'', rooms:[], index:0, totalGold:0, elapsed:0 };
  const prof = v45Profile();
  if(!prof.dungeon) prof.dungeon = { clears:0, bestRooms:0, lastSeed:'', firstAt:0, bestSeed:'', bestScore:0 };
  const roomsCleared = won ? run.rooms.length : Math.max(0, run.index);
  const res = {
    kind: 'dungeon', win: !!won, name: '随机秘境', reason: reason || '', seed: run.seed || '',
    roomsCleared: roomsCleared, total: run.rooms.length || 4, elapsed: Math.round(run.elapsed || 0),
    rewards: [], newUnlocks: [], badges: [],
    roomList: run.rooms.map(function(r){ return (V45_ROOM_TYPE_NAME[r.type] || r.type) + '·' + r.name; })
  };
  if(won){
    const goldGain = 60 + Math.min(120, Math.round(G.gold || 0));
    PROF.gold = (PROF.gold || 0) + goldGain;
    prof.mastery = (prof.mastery || 0) + 20;
    prof.skinShards = (prof.skinShards || 0) + 1;
    prof.dungeon.clears = (prof.dungeon.clears || 0) + 1;
    prof.dungeon.lastSeed = run.seed;
    prof.dungeon.bestRooms = Math.max(prof.dungeon.bestRooms || 0, run.rooms.length || 4);
    const sc = (run.rooms.length || 4) * 100 + Math.round(G.kills || 0) * 2;
    if(sc > (prof.dungeon.bestScore || 0)){ prof.dungeon.bestScore = sc; prof.dungeon.bestSeed = run.seed; }
    if(!prof.dungeon.firstAt) prof.dungeon.firstAt = Date.now();
    res.rewards.push('金币 +' + goldGain, '武器熟练度 +20', '皮肤碎片 +1', '秘境积分 ' + sc + ' · 种子 ' + String(run.seed).slice(0, 12));
    if(!Array.isArray(prof.dungeonBadges)) prof.dungeonBadges = [];
    if(!prof.dungeonBadges.includes(V45_BADGE_DUNGEON.id)){
      prof.dungeonBadges.push(V45_BADGE_DUNGEON.id);
      res.badges.push(V45_BADGE_DUNGEON.name);
      res.rewards.push('徽章：' + V45_BADGE_DUNGEON.name);
    }
  } else {
    res.rewards.push('已在第 ' + ((run.index || 0) + 1) + ' 间失败 · 清理 ' + roomsCleared + ' 间');
  }
  prof.dungeonRun = null;
  v.result = res;
  saveProf();
  v45CleanupField(v);
  MODE = won ? 'win' : 'over';
}

/* ---------- 秘境事件 / 商店 ---------- */
const V45_EVENT_POOL = [
  { id:'heal', title:'摸鱼能量饮', desc:'恢复 45% 最大生命', glyph:'血', color:'#22C55E' },
  { id:'maxhp', title:'增肌蛋白粉', desc:'最大生命 +25 并立即回复', glyph:'心', color:'#F87171' },
  { id:'dmg', title:'加辣加班餐', desc:'本局伤害 +12%', glyph:'伤', color:'#FB923C' },
  { id:'speed', title:'新跑鞋', desc:'本局移动速度 +8%', glyph:'速', color:'#22D3EE' },
  { id:'cd', title:'快捷键鼠标', desc:'技能冷却 -8%（最低 55%）', glyph:'冷', color:'#818CF8' },
  { id:'gold', title:'报销红包', desc:'连战/秘境金币 +40', glyph:'G', color:'#FFD23F' }
];
function v45DungeonOpenEvent(v){
  const rng = v45SeedRng('event|' + v.dungeon.seed + '|' + v.dungeon.index);
  const choiceCount = Math.min(3, V45_EVENT_POOL.length);
  const pool = v45Shuffle(V45_EVENT_POOL, rng).slice(0, choiceCount);
  const choices = pool.map(function(c, i){ return Object.assign({}, c, { idx:i }); });
  if(v.dungeon && v.dungeon.rooms && v.dungeon.rooms[v.dungeon.index]) v.dungeon.rooms[v.dungeon.index].eventChoices = choices;
  V45_UI.overlay = {
    type: 'dungeon_event', title: '奇 遇 事 件 · 神 秘 补 给 站',
    subtitle: '第 ' + (v.dungeon.index + 1) + ' 间 · 选择一项祝福（三选一）',
    choices: choices, msg: ''
  };
  MODE = 'v45overlay';
}
function v45DungeonEventChoose(id){
  const v = G && G.v45; if(!v || v.mode !== 'dungeon') return;
  const p = G.player;
  if(id === 'heal') v45HealPlayer(0.45, '奇遇回血');
  else if(id === 'maxhp'){ p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); try{ v45Popup('最大生命 +25', p.x, p.y - 42, '#F87171', 18); }catch(e){} }
  else if(id === 'dmg'){ p.dmgMul = (p.dmgMul || 1) * 1.12; try{ v45Popup('伤害 +12%', p.x, p.y - 42, '#FB923C', 18); }catch(e){} }
  else if(id === 'speed'){ p.speedMul = (p.speedMul || 1) * 1.08; try{ v45Popup('移速 +8%', p.x, p.y - 42, '#22D3EE', 18); }catch(e){} }
  else if(id === 'cd'){ p.cdMul = Math.max(0.55, (p.cdMul || 1) * 0.92); try{ v45Popup('冷却 -8%', p.x, p.y - 42, '#818CF8', 18); }catch(e){} }
  else if(id === 'gold'){ G.gold = (G.gold || 0) + 40; if(v.dungeon) v.dungeon.totalGold = (v.dungeon.totalGold || 0) + 40; try{ v45Popup('金币 +40', p.x, p.y - 42, '#FFD23F', 18); }catch(e){} }
  try{ sfx('pick'); }catch(e){}
  V45_UI.overlay = null;
  v45DungeonAdvanceRoom();
}
function v45DungeonOpenShop(v){
  const offers = [
    { id:'heal', title:'急救咖啡', desc:'恢复 40% 最大生命', cost:15, glyph:'血', color:'#22C55E', sold:false },
    { id:'maxhp', title:'人体工学坐垫', desc:'最大生命 +25 并回复 25', cost:22, glyph:'心', color:'#F87171', sold:false },
    { id:'dmg', title:'绩效鸡血', desc:'本局伤害 +10%', cost:26, glyph:'伤', color:'#FB923C', sold:false },
    { id:'shard', title:'盲盒碎片', desc:'皮肤碎片 +1（永久）', cost:30, glyph:'碎', color:'#C4B5FD', sold:false }
  ];
  V45_UI.overlay = { type: 'dungeon_shop', title: '补 给 商 店', subtitle: '第 ' + (v.dungeon.index + 1) + ' 间 · 花费本局金币（当前 G' + (G.gold || 0) + '）', offers: offers, msg: '' };
  MODE = 'v45overlay';
}
function v45DungeonShopBuy(idx){
  const ov = V45_UI.overlay; const v = G && G.v45;
  if(!ov || ov.type !== 'dungeon_shop' || !v) return;
  const of = ov.offers[idx]; if(!of) return;
  if(of.sold){ ov.msg = '该商品已售罄'; return; }
  if((G.gold || 0) < of.cost){ ov.msg = '金币不足（需要 G' + of.cost + '）'; try{ sfx('deny'); }catch(e){} return; }
  G.gold -= of.cost; of.sold = true; ov.msg = '已购买：' + of.title;
  const p = G.player; const prof = v45Profile();
  if(of.id === 'heal') v45HealPlayer(0.4, '急救咖啡');
  else if(of.id === 'maxhp'){ p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); try{ v45Popup('最大生命 +25', p.x, p.y - 42, '#F87171', 18); }catch(e){} }
  else if(of.id === 'dmg'){ p.dmgMul = (p.dmgMul || 1) * 1.10; try{ v45Popup('伤害 +10%', p.x, p.y - 42, '#FB923C', 18); }catch(e){} }
  else if(of.id === 'shard'){ prof.skinShards = (prof.skinShards || 0) + 1; try{ v45Popup('皮肤碎片 +1', p.x, p.y - 42, '#C4B5FD', 18); }catch(e){} }
  try{ sfx('pick'); }catch(e){}
  ov.subtitle = '第 ' + (v.dungeon.index + 1) + ' 间 · 花费本局金币（当前 G' + (G.gold || 0) + '）';
}

/* ============================================================
 * 覆盖层绘制与交互
 * ============================================================ */
function v45OverlayPrimaryAction(){
  const ov = V45_UI.overlay; if(!ov) return;
  if(ov.type === 'rush_next') v45RushAdvance();
  else if(ov.type === 'dungeon_clear') v45DungeonAdvanceRoom();
  else if(ov.type === 'dungeon_shop') v45DungeonAdvanceRoom();
}
function v45DrawOverlay(){
  const v = G && G.v45, ov = V45_UI.overlay;
  if(!v || !ov) return;
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,18,0.78)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 28, 560);
  let rows = [];
  let lines = ov.lines || [];
  if(ov.type === 'dungeon_event') rows = (ov.choices || []).map(function(c){ return { kind:'choice', id:c.id, title:c.title, desc:c.desc, glyph:c.glyph, color:c.color, cost:0 }; });
  else if(ov.type === 'dungeon_shop') rows = (ov.offers || []).map(function(o, i){ return { kind:'shop', idx:i, id:o.id, title:o.title, desc:o.desc, glyph:o.glyph, color:o.color, cost:o.cost, sold:!!o.sold }; });
  const rowH = 58, rowGap = 8;
  const headH = 112;
  const msgH = ov.msg ? 24 : 0;
  const footerH = 64;
  let ph = headH + msgH + (rows.length ? rows.length * (rowH + rowGap) - rowGap + 14 : (lines.length ? lines.length * 20 + 14 : 0)) + footerH;
  ph = Math.min(ph, H - 24);
  const px = (W - pw) / 2, py = Math.max(12, (H - ph) / 2);
  const acc = ov.type === 'dungeon_event' ? '#A855F7' : (ov.type === 'dungeon_shop' ? '#FFD23F' : (ov.type === 'rush_next' ? '#FF6B6B' : '#22D3EE'));
  ctx.fillStyle = 'rgba(15,13,32,0.97)'; ctx.strokeStyle = hexA(acc, 0.7); ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
  // 顶部装饰条
  ctx.save(); ctx.fillStyle = hexA(acc, 0.22); rr(px + 14, py + 12, pw - 28, 5, 2.5); ctx.fill(); ctx.restore();
  // 标题
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 21px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const titleFs = v45FitSize(ov.title || '', pw - 36, 21, 900);
  ctx.font = '900 ' + titleFs + 'px ' + FONT;
  ctx.fillText(ov.title || '', W / 2, py + 42);
  ctx.fillStyle = '#C4B5FD'; ctx.font = '700 12.5px ' + FONT;
  const subLines = v45WrapLines(ov.subtitle || '', pw - 40, 12.5, 700).slice(0, 2);
  subLines.forEach(function(line, i){ ctx.fillText(line, W / 2, py + 68 + i * 17); });
  let yy = py + headH - (subLines.length > 1 ? 0 : 0);
  const rects = { rows: [], buttons: [], primary:null, secondary:null };
  if(ov.msg){
    ctx.fillStyle = '#FFD23F'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(v45ClipText(ov.msg, pw - 40, 12, 800), W / 2, yy + 4);
  }
  yy += msgH;
  if(rows.length){
    const rw = pw - 36, rx = px + 18;
    for(const row of rows){
      const r = { x:rx, y:yy, w:rw, h:rowH };
      const hover = pointInRect(mouse, r) && !row.sold;
      ctx.fillStyle = row.sold ? 'rgba(255,255,255,0.04)' : (hover ? 'rgba(168,85,247,0.22)' : 'rgba(255,255,255,0.07)');
      ctx.strokeStyle = row.sold ? 'rgba(255,255,255,0.12)' : hexA(row.color || acc, hover ? 0.95 : 0.5);
      ctx.lineWidth = 2; rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      // 圆形图标
      const cy = r.y + r.h / 2;
      ctx.fillStyle = hexA(row.color || acc, 0.25); ctx.beginPath(); ctx.arc(r.x + 30, cy, 18, 0, 6.283); ctx.fill();
      ctx.fillStyle = row.color || acc; ctx.font = '900 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(row.glyph || '?', r.x + 30, cy + 0.5);
      // 文案
      ctx.textAlign = 'left'; ctx.fillStyle = row.sold ? '#6B7280' : '#FFFFFF'; ctx.font = '900 14px ' + FONT;
      ctx.fillText(v45ClipText(row.title, r.w - 150, 14, 900), r.x + 58, r.y + 20);
      ctx.fillStyle = row.sold ? '#4B5563' : '#C4B5FD'; ctx.font = '700 11.5px ' + FONT;
      ctx.fillText(v45ClipText(row.desc, r.w - 150, 11.5, 700), r.x + 58, r.y + 40);
      // 右侧价格 / 选择箭头
      ctx.textAlign = 'right';
      if(row.kind === 'shop'){
        ctx.fillStyle = row.sold ? '#6B7280' : '#FFD23F'; ctx.font = '900 13px ' + FONT;
        ctx.fillText(row.sold ? '已售罄' : ('G ' + row.cost), r.x + r.w - 14, cy + 0.5);
      } else {
        ctx.fillStyle = '#FFD23F'; ctx.font = '900 16px ' + FONT;
        ctx.fillText('选择 →', r.x + r.w - 14, cy + 0.5);
      }
      rects.rows.push({ x:r.x, y:r.y, w:r.w, h:r.h, idx:rects.rows.length, id:row.id });
      yy += rowH + rowGap;
    }
    yy += 6;
  } else {
    for(const line of lines){
      ctx.fillStyle = '#E5E7EB'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(v45ClipText(line, pw - 44, 13, 800), W / 2, yy + 8);
      yy += 20;
    }
    if(lines.length) yy += 8;
  }
  // 底部按钮
  const haveSecondary = ov.type === 'rush_next' || ov.type === 'dungeon_clear';
  const by = py + ph - 58;
  const gap = 10;
  const bw = haveSecondary ? (pw - 36 - gap) / 2 : Math.min(240, pw - 36);
  const primary = { x: haveSecondary ? px + 18 : W / 2 - bw / 2, y: by, w: bw, h: 44, label: (ov.type === 'rush_next') ? '迎战下一位 BOSS →' : (ov.type === 'dungeon_clear' ? '进入下一间 →' : (ov.type === 'dungeon_shop' ? '离开商店 →' : '继续')), color: acc === '#FFD23F' ? '#FFD23F' : acc, hover: '#FFFFFF' };
  drawBtn(primary, primary.label, primary.color, primary.hover, 14);
  rects.primary = { x:primary.x, y:primary.y, w:primary.w, h:primary.h };
  if(haveSecondary){
    const secondary = { x: primary.x + bw + gap, y: by, w: bw, h: 44, label: '保存并返回地图' };
    drawBtn(secondary, secondary.label, '#E5E7EB', '#FFFFFF', 14);
    rects.secondary = { x:secondary.x, y:secondary.y, w:secondary.w, h:secondary.h };
  }
  rects.nextIdx = rects.rows.length;
  rects.exitIdx = rects.nextIdx + 1;
  V45_UI.overlayRects = rects;
  ctx.restore();
}
function v45OverlayClick(p){
  const ov = V45_UI.overlay, rr = V45_UI.overlayRects;
  if(!ov || !rr) return false;
  for(let i=0;i<(rr.rows || []).length;i++){
    const r = rr.rows[i];
    if(pointInRect(p, r)){
      if(ov.type === 'dungeon_event'){ v45DungeonEventChoose(r.id); return true; }
      if(ov.type === 'dungeon_shop'){
        const idx = rr.rows.indexOf(r);
        const oi = typeof r.idx === 'number' ? r.idx : idx;
        v45DungeonShopBuy(oi); return true;
      }
      return true;
    }
  }
  if(rr.primary && pointInRect(p, rr.primary)){
    try{ initAudio(); sfx('pick'); }catch(e){}
    v45OverlayPrimaryAction(); return true;
  }
  if(rr.secondary && pointInRect(p, rr.secondary)){
    try{ initAudio(); sfx('back'); }catch(e){}
    v45ExitActiveToMap(); return true;
  }
  return false;
}

/* ============================================================
 * 结算界面
 * ============================================================ */
function v45ResultPrimaryId(res){
  if(!res) return 'map';
  if(res.kind === 'rush' || res.kind === 'dungeon') return 'replay';
  if(res.win){
    const nid = res.stageId ? v45NextStageId(res.stageId) : null;
    if(nid && V45_STAGES[nid]) return 'next';
  }
  return 'replay';
}
function v45DrawResult(){
  const v = G && G.v45; if(!v) return;
  const res = v.result || { kind:'story', win:false, name:'关卡', rewards:[], newUnlocks:[] };
  const win = !!res.win;
  const acc = win ? '#FFD23F' : '#FF6B6B';
  // 背景
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if(win){ bg.addColorStop(0, 'rgba(24,20,56,0.97)'); bg.addColorStop(1, 'rgba(10,8,24,0.99)'); }
  else { bg.addColorStop(0, 'rgba(48,14,22,0.97)'); bg.addColorStop(1, 'rgba(10,6,14,0.99)'); }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // 装饰光
  const g2 = ctx.createRadialGradient(W / 2, H * 0.22, 10, W / 2, H * 0.22, W * 0.7);
  g2.addColorStop(0, win ? 'rgba(255,210,63,0.16)' : 'rgba(255,59,48,0.14)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 24, 620);
  const ph = Math.min(H - 24, win ? 660 : 560);
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = 'rgba(16,14,34,0.96)'; ctx.strokeStyle = hexA(acc, 0.65); ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 24); ctx.fill(); ctx.stroke();
  // 标题
  let title = '', subtitle = '';
  if(res.kind === 'rush'){
    title = win ? 'BOSS 三 连 破 ！' : '连 战 中 断';
    subtitle = 'BOSS 连战 · 击破 ' + (res.cleared || 0) + ' / ' + (res.total || 3) + ' 位' + (res.timeSec ? ' · 用时 ' + fmtTime(res.timeSec) : '');
  } else if(res.kind === 'dungeon'){
    title = win ? '秘 境 通 关 ！' : '秘 境 挑 战 失 败';
    subtitle = '随机秘境 · 清理 ' + (res.roomsCleared || 0) + ' / ' + (res.total || 4) + ' 间 · 用时 ' + fmtTime(res.elapsed || 0) + ' · 种子 ' + String(res.seed || '').slice(0, 12);
  } else {
    title = win ? (res.hidden ? '隐 藏 关 卡 完 成 ！' : '关 卡 完 成 ！') : '挑 战 失 败';
    const rn = res.routeId && V45_ROUTES[res.routeId] ? ' · ' + V45_ROUTES[res.routeId].name : '';
    subtitle = (res.stageId ? res.stageId + ' · ' : '') + (res.name || '') + rn + (res.timeSec ? ' · 用时 ' + fmtTime(res.timeSec) : '');
  }
  const titleFs = v45FitSize(title, pw - 40, W < 520 ? 24 : 30, 900);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = acc; ctx.font = '900 ' + titleFs + 'px ' + FONT;
  ctx.fillText(title, W / 2, py + 46);
  ctx.fillStyle = '#C4B5FD'; ctx.font = '700 12.5px ' + FONT;
  const subLs = v45WrapLines(subtitle, pw - 40, 12.5, 700).slice(0, 2);
  subLs.forEach(function(l, i){ ctx.fillText(l, W / 2, py + 78 + i * 17); });
  let yy = py + 102;
  // 星级评价（仅剧情/隐藏）
  if((res.kind === 'story' || res.kind === 'hidden' || res.stageId) && res.stars !== undefined){
    const stars = Math.max(0, Math.min(3, res.stars || 0));
    const starStr = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    ctx.fillStyle = stars > 0 ? '#FFD23F' : '#6B7280'; ctx.font = '900 ' + (W < 520 ? 32 : 38) + 'px ' + FONT;
    ctx.fillText(starStr, W / 2, yy + 22);
    yy += 50;
    // 三星条件
    const star3Desc = res.hidden ? '无伤无死亡通关' : (v45StageCfg(res.stageId) && v45StageCfg(res.stageId).star3Text) || '更短时间通关';
    const conds = [
      { ok:!!win, text: win ? ('通关' + (res.hidden ? '隐藏关卡' : '关卡')) : '未通关' },
      { ok:stars >= 2, text: res.hidden ? '不使用复活' : '不死通关' },
      { ok:stars >= 3, text: star3Desc }
    ];
    ctx.font = '800 12px ' + FONT;
    for(let i=0;i<conds.length;i++){
      const cy = yy + i * 20;
      ctx.textAlign = 'left'; ctx.fillStyle = conds[i].ok ? '#86EFAC' : '#9CA3AF';
      ctx.fillText(conds[i].ok ? '✓ ' : '○ ', px + 40 + (W < 520 ? 0 : 30), cy + 7);
      ctx.fillStyle = conds[i].ok ? '#FFFFFF' : '#9CA3AF';
      ctx.fillText(v45ClipText(conds[i].text, pw - (W < 520 ? 110 : 170), 12, 800), px + 64 + (W < 520 ? 0 : 30), cy + 7);
    }
    yy += 66;
  } else {
    yy += 4;
  }
  // 统计条
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(px + 18, yy, pw - 36, 38, 12); ctx.fill();
  ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let statLine = '击杀 ' + (G.kills || 0) + '  ·  等级 Lv' + (G.player ? G.player.level : 1);
  if(res.kind === 'rush') statLine += '  ·  积分 ' + (res.score || 0);
  if(res.kind === 'story' || res.kind === 'hidden') statLine += '  ·  用时 ' + fmtTime(res.timeSec || 0);
  if(res.kind === 'dungeon') statLine += '  ·  清理 ' + (res.roomsCleared || 0) + ' 间';
  ctx.fillText(v45ClipText(statLine, pw - 48, 12, 800), W / 2, yy + 19);
  yy += 48;
  // 失败时优先展示未完成目标；通关展示奖励区
  const storyFail = !win && (res.kind === 'story' || res.kind === 'hidden');
  if(storyFail){
    const undone = (res.objectives || []).filter(function(o){ return !o.done; });
    const reasonMap = { '任务超时':'时间耗尽前未完成全部主线目标', '你倒下了':'生命值归零，倒在了工位上' };
    const reasonTxt = reasonMap[res.reason] || res.reason || '未完成全部主线目标';
    ctx.textAlign = 'left'; ctx.fillStyle = '#FF6B6B'; ctx.font = '900 13px ' + FONT; ctx.textBaseline = 'middle';
    ctx.fillText('未完成目标', px + 26, yy + 6);
    yy += 22;
    const maxRewardBottom = py + ph - 116;
    if(undone.length){
      for(const o of undone){
        if(yy > maxRewardBottom - 10) break;
        ctx.fillStyle = 'rgba(255,59,48,0.14)'; rr(px + 22, yy - 5, pw - 44, 24, 8); ctx.fill();
        ctx.fillStyle = '#FF8A8A'; ctx.font = '900 12.5px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText(v45ClipText('✗ ' + o.label + '  ' + o.text, pw - 64, 12.5, 900), px + 32, yy + 7);
        yy += 29;
      }
    } else {
      ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.fillText('· 继续挑战，完成主线目标即可通关', px + 30, yy + 7); yy += 22;
    }
    yy += 2;
    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText(v45ClipText('失败原因：' + reasonTxt, pw - 48, 11, 700), px + 26, yy + 7);
    yy += 20;
    if(undone.some(function(o){ return o.type === 'collect'; })){
      ctx.fillStyle = '#FCD34D'; ctx.font = '700 11px ' + FONT;
      ctx.fillText(v45ClipText('提示：跟着屏幕边缘的箭头走，可以找到遗漏的任务物品', pw - 48, 11, 700), px + 26, yy + 7);
    }
  } else {
    const rewards = (res.rewards || []).slice();
    if(res.newUnlocks && res.newUnlocks.length){
      const names = res.newUnlocks.map(function(id){ const c = V45_STAGES[id]; return c ? (id + ' ' + c.name) : id; });
      rewards.push('解锁：' + names.join('、'));
    }
    if(res.kind === 'story' || res.kind === 'hidden'){
      if(res.elevator) rewards.push('电梯上升：第 ' + res.elevator.from + ' 章 → 第 ' + res.elevator.to + ' 章');
      if(res.ending) rewards.push('剧情通关：恭喜抵达大结局！');
    }
    if(res.badges && res.badges.length){ /* 已加入 rewards */ }
    if(!rewards.length) rewards.push(win ? '通关成功' : '再接再厉，调整路线与异变再战！');
    ctx.textAlign = 'left'; ctx.fillStyle = acc; ctx.font = '900 13px ' + FONT;
    ctx.fillText('获得奖励', px + 26, yy + 6);
    yy += 20;
    const maxRewardBottom = py + ph - 88;
    let rcount = 0;
    ctx.font = '800 12px ' + FONT;
    for(const line of rewards){
      const ls = v45WrapLines('· ' + line, pw - 64, 12, 800).slice(0, 2);
      for(const l of ls){
        if(yy > maxRewardBottom - 14) break;
        ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(l, px + 30, yy + 7);
        yy += 18; rcount++;
      }
      if(yy > maxRewardBottom - 14) break;
    }
    if(rcount === 0){
      ctx.fillStyle = '#9CA3AF'; ctx.fillText('继续挑战可解锁更多奖励', px + 30, yy + 7);
    }
  }
  // 按钮
  const buttons = [];
  const isSpecial = res.kind === 'rush' || res.kind === 'dungeon';
  const nextId = (!isSpecial && win && res.stageId) ? v45NextStageId(res.stageId) : null;
  if(win && nextId && V45_STAGES[nextId]) buttons.push({ id:'next', label:'下一关 →', color:'#FFD23F', hover:'#FFE066' });
  if(isSpecial && win) buttons.push({ id:'replay', label: res.kind === 'rush' ? '再来一次' : '再开一局', color:'#FFD23F', hover:'#FFE066' });
  else buttons.push({ id:'replay', label: win ? '重玩本关' : (isSpecial ? (res.kind === 'rush' ? '再次挑战' : '再开一局') : '重试本关'), color: win ? '#A855F7' : '#FFD23F', hover: win ? '#C4B5FD' : '#FFE066' });
  buttons.push({ id:'map', label:'返回地图', color:'#E5E7EB', hover:'#FFFFFF' });
  const n = buttons.length, gap = 10;
  const totalW = Math.min(pw - 36, n * 170 + (n - 1) * gap);
  const bw = (totalW - (n - 1) * gap) / n;
  const by = py + ph - 58;
  const bx0 = W / 2 - totalW / 2;
  const rects = { buttons: [], nextId: nextId };
  for(let i=0;i<n;i++){
    const b = { x: bx0 + i * (bw + gap), y: by, w: bw, h: 44, label: buttons[i].label };
    drawBtn(b, b.label, buttons[i].color, buttons[i].hover, W < 520 ? 13 : 15);
    rects.buttons.push({ x:b.x, y:b.y, w:b.w, h:b.h, id:buttons[i].id });
  }
  rects.primary = rects.buttons[v45ResultPrimaryId(res) === 'next' ? 0 : (rects.buttons.length - 1)];
  V45_UI.resultRects = rects;
  ctx.restore();
}
function v45ResultClick(p){
  const rr = V45_UI.resultRects;
  if(!rr) return false;
  for(const b of rr.buttons){
    if(pointInRect(p, b)){ v45ResultAction(b.id); return true; }
  }
  return false;
}
function v45ResultAction(id){
  const v = G && G.v45, res = v && v.result;
  if(!v || !res) return;
  try{ initAudio(); }catch(e){}
  if(id === 'map'){ try{ sfx('back'); }catch(e){} v45ExitToMap(); return; }
  const isSpecial = res.kind === 'rush' || res.kind === 'dungeon';
  if(isSpecial){
    if(id === 'replay' || id === 'again'){
      try{ sfx('pick'); }catch(e){}
      v45ExitToMenuQuiet('main');
      if(res.kind === 'rush') v45StartBossRushNew();
      else v45StartDungeonNew();
    }
    return;
  }
  if(id === 'replay' || id === 'next'){
    const stageId = (id === 'next' && res.stageId) ? v45NextStageId(res.stageId) : res.stageId;
    if(!stageId || !V45_STAGES[stageId]) return;
    const cfg = V45_STAGES[stageId];
    const route = v45RouteOf(v45RouteKeyOfCfg(cfg));
    try{ sfx('pick'); }catch(e){}
    v45ExitToMenuQuiet('main');
    if(MODE === 'menu') v45StartStage(stageId, { route: route });
  }
}

/* ============================================================
 * 暂停界面（V4.5 专用）
 * ============================================================ */
function v45DrawPause(){
  const v = G && G.v45; if(!v) return;
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,18,0.82)'; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 28, 430), ph = 340;
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = 'rgba(17,15,34,0.98)'; ctx.strokeStyle = 'rgba(168,85,247,0.7)'; ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('游 戏 暂 停', W / 2, py + 44);
  let sub = '';
  if(v.mode === 'rush') sub = 'BOSS 连战 · 第 ' + ((v.rush ? v.rush.index : 0) + 1) + ' / 3 场';
  else if(v.mode === 'dungeon') sub = '随机秘境 · 第 ' + ((v.dungeon ? v.dungeon.index : 0) + 1) + ' / 4 间';
  else sub = (v.stageId || '') + ' · ' + (v.cfg ? v.cfg.name : '');
  ctx.fillStyle = '#C4B5FD'; ctx.font = '800 13px ' + FONT;
  ctx.fillText(v45ClipText(sub, pw - 36, 13, 800), W / 2, py + 76);
  const buttons = [
    { id:'resume', label:'继续游戏', color:'#FFD23F', hover:'#FFE066' },
    { id:'restart', label: v.mode === 'rush' ? '重新开始连战' : (v.mode === 'dungeon' ? '重开秘境' : '重新开始本关'), color:'#A855F7', hover:'#C4B5FD' },
    { id:'exit', label:'保存并返回地图', color:'#E5E7EB', hover:'#FFFFFF' }
  ];
  const rects = { buttons: [] };
  const bw = pw - 56, bh = 46, gap = 12;
  let yy = py + 108;
  for(const b of buttons){
    const r = { x: px + 28, y: yy, w: bw, h: bh };
    drawBtn(r, b.label, b.color, b.hover, 15);
    rects.buttons.push({ x:r.x, y:r.y, w:r.w, h:r.h, id:b.id });
    yy += bh + gap;
  }
  ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('快捷键：P / ESC 继续 · R 重开', W / 2, py + ph - 24);
  V45_UI.pauseRects = rects;
  ctx.restore();
}
function v45PauseClick(p){
  const rr = V45_UI.pauseRects; if(!rr) return false;
  for(const b of rr.buttons){
    if(pointInRect(p, b)){ v45PauseAction(b.id); return true; }
  }
  return false;
}
function v45PauseAction(id){
  const v = G && G.v45; if(!v) return;
  try{ initAudio(); }catch(e){}
  if(id === 'resume'){ MODE = 'playing'; try{ sfx('pick'); }catch(e){} return; }
  if(id === 'exit'){ try{ sfx('back'); }catch(e){} v45ExitActiveToMap(); return; }
  if(id === 'restart'){
    try{ sfx('pick'); }catch(e){}
    const vMode = v.mode;
    const stageId = v.stageId;
    const route = v.routeId || (v.cfg ? v45RouteOf(v45RouteKeyOfCfg(v.cfg)) : 'safe');
    if(vMode === 'rush' || vMode === 'dungeon'){
      const prof = v45Profile(); prof.rushRun = null; prof.dungeonRun = null;
    }
    v45ExitToMenuQuiet('main');
    if(vMode === 'rush'){ v45StartBossRushNew(); }
    else if(vMode === 'dungeon'){ v45StartDungeonNew(); }
    else if(stageId){ v45StartStage(stageId, { route: route }); }
  }
}

/* ============================================================
 * 菜单 / 地图 / 交互 / 生命周期
 * ============================================================ */
let _v45MenuLastTs = 0;
function v45DrawMenuPage(){
  const now = performance.now();
  const dt = _v45MenuLastTs ? Math.min(0.1, Math.max(0, (now - _v45MenuLastTs) / 1000)) : 0.016;
  _v45MenuLastTs = now;
  if(V45_UI.toastT > 0){ V45_UI.toastT = Math.max(0, V45_UI.toastT - dt); if(V45_UI.toastT <= 0) V45_UI.toast = null; }
  v45DrawMapPage();
}
function v45ExitToMenuQuiet(targetPage){
  if(G && G.v45){ try{ v45CleanupField(G.v45); }catch(e){} G.v45 = null; }
  MODE = 'menu'; menuPage = targetPage || 'v45map';
  menuModal = null; pauseConfirm = null;
  V45_UI.overlay = null; V45_UI.overlayRects = null; V45_UI.resultRects = null; V45_UI.pauseRects = null;
  V45_UI.drag = null; V45_UI.mobileDetail = false;
  try{ keys = {}; joy.on = false; }catch(e){}
  saveProf();
}
function v45ExitToMap(){
  const v = G && G.v45;
  if(v && v.result && v.result.stageId){ V45_UI.selStage = v.result.stageId; V45_UI.detailStage = v.result.stageId; }
  v45ExitToMenuQuiet('v45map');
  try{ v45EnsureSelection(); }catch(e){}
}
function v45ExitActiveToMap(){
  const v = G && G.v45;
  if(v && !v.finished){
    try{
      if(v.mode === 'rush') v45RushSaveSnapshot();
      else if(v.mode === 'dungeon') v45DungeonSaveSnapshot();
    }catch(e){}
  }
  v45ExitToMap();
}
function v45RestartCurrentStage(){
  const v = G && G.v45; if(!v) return;
  const vMode = v.mode, stageId = v.stageId, route = v.routeId || 'safe';
  v45ExitToMenuQuiet('main');
  if(vMode === 'rush') v45StartBossRushNew();
  else if(vMode === 'dungeon'){ const prof = v45Profile(); prof.dungeonRun = null; v45StartDungeonNew(); }
  else if(stageId) v45StartStage(stageId, { route: route });
}
function v45OnStageBeginHook(v){
  V45_UI.overlay = null; V45_UI.overlayRects = null; V45_UI.resultRects = null; V45_UI.pauseRects = null;
  V45_UI.drag = null; V45_UI.mobileDetail = false;
}
function v45OnStageCleanup(v){
  V45_UI.overlay = null; V45_UI.overlayRects = null; V45_UI.resultRects = null; V45_UI.pauseRects = null;
  V45_UI.drag = null;
}
function v45SaveActiveProgress(){
  const v = G && G.v45; if(!v || v.finished) return;
  if(MODE !== 'playing' && MODE !== 'paused' && MODE !== 'v45overlay') return;
  try{
    if(v.mode === 'rush' && v.rush) v45RushSaveSnapshot();
    else if(v.mode === 'dungeon' && v.dungeon) v45DungeonSaveSnapshot();
  }catch(e){}
}

/* ---------- 捕获阶段：菜单 / 地图 / 覆盖层 / 结算 / 暂停 ---------- */
function v45CapturePointer(p, e){
  if(!SPLASH || !SPLASH.done) return false;
  const v = G && G.v45;
  if(MODE === 'menu'){
    if(menuModal) return false;
    if(menuPage === 'main'){
      try{
        const r = v45StoryEntryRect();
        if(pointInRect(p, r)){
          try{ initAudio(); sfx('pick'); }catch(e2){}
          menuPage = 'v45map'; V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; V45_UI.drag = null;
          v45EnsureSelection();
          return true;
        }
      }catch(e3){}
      return false;
    }
    if(menuPage === 'v45map'){
      try{ initAudio(); }catch(e4){}
      v45MapPointerDown(p);
      return true;
    }
    return false;
  }
  if(MODE === 'v45overlay' && v){
    v45OverlayClick(p);
    return true;
  }
  if((MODE === 'over' || MODE === 'win') && v){
    v45ResultClick(p);
    return true;
  }
  if(MODE === 'paused' && v){
    v45PauseClick(p);
    return true;
  }
  return false;
}
function v45CaptureKey(e, k){
  if(!SPLASH || !SPLASH.done) return false;
  const v = G && G.v45;
  if(MODE === 'menu' && menuPage === 'v45map'){
    if(k === 'escape' || k === 'backspace'){
      if(V45_UI.mobileDetail){ V45_UI.mobileDetail = false; return true; }
      menuPage = 'main'; V45_UI.drag = null;
      try{ sfx('back'); }catch(e2){}
      return true;
    }
    return false;
  }
  if(MODE === 'v45overlay' && v){
    if(k === '1' || k === '2' || k === '3' || k === '4'){
      const ov = V45_UI.overlay, rr = V45_UI.overlayRects;
      const idx = parseInt(k, 10) - 1;
      if(ov && rr && rr.rows && rr.rows[idx]){
        const r = rr.rows[idx];
        if(ov.type === 'dungeon_event') v45DungeonEventChoose(r.id);
        else if(ov.type === 'dungeon_shop') v45DungeonShopBuy(r.idx);
      }
      return true;
    }
    if(k === 'enter' || k === ' '){
      const ov = V45_UI.overlay;
      if(ov && (ov.type === 'dungeon_clear' || ov.type === 'rush_next')) v45OverlayPrimaryAction();
      else if(ov && ov.type === 'dungeon_shop') v45OverlayPrimaryAction();
      return true;
    }
    if(k === 'escape'){
      const ov = V45_UI.overlay;
      if(ov && (ov.type === 'dungeon_clear' || ov.type === 'rush_next')) v45ExitActiveToMap();
      return true;
    }
    return true;
  }
  if((MODE === 'over' || MODE === 'win') && v){
    const res = v.result || {};
    const primary = v45ResultPrimaryId(res);
    if(k === 'escape'){ v45ResultAction('map'); }
    else if(k === 'enter' || k === ' '){ v45ResultAction(primary); }
    else if(k === 'r'){ v45ResultAction('replay'); }
    return true;
  }
  if(MODE === 'paused' && v){
    if(k === 'p' || k === 'escape' || k === ' ' || k === 'enter') v45PauseAction('resume');
    else if(k === 'r') v45PauseAction('restart');
    return true;
  }
  return false;
}

/* ---------- 地图滚动 / 拖拽 / 滚轮 ---------- */
function v45EventCanvasPos(e){
  try{
    const r = cvs.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
    return { x:(e.clientX - r.left) * (W / r.width), y:(e.clientY - r.top) * (H / r.height) };
  }catch(err){ return null; }
}
window.addEventListener('pointermove', function(e){
  if(!V45_UI.drag) return;
  if(MODE !== 'menu' || menuPage !== 'v45map'){ V45_UI.drag = null; return; }
  const p = v45EventCanvasPos(e); if(!p) return;
  e.stopPropagation(); e.preventDefault();
  mouse.x = p.x; mouse.y = p.y;
  try{ v45MapPointerMove(p); }catch(err){}
}, { capture:true, passive:false });
window.addEventListener('pointerup', function(e){
  if(!V45_UI.drag) return;
  if(MODE !== 'menu' || menuPage !== 'v45map'){ V45_UI.drag = null; return; }
  const p = v45EventCanvasPos(e); if(!p){ V45_UI.drag = null; return; }
  e.stopPropagation(); e.preventDefault();
  mouse.x = p.x; mouse.y = p.y;
  try{ v45MapPointerUp(p); }catch(err){ V45_UI.drag = null; }
}, { capture:true });
window.addEventListener('pointercancel', function(e){
  if(!V45_UI.drag) return;
  V45_UI.drag = null; try{ e.stopPropagation(); }catch(err){}
}, { capture:true });
window.addEventListener('wheel', function(e){
  if(!SPLASH || !SPLASH.done) return;
  if(MODE !== 'menu' || menuPage !== 'v45map') return;
  const p = v45EventCanvasPos(e); if(!p) return;
  try{
    const lay = v45MapLayout();
    const dy = e.deltaY * (e.deltaMode === 1 ? 18 : (e.deltaMode === 2 ? 120 : 1));
    if(lay.mobile){
      if(V45_UI.mobileDetail){
        V45_UI.detailScroll = clamp((V45_UI.detailScroll || 0) + dy, 0, V45_UI.detailMaxScroll || 0);
      } else {
        V45_UI.scroll = clamp((V45_UI.scroll || 0) + dy, 0, V45_UI.maxScroll || 0);
      }
      e.preventDefault(); e.stopPropagation();
    } else if(lay.detail && pointInRect(p, lay.detail)){
      V45_UI.detailScroll = clamp((V45_UI.detailScroll || 0) + dy, 0, V45_UI.detailMaxScroll || 0);
      e.preventDefault(); e.stopPropagation();
    } else if(pointInRect(p, lay.tower)){
      V45_UI.scroll = clamp((V45_UI.scroll || 0) + dy, 0, V45_UI.maxScroll || 0);
      e.preventDefault(); e.stopPropagation();
    }
  }catch(err){}
}, { capture:true, passive:false });

/* ---------- 生命周期保存 ---------- */
try{
  window.addEventListener('pagehide', function(){ v45SaveActiveProgress(); });
  window.addEventListener('beforeunload', function(){ v45SaveActiveProgress(); });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) v45SaveActiveProgress(); });
}catch(e){}
setInterval(function(){
  try{
    if(MODE === 'playing' || MODE === 'paused' || MODE === 'v45overlay') v45SaveActiveProgress();
  }catch(e){}
}, 1800);

/* ============================================================
 * startGame 包装：拦截 V45_PENDING
 * ============================================================ */
const __v45OrigStartGame = startGame;
startGame = function(){
  if(!V45_PENDING) return __v45OrigStartGame.apply(this, arguments);
  const pending = V45_PENDING; V45_PENDING = null;
  const prevMode = PROF.mode;
  const prevDaily = (typeof PENDING_DAILY !== 'undefined') ? PENDING_DAILY : null;
  const prevRule = (typeof PENDING_RULE !== 'undefined') ? PENDING_RULE : null;
  const prevCh = (typeof PENDING_CHALLENGE !== 'undefined') ? PENDING_CHALLENGE : null;
  SPLASH.done = true; menuModal = null; pauseConfirm = null;
  try{
    PROF.mode = 'normal';
    try{ if(typeof PENDING_DAILY !== 'undefined') PENDING_DAILY = false; }catch(e2){}
    try{ if(typeof PENDING_RULE !== 'undefined') PENDING_RULE = null; }catch(e3){}
    try{ if(typeof PENDING_CHALLENGE !== 'undefined') PENDING_CHALLENGE = null; }catch(e4){}
    window.__v45Starting = true;
    __v45OrigStartGame.apply(this, arguments);
  } finally {
    window.__v45Starting = false;
    PROF.mode = prevMode;
    try{ if(typeof PENDING_DAILY !== 'undefined') PENDING_DAILY = prevDaily; }catch(e5){}
    try{ if(typeof PENDING_RULE !== 'undefined') PENDING_RULE = prevRule; }catch(e6){}
    try{ if(typeof PENDING_CHALLENGE !== 'undefined') PENDING_CHALLENGE = prevCh; }catch(e7){}
  }
  try{
    if(pending.kind === 'rush') v45BeginRush(pending);
    else if(pending.kind === 'dungeon') v45BeginDungeon(pending);
    else v45BeginPending(pending);
  }catch(err){
    console.error('[V4.5] start pending error', err);
    try{ if(typeof v45Toast === 'function') v45Toast('关卡启动失败：' + (err && err.message ? err.message : err)); }catch(e8){}
  }
  return true;
};
window.__v45Starting = false;

/* ---------- 接管 V4.3 后期覆盖的 drawHUD / drawMenu（保留经典模式原实现） ---------- */
const __v45OrigDrawHUD = drawHUD;
drawHUD = function(){
  if(G && G.v45 && typeof v45DrawHUD === 'function'){ try{ v45DrawHUD(); }catch(err){ console.error('[v45 hud]', err); } return; }
  return __v45OrigDrawHUD.apply(this, arguments);
};
const __v45OrigDrawMenu = drawMenu;
drawMenu = function(){
  if(menuPage === 'v45map'){
    try{ v45DrawMenuPage(); }catch(err){ console.error('[v45 map draw]', err); }
    /* v45 页内 toast 由 v45DrawMenuPage 绘制，不再叠加 drawMenuToast */
    if(typeof drawMenuModal === 'function'){ try{ drawMenuModal(); }catch(e){} }
    if(W >= 860 && !V45_UI.mobileDetail){
      ctx.textAlign = 'right'; ctx.fillStyle = '#999'; ctx.font = '600 12px ' + FONT; ctx.textBaseline = 'middle';
      ctx.fillText('M 静音 · 当前' + (muted ? '已静音' : '有声'), W - 16, H - 14);
    }
    return;
  }
  const ret = __v45OrigDrawMenu.apply(this, arguments);
  if(MODE === 'menu' && menuPage === 'main' && SPLASH.done && !menuModal){
    try{ v45DrawStoryEntry(); }catch(err){ console.error('[v45 story entry]', err); }
  }
  return ret;
};

/* ============================================================
 * 测试 API：window.__abs.v45
 * ============================================================ */
function installV45TestApi(){
  if(!window.__abs) window.__abs = {};
  window.__abs.v45 = {
    version: V45_VERSION,
    openMap: function(){
      SPLASH.done = true; MODE = 'menu'; menuPage = 'v45map';
      V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; V45_UI.scroll = 0; V45_UI.drag = null;
      if(G && G.v45){ try{ v45CleanupField(G.v45); }catch(e){} G.v45 = null; }
      v45EnsureSelection(); return true;
    },
    openMain: function(){ SPLASH.done = true; MODE = 'menu'; menuPage = 'main'; if(G && G.v45){ try{ v45CleanupField(G.v45); }catch(e){} G.v45 = null; } return true; },
    storyRect: function(){ try{ return v45StoryEntryRect(); }catch(e){ return null; } },
    clickStory: function(){ try{ const r = v45StoryEntryRect(); return v45CapturePointer({ x:r.x + r.w / 2, y:r.y + r.h / 2 }, {}); }catch(e){ return false; } },
    mapClickNode: function(id){
      const arr = (V45_UI.rects && V45_UI.rects.nodes) || [];
      const r = arr.find(function(n){ return n.id === id; }); if(!r) return false;
      const p = { x:r.x + r.w / 2, y:r.y + r.h / 2 };
      v45MapPointerDown(p); v45MapPointerUp(p); return true;
    },
    mapClickTool: function(key){
      const arr = (V45_UI.rects && V45_UI.rects.tools) || [];
      const r = arr.find(function(t){ return t.key === key; }); if(!r) return false;
      v45MapToolClick(r); return true;
    },
    mapClickStart: function(){
      const r = V45_UI.rects && V45_UI.rects.start; if(!r) return false;
      v45MapPointerDown({ x:r.x + r.w / 2, y:r.y + r.h / 2 }); return true;
    },
    mapClickRoute: function(routeId){
      const arr = (V45_UI.rects && V45_UI.rects.routes) || [];
      const r = arr.find(function(x){ return x.routeId === routeId; }); if(!r) return false;
      v45MapPointerDown({ x:r.x + r.w / 2, y:r.y + r.h / 2 }); return true;
    },
    mapSelect: function(id){ if(!V45_STAGES[id]) return false; V45_UI.selStage = id; V45_UI.detailScroll = 0; return true; },
    mapCloseDetail: function(){ V45_UI.mobileDetail = false; return true; },
    mapSetScroll: function(v, which){
      if(which === 'detail'){ V45_UI.detailScroll = clamp(v || 0, 0, V45_UI.detailMaxScroll || 0); return V45_UI.detailScroll; }
      V45_UI.scroll = clamp(v || 0, 0, V45_UI.maxScroll || 0); return V45_UI.scroll;
    },
    getState: function(){
      const v = G && G.v45;
      return {
        mode: MODE, page: menuPage, hasV45: !!v,
        vMode: v ? v.mode : null,
        stageId: v ? (v.stageId || null) : null,
        cfg: v && v.cfg ? { stageId:v.cfg.stageId, name:v.cfg.name, mapTheme:v.cfg.mapTheme, isBoss:!!v.cfg.isBoss } : null,
        elapsed: v ? v.elapsed : 0, timeLeft: v ? v.timeLeft : 0,
        hp: G && G.player ? G.player.hp : 0, maxHp: G && G.player ? G.player.maxHp : 0,
        level: G && G.player ? G.player.level : 0, kills: G ? (G.kills || 0) : 0,
        enemies: G ? (G.enemies || []).length : 0,
        objectives: v ? v.objectives.map(function(o){ return { key:o.key, type:o.type, label:o.label, done:!!o.done, progress:o._progress || 0, count:o._countTotal || o.count || 1, elapsed:o.elapsed || 0, text:v45ObjText(o) }; }) : [],
        boss: v && v.bossV45 ? { id:v.bossV45.v45BossId || null, hp:v.bossV45.hp, maxHp:v.bossV45.maxHp, phase:v.bossV45.v45Phase || 1, dead:!!v.bossV45.dead } : null,
        dungeon: v && v.dungeon ? { seed:v.dungeon.seed, index:v.dungeon.index, elapsed:v.dungeon.elapsed || 0, rooms:v.dungeon.rooms.map(function(r){ return { idx:r.idx, type:r.type, name:r.name, theme:r.theme, affix:r.affixId, bossId:r.bossId || null }; }) } : null,
        rush: v && v.rush ? { seed:v.rush.seed, bosses:v.rush.bosses.slice(), index:v.rush.index } : null,
        overlay: V45_UI.overlay ? V45_UI.overlay.type : null,
        result: v && v.result ? { kind:v.result.kind, win:!!v.result.win, stars:v.result.stars, timeSec:v.result.timeSec, cleared:v.result.cleared, roomsCleared:v.result.roomsCleared, seed:v.result.seed, rewards:(v.result.rewards || []).slice(), newUnlocks:(v.result.newUnlocks || []).slice(), reason:v.result.reason || '' } : null,
        rects: V45_UI.resultRects || V45_UI.overlayRects || V45_UI.pauseRects || null,
        map: MODE === 'menu' && menuPage === 'v45map' ? (function(){ try{ const lay = v45MapLayout(); return { rects: V45_UI.rects, selStage: V45_UI.selStage, detailStage: V45_UI.detailStage || null, mobileDetail: !!V45_UI.mobileDetail, scroll: V45_UI.scroll || 0, detailScroll: V45_UI.detailScroll || 0, maxScroll: V45_UI.maxScroll || 0, detailMaxScroll: V45_UI.detailMaxScroll || 0, mobile: !!lay.mobile, lay: lay, toast: V45_UI.toast || null }; }catch(e){ return null; } })() : null
      };
    },
    getProfile: function(){ return v45Profile(); },
    getStage: function(id){ return V45_STAGES[id] || null; },
    stages: function(){ return V45_ALL_LIST.slice(); },
    config: function(){ return { version:V45_VERSION, chapters:V45_CHAPTERS, stages:V45_STAGES, routes:V45_ROUTES, modifiers:V45_MODIFIERS, bosses:V45_BOSSES, affixes:V45_DUNGEON_AFFIX }; },
    startStage: function(id, opts){
      opts = opts || {};
      if(MODE !== 'menu') v45ExitToMenuQuiet('v45map');
      menuPage = 'v45map';
      return v45StartStage(id, opts);
    },
    startRush: function(newRun){
      if(MODE !== 'menu') v45ExitToMenuQuiet('v45map');
      return newRun ? v45StartBossRushNew() : v45StartBossRush();
    },
    startDungeon: function(seed){
      if(MODE !== 'menu') v45ExitToMenuQuiet('v45map');
      return v45StartDungeonNew(seed);
    },
    resumeDungeon: function(){
      if(MODE !== 'menu') v45ExitToMenuQuiet('v45map');
      return v45ResumeDungeon();
    },
    resumeRush: function(){
      if(MODE !== 'menu') v45ExitToMenuQuiet('v45map');
      return v45ResumeRush();
    },
    update: function(dt){ if(MODE === 'playing' && G && G.v45) v45UpdateGame(dt || 0.033); },
    stepMs: function(ms, step){ let t = 0; step = step || 50; const n = Math.ceil((ms || 0) / step); for(let i=0;i<n;i++){ if(MODE === 'playing' && G && G.v45) v45UpdateGame(step / 1000); } return true; },
    god: function(on){ const v = G && G.v45; if(v) v.god = (on === undefined ? true : !!on); return v ? !!v.god : false; },
    damageAll: function(dmg){
      const v = G && G.v45; if(!v || MODE !== 'playing') return 0;
      let n = 0;
      for(const e of G.enemies.slice()){
        if(e.dead) continue;
        try{ damageEnemy(e, dmg || 9999, G.player.x, G.player.y, 0, { weapon:'test' }); n++; }catch(err){ try{ e.hp -= (dmg || 9999); if(e.hp <= 0) killEnemy(e, G.player.x, G.player.y); n++; }catch(e2){} }
      }
      return n;
    },
    killBoss: function(){
      const v = G && G.v45; if(!v || !v.bossV45 || v.bossV45.dead) return false;
      try{ v.bossV45.hp = 0; killEnemy(v.bossV45, G.player.x, G.player.y); return true; }catch(e){ return false; }
    },
    completeObjective: function(key){
      const v = G && G.v45; if(!v) return false;
      let touched = false;
      for(const o of v.objectives){
        if(key && o.key !== key) continue;
        touched = true;
        const total = o._countTotal || o.count || 1;
        if(o.type === 'survive' || o.type === 'defend'){ o.elapsed = total; }
        else if(o.type === 'escort'){ if(v.escort){ v.escort.x = v.escort.targetX; v.escort.y = v.escort.targetY; } o._progress = 99; }
        else if(o.type === 'escape'){ v45ObjAdd(v, o.key, 1); }
        else v45ObjAdd(v, o.key, total);
      }
      return touched;
    },
    killAll: function(){
      const v = G && G.v45; if(!v) return 0;
      let n = 0;
      for(const e of (G.enemies || []).slice()){ if(e.dead) continue; try{ e.hp = 0; killEnemy(e, G.player.x, G.player.y); n++; }catch(err){} }
      return n;
    },
    clickOverlay: function(i){
      const rr = V45_UI.overlayRects, ov = V45_UI.overlay; if(!rr || !ov) return false;
      if(rr.rows && rr.rows[i]){
        const r = rr.rows[i];
        return v45OverlayClick({ x:r.x + r.w / 2, y:r.y + r.h / 2 });
      }
      if(i === (rr.rows ? rr.rows.length : 0) && rr.primary){
        return v45OverlayClick({ x:rr.primary.x + rr.primary.w / 2, y:rr.primary.y + rr.primary.h / 2 });
      }
      if(i === (rr.rows ? rr.rows.length + 1 : 1) && rr.secondary){
        return v45OverlayClick({ x:rr.secondary.x + rr.secondary.w / 2, y:rr.secondary.y + rr.secondary.h / 2 });
      }
      return false;
    },
    clickResult: function(id){
      const rr = V45_UI.resultRects; if(!rr) return false;
      const b = rr.buttons.find(function(x){ return x.id === id; }); if(!b) return false;
      return v45ResultClick({ x:b.x + b.w / 2, y:b.y + b.h / 2 });
    },
    clickPause: function(id){
      const rr = V45_UI.pauseRects; if(!rr) return false;
      const b = rr.buttons.find(function(x){ return x.id === id; }); if(!b) return false;
      return v45PauseClick({ x:b.x + b.w / 2, y:b.y + b.h / 2 });
    },
    unlockAll: function(){
      const prof = v45Profile();
      for(const id of V45_ALL_LIST){ const r = v45StageRec(id, true); r.cleared = true; r.stars = 3; if(!r.repeatClears) r.repeatClears = 1; }
      prof.duckSaved = 3; prof.noDeathStreak = 3; prof.contracts = [1,2,3,4,5];
      if(!prof.chapterNoDamage4) prof.chapterNoDamage4 = {};
      for(const s of v45ChapterStages(4)) prof.chapterNoDamage4[s] = true;
      for(const id of V45_HIDDEN_LIST){ const c = V45_STAGES[id]; if(c && c.unlockKey === 'noDamageCh4'){} }
      saveProf(); return true;
    },
    resetProfile: function(){ PROF.v45 = v45DefProf(); saveProf(); return true; },
    exitToMap: function(){ v45ExitActiveToMap(); return true; },
    pause: function(){ if(G && G.v45 && MODE === 'playing'){ MODE = 'paused'; return true; } return false; },
    resume: function(){ if(G && G.v45 && MODE === 'paused'){ MODE = 'playing'; return true; } return false; }
  };
  return true;
}
window.__v45InstallApi = installV45TestApi;
installV45TestApi();