import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Co Nuong draws clip scale at its foot and preserves unscaled VFX',()=>{
 const source=readFileSync('src/runtime/splus-battle-bridge.js','utf8');
 const start=source.indexOf('const coNuongClips=');
 const end=source.indexOf('function coNuongRender(',start);
 assert.ok(start>=0&&end>start);
 class Image { constructor(){this.complete=true;this.naturalWidth=1;} }
 const sandbox={Image,Map,Object,Math,coNuongImages:new Map()}; vm.createContext(sandbox);
 vm.runInContext(source.slice(start,end)+';globalThis.draw=coNuongAtlas',sandbox);
 const calls=[]; const ctx={save(){},restore(){},translate(...a){calls.push(['translate',...a])},scale(...a){calls.push(['scale',...a])},drawImage(...a){calls.push(['draw',...a])}};
 sandbox.draw(ctx,'run',10,20,0,2,true);
 assert.deepEqual(calls[0],['translate',10,20]);
 assert.deepEqual(calls[1],['scale',-2*1.276,2*1.276]);
 calls.length=0; sandbox.draw(ctx,'idle',10,20,0,2,false);
 assert.deepEqual(calls[1],['scale',2,2]);
 calls.length=0; sandbox.draw(ctx,'vfx-basic',10,20,0,2,false);
 assert.deepEqual(calls[1],['scale',2,2]);
});
