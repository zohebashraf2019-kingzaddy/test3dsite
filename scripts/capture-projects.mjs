// npm run capture-projects                → capture every published project
// npm run capture-projects -- one-west-kitchen neeksxart   → only these slugs
//
// Captures real screenshots of each client website with Playwright:
//   desktop (1920x1080 viewport), mobile (390x844), full page, and one viewport
//   capture per extra path listed in projects.json → capturePaths.
// Raw files go to .captures/<slug>/, then scripts/process-images.mjs turns them
// into optimized WebP assets in public/portfolio/<slug>/.
//
// First run on a new machine:  npx playwright install chromium
// To replace a capture by hand, drop desktop.png (or mobile.png, full.png,
// section-1.png ...) into .captures/<slug>/ and run `npm run process-images`.

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.join(ROOT, '.captures');
const projects = JSON.parse(await fs.readFile(path.join(ROOT, 'src/data/projects.json'), 'utf8'));

const only = process.argv.slice(2);
const list = projects.filter((p) => p.published && (only.length === 0 || only.includes(p.id)));

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 25000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  // Click through common intro / age gates / cookie banners when present.
  for (const label of [/skip intro/i, /i am 21/i, /enter/i, /accept/i, /got it/i]) {
    const btn = page.getByRole('button', { name: label }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 2000 }).catch(() => {});
  }
  // Let entrance animations finish.
  await page.waitForTimeout(3500);
}

async function lazyScroll(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1200);
}

const report = { ok: [], missing: [] };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

for (const p of list) {
  const dir = path.join(RAW, p.id);
  await fs.mkdir(dir, { recursive: true });
  const missing = [];
  console.log(`\n→ ${p.name}  ${p.url}`);

  // Desktop + full page + sections
  try {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await settle(page);
    await page.screenshot({ path: path.join(dir, 'desktop.png') });
    await lazyScroll(page);
    await page.screenshot({ path: path.join(dir, 'full.png'), fullPage: true });
    let i = 1;
    for (const sub of p.capturePaths || []) {
      try {
        await page.goto(new URL(sub, p.url).toString(), { waitUntil: 'domcontentloaded', timeout: 45000 });
        await settle(page);
        await page.screenshot({ path: path.join(dir, `section-${i++}.png`) });
      } catch (e) {
        missing.push(`section ${sub}`);
      }
    }
    await ctx.close();
  } catch (e) {
    missing.push('desktop/full');
    console.warn(`  ! desktop failed: ${e.message}`);
  }

  // Mobile
  try {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });
    const page = await ctx.newPage();
    await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await settle(page);
    await page.screenshot({ path: path.join(dir, 'mobile.png') });
    await ctx.close();
  } catch (e) {
    missing.push('mobile');
    console.warn(`  ! mobile failed: ${e.message}`);
  }

  if (missing.length) report.missing.push({ id: p.id, missing });
  else report.ok.push(p.id);
}

await browser.close();

console.log('\nProcessing images…');
spawnSync(process.execPath, [path.join(ROOT, 'scripts/process-images.mjs')], { stdio: 'inherit' });

console.log(`\nCaptured: ${report.ok.length}/${list.length}`);
if (report.missing.length) {
  console.log('Missing assets (drop replacements into .captures/<slug>/ and run npm run process-images):');
  for (const m of report.missing) console.log(`  - ${m.id}: ${m.missing.join(', ')}`);
}
