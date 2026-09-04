import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','forge-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-forge-command-v1">
(()=>{
  if(window.HonVietForgeCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'CraftItem',commandId:input.commandId,slot:input.slot,costs:input.costs||contract.defaultCosts});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='CraftItem')return {accepted:false,reason:'invalid-schema',key};if(!command.slot||(context.slots?.length&&!context.slots.includes(command.slot)))return {accepted:false,reason:'invalid-slot',key};const inventory=context.inventory||{},resources=inventory.resources||inventory,costs=command.costs||{};const missing=Object.entries(costs).find(([resource,amount])=>Number(resources[resource]||0)<Number(amount||0));if(missing)return {accepted:false,reason:'insufficient-resource',resource:missing[0],required:Number(missing[1]),available:Number(resources[missing[0]]||0),key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-forge-command-event/v1',type:'CraftItemAccepted',commandId:command.commandId,slot:command.slot,costs}};};
  window.HonVietForgeCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:forge-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-craft-command')){
  const marker='function craftItem(slot){ if(!DATA.items.slots.includes(slot)) return null;';
  const replacement='function craftItem(slot){ if(!DATA.items.slots.includes(slot)) return null; /* data-hv-craft-command */ if(window.HonVietForgeCommandV1){const detail={command:window.HonVietForgeCommandV1.create({commandId:\'craft:\'+Date.now()+\':\'+slot,slot,costs:{gold:CRAFT.gold,tinh:CRAFT.tinh}}),context:{slots:DATA.items.slots,inventory:{resources:{gold:P.gold,tinh:P.tinh}}}};window.dispatchEvent(new CustomEvent(\'honviet:forge-command-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Chưa đủ nguyên liệu để chế tạo\');return null;}}';
  if(!html.includes(marker))throw new Error('Forge Command Adapter: craftItem hook not found');
  html=html.replace(marker,replacement);
}
if(!html.includes('id="hv-forge-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Forge Command Adapter v1: CraftItem atomically preflights gold and tinh before legacy forge');
