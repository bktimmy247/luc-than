import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Ulti flourishes from the 17/12/2026 reference video (owner: "Làm cả 5"): sweep, wash, slashes, linger. The whiteout
// is gone (owner 17/12/2026: "e ko được dùng chớp trắng nữa rất khó chịu") and the slashes are thin and sharp.
// Data checks (additive only, the hero's own frames, inside the ulti), then a dry run of every block over its window.
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
// Lăng Tiêu and Tịnh Mặc left this list on 23/12/2026: the owner picked staged ultimates for them (tests/ult-scene.test.mjs).
// Thiết Phiến Kê Nữ left it on 28/12/2026 for a staged one (tests/thiet-phien-ke-nu.test.mjs).
const HEROES={
 'bich-diep-thuyen-phu':['sweep','wash'],
 'lang-chan':['wash','linger'],
 'nguyet-diep':['slashes','wash','linger'], // linger added in ulti round 4 (owner 17/12/2026 "Làm cả 5")
 'qua-nhan-khong-mat':['wash'],
};
const BLOCKS=['sweep','wash','slashes','linger'];
const currentHero=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8'));
// Keep exercising the legacy Ref17 renderer after Nguyệt Điệp migrated to the staged painter.
const hero=slug=>slug==='nguyet-diep'?JSON.parse(readFileSync('tests/fixtures/nguyet-diep-vfx-baseline.json','utf8')):currentHero(slug);
const pack=slug=>JSON.parse(readFileSync(hero(slug).vfxMeta,'utf8'));
// Approved pre-Ref17 ultimate data at 0829939a2f11468c565bb427fd8bd0ca00822178.
// Canonical fingerprints avoid a moving origin/main and work in shallow checkouts.
// Scope this guard to ultimates so unrelated edits to a hero need no fixture update.
// Update a fingerprint only for an intentional, reviewed edit to those existing fields.
const PRE_REF17_ULTIMATE={
 'bich-diep-thuyen-phu': '41839db24bcf23d14b796ac3ee4cc3ee46a594a247321b333a392a2ecd9fa4bd',
 'lang-chan': 'bfe023bafde6e3cee4f3745dff935162aaca76e37ad26b7e58838855fcb8a248',
 'nguyet-diep': '0a647137305b3ce82e57fff5bf12b75c22d5f066fe52f9d53004d93418cca3e9',
 'qua-nhan-khong-mat': 'c2693c5568c08dee156e7363996762ca9f4c85fccd00f6566a6d31fd533dc8c2'
};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'
 ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const fingerprint=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');

test('each hero declares exactly its flourishes, owner-sourced, with the hero\'s own clips and frames',()=>{
 for(const [slug,want] of Object.entries(HEROES)){
  const h=hero(slug),u=h.battle.actions.ultimate,c=u.cinematic,clips=pack(slug).clips;
  assert.deepEqual(BLOCKS.filter(k=>c[k]).sort(),[...want].sort(),slug);
  const end=Math.max(u.vfxEnd||0,u.recovery||0,...u.hits);
  for(const k of want){
   const b=c[k];assert.match(b.source,/owner 17\/12\/2026/,`${slug} ${k}`);
   if(b.clip){const cl=clips[b.clip];assert.ok(cl,`${slug} ${k} ${b.clip}`);
    const fr=b.frames||[b.frame];for(const f of fr)assert.ok(Number.isInteger(f)&&f>=0&&f<cl.frames,`${slug} ${k} frame ${f}`);}
   if(b.hit!=null)assert.ok(b.hit>=0&&b.hit<u.hits.length,`${slug} ${k} hit`);
   for(const r of [b.crop,b.band])if(r)for(const v of r)assert.ok(v>=0&&v<=1,`${slug} ${k} range`);
  }
  if(c.sweep)assert.ok(c.sweep.from<c.sweep.to&&c.sweep.to<=u.hits[0],`${slug} sweep lands by the first hit`);
  if(c.wash)assert.ok(c.wash.from<c.wash.full&&c.wash.full<=c.wash.to&&c.wash.to+c.wash.out<=end+600,`${slug} wash window`);
  if(c.slashes)assert.ok(c.slashes.at+(c.slashes.count-1)*c.slashes.gap+c.slashes.ms<=end+600,`${slug} slashes window`);
 }
});

