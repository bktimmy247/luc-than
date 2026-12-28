import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/huong-hoa-vo-dau-tang/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=v=>createHash('sha256').update(v).digest('hex');
test('Hương Hỏa retains every owner kit, native source marker, original censer, shield art owner, status and SFX field',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'b2dac7a291c0c0909336ffeece8a740365e2c161c591a07f3934ffd7f59c3376');
 assert.deepEqual(u.hits,[2280]);assert.equal(u.release,1880);assert.equal(u.recovery,3029);
 assert.equal(u.area.stageVariant.kind,'scatter');assert.equal(b.theme,'incense-thunder-guard-v8');
 assert.equal(b.from,u.cinematic.dim.from);assert.equal(b.to+b.out,u.vfxEnd);
 assert.equal(h.kit.ultimate.fx.power,1);assert.equal(h.kit.ultimate.fx.kind,'damage');
 assert.ok(!u.cinematic.spectacle);
 assert.match(h.kit.ultimate.desc,/6% máu tối đa.*giảm công 10%/);
});
test('six small thunder/guard atlases: hashes, clean alpha, no white, peak including EVERY separately prewarmed shield page',async()=>{
 let fresh=0;
 for(const key of b.art){
  const c=m.clips[key],buf=readFileSync(h.vfxBase+c.file);assert.equal(hash(buf),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[c.atlasWidth,c.atlasHeight]);const size=info.width*info.height*4;assert.ok(size<=12*2**20);fresh+=size;
  let visible=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const i=(y*info.width+x)*4;if(x%c.cellW===0||y%c.cellH===0||x%c.cellW===c.cellW-1||y%c.cellH===c.cellH-1)assert.equal(data[i+3],0,key+' border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' no white');}
  }
  assert.ok(visible>100,key+' nonempty');
 }
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate,old=m.clips['vfx-ultimate'];
 const shieldLine=readFileSync('src/runtime/hero-shields.js','utf8').split('\n').find(x=>x.startsWith('const HERO_SHIELD_ART='));
 const shield=JSON.parse(shieldLine.slice('const HERO_SHIELD_ART='.length,-1))['huong-hoa'];
 const shieldBytes=Object.values(shield.clips).reduce((n,c)=>n+c.cellW*c.cellH*c.cols*c.rows*4,0);
 const total=fresh+old.atlasWidth*old.atlasHeight*4+body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0)+shieldBytes;
 assert.ok(fresh<=3.2*2**20);assert.ok(total<=28*2**20);
 console.log('New MiB',fresh/2**20,'All shield warm pages MiB',shieldBytes/2**20,'Peak cast MiB',total/2**20);
});
test('thunder endpoints only after true hit plan, allied seals strictly live/source-bound, no writes or overdraw',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const clips=Object.fromEntries(b.art.map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 for(const dir of [1,-1])for(const reduced of [false,true])for(const skipping of [false,true]){
  const shield={type:'shieldLayer',shieldRemaining:5400,sourceId:'me',turns:2};
  const actor={id:'me',x:dir>0?400:1200,y:500,h:120,team:'ours',hp:90000,statuses:[]};
  const foes=Array.from({length:6},(_,i)=>({id:'e'+i,x:dir>0?1050+170*(i%2):550-170*(i%2),y:345+180*Math.floor(i/2),team:'theirs',hp:90000,h:100,statuses:[shield]}));
  const friends=[{id:'a',x:actor.x,y:300,team:'ours',hp:90000,h:100,statuses:[shield]}, {id:'b',x:actor.x-60,y:500,team:'ours',hp:90000,h:120,statuses:[{...shield,sourceId:'other'}]}, {id:'c',x:actor.x,y:700,team:'ours',hp:90000,h:105,statuses:[{...shield,shieldRemaining:0}]},{id:'d',x:actor.x+60,y:600,team:'ours',hp:0,h:100,statuses:[shield]}];
  const units=[actor,...foes,...friends],stage={h:100,dir,hits:foes.map((q,i)=>({...q,at:2280+i*65,h:100,i}))};
  const info={def:{clips},targets:foes.map(q=>q.id),spec:u,actor,stagePlan:stage};
  const snap=JSON.stringify([units,info]);const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,units,authoredBodyHeight:q=>q.h,getUnit:id=>units.find(q=>q.id===id),__hvIsSkipping:()=>skipping,authoredVisibleWorldRect:()=>({l:0,t:0,r:1600,b:870}),authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),scope);
  assert.equal(scope.authoredIncenseGuardAllies(info).length,1,'only living ally with actual shield of same caster');
  let seenBolt=0,seenSeal=0;
  for(let age=1200;age<=3100;age+=19){
   let depth=0,under=true;const ops=[];
   const ctx={save(){depth++},restore(){depth--},translate(...x){assert.ok(x.every(Number.isFinite))},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dest){assert.ok([sx,sy,sw,sh,...dest].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);ops.push(im.key);if(im.key==='vfx-bd-huong-seal')assert.ok(under)}};
   scope.drawAuthoredBackdrop(ctx,info,b,age,false);under=false;scope.drawAuthoredBackdrop(ctx,info,b,age,true);
   assert.equal(depth,0);assert.ok(ops.length<=76);
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(ops.length,0);
   if(reduced||age<2280)assert.ok(!ops.includes('vfx-bd-huong-bolt')&&!ops.includes('vfx-bd-huong-ember'));
   const seal=ops.filter(k=>k==='vfx-bd-huong-seal').length;assert.ok(seal<=1);if(age<2280&&!reduced)assert.equal(seal,0);
   seenBolt+=ops.filter(k=>k==='vfx-bd-huong-bolt').length;seenSeal+=seal;
  }
  if(!skipping&&!reduced)assert.ok(seenBolt>8&&seenSeal>8);
  assert.equal(JSON.stringify([units,info]),snap);
 }
});
test('three distinct dark incense columns prepare one exact source vessel and the principal bolt connects it to the first real target',()=>{
 const r=readFileSync('src/runtime/authored-hero.js','utf8');
 const a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const clips=Object.fromEntries([...b.art,'vfx-ultimate'].map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
 assert.match(m.clips['vfx-bd-huong-vessel'].role,/khung 0 owner/);
 const foe={id:'e',x:1150,y:550,h:100,hp:90000,team:'enemy',statuses:[]},actor={id:'me',x:1080,homeAnchor:{x:400,y:550},y:550,h:100,hp:90000,team:'player',statuses:[]};
 const stage={h:100,dir:1,hits:[{...foe,at:2280,i:0}],spawns:[{main:true,x:foe.x,y:foe.y,t:2280,clipStart:950,size:1}]};
 const info={def:{clips},spec:u,targets:['e'],actor,stagePlan:stage};let oldDraw=0;
 const scope=vm.createContext({Math,Number,TEAM_ENEMY:'enemy',WORLD:{width:1600,height:870},REDUCED_MOTION:false,units:[actor,foe],authoredBodyHeight:q=>q.h,getUnit:id=>id==='me'?actor:foe,__hvIsSkipping:()=>false,authoredVisibleWorldRect:()=>({l:0,t:0,r:1600,b:870}),authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true,
  authoredStagePieceAt:(plan,s,age)=>age>=u.release?{x:s.x,yd:s.y-50,size:200,alpha:1}:null,
  drawAuthoredVfxClip:(ctx,def,key,age,x,y,size,opt)=>{assert.equal(key,'vfx-ultimate');assert.ok(opt.alpha<=.72);oldDraw++}});
 vm.runInContext(r.slice(a,z)+'\n'+r.slice(c,d),scope);
 function frame(age){let x=0,y=0,rot=0,stack=[],ops=[];const ctx={save(){stack.push([x,y,rot]);},restore(){[x,y,rot]=stack.pop()},translate(a,b){x=a;y=b;rot=0},rotate(a){rot=a},fillRect(){},drawImage(im,sx,sy,sw,sh,...dst){ops.push({key:im.key,x,y,rot,w:dst[2],h:dst[3]})}};
  scope.drawAuthoredBackdrop(ctx,info,b,age,false);assert.equal(stack.length,0);return ops;
 }
 const prep=frame(2010),v=prep.find(q=>q.key==='vfx-bd-huong-vessel'),smoke=prep.filter(q=>q.key==='vfx-bd-huong-cloud');
 assert.ok(v&&v.w>240&&v.h>200,'large recognizable exact source vessel');
 assert.equal(smoke.length,3);assert.equal(new Set(smoke.map(q=>q.x+','+q.y)).size,3);assert.ok(smoke.every(q=>q.h>q.w));
 assert.ok(!prep.some(q=>q.key==='vfx-bd-huong-bolt'));
 const hit=frame(2280),v2=hit.find(q=>q.key==='vfx-bd-huong-vessel'),bolt=hit.find(q=>q.key==='vfx-bd-huong-bolt'&&q.w>=75);
 assert.ok(v2&&bolt&&oldDraw>=2,'native source still drawn, new connected fork on contact');
 const dx=-Math.sin(bolt.rot)*bolt.h/2,dy=Math.cos(bolt.rot)*bolt.h/2;
 assert.ok(Math.hypot(bolt.x+dx-foe.x,bolt.y+dy-(foe.y-45))<35,'contact at true target');
 assert.ok(Math.hypot(bolt.x-dx-v2.x,bolt.y-dy-(v2.y-v2.h*.28))<45,'other endpoint at the actual source vessel');
});
