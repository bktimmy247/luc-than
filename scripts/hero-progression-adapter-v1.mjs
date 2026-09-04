import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','hero-progression-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-hero-progression-v1">
(()=>{
  if(window.HonVietHeroProgressionV1)return;
  const contract=Object.freeze(${payload});
  const caps=Object.freeze({...contract.caps}),awakenCosts=Object.freeze([...contract.costs.awaken]);
  const normalize=state=>({schema:'hon-viet-hero-progression/v1',heroId:state?.heroId||null,level:Math.max(1,Math.min(caps.level,Number(state?.level)||1)),stars:Math.max(1,Math.min(caps.stars,Number(state?.stars)||1)),awakening:Math.max(0,Math.min(caps.awakening,Number(state?.awakening??state?.awaken??0)||0))});
  const fail=(state,reason,extra={})=>({ok:false,reason,state:normalize(state),...extra});
  const levelUp=(state,{gold=0}={})=>{const next=normalize(state);if(next.level>=caps.level)return fail(next,'level-cap',{cost:0});const cost=60*next.level;if(Number(gold)<cost)return fail(next,'insufficient-gold',{cost,required:cost});return {ok:true,operation:'levelUp',cost,resource:'gold',state:{...next,level:next.level+1}};};
  const starUp=(state,{shards=0}={})=>{const next=normalize(state);if(next.stars>=caps.stars)return fail(next,'star-cap',{cost:0});const cost=20*next.stars;if(Number(shards)<cost)return fail(next,'insufficient-shards',{cost,required:cost});return {ok:true,operation:'starUp',cost,resource:'shards',state:{...next,stars:next.stars+1}};};
  const awaken=(state,{dreamEssence=0}={})=>{const next=normalize(state);if(next.awakening>=caps.awakening)return fail(next,'awakening-cap',{cost:0});if(next.level<caps.level||next.stars<caps.stars)return fail(next,'awakening-gate',{required:{level:caps.level,stars:caps.stars}});const cost=awakenCosts[next.awakening];if(Number(dreamEssence)<cost)return fail(next,'insufficient-dream-essence',{cost,required:cost});return {ok:true,operation:'awaken',cost,resource:'dreamEssence',state:{...next,awakening:next.awakening+1}};};
  const summary=state=>{const next=normalize(state);return {...next,caps,nextLevelCost:next.level<caps.level?60*next.level:0,nextStarCost:next.stars<caps.stars?20*next.stars:0,nextAwakenCost:next.awakening<caps.awakening&&next.level>=caps.level&&next.stars>=caps.stars?awakenCosts[next.awakening]:0};};
  window.HonVietHeroProgressionV1=Object.freeze({schema:'hon-viet-hero-progression/v1',contract,normalize,levelUp,starUp,awaken,summary});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-hero-progression-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Hero Progression Adapter v1: level/star/awaken read-only API exposed without replacing legacy handlers');
