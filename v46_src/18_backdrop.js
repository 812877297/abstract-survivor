/* ==== V4.6.23 背景美术升级：手绘感场景背景 + 主题地面纹理 ====
   - 首页：日落/夜景办公室全景（宽屏）/ 竖屏构图（手机），替代程序绘制的扁平城市；
   - 二级页：深夜霓虹办公室场景，统一叠加压暗层、漂浮微尘与霓虹底光；
   - 选角 / 加载 / 制度卡 / 升级 / 暂停 / 结算：复用统一场景背景并叠加氛围层；
   - 战斗地面由 maps28 统一绘制；
   - 小游戏包不带 bg 图，保持原程序背景回退，不增加包体。 */
const BG22_FILES = ['home-wide', 'home-wide-night', 'home-tall', 'home-tall-night', 'menu-wide', 'menu-tall'];
const BG22 = {};
const BG22_MINI = typeof navigator !== 'undefined' && /survivor-mini/i.test(navigator.userAgent || '');
function bg22Init(){
  if(BG22_MINI || typeof Image === 'undefined') return;
  for(const k of BG22_FILES){
    if(BG22[k]) continue;
    const s = BG22[k] = { img: null, ready: false };
    try{
      const im = new Image();
      im.decoding = 'async';
      im.onload = function(){ if(im.naturalWidth > 0 || im.complete) s.ready = true; };
      im.onerror = function(){ s.ready = false; };
      s.img = im;
      im.src = 'assets/bg/' + k + '.webp';
    }catch(e){ s.ready = false; }
  }
}
function bg22Img(k){
  const s = BG22[k];
  return (s && s.ready && s.img) ? s.img : null;
}
function bg22Wide(){ return W >= 620 && W / Math.max(1, H) >= 1.02; }
function bg22CoverTo(c, img, dx, dy, dw, dh, ax, ay){
  const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
  const ir = iw / ih, tr = dw / Math.max(1, dh);
  let sw = iw, sh = ih, sx = 0, sy = 0;
  if(ir > tr){ sw = ih * tr; sx = (iw - sw) * (ax == null ? 0.5 : ax); }
  else { sh = iw / tr; sy = (ih - sh) * (ay == null ? 0.5 : ay); }
  c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}
const BG22_CACHE = {};
function bg22Res(){
  try{
    const d = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    return Math.max(1, Math.min(2, d));
  }catch(e){ return 1; }
}
function bg22Canvas(key, w, h, paint){
  const res = bg22Res();
  const ck = key + '@' + Math.round(w) + 'x' + Math.round(h) + '@' + res;
  if(BG22_CACHE[ck]) return BG22_CACHE[ck];
  if(typeof document === 'undefined' || !document.createElement) return null;
  let cv;
  try{ cv = document.createElement('canvas'); }catch(e){ return null; }
  cv.width = Math.max(1, Math.round(w * res)); cv.height = Math.max(1, Math.round(h * res));
  let c = null;
  try{ c = cv.getContext ? cv.getContext('2d') : null; }catch(e){ c = null; }
  if(!c || typeof c.drawImage !== 'function' || typeof c.fillRect !== 'function') return null;
  try{ c.setTransform(res, 0, 0, res, 0, 0); paint(c, w, h); }catch(e){ return null; }
  BG22_CACHE[ck] = cv;
  return cv;
}

