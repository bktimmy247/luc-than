import { launch, attach } from '../qa-run.mjs';
import { mkdirSync, copyFileSync } from 'node:fs';

const heroes = ['bach-nhan-dong-nhan','bich-diep-thuyen-phu','can-hon-phan-quan','cot-luan-thiet-nu','khac-an-lao-tuong','mo-bia-kiem-khach'];
const srcOf = s => 'hero_splus_' + s.replace(/-/g, '_');
const out = 'docs/qa/batch720'; const pub = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/outputs/qa/batch720';
mkdirSync(out, { recursive: true }); mkdirSync(pub, { recursive: true });

const cfg = { heroes: [
  ...heroes.slice(0,3).map((s,i)=>({ id:'p-'+i, sourceId: srcOf(s), team:'player', slot:i===0?1:i===1?0:4 })),
  ...heroes.slice(3).map((s,i)=>({ id:'e-'+i, sourceId: srcOf(s), team:'enemy', slot:i===0?0:i===1?1:3 })),
], timingScale: 1, qaMode: true };

const b = await launch({ width: 430, height: 900 });
const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await c.resize(430, 900);
await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
await c.goto('http://127.0.0.1:18091/battle.html?qa=1', 4000);
await c.eval(`(()=>{window.__draws={};window.__errs=[];const d=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...a){const s=(img&&img.src)||'';const m=s.match(/characters\\/([a-z0-9-]+)\\//);if(m)window.__draws[m[1]]=(window.__draws[m[1]]||0)+1;return d.call(this,img,...a)};window.addEventListener('error',e=>window.__errs.push(e.message));})();1`);
for (let i = 0; i < 30; i++) {
  const ready = await c.eval(`!!document.querySelector('#startBattle')`);
  if (ready) break;
  await new Promise(r => setTimeout(r, 500));
}
await c.eval(`document.querySelector('#startBattle').click();1`);
await new Promise(r => setTimeout(r, 1200));
await c.eval(`document.getElementById('autoButton')?.click();1`);
await new Promise(r => setTimeout(r, 9000));
const draws = JSON.parse(await c.eval(`JSON.stringify(window.__draws)`));
const errs = JSON.parse(await c.eval(`JSON.stringify(window.__errs)`));
const file = `${out}/battle-720-new-heroes.png`;
await c.shot(file); copyFileSync(file, `${pub}/battle-720-new-heroes.png`);
console.log('draws', JSON.stringify(Object.fromEntries(heroes.map(h => [h, draws[h] || 0]))));
console.log('errors', errs.length ? JSON.stringify(errs.slice(0,5)) : 'none');
console.log('shot', file);
await b.kill(); process.exit(0);
