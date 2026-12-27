# -*- coding: utf-8 -*-
import io, os, re, sys, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'v45_build.html')
BACKUP = os.path.join(ROOT, 'index.v42.pre_v45.bak.html')

if not os.path.exists(SRC):
    raise SystemExit('index.html not found: ' + SRC)

with io.open(SRC, 'r', encoding='utf-8') as f:
    html = f.read()

orig_md5 = hashlib.md5(html.encode('utf-8')).hexdigest()
print('input bytes:', len(html.encode('utf-8')), 'md5:', orig_md5)

# If already patched, rebuild from latest backup (prefer pristine V4.2)
if '/* ==== V4.5' in html:
    if os.path.exists(BACKUP):
        with io.open(BACKUP, 'r', encoding='utf-8') as f:
            html = f.read()
        print('detected already patched, using backup baseline')
    else:
        raise SystemExit('index.html already patched and no backup available')
else:
    with io.open(BACKUP, 'w', encoding='utf-8') as f:
        f.write(html)

replacements = []
def rep(name, old, new, count=1):
    replacements.append((name, old, new, count))

def rep_exact(name, old, new):
    global html
    n = html.count(old)
    if n != 1:
        raise SystemExit('PATCH %s: expected 1 occurrence, got %d' % (name, n))
    html = html.replace(old, new, 1)
    print('patched:', name)

# 1) version
rep_exact('version', "const APP_VERSION = '4.2.0';", "const APP_VERSION = '4.6.16';")

# 1b) V4.5.1 classic balance: fewer monsters, slower scaling, lower damage, lighter events
rep_exact('classic spawn curve (v4.5.1)',
    "  const spawnRate = Math.min(96, 8 + 62 * (1 - Math.exp(-G.t / 55)) + Math.max(0, G.t - 100) * 0.42);\n  G.spawnAcc += dt * spawnRate * spawnMul * (AUTO_LOW ? 0.78 : 1) * (AUTO_LOW2 ? 0.7 : 1);\n  const dynCap = Math.min(enemyCap(), Math.round(120 + G.t * 2.0 + Math.max(0, G.t - 100) * 0.8));",
    "  const spawnRate = Math.min(30, 0.6 + 8 * (1 - Math.exp(-G.t / 120)) + Math.max(0, G.t - 120) * 0.12);\n  G.spawnAcc += dt * spawnRate * spawnMul * (AUTO_LOW ? 0.78 : 1) * (AUTO_LOW2 ? 0.7 : 1);\n  const dynCap = Math.min(enemyCap(), Math.round(32 + G.t * 0.5 + Math.max(0, G.t - 100) * 0.3));")

rep_exact('classic enemy hp scaling (v4.5.1)',
    "  let scale = (1 + G.t / 50) * (extra || 1);",
    "  let scale = (1 + G.t / 72) * (extra || 1);")
rep_exact('classic enemy damage (v4.5.1)',
    "    type, x, y, r:d.r, hp:d.hp * scale, maxHp:d.hp * scale, sp:d.sp * rnd(0.92, 1.08) * spMul, dmg: Math.round(d.dmg * (1 + G.t / 180) * dmgMul), xp:d.xp,",
    "    type, x, y, r:d.r, hp:d.hp * scale, maxHp:d.hp * scale, sp:d.sp * rnd(0.92, 1.08) * spMul, dmg: Math.max(1, Math.round(d.dmg * 0.62 * (1 + G.t / 320) * dmgMul)), xp:d.xp,")
rep_exact('classic elite first timer (v4.5.1)',
    "spawnAcc: 0, nextElite: Math.max(16, Math.round(40 / (rm.eliteRate || 1))), boss: null,",
    "spawnAcc: 0, nextElite: Math.max(24, Math.round(55 / (rm.eliteRate || 1))), boss: null,")
rep_exact('classic elite interval (v4.5.1)',
    "    G.nextElite += Math.max(10, 24 / ((G.ruleMods && G.ruleMods.eliteRate) || 1));",
    "    G.nextElite += Math.max(16, 36 / ((G.ruleMods && G.ruleMods.eliteRate) || 1));")

# classic scripted events: tone down crowd sizes by ~40%
rep_exact('classic event e1',
    "for(let i=0;i<36;i++){ const a = i/36*6.283; spawnEnemy('韭', G.player.x + Math.cos(a)*290, G.player.y + Math.sin(a)*290); }",
    "for(let i=0;i<14;i++){ const a = i/14*6.283; spawnEnemy('韭', G.player.x + Math.cos(a)*290, G.player.y + Math.sin(a)*290); }")
rep_exact('classic event e2',
    "for(let i=0;i<28;i++){ const q = ringPos(10); spawnEnemy('卷', q.x, q.y); }",
    "for(let i=0;i<11;i++){ const q = ringPos(10); spawnEnemy('卷', q.x, q.y); }")
rep_exact('classic event e3',
    "for(let i=0;i<18;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); } for(let i=0;i<14;i++){ const q = ringPos(); spawnEnemy('催', q.x, q.y); }",
    "for(let i=0;i<8;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); } for(let i=0;i<6;i++){ const q = ringPos(); spawnEnemy('催', q.x, q.y); }")
rep_exact('classic event e4',
    "for(let i=0;i<26;i++){ const a = i/26*6.283; spawnEnemy('韭', G.player.x + Math.cos(a)*300, G.player.y + Math.sin(a)*300); } for(let i=0;i<12;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); }",
    "for(let i=0;i<11;i++){ const a = i/11*6.283; spawnEnemy('韭', G.player.x + Math.cos(a)*300, G.player.y + Math.sin(a)*300); } for(let i=0;i<6;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); }")
rep_exact('classic event e5',
    "for(let i=0;i<4;i++){ const a = i*1.57 + 0.4; spawnEnemy('甲', G.player.x + Math.cos(a)*290, G.player.y + Math.sin(a)*290); } for(let i=0;i<16;i++){ const q = ringPos(30); spawnEnemy('卷', q.x, q.y); }",
    "for(let i=0;i<2;i++){ const a = i*3.14 + 0.4; spawnEnemy('甲', G.player.x + Math.cos(a)*290, G.player.y + Math.sin(a)*290); } for(let i=0;i<8;i++){ const q = ringPos(30); spawnEnemy('卷', q.x, q.y); }")
rep_exact('classic event e6',
    "for(let i=0;i<20;i++){ const q = ringPos(); spawnEnemy('韭', q.x, q.y); } for(let i=0;i<10;i++){ const q = ringPos(); spawnEnemy('卷', q.x, q.y); } for(let i=0;i<10;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); } for(let i=0;i<8;i++){ const q = ringPos(); spawnEnemy('催', q.x, q.y); }",
    "for(let i=0;i<8;i++){ const q = ringPos(); spawnEnemy('韭', q.x, q.y); } for(let i=0;i<4;i++){ const q = ringPos(); spawnEnemy('卷', q.x, q.y); } for(let i=0;i<4;i++){ const q = ringPos(); spawnEnemy('钟', q.x, q.y); } for(let i=0;i<3;i++){ const q = ringPos(); spawnEnemy('催', q.x, q.y); }")
rep_exact('classic event e7',
    "for(let i=0;i<3;i++){ const q = ringPos(); spawnEnemy('甲', q.x, q.y); } for(let i=0;i<16;i++){ const q = ringPos(20); spawnEnemy('催', q.x, q.y); }",
    "for(let i=0;i<2;i++){ const q = ringPos(); spawnEnemy('甲', q.x, q.y); } for(let i=0;i<7;i++){ const q = ringPos(20); spawnEnemy('催', q.x, q.y); }")
rep_exact('classic boss adds',
    "for(let i=0;i<8;i++){ const a = i/8*6.283; spawnEnemy('韭', (b ? b.x : q.x) + Math.cos(a)*85, (b ? b.y : q.y) + Math.sin(a)*85); }",
    "for(let i=0;i<5;i++){ const a = i/5*6.283; spawnEnemy('韭', (b ? b.x : q.x) + Math.cos(a)*85, (b ? b.y : q.y) + Math.sin(a)*85); }")

# 2) V4.2 settled hook skip v45
rep_exact('v42OnRunSettled skip',
    "try{ if(typeof v42OnRunSettled === 'function') v42OnRunSettled(G, MODE === 'win'); }catch(e){}",
    "try{ if(typeof v42OnRunSettled === 'function' && !(G && G.v45)) v42OnRunSettled(G, MODE === 'win'); }catch(e){}")

# 3) v42StartRunSession skip while building v45 run
rep_exact('v42StartRunSession skip',
    "try{ if(typeof v42StartRunSession === 'function') v42StartRunSession(G); }catch(e){}",
    "try{ if(typeof v42StartRunSession === 'function' && !window.__v45Starting) v42StartRunSession(G); }catch(e){}")

# 4) killEnemy hook
rep_exact('killEnemy hook',
    "  e.dead = true; G.kills++;\n  if(e.type){ if(!PROF.codex) PROF.codex = {};",
    "  e.dead = true; G.kills++;\n  try{ if(G && G.v45 && typeof v45OnEnemyKilled === 'function') v45OnEnemyKilled(e); }catch(err){}\n  if(e.type){ if(!PROF.codex) PROF.codex = {};")

# 5) boss fall glyph + skip classic onBossBeaten
rep_exact('bossFalling glyph and onBossBeaten',
    "    G.bossFalling = { x:e.x, y:e.y, t:0, dur:1.6, glyph:'周一', color:e.color, toEndless: cont };\n    G.eprojs = []; G.hazards = []; G.keyfalls = [];\n    onBossBeaten();",
    "    G.bossFalling = { x:e.x, y:e.y, t:0, dur:1.6, glyph:(e.v45Glyph || e.glyph || '周一'), color:e.color, toEndless: cont };\n    G.eprojs = []; G.hazards = []; G.keyfalls = [];\n    if(!e.v45) onBossBeaten();")

# 6) hurtPlayer v45 handling
rep_exact('hurtPlayer hook',
    "function hurtPlayer(dmg){\n  const p = G.player;\n  if(p.inv > 0) return;\n  if(p.moyuT > 0) dmg = Math.max(1, Math.round(dmg * 0.5));",
    "function hurtPlayer(dmg){\n  const p = G.player;\n  if(p.inv > 0) return;\n  if(G && G.v45){\n    const vv = G.v45;\n    if(vv.god) return;\n    dmg = Math.max(1, Math.round(dmg * 0.88));\n    if(vv.modifier === 'glassCannon') dmg = Math.round(dmg * 1.15);\n    if(vv.modifier === 'ironSkin') dmg = Math.max(1, Math.round(dmg * 0.85));\n  }\n  if(p.moyuT > 0) dmg = Math.max(1, Math.round(dmg * 0.5));")

rep_exact('hurtPlayer stats',
    "  p.hp -= dmg; G.dmgTaken = (G.dmgTaken || 0) + dmg; p.inv = 0.6; p.hurtT = 0.35; p.attackPulse = 0; shake(12); vibrate(30); G.hitFlash = 0.3; sfx('hurt');",
    "  p.hp -= dmg; G.dmgTaken = (G.dmgTaken || 0) + dmg; if(G && G.v45 && G.v45.stats) G.v45.stats.dmgTaken = (G.v45.stats.dmgTaken || 0) + dmg; p.inv = 0.85; p.hurtT = 0.35; p.attackPulse = 0; shake(12); vibrate(30); G.hitFlash = 0.3; sfx('hurt');")

rep_exact('hurtPlayer death branch',
    "  if(p.hp <= 0){ const ok = trySurvive(); if(!ok) playerDie(); else if(MODE !== 'revive') checkCharAuto(); }\n  else checkCharAuto();",
    "  if(p.hp <= 0){ if(G && G.v45){ playerDie(); } else { const ok = trySurvive(); if(!ok) playerDie(); else if(MODE !== 'revive') checkCharAuto(); } }\n  else if(!(G && G.v45)) checkCharAuto();")

# 7) playerDie hook
rep_exact('playerDie hook',
    "function playerDie(){\n  const p = G.player; p.hp = 0; p.deadAnim = true; p.deadFrame = 3; p.victoryAnim = false;",
    "function playerDie(){\n  if(G && G.v45){ if(typeof v45OnPlayerDie === 'function') v45OnPlayerDie(); return; }\n  const p = G.player; p.hp = 0; p.deadAnim = true; p.deadFrame = 3; p.victoryAnim = false;")

# 8) updateWeapons twoWeapons
rep_exact('updateWeapons twoWeapons',
    "  for(const w of p.weapons){\n    if(w.disabledT > 0){ w.disabledT -= dt; continue; }",
    "  for(let wi = 0; wi < p.weapons.length; wi++){\n    const w = p.weapons[wi];\n    if(G && G.v45 && G.v45.modifier === 'twoWeapons' && wi >= 2) continue;\n    if(w.disabledT > 0){ w.disabledT -= dt; continue; }")

# 9) rollChoices twoWeapons
rep_exact('rollChoices twoWeapons',
    "  for(const id in WEAPONS){ if(slipperOnly && id !== 'slipper') continue; if(!p.weapons.some(w=>w.id === id)) pool.push({ kind:'wnew', id, w:3.0 }); }",
    "  for(const id in WEAPONS){ if(slipperOnly && id !== 'slipper') continue; if(G && G.v45 && G.v45.modifier === 'twoWeapons') continue; if(!p.weapons.some(w=>w.id === id)) pool.push({ kind:'wnew', id, w:3.0 }); }")

# 10) updateEnemies targeting & goal damage
rep_exact('updateEnemies target selection',
    "    let tx = p.x, ty = p.y, tgtE = null;\n    if(G.civilWar > 0 && !e.boss && G.cwMap){ tgtE = G.cwMap.get(e) || null; if(tgtE && tgtE.dead) tgtE = null; }",
    "    let tx = p.x, ty = p.y, tgtE = null;\n    if(G.civilWar > 0 && !e.boss && G.cwMap){ tgtE = G.cwMap.get(e) || null; if(tgtE && tgtE.dead) tgtE = null; }\n    if(G && G.v45){\n      let vt = null, vk = null; const vv = G.v45;\n      if(e.v45Goal === 'struct' && vv.struct && !vv.struct.dead){ vt = vv.struct; vk = 'struct'; }\n      else if(e.v45Goal === 'npc' && vv.npcs && vv.npcs.length){\n        let bestN = null, bd2 = Infinity;\n        for(const nn of vv.npcs){\n          if(!nn || nn.dead || nn.rescued) continue;\n          if(e.v45GoalNpcId && nn.id === e.v45GoalNpcId){ bestN = nn; bd2 = 0; break; }\n          if(!e.v45GoalNpcId){ const dd = dist2(e.x, e.y, nn.x, nn.y); if(dd < bd2){ bd2 = dd; bestN = nn; } }\n        }\n        if(bestN){ vt = bestN; vk = 'npc'; }\n      } else if(e.v45Goal === 'escort' && vv.escort && !vv.escort.dead && !vv.escort.arrived){ vt = vv.escort; vk = 'escort'; }\n      if(vt){ tgtE = null; tx = vt.x; ty = vt.y; e._v45Tgt = vt; e._v45TgtKind = vk; } else { e._v45Tgt = null; e._v45TgtKind = null; }\n    }")

