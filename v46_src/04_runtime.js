/* ==========================================================================
 * V4.6.0 留存专项改造 —— 04_runtime.js
 * 运行时包装器、输入捕获、生命周期埋点、测试 API
 * 设计：不重写 V4.5 逻辑，只对全局入口做可回退的增量包装
 * ========================================================================== */
const V46_ORIG = {};
window.V46_ORIG = V46_ORIG;

/* ---------- 工具：找到可包装的全局函数 ---------- */
function v46Wrap(name){
  const orig = window[name] || v46Binding(name);
  if(orig) V46_ORIG[name] = orig;
  return orig;
}
// Static bindings also work on hosts without dynamic code evaluation.
function v46Assign(name, fn){ v46Binding(name,fn); window[name]=fn; }
function v46Binding(name,fn){
  switch(name){
    case 'startGame': if(fn) startGame=fn; return startGame;
    case 'updatePlayer': if(fn) updatePlayer=fn; return updatePlayer;
    case 'updateGame': if(fn) updateGame=fn; return updateGame;
    case 'playerDie': if(fn) playerDie=fn; return playerDie;
    case 'gainXp': if(fn) gainXp=fn; return gainXp;
    case 'addGold': if(fn) addGold=fn; return addGold;
    case 'spawnEnemy': if(fn) spawnEnemy=fn; return spawnEnemy;
    case 'spawnProj': if(fn) spawnProj=fn; return spawnProj;
    case 'wStat': if(fn) wStat=fn; return wStat;
    case 'fireWeapon': if(fn) fireWeapon=fn; return fireWeapon;
    case 'damageEnemy': if(fn) damageEnemy=fn; return damageEnemy;
    case 'killEnemy': if(fn) killEnemy=fn; return killEnemy;
    case 'hurtPlayer': if(fn) hurtPlayer=fn; return hurtPlayer;
    case 'rollChoices': if(fn) rollChoices=fn; return rollChoices;
    case 'choiceDelta': if(fn) choiceDelta=fn; return choiceDelta;
    case 'choiceView': if(fn) choiceView=fn; return choiceView;
    case 'chooseUpgrade': if(fn) chooseUpgrade=fn; return chooseUpgrade;
    case 'openChest': if(fn) openChest=fn; return openChest;
    case 'drawPlayer': if(fn) drawPlayer=fn; return drawPlayer;
    case 'updateBoss': if(fn) updateBoss=fn; return updateBoss;
    case 'winGame': if(fn) winGame=fn; return winGame;
    case 'drawAll': if(fn) drawAll=fn; return drawAll;
    case 'cardRects': if(fn) cardRects=fn; return cardRects;
    case 'drawLevelUp': if(fn) drawLevelUp=fn; return drawLevelUp;
    case 'slipperSprite': if(fn) slipperSprite=fn; return slipperSprite;
    case 'updateProjs': if(fn) updateProjs=fn; return updateProjs;
    case 'endTabRects': if(fn) endTabRects=fn; return endTabRects;
    case 'drawEndScreen': if(fn) drawEndScreen=fn; return drawEndScreen;
    case 'v45DrawResult': if(fn) v45DrawResult=fn; return v45DrawResult;
    case 'drawRetentionSimpleHUD': if(fn) drawRetentionSimpleHUD=fn; return drawRetentionSimpleHUD;
    case 'skillBtnRect': if(fn) skillBtnRect=fn; return skillBtnRect;
    case 'v45MapLayout': if(fn) v45MapLayout=fn; return v45MapLayout;
    case 'v45DetailBuildRects': if(fn) v45DetailBuildRects=fn; return v45DetailBuildRects;
    case 'v45DetailLayoutContent': if(fn) v45DetailLayoutContent=fn; return v45DetailLayoutContent;
    case 'v45DrawDetailContent': if(fn) v45DrawDetailContent=fn; return v45DrawDetailContent;
    case 'v45DrawMobileDetail': if(fn) v45DrawMobileDetail=fn; return v45DrawMobileDetail;
    case 'v45RushBossDefeated': if(fn) v45RushBossDefeated=fn; return v45RushBossDefeated;
    case 'v45BeginRush': if(fn) v45BeginRush=fn; return v45BeginRush;
    case 'v45RushSaveSnapshot': if(fn) v45RushSaveSnapshot=fn; return v45RushSaveSnapshot;
    case 'v45RushFinishRun': if(fn) v45RushFinishRun=fn; return v45RushFinishRun;
    case 'v45DungeonGenRooms': if(fn) v45DungeonGenRooms=fn; return v45DungeonGenRooms;
    case 'v45DungeonRoomCfg': if(fn) v45DungeonRoomCfg=fn; return v45DungeonRoomCfg;
    case 'v45DungeonSaveSnapshot': if(fn) v45DungeonSaveSnapshot=fn; return v45DungeonSaveSnapshot;
    case 'v45BeginDungeon': if(fn) v45BeginDungeon=fn; return v45BeginDungeon;
    case 'v45DungeonLoadRoom': if(fn) v45DungeonLoadRoom=fn; return v45DungeonLoadRoom;
    case 'v45DungeonRoomWon': if(fn) v45DungeonRoomWon=fn; return v45DungeonRoomWon;
    case 'v45DungeonAdvanceRoom': if(fn) v45DungeonAdvanceRoom=fn; return v45DungeonAdvanceRoom;
    case 'v45DrawOverlay': if(fn) v45DrawOverlay=fn; return v45DrawOverlay;
    case 'v45OverlayClick': if(fn) v45OverlayClick=fn; return v45OverlayClick;
    case 'v45OverlayPrimaryAction': if(fn) v45OverlayPrimaryAction=fn; return v45OverlayPrimaryAction;
    case 'v45BeginStage': if(fn) v45BeginStage=fn; return v45BeginStage;
    case 'v46OpenFateModal': if(fn) v46OpenFateModal=fn; return v46OpenFateModal;
    case 'v46ChooseFate': if(fn) v46ChooseFate=fn; return v46ChooseFate;
    case 'v46OpenAdModal': if(fn) v46OpenAdModal=fn; return v46OpenAdModal;
    case 'v46AdCancel': if(fn) v46AdCancel=fn; return v46AdCancel;
    case 'drawHUD': if(fn) drawHUD=fn; return drawHUD;
    case 'useSkill': if(fn) useSkill=fn; return useSkill;
    case 'initAudio': if(fn) initAudio=fn; return initAudio;
    case 'bossWeak': if(fn) bossWeak=fn; return bossWeak;
  }
}

/* 保存原始引用（供 02_systems.js 的复活/放弃流程直接调用） */
['startGame','updateGame','updatePlayer','updateProjs','playerDie','gainXp','addGold','killEnemy','damageEnemy','hurtPlayer','spawnEnemy','spawnProj','fireWeapon','wStat','rollChoices','choiceDelta','choiceView','chooseUpgrade','openChest','drawAll','drawPlayer','drawHUD','useSkill','initAudio','skillBtnRect','bossWeak'].forEach(function(n){
  const f = v46Wrap(n); if(f) V46_ORIG[n] = f;
});

/* ---------- V4.6 击杀后处理 ---------- */
function v46OnEnemyKilled0(e){
  const s = v46State(); if(!s || !G || !e) return;
  if(e.v46TutorialElite){
    e.v46TutorialElite = false; s.flags.eliteKilled = true;
    try{ G.chests.push({ x:e.x, y:e.y, type:'rare', t:0, dead:false }); }catch(err){}
    v46Toast('新手精英已击败：掉出稀有宝箱！', '#FF9F1C');
  }
  if(e.v46PropElite){
    e.v46PropElite = false; G.gold = (G.gold || 0) + 5;
    pushTextSafe(e.x, e.y - 20, '文件柜精英奖励 +G5', '#FFD23F', 15);
  }
  if(e.v46StolenXp && e.v46StolenXp > 0){
    const total = Math.round(e.v46StolenXp), n = Math.min(6, Math.max(1, Math.ceil(total / 2)));
    for(let i = 0; i < n; i++){
      G.gems.push({ x:e.x + rnd(-18, 18), y:e.y + rnd(-18, 18), vx:rnd(-60, 60), vy:rnd(-60, 60), xp:Math.max(1, Math.round(total / n)), r:6, big:false });
    }
    pushTextSafe(e.x, e.y - 28, '夺回被偷经验 ×' + total, '#C084FC', 14);
  }
  const mods = v46FateMods();
  if(mods.yearEnd && (e.elite || e.boss)){
    const bonus = 6 + Math.round((e.xp || 1) * 0.25);
    G.gold = (G.gold || 0) + bonus;
    pushTextSafe(e.x, e.y - 30, '年终奖 +G' + bonus, '#FFD23F', 16);
  }
  const scamL = s.build.scam || 0;
  if(scamL >= 2 && Math.random() < 0.35){
    try{ G.coinDrops.push({ x:e.x + rnd(-16, 16), y:e.y + rnd(-16, 16), v:2 + scamL, t:0, dead:false }); }catch(err){}
  }
  if(scamL >= 3){ G.gold = (G.gold || 0) + 2; const p = G.player; if(p && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1); }
  if(e.v46EvtId && typeof v46EventOnKill === 'function') v46EventOnKill(e);
}

