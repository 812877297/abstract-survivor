from pathlib import Path
def scenery(s,root):
    def patch(a,b,n=1):
        nonlocal s
        if s.count(a)!=n:raise ValueError((a,s.count(a)))
        s=s.replace(a,b)
    def block(a,b,r):
        nonlocal s
        i=s.index(a);j=s.index(b,i)
        s=s[:i]+r+s[j:]
    def read(f):return Path(root,'v46_src',f).read_text(encoding='utf-8-sig')+'\n'
    s=s.replace('4.6.20','4.6.21').replace('^420','^421').replace('4200000','4210000').replace('420 开头','421 开头')
    patch('const jobs20={',read('12_skins.js')+read('13_maps.js')+''.join(read('maps28/'+f+'.js') for f in ('routes','coast','workplace','treasury','paint','stations'))+'const jobs20={')
    patch('  cDef.apply(p);','  cDef.apply(p);equip21(p,cDef);')
    patch('  cast20(p,ch,say);','  cast20(p,ch,say);afterSkill21(p,ch);')
    patch('  drawPlayer();\n  drawSkillFx();','  drawPlayer();drawBadge21();\n  drawSkillFx();')
    patch(' lines.forEach((s,i)=>line(s,base+gap',""" const rider=wardrobe21[c.id][skinIdxOf(c.id)];
 lines[big?4:2]='施放技能 · '+rider[0]+'  '+rider[1];
 lines.forEach((s,i)=>line(s,base+gap""")
    block('    // 色点\n    const dotR', '    ctx.font = \'800 \' + (L.desktop',"""    emblem21(r.x+15,r.y+r.h/2,selId,i,9);
""")
    patch("'该皮肤需角色熟练度 Lv4 解锁（当前 Lv' + masteryInfo(cid).lv + '）'", "'Lv4 解锁 · '+wardrobe21[cid][idx][1]")
    patch('打工人 · 普通办公室 · 零商店 · 固定种子','打工人 · 默认皮肤特性 · 零商店 · 同种子')
    patch('  updateThemeProps();','  // Scene props now have a visible footprint.')
    block('  // 主题装饰（办公桌','  // V4.1 办公室互动设施（无碰撞',"""  paintFloor21(left,right,top,bottom);
""")
    patch('  else drawFacilitiesWorld(left, right, top, bottom);','  else drawFacilitiesWorld(left,right,top,bottom);\n  props21(left,right,top,bottom);floorDraw();')
    patch('function updatePlayer(dt){','function updatePlayer(dt){\n  const laneSpeed=lane21(G.player)?1.18:1;')
    patch('(p.sprint20>G.clock?1.28:1) * slowMul * dt','(p.sprint20>G.clock?1.28:1) * slowMul * dt * laneSpeed',2)
    patch('  const camK = 1 - Math.exp(-9 * dt);','  step21();\n  const camK = 1 - Math.exp(-9 * dt);')
    patch('function updateEnemies(dt){','function updateEnemies(dt){\n  const m21=world21();')
    patch('    if(e._v45Tgt && e._v45TgtKind && G && G.v45){',"""    if(!e.boss&&push21(m21,e,Math.min(40,e.r),tx,ty,Math.min(8,Math.hypot(mvx,mvy)*dt)))d=Math.hypot(e.x-tx,e.y-ty);
    if(e._v45Tgt && e._v45TgtKind && G && G.v45){""")
    patch('  G.enemies.push(e);','  if(!e.boss)clear21(e,Math.min(e.r,40));G.enemies.push(e);')
    patch('  v45InitMechanics(v, cfg, routeId);','  v45InitMechanics(v, cfg, routeId);plan21=null;')
    patch('if(normDist(p,q)<190||','if(push21(world21(),q,32)||normDist(p,q)<190||')
    patch("  return { x:x, y:y };\n}\nfunction v46InMonitor", "  return clear21({x,y},22);\n}\nfunction v46InMonitor")
    patch("drawPageTitle('选择模式', '不同模式会真实改变规则与奖励 · 点击卡片选中');","drawPageTitle('选择模式', '绕开实物 · 青色箭头带加速 18%');")
    patch("uiBadge(m.glyph, r.x + 16 + br, r.y + r.h / 2, br, locked ? '#6F6A86' : m.color, br * 1.05);","thumb21(modeSite21[m.id],r.x+16+br,r.y+r.h/2,br,locked);")
    patch("uiCenterText(m.name, tx, r.y + (narrow ? 20 : 20)", "uiCenterText(m.name+' · '+sites21[modeSite21[m.id]][0], tx, r.y + (narrow ? 20 : 20)")
    patch('uiStars(meta.stars, tx + 124, r.y + 20, 12);','')
    block('  // 小场景装饰\n  ctx.globalAlpha = 0.25;', 'function v45DrawMapPage(){',"""  ctx.restore();
  thumb21(cfg.mapTheme,x,y,r,locked);
  if(locked)drawLockIcon(x,y,r*.46,'#EAE4DA');
}
""")
    patch("if(v46.classic?.active)initStations(game);else try{v46SpawnPropsForRun(game,isV45)}catch(e){}", "if(v46.classic?.active)initStations(game);else try{v46SpawnPropsForRun(game,isV45)}catch(e){}plan21=null;")
    patch("  v45EnsureSelection();\n  // 深色背景","  v45EnsureSelection();\n  // 深色背景")
    block("  ctx.save(); ctx.globalAlpha = 0.08; ctx.strokeStyle = '#8B6CFF';", "  const rects = { nodes:[], routes:[]",'''  const sceneCfg=V45_STAGES[V45_UI.selStage];
  if(sceneCfg){
    const key=sceneCfg.mapTheme;
    const tex=floorTile21({key,seed:hash21(sceneCfg.stageId+key),site:sites21[key]});
    ctx.save();ctx.globalAlpha=.16;
    for(let i=0;i<W;i+=704)for(let j=0;j<H;j+=704)ctx.drawImage(tex,i,j);
    ctx.restore();
  }
''')
    patch("v45SpawnElite('director', xy[0], xy[1], 'director')","v45SpawnElite('领导',xy[0],xy[1],'director')")
    patch("  try{ v45OnStageBeginHook(v);", "  if(G.v4616)G.v4616.tips=[];\n  try{ v45OnStageBeginHook(v);")
    return s
