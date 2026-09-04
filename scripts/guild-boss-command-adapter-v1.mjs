import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','guild-boss-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-guild-boss-v1">
(()=>{
  if(window.HonVietGuildBossV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'GuildBossAttempt',commandId:input.commandId,guildId:input.guildId,phase:Number(input.phase),attempts:Number(input.attempts||0),team:input.team||[]});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='GuildBossAttempt')return {accepted:false,reason:'invalid-schema',key};if(!context.guildId||command.guildId!==context.guildId)return {accepted:false,reason:'not-member',key};if(Number(context.attempts||0)>=2)return {accepted:false,reason:'attempt-limit',key};if(![1,2,3].includes(Number(command.phase))||Number(command.phase)!==Number(context.phase))return {accepted:false,reason:'invalid-phase',key};const ids=(command.team||[]).map(member=>typeof member==='string'?member:member?.id||member?.heroId).filter(Boolean);if(ids.length!==6||new Set(ids).size!==ids.length||ids.some(id=>!(context.ownedHeroIds||[]).includes(id)))return {accepted:false,reason:'invalid-team',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-guild-boss-command-event/v1',type:'GuildBossAccepted',commandId:command.commandId,guildId:command.guildId,phase:Number(command.phase),team:ids}};};
  window.HonVietGuildBossV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:guild-boss-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-guild-boss-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-guild-boss')){
  const marker='const gb=document.getElementById(\'gboss\');if(gb)gb.onclick=startGuildBoss;';
  const replacement='const gb=document.getElementById(\'gboss\');if(gb)gb.onclick=()=>{ /* data-hv-guild-boss */ if(window.HonVietGuildBossV1){const phase=P.guild.boss.phase,detail={command:window.HonVietGuildBossV1.create({commandId:\'guild-boss:\'+P.guild.id+\':\'+today()+\':\'+phase+\':\'+P.guild.boss.attempts,guildId:P.guild.id,phase,attempts:P.guild.boss.attempts,team:P.squad}),context:{guildId:P.guild.id,phase,attempts:P.guild.boss.attempts,ownedHeroIds:Object.keys(P.heroes||{}).filter(heroId=>P.heroes[heroId]?.owned)}};window.dispatchEvent(new CustomEvent(\'honviet:guild-boss-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Không thể vào lượt Boss Bang\');return;}}startGuildBoss();};';
  if(!html.includes(marker))throw new Error('Guild Boss Adapter: gboss hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Guild Boss Adapter v1: startGuildBoss validates membership/phase/attempts/team before legacy battle');
