/* v4.6.41 · Normal shift. All caches and animation state live outside the simulation. */
const iso41 = (() => {
  const stage = __ISO_STAGE__;
  const depth = 0.76;
  const scaleY = () => depth;
  const active = () => !!(G && G.player && G.modeId === 'normal' && !G.v45 &&
    !G.isDaily && !G.isChallenge && !G.fairRun && !G.office?.plan && v46ClassicModeActive(G));
  let session, zoom = 1, tx = 0, ty = 0;
  const sx = x => x * zoom + tx;
  const sy = y => y * zoom * depth + ty;
  const wx = x => (x - tx) / zoom;
  const wy = y => (y - ty) / (zoom * depth);
  const TAU = Math.PI * 2;
  let intro = 0;

  function camera(cx, cy, shakeX, shakeY, px, py) {
    if (session !== G) {
      session = G;
      if (stage >= 2) iso41.reset();
    }
    if (stage >= 4) iso41.sample();
    const bi = stage >= 3 && G.bossIntro;
    intro = bi && bi.dur ? Math.sin(Math.PI * clamp(1 - bi.life / bi.dur, 0, 1)) : 0;
    zoom = 1 + intro * 0.085;
    tx = W / 2 - cx * zoom + shakeX + intro * 2.1 * Math.sin(G.clock * 52);
    ty = H / 2 - cy * zoom * depth + shakeY + intro * 1.6 * Math.cos(G.clock * 45);
    screenPose.x = sx(px);
    screenPose.y = sy(py);
    ctx.translate(tx, ty);
    ctx.scale(zoom, zoom * depth);
  }

  // Grid axes (44,22) and (-44,22) in CSS pixels. World axes remain aligned to the stick.
  // Twelve repeated rows fit the same 704-unit sector as the live speed lanes.
  function surface(w, h) {
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    return image;
  }
  function makeFloor(key) {
    const image = surface(1056, 1056);
    const c = image.getContext('2d');
    c.scale(1.5, 1.5);
    const dx = 44, dy = 704 / 24;
    c.fillStyle = '#b3d2c9';
    c.fillRect(0, 0, 704, 704);
    const mint = ['#d5eee1', '#d3ebdf', '#d9efe3'];
    const cream = ['#fff8e7', '#fbf6e8', '#fff9ec'];
    for (let j = -1; j <= 24; j++) {
      for (let i = -1; i <= 16; i++) {
        if ((i + j) & 1) continue;
        const x = i * dx, y = j * dy;
        const tone = ((i * 19 + j * 7 + 99) % 3);
        c.beginPath();
        c.moveTo(x, y - dy + 0.8);
        c.lineTo(x + dx - 1, y);
        c.lineTo(x, y + dy - 0.8);
        c.lineTo(x - dx + 1, y);
        c.closePath();
        c.fillStyle = (j & 1 ? mint : cream)[tone];
        c.fill();
        c.beginPath();
        c.moveTo(x, y - dy + 2);
        c.lineTo(x + dx - 3, y);
        c.lineTo(x, y + dy - 2);
        c.strokeStyle = 'rgba(255,255,255,.84)';
        c.lineWidth = 1.35;
        c.stroke();
        if ((i * 5 + j * 3) % 7 === 0) {
          c.fillStyle = '#ffffff';
          c.fillRect(x + 11, y - 5, 2, 5);
          c.fillRect(x + 10, y - 3, 4, 1.5);
        }
      }
    }
    // Keep the traversable boost ribbon exactly as wide as lane21().
    c.lineJoin = c.lineCap = 'round';
    for (const route of routes28(key)) {
      c.beginPath();
      for (const [x, y] of route.points) c.lineTo(x, y);
      for (const [inset, color] of [[0,'#83bcb1'],[2,'#fcfff4'],[4,'#a9ded0']]) {
        c.strokeStyle = color;
        c.lineWidth = route.width * 2 - inset;
        c.stroke();
      }
      for (const seg of route.segments) {
        c.save();
        c.translate(seg.x, seg.y);
        c.rotate(seg.angle);
        for (let k = 30; k < seg.d; k += 70) {
          c.beginPath();
          for (const ax of [k-5,k+1]) {
            c.moveTo(ax-3,-6); c.lineTo(ax+2,0); c.lineTo(ax-3,6);
          }
          c.strokeStyle = '#fbfff5';
          c.lineWidth = 2.7;
          c.stroke();
        }
        c.restore();
      }
    }
    return image;
  }

  let tile, tileKey, ambience, vw, vh;
  function floor(left, right, top, bottom) {
    const map = world21();
    if (tileKey !== map.key) {
      tile = makeFloor(map.key);
      tileKey = map.key;
    }
    for (let x = Math.floor((left + 352) / 704) * 704 - 352; x < right; x += 704) {
      for (let y = Math.floor((top + 352) / 704) * 704 - 352; y < bottom; y += 704) {
        ctx.drawImage(tile, x, y, 704.45, 704.45);
      }
    }
    ctx.save();
    for (const f of G.facilities || []) {
      if (f.x < left || f.x > right || f.y < top || f.y > bottom) continue;
      ctx.beginPath();
      ctx.moveTo(f.x-62,f.y); ctx.lineTo(f.x,f.y-41);
      ctx.lineTo(f.x+62,f.y); ctx.lineTo(f.x,f.y+41); ctx.closePath();
      ctx.fillStyle = f.cd > 0 ? '#b8cfd9a8' : f.station ? '#a0cff2ba' : '#ffcf82aa';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fffcf0';
      ctx.stroke();
    }
    ctx.restore();
    if (!ambience || vw !== W || vh !== H) {
      vw = W; vh = H;
      ambience = surface(Math.ceil(W/3), Math.ceil(H/3));
      const c = ambience.getContext('2d');
      const light = c.createLinearGradient(ambience.width,0,0,ambience.height);
      light.addColorStop(0,'rgba(255,252,222,.54)');
      light.addColorStop(.46,'rgba(255,255,249,.02)');
      light.addColorStop(1,'rgba(60,118,134,.12)');
      c.fillStyle = light;
      c.fillRect(0,0,ambience.width,ambience.height);
      const mist = c.createLinearGradient(0,0,0,ambience.height*.33);
      mist.addColorStop(0,'rgba(241,253,252,.74)');
      mist.addColorStop(1,'rgba(241,253,252,0)');
      c.fillStyle = mist;
      c.fillRect(0,0,ambience.width,ambience.height);
    }
    ctx.save();
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.drawImage(ambience,0,0,W,H);
    ctx.restore();
  }

  function danger() {
    if (!G.hazards) return;
    ctx.save();
    ctx.translate(tx,ty);
    ctx.scale(zoom,zoom*depth);
    for (const h of G.hazards) {
      if (h.dead || h.done || !(h.r > 0) || h.t >= h.dur) continue;
      const k = clamp(h.t / h.dur,0,1);
      ctx.save();
      ctx.translate(h.x,h.y);
      ctx.beginPath();
      ctx.arc(0,0,h.r,0,TAU);
      ctx.fillStyle = 'rgba(236,34,54,' + (.10 + .13*k) + ')';
      ctx.fill();
      ctx.strokeStyle = '#fff8ee'; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = '#e5233a'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,0,Math.max(1,h.r-7),-Math.PI/2,TAU*(1-k)-Math.PI/2);
      ctx.strokeStyle = '#b71531'; ctx.lineWidth = 4; ctx.stroke();
      ctx.translate(0,-h.r);
      ctx.scale(1,1/depth);
      ctx.beginPath(); ctx.arc(0,0,11+1.5*Math.sin(G.clock*11),0,TAU);
      ctx.fillStyle = '#db1834'; ctx.fill(); ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'white'; ctx.fillText('!',0,1);
      ctx.restore();
    }
    ctx.restore();
  }
  return {stage, active, scaleY, sx, sy, wx, wy, camera, floor, danger, surface,
    quality: 2, get intro() { return intro; }};
})();
window.__muse41 = { version: '4.6.41', active: iso41.active, stage: iso41.stage,
  quality: () => iso41.quality, sx: iso41.sx, sy: iso41.sy, wx: iso41.wx, wy: iso41.wy };

