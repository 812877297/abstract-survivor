"""Weapon spectacle uses the game's ring pool and real release/impact times."""
from pathlib import Path


def enhance(s, root):
    def patch(a, b):
        nonlocal s
        if s.count(a) != 1:
            raise ValueError(('blast29', a[:90], s.count(a)))
        s = s.replace(a, b, 1)

    def block(a, b, value):
        nonlocal s
        start=s.index(a)
        end=s.index(b,start+len(a))
        s=s[:start]+value+s[end:]

    marker='function enemySprite(e){'
    patch(marker,Path(root,'v46_src/combat29/blast.js').read_text(encoding='utf-8-sig')+'\n'+marker)
    patch('t: i * 0.2, dmg: s.dmg, R: R * (0.85 + i * 0.28)', 't: i * 0.2, beat29:i+1, dmg: s.dmg, R: R * (0.85 + i * 0.28)')
    patch('t: 0.62, dmg: s.dmg * 0.7, R: R * 1.4', 't: 0.62, beat29:4, dmg: s.dmg * 0.7, R: R * 1.4')
    patch("max:s.R, life:0.4, dur:0.4, color:s.color || '#FFD23F', lw:10", "max:s.R, life:0.4, dur:0.4, color:s.color || '#FFD23F', lw:10, blast29:'horn', beat29:s.beat29||0")
    patch("""      pushRing({ x:p.x, y:p.y, r:0, max:R, life:0.32, dur:0.32, color:'#FFD23F', lw:10 });
      pushRing({ x:p.x, y:p.y, r:0, max:R*0.75, life:0.26, dur:0.26, color:'#FF9F1C', lw:5 });""",
          """      pushRing({ x:p.x, y:p.y, r:0, max:R, life:0.32, dur:0.32, color:'#FFD23F', lw:10, blast29:'horn', beat29:0 });""")
    patch("color: b.nuke ? '#FF3B30' : '#FF6B35', lw: b.big ? 14 : 8", "color: b.nuke ? '#FF3B30' : '#FF6B35', lw: b.big ? 14 : 8, blast29:'bomb', big29:!!b.big, mini29:!!b.mini")
    # Keep the name of the landed sticker, but trim it so damage numbers stay visible.
    patch("size: b.big ? 54 : (b.mini ? 22 : 44), life: b.big ? 0.6 : 0.55, max: b.big ? 0.6 : 0.55", "size:b.big?31:b.mini?13:22, life:.31, max:.31")
    block('  // 炸弹落点\n  for(const b of G.bombs){','  // 冲击环\n  for(const r of G.rings){',"""  // 炸弹落点
  drawBlastBombs29(false,left,right,top,bottom);
""")
    patch('  // 冲击环\n  for(const r of G.rings){',"""  // 冲击环
  let blastBudget29=compact20||perfLow()?4:11;
  for(const r of G.rings){
    if(r.blast29){
      if(r.x+r.max<left||r.x-r.max>right||r.y+r.max<top||r.y-r.max>bottom)continue;
      if(!r.mini29||blastBudget29-- > 0)drawBlastRing29(r);
      continue;
    }""")
    block('  // 飞行中的表情包\n  for(const b of G.bombs){','  // 粒子\n  let budget20=',"""  // 飞行中的表情包
  drawBlastBombs29(true,left,right,top,bottom);
""")
    return s
    return s
