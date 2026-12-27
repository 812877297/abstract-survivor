"""Defer world captions until the banner has its current-frame rectangle."""


def enhance_labels(s):
    def patch(old, new):
        nonlocal s
        if s.count(old) != 1:
            raise ValueError(('labels42', old[:100], s.count(old)))
        s = s.replace(old, new)

    def wrap(start, stop, alt):
        a = s.index(start)
        b = s.index(stop, a)
        original = s[a:b]
        patch(original, 'if(iso41.active()){\n' + alt + '\n} else {\n' + original + '\n}\n')

    patch('const iso41 = (() => {', CAPTIONS + '\nconst iso41 = (() => {')
    patch('var r = __m40DrawAll.apply(this, arguments);',
          'sceneLabels42.begin();\n        var r = __m40DrawAll.apply(this, arguments);')
    patch('window.__muse37.drawBanner();',
          'window.__muse37.drawBanner();\n            if(iso41.active()) sceneLabels42.draw();')
    patch('const label=(o,dy,text,col)=>{',
          '''const label=(o,dy,text,col)=>{
    if(iso41.active()) {
      const important = o===a.box || o===a.room;
      sceneLabels42.add(o,text,col,important?1:0,dy,important?Infinity:170);
      return;
    }''')
    patch("ctx.strokeText('阶段宝箱', 0, 28); ctx.fillText('阶段宝箱', 0, 28);",
          """if(iso41.active()) sceneLabels42.add(c,'阶段宝箱','#FFE066');
      else {ctx.strokeText('阶段宝箱', 0, 28); ctx.fillText('阶段宝箱', 0, 28);}""")
    wrap('const tw = Math.max(120, ctx.measureText(txt).width + 24), th = 24, lx = z.x',
         'ctx.restore();',
         "sceneLabels42.add(z,txt,koi?'#FFD23F':'#2ED3B7',2,z.r-18,Infinity);")
    patch('if(pr!==target1(G.player)){ctx.restore();continue}const label=def.name;',
          """if(iso41.active()){
        const hint = !ready ? '' : pr.id==='elevator' && (G.kills||0)<(pr.nextKill||10)
          ? ' · 击杀 '+(G.kills||0)+'/'+(pr.nextKill||10) : ' · 靠近自动触发';
        sceneLabels42.add(pr,def.name+hint,def.color);
        ctx.restore();continue;
      }
      if(pr!==target1(G.player)){ctx.restore();continue}const label=def.name;""")
    wrap("var label = String(f.name || '设施')", '// 靠近展开说明',
         """if (near) {
        const detail = ready ? facDesc38(f) : '冷却 '+sec+'s';
        sceneLabels42.add(f, f.name + (detail ? ' · '+detail : ''), f.color);
      }""")
    patch('function drawFacilityDescOverlay38(){',
          'function drawFacilityDescOverlay38(){\n    if (iso41.active()) return;')
    patch('var cw = 68, ch = 26, cx = Math.max(4, W - 4 - cw)',
          'var cw = iso41.active()?94:68, ch = iso41.active()?36:26, cx = Math.max(4, W - 4 - cw)')
    patch('frost41(lg.x,lg.y,lg.w,lg.h,8);',
          """frost41(lg.x,lg.y,lg.w,lg.h,8);
      ctx.textAlign='left'; ctx.textBaseline='middle';
      for (let i=0;i<4;i++) {
        const item=lg.items[i], x=lg.x+5+(i%2)*44, y=lg.y+10+(i>>1)*16;
        ctx.fillStyle=item.color; ctx.font='900 10px '+FONT;
        ctx.fillText(item.mark,x,y,10);
        ctx.fillStyle='#F6FFFE'; ctx.font='800 11px '+FONT;
        ctx.fillText(item.label,x+11,y,30);
      }
      ctx.restore(); return;""")
    patch('var rw = Math.min(W - 26 - mm.w, 312), rx = 8, ry = 84, rh = 40;',
          'var rw = Math.min(W - 26 - (iso41.active()?mm.legend.w:mm.w), 312), rx = 8, ry = 84, rh = 40;')
    patch('MAP38.last = model;', 'MAP38.last = model;\n    if (iso41.active()) sceneLabels42.map = model;')
    return s


