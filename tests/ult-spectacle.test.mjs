import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Ultimate set piece (owner 15/12/2026, second reference video, then "làm 2,3,4"; after the before/after videos the
// owner kept only Bạch Hổ Sát Thần's herd of spirit tigers). Baked atlases vfx-sp-* moved and faded at run time. Data and atlas checks, then a dry run of every frame of each ultimate against
// a recording canvas that tracks transforms, so nothing may leave the 1600x870 frame.
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const HEROES={'bach-ho-sat-than':'herd'};
const DROPPED=['mo-bia-kiem-khach','xich-nhat-dao-dong','ngu-cot-kiem-co','hoa-tinh-lan','kinh-ho-yeu'];
const ART=['vfx-sp-main','vfx-sp-spark','vfx-sp-ground'];
const hero=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8'));
const ult=slug=>hero(slug).battle.actions.ultimate;
const pack=slug=>JSON.parse(readFileSync(hero(slug).vfxMeta,'utf8'));
function webpSize(buf){
 const f=buf.toString('ascii',12,16);
 if(f==='VP8X')return [1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)];
 if(f==='VP8L'){const b=buf.readUInt32LE(21);return [1+(b&0x3fff),1+((b>>14)&0x3fff)];}
 return [buf.readUInt16LE(26)&0x3fff,buf.readUInt16LE(28)&0x3fff];
}

test('Bạch Hổ declares an owner-sourced spectacle; hits, release, dim and sfx keep their values',()=>{
 for(const [slug,kind] of Object.entries(HEROES)){
  const u=ult(slug),sp=u.cinematic.spectacle;
  assert.ok(sp,slug);assert.equal(sp.kind,kind,slug);assert.match(sp.source,/owner 15\/12\/2026/,slug);
  assert.deepEqual(sp.art,ART,slug);assert.ok(sp.alpha>0&&sp.alpha<=1,slug);
  assert.equal(Object.keys(u.cinematic).at(-1),'spectacle',`${slug} new block appended, owner blocks untouched`);
  if(kind==='herd')assert.ok(sp.count>=1&&sp.count<=8,slug);
 }
});

test('the five set pieces the owner turned down are gone: no block, no clip rows, no art files',()=>{
 assert.match(runtime,/const AUTHORED_SPECTACLES=\{herd:authoredSpectacleHerd\};/);
 for(const slug of DROPPED){
  assert.equal(ult(slug).cinematic?.spectacle,undefined,slug);
  assert.deepEqual(Object.keys(pack(slug).clips).filter(k=>k.startsWith('vfx-sp-')),[],slug);
  assert.deepEqual(readdirSync(hero(slug).vfxBase).filter(f=>f.startsWith('vfx-sp-')),[],slug);
 }
});

test('spectacle art is hashed, sized and inside the image budget',()=>{
 for(const slug of Object.keys(HEROES)){
  const h=hero(slug),clips=pack(slug).clips;let mib=0;
  for(const key of ART){
   const c=clips[key];assert.ok(c,`${slug} ${key}`);
   assert.match(c.file,new RegExp(`^${key}-[0-9a-f]{8}\\.webp$`));
   const buf=readFileSync(h.vfxBase+c.file);
   assert.equal(createHash('sha256').update(buf).digest('hex').slice(0,8),c.file.slice(-13,-5),`${slug} ${key} hash`);
   assert.deepEqual(webpSize(buf),[c.atlasWidth,c.atlasHeight],`${slug} ${key} size`);
   assert.equal(c.cols*c.cellW,c.atlasWidth);assert.equal(c.rows*c.cellH,c.atlasHeight);assert.equal(c.frames,c.cols*c.rows);
   assert.equal(c.blend,'lighter');assert.match(c.generator,/build-ult-spectacles\.py/);
   const page=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(page<=12,`${slug} ${key} ${page} MiB`);mib+=page;
  }
  assert.ok(mib<=8,`${slug} spectacle ${mib.toFixed(2)} MiB decoded`);
 }
});

