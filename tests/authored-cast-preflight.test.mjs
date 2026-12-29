import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
const source=readFileSync('src/runtime/authored-hero.js','utf8'),battle=readFileSync('battle.html','utf8');
const block=source.slice(source.indexOf('const AUTHORED_CAST_LEASE_LIMIT='),source.indexOf('function ',source.indexOf('return false;',source.indexOf('async function awaitAuthoredClips'))+13));
const registry=JSON.parse(battle.slice(battle.indexOf('var AUTHORED_HEROES=')+20,battle.indexOf(';\n',battle.indexOf('var AUTHORED_HEROES='))));
const aliasTable=JSON.parse(battle.slice(battle.indexOf('var AUTHORED_HERO_IDS=')+22,battle.indexOf(';\n',battle.indexOf('var AUTHORED_HERO_IDS='))));
function harness({cap=48*2**20,readyAt=4500,skipAt=Infinity,abortAt=Infinity}={}){
 let now=0;const leases=[],state={battleId:1},window={};const cache={inspect:()=>({configuredMaxBytes:cap,maxBytes:cap}),retain:(keys,b)=>{const r={keys,b,released:0};leases.push(r);return ()=>{r.released++}}};
 const env=vm.createContext({authoredCache:()=>cache,performance:{now:()=>now},state,window,Date,Math,Number,Map,Set,Promise,authoredPage:()=>({complete:now>=readyAt,naturalWidth:now>=readyAt?1:0}),authoredReady:im=>im.complete&&im.naturalWidth,__hvIsSkipping:()=>now>=skipAt,setTimeout:(fn,ms)=>{now+=ms;if(now>=abortAt)state.battleId=2;queueMicrotask(fn);}});
 vm.runInContext(block+';this.preflight=authoredCastPreflight;this.wait=awaitAuthoredClips;',env);
 return {env,leases,window,state};
}
function keysFor(u){
 const a=u.acting;
 return [u.clip,u.lunge?.trail,u.projectile?.vfx,u.impact?.vfx,u.area?.vfx,u.roar?.vfx,u.persistentShield?.vfx,u.area?.sweep?.trail,u.area?.sweep?.impact,...(u.cinematic?.backdrop?.art||[]),...(u.cinematic?.spectacle?.art||[]),u.volley?.javelin,u.volley?.splash,u.volley?.hitBurst?.vfx,...(u.volley?.waves||[]).map(W=>W.clip),u.cinematic?.sweep?.clip,u.cinematic?.slashes?.clip,u.cinematic?.linger?.clip,...(u.wheels?[u.wheels.vfx,u.wheels.fire,u.wheels.beat?.plume]:[]),...(a?.sprites||[]),...(a?.props||[]).filter(P=>!P.heat).map(P=>P.vfx),...(a?.parts||[]).map(P=>P.vfx),...(a?.frames||[]).map(f=>f[2])].filter(k=>k&&!a?.bytes?.[k]);
}
test('one canonical authored identity per source/slug; every short alias maps to the same registry object',()=>{
 assert.equal(new Set(Object.values(registry).map(x=>x.slug)).size,Object.keys(registry).length);
 for(const [id,d] of Object.entries(registry)){assert.equal(d.sourceId,id);assert.equal(aliasTable[d.id],id);}
 assert.equal(Object.keys(aliasTable).length,Object.keys(registry).length);
});
test('approved four scene working sets fit a bounded lease, pin exact unique assets and never increase cache budget',()=>{
 for(const id of ['can_hon_phan_quan','lang_nguyet','nguyet_diep','xich_nhat_dao_dong']){
  const d=registry['hero_splus_'+id],u=d.battle.actions.ultimate,h=harness(),a=h.env.preflight(d,u,'ultimate',keysFor(u));
  assert.ok(a,id);assert.ok(a.report.bytes<=28*2**20,id);assert.ok(a.report.timeoutMs>=4000&&a.report.timeoutMs<=12000);
  assert.equal(h.leases[0].b,0);assert.equal(new Set(h.leases[0].keys).size,a.report.pages);assert.ok(h.leases[0].keys.every(x=>x.startsWith('authored:assets/')));
  a.release();assert.equal(h.leases[0].released,1);
 }
});
test('late but healthy first decode beyond four seconds remains new-scene-ready, both sides share the same code path',async()=>{
 const h=harness(),d=registry.hero_splus_can_hon_phan_quan,u=d.battle.actions.ultimate,keys=keysFor(u),a=h.env.preflight(d,u,'ultimate',keys);
 assert.equal(await h.env.wait(d,keys,1,a.report.timeoutMs,a.report),true);assert.equal(a.report.ready,true);assert.ok(a.report.elapsedMs>=4500);assert.equal(h.window.__HV_AUTHORED_LAST_TIMEOUT,undefined);
 a.release();assert.equal(h.leases[0].released,1);
});
test('skip and abort escape bounded preflight; missing assets time out without hanging or inflating cap',async()=>{
 const d=registry.hero_splus_can_hon_phan_quan,u=d.battle.actions.ultimate,keys=keysFor(u);
 for(const [opts,expected] of [[{readyAt:Infinity,skipAt:102},true],[{readyAt:Infinity,abortAt:102},false],[{readyAt:Infinity},true]]){
  const h=harness(opts),a=h.env.preflight(d,u,'ultimate',keys);assert.equal(await h.env.wait(d,keys,1,a.report.timeoutMs,a.report),expected);
  if(opts.skipAt)assert.equal(a.report.skipped,true);else if(!opts.abortAt)assert.equal(h.window.__HV_AUTHORED_LAST_TIMEOUT.hero,d.id);
  a.release();
 }
 const constrained=harness({cap:8*2**20});assert.equal(constrained.env.preflight(d,u,'ultimate',keys),null);assert.equal(constrained.leases.length,0);
 assert.equal(harness().env.preflight(d,u,'basic',keys),null);
});
test('native action releases the same lease in finally and no renderer/painter/team-specific logic is rewritten',()=>{
 assert.match(source,/castAssets=authoredCastPreflight\(def,spec,kind,\[spec.clip,\.\.\.vfxKeys\]\)/);
 assert.match(source,/finally\{\s*if\(!completed\)authoredTrace[\s\S]{0,300}castAssets\?\.release\(\)/);
 assert.match(source,/if\(kind==='ultimate'&&spec.cinematic\?\.spectacle\?\.kind==='judgement'\)info.judgementActive=authoredJudgementReady\(info\)/);
});

test('a roster Khaos cannot be classified as the distinct story boss simply because their display names match',()=>{
 const host=readFileSync('index.html','utf8');
 const a=host.indexOf('const HV_STORY_BOSS_RE='),b=host.indexOf('function makeCombatant(',a);
 const dummy={hp:100,atk:8,def:3,spd:10},hero={name:'Khaos',stats:dummy,skill:{name:'Mặc Nhãn'}};
 const env=vm.createContext({DATA:{heroes:{khaos:hero}},OFFICIAL_ROSTER_12_IDS:['khaos'],npcStandIn:()=>null,rosterEnemy:d=>d});
 vm.runInContext(host.slice(a,b)+';this.match=gameRosterEnemy;',env);
 for(const id of ['khaos','hero_splus_khaos','khaos']){
  const enemy={id:'rv0_khaos',sourceHeroId:id,name:'Tàn Ảnh · Khaos',stats:dummy,skill:{name:'Mặc Nhãn'},huntForm:'story_boss'};
  const unit=env.match(enemy);
  assert.equal(unit.sourceHeroId,'khaos');assert.equal(unit.huntForm,null);assert.equal(unit.stats,dummy);assert.equal(unit.skill,enemy.skill);
 }
 for(const actualBoss of [{id:'gac_mong_1',name:'Khaos',stats:dummy},{id:'gac_mong_2',name:'Khaos',stats:dummy},{id:'boss01',name:'Sơn Tặc Đầu Đảng',stats:dummy}])assert.equal(env.match(actualBoss).huntForm,'story_boss');
 const hunt={id:'huntboss',name:'Khaos',huntForm:'nhen_det_ac_mong'};assert.equal(env.match(hunt),hunt);
});
