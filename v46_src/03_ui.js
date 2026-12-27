/* ==========================================================================
 * V4.6.0 留存专项改造 —— 03_ui.js
 * 世界层：场景互动物件 / 事件圈与拾取物 / 监控区 / 怪物冲锋·召唤·偷豆标识
 * 屏幕层：命运卡弹窗 / 事件卡 / 新手提示 / 模拟广告入口与弹窗 / 结算广告条
 * ========================================================================== */

const V46_RARITY = {
  common: { name:'普通', color:'#8B93A8' },
  rare:   { name:'稀有', color:'#4D96FF' },
  epic:   { name:'史诗', color:'#A855F7' }
};

function v46UiFit(txt, maxW, size, weight){
  txt = String(txt == null ? '' : txt);
  let fs = Math.max(8, Math.round(size));
  ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
  if(ctx.measureText(txt).width <= maxW) return { text:txt, size:fs };
  while(fs > 8 && ctx.measureText(txt).width > maxW){ fs--; ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT; }
  if(ctx.measureText(txt).width <= maxW) return { text:txt, size:fs };
  let s = txt;
  while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return { text:s + '…', size:fs };
}
function v46UiClip(txt, maxW, size, weight){
  const f = v46UiFit(txt, maxW, size, weight); ctx.font = (weight || 800) + ' ' + f.size + 'px ' + FONT; return f.text;
}
function v46UiPanel(x, y, w, h, r, fill, stroke, lw){
  ctx.save();
  ctx.fillStyle = 'rgba(5,3,15,0.42)'; rr(x + 2, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = fill || '#211E38'; rr(x, y, w, h, r); ctx.fill();
  if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.5; rr(x, y, w, h, r); ctx.stroke(); }
  ctx.restore();
}
function v46UiBtn(r, label, color, textColor, disabled){
  ctx.save();
  const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  if(disabled){ grad.addColorStop(0, '#4B5563'); grad.addColorStop(1, '#374151'); }
  else { grad.addColorStop(0, color || '#FFD23F'); grad.addColorStop(1, '#D99A1A'); }
  ctx.fillStyle = grad; rr(r.x, r.y, r.w, r.h, Math.min(14, r.h / 2)); ctx.fill();
  ctx.strokeStyle = disabled ? '#1F2937' : '#141414'; ctx.lineWidth = 2.5; rr(r.x, r.y, r.w, r.h, Math.min(14, r.h / 2)); ctx.stroke();
  const f = v46UiFit(label, r.w - 16, Math.min(16, r.h * 0.46), 900);
  ctx.fillStyle = textColor || (disabled ? '#D1D5DB' : '#2A1700');
  ctx.font = '900 ' + f.size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(f.text, r.x + r.w / 2, r.y + r.h / 2 + 1);
  ctx.restore();
}

