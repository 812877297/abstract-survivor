"""Checked transformations for the legacy single-file template. Keep the backup pristine."""
from pathlib import Path
import re

def integrate(html, root):
    def replace(old, new, count=1):
        nonlocal html
        if html.count(old) != count:
            raise ValueError('P0 template mismatch: '+old)
        html=html.replace(old,new)
    def section(start,end,new):
        nonlocal html
        i=html.index(start)
        j=html.index(end,i)
        html=html[:i]+new+html[j:]
    helpers=Path(root,'v46_src','07_p0.js').read_text(encoding='utf8')
    replace("dmgTaken: 0, skillCasts: 0,", "dmgTaken: 0, reviveCount:0, revivals:[], hitLedger:[], skillCasts: 0,")
    replace("p.hp = rm.halfHp ? Math.max(1, Math.round(p.maxHp * 0.5)) : p.maxHp;", "p.hp = rm.halfHp ? Math.max(1, Math.round(p.maxHp * 0.5)) : p.maxHp; auditHealth(G,p);")
    replace('function resize(){',helpers+'\nfunction resize(){')
    replace("const APP_VERSION = '4.6.16'", "const APP_VERSION = '4.6.17'")
    replace('function spawnEnemy(type, x, y, extra){','''function spawnEnemy(type, x, y, extra){
  if(!Number.isFinite(x) || !Number.isFinite(y)){ reportBadEnemy(type,'spawn'); return null; }''')
    replace('Object.assign(POOL.enemies.pop() || {}, {','Object.assign(POOL.enemies.pop() || {}, { generation: ++enemyGeneration,')
    replace('const cx = Math.floor(e.x / g.cell)',"if(!validateEnemy(e,'grid')) continue;\n    const cx = Math.floor(e.x / g.cell)")
    replace('const ex = Math.floor(e.x / cell), ey = Math.floor(e.y / cell); let best', "if(!validateEnemy(e,'civilWar')) continue; const ex = Math.floor(e.x / cell), ey = Math.floor(e.y / cell); let best")
    replace('if(e.hitSpark > 0) e.hitSpark =', "if(!validateEnemy(e,'beforeMove')) continue; if(e.hitSpark > 0) e.hitSpark =")
    replace('G.cwMap.set(e, best);','if(best) G.cwMap.set(e,{source:e.generation,target:best,gen:best.generation});')
    replace('tgtE = G.cwMap.get(e) || null; if(tgtE && tgtE.dead) tgtE = null;', '''const pair = G.cwMap.get(e);
      if(pair && pair.source===e.generation && liveEnemy(pair.target,pair.gen)) tgtE=pair.target;''')
    replace('let dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;', '''let dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
    if(!Number.isFinite(d)){ reportBadEnemy(e.type,'target'); continue; }
    const norm = Math.max(0.00001,d);''')
    i=html.index('const norm = Math.max(0.00001,d);')
    j=html.index('function updateGems',i)
    html=html[:i]+re.sub(r'\b(dx|dy)\s*/\s*d\b',r'\1/norm',html[i:j])+html[j:]
    replace('e.y += mvy * dt;', "e.y += mvy * dt;\n    if(!validateEnemy(e,'afterMove')) continue;")
    replace('if(e.dead){ if(!e.boss && POOL.enemies.length < 260)', 'if(e.dead){ invalidateRefs(e); if(!e.boss && POOL.enemies.length < 260)')
    replace('p.inv = 2.5; G.usedSave = true;', "p.inv = 2.5; recordRevival('shop');")
    replace('G.usedSave = true;\n    G.berserkPop', 'G.shieldsUsed = (G.shieldsUsed||0)+1;\n    G.berserkPop')
    replace('G.dmgTaken = 0; G.dmgDone = 0;', 'G.dmgTaken = 0; G.reviveCount=0; G.revivals=[]; G.hitLedger=[]; G.dmgDone = 0;')
    section('p.hp -= dmg; G.dmgTaken =','p.inv = 0.85;', "loseHealth(dmg,hitOrigin || '环境'); ")
    replace('hurtPlayer(e.dmg);',"applyHit(e.dmg, (e.boss?'首领':e.elite?'精英':'接触')+'·'+e.type);")
    replace('hurtPlayer(q.dmg);',"applyHit(q.dmg,'弹幕');",2)
    replace('hurtPlayer(h.dmg);',"applyHit(h.dmg,'危险区');",2)
    replace('p.hp -= 6; shake(6);',"loseHealth(6,'查岗'); shake(6);")
    replace('摸鱼扣钱 -6','查岗 −6 HP')
    replace("if(p.moving) G.idle = 0; else G.idle += dt;", "if(p.moving || (!p.charMoyu && exemptIdle(p))) G.idle = 0; else G.idle += dt;")
    replace("if(G.idle > 0.9){","if(G.idle > 0.9 && !exemptIdle(p)){")
    replace("if(G.idle > 1.8 && !eventActive('boss_here') && !p.charMoyu){","if(G.idle > 1.8 && !exemptIdle(p)){")
    replace("wNameMap[k] || k", "wNameMap[k] || ({hype_burst:'连杀爆发',facility:'设施',rage:'绷不住'})[k] || '其他'")
    replace("joy.on = true; joy.id = e.pointerId;", "if(joy.on && joy.id!==e.pointerId) return;\n    joy.on = true; joy.id = e.pointerId;")
    replace('function frame(ts){','function frame(ts){\n  syncInput(ts);')
    replace("if(MODE === 'playing' && G && !(window.__abs && window.__abs.frozen)){","if(!document.hidden && !inputSuspended && MODE === 'playing' && G && !(window.__abs && window.__abs.frozen)){")
    replace("return { x: e.clientX - r.left, y: e.clientY - r.top };","return { x: (e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height };")
    replace("const s = W < 620 ? 34 : 38;", "const s = 48;")
    replace("W = window.innerWidth; H = window.innerHeight;", """let vw=window.innerWidth, vh=window.innerHeight;
  if(window.getComputedStyle && document.body){
    const box=document.createElement('div');
    box.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(box);
    const css=window.getComputedStyle(box);
    const [t,r,b,l]=['Top','Right','Bottom','Left'].map(k=>parseFloat(css['padding'+k])||0);
    box.remove(); vw-=l+r; vh-=t+b;
    Object.assign(cvs.style,{position:'fixed',left:l+'px',top:t+'px'});
  }
  if(vw<=0||vh<=0)return;
  const scale=Math.min(1,vh/600,vw/350);
  W=Math.round(vw/scale); H=Math.round(vh/scale); DPR*=scale;""")
    replace('cvs.style.width = W + \'px\'; cvs.style.height = H + \'px\';',"cvs.style.width = vw + 'px'; cvs.style.height = vh + 'px';")
    section('const say = (t, c) => { pushText({ x:p.x, y:p.y - 46','const hitAround = (rad',"""const say = (t,c) => G.centers.push({txt:t,color:c,life:1.15,dur:1.15});
  """)
    section('function drawHUDPopups(){','  // 随机事件卡片',"""function drawHUDPopups(){
  drawPriorityMessage();
""")
    section("  let v46ClassicCardDrawn = false;\n  if(END_TAB === 'summary'){","    // 详细数据面板","""  let v46ClassicCardDrawn = true;
  if(END_TAB === 'summary'){
    drawRunSummary(px,yy,pw,py+ph-8,win);
  }else{
""")
    replace("v4616DrawClassicEndReview(!!win);","// Review rendered in flow by drawRunSummary.")
    replace("delete e[k]; POOL.enemies.push(e);","delete e[k]; e.dead=true; POOL.enemies.push(e);")
    html=html.replace("!inputSuspended && MODE", "!inputSuspended && ts>=resumeUntil && MODE")
    replace("&& !(v46ClassicCardDrawn && H < 520)", "&& !v46ClassicCardDrawn")
    controls=html[html.index('// ===== 右下角技能按钮 =====',html.index('drawHUD = function(){')):html.index('// 技能释放提示条',html.index('drawHUD = function(){'))]
    controls+=html[html.index('// 虚拟摇杆',html.index('// 技能释放提示条',html.index('drawHUD = function(){'))):html.index('// V4.1 制度卡 / 羁绊 / 弱点击破提示扩展',html.index('drawHUD = function(){'))]
    replace('const __retentionV43BaseHUD = drawHUD;', 'function drawClassicControls(p,narrow){\n'+controls+'\n}\nconst __retentionV43BaseHUD = drawHUD;')
    replace('return __v45OrigDrawHUD.apply(this, arguments);','if(compactBattle()) return drawCompactBattle(); return __v45OrigDrawHUD.apply(this, arguments);')
    replace("if(k === 'e'){ useSkill(); return; }","if(k === 'e'){ trySkillInput('keyboard'); return; }")
    return html
