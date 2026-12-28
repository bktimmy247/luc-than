import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const base='assets/characters/thanh-de-xuan-than/',h=JSON.parse(readFileSync(base+'hero.json')),
 u=h.battle.actions.ultimate,b=u.cinematic.springWallV8,old=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=x=>createHash('sha256').update(x).digest('hex'),r=readFileSync('src/runtime/authored-hero.js','utf8'),
 a=r.indexOf('function authoredCinematicLevel('),z=r.indexOf('function drawAuthoredCinematic('),c=r.indexOf('// ---- ultimate backdrop (opt-in'),d=r.indexOf('// ---- full-screen ultimate overlay (opt-in'),code=r.slice(a,z)+'\n'+r.slice(c,d);
const clips=Object.fromEntries([...b.art,...old.art].map(key=>{const x=m.clips[key];return [key,{...x,pages:[{src:h.vfxBase+x.file,cols:x.cols,rows:x.rows,atlasWidth:x.atlasWidth,atlasHeight:x.atlasHeight}]}]}));
test('Thanh Đế Xuân Thần exact unchanged full hero SHA, spring backdrop, 60 Nộ, 200% AOE, heal 60% Công, three-row wall',()=>{
 const x=structuredClone(h);delete x.battle.actions.ultimate.cinematic.springWallV8;assert.equal(hash(JSON.stringify(x)),'01488f6aa5ceec3a3b53b721ebf83a8d529d2e84fb009bc25f3ff9af2aed91d6');
 assert.equal(h.host.name,'Thanh Đế Xuân Thần');assert.equal(h.kit.ultimate.cost,60);assert.equal(h.kit.ultimate.fx.power,2);assert.match(h.kit.ultimate.desc,/hồi máu đồng đội bằng 60% công/);
 assert.equal(u.release,1450);assert.deepEqual(u.hits,[1850]);assert.equal(u.vfxEnd,3610);assert.equal(u.recovery,4032);assert.equal(u.area.stage.mode,'wave');assert.equal(u.area.stageVariant.kind,'wall');assert.equal(old.theme,'spring');assert.equal(b.to+b.out,u.vfxEnd);
});
test('five source concept asset pages, no source flash frames8–10, no near-white pixels, reuses four old backdrop pages within 28MiB',async()=>{
 let fresh=0;
 for(const key of b.art){const x=m.clips[key],buf=readFileSync(h.vfxBase+x.file);assert.equal(hash(buf),x.sha256);assert.ok(x.file.includes(x.sha256.slice(0,8)));
  if(x.sourceClip)assert.equal(hash(readFileSync(h.vfxBase+x.sourceClip)),x.sourceSha256);
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height],[x.atlasWidth,x.atlasHeight]);
  const bytes=info.width*info.height*4;assert.ok(bytes<12*2**20);fresh+=bytes;let visible=0;
  for(let y=0;y<info.height;y++)for(let p=0;p<info.width;p++){const i=(y*info.width+p)*4;if(p%x.cellW===0||y%x.cellH===0||p%x.cellW===x.cellW-1||y%x.cellH===x.cellH-1)assert.equal(data[i+3],0,key+' alpha border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' no white');}
  }assert.ok(visible>50,key+' visible');
 }
 assert.deepEqual(m.clips['vfx-td-owner-tree'].sourceFrames,[3,4,6,7,11,12,14,16,18,20]);assert.ok(!b.art.some(k=>/canopy|ray|petal/.test(k)),'no duplicate original spring backdrop atlas');
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate;const oldBytes=['vfx-ultimate',...old.art].reduce((n,k)=>n+m.clips[k].atlasWidth*m.clips[k].atlasHeight*4,0);
 const total=fresh+oldBytes+body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(fresh<=6.5*2**20);assert.ok(total<=28*2**20);console.log('New MiB',fresh/2**20,'Peak cast MiB',total/2**20);
});
test('three lane material follows exact native travelling x at real source hit, both sides, bounded frames behind actors, no false target contact',()=>{
 for(const dir of [1,-1])for(const reduced of [false,true])for(const skipping of [false,true]){
  const x0=dir>0?1010:590,v=dir*160/560,h=110,lanes=[0,1,2].map(i=>({x:x0,y:300+i*190,t:1850+i*45,size:.78+i*.06,move:{kind:'travel',vx:v,lead:420}}));
  const hits=Array.from({length:6},(_,i)=>({id:'e'+i,x:x0+(i%2)*160*dir,y:300+190*Math.floor(i/2),h,at:1850+Math.floor(i/2)*45+(i%2)*560})).sort((a,b)=>a.at-b.at);
  const stage={mode:'wave',variant:'wall',dir,h,spawns:lanes,hits},info={springWallV8Ready:true,def:{slug:'thanh-de-xuan-than',clips},spec:u,stagePlan:stage,actor:{x:dir>0?400:1200,y:500}};
  const snap=JSON.stringify(info),scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,__hvIsSkipping:()=>skipping,authoredVisibleWorldRect:()=>({l:0,t:0,r:1600,b:870}),authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:()=>true});
  vm.runInContext(code,scope);
  for(const q of hits){const s=lanes.reduce((a,t)=>Math.abs(t.y-q.y)<Math.abs(a.y-q.y)?t:a,lanes[0]),p=scope.authoredSpringLanePose(s,q.at,h,1450,hits.at(-1).at);assert.ok(Math.abs(p.x-q.x)<1e-8);assert.equal(p.y,s.y);assert.ok(p.fade>0);}
  for(const s of lanes){const begin=Math.max(1450,s.t-s.move.lead),steps=[0,.25,.50,.75,1].map(t=>scope.authoredSpringLanePose(s,begin+(s.t-begin)*t,h,1450,hits.at(-1).at).x);const delta=steps.slice(1).map((x,i)=>Math.abs(x-steps[i]));assert.ok(delta[0]<delta[1]&&delta[1]<delta[2]&&delta[2]<delta[3]);assert.equal(steps.at(-1),s.x);}
  let max=0,contactFrames=0,wallFrames=0;
  for(let age=480;age<=4100;age+=17){
   let depth=0,under=true;const ops=[];let moving=0;
   const ctx={save(){depth++},restore(){depth--},translate(...x){assert.ok(x.every(Number.isFinite));},rotate(x){assert.ok(Number.isFinite(x));},drawImage(im,sx,sy,sw,sh,...dst){assert.ok([sx,sy,sw,sh,...dst].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);ops.push(im.key);
    if(['vfx-td-owner-tree','vfx-td-bamboo','vfx-td-moss'].includes(im.key)){assert.ok(under);if(im.key==='vfx-td-owner-tree'&&age>1450)moving++;}
   }};
   scope.drawAuthoredSpringWall(ctx,info,b,age,false);under=false;scope.drawAuthoredSpringWall(ctx,info,b,age,true);assert.equal(depth,0);max=Math.max(max,ops.length);
   if(skipping||age<=b.from||age>=b.to+b.out)assert.equal(ops.length,0);
   if(age<1850)assert.ok(!ops.includes('vfx-td-leaf')&&!ops.includes('vfx-td-pollen'));
   if(reduced)assert.ok(!ops.includes('vfx-td-pollen'));
   assert.ok(moving<=3);
   if(moving===3)wallFrames++;
   if(ops.includes('vfx-td-leaf'))contactFrames++;
  }
  assert.ok(max<=144,'bounded frame count '+max);
  if(!skipping){assert.ok(wallFrames>=20);assert.ok(contactFrames>=20);}
  assert.equal(JSON.stringify(info),snap);
 }
});
test('complete exact new and old spring packs decode together; otherwise original native artwork and owner spring untouched',()=>{
 let unready=null,broken=null;
 const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:false,__hvIsSkipping:()=>false,authoredPage:(def,key)=>{if(key===broken)throw Error('broken');return {ready:key!==unready}},authoredReady:im=>im.ready});vm.runInContext(code,scope);
 const def={slug:'thanh-de-xuan-than',clips};
 assert.equal(scope.authoredSpringWallPackReady(def,u),true);
 for(const key of [...b.art,...old.art]){unready=key;assert.equal(scope.authoredSpringWallPackReady(def,u),false);unready=null;}
 broken='vfx-td-owner-tree';assert.equal(scope.authoredSpringWallPackReady(def,u),false);broken=null;
 const missing=structuredClone(def);delete missing.clips['vfx-td-bamboo'];assert.equal(scope.authoredSpringWallPackReady(missing,u),false);
 assert.equal(scope.authoredSpringWallPackReady({...def,slug:'tieu-linh'},u),false);assert.equal(scope.authoredSpringWallPackReady(def,{...u,cinematic:{...u.cinematic,springWallV8:null}}),false);
 let made=0;const ctx={save(){},restore(){},drawImage(){made++}};
 scope.drawAuthoredSpringWall(ctx,{def,spec:u,springWallV8Ready:false},b,2150,false);scope.drawAuthoredSpringWall(ctx,{def,spec:u,springWallV8Ready:false},b,2150,true);assert.equal(made,0);
 assert.match(r,/if\(kind==='ultimate'&&def\.slug==='thanh-de-xuan-than'\)info\.springWallV8Ready=authoredSpringWallPackReady/);
 assert.match(r,/if\(info\.springWallV8Ready===true\)return;/);assert.match(r,/if\(cin\.backdrop\)drawAuthoredBackdrop\(ctx,info,cin\.backdrop,age\)/);assert.match(r,/spec\.cinematic\?\.springWallV8\?\.art/);
});
