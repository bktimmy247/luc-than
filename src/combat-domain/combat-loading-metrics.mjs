// Combat loading V1 — privacy-preserving client-side metrics and root-cause labels.
// A session is one Xuất chiến; retries and iframe -> direct transport do NOT create a new session.
export const COMBAT_LOAD_SCHEMA='1.0.0';
export const COMBAT_LOAD_STORAGE_KEY='hv:combat-loading:review:v1';
export const FAILURE_DOMAINS=Object.freeze(['asset','scene_boot','transport','admission','unknown']);

export function classifyCombatLoadFailure(input={}){
  const evidence=Array.isArray(input.events)?input.events:[];
  const terminal=input.outcome||'error';
  if(terminal==='entered'||terminal==='cancelled')return null;
  const failed=evidence.filter(e=>e.event_name==='combat_load.asset_failed'&&e.payload?.priority==='P0'&&!e.payload?.recovered);
  if(failed.length)return {domain:'asset',code:String(failed[0].payload?.error_code||'AST_UNKNOWN'),root_event_id:failed[0].event_id};
  const boot=evidence.find(e=>e.event_name==='combat_load.scene_boot_failed');
  if(boot)return {domain:'scene_boot',code:String(boot.payload?.error_code||'BOOT_RUNTIME_EXCEPTION'),root_event_id:boot.event_id};
  const transport=evidence.find(e=>e.event_name==='combat_load.transport_failed');
  if(transport)return {domain:'transport',code:String(transport.payload?.error_code||'TRN_IFRAME_TIMEOUT'),root_event_id:transport.event_id};
  const admission=evidence.find(e=>e.event_name==='combat_load.admission_failed');
  if(admission)return {domain:'admission',code:String(admission.payload?.error_code||'ADM_UNVERIFIED'),root_event_id:admission.event_id};
  return {domain:'unknown',code:'UNK_SESSION_LOST',root_event_id:null};
}
export function percentile(values,p){
  const nums=values.filter(Number.isFinite).slice().sort((a,b)=>a-b);
  return nums.length?nums[Math.max(0,Math.ceil(nums.length*p)-1)]:null;
}
export function summarizeCombatLoads(rows){
  const all=Array.isArray(rows)?rows:[];
  const complete=all.filter(x=>['entered','failed','cancelled'].includes(x.outcome));
  const eligible=complete.filter(x=>x.outcome!=='cancelled');
  const entered=eligible.filter(x=>x.outcome==='entered');
  const failures=eligible.filter(x=>x.outcome==='failed');
  const byDomain=Object.fromEntries(FAILURE_DOMAINS.map(k=>[k,failures.filter(x=>x.primary_failure?.domain===k).length]));
  const ratio=(n,d)=>d?n/d:null;
  return {sessions:all.length,eligible:eligible.length,entered:entered.length,failed:failures.length,cancelled:complete.length-eligible.length,
    admission_success_rate:ratio(entered.length,eligible.length),
    technical_failure_rate:ratio(failures.length,eligible.length),
    p50_entry_ms:percentile(entered.map(x=>x.entry_ms),.5),
    p95_entry_ms:percentile(entered.map(x=>x.entry_ms),.95),
    retry_recovery_rate:ratio(entered.filter(x=>x.retry_count>0).length,eligible.filter(x=>x.retry_count>0).length),
    by_domain:byDomain};
}
export function sanitizeCombatLoadEvent(event){
  const allowed=['asset_id','asset_role','hero_id','priority','operation','status','error_code','http_status','duration_ms',
    'cache_hit','retry_index','recovered','progress','phase','work_done','work_total','cache_reserved_bytes',
    'cache_budget_bytes','first_frame_verified','roster_count','reason','attempt_id','transport','gate','detail'];
  const payload={};
  for(const key of allowed){const value=event?.payload?.[key];if(['string','boolean','number'].includes(typeof value)&&String(value).length<=140)payload[key]=value;}
  return {event_name:String(event?.event_name||'').slice(0,90),payload};
}
