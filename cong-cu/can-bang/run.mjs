// node run.mjs <worker> <workers> <pairs> <out.jsonl> [level] [stars] — random 6v6, each pairing played from both sides.
import {loadHost,loadBattle} from './engine.mjs';import {appendFileSync} from 'node:fs';
const [w,W,N,out,level='20',stars='3']=process.argv.slice(2);
const {HERO_TIERS}=await import(process.env.SIM_REPO+'/src/domain/hero/hero-tiers.mjs');
const patches=process.env.SIM_PATCH?await import(new URL(process.env.SIM_PATCH,'file://'+process.cwd()+'/').href):{};
const H=loadHost(patches.host,patches.stats);const ids=Object.keys(HERO_TIERS);
const arch=JSON.parse(H.eval('JSON.stringify(Object.fromEntries(Object.keys(DATA.heroes).map(k=>[k,DATA.heroes[k].archetype])))'));
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const FRONT={guardian:0,duelist:1,striker:2,assassin:3,support:5,ranger:6,marksman:7,mystic:6,healer:7};
// front line = the three sturdiest roles in the team; order inside each row is random, as players place them
function place(team,r){const s=team.map(id=>({id,k:(FRONT[arch[id]]??4)+r()*2.5})).sort((a,b)=>a.k-b.k).map(x=>x.id);const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};return[...sh(s.slice(0,3)),...sh(s.slice(3))].map((id,slot)=>({id,slot}));}
let deck=[];const FOCUS=process.env.SIM_FOCUS;const deal=(r)=>{const t=FOCUS?[FOCUS]:[];while(t.length<12){if(!deck.length){deck=ids.slice();for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}}const i=deck.findIndex(x=>!t.includes(x));if(i<0){deck=[];continue;}t.push(deck.splice(i,1)[0]);}return t;};
const JIT=+(process.env.SIM_JIT||0);const JR=rng(77+ +w*104729);
let B=null;const R=rng(1000+ +w*7919);
for(let n=0;n<+N;n++){const t=deal(R),a=place(t.slice(0,6),R),b=place(t.slice(6),R);const seed=+w*1e6+n+1;
  for(const swap of process.env.SIM_SWAP?[0,1]:[n%2]){const teams=swap?{player:b,enemy:a}:{player:a,enemy:b};const heroes=H.heroes(teams,+level,+stars);const mul={};if(JIT)for(const h of heroes)mul[h.sourceId]=['hp','atk','def'].map(k=>{const m=Math.exp((JR()*2-1)*JIT);h[k]=Math.round(h[k]*m);return +m.toFixed(4);});
    if(B&&++B.used>120)B=null;if(!B)B=loadBattle({heroes,patch:patches.battle});B.used=B.used||0;
    try{const r=await B.fight(heroes,seed);const key=x=>teams[x.team][x.slot].id;
      appendFileSync(out,JSON.stringify({n:seed,swap,win:r.winner,why:r.reason,round:r.round,u:r.units.map(u=>[key(u),u.team[0],u.slot,u.hp,u.maxHp,u.damage|0,u.healing|0,u.damageTaken|0,u.controls|0,u.kills|0,u.actions|0,u.ultimates|0,u.deathAction??-1]),...(JIT?{mul}:{})})+'\n');}
    catch(e){appendFileSync(out+'.err',seed+' '+e.message.slice(0,300)+'\n');B=null;}}}
process.exit(0);
