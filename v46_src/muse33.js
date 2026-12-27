/* ==== V4.6.33 Muse 体验反馈专项运行时（注入在自动化测试标记之前，与主脚本同作用域） ====
   1) 自动弹卡真开关 autoCard33（默认开启=升级立即暂停手动三选一；关闭=只进待选胶囊手动点开）
   2) 战前准备「换武器 / 换角色」展开选择列表（不再只循环切换；锁定角色显示解锁条件）
   3) 秘境路线弹窗可暂停（右上角按钮 + P 键；恢复后回到路线弹窗）
   4) BOSS 连战开场 3.2 秒站位缓冲（BOSS 冻结并后移、玩家无敌、HUD 倒计时）
   5) 大额伤害地面危险红圈脉冲预警；复活 3 秒无敌倒计时提示
   6) 结算复盘建议增强；内部伤害来源 ID 兜底不再泄漏
*/
(function(){
  'use strict';

  try{
    if(typeof prefs1 === 'undefined' || !prefs1) prefs1 = {};
    if(prefs1.autoCard33 === undefined) prefs1.autoCard33 = true;
  }catch(e){}

  var prepPick = { kind:null, panel:null, closeRect:null, weaponRects:[], charRects:[] };
  var overlayPauseRect = { x:0, y:0, w:0, h:0 };
  var pausedOverlayRef = null;

  function v4633Clip(s, maxW, fs, weight){
    s = String(s == null ? '' : s);
    try{
      ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      if(ctx.measureText(s).width <= maxW) return s;
      while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      return s + '…';
    }catch(e){ return s; }
  }

  /* ---------- 1. 自动弹卡真开关 ---------- */
  var __origDefer33 = window.v4614DeferLevelUp;
  window.v4614DeferLevelUp = function(){
    try{
      if(typeof G !== 'undefined' && G && !G.v45 && G.player && G.pendingLv > 0){
        return prefs1.autoCard33 === false;
      }
    }catch(e){}
    return typeof __origDefer33 === 'function' ? __origDefer33.apply(this, arguments) : false;
  };

  /* ---------- 2. 战前准备选择弹窗 ---------- */
  function v4633OpenPrepPicker(kind){
    if(kind !== 'weapon' && kind !== 'char') return false;
    prepPick.kind = kind;
    prepPick.panel = null; prepPick.closeRect = null;
    prepPick.weaponRects = []; prepPick.charRects = [];
    try{ sfx('pick'); }catch(e){}
    return true;
  }

  function v4633PrepPointer(p){
    if(!prepPick.kind) return false;
    try{
      if(prepPick.closeRect && pointInRect(p, prepPick.closeRect)){
        prepPick.kind = null; try{ sfx('pick'); }catch(e){}
        return true;
      }
      var rects = (prepPick.kind === 'weapon' ? prepPick.weaponRects : prepPick.charRects) || [];
      for(var i = 0; i < rects.length; i++){
        if(pointInRect(p, rects[i])){
          if(prepPick.kind === 'weapon'){
            var id = rects[i].item || '';
            try{ PROF.manual20 = id; saveProf(); }catch(e){}
            var wd = id && typeof WEAPONS !== 'undefined' ? WEAPONS[id] : null;
            try{ sfx('pick'); }catch(e){}
            try{ showMenuToast('初始武器：' + (wd ? wd.name : '角色专属'), wd ? wd.color : '#FFD23F'); }catch(e){}
            prepPick.kind = null;
            return true;
          }
          var c = rects[i].item;
          if(c && typeof charUnlocked === 'function' && !charUnlocked(c)){
            try{ sfx('deny'); }catch(e){}
            try{ showMenuToast('未解锁：' + (c.cond || '继续游玩解锁'), '#FFB3BC'); }catch(e){}
            return true;
          }
          if(c){
            try{ PROF.char = c.id; saveProf(); }catch(e){}
            var rc = (typeof rarityOf === 'function') ? rarityOf(c.id) : { color:(c.color || '#FFD23F') };
            try{ sfx('pick'); }catch(e){}
            try{ showMenuToast('角色：' + c.name, (rc && rc.color) || '#FFD23F'); }catch(e){}
          }
          prepPick.kind = null;
          return true;
        }
      }
      if(!prepPick.panel || !pointInRect(p, prepPick.panel)){
        prepPick.kind = null; try{ sfx('back'); }catch(e){}
        return true;
      }
      return true;
    }catch(e){ return false; }
  }

  function v4633PrepKey(k){
    if(!prepPick.kind) return false;
    if(k === 'escape'){ prepPick.kind = null; try{ sfx('back'); }catch(e){} return true; }
    return true;
  }

  function v4633DrawPrepPicker(){
    if(!prepPick.kind) return;
    var isW = prepPick.kind === 'weapon', items;
    if(isW){ items = ['', 'slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee']; }
    else { items = (typeof CHARS !== 'undefined' ? CHARS : []).filter(function(c){ return !c.secret; }); }
    if(!items.length) return;
    var mob = W < 560;
    var cols = mob ? 2 : (isW ? 4 : 3);
    var gap = 10, pad = 16;
    var pw = Math.min(mob ? W - 20 : 760, W - 20);
    var rows = Math.ceil(items.length / cols);
    var headH = 64, footH = 34;
    var maxGridH = Math.max(120, H - 40 - headH - footH - pad);
    var ch = isW ? 78 : 96;
    if(rows * ch + (rows - 1) * gap > maxGridH){
      ch = Math.max(52, Math.floor((maxGridH - (rows - 1) * gap) / rows));
    }
    var cw = (pw - pad * 2 - gap * (cols - 1)) / cols;
    var ph = Math.min(H - 40, headH + rows * ch + (rows - 1) * gap + footH + pad);
    var px = W / 2 - pw / 2, py = H / 2 - ph / 2;
    prepPick.panel = { x:px, y:py, w:pw, h:ph };
    prepPick.closeRect = { x:px + pw - 46, y:py + 12, w:34, h:34 };
    var cr = prepPick.closeRect;
    ctx.save();
    ctx.fillStyle = 'rgba(8,7,20,0.80)'; ctx.fillRect(0, 0, W, H);
    try{
      if(typeof uiPanel === 'function') uiPanel(px, py, pw, ph, 20, { fill:'#1D1838', stroke:'#FFD23F', lw:2.2 });
      else throw new Error('no uiPanel');
    }catch(e){
      ctx.fillStyle = '#1D1838'; rr(px, py, pw, ph, 20); ctx.fill();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2.2; rr(px, py, pw, ph, 20); ctx.stroke();
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 20px ' + FONT;
    ctx.fillText(isW ? '选择初始武器' : '选择角色', px + pad, py + 28);
    ctx.fillStyle = '#B9B2D6'; ctx.font = '700 11px ' + FONT;
    ctx.fillText(isW ? '点选后立即生效，可随时在战前准备页更换' : '未解锁角色点击会显示解锁条件', px + pad, py + 49);

    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.arc(cr.x + 17, cr.y + 17, 16, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✕', cr.x + 17, cr.y + 18);

    var outRects = [];
    for(var i = 0; i < items.length; i++){
      var col = i % cols, row = Math.floor(i / cols);
      var r = { x:px + pad + col * (cw + gap), y:py + headH + row * (ch + gap), w:cw, h:ch };
      var it = items[i];
      var sel, locked = false, name, glyph, color, sub;
      if(isW){
        sel = (typeof PROF !== 'undefined' && (PROF.manual20 || '')) === it;
        var wd = it && typeof WEAPONS !== 'undefined' ? WEAPONS[it] : null;
        name = wd ? wd.name : '角色专属'; glyph = wd ? wd.glyph : '专'; color = wd ? wd.color : '#FFD23F';
        sub = wd ? ((wd.maxLvl || 6) + ' 级满级觉醒') : '跟随当前角色';
      } else {
        var c = it;
        sel = typeof PROF !== 'undefined' && (PROF.char || 'worker') === c.id;
        locked = (typeof charUnlocked === 'function') ? !charUnlocked(c) : false;
        name = c.name; glyph = c.glyph || '?'; color = c.color || '#FFD23F';
        sub = locked ? (c.cond || '尚未解锁') : (c.passive || '');
      }
      ctx.save();
      if(locked) ctx.globalAlpha = 0.68;
      ctx.fillStyle = sel ? 'rgba(255,210,63,0.16)' : (locked ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.065)');
      ctx.strokeStyle = sel ? '#FFD23F' : (locked ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.22)');
      ctx.lineWidth = sel ? 2.4 : 1.3;
      rr(r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(r.x + 26, r.y + 26, 16, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#1A1530'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(glyph, r.x + 26, r.y + 27);
      ctx.textAlign = 'left';
      ctx.fillStyle = sel ? '#FFE27A' : '#FFFFFF'; ctx.font = '900 ' + (mob ? 12.5 : 13.5) + 'px ' + FONT;
      ctx.fillText(v4633Clip(name, r.w - 54, mob ? 12.5 : 13.5, 900), r.x + 48, r.y + 20);
      ctx.fillStyle = locked ? '#FFB3BC' : '#C4B5FD'; ctx.font = '700 ' + (mob ? 9.8 : 10.5) + 'px ' + FONT;
      ctx.fillText(v4633Clip(sub, r.w - 20, mob ? 9.8 : 10.5, 700), r.x + 10, r.y + ch - 30);
      if(locked){
        ctx.fillStyle = '#FFB3BC'; ctx.font = '800 10px ' + FONT;
        ctx.fillText('未解锁', r.x + 10, r.y + ch - 13);
      } else if(sel){
        ctx.fillStyle = '#FFD23F'; ctx.font = '800 10px ' + FONT;
        ctx.fillText('◆ 当前选择', r.x + 10, r.y + ch - 13);
      }
      ctx.restore();
      outRects.push({ x:r.x, y:r.y, w:r.w, h:r.h, item:it });
    }
    if(isW) prepPick.weaponRects = outRects; else prepPick.charRects = outRects;

    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('点空白处或右上角 ✕ 关闭 · Esc 返回', px + pw / 2, py + ph - 16);
    ctx.restore();
  }

  if(typeof drawPrepPage === 'function'){
    var __origDrawPrepPage33 = drawPrepPage;
    drawPrepPage = function(){
      var r = __origDrawPrepPage33.apply(this, arguments);
      try{ v4633DrawPrepPicker(); }catch(e){ console.warn('[muse33 prep picker]', e); }
      return r;
    };
  }

  /* ---------- 3. 秘境路线弹窗暂停 ---------- */
  function v4633OverlayPausePointer(p){
    if(typeof MODE === 'undefined' || MODE !== 'v45overlay' || !V45_UI || !V45_UI.overlay) return false;
    if(overlayPauseRect && overlayPauseRect.w > 0 && pointInRect(p, overlayPauseRect)){
      return v4633PauseOverlay();
    }
    return false;
  }

  function v4633PauseOverlay(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'v45overlay' || !V45_UI || !V45_UI.overlay) return false;
      pausedOverlayRef = V45_UI.overlay;
      if(G) G.pausedByBlur = false;
      MODE = 'paused';
      try{ sfx('pick'); }catch(e){}
      return true;
    }catch(e){ return false; }
  }

  if(typeof v4616DrawDungeonBranchOverlay === 'function'){
    var __origDrawBranch33 = v4616DrawDungeonBranchOverlay;
    v4616DrawDungeonBranchOverlay = function(ov, rectsOut){
      var r = __origDrawBranch33.apply(this, arguments);
      try{
        var rr2 = { x:W - 50, y:12, w:38, h:38 };
        overlayPauseRect = rr2;
        ctx.save();
        ctx.fillStyle = 'rgba(27,23,52,0.95)'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rr2.x + 19, rr2.y + 19, 18, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE27A'; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Ⅱ', rr2.x + 19, rr2.y + 20);
        ctx.restore();
      }catch(e){}
      return r;
    };
  }

  if(typeof v45PauseAction === 'function'){
    var __origV45PauseAction33 = v45PauseAction;
    v45PauseAction = function(id){
      try{
        if(id === 'resume' && pausedOverlayRef && V45_UI && V45_UI.overlay === pausedOverlayRef && G && G.v45){
          pausedOverlayRef = null;
          MODE = 'v45overlay';
          try{ sfx('pick'); }catch(e){}
          return;
        }
      }catch(e){}
      pausedOverlayRef = null;
      return __origV45PauseAction33.apply(this, arguments);
    };
  }

  /* ---------- 4. BOSS 连战 3.2 秒站位缓冲 ---------- */
  if(typeof v45RushScaleBoss === 'function'){
    var __origRushScaleBoss33 = v45RushScaleBoss;
    v45RushScaleBoss = function(v, idx){
      var r = __origRushScaleBoss33.apply(this, arguments);
      try{
        if(v && (v.mode === 'rush' || v.rush) && v.bossV45){
          var b = v.bossV45;
          b.freeze = Math.max(Number(b.freeze) || 0, 3.2);
          b.x = 0;
          b.y = Math.min(Number(b.y) || 0, -340);
          if(G){
            if(G.player) G.player.inv = Math.max(G.player.inv || 0, 3.2);
            G.v4633RushGraceT = 3.2;
          }
        }
      }catch(e){}
      return r;
    };
  }

  /* ---------- 5. 复活保护倒计时 + 大额伤害红圈预警 ---------- */
  if(typeof confirmRevive === 'function'){
    var __origConfirmRevive33 = confirmRevive;
    confirmRevive = function(){
      var r = __origConfirmRevive33.apply(this, arguments);
      try{
        if(G && G.player){
          G.player.inv = Math.max(G.player.inv || 0, 3.0);
          G.v4633ReviveT = 3.0;
        }
      }catch(e){}
      return r;
    };
  }

  function v4633DrawDangerRings(){
    try{
      if(typeof G === 'undefined' || !G || !G.hazards || !G.hazards.length) return;
      if(typeof MODE !== 'undefined' && !(MODE === 'playing' || MODE === 'levelup' || MODE === 'paused' || MODE === 'revive')) return;
      var t = (typeof G.clock === 'number' ? G.clock : (G.t || 0));
      for(var i = 0; i < G.hazards.length; i++){
        var h = G.hazards[i];
        if(!h || h.dead || h.done) continue;
        var left = (h.dur || 0) - (h.t || 0);
        if(left <= 0.06) continue;
        var big = !!(h.eliteWarn || h.bossRad || h.v4633Danger || (h.dmg || 0) >= 12 || (h.r || 0) >= 95);
        if(!big) continue;
        var isBoss = !!(h.bossRad || (h.r || 0) >= 115);
        var pulse = 0.5 + 0.5 * Math.sin(t * 12 + i * 1.3);
        ctx.save();
        ctx.fillStyle = isBoss ? ('rgba(239,68,68,' + (0.12 + 0.10 * pulse).toFixed(3) + ')') : ('rgba(255,159,28,' + (0.10 + 0.08 * pulse).toFixed(3) + ')');
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r || 70, 0, 6.283); ctx.fill();
        ctx.strokeStyle = isBoss ? '#FF5C6C' : '#FFB03A'; ctx.lineWidth = 3.4;
        ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 32;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r || 70, 0, 6.283); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(h.x, h.y, (h.r || 70) - 7, -1.57, -1.57 + 6.283 * Math.max(0, Math.min(1, 1 - left / Math.max(0.01, h.dur || 1)))); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.min(22, Math.max(15, (h.r || 70) * 0.3)) + 'px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', h.x, h.y + 1);
        ctx.restore();
      }
    }catch(e){}
  }

  if(typeof overlay1 === 'function'){
    var __origOverlay133 = overlay1;
    overlay1 = function(){
      var r = __origOverlay133.apply(this, arguments);
      try{ v4633DrawDangerRings(); }catch(e){}
      return r;
    };
  }

  /* ---------- 6. updateGame / drawAll：倒计时与 HUD 徽标 ---------- */
  if(typeof updateGame === 'function'){
    var __origUpdateGame33 = updateGame;
    updateGame = function(dt){
      var r = __origUpdateGame33.apply(this, arguments);
      try{
        if(typeof G !== 'undefined' && G && typeof MODE !== 'undefined' && MODE === 'playing'){
          var d = Number(dt) || 0;
          if(G.v4633ReviveT > 0) G.v4633ReviveT = Math.max(0, G.v4633ReviveT - d);
          if(G.v4633RushGraceT > 0) G.v4633RushGraceT = Math.max(0, G.v4633RushGraceT - d);
        }
      }catch(e){}
      return r;
    };
  }

  function v4633DrawBadge(y, txt, col){
    try{
      ctx.save();
      ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var w = Math.min(W - 24, Math.max(150, ctx.measureText(txt).width + 28)), h = 28;
      ctx.fillStyle = 'rgba(12,10,26,0.84)'; rr(W / 2 - w / 2, y - h / 2, w, h, 14); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; rr(W / 2 - w / 2, y - h / 2, w, h, 14); ctx.stroke();
      ctx.fillStyle = col; ctx.fillText(txt, W / 2, y + 1);
      ctx.restore();
    }catch(e){}
  }

  function v4633DrawStatusBadges(){
    try{
      if(typeof G === 'undefined' || !G || !G.player || typeof MODE === 'undefined' || MODE !== 'playing') return;
      var y0 = Math.max(84, Math.min(140, H * 0.18));
      if(G.v4633ReviveT > 0) v4633DrawBadge(y0, '复活保护中 ' + G.v4633ReviveT.toFixed(1) + 's · 无敌', '#B69CFF');
      if(G.v4633RushGraceT > 0) v4633DrawBadge(y0 + 36, 'BOSS 站位缓冲 ' + G.v4633RushGraceT.toFixed(1) + 's · 找位置躲弹幕', '#FFD23F');
    }catch(e){}
  }

  if(typeof drawAll === 'function'){
    var __origDrawAll33 = drawAll;
    drawAll = function(){
      var r = __origDrawAll33.apply(this, arguments);
      try{ v4633DrawStatusBadges(); }catch(e){}
      return r;
    };
  }

  /* ---------- 7. 结算建议增强（复盘 recommend 更具体） ---------- */
  function v4633BetterAdvice(rv){
    var base = (rv && rv.recommend) ? String(rv.recommend) : '';
    var tips = [];
    if(rv && rv.failReason && String(rv.failReason).indexOf('查岗') >= 0) tips.push('查岗红圈出现先横移离开');
    if(rv && rv.tSec && rv.dmgTaken / Math.max(1, rv.tSec) > 0.8) tips.push('承伤偏高：优先移速/护盾，别贴脸');
    if(rv && rv.maxCombo != null && rv.maxCombo < 30) tips.push('清群不足：主武器升到 6 级 + 被动 2 级进化');
    if(!tips.length) tips.push('升级立即手动选卡，主武器 6 级 + 被动 2 级触发进化');
    var add = tips.slice(0, 2).join('；');
    return base ? (base.indexOf(add) >= 0 ? base : base + '；' + add) : add;
  }
  if(typeof v4616BuildRunReview === 'function'){
    var __origReview33 = v4616BuildRunReview;
    v4616BuildRunReview = function(){
      var rv = __origReview33.apply(this, arguments);
      try{
        if(rv && !rv.win && rv.recommend){
          rv.recommend = v4633BetterAdvice(rv);
          if(G){ G._v4633Recommend = rv.recommend; }
        }
      }catch(e){}
      return rv;
    };
  }

  /* 供主脚本补丁点调用的全局入口（主脚本为 sloppy mode，window 属性可直接作为全局名解析） */
  window.v4633OpenPrepPicker = v4633OpenPrepPicker;
  window.v4633PrepPointer = v4633PrepPointer;
  window.v4633PrepKey = v4633PrepKey;
  window.v4633PauseOverlay = v4633PauseOverlay;
  window.v4633OverlayPointer = v4633OverlayPausePointer;

  /* 测试辅助接口（只读/调试，不影响正常玩法） */
  window.__muse33 = {
    version: '4.6.33',
    autoCard: function(){ return prefs1.autoCard33 !== false; },
    setAutoCard: function(v){
      prefs1.autoCard33 = !!v;
      try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(e){}
      return prefs1.autoCard33;
    },
    openPrepPicker: v4633OpenPrepPicker,
    prepPick: function(){ return prepPick; },
    prepPointer: v4633PrepPointer,
    prepKey: v4633PrepKey,
    pauseOverlayRect: function(){ return overlayPauseRect; },
    overlayPause: v4633PauseOverlay,
    overlayPausePointer: v4633OverlayPausePointer,
    pausedOverlay: function(){ return pausedOverlayRef; },
    reviveT: function(){ return G ? (G.v4633ReviveT || 0) : 0; },
    rushGraceT: function(){ return G ? (G.v4633RushGraceT || 0) : 0; },
    drawDangerRings: v4633DrawDangerRings,
    drawStatusBadges: v4633DrawStatusBadges,
    betterAdvice: v4633BetterAdvice
  };
})();