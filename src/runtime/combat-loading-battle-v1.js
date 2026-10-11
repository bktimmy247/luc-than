// Inside the EXISTING battle closure, after all authored hero owners have been installed.
// No new combat scheduler/cache: this gate only controls admission of the first turn.
const __HV_COMBAT_LOAD_GATE=(()=>{
 let active=null,ready=false,entered=false,attempt=0,leases=[];
 const embedded=EMBEDDED&&!STATUS_ICON_QA;
 const sessionId=String(EMBED_CONFIG.sessionId||new URLSearchParams(location.search).get('session')||'');
 const direct=embedded&&window.parent===window;
 let directVeil=null;
 const directUI=(phase,detail,progress)=>{
  if(!direct)return;
  if(!directVeil){
   directVeil=document.createElement('section');directVeil.id='hvBattleDirectLoading';
   directVeil.style.cssText='position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:linear-gradient(145deg,#0b2427,#091719);color:#f4e1af;font:14px system-ui;padding:20px;text-align:center';
   const panel=document.createElement('div');panel.style.cssText='width:min(440px,96vw);padding:26px 18px;border:1px solid #c4a56c;border-radius:16px;background:#0d272b';
   panel.innerHTML='<strong style="font-size:23px">HỒN VIỆT · MỘNG GIỚI</strong><p id="hvBattleDirectPhase" style="margin:22px 0 12px">Đang tải chiến trường…</p><progress id="hvBattleDirectProgress" max="100" value="0" style="width:100%"></progress><div id="hvBattleDirectActions" hidden style="margin-top:18px"><button type="button" id="hvBattleDirectRetry" style="min-height:44px;margin:4px">Thử lại</button><button type="button" id="hvBattleDirectBack" style="min-height:44px;margin:4px">Quay lại</button></div>';
   directVeil.append(panel);document.body.append(directVeil);
   panel.querySelector('#hvBattleDirectRetry').onclick=()=>location.reload();
   panel.querySelector('#hvBattleDirectBack').onclick=()=>location.assign('./');
  }
  const msg=directVeil.querySelector('#hvBattleDirectPhase'),bar=directVeil.querySelector('#hvBattleDirectProgress'),actions=directVeil.querySelector('#hvBattleDirectActions');
  msg.textContent=detail||phase;bar.value=Math.max(bar.value,Math.min(100,progress||0));actions.hidden=phase!=='RETRYABLE_ERROR';
 };
 const send=(event_name,payload={})=>{
  if(!embedded)return;
  const event={session_id:sessionId,attempt_id:sessionId+':'+attempt,event_name:'combat_load.'+event_name,payload};
  try{
   if(parent!==window)postToHonVietHost('combat-load',event);
   else{
    const key='hv:combat-loading:review:v1',rows=JSON.parse(sessionStorage.getItem(key)||'[]'),
      row=rows.find(x=>x.session_id===sessionId);
    if(row){row.events.push({...event,occurred_at:new Date().toISOString()});row.events=row.events.slice(-140);sessionStorage.setItem(key,JSON.stringify(rows.slice(-24)));}
   }
  }catch(_){}
 };
 const persistDirectOutcome=(outcome,code)=>{
  if(!direct||!sessionId)return;
  try{
   const key='hv:combat-loading:review:v1',rows=JSON.parse(sessionStorage.getItem(key)||'[]');
   const row=rows.find(x=>x.session_id===sessionId);
   if(!row||row.outcome==='entered')return;
   row.outcome=outcome;
   row.phase=outcome==='entered'?'ENTERING':'RETRYABLE_ERROR';
   row.transport='direct';
   if(outcome==='entered')row.entry_ms=Math.max(0,Date.now()-Date.parse(row.started_at||new Date().toISOString()));
   if(outcome==='failed')row.primary_failure={
    domain:String(code||'').startsWith('AST_')?'asset':'scene_boot',code:String(code||'BOOT_RUNTIME_EXCEPTION')};
   sessionStorage.setItem(key,JSON.stringify(rows.slice(-24)));
  }catch(_){}
 };
 const phase=(name,progress,detail)=>{directUI(name,detail||name,progress);send('phase_changed',{phase:name,detail:detail||''});send('progress_checkpoint',{progress});};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const alive=()=>active&&active.battleId===state.battleId&&!active.aborted&&!document.documentElement.dataset.hvCancelled;
 const idOf=unit=>String(unit.sourceId||unit.sourceHeroId||unit.id||'').toLowerCase().replaceAll('-','_');
 function asset(unit){
  const id=idOf(unit);
  if(typeof isKyVan==='function'&&isKyVan(unit))return {id:id+':standing',read:()=>kyVanImage('standing')};
  if(typeof isTieuPhong==='function'&&isTieuPhong(unit))return {id:id+':standing',read:()=>tieuPhongImage('standing')};
  if(typeof isLinhDong==='function'&&isLinhDong(unit))return {id:id+':idle',read:()=>LINH_DONG_LOADER.ensure(clipFor('idle'),{scope:'battle',priority:'visible'}).image};
  if(typeof isBachDien==='function'&&isBachDien(unit))return {id:id+':idle',read:()=>BACH_DIEN_LOADER.ensure(clipForBachDien('idle'),{scope:'battle',priority:'visible'}).image};
  if(typeof isLucAnh==='function'&&isLucAnh(unit))return {id:id+':idle-page',read:()=>__hvPersistentPages.frame('luc-idle',0)?.image};
  if(typeof isDinhLoi==='function'&&isDinhLoi(unit))return {id:id+':idle-page',read:()=>__hvPersistentPages.frame('dinh-idle',0)?.image};
  if(typeof isOngPho==='function'&&isOngPho(unit))return {id:id+':idle',read:()=>ONG_PHO_IDLE_IMAGE()};
  if(typeof isThayMoAuthored==='function'&&isThayMoAuthored(unit))return {id:id+':idle',read:()=>THAY_MO_IDLE_IMAGE()};
  // Existing generic hero painters are authored to use the embedded identity/pose fallback.
  // Do not substitute a wrong character image for any canonical authored hero above.
  return {id:id+':generic',read:()=>true};
 }
 async function readyAsset(entry){
  const start=performance.now(),deadline=start+12000;
  send('asset_step_started',{asset_id:entry.id,priority:'P0',operation:'decode'});
  for(;;){
   if(!alive())throw Object.assign(Error('entry cancelled'),{name:'AbortError'});
   let image;
   try{image=entry.read();}catch(error){throw Object.assign(Error('asset source failed'),{cause:error,assetId:entry.id,code:'AST_VALIDATION_FAILED'});}
   if(image===true||image&&(image.complete!==false)&&(image.naturalWidth>1||image.width>1)){
    if(image!==true&&image.decode&&image.complete===true){
     try{await Promise.race([image.decode(),wait(8000).then(()=>{throw Error('decode timeout');})]);}
     catch(error){throw Object.assign(Error('asset decode rejected'),{assetId:entry.id,code:'AST_DECODE_FAILED'});}
    }
    send('asset_step_finished',{asset_id:entry.id,priority:'P0',operation:'decode',status:'success',duration_ms:Math.round(performance.now()-start)});
    return;
   }
   if(performance.now()>deadline)throw Object.assign(Error('first pose not renderable'),{assetId:entry.id,code:'AST_DECODE_TIMEOUT'});
   await wait(75);
  }
 }
 async function twoFrames(){
  for(let k=0;k<2;k++)await new Promise((resolve,reject)=>{
   let timer=setTimeout(()=>reject(Object.assign(Error('no render frame'),{code:'BOOT_FRAME_TIMEOUT'})),4000);
   requestAnimationFrame(()=>{clearTimeout(timer);resolve();});
  });
 }
 async function admission(battleId,opening){
  attempt++;
  try{const rows=JSON.parse(sessionStorage.getItem('hv:combat-loading:review:v1')||'[]'),row=rows.find(x=>x.session_id===sessionId);if(row?.attempt_number)attempt=row.attempt_number;}catch(_){}
  active={battleId,aborted:false};ready=false;entered=false;
  try{
   phase('MANIFEST_READY',8);
   const participants=units.filter(u=>u.hp>0),ids=new Set();
   if(!participants.length||participants.length>12)throw Object.assign(Error('invalid roster'),{code:'BOOT_INVALID_LAYOUT'});
   for(const u of participants){
    if(!u.id||ids.has(u.id)||!['player','enemy'].includes(u.team)||!Number.isFinite(u.x)||!Number.isFinite(u.y))
     throw Object.assign(Error('invalid battle unit'),{code:'BOOT_INVALID_LAYOUT'});
    ids.add(u.id);
   }
   phase('LOADING_CRITICAL',15,'Đang chuẩn bị '+participants.length+' chiến binh.');
   const tasks=new Map();
   for(const u of participants){const entry=asset(u);if(!tasks.has(entry.id))tasks.set(entry.id,entry);}
   const roster=[...tasks.values()];
   for(let i=0;i<roster.length;i++){
    try{await readyAsset(roster[i]);}
    catch(error){
     if(error.name!=='AbortError')send('asset_failed',{asset_id:error.assetId||roster[i].id,priority:'P0',operation:'decode',error_code:error.code||'AST_DECODE_FAILED',recovered:false});
     throw error;
    }
    phase('LOADING_CRITICAL',15+Math.floor(65*(i+1)/Math.max(1,roster.length)),roster[i].id);
   }
   if(!alive())return;
   phase('SCENE_BOOT',85);
   if(!ctx||!dom.canvas||dom.canvas.width<1||dom.canvas.height<1)throw Object.assign(Error('invalid canvas'),{code:'BOOT_CANVAS_CONTEXT'});
   if(state.mode!=='battle'||state.battleId!==battleId||state.actionCount!==0)
    throw Object.assign(Error('battle scheduler advanced before admission'),{code:'BOOT_RUNTIME_EXCEPTION'});
   phase('VERIFYING',92);
   await twoFrames();
   if(!alive())return;
   if(!ctx||dom.canvas.width<1||dom.canvas.height<1||state.actionCount!==0)
    throw Object.assign(Error('first frame invalid'),{code:'BOOT_FRAME_TIMEOUT'});
   phase('COMMITTING',97);
   // The existing host owns any stamina/reward transaction. Never re-debit.
   ready=true;
   send('entry_ready',{first_frame_verified:true,roster_count:participants.length});
   if(typeof __hvNotifyBattleReady==='function')__hvNotifyBattleReady();
   if(directVeil){directVeil.remove();directVeil=null;}
   await opening;
   if(!alive()||!ready||entered)return;
   entered=true;
   if(direct){send('entered',{transport:'direct'});persistDirectOutcome('entered');}
   // One owner invokes advanceTurn once; action readiness still guards its asset leases.
   void advanceTurn();
  }catch(error){
   if(!alive()||error?.name==='AbortError')return;
   ready=false;
   const code=String(error.code||'BOOT_RUNTIME_EXCEPTION');
   if(!code.startsWith('AST_'))send('scene_boot_failed',{error_code:code});
   phase('RETRYABLE_ERROR',Math.min(97,80));
   send('entry_failed',{error_code:code});
   persistDirectOutcome('failed',code);
  }
 }
 function arm(battleId){
  if(!embedded)return false;
  if(active&&active.battleId===battleId)return true;
  // Concurrent opening animation and preload, preserving the original delay.
  const opening=sleep(TIMING.battleOpening,battleId);
  void admission(battleId,opening);
  return true;
 }
 window.addEventListener('pagehide',()=>{if(active)active.aborted=true;},{once:true});
 return Object.freeze({arm,get ready(){return ready;},get active(){return Boolean(active);},get sessionId(){return sessionId;}});
})();
window.__HV_COMBAT_LOAD_GATE=__HV_COMBAT_LOAD_GATE;
