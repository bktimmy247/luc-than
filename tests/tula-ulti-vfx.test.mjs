import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const hero=JSON.parse(read('assets/characters/nghiep-hoa-tu-la/hero.json')),u=hero.battle.actions.ultimate,c=u.cinematic;
const runtime=read('src/runtime/authored-hero.js');
const block=runtime.slice(runtime.indexOf('function drawAuthoredKarmicFire('),runtime.indexOf('// ---- end Tu La karmic fire'));
test('Tu La preserves the exact single-hit timing, combat kit, original camera and area',()=>{
 assert.deepEqual(u.hits,[2880]);assert.equal(u.release,2480);assert.equal(u.recovery,4032);assert.equal(u.vfxEnd,4032);
 assert.deepEqual(u.lunge,{dashMs:240});assert.deepEqual(u.area,{vfx:'vfx-ultimate',anchor:'body',scale:1.6,shake:7});
 assert.deepEqual(hero.kit.ultimate.fx,{kind:'damage',target:'enemy',power:2.8});
 assert.deepEqual(c.dim,{color:'#140604',alpha:.4,from:1880,full:2480,to:3580,out:400});
 assert.deepEqual(c.zoom,{from:2850,full:2880,to:3140,out:450,amount:.06,focus:'enemies'});
 assert.deepEqual(c.slowmo,{at:2880,ms:6,factor:.06});
 assert.deepEqual(c.impact,{hit:0,flash:.12,flashMs:100,flashColor:'#ffe2c0',shake:8,shakeMs:420});
 assert.deepEqual(c.feel.charge,{from:1580,to:2480,radius:1.4,strength:.08});
 assert.deepEqual(c.feel.push,{from:1380,full:2400,to:2880,out:260,amount:.05});
 assert.deepEqual(c.feel.victim,{flash:.9,flashMs:160,knock:.24,lift:.04,delay:80,knockMs:140,recoverMs:520});
 assert.deepEqual(c.feel.shock,{radius:1.6,strength:.1,ms:560,squash:.42});
 assert.deepEqual(c.feel.scorch,{ms:1800,alpha:.38,glow:'#ff8a3c'});
 assert.deepEqual(c.feel.bloom,{alpha:.25,scale:1.15});
});
test('owner audio revert is respected; no unapproved fourth cue or raised sync threshold',()=>{
 assert.deepEqual(u.sfx,[{cue:'nghiep-hoa-tu-la-ultimate',at:'release',lead:0},{cue:'nghiep-hoa-tu-la-ultimate-vfx',at:'release',lead:0},{cue:'nghiep-hoa-tu-la-ultimate-hit',at:'hit'}]);
 assert.match(read('scripts/qa-skill-test-browser.mjs'),/const TIMING_LIMIT_MS = 50;/);
});
test('new visual layers use only existing owner atlas and bounded real-scene debris',()=>{
 assert.deepEqual(c.karmicFire.art,['vfx-ultimate']);assert.ok(c.feel.debris.n<=16);
 assert.ok(c.karmicFire.charge.to===u.release&&c.karmicFire.charge.from<u.release-500);
 assert.ok(c.karmicFire.embers.ms>=400&&c.karmicFire.embers.n<=18);
 assert.doesNotMatch(block,/ctx\.(?:filter|shadowBlur|fillRect|arc|ellipse)|resolveAuthoredImpact|new Image/);
 assert.match(runtime,/g\.drawImage\(ctx\.canvas,x0,y0,w,h,0,0,w,h\)/);
 assert.match(runtime,/if\(cin\.karmicFire\)drawAuthoredKarmicFire\(ctx,info,age,true\)/);
 assert.ok(read('battle.html').includes(JSON.stringify(c.karmicFire)));
});
function harness({reduced=false,skip=false,ready=true,targets=3,enemy=false}={}){
 const calls=[],actor={id:'a',team:enemy?'enemy':'player',x:enemy?1100:450,y:520};
 const foes=Array.from({length:targets},(_,i)=>({id:'e'+i,x:enemy?450:1100,y:300+i*90}));
 const info={spec:u,def:{clips:{'vfx-ultimate':{frames:24,cellW:392,cellH:202}}},start:1,battleId:1,actor,targets:foes.map(t=>t.id)};
 let balance=0;const ctx={save(){balance++},restore(){balance--}};
 const g={state:{battleId:1},WORLD:{width:1600,height:870},authoredActions:new Set([info]),authoredFeelReduced:()=>reduced,__hvIsSkipping:()=>skip,authoredBackdropImg:()=>ready?{}:null,authoredBodyHeight:()=>120,authoredFacing:()=>enemy?-1:1,getUnit:id=>foes.find(t=>t.id===id),authoredFeelSm:p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)},authoredBackdropRand:(i,n)=>((Math.sin(i*17+n)*10000)%1+1)%1,authoredBackdropSprite:(...a)=>calls.push(a.slice(2)),Math,Number};
 vm.createContext(g);vm.runInContext(block,g);return {g,ctx,info,calls,balance:()=>balance};
}
test('independent envelopes: charge before hit, floor and eruption on contact, long embers',()=>{
 const h=harness();h.g.drawAuthoredKarmicFire(h.ctx,h.info,2100,true);h.g.drawAuthoredKarmicFire(h.ctx,h.info,2100,false);
 assert.ok(h.calls.length>=3,'rear/front braid');h.calls.length=0;
 h.g.drawAuthoredKarmicFire(h.ctx,h.info,2930,true);assert.ok(h.calls.length>=3,'floor');h.calls.length=0;
 h.g.drawAuthoredKarmicFire(h.ctx,h.info,2930,false);assert.ok(h.calls.some(a=>a[4]>200),'principal eruption');h.calls.length=0;
 h.g.drawAuthoredKarmicFire(h.ctx,h.info,3600,false);assert.ok(h.calls.length>0,'aftermath at hit+720');
 assert.equal(h.balance(),0);
});
test('all frames, both sides, 1/3/6 targets: finite, bounded draws, balanced save/restore',()=>{
 for(const enemy of [false,true])for(const targets of [1,3,6]){
  const h=harness({enemy,targets});
  for(let age=0;age<=4300;age+=17){h.calls.length=0;for(const under of [true,false])h.g.drawAuthoredKarmicFire(h.ctx,h.info,age,under);
   assert.equal(h.balance(),0);assert.ok(h.calls.length<=120);
   for(const row of h.calls){assert.ok(row.slice(0,7).every(Number.isFinite));assert.ok(row[6]>=0&&row[6]<=1);}
  }
 }
});
test('no opt-in, reduced motion, skip, unavailable art, stale battle or outside window draw nothing',()=>{
 for(const opts of [{reduced:true},{skip:true},{ready:false}]){const h=harness(opts);h.g.drawAuthoredKarmicFire(h.ctx,h.info,2950,false);assert.equal(h.calls.length,0);}
 for(const age of [0,1449,4033,10000]){const h=harness();h.g.drawAuthoredKarmicFire(h.ctx,h.info,age,false);assert.equal(h.calls.length,0);}
 const h=harness();h.info.battleId=2;h.g.drawAuthoredKarmicFire(h.ctx,h.info,2950,false);assert.equal(h.calls.length,0);
 h.info.battleId=1;h.info.spec={cinematic:{}};h.g.drawAuthoredKarmicFire(h.ctx,h.info,2950,false);assert.equal(h.calls.length,0);
});
