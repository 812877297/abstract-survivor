"""v4.6.43 fixes for objective snapshots, settlement and combat readouts."""
from pathlib import Path


def enhance(s, root):
    def patch(old, new, count=1):
        nonlocal s
        if s.count(old)!=count:
            raise ValueError(('muse43', old[:90], s.count(old), count))
        s=s.replace(old,new)

    def section(begin,end,new):
        nonlocal s
        a=s.index(begin)
        b=s.index(end,a)
        patch(s[a:b],new)

    patch("'4.6.42'", "'4.6.43'", 13)
    marker="/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker,(Path(root)/'v46_src/muse43.js').read_text(encoding='utf-8-sig')+'\n'+marker)
    patch('g._m37RunStart = { goal:uniGoalSnapshot()', 'goals43.start(g);\n      g._m37RunStart = { goal:uniGoalSnapshot()')
    patch('      m37WriteGoalNote(m, gAfter, gBefore);', '      goals43.settle();\n      m37WriteGoalNote(m, gAfter, gBefore);')
    patch("return { text:'武器「键盘侠附体」升到 Lv6 · 解锁角色「键盘战神」', cur:0, need:1, ratio:0, page:'prep' };",
          "return goals43.keyboard();")
    patch('var sec = Math.floor(Number(best.time) || 0);','var sec = Math.max(Math.floor(Number(best.time)||0), goals43.current().time||0);')
    patch('var cb = Math.min(250, Math.floor(Number(best.combo) || 0));',
          'var cb = Math.min(250, Math.max(Math.floor(Number(best.combo)||0), goals43.current().combo||0));')
    section("    else if(/升到/.test(gt)", "    else if(/次|局|通关", "    else if(/升到/.test(gt)) unit = ' 级';\n")
    patch("    var gapTextOverride = '';\n",'')
    patch("var gapText = gapTextOverride ? gapTextOverride : (","var gapText = (")
    patch("('当前 ' + Math.floor(gi.cur) + ' / 目标 ' + Math.floor(gi.need) + ' · ' + gi.gapText)",
          "('当前 ' + Math.floor(gi.cur) + '/' + Math.floor(gi.need) + ' · ' + gi.gapText)")
    patch("gap > 0 ? (' · 还差 ' + gv(gap)) : ' · 已达成'", "gap > 0 ? (' · 还差 ' + gv(gap) + (/升到/.test(after.text)?' 级':'')) : ' · 已达成'")
    patch("(uniFmtNum(delta) + ' / ' + needTxt)", "('+' + uniFmtNum(delta) + (/升到/.test(after.text)?' 级':''))")
    section('          var stageDone = 0;', '          var kpi = !!(c.eliteKills',
            '''          const stageDone = Object.keys(V46_CLASSIC.rewards).filter(key => c.stageRewards?.[key] === true).length;
''')
    section('          var rwN = 0; try{ rwN = Object.keys(c.stageRewards', '        } else {',
            """          lines.push('阶段奖励：已领取 ' + stageDone + ' 项');
""")

    # Queue edge pointers for the same pass as labels, after the current banner is known.
    patch("try{ drawMapArrows38(model); }", "try{ if(!iso41.active()) drawMapArrows38(model); }")
    patch("function v4635DrawBossEdge(){", "function v4635DrawBossEdge(){\n    if(iso41.active()) return;")
    patch("const api={begin,add,draw,map:null};","const api={begin,add,draw,map:null,rects:[]};")
    patch("    labels.length = occupied.length = 0;", "    api.rects.length = labels.length = occupied.length = 0;")
    patch("if(!labels.length || G.bossIntro", "if((!labels.length && !api.map) || G.bossIntro")
    patch("      for(const a of m.arrowRects || []) occupied.push({x:a.x-32,y:a.y-22,w:64,h:65});","")
    patch("    ctx.font='800 11px '+FONT;\n    ctx.textAlign='center'; ctx.textBaseline='middle';\n    let count=0;",
          """    if(api.map) edgeLabels43(api.map,occupied);
    for(const bar of iso41.visibleBars) {
      if(!bar.hidden && !bar.obj.elite) continue;
      occupied.push({x:iso41.sx(bar.barX)-bar.barW/2-3,y:iso41.sy(bar.barY/iso41.scaleY())-12,w:bar.barW+6,h:24});
    }
    ctx.font='800 11px '+FONT;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    let count=0;""")
    patch('    row.text=text; row.color=color; row.priority=priority;',"""    if(labels.some(r=>r.source===o)) return;
    row.source=o;
    row.text=text; row.color=color; row.priority=priority;""")
    patch("        occupied.push({x,y,w,h:22});","        const box={x,y,w,h:22,text:row.text};\n        occupied.push(box); api.rects.push(box);")
    # Remove the rectangular floor decal completely; keep the game collision geometry.
    section('  // Subtle textile hatching,','  // Facilities are already drawn', '')
    patch('  const rugs = new Map();\n','')
    patch('meter,carpet,overlap,floats','meter,overlap,floats')
    patch('iso42.carpet(o,kind,variant);','contact43(o,kind);')
    patch('if (b.mask[4*(j*16+i)+3]>102)', 'if (b.mask[4*(j*16+i)+3]>60)')
    patch('if (!covers(b,x,y*depth-(isPlayer?15:0),isPlayer?22:e.r,isPlayer?32:e.r)) continue;',
          'if (!covers(b,x,y*depth-(isPlayer?15:0),isPlayer?22:e.r*1.28,isPlayer?32:e.r*1.28)) continue;')
    patch('if (row.y>b.y || x+e.r<b.left || x-e.r>b.left+b.width || y*depth+e.r+5 < b.top) continue;',
          'if (row.y>b.y || x+e.r*1.3<b.left || x-e.r*1.3>b.left+b.width || y*depth+e.r*1.3+5 < b.top) continue;')
    patch('      if (!isPlayer) {\n        if (row.hidden) iso42.hiddenCount++;',"""      if (!isPlayer) {
        // Projected station faces (including printers) are independent of solid furniture.
        if(!row.hidden) {
          for(const list of [G.facilities,G.v46?.props]){
            if(!list) continue;
            for(const f of list){
              if(Math.abs(f.x-x)<e.r+23 && Math.abs((f.y-y)*depth)<e.r+21){ row.hidden=true;break; }
            }
            if(row.hidden) break;
          }
        }
        if (row.hidden) iso42.hiddenCount++;""")
    patch('    row.barH = e.elite || hp<=.30 ? 5:3;', '    row.barH = e.elite && hp<=.30 ? 8 : (e.elite || hp<=.30 ? 5:3);')
    patch("      ctx.fillStyle=row.hp<=.30?'#ff4a4e':e.elite?'#ffcc4f':'#59f4bd';",
          """      const critical = e.elite && row.hp<=.30;
      ctx.fillStyle=critical && Math.sin(G.clock*8)>0 ? '#ffb34b' : row.hp<=.30?'#ff4a4e':e.elite?'#ffcc4f':'#59f4bd';""")
    return s
