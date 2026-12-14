import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Big hero-art splash (owner 14/12/2026, "làm thử kiểu tranh tướng to", "cả 2 đi"): the hero's own portrait lands big on
// a painted ink stroke with a baked aura before the strike, then whips out before the hit. Data, atlas and a dry-run of
// both splashes over their whole window against a recording canvas.
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const HEROES={'chuc-long-hoa-dong':'fire','thach-thai-mau':'dust'};
const hero=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8'));
const ult=slug=>hero(slug).battle.actions.ultimate;
const pack=slug=>JSON.parse(readFileSync(hero(slug).vfxMeta,'utf8'));
const portrait=slug=>{const m=readFileSync(`src/domain/hero/${slug}.mjs`,'utf8').match(/portrait: '([^']+)'/);return m&&m[1];};
function webpSize(buf){
 const f=buf.toString('ascii',12,16);
 if(f==='VP8X')return [1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)];
 if(f==='VP8L'){const b=buf.readUInt32LE(21);return [1+(b&0x3fff),1+((b>>14)&0x3fff)];}
 return [buf.readUInt16LE(26)&0x3fff,buf.readUInt16LE(28)&0x3fff];
}

test('two ultis add an owner-sourced splash that leaves before the first hit',()=>{
 for(const [slug,aura] of Object.entries(HEROES)){
  const u=ult(slug),sp=u.cinematic.splash;
  assert.ok(sp,slug);assert.equal(sp.aura,aura,slug);assert.deepEqual(sp.art,['vfx-splash'],slug);
  assert.match(sp.source,/owner 14\/12\/2026/,slug);
  assert.equal(Object.keys(u.cinematic).at(-1),'splash',`${slug} splash is appended, other blocks untouched`);
  const hit=Math.min(...u.hits.filter(h=>h>=sp.from));
  assert.ok(sp.from<sp.to&&sp.to<hit,`${slug} splash ${sp.from}-${sp.to} ends before hit ${hit}`);
  assert.ok(sp.in+sp.out<sp.to-sp.from,slug);
  for(const k of ['dark','height','x','y'])assert.ok(sp[k]>0&&sp[k]<=1,`${slug} ${k}`);
  assert.ok(portrait(slug),`${slug} has a portrait`);
 }
});

test('splash art is hashed, sized at the portrait aspect and inside the image budget',()=>{
 for(const slug of Object.keys(HEROES)){
  const h=hero(slug),c=pack(slug).clips['vfx-splash'];assert.ok(c,slug);
  assert.match(c.file,/^vfx-splash-[0-9a-f]{8}\.webp$/);
  const buf=readFileSync(h.vfxBase+c.file);
  assert.equal(createHash('sha256').update(buf).digest('hex'),c.sha256,`${slug} sha`);
  assert.equal(c.sha256.slice(0,8),c.file.slice(-13,-5),`${slug} hash name`);
  assert.deepEqual(webpSize(buf),[c.atlasWidth,c.atlasHeight],`${slug} size`);
  assert.equal(c.cols*c.cellW,c.atlasWidth);assert.equal(c.rows*c.cellH,c.atlasHeight);assert.equal(c.frames,4);
  const [pw,ph]=webpSize(readFileSync(portrait(slug)));
  assert.ok(Math.abs(c.cellW/c.cellH-pw/ph)<.01,`${slug} cell aspect matches the portrait`);
  const mib=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(mib<=4,`${slug} ${mib.toFixed(2)} MiB decoded`);
  assert.match(c.generator,/build-ult-splash\.py/);
 }
});

