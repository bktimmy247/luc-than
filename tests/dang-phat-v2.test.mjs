import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tests/fixtures/dang-phat-v2-baseline.json'),after=json('assets/characters/dang-phat-yeu-co/hero.json'),u0=before.battle.actions.ultimate,u1=after.battle.actions.ultimate,pack=json(after.vfxMeta),body=json('assets/characters/dang-phat-yeu-co/runtime-meta.json').clips;
const boot=(units=[])=>{const g=vm.createContext({Math,Number,Map,Set,Array,Object,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,getUnit:id=>units.find(u=>u.id===id),document:{createElement:()=>({getContext:()=>null})}});g.window=g;vm.runInContext(read('src/runtime/authored-hero.js'),g);vm.runInContext(read('src/runtime/ult-painters.js'),g);g.authoredBodyHeight=u=>u.h||95;return g;};
test('scoped opt-in, all old authored nonvisual data and native time remain exact',()=>{
 const a=structuredClone(after),b=structuredClone(before);for(const x of [a,b]){delete x.battle.actions.ultimate.acting;delete x.battle.actions.ultimate.cinematic;}assert.deepEqual(a,b);
 assert.deepEqual(u1.hits,[1890]);assert.equal(u1.release,1490);assert.equal(u1.recovery,4032);assert.equal(u1.vfxEnd,3650);assert.equal(u1.acting.painter,'dang-phat-phe-hoa');assert.equal(u1.acting.readStage,true);
 assert.deepEqual(u1.cinematic.linger,u0.cinematic.linger);assert.deepEqual(u1.cinematic.strike,u0.cinematic.strike);assert.deepEqual(u1.cinematic.slowmo,u0.cinematic.slowmo);assert.deepEqual(u1.cinematic.zoom,u0.cinematic.zoom);assert.equal(u1.cinematic.impact.flash,0);
 const timing=json('src/runtime/vfx-timing.json');assert.deepEqual(timing.heroes['dang-phat-yeu-co'],{basic:'original',lead:'original'});const g=vm.createContext({VFX_TIMING:timing});vm.runInContext(read('src/runtime/vfx-clock.js'),g);
 for(const speed of [1,3])for(const t of [1490,1890,2410,3650,4032])assert.equal(g.vfxClockWall({...g.makeVfxClock('dang-phat-yeu-co','ultimate',1490,3650,speed,2160),slow:u0.cinematic.slowmo},t),g.vfxClockWall({...g.makeVfxClock('dang-phat-yeu-co','ultimate',1490,3650,speed,2160),slow:u1.cinematic.slowmo},t));
 assert.ok(read('battle.html').includes(JSON.stringify(u1.acting)));
});
test('new atlas hashes and cast envelope',()=>{let total=body.ultimate.pages.reduce((s,p)=>s+p.atlasWidth*p.atlasHeight*4/2**20,0);for(const key of [u1.area.vfx,u1.cinematic.linger.clip,...u1.acting.sprites]){const c=pack.clips[key],raw=readFileSync(new URL('../'+after.vfxBase+c.file,import.meta.url));assert.equal(createHash('sha256').update(raw).digest('hex'),c.sha256);const m=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(m<=12);total+=m;}assert.ok(total<=28,total+' MiB');});
test('missing a material page falls back, reduced motion falls back, other heroes unchanged',()=>{const g=boot(), clips=Object.fromEntries(u1.acting.sprites.map(k=>[k,{pages:[{src:k}]}])),info={def:{slug:'dang-phat-yeu-co',clips},spec:u1};g.authoredPage=(d,k)=>({k});g.authoredReady=im=>!!im;assert.equal(g.authoredDpSceneReady(info),true);g.authoredReady=im=>im.k!==u1.acting.sprites[0];assert.equal(g.authoredDpSceneReady(info),false);g.authoredReady=()=>true;g.REDUCED_MOTION=true;assert.equal(g.authoredDpSceneReady(info),false);g.REDUCED_MOTION=false;assert.equal(g.authoredDpSceneReady({...info,def:{...info.def,slug:'other'}}),false);});
function frame(P,hitPlan,us,t){const draws=[],a={depth:0,globalAlpha:1};let layer;const ctx=new Proxy(a,{get(o,k){if(k==='save')return()=>o.depth++;if(k==='restore')return()=>o.depth--;if(k in o)return o[k];return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));};}});const L=us.map((u,n)=>({...u,u,n,row:u.slot%3,col:u.slot>=3?1:0}));
 const A={ctx,age:t,H:95,L,hitPlan,k:(a,b)=>{const v=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)));return v*v*(3-2*v);},r:(i,s)=>{const x=Math.sin(i*12.1+s*31.1)*14753;return x-Math.floor(x);},low:false,P:(ref,dx=0,dy=0)=>({x:110+dx*95,y:410+dy*95}),dot(...v){assert.ok(v.slice(0,3).every(Number.isFinite));},sheet(k){return (f,x,y,h,r)=>assert.ok([f,x,y,h,r].every(Number.isFinite));},spr(k,f,x,y,h,o){assert.ok(pack.clips['vfx-ult-'+k],k);assert.ok([f,x,y,h,o.a??1].every(Number.isFinite));assert.ok(h>0&&f>=0&&f<pack.clips['vfx-ult-'+k].frames);if((o.a??1)>.004)draws.push({k,f,x,y,h,o,layer});}};
 for(const z of ['floor','mid','over']){layer=z;P[z](A);}assert.equal(a.depth,0);return draws;
}
for(const slots of [[0,1,2,3,4,5],[1,4],[5]])test('native staged bite hits exactly each occupied target, no visual mutation '+slots,()=>{
 const us=slots.map(i=>({id:'foe'+i,slot:i,hp:90000,x:240+(i>2?78:0),y:320+(i%3)*143,h:95})),g=boot(us),actor={id:'me',x:110,y:410,h:95,team:1};
 const plan=g.authoredStagePlan(u1,actor,us,pack.clips[u1.area.vfx]),old=g.authoredStagePlan(u0,actor,us,pack.clips[u0.area.vfx]);assert.equal(JSON.stringify(plan),JSON.stringify(old));const hp=plan.hits.map(h=>({at:h.at,index:h.i,targets:[h.id]}));assert.equal(hp.length,slots.length);
 const P=vm.runInContext('ULT_PAINTERS["dang-phat-phe-hoa"]',g),original=JSON.stringify(us);
 for(const b of hp){const s=us.find(u=>u.id===b.targets[0]),matches=d=>d.k==='dp2-plant'&&d.f===10&&Math.abs(d.x-(s.x+.59*s.h))<.001&&Math.abs(d.y-(s.y+.125*s.h))<.001&&!d.o.clip;
  assert.ok(!frame(P,hp,us,b.at-1).some(matches));assert.equal(frame(P,hp,us,b.at).filter(matches).length,1);
 }
 for(let t=0;t<=4032;t+=29)for(const d of frame(P,hp,us,t))assert.ok(d.o.a>=0&&d.o.a<=1.00001);assert.equal(frame(P,hp,us,4032).length,0);assert.equal(JSON.stringify(us),original);
});

