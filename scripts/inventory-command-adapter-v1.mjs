import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','inventory-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-inventory-command-v1">
(()=>{
  if(window.HonVietInventoryCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const clone=value=>JSON.parse(JSON.stringify(value));
  const create=input=>({schema:contract.schema,commandId:input.commandId,type:input.type,resource:input.resource,amount:input.amount,recipe:input.recipe});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema)return {accepted:false,reason:'invalid-schema',key};if(!contract.commands.includes(command.type))return {accepted:false,reason:'unsupported-command',key};const api=window.HonVietInventoryItemV1,inventory=context.inventory||{};let result=null;if(command.type==='SpendResource')result=api?.inventory?.spendResource?.(inventory,command.resource,command.amount);if(command.type==='MergeItem')result=api?.item?.merge?.(inventory,command.recipe);if(!result)return {accepted:false,reason:'inventory-system-unavailable',key};if(!result.ok)return {...result,accepted:false,key};seen.add(key);return {accepted:true,key,result,event:{schema:'hon-viet-inventory-command-event/v1',type:contract.acceptedEvents[command.type],commandId:command.commandId,payload:clone(result)}};};
  window.HonVietInventoryCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:inventory-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvents[detail.command?.type]||'honviet:inventory-command-accepted',{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-inventory-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Inventory Command Adapter v1: SpendResource and MergeItem command APIs exposed without replacing legacy handlers');
