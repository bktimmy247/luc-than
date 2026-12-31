import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const slug='tieu-linh',key='vfx-tieu-full-grove',h=json('assets/characters/'+slug+'/hero.json'),u=h.battle.actions.ultimate,c=u.cinematic,pack=json(h.vfxMeta),a=pack.clips[key],body=json('assets/characters/'+slug+'/runtime-meta.json'),runtime=read('src/runtime/authored-hero.js');
test('Tiểu Linh preserves the entire original hero descriptor and original VFX metadata, adding only one painted atlas, native strikes and petals',()=>{
 const old=structuredClone(h),x=old.battle.actions.ultimate.cinematic;
 assert.equal(x.strike.length,8);assert.ok(x.strike.slice(1).every(v=>v.clip===key));x.strike=x.strike[0];assert.equal(x.slashes.clip,key);delete x.slashes;
 assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'99541035a4c56dfa331e02dba44ea9aebfdb9b3c1ed5ab1ee1c3c4ab634c5f57');
 const p=structuredClone(pack);delete p.clips[key];assert.equal(sha(JSON.stringify(p,null,2)+'\n'),'18f4357d106dcfbf50580365026c3264585e4612350c5d4f439deb1107304237');
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[2740,3140,4900,6000]);assert.equal(h.battle.tempo.ultimate,1.4);
 assert.ok(c.sweep&&c.wash&&c.linger&&c.feel);assert.equal(c.feel.victim.flash,.9);assert.equal(c.wash.color,'#e890b8','original victim tint, not extra white');assert.deepEqual(c.slashes.frames,[29,30,31]);assert.equal(c.slashes.glow,0);
 assert.ok(runtime.includes('spec.cinematic?.slashes?.clip'),'new material participates in native preflight');assert.equal(h.kit.ultimate.cost,60);
 const folded=JSON.parse(read('battle.html').match(/var AUTHORED_HEROES=(.*);\nvar AUTHORED_HERO_IDS=/)[1]);
 assert.deepEqual(folded.hero_splus_tieu_linh.battle,h.battle);assert.equal(folded.hero_splus_tieu_linh.clips[key].pages[0].src,'assets/vfx/'+slug+'/'+a.file);
 assert.ok(read('battle.html').includes(runtime));assert.ok(runtime.includes('drawAuthoredFlourishStrikes'));
});
test('new grove atlas within one-cast decoded budget and original prop provenance',()=>{
 const bytes=x=>x.atlasWidth*x.atlasHeight*4,old=body.clips.ultimate.pages.reduce((n,p)=>n+bytes(p),0)+bytes(pack.clips['vfx-basic'])+bytes(pack.clips['vfx-ultimate']);
 const b=readFileSync('assets/vfx/'+slug+'/'+a.file);assert.equal(sha(b),a.sha256);assert.equal(b.length,a.bytes);assert.equal(a.frames,32);assert.equal(bytes(a),7962624);assert.ok(old+bytes(a)<=28*2**20);
 assert.equal(a.sourceMaterials.length,8);for(const m of a.sourceMaterials)assert.ok(m.file.includes(m.sha256.slice(0,8)));
});
test('each new painted cell nonempty, four transparent border pixels, no near white',{skip:process.env.HV_TL_NO_SHARP==='1'},async()=>{
 const sharp=(await import('sharp')).default;const {data,info}=await sharp('assets/vfx/'+slug+'/'+a.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,a.atlasWidth);assert.equal(info.height,a.atlasHeight);
 for(let i=0;i<a.frames;i++){const ox=i%a.cols*a.cellW,oy=Math.floor(i/a.cols)*a.cellH;let visible=0;for(let y=0;y<a.cellH;y++)for(let x=0;x<a.cellW;x++){const j=((oy+y)*info.width+ox+x)*4;if(x<4||y<4||x>=a.cellW-4||y>=a.cellH-4)assert.equal(data[j+3],0,'cell edge '+i);if(data[j+3]>=128){visible++;assert.ok(Math.max(data[j],data[j+1],data[j+2])<=220);}}assert.ok(visible>15,'material '+i);}
});
for(const side of [1,2])for(const n of [1,2,6])test('native strike layer groups finite, no mutation of original single hit '+side+'/'+n,()=>{
 const actor={id:'me',team:side,x:side===1?520:1080,y:510},targets=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-side,x:side===1?1010+(i>=3?140:0):590-(i>=3?140:0),y:350+i%3*155,h:150})),byId=Object.fromEntries(targets.map(x=>[x.id,x]));
 const g={Math,Number,Array,Object,String,JSON,Map,Set,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>byId[id],__hvIsSkipping:()=>false};g.window=g;vm.createContext(g);for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g);g.authoredBodyHeight=x=>x.h||150;
 const art=Object.fromEntries([key,'vfx-ultimate','vfx-basic'].map(k=>[k,{...pack.clips[k],pages:[{}]}]));const info={spec:u,actor,def:{slug,clips:art},targets:targets.map(x=>x.id),start:100};
 let depth=0,draws=[];const ctx=new Proxy({},{get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;return ()=>{};}});g.authoredSprite=(ctx,d,k,f,x,y,s,mir,o)=>{assert.ok([f,x,y,s,o.alpha].every(Number.isFinite));assert.ok(s>0&&f>=0&&f<art[k].frames);draws.push([k,f]);};
 for(let age=0;age<=6000;age+=20){g.drawAuthoredFlourishStrikes(ctx,info,age,'under');g.drawAuthoredFlourishSweep(ctx,info,c.sweep,age);g.drawAuthoredFlourishStrikes(ctx,info,age,'over');assert.equal(depth,0);}
 for(const [lo,hi] of [[0,5],[6,11],[12,18],[19,24],[25,28]])assert.ok(draws.some(([k,f])=>k===key&&f>=lo&&f<=hi),'group '+lo);assert.ok(draws.some(([k])=>k==='vfx-basic'));
 for(const i of [5,6]){const b=c.strike[i],pcs=g.authoredStrikePieces(b,side===1?1:-1,targets,null,u.hits[0],333);assert.equal(pcs.length,n);assert.ok(pcs.every(p=>p.T===3140),'all physical contacts coincide with the single native AOE hit');}
 g.__hvIsSkipping=()=>true;draws=[];g.drawAuthoredFlourishStrikes(ctx,info,3140,'under');g.drawAuthoredFlourishStrikes(ctx,info,3140,'over');assert.equal(draws.length,0);g.__hvIsSkipping=()=>false;g.drawAuthoredFlourishStrikes(ctx,info,6000,'under');g.drawAuthoredFlourishStrikes(ctx,info,6000,'over');assert.equal(draws.length,0,'finite new and old strike presentation');
});
