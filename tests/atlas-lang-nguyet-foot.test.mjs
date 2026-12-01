import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
// Owner decision 2026-12-01: the ultimate clip was rendered from a wider camera and drew the body
// at 0.71 of her idle ("bé hơn bình thường"). The foot anchor from PR #466 (215.3) stays; the clip
// now carries scaleFix 1.408 so the ultimate body matches her idle body, feet on the same ground.
test('Lang Nguyet ultimate keeps the merged foot anchor and scales the body back to idle size',()=>{
 const e=loadAuthoredHeroes(process.cwd()).find(e=>e.hero.slug==='lang-nguyet'),d=battleDescriptor(e);assert.equal(d.clips.ultimate.foot,215.3);assert.equal(d.clips.idle.foot,158.5);assert.equal(d.clips.ultimate.scaleFix,1.408);assert.equal(d.battle.actions.ultimate.clip,'ultimate');
 const s=readFileSync('src/runtime/authored-hero.js','utf8'),a=s.indexOf('function authoredSprite('),b=s.indexOf('function authoredScale(',a);const calls=[],im={complete:true,naturalWidth:1},c={authoredPage:()=>im,authoredReady:()=>true};vm.createContext(c);vm.runInContext(s.slice(a,b)+';globalThis.paint=authoredSprite',c);const ctx={save(){},restore(){},translate(){},scale(){},drawImage(...a){calls.push(a)}};
 c.paint(ctx,d,'ultimate',0,0,0,1,false);assert.equal(calls[0][6],-215.3);assert.equal(calls[0][8],d.clips.ultimate.cellH);
 // The battle painter multiplies the drawn scale by authoredClipFix(def,kind); that factor is the
 // clip's idle-parity correction, so the ultimate body grows from the same foot origin.
 const f0=s.indexOf('function authoredClipFix('),f1=s.indexOf('function authoredSpeed(',f0);vm.runInContext(s.slice(f0,f1)+';globalThis.fix=authoredClipFix',c);
 assert.equal(c.fix(d,'ultimate'),1.408);assert.equal(c.fix(d,'idle'),1);
});
