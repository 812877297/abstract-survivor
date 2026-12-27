/* ==========================================================================
 * V4.6.0 留存专项改造 —— 01_data.js
 * 仅新增 V4.6 数据配置，不改动 V4.5 / 经典模式原有常量
 * ========================================================================== */
const V46_VERSION = '4.6.17';
const V46_SAVE_KEYS = { analytics:'abs_v46_analytics_v1', firstRun:'abs_v46_first_run_v1', adDaily:'abs_v46_ad_daily_v1' };

/* ---------- V4.6.12 经典模式加长（仅经典普通模式生效，隔离无尽/地狱/暴富/摸鱼/每日/闯关/隐藏关） ---------- */
const V46_CLASSIC = {
  enabled: true,
  version: '4.6.17',
  totalTime: 270,
  bossStart: 270,
  stages: [
    { id:1, key:'newbie',   name:'新人入职',   sub:'熟悉工位，先割第一波',       start:0,   end:45,  color:'#7ED957' },
    { id:2, key:'overtime', name:'加班预热',   sub:'主管突击检查，清理补给',     start:45,  end:90,  color:'#FFD23F' },
    { id:3, key:'kpi',      name:'KPI危机',    sub:'KPI 审判官登场，限时击杀',   start:90,  end:145, color:'#FF9F1C' },
    { id:4, key:'client',   name:'甲方围剿',   sub:'甲方爸爸来改需求了',         start:145, end:200, color:'#FF5B5B' },
    { id:5, key:'berserk',  name:'全员暴走',   sub:'全员加速，精英双人组',       start:200, end:250, color:'#FF3B30' },
    { id:6, key:'board',    name:'董事会审判', sub:'终极备战，周一即将降临',     start:250, end:270, color:'#B388FF' }
  ],
  // 阶段附加倍率（相对原版当前时间成长结果，不替换原公式）
  stageMul: [
    { hp:1.00, dmg:1.00, sp:1.00, spawn:1.00, cap:24 },
    { hp:1.04, dmg:1.03, sp:1.00, spawn:1.00, cap:32 },
    { hp:1.10, dmg:1.06, sp:1.02, spawn:1.06, cap:38 },
    { hp:1.16, dmg:1.10, sp:1.04, spawn:1.10, cap:42 },
    { hp:1.22, dmg:1.14, sp:1.06, spawn:1.16, cap:46 },
    { hp:1.25, dmg:1.16, sp:1.08, spawn:1.08, cap:40 }
  ],
  bossCap: 32,
  rewards: {
    45:  { gold:10, heal:0.08 },
    90:  { gold:15, heal:0.00 },
    145: { gold:20, heal:0.08 },
    200: { gold:25, heal:0.10 },
    250: { gold:30, heal:0.10 },
    260: { gold:0,  heal:0.00 }
  },
  rewardsInfo: {
    45:  { name:'新人奖金',       desc:'G+10 · 回血 8%' },
    90:  { name:'加班补贴',       desc:'G+15 · 经验豆 ×6' },
    145: { name:'KPI 奖金',       desc:'G+20 · 回血 8% · 阶段宝箱' },
    200: { name:'甲方赔偿金',     desc:'G+25 · 回血 10%' },
    250: { name:'暴走奖励',       desc:'G+30 · 回血 10% · 稀有宝箱' },
    260: { name:'终极战前补给',   desc:'回血 12% · 短暂无敌 · 攻速提升 10 秒' }
  },
  boss: {
    name:'终极周一 · 最后的加班',
    hpBase:42000, hpPerLevel:700, hpMax:72000,
    warnAt:265, startAt:270,
    phase2:0.70, phase3:0.30,
    sp:54, dmg:38, xp:300,
    rageSp:88, rageT:12,
    bomb: { count:3, r:90, warn:1.2, dmg:16, cd:8 },
    nameCall: { r:115, warn:1.0, dmg:20, cd:6.5, maxStreak:2 },
    final: { count:9, speed:210, dmg:18, warn:1.4, cd:9, maxShots:1 },
    hazardCap:12, eprojCap:80
  },
  berserk: { at:215, until:235, spawnMul:1.18, spMul:1.08, eliteEvery:8 },
  fateTimes: { newbie:[38, 90, 190], veteran:[40, 100, 200] },
  eventIntervalMin: 32,
  eventIntervalMax: 42,
  // 固定事件时间轴（顺序执行、每局各触发一次）
  events: [
    { id:'first_order',     t:8,   name:'新人第一单' },
    { id:'first_ot',        t:20,  name:'第一批加班怪' },
    { id:'wave1',           t:35,  name:'第一轮怪潮' },
    { id:'juan_team',       t:60,  name:'卷王小队' },
    { id:'supervisor',      t:75,  name:'主管突击' },
    { id:'kpi_warn',        t:105, name:'KPI 预警' },
    { id:'kpi_trial',       t:120, name:'KPI 审判' },
    { id:'kpi_wave',        t:135, name:'KPI 怪潮' },
    { id:'client_change',   t:160, name:'甲方改需求' },
    { id:'client_siege',    t:175, name:'甲方围剿' },
    { id:'supervisor_raid', t:190, name:'监工来袭' },
    { id:'all_berserk',     t:215, name:'全员暴走' },
    { id:'elite_duo',       t:230, name:'精英双人组' },
    { id:'final_wave',      t:245, name:'最终怪潮' },
    { id:'board_elite',     t:260, name:'董事会通知' },
    { id:'boss_warn',       t:265, name:'最终预警' },
    { id:'boss',            t:270, name:'Boss 周一' }
  ]
};

