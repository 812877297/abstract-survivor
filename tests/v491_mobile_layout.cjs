// V4.9.1 手机竖屏 HUD 专项验收：任务卡上移/行距、提示横幅不压任务卡与头顶血条（含向上移动时）
const { withBrowser, makePage, path, fs } = require('./p1_38_common.cjs');
const outDir = path.resolve(process.argv[3] || path.join(__dirname, '../mobile491_out'));
fs.mkdirSync(outDir, { recursive: true });

const results = [];
function check(name, ok, extra) {
  results.push({ name, ok: !!ok, extra: extra == null ? '' : String(extra).slice(0, 700) });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' :: ' + String(extra).slice(0, 500) : ''));
}
const rafWait = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));

async function installTextProbe(page) {
  await page.evaluate(() => {
    if (window.__ftPatched) return;
    window.__ftPatched = true; window.__ft = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y, mw) {
      try { window.__ft.push({ t: String(t), x: Math.round(x), y: Math.round(y), align: this.textAlign, f: this.font }); } catch (e) {}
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
function findHpText(texts, W, H) {
  return texts.filter(x => /^\d+\/\d+$/.test(x.t) && Math.abs(x.x - W / 2) < 10 && x.y > H * 0.3 && x.y < H * 0.7)
    .sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0] || null;
}
async function startPhone(page) {
  await page.evaluate(() => {
    const p = window.__abs.prof();
    p.gold = 400; p.mode = 'normal'; p.char = 'worker'; p.manual20 = '';
    p.guideSeen = true; p.tut = { gem: true };
    p.v4638 = { lastStart: { mode: 'normal', char: 'worker', weapon: 'slipper', weaponId: 'slipper', rule: '' } };
    window.__abs.saveProf();
  });
  await rafWait(page);
  await page.evaluate(() => { try { window.__muse34SetAutoCard(false); window.__muse38.quickStart(); } catch (e) { window.__err = String(e); } });
  await page.waitForTimeout(520); await rafWait(page);
  for (let i = 0; i < 3; i++) {
    const paused = await page.evaluate(() => { const g = window.__abs.get(); return !!(g && (g.paused || (g.v46 && g.v46.paused) || g.pausedByBlur)); });
    if (!paused) break;
    // 点“继续游戏”按钮区域（若 headless 失焦触发暂停）
    const btn = await page.evaluate(() => {
      const r = window.__muse38 && window.__muse38.pauseRects && window.__muse38.pauseRects();
      return r && r[0] ? r[0] : null;
    });
    if (btn) await page.evaluate(({ x, y }) => window.__abs.clickAt(x, y), { x: btn.x + btn.w / 2, y: btn.y + btn.h / 2 });
    await page.waitForTimeout(250); await rafWait(page);
  }
}

async function runViewport(browser, origin, cfg) {
  const { context, page, errors } = await makePage(browser, origin, cfg);
  const W = cfg.width, H = cfg.height, tag = cfg.tag;
  try {
    await installTextProbe(page);
    await startPhone(page);
    await page.evaluate(() => { window.__ft = []; });
    await rafWait(page);
    const openTexts = await frameTexts(page);
    const st = await page.evaluate(() => {
      const g = window.__abs.get();
      return { page: window.__abs.page(), ti: window.__muse38.taskInfo(), hint: window.__muse37.hintState(), paused: g && !!(g.paused || g.pausedByBlur), moving: g && g.player && g.player.moving, py: g && g.player && g.player.y };
    });
    const rect = st.ti && st.ti.rect;
    const pill = openTexts.find(x => /^首局小目标/.test(x.t));
    const hpIdle = findHpText(openTexts, W, H);
    const obj = openTexts.find(x => /存活并熟悉工位/.test(x.t));
    const rew = openTexts.find(x => /^奖励：/.test(x.t));
    const nxt = openTexts.find(x => /^下阶段：/.test(x.t));
    const openBan = st.hint && st.hint.lastDrawn;

    check(tag + ' 手机竖屏任务卡上移到 y=124', !!rect && rect.y === 124 && rect.h === 90 && rect.x === 8, JSON.stringify(rect));
    check(tag + ' 首局小目标胶囊与任务卡保持间距', !!pill && !!rect && (rect.y - (pill.y + 12)) >= 8 && (rect.y - (pill.y + 12)) <= 16, JSON.stringify({ pillTextY: pill && pill.y, pillBottom: pill && pill.y + 12, taskTop: rect && rect.y, gap: pill && rect && rect.y - (pill.y + 12) }));
    check(tag + ' 任务卡内目标文案不贴进度条', !!obj && !!rew && !!nxt && !!rect && (rew.y - obj.y) >= 28 && (nxt.y - rew.y) >= 14 && Math.abs(obj.y - (rect.y + 34)) <= 1 && Math.abs(rew.y - (rect.y + 63)) <= 1 && Math.abs(nxt.y - (rect.y + 78)) <= 1,
      JSON.stringify({ taskY: rect && rect.y, objY: obj && obj.y, barTop: rect && rect.y + 45, rewardY: rew && rew.y, nextY: nxt && nxt.y }));
    check(tag + ' 开局横幅位于任务卡下方且不压血条', !!openBan && !!rect && !!hpIdle && openBan.y >= rect.y + rect.h + 12 && (openBan.y + openBan.h) <= hpIdle.y - 18,
      JSON.stringify({ banner: { x: openBan && openBan.x, y: openBan && openBan.y, w: openBan && openBan.w, h: openBan && openBan.h, bottom: openBan && openBan.y + openBan.h }, task: rect, hpTextY: hpIdle && hpIdle.y, clear: openBan && hpIdle && (hpIdle.y - 18 - (openBan.y + openBan.h)) }));
    await page.screenshot({ path: path.join(outDir, `v491_${tag}_open.png`), scale: 'css' });

    // 向上移动：相机滞后使头顶血条上移，检查 2 行开局横幅仍不遮挡
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(700);
    const mvTexts = await frameTexts(page);
    const mvSt = await page.evaluate(() => {
      const g = window.__abs.get();
      return { moving: g && g.player && g.player.moving, py: g && g.player && g.player.y, hint: window.__muse37.hintState(), paused: g && !!(g.paused || g.pausedByBlur) };
    });
    const hpMv = findHpText(mvTexts, W, H);
    const mvBan = mvSt.hint && mvSt.hint.lastDrawn;
    await page.screenshot({ path: path.join(outDir, `v491_${tag}_moving.png`), scale: 'css' });
    await page.keyboard.up('ArrowUp');
    check(tag + ' 向上移动时横幅不压头顶血条', !!hpMv && !!mvBan && (mvBan.y + mvBan.h) <= hpMv.y - 18,
      JSON.stringify({ moving: mvSt.moving, py: mvSt.py, hpTextIdleY: hpIdle && hpIdle.y, hpTextMoveY: hpMv && hpMv.y, banner: mvBan && { y: mvBan.y, h: mvBan.h, bottom: mvBan.y + mvBan.h }, clear: mvBan && hpMv && (hpMv.y - 18 - (mvBan.y + mvBan.h)) }));
    check(tag + ' 向上移动确实发生（相机滞后场景成立）', !!mvSt.moving && mvSt.py < -10 && !!hpMv && hpMv.y < hpIdle.y - 10, JSON.stringify({ moving: mvSt.moving, py: mvSt.py, idleY: hpIdle && hpIdle.y, moveY: hpMv && hpMv.y }));

    // 查岗危险横幅（清场后真实触发），检查单条 + 不压任务卡/血条
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      if (Array.isArray(g.enemies)) g.enemies.length = 0;
      if (Array.isArray(g.texts)) g.texts.length = 0;
      if (Array.isArray(g.hazards)) g.hazards.length = 0;
      g.chests = []; g.heals = []; g.boss = null; g.v46.event = null; g.v46.eventToast = null; g.v46.nextEventT = 999999; g.v46.nextFateT = 999999; g.facilities = [];
      p.x = 0; p.y = 0; g.cam.x = 0; g.cam.y = 0; p.dirx = 1; p.diry = 0; p.invuln = 999; p.hp = p.maxHp; p.revives = 1; p.xp = -1e9; p.xpNeed = 1e12;
      g.t = 90; g.idle = 50; g.idleT = 0; g.v46.isNewbieRun = false; g.v4634NewbieRun = false; g._v4634FirstGoalDone = true; g.tutHints = null;
      window.__muse37.clearHints();
    });
    await page.waitForTimeout(120); await rafWait(page);
    await page.evaluate(() => {
      const g = window.__abs.get(), p = g.player;
      g.hazards.push({ kind: 'rollCall', x: p.x, y: p.y, r: 160, dur: 2.4, t: 0.2, dmg: 6, color: '#FF3B30' });
      try { loseHealth(6, '查岗'); } catch (e) {}
    });
    await page.waitForTimeout(120); await rafWait(page);
    const rcTexts = await frameTexts(page);
    const rc = await page.evaluate(() => ({ hint: window.__muse37.hintState(), task: window.__muse38.taskInfo() }));
    const rcBan = rc.hint && rc.hint.lastDrawn;
    const hpRc = findHpText(rcTexts, W, H);
    const rcCount = rcTexts.filter(x => x.t.includes('查岗') && x.y < H * 0.75).length;
    check(tag + ' 查岗中央单条且不压任务卡/血条', rc.hint.visibleCount === 1 && rc.hint.danger && rc.hint.danger.kind === 'rollCall' && rcCount === 1 && !!rcBan && rcBan.y >= rc.task.rect.y + rc.task.rect.h + 12 && !!hpRc && (rcBan.y + rcBan.h) <= hpRc.y - 18,
      JSON.stringify({ visible: rc.hint.visibleCount, danger: rc.hint.danger && rc.hint.danger.kind, rcCount, banner: rcBan && { y: rcBan.y, h: rcBan.h, bottom: rcBan.y + rcBan.h }, task: rc.task && rc.task.rect, hpTextY: hpRc && hpRc.y, clear: rcBan && hpRc && (hpRc.y - 18 - (rcBan.y + rcBan.h)) }));
    await page.screenshot({ path: path.join(outDir, `v491_${tag}_rollcall.png`), scale: 'css' });

    const errReal = errors.filter(e => !/offline|Failed to fetch|net::ERR/i.test(e));
    check(tag + ' 无页面错误', errReal.length === 0, JSON.stringify(errReal.slice(0, 3)));
  } finally {
    await context.close();
  }
}

(async () => {
  await withBrowser(async ({ browser, origin }) => {
    await runViewport(browser, origin, { tag: '390x844', width: 390, height: 844, touch: true });
    await runViewport(browser, origin, { tag: '360x800', width: 360, height: 800, touch: true });
  });
  const fail = results.filter(r => !r.ok);
  console.log('SUMMARY total=' + results.length + ' pass=' + (results.length - fail.length) + ' fail=' + fail.length);
  if (fail.length) { console.log('FAILED:', JSON.stringify(fail, null, 1)); process.exitCode = 2; }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });