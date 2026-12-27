/* ==========================================================================
 * V4.6.37 —— P0 三件套（在 V4.6.36 之上的最外层增量补丁）
 * P0-1 提示真单队列：中央同时最多 1 条，危险预警 > 复活/死亡 > BOSS 阶段 > 事件结果 > 普通提示；
 *      危险预警由范围圈内的活动 hazard 驱动，保留到危险结束或玩家离开范围；普通提示 <=1.2s 淡出；
 *      低优先级排队/合并/直接丢弃，不延迟刷屏；低帧率提示移到右上角小徽标。
 * P0-2 所有结束路径统一结算组件（死亡/主动退出/通关/连战/秘境/撤离）。
 * P0-3 BOSS 连战：每胜一场先小结 -> 路线三选一 -> 下一位；第 3 位后才整链最终结算。
 * 只做增量包装/覆盖；导出挂 window.__muse37。
 * ========================================================================== */
(function(){
  'use strict';
  var ver = '4.6.37';
  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function safe(fn, d){ try{ return fn(); }catch(e){ return d; } }
  function drawErr(tag, e){ try{ window.__muse37DrawErr = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} }
  function isFn(fn){ return typeof fn === 'function'; }
  function num(v, d){ v = Number(v); return isFinite(v) ? v : (d == null ? 0 : d); }
  function fmtTime(sec){
    sec = Math.max(0, num(sec, 0));
    var s = Math.floor(sec), m = Math.floor(s / 60);
    s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function clean(v){
    var s = (v == null ? '' : String(v));
    if(/undefined|NaN|\[object|^\s*null\s*$/i.test(s)) return '';
    return s;
  }
  function fitText(txt, maxW, fs, weight){
    try{
      txt = String(txt == null ? '' : txt);
      ctx.save(); ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
      var ok = ctx.measureText(txt).width <= maxW;
      if(ok){ ctx.restore(); return txt; }
      var s = txt;
      while(s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
      ctx.restore();
      return s + '…';
    }catch(e){ return String(txt == null ? '' : txt); }
  }
  function wrapLines(txt, maxW, fs, weight, maxLines){
    var out = [];
    try{
      txt = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
      if(!txt) return out;
      ctx.save(); ctx.font = (weight || 800) + ' ' + fs + 'px ' + FONT;
      var line = '';
      for(var i = 0; i < txt.length; i++){
        var ch = txt.charAt(i);
        var test = line + ch;
        if(ctx.measureText(test).width > maxW && line){
          out.push(line); line = ch;
          if(out.length >= (maxLines || 2)) break;
        } else line = test;
      }
      if(out.length < (maxLines || 2) && line) out.push(line);
      ctx.restore();
      // 超出行数：最后一行加省略号
      if(out.length && out.length === (maxLines || 2)){
        var consumed = out.join('').length;
        if(consumed < txt.replace(/\s+/g, ' ').trim().length){
          var last = out[out.length - 1];
          while(last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
          out[out.length - 1] = last + '…';
        }
      }
    }catch(e){}
    return out;
  }
  function hit(r, x, y){ return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function roundRect(x, y, w, h, r){ try{ rr(x, y, w, h, r); }catch(e){} }
  function boxFill(x, y, w, h, r, fill, stroke, lw){
    roundRect(x, y, w, h, r);
    if(fill){ ctx.fillStyle = fill; ctx.fill(); }
    if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; roundRect(x, y, w, h, r); ctx.stroke(); }
  }

  /* ======================================================================
   * 1. P0-1 提示真单队列
   * ====================================================================== */
  var PRI = { TIP:1, EVENT:2, BOSS:3, REVIVE:4, DANGER:5 };
  var HINT = {
    cur:null, pending:null, queue:[], danger:null, fallbackDanger:null,
    lastTipEnd:-9999, lastHazardAt:-9999, seq:0, dropped:0, lastTick:0,
    perfNote:null, lastDrawn:null, drawCount:0,
    _runG:null, _runId:null, _seenStageTitle:null, _seenRewardMap:{}, _seenTutMap:{}
  };
  window.__muse37HintActive = true;
  // P0-1 兜底：v4616 旧新手 tip 画层停用，所有 pushTip 统一改走单队列（避免同帧 push 后仍画在旧位置残留）
  try{
    if(typeof v4616DrawTipsOverlay === 'function'){ v4616DrawTipsOverlay = function(){}; }
    if(typeof v4616PushTip === 'function'){
      v4616PushTip = function(text, color, dur){
        try{ route(String(text == null ? '' : text), { color: color || '#FFE27A', priority: PRI.TIP, dur: Math.min(1.2, Number(dur) || 1.2), key: 't4616:' + String(text) }); }catch(e){}
      };
    }
  }catch(e){}

  function norm(txt){ return String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim(); }
  function isDangerText(t){
    return /查岗|点名|红圈预警|危险红圈|BOSS 大招|离开红圈|离开橙圈|快离开圈|离开圈内|离开范围/.test(String(t || ''));
  }
  function classify(txt, opt){
    if(opt && opt.priority != null) return Number(opt.priority) || PRI.TIP;
    var t = String(txt || '');
    if(/紧急返工|复活|免死|恢复保护|无敌/.test(t)) return PRI.REVIVE;
    if(isDangerText(t)) return PRI.DANGER;
    if(/BOSS|周一|阶段|董事会|最终清算|大招|狂暴|绷不住|员工精神/.test(t)) return PRI.BOSS;
    if(/事件|任务完成|奖励|达成|解锁|通关|撤离|保住|超额|命运卡/.test(t)) return PRI.EVENT;
    return PRI.TIP;
  }
  function setCur(it){
    HINT.cur = { prio:it.prio, text:it.text, color:it.color, key:it.key, dur:it.dur, t:0, seq:++HINT.seq };
  }
  /* V4.6.40：低优先级横幅也进同一待播队列（最多 5 条，过期作废），危险结束后按优先级依次补出 */
  function sortQueue(){ try{ HINT.queue.sort(function(a, b){ return (b.prio - a.prio) || (a.at - b.at); }); }catch(e){} }
  function pruneQueue(now){
    try{
      var q = HINT.queue || [];
      q = q.filter(function(it){ return it && it.until > now; });
      sortQueue();
      HINT.queue = q.slice(0, 5);
    }catch(e){ HINT.queue = []; }
  }
  function enqueueHint(text, prio, color, key, dur, now){
    if(prio >= PRI.DANGER) return false;
    try{
      if(HINT.cur && HINT.cur.key === key && HINT.cur.t < HINT.cur.dur - 0.2) return false;
      for(var i = 0; i < HINT.queue.length; i++){ if(HINT.queue[i].key === key) return false; }
      var ttl = prio >= PRI.REVIVE ? 7000 : (prio >= PRI.BOSS ? 6000 : 5000);
      HINT.queue.push({ prio:prio, text:text, color:color, key:key, dur:dur, at:now, until:now + ttl });
      var q = HINT.queue.filter(function(it){ return it && it.until > now; });
      q.sort(function(a, b){ return (b.prio - a.prio) || (a.at - b.at); });
      HINT.queue = q.slice(0, 5);
      return true;
    }catch(e){ return false; }
  }
  function deferCur(now){
    try{
      if(HINT.cur && HINT.cur.prio < PRI.DANGER){
        var c = HINT.cur; HINT.cur = null;
        enqueueHint(c.text, c.prio, c.color, c.key, Math.max(0.7, c.dur - c.t), now);
      }
    }catch(e){}
  }
  function route(text, opt){
    opt = opt || {};
    text = norm(text);
    if(!text) return false;
    var now = nowMs();
    var prio = classify(text, opt);
    var key = String(opt.key || ('t:' + text));
    var color = opt.color || '#FFE27A';
    var dur = clamp(num(opt.dur, 1.2), 0.7, prio >= PRI.REVIVE ? 1.5 : 1.2);
    // 高优先级文字入队前先刷新一次危险状态（同帧先刷 hazard 再推文字时不误占中央位）
    if(prio >= PRI.REVIVE || prio === PRI.BOSS){ try{ tickDangerHazard(); }catch(e){} }

    // ---- 危险预警：只留 1 条，由 hazard 接管时不重复显示任何同义文字 ----
    if(prio >= PRI.DANGER){
      if(HINT.danger) return false; // 已有危险横幅（圈/方向提示在场景里），直接丢弃重复文案
      if(now - HINT.lastHazardAt < 700) return false; // 同一危险刚结束/刚脱离范围：不再补一条同义危险文字
      if(HINT.fallbackDanger && HINT.fallbackDanger.key === key && now < HINT.fallbackDanger.until) return false;
      if(HINT.fallbackDanger && now < HINT.fallbackDanger.until){ HINT.dropped++; return false; }
      HINT.fallbackDanger = { text:text, color:color || '#FF5A6E', until:now + 1200, key:key, started:now };
      return true;
    }
    pruneQueue(now);
    // ---- 普通提示：危险/中央忙时进待播队列，不叠字、不丢关键提示 ----
    if(prio <= PRI.TIP){
      if(HINT.danger || (HINT.fallbackDanger && now < HINT.fallbackDanger.until) || HINT.cur || HINT.pending){
        if(enqueueHint(text, prio, color, key, Math.min(dur, 1.2), now)) return true;
        HINT.dropped++; return false;
      }
      if(now - HINT.lastTipEnd < 220){ enqueueHint(text, prio, color, key, Math.min(dur, 1.2), now); return true; }
      setCur({ prio:prio, text:text, color:color, key:key, dur:Math.min(dur, 1.2) });
      return true;
    }
    // ---- 事件结果/命运卡：中优先级，中央被占或危险中排队，不覆盖更高优先级 ----
    if(prio === PRI.EVENT){
      if(HINT.danger || HINT.pending || (HINT.cur && HINT.cur.prio >= PRI.EVENT)){
        if(enqueueHint(text, prio, color, key, Math.min(dur, 1.2), now)) return true;
        HINT.dropped++; return false;
      }
      if(HINT.cur && HINT.cur.prio < prio) deferCur(now);
      if(HINT.cur && HINT.cur.key === key && HINT.cur.t < HINT.cur.dur - 0.25) return false;
      setCur({ prio:prio, text:text, color:color, key:key, dur:Math.min(dur, 1.2) });
      return true;
    }
    // ---- BOSS 阶段：危险中只保留 1 条待展示（过期作废），否则抢占低优先级 ----
    if(prio === PRI.BOSS){
      if(HINT.danger || (HINT.cur && HINT.cur.prio > prio)){
        // 只保留 1 条待展示，且不能被低优先级覆盖高优先级（复活/死亡 > BOSS 阶段）
        if(!HINT.pending || HINT.pending.prio <= prio) HINT.pending = { prio:prio, text:text, color:color, key:key, dur:1.2, at:now };
        return true;
      }
      if(HINT.cur && HINT.cur.key === key && HINT.cur.t < HINT.cur.dur - 0.25) return false;
      if(HINT.cur && HINT.cur.key === key && HINT.cur.prio === prio){ HINT.dropped++; return false; }
      if(HINT.cur && HINT.cur.prio < prio) deferCur(now);
      HINT.pending = null;
      setCur({ prio:prio, text:text, color:color, key:key, dur:1.2 });
      return true;
    }
    // ---- 复活/死亡：最高档文字（危险以外） ----
    if(HINT.danger){ HINT.pending = { prio:prio, text:text, color:color, key:key, dur:1.5, at:now }; return true; }
    if(HINT.cur && HINT.cur.key === key && HINT.cur.t < HINT.cur.dur - 0.25) return false;
    if(HINT.cur && HINT.cur.prio < prio) deferCur(now);
    HINT.pending = null;
    setCur({ prio:prio, text:text, color:color, key:key, dur:Math.min(dur, 1.5) });
    return true;
  }

  /* ---------- 危险 hazard 追踪 ---------- */
  function isDangerHazard(h){
    if(!h || h.done || h.dead) return false;
    var k = String(h.kind || '');
    if(k === 'warn' || k === 'warn_elite') return false;
    if(k === 'rollCall' || k === 'report1' || k === 'slam1' || k === 'kpi_warn' || k === 'req_change' || k === 'system_crash' || k === 'meeting') return true;
    if(h.bossRad || h.eliteWarn) return true;
    var r = num(h.r, 0), d = num(h.dur, 0), dmg = num(h.dmg, 0);
    return d >= 0.8 && (r >= 46 || dmg >= 8);
  }
  function dangerLabel(h){
    var k = String(h.kind || '');
    if(k === 'rollCall') return '查岗点名！快离开红圈';
    if(k === 'report1') return '周报轰炸！快离开红圈';
    if(k === 'slam1') return '主管拍桌！快离开红圈';
    if(k === 'kpi_warn') return 'KPI 预警！快离开红圈';
    if(k === 'req_change') return '需求变更！快离开橙圈';
    if(k === 'system_crash') return '系统崩溃！快离开红圈';
    if(k === 'meeting') return '开会预警！躲到办公设施旁';
    if(h.bossRad) return 'BOSS 大招！快离开红圈';
    if(h.eliteWarn) return '精英范围预警！快躲开';
    return '危险红圈！快离开圈内';
  }
  function tickDangerHazard(){
    if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.hazards || !G.player){ HINT.danger = null; return; }
    var p = G.player, best = null;
    for(var i = 0; i < G.hazards.length; i++){
      var h = G.hazards[i];
      if(!isDangerHazard(h)) continue;
      var dur = num(h.dur, 0), t = num(h.t, 0), left = dur - t;
      if(!(left > 0.02)) continue;
      var rr2 = num(h.r, 0) + num(p.r, 0) * 0.6 + 6;
      var dx = p.x - h.x, dy = p.y - h.y;
      // 玩家已脱离范围：不再用文字催命（保留地面圈，走回范围会重新提示）
      if(dx * dx + dy * dy > rr2 * rr2) continue;
      if(!best || left < best.left - 0.001 || (Math.abs(left - best.left) <= 0.001 && num(h.r, 0) > num(best.h.r, 0))) best = { h:h, left:left };
    }
    if(best){
      HINT.lastHazardAt = nowMs();
      var txt = dangerLabel(best.h);
      HINT.danger = {
        text: '⚠ ' + txt + ' · ' + Math.max(0.1, best.left).toFixed(1) + 's',
        color: '#FF5A6E', left: best.left, kind: String(best.h.kind || ''), h: best.h
      };
    } else HINT.danger = null;
  }

  /* ---------- 旧提示来源统一收集 ---------- */
  function consumeList(arr, defPrio){
    if(!Array.isArray(arr) || !arr.length) return;
    var cp = arr.slice();
    arr.length = 0;
    for(var i = 0; i < cp.length; i++){
      var b = cp[i];
      if(!b) continue;
      var life = (b.life !== undefined) ? num(b.life, 0) : num(b.dur, 1.2);
      if(!(life > 0.02)) continue;
      var txt = norm(b.text || b.txt || '');
      if(!txt) continue;
      if(/^(事件完成|事件失败|事件·|随机事件)/.test(txt)) continue;
      var pr = defPrio || 0;
      var rk = b.rank != null ? Number(b.rank) : null;
      if(!pr && rk != null){
        if(rk >= 5) pr = PRI.BOSS; else if(rk >= 4) pr = PRI.DANGER; else if(rk >= 3) pr = PRI.BOSS; else pr = 0;
      }
      var opt = { color:b.color, priority:pr || undefined, key:b.key ? String(b.key) : undefined, dur:1.2 };
      if(b.size && Number(b.size) >= 40 && /绷不住/.test(txt)) opt.priority = PRI.BOSS;
      route(txt, opt);
    }
  }
  function drainSources(){
    if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.player) return;
    if(G._m37Draining) return;
    G._m37Draining = true;
    try{
      var now = nowMs(), nowT = num(G.t, 0);
      // 1) 直接数组
      consumeList(G.banners, 0);
      consumeList(G.centers, 0);
      consumeList(G._v4613BannerFallback, 0);
      // 2) V4.6 留存版横幅字段
      try{
        var s = G.v46;
        if(s){
          if(s.activeBanner){
            var ab = s.activeBanner; s.activeBanner = null;
            var at2 = norm(typeof ab === 'string' ? ab : (ab.text || ab.txt || ''));
            if(at2) route(at2, { color:ab.color, priority:(ab.priority || ab.rank || classify(at2)), key:ab.key, dur:1.2 });
          }
          if(Array.isArray(s.bannerQ) && s.bannerQ.length){
            var bq = s.bannerQ.slice(); s.bannerQ.length = 0;
            for(var i = 0; i < bq.length; i++){
              var q = bq[i]; if(!q) continue;
              var qt = norm(typeof q === 'string' ? q : (q.text || q.txt || ''));
              if(qt) route(qt, { color:q.color, priority:(q.priority || q.rank || classify(qt)), key:q.key, dur:1.2 });
            }
          }
        }
      }catch(e){}
      // 3) muse34 特殊字段：读一次即消费，并给旧模块打标防再次渲染
      var gb = G._v4634GoalBanner;
      if(gb){
        if(nowT < num(gb.until, 0) && !gb._m37Pushed){
          gb._m37Pushed = true; gb._v4635Pushed = true; gb._v4636Pushed = true;
          route('开局小目标：' + norm(gb.text || '先活下来'), { color:'#FFD23F', priority:PRI.TIP, key:'goal', dur:1.2 });
        }
        gb.until = -1;
      }
      // 事件流程统一由局内事件卡 + 完成/失败结果面板播报，不再进中央横幅（避免双份播报）
      var er = G._v4634EvtResult;
      if(er){ er._m37Pushed = true; er._v4635Pushed = true; er._v4636Pushed = true; er.until = -1; }
      var eb = G._v4634EvtBanner;
      if(eb){ eb._m37Pushed = true; eb._v4635Pushed = true; eb._v4636Pushed = true; eb.until = -1; }
      if(G._v4634TutDangerUntil){
        if(nowT < num(G._v4634TutDangerUntil, 0) && !G._m37TutDangerP){
          G._m37TutDangerP = true; G._v4635TutDangerP = true; G._v4636TutDangerP = true;
          route('红圈预警！倒计时结束前离开圈内', { color:'#FF9F1C', priority:PRI.DANGER, key:'tutdanger', dur:1.2 });
        }
        G._v4634TutDangerUntil = 0;
      }
      var tt = G._v4634TutTip;
      if(tt){
        if(nowT < num(tt.until, 0) && !tt._m37Pushed){
          tt._m37Pushed = true; tt._v4635Pushed = true; tt._v4636Pushed = true;
          route(tt.text, { color:'#FFD23F', priority:PRI.TIP, key:'tuttip', dur:1.2 });
        }
        tt.until = -1;
      }
      // 4) 事件弹卡 / 狂暴弹字（原 update 会递减，置空即可）
      if(G.eventPop){
        // 旧中央事件弹字停用：由事件卡/进度条承载触发条件与进度，避免中央双播报
        G.eventPop = null;
      }
      if(G.ragePop){
        var rp = G.ragePop; G.ragePop = null;
        var rpt = norm(rp.txt || '我真的绷不住了！！！');
        route(rpt, { priority:PRI.BOSS, color:'#FFD23F', key:'ragePop', dur:1.2 });
      }
      // 5) 经典阶段横幅 & 阶段奖励条（只读对象，不改旧字段）
      try{
        var st = (G && G.v46) ? G.v46 : null;
        var c = st && st.classic;
        if(c){
          if(c.stageBanner && num(c.stageBanner.life, 1) > 0){
            var sb = c.stageBanner;
            var sbTitle = norm(sb.title || '新阶段');
            if(HINT._seenStageTitle !== sbTitle){
              HINT._seenStageTitle = sbTitle;
              var sbt = sbTitle + (sb.sub ? (' · ' + norm(sb.sub)) : '');
              route(sbt, { priority:PRI.BOSS, color:sb.color || '#FFD23F', key:'stage:' + sbTitle, dur:1.2 });
            }
          } else if(!c.stageBanner){
            HINT._seenStageTitle = null;
          }
          if(c.rewardFx && num(c.rewardFx.t, 0) < 0.35){
            var fx = c.rewardFx;
            var fxKey = norm(fx.name || '') + '|' + norm(fx.text || '');
            if(!HINT._seenRewardMap[fxKey]){
              HINT._seenRewardMap[fxKey] = 1;
              var fxt = '阶段奖励 · ' + norm(fx.name || '') + (fx.text ? (' ' + norm(fx.text)) : '');
              route(fxt, { priority:PRI.EVENT, color:'#FFD23F', key:'rewardFx:' + fxKey, dur:1.2 });
            }
          }
        }
      }catch(e){}
      // 5a) 经典 HUD 新手引导提示（原本叠在顶部中间）：每个文本只经统一队列提示一次
      try{
        if(typeof v46TutorialHintText === 'function'){
          var th = norm(v46TutorialHintText());
          if(th && !HINT._seenTutMap[th]){
            HINT._seenTutMap[th] = 1;
            route(th, { priority:PRI.TIP, color:'#FFE9A8', key:'tut:' + th, dur:1.2 });
          }
        }
      }catch(e){}
      // 5b) v4616 顶部 tips（原样叠在横幅同一行）：全部收进单队列，数组清空后旧绘制自然不再叠字
      try{
        if(typeof V4616_UI !== 'undefined' && V4616_UI && Array.isArray(V4616_UI.tips) && V4616_UI.tips.length){
          var tips = V4616_UI.tips.slice(); V4616_UI.tips.length = 0;
          for(var ti = 0; ti < tips.length; ti++){
            var tp = tips[ti]; if(!tp || !tp.text) continue;
            route(tp.text, { color:tp.color || '#FFE27A', priority:classify(tp.text), key:'v4616tip:' + norm(tp.text), dur:1.2 });
          }
        }
      }catch(e){}
      // 6) 同构筑保留清单（muse36 首屏清单：旧队列已停画，这里补进单队列）
      try{
        if(G._v4636KeptBuild && G._v4636KeptBuild.text && G !== G._v4636KeptBuildG && !G._v4636KeptBuildPending){
          G._v4636KeptBuildG = G; G._v4636KeptBuildPending = true;
          route(G._v4636KeptBuild.text, { priority:PRI.BOSS, color:'#8EF0C0', key:'keepbuild', dur:1.2 });
        }
      }catch(e){}
    }catch(e){ drawErr('drainSources', e); }
    G._m37Draining = false;
  }

  function tickHints(dt){
    var now = nowMs();
    if(HINT.fallbackDanger && now >= HINT.fallbackDanger.until) HINT.fallbackDanger = null;
    if(HINT.cur){
      HINT.cur.t += dt;
      if(HINT.cur.t >= HINT.cur.dur){
        if(HINT.cur.prio <= PRI.TIP) HINT.lastTipEnd = now;
        HINT.cur = null;
      }
    }
    // 危险出现时：当前非危险文字立即让位（丢弃，不延迟）
    if(HINT.danger && HINT.cur){ HINT.cur = null; }
    // 危险结束后：只有高优先级（复活 / BOSS 阶段）保留的 1 条待展示可补出；过期或低优先级直接丢弃
    if(!HINT.danger && !HINT.cur && HINT.pending){
      var pd = HINT.pending; HINT.pending = null;
      if(pd && pd.prio >= PRI.BOSS && (now - pd.at) <= 2600){
        setCur({ prio:pd.prio, text:pd.text, color:pd.color, key:pd.key, dur:pd.dur });
      }
    }
    if(HINT.danger && HINT.pending && (now - HINT.pending.at) > 2600) HINT.pending = null;
    // V4.6.40：中央空闲且无危险时，从统一待播队列按优先级补出下一条
    if(!HINT.danger && !HINT.cur && !HINT.pending && HINT.queue.length){
      pruneQueue(now);
      if(HINT.queue.length){
        var nx = HINT.queue.shift();
        if(nx && nx.until > now){
          setCur({ prio:nx.prio, text:nx.text, color:nx.color, key:nx.key, dur:nx.dur });
        }
      }
    }
  }

  function resetHintsForRun(){
    HINT.cur = null; HINT.pending = null; HINT.queue = []; HINT.danger = null; HINT.fallbackDanger = null;
    HINT.lastDrawn = null; HINT.drawCount = 0; HINT.dropped = 0; HINT.lastTipEnd = -9999; HINT.lastHazardAt = -9999;
    HINT._seenStageTitle = null; HINT._seenRewardMap = {}; HINT._seenTutMap = {}; HINT._runG = null;
  }
  function clearHints(){
    HINT.cur = null; HINT.pending = null; HINT.queue = []; HINT.danger = null; HINT.fallbackDanger = null;
  }

  /* ---------- 绘制：中央唯一横幅 ---------- */
  function hudBannerY(){
    var y = 0, h = (typeof H === 'number') ? H : 720, w = (typeof W === 'number') ? W : 1280;
    try{
      if(typeof v4616HudLayout === 'function'){
        var l = v4616HudLayout();
        if(l && num(l.bannerTop, 0) > 0) y = num(l.bannerTop, 0);
      }
    }catch(e){}
    if(!(y > 0)) y = w < 480 ? Math.max(96, h * 0.14) : Math.max(84, h * 0.105);
    // 首局 0-90 秒：顶部常驻「首局小目标」胶囊底边约在 112px，危险/复活横幅排在它下面，避免叠字
    try{
      if(G && !G.v45 && G.v4634NewbieRun && !G.v4634FirstGoalDone && num(G.t, 0) < 90){
        var capBottom = Math.max(Math.max(86, h * 0.105) + 26, 66 + 30) + 6;
        if(y < capBottom) y = capBottom;
      }
    }catch(e){}
    // 经典竖屏手机：任务卡固定在左上，横幅排到任务卡底边下方，避免压任务卡
    try{
      var classicPhone = !!(G && !G.v45 && w < 640 && h >= 540);
      if(classicPhone && window.__muse38 && typeof window.__muse38.taskInfo === 'function'){
        var ti = window.__muse38.taskInfo();
        var tr = ti && (ti.rect || (ti.visible ? ti : null));
        if(tr && tr.y != null && tr.h != null){
          var tb = num(tr.y, 0) + num(tr.h, 0) + 8;
          if(tb > y) y = tb;
        }
      }
    }catch(e){}
    // 手机端 V4.5（剧情/秘境/BOSS 连战）：任务卡 + 状态胶囊 + BOSS 血条依次排在上方，横幅排到它们下方，避免与血条/任务文字重叠
    try{
      if(G && G.v45 && w < 620){
        var v = G.v45;
        var tc = (typeof v45TaskCardMetrics === 'function') ? v45TaskCardMetrics(v, true) : null;
        if(tc){
          var bottom = tc.y + tc.h;
          if(v.elevator) bottom += 28;
          if(v.wave) bottom += 30;
          var hasBossBar = !!(v.bossV45 && !v.bossV45.dead && v.bossV45.v45BossId);
          if(hasBossBar) bottom += 40;
          bottom += 8;
          if(bottom > y) y = bottom;
        }
      }
    }catch(e){}
    // 绝不压到屏幕中线（玩家与逃跑方向）；经典竖屏给任务卡下方留出横幅安全区
    var classicPhone2 = !!(G && !G.v45 && w < 640 && h >= 540);
    var cap = classicPhone2 ? Math.min(h * 0.42, 310) : Math.min(h * 0.30, 240);
    if(y > cap) y = Math.max(72, cap);
    return y;
  }
  function drawHintBanner(){
    if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || typeof ctx === 'undefined') return;
    if(G.v46 && G.v46.modal) return;
    if(G.paused) return;
    var now = nowMs();
    var item = null, isDanger = false;
    if(HINT.danger){
      item = { text:HINT.danger.text, color:'#FF5A6E', dur:0, t:0, prio:PRI.DANGER };
      isDanger = true;
    } else if(HINT.fallbackDanger && now < HINT.fallbackDanger.until){
      var fd = HINT.fallbackDanger;
      item = { text:fd.text, color:fd.color, dur:1.2, t:Math.max(0, (now - fd.started) / 1000), prio:PRI.DANGER };
      isDanger = true;
    } else if(HINT.cur){
      item = HINT.cur;
    }
    if(!item){ HINT.lastDrawn = null; return; }
    var a = 1;
    if(!isDanger){
      if(item.t < 0.10) a = item.t / 0.10;
      else if(item.t > item.dur - 0.30) a = Math.max(0, (item.dur - item.t) / 0.30);
    }
    if(a <= 0.02){ HINT.lastDrawn = null; return; }

    ctx.save();
    ctx.globalAlpha = a;
    var mob = W < 480;
    var fs = mob ? 12.6 : 13.6;
    var maxW = Math.min(W - 28, mob ? 360 : 470);
    var lines = wrapLines(item.text, maxW - 36, fs, 800, 2);
    if(!lines.length){ ctx.restore(); return; }
    ctx.font = '800 ' + fs + 'px ' + FONT;
    var tw = 0;
    for(var i = 0; i < lines.length; i++) tw = Math.max(tw, ctx.measureText(lines[i]).width);
    var lh = fs + 5.5;
    var w = Math.min(maxW, tw + 38);
    var h = lines.length * lh + (mob ? 15 : 17);
    var x = W / 2 - w / 2;
    var y = hudBannerY();
    var rad = Math.min(16, h / 2);
    var pulse = 0.5 + 0.5 * Math.sin(now / 120);
    if(isDanger){
      ctx.save();
      ctx.shadowColor = 'rgba(255,60,84,0.6)'; ctx.shadowBlur = 14;
      boxFill(x, y, w, h, rad, 'rgba(26,6,14,0.94)', null, 0);
      ctx.restore();
      boxFill(x, y, w, h, rad, 'rgba(255,77,94,' + (0.14 + 0.10 * pulse).toFixed(3) + ')', 'rgba(255,96,116,' + (0.78 + 0.22 * pulse).toFixed(3) + ')', 2.4);
      boxFill(x + 9, y + (mob ? 7 : 8), 4, h - (mob ? 14 : 16), 2, '#FF5A6E', null, 0);
    } else {
      boxFill(x, y, w, h, rad, 'rgba(12,10,26,0.90)', null, 0);
      var stc = (item.color && /^#/.test(item.color)) ? item.color : '#FFE27A';
      boxFill(x, y, w, h, rad, null, stc, 1.7);
    }
    ctx.fillStyle = isDanger ? '#FFE9EC' : '#FFF6DC';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for(var k = 0; k < lines.length; k++){
      ctx.fillText(lines[k], W / 2, y + h / 2 + (k - (lines.length - 1) / 2) * lh + 0.5);
    }
    ctx.restore();
    HINT.lastDrawn = { text:item.text, danger:isDanger, prio:item.prio, x:x, y:y, w:w, h:h, at:now };
    HINT.drawCount++;
  }

  /* ---------- 低帧率提示：右上角小徽标（不进中央视野） ---------- */
  window.__muse37PerfNote = function(type, ms){ HINT.perfNote = { type:type, ms:ms, at:nowMs() }; };
  function drawPerfCorner(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof ctx === 'undefined') return;
      if(typeof AUTO_LOW === 'undefined' || !AUTO_LOW) return;
      if(typeof G === 'undefined' || !G || (G.v46 && G.v46.modal)) return;
      var strict = (typeof AUTO_LOW2 !== 'undefined' && AUTO_LOW2);
      var mob = W < 480;
      var w = mob ? 42 : 50, h = 19;
      // 经典模式暂停键在右上角（W-60 起）：贴在它左侧；V45 没有右上暂停键但同位置也安全
      var x = W - (mob ? 60 : 62) - w - 5;
      var y = 22;
      if(x < 6) x = 6;
      ctx.save();
      ctx.globalAlpha = 0.78;
      boxFill(x, y, w, h, 9, 'rgba(12,10,24,0.72)', 'rgba(255,200,110,0.42)', 1.1);
      // 三格信号条：越卡越少
      var lit = strict ? 1 : 2;
      for(var i = 0; i < 3; i++){
        var bh = 4 + i * 3;
        ctx.fillStyle = i < lit ? (strict ? '#FF9F1C' : '#FFE27A') : 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 6 + i * 4, y + h - 4 - bh, 2.6, bh);
      }
      ctx.fillStyle = strict ? '#FFBF6B' : '#FFE9A8';
      ctx.font = '700 9.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(strict ? '低帧·严' : '低帧', x + 20, y + h / 2 + 0.5);
      ctx.restore();
    }catch(e){}
  }

  function preFrame(){
    var now = nowMs();
    var dt = HINT.lastTick ? clamp((now - HINT.lastTick) / 1000, 0, 0.1) : 0;
    HINT.lastTick = now;
    var mode = (typeof MODE !== 'undefined') ? MODE : '';
    if(mode === 'playing' && typeof G !== 'undefined' && G && G.player){
      if(HINT._runG !== G || HINT._runId !== G.runId){
        resetHintsForRun();
        HINT._runG = G; HINT._runId = G.runId;
        try{ uniOnRunStart(G); }catch(e){}
      }
      tickDangerHazard();
      drainSources();
      tickHints(dt);
    } else if(HINT.cur || HINT.pending || HINT.danger || HINT.fallbackDanger || HINT.lastDrawn){
      clearHints();
      HINT.lastDrawn = null;
    }
  }
  function postFrame(){
    // V4.6.40：由 muse40 在最顶层（所有 overlay 之后）统一绘制中央横幅，避免被小地图箭头/任务卡/事件框遮挡
    if(!window.__muse40TopBanner){ try{ drawHintBanner(); }catch(e){ drawErr('drawHintBanner', e); } }
    try{ drawPerfCorner(); }catch(e){}
  }

  function hasVisibleBanner(){
    var now = nowMs();
    return !!(HINT.danger || HINT.cur || (HINT.fallbackDanger && now < HINT.fallbackDanger.until));
  }
  /* 旧“状态徽标堆叠”（BOSS 站位缓冲 / 复活保护 / 恢复保护）统一停用：不再压玩家头顶与中央 */
  try{ window.__muse34DrawStatusBadges = function(){}; }catch(e){}
  /* v4616 顶部“新手保护中”横幅与统一横幅同一行：统一横幅显示时让位（收起后自动恢复） */
  try{
    if(typeof v4616DrawProtectionOverlay === 'function'){
      var __m37ProtOv = v4616DrawProtectionOverlay;
      v4616DrawProtectionOverlay = function(){
        if(window.__muse37 && window.__muse37.hasVisibleBanner && window.__muse37.hasVisibleBanner()){
          try{ if(typeof V4616_UI !== 'undefined' && V4616_UI) V4616_UI.protectRect = null; }catch(e){}
          return;
        }
        return __m37ProtOv.apply(this, arguments);
      };
    }
  }catch(e){}

  if(typeof drawAll === 'function'){
    var __m37OrigDrawAll = drawAll;
    drawAll = function(){
      try{ preFrame(); }catch(e){ drawErr('preFrame', e); }
      var r = __m37OrigDrawAll.apply(this, arguments);
      try{ postFrame(); }catch(e){ drawErr('postFrame', e); }
      return r;
    };
  }

/* ======================================================================
   * 2. P0-2 所有结束路径统一结算（经典走 EndScreen、V4.5 走 v45DrawResult 全部收口）
   * ====================================================================== */
  var UNI = { active:false, model:null, buttons:[], drawnAt:0, sc:1 };

  function isEndMode(){ try{ return MODE === 'over' || MODE === 'win'; }catch(e){ return false; } }
  function uniShown(){
    try{
      if(!isEndMode() || typeof G === 'undefined' || !G) return false;
      if(G.v45) return !!(G.v45.result || G._m37ExitInfo);
      return true;
    }catch(e){ return false; }
  }
  function uniWeaponName(id){
    var s = '';
    try{ s = clean(typeof v4616WeaponDisplayName === 'function' ? v4616WeaponDisplayName(id) : ''); }catch(e){}
    if(s && s !== String(id)) return s;
    try{ if(typeof WEAPONS !== 'undefined' && WEAPONS[id] && WEAPONS[id].name) return String(WEAPONS[id].name); }catch(e){}
    try{ if(typeof v4634WeaponName === 'function'){ var n = clean(v4634WeaponName(id)); if(n && n !== String(id)) return n; } }catch(e){}
    return '其他伤害来源';
  }
  function uniWeaponLabel(id){
    try{ if(typeof WEAPONS !== 'undefined' && WEAPONS[id] && WEAPONS[id].name) return String(WEAPONS[id].name); }catch(e){}
    try{ if(typeof v4634WeaponName === 'function'){ var n = clean(v4634WeaponName(id)); if(n && n !== String(id)) return n; } }catch(e){}
    return '武器';
  }
  function uniPassiveName(id){
    var s = '';
    try{ if(typeof v4616PassiveDisplayName === 'function') s = clean(v4616PassiveDisplayName(id)); }catch(e){}
    if(s && s !== String(id)) return s;
    try{ if(typeof P_MAP !== 'undefined' && P_MAP && P_MAP[id] && P_MAP[id].name) return String(P_MAP[id].name); }catch(e){}
    try{ if(typeof v4634PassiveName === 'function'){ var n = clean(v4634PassiveName(id)); if(n && n !== String(id)) return n; } }catch(e){}
    return '被动强化';
  }
  function uniFmtNum(v){
    v = Math.round(num(v, 0));
    try{ var s = String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s; }catch(e){ return String(v); }
  }
  function m37DailySnap(){
    try{
      if(typeof dailyGet !== 'function') return null;
      var d = dailyGet(); var o = { date:d.date, tasks:{} };
      for(var i = 0; i < (d.tasks || []).length; i++){ var t = d.tasks[i]; if(t) o.tasks[t.id] = { prog:num(t.prog, 0), done:!!t.done }; }
      return o;
    }catch(e){ return null; }
  }
  function m37GoalFrom38(){
    try{ if(window.__muse38 && typeof window.__muse38.goalInfo === 'function'){ var g = window.__muse38.goalInfo(); if(g && g.text) return { text:String(g.text), cur:num(g.cur, 0), need:Math.max(1, num(g.need, 1)), currency:(g.currency || '') }; } }catch(e){}
    return null;
  }
  function uniGoalSnapshot(){
    try{
      var g38 = m37GoalFrom38(); if(g38) return g38;
      if(typeof v4634NextGoal === 'function'){ var g = v4634NextGoal(); if(g) return { text:String(g.text || ''), cur:num(g.cur, 0), need:Math.max(1, num(g.need, 1)) }; }
    }catch(e){}
    try{ return { text:'完成任意一局并刷新个人最佳', cur:Math.max(0, num(PROF && PROF.startedRuns, 0)), need:Math.max(1, num(PROF && PROF.startedRuns, 0) + 1) }; }catch(e){}
    return null;
  }
  function uniOnRunStart(g){
    try{
      if(!g || !g.player) return;
      g._m37RunStart = { goal:uniGoalSnapshot(), gold:num(PROF && PROF.gold, 0), daily:m37DailySnap(), at:nowMs() };
      g._m37UniModel = null; g._m37UniSig = '';
      UNI.model = null; UNI.active = false;
    }catch(e){}
  }
  function m37NoProgressReason(g, m){
    var tx = (g && g.text) || '', t = num(G && G.t, 0);
    var cur = g ? num(g.cur, 0) : 0, need = g ? Math.max(1, num(g.need, 1)) : 1;
    var exited = !!(m && /主动退出/.test(m.endReason || ''));
    if(tx.indexOf('键盘') >= 0 || tx.indexOf('Lv6') >= 0) return '本局未将武器「键盘侠附体」升到 Lv6';
    if(tx.indexOf('通关') >= 0){
      if(exited) return '本局主动退出，未通关';
      if(m && m.kind && m.kind !== 'classic') return '本局不计入主线通关';
      if(m && /每日挑战/.test(m.modeName || '')) return '每日挑战不计入主线通关';
      return '本局未通关';
    }
    if(tx.indexOf('存活') >= 0) return '本局存活 ' + fmtTime(t) + '，目标 ' + need + ' 秒' + (cur > 0 ? ('（当前最佳 ' + cur + ' 秒）') : '');
    if(tx.indexOf('连杀') >= 0) return '本局最高连杀 ' + num(G && G.maxCombo, 0) + '，目标 ' + need + ' 连杀' + (cur > 0 ? ('（当前最佳 ' + cur + ' 连杀）') : '');
    if(tx.indexOf('击败') >= 0) return exited ? '本局主动退出，未击败「周一」BOSS' : '本局未击败「周一」BOSS';
    return '本局未达到该目标条件';
  }
  function m37WriteGoalNote(m, after, before){
    try{
      if(!after || !after.text) return;
      var out = { goalText:after.text, ok:false, delta:0, reason:'本局未推进该目标', modeLabel:(m && m.modeName) || '', at:Date.now() };
      if(before && before.text === after.text){
        var delta = Math.max(0, after.cur - before.cur);
        if(delta > 0){ out.ok = true; out.delta = delta; out.reason = ''; }
        else out.reason = m37NoProgressReason(after, m);
      } else if(before && before.text && before.text !== after.text){
        out.ok = false; out.delta = 0; out.reason = '已完成上一目标，新目标重新计数';
      } else {
        out.reason = m37NoProgressReason(after, m);
      }
      try{ localStorage.setItem('abs38_goal_note_v1', JSON.stringify(out)); }catch(e){}
    }catch(e){}
  }
  function m37TaskLines(m){
    var lines = [];
    try{
      if(G && G.v45){
        var v = G.v45, res = v.result || null;
        if(v.mode === 'rush'){
          var cleared = res ? num(res.cleared, 0) : ((v.rush && v.rush.index) || 0);
          lines.push('BOSS 连战：已击破 ' + cleared + '/3 位 · 每场奖励已按场次结算');
        } else if(v.mode === 'dungeon'){
          var rooms = res ? num(res.roomsCleared, 0) : ((v.dungeon && v.dungeon.index) || 0);
          lines.push('秘境探索：已清理 ' + rooms + '/4 间' + (m.win ? ' · 通关' : ''));
          if(v.objectives && v.objectives.length){
            var dn = 0; for(var i = 0; i < v.objectives.length; i++) if(v.objectives[i] && v.objectives[i].done) dn++;
            lines.push('本间目标：' + dn + '/' + v.objectives.length + ' 完成' + (v.objectives[0] && v.objectives[0].label ? (' · ' + clean(v.objectives[0].label)) : ''));
          }
        } else {
          if(v.objectives && v.objectives.length){
            var don = 0, list = [];
            for(var oi = 0; oi < v.objectives.length; oi++){
              var o = v.objectives[oi]; if(!o) continue;
              if(o.done) don++;
              if(list.length < 3 && o.label) list.push((o.done ? '✓ ' : '✗ ') + clean(o.label));
            }
            lines.push('关卡任务：' + don + '/' + v.objectives.length + ' 完成' + (list.length ? (' · ' + list.join('；')) : ''));
          }
          if(res && res.stars != null) lines.push('关卡星级：' + num(res.stars, 0) + '/3');
          if(res && res.evac) lines.push('撤离路线：已按撤离规则保留金币与熟练度');
        }
      } else {
        var c = G && G.v46 && G.v46.classic;
        if(c && c.active && G.modeId === 'normal' && !G.isDaily && !G.isChallenge){
          var stageDone = 0;
          try{ stageDone = Array.isArray(c.completedStages) ? c.completedStages.length : num(c.completedStages, 0); }catch(e){}
          if(m.win) stageDone = 6;
          stageDone = clamp(stageDone, 0, 6);
          var kpi = !!(c.eliteKills && c.eliteKills.kpi);
          lines.push('经典阶段任务：' + stageDone + '/6 完成' + (m.win ? ' · 击败终极周一' : ''));
          lines.push((kpi ? '✓ ' : '✗ ') + '击败 KPI 审判官' + (kpi ? '' : '（本局未完成）'));
          var rwN = 0; try{ rwN = Object.keys(c.stageRewards || {}).length; }catch(e){}
          if(rwN) lines.push('阶段奖励：已领取 ' + rwN + ' 项');
        } else {
          var md = null; try{ md = modeDef(G.modeId || 'normal'); }catch(e){}
          var mn = (md && md.name) || '正常上班';
          var tt = num(G && G.t, 0);
          lines.push(mn + '任务：存活到 2:30 迎战周一 ' + ((tt >= 150 || m.win) ? '✓' : ('✗（存活 ' + fmtTime(tt) + '）')));
          lines.push((m.win ? '✓ ' : '✗ ') + '击败周一 BOSS' + (m.win ? '' : '（本局未完成）'));
        }
      }
      var dsnap = G && G._m37RunStart && G._m37RunStart.daily;
      var dnow = m37DailySnap();
      if(dnow){
        var parts = [], movedN = 0, doneNow = 0, totalTasks = 0;
        for(var id in dnow.tasks){
          var b = dnow.tasks[id]; if(!b) continue;
          totalTasks++;
          if(b.done) doneNow++;
          var a = (dsnap && dsnap.date === dnow.date && dsnap.tasks && dsnap.tasks[id]) ? dsnap.tasks[id] : { prog:0, done:false };
          var def = null; try{ def = dailyTaskDef(id); }catch(e){}
          var nm = def && def.text ? clean(def.text) : id;
          var tg = Math.max(1, num(def && def.target, Math.max(1, num(b.prog, 0))));
          if(b.done && !a.done){ doneNow = doneNow; movedN++; parts.push('完成「' + nm + '」' + Math.min(tg, num(b.prog, tg)) + '/' + tg); }
          else if(num(b.prog, 0) > num(a.prog, 0)){ movedN++; parts.push('「' + nm + '」' + num(a.prog, 0) + '→' + num(b.prog, 0) + '/' + tg); }
        }
        if(!totalTasks) totalTasks = 3;
        if(movedN) lines.push('今日工单：本局推进 ' + movedN + ' 项（' + parts.join('、') + '）· 今日完成 ' + doneNow + '/' + totalTasks);
        else lines.push('今日工单：本局未推进 · 今日完成 ' + doneNow + '/' + totalTasks);
      }
    }catch(e){}
    if(!lines.length) lines.push('本局任务：按模式规则完成本局目标');
    return lines;
  }
  function uniNextUnlockedChar(){
    try{
      var unlocked = [];
      var all = (typeof allChars === 'function') ? allChars() : [];
      for(var i = 0; i < all.length; i++){
        var c = all[i]; if(!c) continue;
        var ok = true; try{ ok = (typeof charUnlocked === 'function') ? !!charUnlocked(c) : (c.id === 'worker'); }catch(e){ ok = c.id === 'worker'; }
        if(ok) unlocked.push(c.id);
      }
      if(!unlocked.length) return (PROF && PROF.char) || 'worker';
      var cur = (PROF && PROF.char) || 'worker';
      if(unlocked.length === 1) return unlocked[0];
      var idx = unlocked.indexOf(cur);
      return unlocked[(idx + 1 + unlocked.length) % unlocked.length];
    }catch(e){ return (PROF && PROF.char) || 'worker'; }
  }
  function uniNextWeapon(curW){
    try{
      var order = ['slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee'].filter(function(id){ return typeof WEAPONS !== 'undefined' && WEAPONS[id]; });
      if(!order.length) return curW || 'slipper';
      var i = order.indexOf(curW);
      var next = order[(i + 1 + order.length) % order.length];
      if(next === curW && order.length > 1) next = order[(i + 2) % order.length];
      return next;
    }catch(e){ return curW || 'slipper'; }
  }

  function uniBuildSections(m){
    var p = (G && G.player) || {};
    var weapons = Array.isArray(p.weapons) ? p.weapons.slice() : [];
    if(!weapons.length && G && Array.isArray(G.usedWeapons)) weapons = G.usedWeapons.map(function(id){ return { id:id, lvl:1, evolved:false }; });
    weapons = weapons.filter(function(w){ return w && w.id; }).sort(function(a, b){ return (b.lvl || 1) - (a.lvl || 1); });
    var wTxt = weapons.length ? weapons.map(function(w){
      var nm = (w.evolved && typeof EVO !== 'undefined' && EVO[w.id] && EVO[w.id].name) ? String(EVO[w.id].name) : uniWeaponLabel(w.id);
      if(nm === '武器'){ nm = clean(uniWeaponName(w.id)); if(!nm || nm === '其他伤害来源') nm = '武器'; }
      return nm + ' Lv' + num(w.lvl, 1) + (w.evolved ? '（已进化）' : '');
    }).join('、') : '本局未获得';
    // 被动
    var pList = [];
    try{
      var ps = p.passives;
      if(Array.isArray(ps)) pList = ps.map(function(x){ return typeof x === 'string' ? { id:x, n:1 } : { id:(x && (x.id || x.key)) || '', n:num(x && (x.count || x.lvl || x.stacks), 1) }; });
      else if(ps && typeof ps === 'object') pList = Object.keys(ps).map(function(k){ return { id:k, n:num(ps[k], 0) }; });
    }catch(e){}
    pList = pList.filter(function(x){ return x && x.id && x.n > 0; }).sort(function(a, b){ return b.n - a.n; });
    var pTxt = pList.length ? pList.map(function(x){ return uniPassiveName(x.id) + '×' + x.n; }).join('、') : '本局未获得';
    // 公司制度
    var ruleTxt = '本局未获得';
    try{
      if(G && G.rule && G.rule.name) ruleTxt = String(G.rule.name);
      else if(G && G.v45 && G.v45.rule && G.v45.rule.name) ruleTxt = String(G.v45.rule.name);
      else if(G && G.cardRuleId && typeof RULES !== 'undefined' && RULES[G.cardRuleId] && RULES[G.cardRuleId].name) ruleTxt = String(RULES[G.cardRuleId].name);
    }catch(e){}
    // 命运卡
    var fateTxt = '本局未获得';
    try{
      var fo = [];
      if(G && G.v46 && Array.isArray(G.v46.fateOrder)) fo = G.v46.fateOrder;
      else {
        var s46 = (typeof v46State === 'function') ? v46State() : null;
        if(s46 && Array.isArray(s46.fateOrder)) fo = s46.fateOrder;
        else if(G && G.v46 && G.v46.classic && Array.isArray(G.v46.classic.fateOrder)) fo = G.v46.classic.fateOrder;
      }
      var names = [];
      for(var i = 0; i < fo.length; i++){
        var f = (typeof V46_FATE_MAP !== 'undefined' && V46_FATE_MAP) ? V46_FATE_MAP[fo[i]] : null;
        if(f && f.name) names.push(String(f.name));
      }
      if(names.length) fateTxt = names.join('、');
    }catch(e){}
    m.buildRows = [
      { label:'武器', text:wTxt },
      { label:'被动', text:pTxt },
      { label:'公司制度', text:ruleTxt },
      { label:'命运卡', text:fateTxt }
    ];
    // 进化进度
    var evo = null;
    try{
      var rv = (typeof v4616BuildRunReview === 'function') ? v4616BuildRunReview({ kind:(m.kind || 'classic'), win:!!m.win }) : null;
      if(rv && window.__muse35 && typeof window.__muse35.prepReview === 'function') rv = window.__muse35.prepReview(rv);
      evo = rv && rv.evo;
    }catch(e){}
    if(!evo) evo = {};
    var mainW = weapons[0] || null;
    var wName = clean(evo.weaponName && evo.weaponName !== '主武器' ? evo.weaponName : '') || (mainW ? uniWeaponLabel(mainW.id) : '主武器');
    var maxLv = Math.max(1, num(evo.maxLv, 6) || 6);
    var wLv = num(evo.weaponLv, mainW ? num(mainW.lvl, 1) : 0);
    if(mainW && !evo.weaponLv) wLv = num(mainW.lvl, 1);
    var evolved = !!(evo.evolved || (mainW && mainW.evolved));
    if(!wLv) wLv = 0;
    if(maxLv < Math.min(wLv, 6)) maxLv = 6;
    if(!evolved && maxLv < 6) maxLv = 6;
    wLv = clamp(wLv, 0, maxLv);
    var needP = Math.max(1, num(evo.needPassive, 2) || 2);
    var pLv = clamp(num(evo.passiveLv, 0), 0, needP);
    var pName = clean(evo.passiveName) || '对应被动';
    m.evo = { weaponName:wName, weaponLv:wLv, maxLv:maxLv, evolved:evolved, passiveName:pName, passiveLv:pLv, needPassive:needP };
    // 伤害构成
    var arr = [];
    try{
      var dby = (G && G.dmgBy) || {};
      var keys = Object.keys(dby);
      for(var k = 0; k < keys.length; k++){
        var val = Math.max(0, num(dby[keys[k]], 0));
        if(val > 0) arr.push({ id:keys[k], val:val });
      }
      arr.sort(function(a, b){ return b.val - a.val; });
    }catch(e){}
    var sum = 0; for(var s = 0; s < arr.length; s++) sum += arr[s].val;
    m.dmg = arr.slice(0, 3).map(function(e){ return { name:uniWeaponName(e.id), val:Math.round(e.val), pct:sum > 0 ? Math.round(e.val / sum * 1000) / 10 : 0 }; });
    // 长期目标
    var after = uniGoalSnapshot();
    var before = (G && G._m37RunStart && G._m37RunStart.goal) || null;
    m.goalLines = [];
    if(after){
      var gap = Math.max(0, after.need - after.cur);
      var isG = after.currency === 'G';
      function gv(v){ return isG ? ('G' + uniFmtNum(v)) : uniFmtNum(v); }
      var curTxt = gv(after.cur), needTxt = gv(after.need), gapTxt = gap > 0 ? (' · 还差 ' + gv(gap)) : ' · 已达成';
      if(before && before.text === after.text){
        var delta = Math.max(0, after.cur - before.cur);
        m.goalLines.push('当前目标：' + after.text);
        m.goalLines.push(delta > 0
          ? ('本局贡献：' + (isG ? ('+' + gv(delta)) : (uniFmtNum(delta) + ' / ' + needTxt)) + '（当前 ' + curTxt + '/' + needTxt + '）' + gapTxt)
          : ('本局未推进（当前 ' + curTxt + '/' + needTxt + '）' + gapTxt + ' · 原因：' + m37NoProgressReason(after, m)));
      } else if(before && before.text && before.text !== after.text){
        m.goalLines.push('已完成目标：' + before.text);
        m.goalLines.push('下一目标：' + after.text + ' · 当前 ' + curTxt + '/' + needTxt + gapTxt);
      } else {
        m.goalLines.push('当前目标：' + after.text);
        m.goalLines.push('当前进度 ' + curTxt + '/' + needTxt + gapTxt);
      }
    } else {
      m.goalLines.push('当前目标：完成任意一局并刷新个人最佳');
      m.goalLines.push('本局结束后将自动同步长期目标进度到主页');
    }
  }

  function uniSafeText(v, fb){
    var s = clean(v);
    if(!s) return fb || '';
    if(/undefined|NaN|\[object/i.test(s)) return fb || '';
    return s;
  }

  function buildUniModel(){
    var m = {
      kind:'classic', win:false, modeName:'', charName:'', endReason:'', tone:'bad', rank:'', title:'', subName:'',
      stats:[], goldLines:[], credited:0, pre:0, post:0,
      reasonLabel:'死因', reasonText:'', buildRows:[], evo:null, dmg:[], goalLines:[], taskLines:[], rewardLines:[], extraLines:[]
    };
    var p = (G && G.player) || {};
    var isV45 = !!(G && G.v45);
    var win = (MODE === 'win');
    var exitInfo = G._m37ExitInfo || null;
    var t = Math.max(num(safe(function(){ return v4636ActiveTime(); }, 0), 0), num(G && G.t, 0));
    var kills = num(G && G.kills, 0);
    var level = num(p.level, 1) || 1;
    var charName = '';
    try{ charName = clean(G.char && G.char.name) || ''; }catch(e){}
    if(!charName){ try{ if(typeof charDef === 'function' && PROF.char) charName = clean(charDef(PROF.char).name) || ''; }catch(e){} }
    charName = charName || '打工人';

    if(!isV45){
      var md = null; try{ md = modeDef(G.modeId || 'normal'); }catch(e){}
      m.kind = 'classic';
      m.win = win;
      var mnBase = (md && md.name ? String(md.name) : '正常上班');
      m.modeName = mnBase + ((G && G.isDaily && mnBase.indexOf('每日挑战') < 0) ? ' · 每日挑战' : '');
      m.charName = charName;
      m.endReason = exitInfo ? (exitInfo.reason || '主动退出') : (win ? '通关' : '死亡');
      m.tone = exitInfo ? 'warn' : (win ? 'ok' : 'bad');
      m.subName = '';
      if(win){ try{ m.rank = runRank(true); }catch(e){ m.rank = 'S 级 · 通关'; } }
      else if(exitInfo){ m.rank = '主动退出 · ' + (exitInfo.keep > 0 ? '保留 50% 金币' : '未获得金币'); }
      else { try{ m.rank = runRank(false); }catch(e){ m.rank = 'D 级 · 摸鱼失败'; } }
      // 金币对账
      if(exitInfo){
        var pre = num(exitInfo.pre, 0), post = num(exitInfo.post, 0), keep = Math.max(0, post - pre);
        m.pre = pre; m.post = post; m.credited = keep;
        m.goldLines.push('保留比例：50%（主动退出按局内金币的一半保留）');
        m.goldLines.push('结算前金币：G' + uniFmtNum(exitInfo.hadGold) + '（局内） · 实际到账：' + (keep > 0 ? ('G' + uniFmtNum(keep) + '（已入账）') : '本局未获得金币'));
        m.goldLines.push('余额变化：G' + uniFmtNum(pre) + ' → G' + uniFmtNum(post) + (post - pre === keep ? '（与到账一致）' : ''));
      } else {
        var post2 = num(PROF && PROF.gold, 0);
        var credited = Math.max(0, num(G && G.banked, 0));
        var pre2 = post2 - credited;
        m.pre = pre2; m.post = post2; m.credited = credited;
        if(credited > 0){
          m.goldLines.push('实际到账：G' + uniFmtNum(credited) + '（已入账）');
          var bonus = num(G && G.bankBonus, 0);
          m.goldLines.push('构成：局内金币 G' + uniFmtNum(G && G.gold) + (bonus > 0 ? (' + 模式/通关奖励 G' + uniFmtNum(bonus)) : '') + ' = 到账 G' + uniFmtNum(credited));
        } else {
          m.goldLines.push('实际到账：本局未获得金币' + (exitInfo ? '' : '（复活/存档消耗或 0 收入）'));
        }
        m.goldLines.push('余额变化：G' + uniFmtNum(pre2) + ' → G' + uniFmtNum(post2) + (post2 - pre2 === credited ? '（与到账一致）' : ''));
      }
      // 死因 / 退出说明
      if(exitInfo){
        m.reasonLabel = '退出说明';
        m.reasonText = uniSafeText(exitInfo.note, '主动退出本局：不发放通关奖励，余额保持 G' + uniFmtNum(m.post) + '。');
      } else {
        var failReason = '';
        try{ var st = (typeof v46State === 'function') ? v46State() : null; failReason = clean(st && st.deathCause); }catch(e){}
        if(!failReason){ try{ failReason = clean(G.v46 && G.v46.deathCause); }catch(e){} }
        if(!failReason && !win){ try{ var rv0 = v4616BuildRunReview({ kind:'classic', win:false }); failReason = clean(rv0 && rv0.failReason); }catch(e){} }
        if(win){
          m.reasonLabel = '通关说明';
          m.reasonText = uniSafeText(G && G.bossLine, '') || '成功熬过全部阶段并击败最终 BOSS，通关成功！';
        } else {
          m.reasonLabel = '死因';
          m.reasonText = failReason || '生命值归零，倒在了工位上';
        }
      }
      // 奖励与记录
      m.rewardLines = [];
      if(exitInfo){
        m.rewardLines.push('主动退出：通关/模式奖励本局未发放');
        m.rewardLines.push(exitInfo.keep > 0 ? ('已入账：金币 +' + uniFmtNum(exitInfo.keep) + '（50% 保留）') : '已入账：本局未获得金币');
      } else {
        if(num(G && G.bankBonus, 0) > 0) m.rewardLines.push('通关/模式奖励：金币 +' + uniFmtNum(G.bankBonus));
        try{
          if(Array.isArray(G.achRun) && G.achRun.length){
            var an = G.achRun.map(function(id){ try{ return clean(achDef(id) && achDef(id).name); }catch(e){ return ''; } }).filter(Boolean);
            if(an.length) m.rewardLines.push('成就：' + an.join('、'));
          }
        }catch(e){}
        if(G && G.newBest) m.rewardLines.push('新纪录：刷新个人最佳成绩');
        if(!m.rewardLines.length){
          if(m.credited > 0) m.rewardLines.push('已入账：金币 +' + uniFmtNum(m.credited));
          else m.rewardLines.push('本局奖励：本局未获得');
        }
      }
    } else {
      var v = G.v45;
      var res = v.result || null;
      var ex = exitInfo;
      var kind = res ? String(res.kind || v.mode || 'story') : String((ex && ex.mode) || v.mode || 'story');
      var evac = !!(res && res.evac);
      var cleared = res ? num(res.cleared, 0) : 0;
      m.kind = kind;
      m.win = win;
      m.modeName = kind === 'rush' ? 'BOSS 连战' : kind === 'dungeon' ? '随机秘境' : (res && res.hidden ? '隐藏关卡' : '剧情闯关');
      m.charName = charName;
      m.subName = res ? uniSafeText(res.name, '') : '';
      if(ex){
        m.endReason = ex.reason || (kind === 'rush' ? '暂离保留进度' : '主动退出');
        m.tone = 'warn';
        m.rank = kind === 'rush' ? '暂离 · 进度已保留' : '主动退出 · 进度已保留';
      } else if(evac){
        m.endReason = '主动撤离'; m.tone = 'warn'; m.rank = '主动撤离 · 奖励已保留';
      } else if(win){
        m.endReason = '通关'; m.tone = 'ok';
        if(kind === 'rush') m.rank = 'S 级 · 三连破';
        else if(kind === 'dungeon') m.rank = 'S 级 · 秘境通关';
        else { var stars = num(res && res.stars, 0); m.rank = stars >= 3 ? 'S 级 · 三星通关' : stars === 2 ? 'A 级 · 二星通关' : 'B 级 · 通关'; }
      } else {
        m.endReason = '死亡'; m.tone = 'bad';
        if(kind === 'rush') m.rank = cleared >= 2 ? 'B 级 · 连破两位' : cleared >= 1 ? 'C 级 · 击破一位' : 'D 级 · 首战惜败';
        else if(kind === 'dungeon') m.rank = '秘境挑战失败';
        else m.rank = '挑战失败';
      }
      // 金币对账
      var delta = (res && res._m37Delta) || (ex && ex.delta) || null;
      var postV = num(PROF && PROF.gold, 0);
      var preV = delta ? num(delta.preGold, postV) : postV;
      var credV = Math.max(0, delta && delta.credited != null ? num(delta.credited, 0) : (postV - preV));
      if(!delta && evac && res && res.evacInfo){ preV = postV - num(res.evacInfo.gold, 0); credV = Math.max(0, num(res.evacInfo.gold, 0)); }
      m.pre = preV; m.post = postV; m.credited = credV;
      if(evac && res && res.evacInfo){
        var ei = res.evacInfo;
        var eg = Math.max(0, num(ei.gold, 0)), em = Math.max(0, num(ei.mastery, 0));
        m.goldLines.push('保留比例：按撤离规则（' + (uniSafeText(ei.rule, '每 30 秒熟练度 +1（上限 6） · 每 60 秒金币 +4')) + '）');
        m.goldLines.push('结算前金币：G' + uniFmtNum(ei.runGold) + '（局内） · 实际到账：' + (eg > 0 ? ('G' + uniFmtNum(eg) + '（已入账）') : '本局未获得金币') + (em > 0 ? (' · 熟练度 +' + uniFmtNum(em)) : ''));
        m.goldLines.push('余额变化：G' + uniFmtNum(preV) + ' → G' + uniFmtNum(postV) + (postV - preV === credV ? '（与到账一致）' : ''));
        m.goldLines.push('通关奖励：主动撤离不算通关，本局未发放');
      } else if(ex && !res){
        m.goldLines.push('保留比例：本局进度已完整保留（未结算，不发放金币）');
        m.goldLines.push('结算前金币：G' + uniFmtNum(preV) + '（局内金币随进度保留） · 实际到账：本局未获得金币');
        m.goldLines.push('余额变化：G' + uniFmtNum(preV) + ' → G' + uniFmtNum(postV));
        m.goldLines.push(kind === 'rush' ? ('连战进度：已暂离在第 ' + (num(ex.nextIndex, 0)) + ' 位前，可继续连战') : '秘境进度：已保存，可从秘境入口继续');
      } else {
        if(credV > 0){
          m.goldLines.push('实际到账：G' + uniFmtNum(credV) + '（已入账）');
          var bparts = [];
          if(kind === 'rush' && res && res._m37Rush){
            var tr = res._m37Rush;
            if(tr.extra && num(tr.extra.gold, 0) > 0){
              bparts.push('各场奖励合计 G' + uniFmtNum(tr.stageGold) + ' + 整链额外奖励 G' + uniFmtNum(tr.extra.gold) + ' = 到账 G' + uniFmtNum(credV));
            } else {
              bparts.push('各场奖励合计 G' + uniFmtNum(tr.stageGold) + ' = 到账 G' + uniFmtNum(credV) + '（整链未完成，额外奖励本局未获得）');
            }
          } else if(kind === 'dungeon'){
            bparts.push('通关奖励 + 局内金币折算（上限 120）= 到账 G' + uniFmtNum(credV));
          } else {
            bparts.push('关卡首通/重复奖励 + 掉落金币折算 = 到账 G' + uniFmtNum(credV));
          }
          m.goldLines.push('构成：' + bparts.join(''));
        } else {
          m.goldLines.push('实际到账：本局未获得金币');
        }
        m.goldLines.push('余额变化：G' + uniFmtNum(preV) + ' → G' + uniFmtNum(postV) + (postV - preV === credV ? '（与到账一致）' : ''));
      }
      // 死因 / 说明
      if(evac){
        var ei2 = (res && res.evacInfo) || {};
        m.reasonLabel = '撤离说明';
        m.reasonText = '主动撤离：' + (uniSafeText(m.subName, '关卡') + ' 未通关，不发放通关奖励与星级；按撤离规则已保留金币 +' + uniFmtNum(ei2.gold) + ' · 熟练度 +' + uniFmtNum(ei2.mastery) + '。');
      } else if(ex){
        m.reasonLabel = '暂离说明';
        m.reasonText = kind === 'rush'
          ? '暂离保留进度：已击破的场次奖励均已到账并保留，下次从 BOSS 连战入口点「继续连战」即可接着打，不会丢失进度。'
          : '主动退出秘境：秘境进度已保存，下次从「继续秘境」可接着挑战；本局不发放结算金币。';
      } else if(win){
        m.reasonLabel = '通关说明';
        if(kind === 'rush'){
          var tr2 = (res && res._m37Rush) || null;
          if(tr2){
            var stTxt = (tr2.stageTimes && tr2.stageTimes.length === 3) ? ('（第1位 ' + fmtTime(tr2.stageTimes[0]) + ' · 第2位 ' + fmtTime(tr2.stageTimes[1]) + ' · 第3位 ' + fmtTime(tr2.stageTimes[2]) + '）') : '';
            m.reasonText = '三位 BOSS 全部击破！三场共用时 ' + fmtTime(tr2.totalTimeSec) + stTxt + '，总奖励见下方明细。';
          } else m.reasonText = '三位 BOSS 全部击破！';
        } else if(kind === 'dungeon'){
          m.reasonText = '随机秘境通关：清理 ' + num(res && res.roomsCleared, 0) + ' / ' + num(res && res.total, 4) + ' 间 · 用时 ' + fmtTime(num(res && res.elapsed, 0)) + '。';
        } else {
          var stn = num(res && res.stars, 0);
          m.reasonText = uniSafeText(m.subName, '关卡') + ' 完成' + (stn > 0 ? (' · 星级 ' + stn + '/3') : '') + ' · 用时 ' + fmtTime(num(res && res.elapsed, 0)) + '。';
        }
      } else {
        m.reasonLabel = '死因';
        m.reasonText = uniSafeText(res && res.reason, '') || (kind === 'rush' ? '连战中断：生命值归零' : kind === 'dungeon' ? '秘境挑战失败：生命值归零' : '生命值归零，倒在了工位上');
      }
      // 奖励与记录
      m.rewardLines = [];
      if(res && Array.isArray(res.rewards) && res.rewards.length && !evac){
        for(var ri = 0; ri < res.rewards.length; ri++){ var rl = uniSafeText(res.rewards[ri], ''); if(rl) m.rewardLines.push(rl); }
      }
      if(evac && res && res.evacInfo){
        var ei3 = res.evacInfo;
        m.rewardLines.push('已入账：' + (num(ei3.gold, 0) > 0 ? ('金币 +' + uniFmtNum(ei3.gold)) : '金币：本局未获得') + (num(ei3.mastery, 0) > 0 ? (' · 熟练度 +' + uniFmtNum(ei3.mastery)) : ''));
        m.rewardLines.push('通关/星级奖励：主动撤离本局未发放');
      }
      if(ex && !res){
        m.rewardLines.push('已保留：前序场次奖励与当前进度（已到账，不清零）');
        m.rewardLines.push('本场结算金币：本局未获得（暂离不结算）');
      }
      if(!m.rewardLines.length) m.rewardLines.push('本局奖励：本局未获得');
    }

    uniBuildSections(m);
    m.taskLines = m37TaskLines(m);
    try{
      var gAfter = uniGoalSnapshot();
      var gBefore = (G && G._m37RunStart && G._m37RunStart.goal) || null;
      m37WriteGoalNote(m, gAfter, gBefore);
    }catch(e){}
    m.stats = [
      { label:'存活时间', value:fmtTime(t) },
      { label:'击杀', value:uniFmtNum(kills) },
      { label:'等级', value:'Lv ' + level },
      { label:'实际到账金币', value:m.credited > 0 ? ('G' + uniFmtNum(m.credited)) : '本局未获得', small:m.credited <= 0 }
    ];
    m.title = m.endReason + ' · ' + m.modeName;
    return m;
  }

  function getUniModel(){
    if(UNI.model) return UNI.model;
    var m = buildUniModel();
    UNI.model = m;
    return m;
  }

  function drawUniResult(){
    var m = getUniModel();
    var mob = W < 520;
    var DW = mob ? Math.min(W - 12, 404) : Math.min(W - 24, 690);
    var padX = mob ? 14 : 18;
    var innerW = DW - padX * 2;
    var F = function(w, s){ return (w || 800) + ' ' + s + 'px ' + FONT; };
    var INK = '#1F2440', SUB = '#5B6185', ACC = '#6D5DF6', LINE = '#E4DFF7', SOFT = '#F0EDFC';

    // ---------- 预排版：计算所有块高度 ----------
    var blocks = [];
    var top = 12;
    // header
    var rankW = Math.min(mob ? 138 : 176, innerW * 0.44);
    var headH = 64;
    blocks.push({ t:'head', y:top, h:headH, rankW:rankW });
    var y = top + headH;
    function addBox(lines, opts){ blocks.push(Object.assign({ t:'box', y:y, lines:lines }, opts || {})); y += (opts && opts.h) || 0; }
    // stats
    blocks.push({ t:'stats', y:y, h:56, gap:8 });
    y += 56 + 8;
    // gold
    var goldLines = [];
    for(var gi = 0; gi < m.goldLines.length; gi++){
      var gl = wrapLines(m.goldLines[gi], innerW - 20, 11.2, 700, 2);
      for(var gj = 0; gj < gl.length; gj++) goldLines.push(gl[gj]);
    }
    var goldH = 10 + 15 + goldLines.length * 15 + 8;
    blocks.push({ t:'gold', y:y, h:goldH, lines:goldLines }); y += goldH + 8;
    // reason
    var reasonLines = wrapLines(m.reasonLabel + '：' + m.reasonText, innerW - 20, 11.2, 700, 3);
    var reasonH = 10 + 15 + reasonLines.length * 15 + 8;
    var reasonAcc = m.tone === 'ok' ? '#0E9F8A' : m.tone === 'warn' ? '#C2831A' : '#D23B4E';
    blocks.push({ t:'reason', y:y, h:reasonH, lines:reasonLines, acc:reasonAcc }); y += reasonH + 8;
    // tasks（本局任务完成情况）
    var taskLines = [];
    var mtl = Array.isArray(m.taskLines) ? m.taskLines : [];
    for(var ti = 0; ti < mtl.length; ti++){
      var tls = wrapLines('· ' + mtl[ti], innerW - 20, 11.2, 700, 2);
      for(var tj = 0; tj < tls.length; tj++) taskLines.push(tls[tj]);
    }
    if(!taskLines.length) taskLines.push('· 本局任务：按模式规则完成本局目标');
    var taskH = 10 + 15 + taskLines.length * 15 + 8;
    blocks.push({ t:'tasks', y:y, h:taskH, lines:taskLines }); y += taskH + 8;
    // damage
    var dmgHeadH = 18;
    var dmgH = 10 + dmgHeadH + (m.dmg.length ? m.dmg.length * 21 : 17) + 8;
    blocks.push({ t:'dmg', y:y, h:dmgH }); y += dmgH + 8;
    // build
    var buildRows = [];
    for(var bi = 0; bi < m.buildRows.length; bi++){
      var row = m.buildRows[bi];
      var rls = wrapLines(row.label + '：' + row.text, innerW - 20, 11.2, 700, 2);
      for(var rj = 0; rj < rls.length; rj++) buildRows.push(rls[rj]);
    }
    var buildH = 10 + 15 + buildRows.length * 15 + 8;
    blocks.push({ t:'build', y:y, h:buildH, lines:buildRows }); y += buildH + 8;
    // evo
    var evoH = 10 + 15 + 32;
    blocks.push({ t:'evo', y:y, h:evoH }); y += evoH + 8;
    // goal
    var goalLines = [];
    for(var goi = 0; goi < m.goalLines.length; goi++){
      var gol = wrapLines(m.goalLines[goi], innerW - 20, 11.2, 700, 2);
      for(var goj = 0; goj < gol.length; goj++) goalLines.push(gol[goj]);
    }
    var goalH = 10 + 15 + goalLines.length * 15 + 8;
    blocks.push({ t:'goal', y:y, h:goalH, lines:goalLines }); y += goalH + 8;
    // rewards
    var rewardLines = [];
    for(var rri = 0; rri < m.rewardLines.length; rri++){
      var rrl = wrapLines('· ' + m.rewardLines[rri], innerW - 20, 11.2, 700, 2);
      for(var rrj = 0; rrj < rrl.length; rrj++) rewardLines.push(rrl[rrj]);
    }
    var rewardH = 10 + 15 + rewardLines.length * 15 + 8;
    blocks.push({ t:'reward', y:y, h:rewardH, lines:rewardLines }); y += rewardH + 10;
    // footer
    var btnH = mob ? 42 : 44;
    var btnGap = 8, bw = (innerW - btnGap * 2) / 3;
    blocks.push({ t:'btns', y:y, h:btnH, bw:bw, gap:btnGap });
    var totalH = y + btnH + 12;

    var maxH = H - 10;
    var sc = Math.min(1, maxH / totalH);
    if(!(sc > 0.2)) sc = 0.2;
    var px = (W - DW * sc) / 2;
    var py = Math.max(4, (H - totalH * sc) / 2);

    ctx.save();
    // 底幕
    ctx.fillStyle = 'rgba(14,12,26,0.86)'; ctx.fillRect(0, 0, W, H);
    ctx.translate(px, py); ctx.scale(sc, sc);
    // 面板底
    try{
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      boxFill(0, 0, DW, totalH, 20, '#F7F4FF', '#D9D2F5', 1.4);
      ctx.restore();
    }catch(e){ boxFill(0, 0, DW, totalH, 20, '#F7F4FF', '#D9D2F5', 1.4); }
    // 顶部色条
    try{
      ctx.save(); roundRect(1, 1, DW - 2, 8, 16); ctx.clip();
      var grad = ctx.createLinearGradient(0, 0, DW, 0);
      grad.addColorStop(0, '#8B7BFF'); grad.addColorStop(0.55, '#B79CFF'); grad.addColorStop(1, '#7AD7C8');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, DW, 8); ctx.restore();
    }catch(e){}
    ctx.textBaseline = 'middle';

    // ---------- 绘制各块 ----------
    var btns = [];
    for(var i = 0; i < blocks.length; i++){
      var b = blocks[i];
      var bx = padX, bwid = innerW;
      if(b.t === 'head'){
        // 模式 pill
        var pillTxt = fitText(m.modeName + (m.charName ? ' · ' + m.charName : ''), innerW - rankW - 16, 11, 800);
        ctx.font = F(800, 11);
        var ptw = Math.min(innerW - rankW - 12, ctx.measureText(pillTxt).width + 18);
        boxFill(bx, b.y + 4, ptw, 21, 10.5, '#ECE8FF', null);
        ctx.fillStyle = '#4B3FC4'; ctx.textAlign = 'left'; ctx.font = F(800, 11);
        ctx.fillText(pillTxt, bx + 9, b.y + 15);
        // 标题
        var titleTxt = fitText(m.title, innerW - rankW - 12, 21, 900);
        ctx.fillStyle = INK; ctx.font = F(900, 21); ctx.textAlign = 'left';
        ctx.fillText(titleTxt, bx, b.y + 45);
        // 评价徽章
        var rx = DW - padX - rankW, ry = b.y + 8, rh = 46;
        boxFill(rx, ry, rankW, rh, 12, '#ECE8FF', '#CFC6F7', 1.2);
        var rls2 = wrapLines(m.rank, rankW - 14, 11.4, 900, 2);
        ctx.fillStyle = '#4B3FC4'; ctx.textAlign = 'center';
        for(var ri = 0; ri < rls2.length; ri++){
          ctx.font = F(900, 11.4);
          ctx.fillText(rls2[ri], rx + rankW / 2, ry + rh / 2 + (ri - (rls2.length - 1) / 2) * 15);
        }
      } else if(b.t === 'stats'){
        var cw = (bwid - 3 * 6) / 4;
        for(var si = 0; si < 4; si++){
          var cell = m.stats[si] || { label:'', value:'—' };
          var cx = bx + si * (cw + 6);
          boxFill(cx, b.y, cw, b.h, 12, '#FFFFFF', LINE, 1.1);
          ctx.textAlign = 'center';
          var vs = cell.small ? 10.2 : (String(cell.value).length > 6 ? 13.5 : 16.5);
          ctx.fillStyle = si === 3 ? (m.credited > 0 ? '#0E9F8A' : '#8A7FA8') : INK;
          ctx.font = F(900, vs);
          ctx.fillText(fitText(String(cell.value), cw - 8, vs, 900), cx + cw / 2, b.y + 19);
          ctx.fillStyle = SUB; ctx.font = F(700, 9.6);
          ctx.fillText(fitText(cell.label, cw - 8, 9.6, 700), cx + cw / 2, b.y + 39);
        }
      } else if(b.t === 'gold'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFDF5', '#F0D48A', 1.2);
        ctx.textAlign = 'left'; ctx.fillStyle = '#B8860B'; ctx.font = F(900, 11);
        ctx.fillText('金币对账', bx + 10, b.y + 16);
        ctx.fillStyle = INK; ctx.font = F(700, 11.2);
        for(var li = 0; li < b.lines.length; li++) ctx.fillText(b.lines[li], bx + 10, b.y + 32 + li * 15);
      } else if(b.t === 'reason'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.fillStyle = b.acc; ctx.fillRect(bx + 1, b.y + 9, 4, b.h - 18);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(700, 11.2);
        for(var rli = 0; rli < b.lines.length; rli++) ctx.fillText(b.lines[rli], bx + 12, b.y + 22 + rli * 15);
      } else if(b.t === 'tasks'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('本局任务完成情况', bx + 10, b.y + 17);
        ctx.fillStyle = INK; ctx.font = F(700, 11.2);
        for(var tli = 0; tli < b.lines.length; tli++) ctx.fillText(b.lines[tli], bx + 10, b.y + 33 + tli * 15);
      } else if(b.t === 'dmg'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('伤害构成', bx + 10, b.y + 17);
        if(m.dmg.length){
          for(var di = 0; di < m.dmg.length; di++){
            var dd = m.dmg[di], dy = b.y + 32 + di * 21;
            ctx.fillStyle = INK; ctx.font = F(700, 11.2); ctx.textAlign = 'left';
            ctx.fillText(fitText(dd.name, bwid - 140, 11.2, 700), bx + 10, dy);
            ctx.fillStyle = SUB; ctx.font = F(700, 10.6); ctx.textAlign = 'right';
            ctx.fillText(uniFmtNum(dd.val) + ' · ' + dd.pct + '%', bx + bwid - 10, dy);
            // 进度条
            var barW = bwid - 20, barX = bx + 10, barY = dy + 8;
            boxFill(barX, barY, barW, 4, 2, '#EFECFA', null);
            var fw = Math.max(4, barW * clamp(dd.pct / 100, 0, 1));
            boxFill(barX, barY, fw, 4, 2, di === 0 ? ACC : '#9C8FF5', null);
          }
        } else {
          ctx.fillStyle = SUB; ctx.font = F(700, 11.2); ctx.textAlign = 'left';
          ctx.fillText('本局未获得（未记录到伤害来源）', bx + 10, b.y + 36);
        }
      } else if(b.t === 'build'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('完整构筑', bx + 10, b.y + 17);
        ctx.fillStyle = INK; ctx.font = F(700, 11.2);
        for(var bli = 0; bli < b.lines.length; bli++) ctx.fillText(b.lines[bli], bx + 10, b.y + 33 + bli * 15);
      } else if(b.t === 'evo'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('进化进度', bx + 10, b.y + 17);
        var e = m.evo || {};
        var colW = (bwid - 30) / 2;
        var evos = [
          { label:'武器 ' + num(e.weaponLv, 0) + '/' + num(e.maxLv, 6) + (e.evolved ? ' · 已进化' : ''), cap:uniSafeText(e.weaponName, '主武器'), cur:num(e.weaponLv, 0), max:Math.max(1, num(e.maxLv, 6)), col:'#6D5DF6' },
          { label:'被动 ' + num(e.passiveLv, 0) + '/' + num(e.needPassive, 2), cap:uniSafeText(e.passiveName, '对应被动'), cur:num(e.passiveLv, 0), max:Math.max(1, num(e.needPassive, 2)), col:'#0E9F8A' }
        ];
        for(var ei = 0; ei < 2; ei++){
          var ex2 = bx + 10 + ei * (colW + 10), ey = b.y + 30;
          ctx.fillStyle = INK; ctx.font = F(800, 10.8); ctx.textAlign = 'left';
          ctx.fillText(fitText(evos[ei].label, colW, 10.8, 800), ex2, ey);
          boxFill(ex2, ey + 9, colW, 7, 3.5, '#EFECFA', null);
          var ratio = clamp(evos[ei].cur / evos[ei].max, 0, 1);
          if(ratio > 0) boxFill(ex2, ey + 9, Math.max(4, colW * ratio), 7, 3.5, evos[ei].col, null);
          ctx.fillStyle = SUB; ctx.font = F(700, 9.2); ctx.textAlign = 'left';
          ctx.fillText(fitText(evos[ei].cap, colW, 9.2, 700), ex2, ey + 24);
        }
      } else if(b.t === 'goal'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('长期目标', bx + 10, b.y + 17);
        ctx.fillStyle = SUB; ctx.font = F(700, 11.2);
        for(var gli = 0; gli < b.lines.length; gli++) ctx.fillText(b.lines[gli], bx + 10, b.y + 33 + gli * 15);
      } else if(b.t === 'reward'){
        boxFill(bx, b.y, bwid, b.h, 12, '#FFFFFF', LINE, 1.1);
        ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = F(900, 12);
        ctx.fillText('本局奖励与记录', bx + 10, b.y + 17);
        ctx.fillStyle = INK; ctx.font = F(700, 11.2);
        for(var rli2 = 0; rli2 < b.lines.length; rli2++) ctx.fillText(b.lines[rli2], bx + 10, b.y + 33 + rli2 * 15);
      } else if(b.t === 'btns'){
        var defs = [
          { id:'same', label:'同构筑再来', style:'primary' },
          { id:'swap', label:'换流派重开', style:'secondary' },
          { id:'home', label:'回主页', style:'ghost' }
        ];
        for(var qi = 0; qi < 3; qi++){
          var d = defs[qi], qx = bx + qi * (b.bw + b.gap), qy = b.y;
          if(d.style === 'primary') boxFill(qx, qy, b.bw, b.h, 13, '#6D5DF6', '#5B4CE0', 1.2);
          else if(d.style === 'secondary') boxFill(qx, qy, b.bw, b.h, 13, '#ECE8FF', '#C9C0F5', 1.2);
          else boxFill(qx, qy, b.bw, b.h, 13, '#F7F4FF', '#C9C0F5', 1.2);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = d.style === 'primary' ? '#FFFFFF' : (d.style === 'secondary' ? '#3B2FA8' : SUB);
          ctx.font = F(900, mob ? 12.4 : 13);
          ctx.fillText(fitText(d.label, b.bw - 8, mob ? 12.4 : 13, 900), qx + b.bw / 2, qy + b.h / 2 + 1);
          // 屏幕坐标命中区
          btns.push({ id:d.id, label:d.label, x:px + qx * sc, y:py + qy * sc, w:b.bw * sc, h:b.h * sc });
        }
      }
    }
    ctx.restore();
    UNI.buttons = btns;
    UNI.active = true;
    UNI.drawnAt = nowMs();
    UNI.sc = sc;
    UNI.panel = { x:px, y:py, w:DW * sc, h:totalH * sc };
    try{ window.__muse37LastResult = { model:m, buttons:btns, panel:UNI.panel, sc:sc }; }catch(e){}
  }

  function resetUniState(){
    UNI.active = false; UNI.model = null; UNI.buttons = []; UNI.panel = null;
    try{ if(typeof G !== 'undefined' && G){ G._m37UniModel = null; } }catch(e){}
  }
  function uniAction(id){
    id = String(id || '');
    try{ if(typeof initAudio === 'function') initAudio(); }catch(e){}
    var ok = false;
    try{
      var isV45 = !!(G && G.v45);
      if(id === 'home'){
        resetUniState();
        if(isV45){
          try{ if(typeof sfx === 'function') sfx('back'); }catch(e){}
          safe(function(){ v45ExitToMenuQuiet('main'); });
        } else {
          try{ MODE = 'menu'; menuPage = 'main'; pauseConfirm = null; keys = {}; joy.on = false; }catch(e){ MODE = 'menu'; try{ menuPage = 'main'; }catch(_e){} }
          safe(function(){ saveProf(); });
        }
        ok = true;
      } else if(id === 'same'){
        if(isV45){
          var v = G.v45, res = v.result;
          resetUniState();
          if(!res){
            var ex = G._m37ExitInfo || {};
            var kind = ex.mode || v.mode;
            safe(function(){ v45ExitToMenuQuiet('main'); });
            if(kind === 'rush'){
              var pr = safe(function(){ return v45Profile(); }, null);
              if(pr && pr.rushRun && pr.rushRun.active) ok = !!safe(function(){ return v45StartBossRush(); }, false);
              else ok = !!safe(function(){ return v45StartBossRushNew(); }, false);
            } else if(kind === 'dungeon'){
              ok = !!safe(function(){ return v45ResumeDungeon(); }, false);
              if(!ok) ok = !!safe(function(){ return v45StartDungeonNew(); }, false);
            }
          } else {
            ok = !!safe(function(){ return window.__muse35 && window.__muse35.replayV45 && window.__muse35.replayV45(); }, false);
          }
        } else {
          resetUniState();
          ok = !!safe(function(){ quickStartGame(true); return true; }, false);
        }
      } else if(id === 'swap'){
        if(isV45){
          var v2 = G.v45, res2 = v2.result;
          resetUniState();
          if(!res2){
            var ex2 = G._m37ExitInfo || {};
            var kind2 = ex2.mode || v2.mode;
            var nextC = uniNextUnlockedChar();
            var curW = (G.usedWeapons && G.usedWeapons[0]) || safe(function(){ return G.player.weapons[0].id; }, '') || (PROF && PROF.manual20) || 'slipper';
            var nextW = uniNextWeapon(curW);
            safe(function(){ PROF.char = nextC; PROF.manual20 = nextW; window.__v4634V45SwapWeapon = nextW; saveProf(); });
            safe(function(){ v45ExitToMenuQuiet('main'); });
            if(kind2 === 'rush') ok = !!safe(function(){ return v45StartBossRushNew(); }, false);
            else ok = !!safe(function(){ return v45StartDungeonNew(); }, false);
          } else {
            ok = !!safe(function(){ return window.__muse35 && window.__muse35.swapV45 && window.__muse35.swapV45(); }, false);
          }
        } else {
          resetUniState();
          ok = !!safe(function(){ window.__muse35 && window.__muse35.swapClassic && window.__muse35.swapClassic(); return true; }, false);
        }
      }
    }catch(e){ drawErr('uniAction', e); }
    return ok;
  }

  /* 经典主动退出：保留 50% 金币 → 直接进入统一结算（不再只弹 toast 回主页） */
  window.__muse34ExitConfirm = function(){
    var out = { hadGold:0, keep:0, pre:0, post:0, reason:'主动退出' };
    try{
      var had = Math.max(0, Math.floor(num(G && G.gold, 0)));
      var keep = Math.floor(had * 0.5);
      var pre = num(PROF && PROF.gold, 0);
      var canBank = !!(G && G.player && !G.v45 && !G.saved && !G._m37ExitDone);
      if(canBank){
        G._m37ExitDone = true; G._v4634ExitBanked = true;
        if(keep > 0){
          PROF.gold = pre + keep;
          G.banked = keep; G.v4634ExitKept = keep; G.bankBonus = 0;
          try{ saveProf(); }catch(e){}
        }
        G.saved = true; // 防止旧 saveBest 再次入账
      }
      out.hadGold = had; out.keep = canBank ? keep : Math.max(0, num(PROF && PROF.gold, 0) - pre) + keep * 0; out.pre = pre; out.post = num(PROF && PROF.gold, 0);
      if(!canBank){ out.keep = Math.max(0, out.post - out.pre); }
      if(G){
        var credited = Math.max(0, out.post - out.pre);
        var note;
        if(canBank){
          if(keep > 0) note = '主动退出本局：按 50% 保留局内金币，结算前（局内）金币 G' + had + ' → 实际到账 G' + keep + '（已入账）；本局不发放通关/模式奖励。';
          else if(had > 0) note = '主动退出本局：结算前（局内）金币 G' + had + ' 按 50% 保留后不足 G1，本局未获得金币；余额保持 G' + out.pre + '。';
          else note = '主动退出本局：本局未获得金币（局内金币 G0）；余额保持 G' + out.pre + '。';
        } else note = '主动退出本局：本局已结算过，不重复发放奖励；余额 G' + out.pre + '。';
        G._m37ExitInfo = { hadGold:had, keep:credited, pre:out.pre, post:out.post, reason:'主动退出', note:note };
        G.paused = false; G.pausedByBlur = false;
      }
      try{ if(window.__v4635ClearResume) window.__v4635ClearResume(); }catch(_e){}
      try{ keys = {}; joy.on = false; }catch(_e){}
      resetUniState();
      MODE = 'over';
    }catch(e){ drawErr('exitConfirm', e); }
    return out;
  };

  function uniPointerAt(p){
    if(!p) return true;
    var bs = UNI.buttons || [];
    for(var i = 0; i < bs.length; i++){
      if(hit(bs[i], p.x, p.y)){ uniAction(bs[i].id); break; }
    }
    return true;
  }
  function uniPointer(e){
    // 统一结算激活时独占点击：只响应三按钮，其余点击一律吞掉，避免穿透旧结算/广告热区
    e.__muse34Handled = true; e.__v4635Handled = true;
    try{ e.preventDefault(); }catch(_){}
    try{ e.stopImmediatePropagation(); }catch(_){}
    try{ e.stopPropagation(); }catch(_){}
    var p = null; try{ p = canvasPos(e); }catch(_){}
    return uniPointerAt(p);
  }
  function uniKey(e, k){
    k = String(k || '').toLowerCase();
    if(k === 'enter' || k === ' ') { uniAction('same'); return true; }
    if(k === 'escape'){ uniAction('home'); return true; }
    return true;
  }

  /* v45PauseAction 最外层：主动退出/暂离先记 PROF 快照，秘境/连战暂离走统一结算 */
  try{
    if(typeof v45PauseAction === 'function'){
      var __m37OrigPauseAct = v45PauseAction;
      v45PauseAction = function(id){
        id = String(id || '');
        var vv = (typeof G !== 'undefined' && G) ? G.v45 : null;
        if(id === 'exit' && vv && !vv.result && (vv.mode === 'rush' || vv.mode === 'dungeon')){
          try{ if(typeof sfx === 'function') sfx('back'); }catch(e){}
          var prof = safe(function(){ return v45Profile(); }, null);
          var preG = num(PROF && PROF.gold, 0), preM = num(prof && prof.mastery, 0), preS = num(prof && prof.skinShards, 0);
          var savedOk = false;
          if(vv.mode === 'rush'){
            try{ v45RushSaveSnapshot(); savedOk = true; }catch(e){}
          } else {
            try{ v45DungeonSaveSnapshot(); savedOk = true; }catch(e){}
          }
          var run = vv.rush || vv.dungeon || {};
          var nextIdx = Math.max(0, num(run.index, 0));
          var prof2 = safe(function(){ return v45Profile(); }, prof) || prof;
          var rsnap = prof2 && prof2.rushRun;
          if(vv.mode === 'rush' && rsnap && typeof rsnap.index === 'number') nextIdx = Math.max(0, num(rsnap.index, nextIdx));
          var postG = num(PROF && PROF.gold, 0), postM = num(prof2 && prof2.mastery, preM), postS = num(prof2 && prof2.skinShards, preS);
          G._m37ExitInfo = {
            kind:'pause_exit', mode:vv.mode, credited:Math.max(0, postG - preG), preGold:preG, postGold:postG,
            preMastery:preM, postMastery:postM, preShards:preS, postShards:postS,
            nextIndex:nextIdx + 1, saved:savedOk,
            reason: vv.mode === 'rush' ? '暂离保留进度' : '主动退出',
            delta:{ preGold:preG, postGold:postG, credited:Math.max(0, postG - preG), preMastery:preM, postMastery:postM }
          };
          try{ if(typeof v45CleanupField === 'function') v45CleanupField(vv); }catch(e){}
          try{ keys = {}; joy.on = false; }catch(e){}
          resetUniState();
          MODE = 'over';
          return;
        }
        // 其余（剧情撤离 / 死亡 / 通关 / pause resume）记录前后 PROF 差值，供统一结算金币对账
        var p0 = safe(function(){ return v45Profile(); }, null);
        var b0 = { gold:num(PROF && PROF.gold, 0), mastery:num(p0 && p0.mastery, 0), shards:num(p0 && p0.skinShards, 0) };
        var r = __m37OrigPauseAct.apply(this, arguments);
        try{
          if(G && G.v45 && G.v45.result){
            var p1 = safe(function(){ return v45Profile(); }, null);
            var a1 = { gold:num(PROF && PROF.gold, 0), mastery:num(p1 && p1.mastery, 0), shards:num(p1 && p1.skinShards, 0) };
            G.v45.result._m37Delta = { preGold:b0.gold, postGold:a1.gold, credited:Math.max(0, a1.gold - b0.gold), preMastery:b0.mastery, postMastery:a1.mastery, preShards:b0.shards, postShards:a1.shards };
          }
        }catch(e){}
        return r;
      };
    }
  }catch(e){ drawErr('pauseWrap', e); }

  /* 所有 V4.5 结束函数记 PROF 差值（金币/熟练度/碎片实际发放） */
  try{
    var __m37FinishHooks = ['v45FinishStage', 'v45RushFinishRun', 'v45DungeonFinishRun'];
    for(var __m37fi = 0; __m37fi < __m37FinishHooks.length; __m37fi++){
      (function(fnName){
        try{
          var orig = null;
          try{ orig = eval(fnName); }catch(e){ orig = null; }
          if(typeof orig !== 'function') return;
          var wrapped = function(){
            var p0 = safe(function(){ return v45Profile(); }, null);
            var b0 = { gold:num(PROF && PROF.gold, 0), mastery:num(p0 && p0.mastery, 0), shards:num(p0 && p0.skinShards, 0) };
            var r = orig.apply(this, arguments);
            try{
              if(G && G.v45 && G.v45.result && !G.v45.result._m37Delta){
                var p1 = safe(function(){ return v45Profile(); }, null);
                var a1 = { gold:num(PROF && PROF.gold, 0), mastery:num(p1 && p1.mastery, 0), shards:num(p1 && p1.skinShards, 0) };
                G.v45.result._m37Delta = { preGold:b0.gold, postGold:a1.gold, credited:Math.max(0, a1.gold - b0.gold), preMastery:b0.mastery, postMastery:a1.mastery, preShards:b0.shards, postShards:a1.shards };
              }
            }catch(e){}
            return r;
          };
          try{ eval(fnName + ' = wrapped'); }catch(e){}
          try{ window[fnName] = wrapped; }catch(e){}
        }catch(e){}
      })(__m37FinishHooks[__m37fi]);
    }
  }catch(e){}

  /* 绘制接管：经典结算 / V4.5 结算（含撤离、连战、秘境、暂离）全部走统一结算 */
  try{
    drawEndScreen = function(win){ try{ UNI.model = null; UNI.buttons = []; drawUniResult(); }catch(e){ drawErr('drawUniResult', e); } };
    try{ window.drawEndScreen = drawEndScreen; }catch(e){}
  }catch(e){ drawErr('hookDrawEnd', e); }
  try{
    v45DrawResult = function(){ try{ UNI.model = null; UNI.buttons = []; drawUniResult(); }catch(e){ drawErr('drawUniResult', e); } };
    try{ window.v45DrawResult = v45DrawResult; }catch(e){}
  }catch(e){ drawErr('hookV45Draw', e); }

  /* 点击 / 键盘接管 */
  try{
    if(typeof window.__v4635PointerPre === 'function'){
      var __m37OrigPtrPre = window.__v4635PointerPre;
      window.__v4635PointerPre = function(e){
        if(uniShown()){ try{ return uniPointer(e); }catch(err){ drawErr('uniPointer', err); return true; } }
        return __m37OrigPtrPre.apply(this, arguments);
      };
    }
  }catch(e){ drawErr('hookPtr', e); }
  /* V4.5 结算点击先于 __v4635PointerPre 被 v45CapturePointer 拦截：统一结算激活时改走 uniPointerAt */
  try{
    if(typeof v45CapturePointer === 'function'){
      var __m37OrigV45CapPtr = v45CapturePointer;
      var __m37V45CapWrapped = function(p, e){
        if(uniShown()){
          try{ uniPointerAt(p); }catch(err){ drawErr('uniPointerAt', err); }
          try{ if(e){ e.__muse34Handled = true; e.__v4635Handled = true; } }catch(_){}
          return true;
        }
        return __m37OrigV45CapPtr.apply(this, arguments);
      };
      v45CapturePointer = __m37V45CapWrapped;
      try{ window.v45CapturePointer = __m37V45CapWrapped; }catch(_){}
    }
  }catch(e){ drawErr('hookV45Cap', e); }
  try{
    if(typeof v4616CaptureKey === 'function'){
      var __m37OrigCapKey = v4616CaptureKey;
      v4616CaptureKey = function(e, k){
        if(uniShown()){ try{ return uniKey(e, k); }catch(err){ drawErr('uniKey', err); return true; } }
        return __m37OrigCapKey.apply(this, arguments);
      };
      try{ window.v4616CaptureKey = v4616CaptureKey; }catch(e){}
    }
  }catch(e){ drawErr('hookKey', e); }
  try{
    if(typeof v46EndAdRect === 'function'){
      var __m37OrigEndAd = v46EndAdRect;
      v46EndAdRect = function(){
        if(uniShown()) return { x:-9999, y:-9999, w:0, h:0 };
        return __m37OrigEndAd.apply(this, arguments);
      };
    }
  }catch(e){}

/* ==========================================================================
   * P0-3 BOSS 连战：每胜一场先小结 → 路线补给三选一 → 下一位；第 3 位后才整链最终结算
   * 每场奖励即时到账并写明数值；未发的项写“本场无此奖励，整链完成发放”；暂离保留进度可续玩。
   * ========================================================================== */
  var RUSH_STAGE_REWARDS = [
    { gold: 30, mastery: 4, shards: 0 },
    { gold: 45, mastery: 6, shards: 0 },
    { gold: 60, mastery: 9, shards: 1 }
  ];
  var RUSH_EXTRA_REWARD = { gold: 45, mastery: 6, shards: 1 };
  var RUSH_RESTORE = null;
  var RUSH_UI_DEBUG = null;
  var RUSH_LAST_RESULT = null;

  function rushDeep(v){ try{ return JSON.parse(JSON.stringify(v == null ? null : v)); }catch(e){ return null; } }
  function rushHit(p, r){ return !!(p && r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h); }
  function rushBossName(id){
    try{ var d = (typeof V45_BOSSES !== 'undefined' && V45_BOSSES) ? V45_BOSSES[id] : null; return (d && d.name) || '神秘 BOSS'; }catch(e){ return '神秘 BOSS'; }
  }
  function rushProfile(){ return safe(function(){ return v45Profile(); }, null) || { mastery:0, skinShards:0 }; }
  function rushPreSnapshot(){
    var p = rushProfile();
    return { gold: num(PROF && PROF.gold, 0), mastery: num(p && p.mastery, 0), shards: num(p && p.skinShards, 0) };
  }
  function rushRewardOf(idx){ return RUSH_STAGE_REWARDS[idx] || RUSH_STAGE_REWARDS[RUSH_STAGE_REWARDS.length - 1]; }
  function rushRunInit(run, chainPre){
    if(!run) return;
    if(!Array.isArray(run.stageRewards)) run.stageRewards = [];
    if(!Array.isArray(run.stageTimes)) run.stageTimes = [];
    if(!Array.isArray(run.intermissionLog)) run.intermissionLog = [];
    if(chainPre) run._m37ChainPre = chainPre;
    if(!run._m37ChainPre) run._m37ChainPre = rushPreSnapshot();
    run._m37Inited = true;
  }
  function rushPackM37(run){
    return {
      v: 37,
      stageTimes: rushDeep(run.stageTimes || []) || [],
      stageRewards: rushDeep(run.stageRewards || []) || [],
      pendingSummary: rushDeep(run.pendingSummary || null),
      pendingChoices: rushDeep(run.pendingChoices || null),
      pendingPicked: run.pendingPicked || null,
      chainPre: rushDeep(run._m37ChainPre || null)
    };
  }
  function rushRewardLines(rec){
    rec = rec || {};
    var out = [];
    var gold = num(rec.gold, 0), mastery = num(rec.mastery, 0), shards = num(rec.shards, 0);
    if(gold > 0){
      out.push({ t: '金币 +' + uniFmtNum(gold) + '（已入账：G' + uniFmtNum(num(rec.preGold, 0)) + ' → G' + uniFmtNum(num(rec.postGold, num(rec.preGold, 0) + gold)) + '）', c: '#FFE27A' });
    } else out.push({ t: '金币：本场无此奖励', c: '#9CA3AF' });
    if(mastery > 0){
      out.push({ t: '熟练度 +' + uniFmtNum(mastery) + '（已入账：' + uniFmtNum(num(rec.preMastery, 0)) + ' → ' + uniFmtNum(num(rec.postMastery, num(rec.preMastery, 0) + mastery)) + '）', c: '#9FE8FF' });
    } else out.push({ t: '熟练度：本场无此奖励，整链完成发放', c: '#9CA3AF' });
    if(shards > 0){
      out.push({ t: '皮肤碎片 +' + uniFmtNum(shards) + '（已入账：' + uniFmtNum(num(rec.preShards, 0)) + ' → ' + uniFmtNum(num(rec.postShards, num(rec.preShards, 0) + shards)) + '）', c: '#C4B5FD' });
    } else out.push({ t: '皮肤碎片：本场无此奖励，整链完成发放', c: '#C4B5FD' });
    return out;
  }

  function rushOpenSummaryOverlay(run, pendingOverride){
    if(!run) return false;
    var p = pendingOverride || run.pendingSummary || {};
    var idx = clamp(num(p.idx, 0), 0, Math.max(0, (run.bosses || []).length - 2));
    var rec = null;
    var recs = Array.isArray(run.stageRewards) ? run.stageRewards : [];
    for(var i = 0; i < recs.length; i++){
      if(recs[i] && recs[i].idx === idx){ rec = recs[i]; break; }
    }
    if(!rec && p.reward) rec = p.reward;
    if(!rec){
      rec = { idx: idx, bossId: run.bosses[idx], bossName: rushBossName(run.bosses[idx]), timeSec: num(p.timeSec, 0), gold: 0, mastery: 0, shards: 0, hp: num(p.hp, 0), maxHp: num(p.maxHp, 0) };
    }
    var nextIdx = idx + 1;
    var nextName = rushBossName(run.bosses[nextIdx]);
    var total = (run.bosses && run.bosses.length) || 3;
    if(!V45_UI) return false;
    V45_UI.overlay = {
      type: 'rush_stage_summary', v37Summary: true, clearedIdx: idx, runIndex: nextIdx, bossId: run.bosses[nextIdx],
      nextName: nextName, total: total,
      timeSec: num(rec.timeSec, num(p.timeSec, 0)),
      hp: num(rec.hp, num(p.hp, 0)),
      maxHp: num(rec.maxHp, num(p.maxHp, 0)),
      rec: rushDeep(rec) || rec,
      title: '第 ' + (idx + 1) + ' 位 BOSS 击破！',
      subtitle: uniSafeText(rec.bossName, 'BOSS') + ' 已击败 · 已恢复 20% 生命 · 下一位：第 ' + (nextIdx + 1) + ' 位 · ' + nextName
    };
    MODE = 'v45overlay';
    return true;
  }

  function drawRushSummaryOverlay(ov, rectsOut){
    var rec = ov.rec || {};
    var mob = W < 620;
    var pw = Math.min(W - 24, 620), px = Math.round((W - pw) / 2);
    var innerX = px + 18, innerW = pw - 36;
    var rewLines = rushRewardLines(rec);
    var headH = mob ? 90 : 98;
    var statsH = mob ? 56 : 60;
    var rowLH = mob ? 19 : 21;
    var rewBoxH = 34 + rewLines.length * rowLH + 6;
    var nextH = mob ? 38 : 40;
    var btnH = mob ? 44 : 46;
    var padBottom = 18;
    var gap = mob ? 8 : 10;
    var ph = headH + statsH + gap + rewBoxH + gap + nextH + gap + btnH + padBottom;
    ph = Math.min(ph, H - 16);
    var py = Math.max(8, Math.round((H - ph) / 2));
    var idx = num(ov.clearedIdx, 0), total = num(ov.total, 3);
    ctx.save();
    ctx.fillStyle = 'rgba(7,6,18,0.84)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(15,13,32,0.985)'; ctx.strokeStyle = 'rgba(255,107,107,0.74)'; ctx.lineWidth = 2.4;
    rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,107,107,0.22)'; rr(px + 14, py + 12, pw - 28, 5, 2.5); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tFs = mob ? 19 : 22;
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + tFs + 'px ' + FONT;
    ctx.fillText(fitText('第 ' + (idx + 1) + ' 位 BOSS 击破！', pw - 36, tFs, 900), W / 2, py + 40);
    var sFs = mob ? 11.4 : 12.4;
    ctx.fillStyle = '#C4B5FD'; ctx.font = '700 ' + sFs + 'px ' + FONT;
    ctx.fillText(fitText(uniSafeText(rec.bossName, 'BOSS') + ' 已击败 · 已击破 ' + (idx + 1) + ' / ' + total + ' 位 · 已恢复 20% 生命', pw - 40, sFs, 700), W / 2, py + 64);

    // 三格数据：本场用时 / 剩余生命 / 连战进度
    var sy = py + headH - 4;
    var boxes = [
      { label: '本场用时', val: fmtTime(num(ov.timeSec, 0)), col: '#FFE27A' },
      { label: '剩余生命', val: Math.round(num(ov.hp, 0)) + ' / ' + Math.round(num(ov.maxHp, 0)), col: '#86EFAC' },
      { label: '连战进度', val: (idx + 1) + ' / ' + total, col: '#9FE8FF' }
    ];
    var bg = 8, bw3 = (innerW - bg * 2) / 3;
    for(var i = 0; i < boxes.length; i++){
      var bx = innerX + i * (bw3 + bg);
      ctx.fillStyle = 'rgba(255,255,255,0.055)'; rr(bx, sy, bw3, statsH - 6, 12); ctx.fill();
      ctx.fillStyle = '#9CA3AF'; ctx.font = '700 ' + (mob ? 10 : 10.5) + 'px ' + FONT;
      ctx.fillText(boxes[i].label, bx + bw3 / 2, sy + (mob ? 15 : 16));
      var vFs = mob ? 13.5 : 15.5;
      ctx.fillStyle = boxes[i].col; ctx.font = '900 ' + vFs + 'px ' + FONT;
      ctx.fillText(fitText(boxes[i].val, bw3 - 10, vFs, 900), bx + bw3 / 2, sy + (mob ? 35 : 38));
    }

    // 本场奖励
    var ry = sy + statsH + gap - 6;
    ctx.fillStyle = 'rgba(255,210,63,0.06)'; ctx.strokeStyle = 'rgba(255,210,63,0.28)'; ctx.lineWidth = 1.2;
    rr(innerX, ry, innerW, rewBoxH, 14); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE27A'; ctx.font = '900 ' + (mob ? 11.2 : 12) + 'px ' + FONT;
    ctx.fillText('本场奖励（已立即入账）', innerX + 12, ry + 17);
    var rFs = mob ? 10.5 : 11.3;
    for(var j = 0; j < rewLines.length; j++){
      ctx.fillStyle = rewLines[j].c || '#E5E7EB'; ctx.font = '800 ' + rFs + 'px ' + FONT;
      ctx.fillText(fitText('· ' + rewLines[j].t, innerW - 24, rFs, 800), innerX + 12, ry + 35 + j * rowLH);
    }

    // 下一位预告
    var ny = ry + rewBoxH + gap - 2;
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; rr(innerX, ny, innerW, nextH, 12); ctx.fill();
    ctx.textAlign = 'center';
    var nFs = mob ? 10.4 : 11.4;
    ctx.fillStyle = '#C4B5FD'; ctx.font = '800 ' + nFs + 'px ' + FONT;
    var nextTxt = '下一位：第 ' + (idx + 2) + ' 位 · ' + uniSafeText(ov.nextName, '下一位 BOSS') + '（进入前可选 1 项路线补给）';
    ctx.fillText(fitText(nextTxt, innerW - 20, nFs, 800), W / 2, ny + nextH / 2 + 1);

    // 按钮
    var by = py + ph - padBottom - btnH + 2;
    var gapB = 10, bwB = (innerW - gapB) / 2;
    var primary = { x: innerX, y: by, w: bwB, h: btnH };
    var secondary = { x: innerX + bwB + gapB, y: by, w: bwB, h: btnH };
    var bFs = mob ? 11.5 : 12.8;
    var pLabel = fitText('进入第 ' + (idx + 2) + ' 位 →', bwB - 12, bFs, 900);
    var sLabel = fitText('暂离保留进度', bwB - 12, bFs, 900);
    drawBtn(primary, pLabel, '#FFD23F', '#FFE066', bFs);
    drawBtn(secondary, sLabel, '#E5E7EB', '#FFFFFF', bFs);
    rectsOut.rows = [];
    rectsOut.primary = { x: primary.x, y: primary.y, w: primary.w, h: primary.h, id: 'next' };
    rectsOut.secondary = { x: secondary.x, y: secondary.y, w: secondary.w, h: secondary.h, id: 'leave' };
    RUSH_UI_DEBUG = {
      title: '第 ' + (idx + 1) + ' 位 BOSS 击破！',
      subtitle: uniSafeText(rec.bossName, 'BOSS') + ' 已击败 · 已击破 ' + (idx + 1) + ' / ' + total,
      idx: idx, total: total,
      timeSec: num(ov.timeSec, 0), hp: num(ov.hp, 0), maxHp: num(ov.maxHp, 0),
      rewardLines: rewLines.map(function(x){ return x.t; }),
      primaryLabel: pLabel, secondaryLabel: sLabel,
      primaryRect: rectsOut.primary, secondaryRect: rectsOut.secondary,
      drawnAt: Date.now()
    };
    ctx.restore();
  }

  function rushSummaryNext(){
    var v = G && G.v45, run = v && v.rush, ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
    if(!v || !run || !ov || ov.type !== 'rush_stage_summary') return false;
    var nextIdx = clamp(num(run.index, 0), 0, Math.max(0, (run.bosses || []).length - 1));
    run.pendingSummary = null;
    run.pendingChoices = (typeof v4616RushRollChoices === 'function') ? v4616RushRollChoices(run) : null;
    run.pendingPicked = null;
    run.lastOfferSig = run.pendingOfferSig || '';
    if(typeof v4616OpenRushChoiceOverlay === 'function') v4616OpenRushChoiceOverlay(run, false);
    if(!V45_UI.overlay){
      // 兜底：直接进入下一位（不卡死流程）
      var vv = G && G.v45;
      if(vv && vv.rush){ V45_UI.overlay = null; if(typeof v45RushAdvance === 'function') v45RushAdvance(); }
      return true;
    }
    V45_UI.overlay.title = '路线补给 · 战间强化三选一';
    V45_UI.overlay.subtitle = '第 ' + (nextIdx + 1) + ' 位「' + rushBossName(run.bosses[nextIdx]) + '」前 · 三选一（仅本次连战生效）';
    V45_UI.overlay.lines = ['已恢复 20% 生命 · 武器 / 被动 / 等级全部继承', '点击卡片锁定并查看效果，再点「锁定强化并迎战」'];
    try{ if(typeof sfx === 'function') sfx('pick'); }catch(e){}
    try{ v45RushSaveSnapshot(); }catch(e){}
    return true;
  }

  function rushSummaryLeave(){
    var v = G && G.v45, run = v && v.rush;
    if(!v || !run) return false;
    var ov = V45_UI.overlay;
    var idx = (ov && ov.clearedIdx != null) ? num(ov.clearedIdx, 0) : Math.max(0, num(run.index, 0) - 1);
    try{ if(typeof sfx === 'function') sfx('back'); }catch(e){}
    try{ v45RushSaveSnapshot(); }catch(e){}
    try{ V45_UI.overlay = null; }catch(e){}
    try{ v45ExitToMenuQuiet('v45map'); }catch(e){}
    try{ if(typeof v45EnsureSelection === 'function') v45EnsureSelection(); }catch(e){}
    try{
      v45Toast('已暂离：已击破 ' + (idx + 1) + ' 位，奖励已到账并保留 · 点「继续连战」从第 ' + (idx + 2) + ' 位前继续', '#86EFAC');
      V45_UI.toastT = Math.max(V45_UI.toastT || 0, 6.4);
    }catch(e){}
    return true;
  }

  function rushSummaryClick(p){
    var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
    if(!ov || ov.type !== 'rush_stage_summary') return false;
    var rr0 = V45_UI.overlayRects || {};
    if(rushHit(p, rr0.primary)){ rushSummaryNext(); return true; }
    if(rushHit(p, rr0.secondary)){ rushSummaryLeave(); return true; }
    return true;
  }

  function rushSummaryKey(e, k){
    var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
    if(!ov || ov.type !== 'rush_stage_summary') return false;
    k = String(k || '').toLowerCase();
    if(k === 'enter' || k === ' '){ rushSummaryNext(); return true; }
    if(k === 'escape'){ rushSummaryLeave(); return true; }
    return true;
  }

  function m37RushBossDefeated(){
    var v = G && G.v45;
    if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
    var run = v.rush;
    if(run._m37Clearing) return;
    run._m37Clearing = true;
    try{
      rushRunInit(run, null);
      var idx = clamp(num(run.index, 0), 0, Math.max(0, (run.bosses || []).length - 1));
      if((run.stageRewards || []).some(function(r){ return r && r.idx === idx; })){ run._m37Clearing = false; return; }
      var timeSec = Math.max(1, Math.round(num(v.elapsed, 0)));
      var defName = rushBossName(run.bosses[idx]);
      var R = rushRewardOf(idx);
      var pre = rushPreSnapshot();
      var prof = rushProfile();
      if(R.gold > 0) PROF.gold = num(PROF.gold, 0) + R.gold;
      if(R.mastery > 0) prof.mastery = num(prof.mastery, 0) + R.mastery;
      if(R.shards > 0) prof.skinShards = num(prof.skinShards, 0) + R.shards;
      try{ saveProf(); }catch(e){}
      try{ if(typeof v45HealPlayer === 'function') v45HealPlayer(0.2, '连战恢复'); }catch(e){}
      try{ if(typeof v45CleanupField === 'function') v45CleanupField(v); }catch(e){}
      var post = rushPreSnapshot();
      var rec = {
        idx: idx, bossId: run.bosses[idx], bossName: defName, timeSec: timeSec,
        gold: R.gold, mastery: R.mastery, shards: R.shards,
        shardNote: R.shards > 0 ? '' : '本场无此奖励，整链完成发放',
        hp: Math.round(G && G.player ? G.player.hp : 0),
        maxHp: Math.round(G && G.player ? G.player.maxHp : 0),
        preGold: pre.gold, postGold: post.gold,
        preMastery: pre.mastery, postMastery: post.mastery,
        preShards: pre.shards, postShards: post.shards
      };
      run.stageRewards.push(rec);
      run.stageTimes[idx] = timeSec;
      if(idx >= run.bosses.length - 1){
        run.index = run.bosses.length;
        run.pendingSummary = null;
        run._m37Clearing = false;
        m37RushFinishRun(true, '三位 BOSS 全部击破！');
        return;
      }
      var nextIdx = idx + 1;
      run.index = nextIdx;
      run.pendingSummary = { idx: idx, nextIdx: nextIdx, timeSec: timeSec, hp: rec.hp, maxHp: rec.maxHp };
      run.pendingChoices = null; run.pendingPicked = null;
      try{ v45RushSaveSnapshot(); }catch(e){}
      rushOpenSummaryOverlay(run);
      run._m37Clearing = false;
    }catch(e){
      run._m37Clearing = false;
      drawErr('rushDefeated', e);
    }
  }

  function m37RushFinishRun(won, reason){
    var v = G && G.v45; if(!v || v.finished) return;
    v.finished = true; v.won = !!won; v.reason = reason || '';
    var run = v.rush || { bosses: [], index: 0, kills: 0, startAt: Date.now() };
    rushRunInit(run, null);
    var recs = (run.stageRewards || []).slice().sort(function(a, b){ return num(a.idx, 0) - num(b.idx, 0); });
    var total = (run.bosses && run.bosses.length) || 3;
    var cleared = recs.length;
    if(won) cleared = total;
    var sumGold = 0, sumMastery = 0, sumShards = 0, totalTime = 0;
    recs.forEach(function(r){
      sumGold += num(r.gold, 0); sumMastery += num(r.mastery, 0); sumShards += num(r.shards, 0); totalTime += num(r.timeSec, 0);
    });
    var prof = rushProfile();
    if(!prof.bossRush) prof.bossRush = { clears: 0, fails: 0, bestTime: 0, bestScore: 0, bestHp: 0, firstAt: 0 };
    if(!Array.isArray(prof.rushBadges)) prof.rushBadges = [];
    var e0 = {};
    e0.gold = num(run.elapsed, 0);
    var timeSec = Math.max(1, Math.round(num(run.elapsed, 0) || totalTime || 0));
    var totalTimeSec = totalTime > 0 ? totalTime : timeSec;
    var score = Math.round((G.kills || 0) * 8 + cleared * 140 + (won ? 260 : 0));
    var extra = won ? { gold: RUSH_EXTRA_REWARD.gold, mastery: RUSH_EXTRA_REWARD.mastery, shards: RUSH_EXTRA_REWARD.shards, badge: '', score: score } : { gold: 0, mastery: 0, shards: 0, badge: '', score: 0 };
    var badgeNew = '';
    if(won){
      prof.bossRush.clears = num(prof.bossRush.clears, 0) + 1;
      if(!prof.bossRush.bestTime || timeSec < prof.bossRush.bestTime) prof.bossRush.bestTime = timeSec;
      if(score > num(prof.bossRush.bestScore, 0)) prof.bossRush.bestScore = score;
      prof.bossRush.bestHp = Math.max(num(prof.bossRush.bestHp, 0), Math.round(G && G.player ? G.player.hp : 0));
      if(!prof.bossRush.firstAt) prof.bossRush.firstAt = Date.now();
      PROF.gold = num(PROF.gold, 0) + extra.gold;
      prof.mastery = num(prof.mastery, 0) + extra.mastery;
      prof.skinShards = num(prof.skinShards, 0) + extra.shards;
      var badgeDef = null; try{ badgeDef = (typeof V45_BADGE_RUSH !== 'undefined') ? V45_BADGE_RUSH : null; }catch(e){ badgeDef = null; }
      if(badgeDef && badgeDef.id && !prof.rushBadges.includes(badgeDef.id)){
        prof.rushBadges.push(badgeDef.id);
        badgeNew = badgeDef.name || '连战三连破';
        extra.badge = badgeNew;
      } else if(badgeDef && badgeDef.name){
        extra.badge = badgeDef.name;
      }
    } else {
      prof.bossRush.fails = num(prof.bossRush.fails, 0) + 1;
    }
    var post = rushPreSnapshot();
    var preChain = run._m37ChainPre || { gold: Math.max(0, post.gold - sumGold - (won ? extra.gold : 0)), mastery: Math.max(0, post.mastery - sumMastery - (won ? extra.mastery : 0)), shards: Math.max(0, post.shards - sumShards - (won ? extra.shards : 0)) };
    var res = {
      kind: 'rush', win: !!won, name: 'BOSS 连战', reason: reason || '', bosses: (run.bosses || []).slice(),
      cleared: cleared, total: total, timeSec: timeSec, score: score,
      rewards: [], newUnlocks: [], badges: badgeNew ? [badgeNew] : []
    };
    var lines = [];
    recs.forEach(function(r){
      var l = '第 ' + (num(r.idx, 0) + 1) + ' 位「' + uniSafeText(r.bossName, 'BOSS') + '」奖励已到账：金币 +' + uniFmtNum(r.gold) + ' · 熟练度 +' + uniFmtNum(r.mastery);
      if(num(r.shards, 0) > 0) l += ' · 皮肤碎片 +' + uniFmtNum(r.shards);
      else l += ' · 皮肤碎片：本场无此奖励，整链完成发放';
      lines.push(l);
    });
    if(sumGold + sumMastery + sumShards > 0){
      var sumLine = '各场奖励合计：金币 +' + uniFmtNum(sumGold) + ' · 熟练度 +' + uniFmtNum(sumMastery) + ' · ' + (sumShards > 0 ? ('皮肤碎片 +' + uniFmtNum(sumShards)) : '皮肤碎片：本场无此奖励');
      lines.push(sumLine + '（已逐场入账）');
    }
    if(won){
      var exLine = '整链完成额外奖励：金币 +' + extra.gold + ' · 熟练度 +' + extra.mastery + ' · 皮肤碎片 +' + extra.shards;
      if(badgeNew) exLine += ' · 徽章：' + badgeNew;
      else if(extra.badge) exLine += ' · 徽章：' + extra.badge + '（已拥有）';
      exLine += ' · 连战积分 +' + score;
      lines.push(exLine);
      lines.push('整链总计到账：金币 +' + (sumGold + extra.gold) + ' · 熟练度 +' + (sumMastery + extra.mastery) + ' · 皮肤碎片 +' + (sumShards + extra.shards) + '（余额 G' + uniFmtNum(preChain.gold) + ' → G' + uniFmtNum(post.gold) + ' 与到账一致）');
    } else {
      lines.push('整链完成额外奖励：未完成整链，本局未获得');
    }
    res.rewards = lines;
    res.intermissionLog = rushDeep(run.intermissionLog || []) || [];
    if(res.intermissionLog.length){
      var picks = res.intermissionLog.map(function(x){ return x.nextBossName + '前选「' + x.pickedName + '」'; }).join(' → ');
      res.rewards.push('战间路线补给：' + picks);
    }
    res._m37Rush = {
      cleared: cleared, total: total,
      stageTimes: recs.map(function(r){ return num(r.timeSec, 0); }),
      stageRewards: rushDeep(recs) || [],
      stageGold: sumGold, stageMastery: sumMastery, stageShards: sumShards,
      extra: extra,
      totalTimeSec: totalTimeSec,
      totalGold: sumGold + (won ? extra.gold : 0),
      totalMastery: sumMastery + (won ? extra.mastery : 0),
      totalShards: sumShards + (won ? extra.shards : 0),
      preGold: preChain.gold, postGold: post.gold,
      preMastery: preChain.mastery, postMastery: post.mastery,
      preShards: preChain.shards, postShards: post.shards
    };
    res._m37Delta = {
      preGold: preChain.gold, postGold: post.gold, credited: Math.max(0, post.gold - preChain.gold),
      preMastery: preChain.mastery, postMastery: post.mastery,
      preShards: preChain.shards, postShards: post.shards
    };
    prof.rushRun = null;
    v.result = res;
    try{ if(typeof v4616BuildRunReview === 'function') res.review = v4616BuildRunReview(res); }catch(e){}
    try{ saveProf(); }catch(e){}
    try{ if(typeof v45CleanupField === 'function') v45CleanupField(v); }catch(e){}
    RUSH_LAST_RESULT = res;
    MODE = won ? 'win' : 'over';
  }

  /* 快照：v4616 的 rushRun 上附带 m37 字段（场次奖励/时间/待小结/待选补给/整链起点） */
  try{
    if(typeof v45RushSaveSnapshot === 'function'){
      var __m37OrigRushSnap = v45RushSaveSnapshot;
      var __m37RushSnapWrapped = function(){
        var r = __m37OrigRushSnap.apply(this, arguments);
        try{
          var v = G && G.v45, run = v && v.rush;
          if(v && run && v.mode === 'rush' && !v.finished){
            var prof = rushProfile();
            if(prof && prof.rushRun && typeof prof.rushRun === 'object'){
              var src = null;
              if(run._m37Inited) src = rushPackM37(run);
              else if(RUSH_RESTORE) src = rushDeep(RUSH_RESTORE);
              if(src){ prof.rushRun.m37 = src; try{ saveProf(); }catch(e){} }
            }
          }
        }catch(e){ drawErr('rushSnap', e); }
        return r;
      };
      v45RushSaveSnapshot = __m37RushSnapWrapped;
      try{ window.v45RushSaveSnapshot = __m37RushSnapWrapped; }catch(e){}
    }
  }catch(e){ drawErr('hookRushSnap', e); }

  /* 进入/恢复连战：注入 m37 状态；暂离时若停在“本场小结”则恢复回本场小结 */
  try{
    if(typeof v4616BeginRush === 'function'){
      var __m37OrigBeginRush = v4616BeginRush;
      var __m37BeginRushWrapped = function(pending){
        var resume = !!(pending && pending.resume);
        var savedM37 = null;
        try{
          var pr = rushProfile();
          if(resume && pr && pr.rushRun) savedM37 = rushDeep(pr.rushRun.m37 || null);
        }catch(e){ savedM37 = null; }
        RUSH_RESTORE = resume ? savedM37 : null;
        var ok = __m37OrigBeginRush.apply(this, arguments);
        try{
          var v = G && G.v45, run = v && v.rush;
          if(ok && v && run){
            if(resume){
              var m = savedM37 || {};
              run.stageRewards = Array.isArray(m.stageRewards) ? m.stageRewards : [];
              run.stageTimes = Array.isArray(m.stageTimes) ? m.stageTimes : [];
              if(!Array.isArray(run.intermissionLog)) run.intermissionLog = [];
              run.pendingSummary = m.pendingSummary || null;
              if(!Array.isArray(run.pendingChoices) || !run.pendingChoices.length){
                run.pendingChoices = Array.isArray(m.pendingChoices) && m.pendingChoices.length ? m.pendingChoices : null;
              }
              run.pendingPicked = run.pendingPicked || m.pendingPicked || null;
              run._m37ChainPre = m.chainPre || run._m37ChainPre || rushPreSnapshot();
              run._m37Inited = true;
            } else {
              rushRunInit(run, rushPreSnapshot());
            }
            RUSH_RESTORE = null;
            try{ v45RushSaveSnapshot(); }catch(e){}
            if(resume && run.pendingSummary && (!run.pendingChoices || !run.pendingChoices.length)){
              // 回到暂离前的“本场小结”；选路线补给在点“进入下一位”之后
              var keepPending = run.pendingSummary;
              try{ V45_UI.overlay = null; }catch(e){}
              rushOpenSummaryOverlay(run, keepPending);
              run.pendingSummary = keepPending;
            }
          }
        }catch(e){ drawErr('rushBegin', e); }
        RUSH_RESTORE = null;
        return ok;
      };
      v4616BeginRush = __m37BeginRushWrapped;
      v45BeginRush = __m37BeginRushWrapped;
      try{ window.v4616BeginRush = __m37BeginRushWrapped; window.v45BeginRush = __m37BeginRushWrapped; }catch(e){}
    }
  }catch(e){ drawErr('hookBeginRush', e); }

  /* 连战暂停撤离/路线补给暂离：退出到剧情地图时提示已保留的奖励与进度 */
  try{
    if(typeof v45ExitActiveToMap === 'function'){
      var __m37OrigExitActiveToMap = v45ExitActiveToMap;
      var __m37ExitActiveWrapped = function(){
        var v = G && G.v45, run = v && v.rush;
        var wasRush = !!(v && v.mode === 'rush' && !v.finished);
        var clearedN = wasRush && run && Array.isArray(run.stageRewards) ? run.stageRewards.length : 0;
        var r = __m37OrigExitActiveToMap.apply(this, arguments);
        if(wasRush){
          try{
            var msg = clearedN > 0
              ? ('已暂离：已击破 ' + clearedN + ' 位，奖励已到账并保留 · 点「继续连战」从第 ' + (clearedN + 1) + ' 位前继续')
              : '已暂离：连战进度已保留 · 点「继续连战」接着打';
            v45Toast(msg, '#86EFAC');
            V45_UI.toastT = Math.max(V45_UI.toastT || 0, 6.4);
          }catch(e){}
        }
        return r;
      };
      v45ExitActiveToMap = __m37ExitActiveWrapped;
      try{ window.v45ExitActiveToMap = __m37ExitActiveWrapped; }catch(e){}
    }
  }catch(e){ drawErr('hookExitActive', e); }

  /* 绘制 / 点击 / 键盘接管：新小结层 */
  try{
    if(typeof v45DrawOverlay === 'function'){
      var __m37OrigDrawOverlay = v45DrawOverlay;
      var __m37DrawOverlayWrapped = function(){
        var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
        if(ov && ov.type === 'rush_stage_summary'){
          var rects = { rows: [], buttons: [], primary: null, secondary: null };
          try{ drawRushSummaryOverlay(ov, rects); }catch(e){ drawErr('rushSummaryDraw', e); }
          try{ V45_UI.overlayRects = rects; }catch(e){}
          return;
        }
        return __m37OrigDrawOverlay.apply(this, arguments);
      };
      v45DrawOverlay = __m37DrawOverlayWrapped;
      try{ window.v45DrawOverlay = __m37DrawOverlayWrapped; }catch(e){}
    }
  }catch(e){ drawErr('hookDrawOverlay', e); }
  try{
    if(typeof v45OverlayClick === 'function'){
      var __m37OrigOverlayClick = v45OverlayClick;
      var __m37OverlayClickWrapped = function(p){
        var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
        if(ov && ov.type === 'rush_stage_summary') return rushSummaryClick(p);
        return __m37OrigOverlayClick.apply(this, arguments);
      };
      v45OverlayClick = __m37OverlayClickWrapped;
      try{ window.v45OverlayClick = __m37OverlayClickWrapped; }catch(e){}
    }
  }catch(e){ drawErr('hookOverlayClick', e); }
  try{
    if(typeof v4616CaptureKey === 'function'){
      var __m37PrevCapKey2 = v4616CaptureKey;
      var __m37CapKey2 = function(e, k){
        var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
        if(ov && ov.type === 'rush_stage_summary') return rushSummaryKey(e, k);
        return __m37PrevCapKey2.apply(this, arguments);
      };
      v4616CaptureKey = __m37CapKey2;
      try{ window.v4616CaptureKey = __m37CapKey2; }catch(e){}
    }
  }catch(e){ drawErr('hookRushKey', e); }

  /* 替换 Boss 击破入口与最终结算（不再走旧的“击败第 1 位直接最终结算”） */
  try{
    v45RushBossDefeated = m37RushBossDefeated;
    try{ window.v45RushBossDefeated = m37RushBossDefeated; }catch(e){}
    v45RushFinishRun = m37RushFinishRun;
    try{ window.v45RushFinishRun = m37RushFinishRun; }catch(e){}
  }catch(e){ drawErr('hookRushFn', e); }

  window.__muse37 = {
    version: ver,
    PRI: PRI,
    hint: function(t, o){ return route(t, o || {}); },
    hintState: function(){
      return {
        cur: HINT.cur ? { text:HINT.cur.text, prio:HINT.cur.prio, t:HINT.cur.t, dur:HINT.cur.dur, key:HINT.cur.key } : null,
        pending: HINT.pending ? { text:HINT.pending.text, prio:HINT.pending.prio } : null,
        queue: (HINT.queue || []).map(function(it){ return { text:it.text, prio:it.prio, key:it.key }; }),
        danger: HINT.danger ? { text:HINT.danger.text, kind:HINT.danger.kind, left:HINT.danger.left } : null,
        fallbackDanger: HINT.fallbackDanger ? { text:HINT.fallbackDanger.text } : null,
        lastDrawn: HINT.lastDrawn,
        visibleCount: HINT.lastDrawn ? 1 : 0,
        drawCount: HINT.drawCount,
        dropped: HINT.dropped,
        perf: HINT.perfNote,
        probeTut: (typeof v46TutorialHintText === 'function') ? String(v46TutorialHintText() || '') : 'NOFN',
        probeTips: (typeof V4616_UI !== 'undefined' && V4616_UI) ? (V4616_UI.tips || []).map(function(t){ return t && t.text; }) : 'NOUI'
      };
    },
    clearHints: clearHints,
    drawBanner: function(){ try{ drawHintBanner(); }catch(e){ drawErr('drawHintBanner', e); } },
    hasVisibleBanner: hasVisibleBanner,
    perfNote: window.__muse37PerfNote,
    uniState: function(){
      var m = UNI.model || null;
      return { active: uniShown(), buttons: (UNI.buttons || []).map(function(b){ return { id:b.id, label:b.label, x:b.x, y:b.y, w:b.w, h:b.h }; }), panel: UNI.panel, sc: UNI.sc, model: m ? JSON.parse(JSON.stringify(m)) : null };
    },
    uniAction: function(id){ return uniAction(id); },
    uniReset: function(){ resetUniState(); },
    rushState: function(){
      var v = (typeof G !== 'undefined' && G) ? G.v45 : null;
      var ov = (typeof V45_UI !== 'undefined' && V45_UI) ? V45_UI.overlay : null;
      return {
        activeRush: !!(v && v.mode === 'rush'),
        index: v && v.rush ? num(v.rush.index, 0) : -1,
        stageRewards: (v && v.rush && v.rush.stageRewards) ? rushDeep(v.rush.stageRewards) : [],
        stageTimes: (v && v.rush && v.rush.stageTimes) ? rushDeep(v.rush.stageTimes) : [],
        pendingSummary: (v && v.rush && v.rush.pendingSummary) ? rushDeep(v.rush.pendingSummary) : null,
        pendingChoices: (v && v.rush && v.rush.pendingChoices) ? rushDeep(v.rush.pendingChoices) : null,
        overlay: ov ? { type:ov.type, title:ov.title || '', subtitle:ov.subtitle || '', v4616Choice:!!ov.v4616Choice, pickedId:ov.pickedId || null, choices:(ov.choices || []).map(function(c){ return c && c.id; }) } : null,
        rects: (ov && V45_UI.overlayRects) ? rushDeep(V45_UI.overlayRects) : null,
        summary: (ov && ov.type === 'rush_stage_summary') ? rushDeep(RUSH_UI_DEBUG) : null,
        savedRush: (function(){ try{ var p = v45Profile(); return p && p.rushRun ? { active:!!p.rushRun.active, index:p.rushRun.index, hasM37:!!p.rushRun.m37, m37:rushDeep(p.rushRun.m37 || null) } : null; }catch(e){ return null; } })(),
        lastResult: RUSH_LAST_RESULT ? { cleared:RUSH_LAST_RESULT.cleared, total:RUSH_LAST_RESULT.total, rewards:RUSH_LAST_RESULT.rewards.slice(), m37:RUSH_LAST_RESULT._m37Rush ? rushDeep({ stageTimes:RUSH_LAST_RESULT._m37Rush.stageTimes, stageGold:RUSH_LAST_RESULT._m37Rush.stageGold, extra:RUSH_LAST_RESULT._m37Rush.extra, totalTimeSec:RUSH_LAST_RESULT._m37Rush.totalTimeSec }) : null } : null
      };
    },
    rushAction: function(id){ if(id === 'next') return rushSummaryNext(); if(id === 'leave') return rushSummaryLeave(); return false; }
  };
})();