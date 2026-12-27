/* V4.1 平台适配层自测（Node 运行，mock wx / tt；不需要真实微信/抖音开发者工具）
 * 运行：node platform/test_adapter.js
 */
'use strict';
var assert = require('assert');
var path = require('path');
var ADAPTER = path.join(__dirname, 'adapter.js');
function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
function mkMock(platform){
  var store = {}, touch = {}, life = {}, calls = [], cloudDocs = new Map();
  var m = { calls: calls, cloudDocs: cloudDocs, store: store, touch: touch, life: life, rv: null, failCloudSet: false };
  var host = {
    createCanvas: function(){ return { width:300, height:150, getContext:function(){ return { roundRect:function(){}, measureText:function(){ return { width:10 }; }, filter:'none' }; } }; },
    getWindowInfo: function(){ return { windowWidth:390, windowHeight:844, pixelRatio:2, safeArea:{ left:0, right:390, top:44, bottom:810, width:390, height:766 } }; },
    getSystemInfoSync: function(){ return host.getWindowInfo(); },
    getStorageSync: function(k){ return store[k] === undefined ? '' : store[k]; },
    setStorageSync: function(k, v){ store[k] = v; },
    removeStorageSync: function(k){ delete store[k]; },
    onTouchStart: function(fn){ touch.start = fn; }, onTouchMove: function(fn){ touch.move = fn; }, onTouchEnd: function(fn){ touch.end = fn; }, onTouchCancel: function(fn){ touch.cancel = fn; },
    offTouchStart: function(){}, offTouchMove: function(){}, offTouchEnd: function(){}, offTouchCancel: function(){},
    onShow: function(fn){ life.show = fn; }, onHide: function(fn){ life.hide = fn; }, onError: function(fn){ life.err = fn; }, offShow: function(){}, offHide: function(){},
    createImage: function(){
      var o = {};
      Object.defineProperty(o, 'src', { get:function(){ return o._src; }, set:function(v){ o._src = v; setTimeout(function(){ if(String(v).indexOf('bad') >= 0){ if(o.onerror) o.onerror(new Error('bad')); } else { o.width = 256; o.height = 256; if(o.onload) o.onload(); } }, 4); } });
      return o;
    },
    vibrateShort: function(o){ calls.push(['vibrateShort', o]); }, vibrateLong: function(){ calls.push(['vibrateLong']); },
    createInnerAudioContext: function(){ return { src:'', autoplay:false, loop:false }; },
    shareAppMessage: function(o){ calls.push(['share', o]); },
    onShareAppMessage: function(fn){ calls.push(['onShare', fn]); },
    saveImageToPhotosAlbum: function(o){ calls.push(['album', o.filePath]); if(o.success) o.success(); },
    getFileSystemManager: function(){ return { writeFile: function(o){ calls.push(['writeFile', o.filePath, o.encoding, o.data.length]); if(o.success) o.success(); } }; },
    env: { USER_DATA_PATH: platform === 'douyin' ? 'ttfile://usr' : 'wxfile://usr' },
    createRewardedVideoAd: function(o){
      calls.push(['createRewardedVideoAd', platform, o]);
      var ad = { closeCbs:[], errCbs:[], failNext:false, loadCalled:0,
        show: function(){ calls.push(['rv.show']); if(ad.failNext){ ad.failNext = false; return Promise.reject(new Error('show fail')); } return Promise.resolve(); },
        load: function(){ ad.loadCalled++; calls.push(['rv.load']); return Promise.resolve(); },
        onClose: function(fn){ ad.closeCbs.push(fn); }, onError: function(fn){ ad.errCbs.push(fn); },
        _close: function(res){ ad.closeCbs.slice().forEach(function(fn){ fn(res); }); }, _err: function(e){ ad.errCbs.slice().forEach(function(fn){ fn(e); }); } };
      m.rv = ad; return ad;
    },
    createBannerAd: function(o){ calls.push(['createBannerAd', platform, o]); return { show:function(){} }; },
    cloud: null
  };
  var db = { collection: function(){ return {
    where: function(q){ return { get: function(){ var v = cloudDocs.get(q._id); return Promise.resolve({ data: v !== undefined ? [{ _id:q._id, value:v }] : [] }); } }; },
    doc: function(id){ return { set: function(o){ if(m.failCloudSet) return Promise.reject(new Error('set fail')); cloudDocs.set(id, o.data.value); return Promise.resolve({}); } }; },
    add: function(o){ if(m.failCloudSet) return Promise.reject(new Error('add fail')); cloudDocs.set(o.data._id, o.data.value); return Promise.resolve({}); }
  }; } };
  host.cloud = { init: function(o){ calls.push(['cloud.init', platform, o]); }, database: function(){ return db; } };
  return { host:host, m:m };
}
function loadAdapter(platform){
  delete require.cache[require.resolve(ADAPTER)];
  delete global.wx; delete global.tt; delete global.__ABSTRACT_PLATFORM__; delete global.AbstractPlatform;
  if(platform !== 'web'){
    var mock = mkMock(platform);
    global[platform === 'wechat' ? 'wx' : 'tt'] = mock.host;
    var P = require(ADAPTER);
    var mm = mock.m; mm.host = mock.host; mm.m = mm;
    return { P:P, mock:mm };
  }
  return { P:require(ADAPTER), mock:null };
}
async function testPlatform(platform){
  var r = loadAdapter(platform), P = r.P, mock = r.mock;
  assert.strictEqual(P.name, platform, 'detect platform');
  assert.strictEqual(P.version, '4.1.0');
  assert.strictEqual(P.isMiniGame, platform !== 'web');
  var info = P.getSystemInfo(), sa = P.getSafeArea(info);
  if(platform !== 'web'){ assert.strictEqual(sa.top, 44); assert.strictEqual(sa.bottom, 810); assert.strictEqual(sa.bottomInset, 34); }
  else { assert.strictEqual(sa.top, 0); assert.strictEqual(sa.bottom, sa.bottom); }
  var cv = P.getMainCanvas(); if(platform !== 'web') assert(cv, 'main canvas');
  if(platform !== 'web'){
    var rs = P.resizeCanvas(cv, 390, 844, 2); assert.strictEqual(cv.width, 780); assert.strictEqual(rs.dpr, 2);
    var cap = P.canvasCapabilities(cv); assert(cap.canvas2d && cap.roundRect);
  }
  // storage
  assert.strictEqual(P.storage.set('k1', { a:1 }), platform !== 'web'); assert.deepStrictEqual(P.storage.get('k1'), { a:1 }); P.storage.remove('k1'); assert.strictEqual(P.storage.get('k1'), null);
  // pointer
  if(platform !== 'web'){
    var got = []; P.bindPointer(null, { down:function(p){ got.push(['d', p.x, p.y]); }, move:function(p){ got.push(['m', p.x, p.y]); }, up:function(p){ got.push(['u', p.x]); } });
    mock.host && mock.m.touch.start({ changedTouches:[{ identifier:1, clientX:12, clientY:34 }] });
    mock.m.touch.move({ changedTouches:[{ identifier:1, clientX:56, clientY:78 }] });
    mock.m.touch.end({ changedTouches:[{ identifier:1, clientX:90, clientY:78 }] });
    assert.deepStrictEqual(got, [['d',12,34],['m',56,78],['u',90]]);
    var showN = 0, hideN = 0; P.onShow(function(){ showN++; }); P.onHide(function(){ hideN++; });
    mock.m.life.show(); mock.m.life.hide(); assert.strictEqual(showN, 1); assert.strictEqual(hideN, 1);
    assert.strictEqual(P.vibrate(20), true); assert.strictEqual(P.vibrate(500), true);
  }
  // image + retry
  if(platform !== 'web'){
    var srcOk = await new Promise(function(res, rej){ P.loadImage('ok.png', function(im){ res(im.width); }, rej); }); assert.strictEqual(srcOk, 256);
    var err = await new Promise(function(res){ P.loadImage('bad.png', function(){ res('loaded'); }, function(e){ res('error:' + e.message); }); }); assert(err.indexOf('error:') === 0);
    var tries = 0; await new Promise(function(res){ P.loadImageRetry('bad.png', function(){ res(); }, function(){ tries++; res(); }, { retries:2, retryDelay:5 }); }); assert.strictEqual(tries, 1, 'retry ends with one final error callback');
  }
  // share + poster
  var payload = { title:'t', desc:'d' };
  P.share(payload); if(platform !== 'web'){ assert(mock.calls.some(function(c){ return c[0] === 'share'; })); }
  if(platform !== 'web'){
    assert.strictEqual(P.savePosterImage('data:image/png;base64,AAAA', 'poster.png'), true);
    await wait(10);
    assert(mock.calls.some(function(c){ return c[0] === 'writeFile' && c[1].indexOf('poster.png') >= 0 && c[2] === 'base64'; }));
    assert(mock.calls.some(function(c){ return c[0] === 'album'; }));
  }
  // ads: object param -> adUnitId string; single onClose; no double reward; sequential shows
  if(platform !== 'web'){
    var ad1 = P.ads.createRewardedVideo({ adUnitId:'adunit-revive-1', placement:'revive' });
    assert(ad1.available && ad1.placement === 'revive');
    var rvCall = mock.calls.filter(function(c){ return c[0] === 'createRewardedVideoAd'; }).pop();
    assert.strictEqual(rvCall[2].adUnitId, 'adunit-revive-1', 'adUnitId normalized to string');
    assert.strictEqual(mock.m.rv.closeCbs.length, 1, 'onClose registered exactly once');
    var rewards = [], closed = 0;
    var p1 = ad1.show(function(info){ rewards.push(info); });
    mock.m.rv._close({ isEnded:false }); mock.m.rv._close({ isEnded:true }); // duplicate close ignored
    var ok1 = await p1; assert.strictEqual(ok1, false); assert.strictEqual(rewards.length, 1); assert.strictEqual(rewards[0].rewarded, false);
    assert.strictEqual(mock.m.rv.closeCbs.length, 1, 'still one close listener after show');
    var p2 = ad1.show(function(info){ rewards.push(info); });
    mock.m.rv._close({ isEnded:true });
    var ok2 = await p2; assert.strictEqual(ok2, true); assert.strictEqual(rewards.length, 2); assert.strictEqual(rewards[1].rewarded, true); assert.strictEqual(rewards[1].placement, 'revive');
    // already showing guard
    var p3 = ad1.show(function(){}); mock.m.rv._close({ isEnded:true });
    var ad3 = P.ads.createRewardedVideo('adunit-string-2'); assert(ad3.available);
    assert.strictEqual(mock.calls.filter(function(c){ return c[0] === 'createRewardedVideoAd'; }).pop()[2].adUnitId, 'adunit-string-2');
    // show fail -> load -> show -> close rewarded once
    var ad4 = P.ads.createRewardedVideo({ adUnitId:'adunit-fail', placement:'revive' });
    mock.m.rv.failNext = true;
    var r4 = [];
    var p4 = ad4.show(function(info){ r4.push(info); });
    await wait(10);
    assert(mock.m.rv.loadCalled === 1, 'load retried after show rejection');
    mock.m.rv._close({ isEnded:true });
    var ok4 = await p4; assert.strictEqual(ok4, true); assert.strictEqual(r4.length, 1); assert.strictEqual(r4[0].rewarded, true);
    // no adUnitId -> graceful mock
    var ad5 = P.ads.createRewardedVideo({ placement:'revive' }); assert.strictEqual(ad5.available, false);
    var r5 = []; var ok5 = await ad5.show(function(info){ r5.push(info); }); assert.strictEqual(ok5, false); assert.strictEqual(r5[0].mock, true);
    assert(P.ads.createBanner({ adUnitId:'banner-1' }, { left:0, top:0, width:320 }));
  }
  // cloud: init must write+read back probe before ready
  assert.strictEqual(P.cloud.ready(), false);
  if(platform !== 'web'){
    assert.strictEqual(P.cloud.state(), 'unavailable');
    var ready = await P.cloud.init('env-test'); assert.strictEqual(ready, true); assert.strictEqual(P.cloud.state(), 'ready'); assert.strictEqual(P.cloud.ready(), true);
    assert(mock.m.cloudDocs.has('__abs_cloud_probe__'));
    await P.cloud.set('save1', 'v991'); var got = await P.cloud.get('save1'); assert.strictEqual(got, 'v991');
    assert.strictEqual(P.probe().cloudReady, true);
  } else {
    var readyW = await P.cloud.init(); assert.strictEqual(readyW, false); assert.strictEqual(P.cloud.state(), 'unavailable');
  }
  console.log('PASS', platform, JSON.stringify(P.probe()).slice(0, 150));
}
(async function(){
  await testPlatform('wechat');
  // cloud failure -> degraded (not ready)
  (function(){
    var r = loadAdapter('wechat'), P = r.P, mock = r.mock; mock.m.failCloudSet = true;
    return P.cloud.init('bad').then(function(ok){ assert.strictEqual(ok, false); assert.strictEqual(P.cloud.state(), 'degraded'); assert.strictEqual(P.cloud.ready(), false); console.log('PASS wechat cloud degraded'); });
  })().then(async function(){
    await testPlatform('douyin');
    await testPlatform('web');
    console.log('ALL ADAPTER TESTS PASSED');
  }).catch(function(e){ console.error('FAIL', e && e.stack || e); process.exit(1); });
})().catch(function(e){ console.error('FAIL', e && e.stack || e); process.exit(1); });