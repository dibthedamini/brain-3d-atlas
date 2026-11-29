// Headless test: OE enrichment panels + lesion + tour + previews (2026-11-29)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const PORT = 8793;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', 'dist'], { cwd: '/home/hatch/workspace/brain-3d/app' });
for (let i = 0; i < 30; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/`); if (r.ok) break; } catch {}
  await new Promise(r => setTimeout(r, 500));
}

const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 60000 });
// wait for model load: search becomes usable / loading overlay gone
await page.waitForFunction(() => {
  const el = document.getElementById('loading');
  return !el || el.hidden || getComputedStyle(el).display === 'none';
}, { timeout: 90000 }).catch(() => {});
await page.waitForTimeout(3000);

async function selectViaSearch(query) {
  await page.fill('#search-input', query);
  await page.waitForTimeout(800);
  const first = page.locator('#search-results button, #search-results .search-item, #search-results > *').first();
  await first.click();
  await page.waitForTimeout(1500);
  return await page.evaluate(() => ({
    name: document.getElementById('info-name')?.textContent || '',
    definition: document.getElementById('info-definition')?.textContent || '',
    function: document.getElementById('info-function')?.textContent || '',
    surgical: document.getElementById('info-surgical')?.textContent || '',
    oeWrapHidden: document.getElementById('info-oe-wrap')?.hidden,
    oeHref: document.querySelector('#info-oe a')?.href || '',
    oeText: document.querySelector('#info-oe a')?.textContent || '',
  }));
}

const results = {};
for (const q of ['Mediodorsal nucleus', 'Substantia nigra', 'Superior longitudinal fasciculus II']) {
  results[q] = await selectViaSearch(q);
  console.log('PANEL', q, JSON.stringify(results[q]));
}

// Lesion test
await page.click('button[data-mode="lesions"]');
await page.waitForTimeout(500);
await page.click('button[data-lesion="mca-aneurysm"]');
await page.waitForTimeout(1500);
const lesion = await page.evaluate(() => ({
  detailHidden: document.getElementById('lesion-detail')?.hidden,
  name: document.getElementById('lesion-name')?.textContent || '',
  pearl: (document.getElementById('lesion-pearl')?.textContent || '').slice(0, 80),
}));
console.log('LESION', JSON.stringify(lesion));

// Tour test
await page.click('button[data-mode="tours"]');
await page.waitForTimeout(500);
const tourBtn = page.locator('#panel-tours button').first();
await tourBtn.click();
await page.waitForTimeout(1500);
const tour1 = await page.evaluate(() => ({
  barHidden: document.getElementById('tour-bar')?.hidden,
  title: document.getElementById('tour-title')?.textContent || '',
  step: document.getElementById('tour-step-title')?.textContent || '',
  progress: document.getElementById('tour-progress')?.textContent || '',
}));
await page.click('#btn-tour-next');
await page.waitForTimeout(1200);
const tour2 = await page.evaluate(() => ({
  step: document.getElementById('tour-step-title')?.textContent || '',
  progress: document.getElementById('tour-progress')?.textContent || '',
}));
console.log('TOUR', JSON.stringify(tour1), JSON.stringify(tour2));
await page.click('#btn-tour-exit').catch(() => {});

// Desktop preview (reselect a structure for a rich panel shot)
await page.click('button[data-mode="anatomy"]').catch(() => {});
await selectViaSearch('Mediodorsal nucleus');
await page.screenshot({ path: '/home/hatch/workspace/brain-3d/preview-desktop.png' });

// Mobile preview
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', e => errors.push('MOBILE PAGEERROR: ' + e.message));
await mob.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 60000 });
await mob.waitForTimeout(6000);
await mob.screenshot({ path: '/home/hatch/workspace/brain-3d/preview-mobile.png' });

console.log('CONSOLE_ERRORS', JSON.stringify(errors));
await browser.close();
server.kill();
const ok = errors.length === 0
  && Object.values(results).every(r => r.definition.length > 20 && r.oeHref.includes('openevidence.com') && r.oeWrapHidden === false)
  && lesion.detailHidden === false && lesion.name.length > 0
  && tour1.barHidden === false && tour2.step !== tour1.step;
console.log(ok ? 'TEST_RESULT PASS' : 'TEST_RESULT FAIL');
process.exit(ok ? 0 : 1);
