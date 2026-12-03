// Proof: Bang Lang hero-detail screen with the three skill icons (basic / ultimate / passive).
// Usage: QA_PORT=18192 node scripts/qa-bang-lang-detail.mjs
import { launch, attach } from './qa-run.mjs';
import { writeFileSync } from 'node:fs';

const PORT = process.argv[2] || process.env.QA_PORT || '18192';
const OUT = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/projects/luc-than-vfx-timing/proof/bang-lang/bl-detail-icons.png';

const b = await launch({ width: 420, height: 900 });
const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await c.send('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 2, mobile: false, screenWidth: 420, screenHeight: 900 });
await c.goto(`http://127.0.0.1:${PORT}/`, 4000);
let clicked = false;
for (let i = 0; i < 30 && !clicked; i++) {
  clicked = await c.eval(`(()=>{const b=document.getElementById('hvLoginContinue');if(b){b.click();return true;}return false;})()`).catch(() => false);
  if (!clicked) await new Promise(r => setTimeout(r, 1000));
}
await new Promise(r => setTimeout(r, 1500));
await c.eval(`(()=>{if(window.P&&window.P.heroes){window.P.heroes.bang_lang=window.P.heroes.bang_lang||{};window.P.heroes.bang_lang.owned=true;}if(typeof navTo==='function'){navTo('heroes');return true;}return false;})()`).catch(() => null);
await new Promise(r => setTimeout(r, 2500));
let id = 'bang_lang';
let ok = await c.eval(`!!document.querySelector('[data-hero-id="bang_lang"]')`).catch(() => false);
if (!ok) { id = 'hero_splus_bang_lang'; ok = await c.eval(`!!document.querySelector('[data-hero-id="hero_splus_bang_lang"]')`).catch(() => false); }
if (ok) {
  await c.eval(`(()=>{const el=document.querySelector('[data-hero-id="${id}"]');el.scrollIntoView({block:'center'});el.click();})();1`);
  await new Promise(r => setTimeout(r, 2600));
} 
for (let i = 0; i < 25; i++) {
  const gone = await c.eval(`!document.body.innerText.includes('Đang tải tài nguyên')`).catch(() => false);
  if (gone) break;
  await new Promise(r => setTimeout(r, 1000));
}
const icons = await c.eval(`JSON.stringify([...document.querySelectorAll('img')].map(i=>i.currentSrc||i.src).filter(s=>/bang-lang-(basic|ultimate|passive)/.test(s)))`).catch(() => '[]');
const shot = await c.send('Page.captureScreenshot', { format: 'png' });
writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ id, ok, icons: JSON.parse(icons), out: OUT }));
await b.kill();
