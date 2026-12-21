// Screenshots of chat in the real built game, before/after "ko chat giả nữa" (21/12/2026).
// Usage (from a repo root that has dist/): node <path>/qa-chat-real-shots.mjs <label>
// Writes evidence/chat-real/<label>-*.png and prints JPEG copies into the job log (HV_CHAT_SHOT lines).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const label = process.argv[2] || 'run';
const out = resolve('evidence/chat-real');
mkdirSync(out, { recursive: true });
const browser = await startBrowser();
const report = { label, shots: [], errors: [] };
const feedText = `(()=>{const pick=s=>{const e=document.querySelector(s);return e&&!e.closest('[hidden]')?e.innerText.trim().slice(0,600):null};
  return {screen:ST.screen,hub:pick('#hvHubChat .hc-feed'),ink:pick('#hvChatInk .ck-feed'),v2:pick('#hvChat2 .c2-feed'),
  localChat:(P.chat||[]).map(m=>(m.who||'')+': '+(m.text||'')).slice(-8)}})()`;
async function shot(page, name) {
  const file = `${label}-${name}.png`;
  await page.screenshot(resolve(out, file));
  const state = await page.evaluate(feedText);
  report.shots.push({ file, state });
  if (process.env.HV_EMIT_SHOTS === '1') {
    const sharp = (await import('sharp')).default;
    const jpg = await sharp(resolve(out, file)).jpeg({ quality: 82 }).toBuffer();
    console.log('HV_CHAT_SHOT:' + file.replace(/\.png$/, '.jpg') + ':' + jpg.toString('base64'));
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
    await sleep(20000); // main: residents chatted on the hub every 7-15 s
    await shot(page, '1-thanh-chinh');
    await page.evaluate('navTo("chat")');
    await sleep(14000); // main: ambient line every 12 s on the chat screen
    await shot(page, '2-the-gioi');
    await page.evaluate('try{sendChat("Chào cả nhà!")}catch(e){}');
    await sleep(2500); // main: a hero answered after 0.7-1.5 s
    await shot(page, '3-sau-khi-nhan');
    await page.evaluate('document.querySelector(\'#hvChatInk [data-ck-tab="friend"]\')?.click()');
    await sleep(800);
    await page.evaluate('document.querySelector("#hvChatInk [data-ck-peer]:not([data-ck-peer=\\"\\"])")?.click()');
    await sleep(600);
    await shot(page, '4-hao-huu');
  } catch (e) { report.errors.push(String(e.stack || e)); }
  await page.close();
} finally {
  writeFileSync(resolve(out, `${label}-report.json`), JSON.stringify(report, null, 1));
  await browser.close?.();
}
console.log('HV_CHAT_REPORT:' + JSON.stringify(report));
process.exit(report.errors.length ? 1 : 0);
