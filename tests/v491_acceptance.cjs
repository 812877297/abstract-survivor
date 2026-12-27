// V4.9.1 验收：P0 横幅真单队列 / 查岗去重 / 选卡进化数字实时与底部被动排 / 手机去角标 / P1 屏外箭头距离 / 进化名统一 / 红线回归
const { withBrowser, makePage } = require('./p1_38_common.cjs');

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra).slice(0, 900) });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' :: ' + String(extra).slice(0, 500) : ''));
}
const overlap = (a, b) => !!(a && b && a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5 && a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5);
const inRect = (p, r) => !!(p && r && p.x >= r.x - 0.5 && p.y >= r.y - 0.5 && p.x <= r.x + r.w + 0.5 && p.y <= r.y + r.h + 0.5);
const inScreen = (r, W, H) => !!(r && r.w > 0 && r.h > 0 && r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5);
const rafWait = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
const dist = (a, b) => Math.hypot((a.x + a.w / 2) - (b.x + b.w / 2), (a.y + a.h / 2) - (b.y + b.h / 2));

async function installTextProbe(page) {
  await page.evaluate(() => {
    if (window.__ftPatched) return;
    window.__ftPatched = true; window.__ft = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y, mw) {
      try { window.__ft.push({ t: String(t), x: Math.round(x), y: Math.round(y), align: this.textAlign }); } catch (e) {}
      return orig.apply(this, arguments);
    };
  });
}
async function frameTexts(page) {
  return await page.evaluate(() => new Promise(res => {
    window.__ft = [];
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const seen = {}, out = [];
      for (const it of window.__ft) { const k = it.t + '@' + it.x + ',' + it.y; if (!seen[k]) { seen[k] = 1; out.push(it); } }
      res(out);
    }));
  }));
}
async function resetTexts(page) { await page.evaluate(() => { window.__ft = []; }); }
async function bufferedTexts(page) {
  return await page.evaluate(() => {
    const seen = {}, out = [];
    for (const it of (window.__ft || [])) { const k = it.t + '@' + it.x + ',' + it.y; if (!seen[k]) { seen[k] = 1; out.push(it); } }
    return out;
  });
}
async function setLastStart(page, extra) {
  await page.evaluate((extra) => {
    const p = window.__abs.prof();
    p.gold = 400; p.mode = (extra && extra.mode) || 'normal'; p.char = 'worker'; p.manual20 = '';
    p.guideSeen = true; p.tut = (extra && extra.tut) || { gem: true };
    p.v4638 = { lastStart: { mode: (extra && extra.mode) || 'normal', char: 'worker', weapon: 'slipper', weaponId: 'slipper', rule: '' } };
    window.__abs.saveProf();
  }, extra || {});
  await rafWait(page);
}
async function quickStart(page) {
  await page.evaluate(() => { try { window.__muse34SetAutoCard(false); window.__muse38.quickStart(); } catch (e) { window.__err = String(e); } });
  await page.waitForTimeout(520); await rafWait(page);
  return await page.evaluate(() => window.__abs.page());
}
async function injectBuild(page) {
  return await page.evaluate(() => {
    const g = window.__abs.get(); if (!g || !g.player) return { err: 'no G' };
    const p = g.player;
    window.__muse34SetAutoCard(false);
    p.weapons = [
      { id:'slipper', lvl:4, t:0.1, evolved:false, disabledT:0 },
      { id:'bomb', lvl:2, t:0.2, evolved:false, disabledT:0 },
      { id:'keyboard', lvl:5, t:0.3, evolved:false, disabledT:0 },
      { id:'horn', lvl:6, t:0.4, evolved:false, disabledT:0 }
    ];
    p.passives = { crit:1, dur:1, cd:2, hp:2, spd:1 };
    p.xp = -1e9; p.xpNeed = 1e12; p.hp = p.maxHp || 100; p.invuln = 999; p.revives = 1;
    if (Array.isArray(g.enemies)) g.enemies.length = 0;
    if (Array.isArray(g.gems)) g.gems.length = 0;
    if (Array.isArray(g.hazards)) g.hazards.length = 0;
    if (Array.isArray(g.texts)) g.texts.length = 0;
    g.v46 = g.v46 || {};
    g.v46.nextFateT = 999999; g.v46.nextEventT = 999999; g.v46.fatePending = null; g.v46.modal = null; g.v46.paused = false;
    g.v46.event = null; g.v46.eventToast = null;
    g._gemHintShown = true; g.gemHint = null;
    g.idle = 0; g.idleT = 0.2; g.t = 90;
    g.cardRuleId = 'overtime';
    g.rule = { id:'overtime', name:'996 加班制度', glyph:'996', color:'#FF6B35', gain:['攻击速度 +20%','金币奖励 +20%'], cost:['敌人生成速度 +15%'], desc:'用命换钱：攻速和金币起飞，但怪也来得更猛。' };
    g.ruleMods = Object.assign({}, g.ruleMods || {}, { atkSpd:1.2, spdMul:1 });
    g.v46.fateOrder = ['salary','monitor'];
    g.v46.fates = Object.assign({}, g.v46.fates || {}, { salary:true, monitor:true });
    g.v46.build = Object.assign({ slipper:0, keyboard:0, moyu:0, scam:0, rage:0, runner:0, blame:0 }, g.v46.build || {}, { slipper:3, moyu:1 });
    if (!Array.isArray(g.chests)) g.chests = [];
    return { weapons: p.weapons.length, hp: p.hp };
  });
}
function normalizeTexts(arr) { return arr.map(x => x.t).join(' | '); }
function parseRelationDigits(tag, rel) {
  const sTag = String(tag || ''), sRel = (rel || []).join(' ');
  const m = sTag.match(/差\s*(\d+)\s*级.*?被动\s*(\d+)\s*级/);
  return { w: m ? Number(m[1]) : null, p: m ? Number(m[2]) : null, sRel };
}
function relationSelfConsistent(relObj, label) {
  if (!relObj || !Array.isArray(relObj.rel)) return { ok:false, why:label + ':no-rel' };
  const s = relObj.rel.join(' ');
  const tag = String(relObj.tag || '');
  if (/可进化/.test(tag)) {
    return { ok: /可进化/.test(s) && !/还差\s*[1-9]/.test(s), why: tag + ' / ' + s };
  }
  const m = tag.match(/差\s*(\d+)\s*级.*?被动\s*(\d+)\s*级/);
  if (!m) return { ok:false, why:label + ':tag=' + tag };
  const w = m[1], p = m[2];
  const okW = new RegExp('还差\\s*' + w + '\\s*级').test(s) || (w === '0' && /* passive card uses 武器还差0级 */ new RegExp('武器还差\\s*0\\s*级').test(s));
  const okP = new RegExp('被动还差\\s*' + p + '\\s*级').test(s);
  return { ok: okW && okP, why: 'tag=' + tag + ' / ' + s };
}

