(function(view){
  const lights = new Map(), sparks = [];
  let cursor = 0;
  function light(color) {
    if (lights.has(color)) return lights.get(color);
    const image = view.surface(48,48), c = image.getContext('2d');
    const g = c.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,color); g.addColorStop(1,'transparent');
    c.fillStyle=g; c.fillRect(0,0,48,48);
    lights.set(color,image);
    return image;
  }
  function burstAt(g) {
    const count = view.quality*3;
    for (let j=0; j<count; j++) {
      cursor = (cursor+1)%120;
      const s = sparks[cursor] || (sparks[cursor]={});
      const a = j*2.4+g.x;
      s.x=g.x; s.y=g.y; s.time=G.clock;
      s.vx=Math.cos(a)*(52+11*j); s.vy=Math.sin(a)*80-58;
    }
  }
  const seen = new WeakSet();
  function gems(left,right,top,bottom) {
    ctx.save();
    for (const g of G.gems) {
      if(g.dead || g.x<left || g.x>right || g.y<top || g.y>bottom) continue;
      if(!seen.has(g)){
        seen.add(g);
        if((g.t||0)<.09) burstAt(g);
      }
      const r = g.r || 5, t = g.t||0, x=g.x;
      const y = g.y - (t<.32 ? Math.sin(t*9.82)*14 : 0);
      const col = gemColorForXp(g.xp);
      if (view.quality && G.gems.length<180) {
        const pulse = r*(2.7+.45*Math.sin(G.clock*5+x));
        ctx.drawImage(light(col),x-pulse,y-pulse,pulse*2,pulse*2);
      }
      ctx.fillStyle = col; ctx.strokeStyle='#184759'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(x,y-r*1.25); ctx.lineTo(x+r,y); ctx.lineTo(x,y+r*1.25);
      ctx.lineTo(x-r,y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#fcffef'; ctx.fillRect(x-2,y-r*.55,2.6,3);
    }
    for (const s of sparks) {
      if (!s) continue;
      const age = G.clock-s.time;
      if (age<0 || age>.38) continue;
      ctx.globalAlpha = 1-age/.38;
      ctx.fillStyle = s.vx>0?'#f6a337':'#197f87';
      ctx.fillRect(s.x+age*s.vx,s.y+age*s.vy+age*age*255,4,4);
    }
    ctx.restore();
  }
  function beams(){
    ctx.save();
    for (const c of G.chests) {
      const grad=ctx.createLinearGradient(c.x,c.y-115,c.x,c.y);
      grad.addColorStop(0,'rgba(255,247,190,0)'); grad.addColorStop(1,'#ffc63aaf');
      ctx.fillStyle=grad; ctx.fillRect(c.x-16,c.y-115,32,115);
      ctx.fillStyle='#fffde0';
      for (let i=0;i<5*view.quality;i++) {
        const x=c.x+Math.sin(i*32)*19, y=c.y-((G.clock*43+i*17)%87)-12;
        ctx.fillRect(x-3,y,7,1.7); ctx.fillRect(x,y-4,1.5,10);
      }
    }
    ctx.restore();
  }
  function trail(p) {
    if (!view.quality || !Number.isFinite(p.vx+p.vy)) return;
    ctx.save();
    ctx.strokeStyle='#ffc466'; ctx.lineCap='round'; ctx.globalAlpha=.23; ctx.lineWidth=8;
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x-p.vx*.065,p.y-p.vy*.065); ctx.stroke();
    ctx.strokeStyle='#ffffdb'; ctx.lineWidth=2; ctx.globalAlpha=.8; ctx.stroke();
    ctx.restore();
  }
  function eventGlow(event) {
    const z=event.zone;
    ctx.save();
    ctx.strokeStyle=event.def?.id==='koi_wish'?'#ffb126':'#16c3a6';
    ctx.globalAlpha=.22+.12*Math.sin(G.clock*4);
    ctx.lineWidth=19;
    ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,Math.PI*2); ctx.stroke(); ctx.restore();
  }
  function impact() {
    if (!view.intro || !G.boss) return;
    ctx.save(); ctx.translate(G.boss.x,G.boss.y);
    ctx.strokeStyle='#dc203b'; ctx.globalAlpha=view.intro; ctx.lineWidth=4;
    ctx.beginPath(); ctx.arc(0,0,G.boss.r+30,0,Math.PI*2); ctx.stroke();
    ctx.lineWidth=2.5;
    for(let i=0;i<11;i++){
      ctx.rotate(.571); const r=G.boss.r+26;
      ctx.beginPath(); ctx.moveTo(r,0); ctx.lineTo(r+15,-9); ctx.lineTo(r+20,-3);
      ctx.lineTo(r+30+16*Math.cos(i*4),-12); ctx.stroke();
    }
    ctx.restore();
  }
  Object.assign(view,{gems,beams,trail,eventGlow,impact,cleanup(){sparks.length=0;}});
})(iso41);
