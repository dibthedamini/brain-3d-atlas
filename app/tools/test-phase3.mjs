// Headless test: Phase 3 (lesions, cones, S2 tour, zones, DBS, quiz, microscope) + Phase 1/2 regression + previews (2026-11-29)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const PORT = 8794;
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
await page.waitForFunction(() => window.__brainAtlas && window.__brainAtlas.meshes.length > 0, { timeout: 90000 });
await page.waitForTimeout(3000);

const checks = {};
const ev = (fn) => page.evaluate(fn);

// --- counts ---
checks.counts = await ev(() => ({
  lesions: window.__brainAtlas.LESIONS.length,
  approaches: window.__brainAtlas.APPROACHES.length,
  tours: window.__brainAtlas.TOURS.length,
  zones: window.__brainAtlas.ENTRY_ZONES.length,
  dbs: window.__brainAtlas.DBS_TARGETS.length,
  cones: window.__brainAtlas.APPROACHES.filter(a => a.cone).length,
}));
console.log('COUNTS', JSON.stringify(checks.counts));

// --- regression: search + Insula panel ---
await page.fill('#search-input', 'Insula');
await page.waitForTimeout(800);
await page.locator('#search-results button').first().click();
await page.waitForTimeout(1500);
checks.insula = await ev(() => ({
  name: document.getElementById('info-name')?.textContent || '',
  def: (document.getElementById('info-definition')?.textContent || '').length,
}));
console.log('REGRESSION_INSULA', JSON.stringify(checks.insula));

// --- 2 new lesions: craniopharyngioma (1 marker), moyamoya (2 markers) ---
await page.click('button[data-mode="lesions"]');
await page.waitForTimeout(400);
await page.click('button[data-lesion="craniopharyngioma"]');
await page.waitForTimeout(1200);
checks.cranio = await ev(() => ({
  ...window.__brainAtlas.getLesionState(),
  detail: document.getElementById('lesion-detail')?.hidden === false,
  pearl: (document.getElementById('lesion-pearl')?.textContent || '').length,
  oe: document.querySelector('#lesion-oe a')?.href || '',
  oeVisible: document.getElementById('lesion-oe-wrap')?.hidden === false,
  oeCount: window.__brainAtlas.LESIONS.filter(l => l.oe_url).length,
}));
await page.click('button[data-lesion="moyamoya"]');
await page.waitForTimeout(1200);
checks.moya = await ev(() => window.__brainAtlas.getLesionState());
await page.click('button[data-lesion="metastasis"]');
await page.waitForTimeout(1200);
checks.meta = await ev(() => window.__brainAtlas.getLesionState());
console.log('LESIONS', JSON.stringify({ cranio: checks.cranio, moya: checks.moya, meta: checks.meta }));

// --- regression: MCA lesion ---
await page.click('button[data-lesion="mca-aneurysm"]');
await page.waitForTimeout(1200);
checks.mca = await ev(() => window.__brainAtlas.getLesionState());
console.log('REGRESSION_MCA', JSON.stringify(checks.mca));

// --- 2 new approaches with cones + 1 phase2 approach cone ---
await page.click('button[data-mode="approaches"]');
await page.waitForTimeout(400);
await page.click('button[data-approach="far-lateral"]');
await page.waitForTimeout(1500);
checks.farlat = await ev(() => ({
  ...window.__brainAtlas.getConeState(),
  detail: document.getElementById('approach-detail')?.hidden === false,
  oe: document.querySelector('#approach-oe a')?.href || '',
  oeVisible: document.getElementById('approach-oe-wrap')?.hidden === false,
  oeCount: window.__brainAtlas.APPROACHES.filter(a => a.oe_url).length,
}));
await page.click('button[data-approach="transsphenoidal"]');
await page.waitForTimeout(1500);
checks.transsph = await ev(() => window.__brainAtlas.getConeState());
await page.click('button[data-approach="pterional"]');
await page.waitForTimeout(1500);
checks.pter = await ev(() => window.__brainAtlas.getConeState());
console.log('APPROACHES', JSON.stringify({ farlat: checks.farlat, transsph: checks.transsph, pter: checks.pter }));

