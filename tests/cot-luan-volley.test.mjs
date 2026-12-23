// Cốt Luân Thiết Nữ ultimate volley (owner 16/12/2026, hướng 1 "Cốt Luân Thiết Nữ"): the Thổ A volley pattern (PR 540)
// for her "xoay vòng tròn, hai tay quăng liên tiếp". Locks the plan: every enemy takes hit indexes 0..4 once, the
// wheel ricochets nearest-first, the six spiral wheels feed one vortex, and battle.html carries the same code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 23/12/2026: the owner picked a staged ultimate for this hero (tests/ult-scene.test.mjs), so the shared runtime paths below are
// exercised with the ultimate the hero had before, frozen in tests/fixtures/ults-before-scene.json.
const hero=JSON.parse(readFileSync(new URL('fixtures/ults-before-scene.json',import.meta.url),'utf8'))['cot-luan-thiet-nu'];
const spec=hero.battle.actions.ultimate;
const tho=JSON.parse(readFileSync(new URL('../assets/characters/tho-a/hero.json',import.meta.url),'utf8')).battle.actions.ultimate;
const runtime=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
const battle=readFileSync(new URL('../battle.html',import.meta.url),'utf8');
const volleySrc=runtime.slice(runtime.indexOf('// ---- hero.json battle.actions.ultimate.volley'));
const load=units=>{
  const g={units,getUnit:id=>units.find(u=>u.id===id),authoredBodyHeight:()=>100,authoredFacing:u=>u.team===1?1:-1,TEAM_ENEMY:2,
    authoredRng:seed=>{let s=seed>>>0||1;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);},authoredHoverOffset:()=>0,
    view:{scale:1,offsetY:0},Math,Number,Set,Map,Array,String,window:{},performance:{now:()=>0},document:{querySelector:()=>null},
    authoredUltImpact(){g.big=(g.big||0)+1;},authoredFeelImpact(){},updateTeamCounters(){},splusStateView(){},authoredPlay(c){(g.cues??=[]).push(c);},REDUCED_MOTION:true};
  vm.createContext(g);vm.runInContext(volleySrc,g);return g;
};
const team=()=>[{id:'1:cot_luan_thiet_nu',team:1,x:200,y:500,hp:1},{id:'2:a',team:2,x:800,y:420,hp:1},{id:'2:b',team:2,x:860,y:520,hp:1},{id:'2:c',team:2,x:1000,y:470,hp:1},{id:'2:d',team:2,x:1060,y:580,hp:1},{id:'2:e',team:2,x:940,y:620,hp:1}];
const plan=()=>{const u=team(),g=load(u),ids=u.filter(x=>x.team===2).map(x=>x.id);return {u,ids,p:vm.runInContext('authoredVolleyPlan',g)(spec,u[0],u.slice(1),ids)};};

test('Cốt Luân volley plan: every enemy gets hit indexes 0..4 exactly once, in time order, inside the VFX window',()=>{
  const {ids,p}=plan();
  for(const id of ids)assert.equal(JSON.stringify(p.hits.filter(h=>h.id===id).map(h=>h.hit).sort()),'[0,1,2,3,4]',id);
  assert.equal(p.hits.length,ids.length*5);
  for(let i=1;i<p.hits.length;i++)assert.ok(p.hits[i].at>=p.hits[i-1].at);
  assert.ok(p.hits.every(h=>h.at>=spec.release&&h.at<=spec.vfxEnd),'hits inside the VFX window');
  // spec.hits is the first landing of every index (what the timing proof and the cinematic read)
  for(let i=0;i<5;i++)assert.equal(spec.hits[i],Math.min(...p.hits.filter(h=>h.hit===i).map(h=>h.at)),'hits['+i+']');
});

test('Cốt Luân volley plan: one wheel ricochets nearest-first, six spiral wheels feed one vortex',()=>{
  const {u,p}=plan(),b=p.shots.filter(s=>s.kind==='bounce');
  assert.equal(b.length,1,'a single ricochet wheel');
  const order=b[0].path.map(x=>x.id),at=id=>u.find(x=>x.id===id);
  let cur=u[0];
  for(const id of order){const rest=u.slice(1).filter(x=>!order.slice(0,order.indexOf(id)).includes(x.id));
    const best=rest.reduce((m,x)=>Math.hypot(x.x-cur.x,x.y-cur.y)<Math.hypot(m.x-cur.x,m.y-cur.y)?x:m);assert.equal(id,best.id);cur=at(id);}
  for(let i=1;i<b[0].path.length;i++)assert.ok(b[0].path[i].at>b[0].path[i-1].at,'hops in order');
  const W=spec.volley.waves.find(w=>w.pattern==='vortex');
  assert.equal(p.shots.filter(s=>s.kind==='spiral').length,W.n);
  assert.ok(p.shots.filter(s=>s.kind==='spiral').every(s=>s.land<=W.land),'every spiral wheel arrives before the burst');
  assert.equal(p.shots.filter(s=>s.kind==='vortex').length,1);
  assert.equal(p.hits.filter(h=>h.kind==='vortex').length,u.length-1,'the burst hits every enemy');
});

test('Cốt Luân volley hits: combat resolves each target and index once, the big impact once, every cue is prepared',async()=>{
  const u=team(),g=load(u),ids=u.filter(x=>x.team===2).map(x=>x.id),got=[];
  const info={actor:u[0],spec,def:{slug:'cot-luan-thiet-nu',clips:{}},kind:'ultimate',targets:ids,abort:{signal:{}},clock:{rate:1}};
  const ok=await vm.runInContext('authoredVolleyHits',g)(info,{castId:'c1'},{resolveAuthoredImpact:(a,c,id,i)=>got.push(id+':'+i)},async()=>true,null,'p');
  assert.equal(ok,true);assert.equal(got.length,ids.length*5);assert.equal(new Set(got).size,got.length);
  assert.equal(g.big,1,'one big impact on the vortex burst');
  for(const c of g.cues)assert.ok(spec.sfx.some(s=>s.cue===c),c+' is prepared from spec.sfx');
  // one land cue per wave: four waves never stack a hit sound per enemy
  const lands=spec.volley.waves.flatMap(w=>[].concat(w.landCue||[]));
  assert.equal(g.cues.filter(c=>lands.includes(c)).length,lands.length);
});

test('Cốt Luân volley cinematic: the vortex burst carries the feel, zoom and slow motion; short hit-stop, no cut-in',()=>{
  const c=spec.cinematic,W=spec.volley.waves.find(w=>w.pattern==='vortex');
  assert.equal(c.feel.hit,W.hit);assert.equal(c.impact.hit,W.hit);
  assert.equal(c.slowmo.at,spec.hits[W.hit]);assert.equal(c.zoom.full,spec.hits[W.hit]);
  assert.ok(c.slowmo.ms/c.slowmo.factor<=120);
  assert.equal(c.cutin,undefined,'no portrait cut-in, like Thổ A');
});

test('Thổ A volley is untouched by the new patterns and battle.html carries the new runtime',()=>{
  assert.ok(!tho.volley.hitBurst,'Thổ A keeps the old green burst');
  assert.ok(tho.volley.waves.every(w=>['fan','twin','rain','giant'].includes(w.pattern)));
  for(const s of ["W.pattern==='bounce'","W.pattern==='vortex'",'function drawAuthoredVolleyBounce(','function authoredVolleyBurst('])
    assert.ok(battle.includes(s),'battle.html has '+s);
});
