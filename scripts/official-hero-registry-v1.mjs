import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {OFFICIAL_HEROES,OFFICIAL_HERO_IDS} from '../src/domain/hero/official-roster.mjs';
import {extractCatalogFromRuntimeSource} from '../src/domain/catalog/extract-catalog.mjs';

const marker='/* HV_OFFICIAL_HERO_REGISTRY_V1 */';
export function patchOfficialHeroRegistry(input) {
  if(input.includes(marker)) { validateRegisteredHeroes(input); return input; }
  const patterns=[
    /const OFFICIAL_ROSTER_12_IDS=Object\.freeze\((\[[^\]\n]+\])\);/g,
    /const officialRoster12=(\[[^\]\n]+\]);/g,
    /(\[[^\]\n]+\])\.forEach\(id=>\{ if\(heroes\[id\]\) heroes\[id\]\.owned=true; \}\);/g
  ];
  const matches=patterns.map(pattern=>[...input.matchAll(pattern)]);
  if(matches.some(rows=>rows.length!==1))throw Error('Official roster owner missing or ambiguous');
  const lists=matches.map(rows=>JSON.parse(rows[0][1]));
  if(lists.some(list=>JSON.stringify(list)!==JSON.stringify(lists[0])) ||
    lists[0].some((id,i)=>OFFICIAL_HERO_IDS[i]!==id))throw Error('Official roster owners diverged');
  if(input.split('const DATA={').length!==2)throw Error('Official roster DATA anchor changed');
  let html=input.replace('const DATA={',marker+'\nconst OFFICIAL_HERO_IDS=Object.freeze('+JSON.stringify(OFFICIAL_HERO_IDS)+');\nconst DATA={');
  for(let i=0;i<patterns.length;i++)html=html.replace(patterns[i],whole=>
    i===0?'const OFFICIAL_ROSTER_12_IDS=OFFICIAL_HERO_IDS;':whole.replace(matches[i][0][1],'OFFICIAL_HERO_IDS'));
  validateRegisteredHeroes(html);
  return html;
}
function validateRegisteredHeroes(html) {
  const catalog=extractCatalogFromRuntimeSource(html);
  if(JSON.stringify(catalog.playableIds)!==JSON.stringify(OFFICIAL_HERO_IDS))throw Error('Official roster does not match registry');
  for(const {id,identity} of OFFICIAL_HEROES){
    if(!catalog.heroes[id])throw Error('Official hero data missing: '+id);
    if(!catalog.assetRefs.some(ref=>ref.heroId===id&&(identity==='role'||ref.kind!=='role-fallback')))throw Error('Official hero identity missing: '+id);
  }
  return catalog;
}
export function installOfficialHeroRegistry(root) {
  const path=join(root,'dist/index.html');
  const html=patchOfficialHeroRegistry(readFileSync(path,'utf8'));
  const catalog=validateRegisteredHeroes(html);
  for(const ref of catalog.assetRefs.filter(ref=>ref.required&&ref.kind!=='role-fallback')){
    if(!existsSync(join(root,'dist',ref.path)))throw Error('Official hero asset missing: '+ref.heroId+' '+ref.path);
  }
  writeFileSync(path,html);
}
