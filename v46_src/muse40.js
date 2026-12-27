/* ==========================================================================
 * V4.6.40 —— Muse v4.6.39 复测残留修复（最外层增量补丁）
 *  P0-1 桌面中央横幅真单队列：
 *       - hintBeam22 顶部小条不再画“查岗/点名”，只保留中央危险横幅一处完整文案；
 *       - WASD/操作提示不再占据顶部条，统一进入 __muse37 横幅队列按优先级排队；
 *       - 旧 drawPriorityMessage 停用；中央横幅由 muse40 在所有 overlay 之后顶层绘制；
 *       - 事件完成/失败结果统一进队列（进行中事件卡保留）。
 *  P0-2 选卡屏底部也显示武器栏 + 被动第二排（muse38.drawLevelUpHud）。
 *  P1   屏外箭头避让由 muse38 处理；本文件只做顶层绘制收口。
 * 只做增量包装/覆盖；不碰存档、解锁、每日记录、移动端操作和统一结算链路。
 * ========================================================================== */
(function(){
  'use strict';
  var ver = '4.6.40';
  window.__muse40TopBanner = true;
  function nowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
  function norm(t){ return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function safe(tag, fn){ try{ return fn(); }catch(e){ try{ window.__muse40Err = tag + ': ' + (e && e.message ? e.message : e); }catch(_){} } }
  var M40 = { seenTut:{}, moveQueued:false, runG:null, lastRunId:null, tutPumped:0 };

  function resetForRun(){
    try{
      if(typeof G !== 'undefined' && G && G.player && (G !== M40.runG || G.runId !== M40.lastRunId)){
        M40.runG = G; M40.lastRunId = G.runId;
        M40.seenTut = {}; M40.moveQueued = false;
      }
    }catch(e){}
  }
  function pushHint(text, opt){
    try{
      if(window.__muse37 && typeof window.__muse37.hint === 'function') return window.__muse37.hint(text, opt || {});
    }catch(e){}
    return false;
  }

  /* ---------- 1) 顶部 hintBeam22：查岗不重复，WASD/操作提示改走队列 ---------- */
  try{
    if(typeof hintBeam22 === 'function'){
      var __m40Beam = hintBeam22;
      hintBeam22 = function(text, cx, y, w, alert){
        var t = norm(text);
        if(!t) return;
        // 查岗/点名：顶部小条不再显示（中央危险横幅是唯一完整文案；玩家头顶只留 −6 HP）
        if(/查岗|点名/.test(t)) return;
        // WASD/方向键/拖动操作提示：不画在顶部，进入统一队列（每条命一次）
        if(/WASD|方向键躲怪|方向键.*躲怪|拖动.*躲怪/.test(t)){
          resetForRun();
          if(!M40.moveQueued){
            M40.moveQueued = true;
            pushHint(t, { color:'#FFE27A', priority:1, dur:1.2, key:'move:tut' });
          }
          return;
        }
        // 中央横幅显示期间，顶部状态条整体让位（避免被横幅压住半截，出现“第二条横幅”）
        try{
          var hs = (window.__muse37 && typeof window.__muse37.hintState === 'function') ? window.__muse37.hintState() : null;
          var nowT = nowMs();
          if(hs && (hs.danger || hs.fallbackDanger || (hs.cur && hs.cur.t < hs.cur.dur - 0.04) || (hs.lastDrawn && (nowT - hs.lastDrawn.at) < 90))) return;
        }catch(e){}
        return __m40Beam.apply(this, arguments);
      };
      try{ window.hintBeam22 = hintBeam22; }catch(e){}
    }
  }catch(e){}

  /* ---------- 2) 旧中央消息停用（全部由 __muse37 单队列承载） ---------- */
  try{ if(typeof drawPriorityMessage === 'function'){ window.__m40LegacyPriority = drawPriorityMessage; drawPriorityMessage = function(){}; } }catch(e){}

  /* ---------- 3) 底部新手提示条改走统一队列（不再单独绘制在下方） ---------- */
  var __m40Tut = null;
  try{
    if(typeof v46TutorialHintText === 'function'){
      __m40Tut = v46TutorialHintText;
      v46TutorialHintText = function(){ return ''; };
    }
  }catch(e){}
  function pumpTutorial(){
    try{
      if(!__m40Tut) return;
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.player) return;
      resetForRun();
      var txt = norm(__m40Tut());
      if(!txt) return;
      if(M40.seenTut[txt]) return;
      M40.seenTut[txt] = 1;
      pushHint(txt, { color:'#FFE9A8', priority:1, dur:1.2, key:'tut:' + txt });
    }catch(e){}
  }

  /* ---------- 4) 事件结果统一进队列：成功由 v46GrantEventReward 的 v46Toast 承载，失败在这里补一条 ---------- */
  try{
    if(typeof v46EndEvent === 'function'){
      var __m40EndEvent = v46EndEvent;
      v46EndEvent = function(success, reason){
        var s0 = (typeof v46State === 'function') ? v46State() : null;
        var ev0 = s0 && s0.event;
        var wasRewarded = !!(ev0 && ev0.rewarded);
        var res = __m40EndEvent.apply(this, arguments);
        try{
          // 成功/失败都直接进统一队列：v46Toast 的“事件完成…”会被 muse37 旧来源过滤，
          // 这里以 muse38 补全后的 eventToast 文案为准（含奖励明细），保证事件播报不丢。
          var s = (typeof v46State === 'function') ? v46State() : null;
          var ft = s && s.eventToast;
          if(ft && ft.text){
            var line = String(ft.text || '') + (ft.reward ? (' · ' + ft.reward) : '');
            pushHint(line, { color: ft.color || (success ? '#22C55E' : '#EF4444'), priority:2, dur:1.2, key:'evtEnd:' + String(ft.text) + '|' + String(ft.reward || '') });
          }
        }catch(e){}
        return res;
      };
    }
  }catch(e){}

  /* ---------- 5) 最外层 drawAll：选卡屏底部 HUD + 顶层中央横幅 ---------- */
  try{
    if(typeof drawAll === 'function'){
      var __m40DrawAll = drawAll;
      drawAll = function(){
        try{ pumpTutorial(); }catch(e){}
        var r = __m40DrawAll.apply(this, arguments);
        // 选卡屏底部武器栏 + 被动第二排（每项带 x/2）
        try{
          if(typeof MODE !== 'undefined' && MODE === 'levelup' && window.__muse38 && typeof window.__muse38.drawLevelUpHud === 'function'){
            window.__muse38.drawLevelUpHud();
          }
        }catch(e){}
        // 顶层重绘中央横幅：保证在所有 overlay（小地图箭头/任务卡/事件卡）之后，同一时刻最多 1 条
        try{
          if(typeof MODE !== 'undefined' && MODE === 'playing' && window.__muse37 && typeof window.__muse37.drawBanner === 'function'){
            window.__muse37.drawBanner();
          }
        }catch(e){}
        return r;
      };
    }
  }catch(e){}

  try{
    window.__muse40 = {
      version: ver,
      err: function(){ return window.__muse40Err || ''; },
      state: function(){
        return { moveQueued:M40.moveQueued, tutSeen:Object.keys(M40.seenTut), legacyPriorityOff:(typeof drawPriorityMessage === 'function' && String(drawPriorityMessage).indexOf('__m40LegacyPriority') < 0), topBanner:!!window.__muse40TopBanner };
      }
    };
  }catch(e){}
})();