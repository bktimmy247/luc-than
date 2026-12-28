import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/nam-doc-tieu-vu/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=v=>createHash('sha256').update(v).digest('hex');
test('Nấm Độc preserves the complete approved kit, source markers, native forest sprout, wash, strikes, linger and SFX',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'877ab163ead6b70bb1cc5f7e54921b0a983d206025ee35d81f8458db77148b2a');
 assert.deepEqual(u.hits,[2680]);assert.equal(u.release,2280);assert.equal(u.recovery,4032);
 assert.equal(u.area.stageVariant.kind,'sprout');assert.equal(b.theme,'fungus-grove-v8');
 assert.equal(b.from,u.cinematic.dim.from);assert.equal(b.to+b.out,u.vfxEnd);
 assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.fx.kind,'damage');assert.ok(!h.kit.ultimate.fx.status);
 assert.ok(!u.cinematic.spectacle);
});
test('five new fungal materials: hashes, transparency, no white and conservative peak budget',async()=>{
 let fresh=0;
 for(const key of b.art){
  const c=m.clips[key],buf=readFileSync(h.vfxBase+c.file);
  assert.equal(hash(buf),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[c.atlasWidth,c.atlasHeight]);
  const size=info.width*info.height*4;assert.ok(size<=12*2**20);fresh+=size;
  let visible=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const i=(y*info.width+x)*4;
   if(x%c.cellW===0||y%c.cellH===0||x%c.cellW===c.cellW-1||y%c.cellH===c.cellH-1)assert.equal(data[i+3],0,key+' border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' no white');}
  }
  assert.ok(visible>100,key+' nonempty');
 }
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate;
 const old=['vfx-ultimate','vfx-basic'].reduce((n,k)=>n+m.clips[k].atlasWidth*m.clips[k].atlasHeight*4,0);
 const total=fresh+old+body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(fresh<=10*2**20);assert.ok(total<=28*2**20);
 console.log('Grove MiB',fresh/2**20,'Peak cast MiB',total/2**20);
});
test('grove paints bounded varied bodies under, material fallout only on actual hits, reduced motion and skip',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),
  c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const units=Object.fromEntries(Array.from({length:6},(_,i)=>['e'+i,{x:1050+170*(i%2),y:345+180*Math.floor(i/2)}]));
 const clips=Object.fromEntries(b.art.map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 const stage={h:100,dir:1,hits:Object.values(units).map((q,i)=>({...q,at:2680+i*110,h:100,i})),
  spawns:[{main:true,x:1135,y:520,t:2680,size:.8},...Object.values(units).map((q,i)=>({...q,t:2775+95*i,size:.4})),{x:1100,y:430,t:3070,size:.37},{x:1200,y:690,t:3290,size:.45},{x:1110,y:725,t:3460,size:.4}]};
 const info={def:{clips},targets:Object.keys(units),spec:u,actor:{x:400,y:500},stagePlan:stage};
 const snapshot=JSON.stringify(info);
 for(const reduced of [false,true])for(const skipping of [false,true]){
  const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,getUnit:i=>units[i],__hvIsSkipping:()=>skipping,authoredVisibleWorldRect:()=>({l:770,t:0,r:1395,b:870}),authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),s);
  let many=0,unique=0;
  for(let age=1550;age<=4160;age+=19){
   let depth=0,descent=false,dx=0,dy=0;const draws=[];
   const ctx={save(){depth++},restore(){depth--},translate(x,y){assert.ok([x,y].every(Number.isFinite));dx=x;dy=y},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dst){assert.ok([sx,sy,sw,sh,...dst].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);assert.ok(dst[2]>0&&dst[3]>0);draws.push({key:im.key,cell:sx/sw,dx,dy,w:dst[2],h:dst[3]});if(im.key==='vfx-bd-fungus-bodies'){assert.ok(!descent,'whole caps only behind units');assert.ok(dx-dst[2]/2>=769.5&&dx+dst[2]/2<=1395.5)}}};
   s.drawAuthoredBackdrop(ctx,info,b,age,false);descent=true;s.drawAuthoredBackdrop(ctx,info,b,age,true);
   assert.equal(depth,0);assert.ok(draws.length<=70);
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(draws.length,0);
   if(reduced||age<2680)assert.ok(!draws.some(x=>x.key==='vfx-bd-fungus-flakes'));
   const caps=draws.filter(x=>x.key==='vfx-bd-fungus-bodies');many=Math.max(many,caps.length);unique=Math.max(unique,new Set(caps.map(x=>x.dx+','+x.dy)).size);
  }
  if(!reduced&&!skipping){assert.ok(many>=4&&many<=7,'four varied giants with only a few planted details, not a carpet');assert.ok(unique>=4,'spatial variety');}
 }
 assert.equal(JSON.stringify(info),snapshot);
});
test('rear forest and native mushroom detail remain within the target side on mirrored cropped viewports',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const clips=Object.fromEntries([...b.art,'vfx-ultimate'].map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 for(const dir of [1,-1])for(const width of [620,900]){
  const rx=dir>0?{l:780,t:0,r:780+width,b:870}:{l:820-width,t:0,r:820,b:870};
  const units=Object.fromEntries(Array.from({length:6},(_,i)=>['e'+i,{x:dir>0?1020+170*(i%2):580-170*(i%2),y:300+185*Math.floor(i/2)}]));
  const stage={h:110,dir,hits:Object.values(units).map((q,i)=>({...q,at:2680+i*110,h:110,i})),spawns:Object.values(units).map((q,i)=>({...q,main:i===0,t:2680+i*110,clipStart:2240+i*110,size:i===0?.8:.42}))};
  const info={def:{clips},targets:Object.keys(units),spec:u,actor:{x:dir>0?800:800,y:500,team:dir>0?'player':'enemy'},stagePlan:stage};
  const orig=JSON.stringify(info);let native=0,bodyMax=0;
  const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},TEAM_ENEMY:'enemy',REDUCED_MOTION:false,getUnit:i=>units[i],__hvIsSkipping:()=>false,authoredVisibleWorldRect:()=>rx,authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true,
   authoredStagePieceAt:(plan,p,age)=>age>=p.t-200?{x:p.x,yd:p.y-40,size:230*p.size,alpha:.7}:null,
   drawAuthoredVfxClip:(ctx,def,key,age,x,y,size,opt)=>{assert.equal(key,'vfx-ultimate');assert.ok([age,x,y,size,opt.alpha].every(Number.isFinite));assert.ok(opt.alpha<=.67);native++}});
  vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),s);
  for(let age=2250;age<4032;age+=47){
   let dx=0;const ctx={save(){},restore(){},translate(x){dx=x},rotate(){},fillRect(){},drawImage(im,sx,sy,sw,sh,...dest){
    if(im.key==='vfx-bd-fungus-bodies'){assert.ok(dir>0?dx>=800:dx<=800,'never in allied half');bodyMax=Math.max(bodyMax,dest[3]);}
   }};
   s.drawAuthoredBackdrop(ctx,info,b,age,false);
  }
  assert.ok(native>10,'native mushroom art is still drawn in rear pass');assert.ok(bodyMax>170,'substantially larger caps');
  assert.equal(JSON.stringify(info),orig);
 }
});
