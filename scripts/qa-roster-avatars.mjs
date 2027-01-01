// Real hero list (màn Tướng and Đồ Giám) on the production build at iPhone size, 3x density. Measures how far every card
// picture is enlarged on screen and photographs the whole list. Headless Chrome, not a physical iPhone.
// Usage: node scripts/qa-roster-avatars.mjs <label>   -> evidence/roster-avatars/<label>/*.jpg and report.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const label = process.argv[2] || 'run', out = resolve('evidence/roster-avatars', label);
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await startBrowser();
const page = await browser.page(390, 844, 3);
const report = { label, cards: [], all: [], failed: [] };
try {
  await page.send('Page.navigate', { url: browser.origin + '/index.html' });
  await page.wait('!!document.getElementById("hvLoginContinue")', 60000);
  if (!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')) {
    await page.click('#hvLoginContinue'); await page.wait('document.getElementById("hvLoginRoot").hidden', 60000);
  }
  await waitBootReady(page);
  // Guest fixture only: open every hero so the "Tướng" tab shows the full list in colour.
  await page.evaluate('for(const id of OFFICIAL_ROSTER_12_IDS)if(!isRetiredHero(id)){P.heroes[id]??={lv:1,star:1};P.heroes[id].owned=true;}navTo("heroes")');
  await page.wait('document.querySelectorAll("#hvHeroRosterV4.is-open .v4-card").length>50', 20000);
  const measure = `(async()=>{const rows=[];for(const c of document.querySelectorAll('#hvHeroRosterV4 .v4-card')){const i=c.querySelector('.v4-art img');i.loading='eager';
    let ok=true;try{await i.decode();}catch{ok=false;}const r=i.getBoundingClientRect(),a=c.querySelector('.v4-art').getBoundingClientRect();
    rows.push({id:c.dataset.heroId,src:i.getAttribute('src'),ok,natural:[i.naturalWidth,i.naturalHeight],enlarged:+(r.width*devicePixelRatio/i.naturalWidth).toFixed(2),
      covers:r.left<=a.left+.5&&r.right>=a.right-.5&&r.top<=a.top+.5&&r.bottom>=a.bottom-.5,art:[+a.width.toFixed(1),+a.height.toFixed(1)],reviewed:i.dataset.portraitReviewed});}return rows;})()`;
  const shoot = async (tag, limit = 99) => {
    for (let n = 0; n < limit; n++) {
      const pos = await page.evaluate(`(()=>{const g=document.querySelector('#hvHeroRosterV4 .v4-grid');const row=document.querySelector('.v4-card').getBoundingClientRect().height+9;
        const step=Math.floor((g.clientHeight-10)/row)*row;g.scrollTop=${n}*step;return {end:${n}*step>=g.scrollHeight-g.clientHeight};})()`);
      await sleep(350);
      const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      writeFileSync(join(out, `${tag}-${String(n).padStart(2, '0')}.jpg`), Buffer.from(shot.data, 'base64'));
      if (pos.end) break;
    }
  };
  report.cards = await page.evaluate(measure);
  await shoot('tuong');
  await page.evaluate('document.querySelector(\'#hvHeroRosterV4 [data-roster-scope="all"]\').click()');
  await sleep(400);
  report.all = (await page.evaluate(measure)).map(({ id, ok, enlarged }) => ({ id, ok, enlarged }));
  await shoot('do-giam', 1);
  report.failed = report.cards.concat(report.all).filter(c => !c.ok).map(c => c.id);
  await page.evaluate('navTo("heroes")'); await sleep(200);
  await page.click('#hvHeroRosterV4 .v4-card');
  await page.wait('!!document.querySelector("#hvHeroDetailRoot.is-open")', 20000); await sleep(2500);
  const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(join(out, 'chi-tiet.jpg'), Buffer.from(shot.data, 'base64'));
} catch (error) { report.error = String(error.stack || error); }
report.exceptions = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text).slice(0, 5);
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
const z = report.cards.map(c => c.enlarged).sort((a, b) => a - b);
console.log('ROSTER', label, JSON.stringify({ cards: z.length, min: z[0], median: z[z.length >> 1], max: z.at(-1), failed: report.failed, error: report.error, exceptions: report.exceptions }));
await browser.close?.();
process.exit(report.error || report.failed.length ? 1 : 0);
