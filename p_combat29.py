"""v4.6.29 contact effects, weapon choreography, enemy sprites and portraits."""
from pathlib import Path

def enhance(s,root):
    def patch(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError(('combat29',a[:72],s.count(a)))
        s=s.replace(a,b)
    def block(a,b,r):
        nonlocal s
        i=s.index(a)
        j=s.index(b,i+len(a))
        s=s[:i]+r+s[j:]
    patch("const APP_VERSION = '4.6.28';","const APP_VERSION = '4.6.29';")

    # Keep the existing projectile pools, character modifiers and bond callbacks.
    block("  if(w.id === 'slipper'){\n    let base = seedRandom2() * 6.283;",
          "  } else if(w.id === 'horn'){",
          "  if(w.id === 'slipper'){\n    launchCut29(w,p,s,am,evo,rage);\n")
    block("      const near = nearestEnemy(p.x, p.y, 1300);",
          "    }\n  } else if(w.id === 'bomb'){","      railSalvo29(w,p,s,rage);\n")
    patch("    if(pr.type === 'slipper'){\n      if(!pr.back){",
          """    if(pr.type === 'slipper'){
      if(pr.edge29&&!pr.edge29.release){sweep29(pr,p,dt);continue}
      const returning29=!!pr.back;
      if(!pr.back){""")
    patch("if(!pr.dead && pr.type === 'slipper' && pr.back){",
          "if(!pr.dead && pr.type === 'slipper' && pr.back && !pr.return29){")
    block("          const last = pr.lastHit.get(e) || -9;",
          "          }\n        }\n      }\n    } else if(pr.type === 'key'){",
          """          const last=pr.lastHit.get(e);
          // A close cut and its outbound wave share a hit. The returning edge
          // can strike once more after leaving contact with the victim.
          if(last===undefined||(returning29&&last>=0&&G.clock-last>.20)){
            pr.lastHit.set(e,returning29?-1:G.clock);
            wake2(pr);
            const dir=returning29?Math.atan2(p.y-pr.y,p.x-pr.x):pr.ang;
            damageEnemy(e,pr.dmg*(returning29?.48:1),e.x-Math.cos(dir)*32,e.y-Math.sin(dir)*32,
              e.boss?0:returning29?26:pr.evo?205:142,
              {weapon:'slipper',edge29:true,side29:pr.vr<0?-1:1,hitColor:pr.evo?'#FF7933':'#FFCB40'});
""")
    block("const V46_SLIPPER_TUNING = {","\n};","""const V46_SLIPPER_TUNING = {
  speed:570,evoSpeed:515,spinMul:.92,
  noReturn:true, // Only the third beat and evolved lead blades return.
  trail:false    // Drawn by flyingCut29 with its own travel direction.""")
    patch("pr.copy2?30:120, { weapon:pr.copy2||'keyboard', hitColor:'#4D96FF' });",
          "pr.copy2?30:pr.charge29?232:120, { weapon:pr.copy2||'keyboard', heavy29:pr.charge29, hitColor:pr.charge29?'#6AFFF5':'#4D96FF' });")
    patch("k.dmg, k.x, k.y, 220, { weapon:'keyboard', hitColor:'#4D96FF' }",
          "k.dmg, k.x, k.y, 220, { weapon:'keyboard', heavy29:true, hitColor:'#66DCFF' }")
    patch("      shake(3); sfx('shoot');","      shake(3); sound29('slam');")
    block("    if(pr.type === 'slipper'){\n      ctx.save(); ctx.translate(pr.x, pr.y);",
          "  }\n  // 飞行中的表情包",
          "    if(pr.type==='slipper')flyingCut29(pr);else if(pr.type==='key')traceBolt29(pr);\n")
    block("  // 落下的键盘（祖安键盘风暴）","  // 炸弹落点","  for(const k of G.keyfalls)fallingKey29(k);\n")
    patch("      if(fwd <= 0.18) return;", "      if(fwd<=.18||p.swingUntil29>G.clock)return;")
    patch("  drawPlayer();\n  ctx.save(); ctx.translate(renderPose1.dx || 0, renderPose1.dy || 0); drawBadge21();",
          "  drawPlayer();\n  ctx.save(); ctx.translate(renderPose1.dx || 0, renderPose1.dy || 0); muzzle29(G.player);drawBadge21();")

    # Keep audience, physics and sprite state separate. Never pause the clock on a hit.
    patch("flash:0, spawn:0, phase:seedRandom2()*6.283, hitSpark:0,",
          "flash:0, spawn:0, phase:seedRandom2()*6.283, hitSpark:0, struck29:-9,")
    patch("if(e.boss){ e.hitSpark = 0.16; e.flash = 0.14; G.hitFlash = Math.max(G.hitFlash || 0, 0.05); }",
          "if(e.boss)e.flash=.064;")
    start="  e.hitSpark = 0.14; e.hitColor = opt.hitColor || '#FFFFFF';"
    patch(start,start+"\n  contact29(e,d,crit,weakHit,srcX,srcY,opt);")
    patch("if(compact20&&!e.boss&&!e.elite&&!e.special&&!e.v46ChargeWarn",
          "if(compact20&&!(e.hitSpark>0)&&!e.boss&&!e.elite&&!e.special&&!e.v46ChargeWarn")
    patch("    if(e.boss)telegraphBoss22(e);","    if(e.boss)bossAura29(e);")
    patch("    ctx.translate(e.x, e.y + bob);","    ctx.translate(e.x, e.y + bob);\n    if(e.hitSpark>0)recoil29(e);")
    block("    if(e.hitSpark > 0){\n      const hk = e.hitSpark / 0.14;",
          "    ctx.restore();\n    if(e.elite && !e.boss){","")
    patch("  // 文字\n  let numbers20=compact20?14:Infinity;",
          "  drawImpacts29();\n  // 文字\n  let numbers20=compact20?14:Infinity;")
    patch("    ctx.font = '900 ' + Math.round(t.size) + 'px ' + FONT;",
          "    if(t.bucket){drawDamage29(t);ctx.restore();continue}\n    ctx.font = '900 ' + Math.round(t.size) + 'px ' + FONT;")
    patch("if(label)label.text=(weak?'弱点 ':'')+Math.round(b.sum);",
          "if(label){label.bold=label.bold||weak||crit;label.size=Math.max(label.size,crit?26:weak?22:16);label.text=(weak||label.text.startsWith('弱点')?'弱点 ':'')+Math.round(b.sum)}")
    patch("G.bossFalling = { x:e.x, y:e.y, t:0, dur:1.6,",
          "G.bossFalling = { type:e.type, boss:true, elite:true, r:e.r, v45BossId:e.v45BossId, x:e.x, y:e.y, t:0, dur:1.6,")
    block("    if(bf.v45Glyph){","    ctx.restore();\n  }\n  // 飞行道具",
          """    const fspr=enemySprite({type:'周一',r:55,boss:true,...bf});
    const size=fspr.S*(.9+.15*Math.sin(k*Math.PI));
    ctx.drawImage(fspr.cv,-size/2,-size/2,size,size);
""")
    block("function paintClerk22(c,e,R,lit){","function comet22(o,x,y,r,col){","")
    src=Path(root,'v46_src','combat29')
    parts=('mobs','boss','impact','blades','rail','sprites')
    block("function enemySprite(e){","function slipperSprite(evo){",
          '\n'.join((src/(f+'.js')).read_text(encoding='utf-8-sig') for f in parts)+'\n')
    # 图鉴同步：已击败的敌人直接展示新的怪物/BOSS造型。
    patch("      const br = Math.min(15, r.h * 0.32); uiBadge(glyph, r.x + 12 + br, r.y + r.h / 2, br, found ? color : '#6C6786', br * (cd.id === 'KPI' || cd.id === 'HR' ? 0.7 : 0.95));",
          "      const br = Math.min(15, r.h * 0.32);\n      if(codexTab === 'enemies' && found) mobIcon29(cd.id, r.x + 12 + br, r.y + r.h / 2, br * 0.92);\n      else uiBadge(glyph, r.x + 12 + br, r.y + r.h / 2, br, found ? color : '#6C6786', br * (cd.id === 'KPI' || cd.id === 'HR' ? 0.7 : 0.95));")
    patch("    uiBadge(d.glyph, dx + 36, dy + 36, 21, found ? col : '#6C6786', id === 'KPI' || id === 'HR' ? 13 : (id === '主管' || id === '监工' || id === '甲方' || id === '周一' ? 13 : 20));",
          "    if(found) mobIcon29(id, dx + 36, dy + 36, 21);\n    else uiBadge(d.glyph, dx + 36, dy + 36, 21, '#6C6786', id === 'KPI' || id === 'HR' ? 13 : (id === '主管' || id === '监工' || id === '甲方' || id === '周一' ? 13 : 20));")
    return s

