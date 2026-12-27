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
  function uniGoalSnapshot(){
    try{ if(typeof v4634NextGoal === 'function'){ var g = v4634NextGoal(); if(g) return { text:String(g.text || ''), cur:num(g.cur, 0), need:Math.max(1, num(g.need, 1)) }; } }catch(e){}
    return null;
  }
  function uniOnRunStart(g){
    try{
      if(!g || !g.player) return;
      g._m37RunStart = { goal:uniGoalSnapshot(), gold:num(PROF && PROF.gold, 0), at:nowMs() };
      g._m37UniModel = null; g._m37UniSig = '';
      UNI.model = null; UNI.active = false;
    }catch(e){}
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
      var nm = uniWeaponLabel(w.id);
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
      if(before && before.text === after.text){
        var delta = Math.max(0, after.cur - before.cur);
        m.goalLines.push('当前目标：' + after.text);
        m.goalLines.push(delta > 0
          ? ('本局贡献：' + uniFmtNum(delta) + ' / ' + uniFmtNum(after.need) + '（当前 ' + uniFmtNum(after.cur) + '/' + uniFmtNum(after.need) + '）' + (gap > 0 ? (' · 还差 ' + uniFmtNum(gap)) : ' · 已达成'))
          : ('本局未推进（当前 ' + uniFmtNum(after.cur) + '/' + uniFmtNum(after.need) + '）' + (gap > 0 ? (' · 还差 ' + uniFmtNum(gap)) : ' · 已达成')));
      } else if(before && before.text && before.text !== after.text){
        m.goalLines.push('已完成目标：' + before.text);
        m.goalLines.push('下一目标：' + after.text + ' · 当前 ' + uniFmtNum(after.cur) + '/' + uniFmtNum(after.need) + (gap > 0 ? (' · 还差 ' + uniFmtNum(gap)) : ' · 已达成'));
      } else {
        m.goalLines.push('当前目标：' + after.text);
        m.goalLines.push('当前进度 ' + uniFmtNum(after.cur) + '/' + uniFmtNum(after.need) + (gap > 0 ? (' · 还差 ' + uniFmtNum(gap)) : ' · 已达成'));
      }
    } else {
      m.goalLines.push('长期目标数据暂不可用');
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
      reasonLabel:'死因', reasonText:'', buildRows:[], evo:null, dmg:[], goalLines:[], rewardLines:[], extraLines:[]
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
      m.modeName = (md && md.name ? String(md.name) : '正常上班') + (G && G.isDaily ? ' · 每日挑战' : '');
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
            bparts.push('各场奖励合计 G' + uniFmtNum(tr.stageGold) + ' + 整链额外奖励 G' + uniFmtNum(tr.extra.gold) + ' = 到账 G' + uniFmtNum(credV));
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
          m.reasonText = tr2 ? ('三位 BOSS 全部击破！三场共用时 ' + fmtTime(tr2.totalTimeSec) + '，总奖励见下方明细。') : '三位 BOSS 全部击破！';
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

  function uniPointer(e){
    // 统一结算激活时独占点击：只响应三按钮，其余点击一律吞掉，避免穿透旧结算/广告热区
    e.__muse34Handled = true; e.__v4635Handled = true;
    try{ e.preventDefault(); }catch(_){}
    try{ e.stopImmediatePropagation(); }catch(_){}
    try{ e.stopPropagation(); }catch(_){}
    var p = null; try{ p = canvasPos(e); }catch(_){}
    if(!p) return true;
    var bs = UNI.buttons || [];
    for(var i = 0; i < bs.length; i++){
      if(hit(bs[i], p.x, p.y)){ uniAction(bs[i].id); break; }
    }
    return true;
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