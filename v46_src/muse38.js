/* ==========================================================================
 * V4.6.38 —— P1 体验升级（在 V4.6.37 之上的最外层增量补丁）
 *  P1-1 一键开割 + 主页收束（记住上次模式/角色/初始武器/公司制度，更多玩法三组）
 *  P1-2 构筑全程可见（底部武器/被动两排 + 制度/命运卡角标；暂停页完整构筑；升级卡关系）
 *  P1-3 地图 UI（右上小地图 + 屏外方向箭头 + 功能区标签/冷却 + 路线卡）
 *  P1-4 任务 UI（左下任务卡 + 事件进度/结果 + 每日规则/今日编号 + 结算任务与长期目标贡献）
 * 只做增量包装/覆盖，不改写既有核心逻辑；不碰存档/解锁/每日记录/移动端操作与 v4.6.37 结算链路。
 * ========================================================================== */
(function(){
  'use strict';
  var ver = '4.6.38';
  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function drawErr(tag, e){ try{ window.__muse38DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }
  function hitRect(r, p){ return !!(r && r.w > 0 && r.h > 0 && p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h); }
  function isMobile38(){ return W < 640; }

  /* ---------- 通用绘制小工具 ---------- */
  function pFill(x, y, w, h, r, fill, stroke, lw){
    if(w <= 0 || h <= 0) return;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, Math.min(w, h) / 2)));
    if(fill){ ctx.fillStyle = fill; ctx.fill(); }
    if(stroke){ ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function pGrad(x, y, w, h, c1, c2){ var g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; }
  function pFit(txt, maxW, fs, weight){
    txt = String(txt == null ? '' : txt);
    try{
      ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
      if(ctx.measureText(txt).width <= maxW) return txt;
      var s = txt, i = 0;
      while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      return s + '…';
    }catch(e){ return txt; }
  }
  function pText(txt, x, y, fs, color, maxW, align, weight, baseline){
    ctx.save();
    ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
    ctx.textAlign = align || 'left'; ctx.textBaseline = baseline || 'middle'; ctx.fillStyle = color;
    var s = maxW ? pFit(txt, maxW, fs, weight || 800) : String(txt == null ? '' : txt);
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function pWrap(txt, x, y, fs, color, maxW, lineH, maxLines, weight){
    var str = String(txt == null ? '' : txt), lines = [], cur = '';
    try{
      ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      for(var i = 0; i < str.length; i++){
        var ch = str[i];
        if(ch === '\n'){ lines.push(cur); cur = ''; continue; }
        if(cur && ctx.measureText(cur + ch).width > maxW){ lines.push(cur); cur = ch; if(maxLines && lines.length >= maxLines) break; }
        else cur += ch;
      }
      if(cur && (!maxLines || lines.length < maxLines)) lines.push(cur);
      if(maxLines && lines.length >= maxLines && i < str.length){ lines[maxLines - 1] = pFit(lines[maxLines - 1] + '…', maxW, fs, weight || 700); }
    }catch(e){ lines = [str]; }
    for(var k = 0; k < lines.length; k++){
      ctx.save(); ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT; ctx.fillStyle = color;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lines[k], x, y + k * lineH); ctx.restore();
    }
    return lines.length;
  }
  function pTinyIcon(kind, cx, cy, r, color){
    // 简洁矢量小图标（不依赖外部素材）
    ctx.save();
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.6, r * 0.16); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if(kind === 'target'){
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.36, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.4, r * 0.13), 0, 6.283); ctx.fill();
    } else if(kind === 'gift'){
      ctx.strokeRect(cx - r * 0.62, cy - r * 0.22, r * 1.24, r * 0.86);
      ctx.beginPath(); ctx.moveTo(cx - r * 0.74, cy - r * 0.22); ctx.lineTo(cx + r * 0.74, cy - r * 0.22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.22); ctx.lineTo(cx, cy + r * 0.66); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - r * 0.26, cy - r * 0.46, r * 0.22, 0, Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + r * 0.26, cy - r * 0.46, r * 0.22, Math.PI * 1.4, 6.283); ctx.stroke();
    } else if(kind === 'build'){
      ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy + r * 0.55); ctx.lineTo(cx - r * 0.55, cy - r * 0.1); ctx.lineTo(cx - r * 0.18, cy + r * 0.16); ctx.lineTo(cx + r * 0.12, cy - r * 0.52); ctx.lineTo(cx + r * 0.5, cy + r * 0.16); ctx.lineTo(cx + r * 0.5, cy + r * 0.55); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy + r * 0.58); ctx.lineTo(cx + r * 0.7, cy + r * 0.58); ctx.stroke();
    } else if(kind === 'calendar'){
      ctx.strokeRect(cx - r * 0.64, cy - r * 0.54, r * 1.28, r * 1.16);
      ctx.beginPath(); ctx.moveTo(cx - r * 0.64, cy - r * 0.16); ctx.lineTo(cx + r * 0.64, cy - r * 0.16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.3, cy - r * 0.74); ctx.lineTo(cx - r * 0.3, cy - r * 0.4); ctx.moveTo(cx + r * 0.3, cy - r * 0.74); ctx.lineTo(cx + r * 0.3, cy - r * 0.4); ctx.stroke();
    } else if(kind === 'sword'){
      ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy + r * 0.55); ctx.lineTo(cx + r * 0.55, cy - r * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy - r * 0.18); ctx.lineTo(cx + r * 0.18, cy + r * 0.5); ctx.stroke();
    } else if(kind === 'compass'){
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r * 0.32, cy - r * 0.32); ctx.lineTo(cx - r * 0.12, cy + r * 0.14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.32, cy + r * 0.32); ctx.lineTo(cx + r * 0.1, cy - r * 0.12); ctx.stroke();
    } else if(kind === 'star'){
      ctx.beginPath();
      for(var i = 0; i < 10; i++){ var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.34 : r * 0.7; var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill();
    } else if(kind === 'gear'){
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, 6.283); ctx.stroke();
      for(var j = 0; j < 6; j++){ var a2 = j * Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a2) * r * 0.5, cy + Math.sin(a2) * r * 0.5); ctx.lineTo(cx + Math.cos(a2) * r * 0.76, cy + Math.sin(a2) * r * 0.76); ctx.stroke(); }
    } else if(kind === 'shirt'){
      ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy - r * 0.34); ctx.lineTo(cx - r * 0.28, cy - r * 0.62); ctx.lineTo(cx, cy - r * 0.34); ctx.lineTo(cx + r * 0.28, cy - r * 0.62); ctx.lineTo(cx + r * 0.7, cy - r * 0.34); ctx.lineTo(cx + r * 0.46, cy + r * 0.08); ctx.lineTo(cx + r * 0.46, cy + r * 0.62); ctx.lineTo(cx - r * 0.46, cy + r * 0.62); ctx.lineTo(cx - r * 0.46, cy + r * 0.08); ctx.closePath(); ctx.stroke();
    } else if(kind === 'bag'){
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.28, r * 0.4, Math.PI, 0); ctx.stroke();
      ctx.strokeRect(cx - r * 0.64, cy - r * 0.28, r * 1.28, r * 0.9);
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.45, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  /* ==========================================================================
   * P1-1 数据层：上次开局记忆 / 新玩家判断 / 名称缩写
   * ========================================================================== */
  function P38(){ try{ if(!PROF.v4638 || typeof PROF.v4638 !== 'object') PROF.v4638 = {}; return PROF.v4638; }catch(e){ return {}; } }
  function modeName38(id){ try{ return modeDef(id || 'normal').name || '正常上班'; }catch(e){ return '正常上班'; } }
  function charName38(id){ try{ return charDef(id || 'worker').name || '打工人'; }catch(e){ return '打工人'; } }
  function ruleName38(id){ try{ return (id && RULES[id]) ? RULES[id].name : '无制度'; }catch(e){ return '无制度'; } }
  function ruleShort38(id){ try{ if(!id || !RULES[id]) return '无制度'; var n = RULES[id].name || ''; return n.replace(/制度$/, '').trim() || n; }catch(e){ return '无制度'; } }
  function weaponShort38(id){
    try{
      var full = wName ? wName({ id:id, evolved:false }) : (WEAPONS[id] && WEAPONS[id].name) || '';
      if(!full && WEAPONS[id]) full = WEAPONS[id].name;
      var map = { slipper:'人字拖', horn:'大喇叭', keyboard:'键盘', bomb:'表情包', stapler:'订书机', coffee:'美式' };
      return map[id] || full || id || '人字拖';
    }catch(e){ return id || '人字拖'; }
  }
  function weaponFull38(id){ try{ return (WEAPONS[id] && WEAPONS[id].name) || id || '人字拖回旋'; }catch(e){ return '人字拖回旋'; } }
  function passiveName38(id){ try{ for(var i = 0; i < PASSIVES.length; i++){ if(PASSIVES[i].id === id) return PASSIVES[i].name; } }catch(e){} return id || ''; }
  function evoNeedOfWeapon38(id){ try{ if(typeof EVO !== 'undefined' && EVO[id]) return { base:EVO[id].need, needTxt:EVO[id].needTxt, evoName:EVO[id].name, desc:EVO[id].desc }; }catch(e){} return null; }
  function isNewPlayer38(){
    try{
      if(P38().lastStart) return false;
      if((Number(PROF.startedRuns) || 0) > 0 || (Number(PROF.totalRuns) || 0) > 0 || (Number(PROF.totalWins) || 0) > 0) return false;
      if((Number(PROF.gold) || 0) > 0 || (Number(PROF.goldSpent) || 0) > 0) return false;
      if(PROF.chars && Object.keys(PROF.chars).length) return false;
      if(PROF.shop && Object.keys(PROF.shop).length) return false;
      if(PROF.codex && Object.keys(PROF.codex).length) return false;
      if(PROF.ach && Object.keys(PROF.ach).length) return false;
      if(PROF.v45 && (Number(PROF.v45.mastery) > 0 || Number(PROF.v45.skinShards) > 0 || (PROF.v45.bossRush && Number(PROF.v45.bossRush.clears) > 0))) return false;
      return true;
    }catch(e){ return true; }
  }
  function effectiveCfg38(){
    var p = P38();
    var ls = p.lastStart && typeof p.lastStart === 'object' ? p.lastStart : null;
    var raw = ls ? ls : {
      mode: (PROF.mode && modeDef(PROF.mode).id) ? PROF.mode : 'normal',
      char: PROF.char || 'worker',
      weapon: (PROF.manual20 && WEAPONS[PROF.manual20]) ? PROF.manual20 : '',
      weaponId: '',
      rule: (p.lastRule && RULES[p.lastRule]) ? p.lastRule : ''
    };
    var md = null;
    try{ md = modeDef(raw.mode || 'normal'); }catch(e){ md = null; }
    if(!md || !md.id || (md.locked && md.locked())) md = modeDef('normal');
    var cid = raw.char || 'worker';
    try{ if(!charUnlocked(charDef(cid))) cid = 'worker'; }catch(e){ cid = 'worker'; }
    var wid = (raw.weapon && WEAPONS[raw.weapon]) ? raw.weapon : '';
    var rule = (raw.rule && RULES[raw.rule]) ? raw.rule : '';
    return { mode: md.id, char: cid, weapon: wid, weaponId: raw.weaponId || wid || '', rule: rule, fromSaved: !!ls };
  }
  function cfgWeaponId38(cfg){
    if(cfg.weapon && WEAPONS[cfg.weapon]) return cfg.weapon;
    if(cfg.weaponId && WEAPONS[cfg.weaponId]) return cfg.weaponId;
    try{
      var c = charDef(cfg.char || 'worker');
      if(c && c.id !== 'worker') return 'slipper';
    }catch(e){}
    return 'slipper';
  }
  function syncLastFromG38(){
    if(typeof G === 'undefined' || !G || typeof MODE === 'undefined') return;
    if(MODE !== 'playing' && MODE !== 'levelup' && MODE !== 'paused') return;
    if(G.v45 || G.isDaily || G.isChallenge || G.fairRun || G.launch2) return;
    var p = P38();
    var wid = 'slipper';
    try{ if(G.player && G.player.weapons && G.player.weapons[0]) wid = G.player.weapons[0].id || 'slipper'; }catch(e){}
    var wchoice = (PROF.manual20 && WEAPONS[PROF.manual20]) ? PROF.manual20 : '';
    var m = G.modeId || PROF.mode || 'normal';
    var prevRule = (p.lastStart && p.lastStart.rule) || '';
    var rule = (G.cardRuleId && RULES[G.cardRuleId]) ? G.cardRuleId : '';
    p.lastStart = { mode:m, char:(G.charId || PROF.char || 'worker'), weapon:wchoice, weaponId:wid, rule:rule, at:nowMs() };
    if(rule) p.lastRule = rule;
    // 兼容已有存档：没有 lastRule 时沿用上一次的暂存选择
    p.lastRule = (P38().lastRule && RULES[P38().lastRule]) ? P38().lastRule : prevRule;
    try{ saveProf(); }catch(e){}
  }
  try{
    if(typeof startGame === 'function'){
      var __p38OrigStartGame = startGame;
      startGame = function(){
        var r = __p38OrigStartGame.apply(this, arguments);
        try{ syncLastFromG38(); }catch(e){ drawErr('syncLastFromG', e); }
        return r;
      };
    }
  }catch(e){ drawErr('wrapStartGame', e); }

  function quickStart38(){
    var cfg = effectiveCfg38();
    var md = safe(function(){ return modeDef(cfg.mode || 'normal'); }, null) || { id:'normal', name:'正常上班' };
    if(md.locked && md.locked()){
      menuPage = 'modes'; MODE = 'menu';
      try{
        var li = (typeof v4630ModeLockInfo === 'function') ? v4630ModeLockInfo(md.id) : null;
        showMenuToast('「' + md.name + '」尚未解锁：' + (li ? (li.cond + ' · ' + li.progress) : '先击败 BOSS 周一'), '#FFD23F');
      }catch(e){}
      try{ sfx('deny'); }catch(e){}
      return false;
    }
    var cid = cfg.char || 'worker';
    try{ if(!charUnlocked(charDef(cid))) cid = 'worker'; }catch(e){ cid = 'worker'; }
    try{ SPLASH.done = true; }catch(e){}
    menuModal = null; pauseConfirm = null; END_TAB = 'summary'; menuPage = 'main';
    PENDING_DAILY = false; PENDING_CHALLENGE = null;
    PENDING_RULE = (cfg.rule && RULES[cfg.rule]) ? cfg.rule : null;
    PROF.mode = md.id; PROF.char = cid; PROF.manual20 = (cfg.weapon && WEAPONS[cfg.weapon]) ? cfg.weapon : '';
    try{ saveProf(); }catch(e){}
    try{ ensureAtlas(cid); loadCharSprites(cid); }catch(e){}
    try{ initAudio(); sfx('pick'); }catch(e){}
    startGame();
    return true;
  }

  /* ==========================================================================
   * P1-1 主页布局 + 绘制
   * ========================================================================== */
  var HOME38 = { moreOpen:false, moreRects:[], sub:null, subRects:[], lastRects:{}, weekGoal:null };
  function v4638MoreOpen(){ return HOME38.moreOpen; }
  function v4638SetMoreOpen(v){ HOME38.moreOpen = !!v; if(!v) HOME38.moreRects = []; }
  function closeMore38(){ HOME38.moreOpen = false; HOME38.moreRects = []; HOME38.sub = null; HOME38.subRects = []; }

  function homeLayout38(){
    var wide = W >= 750 && W / H >= 1.12;
    var sw = wide ? Math.min(500, W * 0.418) : Math.min(528, W - 34);
    var cx = wide ? Math.min(W - sw / 2 - 32, W * 0.744) : W / 2;
    var lx = cx - sw / 2;
    var gap = wide ? 10 : 8;
    var ctaH = wide ? 96 : 72;
    var swapW = wide ? 104 : 78;
    var swapGap = wide ? 10 : 8;
    var mainW = sw - swapW - swapGap;
    var moreH = wide ? 46 : 44;
    var infoH = wide ? 66 : 62;
    var goalH = wide ? 68 : 70;
    var total = ctaH + gap + moreH + gap + infoH + gap + goalH;
    var y = wide ? Math.min(H - total - 30, Math.max(120, (H - total) * 0.60)) : Math.max(150, H - total - 18);
    var main = { x:lx, y:y, w:mainW, h:ctaH };
    var swap = { x:lx + mainW + swapGap, y:y, w:swapW, h:ctaH };
    var more = { x:lx, y:y + ctaH + gap, w:sw, h:moreH };
    var info = { x:lx, y:more.y + moreH + gap, w:sw, h:infoH };
    var goal = { x:lx, y:info.y + infoH + gap, w:sw, h:goalH };
    var half = Math.floor(info.w / 2) - 6;
    var dailyRect = { x:info.x + 2, y:info.y + 2, w:half, h:info.h - 4 };
    var bestRect = { x:info.x + info.w - half - 2, y:info.y + 2, w:half, h:info.h - 4 };
    var hw = wide ? lx - 30 : W, hh = wide ? H : y, hx = hw * 0.5;
    var hs = Math.min(hw * 0.78, Math.max(150, (hh - 48) * 0.655), Math.max(512, H * 0.5));
    var hero = { x:hx - hs * 0.41, y:Math.max(60, hh - hs - 4), w:hs * 0.82, h:hs };
    var title = { x:Math.max(8, hx - hw * 0.46), y:47, w:hw * 0.92, h:Math.max(60, hh - hs - 42) };
    var zero = { x:0, y:0, w:0, h:0 };
    return { v38:true, wide:wide, cx:cx, lx:lx, sw:sw, hw:hw, hh:hh, hx:hx, hs:hs, hero:hero, title:title, main:main, swap:swap, more:more, info:info, daily:info, dailyBanner:info, best:bestRect, goal:goal, growth:goal, deckY:main.y, row:0, mystery:zero, resume:zero, story:zero, custom:zero, plan:zero };
  }
  // 旧布局/旧热区/旧绘制全部切到新布局，避免隐形热区遮挡
  try{ homeLayout21 = homeLayout38; }catch(e){ drawErr('overrideHomeLayout', e); }
  try{ window.homeLayout21 = homeLayout38; }catch(e){}
  try{ menuBtn = function(){ return homeLayout38().main; }; }catch(e){}
  try{ menuCustomBtn = function(){ return homeLayout38().swap; }; }catch(e){}
  try{ dailyCardRect = function(){ return { x:0, y:0, w:0, h:0 }; }; }catch(e){}
  try{ subBtns = function(){ return []; }; }catch(e){}

  function homeCfgText38(cfg){
    if(isNewPlayer38()) return '推荐首局：正常上班 · 约5分钟';
    var wid = cfgWeaponId38(cfg);
    return '上次：' + modeName38(cfg.mode) + ' · ' + charName38(cfg.char) + ' · ' + weaponShort38(wid) + ' · ' + (cfg.rule ? ruleShort38(cfg.rule) : '无制度');
  }
  function dailyInfo38(){
    var out = { doneN:0, total:3, task:null, nextText:'完成每日任务', bestText:'未挑战 · 去试试 →', dc:null, db:null };
    try{
      var d = dailyGet(); var tks = Array.isArray(d.tasks) ? d.tasks : [];
      out.doneN = tks.filter(function(t){ return t && t.done; }).length;
      out.total = tks.length || 3;
      out.task = tks.filter(function(t){ return t && !t.done; })[0] || null;
      if(out.task){ var td = dailyTaskDef(out.task.id); out.nextText = td ? td.text : '完成每日任务'; }
      else out.nextText = '今日工单已全部完成 ✓';
      out.dc = dailyChallengeDef();
      out.db = dailyBest(out.dc.date);
      var b = out.db && out.db.best ? out.db.best : null;
      if(b){
        var parts = [];
        if(b.time) parts.push('存活 ' + fmtTime(b.time));
        if(b.kills) parts.push(b.kills + ' 杀');
        if(b.score) parts.push(fmtNum(b.score) + ' 分');
        out.bestText = parts.length ? parts.join(' · ') : ('最佳 ' + fmtNum(b.score || 0) + ' 分');
      }
    }catch(e){}
    return out;
  }
  function p38GoalNoteRaw(){
    try{
      var raw = localStorage.getItem('abs38_goal_note_v1'); if(!raw) return null;
      var o = JSON.parse(raw); if(!o || typeof o !== 'object') return null;
      if(!o.goalText) return null;
      if(o.at && (Date.now() - Number(o.at)) > 14 * 86400000) return null;
      return o;
    }catch(e){ return null; }
  }
  function goalNote38(gi){
    try{
      var o = p38GoalNoteRaw(); if(!o || !gi || o.goalText !== gi.text) return null;
      var ok = !!o.ok && Number(o.delta) > 0;
      if(ok) return { ok:true, delta:Number(o.delta) || 0, text:'上局贡献 +' + (gi.currency === 'G' ? 'G' : '') + (Number(o.delta) || 0) + (o.modeLabel ? ' · ' + o.modeLabel : '') };
      var reason = String(o.reason || '本局未推进该目标').replace(/^上局未提升[:：]?/, '');
      return { ok:false, delta:0, reason:reason, text:'上局未提升：' + reason };
    }catch(e){ return null; }
  }
  function goalInfo38(){
    var raw = null;
    try{
      if(window.__muse34 && typeof window.__muse34.nextGoal === 'function') raw = window.__muse34.nextGoal();
      if(!raw && typeof v4634NextGoal === 'function') raw = v4634NextGoal();
    }catch(e){ raw = null; }
    // 兜底：任何情况下都给出真实可推进的目标，绝不显示“暂不可用”
    if(!raw || !raw.text){
      var wins0 = Number(PROF.totalWins) || 0;
      raw = { text:'通关 1 次解锁「无尽加班 / 地狱周一」', cur:Math.min(1, wins0), need:1, ratio:Math.min(1, wins0), page:'modes' };
    }
    var g = raw;
    var cur = Math.max(0, Number(g.cur) || 0), need = Math.max(1, Number(g.need) || 1);
    var ratio = (g.ratio != null && isFinite(Number(g.ratio))) ? clamp(Number(g.ratio), 0, 1) : clamp(cur / need, 0, 1);
    var gap = Math.max(0, need - cur);
    var gt = String(g.text || '');
    var unit = '';
    var gapTextOverride = '';
    var currency = '';
    if(gap <= 0 || ratio >= 0.999) unit = '';
    else if(/存活/.test(gt) && /秒/.test(gt)) unit = ' 秒';
    else if(/连杀/.test(gt)) unit = ' 连杀';
    else if(/击杀/.test(gt)) unit = ' 击杀';
    else if(/攒|商店|金币|G\d/.test(gt)){ unit = ' 金币'; currency = 'G'; }
    else if(/升到/.test(gt) && cur === 0 && need === 1){ unit = ' 级'; gap = 6; need = 6; ratio = 0; gapTextOverride = '还差 Lv6（当前未达标）'; }
    else if(/次|局|通关|关|星|图鉴|成就|角色|BOSS|周一|解锁/.test(gt)) unit = ' 次';
    else if(/级|Lv/.test(gt)) unit = ' 级';
    var gapText = gapTextOverride ? gapTextOverride : (gap <= 0 || ratio >= 0.999 ? '已达成 ✓' : ('还差 ' + (currency === 'G' ? ('G' + Math.ceil(gap)) : (Math.ceil(gap) + unit))));
    var giOut = { text:gt || '继续变强吧', cur:cur, need:need, gap:gap, ratio:ratio, gapText:gapText, page:g.page || 'modes', unit:unit, currency:currency, note:null };
    giOut.note = goalNote38(giOut);
    return giOut;
  }

  function drawWallet38(){
    try{
      var coins = String(Math.floor(Number(PROF.gold) || 0));
      var ww = Math.min(178, Math.max(116, coins.length * 8.6 + 86));
      var x = W - 16 - ww, y = 11, w = ww, h = 30;
      var hov = false; try{ hov = pointInRect(mouse, { x:x, y:y, w:w, h:h }); }catch(e){}
      pFill(x, y, w, h, 15, hov ? '#314C70' : 'rgba(10,22,40,0.82)', '#5A7899', 1.4);
      ctx.beginPath(); ctx.arc(x + 17, y + 15, 8, 0, 6.283); ctx.fillStyle = '#FFD23F'; ctx.fill();
      ctx.strokeStyle = '#B57A0C'; ctx.lineWidth = 1.4; ctx.stroke();
      pText('G', x + 17, y + 15.5, 9.5, '#6B4300', 12, 'center', 900);
      pText(coins, x + 30, y + 15.5, 12.5, '#FFE9A8', w - 78, 'left', 900);
      pText('商店 ›', x + w - 10, y + 15.5, 9.5, '#A9C4E0', 38, 'right', 700);
    }catch(e){}
  }

  function drawHome38(){
    var l = homeLayout38();
    HOME38.lastRects = { main:l.main, swap:l.swap, more:l.more, info:l.info, daily:l.dailyBanner, best:l.best, goal:l.goal };
    try{ lobbyScene21(l); }catch(e){ drawErr('lobbyScene', e); }
    try{ light22(l); }catch(e){}
    drawWallet38();
    ctx.save();
    // 底板：宽屏右侧卡片 / 手机底部面板
    if(l.wide){
      var top = l.main.y - 16, bh = l.goal.y + l.goal.h - top + 18;
      pFill(l.lx - 18, top, l.sw + 36, bh, 24, 'rgba(8,20,38,0.92)', '#1D3857', 2.5);
      pFill(l.lx - 15, top + 3, l.sw + 30, bh - 6, 21, null, 'rgba(109,148,190,0.55)', 1.3);
    } else {
      var g = ctx.createLinearGradient(0, l.main.y - 26, 0, H);
      g.addColorStop(0, 'rgba(20,36,58,0)'); g.addColorStop(0.12, 'rgba(18,32,54,0.96)'); g.addColorStop(1, '#09172E');
      ctx.fillStyle = g; ctx.fillRect(0, l.main.y - 26, W, H - l.main.y + 26);
    }
    var cfg = effectiveCfg38();
    var isNew = isNewPlayer38();
    var m = l.main, mHov = pointInRect(mouse, m);
    var lift = mHov ? 2 : 0;
    try{
      // 主 CTA
      pFill(m.x, m.y + 4, m.w, m.h, 18, '#8A4A0B', null, 0);
      pFill(m.x, m.y - lift, m.w, m.h, 18, pGrad(m.x, m.y, m.w, m.h, '#FFF39A', '#FFB52F'), '#3B2308', 2.6);
      pFill(m.x + 4, m.y - lift + 4, m.w - 8, m.h * 0.44, 14, 'rgba(255,255,255,0.22)', null, 0);
      // 左侧武器圆标
      var wid = cfgWeaponId38(cfg), wr = Math.min(22, m.h * 0.25), wx = m.x + 12 + wr + (l.wide ? 4 : 0), wy = m.y - lift + m.h * 0.5;
      ctx.beginPath(); ctx.arc(wx, wy, wr, 0, 6.283); ctx.fillStyle = '#FFF6DA'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(91,54,6,0.55)'; ctx.stroke();
      var wg = (WEAPONS[wid] && WEAPONS[wid].glyph) || '拖';
      pText(wg, wx, wy + 1, Math.min(17, wr * 0.95), '#6B3A0A', wr * 2 - 4, 'center', 900);
      var tx = wx + wr + 9, tw = m.x + m.w - tx - (l.wide ? 30 : 22);
      var bigFs = l.wide ? 27 : 21;
      pText('一键开割！', tx, m.y - lift + (l.wide ? m.h * 0.30 : m.h * 0.32), bigFs, '#3F2606', tw, 'left', 900);
      var sub = homeCfgText38(cfg), subFs = l.wide ? 11.5 : 9.5;
      pText(sub, tx, m.y - lift + (l.wide ? m.h * 0.64 : m.h * 0.68), subFs, isNew ? '#7A3D00' : '#5A3A10', tw, 'left', 800);
      if(isNew){
        pText('无需再确认 · 点击直接开局', tx, m.y - lift + (l.wide ? m.h * 0.84 : m.h * 0.89), l.wide ? 9.5 : 8.6, '#7A4A12', tw, 'left', 700);
      } else {
        var ev = evoNeedOfWeapon38(wid);
        var hint = ev ? ('协同：' + passiveName38(ev.base) + ' → ' + ev.evoName) : '直接开局 · 已记住上次配置';
        pText(hint, tx, m.y - lift + (l.wide ? m.h * 0.84 : m.h * 0.89), l.wide ? 9.5 : 8.2, '#7A4A12', tw, 'left', 700);
      }
      // 右箭头
      var ax = m.x + m.w - (l.wide ? 20 : 13), ay = m.y - lift + m.h * 0.5;
      ctx.strokeStyle = '#4A2A06'; ctx.lineWidth = Math.max(2.2, m.h * 0.036); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var asz = Math.max(5, m.h * 0.095);
      ctx.beginPath(); ctx.moveTo(ax - asz, ay - asz); ctx.lineTo(ax, ay); ctx.lineTo(ax - asz, ay + asz); ctx.stroke();
    }catch(e){ drawErr('cta', e); }
    // 换个开局
    var sw = l.swap, sHov = pointInRect(mouse, sw);
    pFill(sw.x, sw.y + 3, sw.w, sw.h, 16, 'rgba(4,12,24,0.65)', null, 0);
    pFill(sw.x, sw.y - (sHov ? 1 : 0), sw.w, sw.h, 16, sHov ? '#2B4A6E' : '#1A3452', '#5A7CA1', 2);
    pFill(sw.x + 3, sw.y + 3, sw.w - 6, sw.h - 6, 13, null, sHov ? '#7EE8D7' : 'rgba(130,170,215,0.3)', 1.2);
    var cxm = sw.x + sw.w / 2, cym = sw.y + sw.h / 2;
    pText('换个开局', cxm, cym - (l.wide ? 8 : 6), l.wide ? 14.5 : 12.5, '#E8F4FF', sw.w - 10, 'center', 900);
    pText('角色 · 武器 · 制度', cxm, cym + (l.wide ? 13 : 11), l.wide ? 9.5 : 8.2, '#9EB9D8', sw.w - 8, 'center', 700);
    pText('▾', cxm, cym + (l.wide ? 30 : 24), l.wide ? 10 : 8, '#7EE8D7', 20, 'center', 900);

    // 更多玩法（三组入口）
    var mr = l.more, mHov2 = pointInRect(mouse, mr);
    pFill(mr.x, mr.y + 2, mr.w, mr.h, 13, 'rgba(5,13,26,0.7)', null, 0);
    pFill(mr.x, mr.y, mr.w, mr.h, 13, mHov2 ? '#27466A' : '#183150', '#4A6E96', 2);
    pFill(mr.x + 3, mr.y + 3, mr.w - 6, mr.h - 6, 10, null, mHov2 ? '#7EE8D7' : 'rgba(102,140,184,0.44)', 1.1);
    var dots = ['#34D399', '#FF9F5B', '#7DA7FF'];
    for(var di = 0; di < 3; di++){ ctx.beginPath(); ctx.arc(mr.x + 18 + di * 10, mr.y + mr.h / 2, 3.2, 0, 6.283); ctx.fillStyle = dots[di]; ctx.fill(); }
    pText('更多玩法与养成', mr.x + 54, mr.y + mr.h * 0.5 + 1, l.wide ? 14.5 : 13, '#E8F4FF', mr.w - 120, 'left', 900);
    pText('继续玩 · 换个玩法 · 养成系统', mr.x + mr.w - 34, mr.y + mr.h * 0.5 + 1, l.wide ? 10.5 : 9, '#9CB7D6', l.wide ? 160 : 122, 'right', 700);
    pText('▾', mr.x + mr.w - 17, mr.y + mr.h * 0.5 + 1, 12, '#7EE8D7', 18, 'center', 900);

    // 今日工单 + 每日最佳
    try{
      var info = l.info, di2 = dailyInfo38();
      pFill(info.x, info.y + 2, info.w, info.h, 14, 'rgba(4,12,24,0.65)', null, 0);
      pFill(info.x, info.y, info.w, info.h, 14, '#FFF4DA', '#F1C36B', 2);
      var divX = info.x + info.w / 2;
      ctx.beginPath(); ctx.moveTo(divX, info.y + 10); ctx.lineTo(divX, info.y + info.h - 10); ctx.strokeStyle = 'rgba(163,116,44,0.28)'; ctx.lineWidth = 1.2; ctx.stroke();
      // 左：今日工单
      ctx.beginPath(); ctx.arc(info.x + 15, info.y + info.h * 0.34, 4.2, 0, 6.283); ctx.fillStyle = '#FE744E'; ctx.fill();
      pText('今日工单 ' + di2.doneN + '/' + di2.total, info.x + 24, info.y + info.h * 0.34, l.wide ? 13.5 : 12.2, '#2B2418', info.w / 2 - 30, 'left', 900);
      pText(di2.nextText, info.x + 12, info.y + info.h * 0.67, l.wide ? 10.5 : 9.6, '#6B5432', info.w / 2 - 22, 'left', 700);
      // 右：每日最佳
      pText('每日最佳', divX + 12, info.y + info.h * 0.34, l.wide ? 13.2 : 12, '#2B2418', info.w / 2 - 24, 'left', 900);
      pText(di2.bestText, divX + 12, info.y + info.h * 0.67, l.wide ? 10.3 : 9.3, di2.db ? '#1D7A5C' : '#7A6545', info.w / 2 - 24, 'left', 700);
    }catch(e){ drawErr('dailyInfo', e); }

    // 长期目标（独立卡片，当前值/目标值/还差多少 + 进度条）
    try{
      var gr = l.goal, gi = goalInfo38(), gHov = pointInRect(mouse, gr);
      pFill(gr.x, gr.y + 2, gr.w, gr.h, 13, 'rgba(4,12,24,0.65)', null, 0);
      pFill(gr.x, gr.y, gr.w, gr.h, 13, gHov ? '#173555' : '#112B47', '#3F648C', 2);
      var tagW = 58;
      pFill(gr.x + 10, gr.y + 9, tagW, 18, 9, 'rgba(255,210,63,0.16)', '#FFD23F', 1.2);
      pText('长期目标', gr.x + 10 + tagW / 2, gr.y + 18.5, 9.8, '#FFE176', tagW - 4, 'center', 900);
      pText(gi.text, gr.x + 10 + tagW + 8, gr.y + 18.5, l.wide ? 12.2 : 11, '#F2F8FF', gr.w - tagW - 30, 'left', 800);
      var line2 = gi.currency === 'G'
        ? ('当前 G' + Math.floor(gi.cur) + ' / 目标 G' + Math.floor(gi.need) + ' · ' + gi.gapText)
        : ('当前 ' + Math.floor(gi.cur) + ' / 目标 ' + Math.floor(gi.need) + ' · ' + gi.gapText);
      if(gi.note){
        pText(gi.note.text, gr.x + 12, gr.y + 33, l.wide ? 9.2 : 8.8, gi.note.ok ? '#7EE8D7' : '#FFB86B', gr.w - 24, 'left', 700);
      }
      pText(line2, gr.x + 12, gr.y + gr.h - 24, l.wide ? 10.8 : 10, gi.gap <= 0 ? '#7EE8D7' : '#C9DCF1', gr.w - 24, 'left', 800);
      var bx = gr.x + 12, by = gr.y + gr.h - 12, bw = gr.w - 24, bh = 5;
      pFill(bx, by, bw, bh, 2.5, 'rgba(255,255,255,0.14)', null, 0);
      if(gi.ratio > 0) pFill(bx, by, Math.max(4, bw * gi.ratio), bh, 2.5, gi.ratio >= 0.999 ? '#34D399' : '#FFD23F', null, 0);
      pText('▸', gr.x + gr.w - 13, gr.y + 18.5, 11, '#7EE8D7', 12, 'center', 900);
    }catch(e){ drawErr('goal', e); }
    ctx.restore();
  }
  try{ drawMenuMainNew = drawHome38; }catch(e){ drawErr('overrideDrawHome', e); }
  try{ window.drawMenuMainNew = drawHome38; }catch(e){}

  // 旧版主页点击（menuBtn）交给新逻辑：旧的 quickStartGame / requestStartGame 不再从主页触发
  // 通过 __v4635PointerPre 最先接管主页面点击（见文件尾部统一指针接管）

  /* ==========================================================================
   * P1-1 更多玩法面板（三组）
   * ========================================================================== */
  function nextStoryInfo38(){
    try{
      var prof = v45Profile();
      var nextId = null;
      for(var i = 0; i < V45_MAIN_LIST.length; i++){
        var id = V45_MAIN_LIST[i];
        if(v45IsUnlocked(id, prof) && !v45StageCleared(id, prof)){ nextId = id; break; }
      }
      if(!nextId){ for(var j = 0; j < V45_MAIN_LIST.length; j++){ var id2 = V45_MAIN_LIST[j]; if(v45IsUnlocked(id2, prof) && v45StageCleared(id2, prof)) nextId = id2; } }
      if(!nextId) nextId = V45_MAIN_LIST[0];
      var cfg = V45_STAGES[nextId];
      return { id:nextId, name:cfg ? (cfg.name || cfg.title || nextId) : '1-1 新人入职', text:(cfg ? (cfg.name || cfg.title || nextId) : '剧情闯关'), cleared:!!(cfg && v45StageCleared(nextId, prof)) };
    }catch(e){ return { id:'1-1', name:'1-1 新人入职', text:'1-1 新人入职', cleared:false }; }
  }
  function modeCardMeta38(id){
    var map = {
      rich:   { dur:'约 3 分钟', rule:'金币 ×3 · 宝箱加速 · 消费返利', reward:'通关 +G80 · 每 10 秒利息' },
      moyu:   { dur:'约 3 分钟', rule:'伤害 35% · 摸鱼点回血增伤', reward:'每存活 10 秒 +G3' },
      endless:{ dur:'无限时长', rule:'击败周一后无尽刷怪 · 越来越强', reward:'每轮 +G25 · 无尽排行' },
      hell:   { dur:'约 3 分钟+', rule:'怪更多更硬更快 · 经验更慢', reward:'金币 ×1.5 · 通关 +G150' }
    };
    return map[id] || { dur:'约 5 分钟', rule:'6 阶段 · 终极 BOSS 周一', reward:'通关 +G80' };
  }
  function buildMoreModel38(){
    var cfg = effectiveCfg38();
    var wid = cfgWeaponId38(cfg);
    var lastSub = isNewPlayer38() ? '正常上班 · 打工人（推荐首局）' : (modeName38(cfg.mode) + ' · ' + charName38(cfg.char));
    var di = dailyInfo38();
    var ns = nextStoryInfo38();
    var lockedHell = false, lockedEnd = false;
    try{ lockedEnd = !!(PROF.modes && PROF.modes.endless === false); lockedHell = !!(PROF.modes && PROF.modes.hell === false); }catch(e){}
    // 注意：旧档可能没有 endless/hell 字段，用 modeDef 的 locked() 判断更准确
    try{ lockedEnd = !!(modeDef('endless').locked && modeDef('endless').locked()); lockedHell = !!(modeDef('hell').locked && modeDef('hell').locked()); }catch(e){}
    return [
      { id:'continue', title:'继续玩', sub:'接着上次的节奏，不用重新选', accent:'#34D399', kind:'list', items:[
        { id:'last', title:'上次模式', sub:lastSub, badge:'一键开割', color:'#FFD23F' },
        { id:'daily', title:'每日挑战', sub:'最佳 ' + (di.db && di.db.best ? fmtTime(di.db.best.time || 0) : '未挑战'), badge:'每日', color:'#FF6B35' },
        { id:'story', title:'剧情下一关', sub:ns.text + (ns.cleared ? ' · 可重刷' : ' · 待通关'), badge:'剧情', color:'#4D96FF' }
      ]},
      { id:'play', title:'换个玩法', sub:'模式卡只看三件事：时长 · 核心规则 · 奖励', accent:'#FF9F5B', kind:'modes', items:[
        { id:'mode:normal', title:'正常上班', color:'#FFD23F', dur:'约 5 分钟', rule:'6 阶段 · 终极 BOSS 周一', reward:'通关 +G80 · 推荐首局' },
        { id:'rush', title:'BOSS 连战', color:'#FF5B5B', dur:'约 4~6 分钟', rule:'连战 3 位 BOSS · 每胜选补给', reward:'每场 30/45/60G · 整链奖励' },
        { id:'dungeon', title:'随机秘境', color:'#B69CFF', dur:'约 3~5 分钟', rule:'清房选路线 · 异变 · BOSS 补给', reward:'清房金币 + 熟练度/碎片' },
        { id:'mode:rich', title:'暴富', color:'#FFD23F', dur:'约 3 分钟', rule:'金币 ×3 · 宝箱加速 · 消费返利', reward:'通关 +G80 · 每 10 秒利息' },
        { id:'mode:moyu', title:'摸鱼', color:'#2ED3B7', dur:'约 3 分钟', rule:'伤害 35% · 摸鱼点回血增伤', reward:'每存活 10 秒 +G3' },
        { id:'mode:endless', title:'无尽加班', color:'#FF6B35', dur:'无限时长', rule:lockedEnd ? '击败周一解锁 · 无尽刷怪' : '无尽刷怪 · 越打越强', reward:lockedEnd ? '解锁后：每轮 +G25 · 排行' : '每轮 +G25 · 无尽排行' },
        { id:'mode:hell', title:'地狱周一', color:'#FF3B30', dur:'约 3 分钟+', rule:lockedHell ? '击败周一解锁 · 高压规则' : '怪更多更硬 · 经验更慢', reward:lockedHell ? '解锁后：金币 ×1.5 · +G150' : '金币 ×1.5 · 通关 +G150' }
      ]},
      { id:'grow', title:'养成与系统', sub:'角色 / 图鉴 / 合成 / 商店 / 衣柜 / 成就 / 设置', accent:'#7DA7FF', kind:'grid', items:[
        { id:'chars', title:'角色', sub:'选择角色与皮肤', icon:'shirt', color:'#4D96FF' },
        { id:'codex', title:'武器图鉴', sub:'6 把武器与进化档案', icon:'sword', color:'#FF9F5B' },
        { id:'weaponlab', title:'武器合成', sub:'进化公式与还差什么', icon:'build', color:'#FFD23F' },
        { id:'growthlab', title:'局外成长', sub:'强化 / 收集 / 进度总览', icon:'star', color:'#7DA7FF' },
        { id:'shop', title:'摸鱼商店', sub:'金币强化与消费返利', icon:'bag', color:'#34D399' },
        { id:'wardrobe', title:'皮肤衣柜', sub:'预览并一键换装', icon:'shirt', color:'#F472B6' },
        { id:'ach', title:'成就图鉴', sub:'查看成就解锁进度', icon:'target', color:'#FFD23F' },
        { id:'settings', title:'设置', sub:'音效 / 画面 / 操作', icon:'gear', color:'#9FB6CE' }
      ]}
    ];
  }
  function moreLayout38(){
    var mob = W < 760;
    var pw = Math.min(W - (mob ? 16 : 40), 940);
    var px = (W - pw) / 2;
    var ph = mob ? Math.min(H - 36, 652) : Math.min(H - 64, 552);
    var py = mob ? Math.max(12, (H - ph) / 2) : Math.max(20, (H - ph) / 2);
    return { px:px, py:py, pw:pw, ph:ph, mob:mob };
  }
  function moreGroupLayout38(model){
    var p = moreLayout38(), mob = p.mob;
    var pad = mob ? 12 : 18;
    var headH = mob ? 44 : 48;
    var innerX = p.px + pad, innerW = p.pw - pad * 2;
    var y = p.py + headH;
    var bottom = p.py + p.ph - (mob ? 10 : 14);
    var gTitleH = mob ? 22 : 24;
    var gGap = mob ? 7 : 10;
    var aGap = mob ? 6 : 10;
    // 初始高度
    var aCols = 3, aH = mob ? 56 : 70;
    var bCols = mob ? 2 : 3, bH = mob ? 82 : 86;
    var cCols = mob ? 2 : 4, cH = mob ? 43 : 52;
    // 适配小屏：如不够高，按比例压缩 B / C
    var bCount = Math.max(1, model[1].items.length);
    function totalH(){
      var aRows = 1, bRows = Math.ceil(bCount / bCols), cRows = Math.ceil(8 / cCols);
      return (gTitleH + aRows * aH + gGap) + (gTitleH + bRows * bH + (bRows - 1) * (mob ? 6 : 8) + gGap) + (gTitleH + cRows * cH + (cRows - 1) * (mob ? 5 : 7));
    }
    var guard = 0;
    while(totalH() > bottom - y && guard++ < 60){
      if(bH > 56) bH -= 2; else if(cH > 34) cH -= 1; else if(aH > 44) aH -= 2; else break;
    }
    var rects = [];
    var groups = [];
    // 继续玩
    var g1 = { id:model[0].id, title:model[0].title, accent:model[0].accent, y:y, titleH:gTitleH, cards:[] };
    y += gTitleH;
    var aW = (innerW - aGap * (aCols - 1)) / aCols;
    for(var i = 0; i < 3; i++){
      var r1 = { x:innerX + i * (aW + aGap), y:y, w:aW, h:aH };
      g1.cards.push(r1); rects.push({ id:model[0].items[i].id, group:'continue', x:r1.x, y:r1.y, w:r1.w, h:r1.h, item:model[0].items[i] });
    }
    y += aH + gGap;
    // 换个玩法
    var g2 = { id:model[1].id, title:model[1].title, accent:model[1].accent, y:y, titleH:gTitleH, cards:[] };
    y += gTitleH;
    var bGap = mob ? 6 : 8, bW = (innerW - bGap * (bCols - 1)) / bCols;
    for(var j = 0; j < bCount; j++){
      var col = j % bCols, row = Math.floor(j / bCols);
      var r2 = { x:innerX + col * (bW + bGap), y:y + row * (bH + bGap), w:bW, h:bH };
      g2.cards.push(r2); rects.push({ id:model[1].items[j].id, group:'play', x:r2.x, y:r2.y, w:r2.w, h:r2.h, item:model[1].items[j] });
    }
    var bRows = Math.ceil(bCount / bCols);
    y += bRows * bH + (bRows - 1) * bGap + gGap;
    // 养成与系统
    var g3 = { id:model[2].id, title:model[2].title, accent:model[2].accent, y:y, titleH:gTitleH, cards:[] };
    y += gTitleH;
    var cGap = mob ? 5 : 7, cW = (innerW - cGap * (cCols - 1)) / cCols;
    for(var k = 0; k < 8; k++){
      var col2 = k % cCols, row2 = Math.floor(k / cCols);
      var r3 = { x:innerX + col2 * (cW + cGap), y:y + row2 * (cH + cGap), w:cW, h:cH };
      g3.cards.push(r3); rects.push({ id:model[2].items[k].id, group:'grow', x:r3.x, y:r3.y, w:r3.w, h:r3.h, item:model[2].items[k] });
    }
    groups.push(g1, g2, g3);
    var closeR = { id:'close', x:p.px + p.pw - (mob ? 48 : 104), y:p.py + (mob ? 8 : 10), w:mob ? 38 : 88, h:30 };
    rects.push({ id:'close', group:'close', x:closeR.x, y:closeR.y, w:closeR.w, h:closeR.h });
    return { p:p, groups:groups, rects:rects, innerX:innerX, innerW:innerW, closeR:closeR, headH:headH };
  }
  function drawMore38(){
    var model = buildMoreModel38();
    var lay = moreGroupLayout38(model);
    HOME38.moreRects = lay.rects;
    var p = lay.p, mob = p.mob;
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,22,0.78)'; ctx.fillRect(0, 0, W, H);
    pFill(p.px, p.py, p.pw, p.ph, 20, '#0E2038', '#203E61', 2.5);
    pFill(p.px + 3, p.py + 3, p.pw - 6, p.ph - 6, 17, null, 'rgba(94,139,189,0.42)', 1.2);
    // 头部
    pText('更多玩法与养成', p.px + (mob ? 14 : 20), p.py + (mob ? 24 : 26), mob ? 17 : 20, '#F2F8FF', p.pw - 110, 'left', 900);
    var cr = lay.closeR, cHov = pointInRect(mouse, cr);
    pFill(cr.x, cr.y, cr.w, cr.h, 10, cHov ? '#36587E' : '#1E3A5B', '#4E739C', 1.6);
    pText('✕' + (mob ? '' : ' 返回'), cr.x + cr.w / 2, cr.y + cr.h / 2 + 1, mob ? 13 : 12, '#DCEBFA', cr.w - 6, 'center', 800);
    // 三组
    var cardMap = {};
    for(var ri = 0; ri < lay.rects.length; ri++){ var rr = lay.rects[ri]; if(rr.id !== 'close') cardMap[rr.id] = rr; }
    for(var gi = 0; gi < lay.groups.length; gi++){
      var g = lay.groups[gi], gy = g.y;
      // 组标题条
      pFill(lay.innerX, gy + 3, 4, g.titleH - 8, 2, g.accent, null, 0);
      pText(g.title, lay.innerX + 12, gy + g.titleH / 2, mob ? 13.5 : 14.5, g.accent, 120, 'left', 900);
      var subTxt = model[gi].sub || '';
      pText(subTxt, lay.innerX + (mob ? 82 : 100), gy + g.titleH / 2, mob ? 9.2 : 10.5, 'rgba(177,199,224,0.78)', lay.innerW - (mob ? 80 : 100), 'left', 700);
      // 卡片
      var items = model[gi].items, rectsG = gi === 0 ? g.cards : g.cards;
      for(var ii = 0; ii < items.length; ii++){
        var it = items[ii], r = rectsG[ii]; if(!r) continue;
        var hov = pointInRect(mouse, r);
        var accent = it.color || g.accent;
        pFill(r.x, r.y, r.w, r.h, gi === 1 ? 13 : 12, hov ? '#1E3D61' : '#132B48', hov ? accent : 'rgba(80,116,158,0.55)', hov ? 2 : 1.4);
        if(gi === 0){
          // 继续玩卡：标题 + 一行说明 + 小徽标（窄卡时徽标缩为圆点避免挤占标题）
          pFill(r.x + 8, r.y + 10, 3, r.h - 20, 1.5, accent, null, 0);
          var showBadge = r.w >= 150;
          pText(it.title, r.x + 17, r.y + r.h * 0.34, mob ? 12.2 : 14, '#F2F8FF', r.w - (showBadge ? 62 : 24), 'left', 900);
          pText(it.sub, r.x + 17, r.y + r.h * 0.69, mob ? 8.6 : 10, '#A9C1DD', r.w - 22, 'left', 700);
          if(it.badge && showBadge){
            var bw = Math.min(mob ? 40 : 50, r.w * 0.32);
            pFill(r.x + r.w - bw - 6, r.y + 6, bw, 14, 7, 'rgba(255,255,255,0.06)', accent, 1);
            pText(it.badge, r.x + r.w - bw / 2 - 6, r.y + 13.5, mob ? 7.2 : 8.5, accent, bw - 4, 'center', 800);
          } else if(it.badge){
            ctx.beginPath(); ctx.arc(r.x + r.w - 13, r.y + 13, 4, 0, 6.283); ctx.fillStyle = accent; ctx.fill();
          }
        } else if(gi === 1){
          // 换个玩法：只留 时长 / 核心规则 / 奖励 三要素
          pText(it.title, r.x + 11, r.y + Math.min(18, r.h * 0.22), mob ? 12.8 : 14, accent, r.w - 22, 'left', 900);
          // 时长徽标
          var tw = Math.min(r.w - 20, mob ? 66 : 80);
          pFill(r.x + r.w - tw - 8, r.y + 7, tw, 15, 7, 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.16)', 1);
          pText(it.dur, r.x + r.w - tw / 2 - 8, r.y + 15, mob ? 7.6 : 8.4, '#C9DCF1', tw - 4, 'center', 700);
          var ly = r.y + r.h * 0.45;
          pText('规则', r.x + 11, ly, mob ? 8.4 : 9.4, '#FFB482', 30, 'left', 800);
          pText(it.rule, r.x + 35, ly, mob ? 8.5 : 9.8, '#DCE9F8', r.w - 44, 'left', 700);
          var ly2 = r.y + r.h * 0.72;
          pText('奖励', r.x + 11, ly2, mob ? 8.4 : 9.4, '#FFE176', 30, 'left', 800);
          pText(it.reward, r.x + 35, ly2, mob ? 8.5 : 9.8, '#BEE8D6', r.w - 44, 'left', 700);
        } else {
          // 养成与系统：图标 + 标题 + 一行说明
          var icx = r.x + (mob ? 20 : 24), icy = r.y + r.h / 2;
          ctx.beginPath(); ctx.arc(icx, icy, mob ? 13 : 15, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.stroke();
          pTinyIcon(it.icon || 'star', icx, icy, mob ? 8.5 : 9.5, accent);
          pText(it.title, r.x + (mob ? 38 : 46), r.y + r.h * 0.34, mob ? 11.2 : 13, '#EEF6FF', r.w - (mob ? 42 : 52), 'left', 900);
          pText(it.sub, r.x + (mob ? 38 : 46), r.y + r.h * 0.70, mob ? 8.2 : 9.6, '#9FB8D5', r.w - (mob ? 42 : 52), 'left', 700);
        }
      }
    }
    ctx.restore();
  }

  /* ==========================================================================
   * P1-1 战前准备页（只留三行信息：本局目标 / 奖励预览 / 推荐构筑）
   * ========================================================================== */
  var PREP38 = { rule: undefined, picker: null, rects: {}, pickRects: [], pickScroll: 0 };
  function prepRuleInit38(){
    if(PREP38.rule !== undefined) return;
    var p = P38(), ls = p.lastStart && typeof p.lastStart === 'object' ? p.lastStart : null;
    var rid = (ls && ls.rule && RULES[ls.rule]) ? ls.rule : ((p.lastRule && RULES[p.lastRule]) ? p.lastRule : '');
    PREP38.rule = rid || '';
  }
  function openPrep38(modeId){
    var cfg = effectiveCfg38();
    if(modeId){
      var md = modeDef(modeId);
      if(md.locked && md.locked()){
        try{
          var li = (typeof v4630ModeLockInfo === 'function') ? v4630ModeLockInfo(md.id) : null;
          showMenuToast('「' + md.name + '」尚未解锁：' + (li ? (li.cond + ' · ' + li.progress) : '先击败 BOSS 周一'), '#FFD23F');
        }catch(e){}
        try{ sfx('deny'); }catch(e){}
        return false;
      }
      cfg.mode = md.id;
    }
    PROF.mode = cfg.mode; PROF.char = cfg.char; PROF.manual20 = cfg.weapon || '';
    var p = P38(), ls = p.lastStart && typeof p.lastStart === 'object' ? p.lastStart : null;
    PREP38.rule = (ls && ls.rule && RULES[ls.rule]) ? ls.rule : ((p.lastRule && RULES[p.lastRule]) ? p.lastRule : '');
    PREP38.picker = null; PREP38.pickScroll = 0;
    menuPage = 'prep'; MODE = 'menu'; SPLASH.done = true;
    try{ saveProf(); }catch(e){}
    try{ sfx('pick'); }catch(e){}
    return true;
  }
  function prepGoalText38(modeId){
    var map = {
      normal:  { main:'存活 270 秒并击败终极 BOSS「周一」', sub:'6 阶段 · 约 5 分钟 · 击败即通关' },
      rich:    { main:'存活 150 秒击败 BOSS · 狂赚金币', sub:'约 3 分钟 · 金币掉落 ×3 · 宝箱加速' },
      moyu:    { main:'存活 150 秒击败 BOSS · 边摸边苟', sub:'约 3 分钟 · 站进摸鱼点回血并增伤' },
      endless: { main:'击败周一后无尽刷怪 · 活得越久越好', sub:'击败周一向你开放 · 越刷越强' },
      hell:    { main:'地狱规则存活 150 秒并击败强化 BOSS', sub:'约 3 分钟+ · 怪更多更硬更快' }
    };
    var base = map[modeId] || map.normal;
    var themeName = '';
    try{ themeName = (THEMES[themeId()] && THEMES[themeId()].name) || ''; }catch(e){}
    return { main:base.main, sub:base.sub + (themeName ? (' · 地图：' + themeName) : '') };
  }
  function prepRewardText38(modeId){
    var map = {
      normal:  { main:'通关 +G80 · 首次通关解锁「无尽加班 / 地狱周一」', sub:'局内金币照常结算 · 每日工单/成就同步累计' },
      rich:    { main:'金币 ×3 · 宝箱加速 · 消费返利 25%', sub:'通关 +G80 · 每 10 秒发金币利息' },
      moyu:    { main:'每存活 10 秒 +G3 · 摸鱼点回血并增伤 15%', sub:'局内金币照常结算 · 每日工单同步累计' },
      endless: { main:'每轮 +G25 · 无尽模式专属排行', sub:'局内金币照常结算 · 每日工单同步累计' },
      hell:    { main:'金币 ×1.5 · 通关 +G150', sub:'局内金币照常结算 · 每日工单同步累计' }
    };
    return map[modeId] || map.normal;
  }
  function prepBuildText38(cfg, ruleId){
    var wid = cfgWeaponId38(cfg);
    var wfull = weaponFull38(wid);
    var ev = evoNeedOfWeapon38(wid);
    var pTxt = ev ? passiveName38(ev.base) : '破防';
    var evoName = ev ? ev.evoName : '进化武器';
    var main = charName38(cfg.char) + ' + ' + wfull + ' → 搭配被动「' + pTxt + '」';
    var ruleTxt = ruleId ? ruleName38(ruleId) : '无制度（可跳过）';
    var sub = '制度：' + (ruleId ? ruleShort38(ruleId) : '无') + ' · 进化：' + weaponShort38(wid) + ' Lv6 + ' + pTxt + ' Lv2 → ' + evoName;
    return { main:main, sub:sub };
  }
  function prepLayout38(){
    var mob = W < 640;
    var pw = mob ? Math.min(W - 16, 540) : Math.min(840, W - 40);
    var maxPh = mob ? (H - 68) : Math.min(620, H - 96);
    var ph = Math.min(maxPh, mob ? 548 : 564);
    var px = (W - pw) / 2;
    var py = mob ? Math.max(64, 64 + Math.max(0, (H - 64 - 12 - ph) * 0.38)) : Math.max(82, (H - ph) / 2 + 12);
    var pad = mob ? 12 : 22;
    var heroW = mob ? 0 : 206;
    var cx = px + pad + heroW + (mob ? 0 : 10);
    var cw = pw - pad * 2 - heroW - (mob ? 0 : 10);
    var headerH = mob ? 52 : 34;
    var y = py + 14 + headerH + (mob ? 4 : 8);
    var rowH = mob ? Math.min(82, Math.floor((ph - 14 - headerH - 4 - 26 - 42 - 8 - 20) / 3)) : 86;
    rowH = Math.max(64, rowH);
    var rowGap = mob ? 7 : 9;
    var rows = [];
    for(var i = 0; i < 3; i++) rows.push({ x:cx, y:y + i * (rowH + rowGap), w:cw, h:rowH });
    var chipsTop = rows[2].y + rowH + (mob ? 8 : 10);
    var chipGap = mob ? 6 : 8;
    var cols = mob ? 2 : 4;
    var chipH = mob ? 40 : 42;
    var chipW = (cw - chipGap * (cols - 1)) / cols;
    var chips = [];
    for(var j = 0; j < 4; j++){
      var col = j % cols, row = Math.floor(j / cols);
      chips.push({ x:cx + col * (chipW + chipGap), y:chipsTop + row * (chipH + chipGap), w:chipW, h:chipH });
    }
    var chipsBottom = chipsTop + Math.ceil(4 / cols) * chipH + (Math.ceil(4 / cols) - 1) * chipGap;
    var skipY = chipsBottom + 8;
    var skipR = { x:cx, y:skipY, w:cw, h:20 };
    var startY = skipY + 20 + 6;
    var startR = { x:cx, y:Math.min(py + ph - 12 - 48, startY), w:cw, h:48 };
    // 若底部越界，上移整体
    var overflow = startR.y + startR.h - (py + ph - 10);
    if(overflow > 0){
      for(var a = 0; a < rows.length; a++) rows[a].y -= overflow;
      for(var b = 0; b < chips.length; b++) chips[b].y -= overflow;
      skipR.y -= overflow; startR.y -= overflow;
    }
    return { mob:mob, px:px, py:py, pw:pw, ph:ph, pad:pad, heroW:heroW, cx:cx, cw:cw, rows:rows, chips:chips, skipR:skipR, startR:startR, backR:backBtn() };
  }
  function prepList38(kind, cfg, ruleId){
    var out = [];
    if(kind === 'mode'){
      var order = ['normal','rich','moyu','endless','hell'];
      for(var i = 0; i < order.length; i++){
        var md = modeDef(order[i]); if(!md) continue;
        var lk = !!(md.locked && md.locked());
        var li = null; if(lk && typeof v4630ModeLockInfo === 'function'){ try{ li = v4630ModeLockInfo(md.id); }catch(e){} }
        var mm = prepGoalText38(md.id);
        out.push({ id:md.id, title:md.name, sub:mm.sub, extra:lk ? ('未解锁：' + (li ? li.cond : '先击败周一')) : mm.main, color:md.color || '#FFD23F', locked:lk, selected:cfg.mode === md.id, glyph:md.glyph || '班' });
      }
    } else if(kind === 'char'){
      var cs = [];
      try{ cs = (typeof allChars === 'function') ? allChars() : CHARS.slice(); }catch(e){ cs = CHARS.slice(); }
      for(var j = 0; j < cs.length; j++){
        var c = cs[j], un = false; try{ un = charUnlocked(c); }catch(e){}
        if(c.secret && !un) continue;
        var desc = (c.passive || ''); try{ if(CHAR_ART[c.id] && CHAR_ART[c.id].desc) desc = CHAR_ART[c.id].desc; }catch(e){}
        out.push({ id:c.id, title:c.name, sub:desc, extra:un ? (c.skillName || '') : ('未解锁：' + (c.cond || '继续游玩解锁')), color:c.color || '#FFD23F', locked:!un, selected:cfg.char === c.id, glyph:c.glyph || '工' });
      }
    } else if(kind === 'weapon'){
      var ws = ['', 'slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee'];
      for(var k = 0; k < ws.length; k++){
        var wid = ws[k], wd = wid ? WEAPONS[wid] : null;
        var ev = wid ? evoNeedOfWeapon38(wid) : null;
        out.push({ id:wid, title:wid ? wd.name : '角色专属（默认）', sub:wid ? ('进化 → ' + (ev ? ev.evoName : '') + ' · 需 ' + (ev ? ev.needTxt : '') + ' Lv2') : '使用当前角色的专属初始武器', extra:wid ? (ev ? ev.desc : '') : '打工人默认：人字拖回旋', color:wid ? wd.color : '#FFD23F', locked:false, selected:(cfg.weapon || '') === wid, glyph:wid ? wd.glyph : '专' });
      }
    } else if(kind === 'rule'){
      out.push({ id:'', title:'无制度（跳过）', sub:'不选任何公司制度，直接开割', extra:'适合先熟悉操作 · 之后随时可在战前页重选', color:'#9FB6CE', locked:false, selected:!ruleId, glyph:'无' });
      var keys = ['overtime','flexible','lastplace','wfh','kpi'];
      for(var m = 0; m < keys.length; m++){
        var rd = RULES[keys[m]]; if(!rd) continue;
        out.push({ id:rd.id, title:rd.name, sub:'增益：' + (rd.gain || []).join(' · '), extra:'代价：' + (rd.cost || []).join(' · '), color:rd.color || '#FFD23F', locked:false, selected:ruleId === rd.id, glyph:rd.glyph || '制' });
      }
    }
    return out;
  }
  function drawPrepPicker38(lay, cfg, ruleId){
    var kind = PREP38.picker; if(!kind) return;
    var items = prepList38(kind, cfg, ruleId);
    var mob = W < 640;
    var cols = mob ? 2 : (kind === 'mode' ? 3 : 3);
    var gap = mob ? 8 : 10;
    var pw = mob ? Math.min(W - 16, 540) : Math.min(800, W - 40);
    var px = (W - pw) / 2;
    var titleMap = { mode:'选择模式', char:'选择角色', weapon:'选择初始武器', rule:'选择公司制度（可跳过）' };
    var rows = Math.ceil(items.length / cols);
    var headH = 58, footH = 16;
    var availH = H - 50 - headH - footH - 20;
    var ch = mob ? (kind === 'char' || kind === 'weapon' ? 88 : 96) : 104;
    if(rows * ch + (rows - 1) * gap > availH){ ch = Math.max(54, Math.floor((availH - (rows - 1) * gap) / rows)); }
    var ph = Math.min(H - 40, headH + rows * ch + (rows - 1) * gap + footH + 24);
    var py = (H - ph) / 2;
    PREP38.pickRects = [];
    ctx.save();
    ctx.fillStyle = 'rgba(4,9,20,0.82)'; ctx.fillRect(0, 0, W, H);
    pFill(px, py, pw, ph, 20, '#0E2038', '#2C4D72', 2.5);
    pFill(px + 3, py + 3, pw - 6, ph - 6, 17, null, 'rgba(108,150,196,0.4)', 1.2);
    pText(titleMap[kind] || '选择', px + 18, py + 28, mob ? 18 : 20, '#F2F8FF', pw - 90, 'left', 900);
    var closeR = { id:'pickclose', x:px + pw - 46, y:py + 13, w:32, h:32 };
    pFill(closeR.x, closeR.y, closeR.w, closeR.h, 9, pointInRect(mouse, closeR) ? '#36587E' : '#1E3A5B', '#4E739C', 1.5);
    pText('✕', closeR.x + closeR.w / 2, closeR.y + closeR.h / 2 + 1, 14, '#DCEBFA', 20, 'center', 800);
    PREP38.pickRects.push({ id:'pickclose', x:closeR.x, y:closeR.y, w:closeR.w, h:closeR.h });
    var gx = px + 14, gy = py + headH, gw = pw - 28;
    var cw = (gw - gap * (cols - 1)) / cols;
    for(var i = 0; i < items.length; i++){
      var it = items[i], col = i % cols, row = Math.floor(i / cols);
      var r = { x:gx + col * (cw + gap), y:gy + row * (ch + gap), w:cw, h:ch };
      PREP38.pickRects.push({ id:'pick:' + it.id, kind:kind, x:r.x, y:r.y, w:r.w, h:r.h });
      var hov = pointInRect(mouse, r);
      var colr = it.color || '#FFD23F';
      var dim = it.locked ? 0.55 : 1;
      pFill(r.x, r.y, r.w, r.h, 14, it.selected ? '#1D3D5C' : (hov && !it.locked ? '#193655' : '#11273F'), it.selected ? '#FFD23F' : (hov && !it.locked ? colr : 'rgba(84,121,164,0.55)'), it.selected ? 2.4 : 1.4);
      // 图标徽章
      var br = Math.min(18, r.h * 0.24), bx = r.x + 12 + br, by = r.y + 14 + br;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fillStyle = it.locked ? 'rgba(120,140,165,0.18)' : 'rgba(255,255,255,0.07)'; ctx.fill();
      if(!it.locked){ ctx.strokeStyle = colr; ctx.lineWidth = 1.4; ctx.stroke(); }
      pText(it.glyph || '·', bx, by + 1, Math.min(14, br * 0.95), it.locked ? '#8298B2' : colr, br * 2 - 2, 'center', 900);
      var tx = bx + br + 8, tw = r.x + r.w - tx - 10;
      pText(it.title, tx, r.y + 14 + br * 0.72, mob ? 12.5 : 14, it.locked ? '#9AAFC5' : '#F2F8FF', tw, 'left', 900);
      if(it.selected){
        var sw2 = 34; pFill(r.x + r.w - sw2 - 8, r.y + 6, sw2, 15, 7, 'rgba(255,210,63,0.16)', '#FFD23F', 1);
        pText('✓ 已选', r.x + r.w - sw2 / 2 - 8, r.y + 13.8, 8, '#FFE176', sw2 - 2, 'center', 800);
      }
      var subY = r.y + 16 + br * 2 + 2;
      if(ch >= 72){
        pWrap(it.sub || '', r.x + 10, subY + 6, mob ? 9.2 : 10, it.locked ? '#7F95AE' : '#A9C1DD', r.w - 20, mob ? 11 : 12.5, 2, 700);
        if(ch >= 88 && it.extra){
          var ey = Math.min(r.y + r.h - 12, subY + (mob ? 26 : 29));
          pText(it.extra, r.x + 10, ey, mob ? 8.4 : 9.2, it.locked ? '#FF9D7E' : (kind === 'rule' ? '#FFBC9A' : '#89A7C7'), r.w - 20, 'left', 700);
        }
      } else if(it.extra){
        pText(it.extra, r.x + 10, r.y + r.h - 9, 8.5, it.locked ? '#FF9D7E' : '#9DB9D7', r.w - 20, 'left', 700);
      }
    }
    ctx.restore();
  }
  function drawPrep38(){
    prepRuleInit38();
    var l = prepLayout38();
    var cfg = { mode: PROF.mode || 'normal', char: (PROF.char && charUnlocked(charDef(PROF.char))) ? PROF.char : 'worker', weapon:(PROF.manual20 && WEAPONS[PROF.manual20]) ? PROF.manual20 : '', weaponId:'', rule:PREP38.rule || '' };
    PREP38.rects = { rows:l.rows, chips:l.chips, skipR:l.skipR, startR:l.startR, backR:l.backR, chipMode:l.chips[0], chipChar:l.chips[1], chipWeapon:l.chips[2], chipRule:l.chips[3] };
    PREP38.rects.picker = PREP38.picker;
    drawMenuBg();
    drawBackBtn();
    drawPageTitle('战前准备', '三行看懂本局 · 换个开局在这里一键配齐');
    var p = l, mob = p.mob;
    ctx.save();
    // 主面板
    pFill(p.px, p.py, p.pw, p.ph, 22, 'rgba(12,28,50,0.94)', '#2A4A6D', 2.4);
    pFill(p.px + 3, p.py + 3, p.pw - 6, p.ph - 6, 19, null, 'rgba(104,148,196,0.36)', 1.2);
    // 角色立绘（桌面）/ 头像（手机）
    var cid = cfg.char, c = charDef(cid);
    if(!mob){
      var hx = p.px + p.pad + p.heroW * 0.5, hy = p.py + p.ph * 0.44;
      var rg = ctx.createRadialGradient(hx, hy, 8, hx, hy, 120); rg.addColorStop(0, 'rgba(255,210,63,0.16)'); rg.addColorStop(1, 'rgba(255,210,63,0)');
      ctx.fillStyle = rg; ctx.fillRect(p.px + p.pad, p.py + 36, p.heroW, p.ph - 72);
      try{ drawCharArt(cid, 'portrait', hx, hy + Math.sin(nowMs() / 520) * 3, p.heroW * 0.82, p.ph * 0.55, { filter: skinOf(cid).filter, fallbackGlyph:c.glyph, fallbackColor:c.color }); }catch(e){}
      pText(c.name, hx, p.py + p.ph - 126, 20, '#F2F8FF', p.heroW - 10, 'center', 900);
      var rr0 = null; try{ rr0 = rarityOf(cid); }catch(e){}
      pText((CHAR_ART[cid] && CHAR_ART[cid].title) || '打工人', hx, p.py + p.ph - 102, 11.5, (rr0 && rr0.color) || '#FFD23F', p.heroW - 14, 'center', 800);
      pText('皮肤：' + safe(function(){ return skinOf(cid).name; }, '默认'), hx, p.py + p.ph - 82, 10.2, '#9FB8D5', p.heroW - 14, 'center', 700);
    } else {
      // 手机：左上角小头像 + 标题
      var avx = p.px + 30, avy = p.py + 28;
      ctx.beginPath(); ctx.arc(avx, avy, 18, 0, 6.283); ctx.fillStyle = 'rgba(255,210,63,0.12)'; ctx.fill(); ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 1.4; ctx.stroke();
      try{ drawCharArt(cid, 'portrait', avx, avy + 1, 26, 26, { filter: skinOf(cid).filter, fallbackGlyph:c.glyph, fallbackColor:c.color }); }catch(e){}
      pText(c.name + ' · ' + modeName38(cfg.mode), p.px + 56, p.py + 22, 13.5, '#F2F8FF', p.pw - 80, 'left', 900);
      pText('确认本局目标 / 奖励 / 推荐构筑，直接开割', p.px + 56, p.py + 38, 9.4, '#9FB8D5', p.pw - 80, 'left', 700);
    }
    // 三行信息
    var rowsData = [
      { tag:'本局目标', icon:'target', color:'#FFD23F', ...prepGoalText38(cfg.mode) },
      { tag:'奖励预览', icon:'gift', color:'#FF9F5B', ...prepRewardText38(cfg.mode) },
      { tag:'推荐构筑', icon:'build', color:'#34D399', ...prepBuildText38(cfg, PREP38.rule) }
    ];
    for(var i = 0; i < 3; i++){
      var r = l.rows[i], d = rowsData[i];
      pFill(r.x, r.y, r.w, r.h, 14, 'rgba(20,43,72,0.86)', 'rgba(74,110,152,0.65)', 1.5);
      pFill(r.x, r.y + 10, 4, r.h - 20, 2, d.color, null, 0);
      var icx2 = r.x + 20, icy2 = r.y + r.h * 0.5;
      ctx.beginPath(); ctx.arc(icx2, icy2, Math.min(15, r.h * 0.22), 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fill();
      pTinyIcon(d.icon, icx2, icy2, Math.min(9, r.h * 0.14), d.color);
      var tx0 = r.x + 40, tw0 = r.w - 50;
      pText(d.tag, tx0, r.y + r.h * 0.24, mob ? 10.2 : 11, d.color, 70, 'left', 900);
      var mainY = r.y + r.h * (mob ? 0.48 : 0.46);
      pText(d.main, tx0, mainY, mob ? 12.2 : 14.2, '#F2F8FF', tw0, 'left', 900);
      pText(d.sub || '', tx0, r.y + r.h * 0.78, mob ? 9.2 : 10.4, '#A9C1DB', tw0, 'left', 700);
    }
    // 选择器 chips
    var chipsData = [
      { label:'模式', val:modeName38(cfg.mode), color:(modeDef(cfg.mode) && modeDef(cfg.mode).color) || '#FFD23F', key:'mode' },
      { label:'角色', val:c.name, color:(safe(function(){ return rarityOf(cid).color; }, null) || c.color || '#FFD23F'), key:'char' },
      { label:'武器', val:cfg.weapon ? weaponFull38(cfg.weapon) : ('角色专属 · ' + weaponShort38(cfgWeaponId38(cfg))), color:(WEAPONS[cfgWeaponId38(cfg)] && WEAPONS[cfgWeaponId38(cfg)].color) || '#FFD23F', key:'weapon' },
      { label:'公司制度', val:(PREP38.rule && RULES[PREP38.rule]) ? RULES[PREP38.rule].name : '无 · 跳过', color:(PREP38.rule && RULES[PREP38.rule] && RULES[PREP38.rule].color) || '#8FA8C4', key:'rule' }
    ];
    for(var j = 0; j < 4; j++){
      var cr = l.chips[j], cd = chipsData[j], hov3 = pointInRect(mouse, cr);
      pFill(cr.x, cr.y, cr.w, cr.h, 11, hov3 ? '#1F4063' : '#132A45', hov3 ? cd.color : 'rgba(85,122,164,0.62)', 1.5);
      pText(cd.label, cr.x + 10, cr.y + cr.h * 0.32, mob ? 8.4 : 9.2, '#8FAAC8', cr.w - 26, 'left', 800);
      pText(cd.val, cr.x + 10, cr.y + cr.h * 0.68, mob ? 10.8 : 12, '#EFF7FF', cr.w - 28, 'left', 900);
      pText('▾', cr.x + cr.w - 12, cr.y + cr.h * 0.5 + 1, 11, cd.color, 14, 'center', 900);
    }
    // 跳过制度链接
    var sk = l.skipR, skHov = pointInRect(mouse, sk), hasRule = !!(PREP38.rule && RULES[PREP38.rule]);
    pText(hasRule ? '不想要制度？点这里跳过，直接无制度开局 ›' : '已跳过公司制度：本局无制度加成（点此可重新选择）', sk.x + 2, sk.y + sk.h / 2, mob ? 9.2 : 10.2, skHov ? '#FFE176' : (hasRule ? '#A9C1DB' : '#7EE8D7'), sk.w, 'left', 700);
    // 开始按钮
    var sr = l.startR, sHov = pointInRect(mouse, sr);
    pFill(sr.x, sr.y + 3, sr.w, sr.h, 15, '#8A4A0B', null, 0);
    pFill(sr.x, sr.y - (sHov ? 2 : 0), sr.w, sr.h, 15, pGrad(sr.x, sr.y, sr.w, sr.h, '#FFF39A', '#FFB52F'), '#3B2308', 2.4);
    pFill(sr.x + 4, sr.y - (sHov ? 2 : 0) + 4, sr.w - 8, sr.h * 0.42, 11, 'rgba(255,255,255,0.22)', null, 0);
    pText('开始战斗 →', sr.x + sr.w / 2, sr.y - (sHov ? 2 : 0) + sr.h / 2 + 1, mob ? 17 : 19, '#3F2606', sr.w - 24, 'center', 900);
    ctx.restore();
    // 选择弹窗最上层
    drawPrepPicker38(l, cfg, PREP38.rule);
  }
  try{ drawPrepPage = drawPrep38; }catch(e){ drawErr('overrideDrawPrep', e); }
  try{ window.drawPrepPage = drawPrep38; }catch(e){}
  function prepStart38(){
    var cfg = { mode:PROF.mode || 'normal', char:(PROF.char && charUnlocked(charDef(PROF.char))) ? PROF.char : 'worker', weapon:(PROF.manual20 && WEAPONS[PROF.manual20]) ? PROF.manual20 : '', rule:PREP38.rule || '' };
    var md = modeDef(cfg.mode);
    if(md.locked && md.locked()){
      try{
        var li = (typeof v4630ModeLockInfo === 'function') ? v4630ModeLockInfo(md.id) : null;
        showMenuToast('「' + md.name + '」尚未解锁：' + (li ? (li.cond + ' · ' + li.progress) : '先击败 BOSS 周一'), '#FFD23F');
      }catch(e){}
      try{ sfx('deny'); }catch(e){}
      return false;
    }
    try{ SPLASH.done = true; }catch(e){}
    menuModal = null; pauseConfirm = null; END_TAB = 'summary'; menuPage = 'main';
    PENDING_DAILY = false; PENDING_CHALLENGE = null;
    PENDING_RULE = (cfg.rule && RULES[cfg.rule]) ? cfg.rule : null;
    PROF.mode = md.id; PROF.char = cfg.char; PROF.manual20 = cfg.weapon || '';
    var p = P38(); p.lastRule = PENDING_RULE || '';
    try{ saveProf(); }catch(e){}
    try{ ensureAtlas(cfg.char); loadCharSprites(cfg.char); }catch(e){}
    try{ initAudio(); sfx('pick'); }catch(e){}
    startGame();
    return true;
  }
  function prepPickChoose38(kind, id){
    try{
      if(kind === 'mode'){
        var md = modeDef(id);
        if(md.locked && md.locked()){
          var li = (typeof v4630ModeLockInfo === 'function') ? v4630ModeLockInfo(md.id) : null;
          showMenuToast('「' + md.name + '」尚未解锁：' + (li ? (li.cond + ' · ' + li.progress) : '先击败 BOSS 周一'), '#FFD23F');
          try{ sfx('deny'); }catch(e){}
          return false;
        }
        PROF.mode = md.id;
      } else if(kind === 'char'){
        var c = charDef(id);
        if(!charUnlocked(c)){
          showMenuToast('未解锁：' + (c.cond || '继续游玩解锁'), '#FFB3BC');
          try{ sfx('deny'); }catch(e){}
          return false;
        }
        PROF.char = c.id;
      } else if(kind === 'weapon'){
        PROF.manual20 = (id && WEAPONS[id]) ? id : '';
      } else if(kind === 'rule'){
        PREP38.rule = (id && RULES[id]) ? id : '';
        var p = P38(); p.lastRule = PREP38.rule;
      }
      try{ saveProf(); }catch(e){}
      PREP38.picker = null;
      try{ sfx('pick'); }catch(e){}
      return true;
    }catch(e){ return false; }
  }
  function prepPointer38(p, take){
    var kind = PREP38.picker;
    if(kind){
      // 弹窗独占
      for(var i = 0; i < PREP38.pickRects.length; i++){
        var r = PREP38.pickRects[i];
        if(hitRect(r, p)){
          take();
          if(r.id === 'pickclose'){ PREP38.picker = null; try{ sfx('back'); }catch(e){} return true; }
          if(r.kind){ prepPickChoose38(r.kind, r.id.slice(5)); return true; }
          return true;
        }
      }
      // 点击弹窗外关闭
      take(); PREP38.picker = null; try{ sfx('back'); }catch(e){} return true;
    }
    var R = PREP38.rects;
    if(hitRect(R.backR || backBtn(), p)){ take(); menuPage = 'main'; try{ sfx('back'); }catch(e){} return true; }
    if(hitRect(R.startR, p)){ take(); prepStart38(); return true; }
    if(hitRect(R.skipR, p)){ take(); PREP38.rule = ''; var pz = P38(); pz.lastRule = ''; try{ saveProf(); }catch(e){} try{ sfx('pick'); }catch(e){} return true; }
    var keys = ['mode','char','weapon','rule'];
    for(var k = 0; k < 4; k++){
      if(hitRect(R.chips[k], p)){ take(); PREP38.picker = keys[k]; PREP38.pickRects = []; try{ sfx('pick'); }catch(e){} return true; }
    }
    // 面板空白也吞掉，防止穿透旧 prep 热区
    take(); return true;
  }
  // 键盘：Enter/Space 在战前页直接按新配置开战；Esc 关弹窗/返回；兼容旧 v4633PrepKey 入口
  try{
    var __p38OrigPrepKey = window.v4633PrepKey;
    window.v4633PrepKey = function(k){
      try{
        k = String(k || '').toLowerCase();
        if(typeof menuPage !== 'undefined' && menuPage === 'prep'){
          if(PREP38.picker){
            if(k === 'escape'){ PREP38.picker = null; try{ sfx('back'); }catch(e){} return true; }
            return true;
          }
          if(k === 'enter' || k === ' '){ prepStart38(); return true; }
          if(k === 'escape'){ menuPage = 'main'; try{ sfx('back'); }catch(e){} return true; }
        }
      }catch(e){}
      return typeof __p38OrigPrepKey === 'function' ? __p38OrigPrepKey.apply(this, arguments) : false;
    };
  }catch(e){ drawErr('hookPrepKey', e); }

  /* ==========================================================================
   * P1-1 更多玩法操作 / 养成子面板（武器合成 / 局外成长 / 皮肤衣柜）
   * ========================================================================== */
  function openSub38(type){ HOME38.sub = { type:type, rects:[], selChar:null, at:nowMs() }; HOME38.moreOpen = false; try{ sfx('pick'); }catch(e){} }
  function closeSubToMore38(){ HOME38.sub = null; HOME38.moreOpen = true; try{ sfx('back'); }catch(e){} }
  function openStoryNext38(){
    try{
      var ns = nextStoryInfo38();
      if(typeof V45_UI !== 'undefined' && V45_UI){ V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; V45_UI.scroll = 0; }
      if(typeof v45EnsureSelection === 'function') v45EnsureSelection();
      if(typeof V45_UI !== 'undefined' && V45_UI && V45_STAGES[ns.id]) V45_UI.selStage = ns.id;
      menuPage = 'v45map'; MODE = 'menu';
      return true;
    }catch(e){ drawErr('openStoryNext', e); return false; }
  }
  function moreAction38(id){
    closeMore38();
    try{ sfx('pick'); }catch(e){}
    if(!id || id === 'close') return true;
    if(id === 'last'){ quickStart38(); return true; }
    if(id === 'daily'){ menuPage = 'daily'; return true; }
    if(id === 'story'){ openStoryNext38(); return true; }
    if(id === 'rush'){
      try{ if(typeof v4630OpenRushPrep === 'function' && v4630OpenRushPrep()) return true; }catch(e){}
      menuPage = 'modes'; try{ showMenuToast('BOSS 连战入口暂不可用，请稍后再试', '#FF8A5B'); }catch(e){}
      return true;
    }
    if(id === 'dungeon'){
      try{ if(typeof v45StartDungeonNew === 'function'){ v45StartDungeonNew(); return true; } }catch(e){}
      menuPage = 'modes'; try{ showMenuToast('随机秘境入口暂不可用，请稍后再试', '#B69CFF'); }catch(e){}
      return true;
    }
    if(id.indexOf('mode:') === 0){
      var mid = id.slice(5);
      openPrep38(mid);
      return true;
    }
    if(id === 'chars'){ menuPage = 'chars'; return true; }
    if(id === 'codex'){ try{ codexTab = 'weapons'; }catch(e){} menuPage = 'codex'; return true; }
    if(id === 'weaponlab'){ openSub38('weaponlab'); return true; }
    if(id === 'growthlab'){ openSub38('growthlab'); return true; }
    if(id === 'shop'){ menuPage = 'shop'; return true; }
    if(id === 'wardrobe'){ openSub38('wardrobe'); return true; }
    if(id === 'ach'){ menuPage = 'ach'; return true; }
    if(id === 'settings'){ menuPage = 'settings'; return true; }
    return true;
  }
  function morePointer38(p, take){
    var rects = HOME38.moreRects || [];
    for(var i = 0; i < rects.length; i++){
      if(hitRect(rects[i], p)){
        take();
        moreAction38(rects[i].id);
        return true;
      }
    }
    take(); closeMore38(); try{ sfx('back'); }catch(e){}
    return true;
  }
  function subCloseBtn38(p){
    var s = HOME38.sub; if(!s) return false;
    if(hitRect(s.closeR, p)){ closeSubToMore38(); return true; }
    if(!hitRect(s.panel, p)){ closeSubToMore38(); return true; }
    return false;
  }
  function drawSubHeader38(s, title, sub){
    var p = s.panel;
    pText(title, p.x + 20, p.y + 30, W < 640 ? 18 : 21, '#F2F8FF', p.w - 110, 'left', 900);
    pText(sub, p.x + 20, p.y + 52, W < 640 ? 9.6 : 11, '#9FB8D5', p.w - 110, 'left', 700);
    var cr = s.closeR, hov = pointInRect(mouse, cr);
    pFill(cr.x, cr.y, cr.w, cr.h, 10, hov ? '#36587E' : '#1E3A5B', '#4E739C', 1.6);
    pText('✕' + (W < 640 ? '' : ' 返回'), cr.x + cr.w / 2, cr.y + cr.h / 2 + 1, W < 640 ? 13 : 12, '#DCEBFA', cr.w - 6, 'center', 800);
  }
  function subPanel38(ph){
    var mob = W < 760;
    var pw = mob ? Math.min(W - 16, 600) : Math.min(880, W - 40);
    var maxH = H - (mob ? 40 : 64);
    var h = Math.min(maxH, ph || 560);
    return { x:(W - pw) / 2, y:(H - h) / 2, w:pw, h:h, mob:mob };
  }
  function subBackBtn38(s, p){
    var r = { x:s.panel.x + 16, y:s.panel.y + s.panel.h - 46, w:Math.min(150, s.panel.w - 32), h:36 };
    s.backR = r;
    var hov = pointInRect(mouse, r);
    pFill(r.x, r.y, r.w, r.h, 10, hov ? '#36587E' : '#1B3554', '#4E739C', 1.5);
    pText('‹ 返回更多玩法', r.x + r.w / 2, r.y + r.h / 2 + 1, 11.5, '#DCEBFA', r.w - 10, 'center', 800);
    if(hitRect(r, p)){ closeSubToMore38(); return true; }
    return false;
  }
  function drawWeaponLab38(s){
    var items = ['slipper','horn','keyboard','bomb','stapler','coffee'];
    var mob = s.panel.mob, p = s.panel;
    var top = p.y + 68, bottom = p.y + p.h - 54, gap = mob ? 8 : 10;
    var cols = mob ? 1 : 2, rows = Math.ceil(items.length / cols);
    var availH = bottom - top;
    var ch = Math.min(90, (availH - gap * (rows - 1)) / rows);
    var cw = (p.w - 32 - gap * (cols - 1)) / cols;
    s.rects = [];
    for(var i = 0; i < items.length; i++){
      var id = items[i], wd = WEAPONS[id], ev = EVO[id];
      var col = i % cols, row = Math.floor(i / cols);
      var r = { x:p.x + 16 + col * (cw + gap), y:top + row * (ch + gap), w:cw, h:ch };
      var unlockedBase = false, unlockedEvo = false;
      try{ unlockedBase = !!(PROF.codex && PROF.codex[id]); unlockedEvo = !!(PROF.codex && PROF.codex[id + 'E']); }catch(e){}
      var hov = pointInRect(mouse, r), colr = wd.color || '#FFD23F';
      pFill(r.x, r.y, r.w, r.h, 13, hov ? '#1B3B5E' : '#11273F', hov ? colr : 'rgba(86,124,168,0.55)', 1.4);
      // 图标
      ctx.beginPath(); ctx.arc(r.x + 26, r.y + 26, 15, 0, 6.283); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill(); ctx.strokeStyle = colr; ctx.lineWidth = 1.4; ctx.stroke();
      pText(wd.glyph || '武', r.x + 26, r.y + 27, 15, colr, 26, 'center', 900);
      pText(wd.name, r.x + 48, r.y + 18, mob ? 13 : 14.5, '#F2F8FF', r.w - 118, 'left', 900);
      pText('Lv6 + 「' + ev.needTxt + '」Lv2  →  ' + ev.name, r.x + 48, r.y + 38, mob ? 9.6 : 10.6, '#FFE176', r.w - 60, 'left', 800);
      // 状态徽章
      var stTxt = unlockedEvo ? '已进化 ✓' : (unlockedBase ? '已获得' : '未解锁');
      var stCol = unlockedEvo ? '#34D399' : (unlockedBase ? '#FFD23F' : '#8FA8C4');
      var bw = mob ? 54 : 62;
      pFill(r.x + r.w - bw - 8, r.y + 8, bw, 16, 8, 'rgba(255,255,255,0.05)', stCol, 1);
      pText(stTxt, r.x + r.w - bw / 2 - 8, r.y + 16.5, 8.4, stCol, bw - 4, 'center', 800);
      if(ch >= 74){
        pText(ev.desc || '', r.x + 14, r.y + ch - 18, mob ? 9.2 : 10.2, '#9FB8D5', r.w - 28, 'left', 700);
      }
    }
    subBackBtn38(s, { x:-1, y:-1 });
  }
  function drawGrowthLab38(s){
    var p = s.panel, mob = s.panel.mob;
    var top = p.y + 68, left = p.x + 16, w = p.w - 32;
    var items = [];
    try{
      var shop = (typeof SHOP !== 'undefined' && SHOP) ? SHOP : [];
      var lvSum = 0, maxSum = 0;
      for(var i = 0; i < shop.length; i++){ lvSum += Number(PROF.shop && PROF.shop[shop[i].id]) || 0; maxSum += Number(shop[i].max) || 0; }
      items.push({ label:'摸鱼商店强化', value:lvSum + ' / ' + maxSum + ' 级', sub:(lvSum >= maxSum ? '已全部满级' : '还有强化可买'), color:'#34D399', page:'shop' });
    }catch(e){}
    try{
      var cs = (typeof allChars === 'function') ? allChars() : CHARS;
      var un = cs.filter(function(c){ return safe(function(){ return charUnlocked(c); }, false); }).length;
      items.push({ label:'角色收集', value:un + ' / ' + cs.length + ' 位', sub:'含隐藏角色幕后老板', color:'#7DA7FF', page:'chars' });
    }catch(e){}
    try{
      var wp = ['slipper','horn','keyboard','bomb','stapler','coffee'], b = 0, e2 = 0;
      for(var j = 0; j < wp.length; j++){ if(PROF.codex && PROF.codex[wp[j]]) b++; if(PROF.codex && PROF.codex[wp[j] + 'E']) e2++; }
      items.push({ label:'武器图鉴', value:'基础 ' + b + '/6 · 进化 ' + e2 + '/6', sub:'进化公式可在「武器合成」查看', color:'#FF9F5B', page:'weaponlab' });
    }catch(e){}
    try{
      var ach = (typeof ACH !== 'undefined' && ACH) ? ACH : [];
      var done = 0; for(var k = 0; k < ach.length; k++){ if(PROF.ach && PROF.ach[ach[k].id]) done++; }
      items.push({ label:'成就进度', value:done + ' / ' + ach.length + ' 项', sub:'成就奖励自动发放', color:'#FFD23F', page:'ach' });
    }catch(e){}
    try{
      var vp = v45Profile();
      var cleared = 0, total = 0;
      if(typeof V45_MAIN_LIST !== 'undefined'){ total = V45_MAIN_LIST.length; for(var q = 0; q < V45_MAIN_LIST.length; q++){ if(v45StageCleared(V45_MAIN_LIST[q], vp)) cleared++; } }
      items.push({ label:'剧情进度', value:cleared + ' / ' + total + ' 关', sub:'熟练度 ' + (Number(vp.mastery) || 0) + ' · 皮肤碎片 ' + (Number(vp.skinShards) || 0), color:'#4D96FF', page:'v45map' });
    }catch(e){}
    var cols = mob ? 1 : 2, gap = mob ? 8 : 10;
    var rows = Math.ceil(items.length / cols);
    var availH = p.y + p.h - 58 - top;
    var ch = Math.min(84, (availH - gap * (rows - 1)) / rows);
    var cw = (w - gap * (cols - 1)) / cols;
    s.rects = [];
    for(var n = 0; n < items.length; n++){
      var it = items[n], col = n % cols, row = Math.floor(n / cols);
      var r = { x:left + col * (cw + gap), y:top + row * (ch + gap), w:cw, h:ch };
      var hov = pointInRect(mouse, r);
      pFill(r.x, r.y, r.w, r.h, 13, hov ? '#1B3B5E' : '#11273F', hov ? it.color : 'rgba(86,124,168,0.55)', 1.4);
      pFill(r.x, r.y + 10, 4, r.h - 20, 2, it.color, null, 0);
      pText(it.label, r.x + 16, r.y + ch * 0.32, mob ? 12.5 : 13.5, '#A9C1DD', r.w - 30, 'left', 800);
      pText(it.value, r.x + 16, r.y + ch * 0.60, mob ? 15 : 17, '#F2F8FF', r.w - 30, 'left', 900);
      pText(it.sub, r.x + 16, r.y + ch * 0.84, mob ? 9 : 10, '#8FAAC8', r.w - 30, 'left', 700);
      s.rects.push({ id:'growth:' + n, page:it.page, x:r.x, y:r.y, w:r.w, h:r.h });
    }
    s.backR = null;
    var br = { x:p.x + 16, y:p.y + p.h - 46, w:Math.min(150, p.w - 32), h:36 };
    s.backR = br;
    var hovB = pointInRect(mouse, br);
    pFill(br.x, br.y, br.w, br.h, 10, hovB ? '#36587E' : '#1B3554', '#4E739C', 1.5);
    pText('‹ 返回更多玩法', br.x + br.w / 2, br.y + br.h / 2 + 1, 11.5, '#DCEBFA', br.w - 10, 'center', 800);
  }
  function drawWardrobe38(s){
    var p = s.panel, mob = s.panel.mob;
    var cs = [];
    try{ cs = (typeof allChars === 'function') ? allChars() : CHARS.slice(); }catch(e){ cs = CHARS.slice(); }
    var avail = cs.filter(function(c){ return safe(function(){ return charUnlocked(c); }, false) && !(c.secret && !safe(function(){ return charUnlocked(c); }, false)); });
    if(!avail.length) avail = cs.slice(0, 1);
    if(!s.selChar || !avail.some(function(c){ return c.id === s.selChar; })) s.selChar = (PROF.char && avail.some(function(c){ return c.id === PROF.char; })) ? PROF.char : avail[0].id;
    var cid = s.selChar, c = charDef(cid), art = CHAR_ART[cid] || {}, skins = art.skins || [];
    var top = p.y + 66, innerX = p.x + 16, innerW = p.w - 32;
    s.rects = [];
    // 角色 tab
    var tabH = mob ? 32 : 34, tabGap = 6;
    var tabW = Math.min(94, (innerW - tabGap * (avail.length - 1)) / avail.length);
    var tabsY = top;
    for(var i = 0; i < avail.length; i++){
      var cc = avail[i], tr = { x:innerX + i * (tabW + tabGap), y:tabsY, w:tabW, h:tabH };
      var sel = cc.id === cid, hov = pointInRect(mouse, tr);
      pFill(tr.x, tr.y, tr.w, tr.h, 9, sel ? '#234B70' : (hov ? '#1B3857' : '#11273F'), sel ? '#FFD23F' : 'rgba(86,124,168,0.55)', sel ? 2 : 1.2);
      pText(cc.name, tr.x + tr.w / 2, tr.y + tr.h / 2 + 1, mob ? 10.2 : 11.2, sel ? '#FFE176' : '#C9DCF1', tr.w - 6, 'center', 800);
      s.rects.push({ id:'char:' + cc.id, x:tr.x, y:tr.y, w:tr.w, h:tr.h });
    }
    // 预览 + 皮肤列表
    var contentTop = tabsY + tabH + (mob ? 10 : 12), bottom = p.y + p.h - 56;
    var prevW = mob ? 108 : 190;
    if(mob){
      // 手机：左侧竖排预览，右侧皮肤竖排
      var prevX = innerX, prevY = contentTop, prevH = bottom - contentTop;
      pFill(prevX, prevY, prevW, prevH, 14, 'rgba(18,40,68,0.9)', 'rgba(86,124,168,0.5)', 1.4);
      var sk0 = skins[skinIdxOf(cid)] || skins[0] || {};
      try{ drawCharArt(cid, 'portrait', prevX + prevW / 2, prevY + prevH * 0.44, prevW * 0.9, prevH * 0.68, { filter:sk0.filter, fallbackGlyph:c.glyph, fallbackColor:c.color }); }catch(e){}
      pText(c.name, prevX + prevW / 2, prevY + prevH - 42, 13, '#F2F8FF', prevW - 8, 'center', 900);
      pText('当前：' + (sk0.name || '默认'), prevX + prevW / 2, prevY + prevH - 24, 9.5, '#9FB8D5', prevW - 8, 'center', 700);
      var listX = innerX + prevW + 8, listW = innerW - prevW - 8;
      var n0 = skins.length, gap0 = 6, rowH = Math.min(58, (prevH - gap0 * (n0 - 1)) / Math.max(1, n0));
      for(var j = 0; j < n0; j++){
        var sk = skins[j], rr = { x:listX, y:contentTop + j * (rowH + gap0), w:listW, h:rowH };
        var cur = skinIdxOf(cid) === j, hov2 = pointInRect(mouse, rr);
        var locked = false; try{ locked = masterySkinLocked(cid, j); }catch(e){}
        pFill(rr.x, rr.y, rr.w, rr.h, 11, cur ? '#224667' : (hov2 ? '#1A3858' : '#11273F'), cur ? '#FFD23F' : 'rgba(86,124,168,0.55)', cur ? 2 : 1.2);
        ctx.beginPath(); ctx.arc(rr.x + 20, rr.y + rr.h / 2, 11, 0, 6.283); ctx.fillStyle = sk.color || (sk.fx || '#FFD23F'); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
        pText(sk.name || ('皮肤 ' + (j + 1)), rr.x + 38, rr.y + rr.h * 0.36, 11.2, locked ? '#8FA8C4' : '#F2F8FF', rr.w - 48, 'left', 800);
        pText(cur ? '使用中 ✓' : (locked ? 'Lv4 熟练度解锁' : (sk.desc || '点击换装')), rr.x + 38, rr.y + rr.h * 0.70, 8.6, cur ? '#7EE8D7' : '#9FB8D5', rr.w - 46, 'left', 700);
        s.rects.push({ id:'skin:' + j, x:rr.x, y:rr.y, w:rr.w, h:rr.h });
      }
    } else {
      var prevH2 = bottom - contentTop;
      var pw2 = prevW;
      pFill(innerX, contentTop, pw2, prevH2, 14, 'rgba(18,40,68,0.9)', 'rgba(86,124,168,0.5)', 1.4);
      var sk1 = skins[skinIdxOf(cid)] || skins[0] || {};
      try{ drawCharArt(cid, 'portrait', innerX + pw2 / 2, contentTop + prevH2 * 0.46, pw2 * 0.9, prevH2 * 0.74, { filter:sk1.filter, fallbackGlyph:c.glyph, fallbackColor:c.color }); }catch(e){}
      pText(c.name, innerX + pw2 / 2, contentTop + prevH2 - 36, 15, '#F2F8FF', pw2 - 10, 'center', 900);
      pText('当前：' + (sk1.name || '默认'), innerX + pw2 / 2, contentTop + prevH2 - 16, 10.2, '#9FB8D5', pw2 - 10, 'center', 700);
      var listX2 = innerX + pw2 + 14, listW2 = innerW - pw2 - 14;
      var cols2 = 2, gap2 = 8, n1 = skins.length, rows2 = Math.ceil(n1 / cols2);
      var cardH2 = Math.min(74, (prevH2 - gap2 * (rows2 - 1)) / Math.max(1, rows2));
      var cardW2 = (listW2 - gap2) / cols2;
      for(var j2 = 0; j2 < n1; j2++){
        var sk2 = skins[j2], c2 = j2 % cols2, r2 = Math.floor(j2 / cols2);
        var rr2 = { x:listX2 + c2 * (cardW2 + gap2), y:contentTop + r2 * (cardH2 + gap2), w:cardW2, h:cardH2 };
        var cur2 = skinIdxOf(cid) === j2, hov3 = pointInRect(mouse, rr2);
        var locked2 = false; try{ locked2 = masterySkinLocked(cid, j2); }catch(e){}
        pFill(rr2.x, rr2.y, rr2.w, rr2.h, 12, cur2 ? '#224667' : (hov3 ? '#1A3858' : '#11273F'), cur2 ? '#FFD23F' : 'rgba(86,124,168,0.55)', cur2 ? 2 : 1.2);
        ctx.beginPath(); ctx.arc(rr2.x + 22, rr2.y + 24, 12, 0, 6.283); ctx.fillStyle = sk2.color || (sk2.fx || '#FFD23F'); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
        pText(sk2.name || ('皮肤 ' + (j2 + 1)), rr2.x + 42, rr2.y + 20, 13, locked2 ? '#8FA8C4' : '#F2F8FF', rr2.w - 50, 'left', 800);
        pText(cur2 ? '使用中 ✓' : (locked2 ? 'Lv4 熟练度解锁' : '点击换装'), rr2.x + 42, rr2.y + 36, 9, cur2 ? '#7EE8D7' : '#9FB8D5', rr2.w - 48, 'left', 700);
        if(cardH2 >= 62) pWrap(sk2.desc || '', rr2.x + 10, rr2.y + cardH2 - 15, 8.8, '#9FB8D5', rr2.w - 20, 10, 1, 700);
        s.rects.push({ id:'skin:' + j2, x:rr2.x, y:rr2.y, w:rr2.w, h:rr2.h });
      }
    }
    subBackBtn38(s, { x:-1, y:-1 });
  }
  function drawSub38(){
    var s = HOME38.sub; if(!s) return;
    if(!s.panel || !s._panelOnce){
      var phMap = { weaponlab:(W < 760 ? 600 : 462), growthlab:(W < 760 ? 560 : 452), wardrobe:(W < 760 ? 600 : 500) };
      s.panel = subPanel38(phMap[s.type]);
      s.closeR = { x:s.panel.x + s.panel.w - (s.panel.mob ? 46 : 104), y:s.panel.y + 14, w:s.panel.mob ? 32 : 88, h:32 };
      s._panelOnce = true;
    }
    var p = s.panel, mob = p.mob;
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,22,0.82)'; ctx.fillRect(0, 0, W, H);
    pFill(p.x, p.y, p.w, p.h, 20, '#0E2038', '#2C4D72', 2.5);
    pFill(p.x + 3, p.y + 3, p.w - 6, p.h - 6, 17, null, 'rgba(108,150,196,0.4)', 1.2);
    if(s.type === 'weaponlab'){ drawSubHeader38(s, '武器合成 · 进化公式', '局内自动触发：武器 Lv6 + 对应被动 Lv2 → 进化（进化后最高 12 级）'); drawWeaponLab38(s); }
    else if(s.type === 'growthlab'){ drawSubHeader38(s, '局外成长 · 进度总览', '点击任意卡片可进入对应页面'); drawGrowthLab38(s); }
    else if(s.type === 'wardrobe'){ drawSubHeader38(s, '皮肤衣柜 · 一键换装', '选择角色后点皮肤即可换装；Lv4 熟练度解锁限定皮肤'); drawWardrobe38(s); }
    ctx.restore();
  }
  function subPointer38(p, take){
    var s = HOME38.sub; if(!s) return false;
    // 关闭/返回
    if(hitRect(s.closeR, p)){ take(); closeSubToMore38(); return true; }
    // 通用底部返回按钮
    if(s.backR && hitRect(s.backR, p)){ take(); closeSubToMore38(); return true; }
    var rects = s.rects || [];
    for(var i = 0; i < rects.length; i++){
      if(hitRect(rects[i], p)){
        var r = rects[i];
        take();
        if(r.id.indexOf('char:') === 0){
          s.selChar = r.id.slice(5); s.rects = []; try{ sfx('pick'); }catch(e){}
          return true;
        }
        if(r.id.indexOf('skin:') === 0){
          var idx = Number(r.id.slice(5)) || 0;
          try{ setCharSkin(s.selChar, idx); }catch(e){}
          try{ sfx('pick'); }catch(e){}
          return true;
        }
        if(r.id.indexOf('growth:') === 0 && r.page){
          closeMore38();
          if(r.page === 'weaponlab'){ openSub38('weaponlab'); return true; }
          menuPage = r.page;
          if(r.page === 'v45map'){ try{ if(typeof v45EnsureSelection === 'function') v45EnsureSelection(); }catch(e){} }
          return true;
        }
        return true;
      }
    }
    if(!hitRect(s.panel, p)){ take(); closeSubToMore38(); return true; }
    take(); return true;
  }

  // 覆盖更多面板绘制：由 drawAll 统一在顶层绘制
  function v4638OverlayDraw(){
    if(typeof MODE !== 'undefined' && MODE === 'playing'){
      try{ v4638BattleOverlayDraw(); }catch(e){ drawErr('battleOverlay', e); }
      try{ mapOverlayDraw38(); }catch(e){ drawErr('mapOverlay', e); }
      try{ taskOverlayDraw38(); }catch(e){ drawErr('taskOverlayEntry', e); }
    }
    if(typeof MODE === 'undefined' || MODE !== 'menu' || typeof menuPage === 'undefined' || menuPage !== 'main') return;
    if(HOME38.sub){ drawSub38(); return; }
    if(HOME38.moreOpen) drawMore38();
  }

  try{
    if(typeof drawAll === 'function'){
      var __p38OrigDrawAll = drawAll;
      drawAll = function(){
        var r = __p38OrigDrawAll.apply(this, arguments);
        try{ v4638OverlayDraw(); }catch(e){ drawErr('overlayDraw', e); }
        return r;
      };
    }
  }catch(e){ drawErr('wrapDrawAll', e); }

  // 旧 moreOpen 查询（早期 items1 监听器在弹层打开时放行点击）
  /* P1-1 回归修复：新主页布局把旧 l.resume 设为 h=0；若会话里残留“继续上一局”offer1，
     layer1→bindHome21 会用负圆角半径绘制旧 resume 按钮并中断主循环。这里跳过旧 resume 绘制。 */
  try{
    if(typeof bindHome21 === 'function'){
      var __p38OrigBindHome21 = bindHome21;
      bindHome21 = function(){
        var keepOffer = null, had = false;
        try{ if(typeof offer1 !== 'undefined' && offer1){ had = true; keepOffer = offer1; offer1 = null; } }catch(e){}
        try{ return __p38OrigBindHome21.apply(this, arguments); }
        finally{ try{ if(had) offer1 = keepOffer; }catch(e){} }
      };
    }
  }catch(e){ drawErr('wrapBindHome', e); }
  try{
    if(window.__muse34){
      window.__muse34.moreOpen = function(){ return !!(HOME38.moreOpen || HOME38.sub); };
      window.__muse34.setMoreOpen = function(v){ if(v) HOME38.moreOpen = true; else { HOME38.moreOpen = false; HOME38.sub = null; } };
      window.__muse34.moreRects = function(){ return (HOME38.moreRects || []).slice(); };
    }
  }catch(e){ drawErr('patchMuse34More', e); }

  /* ==========================================================================
   * 统一指针接管：主页面/战前页/更多面板/子面板
   *   - 旧 window pointerdown 监听（较早注册、会无条件吞掉战前页点击）通过
   *     __muse38MainPre / __muse38PrepPre 入口先交给这里
   *   - muse34 的 __v4635PointerPre 链作为第二道保险
   * ========================================================================== */
  function mainPointer38(p, take){
    if(HOME38.sub){ return subPointer38(p, take); }
    if(HOME38.moreOpen){ return morePointer38(p, take); }
    var l = homeLayout38();
    if(hitRect(l.swap, p)){ take(); openPrep38(); return true; }
    if(hitRect(l.main, p)){ take(); quickStart38(); return true; }
    if(hitRect(l.more, p)){ take(); HOME38.moreOpen = true; HOME38.moreRects = []; try{ sfx('pick'); }catch(_){} return true; }
    if(hitRect(l.goal, p)){
      take();
      var gi = goalInfo38();
      if(gi.page === 'prep'){ openPrep38(); }
      else { menuPage = gi.page || 'modes'; if(menuPage === 'v45map'){ try{ if(typeof v45EnsureSelection === 'function') v45EnsureSelection(); }catch(_){} } }
      try{ sfx('pick'); }catch(_){}
      return true;
    }
    if(hitRect(l.dailyBanner, p) || hitRect(l.best, p)){ take(); menuPage = 'daily'; try{ sfx('pick'); }catch(_){} return true; }
    // 面板空白也吞掉，防止穿透到旧的隐形热区
    if(l.wide){
      var top = l.main.y - 16, bh = l.goal.y + l.goal.h - top + 18;
      if(p.x >= l.lx - 18 && p.x <= l.lx + l.sw + 18 && p.y >= top && p.y <= top + bh){ take(); return true; }
    } else {
      if(p.y >= l.main.y - 12){ take(); return true; }
    }
    return false; // 其余区域（角色/灯/金币）交给旧逻辑
  }
  function mkTake(e){
    return function(){
      try{ e.__v4635Handled = true; e.__muse34Handled = true; }catch(_){}
      try{ e.preventDefault(); }catch(_){}
      try{ e.stopImmediatePropagation(); }catch(_){}
      try{ e.stopPropagation(); }catch(_){}
    };
  }
  window.__muse38MainPre = function(p, e){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'menu' || menuPage !== 'main') return false;
      return mainPointer38(p, mkTake(e));
    }catch(err){ drawErr('mainPre', err); return false; }
  };
  window.__muse38PrepPre = function(p, e){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'menu' || menuPage !== 'prep') return false;
      return prepPointer38(p, mkTake(e));
    }catch(err){ drawErr('prepPre', err); return false; }
  };
  function v4638PointerPre(e){
    if(!e || e.__muse34Handled || e.__v4635Handled) return false;
    var p = null; try{ p = (typeof canvasPos === 'function') ? canvasPos(e) : null; }catch(_e){}
    if(!p) return false;
    try{
      // P1-2：战斗中点按底部构筑角标（被动/制度/命运卡/折叠项）查看效果，不触发摇杆
      if(typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && G && G.player && G.v46 && !G.v45){
        if(HUD38.items && HUD38.items.length){
          for(var hi = 0; hi < HUD38.items.length; hi++){
            var it = HUD38.items[hi];
            if(hitRect(it.rect, p)){
              mkTake(e)();
              HUD38.tip = { type:it.type, id:it.id, more:!!it.more, until: nowMs() + 3600 };
              try{ if(typeof sfx === 'function') sfx('pick'); }catch(_){}
              return true;
            }
          }
        }
        if(HUD38.tip){ HUD38.tip = null; }
      }
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'main'){
        return mainPointer38(p, mkTake(e));
      }
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'prep'){
        return prepPointer38(p, mkTake(e));
      }
    }catch(err){ drawErr('pointer', err); }
    if(typeof window.__p38OrigPre === 'function') return window.__p38OrigPre.apply(this, arguments);
    return false;
  }
  try{
    if(typeof window.__v4635PointerPre === 'function'){
      window.__p38OrigPre = window.__v4635PointerPre;
      window.__v4635PointerPre = v4638PointerPre;
    }
  }catch(e){ drawErr('hookPointer', e); }

  /* ==========================================================================
   * P1-2 构筑全程可见
   *  - 底部 HUD：武器进化角标 x/6；第二排被动/制度/命运卡角标（可点按/悬停看效果）
   *  - 暂停页：完整构筑（武器/被动/制度/命运卡/流派/数值来源/最接近进化差距）
   *  - 升级选卡：卡面关系标签（新武器/升级现有/接近进化差X级/流派），过滤满级与冲突选项
   * ========================================================================== */
  var HUD38 = { items:[], dock:null, row:null, tip:null, pauseInfo:null };
  var PAUSE38 = { info:null, drawn:false };
  var P_SHORT38 = { dmg:'破防', cd:'急急', spd:'溜腿', mag:'囤货', hp:'命硬', crit:'红温', area:'格局', dur:'没完', auto:'自动', heal:'回血' };
  var F_SHORT38 = { salary:'工资', slipper:'拖精', moyu:'摸鱼', monitor:'监控', programmer:'程序', yearEnd:'年终', crazy:'加班', license:'许可证' };
  var R_SHORT38 = { overtime:'996', flexible:'弹性', lastplace:'末位', wfh:'居家', kpi:'KPI' };

  function tw38(txt, fs, weight){
    try{ ctx.save(); ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT; var v = ctx.measureText(String(txt == null ? '' : txt)).width; ctx.restore(); return v; }catch(e){ return String(txt || '').length * fs; }
  }
  function wrap38Arr(txt, maxW, fs, weight){
    var str = String(txt == null ? '' : txt), out = [], cur = '';
    try{
      ctx.save(); ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      for(var i = 0; i < str.length; i++){
        var ch = str[i];
        if(ch === '\n'){ out.push(cur); cur = ''; continue; }
        if(cur && ctx.measureText(cur + ch).width > maxW){ out.push(cur); cur = ch; }
        else cur += ch;
      }
      if(cur || !out.length) out.push(cur);
      ctx.restore();
    }catch(e){ out = [str]; }
    return out;
  }
  function passiveShort38(id){ return P_SHORT38[id] || passiveName38(id).slice(0, 2); }
  function ruleShortChip38(rule){
    if(!rule) return '';
    return R_SHORT38[rule.id] || ruleShort38(rule.id).replace(/\s+/g, '').slice(0, 4);
  }
  function ruleOfG38(){
    try{
      if(G.rule && G.rule.name){
        var r = G.rule;
        return { id:r.id || G.cardRuleId || '', name:String(r.name), glyph:r.glyph || '制', color:r.color || '#FFD23F', gain:r.gain || [], cost:r.cost || [], desc:r.desc || '' };
      }
      if(G.v45 && G.v45.rule && G.v45.rule.name){
        var r2 = G.v45.rule;
        return { id:r2.id || '', name:String(r2.name), glyph:r2.glyph || '制', color:r2.color || '#FFD23F', gain:r2.gain || [], cost:r2.cost || [], desc:r2.desc || '' };
      }
      if(G.cardRuleId && typeof RULES !== 'undefined' && RULES[G.cardRuleId]){
        var r3 = RULES[G.cardRuleId];
        return { id:r3.id, name:String(r3.name), glyph:r3.glyph || '制', color:r3.color || '#FFD23F', gain:r3.gain || [], cost:r3.cost || [], desc:r3.desc || '' };
      }
    }catch(e){}
    return null;
  }
  function fatesOfG38(){
    var out = [];
    try{
      var s = (typeof v46State === 'function') ? v46State() : (G && G.v46);
      var fo = [];
      if(s && Array.isArray(s.fateOrder)) fo = s.fateOrder.slice();
      else if(G && G.v46 && G.v46.classic && Array.isArray(G.v46.classic.fateOrder)) fo = G.v46.classic.fateOrder.slice();
      for(var i = 0; i < fo.length; i++){
        var f = (typeof V46_FATE_MAP !== 'undefined' && V46_FATE_MAP) ? V46_FATE_MAP[fo[i]] : null;
        if(f) out.push(f);
      }
    }catch(e){}
    return out;
  }
  function buildsOfG38(){
    var out = [];
    try{
      var s = (typeof v46State === 'function') ? v46State() : null;
      if(s && s.build && typeof V46_BUILD_IDS !== 'undefined'){
        for(var i = 0; i < V46_BUILD_IDS.length; i++){
          var id = V46_BUILD_IDS[i], def = V46_BUILDS[id];
          if(def && (s.build[id] || 0) > 0) out.push({ id:id, name:def.name || id, lv:s.build[id], max:def.max || 5, color:def.color || '#FFD23F', glyph:def.glyph || '流' });
        }
      }
    }catch(e){}
    return out;
  }
  function closestEvo38(m){
    var best = null, ws = (m && m.weapons) || [];
    for(var i = 0; i < ws.length; i++){
      var w = ws[i]; if(w.evolved || !w.ev) continue;
      if(!best || w.gap < best.gap || (w.gap === best.gap && w.lvl > best.lvl)) best = w;
    }
    return best;
  }
  function evoGapText38(w){
    if(!w || !w.ev) return '';
    if(w.evolved) return '已进化';
    if(w.gap <= 0) return '条件已齐，可进化';
    return '还差 ' + Math.max(0, w.gapW) + ' 级 + 被动还差 ' + Math.max(0, w.gapP) + ' 级';
  }
  function evoLine38(w){
    if(!w) return '';
    if(w.evolved) return w.rawName + ' 已进化 → ' + w.evoName + '（Lv ' + w.lvl + '/12）✓';
    if(w.gap <= 0) return w.rawName + ' Lv' + w.lvl + '/' + w.maxLvl + ' · ' + w.needTxt + ' ' + w.pLv + '/' + w.needP + ' → ' + w.evoName + '（可进化 ✓）';
    return w.rawName + ' Lv' + w.lvl + '/' + w.maxLvl + ' · ' + w.needTxt + ' ' + w.pLv + '/' + w.needP + ' → ' + w.evoName + '（还差：' + evoGapText38(w) + '）';
  }
  function styleName38(m){
    if(m.builds && m.builds.length){
      return m.builds.map(function(b){ return b.name + (b.lv > 1 ? (' Lv' + b.lv) : ''); }).join(' + ');
    }
    if(m.closest) return '自由混搭 · 主修「' + m.closest.evoName + '」方向';
    if(m.rule) return '自由混搭 · ' + m.rule.name;
    return '自由混搭';
  }
  function statSources38(p, rule, fates){
    var lines = [], rm = (typeof G !== 'undefined' && G && G.ruleMods) || {};
    var atk = [];
    if(rm.atkSpd && Math.abs(rm.atkSpd - 1) > 0.001) atk.push((rule ? rule.name : '制度') + ' 攻速 +' + Math.round((rm.atkSpd - 1) * 100) + '%');
    var cdN = Number(p.passives && p.passives.cd) || 0;
    if(cdN > 0) atk.push('急急急 Lv' + cdN + ' 冷却 -' + Math.round((1 - Math.max(0.55, 1 - 0.08 * cdN)) * 100) + '%');
    if(G && G.buffT > 0) atk.push('咖啡机临时攻速 +40%');
    lines.push({ k:'攻速', v: atk.length ? atk.join(' · ') : '基础攻速（无额外加成）' });
    var spd = [];
    var spN = Number(p.passives && p.passives.spd) || 0;
    if(spN > 0) spd.push('腿脚利索 Lv' + spN + ' 移速 +' + (spN * 10) + '%');
    if(rm.spdMul && Math.abs(rm.spdMul - 1) > 0.001) spd.push((rule ? rule.name : '制度') + ' 移速 ' + (rm.spdMul > 1 ? '+' : '') + Math.round((rm.spdMul - 1) * 100) + '%');
    if(fates && fates.length){
      for(var f = 0; f < fates.length; f++){
        if(fates[f].id === 'slipper') spd.push('拖鞋成精 移速 -12%');
        if(fates[f].id === 'moyu') spd.push('全员摸鱼 怪物移速 -12%');
      }
    }
    var actual = Math.round((Number(p.speed) || 240) * (Number(p.speedMul) || 1));
    lines.push({ k:'移速', v:(spd.length ? spd.join(' · ') + ' · ' : '') + '当前 ' + actual + ' px/s' });
    var dmgS = [];
    if(rm.dmgTakenMul && Math.abs(rm.dmgTakenMul - 1) > 0.001) dmgS.push((rule ? rule.name : '制度') + ' 受到伤害 ' + (rm.dmgTakenMul > 1 ? '+' : '') + Math.round((rm.dmgTakenMul - 1) * 100) + '%');
    if(fates && fates.length){ for(var g = 0; g < fates.length; g++){ if(fates[g].id === 'monitor') dmgS.push('主管监控 监控区内受伤 +20%'); } }
    if(G && G.retention && G.retention.newbie && (G.t || 0) < (G.retention.graceUntil || 20)) dmgS.push('新手保护 受伤 -25%');
    if(G && G.v45){
      if(G.v45.modifier === 'glassCannon') dmgS.push('玻璃大炮 受伤 +15%');
      if(G.v45.modifier === 'ironSkin') dmgS.push('铁皮 受伤 -15%');
    }
    lines.push({ k:'受伤', v: dmgS.length ? dmgS.join(' · ') : '无额外受伤修正' });
    return lines;
  }
  function buildModel38(){
    if(typeof G === 'undefined' || !G || !G.player) return null;
    var p = G.player, needPBase = (typeof BALANCE !== 'undefined' && BALANCE.evoPassiveLv) ? BALANCE.evoPassiveLv : 2;
    var weapons = [], list = Array.isArray(p.weapons) ? p.weapons : [];
    for(var i = 0; i < list.length; i++){
      var w = list[i]; if(!w || !w.id) continue;
      var def = (typeof WEAPONS !== 'undefined' && WEAPONS[w.id]) ? WEAPONS[w.id] : {};
      var ev = (typeof EVO !== 'undefined' && EVO[w.id]) ? EVO[w.id] : null;
      var lvl = Math.max(1, Number(w.lvl) || 1), cap = def.maxLvl || 6;
      var pLv = ev ? Math.min(needPBase, Number(p.passives && p.passives[ev.need]) || 0) : 0;
      var evolved = !!w.evolved;
      weapons.push({
        id:w.id, def:def, ev:ev, rawName:def.name || w.id, name:(evolved && ev) ? ev.name : (def.name || w.id),
        glyph:def.glyph || String(def.name || w.id).slice(0, 1), color:def.color || '#FFD23F',
        lvl:lvl, maxLvl:cap, evolved:evolved, short:weaponShort38(w.id),
        needP:needPBase, pLv:pLv, needTxt:ev ? ev.needTxt : '', evoName:ev ? ev.name : '', evoDesc:ev ? ev.desc : '',
        gapW: evolved ? 0 : Math.max(0, cap - lvl), gapP: evolved ? 0 : Math.max(0, needPBase - pLv),
        gap: evolved ? 0 : (Math.max(0, cap - lvl) + Math.max(0, needPBase - pLv))
      });
    }
    var passives = [], plist = (typeof PASSIVES !== 'undefined') ? PASSIVES : [];
    for(var j = 0; j < plist.length; j++){
      var ps = plist[j], n = Number(p.passives && p.passives[ps.id]) || 0;
      if(n <= 0) continue;
      var mw = null;
      for(var k = 0; k < weapons.length; k++){
        var ww = weapons[k];
        if(ww.ev && ww.ev.need === ps.id && !ww.evolved){ mw = ww; break; }
      }
      passives.push({ id:ps.id, name:ps.name, glyph:ps.glyph || String(ps.name || '?').slice(0, 1), color:ps.color || '#4D96FF', desc:ps.desc || '', n:n, max:ps.max || 0, short:passiveShort38(ps.id), mateWeaponId:mw ? mw.id : '', mateP:mw ? mw.pLv : 0, needP:needPBase });
    }
    var rule = ruleOfG38(), fates = fatesOfG38(), builds = buildsOfG38();
    var m = { weapons:weapons, passives:passives, rule:rule, fates:fates, builds:builds, needP:needPBase };
    m.sources = statSources38(p, rule, fates);
    m.style = styleName38(m);
    m.closest = closestEvo38(m);
    m.evoCount = weapons.filter(function(x){ return x.evolved; }).length;
    return m;
  }
  function buildSummary38(m){ return '武器 ' + m.weapons.length + '/4 · 已进化 ' + m.evoCount + ' · 被动 ' + m.passives.length + ' 种'; }

  /* ---------- 战斗底部构筑角标：被动正式第二排（图标/简称/层数/x/2）；制度/命运卡独立角标排 ---------- */
  function hudRowModel38(m, model){
    var mob = !!m.mob, sk = null;
    try{ sk = (typeof skillBtnRect === 'function') ? skillBtnRect() : null; }catch(e){}
    var lb = 8, rb = W - 8;
    if(mob && sk && typeof sk.cx === 'number'){
      rb = sk.cx - sk.r - 10;
      var fixed = false; try{ fixed = (typeof getSet === 'function') && getSet().joyMode === 'fixed'; }catch(e){}
      lb = fixed ? Math.min(130, W * 0.34) : 8;
    }
    var maxW = Math.max(90, rb - lb);
    var fs = mob ? 8.8 : 10.0, iconS = mob ? 14 : 16, badgeFs = mob ? 7.8 : 8.0, h = 26, gap = mob ? 3 : 4, padL = 2, padR = mob ? 4 : 5;
    function badgeWOf(it){ return it.badge ? Math.max(14, Math.ceil(tw38(it.badge, badgeFs, 900))) : 0; }
    function itemW(it){
      var w = padL + iconS + 3 + Math.ceil(tw38(it.label, fs, 800)) + padR;
      if(it.badge) w += 4 + badgeWOf(it);
      return Math.round(w);
    }
    var passItems = [], allPass = model.passives || [];
    for(var i = 0; i < allPass.length; i++){
      var ps = allPass[i];
      var plabel = mob ? ((String(ps.short || ps.name || '?').slice(0, 1)) + '×' + ps.n) : (ps.short + '×' + ps.n);
      var it = { type:'passive', id:ps.id, glyph:ps.glyph, color:ps.color, label:plabel, badge:(Math.min(ps.n, ps.needP || 2) + '/' + (ps.needP || 2)) };
      it.w = itemW(it); it.h = h; passItems.push(it);
    }
    var badgeItems = [];
    if(model.rule){
      var ri = { type:'rule', id:model.rule.id || 'rule', glyph:model.rule.glyph || '制', color:model.rule.color, label:ruleShortChip38(model.rule), badge:'' };
      ri.w = itemW(ri); ri.h = h; badgeItems.push(ri);
    }
    for(var f = 0; f < model.fates.length && f < 3; f++){
      var ft = model.fates[f];
      var fi = { type:'fate', id:ft.id, glyph:ft.glyph || '运', color:ft.color || '#FFD23F', label:F_SHORT38[ft.id] || String(ft.name || '').slice(0, 2), badge:'' };
      fi.w = itemW(fi); fi.h = h; badgeItems.push(fi);
    }
    function sumW(arr){ var s = 0; for(var q = 0; q < arr.length; q++) s += arr[q].w; return s; }
    function fitRow(cand, reserveMore){
      var vis = cand.slice(), hid = 0;
      function tw2(arr, more){ return sumW(arr) + gap * Math.max(0, arr.length + (more ? 1 : 0) - 1) + (more ? 26 : 0); }
      while(vis.length > 0 && tw2(vis, reserveMore) > maxW){ vis.pop(); hid++; }
      return { vis:vis, hid:hid, w:tw2(vis, reserveMore) };
    }
    var bf = fitRow(badgeItems, false);
    var pf = fitRow(passItems, false);
    var totalHidden = pf.hid + bf.hid;
    var passMore = totalHidden > 0;
    if(passMore){
      pf = fitRow(passItems, true);
      totalHidden = pf.hid + bf.hid;
      passMore = totalHidden > 0;
    }
    var cx = m.x + m.w / 2;
    function placeRow(vis, w, y, moreItem){
      var arr = vis.slice(); if(moreItem) arr.push(moreItem);
      var n = arr.length, ww = w + (moreItem ? 0 : 0);
      var x0 = clamp(Math.round(cx - ww / 2), lb, Math.max(lb, rb - ww));
      var x = x0;
      for(var a = 0; a < arr.length; a++){ var o = arr[a]; o.rect = { x:x, y:y, w:o.w, h:h }; x += o.w + gap; }
      return { items:arr, x:x0, y:y, w:ww, h:h };
    }
    var passY = m.y - 30, badgeY = m.y - 60;
    var mi = passMore ? { type:'more', id:'more', label:'+' + totalHidden, more:true, w:26, h:h, color:'#9FC3E8' } : null;
    var passRow = placeRow(pf.vis, pf.w, passY, mi);
    var badgeRow = badgeItems.length ? placeRow(bf.vis, bf.w, badgeY, null) : { items:[], x:cx, y:badgeY, w:0, h:h };
    var items = passRow.items.concat(badgeRow.items);
    return { items:items, passRow:passRow, badgeRow:badgeRow, x:passRow.x, y:passRow.y, w:passRow.w, h:h, lb:lb, rb:rb, maxW:maxW, hidden:totalHidden, fs:fs, iconS:iconS, badgeFs:badgeFs, padL:padL, padR:padR, topY:badgeRow.items.length ? badgeRow.y : passRow.y };
  }
  function hudTipContent38(sel, model){
    var t = sel.type, id = sel.id;
    if(t === 'passive'){
      var ps = null; for(var i = 0; i < model.passives.length; i++) if(model.passives[i].id === id) ps = model.passives[i];
      if(!ps) return null;
      var lines = [ps.desc || '被动强化'];
      if(ps.max && ps.max < 90) lines.push('当前 Lv' + ps.n + ' / 上限 Lv' + ps.max);
      if(ps.mateWeaponId){
        var mw = null; for(var j = 0; j < model.weapons.length; j++) if(model.weapons[j].id === ps.mateWeaponId) mw = model.weapons[j];
        if(mw) lines.push('进化「' + mw.evoName + '」：' + ps.name + ' ' + ps.mateP + '/' + ps.needP + ' · ' + evoGapText38(mw));
      }
      return { title:ps.name + ' · Lv' + ps.n, color:ps.color, lines:lines };
    }
    if(t === 'rule'){
      if(!model.rule) return null;
      var r = model.rule, l = [];
      if(r.gain && r.gain.length) l.push('增益：' + r.gain.join('、'));
      if(r.cost && r.cost.length) l.push('代价：' + r.cost.join('、'));
      if(r.desc) l.push(r.desc);
      return { title:r.name + ' · 公司制度', color:r.color, lines:l };
    }
    if(t === 'fate'){
      var f = null; for(var k = 0; k < model.fates.length; k++) if(model.fates[k].id === id) f = model.fates[k];
      if(!f) return null;
      return { title:f.name + ' · 命运卡', color:f.color || '#FFD23F', lines:['增益：' + f.buff, '代价：' + f.debuff] };
    }
    if(t === 'more' || t === 'builds'){
      var l2 = [];
      l2.push('当前流派：' + model.style);
      l2.push('武器：' + (model.weapons.length ? model.weapons.map(function(w){ return (w.evolved ? w.name : w.rawName) + ' Lv' + w.lvl + (w.evolved ? '（已进化）' : ''); }).join('、') : '本局未获得'));
      l2.push('被动：' + (model.passives.length ? model.passives.map(function(ps2){ return ps2.name + '×' + ps2.n; }).join('、') : '本局未获得'));
      l2.push('公司制度：' + (model.rule ? model.rule.name : '本局未获得'));
      l2.push('命运卡：' + (model.fates.length ? model.fates.map(function(x){ return x.name; }).join('、') : '本局未获得'));
      if(model.closest) l2.push('最接近进化：' + evoLine38(model.closest));
      for(var s = 0; s < model.sources.length; s++) l2.push(model.sources[s].k + '：' + model.sources[s].v);
      return { title:'本局完整构筑', color:'#FFD66B', lines:l2 };
    }
    return null;
  }
  function drawHudTip38(sel, row, model, m){
    var c = hudTipContent38(sel, model); if(!c) return;
    var tw = Math.min(W - 20, 336), pad = 10, fs = 10.4, lh = 14.6;
    var wrapped = [];
    for(var i = 0; i < c.lines.length; i++){
      if(!c.lines[i]) continue;
      var arr = wrap38Arr(c.lines[i], tw - pad * 2, fs, 700);
      for(var j = 0; j < arr.length; j++) wrapped.push(arr[j]);
    }
    var tipH = 26 + wrapped.length * lh + 8;
    var pr = null; try{ pr = (window.v4613Debug && window.v4613Debug.pendingChip) ? window.v4613Debug.pendingChip().rect : null; }catch(e){}
    var topY = (typeof HUD38.topY === 'number') ? HUD38.topY : (m.y - 30);
    var ty = topY - tipH - 8;
    if(pr && ty < pr.y && ty + tipH > pr.y - 6) ty = pr.y - tipH - 6;
    if(ty < 90) ty = 90;
    if(ty + tipH > H - 8) ty = Math.max(8, H - 8 - tipH);
    var tx = clamp(Math.round(W / 2 - tw / 2), 8, Math.max(8, W - tw - 8));
    pFill(tx, ty, tw, tipH, 12, 'rgba(9,20,38,0.97)', c.color || '#FFD66B', 1.6);
    pText(c.title, tx + pad, ty + 15, 11.6, c.color || '#FFD66B', tw - pad * 2 - 92, 'left', 900);
    pText('点按查看 · 3.6秒收起', tx + tw - pad, ty + 15, 8.4, 'rgba(190,220,245,0.66)', 88, 'right', 700);
    for(var k = 0; k < wrapped.length; k++) pText(wrapped[k], tx + pad, ty + 29 + k * lh, fs, 'rgba(238,247,255,0.94)', tw - pad * 2, 'left', 700);
  }
  function drawHudDock38(m, model, opts){
    opts = opts || {};
    var p = G.player, ws = p.weapons || [];
    for(var i = 0; i < 4; i++){
      var w = ws[i]; if(!w || !w.id) continue;
      var a = m.x + m.pad + i * (m.sw + m.gap), b = m.y + m.pad, s = m.sw;
      var cap = (WEAPONS[w.id] && WEAPONS[w.id].maxLvl) || 6, lvl = w.lvl || 1, evo = !!w.evolved;
      var txt = evo ? '★' : (lvl + '/' + cap);
      var bw = evo ? 15 : (s >= 36 ? 22 : 19), bh = 11;
      var bx = a + s - bw - 1.5, by = b + 1.5;
      pFill(bx, by, bw, bh, 5, evo || lvl >= cap ? 'rgba(255,203,71,0.97)' : 'rgba(6,16,34,0.90)', evo || lvl >= cap ? 'rgba(255,245,196,0.95)' : 'rgba(120,170,214,0.62)', 0.8);
      pText(txt, bx + bw / 2, by + bh / 2 + 0.4, evo ? 8.6 : 8.0, evo || lvl >= cap ? '#2B1A00' : '#C9EBFF', bw - 1, 'center', 900);
    }
    var row = hudRowModel38(m, model);
    HUD38.dock = m; HUD38.row = row; HUD38.items = row.items; HUD38.rows = { passives:row.passRow, badges:row.badgeRow }; HUD38.topY = row.topY;
    var drawItems = opts.passOnly ? row.passRow.items : row.items;
    if(!drawItems.length) return;
    var hovId = '';
    if(!opts.readonly && !isMobile38()){ for(var h = 0; h < row.items.length; h++){ if(hitRect(row.items[h].rect, mouse)){ hovId = row.items[h].type + ':' + row.items[h].id; break; } } }
    var active = (!opts.readonly && HUD38.tip && nowMs() < HUD38.tip.until) ? (HUD38.tip.type + ':' + HUD38.tip.id) : '';
    for(var k = 0; k < drawItems.length; k++){
      var it = drawItems[k], r = it.rect, on = (hovId === it.type + ':' + it.id) || (active === it.type + ':' + it.id);
      var col = it.color || '#7FB6FF';
      pFill(r.x, r.y, r.w, r.h, 8, on ? 'rgba(29,52,84,0.97)' : 'rgba(8,19,38,0.88)', on ? col : 'rgba(110,150,196,0.55)', on ? 1.5 : 1);
      if(it.type !== 'more'){
        var isz = row.iconS || 15, ix = r.x + (row.padL || 2), iy = r.y + (r.h - isz) / 2;
        pFill(ix, iy, isz, isz, 4, col, null, 0);
        pText(String(it.glyph || '?').slice(0, 2), ix + isz / 2, iy + isz / 2 + 0.4, String(it.glyph || '').length > 1 ? 7.2 : 9.6, '#0A1728', isz - 1, 'center', 900);
        var tx = ix + isz + 3;
        var bud = it.badge ? Math.max(14, Math.ceil(tw38(it.badge, (row.badgeFs || 8.0), 900))) : 0;
        pText(it.label, tx, r.y + r.h / 2 + 0.4, row.fs || 9.2, '#ECF7FF', r.w - (tx - r.x) - (it.badge ? (bud + 5) : (row.padR || 4)), 'left', 800);
        if(it.badge) pText(it.badge, r.x + r.w - (row.padR || 4), r.y + r.h / 2 + 0.4, row.badgeFs || 8.0, '#FFD66B', bud, 'right', 900);
      } else {
        pText(it.label, r.x + r.w / 2, r.y + r.h / 2 + 0.4, 9.0, '#B8D9FA', r.w - 2, 'center', 900);
      }
    }
    if(opts.readonly) return;
    var show = null;
    if(active && HUD38.tip){ show = HUD38.tip; }
    else if(hovId){ for(var q = 0; q < row.items.length; q++){ if(hovId === row.items[q].type + ':' + row.items[q].id){ show = row.items[q]; break; } } }
    if(show){ drawHudTip38(show, row, model, m); }
  }
  /* V4.6.40：选卡屏底部也显示武器栏 + 被动第二排（每项带 x/2），与战斗 HUD 对齐 */
  function drawLevelUpHud38(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'levelup') return;
      if(typeof G === 'undefined' || !G || !G.player || !G.v46 || G.v45) return;
      if(typeof window.v4613Debug !== 'object' || !window.v4613Debug) return;
      try{ if(window.v4613Debug.simpleMode && window.v4613Debug.simpleMode()) return; }catch(e){}
      var m = null; try{ m = window.v4613Debug.weaponMetrics(); }catch(e){}
      if(!m) return;
      var model = buildModel38(); if(!model) return;
      var rs = null; try{ rs = (typeof v4636CardRects === 'function') ? v4636CardRects() : null; }catch(e){}
      var maxBottom = 0;
      if(rs && rs.length){ for(var i = 0; i < rs.length; i++){ if(rs[i]) maxBottom = Math.max(maxBottom, rs[i].y + rs[i].h); } }
      if(maxBottom > (m.y - 30) - 6) return;
      ctx.save();
      try{ if(typeof loadout22 === 'function') loadout22(m, G.player); }catch(e){}
      try{ drawHudDock38(m, model, { passOnly:true, readonly:true }); }catch(e){ drawErr('drawLevelUpHud', e); }
      ctx.restore();
    }catch(e){ drawErr('drawLevelUpHud', e); }
  }
  function v4638BattleOverlayDraw(){
    if(typeof G === 'undefined' || !G || !G.player || !G.v46 || G.v45) return;
    if(typeof window.v4613Debug !== 'object' || !window.v4613Debug) return;
    try{ if(window.v4613Debug.simpleMode && window.v4613Debug.simpleMode()) return; }catch(e){}
    if(typeof v46GetActiveModal === 'function' && v46GetActiveModal()) return;
    if(G.v46 && (G.v46.modal || G.v46.paused)) return;
    var m = null; try{ m = window.v4613Debug.weaponMetrics(); }catch(e){}
    if(!m) return;
    var model = buildModel38(); if(!model) return;
    ctx.save();
    try{ drawHudDock38(m, model); }catch(e){ drawErr('drawHudDock', e); }
    ctx.restore();
  }

  /* ---------- 暂停页完整构筑 ---------- */
  function pauseWide38(){ return (W >= 760 && W >= H * 1.15) || (W >= 700 && H < 540); }
  function pauseRects38(){
    var wide = pauseWide38(), pw, ph;
    if(wide){ pw = Math.round(Math.min(900, W - 44)); ph = Math.round(H < 540 ? H - 16 : Math.min(620, H - 36)); }
    else { pw = Math.round(Math.min(432, W - 16)); ph = Math.round(Math.min(648, H - 18)); }
    var px = Math.round(W / 2 - pw / 2), py = Math.round(H / 2 - ph / 2);
    var compactH = ph < 520;
    var padX = wide ? 22 : 14;
    var bw = wide ? Math.min(310, Math.round(pw * 0.36)) : Math.min(320, pw - 36);
    var bx = wide ? px + padX : Math.round(W / 2 - bw / 2);
    var bh = compactH ? 34 : (isMobile38() ? 40 : 42), gap = compactH ? 5 : 6;
    var autoH = compactH ? 26 : (isMobile38() ? 30 : 34);
    var bottomPad = compactH ? 10 : 14;
    var yAuto = py + ph - bottomPad - autoH;
    var yExit = yAuto - 5 - bh;
    var yRestart = yExit - gap - bh;
    var yResume = yRestart - gap - bh;
    return { wide:wide, compactH:compactH, padX:padX, leftW:bw, panel:{ x:px, y:py, w:pw, h:ph },
      resume:{ x:bx, y:yResume, w:bw, h:bh }, restart:{ x:bx, y:yRestart, w:bw, h:bh }, exit:{ x:bx, y:yExit, w:bw, h:bh },
      autoCard:{ x:bx, y:yAuto, w:(bw - 6) / 2, h:autoH }, sound:{ x:bx + (bw + 6) / 2, y:yAuto, w:(bw - 6) / 2, h:autoH },
      modalW:Math.min(340, pw - 24),
      confirmYes:{ x:W / 2 + 8, y:py + ph / 2 + 26, w:Math.min(132, pw / 2 - 24), h:40 },
      confirmNo:{ x:W / 2 - 8 - Math.min(132, pw / 2 - 24), y:py + ph / 2 + 26, w:Math.min(132, pw / 2 - 24), h:40 } };
  }
  function drawMug38(x, y, k){
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.16);
    box21(6, -8, 16, 16, 6, foam21, ink21); box21(9, -4, 9, 7, 2, ink21);
    box21(-14, -12, 28, 29, 7, '#FF9060', ink21, 2.3);
    box21(-15, -13, 30, 8, 4, foam21, ink21); box21(-10, -11, 20, 4, 2, '#743D27');
    txt21('Z', 0, 5, 14, ink21, 15);
    for(var i = -1; i < 2; i++) box21(i * 7 - 1, -24 - 3 * Math.cos(i * 3 + performance.now() * 0.003), 2, 7, 1, foam21);
    ctx.restore();
  }
  function drawPauseInfo38(m, x, y, w, h, compact){
    pFill(x, y, w, h, 12, 'rgba(10,25,46,0.72)', 'rgba(86,130,180,0.42)', 1.2);
    var pad = 10, cy = y + (compact ? 11 : 14);
    pText('当前流派', x + pad, cy, compact ? 8.6 : 9.6, '#8FE8D0', w - pad * 2, 'left', 900);
    cy += compact ? 12 : 15;
    var styleFs = compact ? 11.0 : 13.2, styleLh = compact ? 13 : 17;
    var styleLines = wrap38Arr(m.style, w - pad * 2 - 2, styleFs, 900);
    var maxStyle = compact ? 1 : 2;
    for(var i = 0; i < styleLines.length && i < maxStyle; i++){
      pText(styleLines[i], x + pad, cy, styleFs, '#FFE08A', w - pad * 2, 'left', 900);
      cy += styleLh;
    }
    cy += compact ? 2 : 6;
    var rows = [];
    if(m.closest){
      var cl = m.closest;
      rows.push({ k:'进化', v:cl.rawName + ' Lv' + cl.lvl + '/' + cl.maxLvl + ' + ' + cl.needTxt + ' ' + cl.pLv + '/' + cl.needP + ' → ' + cl.evoName + '（' + evoGapText38(cl) + '）' });
    } else {
      rows.push({ k:'进化', v:m.weapons.length ? '全部武器已进化 ✓' : '本局未获得武器' });
    }
    rows = rows.concat(m.sources || []);
    var avail = y + h - 7 - cy;
    var fs = compact ? 9.0 : 10.5, lh = compact ? 11.8 : 14.4;
    function plan(fsTmp, lhTmp){
      var items = [], total = 0;
      for(var s = 0; s < rows.length; s++){
        var kw = tw38(rows[s].k, fsTmp, 900) + 10;
        var vw = Math.max(40, w - pad * 2 - kw - 6);
        var arr = wrap38Arr(rows[s].v, vw, fsTmp, 700);
        items.push({ k:rows[s].k, kw:kw, lines:arr });
        total += Math.max(1, arr.length) * lhTmp + (compact ? 2 : 4);
      }
      return { items:items, total:total };
    }
    var pl = plan(fs, lh);
    while(pl.total > avail && fs > 7.6){ fs -= 0.5; lh = fs * 1.32; pl = plan(fs, lh); }
    for(var s = 0; s < pl.items.length; s++){
      var it = pl.items[s];
      if(cy > y + h - 6) break;
      pFill(x + pad, cy - lh * 0.5 - 1, it.kw, lh + 2, 5, 'rgba(255,210,63,0.16)', 'rgba(255,210,63,0.42)', 0.8);
      pText(it.k, x + pad + it.kw / 2, cy, fs - 0.4, '#FFD66B', it.kw - 2, 'center', 900);
      for(var li = 0; li < it.lines.length; li++){
        if(cy > y + h - 6) break;
        pText(it.lines[li], x + pad + it.kw + 6, cy, fs, '#D7E8FA', w - pad * 2 - it.kw - 8, 'left', 700);
        cy += lh;
      }
      cy += compact ? 2 : 4;
    }
  }
  function drawPauseWeaponCards38(m, x, cy, w, compact){
    var cg = 6, cw4 = (w - cg * 3) / 4, cardH = compact ? 44 : 58;
    for(var wi = 0; wi < 4; wi++){
      var wx = x + wi * (cw4 + cg), ww = m.weapons[wi];
      if(!ww){
        pFill(wx, cy, cw4, cardH, 9, 'rgba(11,26,46,0.6)', 'rgba(90,125,165,0.35)', 1);
        pText('空槽位', wx + cw4 / 2, cy + cardH / 2, compact ? 9 : 10, 'rgba(140,170,200,0.5)', cw4 - 8, 'center', 700);
        continue;
      }
      pFill(wx, cy, cw4, cardH, 9, 'rgba(16,38,64,0.94)', ww.evolved ? '#FFD23F' : ww.color, ww.evolved ? 1.6 : 1.1);
      var gs = compact ? 22 : 28, gx = wx + 6 + gs / 2, gy = cy + cardH / 2;
      pFill(wx + 6, cy + (cardH - gs) / 2, gs, gs, 7, ww.color, null, 0);
      pText(ww.glyph, gx, gy + 0.5, gs * 0.5, '#0A1728', gs - 2, 'center', 900);
      var tx0 = wx + 6 + gs + 5, twW = cw4 - (6 + gs + 5) - 5;
      pText(compact ? ww.short : ww.rawName, tx0, cy + (compact ? 11 : 14), compact ? 10.0 : 11.2, '#F2F9FF', twW, 'left', 900);
      var sub = ww.evolved ? (compact ? ('★Lv' + ww.lvl) : ('已进化 · Lv' + ww.lvl)) : ('Lv ' + ww.lvl + ' / ' + ww.maxLvl);
      pText(sub, tx0, cy + (compact ? 25 : 32), compact ? 8.8 : 10.2, ww.evolved || ww.lvl >= ww.maxLvl ? '#FFD66B' : '#BFE0FF', twW, 'left', 800);
      if(!compact) pText(ww.evolved ? ('★ ' + ww.evoName) : ('→ ' + ww.evoName), tx0, cy + 47, 8.6, ww.evolved ? '#FFE08A' : 'rgba(158,234,208,0.85)', twW, 'left', 700);
    }
    return cardH;
  }
  function drawPauseChips38(m, x, cy, w, compact){
    var chips = [];
    if(m.rule) chips.push({ icon:m.rule.glyph || '制', color:m.rule.color || '#FFD23F', text:'制度·' + m.rule.name });
    for(var i = 0; i < m.fates.length; i++) chips.push({ icon:m.fates[i].glyph || '运', color:m.fates[i].color || '#FFD23F', text:'命运卡·' + m.fates[i].name });
    if(!chips.length){
      pText('公司制度 / 命运卡：本局未获得', x, cy + 9, compact ? 9 : 10.2, 'rgba(170,195,220,0.72)', w, 'left', 700);
      return 22;
    }
    var chipH = compact ? 19 : 21, chipFs = compact ? 9.0 : 10.0, cgap = 5, cx = x, rowCy = cy;
    for(var c = 0; c < chips.length; c++){
      var ch = chips[c], tw0 = tw38(ch.text, chipFs, 800), cw = Math.min(w, Math.round(22 + tw0 + 10));
      if(cx > x && cx + cw > x + w){ cx = x; rowCy += chipH + 4; }
      pFill(cx, rowCy, cw, chipH, chipH / 2, 'rgba(18,38,64,0.92)', ch.color, 1.1);
      pFill(cx + 3, rowCy + 3, chipH - 6, chipH - 6, 4, ch.color, null, 0);
      pText(String(ch.icon).slice(0, 2), cx + 3 + (chipH - 6) / 2, rowCy + chipH / 2 + 0.4, String(ch.icon).length > 1 ? 6.6 : 8.8, '#0A1728', chipH - 8, 'center', 900);
      pText(ch.text, cx + chipH + 3, rowCy + chipH / 2 + 0.4, chipFs, '#ECF7FF', cw - chipH - 6, 'left', 800);
      cx += cw + cgap;
    }
    return (rowCy - cy) + chipH;
  }
  function drawPausePassives38(m, x, cy, w, bottomY, compact){
    var perRow = w >= 420 ? 4 : 3, pg = 5, pw0 = (w - pg * (perRow - 1)) / perRow, ph0 = compact ? 20 : 24;
    for(var pi = 0; pi < m.passives.length; pi++){
      var pp = m.passives[pi], row = Math.floor(pi / perRow), col = pi % perRow;
      var px0 = x + col * (pw0 + pg), py0 = cy + row * (ph0 + 4);
      if(py0 + ph0 > bottomY) break;
      pFill(px0, py0, pw0, ph0, 7, 'rgba(14,34,58,0.9)', 'rgba(110,150,196,0.5)', 1);
      var ig = compact ? 14 : 17, ix0 = px0 + 3, iy0 = py0 + (ph0 - ig) / 2;
      pFill(ix0, iy0, ig, ig, 4, pp.color, null, 0);
      pText(pp.glyph, ix0 + ig / 2, iy0 + ig / 2 + 0.4, compact ? 8.4 : 9.8, '#0A1728', ig - 1, 'center', 900);
      var badgeW = pp.mateWeaponId ? (compact ? 20 : 24) : 0;
      pText(pp.short + '×' + pp.n, ix0 + ig + 3, py0 + ph0 / 2 + 0.4, compact ? 8.8 : 10.0, '#ECF7FF', pw0 - (ig + 7) - badgeW - 2, 'left', 800);
      if(pp.mateWeaponId) pText(pp.mateP + '/' + pp.needP, px0 + pw0 - 4, py0 + ph0 / 2 + 0.4, compact ? 7.8 : 8.6, '#FFD66B', badgeW, 'right', 900);
    }
    return Math.min(Math.ceil(m.passives.length / perRow), 3) * (ph0 + 4);
  }
  function drawPauseEvo38(m, x, cy, w, bottomY, compact){
    var evoFs = compact ? 8.8 : 10.2, evoLh = compact ? 12.2 : 15.2;
    var evoItems = m.weapons.map(function(ww){ return { w:ww, closest:!!(m.closest && m.closest.id === ww.id), text:evoLine38(ww) }; });
    var evoMaxW = w - 8, planRows = [], planLines = 0;
    function build(fs){
      planRows = []; planLines = 0;
      for(var e = 0; e < evoItems.length; e++){
        var arr = wrap38Arr(evoItems[e].text, evoMaxW - 14, fs, evoItems[e].closest ? 900 : 700);
        planRows.push({ it:evoItems[e], lines:arr }); planLines += arr.length;
      }
    }
    build(evoFs);
    var evoAvail = bottomY - cy;
    while(planLines * evoLh + evoItems.length * 3 > evoAvail && evoFs > 7.6){ evoFs -= 0.4; evoLh = evoFs * 1.32; build(evoFs); }
    for(var er = 0; er < planRows.length; er++){
      var rowObj = planRows[er], isC = rowObj.it.closest;
      var totalH = rowObj.lines.length * evoLh + 3;
      if(cy + totalH > bottomY + 1) break;
      if(isC) pFill(x, cy - evoLh * 0.5 - 1, w, totalH, 7, 'rgba(255,210,63,0.13)', 'rgba(255,210,63,0.5)', 1);
      for(var li = 0; li < rowObj.lines.length; li++){
        var prefix = li === 0 ? (isC ? '★ ' : '· ') : '  ';
        pText(prefix + rowObj.lines[li], x + 4, cy, evoFs, isC ? '#FFE08A' : '#CFE3F7', evoMaxW, 'left', isC ? 900 : 700);
        cy += evoLh;
      }
      cy += 3;
    }
  }
  function drawPauseBuild38(m, x, y, w, bottomY, compact){
    var cy = y;
    pText('本局构筑', x, cy + (compact ? 7 : 10), compact ? 14 : 18, '#FFE08A', w - 150, 'left', 900);
    pText(buildSummary38(m), x + w, cy + (compact ? 8 : 11), compact ? 8.8 : 10, '#9EEAD0', 170, 'right', 800);
    cy += compact ? 19 : 28;
    cy += drawPauseChips38(m, x, cy, w, compact) + (compact ? 6 : 10);
    pText('武器', x, cy + 6, compact ? 9.0 : 10.4, '#8FE8D0', 60, 'left', 900);
    cy += compact ? 12 : 16;
    cy += drawPauseWeaponCards38(m, x, cy, w, compact) + (compact ? 6 : 10);
    var labelH = compact ? 12 : 16;
    pText('被动', x, cy + 6, compact ? 9.0 : 10.4, '#8FE8D0', 60, 'left', 900);
    cy += labelH;
    if(!m.passives.length){
      pText('本局未获得被动（升级时选被动强化）', x, cy + 8, compact ? 9.0 : 10.2, 'rgba(170,195,220,0.72)', w, 'left', 700);
      cy += compact ? 20 : 24;
    } else {
      cy += drawPausePassives38(m, x, cy, w, bottomY - (compact ? 20 : 30), compact) + (compact ? 4 : 8);
    }
    pText('进化进度', x, cy + 6, compact ? 9.0 : 10.4, '#8FE8D0', 80, 'left', 900);
    cy += labelH;
    drawPauseEvo38(m, x, cy, w, bottomY, compact);
  }
  function drawPauseButtons38(r, compact){
    uiButton(r.autoCard, '自动弹卡：' + (typeof prefs1 !== 'undefined' && prefs1.autoCard33 !== false ? '开' : '关'), 'ghost', compact ? 11 : 13);
    uiButton(r.sound, (typeof muted !== 'undefined' && muted) ? '音效已关 · 开启' : '音效已开 · 静音', 'ghost', compact ? 11 : 13);
    uiButton(r.resume, W >= 700 ? '继续游戏  (P)' : '继续游戏', 'primary', compact ? 15 : (r.wide ? 17 : 16));
    uiButton(r.restart, '重新开始', 'secondary', compact ? 13 : 14);
    uiButton(r.exit, '返回主菜单', 'ghost', compact ? 13 : 14);
  }
  function drawPauseWide38(r, m, auto){
    var x = r.panel.x, y = r.panel.y, w = r.panel.w, compact = !!r.compactH;
    var bx = x + r.padX, bw = r.leftW, cxL = bx + bw / 2, shift = compact ? 0 : 12;
    if(!compact) drawMug38(x + 44, y + 44, 0.95);
    txt21(auto ? '已自动暂停' : '茶水间小憩', cxL + shift, compact ? y + 24 : y + 40, compact ? 19 : 24, gold21, bw - 10);
    txt21(auto ? '切出页面已暂停 · 点继续回到战斗' : '战斗已暂停，喝口水再上阵', cxL + shift, compact ? y + 42 : y + 76, compact ? 9.6 : 11.6, foam21, bw - 6);
    var statsY = compact ? y + 52 : y + 92, statsH = compact ? 40 : 56;
    shiftStats22([['存活',fmtTime(G.t)],['击杀',G.kills],['等级','Lv '+G.player.level],['金币','G'+G.gold]], bx, statsY, bw, statsH);
    var boxY = statsY + statsH + (compact ? 6 : 14), boxH = Math.max(30, r.resume.y - 10 - boxY);
    drawPauseInfo38(m, bx, boxY, bw, boxH, compact);
    var rx = bx + bw + (compact ? 14 : 20), rw = x + w - r.padX - rx;
    drawPauseBuild38(m, rx, compact ? y + 10 : y + 18, rw, y + r.panel.h - (compact ? 10 : 16), compact);
    drawPauseButtons38(r, compact);
    PAUSE38.drawn = true;
  }
  function drawPauseNarrow38(r, m, auto){
    var x = r.panel.x, y = r.panel.y, w = r.panel.w, pad = r.padX, innerW = w - pad * 2, cx = x + w / 2;
    txt21(auto ? '已自动暂停' : '茶水间小憩', cx, y + 32, 22, gold21, w - 30);
    txt21(auto ? '切出页面已暂停 · 点继续回到战斗' : '战斗已暂停，喝口水再上阵', cx, y + 57, 10.6, foam21, w - 24);
    shiftStats22([['存活',fmtTime(G.t)],['击杀',G.kills],['等级','Lv '+G.player.level],['金币','G'+G.gold]], x + pad, y + 70, innerW, 50);
    var cy = y + 127, bottomY = r.resume.y - 6;
    pText('本局构筑', x + pad, cy + 7, 14.2, '#FFE08A', innerW - 160, 'left', 900);
    pText(buildSummary38(m), x + pad + innerW, cy + 8, 8.6, '#9EEAD0', 165, 'right', 800);
    cy += 19;
    cy += drawPauseChips38(m, x + pad, cy, innerW, true) + 5;
    pText('武器', x + pad, cy + 6, 9.0, '#8FE8D0', 60, 'left', 900);
    cy += 11;
    cy += drawPauseWeaponCards38(m, x + pad, cy, innerW, true) + 5;
    pText('被动', x + pad, cy + 6, 9.0, '#8FE8D0', 60, 'left', 900);
    cy += 11;
    if(!m.passives.length){
      pText('本局未获得被动（升级时选被动强化）', x + pad, cy + 8, 9.0, 'rgba(170,195,220,0.72)', innerW, 'left', 700);
      cy += 20;
    } else {
      cy += drawPausePassives38(m, x + pad, cy, innerW, bottomY - 60, true) + 4;
    }
    var infoY = cy + 2, infoH = bottomY - infoY;
    if(infoH > 24) drawPauseInfo38(m, x + pad, infoY, innerW, infoH, true);
    drawPauseButtons38(r, true);
    PAUSE38.drawn = true;
  }
  function shiftPause38(){
    var r = pauseRects38();
    var auto = !!(typeof G !== 'undefined' && G && G.pausedByBlur);
    var model = buildModel38() || { weapons:[], passives:[], rule:null, fates:[], builds:[], sources:[], style:'自由混搭', closest:null, evoCount:0, needP:2 };
    PAUSE38.drawn = false;
    ctx.save();
    ctx.fillStyle = 'rgba(8,22,41,.80)'; ctx.fillRect(0, 0, W, H);
    folder22(r.panel.x, r.panel.y, r.panel.w, r.panel.h, gold21);
    try{
      if(r.wide) drawPauseWide38(r, model, auto);
      else drawPauseNarrow38(r, model, auto);
    }catch(e){ drawErr('pauseDraw', e); }
    if(!PAUSE38.drawn){
      try{ drawPauseButtons38(r, !!r.compactH); }catch(e2){ drawErr('pauseButtons', e2); }
    }
    ctx.restore();
    PAUSE38.info = { rects:r, wide:r.wide, compact:!!r.compactH, model:model };
    HUD38.pauseInfo = { rects:r, wide:r.wide };
  }
  try{ pauseRects = pauseRects38; }catch(e){ drawErr('overridePauseRects', e); }
  try{ shiftPause22 = shiftPause38; }catch(e){ drawErr('overrideShiftPause', e); }

  /* ---------- 升级选卡：关系标签 + 清理满级/冲突卡池 ---------- */
  function findWeapon38(id){
    try{ var ws = G.player.weapons; for(var i = 0; i < ws.length; i++) if(ws[i] && ws[i].id === id) return ws[i]; }catch(e){}
    return null;
  }
  var STYLE_W38 = { slipper:'近战回旋', horn:'近战范围', keyboard:'远程速射', bomb:'范围爆破', stapler:'穿透弹射', coffee:'弹跳灼烧' };
  var STYLE_P38 = { dmg:'输出', cd:'冷却', spd:'机动', mag:'拾取', hp:'生存', crit:'暴击', area:'范围', dur:'增益', auto:'发育', heal:'保命' };
  function gapLine38(wGap, pGap){
    if(wGap <= 0 && pGap <= 0) return '条件已齐，可进化';
    return '还差' + wGap + '级 + 被动还差' + pGap + '级';
  }
  function gapTag38(wGap, pGap){
    if(wGap <= 0 && pGap <= 0) return '可进化';
    return '差' + wGap + '级+被动' + pGap + '级';
  }
  function relationInfo38(c){
    var out = { style:'通用', lines:[], gap:null, tag:'' };
    try{
      if(!c) return out;
      var p = (typeof G !== 'undefined' && G && G.player) ? G.player : null;
      var needP = (typeof BALANCE !== 'undefined' && BALANCE.evoPassiveLv) ? BALANCE.evoPassiveLv : 2;
      if(c.kind === 'wnew'){
        var wd = WEAPONS[c.id] || {}, evn = EVO[c.id] || null;
        out.style = STYLE_W38[c.id] || '新流派';
        if(!evn){
          out.lines = [ '新武器 Lv1/' + (wd.maxLvl || 6) + ' · 流派：' + out.style, '升级可进化为终极形态' ];
          out.tag = out.style + ' · 新武器';
          return out;
        }
        var cap0 = wd.maxLvl || 6;
        var pLv0 = evn.need ? Math.min(needP, Number(p && p.passives && p.passives[evn.need]) || 0) : needP;
        var gW0 = Math.max(0, cap0 - 1), gP0 = Math.max(0, needP - pLv0), gap0 = gW0 + gP0;
        out.gap = gap0;
        out.lines.push('新武器 Lv1/' + cap0 + ' · ' + gapLine38(gW0, gP0));
        out.lines.push('流派：' + out.style + ' · 对应被动 ' + (evn.needTxt || '被动') + ' ' + pLv0 + '/' + needP);
        out.tag = gap0 === 0 ? '可进化 · 新武器' : gapTag38(gW0, gP0);
        return out;
      }
      if(c.kind === 'wup'){
        var w = findWeapon38(c.id), def = WEAPONS[c.id] || {}, ev = EVO[c.id] || null;
        out.style = STYLE_W38[c.id] || '近战输出';
        if(!w){ out.lines = ['升级现有武器', '流派：' + out.style]; out.tag = out.style + ' · 升级'; return out; }
        var cap = w.evolved ? 12 : (def.maxLvl || 6), nL = Math.min(cap, (w.lvl || 1) + 1);
        if(w.evolved){
          out.lines.push('升级后 Lv' + nL + '/' + cap + ' · 已进化「' + ((ev && ev.name) || '终极形态') + '」');
          out.lines.push('流派：' + out.style + ' · 继续强化终极形态');
          out.tag = '已进化 · ' + out.style;
          out.gap = 0;
          return out;
        }
        var needId = ev ? ev.need : '';
        var pLv = needId ? Math.min(needP, Number(p && p.passives && p.passives[needId]) || 0) : needP;
        var gW = Math.max(0, cap - nL), gP = ev ? Math.max(0, needP - pLv) : 0, gap = gW + gP;
        out.gap = gap;
        if(gap === 0){
          out.lines.push('升级后 Lv' + nL + '/' + cap + ' · 可进化「' + (ev ? ev.name : '终极形态') + '」');
          out.lines.push('流派：' + out.style + ' · 对应被动 ' + (ev ? ev.needTxt : '被动') + ' ' + pLv + '/' + needP + ' ✓');
          out.tag = '可进化 · 升满即进化';
        } else {
          out.lines.push('升级后 Lv' + nL + '/' + cap + ' · ' + gapLine38(gW, gP));
          out.lines.push('流派：' + out.style + ' · 对应被动 ' + (ev ? ev.needTxt : '被动') + ' ' + pLv + '/' + needP);
          out.tag = gapTag38(gW, gP);
        }
        return out;
      }
      if(c.kind === 'psv'){
        var ps = (typeof P_MAP !== 'undefined' && P_MAP) ? P_MAP[c.id] : null;
        var cur = Number(p && p.passives && p.passives[c.id]) || 0, nxt = cur + 1;
        out.style = STYLE_P38[c.id] || '通用强化';
        if(c.id === 'heal'){
          out.lines = ['立即回复 40 HP · 流派：' + out.style, '保命续航 · 不参与武器进化'];
          out.tag = '恢复 · 残血救命';
          return out;
        }
        var mate = null;
        if(p && Array.isArray(p.weapons)){
          for(var i = 0; i < p.weapons.length; i++){
            var ww = p.weapons[i]; if(!ww || ww.evolved) continue;
            var ee = EVO[ww.id]; if(!ee || ee.need !== c.id) continue;
            var cc = (WEAPONS[ww.id] && WEAPONS[ww.id].maxLvl) || 6;
            var wg = Math.max(0, cc - (ww.lvl || 1));
            if(!mate || wg < mate.wGap) mate = { id:ww.id, lvl:ww.lvl || 1, cap:cc, name:(WEAPONS[ww.id] && WEAPONS[ww.id].name) || ww.id, evoName:ee.name, needTxt:ee.needTxt, wGap:wg };
          }
        }
        if(mate){
          var nP = Math.min(needP, nxt), gP2 = Math.max(0, needP - nP), tot = mate.wGap + gP2;
          out.gap = tot;
          out.lines.push('升级后 ' + nP + '/' + needP + ' · 当前 ' + cur + '/' + needP);
          if(tot <= 0) out.lines.push('⭐ 升级后即可进化「' + mate.evoName + '」');
          else out.lines.push('流派：' + out.style + ' · 武器还差' + mate.wGap + '级 + 被动还差' + gP2 + '级');
          out.tag = tot <= 0 ? '可进化' : gapTag38(mate.wGap, gP2);
        } else {
          var anyEvo = false; try{ for(var wid in EVO){ if(EVO[wid] && EVO[wid].need === c.id){ anyEvo = true; break; } } }catch(e){}
          out.lines.push('升级后 ' + Math.min(nxt, (ps && ps.max) || nxt) + '/' + ((ps && ps.max && ps.max < 90) ? ps.max : needP) + ' · 流派：' + out.style);
          out.lines.push(anyEvo ? '关联武器暂未持有（需先获得对应武器）' : '通用强化 · 不参与武器进化');
          out.tag = out.style + ' · 强化';
        }
        return out;
      }
      if(c.kind === 'v46build'){
        var def2 = (typeof V46_BUILDS !== 'undefined') ? V46_BUILDS[c.id] : null;
        var s2 = (typeof v46State === 'function') ? v46State() : null, lv = (s2 && s2.build && s2.build[c.id]) || 0;
        out.style = (def2 && def2.name) || '流派';
        out.lines = ['流派：' + out.style + ' Lv' + lv + '→' + (lv + 1), '强化当前流派核心效果'];
        out.tag = out.style + ' Lv' + lv + '→' + (lv + 1);
        return out;
      }
      if(c.kind === 'bond'){
        out.style = '羁绊';
        out.lines = ['武器羁绊 · 激活组合效果', '不占武器槽位 · 永久记录图鉴'];
        out.tag = '羁绊激活';
        return out;
      }
    }catch(e){ drawErr('relationInfo', e); }
    return out;
  }
  function relationTag38(c, ovTag){
    try{
      if(typeof G === 'undefined' || !G || !G.player) return ovTag || '升级';
      var info = relationInfo38(c);
      if(info.tag) return info.tag;
    }catch(e){ drawErr('relationTag', e); }
    return ovTag || '升级';
  }
  function isChoiceValid38(c){
    try{
      if(!c || !c.kind || !c.id || typeof G === 'undefined' || !G || !G.player) return false;
      var p = G.player;
      if(c.kind === 'wnew'){
        if(!WEAPONS || !WEAPONS[c.id]) return false;
        if(p.weapons.length >= 4) return false;
        if(findWeapon38(c.id)) return false;
        if(G.ruleMods && G.ruleMods.slipperOnly && c.id !== 'slipper') return false;
        if(G.v45 && G.v45.modifier === 'twoWeapons' && p.weapons.length >= 2) return false;
        return true;
      }
      if(c.kind === 'wup'){
        var w = findWeapon38(c.id); if(!w) return false;
        var cap = w.evolved ? 12 : ((WEAPONS[c.id] && WEAPONS[c.id].maxLvl) || 6);
        return (w.lvl || 0) < cap;
      }
      if(c.kind === 'psv'){
        var ps = (typeof P_MAP !== 'undefined' && P_MAP) ? P_MAP[c.id] : null;
        if(!ps) return false;
        if(c.id === 'heal') return (Number(p.hp) || 0) < (Number(p.maxHp) || 0) - 5;
        return (Number(p.passives && p.passives[c.id]) || 0) < ps.max;
      }
      if(c.kind === 'bond'){
        if(typeof bondEligible === 'function' && !bondEligible(c.id)) return false;
        if(typeof bondActive === 'function' && bondActive(c.id)) return false;
        return true;
      }
      if(c.kind === 'v46build'){
        var def = (typeof V46_BUILDS !== 'undefined') ? V46_BUILDS[c.id] : null; if(!def) return false;
        var s = (typeof v46State === 'function') ? v46State() : null, lv = (s && s.build && s.build[c.id]) || 0;
        if(lv >= def.max) return false;
        if(c.id === 'slipper' && !findWeapon38('slipper')) return false;
        if(c.id === 'keyboard' && !findWeapon38('keyboard')) return false;
        if((c.id === 'runner' || c.id === 'blame') && typeof office === 'function' && !office()) return false;
        return true;
      }
      return true;
    }catch(e){ return true; }
  }
  function refillChoices38(out, need){
    var p = G.player;
    function has(c){ for(var i = 0; i < out.length; i++){ var q = out[i]; if(q && q.kind === c.kind && q.id === c.id) return true; } return false; }
    function push(c){ if(out.length < need && c && !has(c)){ out.push(c); return true; } return false; }
    // 1) 满足条件且未激活的羁绊优先（与原规则一致）
    try{
      if(typeof BONDS !== 'undefined' && typeof bondEligible === 'function' && typeof bondActive === 'function'){
        for(var b = 0; b < BONDS.length && out.length < need; b++){ var bd = BONDS[b]; if(bondEligible(bd.id) && !bondActive(bd.id)) push({ kind:'bond', id:bd.id, w:99 }); }
      }
    }catch(e){}
    var cands = [], rm = G.ruleMods || {};
    try{
      for(var i = 0; i < p.weapons.length; i++){ var w = p.weapons[i]; var cap = w.evolved ? 12 : WEAPONS[w.id].maxLvl; if(w.lvl < cap) cands.push({ kind:'wup', id:w.id, w:3.4 }); }
      for(var id in WEAPONS){
        if(rm.slipperOnly && id !== 'slipper') continue;
        if(G.v45 && G.v45.modifier === 'twoWeapons') continue;
        if(p.weapons.length >= 4) continue;
        if(!findWeapon38(id)) cands.push({ kind:'wnew', id:id, w:3.0 });
      }
      for(var j = 0; j < PASSIVES.length; j++){
        var ps = PASSIVES[j], c = Number(p.passives[ps.id]) || 0;
        if(c < ps.max){ if(ps.id === 'heal' && p.hp >= p.maxHp - 10) continue; cands.push({ kind:'psv', id:ps.id, w:ps.repeat ? 0.7 : 1.3 }); }
      }
      if(typeof v46RollBuildChoices === 'function'){
        var vb = []; v46RollBuildChoices(vb, 8);
        for(var k = 0; k < vb.length; k++){ if(isChoiceValid38(vb[k])){ vb[k].w = 2.6; cands.push(vb[k]); } }
      }
    }catch(e){}
    var rnd = function(){ try{ return (typeof seedRandom2 === 'function') ? seedRandom2() : Math.random(); }catch(e){ return Math.random(); } };
    while(out.length < need && cands.length > 0){
      var sum = 0; for(var a = 0; a < cands.length; a++) sum += (cands[a].w || 1);
      var r = rnd() * sum, idx = 0;
      for(var q = 0; q < cands.length; q++){ r -= (cands[q].w || 1); if(r <= 0){ idx = q; break; } idx = q; }
      push(cands.splice(idx, 1)[0]);
    }
    if(out.length < need && typeof v46RollBuildChoices === 'function'){
      try{
        var extra = []; v46RollBuildChoices(extra, need - out.length);
        for(var e = 0; e < extra.length && out.length < need; e++){ if(isChoiceValid38(extra[e])) push(extra[e]); }
      }catch(e){}
    }
    var guard = 0;
    while(out.length < need && guard < 4){
      guard++;
      var hh = { kind:'psv', id:'heal', w:1 };
      if(!has(hh)) out.push(hh); else break;
    }
    return out;
  }
  try{
    if(typeof rollChoices === 'function'){
      var __p38OrigRollChoices = rollChoices;
      rollChoices = function(){
        var orig = __p38OrigRollChoices.apply(this, arguments);
        try{
          if(typeof G === 'undefined' || !G || !G.player || !Array.isArray(orig)) return orig;
          var need = (G.player.charBaba ? 4 : 3), out = [], src = orig;
          for(var i = 0; i < src.length; i++){
            var c = src[i]; if(!c || !isChoiceValid38(c)) continue;
            var dup = false;
            for(var j = 0; j < out.length; j++){ if(out[j].kind === c.kind && out[j].id === c.id){ dup = true; break; } }
            if(!dup) out.push(c);
          }
          if(out.length < need) refillChoices38(out, need);
          return out.slice(0, need);
        }catch(e){ drawErr('rollChoices38', e); return orig; }
      };
    }
  }catch(e){ drawErr('wrapRollChoices', e); }
  try{
    if(typeof choiceView === 'function'){
      var __p38OrigChoiceView = choiceView;
      choiceView = function(c){
        var ov = __p38OrigChoiceView.apply(this, arguments);
        try{
          if(ov && c){
            var ri = relationInfo38(c);
            ov.tag = relationTag38(c, ov.tag);
            ov.style = ri.style; ov.rel = ri.lines || []; ov.relGap = ri.gap;
          }
        }catch(e){ drawErr('choiceViewTag', e); }
        return ov;
      };
    }
  }catch(e){ drawErr('wrapChoiceView', e); }

  /* ==========================================================================
   * P1-3 地图 UI：右上角小地图 + 屏外方向箭头 + 功能区常驻标签/冷却 + 路线卡
   *  - 小地图：玩家朝向、宝箱、回血区、功能区、事件点、撤离点、BOSS/精英、地图边界
   *  - 屏外箭头：宝箱/事件/回血区/BOSS/撤离点，最多 3 个，进入屏幕立即消失
   *  - 功能区：常驻小标签 + 靠近展开效果（带回差防闪烁）+ 冷却剩余秒数
   *  - 秘境/剧情/连战：小地图旁路线卡（当前房间/已清房间/下一间类型与风险/奖励）
   * ========================================================================== */
  var MAP38 = { last:null };
  var FAC38 = { clock:0 };
  var HEAL_FAC_IDS38 = { water:1, vending:1, drink:1, stall:1 };
  var ROOM_TYPE38 = { battle:'战斗房', elite:'精英房', boss:'BOSS房', treasure:'补给房', event:'事件房', shop:'商店房', curse:'诅咒房' };
  var ROOM_SHORT_REWARD38 = { battle:'金币+16 · 常规强化', elite:'金币+32 · 精英掉落', treasure:'金币+32 · 回血20%', event:'金币+16 · 三选一祝福', shop:'金币+16 · 购买强化', curse:'金币+40 · 高回报', boss:'金币+44 · 通关积分' };

  function facHeal38(f){
    if(!f) return false;
    if(f.station) return !!(f.hp > 0);
    if(f.hp > 0) return true;
    return !!HEAL_FAC_IDS38[f.id];
  }
  function facDesc38(f){
    if(!f) return '';
    if(f.station){
      var parts = [];
      if(f.xp) parts.push('经验+' + f.xp);
      if(f.gold) parts.push('金币+' + f.gold);
      if(f.hp) parts.push('回血+' + f.hp);
      if(f.boost) parts.push('攻速↑' + f.boost + '秒');
      if(f.blast) parts.push('范围冲击波');
      return parts.join(' · ') || '靠近或点按触发';
    }
    var desc = f.desc || '';
    if(!desc){
      try{
        for(var th in FACILITIES){
          var arr = FACILITIES[th] || [];
          for(var i = 0; i < arr.length; i++){ if(arr[i].id === f.id){ desc = arr[i].desc || ''; break; } }
          if(desc) break;
        }
      }catch(e){}
    }
    return desc || '靠近或点按触发';
  }
  function facStep38(){
    var c = (typeof G !== 'undefined' && G && typeof G.clock === 'number') ? G.clock : 0;
    var dt = FAC38.clock ? (c - FAC38.clock) : 0.016;
    if(!isFinite(dt) || dt < 0) dt = 0.016;
    dt = clamp(dt, 0, 0.1);
    FAC38.clock = c;
    return dt;
  }
  function drawFacilitiesWorld38(left, right, top, bottom){
    if(typeof G === 'undefined' || !G || !G.facilities) return;
    var dt = facStep38();
    var p = G.player || null;
    var met = !!(G.boss && !G.boss.dead && G.boss.cast && G.boss.cast.type === 'meeting');
    for(var fi = 0; fi < G.facilities.length; fi++){
      var f = G.facilities[fi]; if(!f) continue;
      if(f.x < left - 60 || f.x > right + 60 || f.y < top - 60 || f.y > bottom + 60) continue;
      var ready = f.cd <= 0, pulse = 0.5 + 0.5 * Math.sin(G.clock * 4 + f.x * 0.02);
      var sec = ready ? 0 : Math.max(0, Math.ceil(f.cd));
      ctx.save(); ctx.translate(f.x, f.y);
      if(f.pulse > 0){ var pk = 1 - f.pulse; ctx.save(); ctx.globalAlpha = f.pulse * 0.6; ctx.strokeStyle = f.color; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 34 + pk * 70, 0, 6.283); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 21, 30, 10, 0, 0, 6.283); ctx.fill();
      if(ready){
        ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * pulse; ctx.strokeStyle = f.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 32 + pulse * 5, 0, 6.283); ctx.stroke(); ctx.restore();
      }
      stationArt28(f, ready);
      if(!ready){
        var a = clamp(f.cd / Math.max(1, f.cdMax || 1), 0, 1);
        ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = 'rgba(8,6,18,0.74)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 24, -1.5708, -1.5708 + 6.283 * a); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.font = '900 12px ' + FONT; ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.strokeStyle = '#141414'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeText(String(sec), 0, 1); ctx.fillText(String(sec), 0, 1);
      }
      // 靠近检测：进入 104 / 离开 132 的回差，避免在边界抖动
      var near = false;
      if(p && isFinite(p.x) && isFinite(p.y)){
        var dd = Math.hypot(p.x - f.x, p.y - f.y);
        near = f._near38 ? (dd < 132) : (dd < 104);
      }
      f._near38 = near;
      var nk = f._nearK38 || 0;
      nk = clamp(nk + (near ? 1 : -1) * dt * 9, 0, 1);
      f._nearK38 = nk;
      // 常驻小标签（不随最近设施切换而闪烁）
      var label = String(f.name || '设施') + (ready ? '' : ' · ' + sec + 's');
      ctx.font = '800 10.5px ' + FONT;
      var lw = Math.min(164, ctx.measureText(label).width + 16);
      ctx.fillStyle = ready ? 'rgba(12,9,24,0.86)' : 'rgba(12,9,24,0.74)';
      rr(-lw / 2, 27, lw, 17, 8); ctx.fill();
      ctx.strokeStyle = ready ? f.color : 'rgba(255,255,255,0.26)'; ctx.lineWidth = 1.2; rr(-lw / 2, 27, lw, 17, 8); ctx.stroke();
      ctx.fillStyle = ready ? '#FFE27A' : '#D7D2E8'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pFit(label, lw - 8, 10, 700), 0, 36);
      // 靠近展开说明改由 taskOverlayDraw38 在屏幕层重画（半透明底，不被敌人/伤害数字遮挡）
      if(met && f.cd <= 6){
        ctx.save(); ctx.globalAlpha = 0.55 + 0.35 * Math.sin(G.clock * 10); ctx.strokeStyle = '#40C99A'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(0, 0, 46, 0, 6.283); ctx.stroke(); ctx.restore();
        ctx.fillStyle = '#40C99A'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#0B0817';
        ctx.strokeText('开会掩体！贴近', 0, -54); ctx.fillText('开会掩体！贴近', 0, -54);
      }
      ctx.restore();
    }
  }

  function roomTypeName38(t){ return ROOM_TYPE38[t] || t || '未知'; }
  function roomMeta38(r){
    var meta = {};
    try{ meta = (typeof V4616_ROOM_META !== 'undefined' && V4616_ROOM_META[r && r.type]) || {}; }catch(e){}
    return { risk:(r && r.risk) || meta.risk || '中', reward:(r && r.rewardText) || meta.reward || ROOM_SHORT_REWARD38[r && r.type] || '常规奖励' };
  }
  function rewardShort38(type, reward){
    if(type && ROOM_SHORT_REWARD38[type]) return ROOM_SHORT_REWARD38[type];
    return reward || '常规奖励';
  }
  function routeInfo38(v){
    if(!v) return null;
    try{
      if(v.mode === 'dungeon' && v.dungeon){
        var run = v.dungeon, rooms = run.rooms || [], idx = clamp(run.index || 0, 0, Math.max(0, rooms.length - 1));
        var cur = rooms[idx] || {}, completed = run.completed || {}, claimed = run.claimed || {};
        var steps = [];
        for(var i = 0; i < rooms.length; i++){
          var r = rooms[i] || {};
          var done = (i < idx) || !!completed[i] || (claimed[i] !== undefined);
          steps.push({ idx:i, type:r.type || '?', name:r.name || '', done:done && i !== idx, current:i === idx });
        }
        var cleared = 0; for(var s = 0; s < idx; s++) cleared++;
        var next = null;
        if(idx < rooms.length - 1){
          var br = run.branches && run.branches[idx + 1];
          if(br && br.length >= 2){
            next = { branch:true, options:[] };
            for(var bi = 0; bi < br.length; bi++){
              var c = br[bi], cm = roomMeta38(c);
              next.options.push({ type:c.type, name:c.name || '', typeName:roomTypeName38(c.type), risk:cm.risk, reward:rewardShort38(c.type, cm.reward) });
            }
          } else if(rooms[idx + 1]){
            var nr = rooms[idx + 1], nm = roomMeta38(nr);
            next = { branch:false, type:nr.type, name:nr.name || '', typeName:roomTypeName38(nr.type), risk:nm.risk, reward:rewardShort38(nr.type, nm.reward) };
          }
        }
        var curTypeName = cur.type ? roomTypeName38(cur.type) : '未知';
        var curMeta = cur.type ? roomMeta38(cur) : { risk:'中', reward:'' };
        var l1 = '秘境 ' + (idx + 1) + '/' + rooms.length + ' · 当前 ' + curTypeName + ' · 已清 ' + cleared + ' 间';
        var l2, l3;
        if(next){
          if(next.branch){
            l2 = '下一层：' + next.options.map(function(o){ return o.typeName; }).join('/') + ' · 风险 ' + next.options.map(function(o){ return o.risk; }).join('/');
            l3 = '奖励：' + next.options.map(function(o){ return o.typeName.replace('房', '') + ' ' + o.reward; }).join(' / ');
          } else {
            l2 = '下一间：' + next.typeName + ' · 风险 ' + next.risk;
            l3 = '奖励：' + next.reward;
          }
        } else { l2 = '已是最后一间'; l3 = '击败守门 BOSS 即可通关结算'; }
        return { kind:'dungeon', title:'秘境', step:idx + 1, total:rooms.length, cleared:cleared, current:{ type:cur.type, name:cur.name || '', typeName:curTypeName, risk:curMeta.risk, reward:rewardShort38(cur.type, curMeta.reward) }, steps:steps, next:next, lines:[l1, l2, l3], color:'#7FF3FF' };
      }
      if(v.mode === 'story' || v.mode === 'hidden'){
        var rid = v.routeId || 'safe';
        var rt = null; try{ rt = (typeof V45_ROUTES !== 'undefined' && V45_ROUTES[rid]) || null; }catch(e){}
        var rname = rt ? rt.name : (rid === 'danger' ? '危险路线' : (rid === 'reward' ? '奖励路线' : '安全路线'));
        var risk = rid === 'danger' ? '高' : (rid === 'reward' ? '中' : '低');
        var rw = rid === 'danger' ? '金币×1.25 · 首通×1.25 · 额外精英' : (rid === 'reward' ? '开局武器+1 · 金币×1.1 · 额外补给×2' : '金币×0.9 · 开局回血包 · 敌人不强化');
        var cfg = v.cfg || {};
        var tl = (v.mode === 'hidden' ? '隐藏关 ' : '主线 ') + (v.stageId || '') + ' · ' + (cfg.name || '');
        return { kind:'story', routeId:rid, routeName:rname, risk:risk, reward:rw, current:{ type:cfg.isBoss ? 'boss' : 'battle', name:cfg.name || '', typeName:cfg.isBoss ? 'BOSS关' : '主线关' }, steps:null, next:null, lines:[tl, '路线：' + rname + ' · 风险 ' + risk, '奖励：' + rw], color:(rt && rt.color) || '#2ED3B7' };
      }
      if(v.mode === 'rush' && v.rush){
        var r2 = v.rush, names = [], idx2 = clamp(r2.index || 0, 0, 2);
        try{
          var bl = r2.bosses || [];
          for(var bj = 0; bj < bl.length; bj++){ var bd = (typeof V45_BOSSES !== 'undefined') ? V45_BOSSES[bl[bj]] : null; names.push(bd ? bd.name : bl[bj]); }
        }catch(e){}
        var curName = names[idx2] || 'BOSS', nx = names[idx2 + 1];
        return { kind:'rush', step:idx2 + 1, total:3, cleared:idx2, current:{ name:curName, type:'boss', typeName:'BOSS' }, next:nx ? { name:nx, type:'boss', typeName:'BOSS', risk:'高', reward:'本场奖励见战间小结' } : null, steps:null,
          lines:['BOSS 连战 ' + (idx2 + 1) + '/3 · 当前 ' + curName, nx ? ('下一场：' + nx + ' · 风险 高') : '最终场 · 击败即整链通关结算', '每胜一场先小结领奖，再进入下一位'], color:'#FF9F1C' };
      }
    }catch(e){ drawErr('routeInfo', e); }
    return null;
  }

  function mapLegendLayout38(mm){
    // 竖屏窄屏：图例缩成 2x2 小格放在小地图正下方（不压首局胶囊/阶段条/任务卡/路线条）
    if(mm.portrait){
      var cw = 68, ch = 26, cx = Math.max(4, W - 4 - cw), cy = mm.y + mm.h + 2;
      return { x:cx, y:cy, w:cw, h:ch, compactGrid:true,
        items:[ { kind:'chest', color:'#FFD23F', mark:'◆', label:'宝箱' }, { kind:'heal', color:'#34D399', mark:'＋', label:'回血' }, { kind:'boss', color:'#FF3B30', mark:'●', label:'BOSS' }, { kind:'event', color:'#7FF3FF', mark:'✦', label:'事件' } ] };
    }
    var lw = 132, lh = 38;
    var lx = mm.x - lw - 4;
    if(lx < 4) lx = 4;
    var ly = mm.y + mm.h - lh;
    return { x:lx, y:ly, w:lw, h:lh,
      items:[ { kind:'chest', color:'#FFD23F', mark:'◆', label:'宝箱' }, { kind:'heal', color:'#34D399', mark:'＋', label:'回血' }, { kind:'boss', color:'#FF3B30', mark:'●', label:'BOSS/精英' }, { kind:'event', color:'#7FF3FF', mark:'✦', label:'事件' } ] };
  }
  function mapLayout38(){
    var portrait = W < 640 && H >= 540;
    var compact = W < 640 || H < 540;
    // 竖屏手机：小地图固定在右上暂停键下方右轨（不压首局胶囊/阶段条/横幅），430~639 用 60px，<=429 用 56px
    var wideP = portrait && W >= 430;
    var size = portrait ? (wideP ? 60 : 56) : (compact ? 76 : 124);
    var mx, my;
    if(portrait){ mx = W - 6 - size; my = 62; }
    else if(compact){ mx = W - 10 - size; my = 90; }
    else { mx = W - 12 - size; my = 92; }
    var mm = { portrait:portrait, compact:compact, size:size, x:mx, y:my, w:size, h:size };
    mm.legend = mapLegendLayout38(mm);
    return mm;
  }
  function mapModel38(){
    if(typeof G === 'undefined' || !G || !G.player) return null;
    var p = G.player, v = G.v45 || null;
    var mm = mapLayout38();
    var bounds;
    if(v && v.arena && v.arena.w > 0){
      bounds = { x:v.arena.x, y:v.arena.y, w:v.arena.w, h:v.arena.h, kind:'arena' };
    } else {
      var si = Math.floor((p.x + 352) / 704), sj = Math.floor((p.y + 352) / 704);
      bounds = { x:si * 704 - 352, y:sj * 704 - 352, w:704, h:704, kind:'sector' };
    }
    var pad = mm.size <= 60 ? 4 : (mm.size <= 80 ? 5 : 7);
    var iw = mm.w - pad * 2, ih = mm.h - pad * 2;
    var sc = Math.min(iw / bounds.w, ih / bounds.h);
    var ox = mm.x + pad + (iw - bounds.w * sc) / 2, oy = mm.y + pad + (ih - bounds.h * sc) / 2;
    var inner = { x:ox, y:oy, w:bounds.w * sc, h:bounds.h * sc };
    function w2m(x, y){ return { x: ox + (x - bounds.x) * sc, y: oy + (y - bounds.y) * sc }; }
    var markers = [];
    var i, o;
    // 宝箱（经典/通用）
    var chests = G.chests || [];
    for(i = 0; i < chests.length; i++){
      o = chests[i]; if(!o || o.dead || !isFinite(o.x) || !isFinite(o.y)) continue;
      var ct = o.type || 'normal';
      markers.push({ kind:'chest', x:o.x, y:o.y, color: ct === 'legend' ? '#FF9F1C' : (ct === 'rare' ? '#B18CFF' : '#FFD23F'), glyph:'宝', name: ct === 'legend' ? '传说宝箱' : (ct === 'rare' ? '稀有宝箱' : '宝箱'), pri: ct === 'legend' ? 76 : (ct === 'rare' ? 72 : 66), chestType:ct });
    }
    // 回血包
    var heals = G.heals || [];
    for(i = 0; i < heals.length; i++){
      o = heals[i]; if(!o || o.dead || !isFinite(o.x) || !isFinite(o.y)) continue;
      markers.push({ kind:'heal', x:o.x, y:o.y, color:'#34D399', glyph:'血', name:'回血包', pri:52, pickup:true });
    }
    // 场景设施（经典 4 工位 / 通用主题设施）
    var facs = G.facilities || [];
    for(i = 0; i < facs.length; i++){
      o = facs[i]; if(!o || !isFinite(o.x) || !isFinite(o.y)) continue;
      var hf = facHeal38(o);
      markers.push({ kind:hf ? 'heal' : 'facility', x:o.x, y:o.y, color:hf ? '#34D399' : (o.color || '#FFD23F'), glyph:o.glyph || '设', name:o.name || '设施', pri:hf ? 60 : 38, healFac:!!hf, fac:o });
    }
    // 经典办公室功能区：会议室 / 洗手间 / 空调 / 打卡 / 电梯 / 老板办公室
    if(!v && G.office){
      try{
        var ac = G.office.ac;
        if(ac && isFinite(ac.x) && isFinite(ac.y)) markers.push({ kind:'facility', x:ac.x, y:ac.y, color:'#38BDF8', glyph:'❄', name:'空调 · 敌人减速', pri:34 });
        var rm = G.office.room;
        if(rm && isFinite(rm.x) && isFinite(rm.y)){
          if(rm.id === 'rest') markers.push({ kind:'heal', x:rm.x, y:rm.y, color:'#34D399', glyph:'洗', name:rm.title || '洗手间', pri:64, rest:true });
          else markers.push({ kind:'facility', x:rm.x, y:rm.y, color:'#C4B5FD', glyph:String(rm.title || '区').slice(0, 1), name:rm.title || '功能区', pri:36 });
        }
      }catch(e){}
    }
    // V4.5 剧情 / 秘境 / 连战：宝箱、回血、安全区、撤离点、互动设施
    if(v){
      var pks = v.pickups || [];
      for(i = 0; i < pks.length; i++){
        o = pks[i]; if(!o || o.dead || !isFinite(o.x) || !isFinite(o.y)) continue;
        if(o.kind === 'treasure' || o.itemKind === 'treasure'){
          markers.push({ kind:'chest', x:o.x, y:o.y, color:'#FFD23F', glyph:'宝', name:o.label || '宝箱', pri:68, chestType:'normal' });
        } else if(o.kind === 'heal'){
          markers.push({ kind:'heal', x:o.x, y:o.y, color:'#34D399', glyph:'血', name:o.label || '回血包', pri:54, pickup:true });
        }
      }
      var szs = v.safeZones || [];
      for(i = 0; i < szs.length; i++){
        o = szs[i]; if(!o || !isFinite(o.x)) continue;
        markers.push({ kind:'heal', x:o.x, y:o.y, color:'#34D399', glyph:'伞', name:o.label || '安全区', pri:62 });
      }
      var exs = v.exits || [];
      for(i = 0; i < exs.length; i++){
        o = exs[i]; if(!o || !isFinite(o.x) || !isFinite(o.y)) continue;
        markers.push({ kind:'exit', x:o.x, y:o.y, color:o.active ? '#86EFAC' : '#7FF3FF', glyph:'出', name:o.label || '撤离点', pri:92, exit:o });
      }
      var mechs = v.mechs || [];
      for(i = 0; i < mechs.length; i++){
        o = mechs[i]; if(!o || o.used || !isFinite(o.x) || !isFinite(o.y)) continue;
        var mh = o.effect === 'heal' || o.type === 'vending' || o.type === 'stall';
        markers.push({ kind:mh ? 'heal' : 'facility', x:o.x, y:o.y, color:o.color || '#FFD23F', glyph:o.glyph || '设', name:o.label || '设施', pri:mh ? 58 : 37, mech:o });
      }
    }
    // 事件点（V4.6 随机事件 / 旧版事件）
    if(!v){
      var evt = G.v46 && G.v46.event;
      if(evt){
        var ex0 = NaN, ey0 = NaN;
        if(evt.zone && isFinite(evt.zone.x)){ ex0 = evt.zone.x; ey0 = evt.zone.y; }
        if(!isFinite(ex0)){
          var picks = G.v46.evtPickups || [];
          for(i = 0; i < picks.length; i++){ o = picks[i]; if(o && !o.dead && o.evId === evt.id && isFinite(o.x)){ ex0 = o.x; ey0 = o.y; break; } }
        }
        if(!isFinite(ex0) && evt.marked){
          for(i = 0; i < evt.marked.length; i++){ o = evt.marked[i]; if(o && !o.dead && isFinite(o.x)){ ex0 = o.x; ey0 = o.y; break; } }
        }
        if(!isFinite(ex0) && evt.boss && !evt.boss.dead && isFinite(evt.boss.x)){ ex0 = evt.boss.x; ey0 = evt.boss.y; }
        if(isFinite(ex0) && isFinite(ey0)) markers.push({ kind:'event', x:ex0, y:ey0, color:'#7FF3FF', glyph:'事', name:(evt.def && evt.def.name) || '随机事件', pri:88, evId:evt.id });
      } else if(G.event){
        var le = G.event, lx = NaN, ly = NaN, data = le.data || {}, cand = [];
        if(data.uid) cand.push(data.uid);
        if(Array.isArray(data.elites)) cand = cand.concat(data.elites);
        for(i = 0; i < cand.length; i++){ o = cand[i]; if(o && !o.dead && isFinite(o.x)){ lx = o.x; ly = o.y; break; } }
        if(!isFinite(lx)){
          var ens = G.enemies || [];
          for(i = 0; i < ens.length; i++){ o = ens[i]; if(o && !o.dead && o.v46EvtId === le.id && isFinite(o.x)){ lx = o.x; ly = o.y; break; } }
        }
        if(isFinite(lx) && isFinite(ly)) markers.push({ kind:'event', x:lx, y:ly, color:'#7FF3FF', glyph:'事', name:le.name || '事件', pri:84, evId:le.id });
      }
    }
    // BOSS
    var boss = null;
    if(v && v.bossV45 && !v.bossV45.dead && isFinite(v.bossV45.x)) boss = v.bossV45;
    else if(G.boss && !G.boss.dead && isFinite(G.boss.x)) boss = G.boss;
    if(boss) markers.push({ kind:'boss', x:boss.x, y:boss.y, color:'#FF3B30', glyph:'王', name:'BOSS', pri:100 });
    // 精英（最多显示最近的 4 只）
    var elList = [];
    var enAll = G.enemies || [];
    for(i = 0; i < enAll.length; i++){
      o = enAll[i]; if(!o || o.dead || !o.elite || o.boss || !isFinite(o.x)) continue;
      elList.push({ x:o.x, y:o.y, type:o.type || '精英', d:Math.hypot(o.x - p.x, o.y - p.y) });
    }
    elList.sort(function(a, b){ return a.d - b.d; });
    for(i = 0; i < elList.length && i < 4; i++){
      markers.push({ kind:'elite', x:elList[i].x, y:elList[i].y, color:'#FF9F1C', glyph:'精', name:elList[i].type, pri:30 });
    }
    // 小地图投影 + 边界内裁剪
    var inL = inner.x + 3, inR = inner.x + inner.w - 3, inT = inner.y + 3, inB = inner.y + inner.h - 3;
    for(i = 0; i < markers.length; i++){
      var mk = markers[i], q = w2m(mk.x, mk.y);
      var cx = clamp(q.x, inL, inR), cy = clamp(q.y, inT, inB);
      mk.px = cx; mk.py = cy; mk.edge = (Math.abs(cx - q.x) > 0.5 || Math.abs(cy - q.y) > 0.5);
    }
    var pq = w2m(p.x, p.y);
    var player = { x:clamp(pq.x, inL, inR), y:clamp(pq.y, inT, inB) };
    var ang = 0;
    try{ ang = Math.atan2(p.diry || 0, p.dirx || ((p.face || 1) >= 0 ? 1 : -1)); }catch(e){ ang = 0; }
    if(!isFinite(ang)) ang = 0;
    // 屏外方向箭头候选：宝箱 / 事件 / 回血区 / BOSS / 撤离点（最多 3 个）
    var cam = (typeof G.cam === 'object' && G.cam) ? G.cam : { x:p.x, y:p.y };
    var hpRatio = p.maxHp > 0 ? p.hp / p.maxHp : 1;
    var arrows = [];
    for(i = 0; i < markers.length; i++){
      mk = markers[i];
      if(mk.kind !== 'boss' && mk.kind !== 'event' && mk.kind !== 'exit' && mk.kind !== 'chest' && mk.kind !== 'heal') continue;
      var sx = mk.x - cam.x + W / 2, sy = mk.y - cam.y + H / 2;
      var off = !(sx >= 16 && sx <= W - 16 && sy >= 16 && sy <= H - 16);
      var dist = Math.hypot(mk.x - p.x, mk.y - p.y);
      var ap = mk.pri;
      if(mk.kind === 'heal' && !mk.pickup) ap = hpRatio < 0.75 ? 74 : 56;
      arrows.push({ kind:mk.kind, x:mk.x, y:mk.y, sx:sx, sy:sy, dist:dist, color:mk.color, glyph:mk.glyph, name:mk.name, pri:ap, offscreen:off });
    }
    arrows.sort(function(a, b){ return (b.pri - a.pri) || (a.dist - b.dist); });
    var chosen = [];
    for(i = 0; i < arrows.length && chosen.length < 3; i++){ if(arrows[i].offscreen && arrows[i].dist > 1) chosen.push(arrows[i]); }
    return { visible:true, mm:mm, bounds:bounds, inner:inner, scale:sc, markers:markers, player:{ x:player.x, y:player.y, ang:ang, wx:p.x, wy:p.y }, arrows:chosen, arrowCandidates:arrows.length, route:routeInfo38(v), routeRect:null };
  }

  function drawMapMinimap38(model){
    var mm = model.mm, inner = model.inner, small = mm.size <= 60;
    var p = G.player;
    ctx.save();
    // 半透明面板（手机更透，不挡视野）
    pFill(mm.x, mm.y, mm.w, mm.h, small ? 9 : 12, small ? 'rgba(8,10,22,0.48)' : 'rgba(8,10,22,0.58)', 'rgba(190,215,255,0.34)', 1.3);
    // 地图内框 + 边界
    pFill(inner.x, inner.y, inner.w, inner.h, 4, 'rgba(255,255,255,0.05)', 'rgba(150,205,255,0.62)', 1.15);
    ctx.save();
    ctx.strokeStyle = 'rgba(150,205,255,0.16)'; ctx.lineWidth = 1;
    for(var g = 1; g < 4; g++){
      var gx = inner.x + inner.w * g / 4, gy = inner.y + inner.h * g / 4;
      ctx.beginPath(); ctx.moveTo(gx, inner.y + 1); ctx.lineTo(gx, inner.y + inner.h - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(inner.x + 1, gy); ctx.lineTo(inner.x + inner.w - 1, gy); ctx.stroke();
    }
    // 四角边界标记
    ctx.strokeStyle = 'rgba(210,235,255,0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    var cl = small ? 4 : 6;
    var cs = [[inner.x, inner.y, 1, 1], [inner.x + inner.w, inner.y, -1, 1], [inner.x, inner.y + inner.h, 1, -1], [inner.x + inner.w, inner.y + inner.h, -1, -1]];
    for(var ci = 0; ci < 4; ci++){
      var c = cs[ci];
      ctx.beginPath(); ctx.moveTo(c[0] + c[2] * cl, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * cl); ctx.stroke();
    }
    ctx.restore();
    // 标记排序：设施/回血/宝箱/事件/撤离/精英/BOSS
    var ord = { facility:1, heal:2, chest:3, event:4, exit:5, elite:6, boss:7 };
    var list = model.markers.slice().sort(function(a, b){ return (ord[a.kind] || 0) - (ord[b.kind] || 0); });
    for(var i = 0; i < list.length; i++){
      var mk = list[i], x = mk.px, y = mk.py, col = mk.color || '#FFD23F';
      ctx.save();
      if(mk.kind === 'facility'){
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(8,10,22,0.9)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, y, small ? 2.3 : 3.2, 0, 6.283); ctx.fill(); ctx.stroke();
        if(!small && mk.glyph){ ctx.fillStyle = '#101322'; ctx.font = '900 5.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(mk.glyph).slice(0, 1), x, y + 0.3); }
      } else if(mk.kind === 'heal'){
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(8,10,22,0.9)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, y, small ? 2.8 : 3.8, 0, 6.283); ctx.fill(); ctx.stroke();
        if(!small){
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 1.7, y); ctx.lineTo(x + 1.7, y); ctx.moveTo(x, y - 1.7); ctx.lineTo(x, y + 1.7); ctx.stroke();
        }
      } else if(mk.kind === 'chest'){
        var cr = small ? 2.7 : 3.6;
        ctx.translate(x, y); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(8,10,22,0.92)'; ctx.lineWidth = 1.2;
        ctx.fillRect(-cr, -cr, cr * 2, cr * 2); ctx.strokeRect(-cr, -cr, cr * 2, cr * 2);
      } else if(mk.kind === 'event'){
        var er = small ? 3.6 : 4.8, pul = 0.5 + 0.5 * Math.sin(G.clock * 6);
        ctx.globalAlpha = 0.35 + 0.3 * pul; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, er + 2 + pul * 1.5, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
        ctx.translate(x, y); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(8,10,22,0.95)'; ctx.lineWidth = 1.2;
        ctx.fillRect(-er, -er, er * 2, er * 2); ctx.strokeRect(-er, -er, er * 2, er * 2);
        ctx.rotate(-Math.PI / 4); ctx.fillStyle = '#0B1020'; ctx.font = '900 ' + (small ? 5.5 : 7) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 0.3);
      } else if(mk.kind === 'exit'){
        var xr = small ? 3 : 4;
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(8,10,22,0.92)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(x - xr, y - xr, xr * 2, xr * 2, 1.5); ctx.fill(); ctx.stroke();
        if(!small){ ctx.fillStyle = '#08131A'; ctx.font = '900 5.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('出', x, y + 0.3); }
      } else if(mk.kind === 'elite'){
        var lr = small ? 2.4 : 3.2;
        ctx.translate(x, y); ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.strokeRect(-lr, -lr, lr * 2, lr * 2);
        ctx.fillStyle = 'rgba(255,159,28,0.55)'; ctx.fillRect(-lr + 1, -lr + 1, lr * 2 - 2, lr * 2 - 2);
      } else if(mk.kind === 'boss'){
        var br = (small ? 3.8 : 5) + 0.8 * Math.sin(G.clock * 7);
        ctx.globalAlpha = 0.32; ctx.fillStyle = '#FF3B30'; ctx.beginPath(); ctx.arc(x, y, br + 3, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#FF3B30'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y, br, 0, 6.283); ctx.fill(); ctx.stroke();
        if(!small){ ctx.fillStyle = '#FFFFFF'; ctx.font = '900 6px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('王', x, y + 0.3); }
      }
      ctx.restore();
    }
    // 玩家朝向箭头
    var px = model.player.x, py = model.player.y, sz = small ? 4.6 : 6.4;
    ctx.save(); ctx.translate(px, py);
    ctx.fillStyle = 'rgba(255,224,102,0.25)'; ctx.beginPath(); ctx.arc(0, 0, sz * 1.85, 0, 6.283); ctx.fill();
    ctx.rotate(model.player.ang || 0);
    ctx.fillStyle = '#FFE066'; ctx.strokeStyle = '#14121F'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sz * 1.3, 0); ctx.lineTo(-sz * 0.82, -sz * 0.78); ctx.lineTo(-sz * 0.4, 0); ctx.lineTo(-sz * 0.82, sz * 0.78); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawMapLegend38(model){
    var lg = model.mm.legend; if(!lg) return;
    var small = model.mm.portrait;
    ctx.save();
    if(lg.compactGrid){
      pFill(lg.x, lg.y, lg.w, lg.h, 7, 'rgba(8,10,22,0.82)', 'rgba(190,215,255,0.46)', 1.0);
      var colW2 = (lg.w - 6) / 2, rowH2 = 11.2;
      for(var gi = 0; gi < 4; gi++){
        var git = lg.items[gi], gx = lg.x + 4 + (gi % 2) * colW2, gy = lg.y + 7.2 + Math.floor(gi / 2) * rowH2;
        ctx.fillStyle = git.color; ctx.font = '900 7.8px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(git.mark, gx, gy + 0.4);
        ctx.fillStyle = '#ECF3FF'; ctx.font = '800 7.8px ' + FONT;
        ctx.fillText(git.label, gx + 8, gy + 0.4);
      }
      ctx.restore(); return;
    }
    var fs = small ? 7.6 : 8.6, rowH = small ? 15 : 17, colW = (lg.w - 6) / 2;
    pFill(lg.x, lg.y, lg.w, lg.h, 8, 'rgba(8,10,22,0.74)', 'rgba(190,215,255,0.42)', 1.1);
    for(var i = 0; i < 4; i++){
      var it = lg.items[i], cx = lg.x + 4 + (i % 2) * colW, cy = lg.y + rowH / 2 + 3 + Math.floor(i / 2) * rowH;
      ctx.fillStyle = it.color; ctx.font = '900 ' + (small ? 9 : 10) + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(it.mark, cx, cy + 0.5);
      ctx.fillStyle = '#ECF3FF'; ctx.font = '800 ' + fs + 'px ' + FONT;
      ctx.fillText(it.label, cx + (small ? 9 : 10), cy + 0.5);
    }
    ctx.restore();
  }

  function drawMapRoute38(model){
    var info = model.route; if(!info) return;
    var mm = model.mm, lines = info.lines || [];
    var col = info.color || '#7FF3FF';
    ctx.save();
    if(mm.portrait){
      // 竖屏手机：窄条放在左上，顶部状态栏下方、任务卡上方，不挡中央视野
      var rw = Math.min(W - 26 - mm.w, 312), rx = 8, ry = 84, rh = 40;
      model.routeRect = { x:rx, y:ry, w:rw, h:rh };
      pFill(rx, ry, rw, rh, 9, 'rgba(8,12,24,0.74)', 'rgba(127,243,255,0.58)', 1.25);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(rx + 4, ry + 6, 3, rh - 12, 1.5); ctx.fill();
      for(var i = 0; i < 3 && i < lines.length; i++){
        pText(lines[i], rx + 11, ry + 9.2 + i * 11.6, i === 0 ? 9.2 : 8.9, i === 0 ? col : (i === 1 ? '#FFFFFF' : '#FFE27A'), rw - 18, 'left', i === 0 ? 900 : 800);
      }
    } else {
      var cw = Math.min(W - 24, Math.max(mm.w, 300));
      var cx = W - (mm.compact ? 10 : 12) - cw, cy = mm.y + mm.h + 6;
      var ch = 16 + lines.length * 13;
      model.routeRect = { x:cx, y:cy, w:cw, h:ch };
      pFill(cx, cy, cw, ch, 10, 'rgba(8,12,24,0.72)', 'rgba(127,243,255,0.55)', 1.25);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(cx + 4, cy + 6, 3, ch - 12, 1.5); ctx.fill();
      for(var j = 0; j < lines.length; j++){
        pText(lines[j], cx + 11, cy + 10.5 + j * 13, j === 0 ? 10.2 : 9.8, j === 0 ? col : (j === 1 ? '#FFFFFF' : '#FFE27A'), cw - 18, 'left', j === 0 ? 900 : 800);
      }
    }
    ctx.restore();
  }

  function drawMapArrows38(model){
    var arrows = model.arrows || [];
    model.arrowRects = [];
    MAP38.arrowRects = model.arrowRects;
    if(!arrows.length) return;
    var mm = model.mm, route = model.route;
    var portrait = mm.portrait;
    // 安全区：桌面避开顶部 HUD + 首局目标条 + 阶段横幅；底部避开武器栏/被动排/技能键
    var left = 34, right = W - 34, topSafe = portrait ? 200 : (mm.compact ? 150 : 170), bottom = H - (portrait ? 132 : 118);
    var dockTop = portrait ? (H - 152) : (H - 132);
    try{
      var wm = (window.v4613Debug && typeof window.v4613Debug.weaponMetrics === 'function') ? window.v4613Debug.weaponMetrics() : null;
      if(wm && isFinite(wm.y)) dockTop = Math.min(dockTop, wm.y - 30 - 8);
    }catch(e){}
    bottom = Math.min(bottom, dockTop - 44);
    var ban = null;
    try{ var hs = (window.__muse37 && typeof window.__muse37.hintState === 'function') ? window.__muse37.hintState() : null; if(hs && hs.lastDrawn) ban = hs.lastDrawn; }catch(e){}
    var cardBottom = 0;
    if(route){ cardBottom = portrait ? 126 : (mm.y + mm.h + 6 + 16 + (route.lines || []).length * 13); }
    if(portrait){
      try{ if(typeof v45TaskCardMetrics === 'function' && G.v45 && G.v45.objectives){ var __tc38 = v45TaskCardMetrics(G.v45, true); if(__tc38) topSafe = Math.max(topSafe, __tc38.y + __tc38.h + 12); } }catch(e){}
    }
    if(cardBottom && topSafe < cardBottom + 24) topSafe = cardBottom + 24;
    if(bottom < topSafe + 70) bottom = Math.min(H - 80, topSafe + 70);
    var cx = W / 2, cy = (topSafe + bottom) / 2;
    var placed = [];
    for(var i = 0; i < arrows.length; i++){
      var t = arrows[i];
      var dx = t.sx - W / 2, dy = t.sy - H / 2;
      var k = Infinity;
      if(dx > 0) k = Math.min(k, (right - cx) / dx); else if(dx < 0) k = Math.min(k, (left - cx) / dx);
      if(dy > 0) k = Math.min(k, (bottom - cy) / dy); else if(dy < 0) k = Math.min(k, (topSafe - cy) / dy);
      if(!isFinite(k) || k <= 0) k = 1;
      var ex = cx + dx * k, ey = cy + dy * k;
      // 避让小地图 / 路线卡
      if(ex > mm.x - 24 && ey < (cardBottom || (mm.y + mm.h + 8)) + 6){ ey = (cardBottom || (mm.y + mm.h + 8)) + 8; }
      ey = clamp(ey, topSafe, bottom); ex = clamp(ex, left, right);
      // 避让当前中央横幅（查岗/阶段/事件等），不压横幅右端
      if(ban && ex > ban.x - 36 && ex < ban.x + ban.w + 36 && ey > ban.y - 36 && ey < ban.y + ban.h + 36){
        var belowY = ban.y + ban.h + 40;
        if(belowY <= bottom) ey = belowY;
        else {
          var aboveY = ban.y - 40;
          if(aboveY >= topSafe) ey = aboveY;
          else ex = (ex < W / 2) ? Math.min(ex, ban.x - 40) : Math.max(ex, ban.x + ban.w + 40);
        }
        ex = clamp(ex, left, right); ey = clamp(ey, topSafe, bottom);
      }
      // 统一避让：小地图/路线卡 / 中央横幅 / 已放置箭头（固定偏移扫描，避免来回振荡重叠）
      var placedXY = null, offs = [0, 60, -60, 120, -120, 180, -180, 240, -240];
      for(var ci = 0; ci < offs.length; ci++){
        var ty = clamp(ey + offs[ci], topSafe, bottom);
        if(ex > mm.x - 24 && ty < (cardBottom || (mm.y + mm.h + 8)) + 6) continue;
        if(mm.legend && ex > mm.legend.x - 22 && ex < mm.legend.x + mm.legend.w + 22 && ty > mm.legend.y - 24 && ty < mm.legend.y + mm.legend.h + 24) continue;
        if(ban && ex > ban.x - 36 && ex < ban.x + ban.w + 36 && ty > ban.y - 36 && ty < ban.y + ban.h + 36) continue;
        var okPos = true;
        for(var pi = 0; pi < placed.length; pi++){ if(Math.hypot(ex - placed[pi].x, ty - placed[pi].y) < 58){ okPos = false; break; } }
        if(okPos){ placedXY = { x:ex, y:ty }; break; }
      }
      if(!placedXY) placedXY = { x:ex, y:ey };
      ex = placedXY.x; ey = placedXY.y;
      placed.push({ x:ex, y:ey });
      var rad = portrait ? 17 : 19;
      var col = t.color || '#7FF3FF', pul = 0.5 + 0.5 * Math.sin(G.clock * 6 + i * 1.3);
      var ang = Math.atan2(t.sy - ey, t.sx - ex);
      ctx.save();
      // 向外箭头
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.fillStyle = col; ctx.strokeStyle = '#14121F'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(rad + 11 + pul * 2, 0); ctx.lineTo(rad + 1, -8.5); ctx.lineTo(rad + 1, 8.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // 圆形徽章
      ctx.globalAlpha = 0.22 + 0.14 * pul; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, rad + 5 + pul * 3, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(12,13,28,0.92)'; ctx.beginPath(); ctx.arc(ex, ey, rad - 2, 0, 6.283); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ex, ey, rad - 2, 0, 6.283); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '900 ' + (t.kind === 'boss' ? 14 : 12.5) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.kind === 'boss' ? '王' : t.glyph, ex, ey + 0.5);
      // 距离胶囊
      var dm = Math.max(1, Math.round(t.dist / 10));
      var dtxt = dm + 'm';
      var tw = pTextWidth38(dtxt, 10, 900) + 14;
      var ly = ey + rad + 13; if(ly > bottom + 30) ly = ey - rad - 13;
      ly = clamp(ly, topSafe - 6, Math.min(H - 10, bottom + rad + 20));
      var lx = clamp(ex, left + tw / 2, right - tw / 2);
      ctx.fillStyle = 'rgba(12,13,28,0.94)'; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
      rr(lx - tw / 2, ly - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(dtxt, lx, ly + 0.5);
      ctx.restore();
      model.arrowRects.push({ kind:t.kind, glyph:t.glyph, name:t.name, dist:dm, x:ex, y:ey, r:rad, lx:lx, ly:ly, label:dtxt });
    }
  }
  function pTextWidth38(txt, fs, weight){
    try{ ctx.save(); ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT; var w = ctx.measureText(String(txt)).width; ctx.restore(); return w; }catch(e){ return String(txt).length * fs * 0.6; }
  }

  function mapOverlayDraw38(){
    MAP38.last = null;
    if(typeof MODE === 'undefined' || MODE !== 'playing') return;
    if(typeof G === 'undefined' || !G || !G.player) return;
    var v = G.v45 || null;
    if(v){
      if(typeof V45_UI !== 'undefined' && V45_UI && V45_UI.overlay) return;
      if(v.finished) return;
    } else {
      try{
        if(typeof v46GetActiveModal === 'function' && v46GetActiveModal()) return;
        if(typeof v4613BlockingOverlay === 'function' && v4613BlockingOverlay()) return;
      }catch(e){}
      if(G.v46 && (G.v46.modal || G.v46.paused)) return;
      if(G.gemHint && G.gemHint.modal) return;
      try{ if(typeof v4613SimpleMode === 'function' && v4613SimpleMode()) return; }catch(e){}
    }
    var model = mapModel38(); if(!model) return;
    MAP38.last = model;
    ctx.save();
    try{ drawMapMinimap38(model); }catch(e){ drawErr('drawMinimap', e); }
    try{ drawMapLegend38(model); }catch(e){ drawErr('drawLegend', e); }
    try{ drawMapRoute38(model); }catch(e){ drawErr('drawRoute', e); }
    try{ drawMapArrows38(model); }catch(e){ drawErr('drawArrows', e); }
    ctx.restore();
  }

  // 覆盖功能区世界绘制：常驻标签 + 靠近展开说明 + 冷却秒数（回差防闪烁）
  try{ drawFacilitiesWorld = drawFacilitiesWorld38; }catch(e){ drawErr('overrideFacilities', e); }
  // 竖屏手机 V4.5 路线条占用顶部 84~122，任务卡下移避免重叠
  try{
    if(typeof v45TaskCardMetrics === 'function'){
      var __p38TaskMetrics = v45TaskCardMetrics;
      v45TaskCardMetrics = function(v, mob){
        var r = __p38TaskMetrics(v, mob);
        try{
          if(mob && W < 640 && r && routeInfo38(v)){ r.y = Math.max(r.y, 128); }
          if(r && typeof P38_V45_EXTRA === 'number'){ r.h += P38_V45_EXTRA; r._extra38 = P38_V45_EXTRA; }
        }catch(e){}
        return r;
      };
    }
  }catch(e){ drawErr('wrapTaskMetrics', e); }

  /* ==========================================================================
   * P1-4-1 局内任务卡：左上加任务卡（经典/旧模式），V4.5 任务卡补充进度条/奖励/下一目标
   * ========================================================================== */
  var P38_V45_EXTRA = 52;
  var TASK38 = { last:null, v45:null };
  function fmtClock38(sec){
    sec = Math.max(0, Math.ceil(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function p38LegacyReward(modeId, extra){
    var map = {
      rich:   '通关 +G80 · 金币 ×3 · 每 10 秒利息',
      moyu:   '通关 +G80 · 摸鱼点回血并增伤 15%',
      hell:   '通关 +G150 · 金币 ×1.5',
      endless:'每轮 +G25 · 无尽排行积分',
      daily:  '每日首局祝福：伤害 +10% · 通关记入今日最佳'
    };
    var base = map[modeId] || '通关 +G80 · 局内金币照常结算';
    return extra ? (base + ' · 每日首局祝福：伤害 +10%') : base;
  }
  function taskLayout38(withNewbie){
    var portrait = W < 640 && H >= 540;
    var x, y, w;
    if(portrait){ x = 8; y = 182; w = Math.min(216, W - 104); }
    else if(W < 640){ x = 8; y = 86; w = Math.max(180, Math.min(212, W - 84)); }
    else { x = 12; y = H < 540 ? 78 : 88; w = Math.min(258, Math.round(W * 0.235)); }
    var h = withNewbie ? 102 : 90;
    return { x:x, y:y, w:w, h:h };
  }
  function classicTaskInfo38(){
    var c = G && G.v46 && G.v46.classic;
    if(!c || !c.active || G.modeId !== 'normal' || G.isDaily || G.isChallenge) return null;
    var stages = V46_CLASSIC.stages || [], t = Number(G.t) || 0;
    var idx = clamp(c.stageIndex || 0, 0, stages.length - 1);
    var st = stages[idx] || stages[0];
    var goalShort = ['活过 45 秒','活到 1:30','击败 KPI 审判官','活到 3:20','活到 4:10','活到 4:30'];
    var objectives = ['存活并熟悉工位 · 活过 45 秒','撑过主管突击 · 存活到 1:30','击败 KPI 审判官 0/1','顶住甲方围剿 · 存活到 3:20','熬过全员暴走 · 存活到 4:10','活到 4:30 · BOSS 周一降临'];
    var bossOn = !!(c.bossStarted || (G.boss && !G.boss.dead && t >= 270));
    var out;
    if(bossOn){
      var b = G.boss && !G.boss.dead ? G.boss : null;
      var hpK = b ? clamp(b.hp / Math.max(1, b.maxHp || 1), 0, 1) : 0;
      out = { title:'任务 · 终极 BOSS', objective:'击败终极周一 · 最后的加班', ratio:1 - hpK, remain:'BOSS 剩 ' + Math.round(hpK * 100) + '%', reward:'通关奖励 G+80 · 通关战绩与解锁', next:'下阶段：击败后通关结算', accent:'#FF5B5B' };
    } else {
      var killed = !!(c.eliteKills && c.eliteKills.kpi);
      var obj = objectives[idx] || objectives[0];
      if(idx === 2) obj = '击败 KPI 审判官 ' + (killed ? '1/1' : '0/1');
      var ratio = clamp((t - st.start) / Math.max(1, st.end - st.start), 0, 1);
      var remain = '剩 ' + Math.ceil(Math.max(0, st.end - t)) + 's';
      if(idx === 2){
        if(killed){ ratio = 1; remain = '已击败 ✓'; }
        else if(t < 120){ remain = '剩 ' + Math.ceil(120 - t) + 's 登场'; }
        else { remain = '剩 ' + Math.ceil(Math.max(0, st.end - t)) + 's'; }
      }
      var rInfo = null;
      try{ rInfo = V46_CLASSIC.rewardsInfo[idx === 5 ? 260 : st.end]; }catch(e){}
      var reward = rInfo ? ((idx === 5 ? '终极战前补给：' : '') + rInfo.desc) : '阶段奖励';
      var nx = stages[idx + 1];
      var next = nx ? ('下阶段：' + nx.id + '/6 ' + nx.name + '（' + goalShort[idx + 1] + '）') : '下阶段：终极周一 BOSS（击败通关）';
      out = { title:'任务 ' + (idx + 1) + '/6 · ' + st.name, objective:obj, ratio:ratio, remain:remain, reward:reward, next:next, accent:st.color || '#FFD23F' };
    }
    var rect = taskLayout38(false);
    out.kind = 'classic'; out.stageIndex = idx; out.stageCount = 6; out.stage = st.name; out.goalShort = goalShort[idx] || ''; out.newbie = null; out.rect = rect; out.x = rect.x; out.y = rect.y; out.w = rect.w; out.h = rect.h; out.visible = true;
    return out;
  }
  function legacyTaskInfo38(){
    var t = Number(G.t) || 0;
    var modeId = G.modeId || 'normal';
    var modeName = modeName38(modeId);
    var boss = (G.boss && !G.boss.dead) ? G.boss : null;
    var endlessOn = !!(G.endlessStarted || (modeId === 'endless' && G.bossFalling && G.bossFalling.continue));
    var out;
    if(endlessOn){
      out = { title:modeName + ' · 本局任务', objective:'无尽加班：尽量存活并清怪', ratio:1, remain:'已存活 ' + fmtClock38(t), reward:p38LegacyReward('endless'), next:'下阶段：无尽刷新 · 越来越强', accent:'#FF6B35' };
    } else if(boss){
      var hpK = clamp(boss.hp / Math.max(1, boss.maxHp || 1), 0, 1);
      out = { title:modeName + ' · 本局任务', objective:'击败「周一」BOSS', ratio:1 - hpK, remain:'BOSS 剩 ' + Math.round(hpK * 100) + '%', reward:p38LegacyReward(modeId, false), next:'下阶段：击败后通关结算', accent:'#FF5B5B' };
    } else {
      out = { title:modeName + ' · 本局任务', objective:(G.isDaily ? '每日挑战：' : '') + '存活到 2:30 迎战「周一」', ratio:clamp(t / 150, 0, 1), remain:'距周一登场 剩 ' + Math.ceil(Math.max(0, 150 - t)) + 's', reward:p38LegacyReward(modeId, !!G.isDaily), next:'下阶段：周一 BOSS · 击败通关', accent:'#FFD23F' };
    }
    var rect = taskLayout38(false);
    out.kind = 'legacy'; out.rect = rect; out.x = rect.x; out.y = rect.y; out.w = rect.w; out.h = rect.h; out.visible = true;
    return out;
  }
  function taskCardInfo38(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.player) return { visible:false, mode:(typeof MODE !== 'undefined' ? MODE : '') };
      if(G.v45) return v45TaskInfo38();
      var info = classicTaskInfo38() || legacyTaskInfo38();
      TASK38.last = info;
      return info;
    }catch(e){ return { visible:false, err:String(e) }; }
  }
  function drawTaskCard38(info){
    if(!info || !info.visible) return;
    var r = info.rect, x = r.x, y = r.y, w = r.w, h = r.h, accent = info.accent || '#FFD23F';
    var newbie = info.newbie;
    ctx.save();
    pFill(x, y, w, h, 12, 'rgba(9,13,26,0.90)', 'rgba(255,255,255,0.18)', 1.3);
    pFill(x + 1, y + 8, 3.4, h - 16, 1.7, accent, null, 0);
    // header
    ctx.beginPath(); ctx.arc(x + 15, y + 14, 3.2, 0, 6.283); ctx.fillStyle = accent; ctx.fill();
    pText(info.title, x + 22, y + 14.5, 9.8, accent, w - 86, 'left', 900);
    pText(info.remain || '', x + w - 9, y + 14.5, 9.4, '#FFE9A8', 74, 'right', 900);
    // objective
    pText(info.objective || '', x + 10, y + 31, 11.2, '#FFFFFF', w - 20, 'left', 900);
    // progress bar
    var bx = x + 10, by = y + 38, bw = w - 20, bh = 6, ratio = clamp(info.ratio || 0, 0, 1);
    pFill(bx, by, bw, bh, 3, 'rgba(255,255,255,0.14)', null, 0);
    if(ratio > 0){ pFill(bx, by, Math.max(4, bw * ratio), bh, 3, ratio >= 0.999 ? '#34D399' : accent, null, 0); }
    // reward
    pText('奖励：' + (info.reward || '本局奖励'), x + 10, y + 55, 9.3, '#FFE066', w - 20, 'left', 800);
    // next
    pText((info.next && info.next.indexOf('下阶段') === 0 ? info.next : ('下一阶段：' + (info.next || '继续推进'))), x + 10, y + 69, 9.2, '#B9C8DD', w - 20, 'left', 700);
    ctx.restore();
  }
  function v45ObjRatio38(o, v){
    if(!o) return 0;
    if(o.done) return 1;
    var total = o._countTotal || o._total || o.count || 1;
    if(o.type === 'survive' || o.type === 'defend') return clamp((o.elapsed || 0) / Math.max(1, total), 0, 1);
    if(o.type === 'escort') return clamp((o._progress || 0) / 100, 0, 1);
    if(o.type === 'escape') return o._unlocked ? 0.5 : 0;
    if(o.type === 'boss'){
      var b = (v && v.bossV45) || G.boss;
      if(b && !b.dead && o.bossId && b.v45BossId === o.bossId) return 1 - clamp(b.hp / Math.max(1, b.maxHp || 1), 0, 1);
      return 0;
    }
    return clamp((o._progress || 0) / Math.max(1, total), 0, 1);
  }
  function v45ObjRemain38(o, v){
    if(!o) return '';
    if(o.done) return '已完成 ✓';
    var total = o._countTotal || o._total || o.count || 1;
    if(o.type === 'survive' || o.type === 'defend') return '剩 ' + Math.ceil(Math.max(0, total - (o.elapsed || 0))) + ' 秒';
    if(o.type === 'escort') return '剩 ' + Math.max(0, 100 - Math.floor(o._progress || 0)) + '%';
    if(o.type === 'escape') return o._unlocked ? '进入区域' : '等待前置目标';
    if(o.type === 'boss'){
      var b = (v && v.bossV45) || G.boss;
      if(b && !b.dead && o.bossId && b.v45BossId === o.bossId) return 'BOSS 剩 ' + Math.round(clamp(b.hp / Math.max(1, b.maxHp || 1), 0, 1) * 100) + '%';
      return '还差 1 个';
    }
    return '还差 ' + Math.max(0, total - (o._progress || 0)) + ' 个';
  }
  function v45TaskReward38(v){
    if(!v) return '';
    try{
      if(v.mode === 'rush'){
        var idx = (v.rush && v.rush.index) || 0;
        var R = (typeof rushRewardOf === 'function') ? rushRewardOf(idx) : null;
        if(R){
          var rp = [];
          if(R.gold > 0) rp.push('金币 +' + R.gold);
          if(R.mastery > 0) rp.push('熟练度 +' + R.mastery);
          if(R.shards > 0) rp.push('皮肤碎片 +' + R.shards); else rp.push('碎片整链完成发放');
          return rp.join(' · ');
        }
        return '本场胜利结算 · 路线补给三选一';
      }
      if(v.mode === 'dungeon'){
        var ri = routeInfo38(v);
        var cr = ri && ri.current && ri.current.reward;
        return cr ? ('清完本间：' + cr) : '清完 4 间秘境通关结算';
      }
      var cfg = v.cfg || {}, rw = cfg.rewards || {}, rec = null;
      try{ rec = v45StageRec(v.stageId, false); }catch(e){}
      var first = !(rec && rec.cleared);
      if(first && rw.first){
        var rt = (typeof V45_ROUTES !== 'undefined' && V45_ROUTES[v.routeId]) || { goldMul:1 };
        var parts = [], gold = Math.round((rw.first.gold || 0) * (rt.goldMul || 1));
        if(gold > 0) parts.push('金币 +' + gold);
        if(rw.first.mastery) parts.push('熟练度 +' + rw.first.mastery);
        if(rw.first.skinShard) parts.push('皮肤碎片 +' + rw.first.skinShard);
        if(rw.first.storyFrag) parts.push('剧情碎片 +' + rw.first.storyFrag);
        if(parts.length) return '首通 ' + parts.join(' · ');
      }
      if(rw.repeat) return '重复通关：金币 +' + (rw.repeat.gold || 6) + ' · 熟练度 +' + (rw.repeat.mastery || 1);
      return '通关结算：金币 + 熟练度';
    }catch(e){ return '通关结算：金币 + 熟练度'; }
  }
  function v45TaskNext38(v, primary){
    if(!v) return '';
    try{
      var oi = v.objectives ? v.objectives.indexOf(primary) : -1;
      if(primary && !primary.done && oi >= 0 && v.objectives[oi + 1]) return '下一目标：' + v.objectives[oi + 1].label;
      if(v.mode === 'story' || v.mode === 'hidden'){
        var list = (typeof V45_ALL_LIST !== 'undefined') ? V45_ALL_LIST : [];
        var i = list.indexOf(v.stageId), nid = (i >= 0 && i < list.length - 1) ? list[i + 1] : null;
        if(nid){ var nc = (typeof V45_STAGES !== 'undefined' && V45_STAGES[nid]) || null; return '下一关：' + (nc ? nc.name : nid); }
        return '最后一关 · 完成后通关结算';
      }
      var ri = routeInfo38(v);
      if(v.mode === 'dungeon'){
        if(ri && ri.next){
          if(ri.next.branch) return '下一间：' + ri.next.options.map(function(o){ return o.typeName; }).join(' / ') + '（二选一）';
          return '下一间：' + ri.next.typeName + ' · 风险 ' + ri.next.risk;
        }
        return '最后一间 · 击败 BOSS 通关';
      }
      if(v.mode === 'rush'){
        if(ri && ri.next) return '下一位：' + ri.next.name + '（第 ' + (ri.step + 1) + '/3 场）';
        return '最终场 · 击败即整链结算';
      }
    }catch(e){}
    return '继续完成当前目标';
  }
  function v45TaskInfo38(){
    var v = G && G.v45;
    if(!v || !v.objectives) return { visible:false, kind:'v45' };
    var primary = null;
    for(var i = 0; i < v.objectives.length; i++){ if(!v.objectives[i].done){ primary = v.objectives[i]; break; } }
    if(!primary) primary = v.objectives[v.objectives.length - 1] || null;
    var r = null; try{ r = v45TaskCardMetrics(v, W < 620); }catch(e){}
    var hc = W < 640 ? 12 : 6; // mobile route card y already y=128; header offset for extra
    var extraY = r ? (r.y + r.h - P38_V45_EXTRA) : 0;
    var out = {
      visible:true, kind:'v45', mode:v.mode || 'story', title:'主线目标', doneCount:0, totalCount:(v.objectives || []).length,
      objective:primary ? primary.label : '完成关卡目标', objectiveDone:!!(primary && primary.done),
      progressText:primary ? v45ObjText(primary) : '', ratio:primary ? v45ObjRatio38(primary, v) : 0,
      remain:primary ? v45ObjRemain38(primary, v) : '', reward:v45TaskReward38(v), next:v45TaskNext38(v, primary),
      x:r ? r.x : 8, y:r ? r.y : 90, w:r ? r.w : 300, h:r ? r.h : 60, extraY:extraY, extraH:P38_V45_EXTRA
    };
    try{ for(var k = 0; k < v.objectives.length; k++){ if(v.objectives[k].done) out.doneCount++; } }catch(e){}
    // 同步 v45 收集物的方向引导边界（卡片高度已增大，v45DrawObjectiveGuides 使用同一 metrics）
    TASK38.v45 = out;
    return out;
  }
  function drawV45TaskExtra38(){
    var info = v45TaskInfo38(); if(!info || !info.visible || !G || !G.v45) return;
    var v = G.v45; if(v.finished) return;
    var x = info.x, y = info.extraY, w = info.w, h = info.extraH;
    var accent = v.cfg && v.cfg.hidden ? '#C4B5FD' : '#7FF3FF';
    ctx.save();
    pFill(x + 2, y + 1, w - 4, h - 5, 8, 'rgba(12,25,42,0.92)', 'rgba(127,243,255,0.28)', 1);
    // row 1 current objective + remaining
    pText('当前目标：' + info.objective, x + 9, y + 11, 9.4, '#F2FBFF', w - 76, 'left', 900);
    pText(info.remain || '', x + w - 8, y + 11, 8.8, '#FFE066', 64, 'right', 900);
    // bar
    var bx = x + 9, by = y + 18, bw = w - 18, bh = 4.5, ratio = clamp(info.ratio || 0, 0, 1);
    pFill(bx, by, bw, bh, 2.25, 'rgba(255,255,255,0.14)', null, 0);
    if(ratio > 0) pFill(bx, by, Math.max(3, bw * ratio), bh, 2.25, ratio >= 0.999 ? '#34D399' : accent, null, 0);
    pText('完成奖励：' + info.reward, x + 9, y + 31, 8.7, '#FFE066', w - 18, 'left', 800);
    pText(info.next || '', x + 9, y + 43, 8.5, '#B8D4E8', w - 18, 'left', 700);
    ctx.restore();
  }

  /* ==========================================================================
   * P1-4-2 事件：触发条件/进度/离开范围提示 + 完成奖励构成播报
   * ========================================================================== */
  var EV38 = { lastReward:null, lastEnd:null };
  try{
    var koiDef = (typeof V46_EVENT_MAP !== 'undefined' && V46_EVENT_MAP) ? V46_EVENT_MAP.koi_wish : null;
    if(koiDef){
      koiDef.goal = 3; koiDef.radius = 110;
      koiDef.desc = '站进锦鲤圈许愿 3 秒：回血并拿金币与经验';
    }
  }catch(e){}
  function eventRewardPreview38(def){
    def = def || {}; var rw = def.reward || {}; var parts = [];
    if(rw.gold) parts.push('金币 +' + rw.gold);
    if(rw.heal) parts.push('回血 ' + Math.round(rw.heal * 100) + '%');
    if(rw.xp) parts.push('经验 +' + rw.xp);
    if(rw.item) parts.push('随机道具 ×1');
    return parts.length ? parts.join(' · ') : '本事件无额外奖励';
  }
  function eventConditionText38(ev){
    var def = ev.def || {}, rw = def.reward || {};
    if(def.kind === 'stay'){
      var koi = def.id === 'koi_wish';
      return (koi ? '触发条件：站进锦鲤圈停留 ' : '触发条件：站进摸鱼圈停留 ') + (ev.goal || 3) + ' 秒（离开暂停）';
    }
    if(def.kind === 'collect' || def.kind === 'pickup') return '触发条件：' + (def.desc || ('收集 ' + (def.label || '物品') + ' ' + (ev.goal || def.count || 1) + ' 个'));
    if(def.kind === 'kill') return '触发条件：' + (def.desc || ('击败 ' + (def.label || '目标') + ' ' + (ev.goal || def.count || 1) + ' 个'));
    return '触发条件：' + (def.desc || '完成事件目标');
  }
  try{
    if(typeof v46GrantEventReward === 'function'){
      var __p38GrantEventReward = v46GrantEventReward;
      v46GrantEventReward = function(def, extra){
        var p = (typeof G !== 'undefined' && G) ? G.player : null;
        var rw = (def && def.reward) || {}, extraGold = (extra && extra.bonusGold) || 0;
        var res = __p38GrantEventReward.apply(this, arguments);
        try{
          var parts = [], actualGold = 0, wantHeal = 0;
          if(rw.gold || extraGold){
            var raw = (rw.gold || 0) + extraGold;
            actualGold = Math.round(raw * ((p && p.goldMul) || 1));
            parts.push('金币 +' + actualGold);
          }
          if(rw.heal){ wantHeal = Math.round((p ? p.maxHp : 0) * rw.heal); if(wantHeal > 0) parts.push('回血 +' + wantHeal); }
          if(rw.xp) parts.push('经验 +' + rw.xp);
          if(rw.item) parts.push('随机道具 ×1');
          var info = { text:parts.length ? parts.join(' · ') : '本事件无额外奖励', parts:parts, gold:actualGold, heal:wantHeal, xp:rw.xp || 0, item:!!rw.item };
          var s = (typeof v46State === 'function') ? v46State() : null;
          if(s && s.event) s.event._p38Reward = info;
          EV38.lastReward = { id:def && def.id, name:def && def.name, info:info, at:Date.now() };
        }catch(e){}
        return res;
      };
    }
    if(typeof v46EndEvent === 'function'){
      var __p38EndEvent = v46EndEvent;
      v46EndEvent = function(success, reason){
        var s0 = (typeof v46State === 'function') ? v46State() : null;
        var ev0 = s0 && s0.event;
        var res = __p38EndEvent.apply(this, arguments);
        try{
          var s = (typeof v46State === 'function') ? v46State() : null;
          var info = ev0 && ev0._p38Reward ? ev0._p38Reward : null;
          if(success){
            var txt = info ? ('奖励：' + info.text) : '奖励：本事件未记录到额外奖励';
            if(s && s.eventToast){
              s.eventToast.reward = txt; s.eventToast.rewardInfo = info || null;
              s.eventToast.life = 3.6; s.eventToast.dur = 3.6;
            }
            EV38.lastEnd = { id:ev0 && ev0.id, name:ev0 && ev0.def && ev0.def.name, success:true, reason:reason || '', reward:txt, at:Date.now() };
          } else {
            if(s && s.eventToast){
              s.eventToast.reward = '未完成 · 本事件未发放奖励'; s.eventToast.rewardInfo = null;
              s.eventToast.life = 3.0; s.eventToast.dur = 3.0;
            }
            EV38.lastEnd = { id:ev0 && ev0.id, name:ev0 && ev0.def && ev0.def.name, success:false, reason:reason || '', reward:'未完成 · 本事件未发放奖励', at:Date.now() };
          }
        }catch(e){}
        return res;
      };
    }
  }catch(e){ drawErr('wrapEvent', e); }
  function eventInfo38(){
    try{
      if(typeof G === 'undefined' || !G || !G.v46 || MODE !== 'playing') return { visible:false };
      var s = G.v46, ev = s.event || null;
      if(ev){
        var z = ev.zone, p = G.player;
        var inZone = null;
        if(z && p){ var dx = p.x - z.x, dy = p.y - z.y; inZone = (dx * dx + dy * dy) <= z.r * z.r; }
        if(z && inZone !== null){
          var was = ev._p38InZone;
          if(was === true && inZone === false && ev.progress > 0 && ev.progress < ev.goal){
            ev._p38LeftAt = nowMs(); ev._p38LeftCount = (ev._p38LeftCount || 0) + 1;
          }
          if(inZone === true) ev._p38WasIn = true;
          ev._p38InZone = inZone;
        }
        return { visible:true, state:'running', id:ev.id, name:ev.def.name, goal:ev.goal, progress:ev.progress, stayT:ev.stayT, dur:ev.dur, t:ev.t, zone:!!z, inZone:inZone, wasIn:!!ev._p38WasIn, leftNotice:!!ev._p38LeftAt && (nowMs() - ev._p38LeftAt < 2200), leftCount:ev._p38LeftCount || 0, condition:eventConditionText38(ev), rewardPreview:'奖励：' + eventRewardPreview38(ev.def) };
      }
      var ft = s.eventToast || null;
      return { visible:!!ft, state:ft ? 'toast' : 'none', toast:ft ? { text:ft.text, reward:ft.reward || '', color:ft.color, life:ft.life } : null, lastReward:EV38.lastReward, lastEnd:EV38.lastEnd };
    }catch(e){ return { visible:false, err:String(e) }; }
  }
  function eventOverlayDraw38(){
    try{
      if(typeof G === 'undefined' || !G || !G.v46 || MODE !== 'playing') return;
      var s = G.v46;
      if(typeof v46GetActiveModal === 'function' && v46GetActiveModal()) return;
      if(s.modal || s.paused) return;
      if(!(s.event)) return;
      if(typeof v46HudEventRect !== 'function') return;
      var info = eventInfo38();
      var r = v46HudEventRect();
      var x = r.x, w = r.w, y = r.y - 36, h = 32;
      ctx.save();
      if(info.state === 'running' && s.event){
        var ev = s.event, def = ev.def || {}, accent = def.color || '#FFD23F';
        var outside = !!(ev.zone && ev._p38WasIn && info.inZone === false && ev.progress > 0 && ev.progress < ev.goal);
        var panelFill = outside ? 'rgba(42,22,10,0.94)' : 'rgba(12,14,30,0.92)';
        var panelStroke = outside ? '#FFB020' : 'rgba(255,255,255,0.22)';
        pFill(x, y, w, h, 10, panelFill, panelStroke, 1.4);
        var line1;
        if(outside) line1 = '已离开范围 · 进度暂停（' + Math.min(ev.goal, ev.stayT).toFixed(1) + '/' + ev.goal + 's）· 回到圈内继续';
        else line1 = info.condition;
        pText(line1, x + 10, y + 10.5, 8.8, outside ? '#FFD08A' : '#DDE7FF', w - 20, 'left', 800);
        pText(info.rewardPreview, x + 10, y + 23, 8.6, '#FFE066', w - 20, 'left', 800);
        if(outside && ev._p38LeftAt && (nowMs() - ev._p38LeftAt) < 2200){
          // 刚离开时给边框闪烁，不往中央横幅叠字
          pFill(x, y, w, 2.2, 1.1, '#FFB020', null, 0);
        }
      }
      ctx.restore();
    }catch(e){ drawErr('eventOverlay', e); }
  }

  /* ==========================================================================
   * P1-4-3 每日挑战页：今日规则/最佳成绩/奖励/完成状态，种子改名今日编号
   * ========================================================================== */
  function dailyRulePills38(dc, maxW){
    var out = [], rx = 58, row = 0;
    try{
      ctx.save();
      for(var i = 0; i < (dc.rules || []).length; i++){
        var rd = dailyRuleDef(dc.rules[i]); if(!rd) continue;
        var txt = rd.glyph + ' ' + rd.name;
        ctx.font = '800 11px ' + FONT;
        var cw = Math.min(maxW - 12, Math.ceil(ctx.measureText(txt).width) + 16);
        if(rx + cw > maxW){ row++; rx = 12; }
        out.push({ text:txt, x:rx, row:row, w:cw });
        rx += cw + 5;
      }
      ctx.restore();
    }catch(e){}
    return out;
  }
  function dailyPanelRect38(){
    var w = Math.min(600, W - 26);
    var rows = 1;
    try{ var arr = dailyRulePills38(dailyChallengeDef(), w - 24); for(var i = 0; i < arr.length; i++) rows = Math.max(rows, arr[i].row + 1); }catch(e){}
    var h = 134 + rows * 21;
    return { x:W / 2 - w / 2, y:84, w:w, h:h };
  }
  function dailyRows38(){
    var pr = dailyPanelRect38();
    var top = pr.y + pr.h + 8, bottom = H - 78, gap = 10, w = Math.min(600, W - 26);
    var h = Math.min(98, Math.max(48, (bottom - top - gap * 2) / 3));
    var totalH = h * 3 + gap * 2, sy = top + Math.max(0, (bottom - top - totalH) / 2);
    return [0, 1, 2].map(function(i){ return { x:W / 2 - w / 2, y:sy + i * (h + gap), w:w, h:h }; });
  }
  function dailyState38(){
    try{
      var dc = dailyChallengeDef(), db = dailyBest(dc.date), d = dailyGet(); var tasks = Array.isArray(d.tasks) ? d.tasks : [];
      var doneN = tasks.filter(function(t){ return t && t.done; }).length;
      var sum = 0;
      for(var i = 0; i < tasks.length && i < 3; i++){ var def = dailyTaskDef(tasks[i].id); if(def) sum += def.reward || 0; }
      var rules = (dc.rules || []).map(function(id){ var r = dailyRuleDef(id); return r ? (r.glyph + ' ' + r.name) : ''; }).filter(Boolean);
      var best = db && db.best ? db.best : null;
      var bestText = best ? ('存活 ' + fmtTime(best.time || 0) + ' · 击杀 ' + (best.kills || 0) + ' · 分数 ' + (best.score || 0)) : '尚未挑战 · 今日首局即可记录最佳成绩';
      var dparts = String(dc.date || '').split('-');
      var dateLabel = dparts.length >= 3 ? ((parseInt(dparts[1], 10) || 1) + '月' + (parseInt(dparts[2], 10) || 1) + '日') : '今日';
      return {
        date:dc.date, code:dateLabel, theme:(THEMES[dc.theme] && THEMES[dc.theme].name) || dc.theme || '',
        rules:rules, doneN:doneN, total:3, taskRewardTotal:sum,
        rewardText:'今日首局祝福：伤害 +10%（自动生效） · 3 项工单共 +G' + sum,
        bestText:bestText, challenged:!!best, challengeState:best ? '已挑战' : '未挑战',
        taskState:doneN >= 3 ? '今日工单已全部完成 ✓' : ('今日工单 ' + doneN + '/3'),
        panel:dailyPanelRect38(), rows:dailyRows38()
      };
    }catch(e){ return { err:String(e), panel:dailyPanelRect38() }; }
  }
  function drawDailyPage38(){
    try{ if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'daily' && document.body) document.body.classList.add('v42-hide-bar'); }catch(e){}
    drawBackBtn();
    drawPageTitle('每日挑战', '每日 0:00 刷新 · 距下次刷新 ' + dailyLeftStr() + ' · 今日首局限定祝福 +10% 伤害');
    var d = dailyGet(), rs = dailyRows();
    var taskList = Array.isArray(d.tasks) ? d.tasks : [];
    var doneN = taskList.filter(function(t){ return t && t.done; }).length;
    var dc = dailyChallengeDef(), pr = dailyPanelRect(), sb = dailyStartBtn(), st = dailyState38();
    var db = dailyBest(dc.date), best = db && db.best ? db.best : null;
    // 今日规则/奖励/最佳/状态面板（分享按钮由 muse34 右上叠加；开始按钮右下）
    uiPanel(pr.x, pr.y, pr.w, pr.h, 16, { fill:'rgba(35,31,60,0.94)', stroke:uiHexA(UI.GOLD, 0.55), lw:1.8 });
    uiPill('每日挑战 · ' + st.code, pr.x + 12, pr.y + 9, UI.GOLD, { fs:10, h:21, px:10, fill:'#241C12' });
    // 规则 pills
    uiCenterText('今日规则', pr.x + 12, pr.y + 46.5, 42, 800, 9.5, UI.MUTED, 'left');
    var pills = dailyRulePills38(dc, pr.w - 24);
    for(var i = 0; i < pills.length; i++){
      var pl = pills[i];
      uiPill(pl.text, pr.x + pl.x, pr.y + 36 + pl.row * 21, UI.CYAN, { fs:10.5, h:19, px:7, w:pl.w, fill:'rgba(72,200,232,0.12)' });
    }
    var rowsN = 1; for(var r0 = 0; r0 < pills.length; r0++) rowsN = Math.max(rowsN, pills[r0].row + 1);
    var ty = pr.y + 36 + rowsN * 21 + 6;
    uiCenterText('今日奖励：' + st.rewardText, pr.x + 12, ty + 7, pr.w - 24, 700, 10.0, '#FFE066', 'left');
    uiCenterText('最佳成绩：' + st.bestText + (st.theme ? ' · 主题 ' + st.theme : ''), pr.x + 12, ty + 23, pr.w - 24, 700, 9.8, best ? UI.GOLD : UI.MUTED, 'left');
    uiCenterText('完成状态：今日挑战 ' + st.challengeState + ' · ' + st.taskState, pr.x + 12, ty + 39, pr.w - 24, 800, 9.9, doneN >= 3 ? UI.GREEN : UI.SUB, 'left');
    uiButton(sb, best ? '再战今日挑战' : '开始今日挑战', 'primary', 12.5, { r: 10 });
    // 3 条今日工单
    for(var j = 0; j < 3 && j < rs.length; j++){
      var r = rs[j], task = taskList[j]; if(!task) continue; var def = dailyTaskDef(task.id); if(!def) continue;
      var done = task.done, k = clamp(task.prog / def.target, 0, 1);
      uiPanel(r.x, r.y, r.w, r.h, 16, { fill: done ? 'rgba(64,201,154,0.09)' : 'rgba(35,31,60,0.92)', stroke: done ? uiHexA(UI.GREEN, 0.6) : 'rgba(255,255,255,0.1)', lw: 1.5 });
      var br = Math.min(21, r.h * 0.28); uiBadge(def.glyph, r.x + 16 + br, r.y + r.h * 0.36, br, done ? UI.GREEN : def.color, br * 1.02);
      var tx = r.x + 16 + br * 2 + 12, tw = r.w - (tx - r.x) - 78;
      uiCenterText(def.text, tx, r.y + r.h * 0.3, tw, 900, Math.min(15, r.h * 0.24), done ? UI.GREEN : UI.TEXT, 'left');
      uiCenterText('进度 ' + Math.min(task.prog, def.target) + ' / ' + def.target, tx, r.y + r.h * 0.56, tw, 700, Math.min(12, r.h * 0.19), UI.SUB, 'left');
      uiBar(tx, r.y + r.h * 0.72, Math.max(60, tw - 12), Math.max(8, Math.min(11, r.h * 0.14)), k, done ? UI.GREEN : UI.CYAN, done ? '#7CE8BC' : UI.PURPLE, 'rgba(0,0,0,0.38)');
      uiPill(done ? '已完成 +G' + def.reward : '+G' + def.reward, r.x + r.w - 74, r.y + r.h / 2 - 12, done ? UI.GREEN : UI.GOLD, { fs: Math.min(12.5, r.h * 0.2), h: 24, w: 64 });
    }
    // 今日总进度
    var bw = Math.min(600, W - 26), bx = W / 2 - bw / 2, by = H - 68;
    uiPanel(bx, by, bw, 38, 13, { fill: 'rgba(33,30,56,0.88)', stroke: 'rgba(255,255,255,0.1)', noShadow: true });
    uiCenterText('今日完成度 ' + doneN + '/3', bx + 14, by + 19, 118, 800, 12.5, UI.TEXT, 'left');
    uiBar(bx + 132, by + 13, bw - 152, 12, doneN / 3, UI.CYAN, UI.GOLD, 'rgba(0,0,0,0.4)');
    uiCenterText('每日 0 点刷新 3 个任务 · 含 1 个经典专属任务 · 奖励自动到账', W / 2, H - 15, W - 20, 600, 10, UI.MUTED, 'center');
  }
  try{ dailyPanelRect = dailyPanelRect38; }catch(e){ drawErr('dailyPanelRect', e); }
  try{ dailyRows = dailyRows38; }catch(e){ drawErr('dailyRows', e); }
  try{ drawDailyPage = drawDailyPage38; }catch(e){ drawErr('drawDailyPage', e); }

  /* 功能区展开说明：延后到屏幕层重画，半透明实底避免被敌人/伤害数字遮挡 */
  function drawFacilityDescOverlay38(){
    try{
      if(typeof G === 'undefined' || !G || !G.facilities || !G.player) return;
      if(typeof v4613SimpleMode === 'function' && v4613SimpleMode()) return;
      var p = G.player, cam = (G.cam && typeof G.cam.x === 'number') ? G.cam : { x:p.x || 0, y:p.y || 0 };
      for(var fi = 0; fi < G.facilities.length; fi++){
        var f = G.facilities[fi]; if(!f) continue;
        var nk = f._nearK38 || 0; if(nk <= 0.02) continue;
        var sx = W / 2 + (f.x - cam.x), sy = H / 2 + (f.y - cam.y);
        if(sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
        var ready = f.cd <= 0, sec = ready ? 0 : Math.max(0, Math.ceil(f.cd));
        var desc = facDesc38(f);
        var line = ready ? ('点按/靠近：' + desc) : ('冷却 ' + sec + 's · ' + desc);
        ctx.save(); ctx.globalAlpha = Math.min(1, nk * 1.25);
        ctx.font = '800 10px ' + FONT;
        var ew = Math.min(Math.max(120, W - 16), Math.max(120, ctx.measureText(line).width + 22)), eh = 21;
        var ex = clamp(sx - ew / 2, 8, Math.max(8, W - ew - 8));
        var ey = (p.y >= f.y) ? (sy - 67) : (sy + 48);
        // 避开统一提示横幅与任务卡，避免展开说明压住开局横幅文字
        try{
          var hst = (window.__muse37 && typeof window.__muse37.hintState === 'function') ? window.__muse37.hintState() : null;
          var ban = hst ? hst.lastDrawn : null;
          var ti = (typeof taskCardInfo38 === 'function') ? taskCardInfo38() : null;
          var tr = ti && ti.rect ? ti.rect : null;
          var clash = function(yy){
            if(ban && ex < ban.x + ban.w + 5 && ex + ew > ban.x - 5 && yy < ban.y + ban.h + 5 && yy + eh > ban.y - 5) return true;
            if(tr && ex < tr.x + tr.w + 5 && ex + ew > tr.x - 5 && yy < tr.y + tr.h + 5 && yy + eh > tr.y - 5) return true;
            return false;
          };
          if(clash(ey)){
            var cands = [ (p.y >= f.y) ? (sy + 48) : (sy - 67), (ban ? (ban.y + ban.h + 6) : ey), (ban ? (ban.y - eh - 6) : ey), sy - 67, sy + 48 ];
            for(var ci = 0; ci < cands.length; ci++){ if(!clash(cands[ci])){ ey = cands[ci]; break; } }
          }
        }catch(e){}
        ey = clamp(ey, 8, H - eh - 8);
        pFill(ex, ey, ew, eh, 8, 'rgba(7,6,18,0.94)', f.color || '#7FF3FF', 1.5);
        ctx.fillStyle = ready ? '#FFF6D8' : '#E6E0F5'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pFit(line, ew - 12, 10, 800), ex + ew / 2, ey + eh / 2 + 0.5);
        ctx.restore();
      }
    }catch(e){ drawErr('facilityDescOverlay', e); }
  }

  /* 局内任务卡总绘制入口（叠在 mapOverlayDraw38 之后；不新增中央横幅） */
  function taskOverlayDraw38(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.player) return;
      if(typeof v46GetActiveModal === 'function' && v46GetActiveModal()) return;
      var v = G.v45 || null;
      if(v){
        if(v.finished) return;
        if(typeof V45_UI !== 'undefined' && V45_UI && V45_UI.overlay) return;
        drawFacilityDescOverlay38();
        drawV45TaskExtra38();
        return;
      }
      if(typeof v4613SimpleMode === 'function' && v4613SimpleMode()) return;
      if(G.v46 && (G.v46.modal || G.v46.paused)) return;
      if(G.gemHint && G.gemHint.modal) return;
      drawFacilityDescOverlay38();
      var info = taskCardInfo38();
      if(info && info.visible && info.kind !== 'v45') drawTaskCard38(info);
      eventOverlayDraw38();
    }catch(e){ drawErr('taskOverlay', e); }
  }

  /* ==========================================================================
   * 测试/诊断接口
   * ========================================================================== */
  window.__muse38 = {
    version: ver,
    lastDrawErr: function(){ return window.__muse38DrawErr || ''; },
    homeLayout: function(){ return homeLayout38(); },
    homeState: function(){
      var cfg = effectiveCfg38();
      return { newPlayer:isNewPlayer38(), cfg:cfg, cfgText:homeCfgText38(cfg), goal:goalInfo38(), daily:dailyInfo38(), rects:HOME38.lastRects, moreOpen:HOME38.moreOpen, sub:HOME38.sub ? HOME38.sub.type : null, moreRects:(HOME38.moreRects || []).slice(), subRects:(HOME38.sub && HOME38.sub.rects ? HOME38.sub.rects.slice() : []) };
    },
    openMore: function(){ HOME38.moreOpen = true; HOME38.moreRects = []; },
    closeMore: closeMore38,
    moreModel: buildMoreModel38,
    moreRects: function(){ return (HOME38.moreRects || []).slice(); },
    clickMore: function(id){ return moreAction38(id); },
    quickStart: quickStart38,
    openPrep: openPrep38,
    prepState: function(){ return { page:menuPage, rects:PREP38.rects, rule:PREP38.rule, picker:PREP38.picker, pickRects:(PREP38.pickRects || []).slice() }; },
    prepPick: function(kind, id){ if(kind){ PREP38.picker = kind; PREP38.pickRects = []; return true; } return prepPickChoose38(PREP38.picker, id); },
    prepStart: prepStart38,
    subState: function(){ var s = HOME38.sub; return s ? { type:s.type, panel:s.panel, rects:(s.rects || []).slice(), selChar:s.selChar } : null; },
    openSub: openSub38,
    lastConfig: function(){ var p = P38(); return p.lastStart || null; },
    // P1-2 构筑可见性调试/验收接口
    buildInfo: function(){
      var m = buildModel38(); if(!m) return null;
      var cl = m.closest;
      return {
        style:m.style, summary:buildSummary38(m),
        weapons:m.weapons.map(function(w){ return { id:w.id, name:w.rawName, lvl:w.lvl, maxLvl:w.maxLvl, evolved:w.evolved, pLv:w.pLv, needP:w.needP, needTxt:w.needTxt, evoName:w.evoName, gap:w.gap, gapText:evoGapText38(w) }; }),
        passives:m.passives.map(function(p){ return { id:p.id, name:p.name, n:p.n, short:p.short, evo:(Math.min(p.n, p.needP || 2) + '/' + (p.needP || 2)) }; }),
        rule:m.rule ? { id:m.rule.id, name:m.rule.name, gain:m.rule.gain, cost:m.rule.cost } : null,
        fates:m.fates.map(function(f){ return { id:f.id, name:f.name, buff:f.buff, debuff:f.debuff }; }),
        sources:m.sources.slice(),
        closest:cl ? { id:cl.id, name:cl.rawName, gapText:evoGapText38(cl), line:evoLine38(cl) } : null,
        evoLines:m.weapons.map(evoLine38),
        pause:PAUSE38.info ? { wide:PAUSE38.info.wide, panel:PAUSE38.info.rects.panel, resume:PAUSE38.info.rects.resume, restart:PAUSE38.info.rects.restart, exit:PAUSE38.info.rects.exit, autoCard:PAUSE38.info.rects.autoCard, sound:PAUSE38.info.rects.sound } : null
      };
    },
    pauseRects: function(){ return pauseRects38(); },
    hudState: function(){ return { items:(HUD38.items || []).map(function(it){ return { type:it.type, id:it.id, label:it.label || '', badge:it.badge || '', rect:it.rect }; }), row:HUD38.row ? { x:HUD38.row.x, y:HUD38.row.y, w:HUD38.row.w, h:HUD38.row.h, lb:HUD38.row.lb, rb:HUD38.row.rb, topY:HUD38.row.topY } : null, rows:HUD38.rows ? { passives:{ x:HUD38.rows.passives.x, y:HUD38.rows.passives.y, w:HUD38.rows.passives.w, h:HUD38.rows.passives.h, items:HUD38.rows.passives.items.map(function(it){ return { type:it.type, id:it.id, label:it.label || '', badge:it.badge || '', rect:it.rect }; }) }, badges:{ x:HUD38.rows.badges.x, y:HUD38.rows.badges.y, w:HUD38.rows.badges.w, h:HUD38.rows.badges.h, items:HUD38.rows.badges.items.map(function(it){ return { type:it.type, id:it.id, label:it.label || '', badge:it.badge || '', rect:it.rect }; }) } } : null, tip:HUD38.tip ? { type:HUD38.tip.type, id:HUD38.tip.id } : null }; },
    relation: function(c){ var v = (typeof choiceView === 'function') ? choiceView(c) : null; return v ? { tag:v.tag, title:v.title, style:v.style || '', rel:v.rel || [], relGap:v.relGap } : null; },
    relationInfo: relationInfo38,
    relationTag: relationTag38,
    validChoice: isChoiceValid38,
    rollNow: function(){ try{ return (typeof rollChoices === 'function') ? rollChoices() : null; }catch(e){ return null; } },
    debugOverlay: function(){
      try{
        var vm = (typeof v46GetActiveModal === 'function') ? v46GetActiveModal() : null;
        return { mode:(typeof MODE !== 'undefined') ? MODE : '', v46modal: vm ? (vm.type || String(vm)) : null, gem:(G && G.gemHint) ? !!G.gemHint.modal : false, blocking:(typeof v4613BlockingOverlay === 'function') ? v4613BlockingOverlay() : null, pauseConfirm:(typeof pauseConfirm !== 'undefined') ? pauseConfirm : null };
      }catch(e){ return { err:String(e) }; }
    },
    forceTip: function(type, id){ HUD38.tip = { type:type, id:id, more:type === 'more', until: nowMs() + 3600 }; return true; },
    // P1-3 地图 UI 调试/验收接口
    mapLayout: mapLayout38,
    mapInfo: function(){
      try{
        if(typeof MODE === 'undefined' || MODE !== 'playing') return { visible:false, reason:'mode', mode:(typeof MODE !== 'undefined' ? MODE : '') };
        var m = MAP38.last; if(!m) return { visible:false, reason:'notDrawn' };
        return {
          visible:true, minimap:{ x:m.mm.x, y:m.mm.y, w:m.mm.w, h:m.mm.h, portrait:m.mm.portrait, compact:m.mm.compact }, legend:m.mm.legend ? { x:m.mm.legend.x, y:m.mm.legend.y, w:m.mm.legend.w, h:m.mm.legend.h, items:m.mm.legend.items.map(function(it){ return { kind:it.kind, color:it.color, label:it.label }; }) } : null,
          bounds:m.bounds, inner:m.inner, player:m.player,
          markers:m.markers.map(function(k){ return { kind:k.kind, x:k.x, y:k.y, px:k.px, py:k.py, edge:!!k.edge, name:k.name, pri:k.pri || 0 }; }),
          arrows:m.arrows.map(function(a){ return { kind:a.kind, x:a.x, y:a.y, sx:a.sx, sy:a.sy, dist:a.dist, pri:a.pri, name:a.name }; }),
          arrowRects:(m.arrowRects || []).slice(),
          route:m.route ? { kind:m.route.kind, lines:m.route.lines, step:m.route.step, total:m.route.total, cleared:m.route.cleared, current:m.route.current, next:m.route.next, routeName:m.route.routeName || '', risk:m.route.risk || '', reward:m.route.reward || '', color:m.route.color } : null,
          routeRect:m.routeRect || null
        };
      }catch(e){ return { visible:false, reason:'err:' + e }; }
    },
    routeInfo: function(){ try{ return routeInfo38(G && G.v45); }catch(e){ return null; } },
    facilitiesState: function(){
      try{
        return ((G && G.facilities) || []).map(function(f){ return { id:f.id, name:f.name, x:f.x, y:f.y, cd:f.cd, cdMax:f.cdMax, ready:f.cd <= 0, near:!!f._near38, nearK:f._nearK38 || 0, label:String(f.name || '') + (f.cd > 0 ? (' · ' + Math.ceil(f.cd) + 's') : ''), desc:facDesc38(f) }; });
      }catch(e){ return []; }
    },
    mapError: function(){ return (window.__muse38DrawErr || ''); },
    taskCardMetrics: function(mob){ try{ return (typeof v45TaskCardMetrics === 'function' && G && G.v45 && G.v45.objectives) ? v45TaskCardMetrics(G.v45, mob) : null; }catch(e){ return { err:String(e) }; } },
    taskInfo: function(){ return taskCardInfo38(); },
    v45TaskInfo: function(){ try{ return v45TaskInfo38(); }catch(e){ return { err:String(e) }; } },
    eventInfo: function(){ return eventInfo38(); },
    drawLevelUpHud: drawLevelUpHud38,
    eventPreview: function(id){ try{ var d=(typeof V46_EVENT_MAP!=='undefined')?V46_EVENT_MAP[id]:null; return d?eventRewardPreview38(d):''; }catch(e){ return ''; } },
    dailyState: function(){ return dailyState38(); },
    goalNote: function(){ return p38GoalNoteRaw(); },
    goalInfo: function(){ return goalInfo38(); }
  };
})();