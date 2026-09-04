import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','activity-milestone-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-activity-milestone-v1">
(()=>{
  if(window.HonVietActivityMilestoneV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimActivityMilestone',commandId:input.commandId,points:Number(input.points)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimActivityMilestone')return {accepted:false,reason:'invalid-schema',key};const milestone=(context.milestones||[]).find(entry=>Number(entry.p)===Number(command.points));if(!milestone)return {accepted:false,reason:'unknown-milestone',key};if((context.claimed||[]).map(Number).includes(Number(command.points)))return {accepted:false,reason:'milestone-already-claimed',key};if(Number(context.currentPoints||0)<Number(milestone.p))return {accepted:false,reason:'milestone-not-ready',key};seen.add(key);return {accepted:true,key,reward:milestone.reward||{},event:{schema:'hon-viet-activity-milestone-command-event/v1',type:'ActivityMilestoneClaimed',commandId:command.commandId,points:Number(milestone.p),reward:milestone.reward||{}}};};
  window.HonVietActivityMilestoneV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:activity-milestone-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-activity-milestone-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-activity-milestone')){
  const marker="b.querySelectorAll('.actm').forEach(btn=>btn.addEventListener('click',()=>{ if(claimActMilestone(+btn.dataset.p)){";
  const replacement="b.querySelectorAll('.actm').forEach(btn=>btn.addEventListener('click',()=>{ /* data-hv-activity-milestone */ if(window.HonVietActivityMilestoneV1){const points=+btn.dataset.p,detail={command:window.HonVietActivityMilestoneV1.create({commandId:'activity:'+today()+':'+points,points}),context:{currentPoints:P.daily.activityPoints||0,claimed:P.daily.actClaimed||[],milestones:d.actMilestones}};window.dispatchEvent(new CustomEvent('honviet:activity-milestone-request',{detail}));if(!detail.result?.accepted){toast('⛔ Mốc hoạt động chưa sẵn sàng hoặc đã nhận');return;}} if(claimActMilestone(+btn.dataset.p)){";
  if(!html.includes(marker))throw new Error('Activity Milestone Adapter: actm hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Activity Milestone Adapter v1: ClaimActivityMilestone validates daily points before legacy reward grant');
