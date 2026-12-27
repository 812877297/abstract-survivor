# -*- coding: utf-8 -*-
"""V4.6.30 Muse 体验反馈修复：难度节奏 / 锁定透明 / 连战备战 / 每日规则 / 剧情分母 / 模式机制 / 可读性"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label=''):
        nonlocal s
        n = s.count(a)
        if n != 1:
            raise ValueError(('quality30', label or a[:80], n))
        s = s.replace(a, b)

    # 1) 版本号
    patch("const APP_VERSION = '4.6.29';", "const APP_VERSION = '4.6.30';", 'version')

    # 2) 武器进化：被动门槛 3 -> 2（武器仍需 8 级，保留最高 8 级设计）
    patch("  evoPassiveLv: 3,          // 武器进化所需对应被动等级（GDD 建议 ≥3）",
          "  evoPassiveLv: 2,          // 武器进化所需对应被动等级（V4.6.30 下调，单局更易达成 8 级 + 被动 2 级）", 'evoPassiveLv')
    patch("['武器进化', '武器升到 8 级 + 对应被动升到 3 级 → 自动进化为终极形态。'],",
          "['武器进化', '武器升到 8 级 + 对应被动升到 2 级 → 自动进化为终极形态。'],", 'guide evo')

    # 3) 每日规则文案：禁用随机升级 -> 升级固定三选一（命运卡照常）
    patch("  { id:'no_random', name:'禁用随机升级', glyph:'定', desc:'升级三选一固定为 破防 / 急急急 / 红温' },",
          "  { id:'no_random', name:'升级固定三选一', glyph:'定', desc:'升级三选一固定为 破防 / 急急急 / 红温（命运卡照常出现）' },", 'daily no_random')

    # 4) 今日工单：不死亡通关 -> 任意模式单局存活 90 秒（保留 id 兼容旧存档）
    patch("  { id:'nodeath', key:'noDeathWin',  glyph:'赢', color:'#FFD23F', text:'不死亡通关一次',            target:1,   reward:100 },",
          "  { id:'nodeath', key:'survive90',   glyph:'存', color:'#FFD23F', text:'任意模式单局存活 90 秒',      target:1,   reward:80 },", 'daily nodeath')

    # 5) 模式说明补全新机制
    patch("  { id:'rich',    name:'暴富模式', glyph:'富', color:'#FFD23F', desc:'金币掉落 ×3、宝箱刷得飞快，按 B / 点金币可随时花金币买临时强化。' },",
          "  { id:'rich',    name:'暴富模式', glyph:'富', color:'#FFD23F', desc:'金币 ×3、宝箱加速；按 B / 点顶部金币进商店，消费返利 25%，每 10 秒发金币利息。' },", 'rich desc')
    patch("  { id:'moyu',    name:'摸鱼挑战', glyph:'鱼', color:'#2ED3B7', desc:'伤害只剩 35%，血更厚一点，别硬刚，靠走位活得越久金币奖励越多。' },",
          "  { id:'moyu',    name:'摸鱼挑战', glyph:'鱼', color:'#2ED3B7', desc:'伤害只剩 35%，站进「摸鱼点」回血并提升 15% 伤害；边摸边苟，活得越久金币越多。' },", 'moyu desc')
    patch("      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，边打边赚金币（B 打开临时强化商店）',\n      desc:'经典模式：150 秒迎战 BOSS「周一」，金币 ×3、宝箱加速，B 键打开临时强化商店。'",
          "      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，边打边赚金币（B / 点金币开店，消费返利 25%）',\n      desc:'经典模式：150 秒迎战 BOSS「周一」，金币 ×3、宝箱加速；B 键或点金币开商店，消费返利 25%，每 10 秒结算金币利息。'", 'rich cfg')
    patch("      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，边走边赚金币（每存活 10 秒 +G3）',\n      desc:'经典模式：150 秒迎战 BOSS「周一」，每存活 10 秒 +G3，摸鱼也能变强。'",
          "      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，站进摸鱼点回血增伤（每存活 10 秒 +G3）',\n      desc:'经典模式：150 秒迎战 BOSS「周一」，场上刷新摸鱼点（站内回血、伤害 +15%），每存活 10 秒 +G3。'", 'moyu cfg')

    # 6) 模式页：锁定模式显示解锁条件/进度
    old = """    if(!narrow){  uiPill(meta.time, tx + 196, r.y + 9, UI.CYAN, { fs: 10.5, h: 22, px: 12 }); uiPill(meta.reward, tx + 196 + Math.min(130, meta.time.length * 11 + 34), r.y + 9, UI.GOLD, { fs: 10.5, h: 22, px: 12 }); }
    uiWrap(m.desc, tx, r.y + 36, tw, Math.min(16, r.h * 0.23), 600, Math.min(12.5, r.w * 0.021), locked ? '#8F89A8' : UI.SUB, 'left', 2);
    if(narrow){
      uiPill(meta.reward, tx, r.y + r.h - 24, locked ? '#6F6A86' : UI.GOLD, { fs: 10, h: 19, px: 9 });
      uiStars(meta.stars, tx + Math.min(126, tw * 0.62), r.y + r.h - 14, 10);
    }"""
    new = """    if(!narrow && !locked){  uiPill(meta.time, tx + 196, r.y + 9, UI.CYAN, { fs: 10.5, h: 22, px: 12 }); uiPill(meta.reward, tx + 196 + Math.min(130, meta.time.length * 11 + 34), r.y + 9, UI.GOLD, { fs: 10.5, h: 22, px: 12 }); }
    if(locked){
      const li = v4630ModeLockInfo(m.id);
      const lx2 = tx, lw2 = r.w - (tx - r.x) - 78;
      uiCenterText(li.cond, lx2, r.y + (narrow ? 40 : 42), lw2, 800, Math.min(12, r.w * 0.021), '#FFD27A', 'left');
      uiCenterText(li.progress, lx2, r.y + (narrow ? 58 : 60), lw2, 700, Math.min(11.5, r.w * 0.02), '#C4B5FD', 'left');
      if(narrow) uiCenterText('解锁后可从「选择模式」进入', lx2, r.y + 75, lw2, 600, 10, '#8F89A8', 'left');
    } else {
      uiWrap(m.desc, tx, r.y + 36, tw, Math.min(16, r.h * 0.23), 600, Math.min(12.5, r.w * 0.021), UI.SUB, 'left', 2);
      if(narrow){
        uiPill(meta.reward, tx, r.y + r.h - 24, UI.GOLD, { fs: 10, h: 19, px: 9 });
        uiStars(meta.stars, tx + Math.min(126, tw * 0.62), r.y + r.h - 14, 10);
      }
    }"""
    patch(old, new, 'modes locked view')

    # 7) 所有入口禁止静默回退
    patch("""function pickMode(m){
  if(m.locked && m.locked()){ sfx('deny'); return; }
  PROF.mode = m.id; saveProf(); sfx('pick');
}""", """function pickMode(m){
  if(m.locked && m.locked()){
    const li = v4630ModeLockInfo(m.id);
    try{ showMenuToast('该模式尚未解锁：' + li.cond + ' · ' + li.progress, '#FFD23F'); }catch(e){}
    sfx('deny'); return;
  }
  PROF.mode = m.id; saveProf(); sfx('pick');
}""", 'pickMode')
    patch("  const m = modeDef(PROF.mode || 'normal');\n  if(!m || (m.locked && m.locked())) PROF.mode = 'normal';",
          """  const m = modeDef(PROF.mode || 'normal');
  if(!m || (m.locked && m.locked())){
    const li = v4630ModeLockInfo(m ? m.id : 'endless');
    menuPage = 'modes';
    try{ showMenuToast('该模式尚未解锁：' + li.cond + ' · ' + li.progress, '#FFD23F'); }catch(e){}
    sfx('deny'); MODE = 'menu'; return;
  }""", 'quickStart locked')
    patch("""  PENDING_DAILY = false; PENDING_RULE = null; PENDING_CHALLENGE = null;
  RULE_PICK.list = rollRuleCards(); RULE_PICK.sel = 0;
  MODE = 'rulepick';""", """  PENDING_DAILY = false; PENDING_RULE = null; PENDING_CHALLENGE = null;
  const _m30r = modeDef(PROF.mode || 'normal');
  if(_m30r && _m30r.locked && _m30r.locked()){
    const li = v4630ModeLockInfo(_m30r.id);
    menuPage = 'modes'; MODE = 'menu';
    try{ showMenuToast('该模式尚未解锁：' + li.cond + ' · ' + li.progress, '#FFD23F'); }catch(e){}
    try{ sfx('deny'); }catch(e){}
    return;
  }
  RULE_PICK.list = rollRuleCards(); RULE_PICK.sel = 0;
  MODE = 'rulepick';""", 'requestStart locked')
    patch("""function startGame(){
  fairStream2=fair2;""", """function startGame(){
  if(!PENDING_CHALLENGE && !PENDING_DAILY && !launch2 && !window.__v45Starting){
    const _m30s = modeDef(PROF.mode || 'normal');
    if(_m30s && _m30s.locked && _m30s.locked()){
      const li = v4630ModeLockInfo(_m30s.id);
      menuPage = 'modes'; MODE = 'menu';
      try{ showMenuToast('该模式尚未解锁：' + li.cond + ' · ' + li.progress, '#FFD23F'); }catch(e){}
      try{ sfx('deny'); }catch(e){}
      return;
    }
  }
  fairStream2=fair2;""", 'startGame locked')

    # 8) 战前准备文案与移动端按钮字号
    patch("  drawBackBtn(); drawPageTitle('战前准备', '模式 · 地图 · 角色已就绪，确认后马上开割');",
          "  drawBackBtn(); drawPageTitle('战前准备', '可更换模式 / 地图 / 角色 / 初始武器，确认后开割');", 'prep title')
    patch("""  uiButton(mr.mode, '换模式', 'ghost', 12.5);
  uiButton(mr.map, '换地图', 'ghost', 12.5);
  uiButton(mr.char, '换角色', 'ghost', 12.5);
  if(mr.weapon) uiButton(mr.weapon, '换武器', 'ghost', 12.5);""", """  const bf30 = mobile ? 11.2 : 12.5;
  uiButton(mr.mode, '换模式', 'ghost', bf30);
  uiButton(mr.map, '换地图', 'ghost', bf30);
  uiButton(mr.char, '换角色', 'ghost', bf30);
  if(mr.weapon) uiButton(mr.weapon, '换武器', 'ghost', bf30);""", 'prep buttons')
    patch("  uiCenterText('自定义开局 ›', cb.x + cb.w / 2, cb.y + cb.h / 2 + 1, cb.w - 10, 800, Math.min(13, cb.h * 0.36), UI.TEXT, 'center');",
          "  uiCenterText('战前准备 ›', cb.x + cb.w / 2, cb.y + cb.h / 2 + 1, cb.w - 10, 800, Math.min(13, cb.h * 0.36), UI.TEXT, 'center');", 'custom label home')
    patch(" enamel21(l.custom,'自定义',2);", " enamel21(l.custom,'战前准备',2);", 'custom label deck')
    patch("  line('点选开局 · 提高对应卡出现机会',46);",
          "  line('点选即开正常局 · 仅提升对应卡概率，不改规则',46);", 'plan subtitle')

    # 9) 剧情额外目标分母 + 路线额外补给不再冒充 bonus 挑战物
    patch("  v.stats.bonusTotal = (cfg.bonus ? cfg.bonus.count : 0) + (route.extraBonus || 0);",
          "  v.stats.bonusTotal = cfg.bonus ? cfg.bonus.count : 0; // V4.6.30：额外补给不计入额外挑战物分母", 'bonusTotal')
    patch("""  if(cfg.bonus && cfg.bonus.count > 0 && (v.route.extraBonus || 0) > 0){
    for(let i=0;i<v.route.extraBonus;i++){
      const a = 2.4 + i * 1.1;
      v45SpawnPickup('bonus', Math.cos(a) * 165, Math.sin(a) * 140, { label:'路线额外挑战物', glyph:cfg.bonus.glyph || '★', color:cfg.bonus.color || '#FFD23F' });
    }
  }
""", "  // V4.6.30：奖励路线的额外补给已在开局生成（item/supply），不再生成 bonus 挑战物\n", 'extra bonus block')

    # 10) 剧情/秘境/连战累计击杀与战绩入库
    patch("""  const prof = v45Profile();
  const beforeUnlocked = v45UnlockedMap(prof);""", """  const prof = v45Profile();
  if(!v._v4630StatBank){
    v._v4630StatBank = true;
    try{
      const st = prof.stats || (prof.stats = { kills:0, time:0, elites:0, combo:0, dmg:0, chests:0, rage:0, gold:0 });
      st.kills = (st.kills || 0) + (G.kills || 0);
      st.time = (st.time || 0) + (v.elapsed || 0);
      st.elites = (st.elites || 0) + (v.stats.elitesKilled || 0);
      st.combo = Math.max(st.combo || 0, G.maxCombo || 0);
      st.dmg = (st.dmg || 0) + Math.round(G.dmgDone || 0);
      const isFinalRoom = v.mode !== 'dungeon' || !v.dungeon || (v.dungeon.index === 3 && won);
      if(isFinalRoom){ prof.totalRuns = (prof.totalRuns || 0) + 1; if(won) prof.totalWins = (prof.totalWins || 0) + 1; }
    }catch(e){}
  }
  const beforeUnlocked = v45UnlockedMap(prof);""", 'v45 stat bank')

    # 11) BOSS 连战入口：先走战前确认弹窗
    patch("  if(tb.key === 'rush'){ v45StartBossRush(); return; }",
          "  if(tb.key === 'rush'){ v4630OpenRushPrep(); return; }", 'rush prep entry')

    # 12) 剧情 1-1 提高密度
    patch("  duration:180, enemies:['韭','卷'], spawnRate:1.55, spawnPool:['韭','韭','韭','卷'],\n  spawnWaves:[{t:0, units:[['韭',6]]},{t:20, units:[['韭',8],['卷',2]]},{t:50, units:[['韭',10],['卷',3]]},{t:90, units:[['韭',8],['钟',3]]},{t:125, units:[['韭',10],['卷',4]]}],",
          "  duration:180, enemies:['韭','卷'], spawnRate:1.95, spawnPool:['韭','韭','韭','卷'],\n  spawnWaves:[{t:0, units:[['韭',7]]},{t:15, units:[['韭',8],['卷',2]]},{t:35, units:[['韭',10],['卷',3]]},{t:60, units:[['韭',10],['钟',3]]},{t:85, units:[['韭',12],['卷',4]]},{t:110, units:[['韭',12],['钟',4]]},{t:135, units:[['韭',10],['卷',5]]}],", 'story 1-1')

    # 13) 经典模式 60-90 秒难度与阶段奖励
    patch("""  stageMul: [
    { hp:1.00, dmg:1.00, sp:1.00, spawn:1.00, cap:24 },
    { hp:1.04, dmg:1.03, sp:1.00, spawn:1.00, cap:32 },
    { hp:1.10, dmg:1.06, sp:1.02, spawn:1.06, cap:38 },
    { hp:1.16, dmg:1.10, sp:1.04, spawn:1.10, cap:42 },
    { hp:1.22, dmg:1.14, sp:1.06, spawn:1.16, cap:46 },
    { hp:1.25, dmg:1.16, sp:1.08, spawn:1.08, cap:40 }
  ],""", """  stageMul: [
    { hp:1.00, dmg:1.00, sp:1.00, spawn:1.00, cap:20 },
    { hp:1.02, dmg:1.00, sp:1.00, spawn:0.92, cap:26 },
    { hp:1.06, dmg:1.03, sp:1.00, spawn:0.96, cap:30 },
    { hp:1.12, dmg:1.07, sp:1.02, spawn:1.02, cap:36 },
    { hp:1.20, dmg:1.12, sp:1.04, spawn:1.10, cap:42 },
    { hp:1.24, dmg:1.15, sp:1.06, spawn:1.08, cap:40 }
  ],""", 'stageMul')
    patch("""  rewards: {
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
  },""", """  rewards: {
    45:  { gold:10, heal:0.14 },
    90:  { gold:15, heal:0.12 },
    145: { gold:20, heal:0.14 },
    200: { gold:25, heal:0.14 },
    250: { gold:30, heal:0.16 },
    260: { gold:0,  heal:0.15 }
  },
  rewardsInfo: {
    45:  { name:'新人奖金',       desc:'G+10 · 回血 14%' },
    90:  { name:'加班补贴',       desc:'G+15 · 回血 12% · 经验豆 ×6' },
    145: { name:'KPI 奖金',       desc:'G+20 · 回血 14% · 阶段宝箱' },
    200: { name:'甲方赔偿金',     desc:'G+25 · 回血 14%' },
    250: { name:'暴走奖励',       desc:'G+30 · 回血 16% · 稀有宝箱' },
    260: { name:'终极战前补给',   desc:'回血 15% · 短暂无敌 · 攻速提升 10 秒' }
  },""", 'classic rewards')

    # 14) 固定事件：60-135 秒减负
    patch("""  } else if(id === 'juan_team'){
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷','卷','卷','卷','卷','卷','卷'], { rdMin: 205, rdMax: 280 });
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭','韭'], { rdMin: 190, rdMax: 250 });
    v46Toast('卷王小队登场：小心它们冲锋！', '#FF5B5B');
    v46Sfx('warn');""", """  } else if(id === 'juan_team'){
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷','卷','卷'], { rdMin: 215, rdMax: 285, mob:{ hpMul:0.85, dmgMul:0.85 } });
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭'], { rdMin: 200, rdMax: 260, mob:{ hpMul:0.8, dmgMul:0.8 } });
    v46Toast('卷王小队登场：小心它们冲锋！', '#FF5B5B');
    v46Sfx('warn');""", 'juan_team')
    patch("""  } else if(id === 'supervisor'){
    const e = v46ClassicSpawnSpecial('主管', { tag:'supervisor', hpMul:1.5, dmgMul:1.1, xpAbs:1, rd:225, rAbs:34 });
    sp.supervisor = e;
    v46ClassicSpawnRing(['韭','韭','韭','韭','韭','韭','韭'], { rdMin: 180, rdMax: 250 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷'], { rdMin: 200, rdMax: 260 });""", """  } else if(id === 'supervisor'){
    const e = v46ClassicSpawnSpecial('主管', { tag:'supervisor', hpMul:1.35, dmgMul:1.0, xpAbs:45, rd:225, rAbs:34 });
    sp.supervisor = e;
    v46ClassicSpawnRing(['韭','韭','韭','韭'], { rdMin: 190, rdMax: 255 });
    v46ClassicSpawnRing(['卷','卷','卷'], { rdMin: 210, rdMax: 265 });""", 'supervisor')
    patch("""  } else if(id === 'kpi_warn'){
    for(let i = 0; i < 4; i++){
      if(!v46ClassicHazardRoom()) break;
      const a = i / 4 * 6.283 + seedRandom2() * 0.6, rd = 72 + seedRandom2() * 55;
      spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:96, t:0, dur:1.3, dmg:16, color:'#FF3B30' });
    }""", """  } else if(id === 'kpi_warn'){
    for(let i = 0; i < 3; i++){
      if(!v46ClassicHazardRoom()) break;
      const a = i / 3 * 6.283 + seedRandom2() * 0.6, rd = 78 + seedRandom2() * 55;
      spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:96, t:0, dur:1.5, dmg:12, color:'#FF3B30' });
    }""", 'kpi_warn')
    patch("""  } else if(id === 'kpi_trial'){
    const hp = Math.round(2400 * (1 + (G.t || 120) / 180));
    const e = v46ClassicSpawnSpecial('KPI', { tag:'kpi', hpAbs:hp, spAbs:62, dmgAbs:24, xpAbs:90, rd:230, rAbs:44 });
    sp.kpi = e; sp.kpiGeneration = e && e.generation; c.kpiSummonT = 5;
    v46ClassicSpawnRing(['催','催','催','催','催','催','催','催','催','催','催','催'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷','卷','卷'], { rdMin: 210, rdMax: 275 });""", """  } else if(id === 'kpi_trial'){
    const hp = Math.round(1700 * (1 + (G.t || 120) / 260));
    const e = v46ClassicSpawnSpecial('KPI', { tag:'kpi', hpAbs:hp, spAbs:60, dmgAbs:18, xpAbs:90, rd:230, rAbs:44 });
    sp.kpi = e; sp.kpiGeneration = e && e.generation; c.kpiSummonT = 5;
    v46ClassicSpawnRing(['催','催','催','催','催','催','催'], { rdMin: 210, rdMax: 275 });
    v46ClassicSpawnRing(['卷','卷','卷','卷'], { rdMin: 215, rdMax: 280 });""", 'kpi_trial')
    patch("""  } else if(id === 'kpi_wave'){
    v46ClassicSpawnRing(['催','催','催','催','催','催','催','催'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['钟','钟','钟','钟','钟','钟','钟','钟'], { rdMin: 200, rdMax: 270 });
    v46ClassicSpawnRing(['卷','卷','卷','卷','卷','卷'], { rdMin: 200, rdMax: 270 });""", """  } else if(id === 'kpi_wave'){
    v46ClassicSpawnRing(['催','催','催','催','催','催'], { rdMin: 205, rdMax: 270 });
    v46ClassicSpawnRing(['钟','钟','钟','钟','钟','钟'], { rdMin: 205, rdMax: 270 });
    v46ClassicSpawnRing(['卷','卷','卷'], { rdMin: 205, rdMax: 270 });""", 'kpi_wave')
    patch("""    if(ws.length){ const w = ws[ri(0, ws.length - 1)]; w.disabledT = Math.max(w.disabledT || 0, 6); v46Toast('甲方改需求：「' + ((WEAPONS[w.id] && WEAPONS[w.id].name) || w.id) + '」暂时 404 6 秒！', '#A855F7'); }
    else v46Toast('甲方改需求：追加一波需求怪！', '#A855F7');
    v46ClassicSpawnRing(['催','催','催','催','催','催','卷','卷'], { rdMin: 200, rdMax: 270 });""", """    if(ws.length){ const w = ws[ri(0, ws.length - 1)]; w.disabledT = Math.max(w.disabledT || 0, 4); v46Toast('甲方改需求：「' + ((WEAPONS[w.id] && WEAPONS[w.id].name) || w.id) + '」暂时 404 4 秒！', '#A855F7'); }
    else v46Toast('甲方改需求：追加一波需求怪！', '#A855F7');
    v46ClassicSpawnRing(['催','催','催','催','卷','卷'], { rdMin: 205, rdMax: 270 });""", 'client_change')

    # 15) 动态减压 + 后期倍率
    patch("""function v46ClassicDynAdj(){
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
}""", """function v46ClassicDynAdj(){
  // V4.6.30 动态难度：残血/复活后温和减压，满血老手保持挑战
  const s = v46State(), c = s && s.classic, p = (typeof G !== 'undefined' && G) ? G.player : null;
  if(!c || !c.active || !p) return { dmg:1, spawn:1 };
  let dmg = 1, spawn = 1;
  const revived = !!(G && G.reviveCount > 0);
  const low = c.lowHpEvents || 0;
  if(revived){ dmg *= 0.92; spawn *= 0.90; c.dynAssist = true; }
  if(low >= 2){ dmg *= 0.94; spawn *= 0.93; c.dynAssist = true; }
  const hpPct = p.hp / Math.max(1, p.maxHp);
  if(hpPct < 0.35){ dmg *= 0.93; spawn *= 0.90; c.dynAssist = true; }
  if(hpPct < 0.22){ dmg *= 0.92; spawn *= 0.90; c.dynAssist = true; }
  if(!s.isNewbieRun && !revived && (c.stageIndex || 0) >= 2 && hpPct > 0.85){ spawn *= 1.04; c.dynFlow = true; }
  dmg = Math.max(0.80, Math.min(1, dmg));
  spawn = Math.max(0.74, Math.min(1.05, spawn));
  return { dmg:dmg, spawn:spawn };
}""", 'dynAdj')
    patch("  return Object.assign({}, base, { hp:base.hp*(G.t>=200?1.18:G.t>=145?1.08:1),dmg:base.dmg*adj.dmg*(G.t>=200?.93:1),spawn: base.spawn * adj.spawn });",
          "  return Object.assign({}, base, { hp:base.hp*(G.t>=200?1.15:G.t>=145?1.05:1),dmg:base.dmg*adj.dmg*(G.t>=200?.94:1),spawn: base.spawn * adj.spawn });", 'classicMul')
    patch("  const spawnRate = Math.min(30, 0.6 + 8 * (1 - Math.exp(-G.t / 120)) + Math.max(0, G.t - 120) * 0.12);",
          "  const spawnRate = Math.min(30, 0.6 + 6.6 * (1 - Math.exp(-G.t / 120)) + Math.max(0, G.t - 120) * 0.14);", 'spawnRate')

    # 16) 秘境：BOSS 房回复 30% 生命 + BOSS 降 25% 血/18% 伤害；秘境经验 ×1.45
    old = """function v4616DungeonApplyRoomSetup(v, room, cfg, isResume){
  const p = G.player;
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  v.modifier = (af && af.modifier) ? af.modifier : 'calm';
  v.modDef = af ? { id:af.id, name:af.name, tip:af.desc, color:af.color } : V45_MODIFIERS.calm;
  v.elapsed = 0; v.timeLeft = cfg.duration;
  const run = v.dungeon;
  if(room.type === 'curse' && !(run.curseApplied && run.curseApplied[room.idx]) && !isResume){
    p.maxHp = Math.max(40, Math.round(p.maxHp * 0.9));
    p.hp = Math.min(p.hp, p.maxHp);
    run.curseApplied = run.curseApplied || {}; run.curseApplied[room.idx] = true;
    try{ if(typeof v45Popup === 'function') v45Popup('诅咒生效：最大生命 -10%', p.x, p.y - 44, '#FF5C8A', 17); }catch(e){}
  }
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
}"""
    new = """function v4616DungeonApplyRoomSetup(v, room, cfg, isResume){
  const p = G.player;
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  v.modifier = (af && af.modifier) ? af.modifier : 'calm';
  v.modDef = af ? { id:af.id, name:af.name, tip:af.desc, color:af.color } : V45_MODIFIERS.calm;
  v.elapsed = 0; v.timeLeft = cfg.duration;
  const run = v.dungeon;
  if(room.type === 'curse' && !(run.curseApplied && run.curseApplied[room.idx]) && !isResume){
    p.maxHp = Math.max(40, Math.round(p.maxHp * 0.9));
    p.hp = Math.min(p.hp, p.maxHp);
    run.curseApplied = run.curseApplied || {}; run.curseApplied[room.idx] = true;
    try{ if(typeof v45Popup === 'function') v45Popup('诅咒生效：最大生命 -10%', p.x, p.y - 44, '#FF5C8A', 17); }catch(e){}
  }
  if(room.type === 'elite'){
    v45DungeonSpawnElite(v, room);
  } else if(room.type === 'boss'){
    const b = v.bossV45;
    if(b && !isResume){
      b.maxHp = Math.max(1, Math.round(b.maxHp * 0.75));
      b.hp = b.maxHp;
      b.dmg = Math.max(1, Math.round(b.dmg * 0.82));
      if(p && p.maxHp){ p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.30)); }
      try{ if(typeof v45Popup === 'function') v45Popup('秘境 BOSS 战：回复 30% 生命 · BOSS 强度下调', p.x, p.y - 44, '#2ED3B7', 16); }catch(e){}
    }
    if(b && af){
      if(af.hpMul && af.hpMul !== 1){ b.maxHp = Math.round(b.maxHp * af.hpMul); b.hp = b.maxHp; }
      if(af.dmgMul && af.dmgMul !== 1){ b.dmg = Math.round(b.dmg * af.dmgMul); }
    }
    if(b){ b.v45BaseDmg = b.dmg; b.v45BaseSp = b.sp; }
  } else if(room.type === 'treasure'){
    v45DungeonSpawnChests(v);
  }
}"""
    patch(old, new, 'dungeon boss')
    patch("  if(eventActive('moyu')) v *= 2;\n  v *= (p.xpMul || 1);",
          "  if(eventActive('moyu')) v *= 2;\n  if(G.v45 && G.v45.mode === 'dungeon') v *= 1.45;\n  v *= (p.xpMul || 1);", 'dungeon xp')

    # 17) 暴富：消费返利 25%（至少 1 金）
    patch("""function buyRich(i){
  if(MODE !== 'richshop' || !G) return;
  const o = RICH_OFFERS[i]; if(!o) return;
  const price = richPrice(i);
  if(G.gold < price){ sfx('deny'); shake(4); return; }
  G.gold -= price; G.richBought = (G.richBought || 0) + 1;
  o.apply(G.player);
  sfx('buy');
  pushText({ x:G.player.x, y:G.player.y - 46, vy:-46, text:'买到「' + o.name + '」：' + o.desc, color:o.color, size:19, life:1.3, max:1.3, bold:true });
}""", """function buyRich(i){
  if(MODE !== 'richshop' || !G) return;
  const o = RICH_OFFERS[i]; if(!o) return;
  const price = richPrice(i);
  if(G.gold < price){ sfx('deny'); shake(4); return; }
  G.gold -= price; G.richBought = (G.richBought || 0) + 1;
  const rebate30 = Math.max(1, Math.floor(price * 0.25));
  G.gold += rebate30;
  G._richRebateTotal = (G._richRebateTotal || 0) + rebate30;
  o.apply(G.player);
  sfx('buy');
  pushText({ x:G.player.x, y:G.player.y - 46, vy:-46, text:'买到「' + o.name + '」：' + o.desc + ' · 返利 +G' + rebate30, color:o.color, size:19, life:1.3, max:1.3, bold:true });
}""", 'buyRich')

    # 18) 摸鱼：站进摸鱼点伤害 +15%
    patch("  if(G.buffT > 0) d *= 1.5;\n  if(G.frenzy) d *= 1.3;",
          "  if(G.buffT > 0) d *= 1.5;\n  if(G.frenzy) d *= 1.3;\n  if(G.modeId === 'moyu' && G._moyuBuffUntil > G.t) d *= 1.15;", 'moyu dmg')

    # 19) 商店复活：3 秒无敌 + 清理周围非 BOSS 敌人与弹幕/危险区
    patch("""function confirmRevive(){
  if(MODE !== 'revive' || !G) return;
  const p = G.player, r = reviveRects();
  p.revives = Math.max(0, (p.revives || 0) - 1); p.hp = Math.max(1, Math.round(p.maxHp * 0.5)); p.inv = 2.5; recordRevival('shop');
  G.centers.push({ txt:'复活成功！还剩 ' + p.revives + ' 次', life:1.4, dur:1.4 });
  pushRing({ x:p.x, y:p.y, r:0, max:360, life:0.5, dur:0.5, color:'#8B6CFF', lw:12 });
  for(const e of G.enemies){ if(e.dead) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if(d < 260){ const k = 520 / (e.boss ? 8 : (e.elite ? 2.5 : 1)); e.kx += dx / d * k; e.ky += dy / d * k; } }
  burst(p.x, p.y, '#8B6CFF', 26, 26); shake(16); sfx('evo');
  MODE = 'playing'; G.revivePending = null;
}""", """function confirmRevive(){
  if(MODE !== 'revive' || !G) return;
  const p = G.player;
  p.revives = Math.max(0, (p.revives || 0) - 1); p.hp = Math.max(1, Math.round(p.maxHp * 0.5)); p.inv = 3.0; recordRevival('shop');
  for(const e of G.enemies){ if(e.dead || e.boss) continue; if(Math.hypot(e.x - p.x, e.y - p.y) < 235){ e.dead = true; } }
  if(G.eprojs) G.eprojs = [];
  if(G.hazards) G.hazards = [];
  if(G.keyfalls) G.keyfalls = [];
  if(G.bombs) G.bombs = [];
  G.centers.push({ txt:'复活成功！3 秒无敌 · 周围已清场 · 还剩 ' + p.revives + ' 次', life:1.6, dur:1.6 });
  pushRing({ x:p.x, y:p.y, r:0, max:380, life:0.55, dur:0.55, color:'#8B6CFF', lw:12 });
  burst(p.x, p.y, '#8B6CFF', 26, 26); shake(16); sfx('evo');
  MODE = 'playing'; G.revivePending = null;
}""", 'confirmRevive')
    patch("    p.deathShield--; p.hp = Math.max(1, Math.round(p.maxHp * 0.45)); p.inv = 2.2;",
          "    p.deathShield--; p.hp = Math.max(1, Math.round(p.maxHp * 0.45)); p.inv = 3.0;", 'deathShield inv')

    # 20) 自动低性能：写明原因/帧耗时，并支持手动开关
    patch("""        if(getSet().autoLowFx !== false && !lowFx() && avg > 0.030 && !AUTO_LOW){
          AUTO_LOW = true; G._autoLowAt = Math.round(G.t);
          if(G.banners.length < 2) banner('帧率偏低：已自动开启低性能模式');
          G._low2Streak = 0;
        } else if(AUTO_LOW && !AUTO_LOW2 && avg > 0.038){
          G._low2Streak = (G._low2Streak || 0) + 1;
          if(G._low2Streak >= 3){ AUTO_LOW2 = true; G._autoLow2At = Math.round(G.t); if(G.banners.length < 2) banner('持续卡顿：已开启严格低性能模式'); }""", """        if(getSet().autoLowFx !== false && !lowFx() && avg > 0.030 && !AUTO_LOW && G.t >= 12){
          AUTO_LOW = true; G._autoLowAt = Math.round(G.t); G._autoLowMs = Math.round(avg * 1000);
          if(G.banners.length < 2) banner('帧率偏低 ' + Math.round(avg * 1000) + 'ms/帧：已自动开启低性能模式（设置→自动低性能可关）');
          G._low2Streak = 0;
        } else if(AUTO_LOW && !AUTO_LOW2 && avg > 0.038){
          G._low2Streak = (G._low2Streak || 0) + 1;
          if(G._low2Streak >= 3){ AUTO_LOW2 = true; G._autoLow2At = Math.round(G.t); G._autoLow2Ms = Math.round(avg * 1000); if(G.banners.length < 2) banner('持续卡顿 ' + Math.round(avg * 1000) + 'ms/帧：已开启严格低性能模式'); }""", 'autoLow banner')
    patch("""  rows.lowFx = { x, y, w: v4613HalfW, h: rowH };
  rows.simple = { x: x + v4613HalfW + gap, y, w: v4613HalfW, h: rowH }; y += rowH + gap;
  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;""", """  rows.lowFx = { x, y, w: v4613HalfW, h: rowH };
  rows.simple = { x: x + v4613HalfW + gap, y, w: v4613HalfW, h: rowH }; y += rowH + gap;
  rows.autoLow = { x, y, w, h: rowH }; y += rowH + gap;
  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;""", 'settings autoLow row')
    patch("  if(ctr.simple) drawToggleRow(ctr.simple, '简洁模式', s.simpleMode, UI.CYAN);",
          "  if(ctr.simple) drawToggleRow(ctr.simple, '简洁模式', s.simpleMode, UI.CYAN);\n  if(ctr.autoLow) drawToggleRow(ctr.autoLow, '自动低性能（卡顿自动降特效）', s.autoLowFx !== false, UI.GOLD);", 'settings autoLow draw')
    patch("  uiCenterText('减少特效：降低粒子并保留预警；简洁模式：隐藏伤害统计面板；性能不足时自动降级。', W / 2, ctr.restore.y + ctr.restore.h + 22, W - 36, 600, Math.min(10.5, W * 0.028), UI.MUTED, 'center');",
          "  uiCenterText('减少特效：降低粒子并保留预警；简洁模式：隐藏伤害统计面板；自动低性能：卡顿自动降级，关闭后不再自动切换。', W / 2, ctr.restore.y + ctr.restore.h + 22, W - 36, 600, Math.min(10.5, W * 0.028), UI.MUTED, 'center');", 'settings footer')
    patch("        if(pointInRect(p, rows.simple)){ s.simpleMode = !s.simpleMode; saveProf(); sfx('pick'); return; }",
          "        if(pointInRect(p, rows.simple)){ s.simpleMode = !s.simpleMode; saveProf(); sfx('pick'); return; }\n        if(rows.autoLow && pointInRect(p, rows.autoLow)){ s.autoLowFx = s.autoLowFx === false; saveProf(); sfx('pick'); return; }", 'settings autoLow click')
    patch("if(pointInRect(p, rows.help) || pointInRect(p, rows.resetTut) || pointInRect(p, rows.volume) || pointInRect(p, rows.bgm) || pointInRect(p, rows.sound) || pointInRect(p, rows.shake) || pointInRect(p, rows.lowFx) || pointInRect(p, rows.simple) || pointInRect(p, rows.joyMode)) return;",
          "if(pointInRect(p, rows.help) || pointInRect(p, rows.resetTut) || pointInRect(p, rows.volume) || pointInRect(p, rows.bgm) || pointInRect(p, rows.sound) || pointInRect(p, rows.shake) || pointInRect(p, rows.lowFx) || pointInRect(p, rows.simple) || pointInRect(p, rows.autoLow) || pointInRect(p, rows.joyMode)) return;", 'settings autoLow intercept')

    # 21) 可读性：玩家描边光圈 + 精英高对比轮廓
    patch("""  ctx.translate(p.x, p.y);
  // 脚底影子：走路时随步点轻微伸缩""", """  ctx.translate(p.x, p.y);
  // V4.6.30 玩家可读性：柔和描边光圈，避免混在怪潮/弹幕里找不到角色
  if(MODE === 'playing' || MODE === 'paused' || MODE === 'levelup' || MODE === 'richshop'){
    const _au30 = lowFx() ? 0.32 : (0.62 + 0.16 * Math.sin((G.clock || 0) * 4.5));
    ctx.save();
    ctx.strokeStyle = 'rgba(72,200,232,' + _au30.toFixed(3) + ')'; ctx.lineWidth = lowFx() ? 3 : 5.5;
    ctx.beginPath(); ctx.ellipse(0, 3, 27, 19, 0, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.9, _au30 + 0.15).toFixed(3) + ')'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 3, 23, 16, 0, 0, 6.283); ctx.stroke();
    ctx.restore();
  }
  // 脚底影子：走路时随步点轻微伸缩""", 'player aura')
    patch("""    ctx.save();
    if(e.boss)bossAura29(e);
    const bob = e.freeze>0?0:Math.sin(G.clock*(e.boss?3.6:6.5)+e.phase)*(e.boss?2.6:e.r>20?1.8:1.4);""", """    ctx.save();
    if(e.boss)bossAura29(e);
    else if(e.elite){
      ctx.save();
      ctx.strokeStyle = e.special ? '#FFE27A' : '#FF5C5C';
      ctx.lineWidth = 3.2;
      if(!lowFx()){ ctx.shadowColor = e.special ? '#FFD23F' : '#FF3B30'; ctx.shadowBlur = 10; }
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 8, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    const bob = e.freeze>0?0:Math.sin(G.clock*(e.boss?3.6:6.5)+e.phase)*(e.boss?2.6:e.r>20?1.8:1.4);""", 'elite outline')

    # 22) 摸鱼点世界层绘制
    patch("  try { drawWorld(); } finally { restoreWorldPose1(); }",
          "  try { v4630DrawMoyuSpots(); drawWorld(); } finally { restoreWorldPose1(); }", 'draw moyu spots')

    # 23) 伤害来源名称补全
    patch("  const special={signature:'专属攻击',decoy:'替身破裂',split:'分裂键帽',print:'打印复印',stock:'囤货爆炸',vacation:'带薪休假',harvest:'资本收割',wake:'龙卷拖尾',bond:'羁绊',hype_burst:'连杀爆发',moyu_pulse:'摸鱼脉冲',facility:'设施',rage:'绷不住'};",
          "  const special={signature:'专属攻击',decoy:'替身破裂',split:'分裂键帽',print:'打印复印',stock:'囤货爆炸',vacation:'带薪休假',harvest:'资本收割',wake:'龙卷拖尾',bond:'羁绊',hype_burst:'连杀爆发',moyu_pulse:'摸鱼脉冲',moyu_reflect:'摸鱼反伤',facility:'设施',rage:'绷不住',wave:'冲击波',dash:'冲刺',explosion:'爆炸',poison:'中毒',burn:'灼烧',thunder:'雷击',knock:'击退',shield:'反伤',adRevive:'复活冲击'};", 'weapon display names')

    # 23b) BOSS 连战弹窗优先接管主指针处理器（主处理器比 quality30 更早注册，原逻辑会先被 v45map 吃掉）
    patch("""  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  try{ initAudio(); }catch(err){}
  if(typeof v4616CapturePointer === 'function'){""", """  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  if(typeof v4630OnRushPointer === 'function' && v4630OnRushPointer(p, e)) return;
  try{ initAudio(); }catch(err){}
  if(typeof v4616CapturePointer === 'function'){""", 'rush pointer first')

    # 24) 注入 quality30.js（必须在自动化测试标记之前，确保小游戏/小程序构建也包含）
    js = Path(root, 'v46_src', 'quality30.js').read_text(encoding='utf-8-sig')
    marker = '/* 供自动化测试用 */\nwindow.__abs = {'
    if s.count(marker) != 1:
        raise ValueError(('quality30 marker', s.count(marker)))
    s = s.replace(marker, js + '\n\n' + marker, 1)
    return s