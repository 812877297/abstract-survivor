/* ==========================================================================
 * V4.6.35 —— Muse 第三轮复测反馈落地
 * 只做增量包装/覆盖，不改动既有核心逻辑；所有导出挂在 window.__muse35。
 *  1) 统一结算复盘卡（经典 + 剧情/隐藏/连战/秘境）：死因对策 / 双进度条 / 货币去向 / 事件与数据
 *  2) 经典 & V45 双重重开：同构筑重开 + 真正换角色/初始武器的换流派重开
 *  3) 危险红圈预警提前量统一 >= 1.6s、浅色背景描边加深、BOSS 屏外方向标
 *  4) 单队列横幅：G.banners / G.centers / muse34 事件横幅 / 危险预警统一排队，同一时刻只显示一条
 *  5) 退出清继续存档、每日分享模态预览+复制反馈、模式卡去重叠、更多面板专属图标、旧版本号/种子/双时间口径清理
 *  6) 秘境前两间加压 50% + BOSS 房减伤/进门前补给；剧情撤离奖励透明化；普通模式金币目标钩子
 * ========================================================================== */
(function(){
  var ver = '4.6.35';
  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }
  function drawErr(tag, e){ try{ window.__muse35DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function fitText(txt, maxW, fs, weight){
    try{
      txt = String(txt == null ? '' : txt);
      ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      if(ctx.measureText(txt).width <= maxW) return txt;
      var s = txt;
      while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      return s + '…';
    }catch(e){ return String(txt || ''); }
  }
  function wrapChars(text, maxW, fs, weight, maxLines){
    var out = [], cur = '';
    try{
      ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      for(var i = 0; i < text.length; i++){
        var ch = text[i];
        if(ch === '\n'){ out.push(cur); cur = ''; if(maxLines && out.length >= maxLines) break; continue; }
        if(ctx.measureText(cur + ch).width > maxW && cur){ out.push(cur); cur = ch; if(maxLines && out.length >= maxLines) break; }
        else cur += ch;
      }
      if(cur && (!maxLines || out.length < maxLines)) out.push(cur);
      if(maxLines && out.length >= maxLines && i < text.length) out[maxLines - 1] = String(out[maxLines - 1]).slice(0, -1) + '…';
    }catch(e){ out = [String(text || '')]; }
    return out;
  }

  /* ==========================================================================
   * 1) 统一结算复盘卡（经典 + V4.5 全模式共用）
   * ========================================================================== */
  function v4635CurrencyText(rv){
    var g = Number(PROF.gold) || 0;
    var ns = null;
    try{
      var list = (typeof SHOP !== 'undefined' && Array.isArray(SHOP)) ? SHOP : [];
      for(var i = 0; i < list.length; i++){
        var it = list[i];
        var lv = (PROF.shop && PROF.shop[it.id]) || 0;
        if(lv >= it.max) continue;
        var cost = Number(it.cost(lv)) || 0;
        if(!ns || cost < ns.cost) ns = { id:it.id, name:it.name, cost:cost, lv:lv, max:it.max };
      }
    }catch(e){}
    var s;
    if(ns){
      var gap = Math.max(0, ns.cost - g);
      s = '货币：G' + g + ' → 商店下一项「' + ns.name + '」' + (gap > 0 ? ('（还差 G' + gap + '）') : '（已够，可购买）');
    } else {
      s = '货币：G' + g + ' → 商店强化已满，可买皮肤';
    }
    var isV45 = false;
    try{ isV45 = !!(G && G.v45) || (rv && ['story', 'hidden', 'rush', 'dungeon'].indexOf(rv.kind) >= 0); }catch(e){}
    if(isV45){
      var vp = safe(function(){ return v45Profile(); }, null);
      if(vp) s += ' · 熟练度' + (vp.mastery || 0) + '→武器熟练 · 碎片' + (vp.skinShards || 0) + '→皮肤';
    }
    return s;
  }
  function v4635DeathTip(rv){
    var fr = String((rv && rv.failReason) || '');
    var kind = rv && rv.kind;
    var tip = '';
    if(rv && rv.win){
      if(kind === 'rush') tip = '同构筑可继续刷时间，换流派换角色+初始武器再来';
      else if(kind === 'dungeon') tip = '同构筑可刷更快，换流派换角色+初始武器再来';
      else if(kind === 'story' || kind === 'hidden') tip = '同构筑重刷更高星，换流派换角色+初始武器再来';
      else tip = '同构筑再刷高分，换流派换角色+初始武器再来';
    } else if(kind === 'rush') tip = '下次：先备战补强，留复活给第2位BOSS';
    else if(kind === 'dungeon') tip = '下次：前两间多清怪升级，进BOSS房自动补给30%生命';
    else if(/查岗|点名/.test(fr)) tip = '下次：红圈提前1.75秒出现，看到「!」先出圈';
    else if(/精英|主管|监工/.test(fr)) tip = '下次：精英先拉开距离，武器Lv6+被动Lv2进化再打';
    else if(/BOSS|周一|汇报|经理|王|张|太阳|404|CEO/.test(fr)) tip = '下次：BOSS红圈先出圈保命，留复活再打';
    else if(rv && rv.tSec && (rv.dmgTaken || 0) / Math.max(1, rv.tSec) > 0.85) tip = '下次：承伤偏高，优先移速/护盾/回血';
    else tip = '下次：武器先升Lv6+被动Lv2进化，红圈先走位';
    var cause = '';
    if(fr){
      cause = fr.replace(/^最后击[杀死]?[：:]?/, '').split(/[·•→，,。\s]/).filter(Boolean)[0] || fr;
      if(cause.length > 9) cause = cause.slice(0, 9) + '…';
    }
    return (cause ? ('死因：' + cause + ' → ') : '') + tip;
  }
  function v4635PrepareReview(rv){
    rv = rv || {};
    try{
      var evo = rv.evo || null;
      if(!evo || !evo.weaponName || evo.weaponName === '主武器' || !evo.weaponLv){
        var evo2 = null;
        try{ evo2 = (window.__muse34 && window.__muse34.evoInfo) ? window.__muse34.evoInfo(rv) : null; }catch(e){}
        if(evo2 && evo2.weaponLv) evo = evo2;
      }
      if(!evo){
        evo = { weaponName:'主武器', evolved:false, weaponLv:Number(rv.weaponLevel) || 0, maxLv:6, passiveName:'对应被动', passiveLv:0, needPassive:2, text:'主武器 Lv' + (Number(rv.weaponLevel) || 0) + '/6 + 被动 0/2' };
      }
      rv.evo = evo;
      rv.deathTip = v4635DeathTip(rv);
      rv.currencyText = v4635CurrencyText(rv);
      var evtSum = rv.eventSummary;
      try{ if(window.__muse34 && window.__muse34.eventSummary) evtSum = window.__muse34.eventSummary(); }catch(e){}
      rv.eventSummary = evtSum || '本局未触发（首局 90 秒内必出随机事件）';
      // 统一时间口径后重算，避免出现标题/摘要两个时间
      var surv = rv.survival || safe(function(){ return fmtTime(rv.tSec || 0); }, '—');
      rv.statsLine = '存活 ' + surv + ' · 击杀 ' + (rv.kills || 0) +
        ' · 最高连杀 ' + (rv.maxCombo || 0) + ' · 承伤 ' + Math.round(rv.dmgTaken || 0);
    }catch(e){}
    return rv;
  }
  // 统一复盘卡：6 行精简内容 + 两条独立进化进度条，手机端也用大号可读字体
  function v4635DrawReviewCard(x, y, w, rv){
    rv = v4635PrepareReview(rv || {});
    var Hc = 134, evo = rv.evo || {};
    ctx.save();
    ctx.fillStyle = 'rgba(16,13,38,0.96)';
    ctx.strokeStyle = 'rgba(139,108,255,0.74)';
    ctx.lineWidth = 1.5;
    rr(x, y, w, Hc, 12); ctx.fill(); ctx.stroke();
    var lx = x + 12, maxW = w - 24;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    function row(txt, yy, col, fs, weight){
      ctx.fillStyle = col; ctx.font = (weight || 700) + ' ' + fs + 'px ' + FONT;
      ctx.fillText(fitText(txt, maxW, fs, weight || 700), lx, yy);
    }
    ctx.fillStyle = '#C4B5FD'; ctx.font = '900 11.2px ' + FONT;
    ctx.fillText('本局复盘', lx, y + 12, maxW);
    ctx.textAlign = 'right'; ctx.fillStyle = '#8F89A8'; ctx.font = '700 8.6px ' + FONT;
    ctx.fillText('死因对策 · 进化进度 · 货币去向', x + w - 12, y + 12);
    ctx.textAlign = 'left';
    row(rv.deathTip, y + 30, rv.win ? '#FFE27A' : '#FFB3BC', 10.6, 800);
    // 两条可视进度条：武器 x/6 与 被动 x/2
    var gap = 12, colW = (maxW - gap) / 2;
    function bar(colX, label, cur, max, colFill){
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '800 9.4px ' + FONT;
      ctx.fillStyle = '#D8C9FF';
      ctx.fillText(fitText(label, colW - 40, 9.4, 800), colX, y + 47);
      ctx.textAlign = 'right'; ctx.font = '900 10px ' + FONT; ctx.fillStyle = colFill;
      ctx.fillText(cur + '/' + max, colX + colW, y + 47);
      var by = y + 54, bh = 6;
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(colX, by, colW, bh, 3); ctx.fill();
      var ratio = max > 0 ? Math.max(0, Math.min(1, cur / max)) : 0;
      if(ratio > 0){
        var fw = Math.max(4, colW * ratio);
        ctx.fillStyle = colFill; rr(colX, by, fw, bh, 3); ctx.fill();
      }
      if(max === 2){
        ctx.fillStyle = 'rgba(16,13,38,0.7)';
        ctx.fillRect(colX + colW / 2 - 0.75, by, 1.5, bh);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    }
    var wMax = Number(evo.maxLv) || 6;
    var wLv = evo.evolved ? wMax : Math.min(Number(evo.weaponLv) || 0, wMax);
    bar(lx, '武器 ' + (evo.weaponName || '主武器') + (evo.evolved ? '·已进化' : ''), wLv, wMax, evo.evolved ? '#34D399' : '#A78BFA');
    var pMax = Number(evo.needPassive) || 2;
    var pLv = evo.evolved ? pMax : Math.min(Number(evo.passiveLv) || 0, pMax);
    bar(lx + colW + gap, '被动 ' + (evo.passiveName || '对应被动'), pLv, pMax, evo.evolved ? '#34D399' : '#F59E0B');
    row(rv.currencyText, y + 76, '#9FE3D8', 9.9, 700);
    row('事件：' + (rv.eventSummary || '本局未触发（首局 90 秒内必出随机事件）'), y + 94, '#FCD34D', 9.6, 700);
    row(rv.statsLine || '', y + 111, '#C4B5FD', 9.2, 700);
    ctx.fillStyle = '#8F89A8'; ctx.font = '700 8.4px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText(fitText('进化 = 武器Lv' + wMax + ' + 被动Lv' + pMax + '  ·  同构筑保留角色/武器' + (rv.kind === 'classic' ? '/制度卡' : '') + '  ·  换流派换角色+初始武器', maxW, 8.4, 700), lx, y + 126);
    ctx.restore();
  }

  // 经典结算摘要：统计条 + 简短要点 + 统一复盘卡
  drawRunSummary = function(x, y, w, bottom, win){
    try{
      var rv = v4616BuildRunReview({ kind:'classic', win:win });
      var stats = [['存活时间', fmtTime(G.t)], ['总击杀', G.kills], ['最高连杀', G.maxCombo], ['本局入账', 'G' + (G.banked || 0)]];
      var raw = G.banked || 0, bonus = G.bankBonus || 0;
      var lines = [];
      lines.push('战斗 G' + (raw - bonus) + ' + 奖励 G' + bonus + ' · 余额 G' + (PROF.gold || 0));
      if(G.achRun && G.achRun.length) lines.push('成就 ' + G.achRun.slice(0, 2).map(function(id){ return (achDef(id) || {}).name; }).join('、') + (G.achRun.length > 2 ? ' 等' + G.achRun.length + '项' : ''));
      lines.push('BOSS ' + rv.bossResult + ' · 成功复活 ' + (G.reviveCount || 0) + ' 次 · 承伤 ' + Math.round(G.dmgTaken || 0));
      if(!win) lines.push((safe(hitSummary, '') || rv.failReason || '生命值归零'));
      else lines.push(safe(function(){ return advice1(win, rv); }, '同构筑再刷高分，换流派换角色+初始武器'));
      var cardH = 134, cardY = bottom - cardH;
      var area = Math.max(90, cardY - 4 - y);
      var statsH = Math.min(72, Math.max(54, area * 0.34));
      shiftStats22(stats, x + 15, y, w - 30, statsH);
      var ly = y + statsH + 8, avail = Math.max(20, cardY - 6 - ly), n = Math.min(lines.length, 4);
      var step = Math.min(28, avail / Math.max(1, n));
      ctx.save();
      var fs = Math.min(W < 500 ? 12 : 13.2, step * 0.62);
      for(var i = 0; i < n; i++){
        var cy = ly + step * (i + 0.5);
        var col = i === 0 ? '#FFD98A' : (i === n - 1 ? '#8FE8DA' : '#C4B5FD');
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 24, cy, 2.5, 0, 6.283); ctx.fill();
        ctx.font = '700 ' + fs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(fitText(String(lines[i] || ''), w - 54, fs, 700), x + 34, cy);
      }
      ctx.restore();
      window.__v4635LastClassicSummary = { lines:lines.slice(), cardY:cardY, statsH:statsH };
      v4635DrawReviewCard(x + 14, cardY, w - 28, rv);
      window.__v4635LastClassicReview = rv;
    }catch(e){ drawErr('drawRunSummary', e); }
  };

  /* ==========================================================================
   * 2) 双重重开：经典 + V4.5（同构筑保留 / 换流派真正换角色+初始武器）
   * ========================================================================== */
  function v4635ClassicEndButtons(){
    var pb = overBtn();
    var gap = 10, totalW = Math.min(360, W - 28), bw = (totalW - gap) / 2, bx = W / 2 - totalW / 2;
    return [
      { id:'same', label:'同构筑重开', x:bx, y:pb.y, w:bw, h:pb.h },
      { id:'swap', label:'换流派重开', x:bx + bw + gap, y:pb.y, w:bw, h:pb.h }
    ];
  }
  function v4635NextUnlockedChar(){
    var unlocked = [];
    try{
      var all = allChars ? allChars() : [];
      unlocked = all.filter(function(c){ try{ return charUnlocked(c); }catch(e){ return c && c.id === 'worker'; } }).map(function(c){ return c.id; });
    }catch(e){}
    if(!unlocked.length) return PROF.char || 'worker';
    var cur = PROF.char || 'worker';
    if(unlocked.length === 1) return unlocked[0];
    var i = unlocked.indexOf(cur);
    return unlocked[(i + 1 + unlocked.length) % unlocked.length];
  }
  function v4635NextWeapon(curW){
    var order = ['slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee'].filter(function(id){ return typeof WEAPONS !== 'undefined' && WEAPONS[id]; });
    if(!order.length) return curW || 'slipper';
    var i = order.indexOf(curW);
    var next = order[(i + 1 + order.length) % order.length];
    if(next === curW && order.length > 1) next = order[(i + 2) % order.length];
    return next;
  }
  function v4635WeaponName(id){ try{ return (typeof v4634WeaponName === 'function' && v4634WeaponName(id)) || (WEAPONS[id] && WEAPONS[id].name) || id; }catch(e){ return id || '武器'; } }
  function v4635CharName(id){ try{ return (typeof v4634CharName === 'function' && v4634CharName(id)) || (charDef(id) && charDef(id).name) || id; }catch(e){ return id || '角色'; } }
  function v4635ClassicSwapBuild(){
    try{
      var curC = PROF.char || 'worker';
      var nextC = v4635NextUnlockedChar();
      PROF.char = nextC;
      var curW = PROF.manual20 || (G && G.usedWeapons && G.usedWeapons[0]) || safe(function(){ return charDef(nextC).base; }, '') || 'slipper';
      var nextW = v4635NextWeapon(curW);
      PROF.manual20 = nextW;
      try{ saveProf(); }catch(e){}
      window.__v4635SwapNote = '换流派：' + v4635CharName(nextC) + ' · ' + v4635WeaponName(nextW);
    }catch(e){}
    safe(function(){ quickStartGame(false); });
  }
  function v4635V45Replay(){
    var v = G && G.v45, res = v && v.result;
    if(!v || !res) return false;
    // 同构筑重开：保留本局当前初始武器（V45 默认只给角色基础武器，这里通过 muse34 换武器钩子带回）
    try{
      if(!window.__v4634V45SwapWeapon){
        var keepW = (G.usedWeapons && G.usedWeapons[0]) || safe(function(){ return G.player.weapons[0].id; }, '') || PROF.manual20 || '';
        if(keepW && typeof WEAPONS !== 'undefined' && WEAPONS[keepW]) window.__v4634V45SwapWeapon = keepW;
      }
    }catch(e){}
    try{ initAudio(); }catch(e){}
    try{
      if(res.kind === 'rush'){
        v45ExitToMenuQuiet('main');
        return !!v45StartBossRushNew();
      }
      if(res.kind === 'dungeon'){
        v45ExitToMenuQuiet('main');
        return !!v45StartDungeonNew();
      }
      if(res.stageId && V45_STAGES && V45_STAGES[res.stageId]){
        var route = v45RouteOf(v45RouteKeyOfCfg(V45_STAGES[res.stageId]));
        v45ExitToMenuQuiet('main');
        v45StartStage(res.stageId, { route: route });
        return true;
      }
    }catch(e){}
    return false;
  }
  function v4635V45SwapBuild(){
    try{
      var curC = PROF.char || 'worker';
      var nextC = v4635NextUnlockedChar();
      PROF.char = nextC;
      var curW = (G && G.usedWeapons && G.usedWeapons[0]) ||
        safe(function(){ return G.player.weapons[0].id; }, '') || PROF.manual20 || 'slipper';
      var nextW = v4635NextWeapon(curW);
      PROF.manual20 = nextW;
      window.__v4634V45SwapWeapon = nextW;
      window.__v4635SwapNote = '换流派：' + v4635CharName(nextC) + ' · ' + v4635WeaponName(nextW);
      try{ saveProf(); }catch(e){}
    }catch(e){}
    return v4635V45Replay();
  }

  // 点击反馈浮层（立刻反馈，点下去不再像没反应）
  var v4635Flash = null;
  function v4635ClickFlash(text){ v4635Flash = { text:String(text || ''), until: nowMs() + 1200, born: nowMs() }; }
  function v4635DrawClickFlash(){
    if(!v4635Flash || nowMs() >= v4635Flash.until) return;
    var t = nowMs(), left = v4635Flash.until - t;
    var txt = (v4635Flash.text.indexOf('流派') >= 0 && window.__v4635SwapNote && (typeof MODE !== 'undefined' && MODE === 'playing')) ? window.__v4635SwapNote : v4635Flash.text;
    var a = Math.min(1, Math.min((t - v4635Flash.born) / 140, left / 220));
    if(a <= 0) return;
    ctx.save();
    var fs = Math.min(14, Math.max(11.5, W * 0.034));
    ctx.font = '800 ' + fs + 'px ' + FONT;
    var tw = Math.min(W - 32, ctx.measureText(txt).width + 34), w = tw + 26, h = 34;
    var x = W / 2 - w / 2, y = Math.max(98, H * 0.19) - h / 2;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,10,28,0.94)'; rr(x, y, w, h, 17); ctx.fill();
    ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 1.8; rr(x, y, w, h, 17); ctx.stroke();
    ctx.fillStyle = '#FFE27A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(fitText(txt, w - 20, fs, 800), W / 2, y + h / 2 + 1);
    ctx.restore();
  }

  // 退出清理“继续”残留（存档与全局 offer1 一并清掉，不再跨模式出现）
  window.__v4635ClearResume = function(){
    try{ offer1 = null; }catch(e){}
    try{ scope1 = ''; }catch(e){}
    try{
      var k = key1();
      localStorage.removeItem(k);
      localStorage.removeItem(k + '.prev');
    }catch(e){}
    try{ if(typeof G === 'object' && G){ G.saved = true; G.saveAfter = 0; G.pausedByBlur = false; } }catch(e){}
    try{ pendingSave1 = false; }catch(e){}
    try{ pauseConfirm = null; }catch(e){}
  };

  /* ==========================================================================
   * 3) 统一横幅队列 + 危险预警提前量 + 屏外 BOSS 指示
   * ========================================================================== */
  var v4635Bn = { q: [], cur: null, lastKey: '', lastAt: -9999, gRef: null, lastTick: 0, lastDangerAt: -9999 };
  function v4635BannerRank(txt, rank){
    if(rank) return rank;
    return /预警|红圈|查岗|点名|BOSS 来了|周一出现|危险/.test(String(txt || '')) ? 4 : 2;
  }
  function v4635PushBanner(txt, color, dur, key, rank, force){
    try{
      txt = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
      if(!txt) return;
      if(txt.length > 66) txt = txt.slice(0, 65) + '…';
      var st = v4635Bn, now = nowMs();
      var k = String(key || txt);
      if(!force){
        if(st.cur && st.cur.key === k && st.cur.t < st.cur.dur - 0.25) return;
        for(var i = 0; i < st.q.length; i++) if(st.q[i].key === k) return;
        if(k === st.lastKey && now - st.lastAt < 1500) return;
      }
      var it = { text:txt, color:color || '#FFE27A', dur:Math.max(1.4, Math.min(3.6, dur || 2.3)), rank:v4635BannerRank(txt, rank), key:k, t:0 };
      if(it.rank >= 4){
        var keep = [];
        if(st.cur){ keep.push(st.cur); st.cur = null; }
        for(var j = 0; j < st.q.length; j++) if(st.q[j].rank < 4) keep.push(st.q[j]);
        st.q = [it].concat(keep);
      } else {
        st.q.push(it);
      }
      while(st.q.length > 16) st.q.shift();
      if(it.rank >= 4 && now - st.lastDangerAt > 1800){
        st.lastDangerAt = now;
        safe(function(){ sfx && sfx('warn'); });
      }
    }catch(e){}
  }
  function v4635DrainBannerSources(){
    if(typeof G === 'undefined' || !G || typeof MODE === 'undefined' || MODE !== 'playing') return;
    try{
      if(Array.isArray(G.banners) && G.banners.length){
        var copy = G.banners.slice(); G.banners.length = 0;
        for(var i = 0; i < copy.length; i++){
          var b = copy[i]; if(!b) continue;
          var life = (b.life !== undefined) ? Number(b.life) : Number(b.dur || 2.2);
          if(!(life > 0.05)) continue;
          v4635PushBanner(b.text || b.txt, b.color, life, b.v4635Key, b.rank);
        }
      }
      if(Array.isArray(G.centers) && G.centers.length){
        var cc = G.centers.slice(); G.centers.length = 0;
        for(var c = 0; c < cc.length; c++){
          var ce = cc[c]; if(!ce) continue;
          var life2 = (ce.life !== undefined) ? Number(ce.life) : Number(ce.dur || 1.8);
          if(!(life2 > 0.05)) continue;
          var txt = ce.txt || ce.text; if(!txt) continue;
          v4635PushBanner(txt, ce.color, Math.min(2.6, Math.max(1.4, life2)), ce.v4635Key || ('c:' + txt), ce.rank);
        }
      }
      var now = Number(G.t) || 0;
      var gb = G._v4634GoalBanner;
      if(gb){
        if(now < gb.until && !gb._v4635Pushed){ gb._v4635Pushed = true; v4635PushBanner(gb.text || '开局小目标', '#FFD23F', Math.min(3, Math.max(1.5, gb.until - now)), 'goal:' + (gb.text || ''), 2); }
        gb.until = -1; // 旧 muse34 叠加条已入统一队列，停用旧渲染
      }
      var er = G._v4634EvtResult;
      if(er){
        if(now < er.until && !er._v4635Pushed){ er._v4635Pushed = true; v4635PushBanner('事件完成：' + er.name + ' · 奖励：' + er.reward, '#34D399', 2.8, 'evtr:' + er.name, 2); }
        er.until = -1;
      }
      var eb = G._v4634EvtBanner;
      if(eb){
        if(now < eb.until && !eb._v4635Pushed){ eb._v4635Pushed = true; v4635PushBanner('随机事件 · ' + eb.name + '：' + (eb.desc || '') + ' · 奖励：' + eb.reward, eb.color || '#FFD23F', 3.0, 'evt:' + eb.name, 2); }
        eb.until = -1;
      }
      if(G._v4634TutDangerUntil){
        if(now < G._v4634TutDangerUntil && !G._v4635TutDangerP){ G._v4635TutDangerP = true; v4635PushBanner('红圈预警！倒计时结束前离开圈内', '#FF9F1C', 2.6, 'tutdanger', 3); }
        G._v4634TutDangerUntil = 0;
      } else if(G._v4634TutTip){
        if(now < G._v4634TutTip.until && !G._v4634TutTip._v4635Pushed){ G._v4634TutTip._v4635Pushed = true; v4635PushBanner(G._v4634TutTip.text, '#FFD23F', 2.4, 'tuttip', 2); }
        G._v4634TutTip.until = -1;
      }
    }catch(e){}
  }
  function v4635DrawBannerOverlay(){
    if(typeof G === 'undefined' || !G || typeof MODE === 'undefined' || MODE !== 'playing') return;
    var st = v4635Bn;
    if(st.gRef !== G){ st.gRef = G; st.q = []; st.cur = null; st.lastKey = ''; st.lastAt = -9999; st.lastTick = 0; st.lastDangerAt = -9999; }
    if(G.v46 && G.v46.modal) return; // 弹窗期间不抢横幅
    var now = nowMs(), dt = st.lastTick ? Math.min(0.06, Math.max(0, (now - st.lastTick) / 1000)) : 0;
    st.lastTick = now;
    function nextItem(){
      st.cur = null;
      while(st.q.length){
        var nx = st.q.shift();
        st.cur = nx; nx.t = 0;
        st.lastKey = nx.key; st.lastAt = now;
        break;
      }
    }
    if(st.cur){
      st.cur.t += dt;
      if(st.cur.t >= st.cur.dur) nextItem();
    } else nextItem();
    if(!st.cur) return;
    var it = st.cur;
    var a = 1;
    if(it.t < 0.16) a = it.t / 0.16;
    else if(it.t > it.dur - 0.22) a = (it.dur - it.t) / 0.22;
    a = clamp(a, 0, 1);
    if(a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    var danger = it.rank >= 4;
    var fs = W < 420 ? 12 : 13, maxTextW = W - 58;
    var txt = fitText(it.text, maxTextW, fs, 800);
    ctx.font = '800 ' + fs + 'px ' + FONT;
    var tw = Math.min(maxTextW, ctx.measureText(txt).width);
    var w = tw + 44, h = 34, x = W / 2 - w / 2, y = Math.max(132, H * 0.155) - h / 2;
    var pulse = 0.5 + 0.5 * Math.sin(now / 120);
    ctx.fillStyle = 'rgba(10,8,24,0.94)'; rr(x, y, w, h, 17); ctx.fill();
    if(danger && Math.sin(now / 110) > 0){ ctx.fillStyle = 'rgba(255,77,94,0.16)'; rr(x, y, w, h, 17); ctx.fill(); }
    ctx.strokeStyle = danger ? 'rgba(255,90,110,' + (0.72 + 0.26 * pulse).toFixed(3) + ')' : uiHexA(it.color, 0.78);
    ctx.lineWidth = danger ? 2.4 : 1.8; rr(x, y, w, h, 17); ctx.stroke();
    ctx.fillStyle = danger ? '#FF5A6E' : it.color;
    rr(x + 9, y + 11, 4, h - 22, 2); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = danger ? '#FFE4E8' : '#FFF3D0';
    ctx.fillText(txt, W / 2 + 3, y + h / 2 + 1);
    ctx.restore();
  }
  // 旧 muse34 履带式多横幅只保留首局小目标胶囊（其余全部交由统一队列）
  if(typeof v4634DrawRunOverlays === 'function'){
    v4634DrawRunOverlays = function(){
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || G.v45) return;
      var now = Number(G.t) || 0;
      if(G.v4634NewbieRun && !G.v4634FirstGoalDone && now < 90){
        var left = Math.max(0, 90 - now);
        var w = Math.min(W - 24, 340), x = (W - w) / 2, h = 30, yy = 66;
        ctx.save();
        ctx.fillStyle = 'rgba(12,10,26,0.86)'; rr(x, yy, w, h, 15); ctx.fill();
        ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 1.6; rr(x, yy, w, h, 15); ctx.stroke();
        ctx.fillStyle = '#FFD23F'; ctx.font = '800 11.8px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('首局小目标：活过 90 秒 · 还差 ' + Math.ceil(left) + 's · 奖励 G+80', W / 2, yy + h / 2 + 1, w - 18);
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(x + 12, yy + h - 5, w - 24, 2.5, 1.2); ctx.fill();
        ctx.fillStyle = '#FFD23F'; rr(x + 12, yy + h - 5, Math.max(2, (w - 24) * (now / 90)), 2.5, 1.2); ctx.fill();
        ctx.restore();
      }
    };
  }
  // 所有危险红圈提前量 >= 1.6s；查岗/BOSS 预警类 >= 1.75s；顺带推送到统一横幅队列
  if(typeof spawnHazard === 'function'){
    var __v4635OrigSpawnHazard = spawnHazard;
    spawnHazard = function(o){
      if(o && typeof o === 'object'){
        var r = Number(o.r) || 0, d = Number(o.dur) || 0;
        var kind = o.kind || '';
        if(r >= 40 || kind === 'slam1' || kind === 'rollCall' || kind === 'report1'){
          var minWarn = (kind === 'rollCall' || kind === 'report1' || r >= 140) ? 1.75 : 1.6;
          if(d > 0 && d < minWarn){ o.dur = minWarn; o._v4635WarnStretched = true; }
        }
        try{
          var now = nowMs(), st = v4635Bn;
          if(now - st.lastDangerAt > 2200 && (r >= 40 || kind === 'rollCall' || kind === 'report1' || kind === 'slam1')){
            st.lastDangerAt = now;
            var msg = (kind === 'rollCall') ? '查岗点名预警！红圈 ' + (Number(o.dur) || 1.75).toFixed(1) + ' 秒后落下' :
              (kind === 'slam1' ? '主管拍桌预警！红圈 ' + (Number(o.dur) || 1.6).toFixed(1) + ' 秒后落下' : '危险红圈预警！倒计时结束前离开红圈');
            v4635PushBanner(msg, '#FF5A6E', 1.9, 'hazard:' + kind, 4, true);
          }
        }catch(e){}
      }
      return __v4635OrigSpawnHazard.apply(this, arguments);
    };
  }
  function v4635DrawBossEdge(){
    try{
      if(!G || G.v45 || !G.boss || G.boss.dead || !G.cam) return;
      var sx = G.boss.x - G.cam.x + W / 2, sy = G.boss.y - G.cam.y + H / 2;
      if(sx >= 0 && sx <= W && sy >= 0 && sy <= H) return;
      var margin = 28, top = Math.max(92, H * 0.12), bot = H - Math.max(96, H * 0.15);
      var cx = clamp(sx, margin, W - margin), cy = clamp(sy, top, bot);
      var ang = Math.atan2(sy - cy, sx - cx);
      var pulse = 0.5 + 0.5 * Math.sin(nowMs() / 170);
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(10,6,18,0.88)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,77,94,' + (0.65 + 0.32 * pulse).toFixed(3) + ')'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.283); ctx.stroke();
      ctx.rotate(ang); ctx.fillStyle = '#FF4D5E';
      ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(16, -6); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
      ctx.rotate(-ang);
      ctx.fillStyle = '#FFE4E8'; ctx.font = '900 8.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BOSS', 0, 0);
      ctx.restore();
    }catch(e){}
  }

  /* ==========================================================================
   * 4) 每日分享：弹层预览 + 复制反馈
   * ========================================================================== */
  var v4635ShareState = { open:false, text:'', date:'', status:'', copied:false, rects:{} };
  function v4635ShareLayout(){
    var pw = Math.min(430, W - 24), ph = Math.min(336, H - 72), px = (W - pw) / 2, py = (H - ph) / 2;
    var bw = Math.min(168, (pw - 44) / 2);
    return {
      panel:{ x:px, y:py, w:pw, h:ph },
      copy:{ x:px + pw / 2 - bw - 8, y:py + ph - 58, w:bw, h:44 },
      close:{ x:px + pw / 2 + 8, y:py + ph - 58, w:bw, h:44 }
    };
  }
  function v4635LegacyCopy(txt){
    try{
      if(typeof document === 'undefined' || !document.createElement) return false;
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
      var ok = false; try{ ok = document.execCommand('copy'); }catch(e){ ok = false; }
      document.body.removeChild(ta);
      return !!ok;
    }catch(e){ return false; }
  }
  function v4635WriteClipboard(txt, cb){
    try{
      if(typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(txt).then(function(){ cb(true); }, function(){ cb(v4635LegacyCopy(txt)); });
        return;
      }
    }catch(e){}
    cb(v4635LegacyCopy(txt));
  }
  function v4635ShareCopy(){
    var st = v4635ShareState;
    if(!st || !st.open || !st.text) return;
    st.copied = false; st.status = '正在复制…';
    v4635WriteClipboard(st.text, function(ok){
      if(v4635ShareState !== st) return;
      st.copied = !!ok;
      st.status = ok ? '已复制到剪贴板，可直接粘贴发给好友' : '浏览器未允许自动复制：点下方「复制文字」再试，或手动选择预览文字';
    });
  }
  function v4635CloseShare(){
    v4635ShareState.open = false;
    v4635ShareState.rects = {};
  }
  function v4635DrawShareModal(){
    if(!v4635ShareState.open) return;
    if(typeof MODE === 'undefined' || MODE !== 'menu'){ v4635CloseShare(); return; }
    var R = v4635ShareLayout();
    v4635ShareState.rects = { panel:R.panel, copy:R.copy, close:R.close };
    ctx.save();
    ctx.fillStyle = 'rgba(4,6,16,0.74)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(21,17,44,0.98)'; ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2;
    rr(R.panel.x, R.panel.y, R.panel.w, R.panel.h, 18); ctx.fill(); ctx.stroke();
    var px = R.panel.x, py = R.panel.y, pw = R.panel.w, ph = R.panel.h;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE27A'; ctx.font = '900 17px ' + FONT;
    ctx.fillText('每日挑战 · 分享成绩', px + 20, py + 32);
    ctx.fillStyle = '#C4B5FD'; ctx.font = '700 11.5px ' + FONT;
    ctx.fillText(v4635ShareState.date ? ('日期 ' + v4635ShareState.date + ' · 内容预览') : '分享内容预览', px + 20, py + 54);
    var box = { x:px + 16, y:py + 68, w:pw - 32, h:ph - 68 - 96 };
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.strokeStyle = 'rgba(196,181,253,0.38)'; ctx.lineWidth = 1.2;
    rr(box.x, box.y, box.w, box.h, 12); ctx.fill(); ctx.stroke();
    var fs = W < 400 ? 11.5 : 12.5;
    var lines = wrapChars(v4635ShareState.text || '', box.w - 24, fs, 700, 6);
    ctx.fillStyle = '#F7F4FF'; ctx.font = '700 ' + fs + 'px ' + FONT;
    var ly = box.y + 22;
    for(var i = 0; i < lines.length; i++){ ctx.fillText(lines[i], box.x + 12, ly); ly += fs + 7; }
    ctx.font = '700 10.5px ' + FONT;
    ctx.fillStyle = v4635ShareState.copied ? '#86EFAC' : '#C4B5FD';
    ctx.fillText(fitText(v4635ShareState.status || '点下方按钮复制文字', pw - 40, 10.5, 700), px + 20, py + ph - 74);
    uiButton(R.copy, '复制文字', 'primary', 14.5);
    uiButton(R.close, '关闭', 'secondary', 14.5);
    ctx.restore();
  }
  function v4635DailyShare(){
    var dc = null, db = null;
    try{ dc = dailyChallengeDef(); db = dailyBest(dc.date); }catch(e){}
    if(!db || !db.best){
      try{ if(typeof showMenuToast === 'function') showMenuToast('先完成一次今日挑战，再分享分数给好友对比', UI.GOLD); }catch(e){}
      return;
    }
    var b = db.best;
    var txt = '我在《抽象割草·绷不住了》每日挑战（' + (dc ? dc.date : '') + '）' + (b.score ? ('得分 ' + b.score + '：') : '') + '存活 ' + fmtTime(b.time || 0) + '、击杀 ' + (b.kills || 0) + '，来比比？';
    v4635ShareState.open = true;
    v4635ShareState.text = txt;
    v4635ShareState.date = dc ? dc.date : '';
    v4635ShareState.copied = false;
    v4635ShareState.status = '正在复制…';
    v4635ShareState.rects = {};
    v4635ShareCopy();
  }
  window.__v4635DailyShare = v4635DailyShare;
  window.__v4635SharePointer = function(p){
    try{
      if(!v4635ShareState.open || typeof MODE === 'undefined' || MODE !== 'menu') return false;
      if(!p) return false;
      var sr = v4635ShareState.rects || {};
      if(sr.copy && pointInRect(p, sr.copy)){ v4635ShareCopy(); return true; }
      if(sr.close && pointInRect(p, sr.close)){ v4635CloseShare(); return true; }
      if(sr.panel && pointInRect(p, sr.panel)) return true;
      v4635CloseShare(); return true;
    }catch(e){ return false; }
  };

  /* ==========================================================================
   * 5) 更多面板专属图标 + 模式页去重叠 + 一键开割副文案（绘制层覆盖）
   * ========================================================================== */
  var v4635MoreIcons = {
    '游戏模式': { bg:'#3A2F12', fg:'#FFD23F', glyph:'模' },
    '剧情':     { bg:'#3A2412', fg:'#FF9F43', glyph:'剧' },
    'BOSS':     { bg:'#3B1414', fg:'#FF5A5A', glyph:'战' },
    '秘境':     { bg:'#241A44', fg:'#A78BFA', glyph:'秘' },
    '角色':     { bg:'#102B3D', fg:'#38BDF8', glyph:'人' },
    '武器':     { bg:'#3A1630', fg:'#F472B6', glyph:'武' },
    '商店':     { bg:'#0F2E26', fg:'#34D399', glyph:'商' },
    '成就':     { bg:'#32260D', fg:'#FBBF24', glyph:'★' },
    '每日':     { bg:'#3B1820', fg:'#FB7185', glyph:'日' },
    '战绩':     { bg:'#14243D', fg:'#60A5FA', glyph:'榜' },
    '计划':     { bg:'#322E10', fg:'#FDE047', glyph:'计' },
    '准备':     { bg:'#2A1B40', fg:'#C084FC', glyph:'备' },
    '设置':     { bg:'#1E293B', fg:'#94A3B8', glyph:'设' }
  };
  window.__v4635MoreIcon = function(key, cx, cy, sc, item){
    var def = v4635MoreIcons[key] || { bg:'#1E293B', fg:'#9FE8FF', glyph:(key || '·').slice(0, 1) };
    var s = 30 * (sc || 0.92);
    ctx.save();
    ctx.fillStyle = def.bg; rr(cx - s / 2, cy - s / 2, s, s, 9); ctx.fill();
    ctx.strokeStyle = uiHexA(def.fg, 0.72); ctx.lineWidth = 1.6; rr(cx - s / 2, cy - s / 2, s, s, 9); ctx.stroke();
    ctx.fillStyle = def.fg; ctx.font = '900 ' + (s * 0.46).toFixed(1) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(def.glyph, cx, cy + 1);
    ctx.restore();
  };

  // 模式卡最终绘制：标题/徽标/说明/时间·奖励·星级四块固定位置，绝不重叠
  drawModesPage = function(){
    drawBackBtn(); drawPageTitle('选择模式', '绕开实物 · 青色箭头带加速 18%');
    var rows = modeRows(), selId = PROF.mode || 'normal';
    for(var i = 0; i < rows.length; i++){
      var m = GAME_MODES[i], r = rows[i], meta = MODE_META[m.id] || MODE_META.normal;
      var locked = !!(m.locked && m.locked()), sel = selId === m.id, hov = pointInRect(mouse, r);
      uiPanel(r.x, r.y, r.w, r.h, 18, { fill: sel ? '#2F2A55' : (locked ? 'rgba(27,24,45,0.9)' : 'rgba(35,31,60,0.92)'), stroke: sel ? UI.GOLD : (hov ? uiHexA(m.color, 0.7) : 'rgba(255,255,255,0.1)'), lw: sel ? 2.4 : 1.5 });
      var br = Math.min(24, r.h * 0.31);
      thumb21(modeSite21[m.id], r.x + 16 + br, r.y + r.h / 2, br, locked);
      var left = r.x + 16 + br * 2 + 12, tw = r.x + r.w - 16 - left;
      var narrow = r.w < 440, compactRow = r.h < 60;
      ctx.save(); ctx.globalAlpha = locked ? 0.72 : 1;
      var badgeW = (locked || sel) ? 76 : 0;
      uiCenterText(m.name + ' · ' + sites21[modeSite21[m.id]][0], left, r.y + 14, tw - badgeW - 4, 900, Math.min(narrow ? 15.5 : 18.5, r.h * 0.30), locked ? '#B3ADCB' : UI.TEXT, 'left');
      if(locked){
        var li = v4630ModeLockInfo(m.id);
        uiCenterText(li.cond, left, r.y + (compactRow ? 32 : 41), tw, 800, Math.min(11.8, r.w * 0.021), '#FFD27A', 'left');
        uiCenterText(li.progress, left, r.y + (compactRow ? 47 : 59), tw, 700, Math.min(11.2, r.w * 0.02), '#C4B5FD', 'left');
      } else {
        var desc = m.desc || '';
        if(!compactRow){
          ctx.font = '600 ' + Math.min(11.8, r.w * 0.021) + 'px ' + FONT;
          ctx.fillStyle = UI.SUB; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(fitText(desc, tw, Math.min(11.8, r.w * 0.021), 600), left, r.y + (r.h < 68 ? 30.5 : 32));
        }
        var pillY = compactRow ? r.y + 28 : r.y + r.h - 24;
        var pillFs = narrow ? 9.2 : 10.2;
        ctx.font = '800 ' + pillFs + 'px ' + FONT;
        var timeW = ctx.measureText(meta.time).width + 18;
        var px0 = left, maxRight = left + tw;
        uiPill(meta.time, px0, pillY, UI.CYAN, { fs:pillFs, h:19, px:9 });
        px0 += timeW + 6;
        var starsW = 56;
        var maxRewardW = maxRight - starsW - px0 - 4;
        if(maxRewardW > 52){
          var rewardTxt = meta.reward;
          ctx.font = '800 ' + pillFs + 'px ' + FONT;
          while(rewardTxt.length > 3 && ctx.measureText(rewardTxt).width + 18 > maxRewardW) rewardTxt = rewardTxt.slice(0, -1);
          if(rewardTxt !== meta.reward) rewardTxt = rewardTxt.slice(0, -1) + '…';
          uiPill(rewardTxt, px0, pillY, UI.GOLD, { fs:pillFs, h:19, px:9 });
        }
        uiStars(meta.stars, maxRight - 52, pillY + 9.5, 9.5);
      }
      ctx.restore();
      if(locked){
        uiPill('未解锁', r.x + r.w - 68, r.y + 10, '#8B86A3', { fs:10, h:22, px:9, fill:'rgba(20,17,35,0.9)' });
      } else if(sel){
        uiPill('已选择 ✓', r.x + r.w - 80, r.y + 10, UI.GOLD, { fs:10.5, h:22, px:9 });
      }
    }
    var cur = modeDef(PROF.mode || 'normal'), lockedSel = !!(cur.locked && cur.locked());
    uiButton(modeMapBtn(), '选择地图', 'secondary', 15);
    uiButton(modeNextBtn(), lockedSel ? '先解锁该模式' : '下一步：战前准备 →', 'primary', W < 480 ? 15 : 17, { disabled: lockedSel });
  };

  /* ==========================================================================
   * 6) 统一 V45 结算：时间口径统一 + 事件/复盘卡尺寸 + 撤离透明
   * ========================================================================== */
  if(typeof v4616BuildRunReview === 'function'){
    var __v4635OrigBRR = v4616BuildRunReview;
    v4616BuildRunReview = function(res){
      var rv = __v4635OrigBRR.apply(this, arguments);
      try{
        if(res && ['story', 'hidden', 'rush', 'dungeon'].indexOf(res.kind) >= 0){
          var sec = Number(res.timeSec || res.elapsed || 0);
          if(sec > 0){ rv.tSec = sec; rv.survival = fmtTime(sec); }
          rv.kind = res.kind;
          if(res.cleared !== undefined) rv.cleared = res.cleared;
          if(res.total !== undefined) rv.total = res.total;
          if(res.stageId) rv.stageId = res.stageId;
        }
      }catch(e){}
      return rv;
    };
  }
  if(typeof v4616DrawReviewCard === 'function'){
    v4616DrawReviewCard = v4635DrawReviewCard;
  }
  // 撤离奖励透明化：返回结构增加局内金币与规则，toast 写清算法
  if(typeof v4634V45PartialReward === 'function'){
    var __v4635OrigPartial = v4634V45PartialReward;
    v4634V45PartialReward = function(){
      var r = __v4635OrigPartial.apply(this, arguments);
      try{
        if(r && G){
          r.runGold = Math.max(0, Math.floor(Number(G.gold) || 0));
          r.rule = '每 30 秒熟练度 +1（上限 6）· 每 60 秒金币 +4';
        }
      }catch(e){}
      return r;
    };
  }

  // 秘境前两间加压 + BOSS 房减伤/补给
  function v4635DungeonBossAdjust(v, room){
    try{
      if(!v || v.mode !== 'dungeon' || !v.isBossCfg) return;
      if(v._v4635BossBuff) return;
      var b = v.bossV45;
      if(!b) return;
      v._v4635BossBuff = true;
      var oldDmg = Number(b.dmg) || 0;
      if(oldDmg > 0){
        var nd = Math.max(2, Math.round(oldDmg * 0.75));
        b.dmg = nd;
        b.v45BaseDmg = Math.max(2, Math.round((Number(b.v45BaseDmg) || oldDmg) * 0.75));
      }
      if(b.maxHp){ b.maxHp = Math.round(b.maxHp * 0.9); b.hp = Math.min(b.hp || b.maxHp, b.maxHp); }
      var p = G && G.player;
      if(p && p.maxHp){
        var heal = Math.round(p.maxHp * 0.30);
        p.hp = Math.min(p.maxHp, (p.hp || 0) + heal);
        if(typeof p.shield === 'number') p.shield = Math.max(p.shield || 0, Math.round(p.maxHp * 0.12));
      }
      v4635PushBanner('进入 BOSS 房补给：生命 +30% · BOSS 伤害 -25%', '#86EFAC', 3.2, 'dungeonBossSupply', 3, true);
    }catch(e){}
  }
  if(typeof v45BeginDungeon === 'function'){
    var __v4635OrigBeginDungeon = v45BeginDungeon;
    v45BeginDungeon = function(pending){
      var r = __v4635OrigBeginDungeon.apply(this, arguments);
      try{
        if(r && G && G.v45 && G.v45.mode === 'dungeon' && G.v45.dungeon){
          var run = G.v45.dungeon, room = run.rooms && run.rooms[run.index];
          if(room && room.type === 'boss') v4635DungeonBossAdjust(G.v45, room);
        }
      }catch(e){}
      return r;
    };
  }
  if(typeof v45DungeonLoadRoom === 'function'){
    var __v4635OrigLoadDungeonRoom = v45DungeonLoadRoom;
    v45DungeonLoadRoom = function(v, idx){
      var r = __v4635OrigLoadDungeonRoom.apply(this, arguments);
      try{
        var vv = G && G.v45, run = vv && vv.dungeon, room = run && run.rooms && run.rooms[idx];
        if(room && room.type === 'boss') v4635DungeonBossAdjust(vv, room);
      }catch(e){}
      return r;
    };
  }

  /* ==========================================================================
   * 7) 指针前置钩子（插在 muse34 listener 之前）+ drawAll 包装
   * ========================================================================== */
  function v4635PointerPre(e){
    if(!e || e.__muse34Handled || e.__v4635Handled) return false;
    var p = (typeof canvasPos === 'function') ? canvasPos(e) : null;
    if(!p) return false;
    function hit(r){ return r && r.w > 0 && r.h > 0 && pointInRect(p, r); }
    function take(){ e.__v4635Handled = true; e.__muse34Handled = true; try{ e.preventDefault(); }catch(_){} try{ e.stopImmediatePropagation(); }catch(_){} try{ e.stopPropagation(); }catch(_){} }
    // 1) 每日分享弹层打开时，独占点击
    if(v4635ShareState.open && typeof MODE !== 'undefined' && MODE === 'menu'){
      var sr = v4635ShareState.rects || {};
      if(sr.copy && hit(sr.copy)){ take(); v4635ShareCopy(); return true; }
      if((sr.close && hit(sr.close)) || !hit(sr.panel)){ take(); v4635CloseShare(); return true; }
      if(hit(sr.panel)){ take(); return true; }
      return false;
    }
    // 1.5) 每日挑战页的分享按钮：muse34 原处理器只弹 prompt，这里前置接管成预览弹层
    if(typeof MODE !== 'undefined' && MODE === 'menu' && typeof menuPage !== 'undefined' && menuPage === 'daily'){
      var dsr = null;
      try{ dsr = (window.__muse34 && window.__muse34.dailyShareRect) ? window.__muse34.dailyShareRect() : null; }catch(e){}
      if(hit(dsr)){ take(); v4635DailyShare(); return true; }
      return false;
    }
    if(typeof MODE === 'undefined' || (MODE !== 'over' && MODE !== 'win')) return false;
    // 2) 经典结算双按钮
    if(typeof G !== 'undefined' && G && !G.v45){
      var btns = (typeof v4635ClassicEndButtons === 'function') ? v4635ClassicEndButtons() : [];
      for(var i = 0; i < btns.length; i++){
        if(hit(btns[i])){
          take();
          v4635ClickFlash(btns[i].id === 'swap' ? '正在切换流派…' : '同构筑重开中…');
          if(btns[i].id === 'swap') v4635ClassicSwapBuild();
          else { try{ quickStartGame(true); }catch(err){} }
          return true;
        }
      }
      return false;
    }
    // 3) V45 结算双按钮（绕过 muse34 旧逻辑，点击必有反馈与兜底重试）
    if(typeof G !== 'undefined' && G && G.v45 && G.v45.result && typeof V45_UI !== 'undefined' && V45_UI && V45_UI.resultRects && V45_UI.resultRects.buttons){
      var rb = V45_UI.resultRects.buttons;
      for(var j = 0; j < rb.length; j++){
        if((rb[j].id === 'same_build' || rb[j].id === 'swap_build') && hit(rb[j])){
          var tm = nowMs();
          if(window.__v4635ClickLock && tm - window.__v4635ClickLock < 320){ take(); return true; }
          window.__v4635ClickLock = tm;
          take();
          var isSwap = rb[j].id === 'swap_build';
          v4635ClickFlash(isSwap ? '正在切换流派…' : '同构筑重开中…');
          var ok = false;
          try{ ok = isSwap ? v4635V45SwapBuild() : v4635V45Replay(); }catch(err){}
          if(!ok){
            setTimeout(function(){
              try{ if(G && G.v45 && G.v45.result && (MODE === 'over' || MODE === 'win')){ if(isSwap) v4635V45SwapBuild(); else v4635V45Replay(); } }catch(_){}
            }, 80);
          }
          return true;
        }
      }
    }
    return false;
  }
  window.__v4635PointerPre = v4635PointerPre;

  if(typeof drawAll === 'function'){
    var __v4635OrigDrawAll = drawAll;
    drawAll = function(){
      try{ v4635DrainBannerSources(); }catch(e){}
      var r = __v4635OrigDrawAll.apply(this, arguments);
      try{ if(typeof MODE !== 'undefined' && MODE === 'playing'){ v4635DrawBossEdge(); v4635DrawBannerOverlay(); } }catch(e){ drawErr('overlay', e); }
      try{ v4635DrawShareModal(); }catch(e){ drawErr('shareModal', e); }
      try{ v4635DrawClickFlash(); }catch(e){}
      return r;
    };
  }

  // V45 结算动作最终落点：原始 v45ResultAction 会把 same_build 回退成默认武器，这里在更外层接管
  if(typeof v45ResultAction === 'function'){
    var __v4635OrigV45ResultAction = v45ResultAction;
    v45ResultAction = function(id){
      id = String(id || '');
      try{
        if(G && G.v45 && G.v45.result){
          if(id === 'same_build' || id === 'replay'){
            if(v4635V45Replay()) return;
          } else if(id === 'swap_build'){
            if(v4635V45SwapBuild()) return;
          } else if(id === 'next'){
            var keepW = (G.usedWeapons && G.usedWeapons[0]) || safe(function(){ return G.player.weapons[0].id; }, '') || PROF.manual20 || '';
            if(keepW && typeof WEAPONS !== 'undefined' && WEAPONS[keepW]) window.__v4634V45SwapWeapon = keepW;
          }
        }
      }catch(e){}
      return __v4635OrigV45ResultAction.apply(this, arguments);
    };
  }

  // 主动退出（保留 50% 金币）时同步清理“继续战斗”残留，避免主页还挂着旧局入口
  if(typeof window.__muse34ExitConfirm === 'function'){
    var __v4635OrigExitConfirm = window.__muse34ExitConfirm;
    window.__muse34ExitConfirm = function(){
      var r = __v4635OrigExitConfirm.apply(this, arguments);
      try{ window.__v4635ClearResume(); }catch(e){}
      return r;
    };
  }
  window.__muse35 = {
    version: ver,
    pushBanner: v4635PushBanner,
    bannerQueue: function(){ var q = v4635Bn.q.slice(); if(v4635Bn.cur) q.unshift(v4635Bn.cur); return q.map(function(x){ return { text:x.text, rank:x.rank, t:x.t, dur:x.dur, key:x.key }; }); },
    clearBannerQueue: function(){ v4635Bn.q = []; v4635Bn.cur = null; },
    classicButtons: v4635ClassicEndButtons,
    swapClassic: v4635ClassicSwapBuild,
    swapV45: v4635V45SwapBuild,
    replayV45: v4635V45Replay,
    reviewCard: v4635DrawReviewCard,
    prepReview: v4635PrepareReview,
    currencyText: v4635CurrencyText,
    deathTip: v4635DeathTip,
    shareState: function(){ return v4635ShareState; },
    openShare: function(){ v4635DailyShare(); },
    copyShare: v4635ShareCopy,
    closeShare: v4635CloseShare,
    shareLayout: v4635ShareLayout,
    clearResume: window.__v4635ClearResume,
    moreIcon: window.__v4635MoreIcon,
    bossAdjust: v4635DungeonBossAdjust,
    hazard: function(o){ try{ if(typeof spawnHazard === 'function') spawnHazard(o); }catch(e){} },
    drawSummary: drawRunSummary,
    drawModes: drawModesPage,
    lastClassicReview: function(){ return window.__v4635LastClassicReview || null; },
    lastClassicSummary: function(){ return window.__v4635LastClassicSummary || null; }
  };
})();