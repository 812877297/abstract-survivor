# -*- coding: utf-8 -*-
# V4.6.27: 修复战斗手感：
# 1) 怪物 / 经验豆 / 掉落物 / 弹道等世界实体与玩家、相机共用同一 30Hz 渲染插值，
#    消除手机高刷屏上怪物行走、经验豆飞行的 30Hz 步进卡顿，并让紧凑模式不再取整抖动。
# 2) 怪物遇到办公桌等阻挡物时沿阻挡物边缘全速切向绕行并保持侧向记忆，不再原地
#    直冲-挤出-抽搐；同时保留空调区减速等既有规则。
import io


def _rep(html, name, old, new):
    n = html.count(old)
    if n != 1:
        raise SystemExit('PATCH %s: expected 1 occurrence, got %d' % (name, n))
    print('patched:', name)
    return html.replace(old, new, 1)


def enhance(html, root):
    # 1) version bump
    html = _rep(html, 'motion version 4.6.27',
        "const APP_VERSION = '4.6.26';",
        "const APP_VERSION = '4.6.27';")

    # 2) renderPose1 also tracks interpolated camera Y for culling
    html = _rep(html, 'motion renderPose1',
        "const renderPose1={dx:0,dy:0,ra:0,rpx:0,rcx:0};",
        "const renderPose1={dx:0,dy:0,ra:0,rpx:0,rcx:0,rcy:0};")

    # 3) world entity pose interpolation helpers
    old_snap = "function snapPx(v){return Math.round(v*DPR)/DPR}"
    new_snap = """let poseSaved1 = [];
let motionProbeRef1 = null, motionProbeEX1 = NaN, motionProbeEY1 = NaN, motionProbeGX1 = NaN, motionProbeGY1 = NaN;
const POSE_WORLD_LISTS1 = ['enemies','gems','heals','coinDrops','takeouts','eprojs','projs'];
function snapWorldPrev1(g){
  if(!g) return;
  for(let li = 0; li < POSE_WORLD_LISTS1.length; li++){
    const arr = g[POSE_WORLD_LISTS1[li]]; if(!arr) continue;
    for(let i = 0; i < arr.length; i++){ const o = arr[i]; if(o && !o.dead){ o._p1x = o.x; o._p1y = o.y; } }
  }
  const v = g.v45; if(v && v.pickups){
    for(let i = 0; i < v.pickups.length; i++){ const o = v.pickups[i]; if(o && !o.dead){ o._p1x = o.x; o._p1y = o.y; } }
  }
}
function applyWorldPose1(){
  poseSaved1.length = 0;
  const ra = renderPose1.ra || 0;
  if(ra > 0 && ra < 1 && G){
    const put = function(o){
      if(!o || o.dead) return;
      const x = o.x, y = o.y, px = o._p1x, py = o._p1y;
      if(!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(px) || !Number.isFinite(py)) return;
      // 传送/对象池复用等超远跳变直接贴到当前位置，避免横穿屏幕
      if(Math.abs(x - px) + Math.abs(y - py) > 700) return;
      poseSaved1.push(o, x, y);
      o.x = px + (x - px) * ra;
      o.y = py + (y - py) * ra;
    };
    for(let li = 0; li < POSE_WORLD_LISTS1.length; li++){
      const arr = G[POSE_WORLD_LISTS1[li]]; if(!arr) continue;
      for(let i = 0; i < arr.length; i++) put(arr[i]);
    }
    const v = G.v45; if(v && v.pickups){ for(let i = 0; i < v.pickups.length; i++) put(v.pickups[i]); }
  }
  if(motionProbeRef1){
    const e = motionProbeRef1.enemy, g = motionProbeRef1.gem;
    motionProbeEX1 = e && !e.dead ? e.x : NaN; motionProbeEY1 = e && !e.dead ? e.y : NaN;
    motionProbeGX1 = g && !g.dead ? g.x : NaN; motionProbeGY1 = g && !g.dead ? g.y : NaN;
  }
}
function restoreWorldPose1(){
  for(let i = 0; i < poseSaved1.length; i += 3){ const o = poseSaved1[i]; o.x = poseSaved1[i+1]; o.y = poseSaved1[i+2]; }
  poseSaved1.length = 0;
}
if(typeof window !== 'undefined'){
  window.__motionProbe1 = function(ref){ motionProbeRef1 = ref || null; motionProbeEX1 = motionProbeEY1 = motionProbeGX1 = motionProbeGY1 = NaN; };
  window.__pose27 = function(){ return { ra: renderPose1.ra || 0, ex: motionProbeEX1, ey: motionProbeEY1, gx: motionProbeGX1, gy: motionProbeGY1,
    eLx: motionProbeRef1 && motionProbeRef1.enemy ? motionProbeRef1.enemy.x : NaN,
    ePx: motionProbeRef1 && motionProbeRef1.enemy ? motionProbeRef1.enemy._p1x : NaN,
    gLx: motionProbeRef1 && motionProbeRef1.gem ? motionProbeRef1.gem.x : NaN,
    gPx: motionProbeRef1 && motionProbeRef1.gem ? motionProbeRef1.gem._p1x : NaN,
    acc: (typeof G !== 'undefined' && G) ? (G.acc1 || 0) : 0, compact: !!compact20 }; };
}
function snapPx(v){return Math.round(v*DPR)/DPR}"""
    html = _rep(html, 'motion interpolate helpers', old_snap, new_snap)

    # 4) snapshot previous world entity positions before every 30Hz logic step
    html = _rep(html, 'motion loop1 snapshot',
        "g.prevCam1={x:g.cam.x,y:g.cam.y};g.prevP1={x:g.player.x,y:g.player.y};g.acc1-=step;updateGame(step);",
        "g.prevCam1={x:g.cam.x,y:g.cam.y};g.prevP1={x:g.player.x,y:g.player.y};snapWorldPrev1(g);g.acc1-=step;updateGame(step);")

    # 5) drawAll: expose camera Y and wrap drawWorld with render-only world pose interpolation
    old_draw = """  renderPose1.dx = rpx - G.player.x; renderPose1.dy = rpy - G.player.y;
  renderPose1.ra = ra; renderPose1.rpx = rpx; renderPose1.rcx = rcx;
  screenPose.x = rpx + W/2 - rcx + shx;
  screenPose.y = rpy + H/2 - rcy + shy;
  ctx.translate(W/2 - rcx + shx, H/2 - rcy + shy);
  drawWorld();
  ctx.restore();"""
    new_draw = """  renderPose1.dx = rpx - G.player.x; renderPose1.dy = rpy - G.player.y;
  renderPose1.ra = ra; renderPose1.rpx = rpx; renderPose1.rcx = rcx; renderPose1.rcy = rcy;
  screenPose.x = rpx + W/2 - rcx + shx;
  screenPose.y = rpy + H/2 - rcy + shy;
  ctx.translate(W/2 - rcx + shx, H/2 - rcy + shy);
  // V4.6.27：怪物/经验豆等世界实体使用同一插值比例，避免 30Hz 步进卡顿
  applyWorldPose1();
  try { drawWorld(); } finally { restoreWorldPose1(); }
  ctx.restore();"""
    html = _rep(html, 'motion drawAll world pose', old_draw, new_draw)

    # 6) drawWorld culling uses interpolated camera, matching translated world
    html = _rep(html, 'motion drawWorld cam bounds',
        "function drawWorld(){\n  compact20=crowd20();\n  const cam = G.cam;",
        "function drawWorld(){\n  compact20=crowd20();\n  const cam = (MODE === 'playing' && G.prevCam1 && renderPose1 && Number.isFinite(renderPose1.rcx) && Number.isFinite(renderPose1.rcy)) ? { x: renderPose1.rcx, y: renderPose1.rcy } : G.cam;")

    # 7) compact render paths: sub-pixel positions instead of 1px rounding (rounding at 30Hz adds stair-step jitter)
    html = _rep(html, 'motion paintGems20 subpixel',
        "const r=g.r,x=Math.round(g.x),y=Math.round(g.y);",
        "const r=g.r,x=g.x,y=g.y;")
    html = _rep(html, 'motion compact enemy subpixel',
        "ctx.drawImage(a.cv,Math.round(e.x-n/2),Math.round(e.y-n/2),n,n);",
        "ctx.drawImage(a.cv,e.x-n/2,e.y-n/2,n,n);")

    # 8) enemy movement: replace raw move + push21 with obstacle-aware steering
    old_move = """    e.x += mvx * dt;
    e.y += mvy * dt;
    if(!validateEnemy(e,'afterMove'))continue;
    if(!e.boss&&G.office?.ac&&Math.abs(e.x-G.office.ac.x)<128&&Math.abs(e.y-G.office.ac.y)<39){e.x-=mvx*dt*.48;e.y-=mvy*dt*.48}
    if(!e.boss&&push21(m21,e,Math.min(40,e.r),tx,ty,Math.min(8,Math.hypot(mvx,mvy)*dt)))d=Math.hypot(e.x-tx,e.y-ty);"""
    new_move = """    // V4.6.27：怪物绕行阻挡物（持久侧向 + 切向全速滑行），不再直冲-挤出抽搐
    moveEnemy21(m21,e,Math.min(40,e.r),tx,ty,mvx,mvy,dt);
    if(!validateEnemy(e,'afterMove'))continue;
    d=Math.hypot(e.x-tx,e.y-ty);"""
    html = _rep(html, 'motion enemy move', old_move, new_move)

    # 9) insert moveEnemy21 before clear21
    old_clear = "function clear21(o,r=22){"
    new_clear = """function moveEnemy21(m, e, r, tx, ty, mvx, mvy, dt){
  // V4.6.27：阻挡物绕行。
  // 保留空调区 52% 减速；碰撞时吸附到最近边并沿切线朝目标一侧全速滑行，
  // 在接近障碍中心线时记住所选侧向，避免每帧直冲-挤出-微移造成抽搐。
  const spd = Math.hypot(mvx, mvy);
  const wantX = e.x + mvx * dt, wantY = e.y + mvy * dt;
  const ac = G && G.office && G.office.ac;
  const acK = (ac && Math.abs(wantX - ac.x) < 128 && Math.abs(wantY - ac.y) < 39) ? 0.52 : 1;
  let nx = e.x + mvx * dt * acK, ny = e.y + mvy * dt * acK;
  const b = cell21(m, Math.floor(nx / pitch21), Math.floor(ny / pitch21), nx, ny, r);
  if(!active21(m, b)){ e._av21T = Math.max(0, (e._av21T || 0) - dt); e.x = nx; e.y = ny; return; }
  const dx = nx - b.x, dy = ny - b.y;
  const hw = b.w / 2 + r, hh = b.h / 2 + r;
  const ax = hw - Math.abs(dx), ay = hh - Math.abs(dy);
  if(ax <= 0 || ay <= 0){ e._av21T = Math.max(0, (e._av21T || 0) - dt); e.x = nx; e.y = ny; return; }
  const skin = 0.25, slide = Math.max(1, spd * 0.95) * acK * dt;
  if(ax <= ay){
    nx = b.x + (dx < 0 ? -(hw + skin) : (hw + skin));
    const t = ty - b.y, clear = Math.abs(t) > b.h * 0.35 + 6;
    let sgn = t > 0 ? 1 : (t < 0 ? -1 : 0);
    if(!clear || !sgn){
      sgn = (e._av21T > 0 && e._av21Sy) ? e._av21Sy : (Math.sin((e.phase || 0) * 3.1 + (e.x + e.y) * 0.013) >= 0 ? 1 : -1);
    }
    e._av21Sy = sgn; e._av21T = 0.65;
    ny = e.y + slide * sgn;
  } else {
    ny = b.y + (dy < 0 ? -(hh + skin) : (hh + skin));
    const t = tx - b.x, clear = Math.abs(t) > b.w * 0.35 + 6;
    let sgn = t > 0 ? 1 : (t < 0 ? -1 : 0);
    if(!clear || !sgn){
      sgn = (e._av21T > 0 && e._av21Sx) ? e._av21Sx : (Math.sin((e.phase || 0) * 3.1 + (e.x + e.y) * 0.013) >= 0 ? 1 : -1);
    }
    e._av21Sx = sgn; e._av21T = 0.65;
    nx = e.x + slide * sgn;
  }
  e.x = nx; e.y = ny;
}
function clear21(o,r=22){"""
    html = _rep(html, 'motion insert moveEnemy21', old_clear, new_clear)

    return html