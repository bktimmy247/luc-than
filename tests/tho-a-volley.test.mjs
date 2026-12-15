// Thổ A ultimate volley (owner 15/12/2026): "dùng chiêu đánh thường ATK để làm thành ulti có thể ném nhiều người nhiều
// lượt hay nhiều lao hơn", no portrait cut-in. Locks the runtime plan: every enemy gets every hit index once, when its
// own javelin lands, decoys in the rain never hit, and battle.html carries the same code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const spec=JSON.parse(readFileSync(new URL('../assets/characters/tho-a/hero.json',import.meta.url),'utf8')).battle.actions.ultimate;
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
const team=()=>[{id:'1:tho_a',team:1,x:200,y:500,hp:1},{id:'2:a',team:2,x:800,y:420,hp:1},{id:'2:b',team:2,x:860,y:520,hp:1},{id:'2:c',team:2,x:1000,y:470,hp:1},{id:'2:d',team:2,x:1060,y:580,hp:1},{id:'2:e',team:2,x:940,y:620,hp:1}];

test('volley plan: every enemy gets hit indexes 0..4 exactly once, ordered in time, decoys never hit',()=>{
  const u=team(),g=load(u),ids=u.filter(x=>x.team===2).map(x=>x.id);
  const plan=vm.runInContext('authoredVolleyPlan',g)(spec,u[0],u.slice(1),ids);
  for(const id of ids)assert.equal(JSON.stringify(plan.hits.filter(h=>h.id===id).map(h=>h.hit).sort()),'[0,1,2,3,4]',id);
  assert.equal(plan.hits.length,ids.length*5);
  for(let i=1;i<plan.hits.length;i++)assert.ok(plan.hits[i].at>=plan.hits[i-1].at);
  assert.ok(plan.hits.every(h=>h.at>=spec.release&&h.at<=spec.vfxEnd),'hits inside the VFX window');
  const decoys=plan.shots.filter(s=>s.decoy);assert.ok(decoys.length>0,'the rain has extra javelins');
  assert.ok(decoys.every(s=>s.hit===-1&&s.id==null));
  assert.ok(plan.shots.filter(s=>s.kind==='rise').length<=12,'rain capped at 12 javelins');
  assert.equal(plan.shots.filter(s=>s.kind==='giant').length,1);
});

test('volley hits: combat resolves each target and index once, the big impact once, wave cues play',async()=>{
  const u=team(),g=load(u),ids=u.filter(x=>x.team===2).map(x=>x.id),got=[];
  const info={actor:u[0],spec,def:{slug:'tho-a',clips:{}},kind:'ultimate',targets:ids,abort:{signal:{}},clock:{rate:1}};
  const e={resolveAuthoredImpact:(a,c,id,i)=>got.push(id+':'+i)};
  const ok=await vm.runInContext('authoredVolleyHits',g)(info,{castId:'c1'},e,async()=>true,null,'p');
  assert.equal(ok,true);assert.equal(got.length,ids.length*5);assert.equal(new Set(got).size,got.length);
  assert.equal(g.big,1,'one big impact on the giant spear');
  for(const c of ['tho-a-basic','tho-a-ultimate-vfx','tho-a-ultimate','tho-a-ultimate-hit','tho-a-basic-hit'])assert.ok(g.cues.includes(c),c);
  for(const c of g.cues)assert.ok(spec.sfx.some(s=>s.cue===c),c+' is prepared from spec.sfx');
});

test('volley frames and crop follow hero.json, and battle.html carries the same runtime',()=>{
  const g=load(team()),f=vm.runInContext('authoredVolleyFrame',g),crop=vm.runInContext('authoredVolleyClipRight',g);
  assert.equal(f(spec.volley,0,18),0);assert.equal(f(spec.volley,spec.volley.frames.at(-1)[0]+1,18),spec.volley.frames.at(-1)[1]);
  assert.equal(crop(spec.volley,11),spec.volley.clipRight);assert.equal(crop(spec.volley,5),undefined);
  assert.ok(battle.includes('function authoredVolleyPlan(')&&battle.includes('authoredVolleyHits(info,cast,e,wait,trace,presentationId)'));
});