rep_exact('updateEnemies goal damage',
    "    e.x += mvx * dt;\n    e.y += mvy * dt;\n    if(tgtE){",
    "    e.x += mvx * dt;\n    e.y += mvy * dt;\n    if(e._v45Tgt && e._v45TgtKind && G && G.v45){\n      const tgt = e._v45Tgt, kind = e._v45TgtKind;\n      let invalid = !tgt || !!tgt.dead;\n      if(kind === 'npc' && tgt && tgt.rescued) invalid = true;\n      if(kind === 'escort' && tgt && tgt.arrived) invalid = true;\n      if(invalid){ e.v45Goal = null; e._v45Tgt = null; e._v45TgtKind = null; }\n      else {\n        const tRad = tgt.r || (kind === 'struct' ? 38 : (kind === 'npc' ? 22 : 30));\n        if(Math.hypot(tgt.x - e.x, tgt.y - e.y) < tRad + e.r + 12){\n          e._v45AtkT = (e._v45AtkT || 0) - dt;\n          if(e._v45AtkT <= 0){\n            e._v45AtkT = 1.05;\n            if(kind === 'struct' && typeof v45DamageStructure === 'function') v45DamageStructure(Math.max(2, Math.round((e.dmg || 8) * 1.35)), e.x, e.y);\n            else if(kind === 'npc' && typeof v45DamageNpc === 'function') v45DamageNpc(tgt, Math.max(2, Math.round(e.v45GoalNpcDmg || (e.dmg || 8) * 0.8)));\n            else if(kind === 'escort' && typeof v45DamageEscort === 'function') v45DamageEscort(Math.max(2, Math.round((e.dmg || 8) * 0.8)));\n          }\n        }\n        continue;\n      }\n    }\n    if(tgtE){")

rep_exact('updateEnemies boss special skip v45',
    "    if(e.boss){\n      e.spawnT += dt;",
    "    if(e.boss && !e.v45){\n      e.spawnT += dt;")

# 11) updateGame v45 redirect
rep_exact('updateGame v45 redirect',
    "function updateGame(dt){\n  const p = G.player;",
    "function updateGame(dt){\n  if(G && G.v45 && typeof v45UpdateGame === 'function'){ v45UpdateGame(dt); return; }\n  const p = G.player;")

# 12) drawWorld hooks
rep_exact('drawFacilitiesWorld v45',
    "  // V4.1 办公室互动设施（无碰撞、不挡路）\n  drawFacilitiesWorld(left, right, top, bottom);",
    "  // V4.1 办公室互动设施（无碰撞、不挡路）\n  if(G && G.v45){ try{ v45DrawWorldFloor(left, right, top, bottom); }catch(err){} }\n  else drawFacilitiesWorld(left, right, top, bottom);")

rep_exact('drawBossExtrasWorld v45',
    "  // V4.1 BOSS 弱点靶心 / 前摇读条 / 狂暴环 / 击破特效\n  drawBossExtrasWorld();",
    "  // V4.1 BOSS 弱点靶心 / 前摇读条 / 狂暴环 / 击破特效\n  if(G && G.v45){ try{ v45DrawBossExtras(); v45DrawWorld(left, right, top, bottom); }catch(err){} }\n  else drawBossExtrasWorld();")

rep_exact('bossFalling glyph draw',
    "      ctx.lineWidth = 5; ctx.strokeStyle = '#141414'; ctx.strokeText('周一', 0, 2);\n      ctx.fillText('周一', 0, 2);",
    "      const bfg = bf.v45Glyph || bf.glyph || '周一';\n      ctx.lineWidth = 5; ctx.strokeStyle = '#141414'; ctx.strokeText(bfg, 0, 2);\n      ctx.fillText(bfg, 0, 2);")

# 13) drawHUD redirect
rep_exact('drawHUD v45 redirect',
    "function drawHUD(){\n  const p = G.player;",
    "function drawHUD(){\n  if(G && G.v45 && typeof v45DrawHUD === 'function'){ v45DrawHUD(); return; }\n  const p = G.player;")

# 14) drawMenu v45 map + story entry + subBtns shift
rep_exact('drawMenu v45 map branch',
    "function drawMenu(){\n  drawMenuBg();\n  if(menuPage === 'main') drawMenuMain();",
    "function drawMenu(){\n  drawMenuBg();\n  if(menuPage === 'v45map'){\n    try{ v45DrawMenuPage(); }catch(err){ console.error('[v45 map draw]', err); }\n    drawMenuToast();\n    ctx.textAlign = 'right'; ctx.fillStyle = '#999'; ctx.font = '600 12px ' + FONT; ctx.textBaseline = 'middle';\n    ctx.fillText('M 静音 · 当前' + (muted ? '已静音' : '有声'), W - 16, H - 14);\n    return;\n  }\n  if(menuPage === 'main'){ drawMenuMain(); try{ v45DrawStoryEntry(); }catch(err){ console.error('[v45 story entry]', err); } }")

rep_exact('subBtns shifted for story entry',
    "  const totalW = w*cols + gap*(cols-1), sx = W/2 - totalW/2, top = mb.y + mb.h + 14;",
    "  const totalW = w*cols + gap*(cols-1), sx = W/2 - totalW/2, top = mb.y + mb.h + (W < 520 ? 50 : 58);")

# 15) drawAll v45 branches
rep_exact('drawAll v45 overlay/pause/result',
    "  drawTutorialOverlay();\n  drawGemHintOverlay();\n  if(MODE === 'levelup') drawLevelUp();\n  else if(MODE === 'paused') drawPaused();\n  else if(MODE === 'richshop') drawRichShop();\n  else if(MODE === 'revive') drawRevivePage();\n  else if(MODE === 'over') drawEndScreen(false);\n  else if(MODE === 'win') drawEndScreen(true);",
    "  drawTutorialOverlay();\n  drawGemHintOverlay();\n  if(MODE === 'v45overlay' && G && G.v45){ try{ v45DrawOverlay(); }catch(err){ console.error('[v45 overlay]', err); } }\n  else if(MODE === 'levelup') drawLevelUp();\n  else if(MODE === 'paused'){ if(G && G.v45){ try{ v45DrawPause(); }catch(err){} } else drawPaused(); }\n  else if(MODE === 'richshop') drawRichShop();\n  else if(MODE === 'revive') drawRevivePage();\n  else if(MODE === 'over'){ if(G && G.v45){ try{ v45DrawResult(); }catch(err){ console.error('[v45 result]', err); } } else drawEndScreen(false); }\n  else if(MODE === 'win'){ if(G && G.v45){ try{ v45DrawResult(); }catch(err){ console.error('[v45 result]', err); } } else drawEndScreen(true); }")

# 16) capture pointer hook
rep_exact('capture pointer hook',
    "  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;\n  try{ initAudio(); }catch(err){}\n  const stop = ()=>{ e.stopImmediatePropagation(); e.preventDefault(); };",
    "  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;\n  try{ initAudio(); }catch(err){}\n  if(typeof v4616CapturePointer === 'function'){\n    try{ if(v4616CapturePointer(p, e)){ e.stopImmediatePropagation(); e.preventDefault(); return; } }catch(err){ console.error('[v4616 capture pointer]', err); }\n  }\n  if(typeof v45CapturePointer === 'function'){\n    try{ if(v45CapturePointer(p, e)){ e.stopImmediatePropagation(); e.preventDefault(); return; } }catch(err){ console.error('[v45 capture pointer]', err); }\n  }\n  const stop = ()=>{ e.stopImmediatePropagation(); e.preventDefault(); };")

# 17) capture key hook
rep_exact('capture key hook',
    "  const k = e.key.toLowerCase();\n  const stop = ()=>{ e.stopImmediatePropagation(); e.preventDefault(); };\n  if(MODE === 'playing' && G && G.gemHint && G.gemHint.modal){\n    if(k === 'enter' || k === ' ' || k === 'escape') dismissGemModal();\n    stop(); return;\n  }\n  if(!SPLASH.done){",
    "  const k = e.key.toLowerCase();\n  const stop = ()=>{ e.stopImmediatePropagation(); e.preventDefault(); };\n  if(MODE === 'playing' && G && G.gemHint && G.gemHint.modal){\n    if(k === 'enter' || k === ' ' || k === 'escape') dismissGemModal();\n    stop(); return;\n  }\n  if(typeof v4616CaptureKey === 'function'){\n    try{ if(v4616CaptureKey(e, k)){ e.stopImmediatePropagation(); e.preventDefault(); return; } }catch(err){ console.error('[v4616 capture key]', err); }\n  }\n  if(typeof v45CaptureKey === 'function'){\n    try{ if(v45CaptureKey(e, k)){ e.stopImmediatePropagation(); e.preventDefault(); return; } }catch(err){ console.error('[v45 capture key]', err); }\n  }\n  if(!SPLASH.done){")

# ==================== V4.6.12 经典模式加长：基线兼容补丁（全部通过 v46Classic* 运行时判断隔离其他模式） ====================
rep_exact('classic desc v4612',
    "{ id:'normal',  name:'正常上班', glyph:'班', color:'#FFD23F', desc:'经典模式：150 秒迎战 BOSS「周一」，干掉他就算通关。' },",
    "{ id:'normal',  name:'正常上班', glyph:'班', color:'#FFD23F', desc:'经典模式：6 大阶段 270 秒迎战终极 BOSS「终极周一 · 最后的加班」，干掉他就算通关。' },")
rep_exact('v4612 spawn accumulator',
    "  G.spawnAcc += dt * spawnRate * spawnMul * (AUTO_LOW ? 0.78 : 1) * (AUTO_LOW2 ? 0.7 : 1);",
    "  G.spawnAcc += dt * spawnRate * spawnMul * (AUTO_LOW ? 0.78 : 1) * (AUTO_LOW2 ? 0.7 : 1) * (typeof v46ClassicSpawnMul === 'function' ? v46ClassicSpawnMul() : 1);")
rep_exact('v4612 spawn loop cap',
    "  while(G.spawnAcc >= 1){\n    G.spawnAcc -= 1;\n    if(G.enemies.length < dynCap + 20){ const q = ringPos(); spawnEnemy(pickType(), q.x, q.y); }\n  }",
    "  const v46cBlock = (typeof v46ClassicBlockNormalSpawn === 'function' && v46ClassicBlockNormalSpawn());\n  const v46cCap = (typeof v46ClassicNormalCap === 'function') ? v46ClassicNormalCap() : 999999;\n  if(v46cBlock) G.spawnAcc = Math.min(G.spawnAcc, 1);\n  while(!v46cBlock && G.spawnAcc >= 1){\n    G.spawnAcc -= 1;\n    if(G.enemies.length < Math.min(dynCap + 20, v46cCap)){ const q = ringPos(); spawnEnemy(pickType(), q.x, q.y); }\n  }")
rep_exact('v4612 skip legacy EVENTS in classic',
    "  for(const ev of EVENTS){ if(!G.fired[ev.key] && G.t >= ev.t){ G.fired[ev.key] = true; ev.fn(); } }",
    "  if(!(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())) for(const ev of EVENTS){ if(!G.fired[ev.key] && G.t >= ev.t){ G.fired[ev.key] = true; ev.fn(); } }")
rep_exact('v4612 skip legacy 145s boss warn logic',
    "  if(G.t >= BALANCE.bossWarnAt && G.t < 150 && !G.fired['boss'] && !G.fired['bossWarn']){",
    "  if(G.t >= BALANCE.bossWarnAt && G.t < 150 && !G.fired['boss'] && !G.fired['bossWarn'] && !(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())){")
rep_exact('v4612 boss P2 summon classic 3卷+2催',
    "      for(let i = 0; i < 3; i++){ const a = Math.random() * 6.283; spawnEnemy('韭', b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 90); }\n      for(let i = 0; i < 2; i++){ const a = Math.random() * 6.283; spawnEnemy('卷', b.x + Math.cos(a) * 110, b.y + Math.sin(a) * 110); }",
    "      const v46c2 = (typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b));\n      for(let i = 0; i < 3; i++){ const a = Math.random() * 6.283; spawnEnemy(v46c2 ? '卷' : '韭', b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 90); }\n      for(let i = 0; i < 2; i++){ const a = Math.random() * 6.283; spawnEnemy(v46c2 ? '催' : '卷', b.x + Math.cos(a) * 110, b.y + Math.sin(a) * 110); }")

# 以下补丁在基线中出现多处（旧预警绘制 2 处、下一波文案 3 处），逐处校验后统一追加经典模式隔离条件
_old_warn_draw = "if(MODE === 'playing' && !G.fired['boss'] && G.t >= BALANCE.bossWarnAt && G.t < 150){"
_new_warn_draw = "if(MODE === 'playing' && !G.fired['boss'] && G.t >= BALANCE.bossWarnAt && G.t < 150 && !(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())){"
_nw = html.count(_old_warn_draw)
if _nw != 2:
    raise SystemExit('PATCH v4612 legacy boss warn draw: expected 2 occurrences, got %d' % _nw)
html = html.replace(_old_warn_draw, _new_warn_draw)
print('patched: v4612 legacy boss warn draw x2')

_old_nextev = "for(const ev of EVENTS){ if(!G.fired[ev.key]){ nextEv = ev; break; } }"
_new_nextev = "if(!(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())) for(const ev of EVENTS){ if(!G.fired[ev.key]){ nextEv = ev; break; } }"
_ne = html.count(_old_nextev)
if _ne != 3:
    raise SystemExit('PATCH v4612 legacy nextEv hud: expected 3 occurrences, got %d' % _ne)
html = html.replace(_old_nextev, _new_nextev)
print('patched: v4612 legacy nextEv hud x3')

