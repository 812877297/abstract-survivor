/* ==========================================================================
 * V4.6.36 —— Muse 对 V4.6.35 复测反馈落地
 * 1) 横幅真单队列：接管旧横幅所有来源（G.banners/G.centers/G.v46.activeBanner/bannerQ/fallback/muse34），
 *    同一时刻只显示 1 条、每条 <=1.6s；危险预警 rank>=4 立即抢占且永不被遮挡
 * 2) 同构筑名实相符：重开时保留全部武器等级 + 被动层数（经典 + 剧情/连战/秘境），首屏横幅列清单
 * 3) 剧情撤离接入统一结算卡：局内金币/保留比例/到账/通关奖励/熟练度/双重重开，剧情页版本号补齐
 * 4) 存活计时按真实时间口径（低帧率不再把几分钟显示成几秒），结算同步
 * 5) 升级卡短视口自适应、模式卡徽标不压说明、秘境异变前置预告 + 通关种子分享
 * 6) 每日分享昨日对比、主页成长目标进度条/差额、经典结算按钮动态写“差 X 级→再来一局”
 * 只做增量包装/覆盖；所有导出挂在 window.__muse36。
 * ========================================================================== */
(function(){
  var ver = '4.6.36';
  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }
  function drawErr(tag, e){ try{ window.__muse36DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function fitText(txt, maxW, fs, weight){
    try{
      txt = String(txt == null ? '' : txt);
      ctx.save(); ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
      if(ctx.measureText(txt).width <= maxW){ ctx.restore(); return txt; }
      var s = txt;
      while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      ctx.restore();
      return s + '…';
    }catch(e){ return String(txt == null ? '' : txt); }
  }
  function hit(r, p){ return r && p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function at(x, y, w, h, id, extra){ var o = { x:x, y:y, w:w, h:h, id:id }; if(extra) for(var k in extra) o[k] = extra[k]; return o; }
  function roundRect(x, y, w, h, r){ try{ rr(x, y, w, h, r); }catch(e){} }

  /* ==================== 1. 统一横幅单队列 ==================== */
  var BQ = { cur:null, q:[], lastKey:'', lastAt:-9999, lastDangerAt:-9999, lastTick:0 };
  var __v4636OrigM35Clear = (window.__muse35 && typeof window.__muse35.clearBannerQueue === 'function') ? window.__muse35.clearBannerQueue : null;
  function queueSnapshot(){
    var q = []; if(BQ.cur) q.push(BQ.cur);
    for(var i = 0; i < BQ.q.length; i++) q.push(BQ.q[i]);
    return q.map(function(x){ return { text:x.text, rank:x.rank, t:x.t, dur:x.dur, key:x.key, color:x.color }; });
  }
  function m37Active(){
    try{ return !!(window.__muse37HintActive && window.__muse37 && typeof window.__muse37.hint === 'function'); }catch(e){ return false; }
  }
  function bannerRank(txt, rank){
    if(rank) return rank;
    return /预警|红圈|查岗|点名|BOSS 来了|周一出现|危险/.test(String(txt || '')) ? 4 : 2;
  }
  function pushBanner(txt, color, dur, key, rank, force){
    try{
      txt = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
      if(!txt) return false;
      var rk = bannerRank(txt, rank);
      var now = nowMs();
      var k = String(key || ('b:' + txt));
      if(m37Active()){
        if(k.indexOf('keepbuild') === 0) return false;
        var opt = { color:color || '#FFE27A', key:k, dur:1.2 };
        var P37 = window.__muse37.PRI || {};
        if(rk >= 4) opt.priority = P37.DANGER;
        else if(rk >= 3) opt.priority = P37.BOSS;
        return window.__muse37.hint(txt, opt);
      }
      if(!force && ((BQ.cur && BQ.cur.key === k && BQ.cur.t < BQ.cur.dur - 0.25) || (BQ.lastKey === k && now - BQ.lastAt < 1200))) return false;
      // 每条上限 1.6s（危险预警也不拖沓）；下限 1.0s 保证可读
      var d = clamp(Number(dur) || 1.6, 1.0, 1.6);
      if(rk >= 4) d = Math.min(1.6, d);
      var it = { text:txt, color:color || '#FFE27A', dur:d, rank:rk, key:k, t:0, born:now };
      if(rk >= 4){
        // 危险预警：立即抢占；旧的未显示完危险排在队首，非危险排队等待
        var prev = BQ.cur;
        var dangerKeep = [];
        if(prev && prev.rank >= 4) dangerKeep.push(prev);
        for(var i = 0; i < BQ.q.length; i++) if(BQ.q[i].rank >= 4) dangerKeep.push(BQ.q[i]);
        BQ.cur = it; BQ.lastKey = k; BQ.lastAt = now;
        BQ.q = dangerKeep.concat(BQ.q.filter(function(x){ return x.rank < 4; }));
        while(BQ.q.length > 10) BQ.q.pop();
        if(now - BQ.lastDangerAt > 1800){ BQ.lastDangerAt = now; safe(function(){ sfx && sfx('warn'); }); }
        return true;
      }
      if(BQ.cur && BQ.cur.rank >= 4){ BQ.q.push(it); return true; }
      if(!BQ.cur){ BQ.cur = it; BQ.lastKey = k; BQ.lastAt = now; return true; }
      BQ.q.push(it);
      while(BQ.q.length > 10) BQ.q.pop();
      return true;
    }catch(e){ return false; }
  }
  function drainBannerSources(){
    if(typeof G === 'undefined' || !G || typeof MODE === 'undefined' || MODE !== 'playing') return;
    try{ if(__v4636OrigM35Clear) __v4636OrigM35Clear(); }catch(_){}
    var now = Number(G.t) || 0;
    function drainList(arr, fallbackDur, rank){
      if(!Array.isArray(arr) || !arr.length) return;
      var cp = arr.slice(); arr.length = 0;
      for(var i = 0; i < cp.length; i++){
        var b = cp[i]; if(!b) continue;
        var life = (b.life !== undefined) ? Number(b.life) : Number(b.dur !== undefined ? b.dur : fallbackDur);
        if(!(life > 0.05)) continue;
        var txt = b.text || b.txt; if(!txt) continue;
        pushBanner(txt, b.color, life, b.v4635Key || b.key || ('d:' + txt), b.rank || rank);
      }
    }
    drainList(G.banners, 1.6, 2);
    drainList(G.centers, 1.6, 2);
    drainList(G._v4613BannerFallback, 1.6, 2);
    try{
      var s = G.v46 || null;
      if(s){
        if(s.activeBanner){
          var ab = s.activeBanner;
          pushBanner(ab.text || ab.txt, ab.color, 1.6, ab.key || ('v46a:' + (ab.text || ab.txt || '')), ab.rank || 2);
          s.activeBanner = null;
        }
        if(Array.isArray(s.bannerQ) && s.bannerQ.length){
          var bq = s.bannerQ.slice(); s.bannerQ.length = 0;
          for(var j = 0; j < bq.length; j++){
            var qb = bq[j]; if(!qb) continue;
            pushBanner(qb.text || qb.txt, qb.color, 1.6, qb.key || ('v46q:' + (qb.text || qb.txt || '')), qb.rank || 2);
          }
        }
      }
    }catch(e){}
    var gb = G._v4634GoalBanner;
    if(gb && now < (gb.until || 0) && !gb._v4636Pushed){ gb._v4636Pushed = true; pushBanner(gb.text || '开局小目标', '#FFD23F', 1.6, 'goal:' + (gb.text || ''), 2); }
    if(gb) gb.until = -1;
    var er = G._v4634EvtResult;
    if(er && now < (er.until || 0) && !er._v4636Pushed){ er._v4636Pushed = true; pushBanner('事件完成：' + er.name + ' · 奖励：' + er.reward, '#34D399', 1.6, 'evtr:' + er.name, 2); }
    if(er) er.until = -1;
    var eb = G._v4634EvtBanner;
    if(eb && now < (eb.until || 0) && !eb._v4636Pushed){ eb._v4636Pushed = true; pushBanner('随机事件 · ' + eb.name + '：' + (eb.desc || '') + ' · 奖励：' + eb.reward, eb.color || '#FFD23F', 1.6, 'evt:' + eb.name, 2); }
    if(eb) eb.until = -1;
    if(G._v4634TutDangerUntil){
      if(now < G._v4634TutDangerUntil && !G._v4636TutDangerP){ G._v4636TutDangerP = true; pushBanner('红圈预警！倒计时结束前离开圈内', '#FF9F1C', 1.6, 'tutdanger', 4); }
      G._v4634TutDangerUntil = 0;
    } else if(G._v4634TutTip){
      if(now < (G._v4634TutTip.until || 0) && !G._v4634TutTip._v4636Pushed){ G._v4634TutTip._v4636Pushed = true; pushBanner(G._v4634TutTip.text, '#FFD23F', 1.6, 'tuttip', 2); }
      G._v4634TutTip.until = -1;
    }
  }
  function advanceBanner(now){
    var dt = BQ.lastTick ? Math.min(0.35, Math.max(0, (now - BQ.lastTick) / 1000)) : 0;
    BQ.lastTick = now;
    if(BQ.cur){
      BQ.cur.t += dt;
      if(BQ.cur.t >= BQ.cur.dur){ BQ.cur = null; }
    }
    if(!BQ.cur && BQ.q.length){
      var nx = BQ.q.shift();
      if(nx && nx.rank >= 4 && BQ.cur && BQ.cur.rank < 4) BQ.cur = null;
      BQ.cur = nx; BQ.cur.t = 0;
      BQ.lastKey = nx.key; BQ.lastAt = now;
    }
  }
  function drawBannerOverlay(){
    if(typeof G === 'undefined' || !G || typeof MODE === 'undefined' || MODE !== 'playing') return;
    if(G.v46 && G.v46.modal) return;
    if(typeof G.paused !== 'undefined' && G.paused) return;
    var now = nowMs();
    advanceBanner(now);
    if(!BQ.cur) return;
    var it = BQ.cur;
    var a = 1;
    if(it.t < 0.12) a = it.t / 0.12;
    else if(it.t > it.dur - 0.18) a = Math.max(0, (it.dur - it.t) / 0.18);
    a = clamp(a, 0, 1);
    if(a <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = a;
    var danger = it.rank >= 4;
    var fs = W < 420 ? 12 : 13, maxTextW = W - 58;
    var lines = null, txt = '';
    ctx.font = '800 ' + fs + 'px ' + FONT;
    if(it.rank >= 5 && ctx.measureText(it.text).width > maxTextW){
      // 同构筑保留清单：窄屏两行完整显示武器等级+被动，不省略
      var lfs = W < 420 ? 11.2 : 12.2;
      ctx.font = '800 ' + lfs + 'px ' + FONT;
      var wrapped = (typeof wrapLines === 'function') ? wrapLines(it.text, maxTextW) : [it.text];
      if(wrapped.length > 2){
        var second = wrapped.slice(1).join(' ');
        wrapped = [wrapped[0], fitText(second, maxTextW, lfs, 800)];
      }
      lines = wrapped; fs = lfs;
    } else {
      txt = fitText(it.text, maxTextW, fs, 800);
      ctx.font = '800 ' + fs + 'px ' + FONT;
    }
    var tw = 0;
    if(lines){ for(var wi = 0; wi < lines.length; wi++) tw = Math.max(tw, ctx.measureText(lines[wi]).width); }
    else tw = Math.min(maxTextW, ctx.measureText(txt).width);
    var lineH = fs + 5;
    var w = tw + 44, h = lines ? (lines.length * lineH + 18) : 34, x = W / 2 - w / 2;
    var baseY = Math.max(132, H * 0.155);
    // 极矮视口避让：不压 HUD 顶部血条/等级区
    if(H < 500) baseY = Math.max(104, Math.min(baseY, H * 0.20));
    var y = baseY - h / 2;
    var pulse = 0.5 + 0.5 * Math.sin(now / 120);
    ctx.fillStyle = 'rgba(10,8,24,0.95)'; roundRect(x, y, w, h, lines ? 14 : 17); ctx.fill();
    if(danger){ ctx.fillStyle = 'rgba(255,77,94,' + (0.14 + 0.10 * pulse).toFixed(3) + ')'; roundRect(x, y, w, h, lines ? 14 : 17); ctx.fill(); }
    ctx.strokeStyle = danger ? 'rgba(255,90,110,' + (0.78 + 0.22 * pulse).toFixed(3) + ')' : 'rgba(255,226,122,0.72)';
    ctx.lineWidth = danger ? 2.6 : 1.8; roundRect(x, y, w, h, lines ? 14 : 17); ctx.stroke();
    ctx.fillStyle = danger ? '#FFD7DC' : '#FFF4D0';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if(lines){
      for(var lj = 0; lj < lines.length; lj++) ctx.fillText(lines[lj], W / 2, y + 9 + lineH / 2 + lj * lineH + 0.5);
    } else {
      ctx.fillText(txt, W / 2, y + h / 2 + 1);
    }
    ctx.restore();
  }

  // 把 muse35 导出的 pushBanner / bannerQueue / clearBannerQueue 都接到新队列
  try{
    if(window.__muse35){
      window.__muse35.pushBanner = function(txt, color, dur, key, rank, force){ return pushBanner(txt, color, dur, key, rank, force); };
      window.__muse35.bannerQueue = function(){ return queueSnapshot(); };
      window.__muse35.clearBannerQueue = function(){ BQ.cur = null; BQ.q = []; BQ.lastKey = ''; if(__v4636OrigM35Clear) __v4636OrigM35Clear(); };
    }
  }catch(e){}

  /* ==================== 2. 真实存活计时（低帧率不缩水） ==================== */
  function v4636ActiveTime(){
    try{
      if(typeof G === 'undefined' || !G) return 0;
      var gt = Math.max(0, Number(G.t) || 0);
      var rt = Math.max(0, Number(G._v4636Rt) || 0);
      return Math.max(gt, rt);
    }catch(e){ return 0; }
  }
  function tickRealTime(){
    try{
      if(typeof G === 'undefined' || !G || typeof MODE === 'undefined' || MODE !== 'playing') { RT.last = 0; return; }
      if(G._v4636GRef !== G){ G._v4636GRef = G; G._v4636Rt = 0; RT.last = 0; }
      if(G.paused || G.pausedByBlur || (G.v46 && (G.v46.modal || G.v46.paused))) { RT.last = 0; return; }
      var now = nowMs();
      if(RT.last > 0){
        var d = (now - RT.last) / 1000;
        if(d > 0 && d < 1.0){ G._v4636Rt = Math.max(0, Number(G._v4636Rt) || 0) + d; G._v4636Rt = Math.max(G._v4636Rt, Number(G.t) || 0); }
      }
      RT.last = now;
    }catch(e){}
  }
  var RT = { last:0 };
  try{ window.v4636ActiveTime = v4636ActiveTime; }catch(e){}

  /* ==================== 3. 同构筑保留全部武器等级 + 被动层数 ==================== */
  var PendingBuild = null, PendingAt = 0, LastKept = null;
  function cloneDeep(x){ try{ return JSON.parse(JSON.stringify(x)); }catch(e){ return null; } }
  function v4636SnapshotBuild(){
    try{
      if(typeof G === 'undefined' || !G || !G.player) return null;
      var p = G.player;
      var weapons = [];
      if(Array.isArray(p.weapons)){
        for(var i = 0; i < p.weapons.length; i++){
          var w = p.weapons[i]; if(!w) continue;
          var cp = cloneDeep(w); if(cp) weapons.push(cp);
        }
      }
      var passives = {}; try{ passives = cloneDeep(p.passives || {}) || {}; }catch(e){ passives = {}; }
      return {
        weapons: weapons,
        passives: passives,
        usedWeapons: Array.isArray(G.usedWeapons) ? G.usedWeapons.slice() : [],
        weaponName: (typeof WEAPONS !== 'undefined' && G.player.weapons && G.player.weapons[0] && WEAPONS[G.player.weapons[0].id] ? WEAPONS[G.player.weapons[0].id].name : ''),
        runId: G.runId, gRef: G, resultRef: (G.v45 ? G.v45.result : null), at: Date.now()
      };
    }catch(e){ return null; }
  }
  function buildSummary(snap){
    var arr = [];
    try{
      var PM = (typeof WEAPONS !== 'undefined') ? WEAPONS : null;
      for(var i = 0; i < snap.weapons.length; i++){
        var w = snap.weapons[i]; if(!w) continue;
        var nm = (PM && PM[w.id] && PM[w.id].name) ? PM[w.id].name : String(w.id || '武器');
        arr.push(nm + ' Lv' + (w.lvl || 1));
      }
      var names = [];
      try{ if(typeof P_MAP !== 'undefined' && P_MAP){ for(var k in snap.passives){ if(snap.passives[k] > 0){ var pm = P_MAP[k]; names.push((pm && pm.name ? pm.name : k) + '×' + snap.passives[k]); } } } }catch(e){}
      var txt = '同构筑保留：' + arr.join('、') + (names.length ? (' · 被动 ' + names.join('、')) : ' · 无被动');
      return { text:txt, weapons:arr.slice(), passives:names.slice() };
    }catch(e){ return { text:'同构筑保留全部武器等级与被动层数', weapons:arr, passives:[] }; }
  }
  function applyBuild(snap){
    try{
      if(!snap || typeof G === 'undefined' || !G || !G.player) return false;
      var p = G.player;
      var weapons = cloneDeep(snap.weapons) || [];
      for(var i = 0; i < weapons.length; i++){
        var w = weapons[i]; if(!w) continue;
        if(w.t === undefined) w.t = 0.15;
        if(w.evolved === undefined) w.evolved = false;
        if(w.disabledT === undefined) w.disabledT = 0;
        if(!w.lvl || w.lvl < 1) w.lvl = 1;
      }
      p.weapons = weapons;
      p.passives = {};
      try{
        if(typeof P_MAP !== 'undefined' && P_MAP){
          for(var id in snap.passives){
            var n = Math.max(0, Math.floor(Number(snap.passives[id]) || 0));
            for(var c = 0; c < n; c++){
              var pdef = P_MAP[id];
              if(pdef && typeof pdef.apply === 'function') pdef.apply(p);
            }
            if(n > 0) p.passives[id] = n;
          }
        }
      }catch(e){}
      G.usedWeapons = Array.isArray(snap.usedWeapons) ? snap.usedWeapons.slice() : weapons.map(function(w){ return w.id; });
      try{ if(typeof p.maxHp === 'number' && p.maxHp > 0) p.hp = p.maxHp; }catch(e){}
      try{ if(typeof checkEvolutions === 'function') checkEvolutions(); }catch(e){}
      var sum = buildSummary({ weapons:weapons, passives:snap.passives });
      G._v4636KeptBuild = sum;
      LastKept = sum;
      window.__v4636LastKept = { text:sum.text, weapons:sum.weapons, passives:sum.passives, at:Date.now() };
      pushBanner(sum.text, '#8EF0C0', 1.6, 'keepbuild:' + sum.text, 5, true);
      return true;
    }catch(e){ return false; }
  }
  function consumePendingBuild(snap){
    if(!snap || typeof G === 'undefined' || !G || !G.player) return false;
    if(snap.gRef === G) return false;
    if(snap.runId !== undefined && G.runId === snap.runId && G === snap.gRef) return false;
    var ok = applyBuild(snap);
    if(ok){ PendingBuild = null; PendingAt = 0; }
    return ok;
  }
  function scheduleKeepBuild(snap){ PendingBuild = snap; PendingAt = Date.now(); }

  /* ==================== 4. 经典同构筑/换流派包装 ==================== */
  if(typeof quickStartGame === 'function'){
    var __v4636OrigQuickStart = quickStartGame;
    quickStartGame = function(keepRule){
      var snap = null;
      try{
        if(keepRule && typeof MODE !== 'undefined' && (MODE === 'over' || MODE === 'win') && typeof G !== 'undefined' && G && G.player && !G.v45) snap = v4636SnapshotBuild();
      }catch(e){}
      var r = __v4636OrigQuickStart.apply(this, arguments);
      if(snap){ if(!consumePendingBuild(snap)) scheduleKeepBuild(snap); }
      return r;
    };
  }
  // 动态按钮文案：差 X 级进化→再来一局
  function sameBuildLabel(){
    try{
      if(typeof G === 'undefined' || !G || !G.player || G.v45) return null;
      var rv = (typeof v4616BuildRunReview === 'function') ? v4616BuildRunReview({ kind:'classic', win:false }) : null;
      if(!rv) return null;
      if(window.__muse35 && window.__muse35.prepReview) rv = window.__muse35.prepReview(rv);
      var evo = rv.evo || {};
      if(evo.evolved) return '同构筑再刷高分';
      var wNeed = Math.max(0, (evo.maxLv || 6) - (evo.weaponLv || 1));
      var pNeed = Math.max(0, (evo.needPassive || 2) - (evo.passiveLv || 0));
      var need = wNeed + pNeed;
      if(need <= 0) return '同构筑重开';
      if(need > 99) return '同构筑重开';
      return '差' + need + '级→再来一局';
    }catch(e){ return null; }
  }
  if(window.__muse35 && typeof window.__muse35.classicButtons === 'function'){
    var __v4636OrigClassicButtons = window.__muse35.classicButtons;
    window.__muse35.classicButtons = function(){
      var arr = __v4636OrigClassicButtons.apply(this, arguments);
      try{
        if(arr && arr[0] && arr[0].id === 'same'){
          var lb = sameBuildLabel();
          if(lb) arr[0].label = lb;
        }
      }catch(e){}
      return arr;
    };
  }

  /* ==================== 5. 剧情主动撤离 → 统一结算卡 ==================== */
  function storyEvacResult(){
    try{
      if(typeof G === 'undefined' || !G || !G.v45 || typeof V45_UI === 'undefined') return null;
      var v = G.v45;
      if(!v || (v.mode !== 'story' && v.mode !== 'hidden')) return null;
      var partial = (typeof v4634V45PartialReward === 'function') ? v4634V45PartialReward() : null;
      var p = G.player || {};
      var el = Math.max(0, Number(partial ? partial.elapsed : 0) || 0, v4636ActiveTime(), Number(v.elapsed) || v.timeSec || 0);
      var runGold = Math.max(0, Math.floor(Number((partial && partial.runGold !== undefined) ? partial.runGold : G.gold) || 0));
      var goldGain = Math.max(0, Number(partial && partial.gold) || 0);
      var masteryGain = Math.max(0, Number(partial && partial.mastery) || 0);
      // 低帧率下 v.elapsed 偏慢：按真实用时补足规则奖励，保证撤离对账与「每30秒/每60秒」一致
      var wantGain = Math.min(6, Math.floor(el / 30));
      var wantGold = Math.floor(el / 60) * 4;
      if(wantGain > masteryGain || wantGold > goldGain){
        try{
          var vp = (typeof v45Profile === 'function') ? v45Profile() : (PROF && PROF.v45 ? PROF.v45 : null);
          if(vp && wantGain > masteryGain){ vp.mastery = (Number(vp.mastery) || 0) + (wantGain - masteryGain); masteryGain = wantGain; }
          if(wantGold > goldGain){ PROF.gold = (Number(PROF.gold) || 0) + (wantGold - goldGain); goldGain = wantGold; }
          try{ saveProf(); }catch(e){}
        }catch(e){}
      }
      try{ G._v4634StagePaid = true; }catch(e){}
      var rewardGold = Math.max(0, Math.floor(runGold * 0.25));
      var res = {
        kind: v.mode, stageId: v.stageId, name: (v.cfg && v.cfg.name) || v.name || ('关卡 ' + (v.stageId || '')),
        win: false, reason: '主动撤离', stars: 0, starDetail: null,
        rewards: [], newUnlocks: [], newChapters: [], firstClear: false,
        stats: { kills: G.kills || 0, level: p.level || 1, maxCombo: G.maxCombo || 0, dmg: G.dmgDealt || 0, took: G.dmgTaken || 0 },
        elapsed: el, timeSec: Math.max(1, Math.round(el)), kills: G.kills || 0, gold: runGold,
        objectives: [], routeId: v.routeId || '', modifier: v.modifier || '', modDef: v.modDef || null,
        hidden: v.mode === 'hidden', chapterId: v.chapterId, isBoss: !!v.isBoss, ending: false, elevator: false,
        evac: true,
        evacInfo: {
          elapsed: el, runGold: runGold, gold: goldGain, mastery: masteryGain, rewardGold: rewardGold,
          rule: '每 30 秒熟练度 +1（上限 6） · 每 60 秒金币 +4',
          retainedRatio: runGold > 0 ? Math.min(1, goldGain / runGold) : 0
        }
      };
      try{ if(typeof v.recordMastery === 'function'){} }catch(e){}
      v.evac = true; v.result = res; v.finished = true;
      try{ if(typeof v45CleanupField === 'function') v45CleanupField(v); }catch(e){}
      try{ MODE = 'over'; if(G) G.paused = false; }catch(e){}
      try{ window.__v4636LastEvac = res.evacInfo; }catch(e){}
      return res;
    }catch(e){ return null; }
  }
  if(typeof v45PauseAction === 'function'){
    var __v4636OrigPauseAction = v45PauseAction;
    v45PauseAction = function(id){
      id = String(id || '');
      if(id === 'exit'){
        try{
          if(typeof G !== 'undefined' && G && G.v45 && (G.v45.mode === 'story' || G.v45.mode === 'hidden') && !G.v45.result){
            var er = storyEvacResult();
            if(er) return;
          }
        }catch(e){}
      }
      return __v4636OrigPauseAction.apply(this, arguments);
    };
  }
  function drawEvacResult(){
    var res = (G && G.v45 && G.v45.result) ? G.v45.result : null;
    if(!res || !res.evac) return;
    var info = res.evacInfo || {};
    try{ if(typeof v45EnsureSelection !== 'function'){} }catch(e){}
    var px = Math.max(10, (W - Math.min(W - 20, 600)) / 2);
    var pw = Math.min(W - 20, 600);
    var ph = Math.min(H - 12, 560);
    var py = Math.max(6, (H - ph) / 2);
    ctx.save();
    ctx.fillStyle = 'rgba(5,6,14,0.78)'; ctx.fillRect(0, 0, W, H);
    // 标题
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE27A'; ctx.font = '900 ' + (W < 380 ? 24 : 28) + 'px ' + FONT;
    ctx.fillText('已撤离 · 阶段奖励已保留', W / 2, py + 28);
    ctx.fillStyle = '#C9D4FF'; ctx.font = '700 11.5px ' + FONT;
    ctx.fillText(res.name + ' · 主动撤离不算通关，不发放通关奖励/stars', W / 2, py + 54, pw - 28);
    // 统计条
    var statY = py + 68, statH = 30;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(px + 10, statY, pw - 20, statH, 10); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 12px ' + FONT;
    ctx.fillText('存活 ' + fmtTime(v4636ActiveTime()) + ' · 击杀 ' + (res.kills || 0) + ' · Lv' + ((res.stats && res.stats.level) || 1) + ' · 路线 ' + (res.routeId || '主线'), W / 2, statY + statH / 2 + 1);
    // 统一复盘卡
    var cardY = statY + statH + 8, cardH = 134;
    try{
      var rv = (typeof v4616BuildRunReview === 'function') ? v4616BuildRunReview(res) : null;
      if(rv){
        rv.win = true; rv.kind = res.kind; rv.tSec = Math.max(1, Math.round(v4636ActiveTime()));
        if(window.__muse35 && window.__muse35.reviewCard) window.__muse35.reviewCard(px + 14, cardY, pw - 28, rv);
      }
    }catch(e){ drawErr('evacReview', e); }
    // 对账区（高度随内容自适应 + 自动换行，手机/短视口完整显示不截断）
    var rewardY = cardY + cardH + 8;
    var btnH = 42, btnY = py + ph - btnH - 14;
    var maxRewardH = Math.max(76, btnY - rewardY - 8);
    var tx = px + 24, tw = pw - 48;
    var rfs = W < 450 ? 11.6 : 12.4, rlh = W < 450 ? 16.5 : 18.5;
    var rGroups = [
      { color:'#8EF0C0', weight:800, text:'局内金币 G' + (info.runGold || 0) + ' → 撤离保留 25%（每 60 秒 +4）到账 +G' + (info.gold || 0) + ' · 当前余额 G' + (Number(PROF && PROF.gold) || 0) },
      { color:'#FFE6A8', weight:700, text:'熟练度 +' + (info.mastery || 0) + '（每 30 秒 +1，上限 6） · 通关奖励：金币 +G' + (info.rewardGold || 0) + ' / 星尘 / 残页 未发放（需通关）' },
      { color:'#C9D4FF', weight:700, text:'规则：' + (info.rule || '每 30 秒熟练度 +1 / 每 60 秒金币 +4') + ' · 同构筑重开会带回本次武器等级与被动' }
    ];
    var rLines = [];
    try{
      for(var gi = 0; gi < rGroups.length; gi++){
        var g = rGroups[gi];
        ctx.font = g.weight + ' ' + rfs + 'px ' + FONT;
        var gl = (typeof wrapLines === 'function') ? wrapLines(g.text, tw) : [g.text];
        for(var li = 0; li < gl.length; li++) rLines.push({ color:g.color, weight:g.weight, text:gl[li], rule:(gi === 2) });
      }
    }catch(e){
      rLines = [{ color:'#8EF0C0', weight:800, text:'局内金币 G' + (info.runGold || 0) + ' → 到账 +G' + (info.gold || 0) + ' · 熟练度 +' + (info.mastery || 0), rule:false }];
    }
    var needRewardH = Math.ceil(14 + rLines.length * rlh + 10);
    // 高度不够时先去掉规则说明行，再按可用高度裁剪
    var shownLines = rLines.slice();
    while(shownLines.length && (14 + shownLines.length * rlh + 10) > maxRewardH){
      if(shownLines.length > 1 && shownLines[shownLines.length - 1].rule) shownLines.pop();
      else if(shownLines.length > 1) shownLines.pop();
      else break;
    }
    var rewardH = clamp(14 + shownLines.length * rlh + 10, 70, maxRewardH);
    ctx.fillStyle = 'rgba(255,226,122,0.07)'; roundRect(px + 12, rewardY, pw - 24, rewardH, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,122,0.35)'; ctx.lineWidth = 1.2; roundRect(px + 12, rewardY, pw - 24, rewardH, 12); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var ryy = rewardY + 14 + rlh / 2;
    for(var ri = 0; ri < shownLines.length; ri++){
      var rl = shownLines[ri];
      ctx.fillStyle = rl.color; ctx.font = rl.weight + ' ' + rfs + 'px ' + FONT;
      ctx.fillText(rl.text, tx, ryy + ri * rlh);
    }
    // 按钮
    var gap = 8, totalW = Math.min(pw - 24, 430);
    var bw = (totalW - gap * 2) / 3, bx = W / 2 - totalW / 2;
    var r0 = at(bx, btnY, bw, btnH, 'same_build');
    var r1 = at(bx + bw + gap, btnY, bw, btnH, 'swap_build');
    var r2 = at(bx + (bw + gap) * 2, btnY, bw, btnH, 'map');
    var keepLb = '同构筑重开';
    try{
      var evo = rv && rv.evo ? rv.evo : null;
      if(evo && !evo.evolved){
        var need = Math.max(0, (evo.maxLv || 6) - (evo.weaponLv || 1)) + Math.max(0, (evo.needPassive || 2) - (evo.passiveLv || 0));
        if(need > 0 && need <= 99) keepLb = '差' + need + '级→再来一局';
      }
    }catch(e){}
    // 长按钮文案按按钮宽度自动缩小字号，保证“差 X 级→再来一局”完整显示
    var keepFs = Math.round(Math.min(16, Math.max(10.5, (bw - 12) / Math.max(4, keepLb.length))));
    try{ uiButton(r0, keepLb, 'primary', keepFs); }catch(e){}
    try{ uiButton(r1, '换流派重开', 'secondary', Math.round(Math.min(15, Math.max(11, (bw - 8) / 5)))); }catch(e){}
    try{ uiButton(r2, '返回地图', 'ghost', Math.round(Math.min(15, btnH * 0.34))); }catch(e){}
    if(typeof V45_UI !== 'undefined' && V45_UI){
      V45_UI.resultRects = V45_UI.resultRects || {};
      V45_UI.resultRects.buttons = [r0, r1, r2];
    }
    ctx.restore();
  }
  // 外层绘制：剧情撤离不走原 V45 结算（原版不识别 evac）；其余转给原函数
  if(typeof v45DrawResult === 'function'){
    var __v4636OrigV45DrawResult = v45DrawResult;
    v45DrawResult = function(){
      try{ if(typeof G !== 'undefined' && G && G.v45 && G.v45.result && G.v45.result.evac){ drawEvacResult(); return; } }catch(e){ drawErr('evacDraw', e); }
      return __v4636OrigV45DrawResult.apply(this, arguments);
    };
  }

  /* ==================== 6. 秘境异变前置预告 + 种子分享 ==================== */
  var SeedShareRect = null, ToastState = { text:'', color:'#FFE27A', until:0 };
  function showV4636Toast(text, color){
    ToastState.text = String(text || ''); ToastState.color = color || '#FFE27A'; ToastState.until = nowMs() + 2600;
  }
  function drawV4636Toast(){
    if(!ToastState.text || nowMs() > ToastState.until) return;
    ctx.save();
    var fs = W < 420 ? 11.5 : 13, maxW = W - 44;
    var txt = fitText(ToastState.text, maxW - 24, fs, 800);
    ctx.font = '800 ' + fs + 'px ' + FONT;
    var tw = Math.min(maxW, ctx.measureText(txt).width + 24);
    var x = W / 2 - tw / 2, h = 30, y = H - 64;
    ctx.fillStyle = 'rgba(10,8,24,0.94)'; roundRect(x, y, tw, h, 15); ctx.fill();
    ctx.strokeStyle = ToastState.color; ctx.lineWidth = 1.5; roundRect(x, y, tw, h, 15); ctx.stroke();
    ctx.fillStyle = '#FFF8E0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, W / 2, y + h / 2 + 1);
    ctx.restore();
  }
  function dungeonSeedOf(res){
    try{
      if(!res) return '';
      if(res.seed) return String(res.seed);
      if(res.dungeon && res.dungeon.seed) return String(res.dungeon.seed);
      if(res.run && res.run.seed) return String(res.run.seed);
      if(typeof G !== 'undefined' && G && G.v45 && G.v45.run && G.v45.run.seed) return String(G.v45.run.seed);
      if(typeof G !== 'undefined' && G && G.v45 && G.v45.seed) return String(G.v45.seed);
    }catch(e){}
    return '';
  }
  function copyText(text, okMsg, color){
    try{
      if(navigator && navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){ showV4636Toast(okMsg, color || '#B69CFF'); }, function(){ fallbackCopy(text, okMsg, color); });
        return;
      }
    }catch(e){}
    fallbackCopy(text, okMsg, color);
  }
  function fallbackCopy(text, okMsg, color){
    try{
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }catch(e){}
    showV4636Toast(okMsg, color || '#B69CFF');
  }
  function shareDungeonSeed(seed, copyToClipboard){
    seed = String(seed || '');
    if(!seed) return '';
    var base = '';
    try{ base = location.origin + location.pathname; }catch(e){ base = 'https://godjun.cn/survivor/'; }
    var url = base + '?dungeonSeed=' + encodeURIComponent(seed);
    var text = '我在《抽象割草·绷不住了》随机秘境拿到种子 ' + seed + '，打开 ' + url + ' 挑战同一局 4 间房，来比比谁先通关！';
    if(copyToClipboard !== false) copyText(text, '已复制秘境种子：' + seed, '#B69CFF');
    return text;
  }
  function incomingSeedFromUrl(){
    try{
      var m = location.search.match(/[?&]dungeonSeed=([^&]+)/);
      if(!m) return '';
      var s = decodeURIComponent(m[1] || '').trim();
      if(!/^[A-Za-z0-9_-]{1,32}$/.test(s)) return '';
      return s;
    }catch(e){ return ''; }
  }
  var IncomingSeed = incomingSeedFromUrl(), IncomingShown = false;
  function drawDungeonSeedShare(){
    SeedShareRect = null;
    try{
      if(typeof G === 'undefined' || !G || !G.v45 || !G.v45.result || G.v45.result.kind !== 'dungeon') return;
      var res = G.v45.result;
      var seed = dungeonSeedOf(res);
      if(!seed) return;
      var pw = Math.min(W - 20, 600), ph = Math.min(H - 12, 560), px = (W - pw) / 2, py = Math.max(6, (H - ph) / 2);
      var y = py + ph - 71;
      if(ph < 405) return;
      ctx.save();
      var fs = W < 390 ? 9.3 : 10.2, tw = pw - 52;
      var txt = fitText('秘境种子：' + seed + ' · 点此复制链接，好友打开即同种子挑战', tw, fs, 800);
      ctx.font = '800 ' + fs + 'px ' + FONT;
      var ww = Math.min(tw, ctx.measureText(txt).width + 16);
      var x = W / 2 - ww / 2;
      ctx.fillStyle = 'rgba(182,156,255,0.16)'; roundRect(x, y - 1, ww, 18, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(182,156,255,0.65)'; ctx.lineWidth = 1; roundRect(x, y - 1, ww, 18, 9); ctx.stroke();
      ctx.fillStyle = '#E8DCFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, W / 2, y + 9);
      ctx.restore();
      SeedShareRect = at(x - 4, y - 6, ww + 8, 28, 'seedcopy');
      window.__v4636SeedRect = SeedShareRect;
    }catch(e){}
  }
  function patchDungeonOverlay(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'v45overlay') return;
      var o = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
      if(!o || o.type !== 'dungeon_clear' || o._v4636AffixPatched) return;
      var nr = o.nextRoom;
      var af = nr ? (nr.affixId || nr.modifier || '') : '';
      var def = null;
      try{ if(typeof V45_DUNGEON_AFFIX !== 'undefined' && V45_DUNGEON_AFFIX){ def = V45_DUNGEON_AFFIX[af] || null; } }catch(e){}
      var line = '下一间异变：' + (def ? ((def.name || af) + ' · ' + (def.desc || '')) : (af ? af : '无（标准规则）'));
      if(!Array.isArray(o.lines)) o.lines = [];
      if(o.lines.length >= 2) o.lines[1] = fitText(line, Math.max(200, W - 120), 12, 700);
      else o.lines.push(fitText(line, Math.max(200, W - 120), 12, 700));
      // 只保留最多 3 行，避免撑破面板
      if(o.lines.length > 3) o.lines.length = 3;
      o._v4636AffixPatched = true;
      o.title = o.title || '房间完成';
    }catch(e){}
  }
  // 包一层随机秘境启动：好友链接带来的种子在玩家点“随机秘境”时直接使用
  if(typeof v45StartDungeonNew === 'function'){
    var __v4636OrigDungeonStart = v45StartDungeonNew;
    v45StartDungeonNew = function(seed){
      var useSeed = seed;
      if((useSeed === undefined || useSeed === null || useSeed === '') && IncomingSeed){ useSeed = IncomingSeed; }
      var r = __v4636OrigDungeonStart.call(this, useSeed);
      try{
        if(useSeed && IncomingSeed && String(useSeed) === String(IncomingSeed)){
          IncomingSeed = ''; // 消费一次
          try{ showV4636Toast('已按好友种子开秘境：' + String(useSeed), '#B69CFF'); }catch(e){}
        }
      }catch(e){}
      if(PendingBuild) consumePendingBuild(PendingBuild);
      return r;
    };
  }
  // 连战/剧情/秘境启动后恢复同构筑
  ['v45StartStage', 'v45StartBossRushNew'].forEach(function(fnName){
    var orig = (typeof window[fnName] === 'function') ? window[fnName] : (typeof eval('typeof ' + fnName) !== 'undefined' ? eval(fnName) : null);
    if(typeof orig === 'function'){
      var wrapped = function(){
        var r = orig.apply(this, arguments);
        if(PendingBuild) consumePendingBuild(PendingBuild);
        return r;
      };
      try{ eval(fnName + ' = wrapped'); }catch(e){}
      try{ window[fnName] = wrapped; }catch(e){}
    }
  });

  /* ==================== 7. 指针：种子点击 + 秘境同构筑快照 ==================== */
  if(typeof window.__v4635PointerPre === 'function'){
    var __v4636OrigPre = window.__v4635PointerPre;
    window.__v4635PointerPre = function(e){
      if(!e || e.__muse34Handled || e.__v4635Handled) return false;
      var p = null; try{ p = (typeof canvasPos === 'function') ? canvasPos(e) : null; }catch(_){}
      if(!p) return __v4636OrigPre.apply(this, arguments);
      // 秘境种子复制条
      try{
        if(SeedShareRect && hit(SeedShareRect, p) && typeof G !== 'undefined' && G && G.v45 && G.v45.result && G.v45.result.kind === 'dungeon'){
          var seed = dungeonSeedOf(G.v45.result);
          if(seed){ shareDungeonSeed(seed, true); e.__v4635Handled = true; e.__muse34Handled = true; if(e.preventDefault) e.preventDefault(); if(e.stopPropagation) e.stopPropagation(); return true; }
        }
      }catch(_e){}
      var isV45Same = false;
      try{
        if(typeof G !== 'undefined' && G && G.v45 && G.v45.result && G.v45.result.kind === 'dungeon' && typeof V45_UI !== 'undefined' && V45_UI && V45_UI.resultRects && V45_UI.resultRects.buttons){
          var rb = V45_UI.resultRects.buttons;
          for(var i = 0; i < rb.length; i++){
            if(rb[i] && rb[i].id === 'same_build' && hit(rb[i], p)){ isV45Same = true; break; }
          }
        }
      }catch(_e2){}
      if(isV45Same){ scheduleKeepBuild(v4636SnapshotBuild()); }
      var handled = __v4636OrigPre.apply(this, arguments);
      if(isV45Same && !handled && PendingBuild && Date.now() - PendingAt < 400) { PendingBuild = null; PendingAt = 0; }
      return handled;
    };
  }
  if(typeof v45ResultAction === 'function'){
    var __v4636OrigV45Action = v45ResultAction;
    v45ResultAction = function(id){
      id = String(id || '');
      var isSame = false;
      try{
        if((id === 'same_build' || id === 'replay') && typeof G !== 'undefined' && G && G.v45 && G.v45.result){
          scheduleKeepBuild(v4636SnapshotBuild()); isSame = true;
        }
      }catch(e){}
      var r = __v4636OrigV45Action.apply(this, arguments);
      if(isSame && PendingBuild && Date.now() - PendingAt < 500){ consumePendingBuild(PendingBuild); }
      return r;
    };
  }

  /* ==================== 8. 经典结算：存活时间改真实口径 ==================== */
  if(typeof v4616BuildRunReview === 'function'){
    var __v4636OrigBuildReview = v4616BuildRunReview;
    v4616BuildRunReview = function(res){
      var rv = __v4636OrigBuildReview.apply(this, arguments);
      try{
        if(rv && (rv.kind === 'classic' || !rv.kind)){
          var at = v4636ActiveTime();
          if(at > 0){ rv.tSec = Math.max(1, Math.round(at)); rv.survival = Math.max(1, Math.round(at)); if(typeof fmtTime === 'function') rv.timeText = fmtTime(at); }
        }
      }catch(e){}
      return rv;
    };
  }

  /* ==================== 9. 升级卡短视口自适应 ==================== */
  function v4636ColorRgb(hex){
    var h = String(hex || '#59BFA6').replace('#', '');
    if(h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if(!isFinite(n)) n = 0x59BFA6;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function v4636Rgba(hex, a){
    var c = v4636ColorRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function v4636Mix(hexA, hexB, f){
    var a = v4636ColorRgb(hexA), b = v4636ColorRgb(hexB);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
  }
  function v4636PerfNow(){
    try{ return (typeof performance !== 'undefined' && performance && performance.now) ? performance.now() : Date.now(); }catch(e){ return 0; }
  }
  var CardAnim36 = { key:'', born:0 };
  function v4636CardKey(){
    try{
      var arr = (G && Array.isArray(G.choices)) ? G.choices : [];
      var k = '';
      for(var i = 0; i < arr.length; i++){ var c = arr[i] || {}; k += String(c.kind || '') + ':' + String(c.id || '') + '|'; }
      return k + '@' + ((G && G.player && G.player.level) || 0) + ':' + ((G && G.batch) || 0) + ':' + ((G && G.pendingLv) || 0) + ':' + ((G && G.runId) || '');
    }catch(e){ return ''; }
  }

  // 手机竖屏三选一：标题 + 三张横向宽卡上下紧凑排列成一组，整体在屏幕中间垂直居中
  function v4636MiniMetrics(tut){
    var mx = W >= 340 ? 16 : 10;
    var cw = Math.min(430, W - mx * 2);
    var gap = 10;
    var ch = H >= 780 ? 122 : (H >= 660 ? 114 : 108);
    var shortV = H <= 620;
    var titleBase = shortV ? 36 : Math.max(36, Math.min(52, H * 0.075));
    var titleFs = shortV ? clamp(Math.round(H * 0.064), 34, 40) : (W < 420 ? 34 : clamp(Math.round(H * 0.065), 34, 42));
    var subY = shortV ? titleBase + titleFs * 0.62 + 18 : titleBase + titleFs * 0.62 + (W < 420 ? 22 : 26);
    var headerBottom = tut ? (shortV ? subY + 22 + 7.5 : subY + 21 + 8.5) : (subY + 12.5);
    var headerTop = titleBase - titleFs * 0.55;
    var headerH = headerBottom - headerTop;
    var gapH = tut ? 22 : 24;
    var cardsH = ch * 3 + gap * 2;
    var totalH = headerH + gapH + cardsH;
    var dy = Math.max(0, Math.round((H - totalH) / 2 - headerTop - 3));
    var top = Math.round(headerBottom + dy + gapH);
    if(top + cardsH > H - 8) top = Math.max(8, Math.floor(H - 8 - cardsH));
    return { mx: mx, cw: cw, ch: ch, gap: gap, cardsH: cardsH, dy: dy, top: top };
  }

  function v4636CardRects(){
    var n = (typeof G !== 'undefined' && G && Array.isArray(G.choices) && G.choices.length) ? G.choices.length : ((G && G.player && G.player.charBaba) ? 4 : 3);
    var tutTop = (typeof G !== 'undefined' && G && G.tutLevelup);
    var shortV = H <= 620;
    if(n <= 3){
      // 手机竖屏三选一：三张横向宽卡上下紧凑排列（卡与卡留 10px 空隙，不铺满整屏）
      if(W < 700){
        var mm0 = v4636MiniMetrics(!!tutTop);
        var msx = (W - mm0.cw) / 2;
        var mout = [];
        for(var mi = 0; mi < 3; mi++) mout.push({ x: msx, y: mm0.top + mi * (mm0.ch + mm0.gap), w: mm0.cw, h: mm0.ch, idx: mi, miniH: true });
        return mout;
      }
      var gap = W < 420 ? 12 : 18;
      var cw = shortV ? Math.min(348, (W - 48 - gap * 2) / 3) : Math.min(326, (W - 52 - gap * 2) / 3);
      var top = tutTop ? (shortV ? 126 : 132) : (shortV ? 112 : 112);
      var ch = Math.min(shortV ? 436 : 398, Math.max(220, H - top - (shortV ? 16 : 22)));
      var total = cw * 3 + gap * 2, sx = W / 2 - total / 2;
      var sy = Math.max(top, H * 0.53 - ch / 2);
      if(sy + ch > H - (shortV ? 8 : 10)) sy = Math.max(8, H - (shortV ? 8 : 10) - ch);
      var out = [];
      for(var i = 0; i < 3; i++) out.push({ x: sx + i * (cw + gap), y: sy, w: cw, h: ch, idx: i });
      return out;
    }
    var g = W < 420 ? 10 : 14;
    var cols = (n >= 4 && W >= 720) ? 4 : 2;
    if(cols === 4){
      var cw2 = shortV ? Math.min(316, (W - 44 - g * 3) / 4) : Math.min(300, (W - 56 - g * 3) / 4);
      var top2 = tutTop ? (shortV ? 122 : 126) : (shortV ? 106 : 110);
      var ch2 = Math.min(shortV ? 436 : 384, Math.max(250, H - top2 - (shortV ? 16 : 20)));
      var total2 = cw2 * 4 + g * 3, sx2 = W / 2 - total2 / 2;
      var sy2 = Math.max(top2, H * 0.53 - ch2 / 2);
      if(sy2 + ch2 > H - (shortV ? 8 : 10)) sy2 = Math.max(8, H - (shortV ? 8 : 10) - ch2);
      var out4 = [];
      for(var j = 0; j < n; j++) out4.push({ x: sx2 + j * (cw2 + g), y: sy2, w: cw2, h: ch2, idx: j });
      return out4;
    }
    var tight2 = H < 720;
    var top3 = tutTop ? (tight2 ? 130 : 132) : (tight2 ? 108 : 110);
    var g3 = 14, botPad3 = 18;
    var cw3 = Math.min(288, (W - 32 - g3) / 2);
    var avail = Math.max(230, H - top3 - botPad3 - g3);
    var ch3 = Math.min(272, Math.max(190, Math.floor(avail / 2 * 10) / 10));
    var totalW = cw3 * 2 + g3, sx3 = W / 2 - totalW / 2;
    var totalH3 = ch3 * 2 + g3;
    var sy3 = Math.max(top3, Math.round((top3 + H - botPad3 - totalH3) / 2));
    if(sy3 + totalH3 > H - 8) sy3 = Math.max(8, Math.floor(H - 8 - totalH3));
    var out2 = [];
    for(var k = 0; k < n; k++){
      var rr0 = k >> 1, cc0 = k & 1;
      out2.push({ x: sx3 + cc0 * (cw3 + g3), y: sy3 + rr0 * (ch3 + g3), w: cw3, h: ch3, idx: k });
    }
    return out2;
  }

  var W_TIPS36 = {
    slipper: '近战回旋 · 第三拍重击', horn: '近身范围 · 震退周围怪', keyboard: '中远程穿透 · 高频输出',
    bomb: '范围爆炸 · 砸怪堆收益高', stapler: '扇形穿透弹射 · 怪群强', coffee: '抛射焦糖池 · 持续灼烧减速'
  };
  var P_TIPS36 = {
    dmg: '适用全部武器 · 越早拿越赚', cd: '冷却长的武器最受益', spd: '走位拉扯 · 抢豆躲预警',
    mag: '省跑动 · 经验豆更好捡', hp: '立刻抬血 · 提高容错', crit: '暴击 2 倍伤害 · 高频武器强',
    area: '范围武器清怪更广', dur: '延长绷不住等增益时间', auto: '经验豆全图自动飞向你', heal: '残血立刻回 40 血 · 可重复'
  };
  function v4636TipShort(c){
    try{
      if(c.kind === 'bond') return '达成组合自动激活 · 不占槽位';
      if(c.kind === 'wnew' || c.kind === 'wup') return W_TIPS36[c.id] || '自动攻击 · 拿到即生效';
      return P_TIPS36[c.id] || '被动强化 · 选择后立即生效';
    }catch(e){ return ''; }
  }
  function v4636TipExtra(c){
    var id = c.id;
    if(c.kind === 'bond') return '集齐对应武器组合后永久生效，不占强化选择槽位';
    if(c.kind === 'wnew' || c.kind === 'wup'){
      try{
        var evo = EVO[id], m = WEAPONS[id], w = null;
        if(c.kind === 'wup' && G && G.player && G.player.weapons){ for(var i = 0; i < G.player.weapons.length; i++){ if(G.player.weapons[i].id === id){ w = G.player.weapons[i]; break; } } }
        if(w && w.evolved) return '已进化：' + evo.desc;
        if(w && w.lvl + 1 >= m.maxLvl) return '进化需「' + evo.needTxt + '」2 级 →「' + evo.name + '」：' + evo.desc;
        return '满 ' + m.maxLvl + ' 级 +「' + evo.needTxt + '」2 级进化为「' + evo.name + '」';
      }catch(e){}
    }
    if(c.kind === 'psv'){ try{ var ps = P_MAP[id]; if(ps && ps.max && ps.max < 90) return '最多可升到 Lv ' + ps.max; }catch(e){} }
    return '';
  }

  // 按空格分词换行：优先整词换行，并把末行孤字（如只剩「45」）回挪一个词，避免把词语和数字拆散
  function v4636MiniWrap(text, maxW, fs, weight){
    ctx.font = weight + ' ' + fs + 'px ' + FONT;
    var str = String(text == null ? '' : text);
    if(!str) return [];
    if(str.indexOf(' ') < 0) return wrapLines(str, maxW) || [str];
    var rawToks = str.split(/\s+/), toks = [];
    // 把分隔符「·」「✦」和后面的词绑在一起，保证换行时不会在行尾留一个孤零零的圆点
    for(var ti = 0; ti < rawToks.length; ti++){
      if((rawToks[ti] === '·' || rawToks[ti] === '✦') && ti + 1 < rawToks.length){
        toks.push(rawToks[ti] + ' ' + rawToks[ti + 1]); ti++;
      } else toks.push(rawToks[ti]);
    }
    var lines = [], cur = [];
    function lineStr(arr){ return arr.join(' '); }
    function lineW(arr){ return ctx.measureText(lineStr(arr)).width; }
    for(var k = 0; k < toks.length; k++){
      var tok = toks[k];
      if(cur.length && lineW(cur.concat([tok])) > maxW){ lines.push(cur); cur = []; }
      if(ctx.measureText(tok).width <= maxW){ cur.push(tok); }
      else {
        var parts = wrapLines(tok, maxW) || [tok];
        for(var p2 = 0; p2 < parts.length; p2++){
          if(p2 === parts.length - 1) cur = [parts[p2]]; else lines.push([parts[p2]]);
        }
      }
    }
    if(cur.length) lines.push(cur);
    // 末行孤字回挪：上一行至少有两个词，且把最后一个词挪到末行后仍放得下
    if(lines.length >= 2 && lines[lines.length - 1].length && lines[lines.length - 2].length > 1){
      var lastArr = lines[lines.length - 1], prevArr = lines[lines.length - 2];
      if(lineW(lastArr) < maxW * 0.40){
        var cand = [prevArr[prevArr.length - 1]].concat(lastArr);
        if(lineW(cand) <= maxW){ prevArr.pop(); lines[lines.length - 1] = cand; }
      }
    }
    var out = [];
    for(var q = 0; q < lines.length; q++) out.push(lineStr(lines[q]));
    return out.length ? out : [str];
  }

  function v4636MiniStar(cx, cy, r, color, rot){
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.fillStyle = color; ctx.beginPath();
    for(var k = 0; k < 8; k++){
      var a = -Math.PI / 2 + k * Math.PI / 4, rr = (k % 2 === 0) ? r : r * 0.34;
      var sx = Math.cos(a) * rr, sy = Math.sin(a) * rr;
      if(k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function v4636DrawRelBox39(x, y, w, h, lines, col, colInk, fs){
    if(!lines || !lines.length || h <= 0) return;
    ctx.save();
    roundRect(x, y, w, h, 8);
    ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.88); ctx.fill();
    ctx.strokeStyle = v4636Rgba(col, 0.48); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = col; roundRect(x + 4, y + 4.5, 2.6, h - 9, 1.3); ctx.fill();
    var lh = (h - 4) / Math.max(1, lines.length);
    for(var li = 0; li < lines.length; li++){
      var txt = String(lines[li] == null ? '' : lines[li]), f = fs;
      ctx.font = '800 ' + f + 'px ' + FONT;
      while(f > 7.2 && ctx.measureText(txt).width > w - 17){ f -= 0.2; ctx.font = '800 ' + f.toFixed(2) + 'px ' + FONT; }
      if(ctx.measureText(txt).width > w - 17) txt = fitText(txt, w - 17, f, 800);
      ctx.fillStyle = li === 0 ? colInk : '#2E4848';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + 10.5, y + 2 + lh * (li + 0.5) + 0.4);
    }
    ctx.restore();
  }

  // 手机竖屏三选一专用：横向宽卡（左图标 + 右标签/标题/完整描述/构筑关系/单行数值条）
  function v4636DrawMiniCard(w, h, v, c, col, colInk, colLine, now, i, hov, pulse){
    var rad = 18;
    var padR = 12;
    // 白卡 + 柔和投影
    ctx.save();
    ctx.shadowColor = hov ? v4636Rgba(col, 0.28) : 'rgba(38,88,74,0.15)';
    ctx.shadowBlur = hov ? 22 : 14; ctx.shadowOffsetY = hov ? 6 : 5;
    var cg = ctx.createLinearGradient(0, 0, w, h);
    cg.addColorStop(0, '#FFFFFF'); cg.addColorStop(0.60, '#FDFEFD'); cg.addColorStop(1, v4636Mix(col, '#FFFFFF', 0.94));
    ctx.fillStyle = cg; roundRect(0, 0, w, h, rad); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = hov ? col : colLine; ctx.lineWidth = hov ? 2.6 : 1.8;
    roundRect(1.2, 1.2, w - 2.4, h - 2.4, rad - 1); ctx.stroke();

    // 卡内装饰（裁剪）：左侧主题色柔和过渡 + 顶部细彩条
    ctx.save();
    roundRect(1.5, 1.5, w - 3, h - 3, rad - 1); ctx.clip();
    var washW = Math.min(168, w * 0.44);
    var wg = ctx.createLinearGradient(0, 0, washW, 0);
    wg.addColorStop(0, v4636Rgba(col, 0.17));
    wg.addColorStop(0.58, v4636Rgba(col, 0.055));
    wg.addColorStop(1, v4636Rgba(col, 0));
    ctx.fillStyle = wg; ctx.fillRect(0, 0, washW, h);
    ctx.fillStyle = v4636Rgba(col, 0.055);
    ctx.beginPath(); ctx.arc(44, h * 0.55, h * 0.47, 0, 6.283); ctx.fill();
    var rib = ctx.createLinearGradient(0, 0, w, 0);
    rib.addColorStop(0, col); rib.addColorStop(0.42, v4636Mix(col, '#FFFFFF', 0.34)); rib.addColorStop(1, v4636Rgba(col, 0.16));
    ctx.fillStyle = rib; ctx.fillRect(0, 0, w, 3.4);
    ctx.restore();

    // 几何参数
    var iconR = h >= 118 ? 23 : (h >= 112 ? 21.5 : 20);
    var iconCx = w >= 345 ? 42 : 39;
    var iconCy = h / 2 + 1.5;
    var contentX = Math.round(iconCx + iconR + 14);
    var contentW = w - contentX - padR;
    var row1Cy = h >= 118 ? 21 : (h >= 112 ? 20 : 18.5);
    var titleFs = h >= 118 ? 18.8 : (h >= 112 ? 18.0 : 17.2);
    var tagFs = h >= 112 ? 9.9 : 9.5;
    var tagH = 18;
    var kbS = 0;
    var kbX = w - padR;
    var kbY = row1Cy;

    // 标签胶囊（左上先读定位，再读标题）
    var tagText = String(v.tag || '升级');
    ctx.font = '800 ' + tagFs + 'px ' + FONT;
    var tagMaxW = w >= 345 ? 112 : 96;
    tagText = fitText(tagText, tagMaxW - 14, tagFs, 800);
    var tagW = Math.min(tagMaxW, Math.max(34, ctx.measureText(tagText).width + 14));
    var tagX = contentX, tagY = row1Cy - tagH / 2 + 0.5;
    roundRect(tagX, tagY, tagW, tagH, tagH / 2);
    ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.80); ctx.fill();
    ctx.strokeStyle = v4636Rgba(col, 0.48); ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = colInk; ctx.font = '800 ' + tagFs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tagText, tagX + tagW / 2, tagY + tagH / 2 + 0.5);

    // 标题
    var titleX = tagX + tagW + 8;
    var titleMaxW = Math.max(56, kbX + 5 - titleX);
    var titleTxt = fitText(String(v.title || ''), titleMaxW, titleFs, 900);
    ctx.font = '900 ' + titleFs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1C323C'; ctx.fillText(titleTxt, titleX, row1Cy + 0.5);

    // V4.6.40：手机选卡去掉右上 1/2/3 数字角标（避免误读为键盘键位）

    // 左侧主题徽章图标
    var haloR = iconR + 5.2 + pulse * 0.9;
    ctx.fillStyle = 'rgba(255,255,255,0.64)';
    ctx.beginPath(); ctx.arc(iconCx, iconCy, haloR, 0, 6.283); ctx.fill();
    ctx.save();
    ctx.strokeStyle = v4636Rgba(col, 0.36); ctx.lineWidth = 1.2; ctx.setLineDash([3.0, 3.2]); ctx.lineDashOffset = -now / 130 - i * 2.1;
    ctx.beginPath(); ctx.arc(iconCx, iconCy, haloR + 2.8, 0, 6.283); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.shadowColor = v4636Rgba(col, 0.28); ctx.shadowBlur = 11; ctx.shadowOffsetY = 4;
    var mg = ctx.createLinearGradient(iconCx - iconR, iconCy - iconR, iconCx + iconR, iconCy + iconR);
    mg.addColorStop(0, v4636Mix(col, '#FFFFFF', 0.30));
    mg.addColorStop(0.52, v4636Mix(col, '#FFFFFF', 0.56));
    mg.addColorStop(1, v4636Mix(col, '#FFFFFF', 0.30));
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, 6.283); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = col; ctx.lineWidth = 2.0; ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR - 3.4, Math.PI * 1.06, Math.PI * 1.70); ctx.stroke();
    if(v.glyph != null){
      ctx.font = '900 ' + Math.round(iconR * 1.10) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = colInk;
      ctx.fillText(String(v.glyph), iconCx, iconCy + 1.2);
    }
    var tw1 = 0.55 + 0.35 * Math.sin(now / 520 + i * 1.7);
    var tw2 = 0.55 + 0.35 * Math.sin(now / 640 + i * 2.3 + 1.2);
    v4636MiniStar(iconCx - iconR - 6.5, iconCy - iconR * 0.72, 3.8, 'rgba(245,192,78,' + (0.78 * tw1).toFixed(2) + ')', now / 1800 + i * 0.4);
    v4636MiniStar(iconCx + iconR + 6.0, iconCy + iconR * 0.55, 3.0, v4636Rgba(col, 0.70 * tw2), -now / 2100 + i * 0.3);

    // 数值面板参数
    var deltaItems = [];
    if(v.delta && v.delta.length){ for(var dq = 0; dq < v.delta.length; dq++){ if(v.delta[dq] != null && String(v.delta[dq]).length) deltaItems.push(String(v.delta[dq]).replace(/\s*→\s*/g, '→')); } }
    var deltaHead = c.kind === 'wnew' ? '初始属性' : (c.kind === 'wup' ? '本次提升' : (c.kind === 'bond' ? '羁绊效果' : '强化效果'));
    var stripH = h >= 118 ? 27 : (h >= 112 ? 25.5 : 24);
    var bottomPad = h >= 118 ? 11 : (h >= 112 ? 10 : 9);
    var hasDelta = deltaItems.length > 0;
    var deltaY = h - bottomPad - (hasDelta ? stripH : 0);
    var relLines = (v.rel && v.rel.length) ? v.rel.slice(0, 2) : [];
    var relFs = h >= 122 ? 9.0 : 8.3, relLh = relFs * 1.27;
    var relH = relLines.length ? (4 + relLines.length * relLh) : 0;
    var relY = deltaY - 4 - relH;
    var descBottomLimit = relLines.length ? (relY - 4) : (deltaY - 6);
    var descTop = row1Cy + titleFs * 0.58 + (h >= 118 ? 5 : 4.5);
    var descText = String(v.desc || '');
    var descFs = h >= 118 ? 12.7 : (h >= 112 ? 12.3 : 11.9);
    var descLh = descFs * 1.40;
    var descLines = v4636MiniWrap(descText, contentW, descFs, 600);
    if(!descLines || !descLines.length) descLines = descText ? [descText] : [];
    var descAvail39 = descBottomLimit - descTop;
    if(relLines.length && descAvail39 < 12) descLines = [];
    var maxLines = Math.max(1, Math.min(2, Math.floor((descAvail39 + 0.5) / descLh)));
    while(descLines.length > maxLines && descFs > 10.6){
      descFs = Math.round((descFs - 0.3) * 10) / 10; descLh = descFs * 1.40;
      descLines = v4636MiniWrap(descText, contentW, descFs, 600);
      if(!descLines || !descLines.length) descLines = descText ? [descText] : [];
    }
    if(descLines.length && descLh > descAvail39 && descAvail39 >= 12){
      descFs = Math.max(9.0, Math.round((descAvail39 / 1.38) * 10) / 10); descLh = descFs * 1.40;
      descLines = v4636MiniWrap(descText, contentW, descFs, 600) || [];
      if(!descLines.length) descLines = descText ? [descText] : [];
      descLines = descLines.slice(0, 1);
    }
    if(relLines.length && !descLines.length){
      // 极矮卡：优先完整保留构筑关系与数值条
    }
    // 小提示（描述下方，一行放得下才显示）
    var tipShort = relLines.length ? '' : (v4636TipShort(c) || '');
    var tipShow = false, tipFs = h >= 118 ? 10.5 : (h >= 112 ? 10.2 : 9.8), tipLh = tipFs * 1.38, tipTxt = '';
    if(tipShort) tipTxt = fitText('✦ ' + tipShort, contentW, tipFs, 700);
    var sectionH = descLines.length * descLh;
    if(tipShort){
      var tryTipY = descTop + descLines.length * descLh + 2.5;
      if(tryTipY + tipLh <= descBottomLimit + 0.5){ tipShow = true; sectionH += 2.5 + tipLh; }
    }
    var descY = descTop + Math.min(9, Math.max(0, (descBottomLimit - descTop - sectionH) * 0.30));
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '600 ' + descFs + 'px ' + FONT; ctx.fillStyle = '#3F5862';
    for(var dl = 0; dl < descLines.length; dl++){
      ctx.fillText(descLines[dl], contentX, descY + descLh * 0.5 + dl * descLh);
    }
    var tipY = descY + descLines.length * descLh + 2.5;
    if(tipShow){
      ctx.font = '700 ' + tipFs + 'px ' + FONT; ctx.fillStyle = '#8A6A22';
      ctx.fillText(tipTxt, contentX, tipY + tipLh * 0.5);
    }

    if(relLines.length) v4636DrawRelBox39(contentX, relY, contentW, relH, relLines, col, colInk, relFs);
    // 数值条：单行完整展示，放不下时先略收字号，再收起左侧小标签，绝不截断
    if(hasDelta){
      var stripX = contentX, stripW = contentW;
      var headFs = h >= 112 ? 9.5 : 9.0;
      ctx.font = '900 ' + headFs + 'px ' + FONT;
      var headW = ctx.measureText(deltaHead).width;
      var sep = ' · ';
      var deltaStr = deltaItems.join(sep);
      var baseDeltaFs = h >= 118 ? 11.0 : (h >= 112 ? 10.7 : 10.4);
      // 同一屏上“本次提升/初始属性”小标签要么全部显示（宽屏），要么全部收起（375/360），避免三张卡样式不一致
      var allowHead = w >= 356;
      var showHead = false, deltaFs = baseDeltaFs, itemsX = 0, itemsMaxW = 0;
      if(allowHead){
        var ix1 = stripX + 11.5 + headW + 7, mw1 = stripX + stripW - ix1 - 7, fs1 = baseDeltaFs;
        while(fs1 > 9.6){
          ctx.font = '700 ' + fs1.toFixed(1) + 'px ' + FONT;
          if(ctx.measureText(deltaStr).width <= mw1) break;
          fs1 -= 0.3;
        }
        ctx.font = '700 ' + Math.max(9.0, fs1).toFixed(1) + 'px ' + FONT;
        if(ctx.measureText(deltaStr).width <= mw1){
          showHead = true; itemsX = ix1; itemsMaxW = mw1; deltaFs = Math.max(9.0, Math.round(fs1 * 10) / 10);
        }
      }
      if(!showHead){
        var ix2 = stripX + 11.5, mw2 = stripW - 18.5, fs2 = baseDeltaFs;
        while(fs2 > 8.6){
          ctx.font = '700 ' + fs2.toFixed(1) + 'px ' + FONT;
          if(ctx.measureText(deltaStr).width <= mw2) break;
          fs2 -= 0.3;
        }
        itemsX = ix2; itemsMaxW = mw2; deltaFs = Math.max(8.6, Math.round(fs2 * 10) / 10);
      }
      ctx.save();
      roundRect(stripX, deltaY, stripW, stripH, 10);
      ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.90); ctx.fill();
      ctx.strokeStyle = v4636Rgba(col, 0.34); ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = col; roundRect(stripX + 5.5, deltaY + 6.5, 2.5, stripH - 13, 1.25); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if(showHead){
        ctx.font = '900 ' + headFs + 'px ' + FONT; ctx.fillStyle = colInk;
        ctx.fillText(deltaHead, stripX + 11.5, deltaY + stripH / 2 + 0.5);
      }
      ctx.font = '700 ' + deltaFs + 'px ' + FONT; ctx.fillStyle = '#294B4B';
      ctx.fillText(deltaStr, itemsX, deltaY + stripH / 2 + 0.5);
      ctx.restore();
    }

    // 首次升级：暖金色虚线高亮
    if(i === 0 && G && G.tutLevelup){
      var pl = 0.5 + 0.5 * Math.sin(now / 170);
      ctx.save();
      ctx.strokeStyle = 'rgba(240,168,52,' + (0.75 + 0.25 * pl).toFixed(2) + ')';
      ctx.lineWidth = 2.0 + pl * 1.0; ctx.setLineDash([8, 5]); ctx.lineDashOffset = -now / 46;
      roundRect(-4, -4, w + 8, h + 8, rad + 4); ctx.stroke();
      ctx.restore();
    }
  }

  function v4636DrawLevelUp(){
    try{
      var opts = (G && Array.isArray(G.choices)) ? G.choices : [];
      var rs = v4636CardRects();
      var now = v4636PerfNow();
      var ck = v4636CardKey();
      if(ck !== CardAnim36.key){ CardAnim36.key = ck; CardAnim36.born = now; }
      var elapsedAll = now - CardAnim36.born;
      ctx.save();

      // ===== 清新版背景：晨雾白绿渐变 + 柔和色块 + 轻盈漂浮小点 =====
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(247,253,250,0.965)');
      bg.addColorStop(0.55, 'rgba(238,250,245,0.955)');
      bg.addColorStop(1, 'rgba(230,246,240,0.965)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var blob1 = ctx.createRadialGradient(W * 0.08, H * 0.10, 0, W * 0.08, H * 0.10, Math.max(W, H) * 0.46);
      blob1.addColorStop(0, 'rgba(150,225,201,0.30)'); blob1.addColorStop(1, 'rgba(150,225,201,0)');
      ctx.fillStyle = blob1; ctx.fillRect(0, 0, W, H);
      var blob2 = ctx.createRadialGradient(W * 0.93, H * 0.12, 0, W * 0.93, H * 0.12, Math.max(W, H) * 0.40);
      blob2.addColorStop(0, 'rgba(255,214,160,0.28)'); blob2.addColorStop(1, 'rgba(255,214,160,0)');
      ctx.fillStyle = blob2; ctx.fillRect(0, 0, W, H);
      var blob3 = ctx.createRadialGradient(W * 0.88, H * 0.92, 0, W * 0.88, H * 0.92, Math.max(W, H) * 0.40);
      blob3.addColorStop(0, 'rgba(164,219,246,0.24)'); blob3.addColorStop(1, 'rgba(164,219,246,0)');
      ctx.fillStyle = blob3; ctx.fillRect(0, 0, W, H);
      var petals = ['#8FDCC5', '#FFD39B', '#A9D8F5', '#F7E3A1', '#F6B9AE'];
      for(var di = 0; di < 12; di++){
        var dx = (di * 167.3 + Math.sin(now / 2600 + di * 1.7) * 26 + now * 0.006) % (W + 30) - 15;
        var dy = (di * 113.7 + now * (0.010 + (di % 3) * 0.004)) % (H + 30) - 15;
        var da = 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(now / 900 + di * 1.3));
        ctx.globalAlpha = da; ctx.fillStyle = petals[di % petals.length];
        ctx.beginPath(); ctx.arc(dx, dy, 2.2 + (di % 3) * 1.0, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // ===== 标题：深墨绿 + 暖橙，无粗黑描边 =====
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      var shortV = H <= 620;
      var miniHdr = (W < 700 && opts.length <= 3) ? v4636MiniMetrics(!!(G && G.tutLevelup)) : null;
      var hdrDy = miniHdr ? miniHdr.dy : 0;
      var titleY = (shortV ? 36 : Math.max(36, Math.min(52, H * 0.075))) + hdrDy;
      var titleFs = shortV ? clamp(Math.round(H * 0.064), 34, 40) : (W < 420 ? 34 : clamp(Math.round(H * 0.065), 34, 42));
      var tLeft = '升级！', tRight = 'LV ' + ((G && G.player && G.player.level) || 1), tgap = Math.max(6, titleFs * 0.18);
      ctx.font = '900 ' + titleFs + 'px ' + FONT;
      var wl = ctx.measureText(tLeft).width, wr = ctx.measureText(tRight).width;
      var tx0 = W / 2 - (wl + tgap + wr) / 2;
      ctx.lineWidth = Math.max(5, titleFs * 0.18); ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(tLeft, tx0, titleY); ctx.strokeText(tRight, tx0 + wl + tgap, titleY);
      ctx.fillStyle = '#1B4D43'; ctx.fillText(tLeft, tx0, titleY);
      ctx.fillStyle = '#EE8A2A'; ctx.fillText(tRight, tx0 + wl + tgap, titleY);
      // 标题旁的小星光装饰（清新版）
      var leafX = tx0 - titleFs * 0.42, leafY = titleY - titleFs * 0.06;
      if(leafX > 10){
        ctx.save();
        var stR = titleFs * 0.24, stR2 = stR * 0.32;
        ctx.fillStyle = '#F5C04E';
        ctx.beginPath();
        for(var stp = 0; stp < 8; stp++){ var sta = -Math.PI / 2 + stp * Math.PI / 4, str = (stp % 2 === 0) ? stR : stR2; var stx = leafX + Math.cos(sta) * str, sty = leafY + Math.sin(sta) * str; if(stp === 0) ctx.moveTo(stx, sty); else ctx.lineTo(stx, sty); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8FDCC5'; ctx.beginPath(); ctx.arc(leafX + stR * 0.95, leafY - stR * 0.72, stR * 0.20, 0, 6.283); ctx.fill();
        ctx.restore();
      }
      // 标题下方三颗小圆点
      ctx.fillStyle = '#FFC978'; ctx.beginPath(); ctx.arc(W / 2, titleY + titleFs * 0.62, 2.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#8FDCC5'; ctx.beginPath(); ctx.arc(W / 2 - 12, titleY + titleFs * 0.62, 2, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#A9D8F5'; ctx.beginPath(); ctx.arc(W / 2 + 12, titleY + titleFs * 0.62, 2, 0, 6.283); ctx.fill();

      // ===== 副标题胶囊 =====
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var subY = shortV ? titleY + titleFs * 0.62 + 18 : titleY + titleFs * 0.62 + (W < 420 ? 22 : 26);
      var subFs = shortV ? (W < 420 ? 11.4 : 15.2) : (W < 420 ? 11.4 : 12.8);
      var pillH = shortV ? (W < 420 ? 25 : 30) : 25;
      var sub;
      if(W < 420){
        sub = (opts.length >= 4 ? '4 选 1' : '三选一') + ' · 点卡片选择 · 选卡暂停';
        if(G && G.pendingLv > 0) sub += ' · 连升剩' + G.pendingLv;
      } else {
        sub = (opts.length >= 4 ? '甲方特权 · 4 选 1' : '三选一 · 选一张') + ' · 点击卡片选择，选卡期间战斗暂停';
        if(G && G.pendingLv > 0) sub += ' · 连升排队剩余 ' + G.pendingLv;
      }
      ctx.font = '700 ' + subFs + 'px ' + FONT;
      var subTxt = fitText(sub, W - 48, subFs, 700);
      var subW = Math.min(W - 24, ctx.measureText(subTxt).width + (shortV ? 38 : 30));
      roundRect(W / 2 - subW / 2, subY - pillH / 2, subW, pillH, pillH / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.fill();
      ctx.strokeStyle = '#BFE3D7'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = '#3F6F63'; ctx.fillText(subTxt, W / 2, subY + 0.5);
      if(G && G.tutLevelup){
        var tpl = 0.5 + 0.5 * Math.sin(now / 190);
        ctx.font = '800 ' + (shortV ? 14.2 : (W < 420 ? 11 : 12.4)) + 'px ' + FONT;
        ctx.fillStyle = 'rgba(184,106,18,' + (0.82 + 0.18 * tpl).toFixed(2) + ')';
        ctx.fillText('第一次升级：点任意一张卡就行（优先拿新武器）', W / 2, subY + (shortV ? 22 : 21), W - 24);
      }

      // ===== 卡片 =====
      for(var i = 0; i < rs.length && i < opts.length; i++){
        var r = rs[i], c = opts[i];
        if(!c) continue;
        var v = (typeof choiceView === 'function') ? choiceView(c) : c;
        if(!v) continue;
        var col = v.color || '#59BFA6';
        // 防止非 hex 颜色导致混合失败
        if(!/^#[0-9a-fA-F]{3,6}$/.test(String(col))) col = '#59BFA6';
        var colInk = v4636Mix(col, '#183B35', 0.62);
        var colLine = v4636Mix(col, '#FFFFFF', 0.28);
        var miniCard = !!(r && r.miniH); // 手机竖屏三选一：横向宽卡上下排列
        var p = miniCard ? clamp(0.84 + elapsedAll / 360, 0, 1) : clamp(0.82 + (elapsedAll - i * 28) / 420, 0, 1);
        if(p <= 0) continue;
        var ease = 1 - Math.pow(1 - p, 3);
        var w = r.w, h = r.h;
        var hov = (typeof pointInRect === 'function' && typeof mouse !== 'undefined' && mouse) ? pointInRect(mouse, r) : false;
        var pulse = 0.5 + 0.5 * Math.sin(now / 460 + i * 1.3);
        var horizontal = (w > h * 1.35 && w > 260);
        var compact = !horizontal && (w < 220 || h < 280);
        var hCompact = horizontal && h < 205;             // 横屏/小屏横向卡压缩成一行标题 + 紧凑数值
        var compactShort = compact && h < 280;            // 四选一/2x2 小屏
        var shortBoost = !horizontal && !compact && H <= 620; // 横屏手机 / 矮窗口：放大字号保证可读
        ctx.save();
        if(hov && !miniCard){
          var pcx = r.x + w / 2, pcy = r.y + h / 2;
          ctx.translate(pcx, pcy); ctx.scale(1.02, 1.02); ctx.translate(-pcx, -pcy);
        }
        ctx.globalAlpha = ease;
        if(miniCard) ctx.translate((1 - ease) * 14, 0);
        else ctx.translate(0, (1 - ease) * 16 - (hov ? 5 : 0));
        ctx.translate(r.x, r.y);
        if(miniCard){
          v4636DrawMiniCard(w, h, v, c, col, colInk, colLine, now, i, hov, pulse);
          ctx.restore();
          continue;
        }

        // 纸感白卡 + 柔和投影
        ctx.save();
        ctx.shadowColor = hov ? v4636Rgba(col, 0.28) : 'rgba(38,88,74,0.15)';
        ctx.shadowBlur = hov ? 30 : 20; ctx.shadowOffsetY = hov ? 12 : 8;
        var cg = ctx.createLinearGradient(0, 0, 0, h);
        cg.addColorStop(0, '#FFFFFF'); cg.addColorStop(0.62, '#FCFEFD'); cg.addColorStop(1, v4636Mix(col, '#FFFFFF', 0.94));
        ctx.fillStyle = cg; roundRect(0, 0, w, h, hCompact ? 18 : 22); ctx.fill();
        ctx.restore();
        // 细描边：清新彩色边框
        ctx.strokeStyle = hov ? col : colLine;
        ctx.lineWidth = hov ? 3 : 2.3;
        roundRect(1.5, 1.5, w - 3, h - 3, hCompact ? 17 : 21); ctx.stroke();

        // 卡内装饰（裁剪）
        ctx.save();
        roundRect(2, 2, w - 4, h - 4, hCompact ? 16 : 20); ctx.clip();
        var washH = Math.min(h * 0.5, 200);
        var wash = ctx.createLinearGradient(0, 0, 0, washH);
        wash.addColorStop(0, v4636Rgba(col, 0.15)); wash.addColorStop(1, v4636Rgba(col, 0));
        ctx.fillStyle = wash; ctx.fillRect(0, 0, w, washH);
        // 极浅的装饰圆
        ctx.fillStyle = v4636Rgba(col, 0.06);
        ctx.beginPath(); ctx.arc(w * 0.9, compact ? 34 : 40, compact ? 38 : 52, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(w * 0.06, h * 0.86, compact ? 30 : 42, 0, 6.283); ctx.fill();
        // 顶部主题色细条
        var rib = ctx.createLinearGradient(0, 0, w, 0);
        rib.addColorStop(0, v4636Mix(col, '#FFFFFF', 0.42)); rib.addColorStop(0.5, col); rib.addColorStop(1, v4636Mix(col, '#FFFFFF', 0.42));
        ctx.fillStyle = rib; ctx.fillRect(0, 0, w, hCompact ? 4 : 5);
        // 轻微流光（低对比，不抢文字）
        var shPhase = ((now / 4200) + i * 0.27) % 1;
        var shX = -w * 0.4 + shPhase * (w * 2.4);
        var sh = ctx.createLinearGradient(shX - 36, 0, shX + 36, h * 0.5);
        sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sh; ctx.fillRect(shX - 36, 0, 72, h);
        ctx.restore();

        // ===== 布局参数 =====
        var padX = horizontal ? (hCompact ? 14 : 16) : (compact ? (compactShort ? 9 : 11) : 16);
        var tagFs = horizontal ? (hCompact ? 10.2 : 11.4) : (compactShort ? 9.8 : (compact ? 10.6 : (shortBoost ? 13.4 : 11.8)));
        var tagH = horizontal ? (hCompact ? 18 : 22) : (compactShort ? 19 : (compact ? 21 : (shortBoost ? 25 : 23)));
        var tagY = horizontal ? (hCompact ? 7 : 12) : (compactShort ? 7 : (compact ? 11 : (shortBoost ? 12 : 13)));
        var tagText = String(v.tag || '升级');
        var tagMaxW = horizontal ? (hCompact ? Math.min(112, w * 0.32) : Math.min(w - padX * 2 - 38, w - 68)) : Math.min(w - padX * 2 - 38, w - 68);
        ctx.font = '800 ' + tagFs + 'px ' + FONT;
        tagText = fitText(tagText, Math.max(34, tagMaxW - 16), tagFs, 800);
        var tagW = Math.min(Math.max(hCompact ? 36 : 44, ctx.measureText(tagText).width + (hCompact ? 14 : 18)), tagMaxW);

        // 加成详情（逐条完整展示，不挤压成一行）
        var deltaItems = [];
        if(v.delta && v.delta.length){ for(var dq = 0; dq < v.delta.length; dq++){ if(v.delta[dq] != null && String(v.delta[dq]).length) deltaItems.push(String(v.delta[dq])); } }
        var deltaHead = c.kind === 'wnew' ? '初始属性' : (c.kind === 'wup' ? '本次提升' : (c.kind === 'bond' ? '羁绊效果' : '强化效果'));
        var tipShort = v4636TipShort(c), tipExtra = v4636TipExtra(c);
        var panelX = horizontal ? 0 : padX;
        var panelW = horizontal ? w - panelX - (hCompact ? 12 : 14) : w - padX * 2;
        var iconCx, iconCy, iconR, titleX, titleY2, titleFs2, descX, descY, descAlign, descFs, descW;
        var rx = 0;
        if(horizontal){
          iconR = hCompact ? clamp(h * 0.2, 20, 30) : clamp(h * 0.19, 25, 37);
          iconCx = (hCompact ? 15 : 18) + iconR; iconCy = h / 2;
          rx = iconCx + iconR + (hCompact ? 13 : 18);
          panelX = rx; panelW = w - rx - (hCompact ? 12 : 14);
        }
        var tagX = horizontal ? rx : padX;
        var kbS = horizontal ? (hCompact ? 19 : 23) : (compactShort ? 19 : (compact ? 21 : (shortBoost ? 25 : 23)));
        var kbX = w - (((horizontal && hCompact) || compactShort) ? 8 : 11) - kbS;
        var kbY = horizontal ? (hCompact ? 7 : 11) : (compactShort ? 7 : (compact ? 11 : (shortBoost ? 12 : 11)));

        // 面板字号自适应（优先保证完整展示）
        var deltaFs = horizontal ? (hCompact ? 11.0 : 12.4) : (compact ? (compactShort ? 10.8 : 11.6) : (shortBoost ? 15.8 : 13.2));
        var deltaLhFactor = (horizontal && hCompact) ? 1.38 : (shortBoost ? 1.40 : 1.42);
        var deltaPadTop = horizontal ? (hCompact ? 18 : 25) : (compactShort ? 21 : (shortBoost ? 30 : 25));
        var deltaPadBottom = horizontal ? (hCompact ? 5 : 8) : (compactShort ? 6 : (shortBoost ? 10 : 8));
        var deltaMinFs = ((horizontal && hCompact) || compactShort) ? 9.2 : 10.2;
        var deltaLh = deltaFs * deltaLhFactor, deltaRows = [], deltaH = 0;
        var maxPanelH;
        if(horizontal && hCompact) maxPanelH = Math.min(h * 0.56, Math.max(46, h - 86));
        else if(compactShort) maxPanelH = Math.min(h * 0.46, Math.max(44, h - 9 - (h * 0.42 + 49)));
        else maxPanelH = horizontal ? h * 0.46 : (shortBoost ? h * 0.34 : h * 0.30);
        var deltaItemPadLeft = (horizontal && hCompact) ? 16 : (compactShort ? 15 : (shortBoost ? 24 : 19));
        var deltaTextW = Math.max(40, panelW - deltaItemPadLeft - (((horizontal && hCompact) || compactShort) ? 7 : 9));
        if(deltaItems.length){
          while(deltaFs >= deltaMinFs){
            deltaLh = deltaFs * deltaLhFactor;
            ctx.font = '700 ' + deltaFs + 'px ' + FONT;
            deltaRows = [];
            var lineCount = 0;
            for(var di2 = 0; di2 < deltaItems.length; di2++){
              var dl = wrapLines(deltaItems[di2], deltaTextW);
              if(!dl || !dl.length) dl = [deltaItems[di2]];
              deltaRows.push(dl); lineCount += dl.length;
            }
            deltaH = deltaPadTop + lineCount * deltaLh + deltaPadBottom;
            if(deltaH <= maxPanelH) break;
            deltaFs -= 0.4;
          }
        }
        var panelBottomPad = horizontal ? (hCompact ? 7 : 11) : (compactShort ? 9 : 12);
        var panelY = h - panelBottomPad - deltaH;
        var relLines39 = (v.rel && v.rel.length) ? v.rel.slice(0, 2) : [];
        var relFs39 = (horizontal && hCompact) ? 9.2 : (compactShort ? 9.0 : (shortBoost ? 11.6 : 10.8));
        var relBoxH39 = relLines39.length ? (14 + relLines39.length * (relFs39 * 1.34)) : 0;
        var relBoxY39 = relLines39.length ? ((deltaItems.length && deltaH > 0 ? panelY : h - 10) - 6 - relBoxH39) : 0;
        if(relBoxY39 < 0) relBoxY39 = 0;

        // 图标/标题/描述布局
        if(horizontal){
          if(hCompact){
            titleFs2 = h < 150 ? 17 : 18.5;
            titleX = rx + tagW + 7;
            titleY2 = tagY + tagH / 2 + 0.5;
            descX = rx; descY = tagY + tagH + 5;
            descAlign = 'left'; descFs = h < 150 ? 12.0 : 13.0;
            descW = w - rx - 12;
          } else {
            titleX = rx; titleFs2 = clamp(Math.round(h * 0.105), 20, 23);
            titleY2 = tagY + tagH + 7 + titleFs2 * 0.55;
            descX = rx; descY = titleY2 + titleFs2 * 0.55 + 8;
            descAlign = 'left'; descFs = 15;
            descW = w - rx - 16;
          }
        } else if(shortBoost){
          iconR = clamp(Math.min(w * 0.145, h * 0.10), 30, 42);
          iconCx = w / 2; iconCy = tagY + tagH + 15 + iconR;
          titleX = w / 2; titleFs2 = clamp(Math.round(Math.min(w * 0.098, h * 0.074)), 24, 31);
          titleY2 = iconCy + iconR + 25;
          descX = w / 2; descY = titleY2 + titleFs2 * 0.55 + 11;
          descAlign = 'center'; descFs = 20.5;
          descW = w - padX * 2;
        } else if(compactShort){
          iconR = clamp(w * 0.14, 17, 23);
          iconCx = w / 2; iconCy = tagY + tagH + 6 + iconR;
          titleX = w / 2; titleFs2 = clamp(Math.round(w * 0.098), 15, 18);
          titleY2 = iconCy + iconR + 12;
          descX = w / 2; descY = titleY2 + titleFs2 * 0.55 + 5;
          descAlign = 'center'; descFs = 13.2;
          descW = w - padX * 2;
        } else {
          iconR = compact ? clamp(w * 0.16, 20, 29) : clamp(Math.min(w * 0.155, h * 0.105), 28, 40);
          iconCx = w / 2; iconCy = tagY + tagH + (compact ? 10 : 15) + iconR;
          titleX = w / 2; titleFs2 = compact ? clamp(Math.round(w * 0.105), 16, 19) : clamp(Math.round(Math.min(w * 0.085, h * 0.068)), 20, 26);
          titleY2 = iconCy + iconR + (compact ? 19 : 25);
          descX = w / 2; descY = titleY2 + titleFs2 * 0.55 + (compact ? 8 : 11);
          descAlign = 'center'; descFs = compact ? 14.2 : 17.0;
          descW = w - padX * 2;
        }
        var descGapBelow = (horizontal && hCompact) ? 4 : (compactShort ? 5 : 7);
        var descMaxH = (relLines39.length ? relBoxY39 - descGapBelow : (deltaItems.length ? panelY - descGapBelow : h - (horizontal ? (hCompact ? 6 : 10) : (compactShort ? 8 : 14)))) - descY;
        if(descMaxH < 8) descMaxH = 8;
        var descText = String(v.desc || '');
        var descLhFactor = (horizontal && hCompact) ? 1.36 : (shortBoost ? 1.42 : 1.5);
        var descMinFs = (horizontal && hCompact) ? (h < 150 ? 9.8 : 10.4) : (compactShort ? 9.6 : 11.0);
        var descLines = [], descLineH = descFs * descLhFactor;
        while(descFs >= descMinFs){
          ctx.font = '600 ' + descFs + 'px ' + FONT;
          descLineH = descFs * descLhFactor;
          var dls = wrapLines(descText, descW);
          if(!dls || !dls.length) dls = descText ? [descText] : [];
          if(dls.length * descLineH <= descMaxH + 0.5){ descLines = dls; break; }
          descFs -= 0.4;
        }
        if(!descLines.length && descText){
          descFs = descMinFs; ctx.font = '600 ' + descFs + 'px ' + FONT; descLineH = descFs * descLhFactor;
          descLines = wrapLines(descText, descW) || [];
          var maxL = Math.max(1, Math.floor(descMaxH / descLineH));
          if(descLines.length > maxL){
            descLines = descLines.slice(0, maxL);
            descLines[maxL - 1] = fitText(descLines[maxL - 1] + '…', descW, descFs, 600);
          }
        }

        // 竖屏横向卡：若只差一点点就能一行放下描述，轻微收 0.4~1.8px 字号，避免第二行只剩「39」这种孤字换行
        if(horizontal && hCompact && descText && descLines.length === 2){
          var minSingleFs = Math.max(11.2, descFs - 1.8);
          for(var sfi = descFs - 0.4; sfi >= minSingleFs - 0.001; sfi -= 0.4){
            ctx.font = '600 ' + sfi.toFixed(1) + 'px ' + FONT;
            var oneLs = wrapLines(descText, descW) || [];
            if(oneLs.length <= 1){
              descFs = Math.round(sfi * 10) / 10; descLineH = descFs * descLhFactor; descLines = oneLs.length ? oneLs : [descText];
              break;
            }
          }
        }
        // 竖屏横向紧凑卡：让「标签/标题 + 描述 + 数值面板」作为一个整体与左侧图标垂直居中，避免卡内大段空洞
        if(horizontal && hCompact){
          var stackGap = 10;
          var contentH = tagH + 5 + descLines.length * descLineH + (deltaItems.length ? stackGap + deltaH : 0);
          var vshift = Math.max(0, Math.round((h - contentH) / 2 - tagY));
          tagY += vshift; titleY2 += vshift; descY += vshift; kbY += vshift;
          if(deltaItems.length) panelY = descY + descLines.length * descLineH + stackGap;
          if(relLines39.length) relBoxY39 = (deltaItems.length ? panelY : h - 10) - 6 - relBoxH39;
        }

        // ===== 顶部标签胶囊 + 右上数字键 =====
        roundRect(tagX, tagY, tagW, tagH, tagH / 2);
        ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.82); ctx.fill();
        ctx.strokeStyle = v4636Rgba(col, 0.5); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = colInk; ctx.font = '800 ' + tagFs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tagText, tagX + tagW / 2, tagY + tagH / 2 + 0.5);

        roundRect(kbX, kbY, kbS, kbS, hCompact ? 6 : 8);
        ctx.fillStyle = '#FFFFFF'; ctx.fill();
        ctx.strokeStyle = v4636Rgba(col, 0.52); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = colInk; ctx.font = '900 ' + (kbS <= 19 ? 10.5 : (kbS <= 21 ? 11.5 : (shortBoost ? 14 : 13))) + 'px ' + FONT;
        ctx.fillText(String(i + 1), kbX + kbS / 2, kbY + kbS / 2 + 0.5);

        // ===== 图标：清新粉彩徽章 =====
        var haloPad = hCompact ? 6 : (compactShort ? 6 : 9);
        var haloR = iconR + haloPad + pulse * ((hCompact || compactShort) ? 1.4 : 2);
        ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.86);
        ctx.beginPath(); ctx.arc(iconCx, iconCy, haloR, 0, 6.283); ctx.fill();
        ctx.strokeStyle = v4636Rgba(col, 0.32); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(iconCx, iconCy, haloR, 0, 6.283); ctx.stroke();
        // 小星点
        for(var sp = 0; sp < 3; sp++){
          var ang = now / 1600 + sp * 2.094 + i * 0.8;
          var srad = iconR + (hCompact ? 10 : (compactShort ? 9 : 14)) + (sp % 2) * ((hCompact || compactShort) ? 2 : 3);
          var sx0 = iconCx + Math.cos(ang) * srad, sy0 = iconCy + Math.sin(ang) * srad * 0.78;
          ctx.fillStyle = v4636Rgba(col, 0.55 + 0.3 * Math.sin(now / 420 + sp));
          ctx.beginPath(); ctx.arc(sx0, sy0, 2, 0, 6.283); ctx.fill();
        }
        ctx.save();
        ctx.shadowColor = v4636Rgba(col, 0.24); ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
        var mg = ctx.createLinearGradient(iconCx - iconR, iconCy - iconR, iconCx + iconR, iconCy + iconR);
        mg.addColorStop(0, v4636Mix(col, '#FFFFFF', 0.52));
        mg.addColorStop(0.55, v4636Mix(col, '#FFFFFF', 0.30));
        mg.addColorStop(1, v4636Mix(col, '#FFFFFF', 0.52));
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, 6.283); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = col; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR, 0, 6.283); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR - 4, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke();
        if(v.glyph != null){
          ctx.font = '900 ' + Math.round(iconR * 1.02) + 'px ' + FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = colInk; ctx.fillText(String(v.glyph), iconCx, iconCy + 1.5);
        }

        // ===== 标题 =====
        ctx.font = '900 ' + titleFs2 + 'px ' + FONT; ctx.textAlign = descAlign; ctx.textBaseline = 'middle';
        var titleMaxW = (horizontal && hCompact) ? Math.max(48, kbX - 6 - titleX) : w - padX * 2;
        var titleTxt = fitText(String(v.title || ''), titleMaxW, titleFs2, 900);
        ctx.fillStyle = '#1C323C';
        ctx.fillText(titleTxt, titleX, titleY2);
        if(!horizontal && !compact){
          var lineW = Math.min(shortBoost ? 96 : 72, w * 0.32), ly = titleY2 + titleFs2 * 0.52 + (shortBoost ? 8 : 4.5);
          var lg = ctx.createLinearGradient(iconCx - lineW / 2, 0, iconCx + lineW / 2, 0);
          lg.addColorStop(0, v4636Rgba(col, 0)); lg.addColorStop(0.5, v4636Rgba(col, 0.75)); lg.addColorStop(1, v4636Rgba(col, 0));
          ctx.fillStyle = lg; ctx.fillRect(iconCx - lineW / 2, ly, lineW, 1.8);
        }

        // ---- 预先计算小提示块与垂直居中偏移，避免卡片下半叶留白过多 ----
        var tipShow = false, tipFs = compactShort ? 9.6 : (compact ? 10.2 : (shortBoost ? 13.4 : 11.0)), tipLh = tipFs * 1.42, tipLines = [], tipBoxH = 0;
        if(!horizontal && (tipShort || tipExtra)){
          // 横屏手机纵向空间有限：小提示只保留一句定位提示，把空间让给完整描述与逐条数值
          var tipAll = '小提示 · ' + tipShort + (tipExtra && !shortBoost ? ' · ' + tipExtra : '');
          ctx.font = '700 ' + tipFs + 'px ' + FONT;
          tipLines = wrapLines(tipAll, w - padX * 2 - 20) || [tipAll];
          tipBoxH = (shortBoost ? 20 : 16) + tipLines.length * tipLh;
          var tipBottomLimit = relLines39.length ? (relBoxY39 - 6) : (deltaItems.length ? panelY - 6 : h - 10);
          if(descY + descLines.length * descLineH + 7 + tipBoxH <= tipBottomLimit) tipShow = true;
        }
        var blockShift = 0;
        if(!horizontal && !compactShort){
          var endLimit = relLines39.length ? relBoxY39 - 7 : (deltaItems.length ? panelY - 7 : h - 14);
          var blockH = descLines.length * descLineH + (tipShow ? 7 + tipBoxH : 0);
          var extraSpace = endLimit - descY - blockH;
          if(extraSpace > 16) blockShift = Math.min(shortBoost ? 12 : 30, extraSpace * (shortBoost ? 0.28 : 0.42));
        }

        // ===== 完整介绍 =====
        ctx.font = '600 ' + descFs + 'px ' + FONT; ctx.fillStyle = '#3F5862';
        ctx.textAlign = descAlign; ctx.textBaseline = 'middle';
        for(var dl2 = 0; dl2 < descLines.length; dl2++){
          ctx.fillText(descLines[dl2], descX, descY + blockShift + descLineH * 0.5 + dl2 * descLineH);
        }

        // ===== 小提示：桌面/平板在介绍与数值之间补一条定位与成长提示 =====
        if(tipShow){
          var tipTop = descY + blockShift + descLines.length * descLineH + 7;
          ctx.save();
          roundRect(padX, tipTop, w - padX * 2, tipBoxH, 11);
          ctx.fillStyle = 'rgba(255,247,224,0.82)'; ctx.fill();
          ctx.strokeStyle = 'rgba(232,184,74,0.42)'; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.font = '700 ' + tipFs + 'px ' + FONT; ctx.fillStyle = '#7A6229';
          for(var tl = 0; tl < tipLines.length; tl++){
            ctx.fillText(tipLines[tl], padX + 10, tipTop + 8 + tipLh * 0.5 + tl * tipLh);
          }
          ctx.restore();
        }

        if(relLines39.length) v4636DrawRelBox39(panelX, relBoxY39, panelW, relBoxH39, relLines39, col, colInk, relFs39);

        // ===== 详细数值面板：柔和薄荷底 + 逐条提升 =====
        if(deltaItems.length && deltaH > 0){
          ctx.save();
          var pRad = (horizontal && hCompact) ? 11 : (compactShort ? 11 : 14);
          roundRect(panelX, panelY, panelW, deltaH, pRad);
          ctx.fillStyle = v4636Mix(col, '#FFFFFF', 0.90); ctx.fill();
          ctx.strokeStyle = v4636Rgba(col, 0.36); ctx.lineWidth = 1.2; ctx.stroke();
          // 标题行（按卡片形态适配字号与内边距）
          var hdrPad = (horizontal && hCompact) ? 9 : (compactShort ? 8 : (shortBoost ? 12 : 10));
          var hdrBarW = shortBoost ? 3.8 : 3.2;
          var hdrBarH = (horizontal && hCompact) ? 9.5 : (compactShort ? 9.5 : (shortBoost ? 13 : 11));
          var hdrBarY = panelY + ((horizontal && hCompact) ? 7.5 : (compactShort ? 7.2 : (shortBoost ? 11.5 : 9.5)));
          var hdrY = panelY + ((horizontal && hCompact) ? 12.5 : (compactShort ? 12.2 : (shortBoost ? 18 : 15.5)));
          var hdrTextX = panelX + hdrPad + hdrBarW + 4.8;
          var hdrFont = (horizontal && hCompact) ? 9.6 : (compactShort ? 9.6 : (shortBoost ? 13.6 : (compact ? 10.4 : 11)));
          var hdrRightFont = (horizontal && hCompact) ? 8.9 : (shortBoost ? 11.8 : 9.8);
          ctx.fillStyle = col; roundRect(panelX + hdrPad, hdrBarY, hdrBarW, hdrBarH, 1.6); ctx.fill();
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.font = '900 ' + hdrFont + 'px ' + FONT; ctx.fillStyle = colInk;
          ctx.fillText(deltaHead, hdrTextX, hdrY);
          if(horizontal && panelW >= (hCompact ? 190 : 220) && tipShort){
            ctx.font = '900 ' + hdrFont + 'px ' + FONT;
            var hdrLeftW = ctx.measureText(deltaHead).width;
            ctx.font = '700 ' + hdrRightFont + 'px ' + FONT;
            if(ctx.measureText(tipShort).width <= panelW - hdrLeftW - hdrPad * 2 - 16){
              ctx.textAlign = 'right'; ctx.fillStyle = '#66867B';
              ctx.fillText(tipShort, panelX + panelW - (hCompact ? 8 : 10), hdrY);
            }
          } else if(panelW > 215 && !compact && !shortBoost){
            ctx.textAlign = 'right'; ctx.font = '700 9.8px ' + FONT; ctx.fillStyle = '#7D9990';
            ctx.fillText(c.kind === 'wnew' ? '拿取后自动装备' : '选择后立即生效', panelX + panelW - 10, hdrY);
          }
          // 逐条数值
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.font = '700 ' + deltaFs + 'px ' + FONT;
          var firstRowY = panelY + ((horizontal && hCompact) ? 17 : (compactShort ? 20 : (shortBoost ? 29 : 24)));
          var cy = firstRowY + deltaLh * 0.45;
          var itemLeftPad = deltaItemPadLeft;
          var dotGap = (horizontal && hCompact) ? 6.2 : (compactShort ? 5.8 : (shortBoost ? 8.5 : 6.5));
          var dotR = ((horizontal && hCompact) || compactShort) ? 1.9 : 2.3;
          for(var ri2 = 0; ri2 < deltaRows.length; ri2++){
            var rows2 = deltaRows[ri2];
            for(var li2 = 0; li2 < rows2.length; li2++){
              if(li2 === 0){ ctx.fillStyle = col; ctx.beginPath(); ctx.arc(panelX + itemLeftPad - dotGap, cy, dotR, 0, 6.283); ctx.fill(); }
              ctx.fillStyle = '#294B4B';
              ctx.fillText(rows2[li2], panelX + itemLeftPad, cy);
              cy += deltaLh;
            }
          }
          ctx.restore();
        }

        // 首次升级：第一张卡暖金色虚线高亮
        if(i === 0 && G && G.tutLevelup){
          var pl36 = 0.5 + 0.5 * Math.sin(now / 170);
          ctx.save();
          ctx.strokeStyle = 'rgba(240,168,52,' + (0.75 + 0.25 * pl36).toFixed(2) + ')';
          ctx.lineWidth = 2.6 + pl36 * 1.6; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -now / 46;
          roundRect(-5, -5, w + 10, h + 10, 26); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }catch(e){ drawErr('drawLevelUp', e); }
  }
  try{
    // 运行时绑定替换：drawLevelUp / cardRects 都是顶层函数声明，可写
    cardRects = v4636CardRects;
    drawLevelUp = v4636DrawLevelUp;
    window.cardRects = v4636CardRects;
    window.drawLevelUp = v4636DrawLevelUp;
  }catch(e){ drawErr('cardOverride', e); }

  /* ==================== 10. 每日分享：昨日对比 ==================== */
  function todayDaily(){
    try{
      if(typeof dailyDateKey === 'function') return dailyDateKey();
      var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }catch(e){ return ''; }
  }
  function dailyCompareText(){
    try{
      var dc = (PROF && PROF.dailyChallenge) ? PROF.dailyChallenge : null;
      if(!dc) return '昨日：暂无记录，今天就是你的新基准';
      var today = '';
      try{ today = (typeof todayStr === 'function') ? todayStr() : todayDaily(); }catch(e){ today = todayDaily(); }
      var todayRec = dc[today] || null;
      var best = (todayRec && todayRec.best) || null;
      if(!best){
        // 兜底：从 map 里取最新一天
        var keys = Object.keys(dc).sort();
        if(keys.length){ todayRec = dc[keys[keys.length - 1]]; best = todayRec && todayRec.best; today = keys[keys.length - 1]; }
      }
      if(!best) return '昨日：暂无记录，今天就是你的新基准';
      var yd = new Date(today + 'T12:00:00'); yd.setDate(yd.getDate() - 1);
      var yk = yd.getFullYear() + '-' + String(yd.getMonth() + 1).padStart(2, '0') + '-' + String(yd.getDate()).padStart(2, '0');
      var yrec = dc[yk] || null;
      var yesterdayBest = yrec && yrec.best;
      if(!yesterdayBest) return '昨日：暂无记录，今天就是你的新基准';
      var yT = Number(yesterdayBest.time) || 0, tT = Number(best.time) || 0;
      var diff = Math.round(tT - yT);
      var absT = Math.abs(diff);
      var cmp = diff >= 0 ? ('比昨天多活 ' + absT + ' 秒') : ('比昨天少活 ' + absT + ' 秒');
      return '昨日对比：' + cmp + ' · 昨日击杀 ' + (Number(yesterdayBest.kills) || 0);
    }catch(e){ return ''; }
  }
  var __v4636OrigDailyShare = (typeof window.__v4635DailyShare === 'function') ? window.__v4635DailyShare : null;
  function v4636DailyShare(){
    var r = null;
    try{ if(__v4636OrigDailyShare) r = __v4636OrigDailyShare.apply(this, arguments); }catch(e){}
    try{
      var st = (window.__muse35 && window.__muse35.shareState) ? window.__muse35.shareState() : null;
      if(st){
        var cmp = dailyCompareText();
        if(cmp && String(st.text || '').indexOf('昨日') < 0) st.text = String(st.text || '') + '\n' + cmp;
      }
    }catch(e){}
    return r;
  }
  if(__v4636OrigDailyShare) window.__v4635DailyShare = v4636DailyShare;

  /* ==================== 11. 主页成长目标进度条（p_muse36 源码级替换为主，这里兜底） ==================== */

  /* ==================== 12. 版本号角标（剧情页等） ==================== */
  function drawVersionTag(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'menu' || typeof SPLASH !== 'undefined' && SPLASH && !SPLASH.done) return;
      if(typeof MODE !== 'undefined' && (MODE === 'menu')){}
      // 仅在主页面与剧情地图页画底部右侧小版本号
      if(!(menuPage === 'main' || menuPage === 'v45map')) return;
      if(typeof V45_UI !== 'undefined' && V45_UI && V45_UI.overlay) return;
      try{ if(window.__muse35 && window.__muse35.shareState && window.__muse35.shareState().open) return; }catch(e){}
      ctx.save();
      ctx.globalAlpha = 0.46;
      ctx.fillStyle = '#C9D4FF';
      ctx.font = '700 9px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('v' + ((typeof APP_VERSION !== 'undefined') ? APP_VERSION : ver), W - 8, H - 5);
      ctx.restore();
    }catch(e){}
  }

  /* ==================== 13. 主循环外层包装 ==================== */
  if(typeof drawAll === 'function'){
    var __v4636OrigDrawAll = drawAll;
    drawAll = function(){
      try{ tickRealTime(); }catch(e){}
      var __m37On = m37Active();
      if(!__m37On){ try{ drainBannerSources(); }catch(e){} }
      try{ patchDungeonOverlay(); }catch(e){}
      try{
        if(typeof G !== 'undefined' && G && G.v45 && G.v45.result && !G.v45.result.evac){
          var __at = v4636ActiveTime();
          if(__at > 0 && __at > (Number(G.v45.result.timeSec) || 0)) G.v45.result.timeSec = Math.max(1, Math.round(__at));
        }
      }catch(e){}
      // 若启动函数异步未消费同构筑，这里在进入新局后补齐（最多等 2.5s）
      try{
        if(PendingBuild){
          if(Date.now() - PendingAt > 2600) { PendingBuild = null; PendingAt = 0; }
          else if(typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && G && G.player && G !== PendingBuild.gRef){
            consumePendingBuild(PendingBuild);
          }
        }
      }catch(e){}
      // 同构筑重开后首屏立即刷一次保留清单（防止 start 时被其它启动横幅挤掉）
      try{
        if(__m37On){
          if(G && G._v4636KeptBuild && G._v4636KeptBuildPending !== true && typeof MODE !== 'undefined' && MODE === 'playing' && G !== G._v4636KeptBuildG){
            G._v4636KeptBuildG = G; G._v4636KeptBuildPending = true;
          }
        } else if(G && G._v4636KeptBuild && G._v4636KeptBuildPending !== true && typeof MODE !== 'undefined' && MODE === 'playing' && G !== G._v4636KeptBuildG){
          G._v4636KeptBuildG = G; G._v4636KeptBuildPending = true;
          pushBanner(G._v4636KeptBuild.text, '#8EF0C0', 1.6, 'keepbuild:' + G._v4636KeptBuild.text, 3, true);
        }
      }catch(e){}
      var r = __v4636OrigDrawAll.apply(this, arguments);
      try{
        drawDungeonSeedShare();
        drawVersionTag();
        drawBannerOverlay();
        drawV4636Toast();
      }catch(e){ drawErr('postDraw', e); }
      return r;
    };
  }

  /* ==================== 14. 导出 ==================== */
  window.__muse36 = {
    version: ver,
    pushBanner: pushBanner,
    bannerQueue: queueSnapshot,
    clearBannerQueue: function(){ BQ.cur = null; BQ.q = []; BQ.lastKey = ''; if(__v4636OrigM35Clear) __v4636OrigM35Clear(); },
    legacyBannerState: function(){
      try{
        var s = G && G.v46 ? G.v46 : null;
        return {
          banners:(G && G.banners ? G.banners.length : 0),
          centers:(G && G.centers ? G.centers.length : 0),
          activeBanner:!!(s && s.activeBanner),
          bannerQ:(s && s.bannerQ ? s.bannerQ.length : 0),
          fallback:(G && G._v4613BannerFallback ? G._v4613BannerFallback.length : 0),
          m35:(window.__muse35 && window.__muse35.bannerQueue ? window.__muse35.bannerQueue().length : 0)
        };
      }catch(e){ return {}; }
    },
    activeTime: v4636ActiveTime,
    sameBuildLabel: sameBuildLabel,
    snapshotBuild: v4636SnapshotBuild,
    applyBuild: applyBuild,
    consumePendingBuild: function(){ return PendingBuild ? consumePendingBuild(PendingBuild) : false; },
    pendingBuild: function(){ return PendingBuild ? { count:PendingBuild.weapons.length, at:PendingAt } : null; },
    lastKept: function(){ return window.__v4636LastKept || null; },
    evacResult: function(){ return (G && G.v45 && G.v45.result && G.v45.result.evac) ? G.v45.result : null; },
    storyEvac: function(){ return storyEvacResult(); },
    evacFailed: function(){ try{ if(G && G.v45 && (G.v45.mode === 'story' || G.v45.mode === 'hidden')){ storyEvacResult(); return true; } }catch(e){} return false; },
    dungeonSeedShare: shareDungeonSeed,
    incomingSeed: function(){ return IncomingSeed; },
    setIncomingSeed: function(s){ IncomingSeed = String(s || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32); return IncomingSeed; },
    clearIncomingSeed: function(){ IncomingSeed = ''; },
    dailyCompareText: dailyCompareText,
    shareText: function(){ try{ var st = (window.__muse35 && window.__muse35.shareState) ? window.__muse35.shareState() : null; return st ? st.text : ''; }catch(e){ return ''; } },
    cardRects: v4636CardRects,
    seedRect: function(){ return SeedShareRect; },
    viewport: function(){ return { W:W, H:H, innerW:(typeof window!=='undefined'?window.innerWidth:W), innerH:(typeof window!=='undefined'?window.innerHeight:H) }; },
    patchDungeonOverlay: patchDungeonOverlay,
    drawDetails: function(){ return { evac: !!(G && G.v45 && G.v45.result && G.v45.result.evac), kept: !!(G && G._v4636KeptBuild) }; },
    lastDrawErr: function(){ return window.__muse36DrawErr || ''; }
  };
})();
