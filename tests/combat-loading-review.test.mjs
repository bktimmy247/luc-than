import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {classifyCombatLoadFailure,percentile,summarizeCombatLoads,sanitizeCombatLoadEvent} from '../src/combat-domain/combat-loading-metrics.mjs';
import {patchHotBattle} from '../scripts/game-hot-boot-v1.mjs';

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
test('hot-start battle patch disables auto-battle at first game load',()=>{
 const fixture=[
 "  const EMBEDDED = Boolean(EMBED_CONFIG.embedded) || new URLSearchParams(location.search).get('embedded') === '1';",
 '  const REFERENCE_SIMPLE = Boolean(EMBED_CONFIG.referenceSimple);',
 '  const EMBED_TIMING_SCALE = Number.isFinite(Number(EMBED_CONFIG.timingScale))',
 '  const HERO_POOL = Array.isArray(EMBED_CONFIG.heroPool)',
 '    if (EMBED_CONFIG.autoStart || EMBEDDED) {',
 '  if (EMBEDDED) {',
 '    if(STATUS_ICON_QA)__hvNotifyBattleReady();'
 ].join('\n');
 const patched=patchHotBattle(fixture,'window.__HV_HOT_RUNTIME={};');
 assert.match(patched,/const __HV_BOOT_ONLY=/);
 assert.match(patched,/let REFERENCE_SIMPLE/);
 assert.match(patched,/let EMBED_TIMING_SCALE/);
 assert.match(patched,/let HERO_POOL/);
 assert.match(patched,/!__HV_BOOT_ONLY &&/);
 assert.match(patched,/window.__HV_HOT_RUNTIME/);
 assert.equal(patchHotBattle(patched,'another'),patched,'idempotent');
});
test('review build only warms once; no legacy per-encounter gate',()=>{
 if(!existsSync(new URL('../dist/battle.html',import.meta.url)))return;
 const battle=readFileSync(new URL('../dist/battle.html',import.meta.url),'utf8'),
 host=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(battle,/HV_HOT_START_ONCE_V1/);
 assert.match(battle,/__HV_HOT_RUNTIME/);
 assert.match(battle,/!__HV_BOOT_ONLY && \(EMBED_CONFIG.autoStart \|\| EMBEDDED\)/);
 assert.doesNotMatch(battle,/HV_COMBAT_LOADING_REVIEW_V1/);
 assert.match(host,/hvGameBootCover/);
 assert.match(host,/__HV_HOT_BOOT/);
 assert.match(host,/type:'battle-activate'/);
 assert.doesNotMatch(host,/hv-combat-loading-review-style/);
 assert.doesNotMatch(host,/__HV_COMBAT_LOADING\?\.begin/);
 assert.match(host,/battle-warm-ready/);
});
test('hot starter never destroys the resident iframe between matches',()=>{
 const host=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(host,/typeof __hvHotController!=="undefined" && __hvHotController\?\.enabled/);
 assert.match(host,/if\(!__hvHotController.activate\(battleConfig\)\)/);
 assert.match(host,/loading.hidden = __hvHotController.enabled/);
 assert.match(host,/frame\.src=hotUrl\+'&boot='/);
});
