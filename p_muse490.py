from pathlib import Path

def enhance(s, root):
    def patch(a,b,count=1):
        nonlocal s
        if s.count(a)!=count: raise ValueError(f"490 {a[:55]} expected {count}, got {s.count(a)}")
        s=s.replace(a,b)
    patch("'4.8.0'","'4.9.0'",16)
    patch("<script>\n(function(){\n'use strict';","<script>\n(function(){\n'use strict';\n// Keep the native report dialog independent of game gestures and shortcuts.\nfor(const key of ['pointerdown','pointerup','pointermove','touchstart','touchend','touchmove','keydown','keyup','mousedown','mouseup','wheel']){\n  window.addEventListener(key,e=>{\n    if(document.getElementById('recap49')?.open)e.stopImmediatePropagation();\n  },true);\n}\nwindow.addEventListener('pointerdown',e=>{\n  if(MODE!=='menu'||menuPage!=='daily'||e.target!==cvs||document.getElementById('recap49'))return;\n  const p=canvasPos(e),r=journal49.dailyRect();\n  if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){\n    e.preventDefault();e.stopImmediatePropagation();journal49.open(null);\n  }\n},true);")
    patch("graceUntil: 20, milestone30:","graceUntil: firstRun?60:20, milestone30:")
    patch("  else if(G.t<20&&G.retention&&G.retention.newbie)goal='新手保护 −25% · '+Math.ceil(20-G.t)+'s';","  else if(G.t<G.retention?.graceUntil&&G.retention&&G.retention.newbie)goal='新手保护 −25% · '+Math.ceil(G.retention.graceUntil-G.t)+'s';")
    patch("      G.v4634NewbieRun = !!(G.v46 && G.v46.isNewbieRun && !G.v45);","            G.v4634NewbieRun = !!(G.retention?.firstRun&&!G.v45&&!G.isDaily&&!G.isChallenge);")
    patch("if(!v.event)v46StartEvent('koi_wish');","if(!v.event)v46StartEvent(G.isDaily?journal49.initial():'koi_wish');")
    patch("!['tea48','lift48'].includes(ev.id)","!['tea48','lift48','limited49'].includes(ev.id)")
    patch("shift48.floor();","journal49.drawSkin();shift48.floor();")
    patch("var ach = (typeof ACH !== 'undefined' && ACH) ? ACH : [];","var ach = ACHS;")
    patch("    else uiPill('G ' + cost, r.x + r.w - priceW - 6, r.y + r.h / 2 - 13, '#77728F', { fs: Math.min(14, r.h * 0.25), h: 26, w: priceW, fill: 'rgba(255,255,255,0.06)' });","    else {\n      uiCenterText('G '+cost,r.x+r.w-16,r.y+r.h*.32,priceW,900,13,'#ffe291','right');\n      uiCenterText('还差 G'+(cost-(PROF.gold||0)),r.x+r.w-16,r.y+r.h*.72,priceW,800,10.5,'#d2d7ec','right');\n    }")
    patch("var keep = Math.floor(had * 0.5);\n      var pre = num(PROF","var floor49=had===1||(had===0&&PROF.firstBreak49!==todayStr());\n      var keep = floor49?1:Math.floor(had * 0.5);\n      var pre = num(PROF")
    patch("          PROF.gold = pre + keep;\n          G.banked = keep; G.v4634ExitKept = keep; G.bankBonus = 0;","          if(floor49&&!had)PROF.firstBreak49=todayStr();\n          G.floor49=floor49;\n          PROF.gold = pre + keep;\n          G.banked = keep; G.v4634ExitKept = keep; G.bankBonus = 0;")
    patch("          if(keep > 0) note = '主动退出本局：按 50% 保留局内金币，结算前（局内）金币 G' + had + ' → 实际到账 G' + keep + '（已入账）；本局不发放通关/模式奖励。';","          if(keep>0&&G.floor49)note='主动退出保底 G1 已到账'+(!had?'（每日首次零金币退出）':'')+'。';\n          else if(keep > 0) note = '主动退出本局：按 50% 保留局内金币，结算前（局内）金币 G' + had + ' → 实际到账 G' + keep + '（已入账）；本局不发放通关/模式奖励。';")
    patch("      else if(exitInfo){ m.rank = '主动退出 · ' + (exitInfo.keep > 0 ? '保留 50% 金币' : '未获得金币'); }","      else if(exitInfo){ m.rank = '主动退出 · ' + (G.floor49?'保底 G1':exitInfo.keep > 0 ? '保留 50% 金币' : '未获得金币'); }")
    patch("        m.goldLines.push('局内金币  G' + uniFmtNum(exitInfo.hadGold) + ' · 主动退出保留 50%');","        m.goldLines.push('局内金币  G' + uniFmtNum(exitInfo.hadGold) + (G.floor49?' · 保底 G1':' · 主动退出保留 50%'));")
    patch("        m.rewardLines.push(exitInfo.keep > 0 ? ('已入账：金币 +' + uniFmtNum(exitInfo.keep) + '（50% 保留）') : '已入账：本局未获得金币');","        m.rewardLines.push(G.floor49?'已入账：保底 G1':exitInfo.keep > 0 ? ('已入账：金币 +' + uniFmtNum(exitInfo.keep) + '（50% 保留）') : '已入账：本局未获得金币');")
    patch("var m = buildUniModel();\n    UNI.model = m;","var m = buildUniModel();\n    journal49.log(m);journal49.hooks(m);\n    UNI.model = m;")
    patch("    var btnH = mob ? 42 : 44;","    blocks.push({t:'recap49',y:y,h:35});y+=41;\n    var btnH = mob ? 42 : 44;")
    patch("      } else if(b.t === 'btns'){","      }else if(b.t==='recap49'){\n        boxFill(bx,b.y,bwid,b.h,10,'#daf3ee',null);\n        ctx.textBaseline='middle';ctx.textAlign='left';ctx.font=F(800,mob?11:12);ctx.fillStyle='#1d554f';\n        ctx.fillText(m.hook49.evolve,bx+9,b.y+18,bwid-104);\n        ctx.textAlign='right';ctx.fillStyle='#0b6658';ctx.fillText('战绩海报  ›',bx+bwid-9,b.y+18,78);\n        UNI.poster49={x:px+bx*sc,y:py+b.y*sc,w:bwid*sc,h:b.h*sc};\n      } else if(b.t === 'btns'){")
    patch("          ctx.fillText(fitText(d.label, b.bw - 8, mob ? 12.4 : 13, 900), qx + b.bw / 2, qy + b.h / 2 + 1);","          if(d.id==='same'){\n            ctx.fillText(d.label,qx+b.bw/2,qy+b.h*.33,b.bw-6);\n            ctx.font=F(800,mob?10:11);ctx.fillStyle='#fff1b8';ctx.fillText(m.hook49.retry,qx+b.bw/2,qy+b.h*.73,b.bw-8);\n          }else ctx.fillText(fitText(d.label, b.bw - 8, mob ? 12.4 : 13, 900), qx + b.bw / 2, qy + b.h / 2 + 1);")
    patch("function uniPointerAt(p){\n    if(!p) return true;","function uniPointerAt(p){\n    if(!p) return true;\n    if(UNI.poster49&&hit(UNI.poster49,p.x,p.y)){journal49.open(getUniModel());return true;}")
    patch("model:m, buttons:btns, panel:UNI.panel, sc:sc","model:m, buttons:btns, poster49:UNI.poster49, panel:UNI.panel, sc:sc")
    patch("UNI.active = false; UNI.model = null; UNI.buttons = [];","UNI.poster49=null;UNI.active = false; UNI.model = null; UNI.buttons = [];")
    patch("    var h = 134 + rows * 21;","    var h = 156 + rows * 21;")
    patch("    uiButton(sb, best ? '再战今日挑战' : '开始今日挑战', 'primary', 12.5, { r: 10 });","    uiButton(sb, best ? '再战今日挑战' : '开始今日挑战', 'primary', 12.5, { r: 10 });\n    uiButton(journal49.dailyRect(),'本机榜 · 周报 · 成长','secondary',11.5,{r:10});")
    marker="/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker,(Path(root)/"v46_src/muse490.js").read_text(encoding="utf-8-sig")+"\n"+marker)
    return s
