/* ==================== V4.6.13 试玩反馈专项 ====================
   P0-1 弹窗互斥与暂停层收口 / P0-2 后半局性能上限 / P0-3 HUD 安全区
   P1   前期节奏 / 死亡反馈 / 文案 / 通关目标
   P2   结算回车 / 海报 / 引导 / 主菜单 / 简洁模式 / 快速搭配
   本文件通过函数包装与界面重绘实现，不删除原有玩法逻辑。 */
(function(){
  'use strict';

  function v4613Set(obj, key, val){
    try{ obj[key] = val; }catch(e){}
  }
  function v4613Now(){ return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function v4613EscRe(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /* ---------------- 基础工具 ---------------- */
  function v4613SimpleMode(){
    try{ return !!(typeof getSet === 'function' && getSet().simpleMode); }catch(e){ return false; }
  }
  function v4613GameModal(){
    try{
      if(typeof v46GetActiveModal === 'function' && v46GetActiveModal()) return true;
      if(typeof G !== 'undefined' && G && G.gemHint && G.gemHint.modal) return true;
    }catch(e){}
    return false;
  }
  function v4613BlockingOverlay(){
    if(v4613GameModal()) return true;
    try{ if(typeof MODE !== 'undefined' && MODE === 'levelup') return true; }catch(e){}
    return false;
  }
  function v4613StateOrNull(){
    try{ return (typeof v46State === 'function') ? v46State() : null; }catch(e){ return null; }
  }

  /* ---------------- P0-1 弹窗互斥 + 暂停层 ---------------- */
  // 记录“弹窗期间发生的自动暂停”，弹窗关闭后再真正暂停；选卡/命运卡/复活弹窗期间绝不叠画暂停层
  window.addEventListener('blur', function(e){
    if(e && e.target && e.target !== window) return;
    try{
      if(typeof G !== 'undefined' && G && v4613BlockingOverlay()){
        G._v4613AutoPausePending = true;
        if(typeof MODE !== 'undefined' && MODE === 'paused'){
          G.pausedByBlur = true;
          MODE = 'playing';
        }
      }
    }catch(err){}
  }, true);
  document.addEventListener('visibilitychange', function(){
    try{
      if(document.hidden && typeof G !== 'undefined' && G && v4613BlockingOverlay()){
        G._v4613AutoPausePending = true;
        if(typeof MODE !== 'undefined' && MODE === 'paused'){
          G.pausedByBlur = true;
          MODE = 'playing';
        }
      }
    }catch(err){}
  }, true);

  function v4613NormalizePauseWithModal(){
    if(typeof G === 'undefined' || !G) return;
    const overlay = v4613BlockingOverlay();
    if(overlay){
      if(MODE === 'paused'){
        G._v4613AutoPausePending = true;
        G.pausedByBlur = true;
        MODE = 'playing';
      }
      try{ if(typeof pauseConfirm !== 'undefined' && pauseConfirm) pauseConfirm = null; }catch(e){}
    } else if(G._v4613AutoPausePending){
      if(MODE === 'playing'){
        G._v4613AutoPausePending = false;
        G.pausedByBlur = true;
        MODE = 'paused';
      } else if(MODE === 'over' || MODE === 'win'){
        G._v4613AutoPausePending = false;
      }
    }
  }

  // drawPaused 仅在无任何阻断式弹窗时才允许绘制
  const __v4613DrawPaused = drawPaused;
  drawPaused = function(){
    try{
      if(typeof MODE !== 'undefined' && MODE !== 'paused') return;
      if(v4613BlockingOverlay()) return;
    }catch(e){}
    return __v4613DrawPaused.apply(this, arguments);
  };

  // 选卡期间按 P 不再把 MODE 改成 paused，避免暂停层从选卡下面透出来
  window.addEventListener('keydown', function(e){
    try{
      if(!e || e.repeat) return;
      const k = String(e.key || '').toLowerCase();
      const modalOpen = v4613BlockingOverlay();
      if((k === 'p' || k === 'escape') && (MODE === 'levelup' || v4613GameModal())){
        if(typeof v46StopEvt === 'function') v46StopEvt(e); else { e.preventDefault(); e.stopImmediatePropagation(); }
      }
    }catch(err){}
  }, true);

  // 死亡复活弹窗最高优先级：清掉暂停层与队列里更低优先级的弹窗
  const __v4613PromptDeath = v46PromptDeath;
  v46PromptDeath = function(){
    try{
      const s = v4613StateOrNull();
      if(!s || !G || !G.player) return false;
      if(s.ads.reviveUsed || s.deathDenied) return false;
      if(s.modal && s.modal.type === 'deathPrompt') return true;
      s.modal = null;
      s.adBusy = false;
      s.modalQueue = [];
      try{ if(typeof pauseConfirm !== 'undefined') pauseConfirm = null; }catch(e){}
      if(G) G._v4613AutoPausePending = false;
      if(typeof MODE !== 'undefined' && MODE === 'paused'){ G.pausedByBlur = false; MODE = 'playing'; }
      const ok = __v4613PromptDeath.apply(this, arguments);
      if(ok){
        s.modal = { type:'deathPrompt' };
        s.paused = true;
        s.deathPromptPending = true;
        if(!s.deathCause) s.deathCause = hitSummary() || v4613BuildDeathCause();
        if(G.player){ G.player.hp = 1; G.player.deadAnim = false; }
      }
      return ok;
    }catch(err){
      console.warn('[V4.6.13 promptDeath]', err);
      return __v4613PromptDeath.apply(this, arguments);
    }
  };

  // 广告弹窗遇到其它弹窗时排队；死亡提示 -> 复活广告是唯一允许直接顶替的组合
  const __v4613OpenAdModal = v46OpenAdModal;
  v46OpenAdModal = function(slot, onDone, opts){
    try{
      const s = v4613StateOrNull();
      if(s && s.modal && !(s.modal.type === 'deathPrompt' && slot === 'revive')){
        s.modalQueue = s.modalQueue || [];
        if(s.modalQueue.length >= 5) s.modalQueue.shift();
        s.modalQueue.push({ slot:slot, onDone:onDone, opts:opts });
        return true;
      }
    }catch(err){}
    return __v4613OpenAdModal.apply(this, arguments);
  };
  function v4613FlushModalQueue(){
    try{
      const s = v4613StateOrNull();
      if(!s || s.modal || !s.modalQueue || !s.modalQueue.length) return;
      for(let guard = 0; guard < 3; guard++){
        if(s.modal || !s.modalQueue.length) return;
        const it = s.modalQueue.shift();
        if(!it) return;
        if(it.slot === 'revive' && s.ads.reviveUsed) continue;
        __v4613OpenAdModal(it.slot, it.onDone, it.opts);
      }
    }catch(err){ console.warn('[V4.6.13 flush modal queue]', err); }
  }
  const __v4613AdComplete = v46AdComplete;
  v46AdComplete = function(){
    const r = __v4613AdComplete.apply(this, arguments);
    if(r) v4613FlushModalQueue();
    return r;
  };
  const __v4613AdCancel = v46AdCancel;
  v46AdCancel = function(){
    const r = __v4613AdCancel.apply(this, arguments);
    if(r) v4613FlushModalQueue();
    return r;
  };
  const __v4613ChooseFate = v46ChooseFate;
  v46ChooseFate = function(){
    const r = __v4613ChooseFate.apply(this, arguments);
    if(r) v4613FlushModalQueue();
    return r;
  };
  const __v4613DeclineDeathAd = v46DeclineDeathAd;
  v46DeclineDeathAd = function(){
    try{
      const s = v4613StateOrNull();
      if(s && !s.deathCause) s.deathCause = hitSummary() || v4613BuildDeathCause();
    }catch(e){}
    return __v4613DeclineDeathAd.apply(this, arguments);
  };
  const __v4613ApplyRevive = v46ApplyRevive;
  v46ApplyRevive = function(){
    const r = __v4613ApplyRevive.apply(this, arguments); if(!r)return r;
    try{
      const s = v4613StateOrNull();
      if(s){ s.deathCause = null; s.modalQueue = []; if(s.flags) s.flags.deathCounted = false; }
      if(G) G._v4613AutoPausePending = false;
    }catch(e){}
    return r;
  };

  /* ---------------- P0-3 横幅单队列 ---------------- */
  function v4613BannerPush(text, dur){
    try{
      if(typeof G === 'undefined' || !G) return;
      const s = v4613StateOrNull();
      const t = String(text == null ? '' : text);
      if(!t) return;
      if(!s){
        // 没有 v46 状态（极早期）时退回原 banners，但不叠加
        G._v4613BannerFallback = G._v4613BannerFallback || [];
        if(G._v4613BannerFallback.length < 3) G._v4613BannerFallback.push({ text:t, dur:dur || 2.4, life:dur || 2.4 });
        return;
      }
      s.bannerQ = s.bannerQ || [];
      const last = s.bannerQ.length ? s.bannerQ[s.bannerQ.length - 1] : null;
      if(s.activeBanner && s.activeBanner.text === t) return;
      if(last && last.text === t) return;
      if(s.bannerQ.length >= 6) s.bannerQ.shift();
      s.bannerQ.push({ text:t, dur:dur || 2.4 });
    }catch(err){}
  }
  banner = function(text){ v4613BannerPush(text); };
  try{ v45Banner = function(txt){ v4613BannerPush(txt); }; }catch(e){}

  /* ---------------- P2 设置项：简洁模式 ---------------- */
  function v4613AddSimpleSetting(){
    try{
      if(!PROF) return;
      PROF.settings = PROF.settings || {};
      if(typeof PROF.settings.simpleMode !== 'boolean') PROF.settings.simpleMode = false;
    }catch(e){}
  }
  v4613AddSimpleSetting();
  const __v4613LoadProf = (typeof loadProf === 'function') ? loadProf : null;
  if(__v4613LoadProf){
    loadProf = function(){
      const r = __v4613LoadProf.apply(this, arguments);
      try{
        if(PROF){ PROF.settings = PROF.settings || {}; if(typeof PROF.settings.simpleMode !== 'boolean') PROF.settings.simpleMode = false; }
      }catch(e){}
      return r;
    };
  }
  const __v4613GetSet = (typeof getSet === 'function') ? getSet : null;
  if(__v4613GetSet){
    getSet = function(){
      const s = __v4613GetSet.apply(this, arguments);
      try{ if(s && typeof s.simpleMode !== 'boolean') s.simpleMode = false; }catch(e){}
      return s;
    };
  }

  /* ---------------- 快速搭配：一屏轮换 ---------------- */
  function v4613CyclePrep(kind){
    try{
      if(!PROF) return;
      if(kind === 'mode'){
        const list = GAME_MODES.filter(m => !(m.locked && m.locked()));
        if(!list.length) return;
        const cur = PROF.mode || 'normal';
        let i = list.findIndex(m => m.id === cur); i = (i + 1) % list.length;
        PROF.mode = list[i].id;
        saveProf(); sfx('pick');
        if(typeof showMenuToast === 'function') showMenuToast('模式：' + list[i].name, list[i].color || '#FFD23F');
        return;
      }
      if(kind === 'map'){
        const ids = THEME_LIST.map(t => t.id);
        const cur = PROF.theme || 'auto';
        let i = ids.indexOf(cur); if(i < 0) i = 0; i = (i + 1) % ids.length;
        PROF.theme = ids[i];
        saveProf(); sfx('pick');
        const nm = ids[i] === 'auto' ? ('自动（' + THEMES[themeId()].name + '）') : THEMES[ids[i]].name;
        if(typeof showMenuToast === 'function') showMenuToast('地图：' + nm, (THEMES[themeId()] && THEMES[themeId()].accent) || '#48C8E8');
        return;
      }
      if(kind === 'char'){
        const list = CHARS.filter(c => !c.secret && (typeof charUnlocked !== 'function' || charUnlocked(c)));
        if(!list.length) return;
        const cur = PROF.char || 'worker';
        let i = list.findIndex(c => c.id === cur); if(i < 0) i = 0; i = (i + 1) % list.length;
        PROF.char = list[i].id;
        saveProf(); sfx('pick');
        if(typeof showMenuToast === 'function') showMenuToast('角色：' + list[i].name, rarityOf(list[i].id).color);
        return;
      }
      if(kind === 'weapon'){
        const list = ['slipper', 'horn', 'keyboard', 'bomb'];
        const cur = PROF.startWeapon || 'slipper';
        let i = list.indexOf(cur); if(i < 0) i = 0; i = (i + 1) % list.length;
        PROF.startWeapon = list[i];
        saveProf(); sfx('pick');
        if(typeof showMenuToast === 'function') showMenuToast('初始武器：' + WEAPONS[list[i]].name, WEAPONS[list[i]].color);
        return;
      }
    }catch(err){ console.warn('[V4.6.13 cycle prep]', err); }
  }
  window.v4613CyclePrep = v4613CyclePrep;

  /* ---------------- 受击反馈 / 死亡原因 ---------------- */
  const V4613_ENEMY_NAMES = {
    '韭':'摸鱼韭菜', '卷':'卷王', '钟':'打卡钟', '催':'催命鬼', '班':'加班怪', '甲':'甲方爸爸', '饼':'画饼大师',
    'KPI':'KPI审判官', '主管':'主管', '领导':'领导', 'HR':'HR', '监工':'监工', '甲方':'甲方爸爸', '周一':'周一'
  };
  function v4613EnemyName(e){
    if(!e) return '小怪';
    if(e.name) return String(e.name);
    if(e.boss) return '周一';
    const g = e.glyph || '';
    return V4613_ENEMY_NAMES[g] || (g ? (g + '怪') : '小怪');
  }
  function v4613BuildDeathCause(){
    try{
      const s = v4613StateOrNull();
      if(!s || typeof G === 'undefined' || !G || !G.player) return '被职场耗死了';
      const p = G.player;
      const log = (s.dmgLog || []).filter(x => x && (G.t - x.t) <= 6);
      const total = log.reduce((a, b) => a + (b.dmg || 0), 0) || 1;
      const near = (G.enemies || []).filter(e => e && !e.dead && dist2(e.x, e.y, p.x, p.y) < 210 * 210);
      const eliteNear = near.filter(e => e.elite && !e.boss).length;
      const bossNear = !!(G.boss && !G.boss.dead) || near.some(e => e.boss);
      const sumKind = k => log.filter(x => x.kind === k).reduce((a, b) => a + (b.dmg || 0), 0);
      const eliteDmg = sumKind('elite'), bossDmg = sumKind('boss'), rangedDmg = sumKind('ranged');
      const last = s.lastHurt;
      let cause = '被职场耗死了';
      if(bossNear || bossDmg / total >= 0.35) cause = '被终极周一清算';
      else if(eliteNear >= 2 || eliteDmg / total >= 0.45) cause = '被精英围攻';
      else if(last && last.kind === 'elite') cause = '被' + last.src + '贴脸击倒';
      else if(rangedDmg / total >= 0.45) cause = '被远程怪放风筝耗死';
      else if(near.length >= 6) cause = '被怪潮围殴';
      else if(last && last.kind === 'ranged') cause = '被' + last.src + '远程耗死';
      else if(last && last.kind === 'boss') cause = '被' + last.src + '终结了';
      if(last && last.src && cause.indexOf(last.src) < 0) cause += '（致命：' + last.src + '）';
      return cause;
    }catch(e){ return '被职场耗死了'; }
  }
  function v4613EndCauseField(win){
    try{
      if(win) return null;
      const s = v4613StateOrNull();
      if(!s) return null;
      if(s.classic && s.classic.active) return null; // 经典模式已通过 v46ClassicEndFields 追加
      if(!G || G.v45) return null;
      return ['死因', s.deathCause || '被职场耗死了'];
    }catch(e){ return null; }
  }
  window.v4613EndCauseField = v4613EndCauseField;

  const __v4613HurtPlayer = hurtPlayer;
  hurtPlayer = function(dmg){
    const p = (typeof G !== 'undefined' && G) ? G.player : null;
    const before = p ? p.hp : 0;
    const maxHp = p ? Math.max(1, p.maxHp) : 1;
    const res = __v4613HurtPlayer.apply(this, arguments);
    try{
      const s = v4613StateOrNull();
      if(s && p && G.player){
        const after = G.player.hp;
        const dealt = Math.max(0, before - after);
        if(dealt > 0 && !s.deathDenied){
          let ang = 0, srcName = '小怪', kind = 'melee', bestD = Infinity;
          // 近身弹幕优先（更容易识别远程来源）
          if(G.eprojs && G.eprojs.length){
            for(let i = 0; i < G.eprojs.length; i++){
              const pr = G.eprojs[i]; if(!pr || pr.dead || pr.done) continue;
              const d = Math.sqrt(dist2(pr.x, pr.y, p.x, p.y));
              if(d < 90 && d < bestD){ bestD = d; ang = Math.atan2(pr.y - p.y, pr.x - p.x); srcName = '远程弹幕'; kind = 'ranged'; }
            }
          }
          const es = G.enemies || [];
          for(let i = 0; i < es.length; i++){
            const e = es[i]; if(!e || e.dead) continue;
            const d = Math.sqrt(dist2(e.x, e.y, p.x, p.y));
            const score = d - (e.elite ? 26 : 0) - (e.boss ? 40 : 0);
            if(score < bestD){
              bestD = score;
              ang = Math.atan2(e.y - p.y, e.x - p.x);
              srcName = v4613EnemyName(e);
              kind = e.boss ? 'boss' : (e.elite ? 'elite' : ((e.ranged || e.v46Archetype === 'ranged') ? 'ranged' : 'melee'));
            }
          }
          s.lastHurt = { t:G.t, dmg:dealt, ang:ang, src:srcName, kind:kind };
          s.hurtFlash = { ang:ang, life:0.75, dur:0.75, dmg:dealt };
          s.dmgLog = s.dmgLog || [];
          s.dmgLog.push({ t:G.t, dmg:dealt, kind:kind, src:srcName });
          while(s.dmgLog.length && (G.t - s.dmgLog[0].t) > 7) s.dmgLog.shift();
          const rAfter = after / maxHp, rBefore = before / maxHp;
          if(rAfter > 0 && rAfter <= 0.3 && rBefore > 0.3 && !(s.lowHpToastT && G.t - s.lowHpToastT < 8)){
            s.lowHpToastT = G.t;
            try{ if(typeof v46Center === 'function') v46Center('血量告急！注意走位', '#FF5B5B', 1.35, 22); }catch(e2){}
          }
        }
      }
    }catch(err){}
    return res;
  };

  const __v4613PlayerDie = playerDie;
  playerDie = function(){
    try{
      const s = v4613StateOrNull();
      if(s && typeof MODE !== 'undefined' && MODE !== 'over'){
        if(!s.deathCause) s.deathCause = hitSummary() || v4613BuildDeathCause();
        s.modal = null; s.paused = false; s.modalQueue = []; s.deathPromptPending = false;
        if(typeof G !== 'undefined' && G) G._v4613AutoPausePending = false;
      }
    }catch(e){}
    return __v4613PlayerDie.apply(this, arguments);
  };

  /* ---------------- 头顶 HUD：仅保留血条（V4.6.15 修复：世界坐标 → 屏幕坐标，之前漏减相机导致血条画到屏外） ---------------- */
  function v4613DrawOverheadHealthOnly(){
    const G2 = (typeof G !== 'undefined') ? G : null;
    if(!G2 || !G2.player || !G2.cam) return;
    const p = G2.player;
    if(p.hp <= 0) return;
    if(typeof MODE !== 'undefined' && MODE !== 'playing') return;
    const sx = p.x - (G2.cam.x || 0) + W / 2;
    const sy = p.y - (G2.cam.y || 0) + H / 2;
    if(sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return;
    const s = v4613StateOrNull();
    if(s && (s.modal || s.paused)) return;
    const mob = W < 620;
    const ratio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
    const w = mob ? 62 : 72, h = mob ? 11 : 12;
    const x = sx - w / 2, y = sy - Math.max(46, (p.r || 18) + 32);
    ctx.save();
    // 外圈阴影底板，保证怪潮/弹幕里也能看清
    ctx.fillStyle = 'rgba(8,6,18,0.62)';
    rr(x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); ctx.fill();
    ctx.fillStyle = 'rgba(17,15,34,0.96)';
    ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 1.5;
    rr(x - 1, y - 1, w + 2, h + 2, (h + 2) / 2); ctx.fill(); ctx.stroke();
    // 低血量红色脉冲警示
    if(ratio <= 0.3){
      const pulse = 0.5 + 0.5 * Math.sin(v4613Now() / 160);
      ctx.save();
      ctx.shadowColor = '#FF5B5B'; ctx.shadowBlur = 8 + pulse * 8;
      ctx.strokeStyle = 'rgba(255,91,91,' + (0.55 + 0.45 * pulse).toFixed(3) + ')'; ctx.lineWidth = 2;
      rr(x - 2.5, y - 2.5, w + 5, h + 5, (h + 5) / 2); ctx.stroke();
      ctx.restore();
    }
    // 血条填充（绿→黄→红）
    ctx.fillStyle = 'rgba(12,10,25,0.95)'; rr(x, y, w, h, h / 2); ctx.fill();
    const grd = ctx.createLinearGradient(x, 0, x + w, 0);
    if(ratio > 0.55){ grd.addColorStop(0, '#16A34A'); grd.addColorStop(1, '#4ADE80'); }
    else if(ratio > 0.3){ grd.addColorStop(0, '#F59E0B'); grd.addColorStop(1, '#FACC15'); }
    else { grd.addColorStop(0, '#DC2626'); grd.addColorStop(1, '#FF6B6B'); }
    ctx.fillStyle = grd;
    rr(x + 1.5, y + 1.5, Math.max(0, (w - 3) * ratio), Math.max(1, h - 3), Math.max(1, (h - 3) / 2)); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    rr(x + 4, y + 2, Math.max(0, (w - 8) * ratio), 2, 1); ctx.fill();
    // 数值文字
    const txt = Math.max(0, Math.ceil(p.hp)) + '/' + p.maxHp;
    ctx.font = '900 ' + (mob ? 8.5 : 9.2) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(8,6,18,0.95)';
    ctx.strokeText(txt, x + w / 2, y + h / 2 + 0.3, w - 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(txt, x + w / 2, y + h / 2 + 0.3, w - 8);
    ctx.restore();
  }
  drawPlayerOverheadHud = v4613DrawOverheadHealthOnly;

  /* ---------------- 屏幕层：受击方向 / 低血红边 ---------------- */
  const V4613_LOWHP_WARNED = { t:0 };
  function v4613DrawScreenFx(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || !G.player) return;
      const s = v4613StateOrNull();
      if(!s || s.paused || v4613GameModal()) return;
      const p = G.player;
      if(p.hp <= 0) return;
      const hpR = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
      const cx = W / 2, cy = H / 2;
      if(s.hurtFlash && s.hurtFlash.life > 0){
        const hf = s.hurtFlash;
        const a = Math.max(0, Math.min(1, hf.life / hf.dur));
        ctx.save();
        ctx.globalAlpha = a * 0.42;
        ctx.fillStyle = '#FF3B30';
        const edge = Math.max(12, Math.min(W, H) * 0.028);
        ctx.fillRect(0, 0, W, edge); ctx.fillRect(0, H - edge, W, edge);
        ctx.fillRect(0, 0, edge, H); ctx.fillRect(W - edge, 0, edge, H);
        ctx.globalAlpha = a;
        const R = Math.min(W, H) * 0.13 + 46;
        ctx.translate(cx, cy); ctx.rotate(hf.ang || 0);
        ctx.strokeStyle = '#FF5B5B'; ctx.lineWidth = Math.max(4, Math.min(W, H) * 0.011); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, R, -0.42, 0.42); ctx.stroke();
        ctx.fillStyle = '#FF5B5B';
        ctx.beginPath(); ctx.moveTo(R + 15, 0); ctx.lineTo(R - 2, -11); ctx.lineTo(R - 2, 11); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      if(hpR > 0 && hpR <= 0.3){
        const pulse = 0.55 + 0.45 * Math.sin(v4613Now() / 170);
        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.32, cx, cy, Math.max(W, H) * 0.64);
        grad.addColorStop(0, 'rgba(255,40,40,0)');
        grad.addColorStop(0.72, 'rgba(255,40,40,' + (0.08 + 0.08 * pulse).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255,30,30,' + (0.26 + 0.16 * pulse).toFixed(3) + ')');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,70,70,' + (0.35 + 0.4 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
        ctx.restore();
        const now = v4613Now();
        if(!s._lowHpLastSfx || now - s._lowHpLastSfx > 1250){
          s._lowHpLastSfx = now;
          try{ if(typeof sfx === 'function') sfx('warn'); }catch(e){}
        }
      }
    }catch(err){}
  }

  /* ---------------- HUD 状态圆环 / 武器栏 / 活跃横幅 ---------------- */
  function v4613DrawRing(cx, cy, r, k, color, glyph, sub){
    k = Math.max(0, Math.min(1, k || 0));
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,24,0.82)';
    ctx.beginPath(); ctx.arc(cx, cy, r + 2.5, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
    if(k > 0.001){
      ctx.strokeStyle = color; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + (r >= 13 ? 10.5 : 9.5) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, cx, cy + 0.5);
    ctx.font = '700 8px ' + FONT; ctx.fillStyle = color;
    ctx.fillText(sub, cx, cy + r + 9.5);
    ctx.restore();
  }
  function v4613StatusRingCoords(){
    const narrow = W < 620;
    if(typeof G !== 'undefined' && G && G.v45){
      const cardW = Math.min(140, Math.max(90, W * 0.34));
      return { x: cardW + 22, y: 32, gap: 34, r: 12 };
    }
    if(narrow || W < 900){
      const ax = 12, ay = 12, asz = narrow ? 44 : 52;
      // 圆环整体右移到 LV 徽章右侧，避免圆环和「LV n」徽章叠字
      return { x: ax + asz + 42, y: ay + asz / 2, gap: 36, r: 13 };
    }
    const ax = 16, ay = 18, asz = 50;
    return { x: ax + asz + 42, y: ay + asz / 2, gap: 38, r: 13.5 };
  }
  function v4613DrawStatusRings(){
    const p = (typeof G !== 'undefined' && G) ? G.player : null;
    if(!p) return;
    const pos = v4613StatusRingCoords();
    const rageT = (typeof G.rageT === 'number') ? G.rageT : 0;
    const rageMax = Math.max(0.01, G.rageMax || G.rageLen || 8);
    const active = rageT > 0;
    const rageK = active ? Math.min(1, rageT / rageMax) : Math.max(0, Math.min(1, (G.rage || 0) / 100));
    const rageCol = active ? '#FFE27A' : (rageK >= 0.75 ? '#FFB84D' : '#A855F7');
    v4613DrawRing(pos.x, pos.y, pos.r, rageK, rageCol, '绷', active ? ('狂暴' + Math.ceil(rageT) + 's') : ('绷 ' + Math.round(rageK * 100) + '%'));
    let xpN = 10;
    try{ xpN = (typeof xpNeed === 'function') ? xpNeed(p.level) : 10; }catch(e){}
    const xpK = Math.max(0, Math.min(1, (G.xp || 0) / Math.max(1, xpN)));
    v4613DrawRing(pos.x + pos.gap, pos.y, pos.r, xpK, '#48C8E8', '经', '经 ' + Math.round(xpK * 100) + '%');
  }

  function v4613WeaponBarMetrics(){
    const mob = W < 620;
    let sw = mob ? 40 : 44;
    const gap = 7, pad = 7;
    let w = sw * 4 + gap * 3 + pad * 2;
    let x = W / 2 - w / 2;
    // 手机端右下角是技能键：武器栏整体左移并避开技能键圆形热区，窄屏按可用宽度自动缩格
    if(mob){
      try{
        const sk = (typeof skillBtnRect === 'function') ? skillBtnRect() : null;
        if(sk && typeof sk.cx === 'number' && typeof sk.r === 'number'){
          const lb = 12, rb = sk.cx - sk.r - 10;
          const avail = rb - lb;
          if(avail > 90){
            if(w > avail){
              sw = Math.max(28, Math.floor((avail - gap * 3 - pad * 2) / 4));
              w = sw * 4 + gap * 3 + pad * 2;
            }
            x = lb + (avail - w) / 2;
          }
        }
      }catch(e){}
    }
    const h = sw + pad * 2;
    const v4616sb = (typeof v4616SafeInsets === 'function') ? Math.min(30, v4616SafeInsets().bottom || 0) : 0;
    const y = mob ? (H - 62 - h - v4616sb) : (H - 102);
    return { mob, sw, gap, pad, x, y, w, h };
  }
  function v4613WeaponTipPos(m){
    // 点击/悬停后 3.5 秒内显示详情；悬在底部新手提示条上方，有「升级待选」胶囊时再上移避开（V4.6.16：扣底部手势安全区）
    const shift = (typeof v4615PendingCount === 'function' && v4615PendingCount() > 0) ? 44 : 0;
    const v4616sb2 = (typeof v4616SafeInsets === 'function') ? Math.min(30, v4616SafeInsets().bottom || 0) : 0;
    return H - (m.mob ? 148 : 114) - 6 - 64 - shift - v4616sb2;
  }
  function v4613DrawWeaponBar(){
    const p = (typeof G !== 'undefined' && G) ? G.player : null;
    if(!p || !p.weapons) return;
    const m = v4613WeaponBarMetrics();
    const cap = (typeof WLVL !== 'undefined' ? WLVL : 8);
    ctx.save();
    ctx.fillStyle = 'rgba(13,10,26,0.88)';
    rr(m.x - 3, m.y - 3, m.w + 6, m.h + 6, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,102,0.42)'; ctx.lineWidth = 1.6;
    rr(m.x - 3, m.y - 3, m.w + 6, m.h + 6, 16); ctx.stroke();
    for(let i = 0; i < 4; i++){
      const bx = m.x + m.pad + i * (m.sw + m.gap), by = m.y + m.pad;
      const w = p.weapons[i];
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      rr(bx, by, m.sw, m.sw, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;
      rr(bx, by, m.sw, m.sw, 10); ctx.stroke();
      if(!w) continue;
      const def = (typeof WEAPONS !== 'undefined' && WEAPONS[w.id]) || { glyph:'?', color:'#9CA3AF', name:w.id };
      const lv = w.lvl || 1;
      const evo = w.evolved || (typeof maxLvl === 'function' ? lv >= maxLvl(w.id) : lv >= cap);
      const lvTxt = evo ? '★MAX' : ('Lv.' + lv);
      ctx.fillStyle = 'rgba(30,24,54,0.9)';
      rr(bx + 1.5, by + 1.5, m.sw - 3, m.sw - 3, 9); ctx.fill();
      ctx.strokeStyle = evo ? '#FFD23F' : (def.color || '#9CA3AF');
      ctx.lineWidth = evo ? 2.2 : 1.5;
      rr(bx + 1.5, by + 1.5, m.sw - 3, m.sw - 3, 9); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + Math.round(m.sw * 0.42) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.glyph || '?', bx + m.sw / 2, by + m.sw * 0.37);
      ctx.fillStyle = 'rgba(8,6,18,0.78)';
      rr(bx + 5, by + m.sw - 15, m.sw - 10, 11, 5); ctx.fill();
      ctx.fillStyle = evo ? '#FFE27A' : '#FFD9A0'; ctx.font = '800 8.5px ' + FONT;
      ctx.fillText(lvTxt, bx + m.sw / 2, by + m.sw - 9);
    }
    // 武器详情：点击/触碰或鼠标悬停
    let tipIdx = -1;
    try{
      if(typeof mouse !== 'undefined' && mouse && pointInRect(mouse, { x:m.x, y:m.y, w:m.w, h:m.h })){
        for(let i = 0; i < 4; i++){
          const bx = m.x + m.pad + i * (m.sw + m.gap), by = m.y + m.pad;
          if(pointInRect(mouse, { x:bx, y:by, w:m.sw, h:m.sw }) && p.weapons[i]){ tipIdx = i; break; }
        }
      }
    }catch(e){}
    const s = v4613StateOrNull();
    if(tipIdx < 0 && s && s.weaponDetail && v4613Now() < s.weaponDetail.until){
      const idx = p.weapons.findIndex(w => w && w.id === s.weaponDetail.id);
      if(idx >= 0) tipIdx = idx;
    }
    if(tipIdx >= 0 && p.weapons[tipIdx]){
      const w = p.weapons[tipIdx];
      const def = WEAPONS[w.id] || { name:w.id, color:'#FFD23F' };
      const lv = w.lvl || 1;
      const evo = w.evolved || (typeof maxLvl === 'function' ? lv >= maxLvl(w.id) : lv >= cap);
      const tw = Math.min(W - 24, 344), th = 64;
      const tx = W / 2 - tw / 2, ty = Math.max(70, v4613WeaponTipPos(m));
      ctx.fillStyle = 'rgba(13,10,26,0.97)';
      rr(tx, ty, tw, th, 13); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,102,0.62)'; ctx.lineWidth = 1.6;
      rr(tx, ty, tw, th, 13); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 12.5px ' + FONT; ctx.fillStyle = def.color || '#FFD23F';
      ctx.fillText(def.name + ' · ' + (evo ? '已进化' : ('Lv.' + lv + '/' + cap)), W / 2, ty + 16, tw - 20);
      let desc = '';
      try{
        const dscObj = (typeof WDESC !== 'undefined') ? WDESC : null;
        if(dscObj && typeof dscObj[w.id] === 'function') desc = dscObj[w.id](wStat(w.id, lv, !!evo));
      }catch(e){}
      if(!desc) desc = '点击武器图标可随时查看说明';
      if(!evo && typeof EVO !== 'undefined' && EVO[w.id] && EVO[w.id].needTxt) desc += ' ｜ 进化：' + EVO[w.id].needTxt;
      uiWrap(desc, W / 2, ty + 31, tw - 24, 13, 700, 10, 'rgba(255,255,255,0.86)', 'center', 2);
    }
    ctx.restore();
  }

  function v4613BannerBlocked(){
    const s = v4613StateOrNull();
    if(!s) return false;
    const c = s.classic;
    if(c && (c.stageBanner || c.rewardFx)) return true;
    if(typeof G !== 'undefined' && G && G.eventPop) return true;
    return false;
  }
  function v4613DrawActiveBanner(){
    const s = v4613StateOrNull();
    if(!s || !s.activeBanner) return;
    if(typeof MODE === 'undefined' || MODE !== 'playing' || v4613GameModal()) return;
    const b = s.activeBanner;
    const k = 1 - Math.max(0, b.life) / Math.max(0.01, b.dur);
    const fadeIn = Math.min(1, k * 6), fadeOut = Math.min(1, Math.max(0, b.life) * 3);
    const alpha = Math.min(fadeIn, fadeOut);
    const mob = W < 620;
    const cy = mob ? 234 : 164;
    const fs = mob ? Math.min(18, W * 0.047) : Math.min(26, W * 0.036);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 ' + fs + 'px ' + FONT;
    const tw = Math.min(W - 32, ctx.measureText(b.text).width + 44);
    const th = Math.max(34, fs + 18);
    const bx = W / 2 - tw / 2, by = cy - th / 2;
    const sc = 1 + (1 - Math.min(1, k * 8)) * 0.08;
    ctx.translate(W / 2, cy); ctx.scale(sc, sc); ctx.translate(-W / 2, -cy);
    ctx.fillStyle = 'rgba(13,10,26,0.9)';
    rr(bx, by, tw, th, th / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,102,0.72)'; ctx.lineWidth = 1.6;
    rr(bx, by, tw, th, th / 2); ctx.stroke();
    ctx.fillStyle = '#FFE9A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.text, W / 2, cy + 0.5, tw - 28);
    ctx.restore();
  }

  /* ---------------- 更新钩子：横幅队列 / 伤害数字降噪 / 武器提示超时 ---------------- */
  const __v4613V46Update = v46Update;
  v46Update = function(dt){
    try{
      const s = v4613StateOrNull();
      if(s && typeof G !== 'undefined' && G && typeof MODE !== 'undefined' && MODE === 'playing' && !s.paused && !v4613GameModal() && !(G.gemHint && G.gemHint.modal)){
        if(s.activeBanner){
          s.activeBanner.life -= dt;
          if(s.activeBanner.life <= 0) s.activeBanner = null;
        }
        if(!s.activeBanner && s.bannerQ && s.bannerQ.length && !v4613BannerBlocked()){
          const it = s.bannerQ.shift();
          s.activeBanner = { text:it.text, dur:it.dur || 2.4, life:it.dur || 2.4 };
        }
        if(s.hurtFlash){ s.hurtFlash.life -= dt; if(s.hurtFlash.life <= 0) s.hurtFlash = null; }
        if(s.weaponDetail && v4613Now() > s.weaponDetail.until) s.weaponDetail = null;
        if(s.lowHpToastT) s.lowHpToastT = Math.max(0, s.lowHpToastT - dt);
        // 后段同屏伤害数字上限（低性能 10 条 / 正常 22 条），保留最新的数字，避免输出对象继续膨胀
        if(G.texts && G.texts.length > 14){
          let budget = (typeof perfLow === 'function' && perfLow()) ? 10 : 22;
          const kept = [];
          for(let i = G.texts.length - 1; i >= 0; i--){
            const t = G.texts[i];
            const isDmg = t && typeof t.text === 'string' && /^(弱点\s*)?\d+$/.test(t.text);
            if(!isDmg){ kept.push(t); continue; }
            if(budget > 0){ budget--; kept.push(t); }
          }
          if(kept.length !== G.texts.length) G.texts = kept.reverse();
        }
      }
      if(typeof MODE !== 'undefined' && (MODE === 'over' || MODE === 'win') && G){
        G._v4613AutoPausePending = false;
      }
    }catch(err){}
    return __v4613V46Update.apply(this, arguments);
  };

  /* ---------------- HUD 叠加钩子 ---------------- */
  const __v4613DrawBattleHud = v46DrawBattleHud;
  v46DrawBattleHud = function(){
    const r = __v4613DrawBattleHud.apply(this, arguments);
    try{
      if(typeof MODE !== 'undefined' && MODE === 'playing' && typeof G !== 'undefined' && G && G.player){
        if(!v4613GameModal()){
          if(!compactBattle()) v4613DrawActiveBanner();
          if(!v4613SimpleMode()){
            if(!compactBattle()) v4613DrawStatusRings();
            if(!G.v45) v4613DrawWeaponBar();
          } else {
            // 简洁模式仍保留头顶血条与阶段条，仅隐藏武器栏/统计面板/额外徽章
          }
        }
      }
    }catch(err){ console.warn('[V4.6.13 hud overlay]', err); }
    return r;
  };

  // 武器栏点击查看详情（捕获阶段早于画布 click）
  window.addEventListener('pointerdown', function(e){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing' || typeof G === 'undefined' || !G || G.v45 || !G.player) return;
      const s = v4613StateOrNull();
      if(!s || s.paused || v4613GameModal()) return;
      const p = (typeof v46EvtPos === 'function') ? v46EvtPos(e) : null;
      if(!p) return;
      // V4.6.15：点「升级待选」胶囊才打开手动三选一，不自动替玩家选卡
      const pc = v4615PendingRect();
      if(pc && G.pendingLv > 0 && pointInRect(p, pc)){
        if(window.v4615OpenPending()){
          if(typeof v46StopEvt === 'function') v46StopEvt(e); else { e.preventDefault(); e.stopPropagation(); }
        }
        return;
      }
      const m = v4613WeaponBarMetrics();
      if(!pointInRect(p, { x:m.x, y:m.y, w:m.w, h:m.h })) return;
      for(let i = 0; i < 4; i++){
        const bx = m.x + m.pad + i * (m.sw + m.gap), by = m.y + m.pad;
        if(pointInRect(p, { x:bx, y:by, w:m.sw, h:m.sw }) && G.player.weapons && G.player.weapons[i]){
          s.weaponDetail = { id:G.player.weapons[i].id, until:v4613Now() + 3500 };
          if(typeof v46StopEvt === 'function') v46StopEvt(e); else { e.preventDefault(); e.stopPropagation(); }
          try{ if(typeof sfx === 'function') sfx('pick'); }catch(err){}
          return;
        }
      }
    }catch(err){}
  }, true);

  /* ---------------- 旧版底部武器栏隐藏标记（新版图标+等级栏接管） ---------------- */
  window.v4613HideLegacyWeaponBar = function(){
    try{ return !!(typeof G !== 'undefined' && G && !G.v45 && typeof MODE !== 'undefined' && MODE === 'playing'); }catch(e){ return false; }
  };

  /* ---------------- 结算页加深遮罩，避免世界里的互动文字透到标题后面 ---------------- */
  try{
    if(typeof drawEndScreen === 'function'){
      const __v4613DrawEndScreen = drawEndScreen;
      drawEndScreen = function(win){
        try{ ctx.save(); ctx.fillStyle = 'rgba(8,6,18,0.58)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }catch(e){}
        return __v4613DrawEndScreen.apply(this, arguments);
      };
    }
  }catch(e){}

  /* ---------------- drawAll 包装：暂停归一 + 屏幕反馈 + 结算默认焦点 ---------------- */
  function v4613DrawEndFocus(){
    try{
      if(typeof MODE === 'undefined' || (MODE !== 'over' && MODE !== 'win')) return;
      if(typeof G === 'undefined' || !G || G.v45) return;
      if(v4613GameModal()) return;
      if(typeof overBtn !== 'function') return;
      const b = overBtn();
      const pulse = 0.5 + 0.5 * Math.sin(v4613Now() / 260);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,234,140,' + (0.5 + 0.45 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 3; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -v4613Now() / 42;
      rr(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 22); ctx.stroke();
      ctx.setLineDash([]);
      const touch = ('ontouchstart' in window) || W < 700;
      if(!touch){
        const txt = 'Enter ↵ 再来一局（默认焦点）';
        ctx.font = '800 10.5px ' + FONT;
        const tw = ctx.measureText(txt).width + 20, th = 20;
        let tx = b.x + b.w + 12, ty = b.y + b.h / 2 - th / 2;
        if(tx + tw > W - 10){ tx = b.x - 12 - tw; }
        if(tx >= 10){
          ctx.fillStyle = 'rgba(15,12,28,0.92)'; rr(tx, ty, tw, th, 10); ctx.fill();
          ctx.strokeStyle = 'rgba(255,226,122,0.7)'; ctx.lineWidth = 1.2; rr(tx, ty, tw, th, 10); ctx.stroke();
          ctx.fillStyle = '#FFE27A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(txt, tx + tw / 2, ty + th / 2 + 0.5);
        }
      }
      ctx.restore();
    }catch(err){}
  }
  const __v4613DrawAll = drawAll;
  drawAll = function(){
    try{ v4613NormalizePauseWithModal(); }catch(e){}
    const r = __v4613DrawAll.apply(this, arguments);
    try{ v4613DrawScreenFx(); }catch(e){}
    /* v4.6.39: 去掉结算页金色虚线焦点框与 Enter 气泡（Enter 快捷键仍保留） */
    try{ v4615DrawPendingChip(); }catch(e){}
    return r;
  };

  // 结算页 Enter 直接再来一局（v45 剧情结算保留原逻辑；弹窗存在时不抢）
  window.addEventListener('keydown', function(e){
    try{
      if(!e || e.repeat) return;
      const k = String(e.key || '').toLowerCase();
      if(k !== 'enter') return;
      if(typeof MODE === 'undefined' || (MODE !== 'over' && MODE !== 'win')) return;
      if(typeof G === 'undefined' || !G || G.v45) return;
      if(v4613GameModal()) return;
      if(typeof quickStartGame === 'function'){
        if(typeof v46StopEvt === 'function') v46StopEvt(e); else { e.preventDefault(); e.stopImmediatePropagation(); }
        quickStartGame(true);
      }
    }catch(err){}
  }, true);

  /* ---------------- startGame 包装：初始武器 / 目标横幅 / 清理队列 ---------------- */
  const __v4613StartGame = startGame;
  startGame = function(){
    const r = __v4613StartGame.apply(this, arguments);
    try{
      if(typeof G === 'undefined' || !G) return r;
      const s = v4613StateOrNull();
      G._v4613AutoPausePending = false;
      G.banners.length = 0;
      if(s){
        s.bannerQ = [];
        s.activeBanner = null;
        s.modalQueue = [];
        s.deathCause = null;
        s.dmgLog = [];
        s.hurtFlash = null;
        s.lastHurt = null;
        s.weaponDetail = null;
        s.lowHpT = 0;
        s.lowHpToastT = 0;
        s._lowHpLastSfx = 0;
      }
      if(G.player && !G.v45){
        try{
          let wid = (typeof PROF !== 'undefined' && PROF && typeof PROF.startWeapon === 'string' && WEAPONS[PROF.startWeapon]) ? PROF.startWeapon : 'slipper';
          if(G.player.weapons && G.player.weapons[0] && wid !== 'slipper'){
            G.player.weapons[0].id = wid;
            G.player.weapons[0].lvl = 1;
            G.player.weapons[0].t = 0.15;
            G.player.weapons[0].evolved = false;
            G.usedWeapons = G.usedWeapons || [];
            if(G.usedWeapons.indexOf(wid) < 0) G.usedWeapons.unshift(wid);
          }
        }catch(e2){}
      }
      /* V4.6.16：开局目标统一由顶部目标胶囊 + 阶段条 + 阶段横幅承担，不再额外弹横幅占屏 */
      if(s && s.classic && s.classic.active && typeof v46ClassicEnabled === 'function' && v46ClassicEnabled()){
        s.bannerQ = [];
      }
      G._v4615PendingOpens = 0;
      G._v4615PendingPicks = 0;
    }catch(err){ console.warn('[V4.6.13 startGame hook]', err); }
    return r;
  };

  /* ---------------- V4.6.15 开局体验：强化卡不再自动选 / 不再强制弹窗，改为「升级待选」新提示胶囊 ---------------- */
  function v4615HypeActive(){
    try{
      const s = v4613StateOrNull();
      return !!(s && s.hype && s.hype.earlyT > 0);
    }catch(e){ return false; }
  }
  function v4615PendingCount(){
    try{ return (typeof G !== 'undefined' && G && G.pendingLv > 0) ? Math.floor(G.pendingLv) : 0; }catch(e){ return 0; }
  }
  function v4615PendingRect(){
    try{
      const m = v4613WeaponBarMetrics();
      const w = m.mob ? Math.min(184,W-148) : 200, h = 48;
      let x = W / 2 - w / 2;
      if(m.mob){
        try{
          const sk = (typeof skillBtnRect === 'function') ? skillBtnRect() : null;
          if(sk && typeof sk.cx === 'number' && typeof sk.r === 'number'){
            const maxRight = sk.cx - sk.r - 10;
            if(x + w > maxRight) x = Math.max(8, maxRight - w);
          }
        }catch(e){}
      }
      const y = Math.max(68, m.y - h - 12);
      return { x:x, y:y, w:w, h:h };
    }catch(e){ return null; }
  }
  window.v4614DeferLevelUp = function(){
    // 由 gainXp 调用：试用期狂暴内升级不自动弹强化卡，改为进入 HUD「升级待选」胶囊；玩家自己点开手动三选一，不再自动选卡
    return v4615HypeActive();
  };
  window.v4615OpenPending = function(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing') return false;
      if(typeof G === 'undefined' || !G || G.v45 || !G.player) return false;
      if(!(G.pendingLv > 0)) return false;
      const s = v4613StateOrNull();
      if(!s || s.modal || s.paused) return false;
      if(typeof openLevelUp !== 'function') return false;
      G._v4615PendingOpens = (G._v4615PendingOpens || 0) + 1;
      openLevelUp();
      try{ if(typeof sfx === 'function') sfx('pick'); }catch(e){}
      return true;
    }catch(e){ return false; }
  };
  function v4615DrawPendingChip(){
    try{
      if(typeof MODE === 'undefined' || MODE !== 'playing') return;
      if(typeof G === 'undefined' || !G || G.v45 || !G.player) return;
      const n = v4615PendingCount(); if(n <= 0) return;
      const s = v4613StateOrNull();
      if(!s || s.modal || s.paused) return;
      const r = v4615PendingRect(); if(!r) return;
      const now = v4613Now();
      const pulse = 0.5 + 0.5 * Math.sin(now / 180);
      const hype = v4615HypeActive();
      ctx.save();
      // 新提示类型「升级待选胶囊」：金色呼吸描边 + 升级徽章 + 可点击文案，不暂停战斗
      ctx.shadowColor = 'rgba(255,196,64,' + (0.32 + 0.36 * pulse).toFixed(3) + ')';
      ctx.shadowBlur = 8 + pulse * 8;
      const bg = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
      bg.addColorStop(0, 'rgba(31,20,52,0.96)');
      bg.addColorStop(1, hype ? 'rgba(70,38,12,0.96)' : 'rgba(42,28,62,0.96)');
      ctx.fillStyle = bg; rr(r.x, r.y, r.w, r.h, r.h / 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,210,63,' + (0.68 + 0.32 * pulse).toFixed(3) + ')';
      ctx.lineWidth = 2; rr(r.x, r.y, r.w, r.h, r.h / 2); ctx.stroke();
      // 左侧「升」徽章
      const icx = r.x + 19, icy = r.y + r.h / 2;
      const ig = ctx.createLinearGradient(icx - 10, icy - 10, icx + 10, icy + 10);
      ig.addColorStop(0, '#FFE066'); ig.addColorStop(1, '#FF8A00');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(icx, icy, 11, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#2A1300'; ctx.font = '900 10.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('升', icx, icy + 0.5);
      // 主文案
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE9A8'; ctx.font = '900 ' + (r.w > 185 ? 12.5 : 12) + 'px ' + FONT;
      ctx.fillText('升级待选 ×' + n, r.x + 35, icy - 0.5);
      // 右侧行动提示（轻微呼吸箭头）
      const bob = Math.sin(now / 180) * 1.8;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7FF3FF'; ctx.font = '800 ' + (r.w > 185 ? 10.5 : 10) + 'px ' + FONT;
      ctx.fillText('点此选卡 ›', r.x + r.w - 11 + bob, icy - 0.5);
      ctx.restore();
    }catch(err){}
  }

  window.v4613Debug = {
    weaponMetrics: v4613WeaponBarMetrics,
    ringCoords: v4613StatusRingCoords,
    simpleMode: v4613SimpleMode,
    banner: function(){ const s = v4613StateOrNull(); return s ? { q:(s.bannerQ || []).slice(), active:s.activeBanner || null } : null; },
    pendingChip: function(){
      const g = (typeof G !== 'undefined') ? G : null, s = v4613StateOrNull();
      return {
        active: v4615HypeActive(),
        hypeLeft: (s && s.hype) ? Number((s.hype.earlyT || 0).toFixed(2)) : 0,
        count: v4615PendingCount(),
        pendingLv: (g && g.pendingLv) || 0,
        opens: (g && g._v4615PendingOpens) || 0,
        rect: v4615PendingRect(),
        autoPicks: 0,
        tutLevelup: !!(g && g.tutLevelup),
        firstUpgrade: !!(s && s.flags && s.flags.firstUpgrade),
        nextFateT: (s && s.nextFateT) ? Number(s.nextFateT.toFixed(2)) : null,
        fateOffers: (s && s.fateOffers) || 0
      };
    },
    openPending: function(){ return window.v4615OpenPending(); },
    prepRects: function(){ try{ return prepRects(); }catch(e){ return null; } },
    state: function(){
      const s = v4613StateOrNull(), g = (typeof G !== 'undefined') ? G : null;
      return {
        mode: (typeof MODE !== 'undefined') ? MODE : null,
        modal: (s && s.modal) ? s.modal.type : null,
        paused: !!(s && s.paused),
        pending: !!(g && g._v4613AutoPausePending),
        pausedByBlur: !!(g && g.pausedByBlur),
        pauseConfirm: (typeof pauseConfirm !== 'undefined') ? !!pauseConfirm : null,
        queue: (s && s.modalQueue) ? s.modalQueue.length : 0,
        bannerActive: (s && s.activeBanner) ? s.activeBanner.text : null,
        bannerQ: (s && s.bannerQ) ? s.bannerQ.map(function(x){ return x.text; }) : [],
        weaponDetail: (s && s.weaponDetail) ? s.weaponDetail : null,
        deathCause: s ? (s.deathCause || null) : null,
        hp: (g && g.player) ? g.player.hp : null,
        maxHp: (g && g.player) ? g.player.maxHp : null,
        cappedEnemyCap: (typeof enemyCap === 'function') ? enemyCap() : null,
        autoLow: (typeof AUTO_LOW !== 'undefined') ? AUTO_LOW : null,
        autoLow2: (typeof AUTO_LOW2 !== 'undefined') ? AUTO_LOW2 : null
      };
    },
    setSimple: function(v){ try{ const st = getSet(); st.simpleMode = !!v; saveProf(); return st.simpleMode; }catch(e){ return false; } },
    simulateBlur: function(){ try{ window.dispatchEvent(new Event('blur')); return true; }catch(e){ return false; } },
    resume: function(){
      try{
        if(typeof G !== 'undefined' && G){ G._v4613AutoPausePending = false; G.pausedByBlur = false; }
        const s = v4613StateOrNull(); if(s){ s.paused = false; }
        if(typeof MODE !== 'undefined' && MODE === 'paused') MODE = 'playing';
        return true;
      }catch(e){ return false; }
    },
    pushBanner: function(t){ try{ banner(String(t)); return true; }catch(e){ return false; } },
    pushText: function(o){ try{ pushText(o); return true; }catch(e){ return false; } },
    pushPart: function(o){ try{ pushPart(o); return true; }catch(e){ return false; } },
    pushRing: function(o){ try{ pushRing(o); return true; }catch(e){ return false; } },
    lowHp: function(k){
      try{
        const s = v4613StateOrNull(), p = (typeof G !== 'undefined' && G) ? G.player : null; if(!p) return false;
        p.hp = Math.max(1, Math.round(p.maxHp * (typeof k === 'number' ? k : 0.2)));
        if(s){ s.hurtFlash = { ang:0.2, life:0.7, dur:0.75, dmg:12 }; s.lowHpToastT = 0; }
        return true;
      }catch(e){ return false; }
    }
  };

  // 开局及阶段切换的引导文案：只补一次，不覆盖原提示
  try{
    if(typeof v46OnRunStart === 'function'){
      const __v4613OnRunStart = v46OnRunStart;
      v46OnRunStart = function(game, modeTag){
        const r = __v4613OnRunStart.apply(this, arguments);
        try{
          if(game && game.v46 && game.v46.classic && game.v46.classic.active){
            game.v46.goalText = '活过 4:30，击败终极周一「最后的加班」';
          }
        }catch(e){}
        return r;
      };
    }
  }catch(e){}
})();