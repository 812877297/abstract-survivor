/* ==================== V4.5 剧情闯关 · 战斗世界 / HUD / 地图界面 ==================== */
function v45Txt(txt, x, y, size, color, weight, align, stroke, strokeW){
  ctx.save();
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + FONT;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if(stroke){ ctx.lineWidth = strokeW || Math.max(3, size * 0.22); ctx.strokeStyle = stroke; ctx.strokeText(String(txt), x, y); }
  ctx.fillStyle = color || '#FFFFFF'; ctx.fillText(String(txt), x, y);
  ctx.restore();
}
function v45FitSize(txt, maxW, size, weight){
  ctx.save(); ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + FONT;
  let s = size; while(s > 9 && ctx.measureText(String(txt)).width > maxW) s -= 1;
  ctx.restore(); return s;
}
function v45ClipText(txt, maxW, size, weight){
  ctx.save(); ctx.font = (weight || 600) + ' ' + Math.round(size) + 'px ' + FONT;
  let t = String(txt);
  if(ctx.measureText(t).width > maxW){ while(t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }
  ctx.restore(); return t;
}
function v45Wrap(txt, x, y, maxW, lh, size, color, weight, maxLines, align){
  ctx.save(); ctx.font = (weight || 600) + ' ' + Math.round(size) + 'px ' + FONT; ctx.textAlign = align || 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = color || '#D6D0EC';
  const lines = []; let cur = '';
  for(const ch of String(txt || '')){
    if(ch === '\n'){ lines.push(cur); cur = ''; continue; }
    if(cur && ctx.measureText(cur + ch).width > maxW){ lines.push(cur); cur = ch; } else cur += ch;
  }
  if(cur || !lines.length) lines.push(cur);
  const lim = maxLines ? Math.min(lines.length, maxLines) : lines.length;
  for(let i=0;i<lim;i++){
    let s = lines[i];
    if(maxLines && i === lim - 1 && lines.length > maxLines){ while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); s += '…'; }
    ctx.fillText(s, x, y + i * lh);
  }
  ctx.restore();
  return lim * lh;
}
function v45StarsText(n, max){ let s = ''; for(let i=0;i<(max || 3);i++) s += i < n ? '★' : '☆'; return s; }
function v45ThemeColor(th){ const c = V45_CHAPTERS.find(x => x.theme === th); return c ? c.color : (th === 'board' ? '#FFD23F' : '#8B6CFF'); }
function v45BossDefOf(cfg){ return cfg && cfg.bossId ? V45_BOSSES[cfg.bossId] : null; }
function v45RewardPreviewList(cfg){
  const out = [], f = (cfg.rewards && cfg.rewards.first) || {}, s3 = (cfg.rewards && cfg.rewards.star3) || {};
  if(f.gold) out.push('金币 +' + f.gold);
  if(f.mastery) out.push('熟练度 +' + f.mastery);
  if(f.skinShard) out.push('皮肤碎片 +' + f.skinShard);
  if(f.medal) out.push('章节勋章');
  if(f.contract) out.push('特殊合同');
  if(f.codex && V45_CODEX_NAMES[f.codex]) out.push('图鉴·' + V45_CODEX_NAMES[f.codex]);
  if(f.storyFrag) out.push('剧情碎片 +' + f.storyFrag);
  if(s3.title) out.push('称号「' + s3.title + '」');
  if(s3.frame) out.push(V45_FRAME_NAMES[s3.frame] || '头像框');
  if(s3.action) out.push(V45_ACTION_NAMES[s3.action] || '角色动作');
  if(s3.skinShard) out.push('三星皮肤碎片 +' + s3.skinShard);
  if(s3.hint) out.push('隐藏关卡线索');
  if(cfg.hidden && !out.length) out.push('隐藏关卡专属奖励');
  return out;
}