/* ---------- 包装 1：startGame ---------- */
if(V46_ORIG.startGame){
  v46Assign('startGame', function(){
    const res = V46_ORIG.startGame.apply(this, arguments);
    try{
      if(typeof G !== 'undefined' && G && G.player && !G.v46){
        v46OnRunStart(G, G.v45 ? 'v45' : 'classic');
        if(G.v46){
          v46AnalyticsTrack('game_start', { mode:G.v46.mode, tutorial:!!G.v46.tutorialActive });
        }
      }
    }catch(err){ console.warn('[V4.6 startGame hook]', err); }
    return res;
  });
}

/* ---------- 包装 1.5：updatePlayer（V4.6.10 走路动画放慢并与实际移速同步） ---------- */
if(V46_ORIG.updatePlayer && typeof V46_WALK_ANIM !== 'undefined'){
  v46Assign('updatePlayer', function(dt){
    const p = (typeof G !== 'undefined' && G) ? G.player : null;
    let prevWalk = 0, px = 0, py = 0;
    if(p){ prevWalk = p.walkT || 0; px = p.x; py = p.y; }
    const res = V46_ORIG.updatePlayer.apply(this, arguments);
    try{
      if(p && dt > 0){
        if(p.moving){
          const cfg = V46_WALK_ANIM;
          const moved = Math.hypot(p.x - px, p.y - py);
          const speed = moved / dt;
          const ratio = Math.max(cfg.minRatio, Math.min(cfg.maxRatio, speed / cfg.baseSpeed));
          // 原逻辑固定每秒 +1，风火轮约 4.8 圈/秒且无视加速/减速；改为按实际移速 × 基础倍率推进动画相位
          p.walkT = prevWalk + dt * ratio * cfg.rate;
          p.v46WalkAnim = { speed: Number(speed.toFixed(1)), ratio: Number(ratio.toFixed(2)), phaseRate: Number((ratio * cfg.rate).toFixed(3)) };
        } else {
          p.walkT = prevWalk;
          p.v46WalkAnim = null;
        }
      }
    }catch(err){}
    return res;
  });
}

/* ---------- 包装 2：updateGame ---------- */
if(V46_ORIG.updateGame){
  v46Assign('updateGame', function(dt){
    try{
      const s = v46State();
      if(s){
        if(s.paused || s.modal) return; // 命运卡 / 事件选择之外的所有 V4.6 弹窗：全冻结
        const wasPlaying = (typeof MODE !== 'undefined' && MODE === 'playing');
        if(wasPlaying){
          const cont = v46Update(dt);
          if(cont === false || s.paused || s.modal) return;
          if(typeof MODE !== 'undefined' && MODE !== 'playing') return; // 本帧因升级弹窗切走
        }
      }
    }catch(err){ console.warn('[V4.6 updateGame pre]', err); }
    return V46_ORIG.updateGame.apply(this, arguments);
  });
}

/* ---------- 包装 3：playerDie（死亡 → 模拟广告复活询问） ---------- */
if(V46_ORIG.playerDie){
  v46Assign('playerDie', function(){
    try{
      const s = v46State();
      if(s){
        if(s.modal && s.modal.type === 'deathPrompt') return;
        if(!s.ads.reviveUsed && !s.deathDenied){
          if(typeof v46PromptDeath === 'function' && v46PromptDeath()) return;
        }
        if(!s.flags.firstDeath){
          s.flags.firstDeath = true;
          v46AnalyticsTrack('first_death', { mode:s.mode, t:Number(((G && G.t) || 0).toFixed(1)) });
        }
      }
    }catch(err){ console.warn('[V4.6 playerDie hook]', err); }
    const __r = V46_ORIG.playerDie.apply(this, arguments);
    try{ if(typeof MODE !== 'undefined' && MODE === 'over' && typeof v46ClassicOnFail === 'function') v46ClassicOnFail(); }catch(err){}
    return __r;
  });
}

/* ---------- 包装 4：gainXp（命运卡 / 监控区倍率） ---------- */
if(V46_ORIG.gainXp){
  v46Assign('gainXp', function(v){
    try{
      const s = v46State();
      if(s && G && G.player && typeof v === 'number'){
        const mods = v46FateMods();
        let mul = 1;
        if(s.hype && s.hype.earlyT > 0) mul *= V46_HYPE.xpMul;
        if(mods.moyu) mul *= 0.85;
        if(mods.crazy) mul *= 1.25;
        if(mods.monitor && v46InMonitor(G.player.x, G.player.y)) mul *= 1.30;
        if(mul !== 1) arguments[0] = v * mul;
      }
    }catch(err){}
    return V46_ORIG.gainXp.apply(this, arguments);
  });
}

/* ---------- 包装 5：addGold（工资翻倍 ×2 / 摸鱼许可证 -10%） ---------- */
if(V46_ORIG.addGold){
  v46Assign('addGold', function(v){
    try{
      const s = v46State();
      if(s && typeof v === 'number'){
        const mods = v46FateMods(); let m = 1;
        if(mods.salary) m *= 2;
        if(mods.license) m *= 0.9;
        if(m !== 1) arguments[0] = v * m;
      }
    }catch(err){}
    return V46_ORIG.addGold.apply(this, arguments);
  });
}

/* ---------- 包装 6：spawnEnemy（命运卡怪物修正 + 行为原型标记） ---------- */
if(V46_ORIG.spawnEnemy){
  v46Assign('spawnEnemy', function(type, x, y, extra){
    const e = V46_ORIG.spawnEnemy.apply(this, arguments);
    try{
      const s = v46State();
      if(e && s && G){
        // V4.6.12 经典模式加长：阶段附加倍率（仅普通怪，不含精英/Boss） + Boss 召唤物标记
        if(typeof v46ClassicEnabled === 'function' && v46ClassicEnabled()){
          const cc = v46ClassicState();
          if(cc && !e.elite && !e.boss){
            const mul = v46ClassicMul();
            if(mul){
              e.hp = e.maxHp = Math.max(1, Math.round(e.hp * mul.hp));
              e.dmg = Math.max(1, Math.round(e.dmg * mul.dmg));
              e.sp *= mul.sp;
              if(cc.berserkUntil && G.t < cc.berserkUntil) e.sp *= V46_CLASSIC.berserk.spMul;
            }
          }
          if(cc && cc.bossStarted && G.boss && !G.boss.dead && !e.boss) e.v46BossAdd = true;
          // 需求 13.1：经典 Boss 战普通召唤怪同时最多 8 只（超出部分直接标记死亡，不再入场）
          if(e.v46BossAdd && G.enemies){
            let addCnt = 0;
            try{
              for(let i = 0; i < G.enemies.length; i++){
                const en = G.enemies[i];
                if(en && en !== e && en.v46BossAdd && !en.dead) addCnt++;
              }
            }catch(err2){}
            if(addCnt >= 8){ e.dead = true; e.v46BossAdd = false; }
          }
        }
        const mods = v46FateMods();
        if(mods.salary) e.dmg = Math.max(1, Math.round(e.dmg * 1.12));
        if(mods.crazy) e.dmg = Math.max(1, Math.round(e.dmg * 1.08));
        if(mods.moyu) e.sp *= 0.88;
        if(mods.yearEnd && (e.elite || e.boss)){ e.xp = Math.max(1, Math.round((e.xp || 1) * 1.5)); e.sp *= 1.10; }
        if(!e.elite && !e.boss) v46MarkEnemyArchetype(e);
      }
    }catch(err){ console.warn('[V4.6 spawnEnemy hook]', err); }
    return e;
  });
}

/* ---------- 包装 7：spawnProj（流派弹射物缩放） ---------- */
if(V46_ORIG.spawnProj){
  v46Assign('spawnProj', function(o){
    try{
      // V4.6.7 所有拖鞋弹射物统一降速 + 降自转（含基础与流派额外弹射），让扔出去的拖鞋看得清
      if(o && o.type === 'slipper' && !o.v46SpeedTuned){
        o.v46SpeedTuned = true;
        o.speed = o.evo ? V46_SLIPPER_TUNING.evoSpeed : V46_SLIPPER_TUNING.speed;
        if(typeof o.vr === 'number' && o.vr !== 0) o.vr *= V46_SLIPPER_TUNING.spinMul;
      }
      const s = v46State();
      if(o && s && G && !o.v46NoScale){
        const mods = v46FateMods();
        const slB = v46BuildLevel('slipper'), kbB = v46BuildLevel('keyboard');
        if(o.type === 'slipper'){
          if(slB > 0){ o.maxDist = (o.maxDist || 260) * (1 + 0.20 * slB); o.dmg *= (1 + 0.12 * slB); o.r = (o.r || 15) + 2 * slB; if(slB >= 2) o.homing = true; }
          if(mods.slipper) o.maxDist = (o.maxDist || 260) * 1.20;
        } else if(o.type === 'key'){
          if(kbB > 0){ o.pierce = (o.pierce || 0) + kbB; o.dmg *= (1 + 0.12 * kbB); o.r = (o.r || 10) + 2 * kbB; }
        }
      }
    }catch(err){}
    return V46_ORIG.spawnProj.apply(this, arguments);
  });
}

