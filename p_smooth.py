# -*- coding: utf-8 -*-
# V4.6.24: fix mobile movement jitter (30Hz fixed-step render interpolation).
# V4.6.25: story/roaming stage length & difficulty tuning (see v45_src/01_data.js + 02_engine.js).
# Old V4.6.19 code extrapolated only the camera by (cam-prevCam)*mix, which made the
# screenPose flip forward/back on every rAF at 60/120Hz (~5px per frame). Now both
# player and camera are interpolated from the last two fixed steps, and the world is
# rendered with the interpolated camera while the hero sprite gets the same delta.
import io


def _rep(html, name, old, new):
    n = html.count(old)
    if n != 1:
        raise SystemExit('PATCH %s: expected 1 occurrence, got %d' % (name, n))
    print('patched:', name)
    return html.replace(old, new, 1)


def enhance(html, root):
    # 1) version bump
    html = _rep(html, 'smooth version 4.6.26',
        "const APP_VERSION = '4.6.23';",
        "const APP_VERSION = '4.6.26';")

    # 2) render-only pose holder next to screenPose
    html = _rep(html, 'smooth renderPose1',
        "const screenPose={};\nfunction snapPx(v){return Math.round(v*DPR)/DPR}",
        "const screenPose={};\nconst renderPose1={dx:0,dy:0,ra:0,rpx:0,rcx:0};\nif(typeof window!=='undefined')window.__pose24=function(){return {x:screenPose.x,y:screenPose.y,dx:renderPose1.dx,dy:renderPose1.dy,ra:renderPose1.ra,rpx:renderPose1.rpx,rcx:renderPose1.rcx,acc:(typeof G!=='undefined'&&G)?(G.acc1||0):0}};\nfunction snapPx(v){return Math.round(v*DPR)/DPR}")

    # 3) capture previous player position with previous camera before each 30Hz step
    html = _rep(html, 'smooth loop1 prevP1',
        "g.prevCam1={x:g.cam.x,y:g.cam.y};g.acc1-=step;updateGame(step);",
        "g.prevCam1={x:g.cam.x,y:g.cam.y};g.prevP1={x:g.player.x,y:g.player.y};g.acc1-=step;updateGame(step);")

    # 4) safe-swap teleport: sync both previous snapshots so it never slides across the arena
    html = _rep(html, 'smooth teleport prevP1',
        "p.x=q.x;p.y=q.y;G.cam.x=q.x;G.cam.y=q.y;G.prevCam1={...G.cam};p.inv=Math.max(1.2,p.inv);note2('安全换位 · 保护 1.2 秒');",
        "p.x=q.x;p.y=q.y;G.cam.x=q.x;G.cam.y=q.y;G.prevCam1={...G.cam};G.prevP1={x:p.x,y:p.y};p.inv=Math.max(1.2,p.inv);note2('安全换位 · 保护 1.2 秒');")

    # 5) drawAll: replace camera-only extrapolation with player+camera interpolation
    old_block = """  const shx = (seedRandom2() * 2 - 1) * G.shake, shy = (seedRandom2() * 2 - 1) * G.shake;
  ctx.save();
  const mix=G.prevCam1&&MODE==='playing'?clamp(1-G.acc1*30,0,1):0;
      screenPose.x=snapPx(G.player.x+W/2-G.cam.x+shx+(mix?(G.cam.x-G.prevCam1.x)*mix:0));
  screenPose.y=snapPx(G.player.y+H/2-G.cam.y+shy+(mix?(G.cam.y-G.prevCam1.y)*mix:0));
  ctx.translate(screenPose.x-G.player.x,screenPose.y-G.player.y);
  drawWorld();
  ctx.restore();"""
    new_block = """  const shx = (seedRandom2() * 2 - 1) * G.shake, shy = (seedRandom2() * 2 - 1) * G.shake;
  ctx.save();
  // V4.6.24：30Hz 固定步长渲染插值——玩家与相机同时取上一步到当前步之间的比例，世界/角色/血条同源，消除手机高刷屏来回抖动
  let rpx = G.player.x, rpy = G.player.y, rcx = G.cam.x, rcy = G.cam.y, ra = 0;
  if(G.prevCam1 && G.prevP1 && MODE === 'playing'){
    ra = clamp((G.acc1 || 0) * 30, 0, 1);
    rpx = G.prevP1.x + (G.player.x - G.prevP1.x) * ra;
    rpy = G.prevP1.y + (G.player.y - G.prevP1.y) * ra;
    rcx = G.prevCam1.x + (G.cam.x - G.prevCam1.x) * ra;
    rcy = G.prevCam1.y + (G.cam.y - G.prevCam1.y) * ra;
  }
  renderPose1.dx = rpx - G.player.x; renderPose1.dy = rpy - G.player.y;
  renderPose1.ra = ra; renderPose1.rpx = rpx; renderPose1.rcx = rcx;
  screenPose.x = rpx + W/2 - rcx + shx;
  screenPose.y = rpy + H/2 - rcy + shy;
  ctx.translate(W/2 - rcx + shx, H/2 - rcy + shy);
  drawWorld();
  ctx.restore();"""
    html = _rep(html, 'smooth drawAll interpolation', old_block, new_block)

    # 6) hero sprite gets the render-only delta (original drawPlayer has 2 exits:
    #    sprite-frame early return and normal end; add ctx.save/restore around both)
    html = _rep(html, 'smooth drawPlayer enter',
        "function drawPlayer(){\n  const p = G.player;",
        "function drawPlayer(){\n  // V4.6.24：仅绘制层位移（渲染插值），不改变碰撞与逻辑坐标\n  ctx.save(); ctx.translate(renderPose1.dx || 0, renderPose1.dy || 0);\n  const p = G.player;")
    html = _rep(html, 'smooth drawPlayer early return',
        "        for(let gi = 0; gi < 3; gi++){ const ga = G.clock * 1.6 + gi * 2.094; ctx.save(); ctx.globalAlpha = 0.45 + 0.35 * Math.sin(G.clock * 6 + gi); ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.arc(Math.cos(ga) * 22, -24 + Math.sin(ga * 2) * 10, 2.2, 0, 6.283); ctx.fill(); ctx.restore(); }\n      }\n      ctx.restore(); return;\n    }\n  }\n  const spr = charImg(cid, 'battle');",
        "        for(let gi = 0; gi < 3; gi++){ const ga = G.clock * 1.6 + gi * 2.094; ctx.save(); ctx.globalAlpha = 0.45 + 0.35 * Math.sin(G.clock * 6 + gi); ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.arc(Math.cos(ga) * 22, -24 + Math.sin(ga * 2) * 10, 2.2, 0, 6.283); ctx.fill(); ctx.restore(); }\n      }\n      ctx.restore(); ctx.restore(); return;\n    }\n  }\n  const spr = charImg(cid, 'battle');")
    html = _rep(html, 'smooth drawPlayer exit',
        "  ctx.beginPath(); ctx.moveTo(0, -p.r - 45); ctx.lineTo(-7, -p.r - 56); ctx.lineTo(7, -p.r - 56); ctx.closePath();\n  ctx.fill(); ctx.stroke();\n  ctx.restore();\n}\n\n/* ==================== 绘制：HUD ==================== */",
        "  ctx.beginPath(); ctx.moveTo(0, -p.r - 45); ctx.lineTo(-7, -p.r - 56); ctx.lineTo(7, -p.r - 56); ctx.closePath();\n  ctx.fill(); ctx.stroke();\n  ctx.restore(); ctx.restore();\n}\n\n/* ==================== 绘制：HUD ==================== */")

    # 7) badge follows the same interpolation delta; world props stay in world coordinates
    html = _rep(html, 'smooth badge shift',
        "  // 玩家\n  drawPlayer();drawBadge21();",
        "  // 玩家\n  drawPlayer();\n  ctx.save(); ctx.translate(renderPose1.dx || 0, renderPose1.dy || 0); drawBadge21(); ctx.restore();")

    return html