// --- S2 tour full run ---
await page.click('button[data-mode="tours"]');
await page.waitForTimeout(400);
await ev(() => { const t = window.__brainAtlas.TOURS.find(x => x.id === 'session-2'); window.__brainAtlas.startTour(t); });
await page.waitForTimeout(1500);
const s2steps = [];
for (let i = 0; i < 10; i++) {
  const st = await ev(() => ({
    ...window.__brainAtlas.getTourState(),
    stepTitle: document.getElementById('tour-step-title')?.textContent || '',
    clipCoronal: document.getElementById('clip-coronal-on')?.checked,
  }));
  s2steps.push(st);
  if (!st.active) break;
  await page.click('#btn-tour-next');
  await page.waitForTimeout(1100);
}
checks.s2 = s2steps;
console.log('S2_TOUR', JSON.stringify(s2steps.map(s => s.stepTitle)), 'ended:', !s2steps[s2steps.length - 1].active);

// --- regression: S1 tour first 2 steps ---
await ev(() => { const t = window.__brainAtlas.TOURS.find(x => x.id === 'session-1'); window.__brainAtlas.startTour(t); });
await page.waitForTimeout(1200);
const s1a = await ev(() => document.getElementById('tour-step-title')?.textContent || '');
await page.click('#btn-tour-next');
await page.waitForTimeout(1100);
const s1b = await ev(() => document.getElementById('tour-step-title')?.textContent || '');
checks.s1 = { s1a, s1b };
await page.click('#btn-tour-exit').catch(() => {});
console.log('REGRESSION_S1', JSON.stringify(checks.s1));

// --- entry zones: mode shows markers, click via API + detail ---
await page.click('button[data-mode="zones"]');
await page.waitForTimeout(800);
checks.zonesMode = await ev(() => window.__brainAtlas.getZoneState());
await page.click('button[data-zone="suprafacial"]');
await page.waitForTimeout(1200);
checks.zoneDetail = await ev(() => ({
  hidden: document.getElementById('zone-detail')?.hidden,
  name: document.getElementById('zone-name')?.textContent || '',
  text: (document.getElementById('zone-text')?.textContent || '').slice(0, 60),
}));
console.log('ZONES', JSON.stringify({ mode: checks.zonesMode, detail: checks.zoneDetail }));

// --- DBS toggle ---
await page.check('#chk-dbs');
await page.waitForTimeout(800);
checks.dbsOn = await ev(() => window.__brainAtlas.getZoneState());
await page.click('button[data-dbs="vim"]');
await page.waitForTimeout(1200);
checks.dbsDetail = await ev(() => ({
  hidden: document.getElementById('dbs-detail')?.hidden,
  name: document.getElementById('dbs-name')?.textContent || '',
}));
await page.uncheck('#chk-dbs');
await page.waitForTimeout(400);
checks.dbsOff = await ev(() => window.__brainAtlas.getZoneState());
console.log('DBS', JSON.stringify({ on: checks.dbsOn, detail: checks.dbsDetail, off: checks.dbsOff }));

// --- microscope toggle ---
await page.click('#btn-microscope');
await page.waitForTimeout(500);
checks.microOn = await ev(() => ({
  ...window.__brainAtlas.getMicroscopeState(),
  vignette: document.getElementById('microscope-vignette')?.hidden === false,
  pressed: document.getElementById('btn-microscope')?.getAttribute('aria-pressed'),
}));
await page.click('#btn-microscope');
await page.waitForTimeout(500);
checks.microOff = await ev(() => window.__brainAtlas.getMicroscopeState());
console.log('MICROSCOPE', JSON.stringify({ on: checks.microOn, off: checks.microOff }));

