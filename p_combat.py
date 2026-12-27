"""Purely visual combat enhancements for the 4.6 canvas runtime."""
from pathlib import Path

def enhance(s, root):
    def patch(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError(('combat',old[:64],s.count(old)))
        s = s.replace(old,new)
    patch('function enemySprite(e){', Path(root,'v46_src','15_combat.js').read_text(encoding='utf-8-sig')+'\nfunction enemySprite(e){')
    patch('  if(fl){\n    c.save(); c.globalCompositeOperation',"""  paintClerk22(c,e,R,fl);
  if(fl){
    c.save(); c.globalCompositeOperation""")
    patch("c.fillStyle = 'rgba(255,255,255,0.78)'; c.fillRect(-S / 2", "c.fillStyle = 'rgba(255,255,255,0.30)'; c.fillRect(-S / 2")
    patch("const baseCol = fl ? '#FFFFFF' : (baseColMap[kind] || e.color || '#FF5B5B');", "const baseCol = baseColMap[kind] || e.color || '#FF5B5B';")
    patch("if(fl) c.fillStyle = '#FFFFFF';", "if(fl) c.fillStyle = light(baseCol,.44);")
    patch('    const bob = Math.sin(G.clock * 4.4 + e.phase) * (e.boss ? 2.8 : (e.r > 20 ? 2.0 : 1.4));',"""    if(e.boss)telegraphBoss22(e);
    const bob = e.freeze>0?0:Math.sin(G.clock*(e.boss?3.6:6.5)+e.phase)*(e.boss?2.6:e.r>20?1.8:1.4);""")
    patch("ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);\n    ctx.fillStyle = q.color", """comet22(q,q.vx,q.vy,q.r,'#FB5671');
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
    ctx.fillStyle = q.color""")
    patch("      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot * 0.4);","""      comet22(pr,pr.vx,pr.vy,pr.r,'#43A4FF');
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot * 0.4);""")
    patch("  c.fillStyle = '#FFFFFF'; c.strokeStyle = '#141414'; c.lineWidth = 2.5; rrOn(c, -9, -9, 18, 18, 4); c.fill(); c.stroke();", "  keyFace22(c);")
    patch('c.fillText(ch, 0, 1);\n  o = { cv, S }; PROJ_SPR','c.fillText(ch, 0, -1);\n  o = { cv, S }; PROJ_SPR')
    patch("    ctx.fillStyle = b.big ? '#FFFFFF' : '#141414'; ctx.font", """    ctx.beginPath();ctx.arc(0,0,br*.76,.22,2.55);ctx.strokeStyle='rgba(133,51,13,.35)';ctx.lineWidth=br*.22;ctx.stroke();
    ctx.fillStyle='#fff4ba';ctx.beginPath();ctx.ellipse(-br*.42,-br*.56,br*.25,br*.10,-.67,0,6.29);ctx.fill();
    ctx.fillStyle = b.big ? '#FFFFFF' : '#141414'; ctx.font""")
    # Retain the prior stylized locomotion as an opt-in fallback. New gait samples
    # the atlas just once and leaves all combat timers untouched.
    patch("    } else if(moving){\n      /* ---- V4.5.13", """    } else if(moving&&!getSet().legacyWheel22){
      runPose22(cid,p,flt,back,fwd);drawSwoosh();
    } else if(moving){
      /* ---- V4.5.13""")
    patch('  const shW = moving ? 18.5 + Math.abs(Math.sin((p.walkT || 0) * 10.5)) * 2.2 : 19;', '  const shW = moving ? 17.5 + Math.abs(Math.sin((p.walkT || 0)*40)) * 3.8 : 19;')
    patch("      p.throwDur = 0.34; p.throwT = p.throwDur;", "      if(!(p.throwT>0)){p.throwDur=.27;p.throwT=p.throwDur}")
    patch("  const lf = lowFx();\n  for(const f of G.skillFxList){","  const lf = lowFx()||compact20;\n  for(const f of G.skillFxList){")
    patch("    ctx.save(); ctx.translate(f.x, f.y - 10);\n    if(f.id === 'worker'){","""    if(!lf)skillSeal22(f,ease,fade);
    ctx.save(); ctx.translate(f.x, f.y - 10);
    if(f.id === 'worker'){""")
    patch("ctx.globalAlpha = fade * 0.9; ctx.fillStyle = f.color;\n      const spikes", "ctx.globalAlpha=fade*.46;ctx.fillStyle=f.color;\n      const spikes")
    patch("ctx.save(); ctx.translate(0, -58 - ease * 40); ctx.rotate(Math.sin(f.t * 5) * 0.14);", "ctx.save();ctx.translate(47+15*ease,-47-ease*42);ctx.rotate(Math.sin(f.t*5)*.14);")
    patch("    ctx.drawImage(espr.cv, -espr.S / 2, -espr.S / 2, espr.S, espr.S);","""    const inset22=(e.elite||e.boss)?.9:1;
    const box22=espr.S*inset22;
    ctx.drawImage(espr.cv,-box22*.5,-box22*.5,box22,box22);""")
    return s