/* ---------- V4.6.11 走路动画速度：整体放慢并与实际移动速度按比例同步，风火轮独立再放慢 ---------- */
const V46_WALK_ANIM = {
  baseSpeed: 240,    // 玩家基础移动速度 px/s（p.speed 默认值）
  rate: 0.35,        // 身体/烟尘动画整体倍率（随实际移速缩放）
  wheelSpinMul: 0.36, // V4.6.11：风火轮旋转独立倍率，基础移速下约 0.60 圈/秒（腿交替约 3.6 次/秒）
  minRatio: 0.35,    // 极端减速时保留最低动画频率
  maxRatio: 1.8      // 极端加速时避免动画糊成一片
};

/* ---------- V4.6.9 弹射物可读性调优：拖鞋再降速、降转速、单向飞出不再回旋 ---------- */
const V46_SLIPPER_TUNING = {
  speed: 280,        // 普通拖鞋飞行速度（V4.6.7 390 → V4.6.9 280，原版 660）
  evoSpeed: 260,     // 如来神拖飞行速度（V4.6.7 360 → V4.6.9 260，原版 560）
  spinMul: 0.5,      // 自转速度倍率（原 14 rad/s → 约 7 rad/s）
  noReturn: true,    // 飞到最大射程直接消散，不再回头飞向玩家（避免被误认成怪物）
  trail: true,       // 绘制暖色飞行尾迹与柔光
  trailLen: 36,
  trailLenEvo: 48
};

