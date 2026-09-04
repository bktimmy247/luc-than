import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','pve-encounter-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-pve-encounter-v1">
(()=>{
  if(window.HonVietPveEncounterV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'StartPveEncounter',commandId:input.commandId,mode:input.mode,stageId:input.stageId,staminaCost:Number(input.staminaCost||0),team:input.team||[]});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='StartPveEncounter')return {accepted:false,reason:'invalid-schema',key};if(!contract.modes.includes(command.mode))return {accepted:false,reason:'invalid-mode',key};if(!command.stageId)return {accepted:false,reason:'missing-stage',key};if((context.unlockedStages||[]).length&&!context.unlockedStages.includes(command.stageId))return {accepted:false,reason:'stage-locked',key};const ids=(command.team||[]).map(member=>typeof member==='string'?member:member?.id||member?.heroId).filter(Boolean);if(ids.length!==6||new Set(ids).size!==ids.length||ids.some(id=>!(context.ownedHeroIds||[]).includes(id)))return {accepted:false,reason:'invalid-team',key};const cost=Math.max(0,Number(command.staminaCost)||0);if(Number(context.stamina||0)<cost)return {accepted:false,reason:'insufficient-stamina',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-pve-encounter-event/v1',type:'PveEncounterAccepted',commandId:command.commandId,mode:command.mode,stageId:command.stageId,team:ids,staminaCost:cost}};};
  window.HonVietPveEncounterV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:pve-encounter-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-pve-encounter-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('PVE Encounter Adapter v1: expedition/tower/worldBoss preflight API exposed without replacing legacy battle');
