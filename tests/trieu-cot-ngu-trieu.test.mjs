import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tests/fixtures/trieu-cot-vfx-baseline.json'),after=json('assets/characters/trieu-cot-ba-bong/hero.json');
const u0=before.battle.actions.ultimate,u1=after.battle.actions.ultimate,pack=json(after.vfxMeta),body=json('assets/characters/trieu-cot-ba-bong/runtime-meta.json').clips;
const root='assets/vfx/trieu-cot-ba-bong/',hash=x=>createHash('sha256').update(x).digest('hex');
const clipMap=Object.fromEntries(Object.entries(pack.clips).map(([k,c])=>[k,{...c,pages:[{src:root+c.file,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]}]));
test('only ultimate appearance changes: original 200% AOE, one native marker and exact stage, kit, body, SFX',()=>{
 const A=structuredClone(after),B=structuredClone(before);
 for(const x of [A,B]){delete x.battle.actions.ultimate.acting;delete x.battle.actions.ultimate.cinematic;}
 assert.deepEqual(A,B);assert.deepEqual(u1.hits,[2410]);assert.equal(u1.release,2010);assert.equal(u1.recovery,4032);assert.equal(u1.vfxEnd,4032);
 assert.equal(after.kit.ultimate.fx.power,2);assert.equal(after.kit.ultimate.cost,60);assert.match(after.kit.ultimate.desc,/45%/);assert.match(after.kit.ultimate.desc,/20%/);
 for(const k of ['dim','zoom','slowmo','sweep','strike','linger','wash'])assert.deepEqual(u1.cinematic[k],u0.cinematic[k],k);
 assert.equal(u1.cinematic.impact.flash,0);assert.equal(u1.acting.nativeBody,true);assert.equal(u1.acting.completeReplacement,true);assert.equal(u1.acting.readStage,true);
 const timing=json('src/runtime/vfx-timing.json');assert.deepEqual(timing.heroes['trieu-cot-ba-bong'],{basic:'original',lead:'original'});assert.equal(timing.defaults.ultimate,1800);
 const g=vm.createContext({VFX_TIMING:timing});vm.runInContext(read('src/runtime/vfx-clock.js'),g);
 for(const speed of [1,2,3]){
  const clockOf=u=>({...g.makeVfxClock('trieu-cot-ba-bong','ultimate',u.release,u.vfxEnd,speed,u.vfxEnd-u.release),slow:u.cinematic.slowmo});
  for(const at of [u1.release,...u1.hits,u1.recovery])assert.equal(g.vfxClockWall(clockOf(u0),at),g.vfxClockWall(clockOf(u1),at));
 }
 const runtime=read('src/runtime/authored-hero.js');assert.ok(runtime.includes('if(st.nativeBody)return false;'));assert.ok(runtime.includes('info.releaseScenePages?.();'));
 assert.ok(runtime.includes('!info.stagePlan)info.stagePlan=authoredStagePlan(spec,u,victims,def.clips[spec.area.vfx])'));assert.ok(read('battle.html').includes(JSON.stringify(u1.acting)));
});
test('exact concept atlas bytes, transparent edges and no near-white; complete old + new cast under 28 MiB',async()=>{
 let size=body.ultimate.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4/2**20,0);
 for(const key of new Set([u1.area.vfx,u1.cinematic.sweep.clip,u1.cinematic.linger.clip,u1.cinematic.strike.clip])){const c=pack.clips[key];size+=c.atlasWidth*c.atlasHeight*4/2**20;}
 for(const key of u1.acting.sprites){
  const c=pack.clips[key],raw=readFileSync(new URL('../'+root+c.file,import.meta.url));assert.equal(hash(raw),c.sha256);assert.ok(c.file.endsWith(c.sha256.slice(0,8)+'.webp'));const mb=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(mb<=12);size+=mb;
  const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);
  for(let i=0;i<c.frames;i++){let ink=0;const X=i%c.cols*c.cellW,Y=Math.floor(i/c.cols)*c.cellH;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const off=((Y+y)*info.width+X+x)*4,a=data[off+3];
    if(x===0||x===c.cellW-1||y===0||y===c.cellH-1)assert.equal(a,0,key+' alpha edge');if(a>=8)ink++;
    if(a>=128)assert.ok(Math.min(data[off],data[off+1],data[off+2])<=200,key+' near-white');}
   assert.ok(ink>20,key+' nonempty cell '+i);
  }
 }
 assert.ok(size<=28,'total bounded cast '+size.toFixed(3)+' MiB');console.log('TC_CAST_MIB',size);
 for(const c of u1.sfx){assert.equal(before.sfx[c.cue],after.sfx[c.cue]);assert.ok(existsSync(new URL('../assets/audio/sfx/'+after.sfx[c.cue],import.meta.url)));}
});
function scope(slots=[0,1,2,3,4,5],team=1,reduced=false){
 const units=slots.map(i=>({id:'foe'+i,slot:i,hp:90000,x:team===1?240+(i>2?78:0):260-(i>2?78:0),y:320+(i%3)*143,h:95}));
 const g=vm.createContext({Math,Number,Map,Set,Array,Object,String,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:reduced,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>units.find(u=>u.id===id)});
 g.window=g;for(const k of ['numpy-rng.js','authored-hero.js','ult-acting.js','ult-painters.js'])vm.runInContext(read('src/runtime/'+k),g);
 g.authoredBodyHeight=u=>u.h||95;
 const actor={id:'me',x:team===1?110:390,y:410,h:95,team},native=g.authoredStagePlan(u1,actor,units,pack.clips[u1.area.vfx]);
 const hitPlan=native.hits.map(h=>({at:h.at,index:h.i,targets:[h.id]}));
 const ringPieces=native.spawns.filter(q=>q.move?.kind==='converge').map(q=>({t:q.t,x:q.x,y:q.y,x0:q.move.x0,y0:q.move.y0,start:q.move.from,end:q.move.to,size:q.size,mirror:q.mirror}));
 const P=vm.runInContext('ULT_PAINTERS["trieu-cot-ngu-trieu"]',g);return {g,hitPlan,ringPieces,P,units,actor};
}
test('complete decode fallback is atomic for every missing sprite, missing painter, and over-budget; original strike/sweep/linger/area retained',()=>{
 const {g}=scope(),def={clips:clipMap},orig=JSON.stringify(u1);
 let missing=null;g.authoredPage=(d,key,i)=>({complete:key!==missing,naturalWidth:key!==missing?100:0});
 let x=g.authoredCompleteSceneSpec(def,u1,false);assert.equal(x.acting,u1.acting);assert.equal(x.cinematic.sweep,undefined);assert.equal(x.cinematic.strike,undefined);assert.deepEqual(x.cinematic.linger,u0.cinematic.linger);assert.equal(x.cinematic.wash.ground,.075);assert.equal(x.cinematic.dim.alpha,.25);
 for(missing of u1.acting.sprites){x=g.authoredCompleteSceneSpec(def,u1,false);assert.equal(x.acting,undefined);assert.deepEqual(x.cinematic,u1.cinematic);assert.equal(x.area,u1.area);assert.equal(x.hits,u1.hits);}
 missing=null;x=g.authoredCompleteSceneSpec(def,u1,true);assert.equal(x.acting,undefined);
 x=g.authoredCompleteSceneSpec(def,{...u1,acting:{...u1.acting,painter:'missing'}},false);assert.equal(x.acting,undefined);
 assert.equal(JSON.stringify(u1),orig,'manifest must not be mutated');
 assert.equal(g.authoredCompleteSceneSpec(def,u0,false),u0,'non-opt-in unchanged');
});
function frame(P,hitPlan,ringPieces,units,actor,t,low=false){
 const draws=[];const L=units.map((u,n)=>({...u,u,n,row:u.slot%3,col:u.slot>=3?1:0}));
 const A={age:t,H:95,L,hitPlan,ringPieces,view:[0,500],friends:()=>[],k:(a,b)=>Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a))),r:(i,s)=>{const x=Math.sin(i*12.1+s*31.1)*14753;return x-Math.floor(x);},low,X:x=>x,Y:y=>y,P:()=>({x:actor.x,y:actor.y}),spr(k,f,x,y,h,o){assert.ok(pack.clips['vfx-ult-'+k],k);assert.ok([f,x,y,h,o.a??1].every(Number.isFinite),k);assert.ok(h>0&&f>=0&&f<pack.clips['vfx-ult-'+k].frames,k);if((o.a??1)>.004)draws.push({k,f,x,y,h,o});}};
 for(const z of ['floor','mid','over'])P[z](A);return draws;
}
for(const slots of [[0,1,2,3,4,5],[1,4],[5]])for(const team of [1,2])for(const reduced of [false,true])test('native ring convergence and finite read-only paint: '+slots.join(',')+' team='+team+' reduced='+reduced,()=>{
 const {hitPlan,ringPieces,P,units,actor}=scope(slots,team,reduced),orig=JSON.stringify([units,actor]);
 assert.deepEqual(Array.from(hitPlan.flatMap(h=>h.targets)).sort(),units.map(x=>x.id).sort());assert.equal(hitPlan.length,slots.length);
 assert.equal(ringPieces.length,5);assert.deepEqual(Array.from(ringPieces,v=>v.t),[2450,2490,2530,2570,2610]);
 assert.equal(new Set(ringPieces.map(v=>v.x0.toFixed(3)+','+v.y0.toFixed(3))).size,5);
 const draw=t=>frame(P,hitPlan,ringPieces,units,actor,t,reduced);
 assert.ok(draw(2360).filter(x=>x.k==='tc-owner-wave').length>=3,'source curls readable');
 assert.ok(draw(2500).some(x=>x.k==='tc-owner-crash'));
 assert.ok(draw(2720).some(x=>x.k==='tc-owner-hand'));
 assert.ok(!draw(Math.min(...hitPlan.map(x=>x.at))-1).some(x=>x.k==='tc-spray'||x.k==='tc-bonechip'),'no fake early target strike');
 for(let t=0;t<=4032;t+=19)for(const d of draw(t))assert.ok(d.o.a>=0&&d.o.a<=1);
 assert.equal(draw(4032).length,0);assert.equal(JSON.stringify([units,actor]),orig);
});
for(const rng of [0,.99])test('native confusion chance and slow remain tied to each actual successful single impact rng='+rng,()=>{
 const H=(key,team,slot)=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:90000,maxHp:90000,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:10000,statuses:[]});
 const e=createSplusCombat({units:[H('trieu_cot_ba_bong',1,0),H('a',2,0),H('b',2,1)],rng:()=>rng});e.start();
 const c=e.act('1:trieu_cot_ba_bong','ultimate','2:a',{deferAuthored:true});assert.ok(c.ok);assert.ok(!e.hasStatus('2:a','confusion'));
 for(const t of ['2:a','2:b'])e.resolveAuthoredImpact('1:trieu_cot_ba_bong',c.castId,t,0);
 e.finishAuthoredCast('1:trieu_cot_ba_bong',c.castId);
 for(const t of ['2:a','2:b']){
  // Source native hit can miss on maximal RNG. In guaranteed-hit case, both effects
  // exist; on high RNG no confusion is awarded.
  assert.equal(e.hasStatus(t,'confusion'),rng===0);
  if(rng===0)assert.ok(e.hasStatus(t,'speedDown'));
  assert.ok(e.events.filter(x=>x.type==='damage'&&x.targetId===t&&x.action==='ultimate'&&!x.secondary).length<=1);
 }
});
