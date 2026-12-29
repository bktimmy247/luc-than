import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const hero=json('assets/characters/qua-nhan-khong-mat/hero.json'),spec=hero.battle.actions.ultimate,v=json(hero.vfxMeta),code=read('src/runtime/authored-hero.js');
test('Quả Nhân native skill timing, health effects, original owner art and SFX are unchanged',()=>{
 assert.deepEqual([spec.release,...spec.hits,spec.vfxEnd,spec.recovery],[1210,1610,3370,4032]);assert.equal(hero.battle.tempo.ultimate,1.2);
 assert.equal(hero.kit.ultimate.fx.power,2);assert.equal(hero.kit.ultimate.cost,60);assert.deepEqual(spec.area.stage,{mode:'erupt',impactFrame:18});assert.equal(spec.area.stageVariant.kind,'grow');
 assert.deepEqual(spec.sfx,[{cue:'qua-nhan-khong-mat-ultimate',at:'release',lead:30},{cue:'qua-nhan-khong-mat-ultimate-vfx',at:'release',lead:0},{cue:'qua-nhan-khong-mat-ultimate-hit',at:'hit'}]);
 assert.equal(v.clips['vfx-ultimate'].sha256,'464df7a79a6da91d128f86c210466abb0ddcecc57a37f9e0c5a27df15a2e018c');assert.equal(v.clips['vfx-basic'].sha256,'456dd66d32ae6b36e66c3fc5f1bff78da322b63d8a1f64b57779a0100171fea8');
 assert.deepEqual(json('src/runtime/vfx-timing.json').heroes['qua-nhan-khong-mat'],{basic:'original',lead:'original'});
 assert.equal(spec.cinematic.spectacle.kind,'orchard');assert.equal(spec.cinematic.spectacle.art.length,7);
});
test('Art files exactly correspond to the hashed RGBA atlas; decoded additional <=8 MiB',()=>{
 let bytes=0;for(const key of spec.cinematic.spectacle.art){const c=v.clips[key],b=readFileSync(hero.vfxBase+c.file),h=createHash('sha256').update(b).digest('hex');
 assert.equal(h,c.sha256);assert.ok(c.file.endsWith(h.slice(0,8)+'.webp'));assert.equal(b.length,c.bytes);assert.equal(c.atlasWidth,c.cols*c.cellW);assert.equal(c.atlasHeight,c.rows*c.cellH);assert.ok(c.frames<=c.cols*c.rows);
 bytes+=c.atlasWidth*c.atlasHeight*4;assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20);assert.ok(read('battle.html').includes(c.file));}
 assert.ok(bytes<8*2**20,'decoded '+bytes);
});
function setup({team=1,n=6,small=false,reduced=false,skip=false,missing=false,low=false}={}){
 const defs=Object.fromEntries(Object.entries(v.clips).map(([k,c])=>[k,{...c,pages:[{cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]}]));
 const def={slug:hero.slug,clips:defs},actor={id:'me',team,x:team===1?540:1060,y:460,hp:90000};
 const hits=Array.from({length:n},(_,i)=>({id:'f'+i,i,at:1610+i*150,x:(team===1?1020:580)+(team===1?1:-1)*((i/3)|0)*150,y:325+i%3*170,h:140}));
 const info={actor,def,spec,targets:hits.map(t=>t.id),stagePlan:{hits,hit0:1610,h:140,dir:team===1?1:-1},orchardActive:true};
 const units=[actor,{id:'pal',team,x:team===1?450:1150,y:640,hp:30000}];
 let depth=0,ops=[];
 const sb=vm.createContext({Math,Number,WORLD:{width:1600,height:870},units,REDUCED_MOTION:reduced,__HV_BATTLE_LOW_MEMORY:low,__hvIsSkipping:()=>skip,authoredBodyHeight:()=>140,battleViewportSize:()=>({width:small?320:960,height:small?568:540}),battleWorldCropForViewport:()=>small?{left:310,right:1290,top:30,bottom:860}:{left:0,right:1600,top:0,bottom:870},authoredBackdropImg:(d,k)=>missing&&k==='vfx-orchard-fruit'?null:{},authoredBackdropSm:(x)=>Math.max(0,Math.min(1,x))**2*(3-2*Math.max(0,Math.min(1,x))),authoredBackdropRand:(i,j)=>((Math.sin(i*127.1+j*311.7)*43758.5453)%1+1)%1,authoredBackdropGrade:()=>{},authoredBackdropCell:(K,key,i,x,y,w,h,a)=>{assert.ok(i>=0&&i<defs[key].frames&&[x,y,w,h,a].every(Number.isFinite));assert.ok(w>0&&h>0&&a>=0&&a<=1);ops.push([key,i]);},authoredBackdropSprite:(K,key,i,x,y,w,h,r,a)=>{assert.ok(i>=0&&i<defs[key].frames&&[x,y,w,h,r,a].every(Number.isFinite));assert.ok(w>0&&h>0&&a>=0&&a<=1);ops.push([key,i]);}});
 vm.runInContext(code.slice(code.indexOf("const AUTHORED_ORCHARD_ART="),code.indexOf("function drawAuthoredSpectacle(ctx,info,sp,age,under)")),sb);
 const ctx={save(){depth++},restore(){depth--},translate(x,y){assert.ok(Number.isFinite(x+y))},scale(x,y){assert.ok(Number.isFinite(x+y))},rotate(r){assert.ok(Number.isFinite(r))}};
 return {sb,ctx,info,units,depth:()=>depth,ops};
}
for(const team of [1,2])for(const n of [1,2,6])for(const small of [false,true])test('both planes, material progression, no game-state mutation '+team+'/'+n+'/'+small,()=>{
 const q=setup({team,n,small}),before=JSON.stringify(q.units),plan=JSON.stringify(q.info.stagePlan);let peak=0;
 for(let age=0;age<=4032;age+=14){let k=q.ops.length;q.sb.drawAuthoredOrchard(q.ctx,q.info,age,true);q.sb.drawAuthoredOrchard(q.ctx,q.info,age,false);peak=Math.max(peak,q.ops.length-k);assert.equal(q.depth(),0);}
 assert.ok(peak<145,peak);assert.ok(q.info.orchardRear&&q.info.orchardFront&&q.info.orchardFlights&&q.info.orchardContact&&q.info.orchardHeal);
 assert.ok(q.ops.some(([k,i])=>k==='vfx-ultimate'&&i===18));assert.ok(!q.ops.some(([k,i])=>k==='vfx-ultimate'&&[19,20].includes(i)));assert.ok(q.ops.some(([k])=>k==='vfx-orchard-shards'));
 assert.equal(JSON.stringify(q.units),before);assert.equal(JSON.stringify(q.info.stagePlan),plan);
});
test('skip/reduced/missing art uses original stage; low-memory variant keeps scene',()=>{
 for(const flags of [{skip:true},{reduced:true},{missing:true}]){const q=setup(flags);assert.equal(q.sb.authoredOrchardReady(q.info),false);q.sb.drawAuthoredOrchard(q.ctx,q.info,1610,true);q.sb.drawAuthoredOrchard(q.ctx,q.info,1610,false);assert.equal(q.ops.length,0);}
 const q=setup({low:true});assert.equal(q.sb.authoredOrchardReady(q.info),true);q.sb.drawAuthoredOrchard(q.ctx,q.info,1610,true);q.sb.drawAuthoredOrchard(q.ctx,q.info,1610,false);assert.ok(q.ops.length>0);
});