/* ---------- 世界层（在 drawWorld 内、玩家之前绘制） ---------- */
function v46DrawWorldOverlay(){
  const s = v46State(); if(!s || !G || !G.player) return;
  const t = G.clock || 0, p = G.player;
  // V4.6.1 连杀爆发「绷不住了」：扩散光环 + 旋转光芒，给足清场正反馈
  if(s.hype && s.hype.burstFx){
    const fx = s.hype.burstFx, k = Math.max(0, Math.min(1, 1 - fx.life / fx.dur));
    const R = fx.R * (0.55 + 0.45 * k), fade = 1 - k;
    ctx.save();
    const grd = ctx.createRadialGradient(fx.x, fx.y, 8, fx.x, fx.y, R);
    grd.addColorStop(0, 'rgba(255,224,102,' + (0.34 * fade).toFixed(3) + ')');
    grd.addColorStop(0.62, 'rgba(255,159,28,' + (0.16 * fade).toFixed(3) + ')');
    grd.addColorStop(1, 'rgba(255,107,53,0)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(fx.x, fx.y, R, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,102,' + (0.9 * fade).toFixed(3) + ')'; ctx.lineWidth = Math.max(2, 10 * fade);
    ctx.beginPath(); ctx.arc(fx.x, fx.y, R, 0, 6.283); ctx.stroke();
    ctx.translate(fx.x, fx.y); ctx.rotate(k * 1.1);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * fade).toFixed(3) + ')'; ctx.lineWidth = 3;
    for(let i = 0; i < 10; i++){
      const a = i / 10 * 6.283;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke();
    }
    ctx.restore();
  }
  // 命运卡「主管监控」区域
  if(s.monitorZones && s.monitorZones.length){
    for(let i = 0; i < s.monitorZones.length; i++){
      const z = s.monitorZones[i]; if(!z) continue;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + i);
      ctx.save();
      ctx.fillStyle = 'rgba(168,85,247,' + (0.08 + 0.05 * pulse).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(192,132,252,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 18;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#E9D5FF'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('主管监控区', z.x, z.y - 8);
      ctx.fillStyle = '#C4B5FD'; ctx.font = '800 10px ' + FONT;
      ctx.fillText('经验+30% / 受伤+20%', z.x, z.y + 9);
      ctx.restore();
    }
  }
  // 事件：摸鱼圈
  if(s.event && s.event.zone){
    const z = s.event.zone, k = Math.max(0, Math.min(1, s.event.stayT / Math.max(0.1, s.event.goal)));
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.fillStyle = 'rgba(46,211,183,' + (0.12 + 0.06 * pulse).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2ED3B7'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 26;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#FFE066'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(z.x, z.y, z.r - 8, -1.57, -1.57 + 6.283 * k); ctx.stroke();
    ctx.fillStyle = '#E0FFF9'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('摸鱼圈 · 停留 ' + s.event.stayT.toFixed(1) + '/' + s.event.goal + 's', z.x, z.y);
    ctx.restore();
  }
  // 场景互动物件
  if(s.props && s.props.length){
    for(let i = 0; i < s.props.length; i++){
      const pr = s.props[i], def = pr.def; if(!def) continue;
      const ready = pr.cd <= 0, pulse = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
      ctx.save(); ctx.translate(pr.x, pr.y + Math.sin(t * 3 + i) * 2);
      // 底座阴影
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 26, 27, 8, 0, 0, 6.283); ctx.fill();
      if(ready && !(G.v45 && G.v45.finished)){
        ctx.strokeStyle = def.color; ctx.globalAlpha = 0.35 + 0.35 * pulse; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 35 + 4 * pulse, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1;
      }
      if(pr.pulse > 0){ ctx.strokeStyle = '#FFFFFF'; ctx.globalAlpha = Math.min(1, pr.pulse * 2); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = ready ? def.color : '#4B5563'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 4;
      rr(-23, -23, 46, 46, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ready ? '#FFFFFF' : '#CBD5E1'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.glyph, 0, 1);
      if(!ready){
        ctx.fillStyle = 'rgba(10,8,22,0.72)'; rr(-23, 8, 46, 18, 7); ctx.fill();
        ctx.fillStyle = '#FFE066'; ctx.font = '900 11px ' + FONT; ctx.fillText(Math.ceil(pr.cd) + 's', 0, 17.5);
      }
      ctx.fillStyle = ready ? '#FFFFFF' : '#9CA3AF'; ctx.font = '900 10.5px ' + FONT;
      const label = def.name + (ready ? '' : '（冷却）');
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineJoin = 'round';
      ctx.strokeText(label, 0, 38); ctx.fillText(label, 0, 38);
      if(ready){
        ctx.fillStyle = '#FFE066'; ctx.font = '800 9px ' + FONT;
        const lb = pr.id === 'elevator' && (G.kills || 0) < (pr.nextKill || 10) ? ('击杀 ' + (G.kills || 0) + '/' + (pr.nextKill || 10)) : '靠近自动触发';
        ctx.lineWidth = 3.5; ctx.strokeText(lb, 0, 50); ctx.fillText(lb, 0, 50);
      }
      ctx.restore();
    }
  }
  // 事件拾取物
  if(s.evtPickups && s.evtPickups.length){
    for(let i = 0; i < s.evtPickups.length; i++){
      const pk = s.evtPickups[i]; if(pk.dead) continue;
      const bob = Math.sin(t * 4 + i * 1.3) * 4, pulse = 0.5 + 0.5 * Math.sin(t * 6 + i);
      ctx.save(); ctx.translate(pk.x, pk.y + bob);
      ctx.fillStyle = pk.color; ctx.globalAlpha = 0.18 + 0.16 * pulse;
      ctx.beginPath(); ctx.arc(0, 0, 30 + 5 * pulse, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = pk.color; ctx.lineWidth = 4;
      rr(-20, -20, 40, 40, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pk.color; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.glyph, 0, 1);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 11px ' + FONT; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.72)'; ctx.lineJoin = 'round';
      ctx.strokeText(pk.label, 0, 36); ctx.fillText(pk.label, 0, 36);
      ctx.restore();
    }
  }
  // 怪物行为标识（全部按屏幕可见性过滤，避免离屏绘制；低性能时给普通标识数量设上限，冲锋预警与精英条始终保留）
  if(G.enemies && G.enemies.length){
    const cam = G.cam, left = cam.x - W / 2 - 60, right = cam.x + W / 2 + 60, top = cam.y - H / 2 - 60, bottom = cam.y + H / 2 + 60;
    let v46MarkBudget = (typeof perfLow === 'function' && perfLow()) ? 10 : 22;
    for(let i = 0; i < G.enemies.length; i++){
      const e = G.enemies[i]; if(!e || e.dead) continue;
      if(e.x < left || e.x > right || e.y < top || e.y > bottom) continue;
      const v46CriticalMark = !!(e.elite || (e.v46Archetype === 'charge' && e.v46ChargeState === 'warn'));
      const v46HasMark = !!(e.v46Archetype || (e.elite && !e.boss));
      if(v46HasMark && !v46CriticalMark){ if(v46MarkBudget <= 0) continue; v46MarkBudget--; }
      if(e.v46Archetype === 'charge'){
        if(e.v46ChargeState === 'warn' && e.v46ChargeDur > 0){
          const kk = Math.min(1, e.v46ChargeElapsed / e.v46ChargeDur);
          const len = 170;
          ctx.save();
          ctx.strokeStyle = 'rgba(255,59,48,' + (0.35 + 0.45 * kk).toFixed(3) + ')'; ctx.lineWidth = 7;
          ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 60;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.v46ChargeDx * len, e.y + e.v46ChargeDy * len); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#FF3B30'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(e.x, e.y - e.r - 22, 12, 0, 6.283); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFFFFF'; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', e.x, e.y - e.r - 21);
          ctx.restore();
        } else if(e.v46ChargeState === 'dash'){
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
          for(let k = 0; k < 3; k++){ ctx.beginPath(); ctx.moveTo(e.x - e.v46ChargeDx * (e.r + 8 + k * 10) + (k - 1) * 6, e.y - e.v46ChargeDy * (e.r + 8 + k * 10)); ctx.lineTo(e.x - e.v46ChargeDx * (e.r + 34 + k * 10), e.y - e.v46ChargeDy * (e.r + 34 + k * 10)); ctx.stroke(); }
          ctx.restore();
        }
      } else if(e.v46Archetype === 'summon' && e.v46SummonAnim > 0){
        const kk = 1 - e.v46SummonAnim / 0.75;
        ctx.save();
        ctx.strokeStyle = '#B388FF'; ctx.lineWidth = 5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = t * 40;
        ctx.beginPath(); ctx.arc(e.x, e.y, 34 + 38 * kk, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#C4B5FD'; ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('召', e.x, e.y - e.r - 24);
        ctx.restore();
      } else if(e.v46Archetype === 'steal'){
        ctx.save();
        if(e.v46StealGlow > 0){
          ctx.fillStyle = 'rgba(192,132,252,' + Math.min(0.45, e.v46StealGlow * 0.5).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 16, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = '#C084FC'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(e.x + e.r + 10, e.y - e.r - 4, 11, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('偷', e.x + e.r + 10, e.y - e.r - 3);
        if((e.v46StolenXp || 0) > 0){ ctx.fillStyle = '#E9D5FF'; ctx.font = '800 10px ' + FONT; ctx.fillText('已偷 ' + e.v46StolenXp + ' 经验', e.x, e.y - e.r - 22); }
        ctx.restore();
      } else if(e.v46Archetype === 'ranged' || e.ranged){
        ctx.save();
        ctx.fillStyle = 'rgba(17,15,34,0.82)'; ctx.strokeStyle = '#FF6FAE'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x - e.r - 8, e.y - e.r + 2, 10, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFB3D9'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('远', e.x - e.r - 8, e.y - e.r + 3);
        ctx.restore();
      }
      if(e.elite && !e.boss && !(G.v45 && e.v45BossId)){
        const bw = Math.max(34, e.r * 2.2);
        ctx.save();
        ctx.fillStyle = 'rgba(10,8,22,0.86)'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2;
        const bx = e.x - bw / 2, by = e.y - e.r - 29;
        rr(bx, by, bw, 16, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD23F'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(e.special ? '精英·技能' : '精英', e.x, by + 8.5);
        ctx.restore();
      }
    }
  }
}

/* ---------- 屏幕层：菜单与战斗 HUD 附加信息 ---------- */
function v46DailyAdRect(){ return { x:10, y:H - 62, w:Math.min(176, W * 0.46), h:26 }; }
function v46ChestAdRect(){ const w = Math.min(W - 36, 300); return { x:(W - w) / 2, y:H - 214, w:w, h:42 }; }
function v46EndAdRect(){ const w = Math.min(W - 28, 360); return { x:(W - w) / 2, y:8, w:w, h:34 }; }
function v46HudEventRect(){
  const s = v46State();
  const lifted = !!(s && s.chestAd && !s.chestAd.used); // 宝箱广告条占用下方时，事件卡上移一层，二者同时可见
  const w = Math.min(W - 32, 330);
  return { x:(W - w) / 2, y: lifted ? H - 266 : H - 214, w:w, h:42 };
}
function v46HudFateY(){ return H - 294; }
function v46HudHintRect(){ const w = Math.min(W - 48, 300); return { x:(W - w) / 2, y:H - 258, w:w, h:28 }; }
// V4.6.2：命运卡到点后出现的非阻塞待选按钮（位于加成徽章上方，点击/F 才打开选择面板）
function v46FateReadyRect(){
  const w = Math.min(180, W - 56), h = 30;
  return { x:(W - w) / 2, y:v46HudFateY() - 40, w:w, h:h };
}
function v46EaseOut(k){ k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - k, 3); }
function v46HexA(hex, a){
  const h = String(hex || '#FFFFFF').replace('#', '');
  if(h.length !== 6) return hex || '#FFFFFF';
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}

function v46TutorialHintText(){
  const s = v46State(); if(!s || !G || MODE !== 'playing' || s.modal || !s.tutorialActive) return '';
  const t = G.t || 0;
  if(t < 4.2 && !s.moved) return '拖动屏幕 / WASD 移动 · 靠近经验豆自动拾取';
  // V4.6.15：狂暴期升级进入「升级待选」胶囊，不自动选卡；提示玩家点下方胶囊自己选
  if(s.hype && s.hype.earlyT > 0 && G.pendingLv > 0 && t < 14) return '升级啦！点下方「升级待选」自己选强化，不打断战斗';
  if(s.flags.firstKill && !s.flags.firstUpgrade && t < 11 && !(s.hype && s.hype.earlyT > 0)) return '点升级卡片选强化，变强后继续清怪';
  if(!s.flags.firstEvent && t < 13.4) return '首个随机事件马上到来，注意屏幕下方事件卡';
  if(t >= 20 && t < 26 && s.timers.spawnedFirstElite && !s.flags.eliteKilled) return '击败带金框的精英，必掉一个宝箱！';
  return '';
}
function v46DrawMenuHud(){
  const s = v46State();
  if(menuPage === 'main'){
    // 版本号与每日模拟广告入口（底部左侧，避开主按钮）
    ctx.save();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '700 11px ' + FONT;
    ctx.fillText('V' + V46_VERSION + ' 留存版', W - 14, H - 30);
    ctx.restore();
    const r = v46DailyAdRect(), d = v46ReadJson(V46_SAVE_KEYS.adDaily, {}), claimed = d.date === v46Today();
    ctx.save();
    ctx.fillStyle = claimed ? 'rgba(34,197,94,0.22)' : 'rgba(17,15,34,0.78)';
    ctx.strokeStyle = claimed ? '#22C55E' : '#FFD23F'; ctx.lineWidth = 1.8;
    rr(r.x, r.y, r.w, r.h, r.h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = claimed ? '#86EFAC' : '#FFE066'; ctx.font = '800 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((claimed ? '✔ ' : '▶ ') + '模拟广告·每日翻倍', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    ctx.restore();
  } else if(menuPage === 'v45map'){
    ctx.save();
    ctx.fillStyle = 'rgba(17,15,34,0.62)'; const w = Math.min(W - 24, 360), h = 20, x = (W - w) / 2, y = H - 24;
    rr(x, y, w, h, 10); ctx.fill();
    ctx.fillStyle = '#D6D0EC'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('V4.6 关卡时长：短 60-120s / 标准 120-180s / 挑战 180-300s', W / 2, y + 10.5);
    ctx.restore();
  }
}
/* ---------- V4.6.12 经典模式加长：阶段 HUD（阶段名 / 当前时间 / 下阶段 / 阶段进度条）+ 阶段进入横幅 ---------- */
/* V4.6.12 阶段进度条：单行胶囊（窄屏贴在大计时器下方、中/宽屏顶部居中）。
   窄屏 Boss 战不画（交给基线 Boss 血条，避免两条血条上下重复），其余情况绘制阶段/奖励/下一阶段。 */
function v46DrawClassicStrip(x, y, w, h, sg, leftTxt, midTxt, rightTxt, midCol, color, ratio, narrowStrip){
  const ty = y + (h - 4) / 2 + 1;
  const lx = x + (narrowStrip ? 15 : 16), rx = x + w - (narrowStrip ? 9 : 8);
  uiPanel(x, y, w, h, narrowStrip ? 9.5 : Math.min(12, h / 2), { fill:'rgba(15,12,30,0.92)', stroke:v46HexA(color, 0.84), lw:narrowStrip ? 1.3 : 1.5, noShadow:true });
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + (narrowStrip ? 9.5 : 10), y + (h - 4) / 2 + 0.5, narrowStrip ? 2.5 : 2.9, 0, 6.283); ctx.fill();
  ctx.font = '900 ' + sg + 'px ' + FONT;
  const lCap = w * (w<275?0.60:0.44), lwPx = Math.min(ctx.measureText(leftTxt).width, lCap);
  uiCenterText(v46UiClip(leftTxt, lCap, sg, 900), lx, ty, lCap, 900, sg, '#FFFFFF', 'left');
  const rCap = w * (narrowStrip ? 0.24 : 0.36);
  ctx.font = '800 ' + (sg - 0.4) + 'px ' + FONT;
  const rwPx = Math.min(ctx.measureText(rightTxt).width, rCap);
  uiCenterText(rightTxt, rx, ty, rCap, 800, sg - 0.4, '#FFE9A8', 'right');
  const mx0 = lx + lwPx + 6, mx1 = rx - rwPx - 6;
  if(midTxt && mx1 - mx0 > 24){
    uiCenterText(v46UiClip(midTxt, mx1 - mx0, sg - 0.9, 700), (mx0 + mx1) / 2, ty, mx1 - mx0, 700, sg - 0.9, midCol, 'center');
  }
  const bx = x + (narrowStrip ? 7 : 8), bw = w - (narrowStrip ? 14 : 16), bh = narrowStrip ? 2.4 : 3, by = y + h - (narrowStrip ? 4.2 : 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(bx, by, bw, bh, bh / 2); ctx.fill();
  if(ratio > 0){
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, color); g.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = g; rr(bx, by, Math.max(2, bw * ratio), bh, bh / 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(12,10,24,0.9)';
  for(let i = 1; i < V46_CLASSIC.stages.length - 1; i++){
    const t = V46_CLASSIC.stages[i].start / V46_CLASSIC.totalTime;
    ctx.fillRect(bx + bw * t - 0.5, by, 1, bh);
  }
}

function v46DrawClassicHud(){
  const s = v46State(), c = s && s.classic;
  if(!c || !c.active || MODE !== 'playing' || s.modal) return;
  const bossOn = !!(c.bossStarted && G.boss && !G.boss.dead);
  const idx = clamp(c.stageIndex || 0, 0, V46_CLASSIC.stages.length - 1);
  const st = V46_CLASSIC.stages[idx] || V46_CLASSIC.stages[0];
  const color = st.color, total = V46_CLASSIC.totalTime;
  const timeTxt = '剩 '+fmtTime(Math.ceil(Math.max(0,total-G.t)));
  const recent = c.lastReward && ((G.t || 0) - c.lastReward.at) < 3.4;
  const nxt = V46_CLASSIC.stages[idx + 1];
  const midTxt = recent ? ('✔ 奖励 ' + c.lastReward.text) : (nxt ? ('下阶段 → ' + nxt.name) : '下阶段 → 终极周一');
  const midCol = recent ? '#FFE066' : '#C9C3E6';
  const ratio = Math.min(1, Math.max(0, (G.t || 0) / total));
  ctx.save();
  if(!bossOn){ // Boss 阶段交给基线 Boss 血条（阶段名/百分比/三阶段圆点/招式读条），避免重复堆叠
    if(W < 620){
      // 窄屏：紧贴大计时器下方，避开血条/缓冲/连杀/金币行（V4.6.16：由统一 HUD 安全区布局计算，避免与新手保护提示/横幅重叠）
      const v4616sy = (typeof v4616HudLayout === 'function') ? v4616HudLayout().classicStripY : 133;
      v46DrawClassicStrip(8, v4616sy, W - 16, 19, 9.6, c.stage + '/6 · ' + st.name, midTxt, timeTxt, midCol, color, ratio, true);
    } else if(W < 900){
      // 中屏（横屏手机）：夹在左侧模式名与右侧连杀之间
      const zoneX = 270, zoneR = W - 158, h = 22, w = Math.min(400, Math.max(170, zoneR - zoneX));
      const x = (zoneX + zoneR - w) / 2, y = 65;
      v46DrawClassicStrip(x, y, w, h, 9.6, c.stage + '/6 · ' + st.name, midTxt, timeTxt, midCol, color, ratio, false);
    } else {
      // 宽屏：计时器正下方居中
      const h = 20, w = Math.min(420, W - 480), x = (W - w) / 2, y = 63;
      v46DrawClassicStrip(x, y, w, h, 9.8, c.stage + '/6 · ' + st.name, midTxt, timeTxt, midCol, color, ratio, false);
    }
  }
  ctx.restore();

  // 顶部居中信息统一从“保护条/提示胶囊之后”开始，避免阶段横幅与新手提示互相叠字
  const fx = c.rewardFx;
  const v4616StackY0 = (typeof v4616HudStackY === 'function') ? v4616HudStackY()
    : (W < 620 ? ((typeof v4616HudLayout === 'function') ? (v4616HudLayout().classicStripBottom + 6) : 178) : (W < 900 ? 92 : 88));

  // 阶段进入横幅：顶部下方居中，约 1.6 秒淡出，不暂停、不遮挡角色/操作区
  const bn = H<700 && fx ? null : c.stageBanner;
  if(bn){
    const k = 1 - bn.life / bn.dur;
    const a = Math.max(0, Math.min(1, bn.life * 2.8, k * 6 + 0.55));
    const slide = (1 - Math.min(1, k * 5)) * 10;
    const mobBn = W < 620;
    const bw2 = Math.min(W - 32, 372), bh2 = mobBn ? 48 : 58, bx2 = (W - bw2) / 2;
    const by2 = Math.max(0, v4616StackY0 + (fx ? 38 : 0)) - slide;
    const col = bn.color || color;
    ctx.save(); ctx.globalAlpha = a;
    uiPanel(bx2, by2, bw2, bh2, 16, { fill:'rgba(16,12,32,0.93)', stroke:v46HexA(col, 0.86), lw:2 });
    ctx.fillStyle = col; rr(bx2 + 10, by2 + (mobBn ? 11 : 13), 4, bh2 - (mobBn ? 22 : 26), 2); ctx.fill();
    uiCenterText(bn.title, W / 2 + 4, by2 + (mobBn ? 17 : 21), bw2 - 36, 900, mobBn ? 16 : 20, col, 'center', '#0B0817', 4);
    uiCenterText(bn.sub || '', W / 2 + 4, by2 + (mobBn ? 35 : 41), bw2 - 32, 700, mobBn ? 10.5 : 12.5, '#E8E3F7', 'center');
    ctx.restore();
  }

  // P1-07 阶段奖励动画：紧贴阶段条下方弹出的鎏金奖励条（上滑缩放 + 流光扫过，1.5 秒淡出，不暂停不挡操作）
  if(fx){
    const inK = Math.min(1, fx.t / 0.24);
    const outK = (fx.dur - fx.t < 0.3) ? Math.max(0, (fx.dur - fx.t) / 0.3) : 1;
    const pop = v46EaseOut(inK);
    const a = Math.min(1, inK * 1.6) * outK;
    const bw3 = Math.min(W - 32, 336), bh3 = 32, bx3 = (W - bw3) / 2;
    const by0 = v4616StackY0;
    const by3 = by0 - (1 - pop) * 8;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(W / 2, by3 + bh3 / 2); ctx.scale(0.86 + 0.14 * pop, 0.86 + 0.14 * pop); ctx.translate(-W / 2, -(by3 + bh3 / 2));
    ctx.shadowColor = 'rgba(255,210,63,0.55)'; ctx.shadowBlur = 14;
    const g3 = ctx.createLinearGradient(bx3, 0, bx3 + bw3, 0);
    g3.addColorStop(0, 'rgba(66,38,8,0.95)'); g3.addColorStop(0.5, 'rgba(44,28,10,0.96)'); g3.addColorStop(1, 'rgba(66,38,8,0.95)');
    ctx.fillStyle = g3; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2; rr(bx3, by3, bw3, bh3, 12); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    const shx = bx3 + bw3 * Math.min(1, fx.t / 0.85);
    const sg = ctx.createLinearGradient(shx - 26, 0, shx + 26, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.28)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); rr(bx3 + 2, by3 + 2, bw3 - 4, bh3 - 4, 10); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(shx - 26, by3, 52, bh3); ctx.restore();
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(bx3 + 19, by3 + bh3 / 2, 10.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#3B1D00'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('奖', bx3 + 19, by3 + bh3 / 2 + 0.6);
    ctx.textAlign = 'left'; ctx.fillStyle = '#FFE9A8'; ctx.font = '900 11px ' + FONT;
    ctx.fillText(v46UiClip('阶段奖励 · ' + fx.name, bw3 - 132, 11, 900), bx3 + 36, by3 + bh3 / 2 + 0.5);
    ctx.textAlign = 'right'; ctx.fillStyle = '#FFD23F'; ctx.font = '900 10px ' + FONT;
    ctx.fillText(v46UiClip(fx.text, 78, 10, 900), bx3 + bw3 - 9, by3 + bh3 / 2 + 0.5);
    // 小星点
    for(let i = 0; i < 5; i++){
      const sa = i * 1.257 + fx.t * 2.2, sr = 12 + (i % 2) * 9 + fx.t * 16;
      ctx.globalAlpha = a * Math.max(0, 1 - fx.t / fx.dur);
      ctx.fillStyle = i % 2 ? '#FFE066' : '#FFFFFF';
      const sx = bx3 + (i < 3 ? 16 : bw3 - 16) + Math.cos(sa) * sr, sy = by3 + bh3 / 2 + Math.sin(sa) * sr * 0.55;
      ctx.beginPath(); ctx.arc(sx, sy, 1.7, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
}

function v46DrawBattleHud(){
  const s = v46State(); if(!s || !G) return;
  // 结算屏顶部模拟广告条
  if(MODE === 'win' || MODE === 'over'){
    if(H<700)return; const r = v46EndAdRect();
    if(MODE === 'win'){
      if(s.ads.doubleClaimed){
        ctx.save(); ctx.fillStyle = 'rgba(34,197,94,0.22)'; ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 1.8;
        rr(r.x, r.y, r.w, r.h, r.h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#86EFAC'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✔ 测试环境模拟广告 · 双倍奖励已发放 +G25', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
        ctx.restore();
      } else if(!s.modal){
        const pulse = 0.5 + 0.5 * Math.sin(v46Now() / 260);
        ctx.save();
        ctx.fillStyle = 'rgba(17,15,34,0.92)'; ctx.strokeStyle = 'rgba(255,210,63,' + (0.65 + 0.35 * pulse).toFixed(2) + ')'; ctx.lineWidth = 2.2;
        rr(r.x, r.y, r.w, r.h, r.h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE066'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('▶ 测试环境模拟广告 · 通关双倍奖励 +G25', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
        ctx.restore();
      }
    } else if(s.ads.reviveOffered && !s.modal && !s.deathPromptPending){
      ctx.save(); ctx.fillStyle = 'rgba(17,15,34,0.7)'; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5;
      rr(r.x + 20, r.y, r.w - 40, r.h, r.h / 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('本局模拟广告复活机会已结束（每局 1 次）', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
      ctx.restore();
    }
    return;
  }
  if(MODE !== 'playing') return; // levelup / paused / 结算均由各自全屏界面负责，避免 V4.6 HUD 叠在升级/暂停卡片上

  // V4.6.12 经典模式加长：阶段进度 HUD + 阶段进入横幅（仅经典普通模式绘制）
  if(compactBattle()) return;
  if(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled()){
    try{ v46DrawClassicHud(); }catch(err){ console.warn('[V4.6.12 classic hud]', err); }
  }

  // 命运卡 + 流派构筑 状态条（V4.6.2 重绘：更轻薄的胶囊 + 试用期进度条 + 入场淡入，不抢战斗画面）
  const chips = [];
  const hypeLeft = (s.hype && s.hype.earlyT > 0) ? s.hype.earlyT : 0;
  if(hypeLeft > 0) chips.push({ key:'hype', kind:'hype', glyph:'爽', color:'#FFB23F', text:'试用期狂暴', extra:Math.ceil(hypeLeft) + 's', ratio:Math.max(0, Math.min(1, hypeLeft / V46_HYPE.duration)) });
  for(let i = 0; i < s.fateOrder.length; i++){
    const f = V46_FATE_MAP[s.fateOrder[i]]; if(f) chips.push({ key:'fate:' + f.id, glyph:f.glyph, color:f.color, text:f.name });
  }
  for(let i = 0; i < V46_BUILD_IDS.length; i++){
    const id = V46_BUILD_IDS[i], lv = s.build[id] || 0;
    if(lv > 0){ const d = V46_BUILDS[id]; chips.push({ key:'build:' + id, glyph:d.glyph, color:d.color, text:d.name + lv }); }
  }
  const v46HideChipsForReward = !!(W >= 620 && W < 900 && s.classic && s.classic.rewardFx); // 横屏手机：命运/流派胶囊与阶段奖励鎏金条同高，奖励展示 1.5 秒内让位避免叠字
  if(chips.length && !s.modal && !v46HideChipsForReward){
    const y = v46HudFateY(), gap = 5;
    const shown = chips.slice(0, 5);
    const baseW = shown.map(function(c){ return c.kind === 'hype' ? 142 : 68; });
    let sumBase = gap * (shown.length - 1);
    for(let i = 0; i < baseW.length; i++) sumBase += baseW[i];
    const scaleW = Math.min(1, (W - 24) / Math.max(1, sumBase));
    const widths = baseW.map(function(w){ return w * scaleW; });
    let total = gap * (shown.length - 1);
    for(let i = 0; i < widths.length; i++) total += widths[i];
    let x = (W - total) / 2;
    if(!s.chipEnter) s.chipEnter = {};
    const nowC = v46Now();
    const present = {};
    for(let i = 0; i < shown.length; i++) present[shown[i].key] = 1;
    for(const k in s.chipEnter){ if(!present[k]) delete s.chipEnter[k]; }
    for(let i = 0; i < shown.length; i++){
      const c = shown[i], cw = widths[i];
      if(!s.chipEnter[c.key]) s.chipEnter[c.key] = nowC;
      const ak = v46EaseOut((nowC - s.chipEnter[c.key]) / 220);
      if(ak <= 0.01){ x += cw + gap; continue; }
      ctx.save(); ctx.globalAlpha = ak; ctx.translate(0, (1 - ak) * 5);
      if(c.kind === 'hype'){
        const r = { x:x, y:y - 1, w:cw, h:22 };
        const hg = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
        hg.addColorStop(0, 'rgba(70,32,6,0.94)'); hg.addColorStop(1, 'rgba(34,21,12,0.94)');
        ctx.fillStyle = hg; ctx.strokeStyle = 'rgba(255,178,63,0.9)'; ctx.lineWidth = 1.5;
        rr(r.x, r.y, r.w, r.h, 11); ctx.fill(); ctx.stroke();
        const cx = r.x + 11.5, cy = r.y + 10.2;
        const cg = ctx.createLinearGradient(cx - 7, cy - 7, cx + 7, cy + 7);
        cg.addColorStop(0, '#FFE066'); cg.addColorStop(1, '#FF6B35');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 7.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#2A1300'; ctx.font = '900 8.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('爽', cx, cy + 0.5);
        ctx.textAlign = 'left'; ctx.fillStyle = '#FFE9A8'; ctx.font = '900 9.5px ' + FONT; ctx.fillText('狂暴中·升级待选', r.x + 22, cy + 0.2);
        ctx.textAlign = 'right'; ctx.fillStyle = '#FFD23F'; ctx.font = '900 10px ' + FONT; ctx.fillText(c.extra, r.x + r.w - 8, cy + 0.2);
        const bw = r.w - 16, bx = r.x + 8, by = r.y + r.h - 4.5;
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(bx, by, bw, 2.2, 1.1); ctx.fill();
        ctx.fillStyle = '#FFB23F'; rr(bx, by, Math.max(1.5, bw * c.ratio), 2.2, 1.1); ctx.fill();
      } else {
        const r = { x:x, y:y, w:cw, h:20 };
        const bg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        bg.addColorStop(0, 'rgba(34,29,64,0.78)'); bg.addColorStop(1, 'rgba(16,14,32,0.78)');
        ctx.fillStyle = bg; ctx.strokeStyle = v46HexA(c.color, 0.7); ctx.lineWidth = 1.2;
        rr(r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.stroke();
        const gx = r.x + 10.5, gy = r.y + 10;
        ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(gx, gy, 6.4, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#141414'; ctx.font = '900 7.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.glyph, gx, gy + 0.4);
        const tx = v46UiClip(c.text, cw - 22, 9, 800);
        ctx.fillStyle = '#F1ECFF'; ctx.textAlign = 'left'; ctx.font = '800 9px ' + FONT; ctx.fillText(tx, r.x + 20, gy + 0.2);
      }
      ctx.restore();
      x += cw + gap;
    }
  }

  // 新手提示条（非阻塞，不遮挡角色/操作；移动后/升级后自动消失）
  const hint = v46TutorialHintText();
  const chestChipOn = !!(s.chestAd && !s.chestAd.used);
  if(hint && MODE === 'playing' && !s.modal && !chestChipOn){
    const r = v46HudHintRect(), pulse = 0.5 + 0.5 * Math.sin(G.clock * 4);
    ctx.save();
    ctx.fillStyle = 'rgba(17,15,34,0.78)'; ctx.strokeStyle = 'rgba(255,210,63,' + (0.55 + 0.35 * pulse).toFixed(2) + ')'; ctx.lineWidth = 1.6;
    rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
    const tx = v46UiClip(hint, r.w - 24, 11.5, 800);
    ctx.fillStyle = '#FFE9A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tx, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    ctx.restore();
  }

  // 宝箱模拟广告额外奖励入口
  if(s.chestAd && !s.chestAd.used && MODE === 'playing' && !s.modal){
    const r = v46ChestAdRect(), pulse = 0.5 + 0.5 * Math.sin(v46Now() / 220);
    ctx.save(); ctx.fillStyle = 'rgba(17,15,34,0.94)'; ctx.strokeStyle = 'rgba(255,210,63,' + (0.6 + 0.4 * pulse).toFixed(2) + ')'; ctx.lineWidth = 2;
    rr(r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE066'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('▶ 测试环境模拟广告 · 宝箱额外 +G15/经验', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
    ctx.restore();
  }

  // 随机事件卡（进行中 / 完成 / 失败 toast），放在操作区上方；宝箱广告条出现时自动上移一层
  if((s.event || s.eventToast) && !s.modal){
    const r = v46HudEventRect();
    if(s.event && s.event.status === 'running'){
      const ev = s.event, def = ev.def, rem = Math.max(0, ev.dur - ev.t), k = Math.max(0, Math.min(1, ev.progress / Math.max(1, ev.goal)));
      ctx.save();
      ctx.fillStyle = 'rgba(17,15,34,0.9)'; ctx.strokeStyle = def.color; ctx.lineWidth = 2.2;
      rr(r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = def.color; rr(r.x + 7, r.y + 7, 28, 28, 8); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(def.glyph, r.x + 21, r.y + 21.5);
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 11.5px ' + FONT; ctx.textAlign = 'left';
      const tTitle = v46UiClip('事件·' + def.name, r.w - 116, 11.5, 900);
      ctx.fillText(tTitle, r.x + 42, r.y + 13);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 9.5px ' + FONT;
      let sub = def.desc;
      if(def.kind === 'kill' || def.kind === 'collect' || def.kind === 'pickup') sub = (def.label || def.desc) + ' ' + Math.min(ev.goal, ev.progress) + '/' + ev.goal;
      else if(def.kind === 'stay') sub = '停留 ' + Math.min(ev.goal, ev.stayT).toFixed(1) + '/' + ev.goal + ' 秒';
      ctx.fillStyle = '#D6D0EC'; ctx.fillText(v46UiClip(sub, r.w - 116, 9.5, 800), r.x + 42, r.y + 27);
      // 进度条（目标型显示进度，生存型显示时间进度）
      const pk = (def.kind === 'kill' || def.kind === 'collect' || def.kind === 'pickup' || def.kind === 'stay') ? k : Math.min(1, ev.t / ev.dur);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(r.x + 42, r.y + 33, r.w - 112, 4, 2); ctx.fill();
      ctx.fillStyle = def.color; rr(r.x + 42, r.y + 33, Math.max(2, (r.w - 112) * pk), 4, 2); ctx.fill();
      ctx.fillStyle = '#FFE066'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'right';
      ctx.fillText(rem.toFixed(1) + 's', r.x + r.w - 10, r.y + 18);
      ctx.restore();
    } else if(s.eventToast){
      const ft = s.eventToast;
      ctx.save(); ctx.fillStyle = 'rgba(17,15,34,0.92)'; ctx.strokeStyle = ft.color; ctx.lineWidth = 2;
      rr(r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.stroke();
      const tx = v46UiClip(ft.text, r.w - 24, 11.5, 900);
      ctx.fillStyle = ft.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tx, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
      ctx.restore();
    }
  }
}

/* ---------- 弹窗：命运卡 / 死亡广告复活询问 / 模拟广告播放 ---------- */
function v46DeathPromptRects(){
  const pw = Math.min(W - 32, 380), ph = 204, px = (W - pw) / 2, py = (H - ph) / 2;
  const bw = pw - 44, bh = 44;
  return { panel:{ x:px, y:py, w:pw, h:ph }, accept:{ x:px + 22, y:py + 104, w:bw, h:bh }, decline:{ x:px + 22, y:py + 154, w:bw, h:36 } };
}
function v46AdRects(){
  const pw = Math.min(W - 32, 390), ph = 232, px = (W - pw) / 2, py = (H - ph) / 2;
  const bw = pw - 44;
  return { panel:{ x:px, y:py, w:pw, h:ph }, ok:{ x:px + 22, y:py + 142, w:bw, h:44 }, cancel:{ x:px + 22, y:py + 192, w:bw, h:30 } };
}
function v46GetModalRects(){
  const m = v46GetActiveModal(); if(!m) return null;
  if(m.type === 'fate') return { cards: v46FateCardRects(m.cards) };
  if(m.type === 'deathPrompt') return v46DeathPromptRects();
  if(m.type === 'ad') return v46AdRects();
  return null;
}
function v46DrawModalOverlay(){
  const m = v46GetActiveModal(); if(!m) return;
  if(m.type === 'fate'){
    // V4.6.3：命运卡恢复到点自动弹出并暂停（不再有生硬瞬显）。保留 200ms 幕布淡入 + 标题上滑 + 卡片错峰入场；深色卡面与升级选卡统一视觉。
    const now = v46Now();
    const age = Math.max(0, now - (m.openedAt || 0));
    const aIn = v46EaseOut(age / 200);
    const contentY = (1 - aIn) * 12;
    ctx.save();
    ctx.fillStyle = 'rgba(7,6,18,' + (0.66 + 0.22 * aIn).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H * 0.44, Math.min(W, H) * 0.12, W / 2, H * 0.44, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(109,40,217,' + (0.2 * aIn).toFixed(3) + ')');
    vg.addColorStop(0.55, 'rgba(40,24,80,' + (0.09 * aIn).toFixed(3) + ')');
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const rs = v46FateCardRects(m.cards);
    const narrow = rs[0] && rs[0].h < 170;
    const titleY = narrow ? Math.max(56, Math.min(72, H * 0.085)) : Math.max(64, Math.min(80, H * 0.092));

    // 顶部小胶囊 + 标题 + 副标题
    ctx.save(); ctx.globalAlpha = aIn; ctx.translate(0, contentY);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const pillW = 126, pillH = 22, pillX = (W - pillW) / 2, pillY = titleY - 48;
    ctx.fillStyle = 'rgba(42,30,8,0.9)'; ctx.strokeStyle = 'rgba(255,210,63,0.78)'; ctx.lineWidth = 1.4;
    rr(pillX, pillY, pillW, pillH, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD23F'; ctx.font = '900 10px ' + FONT; ctx.fillText('★ 命运卡已就绪', W / 2, pillY + 11.5);
    const titleFs = Math.min(26, W * 0.066);
    ctx.font = '900 ' + titleFs + 'px ' + FONT;
    ctx.lineWidth = Math.max(5, titleFs * 0.24); ctx.strokeStyle = '#0B0817';
    ctx.strokeText('选择一张命运卡', W / 2, titleY); ctx.fillStyle = '#FFD23F'; ctx.fillText('选择一张命运卡', W / 2, titleY);
    ctx.font = '700 ' + (narrow ? 11 : 12.5) + 'px ' + FONT; ctx.fillStyle = '#CFC6F0';
    ctx.fillText('战斗已暂停 · 增益与代价同时生效 · 点击卡片或按 ' + (m.cards.length > 1 ? '1-' + m.cards.length : '1') + ' 选择', W / 2, titleY + (narrow ? 24 : 28));
    ctx.restore();

    for(let i = 0; i < m.cards.length; i++){
      const f = m.cards[i], r = rs[i], rar = V46_RARITY[f.rarity] || V46_RARITY.common;
      const ck = v46EaseOut((age - i * 55) / 220);
      if(ck <= 0.001) continue;
      // 仅桌面端且鼠标在面板打开后真的移动过才高亮，避免手机触摸/点开按钮的残留坐标造成“误选中”
      const hover = (!narrow) && !!m.mouseMoved && (typeof mouse !== 'undefined' && mouse && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h);
      ctx.save();
      ctx.globalAlpha = ck;
      ctx.translate(0, (1 - ck) * 14 + (hover ? -2 : 0));
      // 卡片投影 + 深色卡面
      ctx.save(); ctx.fillStyle = 'rgba(4,3,12,0.5)'; rr(r.x + 2, r.y + 5, r.w, r.h, 18); ctx.fill(); ctx.restore();
      const cg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      cg.addColorStop(0, hover ? '#312B59' : '#282347'); cg.addColorStop(1, '#1D1937');
      ctx.fillStyle = cg; rr(r.x, r.y, r.w, r.h, 18); ctx.fill();
      ctx.strokeStyle = hover ? '#FFD23F' : v46HexA(rar.color, 0.85); ctx.lineWidth = hover ? 2.8 : 2;
      rr(r.x, r.y, r.w, r.h, 18); ctx.stroke();
      if(narrow){
        // 手机竖屏横向卡：稀有度 + 数字键 + 图标徽章 + 标题 + 增益/代价
        ctx.save(); rr(r.x + 9, r.y + 12, 4, r.h - 24, 2); ctx.fillStyle = f.color; ctx.fill(); ctx.restore();
        const rw = 38, rh = 17;
        ctx.fillStyle = rar.color; rr(r.x + 22, r.y + 8, rw, rh, 8.5); ctx.fill();
        ctx.fillStyle = (f.rarity === 'epic' || f.rarity === 'common') ? '#141414' : '#FFFFFF';
        ctx.font = '900 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(rar.name, r.x + 22 + rw / 2, r.y + 8 + rh / 2 + 0.6);
        const kx = r.x + r.w - 30, ky = r.y + 8;
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(kx, ky, 20, 18, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; rr(kx, ky, 20, 18, 6); ctx.stroke();
        ctx.fillStyle = '#FFE066'; ctx.font = '900 10px ' + FONT; ctx.fillText(String(i + 1), kx + 10, ky + 9.8);
        const icx = r.x + 44, icy = r.y + r.h / 2 + 8, ir = Math.min(21, r.h * 0.23);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(icx + 1.5, icy + 3, ir, 0, 6.283); ctx.fill();
        const ig = ctx.createRadialGradient(icx - ir * 0.35, icy - ir * 0.4, ir * 0.15, icx, icy, ir * 1.1);
        ig.addColorStop(0, '#FFFFFF'); ig.addColorStop(0.22, f.color); ig.addColorStop(1, f.color);
        ctx.fillStyle = ig; ctx.strokeStyle = '#12101F'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(icx, icy, ir, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.round(ir) + 'px ' + FONT; ctx.lineWidth = 3.5; ctx.strokeStyle = '#141414'; ctx.textAlign = 'center';
        ctx.strokeText(f.glyph, icx, icy + 1); ctx.fillText(f.glyph, icx, icy + 1);
        const tx = r.x + 74, maxW = r.w - 88;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFF9EC'; ctx.font = '900 16px ' + FONT;
        ctx.fillText(v46UiClip(f.name, maxW, 16, 900), tx, r.y + r.h * 0.27);
        const rowY1 = r.y + r.h * 0.53, rowY2 = r.y + r.h * 0.78;
        ctx.fillStyle = 'rgba(34,197,94,0.2)'; ctx.beginPath(); ctx.arc(tx + 6, rowY1, 6, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#86EFAC'; ctx.font = '900 9px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('+', tx + 6, rowY1 + 0.5);
        ctx.textAlign = 'left'; ctx.fillStyle = '#B9F6CF'; ctx.font = '800 11px ' + FONT;
        ctx.fillText(v46UiClip(f.buff, maxW - 16, 11, 800), tx + 16, rowY1 + 0.5);
        ctx.fillStyle = 'rgba(239,68,68,0.2)'; ctx.beginPath(); ctx.arc(tx + 6, rowY2, 6, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#FCA5A5'; ctx.font = '900 9px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('−', tx + 6, rowY2 + 0.5);
        ctx.textAlign = 'left'; ctx.fillStyle = '#FCA5A5'; ctx.font = '800 10.5px ' + FONT;
        ctx.fillText(v46UiClip(f.debuff, maxW - 16, 10.5, 800), tx + 16, rowY2 + 0.5);
      } else {
        // 桌面竖卡：顶部主题色带 + 居中图标 + 增益/代价分区
        ctx.save(); rr(r.x + 1, r.y + 1, r.w - 2, 9, 4); ctx.fillStyle = f.color; ctx.fill(); ctx.restore();
        const bh = 19;
        ctx.fillStyle = rar.color; rr(r.x + 14, r.y + 18, 44, bh, 9.5); ctx.fill();
        ctx.fillStyle = (f.rarity === 'epic') ? '#141414' : '#FFFFFF'; ctx.font = '900 9.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(rar.name, r.x + 36, r.y + 18 + bh / 2 + 0.5);
        const kx = r.x + r.w - 36, ky = r.y + 17;
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(kx, ky, 22, 20, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; rr(kx, ky, 22, 20, 7); ctx.stroke();
        ctx.fillStyle = '#FFE066'; ctx.font = '900 11px ' + FONT; ctx.fillText(String(i + 1), kx + 11, ky + 10.5);
        const cx = r.x + r.w / 2, cy = r.y + r.h * 0.29;
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.arc(cx + 2, cy + 4, 34, 0, 6.283); ctx.fill();
        const ig = ctx.createRadialGradient(cx - 12, cy - 14, 5, cx, cy, 38);
        ig.addColorStop(0, '#FFFFFF'); ig.addColorStop(0.2, f.color); ig.addColorStop(1, f.color);
        ctx.fillStyle = ig; ctx.strokeStyle = '#12101F'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 33px ' + FONT; ctx.lineWidth = 4.5; ctx.strokeStyle = '#141414';
        ctx.strokeText(f.glyph, cx, cy + 2); ctx.fillText(f.glyph, cx, cy + 2);
        ctx.fillStyle = '#FFF9EC'; ctx.font = '900 21px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(f.name, cx, r.y + r.h * 0.48);
        const bx = r.x + 16, bw = r.w - 32, bh2 = 44;
        const by1 = r.y + r.h * 0.55, by2 = by1 + bh2 + 8;
        ctx.fillStyle = 'rgba(34,197,94,0.15)'; ctx.strokeStyle = 'rgba(34,197,94,0.5)'; ctx.lineWidth = 1.2; rr(bx, by1, bw, bh2, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#86EFAC'; ctx.font = '900 9px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('增益', bx + 10, by1 + 12);
        ctx.fillStyle = '#EAFFF2'; ctx.font = '800 11px ' + FONT; ctx.fillText(v46UiClip(f.buff, bw - 20, 11, 800), bx + 10, by1 + 30);
        ctx.fillStyle = 'rgba(239,68,68,0.15)'; ctx.strokeStyle = 'rgba(239,68,68,0.5)'; ctx.lineWidth = 1.2; rr(bx, by2, bw, bh2, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FCA5A5'; ctx.font = '900 9px ' + FONT; ctx.fillText('代价', bx + 10, by2 + 12);
        ctx.fillStyle = '#FFE4E4'; ctx.font = '800 11px ' + FONT; ctx.fillText(v46UiClip(f.debuff, bw - 20, 11, 800), bx + 10, by2 + 30);
      }
      ctx.restore();
    }
    return;
  }
  if(m.type === 'deathPrompt'){
    const r = v46DeathPromptRects();
    ctx.save(); ctx.fillStyle = 'rgba(7,6,18,0.76)'; ctx.fillRect(0, 0, W, H);
    v46UiPanel(r.panel.x, r.panel.y, r.panel.w, r.panel.h, 20, '#1B1733', '#FFD23F', 3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FF5B5B'; ctx.font = '900 26px ' + FONT; ctx.fillText('你 倒 下 了 ！', W / 2, r.panel.y + 36);
    ctx.fillStyle = '#FFE9A8'; ctx.font = '800 13px ' + FONT;
    ctx.fillText('要模拟看广告原地复活吗？每局仅 1 次', W / 2, r.panel.y + 68);
    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 10.5px ' + FONT;
    ctx.fillText('【测试环境模拟广告】不会播放真实广告，也不产生真实收益', W / 2, r.panel.y + 88);
    v46UiBtn(r.accept, '▶ 测试环境模拟广告 · 原地复活', '#FFD23F', '#2A1700');
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(r.decline.x, r.decline.y, r.decline.w, r.decline.h, 12); ctx.fill();
    ctx.fillStyle = '#D1D5DB'; ctx.font = '800 13px ' + FONT; ctx.fillText('放弃，查看本局结算', W / 2, r.decline.y + r.decline.h / 2 + 1);
    ctx.restore();
    return;
  }
  if(m.type === 'ad'){
    const r = v46AdRects(), remMs = v46AdRemainMs();
    const slotName = m.slot === 'revive' ? '原地复活' : (m.slot === 'double' ? '通关奖励双倍（+G25）' : (m.slot === 'chest' ? '宝箱额外奖励' : '每日奖励翻倍（+G20）'));
    ctx.save(); ctx.fillStyle = 'rgba(7,6,18,0.8)'; ctx.fillRect(0, 0, W, H);
    v46UiPanel(r.panel.x, r.panel.y, r.panel.w, r.panel.h, 20, '#1B1733', '#FF9F1C', 3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFB347'; ctx.font = '900 23px ' + FONT; ctx.fillText('【测试环境模拟广告】', W / 2, r.panel.y + 32);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 13.5px ' + FONT; ctx.fillText('广告位：' + slotName, W / 2, r.panel.y + 60);
    // 模拟播放区域
    const boxX = r.panel.x + 22, boxY = r.panel.y + 76, boxW = r.panel.w - 44, boxH = 54;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(boxX, boxY, boxW, boxH, 10); ctx.fill();
    const total = m.durMs || 1800, played = Math.max(0, Math.min(1, (Date.now() - m.startedAt) / total));
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(boxX + 10, boxY + 36, boxW - 20, 8, 4); ctx.fill();
    ctx.fillStyle = '#FF9F1C'; rr(boxX + 10, boxY + 36, Math.max(4, (boxW - 20) * played), 8, 4); ctx.fill();
    ctx.fillStyle = '#E5E7EB'; ctx.font = '800 11px ' + FONT;
    ctx.fillText(remMs > 0 ? ('模拟播放中… ' + (remMs / 1000).toFixed(1) + 's') : '模拟播放完成，可领取奖励', W / 2, boxY + 19);
    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 9.5px ' + FONT;
    ctx.fillText('网页版未接入真实广告 SDK · 此流程仅用于广告位联调验证', W / 2, r.panel.y + 138);
    if(remMs > 0) v46UiBtn(r.ok, '模拟播放中…', '#4B5563', '#D1D5DB', true);
    else v46UiBtn(r.ok, '领取奖励（模拟观看完成）', '#FFD23F', '#2A1700');
    ctx.fillStyle = '#9CA3AF'; ctx.font = '800 12px ' + FONT; ctx.fillText(m.slot === 'revive' ? '关闭（返回死亡询问）' : '关闭', W / 2, r.cancel.y + r.cancel.h / 2 + 1);
    ctx.restore();
  }
}

/* ---------- 总入口：由 drawAll 包装器在旧绘制之后调用 ---------- */
function v46DrawOverlayAll(){
  if(typeof SPLASH !== 'undefined' && !SPLASH.done) return;
  if(typeof MODE === 'undefined') return;
  if(MODE === 'menu'){ v46DrawMenuHud(); }
  else if(G && G.v46){
    v46DrawBattleHud();
  }
  v46DrawModalOverlay();
}

/* ==========================================================================
 * V4.6.3 强化卡（升级三选一）重做：三张横向并排 · 深色霓虹卡面 · 柔和错峰入场
 * 覆盖 V4.5 的 cardRects / drawLevelUp，点击判定与旧逻辑共用同一份 cardRects
 * ========================================================================== */
const V46_LV = { choices:null, at:0, mouseMoved:false };
function v46LevelUpMarkMouse(){
  if(typeof MODE !== 'undefined' && MODE === 'levelup') V46_LV.mouseMoved = true;
}
function v46LevelUpAnimAge(){
  const cs = (typeof G !== 'undefined' && G && Array.isArray(G.choices)) ? G.choices : null;
  if(V46_LV.choices !== cs){ V46_LV.choices = cs; V46_LV.at = v46Now(); V46_LV.mouseMoved = false; }
  return Math.max(0, v46Now() - V46_LV.at);
}
function v46LevelUpCardRects(){
  if(typeof W === 'undefined' || typeof H === 'undefined') return [];
  const n = (typeof G !== 'undefined' && G && G.player && G.player.charBaba) ? 4 : 3;
  const shortH = H < 540;
  if(W < 560){
    const padX = 10, gap = 8;
    const top = shortH ? 76 : (n === 3 ? Math.max(148, H * 0.185) : Math.max(124, H * 0.155));
    const bottom = shortH ? H - 18 : (n === 3 ? H - 86 : H - 74);
    const maxH = Math.max(shortH ? 140 : 220, bottom - top);
    if(n === 3){
      const cw = (W - padX * 2 - gap * 2) / 3;
      const ch = Math.min(320, maxH);
      const y = top + (shortH ? Math.max(0, (maxH - ch) * 0.5) : Math.max(0, (maxH - ch) * 0.34));
      return [0, 1, 2].map(function(i){ return { x: padX + i * (cw + gap), y: y, w: cw, h: ch }; });
    }
    if(shortH){
      // 横屏超矮屏 4 卡：改为 4 张并排，避免 2×2 每张高度不足
      const cw = (W - padX * 2 - gap * 3) / 4;
      const ch = Math.min(452, maxH);
      const y = top + Math.max(0, (maxH - ch) * 0.5);
      return [0, 1, 2, 3].map(function(i){ return { x: padX + i * (cw + gap), y: y, w: cw, h: ch }; });
    }
    const cw = (W - padX * 2 - gap) / 2;
    const vgap = 10;
    const ch = Math.min(292, (maxH - vgap) / 2);
    const total = ch * 2 + vgap;
    const y = top + Math.max(0, (maxH - total) * 0.42);
    return [0, 1, 2, 3].map(function(i){ return { x: padX + (i % 2) * (cw + gap), y: y + Math.floor(i / 2) * (ch + vgap), w: cw, h: ch }; });
  }
  const padX = Math.max(24, Math.min(60, W * 0.045));
  const top = shortH ? 76 : Math.max(148, H * 0.185), bottom = shortH ? H - 34 : H - 88;
  const maxH = Math.max(shortH ? 140 : 280, bottom - top);
  if(n === 3){
    const gap = Math.max(14, Math.min(22, W * 0.018));
    const cw = Math.min(286, (W - padX * 2 - gap * 2) / 3);
    const ch = Math.min(452, maxH);
    const total = cw * 3 + gap * 2, sx = (W - total) / 2;
    const y = top + Math.max(0, (maxH - ch) * (shortH ? 0.5 : 0.45));
    return [0, 1, 2].map(function(i){ return { x: sx + i * (cw + gap), y: y, w: cw, h: ch }; });
  }
  if(W >= 900 || (shortH && W >= 700)){
    const gap = 14;
    const cw = Math.min(232, (W - padX * 2 - gap * 3) / 4);
    const ch = Math.min(420, maxH);
    const total = cw * 4 + gap * 3, sx = (W - total) / 2;
    const y = top + Math.max(0, (maxH - ch) * (shortH ? 0.5 : 0.45));
    return [0, 1, 2, 3].map(function(i){ return { x: sx + i * (cw + gap), y: y, w: cw, h: ch }; });
  }
  const gap = 15, cw = Math.min(258, (W - padX * 2 - gap) / 2);
  const ch = Math.min(260, (maxH - gap) / 2);
  const total = cw * 2 + gap, sx = (W - total) / 2;
  const y = top + Math.max(0, (maxH - (ch * 2 + gap)) * 0.4);
  return [0, 1, 2, 3].map(function(i){ return { x: sx + (i % 2) * (cw + gap), y: y + Math.floor(i / 2) * (ch + gap), w: cw, h: ch }; });
}
function v46LvWrap(text, maxW, size, weight){
  ctx.save(); ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  const lines = [], s = String(text == null ? '' : text); let cur = '';
  const noStart = '，。、；：！？）》】」』%％…→';
  // 数字/英文/单位（如 1.5、136、0.48s、+20%）作为整体换行，避免把数值拆成两半
  const tokens = s.match(/[+\-]?[0-9]+(?:\.[0-9]+)?(?:[a-zA-Z%]+)?|[A-Za-z]+|[ \t]+|\n|[\s\S]/g) || [];
  for(let i = 0; i < tokens.length; i++){
    let tk = tokens[i];
    if(tk === '\n'){ lines.push(cur); cur = ''; continue; }
    if(tk === ' ' || tk === '\t'){ if(!cur) continue; tk = ' '; }
    const glue = noStart.indexOf(tk) >= 0;
    const test = cur + tk;
    if(ctx.measureText(test).width > maxW && cur.length && !glue){
      lines.push(cur.replace(/\s+$/, ''));
      cur = (tk === ' ' ? '' : tk);
    } else cur = test;
    if(cur === tk && tk.length > 1 && ctx.measureText(cur).width > maxW){
      let part = '';
      for(let k = 0; k < tk.length; k++){
        const ch = tk[k];
        if(ctx.measureText(part + ch).width > maxW && part){ lines.push(part); part = ch; } else part += ch;
      }
      cur = part;
    }
  }
  if(cur.length || !lines.length) lines.push(cur.replace(/\s+$/, ''));
  ctx.restore();
  return lines;
}
function v46LvDrawWrapped(text, cx, y, maxW, lineH, size, weight, color, maxLines){
  const lines = v46LvWrap(text, maxW, size, weight);
  const n = Math.min(lines.length, Math.max(1, maxLines || 99));
  ctx.save(); ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for(let i = 0; i < n; i++){
    let line = lines[i];
    if(i === n - 1 && lines.length > n){
      while(line.length > 1 && ctx.measureText(line + '…').width > maxW) line = line.slice(0, -1);
      line += '…';
    }
    ctx.fillText(line, cx, y + i * lineH);
  }
  ctx.restore();
  return n;
}
function v46LevelUpInfo(c){
  const v = (typeof choiceView === 'function') ? choiceView(c) : { glyph:'强', title:'强化', desc:'', color:'#FFD23F', tag:'强化', delta:[] };
  const out = {
    glyph: v.glyph || '强', title: v.title || '强化', color: v.color || '#FFD23F',
    tag: v.tag || '强化', desc: v.desc || '', delta: (v.delta || []).filter(function(x){ return !!x; })
  };
  if(c && c.kind === 'v46build' && typeof V46_BUILDS !== 'undefined' && V46_BUILDS[c.id]){
    const d = V46_BUILDS[c.id], s = (typeof v46State === 'function') ? v46State() : null;
    const lv = (s && s.build && s.build[c.id]) || 0;
    const tier = (d.tiers && d.tiers[Math.min(lv, d.tiers.length - 1)]) || '';
    const effect = String(tier).replace(/^[^：:]*[：:]\s*/, '');
    out.glyph = d.glyph; out.title = d.name; out.color = d.color;
    out.tag = '流派 Lv' + lv + ' → ' + (lv + 1);
    out.desc = d.desc || '';
    out.delta = effect ? [effect] : [];
  }
  return out;
}
function v46DrawLevelUpCard(c, r, i, age, hover){
  const info = v46LevelUpInfo(c);
  const w = r.w, h = r.h, cx = r.x + w / 2;
  const narrow = w < 150;
  const compact = h < 330;
  const tiny = (!narrow && h < 260);
  const pad = narrow ? 7 : (tiny ? 8 : Math.max(10, Math.min(16, w * 0.075)));
  const ck = v46EaseOut((age - i * 55) / 260);
  if(ck <= 0.001) return;
  const lift = hover ? -(narrow ? 4 : 6) : 0;
  ctx.save();
  ctx.globalAlpha = Math.min(1, ck * 1.12);
  ctx.translate(cx, r.y + h / 2);
  const sc = 0.94 + 0.06 * ck;
  ctx.scale(sc, sc);
  ctx.translate(-cx, -(r.y + h / 2) + lift + (1 - ck) * 18);
  const x = r.x, y = r.y, rad = narrow ? 16 : 20, ribH = narrow ? 6 : 8;

  // 外投影 / 悬停霓虹光
  ctx.save();
  if(hover){ ctx.shadowColor = v46HexA(info.color, 0.55); ctx.shadowBlur = 26; }
  else { ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; }
  ctx.fillStyle = '#171330'; rr(x, y, w, h, rad); ctx.fill();
  ctx.restore();

  // 深色卡体渐变
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, hover ? '#352D6B' : '#2B2554');
  bg.addColorStop(0.55, hover ? '#211C46' : '#1B1739');
  bg.addColorStop(1, '#121026');
  ctx.fillStyle = bg; rr(x, y, w, h, rad); ctx.fill();

  ctx.save(); rr(x, y, w, h, rad); ctx.clip();
  // 顶部主题色辉光
  const glow = ctx.createLinearGradient(0, y, 0, y + h * 0.62);
  glow.addColorStop(0, v46HexA(info.color, hover ? 0.36 : 0.26));
  glow.addColorStop(0.42, v46HexA(info.color, 0.08));
  glow.addColorStop(1, v46HexA(info.color, 0));
  ctx.fillStyle = glow; ctx.fillRect(x, y, w, h * 0.62);
  // 斜向高光
  const sh = ctx.createLinearGradient(x, y, x + w * 0.9, y + h * 0.45);
  sh.addColorStop(0, 'rgba(255,255,255,0.085)'); sh.addColorStop(0.38, 'rgba(255,255,255,0.018)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(x, y, w, h);
  // 底部淡主题色收尾
  const glowB = ctx.createLinearGradient(0, y + h * 0.78, 0, y + h);
  glowB.addColorStop(0, v46HexA(info.color, 0)); glowB.addColorStop(1, v46HexA(info.color, 0.12));
  ctx.fillStyle = glowB; ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
  // 背景大水印字
  ctx.save(); ctx.globalAlpha = 0.055; ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 ' + Math.round(w * 0.92) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(info.glyph, cx + w * 0.12, y + h * 0.70); ctx.restore();
  // 顶部色带
  ctx.fillStyle = info.color; ctx.fillRect(x, y, w, ribH);
  const ribShine = ctx.createLinearGradient(x, y, x + w, y);
  ribShine.addColorStop(0, 'rgba(255,255,255,0.06)'); ribShine.addColorStop(0.42, 'rgba(255,255,255,0.45)'); ribShine.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = ribShine; ctx.fillRect(x, y, w, ribH);
  ctx.restore();

  // 描边 + 内高光
  ctx.strokeStyle = hover ? '#FFD23F' : v46HexA(info.color, 0.8);
  ctx.lineWidth = hover ? 3 : 2;
  rr(x, y, w, h, rad); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,' + (hover ? 0.2 : 0.09) + ')'; ctx.lineWidth = 1;
  rr(x + 2.5, y + 2.5, w - 5, h - 5, Math.max(4, rad - 2)); ctx.stroke();

  // 顶部标签胶囊（左）+ 数字键（右）
  const rowY = y + ribH + (tiny ? 5 : (narrow ? 8 : 10));
  const tagFs = tiny ? 7.5 : (narrow ? 8 : (compact ? 9 : 10));
  const tagH = tiny ? 14 : (narrow ? 16 : (compact ? 18 : 20));
  const tagTxt = v46UiClip(info.tag, w - pad * 2 - (tiny ? 24 : (narrow ? 26 : 34)), tagFs, 900);
  ctx.save(); ctx.font = '900 ' + tagFs + 'px ' + FONT;
  const tagW = Math.min(w - pad * 2 - (tiny ? 24 : (narrow ? 26 : 34)), ctx.measureText(tagTxt).width + (tiny ? 9 : (narrow ? 12 : 16)));
  ctx.fillStyle = 'rgba(12,10,28,0.46)'; ctx.strokeStyle = v46HexA(info.color, 0.82); ctx.lineWidth = 1.2;
  rr(x + pad, rowY, tagW, tagH, tagH / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = info.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tagTxt, x + pad + tagW / 2, rowY + tagH / 2 + 0.5);
  ctx.restore();
  const kw = tiny ? 16 : (narrow ? 18 : (compact ? 20 : 23)), kh = tiny ? 15 : (narrow ? 17 : (compact ? 19 : 21));
  const kx = x + w - pad - kw, ky = rowY + (tagH - kh) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(kx, ky, kw, kh, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = 1; rr(kx, ky, kw, kh, 5); ctx.stroke();
  ctx.fillStyle = '#FFE066'; ctx.font = '900 ' + (tiny ? 8.5 : (narrow ? 9.5 : (compact ? 10.5 : 11.5))) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(i + 1), kx + kw / 2, ky + kh / 2 + 0.6);
  ctx.restore();

  // 图标徽章
  const ir = narrow ? 31 : (tiny ? 22 : (compact ? 31 : 42));
  const icx = cx, icy = y + (tiny ? 52 : (compact ? 78 : (narrow ? 92 : 104)));
  ctx.save();
  // 背后光环
  const halo = ctx.createRadialGradient(icx, icy, ir * 0.4, icx, icy, ir * 1.85);
  halo.addColorStop(0, v46HexA(info.color, 0.28)); halo.addColorStop(0.55, v46HexA(info.color, 0.1)); halo.addColorStop(1, v46HexA(info.color, 0));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(icx, icy, ir * 1.85, 0, 6.283); ctx.fill();
  ctx.strokeStyle = v46HexA(info.color, 0.26); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(icx, icy, ir + (narrow ? 6 : 8), 0, 6.283); ctx.stroke();
  // 徽章投影
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.arc(icx + 1.5, icy + 3.5, ir, 0, 6.283); ctx.fill();
  // 徽章主体
  const ig = ctx.createRadialGradient(icx - ir * 0.34, icy - ir * 0.4, ir * 0.12, icx, icy, ir * 1.08);
  ig.addColorStop(0, '#FFFFFF'); ig.addColorStop(0.24, info.color); ig.addColorStop(1, info.color);
  ctx.fillStyle = ig; ctx.strokeStyle = '#0F0C1E'; ctx.lineWidth = narrow ? 3 : 4.2;
  ctx.beginPath(); ctx.arc(icx, icy, ir, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(icx, icy, ir - 3.2, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.round(ir * (info.glyph.length > 1 ? 0.78 : 0.98)) + 'px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, ir * 0.1); ctx.strokeStyle = '#141414';
  ctx.strokeText(info.glyph, icx, icy + 1.5); ctx.fillText(info.glyph, icx, icy + 1.5);
  ctx.restore();

  // 标题
  const titleSize = tiny ? 15.5 : (narrow ? 16.5 : (compact ? 19 : 23));
  const titleY = y + (tiny ? 84 : (compact ? 128 : (narrow ? 146 : 166)));
  const titleFit = v46UiFit(info.title, w - pad * 2, titleSize, 900);
  ctx.save();
  ctx.font = '900 ' + titleFit.size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3.5, titleFit.size * 0.2); ctx.strokeStyle = '#0B0817';
  ctx.strokeText(titleFit.text, cx, titleY);
  ctx.fillStyle = hover ? '#FFF3C4' : '#FFFFFF'; ctx.fillText(titleFit.text, cx, titleY);
  ctx.restore();

  // 分隔线
  const divY = titleY + (tiny ? 14 : (narrow ? 18 : (compact ? 17 : 20)));
  ctx.save();
  const dw = Math.min(w * 0.62, narrow ? 62 : 150);
  const dg = ctx.createLinearGradient(cx - dw / 2, 0, cx + dw / 2, 0);
  dg.addColorStop(0, v46HexA(info.color, 0)); dg.addColorStop(0.5, v46HexA(info.color, 0.55)); dg.addColorStop(1, v46HexA(info.color, 0));
  ctx.strokeStyle = dg; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx - dw / 2, divY); ctx.lineTo(cx + dw / 2, divY); ctx.stroke();
  ctx.fillStyle = info.color; ctx.save(); ctx.translate(cx, divY); ctx.rotate(0.785); ctx.fillRect(-2.2, -2.2, 4.4, 4.4); ctx.restore();
  ctx.restore();

  // 描述文本（居中自动换行）
  const descY = y + (tiny ? 104 : (compact ? 154 : (narrow ? 176 : 202)));
  const boxH = narrow ? 70 : (tiny ? 46 : (compact ? 58 : 76));
  const boxY = y + h - (narrow ? 10 : (tiny ? 8 : 14)) - boxH;
  const descLh = tiny ? 11.8 : (narrow ? 14.5 : (compact ? 13.8 : 16.5));
  const descSize = tiny ? 9.2 : (narrow ? 10.2 : (compact ? 10.6 : 12.4));
  const descMax = Math.max(1, Math.min(12, Math.floor((boxY - 6 - descY) / descLh) + 1));
  if(info.desc) v46LvDrawWrapped(info.desc, cx, descY, w - pad * 2, descLh, descSize, 600, '#D6D1EE', descMax);

  // 底部提升值展示框
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.065)'; rr(x + pad, boxY, w - pad * 2, boxH, narrow ? 11 : (tiny ? 9 : 13)); ctx.fill();
  ctx.strokeStyle = v46HexA(info.color, 0.36); ctx.lineWidth = 1.2; rr(x + pad, boxY, w - pad * 2, boxH, narrow ? 11 : (tiny ? 9 : 13)); ctx.stroke();
  const bx = cx, bw = w - pad * 2 - (narrow ? 10 : (tiny ? 8 : 18));
  const labFs = tiny ? 7.5 : (narrow ? 8 : (compact ? 8.5 : 9.5));
  const labY = boxY + (tiny ? 8.5 : (narrow ? 12 : (compact ? 11 : 13)));
  ctx.fillStyle = '#FFE27A'; ctx.font = '900 ' + labFs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('▲ 提升', bx, labY);
  if(info.delta.length){
    const deltaText = info.delta.slice(0, 3).join(' · ');
    let dFs = tiny ? 8.3 : (narrow ? 8.8 : (compact ? 9.4 : 11));
    if(!narrow && !tiny && deltaText.length > 33) dFs = Math.max(9.6, dFs - 0.9);
    const dLh = tiny ? 10.8 : (narrow ? 12.5 : (compact ? 12.4 : 14.5));
    const dMax = tiny ? 2 : (narrow ? 3 : (compact ? 2 : 3));
    v46LvDrawWrapped(deltaText, bx, boxY + (tiny ? 19 : (narrow ? 25 : (compact ? 23 : 29))), bw, dLh, dFs, 800, '#FFF6D6', dMax);
  }
  ctx.restore();

  // 悬停时顶部闪光小星
  if(hover){
    ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = '#FFF3C4';
    for(let k = 0; k < 2; k++){
      const sx = x + w - (k ? 26 : 44) - pad, sy = y + (k ? 16 : 10) + ribH;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.785); ctx.fillRect(-2.2, -2.2, 4.4, 4.4); ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}
function v46DrawLevelUpScreen(){
  if(typeof G === 'undefined' || !G || !G.player) return;
  const cs = G.choices || [], rs = v46LevelUpCardRects();
  const age = v46LevelUpAnimAge();
  const aIn = v46EaseOut(age / 220);
  const narrow = W < 560;
  const shortH = H < 540;

  // 深色幕布 + 柔和径向光晕
  ctx.save();
  ctx.fillStyle = 'rgba(6,5,17,' + (0.90 + 0.07 * aIn).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H * 0.36, Math.min(W, H) * 0.08, W / 2, H * 0.48, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(255,210,63,' + (0.13 * aIn).toFixed(3) + ')');
  vg.addColorStop(0.34, 'rgba(109,40,217,' + (0.16 * aIn).toFixed(3) + ')');
  vg.addColorStop(0.68, 'rgba(30,20,64,' + (0.08 * aIn).toFixed(3) + ')');
  vg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 标题区：平滑淡入 + 轻微下落
  ctx.save(); ctx.globalAlpha = aIn; ctx.translate(0, (1 - aIn) * -8);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const lvNow = G.player.level || 1;
  const pillText = '升级！Lv ' + Math.max(1, lvNow - 1) + ' → Lv ' + lvNow;
  const pillFs = shortH ? 9.5 : (narrow ? 10.5 : 12.5);
  ctx.font = '900 ' + pillFs + 'px ' + FONT;
  const pw = Math.min(W - 40, Math.max(narrow ? 148 : 180, ctx.measureText(pillText).width + (narrow ? 46 : 58)));
  const ph = shortH ? 20 : (narrow ? 25 : 29), px = (W - pw) / 2, py = shortH ? 4 : 32;
  ctx.save(); ctx.shadowColor = 'rgba(255,210,63,0.35)'; ctx.shadowBlur = 16;
  const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
  pg.addColorStop(0, 'rgba(54,37,12,0.96)'); pg.addColorStop(1, 'rgba(28,21,46,0.96)');
  ctx.fillStyle = pg; ctx.strokeStyle = 'rgba(255,210,63,0.88)'; ctx.lineWidth = 1.6;
  rr(px, py, pw, ph, ph / 2); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#FFE27A'; ctx.font = '900 ' + pillFs + 'px ' + FONT;
  ctx.fillText('★ ' + pillText + ' ★', W / 2, py + ph / 2 + 0.5);

  const titleFs = shortH ? Math.min(21, W * 0.038, H * 0.062) : (narrow ? Math.min(25, W * 0.064) : Math.min(34, W * 0.032));
  const titleY = shortH ? 39 : (narrow ? 86 : 92);
  ctx.font = '900 ' + titleFs + 'px ' + FONT;
  ctx.lineWidth = Math.max(4, titleFs * 0.22); ctx.strokeStyle = '#0B0817';
  ctx.strokeText('选择一项强化', W / 2, titleY);
  const tg = ctx.createLinearGradient(0, titleY - titleFs * 0.55, 0, titleY + titleFs * 0.5);
  tg.addColorStop(0, '#FFF6C8'); tg.addColorStop(0.48, '#FFD23F'); tg.addColorStop(1, '#FF9F1C');
  ctx.fillStyle = tg; ctx.fillText('选择一项强化', W / 2, titleY);

  // 标题两侧装饰线 + 菱形
  const gapT = shortH ? Math.min(124, W * 0.18) : (narrow ? 90 : 146);
  const lineHalf = shortH ? Math.min(90, W * 0.14) : Math.min(132, W * 0.17);
  for(let s = -1; s <= 1; s += 2){
    const gx0 = W / 2 + s * gapT, gx1 = W / 2 + s * (gapT + lineHalf);
    const lg = ctx.createLinearGradient(gx0, 0, gx1, 0);
    lg.addColorStop(0, 'rgba(255,210,63,0.65)'); lg.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.strokeStyle = lg; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(gx0, titleY + 1); ctx.lineTo(gx1, titleY + 1); ctx.stroke();
    ctx.fillStyle = '#FFD23F'; ctx.save(); ctx.translate(gx0, titleY + 1); ctx.rotate(0.785); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
  }
  const subFs = shortH ? 9.6 : (narrow ? 10.2 : 12.2);
  const subTxt = '战斗已暂停 · 点击卡片或按 1-' + Math.max(1, rs.length) + ' 选择 · 剩余待选 ' + Math.max(1, G.pendingLv || 1) + ' 次';
  ctx.font = '700 ' + subFs + 'px ' + FONT; ctx.fillStyle = '#CFC6F0';
  ctx.fillText(v46UiClip(subTxt, W - 30, subFs, 700), W / 2, shortH ? 59 : (narrow ? 112 : 124));
  ctx.restore();

  // 卡片（错峰上滑 + 轻缩放）
  for(let i = 0; i < cs.length; i++){
    const r = rs[i]; if(!r) continue;
    const hover = V46_LV.mouseMoved && (typeof mouse !== 'undefined' && mouse && pointInRect(mouse, r));
    v46DrawLevelUpCard(cs[i], r, i, age, hover);
  }

  // 底部小提示（按所有卡片的底部计算，避免 2×2 布局落到两行卡片中间）
  let bottomY = 0;
  for(let i = 0; i < rs.length; i++){ bottomY = Math.max(bottomY, rs[i].y + rs[i].h); }
  const footY = Math.min(H - (shortH ? 15 : 22), bottomY + (shortH ? 12 : (narrow ? 34 : 26)));
  ctx.save(); ctx.globalAlpha = v46EaseOut((age - 260) / 260);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,226,122,0.72)'; ctx.font = '700 ' + (shortH ? 9 : (narrow ? 9.5 : 11)) + 'px ' + FONT;
  ctx.fillText('✦ 选择后立即生效 · 武器自动攻击 ✦', W / 2, footY);
  ctx.restore();
}