/* ---------- V4.6.1 前期爽感：试用期狂暴 + 脆皮怪潮 + 连杀爆发 ---------- */
const V46_HYPE = {
  duration: 30,        // 开局 Buff 持续秒数（V4.6.8：45 → 30）
  xpMul: 0.35,         // Buff 期间经验倍率（V4.6.15：1.0 → 0.35，前 30 秒升级入「待选」胶囊，实测约 3 次，不自动选也不连弹打断）
  cdMul: 0.62,         // Buff 期间武器冷却倍率（攻速约 +61%）
  dmgMul: 1.15,        // Buff 期间武器伤害倍率
  magnetBonus: 36,     // Buff 期间额外拾取范围
  packStart: 1.2,      // 第一波脆皮怪时间
  packInterval: 2.4,   // 之后每 2.4 秒一波，保持同屏持续有怪可割
  maxPacks: 12,        // 最多 12 波（到 27.6s，与 30 秒狂暴窗口对齐）
  v45PackInterval: 4.6,// V4.5 剧情模式：更稀疏的小波怪潮，保留关卡目标节奏
  v45MaxPacks: 6,      // 剧情模式最多 6 波（共 26 只），避免 1-1 击杀关几秒被冲完
  packWindow: 30,      // 超过 30 秒不再补波
  maxEarlyAlive: 24,   // 场上同时存在的脆皮怪上限，避免卡顿/围杀
  hpMul: 0.42,         // 脆皮怪生命倍率（开局基本一刀一个）
  dmgMulMob: 0.30,     // 脆皮怪接触伤害倍率
  speedMulMob: 0.9,
  radiusMulMob: 0.9,
  burstEvery: 15,      // 每 15 连杀触发一次「绷不住了」清场爆发
  burstRadius: 170,
  burstLvlDmg: 12,
  burstBaseDmg: 24
};

/* ---------- 命运卡（8 张，每局至少一次随机三选一） ---------- */
const V46_FATES = [
  { id:'salary',     name:'工资翻倍',   glyph:'薪', color:'#FFD23F', rarity:'rare',   buff:'金币获取 ×2',                    debuff:'怪物伤害 +12%' },
  { id:'slipper',    name:'拖鞋成精',   glyph:'拖', color:'#F5A623', rarity:'common', buff:'拖鞋弹射 +1 只，射程 +20%',       debuff:'移动速度 -12%' },
  { id:'moyu',       name:'全员摸鱼',   glyph:'鱼', color:'#2ED3B7', rarity:'common', buff:'怪物移动速度 -12%',               debuff:'经验获取 -15%' },
  { id:'monitor',    name:'主管监控',   glyph:'监', color:'#A855F7', rarity:'epic',   buff:'监控区域内经验 +30%',             debuff:'监控区域内受到伤害 +20%' },
  { id:'programmer', name:'程序员觉醒', glyph:'键', color:'#4D96FF', rarity:'rare',   buff:'键盘命中 25% 触发连锁小爆炸',     debuff:'最大生命 -10%' },
  { id:'yearEnd',    name:'年终奖',     glyph:'奖', color:'#FF9F1C', rarity:'epic',   buff:'精英/BOSS 经验与掉金 +50%',       debuff:'精英移动速度 +10%' },
  { id:'crazy',      name:'疯狂加班',   glyph:'班', color:'#FF6B35', rarity:'rare',   buff:'怪物数量 +25%，经验 +25%',        debuff:'怪物伤害 +8%' },
  { id:'license',    name:'摸鱼许可证', glyph:'证', color:'#22C55E', rarity:'rare',   buff:'受伤 30% 概率闪避并短暂无敌',     debuff:'金币获取 -10%' }
];
const V46_FATE_MAP = {};
V46_FATES.forEach(function(f){ V46_FATE_MAP[f.id] = f; });

