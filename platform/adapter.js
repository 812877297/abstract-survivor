/* =====================================================================
 * 《抽象割草·绷不住了》V4.1 平台适配层 (platform/adapter.js)
 * 统一封装：画布创建 / 图片加载 / 触摸输入 / 生命周期 / 本地与云端存储
 *          音频 / 振动 / 分享 / 海报保存 / 激励视频与 Banner / 系统信息
 * 支持：Web(H5) / 微信小游戏(wx) / 抖音小游戏(tt)
 * 说明：小游戏没有 DOM / localStorage / WebAudio 的完整实现，本层抹平差异；
 *       当前 minigame-* 工程为“平台适配层最小可运行验证”，不是把 index.html 改名，
 *       完整战斗与 UI 迁移步骤见 platform/兼容性分析.md。
 * ===================================================================== */
(function(root){
  'use strict';
  function detect(){
    if(typeof tt !== 'undefined' && tt && typeof tt.createCanvas === 'function') return 'douyin';
    if(typeof wx !== 'undefined' && wx && typeof wx.createCanvas === 'function') return 'wechat';
    return 'web';
  }
  var PLAT = detect();
  var isMini = PLAT !== 'web';
  var host = PLAT === 'wechat' ? wx : (PLAT === 'douyin' ? tt : (typeof window !== 'undefined' ? window : root));
  var cloudState = 'unavailable'; // unavailable | probing | ready | degraded
  var cloudProbeKey = '__abs_cloud_probe__';

  function memStorage(){ if(!root.__absMemStore) root.__absMemStore = {}; return root.__absMemStore; }
  function hasCloud(){ return !!(host && host.cloud && host.cloud.init && host.cloud.database); }
  function normalizeUnit(opt){
    if(typeof opt === 'string') return opt;
    if(opt && typeof opt === 'object') return opt.adUnitId || '';
    return '';
  }
  function normalizePlacement(opt){ return (opt && typeof opt === 'object' && opt.placement) ? String(opt.placement) : ''; }

  var Adapter = {
    name: PLAT,
    isMiniGame: isMini,
    isWechat: PLAT === 'wechat',
    isDouyin: PLAT === 'douyin',
    isWeb: PLAT === 'web',
    version: '4.1.0',

    /* ---------- 系统信息 / 安全区域 ---------- */
    getSystemInfo: function(){
      try{
        if(PLAT === 'wechat' && host.getWindowInfo) return host.getWindowInfo();
        if(PLAT === 'douyin' && host.getWindowInfo) return host.getWindowInfo();
        if(isMini && host.getSystemInfoSync) return host.getSystemInfoSync();
      }catch(e){}
      var w = (typeof window !== 'undefined' && window.innerWidth) || 390;
      var h = (typeof window !== 'undefined' && window.innerHeight) || 844;
      return { windowWidth:w, windowHeight:h, pixelRatio: Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1), platform:'web', safeArea:{ left:0, right:w, top:0, bottom:h, width:w, height:h } };
    },
    getSafeArea: function(info){
      info = info || Adapter.getSystemInfo();
      var w = info.windowWidth || 390, h = info.windowHeight || 844;
      var sa = info.safeArea || {};
      var left = Math.max(0, Number(sa.left) || 0), top = Math.max(0, Math.min(h, Number(sa.top) || 0));
      var right = Math.min(w, Number(sa.right) || w), bottom = Math.min(h, Number(sa.bottom) || h);
      if(right <= left) { left = 0; right = w; }
      if(bottom <= top) { top = 0; bottom = h; }
      return { left:left, top:top, right:right, bottom:bottom, width:right - left, height:bottom - top, topInset:top, bottomInset:h - bottom };
    },

    /* ---------- 画布创建 / 缩放 / 能力回退 ---------- */
    createCanvas: function(w, h){
      var c;
      try{
        if(PLAT === 'wechat') c = wx.createCanvas();
        else if(PLAT === 'douyin') c = tt.createCanvas();
      }catch(e){ c = null; }
      if(!c && typeof document !== 'undefined'){
        c = document.createElement('canvas');
        if(!Adapter._webCanvas) Adapter._webCanvas = c;
      }
      if(c){
        if(w) c.width = w;
        if(h) c.height = h;
      }
      return c;
    },
    getMainCanvas: function(){
      if(isMini){ if(!Adapter._main) Adapter._main = Adapter.createCanvas(); return Adapter._main; }
      if(typeof document === 'undefined') return null;
      return document.getElementById('c');
    },
    resizeCanvas: function(canvas, cssW, cssH, dpr){
      var info = Adapter.getSystemInfo();
      dpr = Math.min(2, Number(dpr || info.pixelRatio || 1) || 1);
      if(!canvas) return { w:0, h:0, dpr:1 };
      canvas.width = Math.max(1, Math.round(cssW * dpr)); canvas.height = Math.max(1, Math.round(cssH * dpr));
      if(!isMini && canvas.style){ canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px'; }
      return { w: cssW, h: cssH, dpr: dpr };
    },
    /* CSS 触摸坐标 -> 画布逻辑坐标（处理缩放与 safeArea 偏移） */
    toCanvasPoint: function(cssX, cssY, cssW, cssH, canvas){
      var rect = { width: cssW, height: cssH };
      if(!isMini && canvas && canvas.getBoundingClientRect){ var r = canvas.getBoundingClientRect(); if(r.width > 0 && r.height > 0) rect = r; }
      var sx = cssW / Math.max(1, rect.width), sy = cssH / Math.max(1, rect.height);
      return { x: (cssX - (rect.left || 0)) * sx, y: (cssY - (rect.top || 0)) * sy };
    },
    canvasCapabilities: function(canvas){
      var c = canvas || Adapter.getMainCanvas();
      var cap = { canvas2d:false, roundRect:false, filter:false, textMetrics:false, offscreen:typeof OffscreenCanvas !== 'undefined' };
      try{ var g = c && c.getContext ? c.getContext('2d') : null; cap.canvas2d = !!g; if(g){ cap.roundRect = typeof g.roundRect === 'function'; cap.filter = 'filter' in g; cap.textMetrics = typeof g.measureText === 'function'; } }catch(e){}
      return cap;
    },

    /* ---------- 图片加载（支持重试 / 超时；WebP 失败时由业务回退 PNG） ---------- */
    loadImage: function(src, onload, onerror, opts){
      opts = opts || {};
      var img = null, done = false, timer = null;
      function finish(ok, arg){
        if(done) return; done = true; if(timer) clearTimeout(timer);
        if(ok){ if(onload) onload(img); } else { if(onerror) onerror(arg || new Error('image load failed: ' + src)); }
      }
      try{
        if(PLAT === 'wechat') img = wx.createImage();
        else if(PLAT === 'douyin') img = tt.createImage();
        else if(typeof Image !== 'undefined'){ img = new Image(); img.decoding = 'async'; }
      }catch(e){ img = null; }
      if(!img){ finish(false, new Error('createImage unavailable: ' + PLAT)); return null; }
      img.onload = function(){ finish(true); };
      img.onerror = function(err){ finish(false, err || new Error('image load failed: ' + src)); };
      timer = setTimeout(function(){ if(!done){ try{ img.onload = null; img.onerror = null; }catch(e){} finish(false, new Error('image load timeout: ' + src)); } }, opts.timeout || 15000);
      try{ img.src = src; }catch(e){ finish(false, e); }
      return img;
    },
    loadImageRetry: function(src, onload, onerror, opts){
      opts = opts || {};
      var retries = opts.retries === undefined ? 1 : opts.retries, attempt = 0;
      function run(){
        Adapter.loadImage(src, onload, function(err){
          if(attempt < retries){ attempt++; setTimeout(run, opts.retryDelay || 300); }
          else if(onerror) onerror(err);
        }, opts);
      }
      run();
    },

    /* ---------- 帧循环 / 时间 ---------- */
    raf: function(cb){
      if(isMini && host && host.requestAnimationFrame) return host.requestAnimationFrame(cb);
      if(root && root.requestAnimationFrame) return root.requestAnimationFrame(cb);
      return setTimeout(function(){ cb(Date.now()); }, 16);
    },
    now: function(){ return (root && root.performance && root.performance.now) ? root.performance.now() : Date.now(); },

    /* ---------- 触摸 / 指针输入（统一成 pointer 结构） ---------- */
    bindPointer: function(target, handlers){
      handlers = handlers || {};
      if(isMini){
        function pt(t){ return { id: t.identifier, x: (t.clientX !== undefined ? t.clientX : (t.x !== undefined ? t.x : (t.pageX || 0))), y: (t.clientY !== undefined ? t.clientY : (t.y !== undefined ? t.y : (t.pageY || 0))), pointerId: t.identifier }; }
        var onStart = function(e){ var ts = (e && (e.changedTouches || e.touches)) || []; for(var i=0;i<ts.length;i++) handlers.down && handlers.down(pt(ts[i]), e); };
        var onMove = function(e){ var ts = (e && (e.changedTouches || e.touches)) || []; for(var i=0;i<ts.length;i++) handlers.move && handlers.move(pt(ts[i]), e); };
        var onEnd = function(e){ var ts = (e && (e.changedTouches || e.touches)) || []; for(var i=0;i<ts.length;i++) handlers.up && handlers.up(pt(ts[i]), e); };
        var bindOn = function(name, fn){ if(host && typeof host[name] === 'function') host[name](fn); };
        bindOn('onTouchStart', onStart); bindOn('onTouchMove', onMove); bindOn('onTouchEnd', onEnd); bindOn('onTouchCancel', onEnd);
        return function(){
          try{
            if(host.offTouchStart) host.offTouchStart(onStart);
            if(host.offTouchMove) host.offTouchMove(onMove);
            if(host.offTouchEnd) host.offTouchEnd(onEnd);
            if(host.offTouchCancel) host.offTouchCancel(onEnd);
          }catch(e){}
        };
      }
      var el = target || Adapter.getMainCanvas();
      function loc(e){ var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left:0, top:0 }; return { id: e.pointerId, pointerId: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top }; }
      var d = function(e){ handlers.down && handlers.down(loc(e), e); };
      var m = function(e){ handlers.move && handlers.move(loc(e), e); };
      var u = function(e){ handlers.up && handlers.up(loc(e), e); };
      el.addEventListener('pointerdown', d); el.addEventListener('pointermove', m); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
      return function(){ el.removeEventListener('pointerdown', d); el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); };
    },

    /* ---------- 游戏生命周期（返回取消监听函数） ---------- */
    onShow: function(cb){
      if(isMini && host && host.onShow){ host.onShow(cb); return function(){ try{ host.offShow && host.offShow(cb); }catch(e){} }; }
      if(typeof document !== 'undefined'){
        var h = function(){ if(!document.hidden) cb(); };
        document.addEventListener('visibilitychange', h);
        return function(){ document.removeEventListener('visibilitychange', h); };
      }
      return function(){};
    },
    onHide: function(cb){
      if(isMini && host && host.onHide){ host.onHide(cb); return function(){ try{ host.offHide && host.offHide(cb); }catch(e){} }; }
      if(typeof document !== 'undefined'){
        var h = function(){ if(document.hidden) cb(); };
        document.addEventListener('visibilitychange', h);
        return function(){ document.removeEventListener('visibilitychange', h); };
      }
      return function(){};
    },
    onError: function(cb){
      if(isMini && host && host.onError){ host.onError(cb); return; }
      if(typeof window !== 'undefined') window.addEventListener('error', cb);
    },

    /* ---------- 本地存储（同步，异常安全） ---------- */
    storage: {
      get: function(key){
        try{
          if(PLAT === 'wechat'){ var v = wx.getStorageSync(key); return (v === '' || v === undefined || v === null) ? null : v; }
          if(PLAT === 'douyin'){ var v2 = tt.getStorageSync(key); return (v2 === '' || v2 === undefined || v2 === null) ? null : v2; }
          if(typeof localStorage !== 'undefined') return localStorage.getItem(key);
        }catch(e){}
        return memStorage()[key] !== undefined ? memStorage()[key] : null;
      },
      set: function(key, val){
        try{
          if(PLAT === 'wechat'){ wx.setStorageSync(key, val); return true; }
          if(PLAT === 'douyin'){ tt.setStorageSync(key, val); return true; }
          if(typeof localStorage !== 'undefined'){ localStorage.setItem(key, val); return true; }
        }catch(e){}
        memStorage()[key] = val; return false;
      },
      remove: function(key){
        try{
          if(PLAT === 'wechat'){ wx.removeStorageSync(key); return true; }
          if(PLAT === 'douyin'){ tt.removeStorageSync(key); return true; }
          if(typeof localStorage !== 'undefined'){ localStorage.removeItem(key); return true; }
        }catch(e){}
        delete memStorage()[key]; return false;
      }
    },

    /* ---------- 云端存储：只有 init 写入并读回探针成功后才显示 ready ---------- */
    cloud: {
      state: function(){ return cloudState; },
      ready: function(){ return cloudState === 'ready'; },
      _remoteGet: function(key){
        if(!hasCloud()) return Promise.resolve(null);
        try{
          var db = host.cloud.database();
          return db.collection('abs_saves').where({ _id: key }).get().then(function(r){ return (r && r.data && r.data[0]) ? r.data[0].value : null; });
        }catch(e){ return Promise.resolve(null); }
      },
      _remoteSet: function(key, value){
        if(!hasCloud()) return Promise.resolve(false);
        try{
          var db = host.cloud.database(), col = db.collection('abs_saves');
          return col.doc(key).set({ data: { value: value, updatedAt: Date.now() } }).then(function(){ return true; }).catch(function(){
            return col.add({ data: { _id: key, value: value, updatedAt: Date.now() } }).then(function(){ return true; }).catch(function(){ return false; });
          });
        }catch(e){ return Promise.resolve(false); }
      },
      init: function(env){
        if(!hasCloud()){ cloudState = 'unavailable'; return Promise.resolve(false); }
        try{ host.cloud.init({ env: env || undefined, traceUser: true }); }catch(e){ cloudState = 'degraded'; return Promise.resolve(false); }
        cloudState = 'probing';
        var probeVal = 'v41_' + Date.now() + '_' + Math.floor(Math.random() * 1e6);
        return Adapter.cloud._remoteSet(cloudProbeKey, probeVal).then(function(ok){
          if(!ok) return false;
          return Adapter.cloud._remoteGet(cloudProbeKey).then(function(got){ return got === probeVal; });
        }).then(function(ok){
          cloudState = ok ? 'ready' : 'degraded';
          return ok;
        }).catch(function(){ cloudState = 'degraded'; return false; });
      },
      get: function(key){
        var local = Adapter.storage.get(key);
        if(cloudState === 'ready') return Adapter.cloud._remoteGet(key).then(function(v){ return v === null || v === undefined ? local : v; }).catch(function(){ return local; });
        return Promise.resolve(local);
      },
      set: function(key, value){
        Adapter.storage.set(key, value);
        if(cloudState === 'ready') return Adapter.cloud._remoteSet(key, value);
        return Promise.resolve(false);
      }
    },

    /* ---------- 音频 / 振动 ---------- */
    vibrate: function(ms){
      ms = ms || 30;
      try{
        if(PLAT === 'wechat'){ if(ms >= 400){ if(wx.vibrateLong) wx.vibrateLong(); } else if(wx.vibrateShort) wx.vibrateShort({ type: 'medium' }); return true; }
        if(PLAT === 'douyin'){ if(ms >= 400){ if(tt.vibrateLong) tt.vibrateLong(); } else if(tt.vibrateShort) tt.vibrateShort(); return true; }
        if(typeof navigator !== 'undefined' && navigator.vibrate){ navigator.vibrate(ms); return true; }
      }catch(e){}
      return false;
    },
    createInnerAudio: function(src){
      try{
        var a;
        if(PLAT === 'wechat') a = wx.createInnerAudioContext();
        else if(PLAT === 'douyin') a = tt.createInnerAudioContext();
        else { a = new Audio(src); a.controls = false; }
        if(!a) return null;
        try{ a.autoplay = false; a.loop = false; }catch(e){}
        if(src) a.src = src;
        return a;
      }catch(e){ return null; }
    },
    /* Web 用 WebAudio；小游戏环境需用 InnerAudioContext 播放预烘 BGM（见兼容性分析） */
    supportsWebAudio: function(){ return !isMini && (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined'); },

    /* ---------- 分享 / 海报保存（只由玩家主动触发，不强制分享换奖励） ---------- */
    share: function(opts){
      opts = opts || {};
      var payload = { title: opts.title || '抽象割草·绷不住了，我熬过了周一！', desc: opts.desc || '摸鱼、加班、绷不住！', imageUrl: opts.imageUrl || '', query: opts.query || '' };
      try{
        if(PLAT === 'wechat'){ if(wx.shareAppMessage) wx.shareAppMessage(payload); return true; }
        if(PLAT === 'douyin'){ if(tt.shareAppMessage) tt.shareAppMessage(payload); return true; }
        if(typeof navigator !== 'undefined' && navigator.share){ navigator.share({ title: payload.title, text: payload.desc }).catch(function(){}); return true; }
      }catch(e){}
      return false;
    },
    onShareAppMessage: function(handler){
      if(isMini && host && host.onShareAppMessage) return host.onShareAppMessage(handler);
      return null;
    },
    savePosterImage: function(dataUrl, filename){
      filename = filename || 'abs-poster.png';
      if(isMini){
        try{
          if(!host.getFileSystemManager || !host.env || !host.env.USER_DATA_PATH || !host.saveImageToPhotosAlbum) return false;
          var base64 = String(dataUrl || '').indexOf(',') >= 0 ? String(dataUrl).split(',')[1] : String(dataUrl || '');
          if(!base64) return false;
          var file = host.env.USER_DATA_PATH + '/' + filename;
          host.getFileSystemManager().writeFile({ filePath: file, data: base64, encoding: 'base64', success: function(){ try{ host.saveImageToPhotosAlbum({ filePath: file, success: function(){}, fail: function(){} }); }catch(e){} }, fail: function(){} });
          return true;
        }catch(e){ return false; }
      }
      if(typeof document !== 'undefined'){
        try{
          var a = document.createElement('a'); a.href = dataUrl; a.download = filename; document.body.appendChild(a); a.click();
          setTimeout(function(){ try{ a.remove(); }catch(e){} }, 120);
          return true;
        }catch(e){}
      }
      return false;
    },

    /* ---------- 广告（激励视频 / Banner，安全降级） ---------- */
    ads: {
      /* 兼容字符串 adUnitId 与 { adUnitId, placement } 两种入参（修复 V4.0 类型不匹配） */
      createRewardedVideo: function(adUnitOpt){
        var unit = normalizeUnit(adUnitOpt), placement = normalizePlacement(adUnitOpt);
        var ad = null;
        try{
          if(unit && PLAT === 'wechat' && wx.createRewardedVideoAd) ad = wx.createRewardedVideoAd({ adUnitId: unit });
          else if(unit && PLAT === 'douyin' && tt.createRewardedVideoAd) ad = tt.createRewardedVideoAd({ adUnitId: unit });
        }catch(e){ ad = null; }
        var showing = false, settled = true, activeResolve = null, activeReward = null;
        function settle(ok, extra){
          if(settled) return;
          settled = true; showing = false;
          var cb = activeReward, res = activeResolve; activeReward = null; activeResolve = null;
          var info = { rewarded: !!ok, placement: placement };
          if(extra) for(var k in extra) info[k] = extra[k];
          if(cb){ try{ cb(info); }catch(e){} }
          if(res){ try{ res(!!ok); }catch(e){} }
        }
        if(ad){
          try{
            // onClose 只注册一次，避免每次 show 叠加回调导致重复发奖
            ad.onClose(function(res){
              if(!showing) return;
              var ok = !!(res && (res.isEnded === undefined ? true : res.isEnded));
              settle(ok, { mock: false });
            });
            if(ad.onError) ad.onError(function(){ if(showing) settle(false, { mock: false, reason: 'ad-error' }); });
          }catch(e){}
        }
        return {
          available: !!ad,
          placement: placement,
          show: function(onReward){
            if(!ad){ if(onReward) onReward({ rewarded: false, mock: true, placement: placement, reason: 'no-ad-unit-or-web' }); return Promise.resolve(false); }
            if(showing){ if(onReward) onReward({ rewarded: false, mock: false, placement: placement, reason: 'already-showing' }); return Promise.resolve(false); }
            showing = true; settled = false; activeReward = onReward || null;
            return new Promise(function(resolve){
              activeResolve = resolve;
              try{
                var pr = ad.show();
                if(pr && typeof pr.catch === 'function'){
                  pr.catch(function(){
                    if(!ad.load) return Promise.reject(new Error('no-load-api'));
                    return ad.load().then(function(){ return ad.show(); });
                  }).catch(function(){ if(showing) settle(false, { mock: false, reason: 'ad-load-failed' }); });
                }
              }catch(e){ if(showing) settle(false, { mock: false, reason: 'ad-exception' }); }
            });
          }
        };
      },
      createBanner: function(adUnitId, style){
        try{
          if(PLAT === 'wechat' && wx.createBannerAd) return wx.createBannerAd({ adUnitId: normalizeUnit(adUnitId), adIntervals: 30, style: style || { left: 0, top: 0, width: 320 } });
          if(PLAT === 'douyin' && tt.createBannerAd) return tt.createBannerAd({ adUnitId: normalizeUnit(adUnitId), adIntervals: 30, style: style || { left: 0, top: 0, width: 320 } });
        }catch(e){}
        return null;
      }
    },

    /* ---------- 图片/资源路径解析（web 与分包根目录都是相对路径） ---------- */
    assetPath: function(p){ return p; },

    /* ---------- 最小运行验证：返回环境探针 ---------- */
    probe: function(){
      var info = Adapter.getSystemInfo(), sa = Adapter.getSafeArea(info);
      return { platform: PLAT, version: Adapter.version, isMiniGame: isMini, screen: info.windowWidth + 'x' + info.windowHeight, dpr: info.pixelRatio, safeArea: sa, cloudState: cloudState, cloudReady: cloudState === 'ready', webAudio: Adapter.supportsWebAudio(), hasCanvas: !!Adapter.getMainCanvas(), canvas: Adapter.canvasCapabilities(), hasTouch: isMini || ('ontouchstart' in (typeof window !== 'undefined' ? window : {})) };
    }
  };
  Adapter.bindPointer = Adapter.bindPointer.bind(Adapter);
  if(PLAT === 'wechat' || PLAT === 'douyin'){
    root.__ABSTRACT_PLATFORM__ = Adapter;
  } else {
    root.AbstractPlatform = Adapter;
  }
  if(typeof module !== 'undefined' && module.exports) module.exports = Adapter;
})(typeof GameGlobal !== 'undefined' ? GameGlobal : (typeof globalThis !== 'undefined' ? globalThis : this));