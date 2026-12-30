import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=p=>createHash('sha256').update(p).digest('hex');
const slug='dang-phat-yeu-co',key='vfx-dp-full-material',h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],body=json('assets/characters/'+slug+'/runtime-meta.json'),runtime=read('src/runtime/authored-hero.js'),legacy=read('src/runtime/legacy-ult-scene.js');
test('exact original descriptor and provenance including old whole strike, all owner timing/cue/kit; original presentation dispatch retained',()=>{
 const old=structuredClone(h);delete old.battle.actions.ultimate.cinematic.sweep;old.battle.actions.ultimate.cinematic.strike=old.battle.actions.ultimate.cinematic.strike[0];
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'e37395afe22eedde93bb417598e94378a3a4cc61d407e7cc4be2ea6a7d7ffd2f');
 const v=structuredClone(pack);delete v.clips[key];assert.equal(sha(JSON.stringify(v,null,2)+'\n'),'228ad33cfe6dd1facf64f72cfae1d87921b148e3e6c6d04eb98403845bf5e915');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1490,1890,3650,4032]);
 assert.ok(runtime.includes("if(kind==='ultimate'&&!info.judgementActive&&typeof legacyUltScene"));
 assert.ok(legacy.includes("'dang-phat-yeu-co':{ // man-eater vines coil"));
 assert.ok(runtime.includes("drawAuthoredFlourishStrikes(ctx,info,age,'over')"));
 assert.ok(read('battle.html').includes(runtime));assert.ok(read('battle.html').includes(a.file));
 assert.equal(c.strike.length,6);assert.ok(c.strike.slice(1).every(x=>x.clip===key));assert.equal(c.sweep.clip,key);assert.equal(u.acting,undefined);
 });
test('complete original legacy + native authored bytes and new single page are <=28MiB, source and content hashes exact',()=>{
 const oldArt=JSON.parse(legacy.match(/const LEGACY_ULT_SCENE_ART=(.*?);/)[1])[slug];
 assert.deepEqual(Object.keys(oldArt),['bloom','cloud','glow','light','roots','vine']);
 const oldSceneBytes=Object.values(oldArt).reduce((n,k)=>n+k.cellW*k.cellH*k.cols*k.rows*4,0);
 const bytes=x=>x.atlasWidth*x.atlasHeight*4;
 const old=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+bytes(pack.clips['vfx-basic'])+bytes(pack.clips['vfx-ultimate']);
 const b=readFileSync('assets/vfx/'+slug+'/'+a.file);assert.equal(sha(b),a.sha256);assert.equal(b.length,a.bytes);
 assert.ok(a.file.includes(a.sha256.slice(0,8)));assert.equal(a.sourceRevision,'74c6bf17c910f5ae48e8bbf5c969e2afc70fdef4');
 assert.equal(a.sourceMaterials.length,5);for(const m of a.sourceMaterials)assert.ok(m.file.includes(m.sha256.slice(0,8)));
 assert.equal(bytes(a),2725632);assert.ok(old+oldSceneBytes+bytes(a)<=28*2**20);
});
test('single material page decoded transparent borders, no new white flash pixels',async()=>{
 const sharp=(await import('sharp')).default;
 const {data,info}=await sharp('assets/vfx/'+slug+'/'+a.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.width,a.atlasWidth);assert.equal(info.height,a.atlasHeight);
 for(let i=0;i<a.frames;i++){const ox=i%a.cols*a.cellW,oy=Math.floor(i/a.cols)*a.cellH;let visible=0;
 for(let y=0;y<a.cellH;y++)for(let x=0;x<a.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<3||y<3||x>=a.cellW-3||y>=a.cellH-3)assert.equal(data[j+3],0,'edge '+i);
 if(data[j+3]>=128){visible++;assert.ok(Math.min(data[j],data[j+1],data[j+2])<=220);}}
 assert.ok(visible>0,'cell '+i+' is painted');
 }
});
for(const side of [1,2])for(const n of [1,2,6])test('native strike and sweep same stage plan, finite actual material cells '+side+'/'+n,()=>{
 const actor={id:'me',team:side,x:side===1?520:1080,y:510},targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-side,x:side===1?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};
 g.window=g;vm.createContext(g);for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);
 g.authoredBodyHeight=x=>x.h||150;
 const art=Object.fromEntries([key,'vfx-ultimate'].map(k=>[k,{...pack.clips[k],pages:[{}]}]));
 const info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100,stagePlan:{hits:targets.map((t,i)=>({id:t.id,at:1890+i*120}))}};
 let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});
 g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<art[k].frames);draws.push([k,f]);};
 const old=JSON.stringify(info.stagePlan);for(let age=0;age<=4700;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,age);g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,3],[4,6],[7,9],[10,15],[16,20]])assert.ok(draws.some(([k,f])=>k===key&&f>=lo&&f<=hi));assert.ok(draws.some(([k])=>k==='vfx-ultimate'));assert.equal(JSON.stringify(info.stagePlan),old);
 g.__hvIsSkipping=()=>true;draws=[];g.drawAuthoredFlourishStrikes(ctx,info,2100,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,1600);assert.equal(draws.length,0);
});
