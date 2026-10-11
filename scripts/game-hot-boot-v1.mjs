import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Review-only: replaces per-encounter loading with one startup prewarm.
// Runs last, after seamless-entry/protocol and native caches.
const BOOT_MARKER='/* HV_HOT_START_ONCE_V1 */';
function once(source,needle,replacement,label){
 const count=source.split(needle).length-1;
 if(count!==1)throw Error('Hot-start anchor '+label+' expected once, got '+count);
 return source.replace(needle,()=>replacement);
}
export function patchHotBattle(input,hotCode){
 if(input.includes(BOOT_MARKER))return input;
 let s=input;
 s=once(s,
 "  const EMBEDDED = Boolean(EMBED_CONFIG.embedded) || new URLSearchParams(location.search).get('embedded') === '1';",
 "  const EMBEDDED = Boolean(EMBED_CONFIG.embedded) || new URLSearchParams(location.search).get('embedded') === '1';\n  const __HV_BOOT_ONLY=new URLSearchParams(location.search).get('warm')==='1';",
 'warm flag');
 for(const name of ['REFERENCE_SIMPLE','EMBED_TIMING_SCALE','HERO_POOL']){
  const declaration=new RegExp('\\b(?:const|let)\\s+'+name+'\\s*=', 'g');
  const matches=[...s.matchAll(declaration)];
  if(matches.length!==1)throw Error('Hot-start declaration '+name+': '+matches.length+' matches');
  s=s.replace(matches[0][0],matches[0][0].replace(/^const/,'let'));
 }
 s=once(s,'    if (EMBED_CONFIG.autoStart || EMBEDDED) {',
 '    if (!__HV_BOOT_ONLY && (EMBED_CONFIG.autoStart || EMBEDDED)) {','disable auto battle at initial load');
 const final="  if (EMBEDDED) {\n    if(STATUS_ICON_QA)__hvNotifyBattleReady();";
 s=once(s,final,BOOT_MARKER+'\n'+hotCode+'\n'+final,'final battle boot');
 return s;
}
const style=[
'<style id="hv-hot-start-style">',
'#hvGameBootCover{position:fixed;inset:0;z-index:1500000;display:grid;place-items:center;padding:22px;background:radial-gradient(circle at 50% 22%,#19423c 0,#061719 64%,#031011 100%);color:#f4e9ce;text-align:center;font:15px/1.5 system-ui,-apple-system,sans-serif}',
'#hvGameBootCover[hidden]{display:none!important}',
'.hv-game-boot-inner{width:min(420px,100%);padding:30px 16px;box-sizing:border-box}',
'.hv-game-boot-kicker{font-size:12px;letter-spacing:.23em;color:#e3bc75}',
'.hv-game-boot-inner h1{font:700 clamp(27px,6vw,40px)/1.3 Georgia,serif;color:#f2d494;margin:14px 0}',
'.hv-game-boot-orb{width:65px;height:65px;margin:25px auto;border:3px solid rgba(217,178,106,.2);border-top-color:#f4d49a;border-radius:50%;animation:hvGameBootSpin .9s linear infinite}',
'.hv-game-boot-inner p{color:#e5d6b4;margin:8px auto 22px;max-width:320px}',
'#hvGameBootRetry{background:#335849;color:#fef0c6;border:1px solid #d7af63;border-radius:11px;min-height:46px;min-width:166px;font-size:15px}',
'#hvGameBootRetry[hidden]{display:none!important}',
'.hv-game-boot-failed .hv-game-boot-orb{animation:none;border-color:#d58b75}',
'@keyframes hvGameBootSpin{to{transform:rotate(360deg)}}',
'@media(prefers-reduced-motion:reduce){.hv-game-boot-orb{animation:none;border-color:#d7af63}}',
'</style>'].join('\n');
export function patchHotHost(input,hostCode){
 if(input.includes('id="hv-hot-start-style"'))return input;
 let s=input;
 s=once(s,'</head>',style+'</head>','host style');
 s=once(s,'  let activeBattle = null;',
 '  let activeBattle = null;\n'+hostCode+'\n','start warm frame once');
 s=once(s,'  function openIntegratedBattle() {\n    if (!S.deploy || activeBattle) return;',
 '  function openIntegratedBattle() {\n    if (__hvHotController.enabled && !__hvHotController.ready){\n      __hvHotController.showError("Hệ thống chiến đấu chưa sẵn sàng. Hãy tải lại game.");\n      return;\n    }\n    if (!S.deploy || activeBattle) return;','click precondition');
 s=once(s,'    loading.hidden = false;\n    loading.firstChild.textContent = "Đang tải…";',
 '    loading.hidden = __hvHotController.enabled;\n    loading.firstChild.textContent = "Đang tải…";','suppress combat veil');
 s=once(s,'    overlay.classList.add("is-open", "is-loading");',
 '    overlay.classList.add("is-open");\n    overlay.classList.toggle("is-loading",!__hvHotController.enabled);','instant stage reveal');
 s=once(s,'    if (window.parent !== window) {\n      window.name = ',
 '    if (__hvHotController.enabled) {\n      if(!__hvHotController.activate(battleConfig)) abortIntegratedBattle("campaign");\n      return;\n    }\n    if (window.parent !== window) {\n      window.name = ','in-memory activation');
 // Retain the canonical close owner: audio cancellation and host image/atlas
 // restoration must run even when the battle document itself remains resident.
 s=once(s,'    frame.src = "about:blank";',
 '    if(!__hvHotController.enabled) frame.src = "about:blank";','retain resident document');
 s=once(s,'frame.contentWindow?.HonVietSfx?.dispose();',
 'if(__hvHotController.enabled) frame.contentWindow?.HonVietSfx?.endBattle(); else frame.contentWindow?.HonVietSfx?.dispose();','retain reusable child audio');
 s=once(s,'  function closeOverlay() {',
 `  function closeOverlay() {
    if(__hvHotController.enabled){
      const sessionId=__hvHotController.inspect().lastActivation?.sessionId;
      if(sessionId)frame.contentWindow?.postMessage({source:'hon-viet-parent',type:'battle-suspend',payload:{sessionId}},location.origin);
    }`,'suspend settled encounter');
 s=once(s,"  function abortIntegratedBattle(target='hub') {\n    if (!activeBattle) return;",
 "  function abortIntegratedBattle(target='hub') {\n    if (!activeBattle) return;\n    if(__hvHotController.enabled){\n      frame.contentWindow?.postMessage({source:'hon-viet-parent',type:'battle-suspend',payload:{sessionId:activeBattle.sessionId}},location.origin);\n    }",'safe suspend on abort');
 s=once(s,
 'const TYPES=new Set(["battle-ready","battle-result","battle-nav","battle-abort","battle-preset-save","battle-preset-apply","battle-tactics-change","battle-build-change","battle-roster-change"]);',
 'const TYPES=new Set(["battle-ready","battle-result","battle-nav","battle-abort","battle-preset-save","battle-preset-apply","battle-tactics-change","battle-build-change","battle-roster-change","battle-warm-ready","battle-warm-failed","battle-hot-error"]);',
 'canonical bridge whitelist');
 return s;
}
export function installGameHotBoot(root){
 const out=join(root,'dist'),battle=join(out,'battle.html'),host=join(out,'index.html');
 writeFileSync(battle,patchHotBattle(readFileSync(battle,'utf8'),readFileSync(join(root,'src/runtime/battle-hot-shell-v1.js'),'utf8')));
 writeFileSync(host,patchHotHost(readFileSync(host,'utf8'),readFileSync(join(root,'src/runtime/game-hot-boot-host-v1.js'),'utf8')));
}