test('the Ref17 blocks preserve the prior ultimate outside those additions',()=>{
 for(const slug of Object.keys(HEROES)){
  const ultimate=hero(slug).battle.actions.ultimate;
  for(const key of BLOCKS)delete ultimate.cinematic[key];
  // Round 4 separately tests the approved Nguyệt Điệp strike layers.
  if(slug==='nguyet-diep') delete ultimate.cinematic.strike;
  // Quả Nhân's orchard draft adds one separately scoped visual block; preserve the original Ref17
  // fingerprint for every existing field, not a new fingerprint silently accepting other changes.
  if(slug==='qua-nhan-khong-mat'){
   assert.equal(fingerprint(ultimate.cinematic.spectacle),'4c2692012d153d153ec42262a57e45fd3e1af42a8a9ea45f1ee91d2331f68892','orchard-only descriptor');
   delete ultimate.cinematic.spectacle;
  }
  assert.equal(fingerprint(ultimate),PRE_REF17_ULTIMATE[slug],slug);
 }
});

function recorder(){
 const ops=[],bad=[];let depth=0;
 const num=(n,a)=>{for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))bad.push(n);};
 const grad={addColorStop(o,c){if(!(o>=0&&o<=1))bad.push('stop:'+o);if(/NaN|undefined/.test(c))bad.push('color:'+c);}};
 const t={canvas:{width:1280,height:800}};
 const ctx=new Proxy(t,{
  get(_,k){if(k in t)return t[k];
   if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='save')return()=>{depth++;};if(k==='restore')return()=>{depth--;};
   return(...a)=>{num(k,a);if(['fill','fillRect','drawImage'].includes(k))ops.push(k);};},
  set(_,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);
   if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha:'+v);
   if(typeof v==='string'&&/NaN|undefined/.test(v))bad.push(k+':'+v);t[k]=v;return true;}
 });
 return {ctx,ops,bad,depth:()=>depth};
}
function scope({reduced=false,skipping=false,now}){
 const a=runtime.indexOf('// ---- ulti flourishes from the 17/12/2026'),b=runtime.indexOf('function authoredUltImpact(');
 assert.ok(a>0&&b>a);
 const units={a1:{x:300,y:520,team:0,height:200},e1:{x:1065,y:340,team:1,height:200},e2:{x:1235,y:520,team:1,height:200},e3:{x:1065,y:700,team:1,height:200}};
 const sprites=[];
 const cv=()=>({width:0,height:0,getContext:()=>recorder().ctx});
 const s=vm.createContext({Math,Number,Map,Set,Array,Object,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,TEAM_ENEMY:1,
  state:{battleId:1},performance:{now:()=>now.t},document:{createElement:cv},
  getUnit:id=>units[id],__hvIsSkipping:()=>skipping,authoredBodyHeight:u=>u.height,
  authoredRng:seed=>{let x=(seed>>>0)||1;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};},
  authoredPage:()=>({ok:true}),authoredReady:im=>!!im&&im.ok,
  authoredSprite:(ctx,def,key,frame,x,y,scale,mirror,opts)=>{for(const v of [frame,x,y,scale,opts?.alpha??1])if(!Number.isFinite(v))sprites.push('bad');
   if(!(frame>=0&&frame<def.clips[key].frames))sprites.push('frame');sprites.push('ok');}});
 vm.runInContext(runtime.slice(a,b),s);
 return {s,sprites,units};
}
const defOf=slug=>{const clips={};for(const [k,c] of Object.entries(pack(slug).clips))clips[k]={...c,pageFrames:c.frames,pages:[{cols:c.cols,rows:c.rows}]};return {slug,clips};};