const defOf=slug=>{const h=hero(slug),clips={};
 for(const [key,c] of Object.entries(pack(slug).clips))if(key.startsWith('vfx-sp-'))
  clips[key]={...c,pages:[{src:h.vfxBase+c.file,cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]};
 return {slug,clips};};
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
function recorder(){
 const ops=[],bad=[],stack=[];let M=[1,0,0,1,0,0],alpha=1,comp='source-over';
 const num=(n,a)=>{for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))bad.push(n);};
 const c={save(){stack.push([M,alpha,comp]);},restore(){if(!stack.length)bad.push('restore');else[M,alpha,comp]=stack.pop();},
  translate(x,y){num('translate',[x,y]);M=mul(M,[1,0,0,1,x,y]);},scale(x,y){num('scale',[x,y]);M=mul(M,[x,0,0,y,0,0]);},
  rotate(r){num('rotate',[r]);const a=Math.cos(r),b=Math.sin(r);M=mul(M,[a,b,-b,a,0,0]);},
  drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh){num('drawImage',[sx,sy,sw,sh,dx,dy,dw,dh]);
   if(!(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=im.w&&sy+sh<=im.h))bad.push('src:'+[sx,sy,sw,sh]);
   if(comp!=='lighter')bad.push('comp:'+comp);
   const pts=[[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]].map(([x,y])=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]]);
   ops.push({src:im.src,alpha,pts});}};
 const ctx=new Proxy(c,{get(t,k){if(k in t)return t[k];if(k==='globalAlpha')return alpha;if(k==='globalCompositeOperation')return comp;bad.push('get:'+String(k));return()=>{};},
  set(t,k,v){if(k==='globalAlpha'){if(!(v>=0&&v<=1))bad.push('alpha:'+v);alpha=v;}else if(k==='globalCompositeOperation')comp=v;else bad.push('set:'+String(k));return true;}});
 return {ctx,ops,bad,depth:()=>stack.length};
}
function scope({reduced=false,skipping=false,ready=true}={}){
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic(');
 const c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 assert.ok(a>0&&b>a&&c>0&&d>c&&runtime.indexOf('// ---- ultimate spectacle (opt-in')>c);
 const units={e1:{x:1065,y:340},e2:{x:1065,y:520},e3:{x:1065,y:700},e4:{x:1235,y:340},e5:{x:1235,y:520},e6:{x:1235,y:700}};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,state:{battleId:1},
  getUnit:id=>units[id],__hvIsSkipping:()=>skipping,authoredBodyHeight:()=>230,
  authoredPage:(def,key)=>({src:key,w:def.clips[key].pages[0].atlasWidth,h:def.clips[key].pages[0].atlasHeight}),
  authoredReady:()=>ready});
 vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 return s;
}
const hitOf=u=>Number(u.hits[0]?.at??u.hits[0]);
for(const targets of [['e1','e2','e3','e4','e5','e6'],['e2'],['e1','e6']])
 test(`every set piece stays inside the frame, finite and balanced (${targets.length} target(s))`,()=>{
  const s=scope();
  for(const slug of Object.keys(HEROES)){
   const u=ult(slug),sp=u.cinematic.spectacle,info={targets,spec:u,def:defOf(slug)},hit=hitOf(u);let drawn=0,main=0;
   for(let age=0;age<=Math.max(u.recovery,u.vfxEnd,hit+1500);age+=17)for(const under of [true,false]){
    const r=recorder();s.drawAuthoredSpectacle(r.ctx,info,sp,age,under);
    assert.deepEqual(r.bad,[],`${slug}@${age}`);assert.equal(r.depth(),0,`${slug}@${age} save/restore`);
    assert.ok(r.ops.length<=80,`${slug}@${age} ${r.ops.length} ops`);
    for(const o of r.ops)if(o.alpha>.003)for(const [x,y] of o.pts)
     assert.ok(x>=0&&x<=1600&&y>=0&&y<=870,`${slug}@${age} ${o.src} leaves the frame at ${x.toFixed(0)},${y.toFixed(0)}`);
    if(r.ops.length)drawn++;if(r.ops.some(o=>o.src==='vfx-sp-main'))main++;
    if(age<hit-1000||age>hit+1400)assert.equal(r.ops.length,0,`${slug}@${age} outside the window`);
   }
   assert.ok(drawn>15&&main>8,`${slug} drawn ${drawn} main ${main}`);
  }
 });

test('reduced motion, skipping, an unknown kind or art not loaded yet draw nothing',()=>{
 for(const slug of Object.keys(HEROES)){
  const u=ult(slug),sp=u.cinematic.spectacle,info={targets:['e1','e2','e3'],spec:u,def:defOf(slug)},age=hitOf(u)+20;
  const run=(sc,o=sp)=>{const r=recorder();sc.drawAuthoredSpectacle(r.ctx,info,o,age,false);sc.drawAuthoredSpectacle(r.ctx,info,o,age,true);assert.equal(r.depth(),0);return r.ops.length;};
  assert.ok(run(scope())>0,slug);
  assert.equal(run(scope({reduced:true})),0,slug);assert.equal(run(scope({skipping:true})),0,slug);
  assert.equal(run(scope({ready:false})),0,slug);assert.equal(run(scope(),{...sp,kind:'nope'}),0,slug);
 }
});

test('the cast waits for the spectacle art, the battle warms it, and both passes are wired',()=>{
 assert.ok(runtime.includes('...(spec.cinematic?.spectacle?.art||[])'));
 assert.match(runtime,/for\(const key of d\.battle\?\.actions\?\.ultimate\?\.cinematic\?\.spectacle\?\.art\|\|\[\]\)if\(d\.clips\[key\]\)authoredPage\(d,key,0\);/);
 assert.ok(runtime.includes('if(cin.spectacle)drawAuthoredSpectacle(ctx,info,cin.spectacle,age,true);'));
 const render=runtime.match(/^function drawAuthoredHeroVfx\([^\n]*\)\{\n[\s\S]*?^\}/m)?.[0];
 assert.ok(render,'authored VFX render function exists');
 const front=render.indexOf('drawAuthoredSpectacles(ctx,time);');
 const feel=render.indexOf('drawAuthoredFeelFront(ctx,time);');
 assert.ok(front>=0&&feel>front,'the spectacle front pass runs before the final feel pass');
 const sec=runtime.slice(runtime.indexOf('// ---- ultimate spectacle (opt-in'),runtime.indexOf('// ---- full-screen ultimate overlay (opt-in')).replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(sec,/\.filter\s*=|shadowBlur|getImageData|putImageData|createRadialGradient|createLinearGradient/);
});

test('battle.html carries the spectacle runtime and the art',()=>{
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes('function drawAuthoredSpectacle('));
 assert.ok(html.includes('if(cin.spectacle)drawAuthoredSpectacle(ctx,info,cin.spectacle,age,true);'));
 for(const slug of Object.keys(HEROES))for(const key of ART)assert.ok(html.includes(pack(slug).clips[key].file),`${slug} ${key}`);
});
