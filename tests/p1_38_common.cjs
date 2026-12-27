// V4.6.38 P1 浏览器验收公共工具：静态服务器 / 启动 / 点击 / 截图
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '..');
const assets = path.resolve(process.argv[2] || path.join(root, 'assets'));
const outDir = path.resolve(process.argv[3] || path.join(root, '../p1v4638'));
fs.mkdirSync(outDir, { recursive: true });
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { const _pwPaths = [root, path.join(root, '../p5-browser')]; if (process.env.PLAYWRIGHT_PATH) _pwPaths.unshift(process.env.PLAYWRIGHT_PATH); chromium = require(require.resolve('playwright', { paths: _pwPaths })).chromium; }

function startServer() {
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
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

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

async function makePage(browser, origin, opts) {
  opts = opts || {};
  const width = opts.width || 1280, height = opts.height || 800, touch = !!opts.touch;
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
  if (opts.oldSave) await page.addInitScript(opts.oldSave, opts.oldSaveArg);
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__abs && ['guide', 'main'].includes(window.__abs.page()));
  await page.waitForTimeout(1600); // 等待启动资源加载与 splash 结束
  const raf = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const clickAt = async (x, y) => { await page.evaluate(({ x, y }) => window.__abs.clickAt(x, y), { x, y }); await raf(); };
  const snap = async name => { await raf(); await page.screenshot({ path: path.join(outDir, name + '.png'), scale: 'css' }); };
  const waitPage = async (want, ms = 8000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const pg = await page.evaluate(() => window.__abs.page());
      if (Array.isArray(want) ? want.includes(pg) : pg === want) return pg;
      await page.waitForTimeout(80);
    }
    return await page.evaluate(() => window.__abs.page());
  };
  // 启动画面结束后会自动进入新手引导：点击引导左下“主菜单”跳过，并写入 guideSeen
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(120);
    await raf();
    const pg = await page.evaluate(() => window.__abs.page());
    if (pg === 'guide') {
      await page.evaluate(() => {
        const W = innerWidth, H = innerHeight;
        const cw = Math.min(420, W - 32), cx = W / 2, ch = Math.min(470, H - 150), cy = Math.max(70, (H - ch) / 2 - 6);
        const bh = 46, bw = Math.min(150, (cw - 24 - 12) / 2), by = Math.min(H - bh - 18, cy + ch + 14);
        window.__abs.clickAt(cx - cw / 2 + bw / 2, by + bh / 2);
      });
      await raf();
    } else if (pg === 'main' && i >= 2) {
      await page.evaluate(() => { try { const p = window.__abs.prof(); p.guideSeen = true; window.__abs.saveProf(); } catch (e) {} });
      break;
    }
  }
  return { context, page, errors, raf, clickAt, snap, waitPage };
}

async function withBrowser(fn) {
  const server = await startServer();
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try { return await fn({ browser, origin }); } finally { await browser.close(); server.close(); }
}

module.exports = { root, assets, outDir, startServer, makePage, withBrowser, fs, path };