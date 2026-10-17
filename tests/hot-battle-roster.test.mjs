import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const runtime=readFileSync(new URL('../src/runtime/battle-hot-shell-v1.js',import.meta.url),'utf8');
function harness(){
 const listeners=[],messages=[];
 const context=vm.createContext({console,URLSearchParams,setTimeout,clearTimeout,
  __HV_BOOT_ONLY:true,dom:{canvas:{}},ctx:{},render(){},
  postToHonVietHost:(type,payload)=>messages.push({type,payload}),
  Core:{dedupeTeamRoster:rows=>rows,normalizeTactics:t=>t},
  normalizeConfiguredHero:h=>({...h,kitVersion:'legacy-v1'}),
  // Canonical entry seam: the production S+ adapter owns alias/kit resolution.
  splusHeroConfig:h=>({...h,sourceId:/^(ky_van|tieu_phong)$/.test(h.sourceId)?'hero_splus_'+h.sourceId:h.sourceId,kitVersion:'splus42-v2'}),
  EMBED_CONFIG:{embedded:true},REFERENCE_SIMPLE:true,EMBED_TIMING_SCALE:1,
  HEROES:[],HERO_POOL:[],TEAM_PLAYER:'player',
  state:{battleId:0,mode:'intro'},__hvEntryReadySent:false,
  document:{body:{classList:{toggle(){}}}},
  parent:{},location:{origin:'https://game.example'},
  window:{addEventListener:(type,fn)=>listeners.push(fn)},
 });
 context.beginBattle=()=>{context.state.mode='battle';context.units=context.HEROES.map(h=>({...h}));};
 context.__hvNotifyBattleReady=()=>messages.push({type:'battle-ready',payload:{sessionId:context.EMBED_CONFIG.sessionId}});
 vm.runInContext(runtime,context);
 const activate=(config)=>listeners[0]({source:context.parent,origin:context.location.origin,data:{source:'hon-viet-parent',type:'battle-activate',payload:{config}}});
 return {context,messages,activate};
}
const config=sessionId=>({embedded:true,sessionId,heroes:[
 {id:'player-0',sourceId:'ky_van',team:'player',slot:0},
 {id:'player-1',sourceId:'tieu_phong',team:'player',slot:1},
 {id:'enemy-0',sourceId:'enemy',team:'enemy',slot:0}],
 heroPool:[{id:'pool',sourceId:'tieu_phong'}]});
test('hot activation preserves canonical authored hero identity and kit, including reserves',()=>{
 const h=harness();h.activate(config('match-1'));
 assert.equal(h.context.units[0].sourceId,'hero_splus_ky_van');
 assert.equal(h.context.units[1].sourceId,'hero_splus_tieu_phong');
 assert.equal(h.context.units[0].kitVersion,'splus42-v2');
 assert.equal(h.context.HERO_POOL[0].sourceId,'hero_splus_tieu_phong');
});
test('a later hot match uses its new formation and acknowledges its own session',()=>{
 const h=harness();h.activate(config('match-1'));
 const next=config('match-2');next.heroes[0].sourceId='tieu_phong';next.heroes[1].sourceId='ky_van';
 h.activate(next);
 assert.equal(h.context.units[0].sourceId,'hero_splus_tieu_phong');
 assert.equal(h.context.units[1].sourceId,'hero_splus_ky_van');
 assert.equal(h.context.window.__HV_HOT_RUNTIME.status().activated,2);
 assert.equal(h.messages.at(-1).payload.sessionId,'match-2');
 h.activate(next);assert.equal(h.context.window.__HV_HOT_RUNTIME.status().activated,2);
});
