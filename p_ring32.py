# -*- coding: utf-8 -*-
"""V4.6.32：去掉进化拖鞋的 2π 环形挥击与每拍回飞，改为第三拍前方扇形回旋重击。"""


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('ring32', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    patch("const APP_VERSION = '4.6.31';", "const APP_VERSION = '4.6.32';", 'version')
    patch("window.__w31 = {\n    version: '4.6.31',", "window.__w31 = {\n    version: '4.6.32',", 'weapons31 runtime version')
    patch("desc:'巨型拖鞋龙卷风，自动追踪敌人'", "desc:'巨型拖鞋强化三连拍，第三拍回旋重击'", 'EVO slipper desc')
    patch("slipper: '巨型拖鞋龙卷风，自动追踪敌人，伤害和数量暴涨',",
          "slipper: '巨型拖鞋强化三连拍，第三拍回旋重击，伤害和数量暴涨',", 'CODEX_EVO_ATTACK slipper')
    # 防御性断言：构建产物里不允许再出现 2π 全环拖鞋挥击。
    if "span=fin?Math.PI*2" in s or "return29:i===0&&(fin||evo)" in s:
        raise ValueError('ring32: old ring slipper logic still present')
    return s