/* ---------- 包装 8：wStat（疯狂加班流低血减 CD） ---------- */
if(V46_ORIG.wStat){
  v46Assign('wStat', function(id, L, evo){
    const st = V46_ORIG.wStat.apply(this, arguments);
    try{
      const s = v46State();
      if(s && st){
        // V4.6.1 开局「试用期狂暴」：攻速大幅提升 + 伤害 + 主武器多弹射/大范围
        if(s.hype && s.hype.earlyT > 0 && G && G.player && G.player.hp > 0){
          st.cd = Math.max(0.08, (st.cd || 1) * V46_HYPE.cdMul);
          st.dmg = (st.dmg || 1) * V46_HYPE.dmgMul;
          if(id === 'slipper' || id === 'keyboard') st.count = (st.count || 1) + 1;
          else if(id === 'horn') st.radius = (st.radius || 110) * 1.15;
          else if(id === 'bomb') st.radius = (st.radius || 100) * 1.12;
        }
        if(st && (s.build.rage || 0) >= 2 && G && G.player && G.player.hp < G.player.maxHp * 0.5){
          st.cd = st.cd * 0.8;
        }
      }
    }catch(err){}
    return st;
  });
}

/* ---------- 包装 9：fireWeapon（拖鞋成精：额外弹射拖鞋） ---------- */
if(V46_ORIG.fireWeapon){
  v46Assign('fireWeapon', function(w){
    const res = V46_ORIG.fireWeapon.apply(this, arguments);
    try{
      const s = v46State();
      if(w && w.id === 'slipper' && s && G && G.player){
        const slB = v46BuildLevel('slipper'), mods = v46FateMods();
        const extra = (slB ? [0, 1, 1, 2][slB] : 0) + (mods.slipper ? 1 : 0);
        if(extra > 0){
          const p = G.player, am = (p.areaMul || 1) * (G.rageT > 0 ? 1.35 : 1);
          const evo = !!w.evolved, rage = G.rageT > 0;
          let base = Math.random() * 6.283;
          const near = (typeof nearestEnemy === 'function') ? nearestEnemy(p.x, p.y, 900) : null;
          if(near) base = Math.atan2(near.y - p.y, near.x - p.x);
          const hypeOn = !!(s.hype && s.hype.earlyT > 0);
          const cnt = extra + (rage ? 1 : 0); // 基础弹射已由原始 fireWeapon 通过包装后的 wStat(+1) 发出，这里只补流派/命运卡额外弹射
          const st = V46_ORIG.wStat('slipper', w.lvl, evo);
          for(let i = 0; i < cnt; i++){
            const ang = base + (i - (cnt - 1) / 2) * 0.42 + rnd(-0.05, 0.05);
            let md = (250 + 6 * Math.min(8, w.lvl)) * am * (evo ? 1.25 : 1);
            if(slB > 0) md *= (1 + 0.20 * slB);
            if(mods.slipper) md *= 1.20;
            let dmg = st.dmg * (1 + 0.12 * slB) * (hypeOn ? V46_HYPE.dmgMul : 1);
            spawnProj({ type:'slipper', x:p.x, y:p.y, ang:ang, dist:0, maxDist:md, speed: evo ? 560 : 660, rot:Math.random() * 6.28, vr:(Math.random() < 0.5 ? 1 : -1) * 14, dmg:dmg, back:false, life:3.6, r:(evo ? 30 : (rage ? 19 : 15)) + (slB > 0 ? 2 * slB : 0), evo:evo, homing: evo || slB >= 2, v46NoScale:true });
          }
        }
      }
    }catch(err){ console.warn('[V4.6 fireWeapon hook]', err); }
    return res;
  });
}

/* ---------- 包装 10：damageEnemy（暴走/诈骗流增伤、键盘连锁爆炸、受击短血条） ---------- */
if(V46_ORIG.damageEnemy){
  v46Assign('damageEnemy', function(e, dmg, srcX, srcY, kb, opt){
    let critBump = 0, p = null;
    try{
      const s = v46State();
      if(e && s && G && G.player && !e.dead){
        p = G.player;
        const mods = v46FateMods();
        const rageL = s.build.rage || 0, scamL = s.build.scam || 0;
        if(rageL > 0 && p.hp < p.maxHp * 0.5) dmg *= (1 + 0.25 * rageL);
        if(scamL > 0) dmg *= (1 + Math.min(0.8, (G.gold || 0) * 0.004 * scamL));
        if(rageL >= 2 && p.hp < p.maxHp * 0.5){ critBump = 0.10; p.crit = (p.crit || 0) + critBump; }
        e.v46HpShow = 1.15;
        e._v46RageL = rageL;
      }
    }catch(err){}
    const wasAlive = !!(e && !e.dead);
    const ex = e ? e.x : 0, ey = e ? e.y : 0, baseDmg = dmg;
    let res;
    try{ res = V46_ORIG.damageEnemy.call(this, e, dmg, srcX, srcY, kb, opt); }
    finally{
      if(critBump && p) p.crit = Math.max(0, (p.crit || 0) - critBump);
    }
    try{
      const s = v46State();
      if(e && s && wasAlive && opt && opt.weapon === 'keyboard'){
        const kbL = s.build.keyboard || 0, mods = v46FateMods();
        const chance = Math.max(kbL >= 2 ? (kbL === 2 ? 0.25 : 0.50) : 0, mods.programmer ? 0.25 : 0);
        const keyProj = !!(kb === 120); // 仅键盘弹射物直击（排除进化落键群伤与炸弹，避免指数连锁）
        if(chance > 0 && keyProj && Math.random() < chance && typeof spawnBomb === 'function'){
          spawnBomb({ sx:ex, sy:ey, x:ex, y:ey, tx:ex, ty:ey, t:0, dur:0.16, dmg: baseDmg * 0.45, radius:70, glyph:'爆', mini:true });
          v46Burst(ex, ey, '#4D96FF', 8, 12);
        }
        if(s.build.rage >= 3 && G.player && G.player.hp > 0 && G.player.hp < G.player.maxHp * 0.5){
          G.player.hp = Math.min(G.player.maxHp, G.player.hp + Math.min(10, baseDmg * 0.02));
        }
      }
    }catch(err){ console.warn('[V4.6 damageEnemy hook]', err); }
    return res;
  });
}

/* ---------- 包装 11：killEnemy（首杀、精英宝箱、被偷经验归还、流派击杀收益、事件击杀） ---------- */
if(V46_ORIG.killEnemy){
  v46Assign('killEnemy', function(e){
    const s = v46State();
    const first = !!(e && !e.dead && G && s);
    const ex = e ? e.x : 0, ey = e ? e.y : 0;
    const res = V46_ORIG.killEnemy.apply(this, arguments);
    if(first){
      try{
        if(!s.flags.firstKill){
          s.flags.firstKill = true;
          v46AnalyticsTrack('first_kill', { mode:s.mode, t:Number(((G.t) || 0).toFixed(1)) });
          const p = G.player;
          if(p) p.hp = Math.min(p.maxHp, p.hp + 3);
          G.gold = (G.gold || 0) + 2;
          G.centers = G.centers || [];
          G.centers.push({ txt:'首杀！绷住了！+G2 回血+3', life:1.4, dur:1.4, color:'#FFD23F', size:28 });
          v46Ring(ex, ey, 170, '#FFD23F', 8); v46Burst(ex, ey, '#FFD23F', 18, 18);
          try{ sfx('milestone'); shake(6); }catch(err){}
        }
        v46OnEnemyKilled0(e);
        v46HypeOnKill(e);
        if(typeof v46ClassicOnKill === 'function') v46ClassicOnKill(e);
      }catch(err){ console.warn('[V4.6 killEnemy hook]', err); }
    }
    return res;
  });
}

/* ---------- 包装 12：hurtPlayer（摸鱼许可证闪避、监控区增伤、摸鱼流站撸减伤与反伤） ---------- */
if(V46_ORIG.hurtPlayer){
  v46Assign('hurtPlayer', function(dmg){
    try{
      const s = v46State();
      if(!s || !G || !G.player) return V46_ORIG.hurtPlayer.apply(this, arguments);
      if(s.modal || s.deathDenied) return;
      const p = G.player;
      if(p.inv > 0) return V46_ORIG.hurtPlayer.apply(this, arguments);
      const mods = v46FateMods();
      if(mods.license && Math.random() < 0.30){
        p.inv = Math.max(p.inv || 0, 0.9);
        pushTextSafe(p.x, p.y - 30, '摸鱼许可证·闪避！', '#22C55E', 15);
        v46AnalyticsTrack('license_dodge', { mode:s.mode });
        try{ sfx('pick'); }catch(err){}
        return;
      }
      if(mods.monitor && v46InMonitor(p.x, p.y)) dmg = Math.max(1, Math.round(dmg * 1.2));
      const moyuL = s.build.moyu || 0;
      const standing = (G.idle || 0) > 0.55;
      if(moyuL >= 2 && standing) dmg = Math.max(1, Math.round(dmg * 0.75));
      const res = V46_ORIG.hurtPlayer.call(this, dmg);
      if(moyuL >= 2 && standing && G.player.hp > 0){
        const R = 140, cand = gridQuery(G.grid, p.x, p.y, R + 64).slice();
        for(let i = 0; i < cand.length; i++){
          const e = cand[i]; if(!e || e.dead) continue;
          if(dist2(e.x, e.y, p.x, p.y) < (R + e.r) * (R + e.r)){
            damageEnemy(e, dmg * 0.3 * moyuL, p.x, p.y, 120, { weapon:'moyu_reflect', hitColor:'#2ED3B7', pop:false });
          }
        }
      }
      return res;
    }catch(err){ console.warn('[V4.6 hurtPlayer hook]', err); return V46_ORIG.hurtPlayer.apply(this, arguments); }
  });
}