test('hybrid uses the exact previous art and separates pre-hit depth, contact and final rear bloom',()=>{
 const names=['roots','vine','bloom','glow'];
 for(const name of names){const d=pack.clips['vfx-ult-dp3-'+name],source=readFileSync(new URL('../'+d.sourceAsset,import.meta.url));assert.equal(createHash('sha256').update(source).digest('hex'),d.sourceSha256);assert.equal(d.blend,'source-over');}
 assert.equal(u1.acting.hybridLegacy,true);
 const us=[0,1,2,3,4,5].map(i=>({id:'foe'+i,slot:i,hp:90000,x:240+(i>2?78:0),y:320+(i%3)*143,h:95})),g=boot(us),actor={id:'me',x:110,y:410,h:95,team:1};
 const hp=g.authoredStagePlan(u1,actor,us,pack.clips[u1.area.vfx]).hits.map(h=>({at:h.at,index:h.i,targets:[h.id]})),first=Math.min(...hp.map(b=>b.at)),last=Math.max(...hp.map(b=>b.at));
 const P=vm.runInContext('ULT_PAINTERS["dang-phat-phe-hoa"]',g);
 const opening=frame(P,hp,us,first-460),hit=frame(P,hp,us,first+75),climax=frame(P,hp,us,last+240);
 assert.equal(opening.filter(d=>d.k==='dp3-roots'&&d.layer==='floor').length,1);
 assert.ok(opening.some(d=>d.k==='dp2-floor')&&opening.some(d=>d.k==='dp3-vine'));
 assert.ok(!frame(P,hp,us,first-1).some(d=>d.k==='dp3-glow'));
 assert.ok(hit.some(d=>d.k==='dp3-glow'&&d.layer==='over')&&hit.some(d=>d.k==='dp2-eruption'));
 assert.ok(!frame(P,hp,us,last-1).some(d=>d.k==='dp3-bloom'));
 assert.ok(climax.some(d=>d.k==='dp3-bloom'&&d.layer==='floor'));
 for(let i=0;i<=4032;i+=29)for(const d of frame(P,hp,us,i)){if(d.k.startsWith('dp3-')){assert.equal(d.layer,d.k==='dp3-glow'?'over':'floor');assert.ok(d.o.a<=.92&&d.o.a>=0);}}
 assert.equal(frame(P,hp,us,4032).length,0);
});
