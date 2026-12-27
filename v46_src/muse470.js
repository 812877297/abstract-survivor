/* v4.7.0 • Main office paint and UI. No gameplay state is written here. */
const studio470 = (() => {
  const TAU = Math.PI*2;
  const palette = [
    ['#afcfc8','#d5eee1','#d3ebdf','#d9efe3','#fff8e7','#fbf6e8','#fff9ec','#9ed9c8','#478f89','#fffef5'],
    ['#d7b598','#ffe3b7','#fbdcb7','#ffeacb','#fff6dc','#fff2d4','#fff0cd','#f4c78e','#bb8256','#fffbea'],
    ['#263457','#324367','#354869','#30405d','#43537a','#405076','#3d517a','#346377','#66cbc8','#9affeb']
  ];
  const zones = [
    ['工位','#4cd6ba'],['会议','#879bff'],['茶水','#f2a576'],
    ['洗手','#55c8ff'],['老板','#d79ece'],['电梯','#b9db77']
  ];
  const roomIds={meeting:1,rest:3,director:4,lift:5};
  const stationIds={desk:0,printer:0,computer:0,cabinet:4,elevator:5,water:2,coffee:2,vending:2};
  let afternoon=0, night=0;
  const floors=[], rugs=new Map(), desks=[];
  let ceremony=null;
  function workgroup(o,radar){
    if(!radar) desks.push(o);
    zone(o,0,o.w*1.56,o.h*2.1,radar);
  }
  function partition(pen){
    // Painted into the workstation sprite, including its occlusion mask.
    pen.save();pen.translate(119,76);
    pen.transform(1,.38,0,1,0,0);
    pen.fillStyle='#25495a';pen.fillRect(-4,-18,8,40);
    pen.fillStyle='#518b93';pen.fillRect(-3,-17,5,38);
    pen.fillStyle='#bae7d8';pen.fillRect(-3,-17,5,3);
    pen.restore();
  }
  function smooth(t){
    const v=clamp(t,0,1);
    return v*v*(3-2*v);
  }
  function update(){
    desks.length=0;
    ceremony=null;
    const stages=V46_CLASSIC.stages;
    afternoon=smooth((G.t-stages[2].start)/6);
    night=smooth((G.t-stages[4].start)/7);
    if(G.boss?.v46Classic && G.t>=V46_CLASSIC.bossStart) night=1;
  }
  function decorate(c,phase){
    c.save();
    // Feathered pools of ceiling light and oblique slats of sunshine, baked into each sector.
    const ambient=c.createRadialGradient(365,330,38,365,330,320);
    ambient.addColorStop(0,['#fffde960','#ffbf6266','#5375ca59'][phase]);
    ambient.addColorStop(1,'#fff0');
    c.fillStyle=ambient; c.fillRect(0,0,704,704);
    c.translate(360,330); c.transform(1,0,-.59,1,0,0);
    if(phase!==2){
      const beam=c.createLinearGradient(0,-295,0,265);
      beam.addColorStop(0,'#ffffec00');beam.addColorStop(.37,phase?'#ffffd7af':'#fffff667');
      beam.addColorStop(1,'#fff8de00');
      c.fillStyle=beam;
      for(let i=-2;i<3;i++) c.fillRect(i*86-37,-295,74,555);
      c.fillStyle=phase?'#9d603213':'#508a8010';c.fillRect(-202,63,400,11);
    } else {
      c.lineWidth=1.25;
      for(let i=-2;i<=2;i++){
        const x=i*95;
        const light=c.createLinearGradient(x,-240,x,220);
        light.addColorStop(0,'#69f8ff00');light.addColorStop(.52,i%2?'#a9a8ff48':'#5cead345');
        light.addColorStop(1,'#69f8ff00');
        c.fillStyle=light; c.fillRect(x,-240,3,460);
      }
    }
    c.restore();
  }
  function tile(key,paint,x,y){
    const from=night>0?1:0, blend=night>0?night:afternoon;
    function layer(index){
      if(floors[index]?.key!==key) floors[index]={key,bitmap:paint(key,index)};
      ctx.drawImage(floors[index].bitmap,x,y,704.5,704.5);
    }
    if(blend<1) layer(from);
    if(blend>0){
      ctx.globalAlpha=blend; layer(from+1); ctx.globalAlpha=1;
    }
  }
  function mat(id){
    if(rugs.has(id)) return rugs.get(id);
    const img=iso41.surface(384,228), c=img.getContext('2d');
    const color=zones[id][1];
    c.translate(192,114);
    c.beginPath();c.moveTo(-182,0);c.lineTo(0,-109);c.lineTo(182,0);c.lineTo(0,109);c.closePath();
    c.clip();
    c.fillStyle=color;c.fillRect(-192,-114,384,228);
    c.fillStyle='#0e374340';c.fillRect(-192,-114,384,228);
    c.strokeStyle='#ffffff28'; c.lineWidth=1.5;
    for(let i=-300;i<=300;i+=11){
      c.beginPath(); c.moveTo(i,-116); c.lineTo(i+160,116); c.stroke();
    }
    for(const radius of [175,164]){
      c.beginPath(); c.moveTo(-radius,0); c.lineTo(0,-radius*.595);
      c.lineTo(radius,0);c.lineTo(0,radius*.595);c.closePath();
      c.lineWidth=radius===175?4:2; c.strokeStyle='#fffef1c4'; c.stroke();
    }
    c.fillStyle='#f7ffebbb';
    for(let i=-1;i<=1;i++){
      c.save(); c.translate(i*17,78-Math.abs(i)*6);c.rotate(.7854);c.fillRect(-4,-4,8,8);c.restore();
    }
    rugs.set(id,img);
    return img;
  }
  function zone(o,id,w,h,radar){
    if(id===undefined) return;
    if(radar){
      const x=(o.x-radar.player.wx)*radar.k, y=(o.y-radar.player.wy)*radar.ky;
      const dx=Math.max(4,w*radar.k*.55), dy=Math.max(3,h*radar.ky*.55);
      ctx.fillStyle=zones[id][1];ctx.beginPath();ctx.moveTo(x-dx,y);ctx.lineTo(x,y-dy);
      ctx.lineTo(x+dx,y);ctx.lineTo(x,y+dy);ctx.closePath();ctx.fill();
    } else {
      if(iso41.sx(o.x)<-w || iso41.sx(o.x)>W+w || iso41.sy(o.y)<-h || iso41.sy(o.y)>H+h) return;
      ctx.globalAlpha=.56+.14*night;
      ctx.drawImage(mat(id),o.x-w/2,o.y-h/2,w,h);
      ctx.globalAlpha=1;
    }
  }
  function districts(radar){
    if(radar) for(const o of desks) workgroup(o,radar);
    for(const f of G.facilities || []) zone(f,stationIds[f.id],170,144,radar);
    const room=G.office?.room;
    if(room) zone(room,roomIds[room.id],3*room.r,2.32*room.r,radar);
  }
  function legend(lg){
    frost41(lg.x,lg.y,lg.w,lg.h,10);
    ctx.textAlign='left'; ctx.textBaseline='middle';
    const cell=(lg.w-6)*.5;
    for(let i=0;i<10;i++){
      const x=lg.x+6+i%2*cell,y=lg.y+10+Math.floor(i/2)*15+(i>=4?3:0);
      const zone=i>=4?zones[i-4]:null, item=lg.items[i];
      const col=zone?zone[1]:item.color;
      ctx.fillStyle=col;
      if(zone){
        ctx.save();ctx.translate(x+4,y);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore();
      }else{
        ctx.font='900 10px '+FONT;ctx.fillText(item.mark,x,y,10);
      }
      ctx.fillStyle='#fbfcff';ctx.font='800 11px '+FONT;
      ctx.fillText(zone?zone[0]:item.kind==='boss'?'BOSS':item.label,x+12,y+.5,cell-16);
    }
    ctx.fillStyle='#ffffff47';ctx.fillRect(lg.x+7,lg.y+32,lg.w-14,1);
  }
  function glass(x,y,w,h,r){
    if(!iso41.active()) return;
    ctx.save(); rr(x+.6,y+.6,w-1.2,h-1.2,r);
    const warmth=afternoon-night;
    ctx.fillStyle='rgba('+Math.round(96*warmth+25*night)+','+Math.round(89-42*warmth-64*night)+','+Math.round(91-62*warmth-18*night)+','+(.08+.06*warmth+.15*night)+')';
    ctx.fill();ctx.lineWidth=1;
    ctx.strokeStyle='rgba('+Math.round(132+123*warmth)+',223,'+Math.round(255-108*warmth)+','+(.18+.29*warmth+night*.54)+')';ctx.stroke();
    ctx.restore();
  }
  const styles={
    slipper:'走位',coffee:'走位',spd:'走位',heal:'走位',mag:'走位',auto:'阵地',hp:'走位',dodge:'走位',
    keyboard:'点杀',stapler:'点杀',crit:'点杀',cd:'点杀',dmg:'点杀',
    horn:'阵地',area:'阵地',armor:'阵地',bomb:'召唤',dur:'召唤'
  };
  function card(c,v){
    const style=styles[c.id] || (c.kind==='bond' || /召唤|分身|协同/.test(v.style)?'召唤':'阵地');
    const evolution=/可进化|升级即进化|即可进化/.test(v.tag || '') || v.relGap===0 && (c.kind==='wup'||c.kind==='psv');
    const tier=evolution ? 3 : (c.kind==='bond' || c.kind==='v46build' || v.relGap===1) ? 2 :
      (c.kind==='wnew'||c.kind==='wup'||v.relGap===2) ? 1 : 0;
    return {style,tier};
  }
  function trim(w,h,r,meta){
    const tier=meta.tier;
    ctx.save();
    ctx.strokeStyle=['#98b4b9','#276ac8','#7349c8','#ac6519'][tier];
    ctx.lineWidth=4.3;rr(1,1,w-2,h-2,r);ctx.stroke();
    ctx.strokeStyle=['#fff','#65b4ff','#bc92ff','#ffdc66'][tier];
    ctx.lineWidth=2.7;rr(1.4,1.4,w-2.8,h-2.8,r);ctx.stroke();
    ctx.restore();
  }
  function styleChip(meta,x,y){
    ctx.save();
    ctx.fillStyle=['#446475','#20558e','#573597','#74410f'][meta.tier];
    rr(x-21,y-8,42,16,8);ctx.fill();
    ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 10px '+FONT;ctx.fillText(meta.style,x,y+.4);
    ctx.restore();
  }
  function combo(n){
    const tier=n>=250?4:n>=100?3:n>=50?2:1;
    return ['','连击','暴走','狂潮','超神'][tier]+' · '+n+' 连杀';
  }
  function evolution(){
    const es=G.evoShow;
    if (!es || !EVO[es.id] || MODE!=='playing' || G.bossIntro || G.v46?.modal ||
        G.hazards.some(h=>!h.dead && !h.done && h.t<h.dur)) return;
    const t=clamp(1-es.life/es.dur,0,1);
    const a=smooth(t*10)*(1-smooth((t-.66)/.34));
    if(a<.01) return;
    const cx=W*.5, cy=H*.50, color='#ffe191';
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalAlpha=a;
    const g=ctx.createRadialGradient(cx,cy,12,cx,cy,Math.hypot(W,H)*.55);
    g.addColorStop(0,'#ffe99612');g.addColorStop(.62,'#15203964');g.addColorStop(1,'#0b1027ce');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // A fast opening and slow apex for the light column. The game clock runs normally.
    const eased=1-Math.pow(1-t,4), beamW=(36+eased*72)*(1-.45*t);
    const beam=ctx.createLinearGradient(cx-beamW,0,cx+beamW,0);
    for(const [k,col] of [[0,'#ffb93400'],[.32,'#ffd75c42'],[.5,'#fffcd69e'],[.68,'#ffd75c42'],[1,'#ffb93400']]) beam.addColorStop(k,col);
    ctx.fillStyle=beam;ctx.fillRect(cx-beamW,0,beamW*2,H);
    const centerY=cy+Math.min(98,H*.15);
    ceremony={x:cx-Math.min(W/2,222),y:centerY-42,w:Math.min(W,444),h:84};
    for(let i=0;i<(iso41.quality?28:9);i++){
      const x=cx+Math.sin(i*38.71)*W*.46;
      const y=(H*(i*.618034+2-.53*eased-.1*t))%H;
      const size=1.5+(i%4);
      ctx.fillStyle=i%3?color:'#fff';ctx.fillRect(x-size,y-.7,size*2,1.4);ctx.fillRect(x-.7,y-size*1.5,1.4,size*3);
    }
    ctx.translate(cx,centerY);
    const scale=.78+.22*smooth(t*6)+.035*t;
    ctx.scale(scale,scale);
    const width=Math.min(W-36,420);
    const ribbon=ctx.createLinearGradient(-width/2,0,width/2,0);
    ribbon.addColorStop(0,'#18182f00');ribbon.addColorStop(.15,'#191b36f2');
    ribbon.addColorStop(.85,'#191b36f2');ribbon.addColorStop(1,'#18182f00');
    ctx.fillStyle=ribbon;ctx.fillRect(-width/2,-36,width,72);
    ctx.fillStyle='#ffda75';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 13px '+FONT;
    ctx.fillText('◆   武 器 进 化   ◆',0,-19);
    ctx.font='900 '+Math.min(34,Math.floor(width*.09))+'px '+FONT;
    ctx.strokeStyle='#342130';ctx.lineWidth=4;ctx.lineJoin='round';
    ctx.strokeText(EVO[es.id].name,0,11,width-42);
    ctx.fillStyle='#fff0aa';ctx.fillText(EVO[es.id].name,0,11,width-42);
    ctx.restore();
  }
  return {version:'4.7.0',workgroup,partition,get ceremony(){return ceremony;},update,decorate,tile,palette,zone,districts,legend,glass,card,trim,styleChip,combo,evolution,
    get night(){return night;},get afternoon(){return afternoon;}};
})();
window.__muse470=studio470;