/* ---------- 1. 首页：手绘日落 / 夜景办公室 ---------- */
const bg22City21Raw = city21;
city21 = function(w, h, focus, ground){
  const wideFrame = (w / Math.max(1, h)) >= 1.12;
  const want = wideFrame ? (lobby21.night ? 'home-wide-night' : 'home-wide') : (lobby21.night ? 'home-tall-night' : 'home-tall');
  const img = bg22Img(want) || bg22Img(wideFrame ? 'home-wide' : 'home-tall') || bg22Img(wideFrame ? 'home-tall' : 'home-wide');
  if(!img){
    lobby21.sky = null;
    return bg22City21Raw.call(this, w, h, focus, ground);
  }
  const ck = 'home@' + want + '@' + Math.round(w) + 'x' + Math.round(h) + '@' + Math.round(ground || h) + '@' + bg22Res();
  if(lobby21.sky && lobby21.sky.key === ck) return lobby21.sky.cv;
  const gh = Math.max(120, ground || h);
  const cv = bg22Canvas('home-' + want + '-' + Math.round(gh), w, h, function(c, cw, ch){
    if(wideFrame){
      // 宽屏：16:9 全幅铺满，轻微压暗底部与右侧，衬托角色与深蓝菜单甲板
      bg22CoverTo(c, img, 0, 0, cw, ch, 0.5, 0.46);
      const g = c.createLinearGradient(0, ch * 0.56, 0, ch);
      g.addColorStop(0, 'rgba(10,10,28,0)');
      g.addColorStop(1, lobby21.night ? 'rgba(6,10,28,0.30)' : 'rgba(24,12,36,0.24)');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      const vg = c.createRadialGradient(cw * 0.32, ch * 0.48, Math.min(cw, ch) * 0.30, cw * 0.32, ch * 0.48, Math.max(cw, ch) * 0.76);
      vg.addColorStop(0, 'rgba(8,8,24,0)'); vg.addColorStop(1, 'rgba(8,8,24,0.28)');
      c.fillStyle = vg; c.fillRect(0, 0, cw, ch);
      const sg = c.createLinearGradient(cw * 0.50, 0, cw, 0);
      sg.addColorStop(0, 'rgba(6,12,30,0)'); sg.addColorStop(0.55, 'rgba(6,12,30,0.10)'); sg.addColorStop(1, 'rgba(6,12,30,0.24)');
      c.fillStyle = sg; c.fillRect(0, 0, cw, ch);
    } else {
      // 竖屏：顶部场景区（h = ground）使用 9:16 竖图裁切，保留落日/月亮与地面，底部由菜单甲板覆盖
      bg22CoverTo(c, img, 0, 0, cw, gh, 0.5, 0.50);
      const g = c.createLinearGradient(0, gh * 0.76, 0, gh);
      g.addColorStop(0, 'rgba(8,14,34,0)'); g.addColorStop(1, 'rgba(8,14,34,0.34)');
      c.fillStyle = g; c.fillRect(0, 0, cw, gh);
      const vg = c.createRadialGradient(cw * 0.5, gh * 0.42, Math.min(cw, gh) * 0.28, cw * 0.5, gh * 0.42, Math.max(cw, gh) * 0.74);
      vg.addColorStop(0, 'rgba(8,8,24,0)'); vg.addColorStop(1, 'rgba(8,8,24,0.24)');
      c.fillStyle = vg; c.fillRect(0, 0, cw, gh);
      if(gh < ch){ c.fillStyle = '#0B172B'; c.fillRect(0, gh, cw, ch - gh); }
    }
  });
  if(!cv){
    lobby21.sky = null;
    return bg22City21Raw.call(this, w, h, focus, ground);
  }
  lobby21.sky = { key: ck, cv: cv };
  return cv;
};