# ==================== V4.6.12 P1 体验增强：基线补丁（成就 / 每日任务 / 阶段宝箱 / 结算战绩卡） ====================
rep_exact('v4612 P1-10 classic achievements',
    "  { id:'codex_master',   name:'图鉴大师',   glyph:'鉴', color:'#A855F7', desc:'收集全部 4 把进化武器',       reward:100 },\n];",
    "  { id:'codex_master',   name:'图鉴大师',   glyph:'鉴', color:'#A855F7', desc:'收集全部 4 把进化武器',       reward:100 },\n  { id:'classic_clear',  name:'经典通关',   glyph:'经', color:'#FFD23F', desc:'击败终极周一，完成 270 秒经典模式', reward:150 },\n  { id:'classic_iron',   name:'铁人下班',   glyph:'铁', color:'#4D96FF', desc:'经典模式不使用复活通关',          reward:200 },\n  { id:'classic_s',      name:'摸鱼之神',   glyph:'神', color:'#A855F7', desc:'经典模式通关评价达到 S 级',       reward:200 },\n];")
rep_exact('v4612 P1-08 daily classic tasks',
    "  { id:'runs',    key:'runs',        glyph:'局', color:'#4D96FF', text:'完成 2 局游戏',             target:2,   reward:60 },\n];",
    "  { id:'runs',    key:'runs',        glyph:'局', color:'#4D96FF', text:'完成 2 局游戏',             target:2,   reward:60 },\n  { id:'classic_run',    key:'classicRun',    glyph:'经', color:'#FFD23F', text:'经典模式完成 1 局（满 60 秒）', target:1, reward:80 },\n  { id:'classic_stage4', key:'classicStage4', glyph:'阶', color:'#FF9F1C', text:'经典模式到达第 4 阶段（145 秒）', target:1, reward:70 },\n  { id:'classic_boss',   key:'classicBoss',   glyph:'终', color:'#FF3B30', text:'经典模式迎战终极周一',       target:1, reward:100 },\n];")
rep_exact('v4612 P1-08 dailyGet one classic slot',
    "    s = s >>> 0; const idxs = [];\n    while(idxs.length < 3){ s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const i = s % DAILY_POOL.length; if(!idxs.includes(i)) idxs.push(i); }\n    PROF.daily = { date, tasks: idxs.map(i => ({ id: DAILY_POOL[i].id, prog: 0, done: false })) };",
    "    s = s >>> 0; const idxs = [];\n    const v46cPool = []; for(let k = 0; k < DAILY_POOL.length; k++){ if(DAILY_POOL[k] && DAILY_POOL[k].id.indexOf('classic_') === 0) v46cPool.push(k); }\n    if(v46cPool.length) idxs.push(v46cPool[s % v46cPool.length]);\n    let v46cGuard = 0;\n    while(idxs.length < 3 && v46cGuard++ < 200){ s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const i = s % DAILY_POOL.length; if(DAILY_POOL[i] && DAILY_POOL[i].id.indexOf('classic_') === 0) continue; if(!idxs.includes(i)) idxs.push(i); }\n    PROF.daily = { date, tasks: idxs.map(i => ({ id: DAILY_POOL[i].id, prog: 0, done: false })) };")
rep_exact('v4612 P1-08 daily footer',
    "ctx.fillText('任务进度在所有模式里累计 · 每天 0 点自动换一批 · 奖励直接进商店金币', W/2, H - 32);",
    "ctx.fillText('含 1 个经典模式专属任务 · 每天 0 点刷新 3 个任务 · 奖励直接进商店金币', W/2, H - 32);")
rep_exact('v4612 P1-01 stage chest visual',
    "    ctx.fillStyle = col; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';\n    rr(-20, -14, 40, 30, 6); ctx.fill(); ctx.stroke();\n    ctx.fillStyle = '#FFE066'; ctx.fillRect(-20, -3, 40, 5);\n    ctx.fillStyle = '#141414'; rr(-5, -6, 10, 12, 2); ctx.fill();\n    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';\n    ctx.fillText(c.type === 'legend' ? '传' : (c.type === 'rare' ? '稀' : '宝'), 0, 9);",
    "    if(c.v46ClassicStage){\n      // P1-01 阶段宝箱专属视觉：鎏金宝箱 + 旋转光芒 + 专属「阶」字徽章与「阶段宝箱」标签\n      const v46p = 0.5 + 0.5 * Math.sin(G.clock * 6 + c.x);\n      ctx.save(); ctx.rotate(G.clock * 0.8);\n      ctx.strokeStyle = 'rgba(255,210,63,' + (0.32 + 0.34 * v46p).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.lineCap = 'round';\n      for(let k = 0; k < 8; k++){ const a = k / 8 * 6.283; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); ctx.stroke(); }\n      ctx.restore();\n      ctx.strokeStyle = '#FFD23F'; ctx.globalAlpha = 0.45 + 0.35 * v46p; ctx.lineWidth = 4;\n      ctx.beginPath(); ctx.arc(0, 0, 28 + v46p * 4, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1;\n      const v46g = ctx.createLinearGradient(0, -16, 0, 17); v46g.addColorStop(0, '#FFE066'); v46g.addColorStop(0.5, '#FFB23F'); v46g.addColorStop(1, '#D97706');\n      ctx.fillStyle = v46g; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3.8; ctx.lineJoin = 'round'; rr(-23, -16, 46, 33, 8); ctx.fill(); ctx.stroke();\n      ctx.fillStyle = '#7C2D12'; rr(-23, -4, 46, 6, 2); ctx.fill();\n      ctx.fillStyle = '#FFFBEB'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.5; rr(-6, -7, 12, 14, 3); ctx.fill(); ctx.stroke();\n      ctx.fillStyle = '#FF3B30'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('阶', 0, 9);\n      ctx.fillStyle = '#FFE066'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -20, 4.4, 0, 6.283); ctx.fill(); ctx.stroke();\n      ctx.fillStyle = '#FFE066'; ctx.font = '900 9.5px ' + FONT; ctx.lineWidth = 3; ctx.strokeStyle = '#141414'; ctx.strokeText('阶段宝箱', 0, 28); ctx.fillText('阶段宝箱', 0, 28);\n      ctx.restore(); continue;\n    }\n    ctx.fillStyle = col; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';\n    rr(-20, -14, 40, 30, 6); ctx.fill(); ctx.stroke();\n    ctx.fillStyle = '#FFE066'; ctx.fillRect(-20, -3, 40, 5);\n    ctx.fillStyle = '#141414'; rr(-5, -6, 10, 12, 2); ctx.fill();\n    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';\n    ctx.fillText(c.type === 'legend' ? '传' : (c.type === 'rare' ? '稀' : '宝'), 0, 9);")
rep_exact('v4612 P1-04/05 settlement fields',
    "    ['最终奖励', 'G' + (G.banked || 0)],\n  ];",
    "    ['最终奖励', 'G' + (G.banked || 0)],\n  ];\n  if(typeof v46ClassicEndFields === 'function'){ try{ const v46xFields = v46ClassicEndFields(win); if(v46xFields && v46xFields.length) fields.push.apply(fields, v46xFields); }catch(e){} }")
rep_exact('v4612 P1-04/05 settlement rating line',
    "  ctx.fillText('评价：' + runRank(win), W/2, py + 30);",
    "  const v46RankTxt = (typeof v46ClassicEndRatingLine === 'function') ? (v46ClassicEndRatingLine(win) || ('评价：' + runRank(win))) : ('评价：' + runRank(win));\n  ctx.fillText(v46RankTxt, W/2, py + 30, pw - 28);")

# ---------- V4.6.12 P1：实际生效的 V4.2 结算页（drawEndScreen = function）与战绩海报接入 ----------
rep_exact('v4612 P1-05 endTabRects classic card height',
    "  const bodyH = narrow ? (END_TAB === 'summary' ? 104 : 214) : (END_TAB === 'summary' ? 138 : 128);",
    "  let v46EndCardN = 0;\n  if(END_TAB === 'summary' && typeof v46ClassicEndFields === 'function'){ try{ const _v46ef = v46ClassicEndFields(MODE === 'win'); v46EndCardN = (_v46ef && _v46ef.length) ? 1 : 0; }catch(e){} }\n  const bodyH = narrow ? (END_TAB === 'summary' ? 104 + v46EndCardN * 28 : 214) : (END_TAB === 'summary' ? 138 + v46EndCardN * 28 : 128);")
rep_exact('v4612 P1-05 active end rank vars',
    "  const fsRank = Math.round(Math.min(22, W * 0.043)), narrowTop = W < 620;\n  const tags = [];",
    "  const fsRank = Math.round(Math.min(22, W * 0.043)), narrowTop = W < 620;\n  const v46EndRankLine = (typeof v46ClassicEndRatingLine === 'function') ? (v46ClassicEndRatingLine(win) || '') : '';\n  const v46EndRankTxt = v46EndRankLine || ('评价：' + runRank(win));\n  const v46EndFieldsList = (typeof v46ClassicEndFields === 'function') ? (v46ClassicEndFields(win) || []) : [];\n  const tags = [];")
rep_exact('v4612 P1-05 suppress legacy praise tag in classic',
    "  if(win && !G.usedSave) tags.push('★ 完美打工人 ★');",
    "  if(win && !G.usedSave && !v46EndRankLine) tags.push('★ 完美打工人 ★');")
rep_exact('v4612 P1-04/05 active end rating narrow',
    "    uiCenterText(win ? '评价：' + runRank(true) : '评价：' + runRank(false), px + 16, py + 24, pw - 32, 900, fsRank, UI.GOLD, 'left');",
    "    uiCenterText(v46EndRankTxt, px + 16, py + 24, pw - 32, 900, fsRank, UI.GOLD, 'left');")
rep_exact('v4612 P1-04/05 active end rating wide',
    "    uiCenterText(win ? '评价：' + runRank(true) : '评价：' + runRank(false), px + 18, yy + 10, pw - 220, 900, fsRank, UI.GOLD, 'left');",
    "    uiCenterText(v46EndRankTxt, px + 18, yy + 10, pw - 220, 900, fsRank, UI.GOLD, 'left');")
rep_exact('v4612 P1-05 active summary classic card',
    "    if(G.achRun && G.achRun.length && yy + 18 < py + ph - 12){\n      uiCenterText('本局达成成就：' + G.achRun.slice(0, 4).map(id => { const a = achDef(id); return a ? a.name : ''; }).join('、'), px + 18, yy + 8, pw - 36, 600, Math.min(10.5, W * 0.026), UI.SUB, 'left');\n    }\n  } else {",
    "    if(G.achRun && G.achRun.length && yy + 18 < py + ph - 12){\n      uiCenterText('本局达成成就：' + G.achRun.slice(0, 4).map(id => { const a = achDef(id); return a ? a.name : ''; }).join('、'), px + 18, yy + 8, pw - 36, 600, Math.min(10.5, W * 0.026), UI.SUB, 'left');\n    }\n    if(v46EndFieldsList.length && yy + 46 <= py + ph - 6){\n      const v46CardY = yy + 22;\n      uiPanel(px + 14, v46CardY, pw - 28, 24, 8, { fill: 'rgba(255,201,74,0.12)', stroke: 'rgba(255,201,74,0.5)', noShadow: true });\n      uiCenterText('经典战绩卡', px + 24, v46CardY + 11, 78, 900, Math.min(10.5, W * 0.026), UI.GOLD, 'left');\n      const v46CardTxt = v46EndFieldsList.map(function(f){ return f[0] + ' ' + f[1]; }).join('  ·  ');\n      uiCenterText(v46CardTxt, px + 100, v46CardY + 11, pw - 122, 800, Math.min(11.5, W * 0.029), UI.TEXT, 'left');\n    }\n  } else {")
rep_exact('v4612 P1-04/05 active detail classic fields',
    "    const fields = [['存活时间', fmtTime(G.t)], ['总击杀', String(G.kills)], ['最高连杀', String(G.maxCombo)], ['造成总伤害', fmtNum(Math.round(G.dmgDone || 0)) + '（DPS ' + dpsV + '）'], ['伤害构成', dmgParts], ['收集金币', 'G' + G.gold], ['击败精英', String(G.elitesKilled || 0)], ['使用武器', (G.usedWeapons && G.usedWeapons.length) ? G.usedWeapons.map(id => WEAPONS[id].name).join('、') : '—'], ['进化武器', evolved.length ? evolved.join('、') : '无'], ['技能 / 承伤', (G.skillCasts || 0) + ' 次 / ' + fmtNum(Math.round(G.dmgTaken || 0))]];",
    "    const fields = [['存活时间', fmtTime(G.t)], ['总击杀', String(G.kills)], ['最高连杀', String(G.maxCombo)], ['造成总伤害', fmtNum(Math.round(G.dmgDone || 0)) + '（DPS ' + dpsV + '）'], ['伤害构成', dmgParts], ['收集金币', 'G' + G.gold], ['击败精英', String(G.elitesKilled || 0)], ['使用武器', (G.usedWeapons && G.usedWeapons.length) ? G.usedWeapons.map(id => WEAPONS[id].name).join('、') : '—'], ['进化武器', evolved.length ? evolved.join('、') : '无'], ['技能 / 承伤', (G.skillCasts || 0) + ' 次 / ' + fmtNum(Math.round(G.dmgTaken || 0))]];\n    if(v46EndFieldsList.length) fields.unshift.apply(fields, v46EndFieldsList);")
rep_exact('v4612 P1-05 poster classic grade var',
    "  const win = MODE === 'win';\n  const cid = G.charId || (G.char && G.char.id) || 'worker', sk = skinOf(cid), ch = charDef(cid), md = modeDef(G.modeId || 'normal');",
    "  const win = MODE === 'win';\n  const v46PosterGrade = (win && G && G.classicRating && G.classicRating.grade) ? (G.classicRating.grade + ' · ' + G.classicRating.label) : runRank(win);\n  const cid = G.charId || (G.char && G.char.id) || 'worker', sk = skinOf(cid), ch = charDef(cid), md = modeDef(G.modeId || 'normal');")
rep_exact('v4612 P1-05 poster classic subtitle',
    " + ' · 角色 ' + ch.name + ' · 皮肤 ' + sk.name + ' · 评级 ' + runRank(win);",
    " + ' · 角色 ' + ch.name + ' · 皮肤 ' + sk.name + ' · 评级 ' + v46PosterGrade;")
rep_exact('v4612 P1-05 poster classic card',
    "    ['通关评级', runRank(win), '#FFC94A'],",
    "    ['通关评级', v46PosterGrade, '#FFC94A'],")