/* ---------- 包装 13：rollChoices / choiceDelta / choiceView / chooseUpgrade ---------- */
if(V46_ORIG.rollChoices){
  v46Assign('rollChoices', function(){
    const res = V46_ORIG.rollChoices.apply(this, arguments);
    try{
      const s = v46State();
      if(s && Array.isArray(res) && G && G.player){
        const hasBuild = res.some(function(c){ return c && c.kind === 'v46build'; });
        const lv = G.player.level || 1;
        if(!hasBuild && res.length && lv >= 2 && Math.random() < 0.6){
          const idxs = [];
          for(let i = 0; i < res.length; i++){ if(res[i] && (res[i].kind === 'psv' || res[i].kind === 'wup')) idxs.push(i); }
          if(idxs.length){
            const tmp = []; v46RollBuildChoices(tmp, 1);
            if(tmp.length) res[idxs[Math.floor(Math.random() * idxs.length)]] = tmp[0];
          }
        }
        // 若旧逻辑没有填满（极少见），补满流派卡
        if(res.length < 3) v46RollBuildChoices(res, 3);
      }
    }catch(err){ console.warn('[V4.6 rollChoices hook]', err); }
    return res;
  });
}
if(V46_ORIG.choiceDelta){
  v46Assign('choiceDelta', function(c){
    if(c && c.kind === 'v46build'){ try{ return v46BuildChoiceDelta(c); }catch(err){} }
    return V46_ORIG.choiceDelta.apply(this, arguments);
  });
}
if(V46_ORIG.choiceView){
  v46Assign('choiceView', function(c){
    if(c && c.kind === 'v46build'){ try{ return v46BuildChoiceView(c); }catch(err){} }
    return V46_ORIG.choiceView.apply(this, arguments);
  });
}
if(V46_ORIG.chooseUpgrade){
  v46Assign('chooseUpgrade', function(i){
    try{
      const s = v46State();
      const c = G && G.choices && G.choices[i];
      if(s && c && c.kind === 'v46build') v46GrantBuild(c.id);
      const res = V46_ORIG.chooseUpgrade.apply(this, arguments);
      if(s){
        if(!s.flags.firstUpgrade){
          s.flags.firstUpgrade = true;
          v46AnalyticsTrack('first_upgrade', { mode:s.mode, t:Number(((G.t) || 0).toFixed(1)), kind:c ? c.kind : 'unknown' });
        }
        v46AnalyticsTrack('upgrade_pick', { kind:c ? c.kind : 'unknown', id:c ? c.id : '', level:G && G.player ? G.player.level : 0 });
      }
      return res;
    }catch(err){ console.warn('[V4.6 chooseUpgrade hook]', err); return V46_ORIG.chooseUpgrade.apply(this, arguments); }
  });
}

/* ---------- 包装 14：openChest（开箱后给一个短暂模拟广告额外奖励入口） ---------- */
if(V46_ORIG.openChest){
  v46Assign('openChest', function(c){
    const res = V46_ORIG.openChest.apply(this, arguments);
    try{
      const s = v46State();
      if(s && G && typeof MODE !== 'undefined' && MODE === 'playing'){
        s.chestAd = { life:6, dur:6, used:false };
      }
    }catch(err){}
    return res;
  });
}

/* ---------- 包装 15：drawPlayer（在世界层、玩家之前画 V4.6 物件/事件/怪物标识） ---------- */
function v46DrawSlipperTrails(){
  try{
    if(typeof G === 'undefined' || !G || !G.projs || typeof ctx === 'undefined') return;
    const cfg = V46_SLIPPER_TUNING;
    if(!cfg || !cfg.trail) return;
    for(let i = 0; i < G.projs.length; i++){
      const pr = G.projs[i];
      if(!pr || pr.dead || pr.type !== 'slipper') continue;
      let dx, dy;
      if(pr.back){ const p = G.player; dx = p.x - pr.x; dy = p.y - pr.y; }
      else { dx = Math.cos(pr.ang || 0); dy = Math.sin(pr.ang || 0); }
      const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const evo = !!pr.evo;
      const col = evo ? '#FF9F1C' : '#FFD23F';
      const len = evo ? cfg.trailLenEvo : cfg.trailLen;
      ctx.save();
      // 背后柔光（3 层同心圆，低开销）
      ctx.fillStyle = col;
      for(let k = 0; k < 3; k++){
        ctx.globalAlpha = (evo ? 0.12 : 0.085) * (1 - k * 0.28);
        ctx.beginPath(); ctx.arc(pr.x, pr.y, (evo ? 34 : 26) - k * (evo ? 7 : 5), 0, 6.283); ctx.fill();
      }
      // 沿飞行反方向的三层速度尾迹
      ctx.lineCap = 'round'; ctx.strokeStyle = col;
      for(let t = 0; t < 3; t++){
        const tl = len * (1 - t * 0.24);
        const off = (t - 1) * (evo ? 5.2 : 4.4) * 0.55;
        ctx.globalAlpha = 0.24 - t * 0.065;
        ctx.lineWidth = (evo ? 6.2 : 5.4) - t * 1.5;
        ctx.beginPath();
        ctx.moveTo(pr.x - dx * tl + (-dy) * off, pr.y - dy * tl + dx * off);
        ctx.lineTo(pr.x - dx * 9 + (-dy) * off, pr.y - dy * 9 + dx * off);
        ctx.stroke();
      }
      ctx.restore();
    }
  }catch(err){}
}
if(V46_ORIG.drawPlayer){
  v46Assign('drawPlayer', function(){
    try{
      if(typeof G !== 'undefined' && G && G.v46 && typeof MODE !== 'undefined' && (MODE === 'playing' || MODE === 'levelup' || MODE === 'paused')){
        v46DrawSlipperTrails();
        v46DrawWorldOverlay();
      }
    }catch(err){ console.warn('[V4.6 drawWorldOverlay]', err); }
    return V46_ORIG.drawPlayer.apply(this, arguments);
  });
}

/* ---------- 包装 15.5：V4.6.12 经典 Boss 专属机制（周报轰炸 / 董事会点名 / 年终清算 / 阶段表现） ---------- */
/* 注意：基线脚本在闭包作用域内，updateBoss / winGame 不一定挂在 window 上，必须用 v46Wrap 的 eval 回退取原函数 */
(function(){
  const origUpdateBoss = (typeof updateBoss === 'function') ? updateBoss : ((typeof window.updateBoss === 'function') ? window.updateBoss : null);
  if(origUpdateBoss){
    V46_ORIG.updateBoss = origUpdateBoss;
    v46Assign('updateBoss', function(dt){
      const r = origUpdateBoss.apply(this, arguments);
      try{
        const s = v46State(), c = s && s.classic;
        if(c && c.active && c.bossStarted && G && G.boss && G.boss.v46Classic && !G.boss.dead && typeof v46ClassicBossUpdate === 'function'){
          v46ClassicBossUpdate(G.boss, dt);
        }
      }catch(err){ console.warn('[V4.6.12 updateBoss hook]', err); }
      return r;
    });
  }
})();

/* ---------- 包装 15.6：V4.6.12 winGame（记录经典通关状态与 classic_complete / classic_duration 埋点） ---------- */
(function(){
  const origWinGame = (typeof winGame === 'function') ? winGame : ((typeof window.winGame === 'function') ? window.winGame : null);
  if(origWinGame){
    V46_ORIG.winGame = origWinGame;
    v46Assign('winGame', function(){
      try{ if(typeof v46ClassicOnWin === 'function') v46ClassicOnWin(); }catch(err){ console.warn('[V4.6.12 winGame hook]', err); }
      return origWinGame.apply(this, arguments);
    });
  }
})();

/* ---------- 包装 16：drawAll（旧绘制后再叠加 V4.6 屏幕层与弹窗） ---------- */
if(V46_ORIG.drawAll){
  v46Assign('drawAll', function(){
    const r = V46_ORIG.drawAll.apply(this, arguments);
    try{
      if(typeof SPLASH !== 'undefined' && SPLASH && SPLASH.done){
        v46ModeTransitionCheck();
        v46DrawOverlayAll();
      }
    }catch(err){ console.warn('[V4.6 drawAll overlay]', err); }
    return r;
  });
}

/* ---------- 包装 16.5：V4.6.3 强化卡（升级三选一）覆盖绘制与热区 ---------- */
if(typeof v46LevelUpCardRects === 'function' && typeof v46DrawLevelUpScreen === 'function'){
  v46Assign('cardRects', function(){ return v46LevelUpCardRects(); });
  v46Assign('drawLevelUp', function(){ v46DrawLevelUpScreen(); });
}
function v46ModeTransitionCheck(){
  const s = v46State(); if(!s) return;
  if(s._lastMode !== MODE){
    if(MODE === 'win'){
      if(!s.flags.stageClear){
        s.flags.stageClear = true;
        const stage = (G && G.v45 && G.v45.cfg) ? G.v45.cfg.stageId : 'classic';
        v46AnalyticsTrack('stage_clear', { mode:s.mode, stage:stage, t:Number(((G && G.t) || 0).toFixed(1)) });
        if(s.tutorialActive && (G && G.t >= 30)) v46MarkTutorialDone();
      }
    } else if(MODE === 'over'){
      if(!s.flags.firstDeath){
        s.flags.firstDeath = true;
        v46AnalyticsTrack('first_death', { mode:s.mode, t:Number(((G && G.t) || 0).toFixed(1)) });
      }
      if(s.tutorialActive && (G && G.t >= 30)) v46MarkTutorialDone();
      try{ if(typeof v46ClassicOnFail === 'function') v46ClassicOnFail(); }catch(err){}
    }
    s._lastMode = MODE;
  }
}

