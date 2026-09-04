import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','summon-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-summon-command-v1">
(()=>{
  if(window.HonVietSummonCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'SummonHero',commandId:input.commandId,count:Number(input.count||1),free:Boolean(input.free)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='SummonHero')return {accepted:false,reason:'invalid-schema',key};if(![1,10].includes(Number(command.count)))return {accepted:false,reason:'invalid-count',key};const cost=command.free?0:(Number(command.count)===10?720:80);if(Number(context.gems||0)<cost)return {accepted:false,reason:'insufficient-gems',required:cost,available:Number(context.gems||0),key};seen.add(key);return {accepted:true,key,cost,event:{schema:'hon-viet-summon-command-event/v1',type:'SummonHeroAccepted',commandId:command.commandId,count:Number(command.count),free:Boolean(command.free),cost}};};
  window.HonVietSummonCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:summon-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-summon-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-summon-command')){
  const marker='function doSummon(n,free){ const cost=free?0:(n===10?GACHA.cost10:GACHA.cost1);';
  const replacement='function doSummon(n,free){ const cost=free?0:(n===10?GACHA.cost10:GACHA.cost1); /* data-hv-summon-command */ if(window.HonVietSummonCommandV1){const detail={command:window.HonVietSummonCommandV1.create({commandId:\'summon:\'+today()+\':\'+(P.summonCount||0)+\':\'+n+\':\'+(free?\'free\':\'paid\'),count:n,free}),context:{gems:P.gems}};window.dispatchEvent(new CustomEvent(\'honviet:summon-command-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Không đủ Ngọc để gọi mộng\');return null;}}';
  if(!html.includes(marker))throw new Error('Summon Command Adapter: doSummon hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Summon Command Adapter v1: doSummon preflights count/free/gems before legacy pity/drop');