rep_exact('v4612 P1-10 achievements 14-row footer clearance',
    "  const cols = W >= 820 ? 2 : 1, top = 92, bottom = H - 20, gap = 8, rows = Math.ceil(ACHS.length / cols);",
    "  const cols = W >= 820 ? 2 : 1, top = 92, bottom = H - (cols === 1 ? 34 : 20), gap = 8, rows = Math.ceil(ACHS.length / cols);")
rep_exact('v4612 P1-05 classic card drawn flag',
    "  if(END_TAB === 'summary'){\n    // 核心数据 4 宫格",
    "  let v46ClassicCardDrawn = false;\n  if(END_TAB === 'summary'){\n    // 核心数据 4 宫格")
rep_exact('v4612 P1-05 classic card set flag',
    "    if(v46EndFieldsList.length && yy + 46 <= py + ph - 6){\n      const v46CardY = yy + 22;",
    "    if(v46EndFieldsList.length && yy + 46 <= py + ph - 6){\n      v46ClassicCardDrawn = true;\n      const v46CardY = yy + 22;")
rep_exact('v4612 P1-05 hide end hint when classic card cramped',
    "  if(!(('ontouchstart' in window) || W < 700) && (W >= 540 || END_TAB === 'summary')) uiCenterText('Tab 切换核心 / 详细 · R 再来一局 · Esc 返回主菜单', W / 2, py + ph - 18, pw - 30, 600, Math.min(10.5, W * 0.028), 'rgba(255,255,255,0.36)', 'center');",
    "  if(!(('ontouchstart' in window) || W < 700) && (W >= 540 || END_TAB === 'summary') && !(v46ClassicCardDrawn && H < 520)) uiCenterText('Tab 切换核心 / 详细 · R 再来一局 · Esc 返回主菜单', W / 2, py + ph - 18, pw - 30, 600, Math.min(10.5, W * 0.028), 'rgba(255,255,255,0.36)', 'center');")
rep_exact('v4612 P1-10 classic achievements category map',
    "codex_master:'collect', moyu_expert:'challenge', perfect_worker:'challenge', moyu_king:'challenge', overtime_god:'challenge' };",
    "codex_master:'collect', moyu_expert:'challenge', perfect_worker:'challenge', moyu_king:'challenge', overtime_god:'challenge', classic_clear:'challenge', classic_iron:'challenge', classic_s:'challenge' };")
rep_exact('v4612 P1-10 active achRects footer clearance',
    "const list = achList(), cols = W >= 820 ? 2 : 1, gap = 8, top = 106, bottom = H - 18, rows = Math.ceil(list.length / cols);",
    "const list = achList(), cols = W >= 820 ? 2 : 1, gap = 8, top = 106, bottom = H - (cols === 1 ? 32 : 18), rows = Math.ceil(list.length / cols);")
rep_exact('v4612 P1-08 active daily footer',
    "uiCenterText('完成后金币自动到账 · 每日 0 点刷新', W / 2, H - 15, W - 20, 600, 10, UI.MUTED, 'center');",
    "uiCenterText('每日 0 点刷新 3 个任务 · 含 1 个经典专属任务 · 奖励自动到账', W / 2, H - 15, W - 20, 600, 10, UI.MUTED, 'center');")

# V4.6.12：经典模式 Boss 血条名字/阶段名改为新 Boss 设定（其他模式保持旧文案）
rep_exact('v4612 narrow boss title/phase',
    "      let phaseTxt = G.boss.phase === 1 ? '一阶段：不想上班' : (G.boss.phase === 2 ? '二阶段：开会！' : '三阶段：周报呢？');\n      let phaseCol = UI.PINK;",
    "      const v46cBoss = (typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(G.boss));\n      let phaseTxt = v46cBoss ? (G.boss.phase === 1 ? '一阶段：正常上班' : (G.boss.phase === 2 ? '二阶段：董事会开会' : '三阶段：最终清算')) : (G.boss.phase === 1 ? '一阶段：不想上班' : (G.boss.phase === 2 ? '二阶段：开会！' : '三阶段：周报呢？'));\n      let phaseCol = UI.PINK;")
rep_exact('v4612 narrow boss title text',
    "      uiCenterText('BOSS 周一', bx + 12, by + 13, 100, 900, narrow ? 12 : 13, '#FFE27A', 'left');\n      uiCenterText(phaseTxt, bx + bw - 12, by + 13, 130, 800, narrow ? 10.5 : 11.5, phaseCol, 'right');",
    "      uiCenterText(v46cBoss ? '终极周一 · 最后的加班' : 'BOSS 周一', bx + 12, by + 13, v46cBoss ? 178 : 100, 900, narrow ? 12 : 13, '#FFE27A', 'left');\n      uiCenterText(phaseTxt, bx + bw - (v46cBoss ? 48 : 12), by + 13, v46cBoss ? 150 : 130, 800, narrow ? 10.5 : 11.5, phaseCol, 'right');")
rep_exact('v4612 wide boss title/phase',
    "      const phaseTxt = G.boss.phase === 1 ? '一阶段：不想上班' : (G.boss.phase === 2 ? '二阶段：开会！' : '三阶段：周报呢？');\n      uiCenterText('BOSS 周一', bx + 14, by + 13, 100, 900, 13, '#FFE27A', 'left');\n      uiCenterText(phaseTxt, bx + bw - 14, by + 13, 150, 800, 11.5, UI.PINK, 'right');",
    "      const v46cBoss = (typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(G.boss));\n      const phaseTxt = v46cBoss ? (G.boss.phase === 1 ? '一阶段：正常上班' : (G.boss.phase === 2 ? '二阶段：董事会开会' : '三阶段：最终清算')) : (G.boss.phase === 1 ? '一阶段：不想上班' : (G.boss.phase === 2 ? '二阶段：开会！' : '三阶段：周报呢？'));\n      uiCenterText(v46cBoss ? '终极周一 · 最后的加班' : 'BOSS 周一', bx + 14, by + 13, v46cBoss ? 190 : 100, 900, 13, '#FFE27A', 'left');\n      uiCenterText(phaseTxt, bx + bw - (v46cBoss ? 50 : 14), by + 13, v46cBoss ? 160 : 150, 800, 11.5, v46cBoss ? '#FF8DA1' : UI.PINK, 'right');")
rep_exact('v4612 narrow phase banner title',
    "      uiCenterText(bp.phase === 2 ? '第二阶段：开会！！' : '第三阶段：周报呢？！！！', bx + 14, by + 13, bw - 28, 900, narrow ? 13 : 14.5, '#FFE27A', 'left');",
    "      const v46cBanner = (typeof v46ClassicEnabled === 'function' && v46ClassicEnabled());\n      uiCenterText(v46cBanner ? (bp.phase === 2 ? '第二阶段：董事会开会！！' : '第三阶段：最终清算！！') : (bp.phase === 2 ? '第二阶段：开会！！' : '第三阶段：周报呢？！！！'), bx + 14, by + 13, bw - 28, 900, narrow ? 13 : 14.5, '#FFE27A', 'left');")
rep_exact('v4612 narrow phase banner sub',
    "      uiCenterText(bp.phase === 2 ? '新增：环形 AOE · 4 连点名圈 · 五连文件夹' : '新增：追踪周报 · 双侧精英催命 · 周一狂暴加速', bx + 14, by + 30, bw - 28, 700, narrow ? 9.5 : 11, UI.SUB, 'left');",
    "      uiCenterText(v46cBanner ? (bp.phase === 2 ? '阶段切换：清弹幕 · 3 连董事会点名 · 3 卷王 + 2 催促怪' : '新增：1.4s 蓄力「年终清算」9 发弹幕 · 狂暴 12 秒后疲劳 4 秒') : (bp.phase === 2 ? '新增：环形 AOE · 4 连点名圈 · 五连文件夹' : '新增：追踪周报 · 双侧精英催命 · 周一狂暴加速'), bx + 14, by + 30, bw - 28, 700, narrow ? 9.5 : 11, UI.SUB, 'left');")
rep_exact('v4612 wide phase banner title',
    "      uiCenterText(bp.phase === 2 ? '第二阶段：开会！！' : '第三阶段：周报呢？！！！', bx + 14, by + 13, bw - 28, 900, 14.5, '#FFE27A', 'left');\n      uiCenterText(bp.phase === 2 ? '新增：环形 AOE · 4 连点名圈 · 五连文件夹' : '新增：追踪周报 · 双侧精英催命 · 周一狂暴加速', bx + 14, by + 30, bw - 28, 700, 11, UI.SUB, 'left');",
    "      const v46cBanner = (typeof v46ClassicEnabled === 'function' && v46ClassicEnabled());\n      uiCenterText(v46cBanner ? (bp.phase === 2 ? '第二阶段：董事会开会！！' : '第三阶段：最终清算！！') : (bp.phase === 2 ? '第二阶段：开会！！' : '第三阶段：周报呢？！！！'), bx + 14, by + 13, bw - 28, 900, 14.5, '#FFE27A', 'left');\n      uiCenterText(v46cBanner ? (bp.phase === 2 ? '阶段切换：清弹幕 · 3 连董事会点名 · 3 卷王 + 2 催促怪' : '新增：1.4s 蓄力「年终清算」9 发弹幕 · 狂暴 12 秒后疲劳 4 秒') : (bp.phase === 2 ? '新增：环形 AOE · 4 连点名圈 · 五连文件夹' : '新增：追踪周报 · 双侧精英催命 · 周一狂暴加速'), bx + 14, by + 30, bw - 28, 700, 11, UI.SUB, 'left');")
# 经典模式切换阶段时基线 G.centers 大字也改成新阶段名（其他模式不变）
rep_exact('v4612 bossPhase P2 center text',
    "    G.centers.push({ txt:'第二阶段：开会！！', life:1.7, dur:1.7 });",
    "    G.centers.push({ txt: (typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b)) ? '第二阶段：董事会开会！！' : '第二阶段：开会！！', life:1.7, dur:1.7 });")
rep_exact('v4612 bossPhase P3 center text',
    "    G.centers.push({ txt:'第三阶段：周报呢？！！！', life:1.8, dur:1.8 });\n    banner('⚠️ 周一狂暴了！！');",
    "    G.centers.push({ txt: (typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b)) ? '第三阶段：最终清算！！' : '第三阶段：周报呢？！！！', life:1.8, dur:1.8 });\n    if(typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b)){ try{ v46Center('⚠️ 终极周一狂暴了！！','#FF3B30',1.6,22); }catch(e){} } else banner('⚠️ 周一狂暴了！！');")
# 经典 Boss 战期间，基线黄色横幅位于 H*0.22 会盖住 Boss 血条：改用不会遮挡血条的 v46Center 大字
rep_exact('v4612 boss fatigue banner non-overlap',
    "    banner('周一累瘫了！弱点暴露 4 秒，集火输出！');",
    "    if(typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b)){ try{ v46Center('周一累瘫了！弱点暴露 4 秒，集火输出！','#FFD23F',1.6,20); }catch(e){} } else banner('周一累瘫了！弱点暴露 4 秒，集火输出！');")
rep_exact('v4612 boss summon banner non-overlap',
    "        banner('周报呢？！精英来催了！');",
    "        if(typeof v46ClassicBossActive === 'function' && v46ClassicBossActive(b)){ try{ v46Center('周报呢？！精英来催了！','#FFD23F',1.5,20); }catch(e){} } else banner('周报呢？！精英来催了！');")

# V4.6.12：多条居中大字同时存活时垂直错开，避免同类预警/阶段文案互相叠字看不清
rep_exact('v4612 center text stack',
    "  for(const c of G.centers){\n    const k = c.life / c.dur;\n    ctx.save();\n    ctx.globalAlpha = Math.min(1, c.life * 3);\n    ctx.translate(W/2, H * 0.34); ctx.scale(1 + (1 - k) * 0.3, 1 + (1 - k) * 0.3);",
    "  let v46CenterSlot = 0;\n  for(const c of G.centers){\n    const k = c.life / c.dur;\n    const v46slot = Math.min(2, v46CenterSlot++);\n    ctx.save();\n    ctx.globalAlpha = Math.min(1, c.life * 3);\n    ctx.translate(W/2, H * 0.34 + v46slot * (W < 620 ? 36 : 30)); ctx.scale(1 + (1 - k) * 0.3, 1 + (1 - k) * 0.3);")

# V4.6.12：HUD 层的里程碑大字（实际战斗绘制路径）同样按条数错开，避免两条 ⚠ 预警叠在一起
rep_exact('v4612 hud center text stack',
    "  for(const c of G.centers){\n    const k = c.life / c.dur, fs = Math.min(c.size || 50, W * 0.085);\n    ctx.save(); ctx.globalAlpha = Math.min(1, c.life * 3);\n    ctx.translate(W / 2, H * 0.34); ctx.scale(1 + (1 - k) * 0.28, 1 + (1 - k) * 0.28); ctx.rotate(-0.02);",
    "  let v46CenterSlotH = 0;\n  for(const c of G.centers){\n    const k = c.life / c.dur, fs = Math.min(c.size || 50, W * 0.085);\n    const v46slotH = Math.min(2, v46CenterSlotH++);\n    ctx.save(); ctx.globalAlpha = Math.min(1, c.life * 3);\n    ctx.translate(W / 2, H * 0.34 + v46slotH * (W < 620 ? 34 : 30)); ctx.scale(1 + (1 - k) * 0.28, 1 + (1 - k) * 0.28); ctx.rotate(-0.02);")

# ==================== V4.6.13 试玩反馈专项（P0 弹窗/性能/HUD + P1 节奏/反馈/文案 + P2 打磨） ====================
# P0-1：选卡/命运卡/复活弹窗期间，浏览器 blur/切后台不再把 MODE 切成 paused 叠出暂停层
rep_exact('v4613 visibility pause guard',
    "  if(document.hidden && MODE === 'playing' && G && !(G.gemHint && G.gemHint.modal)){ G.pausedByBlur = true; MODE = 'paused'; }",
    "  if(document.hidden && MODE === 'playing' && G && !(G.gemHint && G.gemHint.modal) && !(typeof v4613BlockingOverlay === 'function' && v4613BlockingOverlay())){ G.pausedByBlur = true; MODE = 'paused'; }")
