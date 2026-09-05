import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','guild-shop-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-guild-shop-v1">
(()=>{
  if(window.HonVietGuildShopV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'GuildShopBuy',commandId:input.commandId,guildId:input.guildId,itemKey:input.itemKey,cost:Number(input.cost)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='GuildShopBuy')return {accepted:false,reason:'invalid-schema',key};if(!context.guildId||command.guildId!==context.guildId)return {accepted:false,reason:'not-member',key};const item=(context.shop||[]).find(entry=>entry.k===command.itemKey);if(!item)return {accepted:false,reason:'unknown-item',key};if((context.bought||[]).includes(command.itemKey))return {accepted:false,reason:'already-bought',key};const cost=Number(command.cost??item.cost);if(Number(context.contribution||0)<cost)return {accepted:false,reason:'insufficient-contribution',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-guild-shop-command-event/v1',type:'GuildShopBought',commandId:command.commandId,guildId:command.guildId,itemKey:command.itemKey,cost,reward:item.reward||{}}};};
  window.HonVietGuildShopV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:guild-shop-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-guild-shop-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-guild-shop')){
  const marker="b.querySelectorAll('.gbuy').forEach(x=>x.onclick=()=>{guildBuy(x.dataset.k);renderGuild();});";
  const replacement="b.querySelectorAll('.gbuy').forEach(x=>x.onclick=()=>{ /* data-hv-guild-shop */ if(window.HonVietGuildShopV1){const item=GUILD_SHOP.find(entry=>entry.k===x.dataset.k),detail={command:window.HonVietGuildShopV1.create({commandId:'guild-shop:'+P.guild.id+':'+today()+':'+x.dataset.k,guildId:P.guild.id,itemKey:x.dataset.k,cost:item?.cost}),context:{guildId:P.guild.id,contribution:P.guild.contrib,bought:P.guild.bought||[],shop:GUILD_SHOP}};window.dispatchEvent(new CustomEvent('honviet:guild-shop-request',{detail}));if(!detail.result?.accepted){toast('⛔ Thiếu điểm cống hiến hoặc món đã mua');return;}}guildBuy(x.dataset.k);renderGuild();});";
  if(!html.includes(marker))throw new Error('Guild Shop Adapter: gbuy hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Guild Shop Adapter v1: guildBuy validates contribution/stock before legacy item grant');
