import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {classifyCombatLoadFailure,percentile,summarizeCombatLoads,sanitizeCombatLoadEvent} from '../src/combat-domain/combat-loading-metrics.mjs';
import {patchCombatLoadingBattle,patchCombatLoadingHost} from '../scripts/combat-loading-review-v1.mjs';

const incident=(event_name,error_code,priority='P0')=>({event_id:'e1',event_name,payload:{priority,error_code}});
test('terminal asset failure remains primary even when scene boot later fails',()=>{
 const error=classifyCombatLoadFailure({outcome:'failed',events:[incident('combat_load.asset_failed','AST_DECODE_FAILED'),incident('combat_load.scene_boot_failed','BOOT_FRAME_TIMEOUT')]});
 assert.deepEqual(error,{domain:'asset',code:'AST_DECODE_FAILED',root_event_id:'e1'});
});
test('scene boot is primary when P0 was already satisfied',()=>{
 const error=classifyCombatLoadFailure({outcome:'failed',events:[incident('combat_load.asset_failed','AST_DECODE_FAILED','P1'),incident('combat_load.scene_boot_failed','BOOT_CANVAS_CONTEXT')]});
 assert.deepEqual(error,{domain:'scene_boot',code:'BOOT_CANVAS_CONTEXT',root_event_id:'e1'});
});
test('recovered or cancelled attempts do not count as technical failure',()=>{
 assert.equal(classifyCombatLoadFailure({outcome:'entered',events:[incident('combat_load.asset_failed','AST_HTTP_ERROR')]}),null);
 assert.equal(classifyCombatLoadFailure({outcome:'cancelled',events:[]}),null);
});
test('one session is counted once across transport retries',()=>{
 const rows=[{session_id:'A',outcome:'entered',entry_ms:6000,retry_count:1},
 {session_id:'B',outcome:'failed',retry_count:2,primary_failure:{domain:'asset'}},
 {session_id:'C',outcome:'cancelled'}];
 const summary=summarizeCombatLoads(rows);
 assert.equal(summary.eligible,2);assert.equal(summary.entered,1);assert.equal(summary.failed,1);
 assert.equal(summary.admission_success_rate,.5);assert.equal(summary.by_domain.asset,1);
 assert.equal(summary.retry_recovery_rate,.5);assert.equal(percentile([100,300,200],.95),300);
});
test('event sanitizer does not expose URLs, session secrets or raw stacks',()=>{
 const event=sanitizeCombatLoadEvent({event_name:'combat_load.asset_failed',payload:{
  asset_id:'bach-dien:idle',priority:'P0',error_code:'AST_HTTP_ERROR',http_status:404,
  url:'https://private.example/token=secret',access_token:'supersecret',stack:'secret stack'}});
 assert.equal(event.payload.asset_id,'bach-dien:idle');
 assert.equal(event.payload.http_status,404);
 assert.equal(JSON.stringify(event).includes('secret'),false);
});
test('battle patch holds the opening scheduler until verified readiness',()=>{
 const fixture='  function __hvNotifyBattleReady(){\n return true;\n }\n  function beginBattle() {\n    sleep(TIMING.battleOpening, battleId).then((active) => { if (active) void advanceTurn(); });\n  }';
 const output=patchCombatLoadingBattle(fixture,'const runtimeIsHere=true;');
 assert.match(output,/window\.__HV_COMBAT_LOAD_GATE\?\.arm\(battleId\)/);
 assert.match(output,/!window\.__HV_COMBAT_LOAD_GATE\?\.ready/);
 assert.match(output,/runtimeIsHere=true/);
 assert.equal(patchCombatLoadingBattle(output,'another'),output,'patch is idempotent');
});
test('host patch requires child admission evidence before hiding loading veil',()=>{
 const fixture='</head>    <div class="hv-battle-loading" id="hvBattleLoading">Đang tải…<span></span></div>\n  let activeBattle = null;\n    const serializedBattleConfig = JSON.stringify(battleConfig);\n  function closeOverlay() {\n    if (message.type === "battle-ready") {';
 const html=patchCombatLoadingHost(fixture,'window.__HV_COMBAT_LOADING={};');
 assert.match(html,/isReady\(activeBattle\.sessionId\)/);
 assert.match(html,/window\.__HV_COMBAT_LOADING\?\.enter\(\)/);
 assert.match(html,/id="hvClMeter"/);
 assert.match(html,/font-size:0!important/,'host legacy text node must be invisible above loading card');
 assert.match(html,/type="button" id="hvClRetry"/);
 assert.match(html,/type="button" id="hvClBack"/);
});
test('final build keeps original game and includes review dashboard and gate',()=>{
 if(!existsSync(new URL('../dist/battle.html',import.meta.url)))return;
 const battle=readFileSync(new URL('../dist/battle.html',import.meta.url),'utf8'),
 host=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(battle,/HV_COMBAT_LOADING_REVIEW_V1/);
 assert.match(battle,/__HV_COMBAT_LOAD_GATE/);
 assert.match(host,/hv-combat-loading-review-style/);
 assert.match(host,/id="hvClPercent"/);
 assert.match(host,/postMessage/);
});