// --- quiz with category filter + streak ---
await page.click('button[data-mode="quiz"]');
await page.waitForTimeout(400);
await page.selectOption('#quiz-category', 'vessels');
await page.click('#btn-quiz-start');
await page.waitForTimeout(800);
checks.quizStart = await ev(() => {
  const s = window.__brainAtlas.getQuizState();
  return { active: s.quizActive, cat: s.quizCategory, targetCat: s.target ? s.target.category : null };
});
// answer correctly via API: find target mesh and quizPick it
await ev(() => {
  const A = window.__brainAtlas;
  const s = A.getQuizState();
  const m = A.meshes.find(x => x.userData.brain.bxId === s.target.bxId);
  A.quizPick(m);
});
await page.waitForTimeout(600);
checks.quizAfter = await ev(() => {
  const s = window.__brainAtlas.getQuizState();
  return { score: s.quizScore, total: s.quizTotal, streak: s.quizStreak, streakText: document.getElementById('quiz-streak')?.textContent || '' };
});
await ev(() => window.__brainAtlas.stopQuiz());
console.log('QUIZ', JSON.stringify({ start: checks.quizStart, after: checks.quizAfter }));

// --- previews: desktop with DBS + zone markers, mobile default ---
await page.click('button[data-mode="zones"]');
await ev(() => { window.__brainAtlas.setDbsVisible(true); const c = document.getElementById('chk-dbs'); if (c) c.checked = true; });
await page.waitForTimeout(1500);
await page.screenshot({ path: '/home/hatch/workspace/brain-3d/preview-desktop.png' });

const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', e => errors.push('MOBILE PAGEERROR: ' + e.message));
await mob.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 60000 });
await mob.waitForTimeout(6000);
await mob.screenshot({ path: '/home/hatch/workspace/brain-3d/preview-mobile.png' });

console.log('CONSOLE_ERRORS', JSON.stringify(errors));
await browser.close();
server.kill();

const ok = errors.length === 0
  && checks.counts.lesions === 14 && checks.counts.approaches === 10 && checks.counts.tours === 6
  && checks.counts.zones === 7 && checks.counts.dbs === 4 && checks.counts.cones === 10
  && checks.insula.def > 20
  && checks.cranio.markers === 1 && checks.cranio.detail && checks.cranio.pearl > 20
  && checks.cranio.oeVisible && checks.cranio.oe.includes('5499f8d5') && checks.cranio.oeCount === 8
  && checks.farlat.oeVisible && checks.farlat.oe.includes('0042ecb5') && checks.farlat.oeCount === 6
  && checks.moya.markers === 2 && checks.meta.markers === 3
  && checks.mca.markers === 1
  && checks.farlat.present && checks.farlat.approachId === 'far-lateral' && checks.farlat.detail
  && checks.transsph.present && checks.transsph.approachId === 'transsphenoidal'
  && checks.pter.present && checks.pter.approachId === 'pterional'
  && checks.s2.length === 8 && checks.s2[0].clipCoronal === true && !checks.s2[checks.s2.length - 1].active
  && checks.s1.s1a !== checks.s1.s1b && checks.s1.s1a.length > 0
  && checks.zonesMode.built === 7 && checks.zonesMode.visible === 7
  && checks.zoneDetail.hidden === false && checks.zoneDetail.name.includes('Suprafacial')
  && checks.dbsOn.dbsBuilt === 4 && checks.dbsOn.dbsVisible === true
  && checks.dbsDetail.hidden === false && checks.dbsDetail.name.includes('Vim')
  && checks.dbsOff.dbsVisible === false
  && checks.microOn.on === true && checks.microOn.fov === 25 && checks.microOn.vignette === true
  && checks.microOff.on === false && checks.microOff.fov === 45
  && checks.quizStart.active && checks.quizStart.cat === 'vessels' && ['arteries', 'veins_sinuses'].includes(checks.quizStart.targetCat)
  && checks.quizAfter.score === 1 && checks.quizAfter.streak === 1;
console.log(ok ? 'TEST_RESULT PASS' : 'TEST_RESULT FAIL');
process.exit(ok ? 0 : 1);
