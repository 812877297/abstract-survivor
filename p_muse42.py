"""Readability pass after Muse41. The original world, loot and input axes are retained."""
from pathlib import Path
from labels42 import enhance_labels
from account42 import enhance_account


def enhance(s, root):
    src = Path(root, 'v46_src')
    def module(name):
        return (src / (name + '.js')).read_text(encoding='utf-8-sig').strip()

    def patch(old, new, expected=1):
        nonlocal s
        if s.count(old) != expected:
            raise ValueError(('muse42', old[:100], s.count(old), expected))
        s = s.replace(old, new)

    s = enhance_labels(s)
    s = enhance_account(s)
    patch("'4.6.41'", "'4.6.42'", 12)
    patch(module('actors41'), module('actors42'))
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, module('muse42') + '\n' + marker)
    # Distinct presentation for ready / occluded office equipment.
    patch('      stationArt28(f, ready);', '''      ctx.save();
      if(iso41.active()){
        if(iso42.overlap(f)) ctx.globalAlpha=.25;
        ctx.scale(1,.86);
      }
      stationArt28(f, ready);
      ctx.restore();''')
    patch("ctx.fillStyle = ready ? def.color : '#4B5563'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4;",
          """if(iso41.active() && iso42.overlap(pr)) ctx.globalAlpha=.25;
      ctx.fillStyle = ready ? def.color : '#4B5563'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4;""")
    patch('  function desk() {\n    shadow(30, 13, 16);', '''  function desk() {
    shadow(30, 13, 16);
    // Upholstered divider with an ivory cap and recessed skirting board.
    box(-33,-18,0,66,3,41,variant ? peach : jade);
    box(-33,-18,40,66,3,2,porcelain);
    box(-33,-18,0,66,4,3,steel);
    line([0,-15,3],[0,-15,40],ink,.8);''')
    patch('  let numbers20=compact20?14:Infinity;\n  for(const t of G.texts){',
          '  let numbers20=compact20?14:Infinity;\n  if(pilot) iso42.floats();\n  else for(const t of G.texts){')
    patch("ctx.fillStyle = 'rgba(236,34,54,' + (.10 + .13*k) + ')';",
          """const pulse = .5+.5*Math.sin(G.clock*(10+4*k));
      ctx.fillStyle = (k<.45?'rgba(255,93,24,':'rgba(233,29,45,') + (.14+.10*k+.06*pulse) + ')';""")
    patch("ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 6; ctx.stroke();",
          """ctx.strokeStyle = 'rgba(245,50,24,'+(.20+.24*pulse)+')';
      ctx.lineWidth = 13+6*pulse; ctx.stroke();
      ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 7; ctx.stroke();""")
    patch("ctx.strokeStyle = '#e5233a'; ctx.lineWidth = 3.5; ctx.stroke();",
          "ctx.strokeStyle = '#df142c'; ctx.lineWidth = 3.8+1.2*pulse; ctx.stroke();")
    patch('    if (stage >= 4) iso41.sample();',
          '    if (stage >= 4) iso41.sample();\n    if(perfLow()) iso41.quality=0;')
    patch('let budget20=compact20?30:Infinity;',
          'let budget20=pilot && iso41.quality===0 ? 10 : (compact20?30:Infinity);')
    # Share the bottom row of the existing pause panel. No new document-level event handler.
    patch('    var yAuto = py + ph - bottomPad - autoH;', '''    var yAuto = py + ph - bottomPad - autoH;
    const showMeter = iso41.active();
    const cellW = showMeter ? (bw-12)/3 : (bw-6)/2;''')
    patch('autoCard:{ x:bx, y:yAuto, w:(bw - 6) / 2, h:autoH }, sound:{ x:bx + (bw + 6) / 2, y:yAuto, w:(bw - 6) / 2, h:autoH },',
          '''autoCard:{ x:bx, y:yAuto, w:cellW, h:autoH }, sound:{ x:bx+cellW+6, y:yAuto, w:cellW, h:autoH },
      fps:showMeter ? { x:bx+2*(cellW+6), y:yAuto, w:cellW, h:autoH } : null,''')
    patch('  function drawPauseButtons38(r, compact){', '''  function drawPauseButtons38(r, compact){
    if(r.fps) {
      uiButton(r.fps,iso42.showFps?'FPS 已开':'FPS 已关','ghost',12);
      uiButton(r.autoCard,'弹卡 '+(prefs1.autoCard33!==false?'开':'关'),'ghost',12);
      uiButton(r.sound,muted?'音效 关':'音效 开','ghost',12);
    }else{''')
    patch("    uiButton(r.resume, W >= 700 ?", "    }\n    uiButton(r.resume, W >= 700 ?")
    patch('    if(pointInRect(p, r.resume)) doPauseResume();',
          '''    if(r.fps && pointInRect(p,r.fps)) iso42.showFps=!iso42.showFps;
    else if(pointInRect(p, r.resume)) doPauseResume();''')
    patch('painting2=true;try{drawAll();layer1()}finally{painting2=false}',
          'painting2=true;try{drawAll();layer1();iso42.meter(ts)}finally{painting2=false}')
    return s
