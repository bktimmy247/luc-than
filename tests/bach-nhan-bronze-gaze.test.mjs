import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';import sharp from 'sharp';
const path='assets/characters/bach-nhan-dong-nhan/',root='assets/vfx/bach-nhan-dong-nhan/',hero=()=>JSON.parse(readFileSync(path+'hero.json','utf8')),pack=()=>JSON.parse(readFileSync(root+'provenance.json','utf8')),sha=b=>createHash('sha256').update(b).digest('hex'),str=x=>JSON.stringify(x,null,2)+'\n';
const keys=['main-eye','small-eye','relic','impact','cloud','gaze','shard','reflection'].map(k=>'vfx-bn-'+k),runtime=readFileSync('src/runtime/authored-hero.js','utf8'),clips=pack().clips,u=hero().battle.actions.ultimate,bd=u.cinematic.backdrop;
test('original Bách Nhãn name/body/200% AOE/native gaze stage, +30% critical damage, execute <15%, exact old backdrop and SFX',()=>{
 const h=hero(),a=h.battle.actions.ultimate,p=pack();
 assert.equal(h.kit.ultimate.name,'Tuyệt Kỹ Bách');assert.equal(a.release,2290);assert.deepEqual(a.hits,[2690]);assert.equal(a.recovery,4032);assert.equal(a.vfxEnd,4032);
 assert.equal(a.area.stage.mode,'volley');assert.equal(a.area.stageVariant.kind,'gaze');assert.equal(a.area.stage.impactFrame,13);assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.fx.target,'aoe_enemy');assert.equal(h.kit.ultimate.cost,60);assert.equal(h.battle.tempo.ultimate,1.2);
 assert.match(readFileSync('src/domain/combat/authored-effects-registry.mjs','utf8'),/bach_nhan_dong_nhan:.*"status":"critDamage","value":0\.3,"turns":2.*"do":"execute","belowHp":0\.15/);
 assert.deepEqual(a.cinematic.bronzeGaze.art,keys);assert.deepEqual(a.sfx.map(x=>[x.cue,x.at]),[['bach-nhan-dong-nhan-ultimate','release'],['bach-nhan-dong-nhan-ultimate-vfx','release'],['bach-nhan-dong-nhan-ultimate-hit','hit']]);
 delete a.cinematic.bronzeGaze;for(const k of keys)delete p.clips[k];
 assert.equal(sha(str(h)),'2ec6f913c9c8bea61a4aaad9b4651a0e306502fe8ba78522d18afc475f08dd7f');assert.equal(sha(str(p)),'69e188a9838a9a1f6d561ab8e4097b6606b69499eb7c6dcfcfb597961fc7eec8');
});
test('eight hashed true RGBA pages, owner source crop provenance; ≤7 MiB new and ≤28 MiB native conservative complete pack',async()=>{
 let sum=0;assert.equal(sha(readFileSync(root+clips['vfx-ultimate'].file)),'bc2f7d5cf1472cdf69213bb4f599ef30222deef10dacddaec391390c7937603f');
 for(const k of keys){
  const c=clips[k],f=readFileSync(root+c.file);assert.equal(sha(f),c.sha256);const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);assert.equal(c.blend,'source-over');sum+=info.width*info.height*4;assert.ok(info.width<=4096&&info.height<=4096&&info.width*info.height*4<=12*2**20);
  for(let i=0;i<c.frames;i++)for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
   const z=((Math.floor(i/c.cols)*c.cellH+y)*info.width+i%c.cols*c.cellW+x)*4;
   if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(data[z+3],0,k+' alpha edge');
   assert.ok(!(data[z+3]>=128&&Math.min(data[z],data[z+1],data[z+2])>200),k+' near-white');
  }
  if(['main-eye','small-eye','relic','impact'].some(s=>k.endsWith(s)))assert.equal(c.sourceSha256,'bc2f7d5cf1472cdf69213bb4f599ef30222deef10dacddaec391390c7937603f');
 }
 assert.ok(sum<=7*2**20);
 const body=JSON.parse(readFileSync(path+'runtime-meta.json','utf8')).clips.ultimate.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 const old=[u.area.vfx,...bd.art].reduce((n,k)=>n+clips[k].atlasWidth*clips[k].atlasHeight*4,0);assert.ok(sum+body+old<=28*2**20);
});
function scope({enemy=false,size=6,reduced=false,skip=false,ready=true,mobile=true}={}){
 const xs=enemy?(mobile?[720,630]:[530,390]):(mobile?[870,960]:[1070,1230]),as=enemy?(mobile?[960,870]:[1230,1070]):(mobile?[630,720]:[390,530]);
 const slots=Array.from({length:size},(_,i)=>({id:'e'+i,x:xs[Math.floor(i/3)],y:[340,520,700][i%3],slot:i,team:enemy?'player':'enemy',h:91,hp:90}));
 const actor={id:'me',x:as[1],y:520,team:enemy?'enemy':'player',h:91,hp:90},map=Object.fromEntries([...slots,actor].map(t=>[t.id,t])),def={slug:'bach-nhan-dong-nhan',clips:Object.fromEntries([...keys,...bd.art].map(k=>{const c=clips[k];return[k,{...c,pages:[{cols:c.cols,rows:c.rows,src:c.file}]}]}))};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,__hvIsSkipping:()=>skip,getUnit:id=>map[id],authoredBodyHeight:t=>t.h,battleViewportSize:()=>({width:mobile?390:960,height:mobile?804:540}),battleWorldCropForViewport:()=>mobile?{left:589,right:1011,top:0,bottom:870,width:422,height:870}:{left:0,right:1600,top:0,bottom:870,width:1600,height:870},authoredPage:(d,k)=>({key:k,w:d.clips[k].atlasWidth,h:d.clips[k].atlasHeight}),authoredReady:im=>ready||!im.key.startsWith('vfx-bn-')});
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 const info={actor,spec:u,def,targets:slots.map(t=>t.id),stagePlan:{hits:slots.map((t,i)=>({...t,i,at:2690+i*90}))}};
 return {s,info,slots};
}
function recorder(){
 let depth=0,ops=0,images={},bad=[];const target={};
 const ctx=new Proxy(target,{get(_,k){if(k in target)return target[k];if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;
  if(k==='drawImage')return(im,sx,sy,sw,sh,x,y,w,h)=>{ops++;images[im.key]=(images[im.key]||0)+1;if(![sx,sy,sw,sh,x,y,w,h].every(Number.isFinite)||sx<0||sy<0||sw<=0||sh<=0||sx+sw>im.w||sy+sh>im.h||w<=0||h<=0)bad.push(k);};
  if(k==='fillRect')return(...a)=>{ops++;if(!a.every(Number.isFinite))bad.push(k);};
  return(...a)=>{if(a.some(x=>typeof x==='number'&&!Number.isFinite(x)))bad.push(k);};
 },set(_,k,v){if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha');if(k==='filter'||k==='shadowBlur')bad.push(k);target[k]=v;return true;}});
 return {ctx,images,bad,depth:()=>depth,ops:()=>ops};
}
test('both team directions, 2/6 targets, portrait/desktop: original native staggered stagePlan strictly read-only, single main eye and per-hit reflected contacts',()=>{
 for(const enemy of [false,true])for(const mobile of [false,true])for(const size of [2,6]){
  const {s,info}=scope({enemy,mobile,size}),r=recorder(),snapshot=JSON.stringify(info.stagePlan);s.drawAuthoredBackdrop(r.ctx,info,bd,2400,false);
  assert.ok(info.bronzeGazeActive);const P=info.bronzeGazePlan;assert.equal(P.T,info.stagePlan.hits);assert.equal(P.first,2690);assert.equal(P.last,2690+(size-1)*90);
  assert.equal(JSON.stringify(info.stagePlan),snapshot);assert.ok(P.width>0&&P.height>0);
  const before=recorder();s.drawAuthoredBackdrop(before.ctx,info,bd,2689,true);assert.equal(before.ops(),0,'no reflected contact before first actual hit');
  const first=recorder();s.drawAuthoredBackdrop(first.ctx,info,bd,2730,true);assert.ok(first.images['vfx-bn-reflection']>0);assert.equal(JSON.stringify(info.stagePlan),snapshot);
 }
});
test('both native render passes finite and balanced, all eight images, reduced motion, old backdrop fallback and skip',()=>{
 for(const reduced of [false,true])for(const enemy of [false,true]){
  const {s,info}=scope({reduced,enemy}),images={};for(let age=1690;age<=3982;age+=17){const q=recorder();s.drawAuthoredBackdrop(q.ctx,info,bd,age,false);s.drawAuthoredBackdrop(q.ctx,info,bd,age,true);assert.deepEqual(q.bad,[]);assert.equal(q.depth(),0);assert.ok(q.ops()<130);for(const [k,v]of Object.entries(q.images))images[k]=(images[k]||0)+v;}
  for(const k of keys.filter(k=>!reduced||!/(shard)$/.test(k)))assert.ok(images[k]>0,k);
 }
 const {s,info}=scope({ready:false}),r=recorder();s.drawAuthoredBackdrop(r.ctx,info,bd,2450,false);assert.ok(!info.bronzeGazeActive);assert.ok(r.images['vfx-bd-extra']>0);assert.equal(r.images['vfx-bn-main-eye'],undefined);
 const sk=scope({skip:true}),q=recorder();sk.s.drawAuthoredBackdrop(q.ctx,sk.info,bd,3000,false);sk.s.drawAuthoredBackdrop(q.ctx,sk.info,bd,3000,true);assert.equal(q.ops(),0);
});
test('legacy old stage visual fallback and prewarm remain, new artwork folds, numbers-on-top scoped to rendering cast',()=>{
 assert.match(runtime,/function drawAuthoredStage\(ctx,info,age\)\{\s+if\(info.bronzeGazeActive\)return;/);
 assert.ok(runtime.includes('if(spec.cinematic?.bronzeGaze)vfxKeys.push(...spec.cinematic.bronzeGaze.art)'));
 assert.match(runtime,/cinematic\?\.bronzeGaze\?\.art\|\|\[\]/);
 const html=readFileSync('battle.html','utf8');for(const k of keys)assert.ok(html.includes(clips[k].file),k);
 const state={battleId:3},authoredActions=new Set(),g=vm.createContext({state,authoredActions,REDUCED_MOTION:false,__hvIsSkipping:()=>false});vm.runInContext(readFileSync('src/runtime/ult-acting.js','utf8'),g);assert.equal(g.ultActing.numbersOnTop(),false);authoredActions.add({spec:u,bronzeGazeActive:true,battleId:3,start:100});assert.equal(g.ultActing.numbersOnTop(),true);state.battleId=4;assert.equal(g.ultActing.numbersOnTop(),false);
});
