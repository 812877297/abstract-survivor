"""V4.6.23 backdrop art upgrade: painted scenes for home/menus/overlays + themed floor tiles."""
from pathlib import Path


def enhance(s, root):
    def patch(a, b, label=''):
        nonlocal s
        n = s.count(a)
        if n != 1:
            raise ValueError(('backdrop', label or a[:90], n))
        s = s.replace(a, b, 1)

    # 1) 选角页背景：改用手绘夜景办公室 + 稀有度柔光
    patch(
        "  // 紫黑氛围背景\n"
        "  const bg = ctx.createLinearGradient(0, 0, W, H);\n"
        "  bg.addColorStop(0, '#171126'); bg.addColorStop(0.55, '#1C1431'); bg.addColorStop(1, '#100C1B');\n"
        "  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);\n"
        "  const cg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, Math.max(W, H) * 0.65);\n"
        "  cg.addColorStop(0, hexA(rar.color, 0.10)); cg.addColorStop(1, 'rgba(0,0,0,0)');\n"
        "  ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);",
        "  // V4.6.23：手绘夜景办公室背景 + 角色稀有度柔光\n"
        "  drawSubBackdrop22(hexA(rar.color, 0.10));",
        'chars-bg')

    # 2) 加载页背景
    patch(
        "  const g = ctx.createLinearGradient(0, 0, W * 0.3, H);\n"
        "  g.addColorStop(0, '#1B1536'); g.addColorStop(0.55, UI.BG); g.addColorStop(1, '#0B0918');\n"
        "  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);\n"
        "  let rg = ctx.createRadialGradient(W * 0.5, H * 0.38, 10, W * 0.5, H * 0.38, Math.max(W, H) * 0.62);\n"
        "  rg.addColorStop(0, 'rgba(139,108,255,0.28)'); rg.addColorStop(1, 'rgba(139,108,255,0)');\n"
        "  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);",
        "  // V4.6.23：手绘夜景办公室背景（暗色压暗适配加载页）\n"
        "  drawSubBackdrop22('rgba(139,108,255,0.12)');",
        'splash-bg')

    # 3) 开局制度卡背景
    patch(
        "  const bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#171126'); bg.addColorStop(0.55, '#1C1431'); bg.addColorStop(1, '#100C1B'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);\n"
        "  const cg = ctx.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.45, Math.max(W, H) * 0.62); cg.addColorStop(0, 'rgba(255,201,74,0.10)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);",
        "  // V4.6.23：手绘夜景办公室背景 + 金色柔光\n"
        "  drawSubBackdrop22('rgba(255,201,74,0.10)');",
        'rulepick-bg')

    # 4) 首页场景按逻辑尺寸绘制（缓存的背景画布可能按 DPR 放大，需显式指定目标宽高）
    patch(
        "ctx.save();ctx.drawImage(city21(W,H,hx,hh),0,0);",
        "ctx.save();ctx.drawImage(city21(W,H,hx,hh),0,0,W,H);",
        'lobby-scene-draw')

    # 5) 注入 V4.6.23 背景模块（放在 17_panels.js 之后、测试 API 标记之前）
    mark = '/* 供自动化测试用 */'
    if s.count(mark) != 1:
        raise ValueError(('backdrop marker', s.count(mark)))
    js = Path(root, 'v46_src', '18_backdrop.js').read_text(encoding='utf-8-sig')
    s = s.replace(mark, js + '\n' + mark, 1)

    # 5) 版本号 4.6.22 -> 4.6.23
    if '4.6.22' not in s:
        raise ValueError('backdrop version 4.6.22 not found')
    s = s.replace('4.6.22', '4.6.23')
    return s