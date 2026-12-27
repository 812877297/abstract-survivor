// V4.9.1 最终统一回归：
// 1) 正常/暴富/摸鱼/每日/剧情/BOSS/秘境 各进一次：开局→暂停→退出→统一结算→回主页；金币到账 = 余额差
// 2) 旧存档金币/解锁/每日最佳/v45 进度不丢；刷新版本号 4.9.1
// 3) 桌面 1280x800 + 手机 390x844 主页/战斗/暂停/结算四屏截图 + 基本布局断言；无中央横幅叠字
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const assets = path.resolve(process.argv[2] || path.join(root, 'assets'));
const outDir = path.resolve(process.argv[3] || path.join(root, '../p1v490/regress'));
fs.mkdirSync(outDir, { recursive: true });
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { const _pwPaths = [root, path.join(root, '../p5-browser')]; if (process.env.PLAYWRIGHT_PATH) _pwPaths.unshift(process.env.PLAYWRIGHT_PATH); chromium = require(require.resolve('playwright', { paths: _pwPaths })).chromium; }
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/favicon.ico') return res.writeHead(204).end();
  const file = pathname === '/platform/adapter.js' ? path.join(root, 'platform', 'adapter.js')
    : pathname === '/' ? path.join(root, 'index.html')
    : /^\/assets\/(chars|bg)\/[\w/-]+\.(png|webp|json)$/.test(pathname) ? path.join(assets, pathname.slice(8)) : null;
  if (!file || !fs.existsSync(file)) return res.writeHead(404).end();
  const type = { '.js': 'application/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.html': 'text/html; charset=utf-8' };
  res.writeHead(200, { 'Content-Type': type[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const INIT_SCRIPT = () => {
  try { Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); } catch (e) {}
  try { window.addEventListener('blur', e => e.stopImmediatePropagation(), true); } catch (e) {}
  try { document.addEventListener('visibilitychange', e => e.stopImmediatePropagation(), true); } catch (e) {}
  try {
    const _raf = window.requestAnimationFrame.bind(window);
    let _lastT = 0, _fakeT = 0;
    window.requestAnimationFrame = function (cb) {
      return _raf(function (t) {
        if (!_lastT) _fakeT = t; else _fakeT += Math.min(33, Math.max(0, t - _lastT));
        _lastT = t;
        cb(_fakeT);
      });
    };
  } catch (e) {}
};

async function makePage(browser, origin, width, height, touch, opts) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
  const errors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(16000);
  page.on('pageerror', err => { errors.push(String(err)); });
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route('**/*', route => {
    if (['xhr', 'fetch'].includes(route.request().resourceType()) && !route.request().url().includes('/assets/')) {
      return route.fulfill({ json: { ok: false, offline: true }, headers: { 'Access-Control-Allow-Origin': '*' } });
    }
    return route.request().url().startsWith(origin + '/') ? route.continue() : route.abort();
  });
  await page.addInitScript(INIT_SCRIPT);
  if (opts && opts.oldSave) await page.addInitScript(opts.oldSave, opts.oldSaveArg);
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__abs && ['guide', 'main'].includes(window.__abs.page()));
  return { context, page, errors };
}
const rectOK = (r, W, H) => r && r.w > 0 && r.h > 0 && r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= W + 0.5 && r.y + r.h <= H + 0.5;
const overlap = (a, b) => !!(a && b && a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5 && a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5);

