import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','equip-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-equip-command-v1">
(()=>{
  if(window.HonVietEquipCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'EquipItem',commandId:input.commandId,uid:input.uid,heroId:input.heroId});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='EquipItem')return {accepted:false,reason:'invalid-schema',key};const item=(context.items||[]).find(entry=>String(entry.uid)===String(command.uid));if(!item)return {accepted:false,reason:'unknown-item',key};const hero=context.heroes?.[command.heroId];if(!hero)return {accepted:false,reason:'unknown-hero',key};if(hero.owned===false)return {accepted:false,reason:'hero-not-owned',key};if(context.slots?.length&&!context.slots.includes(item.slot))return {accepted:false,reason:'invalid-slot',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-equip-command-event/v1',type:'EquipItemAccepted',commandId:command.commandId,uid:command.uid,heroId:command.heroId,slot:item.slot}};};
  window.HonVietEquipCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:equip-item-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-equip-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-equip-command')){
  const marker='function equipItem(uid,heroId){ const it=P.inventory.find(i=>i.uid===uid);';
  const replacement='function equipItem(uid,heroId){ const it=P.inventory.find(i=>i.uid===uid); /* data-hv-equip-command */ if(window.HonVietEquipCommandV1){const detail={command:window.HonVietEquipCommandV1.create({commandId:\'equip:\'+uid+\':\'+heroId,uid,heroId}),context:{items:it?[it]:[],heroes:{[heroId]:P.heroes[heroId]},slots:DATA.items.slots}};window.dispatchEvent(new CustomEvent(\'honviet:equip-item-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Không thể trang bị món này\');return false;}}';
  if(!html.includes(marker))throw new Error('Equip Command Adapter: equipItem hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Equip Command Adapter v1: equipItem validates item/hero/slot before legacy replace and persistence');