/* ==================== 战斗世界：地面层 ==================== */
function v45DrawWorldFloor(left, right, top, bottom){
  const v = G && G.v45; if(!v || v.finished) return;
  const t = G.clock;
  // 董事会大楼 / 电梯竞技场地面
  if(v.arena){
    const a = v.arena;
    ctx.save();
    ctx.fillStyle = v.elevator ? '#211F3B' : 'rgba(18,16,40,0.70)';
    rr(a.x, a.y, a.w, a.h, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.60)'; ctx.lineWidth = 6; rr(a.x, a.y, a.w, a.h, 18); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
    for(let x = a.x + 90; x < a.x + a.w; x += 90){ ctx.beginPath(); ctx.moveTo(x, a.y + 8); ctx.lineTo(x, a.y + a.h - 8); ctx.stroke(); }
    for(let y = a.y + 90; y < a.y + a.h; y += 90){ ctx.beginPath(); ctx.moveTo(a.x + 8, y); ctx.lineTo(a.x + a.w - 8, y); ctx.stroke(); }
    if(v.elevator){
      const cy = a.y + a.h / 2;
      ctx.fillStyle = '#343157'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 4;
      rr(a.x + 2, cy - 78, 22, 156, 6); ctx.fill(); ctx.stroke();
      rr(a.x + a.w - 24, cy - 78, 22, 156, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.save(); ctx.globalAlpha = 0.25; ctx.translate(a.x + a.w / 2, cy - 10); ctx.font = '900 150px ' + FONT; ctx.fillText(String(v.elevator.floor), 0, 0); ctx.restore();
      ctx.font = '900 18px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillText('▲ 电梯上升中 · 第 ' + v.elevator.floor + ' 层', a.x + a.w / 2, a.y + 30);
    }
    if(v.table){
      const tb = v.table;
      ctx.save(); ctx.translate(tb.x, tb.y);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, 12, tb.r + 10, tb.r * 0.42, 0, 0, 6.283); ctx.fill();
      // 椅子
      for(let i=0;i<8;i++){ const ang = i / 8 * 6.283; ctx.fillStyle = i % 2 ? '#3B2E5A' : '#2F284B'; ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = 2.5; rr(Math.cos(ang) * (tb.r - 10) - 16, Math.sin(ang) * (tb.r * 0.62) - 12, 32, 24, 8); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#3A2B5C'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, tb.r, tb.r * 0.62, 0, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,210,63,0.10)'; ctx.beginPath(); ctx.ellipse(0, 0, tb.r - 26, tb.r * 0.62 - 20, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('董事会会议桌 · 周期冲击环', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }
  // 互联网数据核心装饰
  if(v.cfg.coreDecor){
    ctx.save();
    ctx.fillStyle = 'rgba(139,92,246,0.14)'; ctx.beginPath(); ctx.arc(0, 0, 104, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#8B5CF6'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 24; ctx.beginPath(); ctx.arc(0, 0, 92, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#2B2350'; ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4; rr(-34, -34, 68, 68, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22D3EE'; ctx.font = '900 28px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('核', 0, 2);
    ctx.font = '800 12px ' + FONT; ctx.fillStyle = '#C4B5FD'; ctx.fillText('感染数据核心', 0, 62);
    ctx.restore();
  }
  // 流水线
  for(const cv of v.conveyors){
    ctx.save();
    ctx.fillStyle = 'rgba(255,159,28,0.13)'; ctx.fillRect(left, cv.y - cv.h / 2, right - left, cv.h);
    ctx.strokeStyle = 'rgba(255,159,28,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([18, 10]);
    ctx.beginPath(); ctx.moveTo(left, cv.y - cv.h / 2); ctx.lineTo(right, cv.y - cv.h / 2); ctx.moveTo(left, cv.y + cv.h / 2); ctx.lineTo(right, cv.y + cv.h / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,159,28,0.50)'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const step = 150, arrow = cv.dir > 0 ? '→' : '←';
    const start = Math.floor(left / step) * step;
    for(let x = start; x <= right; x += step) ctx.fillText(arrow + ' 流水线 ' + arrow, x + (t * cv.dir * cv.speed * 0.6 % step + step) % step, cv.y);
    ctx.restore();
  }
  // 危险电路板
  for(const z of v.circuits){
    ctx.save();
    ctx.strokeStyle = v.circuitT < 1.0 ? '#FFF3BF' : 'rgba(255,210,63,0.65)'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,210,63,0.10)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,63,0.75)'; ctx.font = '900 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('电', z.x, z.y);
    ctx.restore();
  }
  // 乱码区
  for(const z of v.glitchZones){
    ctx.save();
    ctx.fillStyle = 'rgba(139,92,246,0.15)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(168,85,247,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([7, 8]); ctx.lineDashOffset = t * 18; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(196,181,253,0.6)'; ctx.font = '900 28px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for(let i=0;i<5;i++){ const a = i * 1.7 + z.x * 0.01; ctx.fillText(z.glyph || '#', z.x + Math.cos(a) * z.r * 0.55, z.y + Math.sin(a) * z.r * 0.5); }
    ctx.font = '800 12px ' + FONT; ctx.fillStyle = '#C4B5FD'; ctx.fillText('乱码区 · 减速', z.x, z.y + z.r - 14);
    ctx.restore();
  }
  // 断电区域
  for(const z of v.powerZones){
    ctx.save();
    const a = 0.35 + 0.12 * Math.sin(t * 22);
    ctx.fillStyle = 'rgba(12,10,28,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#C4B5FD'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('断电区 · 设施失效', z.x, z.y);
    ctx.restore();
  }
  // 遮阳伞安全区
  for(const z of v.safeZones){
    ctx.save();
    const safeP = v45InSafeZone(G.player.x, G.player.y);
    ctx.fillStyle = safeP ? 'rgba(46,211,183,0.18)' : 'rgba(46,211,183,0.10)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2ED3B7'; ctx.lineWidth = 4; ctx.setLineDash([11, 8]); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    // 遮阳伞
    ctx.translate(z.x, z.y); ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 34); ctx.stroke();
    for(let i=0;i<6;i++){
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.arc(0, -38, 56, Math.PI + i * 0.5236, Math.PI + (i + 1) * 0.5236); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#FFFFFF' : '#2ED3B7'; ctx.fill(); ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = '#0F766E'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('遮阳伞安全区', 0, 56);
    ctx.restore();
  }
  // 出口 / 安全区光圈
  for(const ex of v.exits){
    ctx.save();
    ctx.fillStyle = ex.active ? 'rgba(34,211,238,0.16)' : 'rgba(120,120,140,0.10)';
    ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = ex.active ? '#22D3EE' : '#6B7280'; ctx.lineWidth = 5; ctx.setLineDash(ex.active ? [] : [10, 8]);
    ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    if(ex.active){ ctx.strokeStyle = 'rgba(34,211,238,' + (0.4 + 0.3 * Math.sin(t * 4)).toFixed(2) + ')'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r - 14, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
  // 任务设施底部提示圈
  for(const o of v.objects){
    if(o.dead) continue;
    if(o.kind === 'portal'){
      const d = Math.hypot(G.player.x - o.x, G.player.y - o.y);
      ctx.save();
      ctx.strokeStyle = o.channeling ? '#22D3EE' : 'rgba(139,92,246,0.6)'; ctx.lineWidth = o.channeling ? 5 : 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 36;
      ctx.beginPath(); ctx.arc(o.x, o.y, 88, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    } else {
      const d = Math.hypot(G.player.x - o.x, G.player.y - o.y);
      ctx.save();
      ctx.strokeStyle = d < 120 ? '#FFD23F' : 'rgba(255,255,255,0.20)'; ctx.lineWidth = d < 120 ? 4 : 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(o.x, o.y, 100, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      if(d < 120){ ctx.fillStyle = 'rgba(255,210,63,0.06)'; ctx.beginPath(); ctx.arc(o.x, o.y, 100, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
  }
  // 保护目标底座
  if(v.struct && !v.struct.dead){
    const s = v.struct;
    ctx.save();
    ctx.fillStyle = 'rgba(77,150,255,0.10)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 34, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(77,150,255,0.7)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = t * 20; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 34, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
}

/* ==================== 战斗世界：实体层 ==================== */
function v45DrawBossExtras(){
  const v = G && G.v45; if(!v) return;
  const b = v.bossV45 || G.boss; if(!b || b.dead) return;
  const def = b.v45Def || V45_BOSSES[b.v45BossId]; if(!def) return;
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(G.clock * 6);
  ctx.strokeStyle = def.color || '#FFD23F'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -G.clock * 40;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 16, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  v45Txt(def.name, b.x, b.y - b.r - 24, 17, '#FFFFFF', 900, 'center', '#141414', 5);
  v45Txt('第 ' + (b.v45Phase || 1) + ' 阶段 · ' + ((def.phases[(b.v45Phase || 1) - 1] || {}).name || ''), b.x, b.y - b.r - 46, 12, '#FFD23F', 800, 'center', '#141414', 4);
}
function v45DrawWorld(left, right, top, bottom){
  const v = G && G.v45; if(!v || v.finished) return;
  const p = G.player, t = G.clock;
  // 海浪：预警与浪墙
  if(v.wave){
    const w = v.wave;
    const sl = G.cam.x - W / 2, st = G.cam.y - H / 2;
    if(w.state === 'warn'){
      const rem = Math.max(0, w.warnDur - w.t);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.18 * Math.sin(t * 16);
      ctx.fillStyle = '#0EA5E9'; ctx.fillRect(sl, st, 74, H);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#E0F7FF'; ctx.font = '900 ' + Math.round(Math.min(28, W * 0.055)) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.save(); ctx.translate(sl + 37, st + H * 0.52); ctx.rotate(-Math.PI / 2); ctx.fillText('→ → 海浪 ' + rem.toFixed(1) + 's → →', 0, 0); ctx.restore();
      ctx.restore();
    } else if(w.state === 'active'){
      ctx.save();
      const bandW = 160;
      const g = ctx.createLinearGradient(w.x - bandW / 2, 0, w.x + bandW / 2, 0);
      g.addColorStop(0, 'rgba(14,165,233,0)'); g.addColorStop(0.32, 'rgba(14,165,233,0.55)'); g.addColorStop(0.5, 'rgba(125,211,252,0.78)'); g.addColorStop(0.68, 'rgba(14,165,233,0.55)'); g.addColorStop(1, 'rgba(14,165,233,0)');
      ctx.fillStyle = g; ctx.fillRect(w.x - bandW / 2, top - 80, bandW, bottom - top + 160);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5; ctx.beginPath();
      for(let y = top - 80; y <= bottom + 80; y += 22){ const xx = w.x + Math.sin(t * 16 + y * 0.05) * 34; if(y === top - 80) ctx.moveTo(xx, y); else ctx.lineTo(xx, y); }
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 34px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.save(); ctx.globalAlpha = 0.85; for(let i=0;i<5;i++){ const yy = top + ((i * 170 + t * 220) % Math.max(1, bottom - top)); ctx.fillText('浪', w.x + Math.sin(t * 8 + i) * 24, yy); } ctx.restore();
      ctx.restore();
    }
  }
  // 收集物
  for(const pk of v.pickups){
    if(pk.dead) continue;
    ctx.save(); ctx.translate(pk.x, pk.y + Math.sin(t * 3 + pk.id) * 4);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5 + pk.id);
    ctx.fillStyle = pk.color || '#FFD23F'; ctx.globalAlpha = 0.18 + 0.12 * pulse;
    ctx.beginPath(); ctx.arc(0, 0, 34 + 6 * pulse, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = pk.kind === 'bonus' ? '#2B2344' : '#FFFFFF'; ctx.strokeStyle = pk.color || '#FFD23F'; ctx.lineWidth = 4;
    rr(-23, -23, 46, 46, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pk.kind === 'bonus' ? (pk.color || '#FFD23F') : (pk.color || '#FFD23F'); ctx.font = '900 24px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pk.glyph || '物', 0, 1);
    ctx.restore();
    const lb = v45PickupLabel(pk);
    if(lb) v45Txt(lb, pk.x, pk.y + 38, 11, '#FFFFFF', 800, 'center', 'rgba(0,0,0,0.65)', 4);
  }
  // 互动设施 / 炮台
  for(const m of v.mechs){
    if(m.type === 'coffee' || m.type === 'vending' || m.type === 'stall'){
      ctx.save(); ctx.translate(m.x, m.y);
      const ready = !m.used, pulse = 0.5 + 0.5 * Math.sin(t * 4 + m.x * 0.02);
      if(ready){ ctx.strokeStyle = m.color; ctx.globalAlpha = 0.35 + 0.3 * pulse; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 44 + 5 * pulse, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 30, 28, 9, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = m.used ? '#6B7280' : m.color; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; rr(-26, -32, 52, 62, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = m.used ? '#D1D5DB' : '#FFFFFF'; ctx.font = '900 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(m.glyph, 0, 0);
      if(m.used){ ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-15, -18); ctx.lineTo(15, 18); ctx.moveTo(15, -18); ctx.lineTo(-15, 18); ctx.stroke(); }
      if(m.useT > 0){ ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 50, -1.57, -1.57 + 6.283 * (m.useT / 0.4)); ctx.stroke(); }
      ctx.restore();
      v45Txt(m.label + (m.used ? '（已使用）' : (v45InPowerZone(m.x, m.y) ? '（断电）' : '')), m.x, m.y + 48, 12, m.used ? '#9CA3AF' : '#FFFFFF', 800, 'center', '#141414', 4);
    } else if(m.type === 'cannon' || m.type === 'turret'){
      ctx.save(); ctx.translate(m.x, m.y);
      const ang = Math.atan2(p.y - m.y, p.x - m.x);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 20, 26, 9, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = m.off ? '#4B5563' : (m.type === 'cannon' ? '#B45309' : '#4C1D95'); ctx.strokeStyle = '#141414'; ctx.lineWidth = 4;
      rr(-20, -18, 40, 38, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(Math.cos(ang) * 30, Math.sin(ang) * 30); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('炮', 0, 6);
      ctx.restore();
      v45Txt(m.off ? '断电中' : (m.type === 'cannon' ? '文件炮台' : '文件炮塔'), m.x, m.y + 38, 11, m.off ? '#C4B5FD' : '#FFFFFF', 800, 'center', '#141414', 4);
    }
  }
  if(v.hellServer){
    const s = v.hellServer;
    ctx.save(); ctx.translate(s.x, s.y);
    const warn = s.t < 1.0;
    ctx.fillStyle = warn ? 'rgba(255,107,53,' + (0.2 + 0.15 * Math.sin(t * 18)).toFixed(2) + ')' : 'rgba(255,107,53,0.10)';
    ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = warn ? '#FFD23F' : '#FF6B35'; ctx.lineWidth = warn ? 5 : 3; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#3B1E1E'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; rr(-32, -40, 64, 74, 10); ctx.fill(); ctx.stroke();
    for(let i=0;i<4;i++){ ctx.fillStyle = i % 2 ? '#FF6B35' : '#FFD23F'; ctx.fillRect(-22, -28 + i * 14, 44, 7); }
    ctx.restore();
    v45Txt('过载服务器', s.x, s.y + 48, 12, '#FFD23F', 800, 'center', '#141414', 4);
  }
  // 可破坏目标 / 传送门
  for(const o of v.objects){
    if(o.dead) continue;
    ctx.save(); ctx.translate(o.x, o.y + (o.hitFx > 0 ? Math.sin(t * 80) * 3 : 0));
    if(o.kind === 'portal'){
      const pulse = 0.5 + 0.5 * Math.sin(t * 5 + o.id);
      ctx.fillStyle = 'rgba(139,92,246,0.20)'; ctx.beginPath(); ctx.arc(0, 0, 56 + 6 * pulse, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#8B5CF6'; ctx.lineWidth = 5; rr(-o.r, -o.r, o.r * 2, o.r * 2, 18); ctx.fillStyle = '#2B174D'; ctx.fill(); ctx.stroke();
      ctx.save(); ctx.rotate(t * 1.6); ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, o.r - 10, 0.2, 1.7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, o.r - 10, 3.4, 4.9); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#E9D5FF'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('门', 0, 1);
      if(o.channel > 0){
        ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(-44, -o.r - 30, 88, 14, 7); ctx.fill();
        ctx.fillStyle = '#22D3EE'; rr(-42, -o.r - 28, 84 * Math.min(1, o.channel / o.channelTime), 10, 5); ctx.fill();
      }
      ctx.restore();
      v45Txt(o.channeling ? ('关闭中 ' + Math.round(o.channel / o.channelTime * 100) + '%') : '靠近读条关闭', o.x, o.y + o.r + 22, 12, o.channeling ? '#22D3EE' : '#FFFFFF', 800, 'center', '#141414', 4);
      continue;
    }
    const isSafe = o.kind === 'safe', isTerm = o.kind === 'terminal', isVirus = o.kind === 'virus';
    const base = isVirus ? '#4C1D95' : (isSafe ? '#3730A3' : (isTerm ? '#1E3A5F' : '#475569'));
    const acc = isVirus ? '#C084FC' : (isSafe ? '#FFD23F' : (isTerm ? '#FFD23F' : '#4D96FF'));
    if(isVirus){
      ctx.save(); ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5); ctx.fillStyle = 'rgba(239,68,68,0.10)'; ctx.beginPath(); ctx.arc(0, 0, 205, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(239,68,68,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.lineDashOffset = t * 26; ctx.beginPath(); ctx.arc(0, 0, 205, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    ctx.fillStyle = base; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; rr(-o.r, -o.r, o.r * 2, o.r * 2, 12); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = acc; ctx.lineWidth = 3; rr(-o.r + 5, -o.r + 5, o.r * 2 - 10, o.r * 2 - 10, 8); ctx.stroke();
    ctx.fillStyle = isVirus ? '#F5D0FE' : '#FFFFFF'; ctx.font = '900 ' + Math.round(o.r * 0.75) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isVirus ? '病' : (isSafe ? '柜' : (isTerm ? '终' : '印')), 0, 1);
    if(o.hitFx > 0){ ctx.fillStyle = 'rgba(255,255,255,' + (o.hitFx / 0.2 * 0.45).toFixed(2) + ')'; rr(-o.r, -o.r, o.r * 2, o.r * 2, 12); ctx.fill(); }
    ctx.restore();
    // 血条
    const bw = 76, k = Math.max(0, o.hp / o.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(o.x - bw / 2, o.y - o.r - 18, bw, 9, 4); ctx.fill();
    ctx.fillStyle = k > 0.35 ? acc : '#EF4444'; rr(o.x - bw / 2 + 1, o.y - o.r - 17, Math.max(0, (bw - 2) * k), 7, 3); ctx.fill();
    v45Txt(o.label || v45ObjectLabel(o.kind), o.x, o.y + o.r + 18, 12, '#FFFFFF', 800, 'center', '#141414', 4);
    v45Txt('靠近自动摧毁 · ' + Math.ceil(o.hp) + '/' + o.maxHp, o.x, o.y + o.r + 34, 10.5, '#FFE9A8', 700, 'center', '#141414', 3.5);
  }
  // 保护目标
  if(v.struct && !v.struct.dead){
    const s = v.struct, isCore = s.kind === 'core', isServer = s.kind === 'server';
    ctx.save(); ctx.translate(s.x + (s.flash > 0 ? Math.sin(t * 90) * 3 : 0), s.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, s.r * 0.72, s.r * 0.95, s.r * 0.32, 0, 0, 6.283); ctx.fill();
    if(isServer || isCore){
      ctx.fillStyle = isCore ? '#3B2E5A' : '#1F2937'; ctx.strokeStyle = isCore ? '#FFD23F' : '#4D96FF'; ctx.lineWidth = 5; rr(-s.r, -s.r * 1.15, s.r * 2, s.r * 2.2, 12); ctx.fill(); ctx.stroke();
      for(let i=0;i<4;i++){ ctx.fillStyle = i % 2 ? (isCore ? '#FFD23F' : '#22C55E') : '#22D3EE'; ctx.fillRect(-s.r + 10, -s.r + 8 + i * 14, s.r * 2 - 20, 7); }
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.round(s.r * 0.72) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(isCore ? '核' : '服', 0, 8);
    } else {
      ctx.fillStyle = '#8B5E3C'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; rr(-s.r, -s.r * 0.5, s.r * 2, s.r * 1.25, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E0F2FE'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3; rr(-s.r * 0.55, -s.r * 1.15, s.r * 1.1, s.r * 0.86, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4D96FF'; ctx.font = '900 ' + Math.round(s.r * 0.55) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('工', 0, -s.r * 0.72);
    }
    if(s.flash > 0){ ctx.fillStyle = 'rgba(255,60,60,' + (s.flash / 0.18 * 0.45).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(0, 0, s.r + 16, 0, 6.283); ctx.fill(); }
    ctx.restore();
    const bw = 126, k = Math.max(0, s.hp / s.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.60)'; rr(s.x - bw / 2, s.y - s.r - 38, bw, 15, 7); ctx.fill();
    ctx.fillStyle = k > 0.4 ? '#4D96FF' : '#EF4444'; rr(s.x - bw / 2 + 2, s.y - s.r - 36, Math.max(0, (bw - 4) * k), 11, 5); ctx.fill();
    v45Txt(s.name + ' ' + Math.ceil(s.hp) + '/' + s.maxHp, s.x, s.y + s.r + 24, 12.5, '#FFFFFF', 800, 'center', '#141414', 4.5);
  }
  // 救援 NPC
  for(const n of v.npcs){
    if(n.dead) continue;
    ctx.save(); ctx.translate(n.x, n.y + Math.sin(t * 3 + n.x) * 2);
    if(n.rescued){ ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 21, 24, 8, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = n.flash > 0 ? '#FFFFFF' : n.color; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, n.r, 0, 6.283); ctx.fill(); ctx.stroke();
    // 嘴巴
    ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.ellipse(0, 8, 9, 5, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(-7, -5, 2.6, 0, 6.283); ctx.arc(7, -5, 2.6, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n.rescued ? '♥' : n.glyph, 0, -4);
    if(n.rescuing && !n.rescued){
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 34, -1.57, 4.71); ctx.stroke();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 34, -1.57, -1.57 + 6.283 * Math.min(1, n.progress / n.rescueTime)); ctx.stroke();
    }
    ctx.restore();
    const bw = 64, k = Math.max(0, n.hp / n.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(n.x - bw / 2, n.y - n.r - 22, bw, 8, 4); ctx.fill();
    ctx.fillStyle = '#22C55E'; rr(n.x - bw / 2 + 1, n.y - n.r - 21, Math.max(0, (bw - 2) * k), 6, 3); ctx.fill();
    v45Txt(n.name + (n.rescued ? ' · 已获救' : ''), n.x, n.y - n.r - 36, 12, n.rescued ? '#86EFAC' : '#FFFFFF', 800, 'center', '#141414', 4);
    if(!n.rescued && Math.hypot(p.x - n.x, p.y - n.y) < 110) v45Txt(n.rescuing ? '救援中…' : '靠近停留 2 秒救援', n.x, n.y + n.r + 22, 11.5, '#FFD23F', 800, 'center', '#141414', 4);
  }
  // 护送对象 + 终点
  if(v.escort && !v.escort.dead){
    const e = v.escort;
    ctx.save();
    ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.arc(e.targetX, e.targetY, e.targetR, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,210,63,0.10)'; ctx.beginPath(); ctx.arc(e.targetX, e.targetY, e.targetR, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#FFD23F'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('王座终点', e.targetX, e.targetY);
    // 方向提示
    const ang = Math.atan2(e.targetY - p.y, e.targetX - p.x);
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.targetX, e.targetY); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.save(); ctx.translate(e.x, e.y + Math.sin(t * 3) * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 25, 28, 9, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = e.flash > 0 ? '#FFFFFF' : e.color; ctx.strokeStyle = '#141414'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 6.283); ctx.fill(); ctx.stroke();
    // 皇冠
    ctx.fillStyle = '#FFD23F'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, -e.r - 2); ctx.lineTo(-10, -e.r - 18); ctx.lineTo(-2, -e.r - 8); ctx.lineTo(5, -e.r - 20); ctx.lineTo(12, -e.r - 8); ctx.lineTo(18, -e.r - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#141414'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.glyph, 0, 1);
    ctx.restore();
    v45Txt(e.name + (e.arrived ? ' · 已抵达' : ' · 跟随你'), e.x, e.y - e.r - 34, 13, '#FFD23F', 900, 'center', '#141414', 4.5);
    const bw = 80, k = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(e.x - bw / 2, e.y - e.r - 24, bw, 8, 4); ctx.fill();
    ctx.fillStyle = k > 0.5 ? '#22C55E' : '#EF4444'; rr(e.x - bw / 2 + 1, e.y - e.r - 23, Math.max(0, (bw - 2) * k), 6, 3); ctx.fill();
  }
  // 出口
  for(const ex of v.exits){
    if(ex.active){
      ctx.save(); ctx.translate(ex.x, ex.y);
      ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 6; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.arc(0, 0, ex.r * 0.72, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#22D3EE'; ctx.font = '900 30px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('门', 0, 0);
      ctx.restore();
      v45Txt(ex.label + ' · 进入区域', ex.x, ex.y - ex.r - 8, 14, '#22D3EE', 900, 'center', '#141414', 5);
    } else {
      v45Txt('🔒 ' + ex.label + '（完成前置目标后开启）', ex.x, ex.y - ex.r - 8, 12, '#CBD5E1', 800, 'center', '#141414', 4);
    }
  }
  // 脉冲环
  for(const q of v.pulses){
    ctx.save();
    ctx.globalAlpha = Math.max(0.1, Math.min(0.85, 1 - q.r / q.maxR));
    ctx.strokeStyle = q.color || '#FF3B30'; ctx.lineWidth = q.thickness || 28;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r + (q.thickness || 28) / 2, 0, 6.283); ctx.stroke();
    ctx.restore();
  }
  // 电流束 / 预警线
  for(const b of v.beams){
    const warnEnd = b.warn, activeEnd = b.warn + b.active;
    ctx.save();
    if(b.t < warnEnd){
      const k = b.t / b.warn;
      ctx.globalAlpha = 0.25 + 0.25 * (0.5 + 0.5 * Math.sin(t * 22));
      ctx.strokeStyle = b.color; ctx.lineWidth = b.width * 0.7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 60;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.setLineDash([]);
      const mx = (b.x1 + b.x2) / 2, my = (b.y1 + b.y2) / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; rr(mx - 34, my - 12, 68, 22, 8); ctx.fill();
      ctx.fillStyle = b.color; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚡ ' + Math.max(0, warnEnd - b.t).toFixed(1) + 's', mx, my);
    } else if(b.t < activeEnd){
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = b.color; ctx.lineWidth = b.width; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1);
      const steps = 8, dx = b.x2 - b.x1, dy = b.y2 - b.y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for(let i=1;i<steps;i++){ const k = i / steps, off = Math.sin(i * 2.3 + t * 50) * 14; ctx.lineTo(b.x1 + dx * k + nx * off, b.y1 + dy * k + ny * off); }
      ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(3, b.width * 0.22); ctx.stroke();
    }
    ctx.restore();
  }
  // 死亡爆炸预警
  for(const b of v.boomQueue){
    const k = 1 - Math.max(0, b.t / b.dur);
    ctx.save();
    ctx.fillStyle = 'rgba(255,59,48,' + (0.12 + 0.22 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#FFE066'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('爆', b.x, b.y);
    ctx.restore();
  }
}

/* ==================== 战斗 HUD ==================== */
function v45TaskCardMetrics(v, mob){
  const cardX = mob ? 8 : 12;
  const cardY = mob ? 100 : 104;
  const cardW = mob ? Math.min(W - 16, 306) : Math.min(300, Math.round(W * 0.28));
  let rows = v.objectives.length;
  let h = 5 + 14 + rows * 15 + 5;
  if(v.struct && !v.struct.dead) h += 16;
  if(v.stats.bonusTotal > 0) h += 12;
  if(v.modDef) h += 18;
  return { x:cardX, y:cardY, w:cardW, h };
}
function v45DrawObjectiveGuides(mob, tc){
  const v = G && G.v45, p = G.player; if(!v || !p || !v.pickups || v.finished) return;
  if(!(v.mode === 'story' || v.mode === 'hidden' || v.mode === 'dungeon')) return;
  const t = G.clock, camx = G.cam.x, camy = G.cam.y;
  const bossOn = !!(v.bossV45 && !v.bossV45.dead && v.bossV45.v45BossId);
  const topBound = mob ? Math.max(tc.y + tc.h + 12, bossOn ? 248 : 0) : (tc.y + tc.h + 16);
  const leftB = 30, rightB = W - 30, bottomB = H - 100;
  for(const o of v.objectives){
    if(o.done || o.type !== 'collect') continue;
    let best = null, bd = Infinity;
    for(const pk of v.pickups){
      if(!pk || pk.dead) continue;
      const hit = o.itemKind === 'treasure' ? (pk.kind === 'treasure') : (pk.kind === 'item' && pk.objKey === o.key);
      if(!hit) continue;
      const dd = Math.hypot(pk.x - p.x, pk.y - p.y);
      if(dd < bd){ bd = dd; best = pk; }
    }
    if(!best) continue;
    const sx = best.x - camx + W / 2, sy = best.y - camy + H / 2;
    const col = o.color || '#FFD23F', pulse = 0.5 + 0.5 * Math.sin(t * 6);
    const inside = sx > 26 && sx < W - 26 && sy > topBound && sy < bottomB;
    ctx.save();
    if(inside){
      ctx.globalAlpha = 0.55 + 0.35 * pulse; ctx.strokeStyle = col; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(sx, sy, 30 + 7 * pulse, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 0.85; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 42 + 10 * pulse, 0, 6.283); ctx.stroke();
    } else {
      const dx = sx - W / 2, dy = sy - H / 2, len = Math.hypot(dx, dy) || 1;
      const cx = W / 2, cy = (topBound + bottomB) / 2;
      let k = 1e9;
      if(dx > 0) k = Math.min(k, (rightB - cx) / dx); else if(dx < 0) k = Math.min(k, (leftB - cx) / dx);
      if(dy > 0) k = Math.min(k, (bottomB - cy) / dy); else if(dy < 0) k = Math.min(k, (topBound - cy) / dy);
      if(!isFinite(k) || k <= 0) k = 1;
      const ex = cx + dx * k, ey = cy + dy * k, ang = Math.atan2(dy, dx);
      ctx.globalAlpha = 0.22 + 0.15 * pulse; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(ex, ey, 23 + 5 * pulse, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
      // 向外的箭头
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.fillStyle = col; ctx.strokeStyle = '#141414'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(24 + 5 * pulse, 0); ctx.lineTo(9, -11); ctx.lineTo(9, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // 图标徽章
      ctx.fillStyle = 'rgba(17,15,34,0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ex, ey, 16, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.glyph || '物', ex, ey + 0.5);
      // 距离药丸
      const dtxt = Math.max(1, Math.round(bd / 10)) + 'm';
      const tw = v45FitTextW(dtxt, 10.5, 900) + 14;
      let ly = ey + 28; if(ly > bottomB - 6) ly = ey - 28;
      ctx.fillStyle = 'rgba(17,15,34,0.92)'; ctx.strokeStyle = hexA(col, 0.6); ctx.lineWidth = 1.5;
      rr(ex - tw / 2, ly - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 10.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(dtxt, ex, ly + 0.5);
    }
    ctx.restore();
  }
}
function v45DrawHUD(){
  const v = G && G.v45, p = G.player; if(!v || !p) return;
  const mob = W < 620, t = G.clock;
  // 顶部经验条已移到角色头顶血条右侧（见 drawPlayerOverheadHud）
  // 左上角色卡：头像 + 等级 + 角色名
  const cardX = 8, cardY = 14, cardW = Math.min(140, W - 150), cardH = 44;
  ctx.save();
  ctx.fillStyle = 'rgba(17,15,34,0.82)'; ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2; rr(cardX, cardY, cardW, cardH, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD23F'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cardX + 24, cardY + 22, 16, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#141414'; ctx.font = '900 11.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Lv' + p.level, cardX + 24, cardY + 23);
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45ClipText((G.char && G.char.name) || '打工人', cardW - 56, 12.5, 900), cardX + 48, cardY + 22);
  ctx.restore();
  // 关卡名 pill
  const stageTitle = v.mode === 'story' || v.mode === 'hidden' ? (v.stageId + ' · ' + v.cfg.name) : (v.mode === 'dungeon' ? ('随机秘境 · 第 ' + ((v.dungeon ? v.dungeon.index : 0) + 1) + ' 间') : ('BOSS 连战 · 第 ' + ((v.rush ? v.rush.index : 0) + 1) + '/3 场'));
  ctx.save();
  const tw = Math.min(mob ? W - 150 : 300, v45FitTextW(stageTitle, 16, 900) + 24);
  ctx.fillStyle = v.cfg.hidden ? '#7C3AED' : (v.cfg.isBoss ? '#B91C1C' : (v45ThemeColor(v.cfg.mapTheme) || '#4D96FF'));
  ctx.globalAlpha = 0.92; rr(cardX, cardY + cardH + 4, tw, 24, 12); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stageTitle, cardX + tw / 2, cardY + cardH + 16.5);
  ctx.restore();
  // 右上倒计时 + 暂停图标
  const pb = pauseBtnRect();
  const timerTxt = fmtTime(Math.max(0, v.mode === 'story' || v.mode === 'hidden' ? v.timeLeft : (v.dungeon && v.dungeon.elapsed ? v.dungeon.elapsed : v.elapsed)));
  const tW = mob ? 72 : 88, tX = W - tW - 12 - pb.r * 2 - 8, tY = 14;
  ctx.save();
  ctx.fillStyle = 'rgba(17,15,34,0.86)'; ctx.strokeStyle = v.timeLeft < 20 ? '#FF3B30' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; rr(tX, tY, tW, 36, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = v.timeLeft < 20 ? '#FF6B6B' : '#FFD23F'; ctx.font = '900 ' + (mob ? 16 : 18) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText((v.mode === 'story' || v.mode === 'hidden') ? timerTxt : ('⏱ ' + timerTxt), tX + tW / 2, tY + 19);
  // 暂停按钮
  ctx.fillStyle = 'rgba(17,15,34,0.86)'; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pb.cx, pb.cy, pb.r, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(pb.cx - 6, pb.cy - 8, 4, 16); ctx.fillRect(pb.cx + 2, pb.cy - 8, 4, 16);
  ctx.restore();
  // 金币/击杀小条
  if(!mob){ ctx.save(); ctx.fillStyle = '#FFD23F'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('G ' + G.gold + '  ·  击杀 ' + G.kills + '  ·  连杀 ' + G.combo, cardX + 4, cardY + cardH + 46); ctx.restore(); }
  // 任务卡（紧凑版：降低高度和宽度，减少对上方画面的遮挡）
  const tc = v45TaskCardMetrics(v, mob);
  ctx.save();
  ctx.fillStyle = 'rgba(17,15,34,0.74)'; ctx.strokeStyle = v.cfg.hidden ? 'rgba(196,181,253,0.45)' : 'rgba(255,210,63,0.32)'; ctx.lineWidth = 1.5; rr(tc.x, tc.y, tc.w, tc.h, 10); ctx.fill(); ctx.stroke();
  const tcTitle = (v.mode === 'story' || v.mode === 'hidden' ? '主线目标' : (v.mode === 'rush' ? '连战目标' : '秘境目标'));
  ctx.fillStyle = v.cfg.hidden ? '#C4B5FD' : '#FFD23F'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('◎ ' + tcTitle, tc.x + 9, tc.y + 11);
  // 三星星级预览
  const curStars = (v.mode === 'story' || v.mode === 'hidden') ? (1 + (v45EvalStar2(v) ? 1 : 0) + ((v45EvalStar2(v) && v45EvalStar3(v)) ? 1 : 0)) : 0;
  if(curStars){ ctx.textAlign = 'right'; ctx.fillStyle = '#FFD23F'; ctx.font = '900 10px ' + FONT; ctx.fillText(v45StarsText(curStars, 3), tc.x + tc.w - 8, tc.y + 11); }
  let yy = tc.y + 5 + 14;
  for(const o of v.objectives){
    ctx.save();
    ctx.fillStyle = o.done ? '#22C55E' : 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(tc.x + 13, yy + 7, 4.8, 0, 6.283); ctx.fill();
    ctx.fillStyle = o.done ? '#FFFFFF' : '#FFD23F'; ctx.font = '900 8px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.done ? '✓' : '·', tc.x + 13, yy + 7.5);
    ctx.textAlign = 'left'; ctx.fillStyle = o.done ? '#86EFAC' : '#FFFFFF'; ctx.font = '800 11px ' + FONT;
    const prog = v45ObjText(o);
    const maxLabelW = tc.w - 30 - 66;
    ctx.fillText(v45ClipText(o.label, maxLabelW, 11, 800), tc.x + 22, yy + 7);
    ctx.textAlign = 'right'; ctx.fillStyle = o.done ? '#86EFAC' : '#FFD23F'; ctx.font = '800 10.5px ' + FONT;
    ctx.fillText(prog, tc.x + tc.w - 8, yy + 7);
    ctx.restore();
    yy += 15;
  }
  if(v.struct && !v.struct.dead){
    const s = v.struct, bw = tc.w - 18, k = clamp(s.hp / s.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(tc.x + 9, yy + 2, bw, 10, 5); ctx.fill();
    ctx.fillStyle = k > 0.4 ? '#4D96FF' : '#EF4444'; rr(tc.x + 11, yy + 4, Math.max(0, (bw - 4) * k), 6, 3); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.name + ' ' + Math.ceil(s.hp) + '/' + s.maxHp, tc.x + tc.w / 2, yy + 7.5, tc.w - 16);
    yy += 16;
  }
  if(v.stats.bonusTotal > 0){
    ctx.fillStyle = v.stats.bonusCollected >= v.stats.bonusTotal ? '#86EFAC' : '#FFD23F'; ctx.font = '800 9.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('★ 额外挑战物：' + Math.min(v.stats.bonusCollected, v.stats.bonusTotal) + ' / ' + v.stats.bonusTotal, tc.x + 9, yy + 6);
    yy += 12;
  }
  if(v.modDef){
    ctx.fillStyle = v.modDef.color || '#FFD23F'; ctx.font = '700 9.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const modShort = { enemyFast:'敌人移速翻倍', twoWeapons:'仅前两把武器生效', deathBoom:'击杀后延迟爆炸', xpDoubleHalfHp:'经验×2 · 最大生命减半', fileRain:'当心文件雨落点', dangerZones:'避开随机危险区', doubleElites:'精英数量翻倍', calm:'无额外异变' };
    const mt = '异变·' + v.modDef.name + '：' + (modShort[v.modDef.id] || v.modDef.tip);
    ctx.fillText(v45ClipText(mt, tc.w - 18, 9.5, 700), tc.x + 9, yy + 8);
    yy += 18;
  }
  ctx.restore();
  // 未完成收集目标的方向指引（屏幕内脉冲圈 / 屏幕边缘箭头 + 距离）
  try{ v45DrawObjectiveGuides(mob, tc); }catch(err){}
  // 电梯楼层 / 波次信息
  let statusY = tc.y + tc.h + 8;
  if(v.elevator){
    const s = '▲ 电梯第 ' + v.elevator.floor + ' 层';
    ctx.save(); ctx.fillStyle = 'rgba(17,15,34,0.82)'; const sw = v45FitTextW(s, 12, 900) + 22; rr(tc.x, statusY, sw, 24, 12); ctx.fill();
    ctx.fillStyle = '#FFD23F'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, tc.x + sw / 2, statusY + 12.5); ctx.restore();
    statusY += 28;
  }
  if(v.wave){
    const w = v.wave; let s = '', col = '#22D3EE', bg = 'rgba(8,47,73,0.88)';
    if(w.state === 'idle'){ s = '🌊 下一轮海浪：' + Math.max(0, w.nextT).toFixed(1) + 's（躲进遮阳伞）'; }
    else if(w.state === 'warn'){ s = '⚠ 海浪预警 ' + Math.max(0, w.warnDur - w.t).toFixed(1) + 's → 立刻进入遮阳伞安全区！'; col = '#FFFFFF'; bg = 'rgba(220,38,38,0.92)'; }
    else { s = '🌊 海浪经过中！远离浪墙 / 留在遮阳伞内'; col = '#E0F7FF'; bg = 'rgba(2,132,199,0.92)'; }
    const fs = w.state === 'idle' ? 11.5 : 12.5;
    ctx.save(); ctx.fillStyle = bg; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    const maxW = W - tc.x - 12, sw = Math.min(maxW, v45FitTextW(s, fs, 900) + 22);
    rr(tc.x, statusY, sw, 26, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.font = '900 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(v45ClipText(s, sw - 16, fs, 900), tc.x + sw / 2, statusY + 13.5); ctx.restore();
    statusY += 30;
  }
  // BOSS 血条
  const b = v.bossV45 || G.boss;
  if(b && !b.dead && b.v45BossId){
    const def = b.v45Def || V45_BOSSES[b.v45BossId] || { name:'BOSS', color:'#FF3B30', phases:[] };
    const ph = b.v45Phase || 1;
    const bw = Math.min(460, W - 28), bx = W / 2 - bw / 2;
    let by = mob ? Math.max(tc.y + tc.h + 12, 208) : 64;
    if(v.elevator) by = mob ? by + 0 : by;
    // 若与任务卡下方状态条重叠，改到下方
    if(mob && statusY > by) by = statusY + 6;
    ctx.save();
    ctx.fillStyle = 'rgba(17,15,34,0.90)'; ctx.strokeStyle = def.color || '#FF3B30'; ctx.lineWidth = 3; rr(bx, by, bw, 32, 12); ctx.fill(); ctx.stroke();
    const k = clamp(b.hp / b.maxHp, 0, 1);
    const grd = ctx.createLinearGradient(bx, 0, bx + bw, 0); grd.addColorStop(0, def.color || '#FF3B30'); grd.addColorStop(1, '#FFD23F');
    ctx.fillStyle = grd; rr(bx + 4, by + 4, Math.max(0, (bw - 8) * k), 24, 8); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const phName = (def.phases[ph - 1] || {}).name || '';
    const bt = def.name + ' · 第' + ph + '阶段 ' + phName + ' · ' + Math.ceil(b.hp) + '/' + b.maxHp;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(v45ClipText(bt, bw - 20, 13, 900), W / 2, by + 16.5);
    ctx.fillText(v45ClipText(bt, bw - 20, 13, 900), W / 2, by + 16.5);
    ctx.restore();
  }
  // 技能/武器栏（底部居中，显眼且避开屏幕底边）
  const wcSw = mob ? 32 : 38, wcGap = mob ? 5 : 7, wcPad = mob ? 7 : 9;
  const wList = p.weapons.slice(0, 4).filter(w => WEAPONS[w.id]);
  if(wList.length){
    const wcTotal = wList.length * wcSw + (wList.length - 1) * wcGap;
    const wcPanelW = wcTotal + wcPad * 2, wcPanelH = wcSw + wcPad * 2;
    const wcX = W / 2 - wcPanelW / 2, wcY = H - (mob ? 112 : 100);
    ctx.save();
    ctx.fillStyle = 'rgba(15,12,28,0.80)'; rr(wcX, wcY, wcPanelW, wcPanelH, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,122,0.5)'; ctx.lineWidth = 1.6; rr(wcX, wcY, wcPanelW, wcPanelH, 16); ctx.stroke();
    for(let i = 0; i < wList.length; i++){
      const w = wList[i], wd = WEAPONS[w.id], bx = wcX + wcPad + i * (wcSw + wcGap), by = wcY + wcPad;
      ctx.fillStyle = w.disabledT > 0 ? 'rgba(30,26,44,0.94)' : 'rgba(18,15,34,0.96)';
      rr(bx, by, wcSw, wcSw, 9); ctx.fill();
      ctx.strokeStyle = w.evolved ? '#FFD23F' : hexA(wd.color || '#FFD23F', 0.9); ctx.lineWidth = w.evolved ? 2.2 : 1.8;
      rr(bx, by, wcSw, wcSw, 9); ctx.stroke();
      ctx.fillStyle = w.disabledT > 0 ? '#6F6A86' : (wd.color || '#FFD23F');
      ctx.font = '900 ' + Math.round(wcSw * 0.5) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(wd.glyph || '技', bx + wcSw / 2, by + wcSw * 0.45);
      const lvT = w.evolved ? '★' : ('Lv' + w.lvl);
      ctx.font = '800 ' + (mob ? 8 : 8.5) + 'px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(10,8,20,0.92)';
      ctx.strokeText(lvT, bx + wcSw - 3, by + wcSw - 6);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(lvT, bx + wcSw - 3, by + wcSw - 6);
    }
    ctx.restore();
  }
  // 技能按钮 / 摇杆
  if(G.char && G.char.hasSkill){
    const sb = skillBtnRect(), ch = G.char, ready = p.skillCd <= 0, isTouch = ('ontouchstart' in window) || W < 700;
    ctx.save();
    ctx.beginPath(); ctx.arc(sb.cx, sb.cy, sb.r + 4, 0, 6.283); ctx.fillStyle = 'rgba(15,12,28,0.82)'; ctx.fill();
    if(ready){
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
      ctx.strokeStyle = 'rgba(255,226,122,' + (0.35 + 0.45 * pulse) + ')'; ctx.lineWidth = 3 + pulse * 2;
      ctx.beginPath(); ctx.arc(sb.cx, sb.cy, sb.r + 7 + pulse * 5, 0, 6.283); ctx.stroke();
      if(G.skillReadyPulse > 0){ ctx.strokeStyle = 'rgba(255,255,255,' + (G.skillReadyPulse / 0.7) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(sb.cx, sb.cy, sb.r + 10 + (1 - G.skillReadyPulse / 0.7) * 26, 0, 6.283); ctx.stroke(); }
    }
    ctx.strokeStyle = ready ? '#FFD23F' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = ready ? 3 : 2; ctx.beginPath(); ctx.arc(sb.cx, sb.cy, sb.r + 4, 0, 6.283); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(sb.cx, sb.cy, sb.r, 0, 6.283); ctx.clip();
    ctx.fillStyle = hexA(ch.color || '#A855F7', 0.3); ctx.fillRect(sb.cx - sb.r, sb.cy - sb.r, sb.r * 2, sb.r * 2);
    ctx.globalAlpha = ready ? 1 : 0.45;
    const sd = drawCharArt(ch.id, 'skill', sb.cx, sb.cy, sb.r * 2, sb.r * 2, { fallbackGlyph: ch.glyph, fallbackColor: ch.color });
    if(!sd){ ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch.glyph, sb.cx, sb.cy); }
    ctx.restore();
    if(!ready){
      const k = clamp(p.skillCd / (p.skillCdMax || ch.skillCd || 12), 0, 1);
      ctx.beginPath(); ctx.moveTo(sb.cx, sb.cy); ctx.arc(sb.cx, sb.cy, sb.r - 1, -1.5708, -1.5708 + 6.283 * k); ctx.closePath(); ctx.fillStyle = 'rgba(8,6,18,0.62)'; ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.skillCd.toFixed(1), sb.cx, sb.cy + 1);
    }
    // 触屏隐藏键盘 E 提示，只保留“技能就绪 / 冷却”状态文字
    const capTxt = ready ? (isTouch ? '技能就绪' : '技能 E · 就绪') : ('冷却 ' + p.skillCd.toFixed(1) + 's');
    ctx.font = '800 10.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,20,0.75)'; ctx.strokeText(capTxt, sb.cx, sb.cy + sb.r + 14);
    ctx.fillStyle = ready ? '#FFE27A' : '#C4B5FD'; ctx.fillText(capTxt, sb.cx, sb.cy + sb.r + 14);
    ctx.restore();
  }
  if(getSet().joyMode === 'fixed' && !joy.on){
    const a = fixedJoyAnchor();
    ctx.beginPath(); ctx.arc(a.x, a.y, 46, 0, 6.283); ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(a.x, a.y, 20, 0, 6.283); ctx.fillStyle = 'rgba(20,20,30,0.28)'; ctx.fill();
  }
  if(joy.on){
    ctx.beginPath(); ctx.arc(joy.bx, joy.by, 46, 0, 6.283); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    const jdx = joy.x - joy.bx, jdy = joy.y - joy.by, jl = Math.hypot(jdx, jdy), jm = jl > 46 ? 46 / jl : 1;
    ctx.beginPath(); ctx.arc(joy.bx + jdx * jm, joy.by + jdy * jm, 20, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
  }
  // 横幅与中心提示
  const baseY = mob ? Math.min(H * 0.42, Math.max(tc.y + tc.h + 120, H * 0.30)) : Math.max(H * 0.24, tc.y + tc.h + 64);
  let bnIdx = 0;
  for(const bn of G.banners){
    const k = 1 - bn.life / bn.dur, sc = k < 0.12 ? 0.8 + 0.2 * (k / 0.12) : 1;
    const bnY = baseY + bnIdx * (mob ? 32 : 38); bnIdx++;
    ctx.save(); ctx.globalAlpha = Math.min(1, bn.life * 3); ctx.translate(W / 2, bnY); ctx.scale(sc, sc);
    const fs = v45FitSize(bn.text, W * 0.86, mob ? 24 : 32, 900);
    ctx.font = '900 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(6, fs * 0.26); ctx.strokeStyle = '#141414'; ctx.strokeText(bn.text, 0, 0); ctx.fillStyle = '#FFD23F'; ctx.fillText(bn.text, 0, 0);
    ctx.restore();
  }
  const centerBaseY = baseY + Math.max(0, G.banners.length - 1) * (mob ? 32 : 38) + (mob ? 42 : 60);
  for(const c of G.centers){
    const k = c.life / c.dur;
    ctx.save(); ctx.globalAlpha = Math.min(1, c.life * 3); ctx.translate(W / 2, centerBaseY); ctx.scale(1 + (1 - k) * 0.12, 1 + (1 - k) * 0.12);
    const base = Math.round(Math.min(c.size || (mob ? 21 : 26), mob ? 24 : 30)), cMaxW = W * 0.9;
    const fs = v45FitSize(c.txt, cMaxW, base, 900);
    ctx.font = '900 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(5, Math.round(fs * 0.24)); ctx.strokeStyle = '#141414'; ctx.strokeText(c.txt, 0, 0, cMaxW);
    ctx.fillStyle = c.color || '#FFD23F'; ctx.fillText(c.txt, 0, 0, cMaxW);
    ctx.restore();
  }
  // 受伤闪红
  if(G.hitFlash > 0){ ctx.fillStyle = 'rgba(255,60,60,' + Math.min(0.16, G.hitFlash * 0.55) + ')'; ctx.fillRect(0, 0, W, H); }
  // 低血量红边
  if(p.hp / p.maxHp < 0.3 && p.hp > 0){ ctx.save(); const a = 0.16 + 0.08 * Math.sin(t * 8); const g = ctx.createRadialGradient(W/2, H/2, Math.min(W, H) * 0.32, W/2, H/2, Math.max(W, H) * 0.62); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,0,0,' + a.toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // 测试无敌标记
  if(v.god){ ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#22C55E'; ctx.font = '800 11px ' + FONT; ctx.textAlign = 'right'; ctx.fillText('GOD', W - 16, H - 18); ctx.restore(); }
}
function v45FitTextW(txt, size, weight){
  ctx.save(); ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + FONT; const w = ctx.measureText(String(txt)).width; ctx.restore(); return w;
}

/* ==================== 主菜单剧情入口 ==================== */
function v45StoryEntryRect(){
  const mb = menuBtn(), small = W < 520;
  const gap = 8, cols = 4, sw = Math.min(152, (W - 28 - gap * (cols - 1)) / cols), totalW = sw * cols + gap * (cols - 1);
  const h = small ? 38 : 44, cw = small ? 122 : 150;
  return { x: W / 2 - totalW / 2 + cw + gap, y: mb.y + mb.h + 10, w: totalW - cw - gap, h };
}
function v45DrawStoryEntry(){
  const r = v45StoryEntryRect(), prof = v45Profile(), hov = pointInRect(mouse, r);
  const unlocked = V45_MAIN_LIST.filter(id => v45StageCleared(id, prof)).length;
  const titles = (prof.titles || []).length;
  ctx.save(); ctx.translate(0, hov ? -2 : 0);
  ctx.fillStyle = '#141414'; rr(r.x + 4, r.y + 5, r.w, r.h, 14); ctx.fill();
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); g.addColorStop(0, '#3B1E78'); g.addColorStop(0.55, '#6D28D9'); g.addColorStop(1, '#B45309');
  ctx.fillStyle = hov ? '#7C3AED' : g; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = hov ? 3.5 : 2.5;
  rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
  const fs = Math.min(15, r.h * 0.4, r.w / 13.8);
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 ' + Math.round(fs) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = '★ 剧情闯关 · V4.5 ★';
  const sub = '主线 ' + unlocked + '/20 · 隐藏 ' + V45_HIDDEN_LIST.filter(id => v45StageCleared(id, prof)).length + '/5 · 称号 ' + titles;
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h * 0.34, r.w - 16);
  ctx.fillStyle = '#E9D5FF'; ctx.font = '700 ' + Math.round(Math.min(10.5, r.h * 0.27, r.w / 22.5)) + 'px ' + FONT;
  ctx.fillText(sub, r.x + r.w / 2, r.y + r.h * 0.74, r.w - 16);
  ctx.restore();
}
function v45OnMenuPointer(p){
  if(menuPage === 'main'){
    if(pointInRect(p, v45StoryEntryRect())){ initAudio(); SPLASH.done = true; menuPage = 'v45map'; V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; v45EnsureSelection(); sfx('pick'); return true; }
    return false;
  }
  if(menuPage === 'v45map'){ v45MapPointerDown(p); return true; }
  return false;
}

/* ==================== 剧情地图：布局、内容、绘制 ==================== */
function v45MapLayout(){
  const mob = W < 860;
  if(mob){
    return { mobile:true, x:0, y:0, back:{ x:10, y:10, w:78, h:34 }, tower:{ x:8, y:132, w:W - 16, h:H - 140 }, detail:null,
      chipsY:52, toolY:84, toolH:40 };
  }
  const tw = Math.min(470, Math.round(W * 0.40));
  const top = 114;
  return { mobile:false, back:{ x:14, y:12, w:90, h:36 }, tower:{ x:16, y:top, w:tw, h:H - top - 14 }, detail:{ x:16 + tw + 14, y:top, w:W - 32 - tw - 14, h:H - top - 14 }, chipsY:66, toolY:66, toolH:40, top };
}
function v45EnsureSelection(){
  const prof = v45Profile();
  if(V45_UI.selStage && V45_STAGES[V45_UI.selStage]) return;
  // 默认选中：第一个解锁且未通关的关卡，否则 1-1
  let pick = null;
  for(const id of V45_MAIN_LIST){ if(v45IsUnlocked(id, prof) && !v45StageCleared(id, prof)){ pick = id; break; } }
  if(!pick) pick = V45_MAIN_LIST.find(id => !v45IsUnlocked(id, prof)) || '1-1';
  V45_UI.selStage = pick;
}
function v45MapToolButtons(){
  const lay = v45MapLayout(), prof = v45Profile();
  const mob = lay.mobile;
  if(mob){
    const gap = 6, bw = (W - 20 - gap * 2) / 3;
    return [
      { key:'rush', label:'BOSS 连战', color:'#FF3B30', x:10, y:lay.toolY, w:bw, h:lay.toolH },
      { key:'dungeon', label:'随机秘境', color:'#8B5CF6', x:10 + bw + gap, y:lay.toolY, w:bw, h:lay.toolH },
      { key:'continue', label:'继续秘境', color:'#2ED3B7', x:10 + (bw + gap) * 2, y:lay.toolY, w:bw, h:lay.toolH }
    ];
  }
  const h = lay.toolH, y = lay.toolY, x0 = lay.tower.x + lay.tower.w + 28;
  const defs = [ { key:'rush', label:'⚔ BOSS 连战', color:'#FF3B30' }, { key:'dungeon', label:'🎲 随机秘境', color:'#8B5CF6' }, { key:'continue', label:'▶ 继续秘境', color:'#2ED3B7' }, { key:'back', label:'← 返回主菜单', color:'#64748B' } ];
  const bw = 122, gap = 8, out = [];
  // 右侧靠右排列
  let sx = W - 16 - (bw * defs.length + gap * (defs.length - 1));
  defs.forEach((d, i) => out.push({ key:d.key, label:d.label, color:d.color, x:sx + i * (bw + gap), y, w:bw, h }));
  return out;
}
function v45BuildTower(lay){
  const prof = v45Profile(), mob = lay.mobile, tw = lay.tower.w;
  const items = [], nodes = [];
  let y = 0;
  const chH = mob ? 48 : 46, nodeH = mob ? 86 : 58, nodeGap = mob ? 8 : 6;
  for(const ch of V45_CHAPTERS){
    items.push({ type:'chapter', ch, y, h:chH });
    y += chH;
    const list = v45ChapterStages(ch.id);
    for(let i=0;i<list.length;i++){
      const id = list[i], cfg = V45_STAGES[id];
      const rec = v45StageRec(id) || { stars:0, cleared:false };
      items.push({ type:'stage', id, cfg, rec, ch, y, h:nodeH, locked:!v45IsUnlocked(id, prof) });
      y += nodeH + nodeGap;
    }
    y += mob ? 6 : 8;
  }
  // 隐藏关卡
  items.push({ type:'hiddenHeader', y, h:chH });
  y += chH;
  for(const id of V45_HIDDEN_LIST){
    const cfg = V45_STAGES[id], rec = v45StageRec(id) || { stars:0, cleared:false };
    items.push({ type:'hiddenStage', id, cfg, rec, y, h:nodeH + (mob ? 0 : 0), locked:!v45IsUnlocked(id, prof) });
    y += nodeH + nodeGap;
  }
  y += 14;
  return { items, contentH:y };
}
function v45DrawMapThumb(x, y, r, cfg, locked, rec){
  const col = locked ? '#4B5563' : (cfg.hidden ? '#7C3AED' : (!cfg.hidden && cfg.isBoss ? '#B91C1C' : (v45ThemeColor(cfg.mapTheme) || '#4D96FF')));
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283);
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, col); g.addColorStop(1, '#1E1B3A');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = locked ? '#6B7280' : '#FFD23F'; ctx.lineWidth = 2.5; ctx.stroke();
  // 小场景装饰
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#FFFFFF';
  if(cfg.mapTheme === 'office'){ ctx.fillRect(x - r * 0.5, y + r * 0.1, r, r * 0.34); ctx.fillRect(x - r * 0.2, y - r * 0.2, r * 0.4, r * 0.3); }
  else if(cfg.mapTheme === 'hell'){ ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.45); ctx.lineTo(x, y - r * 0.42); ctx.lineTo(x + r * 0.5, y + r * 0.45); ctx.closePath(); ctx.fill(); }
  else if(cfg.mapTheme === 'beach'){ ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.3, r * 0.26, 0, 6.283); ctx.fill(); ctx.fillRect(x - r * 0.55, y + r * 0.18, r * 1.1, r * 0.16); }
  else if(cfg.mapTheme === 'cyber'){ for(let i=0;i<3;i++) ctx.fillRect(x - r * 0.5 + i * r * 0.36, y - r * 0.3 + (i % 2) * r * 0.2, r * 0.25, r * 0.55); }
  else { ctx.fillRect(x - r * 0.55, y - r * 0.1, r * 1.1, r * 0.2); ctx.fillRect(x - r * 0.3, y - r * 0.45, r * 0.6, r * 0.9); }
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1;
  ctx.fillStyle = locked ? '#9CA3AF' : '#FFFFFF'; ctx.font = '900 ' + Math.round(r * 0.86) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(locked ? '🔒' : (cfg.icon || '关'), x, y + 1); ctx.fillText(locked ? '🔒' : (cfg.icon || '关'), x, y + 1);
  ctx.restore();
}
function v45DrawMapPage(){
  const prof = v45Profile(), lay = v45MapLayout(), mob = lay.mobile;
  v45EnsureSelection();
  // 深色背景
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#151326'); bg.addColorStop(0.6, '#1B1736'); bg.addColorStop(1, '#0F0D1E');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = 0.08; ctx.strokeStyle = '#8B6CFF'; ctx.lineWidth = 1.5;
  for(let x = 0; x < W; x += 64){ ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for(let y = 0; y < H; y += 64){ ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  const rects = { nodes:[], routes:[], start:null, back:lay.back, tools:[], closeDetail:null, mobile:!!mob, tower:lay.tower };
  V45_UI.rects = rects;
  // 头部
  ctx.save();
  ctx.fillStyle = 'rgba(15,13,30,0.86)'; ctx.fillRect(0, 0, W, 48);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(W, 48); ctx.stroke();
  drawBtn(lay.back, '← 返回', '#FFFFFF', '#8B6CFF', mob ? 12 : 14);
  const title = mob ? '剧情闯关 · V4.5' : '剧情闯关 · 职场生存战 V4.5';
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 ' + (mob ? 18 : 24) + 'px ' + FONT; ctx.textAlign = mob ? 'center' : 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(title, mob ? W / 2 + 20 : 120, mob ? 27 : 28);
  ctx.restore();
  // 资源/成长统计 chips
  ctx.save();
  const chips = mob
    ? ['💰 ' + (PROF.gold || 0), '⭐ ' + (prof.mastery || 0), '🎖 ' + (prof.medals || []).length + '/5', '🔥 ' + Math.min(3, prof.noDeathStreak || 0) + '/3']
    : [
      '💰 ' + (PROF.gold || 0), '⭐ 熟练度 ' + (prof.mastery || 0), '🧩 碎片 ' + (prof.skinShards || 0),
      '📜 合同 ' + (prof.contracts || []).length + '/5', '🎖 勋章 ' + (prof.medals || []).length + '/5',
      '🔥 无死亡连击 ' + Math.min(3, prof.noDeathStreak || 0) + '/3'
    ];
  let cx = mob ? 10 : 16, cy = lay.chipsY, ch = mob ? 24 : 28, fs = mob ? 10.5 : 12.5;
  const chipMaxX = mob ? W - 10 : (W - 16 - (122 * 4 + 8 * 3) - 12);
  for(const s of chips){
    const w = v45FitTextW(s, fs, 800) + (mob ? 14 : 18);
    if(cx + w > chipMaxX){ if(mob){ cx = 10; cy += ch + 5; } else break; }
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5; rr(cx, cy, w, ch, ch / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E9E3FF'; ctx.font = '800 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, cx + w / 2, cy + ch / 2 + 1);
    cx += w + 6;
  }
  // 桌面端在最右展示 5 章勋章圆点
  if(!mob){
    const mx = W - 16 - 5 * 30 - 8;
    for(const chp of V45_CHAPTERS){
      const has = (prof.medals || []).includes(chp.id);
      const x = mx + (chp.id - 1) * 30 + 14, y = 24;
      ctx.fillStyle = has ? chp.color : 'rgba(255,255,255,0.09)'; ctx.strokeStyle = has ? '#FFD23F' : 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = has ? '#141414' : '#6B7280'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(chp.id), x, y + 1);
    }
  }
  ctx.restore();
  // 工具按钮
  const tools = v45MapToolButtons(); rects.tools = tools;
  for(const tb of tools){
    const disabled = tb.key === 'continue' && !prof.dungeonRun;
    const isBackTool = tb.key === 'back';
    const col = disabled ? '#4B5563' : tb.color;
    const hov = !disabled && pointInRect(mouse, tb);
    ctx.save();
    ctx.fillStyle = hov ? col : 'rgba(15,13,30,0.88)'; ctx.strokeStyle = col; ctx.lineWidth = 2.5; rr(tb.x, tb.y, tb.w, tb.h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = disabled ? '#9CA3AF' : (hov ? '#FFFFFF' : '#F7F4FF'); ctx.font = '900 ' + (mob ? 12.5 : 13) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let lab = tb.label;
    if(tb.key === 'continue' && prof.dungeonRun) lab = '▶ 继续秘境 ' + ((prof.dungeonRun.index || 0) + 1) + '间';
    ctx.fillText(v45ClipText(lab, tb.w - 12, mob ? 12.5 : 13, 900), tb.x + tb.w / 2, tb.y + tb.h / 2 + 1);
    ctx.restore();
  }
  // 塔楼滚动内容
  const content = v45BuildTower(lay);
  const maxScroll = Math.max(0, content.contentH - lay.tower.h + 8);
  V45_UI.maxScroll = maxScroll;
  V45_UI.scroll = clamp(V45_UI.scroll || 0, 0, maxScroll);
  const tower = lay.tower;
  ctx.save();
  // 面板边框
  ctx.fillStyle = 'rgba(12,10,26,0.72)'; ctx.strokeStyle = 'rgba(139,108,255,0.35)'; ctx.lineWidth = 2; rr(tower.x, tower.y, tower.w, tower.h, 18); ctx.fill(); ctx.stroke();
  ctx.save(); rr(tower.x + 2, tower.y + 2, tower.w - 4, tower.h - 4, 16); ctx.clip();
  // 大楼背景与电梯井
  ctx.fillStyle = 'rgba(20,17,40,0.9)'; ctx.fillRect(tower.x, tower.y, tower.w, tower.h);
  const shaftX = tower.x + 24;
  ctx.fillStyle = 'rgba(255,210,63,0.10)'; ctx.fillRect(shaftX - 8, tower.y, 16, tower.h);
  ctx.strokeStyle = 'rgba(255,210,63,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shaftX, tower.y); ctx.lineTo(shaftX, tower.y + tower.h); ctx.stroke();
  // 选择项循环绘制
  const sy = tower.y - (V45_UI.scroll || 0);
  for(const it of content.items){
    const itemTop = sy + it.y, itemH = it.h;
    if(itemTop + itemH < tower.y - 10 || itemTop > tower.y + tower.h + 10) continue;
    if(it.type === 'chapter' || it.type === 'hiddenHeader'){
      const col = it.type === 'chapter' ? it.ch.color : '#A855F7';
      const label = it.type === 'chapter' ? ('第 ' + it.ch.id + ' 章 · ' + it.ch.name) : '隐藏关卡 · 秘密楼层';
      const sub = it.type === 'chapter' ? it.ch.subtitle : '集齐线索后解锁';
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; rr(tower.x + 40, itemTop + 2, tower.w - 52, itemH - 4, 12); ctx.fill();
      ctx.fillStyle = col; rr(tower.x + 40, itemTop + 2, 6, itemH - 4, 3); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(shaftX, itemTop + itemH / 2, 7, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + (mob ? 15 : 16) + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, tower.x + 54, itemTop + itemH / 2 + 1);
      ctx.fillStyle = '#B8B0D8'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'right';
      if(it.type === 'chapter'){
        const clearedN = v45ChapterStages(it.ch.id).filter(id => v45StageCleared(id, prof)).length;
        const hasMedal = (prof.medals || []).includes(it.ch.id);
        ctx.fillText((hasMedal ? '🎖 ' : '') + clearedN + '/4 · ' + sub, tower.x + tower.w - 16, itemTop + itemH / 2 + 1);
      } else {
        const gotN = V45_HIDDEN_LIST.filter(id => v45IsUnlocked(id, prof)).length;
        ctx.fillText('已解锁 ' + gotN + '/5', tower.x + tower.w - 16, itemTop + itemH / 2 + 1);
      }
      ctx.restore();
      continue;
    }
    // 关卡节点
    const cfg = it.cfg, rec = it.rec || { stars:0, cleared:false }, locked = it.locked;
    const selected = V45_UI.selStage === it.id;
    const nx = tower.x + 40, nw = tower.w - 52, nh = itemH;
    const nr = { x:nx, y:itemTop, w:nw, h:nh, id:it.id };
    if(itemTop + nh > tower.y && itemTop < tower.y + tower.h) rects.nodes.push(nr);
    const hover = !locked && pointInRect(mouse, { x:nx, y:itemTop, w:nw, h:nh }) && mouse.y >= tower.y && mouse.y <= tower.y + tower.h;
    ctx.save();
    // 连接线
    ctx.strokeStyle = locked ? 'rgba(120,120,150,0.25)' : 'rgba(255,210,63,0.32)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(shaftX, itemTop - 6); ctx.lineTo(shaftX, itemTop + nh); ctx.stroke();
    ctx.fillStyle = selected ? 'rgba(255,210,63,0.14)' : (locked ? 'rgba(255,255,255,0.035)' : (hover ? 'rgba(139,108,255,0.20)' : 'rgba(255,255,255,0.065)'));
    ctx.strokeStyle = selected ? '#FFD23F' : (locked ? 'rgba(148,163,184,0.28)' : (cfg.isBoss ? '#EF4444' : 'rgba(139,108,255,0.48)'));
    ctx.lineWidth = selected ? 3 : 2;
    rr(nx, itemTop, nw, nh, mob ? 14 : 12); ctx.fill(); ctx.stroke();
    if(selected){ ctx.save(); ctx.shadowColor = '#FFD23F'; ctx.shadowBlur = 12; ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 2; rr(nx + 2, itemTop + 2, nw - 4, nh - 4, 10); ctx.stroke(); ctx.restore(); }
    // 缩略图
    const tr = mob ? 24 : 20, tx = nx + (mob ? 34 : 30), ty = itemTop + (mob ? 30 : nh / 2);
    v45DrawMapThumb(tx, ty, tr, cfg, locked, rec);
    // 文本区
    const textX = nx + (mob ? 68 : 62), maxW = nw - (mob ? 82 : 112);
    ctx.fillStyle = locked ? '#9CA3AF' : '#FFFFFF'; ctx.font = '900 ' + (mob ? 15 : 15.5) + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const title = it.id + '  ' + cfg.name;
    ctx.fillText(v45ClipText(title, maxW, mob ? 15 : 15.5, 900), textX, itemTop + (mob ? 18 : nh / 2 - (mob ? 0 : 4) - 10));
    // BOSS / 隐藏标记
    let tagX = textX + v45FitTextW(title, mob ? 15 : 15.5, 900) + 8;
    if(cfg.isBoss){ ctx.fillStyle = '#EF4444'; ctx.font = '900 10.5px ' + FONT; rr(tagX, itemTop + (mob ? 9 : 12), 48, 17, 8); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText('BOSS', tagX + 24, itemTop + (mob ? 18 : 21)); tagX += 54; }
    if(cfg.hidden){ ctx.fillStyle = '#7C3AED'; rr(tagX, itemTop + (mob ? 9 : 12), 42, 17, 8); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = '900 10.5px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('隐藏', tagX + 21, itemTop + (mob ? 18 : 21)); }
    // 星级与状态
    ctx.textAlign = 'left';
    ctx.fillStyle = rec.cleared ? '#FFD23F' : '#4B5563'; ctx.font = '900 ' + (mob ? 14 : 15) + 'px ' + FONT;
    ctx.fillText(v45StarsText(rec.stars || 0, 3), textX, itemTop + (mob ? 40 : nh - 13));
    ctx.fillStyle = locked ? '#9CA3AF' : (rec.cleared ? '#4ADE80' : '#C4B5FD'); ctx.font = '800 11px ' + FONT;
    const stTxt = locked ? '未解锁' : (rec.cleared ? '已通关' : (rec.plays ? '已挑战' : '可挑战'));
    ctx.fillText(stTxt, textX + (mob ? 58 : 56), itemTop + (mob ? 40 : nh - 13));
    // 右侧状态/锁
    ctx.textAlign = 'right'; ctx.font = '900 ' + (mob ? 16 : 18) + 'px ' + FONT;
    ctx.fillStyle = locked ? '#6B7280' : (rec.cleared ? '#22C55E' : '#FFD23F');
    ctx.fillText(locked ? '🔒' : (rec.cleared ? '✓' : '▶'), nx + nw - 14, itemTop + (mob ? 28 : nh / 2));
    // 手机卡片附加：奖励预览 / 解锁条件
    if(mob){
      const lineY = itemTop + 61;
      ctx.textAlign = 'left'; ctx.font = '700 10.5px ' + FONT; ctx.fillStyle = '#C4B5FD';
      if(locked){
        const cond = cfg.hidden ? (cfg.unlockName + '（' + v45UnlockProgress(it.id, prof) + '）') : ('未解锁：先通关 ' + (v45PrevStageId(it.id) || '前置关卡'));
        ctx.fillStyle = '#FCA5A5';
        ctx.fillText(v45ClipText('🔒 ' + cond, nw - 76, 10.5, 700), textX, lineY);
      } else {
        const rp = v45RewardPreviewList(cfg).slice(0, 3).join(' · ');
        ctx.fillText(v45ClipText('奖励：' + rp, nw - 76, 10.5, 700), textX, lineY);
      }
    } else if(locked && !mob){
      ctx.textAlign = 'left'; ctx.fillStyle = '#FCA5A5'; ctx.font = '700 10.5px ' + FONT;
      const cond = cfg.hidden ? (cfg.unlockName + ' · ' + v45UnlockProgress(it.id, prof)) : ('未解锁：先通关 ' + v45PrevStageId(it.id));
      ctx.fillText(v45ClipText(cond, nw - 104, 10.5, 700), textX, itemTop + nh - 4);
    }
    ctx.restore();
  }
  // 底部渐隐提示
  if(maxScroll > 0){
    const g2 = ctx.createLinearGradient(0, tower.y + tower.h - 40, 0, tower.y + tower.h); g2.addColorStop(0, 'rgba(12,10,26,0)'); g2.addColorStop(1, 'rgba(12,10,26,0.95)');
    ctx.fillStyle = g2; ctx.fillRect(tower.x, tower.y + tower.h - 40, tower.w, 40);
    v45Txt((V45_UI.scroll || 0) >= maxScroll - 4 ? '已到底部 · 隐藏楼层见下方' : '↕ 滚动查看全部楼层', tower.x + tower.w / 2, tower.y + tower.h - 14, 11.5, '#C4B5FD', 800, 'center');
  }
  ctx.restore(); // clip
  ctx.restore(); // tower panel
  // 右侧详情 / 手机全屏详情
  if(!mob){
    v45DrawDetailPanel({ x:lay.detail.x, y:lay.detail.y, w:lay.detail.w, h:lay.detail.h }, false, rects);
  } else if(V45_UI.mobileDetail){
    v45DrawMobileDetail(rects);
  }
  // 页内 toast（放在开始按钮上方，自动换行避免遮挡与溢出）
  if(V45_UI.toast && V45_UI.toastT > 0){
    ctx.save(); ctx.font = '800 14px ' + FONT;
    const maxLineW = Math.min(W - 76, 700), lines = [];
    let cur = '';
    for(const ch of String(V45_UI.toast)){
      const test = cur + ch;
      if(cur && ctx.measureText(test).width > maxLineW){ lines.push(cur); cur = ch; }
      else cur = test;
    }
    if(cur) lines.push(cur);
    if(!lines.length) lines.push('');
    let maxW = 0; for(const ln of lines) maxW = Math.max(maxW, ctx.measureText(ln).width);
    const tw = Math.min(W - 28, maxW + 40);
    const th = lines.length * 20 + 18;
    const toastBottom = (rects && rects.start ? rects.start.y - 8 : H - 48);
    const toastTop = toastBottom - th;
    ctx.fillStyle = 'rgba(15,13,30,0.96)'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2; rr(W / 2 - tw / 2, toastTop, tw, th, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD23F'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for(let i = 0; i < lines.length; i++) ctx.fillText(lines[i], W / 2, toastTop + 19 + i * 20);
    ctx.restore();
  }
}

/* ---------- 详情面板（桌面右栏 / 手机全屏） ---------- */
function v45DetailBuildRects(panel, isMobileDetail, rects){
  const cfg = V45_STAGES[V45_UI.selStage]; if(!cfg) return null;
  // 底部固定按钮区
  const headerH = isMobileDetail ? 8 : 64;
  const footerH = isMobileDetail ? 76 : 68;
  const scrollRect = { x:panel.x + 16, y:panel.y + headerH, w:panel.w - 32, h:panel.h - headerH - footerH };
  const footerY = panel.y + panel.h - footerH + 10;
  const btnW = Math.min(260, panel.w - 40), btnH = isMobileDetail ? 50 : 48;
  rects.start = { x:panel.x + panel.w / 2 - btnW / 2, y:footerY + (footerH - 10 - btnH) / 2, w:btnW, h:btnH };
  return { cfg, scrollRect, footerY };
}
function v45DetailLayoutContent(cfg, prof, innerW){
  // 返回各段落 y（相对内容坐标）
  const route = V45_ROUTES[v45RouteOf(v45RouteKeyOfCfg(cfg))];
  const pad = 4;
  let y = 8;
  const headH = 88; y += headH + 10;        // 头部缩略图+标题
  const starsH = 104; const starsY = y; y += starsH + 10;
  const descH = 44; const descY = y; y += descH + 10;
  const routeH = 150; const routeY = y; y += routeH + 10;
  const rewardH = 120; const rewardY = y; y += rewardH + 10;
  const recH = 44; const recY = y; y += recH + 12;
  return { headH, starsY, descY, routeY, rewardY, recY, contentH:y };
}
function v45RouteKeyOfCfg(cfg){ return cfg.hidden ? 'h' : cfg.chapterId; }
function v45DrawDetailContent(panel, scrollRect, content, scrollY){
  const cfg = content.cfg, prof = v45Profile(), innerW = scrollRect.w;
  const ch = cfg.hidden ? null : v45ChapterById(cfg.chapterId);
  const acc = cfg.hidden ? '#A855F7' : (ch ? ch.color : '#FFD23F');
  const locked = !v45IsUnlocked(cfg.stageId, prof);
  const rec = v45StageRec(cfg.stageId) || { stars:0, cleared:false };
  const routeKey = v45RouteKeyOfCfg(cfg);
  const routeId = v45RouteOf(routeKey), route = V45_ROUTES[routeId];
  const L = v45DetailLayoutContent(cfg, prof, innerW);
  const x0 = scrollRect.x, yBase = scrollRect.y - scrollY;
  // 头部
  let y = yBase + L.headH;
  ctx.save();
  ctx.fillStyle = 'rgba(139,108,255,0.10)'; rr(x0, yBase + 4, innerW, L.headH, 16); ctx.fill();
  ctx.strokeStyle = acc; ctx.lineWidth = 2; rr(x0, yBase + 4, innerW, L.headH, 16); ctx.stroke();
  const tr = 32, tx = x0 + 46, ty = yBase + 4 + L.headH / 2;
  v45DrawMapThumb(tx, ty, tr, cfg, false, rec);
  const titleX = x0 + 90, titleMaxW = innerW - 102;
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45ClipText(cfg.stageId + ' · ' + cfg.name, titleMaxW, 20, 900), titleX, yBase + 30);
  ctx.fillStyle = acc; ctx.font = '800 12.5px ' + FONT;
  const sub = (cfg.hidden ? '隐藏关卡' : ('第 ' + cfg.chapterId + ' 章 ' + ch.name + ' · ' + ch.subtitle)) + (cfg.isBoss ? ' · 章节 BOSS' : '');
  ctx.fillText(v45ClipText(sub, titleMaxW, 12.5, 800), titleX, yBase + 55);
  ctx.fillStyle = locked ? '#FCA5A5' : '#86EFAC'; ctx.font = '800 12px ' + FONT;
  const lockTxt = locked ? ('🔒 ' + (cfg.hidden ? (cfg.unlockName + '（' + v45UnlockProgress(cfg.stageId, prof) + '）') : ('未解锁：先通关 ' + v45PrevStageId(cfg.stageId)))) : (((prof.medals || []).includes(cfg.chapterId) ? '🎖 章节勋章已获得 · ' : '') + '已解锁 · 首通奖励' + (rec.cleared ? '已领取' : '待领取'));
  ctx.fillText(v45ClipText(lockTxt, titleMaxW, 12, 800), titleX, yBase + 78);
  // 星级条件
  y = yBase + L.starsY;
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(x0, y, innerW, 104, 14); ctx.fill();
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45StarsText(rec.stars || 0, 3), x0 + 14, y + 22);
  ctx.fillStyle = '#D6D0EC'; ctx.font = '800 12px ' + FONT; ctx.fillText('最佳 ' + rec.stars + '/3 星' + (rec.bestTime ? ' · 最快 ' + rec.bestTime + 's' : ''), x0 + 92, y + 22);
  const conds = [
    { t:'完成全部主任务', ok:rec.cleared, c:'#FFFFFF' },
    { t:cfg.star2Text || '不死亡完成', ok:rec.stars >= 2, c:'#FFE9A8' },
    { t:cfg.star3Text || '完成额外挑战', ok:rec.stars >= 3, c:'#C4B5FD' }
  ];
  conds.forEach((c, i) => {
    const yy = y + 44 + i * 19;
    ctx.fillStyle = c.ok ? '#22C55E' : 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(x0 + 20, yy, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = c.ok ? '#FFFFFF' : '#9CA3AF'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(c.ok ? '✓' : String(i + 1), x0 + 20, yy + 0.5);
    ctx.textAlign = 'left'; ctx.fillStyle = c.ok ? '#86EFAC' : c.c; ctx.font = '700 12px ' + FONT;
    ctx.fillText(v45ClipText('★'.repeat(i + 1) + ' ' + c.t, innerW - 54, 12, 700), x0 + 34, yy);
  });
  // 描述
  y = yBase + L.descY;
  v45Wrap(cfg.desc, x0 + 4, y, innerW - 8, 15, 12.2, '#D6D0EC', 600, 2);
  // 路线选择
  y = yBase + L.routeY;
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 13.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('路线选择（影响关卡补给与随机事件池）', x0 + 4, y + 8);
  const cardW = (innerW - 16) / 3, cardH = 96, cy0 = y + 20;
  V45_ROUTE_ORDER.forEach((rid, i) => {
    const r = V45_ROUTES[rid], sel = rid === routeId, bx = x0 + i * (cardW + 8), by = cy0;
    const rrct = { x:bx, y:by, w:cardW, h:cardH, key:'route', routeId:rid };
    if(V45_UI.rects && V45_UI.rects.mobile) { /* rects are screen coords; caller adjusts when scrolled */ }
    content.routeRects.push({ rect:rrct, routeId:rid, screenY:by });
    ctx.fillStyle = sel ? hexA(r.color, 0.24) : 'rgba(255,255,255,0.045)'; ctx.strokeStyle = sel ? r.color : 'rgba(255,255,255,0.16)'; ctx.lineWidth = sel ? 3 : 1.5;
    rr(bx, by, cardW, cardH, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = r.color; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'left'; ctx.fillText(r.name + (sel ? ' ✓' : ''), bx + 10, by + 17);
    v45Wrap(r.desc, bx + 10, by + 30, cardW - 18, 12.5, 10.5, sel ? '#FFFFFF' : '#B8B0D8', 600, 4);
    if(cfg.isBoss) { /* boss routes still apply */ }
  });
  // 选中路线说明（紧凑补充异变池）
  ctx.fillStyle = route.color; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const pool = v45StageModifierPool(cfg, routeId).map(id => V45_MODIFIERS[id].name).join(' / ');
  ctx.fillText(v45ClipText('本关异变随机池：' + pool, innerW - 8, 11, 700), x0 + 4, y + 130);
  // 奖励预览
  y = yBase + L.rewardY;
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 13.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('奖励预览（首通 / 三星一次性）', x0 + 4, y + 8);
  const rewards = v45RewardPreviewList(cfg);
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(x0 + 2, y + 20, innerW - 4, 96, 12); ctx.fill();
  let ly = y + 34, lx = x0 + 12, maxX = x0 + innerW - 12;
  const fs = 11.5;
  for(const rw of rewards){
    const w = v45FitTextW(rw, fs, 700) + 16;
    if(lx + w > maxX && lx > x0 + 12){ lx = x0 + 12; ly += 21; }
    if(ly > y + 20 + 96 - 14) break;
    ctx.fillStyle = 'rgba(255,210,63,0.12)'; ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 1; rr(lx, ly - 9, w, 18, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE9A8'; ctx.font = '700 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(rw, lx + w / 2, ly + 0.5);
    lx += w + 6;
  }
  // 记录 + 推荐
  y = yBase + L.recY;
  ctx.fillStyle = '#B8B0D8'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45ClipText('游玩次数 ' + (rec.plays || 0) + ' · 当前最佳 ' + rec.stars + ' 星' + (rec.cleared ? ' · 首通已领取' : ' · 尚未通关') + ' · 基础时长 ' + fmtTime(cfg.duration), innerW - 8, 11.5, 700), x0 + 4, y + 8);
  ctx.restore();
  return L.contentH;
}
function v45DrawDetailPanel(panel, isMobileDetail, rects){
  const cfg = V45_STAGES[V45_UI.selStage]; if(!cfg) return;
  const prof = v45Profile();
  const ch = cfg.hidden ? null : v45ChapterById(cfg.chapterId);
  const acc = cfg.hidden ? '#A855F7' : (ch ? ch.color : '#FFD23F');
  ctx.save();
  if(isMobileDetail){
    ctx.fillStyle = '#0F0D1E'; ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  } else {
    ctx.fillStyle = 'rgba(13,11,28,0.92)'; ctx.strokeStyle = hexA(acc, 0.55); ctx.lineWidth = 2.5;
    rr(panel.x, panel.y, panel.w, panel.h, 20); ctx.fill(); ctx.stroke();
    // 顶栏标题
    ctx.fillStyle = acc; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('关卡详情 · ' + (cfg.hidden ? '隐藏楼层' : ('第 ' + cfg.chapterId + ' 章')), panel.x + 18, panel.y + 24);
    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'right';
    ctx.fillText('滚轮 / 拖动可滚动', panel.x + panel.w - 18, panel.y + 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(panel.x + 14, panel.y + 46); ctx.lineTo(panel.x + panel.w - 14, panel.y + 46); ctx.stroke();
  }
  const built = v45DetailBuildRects(panel, isMobileDetail, rects); if(!built) { ctx.restore(); return; }
  const content = built.cfg; const scrollRect = built.scrollRect;
  V45_UI.detailScroll = clamp(V45_UI.detailScroll || 0, 0, Math.max(0, V45_UI.detailMaxScroll || 0));
  // 先在裁剪区外预计算内容高度/路线按钮位置（用一次虚拟调用记录）；实际绘制在 clip 内
  const holder = { cfg:content, routeRects:[] };
  // 计算内容高度：调用布局函数
  const L = v45DetailLayoutContent(cfg, prof, scrollRect.w);
  const contentH = L.contentH;
  V45_UI.detailMaxScroll = Math.max(0, contentH - scrollRect.h + 10);
  V45_UI.detailScroll = clamp(V45_UI.detailScroll || 0, 0, V45_UI.detailMaxScroll);
  // 设置本次 routeRects 存放
  const tmpContent = Object.assign({}, holder, { routeRects: [] });
  // 绘制裁剪区
  ctx.save(); rr(scrollRect.x - 2, scrollRect.y, scrollRect.w + 4, scrollRect.h, 12); ctx.clip();
  // 背景
  ctx.fillStyle = 'rgba(255,255,255,0.02)'; ctx.fillRect(scrollRect.x, scrollRect.y, scrollRect.w, scrollRect.h);
  const drawnContent = { cfg, routeRects: [] };
  v45DrawDetailContent(panel, scrollRect, drawnContent, V45_UI.detailScroll);
  // 解析路线按钮屏幕坐标
  const routeRects = [];
  for(const r of drawnContent.routeRects){
    const rrct = r.rect, syy = r.screenY;
    if(syy + rrct.h > scrollRect.y + 6 && syy < scrollRect.y + scrollRect.h - 6){
      routeRects.push({ x:rrct.x, y:syy, w:rrct.w, h:Math.min(rrct.h, scrollRect.y + scrollRect.h - syy), routeId:r.routeId, key:'route' });
    }
  }
  ctx.restore();
  // 滚动条
  if(V45_UI.detailMaxScroll > 2){
    const sbx = panel.x + panel.w - 8, sby = scrollRect.y, sbh = scrollRect.h;
    const kh = Math.max(28, sbh * scrollRect.h / (contentH + 10));
    const ky = sby + (sbh - kh) * (V45_UI.detailScroll / V45_UI.detailMaxScroll);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(sbx, sby, 4, sbh, 2); ctx.fill();
    ctx.fillStyle = acc; rr(sbx, ky, 4, kh, 2); ctx.fill();
  }
  // 底部固定开始按钮
  rects.routes = routeRects;
  const locked = !v45IsUnlocked(cfg.stageId, prof);
  const b = rects.start, hov = !locked && pointInRect(mouse, b);
  ctx.save();
  ctx.fillStyle = '#141414'; rr(b.x + 4, b.y + 5, b.w, b.h, 16); ctx.fill();
  ctx.fillStyle = locked ? '#4B5563' : (hov ? '#FFD23F' : '#FFE066'); ctx.strokeStyle = '#141414'; ctx.lineWidth = 3.5; rr(b.x, b.y, b.w, b.h, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = locked ? '#9CA3AF' : '#141414'; ctx.font = '900 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let btxt = locked ? (cfg.hidden ? '未解锁：' + cfg.unlockName : '未解锁：先通关前置关卡') : (((v45StageRec(cfg.stageId) || {}).cleared) ? '重玩本关（保持当前路线）' : '开始关卡');
  ctx.fillText(v45ClipText(btxt, b.w - 28, 18, 900), b.x + b.w / 2, b.y + b.h / 2 + 1);
  if(locked){
    const ptxt = v45UnlockProgress(cfg.stageId, prof);
    if(ptxt){ ctx.fillStyle = '#FCA5A5'; ctx.font = '800 12px ' + FONT; ctx.fillText(ptxt, b.x + b.w / 2, b.y - 12); }
  }
  ctx.restore();
  ctx.restore();
}
function v45DrawMobileDetail(rects){
  const panel = { x: 0, y: 48, w: W, h: H - 48 };
  // 背景与顶部栏
  ctx.save(); ctx.fillStyle = '#0F0D1E'; ctx.fillRect(0, 0, W, H); ctx.restore();
  // 顶部返回
  const closeB = { x: 10, y: 7, w: 82, h: 34 };
  drawBtn(closeB, '← 返回', '#FFFFFF', '#8B6CFF', 13);
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('关卡详情', W / 2, 25);
  rects.closeDetail = closeB;
  v45DrawDetailPanel(panel, true, rects);
}

/* ==================== 地图点击/滚动交互 ==================== */
function v45MapPointerDown(p){
  const lay = v45MapLayout(), mob = lay.mobile, rects = V45_UI.rects;
  if(!rects) return;
  // 顶部/工具按钮、返回、路线、开始按钮
  if(V45_UI.mobileDetail && rects.closeDetail && pointInRect(p, rects.closeDetail)){ V45_UI.mobileDetail = false; sfx('pick'); return; }
  if(pointInRect(p, lay.back)){ if(V45_UI.mobileDetail){ V45_UI.mobileDetail = false; sfx('pick'); } else { menuPage = 'main'; sfx('pick'); } return; }
  if(!(mob && V45_UI.mobileDetail)){
    for(const tb of (rects.tools || [])){
      if(pointInRect(p, tb)){ v45MapToolClick(tb); return; }
    }
  }
  // 详情内的按钮（路线、开始）
  if((!mob || V45_UI.mobileDetail)){
    // 开始按钮
    if(rects.start && pointInRect(p, rects.start)){
      const cfg = V45_STAGES[V45_UI.selStage], prof = v45Profile();
      if(!cfg) return;
      if(!v45IsUnlocked(cfg.stageId, prof)){ v45Toast((cfg.hidden ? cfg.unlockName + '（' + v45UnlockProgress(cfg.stageId, prof) + '）' : '未解锁：先通关前置关卡')); sfx('deny'); return; }
      const route = v45RouteOf(v45RouteKeyOfCfg(cfg));
      V45_UI.mobileDetail = false; V45_UI.detailScroll = 0;
      V45_UI.scroll = 0;
      v45StartStage(cfg.stageId, { route });
      return;
    }
    // 路线按钮
    if(rects.routes){
      for(const r of rects.routes){
        // 点击必须在详情滚动视口内
        if(pointInRect(p, r)){
          const cfg = V45_STAGES[V45_UI.selStage]; if(!cfg) return;
          const prof = v45Profile(); prof.routes[v45RouteKeyOfCfg(cfg)] = r.routeId; saveProf(); sfx('pick');
          v45Toast('已选择' + V45_ROUTES[r.routeId].name + '：' + V45_ROUTES[r.routeId].desc);
          return;
        }
      }
    }
  }
  // 节点 / 滚动区域：开始拖拽，抬手时判定点击节点
  const scrollBox = (mob && V45_UI.mobileDetail) ? { x:0, y:48, w:W, h:H - 48 } : lay.tower;
  if(pointInRect(p, scrollBox)){
    V45_UI.drag = { id: (window.__v45PtrId = (window.__v45PtrId || 0) + 1), y: p.y, x: p.x, scroll: (mob && V45_UI.mobileDetail) ? (V45_UI.detailScroll || 0) : (V45_UI.scroll || 0), moved:false, inside:true, detail:(mob && V45_UI.mobileDetail) };
  } else {
    V45_UI.drag = null;
  }
}
function v45MapNodeAt(p){
  const lay = v45MapLayout(), rects = V45_UI.rects; if(!rects) return null;
  if(lay.mobile && !V45_UI.mobileDetail){
    if(p.y < lay.tower.y || p.y > lay.tower.y + lay.tower.h) return null;
  }
  for(const n of (rects.nodes || [])){ if(pointInRect(p, n)) return n; }
  return null;
}
function v45MapPointerMove(p){
  const dg = V45_UI.drag; if(!dg) return;
  const dy = dg.y - p.y;
  if(Math.abs(dy) > 5 || Math.abs(p.x - dg.x) > 5) dg.moved = true;
  if(!dg.moved) return;
  const mob = W < 860;
  if(dg.detail){
    V45_UI.detailScroll = clamp(dg.scroll + dy, 0, Math.max(0, V45_UI.detailMaxScroll || 0));
  } else {
    V45_UI.scroll = clamp(dg.scroll + dy, 0, V45_UI.maxScroll || 0);
  }
}
function v45MapPointerUp(p){
  const dg = V45_UI.drag; if(dg){
    V45_UI.drag = null;
    if(!dg.moved && dg.inside && !dg.detail){
      // 拖动未发生 => 点击节点
      const n = v45MapNodeAt(p);
      if(n){
        V45_UI.selStage = n.id; V45_UI.detailScroll = 0;
        if(W < 860) V45_UI.mobileDetail = true;
        sfx('pick');
      }
    }
  }
  window.__v45PtrId = null;
}
function v45MapToolClick(tb){
  const prof = v45Profile();
  if(tb.key === 'back'){ menuPage = 'main'; sfx('pick'); return; }
  if(tb.key === 'rush'){ v45StartBossRush(); return; }
  if(tb.key === 'dungeon'){ v45StartDungeonNew(); return; }
  if(tb.key === 'continue'){
    if(!prof.dungeonRun){ v45Toast('没有可继续的随机秘境进度'); sfx('deny'); return; }
    v45ResumeDungeon(); return;
  }
}
function v45Toast(txt, color){
  V45_UI.toast = txt; V45_UI.toastT = 2.6;
  if(typeof showMenuToast === 'function' && menuPage !== 'v45map'){ try{ showMenuToast(txt, color || '#FFD23F'); }catch(e){} }
  if(MODE === 'playing') G && G.v45 && v45Say(txt, color || '#FFD23F', 1.6);
}