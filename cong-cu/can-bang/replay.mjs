// replay the recorded battles that include <hero>, same teams and seeds, without the shield patch
import {loadHost,loadBattle} from './engine.mjs';import {readFileSync,appendFileSync,existsSync} from 'node:fs';
const [f,out,hero]=process.argv.slice(2);const H=loadHost();let B=null;
const patches=process.env.SIM_PATCH?await import(process.env.SIM_PATCH):{};
let k=0;for(const l of readFileSync(f,'utf8').trim().split('\n')){const r=JSON.parse(l);const inn=r.u.some(u=>hero.replace('!','').split(',').includes(u[0]));if(hero[0]==='!'?inn:!inn)continue;
  if(process.env.LIM&&++k>+process.env.LIM)break;
  const T=t=>r.u.filter(u=>u[1]===t).map(u=>({id:u[0],slot:u[2]})).sort((a,b)=>a.slot-b.slot),teams={player:T('p'),enemy:T('e')};const heroes=H.heroes(teams,20,3);
  if(B&&++B.used>120)B=null;if(!B){B=loadBattle({heroes,patch:patches.battle});B.used=0;}
  try{const x=await B.fight(heroes,r.n);appendFileSync(out,JSON.stringify({...r,win:x.winner,why:x.reason,round:x.round,u:x.units.map(u=>[teams[u.team][u.slot].id,u.team[0],u.slot,u.hp,u.maxHp,u.damage|0,u.healing|0,u.damageTaken|0,u.controls|0,u.kills|0,u.actions|0,u.ultimates|0,u.deathAction??-1])})+'\n');}catch(e){console.log(r.n,e.message.slice(0,200));B=null;}}
process.exit(0);
