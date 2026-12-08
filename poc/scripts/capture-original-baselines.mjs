import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/This pc/AppData/Roaming/npm/node_modules/playwright');

const OUT_DIR = path.resolve('tests/visual-baselines/original');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWS = [
  { name: 'home', hash: '' },
  { name: 'services', hash: '#services' },
  { name: 'saas', hash: '#saas' },
  { name: 'ai', hash: '#ai' },
  { name: 'living-tech', hash: '#living-tech' },
  { name: 'clients', hash: '#clients' },
  { name: 'about', hash: '#about' },
  { name: 'contact', hash: '#contact' },
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function run() {
  const port = 4173;
  const server = spawn('node', ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    stdio: 'ignore',
    shell: false,
  });

  const telemetry = [];
  const browser = await chromium.launch();
  try {
    const baseUrl = `http://127.0.0.1:${port}/`;
    await waitForServer(baseUrl);

    for (const viewport of [
      { label: 'desktop', width: 1440, height: 900 },
      { label: 'mobile', width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
      const page = await context.newPage();

      for (const view of VIEWS) {
        const consoleErrors = [];
        const onErr = (err) => consoleErrors.push(err.message);
        page.on('pageerror', onErr);

        const targetUrl = view.hash ? `${baseUrl}${view.hash}` : baseUrl;
        await page.goto(targetUrl, { waitUntil: 'networkidle' });
        await page.waitForTimeout(700);

        const metrics = await page.evaluate(() => ({
          title: document.title,
          h1Text: document.querySelector('h1')?.textContent?.trim() || null,
          scrollHeight: document.body.scrollHeight,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          bgColor: getComputedStyle(document.body).backgroundColor,
          headerHeight: document.querySelector('header')?.getBoundingClientRect().height || 0,
        }));

        const shotPath = path.join(OUT_DIR, `${viewport.label}-${view.name}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });
        telemetry.push({
          viewport: viewport.label,
          view: view.name,
          url: targetUrl,
          screenshot: path.relative(process.cwd(), shotPath).replace(/\\/g, '/'),
          ...metrics,
          consoleErrorCount: consoleErrors.length,
        });
        page.off('pageerror', onErr);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill('SIGTERM');
  }

  fs.writeFileSync(path.join(OUT_DIR, 'baseline-telemetry.json'), JSON.stringify(telemetry, null, 2));
  console.log(`Captured ${telemetry.length} baseline screenshots under tests/visual-baselines/original`);
  console.log(JSON.stringify(telemetry.slice(0, 4), null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
