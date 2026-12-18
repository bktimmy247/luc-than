import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Ultimate backdrops (owner 14/12/2026, "Làm cả 6 đi", then "học Kim ô ... làm cho thật"): a baked scene behind the
// heroes for six ultis, the Kim Ô way (painted atlases vfx-bd-* moved, faded and crossed at run time).
// Data and atlas checks, then a dry-run of every theme over its whole window against a recording canvas.
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const HEROES={'thach-thai-mau':'rockfall','dang-lung-ngu-nu':'lantern-night','bach-nhan-dong-nhan':'eyes',
 'chuc-long-hoa-dong':'firesky','hai-nhan-dong-tu':'abyss','thanh-de-xuan-than':'spring'};
// Khaos (owner 18/12/2026, "ulti khao chưa thực sự đẹp và hoành tráng"): the ink void, the same recipe and checks.
const LATER={'khaos':'ink-void'};
const ALL={...HEROES,...LATER};
const ult=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8')).battle.actions.ultimate;

test('six ultis declare an owner-sourced backdrop inside their own timeline, dim untouched',()=>{
 for(const [slug,theme] of Object.entries(HEROES)){
  const u=ult(slug),c=u.cinematic,b=c.backdrop;
  assert.ok(b,slug);assert.equal(b.theme,theme,slug);
  assert.match(b.source,/owner 14\/12\/2026/,slug);
  assert.deepEqual(Object.keys(c).slice(Object.keys(c).indexOf('dim'),Object.keys(c).indexOf('dim')+2),['dim','backdrop'],slug);
  assert.equal(b.from,c.dim.from,slug);assert.ok(b.from<b.full&&b.full<=b.to,slug);
  const end=Math.max(u.vfxEnd,u.recovery,...u.hits);
  assert.ok(b.to+b.out<=end,`${slug} backdrop ends inside the ultimate`);
  assert.ok(b.alpha>0&&b.alpha<=1&&b.ground>0&&b.ground<=1,slug);
 }
});

const hero=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8'));
const pack=slug=>JSON.parse(readFileSync(hero(slug).vfxMeta,'utf8'));
function webpSize(buf){ // VP8 / VP8L / VP8X header
 const f=buf.toString('ascii',12,16);
 if(f==='VP8X')return [1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)];
 if(f==='VP8L'){const b=buf.readUInt32LE(21);return [1+(b&0x3fff),1+((b>>14)&0x3fff)];}
 return [buf.readUInt16LE(26)&0x3fff,buf.readUInt16LE(28)&0x3fff];
}
test('Khaos declares the ink-void backdrop right after dim, inside its timeline, other blocks untouched',()=>{
 const u=ult('khaos'),c=u.cinematic,b=c.backdrop;
 assert.equal(b.theme,'ink-void');assert.match(b.source,/owner 18\/12\/2026/);
 assert.deepEqual(Object.keys(c).slice(Object.keys(c).indexOf('dim'),Object.keys(c).indexOf('dim')+2),['dim','backdrop']);
 assert.equal(b.from,c.dim.from);assert.ok(b.from<b.full&&b.full<=b.to);
 assert.ok(b.to+b.out<=Math.max(u.vfxEnd,u.recovery,...u.hits),'ends inside the ultimate');
 assert.ok(b.alpha>0&&b.alpha<=1&&b.ground>0&&b.ground<=1);
 // four volleys of ink flicked off the brush burst on the foes, one per hit (owner 18/12/2026, "vết mực thuỷ mặc vẩy
 // lên đội hình địch ... gây damage"); hit 1 keeps 2800
 assert.deepEqual(u.hits,[2300,2800,3000,3200]);assert.ok(b.full<u.hits[0]&&u.hits.at(-1)<b.to,'every hit plays inside the full scene');
 assert.ok(b.art.includes('vfx-bd-splash'));assert.equal(pack('khaos').clips['vfx-bd-splash'].frames,8);
 assert.deepEqual(c.dim,{color:'#02060e',alpha:.4,from:1400,full:2000,to:3500,out:400});
 assert.deepEqual(c.impact,{hit:1,flash:.12,flashMs:100,flashColor:'#d8f0ff',shake:6,shakeMs:420});
});

test('backdrop art is hashed, sized and inside the image budget',()=>{
 for(const slug of Object.keys(ALL)){
  const h=hero(slug),art=h.battle.actions.ultimate.cinematic.backdrop.art,clips=pack(slug).clips;let mib=0;
  assert.ok(art.length>=4&&art.every(k=>/^vfx-bd-/.test(k)),slug);
  for(const key of art){
   const c=clips[key];assert.ok(c,`${slug} ${key}`);
   assert.match(c.file,new RegExp(`^${key}-[0-9a-f]{8}\\.webp$`));
   const buf=readFileSync(h.vfxBase+c.file);
   assert.equal(createHash('sha256').update(buf).digest('hex').slice(0,8),c.file.slice(-13,-5),`${slug} ${key} hash`);
   assert.deepEqual(webpSize(buf),[c.atlasWidth,c.atlasHeight],`${slug} ${key} size`);
   assert.equal(c.cols*c.cellW,c.atlasWidth);assert.equal(c.rows*c.cellH,c.atlasHeight);assert.ok(c.frames<=c.cols*c.rows);
   assert.ok(c.atlasWidth<=4096&&c.atlasHeight<=4096);
   const page=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(page<=12,`${slug} ${key} ${page} MiB`);mib+=page;
   assert.match(c.generator,/build-ult-backdrops\.py/);
  }
  assert.ok(mib<=10,`${slug} backdrop ${mib.toFixed(2)} MiB decoded`);
 }
});

