import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/kinh-ho-yeu/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=v=>createHash('sha256').update(v).digest('hex');
test('Kính Hồ Yêu keeps the entire accepted owner data, including source hit/chaos/SFX and two mirrors',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'865e624ab83b09062e3d40539091e808fe7466be6f0a90eb6e8b715bbcd71ae6');
 assert.deepEqual(u.hits,[2520]);assert.equal(u.release,2120);assert.equal(u.recovery,3029);
 assert.equal(u.area.stageVariant.kind,'mirror');assert.equal(b.theme,'mirror-lake-v8');
 assert.equal(b.from,u.cinematic.dim.from);assert.equal(b.to+b.out,u.vfxEnd);
 assert.ok(!u.cinematic.spectacle);assert.ok(Object.keys(m.clips).every(k=>!k.startsWith('vfx-sp-')));
});
test('five native lake art clips: hashes, clean alpha, no white, peak cast budget',async()=>{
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
 console.log('Lake MiB',fresh/2**20,'Peak cast MiB',total/2**20);
});
test('new lake under/over renderer is finite, bounded, skips and never mutates native hits or mirror spawns',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),
  c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const units=Object.fromEntries(Array.from({length:6},(_,i)=>['e'+i,{x:1050+170*(i%2),y:345+180*Math.floor(i/2)}]));
 const clips=Object.fromEntries([...b.art,'vfx-ultimate'].map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 const stage={h:100,origin:{x:1135,y:520},clip:{size:285},hits:Object.values(units).map((q,i)=>({...q,at:2520+i*30,h:100,i})),spawns:[{main:true,x:1100,y:520,t:2520,clipStart:1080,size:1},{mirror:true,x:995,y:508,t:2575,clipStart:1135,size:.72},{mirror:true,x:1205,y:532,t:2630,clipStart:1190,size:.72}]};
 const info={def:{clips},targets:Object.keys(units),spec:u,actor:{x:400,y:500,team:'player'},stagePlan:stage};
 const snapshot=JSON.stringify(info);
 for(const reduced of [false,true])for(const skipping of [false,true]){
  const lotus=[]; const s=vm.createContext({Math,Number,TEAM_ENEMY:'enemy',authoredStagePieceAt:(plan,p,age)=>age>=u.release&&age<3029?{alpha:p.main?1:.55}:null,drawAuthoredVfxClip:(ctx,def,key,age,x,y,size,opt)=>{assert.ok([age,x,y,size,opt.alpha].every(Number.isFinite));assert.ok(opt.alpha<=1);lotus.push({key,x,y,size})},authoredVisibleWorldRect:()=>({l:780,t:0,r:1395,b:870}),WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,getUnit:i=>units[i],__hvIsSkipping:()=>skipping,authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),s);
  for(let age=1400;age<=3100;age+=13){
   let depth=0;const draws=[];lotus.length=0;
   const ctx={save(){depth++},restore(){depth--},translate(...x){assert.ok(x.every(Number.isFinite))},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dest){assert.ok([sx,sy,sw,sh,...dest].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);draws.push(im.key)}};
   s.drawAuthoredBackdrop(ctx,info,b,age,false);s.drawAuthoredBackdrop(ctx,info,b,age,true);
   assert.equal(depth,0);assert.ok(draws.length<=40);assert.ok(lotus.length<=3);
   if(!skipping&&age>=u.release&&age<3029){assert.equal(lotus.length,3);assert.ok(new Set(lotus.map(q=>q.y)).size===3);for(const q of lotus){const half=q.size*m.clips['vfx-ultimate'].cellW/m.clips['vfx-ultimate'].cellH/2;assert.ok(q.x-half>=779.99&&q.x+half<=1395.01)}}
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(draws.length,0);
   if(reduced||age<2520)assert.ok(!draws.includes('vfx-bd-lake-jade'));
   if(!reduced&&!skipping&&age>=2420&&age<=2670)assert.ok(draws.filter(x=>x==='vfx-bd-lake-reflect').length===2);
  }
 }
 assert.equal(JSON.stringify(info),snapshot);
});
