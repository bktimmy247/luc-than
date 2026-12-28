import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/toa-lien-tu-nu/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=v=>createHash('sha256').update(v).digest('hex');
const r=readFileSync('src/runtime/authored-hero.js','utf8'),a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
const code=r.slice(a,z)+'\n'+r.slice(c,d),clips=Object.fromEntries(b.art.map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
test('exact unchanged source contract: Tỏa Liên Tù Nữ, native fork, 60 Nộ, 200%, stun and slow, original three-row sweep and SFX',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'7fbd29139246c0bbcf5618ccedfac51e6d079b0d9d19fd7611830d0369273bc5');
 assert.equal(h.host.name,'Tỏa Liên Tù Nữ');assert.deepEqual(u.hits,[1660]);assert.equal(u.release,1260);assert.equal(u.recovery,4032);assert.equal(u.vfxEnd,3420);
 assert.equal(u.area.stage.mode,'chain');assert.equal(u.area.stageVariant.kind,'fork');
 assert.equal(b.theme,'forged-fork-v8');assert.equal(b.to+b.out,u.vfxEnd);assert.equal(h.kit.ultimate.cost,60);assert.equal(h.kit.ultimate.fx.power,2);assert.match(h.kit.ultimate.desc,/40% xác suất.*20%/);
 assert.equal(u.cinematic.sweep.clip,'vfx-basic');assert.equal(u.cinematic.strike.clip,'vfx-ultimate');assert.ok(!u.cinematic.spectacle);
});
test('six exact concept materials: alpha bounds, source hashes, no white, no duplicate sweep and conservative memory budget',async()=>{
 let fresh=0;
 for(const key of b.art){
  const x=m.clips[key],buf=readFileSync(h.vfxBase+x.file);assert.equal(hash(buf),x.sha256);assert.ok(x.file.includes(x.sha256.slice(0,8)));
  if(x.sourceClip)assert.equal(hash(readFileSync(h.vfxBase+x.sourceClip)),x.sourceSha256);
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height],[x.atlasWidth,x.atlasHeight]);
  const bytes=info.width*info.height*4;assert.ok(bytes<12*2**20);fresh+=bytes;let visible=0;
  for(let y=0;y<info.height;y++)for(let xx=0;xx<info.width;xx++){const i=(y*info.width+xx)*4;
   if(xx%x.cellW===0||y%x.cellH===0||xx%x.cellW===x.cellW-1||y%x.cellH===x.cellH-1)assert.equal(data[i+3],0,key+' cell border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' no near-white');}
  }assert.ok(visible>60,key+' visible');
 }
 assert.deepEqual(m.clips['vfx-tl-lock'].sourceFrames,[13]);assert.deepEqual(m.clips['vfx-tl-foot'].sourceFrames,[10,11]);assert.ok(!b.art.includes('vfx-tl-sweep'));
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate;
 const old=['vfx-basic','vfx-ultimate'].reduce((s,key)=>s+m.clips[key].atlasWidth*m.clips[key].atlasHeight*4,0);
 const total=fresh+old+body.pages.reduce((s,p)=>s+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(fresh<=5*2**20);assert.ok(total<=28*2**20);console.log('New MiB',fresh/2**20,'Peak cast MiB',total/2**20);
});
test('actual fork endpoints, accelerating forged chain pay-out with taut-to-slack recoil and real target contact marks',()=>{
 for(const dir of [1,-1])for(const reduced of [false,true])for(const skipping of [false,true]){
  const foes=Array.from({length:6},(_,i)=>({id:'e'+i,x:dir===1?1070+170*(i%2):530-170*(i%2),y:300+190*Math.floor(i/2),h:100,at:[1660,1850,1892,2040,2082,2124][i],i}));
  const stage={h:100,dir,mode:'chain',variant:'fork',hits:foes,links:[[0,1],[0,2],[1,3],[1,4],[2,5]].map(([i,j])=>({a:'e'+i,b:'e'+j,at:foes[j].at}))};
  const info={def:{slug:'toa-lien-tu-nu',clips},toaChainV8Ready:true,targets:foes.map(q=>q.id),spec:u,actor:{x:dir===1?400:1200,y:500},stagePlan:stage};
  const snap=JSON.stringify(info),scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,getUnit:id=>foes.find(q=>q.id===id),__hvIsSkipping:()=>skipping,authoredVisibleWorldRect:()=>({l:0,t:0,r:1600,b:870}),authoredBodyHeight:q=>q.h||100,authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(code,scope);
  for(const l of stage.links){const A=foes.find(q=>q.id===l.a),B=foes.find(q=>q.id===l.b);const q=scope.authoredForgedLinkPoint(A,B,0,40,1700,1,.5),w=scope.authoredForgedLinkPoint(A,B,1,40,1700,1,.5);
   assert.equal(q.x,A.x);assert.equal(q.y,A.y);assert.equal(w.x,B.x);assert.ok(Math.abs(w.y-B.y)<1e-8);
   assert.ok(scope.authoredForgedLinkPoint(A,B,.5,40,1700,1,0).y>scope.authoredForgedLinkPoint(A,B,.5,40,1700,1,1).y);
  }
  // The final link actually moves on its native branch, accelerates, and reaches its endpoint exactly.
  const finish=[];
  for(const pay of [.25,.5,.75,1]){
   const xx=[],ctx={save(){},restore(){},translate(x){xx.push(x)},rotate(){},drawImage(){}};
   scope.drawAuthoredForgedSegment({ctx,stage,def:info.def,t:12},{x:200,y:400},{x:1200,y:400},pay,1,1,30,0);
   finish.push(Math.max(...xx));
  }
  assert.ok(finish[1]-finish[0]<finish[2]-finish[1]&&finish[2]-finish[1]<finish[3]-finish[2]);assert.equal(finish[3],1200);
  let max=0,fragments=0,seenLinks=0;
  for(let age=300;age<=4080;age+=17){
   let depth=0,under=true;const ops=[];
   const ctx={save(){depth++},restore(){depth--},translate(...x){assert.ok(x.every(Number.isFinite))},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dst){assert.ok([sx,sy,sw,sh,...dst].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);ops.push(im.key);if(['vfx-tl-lock','vfx-tl-burst','vfx-tl-smoke','vfx-tl-foot'].includes(im.key))assert.ok(under,'source lock and smoke behind actors');}};
   scope.drawAuthoredBackdrop(ctx,info,b,age,false);under=false;scope.drawAuthoredBackdrop(ctx,info,b,age,true);assert.equal(depth,0);max=Math.max(max,ops.length);
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(ops.length,0);
   if(reduced||age<1660)assert.ok(!ops.includes('vfx-tl-fragment'));
   if(age<1660)assert.ok(!ops.includes('vfx-tl-burst')&&!ops.includes('vfx-tl-foot'));
   if(age<2010)assert.ok(!ops.includes('vfx-tl-foot'));
   if(ops.includes('vfx-tl-fragment'))fragments++;
   if(age>1660&&age<2124&&ops.includes('vfx-tl-link'))seenLinks++;
  }
  assert.ok(max<=180,'bounded per-frame draw count '+max);
  if(!skipping){assert.ok(seenLinks>20);if(!reduced)assert.ok(fragments>25);}
  assert.equal(JSON.stringify(info),snap);
 }
});
test('only complete exact Tỏa Liên pack takes the alternative visual renderer; missing, unready, throwing, other hero all retain existing visuals',()=>{
 let notReady=null,broken=null;
 const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:false,getUnit:()=>null,__hvIsSkipping:()=>false,
  authoredPage:(def,key)=>{if(key===broken)throw Error('image unavailable');return {key,ready:key!==notReady}},authoredReady:im=>im.ready});vm.runInContext(code,scope);
 const def={slug:'toa-lien-tu-nu',clips};assert.equal(scope.authoredToaChainPackReady(def,u),true);
 notReady='vfx-tl-smoke';assert.equal(scope.authoredToaChainPackReady(def,u),false);notReady=null;
 broken='vfx-tl-lock';assert.equal(scope.authoredToaChainPackReady(def,u),false);broken=null;
 const missing=structuredClone(def);delete missing.clips['vfx-tl-link'];assert.equal(scope.authoredToaChainPackReady(missing,u),false);
 assert.equal(scope.authoredToaChainPackReady({...def,slug:'mong-diep-lang'},u),false);
 assert.equal(scope.authoredToaChainPackReady(def,{...u,cinematic:{...u.cinematic,backdrop:null}}),false);
 let draws=0;const ctx={save(){},restore(){},fillRect(){draws++},drawImage(){draws++}};
 scope.drawAuthoredBackdrop(ctx,{def,spec:u,toaChainV8Ready:false},b,2100,false);
 scope.drawAuthoredBackdrop(ctx,{def,spec:u,toaChainV8Ready:false},b,2100,true);assert.equal(draws,0);
 assert.match(r,/if\(kind==='ultimate'&&def\.slug==='toa-lien-tu-nu'\)info\.toaChainV8Ready=authoredToaChainPackReady\(def,spec\)/);
 assert.match(r,/if\(V&&info\.toaChainV8Ready!==true\)drawAuthoredStageLinks/);
 assert.match(r,/if\(info\.toaChainV8Ready===true&&cin\.sweep\)drawAuthoredFlourishSweep/);
 assert.match(r,/if\(info\.toaChainV8Ready!==true\)\{\s*if\(spec\.cinematic\?\.sweep\)drawAuthoredFlourishSweep/);
});
