import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../docs/qa/L24-HERO-ROSTER');
mkdirSync(out, { recursive: true });
const origin = process.env.ROSTER_QA_ORIGIN || 'http://127.0.0.1:8080';
const browser = await chromium.launch({ args: ['--no-sandbox'] });

async function probe(viewport, tag) {
  const errors = [];
  const page = await browser.newPage({ viewport });
  page.on('pageerror', err => errors.push(String(err)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    document.getElementById('__mgDiag')?.remove();
    document.getElementById('hvQaFullAccess')?.remove();
    try { localStorage.removeItem('mong_gioi_save_v1'); } catch (_) {}
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    document.getElementById('__mgDiag')?.remove();
    document.getElementById('hvQaFullAccess')?.remove();
  });
  await page.screenshot({ path: join(out, `hub-${tag}.png`), fullPage: false });
  const hubHeroes = await page.locator('#hubScreen [data-art-go="heroes"]').count();
  await page.locator('#hubScreen [data-art-go="heroes"]').first().click({ force: true });
  await page.waitForTimeout(500);
  await page.waitForSelector('#hvHeroRosterV4 .v4-card', { timeout: 6000 });
  const shot = await page.evaluate(() => {
    const screen = document.getElementById('heroesScreen');
    const root = document.getElementById('hvHeroRosterV4');
    const grid = root?.querySelector('.v4-grid');
    const filter = root?.querySelector('.v4-filter');
    const dock = root?.querySelector('.v4-dock');
    const card = root?.querySelector('.v4-card');
    const cs = screen ? getComputedStyle(screen) : null;
    const cr = root ? getComputedStyle(root) : null;
    const box = el => {
      const b = el?.getBoundingClientRect();
      return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null;
    };
    return {
      parentIsScreen: !!(root && screen && screen.contains(root)),
      screenDisplay: cs?.display || '',
      screenPosition: cs?.position || '',
      screenHeight: cs?.height || '',
      rootDisplay: cr?.display || '',
      rootPosition: cr?.position || '',
      rootHidden: !!(root && root.hidden),
      bodyClass: document.body.classList.contains('hero-roster-active'),
      cards: root ? root.querySelectorAll('.v4-card').length : 0,
      screenBox: box(screen),
      rootBox: box(root),
      gridBox: box(grid),
      filterBox: box(filter),
      dockBox: box(dock),
      cardBox: box(card)
    };
  });
  await page.screenshot({ path: join(out, `roster-${tag}.png`), fullPage: false });
  const appErrors = errors.filter(text => !/extension|favicon|Failed to load resource/i.test(text));
  await page.close();
  const tall = !!(shot.rootBox && shot.rootBox.h > 400 && shot.screenBox && shot.screenBox.h > 400);
  const cardsVisible = !!(shot.cardBox && shot.cardBox.h > 80 && shot.gridBox && shot.gridBox.h > 200);
  const chromeVisible = !!(shot.filterBox && shot.filterBox.h > 20 && shot.dockBox && shot.dockBox.h > 20);
  const pass = hubHeroes >= 1
    && shot.parentIsScreen === true
    && shot.screenDisplay !== 'none'
    && shot.rootDisplay !== 'none'
    && shot.rootHidden === false
    && shot.bodyClass === true
    && shot.cards === 12
    && tall === true
    && cardsVisible === true
    && chromeVisible === true
    && appErrors.length === 0;
  return { viewport, hubHeroes, ...shot, tall, cardsVisible, chromeVisible, appErrors, pass };
}

const phone = await probe({ width: 390, height: 844 }, '390x844');
const tablet = await probe({ width: 768, height: 1024 }, '768x1024');
const result = { phone, tablet, pass: phone.pass && tablet.pass };
writeFileSync(join(out, 'evidence.json'), JSON.stringify(result, null, 2));
writeFileSync(join(out, 'notes.md'), [
  '# L24-HERO-ROSTER',
  '',
  '- Dock Tướng → `#heroesScreen` portal flex inset-0 (pattern Trợ trận). Không `height:auto`. Pixel height từ visualViewport.',
  `- Chrome 390×844 ${phone.pass ? 'PASS' : 'FAIL'}; 768×1024 ${tablet.pass ? 'PASS' : 'FAIL'}.`,
  '- Safari / device: NOT_RUN.'
].join('\n'));
await browser.close();
if (!result.pass) {
  console.error(result);
  process.exit(1);
}
console.log(JSON.stringify(result, null, 2));