async function runViewport(browser, origin, cfg) {
  const { context, page, errors, snap, clickAt, waitPage } = await makePage(browser, origin, cfg);
  const W = cfg.width, H = cfg.height, tag = cfg.tag;
  page.on('pageerror', e => console.log(tag, 'PAGEERR', String(e && e.stack || e).slice(0, 500)));
  try {
    await installTextProbe(page);
    // ===== A. 版本 / 主页目标 / 更多玩法 =====
    const ver = await page.evaluate(() => ({ app: window.__abs.info().ver, m37: window.__muse37.version, m38: window.__muse38.version, m39: window.__muse39.version, m40: window.__muse40 && window.__muse40.version }));
    check(tag + ' 版本号统一 4.9.1', ver.app === '4.9.1' && ver.m37 === '4.9.1' && ver.m38 === '4.9.1' && ver.m39 === '4.9.1' && ver.m40 === '4.9.1', JSON.stringify(ver));
    const hs = await page.evaluate(() => window.__muse38.homeState());
    const goalKb = await page.evaluate(() => {
      const p = window.__abs.prof(), om = p.modes, oc = p.chars, ow = p.totalWins;
      try {
        p.modes = Object.assign({}, om, { endless: true, hell: true });
        p.chars = Object.assign({}, oc, { moyu: true, beng: true, baba: true, retire: true });
        delete p.chars.kb;
        p.totalWins = Math.max(1, ow || 0);
        return window.__muse38.homeState().goal;
      } finally { p.modes = om; p.chars = oc; p.totalWins = ow; }
    });
    check(tag + ' 主页目标不再把「键盘战神」当进化名', /武器「键盘侠附体」升到 Lv6/.test(goalKb.text) && /解锁角色「键盘战神」/.test(goalKb.text) && !/键盘侠附体\s*(→|->)\s*键盘战神/.test(goalKb.text) && !/键盘侠附体\s*(→|->)\s*键盘战神/.test(JSON.stringify(goalKb)), JSON.stringify(goalKb));
    check(tag + ' 主页按钮在屏内不重叠', inScreen(hs.rects.main, W, H) && inScreen(hs.rects.swap, W, H) && !overlap(hs.rects.main, hs.rects.swap) && !overlap(hs.rects.more, hs.rects.info) && !overlap(hs.rects.info, hs.rects.goal), JSON.stringify(hs.rects));
    await snap('v490_' + tag + '_home');
    const mm = await page.evaluate(() => window.__muse38.moreModel());
    const playItems = mm.find(g => g.id === 'play').items;
    check(tag + ' 换个玩法组含正常上班入口', mm.length === 3 && playItems.length === 7 && playItems.some(x => x.id === 'mode:normal' && x.title === '正常上班'), JSON.stringify(playItems.map(x => x.id)));
    await page.evaluate(() => window.__abs.setPage('daily')); await rafWait(page);
    const ds = await page.evaluate(() => window.__muse38.dailyState());
    check(tag + ' 每日页无种子式编号且日期化', !!ds && /^\d+月\d+日$/.test(ds.code || '') && !/#[0-9A-Fa-f]{4,}/.test(JSON.stringify(ds)), JSON.stringify({ code: ds && ds.code }));
    await page.evaluate(() => window.__abs.setPage('main')); await rafWait(page);

    // ===== B. 一键开割 1 次点击 + 桌面开局单队列（WASD 不压阶段横幅） =====
    await setLastStart(page, { tut: {} });
    const hs2 = await page.evaluate(() => window.__muse38.homeState());
    await clickAt(hs2.rects.main.x + hs2.rects.main.w / 2, hs2.rects.main.y + hs2.rects.main.h / 2);
    const pgStart = await waitPage('playing', 5000);
    check(tag + ' 一键开割 1 次点击进入战斗', pgStart === 'playing', 'page=' + pgStart);
    await page.waitForTimeout(60); await rafWait(page);
    check(tag + ' 正常上班启用投影，屏幕坐标往返一致', await page.evaluate(() => {
      const v = window.__muse41;
      return window.__muse490.version==='4.9.1' && window.__muse480.version==='4.9.1' && window.__muse470.version==='4.9.1' && window.__muse42.version==='4.9.1' && v.version === '4.9.1' && v.active() && Math.abs(v.wx(v.sx(57))-57)<1e-6 && Math.abs(v.wy(v.sy(-53))+53)<1e-6;
    }));
    const openSt = await page.evaluate(() => {
      const g = window.__abs.get();
      return { h: window.__muse37.hintState(), task: window.__muse38.taskInfo(), page: window.__abs.page(), err: window.__muse40 && window.__muse40.err && window.__muse40.err() };
    });
    const openTexts = await frameTexts(page);
    const openStr = normalizeTexts(openTexts);
    console.log(tag, 'OPEN', JSON.stringify({ visible: openSt.h.visibleCount, cur: openSt.h.cur, danger: openSt.h.danger, queue: (openSt.h.queue || []).map(q => q.text), banner: openSt.h.lastDrawn, task: openSt.task && openSt.task.rect, err: openSt.err }));
    console.log(tag, 'OPEN_TEXTS', JSON.stringify(openTexts.filter(x => /阶段|WASD|方向键|拖动|躲怪|任务|首局|查岗/.test(x.t))));
    const openBanner = openSt.h.lastDrawn || openSt.h.cur;
    check(tag + ' 开局中央最多 1 条横幅且不压任务卡', openSt.h.visibleCount <= 1 && !!openBanner && !overlap(openBanner, openSt.task && openSt.task.rect) && !inRect({ x: W / 2, y: H / 2 }, openBanner), JSON.stringify({ banner: openBanner, task: openSt.task && openSt.task.rect }));
    check(tag + ' 开局 WASD/操作提示不进画面且已排队', !/WASD\s*\/\s*方向键躲怪/.test(openStr) && (openSt.h.queue || []).some(q => /move:tut/.test(q.key) || /WASD/.test(q.text)) && !(openSt.h.queue || []).some(q => /查岗/.test(q.text)), JSON.stringify({ queue: (openSt.h.queue || []).map(q => q.text), hasWasd: /WASD/.test(openStr) }));
    check(tag + ' 开局横幅下无多层贴叠（阶段/任务无互压）', openSt.h.visibleCount === 1 && !!openBanner && !overlap(openBanner, openSt.task && openSt.task.rect), JSON.stringify({ banner: openBanner, task: openSt.task && openSt.task.rect }));
    await snap('v490_' + tag + '_open');

    // ===== C. 构筑 HUD / 暂停 / 进化名一致性 =====
    const inj = await injectBuild(page);
    check(tag + ' 注入构筑成功', !inj.err, JSON.stringify(inj));
    await page.waitForTimeout(220); await rafWait(page);
    const bi = await page.evaluate(() => window.__muse38.buildInfo());
    check(tag + ' 构筑进化行统一为「祖安键盘风暴」', bi.evoLines.length === 4 && bi.evoLines.some(t => /键盘侠附体/.test(t) && /祖安键盘风暴/.test(t)) && !bi.evoLines.some(t => /键盘战神/.test(t)), JSON.stringify(bi.evoLines));
    const names = await page.evaluate(() => {
      const g = window.__abs.get(), kb = g.player.weapons.find(w => w.id === 'keyboard');
      const old = !!(kb && kb.evolved);
      if (kb) kb.evolved = false; const base = window.__muse39.weaponDisplayName('keyboard');
      if (kb) kb.evolved = true; const evo = window.__muse39.weaponDisplayName('keyboard');
      if (kb) kb.evolved = old;
      return { base, evo };
    });
    check(tag + ' 武器显示名：未进化基础名 / 已进化唯一进化名', names.base === '键盘侠附体' && names.evo === '祖安键盘风暴', JSON.stringify(names));
    const hsHud = await page.evaluate(() => window.__muse38.hudState());
    const wm = await page.evaluate(() => window.v4613Debug.weaponMetrics());
    const sk = await page.evaluate(() => window.__abs.rects().skill);
    const joy = await page.evaluate(() => window.__abs.joy());
    const pRow = hsHud.rows && hsHud.rows.passives;
    const passVis = pRow ? pRow.items.filter(i => i.type === 'passive') : [];
    const passMore = pRow ? pRow.items.find(i => i.type === 'more') : null;
    check(tag + ' HUD 被动第二排每项带 x/2 且与武器栏居中对齐', !!pRow && passVis.length >= 1 && passVis.every(i => i.type === 'passive' && /^\d\/2$/.test(i.badge || '')) && pRow.y + pRow.h <= wm.y + 0.5 && Math.abs((pRow.x + pRow.w / 2) - (wm.x + wm.w / 2)) <= 2.5, JSON.stringify({ pRow: pRow && { x:pRow.x, y:pRow.y, w:pRow.w, h:pRow.h, items:pRow.items.map(i => ({ id:i.id, label:i.label, badge:i.badge })) }, wm }));
    check(tag + ' HUD 被动 badge 与构筑层数一致', passVis.every(i => { const bp = bi.passives.find(x => x.id === i.id); return bp && i.label.includes('×' + bp.n) && String(i.badge) === bp.n + '/2'; }), JSON.stringify(passVis.map(i => ({ id:i.id, label:i.label, badge:i.badge }))));
    const hudItems = hsHud.items || [];
    check(tag + ' HUD 角标在屏内互不重叠且不压武器栏', hudItems.length >= 2 && hudItems.every(i => inScreen(i.rect, W, H) && !overlap(i.rect, wm)) && hudItems.every((a, i) => hudItems.every((b, j) => i === j || !overlap(a.rect, b.rect))), 'n=' + hudItems.length);
    if (tag === 'mobile') {
      check(tag + ' HUD 不遮技能键/摇杆', hudItems.every(i => i.rect.x + i.rect.w <= sk.cx - sk.r - 2), JSON.stringify({ skill: sk }));
    }
    await snap('v490_' + tag + '_battle_hud');
    // 暂停页
    await page.evaluate(() => window.__abs.pause()); await page.waitForTimeout(150); await rafWait(page);
    const pgP = await page.evaluate(() => window.__abs.page());
    const pbi = await page.evaluate(() => window.__muse38.buildInfo());
    check(tag + ' 暂停页完整构筑与统一进化名', pgP === 'paused' && pbi.pause && pbi.evoLines.some(t => /键盘侠附体/.test(t) && /祖安键盘风暴/.test(t)) && !pbi.evoLines.some(t => /键盘战神/.test(t)) && pbi.passives.length === 5, JSON.stringify({ pg:pgP, evo:pbi.evoLines }));
    await snap('v490_' + tag + '_pause');
    const pr = pbi.pause || {};
    if (pr.resume) { await clickAt(pr.resume.x + pr.resume.w / 2, pr.resume.y + pr.resume.h / 2); await page.waitForTimeout(160); await rafWait(page); }
    check(tag + ' 暂停继续恢复战斗', (await page.evaluate(() => window.__abs.page())) === 'playing');

    // ===== D. 选卡进化数字实时正确 + 底部被动排 + 手机去数字角标 =====
    const lvOpen = await page.evaluate(() => { try { const g = window.__abs.get(); g.player.xp = 0; window.__abs.levelUp(); return window.__abs.page(); } catch (e) { return 'ERR:' + e.message; } });
    await page.waitForTimeout(220); await rafWait(page);
    await resetTexts(page);
    const lv1 = await page.evaluate(() => {
      const g = window.__abs.get();
      g.choices = [{ kind:'psv', id:'crit', w:1 }, { kind:'psv', id:'dur', w:1 }, { kind:'wup', id:'keyboard', w:1 }];
      return { page: window.__abs.page(), relation: window.__muse38.relation(g.choices[0]), choices: g.choices.map(c => c.kind + ':' + c.id) };
    });
    await page.waitForTimeout(140); await rafWait(page);
    const lvTexts1 = await bufferedTexts(page);
    const cards1 = await page.evaluate(() => (window.__abs.cards() || []).map(c => ({ x:c.x, y:c.y, w:c.w, h:c.h, kind:c.kind, id:c.id })));
    const lvHud1 = await page.evaluate(() => window.__muse38.hudState());
    const wm1 = await page.evaluate(() => window.v4613Debug.weaponMetrics());
    const pRow1 = lvHud1.rows && lvHud1.rows.passives;
    const passVis1 = pRow1 ? pRow1.items.filter(i => i.type === 'passive') : [];
    const cardBottom = cards1.length ? Math.max(...cards1.map(c => c.y + c.h)) : 0;
    const sortedCards = cards1.slice().sort((a, b) => a.y - b.y);
    console.log(tag, 'LV1', JSON.stringify({ lvOpen, page: lv1.page, cards: sortedCards, rel: lv1.relation, row: pRow1 && { x:pRow1.x, y:pRow1.y, w:pRow1.w, h:pRow1.h, items:pRow1.items.map(i => ({ id:i.id, badge:i.badge, label:i.label })) }, wm: wm1 }));
    console.log(tag, 'LV1_TEXTS', JSON.stringify(lvTexts1.filter(x => /升级后|还差|被动|流派|进化|数字键|Lv|级/.test(x.t))));
    check(tag + ' 选卡弹窗打开且卡面含 3 张', lvOpen === 'levelup' && lv1.page === 'levelup' && sortedCards.length === 3, JSON.stringify(sortedCards));
    check(tag + ' 选卡屏底部被动排存在且每项 x/2、与武器栏对齐', !!pRow1 && passVis1.length >= 1 && passVis1.every(i => /^\d\/2$/.test(i.badge || '')) && pRow1.y >= cardBottom + 1 && pRow1.y + pRow1.h <= wm1.y + 0.5 && Math.abs((pRow1.x + pRow1.w / 2) - (wm1.x + wm1.w / 2)) <= 2.5, JSON.stringify({ cardBottom, row: pRow1 && { x:pRow1.x, y:pRow1.y, w:pRow1.w, h:pRow1.h }, wm: wm1 }));
    const passMore1 = pRow1 && pRow1.items.find(i => i.type === 'more');
    check(tag + ' 选卡屏底部被动数量与构筑一致', passVis1.length >= 1 && passVis1.every(i => { const bp = bi.passives.find(x => x.id === i.id); return bp && String(i.badge) === bp.n + '/2'; }) && (passVis1.length + (passMore1 ? Number(String(passMore1.label).replace('+','')) || 0 : 0)) === bi.passives.length, JSON.stringify({ n: passVis1.length, more: passMore1 && passMore1.label }));
    const lvStr1 = normalizeTexts(lvTexts1);
    check(tag + ' 选卡无「或按数字键」提示', !/或按数字键/.test(lvStr1), '');
    const card0 = sortedCards.find(c => c.kind === 'psv' && c.id === 'crit') || sortedCards[0];
    const relCrit = lv1.relation;
    const rc = relationSelfConsistent(relCrit, 'crit');
    check(tag + ' 被动卡实时写「升级后 2/2 · 当前 1/2」并写清差级', rc.ok && /升级后 2\/2 · 当前 1\/2/.test(lvStr1) && /差2级\+被动0级/.test(lvStr1) && /流派：暴击 · 武器还差2级 \+ 被动还差0级/.test(lvStr1), JSON.stringify({ rel: relCrit, texts: lvStr1.slice(0, 500) }));
    if (tag === 'mobile') {
      let digitsInCorner = [];
      for (const c of cards1) {
        const hit = lvTexts1.filter(x => /^[123]$/.test(x.t) && x.x >= c.x + c.w - 46 && x.x <= c.x + c.w + 2 && x.y >= c.y - 2 && x.y <= c.y + 40);
        digitsInCorner = digitsInCorner.concat(hit);
      }
      check(tag + ' 手机选卡右上角无 1/2/3 数字角标', digitsInCorner.length === 0, JSON.stringify(digitsInCorner.slice(0, 5)));
    } else {
      let digitsInCorner = 0;
      for (const c of cards1) digitsInCorner += lvTexts1.filter(x => /^[123]$/.test(x.t) && x.x >= c.x + c.w - 46 && x.x <= c.x + c.w + 2 && x.y >= c.y - 2 && x.y <= c.y + 40).length;
      console.log(tag, 'DESKTOP corner digits (kept):', digitsInCorner);
    }
    await snap('v490_' + tag + '_levelup_before');
    // 真实点选 crit 被动 → 下一张卡数字实时更新
    await clickAt(card0.x + card0.w / 2, card0.y + card0.h / 2);
    await page.waitForTimeout(260); await rafWait(page);
    const afterPick = await page.evaluate(() => ({ page: window.__abs.page(), crit: window.__abs.get().player.passives.crit }));
    check(tag + ' 点选被动后 crit 层数 1 → 2', afterPick.page === 'playing' && afterPick.crit === 2, JSON.stringify(afterPick));
    // 再次打开选卡，校验更新后的数字 + 三张卡顶部/正文/下行一致
    await page.evaluate(() => { const g = window.__abs.get(); g.player.xp = 0; window.__abs.levelUp(); });
    await page.waitForTimeout(180); await rafWait(page);
    await resetTexts(page);
    const lv2 = await page.evaluate(() => {
      const g = window.__abs.get();
      g.choices = [{ kind:'wup', id:'slipper', w:1 }, { kind:'wup', id:'keyboard', w:1 }, { kind:'wnew', id:'stapler', w:1 }];
      const M = window.__muse38;
      const out = { page: window.__abs.page(), choices: g.choices.map(c => c.kind + ':' + c.id) };
      out.slip = M.relation(g.choices[0]);
      out.kb = M.relation(g.choices[1]);
      out.stap = M.relation(g.choices[2]);
      g.player.passives.dmg = 1; out.stap1 = M.relation(g.choices[2]); g.player.passives.dmg = 0;
      return out;
    });
    await page.waitForTimeout(150); await rafWait(page);
    const lvTexts2 = await bufferedTexts(page);
    const cards2 = await page.evaluate(() => (window.__abs.cards() || []).map(c => ({ x:c.x, y:c.y, w:c.w, h:c.h, kind:c.kind, id:c.id })));
    console.log(tag, 'LV2_REL', JSON.stringify(lv2));
    const rs = relationSelfConsistent(lv2.slip, 'slip');
    const rk = relationSelfConsistent(lv2.kb, 'kb');
    const rst = relationSelfConsistent(lv2.stap, 'stap');
    const rst1 = relationSelfConsistent(lv2.stap1, 'stap1');
    check(tag + ' 选中被动后武器卡被动计数实时更新（红温 2/2）', /升级后 Lv5\/6/.test(lv2.slip.rel.join(' ')) && /还差1级 \+ 被动还差0级/.test(lv2.slip.rel.join(' ')) && /红温 2\/2/.test(lv2.slip.rel.join(' ')) && /差1级\+被动0级/.test(lv2.slip.tag), JSON.stringify(lv2.slip));
    check(tag + ' 武器升级卡三处差级数字自洽', rs.ok && rk.ok && rst.ok, JSON.stringify({ slip:rs, kb:rk, stap:rst }));
    check(tag + ' 可进化武器卡明确可进化「祖安键盘风暴」', /升级后 Lv6\/6/.test(lv2.kb.rel.join(' ')) && /可进化「祖安键盘风暴」/.test(lv2.kb.rel.join(' ')) && /急急急 2\/2/.test(lv2.kb.rel.join(' ')) && /升满即进化/.test(lv2.kb.tag), JSON.stringify(lv2.kb));
    check(tag + ' 新武器卡被动差级随已选被动实时变化', /还差5级 \+ 被动还差2级/.test(lv2.stap.rel.join(' ')) && /被动还差1级/.test(lv2.stap1.rel.join(' ')) && rst.ok && rst1.ok, JSON.stringify({ stap:lv2.stap.rel, stap1:lv2.stap1.rel }));
    // 卡面绘制文本与顶部/正文/下行一致：slip 卡内应出现 升级后 Lv5/6、还差1级、被动还差0级、红温 2/2
    const lvStr2 = normalizeTexts(lvTexts2);
    console.log(tag, 'CARD_SLIP_TEXTS', lvStr2.slice(0, 1200));
    check(tag + ' 卡面顶部/正文/下行差级一致且写清还差X级+被动还差Y级', /升级后 Lv5\/6 · 还差1级 \+ 被动还差0级/.test(lvStr2) && /流派：近战回旋 · 对应被动 红温 2\/2/.test(lvStr2) && /差1级\+被动0级/.test(lvStr2) && /升级后 Lv6\/6 · 可进化「祖安键盘风暴」/.test(lvStr2) && /差5级\+被动2级/.test(lvStr2) && !/差6级/.test(lvStr2) && !/进化还差/.test(lvStr2), lvStr2.slice(0, 600));
    await snap('v490_' + tag + '_levelup_after');
    // 选中当前卡退出选卡，继续地图/横幅场景
    if (cards2[0]) { await clickAt(cards2[0].x + cards2[0].w / 2, cards2[0].y + cards2[0].h / 2); await page.waitForTimeout(220); await rafWait(page); }

    // ===== E. 小地图图例 + 屏外箭头带距离（桌面真实按 D 行走） =====
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      window.__muse34SetAutoCard(false);
      if (window.__abs.page() === 'levelup') { g.pendingLv = 0; g.choices = null; MODE = 'playing'; }
      p.x = 0; p.y = 0; p.dirx = 1; p.diry = 0; p.face = 1; p.invuln = 999; p.hp = p.maxHp; p.xp = -1e9; p.xpNeed = 1e12; p.revives = 3;
      g.cam.x = 0; g.cam.y = 0; g.t = 90; g.idle = 0; g.idleT = 0.2;
      if (Array.isArray(g.enemies)) g.enemies.length = 0;
      if (Array.isArray(g.gems)) g.gems.length = 0;
      if (Array.isArray(g.hazards)) g.hazards.length = 0;
      g.chests = [{ x: -100, y: 0, type:'legend', t:0, dead:false }];
      g.heals = [];
      g.v46.isNewbieRun = false; g.v46.tutorialActive = false; g.v46.nextEventT = 999999; g.v46.nextFateT = 999999; g.v46.modal = null; g.v46.paused = false; g.v46.eventToast = null;
      g.v46.event = { id:'probe_ev', def:{ id:'probe_ev', name:'屏外测试事件', color:'#7FF3FF', glyph:'事', desc:'测试', kind:'stay', reward:{ gold:20 } }, status:'running', zone:{ x:-80, y:110, r:80 }, t:1, dur:60, goal:3, stayT:0.5, progress:0, allowedHits:0, rewarded:false, marked:[], evtPickups:[] };
      g.v46.evtPickups = [];
      g.boss = { x:-120, y:-110, r:34, hp: 5000, maxHp: 5000, type:'boss', phase:1, dead:false, atkT:{file:99}, atkGap:99, t:0, dirx:1, diry:0 };
      g.v4634NewbieRun = false; g._v4634FirstGoalDone = true; g.tutHints = null;
      window.__muse37.clearHints();
    });
    await rafWait(page); await rafWait(page);
    let miStart = await page.evaluate(() => window.__muse38.mapInfo());
    check(tag + ' 小地图与四色图例可见且不遮暂停/技能', !!(miStart && miStart.visible && miStart.minimap && inScreen(miStart.minimap, W, H) && miStart.legend && miStart.legend.items.length === 4), JSON.stringify({ mm: miStart && miStart.minimap, leg: miStart && miStart.legend }));
    // 桌面真实按住 D 行走；手机用摇杆/位置等效模拟（触屏设备无键盘）
    if (tag === 'desktop') {
      await page.keyboard.down('KeyD');
      for (let k = 0; k < 6; k++) {
        await page.waitForTimeout(500);
        await page.evaluate(() => { const g = window.__abs.get(); g.player.invuln = 999; g.player.hp = g.player.maxHp; if (Array.isArray(g.enemies)) g.enemies.length = 0; if (g.hazards) g.hazards.length = 0; });
      }
      await page.keyboard.up('KeyD');
    } else {
      await page.evaluate(() => { const g = window.__abs.get(), p = g.player; p.x = 480; p.y = 0; g.cam.x = 480; g.cam.y = 0; if (Array.isArray(g.enemies)) g.enemies.length = 0; });
    }
    await page.waitForTimeout(140); await rafWait(page);
    const miWalk = await page.evaluate(() => {
      const g = window.__abs.get(); g.player.invuln = 999; g.player.hp = g.player.maxHp; if (Array.isArray(g.enemies)) g.enemies.length = 0; if (Array.isArray(g.hazards)) g.hazards.length = 0;
      window.__muse38.mapInfo();
      const mi = window.__muse38.mapInfo();
      return { px: g.player.x, py: g.player.y, camx: g.cam.x, arrows: mi && mi.arrows && mi.arrows.map(a => ({ kind:a.kind, dist:Math.round(a.dist), offscreen:a.offscreen })), rects: mi && mi.arrowRects, task: window.__muse38.taskInfo(), legend: mi && mi.legend, minimap: mi && mi.minimap, err: window.__muse38.mapError && window.__muse38.mapError() };
    });
    console.log(tag, 'ARROWS', JSON.stringify(miWalk));
    const rects = miWalk.rects || [];
    const kinds = new Set(rects.map(r => r.kind));
    check(tag + ' 宝箱在屏外时方向箭头+距离出现', ['chest', 'boss', 'event'].every(k => kinds.has(k)) && rects.every(r => /^\d+m$/.test(r.label || '') && r.dist > 0) && rects.length === (miWalk.arrows || []).length && rects.length <= 3 && rects.length >= 1, JSON.stringify(miWalk.arrows));
    check(tag + ' 屏外箭头不遮小地图/图例/任务卡/武器栏/技能键', rects.every(r => { const bb = { x:r.x - r.r - 16, y:r.y - r.r - 16, w:(r.r + 16) * 2 + 22, h:(r.r + 16) * 2 + 44 }; return inScreen({ x:r.x - r.r, y:r.y - r.r, w:r.r * 2, h:r.r * 2 }, W, H) && !overlap(bb, miWalk.minimap) && !overlap(bb, miWalk.legend) && !overlap(bb, miWalk.task && miWalk.task.rect) && !overlap(bb, wm) && !overlap(bb, sk); }), JSON.stringify(rects));
    const pairs = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) pairs.push(Math.round(Math.hypot(rects[i].x - rects[j].x, rects[i].y - rects[j].y)));
    check(tag + ' 屏外箭头彼此不重叠', pairs.every(d => d >= 45), JSON.stringify(pairs));
    await snap('v490_' + tag + '_battle_map');
    // 屏外箭头避让查岗横幅 + 手机绿色「售」圆标不压横幅
    if (tag === 'mobile') {
      await page.evaluate(() => {
        const g = window.__abs.get(), p = g.player;
        p.x = 2400; p.y = -150; p.invuln = 999; p.hp = p.maxHp; g.cam.x = 2400; g.cam.y = -150;
        g.chests = []; g.heals = []; g.v46.event = null; g.boss = null;
        g.facilities = [{ id:'vending_probe', kind:'sale', x:2700, y:-272, r:40, color:'#34D399', glyph:'售', name:'自动售货机', hp:50 }];
        if (Array.isArray(g.enemies)) g.enemies.length = 0;
        g.hazards = [{ kind:'rollCall', x:p.x, y:p.y, r:160, dur:2.8, t:0.2, dmg:6, color:'#FF3B30' }];
        g.idle = 50; g.idleT = 0.2; window.__muse37.clearHints();
      });
      await page.waitForTimeout(320); await rafWait(page);
      for (let k = 0; k < 3; k++) { await page.waitForTimeout(100); await rafWait(page); }
      const mf = await page.evaluate(() => { const mi = window.__muse38.mapInfo(); return { rects: mi && mi.arrowRects, arrows: mi && mi.arrows, hint: window.__muse37.hintState(), task: window.__muse38.taskInfo(), wm: window.v4613Debug.weaponMetrics(), sk: window.__abs.rects().skill, legend: mi && mi.legend, minimap: mi && mi.minimap }; });
      console.log('mobile SALE_ARROW', JSON.stringify(mf).slice(0, 2500));
      const sell = (mf.rects || []).find(r => /售/.test(r.glyph || '')) || (mf.rects || [])[0];
      const ban = mf.hint && mf.hint.lastDrawn;
      check('mobile 绿色「售」圆标不压查岗横幅', !!sell && !!ban && !overlap({ x:sell.x - sell.r - 16, y:sell.y - sell.r - 16, w:(sell.r + 16) * 2 + 20, h:(sell.r + 16) * 2 + 44 }, ban) && !!ban && /查岗/.test(ban.text || ''), JSON.stringify({ sell, ban }));
      check('mobile 查岗中央单条且不压任务卡', mf.hint.visibleCount === 1 && mf.hint.danger && mf.hint.danger.kind === 'rollCall' && !overlap(ban, mf.task && mf.task.rect), JSON.stringify({ count: mf.hint.visibleCount, ban, task: mf.task && mf.task.rect }));
      await snap('v490_mobile_rollcall_sale_arrow');
    }

    // ===== F. 横幅四时刻：查岗 / 命运卡+事件 / 复活+查岗 / 复活单条 =====
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      if (Array.isArray(g.enemies)) g.enemies.length = 0;
      if (Array.isArray(g.texts)) g.texts.length = 0;
      if (Array.isArray(g.hazards)) g.hazards.length = 0;
      g.chests = []; g.heals = []; g.boss = null; g.v46.event = null; g.v46.eventToast = null; g.v46.nextEventT = 999999; g.v46.nextFateT = 999999;
      g.facilities = [];
      p.x = 0; p.y = 0; g.cam.x = 0; g.cam.y = 0; p.dirx = 1; p.diry = 0; p.invuln = 999; p.hp = p.maxHp; p.revives = 1; p.xp = -1e9; p.xpNeed = 1e12;
      g.t = 90; g.idle = 50; g.idleT = 0; g.v46.isNewbieRun = false; g.v4634NewbieRun = false; g._v4634FirstGoalDone = true; g.tutHints = null;
      if (g.facilities) g.facilities.length = 0;
      window.__muse37.clearHints();
    });
    await page.waitForTimeout(120); await rafWait(page);
    const taskNow = await page.evaluate(() => window.__muse38.taskInfo());
    // 1) 查岗
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      g.hazards.push({ kind:'rollCall', x:p.x, y:p.y, r:160, dur:2.4, t:0.2, dmg:6, color:'#FF3B30' });
      try { loseHealth(6, '查岗'); } catch (e) {}
    });
    await page.waitForTimeout(100); await rafWait(page); await rafWait(page);
    const rcSt = await page.evaluate(() => ({ h: window.__muse37.hintState(), texts: (window.__abs.get().texts || []).map(t => t.text), centers: (window.__abs.get().centers || []).map(x => x.txt), banners: (window.__abs.get().banners || []).map(x => x.text || x.txt) }));
    // Capture individual frames. A countdown can change across two consecutive RAFs.
    const frames = await page.evaluate(async () => {
      const samples = [];
      for (let i=0; i<8; i++) {
        await new Promise(requestAnimationFrame);
        const rows = window.__ft.filter(item => item.t.includes('查岗'));
        if (i>0) samples.push(rows);
        window.__ft = [];
      }
      return samples;
    });
    check(tag + ' 连续7帧查岗均只绘制一条', frames.every(rows => rows.length===1), JSON.stringify(frames));
    const rcTexts = frames[0];
    const rcStr = normalizeTexts(rcTexts);
    const callCount = (rcStr.match(/查岗/g) || []).length;
    console.log(tag, 'ROLLCALL', JSON.stringify({ vis: rcSt.h.visibleCount, cur: rcSt.h.cur, danger: rcSt.h.danger, banner: rcSt.h.lastDrawn, callCount, texts: rcSt.texts.slice(0, 8), centers: rcSt.centers, banners: rcSt.banners }));
    check(tag + ' 查岗中央仅一条且全帧只有一处完整「查岗」文案', rcSt.h.visibleCount === 1 && rcSt.h.danger && rcSt.h.danger.kind === 'rollCall' && callCount === 1 && rcSt.centers.length === 0 && rcSt.banners.length === 0, JSON.stringify({ callCount, visible: rcSt.h.visibleCount, cur: rcSt.h.cur, centers: rcSt.centers, banners: rcSt.banners }));
    check(tag + ' 查岗横幅不压任务卡/玩家中心/技能键', !overlap(rcSt.h.lastDrawn, taskNow && taskNow.rect) && !inRect({ x: W / 2, y: H / 2 }, rcSt.h.lastDrawn) && !overlap(rcSt.h.lastDrawn, sk), JSON.stringify({ ban: rcSt.h.lastDrawn, task: taskNow && taskNow.rect }));
    check(tag + ' 查岗头顶只留短伤害标记', !rcSt.texts.some(t => /查岗/.test(String(t))) && (rcSt.texts.some(t => /^[−\-]?\d+(?:\.\d+)?\s*HP$/.test(String(t).trim())) || rcSt.texts.some(t => /^受击$/.test(String(t).trim())) || rcSt.texts.length === 0), JSON.stringify(rcSt.texts.slice(0, 6)));
    await snap('v490_' + tag + '_rollcall');

    // 2) 查岗 + 命运卡 + 事件（真实 event 结束入队）
    const fateEv = await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      g.v46.fates = {}; g.v46.fateOrder = []; g.v46.fatePending = null;
      let fateOk = false, evOk = false;
      try { fateOk = window.__abs.v46.applyFate('salary'); } catch (e) { return { err:String(e) }; }
      g.v46.event = { id:'probe_done', def:{ id:'probe_done', name:'锦鲤许愿', color:'#22C55E', glyph:'愿', desc:'测试', kind:'stay', reward:{ gold:22, heal:0.15 } }, status:'running', zone:{ x:p.x + 30, y:p.y, r:80 }, t:2, dur:10, goal:3, stayT:1, progress:1, allowedHits:0, rewarded:false, marked:[], evtPickups:[] };
      g.v46.evtPickups = [];
      try { evOk = window.__abs.v46.endEvent(true, '完成'); } catch (e) { return { err:String(e) }; }
      return { fateOk, evOk, toast: g.v46.eventToast && { text:g.v46.eventToast.text, reward:g.v46.eventToast.reward }, centers:(g.centers || []).map(x => x.txt) };
    });
    await page.waitForTimeout(100); await rafWait(page); await rafWait(page);
    const feSt = await page.evaluate(() => ({ h: window.__muse37.hintState(), task: window.__muse38.taskInfo(), centers:(window.__abs.get().centers || []).map(x => x.txt), banners:(window.__abs.get().banners || []).map(x => x.text || x.txt), eventInfo: window.__muse38.eventInfo() }));
    const feTexts = await frameTexts(page);
    const feStr = normalizeTexts(feTexts);
    console.log(tag, 'FATE_EVENT', JSON.stringify({ fateEv, vis: feSt.h.visibleCount, cur: feSt.h.cur, danger: feSt.h.danger, pending: feSt.h.pending, queue: (feSt.h.queue || []).map(q => ({ p:q.prio, text:q.text })), centers: feSt.centers, banners: feSt.banners, ev: feSt.eventInfo && { state: feSt.eventInfo.state } }));
    console.log(tag, 'FATE_EVENT_TEXTS', JSON.stringify(feTexts.filter(x => /查岗|命运|锦鲤|事件|奖励|金币/.test(x.t))));
    check(tag + ' 查岗+命运卡+事件同帧中央仍只有 1 条（危险最高）', feSt.h.visibleCount === 1 && feSt.h.danger && feSt.h.danger.kind === 'rollCall' && !/命运卡|锦鲤许愿|事件完成/.test(feStr) && feSt.centers.length === 0 && feSt.banners.length === 0 && (feSt.h.queue || []).some(q => /命运卡|锦鲤许愿|事件完成/.test(q.text)), JSON.stringify({ queue: (feSt.h.queue || []).map(q => q.text), centers: feSt.centers, banners: feSt.banners }));
    check(tag + ' 事件成功播报与奖励进入统一队列（不丢失）', !!feSt.h.queue && feSt.h.queue.some(q => /事件完成：锦鲤许愿/.test(q.text) && /奖励：金币 \+22/.test(q.text)), JSON.stringify((feSt.h.queue || []).map(q => q.text)));
    check(tag + ' 查岗+命运卡+事件同帧玩家轮廓不被遮挡（横幅在上方区域）', !inRect({ x: W / 2, y: H / 2 }, feSt.h.lastDrawn), JSON.stringify(feSt.h.lastDrawn));
    await snap('v490_' + tag + '_rollcall_fate_event');

    // 3) 复活 + 查岗 + 事件同帧
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      window.__muse37.clearHints();
      if (Array.isArray(g.hazards)) g.hazards.length = 0;
      if (Array.isArray(g.texts)) g.texts.length = 0;
      p.revives = 1; p.hp = Math.max(1, Math.round((p.maxHp || 100) * 0.5)); p.invuln = 999;
      try { window.__abs.revivePrompt(1); window.__abs.confirmRevive(); } catch (e) {}
      g.hazards.push({ kind:'rollCall', x:p.x, y:p.y, r:160, dur:2.4, t:0.2, dmg:6, color:'#FF3B30' });
      g.idle = 0;
    });
    await page.waitForTimeout(100); await rafWait(page); await rafWait(page);
    const rvSt = await page.evaluate(() => ({ h: window.__muse37.hintState(), page: window.__abs.page(), hp: window.__abs.get().player.hp, inv: window.__abs.get().player.invuln, task: window.__muse38.taskInfo() }));
    const rvTexts = await frameTexts(page);
    console.log(tag, 'REVIVE_CALL', JSON.stringify({ vis: rvSt.h.visibleCount, cur: rvSt.h.cur, danger: rvSt.h.danger, pending: rvSt.h.pending, banner: rvSt.h.lastDrawn, page: rvSt.page, hp: rvSt.hp, inv: rvSt.inv }));
    console.log(tag, 'REVIVE_CALL_TEXTS', JSON.stringify(rvTexts.filter(x => /查岗|复活|无敌|清场/.test(x.t))));
    check(tag + ' 复活+查岗同帧中央仅查岗 1 条、复活排队', rvSt.h.visibleCount === 1 && rvSt.h.danger && rvSt.h.danger.kind === 'rollCall' && rvSt.h.pending && /复活成功/.test(rvSt.h.pending.text) && rvSt.page === 'playing' && rvSt.hp > 0 && rvSt.inv > 0, JSON.stringify({ cur: rvSt.h.cur, pending: rvSt.h.pending, page: rvSt.page }));
    check(tag + ' 复活+查岗同帧玩家轮廓完整（横幅不压中心）', !inRect({ x: W / 2, y: H / 2 }, rvSt.h.lastDrawn) && !overlap(rvSt.h.lastDrawn, rvSt.task && rvSt.task.rect), JSON.stringify(rvSt.h.lastDrawn));
    await snap('v490_' + tag + '_revive_rollcall');

    // 4) 查岗结束后复活单条接续
    await page.evaluate(() => { const g = window.__abs.get(); if (Array.isArray(g.hazards)) g.hazards.forEach(h => { h.t = h.dur + 0.01; }); g.idle = 0; });
    await page.waitForTimeout(140); await rafWait(page); await rafWait(page);
    const rvOnly = await page.evaluate(() => ({ h: window.__muse37.hintState(), page: window.__abs.page() }));
    const rvOnlyTexts = await frameTexts(page);
    console.log(tag, 'REVIVE_ONLY', JSON.stringify({ vis: rvOnly.h.visibleCount, cur: rvOnly.h.cur, banner: rvOnly.h.lastDrawn, pending: rvOnly.h.pending }));
    console.log(tag, 'REVIVE_ONLY_TEXTS', JSON.stringify(rvOnlyTexts.filter(x => /复活|无敌|清场|查岗/.test(x.t))));
    check(tag + ' 危险结束后复活播报单条接续，不叠字', rvOnly.h.visibleCount <= 1 && !!rvOnly.h.lastDrawn && /复活成功/.test(rvOnly.h.lastDrawn.text) && !inRect({ x: W / 2, y: H / 2 }, rvOnly.h.lastDrawn), JSON.stringify(rvOnly.h.lastDrawn));
    await snap('v490_' + tag + '_revive_only');

    // ===== G. 主动退出统一结算到账对账 + 结算进化名统一 =====
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      p.weapons = [{ id:'keyboard', lvl:6, t:0.1, evolved:true, disabledT:0 }, { id:'slipper', lvl:3, t:0.1, evolved:false, disabledT:0 }];
      p.passives = { cd:2, crit:2 };
      p.xp = -1e9; p.xpNeed = 1e12; p.hp = p.maxHp; p.invuln = 999; p.revives = 1;
      if (Array.isArray(g.enemies)) g.enemies.length = 0;
      if (Array.isArray(g.hazards)) g.hazards.length = 0;
      g.hazards = []; g.idle = 0;
      window.__muse37.clearHints();
    });
    await page.waitForTimeout(80); await rafWait(page);
    const goldBefore = await page.evaluate(() => window.__abs.prof().gold);
    await page.evaluate(() => window.__abs.pause()); await page.waitForTimeout(140);
    await page.evaluate(() => { const G = window.__abs.get(); G.gold = 37; G.kills = 6; G.t = 42; G._v4636Rt = 42; });
    await page.evaluate(() => window.__abs.setPauseConfirm('exit'));
    await page.evaluate(() => window.__abs.key('Enter'));
    const pgOver = await waitPage('over');
    await page.waitForTimeout(240);
    const uni = await page.evaluate(() => window.__muse37.uniState());
    const goldAfter = await page.evaluate(() => window.__abs.prof().gold);
    const overTexts = await frameTexts(page);
    const overStr = normalizeTexts(overTexts);
    console.log(tag, 'RESULT', JSON.stringify({ pgOver, credited: uni.model && uni.model.credited, pre: uni.model && uni.model.pre, post: uni.model && uni.model.post, goldBefore, goldAfter, end: uni.model && uni.model.endReason, buildRows: uni.model && uni.model.buildRows, evo: uni.model && uni.model.evo }));
    const buildWeaponRow = ((uni.model && uni.model.buildRows) || []).find(r => r.label === '武器') || {};
    check(tag + ' 主动退出统一结算到账对账一致', pgOver === 'over' && !!uni.active && uni.model.endReason === '主动退出' && uni.model.credited === Math.floor(37 * 0.5) && goldAfter - goldBefore === uni.model.credited && uni.model.pre === goldBefore && uni.model.post === goldAfter, JSON.stringify({ credited: uni.model && uni.model.credited, delta: goldAfter - goldBefore, before: goldBefore, after: goldAfter }));
    check(tag + ' 结算/统一复盘进化名统一为「祖安键盘风暴」', uni.model && /祖安键盘风暴/.test(JSON.stringify(uni.model)) && !/键盘侠附体\s*(→|->)\s*键盘战神/.test(JSON.stringify(uni.model)) && /祖安键盘风暴/.test(overStr) && !/键盘战神/.test(overStr) && /祖安键盘风暴 Lv6/.test(buildWeaponRow.text || '') && !/键盘侠附体 Lv6/.test(buildWeaponRow.text || ''), JSON.stringify({ weaponRow: buildWeaponRow.text, evo: uni.model && uni.model.evo }));
    check(tag + ' 统一结算 3 按钮在屏内', Array.isArray(uni.buttons) && uni.buttons.map(b => b.label).join('|') === '同构筑再来|换流派重开|回主页' && uni.buttons.every(b => inScreen(b, W, H)), JSON.stringify(uni.buttons));
    await snap('v490_' + tag + '_result');
    const homeBtn = uni.buttons.find(b => b.id === 'home');
    if (homeBtn) { await clickAt(homeBtn.x + homeBtn.w / 2, homeBtn.y + homeBtn.h / 2); await waitPage('main'); }
    check(tag + ' 统一结算回主页', (await page.evaluate(() => window.__abs.page())) === 'main');

    const errReal = errors.filter(e => !/offline|Failed to fetch|net::ERR/i.test(e));
    check(tag + ' 无页面错误/绘制异常', errReal.length === 0 && (await page.evaluate(() => (window.__muse38.lastDrawErr() || '') + (window.__muse40 && window.__muse40.err ? window.__muse40.err() : ''))) === '', JSON.stringify(errReal.slice(0, 4)));
  } finally {
    await context.close();
  }
}

(async () => {
  await withBrowser(async ({ browser, origin }) => {
    await runViewport(browser, origin, { tag: 'desktop', width: 1280, height: 800, touch: false });
    await runViewport(browser, origin, { tag: 'mobile', width: 390, height: 844, touch: true });
  });
  const fail = results.filter(r => !r.ok);
  console.log('SUMMARY total=' + results.length + ' pass=' + (results.length - fail.length) + ' fail=' + fail.length);
  if (fail.length) { console.log('FAILED:', JSON.stringify(fail, null, 1)); process.exitCode = 2; }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });






