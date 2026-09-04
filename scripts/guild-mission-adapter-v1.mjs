import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','guild-mission-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-guild-mission-v1">
(()=>{
  if(window.HonVietGuildMissionV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimGuildMission',commandId:input.commandId,guildId:input.guildId,missionId:input.missionId});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimGuildMission')return {accepted:false,reason:'invalid-schema',key};if(!context.guildId||command.guildId!==context.guildId)return {accepted:false,reason:'not-member',key};const definition=(context.definitions||[]).find(entry=>entry.id===command.missionId),state=context.missions?.[command.missionId]||{progress:0,claimed:false};if(!definition)return {accepted:false,reason:'unknown-mission',key};if(state.claimed)return {accepted:false,reason:'mission-already-claimed',key};if(Number(state.progress)<Number(definition.goal))return {accepted:false,reason:'mission-not-ready',key};const reward={guildPoints:Number(definition.reward)||0,gold:(Number(definition.reward)||0)*4};seen.add(key);return {accepted:true,key,reward,event:{schema:'hon-viet-guild-mission-command-event/v1',type:'GuildMissionClaimed',commandId:command.commandId,guildId:command.guildId,missionId:command.missionId,reward}};};
  window.HonVietGuildMissionV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:guild-mission-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-guild-mission-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-guild-mission')){
  const marker="b.querySelectorAll('.gmis').forEach(x=>x.onclick=()=>{guildClaimMission(x.dataset.id);renderGuild();});";
  const replacement="b.querySelectorAll('.gmis').forEach(x=>x.onclick=()=>{ /* data-hv-guild-mission */ if(window.HonVietGuildMissionV1){const missionId=x.dataset.id,detail={command:window.HonVietGuildMissionV1.create({commandId:'guild-mission:'+P.guild.id+':'+today()+':'+missionId,guildId:P.guild.id,missionId}),context:{guildId:P.guild.id,missions:Object.fromEntries(GUILD_MISSIONS.map(d=>[d.id,{progress:P.guild.missions[d.id]||0,claimed:P.guild.missions.claimed.includes(d.id)}])),definitions:GUILD_MISSIONS}};window.dispatchEvent(new CustomEvent('honviet:guild-mission-request',{detail}));if(!detail.result?.accepted){toast('⛔ Nhiệm vụ bang chưa sẵn sàng hoặc đã nhận');return;}}guildClaimMission(x.dataset.id);renderGuild();});";
  if(!html.includes(marker))throw new Error('Guild Mission Adapter: gmis hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Guild Mission Adapter v1: guildClaimMission validates membership/progress before legacy reward grant');
