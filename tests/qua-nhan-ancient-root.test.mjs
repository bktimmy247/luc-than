import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const h=json('assets/characters/qua-nhan-khong-mat/hero.json'),u=h.battle.actions.ultimate,v=json('assets/vfx/qua-nhan-khong-mat/provenance.json');
const body=json('assets/characters/qua-nhan-khong-mat/runtime-meta.json').clips.ultimate,NEW=['vfx-ancient-root','vfx-ancient-bed','vfx-ancient-shoot','vfx-ancient-leaf','vfx-ancient-seed','vfx-ancient-mist','vfx-ancient-earth','vfx-ancient-wave'];
const code=read('src/runtime/authored-hero.js'),sha=b=>createHash('sha256').update(b).digest('hex');
test('original stage plan, native clock, ATK, fruit tree source and SFX stay exactly intact',()=>{
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1210,1610,3370,4032]);assert.equal(h.battle.tempo.ultimate,1.2);
 const timing=json('src/runtime/vfx-timing.json');assert.deepEqual(timing.heroes['qua-nhan-khong-mat'],{basic:'original',lead:'original'});assert.equal(timing.defaults.ultimate,1800);
 assert.deepEqual(u.area.stage,{mode:'erupt',impactFrame:18});assert.equal(u.area.stageVariant.kind,'grow');assert.equal(h.kit.ultimate.cost,60);assert.equal(h.kit.ultimate.fx.power,2);
 assert.deepEqual(u.sfx,[{cue:'qua-nhan-khong-mat-ultimate',at:'release',lead:30},{cue:'qua-nhan-khong-mat-ultimate-vfx',at:'release',lead:0},{cue:'qua-nhan-khong-mat-ultimate-hit',at:'hit'}]);
 assert.equal(v.clips['vfx-ultimate'].sha256,'464df7a79a6da91d128f86c210466abb0ddcecc57a37f9e0c5a27df15a2e018c');assert.equal(v.clips['vfx-basic'].sha256,'456dd66d32ae6b36e66c3fc5f1bff78da322b63d8a1f64b57779a0100171fea8');assert.equal(v.clips['vfx-atk-scene'].sha256,'6033b800cca72c85ff1d54fd77dafcf4312390c5d587aa37f7a9983c9aeccb8e');
 assert.match(code,/if\(authoredAncientReady\(def,kind\)\)vfxKeys\.push\(\.\.\.AUTHORED_ANCIENT_CLIPS\)/);assert.match(code,/if\(!info.stagePlan\)info.stagePlan=authoredStagePlan\(spec,u,victims,def.clips\[spec.area.vfx\]\);\n   drawAuthoredStage\(ctx,info,age\);/);assert.match(code,/function drawAuthoredStage\(ctx,info,age\)\{\n if\(typeof authoredAncientReady==='function'&&authoredAncientReady\(info.def,info.kind\)\)return;/);
 assert.match(code,/e.resolveAuthoredImpact\(actor.id,cast.castId,H.id,step.index\)/);assert.match(code,/authoredRhythmPlan\(spec,info.stagePlan\)/);
 for(const k of NEW)assert.ok(read('battle.html').includes(v.clips[k].file),'folded source includes '+k);
});
test('eight actual hashed RGBA atlases and old body/VFX/scratch fit decoded budget',async()=>{
 let bytes=body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0)+360*307*4;
 const sharp=(await import('sharp')).default;
 for(const k of [...NEW,'vfx-basic','vfx-ultimate']){
  const c=v.clips[k],b=readFileSync(new URL('../assets/vfx/qua-nhan-khong-mat/'+c.file,import.meta.url));const size=c.atlasWidth*c.atlasHeight*4;bytes+=size;assert.ok(size<=12*2**20);assert.equal(sha(b),c.sha256);assert.equal(b.length,c.bytes);
  if(!NEW.includes(k))continue;const d=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(d.info.width,c.atlasWidth);assert.equal(d.info.height,c.atlasHeight);
  for(let n=0;n<c.frames;n++){
   const ox=n%c.cols*c.cellW,oy=Math.floor(n/c.cols)*c.cellH;let painted=0;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const i=((oy+y)*d.info.width+ox+x)*4,a=d.data[i+3];if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(a,0,k+' alpha edge');if(a>=128){painted++;assert.ok(Math.min(d.data[i],d.data[i+1],d.data[i+2])<=200,k+' no white');}}
   if(k!=='vfx-ancient-mist')assert.ok(painted>0,k+' painted frame '+n);
  }
 }
 assert.ok(bytes<=28*2**20,'decoded total '+(bytes/2**20).toFixed(2)+' MiB');
});
function sandbox({team=1,n=6,mobile=true,skip=false,reduced=false,low=false}={}){
 const x=team===1?1030:570,actor={id:'me',team,x:1600-x,y:440,hp:90000},foes=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-team,x:x+(team===1?1:-1)*(i>=3?150:0),y:320+i%3*150,hp:90000})),allies=[actor,{id:'pal',team:team,x:actor.x,y:640,hp:45000}],units=[...foes,...allies];
 const plan={hit0:1610,h:mobile?118:155,origin:{x:foes.reduce((a,b)=>a+b.x,0)/n,y:foes.reduce((a,b)=>a+b.y,0)/n},hits:foes.map((t,i)=>({id:t.id,at:1610+i*150,x:t.x,y:t.y,h:120,i}))};const info={actor,def:{slug:'qua-nhan-khong-mat',clips:v.clips},kind:'ultimate',targets:foes.map(t=>t.id),spec:u,stagePlan:plan};
 const sb=vm.createContext({Math,Number,Map,Set,Object,Array,String,JSON,console,REDUCED_MOTION:reduced,__HV_BATTLE_LOW_MEMORY:low,TEAM_ENEMY:2,units,WORLD:{width:1600,height:900},battleViewportSize:()=>({width:mobile?390:960,height:mobile?844:540}),battleWorldCropForViewport:()=>mobile?{left:255,right:1345,top:40,bottom:870}:{left:0,right:1600,top:0,bottom:900}});
 vm.runInContext(code.slice(code.indexOf('var AUTHORED_ANCIENT_CLIPS='),code.indexOf('function drawAuthoredCinematic(ctx,time)')),sb);sb.authoredFlourishSkip=()=>skip;sb.authoredFacing=t=>t.team===2?-1:1;sb.authoredBodyHeight=()=>mobile?118:155;
 let depth=0;const calls=[],ctx={globalAlpha:1,save(){depth++;},restore(){depth--;},translate(x,y){assert.ok(Number.isFinite(x+y));},scale(x,y){assert.ok(Number.isFinite(x+y)&&x!==0&&y!==0);},rotate(r){assert.ok(Number.isFinite(r));}};
 sb.authoredSprite=(ctx,d,key,frame,x,y,scale,mirror,o)=>{assert.ok(NEW.includes(key));assert.ok(frame>=0&&frame<d.clips[key].frames);assert.ok(Number.isFinite(scale)&&scale>0&&o.alpha>0&&o.alpha<=1);calls.push([key,frame]);};
 sb.drawAuthoredAncientTreeSource=(ctx,d,frame,x,y,height,a,mirror)=>{assert.ok(Number.isFinite(frame+x+y+height+a));assert.ok(height>0&&a>0&&a<=1);assert.ok(Math.floor(frame)!==19&&Math.floor(frame)!==20);calls.push(['tree-original',Math.floor(frame)]);};
 return {sb,info,units,calls,ctx,depth:()=>depth};
}
for(const team of [1,2])for(const n of [1,2,6])for(const mobile of [true,false])test('real root anchors, crop and bounded layers '+team+'/'+n+'/'+mobile,()=>{
 const q=sandbox({team,n,mobile}),before=JSON.stringify(q.units),plan=JSON.stringify(q.info.stagePlan);let peak=0;
 for(let age=0;age<=4100;age+=20){const j=q.calls.length;q.sb.drawAuthoredAncientGrove(q.ctx,q.info,age,'under');q.sb.drawAuthoredAncientGrove(q.ctx,q.info,age,'over');assert.equal(q.depth(),0);peak=Math.max(peak,q.calls.length-j);}
 assert.ok(peak>6&&peak<170,'bounded draw calls '+peak);assert.ok(q.calls.some(x=>x[0]==='vfx-ancient-root')||n===1);assert.ok(q.calls.some(x=>x[0]==='vfx-ancient-leaf'));assert.ok(q.calls.some(x=>x[0]==='vfx-ancient-earth'));assert.ok(q.calls.some(x=>x[0]==='vfx-ancient-wave'));assert.ok(q.calls.some(x=>x[0]==='tree-original'&&x[1]<=3));assert.ok(q.calls.some(x=>x[0]==='tree-original'&&x[1]>=15&&x[1]<=18));assert.equal(JSON.stringify(q.units),before);assert.equal(JSON.stringify(q.info.stagePlan),plan,'never mutates native plan');
});
test('skip/basic/missing atlas no-op; reduced motion static tree without flying leaves',()=>{
 for(const opt of [{skip:true},{},{reduced:true}]){const q=sandbox(opt);if(!opt.skip&&!opt.reduced)q.info.kind='basic';for(let age=400;age<4032;age+=100){q.sb.drawAuthoredAncientGrove(q.ctx,q.info,age,'under');q.sb.drawAuthoredAncientGrove(q.ctx,q.info,age,'over');}if(!opt.reduced)assert.equal(q.calls.length,0);else{assert.ok(q.calls.some(x=>x[0]==='tree-original'));assert.ok(q.calls.filter(x=>x[0]==='tree-original').every(x=>x[1]===17));assert.ok(!q.calls.some(x=>x[0]==='vfx-ancient-leaf'||x[0]==='vfx-ancient-seed'));}}
 const q=sandbox();q.info.def={slug:'qua-nhan-khong-mat',clips:{}};q.sb.drawAuthoredAncientGrove(q.ctx,q.info,2200,'under');assert.equal(q.calls.length,0);
});