rep_exact('v4613 blur pause guard',
    "window.addEventListener('blur', ()=>{ if(MODE === 'playing' && G && !(G.gemHint && G.gemHint.modal)){ G.pausedByBlur = true; MODE = 'paused'; } });",
    "window.addEventListener('blur', ()=>{ if(MODE === 'playing' && G && !(G.gemHint && G.gemHint.modal) && !(typeof v4613BlockingOverlay === 'function' && v4613BlockingOverlay())){ G.pausedByBlur = true; MODE = 'paused'; } });")

# P0-3：HUD 安全区
# 窄屏击杀/连杀挪到暂停按钮左侧，不再被暂停按钮压住
rep_exact('v4613 narrow kills/combo right of pause',
    "    if(narrow){\n      uiCenterText('击杀 ' + G.kills, W - 12, 64, 150, 800, 11.5, UI.TEXT, 'right', 'rgba(10,8,20,0.6)', 3);\n      uiCenterText('最高连杀 ' + G.maxCombo, W - 12, 80, 150, 600, 9.5, UI.MUTED, 'right', 'rgba(10,8,20,0.55)', 2);\n    } else {",
    "    if(narrow){\n      uiCenterText('击杀 ' + G.kills, pb.x - 8, pb.cy - 7, 100, 800, 11.5, UI.TEXT, 'right', 'rgba(10,8,20,0.6)', 3);\n      uiCenterText('最高连杀 ' + G.maxCombo, pb.x - 8, pb.cy + 8, 100, 600, 9, UI.MUTED, 'right', 'rgba(10,8,20,0.55)', 2);\n    } else {")
rep_exact('v4613 narrow comboY clears stage strip',
    "const comboY = narrow ? 100 : 72;",
    "const comboY = narrow ? 66 : 72;")
rep_exact('v4613 classic center stats hidden',
    "    } else if(!G.boss){\n      uiCenterText('击杀 ' + G.kills + '  ·  最高连杀 ' + G.maxCombo, W / 2, subY, W - 24, 700, narrow ? 10 : 11, UI.MUTED, 'center');\n    }",
    "    } else if(!G.boss && !(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())){\n      uiCenterText('击杀 ' + G.kills + '  ·  最高连杀 ' + G.maxCombo, W / 2, subY, W - 24, 700, narrow ? 10 : 11, UI.MUTED, 'center');\n    }")
rep_exact('v4613 damage panel safe area + simple mode',
    "    // 伤害统计面板（桌面宽屏）\n    if(W >= 1020){\n      const dx = W - 176, dy = 108, dw = 160, dh = 112;",
    "    // 伤害统计面板（桌面宽屏；简洁模式隐藏，下移避开连杀/暂停区）\n    if(W >= 1020 && !(typeof getSet === 'function' && getSet().simpleMode)){\n      const dx = W - 176, dy = 126, dw = 160, dh = 112;")

# P0-2：后半局性能上限（对象池/同屏数量/自动降级阈值）
rep_exact('v4613 enemy cap',
    "function enemyCap(){ return AUTO_LOW2 ? 150 : (perfLow() ? 200 : 420); }",
    "function enemyCap(){ return AUTO_LOW2 ? 120 : (perfLow() ? 160 : 260); }")
rep_exact('v4613 pushText caps',
    "function pushText(o){ const cap = perfLow() ? 44 : 110; if(G.texts.length >= cap) return;",
    "function pushText(o){ const cap = perfLow() ? 26 : 60; if(G.texts.length >= cap) return;")
rep_exact('v4613 pushPart caps',
    "function pushPart(o){ const cap = AUTO_LOW2 ? 50 : (perfLow() ? 90 : 460); if(G.parts.length >= cap) return;",
    "function pushPart(o){ const cap = AUTO_LOW2 ? 36 : (perfLow() ? 60 : 260); if(G.parts.length >= cap) return;")
rep_exact('v4613 pushRing caps',
    "function pushRing(o){ const cap = AUTO_LOW2 ? 32 : (perfLow() ? 52 : 160); if(G.rings.length >= cap) return;",
    "function pushRing(o){ const cap = AUTO_LOW2 ? 22 : (perfLow() ? 32 : 80); if(G.rings.length >= cap) return;")
rep_exact('v4613 burst cap',
    "  const lf = perfLow(); if(lf) n = Math.max(2, Math.round(n * 0.35));\n  const cap = lf ? 140 : 460;",
    "  const lf = perfLow(); if(lf) n = Math.max(2, Math.round(n * 0.35));\n  const cap = lf ? 90 : 260;")
rep_exact('v4613 auto low thresholds',
    "      if(G._pfN >= 60){\n        const avg = G._pfSum / G._pfN; G._pfAvg = avg; G._pfN = 0; G._pfSum = 0;\n        if(getSet().autoLowFx !== false && !lowFx() && avg > 0.026 && !AUTO_LOW){\n          AUTO_LOW = true; G._autoLowAt = Math.round(G.t);\n          if(G.banners.length < 2) banner('帧率偏低：已自动开启低性能模式');\n          G._low2Streak = 0;\n        } else if(AUTO_LOW && !AUTO_LOW2 && avg > 0.031){\n          G._low2Streak = (G._low2Streak || 0) + 1;\n          if(G._low2Streak >= 2){ AUTO_LOW2 = true; G._autoLow2At = Math.round(G.t); if(G.banners.length < 2) banner('持续卡顿：已开启严格低性能模式'); }\n        } else if(avg <= 0.031){ G._low2Streak = 0; }\n      }",
    "      if(G._pfN >= 90){\n        const avg = G._pfSum / G._pfN; G._pfAvg = avg; G._pfN = 0; G._pfSum = 0;\n        if(getSet().autoLowFx !== false && !lowFx() && avg > 0.030 && !AUTO_LOW){\n          AUTO_LOW = true; G._autoLowAt = Math.round(G.t);\n          if(G.banners.length < 2) banner('帧率偏低：已自动开启低性能模式');\n          G._low2Streak = 0;\n        } else if(AUTO_LOW && !AUTO_LOW2 && avg > 0.038){\n          G._low2Streak = (G._low2Streak || 0) + 1;\n          if(G._low2Streak >= 3){ AUTO_LOW2 = true; G._autoLow2At = Math.round(G.t); if(G.banners.length < 2) banner('持续卡顿：已开启严格低性能模式'); }\n        } else if(avg <= 0.038){ G._low2Streak = 0; }\n      }")

# P2：引导正文中文标点避头 + 跳过按钮改为“主菜单”
rep_exact('v4613 uiWrap punctuation wrap',
    "  const lines = []; let cur = '';\n  for(const ch of String(txt || '')){\n    if(ch === '\\n'){ lines.push(cur); cur = ''; continue; }\n    if(cur && ctx.measureText(cur + ch).width > maxW){ lines.push(cur); cur = ch; } else cur += ch;\n  }",
    "  const lines = []; let cur = '';\n  const v4613NoStart = '，。！？；：、）】》」』”’…,.!?;:)]}%';\n  const v4613NoEnd = '（【《「『“‘([{';\n  for(const ch of String(txt || '')){\n    if(ch === '\\n'){ lines.push(cur); cur = ''; continue; }\n    if(cur && ctx.measureText(cur + ch).width > maxW){\n      if(v4613NoStart.indexOf(ch) >= 0){ cur += ch; lines.push(cur); cur = ''; }\n      else if(cur.length > 1 && v4613NoEnd.indexOf(cur[cur.length - 1]) >= 0){\n        const tail = cur[cur.length - 1]; lines.push(cur.slice(0, -1)); cur = tail + ch;\n      } else { lines.push(cur); cur = ch; }\n    } else cur += ch;\n  }")
rep_exact('v4613 guide skip to main menu label',
    "  uiButton(r.skip, '跳过', 'ghost', 15);",
    "  uiButton(r.skip, '主菜单', 'ghost', 15);")

# P2：主菜单底部说明双资源用途（金币买商店永久强化，积分计入排行榜）
rep_exact('v4613 menu footer currency hint',
    "  uiCenterText(isTouch ? '点大按钮直接开战 · 自定义在下方 · 战斗中按住屏幕拖动' : '空格 / 回车 一键开割 · 自定义在下方 · M 静音 · P 暂停', W / 2, H - 16, W - 24, 600, Math.min(11.5, W * 0.028), 'rgba(255,255,255,0.42)', 'center');",
    "  uiCenterText(isTouch ? '金币 G 买商店永久强化 · 积分计入排行榜 · 点大按钮直接开战' : '金币 G 买商店永久强化 · 积分计入排行榜 · 空格/回车 一键开割 · P 暂停', W / 2, H - 16, W - 24, 600, Math.min(11, W * 0.026), 'rgba(255,255,255,0.48)', 'center');")

# P2：简洁模式（设置默认关闭）
rep_exact('v4613 balance simpleMode default',
    "sfxVol: 80, bgmVol: 60, shakeOn: true, lowFx: false, autoLowFx: true, joyMode: 'follow' },",
    "sfxVol: 80, bgmVol: 60, shakeOn: true, lowFx: false, autoLowFx: true, simpleMode: false, joyMode: 'follow' },")
rep_exact('v4613 getSet simpleMode normalize',
    "  if(typeof s.lowFx !== 'boolean') s.lowFx = BALANCE.defaults.lowFx;\n  if(s.joyMode !== 'fixed' && s.joyMode !== 'follow') s.joyMode = BALANCE.defaults.joyMode;",
    "  if(typeof s.lowFx !== 'boolean') s.lowFx = BALANCE.defaults.lowFx;\n  if(typeof s.simpleMode !== 'boolean') s.simpleMode = BALANCE.defaults.simpleMode;\n  if(s.joyMode !== 'fixed' && s.joyMode !== 'follow') s.joyMode = BALANCE.defaults.joyMode;")
rep_exact('v4613 settings rows half row',
    "  rows.lowFx = { x, y, w, h: rowH }; y += rowH + gap;\n  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;",
    "  const v4613HalfW = (w - gap) / 2;\n  rows.lowFx = { x, y, w: v4613HalfW, h: rowH };\n  rows.simple = { x: x + v4613HalfW + gap, y, w: v4613HalfW, h: rowH }; y += rowH + gap;\n  rows.joyMode = { x, y, w, h: rowH }; y += rowH + gap + 2;")
rep_exact('v4613 settings draw simple row',
    "  drawSetRow(cs.rows.lowFx, '低特效模式', s.lowFx ? '开启 · 更流畅' : '关闭', !!s.lowFx);",
    "  drawSetRow(cs.rows.lowFx, '低特效模式', s.lowFx ? '开启' : '关闭', !!s.lowFx);\n  if(cs.rows.simple) drawSetRow(cs.rows.simple, '简洁模式', s.simpleMode ? '开启' : '关闭', !!s.simpleMode);")
rep_exact('v4613 settings click simple toggle',
    "        if(pointInRect(p, rows.lowFx)){ s.lowFx = !s.lowFx; saveProf(); sfx('pick'); return; }",
    "        if(pointInRect(p, rows.lowFx)){ s.lowFx = !s.lowFx; saveProf(); sfx('pick'); return; }\n        if(pointInRect(p, rows.simple)){ s.simpleMode = !s.simpleMode; saveProf(); sfx('pick'); return; }")
rep_exact('v4613 settings bottom note',
    "wrapText('音效与音乐音量相互独立（静音只关音效）。低特效减少粒子但保留预警与冷却信息；性能不足时自动降级。'",
    "wrapText('低特效减少粒子并保留预警；简洁模式隐藏伤害统计面板；性能不足时自动降级。'")

# P2：快速搭配（一屏轮换模式/地图/角色/武器，不再跳多层子页）
rep_exact('v4613 prepRects four inline buttons',
    "  if(W < 620){\n    const pad = 12, inner = W - pad * 2, gap = 6, sh = 46, rh = 42, sy = H - 12 - sh, ry = sy - 6 - rh;\n    const smW = (inner - gap * 2) / 3;\n    return { mode:{ x:pad, y:ry, w:smW, h:rh }, map:{ x:pad + (smW + gap), y:ry, w:smW, h:rh }, char:{ x:pad + 2 * (smW + gap), y:ry, w:smW, h:rh }, start:{ x:pad, y:sy, w:inner, h:sh } };\n  }\n  const x = W / 2 - w / 2, bh = 46, y = H - bh - 14, smW = 116, gap = 8;\n  return { start:{ x: x + w - 250, y, w:250, h:bh }, char:{ x:x + w - 250 - 12 - smW, y:y + 5, w:smW, h:36 }, mode:{ x:x + w - 250 - 12 - 2 * (smW + gap), y:y + 5, w:smW, h:36 }, map:{ x:x + w - 250 - 12 - 3 * (smW + gap), y:y + 5, w:smW, h:36 } };",
    "  if(W < 620){\n    const pad = 12, inner = W - pad * 2, gap = 6, sh = 46, rh = 42, sy = H - 12 - sh, ry = sy - 6 - rh;\n    const smW = (inner - gap * 3) / 4;\n    return { mode:{ x:pad, y:ry, w:smW, h:rh }, map:{ x:pad + (smW + gap), y:ry, w:smW, h:rh }, char:{ x:pad + 2 * (smW + gap), y:ry, w:smW, h:rh }, weapon:{ x:pad + 3 * (smW + gap), y:ry, w:smW, h:rh }, start:{ x:pad, y:sy, w:inner, h:sh } };\n  }\n  const x = W / 2 - w / 2, bh = 46, y = H - bh - 14, smW = 88, gap = 6;\n  return { start:{ x: x + w - 250, y, w:250, h:bh }, weapon:{ x:x + w - 250 - 12 - smW, y:y + 5, w:smW, h:36 }, char:{ x:x + w - 250 - 12 - 2 * (smW + gap), y:y + 5, w:smW, h:36 }, map:{ x:x + w - 250 - 12 - 3 * (smW + gap), y:y + 5, w:smW, h:36 }, mode:{ x:x + w - 250 - 12 - 4 * (smW + gap), y:y + 5, w:smW, h:36 } };")
rep_exact('v4613 prep mobile initial weapon item',
    "      ['角色：' + c.name + ' · ' + ((CHAR_ART[cid] && CHAR_ART[cid].title) || '') + ' · 被动：' + c.passive, 600, 10.5, UI.SUB, 2, 15],",
    "      ['角色：' + c.name + ' · ' + ((CHAR_ART[cid] && CHAR_ART[cid].title) || '') + ' · 被动：' + c.passive, 600, 10.5, UI.SUB, 2, 15],\n      ['初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 底部「换武器」可直接轮换', 600, 10.5, UI.GOLD, 2, 15],")
