/* ==========================================================================
 * V4.6.16 玩家体验优化 —— 06_v4616.js
 * P0: 统一模式配置 / 广告与账号云端边界
 * P1: 非阻断新手教学 / 手机 HUD 安全区 / 剧情地图与路线适配 / 随机秘境检查点续玩
 * P2: Boss 连战三选一 / 秘境分支路线 / 剧情机制模板 / 怪物 UI 分级 / 结算构筑复盘
 * 设计：尽量通过运行时包装接入，不删除既有系统；所有新状态按 run / 存档版本隔离
 * ========================================================================== */
const V4616_VERSION = '4.6.17';
const V4616_SCHEMA_VERSION = 4616;
const V4616_SAVE = { tutorialKey:'abs_v4616_tutorial_v1', guestId:'abs_v4616_guest_id_v1', challenges:'abs_v4616_friend_challenges_v1', analytics:'abs_v4616_analytics_v1' };

/* ---------------- 基础工具 ---------------- */
function v4616NowMs(){ try{ return performance.now(); }catch(e){ return Date.now(); } }
function v4616DeepClone(o){ try{ return JSON.parse(JSON.stringify(o)); }catch(e){ return null; } }
function v4616SafeJson(key, fallback){
  try{ const raw = localStorage.getItem(key); if(!raw) return fallback; const v = JSON.parse(raw); return (v && typeof v === 'object') ? v : fallback; }catch(e){ return fallback; }
}
function v4616SaveJson(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); return true; }catch(e){ return false; } }

/* 安全区：通过一次性隐藏探针读取 env(safe-area-inset-*)，用于刘海屏 / 底部手势区 */
let __v4616SafeCache = { at:0, val:{ top:0, right:0, bottom:0, left:0 } };
function v4616SafeInsets(){
  // resize() and the mini host have already removed the unsafe edges.
  return {top:0,right:0,bottom:0,left:0};
}
function v4616HudLayout(){
  const ins = v4616SafeInsets();
  const mob = (typeof W === 'number') && W < 620;
  const s = (typeof v46State === 'function') ? v46State() : null;
  const classicActive = !!(s && s.classic && s.classic.active && typeof MODE !== 'undefined' && MODE === 'playing');
  const simple = !!(typeof G !== 'undefined' && G && !G.v45 && G.retention && G.retention.simpleHud && G.t < (G.retention.simpleHudUntil || 12));
  const stripY = mob ? (simple ? 128 : 153) : 65;
  const stripH = mob ? 19 : 22;
  const stripBottom = stripY + stripH;
  const belowStrip = classicActive ? stripBottom + 6 : 0;
  return {
    mob, safeTop:ins.top, safeBottom:ins.bottom, simpleHud:simple, classicActive,
    classicStripY:stripY, classicStripH:stripH, classicStripBottom:stripBottom,
    bannerTop: classicActive ? (mob ? stripBottom + 6 : 92) : (mob ? 152 : 92),
    tipsTop: mob ? (classicActive ? belowStrip : (simple ? 114 : 154)) : (classicActive ? 92 : 84),
    protectionY: mob ? (classicActive ? belowStrip : (simple ? 114 : 154)) : (classicActive ? 92 : 84)
  };
}
function v4616ProtectionExpanded(){
  try{
    if(typeof G === 'undefined' || !G || G.v45 || !G.player) return false;
    if(!(G.retention && G.retention.newbie) || !(G.retention.graceUntil > G.t)) return false;
    return G.t < 4.6 || !!(G.v4616ProtectionShowUntil && G.t < G.v4616ProtectionShowUntil);
  }catch(e){ return false; }
}
function v4616ActiveTipCount(){
  try{
    if(typeof MODE === 'undefined' || MODE !== 'playing') return 0;
    const now = v4616NowMs();
    return (V4616_UI.tips || []).filter(function(t){ return t && t.until > now; }).length;
  }catch(e){ return 0; }
}
/* 顶部居中信息栈的起始 Y：新手保护条（展开态）优先，其次提示胶囊，再往下才是阶段奖励条/阶段横幅，避免互相压盖 */
function v4616HudTipsBaseY(){
  const lay = v4616HudLayout();
  let y = lay.tipsTop;
  if(typeof MODE !== 'undefined' && MODE === 'playing' && v4616ProtectionExpanded()) y += 30;
  return y;
}
function v4616HudStackY(){
  let y = v4616HudTipsBaseY();
  if(typeof MODE !== 'undefined' && MODE === 'playing') y += v4616ActiveTipCount() * 30;
  return y;
}

/* ---------------- 存档版本 / 失败安全 ---------------- */
function v4616EnsureProfileSchema(){
  try{
    if(typeof PROF === 'undefined' || !PROF || typeof PROF !== 'object') return;
    if(!PROF.saveSchemaVersion || PROF.saveSchemaVersion < V4616_SCHEMA_VERSION){
      try{ localStorage.setItem('abs_save_bak_v4615', JSON.stringify(PROF)); }catch(e){}
      PROF.saveSchemaVersion = V4616_SCHEMA_VERSION;
      try{ saveProf(); }catch(e){}
    }
    if(!PROF.v4616Tut) v4616TutStore(true);
    if(!PROF.v4616Activity) PROF.v4616Activity = { days:{}, totalRuns:0 };
  }catch(e){ console.warn('[v4616 schema]', e); }
}

/* ---------------- 教学：按项记录 + 兼容旧存档 + 可重置 ---------------- */
function v4616FirstRunDoneLegacy(){
  try{ if(typeof v46FirstRunInfo === 'function'){ const d = v46FirstRunInfo(); return !!(d && d.tutDone); } }catch(e){}
  return false;
}
function v4616TutStore(initWrite){
  const prof = (typeof PROF !== 'undefined' && PROF) ? PROF : null;
  if(!prof) return { version:1, replay:false, items:{ gem:false, levelup:false, fate:false, protection:false }, updatedAt:0 };
  let t = prof.v4616Tut;
  if(!t || typeof t !== 'object' || t.version !== 1){
    const legacyDone = v4616FirstRunDoneLegacy();
    const legacy = (prof.tut && typeof prof.tut === 'object') ? prof.tut : {};
    t = {
      version: 1, replay:false, updatedAt: Date.now(),
      items: {
        gem: !!(legacyDone || legacy.gem),
        levelup: !!(legacyDone || legacy.levelup),
        fate: !!(legacyDone || legacy.fate || legacy.fateCard),
        protection: !!legacyDone
      }
    };
    prof.v4616Tut = t;
    if(initWrite) try{ saveProf(); }catch(e){}
  }
  if(!t.items || typeof t.items !== 'object') t.items = {};
  ['gem','levelup','fate','protection'].forEach(function(k){ if(typeof t.items[k] !== 'boolean') t.items[k] = false; });
  return t;
}
function v4616TutDone(id){ const t = v4616TutStore(false); return !!(t && t.items && t.items[id]); }
function v4616TutMark(id){
  try{
    const t = v4616TutStore(false);
    let changed = false;
    if(t && t.items && !t.items[id]){ t.items[id] = true; t.updatedAt = Date.now(); changed = true; }
    if(typeof PROF !== 'undefined' && PROF){ if(!PROF.tut || typeof PROF.tut !== 'object') PROF.tut = {}; if(!PROF.tut[id]){ PROF.tut[id] = true; changed = true; } }
    if(changed) try{ saveProf(); }catch(e){}
  }catch(e){}
}
function v4616ResetTutorial(){
  try{
    if(typeof PROF !== 'undefined' && PROF){
      PROF.tut = {};
      PROF.v4616Tut = { version:1, replay:true, updatedAt:Date.now(), items:{ gem:false, levelup:false, fate:false, protection:false } };
      try{ saveProf(); }catch(e){}
    }
    if(typeof v46Toast === 'function') v46Toast('教学已重置 · 下一局按项重新提示', '#7FF3FF');
    return true;
  }catch(e){ return false; }
}
function v4616TutorialActiveFor(id){
  // 新玩家第一次运行，或玩家在设置中主动重置了教学，且该项尚未完成
  if(v4616TutDone(id)) return false;
  try{
    const first = typeof v46FirstRunInfo === 'function' ? v46FirstRunInfo() : null;
    const isNew = first && !first.tutDone;
    const replay = !!(PROF && PROF.v4616Tut && PROF.v4616Tut.replay);
    return !!(isNew || replay);
  }catch(e){ return !v4616TutDone(id); }
}
function v4616TutStateForRun(){
  try{
    if(typeof G === 'undefined' || !G) return null;
    if(!G.v4616TutRun) G.v4616TutRun = { gemShown:false, levelShown:false, levelOpened:false, fateHinted:false, protectionSeenAt:0 };
    return G.v4616TutRun;
  }catch(e){ return null; }
}

/* ---------------- 模式配置单一来源（P0 BUG-01） ---------------- */
function v4616BuildModeConfig(){
  const classic = (typeof V46_CLASSIC !== 'undefined' && V46_CLASSIC) ? V46_CLASSIC : { totalTime:270, bossStart:270, stages:[1,2,3,4,5,6] };
  const total = Math.round(classic.totalTime || 270);
  return {
    normal: {
      id:'normal', name:'正常上班', duration:total, bossAt:Math.round(classic.bossStart || total), stageCount:(classic.stages || []).length || 6,
      bossName:'终极周一 · 最后的加班', bossId:'monday_final', endlessAfterBoss:false,
      timeText: total + ' 秒 · ' + ((classic.stages || []).length || 6) + ' 阶段 + 终极 BOSS',
      goal:'活过 ' + total + ' 秒（' + ((classic.stages || []).length || 6) + ' 个阶段），击败终极周一「最后的加班」',
      desc:'经典模式：6 大阶段 ' + total + ' 秒迎战终极 BOSS「终极周一 · 最后的加班」，击败他就算通关。'
    },
    endless: {
      id:'endless', name:'无尽加班', duration:150, bossAt:150, stageCount:0, bossName:'周一', bossId:'monday', endlessAfterBoss:true,
      timeText:'150 秒 + BOSS → 无尽加班', goal:'活过 150 秒并击败 BOSS「周一」，之后进入无尽加班尽可能存活', endlessNote:'无固定结束时间',
      desc:'经典模式：150 秒迎战 BOSS「周一」；击败后开启无尽加班，挑战更高轮次与分数。'
    },
    hell: {
      id:'hell', name:'地狱周一', duration:150, bossAt:150, stageCount:0, bossName:'强化版周一', bossId:'monday', endlessAfterBoss:false,
      timeText:'150 秒 + 强化 BOSS', goal:'活过 150 秒，击败强化版 BOSS「周一」（更多弹幕、更高伤害）',
      desc:'经典模式：150 秒迎战强化版 BOSS「周一」，怪潮更凶、弹幕更密，奖励金币 ×1.5。'
    },
    rich: {
      id:'rich', name:'暴富模式', duration:150, bossAt:150, stageCount:0, bossName:'周一', bossId:'monday', endlessAfterBoss:false,
      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，边打边赚金币（B 打开临时强化商店）',
      desc:'经典模式：150 秒迎战 BOSS「周一」，金币 ×3、宝箱加速，B 键打开临时强化商店。'
    },
    moyu: {
      id:'moyu', name:'摸鱼挑战', duration:150, bossAt:150, stageCount:0, bossName:'周一', bossId:'monday', endlessAfterBoss:false,
      timeText:'150 秒 + BOSS', goal:'活过 150 秒并击败 BOSS「周一」，边走边赚金币（每存活 10 秒 +G3）',
      desc:'经典模式：150 秒迎战 BOSS「周一」，每存活 10 秒 +G3，摸鱼也能变强。'
    },
    daily: {
      id:'daily', name:'每日挑战', duration:150, bossAt:150, stageCount:0, bossName:'周一', bossId:'monday', endlessAfterBoss:false,
      timeText:'150 秒 + BOSS（固定种子）', goal:'在今日固定规则下活过 150 秒并击败 BOSS「周一」，刷新每日最佳成绩',
      desc:'每日固定种子与规则，150 秒迎战 BOSS「周一」，全服同题挑战。'
    }
  };
}
let V4616_MODE_CONFIG = v4616BuildModeConfig();
function getModeConfig(modeId){
  const id = modeId || (typeof G !== 'undefined' && G && G.modeId) || (typeof prof !== 'undefined' && PROF && PROF.mode) || 'normal';
  return V4616_MODE_CONFIG[id] || V4616_MODE_CONFIG.normal;
}
function v4616ModeGoal(modeId){ return getModeConfig(modeId).goal; }
function v4616BossAt(modeId){ return getModeConfig(modeId).bossAt; }
function v4616ModeDuration(modeId){ return getModeConfig(modeId).duration; }
function v4616SyncModeMeta(){
  try{
    V4616_MODE_CONFIG = v4616BuildModeConfig();
    ['normal','endless','hell','rich','moyu'].forEach(function(id){
      const cfg = V4616_MODE_CONFIG[id];
      if(typeof MODE_META !== 'undefined' && MODE_META && MODE_META[id]) MODE_META[id].time = cfg.timeText;
      if(typeof GAME_MODES !== 'undefined' && Array.isArray(GAME_MODES)){
        const gm = GAME_MODES.find(function(m){ return m && m.id === id; });
        if(gm) gm.desc = cfg.desc;
      }
    });
    // 基线非经典模式 BOSS 事件在 150s；经典普通模式由 V46_CLASSIC 接管，二者都来自同一配置对象
    if(typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)){
      const bossEv = EVENTS.find(function(e){ return e && e.key === 'boss'; });
      if(bossEv && V4616_MODE_CONFIG.hell) bossEv.t = V4616_MODE_CONFIG.hell.bossAt;
    }
  }catch(e){ console.warn('[v4616 syncModeMeta]', e); }
}
function v4616ModeGoalForEnd(win){
  try{
    if(typeof G !== 'undefined' && G && G.v45 && G.v45.result){
      const r = G.v45.result;
      if(r.kind === 'rush') return 'BOSS 连战：连续击破 ' + (r.total || 3) + ' 位 BOSS';
      if(r.kind === 'dungeon') return '随机秘境：清理 4 间房间并击败最终 BOSS';
      if(r.stageId) return '关卡目标：' + ((r.objectives || []).map(function(o){ return o.label; }).join(' / ') || '完成主线目标');
    }
    const cfg = getModeConfig(G && G.modeId);
    return '本局目标：' + cfg.goal;
  }catch(e){ return ''; }
}

/* 操作说明页：读取统一配置，显示每个模式时长 / 目标，并说明非阻断教学 */
function v4616DrawHelpPage(){
  drawBackBtn(); drawPageTitle('操作说明', '图文分组卡片 · 左右切换查看手机 / 网页操作');
  for(const tb of helpTabs()) uiButton(tb, tb.label, helpTab === tb.id ? 'goldline' : 'secondary', 13, { r: 11, noShadow: true });
  const modeLine = ['正常上班 ' + getModeConfig('normal').timeText, '无尽/地狱/暴富/摸鱼 ' + getModeConfig('hell').timeText].join('；');
  const groups = helpTab === 'touch' ? [
    ['模式时长与目标', modeLine + '。所有页面与倒计时共用同一配置，击败对应 BOSS 即通关（无尽模式可继续加班）。'],
    ['移动与自动攻击', '按住屏幕任意位置拖动移动；武器自动攻击最近敌人。首次经验豆只弹轻提示，不暂停战斗。'],
    ['升级三选一', '升级会累积为底部「升级待选」胶囊，点击后暂停并手动三选一，不会自动帮你选。'],
    ['绷不住与技能', '击杀积攒绷不住值，满 100% 自动强化；右下角圆形按钮释放角色专属技能。'],
    ['暂停与结算', '右上角暂停可随时暂停，切出页面会自动暂停。手机端边角已避开刘海与底部手势区。']
  ] : [
    ['模式时长与目标', modeLine + '。正常上班 6 阶段 ' + getModeConfig('normal').timeText + '；其他经典模式 ' + getModeConfig('hell').timeText + '。'],
    ['移动与确认', 'WASD / 方向键移动；空格 / 回车在菜单中确认；P 暂停 / 继续，M 静音。'],
    ['升级选择', '升级时按 1-3 或点击卡片选择强化；升级待选胶囊由玩家主动点开，不会自动选卡。'],
    ['技能与商店', 'E 释放角色专属技能；暴富模式按 B 打开临时强化商店；剧情/秘境/连战入口在「冒险」。'],
    ['系统键与调试', 'R 结算再来一局，Esc 返回上一级；F9 打开开发者调试面板（区分 Mock/真实/不可用）。']
  ];
  const top = 112, w = Math.min(680, W - 24), x = W / 2 - w / 2, bottom = helpGuideBtn().y - 10;
  const gap = 6, h = Math.min(80, (bottom - top - gap * (groups.length - 1)) / groups.length);
  for(let i = 0; i < groups.length; i++){
    const y = top + i * (h + gap);
    uiPanel(x, y, w, h, 14, { fill: 'rgba(35,31,60,0.9)', stroke: 'rgba(255,255,255,0.1)', lw: 1.4, noShadow: true });
    uiBadge(String(i + 1), x + 24, y + h / 2, 12, [UI.GOLD, UI.CYAN, UI.PURPLE, UI.PINK, UI.GREEN][i], 12);
    uiCenterText(groups[i][0], x + 46, y + h * 0.28, w - 64, 900, Math.min(14, h * 0.22), UI.TEXT, 'left');
    uiWrap(groups[i][1], x + 46, y + h * 0.44, w - 66, Math.min(15.5, h * 0.21), 600, Math.min(11.2, h * 0.165), UI.SUB, 'left', 2);
  }
  uiButton(helpGuideBtn(), '重看新手引导', 'secondary', 14);
}

/* ---------------- 埋点与平台边界（P0 OPS-01） ---------------- */
const V4616_ANALYTICS = { log:[], counts:{}, max:160 };
function v4616Track(name, payload){
  try{
    const ev = { name:String(name || 'unknown'), at:Date.now(), t: (typeof G !== 'undefined' && G && typeof G.t === 'number') ? Number(G.t.toFixed(2)) : null, mode: (typeof G !== 'undefined' && G) ? (G.modeId || (G.v45 ? (G.v45.mode || 'v45') : null)) : null, payload: payload || {} };
    V4616_ANALYTICS.log.push(ev); if(V4616_ANALYTICS.log.length > V4616_ANALYTICS.max) V4616_ANALYTICS.log.shift();
    V4616_ANALYTICS.counts[ev.name] = (V4616_ANALYTICS.counts[ev.name] || 0) + 1;
    if(typeof v46AnalyticsTrack === 'function'){
      try{ v46AnalyticsTrack('v4616_' + ev.name, Object.assign({ t:ev.t, mode:ev.mode }, payload || {})); }catch(e){}
    }
  }catch(e){}
}
function v4616AnalyticsSnapshot(){
  return { counts:Object.assign({}, V4616_ANALYTICS.counts), recent:V4616_ANALYTICS.log.slice(-40) };
}

