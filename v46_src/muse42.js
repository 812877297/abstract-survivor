// Normal-shift display preferences and effects. State belongs to this page only.
const iso42 = (() => {
  const depth = iso41.scaleY();
  const rugs = new Map();
  const slots = [], groups = [], occupied = [];
  const state = {version:'4.6.42', showFps:false, fps:0, hiddenCount:0};
  let frames = 0, start = 0, last = 0;
  function meter(ts) {
    if (!state.showFps || MODE!=='playing' || !iso41.active()) {
      start = frames = last = 0;
      return;
    }
    if (!start || ts-last>1000) { start=ts; frames=0; }
    else frames++;
    if (ts-start>=500) {
      state.fps=Math.round(frames*1000/(ts-start));
      start=ts; frames=0;
    }
    last=ts;
    ctx.save();
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.fillStyle='#112c40dc';
    rr(9,H-30,62,21,8); ctx.fill();
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='#c5ffde'; ctx.font='bold 11px monospace';
    ctx.fillText((state.fps||'–')+' FPS',40,H-19);
    ctx.restore();
  }

  // Subtle textile hatching, soft edges and an inset stripe under each workplace.
  function carpet(o,kind,variant) {
    const lounge = kind==='sofa';
    const key = lounge ? 2 : variant;
    if (!rugs.has(key)) {
      const tile = iso41.surface(256,168);
      const pen = tile.getContext('2d');
      const color = ['#72b2aa','#769fba','#e7a269'][key];
      pen.fillStyle = color+'43';
      pen.beginPath(); pen.roundRect(4,4,248,160,27); pen.fill();
      pen.clip();
      pen.strokeStyle='#ffffff33';
      pen.lineWidth=2;
      for(let i=-160;i<270;i+=20){
        pen.beginPath(); pen.moveTo(i,0); pen.lineTo(i+160,168); pen.stroke();
      }
      pen.fillStyle = color+'85';
      pen.fillRect(0,140,256,5); pen.fillRect(0,150,256,2);
      const shade = pen.createRadialGradient(118,127,4,118,127,69);
      shade.addColorStop(0,'#163e553a'); shade.addColorStop(1,'#24495800');
      pen.fillStyle=shade; pen.fillRect(0,0,256,168);
      rugs.set(key,tile);
    }
    ctx.drawImage(rugs.get(key),o.x-o.w/2-3,o.y-o.h/2-3,o.w+6,o.h+6);
  }

  // Facilities are already drawn behind the sprites. Fade their face and icon when close.
  function overlap(o) {
    if (Math.abs(G.player.x-o.x)<43 && Math.abs(G.player.y-o.y)<61) return true;
    for (const e of G.enemies) {
      if (!e.dead && Math.abs(e.x-o.x)<e.r+26 && Math.abs(e.y-o.y)<e.r+32) return true;
    }
    return false;
  }
  function nearWarning(x,y,w) {
    for (const h of G.hazards) {
      if (h.dead || h.done || h.t>=h.dur) continue;
      if (Math.abs(Math.hypot(x-h.x,y/depth-h.y)-h.r)<w*.5+14) return true;
    }
    return false;
  }
  function free(x,y,w) {
    if (Math.abs(x-G.player.x)<w*.5+25 && Math.abs(y-G.player.y*depth+16)<46) return false;
    if (nearWarning(x,y,w)) return false;
    for(const row of iso41.visibleBars) {
      if(Math.abs(row.barX-x)<(row.barW+w)/2 && Math.abs(row.barY-y)<15) return false;
    }
    for(const item of occupied) {
      if(Math.abs(item.x-x)<(item.w+w)*.5+3 && Math.abs(item.y-y)<19) return false;
    }
    return true;
  }
  function layoutText(t) {
    const damage = !!t.bucket || /^\d+$/.test(t.text);
    const weak = damage && t.text.startsWith('弱点');
    const value = damage ? Math.round(t.bucket?.sum ?? Number(t.text)) : 0;
    const y = t.y*depth;
    for (const slot of groups) {
      if(slot.damage!==damage || Math.abs(slot.x-t.x)>34 || Math.abs(slot.y-y)>27) continue;
      if(damage) {
        slot.value+=value;
        slot.weak ||= weak;
        slot.bold ||= t.bold;
      }
      return;
    }
    const i=groups.length, slot=slots[i] || (slots[i]={});
    slot.x=t.x; slot.y=y; slot.damage=damage; slot.value=value; slot.weak=weak;
    slot.bold=t.bold; slot.text=t.text; slot.color=t.color;
    slot.fade=clamp(t.life/(t.max*.4),0,1);
    groups.push(slot);
  }
  function floats() {
    groups.length=occupied.length=0;
    for(let i=G.texts.length-1;i>=0;i--){
      const t=G.texts[i];
      if(iso41.sx(t.x)<-70 || iso41.sx(t.x)>W+70 || iso41.sy(t.y)<-40 || iso41.sy(t.y)>H+60) continue;
      layoutText(t);
    }
    ctx.save(); ctx.scale(1,1/depth);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    for(let pass=0;pass<2;pass++){
      const damage=pass===1;
      let budget=damage ? (iso41.quality?12:6) : 4;
      for(const item of groups){
        if(!budget) break;
        if(item.damage!==damage) continue;
        const text=damage ? (item.weak?'弱点 ':'')+item.value : item.text;
        const large = item.bold || item.weak;
        ctx.font='900 '+(damage?(large?18:14):13)+'px '+FONT;
        const w=Math.min(146,ctx.measureText(text).width+9);
        const baseY=item.y-(damage?0:23);
        for(let n=0;n<5;n++){
          const x=item.x+(n===0?0:(n%2?1:-1)*(n<3?17:33));
          const y=baseY-Math.ceil(n/2)*19;
          if(!free(x,y,w)) continue;
          item.x=x; item.y=y; item.w=w;
          occupied.push(item);
          ctx.globalAlpha=item.fade;
          ctx.strokeStyle=damage?'#172336':'#fffdf3';
          ctx.fillStyle=damage?(large?'#ffdc74':'#ffffff'):(item.color||'#32405b');
          ctx.lineWidth=damage?3.5:3;
          ctx.strokeText(text,x,y,146); ctx.fillText(text,x,y,146);
          budget--;
          break;
        }
      }
    }
    ctx.restore();
    iso41.drawBars();
  }
  return Object.assign(state,{meter,carpet,overlap,floats});
})();
window.__muse42=iso42;

