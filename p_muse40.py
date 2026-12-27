# -*- coding: utf-8 -*-
"""V4.6.40：Muse v4.6.39 复测残留修复（横幅真单队列 / 选卡进化数字 / 屏外箭头 / 进化名统一）。
在 p_muse39 产物之上做版本号更新 + 少量 base 文案/重复绘制关闭 + 注入 v46_src/muse40.js。
"""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse40', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号：4.6.39 -> 4.6.40 ----------
    patch("const APP_VERSION = '4.6.39';", "const APP_VERSION = '4.6.40';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.39',", "window.__w31 = {\n    version: '4.6.40',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.39',", "window.__muse33 = {\n    version: '4.6.40',", '__muse33.version')
    patch("const V46_VERSION = '4.6.39';", "const V46_VERSION = '4.6.40';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.39',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.40',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.39';", "const V4616_VERSION = '4.6.40';", 'V4616_VERSION')
    # muse36/37/38/39 四个注入模块的局部版本号
    cnt = s.count("var ver = '4.6.39';")
    if cnt < 3:
        raise ValueError(('muse40', 'var ver count', cnt))
    s = s.replace("var ver = '4.6.39';", "var ver = '4.6.40';")

    # ---------- 2) 事件完成/失败 toast：不再画底部独立框，统一走中央单队列 ----------
    patch("    } else if(s.eventToast){", "    } else if(false && s.eventToast){", 'base eventToast draw disabled')

    # ---------- 3) 进化名/解锁目标口径统一：进化名唯一为「祖安键盘风暴」 ----------
    # 主页/结算目标已由 muse34.js 源改为“武器「键盘侠附体」升到 Lv6 · 解锁角色「键盘战神」”
    # 成就/角色条件补全武器全名
    patch("desc:'键盘侠达到 6 级'", "desc:'武器「键盘侠附体」升到 6 级'", 'ach kb_god desc')
    patch("cond:'「键盘侠」升到 6 级'", "cond:'武器「键盘侠附体」升到 6 级'", 'char kb cond')

    # ---------- 4) 注入 muse40.js（最后注入，保证包裹在 muse39/muse38 之后） ----------
    js_file = Path(root) / 'v46_src' / 'muse40.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse40.js')
    return s