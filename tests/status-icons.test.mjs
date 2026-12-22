// Every effect the game can put on a fighter must have its own readable icon (owner 22/12/2026: "bổ sung các icon hiệu
// ứng cho đầy đủ"). A new effect without a picture fails here instead of shipping as an unnamed gem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { STATUS_ICON_ATLAS as ATLAS, combatStatusIconType, combatStatusLane, drawCombatStatusLane } from '../src/render/combat-status-presentation.mjs';
import { STATUSES } from '../src/domain/combat/authored-effects.mjs';
import { AUTHORED_EFFECTS } from '../src/domain/combat/authored-effects-registry.mjs';
import { SPLUS_STATUS_LABELS } from '../src/domain/hero/splus-status.mjs';
import { syncStatusIcons } from '../scripts/ui/sync-status-icons.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const engine=read('src/domain/combat/splus-mechanics.mjs'),core=read('src/domain/combat/hon-viet-core.mjs'),battle=read('battle.html');
const ids=Object.values(ATLAS.families).flat();

/** Arguments of every `name(...)` call, split at the top level. */
function calls(source,name){
 const found=[],pattern=new RegExp('(?<![\\w.])(?:\\w+\\.)?'+name+'\\(','g');
 for(let m;(m=pattern.exec(source));){
  const args=[];let depth=0,quote='',start=pattern.lastIndex,i=start;
  for(;i<source.length&&i<start+4000;i++){
   const c=source[i];
   if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}
   if(c==="'"||c==='"'||c==='`'){quote=c;continue;}
   if('([{'.includes(c))depth++;
   else if(')]}'.includes(c)){if(depth===0)break;depth--;}
   else if(c===','&&depth===0){args.push(source.slice(start,i));start=i+1;}
  }
  args.push(source.slice(start,i));found.push(args.map(a=>a.trim()));
 }
 return found;
}
const literals=text=>[...String(text||'').matchAll(/'([A-Za-z]\w*)'|"([A-Za-z]\w*)"/g)].map(m=>m[1]||m[2]);
const typeField=text=>{const m=/(?:^|[{,\s])type:\s*([^,}]+)/.exec(text||'');return m?literals(m[1]):[];};
export function effectTypes(){
 const types=new Set(),add=list=>list.forEach(type=>types.add(type));
 for(const name of ['buff','mark'])for(const args of calls(engine,name))add(literals(args[2]));
 for(const args of calls(engine,'B'))add(literals(args[1]));
 for(const args of calls(engine,'addStatus'))add(typeField(args[2]));
 const shield=/const type=extra\.explodes[^;]+;/.exec(engine);assert.ok(shield,'shield layer types moved');add(literals(shield[0]));
 const hud=engine.slice(engine.indexOf('function hud(targetId)'),engine.indexOf('function skillHandlers('));
 for(const m of hud.matchAll(/type:([^,]*?),iconId/g))add(literals(m[1]));
 const authored=node=>{if(Array.isArray(node))node.forEach(authored);else if(node&&typeof node==='object'){if(node.do==='status')types.add(node.status);Object.values(node).forEach(authored);}};
 authored(AUTHORED_EFFECTS);
 for(const args of calls(battle,'addStatus'))add(typeField(args[1]));
 for(const source of [battle,core]){
  for(const m of source.matchAll(/statuses\.push\(\{\s*type:\s*(?:'|")(\w+)/g))types.add(m[1]);
  for(const m of source.matchAll(/grantStatus\([^,]+,\{type:'(\w+)'/g))types.add(m[1]);
  for(const m of source.matchAll(/follow:\{type:'(\w+)'/g))types.add(m[1]);
  for(const m of source.matchAll(/status\s*=\s*\{\s*type:\s*"(\w+)"/g))types.add(m[1]);
 }
 return types;
}

test('every effect the engine, the hero registry and the battle page can apply has its own icon',()=>{
 const types=effectTypes();
 // the scan itself must keep seeing each kind of source
 for(const type of ['stun','taunted','timeFreeze','counterCap2','fear','buffBan','shieldLayer','waterShield','hoAn','loDiemYeu','critDamage','disarm','nemVi','anhDan','anTran','atkUp','accuracyDown','marked','guard'])assert.ok(types.has(type),'scan lost '+type);
 const missing=[...types].filter(type=>{const icon=combatStatusIconType(type);return icon==='statusGeneric'||!ids.includes(icon);});
 assert.deepEqual(missing,[],'effects without an icon: add a picture in scripts/ui/build-status-icons.py');
});
test('effects a hero brief may declare, and every labelled effect, resolve to an icon too',()=>{
 for(const type of STATUSES)assert.ok(ids.includes(combatStatusIconType(type))&&combatStatusIconType(type)!=='statusGeneric',type);
 for(const type of Object.keys(SPLUS_STATUS_LABELS))assert.ok(ids.includes(combatStatusIconType(type)),type);
});
test('different effects in play do not share a picture; only declared synonyms do',()=>{
 const synonyms=[['atkUp','attackUp'],['atkDown','attackDown'],['defUp','armorUp'],['defDown','armorDown','armorBreak'],['speedUp','haste'],['speedDown','slow'],['blind','accuracyDown']];
 const byIcon=new Map();for(const type of effectTypes()){const icon=combatStatusIconType(type);byIcon.set(icon,[...(byIcon.get(icon)||[]),type]);}
 for(const [icon,types] of byIcon)if(types.length>1)assert.ok(synonyms.some(group=>types.every(type=>group.includes(type))),`${icon} is shared by ${types.join(', ')}`);
});
test('opposite effects differ by plate shape, not only by colour',()=>{
 const family=icon=>Object.keys(ATLAS.families).find(name=>ATLAS.families[name].includes(icon));
 for(const [up,down] of [['atkUp','atkDown'],['defUp','defDown'],['speedUp','speedDown'],['critUp','critDown'],['resistUp','resistDown'],['magicArmorUp','magicArmorDown'],['regen','healDown'],['rageUp','rageSlow']]){assert.equal(family(up),'buff');assert.equal(family(down),'debuff');}
 assert.equal(new Set(ids).size,ids.length);
});
test('the atlas file exists, holds every cell and battle.html carries the current owner',()=>{
 assert.ok(existsSync(new URL('../'+ATLAS.src,import.meta.url)));
 const b=readFileSync(new URL('../'+ATLAS.src,import.meta.url));assert.equal(b.toString('latin1',8,12),'WEBP');
 const at=b.indexOf('VP8X');assert.ok(at>0);const width=1+b.readUIntLE(at+12,3),height=1+b.readUIntLE(at+15,3);
 assert.equal(width,ATLAS.cell*ATLAS.cols);assert.ok(height>=Math.ceil(ids.length/ATLAS.cols)*ATLAS.cell);
 assert.equal(syncStatusIcons(battle),battle,'run node scripts/ui/sync-status-icons.mjs');
});
test('the lane keeps four icons, merges the same picture, keeps control visible and counts the rest',()=>{
 const lane=(...list)=>combatStatusLane(list,ATLAS);
 const merged=lane({type:'armorDown',stacks:1,maxStacks:3},{type:'armorBreak'},{type:'armorDown',stacks:3,maxStacks:3});
 assert.deepEqual(merged.shown.map(e=>[e.icon,e.stacks,e.counted]),[['defDown',3,true]]);assert.equal(merged.hidden,0);
 const many=lane({type:'speedDown'},{type:'armorDown'},{type:'burn'},{type:'poison'},{type:'bleed'},{type:'stun'},{type:'nemVi',stacks:2});
 assert.equal(many.shown.length,4);assert.equal(many.hidden,3);
 assert.deepEqual(many.shown.map(e=>e.icon),['speedDown','defDown','stun','nemVi']);
 assert.deepEqual(lane({type:'moiHoanToan'}).shown.map(e=>e.icon),['statusGeneric']);
 assert.deepEqual(lane(null,{},undefined).shown,[]);
});
test('the lane painter draws inside its own width and writes stack and overflow numbers',()=>{
 const draws=[],texts=[],context=new Proxy({measureText:t=>({width:t.length*6}),drawImage:(...a)=>draws.push(a),fillText:(t,x,y)=>texts.push([t,x,y])},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
 const image={complete:true,naturalWidth:864},lane=combatStatusLane([{type:'stun'},{type:'inkMark',stacks:2,maxStacks:3},{type:'burn'},{type:'poison'},{type:'bleed'}],ATLAS);
 drawCombatStatusLane(context,image,ATLAS,lane,{x:100,y:50,size:30,gap:31});
 assert.equal(draws.length,4);assert.ok(Math.min(...draws.map(d=>d[5]))>=100-62&&Math.max(...draws.map(d=>d[5]+d[7]))<=100+62);
 assert.deepEqual(texts.map(t=>t[0]).sort(),['+1','2']);
 draws.length=0;drawCombatStatusLane(context,{complete:false},ATLAS,lane,{x:100,y:50,size:30,gap:31});assert.equal(draws.length,0);
});
