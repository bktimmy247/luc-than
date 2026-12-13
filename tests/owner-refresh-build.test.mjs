import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fillOwnerVisualRuntimeSlot, OWNER_VISUAL_RUNTIME_SLOT} from '../scripts/build/owner-refresh-20261018.mjs';

// Deep-clean P2: the battle-half presentation rewrites of the final owner refresh are
// pre-applied in source battle.html (marker /* OWNER_REFRESH_20261018 */); the production
// readiness seam composition and the slot contract now live in the source itself.
// Keep every strict final-owner anchor in this regression as a source-shape contract,
// including the production seam after battle-instant-skip-v1 (16947b94 Dinh Loi settlement).
const battle=()=>readFileSync(new URL('../battle.html',import.meta.url),'utf8');
const once=(s,t)=>assert.equal(s.split(t).length-1,1,'exactly once: '+t.slice(0,70));

test('final owner seam anchors survive in source battle.html',()=>{
 const src=battle();
 once(src,'__hvActionAssets=await __hvSkipVisualAssets(()=>__hvBattleAssets.prepare(actor,action,target,battleId),battleId);');
 once(src,'function dinhLoiImage(key)');
 once(src,'    if(isDinhLoi(actor)&&action==="basic"){');
 once(src,'    if(isDinhLoi(actor)&&action==="ultimate"){');
 once(src,'    if (action === "basic" && !(isVersionedSkillKit(actor) && isOngPhoCarry(actor))) {');
 once(src,'  async function performAction(actor, action, target) {');
 once(src,'    if((fx.kind==="basicProjectile"||fx.kind==="basicImpact")&&target)drawOwnerDinhAttack(context,DINH_LOI_IMAGES[fx.kind],frame,actor,target);');
 once(src,'    else if(fx.kind==="ultimateVfx"){');
 once(src,'if(!spearAction&&!shadowAction&&!fanAction&&!kyAction&&!linhAction&&!bachAction)triggerImpactPresentation(actor,target,action);');
});

test('final installer composes with production instant-skip readiness owner',()=>{
 const src=battle();
 once(src,'/* OWNER_REFRESH_20261018 */');
 once(src,"const event=eventOverride||ownerRefreshSoundEvent(actor,action)||(action==='ultimate'?'ultimate':action==='skill'?'skill':'basic'); /* OWNER_REFRESH_20261018 */");
 once(src,'__hvActionAssets=await __hvSkipVisualAssets(()=>__hvBattleAssets.prepare(actor,action,target,battleId),battleId);');
 once(src,'const ownerCue=ownerRefreshSoundEvent(actor,action);');
 // New preparation must use the same skip cancellation owner as all other assets.
 once(src,'await __hvSkipVisualAssets(()=>window.HonVietSfx?.prepare(ownerCue,{signal:__hvActionAssets.signal,timeoutMs:2000}),battleId);');
 once(src,OWNER_VISUAL_RUNTIME_SLOT+'\nfunction drawDinhLoiFx(');
 const filled=fillOwnerVisualRuntimeSlot(src);
 assert.ok(!filled.includes(OWNER_VISUAL_RUNTIME_SLOT),'slot consumed exactly once');
 assert.ok(filled.length>src.length,'canonical runtime embedded');
 assert.throws(()=>fillOwnerVisualRuntimeSlot(filled),/slot/,'a filled page cannot be filled again');
});
test('missing or duplicate final readiness owner still fails closed',()=>{
 assert.throws(()=>fillOwnerVisualRuntimeSlot(''),/slot/);
 assert.throws(()=>fillOwnerVisualRuntimeSlot(battle()+'\n'+OWNER_VISUAL_RUNTIME_SLOT),/slot/);
});
test('build fills the owner slot after the persistent-pages owner and installs both owner styles as fragments',()=>{
 const build=readFileSync(new URL('../scripts/build-static.mjs',import.meta.url),'utf8');
 const persistent=build.indexOf('installBattlePersistentPages(root)');
 const word=build.indexOf("fragment: 'owner-refresh-word-mark-head.html'");
 const legacy=build.indexOf("fragment: 'owner-hide-legacy-result-art-body.html'");
 const owner=build.indexOf('installOwnerRefresh(root)');
 assert.ok(persistent>=0&&persistent<word,'persistent pages run before the owner styles');
 assert.ok(word<owner&&legacy<owner,'both owner styles install at the owner-refresh chain position');
});