async function runModeSuite(browser, origin, tag, width, height, touch, modes) {
  const { context, page, errors } = await makePage(browser, origin, width, height, touch);
  const raf = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const clickAt = async (x, y) => { await page.evaluate(({ x, y }) => window.__abs.clickAt(x, y), { x, y }); await raf(); };
  const snap = async name => { await raf(); await page.screenshot({ path: path.join(outDir, tag + '-' + name + '.png'), scale: 'css' }); };
  const waitPage = async (want, ms = 8000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const pg = await page.evaluate(() => window.__abs.page());
      if (Array.isArray(want) ? want.includes(pg) : pg === want) return pg;
      await page.waitForTimeout(80);
    }
    return await page.evaluate(() => window.__abs.page());
  };
  const uni = () => page.evaluate(() => window.__muse37.uniState());
  const profGold = () => page.evaluate(() => window.__abs.prof().gold);

  if (await page.evaluate(() => window.__abs.page() === 'guide')) {
    await clickAt(1, 1);
    await page.waitForFunction(() => window.__abs.page() === 'main');
  }
  const cleanProf = async (gold, mode) => {
    await page.evaluate(({ gold, mode }) => {
      try { localStorage.clear(); } catch (e) {}
      const p = window.__abs.prof();
      p.mode = mode || 'normal'; p.char = 'worker'; p.manual20 = 'slipper'; p.gold = gold; p.totalRuns = 0; p.totalWins = 0; delete p.daily;
      if (!p.modes) p.modes = {}; p.modes.hell = true;
      if(mode==='normal'){
        p.modes.endless=true;
        p.chars.moyu={unlocked:true};
        delete p.chars.kb;
      }
      if (!p.v45) p.v45 = {};
      p.v45.rushRun = null; p.v45.dungeonRun = null; p.v45.mastery = 0; p.v45.skinShards = 0;
      p.v4638 = { lastStart: { mode: mode || 'normal', char: 'worker', weapon: 'slipper', weaponId: 'slipper', rule: '' } };
      window.__abs.saveProf();
    }, { gold, mode });
  };
  const clickUniBtn = async (id, wantPages) => {
    const us = await uni();
    const b = us.buttons.find(x => x.id === id);
    assert.ok(b, 'button ' + id + ' exists');
    await clickAt(b.x + b.w / 2, b.y + b.h / 2);
    const pg = await waitPage(wantPages || 'main');
    return pg;
  };
  const checkUni = (us, label, allowReasons) => {
    assert.ok(us.active, label + ': unified result active');
    const m = us.model;
    assert.ok(m && m.modeName && m.endReason && m.rank, label + ': basic fields');
    if (allowReasons) assert.ok(allowReasons.includes(m.endReason), label + ': endReason ' + m.endReason + ' in ' + JSON.stringify(allowReasons));
    assert.ok(Array.isArray(m.goldLines) && m.goldLines.length >= 2, label + ': goldLines');
    assert.ok(Array.isArray(m.rewardLines) && m.rewardLines.length >= 1, label + ': rewardLines');
    assert.deepEqual(us.buttons.map(b => b.label), ['同构筑再来', '换流派重开', '回主页'], label + ': 3 buttons');
    const s = JSON.stringify(m);
    assert.ok(!/undefined|NaN|"null"|\[object/i.test(s), label + ': model clean ' + s.slice(0, 260));
    assert.ok(typeof m.credited === 'number' && isFinite(m.credited), label + ': credited finite');
    assert.ok(Array.isArray(m.taskLines) && m.taskLines.length >= 1, label + ': taskLines present');
    assert.ok(Array.isArray(m.goalLines) && m.goalLines.length >= 1, label + ': goalLines present');
    assert.ok(!/暂不可用/.test(s), label + ': no 暂不可用');
    for (const b of us.buttons) assert.ok(rectOK(b, width, height), label + ': button in viewport ' + b.id);
    return m;
  };
  const pauseClassicAndExit = async (label) => {
    assert.equal(await page.evaluate(() => window.__abs.page()), 'playing', label + ': playing before pause');
    if (label==='normal') {
      const levels=await page.evaluate(() => {
        const g=window.__abs.get();
        const kb={...g.player.weapons[0],id:'keyboard',t:999};
        g.player.weapons.push(kb);
        g.t=45.1;
        return [1,2,5,3].map(level=>{
          kb.lvl=level;
          const v=window.__muse38.goalInfo();
          return [v.cur,v.need,v.gapText];
        });
      });
      assert.deepEqual(levels,[1,2,5,3].map(n=>[n,6,'还差 '+(6-n)+' 级']));
      await page.waitForFunction(() => window.__abs.get().v46.classic.stageRewards[45],null,{timeout:3000});
    }
    await page.evaluate(() => window.__abs.pause());
    await page.waitForTimeout(140);
    assert.equal(await page.evaluate(() => window.__abs.page()), 'paused', label + ': paused');
    // 暂停页布局 + 构筑信息
    const pinfo = await page.evaluate(() => {
      const b = window.__muse38.buildInfo(); const pr = window.__muse38.pauseRects();
      return { hasBuild: !!(b && b.weapons && b.weapons.length), rects: pr, panel: pr && (pr.panel || pr.resume) };
    });
    assert.ok(pinfo.hasBuild, label + ': pause build info non-empty');
    if(label==='normal'){
      const r=pinfo.rects.fps;
      assert.ok(rectOK(r,width,height) && !overlap(r,pinfo.rects.sound));
      await clickAt(r.x+r.w/2,r.y+r.h/2);
      assert.ok(await page.evaluate(()=>window.__muse42.showFps));
      const resume=pinfo.rects.resume;
      await clickAt(resume.x+resume.w/2,resume.y+resume.h/2);
      assert.equal(await waitPage('playing'),'playing');
      await page.waitForFunction(()=>window.__muse42.fps>0,null,{timeout:4000});
      await snap('fps');
      await page.evaluate(()=>window.__abs.pause());
      await raf();
      assert.equal(await page.evaluate(()=>window.__abs.page()),'paused');
    }
    await snap('pause-' + label);
    // 固定本局金币 → 退出结算 → 余额差必须等于 credited
    const goldBefore = await profGold();
    await page.evaluate(() => { const G = window.__abs.get(); G.gold = 37; G.kills = 6; G.t = 42; G._v4636Rt = 42; });
    await page.evaluate(() => window.__abs.setPauseConfirm('exit'));
    await page.evaluate(() => window.__abs.key('Enter'));
    const pg = await waitPage('over');
    assert.equal(pg, 'over', label + ': pause exit -> over (unified)');
    await page.waitForTimeout(240);
    const us = await uni();
    const m = checkUni(us, label, ['主动退出']);
    const goldAfter = await profGold();
    if(label==='normal'){
      console.log('RECEIPT', JSON.stringify([m.goldLines,m.goalLines,m.taskLines]));
      assert.match(m.goalLines.join(' '),/3\/6.*还差 3 级/);
      assert.match(m.taskLines.join(' '),/经典阶段任务：1\/6.*阶段奖励：已领取 1 项/);
      assert.ok(m.goldLines.some(t=>/^阶段奖励\s+\+G10（/.test(t)));
      assert.ok(m.goldLines.some(t=>/^退出保留金币\s+\+G18（/.test(t)));
    }
    assert.equal(m.credited, Math.floor(37 * 0.5), label + ': exit credited = floor(37*50%)');
    assert.equal(goldAfter - goldBefore, m.credited, label + ': PROF.gold delta == credited (' + goldBefore + '->' + goldAfter + ' vs ' + m.credited + ')');
    assert.equal(m.pre, goldBefore, label + ': model.pre == goldBefore');
    assert.equal(m.post, goldAfter, label + ': model.post == goldAfter');
    console.log('[' + tag + '][' + label + ']', JSON.stringify({ kind: m.kind, end: m.endReason, mode: m.modeName, rank: m.rank, credit: m.credited, pre: m.pre, post: m.post, delta: goldAfter - goldBefore }));
    await snap('result-' + label);
    assert.equal(await clickUniBtn('home', 'main'), 'main', label + ': 回主页 -> main');
    const back = await page.evaluate(() => window.__abs.page());
    assert.equal(back, 'main', label + ': back page main');
    if(label==='normal'){
      const goal=await page.evaluate(()=>window.__muse38.homeState().goal);
      assert.deepEqual([goal.cur,goal.need,goal.gapText],[3,6,'还差 3 级']);
      await snap('home-keyboard');
    }
  };
  const pauseV45AndExit = async (label, allowReasons) => {
    assert.equal(await page.evaluate(() => window.__abs.page()), 'playing', label + ': playing before pause');
    await page.evaluate(() => window.__abs.v45.pause());
    await page.waitForTimeout(140);
    assert.equal(await page.evaluate(() => window.__abs.page()), 'paused', label + ': paused');
    await page.evaluate(() => { const G = window.__abs.get(); G.t = 65; G._v4636Rt = 65; G.gold = 20; G.kills = 9; });
    await snap('pause-' + label);
    const goldBefore = await profGold();
    const ok = await page.evaluate(() => window.__abs.v45.clickPause('exit'));
    assert.ok(ok, label + ': clickPause exit');
    const pg = await waitPage(['over', 'win']);
    assert.equal(pg, 'over', label + ': exit -> over');
    await page.waitForTimeout(240);
    const us = await uni();
    const m = checkUni(us, label, allowReasons);
    const goldAfter = await profGold();
    assert.equal(goldAfter - goldBefore, m.credited, label + ': PROF.gold delta == credited (' + goldBefore + '->' + goldAfter + ' vs ' + m.credited + ')');
    assert.equal(m.pre, goldBefore, label + ': model.pre == goldBefore');
    assert.equal(m.post, goldAfter, label + ': model.post == goldAfter');
    console.log('[' + tag + '][' + label + ']', JSON.stringify({ kind: m.kind, end: m.endReason, mode: m.modeName, rank: m.rank, credit: m.credited, pre: m.pre, post: m.post, delta: goldAfter - goldBefore }));
    await snap('result-' + label);
    assert.equal(await clickUniBtn('home', 'main'), 'main', label + ': 回主页 -> main');
  };
  const battleAssert = async (label) => {
    const st = await page.evaluate(() => {
      const b = window.__muse37.hintState();
      let map = null, task = null;
      try { map = window.__muse38.mapInfo(); } catch (e) {}
      try { task = window.__muse38.taskInfo(); } catch (e) {}
      return { visibleCount: b.visibleCount, map, task };
    });
    assert.ok(st.visibleCount <= 1, label + ': central banner <= 1, got ' + st.visibleCount);
    if (st.map && st.map.visible) assert.ok(rectOK(st.map.minimap, width, height), label + ': minimap in viewport ' + JSON.stringify(st.map.minimap));
    if (st.task && st.task.visible) assert.ok(rectOK(st.task.rect || st.task, width, height), label + ': task card in viewport ' + JSON.stringify(st.task.rect || st.task));
  };

  let homeSnapped = false;
  for (const mode of modes) {
    await cleanProf(500, (mode === 'normal' || mode === 'rich' || mode === 'moyu') ? mode : 'normal');
    if (mode === 'normal' || mode === 'rich' || mode === 'moyu') {
      await page.evaluate(() => { window.__abs.v45.openMain(); });
      await raf(); await raf();
      const hs = await page.evaluate(() => window.__muse38.homeState());
      assert.match(hs.cfgText,/^上次：/);
      const stable=await page.evaluate(() => {
        const p=window.__abs.prof(), last=p.v4638.lastStart;
        const original=window.__muse38.homeState().cfgText;
        const backup=p.manual20; p.manual20='keyboard';
        const changed=window.__muse38.homeState().cfgText;
        p.manual20=backup;
        return original===changed && last.weaponId==='slipper';
      });
      assert.ok(stable,'last played config independent of recommendation');
      assert.ok(rectOK(hs.rects.main, width, height), mode + ': home main btn in viewport');
      assert.ok(!overlap(hs.rects.main, hs.rects.swap), mode + ': home main/swap no overlap');
      assert.ok(!overlap(hs.rects.more, hs.rects.info), mode + ': home more/info no overlap');
      assert.ok(!overlap(hs.rects.info, hs.rects.goal), mode + ': home info/goal no overlap');
      assert.ok(hs.goal && hs.goal.gapText && typeof hs.goal.cur === 'number', mode + ': home goal cur/need/gap');
      if (!homeSnapped) { await snap('home'); homeSnapped = true; }
      // 老玩家：点击主页“一键开割”，记住上次模式 → 直接开局
      await clickAt(hs.rects.main.x + hs.rects.main.w / 2, hs.rects.main.y + hs.rects.main.h / 2);
      assert.equal(await waitPage('playing'), 'playing', mode + ': 一键开割 -> playing');
      await page.waitForTimeout(320);
      const info = await page.evaluate(() => { const G = window.__abs.get(); return { modeId: G && G.modeId, isDaily: !!(G && G.isDaily) }; });
      assert.equal(info.modeId, mode, mode + ': G.modeId');
      await battleAssert(mode);
      await snap('battle-' + mode);
      await pauseClassicAndExit(mode);
    } else if (mode === 'daily') {
      await page.evaluate(() => { window.__abs.v45.openMain(); });
      await page.evaluate(() => window.__abs.start({ daily: true }));
      const pg = await waitPage('playing');
      if (pg !== 'playing') {
        await page.evaluate(() => { try { window.__abs.dailyStart(); } catch (e) {} });
        await page.waitForTimeout(300);
      }
      assert.equal(await waitPage('playing'), 'playing', 'daily: start playing');
      await page.waitForTimeout(320);
      const info = await page.evaluate(() => { const G = window.__abs.get(); return { modeId: G && G.modeId, isDaily: !!(G && G.isDaily) }; });
      assert.ok(info.isDaily, 'daily: G.isDaily true, got ' + JSON.stringify(info));
      await battleAssert('daily');
      await snap('battle-daily');
      await pauseClassicAndExit('daily');
    } else if (mode === 'story') {
      await page.evaluate(() => { window.__abs.v45.openMap(); window.__abs.v45.startStage('1-1'); });
      assert.equal(await waitPage('playing'), 'playing', 'story: start playing');
      await page.evaluate(() => window.__abs.v45.god(true));
      await page.waitForTimeout(320);
      const st = await page.evaluate(() => ({ vmode: window.__abs.get().v45 && window.__abs.get().v45.mode, stageId: window.__abs.get().v45 && window.__abs.get().v45.stageId }));
      assert.equal(st.vmode, 'story', 'story: v45.mode story');
      await battleAssert('story');
      await snap('battle-story');
      await pauseV45AndExit('story', ['主动撤离']);
    } else if (mode === 'boss') {
      await page.evaluate(() => { window.__abs.v45.openMap(); window.__abs.v45.startRush(true); });
      assert.equal(await waitPage('playing'), 'playing', 'boss: start playing');
      await page.evaluate(() => window.__abs.v45.god(true));
      await page.waitForTimeout(420);
      const st = await page.evaluate(() => ({ vmode: window.__abs.get().v45 && window.__abs.get().v45.mode }));
      assert.equal(st.vmode, 'rush', 'boss: v45.mode rush');
      await battleAssert('boss');
      await snap('battle-boss');
      await pauseV45AndExit('boss', ['暂离保留进度']);
    } else if (mode === 'dungeon') {
      await page.evaluate(() => { window.__abs.v45.openMap(); window.__abs.v45.startDungeon(20261226); });
      assert.equal(await waitPage('playing'), 'playing', 'dungeon: start playing');
      await page.evaluate(() => window.__abs.v45.god(true));
      await page.waitForTimeout(420);
      const st = await page.evaluate(() => ({ vmode: window.__abs.get().v45 && window.__abs.get().v45.mode }));
      assert.equal(st.vmode, 'dungeon', 'dungeon: v45.mode dungeon');
      await battleAssert('dungeon');
      await snap('battle-dungeon');
      await pauseV45AndExit('dungeon', ['暂离保留进度', '主动撤离', '主动退出']);
    }
    console.log('[' + tag + '] mode PASS:', mode);
  }
  console.log('[' + tag + '] errors:', JSON.stringify(errors.slice(0, 6)));
  assert.equal(errors.length, 0, tag + ': no page errors');
  await context.close();
  console.log('PASS regression [' + tag + ']');
}

