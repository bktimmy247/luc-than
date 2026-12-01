import { launch, attach } from './qa-run.mjs';
import { writeFileSync } from 'node:fs';
const PORT = process.argv[3] || '18093';
const OUT = process.argv[2] || 'C:/Users/Admin/aicoworker/openclaw/workspace-main/tmp/tho-a-1130';
const b = await launch({ width: 420, height: 900 });
const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await c.send('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 2, mobile: false, screenWidth: 420, screenHeight: 900 });
await c.goto(`http://127.0.0.1:${PORT}/`, 4000);
// Poll for the login-gate button like the proven Hồ Nương QA flow (no hard assumption on timing).
let clicked = false;
for (let i = 0; i < 30 && !clicked; i++) {
  const ok = await c.eval(`(()=>{const b=document.getElementById('hvLoginContinue');if(b){b.click();return true;}return false;})()`).catch(() => false);
  if (ok) { clicked = true; break; }
  await new Promise(r => setTimeout(r, 1000));
}
console.log('clicked', clicked);
await new Promise(r => setTimeout(r, 1500));
const navOk = await c.eval(`(()=>{if(window.P&&window.P.heroes&&window.P.heroes.tho_a)window.P.heroes.tho_a.owned=true;if(typeof navTo==='function'){navTo('heroes');return true;}return false;})()`).catch(e => 'ERR:' + e);
console.log('navOk', navOk);
await new Promise(r => setTimeout(r, 2000));
const found = await c.eval(`!!document.querySelector('#hvHeroRosterV4 [data-hero-id="tho_a"]')`).catch(() => false);
console.log('found hero card', found);
if (found) {
  await c.eval(`(()=>{const el=document.querySelector('#hvHeroRosterV4 [data-hero-id="tho_a"]');el.scrollIntoView({block:'center'});el.click();})();1`);
  await new Promise(r => setTimeout(r, 1800));
}
// Loading overlay runs in the background streaming assets; wait for it to clear before shooting.
for (let i = 0; i < 25; i++) {
  const overlayGone = await c.eval(`!document.body.innerText.includes('Đang tải tài nguyên')`).catch(() => false);
  if (overlayGone) break;
  await new Promise(r => setTimeout(r, 1000));
}
// Open the ultimate skill tooltip so the updated shield-only description is on screen.
const clickRes = await c.eval(`(()=>{const labelNode=[...document.querySelectorAll('*')].find(n=>n.children.length===0&&n.textContent.trim()==='Tuyệt kỹ');if(!labelNode)return 'no-label';let el=labelNode;for(let i=0;i<4&&el;i++){el=el.parentElement;if(el&&el.querySelector('img,canvas,svg')){el.click();return 'clicked:'+el.tagName+'.'+el.className;}}return 'no-target';})();1`).catch(e => 'ERR:' + e);
console.log('clickRes', clickRes);
await new Promise(r => setTimeout(r, 1200));
const shot = await c.send('Page.captureScreenshot', { format: 'png' });
writeFileSync(OUT + '/tho-a-detail.png', Buffer.from(shot.data, 'base64'));
console.log('saved');
await b.kill();
