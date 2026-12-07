import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pwPath = process.env.PLAYWRIGHT_PATH || '/Users/saminyasar/SaminOS/Projects/ai-grandmaster-kit/node_modules/playwright';
const { chromium } = require(pwPath);

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'media/qa');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const full = path.join(PUB, rel);
  if (!full.startsWith(PUB) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });

async function runAudit(label, viewport, isMobile) {
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: isMobile ? 2 : 1,
  });
  const page = await context.newPage();
  const errors = [];
  const failedReqs = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      failedReqs.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // 1. Envelope gate screenshot
  await page.screenshot({ path: path.join(OUT, `${label}-01-envelope.png`) });

  // Open the envelope
  const seal = page.locator('#wax-seal, .wax-seal, .seal, [data-open-envelope], #envelope-gate button').first();
  if (await seal.count()) {
    await seal.click({ force: true });
    await page.waitForTimeout(3600);
  }

  // 2. Hero / Scroll-world top screenshot
  await page.screenshot({ path: path.join(OUT, `${label}-02-hero.png`) });

  // Check horizontal overflow & video state
  const metrics = await page.evaluate(async () => {
    const scrollW = document.documentElement.scrollWidth;
    const innerW = window.innerWidth;
    const world = document.getElementById('world');
    const worldH = world ? world.getBoundingClientRect().height : 0;
    const suite = document.getElementById('suite');
    const suiteTop = suite ? suite.getBoundingClientRect().top + window.scrollY : 0;
    const videos = [...document.querySelectorAll('video')].map(v => ({
      cls: v.className,
      readyState: v.readyState,
      w: v.videoWidth,
      h: v.videoHeight,
      seekable: v.seekable.length ? [v.seekable.start(0), v.seekable.end(0)] : [],
    }));
    return { scrollW, innerW, overflow: scrollW > innerW + 1, worldH, suiteTop, videos };
  });

  // 3. Scroll mid-ballroom (chapter 2)
  if (metrics.worldH > 0) {
    await page.evaluate(y => window.scrollTo(0, y), Math.round(metrics.worldH * 0.42));
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, `${label}-03-ballroom.png`) });

    // 4. Scroll chapter 3
    await page.evaluate(y => window.scrollTo(0, y), Math.round(metrics.worldH * 0.78));
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, `${label}-04-sweetheart.png`) });
  }

  // 5. Scroll to Invitation + Vinyl section
  await page.evaluate(() => document.getElementById('invitation')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${label}-05-invitation.png`) });

  // 6. Scroll to Photo Booth + Movie Postcard and trigger print
  const keepsakes = page.locator('#keepsakes');
  if (await keepsakes.count()) {
    await keepsakes.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const printBtn = page.locator('#print-strip-btn, [data-print-strip], #keepsakes button').first();
    if (await printBtn.count()) {
      await printBtn.click();
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: path.join(OUT, `${label}-06-keepsakes.png`) });
  }

  // 7. Scroll to Attire & Details
  const attire = page.locator('#attire');
  if (await attire.count()) {
    await attire.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `${label}-07-attire.png`) });
  }

  // 8. Scroll to RSVP and test submission
  const rsvp = page.locator('#rsvp');
  if (await rsvp.count()) {
    await rsvp.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, `${label}-08-rsvp-form.png`) });
    const nameInput = page.locator('#rsvp input[name="name"], #rsvp-name, #rsvp input[type="text"]').first();
    if (await nameInput.count()) {
      await nameInput.fill('Samin & Fareeza');
      const accept = page.locator('.attend__card').first();
      if (await accept.count()) await accept.click();
      const submitBtn = page.locator('#rsvp button[type="submit"]').first();
      if (await submitBtn.count()) {
        await submitBtn.click();
        await page.waitForTimeout(800);
        await page.screenshot({ path: path.join(OUT, `${label}-09-rsvp-confirmed.png`) });
      }
    }
  }

  console.log(`\n=== QA ${label.toUpperCase()} (${viewport.width}x${viewport.height}) ===`);
  console.log('Overflow:', metrics.overflow, `(${metrics.scrollW} vs ${metrics.innerW})`);
  console.log('World height:', Math.round(metrics.worldH), '| Suite top:', Math.round(metrics.suiteTop));
  console.log('Videos:', JSON.stringify(metrics.videos));
  console.log('Failed requests:', failedReqs.length ? failedReqs : 'NONE');
  console.log('Console/Page errors:', errors.length ? errors : 'NONE');

  await context.close();
  return { label, errors, failedReqs, metrics };
}

try {
  const desktop = await runAudit('desktop', { width: 1440, height: 900 }, false);
  const mobile = await runAudit('mobile', { width: 390, height: 844 }, true);
  const compact = await runAudit('compact', { width: 375, height: 667 }, true);
  const mobilePortraitOk = mobile.metrics.videos.every(v => v.h > v.w);
  console.log('\nNative portrait mobile videos (h > w):', mobilePortraitOk);
  if (desktop.errors.length || mobile.errors.length || compact.errors.length || desktop.metrics.overflow || mobile.metrics.overflow || compact.metrics.overflow || !mobilePortraitOk) {
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