test('every flourish draws finite, balanced frames over its window and nothing outside it',()=>{
 for(const reduced of [false,true])for(const [slug,want] of Object.entries(HEROES)){
  const u=hero(slug).battle.actions.ultimate,c=u.cinematic,now={t:1000},{s,sprites}=scope({reduced,now});
  const info={start:1000,actor:{x:300,y:520,team:0},targets:['e1','e2','e3'],spec:u,def:defOf(slug)};
  const end=Math.max(u.vfxEnd||0,...u.hits)+5000;let drawn={};
  for(let age=0;age<=end;age+=17){
   now.t=1000+age;const r=recorder();
   if(c.wash){s.drawAuthoredFlourishWashGround(r.ctx,c.wash,.8);s.drawAuthoredFlourishWashTop(r.ctx,c.wash,.8,1280,800);if(r.ops.length)drawn.wash=1;}
   if(c.sweep){const n=sprites.length;s.drawAuthoredFlourishSweep(r.ctx,info,c.sweep,age);if(sprites.length>n){drawn.sweep=1;assert.ok(age>=c.sweep.from-1&&age<=c.sweep.to+260,`${slug} sweep@${age}`);}}
   if(c.slashes){const n=r.ops.length;s.drawAuthoredFlourishSlashes(r.ctx,info,c.slashes,age,1280,800);if(r.ops.length>n){drawn.slashes=1;assert.ok(age>=c.slashes.at,`${slug} slashes@${age}`);}}
   if(c.linger){s.authoredFlourishLingerPush(info,c.linger,age);const n=r.ops.length;s.drawAuthoredFlourishLingers(r.ctx,now.t);if(r.ops.length>n)drawn.linger=1;}
   assert.deepEqual(r.bad,[],`${slug}@${age}`);assert.equal(r.depth(),0,`${slug}@${age} save/restore`);
  }
  assert.ok(!sprites.includes('bad')&&!sprites.includes('frame'),slug);
  for(const k of want)assert.ok(drawn[k],`${slug} ${k} drew`);
  if(c.linger){assert.equal(s.authoredLingers.length,0,`${slug} lingers expire`);}
 }
});

test('skipping hides the flourishes and a changed battle drops the lingering fire',()=>{
 const u=hero('lang-chan').battle.actions.ultimate,c=u.cinematic,now={t:1000};
 let {s}=scope({skipping:true,now});
 const info={start:1000,actor:{x:300,y:520,team:0},targets:['e1','e2'],spec:u,def:defOf('lang-chan')};
 const r=recorder();s.authoredFlourishLingerPush(info,c.linger,u.hits[0]);now.t+=c.linger.delay+500;s.drawAuthoredFlourishLingers(r.ctx,now.t);assert.equal(r.ops.length,0);
 ({s}=scope({now}));s.authoredFlourishLingerPush({...info,lingerPushed:false},c.linger,u.hits[0]);assert.equal(s.authoredLingers.length,2);
 s.state.battleId=2;s.drawAuthoredFlourishLingers(recorder().ctx,now.t+c.linger.delay+100);assert.equal(s.authoredLingers.length,0);
});

test('the runtime wires the flourishes in and battle.html carries the same copy',()=>{
 for(const k of ['if(spec.cinematic?.sweep)drawAuthoredFlourishSweep(ctx,info,spec.cinematic.sweep,age);',
  'if(cin.wash&&!authoredFlourishSkip()&&!(info.orchardActive&&authoredOrchardReady(info)))drawAuthoredFlourishWashGround(',
  'if(cin.wash&&!(info.orchardActive&&authoredOrchardReady(info)))drawAuthoredFlourishWashTop(',
  'if(cin.linger)authoredFlourishLingerPush(info,cin.linger,age);',
  'if(cin.slashes&&!reduced)drawAuthoredFlourishSlashes(',
  'spec.cinematic?.sweep?.clip,spec.cinematic?.slashes?.clip,spec.cinematic?.linger?.clip,...(spec.wheels'])assert.ok(runtime.includes(k),k);
 const sec=runtime.slice(runtime.indexOf('// ---- ulti flourishes from the 17/12/2026'),runtime.indexOf('function authoredUltImpact(')).replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(sec,/\.filter\s*=|shadowBlur|getImageData|putImageData|playbackRate/);
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes(runtime),'battle.html carries the entire current authored runtime');
});

