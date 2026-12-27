from pathlib import Path

def enhance(s,root):
    def cut(start, end, new, after=""):
        nonlocal s
        a=s.index(start,s.index(after))
        b=s.index(end,a+len(start))
        s=s[:a]+new+'\n'+s[b:]
    def sub(a,b):
        nonlocal s
        if s.count(a)!=1: raise ValueError(('hud',a,s.count(a)))
        s=s.replace(a,b)
    js=Path(root,'v46_src','16_hud.js').read_text(encoding='utf-8-sig')
    cut('  const box=(xx,y,ww,h,stroke)=>','  const ev=s.event, cast=b',"""  ctx.save();
  deskTop22(p,stage,b,x,w);""",'function drawCompactBattle(){')
    sub("if(goal){box(cx-w/2,89,w,25,'#635990');label(goal,cx,102,w-15,'#F1EAFF')}","if(goal) hintBeam22(goal,cx,89,w,!!b);")
    sub('function drawCompactBattle(){',js+'\nfunction drawCompactBattle(){')
    # The old retention wrapper skips a normal HUD during the tutorial.
    cut('  const p = G.player; if(!p) return;', '  // 技能释放提示条', '''  const p=G.player;if(!p)return;
  const narrow=W<620;
  ctx.save();
  deskOther22(p);
  drawClassicControls(p,narrow);
  ctx.restore();''','drawHUD = function(){')
    cut('  // 虚拟摇杆','  // V4.1 制度卡 / 羁绊 / 弱点击破提示扩展','', 'deskOther22(p);\n  drawClassicControls')
    cut('// ===== 右下角技能按钮 =====','const __retentionV43BaseHUD = drawHUD;',"""  if(G.char && G.char.hasSkill)skillDial22(p);
  joystick22();
}""",'function drawClassicControls(p,narrow){')
    cut('  if(G && !G.v45 && G.retention && G.retention.simpleHud','  return __retentionV43BaseHUD.apply','', 'const __retentionV43BaseHUD = drawHUD;')
    cut('  // 顶部经验条已移到','  // 任务卡（紧凑版',"""  const cardX=8,cardY=10,cardH=44;
  const stageTitle = v.mode === 'story' || v.mode === 'hidden' ? (v.stageId+' · '+v.cfg.name) :
      v.mode === 'dungeon' ? '随机秘境 · 第 '+((v.dungeon?.index||0)+1)+' 间' : 'BOSS 连战 · 第 '+((v.rush?.index||0)+1)+'/3 场';
  const timerTxt=fmtTime(Math.max(0, v.mode==='story'||v.mode==='hidden'?v.timeLeft:(v.dungeon?.elapsed||v.elapsed)));
  const sw=Math.min(540,W-82);
  ctx.save();deskTop22(p,null,null,10,sw,stageTitle,timerTxt);ctx.restore();""",'function v45DrawHUD(){')
    sub("const cardY = mob ? 100 : 104;","const cardY = 90;")
    cut("  ctx.fillStyle = 'rgba(17,15,34,0.74)';","  const tcTitle =", """  cabinet22(tc.x,tc.y,tc.w,tc.h,10);
  deskBox22(tc.x+5,tc.y+4,tc.w-10,14,5,'#304766');""",'// 任务卡（紧凑版')
    cut("    const bw = Math.min(460, W - 28), bx", "  // 横幅与中心提示", """    const wide=W>=760;
    const bw=wide?Math.min(466,W-582):Math.min(480,W-26);
    const bx=wide?W-bw-14:(W-bw)/2;
    const by=wide?12:W>=620?90:statusY;
    const k=clamp(b.hp/Math.max(b.maxHp,1),0,1);
    const title=def.name+' · '+ph+'阶段 '+(def.phases?.[ph-1]?.name||'');
    ctx.save();
    const x=(!wide&&W>=620)?tc.w+30:bx,w=(!wide&&W>=620)?W-x-14:bw;
    cabinet22(x,by,w,40,10);
    deskText22(title,x+10,by+13,w*.72,13,deskCream22,'left');
    deskText22(Math.ceil(k*100)+'%',x+w-10,by+13,w*.2,14,'#FF9088','right');
    meter22(x+10,by+25,w-20,8,k,'#FF536E',6);
    ctx.restore();
  }
  drawClassicControls(p,mob);""",'function v45DrawHUD(){')
    sub("    const cap = (typeof WLVL !== 'undefined' ? WLVL : 8);","    const cap = (typeof WLVL !== 'undefined' ? WLVL : 8);")
    cut("    ctx.fillStyle = 'rgba(13,10,26,0.88)';","    // 武器详情：点击/触碰或鼠标悬停","    loadout22(m,p);",'function v4613DrawWeaponBar(){')
    sub('            if(!compactBattle()) v4613DrawStatusRings();\n            if(!G.v45) v4613DrawWeaponBar();','            v4613DrawWeaponBar();')
    sub("const lb = 12, rb = sk.cx - sk.r - 10;","const lb = getSet().joyMode==='fixed'?Math.min(130,W*.34):12, rb = sk.cx - sk.r - 12;")
    sub("sw = Math.max(28, Math.floor((avail - gap * 3 - pad * 2) / 4));","sw = Math.max(21, Math.floor((avail - gap * 3 - pad * 2) / 4));")
    sub('function fixedJoyAnchor(){ return { x: 88, y: H - 104 }; }','function fixedJoyAnchor(){ return { x: Math.min(82,W*.18), y: H - 104 }; }')
    if 'if(G.v4616)G.v4616.tips=[];' in s:
        sub('if(G.v4616)G.v4616.tips=[];', 'if(typeof V4616_UI!=="undefined")V4616_UI.tips=[];')
    sub("if(active.length){\n    const txt = '羁绊：'", "if(active.length){\n    const txt = '羁绊：'")
    sub("uiPill(txt, W / 2 - bw / 2, H - 78, '#FFD23F'", "uiPill(txt, W / 2 - bw / 2, H - 26, '#FFD23F'")
    sub('const bw = Math.min(260, W - 186), bh = 22, bx = W / 2 - bw / 2, by = H - 54;','const bw = Math.min(260, W - 186), bh = 22, bx = W / 2 - bw / 2, by = H - 52;')
    return s
