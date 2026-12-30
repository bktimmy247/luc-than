import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const slug='khac-an-lao-tuong',hero=JSON.parse(readFileSync('assets/characters/'+slug+'/hero.json')),pack=JSON.parse(readFileSync('assets/vfx/'+slug+'/provenance.json')),body=JSON.parse(readFileSync('assets/characters/'+slug+'/runtime-meta.json'));
const f=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),sha=x=>createHash('sha256').update(x).digest('hex'),key='vfx-ka-full-hybrid',cin=hero.battle.actions.ultimate.cinematic,P=pack.clips[key];
test('complete original canonical asset descriptor, stage waves, old strike and linger, kit and cues lock after removing ONLY additive layers',()=>{
 const h=structuredClone(hero),c=h.battle.actions.ultimate.cinematic;
 assert.equal(hero.sourceId,'hero_splus_khac_an_lao_tuong');assert.equal(c.strike.length,4);assert.deepEqual(c.strike.slice(1).map(s=>s.clip),[key,key,key]);
 c.strike=c.strike[0];delete c.sweep;assert.equal(f(h),'889832b6b02440b2b8d412df7f0712e42d01626b5346a258b81aaf37e31a19a6');
 const d=structuredClone(pack);delete d.clips[key];delete d.source.fullHybridV3;assert.equal(f(d),'1c3c4a2d42c0cc259bd199913c0a6d49a3fde6a20948ef6581a4be280e859269');
 assert.equal(hero.battle.actions.ultimate.release,2822);assert.deepEqual(hero.battle.actions.ultimate.hits,[3222]);assert.equal(hero.battle.actions.ultimate.recovery,4032);
});
test('three added strike roles and directional sweep preserve original old stage, use finite in-bounds exact native painted cells',()=>{
 const [gate,contact,chip]=cin.strike.slice(1);assert.equal(gate.layer,'under');assert.equal(gate.pieces,'one');assert.ok(gate.at<0&&gate.until>hero.battle.actions.ultimate.release);
 assert.equal(contact.at,0);assert.equal(contact.layer,'under');assert.equal(chip.at,0);assert.equal(chip.layer,undefined);
 assert.deepEqual(gate.frames,[0,5]);assert.deepEqual(contact.frames,[6,11]);assert.deepEqual(chip.frames,[12,17]);
 assert.deepEqual(cin.sweep.frames,[18,20]);assert.equal(cin.sweep.clip,key);assert.equal(cin.sweep.lanes,3);
 assert.ok(cin.sweep.to>=hero.battle.actions.ultimate.release&&cin.sweep.from<hero.battle.actions.ultimate.release);
 for(const s of cin.strike.slice(1)){assert.ok(s.frames[1]<P.frames&&s.impact>=s.frames[0]&&s.impact<=s.frames[1]);}
 assert.equal(hero.battle.actions.ultimate.area.stageVariant.kind,'waves');
});
test('exact packed bytes, seven original input pages, one compact atlas; authored budget separately measured from legacy',()=>{
 const raw=readFileSync('assets/vfx/'+slug+'/'+P.file);assert.equal(raw.length,P.bytes);assert.equal(sha(raw),P.sha256);assert.equal(P.sha256,'42355e26804672f81ce0af4a1be1f50796deb7d3a5f7fbe112950d3f0f31af2d');
 assert.equal(P.atlasWidth,P.cols*P.cellW);assert.equal(P.atlasHeight,P.rows*P.cellH);assert.equal(P.frames,21);assert.equal(P.cols*P.rows,21);
 for(const s of pack.source.fullHybridV3.assets)assert.equal(sha(readFileSync(s.file)),s.sha256);
 const b=P.atlasWidth*P.atlasHeight*4,old=['vfx-basic','vfx-ultimate'].reduce((n,k)=>n+pack.clips[k].atlasWidth*pack.clips[k].atlasHeight*4,0),actor=body.clips.ultimate.pages.reduce((n,q)=>n+q.atlasWidth*q.atlasHeight*4,0);
 assert.ok(b<4*2**20&&b+old+actor<=28*2**20);const legacy=13232896;assert.ok(b+old+actor+legacy>28*2**20,'do not misrepresent separate legacy pages as within authored cap');
});
test('canonical fold points at exact new page and retains all old eight legacy asset descriptors',()=>{
 const b=readFileSync('battle.html','utf8'),r=readFileSync('src/runtime/legacy-ult-scene.js','utf8');const table=JSON.parse(b.match(/var AUTHORED_HEROES=(.*);\n/)[1]);assert.equal(Object.keys(table).length,85);
 assert.ok(JSON.stringify(table[hero.sourceId]).includes(P.file));for(const f of ['lu-chip-b184202f.webp','lu-cloud-3ac0bdd1.webp','lu-cracks-b3952f54.webp','lu-dust-f651a262.webp','lu-glow-8949b5f6.webp','lu-light-f7c7642a.webp','lu-print-00112286.webp','lu-seal-9f36f17e.webp'])assert.ok(r.includes(f));
});
test('only a genuinely unavailable scoped optional atlas selects exact old cast-local visual spec; next cast can use full canonical art',async()=>{
 const vm=await import('node:vm'),runtime=readFileSync('src/runtime/authored-hero.js','utf8');
 const helper=runtime.match(/\/\/ KHAC_AN_OPTIONAL_FALLBACK_BEGIN[\s\S]*?\/\/ KHAC_AN_OPTIONAL_FALLBACK_END\n/),invoke=runtime.match(/  \/\/ KHAC_AN_OPTIONAL_SELECT_BEGIN[\s\S]*?  \/\/ KHAC_AN_OPTIONAL_SELECT_END\n/);
 assert.ok(helper&&invoke);assert.equal(sha(runtime.replace(helper[0],'').replace(invoke[0],'')),'f3ca1f91eff5a40ae1b797518e8388c13dc24015ade97e2f4fc7e5b8a6009167','removing only scoped helper and dispatch restores prior shared runtime byte-for-byte');
 assert.ok(runtime.indexOf('await awaitAuthoredClips(def,[spec.clip,...vfxKeys]')<runtime.indexOf(invoke[0]),'only select after bounded native readiness');
 const original=structuredClone(hero.battle.actions.ultimate),def={slug,clips:{[key]:{pages:[{}]}}},snapshot=JSON.stringify(original);let ready=false,requests=0;
 const box=vm.createContext({Array,Object,authoredStrikeList:c=>Array.isArray(c.strike)?c.strike:[c.strike],authoredPage:(d,k,i)=>{assert.equal(d,def);assert.equal(k,key);assert.equal(i,0);requests++;return ready?{complete:true,naturalWidth:1764}:null;},authoredReady:im=>!!im?.complete});
 vm.runInContext(helper[0],box);
 const f=box.authoredKhacFullVisualSpec;
 const fallback=f(def,original,'ultimate');assert.equal(requests,1);assert.notEqual(fallback,original);
 const expected=structuredClone(original);expected.cinematic.strike=expected.cinematic.strike[0];delete expected.cinematic.sweep;
 assert.deepEqual(JSON.parse(JSON.stringify(fallback)),expected,'exact original stage, strike, wash, linger, cues and every other old field');
 assert.equal(JSON.stringify(original),snapshot);assert.deepEqual(f({slug:'other',clips:def.clips},original,'ultimate'),original);assert.equal(f(def,original,'basic'),original);assert.equal(requests,1);
 ready=true;assert.equal(f(def,original,'ultimate'),original,'next cast reattempts and uses ALL native/new layers when ready');assert.equal(requests,2);assert.equal(JSON.stringify(original),snapshot);
 assert.ok(readFileSync('battle.html','utf8').includes(runtime));
});
