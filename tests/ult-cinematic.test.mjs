import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// Full-screen ultimate cinematic (cut-in, storm, impact, slow-motion): clock maths and a dry-run of the overlay
// over the whole Lang Tieu timeline against a recording canvas, so a typo or a NaN shows up without a browser.
// 23/12/2026: the owner picked a staged ultimate for this hero (tests/ult-scene.test.mjs), so the shared runtime paths below are
// exercised with the ultimate the hero had before, frozen in tests/fixtures/ults-before-scene.json.
const hero=JSON.parse(readFileSync('tests/fixtures/ults-before-scene.json','utf8'))['lang-tieu'];
const ult=hero.battle.actions.ultimate,cin=ult.cinematic;
const clockSrc=readFileSync('src/runtime/vfx-clock.js','utf8'),runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const timing=JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8'));
const clockScope=()=>{const s=vm.createContext({VFX_TIMING:timing});vm.runInContext(clockSrc,s);return s;};

test('Lang Tieu ultimate declares the full-screen cinematic inside its own timeline',()=>{
 for(const k of ['cutin','storm','impact','slowmo','dim','zoom'])assert.ok(cin[k],k);
 assert.ok(cin.cutin.to<=ult.vfxEnd,'the backdrop band stays inside the ultimate');
 assert.equal(cin.slowmo.at,ult.hits[cin.impact.hit],'slow-motion starts on the hit');
 assert.ok(cin.storm.to<=ult.vfxEnd);
 // Owner 13/12/2026: no hero art and no big title on the band; it is the backdrop, the name runs as for others
 assert.equal(cin.cutin.art,false);assert.equal(cin.cutin.text,false);assert.equal(cin.cutin.layer,'behind');
});

test('slow-motion window stretches only the window and keeps the clock invertible',()=>{
 const s=clockScope(),end=Math.max(ult.recovery,ult.vfxEnd,...ult.hits);
 for(const speed of [1,2,3]){
  const plain=s.makeVfxClock(hero.slug,'ultimate',ult.release,end,speed*hero.battle.tempo.ultimate);
  const slow={...plain,slow:{...cin.slowmo}};
  // before the window nothing moves
  for(const src of [0,ult.release,cin.slowmo.at])assert.ok(Math.abs(s.vfxClockWall(slow,src)-s.vfxClockWall(plain,src))<1e-6);
  // after it everything is pushed back by ms*(1/factor-1)
  const extra=cin.slowmo.ms*(1/cin.slowmo.factor-1);
  assert.ok(Math.abs(s.vfxClockWall(slow,end)-s.vfxClockWall(plain,end)-extra)<1e-6);
  // raw wall time ignores the window (used for the action's own length bookkeeping)
  assert.ok(Math.abs(s.vfxClockWall(slow,end,true)-s.vfxClockWall(plain,end))<1e-6);
  for(let src=0;src<=end;src+=37){const w=s.vfxClockWall(slow,src);assert.ok(Math.abs(s.vfxClockAge(slow,w)-src)<1e-6,`${speed}:${src}`);}
 }
 // a clock without slow keeps the old mapping exactly
 const s2=clockScope(),c=s2.makeVfxClock('be-an','ultimate',400,5000,2);
 assert.equal(s2.vfxClockWall(c,400),200);
});