/* ---------- 输入捕获：弹窗优先、宝箱/结算/菜单广告入口、技能热区 enlargement ---------- */
function v46EvtPos(e){
  try{ return (typeof canvasPos === 'function') ? canvasPos(e) : null; }catch(err){ return null; }
}
const __v46RealStopImm = Event.prototype.stopImmediatePropagation;
// V4.6.2：当 V4.6 模态浮层打开时，原版 pointerdown 处理器（先注册）可能因命中重叠热区先调 stopImmediatePropagation 把事件吞掉，
// 这里在模态激活期间放行该事件的继续传播，确保 V4.6 自己的捕获处理器能收到点击（如桌面端右上角 × 与暂停按钮重叠）。
try{
  Event.prototype.stopImmediatePropagation = function(){
    try{ if(v46GetActiveModal()) return; }catch(err){}
    return __v46RealStopImm.apply(this, arguments);
  };
}catch(err){}
function v46StopEvt(e){ try{ e.preventDefault(); if(__v46RealStopImm) __v46RealStopImm.call(e); else e.stopImmediatePropagation(); e.stopPropagation(); }catch(err){} }
// 若原版处理器在模态打开期间把 MODE 改成了暂停（误触重叠暂停热区），模态关闭后恢复战斗
function v46RecoverModalPauseHijack(){
  try{
    const s = v46State();
    if(s && !s.modal && typeof MODE !== 'undefined' && MODE === 'paused') MODE = 'playing';
  }catch(err){}
}
function v46PointerCapture(e){
  let p = null; try{ p = v46EvtPos(e); }catch(err){}
  if(!p) return;
  try{
    const modal = v46GetActiveModal();
    if(modal){
      try{ if(typeof initAudio === 'function') initAudio(); }catch(err){}
      if(modal.type === 'fate'){
        const rs = v46FateCardRects(modal.cards);
        for(let i = 0; i < rs.length; i++){
          if(pointInRect(p, rs[i])){ v46StopEvt(e); v46ChooseFate(i); v46RecoverModalPauseHijack(); return; }
        }
        v46StopEvt(e); return;
      }
      if(modal.type === 'deathPrompt'){
        const r = v46DeathPromptRects();
        if(pointInRect(p, r.accept)){ v46StopEvt(e); v46AcceptDeathAd(); return; }
        if(pointInRect(p, r.decline)){ v46StopEvt(e); v46DeclineDeathAd(); return; }
        v46StopEvt(e); return;
      }
      if(modal.type === 'ad'){
        const r = v46AdRects();
        if(pointInRect(p, r.ok)){ v46StopEvt(e); if(v46AdRemainMs() <= 0) v46AdComplete(); else v46Sfx('deny'); return; }
        if(pointInRect(p, r.cancel)){ v46StopEvt(e); v46AdCancel(); return; }
        v46StopEvt(e); return;
      }
      v46StopEvt(e); return;
    }
    // 主菜单：每日模拟广告
    if(typeof MODE !== 'undefined' && MODE === 'menu' && menuPage === 'main'){
      if(pointInRect(p, v46DailyAdRect())){
        v46StopEvt(e); try{ if(typeof initAudio === 'function') initAudio(); }catch(err){}
        v46OpenDailyAd(); return;
      }
    }
    const s = v46State(); if(!s) return;
    // 战斗内：宝箱广告入口
    if(MODE === 'playing' && !s.paused && !compactBattle() && s.chestAd && !s.chestAd.used && pointInRect(p, v46ChestAdRect())){
      v46StopEvt(e); try{ if(typeof initAudio === 'function') initAudio(); }catch(err){}
      v46OpenChestAd(); return;
    }
    // 结算页：通关双倍模拟广告
    if(MODE === 'win' && H>=700 && !s.ads.doubleClaimed && pointInRect(p, v46EndAdRect())){
      v46StopEvt(e); try{ if(typeof initAudio === 'function') initAudio(); }catch(err){}
      v46OpenDoubleAd(); return;
    }
    // 技能按钮触控热区扩大（移动端更容易按到，且不触发摇杆）
    if(MODE === 'playing' && !s.paused && G && G.player && typeof skillBtnRect === 'function' && typeof joy !== 'undefined'){
      const sb = skillBtnRect(), isSmall = (typeof window !== 'undefined' && window.innerWidth < 700);
      const rad = sb.r + 5;
      if(dist2(p.x, p.y, sb.cx, sb.cy) < rad * rad){
        v46StopEvt(e); try{ if(typeof initAudio === 'function') initAudio(); }catch(err){}
        trySkillInput('pointer');
        return;
      }
    }
  }catch(err){ console.warn('[V4.6 pointer capture]', err); }
}
// V4.6.2：让 V4.6 模态浮层优先于原版点击逻辑（否则桌面端右上角「×」会与暂停按钮重叠，被原版暂停先吞掉）
(function(){
  const __origV45Cap = (typeof v45CapturePointer === 'function') ? v45CapturePointer : null;
  window.v45CapturePointer = function(p, e){
    try{
      if(v46GetActiveModal()){ v46PointerCapture(e); return true; }
    }catch(err){}
    return __origV45Cap ? __origV45Cap(p, e) : false;
  };
})();
try{ window.addEventListener('pointerdown', v46PointerCapture, true); }catch(err){}
// 命运卡面板打开后，只有鼠标真的移动过才启用卡片悬停高亮（触摸端不启用悬停）
try{
  window.addEventListener('pointermove', function(e){
    try{
      const m = v46GetActiveModal();
      if(m && m.type === 'fate' && (!e || !e.pointerType || e.pointerType === 'mouse')) m.mouseMoved = true;
      if(!e || !e.pointerType || e.pointerType === 'mouse'){
        if(typeof v46LevelUpMarkMouse === 'function') v46LevelUpMarkMouse();
      }
    }catch(err){}
  }, true);
}catch(err){}

function v46KeyCapture(e){
  try{
    const k = String(e.key || '').toLowerCase();
    const modal = v46GetActiveModal();
    if(!modal){
      return;
    }
    if(modal.type === 'fate'){
      if(k === '1' || k === '2' || k === '3' || k === '4'){
        v46StopEvt(e); v46ChooseFate(parseInt(k, 10) - 1); return;
      }
      v46StopEvt(e); return;
    }
    if(modal.type === 'deathPrompt'){
      if(k === 'enter' || k === ' '){ v46StopEvt(e); v46AcceptDeathAd(); return; }
      if(k === 'escape'){ v46StopEvt(e); v46DeclineDeathAd(); return; }
      v46StopEvt(e); return;
    }
    if(modal.type === 'ad'){
      if(k === 'enter' || k === ' '){ v46StopEvt(e); if(v46AdRemainMs() <= 0) v46AdComplete(); return; }
      if(k === 'escape'){ v46StopEvt(e); v46AdCancel(); return; }
      v46StopEvt(e); return;
    }
  }catch(err){ console.warn('[V4.6 key capture]', err); }
}
try{ window.addEventListener('keydown', v46KeyCapture, true); }catch(err){}

/* ---------- CSS：移动端触控体验 + 微信长按菜单屏蔽 ---------- */
try{
  const st = document.createElement('style');
  st.id = 'v46-touch-guard-style';
  st.textContent = [
    'html,body{-webkit-touch-callout:none !important;-webkit-user-select:none !important;-khtml-user-select:none !important;-moz-user-select:none !important;-ms-user-select:none !important;user-select:none !important;overscroll-behavior:none;}',
    '#c,canvas{touch-action:none;-webkit-touch-callout:none !important;-webkit-user-select:none !important;-khtml-user-select:none !important;-moz-user-select:none !important;-ms-user-select:none !important;user-select:none !important;}',
    '#v42Bar,#v42Bar *,#v42Toast,.v42-chip,button{-webkit-touch-callout:none !important;-webkit-user-select:none !important;-khtml-user-select:none !important;-moz-user-select:none !important;-ms-user-select:none !important;user-select:none !important;}',
    '#v42PanelRoot,#v42PanelRoot *{-webkit-touch-callout:none !important;-webkit-user-select:none !important;-khtml-user-select:none !important;-moz-user-select:none !important;-ms-user-select:none !important;user-select:none !important;}',
    '#v42PanelRoot input,#v42PanelRoot textarea,#v42PanelRoot [contenteditable="true"]{-webkit-user-select:text !important;-moz-user-select:text !important;-ms-user-select:text !important;user-select:text !important;}'
  ].join('');
  document.head.appendChild(st);
}catch(err){}

