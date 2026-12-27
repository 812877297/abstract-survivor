"""V4.6.41 normal-mode rendering: cached instrument skins and local diamond map."""


def enhance_hud(s):
    def replace(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError(('hud41', old[:90], s.count(old)))
        s = s.replace(old, new)

    def branch(original, painted, condition="iso41.active()"):
        replace(original, "if (" + condition + ") {\n" + painted + "\n} else {\n" + original + "\n}")

    anchor = "function cabinet22(x,y,w,h,r=13){"
    replace(anchor, GLASS + anchor)
    branch("cabinet22(x,10,w,70);", "frost41(x,10,w,70,15);")
    branch("meter22(lx,20,lw,15,hp,hurt?'#BC3650':'#098975');",
           "meter22(lx,20,lw,15,hp,hurt?'#C62940':'#078774');")
    branch("deskText22(time,tx,67,available*(more?.46:.31),more?12:13,b?'#FF989B':gold,'right');",
           """const tagW = Math.min(available * .47, b ? 134 : 112);
 deskBox22(tx-tagW,60,tagW,15,7,b?'#A21B36':'#132E3EDB',b?'#FF8D97':'#A2FBDE6E',.8);
 deskText22(time,tx-tagW/2,67.5,tagW-8,11.5,b?'#FFF8EC':'#FFE8A1');""")
    branch("""deskBox22(x-3,y-1,m.w+6,m.h+7,14,'#071326CE');
 deskBox22(x-3,y-3,m.w+6,m.h+6,14,'#13283FF7','#577698');""",
           "frost41(x-3,y-3,m.w+6,m.h+6,15);", "iso41.active() && MODE==='playing'")
    branch("deskBox22(a,b,s,s,9,w?'#203A53':'#12243C',color,w?2:1);",
           "deskBox22(a,b,s,s,9,w?'#173646B8':'#102E3E80',w?color:'#ADDFDB62',w?1.7:1);",
           "iso41.active() && MODE==='playing'")
    branch("pFill(r.x, r.y, r.w, r.h, 8, on ? 'rgba(29,52,84,0.97)' : 'rgba(8,19,38,0.88)', on ? col : 'rgba(110,150,196,0.55)', on ? 1.5 : 1);",
           "frost41(r.x,r.y,r.w,r.h,8);", "iso41.active() && !on && !opts.readonly")
    branch("""ctx.fillStyle = 'rgba(8,6,18,0.62)';
    rr(x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); ctx.fill();
    ctx.fillStyle = 'rgba(17,15,34,0.96)';
    ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 1.5;
    rr(x - 1, y - 1, w + 2, h + 2, (h + 2) / 2); ctx.fill(); ctx.stroke();""",
           "frost41(x-3,y-3,w+6,h+6,(h+6)/2);")
    branch("pFill(x, y, w, h, 12, 'rgba(9,13,26,0.90)', 'rgba(255,255,255,0.18)', 1.3);",
           """frost41(x,y,w,h,13);
    pFill(x+8,y+48,w-16,15,6,'rgba(4,25,40,0.32)',null,0);""")
    branch("pFill(lg.x, lg.y, lg.w, lg.h, 7, 'rgba(8,10,22,0.82)', 'rgba(190,215,255,0.46)', 1.0);",
           "frost41(lg.x,lg.y,lg.w,lg.h,8);")
    branch("pFill(lg.x, lg.y, lg.w, lg.h, 8, 'rgba(8,10,22,0.74)', 'rgba(190,215,255,0.42)', 1.1);",
           "frost41(lg.x,lg.y,lg.w,lg.h,9);")

    # The marker, legend, tip, hitbox and distance logic is shared with Muse38.
    map_anchor = "  function drawMapMinimap38(model){"
    replace(map_anchor, DIAMOND + map_anchor)
    start = s.index("    // 半透明面板（手机更透，不挡视野）", s.index(map_anchor))
    end = s.index("    // 标记排序：设施/回血/宝箱/事件/撤离/精英/BOSS", start)
    branch(s[start:end], "drawDiamond41(model);")
    origin = "var sx = mk.x - cam.x + W / 2, sy = mk.y - cam.y + H / 2;"
    replace(origin, origin + """
      if(iso41.active()){
        sx = iso41.sx(mk.x);
        sy = iso41.sy(mk.y);
      }""")
    # The original placement search already excludes central announcements.
    # Include the left objective card when testing candidate positions.
    scan = "var placedXY = null, offs = [0, 60, -60, 120, -120, 180, -180, 240, -240];"
    replace(scan, scan + """
      const task41 = iso41.active() ? taskLayout38(false) : null;""")
    candidate = "var ty = clamp(ey + offs[ci], topSafe, bottom);"
    replace(candidate, candidate + """
        if(task41 && ex < task41.x + task41.w + 36 &&
            ty > task41.y - 42 && ty < task41.y + task41.h + 32) continue;""")
    return s


GLASS = r"""
// Prebaked frosted skins. No backdrop readbacks or per-frame filter passes.
const frostSkins41 = new Map();
function frost41(x,y,w,h,r){
  const width = Math.ceil(w), height = Math.ceil(h);
  const key = (width * 1024 + height) * 128 + Math.round(r * 2);
  let skin = frostSkins41.get(key);
  if (!skin) {
    skin = document.createElement('canvas');
    skin.width = 2 * (width + 8);
    skin.height = 2 * (height + 9);
    const c = skin.getContext('2d');
    c.scale(2,2);
    c.translate(4,3);
    c.beginPath();
    c.roundRect(0,0,width,height,r);
    const glass = c.createLinearGradient(0,height,width*.32,0);
    glass.addColorStop(0,'rgba(16,40,56,.93)');
    glass.addColorStop(.65,'rgba(20,53,68,.90)');
    glass.addColorStop(1,'rgba(25,67,76,.85)');
    c.shadowColor = 'rgba(6,43,51,.32)';
    c.shadowBlur = 6;
    c.shadowOffsetX = -2;
    c.shadowOffsetY = 4;
    c.fillStyle = glass;
    c.fill();
    c.shadowColor = 'transparent';
    c.save();
    c.clip();
    const reflection = c.createLinearGradient(0,0,0,height);
    reflection.addColorStop(0,'#CAFFFF24');
    reflection.addColorStop(.46,'#DBFFFF05');
    reflection.addColorStop(1,'#172C4600');
    c.fillStyle = reflection;
    c.fillRect(0,0,width,height);
    c.restore();
    const rim = c.createLinearGradient(0,height,0,0);
    rim.addColorStop(0,'#63A39899');
    rim.addColorStop(1,'#EBFFFAEE');
    c.strokeStyle = rim;
    c.lineWidth = 1.35;
    c.stroke();
    c.beginPath();
    c.roundRect(2,2,width-4,height-4,Math.max(1,r-2));
    c.strokeStyle = '#C9FFFA30';
    c.lineWidth = .75;
    c.stroke();
    if (frostSkins41.size >= 32) frostSkins41.delete(frostSkins41.keys().next().value);
    frostSkins41.set(key,skin);
  }
  ctx.drawImage(skin,x-4,y-3,w+8,h+9);
}
"""


DIAMOND = r"""
  // Player-centred radar. Its screen axes match movement. Distant targets
  // intersect the diamond edge on their true bearing, including at sector seams.
  function drawDiamond41(model) {
    const {mm, player, markers, bounds} = model;
    const cx = mm.x + mm.w/2, cy = mm.y + mm.h/2;
    const rx = mm.w/2 - (mm.size <= 60 ? 3 : 6), ry = rx * iso41.scaleY();
    const radius = bounds.w * .5;
    const k = rx/radius, ky = ry/radius;
    frost41(mm.x,mm.y,mm.w,mm.h,mm.size <= 60 ? 12 : 18);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.beginPath();
    ctx.moveTo(0,-ry);
    ctx.lineTo(rx,0);
    ctx.lineTo(0,ry);
    ctx.lineTo(-rx,0);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#47877F';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#BCF6E8';
    ctx.stroke();
    ctx.clip();
    // Sliding grid, aligned to the floor and the 704-unit sector boundaries.
    ctx.strokeStyle = '#DAFFF94D';
    ctx.lineWidth = .85;
    ctx.beginPath();
    const step = radius / 2;
    for(let i=-2;i<=2;i++){
      const a = i*step - ((player.wx + player.wy) % step);
      const b = i*step - ((player.wx - player.wy) % step);
      ctx.moveTo(-rx, (a+radius)*ky);
      ctx.lineTo(rx, (a-radius)*ky);
      ctx.moveTo(-rx, (-radius-b)*ky);
      ctx.lineTo(rx, (radius-b)*ky);
    }
    ctx.stroke();
    ctx.strokeStyle = '#FFF0B498';
    ctx.lineWidth = 1;
    ctx.strokeRect((bounds.x-player.wx)*k,(bounds.y-player.wy)*ky,bounds.w*k,bounds.h*ky);
    ctx.restore();
    player.x = cx;
    player.y = cy;
    player.ang = Math.atan2(Math.sin(player.ang)*iso41.scaleY(),Math.cos(player.ang));
    for(const mk of markers){
      const dx = mk.x-player.wx, dy = mk.y-player.wy;
      const len = Math.abs(dx)+Math.abs(dy);
      const limit = radius*(1-3/ry);
      const clip = len > limit ? limit/len : 1;
      mk.px = cx + dx*k*clip;
      mk.py = cy + dy*ky*clip;
      mk.edge = clip < 1;
    }
  }
"""
