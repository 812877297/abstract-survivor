# -*- coding: utf-8 -*-
"""V4.6.34：按 Muse 第二轮完整反馈全量优化（7 项核查缺口 + 新问题 + P0/P1/P2 留存）。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse34', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号 ----------
    patch("const APP_VERSION = '4.6.33';", "const APP_VERSION = '4.6.34';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.33',", "window.__w31 = {\n    version: '4.6.34',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.33',", "window.__muse33 = {\n    version: '4.6.34',", '__muse33.version')
    patch("const V46_VERSION = '4.6.23';", "const V46_VERSION = '4.6.34';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.23',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.34',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.23';", "const V4616_VERSION = '4.6.34';", 'V4616_VERSION')

    # ---------- 2) 进化门槛 6+2 全链路文案统一 ----------
    patch(
        "out.desc=EVO[id].name+' · 需武器满级及本项 ' + (BALANCE.evoPassiveLv || 2) + ' 级';",
        "out.desc=(WEAPONS[id] ? WEAPONS[id].name : '主武器') + ' Lv6 满级 + 本项 ' + (BALANCE.evoPassiveLv || 2) + ' 级 → 进化为「' + EVO[id].name + '」';",
        'pickInfo evo desc')
    patch(
        "uiWrap('升级时随机出现对应强化卡；部分被动是武器进化的前置条件（红温 / 格局打开 / 急急急 / 没完没了）。',",
        "uiWrap('升级时随机出现对应强化卡；武器进化为 6 级满级 + 对应被动 2 级（红温 / 格局打开 / 急急急 / 没完没了）。',",
        'codex passive evo hint')
    patch(
        "['武器进化', '武器升到 6 级 + 对应被动升到 2 级 → 自动进化为终极形态。'],",
        "['武器进化', '武器升到 6 级 + 对应被动升到 2 级 → 自动进化为终极形态（6 级满级即可）；升级卡/图鉴会显示当前进度和还差几级。'],",
        'help evo line')

    # ---------- 3) 自动弹卡开关：统一 setter，重置走 setter ----------
    patch(
        "if(rows.autoCard33 && pointInRect(p, rows.autoCard33)){ prefs1.autoCard33 = prefs1.autoCard33 === false; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} sfx('pick'); return; }",
        "if(rows.autoCard33 && pointInRect(p, rows.autoCard33)){ if(window.__muse34SetAutoCard) window.__muse34SetAutoCard(prefs1.autoCard33 === false); else prefs1.autoCard33 = prefs1.autoCard33 === false; sfx('pick'); return; }",
        'settings autocard')
    patch(
        "else if(r.autoCard && pointInRect(p, r.autoCard)){ prefs1.autoCard33 = prefs1.autoCard33 === false; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} sfx('pick'); }",
        "else if(r.autoCard && pointInRect(p, r.autoCard)){ if(window.__muse34SetAutoCard) window.__muse34SetAutoCard(prefs1.autoCard33 === false); else prefs1.autoCard33 = prefs1.autoCard33 === false; sfx('pick'); }",
        'classic pause autocard')
    patch(
        "if(m.type === 'resetSettings'){ PROF.settings = Object.assign({}, BALANCE.defaults); muted = !!PROF.muted; prefs1.autoCard33 = true; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} saveProf(); menuModal = null; showMenuToast('已恢复默认设置', UI.GOLD); sfx('pick'); return; }",
        "if(m.type === 'resetSettings'){ PROF.settings = Object.assign({}, BALANCE.defaults); muted = !!PROF.muted; if(window.__muse34SetAutoCard) window.__muse34SetAutoCard(true); else { prefs1.autoCard33 = true; try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(err){} } saveProf(); menuModal = null; showMenuToast('已恢复默认设置', UI.GOLD); sfx('pick'); return; }",
        'resetSettings autocard')
    # 待选胶囊上移，远离底部武器栏
    patch("const y = Math.max(68, m.y - h - 12);", "const y = Math.max(68, m.y - h - 36);", 'pending chip offset')

    # ---------- 4) V4.5 暂停页：加高 + 自动弹卡/音效开关 ----------
    patch("const pw = Math.min(W - 28, 430), ph = 340;", "const pw = Math.min(W - 28, 430), ph = Math.min(H - 24, 398);", 'v45 pause height')
    old_pause_btns = """  const rects = { buttons: [] };
  const bw = pw - 56, bh = 46, gap = 12;
  let yy = py + 108;
  for(const b of buttons){
    const r = { x: px + 28, y: yy, w: bw, h: bh };
    uiButton(r,b.label,b.id==='resume'?'primary':b.id==='exit'?'ghost':'secondary',15);
    rects.buttons.push({ x:r.x, y:r.y, w:r.w, h:r.h, id:b.id });
    yy += bh + gap;
  }
  ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('快捷键：P / ESC 继续 · R 重开', W / 2, py + ph - 24);"""
    new_pause_btns = """  const rects = { buttons: [] };
  const bw = pw - 56, bh = 42, gap = 10;
  let yy = py + 100;
  for(const b of buttons){
    const r = { x: px + 28, y: yy, w: bw, h: bh };
    uiButton(r,b.label,b.id==='resume'?'primary':b.id==='exit'?'ghost':'secondary',14);
    rects.buttons.push({ x:r.x, y:r.y, w:r.w, h:r.h, id:b.id });
    yy += bh + gap;
  }
  {
    const tg = 8, tw = (bw - tg) / 2, th = 36, ty = yy + 2;
    const rAuto = { x: px + 28, y: ty, w: tw, h: th };
    uiButton(rAuto, '自动弹卡：' + (prefs1.autoCard33 !== false ? '开' : '关'), 'ghost', 12.5);
    rects.buttons.push({ x:rAuto.x, y:rAuto.y, w:rAuto.w, h:rAuto.h, id:'autocard' });
    const rSnd = { x: px + 28 + tw + tg, y: ty, w: tw, h: th };
    uiButton(rSnd, muted ? '音效：关' : '音效：开', 'ghost', 12.5);
    rects.buttons.push({ x:rSnd.x, y:rSnd.y, w:rSnd.w, h:rSnd.h, id:'sound' });
  }
  ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('快捷键：P / ESC 继续 · R 重开 · 撤离保留阶段奖励', W / 2, py + ph - 22);"""
    patch(old_pause_btns, new_pause_btns, 'v45 pause buttons')

    # ---------- 5) 大额伤害预警：提前出现、放大、去掉旧预警圈重复绘制 ----------
    patch("bomb: { count:3, r:90, warn:1.2, dmg:16, cd:8 },", "bomb: { count:3, r:96, warn:1.75, dmg:16, cd:8 },", 'bomb warn 1.75')
    patch("nameCall: { r:115, warn:1.0, dmg:20, cd:6.5, maxStreak:2 },", "nameCall: { r:125, warn:1.75, dmg:20, cd:6.5, maxStreak:2 },", 'nameCall warn 1.75')
    patch(
        "spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:96, t:0, dur:1.5, dmg:12, color:'#FF3B30' });",
        "spawnHazard({ x:p.x + Math.cos(a) * rd, y:p.y + Math.sin(a) * rd, r:108, t:0, dur:1.85, dmg:12, color:'#FF3B30' });",
        'kpi_warn hazard bigger/longer')
    patch(
        "const hObj = { x:hx, y:hy, r:def.id === 'req_change' ? 70 : 62, t:0, dur:1.6, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:def.id === 'req_change' ? '#F59E0B' : '#EF4444' };",
        "const hObj = { x:hx, y:hy, r:def.id === 'req_change' ? 78 : 70, t:0, dur:1.9, dmg:Math.max(4, Math.round(p.maxHp * 0.06)), color:def.id === 'req_change' ? '#F59E0B' : '#EF4444' };",
        'event hazard bigger/longer')
    patch("try{ v4633DrawDangerRings(); }catch(e){}", "/* V4.6.34：预警圈由 __muse34DrawDangerRings 统一绘制，避免旧圈叠加 */", 'disable old danger rings')
    patch("try{ v4633DrawStatusBadges(); }catch(e){}", "try{ if(typeof window.__muse34DrawStatusBadges === 'function') window.__muse34DrawStatusBadges(); else v4633DrawStatusBadges(); }catch(e){}", 'status badges hook')

    # ---------- 6) 退出保留 50% 金币 + 确认弹窗文案 ----------
    patch("'当前这一局不会结算，已获得的金币不会入账。'", "('主动退出可保留 50% 金币（约 G' + Math.floor(((G && G.gold) || 0) * 0.5) + '），其余进度不结算。')", 'pause exit confirm text')
    patch(
        "pauseConfirm = null; sfx('pick'); MODE = 'menu'; menuPage = 'main'; if(G) G.pausedByBlur = false;",
        "pauseConfirm = null; sfx('pick'); if(window.__muse34ExitConfirm) window.__muse34ExitConfirm(); else { MODE = 'menu'; menuPage = 'main'; if(G) G.pausedByBlur = false; }",
        'pause exit confirm click')
    patch(
        "if(pauseConfirm === 'restart'){ pauseConfirm = null; quickStartGame(true); } else { pauseConfirm = null; MODE = 'menu'; menuPage = 'main'; } stop();",
        "if(pauseConfirm === 'restart'){ pauseConfirm = null; quickStartGame(true); } else { pauseConfirm = null; if(window.__muse34ExitConfirm) window.__muse34ExitConfirm(); else { MODE = 'menu'; menuPage = 'main'; } } stop();",
        'pause exit confirm keyboard')

    # ---------- 7) 每日页文案：准确规则 + 分享/完成状态 ----------
    patch(
        "drawPageTitle('每日挑战', '每日 0:00 刷新 · 距下次刷新 ' + dailyLeftStr());",
        "drawPageTitle('每日挑战', '每日 0:00 刷新 · 距下次刷新 ' + dailyLeftStr() + ' · 每日首局限定祝福 +10% 伤害');",
        'daily subtitle')
    patch(
        "const recTxt = db && db.best ? ('今日最佳：' + (db.best.win ? '已通关 ' : '存活 ') + fmtTime(db.best.time || 0) + ' · 击杀 ' + (db.best.kills || 0) + ' · 挑战 ' + (db.runs || 0) + ' 次') : '今日尚未挑战 · 试试固定种子赛道';",
        "const recTxt = db && db.best ? ('今日最佳 ' + fmtTime(db.best.time || 0) + ' · 击杀 ' + (db.best.kills || 0) + (db.best.score ? ' · 分数 ' + db.best.score : '') + ' · 点右上分享给好友') : (doneN >= 3 ? '今日工单 3/3 已完成 · 奖励已领，固定种子挑战随时候补' : '今日尚未挑战 · 试试固定种子赛道');",
        'daily recTxt')

    # ---------- 8) 模式列表顶部给每日/BOSS/秘境快捷入口留位 ----------
    patch(
        "const top = W < 620 ? 88 : 94, bottom = H - 66, gap = W < 620 ? 6 : 8, n = GAME_MODES.length;",
        "const top = W < 620 ? 148 : 154, bottom = H - 66, gap = W < 620 ? 6 : 8, n = GAME_MODES.length;",
        'modeRows top reserve')

    # ---------- 9) V4.5 结算按钮：同构筑重开 / 换流派重开 ----------
    old_result_btns = """  const buttons = [];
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
    uiButton(b,b.label,i===0?'primary':buttons[i].id==='map'?'ghost':'secondary',W<520?13:15);
    rects.buttons.push({ x:b.x, y:b.y, w:b.w, h:b.h, id:buttons[i].id });
  }
  rects.primary = rects.buttons[v45ResultPrimaryId(res) === 'next' ? 0 : (rects.buttons.length - 1)];
  V45_UI.resultRects = rects;"""
    new_result_btns = """  const buttons = [];
  const isSpecial = res.kind === 'rush' || res.kind === 'dungeon';
  const nextId = (!isSpecial && win && res.stageId) ? v45NextStageId(res.stageId) : null;
  if(win && nextId && V45_STAGES[nextId]) buttons.push({ id:'next', label:'下一关 →', color:'#FFD23F', hover:'#FFE066' });
  buttons.push({ id:'same_build', label:'同构筑重开', color:'#FFD23F', hover:'#FFE066' });
  buttons.push({ id:'swap_build', label:'换流派重开', color:'#A855F7', hover:'#C4B5FD' });
  buttons.push({ id:'map', label:'返回地图', color:'#E5E7EB', hover:'#FFFFFF' });
  const n = buttons.length, gap = n >= 4 ? 6 : 10;
  const totalW = Math.min(pw - 20, n * 170 + (n - 1) * gap);
  const bw = (totalW - (n - 1) * gap) / n;
  const by = py + ph - 56;
  const bx0 = W / 2 - totalW / 2;
  const rects = { buttons: [], nextId: nextId };
  for(let i=0;i<n;i++){
    const b = { x: bx0 + i * (bw + gap), y: by, w: bw, h: 44, label: buttons[i].label };
    uiButton(b,b.label,i===0?'primary':buttons[i].id==='map'?'ghost':'secondary',W<520?(n>=4?10.5:11.5):(n>=4?12.5:15));
    rects.buttons.push({ x: b.x, y: b.y, w: b.w, h: b.h, id: buttons[i].id });
  }
  const primId = v45ResultPrimaryId(res);
  rects.primary = rects.buttons.find(function(x){ return x.id === primId; }) || rects.buttons.find(function(x){ return x.id === 'same_build'; }) || rects.buttons[rects.buttons.length - 1];
  V45_UI.resultRects = rects;"""
    patch(old_result_btns, new_result_btns, 'v45 result buttons')

    # ---------- 9.5) 首局 60 秒空闲查岗保护：只提醒不扣血，也不触发受击表现 ----------
    old_idle_block = """  if(G.idle > grace1() && !exemptIdle(p)){
    G.idleT -= dt;
    if(G.idleT <= 0){
      G.idleT = 0.9;
      loseHealth(6,'查岗'); shake(6); G.hitFlash = 0.28; sfx('hurt');
      pushText({ x:p.x + rnd(-6, 6), y:p.y - 30, vy:-70, text:'查岗 −6 HP', color:'#E63946', size:18, life:0.7, max:0.7, bold:true });
      if(p.hp <= 0){ if(!trySurvive()){ playerDie(); return; } if(MODE === 'revive') return; }
      else checkCharAuto();
    }
  } else G.idleT = 0.2;"""
    new_idle_block = """  if(G.idle > grace1() && !exemptIdle(p)){
    G.idleT -= dt;
    if(G.idleT <= 0){
      G.idleT = 0.9;
      if(!(window.__muse34IdleGuard && window.__muse34IdleGuard())){
        loseHealth(6,'查岗'); shake(6); G.hitFlash = 0.28; sfx('hurt');
        pushText({ x:p.x + rnd(-6, 6), y:p.y - 30, vy:-70, text:'查岗 −6 HP', color:'#E63946', size:18, life:0.7, max:0.7, bold:true });
        if(p.hp <= 0){ if(!trySurvive()){ playerDie(); return; } if(MODE === 'revive') return; }
        else checkCharAuto();
      }
    }
  } else G.idleT = 0.2;"""
    patch(old_idle_block, new_idle_block, 'first-run idle guard')

    # ---------- 10) 注入 V4.6.34 运行时代码 ----------
    js_file = Path(root) / 'v46_src' / 'muse34.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse34.js')
    return s