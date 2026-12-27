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
    var pLabel = fitText('进入第 ' + (idx + 2) + ' 位 · ' + uniSafeText(ov.nextName, 'BOSS') + ' →', bwB - 12, bFs, 900);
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
    V45_UI.overlay.subtitle = '进入第 ' + (nextIdx + 1) + ' 位 BOSS「' + rushBossName(run.bosses[nextIdx]) + '」前，选择 1 项路线补给（仅本次连战生效）';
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
      lines.push('各场奖励合计：金币 +' + uniFmtNum(sumGold) + ' · 熟练度 +' + uniFmtNum(sumMastery) + ' · 皮肤碎片 +' + uniFmtNum(sumShards) + '（已逐场入账）');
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