// Injected inside the built battle closure AFTER seamless entry.
// Hot transport: parse the battle runtime once while the initial game splash is visible.
// Subsequent fights reuse exactly the same iframe, caches, render loop and action owners.
// No fake battle loading progress; no per-encounter navigation.
const __HV_HOT_SESSION='hv-game-boot';
const __hvHotRuntime=(()=>{
 if(!__HV_BOOT_ONLY)return Object.freeze({enabled:false});
 let activated=0,previousSession='',bootComplete=false;
 const send=(type,payload)=>{try{postToHonVietHost(type,{sessionId:__HV_HOT_SESSION,...payload});}catch(error){console.error('Hot battle host bridge',error);}};
 const boot=async()=>{
  try{
   if(!dom.canvas||!ctx||typeof beginBattle!=='function'||typeof render!=='function')throw Error('combat core unavailable');
   // The canvas/engine and all battle JS are already resident at this point.
   // Keep the existing LRU ownership, do not eagerly decode the full roster.
   // Prewarm the two reusable authored idle first poses once within the original
   // cache budgets; an image failure is reported, but will not deadlock login.
   const ids=[];
   for(const [name,get] of [
    ['linh-dong:idle',()=>typeof clipFor==='function'&&typeof LINH_DONG_LOADER!=='undefined'?
      LINH_DONG_LOADER.ensure(clipFor('idle'),{scope:'battle',priority:'visible'}):null],
    ['bach-dien:idle',()=>typeof clipForBachDien==='function'&&typeof BACH_DIEN_LOADER!=='undefined'?
      BACH_DIEN_LOADER.ensure(clipForBachDien('idle'),{scope:'battle',priority:'visible'}):null]
   ]){
    try{
     const handle=get();
     if(handle?.promise){
      await Promise.race([handle.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('initial idle timeout')),9000))]);
      ids.push(name);
     }
    }catch(error){console.warn('Hot-start authored atlas unavailable:',name,error?.message||error);}
   }
   bootComplete=true;
   send('battle-warm-ready',{ready:true,prewarmed:ids.length});
  }catch(error){
   send('battle-warm-failed',{ready:false,error_code:'BOOT_INITIALIZATION',detail:String(error?.message||error).slice(0,110)});
  }
 };
 const validConfig=config=>config&&config.embedded===true&&Array.isArray(config.heroes)
   &&config.heroes.length>=2&&config.heroes.length<=12&&typeof config.sessionId==='string'
   &&config.sessionId.length>=5&&config.heroes.every(hero=>
      hero&&typeof hero.id==='string'&&['player','enemy'].includes(hero.team)
      &&Number.isInteger(hero.slot)&&hero.slot>=0&&hero.slot<=5);
 const activate=config=>{
  if(!bootComplete)throw Error('engine not warmed');
  if(!validConfig(config))throw Error('invalid battle configuration');
  if(previousSession===config.sessionId)return;
  // Use the same canonical adapter as cold entry. It resolves authored aliases
  // and kit ownership before units/renderers are created for this encounter.
  const incoming=Core.dedupeTeamRoster(config.heroes.map(splusHeroConfig));
  if(incoming.length!==config.heroes.length)throw Error('duplicate hero IDs in battle configuration');
  // Full per-match reset: all dynamic fight data is assigned *before* beginBattle.
  // Static module assets and native caches deliberately remain allocated.
  Object.assign(EMBED_CONFIG,config);
  REFERENCE_SIMPLE=Boolean(config.referenceSimple);
  EMBED_TIMING_SCALE=Number.isFinite(Number(config.timingScale))
     ?Math.max(0.02,Math.min(3,Number(config.timingScale))):1;
  HEROES=incoming;
  for(const hero of HEROES)hero.teamTactics=hero.team===TEAM_PLAYER?
      Core.normalizeTactics(config.tactics||{}):Core.normalizeTactics({});
  HERO_POOL=Array.isArray(config.heroPool)?config.heroPool.map((hero,index)=>
      splusHeroConfig({...hero,team:TEAM_PLAYER,slot:Number.isInteger(hero?.slot)?hero.slot:index%6},index)):[];
  document.body.classList.toggle('reference-simple',REFERENCE_SIMPLE);
  // Abort the old turn coroutine before resetting the current encounter. Every
  // old combat action already keys itself by state.battleId.
  state.battleId+=1;
  state.locked=true;
  state.mode='intro';
  __hvEntryReadySent=false;
  window.HonVietSfx?.beginEncounter?.();
  previousSession=config.sessionId;
  activated++;
  beginBattle();
  if(state.mode!=='battle')throw Error('battle failed to enter battle mode');
  __hvNotifyBattleReady();
 };
 window.addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==location.origin)return;
  const message=event.data;
  if(message?.source!=='hon-viet-parent')return;
  if(message.type==='battle-suspend'){
   if(!__HV_BOOT_ONLY||message.payload?.sessionId!==previousSession)return;
   state.battleId+=1;state.locked=true;state.auto=false;state.mode='intro';
   try{window.__HV_BATTLE_BGM?.pause?.();}catch(_){}
   return;
  }
  if(message.type!=='battle-activate'||!__HV_BOOT_ONLY)return;
  try{activate(message.payload?.config);}
  catch(error){
   console.error('Hot battle activation failed',error);
   send('battle-hot-error',{sessionId:message.payload?.config?.sessionId||'',error_code:'BOOT_ACTIVATION',detail:String(error?.message||error).slice(0,100)});
  }
 });
 window.__HV_HOT_RUNTIME=Object.freeze({status:()=>({bootComplete,activated,previousSession,mode:state.mode,roster:HEROES.length})});
 void boot();
 return window.__HV_HOT_RUNTIME;
})();


