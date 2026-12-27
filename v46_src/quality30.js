/* V4.6.30 · Muse 全模式体验反馈修复（难度节奏 / 锁定透明 / 连战备战 / 模式机制 / 可读性） */
(function(){
  'use strict';
  var V = {
    runRef: null, runId: null, survive90: false,
    nextMoyuT: 0, nextInterestT: 0, richTipT: 0, richTipShown: false, richTipG: null,
    rush: { open: false }
  };
  var RUSH_NAMES = { wang:'王经理', zhang:'张总', sun:'太阳暴君', '404':'404不存在兽', ceo:'终极CEO周一' };

  function clamp30(v, a, b){ return Math.max(a, Math.min(b, v)); }

  function lockInfo(id){
    var beaten = false;
    try{ beaten = !!(PROF.modes && PROF.modes.endless && PROF.modes.hell) || !!(PROF.ach && PROF.ach.monday_end); }catch(e){}
    if(id === 'endless'){
      return { cond:'解锁条件：击败经典模式 BOSS「周一」', progress:(beaten ? '当前进度：已击败周一（1/1）' : '当前进度：尚未击败周一（0/1）') };
    }
    if(id === 'hell'){
      return { cond:'解锁条件：击败经典模式 BOSS「周一」', progress:(beaten ? '当前进度：已击败周一（1/1）' : '当前进度：尚未击败周一（0/1）') };
    }
    return { cond:'解锁条件：继续游玩解锁', progress:'当前进度：未满足' };
  }

  function rushRects(){
    var pw = Math.min(520, W - 28), ph = Math.min(500, H - 32), px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    var bw = Math.min(190, (pw - 36) / 2), bh = 44, by = py + ph - bh - 16;
    return { panel:{ x:px, y:py, w:pw, h:ph }, cancel:{ x:W / 2 - 8 - bw, y:by, w:bw, h:bh }, confirm:{ x:W / 2 + 8, y:by, w:bw, h:bh } };
  }

  function activeRushInfo(){
    try{
      var prof = (typeof v45Profile === 'function') ? v45Profile() : null;
      var rr = prof && prof.rushRun;
      if(rr && rr.active && rr.bosses && rr.index < rr.bosses.length){
        var id = rr.bosses[rr.index];
        return { active:true, index:rr.index, total:rr.bosses.length, boss:RUSH_NAMES[id] || id };
      }
    }catch(e){}
    return { active:false };
  }

  function openRushPrep(){
    try{
      if(MODE !== 'menu') return false;
      /* V4.6.36：无论从「更多玩法」还是模式页快捷入口进入，都先切到剧情地图页再弹备战确认，避免依赖调用方当前页面 */
      if(menuPage !== 'v45map'){
        menuPage = 'v45map';
        try{ if(typeof V45_UI !== 'undefined' && V45_UI){ V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; V45_UI.scroll = 0; V45_UI.drag = null; } }catch(e){}
        try{ if(typeof v45EnsureSelection === 'function') v45EnsureSelection(); }catch(e){}
        try{ if(G && G.v45){ try{ v45CleanupField(G.v45); }catch(e){} G.v45 = null; } }catch(e){}
      }
      V.rush.open = true;
      try{ if(typeof sfx === 'function') sfx('pick'); }catch(e){}
      return true;
    }catch(e){ return false; }
  }

  function drawRushPrep(){
    if(!V.rush.open) return;
    var rc = rushRects(), pn = rc.panel, ri = activeRushInfo();
    var compact = W < 480 || H < 640;
    var tx = pn.x + (compact ? 18 : 26), tw = pn.w - (compact ? 36 : 52);
    ctx.save();
    ctx.fillStyle = 'rgba(5,4,16,0.72)'; ctx.fillRect(0, 0, W, H);
    if(typeof uiPanel === 'function'){
      uiPanel(pn.x, pn.y, pn.w, pn.h, 20, { fill:'rgba(27,23,52,0.98)', stroke:'#FFD23F', lw:2 });
    } else {
      ctx.fillStyle = '#1B1734'; ctx.fillRect(pn.x, pn.y, pn.w, pn.h);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE27A'; ctx.font = '900 ' + (compact ? 19 : 23) + 'px ' + FONT;
    ctx.fillText('BOSS 连战 · 战前确认', tx, pn.y + 34);
    ctx.fillStyle = '#C4B5FD'; ctx.font = '700 ' + (compact ? 11.5 : 13) + 'px ' + FONT;
    ctx.fillText('连续挑战 3 位主线 BOSS（随机顺序）· 确认后才会开战', tx, pn.y + 62, tw);

    var y = pn.y + 96;
    var lines = [];
    lines.push(['可能遭遇', '王经理 / 张总 / 太阳暴君 / 404不存在兽 / 终极CEO周一', '#E5E7EB']);
    var charName = '打工人', weaponName = '人字拖', shopLv = 0, wins = 0;
    try{
      charName = (typeof charDef === 'function' && charDef(PROF.char || 'worker').name) || '打工人';
      weaponName = (typeof WEAPONS !== 'undefined' && WEAPONS[PROF.manual20] && WEAPONS[PROF.manual20].name) || charDef(PROF.char || 'worker').arm || '人字拖';
      var sh = PROF.shop || {}; for(var k in sh){ if(sh[k]) shopLv += Number(sh[k]) || 0; }
      wins = Number(PROF.totalWins) || 0;
    }catch(e){}
    lines.push(['当前练度', charName + ' · 初始武器「' + weaponName + '」 · 商店强化 ' + shopLv + ' 级 · 已通关 ' + wins + ' 次', '#9FE8FF']);
    lines.push(['推荐准备', '至少 2 件进化武器（主武器 8 级 + 被动 2 级）并点满商店基础强化后再挑战', '#FFD23F']);
    lines.push(['注意', 'BOSS 连战是独立高难玩法，不继承普通模式开局 Buff；误点不会直接开局', '#FFB3BC']);
    if(ri.active) lines.push(['未完成连战', '第 ' + (ri.index + 1) + ' / ' + ri.total + ' 场 · 当前 BOSS「' + ri.boss + '」，可从这里继续', '#86EFAC']);

    for(var i = 0; i < lines.length; i++){
      var row = lines[i];
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      if(typeof rr === 'function'){ rr(tx, y - 17, tw, 54, 12); ctx.fill(); }
      ctx.fillStyle = row[2]; ctx.font = '900 ' + (compact ? 11 : 12) + 'px ' + FONT;
      ctx.fillText(row[0], tx + 12, y - 2);
      ctx.fillStyle = '#F7F4FF'; ctx.font = '700 ' + (compact ? 10.5 : 12) + 'px ' + FONT;
      var txt = row[1];
      var lh = compact ? 16 : 18;
      if(typeof uiWrap === 'function'){ uiWrap(txt, tx + 12, y + 14, tw - 24, lh, 700, compact ? 10.5 : 12, '#F7F4FF', 'left', 2); }
      else { ctx.fillText(txt, tx + 12, y + 14, tw - 24); }
      y += 62;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(tx, rc.cancel.y - 12, tw, 1);
    ctx.restore();
    if(typeof uiButton === 'function'){
      uiButton(rc.cancel, '返回剧情页', 'secondary', compact ? 13.5 : 15);
      uiButton(rc.confirm, ri.active ? '继续连战' : '确认迎战', 'primary', compact ? 14.5 : 16);
    } else {
      ctx.fillStyle = '#FFC94A'; ctx.fillRect(rc.confirm.x, rc.confirm.y, rc.confirm.w, rc.confirm.h);
    }
  }

  function handleRushPointerAt(p, e){
    if(!V.rush.open) return false;
    try{ e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); }catch(_){}
    var rc = rushRects();
    V.rush.open = false;
    try{ if(typeof sfx === 'function') sfx('pick'); }catch(_){}
    if(p && typeof pointInRect === 'function' && pointInRect(p, rc.confirm)){
      try{ v45StartBossRush(); }catch(err){ console.error('[v4630 rush]', err); }
    }
    return true;
  }

  function onRushPointer(e){
    if(!V.rush.open) return;
    var p = null;
    try{ p = (typeof canvasPos === 'function') ? canvasPos(e) : null; }catch(_){}
    if(!p){
      try{ var b = cvs.getBoundingClientRect(); p = { x:(e.clientX - b.left) * W / b.width, y:(e.clientY - b.top) * H / b.height }; }catch(_){ p = null; }
    }
    handleRushPointerAt(p, e);
  }

  function onRushKey(e){
    if(!V.rush.open) return;
    if(e.key === 'Escape' || e.key === 'Backspace'){
      V.rush.open = false;
      try{ e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); }catch(_){}
      try{ if(typeof sfx === 'function') sfx('deny'); }catch(_){}
    }
  }

  function drawMoyuSpots(){
    try{
      if(!G || !G.player || G.modeId !== 'moyu' || !G._moyuSpots || !G._moyuSpots.length) return;
      var clock = G.clock || 0;
      for(var i = 0; i < G._moyuSpots.length; i++){
        var s = G._moyuSpots[i], left = s.until - G.t;
        if(left <= 0) continue;
        var pulse = 0.5 + 0.5 * Math.sin(clock * 4 + s.x * 0.03);
        var fade = clamp30(left / 1.5, 0, 1);
        ctx.save();
        ctx.globalAlpha = fade * (0.74 + 0.2 * pulse);
        if(!lowFx()){
          var gr = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r);
          gr.addColorStop(0, 'rgba(46,211,183,0.30)');
          gr.addColorStop(0.65, 'rgba(46,211,183,0.12)');
          gr.addColorStop(1, 'rgba(46,211,183,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(46,211,183,0.16)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        }
        ctx.strokeStyle = '#2ED3B7'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -clock * 24;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#EAFFF9'; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('摸鱼点', s.x, s.y - 5, s.r * 1.7);
        ctx.fillStyle = '#8FF5E0'; ctx.font = '700 10.5px ' + FONT;
        ctx.fillText('站内回血 · 伤害+15%', s.x, s.y + 14, s.r * 1.95);
        ctx.restore();
      }
    }catch(e){}
  }

  function onStep30(dt){
    try{
      if(typeof G === 'undefined' || !G || !G.player || MODE !== 'playing') return;
      var p = G.player, t = Number(G.t) || 0;
      // 新一局重置本局临时状态
      if(V.runRef !== G || V.runId !== G.runId){
        V.runRef = G; V.runId = G.runId;
        V.survive90 = false;
        V.nextMoyuT = t + 10;
        V.nextInterestT = t + 10;
        V.richTipT = t + 2.5;
        V.richTipShown = false;
        V.richTipG = null;
        try{ G._moyuSpots = []; G._moyuBuffUntil = 0; }catch(e){}
      }
      // 强化积压：30 秒后仍有待选（且不在试用期狂暴）则自动打开手动三选一，绝不自动选卡
      try{
        if(!G.v45 && typeof window.v4615OpenPending === 'function' && t >= 30 && G.pendingLv > 0){
          var hype = (typeof window.v4615HypeActive === 'function') ? window.v4615HypeActive() : false;
          var autoPref = (typeof prefs1 !== 'undefined' && prefs1 && prefs1.autoPick);
          if(!hype && !autoPref){
            if(window.v4615OpenPending()) return;
          }
        }
      }catch(e){}

      // 今日工单：任意模式单局存活 90 秒
      try{
        var elapsed = G.v45 ? Number(G.v45.elapsed || 0) : t;
        if(!V.survive90 && elapsed >= 90){
          V.survive90 = true;
          if(typeof dailyAdd === 'function') dailyAdd('survive90', 1);
        }
      }catch(e){}

      // 暴富：开局提示 + 每 10 秒利息（当前金币 6%，单次上限 30）
      if(G.modeId === 'rich'){
        try{
          if(!V.richTipShown && t >= V.richTipT){
            V.richTipShown = true;
            if(typeof banner === 'function') banner('暴富商店：按 B 或点顶部金币图标 · 消费返利 25%');
          }
          if(t >= V.nextInterestT){
            V.nextInterestT = t + 10;
            var bonus = Math.min(30, Math.floor((G.gold || 0) * 0.06));
            if(bonus >= 1 && G.gold !== undefined){
              G.gold += bonus;
              G._richInterestTotal = (G._richInterestTotal || 0) + bonus;
              if(typeof pushText === 'function') pushText({ x:p.x, y:p.y - 54, vy:-42, text:'暴富利息 +G' + bonus, color:'#FFD23F', size:17, life:1.1, max:1.1, bold:true });
            }
          }
        }catch(e){}
      }

      // 摸鱼：场上周期性刷新「摸鱼点」，站内回血 + 增伤 15%
      if(G.modeId === 'moyu'){
        try{
          if(!G._moyuSpots) G._moyuSpots = [];
          if(t >= V.nextMoyuT){
            if(G._moyuSpots.length < 2){
              var r = (typeof seedRandom2 === 'function') ? seedRandom2() : Math.random();
              var a;
              var distC = Math.hypot(p.x || 0, p.y || 0);
              if(distC > 520){ a = Math.atan2(-(p.y || 0), -(p.x || 0)) + (r - 0.5) * 1.4; }
              else { a = r * 6.283; }
              var spotD = Math.min(185, Math.max(112, Math.min(W, H) * 0.30));
              var sx = p.x + Math.cos(a) * spotD, sy = p.y + Math.sin(a) * spotD;
              G._moyuSpots.push({ x:sx, y:sy, r:56, born:t, until:t + 16 });
              if(typeof pushText === 'function') pushText({ x:sx, y:sy - 26, vy:-26, text:'摸鱼点出现！站进去回血+增伤', color:'#2ED3B7', size:15, life:1.3, max:1.3, bold:true });
              V.nextMoyuT = t + 20;
            } else {
              V.nextMoyuT = t + 4;
            }
          }
          var stepDt = Math.min(0.05, Math.max(0, Number(dt) || 0.033));
          for(var i = 0; i < G._moyuSpots.length; i++){
            var sp = G._moyuSpots[i];
            if(t >= sp.until) continue;
            if(Math.hypot(p.x - sp.x, p.y - sp.y) <= sp.r){
              G._moyuBuffUntil = t + 1.2;
              if(p.hp > 0 && p.hp < p.maxHp){ p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.025 * stepDt); }
            }
          }
          G._moyuSpots = G._moyuSpots.filter(function(s){ return s && t < s.until; });
        }catch(e){}
      }
    }catch(e){}
  }

  // 对外测试/自动化接口（不影响原有 API）
  window.__v4630 = {
    version:'4.6.30',
    lockInfo: lockInfo,
    rushRects: rushRects,
    openRushPrep: openRushPrep,
    rushState: function(){ return { open:!!V.rush.open, active:!!activeRushInfo().active }; },
    rushPointer: handleRushPointerAt,
    spots: function(){ return (typeof G !== 'undefined' && G && G._moyuSpots) ? G._moyuSpots.slice() : []; },
    drawMoyuSpots: drawMoyuSpots,
    tick: onStep30
  };

  try{
    if(typeof window !== 'undefined' && window.addEventListener){
      window.addEventListener('pointerdown', onRushPointer, true);
      window.addEventListener('keydown', onRushKey, true);
    }
  }catch(e){}

  try{
    if(typeof updateGame === 'function'){
      var __origUpdate30 = updateGame;
      updateGame = function(dt){
        var r = __origUpdate30.apply(this, arguments);
        try{ onStep30(dt); }catch(e){}
        return r;
      };
    }
  }catch(e){ console.warn('[v4630 updateGame]', e); }

  try{
    if(typeof drawAll === 'function'){
      var __origDrawAll30 = drawAll;
      drawAll = function(){
        var r = __origDrawAll30.apply(this, arguments);
        try{
          if(V.rush.open && (MODE !== 'menu' || menuPage !== 'v45map')) V.rush.open = false;
          if(V.rush.open) drawRushPrep();
        }catch(e){}
        return r;
      };
    }
  }catch(e){ console.warn('[v4630 drawAll]', e); }
})();

// 顶层函数声明：浏览器全局与微信/抖音小游戏模块包装内均能被主脚本直接调用
function v4630ModeLockInfo(id){ return window.__v4630.lockInfo(id); }
function v4630OpenRushPrep(){ return window.__v4630.openRushPrep(); }
function v4630DrawMoyuSpots(){ try{ if(window.__v4630 && window.__v4630.drawMoyuSpots) return window.__v4630.drawMoyuSpots(); }catch(e){} }
function v4630OnRushPointer(p, e){ try{ if(window.__v4630 && window.__v4630.rushState().open) return window.__v4630.rushPointer(p, e); }catch(err){} return false; }