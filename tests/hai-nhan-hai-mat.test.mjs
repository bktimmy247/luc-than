// One native hit per enemy, exact real once-per-cast drain/gain, original abyss and action clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tests/fixtures/hai-nhan-vfx-baseline.json'),after=json('assets/characters/hai-nhan-dong-tu/hero.json');
const u0=before.battle.actions.ultimate,u1=after.battle.actions.ultimate,pack=json(after.vfxMeta),body=json('assets/characters/hai-nhan-dong-tu/runtime-meta.json').clips;
const hash=x=>createHash('sha256').update(x).digest('hex');
test('only presentation changes. AOE 100% on the single native marker, original 60 Nộ cost, −10 enemies/+8 allies, body, all other logic intact',()=>{
 const A=structuredClone(after),B=structuredClone(before);
 for(const x of [A,B]){delete x.battle.actions.ultimate.acting;delete x.battle.actions.ultimate.cinematic;}
 assert.deepEqual(A,B);assert.deepEqual(u1.hits,[2214]);assert.equal(u1.release,1814);assert.equal(u1.recovery,4032);assert.equal(u1.vfxEnd,3974);
 assert.equal(after.kit.ultimate.fx.power,1);assert.equal(after.kit.ultimate.cost,60);
 // The exact original abyss backdrop stays visible behind the new water floor.
 assert.deepEqual({...u1.cinematic.backdrop,ground:u0.cinematic.backdrop.ground},u0.cinematic.backdrop);assert.equal(u1.cinematic.backdrop.ground,.22);assert.deepEqual(u1.cinematic.dim,u0.cinematic.dim);
 assert.deepEqual(u1.cinematic.slowmo,u0.cinematic.slowmo);assert.deepEqual(u1.cinematic.zoom,u0.cinematic.zoom);
 assert.equal(u1.cinematic.impact.flash,0);assert.equal(u1.acting.nativeBody,true);assert.equal(u1.acting.replaceArea,true);assert.equal(u1.acting.readStage,true);assert.equal(u1.acting.backdropBelowFloor,true);
 const timing=json('src/runtime/vfx-timing.json');
 assert.deepEqual(timing.heroes['hai-nhan-dong-tu'],{basic:'original',lead:'original'});assert.equal(timing.defaults.ultimate,1800);
 const g=vm.createContext({VFX_TIMING:timing});vm.runInContext(read('src/runtime/vfx-clock.js'),g);
 for(const speed of [1,2,3]){
  const clockOf=u=>({...g.makeVfxClock('hai-nhan-dong-tu','ultimate',u.release,u.vfxEnd,speed,u.vfxEnd-u.release),slow:u.cinematic.slowmo});
  for(const at of [u1.release,...u1.hits,u1.recovery])assert.equal(g.vfxClockWall(clockOf(u0),at),g.vfxClockWall(clockOf(u1),at));
 }
 const runtime=read('src/runtime/authored-hero.js');assert.ok(runtime.includes("if(st.nativeBody)return false;"));
 assert.ok(runtime.includes("if(kind==='ultimate'&&!spec.acting?.replaceArea&&typeof legacyUltScene"));
 assert.ok(runtime.includes('!info.stagePlan)info.stagePlan=authoredStagePlan(spec,u,victims,def.clips[spec.area.vfx])'));
 assert.ok(read('src/runtime/ult-acting.js').includes('info.stagePlan||p.previewStage')); // explicit opt-in only
 assert.ok(read('battle.html').includes(JSON.stringify(u1.acting)));
});
test('all new atlas cells are non-empty, content hashed and have transparent outer edges and no white frame; full conservative cast under 28 MiB',async()=>{
 let size=0;for(const p of body.ultimate.pages)size+=p.atlasWidth*p.atlasHeight*4/2**20;
 for(const key of [u1.area.vfx,...u1.cinematic.backdrop.art]){const c=pack.clips[key];size+=c.atlasWidth*c.atlasHeight*4/2**20;}
 for(const key of u1.acting.sprites){
  const c=pack.clips[key],p=new URL('../'+after.vfxBase+c.file,import.meta.url),raw=readFileSync(p);
  assert.equal(hash(raw),c.sha256);assert.ok(c.file.endsWith(c.sha256.slice(0,8)+'.webp'));const mb=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(mb<=12);size+=mb;
  const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);
  for(let i=0;i<c.frames;i++){let ink=0;const X=i%c.cols*c.cellW,Y=Math.floor(i/c.cols)*c.cellH;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const off=((Y+y)*info.width+X+x)*4,a=data[off+3];
    if(x===0||x===c.cellW-1||y===0||y===c.cellH-1)assert.equal(a,0,key+' alpha edge');if(a>=8)ink++;
    if(a>=128)assert.ok(Math.min(data[off],data[off+1],data[off+2])<=200,key+' near-white');}
   assert.ok(ink>20,key+' nonempty cell '+i);
  }
 }
 assert.ok(size<=28,'full concurrent cast '+size.toFixed(3)+' MiB');
 for(const c of u1.sfx){assert.equal(before.sfx[c.cue],after.sfx[c.cue]);assert.ok(existsSync(new URL('../assets/audio/sfx/'+after.sfx[c.cue],import.meta.url)));}
});
function scope(slots,reduced=false){
 const units=slots.map(i=>({id:'foe'+i,slot:i,hp:90000,x:240+(i>2?78:0),y:320+(i%3)*143,h:95}));
 const g=vm.createContext({Math,Number,Map,Set,Array,Object,String,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:reduced,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>units.find(u=>u.id===id)});
 g.window=g;vm.runInContext(read('src/runtime/authored-hero.js'),g);vm.runInContext(read('src/runtime/ult-painters.js'),g);
 g.authoredBodyHeight=u=>u.h||95;
 const actor={id:'me',x:110,y:410,h:95,team:1},basePlan=g.authoredHitPlan(u1,units.map(u=>u.id));
 assert.deepEqual(Array.from(basePlan[0].targets),units.map(u=>u.id));
 const native=g.authoredStagePlan(u1,actor,units,pack.clips[u1.area.vfx]);
 const hitPlan=native.hits.map(h=>({at:h.at,index:h.i,targets:[h.id]}));
 const P=vm.runInContext('ULT_PAINTERS["hai-nhan-hai-mat"]',g);return {hitPlan,P,units};
}
function frame(P,hitPlan,units,t){
 const draws=[];const L=units.map((u,n)=>({...u,u,n,row:u.slot%3,col:u.slot>=3?1:0}));
 const A={age:t,H:95,L,hitPlan,view:[0,500],friends:()=>[{x:110,y:410,h:95},{x:65,y:550,h:90}],k:(a,b)=>{const v=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)));return v*v*(3-2*v);},r:(i,s)=>{const x=Math.sin(i*12.1+s*31.1)*14753;return x-Math.floor(x);},low:false,X:x=>x,Y:y=>y,P:(ref,dx=0,dy=0)=>({x:110+dx*95,y:410+dy*95}),dot(...v){assert.ok(v.slice(0,3).every(Number.isFinite));},spr(k,f,x,y,h,o){assert.ok(pack.clips['vfx-ult-'+k],k);assert.ok([f,x,y,h,o.a??1].every(Number.isFinite),k);assert.ok(h>0&&f>=0&&f<pack.clips['vfx-ult-'+k].frames,k);if((o.a??1)>.004)draws.push({k,f,x,y,h,o});}};
 for(const z of ['floor','mid','over'])P[z](A);return draws;
}
test('native authored energy effect fires once, on the first actually resolved hit, across all living enemies and allies',()=>{
 const H=(key,team,slot,energy)=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:90000,maxHp:90000,atk:1000,def:200,speed:100,energy,crit:0,accuracy:10000,statuses:[]});
 const e=createSplusCombat({units:[H('hai_nhan_dong_tu',1,0,100),H('ally',1,1,20),H('a',2,0,40),H('b',2,1,40)],rng:()=>.5});e.start();
 const c=e.act('1:hai_nhan_dong_tu','ultimate','2:a',{deferAuthored:true});assert.ok(c.ok);
 const effects=()=>e.events.filter(x=>x.reason==='authored-fx').map(x=>[x.targetId,x.amount]);assert.deepEqual(effects(),[]);
 e.resolveAuthoredImpact('1:hai_nhan_dong_tu',c.castId,'2:a',0);
 const exact=[['2:a',-10],['2:b',-10],['1:hai_nhan_dong_tu',8],['1:ally',8]];assert.deepEqual(effects(),exact);
 e.resolveAuthoredImpact('1:hai_nhan_dong_tu',c.castId,'2:b',0);e.finishAuthoredCast('1:hai_nhan_dong_tu',c.castId);assert.deepEqual(effects(),exact);
});
for(const slots of [[0,1,2,3,4,5],[1,4],[5]])for(const reduced of [false,true])test('three distinct seawater volumes and one target splash exactly on each native pull/orbit stage: '+slots.join(',')+' reduced='+reduced,()=>{
 const {hitPlan,P,units}=scope(slots,reduced),orig=JSON.stringify(units);
 assert.deepEqual(Array.from(hitPlan.flatMap(h=>h.targets)).sort(),units.map(x=>x.id).sort());assert.equal(hitPlan.length,slots.length);
 const first=Math.min(...hitPlan.map(h=>h.at)),last=Math.max(...hitPlan.map(h=>h.at));assert.ok(first>=2214);
 assert.ok(frame(P,hitPlan,units,last+150).some(d=>d.k==='hn-eye'&&d.f===8&&d.o.a>.50),'open sea-eye remains visible through convergence');
 const W=frame(P,hitPlan,units,1600).filter(d=>d.k==='hn-vortex-rear');
 assert.equal(new Set(W.map(d=>d.x.toFixed(3)+','+d.y.toFixed(3))).size,3,'exactly 3 physical water volumes');
 for(const h of hitPlan){
  const u=units.find(v=>v.id===h.targets[0]),x=u.x,y=u.y+.025*u.h;
  const splash=d=>d.k==='hn-shock'&&d.f===0&&Math.abs(d.x-x)<.001&&Math.abs(d.y-y)<.001;
  assert.ok(!frame(P,hitPlan,units,h.at-1).some(splash),'no early splash '+u.id);
  assert.equal(frame(P,hitPlan,units,h.at).filter(splash).length,1,'native splash '+u.id+' @'+h.at);
 }
 const gold=d=>d.k==='hn-flow'||d.k==='hn-drop'&&d.f>=4;
 assert.ok(!frame(P,hitPlan,units,first-1).some(gold),'no premature gold Nộ');
 if(!reduced){assert.ok(frame(P,hitPlan,units,first+120).some(gold),'actual Nộ drain feedback');assert.ok(frame(P,hitPlan,units,first+360).some(gold),'actual ally Nộ feedback');}
 for(let t=0;t<=u1.recovery;t+=17)for(const d of frame(P,hitPlan,units,t))assert.ok(d.o.a>=0&&d.o.a<=1.000001);
 assert.equal(frame(P,hitPlan,units,4032).length,0);assert.equal(JSON.stringify(units),orig);
});
