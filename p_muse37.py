# -*- coding: utf-8 -*-
"""V4.6.37：P0 三件套（提示真单队列 / 统一结算 / BOSS 连战规则与奖励口径）。
在 p_muse36 产物之上做源码级小补丁 + 注入 v46_src/muse37.js。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse37', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号：4.6.36 -> 4.6.37 ----------
    patch("const APP_VERSION = '4.6.36';", "const APP_VERSION = '4.6.37';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.36',", "window.__w31 = {\n    version: '4.6.37',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.36',", "window.__muse33 = {\n    version: '4.6.37',", '__muse33.version')
    patch("const V46_VERSION = '4.6.36';", "const V46_VERSION = '4.6.37';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.36',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.37',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.36';", "const V4616_VERSION = '4.6.37';", 'V4616_VERSION')
    patch("  var ver = '4.6.36';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse36DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }",
          "  var ver = '4.6.37';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse36DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }",
          'muse36 ver')

    # ==================== P0-1 提示真单队列 ====================
    # a) muse36：旧横幅绘制停用（统一由 muse37 单队列绘制）
    patch("        drawDungeonSeedShare();\n        drawVersionTag();\n        drawBannerOverlay();\n        drawV4636Toast();",
          "        drawDungeonSeedShare();\n        drawVersionTag();\n        if(!window.__muse37HintActive) drawBannerOverlay();\n        drawV4636Toast();",
          'guard muse36 drawBannerOverlay')
    # b) muse35：旧横幅绘制停用（保留 BOSS 边缘预警圈）
    patch("if(typeof MODE !== 'undefined' && MODE === 'playing'){ v4635DrawBossEdge(); v4635DrawBannerOverlay(); }",
          "if(typeof MODE !== 'undefined' && MODE === 'playing'){ v4635DrawBossEdge(); if(!window.__muse37HintActive) v4635DrawBannerOverlay(); }",
          'guard muse35 v4635DrawBannerOverlay')
    # c) 经典 HUD 阶段横幅 + 阶段奖励条：改由统一队列播报，旧绘制块停用
    patch("  // 阶段进入横幅：顶部下方居中，约 1.6 秒淡出，不暂停、不遮挡角色/操作区\n  const bn = H<700 && fx ? null : c.stageBanner;",
          "  // v4.6.37 阶段横幅改由统一提示队列播报（此处只保留旧数据对象，不再直接叠字）\n  if(!window.__muse37HintActive){\n  // 阶段进入横幅：顶部下方居中，约 1.6 秒淡出，不暂停、不遮挡角色/操作区\n  const bn = H<700 && fx ? null : c.stageBanner;",
          'guard classic stage/reward block open')
    patch("    ctx.restore();\n  }\n}\n\nfunction v46DrawBattleHud(){",
          "    ctx.restore();\n  }\n  }\n}\n\nfunction v46DrawBattleHud(){",
          'guard classic stage/reward block close')
    # d) 玩家头顶“查岗”文字移除（只保留地面虚线圈/红圈）
    patch("    ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';\n    ctx.lineWidth = 5; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(idleHint(p), 0, -p.r - 79);\n    ctx.fillStyle = '#E63946'; ctx.fillText(idleHint(p), 0, -p.r - 79);",
          "    /* v4.6.37 头顶查岗文字并入统一危险横幅（场景只留地面圈/范围提示） */",
          'remove overhead idleHint text')
    # e) 地面“点名”牌移除（保留虚线圈）
    patch("    ctx.fillStyle='#41152B';ctx.fillRect(h.x-22,h.y-14,44,28);\n    ctx.fillStyle='#FFF';ctx.font='bold 14px '+FONT;ctx.textAlign='center';ctx.fillText('点名',h.x,h.y+3);",
          "    /* v4.6.37 “点名”牌文字并入统一危险横幅（保留地面虚线圈） */",
          'remove paceWarnings 点名牌')
    # f) 危险范围圈中央文字/圈下标签移除（保留范围圈+进度弧+径向渐变）
    patch("        var pw = Math.min(112, Math.max(68, R * 0.92)), ph = Math.max(28, Math.min(38, R * 0.36));\n        ctx.fillStyle = 'rgba(12,10,26,0.92)'; rr(sx - pw / 2, sy - ph / 2, pw, ph, ph / 2); ctx.fill();\n        ctx.strokeStyle = colHex; ctx.lineWidth = 2.2; rr(sx - pw / 2, sy - ph / 2, pw, ph, ph / 2); ctx.stroke();\n        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';\n        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.min(19, Math.max(13, ph * 0.52)) + 'px ' + FONT;\n        ctx.fillText('! ' + left.toFixed(1) + 's', sx, sy + 1, pw - 10);\n        var lab = v4634KindLabel(h);\n        ctx.font = '900 11.5px ' + FONT;\n        var lw = Math.min(W - 16, ctx.measureText(lab).width + 20), ly = sy + R + 15;\n        if(ly < H - 8){\n          ctx.fillStyle = 'rgba(12,10,26,0.86)'; rr(sx - lw / 2, ly - 11, lw, 22, 11); ctx.fill();\n          ctx.fillStyle = colHex; ctx.fillText(lab, sx, ly + 1, lw - 8);\n        }",
          "        /* v4.6.37 圈内倒计时/圈下名称文字移除：文字交给中央唯一危险横幅，场景只留范围圈+进度弧 */",
          'remove danger ring pill/label')
    # g) 低帧率/自动降画质提示：移出顶部中央横幅，改为角落小徽标
    patch("          if(G.banners.length < 2) banner('帧率偏低 ' + Math.round(avg * 1000) + 'ms/帧：已自动开启低性能模式（设置→自动低性能可关）');",
          "          try{ if(window.__muse37PerfNote) window.__muse37PerfNote('lowFx', Math.round(avg * 1000)); }catch(e){}",
          'low fps banner -> corner badge')
    patch("if(G.banners.length < 2) banner('持续卡顿 ' + Math.round(avg * 1000) + 'ms/帧：已开启严格低性能模式');",
          "try{ if(window.__muse37PerfNote) window.__muse37PerfNote('lowFx2', Math.round(avg * 1000)); }catch(e){}",
          'low fps2 banner -> corner badge')
    # h) 秘境 BOSS 房补给提示 -> 统一队列
    patch("v4635PushBanner('进入 BOSS 房补给：生命 +30% · BOSS 伤害 -25%', '#86EFAC', 3.2, 'dungeonBossSupply', 3, true);",
          "if(window.__muse37 && window.__muse37.hint) window.__muse37.hint('进入 BOSS 房补给：生命 +30% · BOSS 伤害 -25%', { color:'#86EFAC', priority:2, key:'dungeonBossSupply', dur:1.2 });",
          'dungeonBossSupply -> unified hint')

    # i) 经典 HUD 新手引导提示：停用原位叠字，改由统一队列播报（muse37 drainSources 5a）
    patch("if(hint && MODE === 'playing' && !s.modal && !chestChipOn){",
          "if(false && hint && MODE === 'playing' && !s.modal && !chestChipOn){ /* v4.6.37 新手引导提示并入统一提示队列 */",
          'disable classic tutorial hint overlay')

    # ==================== P0-3 BOSS 连战文案与按钮口径 ====================
    # a) 路线补给三选一：标题/主按钮明确“补给→迎战下一位”；次按钮改为“暂离保留进度”
    patch("ctx.fillText('连战胜负已分 · 选择战间强化', W / 2, py + 38);",
          "ctx.fillText('路线补给 · 选择战间强化', W / 2, py + 38);",
          'rush choice overlay title')
    patch("const primary = { x:rx, y:by, w:bw, h:44, label:'锁定强化并迎战 →' };",
          "const primary = { x:rx, y:by, w:bw, h:44, label:'确认补给并迎战 →' };",
          'rush choice overlay primary label')
    patch("'保存并返回地图'", "'暂离保留进度'", 'rush secondary label', 2)

    patch("ctx.fillStyle = c.color; ctx.font = '800 10.5px ' + FONT; ctx.fillText(sel ? '● 已锁定' : '点击选择', r.x + r.w - 12, r.y + 22); ctx.textAlign = 'right'; ctx.textAlign = 'left';",
          "ctx.fillStyle = c.color; ctx.font = '800 10.5px ' + FONT; ctx.textAlign = 'right'; ctx.fillText(sel ? '● 已锁定' : '点击选择', r.x + r.w - 12, r.y + 22); ctx.textAlign = 'left';",
          'rush choice card tag right align', 1)

    # ---------- 注入 muse37.js ----------
    js_file = Path(root) / 'v46_src' / 'muse37.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse37.js')
    return s