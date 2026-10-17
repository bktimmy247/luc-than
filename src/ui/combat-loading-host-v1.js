// Combat Loading System V1: host UI/telemetry. Inlined before the existing host bridge.
// No network collector in REVIEW: bounded, same-origin sessionStorage only.
(function(){
 'use strict';
 const key='hv:combat-loading:review:v1',maxSessions=24,maxEvents=140;
 let current=null,ui=null,handlers=null,seq=0;
 const phaseLabels={PREFLIGHT:'Đang kiểm tra đội hình…',MANIFEST_READY:'Đang lập danh sách tài nguyên…',
  RECLAIMING_MEMORY:'Đang giải phóng bộ nhớ…',LOADING_CRITICAL:'Đang triệu hồi chiến binh…',
  SCENE_BOOT:'Đang dựng chiến trường…',VERIFYING:'Đang kiểm tra khung hình…',
  COMMITTING:'Đang xác nhận trận đấu…',ENTERING:'Chiến trường đã sẵn sàng!',
  RETRYABLE_ERROR:'Tải chiến trường chưa thành công.'};
 const read=()=>{try{const rows=JSON.parse(sessionStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[];}catch{return [];}};
 const write=()=>{if(!current)return;try{const rows=read().filter(x=>x.session_id!==current.session_id);rows.push(current);sessionStorage.setItem(key,JSON.stringify(rows.slice(-maxSessions)));}catch(_){}};
 const emit=(event_name,payload={},source='host')=>{
  if(!current)return;
  const filtered={};for(const [k,v] of Object.entries(payload||{}))
   if(['string','number','boolean'].includes(typeof v)&&String(v).length<=140)filtered[k]=v;
  const evt={schema_version:'1.0.0',event_id:current.session_id+':'+(++seq),
   event_name:'combat_load.'+event_name.replace(/^combat_load\./,''),session_id:current.session_id,
   attempt_id:current.attempt_id,producer_id:source,producer_seq:seq,
   occurred_at:new Date().toISOString(),session_elapsed_ms:Math.max(0,Math.round(performance.now()-current._origin)),
   phase:current.phase,source,payload:filtered};
  current.events.push(evt);if(current.events.length>maxEvents)current.events.shift();write();return evt;
 };
 const status=(phase,message)=>{
  if(!current)return;current.phase=phase;
  if(ui?.phase)ui.phase.textContent=phaseLabels[phase]||message||'Đang tải…';
  if(ui?.detail&&message)ui.detail.textContent=String(message).slice(0,110);
  if(phase!=='RETRYABLE_ERROR')actions(false);
  emit('phase_changed',{phase});
 };
 const progress=(value)=>{
  if(!current||!Number.isFinite(value))return;
  current.progress=Math.max(current.progress,Math.min(100,Math.max(0,Math.floor(value))));
  if(ui?.bar)ui.bar.style.width=current.progress+'%';
  if(ui?.meter)ui.meter.setAttribute('aria-valuenow',String(current.progress));
  if(ui?.percent)ui.percent.textContent=current.progress+'%';
 };
 const actions=visible=>{
  if(ui?.actions)ui.actions.hidden=!visible;
 };
 const begin=(sessionId,config)=>{
  if(!sessionId)return;
  const existing=read().find(s=>s.session_id===sessionId);
  seq=existing?.events?.length||0;
  const attempt=(existing?.attempt_number||0)+1;
  current={session_id:sessionId,attempt_id:sessionId+':'+attempt,attempt_number:attempt,
   retry_count:existing?.retry_count||0,transport:'iframe',
   phase:'PREFLIGHT',progress:0,outcome:'loading',entry_ms:null,events:existing?.events||[],
   primary_failure:null,started_at:existing?.started_at||new Date().toISOString(),
   ally_count:Array.isArray(config?.heroes)?config.heroes.filter(x=>x.team==='player').length:0,
   enemy_count:Array.isArray(config?.heroes)?config.heroes.filter(x=>x.team==='enemy').length:0,
   device_profile:/iPhone|iPad/.test(navigator.userAgent)?'ios':/Android/.test(navigator.userAgent)?'android':'desktop',
   _origin:performance.now()};
  actions(false);progress(0);status('PREFLIGHT','Đang chuẩn bị tài nguyên của trận hiện tại.');
  emit('session_started',{roster_count:(current.ally_count+current.enemy_count),transport:'iframe'});
  write();
 };
 const bind=({loading,overlay,frame,abort})=>{
  ui={loading,overlay,frame,phase:loading.querySelector('#hvClPhase'),
   detail:loading.querySelector('#hvClDetail'),percent:loading.querySelector('#hvClPercent'),
   meter:loading.querySelector('#hvClMeter'),bar:loading.querySelector('#hvClBar'),
   actions:loading.querySelector('#hvClActions')};
  handlers={abort};
  const retry=loading.querySelector('#hvClRetry'),back=loading.querySelector('#hvClBack');
  if(retry)retry.addEventListener('click',()=>{
   if(!current||current.outcome==='entered'||!frame.src||frame.src==='about:blank')return;
   current.retry_count++;current.attempt_number++;current.attempt_id=current.session_id+':'+current.attempt_number;current.outcome='loading';current.primary_failure=null;
   current.verified=false;current.progress=0;progress(0);actions(false);
   emit('retry_requested',{retry_index:current.retry_count});
   status('PREFLIGHT','Đang thử nạp lại tài nguyên của trận này…');
   // Reuse the same host session and battle config. Do not call Xuất chiến again.
   frame.src=frame.src;
  });
  if(back)back.addEventListener('click',()=>{
   if(!current||current.outcome==='entered')return;
   finish('cancelled');
   handlers.abort?.();
  });
 };
 const receive=message=>{
  if(!current||message?.session_id!==current.session_id||current.outcome!=='loading')return false;
  const name=String(message.event_name||'');
  if(!/^combat_load\.[a-z_]+$/.test(name))return false;
  const data=message.payload||{};
  if(name==='combat_load.phase_changed')status(data.phase||current.phase,data.detail||'');
  else if(name==='combat_load.progress_checkpoint')progress(Number(data.progress));
  else if(name==='combat_load.entry_ready'){if(data.first_frame_verified===true&&data.roster_count>0){current.verified=true;progress(100);status('ENTERING','Đã xác minh chiến trường và tài nguyên cần thiết.');}}
  else if(name==='combat_load.entry_failed'){current.verified=false;status('RETRYABLE_ERROR','Không đủ điều kiện vào trận; vui lòng thử lại.');finish('failed');actions(true);}
  // Asset and scene errors stay separate; final classification is only for terminal failures.
  emit(name,data,'battle');
  return true;
 };
 const isReady=(sessionId)=>!!current&&current.session_id===sessionId&&current.verified===true&&current.outcome==='loading';
 const enter=()=>{
  if(!current||!current.verified||current.outcome!=='loading')return false;
  current.outcome='entered';
  current.entry_ms=Math.round(performance.now()-current._origin);
  progress(100);emit('entered',{duration_ms:current.entry_ms});
  write();actions(false);return true;
 };
 const finish=outcome=>{
  if(!current||current.outcome!=='loading')return;
  current.outcome=outcome;
  if(outcome==='failed'){
   const relevant=current.events.find(e=>e.event_name==='combat_load.asset_failed'&&e.payload?.priority==='P0'&&!e.payload?.recovered);
   const scene=current.events.find(e=>e.event_name==='combat_load.scene_boot_failed');
   const transport=current.events.find(e=>e.event_name==='combat_load.transport_failed');
   const error=relevant||scene||transport;
   current.primary_failure=error?{domain:relevant?'asset':scene?'scene_boot':'transport',
    code:error.payload?.error_code||'UNKNOWN',root_event_id:error.event_id}:{domain:'unknown',code:'UNK_SESSION_LOST'};
  }
  emit('session_finished',{status:outcome});write();
 };
 const warning=(code)=>{
  if(!current||current.outcome!=='loading')return;
  emit('watchdog_triggered',{error_code:code});status('RETRYABLE_ERROR','Đang tải lâu bất thường. Anh có thể thử lại hoặc quay về Chinh chiến.');actions(true);
 };
 const inspection=()=>({current:current&&{...current,events:current.events.slice(),_origin:undefined},sessions:read()});
 window.__HV_COMBAT_LOADING=Object.freeze({bind,begin,receive,isReady,enter,finish,warning,inspection,events:()=>current?.events||[]});
})();
