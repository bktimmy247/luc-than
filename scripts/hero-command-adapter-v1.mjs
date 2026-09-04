import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','hero-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-hero-command-v1">
(()=>{
  if(window.HonVietHeroCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const reject=(reason,detail={})=>({accepted:false,reason,...detail});
  const create=input=>({schema:contract.schema,type:'UpgradeHero',commandId:input.commandId,heroId:input.heroId,operation:input.operation||'levelUp'});
  function dispatch(command,context={}){
    const key=String(command?.heroId||'unknown')+':'+String(command?.operation||'unknown')+':'+String(command?.commandId||'unknown');
    if(seen.has(key))return reject('duplicate-command',{key});
    if(command?.schema!==contract.schema||command?.type!=='UpgradeHero')return reject('invalid-schema',{key});
    if(!contract.operations.includes(command.operation))return reject('unsupported-operation',{key,operation:command.operation});
    const hero=context.heroes?.[command.heroId];if(!hero)return reject('unknown-hero',{key});
    if(hero.owned===false)return reject('hero-not-owned',{key});
    const system=window.HonVietHeroProgressionV1,progression=context.progressions?.[command.heroId]||hero,resources=context.resources||{};
    const result=system?.[command.operation]?system[command.operation](progression,resources):null;
    if(!result)return reject('progression-system-unavailable',{key});
    if(!result.ok)return {...result,key,accepted:false};
    seen.add(key);return {accepted:true,key,result,event:{schema:'hon-viet-hero-command-event/v1',type:'UpgradeHeroAccepted',commandId:command.commandId,heroId:command.heroId,operation:command.operation}};
  }
  window.HonVietHeroCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener(contract.uiEventName,event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
const helper=`
  function dispatchHeroUpgradeCommand(id,operation){
    const api=window.HonVietHeroCommandV1;
    if(!api)return true;
    const hero=P.heroes[id],progression={heroId:id,level:heroLevel(id),stars:heroStars(id),awakening:awakeningRank(id)};
    const command=api.create({commandId:'upgrade:'+operation+':'+id+':'+heroLevel(id)+':'+heroStars(id)+':'+awakeningRank(id),heroId:id,operation});
    const detail={command,context:{heroes:{[id]:{owned:Boolean(hero?.owned),level:heroLevel(id),stars:heroStars(id),awakening:awakeningRank(id)}},progressions:{[id]:progression},resources:{gold:P.gold,shards:P.shards[id]||0,dreamEssence:econ().dreamEssence}}};
    window.dispatchEvent(new CustomEvent(api.contract.uiEventName,{detail}));
    if(!detail.result?.accepted){toast('⛔ '+(detail.result?.msg||detail.result?.reason||'Nâng cấp chưa hợp lệ'));return false;}
    return true;
  }
`;
if(!html.includes('function dispatchHeroUpgradeCommand(')){
  const marker='function renderHeroDetail(id){';
  if(!html.includes(marker))throw new Error('Hero Command Adapter: renderHeroDetail hook not found');
  html=html.replace(marker,helper+'\n'+marker);
}
const replacements=[
  ["const r=levelUpHero(id); if(r.ok)","if(!dispatchHeroUpgradeCommand(id,'levelUp'))return; const r=levelUpHero(id); if(r.ok)"],
  ["for(let i=0;i<5;i++){ const r=levelUpHero(id);", "for(let i=0;i<5;i++){ if(!dispatchHeroUpgradeCommand(id,'levelUp'))break; const r=levelUpHero(id);"],
  ["const r=starUpHero(id); if(r.ok)","if(!dispatchHeroUpgradeCommand(id,'starUp'))return; const r=starUpHero(id); if(r.ok)"],
  ["const r=awakenHero(id); toast", "if(!dispatchHeroUpgradeCommand(id,'awaken'))return; const r=awakenHero(id); toast"]
];
for(const [from,to] of replacements){if(!html.includes(from))throw new Error(`Hero Command Adapter: missing handler fragment ${from}`);html=html.replace(from,to);}
if(!html.includes('id="hv-hero-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Hero Command Adapter v1: progression buttons validate UpgradeHero before legacy handlers');
