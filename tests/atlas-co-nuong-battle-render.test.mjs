import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('battle render selects scaled run, retains idle scale and mirrors enemy',()=>{
 const src=readFileSync('src/runtime/splus-battle-bridge.js','utf8');
 const begin=src.indexOf('const coNuongClips='),end=src.indexOf('// Choreography is presentation-only',begin);assert.ok(begin>=0&&end>begin);
 class Image{constructor(){this.complete=true;this.naturalWidth=1;}}
 const motion=new Map(),sandbox={Image,Map,Math,Object,coNuongImages:new Map(),coNuongMotion:motion,TEAM_ENEMY:'enemy',battleCharacterScale:()=>2,battleCharacterDepthScale:()=>.5,drawUnitHud:()=>{}};vm.createContext(sandbox);vm.runInContext(src.slice(begin,end)+';globalThis.render=coNuongRender;',sandbox);
 const calls=[];const ctx={save(){},restore(){},translate(...a){calls.push(['translate',...a])},scale(...a){calls.push(['scale',...a])},drawImage(...a){calls.push(['draw',...a])}};
 const u={id:'hero',team:'player',hp:1,state:'run',x:10,y:20}; sandbox.render(ctx,u,0);assert.deepEqual(calls[1],['scale',1.276,1.276]); assert.match(calls[2][1].src,/run\.webp$/);
 calls.length=0;u.team='enemy';sandbox.render(ctx,u,0);assert.deepEqual(calls[1],['scale',-1.276,1.276]);
 calls.length=0;u.state='idle';sandbox.render(ctx,u,0);assert.deepEqual(calls[1],['scale',-1,1]);assert.match(calls[2][1].src,/idle\.webp$/);
});