const defOf=slug=>{const h=hero(slug),clips={};
 for(const [key,c] of Object.entries(pack(slug).clips))if(key==='vfx-splash'||key==='vfx-bd-sprites')
  clips[key]={...c,pages:[{src:h.vfxBase+c.file,cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]};
 return {slug,clips,portrait:portrait(slug)};};
function recorder(){
 const ops=[],bad=[];let depth=0;
 const num=(n,a)=>{for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))bad.push(n);};
 const grad={addColorStop(o,c){if(!(o>=0&&o<=1))bad.push('stop:'+o);if(/NaN|undefined/.test(c))bad.push('color:'+c);}};
 const t={};
 const ctx=new Proxy(t,{
  get(_,k){if(k in t)return t[k];
   if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='save')return()=>{depth++;};if(k==='restore')return()=>{depth--;};
   if(k==='drawImage')return(im,...a)=>{num(k,a);
    if(a.length===8){const [sx,sy,sw,sh]=a;if(!(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=im.w&&sy+sh<=im.h))bad.push('src:'+a.slice(0,4));}
    else if(!(a.length===4&&im.portrait))bad.push('drawImage args '+a.length);
    if(!['source-over','lighter'].includes(t.globalCompositeOperation||'source-over'))bad.push('comp:'+t.globalCompositeOperation);
    ops.push(im.portrait?'portrait':'cell');};
   return(...a)=>{num(k,a);if(k==='fill'||k==='stroke'||k==='fillRect')ops.push(k);};},
  set(_,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);
   if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha:'+v);
   if(k==='filter'||k==='shadowBlur')bad.push(k);
   if(typeof v==='string'&&/NaN|undefined/.test(v))bad.push(k+':'+v);t[k]=v;return true;}
 });
 return {ctx,ops,bad,depth:()=>depth};
}
function scope({ready=true,portraitReady=true}={}){
 const c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 const e=runtime.indexOf('function drawAuthoredUltSplash('),f=runtime.indexOf('function drawAuthoredUltStorm(');
 assert.ok(c>0&&d>c&&e>d&&f>e);
 const line=name=>runtime.match(new RegExp(`function ${name}\\(.*\\n`))[0];
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:false,__hvIsSkipping:()=>false,getUnit:()=>null,
  authoredPage:(def,key)=>({src:def.clips[key].pages[0].src,w:def.clips[key].pages[0].atlasWidth,h:def.clips[key].pages[0].atlasHeight}),
  authoredUltImage:src=>src?{portrait:true,src,naturalWidth:569,naturalHeight:446}:null,
  authoredReady:im=>!!im&&(im.portrait?portraitReady:ready)});
 vm.runInContext(runtime.slice(c,d)+'\n'+line('authoredUltEase')+line('authoredUltBack')+runtime.slice(e,f),s);
 return s;
}

test('both splashes draw finite, bounded, balanced frames, and only inside their window',()=>{
 for(const reduced of [false,true]){
  const s=scope();
  for(const slug of Object.keys(HEROES)){
   const u=ult(slug),sp=u.cinematic.splash,info={targets:['e1'],spec:u,def:defOf(slug)};let drawn=0;
   for(let age=sp.from-100;age<=sp.to+100;age+=17){
    const r=recorder();s.drawAuthoredUltSplash(r.ctx,info,sp,age,1600,870,reduced);
    assert.deepEqual(r.bad,[],`${slug}@${age}`);assert.equal(r.depth(),0,`${slug}@${age} save/restore`);
    assert.ok(r.ops.length<=60,`${slug}@${age} ${r.ops.length} ops`);
    if(age<sp.from||age>sp.to)assert.equal(r.ops.length,0,`${slug}@${age} outside window`);
    if(r.ops.includes('portrait'))drawn++;
   }
   assert.ok(drawn>40,`${slug} ${drawn}`);
  }
 }
});

test('no portrait yet draws nothing; no atlas yet still shows the portrait',()=>{
 const slug='chuc-long-hoa-dong',u=ult(slug),sp=u.cinematic.splash,mid=(sp.from+sp.to)/2,info={targets:[],spec:u,def:defOf(slug)};
 let r=recorder();scope({portraitReady:false}).drawAuthoredUltSplash(r.ctx,info,sp,mid,1600,870,false);assert.equal(r.ops.length,0);
 r=recorder();scope({ready:false}).drawAuthoredUltSplash(r.ctx,info,sp,mid,1600,870,false);
 assert.ok(r.ops.includes('portrait'));assert.ok(!r.ops.includes('cell'));assert.equal(r.depth(),0);
});

test('the cast waits for the splash art and portrait, the battle warms them, no filter or shadowBlur',()=>{
 assert.ok(runtime.includes('...(spec.cinematic?.splash?.art||[])'));
 assert.ok(runtime.includes('if(spec.cinematic?.cutin||spec.cinematic?.splash)await authoredUltPrepare(def,spec);'));
 assert.match(runtime,/cin&&cin\.splash\?def\.portrait:null/);
 assert.ok(runtime.includes('if(c?.splash&&d.portrait)authoredUltImage(d.portrait);'));
 assert.ok(runtime.includes('if(cin.splash)drawAuthoredUltSplash(ctx,info,cin.splash,age,W,H,reduced);'));
 const sec=runtime.slice(runtime.indexOf('function drawAuthoredUltSplash('),runtime.indexOf('function drawAuthoredUltStorm(')).replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(sec,/\.filter\s*=|shadowBlur|getImageData|putImageData|new Image|createElement/);
});

test('battle.html carries the splash runtime, data and art',()=>{
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes('function drawAuthoredUltSplash('));
 for(const slug of Object.keys(HEROES)){
  assert.ok(html.includes(pack(slug).clips['vfx-splash'].file),slug);
  assert.ok(html.includes(portrait(slug)),`${slug} portrait`);
 }
});
