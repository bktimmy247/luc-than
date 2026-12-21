// Screenshots of the Friends screen in the real built game, before/after removing prebuilt friends (21/12/2026).
// Usage (from a repo root that has dist/): node <path>/qa-friends-real-shots.mjs <label>
// Writes evidence/friends-real/<label>-*.png and prints JPEG copies into the job log (HV_FR_SHOT lines).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const label = process.argv[2] || 'run';
const out = resolve('evidence/friends-real');
mkdirSync(out, { recursive: true });
const browser = await startBrowser();
const report = { label, shots: [], errors: [] };
const stateJs = `(()=>{const t=document.getElementById('toast');const l=document.querySelector('#hvFriendsRoot [data-fr-list]');
  const fb=document.getElementById('friendsBody');
  return {screen:ST.screen,stamina:P.stamina,friends:JSON.parse(JSON.stringify(P.friends||null)),
  toast:t&&t.classList.contains('show')?t.textContent:'',list:l?l.innerText.trim().slice(0,400):null,
  hiddenLegacy:fb?fb.innerText.trim().slice(0,400):null,chat:(document.querySelector('#hvChatInk')&&!document.querySelector('#hvChatInk').closest('[hidden]'))?document.querySelector('#hvChatInk').innerText.trim().slice(0,300):null}})()`;
async function shot(page, name) {
  const file = `${label}-${name}.png`;
  await page.screenshot(resolve(out, file));
  const state = await page.evaluate(stateJs);
  report.shots.push({ file, state });
  if (process.env.HV_EMIT_SHOTS === '1') {
    const sharp = (await import('sharp')).default;
    const jpg = await sharp(resolve(out, file)).jpeg({ quality: 82 }).toBuffer();
    console.log('HV_FR_SHOT:' + file.replace(/\.png$/, '.jpg') + ':' + jpg.toString('base64'));
  }
}
try {
  const page = await browser.page(390, 844, 2);
  try {
    await page.send('Page.navigate', { url: browser.origin + '/?qa=unlock-all' });
    await page.wait('typeof navTo==="function" && !!document.getElementById("hvLoginContinue")', 60000);
    await page.click('#hvLoginContinue');
    await page.wait('document.getElementById("hvLoginRoot").hidden', 30000);
    await waitBootReady(page, 120000);
    await page.evaluate('document.getElementById("hvQaFullAccess")?.remove()');
    await page.evaluate('P.stamina=10;persist&&persist();refreshResbar&&refreshResbar();navTo("friends")');
    await sleep(1500);
    await shot(page, '1-hao-huu');
    await page.evaluate('document.querySelector("#hvFriendsRoot [data-fr-gift]").click()');
    await sleep(400);
    await shot(page, '2-nhan-qua');
    await page.evaluate('document.querySelector(\'#hvFriendsRoot .hv-fr-tabs [data-fr-tab="add"]\').click()');
    await sleep(600);
    await shot(page, '3-them-ban');
    await page.evaluate('navTo("chat")');
    await sleep(1500);
    await shot(page, '4-tro-chuyen');
  } catch (e) { report.errors.push(String(e.stack || e)); }
  await page.close();
} finally {
  writeFileSync(resolve(out, `${label}-report.json`), JSON.stringify(report, null, 1));
  await browser.close?.();
}
console.log('HV_FR_REPORT:' + JSON.stringify(report));
process.exit(report.errors.length ? 1 : 0);
