import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','salvage-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-salvage-command-v1">
(()=>{
  if(window.HonVietSalvageCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set(),base=contract.rarityBase;
  const create=input=>({schema:contract.schema,type:'SalvageItem',commandId:input.commandId,uid:input.uid});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='SalvageItem')return {accepted:false,reason:'invalid-schema',key};const item=(context.items||[]).find(entry=>String(entry.uid)===String(command.uid));if(!item)return {accepted:false,reason:'unknown-item',key};if((context.equippedUids||[]).map(String).includes(String(item.uid)))return {accepted:false,reason:'item-equipped',key};const reward=Number(base[item.rar]||0)+Math.max(0,Number(item.lvl)||0)*2;seen.add(key);return {accepted:true,key,reward,event:{schema:'hon-viet-salvage-command-event/v1',type:'SalvageItemAccepted',commandId:command.commandId,uid:item.uid,reward}};};
  window.HonVietSalvageCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:salvage-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-salvage-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-salvage-command')){
  const marker='function salvageItem(uid){ const it=P.inventory.find(i=>i.uid===uid); if(!it) return false;';
  const replacement='function salvageItem(uid){ const it=P.inventory.find(i=>i.uid===uid); if(!it) return false; /* data-hv-salvage-command */ if(window.HonVietSalvageCommandV1){const equippedUids=Object.values(P.equip||{}).flatMap(e=>Object.values(e||{}).filter(Boolean)),detail={command:window.HonVietSalvageCommandV1.create({commandId:\'salvage:\'+uid+\':\'+it.lvl,uid}),context:{items:[it],equippedUids}};window.dispatchEvent(new CustomEvent(\'honviet:salvage-command-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Món đang mặc hoặc không thể phân giải\');return false;}}';
  if(!html.includes(marker))throw new Error('Salvage Command Adapter: salvageItem hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Salvage Command Adapter v1: salvageItem validates equipped state and reward before legacy deletion');
