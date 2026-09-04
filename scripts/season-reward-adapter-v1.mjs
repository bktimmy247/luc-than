import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','season-reward-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-season-reward-v1">
(()=>{
  if(window.HonVietSeasonRewardV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimSeasonMilestone',commandId:input.commandId,seasonIndex:Number(input.seasonIndex),lp:Number(input.lp)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimSeasonMilestone')return {accepted:false,reason:'invalid-schema',key};if(Number(command.seasonIndex)!==Number(context.seasonIndex))return {accepted:false,reason:'invalid-season',key};const reward=context.milestones?.[command.lp];if(!reward)return {accepted:false,reason:'unknown-milestone',key};if((context.claimed||[]).map(Number).includes(Number(command.lp)))return {accepted:false,reason:'milestone-already-claimed',key};if(Number(context.currentLp||0)<Number(command.lp))return {accepted:false,reason:'milestone-not-ready',key};seen.add(key);return {accepted:true,key,reward,event:{schema:'hon-viet-season-reward-event/v1',type:'SeasonMilestoneClaimed',commandId:command.commandId,seasonIndex:Number(command.seasonIndex),lp:Number(command.lp),reward}};};
  window.HonVietSeasonRewardV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:season-reward-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-season-reward-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-season-reward')){
  const marker="b.querySelectorAll('.smil').forEach(x=>x.addEventListener('click',()=>seasonClaimMilestone(+x.dataset.lp)));";
  const replacement="b.querySelectorAll('.smil').forEach(x=>x.addEventListener('click',()=>{ /* data-hv-season-reward */ if(window.HonVietSeasonRewardV1){const lp=+x.dataset.lp,seasonIndex=P.season?.index??0,detail={command:window.HonVietSeasonRewardV1.create({commandId:'season:'+seasonIndex+':'+lp,seasonIndex,lp}),context:{seasonIndex,currentLp:P.season?.lp||0,claimed:P.season?.claimed||[],milestones:{180:{gems:40,gold:800},400:{gems:60,gold:1200},700:{gems:80,gold:1800},1000:{gems:100,gold:2500},1400:{gems:160,gold:4000}}}};window.dispatchEvent(new CustomEvent('honviet:season-reward-request',{detail}));if(!detail.result?.accepted){toast('⛔ Mốc Mùa chưa sẵn sàng hoặc đã nhận');return;}}seasonClaimMilestone(+x.dataset.lp);renderArena();}));";
  if(!html.includes(marker))throw new Error('Season Reward Adapter: smil hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Season Reward Adapter v1: seasonClaimMilestone validates LP/season/claimed before legacy reward grant');
