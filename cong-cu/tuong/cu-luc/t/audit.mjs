import {createSplusCombat} from '/home/claude/luc-than/src/domain/combat/splus-mechanics.mjs';
import {readdirSync} from 'node:fs';
import {SPLUS_HEROES} from '/home/claude/luc-than/src/domain/hero/splus-catalog.mjs';
import {SPLUS_EXTRA_BY_ID} from '/home/claude/luc-than/src/domain/hero/splus-extras.mjs';
const ids=[...new Set([...SPLUS_HEROES.map(h=>h.id),...Object.keys(SPLUS_EXTRA_BY_ID)])];
const H=(sid,team,slot,x={})=>({id:team+':'+slot,sourceId:sid,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...x});
for(const id of ids){try{
 const e=createSplusCombat({units:[H('hero_splus_cu_luc',1,0),H('hero_splus_x',1,3),H(id,2,1),H('hero_splus_y',2,0),H('hero_splus_z',2,4)],rng:()=>.45});e.start();
 const c=e.addStatus('1:0','2:1',{type:'meHoac',turns:1,polarity:'debuff'});if(!c){console.log(id,'không dính');continue;}
 const a=e.chooseAction('2:1'),r=e.act('2:1',a);
 const d=e.events.filter(x=>x.type==='damage'&&x.sourceId==='2:1');
 const foe=d.filter(x=>x.targetId[0]==='1').length,mate=[...new Set(d.filter(x=>x.targetId[0]==='2').map(x=>x.targetId))];
 if(a!=='basic'||!r.ok||foe||mate.length!==1||e.unit('2:1').statuses.some(s=>s.type==='meHoac'))console.log(id,a,r.ok,r.reason||'','địch',foe,'đồng đội',mate);
}catch(err){console.log(id,'LỖI',err.message);}}
console.log('đã thử',ids.length);