function v4616GuestId(){
  let id = null; try{ id = localStorage.getItem(V4616_SAVE.guestId); }catch(e){}
  if(!id || typeof id !== 'string' || id.length < 8){
    id = 'guest_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    try{ localStorage.setItem(V4616_SAVE.guestId, id); }catch(e){}
  }
  return id;
}
function v4616DetectPlatform(){
  try{
    if(typeof wx !== 'undefined' && wx && typeof wx.getSystemInfoSync === 'function') return { platform:'wechat', label:'WeChatMiniGame' };
    if(typeof tt !== 'undefined' && tt && typeof tt.getSystemInfoSync === 'function') return { platform:'douyin', label:'DouyinMiniGame' };
  }catch(e){}
  return { platform:'web', label:'WebMock' };
}
const V4616_PLATFORM = {
  version: V4616_VERSION,
  logs: [],
  _log(level, action, data){
    const item = { at:Date.now(), level:level, action:action, data:data || {} };
    this.logs.push(item); if(this.logs.length > 120) this.logs.shift();
    return item;
  },
  detect(){ const d = v4616DetectPlatform(); return Object.assign({}, d, { userAgent: (typeof navigator !== 'undefined') ? navigator.userAgent : '' }); },
  /* 广告：Web 环境只有显式 Mock；微信/抖音原生 SDK 若接入但未配置广告位则标记 unavailable */
  ads: {
    status(){
      const d = v4616DetectPlatform();
      if(d.platform === 'wechat'){
        const hasSdk = (typeof wx !== 'undefined' && wx && typeof wx.createRewardedVideoAd === 'function');
        const unitId = (typeof window !== 'undefined' && window.__V4616_AD_UNIT_ID) ? String(window.__V4616_AD_UNIT_ID) : '';
        if(hasSdk && unitId) return { mode:'real', provider:'WeChatMiniGame', available:true };
        return { mode:'unavailable', provider:'WeChatMiniGame', available:false, reason: hasSdk ? '未配置广告位 ID（window.__V4616_AD_UNIT_ID）' : '微信广告 SDK 不可用' };
      }
      if(d.platform === 'douyin'){
        const hasSdk = (typeof tt !== 'undefined' && tt && typeof tt.createRewardedVideoAd === 'function');
        const unitId = (typeof window !== 'undefined' && window.__V4616_AD_UNIT_ID) ? String(window.__V4616_AD_UNIT_ID) : '';
        if(hasSdk && unitId) return { mode:'real', provider:'DouyinMiniGame', available:true };
        return { mode:'unavailable', provider:'DouyinMiniGame', available:false, reason: hasSdk ? '未配置广告位 ID（window.__V4616_AD_UNIT_ID）' : '抖音广告 SDK 不可用' };
      }
      return { mode:'mock', provider:'WebMock', available:true, reason:'网页/测试环境的模拟广告，不是实际广告' };
    },
    showRewardedVideo(opts){
      opts = opts || {};
      const scene = opts.scene || 'reward';
      const st = this.status();
      const reqId = 'ad_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 9999);
      V4616_PLATFORM._log('info', 'ad_request', { reqId, scene, mode:st.mode, provider:st.provider });
      v4616Track('ad_request', { scene, mode:st.mode, provider:st.provider });
      const done = function(completed){
        if(completed){
          V4616_PLATFORM._log('info', 'ad_completed', { reqId, scene, mode:st.mode, provider:st.provider });
          v4616Track('ad_completed', { scene, mode:st.mode, provider:st.provider, completed:true });
          if(typeof opts.onReward === 'function'){
            try{ opts.onReward({ reqId, scene, mode:st.mode, provider:st.provider, mock:st.mode === 'mock' }); }catch(e){}
            V4616_PLATFORM._log('info', 'reward_granted', { reqId, scene, mode:st.mode, provider:st.provider });
            v4616Track('reward_granted', { scene, mode:st.mode, provider:st.provider });
          }
        } else {
          V4616_PLATFORM._log('warn', 'ad_closed_incomplete', { reqId, scene, mode:st.mode, provider:st.provider });
          v4616Track('ad_closed', { scene, mode:st.mode, provider:st.provider, completed:false });
        }
        if(typeof opts.onClose === 'function'){ try{ opts.onClose({ completed:!!completed, reqId, scene }); }catch(e){} }
      };
      if(st.mode === 'mock'){
        // 仅通过既有 Mock 弹窗完整观看倒计时后发奖；中途关闭不发奖
        if(typeof v46OpenAdModal === 'function'){
          const s = (typeof v46State === 'function') ? v46State() : null;
          const needPause = !!(s && (typeof MODE !== 'undefined' && MODE === 'playing'));
          v46OpenAdModal(scene, function(){ done(true); }, { title:'模拟广告 [MOCK] · ' + scene, durMs: opts.durMs || 1800, onCancel: function(){ done(false); } });
          return { ok:true, mode:'mock', reqId, mocked:true };
        }
        // 没有弹窗环境时不能假装发奖
        try{ if(typeof opts.onError === 'function') opts.onError({ code:'MOCK_UNAVAILABLE', message:'模拟广告组件不可用' }); }catch(e){}
        return { ok:false, mode:'mock', reqId, error:'MOCK_UNAVAILABLE' };
      }
      if(st.mode === 'real'){
        try{
          const api = (typeof wx !== 'undefined' && wx.createRewardedVideoAd) ? wx : tt;
          const unitId = String(window.__V4616_AD_UNIT_ID);
          if(!this._realAd) this._realAd = api.createRewardedVideoAd({ adUnitId:unitId });
          const ad = this._realAd;
          const onClose = function(res){
            try{ ad.offClose(onClose); }catch(e){}
            const ok = !!(res && (res.isEnded || res.isEnded === undefined));
            done(ok);
          };
          ad.onClose(onClose);
          ad.show().catch(function(){ return ad.load().then(function(){ return ad.show(); }); }).catch(function(err){
            try{ ad.offClose(onClose); }catch(e){}
            V4616_PLATFORM._log('error', 'ad_error', { reqId, scene, mode:'real', message: String(err && err.message || err) });
            if(typeof opts.onError === 'function'){ try{ opts.onError({ code:'AD_SHOW_FAILED', message:String(err && err.message || err) }); }catch(e){} }
          });
          return { ok:true, mode:'real', reqId };
        }catch(e){
          if(typeof opts.onError === 'function'){ try{ opts.onError({ code:'AD_ERROR', message:String(e && e.message || e) }); }catch(err){} }
          return { ok:false, mode:'real', reqId, error:String(e && e.message || e) };
        }
      }
      V4616_PLATFORM._log('warn', 'ad_unavailable', { reqId, scene, reason:st.reason || 'unavailable' });
      if(typeof opts.onError === 'function'){ try{ opts.onError({ code:'AD_UNAVAILABLE', message:st.reason || '广告不可用' }); }catch(e){} }
      return { ok:false, mode:'unavailable', reqId, error:'AD_UNAVAILABLE', reason:st.reason };
    },
    showInterstitial(opts){
      opts = opts || {};
      const st = this.status();
      if(st.mode !== 'real'){
        V4616_PLATFORM._log('info', 'interstitial_skipped', { mode:st.mode, reason:st.reason || '非真实广告环境' });
        if(typeof opts.onClose === 'function'){ try{ opts.onClose({ completed:false, mode:st.mode, skipped:true }); }catch(e){} }
        return { ok:false, mode:st.mode, skipped:true, reason:'当前为 ' + st.mode + '，不展示真实插屏广告' };
      }
      try{
        const api = (typeof wx !== 'undefined' && wx.createInterstitialAd) ? wx : ((typeof tt !== 'undefined' && tt.createInterstitialAd) ? tt : null);
        if(!api) return { ok:false, mode:'unavailable', error:'INTERSTITIAL_UNAVAILABLE' };
        const ad = api.createInterstitialAd({ adUnitId:String(window.__V4616_AD_UNIT_ID) });
        if(opts.onClose) ad.onClose(opts.onClose);
        ad.show();
        return { ok:true, mode:'real' };
      }catch(e){
        if(typeof opts.onError === 'function') opts.onError(e);
        return { ok:false, mode:'real', error:String(e && e.message || e) };
      }
    }
  },
  /* 账号与存档：真实登录态委托既有 V4.2 云存档；游客明确标记本地 */
  accounts: {
    identity(){
      try{
        if(typeof V42_ACCOUNT !== 'undefined' && V42_ACCOUNT && V42_ACCOUNT.accessToken && typeof V42_ACCOUNT.publicUid !== 'undefined' && V42_ACCOUNT.publicUid){
          return { mode:'real', provider:'WebAccount', playerId:String(V42_ACCOUNT.publicUid), isGuest:false, cloudAvailable:true };
        }
      }catch(e){}
      return { mode:'local_test', provider:'GuestLocal', playerId:v4616GuestId(), isGuest:true, cloudAvailable:false, reason:'本地游客存档，未登录账号，云端同步不可用' };
    },
    async save(){
      const id = this.identity();
      if(id.mode === 'real' && typeof v42DoSyncSave === 'function'){
        try{ const r = await v42DoSyncSave('v4616_manual'); return { ok:!!(r && r.ok), status:(r && r.ok) ? 'synced' : (r && r.error ? 'error' : 'conflict_resolved'), mode:'real', provider:'WebAccount', revision:r && r.revision, error:r && r.error }; }catch(e){ return { ok:false, status:'error', mode:'real', provider:'WebAccount', error:String(e && e.message || e) }; }
      }
      return { ok:false, status:'unavailable', mode:id.mode, provider:id.provider, reason:id.reason || '云端不可用，已保存在本地' };
    },
    async load(){
      const id = this.identity();
      if(id.mode === 'real' && typeof v42Fetch === 'function'){
        try{ const c = await v42Fetch('/save'); return { ok:true, status:(c && c.exists) ? 'ok' : 'empty', mode:'real', provider:'WebAccount', revision:c && c.revision, exists:!!(c && c.exists), save:c && c.save }; }catch(e){ return { ok:false, status:'error', mode:'real', provider:'WebAccount', error:String(e && e.message || e) }; }
      }
      return { ok:false, status:'unavailable', mode:id.mode, provider:id.provider, reason:id.reason || '云端不可用，当前使用本地存档' };
    },
    async resolveConflict(localSave, cloudSave){
      // 复用既有 V4.2 冲突合并（按字段更新时间合并）；无云端时原样返回本地
      if(typeof v42MergeProf === 'function' && cloudSave) return { ok:true, status:'merged', save:v42MergeProf(localSave || {}, cloudSave), strategy:'newer_field_wins' };
      return { ok:false, status:'unavailable', save:localSave || null, reason:'未登录云端或云存档不可用' };
    }
  },
  /* 排行榜 / 好友挑战数据契约：本轮只做数据契约与本地测试，不伪造线上成绩 */
  leaderboard: {
    ruleVersion: V4616_VERSION,
    buildRecord(extra){
      const cfg = getModeConfig(typeof G !== 'undefined' && G ? G.modeId : 'normal');
      const p = (typeof G !== 'undefined' && G) ? G.player : null;
      const seed = (G && G.v45 && G.v45.dungeon && G.v45.dungeon.seed) || (G && G.v45 && G.v45.rush && G.v45.rush.seed) || (G && G.daily && G.daily.seed) || (G && G.seed) || 'local';
      const g = (typeof G !== 'undefined' && G) ? G : {};
      const rec = {
        challengeId: 'v4616_' + (g.modeId || 'normal') + '_' + String(seed).slice(0, 16),
        seed: String(seed), ruleVersion: V4616_VERSION, modeId: g.modeId || 'normal',
        duration: Math.round(g.t || 0), killCount: g.kills || 0, eliteKillCount: g.elitesKilled || 0,
        bossResult: (typeof MODE !== 'undefined' && MODE === 'win') ? 'win' : ((g.boss && g.boss.dead) ? 'kill' : 'not_reached'),
        score: Math.round(g.score || g.scoreRun || 0),
        createdAt: new Date().toISOString(), playerId: this.identity ? null : v4616GuestId()
      };
      try{ rec.playerId = V4616_PLATFORM.accounts.identity().playerId; }catch(e){ rec.playerId = v4616GuestId(); }
      // 简单完整度校验字段：客户端只做结构校验，不作为线上反作弊证明
      rec.checksum = 'v4616-' + [rec.ruleVersion, rec.modeId, rec.seed, rec.duration, rec.killCount, rec.eliteKillCount, rec.bossResult, rec.score].join('|');
      if(extra && typeof extra === 'object') Object.assign(rec, extra);
      return rec;
    },
    submitScore(record){
      const rec = record || this.buildRecord();
      const id = V4616_PLATFORM.accounts.identity();
      const list = v4616SafeJson(V4616_SAVE.challenges, { records:[] });
      list.records = Array.isArray(list.records) ? list.records.slice(-19) : [];
      list.records.push(rec); v4616SaveJson(V4616_SAVE.challenges, list);
      V4616_PLATFORM._log('info', 'leaderboard_local_record', { mode:id.mode, score:rec.score, challengeId:rec.challengeId });
      return { ok:true, status: id.mode === 'real' && id.cloudAvailable ? 'delegated_local_buffer' : 'local_test', backendAvailable:false, message: id.mode === 'real' ? '成绩已记录到本地缓冲，未接入线上排行榜提交' : '本地测试：未接入线上排行榜，成绩仅保存在本机', record:rec };
    },
    getFriendChallenges(){
      const list = v4616SafeJson(V4616_SAVE.challenges, { records:[] });
      return { status:'local_test', backendAvailable:false, message:'好友挑战暂不可用：当前仅本地模拟数据契约', records:(list.records || []) };
    },
    createChallenge(record){
      const rec = record || this.buildRecord();
      const challenge = {
        challengeId:'friend_' + rec.modeId + '_' + rec.seed + '_' + rec.ruleVersion,
        seed:rec.seed, ruleVersion:rec.ruleVersion, modeId:rec.modeId, duration:rec.duration,
        killCount:rec.killCount, eliteKillCount:rec.eliteKillCount, bossResult:rec.bossResult, score:rec.score,
        createdAt:rec.createdAt, playerId:rec.playerId, checksum:rec.checksum
      };
      const list = v4616SafeJson(V4616_SAVE.challenges, { records:[], challenges:[] });
      list.challenges = Array.isArray(list.challenges) ? list.challenges.slice(-9) : [];
      list.challenges.push(challenge); v4616SaveJson(V4616_SAVE.challenges, list);
      return { ok:true, status:'local_test', backendAvailable:false, message:'好友挑战码已生成为本地测试数据，未提交线上', challenge:challenge };
    },
    debugInfo(){
      const id = V4616_PLATFORM.accounts.identity();
      const st = V4616_PLATFORM.ads.status();
      return { platform:v4616DetectPlatform(), ads:st, account:id, cloud:{ available:!!id.cloudAvailable, status:id.cloudAvailable ? 'real (V4.2 登录态)' : 'unavailable (本地游客)' }, leaderboard:{ backendAvailable:false, status:'local_test', ruleVersion:V4616_VERSION } };
    }
  },
  debugInfo(){ return { platform:v4616DetectPlatform(), ads:this.ads.status(), account:this.accounts.identity(), cloud:{ available:!!this.accounts.identity().cloudAvailable }, leaderboard:{ backendAvailable:false, status:'local_test' }, logs:this.logs.slice(-30) }; },
  openDebugPanel(){ return v4616OpenDebugPanel(); }
};
/* 让排行榜 identity 引用稳定（对象字面量内 this 指向 leaderboard，需显式挂载） */
V4616_PLATFORM.leaderboard.identity = V4616_PLATFORM.accounts;

function v4616OpenDebugPanel(){
  try{
    let root = document.getElementById('v4616DebugRoot');
    if(!root){
      root = document.createElement('div'); root.id = 'v4616DebugRoot';
      root.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(6,5,16,0.82);display:flex;align-items:center;justify-content:center;padding:12px;font-family:"PingFang SC","Microsoft YaHei",sans-serif;';
      root.innerHTML = '<div style="width:min(680px,100%);max-height:92vh;overflow:auto;background:#15122B;color:#F7F4FF;border:1px solid rgba(168,85,247,.55);border-radius:16px;padding:14px;box-sizing:border-box;">'
        + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><div style="font-weight:900;color:#FFD23F;font-size:16px;flex:1;">V4.6.16 开发者调试面板</div><button data-act="close" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:#2A2548;color:#fff;font-weight:800;">关闭</button></div>'
        + '<div data-el="info" style="font-size:12px;line-height:1.65;"></div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;"><button data-act="mock_ok" style="padding:8px 10px;border-radius:8px;border:1px solid #FFD23F;background:#3A2D12;color:#FFE27A;font-weight:800;">模拟广告·完整观看→发奖</button><button data-act="mock_cancel" style="padding:8px 10px;border-radius:8px;border:1px solid #64748B;background:#1E293B;color:#E2E8F0;font-weight:800;">模拟广告·中途关闭→不发奖</button><button data-act="refresh" style="padding:8px 10px;border-radius:8px;border:1px solid #8B6CFF;background:#2B224E;color:#E9E3FF;font-weight:800;">刷新日志</button></div>'
        + '<div data-el="log" style="font-family:Consolas,monospace;font-size:11px;line-height:1.55;white-space:pre-wrap;background:#0D0B1D;border-radius:10px;padding:10px;max-height:44vh;overflow:auto;"></div></div>';
      root.addEventListener('click', function(ev){
        const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null; if(!btn) return;
        const act = btn.getAttribute('data-act');
        if(act === 'close'){ root.style.display = 'none'; return; }
        if(act === 'refresh'){ v4616RenderDebugPanel(); return; }
        if(act === 'mock_ok' || act === 'mock_cancel'){
          const res = V4616_PLATFORM.ads.showRewardedVideo({ scene:'debug_panel', durMs:800, onReward:function(){ V4616_PLATFORM._log('info','debug_reward_received',{}); }, onClose:function(){ v4616RenderDebugPanel(); } });
          if(!res || !res.ok){ V4616_PLATFORM._log('warn','debug_ad_not_shown',{ res:res }); v4616RenderDebugPanel(); }
          else if(act === 'mock_cancel'){ setTimeout(function(){ try{ if(typeof v46AdCancel === 'function') v46AdCancel(); }catch(e){} v4616RenderDebugPanel(); }, 260); }
          return;
        }
      });
      document.body.appendChild(root);
    } else { root.style.display = 'flex'; }
    v4616RenderDebugPanel();
    return true;
  }catch(e){ return false; }
}
function v4616RenderDebugPanel(){
  try{
    const root = document.getElementById('v4616DebugRoot'); if(!root) return;
    const infoEl = root.querySelector('[data-el="info"]'), logEl = root.querySelector('[data-el="log"]'); if(!infoEl || !logEl) return;
    const inf = V4616_PLATFORM.debugInfo();
    const tag = function(mode){ const color = mode === 'real' ? '#22C55E' : (mode === 'mock' ? '#FFD23F' : '#94A3B8'); return '<b style="color:' + color + '">[' + String(mode).toUpperCase() + ']</b>'; };
    infoEl.innerHTML = '<div>平台：' + (inf.platform.label || inf.platform.platform) + ' · 版本 ' + V4616_VERSION + '</div>'
      + '<div>广告：' + tag(inf.ads.mode) + ' ' + (inf.ads.provider || '') + (inf.ads.reason ? ' · ' + inf.ads.reason : '') + '</div>'
      + '<div>账号：' + tag(inf.account.mode) + ' ' + (inf.account.provider || '') + ' · ID ' + (inf.account.playerId || '') + (inf.account.isGuest ? '（游客本地，非云端登录）' : '') + '</div>'
      + '<div>排行榜/好友挑战：' + tag('unavailable') + ' 未接线上后端，仅本地测试数据契约；云存档：' + (inf.account.cloudAvailable ? tag('real') + ' 已登录 V4.2 云存档' : tag('unavailable') + ' 本地游客') + '</div>';
    const lines = V4616_PLATFORM.logs.slice(-40).map(function(x){ return new Date(x.at).toLocaleTimeString() + ' [' + x.level + '] ' + x.action + ' ' + JSON.stringify(x.data); }).join('\n');
    logEl.textContent = lines || '暂无日志';
  }catch(e){}
}

/* ==========================================================================
 * P1 BUG-02：非阻断新手教学
 * - 首颗经验豆只弹轻提示，不暂停、不遮挡主角
 * - 首次升级进入待选胶囊并高亮提示「点击选择强化」，只有玩家点开才三选一
 * - 首次命运卡只加一行说明；教学完成状态按项记录，可重看
 * ========================================================================== */
