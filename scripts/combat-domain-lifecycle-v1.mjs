import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','combat-domain-lifecycle-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-combat-domain-lifecycle-v1">
(()=>{
  if(window.HonVietCombatLifecycleV1)return;
  const contract=Object.freeze(${payload});
  const events=[];
  const seen=new Set();
  const clone=value=>JSON.parse(JSON.stringify(value));
  function record(detail={}){
    const battleId=String(detail.battleId||'unknown'),type=String(detail.type||'unknown'),sequence=String(detail.sequence??detail.action??detail.move??0),key=battleId+':'+type+':'+sequence;
    if(seen.has(key))return events.find(event=>event.key===key)||null;
    const event=Object.freeze({schema:'hon-viet-domain-lifecycle-event/v1',key,seq:events.length+1,...detail});
    seen.add(key);events.push(event);window.__HV_DOMAIN_LIFECYCLE=events.slice();return event;
  }
  function normalized(){const seenKeys=new Set();return events.map((event,index)=>{const copy=clone(event),battleId=String(copy.battleId||'unknown'),type=String(copy.type||'unknown'),sequence=String(copy.sequence??copy.action??copy.move??index);return {...copy,battleId,type,sequence,key:copy.key||battleId+':'+type+':'+sequence,_index:index};}).filter(event=>{if(seenKeys.has(event.key))return false;seenKeys.add(event.key);return true;}).sort((a,b)=>Number(a.seq??a._index)-Number(b.seq??b._index)||a._index-b._index).map(({_index,...event})=>event);}
  function report(){const timeline=normalized(),outcome=timeline.filter(event=>event.type==='outcome').slice(-1)[0]||null;return {schema:'hon-viet-battle-report/v1',battleId:timeline.find(event=>event.battleId)?.battleId||'unknown',session:timeline.find(event=>event.type==='session_start')||null,summary:{rounds:timeline.filter(event=>event.type==='round_start').length,moves:timeline.filter(event=>event.type==='move_start').length,actions:timeline.filter(event=>event.type==='action_start').length,results:timeline.filter(event=>event.type==='action_result').length,outcome:outcome?.outcome||'ongoing'},actions:timeline.filter(event=>event.type==='action_start'),results:timeline.filter(event=>event.type==='action_result'),outcome,timeline};}
  function replay(){const eventsSnapshot=normalized();return {schema:'hon-viet-replay-profile/v1',battleId:eventsSnapshot.find(event=>event.battleId)?.battleId||'unknown',eventCount:eventsSnapshot.length,events:eventsSnapshot};}
  function session(){const timeline=normalized(),id=timeline.find(event=>event.battleId)?.battleId||'unknown',state={schema:'hon-viet-session-projection/v1',battleId:id,phase:'idle',round:0,move:0,action:0,activeActorId:null,activeActionKind:null,resultCount:0,outcome:null,violations:[],eventCount:timeline.length},allowed={session_start:['idle','result'],round_start:['session','round','move','action','result'],move_start:['round','result'],action_start:['move','result'],action_result:['action','result'],outcome:['round','move','action','result']};for(const event of timeline){if(event.battleId!==id){state.violations.push({code:'battle-mismatch',event});continue;}if(!allowed[event.type]){state.violations.push({code:'unknown-event',event});continue;}if(!allowed[event.type].includes(state.phase))state.violations.push({code:'invalid-transition',from:state.phase,eventType:event.type,seq:event.seq});if(event.type==='session_start'){state.phase='session';state.round=0;state.move=0;state.action=0;state.resultCount=0;state.outcome=null;state.activeActorId=null;state.activeActionKind=null;}else if(event.type==='round_start'){state.phase='round';state.round=Number(event.round)||state.round+1;state.move=0;state.activeActorId=null;state.activeActionKind=null;}else if(event.type==='move_start'){state.phase='move';state.move=Number(event.move)||state.move+1;state.activeActorId=event.actorId||null;state.activeActionKind=null;}else if(event.type==='action_start'){state.phase='action';state.action=Number(event.action)||state.action+1;state.activeActorId=event.actorId||state.activeActorId;state.activeActionKind=event.actionKind||null;}else if(event.type==='action_result'){state.phase='result';state.resultCount+=1;}else if(event.type==='outcome'){state.phase='result';state.outcome=event.outcome||null;}}return state;}
  window.HonVietCombatLifecycleV1=Object.freeze({contract,record,snapshot:()=>events.slice(),report,replay,session});
  window.addEventListener('honviet:domain-lifecycle',event=>record(event.detail||{}));
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-domain-snapshot-read-model')){
  const resultMarker='    return Object.freeze({victory:Boolean(victory),winner:victory?TEAM_PLAYER:TEAM_ENEMY,round:state.round,actionCount:state.actionCount,grade,playerAlive,enemyAlive,intel,rewards,progression,player,enemy,capturedAt:Date.now()});';
  if(!html.includes(resultMarker))throw new Error('Combat Domain Lifecycle: result snapshot hook not found');
  const resultReplacement=resultMarker.replace('capturedAt:Date.now()','domainReport:window.HonVietCombatLifecycleV1?.report?.()||null,domainReplay:window.HonVietCombatLifecycleV1?.replay?.()||null,capturedAt:Date.now()');
  html=html.replace(resultMarker,resultReplacement+'\n    /* data-hv-domain-snapshot-read-model */');
}
const add=(marker,insertion,label)=>{
  if(html.includes(label))return;
  if(!html.includes(marker))throw new Error('Combat Domain Lifecycle: hook not found '+label);
  html=html.replace(marker,marker+'\n    /* '+label+' */\n'+insertion);
};
add('    state.battleId += 1;','    window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"session_start",battleId:state.battleId,mode,sequence:0}}));','data-hv-domain-session-start');
add('        addLog(`Bắt đầu lượt ${state.round}.`);','        /* data-hv-domain-round-start */\n        window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"round_start",battleId:state.battleId,round:state.round,sequence:state.round}}));','data-hv-domain-round-start');
add('    state.currentId = actor.id;\n    gainEnergy(actor, 6 + Math.min(4, Math.floor((Number(actor.speed)||70)/40)));','    /* data-hv-domain-move-start */\n    window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"move_start",battleId:state.battleId,round:state.round,move:state.actionCount+1,sequence:state.actionCount+1,actorId:actor.id}}));','data-hv-domain-move-start');
add('    state.actionCount += 1;','    /* data-hv-domain-action-start */\n    window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"action_start",battleId:state.battleId,round:state.round,move:state.actionCount,action:state.actionCount,sequence:state.actionCount,actorId:actor.id,actionKind:action,targetIds:target?[target.id]:[]}}));','data-hv-domain-action-start');
add('    resolveAction(actor, action, target);','    /* data-hv-domain-action-result */\n    if(window.HonVietCombatLifecycleV1){const domainDamage=Math.max(0,(Number(actionRec?.damage)||0)-actionTotalsBefore.damage),domainHealing=Math.max(0,(Number(actionRec?.healing)||0)-actionTotalsBefore.healing);window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"action_result",battleId:state.battleId,round:state.round,move:state.actionCount,action:state.actionCount,sequence:state.actionCount,actorId:actor.id,targetId:target?.id,resultType:domainDamage>0?"damage":domainHealing>0?"heal":"none",amount:domainDamage||domainHealing}}));}','data-hv-domain-action-result');
add('    state.mode = "result";','    /* data-hv-domain-outcome */\n    window.dispatchEvent(new CustomEvent("honviet:domain-lifecycle",{detail:{type:"outcome",battleId:state.battleId,round:state.round,action:state.actionCount,sequence:state.actionCount+1,outcome:winner===TEAM_PLAYER?"victory":"defeat",reason:objectiveReason||null}}));','data-hv-domain-outcome');
add('    state.resultSnapshot = buildResultSnapshot(victory);','    /* data-hv-domain-report-ready */\n    if(window.HonVietCombatLifecycleV1?.report&&state.__hvDomainReportReadyBattleId!==state.battleId){state.__hvDomainReportReadyBattleId=state.battleId;const snap=state.resultSnapshot;window.dispatchEvent(new CustomEvent("honviet:battle-report-ready",{detail:{battleId:state.battleId,outcome:victory?"victory":"defeat",report:snap.domainReport,replay:snap.domainReplay}}));}','data-hv-domain-report-ready');
if(!html.includes('id="hv-combat-domain-lifecycle-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat Domain Lifecycle v1: session/round/move/action/result/outcome event bridge added');
