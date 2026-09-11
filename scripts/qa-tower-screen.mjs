import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../docs/qa/L22-TOWER');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

await page.goto('http://127.0.0.1:8080/?qa=unlock-all', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(800);
await page.evaluate(() => {
  document.getElementById('__mgDiag')?.remove();
  document.getElementById('hvQaFullAccess')?.remove();
});
const hubTower = await page.locator('#hubScreen [data-art-go="tower"]').count();
await page.locator('#hubScreen [data-art-go="tower"]').click({ force: true });
await page.waitForSelector('#hvTowerRoot', { timeout: 5000 });
await page.waitForTimeout(250);
const trialCount = await page.locator('[data-tower-trial]').count();
const floorText = await page.locator('[data-tower-floor]').textContent();
await page.locator('[data-tower-trial="intact"]').click();
await page.waitForTimeout(200);
const trialOn = await page.locator('[data-tower-trial="intact"].is-on').count();
await page.screenshot({ path: join(out, 'tower-390x844.png'), fullPage: false });

const stamBefore = await page.evaluate(() => Number(P.stamina || 0));
await page.evaluate(() => {
  window.__towerBattles = 0;
  window.__towerWin = false;
  runBattle = function (_id, onEnd) {
    window.__towerBattles += 1;
    window.__HV_LAST_BATTLE_REPORT = {
      win: true,
      playerAlive: 6,
      playerTotal: 6,
      round: 3,
      supportCall: { used: false },
      endEnergyAvg: 40
    };
    onEnd?.(true);
  };
});
await page.locator('[data-tower-climb]').click();
await page.waitForTimeout(400);
const stamAfter = await page.evaluate(() => Number(P.stamina || 0));
const battles = await page.evaluate(() => Number(window.__towerBattles || 0));
const floorAfter = await page.locator('[data-tower-floor]').textContent();
const goldSpentOrGained = await page.evaluate(() => Number(P.gold || 0));
await page.screenshot({ path: join(out, 'tower-cleared-390x844.png'), fullPage: false });

await page.locator('[data-tower-back]').click();
await page.waitForTimeout(250);
const backOnHub = await page.locator('#hubScreen [data-art-go="tower"]').count();
await page.screenshot({ path: join(out, 'hub-tower-390x844.png'), fullPage: false });

const appErrors = errors.filter(text => !/extension|favicon|Failed to load resource/i.test(text));
const result = {
  hubTower,
  trialCount,
  floorText,
  trialOn,
  stamBefore,
  stamAfter,
  spentStamina: stamAfter === stamBefore - 5,
  battles,
  floorAfter,
  goldSpentOrGained,
  backOnHub,
  appErrors,
  pass: hubTower === 1
    && trialCount === 3
    && /Tầng 1/.test(floorText || '')
    && trialOn === 1
    && stamAfter === stamBefore - 5
    && battles === 1
    && /Tầng 2/.test(floorAfter || '')
    && backOnHub === 1
    && appErrors.length === 0
};
writeFileSync(join(out, 'evidence.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
await browser.close();
if (!result.pass) process.exit(1);