/* ---------- 2. 二级页 / 加载 / 选角 通用夜景办公室背景 ---------- */
function bg22PaintMenuBase(c, cw, ch){
  const wide = cw >= 620 && cw / Math.max(1, ch) >= 1.02;
  const img = bg22Img(wide ? 'menu-wide' : 'menu-tall') || bg22Img(wide ? 'menu-tall' : 'menu-wide');
  if(!img){ c.fillStyle = '#151326'; c.fillRect(0, 0, cw, ch); return; }
  bg22CoverTo(c, img, 0, 0, cw, ch, 0.5, 0.46);
  // 深紫蓝滤镜 + 压暗，保证标题/卡片/文字对比度
  c.fillStyle = 'rgba(12,10,30,0.50)'; c.fillRect(0, 0, cw, ch);
  const g = c.createLinearGradient(0, 0, cw * 0.25, ch);
  g.addColorStop(0, 'rgba(18,14,44,0.32)'); g.addColorStop(0.5, 'rgba(13,10,32,0.16)'); g.addColorStop(1, 'rgba(8,7,22,0.44)');
  c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  const rg = c.createRadialGradient(cw * 0.5, ch * 0.44, 10, cw * 0.5, ch * 0.44, Math.max(cw, ch) * 0.62);
  rg.addColorStop(0, 'rgba(139,108,255,0.10)'); rg.addColorStop(0.55, 'rgba(60,40,140,0.02)'); rg.addColorStop(1, 'rgba(5,4,16,0.36)');
  c.fillStyle = rg; c.fillRect(0, 0, cw, ch);
  const tg = c.createLinearGradient(0, 0, 0, ch);
  tg.addColorStop(0, 'rgba(8,6,22,0.40)'); tg.addColorStop(0.18, 'rgba(8,6,22,0)'); tg.addColorStop(0.82, 'rgba(8,6,22,0)'); tg.addColorStop(1, 'rgba(8,6,22,0.44)');
  c.fillStyle = tg; c.fillRect(0, 0, cw, ch);
}
function bg22MenuCanvas(){
  const wide = bg22Wide();
  const img = bg22Img(wide ? 'menu-wide' : 'menu-tall') || bg22Img(wide ? 'menu-tall' : 'menu-wide');
  if(!img) return null;
  return bg22Canvas('menu-' + (wide ? 'w' : 't'), W, H, bg22PaintMenuBase);
}
function bg22Atmosphere(){
  const now = performance.now() / 1000;
  ctx.save();
  // 两团缓慢游走的柔光（暖灯 / 霓虹）
  const ax = W * (0.18 + 0.05 * Math.sin(now * 0.23)), ay = H * (0.22 + 0.04 * Math.cos(now * 0.19));
  let rg = ctx.createRadialGradient(ax, ay, 4, ax, ay, Math.max(W, H) * 0.42);
  rg.addColorStop(0, 'rgba(255,205,130,0.10)'); rg.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  const bx = W * (0.82 + 0.04 * Math.cos(now * 0.21)), by = H * (0.74 + 0.03 * Math.sin(now * 0.17));
  rg = ctx.createRadialGradient(bx, by, 4, bx, by, Math.max(W, H) * 0.46);
  rg.addColorStop(0, 'rgba(123,100,255,0.12)'); rg.addColorStop(1, 'rgba(123,100,255,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  // 缓慢上升的微尘光点
  const low = (typeof lowFx === 'function') && lowFx();
  const n = low ? 8 : 22;
  for(let i = 0; i < n; i++){
    const seed = i * 97.13;
    let x = ((seed * 13.7) % 1) * W + Math.sin(now * (0.25 + (i % 5) * 0.06) + i * 1.7) * 22;
    x = ((x % W) + W) % W;
    let y = (H + 20 - ((now * (10 + (i % 5) * 4) + seed * 53) % (H + 40))) % (H + 40) - 10;
    const a = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(now * (0.8 + (i % 7) * 0.1) + i));
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,214,120,' + a.toFixed(3) + ')' : i % 3 === 1 ? 'rgba(112,234,209,' + a.toFixed(3) + ')' : 'rgba(185,165,255,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.0 + (i % 3) * 0.5, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}
function drawSubBackdrop22(tint){
  const cv = bg22MenuCanvas();
  if(cv){
    ctx.drawImage(cv, 0, 0, W, H);
    bg22Atmosphere();
  } else {
    const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
    g.addColorStop(0, '#1A1633'); g.addColorStop(0.52, UI.BG); g.addColorStop(1, UI.BG2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.16, H * 0.12, 10, W * 0.16, H * 0.12, Math.max(W, H) * 0.58);
    rg.addColorStop(0, 'rgba(139,108,255,0.24)'); rg.addColorStop(1, 'rgba(139,108,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  if(tint){
    const cg = ctx.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.46, Math.max(W, H) * 0.62);
    cg.addColorStop(0, tint); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
  }
}
drawMenuBg = function(){
  drawSubBackdrop22(null);
  // 底部霓虹装饰光带
  const lg = ctx.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, 'rgba(72,200,232,0)'); lg.addColorStop(0.25, 'rgba(72,200,232,0.55)'); lg.addColorStop(0.5, 'rgba(139,108,255,0.82)'); lg.addColorStop(0.75, 'rgba(244,126,179,0.55)'); lg.addColorStop(1, 'rgba(255,201,74,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, H - 5, W, 3);
  // 子页顶部品牌小标
  if(menuPage !== 'main' && menuPage !== 'chars' && menuPage !== 'guide' && W >= 640){
    const b = backBtn();
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '900 13px ' + FONT; ctx.fillStyle = 'rgba(255,201,74,0.82)';
    ctx.fillText('抽象割草 · 绷不住了 ' + APP_VERSION, b.x + b.w + 12, b.y + b.h - 10);
    ctx.restore();
  }
};

/* ---------- 3. 升级 / 暂停 / 结算（slipBack22）场景背景 ---------- */
function bg22PaintSlipBase(kind, c, cw, ch){
  const wide = cw >= 620 && cw / Math.max(1, ch) >= 1.02;
  const key = kind === 'win'
    ? (wide ? 'home-wide-night' : 'home-tall-night')
    : (wide ? 'menu-wide' : 'menu-tall');
  const img = bg22Img(key) || bg22Img(wide ? 'menu-wide' : 'menu-tall') || bg22Img(wide ? 'home-wide' : 'home-tall');
  if(!img){ c.fillStyle = '#0E192E'; c.fillRect(0, 0, cw, ch); return; }
  if(kind === 'win'){
    // 通关：胜利夜景办公室，保留全幅构图
    bg22CoverTo(c, img, 0, 0, cw, ch, 0.5, 0.5);
    c.fillStyle = 'rgba(8,10,30,0.46)'; c.fillRect(0, 0, cw, ch);
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, 'rgba(26,16,40,0.42)'); g.addColorStop(0.45, 'rgba(10,10,30,0.22)'); g.addColorStop(1, 'rgba(6,8,22,0.66)');
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.26, 10, cw * 0.5, ch * 0.26, Math.max(cw, ch) * 0.62);
    rg.addColorStop(0, 'rgba(255,201,74,0.20)'); rg.addColorStop(0.55, 'rgba(255,150,90,0.05)'); rg.addColorStop(1, 'rgba(5,6,18,0.36)');
    c.fillStyle = rg; c.fillRect(0, 0, cw, ch);
  } else if(kind === 'lose'){
    // 失败 / 打卡收工：雨夜霓虹办公室 + 暗红压迫
    bg22CoverTo(c, img, 0, 0, cw, ch, 0.5, 0.46);
    c.fillStyle = 'rgba(10,6,20,0.68)'; c.fillRect(0, 0, cw, ch);
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, 'rgba(50,12,30,0.34)'); g.addColorStop(0.48, 'rgba(16,8,26,0.18)'); g.addColorStop(1, 'rgba(6,5,16,0.56)');
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.20, 10, cw * 0.5, ch * 0.20, Math.max(cw, ch) * 0.66);
    rg.addColorStop(0, 'rgba(240,64,90,0.16)'); rg.addColorStop(0.55, 'rgba(180,40,90,0.04)'); rg.addColorStop(1, 'rgba(4,4,14,0.44)');
    c.fillStyle = rg; c.fillRect(0, 0, cw, ch);
  } else {
    // 升级选卡 / 暂停：深夜办公室但重点压暗中部与下部，确保卡片与文件夹清晰
    bg22CoverTo(c, img, 0, 0, cw, ch, 0.5, 0.46);
    c.fillStyle = 'rgba(9,12,30,0.62)'; c.fillRect(0, 0, cw, ch);
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, 'rgba(12,16,42,0.46)'); g.addColorStop(0.38, 'rgba(9,12,30,0.14)'); g.addColorStop(1, 'rgba(6,8,22,0.52)');
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.42, 10, cw * 0.5, ch * 0.42, Math.max(cw, ch) * 0.66);
    rg.addColorStop(0, 'rgba(50,80,140,0.16)'); rg.addColorStop(0.6, 'rgba(30,44,90,0.04)'); rg.addColorStop(1, 'rgba(4,5,16,0.42)');
    c.fillStyle = rg; c.fillRect(0, 0, cw, ch);
  }
}
const slipBack22Raw = slipBack22;
function bg22SlipFrame(accent){
  const mode = (typeof MODE !== 'undefined') ? MODE : '';
  const kind = mode === 'win' ? 'win' : mode === 'over' ? 'lose' : 'ovl';
  const wide = bg22Wide();
  const need = kind === 'win' ? (wide ? 'home-wide-night' : 'home-tall-night') : (wide ? 'menu-wide' : 'menu-tall');
  if(!bg22Img(need) && !bg22Img('menu-wide') && !bg22Img('home-wide')) return false;
  const cv = bg22Canvas('slip-' + kind, W, H, function(c, cw, ch){ bg22PaintSlipBase(kind, c, cw, ch); });
  if(!cv) return false;
  ctx.drawImage(cv, 0, 0, W, H);
  const now = performance.now() / 1000;
  ctx.save();
  // 缓慢旋转的放射光束
  const cx = W / 2, cy = H * 0.30, d = W + H;
  const rayCol = kind === 'lose' ? 'rgba(255,140,150,0.026)' : kind === 'win' ? 'rgba(255,214,120,0.038)' : 'rgba(162,227,253,0.026)';
  for(let i = 0; i < 22; i++){
    const a = i * Math.PI / 11 + now * 0.022;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); ctx.lineTo(cx + Math.cos(a + 0.085) * d, cy + Math.sin(a + 0.085) * d); ctx.closePath();
    ctx.fillStyle = rayCol; ctx.fill();
  }
  // 动态彩纸 / 微尘
  const low = (typeof lowFx === 'function') && lowFx();
  const n = low ? 10 : 28;
  const cols = kind === 'lose' ? ['#FF8E7A', '#8B6CFF', '#475569'] : [accent || '#FFD155', '#70EAD1', kind === 'win' ? '#FFB86B' : '#8B6CFF'];
  for(let i = 0; i < n; i++){
    const x = ((i * 137 + now * (6 + (i % 4) * 3)) % (W + 40)) - 20;
    const y = ((i * 73 + now * (12 + (i % 5) * 4)) % (H + 30)) - 15;
    ctx.save(); ctx.translate(x, y); ctx.rotate(now * (0.4 + (i % 3) * 0.25) + i);
    ctx.globalAlpha = kind === 'lose' ? 0.20 : 0.38;
    ctx.fillStyle = cols[i % 3];
    ctx.fillRect(-2.4, -4.2, 4.8, 8.4);
    ctx.restore();
  }
  ctx.restore();
  return true;
}
slipBack22 = function(accent){
  if(bg22SlipFrame(accent)) return;
  return slipBack22Raw.apply(this, arguments);
};

/* ---------- 4. 战斗暗角层 ---------- */
const bg22DrawWorldRaw = drawWorld;
drawWorld = function(){
  // The terrain renderer owns the complete ground layer.
  bg22DrawWorldRaw.apply(this, arguments);
  try{
    // 屏幕空间轻暗角：把视线聚焦在角色与怪物群，HUD 在之后绘制不受影响
    ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
    g.addColorStop(0, 'rgba(10,8,30,0)'); g.addColorStop(0.70, 'rgba(10,8,30,0.03)'); g.addColorStop(1, 'rgba(10,8,30,0.17)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }catch(e){}
};

if(typeof window !== 'undefined'){
  window.__bg23Info = function(){
    return { files: BG22_FILES.map(function(k){
      const s = BG22[k] || {};
      const im = s.img || {};
      return { k: k, ready: !!s.ready, w: im.naturalWidth || 0, h: im.naturalHeight || 0 };
    }) };
  };
}
bg22Init();