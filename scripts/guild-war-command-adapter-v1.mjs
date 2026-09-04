import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','guild-war-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-guild-war-v1">
(()=>{
  if(window.HonVietGuildWarV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'GuildWarAttempt',commandId:input.commandId,guildId:input.guildId,rivalId:input.rivalId,attempts:Number(input.attempts||0),team:input.team||[]});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='GuildWarAttempt')return {accepted:false,reason:'invalid-schema',key};if(!context.guildId||command.guildId!==context.guildId)return {accepted:false,reason:'not-member',key};if(Number(context.attempts||0)>=3)return {accepted:false,reason:'attempt-limit',key};if(!(context.rivalIds||[]).includes(command.rivalId))return {accepted:false,reason:'unknown-rival',key};const ids=(command.team||[]).map(member=>typeof member==='string'?member:member?.id||member?.heroId).filter(Boolean);if(ids.length!==6||new Set(ids).size!==ids.length||ids.some(id=>!(context.ownedHeroIds||[]).includes(id)))return {accepted:false,reason:'invalid-team',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-guild-war-command-event/v1',type:'GuildWarAccepted',commandId:command.commandId,guildId:command.guildId,rivalId:command.rivalId,team:ids}};};
  window.HonVietGuildWarV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:guild-war-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-guild-war-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-guild-war')){
  const marker='function startGuildWar(id){ if(!myGuild())return;ensureGuildDepth();if(P.guild.war.attempts>=3){';
  const replacement='function startGuildWar(id){ if(!myGuild())return;ensureGuildDepth(); /* data-hv-guild-war */ if(window.HonVietGuildWarV1){const r=GUILD_WAR_RIVALS.find(x=>x.id===id),detail={command:window.HonVietGuildWarV1.create({commandId:\'guild-war:\'+P.guild.id+\':\'+today()+\':\'+id,guildId:P.guild.id,rivalId:id,attempts:P.guild.war.attempts,team:P.squad}),context:{guildId:P.guild.id,rivalIds:GUILD_WAR_RIVALS.map(x=>x.id),attempts:P.guild.war.attempts,ownedHeroIds:Object.keys(P.heroes||{}).filter(heroId=>P.heroes[heroId]?.owned)}};window.dispatchEvent(new CustomEvent(\'honviet:guild-war-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Không thể vào Bang Chiến\');return;}}if(P.guild.war.attempts>=3){';
  if(!html.includes(marker))throw new Error('Guild War Adapter: startGuildWar hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Guild War Adapter v1: startGuildWar validates membership/attempts/rival/team before legacy battle');
