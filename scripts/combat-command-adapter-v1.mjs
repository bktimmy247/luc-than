import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','combat-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-combat-command-v1">
(()=>{
  if(window.HonVietCombatCommandV1)return;
  const contract=Object.freeze(${payload});
  const seen=new Set();
  const reject=(reason,detail={})=>({accepted:false,reason,...detail});
  function create(input={}){return {schema:'hon-viet-combat-command/v1',type:'UseCombatAction',commandId:input.commandId,battleId:input.battleId,actorId:input.actorId,action:input.action||'basic',targetId:input.targetId};}
  function validate(command,context={}){
    if(command?.schema!==contract.schema||!['UseCombatAction','SelectCombatTarget'].includes(command?.type))return reject('invalid-schema');
    if(!['basic','ultimate'].includes(command.action))return reject('unsupported-action',{action:command.action});
    if(command.type==='SelectCombatTarget'&&context.phase!=='move')return reject('invalid-phase',{phase:context.phase});
    if(command.type==='UseCombatAction'&&!['move','action'].includes(context.phase))return reject('invalid-phase',{phase:context.phase});
    if(!command.actorId||command.actorId!==context.currentActorId)return reject('unknown-actor');
    const actor=(context.fighters||[]).find(f=>f.id===command.actorId),target=(context.fighters||[]).find(f=>f.id===command.targetId);
    if(!actor||Number(actor.hp??0)<=0||actor.dead)return reject('unknown-actor');
    if(!target||Number(target.hp??0)<=0||target.dead||target.team===actor.team||!(context.legalTargetIds||[]).includes(target.id))return reject('invalid-target');
    if(context.targetTeam&&target.team!==context.targetTeam)return reject('invalid-target');
    if(typeof context.canUseAction==='function'&&!context.canUseAction(actor,command.action))return reject('action-unavailable');
    return {accepted:true,actor,target};
  }
  function dispatch(command,context={}){
    const key=String(command?.battleId||'unknown')+':'+String(command?.commandId||'unknown');
    if(seen.has(key))return reject('duplicate-command',{key});
    const checked=validate(command,context);if(!checked.accepted)return {...checked,key};seen.add(key);
    return {accepted:true,key,event:{schema:'hon-viet-combat-command-event/v1',type:'UseCombatActionAccepted',commandId:command.commandId,battleId:command.battleId,actorId:command.actorId,targetId:command.targetId,action:command.action}};
  }
  function dispatchManualAction(detail={}){const input=detail.command||{},command=create({...input,action:input.action||'basic'}),result=dispatch(command,detail.context||{});detail.command=command;detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));return result;}
  function dispatchTargetSelection(detail={}){const input=detail.command||{},command={schema:contract.schema,type:'SelectCombatTarget',commandId:input.commandId,battleId:input.battleId,actorId:input.actorId,action:input.action||'basic',targetId:input.targetId},result=dispatch(command,detail.context||{});detail.command=command;detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.targetAcceptedEvent,{detail:result.event}));return result;}
  window.HonVietCombatCommandV1=Object.freeze({contract,create,validate,dispatch,dispatchManualAction,dispatchManualBasic:dispatchManualAction,dispatchTargetSelection});
  window.addEventListener('honviet:use-combat-action',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
  window.addEventListener(contract.manualUiEventName,event=>dispatchManualBasic(event.detail||{}));
  window.addEventListener(contract.targetUiEventName,event=>dispatchTargetSelection(event.detail||{}));
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-command-manual-action')){
  const marker='    updateTargetReadout(target);\n    void performAction(actor, state.selectedAction, target);';
  const manualHook='    updateTargetReadout(target);\n    /* data-hv-command-manual-action */\n    if((state.selectedAction==="basic"||state.selectedAction==="ultimate")&&window.HonVietCombatCommandV1){const targetDetail={command:{commandId:"target:"+state.selectedAction+":"+state.battleId+":"+(state.actionCount+1)+":"+actor.id+":"+target.id,battleId:state.battleId,actorId:actor.id,targetId:target.id,action:state.selectedAction},context:{phase:"move",currentActorId:actor.id,fighters:units,legalTargetIds:targetIds,targetTeam}};window.dispatchEvent(new CustomEvent("honviet:target-selection-request",{detail:targetDetail}));if(!targetDetail.result?.accepted){setStatus("Mục tiêu chưa hợp lệ");return;}const manualDetail={command:{commandId:"manual-action:"+state.selectedAction+":"+state.battleId+":"+(state.actionCount+1)+":"+actor.id+":"+target.id,battleId:state.battleId,actorId:actor.id,targetId:target.id,action:state.selectedAction},context:{phase:"move",currentActorId:actor.id,fighters:units,legalTargetIds:targetIds,targetTeam,canUseAction:(unit,kind)=>Core.canUseAction(unit,kind)}};window.dispatchEvent(new CustomEvent("honviet:manual-action-request",{detail:manualDetail}));if(!manualDetail.result?.accepted){setStatus("Lệnh đánh thường chưa hợp lệ");return;}}\n    void performAction(actor, state.selectedAction, target);';
  if(!html.includes(marker))throw new Error('Combat Command Adapter: manual target hook not found');
  html=html.replace(marker,manualHook);
}
if(!html.includes('id="hv-combat-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat Command Adapter v1: UseCombatAction validation/event bridge added without replacing legacy executor');