function recorder(){
 const calls=[],bad=[];
 const num=(name,args)=>{for(const a of args)if(typeof a==='number'&&!Number.isFinite(a))bad.push(name);};
 const grad={addColorStop(){}};
 const ctx=new Proxy({canvas:{width:390,height:844},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})},{
  get(t,k){if(k in t)return t[k];if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='measureText')return s=>({width:String(s).length*10});
   return(...a)=>{num(k,a);calls.push(k);};},
  set(t,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);t[k]=v;return true;}
 });
 return {ctx,calls,bad};
}
function overlayScope(reduced){
 const start=runtime.indexOf('function authoredCinematicLevel('),end=runtime.indexOf('// ---- ultimate name banner');
 assert.ok(start>0&&end>start);
 const rng=runtime.match(/function authoredRng\(seed\)\{.*\}/)[0]+'\n'+runtime.match(/function authoredReady\(im\)\{.*\}/)[0];
 const sprite={width:64,height:64,getContext:()=>recorder().ctx};
 const units={e1:{x:300,y:600},e2:{x:250,y:700}};
 const s=vm.createContext({VFX_TIMING:timing,Math,Number,Map,Promise,setTimeout,REDUCED_MOTION:reduced,state:{battleId:1,sound:false},
  document:{createElement:()=>sprite,querySelector:()=>null},window:{},performance:{now:()=>s.__now},
  getUnit:id=>units[id],WORLD:{width:960,height:540},authoredBodyHeight:()=>120,Image:class{constructor(){this.complete=true;this.naturalWidth=569;this.naturalHeight=446;}},authoredActions:new Set(),__now:0});
 vm.runInContext(clockSrc+'\n'+rng+'\n'+runtime.slice(start,end),s,{filename:'ult-overlay'});
 return s;
}
for(const reduced of [false,true])test(`overlay draws across the whole ultimate without NaN (reduced=${reduced})`,()=>{
 const s=overlayScope(reduced),{ctx,calls,bad}=recorder();
 const clock=s.makeVfxClock(hero.slug,'ultimate',ult.release,Math.max(ult.recovery,ult.vfxEnd),hero.battle.tempo.ultimate);
 clock.slow={...cin.slowmo};
 const info={spec:ult,def:{portrait:'p.webp',name:hero.name},clock,start:1,battleId:1,speed:1,targets:['e1','e2']};
 s.authoredActions.add(info);
 const wallEnd=s.vfxClockWall(clock,ult.vfxEnd);
 let drawn=0;
 for(let t=0;t<=wallEnd+50;t+=16){
  s.__now=1+t;
  if(!info.ultHitAt&&s.vfxClockAge(clock,t)>=ult.hits[cin.impact.hit])s.authoredUltImpact(info,0);
  const before=calls.length;s.drawAuthoredCinematic(ctx,1+t);s.drawAuthoredUltOverlay(ctx,1+t);if(calls.length>before)drawn++;
 }
 assert.deepEqual(bad,[],'no NaN/Infinity reached the canvas');
 assert.ok(info.ultHitAt>0,'impact registered');
 assert.ok(drawn>100,`overlay drew on ${drawn} frames`);
 assert.ok(calls.includes('fillRect'));
 if(!reduced)assert.ok(calls.includes('lineTo'),'bolts drawn');
 assert.ok(!calls.includes('fillText'),'the band writes no title: the running name banner does');
 // a different battle or no cinematic draws nothing
 const {ctx:c2,calls:k2}=recorder();info.battleId=2;s.drawAuthoredUltOverlay(c2,500);assert.equal(k2.length,0);
});

test('battle runtime wiring: overlay, impact, slow-motion and banner hand-off',()=>{
 assert.match(runtime,/function drawAuthoredBanner\(ctx,time\)\{\s*drawAuthoredUltOverlay\(ctx,time\);/);
 assert.match(runtime,/authoredUltImpact\(info,hit\);/);
 assert.match(runtime,/spec\.cinematic\?\.slowmo&&!\(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION\)\)info\.clock\.slow=/);
 assert.match(runtime,/&&!\(spec\.cinematic\?\.cutin&&spec\.cinematic\.cutin\.text!==false\)/);
 assert.match(runtime,/cin\.cutin\.layer==='behind'&&!\(typeof __hvIsSkipping/,'backdrop band is painted in the world pass');
 assert.match(runtime,/cin\.cutin&&cin\.cutin\.layer!=='behind'\)drawAuthoredUltCutin/,'and not again over the heroes');
 const battle=readFileSync('battle.html','utf8');
 assert.ok(battle.includes('function drawAuthoredUltOverlay('),'battle.html carries the synced runtime');
});

