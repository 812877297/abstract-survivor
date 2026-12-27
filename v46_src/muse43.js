// The keyboard unlock requires a single run, not the sum of previous runs.
const goals43 = (() => {
  const scope = () => v42SaveKey() + '_goal43';
  const owners = new WeakMap();
  const cache = new Map();
  function start(g) { owners.set(g,scope()); }
  function readRun() {
    if (!G?.player || G.v45 || owners.get(G)!==scope()) return null;
    const w = G.player.weapons.find(item => item.id==='keyboard');
    return {
      keyboard: w ? Math.max(0,Math.floor(Number(w.lvl)||0)) : 0,
      combo: Math.floor(G.maxCombo||0), time: Math.floor(G.t||0)
    };
  }
  function current() {
    if (MODE!=='menu') {
      const run=readRun();
      if (run) return run;
    }
    const key=scope();
    if (!cache.has(key)) {
      try { cache.set(key,JSON.parse(localStorage.getItem(key)) || {}); }
      catch { cache.set(key,{}); }
    }
    return cache.get(key);
  }
  function settle() {
    const run=readRun();
    if (!run) return;
    const key=scope();
    cache.set(key,run);
    try { localStorage.setItem(key,JSON.stringify(run)); } catch {}
  }
  function keyboard() {
    const need=WEAPONS.keyboard.maxLvl;
    const cur=clamp(Number(current().keyboard)||0,0,need);
    return {text:'武器「键盘侠附体」升到 Lv'+need+' · 解锁角色「键盘战神」',cur,need,ratio:cur/need,page:'prep'};
  }
  return {start,current,settle,keyboard};
})();

// Reserve complete badges, including the direction indicator, before placing nearby captions.
function edgeLabels43(model, occupied) {
  const rects=model.arrowRects=[];
  const portrait=W<640;
  const top=portrait?194:172, bottom=H-(portrait?204:182);
  const left=46, right=W-46;
  if(bottom<top || right<=left) return;
  const width=78, height=32;
  const cx=W/2, cy=(top+bottom)*.5;
  for (const target of model.arrows) {
    const dx=target.sx-W/2, dy=target.sy-H/2;
    const factor=Math.min((right-cx)/Math.max(.01,Math.abs(dx)),(bottom-cy)/Math.max(.01,Math.abs(dy)));
    const idealX=cx+dx*factor, idealY=cy+dy*factor;
    let best=Infinity, x=0,y=0;
    function consider(px,py) {
      const cost=(px-idealX)**2+(py-idealY)**2;
      if(cost>=best) return;
      for(const r of occupied) {
        if(!r) continue;
        if(px+56>r.x-5 && px-46<r.x+r.w+5 && py+78>r.y-4 && py-34<r.y+r.h+4) return;
      }
      x=px; y=py; best=cost;
    }
    consider(idealX,idealY);
    if(best>0) {
      for(let py=top;py<=bottom;py+=12) {consider(left,py);consider(right,py);}
      for(let px=left;px<=right;px+=16) {consider(px,top);consider(px,bottom);}
    }
    if(!Number.isFinite(best)) continue;
    const dist=Math.max(1,Math.round(target.dist/10)), label=dist+'m';
    const color=target.color||'#9cefe5', angle=Math.atan2(target.sy-y,target.sx-x);
    const glyph=target.kind==='boss'?'王':target.glyph;
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#112337f5';ctx.strokeStyle=color;ctx.lineWidth=1.6;
    rr(-width/2,-height/2,width,height,14);ctx.fill();ctx.stroke();
    ctx.save();ctx.translate(-26,0);ctx.rotate(angle);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,5);
    ctx.lineTo(-3,0);ctx.lineTo(-5,-5);ctx.closePath();ctx.fill();ctx.restore();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.font='900 13px '+FONT;ctx.fillText(glyph,-10,1,14);
    ctx.fillStyle='#fff';ctx.font='800 11px '+FONT;ctx.fillText(label,16,1,32);
    ctx.restore();
    const box={x:x-width/2-1,y:y-height/2-1,w:width+2,h:height+2};
    occupied.push(box);
    rects.push({kind:target.kind,glyph,name:target.name,dist,x,y,r:17,lx:x+16,ly:y,label,box});
  }
}

// Tight close-contact shading. Never project the rectangular obstacle bounds.
function contact43(o,kind) {
  if(!iso41.quality) return;
  const wide=kind==='desk'||kind==='sofa';
  const dx=wide?o.w*.50:Math.min(42,o.w*.44);
  const dy=wide?o.h*.36:Math.min(25,o.h*.24);
  ctx.save();
  ctx.translate(o.x-4,o.y+o.h*.5-dy*.84);
  ctx.scale(dx,dy);
  ctx.drawImage(contact43.image ||= makeShade43(),-1,-1,2,2);
  ctx.restore();
}
function makeShade43(){
  const image=iso41.surface(96,96), pen=image.getContext('2d');
  const g=pen.createRadialGradient(48,48,2,48,48,47);
  g.addColorStop(0,'#1a4e5360'); g.addColorStop(.55,'#2856612c'); g.addColorStop(1,'#28566100');
  pen.fillStyle=g;pen.fillRect(0,0,96,96);
  return image;
}
window.__muse43={version:'4.6.43', captions:()=>sceneLabels42.rects.slice()};
