// Injected into the existing Mộng Giới host bridge closure.
// Initial game boot is the ONLY visible loading point. On Xuất chiến, the
// resident iframe is shown and activated synchronously (no navigation or veil).
const __hvHotController=(()=>{
 const params=new URLSearchParams(location.search);
 const enabled=window.parent===window&&!params.has('qa')&&!params.has('hvBattleReturn');
 let ready=false,failed=false,bootCount=0,retryTimer=null,root=null,lastActivation=null;
 const initialConfig={embedded:true,referenceSimple:true,autoStart:false,
   battleTitle:'Hồn Việt · Mộng Giới',playerTeamName:'Hồn Việt',enemyTeamName:'Mộng Nhiễu'};
 const hotUrl='battle.html?embedded=1&warm=1&v=boot-once-1';
 function splash(){
  if(root)return root;
  root=document.createElement('section');root.id='hvGameBootCover';
  root.setAttribute('aria-label','Khởi tạo trò chơi');
  root.innerHTML='<div class="hv-game-boot-inner"><div class="hv-game-boot-kicker">HỒN VIỆT · MỘNG GIỚI</div>'+
   '<h1>Khởi tạo thế giới</h1><div class="hv-game-boot-orb" aria-hidden="true"></div>'+
   '<p id="hvGameBootText">Đang chuẩn bị hệ thống chiến đấu. Việc tải này chỉ diễn ra khi mở game.</p>'+
   '<button type="button" id="hvGameBootRetry" hidden>Tải lại game</button></div>';
  document.body.appendChild(root);
  root.querySelector('#hvGameBootRetry').onclick=()=>start();
  return root;
 }
 function showError(message){
  failed=true;ready=false;
  const screen=splash();screen.hidden=false;
  screen.querySelector('#hvGameBootText').textContent=message||'Không thể chuẩn bị chiến trường. Vui lòng thử lại.';
  screen.querySelector('#hvGameBootRetry').hidden=false;
  screen.classList.add('hv-game-boot-failed');
 }
 function start(){
  if(!enabled)return;
  if(retryTimer)clearTimeout(retryTimer);
  failed=false;ready=false;bootCount++;
  const screen=splash();screen.hidden=false;screen.classList.remove('hv-game-boot-failed');
  screen.querySelector('#hvGameBootRetry').hidden=true;
  screen.querySelector('#hvGameBootText').textContent='Đang chuẩn bị hệ thống chiến đấu. Việc tải này chỉ diễn ra khi mở game.';
  const serialized=JSON.stringify(initialConfig);
  frame.dataset.config=serialized;
  frame.name='hvBattleConfig:'+encodeURIComponent(serialized);
  frame.removeAttribute('srcdoc');
  frame.src=hotUrl+'&boot='+bootCount;
  const attempt=bootCount;
  retryTimer=setTimeout(()=>{
   if(!ready&&attempt===bootCount)showError('Khởi tạo quá thời gian. Hãy thử tải lại game.');
  },32000);
 }
 function activate(config){
  if(!ready||failed||!enabled)return false;
  const target=frame.contentWindow;
  if(!target?.__HV_HOT_RUNTIME?.status?.().bootComplete)return false;
  lastActivation={sessionId:config.sessionId,issuedAt:performance.now(),entryMs:null};
  // User click remains the sole trigger. A loaded engine receives the live
  // roster and restarts state in-place, then sends the existing battle-ready.
  try{
   target.HonVietAudio?.unlock?.();
   target.HonVietSfx?.unlock?.();
   target.postMessage({source:'hon-viet-parent',type:'battle-activate',payload:{config}},location.origin);
   return true;
  }catch(error){
   showError('Không thể kích hoạt trận đấu. Hãy tải lại game.');
   console.error('Hot activate transport failed',error);
   return false;
  }
 }
 window.addEventListener('message',event=>{
  if(!enabled||event.source!==frame.contentWindow||event.origin!==location.origin)return;
  const msg=event.data;
  if(msg?.source!=='hon-viet-battle'||msg.schema!=='hon-viet-battle/v1'||msg.schemaVersion!==1)return;
  if(msg.type==='battle-warm-ready'&&msg.payload?.sessionId==='hv-game-boot'&&msg.payload?.ready===true){
   if(ready)return;
   ready=true;failed=false;
   if(retryTimer){clearTimeout(retryTimer);retryTimer=null;}
   if(root)root.hidden=true;
   return;
  }
  if(msg.type==='battle-warm-failed'&&msg.payload?.sessionId==='hv-game-boot'){
   showError('Không thể chuẩn bị hệ thống chiến đấu. Hãy tải lại game.');
   return;
  }
  if(msg.type==='battle-hot-error'&&msg.payload?.sessionId===lastActivation?.sessionId){
   showError('Không thể vào trận. Hãy tải lại game và thử lại.');
   return;
  }
  if(msg.type==='battle-ready'&&msg.payload?.sessionId===lastActivation?.sessionId)
   lastActivation.entryMs=Math.round(performance.now()-lastActivation.issuedAt);
 });
 if(enabled)start();
 return Object.freeze({get enabled(){return enabled},get ready(){return ready},get failed(){return failed},
   activate,showError,inspect:()=>({enabled,ready,failed,bootCount,frameUrl:frame.getAttribute('src'),lastActivation})});
})();
window.__HV_HOT_BOOT=__hvHotController;
