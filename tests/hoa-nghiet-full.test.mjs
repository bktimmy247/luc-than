import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const slug='hoa-nghiet-nu',key='vfx-hoan-full-crimson',h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],body=json('assets/characters/'+slug+'/runtime-meta.json'),runtime=read('src/runtime/authored-hero.js'),legacy=read('src/runtime/legacy-ult-scene.js');
test('Hoa Nghiệt complete old source descriptor unchanged after removing exactly four new strikes, physical petal streaks, restoring original single strike',()=>{
 const old=structuredClone(h),x=old.battle.actions.ultimate.cinematic;assert.equal(x.strike.length,5);assert.ok(x.strike.slice(1).every(v=>v.clip===key));x.strike=x.strike[0];assert.equal(x.slashes.clip,key);delete x.slashes;
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'2f7c1aa8c9a3b8d5f517b666f599f2e1fbe532c1ad23eacc7a22099b22000b52');
 const v=structuredClone(pack);delete v.clips[key];assert.equal(sha(JSON.stringify(v,null,2)+'\n'),'70125e7871a025dad4e4ab46f852494d7aa460d7b3eb2e5da5077fb96b7d039f');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1930,2330,4032,4032]);assert.equal(u.area.stage.mode,'wave');assert.equal(u.area.stageVariant.kind,'trail');
 assert.ok(c.sweep&&c.wash&&c.linger&&c.feel);assert.equal(c.slashes.clip,key);assert.deepEqual(c.slashes.frames,[20,21,22]);assert.equal(c.slashes.glow,0);assert.ok(c.slashes.at>=u.hits[0]&&c.slashes.at+2*c.slashes.gap+c.slashes.ms<=u.vfxEnd);assert.ok(runtime.includes('spec.cinematic?.slashes?.clip'),'real independent painted screen layer is also preflighted by existing runtime');assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.cost,60);assert.ok(read('battle.html').includes(runtime));assert.ok(read('battle.html').includes(a.file));
 const art=JSON.parse(legacy.match(/const LEGACY_ULT_SCENE_ART=(.*?);/)[1]);assert.equal(art[slug],undefined,'no separate preexisting legacy scene; authored native chain stays');
});
test('one bounded optional native atlas, exact content and own source material hash',()=>{
 const bytes=x=>x.atlasWidth*x.atlasHeight*4,old=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+bytes(pack.clips['vfx-basic'])+bytes(pack.clips['vfx-ultimate']);
 const b=readFileSync('assets/vfx/'+slug+'/'+a.file);assert.equal(sha(b),a.sha256);assert.equal(b.length,a.bytes);assert.equal(a.frames,24);assert.equal(bytes(a),5971968);assert.ok(old+bytes(a)<=28*2**20);assert.ok(a.file.includes(a.sha256.slice(0,8)));assert.equal(a.sourceMaterials[0].sha256,pack.clips['vfx-ultimate'].sha256);
});
test('every crimson painted cell nonempty, four transparent border pixels, no new near-white',async()=>{
 const sharp=(await import('sharp')).default;const {data,info}=await sharp('assets/vfx/'+slug+'/'+a.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,a.atlasWidth);assert.equal(info.height,a.atlasHeight);
 for(let i=0;i<a.frames;i++){const ox=i%a.cols*a.cellW,oy=Math.floor(i/a.cols)*a.cellH;let visible=0;for(let y=0;y<a.cellH;y++)for(let x=0;x<a.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<4||y<4||x>=a.cellW-4||y>=a.cellH-4)assert.equal(data[j+3],0,'cell edge '+i);if(data[j+3]>=128){visible++;assert.ok(Math.max(data[j],data[j+1],data[j+2])<=220);}}assert.ok(visible>100,'material '+i);}
});
for(const side of [1,2])for(const n of [1,2,6])test('native strike material finite and no stage or old sweep mutations '+side+'/'+n,()=>{
 const actor={id:'me',team:side,x:side===1?520:1080,y:510},targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-side,x:side===1?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};g.window=g;vm.createContext(g);for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);g.authoredBodyHeight=x=>x.h||150;
 const art=Object.fromEntries([key,'vfx-ultimate','vfx-basic'].map(k=>[k,{...pack.clips[k],pages:[{}]}]));const info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100,stagePlan:g.authoredStagePlan(u,actor,targets,art['vfx-ultimate'])};
 let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<art[k].frames);draws.push([k,f]);};
 const before=JSON.stringify(info.stagePlan);for(let age=0;age<=5200;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,age);g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,5],[6,12],[13,18],[19,23]])assert.ok(draws.some(([k,f])=>k===key&&f>=lo&&f<=hi),'group '+lo);assert.ok(draws.some(([k])=>k==='vfx-ultimate'));assert.ok(draws.some(([k])=>k==='vfx-basic'));assert.equal(JSON.stringify(info.stagePlan),before);
 const native=info.stagePlan.hits;for(const i of [3,4]){const b=c.strike[i],pcs=g.authoredStrikePieces(b,side===1?1:-1,targets,native,u.hits[0],333);assert.deepEqual(JSON.parse(JSON.stringify(pcs.map(p=>[p.id,p.T]).sort())),JSON.parse(JSON.stringify(native.map(p=>[p.id,p.at+b.at]).sort())));}
 g.__hvIsSkipping=()=>true;draws=[];g.drawAuthoredFlourishStrikes(ctx,info,2330,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,2100);assert.equal(draws.length,0);
 g.__hvIsSkipping=()=>false;g.drawAuthoredFlourishStrikes(ctx,info,5200,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,5200);g.drawAuthoredFlourishStrikes(ctx,info,5200,'over');assert.equal(draws.length,0,'finite new and old strike/sweep presentation');
});
