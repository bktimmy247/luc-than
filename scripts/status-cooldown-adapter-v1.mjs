import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const statusContract=JSON.parse(readFileSync(join(root,'content','status-system-v1.json'),'utf8'));
const cooldownContract=JSON.parse(readFileSync(join(root,'content','cooldown-system-v1.json'),'utf8'));
const payload=JSON.stringify({status:statusContract,cooldown:cooldownContract}).replace(/</g,'\\u003c');
const runtime=`<script id="hv-status-cooldown-v1">
(()=>{
  if(window.HonVietStatusCooldownV1)return;
  const contracts=Object.freeze(${payload});
  const clone=value=>JSON.parse(JSON.stringify(value));
  const positive=new Set(['regen','guard','haste','speedUp','evasionUp','atkUp','defUp','rageUp','shield']);
  function applyStatus(fighter,status){if(!fighter||!status?.type)return fighter;const current=Array.isArray(fighter.statuses)?fighter.statuses:[],incoming={polarity:positive.has(status.type)?'beneficial':'harmful',...clone(status)},old=current.find(item=>item.type===incoming.type);if(!old)return {...fighter,statuses:[...current,incoming]};const merged={...old,...incoming,turns:Math.max(Number(old.turns)||0,Number(incoming.turns)||0),power:Math.max(Number(old.power)||0,Number(incoming.power)||0)};if(incoming.stacks!=null)merged.stacks=Math.max(Number(old.stacks)||0,Number(incoming.stacks)||0);return {...fighter,statuses:current.map(item=>item.type===incoming.type?merged:item)};}
  function tickStatus(fighter){if(!fighter)return {fighter,events:[]};const events=[],statuses=[];for(const status of fighter.statuses||[]){const remaining=Math.max(0,(Number(status.turns)||0)-1);if(status.type==='regen'&&Number(status.power)>0)events.push({type:'heal',status:status.type,amount:Number(status.power)});if(['burn','bleed','poison'].includes(status.type))events.push({type:'damage',status:status.type,amount:Number(status.power)||0});if(['stun','fear','silence'].includes(status.type))events.push({type:'control',status:status.type});if(remaining>0)statuses.push({...status,turns:remaining});else events.push({type:'expired',status:status.type});}return {fighter:{...fighter,statuses},events};}
  function cooldownReady(state={},key,actionIndex=0){const ready=state?.readyAt&&typeof state.readyAt==='object'?state.readyAt:state;return Number(ready[key]||0)<=Number(actionIndex||0);}
  function armCooldown(state={},key,actionIndex,actions=0){const ready=state?.readyAt&&typeof state.readyAt==='object'?state.readyAt:state,next={...ready,[key]:Number(actionIndex)+Math.max(0,Number(actions)||0)};return state?.readyAt?{...state,readyAt:next}:next;}
  function resetCooldown(state={}){return state?.readyAt?{...state,readyAt:{}}:{};}
  window.HonVietStatusCooldownV1=Object.freeze({contracts,status:Object.freeze({contract:contracts.status,apply:applyStatus,tick:tickStatus}),cooldown:Object.freeze({contract:contracts.cooldown,ready:cooldownReady,arm:armCooldown,reset:resetCooldown})});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-status-cooldown-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Status + Cooldown Adapter v1: pure reducer APIs exposed without replacing legacy runtime');