async function oldSaveTest(browser, origin, tag, width, height, touch) {
  const OLD_SAVE = {
    schemaVersion: 1, v: 1, gold: 4321, mode: 'normal', char: 'worker', manual20: 'slipper',
    modes: { normal: true, hell: true }, chars: { worker: { unlocked: true }, keyboard: { unlocked: true } },
    dailyChallenge: { '2026-12-25': { score: 12345, kills: 88, dmg: 99999, time: 270 } },
    v45: { mastery: 17, skinShards: 6, unlocked: { '1-2': true, '1-3': true }, stages: { '1-1': { cleared: true, stars: 3 } }, bossRush: { clears: 2, bestScore: 900 }, rushBadges: ['rush3'], storyFrags: 5 }
  };
  const oldSave = (save) => {
    try {
      if (!sessionStorage.getItem('__m38_old_injected')) {
        sessionStorage.setItem('__m38_old_injected', '1');
        localStorage.clear();
        localStorage.setItem('abs_save_guest', JSON.stringify(save));
      }
    } catch (e) {}
  };
  const { context, page, errors } = await makePage(browser, origin, width, height, touch, { oldSave: oldSave, oldSaveArg: OLD_SAVE });
  const raf = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const clickAt = async (x, y) => { await page.evaluate(({ x, y }) => window.__abs.clickAt(x, y), { x, y }); await raf(); };
  if (await page.evaluate(() => window.__abs.page() === 'guide')) {
    await clickAt(1, 1);
    await page.waitForFunction(() => window.__abs.page() === 'main');
  }
  const readState = () => page.evaluate(() => {
    const p = window.__abs.prof();
    const v = p.v45 || {};
    return {
      ver: window.__abs.info().ver, muse38: window.__muse38.version, muse39: window.__muse39.version, muse40: window.__muse40 && window.__muse40.version,
      gold: p.gold, mode: p.mode, hell: !!(p.modes && p.modes.hell),
      daily: p.dailyChallenge && p.dailyChallenge['2026-12-25'] ? p.dailyChallenge['2026-12-25'].score : null,
      mastery: v.mastery, shards: v.skinShards, unlock12: !!(v.unlocked && v.unlocked['1-2']), stage11: v.stages && v.stages['1-1'] ? v.stages['1-1'].stars : null,
      rushClears: v.bossRush && v.bossRush.clears, badges: v.rushBadges || []
    };
  });
  const st1 = await readState();
  console.log('[' + tag + '][oldsave] first', JSON.stringify(st1));
  assert.equal(st1.ver, '4.9.1', 'version 4.9.1');
  assert.equal(st1.muse38, '4.9.1', 'muse38 version 4.9.1');
  assert.equal(st1.muse39, '4.9.1', 'muse39 version 4.9.1');
  assert.equal(st1.muse40, '4.9.1', 'muse40 version 4.9.1');
  assert.equal(st1.gold, 4321, 'old save gold kept');
  assert.equal(st1.hell, true, 'old save unlock kept');
  assert.equal(st1.daily, 12345, 'old save daily best kept');
  assert.equal(st1.mastery, 17, 'old save v45 mastery kept');
  assert.equal(st1.shards, 6, 'old save v45 shards kept');
  assert.equal(st1.unlock12, true, 'old save v45 unlocked kept');
  assert.equal(st1.stage11, 3, 'old save v45 stage stars kept');
  assert.equal(st1.rushClears, 2, 'old save rush clears kept');
  assert.ok(st1.badges.includes('rush3'), 'old save rush badge kept');
  await raf(); await raf();
  const hs = await page.evaluate(() => window.__muse38.homeState());
  assert.equal(hs.newPlayer, false, 'old save recognized as old player');
  assert.ok(/^当前：/.test(hs.cfgText), 'old save without lastStart: ' + hs.cfgText);
  await page.screenshot({ path: path.join(outDir, tag + '-oldsave-main.png'), scale: 'css' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__abs && ['guide', 'main'].includes(window.__abs.page()));
  if (await page.evaluate(() => window.__abs.page() === 'guide')) {
    await clickAt(1, 1);
    await page.waitForFunction(() => window.__abs.page() === 'main');
  }
  await page.waitForTimeout(160);
  const st2 = await readState();
  console.log('[' + tag + '][oldsave] reload', JSON.stringify(st2));
  assert.equal(st2.ver, '4.9.1', 'reload version 4.9.1');
  assert.equal(st2.gold, 4321, 'reload gold kept');
  assert.equal(st2.hell, true, 'reload unlock kept');
  assert.equal(st2.daily, 12345, 'reload daily best kept');
  assert.equal(st2.mastery, 17, 'reload mastery kept');
  assert.equal(st2.unlock12, true, 'reload v45 unlock kept');
  await page.screenshot({ path: path.join(outDir, tag + '-oldsave-reload.png'), scale: 'css' });
  assert.equal(errors.length, 0, 'oldsave no page errors: ' + errors.slice(0, 3).join('|'));
  await context.close();
  console.log('PASS old save [' + tag + ']');
}

(async () => {
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('const APP_VERSION = \'4.9.1\'') || indexHtml.includes('const APP_VERSION="4.9.1"') || /APP_VERSION\s*=\s*['"]4\.9\.0['"]/.test(indexHtml), 'index.html APP_VERSION 4.9.1');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await runModeSuite(browser, origin, 'desktop', 1280, 800, false, ['normal', 'rich', 'moyu', 'daily', 'story', 'boss', 'dungeon']);
    await oldSaveTest(browser, origin, 'desktop', 1280, 800, false);
    await runModeSuite(browser, origin, 'mobile', 390, 844, true, ['normal', 'rich', 'moyu', 'daily', 'story', 'boss', 'dungeon']);
    await oldSaveTest(browser, origin, 'mobile', 390, 844, true);
  } finally {
    await browser.close(); server.close();
  }
  console.log('==== V4.9.1 REGRESSION ALL PASS ====');
})().catch(e => { console.error('REGRESS FAILED:', e && e.stack || e); process.exitCode = 1; });