const V4616_UI = { protectRect:null, tips:[] };
function v4616PushTip(text, color, dur){
  try{
    V4616_UI.tips.push({ text:String(text), color:color || '#FFE27A', until:v4616NowMs() + (dur || 3.2) * 1000, dur:(dur || 3.2) * 1000 });
    if(V4616_UI.tips.length > 3) V4616_UI.tips.shift();
  }catch(e){}
}
function v4616OnFirstGem(){
  try{
    if(typeof G === 'undefined' || !G || G.v45 || !G.player) return false;
    if(G._gemHintShown) return false;
    G._gemHintShown = true; G.gemHint = null;
    const tro = v4616TutStateForRun(); if(tro && tro.gemShown) return false;
    if(tro) tro.gemShown = true;
    if(v4616TutorialActiveFor('gem')){
      v4616PushTip('靠近绿色经验豆会自动拾取 · 不暂停战斗', '#48C8E8', 3.4);
      v4616TutMark('gem');
      v4616Track('tutorial_shown', { item:'gem' });
    }
    return true;
  }catch(e){ return false; }
}
function v4616MaybeFirstLevelHint(){
  try{
    if(typeof G === 'undefined' || !G || G.v45 || !G.player) return;
    if(G.pendingLv > 0 && !G._v4616SawPending){
      G._v4616SawPending = true;
      const tro = v4616TutStateForRun();
      if(tro) tro.levelShown = true;
      if(v4616TutorialActiveFor('levelup')){
        G.v4616LevelHintUntil = v4616NowMs() + 9000;
        v4616Track('tutorial_shown', { item:'levelup' });
      }
    }
  }catch(e){}
}
function v4616DrawProtectionOverlay(){
  try{
    if(typeof G === 'undefined' || !G || G.v45 || MODE !== 'playing' || !G.player) return;
    if(G.v46 && (G.v46.paused || G.v46.modal)) return;
    if(!(G.retention && G.retention.newbie) || !(G.retention.graceUntil > G.t)) { V4616_UI.protectRect = null; return; }
    const lay = v4616HudLayout();
    const left = Math.max(0, Math.ceil(G.retention.graceUntil - G.t));
    const tr = v4616TutStateForRun();
    const expanded = G.t < 4.6 || (G.v4616ProtectionShowUntil && G.t < G.v4616ProtectionShowUntil);
    ctx.save();
    if(expanded){
      const txt = '🛡 新手保护中 · 受伤 -25% · 剩余 ' + left + 's';
      ctx.font = '800 11.5px ' + FONT;
      const tw = Math.min(W - 20, ctx.measureText(txt).width + 28), bh = 24;
      const bx = W / 2 - tw / 2, by = lay.protectionY;
      ctx.fillStyle = 'rgba(15,28,26,0.90)'; rr(bx, by, tw, bh, 12); ctx.fill();
      ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 1.5; rr(bx, by, tw, bh, 12); ctx.stroke();
      ctx.fillStyle = '#A7F3D0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, W / 2, by + bh / 2 + 0.5);
      V4616_UI.protectRect = { x:bx, y:by, w:tw, h:bh };
      if(tr && !tr.protectionSeen){ tr.protectionSeen = true; v4616TutMark('protection'); }
    } else {
      const tx = 10, ty = lay.protectionY, tw = 62, th = 22;
      ctx.font = '800 10.5px ' + FONT;
      ctx.fillStyle = 'rgba(15,28,26,0.82)'; rr(tx, ty, tw, th, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(34,197,94,0.75)'; ctx.lineWidth = 1.2; rr(tx, ty, tw, th, 11); ctx.stroke();
      ctx.fillStyle = '#86EFAC'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🛡 保护', tx + tw / 2, ty + th / 2 + 0.5);
      V4616_UI.protectRect = { x:tx, y:ty, w:tw, h:th };
    }
    ctx.restore();
  }catch(e){}
}
function v4616DrawTipsOverlay(){
  try{
    const now = v4616NowMs();
    V4616_UI.tips = (V4616_UI.tips || []).filter(function(t){ return t && t.until > now; });
    if(!V4616_UI.tips.length) return;
    if(MODE !== 'playing') return;
    const sTips = (typeof v46State === 'function') ? v46State() : null;
    if(sTips && (sTips.paused || sTips.modal)) return;
    const lay = v4616HudLayout();
    let y = (typeof G !== 'undefined' && G && G.v45) ? Math.max(96, H - 154 - Math.min(v4616SafeInsets().bottom, 30)) : v4616HudTipsBaseY();
    ctx.save();
    for(const t of V4616_UI.tips){
      const rem = t.until - now, alpha = Math.min(1, rem / 500, (t.dur - rem) / 180 + 0.25);
      ctx.save(); ctx.globalAlpha = Math.max(0.15, Math.min(1, alpha));
      ctx.font = '800 11.5px ' + FONT;
      const w = Math.min(W - 24, ctx.measureText(t.text).width + 26), h = 24;
      const x = W / 2 - w / 2;
      ctx.fillStyle = 'rgba(14,16,32,0.86)'; rr(x, y, w, h, 12); ctx.fill();
      ctx.strokeStyle = hexA(t.color, 0.75); ctx.lineWidth = 1.4; rr(x, y, w, h, 12); ctx.stroke();
      ctx.fillStyle = t.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.text, W / 2, y + h / 2 + 0.5);
      ctx.restore();
      y += h + 6;
    }
    ctx.restore();
  }catch(e){}
}
function v4616DrawLevelHintOverlay(){
  try{
    if(MODE !== 'playing' || typeof G === 'undefined' || !G || G.v45 || !G.player) return;
    if(!(G.pendingLv > 0)) return;
    const s = (typeof v46State === 'function') ? v46State() : null;
    if(s && (s.modal || s.paused)) return;
    const active = v4616TutorialActiveFor('levelup') && !v4616TutDone('levelup');
    if(!active) { if(G.v4616LevelHintUntil) G.v4616LevelHintUntil = 0; return; }
    const chip = (window.v4613Debug && typeof window.v4613Debug.pendingChip === 'function' && window.v4613Debug.pendingChip().rect) ? window.v4613Debug.pendingChip().rect : null;
    if(!chip) return;
    const now = v4616NowMs(), showCallout = G.v4616LevelHintUntil && now < G.v4616LevelHintUntil;
    ctx.save();
    // 始终给待选胶囊加一圈呼吸金边，提醒这是可点击的手动选卡入口
    const pulse = 0.5 + 0.5 * Math.sin(now / 180);
    ctx.strokeStyle = 'rgba(255,224,102,' + (0.55 + 0.4 * pulse).toFixed(3) + ')';
    ctx.lineWidth = 2.5; rr(chip.x - 4, chip.y - 4, chip.w + 8, chip.h + 8, (chip.h + 8) / 2); ctx.stroke();
    if(showCallout){
      const txt = '新手教学：点「升级待选」自己选强化（不打断战斗）';
      ctx.font = '800 11.5px ' + FONT;
      const tw = Math.min(W - 20, ctx.measureText(txt).width + 28), bh = 26;
      const bx = clamp(chip.x + chip.w / 2 - tw / 2, 8, W - tw - 8), by = Math.max(64, chip.y - bh - 14 + Math.sin(now / 200) * 2);
      ctx.fillStyle = 'rgba(30,22,10,0.94)'; rr(bx, by, tw, bh, 12); ctx.fill();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 1.6; rr(bx, by, tw, bh, 12); ctx.stroke();
      ctx.fillStyle = '#FFE9A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + tw / 2, by + bh / 2 + 0.5);
      // 指向胶囊的小三角
      const ax = clamp(chip.x + chip.w / 2, bx + 18, bx + tw - 18);
      ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(ax - 6, by + bh - 1); ctx.lineTo(ax + 6, by + bh - 1); ctx.lineTo(ax, by + bh + 7); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }catch(e){}
}
/* 非阻断新手战斗提示：桌面放左侧独立卡片（避开顶部信息栈/阶段横幅），手机收成底部一行胶囊（避开顶部 HUD 和底部武器栏） */
try{ if(typeof window !== 'undefined'){ window.__v4616HideLegacyTut = true; window.v4616DrawTutorialCard = v4616DrawTutorialCard; } }catch(e){}
function v4616DrawTutorialCard(){
  try{
    if(typeof MODE === 'undefined' || MODE !== 'playing') return;
    if(typeof G === 'undefined' || !G || G.v45 || !G.player) return;
    if(!G.tutHints || !(G.tutHints.life > 0)) return;
    if(G.gemHint && G.gemHint.modal) return;
    if(G.event || G.bossIntro || (G.boss && !G.boss.dead)) return;
    const st = (typeof v46State === 'function') ? v46State() : null;
    if(st && (st.paused || st.modal)) return;
    const t = G.tutHints.life, appear = Math.min(1, 0.6 + (G.tutHints.dur - t) * 4), fade = Math.min(1, t / 0.5);
    const mob = W < 620;
    const touch = ('ontouchstart' in window) || mob;
    ctx.save(); ctx.globalAlpha = appear * fade; ctx.textBaseline = 'middle';
    if(mob){
      const txt = '新手：按住拖动走位 · 自动攻击 · 升级点「待选」自己选';
      const fs = 10.2; ctx.font = '800 ' + fs + 'px ' + FONT;
      const tw = Math.min(W - 20, ctx.measureText(txt).width + 30), bh = 26;
      const sb = Math.min(30, v4616SafeInsets().bottom || 0);
      const bx = W / 2 - tw / 2, by = H - 190 - sb;
      ctx.fillStyle = 'rgba(24,20,10,0.88)'; rr(bx, by, tw, bh, 13); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,63,0.80)'; ctx.lineWidth = 1.3; rr(bx, by, tw, bh, 13); ctx.stroke();
      ctx.fillStyle = '#FFE9A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, W / 2, by + bh / 2 + 0.5);
    } else {
      const lines = touch
        ? ['① 按住屏幕拖动移动（点哪拖哪）', '② 武器全自动攻击，专心走位躲红圈', '③ 升级点「升级待选」手动选强化（不暂停战斗）']
        : ['① WASD / 方向键移动，或按住拖动', '② 武器全自动攻击，专心走位躲红圈', '③ 升级点「升级待选」或按 1-3 手动选强化'];
      const bw = 348, bh = 104, bx = 14, by = 110;
      ctx.fillStyle = 'rgba(20,18,28,0.90)'; rr(bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2; rr(bx, by, bw, bh, 14); ctx.stroke();
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 12.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('新手提示（点一下或 ' + Math.ceil(t) + ' 秒后消失）', bx + 14, by + 20);
      ctx.font = '700 12px ' + FONT; ctx.fillStyle = '#FFFFFF';
      for(let i = 0; i < lines.length; i++) ctx.fillText(lines[i], bx + 14, by + 44 + i * 21);
    }
    ctx.restore();
  }catch(e){}
}
function v4616DrawFateTutorialOverlay(){
  try{
    if(typeof v46State !== 'function') return;
    const s = v46State(); if(!s || !s.modal || s.modal.type !== 'fate' || !s.modal.v4616Tut) return;
    const rects = (typeof v46FateCardRects === 'function') ? v46FateCardRects(s.modal.cards) : [];
    if(!rects.length) return;
    const last = rects[rects.length - 1], bottomY = last.y + last.h;
    const txt = '新手教学：命运卡三选一，效果持续本局 · 点击卡片或按 1-3 选择';
    ctx.save(); ctx.font = '800 11.5px ' + FONT;
    const tw = Math.min(W - 24, ctx.measureText(txt).width + 28), bh = 24;
    const bx = W / 2 - tw / 2, by = Math.min(H - 28 - v4616SafeInsets().bottom, bottomY + 12);
    ctx.fillStyle = 'rgba(14,20,36,0.92)'; rr(bx, by, tw, bh, 12); ctx.fill();
    ctx.strokeStyle = '#7FF3FF'; ctx.lineWidth = 1.5; rr(bx, by, tw, bh, 12); ctx.stroke();
    ctx.fillStyle = '#B8F6FF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, W / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }catch(e){}
}

/* 首局极简 HUD：移除会与阶段条重叠的新手保护横幅（改由独立安全区胶囊绘制） */
function v4616DrawRetentionSimpleHUD(){
  try{
    const p = G.player, t = G.t, w = W;
    const st = Math.min(v4616SafeInsets().top, 24);
    const px = 12, py = 18 + st;
    const hudCid = G.charId || (G.char && G.char.id) || 'worker';
    const avCx = px + 17, avCy = py + 17, avR = 16;
    ctx.fillStyle = '#141414'; rr(px, py, 34, 34, 17); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(avCx, avCy, avR, 0, 6.283); ctx.clip();
    ctx.fillStyle = (G.char && G.char.color) || '#FFD23F'; ctx.fillRect(px, py, 34, 34);
    ctx.filter = (skinOf(hudCid).filter && skinOf(hudCid).filter !== 'none') ? skinOf(hudCid).filter : 'none';
    drawCharArt(hudCid, 'avatar', avCx, avCy, 35, 35, { fallbackGlyph: G.char ? G.char.glyph : '工' });
    ctx.filter = 'none'; ctx.restore();
    ctx.beginPath(); ctx.arc(avCx, avCy, avR, 0, 6.283); ctx.strokeStyle = (G.char && G.char.color) || '#FFD23F'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#FFD23F'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 2; rr(px + 4, py + 29, 42, 14, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#141414'; ctx.font = '900 9.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LV ' + p.level, px + 25, py + 36.5);
    ctx.textAlign = 'center'; ctx.fillStyle = '#141414'; ctx.font = '900 28px ' + FONT;
    ctx.fillText(fmtTime(t), w / 2, 84 + st);
    ctx.font = '800 12.5px ' + FONT; ctx.fillStyle = '#555';
    ctx.fillText('目标：' + fmtTime(v4616ModeDuration(G.modeId || 'normal')) + ' 击败 BOSS · 击杀 ' + G.kills + ' · 还差 ' + Math.max(1, Math.ceil(p.xpNeed - p.xp)) + ' 经验', w / 2, 106 + st, w - 20);
    if(t < 6 && !(G.gemHint && G.gemHint.modal)){
      const touch = ('ontouchstart' in window) || W < 700;
      const a = Math.max(0, Math.min(1, (6 - t) / 0.8) * Math.min(1, t / 0.25 + 0.3));
      const hw = Math.min(320, w - 32), hh = 58, hx = w / 2 - hw / 2, hy = H * 0.68;
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(20,18,28,0.86)'; rr(hx, hy, hw, hh, 18); ctx.fill();
      ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 2.5; rr(hx, hy, hw, hh, 18); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD23F'; ctx.font = '900 19px ' + FONT;
      ctx.fillText(touch ? '按住屏幕拖动移动' : 'WASD / 方向键移动', w / 2, hy + 21);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 12.5px ' + FONT;
      ctx.fillText('自动攻击 · 躲开怪物 · 升级点卡片', w / 2, hy + 42);
      ctx.restore();
    }
  }catch(e){}
}

/* ==========================================================================
 * P1 BUG-04：剧情关卡地图 / 路线卡 / 底部安全区适配
 * ========================================================================== */
function v4616RouteInfo(rid){
  const r = (typeof V45_ROUTES !== 'undefined' && V45_ROUTES[rid]) ? V45_ROUTES[rid] : null;
  if(!r) return { risk:'中', reward:'未知补给' };
  if(rid === 'safe') return { risk:'低风险', reward:'回血道具 + 温和异变 · 金币×' + (r.goldMul || 0.9) };
  if(rid === 'danger') return { risk:'高风险', reward:'金币×' + (r.goldMul || 1.25) + ' + 开局稀有宝箱 + 额外精英' };
  return { risk:'中风险', reward:'开局武器+1 + 额外补给×' + (r.extraBonus || 2) + ' · 金币×' + (r.goldMul || 1.1) };
}
function v4616MapLayout(){
  const mob = W < 860;
  const ins = v4616SafeInsets();
  if(mob){
    const st = Math.min(ins.top, 24), sb = Math.min(ins.bottom, 24);
    return {
      mobile:true, x:0, y:0, back:{ x:10, y:10 + st, w:78, h:34 },
      tower:{ x:8, y:132 + st, w:W - 16, h:Math.max(160, H - 140 - st - sb) }, detail:null,
      chipsY:52 + st, toolY:84 + st, toolH:40, safeTop:st, safeBottom:sb
    };
  }
  const tw = Math.min(470, Math.round(W * 0.40)), top = 114;
  return { mobile:false, back:{ x:14, y:12, w:90, h:36 }, tower:{ x:16, y:top, w:tw, h:H - top - 14 }, detail:{ x:16 + tw + 14, y:top, w:W - 32 - tw - 14, h:H - top - 14 }, chipsY:66, toolY:66, toolH:40, top };
}
function v4616DetailBuildRects(panel, isMobileDetail, rects){
  const cfg = V45_STAGES[V45_UI.selStage]; if(!cfg) return null;
  const headerH = isMobileDetail ? 8 : 64;
  const sb = isMobileDetail ? Math.min(v4616SafeInsets().bottom, 28) : 0;
  const footerH = (isMobileDetail ? 76 : 68) + sb;
  const scrollRect = { x:panel.x + 16, y:panel.y + headerH, w:panel.w - 32, h:Math.max(80, panel.h - headerH - footerH) };
  const footerY = panel.y + panel.h - footerH + 10;
  const btnW = Math.min(260, panel.w - 40), btnH = isMobileDetail ? 50 : 48;
  // 手机端按钮固定独立底部操作区，并抬到手势安全区上方
  const btnY = isMobileDetail ? (panel.y + panel.h - sb - btnH - 12) : (footerY + (footerH - 10 - btnH) / 2);
  rects.start = { x:panel.x + panel.w / 2 - btnW / 2, y:btnY, w:btnW, h:btnH };
  return { cfg, scrollRect, footerY, safeBottom:sb };
}
function v4616DetailLayoutContent(cfg, prof, innerW){
  const mobRoute = (W < 860) || !!(V45_UI && V45_UI.mobileDetail);
  let y = 8;
  const headH = 88; y += headH + 10;
  const starsH = 104; const starsY = y; y += starsH + 10;
  const descH = 58; const descY = y; y += descH + 10;
  const routeH = mobRoute ? 244 : 168; const routeY = y; y += routeH + 10;
  const rewardH = 120; const rewardY = y; y += rewardH + 10;
  const recH = 44; const recY = y; y += recH + 12;
  return { headH, starsY, descY, routeY, rewardY, recY, contentH:y, mobRoute, routeRects:[] };
}
function v4616DrawDetailContent(panel, scrollRect, content, scrollY){
  const cfg = content.cfg, prof = v45Profile(), innerW = scrollRect.w;
  const ch = cfg.hidden ? null : v45ChapterById(cfg.chapterId);
  const acc = cfg.hidden ? '#A855F7' : (ch ? ch.color : '#FFD23F');
  const locked = !v45IsUnlocked(cfg.stageId, prof);
  const rec = v45StageRec(cfg.stageId) || { stars:0, cleared:false };
  const routeKey = v45RouteKeyOfCfg(cfg);
  const routeId = v45RouteOf(routeKey), route = V45_ROUTES[routeId];
  const L = v4616DetailLayoutContent(cfg, prof, innerW);
  const x0 = scrollRect.x, yBase = scrollRect.y - scrollY;
  ctx.save();
  ctx.fillStyle = 'rgba(139,108,255,0.10)'; rr(x0, yBase + 4, innerW, L.headH, 16); ctx.fill();
  ctx.strokeStyle = acc; ctx.lineWidth = 2; rr(x0, yBase + 4, innerW, L.headH, 16); ctx.stroke();
  const tr = 32, tx = x0 + 46, ty = yBase + 4 + L.headH / 2;
  v45DrawMapThumb(tx, ty, tr, cfg, false, rec);
  const titleX = x0 + 90, titleMaxW = innerW - 102;
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45ClipText(cfg.stageId + ' · ' + cfg.name, titleMaxW, 20, 900), titleX, yBase + 30);
  ctx.fillStyle = acc; ctx.font = '800 12.5px ' + FONT;
  const sub = (cfg.hidden ? '隐藏关卡' : ('第 ' + cfg.chapterId + ' 章 ' + ch.name + ' · ' + ch.subtitle)) + (cfg.isBoss ? ' · 章节 BOSS' : '');
  ctx.fillText(v45ClipText(sub, titleMaxW, 12.5, 800), titleX, yBase + 55);
  ctx.fillStyle = locked ? '#FCA5A5' : '#86EFAC'; ctx.font = '800 12px ' + FONT;
  const lockTxt = locked ? ('🔒 ' + (cfg.hidden ? (cfg.unlockName + '（' + v45UnlockProgress(cfg.stageId, prof) + '）') : ('未解锁：先通关 ' + v45PrevStageId(cfg.stageId)))) : (((prof.medals || []).includes(cfg.chapterId) ? '🎖 章节勋章已获得 · ' : '') + '已解锁 · 首通奖励' + (rec.cleared ? '已领取' : '待领取'));
  ctx.fillText(v45ClipText(lockTxt, titleMaxW, 12, 800), titleX, yBase + 78);
  // 星级条件
  let y = yBase + L.starsY;
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(x0, y, innerW, 104, 14); ctx.fill();
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 20px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45StarsText(rec.stars || 0, 3), x0 + 14, y + 22);
  ctx.fillStyle = '#D6D0EC'; ctx.font = '800 12px ' + FONT; ctx.fillText('最佳 ' + rec.stars + '/3 星' + (rec.bestTime ? ' · 最快 ' + rec.bestTime + 's' : ''), x0 + 92, y + 22);
  const conds = [
    { t:'完成全部主任务', ok:rec.cleared, c:'#FFFFFF' },
    { t:cfg.star2Text || '不死亡完成', ok:rec.stars >= 2, c:'#FFE9A8' },
    { t:cfg.star3Text || '完成额外挑战', ok:rec.stars >= 3, c:'#C4B5FD' }
  ];
  conds.forEach(function(c, i){
    const yy = y + 44 + i * 19;
    ctx.fillStyle = c.ok ? '#22C55E' : 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(x0 + 20, yy, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = c.ok ? '#FFFFFF' : '#9CA3AF'; ctx.font = '900 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(c.ok ? '✓' : String(i + 1), x0 + 20, yy + 0.5);
    ctx.textAlign = 'left'; ctx.fillStyle = c.ok ? '#86EFAC' : c.c; ctx.font = '700 12px ' + FONT;
    ctx.fillText(v45ClipText('★'.repeat(i + 1) + ' ' + c.t, innerW - 54, 12, 700), x0 + 34, yy);
  });
  // 描述
  y = yBase + L.descY;
  v45Wrap(cfg.desc, x0 + 4, y, innerW - 8, 15, 12.2, '#D6D0EC', 600, 2);
  const v4616Tmpl = (typeof v4616StoryTemplateForStage === 'function') ? v4616StoryTemplateForStage(cfg.stageId) : null;
  if(v4616Tmpl){
    ctx.fillStyle = v4616Tmpl.color; ctx.font = '800 11px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(v45ClipText('机制模板：' + v4616Tmpl.name + ' · ' + v4616Tmpl.summary, innerW - 8, 11, 800), x0 + 4, y + 41);
  }
  // 路线选择
  y = yBase + L.routeY;
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 13.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(L.mobRoute ? '路线选择（三选一 · 影响补给与随机事件池）' : '路线选择（影响关卡补给与随机事件池）', x0 + 4, y + 8);
  if(L.mobRoute){
    // 手机：纵向三选一，每项包含名称 / 风险 / 奖励 / 路线效果；未选中与选中清晰区分
    const cardH = 62, gapH = 7;
    V45_ROUTE_ORDER.forEach(function(rid, i){
      const r = V45_ROUTES[rid], sel = rid === routeId, bx = x0, by = y + 20 + i * (cardH + gapH), bw = innerW;
      const info = v4616RouteInfo(rid);
      content.routeRects.push({ rect:{ x:bx, y:by, w:bw, h:cardH, key:'route', routeId:rid }, routeId:rid, screenY:by });
      ctx.fillStyle = sel ? hexA(r.color, 0.22) : 'rgba(255,255,255,0.045)';
      ctx.strokeStyle = sel ? r.color : 'rgba(255,255,255,0.16)'; ctx.lineWidth = sel ? 2.6 : 1.3;
      rr(bx, by, bw, cardH, 12); ctx.fill(); ctx.stroke();
      // 单选圆点
      ctx.beginPath(); ctx.arc(bx + 18, by + cardH / 2, 9, 0, 6.283);
      ctx.fillStyle = sel ? r.color : 'rgba(255,255,255,0.08)'; ctx.fill();
      ctx.strokeStyle = sel ? '#FFFFFF' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
      if(sel){ ctx.fillStyle = '#141414'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', bx + 18, by + cardH / 2 + 0.5); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = sel ? '#FFFFFF' : '#E5E7EB'; ctx.font = '900 13.5px ' + FONT;
      ctx.fillText(r.name + (sel ? '（已选）' : ''), bx + 34, by + 14);
      const riskW = v45FitTextW(info.risk, 10.5, 800) + 14, rx = bx + bw - riskW - 8;
      ctx.fillStyle = rid === 'danger' ? 'rgba(255,59,48,0.22)' : (rid === 'safe' ? 'rgba(46,211,183,0.18)' : 'rgba(255,210,63,0.18)');
      ctx.strokeStyle = rid === 'danger' ? '#FF8A8A' : (rid === 'safe' ? '#5EEAD4' : '#FFE27A'); ctx.lineWidth = 1;
      rr(rx, by + 5, riskW, 17, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rid === 'danger' ? '#FFB3BC' : (rid === 'safe' ? '#99F6E4' : '#FFE9A8'); ctx.font = '800 10.5px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText(info.risk, rx + riskW / 2, by + 14);
      ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#F3F0FF' : '#B8B0D8'; ctx.font = '700 10.8px ' + FONT;
      ctx.fillText(v45ClipText(r.desc, bw - 46, 10.8, 700), bx + 34, by + 33);
      ctx.fillStyle = sel ? '#FFE27A' : '#D6C98A'; ctx.font = '800 10.8px ' + FONT;
      ctx.fillText(v45ClipText('奖励：' + info.reward, bw - 46, 10.8, 800), bx + 34, by + 50);
    });
    ctx.fillStyle = route.color; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const pool = v45StageModifierPool(cfg, routeId).map(function(id){ return V45_MODIFIERS[id].name; }).join(' / ');
    ctx.fillText(v45ClipText('本关异变随机池：' + pool, innerW - 8, 11, 700), x0 + 4, y + 232);
  } else {
    const cardW = (innerW - 16) / 3, cardH = 126, cy0 = y + 20;
    V45_ROUTE_ORDER.forEach(function(rid, i){
      const r = V45_ROUTES[rid], sel = rid === routeId, bx = x0 + i * (cardW + 8), by = cy0;
      const info = v4616RouteInfo(rid);
      const rrct = { x:bx, y:by, w:cardW, h:cardH, key:'route', routeId:rid };
      content.routeRects.push({ rect:rrct, routeId:rid, screenY:by });
      ctx.fillStyle = sel ? hexA(r.color, 0.24) : 'rgba(255,255,255,0.045)'; ctx.strokeStyle = sel ? r.color : 'rgba(255,255,255,0.16)'; ctx.lineWidth = sel ? 3 : 1.5;
      rr(bx, by, cardW, cardH, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = r.color; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(r.name + (sel ? ' ✓' : ''), bx + 10, by + 18);
      ctx.fillStyle = rid === 'danger' ? '#FFB3BC' : (rid === 'safe' ? '#99F6E4' : '#FFE9A8'); ctx.font = '800 9.5px ' + FONT; ctx.textAlign = 'right';
      ctx.fillText(info.risk, bx + cardW - 8, by + 18);
      v45Wrap(r.desc, bx + 10, by + 32, cardW - 18, 12.5, 10.2, sel ? '#FFFFFF' : '#B8B0D8', 600, 3);
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFE27A'; ctx.font = '800 9.8px ' + FONT;
      ctx.fillText(v45ClipText('奖励：' + info.reward, cardW - 16, 9.8, 800), bx + 10, by + cardH - 16);
    });
    ctx.fillStyle = route.color; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const pool = v45StageModifierPool(cfg, routeId).map(function(id){ return V45_MODIFIERS[id].name; }).join(' / ');
    ctx.fillText(v45ClipText('本关异变随机池：' + pool, innerW - 8, 11, 700), x0 + 4, y + 158);
  }
  // 奖励预览
  y = yBase + L.rewardY;
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 13.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('奖励预览（首通 / 三星一次性）', x0 + 4, y + 8);
  const rewards = v45RewardPreviewList(cfg);
  ctx.fillStyle = 'rgba(255,255,255,0.045)'; rr(x0 + 2, y + 20, innerW - 4, 96, 12); ctx.fill();
  let ly = y + 34, lx = x0 + 12, maxX = x0 + innerW - 12;
  const fs = 11.5;
  for(const rw of rewards){
    const w = v45FitTextW(rw, fs, 700) + 16;
    if(lx + w > maxX && lx > x0 + 12){ lx = x0 + 12; ly += 21; }
    if(ly > y + 20 + 96 - 14) break;
    ctx.fillStyle = 'rgba(255,210,63,0.12)'; ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 1; rr(lx, ly - 9, w, 18, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE9A8'; ctx.font = '700 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(rw, lx + w / 2, ly + 0.5);
    lx += w + 6;
  }
  // 记录 + 推荐
  y = yBase + L.recY;
  ctx.fillStyle = '#B8B0D8'; ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(v45ClipText('游玩次数 ' + (rec.plays || 0) + ' · 当前最佳 ' + rec.stars + ' 星' + (rec.cleared ? ' · 首通已领取' : ' · 尚未通关') + ' · 基础时长 ' + fmtTime(cfg.duration), innerW - 8, 11.5, 700), x0 + 4, y + 8);
  ctx.restore();
  return L.contentH;
}
function v4616DrawMobileDetail(rects){
  const st = Math.min(v4616SafeInsets().top, 24);
  const panel = { x: 0, y: 48 + st, w: W, h: H - 48 - st };
  ctx.save(); ctx.fillStyle = '#0F0D1E'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const closeB = { x: 10, y: 7 + st, w: 82, h: 34 };
  drawBtn(closeB, '← 返回', '#FFFFFF', '#8B6CFF', 13);
  ctx.fillStyle = '#FFD23F'; ctx.font = '900 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('关卡详情', W / 2, 25 + st);
  rects.closeDetail = closeB;
  v45DrawDetailPanel(panel, true, rects);
}

/* ==========================================================================
 * P2 5.1：Boss 连战战间三选一（仅当前连战 run 生效、重开清理、连续两次不重复）
 * ========================================================================== */
const V4616_RUSH_OPTIONS = {
  heal:  { id:'heal',  name:'续航恢复', glyph:'血', color:'#22C55E', desc:'恢复 35% 最大生命；满血时改为 30% 最大生命护盾（可吸收后续伤害）', tactic:'适合：下一场高压弹幕，稳住血线' },
  dmg:   { id:'dmg',   name:'输出强化', glyph:'伤', color:'#FB923C', desc:'本场连战内伤害 +18%，只作用于当前连战局', tactic:'适合：缩短下一场 BOSS 战时长' },
  haste: { id:'haste', name:'攻速提升', glyph:'速', color:'#818CF8', desc:'武器与技能冷却 ×0.82（攻速约 +22%），只作用于当前连战局', tactic:'适合：火力压制，尽快打掉 BOSS 血量' },
  speed: { id:'speed', name:'疾跑走位', glyph:'跑', color:'#22D3EE', desc:'移动速度 +16%，只作用于当前连战局', tactic:'适合：下一场弹幕密集，提升走位容错' }
};
function v4616RushApplyChoice(run, id, opts){
  try{
    const p = (typeof G !== 'undefined' && G) ? G.player : null; if(!p) return false;
    const o = V4616_RUSH_OPTIONS[id]; if(!o) return false;
    const resume = !!(opts && opts.resume);
    if(id === 'heal'){
      if(!resume){
        const missing = Math.max(0, p.maxHp - p.hp), want = Math.round(p.maxHp * 0.35);
        const healed = Math.min(missing, want);
        if(healed > 0){ p.hp = Math.min(p.maxHp, p.hp + healed); }
        if(missing <= 0){
          p.v4616Shield = (p.v4616Shield || 0) + Math.round(p.maxHp * 0.30);
          try{ if(typeof v45Popup === 'function') v45Popup('满血转化护盾 +' + Math.round(p.maxHp * 0.30), p.x, p.y - 44, '#7FF3FF', 17); }catch(e){}
        } else if(healed < want){
          const sh = Math.round(p.maxHp * 0.15);
          p.v4616Shield = (p.v4616Shield || 0) + sh;
        } else {
          try{ if(typeof v45Popup === 'function') v45Popup('恢复生命 +' + healed, p.x, p.y - 44, '#86EFAC', 17); }catch(e){}
        }
      }
    } else if(id === 'dmg'){
      p.dmgMul = (p.dmgMul || 1) * 1.18;
    } else if(id === 'haste'){
      p.cdMul = Math.max(0.45, (p.cdMul || 1) * 0.82);
    } else if(id === 'speed'){
      p.speedMul = (p.speedMul || 1) * 1.16;
    }
    if(run){
      run.upg = run.upg || {};
      run.upg[id] = (run.upg[id] || 0) + 1;
    }
    return true;
  }catch(e){ return false; }
}
function v4616RushRollChoices(run){
  const idx = run.index || 0;
  const prev = run.lastOfferSig || '';
  const combos = idx >= (run.bosses.length - 1) ? [
    ['heal','dmg','haste'], ['heal','dmg','speed'], ['heal','haste','speed'], ['dmg','haste','speed']
  ] : [
    ['heal','dmg','haste'], ['heal','dmg','speed'], ['heal','haste','speed'], ['dmg','haste','speed']
  ];
  let rng = v45SeedRng('rush-choice|' + String(run.seed || '') + '|' + idx + '|' + prev);
  let order = v45Shuffle(combos.slice(), rng);
  const sigOf = function(arr){ return arr.slice().sort().join('+'); };
  let pick = order.find(function(c){ return sigOf(c) !== prev; }) || order[0];
  let picked = v45Shuffle(pick.slice(), rng);
  run.pendingOfferSig = sigOf(picked);
  return picked.map(function(id){ return Object.assign({}, V4616_RUSH_OPTIONS[id], { id:id }); });
}
function v4616OpenRushChoiceOverlay(run, isResume){
  try{
    if(!run || !run.pendingChoices || !run.pendingChoices.length) return false;
    const nextDef = V45_BOSSES[run.bosses[run.index]] || { name:'下一位 BOSS' };
    V45_UI.overlay = {
      type:'rush_next', v4616Choice:true, runIndex:run.index, bossId:run.bosses[run.index],
      choices:run.pendingChoices, pickedId:run.pendingPicked || null, locked:!!run.pendingPicked,
      applied:false, v4616Msg:'',
      title:'连 战 胜 利 ！', subtitle:'第 ' + (run.index) + ' / ' + run.bosses.length + ' 场已通过 · 已恢复 20% 生命 · 下一场：' + nextDef.name,
      lines:['请选择 1 项战间强化（仅本次连战生效）', '点击卡片锁定并查看说明，再点击「确认迎战」']
    };
    MODE = 'v45overlay';
    if(isResume) v4616Track('rush_intermission_resume', { runIndex:run.index, bosses:run.bosses.length });
    return true;
  }catch(e){ return false; }
}
function v4616RushBossDefeated(){
  const v = G && G.v45;
  if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
  const run = v.rush;
  v45HealPlayer(0.2, '连战恢复');
  v45CleanupField(v);
  run.index++;
  if(run.index >= run.bosses.length){ v45RushFinishRun(true, '三位 BOSS 全部击破！'); return; }
  run.pendingChoices = v4616RushRollChoices(run);
  run.pendingPicked = null;
  run.lastOfferSig = run.pendingOfferSig || '';
  v45RushSaveSnapshot();
  v4616OpenRushChoiceOverlay(run, false);
}
function v4616RushConfirmChoice(){
  const ov = V45_UI.overlay;
  if(!ov || ov.type !== 'rush_next' || !ov.v4616Choice) return false;
  if(!ov.pickedId){ ov.v4616Msg = '请先点击选择一项战间强化'; try{ sfx('deny'); }catch(e){} return false; }
  const v = G && G.v45, run = v && v.rush;
  if(!v || !run) return false;
  const opt = V4616_RUSH_OPTIONS[ov.pickedId]; if(!opt) return false;
  if(!ov.applied){
    v4616RushApplyChoice(run, ov.pickedId, {});
    ov.applied = true;
  }
  run.intermissionLog = Array.isArray(run.intermissionLog) ? run.intermissionLog : [];
  run.intermissionLog.push({
    afterBoss: run.index, nextBoss: run.bosses[run.index],
    nextBossName: (V45_BOSSES[run.bosses[run.index]] || {}).name || '下一位 BOSS',
    picked: ov.pickedId, pickedName: opt.name, desc: opt.desc, at: Date.now()
  });
  run.lastChoice = ov.pickedId;
  run.pendingChoices = null; run.pendingPicked = null;
  try{ v4616Track('rush_intermission_pick', { afterBoss:run.index, picked:ov.pickedId, nextBoss:run.bosses[run.index] }); }catch(e){}
  try{ sfx('pick'); }catch(e){}
  V45_UI.overlay = null;
  v45RushAdvance();
  return true;
}
function v4616BeginRush(pending){
  const prof = v45Profile();
  let run = null, saved = null;
  if(pending && pending.resume && prof.rushRun && prof.rushRun.active){
    saved = prof.rushRun;
    run = {
      seed: saved.seed, bosses: (saved.bosses || []).slice(), index: Math.max(0, Math.min((saved.bosses || []).length - 1, saved.index || 0)),
      kills: saved.kills || 0, startAt: saved.startAt || Date.now(), elapsed: saved.elapsed || 0, active: true, build: saved.build || null,
      upg: saved.upg ? v4616DeepClone(saved.upg) : {}, intermissionLog: Array.isArray(saved.intermissionLog) ? v4616DeepClone(saved.intermissionLog) : [],
      lastOfferSig: saved.lastOfferSig || '', pendingChoices: saved.pendingChoices || null, pendingPicked: saved.pendingPicked || null
    };
  } else {
    const rng = v45SeedRng(pending && pending.seed ? pending.seed : ('rush-' + Date.now()));
    const pool = v45Shuffle(V45_MAIN_BOSS_IDS.slice(), rng).slice(0, 3);
    run = {
      seed: (pending && pending.seed) || ('rush-' + Date.now()), bosses: pool, index: 0, kills: 0, startAt: Date.now(), elapsed: 0, active: true, build: null,
      upg:{}, intermissionLog:[], lastOfferSig:'', pendingChoices:null, pendingPicked:null
    };
  }
  const idx = Math.max(0, Math.min(run.bosses.length - 1, run.index));
  run.index = idx;
  const cfg = v45RushCfg(run, idx);
  V45_STAGES[cfg.stageId] = cfg;
  const ok = v45BeginStage({ stageId: cfg.stageId, route: 'safe', modifier: 'calm' });
  if(!ok || !G || !G.v45) return false;
  const v = G.v45;
  v.mode = 'rush'; v.rush = run; v.stageId = null; v.isBossCfg = true;
  v45StripModifierBanner();
  const p = G.player;
  p.v4616Shield = 0;
  if(saved){
    v45ApplyBuild(saved.build);
    if(saved.hp !== undefined) p.hp = clamp(saved.hp, 1, p.maxHp);
    if(saved.gold !== undefined) G.gold = saved.gold;
    if(saved.killsTotal !== undefined) G.kills = saved.killsTotal;
    p.v4616Shield = Math.max(0, Math.round(saved.shield || 0));
    // 恢复连战专属强化（按次数重新乘算；恢复类已在存档时结算过生命/护盾）
    Object.keys(run.upg || {}).forEach(function(id){
      const n = Math.max(0, Math.floor(run.upg[id] || 0));
      for(let i = 0; i < n; i++) v4616RushApplyChoice(run, id, { resume:true });
    });
  } else {
    p.hp = p.maxHp; G.gold = 0; G.kills = 0;
    prof.rushRun = null;
  }
  v45RushScaleBoss(v, idx);
  v45RushSaveSnapshot();
  if(saved && run.pendingChoices && run.pendingChoices.length){
    v4616OpenRushChoiceOverlay(run, true);
  }
  return true;
}
function v4616RushSaveSnapshot(){
  if(typeof V45_ORIG !== 'undefined' && V45_ORIG && false) return;
  try{
    const v = G && G.v45; if(!v || v.mode !== 'rush' || !v.rush || v.finished) return;
    const prof = v45Profile();
    prof.rushRun = {
      schemaVersion: V4616_SCHEMA_VERSION, active: true, seed: v.rush.seed, bosses: v.rush.bosses.slice(), index: v.rush.index,
      startAt: v.rush.startAt, elapsed: Math.round(v.rush.elapsed || 0),
      kills: v.rush.kills || 0, killsTotal: G.kills || 0,
      build: v45SnapshotBuild(), hp: Math.round(G.player.hp), maxHp: G.player.maxHp,
      gold: G.gold || 0, savedAt: Date.now(),
      upg: v4616DeepClone(v.rush.upg || {}) || {}, shield: Math.max(0, Math.round((G.player && G.player.v4616Shield) || 0)),
      intermissionLog: v4616DeepClone(v.rush.intermissionLog || []) || [], lastOfferSig: v.rush.lastOfferSig || '',
      pendingChoices: v4616DeepClone(v.rush.pendingChoices || null), pendingPicked: v.rush.pendingPicked || null
    };
    saveProf();
  }catch(e){}
}

/* 连战战间三选一覆盖层（在统一的 v45DrawOverlay 中调用；此函数只负责绘制和记录 rects） */
function v4616DrawRushChoiceOverlay(ov, rectsOut){
  const pw = Math.min(W - 24, 600), mob = W < 620;
  const choices = ov.choices || [];
  const cardH = mob ? 86 : 132, cardGap = mob ? 8 : 10;
  const cardsH = mob ? (choices.length * cardH + (choices.length - 1) * cardGap) : cardH;
  const detailH = 46, headH = 92, footH = 64;
  const ph = Math.min(H - 20, headH + cardsH + detailH + footH + 26);
  const px = (W - pw) / 2, py = Math.max(10, (H - ph) / 2);
  const acc = '#FF6B6B';
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,18,0.82)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(15,13,32,0.98)'; ctx.strokeStyle = hexA(acc, 0.7); ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hexA(acc, 0.22); rr(px + 14, py + 12, pw - 28, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + (mob ? 19 : 22) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('连战胜负已分 · 选择战间强化', W / 2, py + 38);
  ctx.fillStyle = '#C4B5FD'; ctx.font = '700 12px ' + FONT;
  ctx.fillText(v45ClipText(ov.subtitle || '', pw - 36, 12, 700), W / 2, py + 62);
  ctx.fillStyle = '#FFE27A'; ctx.font = '800 11px ' + FONT;
  ctx.fillText(ov.locked ? '已锁定选择 · 确认后进入下一场 BOSS（不消耗战斗时间）' : '三选一 · 点击卡片锁定并查看效果（不消耗战斗时间）', W / 2, py + 80);
  const rows = [];
  const rx = px + 18, rw = pw - 36;
  if(mob){
    for(let i = 0; i < choices.length; i++){
      const c = choices[i], y = py + headH + i * (cardH + cardGap);
      const sel = ov.pickedId === c.id, dim = ov.locked && !sel;
      const r = { x:rx, y:y, w:rw, h:cardH };
      ctx.save(); if(dim) ctx.globalAlpha = 0.42;
      ctx.fillStyle = sel ? hexA(c.color, 0.24) : 'rgba(255,255,255,0.055)';
      ctx.strokeStyle = sel ? c.color : hexA(c.color, 0.42); ctx.lineWidth = sel ? 2.6 : 1.5;
      rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hexA(c.color, 0.25); ctx.beginPath(); ctx.arc(r.x + 30, r.y + 30, 18, 0, 6.283); ctx.fill();
      ctx.fillStyle = c.color; ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.glyph || '?', r.x + 30, r.y + 31);
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 14.5px ' + FONT; ctx.fillText(c.name, r.x + 58, r.y + 22);
      ctx.fillStyle = c.color; ctx.font = '800 10.5px ' + FONT; ctx.fillText(sel ? '● 已锁定' : '点击选择', r.x + r.w - 12, r.y + 22); ctx.textAlign = 'right'; ctx.textAlign = 'left';
      ctx.fillStyle = '#D6D0EC'; ctx.font = '700 11px ' + FONT;
      ctx.fillText(v45ClipText(c.desc, r.w - 74, 11, 700), r.x + 58, r.y + 43);
      ctx.fillStyle = '#9CA3AF'; ctx.font = '600 10.5px ' + FONT;
      ctx.fillText(v45ClipText(c.tactic || '', r.w - 74, 10.5, 600), r.x + 58, r.y + 62);
      ctx.restore();
      rows.push({ x:r.x, y:r.y, w:r.w, h:r.h, idx:i, id:c.id });
    }
  } else {
    const gap = 10, cw = (rw - gap * 2) / 3;
    for(let i = 0; i < choices.length; i++){
      const c = choices[i], x = rx + i * (cw + gap), y = py + headH;
      const sel = ov.pickedId === c.id, dim = ov.locked && !sel;
      const r = { x:x, y:y, w:cw, h:cardH };
      ctx.save(); if(dim) ctx.globalAlpha = 0.42;
      ctx.fillStyle = sel ? hexA(c.color, 0.24) : 'rgba(255,255,255,0.055)';
      ctx.strokeStyle = sel ? c.color : hexA(c.color, 0.42); ctx.lineWidth = sel ? 2.8 : 1.5;
      rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hexA(c.color, 0.25); ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 30, 20, 0, 6.283); ctx.fill();
      ctx.fillStyle = c.color; ctx.font = '900 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.glyph || '?', r.x + r.w / 2, r.y + 31);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 15px ' + FONT; ctx.fillText(c.name, r.x + r.w / 2, r.y + 62);
      ctx.fillStyle = c.color; ctx.font = '800 10px ' + FONT; ctx.fillText(sel ? '● 已锁定' : '点击选择', r.x + r.w / 2, r.y + 80);
      ctx.fillStyle = '#D6D0EC'; ctx.font = '700 10.5px ' + FONT;
      v45Wrap(c.desc, r.x + 10, r.y + 93, r.w - 20, 13, 10.5, '#D6D0EC', 700, 2, 'left');
      ctx.restore();
      rows.push({ x:r.x, y:r.y, w:r.w, h:r.h, idx:i, id:c.id });
    }
  }
  // 选中说明 / 提示
  let dy = py + headH + cardsH + 10;
  const picked = choices.find(function(c){ return c.id === ov.pickedId; });
  ctx.fillStyle = 'rgba(255,255,255,0.055)'; rr(rx, dy, rw, detailH, 12); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if(picked){
    ctx.fillStyle = picked.color; ctx.font = '900 12.5px ' + FONT;
    ctx.fillText('已锁定：' + picked.name + ' · ' + picked.desc, W / 2, dy + 15, rw - 20);
    ctx.fillStyle = '#C4B5FD'; ctx.font = '700 10.5px ' + FONT;
    ctx.fillText('下一场：' + ((V45_BOSSES[ov.bossId] || {}).name || '下一位 BOSS') + ' · 仅当前连战生效，重开/离开后清除', W / 2, dy + 33, rw - 20);
  } else {
    ctx.fillStyle = ov.v4616Msg ? '#FFB3BC' : '#C4B5FD'; ctx.font = '800 12px ' + FONT;
    ctx.fillText(ov.v4616Msg || '点击上方任意一张强化卡完成锁定；锁定后展示效果说明', W / 2, dy + detailH / 2 + 1, rw - 20);
  }
  // 按钮
  const by = py + ph - 56, gap = 10, bw = (pw - 36 - gap) / 2;
  const primary = { x:rx, y:by, w:bw, h:44, label:'锁定强化并迎战 →' };
  const pcol = picked ? '#FFD23F' : 'rgba(120,113,108,0.75)', phov = picked ? '#FFE066' : '#9CA3AF';
  drawBtn(primary, primary.label, pcol, phov, 13.5);
  const secondary = { x:rx + bw + gap, y:by, w:bw, h:44 };
  drawBtn(secondary, '保存并返回地图', '#E5E7EB', '#FFFFFF', 13.5);
  rectsOut.rows = rows;
  rectsOut.primary = { x:primary.x, y:primary.y, w:primary.w, h:primary.h, enabled:!!picked };
  rectsOut.secondary = { x:secondary.x, y:secondary.y, w:secondary.w, h:secondary.h };
  ctx.restore();
}

/* ==========================================================================
 * P2 5.2 + P1 BUG-05：随机秘境路线分支 / 检查点续玩 / 已完成房间不重复领奖
 * ========================================================================== */
const V4616_ROOM_COLORS = { battle:'#FF9F1C', elite:'#FFD23F', treasure:'#2ED3B7', event:'#7FF3FF', shop:'#C4B5FD', curse:'#FF5C8A', boss:'#FF3B30' };
const V4616_ROOM_META = {
  battle:   { risk:'中', reward:'金币 +16 · 常规强化', effect:'清理秘境敌人；无额外风险' },
  elite:    { risk:'高', reward:'金币 +32 · 精英掉落', effect:'额外精英守卫，敌人更强但回报更高' },
  treasure: { risk:'低', reward:'金币 +32 · 恢复 20% 生命', effect:'收集 2 个宝箱；通关额外恢复 8% 生命' },
  event:    { risk:'低', reward:'金币 +16 · 三选一事件祝福', effect:'从 3 个随机事件祝福中选择 1 项' },
  shop:     { risk:'低', reward:'金币 +16 · 可购买强化', effect:'花本局金币购买回血、生命或伤害增益' },
  curse:    { risk:'极高', reward:'金币 +40 · 诅咒高回报', effect:'进入时最大生命 -10%（本局永久）；通关金币更高' },
  boss:     { risk:'高', reward:'金币 +44 · 通关积分', effect:'击败秘境守门 BOSS 完成本局' }
};
function v4616SetRoomTypeNames(){
  try{
    const N = { battle:'战斗房', elite:'精英房', boss:'BOSS 房', treasure:'补给房', event:'事件房', shop:'商店房', curse:'诅咒房' };
    const Gph = { battle:'战', elite:'精', boss:'王', treasure:'补', event:'事', shop:'商', curse:'咒' };
    Object.keys(N).forEach(function(k){ V45_ROOM_TYPE_NAME[k] = N[k]; V45_ROOM_TYPE_GLYPH[k] = V45_ROOM_TYPE_GLYPH[k] || Gph[k]; });
  }catch(e){}
}
function v4616DungeonMakeRoom(type, idx, rng, theme, nameOverride){
  const namePool = {
    battle:['裁员风暴','工位突围','加班浪潮','绩效围城'], elite:['主管拦截','精英巡楼','绩效考核官'], boss:['秘境守门人','顶楼隐秘会议室','深渊裁决'],
    treasure:['遗落的奖金箱','茶水间宝库'], event:['神秘补给站','楼层奇遇'], shop:['深夜补给车','便利店盲盒'], curse:['加班诅咒室','绩效献祭间']
  };
  const affixId = (type === 'battle' || type === 'elite' || type === 'boss') && rng() < (type === 'boss' ? 0.8 : 0.55) ? V45_DUNGEON_AFFIX_LIST[Math.floor(rng() * V45_DUNGEON_AFFIX_LIST.length)] : null;
  const count = type === 'battle' ? (10 + Math.floor(rng() * 5) + idx * 2) : (type === 'elite' ? 6 : (type === 'curse' ? 14 : 0));
  const names = namePool[type] || ['秘境地牢'];
  const name = nameOverride || names[Math.floor(rng() * names.length)];
  const bossId = type === 'boss' ? V45_MAIN_BOSS_IDS[Math.floor(rng() * V45_MAIN_BOSS_IDS.length)] : null;
  const meta = V4616_ROOM_META[type] || V4616_ROOM_META.battle;
  return {
    idx:idx, type:type, theme:theme, affixId:affixId, name:name, glyph:V45_ROOM_TYPE_GLYPH[type] || '门', desc:V45_ROOM_TYPE_NAME[type],
    count:count, bossId:bossId, risk:meta.risk, rewardText:meta.reward, effectText:meta.effect, color:V4616_ROOM_COLORS[type] || '#C4B5FD'
  };
}
function v4616DungeonGenLayers(seed, legacy){
  const rng = v45SeedRng('dungeon|' + String(seed));
  const themes = v45Shuffle(['office','hell','beach','cyber','board'], rng);
  const themeSeq = [themes[0], themes[1], themes[2], themes[3]];
  let room0 = v4616DungeonMakeRoom('battle', 0, rng, themeSeq[0]);
  let bossRoom = v4616DungeonMakeRoom('boss', 3, rng, themeSeq[3]);
  if(legacy){
    // 旧版（V4.6.15 及以前）存档没有 routes/branches：按旧的随机规则补齐 4 间，至少可在当前房间安全恢复
    room0 = v4616DungeonMakeRoom('battle', 0, rng, themeSeq[0], '裁员风暴');
    bossRoom = v4616DungeonMakeRoom('boss', 3, rng, themeSeq[3]);
  }
  const b1 = [ v4616DungeonMakeRoom('treasure', 1, rng, themeSeq[1]), v4616DungeonMakeRoom('elite', 1, rng, themeSeq[1]) ];
  const b2 = [ v4616DungeonMakeRoom('event', 2, rng, themeSeq[2]), v4616DungeonMakeRoom('shop', 2, rng, themeSeq[2]), v4616DungeonMakeRoom('curse', 2, rng, themeSeq[2]) ];
  return {
    rooms:[room0, Object.assign({}, b1[0], { idx:1 }), Object.assign({}, b2[0], { idx:2 }), bossRoom],
    branches:{ 1:b1, 2:b2 },
    routeSegments:[ { layer:1, type:room0.type, name:room0.name } ]
  };
}
function v4616DungeonGenRooms(seed){
  const lay = v4616DungeonGenLayers(seed, false);
  // 兼容旧函数签名：返回已物化的 4 间（默认走第 1 条分支），实际分支候选记录在 V4616_LAST_LAYERS
  const rooms = [lay.rooms[0], Object.assign({}, lay.branches[1][0], { idx:1 }), Object.assign({}, lay.branches[2][0], { idx:2 }), lay.rooms[3]];
  V4616_LAST_LAYERS = { seed:seed, branches:lay.branches, rooms:rooms };
  return rooms;
}
let V4616_LAST_LAYERS = null;
function v4616DungeonRoomCfg(room, seed){
  if(room && room.type === 'curse'){
    const stageId = '__dgn_' + seed + '_' + room.idx;
    const cfg = {
      stageId: stageId, chapterId: 0, order: room.idx + 1, hidden: false,
      name: '秘境 · ' + room.name, icon: room.glyph, mapTheme: room.theme,
      desc: '诅咒房：进入时最大生命 -10%（本局永久）；清理敌人后金币奖励更高', duration: 160,
      enemies: ['韭','卷','钟'], spawnRate: 1.25, spawnPool: ['韭','卷','钟'],
      spawnWaves: [{ t:0, units:[['韭',5],['卷',2]] }, { t:8, units:[['钟',3],['韭',4]] }, { t:17, units:[['卷',2],['钟',2]] }],
      objectives: [{ type:'kill', key:'clear', label:'清理诅咒房敌人', count: room.count || 14 }],
      facilities: V45_FAC_BY_THEME[room.theme] ? V45_FAC_BY_THEME[room.theme].slice() : [], bonus: null,
      rewards: { first:{ gold:0, mastery:0 }, repeat:{ gold:0, mastery:0 }, star3:{} },
      star2: { type:'noDeath' }, star3: { type:'timeUnder', value:120 },
      playerStart: [0,0], modifiers: ['calm']
    };
    return v45Cfg(cfg);
  }
  return (V4616_ORIG_FN.dungeonRoomCfg || v45DungeonRoomCfg)(room, seed);
}
function v4616DungeonRepairSaved(saved){
  const raw = saved && typeof saved === 'object' ? saved : {};
  let seed = raw.seed;
  if(typeof seed !== 'string' || !seed) seed = 'd' + Date.now().toString(36);
  const idx = Math.max(0, Math.min(3, Math.floor(Number(raw.index) || 0)));
  const legacy = !raw.schemaVersion || !Array.isArray(raw.rooms) || !raw.branches || typeof raw.branches !== 'object';
  const lay = v4616DungeonGenLayers(seed, legacy);
  let rooms;
  if(Array.isArray(raw.rooms) && raw.rooms.length === 4 && raw.rooms[0] && raw.rooms[3] && (!raw.rooms[idx] || (raw.rooms[idx] && raw.rooms[idx].type))){
    rooms = raw.rooms.map(function(r, i){ return r ? Object.assign({}, r, { idx:i }) : r; });
    if(legacy){ rooms[1] = rooms[1] || Object.assign({}, lay.branches[1][0], { idx:1 }); rooms[2] = rooms[2] || Object.assign({}, lay.branches[2][0], { idx:2 }); }
  } else {
    rooms = lay.rooms.map(function(r){ return r ? Object.assign({}, r) : null; });
  }
  // 如果当前房间未物化（例如存档发生在分支前但 index 已指向未选层），回退到最近一层已选房间，避免空房间崩溃
  let cur = idx;
  while(cur > 0 && !rooms[cur]) cur--;
  if(!rooms[cur]){ rooms[cur] = Object.assign({}, lay.branches[cur === 2 ? 2 : 1][0], { idx:cur }); }
  rooms[cur].idx = cur;
  const branches = (raw.branches && raw.branches[1] && raw.branches[2]) ? raw.branches : lay.branches;
  const completed = (raw.completed && typeof raw.completed === 'object') ? raw.completed : {};
  if(legacy){ for(let i = 0; i < cur; i++) completed[i] = true; }
  const claimed = (raw.claimed && typeof raw.claimed === 'object') ? raw.claimed : {};
  const route = Array.isArray(raw.route) ? raw.route.slice() : [];
  if(!route.length){ for(let i = 0; i <= cur; i++){ if(rooms[i]) route.push({ layer:i, type:rooms[i].type, name:rooms[i].name }); } }
  const cpIn = (raw.checkpoint && typeof raw.checkpoint === 'object') ? raw.checkpoint : null;
  const checkpoint = cpIn ? cpIn : { index:cur, build: raw.build || null, hp: raw.hp, maxHp: raw.maxHp, gold: raw.gold, killsTotal: raw.killsTotal, totalGold: raw.totalGold };
  return {
    version:4616, legacyRepaired:legacy, seed:seed, index:cur, rooms:rooms, branches:branches, route:route,
    completed:completed, claimed:claimed, curseApplied:(raw.curseApplied && typeof raw.curseApplied === 'object') ? raw.curseApplied : {},
    totalGold: checkpoint.totalGold !== undefined ? checkpoint.totalGold : (raw.totalGold || 0),
    elapsed: Math.max(0, Number(raw.elapsed) || 0), startedAt: raw.startedAt || Date.now(),
    checkpoint: checkpoint, kills: raw.kills || 0, build: checkpoint.build || raw.build || null,
    hp: checkpoint.hp !== undefined ? checkpoint.hp : raw.hp, maxHp: checkpoint.maxHp !== undefined ? checkpoint.maxHp : raw.maxHp,
    gold: checkpoint.gold !== undefined ? checkpoint.gold : raw.gold, killsTotal: checkpoint.killsTotal !== undefined ? checkpoint.killsTotal : raw.killsTotal
  };
}
function v4616DungeonApplyRoomSetup(v, room, cfg, isResume){
  const p = G.player;
  const af = room.affixId ? V45_DUNGEON_AFFIX[room.affixId] : null;
  v.modifier = (af && af.modifier) ? af.modifier : 'calm';
  v.modDef = af ? { id:af.id, name:af.name, tip:af.desc, color:af.color } : V45_MODIFIERS.calm;
  v.elapsed = 0; v.timeLeft = cfg.duration;
  const run = v.dungeon;
  if(room.type === 'curse' && !(run.curseApplied && run.curseApplied[room.idx]) && !isResume){
    p.maxHp = Math.max(40, Math.round(p.maxHp * 0.9));
    p.hp = Math.min(p.hp, p.maxHp);
    run.curseApplied = run.curseApplied || {}; run.curseApplied[room.idx] = true;
    try{ if(typeof v45Popup === 'function') v45Popup('诅咒生效：最大生命 -10%', p.x, p.y - 44, '#FF5C8A', 17); }catch(e){}
  }
  if(room.type === 'elite'){
    v45DungeonSpawnElite(v, room);
  } else if(room.type === 'boss'){
    const b = v.bossV45;
    if(b && af){
      if(af.hpMul && af.hpMul !== 1){ b.maxHp = Math.round(b.maxHp * af.hpMul); b.hp = b.maxHp; }
      if(af.dmgMul && af.dmgMul !== 1){ b.dmg = Math.round(b.dmg * af.dmgMul); }
    }
    if(b){ b.v45BaseDmg = b.dmg; b.v45BaseSp = b.sp; }
  } else if(room.type === 'treasure'){
    v45DungeonSpawnChests(v);
  }
}
function v4616DungeonSetCheckpoint(run){
  try{
    if(!run || !G || !G.player) return;
    run.checkpoint = {
      index: run.index, hp: Math.max(1, Math.round(G.player.hp)), maxHp: Math.round(G.player.maxHp),
      gold: G.gold || 0, killsTotal: G.kills || 0, totalGold: run.totalGold || 0,
      build: v45SnapshotBuild(), savedAt: Date.now()
    };
  }catch(e){}
}
function v4616DungeonSaveSnapshot(){
  try{
    const v = G && G.v45; if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
    const run = v.dungeon, prof = v45Profile();
    const cp = run.checkpoint || { index:run.index, hp:G.player.hp, maxHp:G.player.maxHp, gold:G.gold||0, killsTotal:G.kills||0, totalGold:run.totalGold||0, build:v45SnapshotBuild() };
    prof.dungeonRun = {
      schemaVersion: V4616_SCHEMA_VERSION, active: true, seed: run.seed, index: run.index, checkpointIndex: cp.index,
      rooms: v4616DeepClone(run.rooms), branches: v4616DeepClone(run.branches), route: v4616DeepClone(run.route || []),
      completed: v4616DeepClone(run.completed || {}), claimed: v4616DeepClone(run.claimed || {}), curseApplied: v4616DeepClone(run.curseApplied || {}),
      pendingBranchIdx: null, resumeFromCheckpoint: true,
      elapsed: Math.round(run.elapsed || 0), startedAt: run.startedAt || Date.now(),
      kills: run.kills || 0, killsTotal: cp.killsTotal !== undefined ? cp.killsTotal : G.kills || 0,
      gold: cp.gold !== undefined ? cp.gold : (G.gold || 0), totalGold: cp.totalGold !== undefined ? cp.totalGold : (run.totalGold || 0),
      build: v4616DeepClone(cp.build), hp: cp.hp, maxHp: cp.maxHp,
      checkpoint: v4616DeepClone(cp), savedAt: Date.now()
    };
    saveProf();
  }catch(e){}
}
function v4616BeginDungeon(pending){
  const prof = v45Profile();
  let run = null, saved = null, resumed = false;
  if(pending && pending.resume && prof.dungeonRun && prof.dungeonRun.seed){
    try{
      const fixed = v4616DungeonRepairSaved(prof.dungeonRun);
      saved = fixed;
      resumed = true;
      run = {
        seed: saved.seed, rooms: v4616DeepClone(saved.rooms), branches: v4616DeepClone(saved.branches), index: saved.index,
        route: v4616DeepClone(saved.route), completed: v4616DeepClone(saved.completed), claimed: v4616DeepClone(saved.claimed),
        curseApplied: v4616DeepClone(saved.curseApplied), checkpoint: v4616DeepClone(saved.checkpoint),
        kills: saved.kills || 0, elapsed: saved.elapsed || 0, startedAt: saved.startedAt || Date.now(),
        active: true, totalGold: saved.totalGold || 0, roomWonPending: false, fromCheckpoint: true, legacyRepaired: !!saved.legacyRepaired
      };
    }catch(e){ saved = null; run = null; resumed = false; }
  }
  if(!run){
    const seed = (pending && pending.seed) || ('d' + Date.now().toString(36));
    const lay = v4616DungeonGenLayers(seed, false);
    run = {
      seed: seed, rooms: lay.rooms, branches: lay.branches, index: 0, route: [{ layer:0, type:lay.rooms[0].type, name:lay.rooms[0].name }],
      completed: {}, claimed: {}, curseApplied: {}, checkpoint: null,
      kills: 0, elapsed: 0, startedAt: Date.now(), active: true, totalGold: 0, roomWonPending: false
    };
  }
  const idx = Math.max(0, Math.min(run.rooms.length - 1, run.index));
  run.index = idx;
  const room = run.rooms[idx];
  if(!room){ // 极端坏档：回退到第 0 间
    const lay = v4616DungeonGenLayers(run.seed || ('d' + Date.now().toString(36)), true);
    run.seed = run.seed || ('d' + Date.now().toString(36)); run.rooms = lay.rooms; run.branches = lay.branches; run.index = 0; run.checkpoint = null; resumed = false;
  }
  const curRoom = run.rooms[run.index];
  const cfg = v4616DungeonRoomCfg(curRoom, run.seed);
  V45_STAGES[cfg.stageId] = cfg;
  const ok = v45BeginStage({ stageId: cfg.stageId, route: 'safe', modifier: 'calm' });
  if(!ok || !G || !G.v45) return false;
  const v = G.v45;
  v.mode = 'dungeon'; v.dungeon = run; v.stageId = null; v.isBossCfg = !!cfg.isBoss;
  v45StripModifierBanner();
  const p = G.player;
  if(saved){
    v45ApplyBuild(saved.build);
    if(saved.hp !== undefined) p.hp = clamp(saved.hp, 1, p.maxHp);
    if(saved.gold !== undefined) G.gold = saved.gold;
    if(saved.killsTotal !== undefined) G.kills = saved.killsTotal;
    v.dungeon.elapsed = saved.elapsed || 0;
    v.dungeon.totalGold = saved.totalGold || 0;
  } else {
    p.hp = p.maxHp; G.gold = 24; G.kills = 0;
  }
  v4616DungeonApplyRoomSetup(v, curRoom, cfg, resumed);
  if(!resumed){ v4616DungeonSetCheckpoint(run); }
  v45DungeonSaveSnapshot();
  if(resumed){
    const cp = run.checkpoint || {};
    V45_UI.overlay = {
      type:'dungeon_resume_notice', v4616Resume:true, roomIndex:run.index, roomType:curRoom.type, roomName:curRoom.name,
      title:'从检查点继续 · 第 ' + (run.index + 1) + ' / 4 间',
      subtitle:'当前房间将从未完成起点重新开始',
      lines:[
        '房间：' + (V45_ROOM_TYPE_NAME[curRoom.type] || curRoom.type) + ' · ' + curRoom.name,
        '本房间进度将重置；已完成房间的奖励不会重复领取',
        '检查点：生命 ' + Math.round(p.hp) + '/' + Math.round(p.maxHp) + ' · 金币 ' + (G.gold || 0) + ' · 已完成 ' + Object.keys(run.completed || {}).filter(function(k){ return run.completed[k]; }).length + ' 间',
        '种子：' + String(run.seed).slice(0, 14) + ' · 路线 ' + (run.route || []).map(function(r){ return (V45_ROOM_TYPE_NAME[r.type] || r.type); }).join(' → '),
        run.legacyRepaired ? '检测到旧版/不完整存档，已安全降级为当前房间检查点' : '检查点会自动保存；退出后可从本房间重新挑战'
      ],
      msg:''
    };
    MODE = 'v45overlay';
  } else if(curRoom.type === 'event') v45DungeonOpenEvent(v);
  else if(curRoom.type === 'shop') v45DungeonOpenShop(v);
  else { MODE = 'playing'; try{ v45Banner('随机秘境 · 第 1 间：' + curRoom.name); }catch(e){} }
  return true;
}
function v4616DungeonLoadRoom(v, idx){
  const run = v && v.dungeon; if(!run) return;
  run.index = idx; run.roomWonPending = false;
  const room = run.rooms[idx]; if(!room) return;
  const cfg = v4616DungeonRoomCfg(room, run.seed);
  V45_STAGES[cfg.stageId] = cfg;
  v45ResetField(v, cfg);
  v.mode = 'dungeon'; v.dungeon = run; v.stageId = null; v.isBossCfg = !!cfg.isBoss;
  v45InitObjectsAndObjectives(v, cfg, null);
  v45FixObjectiveTotals(v);
  v4616DungeonApplyRoomSetup(v, room, cfg, false);
  if(['battle','elite','boss','curse'].includes(room.type) && cfg.facilities && cfg.facilities.length){
    v45InitMechanics(v, cfg, 'safe');
  }
  run.roomStartAt = Date.now();
  v4616DungeonSetCheckpoint(run);
  V45_UI.overlay = null;
  v45DungeonSaveSnapshot();
  if(room.type === 'event') v45DungeonOpenEvent(v);
  else if(room.type === 'shop') v45DungeonOpenShop(v);
  else { MODE = 'playing'; try{ v45Banner('第 ' + (idx + 1) + ' 间：' + (V45_ROOM_TYPE_NAME[room.type] || '') + ' · ' + room.name); }catch(e){} }
}
function v4616DungeonRoomWon(){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
  const run = v.dungeon;
  if(run.roomWonPending) return;
  run.roomWonPending = true;
  const idx = run.index, room = run.rooms[idx];
  run.completed = run.completed || {}; run.claimed = run.claimed || {};
  let goldGain = 0;
  if(run.claimed[idx] === undefined){
    goldGain = 16 + (room.type === 'elite' ? 16 : 0) + (room.type === 'boss' ? 44 : 0) + (room.type === 'treasure' ? 32 : 0) + (room.type === 'curse' ? 24 : 0);
    run.claimed[idx] = goldGain;
    G.gold = (G.gold || 0) + goldGain;
    run.totalGold = (run.totalGold || 0) + goldGain;
    run.completed[idx] = true;
  } else {
    // 已完成/已领取的房间再次进入不重复发奖（检查点恢复也不会重复领取）
    goldGain = run.claimed[idx] || 0;
  }
  v45HealPlayer(room.type === 'treasure' ? 0.20 : 0.12, '秘境恢复');
  v45CleanupField(v);
  if(idx >= run.rooms.length - 1){ v45DungeonFinishRun(true, '秘境通关！'); return; }
  const nextIdx = idx + 1;
  const hasBranch = !!(run.branches && Array.isArray(run.branches[nextIdx]) && run.branches[nextIdx].length >= 2 && nextIdx < run.rooms.length - 1);
  if(hasBranch){
    // 保留默认占位房间（供旧接口/存档结构读取），玩家确认分支后再替换为所选房间
    const candidates = run.branches[nextIdx].map(function(c){ return Object.assign({}, c, { idx:nextIdx, risk:c.risk || (V4616_ROOM_META[c.type]||{}).risk, rewardText:c.rewardText || (V4616_ROOM_META[c.type]||{}).reward, effectText:c.effectText || (V4616_ROOM_META[c.type]||{}).effect }); });
    V45_UI.overlay = {
      type:'dungeon_branch', v4616Branch:true, nextIdx:nextIdx, fromIdx:idx, candidates:candidates, pickedIdx:null, locked:false, v4616Msg:'',
      title:'选择下一层路线', subtitle:'第 ' + (idx + 1) + ' 间已清理 · 金币 +' + goldGain + ' · 恢复 ' + (room.type === 'treasure' ? 20 : 12) + '% 生命'
    };
    MODE = 'v45overlay';
    return;
  }
  const nextRoom = run.rooms[nextIdx];
  V45_UI.overlay = {
    type: 'dungeon_clear', room: room, nextIdx: nextIdx, nextRoom: nextRoom, goldGain: goldGain,
    title: '房 间 清 理 完 成 ！', subtitle: '金币 +' + goldGain + ' · 恢复 ' + (room.type === 'treasure' ? 20 : 12) + '% 生命',
    lines: ['已完成：' + V45_ROOM_TYPE_NAME[room.type] + ' · ' + room.name, '下一间：' + V45_ROOM_TYPE_NAME[nextRoom.type] + ' · ' + nextRoom.name, '本房间奖励已记录，不会重复领取']
  };
  MODE = 'v45overlay';
}
function v4616DungeonChooseBranch(pickedIdx){
  const ov = V45_UI.overlay, v = G && G.v45;
  if(!ov || ov.type !== 'dungeon_branch' || !ov.v4616Branch || !v || !v.dungeon) return false;
  const cand = (ov.candidates || [])[pickedIdx]; if(!cand) return false;
  const run = v.dungeon, idx = ov.nextIdx;
  run.rooms[idx] = Object.assign({}, cand, { idx:idx });
  run.route = Array.isArray(run.route) ? run.route : [];
  run.route.push({ layer:idx, type:cand.type, name:cand.name, risk:cand.risk, choice:true });
  try{ if(run.branches && run.branches[idx]){ run.route.push({ layer:idx, alt:run.branches[idx].map(function(c){ return c.type; }), picked:cand.type }); } }catch(e){}
  try{ v4616Track('dungeon_branch_pick', { seed:run.seed, layer:idx, picked:cand.type, layerIndex:idx }); }catch(e){}
  try{ sfx('pick'); }catch(e){}
  V45_UI.overlay = null;
  v4616DungeonLoadRoom(v, idx);
  return true;
}
function v4616DungeonAdvanceRoom(){
  const v = G && G.v45;
  if(!v || v.mode !== 'dungeon' || !v.dungeon || v.finished) return;
  const run = v.dungeon;
  if(run.index >= run.rooms.length - 1){ v45DungeonFinishRun(true, '秘境通关！'); return; }
  run.completed = run.completed || {}; run.completed[run.index] = true;
  V45_UI.overlay = null;
  const nextIdx = run.index + 1;
  if(!run.rooms[nextIdx]){
    const br = run.branches && run.branches[nextIdx];
    if(br && br.length){ run.rooms[nextIdx] = Object.assign({}, br[0], { idx:nextIdx }); }
  }
  v4616DungeonLoadRoom(v, nextIdx);
}
function v4616DungeonResumeConfirm(){
  const ov = V45_UI.overlay, v = G && G.v45;
  if(!ov || ov.type !== 'dungeon_resume_notice') return false;
  const room = v && v.dungeon && v.dungeon.rooms[v.dungeon.index]; if(!room) return false;
  V45_UI.overlay = null;
  if(room.type === 'event') v45DungeonOpenEvent(v);
  else if(room.type === 'shop') v45DungeonOpenShop(v);
  else { MODE = 'playing'; try{ v45Banner('检查点继续 · 第 ' + (v.dungeon.index + 1) + ' 间：' + room.name); }catch(e){} }
  try{ v4616Track('dungeon_resume_confirm', { seed:v.dungeon.seed, index:v.dungeon.index }); }catch(e){}
  return true;
}

function v4616DrawDungeonBranchOverlay(ov, rectsOut){
  const cands = ov.candidates || [], mob = W < 680;
  const pw = Math.min(W - 24, 660);
  const cardH = mob ? 92 : 170, gap = 8;
  const cardsH = mob ? (cands.length * cardH + (cands.length - 1) * gap) : cardH;
  const headH = 90, detailH = 40, footH = 62;
  const ph = Math.min(H - 18, headH + cardsH + detailH + footH + 24);
  const px = (W - pw) / 2, py = Math.max(8, (H - ph) / 2), rx = px + 18, rw = pw - 36;
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,18,0.84)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(15,13,32,0.98)'; ctx.strokeStyle = 'rgba(139,108,255,0.75)'; ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(139,108,255,0.22)'; rr(px + 14, py + 12, pw - 28, 5, 2.5); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + (mob ? 19 : 21) + 'px ' + FONT;
  ctx.fillText('选 择 下 一 层 路 线', W / 2, py + 36);
  ctx.fillStyle = '#C4B5FD'; ctx.font = '700 11.5px ' + FONT;
  ctx.fillText(v45ClipText(ov.subtitle || '', pw - 32, 11.5, 700), W / 2, py + 60);
  ctx.fillStyle = '#FFE27A'; ctx.font = '800 11px ' + FONT;
  ctx.fillText(ov.locked ? '已锁定路线 · 点击下方按钮进入；不同路线会改变下一间房间类型与奖励' : '路线选择会真正改变后续房间类型、风险与奖励（可点击锁定后确认）', W / 2, py + 78);
  const rows = [];
  if(mob){
    for(let i = 0; i < cands.length; i++){
      const c = cands[i], y = py + headH + i * (cardH + gap), sel = ov.pickedIdx === i, dim = ov.locked && !sel;
      const r = { x:rx, y:y, w:rw, h:cardH };
      ctx.save(); if(dim) ctx.globalAlpha = 0.42;
      ctx.fillStyle = sel ? hexA(c.color, 0.24) : 'rgba(255,255,255,0.055)';
      ctx.strokeStyle = sel ? c.color : hexA(c.color, 0.45); ctx.lineWidth = sel ? 2.6 : 1.5;
      rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hexA(c.color, 0.25); ctx.beginPath(); ctx.arc(r.x + 26, r.y + 24, 15, 0, 6.283); ctx.fill();
      ctx.fillStyle = c.color; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(c.glyph || '?', r.x + 26, r.y + 25);
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = '900 13.5px ' + FONT;
      ctx.fillText((V45_ROOM_TYPE_NAME[c.type] || c.type) + ' · ' + c.name, r.x + 50, r.y + 17);
      const riskTxt = '风险 ' + (c.risk || '中'), rw2 = v45FitTextW(riskTxt, 10, 800) + 14, rbx = r.x + r.w - rw2 - 8;
      ctx.fillStyle = hexA(c.color, 0.20); ctx.strokeStyle = hexA(c.color, 0.75); ctx.lineWidth = 1; rr(rbx, r.y + 7, rw2, 17, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.color; ctx.font = '800 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(riskTxt, rbx + rw2 / 2, r.y + 16);
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFE27A'; ctx.font = '800 11px ' + FONT;
      ctx.fillText(v45ClipText('预计奖励：' + (c.rewardText || ''), r.w - 62, 11, 800), r.x + 50, r.y + 38);
      ctx.fillStyle = '#D6D0EC'; ctx.font = '700 10.8px ' + FONT;
      ctx.fillText(v45ClipText('路线效果：' + (c.effectText || ''), r.w - 62, 10.8, 700), r.x + 50, r.y + 57);
      ctx.fillStyle = sel ? c.color : '#9CA3AF'; ctx.font = '800 10.5px ' + FONT;
      ctx.fillText(sel ? '● 已锁定该路线' : '点击选择该路线', r.x + 50, r.y + 76);
      ctx.restore();
      rows.push({ x:r.x, y:r.y, w:r.w, h:r.h, idx:i, id:'branch_'+i });
    }
  } else {
    const cw = (rw - gap * 2) / 3;
    for(let i = 0; i < cands.length; i++){
      const c = cands[i], x = rx + i * (cw + gap), y = py + headH, sel = ov.pickedIdx === i, dim = ov.locked && !sel;
      const r = { x:x, y:y, w:cw, h:cardH };
      ctx.save(); if(dim) ctx.globalAlpha = 0.42;
      ctx.fillStyle = sel ? hexA(c.color, 0.24) : 'rgba(255,255,255,0.055)';
      ctx.strokeStyle = sel ? c.color : hexA(c.color, 0.45); ctx.lineWidth = sel ? 2.8 : 1.5;
      rr(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hexA(c.color, 0.25); ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 30, 20, 0, 6.283); ctx.fill();
      ctx.fillStyle = c.color; ctx.font = '900 17px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(c.glyph || '?', r.x + r.w / 2, r.y + 31);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 14px ' + FONT; ctx.fillText((V45_ROOM_TYPE_NAME[c.type] || c.type) + ' · ' + c.name, r.x + r.w / 2, r.y + 60, r.w - 16);
      ctx.fillStyle = c.color; ctx.font = '800 10.5px ' + FONT; ctx.fillText('风险：' + (c.risk || '中') + (sel ? ' · ● 已锁定' : ''), r.x + r.w / 2, r.y + 80);
      ctx.fillStyle = '#FFE27A'; ctx.font = '800 10.5px ' + FONT; ctx.textAlign = 'left';
      v45Wrap('预计奖励：' + (c.rewardText || ''), r.x + 10, r.y + 98, r.w - 20, 14, 10.5, '#FFE27A', 800, 2, 'left');
      v45Wrap('路线效果：' + (c.effectText || ''), r.x + 10, r.y + 130, r.w - 20, 14, 10.2, '#D6D0EC', 700, 2, 'left');
      ctx.restore();
      rows.push({ x:r.x, y:r.y, w:r.w, h:r.h, idx:i, id:'branch_'+i });
    }
  }
  let dy = py + headH + cardsH + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.055)'; rr(rx, dy, rw, detailH, 12); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const picked = ov.locked ? cands[ov.pickedIdx] : null;
  if(picked){
    ctx.fillStyle = picked.color; ctx.font = '900 12px ' + FONT;
    ctx.fillText('已锁定：' + (V45_ROOM_TYPE_NAME[picked.type] || picked.type) + ' · ' + picked.name + ' — ' + (picked.effectText || ''), W / 2, dy + detailH / 2 + 1, rw - 20);
  } else {
    ctx.fillStyle = ov.v4616Msg ? '#FFB3BC' : '#C4B5FD'; ctx.font = '800 12px ' + FONT;
    ctx.fillText(ov.v4616Msg || '点击一张路线卡锁定，再点「进入该房间」；选择将写入本局路线并决定下一间房', W / 2, dy + detailH / 2 + 1, rw - 20);
  }
  const by = py + ph - 54, bmainW = rw;
  const primary = { x:rx, y:by, w:bmainW, h:42, label:'进入该房间 →' };
  drawBtn(primary, primary.label, picked ? '#FFD23F' : 'rgba(120,113,108,0.75)', picked ? '#FFE066' : '#9CA3AF', 13.5);
  rectsOut.rows = rows;
  rectsOut.primary = { x:primary.x, y:primary.y, w:primary.w, h:primary.h, enabled:!!picked };
  rectsOut.secondary = null;
  ctx.restore();
}
function v4616DrawDungeonResumeNotice(ov, rectsOut){
  const mob = W < 620, pw = Math.min(W - 24, 540), headH = 94, linesH = (ov.lines || []).length * 22 + 18, footH = 64;
  const ph = Math.min(H - 24, headH + linesH + footH + 26), px = (W - pw) / 2, py = (H - ph) / 2, rx = px + 18, rw = pw - 36;
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,18,0.84)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(15,13,32,0.98)'; ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 2.5; rr(px, py, pw, ph, 22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(34,211,238,0.22)'; rr(px + 14, py + 12, pw - 28, 5, 2.5); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + (mob ? 18 : 21) + 'px ' + FONT; ctx.fillText(ov.title || '从检查点继续', W / 2, py + 38, pw - 28);
  ctx.fillStyle = '#7FF3FF'; ctx.font = '800 12.5px ' + FONT; ctx.fillText(ov.subtitle || '', W / 2, py + 64, pw - 28);
  let ly = py + headH + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.055)'; rr(rx, ly - 4, rw, linesH, 12); ctx.fill();
  ctx.font = '700 11.5px ' + FONT; ctx.textAlign = 'left';
  (ov.lines || []).forEach(function(t, i){
    ctx.fillStyle = i === 1 ? '#FFE27A' : '#D6D0EC';
    ctx.fillText(v45ClipText('· ' + t, rw - 20, 11.5, 700), rx + 10, ly + 14 + i * 22);
  });
  const by = py + ph - 54, primary = { x:rx, y:by, w:rw, h:42, label:'继续挑战本房间 →' };
  drawBtn(primary, primary.label, '#22D3EE', '#67E8F9', 13.5);
  rectsOut.rows = [];
  rectsOut.primary = { x:primary.x, y:primary.y, w:primary.w, h:primary.h, enabled:true };
  rectsOut.secondary = null;
  ctx.restore();
}

/* ==========================================================================
 * P2 5.3：剧情玩法机制模板（先落地 2 种：限时逃生 / 工位防守，按关卡分配，不修改其他关卡）
 * ========================================================================== */
const V4616_STORY_TEMPLATES = {
  escape: { id:'escape', name:'限时逃生', glyph:'逃', color:'#FF9F1C', summary:'先完成前置目标解锁出口，再冲到发光安全门进入安全区；倒计时结束前完成。',
    steps:['完成前置目标（击败监工 / 收集文件或补给）','沿屏幕边缘指引前往已解锁的安全门','进入安全区即通关'],
    /* 可复用模板：任一关卡挂到 escape 模板后，若缺出口目标则自动补一个“完成前置目标后开启”的逃生出口 */
    apply: function(stageId, cfg){
      if(!cfg) return null;
      cfg.objectives = Array.isArray(cfg.objectives) ? cfg.objectives : [];
      let eo = cfg.objectives.find(function(o){ return o && o.type === 'escape'; });
      let synthetic = false;
      if(!eo){
        const req = cfg.objectives.filter(function(o){ return o && o.key && o.type !== 'escape'; }).slice(0, 1).map(function(o){ return o.key; });
        eo = { type:'escape', key:'tmpl_escape', label:'逃生出口', count:1, requires:req, x:-300, y:220, r:82 };
        cfg.objectives.push(eo); synthetic = true;
      }
      cfg.v4616Template = 'escape'; cfg.v4616TemplateName = this.name;
      return { template:'escape', stageId:stageId, objectiveKey:eo.key, objectiveType:eo.type, synthetic:synthetic };
    } },
  defend: { id:'defend', name:'工位防守', glyph:'防', color:'#4D96FF', summary:'保护地图中央设施不被拆毁，坚持到倒计时结束，同时清理骚扰敌人；设施耐久 ≥80% 可拿三星。',
    steps:['守在中央工位 / 服务器附近清怪','别让敌人持续围攻设施','坚持倒计时结束；设施剩余耐久 ≥80% 拿三星'],
    /* 可复用模板：任一关卡挂到 defend 模板后，若缺防守目标则自动补中央工位+防守计时+敌人优先拆设施 */
    apply: function(stageId, cfg){
      if(!cfg) return null;
      cfg.objectives = Array.isArray(cfg.objectives) ? cfg.objectives : [];
      let dobj = cfg.objectives.find(function(o){ return o && o.type === 'defend'; });
      let synthetic = false;
      if(!dobj){
        const sec = Math.min(90, Math.max(30, cfg.duration || 90));
        dobj = { type:'defend', key:'tmpl_defend', label:'守住中央工位', count:sec, elapsed:0, text:'守住工位 ' + sec + ' 秒',
          struct:{ kind:'workstation', name:'中央工位', hp:900, x:0, y:0, r:46 } };
        cfg.objectives.unshift(dobj); synthetic = true;
        if(!cfg.spawnGoal) cfg.spawnGoal = 'structure';
        if(!cfg.spawnGoalRatio) cfg.spawnGoalRatio = 0.6;
      }
      cfg.v4616Template = 'defend'; cfg.v4616TemplateName = this.name;
      return { template:'defend', stageId:stageId, objectiveKey:dobj.key, objectiveType:dobj.type, synthetic:synthetic };
    } }
};
const V4616_STORY_MECH_ASSIGN = {
  '2-2': 'escape', '2-3': 'escape', '3-1': 'escape',
  '1-3': 'defend', '4-3': 'defend', '5-3': 'defend'
};
function v4616StoryTemplateForStage(stageId){
  const id = V4616_STORY_MECH_ASSIGN[stageId];
  return id ? V4616_STORY_TEMPLATES[id] : null;
}
function v4616ApplyStoryTemplates(){
  try{
    if(typeof V45_STAGES === 'undefined' || !V45_STAGES) return;
    Object.keys(V4616_STORY_MECH_ASSIGN).forEach(function(sid){
      const cfg = V45_STAGES[sid]; if(!cfg) return;
      const tmpl = v4616StoryTemplateForStage(sid);
      if(tmpl && typeof tmpl.apply === 'function') tmpl.apply(sid, cfg);
    });
  }catch(e){ console.warn('[v4616 story templates]', e); }
}
function v4616StoryMechTip(stageId){
  const tmpl = v4616StoryTemplateForStage(stageId);
  if(!tmpl) return false;
  v4616PushTip('关卡机制 · ' + tmpl.name + '：' + tmpl.summary, tmpl.color, 6.2);
  v4616Track('story_mechanic_shown', { stageId:stageId, template:tmpl.id });
  return true;
}
/* 剧情机制模板的常驻空间指引（只在已分配的 6 关生效；不暂停、不阻断战斗，只强化“出口/防守目标在哪”） */
function v4616DrawStoryMechanicOverlay(){
  try{
    if(typeof MODE === 'undefined' || MODE !== 'playing') return;
    if(typeof G === 'undefined' || !G || !G.player || !G.v45 || !G.v45.storyTemplate) return;
    if(G.v45.finished) return;
    const st = G.v45.storyTemplate, id = st.id, p = G.player;
    const ux = W / 2, uy = H / 2;
    const scr = function(x, y){ return { x:x - G.cam.x + ux, y:y - G.cam.y + uy }; };
    ctx.save();
    if(id === 'escape'){
      const v = G.v45, ex = v.exits && v.exits[0];
      if(ex){
        const sp = scr(ex.x, ex.y), ps = scr(p.x, p.y);
        const active = !!ex.active, col = active ? '#22D3EE' : '#94A3B8';
        ctx.strokeStyle = hexA(col, active ? 0.30 : 0.18); ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -(G.clock * 28) % 20;
        ctx.beginPath(); ctx.moveTo(ps.x, ps.y); ctx.lineTo(sp.x, sp.y); ctx.stroke(); ctx.setLineDash([]);
        if(active){
          const pulse = 0.5 + 0.5 * Math.sin(G.clock * 5);
          ctx.strokeStyle = hexA('#22D3EE', 0.45 + 0.35 * pulse); ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, ex.r * 0.78 + pulse * 8, 0, 6.283); ctx.stroke();
          ctx.fillStyle = 'rgba(8,32,40,0.88)'; ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 1.4;
          const txt = '安全出口 · 距 ' + Math.round(Math.hypot(ex.x - p.x, ex.y - p.y) / 10) + 'm · 倒计时 ' + fmtTime(Math.max(0, v.timeLeft));
          ctx.font = '800 11px ' + FONT; const tw = ctx.measureText(txt).width + 20;
          const bx = clamp(sp.x - tw / 2, 8, W - tw - 8), by = clamp(sp.y + ex.r + 8, 8, H - 30);
          rr(bx, by, tw, 22, 11); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#A5F3FC'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, by + 11.5);
        } else {
          const txt = '逃生出口未开启 · 先完成前置目标';
          ctx.font = '800 11px ' + FONT; const tw = ctx.measureText(txt).width + 20;
          const bx = clamp(sp.x - tw / 2, 8, W - tw - 8), by = clamp(sp.y - ex.r - 32, 8, H - 30);
          ctx.fillStyle = 'rgba(18,20,34,0.86)'; ctx.strokeStyle = 'rgba(148,163,184,0.75)'; ctx.lineWidth = 1.2;
          rr(bx, by, tw, 22, 11); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#CBD5E1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, by + 11.5);
        }
        // 出口不在屏内（或离屏幕中心太远）时，在屏幕安全区画方向箭头
        const off = sp.x < 30 || sp.x > W - 30 || sp.y < 120 || sp.y > H - 140;
        if(off){
          const ang = Math.atan2(ex.y - p.y, ex.x - p.x);
          const padX = 30, topPad = W < 620 ? 300 : 130, botPad = W < 620 ? 190 : 150;
          const cx = clamp(ux + Math.cos(ang) * 260, padX, W - padX);
          const cy = clamp(uy + Math.sin(ang) * 200, topPad, H - botPad);
          ctx.translate(cx, cy); ctx.rotate(ang);
          ctx.fillStyle = hexA(col, 0.92); ctx.strokeStyle = '#0B0817'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-9, -11); ctx.lineTo(-4, 0); ctx.lineTo(-9, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.rotate(-ang);
          ctx.fillStyle = col; ctx.font = '900 9.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(active ? '出口' : '未开启', 0, 20);
        }
      }
    } else if(id === 'defend'){
      const s = G.v45.struct;
      if(s && !s.dead){
        const sp = scr(s.x, s.y), ps = scr(p.x, p.y);
        const hpK = clamp(s.hp / s.maxHp, 0, 1), col = hpK > 0.4 ? '#4D96FF' : '#EF4444';
        const pulse = 0.5 + 0.5 * Math.sin(G.clock * 4);
        ctx.strokeStyle = hexA(col, 0.24 + 0.16 * pulse); ctx.lineWidth = 3; ctx.setLineDash([6, 10]); ctx.lineDashOffset = (G.clock * 18) % 16;
        ctx.beginPath(); ctx.moveTo(ps.x, ps.y); ctx.lineTo(sp.x, sp.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = hexA(col, 0.75); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, s.r + 22 + pulse * 5, 0, 6.283); ctx.stroke();
        ctx.fillStyle = hexA(col, 0.10); ctx.beginPath(); ctx.arc(sp.x, sp.y, s.r + 22, 0, 6.283); ctx.fill();
        const txt = '工位防守 · 设施耐久 ' + Math.ceil(hpK * 100) + '% · 剩余 ' + fmtTime(Math.max(0, G.v45.timeLeft));
        ctx.font = '800 11px ' + FONT; const tw = ctx.measureText(txt).width + 20;
        const bx = clamp(sp.x - tw / 2, 8, W - tw - 8), by = clamp(sp.y - s.r - 68, 8, H - 30);
        ctx.fillStyle = 'rgba(8,20,44,0.88)'; ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 1.4;
        rr(bx, by, tw, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#DBEAFE'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, by + 11.5);
      }
    }
    ctx.restore();
  }catch(e){}
}
/* 模板验收探针：返回当前关卡实际机制状态（不参与玩法） */
function v4616StoryDamageStruct(dmg){
  try{
    const v = G && G.v45, s = v && v.struct;
    if(!s || s.dead) return { ok:false, reason:'no_struct' };
    if(typeof v45DamageStructure === 'function'){ v45DamageStructure(dmg || 0, s.x, s.y); return { ok:true, hp:s.hp, dead:!!s.dead }; }
    return { ok:false, reason:'fn_missing' };
  }catch(e){ return { ok:false, reason:String(e) }; }
}
function v4616StoryMechStatus(){
  try{
    const v = G && G.v45;
    if(!v) return null;
    const tmpl = v.storyTemplate || (v.stageId ? v4616StoryTemplateForStage(v.stageId) : null);
    if(!tmpl) return null;
    const out = { stageId:v.stageId || null, template:tmpl.id || null, name:tmpl.name || null, objectives:(v.objectives || []).map(function(o){ return { key:o.key, type:o.type, done:!!o.done, count:o.count, progress:o._progress || 0 }; }) };
    if(tmpl.id === 'escape'){
      const ex = (v.exits || [])[0] || null;
      out.exit = ex ? { key:ex.key, x:ex.x, y:ex.y, r:ex.r, active:!!ex.active, requires:(ex.requires || []).slice(), progress:ex.progress || 0, objDone:!!(ex.objKey && (v.objectives || []).some(function(o){ return o.key === ex.objKey && o.done; })) } : null;
      out.timeLeft = v.timeLeft || 0;
    } else if(tmpl.id === 'defend'){
      const s = v.struct || null;
      out.struct = s ? { kind:s.kind, name:s.name, hp:s.hp, maxHp:s.maxHp, dead:!!s.dead, x:s.x, y:s.y, r:s.r } : null;
      out.timeLeft = v.timeLeft || 0;
    }
    return out;
  }catch(e){ return null; }
}

