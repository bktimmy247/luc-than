import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','weekly-milestone-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-weekly-milestone-v1">
(()=>{
  if(window.HonVietWeeklyMilestoneV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimWeeklyMilestone',commandId:input.commandId,weekIndex:Number(input.weekIndex),points:Number(input.points)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimWeeklyMilestone')return {accepted:false,reason:'invalid-schema',key};if(Number(command.weekIndex)!==Number(context.weekIndex))return {accepted:false,reason:'invalid-week',key};const milestone=(context.milestones||[]).find(entry=>Number(entry.p)===Number(command.points));if(!milestone)return {accepted:false,reason:'unknown-milestone',key};if((context.claimed||[]).map(Number).includes(Number(command.points)))return {accepted:false,reason:'milestone-already-claimed',key};if(Number(context.currentPoints||0)<Number(milestone.p))return {accepted:false,reason:'milestone-not-ready',key};seen.add(key);return {accepted:true,key,reward:milestone.reward||{},event:{schema:'hon-viet-weekly-milestone-command-event/v1',type:'WeeklyMilestoneClaimed',commandId:command.commandId,weekIndex:Number(command.weekIndex),points:Number(milestone.p),reward:milestone.reward||{}}};};
  window.HonVietWeeklyMilestoneV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:weekly-milestone-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-weekly-milestone-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-weekly-milestone')){
  const marker="b.querySelectorAll('.weekm').forEach(btn=>btn.addEventListener('click',()=>{if(claimWeeklyMilestone(+btn.dataset.p)){";
  const replacement="b.querySelectorAll('.weekm').forEach(btn=>btn.addEventListener('click',()=>{ /* data-hv-weekly-milestone */ if(window.HonVietWeeklyMilestoneV1){const points=+btn.dataset.p,weekIndex=P.weekly?.weekIndex??Math.floor(today()/7),detail={command:window.HonVietWeeklyMilestoneV1.create({commandId:'weekly:'+weekIndex+':'+points,weekIndex,points}),context:{weekIndex,currentPoints:P.weekly?.points||0,claimed:P.weekly?.claimed||[],milestones:WEEKLY_MILESTONES}};window.dispatchEvent(new CustomEvent('honviet:weekly-milestone-request',{detail}));if(!detail.result?.accepted){toast('⛔ Mốc tuần chưa sẵn sàng hoặc đã nhận');return;}}if(claimWeeklyMilestone(+btn.dataset.p)){";
  if(!html.includes(marker))throw new Error('Weekly Milestone Adapter: weekm hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Weekly Milestone Adapter v1: weekly milestone validates points/claimed before legacy reward grant');