test('legacy wash remains wired for other heroes and every orchard fallback, but not a complete active orchard',()=>{
 const old=hero('lang-chan').battle.actions.ultimate.cinematic;
 const orchard=currentHero('qua-nhan-khong-mat').battle.actions.ultimate.cinematic;
 const cases=[
  {name:'other hero',slug:'lang-chan',cin:old,active:true,want:[1,1]},
  {name:'orchard kind cannot suppress another slug',slug:'lang-chan',active:true,want:[1,1]},
  {name:'Quả Nhân without orchard kind',cin:old,active:true,want:[1,1]},
  {name:'inactive orchard',active:false,want:[1,1]},
  {name:'missing page',missing:'vfx-orchard-fruit',want:[1,1]},
  {name:'unloaded image',unloaded:'vfx-orchard-grove',want:[1,1]},
  {name:'reduced motion',reduced:true,want:[1,1]},
  {name:'skip',skip:true,want:[0,0]},
  {name:'complete active orchard',want:[0,0]},
 ];
 for(const c of cases){
  const cin=c.cin||orchard,slug=c.slug||'qua-nhan-khong-mat',counts=[0,0];
  const clips=Object.fromEntries([...orchard.spectacle.art,'vfx-ultimate'].map(k=>[k,{pages:k===c.missing?[]:[{}]}]));
  const info={spec:{cinematic:{wash:cin.wash,spectacle:cin.spectacle}},def:{slug,clips},orchardActive:c.active??true,start:1000,speed:1,battleId:1};
  const ctx=recorder().ctx;
  const s=vm.createContext({Math,Number,Boolean,Object,Map,Set,Array,state:{battleId:1},authoredActions:new Set([info]),authoredLingers:[],
   REDUCED_MOTION:!!c.reduced,__hvIsSkipping:()=>!!c.skip,authoredFlourishSkip:()=>!!c.skip,
   authoredBackdropImg:(_,key)=>key===c.unloaded?null:{ok:true},
   drawAuthoredSpectacle:()=>{},drawAuthoredFlourishWashGround:()=>counts[0]++,drawAuthoredFlourishWashTop:()=>counts[1]++});
  // Execute the real runtime call sites and real readiness predicate, not copies of their conditions.
  for(const [start,end] of [
   ['function authoredCinematicLevel(','// ---- ultimate backdrop'],
   ['const AUTHORED_ORCHARD_ART=','function drawAuthoredOrchard('],
   ['function drawAuthoredUltOverlay(','// ---- ulti flourishes from the 17/12/2026'],
  ]){
   const a=runtime.indexOf(start),b=runtime.indexOf(end,a);assert.ok(a>=0&&b>a,start);
   vm.runInContext(runtime.slice(a,b),s);
  }
  s.drawAuthoredCinematic(ctx,2600);s.drawAuthoredUltOverlay(ctx,2600);
  assert.deepEqual(counts,c.want,c.name);
 }
});

