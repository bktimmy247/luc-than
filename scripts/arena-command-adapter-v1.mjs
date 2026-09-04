import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','arena-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-arena-command-v1">
(()=>{
  if(window.HonVietArenaCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ArenaMatch',commandId:input.commandId,mode:input.mode||'arena',opponentId:input.opponentId,staminaCost:Number(input.staminaCost||0),team:input.team||[]});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ArenaMatch')return {accepted:false,reason:'invalid-schema',key};if(!['arena','season'].includes(command.mode))return {accepted:false,reason:'invalid-mode',key};if(!command.opponentId)return {accepted:false,reason:'missing-opponent',key};const ids=(command.team||[]).map(member=>typeof member==='string'?member:member?.id||member?.heroId).filter(Boolean);if(ids.length!==6||new Set(ids).size!==ids.length||ids.some(id=>!(context.ownedHeroIds||[]).includes(id)))return {accepted:false,reason:'invalid-team',key};const cost=Math.max(0,Number(command.staminaCost)||0);if(Number(context.stamina||0)<cost)return {accepted:false,reason:'insufficient-stamina',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-arena-command-event/v1',type:'ArenaMatchAccepted',commandId:command.commandId,mode:command.mode,opponentId:String(command.opponentId),team:ids,staminaCost:cost}};};
  window.HonVietArenaCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:arena-match-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-arena-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-arena-command')){
  const marker='function startArena(i){ const r=(P.arena.rivals||[])[i]; if(!r) return;';
  const replacement='function startArena(i){ const r=(P.arena.rivals||[])[i]; if(!r) return; /* data-hv-arena-command */ if(window.HonVietArenaCommandV1){const detail={command:window.HonVietArenaCommandV1.create({commandId:\'arena:\'+today()+\':\'+(r.user||r.name)+\':\'+i,mode:\'arena\',opponentId:r.user||r.name,staminaCost:ARENA.cost,team:P.squad}),context:{stamina:P.stamina,ownedHeroIds:Object.keys(P.heroes||{}).filter(id=>P.heroes[id]?.owned)}};window.dispatchEvent(new CustomEvent(\'honviet:arena-match-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Đội hình hoặc Độ Tỉnh Táo chưa đủ để vào Arena\');return;}}';
  if(!html.includes(marker))throw new Error('Arena Command Adapter: startArena hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Arena Command Adapter v1: startArena validates opponent/team/stamina before legacy match start');