CAPTIONS = r"""
const sceneLabels42 = (() => {
  const labels = [], pool = [], occupied = [];
  function begin(){
    labels.length = occupied.length = 0;
    api.map = null;
  }
  function add(o,text,color,priority=0,dy=0,limit=135){
    if(MODE !== 'playing' || !o || !text) return;
    const d2 = (o.x-G.player.x)**2 + (o.y-G.player.y)**2;
    if(d2>limit*limit) return;
    const x=iso41.sx(o.x), y=iso41.sy(o.y+dy);
    if(x<0 || x>W || y<0 || y>H) return;
    const i=labels.length, row=pool[i] || (pool[i]={});
    row.text=text; row.color=color; row.priority=priority;
    row.x=x; row.y=y; row.d2=d2; row.offset=dy ? 0 : 40;
    labels.push(row);
  }
  function order(a,b){ return b.priority-a.priority || a.d2-b.d2; }
  function blocked(x,y,w,h){
    if(x<5 || x+w>W-5 || y<118 || y+h>H-(W<640?178:132)) return true;
    for(const r of occupied){
      if(r && x<r.x+r.w+6 && x+w>r.x-6 && y<r.y+r.h+6 && y+h>r.y-6) return true;
    }
    for(const h of G.hazards){
      if(!h || h.done || h.dead) continue;
      const cx=iso41.sx(h.x), cy=iso41.sy(h.y), r=h.r+15;
      if(Math.abs(cx-x-w/2)<w/2+r && Math.abs(cy-y-11)<r*iso41.scaleY()+12) return true;
    }
    return false;
  }
  function draw(){
    if(!labels.length || G.bossIntro || G.v46?.paused || G.v46?.modal || G.gemHint?.modal) return;
    const task=window.__muse38.taskInfo();
    const banner=window.__muse37.hintState().lastDrawn;
    occupied.push(banner, task?.rect, {x:screenPose.x-47,y:screenPose.y-90,w:94,h:128});
    if(api.map){
      const m=api.map;
      occupied.push(m.mm,m.mm.legend,m.routeRect);
      for(const a of m.arrowRects || []) occupied.push({x:a.x-32,y:a.y-22,w:64,h:65});
    }
    if(G.v46?.event) occupied.push({x:0,y:H*.69,w:W,h:63});
    labels.sort(order);
    ctx.save();
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.font='800 11px '+FONT;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    let count=0;
    for(const row of labels){
      if(count>=3 || (!row.priority && G.enemies.length>=160 && count>=1)) break;
      const w=Math.min(W-16,224,Math.ceil(ctx.measureText(row.text).width)+18);
      for(let k=0;k<6;k++){
        const above=row.y<screenPose.y;
        const sign=(k%2===0)===above ? -1:1;
        const side=k>=4;
        const dx=side?sign*(w/2+36):0;
        const dy=side?0:sign*(row.offset+(k>=2?38:0));
        const x=clamp(row.x+dx-w/2,8,W-w-8), y=row.y+dy-11;
        if(blocked(x,y,w,22)) continue;
        occupied.push({x,y,w,h:22});
        rr(x,y,w,22,9);
        ctx.fillStyle='#122F3EF0'; ctx.fill();
        ctx.strokeStyle=row.color||'#B6DFD6'; ctx.lineWidth=1.5; ctx.stroke();
        ctx.fillStyle='#FFFDF1'; ctx.fillText(row.text,x+w/2,y+11.5,w-12);
        count++;
        break;
      }
    }
    ctx.restore();
  }
  const api={begin,add,draw,map:null};
  return api;
})();
"""