/* ---------- 随机事件（8 个，含开始/进行/完成/失败状态） ---------- */
const V46_EVENTS = [
  { id:'boss_check',    name:'主管突击检查', glyph:'查', color:'#FF3B30', dur:9,  kind:'survive', desc:'撑过 9 秒检查！反杀主管有额外奖励',       reward:{ gold:18, xp:30 }, interval:26 },
  { id:'payday',        name:'工资到账',     glyph:'薪', color:'#FFD23F', dur:8,  kind:'collect', count:3, label:'工资条', glyphItem:'条', desc:'收集 3 张工资条', reward:{ gold:25, xp:20 }, interval:24 },
  { id:'printer_rage',  name:'打印机暴走',   glyph:'印', color:'#4D96FF', dur:10, kind:'collect', count:4, label:'暴走打印机', glyphItem:'印', desc:'拍爆 4 台暴走打印机', reward:{ gold:12, xp:40 }, interval:26 },
  { id:'client_req',    name:'甲方改需求',   glyph:'改', color:'#A855F7', dur:9,  kind:'survive', desc:'顶住新增需求怪潮，坚持 9 秒',             reward:{ gold:20, xp:30 }, interval:28 },
  { id:'all_ot',        name:'全员加班',     glyph:'班', color:'#FF6B35', dur:10, kind:'kill', count:6, label:'加班怪', desc:'击败 6 只加班怪', reward:{ gold:16, xp:35 }, interval:26 },
  { id:'moyu_time',     name:'摸鱼时间',     glyph:'鱼', color:'#2ED3B7', dur:10, kind:'stay', goal:2.5, radius:120, desc:'在摸鱼圈里停留 2.5 秒回血',            reward:{ gold:18, heal:0.18 }, interval:26 },
  { id:'year_end',      name:'年终奖',       glyph:'奖', color:'#FFD23F', dur:8,  kind:'pickup', count:1, label:'年终奖红包', glyphItem:'奖', desc:'抢到金色年终奖红包',                  reward:{ gold:40, xp:35 }, interval:28 },
  { id:'system_crash',  name:'系统崩溃',     glyph:'崩', color:'#EF4444', dur:10, kind:'collect', count:3, label:'报错弹窗', glyphItem:'!', desc:'收集 3 个报错弹窗并躲开危险区',       reward:{ gold:15, item:true }, interval:30 }
];
const V46_EVENT_MAP = {};
V46_EVENTS.forEach(function(e){ V46_EVENT_MAP[e.id] = e; });

/* ---------- 场景互动物件（6 类，按主题 / 关卡配置投放） ---------- */
const V46_PROPS = {
  printer:  { id:'printer',  name:'打印机',     glyph:'印', color:'#4D96FF', cd:22, desc:'拍爆打印机，掉落经验豆' },
  vending:  { id:'vending',  name:'自动售货机', glyph:'售', color:'#FF6B35', cd:20, desc:'花 G8 抽随机道具 / 回血' },
  coffee:   { id:'coffee',   name:'咖啡机',     glyph:'咖', color:'#8B5CF6', cd:24, desc:'攻速 +40%，持续 8 秒' },
  elevator: { id:'elevator', name:'电梯',       glyph:'梯', color:'#22D3EE', cd:30, desc:'本局击杀≥10 换层：护盾 + 经验' },
  computer: { id:'computer', name:'电脑',       glyph:'电', color:'#22C55E', cd:26, desc:'随机临时增益' },
  cabinet:  { id:'cabinet',  name:'文件柜',     glyph:'柜', color:'#F59E0B', cd:28, desc:'翻出资源，可能惊动精英' }
};
const V46_PROPS_BY_THEME = {
  office: ['printer', 'vending', 'coffee'],
  hell:   ['printer', 'coffee', 'cabinet'],
  beach:  ['vending', 'coffee', 'cabinet'],
  cyber:  ['computer', 'printer', 'elevator'],
  board:  ['cabinet', 'computer', 'elevator']
};

