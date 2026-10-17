import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {patchHotHost} from '../scripts/game-hot-boot-v1.mjs';

function closeSource(){
 const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 let close=source.slice(source.indexOf('  function closeOverlay() {'),source.indexOf('  function finishIntegratedBattle(payload) {'));
 // Existing audio and host resource build owners, in production order.
 close=close.replace('  function closeOverlay() {',`  function closeOverlay() {
    window.HonVietSfx?.endBattle();
    window.HonVietAudio?.stopCombat?.();
    window.__HV_RESULT_AUDIO?.stop({keepCurrent:true});
    try { frame.contentWindow?.HonVietAudio?.stopCombat?.(); frame.contentWindow?.HonVietSfx?.dispose(); } catch (_) {}`);
 close=close.replace('    frame.src = "about:blank";',`    frame.src = "about:blank";
    window.__HV_HOST_ATLASES.resume();
    window.__HV_BATTLE_HOST_MEMORY_RESTORE?.();`);
 const fixture=`</head>
  let activeBattle = null;
  function openIntegratedBattle() {
    if (!S.deploy || activeBattle) return;
    loading.hidden = false;
    loading.firstChild.textContent = "Đang tải…";
    overlay.classList.add("is-open", "is-loading");
    if (window.parent !== window) {
      window.name = '';
    }
  }
${close}
  function abortIntegratedBattle(target='hub') {
    if (!activeBattle) return;
  }
const TYPES=new Set(["battle-ready","battle-result","battle-nav","battle-abort","battle-preset-save","battle-preset-apply","battle-tactics-change","battle-build-change","battle-roster-change"]);`;
 const patched=patchHotHost(fixture,'');
 return patched.slice(patched.indexOf('  function closeOverlay() {'),patched.indexOf('  function abortIntegratedBattle'));
}
for(const hot of [true,false])test(`close preserves host cleanup and ${hot?'resident':'cold'} child lifetime`,()=>{
 const calls=[],frame={src:'battle.html?warm=1',dataset:{config:'old'},name:'old',removeAttribute:()=>calls.push('remove'),contentWindow:{
  HonVietAudio:{stopCombat:()=>calls.push('child-audio')},HonVietSfx:{dispose:()=>calls.push('dispose'),endBattle:()=>calls.push('child-end')},
  postMessage:message=>calls.push(message.type)
 }};
 const context={activeBattle:null,__hvHotController:{enabled:hot,inspect:()=>({lastActivation:{sessionId:'match-1'}})},frame,
  location:{origin:'https://game.example'},clearTimeout(){},overlay:{classList:{remove:()=>calls.push('hide')}},loading:{hidden:false},document:{documentElement:{style:{overflow:'hidden'}}},
  window:{HonVietSfx:{endBattle:()=>calls.push('host-end')},HonVietAudio:{stopCombat:()=>calls.push('host-audio')},__HV_RESULT_AUDIO:{stop:()=>calls.push('result-stop')},
  __HV_HOST_ATLASES:{resume:()=>calls.push('resume')},__HV_BATTLE_HOST_MEMORY_RESTORE:()=>calls.push('restore')}};
 vm.runInNewContext(closeSource()+'\ncloseOverlay();',context);
 for(const call of ['host-end','host-audio','result-stop','child-audio','resume','restore','hide'])assert.ok(calls.includes(call),call);
 assert.equal(frame.src,hot?'battle.html?warm=1':'about:blank');
 assert.equal(calls.includes('dispose'),!hot);
 if(hot){assert.ok(calls.includes('child-end'));assert.ok(calls.includes('battle-suspend'));}
});
