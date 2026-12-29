// Cân Hồn VFX: source contract, atlas constraints, two-pass single-target layout and fallback.
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';import sharp from 'sharp';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),slug='can-hon-phan-quan';
const hero=json('assets/characters/'+slug+'/hero.json'),u=hero.battle.actions.ultimate,pack=json(hero.vfxMeta),runtime=read('src/runtime/authored-hero.js'),battle=read('battle.html');
const sp=u.cinematic.spectacle,ART=['vfx-judgement-veil','vfx-judgement-floor','vfx-judgement-soul','vfx-judgement-shard','vfx-judgement-balance'];
test('only cinematic.spectacle is added to the pristine hero; clock, damage, kit, hit and sfx unchanged',()=>{
 const before=structuredClone(hero);delete before.battle.actions.ultimate.cinematic.spectacle;
 assert.equal(createHash('sha256').update(JSON.stringify(before)).digest('hex'),'571d83eb26c5bfedefa9a81e13af99e4aca5c36a4743ec39a94751ad2388212a');
 assert.equal(u.release,2440);assert.deepEqual(u.hits,[2840]);assert.equal(u.vfxEnd,4032);assert.equal(u.recovery,4032);
 assert.deepEqual(json('src/runtime/vfx-timing.json').heroes[slug],{basic:'original',lead:'original'});
 assert.equal(sp.kind,'judgement');assert.deepEqual(sp.art,ART);assert.equal(u.area.vfx,'vfx-ultimate');
 assert.match(runtime,/spec\.cinematic\?\.spectacle\?\.kind==='judgement'&&info\.judgementActive!==false&&authoredJudgementReady\(info\)\)return;/);
 assert.match(runtime,/if\(kind==='ultimate'&&spec\.cinematic\?\.spectacle\?\.kind==='judgement'\)info\.judgementActive=authoredJudgementReady\(info\)/);
 // Chỉ Diện's separately opted-in painter must also not stack the old scene. Preserve the judgement guard.
 assert.match(runtime,/if\(kind==='ultimate'&&!info\.judgementActive&&!info\.theatreActive&&typeof legacyUltScene/);
 assert.ok(battle.includes(runtime));
});
test('actual native selection: judgement gate stays identical; Chỉ Diện independently blocks duplicate legacy only when ready',()=>{
 const a=runtime.indexOf("if(kind==='ultimate'&&spec.cinematic?.spectacle?.kind==='judgement')info.judgementActive=authoredJudgementReady(info);");
 const b=runtime.indexOf('const title=',a);assert.ok(a>0&&b>a);const select=runtime.slice(a,b);
 for(const row of [
  ['can-hon-phan-quan','judgement','ultimate',true,false,true,undefined],
  ['can-hon-phan-quan','judgement','ultimate',false,true,false,undefined],
  ['chi-dien-hon-su','soul-theatre','ultimate',true,false,undefined,true],
  ['chi-dien-hon-su','soul-theatre','ultimate',false,true,undefined,false],
  ['another-hero','other','ultimate',true,true,undefined,undefined],
  ['chi-dien-hon-su','soul-theatre','basic',true,false,undefined,undefined],
  ['can-hon-phan-quan','judgement','basic',true,false,undefined,undefined],
 ]){
  const [slug,sk,kind,ready,shouldStart,judgement,theatre]=row,actor={id:'actor',sourceId:slug};
  const spec={cinematic:{spectacle:{kind:sk}},hits:[1610],release:1210},info={def:{slug},spec,kind,actor,targets:['t'],clock:{}};
  const started=[],scope=vm.createContext({kind,spec,info,actor,authoredJudgementReady:x=>x.def.slug==='can-hon-phan-quan'&&ready,authoredTheatreReady:x=>x.def.slug==='chi-dien-hon-su'&&ready,
   legacyUltScene:{authoredScene:()=>slug,start:(...a)=>started.push(a)},getUnit:id=>({id}),vfxClockWall:(clock,age)=>age});
  vm.runInContext(select,scope);
  assert.equal(info.judgementActive,judgement,slug);assert.equal(info.theatreActive,theatre,slug);
  assert.equal(started.length,shouldStart?1:0,slug+' no mixed legacy ownership');
  assert.equal(info.scene,shouldStart?slug:undefined,slug+' fallback');
  if(shouldStart)assert.equal(started[0][3].hitAt,1610,slug+' native hit marker unchanged');
 }
});
test('hashed new atlas cells are all nonempty, no near-white, true transparent edges and budget',async()=>{
 let bytes=0;
 for(const key of ART){const c=pack.clips[key];const buf=readFileSync(hero.vfxBase+c.file);
  assert.equal(createHash('sha256').update(buf).digest('hex'),c.sha256);
  assert.ok(c.file.includes(c.sha256.slice(0,8)));assert.equal(c.bytes,buf.length);
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);assert.equal(info.channels,4);
  assert.ok(info.width<=4096&&info.height<=4096);const b=info.width*info.height*4;assert.ok(b<=12*2**20);bytes+=b;
  for(let n=0;n<c.frames;n++){let visible=0;const ox=n%c.cols*c.cellW,oy=Math.floor(n/c.cols)*c.cellH;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const i=((oy+y)*info.width+ox+x)*4,a=data[i+3];
    if(a>0)visible++;if(a>=128)assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,key+' white');
    if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(a,0,key+' hard edge');
   }assert.ok(visible>50,key+' empty cell '+n);}
 }
 assert.ok(bytes<=9*2**20,'new atmosphere plus cropped material balance decode budget');
 assert.equal(pack.clips['vfx-judgement-balance'].sourceSha256,'66a16e2c70c65abc5d939d27e698698ff64bac1dfabfc0b494d56b893ea2d810');
 const orig=pack.clips['vfx-ultimate'];assert.equal(orig.file,'vfx-ultimate-66a16e2c.webp');
 const body=json('assets/characters/'+slug+'/runtime-meta.json').clips.ultimate;
 bytes+=orig.atlasWidth*orig.atlasHeight*4+pack.clips['vfx-basic'].atlasWidth*pack.clips['vfx-basic'].atlasHeight*4+body.pages.reduce((s,p)=>s+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(bytes<=28*2**20,'working set includes native atlas, keeper, basic linger and native actor');
});
function fake({side='player',slot=0,ready=true,reduced=false,skip=false,width=390,height=844}={}){
 const cropw=Math.min(1600,870*width/height),left=(1600-cropw)/2,right=1600-left;
 const t={id:'target',team:side==='player'?'enemy':'player',x:800+(side==='player'?1:-1)*(slot<3?70:160),y:[340,520,700][slot%3],hp:90000};
 if(width>900)t.x=side==='player'?(slot<3?1065:1235):(slot<3?535:365);
 const def={slug,clips:Object.fromEntries(Object.entries(pack.clips).map(([k,c])=>[k,{...c,pages:[{cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]}]))};
 const info={def,spec:u,actor:{team:side,x:side==='player'?700:900,y:520},targets:['target'],stagePlan:{hits:[{x:t.x,y:t.y,h:108}]}};
 const scope=vm.createContext({Math,Number,WORLD:{width:1600,height:870},TEAM_ENEMY:'enemy',REDUCED_MOTION:reduced,__hvIsSkipping:()=>skip,
  authoredBodyHeight:()=>108,getUnit:id=>id==='target'?t:null,authoredPage:(d,key)=>({src:key,w:d.clips[key]?.atlasWidth,h:d.clips[key]?.atlasHeight}),authoredReady:()=>ready,
  battleViewportSize:()=>({width,height}),battleWorldCropForViewport:()=>({left,right,top:0,bottom:870,width:cropw,height:870})});
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),scope);
 return {scope,info,t};
}
function recorder(){
 const ops=[],stack=[];let alpha=1,comp='source-over';const check=a=>a.every(v=>typeof v!=='number'||Number.isFinite(v));
 const ctx={save(){stack.push([alpha,comp]);},restore(){assert.ok(stack.length);[alpha,comp]=stack.pop()},translate(...v){assert.ok(check(v));},scale(...v){assert.ok(check(v));},rotate(...v){assert.ok(check(v));},fillRect(...v){assert.ok(check(v));},
 drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh){assert.ok(check([sx,sy,sw,sh,dx,dy,dw,dh]));assert.ok(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=im.w&&sy+sh<=im.h);ops.push({key:im.src,alpha,comp});},
 set fillStyle(v){assert.equal(typeof v,'string')},get globalAlpha(){return alpha},set globalAlpha(v){assert.ok(v>=0&&v<=1);alpha=v;},
 get globalCompositeOperation(){return comp},set globalCompositeOperation(v){assert.ok(['source-over','multiply'].includes(v));comp=v;}};
 return {ctx,ops,stack};
}
test('one native balance behind selected target, compressed hit rupture in front, afterglow; fit mirrored slots at phone widths and desktop',()=>{
 for(const side of ['player','enemy'])for(const slot of [0,2,3,5])for(const [width,height] of [[320,568],[320,740],[390,844],[1280,800]]){
  const {scope,info}=fake({side,slot,width,height});const p=scope.authoredJudgementLayout(info);
  assert.ok(p.cx-p.w*.56>=p.crop.left-1&&p.cx+p.w*.56<=p.crop.right+1);
  assert.ok(p.cy-p.H*.60>=p.crop.top&&p.cy+p.H*.60<=p.crop.bottom);
  let rear=0,front=0;
  for(let age=1500;age<=4200;age+=17)for(const under of [true,false]){
   const r=recorder();scope.drawAuthoredSpectacle(r.ctx,info,sp,age,under);
   assert.equal(r.stack.length,0);assert.ok(r.ops.length<60);
   if(age<1610||age>4032)assert.equal(r.ops.length,0);
   const main=r.ops.filter(o=>o.key==='vfx-ultimate'||o.key==='vfx-judgement-balance');assert.ok(main.length<=1);
   if(under&&main.length){assert.ok(age<2840);rear++;}
   if(!under&&main.length){assert.ok(age>=2840&&age<3230);front++;}
  }
  assert.ok(rear>30&&front>20,side+' slot '+slot+' '+width);
 }
});
test('missing art, reduce-motion, skip all leave old stage available and no judgement draws',()=>{
 const notSelected=fake();notSelected.info.judgementActive=false;const none=recorder();notSelected.scope.drawAuthoredSpectacle(none.ctx,notSelected.info,sp,2840,true);notSelected.scope.drawAuthoredSpectacle(none.ctx,notSelected.info,sp,2840,false);assert.equal(none.ops.length,0,'a cast that chose legacy at preflight cannot stack new art later');
 const legacy=fake();delete legacy.info.def.clips['vfx-ultimate'].pages;assert.equal(legacy.scope.authoredJudgementReady(legacy.info),false,'legacy clip without page metadata must not throw');
 for(const flags of [{ready:false},{reduced:true},{skip:true}]){const {scope,info}=fake(flags),r=recorder();assert.equal(scope.authoredJudgementReady(info),false);
  scope.drawAuthoredSpectacle(r.ctx,info,sp,2840,true);scope.drawAuthoredSpectacle(r.ctx,info,sp,2840,false);assert.equal(r.ops.length,0);assert.equal(r.stack.length,0);}
});
