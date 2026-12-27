# -*- coding: utf-8 -*-
# V4.9.1: 手机竖屏 HUD 呼吸感修复 —— 任务卡上移/内部行距放宽，提示横幅与头顶血条留安全区
from pathlib import Path


def enhance(s, root):
    def patch(a, b, count=1):
        nonlocal s
        if s.count(a) != count:
            raise ValueError(f"491 {a[:65]} expected {count}, got {s.count(a)}")
        s = s.replace(a, b)

    # 1) 版本号：全量同步到 4.9.1（历史说明 “本机记录从 v4.9.0 开始” 保持原文）
    patch("'4.9.0'", "'4.9.1'", 17)

    # 2) 手机竖屏任务卡上移：182 -> 124，利用首局小目标胶囊与任务卡之间被浪费的空间
    patch(
        "if(portrait){ x = 8; y = 182; w = Math.min(216, W - 104); }",
        "if(portrait){ x = 8; y = 124; w = Math.min(216, W - 104); }",
    )

    # 3) 竖屏任务卡内部行距放宽：目标文案与进度条拉开，奖励/下一阶段更易读；桌面参数保持不变
    patch(
        """    if (iso41.active()) {
frost41(x,y,w,h,13);
    pFill(x+8,y+48,w-16,15,6,'rgba(4,25,40,0.32)',null,0);
} else {
pFill(x, y, w, h, 12, 'rgba(9,13,26,0.90)', 'rgba(255,255,255,0.18)', 1.3);
}
    pFill(x + 1, y + 8, 3.4, h - 16, 1.7, accent, null, 0);
    // header
    ctx.beginPath(); ctx.arc(x + 15, y + 14, 3.2, 0, 6.283); ctx.fillStyle = accent; ctx.fill();
    pText(info.title, x + 22, y + 14.5, 9.8, accent, w - 86, 'left', 900);
    pText(info.remain || '', x + w - 9, y + 14.5, 9.4, '#FFE9A8', 74, 'right', 900);
    // objective
    pText(info.objective || '', x + 10, y + 31, 11.2, '#FFFFFF', w - 20, 'left', 900);
    // progress bar
    var bx = x + 10, by = y + 38, bw = w - 20, bh = 6, ratio = clamp(info.ratio || 0, 0, 1);
    pFill(bx, by, bw, bh, 3, 'rgba(255,255,255,0.14)', null, 0);
    if(ratio > 0){ pFill(bx, by, Math.max(4, bw * ratio), bh, 3, ratio >= 0.999 ? '#34D399' : accent, null, 0); }
    // reward
    pText('奖励：' + (info.reward || '本局奖励'), x + 10, y + 55, 9.3, '#FFE066', w - 20, 'left', 800);
    // next
    pText((info.next && info.next.indexOf('下阶段') === 0 ? info.next : ('下一阶段：' + (info.next || '继续推进'))), x + 10, y + 69, 9.2, '#B9C8DD', w - 20, 'left', 700);""",
        """    var portM38 = (W < 640 && H >= 540);
    var oT38 = portM38 ? 15 : 14.5, oObj38 = portM38 ? 34 : 31, oBar38 = portM38 ? 45 : 38;
    var oRew38 = portM38 ? 63 : 55, oNext38 = portM38 ? 78 : 69;
    if (iso41.active()) {
frost41(x,y,w,h,13);
    pFill(x+8,y+(portM38?54:48),w-16,15,6,'rgba(4,25,40,0.32)',null,0);
} else {
pFill(x, y, w, h, 12, 'rgba(9,13,26,0.90)', 'rgba(255,255,255,0.18)', 1.3);
}
    pFill(x + 1, y + 8, 3.4, h - 16, 1.7, accent, null, 0);
    // header
    ctx.beginPath(); ctx.arc(x + 15, y + oT38 - 0.5, 3.2, 0, 6.283); ctx.fillStyle = accent; ctx.fill();
    pText(info.title, x + 22, y + oT38, 9.8, accent, w - 86, 'left', 900);
    pText(info.remain || '', x + w - 9, y + oT38, 9.4, '#FFE9A8', 74, 'right', 900);
    // objective
    pText(info.objective || '', x + 10, y + oObj38, 11.2, '#FFFFFF', w - 20, 'left', 900);
    // progress bar
    var bx = x + 10, by = y + oBar38, bw = w - 20, bh = 6, ratio = clamp(info.ratio || 0, 0, 1);
    pFill(bx, by, bw, bh, 3, 'rgba(255,255,255,0.14)', null, 0);
    if(ratio > 0){ pFill(bx, by, Math.max(4, bw * ratio), bh, 3, ratio >= 0.999 ? '#34D399' : accent, null, 0); }
    // reward
    pText('奖励：' + (info.reward || '本局奖励'), x + 10, y + oRew38, 9.3, '#FFE066', w - 20, 'left', 800);
    // next
    pText((info.next && info.next.indexOf('下阶段') === 0 ? info.next : ('下一阶段：' + (info.next || '继续推进'))), x + 10, y + oNext38, 9.2, '#B9C8DD', w - 20, 'left', 700);""",
    )

    # 4) 经典竖屏：提示横幅与任务卡间距 8 -> 14，横幅底边远离移动时的头顶血条
    patch(
        "var tb = num(tr.y, 0) + num(tr.h, 0) + 8;",
        "var tb = num(tr.y, 0) + num(tr.h, 0) + 14;",
    )

    return s