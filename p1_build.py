from pathlib import Path
def upgrade(html,root):
    def r(a,b):
        nonlocal html
        if a not in html:raise ValueError(a)
        html=html.replace(a,b)
    def span(a,b,s):
        nonlocal html
        i=html.index(a);j=html.index(b,i)
        html=html[:i]+s+html[j:]
    r("'4.6.17'","'4.6.18'")
    r("let enemyGeneration=",Path(root,'v46_src/08_p1.js').read_text(encoding='utf-8-sig')+"\nlet enemyGeneration=")
    r("e.hp -= d;", "if(e.v46Classic && e.boss) d=paceHit(e,d,weakHit); e.hp -= d;")
    r("b.hp = b.maxHp = Math.round(bhp);","b.hp = b.maxHp = Math.round(bhp*(G.longFight?1.45:1)); initPace(b);")
    r("b.v46BombT = 5.2;", "b.atkT.file=.65;b.atkT.slam=6;b.v46BombT = 3.4;")
    r("b.v46NameT = 3.2;", "b.v46NameT = .25;")
    r("b.v46FinalT = 4.2;", "b.v46FinalT = .4;")
    r("b.phase = ph; b.flash = 0.4;", """b.phase = ph; b.flash = 0.4;
  if(b.v46Classic){
    G.hazards=[];G.eprojs=[];b.cast=null;b.weakT=0;b.freeze=.18;b.atkGap=0;
    b.atkT={file:3,slam:4,summon:5,halo:3.4,zones:5.8,homing:3.8,elite:6};
    if(ph===3){b.sp=80;b.rageT=b.rageMax=12;b.rageEnded=false;b.rage=true}
    return;
  }""")
    r("const T = b.atkT;", """const T = b.atkT;
  if(b.v46Classic && !b.cast && ((b.phase===3&&!b.v46FinalUsed)||G.hazards.some(h=>!h.done)||b.atkGap>0))return;""")
    r("c.t += dt; c.ang = baseAng;", "c.t += dt; if(!b.v46Classic||c.t<.45)c.ang=baseAng;")
    r("b.cast = { type:'file', t:0, dur:1.0,", "if(b.v46Classic)G.pace.files++; b.cast = { type:'file', ang:baseAng,t:0, dur:b.v46Classic?1.45:1.0,")
    r("bossBreak(e, '打断！文件投掷被撕碎', 1.25);","""if(e.v46Classic){G.pace.breaks++;bossBreak(e,'文件已撕碎',.65); e.weakT=e.weakMax=1.6;paceNote('文件已撕碎 · 反击！',1.1)}
      else bossBreak(e, '打断！文件投掷被撕碎', 1.25);""")
    r("c.bossElapsed = (c.bossElapsed || 0) + dt;", """c.bossElapsed = (c.bossElapsed || 0) + dt;G.pace.phase[b.phase-1]+=dt;""")
    r("if(b.freeze > 0) return;\n  if(b.phase === 1)", "if(b.freeze>0||b.cast||G.hazards.some(h=>!h.done))return;\n  if(b.phase === 1)")
    r("spawnHazard({ x:p.x, y:p.y, r:B.nameCall.r","G.pace.calls++;spawnHazard({ kind:'rollCall',x:p.x, y:p.y, r:B.nameCall.r")
    r("if(h.kind === 'meeting'){\n        // V4.1", """if(h.kind==='rollCall'&&!inRange&&G.pace){G.pace.dodged++;paceNote('点名落空',1)}
      if(h.kind === 'meeting'){
        // V4.1""")
    r("v46ClassicBossFinalFire(b);","v46ClassicBossFinalFire(b);G.pace.final++;b.atkGap=2;b.weakT=b.weakMax=2;paceNote('清算结束 · 反击 2 秒',1.3);")
    r("G.hitFlash = 0.35;", "G.hitFlash = 0.08;")
    r("最终清算 · 年终奖没了！！","年终清算 · 找弹幕缺口")
    r("c.bossKilled = true;","c.bossKilled = true;G.hazards=[];G.eprojs=[];e.cast=e.v46FinalCast=null;")
    r("function drawBossExtrasWorld(){","function drawBossExtrasWorld(){\n  paceWarnings();")
    r("if(cast)goal=", "if(b&&G.pace&&G.pace.until>G.t)goal=G.pace.note;else if(b&&b.v46FinalCast)goal='清算 · 沿绿色缺口移动 '+Math.max(0,b.v46FinalCast.dur-b.v46FinalCast.t).toFixed(1)+'s';else if(b&&b.cast&&b.cast.need)goal='撕碎文件 '+Math.floor(100*b.cast.dmgDone/b.cast.need)+'% · '+(b.cast.dur-b.cast.t).toFixed(1)+'s';else if(cast)goal=")
    r('G.longFight?.015:.035','G.longFight?.012:(b.phase===1?.010:.035)')
    r('dmg: base.dmg * adj.dmg, spawn:', 'hp:base.hp*(G.t>=200?1.18:G.t>=145?1.08:1),dmg:base.dmg*adj.dmg*(G.t>=200?.93:1),spawn:')
    r('限时击杀','击败它阻止召唤')
    r("v46ClassicHeal(0.12); parts.push('回血12%');","const got=v46ClassicHeal(.12);if(got)parts.push('回血+'+got);")
    r("parts.push('回血+' + h);","if(h)parts.push('回血+' + h);")
    r("const pillText = '升级！Lv ' + Math.max(1, lvNow - 1) + ' → Lv ' + lvNow;", "const pillText='第 '+((G.batch||G.pendingLv)-G.pendingLv+1)+'/'+(G.batch||G.pendingLv)+' 次强化';")
    r('function openLevelUp(){','function openLevelUp(){ G.batch=G.pendingLv;')
    r('G.pendingLv--;','G.didPick=true;G.pendingLv--;')
    r('G.pendingLv++;','if(!G.pendingLv)G.pendingSince=G.t;G.pendingLv++;')
    r('return v4615HypeActive();','return !prefs1.autoPick && (v4615HypeActive()||G.pendingSince<30&&G.pendingLv>1);')
    r("'升级待选 ×' + n","(G.t>=30?'强化 ×':'升级待选 ×') + n")
    r('else G.idle += dt;', 'else G.idle += dt;if(p.moving)G.moved1=true;flowMove(p,dt);')
    r('G.idle > 1.8 && !exemptIdle(p)','G.idle > grace1() && !exemptIdle(p)')
    r('G.idle > 0.9 && !exemptIdle(p)','G.idle > grace1()-.9 && !exemptIdle(p)')
    r("'快动！别摸鱼！'",'idleHint(p)')
    r("name:'摸鱼许可证', glyph:'摸'", "name:'临时免检证', glyph:'摸'")
    r("摸鱼许可证：无敌 4 秒","临时免检证 · 4 秒无敌，不免查岗")
    r("受伤 30% 概率闪避并短暂无敌","本局闪避30% · 查岗除外")
    r('在摸鱼圈里停留 2.5 秒回血','圈内移动或停留累计 2.5 秒回血')
    r("?'留圈 '","?'圈内可移动 '")
    r('站立不动时每秒回复 1.5 生命','前2秒每秒回1.5，4秒查岗，蓄满移动放脉冲')
    r('站立减伤 25%，受击反伤周围敌人','5秒查岗 · 站立减伤25%并反伤')
    r('回血效率 ×2，站立每 2.5 秒释放摸鱼脉冲清场','6秒查岗 · 前2秒回血翻倍')
    r('if(standing && p.hp < p.maxHp - 0.1)', 'if(!p.moving && G.idle<=2 && p.hp < p.maxHp - 0.1)')
    span('    if(moyuL >= 3 && standing){','  // 8) 命运卡','  }\n')
    r('w.disabledT -= dt; continue;', 'w.disabledT -= dt;if(w.disabledT<=0)w.backUntil=G.t+.6; continue;')
    r("const evo = w.evolved || (typeof maxLvl === 'function' ? lv >= maxLvl(w.id) : lv >= cap);","const evo=!!w.evolved;")
    r("ctx.fillText(lvTxt, bx + m.sw / 2, by + m.sw - 9);", """ctx.fillText(lvTxt, bx + m.sw / 2, by + m.sw - 9);
          if(w.disabledT>0||w.backUntil>G.t){ctx.fillStyle=w.disabledT>0?'#981A40':'#147759';ctx.fillRect(bx,by,m.sw,m.sw);ctx.fillStyle='#fff';ctx.font='bold 10px '+FONT;ctx.fillText(w.disabledT>0?'404':'恢复',bx+m.sw/2,by+m.sw*.4);if(w.disabledT>0)ctx.fillText(Math.ceil(w.disabledT)+'s',bx+m.sw/2,by+m.sw*.73)}""")
    r('return out;\n}\nfunction v46DrawLevelUpCard','return pickInfo(c,out);\n}\nfunction v46DrawLevelUpCard')
    r("const f = m.cards[i], r = rs[i]", "const f = fateInfo(m.cards[i]), r = rs[i]")
    r("buff:'监控区域内经验 +30%'","buff:'监控区经验 +'+Math.round(monitorBonus*100)+'%'")
    r("v46InMonitor(G.player.x, G.player.y)) mul *= 1.30","v46InMonitor(G.player.x, G.player.y)) mul *= 1+monitorBonus")
    r("else if(G.t<5)goal=('ontouchstart' in window?'拖动':'WASD / 方向键')+'移动 · 自动攻击 · 躲开红圈';","else if(!b&&objective1(p,c))goal=objective1(p,c);")
    r("ctx.strokeStyle = T.grid; ctx.lineWidth = 1.5;", "ctx.strokeStyle = T.grid; ctx.lineWidth = .75;")
    r('    // 名称标签（始终绘制，低特效也保留）','    if(f!==target1(G.player)&&!met){ctx.restore();continue}')
    r("const label = def.name + (ready ? '' : '（冷却）');","if(pr!==target1(G.player)){ctx.restore();continue}const label=def.name;")
    r('G.rageCount++;','G.rageCount++;G.rageBase=G.kills;G.rageHp=p.hp;G.edgeUntil=G.t+.10;')
    r('G.rageT -= dt;', 'G.rageT -= dt;if(G.rageT<=0)G.rageEnd=G.t+2;')
    r("      applyHit(q.dmg,'弹幕');","      const before=p.hp;applyHit(q.dmg,'弹幕');if(before>p.hp&&!G.flashFrom)G.flashFrom={dir:arrow1({x:-q.vx,y:-q.vy},{x:0,y:0}),until:G.t+1};")
    r("game.v46 = v46;", "game.v46 = v46;if(v46.classic&&v46.classic.active){game.longFight=!!prefs1.longFight;game.random1={state:Math.floor(Math.random()*4294967296)}}")
    r('return _drng ? _drng() : Math.random();','return _drng ? _drng() : rng1();')
    r('function suspendInputs(){','function suspendInputs(){save1();')
    r('G.didPick=true;','pendingSave1=true;G.didPick=true;')
    r('s.fates[id] = true;', 'pendingSave1=true;s.fates[id] = true;')
    r('G.banked = gain; G.bankBonus = bonus;', "G.banked = gain; G.bankBonus = bonus;settle1(MODE==='win');")
    r('PROF.recent.unshift({ char:', 'PROF.recent.unshift({ ...G.report1,char:')
    r("lines.push('建议 '+rv.recommend);","lines.push(detail1(win),advice1(win,rv));")
    r('function v4616WeaponDisplayName(id){',"""function v4616WeaponDisplayName(id){
      const w=G&&G.player&&G.player.weapons.find(q=>q.id===id);
      if(w&&w.evolved&&EVO[id])return EVO[id].name+'（'+WEAPONS[id].name+'）';""")
    r('return map[id] || String(id);',"""const special={hype_burst:'连杀爆发',moyu_pulse:'摸鱼脉冲',facility:'设施',rage:'绷不住'};
      if(!map[id]&&!special[id]&&G)(G.unmapped||(G.unmapped={}))[id]=1;
      return map[id]||special[id]||'其他';""")
    r('saveRunPoster(); sfx(\'pick\'); return;',"""if(G.report1){notice1='仅预览 · 保存后再分享';renderPoster1();panel1='poster'}else saveRunPoster(); sfx('pick'); return;""")
    r('    updateGame(dt);\n    // 低性能设备',"""    if(v46ClassicEnabled())loop1(rawDt);else updateGame(dt);
        // 低性能设备""")
    r('  drawAll();\n  requestAnimationFrame(frame);',"""  const paintStart=performance.now();
      drawAll();layer1();
      if(G&&G.metrics1){G.metrics1.paint+=performance.now()-paintStart;if(MODE==='paused')G.metrics1.pause+=rawDt}
      requestAnimationFrame(frame);""")
    r('function sfx(n){','function sfx(n){if(prefs1.silent)return;')
    r('function bgmVol(){','function bgmVol(){if(prefs1.noMusic||document.hidden)return 0;')
    r('function vibrate(ms){','function vibrate(ms){if(prefs1.noBuzz)return;')
    r("const cur = e.data.current; V42_CLOUD_REV = cur.revision || 0;", """const cur=e.data.current;
              const remote=cur.save||{},local=loadProf();
              const ask='存档存在冲突。设备 '+(local.totalRuns||0)+' 局 / G'+(local.gold||0)+'，云端 '+(remote.totalRuns||0)+' 局 / G'+(remote.gold||0)+'。确认保留已解锁项并合并？取消将暂停上传。';
              if(!window.confirm||!window.confirm(ask))return {ok:false,error:'保留本地与云端，未合并'};
              V42_CLOUD_REV=cur.revision||0;""")
    r('if(!s.ads.reviveUsed && !s.deathDenied){','if(adsTest1 && !s.ads.reviveUsed && !s.deathDenied){')
    r("const r = v46DailyAdRect(), d =", "if(!adsTest1)return; const r = v46DailyAdRect(), d =")
    r("if(H<700)return; const r = v46EndAdRect();","if(!adsTest1||H<700)return; const r = v46EndAdRect();")
    r('if(s.chestAd && !s.chestAd.used','if(adsTest1 && s.chestAd && !s.chestAd.used')
    for n in ['Daily','Chest','End']:r('pointInRect(p, v46'+n+'AdRect())','adsTest1 && pointInRect(p, v46'+n+'AdRect())')
    r("function v46OpenAdModal(slot, onDone, opts){","function v46OpenAdModal(slot, onDone, opts){if(!adsTest1)return false;")
    r("function v46OpenMenuAdModal(slot, onDone, opts){","function v46OpenMenuAdModal(slot, onDone, opts){if(!adsTest1)return false;")
    r('const monitorBonus=.30;', 'const adsTest1=false,monitorBonus=.30;')
    r("if(opt.pop !== false){", """if(opt.pop!==false && mergeDamage1(e,d,weakHit,crit)){""")
    r("text: (weakHit ? '弱点 ' : '') + Math.round(d)", "text:(weakHit?'弱点 ':'')+Math.round(d),bucket:e.float1")
    r("drawClassicControls(p,W<620);","""drawClassicControls(p,W<620);
      if(!lowFx()&&!AUTO_LOW&&G.edgeUntil>G.t){ctx.save();ctx.strokeStyle='#FFB034';ctx.lineWidth=10;ctx.strokeRect(4,4,W-8,H-8);ctx.restore()}""")
    r('g.dead = true;\n      gainXp(g.xp);','g.dead = true;if(!G.firstXP)G.firstXP=G.t;\n      gainXp(g.xp);')
    r("w*.48,'#8EE3B7'","w*.48,G.firstXP&&G.t-G.firstXP<1?'#FFE244':'#8EE3B7'")
    r("e.spT = 3.6;\n        G.hazards.push({ x:p.x, y:p.y, r:96", """if(v46ClassicEnabled()&&G.t>195&&blocked1(p,96)&&!e.retrySlam){e.spT=.5;e.retrySlam=true;continue}
            if(e.retrySlam&&blocked1(p,96)){e.retrySlam=false;e.spT=1.2;continue}
            e.retrySlam=false;e.spT = 3.6;
            G.hazards.push({kind:'slam1', x:p.x, y:p.y, r:96""")
    r('    // 中心准星 + 倒计时感叹号',"""    if(h.kind==='slam1'||h.kind==='report1'){
          ctx.save();ctx.globalAlpha=.48;ctx.strokeStyle='#632035';ctx.lineWidth=3;ctx.setLineDash([]);
          ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,Math.PI*2);ctx.clip();
          for(let j=-2*h.r;j<2*h.r;j+=19){ctx.beginPath();ctx.moveTo(h.x+j-h.r,h.y-h.r);ctx.lineTo(h.x+j+h.r,h.y+h.r);ctx.stroke()}
          ctx.restore();
          if(h.kind==='report1'){ctx.strokeStyle='#8F192D';ctx.lineWidth=3;ctx.beginPath();ctx.arc(h.x,h.y,h.r*(1-k),0,6.284);ctx.stroke()}
        }
        // 中心准星 + 倒计时感叹号""")
    r('r:B.bomb.r, t:0','kind:"report1",r:B.bomb.r, t:0')
    r('  paceWarnings();','  overlay1();paceWarnings();')
    r("if(G.hitFlash > 0){ ctx.fillStyle", "if(G.hitFlash > 0&&!lowFx()&&!AUTO_LOW){ ctx.fillStyle")
    r("ctx.fillText(q.glyph, 0, 1);", """ctx.strokeStyle='#6C162D';ctx.lineWidth=2;ctx.strokeText(q.glyph,0,1);ctx.fillText(q.glyph, 0, 1);""")
    r("if(!text||m.life<=0) continue;", """if(!text||m.life<=0) continue;
        if(G.pace&&G.pace.until>G.t&&/文件投掷|年终清算|点名/.test(text))continue;""")
    r("g.acc1-=step;updateGame(step);", "g.prevCam1={x:g.cam.x,y:g.cam.y};g.acc1-=step;updateGame(step);")
    r("ctx.translate(W/2 - G.cam.x + shx, H/2 - G.cam.y + shy);","""const mix=G.prevCam1&&MODE==='playing'?clamp(1-G.acc1*30,0,1):0;
      ctx.translate(W/2 - G.cam.x + shx + (mix?(G.cam.x-G.prevCam1.x)*mix:0), H/2 - G.cam.y + shy+(mix?(G.cam.y-G.prevCam1.y)*mix:0));""")
    r("G.charge>=1?'移动半秒释放 · ':''","G.charge>=1?'移动半秒释放 · ':flowLevel()?'蓄力 '+Math.floor((G.charge||0)*100)+'% · ':''")
    r("G.pendingSince<30&&G.pendingLv>1","G.pendingSince!=null&&G.pendingSince<30&&G.pendingLv>1")
    r("G.pendingLv > 0 && v4616TutorialActiveFor('levelup')","G.pendingLv > 0 && !prefs1.autoPick && v4616TutorialActiveFor('levelup')")
    r("ctx.fillText(def.name + ' · ' + (evo ?", "ctx.fillText(v4616WeaponDisplayName(w.id) + ' · ' + (evo ?")
    r("desc += ' ｜ 进化：' + EVO[w.id].needTxt;", "desc='进化 '+EVO[w.id].name+' · 武器 '+lv+'/'+def.maxLvl+' · '+EVO[w.id].needTxt+' '+Math.min(3,p.passives[EVO[w.id].need]||0)+'/3';")
    r("wNameMap[k] || ({hype_burst:'连杀爆发',facility:'设施',rage:'绷不住'})[k] || '其他'","v4616WeaponDisplayName(k)")
    r("['收集金币', 'G' + G.gold]", "['入账 / 复活','G'+(G.banked||0)+' / '+(G.reviveCount||0)+' 次']")
    r("if(v46EndFieldsList.length) fields.unshift", "if(G.report1)fields.push(['局编号',G.report1.runId]);if(v46EndFieldsList.length) fields.unshift")
    r("b.cast = { type:'file', t:0, dur:0.", "b.cast = { type:'file', ang:baseAng,t:0, dur:0.")
    r("cast.type==='file'?'文件投掷 · 可打断'", "cast.type==='file'?'扇形投掷 · 横向躲避'")
    r("for(let i=-1;i<=1;i++)ray", "for(let i=-(c.dirs-1)/2;i<=(c.dirs-1)/2;i++)ray")
    r(" && b.atkGap <= 0){", " && b.atkGap <= 0 && (!b.v46Classic||(!b.cast&&!G.hazards.some(h=>!h.done)))){")
    r("localStorage.setItem(v42BestKey(), JSON.stringify(nb));","try{localStorage.setItem(v42BestKey(),JSON.stringify(nb))}catch(_){saveIssue1=true}")
    r('if(old && old !== next) localStorage.setItem(bak, old);','if(old && old!==next)try{localStorage.setItem(bak,old)}catch(_){saveIssue1=true}')
    r("if(cloud.exists && cloud.save){", """if(cloud.exists && cloud.save){
        const other=cloud.save;
        if(localStorage.getItem(v42DirtyKey())==='1'&&(local.totalRuns||local.gold)&&
           (local.gold!==other.gold||local.totalRuns!==other.totalRuns)&&
           (!window.confirm||!window.confirm('设备 '+(local.totalRuns||0)+' 局 G'+(local.gold||0)+' / 云端 '+(other.totalRuns||0)+' 局 G'+(other.gold||0)+'。确认合并进度？取消时保留两份。'))){
          V42_CLOUD_REV=-1;conflict1=v42ScopeId();return;
        }""")
    r("if(!V42_ACCOUNT.accessToken) return { ok:false, error:'未登录云端账号' };", "if(conflict1===v42ScopeId())return {ok:false,error:'进度冲突，重新登录后确认合并'};if(!V42_ACCOUNT.accessToken) return { ok:false, error:'未登录云端账号' };")
    r("PROF = v42MergeProf(local, cloud.save);","conflict1=null;PROF = v42MergeProf(local, cloud.save);")
    r("setTimeout(function(){ try{ ensureAllAtlases(); }catch(e){} }, 900);","// Secondary atlases load when the character is first rendered.")
    r("CHAR_LOAD.lastErr = 'atlas:' + cid;", "CHAR_LOAD.lastErr = 'atlas:' + cid;setTimeout(()=>{if(CHAR_ATLAS[cid]?.img===im)delete CHAR_ATLAS[cid]},6000);")
    r('清算 · 沿绿色缺口移动 ','清算 9 发 · 沿箭头闪避 ')
    r('overlay1();paceWarnings();','overlay1();paceWarnings();if(G&&G.boss&&G.boss.v46FinalCast)return;')
    r('if(!text||m.life<=0) continue;', '''if(!text||m.life<=0) continue;
    if(G.pace&&/年终清算|清算结束|打断文件|文件投掷|文件已撕碎|扇形投掷|最终清算/.test(text))continue;''')
    r('if(b&&G.pace&&G.pace.until>G.t)goal=', 'if(b&&!b.v46FinalCast&&G.pace&&G.pace.until>G.t)goal=')
    r('if(b.v46Classic){\n    G.hazards=[];', 'if(b.v46Classic){\n    G.pace.until=0;G.hazards=[];')
    r("function drawPriorityMessage(){","function drawPriorityMessage(){if(G.boss&&G.boss.v46FinalCast)return;")
    return html