/* ---------- 微信内置浏览器长按屏蔽：禁止 contextmenu / selectstart / 拖拽 / 复制菜单 ---------- */
function v46IsEditableTarget(t){
  try{
    if(!t) return false;
    const tag = (t.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || t.isContentEditable === true;
  }catch(err){ return false; }
}
function v46BlockNativeMenu(e){
  try{
    if(v46IsEditableTarget(e.target)) return;
    if(e.cancelable) e.preventDefault();
    e.stopPropagation();
  }catch(err){}
}
['contextmenu','selectstart','dragstart','copy','cut'].forEach(function(t){
  try{ document.addEventListener(t, v46BlockNativeMenu, {capture:true, passive:false}); }catch(err){ try{ document.addEventListener(t, v46BlockNativeMenu, true); }catch(_){} }
  try{ window.addEventListener(t, v46BlockNativeMenu, {capture:true, passive:false}); }catch(err){}
});
try{
  const canvasEl = document.getElementById('c');
  if(canvasEl){
    // 微信安卓 X5 内核长按会弹“搜一搜 / 复制”：在画布上的按住手势阻止默认选择/长按菜单
    const v46CanvasTouchGuard = function(e){
      if(e.touches && e.touches.length > 1) return;
      if(e.cancelable) e.preventDefault();
    };
    try{ canvasEl.addEventListener('touchstart', v46CanvasTouchGuard, {passive:false}); }
    catch(err){ try{ canvasEl.addEventListener('touchstart', v46CanvasTouchGuard, false); }catch(_){} }
  }
}catch(err){}

/* ---------- 生命周期：退出 / 切后台埋点 ---------- */
function v46TrackExit(reason){
  try{
    const s = v46State(); if(!s || s.flags.exit) return;
    s.flags.exit = true;
    v46AnalyticsTrack('player_exit', { mode:s.mode, reason:reason || 'pagehide', t:Number(((G && G.t) || 0).toFixed(1)), fateCount:s.fateOrder.length, buildTotal:V46_BUILD_IDS.reduce(function(a, id){ return a + (s.build[id] || 0); }, 0) });
  }catch(err){}
}
try{ window.addEventListener('pagehide', function(){ v46TrackExit('pagehide'); }); }catch(err){}
try{ document.addEventListener('visibilitychange', function(){ if(document.hidden) v46TrackExit('hidden'); }); }catch(err){}

/* ---------- 测试 API：window.__abs.v46 ---------- */
function v46BuildSnapshot(){
  const s = v46State(); if(!s) return null;
  return {
    version: V46_VERSION,
    mode: s.mode,
    tutorialActive: !!s.tutorialActive,
    moved: !!s.moved,
    fateOrder: s.fateOrder.slice(),
    fateOffers: s.fateOffers,
    fatePending: s.fatePending ? { count:(s.fatePending.cards || []).length } : null,
    nextFateT: Number((s.nextFateT || 0).toFixed(2)),
    nextEventT: Number((s.nextEventT || 0).toFixed(2)),
    build: Object.assign({}, s.build),
    event: s.event ? { id:s.event.id, status:s.event.status, t:Number(s.event.t.toFixed(2)), dur:s.event.dur, progress:s.event.progress, goal:s.event.goal, stayT:Number((s.event.stayT || 0).toFixed(2)), pickups:s.evtPickups.filter(function(pk){ return !pk.dead; }).length } : null,
    eventToast: s.eventToast ? { text:s.eventToast.text } : null,
    props: s.props.map(function(pr){ return { id:pr.id, x:Math.round(pr.x), y:Math.round(pr.y), cd:Number(Math.max(0, pr.cd).toFixed(1)), uses:pr.uses || 0 }; }),
    monitorZones: s.monitorZones.map(function(z){ return { x:Math.round(z.x), y:Math.round(z.y), r:z.r }; }),
    modal: s.modal ? s.modal.type : null,
    paused: !!s.paused,
    chestAd: s.chestAd ? { life:Number(s.chestAd.life.toFixed(1)), used:!!s.chestAd.used } : null,
    ads: Object.assign({}, s.ads),
    flags: Object.assign({}, s.flags, { _timers: undefined, eliteKilled:!!s.flags.eliteKilled }),
    timers: Object.assign({}, s.timers),
    adMock: true,
    adProvider: V46_ADS.provider,
    adBonusText: s.adBonusText || null,
    hint: (typeof v46TutorialHintText === 'function') ? v46TutorialHintText() : '',
    analyticsSource: V46_ANALYTICS.source,
    uploadStatus: V46_ANALYTICS.uploadStatus,
    hype: s.hype ? {
      active: s.hype.earlyT > 0,
      remaining: Number(Math.max(0, s.hype.earlyT).toFixed(1)),
      packs: s.hype.packs || 0,
      earlyKills: s.hype.earlyKills || 0,
      bursts: s.hype.bursts || 0,
      nextBurstAt: s.hype.nextBurstAt || 0,
      magnetBonus: s.hype.magnetBonus || 0
    } : null,
    classic: (s.classic && s.classic.active) ? {
      enabled: true,
      stage: s.classic.stage,
      stageId: s.classic.stageId,
      stageEvents: Object.keys(s.classic.stageEvents || {}),
      stageRewards: Object.assign({}, s.classic.stageRewards || {}),
      bossWarned: !!s.classic.bossWarned,
      bossStarted: !!s.classic.bossStarted,
      bossPhase: s.classic.bossPhase || 0,
      eventLock: !!s.classic.eventLock,
      berserkUntil: s.classic.berserkUntil || 0,
      lastReward: s.classic.lastReward || null
    } : null
  };
}
function v46InstallTestApi(){
  try{
    if(typeof window.__abs !== 'object' || !window.__abs) window.__abs = {};
    const A = window.__abs;
    A.v46 = {
      version: V46_VERSION,
      walkAnim: function(){ return Object.assign({}, V46_WALK_ANIM); },
      // V4.6.12 经典模式加长测试接口
      classic: function(){
        const c = v46ClassicState();
        if(!c) return { enabled:false };
        return {
          enabled:true, stage:c.stage, stageId:c.stageId, stageIndex:c.stageIndex, stageStartedAt:c.stageStartedAt,
          stageEvents:Object.assign({}, c.stageEvents), stageRewards:Object.assign({}, c.stageRewards),
          skippedEvents:c.skippedEvents.slice(), bossWarned:!!c.bossWarned, bossStarted:!!c.bossStarted, bossPhase:c.bossPhase,
          bossKilled:!!c.bossKilled, eventLock:!!c.eventLock, berserkUntil:c.berserkUntil || 0,
          eliteKills:Object.assign({}, c.eliteKills), finalWaveKilled:c.finalWaveKilled || 0, finalWaveTotal:c.finalWaveTotal || 0,
          lastReward:c.lastReward || null,
          rewardFx:c.rewardFx ? { t:Number(c.rewardFx.t.toFixed(2)), dur:c.rewardFx.dur, name:c.rewardFx.name, text:c.rewardFx.text } : null,
          rating:c.rating ? Object.assign({}, c.rating) : null,
          lowHpEvents:c.lowHpEvents || 0, dynAssist:!!c.dynAssist, dynFlow:!!c.dynFlow,
          dailyRun:!!c.dailyRun, dailyStage4:!!c.dailyStage4, dailyBoss:!!c.dailyBoss,
          stageBanner:c.stageBanner ? { title:c.stageBanner.title, sub:c.stageBanner.sub, life:Number(c.stageBanner.life.toFixed(2)) } : null
        };
      },
      classicSummary: function(){
        const c = v46ClassicState();
        if(!c) return { enabled:false };
        return {
          enabled:true, version:V46_VERSION, totalTime:V46_CLASSIC.totalTime, bossStart:V46_CLASSIC.bossStart,
          currentStage:c.stage, stageKey:c.stageId, completedStages:Object.keys(c.completedStages),
          completedEvents:Object.keys(c.stageEvents), skippedEvents:c.skippedEvents.slice(),
          stageRewards:Object.keys(c.stageRewards), bossWarned:!!c.bossWarned, bossStarted:!!c.bossStarted,
          bossPhase:c.bossPhase, bossKilled:!!c.bossKilled, completed:!!(G && G.classicCompleted),
          finishTime:(G && G.classicFinishTime) || null, runT:G ? Number((G.t || 0).toFixed(1)) : 0,
          rating:c.rating ? Object.assign({}, c.rating) : null,
          dyn:(function(){ try{ return v46ClassicDynAdj(); }catch(e){ return { dmg:1, spawn:1 }; } })(),
          endFields:(function(){ try{ return v46ClassicEndFields(!!(G && G.classicCompleted)); }catch(e){ return []; } })(),
          endRatingLine:(function(){ try{ return v46ClassicEndRatingLine(!!(G && G.classicCompleted)); }catch(e){ return ''; } })()
        };
      },
      endTab: function(){ try{ return (typeof END_TAB !== 'undefined') ? END_TAB : null; }catch(e){ return null; } },
      endTabRects: function(){ try{ return (typeof endTabRects === 'function') ? endTabRects() : null; }catch(e){ return null; } },
      poster: function(){ try{ return (typeof buildRunPoster === 'function') ? buildRunPoster() : null; }catch(e){ return null; } },
      forceClassicTime: function(t){ return (typeof v46ClassicForceTime === 'function') ? v46ClassicForceTime(t) : false; },
      debugClassicBossHp: function(pct){
        const b = G && G.boss;
        if(!b || !b.v46Classic || b.dead) return false;
        const p = Math.max(0.01, Math.min(1, Number(pct)));
        if(!(p > 0)) return false;
        b.hp = Math.max(1, Math.round(b.maxHp * p));
        return true;
      },
      debugKillBoss: function(){
        const b = G && G.boss;
        if(!b || !b.v46Classic || b.dead) return false;
        if(typeof damageEnemy === 'function') damageEnemy(b, b.maxHp * 10 + 999999, G.player.x, G.player.y, 0, { weapon:'test', hitColor:'#FF3B30' });
        if(!b.dead && typeof killEnemy === 'function') killEnemy(b);
        return !!b.dead;
      },
      getSnapshot: v46BuildSnapshot,
      state: function(){ const s = v46State(); return s ? { modal:s.modal ? s.modal.type : null, paused:!!s.paused, t:G ? Number(G.t.toFixed(2)) : 0 } : null; },
      getFates: function(){ return V46_FATES.map(function(f){ return Object.assign({}, f); }); },
      getEvents: function(){ return V46_EVENTS.map(function(e){ return Object.assign({}, e); }); },
      getBuilds: function(){ return V46_BUILD_IDS.map(function(id){ return Object.assign({ id:id }, V46_BUILDS[id]); }); },
      getProps: function(){ return V46_PROPS; },
      modality: function(){ const m = v46GetActiveModal(); return m ? m.type : null; },
      openFate: function(){ return v46OpenFateModal(); },
      chooseFate: function(i){ return v46ChooseFate(i); },
      applyFate: function(id){ return v46ApplyFate(id); },
      startEvent: function(id){ return v46StartEvent(id); },
      endEvent: function(ok, reason){ return v46EndEvent(!!ok, reason || 'test'); },
      grantBuild: function(id){ return v46GrantBuild(id); },
      useProp: function(index, force){ const s = v46State(); if(!s || !s.props[index]) return false; return v46UseProp(s.props[index], force !== false); },
      usePropById: function(id, force){ const s = v46State(); if(!s) return null; const pr = s.props.find(function(x){ return x.id === id; }); if(!pr) return false; return v46UseProp(pr, force !== false); },
      openAdModal: function(slot, durMs){ return v46OpenAdModal(slot, function(){ const s=v46State(); if(s && slot==='double'){ s.ads.doubleClaimed = true; } }, { durMs: durMs || 200 }); },
      adRemainMs: function(){ return v46AdRemainMs(); },
      adComplete: function(){ return v46AdComplete(); },
      adCancel: function(){ return v46AdCancel(); },
      finishAdNow: function(){ const m = v46GetActiveModal(); if(!m || m.type !== 'ad') return false; m.startedAt = Date.now() - (m.durMs + 50); return v46AdComplete(); },
      openChestAd: function(){ return v46OpenChestAd(); },
      openDoubleAd: function(){ return v46OpenDoubleAd(); },
      openDailyAd: function(){ return v46OpenDailyAd(); },
      acceptDeathAd: function(){ return v46AcceptDeathAd(); },
      declineDeathAd: function(){ v46DeclineDeathAd(); return true; },
      promptDeath: function(){ return v46PromptDeath(); },
      applyRevive: function(){ return v46ApplyRevive(); },
      tutorialHint: function(){ return (typeof v46TutorialHintText === 'function') ? v46TutorialHintText() : ''; },
      rects: function(){
        return {
          modal: v46GetModalRects(),
          dailyAd: v46DailyAdRect(),
          chestAd: v46ChestAdRect(),
          endAd: v46EndAdRect(),
          eventCard: v46HudEventRect(),
          hint: v46HudHintRect(),
          fateY: v46HudFateY(),
          levelUpCards: (typeof cardRects === 'function') ? cardRects() : []
        };
      },
      analytics: {
        source: V46_ANALYTICS.source,
        uploadStatus: V46_ANALYTICS.uploadStatus,
        dump: function(){ return V46_ANALYTICS.dump(); },
        summary: function(){ return V46_ANALYTICS.summary(); },
        flush: function(){ return V46_ANALYTICS.flush(); },
        reset: function(){ try{ localStorage.removeItem(V46_SAVE_KEYS.analytics); }catch(err){} V46_ANALYTICS.init(); }
      },
      resetFirstRun: function(){ try{ localStorage.removeItem(V46_SAVE_KEYS.firstRun); }catch(err){} },
      resetAdDaily: function(){ try{ localStorage.removeItem(V46_SAVE_KEYS.adDaily); }catch(err){} },
      clearChestAd: function(){ const s = v46State(); if(s) s.chestAd = null; },
      setTutorialDone: function(){ v46MarkTutorialDone(); },
      forceEventTime: function(t){ const s = v46State(); if(s) s.nextEventT = t; },
      forceFateTime: function(t){ const s = v46State(); if(s) s.nextFateT = t; },
      debugDamage: function(i, dmg){ const e = G && G.enemies && G.enemies[i]; if(!e) return false; damageEnemy(e, dmg || 9999, G.player.x, G.player.y, 120, { weapon:'keyboard', hitColor:'#4D96FF' }); return true; },
      debugHype: function(sec){ const s = v46State(); if(!s || !s.hype) return null; if(typeof sec === 'number') s.hype.earlyT = Math.max(0, sec); return { earlyT:s.hype.earlyT, packs:s.hype.packs, earlyKills:s.hype.earlyKills || 0, bursts:s.hype.bursts || 0, nextBurstAt:s.hype.nextBurstAt || 0, magnetBonus:s.hype.magnetBonus || 0 }; },
      debugEarlyStats: function(){ const s = v46State(); if(!s || !G) return null; let alive=0, hpSum=0; if(G.enemies){ for(let i=0;i<G.enemies.length;i++){ const e=G.enemies[i]; if(e && !e.dead && e.v46EarlyMob){ alive++; hpSum += e.hp; } } } return { alive:alive, avgHp: alive ? Number((hpSum/alive).toFixed(1)) : 0, enemies:G.enemies ? G.enemies.length : 0, gems:G.gems ? G.gems.length : 0 }; },
      analyticsFlushResult: function(){ return V46_ANALYTICS.flush(); }
    };
    return true;
  }catch(err){ console.warn('[V4.6 install api]', err); return false; }
}
/* ==========================================================================
 * V4.6.6 弹射物美术升级：扔出去的拖鞋重绘为高辨识度人字拖
 * 黄橙渐变鞋底 + 立体厚度 + 深蓝人字带 + 铆钉/鞋跟徽记/高光；进化「如来神拖」为红金熔岩拖鞋 + 火星光晕
 * ========================================================================== */
(function(){
  const v46HasOrig = (typeof window.slipperSprite === 'function') || (typeof slipperSprite === 'function');
  if(!v46HasOrig) return;
  function v46BuildSlipperSprite(evo){
    const S = 48, cv = document.createElement('canvas');
    cv.width = S * 2; cv.height = S * 2;
    const c = cv.getContext('2d');
    c.scale(2, 2); c.translate(S / 2, S / 2);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const solePath = function(k){
      k = k || 1;
      c.beginPath();
      c.moveTo(-17.5 * k, 0);
      c.bezierCurveTo(-17.5 * k, -5.2 * k, -13.5 * k, -8.1 * k, -7.8 * k, -8.5 * k);
      c.bezierCurveTo(-2.5 * k, -8.9 * k, 0.8 * k, -7.2 * k, 4.6 * k, -8.9 * k);
      c.bezierCurveTo(9.8 * k, -10.8 * k, 16.9 * k, -10.0 * k, 18.0 * k, -4.5 * k);
      c.bezierCurveTo(18.6 * k, -2.0 * k, 18.6 * k, 2.0 * k, 18.0 * k, 4.5 * k);
      c.bezierCurveTo(16.9 * k, 10.0 * k, 9.8 * k, 10.8 * k, 4.6 * k, 8.9 * k);
      c.bezierCurveTo(0.8 * k, 7.2 * k, -2.5 * k, 8.9 * k, -7.8 * k, 8.5 * k);
      c.bezierCurveTo(-13.5 * k, 8.1 * k, -17.5 * k, 5.2 * k, -17.5 * k, 0);
      c.closePath();
    };
    const spark = function(x, y, r, color, alpha){
      c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x + r * 0.2, y - r * 0.2, x + r, y);
      c.quadraticCurveTo(x + r * 0.2, y + r * 0.2, x, y + r);
      c.quadraticCurveTo(x - r * 0.2, y + r * 0.2, x - r, y);
      c.quadraticCurveTo(x - r * 0.2, y - r * 0.2, x, y - r);
      c.closePath(); c.fill(); c.restore();
    };
    // 进化版：外圈火焰光晕 + 火星
    if(evo){
      const gg = c.createRadialGradient(0, 0, 5, 0, 0, 24);
      gg.addColorStop(0, 'rgba(255,196,64,0.60)');
      gg.addColorStop(0.56, 'rgba(255,110,24,0.26)');
      gg.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = gg; c.beginPath(); c.arc(0, 0, 24, 0, 6.283); c.fill();
      solePath(1.08); c.fillStyle = 'rgba(255,150,20,0.25)'; c.fill();
      c.strokeStyle = 'rgba(255,214,80,0.78)'; c.lineWidth = 2.0; c.stroke();
      spark(-19.5, -13.2, 3.4, '#FFE27A', 0.95);
      spark(19.2, 10.4, 2.9, '#FFD23F', 0.9);
      spark(12.8, -18.4, 2.3, '#FFF7D6', 0.85);
      c.fillStyle = '#FFB52E';
      c.beginPath(); c.arc(-19.8, 8.0, 1.1, 0, 6.283); c.fill();
      c.beginPath(); c.arc(16.8, -14.6, 0.95, 0, 6.283); c.fill();
    }
    // 落地投影
    c.save(); c.translate(1.3, 2.2); solePath(1);
    c.fillStyle = evo ? 'rgba(70,10,0,0.34)' : 'rgba(20,12,4,0.27)'; c.fill(); c.restore();
    // 鞋底厚度（深色外底 + 描边，形成 3D 立边）
    c.save(); c.translate(0, 2.1);
    solePath(1);
    c.fillStyle = evo ? '#5B1208' : '#7A3E0E';
    c.strokeStyle = '#141414'; c.lineWidth = 3.6; c.fill(); c.stroke();
    c.save(); solePath(1); c.clip();
    c.strokeStyle = evo ? 'rgba(255,150,60,0.45)' : 'rgba(255,198,104,0.40)';
    c.lineWidth = 1.15;
    for(let ti = 0; ti < 5; ti++){
      const tx = -12 + ti * 5.2;
      c.beginPath(); c.moveTo(tx, -10.8); c.lineTo(tx + 1.8, -7.8); c.stroke();
      c.beginPath(); c.moveTo(tx + 1.8, 10.8); c.lineTo(tx + 3.6, 7.8); c.stroke();
    }
    c.restore(); c.restore();
    // 鞋面主体：黄橙渐变脚床
    const soleG = c.createLinearGradient(-15, -11, 14, 12);
    if(evo){
      soleG.addColorStop(0, '#FFF2A8'); soleG.addColorStop(0.32, '#FFBE2E');
      soleG.addColorStop(0.72, '#FF641A'); soleG.addColorStop(1, '#C41B1B');
    } else {
      soleG.addColorStop(0, '#FFEA9C'); soleG.addColorStop(0.38, '#FFC844');
      soleG.addColorStop(0.78, '#F59E0B'); soleG.addColorStop(1, '#D97A06');
    }
    solePath(1); c.fillStyle = soleG; c.fill();
    c.strokeStyle = '#141414'; c.lineWidth = 3.2; c.stroke();
    // 脚床内圈倒角
    c.save();
    solePath(0.86);
    const inG = c.createLinearGradient(-14, -8, 12, 9);
    if(evo){
      inG.addColorStop(0, 'rgba(255,250,214,0.72)'); inG.addColorStop(0.45, 'rgba(255,225,140,0.20)');
      inG.addColorStop(1, 'rgba(120,20,0,0.20)');
    } else {
      inG.addColorStop(0, 'rgba(255,252,225,0.78)'); inG.addColorStop(0.5, 'rgba(255,236,170,0.24)');
      inG.addColorStop(1, 'rgba(160,80,0,0.16)');
    }
    c.fillStyle = inG; c.fill();
    c.strokeStyle = evo ? 'rgba(110,20,0,0.45)' : 'rgba(145,75,0,0.38)';
    c.lineWidth = 1.0; c.stroke();
    c.restore();
    // 前掌防滑颗粒 + 后跟徽记
    c.save(); solePath(0.8); c.clip();
    c.fillStyle = evo ? 'rgba(110,20,0,0.22)' : 'rgba(145,75,0,0.18)';
    for(let row = -1; row <= 1; row++){
      for(let di = 0; di < 3; di++){
        c.beginPath(); c.arc(9.2 + di * 2.4, row * 3.3, 0.62, 0, 6.283); c.fill();
      }
    }
    c.restore();
    c.save(); c.translate(-10.6, 0); c.rotate(0.785);
    c.fillStyle = evo ? 'rgba(255,236,160,0.92)' : 'rgba(255,250,220,0.88)';
    c.strokeStyle = evo ? 'rgba(110,20,0,0.60)' : 'rgba(150,80,0,0.55)';
    c.lineWidth = 0.9;
    c.beginPath(); c.rect(-2.0, -2.0, 4.0, 4.0); c.fill(); c.stroke();
    c.restore();
    // 人字带（Y 型夹脚拖核心识别特征）：投影 + 深色描边 + 主带 + 亮色中缝 + 高光
    c.save(); solePath(0.95); c.clip();
    const strapBase = evo ? '#4A0D10' : '#1C3768';
    const strapLite = evo ? '#FFB42E' : '#5C8BE6';
    const strapSpec = evo ? '#FFF0A8' : '#B9D4FF';
    const yPath = function(){
      c.beginPath();
      c.moveTo(9.6, 0);
      c.quadraticCurveTo(3.0, -1.4, -2.0, -8.6);
      c.moveTo(9.6, 0);
      c.quadraticCurveTo(3.0, 1.4, -2.0, 8.6);
    };
    c.save(); c.translate(0.5, 1.0); yPath(); c.strokeStyle = 'rgba(0,0,0,0.30)'; c.lineWidth = 5.6; c.stroke(); c.restore();
    yPath(); c.strokeStyle = '#101010'; c.lineWidth = 5.8; c.stroke();
    yPath(); c.strokeStyle = strapBase; c.lineWidth = 4.2; c.stroke();
    yPath(); c.strokeStyle = strapLite; c.lineWidth = 2.0; c.stroke();
    yPath(); c.strokeStyle = strapSpec; c.lineWidth = 0.8; c.stroke();
    // 夹脚趾柱
    c.beginPath(); c.arc(9.6, 0, 3.3, 0, 6.283); c.fillStyle = '#101010'; c.fill();
    c.beginPath(); c.arc(9.6, 0, 2.4, 0, 6.283); c.fillStyle = strapBase; c.fill();
    c.beginPath(); c.arc(9.6, 0, 1.5, 0, 6.283); c.fillStyle = evo ? '#FFD23F' : '#6C9EF0'; c.fill();
    c.beginPath(); c.arc(9.0, -0.7, 0.7, 0, 6.283); c.fillStyle = 'rgba(255,255,255,0.90)'; c.fill();
    // 两侧固定铆钉
    [-1, 1].forEach(function(sgn){
      const rx = -2.0, ry = sgn * 8.35;
      c.beginPath(); c.arc(rx, ry, 2.0, 0, 6.283); c.fillStyle = '#101010'; c.fill();
      c.beginPath(); c.arc(rx, ry, 1.35, 0, 6.283); c.fillStyle = evo ? '#FFD23F' : '#F7E3A1'; c.fill();
      c.beginPath(); c.arc(rx - 0.35, ry - 0.35, 0.5, 0, 6.283); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
    });
    c.restore();
    // 鞋沿高光
    c.save();
    c.beginPath(); c.moveTo(-13.5, -6.4); c.quadraticCurveTo(-9, -8.3, -4.2, -7.9);
    c.strokeStyle = 'rgba(255,255,255,0.72)'; c.lineWidth = 1.35; c.stroke();
    c.beginPath(); c.moveTo(7.6, -8.2); c.quadraticCurveTo(12.5, -9.5, 15.7, -6.6);
    c.strokeStyle = 'rgba(255,255,255,0.60)'; c.lineWidth = 1.2; c.stroke();
    c.restore();
    return { cv: cv, S: S, v466: true };
  }
  v46Assign('slipperSprite', function(evo){
    const key = evo ? 's:1' : 's:0';
    let o = PROJ_SPR[key];
    if(o && o.v466) return o;
    o = v46BuildSlipperSprite(!!evo);
    PROJ_SPR[key] = o;
    return o;
  });
})();