// Lang Van (owner 13/12/2026 "Làm Lăng Vân", then "giống kiểu lăng tiêu ko có sự sáng tạo gì khác"): not Lang Tieu's
// band in another colour but his own idea: the screen freezes (colour drains, frost grows in), the clones' spear
// whirls crack it, and on the hit the frozen frame shatters like glass. The clones stay.
test('Lang Van ultimate: freeze-and-shatter, its own look, clones kept, dry-run without NaN',()=>{
 const lv=JSON.parse(readFileSync('assets/characters/lang-van/hero.json','utf8'));
 const u=lv.battle.actions.ultimate,c=u.cinematic,f=c.freeze,at=u.hits[f.hit];
 assert.equal(u.clones,true,'clones kept');
 for(const k of ['freeze','impact','slowmo'])assert.ok(c[k],k);
 for(const k of ['cutin','storm','dim','zoom'])assert.equal(c[k],undefined,`no Lang Tieu ${k}`);
 assert.equal(c.slowmo.at,at,'slow-motion starts on the shatter');
 assert.equal(c.impact.hit,f.hit,'the shake lands on the shatter');
 assert.ok(f.from<f.crack&&f.crack<at&&f.spin<at,'frost, whirl and cracks all build up to the hit');
 assert.ok(at+f.fall<=u.vfxEnd,'the shards are gone inside the ultimate');
 for(const reduced of [false,true]){
  const s=overlayScope(reduced),{ctx,calls,bad}=recorder();
  const clock=s.makeVfxClock(lv.slug,'ultimate',u.release,Math.max(u.recovery,u.vfxEnd),lv.battle.tempo.ultimate);
  clock.slow={...c.slowmo};
  const info={spec:u,def:{portrait:'p.webp',name:lv.host.name},clock,start:1,battleId:1,speed:1,targets:['e1','e2'],actor:{x:80,y:500}};
  s.authoredActions.add(info);
  const wallEnd=s.vfxClockWall(clock,u.vfxEnd);let drawn=0,atHit=-1;
  for(let t=0;t<=wallEnd+50;t+=16){
   s.__now=1+t;
   if(!info.ultHitAt&&s.vfxClockAge(clock,t)>=at){s.authoredUltImpact(info,0);atHit=calls.length;}
   const before=calls.length;s.drawAuthoredCinematic(ctx,1+t);s.drawAuthoredUltOverlay(ctx,1+t);if(calls.length>before)drawn++;
  }
  assert.deepEqual(bad,[],'no NaN/Infinity reached the canvas');
  assert.ok(info.ultHitAt>0&&atHit>0,'impact registered');
  assert.ok(drawn>40,`overlay drew on ${drawn} frames`);
  assert.ok(!calls.includes('fillText'),'no title: the running name banner does it');
  const after=calls.slice(atHit);
  if(!reduced){
   assert.ok(calls.slice(0,atHit).includes('ellipse'),'twin-spear whirls before the hit');
   assert.ok(after.includes('clip')&&after.includes('drawImage'),'shards cut from the frozen frame after the hit');
   assert.ok(info.__fz&&info.__fz.snap===null,'the frame copy is let go once the shards are gone');
  }else assert.ok(!calls.includes('clip'),'no shards under reduced motion');
 }
 // the shards tile the whole screen, so the frozen frame breaks without a hole
 const s=overlayScope(false);
 for(const [W,H] of [[390,844],[844,390],[1920,1080]]){
  const g=s.authoredUltFreezeGeo(W,H,[{x:W*.7,y:H*.5},{x:W*.8,y:H*.3}]);
  const area=g.tris.reduce((n,t)=>{const [a,b,c2]=t.p;return n+Math.abs((b[0]-a[0])*(c2[1]-a[1])-(c2[0]-a[0])*(b[1]-a[1]))/2;},0);
  assert.ok(Math.abs(area-W*H)<1e-6*W*H,`${W}x${H}: ${area}`);
  assert.ok(g.tris.length>=32&&g.tris.length<=96,`${g.tris.length} shards`);
  assert.ok(g.frost.length>0&&g.edges.length>0);
 }
});
