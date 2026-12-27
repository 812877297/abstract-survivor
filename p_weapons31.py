# -*- coding: utf-8 -*-
"""V4.6.31：新增「订书机连射」「续命美式」两把武器，精修拖鞋造型并强化全局命中反馈。"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('weapons31', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # 1) 版本号
    patch("const APP_VERSION = '4.6.30';", "const APP_VERSION = '4.6.31';", 'version')

    # 2) 武器/进化定义
    old_weapons = """const WEAPONS = {
  slipper: { name:'人字拖回旋', glyph:'拖', color:'#F5A623', maxLvl:8 },
  horn:    { name:'大喇叭输出', glyph:'叭', color:'#FF9F1C', maxLvl:8 },
  keyboard:{ name:'键盘侠附体', glyph:'键', color:'#4D96FF', maxLvl:8 },
  bomb:    { name:'表情包轰炸', glyph:'绷', color:'#FF6B35', maxLvl:8 }
};"""
    new_weapons = """const WEAPONS = {
  slipper: { name:'人字拖回旋', glyph:'拖', color:'#F5A623', maxLvl:8 },
  horn:    { name:'大喇叭输出', glyph:'叭', color:'#FF9F1C', maxLvl:8 },
  keyboard:{ name:'键盘侠附体', glyph:'键', color:'#4D96FF', maxLvl:8 },
  bomb:    { name:'表情包轰炸', glyph:'绷', color:'#FF6B35', maxLvl:8 },
  stapler: { name:'订书机连射', glyph:'订', color:'#FF8A2A', maxLvl:8 },
  coffee:  { name:'续命美式', glyph:'咖', color:'#C97B45', maxLvl:8 }
};"""
    patch(old_weapons, new_weapons, 'WEAPONS')

    old_evo = """const EVO = {
  slipper: { name:'如来神拖',     need:'crit', needTxt:'红温',     desc:'巨型拖鞋龙卷风，自动追踪敌人' },
  horn:    { name:'全村广播',     need:'area', needTxt:'格局打开', desc:'多层全屏声波，大范围伤害与击退' },
  keyboard:{ name:'祖安键盘风暴', need:'cd',   needTxt:'急急急',   desc:'天空持续落下键盘，区域持续打击' },
  bomb:    { name:'互联网核弹',   need:'dur',  needTxt:'没完没了', desc:'巨型表情包天降，连环爆炸' }
};"""
    new_evo = """const EVO = {
  slipper: { name:'如来神拖',     need:'crit', needTxt:'红温',     desc:'巨型拖鞋龙卷风，自动追踪敌人' },
  horn:    { name:'全村广播',     need:'area', needTxt:'格局打开', desc:'多层全屏声波，大范围伤害与击退' },
  keyboard:{ name:'祖安键盘风暴', need:'cd',   needTxt:'急急急',   desc:'天空持续落下键盘，区域持续打击' },
  bomb:    { name:'互联网核弹',   need:'dur',  needTxt:'没完没了', desc:'巨型表情包天降，连环爆炸' },
  stapler: { name:'死亡装订线',   need:'dmg',  needTxt:'破防',     desc:'扇形钢钉穿透并弹射，命中爆发纸屑冲击与强击退' },
  coffee:  { name:'双倍浓缩',     need:'spd',  needTxt:'腿脚利索', desc:'巨型冰美式弹跳分裂，留下灼热焦糖池减速并持续烫伤' }
};"""
    patch(old_evo, new_evo, 'EVO')

    # 3) wStat 数值
    patch("""  else if(id === 'keyboard') s = { cd: Math.max(0.17, 0.46 - 0.035*B), dmg: 11 + 5*B, count: 1 + Math.floor(B/2), pierce: 2 + Math.floor(B/2) };
  else s = { cd: Math.max(0.95, 1.9 - 0.11*B), dmg: 38 + 18*B, radius: 105 + 16*B, count: 1 + (B>=3?1:0) + (B>=5?1:0) + (B>=7?1:0) };""",
          """  else if(id === 'keyboard') s = { cd: Math.max(0.17, 0.46 - 0.035*B), dmg: 11 + 5*B, count: 1 + Math.floor(B/2), pierce: 2 + Math.floor(B/2) };
  else if(id === 'stapler') s = { cd: Math.max(0.62, 1.16 - 0.06*B), dmg: 10 + 3.2*B, count: 3 + (B>=3?1:0) + (B>=5?1:0) + (B>=7?1:0), pierce: 1 + (B>=4?1:0), bounce: B>=6?1:0, range: 340 + 8*B };
  else if(id === 'coffee') s = { cd: Math.max(0.86, 1.52 - 0.075*B), dmg: 24 + 10*B, count: 1 + (B>=3?1:0) + (B>=6?1:0), bounces: 1 + Math.floor(B/2), radius: 52 + 7*B };
  else s = { cd: Math.max(0.95, 1.9 - 0.11*B), dmg: 38 + 18*B, radius: 105 + 16*B, count: 1 + (B>=3?1:0) + (B>=5?1:0) + (B>=7?1:0) };""", 'wStat base')

    patch("""    else if(id === 'keyboard'){ s.count += 1; s.dmg *= 1.3; s.cd *= 0.82; }
    else { s.count += 1; s.dmg *= 1.3; s.cd *= 0.85; }""",
          """    else if(id === 'keyboard'){ s.count += 1; s.dmg *= 1.3; s.cd *= 0.82; }
    else if(id === 'stapler'){ s.count += 1; s.dmg *= 1.28; s.cd *= 0.85; s.bounce += 1; }
    else if(id === 'coffee'){ s.count += 1; s.dmg *= 1.30; s.cd *= 0.86; s.bounces += 1; }
    else { s.count += 1; s.dmg *= 1.3; s.cd *= 0.85; }""", 'wStat awake')

    patch("""    else if(id === 'keyboard'){ s.dmg *= 1.35; s.cd = Math.max(0.42, s.cd); }
    else { s.count = Math.max(2, Math.floor(s.count / 2)); s.dmg *= 1.7; s.radius *= 1.25; }""",
          """    else if(id === 'keyboard'){ s.dmg *= 1.35; s.cd = Math.max(0.42, s.cd); }
    else if(id === 'stapler'){ s.count += 2; s.dmg *= 1.32; s.cd *= 0.90; s.pierce += 1; s.bounce += 1; }
    else if(id === 'coffee'){ s.count += 1; s.dmg *= 1.32; s.bounces += 2; s.radius *= 1.24; }
    else { s.count = Math.max(2, Math.floor(s.count / 2)); s.dmg *= 1.7; s.radius *= 1.25; }""", 'wStat evo')

    # 4) 武器描述
    patch("""const WDESC = {
  slipper: s => '甩出 ' + s.count + ' 只拖鞋，飞出去再飞回来 · 伤害 ' + Math.round(s.dmg),
  horn: s => '吼一嗓子震退周围 · 范围 ' + Math.round(s.radius) + ' · 伤害 ' + Math.round(s.dmg),
  keyboard: s => '射出 ' + s.count + ' 个键盘帽，穿透 ' + s.pierce + ' 个怪 · 伤害 ' + Math.round(s.dmg),
  bomb: s => '砸出 ' + s.count + ' 个表情包 · 爆炸范围 ' + Math.round(s.radius) + ' · 伤害 ' + Math.round(s.dmg)
};""",
          """const WDESC = {
  slipper: s => '连甩 ' + s.count + ' 只拖鞋 · 第三拍回旋重击 · 伤害 ' + Math.round(s.dmg),
  horn: s => '吼一嗓子震退周围 · 范围 ' + Math.round(s.radius) + ' · 伤害 ' + Math.round(s.dmg),
  keyboard: s => '射出 ' + s.count + ' 个键盘帽，穿透 ' + s.pierce + ' 个怪 · 伤害 ' + Math.round(s.dmg),
  bomb: s => '砸出 ' + s.count + ' 个表情包 · 爆炸范围 ' + Math.round(s.radius) + ' · 伤害 ' + Math.round(s.dmg),
  stapler: s => '扇形齐射 ' + s.count + ' 枚订书钉 · 穿透 ' + s.pierce + ' · 弹射 ' + s.bounce + ' · 伤害 ' + Math.round(s.dmg),
  coffee: s => '抛射 ' + s.count + ' 杯美式 · 弹跳 ' + s.bounces + ' 次 · 焦糖池范围 ' + Math.round(s.radius) + ' · 伤害 ' + Math.round(s.dmg)
};""", 'WDESC')

    # 5) 每局最多 4 把武器（HUD 仍是 4 槽）
    patch("  for(const id in WEAPONS){ if(slipperOnly && id !== 'slipper') continue; if(G && G.v45 && G.v45.modifier === 'twoWeapons') continue; if(!p.weapons.some(w=>w.id === id)) pool.push({ kind:'wnew', id, w:3.0 }); }",
          "  for(const id in WEAPONS){ if(slipperOnly && id !== 'slipper') continue; if(G && G.v45 && G.v45.modifier === 'twoWeapons') continue; if(p.weapons.length >= 4) continue; if(!p.weapons.some(w=>w.id === id)) pool.push({ kind:'wnew', id, w:3.0 }); }", 'rollChoices cap')

    # 6) 选卡信息补全弹射/弹跳
    patch("  if(c.kind === 'wnew'){ const s = wStat(c.id, 1, false); const d = ['冷却 ' + s.cd.toFixed(2) + 's', '伤害 ' + Math.round(s.dmg)]; if(s.radius) d.push('范围 ' + Math.round(s.radius)); else if(s.count) d.push('数量 ' + s.count); if(s.pierce) d.push('穿透 ' + s.pierce); return d; }",
          "  if(c.kind === 'wnew'){ const s = wStat(c.id, 1, false); const d = ['冷却 ' + s.cd.toFixed(2) + 's', '伤害 ' + Math.round(s.dmg)]; if(s.radius) d.push('范围 ' + Math.round(s.radius)); else if(s.count) d.push('数量 ' + s.count); if(s.pierce) d.push('穿透 ' + s.pierce); if(s.bounce) d.push('弹射 ' + s.bounce); if(s.bounces) d.push('弹跳 ' + s.bounces); return d; }", 'choiceDelta')

    # 7) 战前准备初始武器循环
    patch("        const list = ['', 'slipper', 'horn', 'keyboard', 'bomb'];", "        const list = ['', 'slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee'];", 'prep weapon list')

    # 8) 伤害统计 / 伤害来源中文名
    patch("const by=G.dmgBy||{},keys=['slipper','horn','keyboard','bomb','skill'].filter(k=>by[k]>0).sort((a,b)=>by[b]-by[a]);",
          "const by=G.dmgBy||{},keys=['slipper','horn','keyboard','bomb','stapler','coffee','skill'].filter(k=>by[k]>0).sort((a,b)=>by[b]-by[a]);", 'dmgBy keys')
    patch("  const map = { slipper:'拖鞋', horn:'喇叭', keyboard:'键盘', bomb:'表情包', skill:'技能', combo:'连杀' };",
          "  const map = { slipper:'拖鞋', horn:'喇叭', keyboard:'键盘', bomb:'表情包', stapler:'订书机', coffee:'美式咖啡', skill:'技能', combo:'连杀' };", 'weapon display name map')

    # 9) 图鉴：6 把武器 = 12 条，3 列 × 2 行
    patch("""const CODEX_ATTACK = {
  slipper: '甩出人字拖，飞出去再飞回来，来回都能打人',
  horn: '吼一嗓子，震退并伤害周围一圈敌人',
  keyboard: '连续射出键盘帽，可穿透多个敌人',
  bomb: '把表情包砸到敌人头上，范围爆炸',
};
const CODEX_EVO_ATTACK = {
  slipper: '巨型拖鞋龙卷风，自动追踪敌人，伤害和数量暴涨',
  horn: '多层全屏声波，大范围伤害 + 击退',
  keyboard: '天空持续砸落键盘，区域持续打击',
  bomb: '巨型表情包天降，连环爆炸清场',
};""",
          """const CODEX_ATTACK = {
  slipper: '连甩三拍人字拖，第三拍回旋重击，进化后甩出自动追踪拖鞋',
  horn: '吼一嗓子，震退并伤害周围一圈敌人',
  keyboard: '连续射出键盘帽，可穿透多个敌人',
  bomb: '把表情包砸到敌人头上，范围爆炸',
  stapler: '扇形齐射订书钉，穿透并弹射，命中带纸屑冲击与强击退',
  coffee: '抛射冰美式，命中范围溅射、减速并留下焦糖池持续烫伤',
};
const CODEX_EVO_ATTACK = {
  slipper: '巨型拖鞋龙卷风，自动追踪敌人，伤害和数量暴涨',
  horn: '多层全屏声波，大范围伤害 + 击退',
  keyboard: '天空持续砸落键盘，区域持续打击',
  bomb: '巨型表情包天降，连环爆炸清场',
  stapler: '死亡装订线：巨型金钉穿透扇面并连续弹射，纸屑风暴清场',
  coffee: '双倍浓缩：巨型冰美式命中分裂成两枚小杯，焦糖池更大更持久',
};""", 'codex attack text')
    patch("  for(const id of ['slipper','horn','keyboard','bomb']){\n    const m = WEAPONS[id], e = EVO[id], k = PROF.codex || {};",
          "  for(const id of ['slipper','horn','keyboard','bomb','stapler','coffee']){\n    const m = WEAPONS[id], e = EVO[id], k = PROF.codex || {};", 'codexEntries loop')
    patch("    if(['slipper','horn','keyboard','bomb'].every(x => PROF.codex[x + 'E'])) unlockAch('codex_master');",
          "    if(['slipper','horn','keyboard','bomb','stapler','coffee'].every(x => PROF.codex[x + 'E'])) unlockAch('codex_master');", 'codexUnlock')
    patch("  if(codexTab === 'weapons') return ['slipper','horn','keyboard','bomb'];",
          "  if(codexTab === 'weapons') return ['slipper','horn','keyboard','bomb','stapler','coffee'];", 'codexList')
    patch("""  if(codexTab === 'weapons'){
    const cols = 4, w = (inner - gap * 3) / 4, h = Math.min(78, Math.max(58, H * 0.095)), total = w * cols + gap * 3, sx = W / 2 - total / 2;
    return list.map((id, i) => ({ id, x:sx + i * (w + gap), y:top, w, h }));
  }""",
          """  if(codexTab === 'weapons'){
    const cols = 3, w = (inner - gap * 2) / 3, h = Math.min(62, Math.max(48, H * 0.074)), total = w * cols + gap * 2, sx = W / 2 - total / 2;
    return list.map((id, i) => ({ id, x:sx + (i % cols) * (w + gap), y:top + Math.floor(i / cols) * (h + gap), w, h }));
  }""", 'codexCards weapons layout')

    # 10) 试用期狂暴对两把新武器的加成
    patch("""          if(id === 'slipper' || id === 'keyboard') st.count = (st.count || 1) + 1;
          else if(id === 'horn') st.radius = (st.radius || 110) * 1.15;
          else if(id === 'bomb') st.radius = (st.radius || 100) * 1.12;""",
          """          if(id === 'slipper' || id === 'keyboard' || id === 'stapler') st.count = (st.count || 1) + 1;
          else if(id === 'horn') st.radius = (st.radius || 110) * 1.15;
          else if(id === 'coffee') st.radius = (st.radius || 60) * 1.12;
          else if(id === 'bomb') st.radius = (st.radius || 100) * 1.12;""", 'hype buffs')

    # 11) 开火分支
    patch("""    }
  }
}
function updateWeapons(dt){""",
          """    }
  } else if(w.id === 'stapler'){
    staplerFire31(w,p,s,am,evo,rage);
  } else if(w.id === 'coffee'){
    coffeeFire31(w,p,s,am,evo,rage);
  }
}
function updateWeapons(dt){""", 'fireWeapon new branches')

    # 12) 投射物更新分支 + 焦糖池 tick（主循环与剧情/秘境循环）
    patch("""          if(pr.pierce < 0){ pr.dead = true; break; }
        }
      }
    }
  }
  { let w = 0;""",
          """          if(pr.pierce < 0){ pr.dead = true; break; }
        }
      }
    } else if(pr.type === 'staple'){
      updateStaple31(pr, dt, p);
    } else if(pr.type === 'coffee'){
      updateCoffee31(pr, dt, p);
    }
  }
  { let w = 0;""", 'updateProjs new branches')

    patch("  updateProjs(dt);\n  updateBombs(dt);",
          "  updateProjs(dt);\n  tickWeapons31(dt);\n  updateBombs(dt);", 'tickWeapons31 in update loops', n=2)

    # 13) 咖啡减速：所有敌人移动分支（含远程后撤）
    slow_old = """    const ang = Math.atan2(dy, dx) + wob;
    let mvx = Math.cos(ang) * e.sp * em + e.kx, mvy = Math.sin(ang) * e.sp * em + e.ky;
    if(e.ranged && !tgtE){
      // 「饼」：远程画饼，保持距离并扔饼
      if(d < 250){ mvx = -Math.cos(ang) * e.sp * 0.9 * em + e.kx; mvy = -Math.sin(ang) * e.sp * 0.9 * em + e.ky; }"""
    slow_new = """    const ang = Math.atan2(dy, dx) + wob;
    if(e.slow31 > 0) e.slow31 = Math.max(0, e.slow31 - dt);
    const _slow31 = e.slow31 > 0 ? (e.boss ? 0.78 : (e.elite ? 0.68 : 0.55)) : 1;
    let mvx = Math.cos(ang) * e.sp * em * _slow31 + e.kx, mvy = Math.sin(ang) * e.sp * em * _slow31 + e.ky;
    if(e.ranged && !tgtE){
      // 「饼」：远程画饼，保持距离并扔饼
      if(d < 250){ mvx = -Math.cos(ang) * e.sp * 0.9 * em * _slow31 + e.kx; mvy = -Math.sin(ang) * e.sp * 0.9 * em * _slow31 + e.ky; }"""
    patch(slow_old, slow_new, 'enemy slow branch', n=1)

    # 14) 世界层绘制：焦糖池 / 新投射物 / 枪口 / 命中特效
    patch("  paintFloor21(left,right,top,bottom);",
          "  paintFloor21(left,right,top,bottom);\n  drawCoffeePools31(left,right,top,bottom);", 'draw floor pools')
    patch("    if(pr.type==='slipper')flyingCut29(pr);else if(pr.type==='key')traceBolt29(pr);",
          "    if(pr.type==='slipper')flyingCut29(pr);else if(pr.type==='key')traceBolt29(pr);else if(pr.type==='staple')drawStaple31(pr);else if(pr.type==='coffee')drawCoffeeGlob31(pr);", 'draw new projs')
    patch("muzzle29(G.player);drawBadge21();", "muzzle29(G.player);muzzle31(G.player);drawBadge21();", 'draw muzzle31')
    patch("  drawImpacts29();\n  // 文字", "  drawImpacts29();drawFx31();\n  // 文字", 'draw fx31')

    # 15) 武器栏进化提示分母跟随实际门槛
    patch("Math.min(3,p.passives[EVO[w.id].need]||0)+'/3'",
          "Math.min(BALANCE.evoPassiveLv,p.passives[EVO[w.id].need]||0)+'/'+BALANCE.evoPassiveLv", 'weapon bar evo text', n=1)

    # 16) 注入 weapons31.js（在 quality30 runtime 后，仍在自动化测试标记之前，小游戏构建自动携带）
    js = Path(root, 'v46_src', 'weapons31.js').read_text(encoding='utf-8-sig')
    marker = '/* 供自动化测试用 */\nwindow.__abs = {'
    if s.count(marker) != 1:
        raise ValueError(('weapons31 marker', s.count(marker)))
    s = s.replace(marker, js + '\n\n' + marker, 1)
    return s