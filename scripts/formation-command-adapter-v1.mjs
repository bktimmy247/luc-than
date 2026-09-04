import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','formation-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-formation-command-v1">
(()=>{
  if(window.HonVietFormationCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'SaveFormation',commandId:input.commandId,formation:input.formation});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='SaveFormation')return {accepted:false,reason:'invalid-schema',key};const rosterApi=window.HonVietRosterFormationV1,roster=rosterApi?.roster?.normalize?rosterApi.roster.normalize(context.roster||{}):context.roster||{},rawMembers=command.formation?.members||command.formation||[],rawHeroes=rawMembers.map(member=>member.heroId||member.id).filter(Boolean),rawSlots=rawMembers.map(member=>member.slot).filter(slot=>slot!=null);if(new Set(rawHeroes).size!==rawHeroes.length||new Set(rawSlots).size!==rawSlots.length||rawSlots.some(slot=>!Number.isInteger(slot)||slot<0||slot>5))return {accepted:false,reason:'formation-invalid'};const formation=rosterApi?.formation?.normalize?rosterApi.formation.normalize(command.formation?.members||command.formation||[],roster):command.formation;if(!formation||formation.members?.length!==6)return {accepted:false,reason:'formation-incomplete',size:formation?.members?.length||0,key};const validation=rosterApi?.formation?.validate?rosterApi.formation.validate(formation,roster):{valid:true,issues:[]};if(!validation.valid)return {accepted:false,reason:'formation-invalid',issues:validation.issues,key};seen.add(key);return {accepted:true,key,formation,event:{schema:'hon-viet-formation-command-event/v1',type:'FormationSaved',commandId:command.commandId,formation}};};
  window.HonVietFormationCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener(contract.uiEventName,event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-save-formation-command')){
  const marker="document.getElementById('teamSave').addEventListener('click',()=>{ const normalized=normalizeSquad(teamPicks,P,false);";
  const replacement="document.getElementById('teamSave').addEventListener('click',()=>{ /* data-hv-save-formation-command */ const commandApi=window.HonVietFormationCommandV1; if(commandApi){const detail={command:commandApi.create({commandId:'save-formation:'+Date.now(),formation:teamPicks}),context:{roster:P.heroes}};window.dispatchEvent(new CustomEvent(commandApi.contract.uiEventName,{detail}));if(!detail.result?.accepted){toast('⛔ Đội hình chưa hợp lệ');return;}} const normalized=normalizeSquad(teamPicks,P,false);";
  if(!html.includes(marker))throw new Error('Formation Command Adapter: teamSave hook not found');
  html=html.replace(marker,replacement);
}
if(!html.includes('id="hv-formation-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Formation Command Adapter v1: teamSave validates SaveFormation before legacy persistence');