// Idea 5: the level-up light pillar on the hero detail screen (folded fragment, installed by the build).
function domScope({level}){
 const made=[],listeners=[];let observer=null,timers=[];
 const el=tag=>{const e={tag,style:{},children:[],className:'',id:'',dataset:{},animations:[],
  setAttribute(){},appendChild(c){e.children.push(c);made.push(c);return c;},remove(){e.removed=true;},
  animate(frames,opts){for(const f of frames)for(const v of Object.values(f))if(typeof v==='string'&&/NaN|undefined|Infinity/.test(v))throw new Error('bad frame '+v);
   e.animations.push(opts);return {};},
  getBoundingClientRect:()=>({left:400,top:120,width:320,height:520}),querySelector:()=>null,closest:()=>null};return e;};
 const canvas=el('canvas'),stage=el('div');stage.querySelector=s=>s.includes('canvas')?canvas:null;
 const lv=el('button');lv.id='lvBtn';lv.closest=s=>s.split(',').includes('#lvBtn')?lv:null;
 const head=el('head'),body=el('body');
 const document={readyState:'complete',head,body,createElement:el,
  getElementById:id=>id==='lvBtn'?lv:made.find(m=>m.id===id&&!m.removed)||null,
  querySelector:s=>s==='#hdBody .hstage'?stage:null,
  addEventListener:(t,f,c)=>listeners.push({t,f,c})};
 class MO{constructor(f){observer=f;}observe(){}}
 class Element{}Object.setPrototypeOf(lv,Element.prototype);
 const s=vm.createContext({Image:class{},document,window:{innerHeight:800,matchMedia:()=>({matches:false})},MutationObserver:MO,Element,Math,Number,
  setTimeout:(f,ms)=>{timers.push(f);return 1;},heroLevel:()=>level.v,ST:{_heroDetailId:'tinh_mac'}});
 s.window.window=s.window;
 const html=readFileSync('src/ui/folded/upgrade-pillar-fx-body.html','utf8');
 const src=html.replace(/^<script id="hv-upgrade-pillar-fx-js">/,'').replace(/<\/script>\s*$/,'');
 vm.runInContext(src,s);
 const click=()=>{for(const l of listeners)if(l.t==='click'&&l.c)l.f({target:lv});};
 const mutate=()=>{observer();const t=timers;timers=[];for(const f of t)f();};
 return {click,mutate,body,canvas,head,flush:()=>{const t=timers;timers=[];for(const f of t)f();}};
}
test('a real level-up plays the pillar and the flying materials, a refused one plays nothing',()=>{
 const level={v:4},d=domScope({level});
 d.click();d.mutate();assert.equal(d.body.children.length,0,'no level change, no pillar');
 d.click();level.v=5;d.mutate();
 const root=d.body.children.find(c=>c.id==='hvUpPillar');assert.ok(root,'pillar root');
 const items=root.children.filter(c=>c.className==='upp-item');assert.ok(items.length>=6,'materials fly in');
 for(const it of items)assert.match(it.src,/^assets\/result-v7\/icons\/icon-[a-z-]+-[0-9a-f]{8}\.webp$/);
 assert.ok(root.children.some(c=>c.className==='upp-beam')&&root.children.some(c=>c.className==='upp-ring'));
 assert.equal(d.canvas.animations.length,1,'the hero lights up');
 assert.ok(d.head.children.some(c=>c.id==='hvUpPillarCss'));
 d.flush();assert.ok(root.removed,'overlay removed after it plays');
});
test('the build installs the pillar fragment once, after the star success FX',()=>{
 const build=readFileSync('scripts/build-static.mjs','utf8');
 const a=build.indexOf("readFileSync(join(root, 'src/ui/folded/star-success-fx-body.html')"),b=build.indexOf("fragment: 'upgrade-pillar-fx-body.html', id: 'hv-upgrade-pillar-fx-js', at: 'body'");
 assert.ok(a>0&&b>a);
 for(const icon of ['icon-vang-e67534a1.webp','icon-sach-exp-eae50b19.webp','icon-tinh-thong-d0d9461b.webp'])assert.ok(readFileSync('assets/result-v7/icons/'+icon).length>0,icon);
});

