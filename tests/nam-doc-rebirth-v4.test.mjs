import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const sharp=createRequire(import.meta.url)('sharp');
const base='assets/characters/nam-doc-tieu-vu/',hero=JSON.parse(readFileSync(base+'hero.json')),
 u=hero.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(hero.vfxMeta));
const sha=v=>createHash('sha256').update(v).digest('hex');
const key=s=>'vfx-bd-fungus-v4-'+s;
test('one additive VFX backdrop: entire owner kit, native source clock, stage and SFX lock byte semantics',()=>{
 const old=structuredClone(hero);delete old.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(sha(JSON.stringify(old)),'877ab163ead6b70bb1cc5f7e54921b0a983d206025ee35d81f8458db77148b2a');
 assert.deepEqual(u.hits,[2680]);assert.equal(u.release,2280);assert.equal(u.vfxEnd,4032);assert.equal(u.recovery,4032);
 assert.equal(hero.kit.ultimate.fx.power,2);assert.equal(hero.kit.ultimate.fx.kind,'damage');assert.equal(hero.kit.ultimate.fx.target,'aoe_enemy');
 assert.equal(u.area.stageVariant.kind,'sprout');assert.equal(b.theme,'fungus-rebirth-v4');assert.equal(b.from,u.cinematic.dim.from);assert.equal(b.to+b.out,u.vfxEnd);
 assert.deepEqual(new Set(b.art),new Set(['atmosphere','crown','ground','plume','shock','flakes'].map(key)));
});
test('six real alpha plates + native cast fit image budgets, hashes and no near-white edges',async()=>{
 let total=0;for(const k of b.art){const c=m.clips[k],buf=readFileSync(hero.vfxBase+c.file);
  assert.equal(sha(buf),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[c.atlasWidth,c.atlasHeight]);let size=info.width*info.height*4;assert.ok(size<=12*2**20);total+=size;let visible=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*4;
   if(x%c.cellW===0||y%c.cellH===0||x%c.cellW===c.cellW-1||y%c.cellH===c.cellH-1)assert.equal(data[i+3],0,k+' transparent border');
   if(data[i+3]>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,k+' no white');}
  }
  assert.ok(visible>100,k+' nonempty');
 }
 const body=JSON.parse(readFileSync(base+'runtime-meta.json')).clips.ultimate;
 const old=['vfx-ultimate','vfx-basic'].reduce((n,k)=>n+m.clips[k].atlasWidth*m.clips[k].atlasHeight*4,0);
 const peak=total+old+body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 console.log('Fungus V4 decoded MiB',total/2**20,'native cast upper bound MiB',peak/2**20);assert.ok(total<=10*2**20);assert.ok(peak<=28*2**20);
});
const runtime=readFileSync('src/runtime/authored-hero.js','utf8'),a=runtime.indexOf('function authoredCinematicLevel('),z=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
const clips=Object.fromEntries([...b.art,'vfx-ultimate'].map(k=>{const cl=m.clips[k];return [k,{...cl,pages:[{src:hero.vfxBase+cl.file,cols:cl.cols,rows:cl.rows,atlasWidth:cl.atlasWidth,atlasHeight:cl.atlasHeight}]}]}));
function run(dir,viewport,number,ready=true,reduced=false,skip=false){
 const [left,right]=viewport,units=Object.fromEntries(Array.from({length:number},(_,i)=>['e'+i,{x:800+dir*(150+155*(i%2)),y:315+170*Math.floor(i/2)}]));
 const stage={dir,h:130,hits:Object.values(units).map((x,i)=>({...x,at:2680+i*75,i})),spawns:Object.values(units).map((q,i)=>({...q,t:2680+i*75,clipStart:2250+i*75,size:i===0?.8:.42,main:i===0}))};
 const info={def:{slug:'nam-doc-tieu-vu',clips},targets:Object.keys(units),spec:u,actor:{x:800-dir*250,y:500},stagePlan:stage};
 const orig=JSON.stringify(info),ctx=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,__hvIsSkipping:()=>skip,getUnit:id=>units[id],authoredVisibleWorldRect:()=>({l:left,t:0,r:right,b:870}),
  authoredPage:(def,key)=>({...def.clips[key],key}),authoredReady:img=>ready||img.key!==key('crown'),authoredStagePieceAt:(plan,p,age)=>age>=p.t-200?{x:p.x,yd:p.y-40,size:230*p.size,alpha:.7}:null,
  drawAuthoredVfxClip:(ctx,def,key,age,x,y,size,opt)=>{assert.ok([age,x,y,size,opt.alpha].every(Number.isFinite));ctx.native++;}});
 vm.runInContext(runtime.slice(a,z)+'\n'+runtime.slice(c,d),ctx);
 assert.equal(ctx.authoredFungusV4Ready(info),ready&&!reduced&&!skip);
 let maxCrown=0,maxCrownW=0,bigBurst=0,frontPressure=0,pre=0,post=0,native=0;
 for(let t=1550;t<=4150;t+=19){let depth=0,front=false,translateX=0;const draws=[];const cv={native:0,save(){depth++},restore(){depth--},translate(x,y){assert.ok([x,y].every(Number.isFinite));translateX=x;},scale(x,y){assert.ok([x,y].every(Number.isFinite))},rotate(x){assert.ok(Number.isFinite(x))},fillRect(){},drawImage(im,sx,sy,sw,sh,...dest){assert.ok([sx,sy,sw,sh,...dest].every(Number.isFinite));assert.ok(sw>0&&sh>0&&sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);assert.ok(dest[2]>0&&dest[3]>0);draws.push({key:im.key,frame:sx/sw,w:dest[2],h:dest[3],front});if(im.key===key('crown')){assert.ok(!front,'crowns behind actors');assert.ok(translateX-dest[2]*.5>=left-1&&translateX+dest[2]*.5<=right+1,'uncropped main canopy');}}};
  ctx.drawAuthoredBackdrop(cv,info,b,t,false);front=true;ctx.drawAuthoredBackdrop(cv,info,b,t,true);
  assert.equal(depth,0);assert.ok(draws.length<=87);native+=cv.native;
  if(!ready||reduced||skip||t<=b.from||t>=b.to+b.out){assert.equal(draws.length,0);continue;}
  if(t<stage.hits[0].at)assert.ok(!draws.some(d=>d.front),'no false hit burst during anticipation');
  if(t<stage.hits[0].at)pre+=draws.length;else post+=draws.length;
  maxCrown=Math.max(maxCrown,...draws.filter(d=>d.key===key('crown')).map(d=>d.h));maxCrownW=Math.max(maxCrownW,...draws.filter(d=>d.key===key('crown')).map(d=>d.w));frontPressure+=draws.filter(d=>d.front&&d.key===key('plume')&&d.frame===2).length;
  bigBurst=Math.max(bigBurst,...draws.filter(d=>d.key===key('plume')&&d.frame===2).map(d=>d.w));
 }
 if(ready&&!reduced&&!skip){assert.ok(pre>0&&post>0);assert.ok(native>0);assert.ok(maxCrown>240&&maxCrownW>(right-left)*.48,'principal mushroom owns broad skyline');assert.ok(frontPressure>0,'material pressure actually crosses the foreground at native contact');assert.ok(bigBurst>160,'large final pressure release');}
 assert.equal(JSON.stringify(info),orig,'no gameplay or scene-plan mutation');
}
test('both sides, 1/2/6 enemies, cropped/world views; real contact and foreground only after hit; fallback no new paint',()=>{
 for(const dir of [1,-1])for(const rect of [[150,1450],[410,1190]])for(const num of [1,2,6])run(dir,rect,num);
 run(1,[150,1450],6,false);run(1,[150,1450],6,true,true);run(1,[150,1450],6,true,false,true);
});