rep_exact('v4613 prep desktop weapon hint',
    "      uiCenterText('提示：击杀积攒绷不住值，满 100% 自动进入 8 秒狂暴', ix + 12, gy3 + 93, iw - 24, 600, 10, UI.MUTED, 'left');",
    "      uiCenterText('初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 满 100% 绷不住自动狂暴 8 秒', ix + 12, gy3 + 93, iw - 24, 600, 10, UI.MUTED, 'left');")
rep_exact('v4613 prep page buttons add weapon',
    "  uiButton(mr.mode, '换模式', 'ghost', 12.5);\n  uiButton(mr.map, '换地图', 'ghost', 12.5);\n  uiButton(mr.char, '换角色', 'ghost', 12.5);",
    "  uiButton(mr.mode, '换模式', 'ghost', 12.5);\n  uiButton(mr.map, '换地图', 'ghost', 12.5);\n  uiButton(mr.char, '换角色', 'ghost', 12.5);\n  if(mr.weapon) uiButton(mr.weapon, '换武器', 'ghost', 12.5);")
rep_exact('v4613 prep click inline cycle',
    "      if(pointInRect(p, pr.char)){ menuPage = 'chars'; charPageSel = (PROF.char && charUnlocked(charDef(PROF.char))) ? PROF.char : 'worker'; charPageAnim = performance.now(); sfx('pick'); stop(); return; }\n      if(pointInRect(p, pr.mode)){ menuPage = 'modes'; sfx('pick'); stop(); return; }\n      if(pointInRect(p, pr.map)){ menuPage = 'maps'; sfx('pick'); stop(); return; }\n      if(pointInRect(p, backBtn())){ menuPage = 'modes'; sfx('pick'); stop(); return; }",
    "      if(pointInRect(p, pr.weapon)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('weapon'); stop(); return; }\n      if(pointInRect(p, pr.char)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('char'); stop(); return; }\n      if(pointInRect(p, pr.mode)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('mode'); stop(); return; }\n      if(pointInRect(p, pr.map)){ if(typeof v4613CyclePrep === 'function') v4613CyclePrep('map'); stop(); return; }\n      if(pointInRect(p, backBtn())){ menuPage = 'main'; sfx('pick'); stop(); return; }")
rep_exact('v4613 prep escape to main',
    "    if(menuPage === 'prep'){\n      if(k === 'enter' || k === ' '){ requestStartGame(); stop(); }\n      else if(k === 'escape'){ menuPage = 'modes'; stop(); }\n      return;\n    }",
    "    if(menuPage === 'prep'){\n      if(k === 'enter' || k === ' '){ requestStartGame(); stop(); }\n      else if(k === 'escape'){ menuPage = 'main'; stop(); }\n      return;\n    }")
rep_exact('v4613 menu custom button click 1',
    "      if(pointInRect(p, menuCustomBtn())){ menuPage = 'modes'; sfx('pick'); return; }",
    "      if(pointInRect(p, menuCustomBtn())){ menuPage = 'prep'; sfx('pick'); return; }")
rep_exact('v4613 menu custom button click 2',
    "    if(menuPage === 'main'){\n      if(pointInRect(p, menuCustomBtn())){ menuPage = 'modes'; sfx('pick'); stop(); return; }",
    "    if(menuPage === 'main'){\n      if(pointInRect(p, menuCustomBtn())){ menuPage = 'prep'; sfx('pick'); stop(); return; }")

# P1-2：结算补死因（非经典/闯关路径）
rep_exact('v4613 end screen death cause hook',
    "  if(typeof v46ClassicEndFields === 'function'){ try{ const v46xFields = v46ClassicEndFields(win); if(v46xFields && v46xFields.length) fields.push.apply(fields, v46xFields); }catch(e){} }",
    "  if(typeof v46ClassicEndFields === 'function'){ try{ const v46xFields = v46ClassicEndFields(win); if(v46xFields && v46xFields.length) fields.push.apply(fields, v46xFields); }catch(e){} }\n  if(typeof v4613EndCauseField === 'function'){ try{ const v4613cf = v4613EndCauseField(win); if(v4613cf) fields.push(v4613cf); }catch(e){} }")

# P2：战绩海报首行突出评级 / 最高连杀 / 存活时间
rep_exact('v4613 poster hero cards',
    "  // 数据卡 2×3\n  const cards = [\n    ['通关评级', v46PosterGrade, '#FFC94A'],\n    ['总击杀', String(G.kills), '#F7F4FF'],\n    ['最高连杀', String(G.maxCombo), '#FFB3BC'],\n    ['存活时间', fmtTime(G.t), '#48C8E8'],\n    ['本局制度卡', G.rule ? G.rule.name : '无', '#FFE27A'],\n    ['武器组合', (G.player && G.player.weapons ? G.player.weapons.map(w => w.evolved && EVO[w.id] ? EVO[w.id].name : (WEAPONS[w.id] ? WEAPONS[w.id].name : w.id)).join(' + ') : '—'), '#B9F6CA']\n  ];\n  const cardTop = 958, cardH = 74, cardGap = 12, cardW = 378;\n  for(let i = 0; i < cards.length; i++){\n    const cx = 60 + (i % 2) * (cardW + 24), cy = cardTop + Math.floor(i / 2) * (cardH + cardGap);\n    x.fillStyle = 'rgba(33,30,56,0.94)'; x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx, cy, cardW, cardH, 16); x.fill(); x.stroke();\n    x.textAlign = 'left'; x.fillStyle = '#9E97BC'; x.font = '700 21px \"Microsoft YaHei\", sans-serif'; x.fillText(cards[i][0], cx + 18, cy + 23);\n    x.textAlign = 'right'; x.fillStyle = cards[i][2]; x.font = '900 29px \"Microsoft YaHei\", sans-serif'; x.fillText(cards[i][1], cx + cardW - 18, cy + 50, cardW - 36);\n  }",
    "  // 数据卡：首行放大突出评级 / 最高连杀 / 存活时间，次行展示其余数据\n  const hero = [\n    ['通关评级', v46PosterGrade, '#FFC94A', 28],\n    ['最高连杀', String(G.maxCombo), '#FFB3BC', 34],\n    ['存活时间', fmtTime(G.t), '#48C8E8', 34]\n  ];\n  const cards = [\n    ['总击杀', String(G.kills), '#F7F4FF'],\n    ['本局制度卡', G.rule ? G.rule.name : '无', '#FFE27A'],\n    ['武器组合', (G.player && G.player.weapons ? G.player.weapons.map(w => w.evolved && EVO[w.id] ? EVO[w.id].name : (WEAPONS[w.id] ? WEAPONS[w.id].name : w.id)).join(' + ') : '—'), '#B9F6CA']\n  ];\n  for(let i = 0; i < hero.length; i++){\n    const cw = 248, ch = 98, cx = 60 + i * (cw + 18), cy = 958;\n    x.fillStyle = i === 0 ? 'rgba(255,201,74,0.14)' : 'rgba(33,30,56,0.94)';\n    x.strokeStyle = i === 0 ? '#FFC94A' : 'rgba(255,255,255,0.24)'; x.lineWidth = i === 0 ? 4 : 3;\n    x.beginPath(); x.roundRect(cx, cy, cw, ch, 18); x.fill(); x.stroke();\n    x.textAlign = 'center'; x.fillStyle = '#D6D0EC'; x.font = '800 20px \"Microsoft YaHei\", sans-serif'; x.fillText(hero[i][0], cx + cw / 2, cy + 25);\n    x.fillStyle = hero[i][2]; x.font = '900 ' + hero[i][3] + 'px \"Microsoft YaHei\", sans-serif'; x.fillText(hero[i][1], cx + cw / 2, cy + 68, cw - 24);\n  }\n  const cardTop = 1074, cardH = 68, cardGap = 12, cardW = 248;\n  for(let i = 0; i < cards.length; i++){\n    const cx = 60 + i * (cardW + 18), cy = cardTop;\n    x.fillStyle = 'rgba(33,30,56,0.94)'; x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx, cy, cardW, cardH, 16); x.fill(); x.stroke();\n    x.textAlign = 'center'; x.fillStyle = '#9E97BC'; x.font = '700 18px \"Microsoft YaHei\", sans-serif'; x.fillText(cards[i][0], cx + cardW / 2, cy + 22);\n    x.fillStyle = cards[i][2]; x.font = '900 23px \"Microsoft YaHei\", sans-serif'; x.fillText(cards[i][1], cx + cardW / 2, cy + 49, cardW - 26);\n  }")

# P1-3：互动设施文案统一 + 新手保护说明减伤比例
rep_exact('v4613 facility label 1',
    "ctx.strokeText('可互动 · 点击/触碰', 0, -36); ctx.fillText('可互动 · 点击/触碰', 0, -36); }",
    "ctx.strokeText('点击 / 触碰互动', 0, -36); ctx.fillText('点击 / 触碰互动', 0, -36); }")
rep_exact('v4613 grace hud text',
    "    const txt = '新手保护中 · 还剩 ' + left + 's';",
    "    const txt = '新手保护中 · 减伤25% · 还剩 ' + left + 's';")

# V4.6.13 视觉巡检补丁（第二轮：设置行、旧武器栏重叠、圆环错位、计时器底板、结算经典卡、引导标点、准备页排版）
rep_exact('v4613 timer dark plate',
    "    // 顶部中央：倒计时\n    const ty = narrow ? 118 : 42;\n    uiCenterText(fmtTime(G.t), W / 2, ty, 150, 900, narrow ? 29 : 36, '#FFFFFF', 'center', '#0B0817', narrow ? 6 : 8);",
    "    // 顶部中央：倒计时（加暗色底板，避免世界设施/互动文字穿到计时器下面）\n    const ty = narrow ? 118 : 42;\n    const v4613TtW = narrow ? 220 : 190, v4613TtH = narrow ? 48 : 52;\n    ctx.save(); ctx.fillStyle = 'rgba(11,9,24,0.86)'; ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;\n    rr(W / 2 - v4613TtW / 2, ty - v4613TtH / 2 + 1, v4613TtW, v4613TtH, 18); ctx.fill(); ctx.stroke(); ctx.restore();\n    uiCenterText(fmtTime(G.t), W / 2, ty, 150, 900, narrow ? 29 : 36, '#FFFFFF', 'center', '#0B0817', narrow ? 6 : 8);")
rep_exact('v4613 hide legacy weapon bar open',
    "    const sx = W / 2 - total / 2, pY = H - (narrow ? 112 : 100), sY = pY + pad;\n    ctx.save();\n    ctx.fillStyle = 'rgba(15,12,28,0.80)'; rr(W / 2 - panelW / 2, pY, panelW, panelH, 16); ctx.fill();",
    "    const sx = W / 2 - total / 2, pY = H - (narrow ? 112 : 100), sY = pY + pad;\n    const v4613LegacyBarHidden = !!(window.v4613HideLegacyWeaponBar && window.v4613HideLegacyWeaponBar());\n    if(!v4613LegacyBarHidden){\n    ctx.save();\n    ctx.fillStyle = 'rgba(15,12,28,0.80)'; rr(W / 2 - panelW / 2, pY, panelW, panelH, 16); ctx.fill();")
rep_exact('v4613 hide legacy weapon bar close',
    "        uiCenterText('+', bx + sw / 2, sY + sw / 2, sw - 6, 800, sw * 0.42, 'rgba(255,255,255,0.6)', 'center');\n      }\n    }\n    const ownedPs = PASSIVES.filter(ps => (p.passives[ps.id] || 0) > 0);\n    if(ownedPs.length){",
    "        uiCenterText('+', bx + sw / 2, sY + sw / 2, sw - 6, 800, sw * 0.42, 'rgba(255,255,255,0.6)', 'center');\n      }\n    }\n    }\n    const ownedPs = PASSIVES.filter(ps => (p.passives[ps.id] || 0) > 0);\n    if(ownedPs.length && !(typeof getSet === 'function' && getSet().simpleMode)){")
rep_exact('v4613 compact drawToggleRow',
    "function drawToggleRow(r, label, on, color, hint){\n  uiPanel(r.x, r.y, r.w, r.h, 12, { fill: 'rgba(35,31,60,0.9)', stroke: 'rgba(255,255,255,0.1)', lw: 1.4, noShadow: true });\n  uiCenterText(label, r.x + 14, r.y + r.h / 2 + 1, r.w - 110, 700, Math.min(13, r.h * 0.4), UI.TEXT, 'left');\n  if(hint) uiCenterText(hint, r.x + r.w - 62, r.y + r.h / 2 + 1, 110, 600, 10, UI.MUTED, 'right');\n  const tw = 40, th = 22, tx = r.x + r.w - tw - 10, ty = r.y + r.h / 2 - th / 2;\n  ctx.save(); ctx.fillStyle = on ? uiHexA(color || UI.GREEN, 0.85) : 'rgba(255,255,255,0.12)'; rr(tx, ty, tw, th, th / 2); ctx.fill();\n  ctx.fillStyle = on ? '#FFFFFF' : '#A29CB8'; ctx.beginPath(); ctx.arc(tx + (on ? tw - th / 2 : th / 2), ty + th / 2, th / 2 - 3, 0, 6.283); ctx.fill(); ctx.restore();\n}",
    "function drawToggleRow(r, label, on, color, hint){\n  uiPanel(r.x, r.y, r.w, r.h, 12, { fill: 'rgba(35,31,60,0.9)', stroke: 'rgba(255,255,255,0.1)', lw: 1.4, noShadow: true });\n  const v4613Compact = r.w < 200;\n  const tw = v4613Compact ? 34 : 40, th = v4613Compact ? 20 : 22, tx = r.x + r.w - tw - (v4613Compact ? 8 : 10), ty = r.y + r.h / 2 - th / 2;\n  const lx = r.x + (v4613Compact ? 10 : 14), lw = Math.max(24, tx - lx - 6);\n  uiCenterText(label, lx, r.y + r.h / 2 + 1, lw, 700, Math.min(v4613Compact ? 11.5 : 13, r.h * 0.4), UI.TEXT, 'left');\n  if(hint && !v4613Compact) uiCenterText(hint, r.x + r.w - 62, r.y + r.h / 2 + 1, 110, 600, 10, UI.MUTED, 'right');\n  ctx.save(); ctx.fillStyle = on ? uiHexA(color || UI.GREEN, 0.85) : 'rgba(255,255,255,0.12)'; rr(tx, ty, tw, th, th / 2); ctx.fill();\n  ctx.fillStyle = on ? '#FFFFFF' : '#A29CB8'; ctx.beginPath(); ctx.arc(tx + (on ? tw - th / 2 : th / 2), ty + th / 2, th / 2 - 3, 0, 6.283); ctx.fill(); ctx.restore();\n}")
