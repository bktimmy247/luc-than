import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','enhance-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-enhance-command-v1">
(()=>{
  if(window.HonVietEnhanceCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'EnhanceItem',commandId:input.commandId,uid:input.uid,costs:input.costs});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='EnhanceItem')return {accepted:false,reason:'invalid-schema',key};const item=(context.items||[]).find(entry=>String(entry.uid)===String(command.uid));if(!item)return {accepted:false,reason:'unknown-item',key};if(Number(item.lvl)>=15)return {accepted:false,reason:'level-cap',key};const resources=context.inventory?.resources||context.inventory||{};const missing=Object.entries(command.costs||{}).find(([resource,amount])=>Number(resources[resource]||0)<Number(amount||0));if(missing)return {accepted:false,reason:'insufficient-resource',resource:missing[0],required:Number(missing[1]),available:Number(resources[missing[0]]||0),key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-enhance-command-event/v1',type:'EnhanceItemAccepted',commandId:command.commandId,uid:command.uid,nextLevel:Number(item.lvl||0)+1,costs:command.costs}};};
  window.HonVietEnhanceCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:enhance-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-enhance-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-enhance-command')){
  const marker='function enhanceItem(uid){ const it=P.inventory.find(i=>i.uid===uid); if(!it) return false;';
  const replacement='function enhanceItem(uid){ const it=P.inventory.find(i=>i.uid===uid); if(!it) return false; /* data-hv-enhance-command */ if(window.HonVietEnhanceCommandV1){const costs=enhCost(it),detail={command:window.HonVietEnhanceCommandV1.create({commandId:\'enhance:\'+uid+\':\'+it.lvl,uid,costs}),context:{items:[it],inventory:{resources:{gold:P.gold,hoat:P.hoat}}}};window.dispatchEvent(new CustomEvent(\'honviet:enhance-command-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Chưa đủ tài nguyên cường hoá\');return false;}}';
  if(!html.includes(marker))throw new Error('Enhance Command Adapter: enhanceItem hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Enhance Command Adapter v1: enhanceItem preflights gold + Hoạt Lực before legacy mutation');
