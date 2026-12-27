"""Hook the six terrain designs into the original menus, world and story arenas."""
def enhance(s, root):
    def patch(old,new):
        nonlocal s
        if s.count(old)!=1: raise ValueError(('maps28',old[:88],s.count(old)))
        s=s.replace(old,new)
    def block(a,b,r):
        nonlocal s
        i=s.index(a)
        s=s[:i]+r+s[s.index(b,i):]
    patch("const APP_VERSION = '4.6.27';","const APP_VERSION = '4.6.28';")
    # Board and vault are floors of the office for the existing four-id community protocol.
    patch("  const mapId = launch2?'office':v42MapForMode(modeId, isDaily, dailyDef, isChallenge, chDef);",
          """  const terrain28=launch2&&fair2?'office':v42MapForMode(modeId,isDaily,dailyDef,isChallenge,chDef);
  const mapId=terrain28==='board'||terrain28==='vault'?'office':terrain28;""")
    patch("modeId, charId: cDef.id, char: cDef, mapId, forcedMap:", "modeId, charId: cDef.id, char: cDef, mapId, terrain28, forcedMap:")
    patch("  if(modeId === 'endless') return 'cyber';","  if(modeId === 'endless') return 'cyber';\n  if(modeId === 'rich')return 'vault';")
    block('const THEME_LIST = [','const THEMES = {',"""const terrainKeys28=Object.keys(blueprints28);
const THEME_LIST = [{id:'auto',name:'自动（跟随模式）',desc:'按模式选择路线'}].concat(
  terrainKeys28.map(id=>({id,name:blueprints28[id].title,desc:blueprints28[id].tip})));
""")
    block('function themeId(){','// 地图装饰：',"""THEMES.board={...THEMES.office,accent:'#EDC479',bg:'#452834',hit:['董事会决议 +1','高管电梯到层']};
THEMES.vault={...THEMES.office,accent:'#EEC060',bg:'#213F48',hit:['年终奖到账！','金库已开启']};
for(const id of terrainKeys28)THEMES[id].name=blueprints28[id].title;
function themeId(){
  if(G && MODE!=='menu'){
    if(G.forcedMap)return G.forcedMap;
    if(G.isDaily && G.daily?.theme)return G.daily.theme;
    if(G.terrain28)return G.terrain28;
  }
  return v42MapForMode(MODE==='menu'?PROF.mode:CUR_MODE,false,null,false,null);
}
""")
    block("const MAP_LIST = ['office'",'function mapsConfirmBtn(){',"""const MAP_LIST=terrainKeys28;
const MAP_DESC={};
for(const k of MAP_LIST)MAP_DESC[k]=blueprints28[k].tip;
function mapsRows(){
 const cols=W>=690?3:2,rows=6/cols,space=H-158,gap=H<680?7:12;
 const h=Math.min(299,(space-gap*(rows-1))/rows);
 const w=Math.min((W-28-gap*(cols-1))/cols,h*1.42,350);
 const left=(W-cols*w-gap*(cols-1))/2,top=84+(space-rows*h-gap*(rows-1))/2;
 return MAP_LIST.map((id,i)=>({id,x:left+i%cols*(w+gap),y:top+Math.floor(i/cols)*(h+gap),w,h}));
}
""")
    block('function drawMapPreview(id, x, y, w, h){','  uiButton(mapsAutoBtn(),',"""function drawMapPreview(id,x,y,w,h){preview28(id,x,y,w,h)}
function drawMapsPage(){
 drawBackBtn();drawPageTitle('选择地图','青色箭头提速 18% · 绕开立体障碍');
 const rows=mapsRows(),cur=PROF.theme||'auto',auto=cur==='auto',active=themeId();
 ctx.save();
 for(const r of rows){
  const k=r.id,sel=active===k,hov=pointInRect(mouse,r);
  const {x,y,w,h}=r,small=h<186,ph=h-(small?48:61),accent=sel?'#FFE176':hov?'#68E1D6':'#657299';
  uiPanel(x,y,w,h,14,{fill:sel?'#413037':'#15233A',stroke:accent,lw:sel?3:1.5});
  preview28(k,x+5,y+5,w-10,ph-5);
  if(sel)uiPill(auto?'模式推荐':'已选中',x+10,y+10,'#FFDA70',{fill:'#19213C',fs:11,h:21});
  const tx=x+w/2;
  uiCenterText(blueprints28[k].title,tx,y+ph+(small?14:19),w-10,900,small?15:18,sel?'#FFE79F':'#FFF8EE','center');
  uiCenterText(blueprints28[k].tip,tx,y+h-(small?14:17),w-12,700,Math.min(13,w/14.5),'#B6D5E6','center');
 }
 ctx.restore();
""")
    patch("  return THEME_LIST.map((t, i) => ({ x: W / 2 - w / 2, y: top + i * (h + gap), w, h }));","""  return THEME_LIST.map((t,i)=>i===0?{x:(W-w)/2,y:top,w,h}:
    {x:(W-w)/2+((i-1)%2)*(w+gap)/2,y:top+Math.ceil(i/2)*(h+gap),w:(w-gap)/2,h});""")
    patch("t.name, r.x + 34, r.y + r.h / 2 + 1, r.w * 0.34","t.name, r.x + 34, r.y + r.h / 2 + 1, r.w<245?r.w-40:r.w * 0.34")
    patch("    uiCenterText(t.desc, r.x + r.w * 0.42","    if(r.w>=245)uiCenterText(t.desc, r.x + r.w * 0.42")
    patch("v.elevator ? '#211F3B' : 'rgba(18,16,40,0.70)'","v.elevator ? '#211F3B' : 'rgba(18,16,40,0.12)'")
    block("    for(let x = a.x + 90; x < a.x + a.w; x += 90)","    if(v.elevator){","""    if(v.elevator)liftDeck28(a,v.elevator.floor);
""")
    block('    const angle=(i+.45)*Math.PI*.4;', '  });\n  a.ac={x:game.player.x', '''    return {id,...d,...station28(game,i,d),cdMax:d.cd,cd:0,pulse:0,useCount:0,station:true};
''')
    block("    ctx.fillStyle = 'rgba(24,20,44,0.94)'; ctx.strokeStyle = ready ?",'    if(!ready){', '''    stationArt28(f,ready);
''')
    patch("ctx.fillStyle = f.color; ctx.font = '900 10px ' + FONT; ctx.lineWidth = 3; ctx.strokeStyle = '#0B0817'; ctx.strokeText(facilityHint(f)", "ctx.fillStyle = '#FFF2BC'; ctx.font = '900 11px ' + FONT; ctx.lineWidth = 3; ctx.strokeStyle = '#0B0817'; ctx.strokeText(facilityHint(f)")
    block('    if(v.table){\n      const tb = v.table;\n      ctx.save();', '    ctx.restore();\n  }\n  // 互联网数据核心装饰', '    if(v.table)boardPulse28(v);\n')
    block("    ctx.fillStyle = '#2B2350'; ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4; rr(-34", "    ctx.font = '800 12px ' + FONT; ctx.fillStyle = '#C4B5FD';", '''    const chip=stamp28('cyber',2);
    ctx.drawImage(chip,-70,-52,140,104);
''')
    return s
