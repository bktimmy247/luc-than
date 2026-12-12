import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
const root=process.cwd();
const hero=loadAuthoredHeroes(root).find(h=>h.hero.slug==='bach-ho-sat-than');
const d=battleDescriptor(hero);
test('ultimate pounces (owner 12/12 "lao đến cắn") and includes Kiếm Thế roar and correctly scaled actor',()=>{
 const a=d.battle.actions.ultimate;
 assert.equal(a.lunge.mode,'pounce');assert.equal(d.clips.ultimate.scaleFix,1.25);
 assert.equal(a.roar.vfx,'vfx-sutu-hong');assert.ok(d.clips[a.roar.vfx]);
 assert.equal(a.area.persistOnDefeat,true);assert.equal(d.clips[a.area.vfx].frameMs,120);
 assert.ok(d.sfxCues.includes('bach-ho-sat-than-sutu-hong'));
});
test('roar is rendered and a defeated target keeps its VFX only when opted in',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8');
 const code=src.slice(src.indexOf('function drawAuthoredHeroVfx('),src.indexOf('// QA probe (read-only)'));
 assert.ok(code.startsWith('function drawAuthoredHeroVfx'));
 const calls=[];const actor={id:'a',x:10,y:20,team:'player'};const target={id:'t',x:30,y:40,hp:0};
 const spec={release:0,vfxEnd:3000,hits:[500],roar:{vfx:'roar',at:0,scale:1},area:{vfx:'impact',scale:1,persistOnDefeat:true}};
 const context={authoredBursts:[],authoredActions:[{battleId:1,start:0,speed:1,def:{clips:{roar:{frames:10,frameMs:60},impact:{frames:10,frameMs:60}}},spec,actor,targets:['t']}],state:{battleId:1},getUnit:()=>target,authoredBodyHeight:()=>100,authoredVfxFitX:(def,key,x)=>x,drawAuthoredVfxClip:(...args)=>calls.push(args[2]),TEAM_ENEMY:'enemy'};
 vm.runInNewContext(code+'\ndrawAuthoredHeroVfx({},100)',context);
 assert.deepEqual(calls,['roar','impact']);
 calls.length=0;spec.area.persistOnDefeat=false;
 vm.runInNewContext(code+'\ndrawAuthoredHeroVfx({},100)',context);
 assert.deepEqual(calls,['roar']);
});