/* ==========================================================================
 * V4.6.9 拖鞋单向飞击：飞到射程尽头直接消散，不再回头；文案同步
 * ========================================================================== */
if(V46_ORIG.updateProjs){
  v46Assign('updateProjs', function(dt){
    const res = V46_ORIG.updateProjs.apply(this, arguments);
    try{
      const cfg = (typeof V46_SLIPPER_TUNING !== 'undefined') ? V46_SLIPPER_TUNING : null;
      if(cfg && cfg.noReturn && typeof G !== 'undefined' && G && G.projs && G.projs.length){
        let w = 0, killed = 0;
        for(let i = 0; i < G.projs.length; i++){
          const pr = G.projs[i];
          if(!pr) continue;
          if(!pr.dead && pr.type === 'slipper' && pr.back){
            // 原版逻辑在达到 maxDist 的瞬间把 back 置 true（并在此时触发声波拖鞋羁绊）；这里直接让拖鞋消散，绝不进入回飞阶段
            pr.dead = true; pr.v46Ended = true; killed++;
            try{ burst(pr.x, pr.y, pr.evo ? '#FF9F1C' : '#FFD23F', 4, 9); }catch(e){}
          }
          if(!pr.dead){ G.projs[w++] = pr; }
          else if(pr.v46Ended){
            try{
              if(pr.hit) pr.hit.clear();
              if(pr.lastHit) pr.lastHit.clear();
              if(typeof POOL !== 'undefined' && POOL && POOL.projs && POOL.projs.length < 420) POOL.projs.push(pr);
            }catch(e){}
          }
        }
        G.projs.length = w;
      }
    }catch(err){}
    return res;
  });
}

window.__v46InstallApi = v46InstallTestApi;
try{ if(window.__abs) v46InstallTestApi(); }catch(err){}