const defOf=slug=>{const h=hero(slug),clips={};
 for(const [key,c] of Object.entries(pack(slug).clips))if(key.startsWith('vfx-bd-'))
  clips[key]={...c,pages:[{src:h.vfxBase+c.file,cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]};
 return {slug,clips};};
function recorder(){
 const ops=[],bad=[];let depth=0;
 const num=(n,a)=>{for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))bad.push(n);};
 const grad={addColorStop(o,c){if(!(o>=0&&o<=1))bad.push('stop:'+o);if(/NaN|undefined/.test(c))bad.push('color:'+c);}};
 const t={};
 const ctx=new Proxy(t,{
  get(_,k){if(k in t)return t[k];
   if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='save')return()=>{depth++;};if(k==='restore')return()=>{depth--;};
   if(k==='drawImage')return(im,sx,sy,sw,sh,dx,dy,dw,dh)=>{num(k,[sx,sy,sw,sh,dx,dy,dw,dh]);
    if(!(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=im.w&&sy+sh<=im.h))bad.push('src:'+[sx,sy,sw,sh]);
    if(!['source-over','lighter','multiply'].includes(t.globalCompositeOperation||'source-over'))bad.push('comp:'+t.globalCompositeOperation);
    ops.push(k);};
   return(...a)=>{num(k,a);if(k==='fill'||k==='stroke'||k==='fillRect')ops.push(k);};},
  set(_,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);
   if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha:'+v);
   if(k==='filter'||k==='shadowBlur')bad.push(k);
   if(typeof v==='string'&&/NaN|undefined/.test(v))bad.push(k+':'+v);t[k]=v;return true;}
 });
 return {ctx,ops,bad,depth:()=>depth};
}
function scope({reduced=false,skipping=false,ready=true}={}){
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic(');
 const c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 assert.ok(a>0&&b>a&&c>0&&d>c);
 const units={e1:{x:1065,y:340},e2:{x:1235,y:520},e3:{x:1065,y:700}};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,
  getUnit:id=>units[id],__hvIsSkipping:()=>skipping,
  authoredPage:(def,key)=>({src:def.clips[key].pages[0].src,w:def.clips[key].pages[0].atlasWidth,h:def.clips[key].pages[0].atlasHeight}),
  authoredReady:()=>ready});
 vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 return s;
}

test('every theme draws finite, bounded, balanced frames over its whole window',()=>{
 for(const reduced of [false,true]){
  const s=scope({reduced});
  for(const slug of Object.keys(ALL)){
   const u=ult(slug),b=u.cinematic.backdrop,info={targets:['e1','e2','e3'],spec:u,def:defOf(slug)};
   let drawn=0;
   for(let age=b.from-100;age<=b.to+b.out+100;age+=23){
    const r=recorder();s.drawAuthoredBackdrop(r.ctx,info,b,age);
    assert.deepEqual(r.bad,[],`${slug}@${age}`);assert.equal(r.depth(),0,`${slug}@${age} save/restore`);
    assert.ok(r.ops.length<=180,`${slug}@${age} ${r.ops.length} ops`);
    if(age<b.from||age>b.to+b.out)assert.equal(r.ops.length,0,`${slug}@${age} outside window`);
    if(r.ops.length)drawn++;
   }
   assert.ok(drawn>10,slug);
  }
 }
});

test('skipping, an unknown theme or art not loaded yet draws no picture',()=>{
 const u=ult('thach-thai-mau'),b=u.cinematic.backdrop,mid=(b.full+b.to)/2,info={targets:['e1'],spec:u,def:defOf('thach-thai-mau')};
 const imgs=r=>r.ops.filter(o=>o==='drawImage').length;
 let r=recorder();scope({skipping:true}).drawAuthoredBackdrop(r.ctx,info,b,mid);assert.equal(r.ops.length,0);
 r=recorder();scope().drawAuthoredBackdrop(r.ctx,info,{...b,theme:'nope'},mid);assert.equal(r.ops.length,0);
 r=recorder();scope({ready:false}).drawAuthoredBackdrop(r.ctx,info,b,mid);assert.equal(imgs(r),0);assert.equal(r.depth(),0);
 r=recorder();scope().drawAuthoredBackdrop(r.ctx,{...info,targets:[]},b,mid);assert.ok(imgs(r)>0,'no targets still draws');
});

test('the cast waits for the backdrop art and the battle warms it',()=>{
 assert.ok(runtime.includes('...(spec.cinematic?.backdrop?.art||[])'));
 assert.match(runtime,/for\(const key of d\.battle\?\.actions\?\.ultimate\?\.cinematic\?\.backdrop\?\.art\|\|\[\]\)if\(d\.clips\[key\]\)authoredPage\(d,key,0\);/);
 const sec=runtime.slice(runtime.indexOf('// ---- ultimate backdrop (opt-in'),runtime.indexOf('// ---- full-screen ultimate overlay (opt-in')).replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(sec,/\.filter\s*=|shadowBlur|getImageData|putImageData/);
});

test('battle.html carries the backdrop runtime and the data',()=>{
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes('function drawAuthoredBackdrop('));
 assert.ok(html.includes('if(cin.backdrop)drawAuthoredBackdrop(ctx,info,cin.backdrop,age);'));
 for(const theme of Object.values(ALL))assert.ok(html.includes(`"theme":"${theme}"`)||html.includes(`"theme": "${theme}"`),theme);
 assert.ok(html.includes('function authoredBackdropCell('));
 for(const slug of Object.keys(ALL))for(const c of Object.values(pack(slug).clips))if(c.file.startsWith('vfx-bd-'))assert.ok(html.includes(c.file),`${slug} ${c.file}`);
});
