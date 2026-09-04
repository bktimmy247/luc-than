import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','combat-event-catalog-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-combat-event-catalog-v1">
(()=>{
  if(window.HonVietCombatEventCatalogV1)return;
  const contract=Object.freeze(${payload}),types=new Set(contract.types),clone=value=>JSON.parse(JSON.stringify(value));
  const normalize=(event,index=0)=>{if(!event?.battleId||!types.has(event.type))return null;return {schema:contract.eventSchema,index,battleId:String(event.battleId),type:event.type,round:Number(event.round)||0,action:Number(event.action)||0,...clone(event)};};
  const build=events=>{const normalized=(events||[]).map(normalize).filter(Boolean),summary={damage:0,healing:0,statuses:0,deaths:0,actions:0,outcomes:0};for(const event of normalized){if(event.type==='damage')summary.damage+=Number(event.amount)||0;if(event.type==='heal')summary.healing+=Number(event.amount)||0;if(event.type==='status')summary.statuses++;if(event.type==='death')summary.deaths++;if(event.type==='action'||event.type==='action_start')summary.actions++;if(event.type==='outcome')summary.outcomes++;}return {schema:contract.schema,eventCount:normalized.length,summary,events:normalized};};
  window.HonVietCombatEventCatalogV1=Object.freeze({contract,normalize,build});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-combat-event-catalog-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat Event Catalog Adapter v1: typed multi-hit/status event catalog exposed read-only');
