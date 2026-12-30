import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const slug='tam-lo-hong-nu',key='vfx-tamlo-full-hearth',heal='vfx-tamlo-full-recovery',
 h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],b=pack.clips[heal],body=json('assets/characters/'+slug+'/runtime-meta.json'),runtime=read('src/runtime/authored-hero.js');
test('Tâm Lô: all original body/kit/timing/paint declarations and provenance exact; only explicit new art',()=>{
 const old=structuredClone(h),x=old.battle.actions.ultimate.cinematic;
 assert.equal(x.strike.length,6);assert.ok(x.strike.slice(2).every(s=>s.clip===key));x.strike=x.strike.slice(0,2);
 assert.deepEqual(x.backdrop.art,['vfx-basic',key,heal]);assert.equal(x.backdrop.theme,'preflight-only');delete x.backdrop;
 assert.deepEqual(old.battle.healArt,{ultimate:{vfx:heal,scale:1.12,front:.82,ms:1500,over:true}});delete old.battle.healArt;
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'630bc58fc7e672f289cd2c356f66aeb2cd825e7d3856da96cc74019f62f98eab');
 const p=structuredClone(pack);delete p.clips[key];delete p.clips[heal];assert.equal(sha(JSON.stringify(p,null,2)+'\n'),'78648907d2e5b7080194a0b819f9a5ee1a7568e767646f30f6b48fb76081271b');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1430,1830,3590,4032]);assert.equal(u.area.stage.mode,'volley');assert.equal(u.area.stageVariant.kind,'salvo');assert.equal(u.area.stageVariant.n,3);assert.ok(c.wash&&c.linger&&c.feel.bloom);
 assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.cost,60);
 const fold=read('battle.html'),table=JSON.parse(fold.match(/var AUTHORED_HEROES=(\{[^\n]+\});/)[1]);assert.deepEqual(table[h.sourceId].battle,h.battle);
 assert.ok(fold.includes(runtime),'runtime unchanged and in fold');for(const k of [key,heal])assert.ok(fold.includes(pack.clips[k].file));
 // Existing positive-heal path, not a new combat trigger or substitution:
 assert.ok(!h.battle.healRite);assert.ok(fold.includes('if(!(amount>0))return;'));assert.ok(fold.includes("act?arts[act.kind]||null:null"));assert.ok(fold.includes("if(!g.art?.over)continue;"));
});
test('Tâm Lô: two compact RGBA pages with verified hashes and 25.32 MB cast budget',()=>{
 const bytes=x=>x.atlasWidth*x.atlasHeight*4,old=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+bytes(pack.clips['vfx-basic'])+bytes(pack.clips['vfx-ultimate']);
 for(const p of [a,b]){const buf=readFileSync('assets/vfx/'+slug+'/'+p.file);assert.equal(sha(buf),p.sha256);assert.equal(buf.length,p.bytes);assert.ok(p.file.includes(p.sha256.slice(0,8)));assert.equal(p.sourceRevision,'c6044db485685bb85ce6206429f126be40e09857');assert.ok(bytes(p)<12*2**20);}
 assert.equal(a.frames,32);assert.equal(b.frames,12);assert.equal(old+bytes(a)+bytes(b),25316608);assert.ok(old+bytes(a)+bytes(b)<=28*2**20);
});
test('Tâm Lô: all 44 new cells have transparent padded boundaries and no near-white visible pixels',async()=>{
 const sharp=(await import('sharp')).default;
 for(const p of [a,b]){const {data,info}=await sharp('assets/vfx/'+slug+'/'+p.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.width,p.atlasWidth);assert.equal(info.height,p.atlasHeight);
 for(let i=0;i<p.frames;i++){const ox=i%p.cols*p.cellW,oy=Math.floor(i/p.cols)*p.cellH;let visible=0;for(let y=0;y<p.cellH;y++)for(let x=0;x<p.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<4||y<4||x>=p.cellW-4||y>=p.cellH-4)assert.equal(data[j+3],0,'cell edge '+i);if(data[j+3]>=112){visible++;assert.ok(Math.max(data[j],data[j+1],data[j+2])<=220);}}assert.ok(visible>45,'material '+i);}}
});
for(const side of [1,2])for(const n of [1,2,6])test('Tâm Lô original stage + all seven native source groups '+side+'/'+n,()=>{
 const actor={id:'me',team:side,x:side===1?520:1080,y:510},targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-side,x:side===1?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};g.window=g;vm.createContext(g);
 for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);g.authoredBodyHeight=x=>x.h||150;
 const art=Object.fromEntries([key,'vfx-ultimate','vfx-basic'].map(k=>[k,{...pack.clips[k],pages:[{}]}]));const info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100,stagePlan:g.authoredStagePlan(u,actor,targets,art['vfx-ultimate'])};
 let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});
 g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<art[k].frames);draws.push([k,f]);};
 const before=JSON.stringify(info.stagePlan);for(let age=0;age<=6000;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,7],[8,15],[16,23],[24,31]])assert.ok(draws.some(([k,f])=>k===key&&f>=lo&&f<=hi),'group '+lo);
 assert.ok(draws.some(([k])=>k==='vfx-ultimate'));assert.ok(draws.some(([k])=>k==='vfx-basic'));assert.equal(JSON.stringify(info.stagePlan),before);
 const native=info.stagePlan.hits;for(const i of [3,4,5]){const st=c.strike[i],pcs=g.authoredStrikePieces(st,side===1?1:-1,targets,native,u.hits[0],333);assert.deepEqual(JSON.parse(JSON.stringify(pcs.map(p=>[p.id,p.T]).sort())),JSON.parse(JSON.stringify(native.map(p=>[p.id,p.at+st.at]).sort())));}
 g.__hvIsSkipping=()=>true;draws=[];g.drawAuthoredFlourishStrikes(ctx,info,1830,'under');g.drawAuthoredFlourishStrikes(ctx,info,1830,'over');assert.equal(draws.length,0);
 g.__hvIsSkipping=()=>false;g.drawAuthoredFlourishStrikes(ctx,info,6000,'under');g.drawAuthoredFlourishStrikes(ctx,info,6000,'over');assert.equal(draws.length,0,'finite aftermath');
});
