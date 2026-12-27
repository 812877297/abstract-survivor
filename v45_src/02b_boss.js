/* ==================== V4.5 剧情闯关 · BOSS AI（统一三阶段框架） ==================== */
function v45BossFan(b, n, spread, spd, dmg, glyph, color, opt){
  opt = opt || {};
  const p = G.player, base = Math.atan2(p.y - b.y, p.x - b.x);
  for(let i=0;i<n;i++){
    const a = base + (i - (n - 1) / 2) * (spread || 0.2) + rnd(-0.04, 0.04);
    try{
      spawnEProj({ x:b.x + Math.cos(a) * (b.r * 0.5), y:b.y + Math.sin(a) * (b.r * 0.5), vx:Math.cos(a) * spd, vy:Math.sin(a) * spd,
        r: opt.r || 11, dmg, glyph: opt.glyphArr ? opt.glyphArr[i % opt.glyphArr.length] : glyph, color, life: opt.life || 4.2,
        rot:rnd(0, 6.28), vr:rnd(-6, 6), dead:false });
    }catch(e){}
  }
  b.flash = 0.14;
}
function v45BossHoming(b, n, opt){
  opt = opt || {};
  const p = G.player, base = Math.atan2(p.y - b.y, p.x - b.x);
  for(let i=0;i<n;i++){
    const a = base + rnd(-0.55, 0.55);
    const spd = opt.spd || 178;
    try{
      spawnEProj({ x:b.x + Math.cos(a) * 26, y:b.y + Math.sin(a) * 26, vx:Math.cos(a) * spd, vy:Math.sin(a) * spd,
        r: opt.r || 11, dmg: opt.dmg || 16, glyph: opt.glyph || '报', color: opt.color || '#FF3B30', life: opt.life || 5.0,
        rot:rnd(0, 6.28), vr:rnd(-4, 4), dead:false, homing:true, spd: spd, turn: opt.turn || 2.2, delay: 0.22 * i + 0.1 });
    }catch(e){}
  }
}
function v45BossHazard(x, y, r, dur, dmg, color){
  try{ spawnHazard({ x, y, r, t:0, dur, dmg, color }); }catch(e){}
}
function v45BossPulse(b, maxR, speed, dmg, thickness, color){
  const v = G && G.v45; if(!v) return;
  v.pulses.push({ x:b.x, y:b.y, r:b.r, maxR:maxR || 620, speed:speed || 330, dmg:dmg || 18, thickness:thickness || 30, hit:false, color:color || '#FF3B30', label:'BOSS 冲击环' });
  try{ pushRing({ x:b.x, y:b.y, r:b.r, max:maxR || 620, life:(maxR - b.r) / (speed || 330), dur:(maxR - b.r) / (speed || 330), color:color || '#FF3B30', lw:3 }); }catch(e){}
}
function v45BossAdds(b, theme, count, opt){
  opt = opt || {};
  if(G.enemies.length >= 32) return 0;
  const n = Math.min(count, 32 - G.enemies.length);
  let made = 0;
  for(let i=0;i<n;i++){
    const a = Math.random() * 6.283;
    const x = b.x + Math.cos(a) * rnd(70, 135), y = b.y + Math.sin(a) * rnd(70, 135);
    let type = '韭', o = {};
    if(theme === 'office'){ type = i % 3 === 0 ? '卷' : '韭'; }
    else if(theme === 'hell'){ type = i % 4 === 0 ? '催' : (i % 2 ? '卷' : '韭'); }
    else if(theme === 'beach'){
      type = i % 2 ? '韭' : '卷';
      o = i % 2 ? { glyph:'泳', color:'#0EA5E9', spriteKey:'beachA' } : { glyph:'沙', color:'#F59E0B', spriteKey:'beachB' };
    }
    else if(theme === 'cyber'){
      type = i % 3 === 0 ? '钟' : '韭';
      o = { glyph:['?','#','@','%'][i % 4], color: i % 2 ? '#8B5CF6' : '#22D3EE', spriteKey:'cyberAdd' };
    }
    else if(theme === 'board'){
      type = i % 4 === 0 ? '催' : (i % 2 ? '钟' : '卷');
      o = { glyph: i % 3 === 0 ? '员' : (i % 3 === 1 ? '加' : '班'), color: i % 2 ? '#FFD23F' : '#F97316', spriteKey:'boardAdd' };
    }
    if(opt.tag) o.tag = opt.tag;
    if(opt.goal) o.goal = opt.goal;
    const e = v45SpawnEnemy(type, x, y, o);
    if(e) made++;
  }
  return made;
}
function v45BossPhaseUp(b, ph){
  const v = G && G.v45, def = b.v45Def || V45_BOSSES[b.v45BossId]; if(!v || !def) return;
  b.v45Phase = ph; b.phase = ph;
  const spBase = b.v45BaseSp || def.sp;
  b.sp = spBase * (1 + 0.14 * (ph - 1));
  b.freeze = Math.max(b.freeze || 0, 0.55);
  b.v45T = { file:1.1, hazard:1.4, summon:2.2, pulse:2.6, beam:1.8, barrage:1.1, latency:3.8, special:2.8 };
  const pd = def.phases[ph - 1] || { name:'新阶段' };
  v45Banner('BOSS 第 ' + ph + ' 阶段：' + pd.name + '！');
  v45Say(def.name + ' · 第 ' + ph + ' 阶段：' + pd.name, def.color || '#FFD23F', 1.8);
  try{ pushRing({ x:b.x, y:b.y, r:0, max:320, life:0.55, dur:0.55, color:def.color || '#FF3B30', lw:12 }); pushRing({ x:b.x, y:b.y, r:0, max:200, life:0.4, dur:0.4, color:'#FFFFFF', lw:6 }); burst(b.x, b.y, def.color || '#FF3B30', 26, 30); shake(16); sfx('bossPhase'); }catch(e){}
  // 阶段切换清掉一部分弹幕，给玩家喘息
  G.eprojs = [];
  // V4.6.26：长线 BOSS 战每次阶段转换掉落续命咖啡（回血 30%），给玩家续航与喘息
  if(v45StoryMode(v)){
    const healN = (v.cfg && v.cfg.bossPhaseHeal !== undefined) ? v.cfg.bossPhaseHeal : 1;
    for(let hi = 0; hi < healN; hi++){
      try{
        let hx = b.x + rnd(-95, 95), hy = b.y + rnd(-85, 85);
        if(v.arena){ hx = clamp(hx, v.arena.x + 26, v.arena.x + v.arena.w - 26); hy = clamp(hy, v.arena.y + 26, v.arena.y + v.arena.h - 26); }
        v45SpawnPickup('heal', hx, hy, { label:'阶段续命咖啡', glyph:'血', color:'#22C55E' });
      }catch(e){}
    }
  }
}
function v45UpdateBoss(dt){
  const v = G.v45; if(!v || v.finished) return;
  const b = v.bossV45 || G.boss;
  if(!b || b.dead || !b.v45BossId) return;
  const def = b.v45Def || V45_BOSSES[b.v45BossId]; if(!def) return;
  const p = G.player, th = v.cfg.mapTheme || 'office';
  const ratio = b.hp / b.maxHp;
  let ph = 1;
  if(def.phases[1] && ratio <= def.phases[1].at) ph = 2;
  if(def.phases[2] && ratio <= def.phases[2].at) ph = 3;
  if(ph > (b.v45Phase || 1)) v45BossPhaseUp(b, ph);
  if(b.freeze > 0) return;
  const T = b.v45T || (b.v45T = { file:2.1, hazard:3.0, summon:4.6, pulse:5.2, beam:4.0, barrage:2.3, latency:6.0, special:6.5 });
  for(const k in T) T[k] -= dt;
  const phN = b.v45Phase || 1;
  const rush = phN >= 3 ? 0.72 : (phN >= 2 ? 0.86 : 1);
  const ai = def.ai || 'wang';

  if(ai === 'wang'){
    if(T.file <= 0){
      T.file = 3.3 * rush;
      v45BossFan(b, phN >= 2 ? 5 : 3, 0.22, 230, 14, '件', '#4D96FF');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.hazard <= 0){
      T.hazard = 4.7 * rush;
      const n = phN >= 2 ? 2 : 1;
      for(let i=0;i<n;i++) v45BossHazard(p.x + rnd(-55, 55), p.y + rnd(-45, 45), 104, 1.15, 18, '#4D96FF');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.summon <= 0){
      T.summon = 7.5 * rush;
      v45BossAdds(b, th, phN >= 3 ? 4 : 3);
      v45Say('王经理：叫大家来开会！', '#4D96FF', 1.2);
    }
    if(phN >= 2 && T.special <= 0){
      T.special = 7.4 * rush;
      v45BossPulse(b, 560, 300, 16, 28, '#4D96FF');
      v45BossFan(b, phN >= 3 ? 7 : 5, 0.2, 215, 14, '会', '#4D96FF');
      v45Say('会议风暴！', '#4D96FF', 1.2);
    }
  } else if(ai === 'zhang'){
    if(T.hazard <= 0){
      T.hazard = 3.5 * rush;
      const n = phN >= 3 ? 3 : 2;
      for(let i=0;i<n;i++) v45BossHazard(p.x + rnd(-82, 82), p.y + rnd(-72, 72), 95, 1.05, 20, '#FF3B30');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.pulse <= 0){
      T.pulse = (phN >= 3 ? 4.4 : 5.5) * rush;
      v45BossPulse(b, 620, 340, 18, 32, '#FF3B30');
      v45Say('KPI 压力波！', '#FF3B30', 1.1);
    }
    if(T.summon <= 0){
      T.summon = 8.8 * rush;
      v45BossAdds(b, th, phN >= 3 ? 4 : 3);
      v45Say('张总：都给我卷起来！', '#FF3B30', 1.2);
    }
    if(phN >= 2 && T.special <= 0){
      T.special = 7.3 * rush;
      for(let i=0;i<3;i++) v45BossHazard(p.x + rnd(-95, 95), p.y + rnd(-85, 85), 118, 1.3, 22, '#E63946');
      v45Say('KPI 红色危险区！', '#E63946', 1.3);
      try{ sfx('warn'); }catch(e){}
    }
  } else if(ai === 'sun'){
    if(T.beam <= 0){
      T.beam = 4.6 * rush;
      v45AimBeamFrom(b.x, b.y, p.x, p.y, { warn:0.85, active:0.5, width:30, dmg:20, color:'#FFD23F', label:'太阳光束' });
      if(phN >= 2){
        const tx = clamp(p.x + rnd(-120, 120), (v.arena ? v.arena.x + 20 : -99999), (v.arena ? v.arena.x + v.arena.w - 20 : 99999));
        const ty = clamp(p.y + rnd(-100, 100), (v.arena ? v.arena.y + 20 : -99999), (v.arena ? v.arena.y + v.arena.h - 20 : 99999));
        v45AimBeamFrom(b.x, b.y, tx, ty, { warn:0.85, active:0.5, width:26, dmg:18, color:'#FF9F1C', label:'日光束' });
      }
      v45Say('太阳光束锁定！', '#FFD23F', 1.1);
      try{ sfx('warn'); }catch(e){}
    }
    if(T.hazard <= 0){
      T.hazard = 4.1 * rush;
      const n = phN >= 3 ? 3 : 2;
      for(let i=0;i<n;i++) v45BossHazard(p.x + rnd(-95, 95), p.y + rnd(-85, 85), 100, 1.3, 18, '#FF9F1C');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.summon <= 0){
      T.summon = 7.8 * rush;
      v45BossAdds(b, th, phN >= 3 ? 4 : 3);
      v45Say('太阳暴君：都给我下水！', '#FF9F1C', 1.2);
    }
    if(phN >= 3 && T.special <= 0){
      T.special = 7.6 * rush;
      v45BossPulse(b, 640, 330, 18, 32, '#FF9F1C');
      for(let i=0;i<3;i++) v45BossHazard(p.x + rnd(-110, 110), p.y + rnd(-100, 100), 108, 1.3, 20, '#FFD23F');
      v45Say('暴晒狂怒！', '#FF9F1C', 1.3);
    }
  } else if(ai === '404'){
    if(T.barrage <= 0){
      T.barrage = 2.35 * rush;
      v45BossFan(b, phN >= 3 ? 9 : (phN >= 2 ? 7 : 5), 0.22, 205, 14, '', '#8B5CF6', { glyphArr:['?', '#', '@', '%', '&'] });
    }
    if(T.beam <= 0){
      T.beam = 4.1 * rush;
      v45AimBeamFrom(b.x, b.y, p.x, p.y, { warn:0.72, active:0.45, width:26, dmg:20, color:'#22D3EE', label:'数据裂缝' });
      if(phN >= 2) v45AimBeamFrom(b.x, b.y, p.x + rnd(-140, 140), p.y + rnd(-120, 120), { warn:0.72, active:0.45, width:24, dmg:18, color:'#8B5CF6', label:'数据裂缝' });
      try{ sfx('warn'); }catch(e){}
    }
    if(T.latency <= 0){
      T.latency = 7.4 * rush;
      p.slowT = Math.max(p.slowT || 0, 2.2);
      v45BossHoming(b, phN >= 2 ? 4 : 3, { dmg:16, glyph:'?', color:'#A855F7', spd:176, turn:2.2 });
      v45Say('404：网络延迟！移速下降', '#A855F7', 1.3);
      try{ pushRing({ x:p.x, y:p.y, r:0, max:170, life:0.45, dur:0.45, color:'#22D3EE', lw:8 }); sfx('warn'); }catch(e){}
    }
    if(phN >= 3 && T.special <= 0){
      T.special = 6.0 * rush;
      v45BossPulse(b, 680, 360, 18, 34, '#22D3EE');
      v45BossFan(b, 8, 0.24, 220, 14, '', '#A855F7', { glyphArr:['#', '@', '%', '?'] });
      v45Say('服务器过载脉冲！', '#22D3EE', 1.3);
    }
  } else if(ai === 'chairman'){
    // 董事长：比 CEO 周一更强的最终考核 AI —— 更密扇形、更多点名圈、双/三线裁决光束、追踪股权弹
    if(T.file <= 0){
      T.file = (phN >= 3 ? 1.9 : 2.25) * rush;
      v45BossFan(b, phN >= 2 ? 7 : 5, 0.17, 245, 18, '董', '#FFD23F');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.hazard <= 0){
      T.hazard = (phN >= 3 ? 2.8 : 3.4) * rush;
      const n = phN >= 3 ? 4 : (phN >= 2 ? 3 : 2);
      for(let i=0;i<n;i++) v45BossHazard(p.x + rnd(-90, 90), p.y + rnd(-85, 85), 108, 1.05, 23, '#FF3B30');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.summon <= 0){
      T.summon = 5.4 * rush;
      v45BossAdds(b, th, phN >= 2 ? 5 : 4);
      v45Say('董事长：董事会全体加班！', '#FFD23F', 1.25);
    }
    if(phN >= 2 && T.beam <= 0){
      T.beam = 4.0 * rush;
      v45AimBeamFrom(b.x, b.y, p.x, p.y, { warn:0.76, active:0.5, width:32, dmg:24, color:'#FFD23F', label:'董事会裁决' });
      v45AimBeamFrom(b.x, b.y, p.x + rnd(-150, 150), p.y + rnd(-130, 130), { warn:0.76, active:0.5, width:26, dmg:20, color:'#FF6B6B', label:'董事会裁决' });
      if(phN >= 3) v45AimBeamFrom(b.x, b.y, p.x + rnd(-180, 180), p.y + rnd(-160, 160), { warn:0.76, active:0.5, width:24, dmg:18, color:'#A855F7', label:'董事会裁决' });
      try{ sfx('warn'); }catch(e){}
    }
    if(phN >= 2 && T.pulse <= 0){
      T.pulse = 5.2 * rush;
      v45BossPulse(b, 700, 360, 22, 36, '#FF3B30');
      v45Say('资本清算环！', '#FF3B30', 1.15);
    }
    if(phN >= 3 && T.special <= 0){
      T.special = 4.6 * rush;
      v45BossPulse(b, 720, 380, 22, 36, '#FFD23F');
      v45BossFan(b, 9, 0.18, 245, 18, '董', '#FFD23F');
      v45BossHoming(b, 4, { dmg:20, glyph:'股', color:'#FF3B30', spd:205, turn:2.5 });
      v45Say('终极清算：公司是我的！！', '#FFD23F', 1.35);
      try{ sfx('bossPhase'); }catch(e){}
    }
  } else if(ai === 'ceo'){
    if(T.file <= 0){
      T.file = 2.65 * rush;
      v45BossFan(b, phN >= 3 ? 7 : 5, 0.2, 225, 16, 'G', '#FFD23F');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.hazard <= 0){
      T.hazard = 4.0 * rush;
      const n = phN >= 2 ? 3 : 2;
      for(let i=0;i<n;i++) v45BossHazard(p.x + rnd(-85, 85), p.y + rnd(-80, 80), 104, 1.1, 20, '#FF3B30');
      try{ sfx('warn'); }catch(e){}
    }
    if(T.summon <= 0){
      T.summon = 6.2 * rush;
      v45BossAdds(b, th, phN >= 2 ? 4 : 3);
      v45Say('CEO 周一：全员加班！', '#FFD23F', 1.25);
    }
    if(phN >= 2 && T.beam <= 0){
      T.beam = 4.5 * rush;
      v45AimBeamFrom(b.x, b.y, p.x, p.y, { warn:0.8, active:0.5, width:30, dmg:22, color:'#FFD23F', label:'加班光束' });
      v45AimBeamFrom(b.x, b.y, p.x + rnd(-130, 130), p.y + rnd(-110, 110), { warn:0.8, active:0.5, width:24, dmg:18, color:'#FF6B6B', label:'加班光束' });
      try{ sfx('warn'); }catch(e){}
    }
    if(phN >= 2 && T.pulse <= 0){
      T.pulse = 6.4 * rush;
      v45BossPulse(b, 650, 340, 18, 34, '#FF3B30');
      v45Say('资本冲击环！', '#FF3B30', 1.1);
    }
    if(phN >= 3 && T.special <= 0){
      T.special = 5.6 * rush;
      v45BossPulse(b, 690, 370, 20, 34, '#FF3B30');
      v45BossFan(b, 7, 0.2, 230, 16, 'G', '#FFD23F');
      v45BossHoming(b, 2, { dmg:16, glyph:'报', color:'#FF3B30', spd:185, turn:2.1 });
      v45Say('终极 KPI 狂暴！！', '#FF3B30', 1.3);
      try{ sfx('bossPhase'); }catch(e){}
    }
  }
}