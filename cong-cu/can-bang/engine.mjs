// Runs the game's REAL battle.html (all kits, both combat paths) headless in Node, on a virtual clock.
import {readFileSync} from 'node:fs';import vm from 'node:vm';import {makeContext,inlineScripts} from './dom.mjs';
const BUILD=process.env.SIM_BUILD||new URL('./build/',import.meta.url).pathname;
const once=(s,a,b)=>{if(s.split(a).length!==2)throw new Error('anchor x'+(s.split(a).length-1)+': '+a.slice(0,70));return s.replace(a,()=>b);};
// ---- host (index.html): real hero data, heroStats, makeCombatant, normalizeCombatant, stat scale
export function loadHost(patch=h=>h,stats=null){
  let html=patch(readFileSync(BUILD+'index.html','utf8'));
  html=once(html,'  function prepareTeam(combatants, team) {','  globalThis.__SIM_HOST={normalizeCombatant,withBattleStatScale};\n  function prepareTeam(combatants, team) {');
  const c=makeContext({url:'https://sim.local/index.html'});
  for(const x of inlineScripts(html)){try{vm.runInContext(x.code,c.context);}catch(e){}}
  if(stats)vm.runInContext('(s=>{for(const id in s)Object.assign(DATA.heroes[id].stats,s[id]);})('+JSON.stringify(stats)+')',c.context);
  const build=vm.runInContext(`(function(teamsJson,level,stars){
    const teams=JSON.parse(teamsJson);P.heroes=P.heroes||{};
    const out=[];
    for(const team of ['player','enemy'])for(const e of teams[team]){const id=e.id,h=DATA.heroes[id];
      P.heroes[id]={...(P.heroes[id]||{}),owned:true,level,stars};
      const s=heroStats(id);
      const def={id,sourceHeroId:id,name:h.name,col:h.col,stats:s,skill:h.skill,ultimate:h.ultimate,role:h.role,row:e.slot<3?'front':'back'};
      const c=makeCombatant(def,'ally',true);c.lv=level;c.stars=stars;
      out.push(__SIM_HOST.normalizeCombatant(c,team,e.slot));}
    return JSON.stringify(__SIM_HOST.withBattleStatScale(out));})`,c.context);
  return{heroes:(teams,level=1,stars=1)=>JSON.parse(build(JSON.stringify(teams),level,stars)),eval:s=>vm.runInContext(s,c.context)};
}
// ---- battle
class Clock{constructor(){this.t=0;this.calls=0;this.spins=0;this.h=[];this.n=0;this.dead=new Set();}
  add(f,ms,a){const e={at:Math.floor(this.t)+Math.max(1,Math.ceil(Number(ms)||0)),n:++this.n,f,a};let i=this.h.length;this.h.push(e);while(i>0){const p=(i-1)>>1;if(this.lt(this.h[i],this.h[p])){[this.h[i],this.h[p]]=[this.h[p],this.h[i]];i=p;}else break;}return e.n;}
  lt(a,b){return a.at<b.at||(a.at===b.at&&a.n<b.n);}
  pop(){const h=this.h,r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let a=2*i+1,b=a+1,m=i;if(a<h.length&&this.lt(h[a],h[m]))m=a;if(b<h.length&&this.lt(h[b],h[m]))m=b;if(m===i)break;[h[i],h[m]]=[h[m],h[i]];i=m;}}return r;}
  clear(id){if(id)this.dead.add(id);}}
let compiled=null;
function scripts(patch){
  let html=patch(readFileSync(BUILD+'battle.html','utf8'));
  html=once(html,'  const HERO_POOL = Array.isArray(EMBED_CONFIG.heroPool)',`  globalThis.__SIM={
    run(cfg,skip){EMBED_CONFIG.heroes=cfg.heroes;EMBED_CONFIG.combatSeed=cfg.seed;EMBED_CONFIG.battleId='sim-'+cfg.seed;
      HEROES=Core.dedupeTeamRoster(cfg.heroes.map(splusHeroConfig));state.mode='intro';__hvCombatRngSession3qAdapter=null;beginBattle();if(skip)__hvRequestBattleSkip();},
    state:()=>state,units:()=>units,engine:()=>splusEngine,HEROES:()=>HEROES};
  const HERO_POOL = Array.isArray(EMBED_CONFIG.heroPool)`);
  return inlineScripts(html).map((x,i)=>({id:x.id,script:new vm.Script(x.code,{filename:'battle-'+(x.id||i)})}));
}
export function loadBattle({heroes,patch=h=>h,full=false,verbose=false}){
  compiled=compiled||scripts(patch);
  const clock=new Clock();
  const cfg={embedded:true,autoStart:false,sessionId:'sim',battleId:'sim',referenceSimple:true,heroes,objective:{type:'challenge',maxRounds:15},timingScale:1};
  const c=makeContext({url:'https://sim.local/battle.html?embedded=1',config:cfg,now:()=>{if(++clock.calls>20000){clock.calls=0;const e=new Error('spin');console.log(e.stack.split('\n').slice(0,8).join('\n'));if(++clock.spins>2)process.exit(3);}return clock.t;},quiet:!verbose});
  c.HTMLImage.later=f=>clock.add(f,1,[]);const w=c.window;const errors=[];
  w.setTimeout=(f,ms,...a)=>typeof f==='function'?clock.add(f,ms,a):0;w.clearTimeout=id=>clock.clear(id);
  w.requestAnimationFrame=f=>f.name==='render'&&!full?0:clock.add(f,40,null);w.cancelAnimationFrame=id=>clock.clear(id);
  if(!verbose)w.console={...w.console,warn:(...a)=>errors.push('W '+a.map(x=>x?.stack||String(x)).join(' ').slice(0,300)),error:(...a)=>errors.push('E '+a.map(x=>x?.stack||String(x)).join(' ').slice(0,300))};
  for(const s of compiled){try{s.script.runInContext(c.context);}catch(e){errors.push('LOAD '+s.id+' '+String(e.stack).split('\n').slice(0,2).join(' '));}}
  const sim=w.__SIM;
  const drain=()=>new Promise(r=>setImmediate(r));
  async function fight(heroes,seed,{skip=true,maxSteps=400000}={}){
    clock.h.length=0;clock.dead.clear();
    sim.run({heroes,seed},skip);let steps=0;
    while(sim.state().mode==='battle'){
      await drain();
      let ran=0;clock.calls=0;
      while(clock.h.length){const e=clock.pop();if(clock.dead.delete(e.n))continue;clock.t=Math.max(clock.t,e.at);try{e.a?e.f(...e.a):e.f(clock.t);}catch(err){errors.push('CB '+String(err.stack).split('\n').slice(0,3).join(' '));}ran=1;break;}
      if(!ran)await drain();
      if(!ran&&!clock.h.length&&sim.state().mode==='battle'){await drain();if(!clock.h.length&&sim.state().mode==='battle')throw new Error('stalled r'+sim.state().round+' actor '+sim.state().currentId+' '+errors.slice(-3).join(' || '));}
      if(++steps>maxSteps)throw new Error('too long');
    }
    const st=sim.state(),intel=st.intelligence.units;
    return{winner:st.result,reason:st.objective?.reason,round:st.round,steps,units:sim.units().map(u=>({id:u.id,src:u.sourceId,team:u.team,slot:u.slot,hp:u.hp,maxHp:u.maxHp,...(({damage,healing,damageTaken,controls,kills,actions,ultimates,deathAction})=>({damage,healing,damageTaken,controls,kills,actions,ultimates,deathAction}))(intel[u.id]||{})}))};
  }
  return{fight,errors,window:w,clock,sim};
}
