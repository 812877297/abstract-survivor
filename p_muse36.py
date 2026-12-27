# -*- coding: utf-8 -*-
"""V4.6.36：按 Muse 对 V4.6.35 的复测报告落地。
P0 横幅真单队列 / 同构筑保留全部武器等级+被动 / 剧情撤离统一结算卡+版本号 / 真实存活计时
P1 升级卡短视口适配 / 模式卡徽标不压说明 / 秘境异变前置+种子分享 / 每日分享昨日对比 / 主页目标进度条差额
"""
from pathlib import Path


def _match_brace(s, start):
    """start 指向 '{'，返回匹配的 '}' 下标（忽略字符串/模板/注释内的括号）。"""
    i = start
    depth = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c == "'" or c == '"' or c == '`':
            q = c
            i += 1
            while i < n:
                if s[i] == '\\':
                    i += 2
                    continue
                if s[i] == q:
                    i += 1
                    break
                i += 1
            continue
        if c == '/' and i + 1 < n and s[i + 1] == '/':
            j = s.find('\n', i + 2)
            i = n if j < 0 else j + 1
            continue
        if c == '/' and i + 1 < n and s[i + 1] == '*':
            j = s.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def _replace_func(s, signature, new_code, label):
    start = s.find(signature)
    if start < 0:
        raise ValueError(('muse36', label, 'sig not found'))
    brace = s.find('{', start + len(signature) - 1)
    if brace < 0:
        raise ValueError(('muse36', label, 'brace not found'))
    end = _match_brace(s, brace)
    if end < 0:
        raise ValueError(('muse36', label, 'brace end not found'))
    return s[:start] + new_code + s[end + 1:]


NEW_GROWTH = r"""function v4634DrawGrowthBar(r){
    var goal = v4634NextGoal() || { text:'继续变强吧', cur:0, need:1, ratio:0, page:'modes' };
    var hov = pointInRect(mouse, r);
    box21(r.x, r.y, r.w, r.h, 11, '#132A44', ink21, 2);
    if(hov) box21(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9, '#FFFFFF10', mint21, 1.2);
    var cur = Math.max(0, Number(goal.cur) || 0);
    var need = Math.max(1, Number(goal.need) || 1);
    var ratio = Math.max(0, Math.min(1, goal.ratio != null ? Number(goal.ratio) : (cur / need)));
    if(!isFinite(ratio)) ratio = 0;
    var gap = Math.max(0, need - cur);
    var gapTxt = '';
    if(gap <= 0 || ratio >= 0.999) gapTxt = '已达成 ✓';
    else {
      var gt = String(goal.text || '');
      if(/秒/.test(gt)) gapTxt = '还差 ' + Math.ceil(gap) + ' 秒';
      else if(/连杀/.test(gt)) gapTxt = '还差 ' + Math.ceil(gap) + ' 连杀';
      else if(/击杀/.test(gt)) gapTxt = '还差 ' + Math.ceil(gap) + ' 击杀';
      else if(/G|金币|商店/.test(gt)) gapTxt = '还差 G' + Math.ceil(gap);
      else if(/次|局|通关|关|星/.test(gt)) gapTxt = '还差 ' + Math.ceil(gap) + ' 次';
      else gapTxt = '还差 ' + Math.ceil(gap);
    }
    var labelY = r.y + r.h * 0.34 + 1;
    var txtFs = Math.min(12.2, Math.max(10.8, r.h * 0.30));
    var gapFs = Math.min(10.8, Math.max(9.6, r.h * 0.26));
    txt21('目标', r.x + 12, labelY, 11.5, gold21, 34, 'left', 900);
    txt21(goal.text, r.x + 46, labelY, txtFs, foam21, r.w - 46 - 94, 'left', 800);
    txt21(gapTxt, r.x + r.w - 12, labelY, gapFs, gap <= 0 ? mint21 : gold21, 86, 'right', 800);
    var bx = r.x + 46, bw = Math.max(40, r.w - 46 - 22), by = r.y + r.h - 14, bh = 8;
    box21(bx, by, bw, bh, 4, '#0B182E', ink21, 1);
    if(ratio > 0) box21(bx + 1, by + 1, Math.max(2, (bw - 2) * ratio), bh - 2, 3, mint21);
    txt21('▸', r.x + r.w - 11, r.y + r.h - 10, 11.5, mint21, 14, 'center');
  }"""


