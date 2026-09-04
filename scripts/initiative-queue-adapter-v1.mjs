import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','initiative-queue-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-initiative-queue-v1">
(()=>{
  if(window.HonVietInitiativeQueueV1)return;
  const contract=Object.freeze(${payload});
  let lastRuntimeSnapshot=null;
  const entry=f=>({id:String(f.id),team:f.team||null,slot:Number.isInteger(f.slot)?f.slot:99,speed:Number(f.speed??f.spd??0),alive:Number(f.hp??0)>0&&!f.dead});
  const sort=fs=>(fs||[]).map(entry).filter(f=>f.alive).sort((a,b)=>b.speed-a.speed||a.slot-b.slot||a.id.localeCompare(b.id));
  const create=input=>{const order=sort(input.fighters||[]);return {schema:contract.schema,battleId:input.battleId||null,round:Number(input.round)||1,cursor:0,cycle:0,order};};
  const peek=q=>q?.order?.[q.cursor]||null;
  const advance=q=>{if(!q?.order?.length)return q;const n=q.cursor+1,wrap=n>=q.order.length;return {...q,cursor:wrap?0:n,cycle:wrap?q.cycle+1:q.cycle};};
  const remove=(q,id)=>{if(!q)return q;const at=q.order.findIndex(f=>f.id===String(id));if(at<0)return q;const order=q.order.filter(f=>f.id!==String(id)),cursor=order.length?Math.max(0,Math.min(q.cursor-(at<q.cursor?1:0),order.length-1)):0;return {...q,order,cursor};};
  const refresh=(q,fighters)=>{const current=peek(q)?.id,order=sort(fighters),cursor=Math.max(0,order.findIndex(f=>f.id===current));return {...q,order,cursor:cursor<0?0:cursor};};
  const snapshot=q=>({schema:contract.schema,battleId:q?.battleId||null,round:q?.round||0,cursor:q?.cursor||0,cycle:q?.cycle||0,currentId:peek(q)?.id||null,order:(q?.order||[]).map(f=>({...f}))});
  window.HonVietInitiativeQueueV1=Object.freeze({contract,create,peek,advance,remove,refresh,snapshot,runtimeSnapshot:()=>lastRuntimeSnapshot});
  window.addEventListener(contract.runtimeEvent,event=>{lastRuntimeSnapshot=Object.freeze({...event.detail,order:(event.detail?.order||[]).map(item=>Object.freeze({...item}))});window.__HV_INITIATIVE_SNAPSHOT=lastRuntimeSnapshot;});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-initiative-runtime-snapshot')){
  const marker='    updateTurnOrder();\n    updateActorHud(actor);';
  const replacement='    updateTurnOrder();\n    /* data-hv-initiative-runtime-snapshot */\n    window.dispatchEvent(new CustomEvent("honviet:initiative-snapshot",{detail:{battleId:state.battleId,round:state.round,action:state.actionCount,currentId:state.currentId,order:[state.currentId,...state.queue].map(id=>{const unit=getUnit(id);return unit?{id:unit.id,team:unit.team,slot:unit.slot,speed:unit.speed,hp:unit.hp,dead:unit.hp<=0}:null;}).filter(Boolean)}}));\n    updateActorHud(actor);';
  if(!html.includes(marker))throw new Error('Initiative Queue Adapter: runtime advance hook not found');
  html=html.replace(marker,replacement);
}
if(!html.includes('id="hv-initiative-queue-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Initiative Queue Adapter v1: deterministic speed/slot/id queue snapshot exposed without replacing legacy scheduler');
