"""v4.7.0 paint-only office pass. Match the assembled v4.6.43 sources exactly."""
from pathlib import Path
def enhance(s,root):
    def patch(old,new,count=1):
        nonlocal s
        if s.count(old)!=count:
            raise ValueError(f'470 anchor {old[:55]} expected {count}, found {s.count(old)}')
        s=s.replace(old,new)
    def after(anchor,extra):
        patch(anchor,anchor+'\n    '+extra)
    patch("'4.6.43'","'4.7.0'",14)
    patch("function makeFloor(key) {","function makeFloor(key,phase) {\n    const colors=studio470.palette[phase];")
    patch("c.fillStyle = '#b3d2c9';","c.fillStyle = colors[0];")
    patch("const mint = ['#d5eee1', '#d3ebdf', '#d9efe3'];","const mint=colors.slice(1,4);")
    patch("const cream = ['#fff8e7', '#fbf6e8', '#fff9ec'];","const cream=colors.slice(4,7);")
    patch("c.strokeStyle = 'rgba(255,255,255,.84)';","c.strokeStyle = phase===2?'#a6deff42':'rgba(255,255,255,.84)';")
    patch("// Keep the traversable boost ribbon","studio470.decorate(c,phase);\n    // Keep the traversable boost ribbon")
    patch("[[0,'#83bcb1'],[2,'#fcfff4'],[4,'#a9ded0']]","[[0,colors[8]],[2,colors[9]],[4,colors[7]]]")
    patch("let tile, tileKey, ambience, vw, vh;","let ambience, vw, vh;")
    patch("""if (tileKey !== map.key) {
      tile = makeFloor(map.key);
      tileKey = map.key;
    }""","studio470.update();")
    patch("ctx.drawImage(tile, x, y, 704.45, 704.45);","studio470.tile(map.key,makeFloor,x,y);")
    a=s.index("for (const f of G.facilities || [])",s.index('studio470.tile(map.key'))
    patch(s[a:s.index('ctx.restore();',a)],'studio470.districts();\n    ')
    patch("ctx.drawImage(ambience,0,0,W,H);","ctx.globalAlpha=1-.93*studio470.night;ctx.drawImage(ambience,0,0,W,H);")
    patch("    contact43(o,kind);","    if(kind==='desk') studio470.workgroup(o);\n    contact43(o,kind);")
    after("// Sliding grid, aligned to the floor and the 704-unit sector boundaries.","studio470.districts({player,k,ky});")
    patch("iso41.active()?94:68, ch = iso41.active()?36:26","iso41.active()?106:68, ch = iso41.active()?82:26")
    patch("var lw = 132, lh = 38;","var lw = 132, lh = iso41.active()?82:38;")
    after("var lg = model.mm.legend; if(!lg) return;","if(iso41.active()){ ctx.save(); studio470.legend(lg);ctx.restore();return;}")
    after("ctx.drawImage(skin,x-4,y-3,w+8,h+9);","studio470.glass(x,y,w,h,r);")
    after("roundRect(1.2, 1.2, w - 2.4, h - 2.4, rad - 1); ctx.stroke();","if(iso41.active())studio470.trim(w,h,rad-1,studio470.card(c,v));")
    after("roundRect(1.5, 1.5, w - 3, h - 3, hCompact ? 17 : 21); ctx.stroke();","if(iso41.active())studio470.trim(w,h,hCompact?17:21,studio470.card(c,v));")
    after("v4636DrawMiniCard(w, h, v, c, col, colInk, colLine, now, i, hov, pulse);","if(iso41.active())studio470.styleChip(studio470.card(c,v),w>=345?42:39,h-14);")
    after("// ---- 预先计算小提示块与垂直居中偏移，避免卡片下半叶留白过多 ----","if(iso41.active())studio470.styleChip(studio470.card(c,v),horizontal?iconCx:w-34,horizontal?h-14:iconCy);")
    patch("if(G.evoShow){\n    const es = G.evoShow","if(G.evoShow && !iso41.active()){\n    const es = G.evoShow",2)
    patch("if(iso41.active()) iso41.danger();","if(iso41.active()){studio470.evolution();iso41.danger();}")
    patch("txt: ms, life: 1.25, dur: 1.25, size: fx.size || 54, color: fx.color || '#FFD23F'","txt: iso41.active()?studio470.combo(G.combo)+' · '+ms:ms, life: 1.25, dur: 1.25, size: fx.size || 54, color: iso41.active()?'#FFD23F':fx.color || '#FFD23F'")
    after("var stc = (item.color && /^#/.test(item.color)) ? item.color : '#FFE27A';","if(iso41.active())stc=/奖励|金币|宝箱|进化|连杀/.test(item.text)?'#ffd15c':/精英/.test(item.text)?'#c79bff':'#8ee6dc';")
    patch("deskText22(G.combo+' 连杀',tx,46,available*.30,10.5,'#BCD6FF','right');","deskText22(iso41.active()&&G.combo>=20?studio470.combo(G.combo):G.combo+' 连杀',tx,46,available*.30,10.5,iso41.active()&&G.combo>=20?'#ffda76':'#BCD6FF','right');")
    patch("damage?(large?18:14)","damage?(large?22:14)")
    patch("damage?(large?'#ffdc74':'#ffffff')","damage?(large?'#ffda59':'#ffffff')")
    patch("e.special ? '#e29329' : '#d93557'","'#9646ed'")
    patch("ctx.fillStyle = '#ffd142'; ctx.strokeStyle = '#482636';","ctx.fillStyle = '#d4a5ff'; ctx.strokeStyle = '#442058';")
    patch("row.hidden?'#ffedee':'#ffe386'","row.hidden?'#ffedee':'#ddbcff'")
    patch("critical && Math.sin(G.clock*8)>0 ? '#ffb34b' : row.hp<=.30?'#ff4a4e':e.elite?'#ffcc4f':'#59f4bd'","critical && Math.sin(G.clock*8)>0 ? '#f2d2ff' : e.elite||e.special?'#bb78ff':row.hp<=.30?'#ff4a4e':'#59f4bd'")
    patch("(k<.45?'rgba(255,93,24,':'rgba(233,29,45,')","'rgba(233,29,45,'")
    patch("color:'#FF9F1C', glyph:'精', name:elList","color:iso41.active()?'#be86ff':'#FF9F1C', glyph:'精', name:elList")
    patch("color: ct === 'legend' ? '#FF9F1C'","color: iso41.active()?'#ffd045':ct === 'legend' ? '#FF9F1C'")
    patch("    const col = c.type === 'legend' ? '#FF3B30'","    const col = iso41.active()?'#ffc942':c.type === 'legend' ? '#FF3B30'")
    patch("    return art;\n  }\n  function furnitureRow(o)", "    studio470.partition(pen);\n    return art;\n  }\n  function furnitureRow(o)")
    patch("occupied.push(banner, task?.rect,", "occupied.push(studio470.ceremony,banner, task?.rect,")
    patch("if(e.elite && !e.boss && !(G.v45 && e.v45BossId)){\n        const bw = Math.max(34, e.r * 2.2);","if(!iso41.active() && e.elite && !e.boss && !(G.v45 && e.v45BossId)){\n        const bw = Math.max(34, e.r * 2.2);")
    after("const x=row.barX-w/2, y=row.barY;","""if(e.elite && !row.hidden && G.enemies.length<160){
        const width=e.special?54:31;
        ctx.fillStyle='#402065';rr(row.barX-width/2,y-17,width,15,6);ctx.fill();
        ctx.fillStyle='#efd6ff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 10px '+FONT;
        ctx.fillText(e.special?'精英·技能':'精英',row.barX,y-9.5);
      }""")
    patch("ctx.fillStyle = 'rgba(255,159,28,0.55)'; ctx.fillRect(-lr", "ctx.fillStyle = iso41.active()?'#b378f9':'rgba(255,159,28,0.55)'; ctx.fillRect(-lr")
    patch("ctx.fillText(deltaStr, itemsX, deltaY + stripH / 2 + 0.5);","""if(iso41.active() && deltaItems.length>1 && ctx.measureText(deltaStr).width>itemsMaxW){
        let n=1, least=Infinity;
        ctx.font='800 '+(h>=112?10:9)+'px '+FONT;
        for(let j=1;j<deltaItems.length;j++){
          const span=Math.max(ctx.measureText(deltaItems.slice(0,j).join(sep)).width,ctx.measureText(deltaItems.slice(j).join(sep)).width);
          if(span<least){least=span;n=j;}
        }
        ctx.fillText(deltaItems.slice(0,n).join(sep),itemsX,deltaY+stripH*.29,itemsMaxW);
        ctx.fillText(deltaItems.slice(n).join(sep),itemsX,deltaY+stripH*.72,itemsMaxW);
      }else ctx.fillText(deltaStr, itemsX, deltaY + stripH / 2 + 0.5);""")
    marker="/* 供自动化测试用 */\nwindow.__abs = {"
    patch(marker,(Path(root)/'v46_src/muse470.js').read_text(encoding='utf-8-sig')+'\n'+marker)
    return s
