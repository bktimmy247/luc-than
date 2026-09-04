import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','ai-decision-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-ai-decision-v1">
(()=>{
  if(window.HonVietAiDecisionV1)return;
  const contract=Object.freeze(${payload}),seen=new Set(),clone=value=>JSON.parse(JSON.stringify(value));
  const normalize=decision=>Object.freeze({schema:contract.schema,type:contract.eventType,battleId:decision?.battleId||null,round:Number(decision?.round)||0,action:decision?.action||'unknown',actorId:decision?.actorId||null,targetId:decision?.targetId||null,reason:decision?.reason||'unspecified',energy:Number(decision?.energy)||0,priority:decision?.priority||'opposite',actionCount:Number(decision?.actionCount)||0});
  const record=decision=>{const next=normalize(decision),key=String(next.battleId)+':'+String(next.round)+':'+String(next.actorId)+':'+String(next.actionCount);if(seen.has(key))return null;seen.add(key);window.__HV_AI_DECISIONS=window.__HV_AI_DECISIONS||[];window.__HV_AI_DECISIONS.push(clone(next));return next;};
  window.HonVietAiDecisionV1=Object.freeze({contract,normalize,record,snapshot:()=>clone(window.__HV_AI_DECISIONS||[])});
  window.addEventListener(contract.eventName,event=>record(event.detail||{}));
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-ai-intent-hook')){
  const marker='          const intent = decideAi(actor);';
  const replacement='          const intent = decideAi(actor);\n          /* data-hv-ai-intent-hook */\n          if(window.HonVietAiDecisionV1){window.dispatchEvent(new CustomEvent("honviet:ai-decision",{detail:{battleId:state.battleId,round:state.round,action:intent?.action||null,actorId:actor.id,targetId:intent?.target?.id||null,reason:intent?.reason||"legacy-intent",energy:actor.energy||0,priority:actor.teamTactics?.targetPriority||"opposite",actionCount:state.actionCount}}));}';
  if(!html.includes(marker))throw new Error('AI Decision Adapter: AI intent hook not found');
  html=html.replace(marker,replacement);
}
if(!html.includes('id="hv-ai-decision-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('AI Decision Adapter v1: typed AI decision snapshots exposed for replay/QA without changing legacy AI');
