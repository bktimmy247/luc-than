import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','action-policy-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-action-policy-v1">
(()=>{
  if(window.HonVietActionPolicyV1)return;
  const contract=Object.freeze(${payload}),costs=Object.freeze({...contract.costs});
  const alive=fs=>(fs||[]).filter(f=>Number(f?.hp??0)>0&&!f?.dead),ratio=f=>Number(f?.hp??0)/Math.max(1,Number(f?.hpMax??f?.maxHp??1));
  const target=(actor,candidates=[],priority='opposite')=>{const pool=alive(candidates);if(!pool.length)return null;const weak=(a,b)=>ratio(a)-ratio(b)||Number(a.slot??99)-Number(b.slot??99)||String(a.id).localeCompare(String(b.id));if(priority==='weakest')return pool.slice().sort(weak)[0];if(priority==='rage')return pool.slice().sort((a,b)=>Number(b.energy??b.mp??0)-Number(a.energy??a.mp??0)||weak(a,b))[0];if(priority==='backline')return pool.filter(f=>Number(f.slot)>=3).sort(weak)[0]||pool.slice().sort(weak)[0];const slot=Number(actor?.slot??0);return pool.slice().sort((a,b)=>Math.abs(Number(a.slot??99)-slot)-Math.abs(Number(b.slot??99)-slot)||weak(a,b))[0];};
  const chooseAction=(actor,context={})=>{const enemies=alive(context.enemies),allies=alive(context.allies),t=target(actor,enemies,context.priority||'opposite');if(!t)return {valid:false,reason:'no-target',plan:null};const energy=Number(actor?.energy??actor?.mp??0),ready=typeof context.cooldownReady==='function'?context.cooldownReady:()=>true,ult=energy>=costs.ultimate&&ready('ultimate'),skill=energy>=costs.skill&&ready('skill'),r=Number(context.randomValue??.5),action=ult&&r>=.18?'ultimate':skill&&r>=.20?'skill':'basic';return {valid:true,reason:action==='ultimate'?'ultimate-ready':action==='skill'?'skill-ready':'fallback-basic',plan:{action,targetId:t.id,actorId:actor.id,targetPriority:context.priority||'opposite',energy,costs,alliesAlive:allies.length,enemiesAlive:enemies.length}};};
  window.HonVietActionPolicyV1=Object.freeze({contract,chooseTarget:target,chooseAction});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-action-policy-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('ActionPolicy Adapter v1: AI decision/target read model exposed without replacing legacy AI');
