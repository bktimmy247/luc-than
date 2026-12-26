import { combatStatusIconType } from '@REPO@/src/render/combat-status-presentation.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { createSplusMechanics } from '@REPO@/src/domain/combat/splus-mechanics.mjs';
import { createAuthoredEffects } from '@REPO@/src/domain/combat/authored-effects.mjs';
import { AUTHORED_EFFECTS } from '@REPO@/src/domain/combat/authored-effects-registry.mjs';
import { SPLUS_HEROES, SPLUS_EXTRA_HEROES, SPLUS_REVIEW_DEFAULTS } from '@REPO@/src/domain/hero/splus-catalog.mjs';
import { SPLUS_STATUS_LABELS, SPLUS_ICON_MANIFEST } from '@REPO@/src/domain/hero/splus-status.mjs';
import { splusProfilePayload } from '@REPO@/src/domain/hero/splus-profiles.mjs';

export function createSplusFixture(catalog, selectedId) {
  const selected=catalog.find(h=>h.id===selectedId)||catalog.find(h=>h.element===selectedId)||catalog[0];
  function team(element,side,chosen) {
    const list=catalog.filter((h,i)=>catalog.findIndex(x=>x.id===h.id)===i),own=list.filter(h=>h.element===element),pool=own.length>=6?own:[...own,...list.filter(h=>h.element!==element)],preferred=chosen||pool[0];
    const picked=[preferred,...pool.filter(h=>h!==preferred)].slice(0,6),used=new Set(),slots=new Map();
    const placement=[preferred,...picked.filter(h=>h!==preferred).sort((a,b)=>(a.role==='guardian'?0:a.recommendedSlots.some(s=>s<3)?1:2)-(b.role==='guardian'?0:b.recommendedSlots.some(s=>s<3)?1:2))];
    for(const h of placement){const slot=h.recommendedSlots.find(s=>!used.has(s))??[0,1,2,3,4,5].find(s=>!used.has(s));used.add(slot);slots.set(h.id,slot);}
    return picked.map((h,i)=>{
      const slot=slots.get(h.id);
      return {id:`${side}:${h.id}`,sourceId:h.id,name:h.name,team:side,slot,archetype:h.role,color:({metal:'#edc66d',soul:'#a8baff',water:'#71daf5',fire:'#ffa176',wood:'#96e1ac',dream:'#cdacff'})[h.element],hp:24000,atk:1700,def:400,speed:100-i,energy:35,accuracy:100,evasion:0,crit:10,critRes:0,critDamage:1.5,level:1,stars:1};
    });
  }
  const elements=['metal','soul','water','fire','wood','dream'],opponent=[1,2,3,4,5,6].map(i=>elements[(elements.indexOf(selected.element)+i)%6]).find(el=>catalog.some(h=>h.element===el));
  // Fixture-only stats; this config never grants ownership or emits campaign rewards.
  return {splusReview:true,referenceSimple:true,timingScale:0.35,combatSeed:'splus42-review-v1',playerTeamName:selected.elementName,enemyTeamName:catalog.find(h=>h.element===opponent).elementName,heroes:[...team(selected.element,'player',selected),...team(opponent,'enemy')]};
}


const json=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const payload=`(()=>{const catalog=${json([...SPLUS_HEROES,...SPLUS_EXTRA_HEROES])},defaults=${json(SPLUS_REVIEW_DEFAULTS)};globalThis.SPLUS42=Object.freeze({catalog,profiles:${json(splusProfilePayload())},icons:${json(SPLUS_ICON_MANIFEST)},labels:${json(SPLUS_STATUS_LABELS)},create:options=>(${createSplusMechanics.toString()})({...options,catalog,defaults,authoredEffects:options.authoredEffects||${json(AUTHORED_EFFECTS)},createAuthoredEffects:(${createAuthoredEffects.toString()})}),fixture:id=>(${createSplusFixture.toString()})(catalog,id)});})();`;
import {writeFileSync as W} from 'node:fs';W('/tmp/payload.js',payload);
