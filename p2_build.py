"""Integrate 4.6.19 into the checked 4.6.18 legacy template."""
from pathlib import Path
def update(html,root):
    def patch(old,new,n=1):
        nonlocal html
        if html.count(old)!=n:raise ValueError((old,html.count(old)))
        html=html.replace(old,new)
    def block(start,end,new):
        nonlocal html
        a=html.index(start); b=html.index(end,a)
        html=html[:a]+new+html[b:]
    html=html.replace("'4.6.18'","'4.6.19'")
    patch("const adsTest1=",Path(root,'v46_src/09_p2.js').read_text(encoding="utf-8-sig")+"\nconst adsTest1=")
    # Resume upgrades on the very next tick. Only an actual pause/revive gets a grace timer.
    patch("if(['paused','levelup','revive','richshop'].includes(prevInputMode)", """if(prevInputMode==='levelup'&&MODE==='playing'){lastTs=ts-1000/30;resumeUntil=0}
  if(['paused','revive','richshop'].includes(prevInputMode)""")
    patch('pendingSave1=true;G.didPick=true;', 'deferPickSave();G.didPick=true;')
    patch('pendingSave1=true;s.fates[id]', 'deferPickSave();s.fates[id]')
    patch('if(pendingSave1)save1();', "if(pendingSave1)save1();else if(g.saveAfter&&g.t>g.saveAfter){g.saveAfter=0;queueCheckpoint(g)}")
    patch("const sx = p.x - (G2.cam.x || 0) + W / 2;", "const sx=screenPose.x??(p.x-G2.cam.x+W/2);")
    patch("const sy = p.y - (G2.cam.y || 0) + H / 2;", "const sy=screenPose.y??(p.y-G2.cam.y+H/2);")
    patch("const x = sx - w / 2, y = sy - Math.max(46, (p.r || 18) + 32);","const x = snapPx(sx-w/2), y=snapPx(sy-(p.moving?70:68)-h);")
    patch("ctx.translate(W/2 - G.cam.x + shx + (mix?(G.cam.x-G.prevCam1.x)*mix:0), H/2 - G.cam.y + shy+(mix?(G.cam.y-G.prevCam1.y)*mix:0));", """screenPose.x=snapPx(G.player.x+W/2-G.cam.x+shx+(mix?(G.cam.x-G.prevCam1.x)*mix:0));
  screenPose.y=snapPx(G.player.y+H/2-G.cam.y+shy+(mix?(G.cam.y-G.prevCam1.y)*mix:0));
  ctx.translate(screenPose.x-G.player.x,screenPose.y-G.player.y);""")
    patch("0, -p.r - 58","0, -p.r - 79",2)
    block('const RUN_BODY_CACHE = {};','function drawPlayer(){','')
    block('      // 3) 完整人物','      // 4) 轮缘',"""      // One native atlas sample. Undo the wheel bounce so the face stays pixel aligned.
      ctx.save();
      ctx.translate(-sway+snapPx(2*fwd),bounce-snapPx(bounce*.5));
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      if(flt!=='none')ctx.filter=flt;
      const cut=Math.min(232,rig.hip+24);
      const atlas=ensureAtlas(cid),rect=charArtRect(cid,'battle');
      ctx.drawImage(atlas.img,rect[0],rect[1],256,cut,snapPx(ox),snapPx(oy),84,cut*84/256);
      ctx.restore();
""")
    patch("ctx.globalAlpha = 0.42;\n  // V4.0", "ctx.globalAlpha = moving?.85:.60;\n  // V4.0")
    patch("if(hurtK > 0){ ctx.translate(0, -8);","if(!moving&&hurtK > 0){ ctx.translate(0, -8);")

    patch("const V46_BUILD_IDS = ['slipper', 'keyboard', 'moyu', 'scam', 'rage'];", """Object.assign(V46_BUILDS,{
      runner:{id:'runner',name:'牛马流',glyph:'跑',color:'#23C497',max:3,tag:'流派构筑',tiers:['移动每1.15秒加6%攻速，最多2层','最多3层 · 咖啡加速','永动牛马 · 5层，停1.25秒才衰减']},
      blame:{id:'blame',name:'甩锅流',glyph:'锅',color:'#BD99FC',max:3,tag:'流派构筑',tiers:['移动生成替身 · 挡一次追击或子弹','替身冷却缩至8.8秒，破裂增伤','全员背锅 · 破裂嘲讽1.8秒']}
    });
    for(const [id,v] of Object.entries(routes2))V46_BUILDS[id].desc=v[1];
    V46_BUILDS.scam.name='资本流';
    V46_BUILDS.scam.tiers=['每 G1 增伤0.14%，G200 封顶','上限36% · 20%概率掉金币','上限44% · 40筹码收割，开箱可囤货'];
    V46_BUILDS.keyboard.tiers[2]='全网对线 · 穿透分裂，35%连锁，暴击+8%';
    V46_BUILDS.moyu.tiers[2]='带薪休假 · 圈内减伤55%，出圈震荡';
    V46_BUILDS.slipper.tiers[2]='龙卷拖尾 · 击退小怪，额外一只拖鞋';
    V46_BUILDS.rage.tiers[2]='彻底发疯 · 残血增伤66%，暴击护盾';
    const V46_BUILD_IDS=Object.keys(routes2);""")
    patch('build: { slipper:0, keyboard:0, moyu:0, scam:0, rage:0 }','build: { slipper:0, keyboard:0, moyu:0, scam:0, rage:0,runner:0,blame:0 }')
    patch('const w = lv === 0 ? 1.6 : 1.2;',"""if((id==='runner'||id==='blame')&&!office())continue;
    const w=G.office?.plan===id?12:lv===0?1.3:3.8;""")
    patch('if(!hasBuild && res.length && lv >= 2 && Math.random() < 0.6)',"if(!hasBuild && res.length && lv >= 2 && Math.random() < (office()?.plan ? .88 : .72))")
    patch('if(res.length < 3) v46RollBuildChoices(res, 3);',"""if(res.length < 3) v46RollBuildChoices(res, 3);
        const a=office();if(a){a.routeStats.offers++;if(a.plan==='keyboard'&&!G.player.weapons.some(w=>w.id==='keyboard')&&!res.some(c=>c.id==='keyboard')&&G.player.weapons.length<4)res[res.length-1]={kind:'wnew',id:'keyboard'}}""")
    patch('s.build[id] = lv + 1;', 's.build[id] = lv + 1;if(office()&&lv)G.office.routeStats.repeat++;')
    patch('G.clock += dt; G.t += dt;\n  if(G.retention', 'G.clock += dt; G.t += dt;officeTick(dt);\n  if(G.retention')
    patch('if(p.atkBuffT > 0) freq *= 1.4;',"""if(p.atkBuffT>0)freq*=1.4;
  if(G.office){freq*=1+G.office.stacks*.06;if(G.office.bonusUntil>G.t)freq*=1.14}""")
    patch('if(crit) d *= 2;', 'if(crit){d*=2;officeCritical(p)}')
    patch("loseHealth(dmg,hitOrigin || '环境');", "dmg=officeShield(p,dmg);if(dmg<=0)return;loseHealth(dmg,hitOrigin || '环境');")
    patch('if(scamL >= 2 && Math.random() < 0.35)', 'onOfficeKill(e);if(scamL >= 2 && Math.random() < 0.20)')
    patch('if(scamL >= 3){ G.gold = (G.gold || 0) + 2; const p = G.player; if(p && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1); }','')
    patch('Math.min(0.8, (G.gold || 0) * 0.004 * scamL)','Math.min(200,G.gold||0)*(.001+.0004*scamL)')
    patch("G.gold*s>=200?'已满':Math.floor(G.gold*s*.4)+'%'","G.gold>=200?'已满':Math.floor(G.gold*(.10+.04*s))+'%'")
    patch('1 + 0.25 * rageL','1 + [0,.25,.44,.66][rageL]')
    patch('Math.min(10, baseDmg * 0.02)','Math.min(1.2, baseDmg * 0.006)')
    patch('kbL === 2 ? 0.25 : 0.50','kbL === 2 ? 0.25 : 0.35')
    patch('G.t>320?2850:1650','G.t>320?2850:1460*routeBoost(G.v46.build,office())')
    patch("pr.hit.add(e);\n          damageEnemy(e, pr.dmg", "pr.hit.add(e);keyFan(e,pr);\n          damageEnemy(e, pr.dmg")
    patch("pr.vy * 0.02, 120, { weapon:'keyboard', hitColor:'#4D96FF' }", "pr.vy * 0.02, pr.copy2?30:120, { weapon:pr.copy2||'keyboard', hitColor:'#4D96FF' }")
    patch("if(bondActive('net_nuke') && Math.random() < 0.22)", "if(!pr.copy2&&bondActive('net_nuke') && Math.random() < 0.22)")
    patch("if(pr.type === 'slipper'){\n", "if(pr.type === 'slipper'){\n",2)
    patch("pr.lastHit.set(e, G.clock);", "pr.lastHit.set(e, G.clock);wake2(pr);")
    patch("pr.evo ? 240 : 160, { weapon:'slipper'", "e.boss?0:pr.evo ? 240 : 160, { weapon:'slipper'")
    patch('if(tgtE){ tx = tgtE.x; ty = tgtE.y; }',"""if(tgtE){ tx = tgtE.x; ty = tgtE.y; }
    const lure=!tgtE&&!e.boss&&G.office&&(G.office.lure||G.office.taunt);
    const bait=lure&&(!lure.end||lure.end>G.t)&&normDist(e,lure)<(lure===G.office.taunt?290:155);
    if(bait){tx=lure.x;ty=lure.y}""")
    patch('if(d < e.r + p.r - 2 && p.inv <= 0){',"""if(bait){if(d<e.r+20&&lure===G.office.lure)breakLure(G.office,G.v46.build);continue}
    if(d < e.r + p.r - 2 && p.inv <= 0){""")
    patch('if(!validateEnemy(e,\'afterMove\')) continue;',"""if(!validateEnemy(e,'afterMove'))continue;
    if(!e.boss&&G.office?.ac&&Math.abs(e.x-G.office.ac.x)<128&&Math.abs(e.y-G.office.ac.y)<39){e.x-=mvx*dt*.48;e.y-=mvy*dt*.48}""")
    patch("function openChest(c){","function openChest(c){if(office()&&G.v46.build.scam)G.office.stock=Math.min(2,G.office.stock+1);")
    patch("const special={hype_burst:", "const special={decoy:'替身破裂',split:'分裂键帽',print:'打印复印',stock:'囤货爆炸',vacation:'带薪休假',harvest:'资本收割',wake:'龙卷拖尾',bond:'羁绊',hype_burst:")


    patch('try{ v46SpawnPropsForRun(game, isV45); }catch(e){}','if(v46.classic?.active)initStations(game);else try{v46SpawnPropsForRun(game,isV45)}catch(e){}')
    patch('switch(f.id){\n    case \'vending\'', "if(f.station){stationEffect(f,p);return}\n  switch(f.id){\n    case 'vending'")
    patch("'点击 / 触碰互动'",'facilityHint(f)',2)
    patch("else if(kind === 'coffee'){ p.atkBuffT","else if(kind === 'coffee'){ coffeeRush();p.atkBuffT")
    patch("function exemptIdle(p){return p.charMoyu", "function exemptIdle(p){return G.office?.safe||p.charMoyu")
    patch("if(inBreakZone(p))return '圈内免查岗", "if(G.office?.safe)return '洗手间 · 安全回血';if(inBreakZone(p))return '圈内免查岗")
    patch('if(b.v46Classic && !b.cast && ((', 'if(b.v46Classic && !b.cast && (G.office?.lesson||(')
    patch('if(b.freeze>0||b.cast||G.hazards.some','if(G.office?.lesson||b.freeze>0||b.cast||G.hazards.some')
    patch("c.bossKilled = true;G.hazards=[];", "c.bossKilled = true;if(G.office)G.office.lesson=null;G.hazards=[];")
    patch("if(b.v46Classic){\n    G.pace.until=0;", "if(b.v46Classic){\n    if(G.office)G.office.lesson=null;G.pace.until=0;")
    patch("drawThemeDecor(left, right, top, bottom, th);", "drawThemeDecor(left, right, top, bottom, th);floorDraw();")
    patch("if(goal){box(cx-w/2,89,w,25", """if(G.office?.lesson)goal=workHint(p);
  if(!b&&G.office&&!(ev&&ev.def)&&!G.flashFrom?.active&&G.t>=6&&G.idle<.65&&p.hp>p.maxHp*.36&&!c.specials?.kpi&&!(G.t>=175&&G.t<200)&&G.t<260)goal=workHint(p)||goal;
  if(goal){box(cx-w/2,89,w,25""")
    patch("if(!panel1)return;\n  ctx.fillStyle=", """if(!panel1&&MODE==='playing'&&G.office?.chips>=40&&!G.v46.modal&&!G.v46.paused&&!G.bossIntro&&!G.bossFalling)button('收割  R',W-98,H-205,86,collect2);
  if(!panel1)return;
  ctx.fillStyle=""")
    patch("if(!panel1)return;\n  if(e.key==='Escape')", "if(!panel1&&e.key.toLowerCase()==='r'&&!e.repeat&&G?.office?.chips>=40&&MODE==='playing'){collect2();e.stopImmediatePropagation();return}\n  if(!panel1)return;\n  if(e.key==='Escape')")

    patch("b.phase===1?.010:.035","b.phase===1?.010:.018")

    patch("function startGame(){","function startGame(){\n  fairStream2=fair2;")
    patch("const modeId = isChallenge ?", "const modeId = launch2?'normal':isChallenge ?")
    patch("const retentionEligible = !window", "const retentionEligible = !fair2&&!window")
    patch("let cDef = (PROF.char &&","let cDef = fair2?CHARS[0]:(PROF.char &&")
    patch("const mapId = v42MapForMode(", "const mapId = launch2?'office':v42MapForMode(")
    patch("clock: 0, t: 0, kills:", "fairRun:fair2,clock: 0, t: 0, kills:")
    patch("// 商店永久升级\n  for(const s of SHOP)", "// 商店永久升级\n  if(!fair2)for(const s of SHOP)")
    patch("const isNewbie = !first.tutDone","const isNewbie = !fair2&&!first.tutDone")
    patch("game.longFight=!!prefs1.longFight","game.longFight=!fair2&&!!prefs1.longFight")
    patch("G=g;CUR_MODE", "G=g;fairStream2=g.fairRun||null;CUR_MODE")
    patch("&& !window.__v45Starting) v42StartRunSession(G)", "&& !fair2&&!window.__v45Starting) v42StartRunSession(G)")
    patch("&& !(G && G.v45)) v42OnRunSettled", "&& !(G && (G.v45||G.fairRun))) v42OnRunSettled")
    patch("drawAll();layer1();","painting2=true;try{drawAll();layer1()}finally{painting2=false}")
    patch("    find1();\n    if(offer1)", """    find1();
    button('上班计划',W-128,H-54,116,()=>panel1='routes');
    if(offer1)""")
    patch("  if(!panel1&&MODE==='playing'&&G.office", """  if(panel1==='routes'||panel1==='fair')return routeMenu(button);
  if(!panel1&&MODE==='playing'&&G.office""")
    patch("if(pointInRect(p, overAchBtn())){ MODE = 'menu'; menuPage = 'ach';","if(pointInRect(p, overAchBtn())){ panel1='routes';")
    patch("overAchBtn(), '查看成就'", "overAchBtn(), '上班计划'")
    patch("overAchBtn(), '成就'", "overAchBtn(), '上班计划'")
    patch("  if(v46ClassicEnabled()){\n    try{for(const k of [key1()", """  if(v46ClassicEnabled()){
    r.title=G.office?.pmDone?'需求终结者':win&&!r.revives?'反内卷先锋':'';
    r.code=G.fairRun?.seed||'';
    fairStream2=null;
    try{for(const k of [key1()""")
    patch("row('抽象割草    ·    绷不住了',h-129,32)", "row(r.code?'好友同局 · '+r.code:r.title||'抽象割草    ·    绷不住了',h-129,32)")
    patch('lines.push(detail1(win),advice1(win,rv));',"""const badge=[G.report1?.title,G.report1?.code].filter(Boolean).join(' · ');
  lines.push(badge?badge+' · '+detail1(win):detail1(win),advice1(win,rv));""")
    patch('function advice1(win,rv){',"""function advice1(win,rv){
  if(G.office){
    if(win)return G.reviveCount?'下局目标 · 不复活通关':!G.office.pmDone?'下局目标 · 击败产品经理':'下局目标 · 完成每日挑战';
    if(!G.pace)return '下局目标 · '+detail1(false);
  }""")
    # Keep identity generation independent from a challenge seed.
    html=''.join(s if 'runId:' in s or 'Date.now().toString' in s else s.replace('Math.random()', 'seedRandom2()') for s in html.splitlines(True))

    patch('forcedMap: (isDaily || isChallenge)', 'forcedMap: (launch2 || isDaily || isChallenge)')
    patch('const isNew = first && !first.tutDone;', 'if(G?.fairRun)return false;const isNew = first && !first.tutDone;')
    patch('const a=g.healthAudit;G=g;', 'if(!g.office)initStations(g);const a=g.healthAudit;G=g;')
    patch("G.longFight?.012:(b.phase===1?.010:.018)", "G.longFight?.009:(b.phase===1?.010:G.v46.build.moyu>=3?.010:.018)")
    patch("if(fac){\n          if(fac.cd <= 0)",'''if(fac?.station){
          if(!joy.on)stationTap2={id:e.pointerId,fac,x:p.x,y:p.y,t:G.t};
          return;
        }
        if(fac){
          if(fac.cd <= 0)''')
    patch("function endJoy(e){",'''let stationTap2=null;
function endJoy(e){
  if(stationTap2&&stationTap2.id===e.pointerId){
    const q=stationTap2;stationTap2=null;
    if(e.type==='pointerup'&&joy.on&&joy.id===e.pointerId&&MODE==='playing'&&G.t-q.t<.42&&G.facilities.includes(q.fac)&&q.fac.cd<=0){
      const p=canvasPos(e);if(dist2(p.x,p.y,q.x,q.y)<144)applyFacility(q.fac);
    }
  }''')
    patch("const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;\n  if(volDrag",'''const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y;
  if(stationTap2&&stationTap2.id===e.pointerId&&dist2(p.x,p.y,stationTap2.x,stationTap2.y)>144)stationTap2=null;
  if(volDrag''')
    patch('function clearInputs(){','function clearInputs(){stationTap2=null;')
    patch("  uiCenterText(isTouch ? '金币 G 买商店","  if(menuPage!=='main')uiCenterText(isTouch ? '金币 G 买商店")
    patch("button(name+'   '+(prefs1[k]?", "button(G.fairRun&&k==='longFight'?'同局 '+G.fairRun.seed+' · 标准战锁定':name+'   '+(prefs1[k]?")
    patch("prefs1[k]=!prefs1[k];","if(G.fairRun&&k==='longFight')return;prefs1[k]=!prefs1[k];")
    patch('if(!G.pace)G.longFight=', 'if(!G.fairRun&&!G.pace)G.longFight=')
    patch("uiCenterText(G.pace?'战斗长度", "uiCenterText(G.fairRun?'好友同局 · 打工人 · 零商店':G.pace?'战斗长度")
    patch("if(!G.pace)return '下局目标 · '+detail1(false);",'''if(!G.pace){
      const i=G.v46.classic.stageIndex||0,st=V46_CLASSIC.stages[i],next=V46_CLASSIC.stages[i+1];
      return '下局目标 · 再撑 '+Math.max(1,Math.ceil(st.end-G.t))+' 秒进入'+(next?.name||'周一决战');
    }''')
    patch("lines.push(badge?badge+' · '+detail1(win):detail1(win),advice1(win,rv));",'''if(G.office&&!G.pace){if(badge)lines.push(badge)}
  else lines.push(badge?badge+' · '+detail1(win):detail1(win));
  lines.push(advice1(win,rv));''')
    patch("row('匿名员工   /   '+modeDef(G.modeId).name,245,32);","row(r.win&&G.pace?'我扛过了周一 · 老板撑了 '+G.v46.classic.bossElapsed.toFixed(1)+' 秒':'匿名员工   /   '+modeDef(G.modeId).name,245,32);")
    return html
