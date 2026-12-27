# -*- coding: utf-8 -*-
"""V4.6.38：P1 体验升级（一键开割/主页收束、构筑全程可见、小地图+方向指示、任务UI）。
在 p_muse37 产物之上做版本号更新 + 注入 v46_src/muse38.js（全部增量包装/覆盖）。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse38', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号：4.6.37 -> 4.6.38 ----------
    patch("const APP_VERSION = '4.6.37';", "const APP_VERSION = '4.6.38';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.37',", "window.__w31 = {\n    version: '4.6.38',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.37',", "window.__muse33 = {\n    version: '4.6.38',", '__muse33.version')
    patch("const V46_VERSION = '4.6.37';", "const V46_VERSION = '4.6.38';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.37',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.38',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.37';", "const V4616_VERSION = '4.6.38';", 'V4616_VERSION')
    patch("  var ver = '4.6.37';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse36DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }\n  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }\n  function fitText(txt, maxW, fs, weight){",
          "  var ver = '4.6.38';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse36DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }\n  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }\n  function fitText(txt, maxW, fs, weight){",
          'muse36 ver')
    # muse37 自身的 ver 常量
    patch("  'use strict';\n  var ver = '4.6.37';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse37DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }",
          "  'use strict';\n  var ver = '4.6.38';\n  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }\n  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }\n  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }\n  function drawErr(tag, e){ try{ window.__muse37DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }",
          'muse37 ver')

    # ---------- 1.5) 旧 window pointerdown 监听（早于 muse34，且对 prep 页无条件 stop）先交给 muse38 路由 ----------
    patch("""    if(menuPage === 'main'){
      if(pointInRect(p, menuCustomBtn())){ menuPage = 'prep'; sfx('pick'); stop(); return; }
      if(pointInRect(p, menuBtn())){ quickStartGame(); stop(); return; }
      if(pointInRect(p, dailyCardRect())){ menuPage = 'daily'; sfx('pick'); stop(); return; }
      return; // 其它入口交给原逻辑
    }""",
"""    if(menuPage === 'main'){
      if(typeof window.__muse38MainPre === 'function' && window.__muse38MainPre(p, e)) return;
      if(pointInRect(p, menuCustomBtn())){ menuPage = 'prep'; sfx('pick'); stop(); return; }
      if(pointInRect(p, menuBtn())){ quickStartGame(); stop(); return; }
      if(pointInRect(p, dailyCardRect())){ menuPage = 'daily'; sfx('pick'); stop(); return; }
      return; // 其它入口交给原逻辑
    }""", 'muse38 main pre route')
    patch("""    if(menuPage === 'prep'){
      const pr = prepRects();
      if(typeof window.v4633PrepPointer === 'function' && window.v4633PrepPointer(p)){ stop(); return; }""",
"""    if(menuPage === 'prep'){
      if(typeof window.__muse38PrepPre === 'function' && window.__muse38PrepPre(p, e)) return;
      const pr = prepRects();
      if(typeof window.v4633PrepPointer === 'function' && window.v4633PrepPointer(p)){ stop(); return; }""", 'muse38 prep pre route')

    # ---------- 2) 注入 muse38.js ----------
    js_file = Path(root) / 'v46_src' / 'muse38.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse38.js')
    return s