/* ==========================================================================
 * P2 5.4：怪物信息分级补充提示（普通怪不常驻血条 / 精英标识+血条 / BOSS 读条预警已在 V4.6.0 实现，这里补危险技能文字）
 * ========================================================================== */
function v4616DrawMonsterTierHints(){
  try{
    if(typeof G === 'undefined' || !G || !G.enemies || !G.player || !G.cam) return;
    if(MODE !== 'playing' || G.v45) return;
    const stMon = (typeof v46State === 'function') ? v46State() : null;
    if(stMon && (stMon.paused || stMon.modal)) return;
    const cam = G.cam, left = cam.x - W / 2 - 40, right = cam.x + W / 2 + 40, top = cam.y - H / 2 - 40, bottom = cam.y + H / 2 + 40;
    let count = 0;
    ctx.save();
    for(const e of G.enemies){
      if(!e || e.dead || e.boss) continue;
      if(e.x < left || e.x > right || e.y < top || e.y > bottom) continue;
      const sx = e.x - cam.x + W / 2, sy = e.y - cam.y + H / 2;
      const charging = e.v46Archetype === 'charge' && e.v46ChargeState === 'warn';
      if(charging){
        const txt = '⚠ 蓄力冲锋 · 横向闪开';
        ctx.font = '800 10.5px ' + FONT;
        const tw = ctx.measureText(txt).width + 14, bx = clamp(sx - tw / 2, 8, W - tw - 8), by = Math.max(90, sy - e.r - 48);
        ctx.fillStyle = 'rgba(40,8,12,0.90)'; rr(bx, by, tw, 17, 8); ctx.fill();
        ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 1.2; rr(bx, by, tw, 17, 8); ctx.stroke();
        ctx.fillStyle = '#FFD1D1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, by + 9);
        count++;
      } else if(e.elite && e.special && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 250 && count < 3){
        const txt = '精英 · 危险技能';
        ctx.font = '800 10px ' + FONT;
        const tw = ctx.measureText(txt).width + 12, bx = clamp(sx - tw / 2, 8, W - tw - 8), by = Math.max(90, sy - e.r - 48);
        ctx.fillStyle = 'rgba(32,24,4,0.86)'; rr(bx, by, tw, 16, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 1.1; rr(bx, by, tw, 16, 8); ctx.stroke();
        ctx.fillStyle = '#FFE9A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + tw / 2, by + 8.5);
        count++;
      }
    }
    ctx.restore();
  }catch(e){}
}

/* ==========================================================================
 * P2 5.5：结算「本局构筑复盘」（全部来自本局真实统计，胜负均展示，重开自然清零）
 * ========================================================================== */
const V4616_REVIEW_CFG = {
  highTakenMul: 2.2, focusPct: 70, lowCombo: 30,
  reco: {
    evolve: '优先把主武器升到可进化等级，质变后再补被动',
    defense: '承伤偏高：下局多拿移速 / 护盾，避免贴脸',
    focus: '伤害来源过于集中：补一件副武器或增伤被动，提升清群效率',
    combo: '连杀偏低：优先补范围 / 清群武器，加快清怪节奏',
    keep: '保持当前构筑，下一局优先补移速与生存'
  }
};
function v4616WeaponDisplayName(id){
  try{ if(typeof WEAPONS !== 'undefined' && WEAPONS[id] && WEAPONS[id].name) return WEAPONS[id].name; }catch(e){}
  const map = { slipper:'拖鞋', horn:'喇叭', keyboard:'键盘', bomb:'表情包', skill:'技能', combo:'连杀' };
  return map[id] || String(id);
}
function v4616PassiveDisplayName(id){
  try{
    if(typeof PASSIVES !== 'undefined' && Array.isArray(PASSIVES)){
      const d = PASSIVES.find(function(x){ return x && x.id === id; });
      if(d && d.name) return d.name;
    }
  }catch(e){}
  return String(id);
}
function v4616BuildRunReview(res){
  res = res || {};
  const win = !!res.win;
  const p = (G && G.player) || {};
  let weapons = Array.isArray(p.weapons) ? p.weapons.slice() : [];
  if(!weapons.length && G && Array.isArray(G.usedWeapons)) weapons = G.usedWeapons.map(function(id){ return { id:id, lvl:1, evolved:false }; });
  const main = weapons.slice().sort(function(a, b){ return (b.lvl || 1) - (a.lvl || 1); })[0] || null;
  const evolved = weapons.filter(function(w){ return !!(w && w.evolved); }).length;
  const mainWeapon = main ? v4616WeaponDisplayName(main.id) : '—';
  const weaponLevel = main ? (main.lvl || 1) : 0;
  // 被动列表：兼容 {id,count} / {id,lvl} / 纯 id 字符串 / map 对象
  let plist = [];
  try{
    if(Array.isArray(p.passives)) plist = p.passives;
    else if(p.passives && typeof p.passives === 'object') plist = Object.keys(p.passives).map(function(k){ return { id:k, count:p.passives[k] }; });
  }catch(e){}
  const passives = plist.map(function(x){
    if(typeof x === 'string') return { id:x, count:1 };
    return { id:(x && (x.id || x.key)) || '', count:(x && (x.count || x.lvl || x.stacks || 1)) || 1 };
  }).filter(function(x){ return x.id; }).sort(function(a, b){ return b.count - a.count; });
  const passivesText = passives.length ? passives.slice(0, 4).map(function(x){ return v4616PassiveDisplayName(x.id) + '×' + x.count; }).join('、') : '无';
  // 最高伤害来源
  const dby = (G && G.dmgBy) || {};
  const entries = Object.keys(dby).map(function(k){ return { id:k, val:Math.max(0, Number(dby[k]) || 0) }; }).filter(function(e){ return e.val > 0; }).sort(function(a, b){ return b.val - a.val; });
  const sumDmg = entries.reduce(function(s, e){ return s + e.val; }, 0);
  const top = entries[0] || null;
  const topDamageName = top ? v4616WeaponDisplayName(top.id) : '暂无统计';
  const topDamageVal = top ? Math.round(top.val) : 0;
  const topDamagePct = top && sumDmg > 0 ? Math.round(top.val / sumDmg * 100) : 0;
  // BOSS 结果
  let bossResult = '未遭遇';
  try{
    if(res.kind === 'rush') bossResult = '连战 ' + (res.cleared || 0) + '/' + (res.total || 3);
    else if(res.kind === 'dungeon') bossResult = res.win ? '秘境 BOSS 已击败' : '未击败秘境 BOSS';
    else if(res.kind === 'story' || res.kind === 'hidden') bossResult = res.win ? '关卡目标达成' : '未通关';
    else if(G){
      const b = G.boss;
      if(b) bossResult = (b.dead || b.hp <= 0 || G.bossDefeated || G.bossKilled) ? '已击败' : '未击败';
      else bossResult = G.bossDefeated || G.bossKilled ? '已击败' : '未遭遇';
    }
  }catch(e){}
  const kills = (G && G.kills) || 0;
  const elites = (G && G.elitesKilled) || 0;
  const maxCombo = (G && G.maxCombo) || 0;
  const dmgTaken = Math.round((G && G.dmgTaken) || 0);
  const tSec = (G && G.t > 0) ? G.t : (res.timeSec || res.elapsed || 0);
  const survival = tSec > 0 ? fmtTime(tSec) : '—';
  let failReason = '';
  if(!win){
    try{
      const st = (typeof v46State === 'function') ? v46State() : null;
      failReason = (st && st.deathCause) || res.reason || ((res.kind === 'story' || res.kind === 'hidden') ? '主线目标未完成' : '生命值归零');
    }catch(e){ failReason = res.reason || '生命值归零'; }
  }
  const cfg = V4616_REVIEW_CFG;
  let recommend = cfg.reco.keep;
  if(!evolved && weapons.length) recommend = cfg.reco.evolve;
  else if(dmgTaken > Math.max(120, (p.maxHp || 100) * cfg.highTakenMul)) recommend = cfg.reco.defense;
  else if(topDamagePct >= cfg.focusPct) recommend = cfg.reco.focus;
  else if(maxCombo < cfg.lowCombo) recommend = cfg.reco.combo;
  const review = {
    win:win, kind:res.kind || (G && G.v45 ? 'story' : 'classic'), mainWeapon:mainWeapon, weaponLevel:weaponLevel, evolved:evolved,
    weaponCount:weapons.length, passivesText:passivesText, topDamageName:topDamageName, topDamageVal:topDamageVal, topDamagePct:topDamagePct,
    kills:kills, elites:elites, bossResult:bossResult, maxCombo:maxCombo, dmgTaken:dmgTaken, survival:survival, tSec:tSec,
    failReason:failReason, recommend:recommend,
    buildSummary: (weapons.length ? weapons.slice().sort(function(a, b){ return (b.lvl || 1) - (a.lvl || 1); }).slice(0, 3).map(function(w){ return v4616WeaponDisplayName(w.id) + ' Lv' + (w.lvl || 1) + (w.evolved ? '·进化' : ''); }).join(' / ') : '—')
  };
  return review;
}
function v4616ReviewLines(rv, narrow){
  const lines = [];
  lines.push('主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 进化 ' + rv.evolved + ' / ' + rv.weaponCount + ' 件');
  lines.push('主要被动：' + rv.passivesText);
  lines.push('最高伤害：' + rv.topDamageName + (rv.topDamageVal ? ' ' + fmtNum(rv.topDamageVal) + '（' + rv.topDamagePct + '%）' : '') + ' · 击杀 ' + rv.kills + ' · 精英 ' + rv.elites);
  lines.push('BOSS：' + rv.bossResult + ' · 最高连杀 ' + rv.maxCombo + ' · 承伤 ' + fmtNum(rv.dmgTaken) + ' · 存活 ' + rv.survival);
  if(!rv.win) lines.push('失败原因：' + rv.failReason + '（客观记录）');
  else lines.push('结果：' + (rv.kind === 'rush' ? 'BOSS 连战' : (rv.kind === 'dungeon' ? '随机秘境' : '经典/剧情')) + ' 通关');
  lines.push('下一局建议：' + rv.recommend);
  if(narrow){
    // 手机窄屏合并为 5 行，避免溢出卡片
    return [
      '主武器：' + rv.mainWeapon + (rv.weaponLevel ? ' Lv' + rv.weaponLevel : '') + ' · 进化 ' + rv.evolved + '/' + rv.weaponCount + ' · 被动 ' + rv.passivesText,
      '最高伤害：' + rv.topDamageName + (rv.topDamageVal ? ' ' + fmtNum(rv.topDamageVal) + '(' + rv.topDamagePct + '%)' : '') + ' · 击杀 ' + rv.kills + ' · 精英 ' + rv.elites,
      'BOSS：' + rv.bossResult + ' · 连杀 ' + rv.maxCombo + ' · 承伤 ' + fmtNum(rv.dmgTaken) + ' · 存活 ' + rv.survival,
      rv.win ? ('结果：' + (rv.kind === 'rush' ? 'BOSS 连战' : (rv.kind === 'dungeon' ? '随机秘境' : '经典/剧情')) + ' 通关') : ('失败原因：' + rv.failReason + '（客观记录）'),
      '建议：' + rv.recommend
    ];
  }
  return lines.slice(0, 6);
}
function v4616DrawReviewCard(x, y, w, rv){
  const narrow = w < 470;
  const lines = v4616ReviewLines(rv, narrow).slice(0, 5);
  const h = 118;
  ctx.save();
  ctx.fillStyle = 'rgba(18,14,40,0.92)'; ctx.strokeStyle = 'rgba(139,108,255,0.55)'; ctx.lineWidth = 1.4;
  rr(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C4B5FD'; ctx.font = '900 11.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('本局构筑复盘 · 真实统计', x + 12, y + 13);
  ctx.fillStyle = 'rgba(196,181,253,0.55)'; ctx.font = '700 9.5px ' + FONT; ctx.textAlign = 'right';
  ctx.fillText('胜负均展示 · 重开自动清零', x + w - 12, y + 13);
  ctx.textAlign = 'left';
  for(let i = 0; i < lines.length; i++){
    const ly = y + 32 + i * 17.5;
    ctx.fillStyle = i === lines.length - 1 ? '#FFE27A' : (i === 3 && !rv.win ? '#FFB3BC' : '#E5E7EB');
    ctx.font = (i === lines.length - 1 ? '800 ' : '700 ') + (narrow ? 10.2 : 10.8) + 'px ' + FONT;
    ctx.fillText(lines[i], x + 12, ly, w - 24);
  }
  ctx.restore();
}

/* 经典模式结算页：给 summary 页签增加复盘卡空间，并由 drawEndScreen 外层绘制复盘卡 */
function v4616EndTabRects(){
  const pw = Math.min(720, W - 22), px = W / 2 - pw / 2;
  const mb = overMenuBtn(), pb = overBtn();
  const hasTags = !!(G && (G.specialTitle || G.newBest)); const fsRank = Math.round(Math.min(25, W * 0.046));
  const titleY = MODE === 'win' ? H * 0.085 : H * 0.095;
  const line2Y = titleY + (MODE === 'win' ? Math.round(Math.min(44, W * 0.058)) : Math.round(Math.min(68, W * 0.095))) * 0.92;
  const areaTop = line2Y + 10, areaBot = mb.y - 24, areaH = areaBot - areaTop;
  const narrow = W < 620;
  const headH = (narrow ? 88 : 34) + fsRank * 0.45 + 12 + (hasTags ? 22 : 0);
  let v46EndCardN = 0;
  if(END_TAB === 'summary' && typeof v46ClassicEndFields === 'function'){ try{ const _v46ef = v46ClassicEndFields(MODE === 'win'); v46EndCardN = (_v46ef && _v46ef.length) ? 1 : 0; }catch(e){} }
  const reviewExtra = (END_TAB === 'summary' && G && !G.v45) ? 144 : 0;
  const bodyH = narrow ? (END_TAB === 'summary' ? 104 + v46EndCardN * 28 + reviewExtra : 214) : (END_TAB === 'summary' ? 138 + v46EndCardN * 28 + reviewExtra : 128);
  const panelH = Math.min(areaH, headH + 34 + bodyH + 46);
  const py = Math.round(areaTop + Math.max(0, (areaH - panelH) / 2));
  const tw = Math.min(94, (pw - 28) / 2), th = 30, ty = py + (narrow ? 64 : 14);
  return { summary:{ x: px + pw - 24 - tw * 2 - 6, y: ty, w: tw, h: th }, detail:{ x: px + pw - 24 - tw, y: ty, w: tw, h: th }, panel:{ x:px, y:py, w:pw, h:panelH } };
}
function v4616DrawClassicEndReview(win){
  try{
    if(!G || G.v45 || MODE === 'menu' || MODE === 'playing') return;
    if(typeof END_TAB !== 'undefined' && END_TAB !== 'summary') return;
    const tr = endTabRects();
    const rv = v4616BuildRunReview({ kind:'classic', win:!!win });
    const w = tr.panel.w - 28, x = tr.panel.x + 14;
    const hintTop = tr.panel.y + tr.panel.h - 24;
    const y = Math.max(tr.panel.y + 12, hintTop - 118 - 4);
    v4616DrawReviewCard(x, y, w, rv);
  }catch(e){}
}

/* V4.5 结算页（剧情/隐藏/连战/秘境）：复制原绘制流程并在统计条下插入复盘卡 */
function v4616DrawV45Result(){
  const v = G && G.v45; if(!v) return;
  const res = v.result || { kind:'story', win:false, name:'关卡', rewards:[], newUnlocks:[] };
  const win = !!res.win;
  const acc = win ? '#FFD23F' : '#FF6B6B';
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if(win){ bg.addColorStop(0, 'rgba(24,20,56,0.97)'); bg.addColorStop(1, 'rgba(10,8,24,0.99)'); }
  else { bg.addColorStop(0, 'rgba(48,14,22,0.97)'); bg.addColorStop(1, 'rgba(10,6,14,0.99)'); }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createRadialGradient(W / 2, H * 0.22, 10, W / 2, H * 0.22, W * 0.7);
  g2.addColorStop(0, win ? 'rgba(255,210,63,0.16)' : 'rgba(255,59,48,0.14)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  const pw = Math.min(W - 24, 620);
  const ph = Math.min(H - 24, win ? 660 : 560);
  const px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = 'rgba(16,14,34,0.96)'; ctx.strokeStyle = hexA(acc, 0.65); ctx.lineWidth = 2.5;
  rr(px, py, pw, ph, 24); ctx.fill(); ctx.stroke();
  let title = '', subtitle = '';
  if(res.kind === 'rush'){
    title = win ? 'BOSS 三 连 破 ！' : '连 战 中 断';
    subtitle = 'BOSS 连战 · 击破 ' + (res.cleared || 0) + ' / ' + (res.total || 3) + ' 位' + (res.timeSec ? ' · 用时 ' + fmtTime(res.timeSec) : '');
  } else if(res.kind === 'dungeon'){
    title = win ? '秘 境 通 关 ！' : '秘 境 挑 战 失 败';
    subtitle = '随机秘境 · 清理 ' + (res.roomsCleared || 0) + ' / ' + (res.total || 4) + ' 间 · 用时 ' + fmtTime(res.elapsed || 0) + ' · 种子 ' + String(res.seed || '').slice(0, 12);
  } else {
    title = win ? (res.hidden ? '隐 藏 关 卡 完 成 ！' : '关 卡 完 成 ！') : '挑 战 失 败';
    const rn = res.routeId && V45_ROUTES[res.routeId] ? ' · ' + V45_ROUTES[res.routeId].name : '';
    subtitle = (res.stageId ? res.stageId + ' · ' : '') + (res.name || '') + rn + (res.timeSec ? ' · 用时 ' + fmtTime(res.timeSec) : '');
  }
  const titleFs = v45FitSize(title, pw - 40, W < 520 ? 24 : 30, 900);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = acc; ctx.font = '900 ' + titleFs + 'px ' + FONT;
  ctx.fillText(title, W / 2, py + 46);
  ctx.fillStyle = '#C4B5FD'; ctx.font = '700 12.5px ' + FONT;
  const subLs = v45WrapLines(subtitle, pw - 40, 12.5, 700).slice(0, 2);
  subLs.forEach(function(l, i){ ctx.fillText(l, W / 2, py + 78 + i * 17); });
  let yy = py + 102;
  const hasStars = (res.kind === 'story' || res.kind === 'hidden' || res.stageId) && res.stars !== undefined;
  if(hasStars){
    const stars = Math.max(0, Math.min(3, res.stars || 0));
    const starStr = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
    ctx.fillStyle = stars > 0 ? '#FFD23F' : '#6B7280'; ctx.font = '900 ' + (W < 520 ? 32 : 38) + 'px ' + FONT;
    ctx.fillText(starStr, W / 2, yy + 22);
    yy += 50;
    const star3Desc = res.hidden ? '无伤无死亡通关' : (v45StageCfg(res.stageId) && v45StageCfg(res.stageId).star3Text) || '更短时间通关';
    const conds = [
      { ok:!!win, text: win ? ('通关' + (res.hidden ? '隐藏关卡' : '关卡')) : '未通关' },
      { ok:stars >= 2, text: res.hidden ? '不使用复活' : '不死通关' },
      { ok:stars >= 3, text: star3Desc }
    ];
    ctx.font = '800 12px ' + FONT;
    for(let i=0;i<conds.length;i++){
      const cy = yy + i * 20;
      ctx.textAlign = 'left'; ctx.fillStyle = conds[i].ok ? '#86EFAC' : '#9CA3AF';
      ctx.fillText(conds[i].ok ? '✓ ' : '○ ', px + 40 + (W < 520 ? 0 : 30), cy + 7);
      ctx.fillStyle = conds[i].ok ? '#FFFFFF' : '#9CA3AF';
      ctx.fillText(v45ClipText(conds[i].text, pw - (W < 520 ? 110 : 170), 12, 800), px + 64 + (W < 520 ? 0 : 30), cy + 7);
    }
    yy += 66;
  } else {
    yy += 4;
  }
  // 统计条
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; rr(px + 18, yy, pw - 36, 38, 12); ctx.fill();
  ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let statLine = '击杀 ' + (G.kills || 0) + '  ·  等级 Lv' + (G.player ? G.player.level : 1);
  if(res.kind === 'rush') statLine += '  ·  积分 ' + (res.score || 0);
  if(res.kind === 'story' || res.kind === 'hidden') statLine += '  ·  用时 ' + fmtTime(res.timeSec || 0);
  if(res.kind === 'dungeon') statLine += '  ·  清理 ' + (res.roomsCleared || 0) + ' 间';
  ctx.fillText(v45ClipText(statLine, pw - 48, 12, 800), W / 2, yy + 19);
  yy += 46;
  // 本局构筑复盘（真实统计）
  const rv = v4616BuildRunReview(res);
  v4616DrawReviewCard(px + 18, yy, pw - 36, rv);
  yy += 118 + 8;
  const storyFail = !win && (res.kind === 'story' || res.kind === 'hidden');
  if(storyFail){
    const undone = (res.objectives || []).filter(function(o){ return !o.done; });
    const reasonMap = { '任务超时':'时间耗尽前未完成全部主线目标', '你倒下了':'生命值归零，倒在了工位上' };
    const reasonTxt = reasonMap[res.reason] || res.reason || '未完成全部主线目标';
    ctx.textAlign = 'left'; ctx.fillStyle = '#FF6B6B'; ctx.font = '900 13px ' + FONT; ctx.textBaseline = 'middle';
    if(yy + 18 < py + ph - 70){ ctx.fillText('未完成目标', px + 26, yy + 6); yy += 20; }
    const maxRewardBottom = py + ph - 114;
    if(undone.length){
      for(const o of undone){
        if(yy > maxRewardBottom - 10) break;
        ctx.fillStyle = 'rgba(255,59,48,0.14)'; rr(px + 22, yy - 5, pw - 44, 24, 8); ctx.fill();
        ctx.fillStyle = '#FF8A8A'; ctx.font = '900 12.5px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText(v45ClipText('✗ ' + o.label + '  ' + o.text, pw - 64, 12.5, 900), px + 32, yy + 7);
        yy += 29;
      }
    } else if(yy + 12 < maxRewardBottom){
      ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.fillText('· 继续挑战，完成主线目标即可通关', px + 30, yy + 7); yy += 22;
    }
    yy += 2;
    if(yy + 8 < maxRewardBottom){
      ctx.fillStyle = '#9CA3AF'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'left';
      ctx.fillText(v45ClipText('失败原因：' + reasonTxt, pw - 48, 11, 700), px + 26, yy + 7);
      yy += 20;
      if(yy + 8 < maxRewardBottom && undone.some(function(o){ return o.type === 'collect'; })){
        ctx.fillStyle = '#FCD34D'; ctx.font = '700 11px ' + FONT;
        ctx.fillText(v45ClipText('提示：跟着屏幕边缘的箭头走，可以找到遗漏的任务物品', pw - 48, 11, 700), px + 26, yy + 7);
      }
    }
  } else {
    const rewards = (res.rewards || []).slice();
    if(res.kind === 'rush' && res.intermissionLog && res.intermissionLog.length && !rewards.some(function(x){ return String(x).indexOf('战间强化') === 0; })){
      // 战间强化记录加入展示
      const picks = res.intermissionLog.map(function(x){ return x.nextBossName + '前选「' + x.pickedName + '」'; }).join(' → ');
      rewards.push('战间强化：' + picks);
    }
    if(res.newUnlocks && res.newUnlocks.length){
      const names = res.newUnlocks.map(function(id){ const c = V45_STAGES[id]; return c ? (id + ' ' + c.name) : id; });
      rewards.push('解锁：' + names.join('、'));
    }
    if(res.kind === 'story' || res.kind === 'hidden'){
      if(res.elevator) rewards.push('电梯上升：第 ' + res.elevator.from + ' 章 → 第 ' + res.elevator.to + ' 章');
      if(res.ending) rewards.push('剧情通关：恭喜抵达大结局！');
    }
    if(!rewards.length) rewards.push(win ? '通关成功' : '再接再厉，调整路线与异变再战！');
    const maxRewardBottom = py + ph - 88;
    ctx.textAlign = 'left'; ctx.fillStyle = acc; ctx.font = '900 13px ' + FONT;
    if(yy + 16 < maxRewardBottom){ ctx.fillText('获得奖励', px + 26, yy + 6); yy += 20; } else { yy = maxRewardBottom; }
    let rcount = 0;
    ctx.font = '800 12px ' + FONT;
    for(const line of rewards){
      const ls = v45WrapLines('· ' + line, pw - 64, 12, 800).slice(0, 2);
      let stop = false;
      for(const l of ls){
        if(yy > maxRewardBottom - 14){ stop = true; break; }
        ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(l, px + 30, yy + 7);
        yy += 18; rcount++;
      }
      if(stop || yy > maxRewardBottom - 14) break;
    }
    if(rcount === 0 && yy + 8 < maxRewardBottom){
      ctx.fillStyle = '#9CA3AF'; ctx.fillText('继续挑战可解锁更多奖励', px + 30, yy + 7);
    }
  }
  const buttons = [];
  const isSpecial = res.kind === 'rush' || res.kind === 'dungeon';
  const nextId = (!isSpecial && win && res.stageId) ? v45NextStageId(res.stageId) : null;
  if(win && nextId && V45_STAGES[nextId]) buttons.push({ id:'next', label:'下一关 →', color:'#FFD23F', hover:'#FFE066' });
  if(isSpecial && win) buttons.push({ id:'replay', label: res.kind === 'rush' ? '再来一次' : '再开一局', color:'#FFD23F', hover:'#FFE066' });
  else buttons.push({ id:'replay', label: win ? '重玩本关' : (isSpecial ? (res.kind === 'rush' ? '再次挑战' : '再开一局') : '重试本关'), color: win ? '#A855F7' : '#FFD23F', hover: win ? '#C4B5FD' : '#FFE066' });
  buttons.push({ id:'map', label:'返回地图', color:'#E5E7EB', hover:'#FFFFFF' });
  const n = buttons.length, gap = 10;
  const totalW = Math.min(pw - 36, n * 170 + (n - 1) * gap);
  const bw = (totalW - (n - 1) * gap) / n;
  const by = py + ph - 58;
  const bx0 = W / 2 - totalW / 2;
  const rects = { buttons: [], nextId: nextId };
  for(let i=0;i<n;i++){
    const b = { x: bx0 + i * (bw + gap), y: by, w: bw, h: 44, label: buttons[i].label };
    drawBtn(b, b.label, buttons[i].color, buttons[i].hover, W < 520 ? 13 : 15);
    rects.buttons.push({ x:b.x, y:b.y, w:b.w, h:b.h, id:buttons[i].id });
  }
  rects.primary = rects.buttons[v45ResultPrimaryId(res) === 'next' ? 0 : (rects.buttons.length - 1)];
  V45_UI.resultRects = rects;
  ctx.restore();
}

/* ==========================================================================
 * 运行时包装 / 交互捕获 / 测试 API
 * ========================================================================== */
var V4616_INSTALLED = false;
const V4616_ORIG_FN = {};
function v4616PointIn(r, p){ try{ return typeof pointInRect === 'function' ? pointInRect(p, r) : (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h); }catch(e){ return false; } }
function v4616SoftSfx(name){ try{ if(typeof sfx === 'function') sfx(name); }catch(e){} }

function v4616TryOverlayPointer(p){
  try{
    if(MODE !== 'v45overlay') return false;
    const ov = V45_UI.overlay, rr = V45_UI.overlayRects || {};
    if(!ov) return false;
    if(ov.type === 'rush_next' && ov.v4616Choice){
      for(const row of (rr.rows || [])){
        if(v4616PointIn(row, p)){
          if(!ov.locked){
            ov.pickedId = row.id; ov.locked = true; ov.v4616Msg = '';
            v4616SoftSfx('pick');
            v4616Track('rush_intermission_select', { afterBoss:ov.runIndex, picked:row.id });
          }
          return true;
        }
      }
      if(rr.primary && v4616PointIn(rr.primary, p)){ v4616SoftSfx('pick'); v4616RushConfirmChoice(); return true; }
      if(rr.secondary && v4616PointIn(rr.secondary, p)){
        v4616SoftSfx('back'); v4616Track('rush_intermission_exit', { runIndex:ov.runIndex });
        try{ v45ExitActiveToMap(); }catch(e){}
        return true;
      }
      return true;
    }
    if(ov.type === 'dungeon_branch' && ov.v4616Branch){
      for(const row of (rr.rows || [])){
        if(v4616PointIn(row, p)){
          if(!ov.locked){
            ov.pickedIdx = row.idx; ov.locked = true; ov.v4616Msg = '';
            v4616SoftSfx('pick');
            v4616Track('dungeon_branch_select', { nextIdx:ov.nextIdx, pickedIdx:row.idx, type:(ov.candidates[row.idx] || {}).type });
          }
          return true;
        }
      }
      if(rr.primary && v4616PointIn(rr.primary, p)){
        if(ov.pickedIdx === null || ov.pickedIdx === undefined || !ov.locked){ ov.v4616Msg = '请先点击选择一条路线'; v4616SoftSfx('deny'); return true; }
        v4616SoftSfx('pick'); v4616DungeonChooseBranch(ov.pickedIdx); return true;
      }
      return true;
    }
    if(ov.type === 'dungeon_resume_notice'){
      if(rr.primary && v4616PointIn(rr.primary, p)){ v4616SoftSfx('pick'); v4616DungeonResumeConfirm(); return true; }
      return true;
    }
    return false;
  }catch(e){ return false; }
}
function v4616CapturePointer(p, e){
  try{
    if(!p) return false;
    // 设置页：重置新手教学（逐项重新提示）
    if(MODE === 'menu' && menuPage === 'settings'){
      try{
        const rows = settingsControls().rows;
        if(rows && rows.resetTut && v4616PointIn(rows.resetTut, p)){
          v4616ResetTutorial();
          try{ if(typeof showMenuToast === 'function') showMenuToast('新手教学已重置：下一局逐项重新提示'); }catch(err){}
          v4616SoftSfx('pick');
          return true;
        }
      }catch(err){}
    }
    if(MODE === 'playing' && G && !G.v45 && V4616_UI.protectRect && v4616PointIn(V4616_UI.protectRect, p)){
      G.v4616ProtectionShowUntil = (G.t || 0) + 4.2;
      v4616Track('protection_hint_open', { t:G.t });
      return true;
    }
    return v4616TryOverlayPointer(p);
  }catch(e){ return false; }
}
function v4616CaptureKey(e, k){
  try{
    if(k === 'f9'){ v4616OpenDebugPanel(); return true; }
    if(MODE === 'v45overlay' && V45_UI.overlay){
      const ov = V45_UI.overlay, rr = V45_UI.overlayRects || {};
      if(ov.type === 'rush_next' && ov.v4616Choice){
        if(!ov.locked && (k === '1' || k === '2' || k === '3')){
          const row = (rr.rows || [])[Number(k) - 1];
          if(row){ ov.pickedId = row.id; ov.locked = true; ov.v4616Msg = ''; v4616SoftSfx('pick'); }
        } else if(k === 'enter' || k === ' '){ v4616RushConfirmChoice(); }
        else if(k === 'escape'){ try{ v45ExitActiveToMap(); }catch(err){} }
        return true;
      }
      if(ov.type === 'dungeon_branch' && ov.v4616Branch){
        if(!ov.locked && (k === '1' || k === '2' || k === '3')){
          const row = (rr.rows || [])[Number(k) - 1];
          if(row){ ov.pickedIdx = row.idx; ov.locked = true; ov.v4616Msg = ''; v4616SoftSfx('pick'); }
        } else if(k === 'enter' || k === ' '){ v4616OverlayPrimaryAction(); }
        return true;
      }
      if(ov.type === 'dungeon_resume_notice'){
        if(k === 'enter' || k === ' ' || k === 'escape') v4616DungeonResumeConfirm();
        return true;
      }
    }
    return false;
  }catch(err){ return false; }
}
function v4616OverlayClick(p){
  if(v4616TryOverlayPointer(p)) return true;
  return V4616_ORIG_FN.overlayClick ? V4616_ORIG_FN.overlayClick.apply(this, arguments) : false;
}
function v4616OverlayPrimaryAction(){
  try{
    const ov = V45_UI.overlay; if(!ov) return;
    if(ov.type === 'rush_next' && ov.v4616Choice){ v4616RushConfirmChoice(); return; }
    if(ov.type === 'dungeon_branch' && ov.v4616Branch){
      if(ov.pickedIdx === null || ov.pickedIdx === undefined || !ov.locked){ ov.v4616Msg = '请先点击选择一条路线'; v4616SoftSfx('deny'); return; }
      v4616DungeonChooseBranch(ov.pickedIdx); return;
    }
    if(ov.type === 'dungeon_resume_notice'){ v4616DungeonResumeConfirm(); return; }
  }catch(e){}
  if(V4616_ORIG_FN.overlayPrimary) V4616_ORIG_FN.overlayPrimary.apply(this, arguments);
}
function v4616DrawOverlay(){
  const v = G && G.v45, ov = V45_UI.overlay;
  if(!v || !ov){ try{ if(typeof V45_UI !== 'undefined') V45_UI.overlayRects = null; }catch(e){} return; }
  const rects = { rows:[], primary:null, secondary:null };
  if(ov.type === 'rush_next' && ov.v4616Choice){
    v4616DrawRushChoiceOverlay(ov, rects); V45_UI.overlayRects = rects; return;
  }
  if(ov.type === 'dungeon_branch' && ov.v4616Branch){
    v4616DrawDungeonBranchOverlay(ov, rects); V45_UI.overlayRects = rects; return;
  }
  if(ov.type === 'dungeon_resume_notice'){
    v4616DrawDungeonResumeNotice(ov, rects); V45_UI.overlayRects = rects; return;
  }
  if(V4616_ORIG_FN.drawOverlay) V4616_ORIG_FN.drawOverlay.apply(this, arguments);
}
function v4616OverlayRects(){ return V45_UI.overlayRects || null; }

function v4616TrackEndOnce(win){
  try{
    if(!G || G._v4616EndTracked) return;
    G._v4616EndTracked = true;
    const st = (typeof v46State === 'function') ? v46State() : null;
    v4616Track('battle_end', {
      result: win ? 'win' : 'lose', mode:(G.modeId || (G.v45 ? ((G.v45.result && G.v45.result.kind) || 'v45') : 'normal')),
      t: Math.round((G.t || 0) * 10) / 10, kills: G.kills || 0, level:(G.player && G.player.level) || 1,
      cause: (!win && st && st.deathCause) ? String(st.deathCause) : ''
    });
  }catch(e){}
}
function v4616DrawRuntimeOverlayLayer(){
  if(compactBattle()){
    if(G.v46.modal && G.v46.modal.type==='fate') v4616DrawFateTutorialOverlay();
    return;
  }
  try{
    if(MODE === 'playing' && G){
      if(!G.v45){
        v4616DrawProtectionOverlay();
        v4616DrawMonsterTierHints();
        v4616DrawLevelHintOverlay();
      } else {
        v4616DrawStoryMechanicOverlay();
      }
      v4616DrawTipsOverlay();
      if(!G.v45) v4616DrawTutorialCard();
      try{ if(G.v46 && G.v46.modal && G.v46.modal.type === 'fate') v4616DrawFateTutorialOverlay(); }catch(e){}
    }
    if((MODE === 'over' || MODE === 'win') && G) v4616TrackEndOnce(MODE === 'win');
  }catch(e){}
}

function v4616InstallRuntimeWrappers(){
  if(V4616_INSTALLED) return;
  V4616_INSTALLED = true;
  // 0) schema 迁移（旧存档备份到 abs_save_bak_v4615）
  v4616EnsureProfileSchema();
  v4616SyncModeMeta();
  v4616SetRoomTypeNames();

  // 1) 结算页签 / 结算绘制
  try{ if(typeof endTabRects === 'function'){ V4616_ORIG_FN.endTabRects = endTabRects; v46Assign('endTabRects', v4616EndTabRects); } }catch(e){ console.warn('[v4616 endTabRects]', e); }
  try{
    if(typeof drawEndScreen === 'function'){
      V4616_ORIG_FN.drawEndScreen = drawEndScreen;
      v46Assign('drawEndScreen', function(win){
        const r = V4616_ORIG_FN.drawEndScreen.apply(this, arguments);
        v4616DrawClassicEndReview(!!win);
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 drawEndScreen]', e); }
  try{ if(typeof v45DrawResult === 'function') v46Assign('v45DrawResult', v4616DrawV45Result); }catch(e){ console.warn('[v4616 v45DrawResult]', e); }

  // 2) HUD 安全区：简单 HUD 覆盖（去掉与阶段条重叠的血条保护横幅）；其余 HUD 由 apply_v45 源码补丁接入 v4616HudLayout()
  try{ if(typeof drawRetentionSimpleHUD === 'function') v46Assign('drawRetentionSimpleHUD', v4616DrawRetentionSimpleHUD); }catch(e){ console.warn('[v4616 simpleHUD]', e); }
  try{
    if(typeof skillBtnRect === 'function'){
      V4616_ORIG_FN.skillBtnRect = skillBtnRect;
      v46Assign('skillBtnRect', function(){
        const r = V4616_ORIG_FN.skillBtnRect.apply(this, arguments);
        try{ const sb = Math.min(v4616SafeInsets().bottom, 34); if(r && typeof r.cy === 'number') r.cy = Math.min(r.cy, H - sb - r.r - 10); }catch(e){}
        return r;
      });
    }
  }catch(e){}

  // 3) 剧情地图 / 路线 / 详情安全区覆盖（V4.5）
  try{
    if(typeof v45MapLayout === 'function') v46Assign('v45MapLayout', v4616MapLayout);
    if(typeof v45DetailBuildRects === 'function') v46Assign('v45DetailBuildRects', v4616DetailBuildRects);
    if(typeof v45DetailLayoutContent === 'function') v46Assign('v45DetailLayoutContent', v4616DetailLayoutContent);
    if(typeof v45DrawDetailContent === 'function') v46Assign('v45DrawDetailContent', v4616DrawDetailContent);
    if(typeof v45DrawMobileDetail === 'function') v46Assign('v45DrawMobileDetail', v4616DrawMobileDetail);
  }catch(e){ console.warn('[v4616 v45 map]', e); }

  // 4) Boss 连战
  try{
    if(typeof v45RushBossDefeated === 'function') v46Assign('v45RushBossDefeated', v4616RushBossDefeated);
    if(typeof v45BeginRush === 'function') v46Assign('v45BeginRush', v4616BeginRush);
    if(typeof v45RushSaveSnapshot === 'function'){ V4616_ORIG_FN.rushSave = v45RushSaveSnapshot; v46Assign('v45RushSaveSnapshot', v4616RushSaveSnapshot); }
    if(typeof v45RushFinishRun === 'function'){
      V4616_ORIG_FN.rushFinish = v45RushFinishRun;
      v46Assign('v45RushFinishRun', function(won, reason){
        const v = G && G.v45, run = v && v.rush;
        const r = V4616_ORIG_FN.rushFinish.apply(this, arguments);
        try{
          if(v && v.result){
            v.result.intermissionLog = v4616DeepClone((run && run.intermissionLog) || []) || [];
            if(v.result.intermissionLog.length){
              const picks = v.result.intermissionLog.map(function(x){ return x.nextBossName + '前选「' + x.pickedName + '」'; }).join(' → ');
              v.result.rewards = Array.isArray(v.result.rewards) ? v.result.rewards : [];
              v.result.rewards.push('战间强化：' + picks);
            }
            v.result.review = v4616BuildRunReview(v.result);
            try{ saveProf(); }catch(e){}
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 rush]', e); }

  // 5) 随机秘境
  try{
    if(typeof v45DungeonGenRooms === 'function') v46Assign('v45DungeonGenRooms', v4616DungeonGenRooms);
    if(typeof v45DungeonRoomCfg === 'function'){ V4616_ORIG_FN.dungeonRoomCfg = v45DungeonRoomCfg; v46Assign('v45DungeonRoomCfg', v4616DungeonRoomCfg); }
    if(typeof v45DungeonSaveSnapshot === 'function') v46Assign('v45DungeonSaveSnapshot', v4616DungeonSaveSnapshot);
    if(typeof v45BeginDungeon === 'function') v46Assign('v45BeginDungeon', v4616BeginDungeon);
    if(typeof v45DungeonLoadRoom === 'function') v46Assign('v45DungeonLoadRoom', v4616DungeonLoadRoom);
    if(typeof v45DungeonRoomWon === 'function') v46Assign('v45DungeonRoomWon', v4616DungeonRoomWon);
    if(typeof v45DungeonAdvanceRoom === 'function') v46Assign('v45DungeonAdvanceRoom', v4616DungeonAdvanceRoom);
  }catch(e){ console.warn('[v4616 dungeon]', e); }

  // 6) 统一覆盖层绘制与主操作
  try{
    if(typeof v45DrawOverlay === 'function'){ V4616_ORIG_FN.drawOverlay = v45DrawOverlay; v46Assign('v45DrawOverlay', v4616DrawOverlay); }
    if(typeof v45OverlayClick === 'function'){ V4616_ORIG_FN.overlayClick = v45OverlayClick; v46Assign('v45OverlayClick', v4616OverlayClick); }
    if(typeof v45OverlayPrimaryAction === 'function'){ V4616_ORIG_FN.overlayPrimary = v45OverlayPrimaryAction; v46Assign('v45OverlayPrimaryAction', v4616OverlayPrimaryAction); }
  }catch(e){ console.warn('[v4616 overlay]', e); }

  // 7) 剧情机制模板（2 种可复用模板：限时逃生 / 工位防守，仅分配到 6 个关卡）
  try{ v4616ApplyStoryTemplates(); }catch(e){ console.warn('[v4616 story templates init]', e); }
  try{
    if(typeof v45BeginStage === 'function'){
      V4616_ORIG_FN.beginStage = v45BeginStage;
      v46Assign('v45BeginStage', function(opts){
        let sid = '';
        try{
          sid = (opts && opts.stageId) || (typeof V45_UI !== 'undefined' && V45_UI.selStage) || '';
          const tmpl0 = sid ? v4616StoryTemplateForStage(sid) : null;
          if(tmpl0 && typeof tmpl0.apply === 'function' && typeof V45_STAGES !== 'undefined' && V45_STAGES[sid]) tmpl0.apply(sid, V45_STAGES[sid]);
        }catch(e){}
        const r = V4616_ORIG_FN.beginStage.apply(this, arguments);
        try{
          if(r && G && G.v45){
            sid = (opts && opts.stageId) || (G.v45.stageId || sid || '');
            const tmpl = sid ? v4616StoryTemplateForStage(sid) : null;
            if(tmpl){
              if(typeof tmpl.apply === 'function' && G.v45.cfg) tmpl.apply(sid, G.v45.cfg);
              G.v45.storyTemplate = { id:tmpl.id, name:tmpl.name, color:tmpl.color };
              G.v45.v4616Mech = { template:tmpl.id, startedAt:(typeof G.clock === 'number' ? G.clock : 0) };
              v4616StoryMechTip(sid);
            }
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 beginStage]', e); }

  // 8) 非阻断教学：首颗经验豆 / 首次升级 / 首次命运卡
  try{
    if(typeof window !== 'undefined'){
      const origDefer = window.v4614DeferLevelUp;
      window.v4614DeferLevelUp = function(){
        try{
          if(typeof G !== 'undefined' && G && !G.v45 && G.player && G.pendingLv > 0 && v4616TutorialActiveFor('levelup') && !v4616TutDone('levelup')) return true;
        }catch(e){}
        return typeof origDefer === 'function' ? origDefer.apply(this, arguments) : false;
      };
      const origPending = window.v4615OpenPending;
      window.v4615OpenPending = function(){
        const r = typeof origPending === 'function' ? origPending.apply(this, arguments) : false;
        try{
          if(typeof MODE !== 'undefined' && MODE === 'levelup' && G){
            const tro = v4616TutStateForRun(); if(tro) tro.levelOpened = true;
            G.v4616LevelHintUntil = 0;
            v4616Track('upgrade_modal_open', { pending:G.pendingLv, t:G.t });
          }
        }catch(e){}
        return r;
      };
    }
  }catch(e){ console.warn('[v4616 level defer]', e); }
  try{
    if(typeof chooseUpgrade === 'function'){
      V4616_ORIG_FN.chooseUpgrade = chooseUpgrade;
      v46Assign('chooseUpgrade', function(i){
        const r = V4616_ORIG_FN.chooseUpgrade.apply(this, arguments);
        try{
          if(r !== false && G){
            v4616TutMark('levelup');
            const tro = v4616TutStateForRun(); if(tro) tro.levelOpened = true;
            G.v4616LevelHintUntil = 0;
            if(!G._v4616FirstUpgrade){ G._v4616FirstUpgrade = true; v4616Track('first_upgrade', { t:G.t, level:(G.player && G.player.level) || 1 }); }
            v4616Track('upgrade_choose', { idx:i, t:G.t, pending:G.pendingLv || 0 });
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 chooseUpgrade]', e); }
  try{
    if(typeof v46OpenFateModal === 'function'){
      V4616_ORIG_FN.openFate = v46OpenFateModal;
      v46Assign('v46OpenFateModal', function(){
        const r = V4616_ORIG_FN.openFate.apply(this, arguments);
        try{
          const s = v46State();
          if(s && s.modal && s.modal.type === 'fate'){
            s.modal.v4616Tut = v4616TutorialActiveFor('fate');
            if(s.modal.v4616Tut) v4616Track('fatecard_open', { t:(G && G.t) || 0, tutorial:true });
          }
        }catch(e){}
        return r;
      });
    }
    if(typeof v46ChooseFate === 'function'){
      V4616_ORIG_FN.chooseFate = v46ChooseFate;
      v46Assign('v46ChooseFate', function(i){
        const r = V4616_ORIG_FN.chooseFate.apply(this, arguments);
        try{
          if(r){
            v4616TutMark('fate');
            const tro = v4616TutStateForRun(); if(tro) tro.fateHinted = true;
            v4616Track('fatecard_select', { idx:i, t:(G && G.t) || 0 });
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 fate]', e); }

  // 9) 护盾（连战战间恢复满血转化的护盾；仅当前 run 的角色对象，随重开清理）
  try{
    if(typeof hurtPlayer === 'function'){
      V4616_ORIG_FN.hurtPlayer = hurtPlayer;
      v46Assign('hurtPlayer', function(dmg){
        try{
          const p = (typeof G !== 'undefined' && G) ? G.player : null;
          const n = Number(dmg) || 0;
          if(p && p.v4616Shield > 0 && n > 0 && MODE === 'playing'){
            const absorb = Math.min(p.v4616Shield, n);
            p.v4616Shield -= absorb;
            const left = n - absorb;
            try{ if(typeof v45Popup === 'function') v45Popup('护盾吸收 ' + Math.round(absorb), p.x, p.y - 44, '#7FF3FF', 15); }catch(e){}
            if(left <= 0){ p.inv = Math.max(p.inv || 0, 0.2); return; }
            const args = Array.prototype.slice.call(arguments); args[0] = left;
            return V4616_ORIG_FN.hurtPlayer.apply(this, args);
          }
        }catch(e){}
        return V4616_ORIG_FN.hurtPlayer.apply(this, arguments);
      });
    }
  }catch(e){ console.warn('[v4616 hurt]', e); }

  // 10) Mock 广告取消回调：中途关闭必须通知 onClose(completed:false) 且不发奖
  try{
    if(typeof v46OpenAdModal === 'function'){
      V4616_ORIG_FN.openAd = v46OpenAdModal;
      v46Assign('v46OpenAdModal', function(slot, onDone, opts){
        const r = V4616_ORIG_FN.openAd.apply(this, arguments);
        try{
          const s = v46State();
          const m = (s && s.modal) || (V46_UI && V46_UI.menuModal);
          if(m && m.type === 'ad') m.onCancel = (opts && typeof opts.onCancel === 'function') ? opts.onCancel : null;
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 ad open]', e); }
  try{
    if(typeof v46AdCancel === 'function'){
      V4616_ORIG_FN.adCancel = v46AdCancel;
      v46Assign('v46AdCancel', function(){
        let cb = null;
        try{
          const s = v46State();
          const m = (s && s.modal) || (typeof V46_UI !== 'undefined' && V46_UI && V46_UI.menuModal) || (window.V46_UI && window.V46_UI.menuModal) || null;
          if(m && m.type === 'ad' && typeof m.onCancel === 'function') cb = m.onCancel;
        }catch(e){}
        const r = V4616_ORIG_FN.adCancel.apply(this, arguments);
        if(cb){ try{ cb(); }catch(e){} }
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 ad cancel]', e); }

  // 11) 局开始 / 更新 / 绘制 最外层包装
  try{
    if(typeof startGame === 'function'){
      V4616_ORIG_FN.startGame = startGame;
      v46Assign('startGame', function(){
        try{ v4616EnsureProfileSchema(); V4616_UI.tips = []; V4616_UI.protectRect = null; }catch(e){}
        const r = V4616_ORIG_FN.startGame.apply(this, arguments);
        try{
          if(G){
            G.v4616RunUid = 'run_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 99999);
            G._v4616SawPending = false; G._v4616FirstKill = false; G._v4616FirstUpgrade = false; G._v4616EndTracked = false; G._v4616BossTracked = false;
            G.v4616LevelHintUntil = 0; G.v4616ProtectionShowUntil = 0;
            G.v4616TutRun = { gemShown:false, levelShown:false, levelOpened:false, fateHinted:false, protectionSeenAt:0 };
            G.gemHint = null;
            if(G.v45) G._gemHintShown = true;
            else G._gemHintShown = !v4616TutorialActiveFor('gem');
            v4616Track('battle_start', {
              mode: G.modeId || (G.v45 ? 'story' : 'normal'), char: G.charId || '',
              version: V4616_VERSION, tutReplay: !!(PROF && PROF.v4616Tut && PROF.v4616Tut.replay),
              story: !!(G.v45 && G.v45.mode === 'story'), dungeon: !!(G.v45 && G.v45.mode === 'dungeon'), rush: !!(G.v45 && G.v45.mode === 'rush')
            });
            if(!G.v45){
              v4616PushTip('本局目标：' + v4616ModeGoal(G.modeId || 'normal'), '#FFD23F', 4.8);
            }
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 startGame]', e); }
  try{
    if(typeof updateGame === 'function'){
      V4616_ORIG_FN.updateGame = updateGame;
      v46Assign('updateGame', function(dt){
        try{
          if(typeof G !== 'undefined' && G && !G.v45 && MODE === 'playing' && G.player){
            if(!G._gemHintShown && G.gems && G.gems.length) v4616OnFirstGem();
            if(G.gemHint && G.gemHint.modal){ G.gemHint = null; G._gemHintShown = true; }
          }
        }catch(e){}
        const r = V4616_ORIG_FN.updateGame.apply(this, arguments);
        try{
          if(typeof G !== 'undefined' && G){
            if(!G.v45 && MODE === 'playing') v4616MaybeFirstLevelHint();
            if(!G._v4616FirstKill && (G.kills || 0) > 0){ G._v4616FirstKill = true; v4616Track('first_kill', { t:G.t || 0, kills:G.kills }); }
            if(!G._v4616BossTracked){
              const b = G.boss || (G.v45 && G.v45.bossV45);
              if(b && !b.dead){ G._v4616BossTracked = true; v4616Track('boss_spawn', { mode:G.modeId || (G.v45 ? 'v45' : 'normal'), t:G.t || 0, name:b.name || '' }); }
            }
          }
        }catch(e){}
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 updateGame]', e); }
  try{
    if(typeof drawAll === 'function'){
      V4616_ORIG_FN.drawAll = drawAll;
      v46Assign('drawAll', function(){
        const r = V4616_ORIG_FN.drawAll.apply(this, arguments);
        v4616DrawRuntimeOverlayLayer();
        return r;
      });
    }
  }catch(e){ console.warn('[v4616 drawAll]', e); }
}

function v4616ExportApi(){
  try{
    window.__abs = window.__abs || {};
    window.__abs.v4616 = {
      version: V4616_VERSION, schemaVersion: V4616_SCHEMA_VERSION, modeConfig: V4616_MODE_CONFIG,
      getModeConfig: getModeConfig, modeGoal: v4616ModeGoal, modeDuration: v4616ModeDuration, bossAt: v4616BossAt,
      platform: V4616_PLATFORM, analytics: v4616AnalyticsSnapshot, track: v4616Track,
      safeInsets: v4616SafeInsets, hudLayout: v4616HudLayout,
      tutorial: { done:v4616TutDone, active:v4616TutorialActiveFor, mark:v4616TutMark, reset:v4616ResetTutorial, store:v4616TutStore, resetStore:v4616ResetTutorial },
      buildReview: v4616BuildRunReview, reviewCfg: V4616_REVIEW_CFG,
      storyTemplates: V4616_STORY_TEMPLATES, storyMechAssign: V4616_STORY_MECH_ASSIGN, storyTemplateForStage: v4616StoryTemplateForStage,
      storyMechStatus: v4616StoryMechStatus, storyMechDamageStruct: v4616StoryDamageStruct, applyStoryTemplates: v4616ApplyStoryTemplates, hudStackY: v4616HudStackY,
      rush: { options:V4616_RUSH_OPTIONS, applyChoice:v4616RushApplyChoice, rollChoices:v4616RushRollChoices, bossDefeated:v4616RushBossDefeated, confirmChoice:v4616RushConfirmChoice, openOverlay:v4616OpenRushChoiceOverlay },
      dungeon: { meta:V4616_ROOM_META, genLayers:v4616DungeonGenLayers, repairSaved:v4616DungeonRepairSaved, chooseBranch:v4616DungeonChooseBranch, resumeConfirm:v4616DungeonResumeConfirm, saveSnapshot:v4616DungeonSaveSnapshot },
      capturePointer: v4616CapturePointer, captureKey: v4616CaptureKey,
      overlayRects: v4616OverlayRects, openDebugPanel: v4616OpenDebugPanel, renderDebugPanel: v4616RenderDebugPanel,
      installed: function(){ return V4616_INSTALLED; }
    };
    if(window.__abs && typeof window.__abs === 'object'){
      window.__abs.v4616ResetTutorial = v4616ResetTutorial;
      window.__abs.v4616ModeConfig = V4616_MODE_CONFIG;
      window.__abs.v4616Platform = V4616_PLATFORM;
    }
  }catch(e){}
}
window.__v4616InstallApi = function(){
  try{
    v4616InstallRuntimeWrappers();
    v4616ExportApi();
    if(!window.__v4616InstalledOnce){ window.__v4616InstalledOnce = true; }
    return true;
  }catch(e){ console.warn('[v4616 install]', e); return false; }
};
try{ v4616InstallRuntimeWrappers(); v4616ExportApi(); }catch(e){ console.warn('[v4616 auto install]', e); }