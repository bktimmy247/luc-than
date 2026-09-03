import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const contract = JSON.parse(readFileSync(join(root, 'content', 'combat-domain-v1.json'), 'utf8'));
const payload = JSON.stringify(contract).replace(/</g, '\\u003c');

const runtime = `<script id="hv-combat-domain-v1">
(()=>{
  if(window.HonVietCombatDomainV1)return;
  const contract=Object.freeze(${payload});
  const clone=value=>JSON.parse(JSON.stringify(value));
  const alive=team=>(team||[]).filter(f=>Number(f?.hp??0)>0&&!f?.dead);
  const find=(session,id)=>[...(session.teams?.allies||[]),...(session.teams?.enemies||[])].find(f=>f.id===id)||null;
  function createBattleSession(input={}){return {schema:'hon-viet-battle-session/v1',battleId:String(input.battleId||'local-battle'),mode:input.mode||'campaign',maxRounds:Number(input.maxRounds||15),phase:'session',round:0,move:0,action:0,teams:{allies:clone(input.allies||[]),enemies:clone(input.enemies||[])},pending:null,results:[],outcome:null,replay:{schema:'hon-viet-replay/v1',events:[]},cooldowns:{}};}
  function beginRound(session,round=(session.round||0)+1){if(session.outcome)return session;if(round>session.maxRounds)return {...session,phase:'result',outcome:{type:'draw',reason:'round_limit'}};return {...session,phase:'round',round,move:0,pending:null};}
  function beginMove(session,actorId){if(!find(session,actorId))throw new Error('Unknown fighter: '+actorId);return {...session,phase:'move',move:(session.move||0)+1,pending:{actorId,actionId:null,kind:null,targetIds:[]}};}
  function record(session,event){const seq=session.replay.events.length+1;return {...session,replay:{...session.replay,events:[...session.replay.events,{seq,round:session.round,move:session.move,action:session.action,...clone(event)}]}};}
  function apply(session,results){const teams=clone(session.teams);for(const result of results||[]){const target=find({teams},result.targetId);if(!target)continue;if(result.type==='damage')target.hp=Math.max(0,Number(target.hp)-Math.max(0,Number(result.amount)||0));if(result.type==='heal')target.hp=Math.min(Number(target.hpMax??target.maxHp??target.hp),Number(target.hp)+Math.max(0,Number(result.amount)||0));if(result.type==='status')target.statuses=[...(target.statuses||[]).filter(s=>s.type!==result.status?.type),clone(result.status)];if(target.hp<=0)target.dead=true;}return teams;}
  function outcome(session){const a=alive(session.teams.allies).length,e=alive(session.teams.enemies).length;if(!e)return {...session,phase:'result',outcome:{type:'victory',reason:'enemies_defeated'}};if(!a)return {...session,phase:'result',outcome:{type:'defeat',reason:'allies_defeated'}};return session;}
  function useCombatAction(session,input={}){if(session.phase!=='move')throw new Error('UseCombatAction requires move phase');const next={...session,phase:'action',action:(session.action||0)+1,pending:{...session.pending,actionId:input.actionId||('action-'+(session.action+1)),kind:input.kind||'basic',skillId:input.skillId||null,targetIds:[...(input.targetIds||[])]}};const results=(input.results||[]).map((r,index)=>({schema:'hon-viet-combat-result/v1',index,actionId:next.pending.actionId,sourceId:r.sourceId||next.pending.actorId,...clone(r)}));return outcome(record({...next,phase:'result',pending:null,results:[...(next.results||[]),...results],teams:apply(next,results)},{type:'action',actionId:next.pending.actionId,actorId:next.pending.actorId,kind:next.pending.kind,results}));}
  function recordLegacyAction(input={}){let session=window.__HV_LEGACY_DOMAIN_SESSION;if(!session){session=createBattleSession({battleId:'legacy-adapter',allies:input.allies||[],enemies:input.enemies||[]});}if(session.phase==='session'||session.phase==='result')session=beginRound(session);session=beginMove(session,input.actorId);const next=useCombatAction(session,input);window.__HV_LEGACY_DOMAIN_SESSION=next;return next;}
  const api=Object.freeze({contract,createBattleSession,beginRound,beginMove,useCombatAction,recordLegacyAction});
  window.HonVietCombatDomainV1=api;
  window.addEventListener('honviet:legacy-action',event=>{try{event.detail.result=recordLegacyAction(event.detail||{});}catch(error){event.detail.error=error;}});
})();
</script>`;

const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-combat-domain-v1"')) html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat Domain Adapter v1: session/round/move/action/result boundary exposed without replacing legacy battle flow');
