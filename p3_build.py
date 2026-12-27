from pathlib import Path
def refine(s,root):
    def patch(a,b,n=1):
        nonlocal s
        if s.count(a)!=n:raise ValueError((a,s.count(a)))
        s=s.replace(a,b)
    def block(a,b,r):
        nonlocal s
        i=s.index(a);j=s.index(b,i)
        s=s[:i]+r+s[j:]
    def read(f):return Path(root,'v46_src',f).read_text(encoding='utf-8-sig')+'\n'
    s=s.replace('4.6.19','4.6.20').replace('^419','^420').replace('4190000','4200000').replace('419 开头','420 开头')
    patch('const CHAR_ATLAS_RECTS =',read('10_roles.js')+'const CHAR_ATLAS_RECTS =')
    block("  if(ch.id === 'worker'){ p.hp", "function spawnItem(", "  cast20(p,ch,say);\n}\n")
    block("function drawCharInfo(", "function drawCharFooter(", "function drawCharInfo(L,c,art,rar,un){jobPanel20(L,c,art,rar,un)}\n")
    patch("  cDef.apply(p);","""  cDef.apply(p);
  if(!launch2&&!isDaily&&!isChallenge&&!window.__v45Starting&&WEAPONS[PROF.manual20])p.weapons[0].id=PROF.manual20;
  G.usedWeapons=[p.weapons[0].id];""")
    patch("  codexUnlock('slipper', false);\n  ","  codexUnlock(p.weapons[0].id, false);\n  ")
    block("          let wid = (typeof PROF", "        }catch(e2){}", "          G.usedWeapons=G.player.weapons.map(w=>w.id);\n")
    patch("const list = ['slipper', 'horn', 'keyboard', 'bomb'];\n        const cur = PROF.startWeapon || 'slipper';","const list = ['', 'slipper', 'horn', 'keyboard', 'bomb'];\n        const cur = PROF.manual20 || '';")
    patch('PROF.startWeapon = list[i];','PROF.manual20 = list[i];')
    patch("WEAPONS[list[i]].name, WEAPONS[list[i]].color", "(WEAPONS[list[i]]?.name||'角色专属'), WEAPONS[list[i]]?.color||'#FFDB79'")
    patch("((typeof PROF !== 'undefined' && PROF && WEAPONS[PROF.startWeapon]) ? WEAPONS[PROF.startWeapon].name : WEAPONS.slipper.name)", "(WEAPONS[PROF.manual20]?.name||charDef(PROF.char).arm)",2)
    patch('p.maxHp = Math.max(100, restored);','p.maxHp = Math.max(1, restored);')
    block('  // 统一给剧情关卡一把拖鞋','function v45SetupCommonPlayer',"""  const id=G.char.base||'slipper';
  p.weapons=[id,id==='keyboard'?'slipper':'keyboard'].map((id,i)=>({id,lvl:Math.min(8,Math.max(1,(weaponLevel||2)-i)),t:i?.35:.1,evolved:false,disabledT:0}));
  G.usedWeapons=p.weapons.map(w=>w.id);
  for(const w of p.weapons)codexUnlock(w.id,false);
}
""")
    patch('p.dmgMul = Math.max(1, p.dmgMul || 1); p.goldMul = 1; p.speedMul = Math.max(1, p.speedMul || 1);',"p.goldMul = p.job20==='chairman'?1.12:1;")
    patch('      fireWeapon(w);','      fireWeapon(w);signature20(w,p);')
    patch('function updateWeapons(dt){\n  const p = G.player;',"""function updateWeapons(dt){
  const p = G.player;
  if(p.salvo20>0&&G.clock>=p.next20){volley20(p,5,62+5*p.level);p.salvo20--;p.next20=G.clock+.15}""")
    patch('let d = dmg * p.dmgMul;', 'let d = dmg * p.dmgMul*(e.mark20>G.clock?1.25:1);')
    patch('p.speed * (p.speedMul || 1) * slowMul', 'p.speed * (p.speedMul || 1) * (p.sprint20>G.clock?1.28:1) * slowMul',2)
    patch("const special={decoy:", "const special={signature:'专属攻击',decoy:")
    patch('下次残血点续命咖啡','下次残血点抢班冲刺')
    patch("const desktop = W >= 860;","const desktop = W >= 860;")
    patch('const screenPose={};',read('11_perf.js')+'const screenPose={};')
    patch('function saveProf(){',"""function saveProf(){
  if(picking20){profile20={p:PROF,key:v42SaveKey()};schedule20();return}
  profile20=null;""")
    patch('function suspendInputs(){save1();','function suspendInputs(){flush20();cardFrame20=null;save1();')
    patch('function resize(){','function resize(){cardFrame20=null;')
    patch("v46WriteJson(V46_SAVE_KEYS.analytics, this.data);","stats20=this.data;schedule20();")
    patch("const r = V4616_ORIG_FN.chooseUpgrade.apply(this, arguments);","""if(!G||MODE!=='levelup'||!G.choices?.[i]||picking20)return false;
        picking20=true;
        try{
        const r = V4616_ORIG_FN.chooseUpgrade.apply(this, arguments);""")
    patch("return r;\n      });\n    }\n  }catch(e){ console.warn('[v4616 chooseUpgrade]", "return r;}finally{picking20=false}\n      });\n    }\n  }catch(e){ console.warn('[v4616 chooseUpgrade]")
    patch("painting2=true;try{drawAll();layer1()}finally{painting2=false}", "if(!retainCard20(ts)){painting2=true;try{drawAll();layer1()}finally{painting2=false}}")
    patch("if(!G) return;\n  ctx.fillStyle = THEMES[themeId()].bg;", """if(!G)return;
  if(MODE==='levelup'){
    ctx.fillStyle='#131027';ctx.fillRect(0,0,W,H);drawLevelUp();return;
  }
  ctx.fillStyle = THEMES[themeId()].bg;""")
    patch("const age = v46LevelUpAnimAge();","v46LevelUpAnimAge();const age=500;")
    patch("  shake(6); sfx('lvl');","  sfx('lvl');")
    patch("const g = { cell: cell || 96, map: new Map() };","""if(previousGrid20&&G.grid===previousGrid20){
    for(const bucket of previousGrid20.map.values()){bucket.length=0;if(usedBuckets20.length<256)usedBuckets20.push(bucket)}
    previousGrid20.map.clear();
  }
  const g = previousGrid20={cell:cell||96,map:new Map()};""")
    patch("arr = []; g.map.set(k, arr);","arr = usedBuckets20.pop()||[]; g.map.set(k, arr);")
    patch("cx + ',' + cy","gridKey20(cx,cy)",2)
    patch("g.map.get(gx + ',' + gy)","g.map.get(gridKey20(gx,gy))",2)
    patch('function drawWorld(){\n  const cam = G.cam;',"""function drawWorld(){
  compact20=crowd20();
  const cam = G.cam;""")
    patch("drawThemeDecor(left, right, top, bottom, th);floorDraw();","if(!compact20)drawThemeDecor(left,right,top,bottom,th);floorDraw();")
    patch("for(let gx = Math.floor(left / 180);", "if(!compact20)for(let gx = Math.floor(left / 180);")
    patch("for(const g of G.gems){\n    if(g.x < left - 40", """if(compact20)paintGems20(left+80,right-80,top+80,bottom-80);
  else for(const g of G.gems){
    if(g.x < left - 40""")
    patch("if(!lowFx()){\n      ctx.fillStyle = 'rgba(18,14,38,0.13)';","""if(compact20&&!e.boss&&!e.elite&&!e.special&&!e.v46ChargeWarn&&!e.v46HpShow&&e.spawn>=1&&!(e.freeze>0)){
      if(e.x>=left+72-e.r&&e.x<=right-72+e.r&&e.y>=top+72-e.r&&e.y<=bottom-72+e.r){
        const a=enemySprite(e),n=a.S;
        ctx.drawImage(a.cv,Math.round(e.x-n/2),Math.round(e.y-n/2),n,n);
      }
      continue;
    }
    if(!compact20&&!lowFx()){
      ctx.fillStyle = 'rgba(18,14,38,0.13)';""")
    patch("for(const pt of G.parts){\n    if(pt.x < left", """let budget20=compact20?30:Infinity;
  for(const pt of G.parts){
    if(pt.x < left""")
    patch("pt.y > bottom + 24) continue;","pt.y > bottom + 24) continue;if(--budget20<0)break;")
    patch("for(const t of G.texts){\n    if(t.x < left","""let numbers20=compact20?14:Infinity;
  for(const t of G.texts){
    if(numbers20<=0&&/^[0-9]+$/.test(t.text))continue;
    if(t.x < left""")
    patch("t.y > bottom + 90) continue;", "t.y > bottom + 90) continue;numbers20--;")
    patch("w.t -= dt * wf;", "w.t -= dt;")
    patch("Math.max(0.08, s.cd / wf) + Math.min(0, w.t)", "Math.max(0.09,s.cd/Math.max(.2,wf))+Math.max(-.033,w.t)")
    patch("const w=G&&G.player&&G.player.weapons.find(q=>q.id===id);",'''const w=G&&G.player&&G.player.weapons.find(q=>q.id===id);
      if(w&&G.player.job20&&G.char.base===id)return (w.evolved?EVO[id].name+' · ':'')+G.char.arm;''')
    patch("if(a.plan==='keyboard'&&!G.player.weapons.some(w=>w.id==='keyboard')&&!res.some(c=>c.id==='keyboard')&&G.player.weapons.length<4)res[res.length-1]={kind:'wnew',id:'keyboard'}",'''if(['keyboard','slipper'].includes(a.plan)&&!G.player.weapons.some(w=>w.id===a.plan)&&!res.some(c=>c.id===a.plan)&&G.player.weapons.length<4){
          const j=res.findIndex(c=>c.kind!=='evo'&&c.kind!=='v46build');
          if(j>=0)res[j]={kind:'wnew',id:a.plan}
        }''')
    patch("每 G1 增伤0.14%，G200 封顶','上限36% · 20%概率掉金币','上限44% · 40筹码收割，开箱可囤货","G200 时增伤16%','上限24% · 15%概率掉金币','上限32% · 40筹码收割，开箱可囤货")
    patch("(.001+.0004*scamL)","(.0004+.0004*scamL)")
    patch("G.gold*(.10+.04*s)","G.gold*(.04+.04*s)")
    patch("scamL >= 2 && seedRandom2() < 0.20","scamL >= 2 && seedRandom2() < 0.15")
    patch("a.stacks*.046+(b.blame||0)*.018+(b.moyu||0)*.014","a.stacks*.034+(b.blame||0)*.026+(b.moyu||0)*.027")
    patch("(b.keyboard||0)*.046+(b.rage||0)*(p.hp<p.maxHp*.5?.09:.018)","(b.keyboard||0)*.033+(b.rage||0)*(p.hp<p.maxHp*.5?.096:.029)")
    patch("const extra=d-normal;",'''const overflow=d-normal;
  // Limit excess burst without blocking positive damage.
  const reserve=Math.min(16000,(b.burst20??16000)+dt*28000);
  const front=Math.min(overflow,reserve);
  b.burst20=reserve-front;
  const extra=front+(overflow-front)*.16;''')
    patch("const info = v46LevelUpInfo(c);\n  const w = r.w",'''const info = v46LevelUpInfo(c);
  if(G.player.job20&&c.id===G.char.base&&(c.kind==='wup'||c.kind==='wnew')){
    info.title=G.char.arm;
    info.desc=WEAPONS[c.id].name+' · '+info.desc;
  }
  const w = r.w''')
    patch("if(hover){ ctx.shadowColor = v46HexA(info.color, 0.55);", "if(W<620||H<540||compact20){ctx.shadowBlur=0}else if(hover){ ctx.shadowColor = v46HexA(info.color, 0.55);")
    patch("const vg = ctx.createRadialGradient(W / 2, H * 0.36,", "if(!narrow&&!shortH&&!compact20){const vg = ctx.createRadialGradient(W / 2, H * 0.36,")
    patch("ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);\n  ctx.restore();\n\n  // 标题区", "ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);}\n  ctx.restore();\n\n  // 标题区")
    patch("const cap=WEAPONS[c.id].maxLvl,lv=w?w.lvl:0", "const cap=w?.evolved?12:WEAPONS[c.id].maxLvl,lv=w?w.lvl:0")
    patch("out.delta=[ev.needTxt+' '+Math.min(3,n)", "out.delta=w?.evolved?['已进化 · 上限 12',out.delta[0]||'']:[ev.needTxt+' '+Math.min(3,n)")
    return s
