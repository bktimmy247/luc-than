import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','combat-qa-inspector-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<style id="hv-combat-qa-inspector-css">#battleDebug{position:fixed;right:8px;top:8px;z-index:99999;max-width:320px;padding:10px;border:1px solid rgba(242,193,78,.62);border-radius:12px;background:rgba(5,14,28,.94);color:#dce6ff;font:10px/1.45 ui-monospace,Consolas,monospace;box-shadow:0 10px 24px rgba(0,0,0,.35)}#battleDebug b{color:#f7d77d}#battleDebug pre{margin:6px 0 0;white-space:pre-wrap;color:#9fe4d0}</style>
<script id="hv-combat-qa-inspector-v1">
(()=>{
  if(new URLSearchParams(location.search).get('qa')!=='1')return;
  /* data-hv-combat-qa-inspector */
  const box=document.createElement('aside');box.id='battleDebug';box.innerHTML='<b>COMBAT QA INSPECTOR V1</b><pre>Waiting for lifecycle events…</pre>';document.body.appendChild(box);
  const pre=box.querySelector('pre');
  const render=()=>{const life=window.HonVietCombatLifecycleV1,initiative=window.HonVietInitiativeQueueV1,ai=window.HonVietAiDecisionV1,summary=life?.report?.().summary||{},projection=life?.session?.()||{},SessionProjection=projection;pre.textContent='session: '+(projection.phase||'—')+'\nround: '+(projection.round||0)+' · action: '+(projection.action||0)+'\ncurrent: '+(initiative?.runtimeSnapshot?.()?.currentId||'—')+'\nai decisions: '+(ai?.snapshot?.().length||0)+'\nevents: '+(life?.snapshot?.().length||0)+'\nreport outcome: '+(summary.outcome||'ongoing')+'\nviolations: '+(projection.violations?.length||0);};
  window.HonVietCombatQAInspectorV1=Object.freeze({contract,render});
  ['honviet:domain-lifecycle','honviet:initiative-snapshot','honviet:ai-decision','honviet:battle-report-ready'].forEach(name=>window.addEventListener(name,render));setInterval(render,800);
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-combat-qa-inspector-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat QA Inspector v1: read-only event/initiative/AI/report diagnostics available with ?qa=1');
