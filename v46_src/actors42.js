// Upright sprites in a projected world. Sorting never touches the simulation arrays.
(function (view) {
  const depth = view.scaleY(), rows = [], pool = [], blocks = [];
  const sprites = new WeakMap(), frames = new WeakMap(), furniture = new Map();
  const TAU = Math.PI * 2;
  let shade;
  const health = new WeakMap(), spriteRefs = new WeakMap();
  const visibleBars = [];
  const masks = new WeakMap();
  function record(obj, kind, y) {
    const i = rows.length;
    const row = pool[i] || (pool[i] = {});
    row.obj = obj;
    row.kind = kind;
    row.y = y;
    row.hidden = false;
    row.art = null;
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
    const flash = e.flash>0 && (!(e.hitSpark>0) || G.clock-e.struck29<.055);
    let ref = spriteRefs.get(e);
    if (ref && ref.type===e.type && ref.glyph===e.glyph && ref.r===e.r &&
        ref.elite===e.elite && ref.boss===e.boss && ref.flash===flash) return ref.art;
    if (!ref) { ref={}; spriteRefs.set(e,ref); }
    ref.type=e.type; ref.glyph=e.glyph; ref.r=e.r; ref.boss=e.boss; ref.elite=e.elite; ref.flash=flash;
    ref.art = pixelSprite(e,flash);
    return ref.art;
  }
  function pixelSprite(e,flash) {
    const original = enemySprite(e);
    let cached = sprites.get(original);
    if (cached) return cached;
    const n = Math.ceil(original.S*.78);
    const canvas = view.surface(n,n);
    const pen = canvas.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    // Bake a dark edge once, including on pale mint / green variants.
    for (const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]]) pen.drawImage(original.cv,x,y,n,n);
    pen.globalCompositeOperation='source-in';
    pen.fillStyle='#142f40';
    pen.fillRect(0,0,n,n);
    pen.globalCompositeOperation='source-over';
    pen.drawImage(original.cv,0,0,n,n);
    if (flash) {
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
    c.fillStyle = '#e11435'; c.fillRect(0,0,n,n);
    c.globalCompositeOperation = 'destination-out'; c.drawImage(a.canvas,0,0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = .94; c.drawImage(a.canvas,0,0);
    a.outline = image;
    return image;
  }
  function collectBar(row) {
    const e = row.obj;
    if (e.boss && !row.hidden) return;
    const hp = clamp(e.hp/Math.max(1,e.maxHp),0,1);
    if (e.v46HpShow > 0) health.set(e, G.clock + e.v46HpShow + 1.2);
    if (!row.hidden && !e.elite && hp>.30 && !(e.v46ChargeWarn>0) && !(health.get(e)>G.clock)) return;
    row.hp = hp;
    row.barW = Math.max(e.elite ? 38:23, Math.round(e.r*2));
    row.barH = e.elite || hp<=.30 ? 5:3;
    row.barX = e.x;
    row.barY = e.y*depth-e.r-(e.special?23:10);
    visibleBars.push(row);
  }
  // Render after all sprites and weapon effects. No mutations of the damage timers.
  function drawBars() {
    ctx.save();
    ctx.scale(1,1/depth);
    for (const row of visibleBars) {
      const e=row.obj, w=row.barW, h=row.barH;
      const x=row.barX-w/2, y=row.barY;
      if (e.elite || row.hidden) {
        ctx.fillStyle=row.hidden?'#ffedee':'#ffe386';
        ctx.fillRect(x-2.6,y-2.6,w+5.2,h+5.2);
      }
      ctx.fillStyle='#102338';
      ctx.fillRect(x-1.8,y-1.8,w+3.6,h+3.6);
      ctx.fillStyle='#536071';
      ctx.fillRect(x,y,w,h);
      ctx.fillStyle=row.hp<=.30?'#ff4a4e':e.elite?'#ffcc4f':'#59f4bd';
      ctx.fillRect(x,y,Math.max(1,w*row.hp),h);
      if (row.hidden) {
        ctx.fillStyle='#d91d3a';
        ctx.beginPath();
        ctx.moveTo(row.barX-4,y-10); ctx.lineTo(row.barX+4,y-10); ctx.lineTo(row.barX,y-4);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function mob(row,ghost) {
    const e = row.obj, r = e.r, x = e.x, y = e.y*depth;
    const a = row.art, n = a.size;
    const bob = e.freeze > 0 ? 0 : Math.sin(G.clock*7+(e.phase||0))*1.5;
    if (ghost) {
      ctx.drawImage(outline(a),x-n/2,y-n/2+bob,n,n);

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

  }

  function workstation(variant) {
    // Two neighboring workstations share the old 156 x 76 collision area.
    const art=view.surface(452,264), pen=art.getContext('2d');
    art.footX=119; art.footY=94; art.radius=94;
    pen.scale(2,2);
    for(const side of [-1,1]){
      const desk=isoProp41('desk',variant);
      pen.drawImage(desk,art.footX+side*43-desk.footX*.92,art.footY+side*5-desk.footY*.92,
        desk.width*.46,desk.height*.46);
    }
    return art;
  }
  function furnitureRow(o) {
    const row = record(o,1,o.y+o.h*.5);
    blocks.push(row);
    const seed = Math.abs(o.x*7+o.y*13);
    const kind = o.w>o.h*1.3 ? (seed%3 ? 'desk':'sofa') :
      o.h>o.w*1.3 ? (seed%3 ? 'cabinet':'cooler') : 'plant';
    const variant = (seed >> 2)&1, key = kind+variant;
    if (!furniture.has(key)) furniture.set(key,kind==='desk'?workstation(variant):isoProp41(kind,variant));
    const art = row.art = furniture.get(key);
    const tall = kind==='plant'||kind==='cabinet'||kind==='cooler';
    row.scale = Math.min(tall?1.02:1.28,o.w/(2*art.radius+3));
    row.heightScale = row.scale*(tall?.81:.96);
    row.foot = o.y*depth+Math.max(0,o.h*depth*.5-art.radius*row.scale*(kind==='desk'?.24:.48));
    row.left = o.x-art.footX*row.scale;
    row.top = row.foot-art.footY*row.heightScale;
    row.width = art.width*row.scale/2;
    row.height = art.height*row.heightScale/2;
    // Coarse alpha mask sampled once per sprite. Shadows and transparent corners don't occlude.
    if (!masks.has(art)) {
      const mini = view.surface(16,12), pen = mini.getContext('2d');
      pen.drawImage(art,0,0,16,12);
      masks.set(art,pen.getImageData(0,0,16,12).data);
    }
    row.mask = masks.get(art);
    iso42.carpet(o,kind,variant);
  }
  function covers(b,x,y,w,h) {
    const left = Math.max(0,Math.floor((x-w-b.left)*16/b.width));
    const right = Math.min(15,Math.floor((x+w-b.left)*16/b.width));
    const top = Math.max(0,Math.floor((y-h-b.top)*12/b.height));
    const bottom = Math.min(11,Math.floor((y+h-b.top)*12/b.height));
    for (let j=top;j<=bottom;j++) {
      for (let i=left;i<=right;i++) if (b.mask[4*(j*16+i)+3]>102) return true;
    }
    return false;
  }
  function block(row) {
    ctx.save();
    if (row.hidden) ctx.globalAlpha=.23;
    ctx.drawImage(row.art,row.left,row.top,row.width,row.height);
    ctx.restore();
  }
  function actorOrder(a,b) { return a.y-b.y || a.kind-b.kind; }
  function actors(left,right,top,bottom) {
    const m = world21(), p = G.player;
    rows.length = blocks.length = visibleBars.length = 0;
    iso42.hiddenCount = 0;
    const px = p.x+renderPose1.dx, py = p.y+renderPose1.dy;
    for (let i=Math.floor((left+352)/704); i<=Math.floor((right+352)/704); i++) {
      for (let j=Math.floor((top+352)/704); j<=Math.floor((bottom+352)/704); j++) {
        for (const o of sector28(m,i,j).items) {
          if (o.x+o.w/2<left || o.x-o.w/2>right || o.y+o.h/2<top || o.y-o.h/2>bottom || !active21(m,o)) continue;
          furnitureRow(o);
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
      if (view.quality>0 && (isPlayer || e.boss || e.elite || !dense)) {
        const lift = isPlayer ? (p.moving ? Math.abs(Math.sin((p.walkT||0)*40))*.18 : 0) + (p.hurtT>0?.2:0) : (e.hitSpark>0?.25:0);
        shadow(x,row.y*depth,(isPlayer ? Math.max(17,p.r*1.32) : e.r*1.12)*(1-lift));
      }
      for (const b of blocks) {
        if (row.y>b.y || x+e.r<b.left || x-e.r>b.left+b.width || y*depth+e.r+5 < b.top) continue;
        if (!covers(b,x,y*depth-(isPlayer?15:0),isPlayer?22:e.r,isPlayer?32:e.r)) continue;
        row.hidden = b.hidden = true;
      }
      if (!isPlayer) {
        if (row.hidden) iso42.hiddenCount++;
        collectBar(row);
      }
    }
    rows.sort(actorOrder);
    ctx.imageSmoothingEnabled = false;
    for (const row of rows) {
      if (row.kind === 1) block(row);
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
  Object.assign(view,{actors,reset,frame,drawBars,visibleBars});
})(iso41);