test('no white flash anywhere: no whiteout, no impact flash, no white cut-in wipe, no white crit flash',()=>{
 // owner 17/12/2026: "e ko được dùng chớp trắng nữa rất khó chịu"
 const all=readdirSync('assets/characters',{withFileTypes:true})
  .filter(entry=>entry.isDirectory()).map(entry=>`assets/characters/${entry.name}/hero.json`)
  .filter(path=>existsSync(path));
 assert.ok(all.length>0,'hero manifests are present');
 for(const f of all){const t=readFileSync(f,'utf8');assert.ok(!t.includes('"whiteout"'),f);}
 const code=runtime.replace(/\/\/[^\n]*/g,'');
 assert.ok(!code.includes('Whiteout')&&!code.includes('whiteout'),'whiteout code removed');
 assert.ok(!code.includes('fillStyle=imp.flashColor'),'impact paints no screen flash');
 assert.doesNotMatch(code,/fillStyle='#ffffff';ctx\.fillRect\(0,0,W,H\)/,'no white full-screen fill');
 const hit=readFileSync('src/runtime/battle-hit-feedback.js','utf8').replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(hit,/cameraFlash|255,255,255/,'a crit does not flash the screen');
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes(readFileSync('src/runtime/battle-hit-feedback.js','utf8')),'battle.html carries the crit change');
 assert.ok(!html.includes('drawAuthoredFlourishWhiteout'),'battle.html carries the flourish change');
});

test('the screen slashes are thin, hard-edged blades, not a blown-up blur',()=>{
 for(const slug of ['nguyet-diep']){
  const sl=hero(slug).battle.actions.ultimate.cinematic.slashes;
  assert.ok(sl.thick>0&&sl.thick<=.35,`${slug} thick ${sl.thick}`);
  assert.ok(sl.harden>=2,`${slug} harden`);assert.ok(sl.glow<=.3,`${slug} glow`);
  // drawn height against the stretch along the length: at most ~2.2x the painted cell, so the edge stays crisp
  const cl=pack(slug).clips[sl.clip],w=(sl.crop[2]-sl.crop[0])*cl.cellW,len=Math.hypot(1280,720)*sl.length;
  assert.ok(len/w*sl.thick<=2.2,`${slug} drawn ${(len/w*sl.thick).toFixed(2)}x tall`);
 }
 // the hardening multiplies the painted alpha by itself (destination-in with its own pixels), no pixel reads
 const now={t:1000},{s}=scope({now});const ops=[];
 const g={globalCompositeOperation:'source-over',globalAlpha:1,fillStyle:'',drawImage(){ops.push(g.globalCompositeOperation);},fillRect(){},
  createLinearGradient:()=>({addColorStop(){}})};
 s.document={createElement:()=>({width:0,height:0,getContext:()=>g})};
 const def=defOf('nguyet-diep');assert.ok(s.authoredFlourishCell(def,'vfx-basic',0,[0,.08,.42,.94],.12,null,3));
 assert.deepEqual(ops,['source-over','destination-in','destination-in'],'one draw, then the alpha cubed');
});

test('the lingering fire keeps burning after the ulti lets go of its atlas page',()=>{
 for(const slug of ['nguyet-diep','lang-chan']){
  const u=hero(slug).battle.actions.ultimate,li=u.cinematic.linger,now={t:1000},{s}=scope({now});
  const info={start:1000,actor:{x:300,y:520,team:0},targets:['e1','e2'],spec:u,def:defOf(slug)};
  s.authoredFlourishLingerPush(info,li,u.hits[li.hit||0]);
  s.authoredReady=()=>false; // the action ended and the page was evicted
  let drew=0;for(let d=li.delay+240;d<li.delay+li.ms-100;d+=97){now.t=1000+d;const r=recorder();s.drawAuthoredFlourishLingers(r.ctx,now.t);if(r.ops.length)drew++;}
  assert.ok(drew>10,`${slug} linger drew ${drew} frames without the page`);
 }
});

test('battle.html carries the current flourish blocks of every hero (resync after a hero.json edit)',()=>{
 const html=readFileSync(new URL('../battle.html',import.meta.url),'utf8');
 for(const slug of Object.keys(HEROES)){const c=currentHero(slug).battle.actions.ultimate.cinematic;
  for(const k of BLOCKS.filter(k=>c[k]))assert.ok(html.includes(JSON.stringify(c[k])),`${slug} ${k} is stale in battle.html: run scripts/hero/resync-authored-runtime.mjs`);}
});
