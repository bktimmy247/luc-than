import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
test('Lang Nguyet ultimate body uses corrected foot anchor, no scale or idle change',()=>{
 const e=loadAuthoredHeroes(process.cwd()).find(e=>e.hero.slug==='lang-nguyet'),d=battleDescriptor(e);assert.equal(d.clips.ultimate.foot,215.3);assert.equal(d.clips.idle.foot,158.5);assert.equal(d.clips.ultimate.scaleFix,undefined);assert.equal(d.battle.actions.ultimate.clip,'ultimate');
 const s=readFileSync('src/runtime/authored-hero.js','utf8'),a=s.indexOf('function authoredSprite('),b=s.indexOf('function authoredScale(',a);const calls=[],im={complete:true,naturalWidth:1},c={authoredPage:()=>im,authoredReady:()=>true};vm.createContext(c);vm.runInContext(s.slice(a,b)+';globalThis.paint=authoredSprite',c);const ctx={save(){},restore(){},translate(){},scale(){},drawImage(...a){calls.push(a)}};
 c.paint(ctx,d,'ultimate',0,0,0,1,false);assert.equal(calls[0][6],-215.3);assert.equal(calls[0][8],d.clips.ultimate.cellH);
});
