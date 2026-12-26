import {loadHost,loadBattle} from './engine.mjs';
const {HERO_TIERS}=await import('@REPO@/src/domain/hero/hero-tiers.mjs');const ids=Object.keys(HERO_TIERS);const H=loadHost();
const D=JSON.parse(H.eval('JSON.stringify(Object.fromEntries(Object.keys(DATA.heroes).map(k=>[k,{a:DATA.heroes[k].archetype,r:DATA.heroes[k].role,n:DATA.heroes[k].name}])))'));
let B=null;let bad=0;const rows=[];
for(let i=0;i<ids.length;i+=6){let g=ids.slice(i,i+6);const f=ids.filter(x=>!g.includes(x));while(g.length<6)g.push(f.pop());const e=f.slice(0,6);
 const hs=H.heroes({player:g.map((id,slot)=>({id,slot})),enemy:e.map((id,slot)=>({id,slot}))},20,3);
 if(!B)B=loadBattle({heroes:hs});await B.fight(hs,1+i,{skip:true}).catch(x=>console.log(x.message));
 const U=B.sim.units();g.forEach((id,s)=>{const h=hs.find(x=>x.team==='player'&&x.slot===s),u=U.find(x=>x.team==='player'&&x.slot===s)||U.find(x=>x.slot===s&&x.id===h.id);rows.push([id,D[id].a,h.archetype,h.weapon,u?.archetype,u?.roleClass,D[id].r,D[id].n]);});}
const seen=new Set();for(const r of rows){if(seen.has(r[0]))continue;seen.add(r[0]);if(r[1]!==r[2]||r[1]!==r[4])bad++;console.log((r[1]!==r[2]?'X ':'  ')+r.join(' | '));}
console.log('payload differs',[...rows].filter((r,i)=>rows.findIndex(x=>x[0]===r[0])===i&&r[1]!==r[2]).length,'any',bad,'of',seen.size);process.exit(0);
