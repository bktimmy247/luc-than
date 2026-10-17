import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';

// Final build adapter. Runs AFTER the existing seamless entry patch and every
// authored action, cache, result, and viewport owner.
const marker='/* HV_COMBAT_LOADING_REVIEW_V1 */';
function once(source,from,to,label){
 const count=source.split(from).length-1;
 if(count!==1)throw Error('Combat loading anchor '+label+' ('+count+')');
 return source.replace(from,()=>to);
}
export function patchCombatLoadingBattle(input,runtime){
 if(input.includes(marker))return input;
 let source=input;
 source=once(source,'  function beginBattle() {',marker+'\n'+runtime+'\n  function beginBattle() {','battle runtime entry');
 source=once(source,
   '    sleep(TIMING.battleOpening, battleId).then((active) => { if (active) void advanceTurn(); });',
   '    if (EMBEDDED && !STATUS_ICON_QA && window.__HV_COMBAT_LOAD_GATE?.arm(battleId)) return;\n    sleep(TIMING.battleOpening, battleId).then((active) => { if (active) void advanceTurn(); });',
   'opening scheduler');
 // On direct iOS entry the 8s fail-open must not reveal an unverified battle.
 // The old fail-open still works if the battle coordinator failed to boot at all.
 const directFailOpen="env.setTimeout?.(()=>root.classList.remove('hv-entry-boot'),8000);";
 if(source.includes(directFailOpen))source=once(source,directFailOpen,
  "env.setTimeout?.(()=>{if(!window.__HV_COMBAT_LOAD_GATE?.active)root.classList.remove('hv-entry-boot')},8000);",
  'direct first-viewport gate');
 source=once(source,'  function __hvNotifyBattleReady(){',
  '  function __hvNotifyBattleReady(){\n    if(!STATUS_ICON_QA && !window.__HV_COMBAT_LOAD_GATE?.ready)return;',
  'battle-ready handshake');
 return source;
}
const html=strings=>strings.join('\n');
const loaderStyle=html([
'<style id="hv-combat-loading-review-style">',
'#hvBattleLoading{inset:0!important;opacity:1!important;animation:none!important;z-index:65!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;padding:24px 18px max(30px,env(safe-area-inset-bottom))!important;text-align:center!important;font-size:0!important;background:linear-gradient(180deg,rgba(2,12,17,.6),rgba(5,18,20,.82))!important;box-sizing:border-box}',
'#hvBattleLoading[hidden]{display:none!important}#hvBattleLoading>span{display:none!important}',
'.hv-cl-panel{width:min(460px,94vw);border:1px solid rgba(236,200,126,.62);background:linear-gradient(160deg,rgba(12,33,32,.94),rgba(5,22,27,.97));border-radius:16px;padding:24px 20px;box-shadow:0 16px 50px rgba(0,0,0,.34);color:#f6ecd8;font:14px/1.5 system-ui,-apple-system,sans-serif}',
'.hv-cl-kicker{font-size:11px;letter-spacing:.25em;color:#d9b66d}.hv-cl-panel h2{font-size:25px;letter-spacing:.1em;margin:8px 0 16px;color:#f4d997}',
'#hvClPhase{font-weight:700;min-height:25px}#hvClDetail{min-height:18px;font-size:12px;color:#d2c7ac;margin:7px 0 14px;overflow-wrap:anywhere}',
'.hv-cl-track{height:13px;overflow:hidden;border-radius:999px;background:#14272a;border:1px solid #8d7143;box-shadow:inset 0 1px 4px #0008}',
'#hvClBar{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#57b8a1,#ead28a);transition:width .2s ease}',
'#hvClPercent{display:block;font-size:24px;font-variant-numeric:tabular-nums;font-weight:800;color:#ffe9ad;margin-top:9px}',
'#hvClActions{display:flex;justify-content:center;gap:12px;margin-top:15px}',
'#hvClActions[hidden]{display:none!important}#hvClActions button{min-height:44px;min-width:116px;border-radius:10px;padding:9px 12px;border:1px solid #d8b971;color:#fff2ce;background:#24463e;font-weight:700;font-size:14px;cursor:pointer}',
'#hvClBack{background:#362b2a!important}#hvBattleLoading:not([hidden])~iframe{pointer-events:none}',
'@media (max-width:430px){.hv-cl-panel{padding:21px 14px}.hv-cl-panel h2{font-size:22px}}',
'@media (prefers-reduced-motion:reduce){#hvClBar{transition:none}}',
'</style>']);
const loaderMarkup=html([
'    <div class="hv-battle-loading" id="hvBattleLoading">Đang tải chiến trường…',
'      <div class="hv-cl-panel" role="status" aria-live="polite">',
'        <div class="hv-cl-kicker">HỒN VIỆT · MỘNG GIỚI</div>',
'        <h2>CHIẾN TRƯỜNG LỤC VỊ</h2>',
'        <div id="hvClPhase">Đang kiểm tra đội hình…</div>',
'        <div id="hvClDetail">Đang chuẩn bị tài nguyên của trận hiện tại.</div>',
'        <div class="hv-cl-track" id="hvClMeter" role="progressbar" aria-label="Tiến trình tải chiến trường" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="hvClBar"></div></div>',
'        <strong id="hvClPercent">0%</strong>',
'        <div id="hvClActions" hidden><button type="button" id="hvClRetry">Thử lại</button><button type="button" id="hvClBack">Quay lại</button></div>',
'      </div>',
'    </div>']);
export function patchCombatLoadingHost(input,runtime){
 if(input.includes('id="hv-combat-loading-review-style"'))return input;
 let source=once(input,'</head>',loaderStyle+'\n<script id="hv-combat-loading-review-runtime">'+runtime+'</script></head>','host script');
 source=once(source,'    <div class="hv-battle-loading" id="hvBattleLoading">Đang tải…<span></span></div>',loaderMarkup,'loading markup');
 source=once(source,'  let activeBattle = null;',
  '  let activeBattle = null;\n  window.__HV_COMBAT_LOADING?.bind({loading,overlay,frame,abort:()=>abortIntegratedBattle("campaign")});','load handlers');
 source=once(source,'    const serializedBattleConfig = JSON.stringify(battleConfig);',
  '    window.__HV_COMBAT_LOADING?.begin(sessionId,battleConfig);\n    const serializedBattleConfig = JSON.stringify(battleConfig);','begin session');
 const eventHandler='    if (message.type === "battle-ready") {';
 source=once(source,eventHandler,
  '    if(message.type==="combat-load"){\n      if(message.payload?.session_id===activeBattle.sessionId){\n        activeBattle.hvTransportActive=true;\n        window.__HV_COMBAT_LOADING?.receive(message.payload);\n      }\n      return;\n    }\n'+eventHandler+
  '\n      if(new URLSearchParams(location.search).get("qa")!=="status-icons"){\n        if(!window.__HV_COMBAT_LOADING?.isReady(activeBattle.sessionId))return;\n        if(!window.__HV_COMBAT_LOADING?.enter())return;\n      }',
  'host admission handshake');
 source=once(source,'  function closeOverlay() {',
  '  function closeOverlay() {\n    window.__HV_COMBAT_LOADING?.finish("cancelled");','loading cancellation');
 // The transport fallback is warranted only when iframe has NOT reached the
 // child loading coordinator. Slow image decode is not a broken iframe.
 const ios='        if (__HV_IOS_DIRECT_BATTLE) {';
 if(source.includes(ios))source=once(source,ios,
  '        if (__HV_IOS_DIRECT_BATTLE && !activeBattle?.hvTransportActive) {','ios transport-only fallback');
 const watchdog='        loading.firstChild.textContent = "Chiến trường đang khởi tạo — vui lòng chờ thêm…";';
 if(source.includes(watchdog))source=once(source,watchdog,
  watchdog+'\n        window.__HV_COMBAT_LOADING?.warning("TRN_SLOW_12S");','watchdog');
 return source;
}
export function installCombatLoadingReview(root){
 const dir=join(root,'dist'),battle=join(dir,'battle.html'),host=join(dir,'index.html');
 writeFileSync(battle,patchCombatLoadingBattle(readFileSync(battle,'utf8'),readFileSync(join(root,'src/runtime/combat-loading-battle-v1.js'),'utf8')));
 writeFileSync(host,patchCombatLoadingHost(readFileSync(host,'utf8'),readFileSync(join(root,'src/ui/combat-loading-host-v1.js'),'utf8')));
 copyFileSync(join(root,'combat-loading-dashboard.html'),join(dir,'combat-loading-dashboard.html'));
}
