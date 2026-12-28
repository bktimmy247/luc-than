import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/khac-an-lao-tuong/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=v=>createHash('sha256').update(v).digest('hex');
test('Khắc Ấn Lão Tượng exact old hero contract: source 2822/3222/4032, three native waves, old gold stamp, stun and SFX',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'889832b6b02440b2b8d412df7f0712e42d01626b5346a258b81aaf37e31a19a6');
 assert.equal(h.host.name,'Khắc Ấn Lão Tượng');assert.deepEqual(u.hits,[3222]);assert.equal(u.release,2822);assert.equal(u.recovery,4032);
 assert.equal(u.area.stage.mode,'fall');assert.equal(u.area.stageVariant.kind,'waves');assert.deepEqual(u.area.stageVariant.size,[.75,1.1]);
 assert.equal(b.theme,'jade-seal-pressure-v8');assert.equal(b.to+b.out,u.vfxEnd);assert.equal(h.kit.ultimate.fx.power,2);assert.match(h.kit.ultimate.desc,/50% xác suất/);
 assert.equal(u.cinematic.strike.clip,'vfx-basic');assert.ok(!u.cinematic.spectacle);
});
test('seven exact standalone concept art assets: hashes, alpha, no white, original source provenance, conservative peak budget',async()=>{
 let fresh=0;
 for(const key of b.art){
  const c=m.clips[key],buf=readFileSync(h.vfxBase+c.file);assert.equal(hash(buf),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));
  if(c.sourceClip)assert.equal(hash(readFileSync(h.vfxBase+c.sourceClip)),c.sourceSha256,key+' owner source intact');
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height],[c.atlasWidth,c.atlasHeight]);const bytes=info.width*info.height*4;assert.ok(bytes<12*2**20);fresh+=bytes;
  let visible=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*4;if(x%c.cellW===0||y%c.cellH===0||x%c.cellW===c.cellW-1||y%c.cellH===c.cellH-1)assert.equal(data[i+3],0,key+' border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' no white');}}
  assert.ok(visible>100,key+' nonempty');
 }
 assert.deepEqual(m.clips['vfx-ka-seal'].sourceFrames,[11]);
 assert.ok(!b.art.includes('vfx-ka-gold'),'existing native gold strike remains the only secondary, no duplicate material');
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate;
 const old=['vfx-basic','vfx-ultimate'].reduce((s,k)=>s+m.clips[k].atlasWidth*m.clips[k].atlasHeight*4,0);
 const total=fresh+old+body.pages.reduce((s,p)=>s+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(fresh<=8.1*2**20);assert.ok(total<=28*2**20);console.log('New MiB',fresh/2**20,'Peak cast MiB',total/2**20);
});
test('native grouped seal accelerates then stops; three real source-plan positions, square contact only after landing, shards only on true target hits',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const clips=Object.fromEntries(b.art.map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 for(const dir of [1,-1])for(const reduced of [false,true])for(const skipping of [false,true]){
  const foes=Array.from({length:6},(_,i)=>({id:'e'+i,x:dir===1?1100+130*(i%2):500-130*(i%2),y:300+190*Math.floor(i/2),h:100,at:3222+180*Math.floor(i/2),i}));
  const stage={h:100,dir,spawns:[0,1,2].map((i)=>({x:dir===1?1165:435,y:300+190*i,t:3222+180*i,size:[.75,.925,1.1][i],move:{kind:'fall',ms:300}})),hits:foes};
  const info={def:{slug:'khac-an-lao-tuong',clips},jadeSealNativeReady:true,targets:foes.map(q=>q.id),spec:u,actor:{x:dir===1?400:1200,y:500},stagePlan:stage};
  const snap=JSON.stringify(info);const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,getUnit:id=>foes.find(q=>q.id===id),__hvIsSkipping:()=>skipping,authoredVisibleWorldRect:()=>({l:0,t:0,r:1600,b:870}),authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),scope);
  const baseK={stage,def:{clips},fx:stage.spawns[1].x,fy:490,ax:info.actor.x,homeX:info.actor.x,W:1600,H:870,rect:{l:0,t:0,r:1600,b:870}};
  for(const s of stage.spawns){const poses=[s.t-300,s.t-150,s.t,s.t+100].map(age=>scope.authoredJadeSealPose({...baseK,age},s));
   assert.ok(poses[1].y-poses[0].y<poses[2].y-poses[1].y,'accelerates, not floating constant rate');assert.equal(poses[2].y,poses[3].y,'stops dead on contact');assert.equal(poses[2].foot,poses[3].foot);
  }
  let maxSeals=0;
  for(let age=1600;age<=4110;age+=17){
   let depth=0,under=true;const ops=[];
   const ctx={save(){depth++},restore(){depth--},translate(...x){assert.ok(x.every(Number.isFinite))},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dst){assert.ok([sx,sy,sw,sh,...dst].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);ops.push(im.key);if(im.key==='vfx-ka-seal'||im.key==='vfx-ka-press')assert.ok(under,'physical object and impression behind actual targets')}};
   scope.drawAuthoredBackdrop(ctx,info,b,age,false);under=false;scope.drawAuthoredBackdrop(ctx,info,b,age,true);assert.equal(depth,0);assert.ok(ops.length<=67);
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(ops.length,0);
   if(reduced||age<3222)assert.ok(!ops.includes('vfx-ka-shard'));
   if(age<3222&&!reduced)assert.ok(!ops.includes('vfx-ka-press')&&!ops.includes('vfx-ka-contact')&&!ops.includes('vfx-ka-imprint'));
   const seals=ops.filter(k=>k==='vfx-ka-seal').length;assert.ok(seals<=3);maxSeals=Math.max(seals,maxSeals);
  }
  if(!skipping&&!reduced)assert.equal(maxSeals,3);
  assert.equal(JSON.stringify(info),snap);
 }
});
test('only a fully decoded, exact Khắc Ấn pack replaces the independent legacy stamp; incomplete/other heroes remain on original draw',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const clips=Object.fromEntries(b.art.map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 let notReady=null,broken=null;
 const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:false,getUnit:()=>null,__hvIsSkipping:()=>false,
  authoredPage:(def,key)=>{if(key===broken)throw Error('image unavailable');return {key,ready:key!==notReady}},authoredReady:im=>im.ready});
 vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),scope);
 const def={slug:'khac-an-lao-tuong',clips};assert.equal(scope.authoredJadeSealPackReady(def,u),true);
 notReady='vfx-ka-dust';assert.equal(scope.authoredJadeSealPackReady(def,u),false);notReady=null;
 broken='vfx-ka-press';assert.equal(scope.authoredJadeSealPackReady(def,u),false);broken=null;
 const missing=structuredClone(def);delete missing.clips['vfx-ka-shard'];assert.equal(scope.authoredJadeSealPackReady(missing,u),false);
 assert.equal(scope.authoredJadeSealPackReady({...def,slug:'mong-diep-lang'},u),false);
 assert.equal(scope.authoredJadeSealPackReady(def,{...u,cinematic:{...u.cinematic,backdrop:null}}),false);
 let draws=0;const ctx={save(){},restore(){},fillRect(){draws++},drawImage(){draws++}};
 scope.drawAuthoredBackdrop(ctx,{def,spec:u,jadeSealNativeReady:false},b,3350,false);
 scope.drawAuthoredBackdrop(ctx,{def,spec:u,jadeSealNativeReady:false},b,3350,true);assert.equal(draws,0,'partial replacement never draws');
 assert.match(r,/if\(kind==='ultimate'&&def\.slug==='khac-an-lao-tuong'\)info\.jadeSealNativeReady=authoredJadeSealPackReady\(def,spec\)/);
 assert.match(r,/if\(sc&&!\(sc==='khac-an-lao-tuong'&&info\.jadeSealNativeReady===true\)\)try\{info\.scene=sc;legacyUltScene\.start/);
});
