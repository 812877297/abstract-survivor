# -*- coding: utf-8 -*-
"""V4.6.39：Muse v4.6.38 复测残留修复（进化名统一 / 查岗飘字去重 + 版本号更新）。
在 p_muse38 产物之上做版本号更新 + 注入 v46_src/muse39.js（全部增量包装/覆盖）。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse39', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号：4.6.38 -> 4.6.39 ----------
    patch("const APP_VERSION = '4.6.38';", "const APP_VERSION = '4.6.39';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.38',", "window.__w31 = {\n    version: '4.6.39',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.38',", "window.__muse33 = {\n    version: '4.6.39',", '__muse33.version')
    patch("const V46_VERSION = '4.6.38';", "const V46_VERSION = '4.6.39';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.38',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.39',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.38';", "const V4616_VERSION = '4.6.39';", 'V4616_VERSION')
    patch("  var ver = '4.6.38';", "  var ver = '4.6.39';", 'muse36/37/38 ver', 3)

    # ---------- 1b) 局内每日底部条不再外露种子（内部标识） ----------
    patch("const txt = G.isDaily && G.daily ? ('每日挑战 · 种子 ' + G.daily.seed.toString(16).toUpperCase()) : ('制度 ' + rule.name);",
          "const txt = G.isDaily && G.daily ? '每日挑战 · 今日固定规则' : ('制度 ' + rule.name);", 'daily pill hide seed')

    # ---------- 2) 注入 muse39.js（先注入再放 marker；保证在最外层之后执行） ----------
    js_file = Path(root) / 'v46_src' / 'muse39.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse39.js')
    return s