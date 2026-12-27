"""Dispatch slips, pause, and end-of-shift reports."""
from pathlib import Path

def enhance(s,root):
    def patch(a,b):
        nonlocal s
        if s.count(a)!=1: raise ValueError(('panels',a[:85],s.count(a)))
        s=s.replace(a,b)
    def patch_last(a,b):
        nonlocal s
        n=s.count(a)
        if n<1 or n>2: raise ValueError(('panels-last',a[:85],n))
        i=s.rfind(a)
        s=s[:i]+b+s[i+len(a):]
    def between(start,a,b,repl):
        nonlocal s
        left=s.index(a,s.index(start))
        right=s.index(b,left)
        s=s[:left]+repl+s[right:]
    mark='/* 供自动化测试用 */'
    patch(mark,Path(root,'v46_src','17_panels.js').read_text(encoding='utf-8-sig')+'\n'+mark)
    between('function v46LevelUpCardRects(){','function v46LevelUpCardRects(){','function v46LevelUpInfo(c){',
            'function v46LevelUpCardRects(){return slips22()}\n')
    between('function v46DrawLevelUpCard(','function v46DrawLevelUpCard(','/* >>> v46/04_runtime.js <<< */',
            'function v46DrawLevelUpScreen(){slipsPage22()}\n')
    between('drawPaused = function(){','  const r = pauseRects(), auto','  if(pauseConfirm){',
            '  const r=pauseRects();shiftPause22();\n')
    patch("if(MODE==='paused'&&!panel1&&v46ClassicEnabled()){","if(MODE==='paused'&&!pauseConfirm&&!panel1&&v46ClassicEnabled()){")
    patch("x-68,6,136,()=>panel1='options'","x-68,pauseRects().panel.y-40,136,()=>panel1='options'")
    between('function v45DrawPause(){',"  ctx.fillStyle = 'rgba(17,15,34,0.98)'","  let sub = '';",
            """  folder22(px,py,pw,ph,gold21);
  navArt21('daily',px+48,py+46);
  txt21('游戏暂停',W/2,py+43,27,gold21,pw-126);
""")
    between('function v45DrawPause(){','    drawBtn(r, b.label','    rects.buttons.push(',
            "    uiButton(r,b.label,b.id==='resume'?'primary':b.id==='exit'?'ghost':'secondary',15);\n")
    between('function drawRunSummary(','  const room=bottom-y','\n}', 
            '  shiftSummary22(stats,lines,x,y,w,bottom);')
    between('drawEndScreen = function(win){','  ctx.save(); ctx.fillStyle = win ?', '  const ts = Math.round',
            "  slipBack22(win?gold21:'#FF8E7A');\n")
    patch("uiPanel(px, py, pw, ph, 20, { fill: 'rgba(33,30,56,0.96)', stroke: win ? UI.GOLD : UI.RED, lw: 2.4 });",
          "folder22(px,py,pw,ph,win?gold21:'#FF917A');")
    patch("const title = win ? '熬过周一！' : '寄了！';", "const title=win?'准点下班！':'打卡收工';")
    patch("const ts = Math.round(Math.min(win ? 42 : 64, W * (win ? 0.056 : 0.092)));",
          "const ts=Math.round(Math.min(40,W*.074));")
    patch("const line2Y = titleY + ts * 0.86;", "const line2Y=titleY+ts*.80;")
    patch("uiCenterText(sub2, W / 2, line2Y, W - 28,", "uiCenterText(sub2,W/2,line2Y,W-114,")
    patch_last("const areaTop = line2Y + 10, areaBot = mb.y - 24, areaH = areaBot - areaTop;",
          "const areaTop=titleY+Math.min(40,W*.074)*.8+17,areaBot=mb.y-16,areaH=areaBot-areaTop;")
    patch_last("const tw = Math.min(94, (pw - 28) / 2), th = 30, ty = py + (narrow ? 64 : 14);",
          "const tw=Math.min(94,(pw-50)/2),th=33,ty=py+(narrow?57:12);")
    patch("uiCenterText(v46EndRankTxt, px + 16, py + 24, pw - 32,", "uiCenterText(v46EndRankTxt, px + 28, py + 22, pw - 52,")
    patch("uiCenterText(v46EndRankTxt, px + 18, yy + 10, pw - 220,", "uiCenterText(v46EndRankTxt, px + 28, yy + 10, pw - 254,")
    patch("const cols = narrow ? 1 : 2, rows = Math.ceil(fields.length / cols), rh = Math.min(narrow ? 22 : 26, avail / rows);",
          "const cols=narrow?1:2,rows=Math.ceil(fields.length/cols),rh=Math.min(narrow?26:33,avail/rows);")
    patch("ctx.save(); ctx.font = '600 ' + fs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = UI.MUTED; ctx.fillText(fields[i][0], lx, ly);",
          """ctx.save();
      if(row%2===0)box21(lx-4,ly-rh*.47,colW+8,rh*.94,5,'#254363');
      ctx.font='700 '+fs+'px '+FONT;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#B1DDE3';ctx.fillText(fields[i][0],lx,ly,65);""")
    between('function v4616DrawV45Result(){','  const bg = ctx.createLinearGradient','  const pw = Math.min', 
            '  slipBack22(acc);\n')
    between('function v4616DrawV45Result(){',"  ctx.fillStyle = 'rgba(16,14,34,0.96)'", "  let title = '', subtitle = '';",
            "  folder22(px,py,pw,ph,acc);\n  navArt21(win?'ach':'daily',px+44,py+44,.89);\n")
    between('function v4616DrawV45Result(){','  const titleFs = v45FitSize','  ctx.textAlign =',
            "  const titleFs=v45FitSize(title,pw-134,W<520?23:30,900);\n")
    between('function v4616DrawV45Result(){','    drawBtn(b, b.label','    rects.buttons.push({',
            "    uiButton(b,b.label,i===0?'primary':buttons[i].id==='map'?'ghost':'secondary',W<520?13:15);\n")
    patch("    uiVersion: APP_VERSION,",
          "    home22: function(){ const l=homeLayout21(); return homeExtras22(l); },\n    lobbyNight: function(){ return !!lobby21.night; },\n    uiVersion: APP_VERSION,")
    return s
