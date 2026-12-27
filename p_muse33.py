# -*- coding: utf-8 -*-
"""V4.6.33：按 Muse 最后一条体验反馈做增量优化。

核心：进化门槛统一降到 6 级 + 被动 2 级；自动弹卡真开关默认开启（仍由玩家手动三选一）；
战前准备换武器/角色弹窗列表；秘境路线可暂停；连战开场 3.2 秒缓冲；大额伤害红圈预警；
复活无敌倒计时；事件池新增工位锦鲤许愿/需求变更/甩锅大战；后期伤害数字聚合；结算/UI/计时/云端提示修正。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse33', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # 1) 版本号
    patch("const APP_VERSION = '4.6.32';", "const APP_VERSION = '4.6.33';", 'version')
    patch("window.__w31 = {\n    version: '4.6.32',", "window.__w31 = {\n    version: '4.6.33',", 'weapons31 runtime version')

    # 2) 进化门槛：武器 6 级 + 被动 2 级，统一所有分母和文案
    patch("""const BALANCE = {
  evoPassiveLv: 2,          // 武器进化所需对应被动等级（V4.6.30 下调，单局更易达成 8 级 + 被动 2 级）""",
          """const BALANCE = {
  evoWeaponLv: 6,           // 武器进化所需武器等级（V4.6.33 下调：6 级 + 被动 2 级）
  evoPassiveLv: 2,          // 武器进化所需对应被动等级（V4.6.33：单局更易达成 6 级 + 被动 2 级）""", 'BALANCE evo levels')
    patch("maxLvl:8", "maxLvl:6", 'WEAPONS maxLvl 8->6', n=6)
    patch("/* 武器进化（8 级 + 对应被动 ≥ BALANCE.evoPassiveLv 级 → 自动进化，进化后可继续升到 12 级） */",
          "/* 武器进化（6 级 + 对应被动 ≥ BALANCE.evoPassiveLv 级 → 自动进化，进化后可继续升到 12 级） */", 'WEAPONS evo comment')
    patch("w.lvl >= 8", "w.lvl >= (BALANCE.evoWeaponLv || 6)", 'keyboard char unlock/achievement lvl', n=2)
    patch("desc:'键盘侠达到 8 级'", "desc:'键盘侠达到 6 级'", 'achievement kb_god desc')
    patch("cond:'「键盘侠」升到 8 级'", "cond:'「键盘侠」升到 6 级'", 'character kb cond')
    patch("""    const cap=w?.evolved?12:WEAPONS[c.id].maxLvl,lv=w?w.lvl:0,n=p.passives[ev.need]||0;
    out.tag='武器 '+lv+' → '+Math.min(cap,lv+1);
    out.desc=ev.name+' · '+ev.desc;
    out.delta=w?.evolved?['已进化 · 上限 12',out.delta[0]||'']:[ev.needTxt+' '+Math.min(3,n)+'/3 · 武器满级 '+cap,out.delta[0]||''];""",
          """    const cap=w?.evolved?12:WEAPONS[c.id].maxLvl,lv=w?w.lvl:0,n=p.passives[ev.need]||0;
    const evoNeed=BALANCE.evoPassiveLv||2;
    out.tag='武器 '+lv+' → '+Math.min(cap,lv+1);
    out.desc=ev.name+' · '+ev.desc;
    out.delta=w?.evolved?['已进化 · 上限 12',out.delta[0]||'']:[ev.needTxt+' '+Math.min(evoNeed,n)+'/'+evoNeed+' · 武器满级 '+cap,out.delta[0]||''];""", 'pickInfo evo delta denominator')
    patch("out.desc=EVO[id].name+' · 需武器满级及本项 3 级';",
          "out.desc=EVO[id].name+' · 需武器满级及本项 ' + (BALANCE.evoPassiveLv || 2) + ' 级';", 'pickInfo passive evo desc')
    patch("lvl:'最高 8 级 · 满级觉醒'", "lvl:'最高 6 级 · 满级觉醒'", 'codex base lvl')
    patch("cond:'「' + m.name + '」升到 8 级 + 被动「' + e.needTxt + '」≥ ' + BALANCE.evoPassiveLv",
          "cond:'「' + m.name + '」升到 6 级 + 被动「' + e.needTxt + '」≥ ' + BALANCE.evoPassiveLv", 'codex evo cond')
    patch("'武器升到 8 级 + 对应被动升到 2 级 → 自动进化为终极形态。'",
          "'武器升到 6 级 + 对应被动升到 2 级 → 自动进化为终极形态。'", 'help evolution text')
    patch("const s1 = wStat(id, 1, false), s8 = wStat(id, 8, false), se = wStat(id, 8, true);",
          "const s1 = wStat(id, 1, false), s8 = wStat(id, 6, false), se = wStat(id, 8, true);", 'codex detail stats lvl6')
    patch("yy += uiWrap('8 级觉醒：' + WDESC[id](s8),", "yy += uiWrap('6 级觉醒：' + WDESC[id](s8),", 'codex detail label 6')
    patch("uiWrap('条件：' + m.name + ' 升到 8 级 + 被动「' + ev.needTxt + '」达到 '",
          "uiWrap('条件：' + m.name + ' 升到 6 级 + 被动「' + ev.needTxt + '」达到 '", 'codex detail cond 6')
    patch("至少 2 件进化武器（主武器 8 级 + 被动 2 级）并点满商店基础强化后再挑战",
          "至少 2 件进化武器（主武器 6 级 + 被动 2 级）并点满商店基础强化后再挑战", 'rush prep tip lvl6')
    patch("lines.push('主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 进化 ' + rv.evolved + ' / ' + rv.weaponCount + ' 件');",
          "lines.push('主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 已进化 ' + rv.evolved + ' 件（条件：武器 Lv6 + 被动 Lv2）');", 'review desktop evo line')
    patch("'主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 进化 ' + rv.evolved + '/' + rv.weaponCount + ' · 被动 ' + rv.passivesText,",
          "'主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 已进化 ' + rv.evolved + ' 件 · 被动 ' + rv.passivesText,", 'review narrow evo line')
    patch("if(G.pendingLv&&G.pendingSince!=null&&G.t-G.pendingSince>=4&&!G.didPick)return '点下方强化 · 暂停页可选自动弹卡';",
          "if(G.pendingLv&&G.pendingSince!=null&&G.t-G.pendingSince>=4&&!G.didPick)return '点下方强化 · 自动弹卡可在暂停页/设置切换';", 'objective1 pending hint')

    # 3) 自动弹卡真开关：旧配置项、设置页、暂停页、重置、quality30 积压自动打开逻辑
    patch("['autoPick','升级自动暂停']", "['autoCard33','升级立即弹卡（手动选）']", 'legacy opts autoCard33')
    patch("  rows.autoLow = { x, y, w, h: rowH }; y += rowH + gap;\n  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;",
          "  rows.autoLow = { x, y, w, h: rowH }; y += rowH + gap;\n  rows.autoCard33 = { x, y, w, h: rowH }; y += rowH + gap;\n  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;", 'settings autoCard33 row')
    patch("  if(ctr.autoLow) drawToggleRow(ctr.autoLow, '自动低性能（卡顿自动降特效）', s.autoLowFx !== false, UI.GOLD);",
          "  if(ctr.autoLow) drawToggleRow(ctr.autoLow, '自动低性能（卡顿自动降特效）', s.autoLowFx !== false, UI.GOLD);\n  if(ctr.autoCard33) drawToggleRow(ctr.autoCard33, '自动弹卡（升级立即暂停 · 手动选卡）', prefs1.autoCard33 !== false, UI.GOLD);", 'settings draw autoCard33')
    patch("        if(rows.autoLow && pointInRect(p, rows.autoLow)){ s.autoLowFx = s.autoLowFx === false; saveProf(); sfx('pick'); return; }",
          "        if(rows.autoLow && pointInRect(p, rows.autoLow)){ s.autoLowFx = s.autoLowFx === false; saveProf(); sfx('pick'); return; }\n        if(rows.autoCard33 && pointInRect(p, rows.autoCard33)){ prefs1.autoCard33 = prefs1.autoCard33 === false; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} sfx('pick'); return; }", 'settings click autoCard33')
    patch("pointInRect(p, rows.simple) || pointInRect(p, rows.autoLow) || pointInRect(p, rows.joyMode)) return; // 原逻辑",
          "pointInRect(p, rows.simple) || pointInRect(p, rows.autoLow) || pointInRect(p, rows.autoCard33) || pointInRect(p, rows.joyMode)) return; // 原逻辑", 'settings capture guard autoCard33')
    patch("  if(m.type === 'resetSettings'){ PROF.settings = Object.assign({}, BALANCE.defaults); muted = !!PROF.muted; saveProf(); menuModal = null; showMenuToast('已恢复默认设置', UI.GOLD); sfx('pick'); return; }",
          "  if(m.type === 'resetSettings'){ PROF.settings = Object.assign({}, BALANCE.defaults); muted = !!PROF.muted; prefs1.autoCard33 = true; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} saveProf(); menuModal = null; showMenuToast('已恢复默认设置', UI.GOLD); sfx('pick'); return; }", 'resetSettings autoCard33')
    patch("sound:{ x:bx, y:y0 + 3 * (bh + gap) + 2, w:bw, h:36 }, modalW:Math.min(340,pw-24),",
          "autoCard:{ x:bx, y:y0 + 3 * (bh + gap) + 2, w:(bw - 6) / 2, h:36 }, sound:{ x:bx + (bw + 6) / 2, y:y0 + 3 * (bh + gap) + 2, w:(bw - 6) / 2, h:36 }, modalW:Math.min(340,pw-24),", 'pauseRects split autoCard/sound')
    patch(" uiButton(r.sound,muted?'音效已关 · 点击开启':'音效已开 · 点击静音','ghost',13);",
          " if(r.autoCard) uiButton(r.autoCard,'自动弹卡：'+(prefs1.autoCard33!==false?'开':'关'),'ghost',13);\n uiButton(r.sound,muted?'音效已关 · 开启':'音效已开 · 静音','ghost',13);", 'pause draw autoCard33')
    patch("    else if(pointInRect(p, r.sound)){ muted = !muted; PROF.muted = muted; saveProf(); sfx('pick'); }",
          "    else if(r.autoCard && pointInRect(p, r.autoCard)){ prefs1.autoCard33 = prefs1.autoCard33 === false; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} sfx('pick'); }\n    else if(pointInRect(p, r.sound)){ muted = !muted; PROF.muted = muted; saveProf(); sfx('pick'); }", 'pause click autoCard33')
    patch("""          var autoPref = (typeof prefs1 !== 'undefined' && prefs1 && prefs1.autoPick);
          if(!hype && !autoPref){
            if(window.v4615OpenPending()) return;
          }""",
          """          /* V4.6.33：由 autoCard33 统一接管；关闭时保持待选胶囊手动点开，不再自动打开 */""", 'quality30 pending auto-open disabled')

    # 4) 结算不弹云端校验 toast（只保留 G.cloudResult 供结算展示）
    patch("      v42Toast('🏆 云端已验证：权威积分 ' + (res.serverScore || 0) + ' · 金币 +' + sg + ' · 已计入排行榜', 3600);",
          "      if(MODE !== 'win' && MODE !== 'over') v42Toast('🏆 云端已验证：权威积分 ' + (res.serverScore || 0) + ' · 金币 +' + sg + ' · 已计入排行榜', 3600);", 'cloud verified toast suppress on result')
    patch("      v42Toast('⚠ 本局被标记为异常（' + ((res.verification && res.verification.reason) || '未通过校验') + '），未发放奖励、不进排行榜', 4400);",
          "      if(MODE !== 'win' && MODE !== 'over') v42Toast('⚠ 本局被标记为异常（' + ((res.verification && res.verification.reason) || '未通过校验') + '），未发放奖励、不进排行榜', 4400);", 'cloud flagged toast suppress on result')
    patch("      v42Toast('☁ 本局记为待验证（' + ((res.verification && res.verification.reason) || '离线/本地成绩') + '），不计入排行榜', 3800);",
          "      if(MODE !== 'win' && MODE !== 'over') v42Toast('☁ 本局记为待验证（' + ((res.verification && res.verification.reason) || '离线/本地成绩') + '），不计入排行榜', 3800);", 'cloud pending toast suppress on result')

    # 5) 计时文案统一为「已用时 / 已存活 / 剩余 / 距周一还剩」
    patch("time='距周一 '+fmtTime(Math.ceil(Math.max(0,270-G.t)));",
          "time='距周一还剩 '+fmtTime(Math.ceil(Math.max(0,270-G.t)));", 'classic timer label')
    patch("time=Math.ceil(100*ratio)+'% · '+fmtTime(G.t);",
          "time=Math.ceil(100*ratio)+'% · 已用时 '+fmtTime(G.t);", 'boss timer label')
    patch("deskTop22(p,null,b,x,w,md.name+' · '+(G.char?.name||''),fmtTime(G.t));",
          "deskTop22(p,null,b,x,w,md.name+' · '+(G.char?.name||''),'已存活 '+fmtTime(G.t));", 'other mode timer label')
    patch("const timerTxt=fmtTime(Math.max(0, v.mode==='story'||v.mode==='hidden'?v.timeLeft:(v.dungeon?.elapsed||v.elapsed)));",
          "const timerTxt=(v.mode==='story'||v.mode==='hidden'?'剩余 ':'已用时 ')+fmtTime(Math.max(0, v.mode==='story'||v.mode==='hidden'?v.timeLeft:(v.dungeon?.elapsed||v.elapsed)));", 'v45 timer label')

    # 6) 内部伤害来源 ID 不再泄漏：海报/结算/连战
    patch("const dby = G.dmgBy || {}, nm = { slipper:'拖鞋', horn:'喇叭', keyboard:'键盘', bomb:'表情包', skill:'技能', combo:'连杀', bond:'羁绊', facility:'设施' };",
          "const dby = G.dmgBy || {}, nm = { slipper:'拖鞋', horn:'喇叭', keyboard:'键盘', bomb:'表情包', stapler:'订书机', coffee:'美式咖啡', skill:'技能', combo:'连杀', bond:'羁绊', facility:'设施', hype_burst:'连杀爆发', moyu_pulse:'摸鱼脉冲', moyu_reflect:'摸鱼反伤', wave:'冲击波', wake:'龙卷拖尾', dash:'冲刺', rage:'绷不住', test:'测试攻击', rapid:'连发' };", 'poster dmg names map')
    patch("const parts = Object.keys(dby).map(k => [nm[k] || k, Math.round(dby[k])])",
          "const parts = Object.keys(dby).map(k => [nm[k] || '其他', Math.round(dby[k])])", 'poster no internal id fallback')
    patch("const special={signature:'专属攻击',decoy:'替身破裂',split:'分裂键帽',print:'打印复印',stock:'囤货爆炸',vacation:'带薪休假',harvest:'资本收割',wake:'龙卷拖尾',bond:'羁绊',hype_burst:'连杀爆发',moyu_pulse:'摸鱼脉冲',moyu_reflect:'摸鱼反伤',facility:'设施',rage:'绷不住',wave:'冲击波',dash:'冲刺',explosion:'爆炸',poison:'中毒',burn:'灼烧',thunder:'雷击',knock:'击退',shield:'反伤',adRevive:'复活冲击'};",
          "const special={signature:'专属攻击',decoy:'替身破裂',split:'分裂键帽',print:'打印复印',stock:'囤货爆炸',vacation:'带薪休假',harvest:'资本收割',wake:'龙卷拖尾',bond:'羁绊',hype_burst:'连杀爆发',moyu_pulse:'摸鱼脉冲',moyu_reflect:'摸鱼反伤',facility:'设施',rage:'绷不住',wave:'冲击波',dash:'冲刺',explosion:'爆炸',poison:'中毒',burn:'灼烧',thunder:'雷击',knock:'击退',shield:'反伤',adRevive:'复活冲击',test:'测试攻击',rapid:'连发'};", 'display helper special map')

    # 7) V4.5 结算（v4616DrawV45Result 为最终生效版）：货币用途说明 + 给奖励列表留出空间
    patch("    if(!rewards.length) rewards.push(win ? '通关成功' : '再接再厉，调整路线与异变再战！');\n    const maxRewardBottom = py + ph - 88;",
          "    if(!rewards.length) rewards.push(win ? '通关成功' : '再接再厉，调整路线与异变再战！');\n    const maxRewardBottom = py + ph - 106;", 'v45 result reward bottom reserve currency tip')
    patch("""    if(rcount === 0 && yy + 8 < maxRewardBottom){
      ctx.fillStyle = '#9CA3AF'; ctx.fillText('继续挑战可解锁更多奖励', px + 30, yy + 7);
    }
  }
  const buttons = [];""",
          """    if(rcount === 0 && yy + 8 < maxRewardBottom){
      ctx.fillStyle = '#9CA3AF'; ctx.fillText('继续挑战可解锁更多奖励', px + 30, yy + 7);
    }
    try{
      var tipY = py + ph - 100;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#B8B2D4'; ctx.font = '700 9.5px ' + FONT;
      ctx.fillText(v45ClipText('货币用途：金币→商店永久强化/皮肤 · 熟练度→武器熟练奖励 · 皮肤碎片→兑换皮肤', pw - 52, 9.5, 700), px + 26, tipY);
      ctx.fillText(v45ClipText('隐藏剧情碎片→解锁隐藏剧情 · 勋章/合同→章节荣誉与特殊奖励', pw - 52, 9.5, 700), px + 26, tipY + 14);
    }catch(e){}
  }
  const buttons = [];""", 'v45 result currency usage tip')

    # 8) 模式列表：标题与 pill 间距、窄屏描述 1 行，避免「通关+G80」压住文案
    patch("""    const tx = r.x + 16 + br * 2 + 12, tw = r.w - (tx - r.x) - (sel ? 94 : 18);
    const narrow = r.w < 440;
    ctx.save(); ctx.globalAlpha = locked ? 0.62 : 1;
    uiCenterText(m.name+' · '+sites21[modeSite21[m.id]][0], tx, r.y + (narrow ? 20 : 20), tw - (locked ? 56 : 0), 900, Math.min(narrow ? 17 : 19, r.h * 0.31), locked ? '#B3ADCB' : UI.TEXT, 'left');""",
          """    const tx = r.x + 16 + br * 2 + 12, tw = r.w - (tx - r.x) - (sel ? 94 : 18);
    const narrow = r.w < 440;
    ctx.save(); ctx.globalAlpha = locked ? 0.62 : 1;
    uiCenterText(m.name+' · '+sites21[modeSite21[m.id]][0], tx, r.y + 20, (!narrow && !locked) ? Math.min(tw, 184) : tw - (locked ? 56 : 0), 900, Math.min(narrow ? 17 : 19, r.h * 0.31), locked ? '#B3ADCB' : UI.TEXT, 'left');""", 'mode list title width')
    patch("uiWrap(m.desc, tx, r.y + 36, tw, Math.min(16, r.h * 0.23), 600, Math.min(12.5, r.w * 0.021), UI.SUB, 'left', 2);",
          "uiWrap(m.desc, tx, r.y + (narrow ? 41 : 36), tw, Math.min(16, r.h * 0.23), 600, Math.min(12.5, r.w * 0.021), UI.SUB, 'left', narrow ? 1 : 2);", 'mode list narrow desc one line')
    patch("  const y = (menuPage === 'chars' ? (charPageLayout().footerY - h - 12) : (H - h - 26)) - (1 - k) * 8;",
          "  const topSafe = (menuPage === 'modes' || menuPage === 'prep' || menuPage === 'maps' || menuPage === 'v45map' || menuPage === 'storymap');\n  const y = (topSafe ? 84 : (menuPage === 'chars' ? (charPageLayout().footerY - h - 12) : (H - h - 26))) - (1 - k) * 8;", 'menu toast safe top for list pages')

    # 9) 战前准备：换武器/换角色展开弹窗 + 副标题
    patch("drawPageTitle('战前准备', '可更换模式 / 地图 / 角色 / 初始武器，确认后开割');",
          "drawPageTitle('战前准备', '点击「换角色 / 换武器」展开选择列表，确认后开割');", 'prep subtitle')
    patch("""    if(menuPage === 'prep'){
      const pr = prepRects();
      if(pointInRect(p, pr.start)){ sfx('pick'); requestStartGame(); stop(); return; }
      if(pointInRect(p, pr.weapon)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('weapon'); stop(); return; }
      if(pointInRect(p, pr.char)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('char'); stop(); return; }""",
          """    if(menuPage === 'prep'){
      const pr = prepRects();
      if(typeof window.v4633PrepPointer === 'function' && window.v4633PrepPointer(p)){ stop(); return; }
      if(pointInRect(p, pr.start)){ sfx('pick'); requestStartGame(); stop(); return; }
      if(pointInRect(p, pr.weapon)){ if(typeof window.v4633OpenPrepPicker === 'function'){ window.v4633OpenPrepPicker('weapon'); stop(); return; } if(typeof v4613CyclePrep === 'function') v4613CyclePrep('weapon'); stop(); return; }
      if(pointInRect(p, pr.char)){ if(typeof window.v4633OpenPrepPicker === 'function'){ window.v4633OpenPrepPicker('char'); stop(); return; } if(typeof v4613CyclePrep === 'function') v4613CyclePrep('char'); stop(); return; }""", 'prep click open picker')
    patch("""    if(menuPage === 'prep'){
      if(k === 'enter' || k === ' '){ requestStartGame(); stop(); }
      else if(k === 'escape'){ menuPage = 'main'; stop(); }
      return;
    }""",
          """    if(menuPage === 'prep'){
      if(typeof window.v4633PrepKey === 'function' && window.v4633PrepKey(k)){ stop(); return; }
      if(k === 'enter' || k === ' '){ requestStartGame(); stop(); }
      else if(k === 'escape'){ menuPage = 'main'; stop(); }
      return;
    }""", 'prep key picker capture')

    # 10) 秘境路线弹窗暂停按钮 + P 键
    patch("""    if(ov.type === 'dungeon_branch' && ov.v4616Branch){
      for(const row of (rr.rows || [])){""",
          """    if(ov.type === 'dungeon_branch' && ov.v4616Branch){
      if(typeof window.v4633OverlayPointer === 'function' && window.v4633OverlayPointer(p)) return true;
      for(const row of (rr.rows || [])){""", 'dungeon pointer pause button')
    patch("""      if(ov.type === 'dungeon_branch' && ov.v4616Branch){
        if(!ov.locked && (k === '1' || k === '2' || k === '3')){""",
          """      if(ov.type === 'dungeon_branch' && ov.v4616Branch){
        if(k === 'p' && typeof window.v4633PauseOverlay === 'function' && window.v4633PauseOverlay()) return true;
        if(!ov.locked && (k === '1' || k === '2' || k === '3')){""", 'dungeon key P pause')

    # 11) 事件池：新增 3 个事件 + 圈/危险区绘制与文案
    patch("/* ---------- 随机事件（8 个，含开始/进行/完成/失败状态） ---------- */",
          "/* ---------- 随机事件（11 个，含开始/进行/完成/失败状态） ---------- */", 'events comment 11')
    patch("  { id:'system_crash',  name:'系统崩溃',     glyph:'崩', color:'#EF4444', dur:10, kind:'collect', count:3, label:'报错弹窗', glyphItem:'!', desc:'收集 3 个报错弹窗并躲开危险区',       reward:{ gold:15, item:true }, interval:30 }\n];",
          """  { id:'system_crash',  name:'系统崩溃',     glyph:'崩', color:'#EF4444', dur:10, kind:'collect', count:3, label:'报错弹窗', glyphItem:'!', desc:'收集 3 个报错弹窗并躲开危险区',       reward:{ gold:15, item:true }, interval:30 },
  { id:'koi_wish',      name:'工位锦鲤许愿', glyph:'鲤', color:'#FFD23F', dur:12, kind:'stay', goal:2.2, radius:110, desc:'站进锦鲤圈许愿 2.2 秒：回血并拿金币与经验', reward:{ gold:22, xp:24, heal:0.15 }, interval:28 },
  { id:'req_change',    name:'需求变更',     glyph:'变', color:'#F59E0B', dur:10, kind:'collect', count:3, label:'新需求', glyphItem:'变', desc:'捡起 3 份新需求，躲开橙色变更红圈', reward:{ gold:22, xp:34 }, interval:28 },
  { id:'blame',         name:'甩锅大战',     glyph:'锅', color:'#EF4444', dur:10, kind:'kill', count:4, label:'甩锅同事', desc:'击败 4 个甩锅同事，把锅甩回去', reward:{ gold:20, xp:32 }, interval:26 }
];""", 'events add koi/req_change/blame')
    patch("""  } else if(def.id === 'moyu_time'){
    ev.zone = { x:p.x, y:p.y, r:def.radius || 120 };
  }""",
          """  } else if(def.id === 'moyu_time'){
    ev.zone = { x:p.x, y:p.y, r:def.radius || 120 };
  } else if(def.id === 'koi_wish'){
    ev.zone = { x:p.x + 80, y:p.y - 30, r:def.radius || 110 };
  } else if(def.id === 'blame'){
    for(let i = 0; i < 4; i++){
      const a = i / 4 * 6.283 + 0.3, rd = 200 + (i % 2) * 40, pt = v46ClampPoint(p.x + Math.cos(a) * rd, p.y + Math.sin(a) * rd);
      try{ const e = spawnEnemy(i % 2 ? '卷' : '催', pt.x, pt.y); if(e){ e.v46EvtId = ev.id; e.v46EvtLabel = '甩锅同事'; ev.marked.push(e); } }catch(err){}
    }
  }""", 'events start koi/blame')
    patch("""  } else if(def.kind === 'stay'){
    const z = ev.zone;
    if(z && dist2(p.x, p.y, z.x, z.y) <= z.r * z.r){
      ev.stayT += dt;
      ev.progress = Math.min(ev.goal, ev.stayT);
      if(ev.stayT >= ev.goal){ v46EndEvent(true, '摸鱼成功'); return; }
    }
    if(ev.t >= ev.dur) v46EndEvent(false, '离开摸鱼圈超时');""",
          """  } else if(def.kind === 'stay'){
    const z = ev.zone, koi = def.id === 'koi_wish';
    if(z && dist2(p.x, p.y, z.x, z.y) <= z.r * z.r){
      ev.stayT += dt;
      ev.progress = Math.min(ev.goal, ev.stayT);
      if(ev.stayT >= ev.goal){ v46EndEvent(true, koi ? '锦鲤许愿成功' : '摸鱼成功'); return; }
    }
    if(ev.t >= ev.dur) v46EndEvent(false, koi ? '锦鲤圈超时' : '离开摸鱼圈超时');""", 'events stay koi completion')
    patch("""  if(def.id === 'system_crash' && ev.status === 'running'){
    ev.spawnT -= dt;
    if(ev.spawnT <= 0){
      ev.spawnT = 3.0;
      const a = seedRandom2() * 6.283, rd = 130 + seedRandom2() * 90;
      let hx = p.x + Math.cos(a) * rd, hy = p.y + Math.sin(a) * rd;
      if(dist2(hx, hy, p.x, p.y) < 100 * 100){ hx = p.x + Math.cos(a) * 190; hy = p.y + Math.sin(a) * 190; }
      try{
        if(typeof spawnHazard === 'function') spawnHazard({ x:hx, y:hy, r:62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:'#EF4444' });
        else G.hazards.push({ x:hx, y:hy, r:62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:'#EF4444' });
      }catch(err){}
    }
  }""",
          """  if((def.id === 'system_crash' || def.id === 'req_change') && ev.status === 'running'){
    ev.spawnT -= dt;
    if(ev.spawnT <= 0){
      ev.spawnT = def.id === 'req_change' ? 2.8 : 3.0;
      const a = seedRandom2() * 6.283, rd = 130 + seedRandom2() * 90;
      let hx = p.x + Math.cos(a) * rd, hy = p.y + Math.sin(a) * rd;
      if(dist2(hx, hy, p.x, p.y) < 100 * 100){ hx = p.x + Math.cos(a) * 190; hy = p.y + Math.sin(a) * 190; }
      try{
        const hObj = { x:hx, y:hy, r:def.id === 'req_change' ? 70 : 62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:def.id === 'req_change' ? '#F59E0B' : '#EF4444' };
        if(typeof spawnHazard === 'function') spawnHazard(hObj);
        else G.hazards.push(hObj);
      }catch(err){}
    }
  }""", 'events req_change hazards')
    patch("""  // 事件：摸鱼圈
  if(s.event && s.event.zone){
    const z = s.event.zone, k = Math.max(0, Math.min(1, s.event.stayT / Math.max(0.1, s.event.goal)));
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.fillStyle = 'rgba(46,211,183,' + (0.12 + 0.06 * pulse).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2ED3B7'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 26;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(z.x, z.y, z.r - 8, -1.57, -1.57 + 6.283 * k); ctx.stroke();
    ctx.fillStyle = '#E0FFF9'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('摸鱼圈 · 停留 ' + s.event.stayT.toFixed(1) + '/' + s.event.goal + 's', z.x, z.y);
    ctx.restore();
  }""",
          """  // 事件：摸鱼圈 / 锦鲤许愿圈
  if(s.event && s.event.zone){
    const z = s.event.zone, k = Math.max(0, Math.min(1, s.event.stayT / Math.max(0.1, s.event.goal)));
    const koi = !!(s.event.def && s.event.def.id === 'koi_wish');
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.fillStyle = koi ? ('rgba(255,210,63,' + (0.12 + 0.06 * pulse).toFixed(3) + ')') : ('rgba(46,211,183,' + (0.12 + 0.06 * pulse).toFixed(3) + ')');
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = koi ? '#FFD23F' : '#2ED3B7'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 26;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(z.x, z.y, z.r - 8, -1.57, -1.57 + 6.283 * k); ctx.stroke();
    const txt = (koi ? '锦鲤许愿圈 · 许愿 ' : '摸鱼圈 · 停留 ') + s.event.stayT.toFixed(1) + '/' + s.event.goal + 's';
    ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = Math.max(120, ctx.measureText(txt).width + 24), th = 24, lx = z.x - tw / 2, ly = z.y + z.r - 18, lr = 12;
    ctx.beginPath();
    ctx.moveTo(lx + lr, ly - th / 2); ctx.lineTo(lx + tw - lr, ly - th / 2); ctx.arcTo(lx + tw, ly - th / 2, lx + tw, ly - th / 2 + lr, lr);
    ctx.lineTo(lx + tw, ly + th / 2 - lr); ctx.arcTo(lx + tw, ly + th / 2, lx + tw - lr, ly + th / 2, lr);
    ctx.lineTo(lx + lr, ly + th / 2); ctx.arcTo(lx, ly + th / 2, lx, ly + th / 2 - lr, lr);
    ctx.lineTo(lx, ly - th / 2 + lr); ctx.arcTo(lx, ly - th / 2, lx + lr, ly - th / 2, lr); ctx.closePath();
    ctx.fillStyle = 'rgba(15,18,32,0.82)'; ctx.fill();
    ctx.strokeStyle = koi ? 'rgba(255,210,63,0.85)' : 'rgba(46,211,183,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = koi ? '#FFF4C2' : '#E0FFF9'; ctx.fillText(txt, z.x, ly + 0.5);
    ctx.restore();
  }""", 'events draw koi zone')

    # 12) 后期伤害数字聚合（阈值随 90s/140s 与敌人数拉长；高频非暴击直接并入已有标签）
    patch("""function mergeDamage1(e,d,weak,crit){
  const b=e.float1;
  if(b&&G.t-b.t<.1){
    b.sum+=d;
    const label=G.texts.find(t=>t.bucket===b);if(label){label.bold=label.bold||weak||crit;label.size=Math.max(label.size,crit?26:weak?22:16);label.text=(weak||label.text.startsWith('弱点')?'弱点 ':'')+Math.round(b.sum)}
    return false;
  }
  e.float1={t:G.t,sum:d};return true;
}""",
          """function mergeDamage1(e,d,weak,crit){
  const b=e.float1,eN=(G.enemies&&G.enemies.length)||0,late=G.t>95;
  const win=late?(G.t>140&&eN>70?.30:.20):.1;
  if(b&&(G.t-b.t<win||(late&&b.t+0.9>G.t&&G.texts.length>38))){
    b.sum+=d;b.n=(b.n||1)+1;
    const label=G.texts.find(t=>t.bucket===b);if(label){label.bold=label.bold||weak||crit;label.size=Math.max(label.size,crit?26:weak?22:16);label.text=(weak||label.text.startsWith('弱点')?'弱点 ':'')+Math.round(b.sum)+(b.n>=3?' ×'+b.n:'')}
    return false;
  }
  if(G.t>125&&eN>72&&G.texts.length>54&&!weak&&!crit)return false;
  e.float1={t:G.t,sum:d,n:1};return true;
}""", 'mergeDamage1 late aggregation')

    # 13) 注入 muse33.js 运行时（必须在自动化测试标记之前，仍在主脚本作用域内）
    js = Path(root, 'v46_src', 'muse33.js').read_text(encoding='utf-8-sig')
    marker = '/* 供自动化测试用 */\nwindow.__abs = {'
    if s.count(marker) != 1:
        raise ValueError(('muse33 marker', s.count(marker)))
    s = s.replace(marker, js + '\n\n' + marker, 1)

    # 防御性校验：不允许旧 8 级进化文案残留
    for bad in ["maxLvl:8", "w.lvl >= 8", "升到 8 级", "8 级觉醒"]:
        if bad in s:
            raise ValueError(('muse33 leftover', bad, s.count(bad)))
    return s