rep_exact('v4613 settings actual draw lowfx+simple',
    "  drawToggleRow(ctr.lowFx, '减少特效（关闭装饰 / 粒子 / 闪烁）', s.lowFx, UI.PINK);",
    "  drawToggleRow(ctr.lowFx, '减少特效', s.lowFx, UI.PINK);\n  if(ctr.simple) drawToggleRow(ctr.simple, '简洁模式', s.simpleMode, UI.CYAN);")
rep_exact('v4613 settings pointer ignore simple row',
    "|| pointInRect(p, rows.shake) || pointInRect(p, rows.lowFx) || pointInRect(p, rows.joyMode)) return; // 原逻辑",
    "|| pointInRect(p, rows.shake) || pointInRect(p, rows.lowFx) || pointInRect(p, rows.simple) || pointInRect(p, rows.joyMode)) return; // 原逻辑")
rep_exact('v4613 settings bottom note v45',
    "  uiButton(ctr.restore, '恢复默认设置', 'ghost', 12.5, { r: 11, noShadow: true });\n};",
    "  uiButton(ctr.restore, '恢复默认设置', 'ghost', 12.5, { r: 11, noShadow: true });\n  uiCenterText('减少特效：降低粒子并保留预警；简洁模式：隐藏伤害统计面板；性能不足时自动降级。', W / 2, ctr.restore.y + ctr.restore.h + 22, W - 36, 600, Math.min(10.5, W * 0.028), UI.MUTED, 'center');\n};")
rep_exact('v4613 base opening hint skip when gem hint chip active',
    "    if(G.t < 9 && !G.bossIntro){\n      const tip = narrow ? '拖动屏幕移动 · 自动攻击 · 右下角技能（就绪会闪光）'",
    "    if(G.t < 9 && !G.bossIntro && !(G.v46 && G.v46.tutorialActive && G.t < 4.2 && !G.v46.moved)){\n      const tip = narrow ? '拖动屏幕移动 · 自动攻击 · 右下角技能（就绪会闪光）'")
rep_exact('v4613 guide body copy',
    "body:'手机按住屏幕拖动，电脑用 WASD / 方向键；角色自动打怪。升级点卡片变强，能量满了自动「绷不住」开大。'",
    "body:'手机拖动 / 电脑 WASD 移动，自动打怪；升级点卡片选强化，能量满自动开「绷不住」。'")
rep_exact('v4613 guide dots single page hidden',
    "  for(let i = 0; i < GUIDE_CARDS.length; i++){\n    ctx.fillStyle = i === GUIDE.idx ? UI.GOLD : 'rgba(255,255,255,0.2)';\n    ctx.beginPath(); ctx.arc(r.dots.cx + (i - (GUIDE_CARDS.length - 1) / 2) * 18, r.dots.y, i === GUIDE.idx ? 5 : 3.5, 0, 6.283); ctx.fill();\n  }",
    "  if(GUIDE_CARDS.length > 1){\n    for(let i = 0; i < GUIDE_CARDS.length; i++){\n      ctx.fillStyle = i === GUIDE.idx ? UI.GOLD : 'rgba(255,255,255,0.2)';\n      ctx.beginPath(); ctx.arc(r.dots.cx + (i - (GUIDE_CARDS.length - 1) / 2) * 18, r.dots.y, i === GUIDE.idx ? 5 : 3.5, 0, 6.283); ctx.fill();\n    }\n  }")
rep_exact('v4613 mobile end classic card',
    "    if(v46EndFieldsList.length && yy + 46 <= py + ph - 6){\n      v46ClassicCardDrawn = true;\n      const v46CardY = yy + 22;\n      uiPanel(px + 14, v46CardY, pw - 28, 24, 8, { fill: 'rgba(255,201,74,0.12)', stroke: 'rgba(255,201,74,0.5)', noShadow: true });\n      uiCenterText('经典战绩卡', px + 24, v46CardY + 11, 78, 900, Math.min(10.5, W * 0.026), UI.GOLD, 'left');\n      const v46CardTxt = v46EndFieldsList.map(function(f){ return f[0] + ' ' + f[1]; }).join('  ·  ');\n      uiCenterText(v46CardTxt, px + 100, v46CardY + 11, pw - 122, 800, Math.min(11.5, W * 0.029), UI.TEXT, 'left');\n    }",
    "    const v4613MobEndCard = W < 620;\n    if(v46EndFieldsList.length && yy + (v4613MobEndCard ? 58 : 46) <= py + ph - 6){\n      v46ClassicCardDrawn = true;\n      const v46CardY = yy + (v4613MobEndCard ? 8 : 22);\n      if(v4613MobEndCard){\n        const v4613CauseFields = v46EndFieldsList.filter(function(f){ return f[0] === '死因'; });\n        const v4613OtherFields = v46EndFieldsList.filter(function(f){ return f[0] !== '死因'; });\n        uiPanel(px + 14, v46CardY, pw - 28, 48, 10, { fill: 'rgba(255,201,74,0.12)', stroke: 'rgba(255,201,74,0.5)', noShadow: true });\n        uiCenterText('经典战绩卡', px + 26, v46CardY + 10, pw - 52, 900, 10.2, UI.GOLD, 'left');\n        const v4613Line1 = v4613OtherFields.map(function(f){ return f[0] + ' ' + f[1]; }).join(' · ') || '未到 Boss';\n        uiCenterText(v4613Line1, px + 26, v46CardY + 24, pw - 52, 700, 10.2, UI.TEXT, 'left');\n        const v4613Line2 = v4613CauseFields.map(function(f){ return f[0] + '：' + f[1]; }).join(' · ');\n        if(v4613Line2) uiCenterText(v4613Line2, px + 26, v46CardY + 38, pw - 52, 800, 10.2, '#FF9E9E', 'left');\n      } else {\n        uiPanel(px + 14, v46CardY, pw - 28, 24, 8, { fill: 'rgba(255,201,74,0.12)', stroke: 'rgba(255,201,74,0.5)', noShadow: true });\n        uiCenterText('经典战绩卡', px + 24, v46CardY + 11, 78, 900, Math.min(10.5, W * 0.026), UI.GOLD, 'left');\n        const v46CardTxt = v46EndFieldsList.map(function(f){ return f[0] + ' ' + f[1]; }).join('  ·  ');\n        uiCenterText(v46CardTxt, px + 100, v46CardY + 11, pw - 122, 800, Math.min(11.5, W * 0.029), UI.TEXT, 'left');\n      }\n    }")
# 准备页手机目标卡：字号放大、去掉重复的预计时长、高度按内容自适应顶对齐
rep_exact('v4613 prep mobile goal title',
    "      ['本局目标与规则', 900, 12, UI.GOLD, 1, 17],",
    "      ['本局目标与规则  ·  奖励 ' + meta.reward, 900, 13, UI.GOLD, 1, 19],")
rep_exact('v4613 prep mobile goal line',
    "      ['目标：' + goal + ' ｜ 预计 ' + meta.time + ' ｜ 奖励 ' + meta.reward, 700, 10.5, UI.TEXT, 2, 15],",
    "      ['目标：' + goal, 700, 11.5, UI.TEXT, 2, 16],")
rep_exact('v4613 prep mobile role line',
    "      ['角色：' + c.name + ' · ' + ((CHAR_ART[cid] && CHAR_ART[cid].title) || '') + ' · 被动：' + c.passive, 600, 10.5, UI.SUB, 2, 15],",
    "      ['角色：' + c.name + ' · ' + ((CHAR_ART[cid] && CHAR_ART[cid].title) || '') + ' · 被动：' + c.passive, 600, 11, UI.SUB, 2, 16],")
rep_exact('v4613 prep mobile weapon line size',
    "      ['初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 底部「换武器」可直接轮换', 600, 10.5, UI.GOLD, 2, 15],",
    "      ['初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 底部「换武器」可直接轮换', 600, 11, UI.GOLD, 2, 16],")
rep_exact('v4613 prep mobile ops line',
    "      ['操作：按住屏幕拖动移动 · 自动攻击 · 右下角技能按钮', 700, 10.5, UI.TEXT, 1, 15],",
    "      ['操作：按住屏幕拖动移动 · 自动攻击 · 右下角技能按钮', 700, 11, UI.TEXT, 1, 16],")
rep_exact('v4613 prep mobile shop line',
    "      [shopTxt, 600, 10.5, UI.CYAN, 2, 15]",
    "      [shopTxt, 600, 11, UI.CYAN, 2, 16]")
rep_exact('v4613 prep mobile goal panel placeholder',
    "    // 目标与规则\n    const gy3 = cardsY + cardH + 10, gh = Math.max(60, panelBottom - gy3 - 10);\n    uiPanel(px + 12, gy3, pw - 24, gh, 14, { fill: 'rgba(18,15,36,0.82)', stroke: uiHexA(UI.GOLD, 0.38), noShadow: true });",
    "    // 目标与规则（面板高度按内容自适应，顶对齐，避免上下大片空白）\n    const gy3 = cardsY + cardH + 10, gh = Math.max(60, panelBottom - gy3 - 10);")
rep_exact('v4613 prep mobile rule/tip size',
    "      items.push(['规则：' + md.desc, 600, 10.5, UI.SUB, 2, 15]);\n      items.push(['提示：击杀积攒绷不住值，满 100% 自动进入 8 秒狂暴；BOSS 前留好技能', 600, 10, UI.MUTED, 2, 15]);",
    "      items.push(['规则：' + md.desc, 600, 11, UI.SUB, 2, 16]);\n      items.push(['提示：击杀积攒绷不住值，满 100% 自动进入 8 秒狂暴；BOSS 前留好技能', 600, 10.5, UI.MUTED, 2, 16]);")
rep_exact('v4613 prep mobile goal panel fit',
    "    ctx.save();\n    let totalH = 0;\n    for(const it of items){\n      ctx.font = (it[1] || 600) + ' ' + Math.round(it[2]) + 'px ' + FONT;\n      let lines = 1, cur = '';\n      for(const ch of String(it[0])){ if(cur && ctx.measureText(cur + ch).width > pw - 48){ lines++; cur = ch; } else cur += ch; }\n      it.push(Math.min(lines, it[4]) * it[5]); totalH += Math.min(lines, it[4]) * it[5] + 4;\n    }\n    ctx.restore();\n    let ly = gy3 + Math.max(10, (gh - totalH) / 2) + 2;\n    for(const it of items){\n      const h = uiWrap(it[0], px + 24, ly, pw - 48, it[5], it[1], it[2], it[3], 'left', it[4]);\n      ly += h + 4;\n    }",
    "    ctx.save();\n    let totalH = 0;\n    for(const it of items){\n      ctx.font = (it[1] || 600) + ' ' + Math.round(it[2]) + 'px ' + FONT;\n      let lines = 1, cur = '';\n      for(const ch of String(it[0])){ if(cur && ctx.measureText(cur + ch).width > pw - 48){ lines++; cur = ch; } else cur += ch; }\n      it.push(Math.min(lines, it[4]) * it[5]); totalH += Math.min(lines, it[4]) * it[5] + 5;\n    }\n    ctx.restore();\n    const v4613GhFit = Math.min(gh, Math.ceil(totalH) + 22);\n    uiPanel(px + 12, gy3, pw - 24, v4613GhFit, 14, { fill: 'rgba(18,15,36,0.82)', stroke: uiHexA(UI.GOLD, 0.38), noShadow: true });\n    let ly = gy3 + 12;\n    for(const it of items){\n      const h = uiWrap(it[0], px + 24, ly, pw - 48, it[5], it[1], it[2], it[3], 'left', it[4]);\n      ly += h + 5;\n    }")
# 准备页桌面目标卡：规则改为两行正常字号，面板加高 14px
rep_exact('v4613 prep desktop goal panel height',
    "    const gy3 = panelTop + ph - 122;\n    if(gy3 > yy + 112){\n      uiPanel(ix, gy3, iw, 106, 14, { fill: 'rgba(18,15,36,0.82)', stroke: uiHexA(UI.GOLD, 0.38), noShadow: true });",
    "    const gy3 = panelTop + ph - 136;\n    if(gy3 > yy + 112){\n      uiPanel(ix, gy3, iw, 120, 14, { fill: 'rgba(18,15,36,0.82)', stroke: uiHexA(UI.GOLD, 0.38), noShadow: true });")
rep_exact('v4613 prep desktop goal text positions',
    "      uiCenterText('目标：' + goal, ix + 12, gy3 + 39, iw - 24, 700, 11.5, UI.TEXT, 'left');\n      uiCenterText('预计 ' + meta.time + ' ｜ 奖励 ' + meta.reward, ix + 12, gy3 + 58, iw - 24, 700, 11, UI.CYAN, 'left');\n      uiCenterText('规则：' + md.desc, ix + 12, gy3 + 77, iw - 24, 600, 10.5, UI.SUB, 'left', 2);\n      uiCenterText('初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 满 100% 绷不住自动狂暴 8 秒', ix + 12, gy3 + 93, iw - 24, 600, 10, UI.MUTED, 'left');",
    "      uiCenterText('目标：' + goal, ix + 12, gy3 + 38, iw - 24, 700, 11.5, UI.TEXT, 'left');\n      uiCenterText('预计 ' + meta.time + ' ｜ 奖励 ' + meta.reward, ix + 12, gy3 + 56, iw - 24, 700, 11, UI.CYAN, 'left');\n      if(md.id === 'normal') uiCenterText('规则：6 大阶段 270 秒 · 击败终极周一「最后的加班」即通关', ix + 12, gy3 + 78, iw - 24, 600, 10.5, UI.SUB, 'left');\n      else uiWrap('规则：' + md.desc, ix + 12, gy3 + 70, iw - 24, 15, 600, 10.5, UI.SUB, 'left', 2);\n      uiCenterText('初始武器：' + ((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name) + ' · 满 100% 绷不住自动狂暴 8 秒', ix + 12, gy3 + 102, iw - 24, 600, 10, UI.MUTED, 'left');")

# P1-3：快捷键提示统一用连字符区间（1-3 / 1-4），避免误读为“按 1/3”
html = html.replace('1/2/3/4', '1-4').replace('1/2/3', '1-3').replace('按 1 2 3/4 选', '按 1-4 选')
print('patched: v4613 slash key hints normalized')

