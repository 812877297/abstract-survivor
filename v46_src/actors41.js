// Upright sprites in a projected world. Sorting never touches the simulation arrays.
(function (view) {
  const depth = view.scaleY(), rows = [], pool = [], blocks = [];
  const sprites = new WeakMap(), frames = new WeakMap(), furniture = new Map();
  const TAU = Math.PI * 2;
  let shade;
  function record(obj, kind, y) {
    const i = rows.length;
    const row = pool[i] || (pool[i] = {});
    row.obj = obj;
    row.kind = kind;
    row.y = y;
    row.hidden = false;
    rows.push(row);
    return row;
  }
  function reset() {
    rows.length = pool.length = blocks.length = 0;
    if (view.cleanup) view.cleanup();
  }
  function shadow(x,y,size) {
    if (!shade) {
      shade = view.surface(80,32);
      const pen = shade.getContext('2d');
      pen.scale(1,.4);
      const blur = pen.createRadialGradient(45,36,4,40,40,40);
      blur.addColorStop(0,'rgba(30,68,80,.39)');
      blur.addColorStop(.55,'rgba(30,68,80,.23)');
      blur.addColorStop(1,'rgba(30,68,80,0)');
      pen.fillStyle = blur;
      pen.fillRect(0,0,80,80);
    }
    ctx.drawImage(shade,x-size*1.6,y-size*.34,size*2.55,size*1.02);
  }
  function frame(image,index,x,y,size) {
    let atlas = frames.get(image);
    if (!atlas) {
      atlas = view.surface(image.naturalWidth/256*58,58);
      const pen = atlas.getContext('2d');
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(image,0,0,atlas.width,58);
      frames.set(image,atlas);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlas,index*58,0,58,58,x,y,size,size);
  }
  function sprite(e) {
    const original = enemySprite(e);
    let cached = sprites.get(original);
    if (cached) return cached;
    const n = Math.ceil(original.S*.78);
    const canvas = view.surface(n,n);
    const pen = canvas.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(original.cv,0,0,n,n);
    if (e.flash > 0) {
      pen.globalCompositeOperation = 'source-atop';
      pen.fillStyle = '#ffffffab'; pen.fillRect(0,0,n,n);
    }
    cached = {canvas, size: original.S*(e.boss||e.elite ? .9 : 1)};
    sprites.set(original,cached);
    return cached;
  }
  function outline(a) {
    if (a.outline) return a.outline;
    const n = a.canvas.width;
    const image = view.surface(n,n);
    const c = image.getContext('2d');
    for (const [x,y] of [[-2,0],[2,0],[0,-2],[0,2]]) c.drawImage(a.canvas,x,y);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#153047'; c.fillRect(0,0,n,n);
    c.globalCompositeOperation = 'destination-out'; c.drawImage(a.canvas,0,0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = .65; c.drawImage(a.canvas,0,0);
    a.outline = image;
    return image;
  }
  function bar(e,x,y) {
    const w = Math.max(20,e.r*2);
    ctx.fillStyle = '#193246'; ctx.fillRect(x-w/2-1,y-1,w+2,5);
    ctx.fillStyle = e.elite ? '#ffd569' : '#46e3b4';
    ctx.fillRect(x-w/2,y,w*clamp(e.hp/Math.max(1,e.maxHp),0,1),3);
  }
  function mob(row,ghost) {
    const e = row.obj, r = e.r, x = e.x, y = e.y*depth;
    const a = row.art, n = a.size;
    const bob = e.freeze > 0 ? 0 : Math.sin(G.clock*7+(e.phase||0))*1.5;
    if (ghost) {
      ctx.drawImage(outline(a),x-n/2,y-n/2+bob,n,n);
      bar(e,x,y-r-9);
      return;
    }
    if (e.boss || e.elite || e.special || e.hitSpark>0 || e.spawn<1) {
      ctx.save();
      if (e.boss) bossAura29({...e,y});
      if (e.elite || e.special) {
        ctx.strokeStyle = e.special ? '#e29329' : '#d93557'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x,y+r*.8,r*1.28,r*.52,0,0,TAU); ctx.stroke();
      }
      ctx.translate(x,y+bob);
      if (e.hitSpark>0) recoil29(e);
      const scale = e.spawn<1 ? .5+.5*e.spawn : 1;
      ctx.scale(scale,scale);
      ctx.drawImage(a.canvas,-n/2,-n/2,n,n);
      if (e.special) {
        ctx.fillStyle = '#ffd142'; ctx.strokeStyle = '#482636'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-8,-r-5); ctx.lineTo(-11,-r-16); ctx.lineTo(-4,-r-11);
        ctx.lineTo(0,-r-19); ctx.lineTo(4,-r-11); ctx.lineTo(11,-r-16); ctx.lineTo(8,-r-5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.drawImage(a.canvas,x-n/2,y-n/2+bob,n,n);
    }
    if (!e.boss && (e.elite || e.v46HpShow>0 || e.v46ChargeWarn>0)) bar(e,x,y-r-10);
  }

  function furnitureRow(o,m) {
    const row = record(o,1,o.y+o.h*.5);
    blocks.push(row);
    if (view.stage < 3) return;
    const seed = Math.abs(o.x*7+o.y*13);
    const kind = o.w>o.h*1.3 ? (seed%3 ? 'desk':'sofa') :
      o.h>o.w*1.3 ? (seed%3 ? 'cabinet':'cooler') : 'plant';
    const variant = (seed >> 2)&1, key = kind+variant;
    if (!furniture.has(key)) furniture.set(key,isoProp41(kind,variant));
    row.art = furniture.get(key);
    row.scale = Math.min(1.32, o.w/(2*row.art.radius+3));
    row.foot = o.y*depth+Math.max(0,o.h*depth*.5-row.art.radius*row.scale*.48);
  }
  function block(row,m) {
    const o = row.obj;
    ctx.save();
    if (row.hidden) ctx.globalAlpha = .48;
    if (view.stage < 3) {
      ctx.scale(1,depth);
      prop21(m,o);
    } else {
      const a = row.art, s = row.scale;
      ctx.drawImage(a,o.x-a.footX*s,row.foot-a.footY*s,a.width*s/2,a.height*s/2);
    }
    ctx.restore();
  }
  function actorOrder(a,b) { return a.y-b.y || a.kind-b.kind; }
  function actors(left,right,top,bottom) {
    const m = world21(), p = G.player;
    rows.length = blocks.length = 0;
    const px = p.x+renderPose1.dx, py = p.y+renderPose1.dy;
    for (let i=Math.floor((left+352)/704); i<=Math.floor((right+352)/704); i++) {
      for (let j=Math.floor((top+352)/704); j<=Math.floor((bottom+352)/704); j++) {
        for (const o of sector28(m,i,j).items) {
          if (o.x+o.w/2<left || o.x-o.w/2>right || o.y+o.h/2<top || o.y-o.h/2>bottom || !active21(m,o)) continue;
          furnitureRow(o,m);
          if (view.stage >= 3) {
            // Exact original obstacle footprint, including the free space around the drawing.
            ctx.fillStyle = '#759e9970'; ctx.strokeStyle = '#5b8b89'; ctx.lineWidth = 1.4;
            rr(o.x-o.w/2,o.y-o.h/2,o.w,o.h,8); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fff7d8'; ctx.lineWidth = 2;
            rr(o.x-o.w/2+3,o.y-o.h/2+3,o.w-6,o.h-6,6); ctx.stroke();
          }
        }
      }
    }
    const hero = record(p,2,py+17/depth);
    const dense = G.enemies.length >= 160;
    for (const e of G.enemies) {
      if (e.dead || e.x<left+60-e.r || e.x>right-60+e.r || e.y<top+60-e.r || e.y>bottom-60+e.r) continue;
      const row = record(e,0,e.y+e.r/depth);
      row.art = sprite(e);
    }
    if (MODE==='playing' || MODE==='paused') {
      v46DrawSlipperTrails();
      v46DrawWorldOverlay();
    }
    ctx.save();
    ctx.scale(1,1/depth);
    for (const row of rows) {
      if (row.kind === 1) continue;
      const e = row.obj, isPlayer = row === hero;
      const x = isPlayer ? px : e.x, y = isPlayer ? py : e.y;
      if (isPlayer || e.boss || e.elite || (!dense && view.quality>0)) {
        const lift = isPlayer ? (p.moving ? Math.abs(Math.sin((p.walkT||0)*40))*.18 : 0) + (p.hurtT>0?.2:0) : (e.hitSpark>0?.25:0);
        shadow(x,row.y*depth,(isPlayer?20:e.r)*(1-lift));
      }
      for (const b of blocks) {
        const o = b.obj;
        if (row.y>b.y || Math.abs(x-o.x)>o.w*.5+e.r || y+e.r < o.y-o.h/2-56) continue;
        row.hidden = true;
        if (isPlayer || e.boss) b.hidden = true;
      }
    }
    rows.sort(actorOrder);
    ctx.imageSmoothingEnabled = false;
    for (const row of rows) {
      if (row.kind === 1) block(row,m);
      else if (row.kind === 0) mob(row,false);
      else {
        ctx.save();
        ctx.translate(0,py*(depth-1)+(p.moving?0:Math.sin(G.clock*3.2)*1.25));
        view.drawingHero = true;
        try { drawPlayer(); } finally { view.drawingHero=false; ctx.restore(); }
      }
    }
    for (const row of rows) if (row.kind===0 && row.hidden) mob(row,true);
    ctx.restore();
  }
  Object.assign(view,{actors,reset,frame});
})(iso41);
