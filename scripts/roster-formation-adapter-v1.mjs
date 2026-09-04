import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const rosterContract=JSON.parse(readFileSync(join(root,'content','roster-state-v1.json'),'utf8'));
const formationContract=JSON.parse(readFileSync(join(root,'content','formation-v1.json'),'utf8'));
const payload=JSON.stringify({roster:rosterContract,formation:formationContract}).replace(/</g,'\\u003c');
const runtime=`<script id="hv-roster-formation-v1">
(()=>{
  if(window.HonVietRosterFormationV1)return;
  const contracts=Object.freeze(${payload});
  const clone=value=>JSON.parse(JSON.stringify(value));
  const normalizeRoster=roster=>{const heroes={},source=roster?.heroes&&typeof roster.heroes==='object'?roster.heroes:roster;for(const [id,entry] of Object.entries(source||{})){heroes[String(id)]={...clone(entry||{}),heroId:String(entry?.heroId||id),owned:Boolean(entry?.owned),level:Math.max(1,Math.min(30,Number(entry?.level)||1)),stars:Math.max(1,Math.min(6,Number(entry?.stars)||1))};}return {schema:'hon-viet-roster-state/v1',heroes};};
  const owned=roster=>Object.values(normalizeRoster(roster).heroes).filter(hero=>hero.owned).map(hero=>hero.heroId);
  const normalizeFormation=(squad=[],roster=null)=>{const normalized=normalizeRoster(roster||{}),usedHeroes=new Set(),usedSlots=new Set(),members=[];for(const raw of squad||[]){const heroId=String(raw?.heroId||raw?.id||'');if(!heroId||usedHeroes.has(heroId)||(roster&&!normalized.heroes[heroId]?.owned))continue;const preferred=Number.isInteger(raw?.slot)?[raw.slot]:(raw?.row==='back'?[3,4,5]:[0,1,2]),slot=preferred.find(x=>x>=0&&x<6&&!usedSlots.has(x));if(slot==null)continue;usedHeroes.add(heroId);usedSlots.add(slot);members.push({heroId,slot,row:slot<3?'front':'back'});}return {schema:'hon-viet-formation/v1',team:'ally',members:members.sort((a,b)=>a.slot-b.slot)};};
  const validateFormation=(formation,roster=null)=>{const members=formation?.members||[],issues=[];if(members.length>6)issues.push('over-cap');if(new Set(members.map(member=>member.heroId)).size!==members.length)issues.push('duplicate-hero');if(new Set(members.map(member=>member.slot)).size!==members.length)issues.push('duplicate-slot');if(members.some(member=>!Number.isInteger(member.slot)||member.slot<0||member.slot>5))issues.push('invalid-slot');if(roster){const normalized=normalizeRoster(roster);if(members.some(member=>!normalized.heroes[member.heroId]?.owned))issues.push('hero-not-owned');}return {valid:issues.length===0,issues};};
  window.HonVietRosterFormationV1=Object.freeze({contracts,roster:Object.freeze({contract:contracts.roster,normalize:normalizeRoster,owned}),formation:Object.freeze({contract:contracts.formation,normalize:normalizeFormation,validate:validateFormation})});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-roster-formation-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Roster + Formation Adapter v1: normalized roster and six-slot formation APIs exposed');