# ==================== V4.6.15 开局体验：升级入「待选」胶囊，不自动选也不强制弹窗 ====================
# 狂暴期内 gainXp 不直接 openLevelUp，先把升级次数累积到 G.pendingLv；HUD 显示「升级待选 ×N · 点此选卡」胶囊，玩家自己点开手动三选一
rep_exact('v4615 defer levelup to pending chip',
    "  if(G.pendingLv > 0 && MODE === 'playing') openLevelUp();",
    "  if(G.pendingLv > 0 && MODE === 'playing' && !(typeof window.v4614DeferLevelUp === 'function' && window.v4614DeferLevelUp())) openLevelUp();")
rep_exact('v4615 guide body copy pending chip',
    "body:'手机拖动 / 电脑 WASD 移动，自动打怪；升级点卡片选强化，能量满自动开「绷不住」。'",
    "body:'手机拖动 / 电脑 WASD 移动，自动打怪；开局30秒升级不弹窗，点下方「升级待选」选强化，满能量自动开「绷不住」。'")

# ==================== V4.6.16 玩家体验优化：模式时长文案统一 / 教学按钮 / 帮助说明 ====================
rep_exact('v4616 help boss target',
    "['通关目标', '活到 150 秒并击败 BOSS「周一」；之后可选择通关或继续无尽加班。'],",
    "['通关目标', '正常上班活到 270 秒（6 阶段）击败终极 BOSS「终极周一 · 最后的加班」；其他模式 150 秒迎战「周一」；之后可选择通关或继续无尽加班。'],")
rep_exact('v4616 splash tip',
    "'拖到 150 秒，BOSS「周一」会准时登场。'",
    "'正常上班撑到 270 秒迎战终极 BOSS「终极周一」；其他模式 150 秒迎战「周一」。'")
rep_exact('v4616 MODE_META',
    "const MODE_META = {\n  normal: { stars:1, time:'150 秒 + BOSS', reward:'通关 +G80' },\n  endless:{ stars:4, time:'无尽（击败周一后）', reward:'每轮 +G25' },\n  hell:   { stars:5, time:'150 秒 + 强化 BOSS', reward:'金币 ×1.5 · 通关 +G150' },\n  rich:   { stars:2, time:'150 秒 + BOSS', reward:'金币 ×3 · 宝箱加速' },\n  moyu:   { stars:2, time:'150 秒 + BOSS', reward:'每存活 10 秒 +G3' }\n};",
    "const MODE_META = {\n  normal: { stars:1, time:'270 秒 + 终极 BOSS', reward:'通关 +G80' },\n  endless:{ stars:4, time:'150 秒 + BOSS → 无尽', reward:'每轮 +G25' },\n  hell:   { stars:5, time:'150 秒 + 强化 BOSS', reward:'金币 ×1.5 · 通关 +G150' },\n  rich:   { stars:2, time:'150 秒 + BOSS', reward:'金币 ×3 · 宝箱加速' },\n  moyu:   { stars:2, time:'150 秒 + BOSS', reward:'每存活 10 秒 +G3' }\n};")
rep_exact('v4616 help touch 150',
    "['暂停与结算', '右上角暂停按钮可随时暂停，切出页面会自动暂停保护。150 秒迎战 BOSS「周一」，击败即通关。']",
    "['暂停与结算', '右上角暂停按钮可随时暂停，切出页面会自动暂停保护。正常上班 270 秒迎战终极 BOSS「终极周一」，其他模式 150 秒迎战「周一」，击败即通关。']")
rep_exact('v4616 prep desktop goal',
    "const goal = md.id === 'endless' ? '无尽加班，尽可能存活更久' : (md.id === 'moyu' ? '存活 150 秒并击败 BOSS「周一」，边走边赚金币' : (md.id === 'hell' ? '存活 150 秒并击败强化版 BOSS「周一」' : '存活 150 秒并击败 BOSS「周一」'));",
    "const goal = (typeof v4616ModeGoal === 'function') ? v4616ModeGoal(md.id) : (md.id === 'endless' ? '无尽加班，尽可能存活更久' : (md.id === 'moyu' ? '存活 150 秒并击败 BOSS「周一」，边走边赚金币' : (md.id === 'hell' ? '存活 150 秒并击败强化版 BOSS「周一」' : '存活 150 秒并击败 BOSS「周一」')));")
rep_exact('v4616 prep mobile goal',
    "const goal = md.id === 'endless' ? '击败周一后开启无尽加班，尽可能存活更久' : (md.id === 'moyu' ? '存活 150 秒并击败 BOSS「周一」，边走边赚金币' : (md.id === 'hell' ? '存活 150 秒并击败强化版 BOSS「周一」' : '存活 150 秒并击败 BOSS「周一」'));",
    "const goal = (typeof v4616ModeGoal === 'function') ? v4616ModeGoal(md.id) : (md.id === 'endless' ? '击败周一后开启无尽加班，尽可能存活更久' : (md.id === 'moyu' ? '存活 150 秒并击败 BOSS「周一」，边走边赚金币' : (md.id === 'hell' ? '存活 150 秒并击败强化版 BOSS「周一」' : '存活 150 秒并击败 BOSS「周一」')));")
rep_exact('v4616 settings reset tut handler',
    "if(pointInRect(p, rows.resetTut)){ PROF.tut = {}; saveProf(); showMenuToast('新手提示已重置：下一局会重新提示'); sfx('pick'); return; }",
    "if(pointInRect(p, rows.resetTut)){ PROF.tut = {}; try{ if(typeof v4616ResetTutorial === 'function') v4616ResetTutorial(); }catch(err){} saveProf(); showMenuToast('新手教学已重置：下一局按项重新提示'); sfx('pick'); return; }")
rep_exact('v4616 settings reset tut label',
    "uiButton(ctr.resetTut, '重置战斗提示', 'ghost', 12.5, { r: 11, noShadow: true });",
    "uiButton(ctr.resetTut, '重置新手教学', 'ghost', 12.5, { r: 11, noShadow: true });")

# ==================== V4.6.16 视觉巡检二轮：新手提示卡改由 06 统一绘制（桌面左侧/手机底部单行），手机顶部信息加底板并避免 buff 压计时器 ====================
rep_exact('v4616 suppress legacy tutorial card 1',
    "  // 新手战斗提示（首次进入战斗显示 8 秒，点击或到期消失）\n  if(MODE === 'playing' && G.tutHints && G.tutHints.life > 0 && !(G.retention && G.retention.simpleHud)){",
    "  // 新手战斗提示（首次进入战斗显示 8 秒，点击或到期消失；V4.6.16 改由 06 统一绘制防叠字）\n  if(MODE === 'playing' && G.tutHints && G.tutHints.life > 0 && !(G.retention && G.retention.simpleHud) && !(typeof window !== 'undefined' && window.__v4616HideLegacyTut)){")
rep_exact('v4616 suppress legacy tutorial card 2',
    "    ctx.restore();\n  }\n  if(MODE === 'playing' && G.tutHints && G.tutHints.life > 0 && !(G.retention && G.retention.simpleHud)){",
    "    ctx.restore();\n  }\n  if(MODE === 'playing' && G.tutHints && G.tutHints.life > 0 && !(G.retention && G.retention.simpleHud) && !(typeof window !== 'undefined' && window.__v4616HideLegacyTut)){")
rep_exact('v4616 mobile top-left hud backdrop',
    "  if(narrow || W < 900){\n    // 顶部左：头像 + 等级 + 血条 + 绷不住条\n    const ax = 12, ay = 12, asz = narrow ? 44 : 52;",
    "  if(narrow || W < 900){\n    // 顶部左：头像 + 等级 + 血条 + 绷不住条\n    const ax = 12, ay = 12, asz = narrow ? 44 : 52;\n    // V4.6.16：顶部左 HUD 暗色底板，遮住世界层的互动文字，避免与模式名叠字\n    ctx.save(); ctx.fillStyle = 'rgba(11,9,24,0.80)'; ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;\n    rr(4, 4, narrow ? 190 : Math.min(W - 8, 360), 82, 16); ctx.fill(); ctx.stroke(); ctx.restore();")
rep_exact('v4616 mobile narrow buffs hide in classic',
    "    // 手机 buff 迷你 chips\n    if(narrow){\n      const bs = buffList().slice(0, 4); let bx = 12;\n      for(const b of bs){ const txt = b.g + (b.t.match(/\\d+(\\.\\d+)?s/) ? b.t.match(/\\d+(\\.\\d+)?s/)[0] : ''); uiPill(txt, bx, gy2 + 26, b.c, { fs: 9.5, h: 17, px: 5 }); bx += Math.max(28, txt.length * 6.5 + 12); if(bx > Math.min(175, W * 0.45)) break; }\n    } else {",
    "    // 手机 buff 迷你 chips（V4.6.16：经典模式顶部有阶段条与提示栈，窄屏不再画 buff 胶囊，避免压住计时器/阶段条）\n    if(narrow && !(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled())){\n      const bs = buffList().slice(0, 4); let bx = 12;\n      for(const b of bs){ const txt = b.g + (b.t.match(/\\d+(\\.\\d+)?s/) ? b.t.match(/\\d+(\\.\\d+)?s/)[0] : ''); uiPill(txt, bx, 148, b.c, { fs: 9.5, h: 17, px: 5 }); bx += Math.max(28, txt.length * 6.5 + 12); if(bx > Math.min(175, W * 0.45)) break; }\n    } else if(narrow){\n    } else {")

# 18) insert V4.5 modules before test API marker
files = ['01_data.js', '02_engine.js', '02b_boss.js', '03_ui.js', '04_runtime.js']
parts = []
for fn in files:
    p = os.path.join(ROOT, 'v45_src', fn)
    with io.open(p, 'r', encoding='utf-8') as f:
        parts.append('/* >>> ' + fn + ' <<< */\n' + f.read())
bundle = '\n\n'.join(parts)
marker = "/* 供自动化测试用 */\nwindow.__abs = {"
if html.count(marker) != 1:
    raise SystemExit('test api marker not found precisely')
html = html.replace(marker, "/* ==== V4.5 剧情闯关模式（增量模块，不改动经典模式逻辑） ==== */\n" + bundle + "\n\n" + marker, 1)
print('patched: inserted V4.5 bundle chars:', len(bundle))

# 18b) insert V4.6 retention modules before test API marker (after V4.5 bundle)
v46_files = ['01_data.js', '02_systems.js', '03_ui.js', '04_runtime.js', '05_polish.js', '06_v4616.js']
v46_parts = []
for fn in v46_files:
    p = os.path.join(ROOT, 'v46_src', fn)
    with io.open(p, 'r', encoding='utf-8') as f:
        v46_parts.append('/* >>> v46/' + fn + ' <<< */\n' + f.read())
v46_bundle = '\n\n'.join(v46_parts)
if html.count(marker) != 1:
    raise SystemExit('v46 test api marker not found precisely')
html = html.replace(marker, "/* ==== V4.6.5 留存专项 + 前期爽感 + 强化卡短卡 + 自动命运卡 + 微信长按屏蔽 ==== */\n" + v46_bundle + "\n\n" + marker, 1)
print('patched: inserted V4.6 bundle chars:', len(v46_bundle))

# 19) re-install v45/v46 test API after original __abs object literal
old_tail = "};\n/* 测试/自动化辅助接口扩展 */"
new_tail = "};\ntry{ if(window.__v45InstallApi) window.__v45InstallApi(); }catch(err){ console.warn('[v45] reinstall api failed', err); }\ntry{ if(window.__v46InstallApi) window.__v46InstallApi(); }catch(err){ console.warn('[v46] reinstall api failed', err); }\ntry{ if(window.__v4616InstallApi) window.__v4616InstallApi(); }catch(err){ console.warn('[v4616] reinstall api failed', err); }\n/* 测试/自动化辅助接口扩展 */"
if html.count(old_tail) != 1:
    raise SystemExit('test api tail marker not found precisely')
html = html.replace(old_tail, new_tail, 1)
print('patched: reinstall v45/v46 test api')

from p0_build import integrate
html = integrate(html, ROOT)
from p1_build import upgrade
html=upgrade(html,ROOT)
from p2_build import update
html=update(html,ROOT)
from p3_build import refine
html=refine(html,ROOT)
from p4_build import scenery
html=scenery(html,ROOT)
from p_combat import enhance as combat
html=combat(html,ROOT)
from p_lobby import enhance as lobby
html=lobby(html,ROOT)
from p_hud import enhance as hud
html=hud(html,ROOT)
from p_panels import enhance as panels
html=panels(html,ROOT)
from p_backdrop import enhance as backdrop
html=backdrop(html,ROOT)
from p_smooth import enhance as smooth
html=smooth(html,ROOT)
from p_motion import enhance as motion
html=motion(html,ROOT)
from p_maps28 import enhance as maps28
html=maps28(html,ROOT)
from p_blast29 import enhance as blast29
html=blast29(html,ROOT)
from p_combat29 import enhance as combat29
html=combat29(html,ROOT)
from p_quality30 import enhance as quality30
html=quality30(html,ROOT)
from p_weapons31 import enhance as weapons31
html=weapons31(html,ROOT)
from p_ring32 import enhance as ring32
html=ring32(html,ROOT)
from p_muse33 import enhance as muse33
html=muse33(html,ROOT)
from p_muse34 import enhance as muse34
html=muse34(html,ROOT)
from p_muse35 import enhance as muse35
html=muse35(html,ROOT)
from p_muse36 import enhance as muse36
html=muse36(html,ROOT)
from p_muse37 import enhance as muse37
html=muse37(html,ROOT)
from p_muse38 import enhance as muse38
html=muse38(html,ROOT)
from p_muse39 import enhance as muse39
html=muse39(html,ROOT)
from p_muse40 import enhance as muse40
html=muse40(html,ROOT)
from p_muse41 import enhance as muse41
html=muse41(html,ROOT)
from p_muse42 import enhance as muse42
html=muse42(html,ROOT)
from p_muse43 import enhance as muse43
html=muse43(html,ROOT)
from p_muse470 import enhance as muse470
html=muse470(html,ROOT)
from p_muse480 import enhance as muse480
html=muse480(html,ROOT)
from p_muse490 import enhance as muse490
html=muse490(html,ROOT)
from p_muse491 import enhance as muse491
html=muse491(html,ROOT)
with io.open(OUT, 'w', encoding='utf-8') as f:
    f.write(html)
print('output bytes:', len(html.encode('utf-8')), '->', OUT)