def enhance(s, root):
    def patch(a, b, label='', n=1):
        nonlocal s
        c = s.count(a)
        if c != n:
            raise ValueError(('muse36', label or a[:80], c, 'expected', n))
        s = s.replace(a, b)

    # ---------- 1) 版本号 ----------
    patch("const APP_VERSION = '4.6.35';", "const APP_VERSION = '4.6.36';", 'APP_VERSION')
    patch("window.__w31 = {\n    version: '4.6.35',", "window.__w31 = {\n    version: '4.6.36',", '__w31.version')
    patch("window.__muse33 = {\n    version: '4.6.35',", "window.__muse33 = {\n    version: '4.6.36',", '__muse33.version')
    patch("const V46_VERSION = '4.6.35';", "const V46_VERSION = '4.6.36';", 'V46_VERSION')
    patch("const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.35',", "const V46_CLASSIC = {\n  enabled: true,\n  version: '4.6.36',", 'V46_CLASSIC.version')
    patch("const V4616_VERSION = '4.6.35';", "const V4616_VERSION = '4.6.36';", 'V4616_VERSION')

    # ---------- 2) 旧版本号文案清理 ----------
    patch("V4.6 关卡时长：短 60-120s / 标准 120-180s / 挑战 180-300s",
          "关卡时长：短 60-120s / 标准 120-180s / 挑战 180-300s",
          'old V4.6 story copy')

    # ---------- 3) 旧横幅系统停用：全部改由 muse36 单队列接管 ----------
    patch("const msgs=G.banners.concat(G.centers);", "const msgs=[]; /* v4.6.36 旧横幅统一入 muse36 单队列 */", 'disable drawPriorityMessage msgs')
    patch("if(compactBattle() && G.v46.activeBanner) msgs.push(G.v46.activeBanner);",
          "/* v4.6.36 旧 activeBanner 由统一队列接管 */", 'disable v46 activeBanner draw')
    patch("function v4613DrawActiveBanner(){",
          "function v4613DrawActiveBanner(){ return; /* v4.6.36 已并入统一横幅队列 */", 'disable v4613DrawActiveBanner')

    # ---------- 4) 模式卡：已选徽标缩窄 + 说明宽度扣掉徽标，不重叠 ----------
    patch("var badgeW = (locked || sel) ? 76 : 0;",
          "var badgeW = locked ? 76 : (sel ? 62 : 0);", 'mode badgeW')
    patch("ctx.fillText(fitText(desc, tw, Math.min(11.8, r.w * 0.021), 600), left, r.y + (r.h < 68 ? 30.5 : 32));",
          "ctx.fillText(fitText(desc, Math.max(80, tw - (sel ? badgeW + 8 : 0)), Math.min(11.8, r.w * 0.021), 600), left, r.y + (r.h < 68 ? 30.5 : 32));",
          'mode desc width subtract badge')
    patch("uiPill('已选择 ✓', r.x + r.w - 80, r.y + 10, UI.GOLD, { fs:10.5, h:22, px:9 });",
          "uiPill('已选 ✓', r.x + r.w - 64, r.y + 10, UI.GOLD, { fs:10, h:22, px:8 });", 'mode selected pill compact')

    # ---------- 5) 主页成长目标：增高并改成两行（目标+差额 / 进度条） ----------
    patch("    const gh = wide ? 38 : 34;", "    const gh = wide ? 44 : 40;", 'home growth bar height')
    s = _replace_func(s, 'function v4634DrawGrowthBar(r){', NEW_GROWTH, 'growth bar two rows')

    # ---------- 6) 存活计时统一按真实口径 ----------
    at_expr = "fmtTime((typeof v4636ActiveTime === 'function') ? v4636ActiveTime() : G.t)"
    patch("'已存活 '+fmtTime(G.t)", "'已存活 '+%s" % at_expr, 'HUD survival text')
    patch("['存活时间', fmtTime(G.t)]", "['存活时间', %s]" % at_expr, 'classic end fields survival time', n=3)

    # 每日挑战成绩记录也按真实存活时间记，避免低帧率把 best.time 存成几秒
    real_sec = "Math.round((typeof v4636ActiveTime === 'function' && v4636ActiveTime() > G.t) ? v4636ActiveTime() : G.t)"
    patch("const rec = { win: MODE === 'win', time: Math.round(G.t), kills: G.kills, maxCombo: G.maxCombo, charId: G.charId || 'worker', charName: G.char ? G.char.name : '', rules: G.daily.rules.slice(), score: Math.round(G.t) + (G.kills || 0) + (MODE === 'win' ? 300 : 0), date: G.daily.date };",
          "const rec = { win: MODE === 'win', time: " + real_sec + ", kills: G.kills, maxCombo: G.maxCombo, charId: G.charId || 'worker', charName: G.char ? G.char.name : '', rules: G.daily.rules.slice(), score: " + real_sec + " + (G.kills || 0) + (MODE === 'win' ? 300 : 0), date: G.daily.date };",
          'daily record real time')

    # 复盘卡脚注更准确：保留全部武器等级+被动层数
    patch("'进化 = 武器Lv' + wMax + ' + 被动Lv' + pMax + '  ·  同构筑保留角色/武器' + (rv.kind === 'classic' ? '/制度卡' : '') + '  ·  换流派换角色+初始武器'",
          "'进化=武器Lv' + wMax + '+被动Lv' + pMax + ' · 同构筑保留全部武器等级+被动' + (rv.kind === 'classic' ? '+制度卡' : '')",
          'review footer keep build copy')

    # 同构筑重开时不再弹 muse35 的居中点击胶囊（避免与 V4.6.36 单队列的“同构筑保留”横幅同时出现两条）
    patch("v4635ClickFlash(btns[i].id === 'swap' ? '正在切换流派…' : '同构筑重开中…');",
          "if(btns[i].id === 'swap') v4635ClickFlash('正在切换流派…');", 'suppress classic same-build click flash')
    patch("v4635ClickFlash(isSwap ? '正在切换流派…' : '同构筑重开中…');",
          "if(isSwap) v4635ClickFlash('正在切换流派…');", 'suppress v45 same-build click flash')

    # 经典结算双按钮：动态文案（差 X 级→再来一局）按按钮宽度自动缩小字号，不出现“差4级→再来…”
    patch("uiButton(__v4635b, __v4635b.label, __v4635b.id === 'swap' ? 'secondary' : 'primary', Math.round(Math.min(__v4635b.id === 'swap' ? 18 : 21, __v4635b.h * 0.38)));",
          "var __lb36 = String(__v4635b.label || ''); var __base36 = Math.round(Math.min(__v4635b.id === 'swap' ? 18 : 21, __v4635b.h * 0.38)); var __fit36 = Math.max(10.5, Math.floor((__v4635b.w - 26) / Math.max(4, __lb36.length))); uiButton(__v4635b, __lb36, __v4635b.id === 'swap' ? 'secondary' : 'primary', Math.round(Math.min(__base36, __fit36)));",
          'classic dual button dynamic font fit')

    # ---------- 7) 注入 V4.6.36 运行时补丁 ----------
    js_file = Path(root) / 'v46_src' / 'muse36.js'
    js = js_file.read_text(encoding='utf-8')
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js + "\n" + marker, 'inject muse36.js')
    return s