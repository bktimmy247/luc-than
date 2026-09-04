import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','quest-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-quest-command-v1">
(()=>{
  if(window.HonVietQuestCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimQuest',commandId:input.commandId,questId:input.questId});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimQuest')return {accepted:false,reason:'invalid-schema',key};const quest=(context.quests||[]).find(entry=>entry.id===command.questId),definition=(context.definitions||[]).find(entry=>entry.id===command.questId);if(!quest||!definition)return {accepted:false,reason:'unknown-quest',key};if(quest.claimed)return {accepted:false,reason:'quest-already-claimed',key};if(Number(quest.progress)<Number(definition.goal))return {accepted:false,reason:'quest-not-ready',key};seen.add(key);return {accepted:true,key,reward:definition.reward||{},event:{schema:'hon-viet-quest-command-event/v1',type:'QuestRewardClaimed',commandId:command.commandId,questId:command.questId,reward:definition.reward||{}}};};
  window.HonVietQuestCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener(contract.uiEventName,event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-quest-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-claim-quest-command')){
  const marker="btn.addEventListener('click',()=>{ if(claimQuest(q.id)){";
  const replacement="btn.addEventListener('click',()=>{ /* data-hv-claim-quest-command */ if(window.HonVietQuestCommandV1){const detail={command:window.HonVietQuestCommandV1.create({commandId:'quest:'+today()+':'+q.id,questId:q.id}),context:{quests:P.daily.quests,definitions:d.quests}};window.dispatchEvent(new CustomEvent(window.HonVietQuestCommandV1.contract.uiEventName,{detail}));if(!detail.result?.accepted){toast('⛔ Nhiệm vụ chưa sẵn sàng hoặc đã nhận');return;}} if(claimQuest(q.id)){";
  if(!html.includes(marker))throw new Error('Quest Command Adapter: claim button hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Quest Command Adapter v1: daily claim validates ClaimQuest before legacy reward grant');