/* ---------- 五大流派构筑（各 3 级，升级三选一里真实生效） ---------- */
const V46_BUILDS = {
  slipper: {
    id:'slipper', name:'拖鞋流', glyph:'拖', color:'#F5A623', tag:'流派构筑', max:3,
    desc:'多重弹射 · 追踪 · 穿透飞击',
    tiers:[
      '拖鞋流 Lv1：拖鞋射程 +20%、伤害 +12%，每次额外 +1 只拖鞋',
      '拖鞋流 Lv2：拖鞋获得自动追踪，射程与伤害继续提升',
      '拖鞋流 Lv3：每次再 +1 只拖鞋，拖鞋更大更痛'
    ]
  },
  keyboard: {
    id:'keyboard', name:'键盘流', glyph:'键', color:'#4D96FF', tag:'流派构筑', max:3,
    desc:'连锁 · 范围轰炸 · 暴击',
    tiers:[
      '键盘流 Lv1：键盘穿透 +1、伤害 +12%，弹体更大',
      '键盘流 Lv2：键盘命中 25% 触发连锁小爆炸',
      '键盘流 Lv3：穿透再 +1，连锁爆炸概率提升到 50%，暴击率 +8%'
    ]
  },
  moyu: {
    id:'moyu', name:'摸鱼流', glyph:'鱼', color:'#2ED3B7', tag:'流派构筑', max:3,
    desc:'站立回血 · 反伤 · 摸鱼脉冲',
    tiers:[
      '摸鱼流 Lv1：站立不动时每秒回复 1.5 生命',
      '摸鱼流 Lv2：站立减伤 25%，受击反伤周围敌人',
      '摸鱼流 Lv3：回血效率 ×2，站立每 2.5 秒释放摸鱼脉冲清场'
    ]
  },
  scam: {
    id:'scam', name:'诈骗流', glyph:'骗', color:'#FFD23F', tag:'流派构筑', max:3,
    desc:'金币转化伤害 · 金币掉落 · 击杀奖励',
    tiers:[
      '诈骗流 Lv1：金币转化为伤害（每 1 金币 +0.4%，上限 +80%）',
      '诈骗流 Lv2：击杀 35% 概率额外掉落金币',
      '诈骗流 Lv3：每次击杀额外 +2 金币并回复 1 生命'
    ]
  },
  rage: {
    id:'rage', name:'暴走流', glyph:'暴', color:'#FF3B30', tag:'流派构筑', max:3,
    desc:'低血高攻 · 攻速 · 暴击',
    tiers:[
      '暴走流 Lv1：生命低于 50% 时伤害 +25%',
      '暴走流 Lv2：低血时攻速 +25%、暴击率 +10%',
      '暴走流 Lv3：低血伤害提升至 +75%，造成伤害回复 2% 生命'
    ]
  }
};
const V46_BUILD_IDS = ['slipper', 'keyboard', 'moyu', 'scam', 'rage'];

/* ---------- 新手 30 秒时间轴（仅对新玩家启用，重复玩家不强行喂节奏） ---------- */
const V46_TIMELINE = {
  moveHintUntil: 4.0,
  firstKillAt: 1.2,
  firstDropAt: 2.9,
  firstFateAt: 5.4,
  firstLevelFallbackAt: 8.6,
  firstEventAt: 12.6,
  firstEliteAt: 21.0,
  veteranFateAt: 15.0,
  veteranEventAt: 17.0,
  eventIntervalMin: 24,
  eventIntervalMax: 32
};

/* ---------- 广告位抽象接口（网页测试环境：明确标记模拟，不伪装真实广告成功） ---------- */
const V46_ADS = {
  provider: 'web-mock-test-env',
  isMock: true,
  label: '测试环境模拟广告',
  available: function(){ return true; },
  show: function(slot, onWatch, onClose){
    // 真实 SDK 接入点：小游戏平台 / 广告联盟在此替换实现。
    // 当前网页版只提供模拟流程，由 UI 层显示倒计时并明确标注“测试环境模拟广告”。
    return { slot: slot, mode: 'mock', onWatch: onWatch, onClose: onClose };
  }
};

/* ---------- 小工具 ---------- */
function v46Now(){ return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
function v46Pad2(n){ return n < 10 ? ('0' + n) : String(n); }
function v46Today(){ const d = new Date(); return d.getFullYear() + '-' + v46Pad2(d.getMonth() + 1) + '-' + v46Pad2(d.getDate()); }
function v46ReadJson(key, fallback){
  try{ const raw = localStorage.getItem(key); if(!raw) return fallback; const v = JSON.parse(raw); return v == null ? fallback : v; }catch(e){ return fallback; }
}
function v46WriteJson(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); return true; }catch(e){ return false; } }