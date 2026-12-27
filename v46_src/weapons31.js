/* ==================== V4.6.31：新武器「订书机连射」「续命美式」与命中特效 ==================== */
/* 所有视觉随机数均由确定性 hash 生成，绝不在 draw 阶段消耗战斗 RNG。 */
const fx31State = { owner: null, list: [], sound: {} };
function rnd31(seed){
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function fx31Reset(){
  if(fx31State.owner !== G || !fx31State.list){
    if(fx31State.owner !== G){ fx31State.list = []; fx31State.sound = {}; }
    fx31State.owner = G;
  }
}
function fx31Add(o){
  if(typeof G === 'undefined' || !G) return;
  fx31Reset();
  const cap = (typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx()) ? 14 : 42;
  while(fx31State.list.length >= cap) fx31State.list.shift();
  o.t = G.clock;
  o.dur = o.dur || 0.22;
  fx31State.list.push(o);
}
function sound31(kind, index){
  try{
    if(typeof AC === 'undefined' || !AC || muted || prefs1.silent || sfxVol() <= 0) return;
    fx31Reset();
    const key = kind === 'stapleHit' || kind === 'staple' ? 'staple' : 'coffee';
    const gap = kind === 'coffeeHit' ? 0.085 : 0.07;
    if(G.clock - (fx31State.sound[key] ?? -9) < gap) return;
    fx31State.sound[key] = G.clock;
    if(kind === 'staple'){
      tone(1240 + (index % 3) * 80, 540, 0.038, 'square', 0.036);
      tone(190, 74, 0.075, 'triangle', 0.07, 0.012);
      rush29(0.06, 4300, 1050, 0.105);
    } else if(kind === 'stapleHit'){
      tone(1760, 820, 0.052, 'triangle', 0.048);
      tone(260, 96, 0.058, 'square', 0.036, 0.008);
      rush29(0.05, 5200, 1400, 0.10);
    } else if(kind === 'coffee'){
      tone(228, 92, 0.11, 'sine', 0.075);
      rush29(0.11, 560, 1800, 0.085);
    } else {
      rush29(0.18, 2700, 760, 0.13);
      tone(150, 72, 0.095, 'sine', 0.055, 0.03);
    }
  }catch(_){ /* 音频后端不可用时静默降级，保留视觉和触觉反馈 */ }
}
function bits31(x, y, colors, n, speed, size, seed){
  if(typeof G === 'undefined' || !G || !G.parts) return;
  const lf = (typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx());
  const count = lf ? Math.min(2, n) : n;
  for(let i = 0; i < count; i++){
    if(G.parts.length > 270) break;
    const a = rnd31(seed * 3.1 + i * 7.7) * 6.283;
    const sp = speed * (0.45 + rnd31(seed + i * 3.3) * 0.8);
    const col = colors[i % colors.length];
    if(typeof pushPart === 'function') pushPart({
      x: x + (rnd31(seed + i) - 0.5) * 8, y: y + (rnd31(seed + i + 9) - 0.5) * 8,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.12,
      r: size * (0.55 + rnd31(seed + i * 2.2) * 0.7),
      color: col, life: 0.28 + rnd31(seed + i * 4.1) * 0.18, max: 0.46
    });
  }
}
function stapleImpact31(x, y, angle, evo, main){
  const seed = (Math.floor((G.hits || 0) * 5.3 + x * 0.07 + y * 0.13) % 9973) + 1;
  fx31Add({ kind:'staple', x, y, angle, evo:!!evo, main:!!main, seed, dur: main ? 0.30 : 0.21 });
  bits31(x, y, evo ? ['#FFF4C7', '#FFD36B', '#FF9E2C'] : ['#FFF9E2', '#FFE0A0', '#FFB13C'], main ? 7 : 4, main ? 230 : 185, main ? 3.2 : 2.5, seed);
}
function coffeeSplash31(x, y, radius, evo){
  const seed = (Math.floor(x * 0.11 + y * 0.17 + (G.hits || 0) * 2.7) % 9973) + 1;
  fx31Add({ kind:'coffee', x, y, radius, evo:!!evo, seed, dur: evo ? 0.38 : 0.30 });
  bits31(x, y, ['#F7D7A5', '#D99054', '#8B4B25', '#FFF0D2'], evo ? 7 : 5, 190, 2.8, seed);
}
/* -------------------- 订书机连射 -------------------- */
function staplerFire31(w, p, s, am, evo, rage){
  const near = typeof nearestEnemy === 'function' ? nearestEnemy(p.x, p.y, 1100) : null;
  const aim = near ? Math.atan2(near.y - p.y, near.x - p.x) : Math.atan2(p.diry || 0, p.dirx || p.face || 1);
  const n = Math.round(s.count) + (rage ? 1 : 0);
  const spread = evo ? 0.64 : 0.50;
  const speed = evo ? 830 : 770;
  for(let i = 0; i < n; i++){
    const t = n === 1 ? 0 : (i / (n - 1) - 0.5);
    const angle = aim + t * spread + rnd(-0.03, 0.03);
    const main = evo && i === Math.floor(n / 2);
    spawnProj({
      type:'staple', x:p.x + Math.cos(angle) * 14, y:p.y + Math.sin(angle) * 14 - 4,
      vx:Math.cos(angle) * speed, vy:Math.sin(angle) * speed, rot:angle, ang:angle,
      r: main ? 11 : 8, dmg:s.dmg * (main ? 1.4 : 1),
      pierce:(s.pierce || 1) + (main ? 1 : 0), bounce:(s.bounce || 0) + (main ? 1 : 0),
      evo:!!evo, main:!!main, heavy29:true, life:0.58 + Math.min(0.18, (s.range || 360) / 2600),
      hit:new Set(), hitColor: evo ? '#FFE08A' : '#FFC45A', sfx29:'staple'
    });
  }
  p.muzzle31 = { type:'stapler', angle:aim, t:G.clock, evo:!!evo };
  sound31('staple', n);
  shake(evo ? 3.4 : 2.3);
  bits31(p.x + Math.cos(aim) * 18, p.y + Math.sin(aim) * 18 - 4, ['#FFF1C4', '#FFC14F'], 3, 95, 2.1, Math.floor(G.clock * 97) + n);
}
function retargetStaple31(pr){
  if(!G || !G.grid) return false;
  const cand = gridQuery(G.grid, pr.x, pr.y, 340).slice();
  let best = null, bd = 340 * 340;
  for(let i = 0; i < cand.length; i++){
    const e = cand[i];
    if(!e || e.dead || (pr.hit && pr.hit.has(e))) continue;
    const d = dist2(pr.x, pr.y, e.x, e.y);
    if(d < bd){ bd = d; best = e; }
  }
  if(!best) return false;
  const a = Math.atan2(best.y - pr.y, best.x - pr.x);
  const sp = Math.hypot(pr.vx, pr.vy) || 760;
  pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp;
  pr.rot = a; pr.ang = a; pr.life = Math.max(pr.life, 0.46);
  return true;
}
function updateStaple31(pr, dt, p){
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  pr.rot = Math.atan2(pr.vy, pr.vx); pr.ang = pr.rot;
  if(!pr.hit) pr.hit = new Set();
  if(pr.x < 0 || pr.y < 0 || pr.x > G.worldW || pr.y > G.worldH){ pr.dead = true; return; }
  const cand = gridQuery(G.grid, pr.x, pr.y, pr.r + 68).slice();
  for(let ci = 0; ci < cand.length; ci++){
    const e = cand[ci];
    if(!e || e.dead || pr.hit.has(e)) continue;
    const rad = e.r + pr.r;
    if(dist2(pr.x, pr.y, e.x, e.y) > rad * rad) continue;
    pr.hit.add(e);
    const hx = pr.x - pr.vx * 0.018, hy = pr.y - pr.vy * 0.018;
    damageEnemy(e, pr.dmg, hx, hy, e.boss ? 34 : (e.elite ? 150 : 245), {
      weapon:'stapler', heavy29:pr.main || pr.evo, hitColor:pr.evo ? '#FFE08A' : '#FFC45A', sfx29:'staple'
    });
    if(!e.dead){ e.hitSpark = Math.max(e.hitSpark || 0, 0.17); e.hitColor = pr.evo ? '#FFE08A' : '#FFC45A'; }
    stapleImpact31(e.x + (hx - e.x) * 0.25, e.y + (hy - e.y) * 0.25, pr.rot, pr.evo, pr.main);
    sound31('stapleHit', G.hits);
    if(pr.pierce > 0){
      pr.pierce--;
    } else if(pr.bounce > 0 && retargetStaple31(pr)){
      pr.bounce--;
      pr.hit = new Set(pr.hit);
    } else {
      pr.dead = true;
      break;
    }
  }
}
/* -------------------- 续命美式 -------------------- */
function coffeePool31(x, y, radius, dmg, dur, evo){
  if(!G) return;
  if(!Array.isArray(G.coffeePools31)) G.coffeePools31 = [];
  const pools = G.coffeePools31;
  const cap = (typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx()) ? 7 : 14;
  // 命中点靠近时刷新并合并成一滩，避免多层深色池子叠成“泥坑”
  const mergeR = Math.max(48, radius * 0.82);
  for(let i = 0; i < pools.length; i++){
    const q = pools[i];
    if(q && dist2(q.x, q.y, x, y) < mergeR * mergeR){
      q.x = q.x * .72 + x * .28; q.y = q.y * .72 + y * .28;
      q.t = Math.min(q.t, 0.08); q.dur = Math.max(q.dur, dur); q.r = Math.max(q.r, radius);
      q.dmg = Math.max(q.dmg, dmg); q.evo = q.evo || evo; return;
    }
  }
  while(pools.length >= cap) pools.shift();
  pools.push({ x, y, r:radius, dmg, t:0, dur, tick:0.04, evo:!!evo, seed:(Math.floor(x * 0.13 + y * 0.29) % 997) + 1 });
}
function retargetCoffee31(pr, from){
  if(!G || !G.grid) return null;
  const cand = gridQuery(G.grid, from.x, from.y, 330).slice();
  let best = null, bd = 330 * 330;
  for(let i = 0; i < cand.length; i++){
    const e = cand[i];
    if(!e || e.dead || e === from || (pr.hit && pr.hit.has(e))) continue;
    const d = dist2(from.x, from.y, e.x, e.y);
    if(d < bd){ bd = d; best = e; }
  }
  return best;
}
function coffeeHit31(pr, e, p){
  const splashR = pr.radius || 54;
  const ex = e.x, ey = e.y, dmg = pr.dmg;
  damageEnemy(e, dmg, ex - (pr.vx || 0) * 0.02, ey - (pr.vy || 0) * 0.02, e.boss ? 40 : 95, {
    weapon:'coffee', heavy29:true, hitColor:pr.evo ? '#FFD37D' : '#F6BC76', sfx29:'coffee'
  });
  if(!e.dead){ e.slow31 = Math.max(e.slow31 || 0, pr.evo ? 2.4 : 1.9); e.hitSpark = Math.max(e.hitSpark || 0, 0.16); e.hitColor = '#F6BC76'; }
  // 范围溅射 + 减速（不重复弹飘字，控制同屏信息量）
  const near = G.grid ? gridQuery(G.grid, ex, ey, splashR + 64).slice() : [];
  for(let i = 0; i < near.length; i++){
    const o = near[i];
    if(!o || o.dead || o === e) continue;
    if(dist2(ex, ey, o.x, o.y) > (splashR + o.r) * (splashR + o.r)) continue;
    pr.hit.add(o);
    damageEnemy(o, dmg * 0.42, ex, ey, o.boss ? 16 : 45, {
      weapon:'coffee', pop:false, hitColor:'#F6BC76', sfx29:'coffee', splash31:true
    });
    if(!o.dead) o.slow31 = Math.max(o.slow31 || 0, pr.evo ? 1.7 : 1.25);
  }
  coffeePool31(ex, ey, splashR * 0.86, dmg * 0.17, pr.evo ? 3.1 : 2.45, pr.evo);
  coffeeSplash31(ex, ey, splashR, pr.evo);
  sound31('coffeeHit', G.hits);
  shake(pr.evo ? 4.4 : 3.0);
  if(pr.evo && !pr.split){
    // 双倍浓缩：大杯命中后分裂出两枚小美式，继续弹射
    for(let k = 0; k < 2; k++){
      const nearT = retargetCoffee31(pr, e) || e;
      let a = Math.atan2(nearT.y - ey, nearT.x - ex) + (k === 0 ? -0.55 : 0.55);
      if(nearT === e) a = -0.8 + k * 1.6;
      const hitSet = new Set([e]);
      spawnProj({
        type:'coffee', x:ex, y:ey, vx:Math.cos(a) * 360, vy:Math.sin(a) * 360,
        rot:a, r:8, dmg:dmg * 0.44, radius:splashR * 0.64, bounces:1, mini:true, split:true, evo:true,
        hit:hitSet, life:1.1, heavy29:false
      });
    }
  }
}
function updateCoffee31(pr, dt, p){
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  pr.rot += (pr.vr || 4.2) * dt;
  if(!pr.hit) pr.hit = new Set();
  if(pr.x < -40 || pr.y < -40 || pr.x > G.worldW + 40 || pr.y > G.worldH + 40){ pr.dead = true; return; }
  const cand = gridQuery(G.grid, pr.x, pr.y, pr.r + 68).slice();
  for(let ci = 0; ci < cand.length; ci++){
    const e = cand[ci];
    if(!e || e.dead || pr.hit.has(e)) continue;
    const rad = e.r + pr.r;
    if(dist2(pr.x, pr.y, e.x, e.y) > rad * rad) continue;
    pr.hit.add(e);
    coffeeHit31(pr, e, p);
    if(pr.bounces > 0){
      const next = retargetCoffee31(pr, e);
      if(next){
        pr.bounces--;
        const a = Math.atan2(next.y - pr.y, next.x - pr.x);
        const sp = Math.min(520, Math.max(320, Math.hypot(pr.vx, pr.vy)));
        pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp;
        pr.life = Math.max(pr.life, 1.0);
        continue;
      }
    }
    pr.dead = true;
    break;
  }
}
function coffeeFire31(w, p, s, am, evo, rage){
  const reach = evo ? 660 : 540;
  const cands = [];
  if(G.grid){
    const cc = gridQuery(G.grid, p.x, p.y, reach + 80).slice();
    for(let i = 0; i < cc.length; i++){
      const e = cc[i];
      if(e && !e.dead && dist2(e.x, e.y, p.x, p.y) < reach * reach) cands.push(e);
    }
  }
  if(!cands.length) return;
  const n = Math.round(s.count) + (rage ? 1 : 0);
  let aim = 0;
  for(let i = 0; i < n; i++){
    const t = cands[ri(0, cands.length - 1)] || cands[0];
    const a = Math.atan2(t.y - p.y, t.x - p.x) + rnd(-0.10, 0.10);
    if(i === 0) aim = a;
    spawnProj({
      type:'coffee', x:p.x + Math.cos(a) * 12, y:p.y + Math.sin(a) * 12 - 4,
      vx:Math.cos(a) * 445, vy:Math.sin(a) * 445, rot:rnd(0, 6.28), vr:rnd(-4.8, 4.8),
      r:evo ? 15 : 11, dmg:s.dmg, radius:(s.radius || 56) * Math.sqrt(am),
      bounces:(s.bounces || 1) + (rage ? 1 : 0), evo:!!evo, hit:new Set(), life:3.2, heavy29:true
    });
  }
  p.muzzle31 = { type:'coffee', angle:aim, t:G.clock, evo:!!evo };
  sound31('coffee', n);
  bits31(p.x + Math.cos(aim) * 16, p.y + Math.sin(aim) * 16 - 4, ['#E6B177', '#FFE7BF', '#8E532A'], 4, 110, 2.3, Math.floor(G.clock * 83) + n);
}
/* -------------------- 每个仿真帧推进焦糖池 -------------------- */
function tickWeapons31(dt){
  if(typeof G === 'undefined' || !G || !G.player) return;
  fx31Reset();
  if(!Array.isArray(G.coffeePools31)) G.coffeePools31 = [];
  const pools = G.coffeePools31;
  for(let i = pools.length - 1; i >= 0; i--){
    const q = pools[i];
    if(!q){ pools.splice(i, 1); continue; }
    q.t += dt;
    if(q.t >= q.dur){ pools.splice(i, 1); continue; }
    q.tick -= dt;
    let guard = 0;
    while(q.tick <= 0 && guard++ < 3){
      q.tick += 0.45;
      if(!G.grid) continue;
      const cand = gridQuery(G.grid, q.x, q.y, q.r + 68).slice();
      for(let j = 0; j < cand.length; j++){
        const e = cand[j];
        if(!e || e.dead) continue;
        if(dist2(q.x, q.y, e.x, e.y) > (q.r + e.r) * (q.r + e.r)) continue;
        damageEnemy(e, q.dmg, q.x, q.y, 0, {
          weapon:'coffee', pop:false, hitColor:'#F4B875', sfx29:'coffee', pool31:true
        });
        if(!e.dead){
          e.slow31 = Math.max(e.slow31 || 0, 0.95);
          e.hitSpark = Math.max(e.hitSpark || 0, 0.055);
          e.hitColor = '#E9A45C';
        }
      }
    }
  }
}
/* -------------------- 武器投射物绘制（高精度离屏缓存） -------------------- */
const SPR31 = {};
function makeSprite31(key, w, h, paint){
  if(SPR31[key]) return SPR31[key];
  const cv = surface28(w * 2, h * 2);
  const c = cv.getContext('2d');
  if(c && c.scale){ c.scale(2, 2); paint(c, w, h); }
  SPR31[key] = cv;
  return cv;
}
function stapleSprite31(evo, main){
  const key = 'stapler' + (evo ? 'E' : '') + (main ? 'M' : '');
  return makeSprite31(key, 48, 28, function(c, w, h){
    const ink = '#301B22', body = evo ? '#FFD36B' : '#E8EEF6', hi = evo ? '#FFF8D2' : '#FFFFFF';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // 投影
    c.save(); c.globalAlpha = .22; c.fillStyle = '#0F0818';
    c.translate(3, 5); c.lineWidth = main ? 7.6 : 6.2; c.strokeStyle = '#0F0818';
    c.beginPath(); c.moveTo(11, h / 2 - 7); c.lineTo(38, h / 2 - 6);
    c.moveTo(11, h / 2 + 7); c.lineTo(38, h / 2 + 6); c.moveTo(11, h / 2 - 7); c.lineTo(11, h / 2 + 7); c.stroke();
    c.restore();
    // U 形钢钉（两条尖腿朝前）
    const uPath = function(){
      c.beginPath();
      c.moveTo(39, h / 2 - 6.4); c.lineTo(12, h / 2 - 6.8);
      c.quadraticCurveTo(8.4, h / 2, 12, h / 2 + 6.8);
      c.lineTo(39, h / 2 + 6.4);
    };
    c.strokeStyle = ink; c.lineWidth = main ? 8.8 : 7.2; uPath(); c.stroke();
    c.strokeStyle = body; c.lineWidth = main ? 5.2 : 4.1; uPath(); c.stroke();
    c.strokeStyle = hi; c.lineWidth = main ? 1.7 : 1.25; c.globalAlpha = .92; uPath(); c.stroke();
    c.globalAlpha = 1;
    // 钉尖
    c.fillStyle = ink; c.beginPath();
    c.moveTo(47, h / 2 - 9.6); c.lineTo(39, h / 2 - 6.4); c.lineTo(39, h / 2 - 2.8); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(47, h / 2 + 9.6); c.lineTo(39, h / 2 + 6.4); c.lineTo(39, h / 2 + 2.8); c.closePath(); c.fill();
    c.fillStyle = hi; c.beginPath();
    c.moveTo(45.4, h / 2 - 8.8); c.lineTo(40.2, h / 2 - 6.7); c.lineTo(40.2, h / 2 - 5); c.closePath(); c.fill();
    // 橙色弹匣/压簧，体现“订书机”而不是普通铁钉
    c.fillStyle = ink; c.beginPath(); c.roundRect ? c.roundRect(7, h / 2 - 3.8, 12, 7.6, 2.4) : c.rect(7, h / 2 - 3.8, 12, 7.6); c.fill();
    c.fillStyle = evo ? '#FF7A2E' : '#FF9F1C'; c.beginPath(); c.roundRect ? c.roundRect(8.6, h / 2 - 2.3, 8.8, 4.6, 1.6) : c.rect(8.6, h / 2 - 2.3, 8.8, 4.6); c.fill();
    c.fillStyle = '#FFF6D6'; c.beginPath(); c.arc(11.5, h / 2 - .3, 1.1, 0, 6.283); c.fill();
    if(evo){
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55;
      c.strokeStyle = '#FF9B38'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(16, h / 2 - 9); c.lineTo(31, h / 2 - 8.2); c.stroke();
      c.restore();
    }
    c.restore();
  });
}
function coffeeSprite31(evo, mini){
  const key = 'coffee' + (evo ? 'E' : '') + (mini ? 'M' : '');
  return makeSprite31(key, 46, 46, function(c, w, h){
    const cx = w / 2, cy = h / 2, ink = '#321C18';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // 底部软阴影与深色杯沿
    c.fillStyle = 'rgba(20,10,22,.22)'; c.beginPath(); c.ellipse(cx + 1, cy + 4, 15, 12.6, 0, 0, 6.283); c.fill();
    // 小吸管（斜插在杯顶，增加“美式咖啡”辨识度）
    c.save(); c.translate(cx + 1, cy - 1);
    c.rotate(-0.42);
    c.strokeStyle = ink; c.lineWidth = 5.2; c.beginPath(); c.moveTo(2, -10); c.lineTo(7, -19); c.stroke();
    c.strokeStyle = evo ? '#FFE07A' : '#7FD6A0'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(2.2, -10); c.lineTo(7, -18.4); c.stroke();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = .9; c.globalAlpha = .75; c.beginPath(); c.moveTo(1.4, -10.5); c.lineTo(5.8, -17.6); c.stroke();
    c.restore();
    // 咖啡球主体：深烘到焦糖渐变
    const g = c.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 15);
    g.addColorStop(0, evo ? '#F7B05A' : '#D98A4C');
    g.addColorStop(.5, evo ? '#A85528' : '#9B5226');
    g.addColorStop(1, evo ? '#4C1D16' : '#45241A');
    c.fillStyle = evo ? '#4C1D16' : '#2D1B18';
    c.beginPath(); c.arc(cx, cy, 14.4, 0, 6.283); c.fill();
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 12.2, 0, 6.283); c.fill();
    // 焦糖环
    c.strokeStyle = evo ? '#FFE08A' : '#F3C489'; c.lineWidth = 1.5; c.globalAlpha = .85;
    c.beginPath(); c.arc(cx, cy, 10.1, -2.5, 0.55); c.stroke();
    c.globalAlpha = 1;
    // 奶泡漩涡
    c.strokeStyle = '#FFF0D2'; c.lineWidth = 2.8; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - 6.2, cy + 1.8);
    c.bezierCurveTo(cx - 3, cy - 5.4, cx + 5.4, cy - 4.6, cx + 4, cy + 1.2);
    c.bezierCurveTo(cx + 2.7, cy + 5.4, cx - 2.2, cy + 4.1, cx - 2.3, cy + 1.1);
    c.stroke();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.15; c.globalAlpha = .9;
    c.beginPath(); c.moveTo(cx - 4.9, cy + 1.1); c.bezierCurveTo(cx - 2.4, cy - 3.5, cx + 3.8, cy - 3.1, cx + 3.1, cy + 0.8); c.stroke();
    c.globalAlpha = 1;
    // 冰块高光与气泡
    c.fillStyle = 'rgba(255,255,255,.62)';
    c.beginPath(); c.roundRect ? c.roundRect(cx - 8, cy - 8.4, 5.4, 5.2, 1.6) : c.rect(cx - 8, cy - 8.4, 5.4, 5.2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.arc(cx + 7.6, cy - 4.2, 2.0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,238,196,.55)'; c.beginPath(); c.arc(cx - 8.8, cy + 4.2, 1.5, 0, 6.283); c.fill();
    // 飞溅小水珠
    c.fillStyle = evo ? '#FFE08A' : '#E4A76B';
    c.beginPath(); c.arc(cx + 12.2, cy - 8.4, 1.9, 0, 6.283); c.fill();
    c.beginPath(); c.arc(cx - 12.4, cy - 7.2, 1.4, 0, 6.283); c.fill();
    c.beginPath(); c.arc(cx + 11.8, cy + 8.4, 1.2, 0, 6.283); c.fill();
    if(evo){
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55;
      c.strokeStyle = '#FFB347'; c.lineWidth = 2.4; c.beginPath(); c.arc(cx, cy, 16.2, 0.4, 2.4); c.stroke();
      c.restore();
    }
    c.restore();
  });
}
function drawStaple31(pr){
  const sp = Math.hypot(pr.vx, pr.vy) || 1, dx = pr.vx / sp, dy = pr.vy / sp;
  const sx = Math.max(28, pr.r * 5.1), sy = sx * 0.58;
  ctx.save(); ctx.translate(pr.x, pr.y);
  ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = '#12081C';
  ctx.beginPath(); ctx.ellipse(2, 6, sx * .34, sy * .32, 0, 0, 6.283); ctx.fill(); ctx.restore();
  if(!((typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx()))){
    ctx.save(); ctx.globalAlpha = .58; ctx.lineCap = 'round';
    for(let i = 0; i < 3; i++){
      const off = (i - 1) * pr.r * .42;
      ctx.strokeStyle = i === 1 ? (pr.evo ? '#FFE188' : '#FFE8B0') : (pr.evo ? '#FF8A2A' : '#FFB13C');
      ctx.lineWidth = Math.max(1.2, pr.r * (i === 1 ? .22 : .15));
      ctx.beginPath();
      ctx.moveTo(-dx * (sx * (.25 + i * .09)) - dy * off, -dy * (sx * (.25 + i * .09)) + dx * off);
      ctx.lineTo(-dx * (sx * .68) - dy * off, -dy * (sx * .68) + dx * off);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.rotate(pr.rot);
  ctx.drawImage(stapleSprite31(pr.evo, pr.main), -sx * .5, -sy * .5, sx, sy);
  ctx.restore();
}
function drawCoffeeGlob31(pr){
  const sp = Math.hypot(pr.vx, pr.vy) || 1, dx = pr.vx / sp, dy = pr.vy / sp;
  const size = Math.max(24, pr.r * 4.1);
  ctx.save(); ctx.translate(pr.x, pr.y);
  ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = '#140A1A';
  ctx.beginPath(); ctx.ellipse(2, 6, size * .28, size * .2, 0, 0, 6.283); ctx.fill(); ctx.restore();
  if(!((typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx()))){
    // 焦糖流线拖尾
    ctx.save(); ctx.globalAlpha = .5; ctx.lineCap = 'round';
    ctx.strokeStyle = pr.evo ? '#FFC56D' : '#D99A60';
    ctx.lineWidth = Math.max(1.5, pr.r * .30);
    ctx.beginPath();
    ctx.moveTo(-dx * size * .30, -dy * size * .30);
    ctx.quadraticCurveTo(-dx * size * .68 - dy * 5, -dy * size * .68 + dx * 5, -dx * size * .96 + dy * 2, -dy * size * .96 - dx * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFF0D0'; ctx.lineWidth = Math.max(.9, pr.r * .12);
    ctx.beginPath();
    ctx.moveTo(-dx * size * .32 + dy * 1.6, -dy * size * .32 - dx * 1.6);
    ctx.lineTo(-dx * size * .72 + dy * 1.6, -dy * size * .72 - dx * 1.6);
    ctx.stroke();
    ctx.restore();
    // 热咖啡蒸汽
    ctx.save(); ctx.globalAlpha = .4; ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    const st = G.clock * 7;
    for(let i = 0; i < 2; i++){
      const ph = st + i * 2.4;
      ctx.beginPath();
      ctx.moveTo(-5 + i * 10, -size * .34);
      ctx.bezierCurveTo(-9 + i * 10 + Math.sin(ph) * 2, -size * .50, -2 + i * 10 + Math.cos(ph) * 2, -size * .58, -6 + i * 10, -size * .72);
      ctx.stroke();
    }
    ctx.restore();
  }
  if(pr.evo){
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .35 + .12 * Math.sin(G.clock * 15);
    ctx.strokeStyle = '#FFC15A'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, size * .46, 0, 6.283); ctx.stroke();
    ctx.restore();
  }
  ctx.rotate(pr.rot);
  ctx.drawImage(coffeeSprite31(pr.evo, pr.mini), -size * .5, -size * .5, size, size);
  ctx.restore();
}
/* -------------------- 世界层：焦糖池 / 枪口 / 命中特效 -------------------- */
function coffeePoolPath31(c, r, seed, t){
  const n = 12;
  c.beginPath();
  for(let i = 0; i < n; i++){
    const a = i / n * 6.283;
    const wob = 0.88 + 0.13 * Math.sin(a * 3 + seed * .7 + t * 1.6) + 0.06 * Math.sin(a * 5 - t * 2.2 + seed);
    const x = Math.cos(a) * r * wob, y = Math.sin(a) * r * wob * .68;
    if(i === 0) c.moveTo(x, y);
    else {
      const pa = (i - .5) / n * 6.283;
      c.quadraticCurveTo(Math.cos(pa) * r * 1.06, Math.sin(pa) * r * .70, x, y);
    }
  }
  c.closePath();
}
function drawCoffeePools31(left, right, top, bottom){
  if(typeof G === 'undefined' || !G) return;
  const pools = G.coffeePools31;
  if(!pools || !pools.length) return;
  const lf = (typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx());
  ctx.save();
  for(let i = 0; i < pools.length; i++){
    const q = pools[i];
    if(!q) continue;
    if(q.x < left - q.r || q.x > right + q.r || q.y < top - q.r || q.y > bottom + q.r) continue;
    const fade = Math.min(1, q.t / 0.16) * Math.min(1, (q.dur - q.t) / 0.38);
    if(fade <= 0.01) continue;
    const rr = q.r * .78;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.globalAlpha = fade;
    // 柔和投影，把咖啡滩“托”在地面上
    ctx.save(); ctx.globalAlpha = fade * .20; ctx.fillStyle = '#160B16';
    ctx.beginPath(); ctx.ellipse(2, rr * .12, rr * .92, rr * .60, 0, 0, 6.283); ctx.fill(); ctx.restore();
    // 冰美式主体：中心深烘、边缘焦糖琥珀，半透明不糊住地板
    coffeePoolPath31(ctx, rr, q.seed, G.clock);
    const grad = ctx.createRadialGradient(-rr * .20, -rr * .16, rr * .06, 0, 0, rr * 1.02);
    grad.addColorStop(0, q.evo ? 'rgba(255,204,126,.44)' : 'rgba(240,188,128,.36)');
    grad.addColorStop(.42, q.evo ? 'rgba(160,82,35,.55)' : 'rgba(128,70,36,.50)');
    grad.addColorStop(1, q.evo ? 'rgba(70,31,18,.52)' : 'rgba(58,29,19,.46)');
    ctx.fillStyle = grad; ctx.fill();
    // 双层池沿：深色墨线 + 焦糖亮边，边缘更干净利落
    ctx.strokeStyle = 'rgba(47,22,17,.62)'; ctx.lineWidth = q.evo ? 5.2 : 4.0; ctx.stroke();
    coffeePoolPath31(ctx, rr - 1.6, q.seed, G.clock);
    ctx.strokeStyle = q.evo ? 'rgba(255,224,146,.95)' : 'rgba(245,196,134,.86)';
    ctx.lineWidth = q.evo ? 2.5 : 2.0; ctx.stroke();
    // 奶泡焦糖纹：贴边的内圈 + 中心小漩涡，像一杯化开的冰美式
    coffeePoolPath31(ctx, rr * .72, q.seed + 3.1, G.clock * .8);
    ctx.strokeStyle = q.evo ? 'rgba(255,238,199,.58)' : 'rgba(255,231,196,.44)';
    ctx.lineWidth = Math.max(1.3, rr * .032); ctx.stroke();
    ctx.save(); ctx.rotate(q.seed * .6 + Math.sin(G.clock * .8 + q.seed) * .08);
    ctx.strokeStyle = 'rgba(255,243,216,.78)'; ctx.lineWidth = Math.max(1.6, rr * .048); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, rr * .35, 0.25, 2.25); ctx.stroke();
    ctx.beginPath(); ctx.arc(rr * .13, -rr * .06, rr * .19, 2.75, 4.55); ctx.stroke();
    ctx.restore();
    if(!lf){
      // 两块半透明冰块，给“冰美式”一眼辨识度
      ctx.save();
      const cubes = [[-rr * .27, -rr * .10, -.35, rr * .17], [rr * .24, rr * .10, .42, rr * .145]];
      for(let c = 0; c < cubes.length; c++){
        const cu = cubes[c];
        ctx.save(); ctx.translate(cu[0], cu[1]); ctx.rotate(cu[2] + Math.sin(G.clock * 1.4 + q.seed + c) * .05);
        const cs = cu[3];
        ctx.fillStyle = 'rgba(255,250,235,.30)';
        ctx.strokeStyle = 'rgba(255,246,224,.64)'; ctx.lineWidth = 1.25;
        ctx.beginPath();
        if(ctx.roundRect) ctx.roundRect(-cs * .5, -cs * .5, cs, cs * .88, cs * .20);
        else ctx.rect(-cs * .5, -cs * .5, cs, cs * .88);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.86)'; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-cs * .28, -cs * .22); ctx.lineTo(cs * .04, -cs * .22); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    // 焦糖气泡
    const bubbleN = lf ? 2 : 4;
    for(let b = 0; b < bubbleN; b++){
      const ph = (G.clock * (.55 + b * .07) + b * .31 + q.seed * .17) % 1;
      const bx = (rnd31(q.seed + b * 5.1) - .5) * rr * 1.22;
      const by = (rnd31(q.seed + b * 8.3 + 2) - .5) * rr * .68;
      const br = (rr * .050) * (1 - ph * .55);
      ctx.globalAlpha = fade * (1 - ph) * .85;
      ctx.fillStyle = 'rgba(255,236,200,.35)'; ctx.strokeStyle = '#FFE7BC'; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(bx - br * .28, by - br * .30, Math.max(.6, br * .28), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = fade;
    // 焦糖面缓慢扩张的细油膜圈
    ctx.strokeStyle = q.evo ? 'rgba(255,228,150,.55)' : 'rgba(255,214,158,.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, rr * (0.46 + .13 * Math.sin(G.clock * 2 + q.seed)), rr * (0.30 + .09 * Math.sin(G.clock * 2 + q.seed)) * .86, 0, 0, 6.283); ctx.stroke();
    if(!lf){
      // 淡淡热蒸汽
      ctx.save(); ctx.globalAlpha = fade * .26; ctx.strokeStyle = '#FFF6E6'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
      for(let s = 0; s < 2; s++){
        const ph = (G.clock * .70 + s * .45 + q.seed * .07) % 1;
        const sx = (s === 0 ? -1 : 1) * rr * .30 + Math.sin(G.clock * 1.6 + s + q.seed) * 4;
        const sy = -rr * .16 - ph * rr * .62;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 7, sy - 9, sx - 7, sy - 18, sx + 2, sy - 27);
        ctx.stroke();
      }
      ctx.restore();
    }
    if(q.evo && !lf){
      ctx.save(); ctx.globalAlpha = fade * .82; ctx.fillStyle = '#FFE08A';
      for(let s = 0; s < 4; s++){
        const a = q.seed + s * 1.58 + G.clock * .5;
        ctx.beginPath(); ctx.arc(Math.cos(a) * rr * .64, Math.sin(a) * rr * .42, 1.8, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}
function muzzle31(p){
  const m = p && p.muzzle31;
  if(!m) return;
  const age = G.clock - m.t;
  if(age < 0 || age > 0.14) return;
  const u = age / 0.14, a = 1 - u;
  ctx.save();
  ctx.translate(p.x, p.y - 4);
  ctx.rotate(m.angle || 0);
  if(m.type === 'stapler'){
    // 订书机弹簧爆闪 + 出钉口小气浪
    ctx.globalAlpha = a;
    ctx.fillStyle = m.evo ? '#FFF0B0' : '#FFE3A0';
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(34 + u * 14, -7 * a - 1); ctx.lineTo(39 + u * 16, 0); ctx.lineTo(34 + u * 14, 7 * a + 1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = m.evo ? '#FF9A2E' : '#FFB13C'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for(let i = -1; i <= 1; i++){
      ctx.beginPath(); ctx.moveTo(22, i * 4); ctx.lineTo(35 + u * 16, i * 6 * (1 + u)); ctx.stroke();
    }
    if(!((typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx()))){
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(26, 0, 9 + u * 9, -0.65, 0.65); ctx.stroke();
    }
  } else {
    // 咖啡杯口：焦糖水花 + 袅烟
    ctx.globalAlpha = a;
    ctx.fillStyle = '#E0A066';
    ctx.beginPath(); ctx.ellipse(24 + u * 10, 0, 6 * a + 2, 9 * a + 2, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#FFF0D0';
    ctx.beginPath(); ctx.ellipse(25 + u * 11, -1, 2.8 * a + 1, 4.2 * a + 1, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#F5E3C2'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for(let i = -1; i <= 1; i++){
      ctx.beginPath(); ctx.moveTo(25 + u * 9, i * 5);
      ctx.quadraticCurveTo(36 + u * 14, i * 8, 43 + u * 15, i * 4 * (1 - u * .4)); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawFx31(){
  if(typeof G === 'undefined' || !G || !fx31State.list || !fx31State.list.length) return;
  fx31Reset();
  const lf = (typeof compact20 !== 'undefined' && compact20) || (typeof lowFx === 'function' && lowFx());
  let w = 0;
  for(let i = 0; i < fx31State.list.length; i++){
    const f = fx31State.list[i];
    const age = G.clock - f.t;
    if(!f || age < 0 || age >= f.dur) continue;
    fx31State.list[w++] = f;
    const u = Math.max(0, Math.min(1, age / f.dur)), inv = 1 - u;
    if(f.kind === 'staple'){
      ctx.save(); ctx.translate(f.x, f.y);
      ctx.globalAlpha = inv;
      // 金属冲击环 + 白色冲击星
      const ring = (f.main ? 30 : 19) * (0.35 + u * 1.15);
      ctx.strokeStyle = f.evo ? '#FFD36B' : '#FFBC4D'; ctx.lineWidth = (f.main ? 3.5 : 2.5) * inv;
      ctx.beginPath(); ctx.arc(0, 0, ring, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,251,231,' + (0.8 * inv).toFixed(3) + ')'; ctx.lineWidth = 1.7 * inv;
      ctx.beginPath(); ctx.arc(0, 0, ring * .62, 0, 6.283); ctx.stroke();
      // 纸屑 / 打孔碎屑，沿命中方向喷出
      ctx.rotate(f.angle || 0);
      const chips = lf ? 3 : (f.main ? 7 : 5);
      for(let c = 0; c < chips; c++){
        const a = (rnd31(f.seed + c * 4.7) - .5) * 2.1;
        const dist = (12 + rnd31(f.seed + c * 9.1) * 35) * (0.4 + u * 1.05);
        const px = Math.cos(a) * dist + 8, py = Math.sin(a) * dist;
        ctx.save(); ctx.translate(px, py); ctx.rotate(a + u * 3.6 * (c % 2 ? 1 : -1));
        ctx.fillStyle = c % 3 === 0 ? (f.evo ? '#FFD36B' : '#FFB13C') : (c % 3 === 1 ? '#FFF6D9' : '#E9D6B4');
        ctx.fillRect(-2.3, -1.5, 4.6, 3.0);
        ctx.restore();
      }
      // 中心闪白
      ctx.globalAlpha = inv * inv; ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(0, 0, (f.main ? 7.5 : 5.2) * inv + 1.2, 0, 6.283); ctx.fill();
      ctx.restore();
      if((f.main || f.evo) && !lf){
        ctx.save(); ctx.globalAlpha = Math.min(1, inv * 1.5);
        ctx.font = '900 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#3B1B0D';
        ctx.strokeText('订！', f.x, f.y - 24 - u * 14);
        ctx.fillStyle = '#FFE08A'; ctx.fillText('订！', f.x, f.y - 24 - u * 14);
        ctx.restore();
      }
    } else if(f.kind === 'coffee'){
      const r = (f.radius || 48);
      ctx.save(); ctx.translate(f.x, f.y);
      // 拿铁冲击环（由深到浅）
      ctx.globalAlpha = inv * .95;
      ctx.strokeStyle = '#3A1E14'; ctx.lineWidth = 7.5 * inv + 1;
      ctx.beginPath(); ctx.arc(0, 0, r * (.28 + u * .78), 0, 6.283); ctx.stroke();
      ctx.strokeStyle = f.evo ? '#FFD47E' : '#F1BC7D'; ctx.lineWidth = 4.2 * inv + .6;
      ctx.beginPath(); ctx.arc(0, 0, r * (.24 + u * .74), 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,245,220,.85)'; ctx.lineWidth = 1.8 * inv + .5;
      ctx.strokeStyle = 'rgba(255,245,220,.85)';
      ctx.beginPath(); ctx.arc(0, 0, r * (.20 + u * .62), 0, 6.283); ctx.stroke();
      // 焦糖飞溅液滴
      const drops = lf ? 4 : 9;
      for(let d = 0; d < drops; d++){
        const a = rnd31(f.seed + d * 3.3) * 6.283;
        const dist = r * (0.18 + rnd31(f.seed + d * 7.1) * .72) * (0.35 + u * .95);
        const px = Math.cos(a) * dist, py = Math.sin(a) * dist * .82 - u * 12;
        const rr = (2.6 + rnd31(f.seed + d * 5.9) * 2.4) * (1 - u * .55);
        ctx.fillStyle = d % 3 === 0 ? '#FFF0D0' : (d % 3 === 1 ? '#DE9B5F' : '#8B4B27');
        ctx.beginPath(); ctx.arc(px, py, rr, 0, 6.283); ctx.fill();
      }
      // 奶泡星/蒸汽
      if(!lf){
        ctx.globalAlpha = inv * .52; ctx.strokeStyle = '#FFF4DF'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
        for(let s = 0; s < 3; s++){
          const sx = (s - 1) * r * .32;
          ctx.beginPath(); ctx.moveTo(sx, -r * .18 - u * 10);
          ctx.bezierCurveTo(sx + 7, -r * .32 - u * 14, sx - 7, -r * .45 - u * 18, sx + 2, -r * .58 - u * 22); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  fx31State.list.length = w;
}
/* 供自动化测试与线上验收读取（只读状态） */
if(typeof window !== 'undefined'){
  window.__w31 = {
    version: '4.6.31',
    fxCount: function(){ return fx31State.list ? fx31State.list.length : 0; },
    pools: function(){ return (typeof G !== 'undefined' && G && G.coffeePools31) ? G.coffeePools31.length : 0; },
    spriteKeys: function(){ return Object.keys(SPR31); },
    drawCoffeePools31: drawCoffeePools31,
    drawFx31: drawFx31
  };
}