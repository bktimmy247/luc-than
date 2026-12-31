import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=p=>createHash('sha256').update(p).digest('hex'),slug='hai-nhan-dong-tu',key='vfx-hn-full-material',h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],body=json('assets/characters/'+slug+'/runtime-meta.json');
const old=structuredClone(h);delete old.battle.actions.ultimate.cinematic.strike;delete old.battle.actions.ultimate.cinematic.sweep;
test('all original canonical hero fields (native eye/orbit, Abyss five art pages, timing, kit, Nộ and SFX) are byte-identical after removing only additive blocks',()=>{
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'b0545068fc5fb328baab2c4a0ae0abccc77bd224591c1efd28f48b84334ae580');
 const p=structuredClone(pack);delete p.clips[key];assert.equal(sha(JSON.stringify(p,null,2)+'\n'),'f4bd2f2196503aa1cce9f1ff576d6fffaec8679ce06958e1ac70dd928326bb6d');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1814,2214,3974,4032]);assert.equal(u.area.stage.mode,'pull');assert.equal(u.area.stageVariant.kind,'orbit');assert.equal(c.backdrop.theme,'abyss');assert.equal(c.backdrop.art.length,5);
 assert.equal(h.sourceId,'hero_splus_hai_nhan_dong_tu');assert.deepEqual(c.strike.map(s=>[s.clip,s.frames,s.layer,s.entry]),[[key,[0,5],'under','pop'],[key,[6,11],'under','rise'],[key,[12,17],undefined,'none']]);assert.equal(c.strike[2].at,0);assert.equal(c.sweep.clip,key);assert.deepEqual(c.sweep.frames,[18,23]);assert.equal(c.sweep.to,u.hits[0]);assert.equal(c.sweep.trail,0);
 const b=read('battle.html'),t=JSON.parse(b.match(/var AUTHORED_HEROES=(.*);\n/)[1]);assert.equal(Object.keys(t).length,89);assert.deepEqual(t[h.sourceId].battle,h.battle);assert.ok(t[h.sourceId].clips[key].pages[0].src.endsWith(a.file));assert.ok(b.includes(read('src/runtime/authored-hero.js')));
});
test('single compact content-hashed atlas plus all old eye, abyss, basic and actor pages <=28MiB',()=>{
 const raw=readFileSync('assets/vfx/'+slug+'/'+a.file);assert.equal(sha(raw),a.sha256);assert.equal(a.sha256,'2229adfdd2778727f57f05e946bf17009879fe9817e6a35d6dc5c015490dfd85');assert.equal(raw.length,a.bytes);assert.equal(a.frames,24);assert.equal(a.cols*a.rows,24);
 assert.equal(a.atlasWidth,a.cols*a.cellW);assert.equal(a.atlasHeight,a.rows*a.cellH);assert.ok(a.file.includes(a.sha256.slice(0,8)));assert.equal(a.atlasWidth*a.atlasHeight*4,4792320);
 for(const k of ['vfx-basic','vfx-ultimate',...c.backdrop.art])assert.equal(sha(readFileSync('assets/vfx/'+slug+'/'+pack.clips[k].file)),pack.clips[k].sha256,k);
 const bytes=p=>p.atlasWidth*p.atlasHeight*4;const total=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+['vfx-basic','vfx-ultimate',...c.backdrop.art,key].reduce((n,k)=>n+bytes(pack.clips[k]),0);assert.ok(total<=28*2**20,'conservative whole cast decoded '+total);assert.equal(a.sourceMaterials[0].sha256,pack.clips['vfx-ultimate'].sha256);
});
test('each new decoded cell contains painted material, no white bright opaque pixels and zero transparent margins',async()=>{
 const sharp=(await import('sharp')).default;const {data,info}=await sharp('assets/vfx/'+slug+'/'+a.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,a.atlasWidth);assert.equal(info.height,a.atlasHeight);
 for(let i=0;i<a.frames;i++){let count=0;const ox=i%a.cols*a.cellW,oy=Math.floor(i/a.cols)*a.cellH;for(let y=0;y<a.cellH;y++)for(let x=0;x<a.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<3||y<3||x>=a.cellW-3||y>=a.cellH-3)assert.equal(data[j+3],0);if(data[j+3]>=128){count++;assert.ok(Math.min(data[j],data[j+1],data[j+2])<=220);}}assert.ok(count>100,'new cell has meaningful opaque volume '+i);}
});
for(const side of ['player','enemy'])for(const n of [1,2,6])test('native actual source plan same old/new and all layered cells finite '+side+'/'+n,()=>{
 const actor={id:'me',team:side,x:side==='player'?520:1080,y:510},foe=side==='player'?'enemy':'player',targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:foe,x:side==='player'?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:'enemy',document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};g.window=g;vm.createContext(g);for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);g.authoredBodyHeight=x=>x.h||150;
 const orig=old.battle.actions.ultimate,oldPlan=g.authoredStagePlan(orig,actor,targets,pack.clips['vfx-ultimate']),stage=g.authoredStagePlan(u,actor,targets,pack.clips['vfx-ultimate']);assert.equal(JSON.stringify(stage),JSON.stringify(oldPlan));assert.equal(stage.spawns.length,4,'original eye + three orbiting pieces');assert.equal(stage.hits.length,n);assert.equal(stage.hits[0].at,2214);
 const art={[key]:{...a,pages:[{}]}},info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100,stagePlan:stage};let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<a.frames);draws.push(f);};const initial=JSON.stringify(stage);
 for(let age=0;age<=4800;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,age);g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,5],[6,11],[12,17],[18,23]])assert.ok(draws.some(f=>f>=lo&&f<=hi),'painted group '+lo);
 assert.equal(JSON.stringify(stage),initial);draws=[];g.drawAuthoredFlourishStrikes(ctx,info,5000,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,5000);g.drawAuthoredFlourishStrikes(ctx,info,5000,'over');assert.equal(draws.length,0);g.__hvIsSkipping=()=>true;g.drawAuthoredFlourishStrikes(ctx,info,2200,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,2100);assert.equal(draws.length,0);
});
