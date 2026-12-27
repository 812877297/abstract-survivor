"""Normal-shift isometric pilot. Inject only after Muse40, fail on anchor drift."""
from pathlib import Path

STAGE = 4


def enhance(s, root):
    src = Path(root, 'v46_src')
    modules = ['muse41']
    def patch(old, new, count=1):
        nonlocal s
        if s.count(old) != count:
            raise ValueError(('muse41', old[:96], s.count(old), count))
        s = s.replace(old, new)

    for prefix in ["const APP_VERSION = ", "const V46_VERSION = ", "const V4616_VERSION = ",
                   "window.__w31 = {\n    version: ", "window.__muse33 = {\n    version: ",
                   "const V46_CLASSIC = {\n  enabled: true,\n  version: "]:
        patch(prefix + "'4.6.40'", prefix + "'4.6.41'")
    patch("var ver = '4.6.40';", "var ver = '4.6.41';", 5)
    old = 'ctx.translate(W/2 - rcx + shx, H/2 - rcy + shy);'
    patch(old, 'if(iso41.active()) iso41.camera(rcx,rcy,shx,shy,rpx,rpy); else ' + old)
    patch('const top = cam.y - H/2 - 120, bottom = cam.y + H/2 + 120;',
          '''const pilot = iso41.active();
  const halfView = H/2/(pilot ? iso41.scaleY() : 1);
  const top = cam.y - halfView - 120, bottom = cam.y + halfView + 120;''')
    patch('paintFloor21(left,right,top,bottom);',
          'if(pilot) iso41.floor(left,right,top,bottom); else paintFloor21(left,right,top,bottom);')
    for margin in (40, 60):
        old = f'top = cam.y - H / 2 - {margin}, bottom = cam.y + H / 2 + {margin};'
        patch(old, old.replace('H / 2', 'H / (iso41.active() ? 2*iso41.scaleY() : 2)'))
    patch('const wxF = p.x - W / 2 + G.cam.x, wyF = p.y - H / 2 + G.cam.y;',
          '''const wxF = iso41.active() ? iso41.wx(p.x) : p.x - W / 2 + G.cam.x;
        const wyF = iso41.active() ? iso41.wy(p.y) : p.y - H / 2 + G.cam.y;''')
    patch('window.__abs.clickAt(f.x - G.cam.x + W / 2, f.y - G.cam.y + H / 2)',
          'window.__abs.clickAt(iso41.active()?iso41.sx(f.x):f.x-G.cam.x+W/2, iso41.active()?iso41.sy(f.y):f.y-G.cam.y+H/2)')
    for obj, cam in [('G.boss','G.cam'), ('e','cam')]:
        old = f'sx = {obj}.x - {cam}.x + W / 2, sy = {obj}.y - {cam}.y + H / 2;'
        patch(old, f'sx = iso41.active()?iso41.sx({obj}.x):{obj}.x-{cam}.x+W/2, sy = iso41.active()?iso41.sy({obj}.y):{obj}.y-{cam}.y+H/2;')
    old = 'var sx = W / 2 + (f.x - cam.x), sy = H / 2 + (f.y - cam.y);'
    patch(old, old + '\n        if(iso41.active()){sx=iso41.sx(f.x); sy=iso41.sy(f.y);}')
    for obj in ['g', 'target']:
        old = f'const gsx = {obj}.x - G.cam.x + W/2, gsy = {obj}.y - G.cam.y + H/2;'
        patch(old, f'const gsx = iso41.active()?iso41.sx({obj}.x):{obj}.x-G.cam.x+W/2, gsy = iso41.active()?iso41.sy({obj}.y):{obj}.y-G.cam.y+H/2;')
    patch('function v4634DrawDangerRingsScreen(){', '''function v4634DrawDangerRingsScreen(){
    if(iso41.active()) return;''')
    patch('for(const h of G.hazards){\n    const k = Math.min(1, h.t / h.dur);',
          'if(!pilot) for(const h of G.hazards){\n    const k = Math.min(1, h.t / h.dur);')
    patch('finally { restoreWorldPose1(); }\n  ctx.restore();',
          'finally { restoreWorldPose1(); }\n  ctx.restore();\n  if(iso41.active()) iso41.danger();')
    patch("if(h.kind!=='rollCall')continue;", "if(h.kind!=='rollCall'||iso41.active())continue;")
    if STAGE >= 2:
        modules.append('actors41')
        patch('props21(left,right,top,bottom);floorDraw();',
              'if(!pilot) props21(left,right,top,bottom);floorDraw();')
        patch('  // 敌人\n  for(const e of G.enemies){',
              '''  // Depth pass uses only render records; never sort G.enemies.
  if(pilot) iso41.actors(left,right,top,bottom);
  else for(const e of G.enemies){''')
        patch('  // 玩家\n  drawPlayer();', '  // 玩家\n  if(!pilot) drawPlayer();')
        patch('        v46DrawSlipperTrails();\n        v46DrawWorldOverlay();',
              '        if(!iso41.active()){ v46DrawSlipperTrails(); v46DrawWorldOverlay(); }')
        patch('ctx.ellipse(0, 17, shW, 6.2, 0, 0, 6.283); ctx.fill();',
              'if(!iso41.active()){ctx.ellipse(0, 17, shW, 6.2, 0, 0, 6.283); ctx.fill();}')
        # Pixel sampling is limited to the player draw, not portraits or menus.
        patch('ctx.drawImage(o.img, f * 256, 0, 256, 256, opt.dx',
              '''if(iso41.drawingHero) iso41.frame(o.img,f,ox,oy,sz);
  else ctx.drawImage(o.img, f * 256, 0, 256, 256, opt.dx''')
    if STAGE >= 3:
        from hud41 import enhance_hud
        s = enhance_hud(s)
        modules += ['props41', 'effects41']
        patch('if(compact20)paintGems20(left+80,right-80,top+80,bottom-80);',
              'if(pilot) iso41.gems(left,right,top,bottom); else if(compact20)paintGems20(left+80,right-80,top+80,bottom-80);')
        patch('  // 宝箱\n  for(const c of G.chests){',
              '  // 宝箱\n  if(pilot) iso41.beams();\n  for(const c of G.chests){')
        patch("    if(pr.type==='slipper')flyingCut29(pr);",
              "    if(pilot) iso41.trail(pr);\n    if(pr.type==='slipper')flyingCut29(pr);")
        patch("  // 事件：摸鱼圈 / 锦鲤许愿圈\n  if(s.event && s.event.zone){",
              "  // 事件：摸鱼圈 / 锦鲤许愿圈\n  if(s.event && s.event.zone){\n    if(iso41.active()) iso41.eventGlow(s.event);")
        patch('  // BOSS 倒地动画\n  if(G.bossFalling){',
              '  if(pilot) iso41.impact();\n  // BOSS 倒地动画\n  if(G.bossFalling){')
    if STAGE >= 4:
        modules.append('perf41')
    js = '\n'.join((src / (name + '.js')).read_text(encoding='utf-8-sig') for name in modules)
    marker = "/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker, js.replace('__ISO_STAGE__', str(STAGE)) + '\n' + marker)
    return s

