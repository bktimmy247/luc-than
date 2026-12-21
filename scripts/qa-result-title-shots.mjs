// Screenshots of the result screen titles ("Chiến Thắng" / "Thất Bại") in the real built game.
// Usage (from a repo root that has dist/): node <path>/qa-result-title-shots.mjs <label>
// Writes evidence/result-title/<label>-{victory,defeat}-{mobile,desktop}.png. Chromium only.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startBrowser } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const label = process.argv[2] || 'run';
const out = resolve('evidence/result-title');
mkdirSync(out, { recursive: true });
const browser = await startBrowser();
const report = { label, shots: [], errors: [] };
try {
  for (const [name, width, height, dpr] of [['mobile', 390, 844, 3], ['desktop', 1280, 800, 1]]) {
    const page = await browser.page(width, height, dpr);
    try {
      await page.send('Page.navigate', { url: browser.origin + '/battle.html?linhDongQa=1&bachDienQa=1' });
      await page.wait('!!window.__HON_VIET__ && !!window.__showIntegratedResultV6', 30000);
      for (const victory of [true, false]) {
        await page.evaluate(`__HON_VIET__.qaShowResult(${victory})`);
        await page.wait('document.getElementById("integratedResultV6")?.classList.contains("show") && !!document.querySelector("#integratedResultV6 .rv7-title img")?.complete', 15000);
        await sleep(3600); // entrance done, sheen parked off the text
        const title = await page.evaluate('(()=>{const i=document.querySelector("#integratedResultV6 .rv7-title img");const r=i.getBoundingClientRect();return {src:i.getAttribute("src"),w:r.width,h:r.height,top:r.top,natural:i.naturalWidth}})()');
        const file = `${label}-${victory ? 'victory' : 'defeat'}-${name}.png`;
        await page.screenshot(resolve(out, file));
        report.shots.push({ file, title });
        if (process.env.HV_EMIT_SHOTS === '1') {
          // artifacts are not always downloadable; also print a JPEG copy into the job log
          const sharp = (await import('sharp')).default;
          const jpg = await sharp(resolve(out, file)).jpeg({ quality: 86 }).toBuffer();
          console.log('HV_TITLE_SHOT:' + file.replace(/\.png$/, '.jpg') + ':' + jpg.toString('base64'));
        }
        if (victory) {
          await page.click('#integratedResultV6 [data-result-action="confirm"]');
          await page.wait('!document.getElementById("integratedResultV6").classList.contains("show")', 10000);
        }
      }
    } catch (e) { report.errors.push(name + ': ' + e.message); }
    await page.close();
  }
} finally {
  writeFileSync(resolve(out, `${label}-report.json`), JSON.stringify(report, null, 1));
  await browser.close?.();
}
console.log(JSON.stringify(report, null, 1));
process.exit(report.errors.length ? 1 : 0);
