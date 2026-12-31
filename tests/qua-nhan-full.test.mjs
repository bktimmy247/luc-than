import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const slug='qua-nhan-khong-mat',key='vfx-qn-full-orchard',h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],body=json('assets/characters/'+slug+'/runtime-meta.json'),runtime=read('src/runtime/authored-hero.js');
test('full-additive Quả Nhân preserves every original descriptor and provenance byte; all five new layers named',()=>{
 const old=structuredClone(h),x=old.battle.actions.ultimate.cinematic;assert.equal(x.strike.length,5);
 assert.deepEqual(x.strike.map(v=>[v.clip,v.frames,v.impact,v.pieces,v.layer,v.entry,v.at]),[
 [key,[0,7],5,'one','under',undefined,-600],[key,[8,15],13,'one','under',undefined,-50],
 [key,[16,23],21,'each',undefined,'fall',0],[key,[24,31],24,'each','under','none',0],[key,[32,39],32,'each','under','none',220]]);
 assert.equal(x.backdrop.theme,'preflight-only');assert.deepEqual(x.backdrop.art,[key]);
 assert.ok(x.strike.every(s=>s.source.startsWith('Full additive Quả Nhân: ')));delete x.strike;delete x.backdrop;
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'edad1ae59a6cf97e9f64cfb00499df52aacb563e64f8c823f0c2bf792d6573fd');
 const v=structuredClone(pack);delete v.clips[key];assert.equal(sha(JSON.stringify(v,null,2)+'\n'),'048491a1b2df2d6893af84e939523f38d2ce759ba419e90755c402c0275ddd31');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1210,1610,3370,4032]);
 assert.equal(u.area.stage.mode,'erupt');assert.equal(u.area.stageVariant.kind,'grow');assert.ok(c.wash&&c.feel.bloom);assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.cost,60);
 assert.ok(runtime.includes('...(spec.cinematic?.backdrop?.art||[])'));assert.ok(read('battle.html').includes(runtime));assert.ok(read('battle.html').includes(a.file));
});
test('compact atlas content and provenance, complete cast lease under 28 MiB',()=>{
 const bytes=x=>x.atlasWidth*x.atlasHeight*4,old=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+bytes(pack.clips['vfx-ultimate']);
 const b=readFileSync('assets/vfx/'+slug+'/'+a.file);assert.equal(sha(b),a.sha256);assert.equal(b.length,a.bytes);assert.equal(a.frames,40);
 assert.equal(bytes(a),304*240*40*4);assert.equal(old+bytes(a),26592000);assert.ok(old+bytes(a)<=28*2**20);assert.ok(a.file.includes(a.sha256.slice(0,8)));assert.equal(a.sourceRevision,'87ffda26b6b42a818e1c9d5c9fa272bc1431e0f5');
});
test('every material cell has transparent edges and no new near-white pixels',async()=>{
 const sharp=(await import('sharp')).default;const {data,info}=await sharp('assets/vfx/'+slug+'/'+a.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.width,a.atlasWidth);assert.equal(info.height,a.atlasHeight);
 for(let i=0;i<a.frames;i++){const ox=i%a.cols*a.cellW,oy=Math.floor(i/a.cols)*a.cellH;let visible=0;for(let y=0;y<a.cellH;y++)for(let x=0;x<a.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<4||y<4||x>=a.cellW-4||y>=a.cellH-4)assert.equal(data[j+3],0,'cell edge '+i);if(data[j+3]>=112){visible++;assert.ok(Math.max(data[j],data[j+1],data[j+2])<=220);}}assert.ok(visible>60,'material '+i);}
});
for(const side of ['player','enemy'])for(const n of [1,2,6])test('native grow plan and all five new groups, both teams '+side+'/'+n,()=>{
 const foe=side==='player'?'enemy':'player',actor={id:'me',team:side,x:side==='player'?520:1080,y:510},targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:foe,x:side==='player'?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:'enemy',document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};g.window=g;vm.createContext(g);
 for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);g.authoredBodyHeight=x=>x.h||150;
 const art=Object.fromEntries([key,'vfx-ultimate'].map(k=>[k,{...pack.clips[k],pages:[{}]}]));const info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100,stagePlan:g.authoredStagePlan(u,actor,targets,art['vfx-ultimate'])};
 const old=structuredClone(u);delete old.cinematic.strike;delete old.cinematic.backdrop;assert.equal(JSON.stringify(info.stagePlan),JSON.stringify(g.authoredStagePlan(old,actor,targets,art['vfx-ultimate'])));
 let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});
 g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<art[k].frames);draws.push([k,f]);};
 const before=JSON.stringify(info.stagePlan);for(let age=0;age<=6000;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,7],[8,15],[16,23],[24,31],[32,39]])assert.ok(draws.some(([k,f])=>k===key&&f>=lo&&f<=hi),'group '+lo);
 assert.equal(JSON.stringify(info.stagePlan),before);
 const native=info.stagePlan.hits;for(const i of [2,3,4]){const b=c.strike[i],pcs=g.authoredStrikePieces(b,side==='player'?1:-1,targets,native,u.hits[0],333);assert.deepEqual(JSON.parse(JSON.stringify(pcs.map(p=>[p.id,p.T]).sort())),JSON.parse(JSON.stringify(native.map(p=>[p.id,p.at+b.at]).sort())));}
 g.__hvIsSkipping=()=>true;draws=[];g.drawAuthoredFlourishStrikes(ctx,info,1610,'under');g.drawAuthoredFlourishStrikes(ctx,info,1610,'over');assert.equal(draws.length,0);
 g.__hvIsSkipping=()=>false;g.drawAuthoredFlourishStrikes(ctx,info,6000,'under');g.drawAuthoredFlourishStrikes(ctx,info,6000,'over');assert.equal(draws.length,0,'finite aftermath');
});
