# -*- coding: utf-8 -*-
"""V4.6.35：按 Muse 第三轮复测报告的 5 项建议落地。
P0-1 统一结算三件套与双重重开 / P0-2 预警提前量与横幅单队列 / P0-3 状态与文案 bug
P1-4 秘境曲线与剧情撤离透明化 / P1-5 普通模式金币钩子
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse35', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号 ----------
    patch("const APP_VERSION = '4.6.34';", "const APP_VERSION = '4.6.35';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.34',", "window.__w31 = {\n    version: '4.6.35',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.34',", "window.__muse33 = {\n    version: '4.6.35',", '__muse33.version')
    patch("const V46_VERSION = '4.6.34';", "const V46_VERSION = '4.6.35';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.34',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.35',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.34';", "const V4616_VERSION = '4.6.35';", 'V4616_VERSION')

    # ---------- 2) 经典结算：双按钮绘制 + 面板增高给统一复盘卡 ----------
    old_btn = """  // 底部按钮
  const b = overBtn();
  uiButton(b, (win ? '再爽一把' : '再来一把') + ((('ontouchstart' in window) || W < 700) ? '' : ' (R)'), 'primary', Math.round(Math.min(22, b.h * 0.4)));"""
    new_btn = """  // 底部按钮（V4.6.35：同构筑重开 + 换流派重开双按钮）
  const __v4635btns = (window.__muse35 && typeof window.__muse35.classicButtons === 'function') ? window.__muse35.classicButtons() : (function(){ const b = overBtn(); return [{ x:b.x, y:b.y, w:b.w, h:b.h, id:'same', label:(win ? '再爽一把' : '再来一把') }]; })();
  for(const __v4635b of __v4635btns){
    uiButton(__v4635b, __v4635b.label, __v4635b.id === 'swap' ? 'secondary' : 'primary', Math.round(Math.min(__v4635b.id === 'swap' ? 18 : 21, __v4635b.h * 0.38)));
  }"""
    patch(old_btn, new_btn, 'classic dual restart buttons')

    old_body = "const bodyH = narrow ? (END_TAB === 'summary' ? 104 + v46EndCardN * 28 : 214) : (END_TAB === 'summary' ? 138 + v46EndCardN * 28 : 128);"
    new_body = "const bodyH = narrow ? (END_TAB === 'summary' ? 104 + v46EndCardN * 28 + 138 : 214) : (END_TAB === 'summary' ? 138 + v46EndCardN * 28 + 138 : 128);"
    patch(old_body, new_body, 'endTabRects extra review height')

    # V4.5 复盘卡高度 118 -> 134（两条进度条可视化）
    patch("  v4616DrawReviewCard(px + 18, yy, pw - 36, rv);\n  yy += 118 + 8;",
          "  v4616DrawReviewCard(px + 18, yy, pw - 36, rv);\n  yy += 134 + 8;",
          'v45 review card advance')

    # ---------- 3) 指针钩子：插到 muse34 全局点击监听最前面 ----------
    patch("      if(!e || e.__muse34Handled) return;\n      var p = (typeof canvasPos === 'function') ? canvasPos(e) : null;",
          "      if(!e || e.__muse34Handled) return;\n      if(typeof window.__v4635PointerPre === 'function' && window.__v4635PointerPre(e)) return;\n      var p = (typeof canvasPos === 'function') ? canvasPos(e) : null;",
          'muse34 pointer hook')

    # ---------- 4) 退出清理“继续”残留 ----------
    patch("    try{ MODE = 'menu'; menuPage = 'main'; if(G) G.pausedByBlur = false; }catch(e){}\n  };\n\n  /* ============ 11. 主页收束",
          "    try{ if(window.__v4635ClearResume) window.__v4635ClearResume(); }catch(_e){}\n    try{ MODE = 'menu'; menuPage = 'main'; if(G) G.pausedByBlur = false; }catch(e){}\n  };\n\n  /* ============ 11. 主页收束",
          'exit clear resume')

    # ---------- 5) 主页：一键开割副文案明确当前模式；全部解锁后显示商店金币钩子 ----------
    patch("enamel21(l.main, '一键开割！', 0, v4634CharName(cid) + '  /  ' + mname);",
          "enamel21(l.main, '一键开割！', 0, '当前：' + mname + ' · ' + v4634CharName(cid));",
          'home one-click subcopy')
    patch("    return { text:'已解锁全部角色 · 冲高分或补商店永久强化', cur:1, need:1, ratio:1, page:'shop' };",
          """    var _v4635ns = (typeof v4634NextShop === 'function') ? v4634NextShop() : null;
    if(_v4635ns){
      var _v4635g = Number(PROF.gold) || 0, _v4635gap = Math.max(0, _v4635ns.cost - _v4635g);
      return { text:'商店下一项「' + _v4635ns.name + '」G' + _v4635ns.cost + (_v4635gap > 0 ? (' · 再攒 G' + _v4635gap) : ' · 可购买'), cur:Math.min(_v4635ns.cost, _v4635g), need:_v4635ns.cost, ratio:Math.min(1, _v4635g / Math.max(1, _v4635ns.cost)), page:'shop' };
    }
    return { text:'已解锁全部角色 · 商店强化已满级，冲高分吧', cur:1, need:1, ratio:1, page:'shop' };""",
          'home next shop goal')

    # ---------- 6) 每日分享：保留按钮绘制，逻辑由 muse35 接管弹层 ----------

    # 6.5) 首局小目标胶囊下移到 HUD 下方，避免盖住等级/经验文字
    old_goal_pill = "      var w = Math.min(W - 24, 340), x = (W - w) / 2, h = 30, yy = 66;"
    new_goal_pill = "      var _gphone = (W < 620 && H >= 540); var w = Math.min(W - 24, 340), x = (W - w) / 2, h = 26, yy = Math.max(86, H * 0.105); if(_gphone){ w = Math.min(340, W - 92); x = 10; }"
    patch(old_goal_pill, new_goal_pill, 'newbie goal capsule below HUD')
    old_goal_txt = "ctx.fillText('首局小目标：活过 90 秒 · 还差 ' + Math.ceil(left) + 's · 奖励 G+80', W / 2, yy + h / 2 + 1, w - 18);"
    new_goal_txt = "ctx.fillText('首局小目标：活过 90 秒 · 还差 ' + Math.ceil(left) + 's · 奖励 G+80', x + w / 2, yy + h / 2 + 1, w - 18);"
    patch(old_goal_txt, new_goal_txt, 'newbie goal capsule centered in its own box')

    # ---------- 7) 更多面板专属图标 ----------
    old_more_icon = "      try{ navArt21(iconKey === '剧情' ? 'daily' : (iconKey === 'BOSS' ? 'ach' : (iconKey === '秘境' ? 'codex' : iconKey)), r.x + 26, r.y + r.h * 0.38, ch < 56 ? 0.78 : 0.92); }catch(e){}"
    new_more_icon = "      try{ window.__v4635MoreIcon(iconKey, r.x + r.w * 0.5, r.y + r.h * 0.34, ch < 56 ? 0.78 : 0.92, it); }catch(e){}"
    patch(old_more_icon, new_more_icon, 'more panel custom icons')
    old_more_label = "      txt21(it[1], r.x + r.w * 0.5 + 10, r.y + r.h * 0.56, Math.min(14.5, Math.max(11.5, ch * 0.23)), hov ? mint21 : foam21, r.w - 28, 'center', 800);"
    new_more_label = "      txt21(it[1], r.x + r.w * 0.5, r.y + r.h * 0.80, Math.min(14, Math.max(11.5, ch * 0.22)), hov ? mint21 : foam21, r.w - 14, 'center', 800);"
    patch(old_more_label, new_more_label, 'more panel label below icon')

    # ---------- 8) 模式页：最终生效的 drawModesPage 整体替换为不重叠布局 ----------
    start_marker = "function drawModesPage(){"
    end_marker = "\n/* ==================== 地图选择 05 ==================== */"
    start = s.find(start_marker, 600000)
    if start < 0:
        raise ValueError(('muse35', 'drawModesPage start not found'))
    end = s.find(end_marker, start)
    if end < 0:
        raise ValueError(('muse35', 'drawModesPage end not found'))
    new_modes = """function drawModesPage(){
  // V4.6.35 由 muse35 统一接管绘制（标题 / 右上徽标 / 说明 / 时间·奖励·星级 固定行，不重叠）
  if(window.__muse35 && typeof window.__muse35.drawModes === 'function'){ window.__muse35.drawModes(); return; }
}"""
    s = s[:start] + new_modes + s[end:]

    # ---------- 9) 危险预警：普通精英 slam1 直接 push 的红圈提前量 0.9 -> 1.6 ----------
    patch("G.hazards.push({kind:'slam1', x:p.x, y:p.y, r:96, t:0, dur:0.9, dmg:Math.round(e.dmg * 1.35), color:'#3F3F46' });",
          "G.hazards.push({kind:'slam1', x:p.x, y:p.y, r:96, t:0, dur:1.6, dmg:Math.round(e.dmg * 1.35), color:'#3F3F46' });",
          'slam1 warning duration')
    # 危险圈浅色背景加深描边
    old_ring_stroke = "        ctx.strokeStyle = colHex; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 42;"
    new_ring_stroke = "        ctx.strokeStyle = 'rgba(8,6,18,0.86)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.2832); ctx.stroke();\n        ctx.strokeStyle = colHex; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 42;"
    patch(old_ring_stroke, new_ring_stroke, 'danger ring dark backing stroke')
    # 事件圈：浅色背景加深描边 + 提高填充对比
    patch("    ctx.fillStyle = koi ? ('rgba(255,210,63,' + (0.12 + 0.06 * pulse).toFixed(3) + ')') : ('rgba(46,211,183,' + (0.12 + 0.06 * pulse).toFixed(3) + ')');\n    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();\n    ctx.strokeStyle = koi ? '#FFD23F' : '#2ED3B7'; ctx.lineWidth = 5;",
          "    ctx.fillStyle = koi ? ('rgba(255,210,63,' + (0.22 + 0.10 * pulse).toFixed(3) + ')') : ('rgba(46,211,183,' + (0.22 + 0.10 * pulse).toFixed(3) + ')');\n    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();\n    ctx.strokeStyle = 'rgba(8,6,18,0.86)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke();\n    ctx.strokeStyle = koi ? '#FFD23F' : '#2ED3B7'; ctx.lineWidth = 5;",
          'event zone contrast')

    # ---------- 10) BOSS 连战口径：5 位主线 BOSS 随机抽 3 位 ----------
    patch("    ctx.fillText('连续挑战 3 位主线 BOSS（随机顺序）· 确认后才会开战', tx, pn.y + 62, tw);",
          "    ctx.fillText('从 5 位主线 BOSS 随机抽取 3 位连战 · 确认后才会开战', tx, pn.y + 62, tw);",
          'rush prep subtitle')
    patch("    lines.push(['可能遭遇', '王经理 / 张总 / 太阳暴君 / 404不存在兽 / 终极CEO周一', '#E5E7EB']);",
          "    lines.push(['可能遭遇', '王经理 / 张总 / 太阳暴君 / 404不存在兽 / 终极CEO周一（5 位中随机 3 位）', '#E5E7EB']);",
          'rush prep pool copy')

    # ---------- 11) 剧情页旧版本号清理 ----------
    patch("  const label = '★ 剧情闯关 · V4.5 ★';", "  const label = '★ 剧情闯关 · 职场生存战 ★';", 'story page label version')
    patch("  const title = mob ? '剧情闯关 · V4.5' : '剧情闯关 · 职场生存战 V4.5';",
          "  const title = mob ? '剧情闯关' : '剧情闯关 · 职场生存战';", 'story page title version')

    # ---------- 12) 秘境种子 ID 不再暴露在 UI ----------
    patch(" + ' · 种子 ' + String(res.seed || '').slice(0, 12)", "", 'dungeon result seed x2', n=2)
    patch(", '秘境积分 ' + sc + ' · 种子 ' + String(run.seed).slice(0, 12)", ", '秘境积分 ' + sc", 'dungeon reward seed')
    patch("'种子：' + String(run.seed).slice(0, 14) + ' · 路线 '", "'路线 '", 'dungeon checkpoint seed')

    # ---------- 13) 秘境前两间加压 50%；BOSS 房减伤 + 进门前补给在 muse35 包装中 ----------
    patch("    cfg.spawnWaves = [{ t:0, units:[['韭',5],['卷',2]] }, { t:9, units:[['钟',3],['韭',4]] }, { t:19, units:[['卷',2],['钟',2]] }];\n    cfg.objectives = [{ type:'kill', key:'clear', label:'清理秘境敌人', count: room.count }];",
          "    cfg.spawnWaves = [{ t:0, units:[['韭',5],['卷',2]] }, { t:9, units:[['钟',3],['韭',4]] }, { t:19, units:[['卷',2],['钟',2]] }];\n    if(room.idx <= 1){\n      cfg.spawnRate = 1.65;\n      cfg.spawnWaves.forEach(function(w){ w.units.forEach(function(u){ u[1] = Math.max(1, Math.round(u[1] * 1.5)); }); });\n    }\n    cfg.objectives = [{ type:'kill', key:'clear', label:'清理秘境敌人', count: room.idx <= 1 ? Math.round(room.count * 1.5) : room.count }];",
          'dungeon battle room boost')
    patch("    cfg.objectives = [{ type:'kill', key:'clear', label:'击败秘境精英与守卫', count: room.count }];",
          "    cfg.objectives = [{ type:'kill', key:'clear', label:'击败秘境精英与守卫', count: room.idx <= 1 ? Math.max(room.count, 8) : room.count }];",
          'dungeon elite room count')
    patch("  const hpMul = af && af.eliteUp ? 1.5 : (af && af.hpMul ? af.hpMul : 1.15);",
          "  const hpMul = (af && af.eliteUp ? 1.5 : (af && af.hpMul ? af.hpMul : 1.15)) * ((room.idx || 0) <= 1 ? 1.35 : 1);",
          'dungeon elite hp boost')
    patch("  for(let i=0;i<2;i++){\n    const q = v45SpawnPoint(250 + i * 80, 350 + i * 60);",
          "  for(let i=0;i<(room.idx <= 1 ? 3 : 2);i++){\n    const q = v45SpawnPoint(250 + i * 80, 350 + i * 60);",
          'dungeon elite extra elite')
    patch("  for(let i=0;i<4;i++){\n    const q = v45SpawnPoint(230, 330);\n    v45SpawnEnemy(['韭','卷'][i % 2], q.x, q.y, {});",
          "  for(let i=0;i<(room.idx <= 1 ? 6 : 4);i++){\n    const q = v45SpawnPoint(230, 330);\n    v45SpawnEnemy(['韭','卷'][i % 2], q.x, q.y, {});",
          'dungeon elite extra guards')

    # ---------- 14) 剧情撤离：按钮/页脚说明保留阶段奖励算法；toast 由 muse35 透明化（见 JS 包装） ----------
    patch("    { id:'exit', label:'保存并返回地图', color:'#E5E7EB', hover:'#FFFFFF' }",
          "    { id:'exit', label:'撤离并返回地图', color:'#E5E7EB', hover:'#FFFFFF' }",
          'v45 pause exit label')
    patch("  ctx.fillText('快捷键：P / ESC 继续 · R 重开 · 撤离保留阶段奖励', W / 2, py + ph - 22);",
          "  ctx.fillText('撤离保留阶段奖励：每30秒熟练+1（上限6）· 每60秒金币+4', W / 2, py + ph - 22);",
          'v45 pause exit reward rule')
    old_exit_msg = "        var msg = '已保留阶段奖励：熟练度 +' + partial.mastery + ' · 金币 +' + partial.gold + '（撤离也能带走，随时可继续挑战）';"
    new_exit_msg = "        var msg = '已撤离 · 用时 ' + fmtTime(partial.elapsed || 0) + '：保留阶段奖励 熟练度+' + partial.mastery + ' · 金币+' + partial.gold + '（每30秒熟练+1/上限6，每60秒金币+4；本局 G' + Math.max(0, Math.floor(Number(G && G.gold) || 0)) + ' 不计入，通关才结算全部通关奖励）';"
    patch(old_exit_msg, new_exit_msg, 'v45 exit reward toast')
    # 撤离提示停留更久
    patch("        try{ if(typeof v45Toast === 'function') v45Toast(msg, '#FFD23F'); }catch(e){}",
          "        try{ if(typeof v45Toast === 'function'){ v45Toast(msg, '#FFD23F'); V45_UI.toastT = Math.max(V45_UI.toastT || 0, 5.6); } }catch(e){}",
          'v45 exit reward toast duration')

    # ---------- 14.5) 每日挑战分享：早期菜单 capture 监听会吞掉 daily 页非开始按钮点击，前置接入分享弹层 ----------
    early_head = "addEventListener('pointerdown', function(e){\n  if(e.target && e.target !== cvs) return; // V4.2：DOM 覆盖层（社区面板/输入框/按钮）的点击不进入画布菜单逻辑\n  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;\n"
    early_new = early_head + "  try{ if(window.__v4635SharePointer && window.__v4635SharePointer(p)){ e.stopImmediatePropagation(); e.preventDefault(); return; } }catch(_e35){}\n"
    patch(early_head, early_new, 'daily share modal pointer guard in menu listener')
    daily_old = "    if(menuPage === 'daily'){\n      if(pointInRect(p, backBtn())) return;\n      if(pointInRect(p, dailyStartBtn())){ sfx('pick'); startDailyRun(); stop(); return; }\n      stop(); return;\n    }"
    daily_new = "    if(menuPage === 'daily'){\n      if(pointInRect(p, backBtn())) return;\n      if(pointInRect(p, dailyStartBtn())){ sfx('pick'); startDailyRun(); stop(); return; }\n      try{ var _sr35 = (window.__muse34 && window.__muse34.dailyShareRect) ? window.__muse34.dailyShareRect() : null; if(_sr35 && pointInRect(p, _sr35) && typeof window.__v4635DailyShare === 'function'){ window.__v4635DailyShare(); stop(); return; } }catch(_e35){}\n      stop(); return;\n    }"
    patch(daily_old, daily_new, 'daily share button click in menu listener')

    # ---------- 15) 注入 V4.6.35 运行时代码 ----------
    js_file = Path(root) / 'v46_src' / 'muse35.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse35.js')
    return s