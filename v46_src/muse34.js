/* ============================================================
 * V4.6.34 · Muse 第二轮完整反馈落地
 * 7 项核查缺口 + 新问题 + P0/P1/P2 留存优化
 * ============================================================ */
(function(){
  var V4634 = { version: '4.6.34' };
  var v4634MoreOpen = false;
  var v4634MoreRects = [];
  var v4634DailyShareRect = null;
  var v4634V45PendingRect = null;
  var v4634ModeQuickRects = [];
  var v4634SwapToggles = 0;

  function v4634PerfNow(){
    try{ return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }catch(e){ return Date.now(); }
  }
  function v4634Now(){
    try{
      if(!G) return 0;
      if(G.v45){
        var v = G.v45;
        var e = Number(v.elapsed);
        if(!isFinite(e)) e = Number(v.dungeon && v.dungeon.elapsed);
        if(!isFinite(e)) e = Number(v.t);
        return e || 0;
      }
      return Number(G.t) || 0;
    }catch(e){ return 0; }
  }
  function v4634Zero(){ return { x:0, y:0, w:0, h:0 }; }
  function v4634V46State(){
    try{ return (typeof v46State === 'function') ? v46State() : (G && G.v46); }catch(e){ return G && G.v46; }
  }
  function v4634CharName(id){
    try{ return charDef(id).name; }catch(e){ return id || '打工人'; }
  }
  function v4634WeaponName(id){
    try{ if(typeof v4616WeaponDisplayName === 'function') return v4616WeaponDisplayName(id); }catch(e){}
    try{ if(typeof WEAPONS !== 'undefined' && WEAPONS[id]) return WEAPONS[id].name; }catch(e){}
    return id || '主武器';
  }
  function v4634PassiveName(id){
    try{ if(typeof v4616PassiveDisplayName === 'function') return v4616PassiveDisplayName(id); }catch(e){}
    try{ if(typeof PASSIVES !== 'undefined'){ for(var i=0;i<PASSIVES.length;i++){ if(PASSIVES[i].id===id) return PASSIVES[i].name; } } }catch(e){}
    return id || '对应被动';
  }
  function v4634ToastMenu(txt, color){
    try{ if(typeof showMenuToast === 'function') showMenuToast(txt, color || (typeof UI !== 'undefined' ? UI.GOLD : '#FFD23F')); else if(typeof v42Toast === 'function') v42Toast(txt, 2600); }catch(e){}
  }
  function v4634ToastRun(txt, color){
    try{ if(typeof v46Toast === 'function') v46Toast(txt, color || '#FFD23F'); }catch(e){}
  }

  /* ============ 1. 自动弹卡真开关（统一 setter） ============ */
  function v4634SetAutoCard(v){
    try{ prefs1.autoCard33 = !!v; }catch(e){}
    try{ localStorage.setItem('abs_opts18', JSON.stringify(prefs1)); }catch(e){}
    try{
      if(prefs1.autoCard33){
        if(G && G.player && G.pendingLv > 0){
          if(MODE === 'playing'){
            if(typeof window.v4615OpenPending === 'function') window.v4615OpenPending();
            else if(typeof openLevelUp === 'function') openLevelUp();
          } else if(MODE === 'paused'){
            G._v4634AutoOpenPending = true;
          }
        }
      } else if(G){
        G._v4634AutoOpenPending = false;
      }
    }catch(e){}
    return !!(prefs1 && prefs1.autoCard33);
  }
  window.__muse34SetAutoCard = v4634SetAutoCard;

  /* 统一延迟判断：任何模式、任何阶段，只要关闭自动弹卡就进入待选胶囊；开启就立即暂停三选一 */
  window.v4614DeferLevelUp = function(){
    try{
      if(typeof G !== 'undefined' && G && G.player && G.pendingLv > 0) return prefs1.autoCard33 === false;
    }catch(e){}
    return false;
  };

  /* v45 也允许手动待选胶囊打开强化卡（原实现只放开经典模式） */
  if(typeof window.v4615OpenPending === 'function'){
    var __muse34OrigOpenPending = window.v4615OpenPending;
    window.v4615OpenPending = function(){
      try{
        if(typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && G && G.v45 && G.player && G.pendingLv > 0){
          var s = (typeof v4613StateOrNull === 'function') ? v4613StateOrNull() : null;
          if(s && (s.modal || s.paused)) return false;
          if(typeof openLevelUp === 'function'){
            G._v4615PendingOpens = (G._v4615PendingOpens || 0) + 1;
            openLevelUp();
            return true;
          }
        }
      }catch(e){}
      return __muse34OrigOpenPending.apply(this, arguments);
    };
  }

  /* ============ 2. V4.5 暂停页开关 + 撤离阶段奖励 ============ */
  function v4634V45PartialReward(){
    try{
      if(!(G && G.v45 && !G._v4634StagePaid)) return null;
      var el = v4634Now();
      var gain = Math.min(6, Math.floor(el / 30));
      var gold = Math.floor(el / 60) * 4;
      if(gain <= 0 && gold <= 0) return null;
      var vp = v45Profile();
      vp.mastery = (vp.mastery || 0) + gain;
      PROF.gold = (PROF.gold || 0) + gold;
      G._v4634StagePaid = true;
      try{ saveProf(); }catch(e){}
      return { mastery: gain, gold: gold, elapsed: el };
    }catch(e){ return null; }
  }
  if(typeof v45PauseAction === 'function'){
    var __muse34OrigV45PauseAction = v45PauseAction;
    v45PauseAction = function(id){
      try{
        if(id === 'autocard'){
          v4634SetAutoCard(prefs1.autoCard33 === false);
          try{ sfx('pick'); }catch(e){}
          return;
        }
        if(id === 'sound'){
          muted = !muted;
          try{ PROF.muted = muted; }catch(e){}
          try{ saveProf(); }catch(e){}
          try{ sfx('pick'); }catch(e){}
          return;
        }
      }catch(e){}
      var partial = null;
      if(id === 'exit') partial = v4634V45PartialReward();
      var r = __muse34OrigV45PauseAction.apply(this, arguments);
      if(id === 'exit' && partial){
        var msg = '已保留阶段奖励：熟练度 +' + partial.mastery + ' · 金币 +' + partial.gold + '（撤离也能带走，随时可继续挑战）';
        try{ if(typeof v45Toast === 'function') v45Toast(msg, '#FFD23F'); }catch(e){}
        try{ v4634ToastMenu(msg, '#FFD23F'); }catch(e){}
      }
      return r;
    };
  }

  /* ============ 3. V4.5 结算：同构筑重开 / 换流派重开 ============ */
  if(typeof v45ResultAction === 'function'){
    var __muse34OrigV45ResultAction = v45ResultAction;
    var v4634WeaponOrder = ['slipper', 'horn', 'keyboard', 'bomb', 'stapler', 'coffee'];
    v45ResultAction = function(id){
      id = String(id || '');
      if(id === 'same_build') id = 'replay';
      else if(id === 'swap_build'){
        try{
          v4634SwapToggles++;
          var all = [];
          try{ all = (typeof allChars === 'function') ? allChars() : []; }catch(e){ all = []; }
          var unlocked = all.filter(function(c){
            try{ return charUnlocked(c); }catch(e){ return c && c.id === 'worker'; }
          }).map(function(c){ return c.id; });
          if(unlocked.length > 1){
            var cur = unlocked.indexOf(PROF.char || 'worker');
            PROF.char = unlocked[(cur + 1 + unlocked.length) % unlocked.length];
          }
          var wi = v4634WeaponOrder.indexOf(PROF.manual20);
          var nextW = v4634WeaponOrder[(wi + 1 + v4634WeaponOrder.length) % v4634WeaponOrder.length];
          PROF.manual20 = nextW;
          window.__v4634V45SwapWeapon = nextW; /* V45 剧情关由 v45GiveBaseWeapons 强制换初始武器 */
          try{ saveProf(); }catch(e){}
        }catch(e){}
        id = 'replay';
      }
      return __muse34OrigV45ResultAction.call(this, id);
    };
  }
  if(typeof v45GiveBaseWeapons === 'function'){
    var __muse34OrigGiveBase = v45GiveBaseWeapons;
    v45GiveBaseWeapons = function(p, weaponLevel){
      var r = __muse34OrigGiveBase.apply(this, arguments);
      try{
        var sw = window.__v4634V45SwapWeapon;
        if(sw && typeof WEAPONS !== 'undefined' && WEAPONS[sw] && p && Array.isArray(p.weapons) && p.weapons.length){
          p.weapons[0].id = sw;
          if(p.weapons[1] && p.weapons[1].id === sw) p.weapons[1].id = (sw === 'keyboard' ? 'slipper' : 'keyboard');
          try{ G.usedWeapons = p.weapons.map(function(w){ return w.id; }); }catch(e){}
          window.__v4634V45SwapWeapon = null;
        }
      }catch(e){}
      return r;
    };
  }

  /* ============ 4. 大额预警 / 结算复盘 / 货币 ============ */
  function v4634PassiveLv(p, id){
    try{
      if(!p) return 0;
      if(Array.isArray(p.passives)){
        for(var i=0;i<p.passives.length;i++){
          var x = p.passives[i];
          var xid = (typeof x === 'string') ? x : (x && (x.id || x.key));
          if(xid === id) return typeof x === 'object' ? Number(x.count || x.lvl || x.stacks || 1) || 1 : 1;
        }
        return 0;
      }
      if(p.passives && typeof p.passives === 'object'){
        var val = p.passives[id];
        return Number(val) || 0;
      }
    }catch(e){}
    return 0;
  }
  function v4634EvoInfo(rv){
    var p = (G && G.player) || {};
    var main = null;
    try{
      if(rv && rv.mainId) main = { id: rv.mainId, lvl: rv.weaponLevel || 1, evolved: !!rv.evolved };
    }catch(e){}
    if(!main){
      var weapons = Array.isArray(p.weapons) ? p.weapons.slice() : [];
      if(!weapons.length && G && Array.isArray(G.usedWeapons)){
        weapons = G.usedWeapons.map(function(id){ return { id:id, lvl:1, evolved:false }; });
      }
      weapons.sort(function(a, b){ return (b.lvl || 1) - (a.lvl || 1); });
      main = weapons[0] || null;
    }
    var out = { weaponId:'', weaponName:'主武器', evolved:false, weaponLv:0, maxLv:6, passiveId:'', passiveName:'对应被动', passiveLv:0, needPassive:(typeof BALANCE !== 'undefined' && BALANCE.evoPassiveLv) || 2, wGap:6, pGap:2, ratio:0, short:'', text:'' };
    if(!main){
      out.text = '未记录主武器 · 下次优先主武器 Lv6 + 被动 Lv2';
      out.short = '主武器 Lv?/6 + 被动 ?/2';
      out.wGap = 6; out.pGap = 2;
      return out;
    }
    var wid = main.id || '';
    var wdef = (typeof WEAPONS !== 'undefined' && WEAPONS[wid]) || {};
    var evo = (typeof EVO !== 'undefined' && EVO[wid]) || null;
    var maxLv = (evo && evo.evolvedMaxLv) || wdef.maxLvl || 6;
    var lv = Number(main.lvl || rv.weaponLevel || 1) || 1;
    var evolved = !!(main.evolved || (rv && rv.evolvedMain));
    var needId = evo ? evo.need : '';
    var needName = evo ? (evo.needTxt || v4634PassiveName(needId)) : '对应被动';
    var pLv = needId ? v4634PassiveLv(p, needId) : 0;
    var needP = out.needPassive;
    out.weaponId = wid;
    out.weaponName = v4634WeaponName(wid);
    out.evolved = evolved;
    out.weaponLv = lv;
    out.maxLv = maxLv;
    out.passiveId = needId;
    out.passiveName = needName;
    out.passiveLv = pLv;
    out.wGap = evolved ? 0 : Math.max(0, maxLv - lv);
    out.pGap = evolved ? 0 : Math.max(0, needP - pLv);
    out.ratio = evolved ? 1 : Math.max(0, Math.min(1, (Math.min(lv, maxLv) / Math.max(1, maxLv)) * 0.66 + (Math.min(pLv, needP) / Math.max(1, needP)) * 0.34));
    if(evolved){
      out.short = '已进化「' + ((evo && evo.name) || '终极形态') + '」';
      out.text = '已进化「' + ((evo && evo.name) || '终极形态') + '」· ' + out.weaponName + ' 终极形态上限 ' + maxLv + ' 级';
    } else {
      out.short = out.weaponName + ' Lv' + lv + '/' + maxLv + ' + ' + needName + ' Lv' + pLv + '/' + needP + '（还差武器 ' + out.wGap + ' 级、被动 ' + out.pGap + ' 级）';
      out.text = out.weaponName + ' Lv' + lv + '/' + maxLv + ' + 「' + needName + '」Lv' + pLv + '/' + needP + ' → 进化为「' + ((evo && evo.name) || '终极形态') + '」，还差武器 ' + out.wGap + ' 级、被动 ' + out.pGap + ' 级';
    }
    return out;
  }
  function v4634NextShop(){
    try{
      var list = (typeof SHOP !== 'undefined' && Array.isArray(SHOP)) ? SHOP : [];
      var best = null;
      for(var i=0;i<list.length;i++){
        var s = list[i];
        var lv = (PROF.shop && PROF.shop[s.id]) || 0;
        if(lv >= s.max) continue;
        var cost = Number(s.cost(lv)) || 0;
        if(!best || cost < best.cost) best = { id:s.id, name:s.name, cost:cost, lv:lv, max:s.max };
      }
      return best;
    }catch(e){ return null; }
  }
  function v4634CurrencyText(rv){
    var g = Number(PROF.gold) || 0;
    var ns = v4634NextShop();
    var s = ns ? ('G' + g + ' → 商店永久强化/皮肤 · 下一项「' + ns.name + '」G' + ns.cost + (g >= ns.cost ? '（已够）' : '（还差 G' + (ns.cost - g) + '）'))
              : ('G' + g + ' → 商店永久强化已满级，可用于皮肤');
    var isV45 = false;
    try{ isV45 = !!(G && G.v45) || (rv && ['story','hidden','rush','dungeon'].indexOf(rv.kind) >= 0); }catch(e){}
    if(isV45){
      var vp = null;
      try{ vp = v45Profile(); }catch(e){}
      if(vp){
        s += ' · 熟练度' + (vp.mastery || 0) + '→武器熟练 · 皮肤碎片' + (vp.skinShards || 0) + '→皮肤 · 剧情碎片' + (vp.storyFrags || 0) + '→隐藏剧情';
      }
    }
    return s;
  }
  function v4634DeathTip(rv){
    var fr = String((rv && rv.failReason) || '');
    var tip = '';
    if(rv && rv.win) tip = '已通关：同构筑可刷更高分，换流派可尝新角色/初始武器；BOSS 红圈先出圈再输出';
    else if(/查岗|点名/.test(fr)) tip = '下次：查岗红圈提前 1.75 秒出现，看到「!」就出圈；带移速/居家办公';
    else if(/精英|主管|监工/.test(fr)) tip = '下次：精英先拉开距离，主武器 Lv6 + 被动 Lv2 进化后再打；商店补生命/移速';
    else if(/BOSS|周一|汇报|主管|经理|王/.test(fr)) tip = '下次：BOSS 红圈先出圈保命，留复活/免死；主武器先 Lv6 满级 + 被动 Lv2';
    else if(rv && rv.tSec && (rv.dmgTaken || 0) / Math.max(1, rv.tSec) > 0.85) tip = '下次：承伤偏高，优先移速/护盾/回血，别贴怪堆';
    else tip = '下次：主武器先升 Lv6 + 对应被动 Lv2 进化；红圈预警先走位';
    return ((rv && rv.failReason) ? ('死因：' + rv.failReason + ' → ') : '') + tip;
  }
  function v4634EventSummary(){
    var log = [];
    try{
      var s = v4634V46State();
      if(s && Array.isArray(s.v4634EventLog)) log = s.v4634EventLog;
      else if(G && Array.isArray(G._v4634EventLog)) log = G._v4634EventLog;
    }catch(e){}
    if(!log.length) return '本局未触发（首局 90 秒内必出锦鲤/需求变更/甩锅之一）';
    return log.slice(-3).map(function(e){
      var mark = e.ok === true ? '✓' : (e.ok === false ? '✗' : '…');
      var rw = (e.ok && e.reward) ? ('(' + String(e.reward).replace(/ · /g, '/') + ')') : '';
      return e.name + mark + rw;
    }).join(' · ');
  }
  if(typeof v4616BuildRunReview === 'function'){
    var __muse34OrigBuildReview = v4616BuildRunReview;
    v4616BuildRunReview = function(res){
      var rv = __muse34OrigBuildReview.apply(this, arguments) || {};
      try{
        rv.evo = v4634EvoInfo(rv);
        rv.deathTip = v4634DeathTip(rv);
        rv.currencyText = v4634CurrencyText(rv);
        rv.eventSummary = v4634EventSummary();
        rv.statsLine = '最高伤害：' + (rv.topDamageName || '—') + ' ' + (rv.topDamagePct || 0) + '% · BOSS：' + (rv.bossResult || '未遭遇') + ' · 承伤 ' + Math.round(rv.dmgTaken || 0) + ' · 存活 ' + fmtTime(rv.tSec || 0);
      }catch(e){}
      return rv;
    };
  }
  function v4634DrawReviewCard(x, y, w, rv){
    rv = rv || {};
    var h = 118, evo = rv.evo || {};
    ctx.save();
    ctx.fillStyle = 'rgba(18,14,40,0.94)';
    ctx.strokeStyle = 'rgba(139,108,255,0.65)';
    ctx.lineWidth = 1.4;
    rr(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var lx = x + 12, maxW = w - 24;
    function row(txt, yy, col, size, weight){
      ctx.fillStyle = col;
      ctx.font = (weight || 700) + ' ' + (size || 10) + 'px ' + FONT;
      ctx.fillText(String(txt || ''), lx, yy, maxW);
    }
    ctx.fillStyle = '#C4B5FD'; ctx.font = '900 11.2px ' + FONT;
    ctx.fillText('本局复盘 · 死因对策 / 进化进度 / 货币去向', lx, y + 11, maxW);
    row(rv.deathTip || '下次：主武器 Lv6 + 被动 Lv2 进化，红圈先走位', y + 27, rv.win ? '#FFE27A' : '#FFB3BC', 10.2, 800);
    row('进化：' + (evo.text || '主武器 Lv?/6 + 被动 ?/2'), y + 42, '#D8C9FF', 9.8, 800);
    // 进化进度条
    var bx = lx, by = y + 49.5, bw = maxW, bh = 4.5;
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(bx, by, bw, bh, 2); ctx.fill();
    var fw = Math.max(0, Math.min(1, evo.ratio || 0)) * bw;
    if(fw > 0){ ctx.fillStyle = evo.evolved ? '#34D399' : '#A78BFA'; rr(bx, by, Math.max(2, fw), bh, 2); ctx.fill(); }
    row('货币：' + (rv.currencyText || ('G' + (PROF.gold || 0) + ' → 商店强化/皮肤')), y + 62, '#9FE3D8', 9.5, 700);
    row('事件：' + (rv.eventSummary || ''), y + 76.5, '#FCD34D', 9.4, 700);
    row('建议：' + (rv.recommend || '升级先点主武器，红圈先躲'), y + 91, '#FFE8A3', 9.4, 700);
    row(rv.statsLine || '', y + 106, '#C4B5FD', 9.2, 700);
    ctx.restore();
  }
  v4616DrawReviewCard = v4634DrawReviewCard;

  /* ============ 5. 随机事件保底 + 横幅 + 结算记录 ============ */
  var v4634NewEventIds = ['koi_wish', 'req_change', 'blame'];
  function v4634RewardText(def, extra){
    var rw = (def && def.reward) || {};
    var parts = [];
    var g = (rw.gold || 0) + ((extra && extra.bonusGold) || 0);
    if(g) parts.push('G+' + g);
    if(rw.heal){ var p = (G && G.player) || {}; var hv = Math.round((p.maxHp || 100) * rw.heal); if(hv) parts.push('回血+' + hv); }
    if(rw.xp) parts.push('经验+' + rw.xp);
    if(rw.item) parts.push('随机道具');
    return parts.join(' · ') || '完成奖励';
  }
  function v4634LogEventStart(s, def, p){
    if(!s || !def) return;
    if(!Array.isArray(s.v4634EventLog)) s.v4634EventLog = [];
    s.v4634EventLog.push({ id:def.id, name:def.name, ok:null, reason:'', reward:'', t:(G && G.t) || 0 });
    if(s.v4634EventLog.length > 8) s.v4634EventLog = s.v4634EventLog.slice(-8);
    if(G) G._v4634EventLog = s.v4634EventLog;
    var rw = v4634RewardText(def);
    var desc = String(def.desc || '');
    if(desc.length > 30) desc = desc.slice(0, 30) + '…';
    if(G) G._v4634EvtBanner = { name:def.name, glyph:def.glyph || '事', color:def.color || '#FFD23F', desc:desc, reward:rw, until:(G.t || 0) + 3.9 };
    if(typeof v46Toast === 'function') v46Toast('随机事件 · ' + def.name + ' · 奖励 ' + rw, def.color || '#FFD23F');
  }
  if(typeof v46StartEvent === 'function'){
    var __muse34OrigStartEvent = v46StartEvent;
    v46StartEvent = function(id){
      var r = __muse34OrigStartEvent.apply(this, arguments);
      try{
        if(r){
          var s = v4634V46State();
          var ev = s && s.event;
          if(ev && ev.id === id){
            if(!ev.def) ev.def = V46_EVENT_MAP[id];
            v4634LogEventStart(s, ev.def || { id:id, name:id, desc:'', color:'#FFD23F' });
          }
        }
      }catch(e){}
      return r;
    };
  }
  if(typeof v46StartNextEvent === 'function'){
    var __muse34OrigStartNextEvent = v46StartNextEvent;
    v46StartNextEvent = function(){
      try{
        var s = v4634V46State();
        if(s && !s.event){
          if(!s.v4634Story) s.v4634Story = { started:0, seen:{} };
          var st = s.v4634Story;
          var forced = null;
          if((G && G.t || 0) >= 0){
            if(st.started < 3) forced = v4634NewEventIds[st.started];
            else if((G && G.t || 0) >= 72){
              for(var i=0;i<v4634NewEventIds.length;i++){ if(!st.seen[v4634NewEventIds[i]]){ forced = v4634NewEventIds[i]; break; } }
            }
          }
          if(forced && typeof V46_EVENT_MAP !== 'undefined' && V46_EVENT_MAP[forced]){
            st.started++;
            st.seen[forced] = true;
            s.lastEventId = forced;
            return v46StartEvent(forced);
          }
        }
      }catch(e){}
      var r = __muse34OrigStartNextEvent.apply(this, arguments);
      try{
        var s2 = v4634V46State();
        if(r && s2){
          if(!s2.v4634Story) s2.v4634Story = { started:0, seen:{} };
          s2.v4634Story.started++;
          if(s2.event && s2.event.id) s2.v4634Story.seen[s2.event.id] = true;
        }
      }catch(e){}
      return r;
    };
  }
  if(typeof v46GrantEventReward === 'function'){
    var __muse34OrigGrantEventReward = v46GrantEventReward;
    v46GrantEventReward = function(def, extra){
      var r = __muse34OrigGrantEventReward.apply(this, arguments);
      try{
        var s = v4634V46State();
        var txt = v4634RewardText(def, extra);
        if(s && s.event) s.event.v4634RewardText = txt;
        if(G) G._v4634LastEventReward = txt;
      }catch(e){}
      return r;
    };
  }
  if(typeof v46EndEvent === 'function'){
    var __muse34OrigEndEvent = v46EndEvent;
    v46EndEvent = function(success, reason){
      var s = v4634V46State();
      var ev = s && s.event;
      var def = ev && ev.def;
      var rewardTxt = '';
      try{
        rewardTxt = (ev && ev.v4634RewardText) || (success && def ? v4634RewardText(def) : '');
        if(ev){
          if(!Array.isArray(s.v4634EventLog)) s.v4634EventLog = [];
          var log = s.v4634EventLog;
          for(var i=log.length-1;i>=0;i--){
            if(log[i].id === ev.id && log[i].ok === null){
              log[i].ok = !!success; log[i].reason = reason || ''; log[i].reward = success ? rewardTxt : '';
              break;
            }
          }
          if(G) G._v4634EventLog = log;
        }
      }catch(e){}
      var r = __muse34OrigEndEvent.apply(this, arguments);
      try{
        if(success && def && G){
          G._v4634EvtResult = { name:def.name, color:def.color || '#22C55E', reward:rewardTxt || v4634RewardText(def), until:(G.t || 0) + 3.4 };
        }
      }catch(e){}
      return r;
    };
  }

  /* ============ 6. 保护时长双保险（按游戏时钟，暂停不消耗） ============ */
  if(typeof confirmRevive === 'function'){
    var __muse34OrigConfirmRevive = confirmRevive;
    confirmRevive = function(){
      var r = __muse34OrigConfirmRevive.apply(this, arguments);
      try{
        if(G && G.player){
          var now = v4634Now();
          G.v4634ReviveUntil = now + 3.0;
          G.player.inv = Math.max(G.player.inv || 0, 3.0);
        }
      }catch(e){}
      return r;
    };
  }
  if(typeof v45RushScaleBoss === 'function'){
    var __muse34OrigRushScaleBoss = v45RushScaleBoss;
    v45RushScaleBoss = function(v, idx){
      var r = __muse34OrigRushScaleBoss.apply(this, arguments);
      try{
        if(v && (v.mode === 'rush' || v.rush) && v.bossV45){
          var now = v4634Now();
          G.v4634RushUntil = now + 3.2;
          if(G.player) G.player.inv = Math.max(G.player.inv || 0, 3.2);
        }
      }catch(e){}
      return r;
    };
  }
  function v4634SyncProtection(){
    try{
      if(!G || !G.player) return;
      if(typeof MODE === 'undefined' || MODE !== 'playing') return;
      var now = v4634Now();
      if(G.v4634RushUntil != null){
        var rr = Math.max(0, G.v4634RushUntil - now);
        var v = G.v45;
        if(v && v.bossV45) v.bossV45.freeze = Math.max(Number(v.bossV45.freeze) || 0, rr);
        if(rr > 0) G.player.inv = Math.max(G.player.inv || 0, rr);
        G.v4633RushGraceT = rr;
        if(rr <= 0){ G.v4634RushUntil = null; G.v4633RushGraceT = 0; }
      }
      if(G.v4634ReviveUntil != null){
        var rem = Math.max(0, G.v4634ReviveUntil - now);
        if(rem > 0) G.player.inv = Math.max(G.player.inv || 0, rem);
        G.v4633ReviveT = rem;
        if(rem <= 0){ G.v4634ReviveUntil = null; G.v4633ReviveT = 0; }
      }
      if(G.v4634ResumeUntil != null){
        var r3 = Math.max(0, G.v4634ResumeUntil - now);
        if(r3 > 0) G.player.inv = Math.max(G.player.inv || 0, r3);
        G.v4633ResumeT = r3;
        if(r3 <= 0){ G.v4634ResumeUntil = null; G.v4633ResumeT = 0; }
      }
    }catch(e){}
  }
  window.__muse34DrawStatusBadges = function(){
    try{
      if(typeof G === 'undefined' || !G || !G.player || typeof MODE === 'undefined' || MODE !== 'playing') return;
      var now = v4634Now(), items = [];
      if(G.v4634RushUntil != null){
        var a = Math.max(0, G.v4634RushUntil - now);
        if(a > 0) items.push({ t:'BOSS 站位缓冲 ' + a.toFixed(1) + 's · 玩家无敌 · 找位躲弹幕', c:'#FFD23F' });
      }
      if(G.v4634ReviveUntil != null){
        var b = Math.max(0, G.v4634ReviveUntil - now);
        if(b > 0) items.push({ t:'复活保护 ' + b.toFixed(1) + 's · 全程无敌', c:'#B69CFF' });
      }
      if(G.v4634ResumeUntil != null){
        var c = Math.max(0, G.v4634ResumeUntil - now);
        if(c > 0) items.push({ t:'恢复保护 ' + c.toFixed(1) + 's · 无敌', c:'#70EAD1' });
      }
      if(!items.length) return;
      var y = Math.max(108, Math.min(220, H * 0.285));
      for(var i=0;i<items.length;i++){
        var it = items[i];
        ctx.save();
        ctx.font = '900 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var w = Math.min(W - 20, Math.max(230, ctx.measureText(it.t).width + 38));
        var x = W / 2 - w / 2, h = 36;
        ctx.shadowColor = it.c; ctx.shadowBlur = 14;
        ctx.fillStyle = 'rgba(10,9,24,0.94)'; rr(x, y, w, h, 18); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = it.c; ctx.lineWidth = 2.6; rr(x, y, w, h, 18); ctx.stroke();
        ctx.fillStyle = it.c; ctx.fillText(it.t, W / 2, y + h / 2 + 1, w - 16);
        ctx.restore();
        y += 42;
      }
    }catch(e){}
  };

  /* ============ 7. 首局 60 秒保护 + 首次红圈教学 + 活过 90 秒小目标 + 每日限定祝福 ============ */
  window.__muse34IdleGuard = function(){
    try{
      if(G && G.player && G.v46 && G.v46.isNewbieRun && !G.v45 && (Number(G.t) || 0) <= 60){
        var now = Number(G.t) || 0;
        G._v4634IdleProtected = (G._v4634IdleProtected || 0) + 1;
        if(!(G._v4634IdleToastAt && now - G._v4634IdleToastAt < 2.4)){
          G._v4634IdleToastAt = now;
          v4634ToastRun('查岗预警：首局前 60 秒只提醒不扣血，继续移动就安全', '#FFD23F');
        }
        G._v4634TutTip = { text:'查岗预警（首局保护）：继续移动就安全 · 60 秒内不扣血', until:now + 2.2 };
        return true;
      }
    }catch(e){}
    return false;
  };
  if(typeof loseHealth === 'function'){
    var __muse34OrigLoseHealth = loseHealth;
    loseHealth = function(amount, src){
      try{
        if(G && G.player && G.v46 && G.v46.isNewbieRun && !G.v45 && (Number(G.t) || 0) <= 60 && String(src || '').indexOf('查岗') >= 0) return;
      }catch(e){}
      return __muse34OrigLoseHealth.apply(this, arguments);
    };
  }
  function v4634OnRunStart(){
    try{
      if(!G || !G.player) return;
      G.v4634NewbieRun = !!(G.v46 && G.v46.isNewbieRun && !G.v45);
      G._v4634LastUpdateAt = v4634PerfNow();
      if(!G.v45 && G.v46){
        var s = v4634V46State();
        if(s){ s.v4634Story = { started:0, seen:{} }; s.v4634EventLog = []; G._v4634EventLog = s.v4634EventLog; }
        var today = '';
        try{ today = todayStr(); }catch(e){ today = new Date().toISOString().slice(0, 10); }
        if(PROF.v4634DailyWishDate !== today){
          PROF.v4634DailyWishDate = today;
          G.v4634DailyWish = true;
          G.player.dmgMul = (G.player.dmgMul || 1) * 1.1;
          try{ saveProf(); }catch(e){}
          v4634ToastRun('今日限定祝福「锦鲤附体」：本局伤害 +10%（每日首局）', '#FFD23F');
        }
      }
    }catch(e){}
  }
  if(typeof startGame === 'function'){
    var __muse34OrigStartGame = startGame;
    startGame = function(){
      var r = __muse34OrigStartGame.apply(this, arguments);
      try{ v4634OnRunStart(); }catch(e){}
      return r;
    };
  }

  /* ============ 8. updateGame：保护同步 / 恢复保护 / 自动弹卡 / 首局目标 / 事件保底 ============ */
  if(typeof updateGame === 'function'){
    var __muse34OrigUpdateGame = updateGame;
    updateGame = function(dt){
      var nowMs = v4634PerfNow();
      var playingNow = false;
      try{ playingNow = (typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && !!G && !!G.player); }catch(e){}
      if(playingNow && G._v4634LastUpdateAt != null && (Number(G.t) || 0) > 0.5 && nowMs - G._v4634LastUpdateAt > 180){
        try{
          var n0 = v4634Now();
          G.v4634ResumeUntil = n0 + 1.2;
          G.player.inv = Math.max(G.player.inv || 0, 1.2);
          G._v4634ResumeTipUntil = n0 + 1.8;
        }catch(e){}
      }
      var r = __muse34OrigUpdateGame.apply(this, arguments);
      try{
        if(typeof G !== 'undefined' && G){
          G._v4634LastUpdateAt = nowMs;
          if(typeof MODE !== 'undefined' && MODE === 'playing' && G.player){
            v4634SyncProtection();
            if(G._v4634AutoOpenPending && prefs1.autoCard33 !== false && G.pendingLv > 0){
              G._v4634AutoOpenPending = false;
              var s0 = (typeof v4613StateOrNull === 'function') ? v4613StateOrNull() : null;
              if(!s0 || (!s0.modal && !s0.paused)){
                if(typeof window.v4615OpenPending === 'function') window.v4615OpenPending();
                else if(typeof openLevelUp === 'function') openLevelUp();
              }
            }
          }
          if(G.player){
            // 首局第一次红圈教学
            if(MODE === 'playing' && G.v4634NewbieRun && !G.v4634DangerTutDone && (Number(G.t) || 0) <= 90 && Array.isArray(G.hazards) && G.hazards.length){
              for(var i=0;i<G.hazards.length;i++){
                var h = G.hazards[i]; if(!h || h.dead || h.done) continue;
                var left = (h.dur || 0) - (h.t || 0); if(left <= 0.05) continue;
                if(h.kind === 'rollCall' || h.kind === 'report1' || h.kind === 'kpi_warn' || h.kind === 'req_change' || h.kind === 'system_crash' || h.bossRad || (h.dmg || 0) >= 8 || (h.r || 0) >= 50){
                  G.v4634DangerTutDone = true;
                  G._v4634TutDangerUntil = (Number(G.t) || 0) + 3.6;
                  break;
                }
              }
            }
            // 新事件保底：72 秒还没出过新事件就加速下一次事件
            if(!G.v45 && G.v46 && (Number(G.t) || 0) >= 72){
              var sv = v4634V46State();
              if(sv && !sv.event && !sv.modal && !(typeof v46ClassicRandomEventBlocked === 'function' && v46ClassicRandomEventBlocked())){
                var st = sv.v4634Story || { seen:{} };
                var unseen = v4634NewEventIds.filter(function(x){ return !st.seen[x]; });
                if(unseen.length && (sv.nextEventT == null || sv.nextEventT > (Number(G.t) || 0))) sv.nextEventT = Number(G.t) || 0;
              }
            }
            // 首局小目标：活过 90 秒（完成立刻发奖，直接入永久钱包；即使本帧刚好触发升级弹窗也要结算）
            if(G.v4634NewbieRun && !G.v4634FirstGoalDone && (Number(G.t) || 0) >= 90){
              G.v4634FirstGoalDone = true;
              PROF.gold = (PROF.gold || 0) + 80;
              try{ saveProf(); }catch(e){}
              G._v4634GoalBanner = { text:'首局小目标完成：活过 90 秒！奖励 G+80（已入账）', until:(Number(G.t) || 0) + 4.8 };
              v4634ToastRun('首局小目标完成：活过 90 秒！奖励 G+80', '#FFD23F');
              try{ if(typeof sfx === 'function') sfx('ach'); }catch(e){}
            }
          }
        }
      }catch(e){}
      return r;
    };
  }

  /* ============ 9. 大额伤害预警：屏幕层高亮圈 + 倒计时从一开始就显示 ============ */
  function v4634KindLabel(h){
    var k = h.kind || '';
    if(k === 'rollCall' || k === 'report1') return '查岗点名 · 快离开红圈';
    if(k === 'kpi_warn') return 'KPI 预警 · 快离开红圈';
    if(k === 'req_change') return '需求变更 · 离开橙圈';
    if(k === 'system_crash') return '系统崩溃 · 快离开红圈';
    if(k === 'meeting') return '开会预警 · 躲到办公设施后';
    if(h.eliteWarn) return '精英范围预警 · 快躲开';
    if(h.bossRad) return 'BOSS 大招 · 快离开红圈';
    return '大额伤害预警 · 倒计时结束前离开';
  }
  function v4634DrawDangerRingsScreen(){
    try{
      if(typeof G === 'undefined' || !G || !G.hazards || !G.hazards.length) return;
      if(typeof MODE === 'undefined' || !(MODE === 'playing' || MODE === 'levelup' || MODE === 'paused' || MODE === 'revive')) return;
      if(!G.cam) return;
      var t = v4634Now(), hz = G.hazards;
      for(var i=0;i<hz.length;i++){
        var h = hz[i]; if(!h || h.dead || h.done) continue;
        var left = (h.dur || 0) - (h.t || 0);
        if(left <= 0.02) continue;
        var big = !!(h.eliteWarn || h.bossRad || h.v4633Danger || h.kind === 'rollCall' || h.kind === 'report1' || h.kind === 'kpi_warn' || h.kind === 'req_change' || h.kind === 'system_crash' || h.kind === 'meeting' || (h.dmg || 0) >= 8 || (h.r || 0) >= 50);
        if(!big) continue;
        var sx = h.x - G.cam.x + W / 2, sy = h.y - G.cam.y + H / 2;
        var R = Math.max(46, (h.r || 70) + 12);
        if(sx < -R * 0.6 || sx > W + R * 0.6 || sy < -R * 0.6 || sy > H + R * 0.6) continue;
        var colHex = '#FF4D5E', rgb = '255,59,48';
        var kind = h.kind || '', hc = String(h.color || '').toUpperCase();
        if(kind === 'req_change' || hc === '#F59E0B' || hc === '#FF6B35' || hc === '#FF9F1C'){ colHex = '#FFA51F'; rgb = '245,158,11'; }
        if(kind === 'meeting' || hc === '#B388FF'){ colHex = '#C4A2FF'; rgb = '179,136,255'; }
        var pulse = 0.5 + 0.5 * Math.sin(t * 11 + i * 1.4);
        ctx.save();
        var rg = ctx.createRadialGradient(sx, sy, Math.max(4, R * 0.25), sx, sy, R + 14);
        rg.addColorStop(0, 'rgba(' + rgb + ',' + (0.18 + 0.08 * pulse).toFixed(3) + ')');
        rg.addColorStop(0.72, 'rgba(' + rgb + ',' + (0.24 + 0.10 * pulse).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sx, sy, R + 14, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + rgb + ',' + (0.24 + 0.10 * pulse).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = colHex; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 42;
        ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.2832); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(16, R - 8), 0, 6.2832); ctx.stroke();
        var total = Math.max(0.05, h.dur || 1), prog = Math.max(0, Math.min(1, left / total));
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(10, R - 15), -Math.PI / 2, -Math.PI / 2 + 6.2832 * prog); ctx.stroke();
        var pw = Math.min(112, Math.max(68, R * 0.92)), ph = Math.max(28, Math.min(38, R * 0.36));
        ctx.fillStyle = 'rgba(12,10,26,0.92)'; rr(sx - pw / 2, sy - ph / 2, pw, ph, ph / 2); ctx.fill();
        ctx.strokeStyle = colHex; ctx.lineWidth = 2.2; rr(sx - pw / 2, sy - ph / 2, pw, ph, ph / 2); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.min(19, Math.max(13, ph * 0.52)) + 'px ' + FONT;
        ctx.fillText('! ' + left.toFixed(1) + 's', sx, sy + 1, pw - 10);
        var lab = v4634KindLabel(h);
        ctx.font = '900 11.5px ' + FONT;
        var lw = Math.min(W - 16, ctx.measureText(lab).width + 20), ly = sy + R + 15;
        if(ly < H - 8){
          ctx.fillStyle = 'rgba(12,10,26,0.86)'; rr(sx - lw / 2, ly - 11, lw, 22, 11); ctx.fill();
          ctx.fillStyle = colHex; ctx.fillText(lab, sx, ly + 1, lw - 8);
        }
        ctx.restore();
      }
    }catch(e){}
  }
  if(typeof drawPlayerOverheadHud === 'function'){
    var __muse34OrigOverhead = drawPlayerOverheadHud;
    drawPlayerOverheadHud = function(){
      var r = __muse34OrigOverhead.apply(this, arguments);
      try{ v4634DrawDangerRingsScreen(); }catch(e){}
      return r;
    };
  }

  /* ============ 10. 主动退出保留 50% 金币 ============ */
  window.__muse34ExitConfirm = function(){
    var keep = 0, hadGold = 0;
    try{
      if(G && G.player && !G.saved && !G.v45 && !G._v4634ExitBanked){
        hadGold = Math.max(0, Number(G.gold) || 0);
        keep = Math.floor(hadGold * 0.5);
        G._v4634ExitBanked = true;
        if(keep > 0){
          PROF.gold = (PROF.gold || 0) + keep;
          G.banked = keep;
          G.v4634ExitKept = keep;
          try{ saveProf(); }catch(e){}
        }
      }
    }catch(e){}
    try{
      if(keep > 0) showMenuToast('已退出 · 保留 50% 金币 G+' + keep + '（已入账）', UI.GOLD);
      else if(hadGold > 0) showMenuToast('已退出 · 金币不足 2，未保留', UI.SUB);
      else showMenuToast('已退出', UI.SUB);
    }catch(e){}
    try{ MODE = 'menu'; menuPage = 'main'; if(G) G.pausedByBlur = false; }catch(e){}
  };

  /* ============ 11. 主页收束：一键开割 + 合并横幅 + 成长目标 + 更多入口 ============ */
  function v4634BestSafe(){ try{ return loadBest() || {}; }catch(e){ return {}; } }
  function v4634NextGoal(){
    var best = v4634BestSafe();
    var wins = Number(PROF.totalWins) || 0;
    var modes = PROF.modes || {};
    if(!modes.endless || !modes.hell){
      return { text:'通关 1 次解锁「无尽加班 / 地狱周一」', cur:Math.min(1, wins), need:1, ratio:Math.min(1, wins), page:'modes' };
    }
    var chars = PROF.chars || {};
    if(!chars.moyu){
      var sec = Math.floor(Number(best.time) || 0);
      return { text:'单局存活 120 秒解锁「摸鱼大师」', cur:Math.min(120, sec), need:120, ratio:Math.min(1, sec / 120), page:'chars' };
    }
    if(!chars.kb){
      return { text:'武器「键盘侠附体」升到 Lv6 · 解锁角色「键盘战神」', cur:0, need:1, ratio:0, page:'prep' };
    }
    if(!chars.beng){
      var cb = Math.min(250, Math.floor(Number(best.combo) || 0));
      return { text:'单局连杀 250 解锁「绷不住了」', cur:cb, need:250, ratio:cb / 250, page:'modes' };
    }
    if(!chars.baba){
      return { text:'击败「周一」BOSS 解锁「甲方爸爸」', cur:0, need:1, ratio:0, page:'modes' };
    }
    if(!chars.retire){
      return { text:'累计通关 3 次解锁「退休员工」', cur:Math.min(3, wins), need:3, ratio:Math.min(1, wins / 3), page:'modes' };
    }
    return { text:'已解锁全部角色 · 冲高分或补商店永久强化', cur:1, need:1, ratio:1, page:'shop' };
  }
  function v4634DailyData(){
    var out = { doneN:0, total:3, task:null, dc:null, db:null };
    try{
      var d = dailyGet();
      out.doneN = d.tasks.filter(function(t){ return t.done; }).length;
      out.total = d.tasks.length || 3;
      out.task = d.tasks.filter(function(t){ return !t.done; })[0] || null;
      out.dc = dailyChallengeDef();
      out.db = dailyBest(out.dc.date);
    }catch(e){}
    return out;
  }
  homeLayout21 = function(){
    const wide = W >= 750 && W / H >= 1.12;
    const sw = wide ? Math.min(500, W * 0.418) : Math.min(528, W - 34);
    const cx = wide ? Math.min(W - sw / 2 - 32, W * 0.744) : W / 2, lx = cx - sw / 2;
    const gap = wide ? 12 : 9;
    const cta = wide ? Math.min(92, H * 0.125) : Math.min(78, H * 0.093);
    const more = wide ? 56 : Math.min(50, Math.max(42, H * 0.058));
    const dh = wide ? 64 : Math.min(58, H * 0.064);
    const gh = wide ? 38 : 34;
    const total = cta + gap + more + gap + dh + gap + gh + gap;
    const y = wide ? Math.min(H - total - 32, (H - total) * 0.66) : Math.max(150, H - total - 24);
    const main = { x:lx, y, w:sw, h:cta };
    const moreR = { x:lx, y:y + cta + gap, w:sw, h:more };
    const dailyBanner = { x:lx, y:moreR.y + more + gap, w:sw, h:dh };
    const growth = { x:lx, y:dailyBanner.y + dh + gap, w:sw, h:gh };
    const hw = wide ? lx - 30 : W, hh = wide ? H : y, hx = hw * 0.5;
    const hs = Math.min(hw * 0.78, (hh - 48) * 0.655, Math.max(512, H * 0.5));
    const hero = { x:hx - hs * 0.41, y:Math.max(60, hh - hs - 4), w:hs * 0.82, h:hs };
    const title = { x:Math.max(8, hx - hw * 0.46), y:47, w:hw * 0.92, h:Math.max(66, hh - hs - 46) };
    const zero = v4634Zero();
    const resume = { x:W - 122, y:Math.max(96, hh - 61), w:112, h:40 };
    return { wide, cx, lx, sw, hw, hh, hx, hs, hero, title, main, more:moreR, daily:dailyBanner, dailyBanner, growth, deckY:moreR.y, row:0, mystery:zero, resume, story:zero, custom:zero, plan:zero };
  };
  menuBtn = () => homeLayout21().main;
  menuTitleRect = () => homeLayout21().title;
  menuCustomBtn = () => homeLayout21().custom;
  dailyCardRect = () => v4634Zero(); /* 由 V4.6.34 合并横幅接管，避免与二级菜单/旧捕获冲突 */
  v45StoryEntryRect = () => homeLayout21().story;
  mysteryBtn = () => homeLayout21().mystery;
  subBtns = function(){ return []; };

  function v4634DrawDailyBanner(r){
    var dd = v4634DailyData();
    var hov = pointInRect(mouse, r);
    box21(r.x, r.y, r.w, r.h, 13, '#FFF0C9', ink21, 2.5);
    box21(r.x + 6, r.y + 6, 5, r.h - 12, 2, '#FE744E');
    txt21('今日工单 ' + dd.doneN + '/' + dd.total, r.x + 20, r.y + r.h * 0.30, Math.min(15, r.h * 0.31), ink21, 108, 'left');
    var sub = '';
    if(dd.task){
      var tx = '';
      try{ tx = dailyTaskDef(dd.task.id).text; }catch(e){ tx = '完成每日任务'; }
      sub = '下一项：' + tx;
    } else if(dd.db && dd.db.best){
      sub = '工单已领 · 每日挑战最佳 ' + fmtTime(dd.db.best.time || 0);
    } else {
      sub = '工单奖励已领 · 每日挑战待挑战';
    }
    txt21(sub, r.x + 20, r.y + r.h * 0.72, Math.min(12.2, r.h * 0.25), '#47556E', r.w - 128, 'left', 700);
    var rw = 84, rh = 28, rx = r.x + r.w - rw - 10, ry = r.y + (r.h - rh) / 2;
    box21(rx, ry, rw, rh, 8, hov ? '#1B6B5B' : '#173F4A', ink21, 1.5);
    txt21(dd.doneN >= dd.total ? '去挑战' : '做任务', rx + rw / 2, ry + rh / 2 + 1, 12.5, dd.doneN >= dd.total ? gold21 : mint21, rw - 10);
  }
  function v4634DrawGrowthBar(r){
    var goal = v4634NextGoal();
    var hov = pointInRect(mouse, r);
    box21(r.x, r.y, r.w, r.h, 11, '#132A44', ink21, 2);
    if(hov) box21(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9, '#FFFFFF10', mint21, 1.2);
    txt21('目标', r.x + 12, r.y + r.h * 0.5 + 1, 11.5, gold21, 34, 'left', 900);
    txt21(goal.text, r.x + 46, r.y + r.h * 0.5 + 1, Math.min(12.5, r.h * 0.34), foam21, r.w - 46 - 82, 'left', 800);
    var bw = 64, bx = r.x + r.w - bw - 12, by = r.y + r.h * 0.5 - 4, bh = 8;
    box21(bx, by, bw, bh, 4, '#0B182E', ink21, 1);
    var ratio = Math.max(0, Math.min(1, goal.ratio != null ? goal.ratio : (goal.cur / Math.max(1, goal.need))));
    if(ratio > 0) box21(bx + 1, by + 1, Math.max(2, (bw - 2) * ratio), bh - 2, 3, mint21);
    txt21('▸', r.x + r.w - 11, r.y + r.h * 0.5 + 1, 12, mint21, 14, 'center');
  }
  var v4634MoreItems = [
    ['modes', '全部模式', '游戏模式'], ['story', '剧情闯关', '剧情'], ['rush', 'BOSS 连战', 'BOSS'], ['dungeon', '随机秘境', '秘境'],
    ['chars', '角色选择', '角色'], ['codex', '武器图鉴', '武器'], ['shop', '商店', '商店'], ['ach', '成就', '成就'],
    ['daily', '每日挑战', '每日'], ['stats', '战绩', '战绩'], ['plan', '上班计划', '计划'], ['prep', '战前准备', '准备'],
    ['settings', '设置', '设置']
  ];
  function v4634MoreLayout(){
    var px = 12, py = Math.max(56, 76), pw = Math.min(W - 24, 760), ph = H - py - 18;
    px = (W - pw) / 2;
    return { px, py, pw, ph };
  }
  function v4634DrawMorePanel(){
    if(!v4634MoreOpen) return;
    var p = v4634MoreLayout();
    ctx.save();
    ctx.fillStyle = 'rgba(6,9,20,0.80)'; ctx.fillRect(0, 0, W, H);
    box21(p.px, p.py, p.pw, p.ph, 20, '#10233D', ink21, 3);
    box21(p.px + 3, p.py + 3, p.pw - 6, p.ph - 6, 17, '#FFFFFF00', '#4B6C94', 1.4);
    txt21('更多玩法与设置', p.px + 20, p.py + 32, 21, foam21, p.pw - 120, 'left', 900);
    var closeR = { x:p.px + p.pw - 92, y:p.py + 14, w:76, h:34 };
    box21(closeR.x, closeR.y, closeR.w, closeR.h, 10, pointInRect(mouse, closeR) ? '#3F638C' : '#294563', ink21, 2);
    txt21('✕ 返回', closeR.x + closeR.w / 2, closeR.y + closeR.h / 2 + 1, 12.5, foam21, closeR.w - 8);
    var cols = W < 420 ? 3 : (W < 760 ? 3 : 4);
    var rows = Math.ceil(v4634MoreItems.length / cols);
    var gx = 10, gy = 9;
    var areaX = p.px + 16, areaY = p.py + 60, areaW = p.pw - 32, areaH = p.ph - 76;
    var cw = (areaW - gx * (cols - 1)) / cols;
    var ch = Math.min(74, (areaH - gy * (rows - 1)) / rows);
    if(ch < 46) ch = Math.max(38, (areaH - gy * (rows - 1)) / rows);
    v4634MoreRects = [{ id:'close', x:closeR.x, y:closeR.y, w:closeR.w, h:closeR.h }];
    for(var i=0;i<v4634MoreItems.length;i++){
      var it = v4634MoreItems[i], col = i % cols, row = Math.floor(i / cols);
      var r = { x:areaX + col * (cw + gx), y:areaY + row * (ch + gy), w:cw, h:ch };
      var hov = pointInRect(mouse, r);
      box21(r.x, r.y, r.w, r.h, 13, hov ? '#2C4A70' : '#182F4D', ink21, 2);
      box21(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 11, '#FFFFFF00', hov ? mint21 : '#46658A', 1.1);
      var iconKey = it[2];
      try{ navArt21(iconKey === '剧情' ? 'daily' : (iconKey === 'BOSS' ? 'ach' : (iconKey === '秘境' ? 'codex' : iconKey)), r.x + 26, r.y + r.h * 0.38, ch < 56 ? 0.78 : 0.92); }catch(e){}
      txt21(it[1], r.x + r.w * 0.5 + 10, r.y + r.h * 0.56, Math.min(14.5, Math.max(11.5, ch * 0.23)), hov ? mint21 : foam21, r.w - 28, 'center', 800);
      v4634MoreRects.push({ id:it[0], x:r.x, y:r.y, w:r.w, h:r.h });
    }
    ctx.restore();
  }
  function v4634MoreAction(id){
    v4634MoreOpen = false;
    if(id === 'close'){ try{ sfx('pick'); }catch(e){} return; }
    try{ sfx('pick'); }catch(e){}
    if(id === 'plan'){ panel1 = 'routes'; return; }
    if(id === 'story'){
      menuPage = 'v45map';
      try{ if(typeof V45_UI !== 'undefined' && V45_UI){ V45_UI.mobileDetail = false; V45_UI.detailScroll = 0; } }catch(e){}
      try{ if(typeof v45EnsureSelection === 'function') v45EnsureSelection(); }catch(e){}
      return;
    }
    if(id === 'rush'){
      try{
        var okRush2 = false;
        if(typeof v4630OpenRushPrep === 'function') okRush2 = !!v4630OpenRushPrep();
        else if(typeof window.__v4630 === 'object' && window.__v4630 && typeof window.__v4630.openRushPrep === 'function') okRush2 = !!window.__v4630.openRushPrep();
        if(okRush2) return;
      }catch(e){}
      menuPage = 'modes'; v4634ToastMenu('从模式页顶部进入「BOSS 连战」', '#FF8A5B'); return;
    }
    if(id === 'dungeon'){
      try{
        if(typeof v45StartDungeonNew === 'function'){ v45StartDungeonNew(); return; }
      }catch(e){}
      menuPage = 'modes'; v4634ToastMenu('从模式页顶部进入「随机秘境」', '#B69CFF'); return;
    }
    menuPage = id;
  }
  function v4634DrawHomeDeck(){
    var l = homeLayout21();
    ctx.save();
    if(l.wide){
      var top = l.main.y - 20, bh = l.growth.y + l.growth.h - top + 40;
      box21(l.lx - 20, top, l.sw + 40, bh, 24, '#0B182EED', ink21, 3);
      box21(l.lx - 17, top + 3, l.sw + 34, bh - 6, 22, '#FFFFFF00', '#58718F', 1.5);
    } else {
      ctx.fillStyle = grad21(l.main.y - 18, H - l.main.y + 24, '#203652', '#121F37', '#0A172D');
      ctx.fillRect(0, l.main.y + 4, W, H - l.main.y);
    }
    var cid = PROF.char || 'worker';
    var mname = '';
    try{ mname = modeDef(PROF.mode || 'normal').name; }catch(e){ mname = '正常上班'; }
    enamel21(l.main, '一键开割！', 0, v4634CharName(cid) + '  /  ' + mname);
    var mr = l.more, hov = pointInRect(mouse, mr);
    box21(mr.x, mr.y + 2, mr.w, mr.h, 14, '#0B182E', ink21, 2.5);
    box21(mr.x, mr.y, mr.w, mr.h, 14, hov ? '#3C5B80' : '#2A4264', ink21, 2.5);
    box21(mr.x + 3, mr.y + 3, mr.w - 6, mr.h - 6, 12, '#FFFFFF00', hov ? mint21 : '#6884A6', 1.4);
    txt21('更多玩法 · 剧情 / BOSS / 秘境 / 商店 / 设置  ▾', mr.x + mr.w / 2, mr.y + mr.h * 0.5 + 1, Math.min(15, Math.max(11.8, mr.h * 0.33)), foam21, mr.w - 22, 'center', 850);
    v4634DrawDailyBanner(l.dailyBanner);
    v4634DrawGrowthBar(l.growth);
    ctx.restore();
  }
  drawMenuMainNew = function(){
    var l = homeLayout21();
    lobbyScene21(l);
    light22(l);
    v4634DrawHomeDeck();
  };
  /* 旧 deck21 不再使用；保留函数但改画新布局，避免其它入口误调用旧八宫格 */
  function v4634LegacyDeckCompat(){ v4634DrawHomeDeck(); }

  /* ============ 12. 模式页顶部 3 个快捷入口（每日 / BOSS 连战 / 随机秘境） ============ */
  function v4634ModeQuickLayout(){
    var y = W < 620 ? 86 : 92, margin = 12, gap = 6;
    var w = (W - margin * 2 - gap * 2) / 3, h = 54;
    return [
      { id:'daily', label:'每日挑战', sub:'固定种子', color:'#FFD23F', x:margin, y:y, w:w, h:h },
      { id:'rush', label:'BOSS 连战', sub:'3 连战', color:'#FF8A5B', x:margin + w + gap, y:y, w:w, h:h },
      { id:'dungeon', label:'随机秘境', sub:'清房选路线', color:'#B69CFF', x:margin + 2 * (w + gap), y:y, w:w, h:h }
    ];
  }
  function v4634DrawModeQuick(){
    var arr = v4634ModeQuickLayout();
    v4634ModeQuickRects = arr;
    ctx.save();
    for(var i=0;i<arr.length;i++){
      var r = arr[i], hov = pointInRect(mouse, r);
      box21(r.x, r.y, r.w, r.h, 12, hov ? '#2B456B' : '#172D4A', ink21, 2);
      box21(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10, '#FFFFFF00', hov ? r.color : '#496787', 1.2);
      box21(r.x + 9, r.y + 9, 4, r.h - 18, 2, r.color);
      txt21(r.label, r.x + r.w / 2 + 4, r.y + r.h * 0.35, Math.min(14.5, Math.max(11.5, r.w * 0.105)), r.color, r.w - 26, 'center', 900);
      txt21(r.sub, r.x + r.w / 2 + 4, r.y + r.h * 0.70, Math.min(11, Math.max(9.5, r.w * 0.08)), '#B9C7DC', r.w - 26, 'center', 700);
    }
    ctx.restore();
  }
  var v4634DailyQuickRect = null;
  function v4634DailyShareLayout(){
    try{
      if(typeof dailyPanelRect !== 'function') return null;
      var pr = dailyPanelRect();
      return { x:pr.x + pr.w - 80, y:pr.y + 7, w:70, h:24 };
    }catch(e){ return null; }
  }
  function v4634DrawDailyShare(){
    var r = v4634DailyShareLayout();
    v4634DailyShareRect = r;
    if(!r) return;
    var hov = pointInRect(mouse, r);
    ctx.save();
    ctx.fillStyle = hov ? '#4E3E17' : '#2A2412';
    ctx.strokeStyle = pointInRect(mouse, r) ? gold21 : '#8C7A46'; ctx.lineWidth = 1.5;
    rr(r.x, r.y, r.w, r.h, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold21; ctx.font = '800 10.8px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('分享分数', r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 6);
    ctx.restore();
  }
  function v4634DailyShare(){
    var dc = null, db = null;
    try{ dc = dailyChallengeDef(); db = dailyBest(dc.date); }catch(e){}
    if(!db || !db.best){
      v4634ToastMenu('先完成一次今日挑战，再分享分数给好友对比', UI.GOLD);
      return;
    }
    var b = db.best;
    var txt = '我在《抽象割草·绷不住了》每日挑战（' + (dc ? dc.date : '') + '）' + (b.score ? ('得分 ' + b.score + '：') : '') + '存活 ' + fmtTime(b.time || 0) + '、击杀 ' + (b.kills || 0) + '，来比比？';
    try{
      if(typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(txt).then(function(){ v4634ToastMenu('今日挑战分数已复制，可发给好友对比', UI.GOLD); }, function(){ v4634DailyShareFallback(txt); });
      } else v4634DailyShareFallback(txt);
    }catch(e){ v4634DailyShareFallback(txt); }
  }
  function v4634DailyShareFallback(txt){
    try{ if(typeof prompt === 'function'){ prompt('复制分享给好友', txt); return; } }catch(e){}
    v4634ToastMenu('分享文本已生成：' + txt, UI.GOLD);
  }

  /* ============ 13. 对局内覆盖层：事件横幅 / 首局目标 / 待选胶囊 ============ */
  function v4634DrawBannerItem(b, y){
    if(!b || y + 40 > H - 10) return y;
    var narrow = W < 430;
    var w = Math.min(W - 20, 430), x = (W - w) / 2;
    var h = b.h || 48;
    var col = b.color || '#FFD23F';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(12,10,26,0.94)';
    rr(x, y, w, h, 13); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; rr(x, y, w, h, 13); ctx.stroke();
    ctx.fillStyle = col; rr(x + 5, y + 8, 4, h - 16, 2); ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    var tx = x + 16, mw = w - 28;
    if(b.title){
      ctx.fillStyle = col; ctx.font = '900 ' + (narrow ? 12.2 : 13.2) + 'px ' + FONT;
      ctx.fillText(b.title, tx, y + (b.sub ? 17 : h / 2 + 1), mw);
      if(b.sub){
        ctx.fillStyle = '#F4F1FF'; ctx.font = '700 ' + (narrow ? 10.3 : 11.2) + 'px ' + FONT;
        ctx.fillText(b.sub, tx, y + h - 15, mw);
      }
    } else {
      ctx.fillStyle = col; ctx.font = '900 ' + (narrow ? 12 : 13) + 'px ' + FONT;
      ctx.fillText(b.text || '', tx, y + h / 2 + 1, mw);
    }
    ctx.restore();
    return y + h + 8;
  }
  function v4634DrawRunOverlays(){
    if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || G.v45) return;
    var now = Number(G.t) || 0;
    var y0 = Math.max(112, H * 0.142), y = y0;
    // 首局小目标常驻胶囊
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
    var list = [];
    if(G._v4634GoalBanner && now < G._v4634GoalBanner.until){
      list.push({ text:G._v4634GoalBanner.text, color:'#FFD23F', h:42 });
    } else if(G._v4634EvtResult && now < G._v4634EvtResult.until){
      var er = G._v4634EvtResult;
      list.push({ title:'事件完成：' + er.name, sub:'奖励：' + er.reward, color:'#34D399', h:52 });
    }
    if(G._v4634EvtBanner && now < G._v4634EvtBanner.until){
      var eb = G._v4634EvtBanner;
      list.push({ title:'随机事件 · ' + eb.name, sub:(eb.desc || '') + ' · 奖励：' + eb.reward, color:eb.color || '#FFD23F', h:58 });
    }
    if(G._v4634TutDangerUntil && now < G._v4634TutDangerUntil){
      list.push({ text:'红圈预警！倒计时结束前离开圈内（看圈内「!」倒计时）', color:'#FF9F1C', h:42 });
    } else if(G._v4634TutTip && now < G._v4634TutTip.until){
      list.push({ text:G._v4634TutTip.text, color:'#FFD23F', h:40 });
    }
    for(var i=0;i<list.length && i<2;i++) y = v4634DrawBannerItem(list[i], y);
  }
  function v4634DrawV45Pending(){
    if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.v45 || !G.player) return;
    if(prefs1.autoCard33 !== false || !(G.pendingLv > 0)) { v4634V45PendingRect = null; return; }
    var w = 208, h = 46, x = W / 2 - w / 2, y = Math.max(120, H - 154);
    var r = { x:x, y:y, w:w, h:h };
    v4634V45PendingRect = r;
    var pulse = 0.5 + 0.5 * Math.sin(v4634PerfNow() / 180);
    ctx.save();
    ctx.shadowColor = '#FFD23F'; ctx.shadowBlur = 10 + pulse * 8;
    ctx.fillStyle = 'rgba(22,18,44,0.95)'; rr(x, y, w, h, 23); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2.4; rr(x, y, w, h, 23); ctx.stroke();
    ctx.fillStyle = '#FFE27A'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('升级待选 ×' + G.pendingLv + ' · 点击手动选卡', W / 2, y + 17, w - 16);
    ctx.fillStyle = '#B9C7DC'; ctx.font = '700 10.5px ' + FONT;
    ctx.fillText('自动弹卡：关（暂停页/设置可开）', W / 2, y + 33, w - 16);
    ctx.restore();
  }
  if(typeof drawAll === 'function'){
    var __muse34OrigDrawAll = drawAll;
    drawAll = function(){
      var r = __muse34OrigDrawAll.apply(this, arguments);
      try{
        if(typeof MODE !== 'undefined' && MODE === 'playing'){
          v4634DrawRunOverlays();
          v4634DrawV45Pending();
        } else if(typeof MODE !== 'undefined' && MODE === 'menu' && typeof menuPage !== 'undefined'){
          if(menuPage === 'main'){
            v4634ModeQuickRects = [];
            v4634DailyShareRect = null;
            if(v4634MoreOpen) v4634DrawMorePanel();
          } else if(menuPage === 'modes'){
            v4634DailyShareRect = null;
            v4634DrawModeQuick();
          } else if(menuPage === 'daily'){
            v4634ModeQuickRects = [];
            v4634DrawDailyShare();
          } else {
            v4634ModeQuickRects = [];
            v4634DailyShareRect = null;
          }
        }
      }catch(e){ window.__muse34DrawErr = String((e && e.stack) || e); }
      return r;
    };
  }

  /* ============ 14. 点击统一接管（后注册 capture，先于画布点击） ============ */
  window.addEventListener('pointerdown', function(e){
    try{
      if(!e || e.__muse34Handled) return;
      var p = (typeof canvasPos === 'function') ? canvasPos(e) : null;
      if(!p) return;
      function hit(r){ return r && r.w > 0 && r.h > 0 && pointInRect(p, r); }
      function take(){ e.__muse34Handled = true; try{ e.preventDefault(); }catch(_){} try{ e.stopImmediatePropagation(); }catch(_){} try{ e.stopPropagation(); }catch(_){} }
      // 1) V4.5 结算双按钮
      if(typeof MODE !== 'undefined' && (MODE === 'over' || MODE === 'win') && typeof V45_UI !== 'undefined' && V45_UI && V45_UI.resultRects && V45_UI.resultRects.buttons){
        var rb = V45_UI.resultRects.buttons;
        for(var i=0;i<rb.length;i++){
          if((rb[i].id === 'same_build' || rb[i].id === 'swap_build') && hit(rb[i])){
            take();
            v45ResultAction(rb[i].id);
            return;
          }
        }
      }
      // 2) 主页二级菜单打开时优先接管
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'main' && v4634MoreOpen){
        for(var j=0;j<v4634MoreRects.length;j++){
          if(hit(v4634MoreRects[j])){ take(); v4634MoreAction(v4634MoreRects[j].id); return; }
        }
        take(); v4634MoreOpen = false; try{ sfx('back'); }catch(_){} return;
      }
      // 3) 主页：更多入口 / 合并每日横幅 / 成长目标
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'main'){
        var l = homeLayout21();
        if(hit(l.more)){ take(); v4634MoreOpen = true; try{ sfx('pick'); }catch(_){} return; }
        if(hit(l.dailyBanner)){ take(); menuPage = 'daily'; try{ sfx('pick'); }catch(_){} return; }
        if(hit(l.growth)){
          take();
          var g = v4634NextGoal();
          if(g.page === 'prep'){ menuPage = 'prep'; }
          else { menuPage = g.page || 'modes'; }
          try{ sfx('pick'); }catch(_){}
          return;
        }
      }
      // 4) 模式页顶部 3 个快捷入口
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'modes'){
        var qs = v4634ModeQuickLayout();
        for(var k=0;k<qs.length;k++){
          if(hit(qs[k])){
            take();
            try{ sfx('pick'); }catch(_){}
            if(qs[k].id === 'daily'){ menuPage = 'daily'; return; }
            if(qs[k].id === 'rush'){
              try{
                var okRush = false;
                if(typeof v4630OpenRushPrep === 'function') okRush = !!v4630OpenRushPrep();
                else if(typeof window.__v4630 === 'object' && window.__v4630 && typeof window.__v4630.openRushPrep === 'function') okRush = !!window.__v4630.openRushPrep();
                if(okRush) return;
              }catch(_){}
              v4634ToastMenu('BOSS 连战入口暂不可用', '#FF8A5B');
              return;
            }
            if(qs[k].id === 'dungeon'){
              try{ if(typeof v45StartDungeonNew === 'function'){ v45StartDungeonNew(); return; } }catch(_){}
              v4634ToastMenu('随机秘境入口暂不可用', '#B69CFF');
              return;
            }
          }
        }
      }
      // 5) 每日页右上「分享分数」
      if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'daily'){
        var sr = v4634DailyShareLayout();
        if(hit(sr)){ take(); v4634DailyShare(); return; }
      }
      // 6) V4.5 待选强化胶囊
      if(typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && G && G.v45 && prefs1.autoCard33 === false && G.pendingLv > 0 && hit(v4634V45PendingRect)){
        take();
        try{ if(typeof window.v4615OpenPending === 'function') window.v4615OpenPending(); }catch(_){}
        return;
      }
    }catch(err){}
  }, true);

  /* ============ 15. 对外只读辅助接口（测试用） ============ */
  window.__muse34 = {
    version: '4.6.34',
    setAutoCard: function(v){ return v4634SetAutoCard(v); },
    autoCard: function(){ return prefs1.autoCard33 !== false; },
    exitConfirm: function(){ return window.__muse34ExitConfirm(); },
    idleGuard: function(){ return window.__muse34IdleGuard(); },
    nextGoal: function(){ return v4634NextGoal(); },
    evoInfo: function(rv){ return v4634EvoInfo(rv || {}); },
    eventSummary: function(){ return v4634EventSummary(); },
    v45PartialReward: function(){ return v4634V45PartialReward(); },
    moreOpen: function(){ return v4634MoreOpen; },
    setMoreOpen: function(v){ v4634MoreOpen = !!v; },
    moreRects: function(){ return v4634MoreRects.slice(); },
    quickRects: function(){ return v4634ModeQuickLayout().map(function(x){ return { id:x.id, x:x.x, y:x.y, w:x.w, h:x.h }; }); },
    dailyShareRect: function(){ return v4634DailyShareRect; },
    statusBadges: function(){ return window.__muse34DrawStatusBadges; },
    pendingRect: function(){ return v4634V45PendingRect; },
    layout: function(){ return homeLayout21(); },
    firstRunState: function(){
      if(!G) return null;
      return { newbie:!!G.v4634NewbieRun, idleProtected:G._v4634IdleProtected || 0, dangerTut:!!G.v4634DangerTutDone, goalDone:!!G.v4634FirstGoalDone, dailyWish:!!G.v4634DailyWish, reviveUntil:G.v4634ReviveUntil || null, rushUntil:G.v4634RushUntil || null, resumeUntil:G.v4634ResumeUntil || null };
    },
    eventLog: function(){
      var s = v4634V46State();
      return (s && Array.isArray(s.v4634EventLog)) ? s.v4634EventLog.slice() : [];
    },
    forceNextEvent: function(){ try{ return v46StartNextEvent(); }catch(e){ return false; } },
    drawDangerRings: function(){ try{ v4634DrawDangerRingsScreen(); return true; }catch(e){ return false; } }
  };
})();