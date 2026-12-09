import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {execFileSync} from 'node:child_process';
import {patchBattleHitFeedback} from '../scripts/battle-hit-feedback-v1.mjs';
const runtime=readFileSync('src/runtime/battle-hit-feedback.js','utf8');
test('shared installer replaces the real legacy floater and shadow owners once; missing anchors fail closed',()=>{
  const dir=mkdtempSync(join(tmpdir(),'hit-feedback-'));
  try{
    mkdirSync(join(dir,'dist'));
    writeFileSync(join(dir,'dist/battle.html'),readFileSync('battle.html'));
    // S6-K1: battle-defeat-exit-v1 is folded into source battle.html, so the defeat
    // visibility guard is already present exactly once (was staged here before the fold).
    // This is NOT a replacement full build or playable game fixture.
    let html=readFileSync(join(dir,'dist/battle.html'),'utf8');
    assert.equal(html.split('if (!unit || (unit.hp <= 0 && !defeatState(unit, time).visible)) return;').length-1,1);
    const patched=patchBattleHitFeedback(html,runtime);
    assert.equal(patchBattleHitFeedback(patched,runtime),patched);
    assert.equal(patched.split('drawBattleFootShadow(context,unit,time);').length-1,1);
    assert.equal(patched.includes('37 * depthScale, 12 * depthScale'),false);
    assert.match(patched,/updateBattleHitFloater\(floater,delta\)/);
    for(const match of patched.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
    // S6-K1: idempotence guard now short-circuits on the folded marker, so the fail-closed
    // check simulates the pre-fold document (marker stripped + floater anchor renamed).
    const preFold=html.replace('/* HV_BATTLE_HIT_FEEDBACK_V1 */','').replace('function addFloater','function renamedFloater');
    assert.throws(()=>patchBattleHitFeedback(preFold,runtime),/owner missing/);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
