import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { loadHeroPresentations } from '../scripts/hero-presentation-registry.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const factors = json('src/runtime/source-body-alpha-scale.json');
const registry = loadHeroPresentations();
const median = values => {const a=values.slice().sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
async function heights(base,c){
 const output=[], pages=c.pages||[{file:c.file,frames:c.frames,cols:c.cols}];
 for(const p of pages){
  const {data,info}=await sharp(join(base,p.file)).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<p.frames;i++){
   const x=(i%p.cols)*c.cellW,y=Math.floor(i/p.cols)*c.cellH;
   assert.ok(x+c.cellW<=info.width&&y+c.cellH<=info.height);
   const row=yy=>{let n=(y+yy)*info.width+x;for(let k=0;k<c.cellW;k++)if(data[n+k])return true;return false;};
   let top=0,bottom=c.cellH-1;while(top<c.cellH&&!row(top))top++;while(bottom>=top&&!row(bottom))bottom--;
   assert.ok(bottom>=top);output.push(bottom-top+1);
  }
 }
 assert.equal(output.length,c.frames);return output;
}

test('source-body clip factors use independently decoded alpha and preserve idle page continuity',async()=>{
 const refProfile=registry.profiles[registry.aliases['hoa-tinh-lan']];
 const ref=json('assets/characters/hoa-tinh-lan/runtime-meta.json').clips.idle;
 const target=median(await heights('assets/characters/hoa-tinh-lan',ref))*registry.scales[refProfile.heroId];
 let count=0;
 for(const [slug,table] of Object.entries(factors)){
  const dir=`assets/characters/${slug}`, meta=json(`${dir}/runtime-meta.json`), profile=registry.profiles[registry.aliases[slug]], clips={...meta.clips};
  const idle=meta.idleVisual||{};
  for(let i=0;i<(idle.pages||0);i++){const key=`idle-authored-${i}`;clips[key]??={file:`${key}.webp`,cols:idle.cols,cellW:idle.cellW,cellH:idle.cellH,frames:Math.min(idle.pageFrames,idle.frames-i*idle.pageFrames)};}
  const all={};
  for(const [key,factor] of Object.entries(table)){
   const c=clips[key];assert.ok(c&&profile.clips[key]&&factor>0,`${slug}/${key}`);
   const world=registry.scales[profile.heroId]*profile.referenceBodyHeight/profile.clips[key].bodyHeight;
   all[key]=(await heights(dir,c)).map(h=>h*world*factor);count++;
  }
  for(const prefix of ['idle-authored-','idle-']){
   const keys=Object.keys(all).filter(k=>k.startsWith(prefix)&&(prefix!=='idle-'||!k.startsWith('idle-authored-')));
   if(!keys.length)continue;
   assert.equal(new Set(keys.map(k=>table[k])).size,1,`${slug}: idle pages use one factor`);
   const ratio=median(keys.flatMap(k=>all[k]))/target;assert.ok(Math.abs(ratio-1)<=.02,`${slug}/${prefix}: ${ratio}`);
   keys.forEach(k=>delete all[k]);
  }
  for(const [key,values] of Object.entries(all))assert.ok(Math.abs(median(values)/target-1)<=.02,`${slug}/${key}`);
 }
 assert.equal(Object.keys(factors).length,4);assert.equal(count,62);
});

test('Bé An character clips are corrected while separate VFX remain unscaled',async()=>{
 const ref=registry.profiles[registry.aliases['hoa-tinh-lan']],refClip=json('assets/characters/hoa-tinh-lan/runtime-meta.json').clips.idle;
 const target=median(await heights('assets/characters/hoa-tinh-lan',refClip))*registry.scales[ref.heroId];
 const profile=registry.profiles[registry.aliases['be_an']],meta=json('assets/characters/be-an/runtime-meta.json'), table=json('src/runtime/be-an-alpha-scale.json');
 assert.deepEqual(Object.keys(table).sort(),Object.keys(profile.clips).sort());
 for(const [key,factor] of Object.entries(table)){
  const ratio=median(await heights('assets/characters/be-an',meta.clips[key]))*registry.scales[profile.heroId]*factor/target;
  assert.ok(Math.abs(ratio-1)<=.02,`be-an/${key}: ${ratio}`);
 }
 const source=readFileSync('src/runtime/be-an.js','utf8');
 assert.match(source,/beAnSprite\(ctx,kind,frame,u\.x,u\.y,bodyScale/);
 assert.match(source,/beAnSprite\(ctx,'vfx-basic',30\+age\*\.06,b\.target\.x,b\.target\.y,beAnScale/);
});

test('Cổ Nương character clips use measured alpha and retain the runtime scaleFix',async()=>{
 const ref=registry.profiles[registry.aliases['hoa-tinh-lan']],refClip=json('assets/characters/hoa-tinh-lan/runtime-meta.json').clips.idle;
 const target=median(await heights('assets/characters/hoa-tinh-lan',refClip))*registry.scales[ref.heroId];
 const profile=registry.profiles[registry.aliases['co-nuong']],table=json('src/runtime/co-nuong-alpha-scale.json');
 const source=readFileSync('src/runtime/splus-battle-bridge.js','utf8');
 assert.deepEqual(Object.keys(table).sort(),Object.keys(profile.clips).sort());
 for(const [key,factor] of Object.entries(table)){
  const match=source.match(new RegExp(`(?:^|\\n)\\s*'?${key}'?:\\['assets/characters/co-nuong/([^']+)',([^\\]]+)\\]`));assert.ok(match,key);
  const n=match[2].split(',').map(s=>s.trim().split('/').map(Number).reduce((a,b)=>a/b));
  const [frames,cols,cellW,cellH]=n,original=n[7]??1;
  const ratio=median(await heights('assets/characters/co-nuong',{file:match[1],frames,cols,cellW,cellH}))*registry.scales[profile.heroId]*original*factor/target;
  assert.ok(Math.abs(ratio-1)<=.02,`co-nuong/${key}: ${ratio}`);
 }
 assert.match(source,/scale\*correction,unit\.team/);
});

test('Bạch Diện uses 440/source-cell height and preserves separate VFX',async()=>{
 const ref=registry.profiles[registry.aliases['hoa-tinh-lan']],refClip=json('assets/characters/hoa-tinh-lan/runtime-meta.json').clips.idle;
 const target=median(await heights('assets/characters/hoa-tinh-lan',refClip))*registry.scales[ref.heroId];
 const profile=registry.profiles[registry.aliases['bach-dien']],meta=json('assets/characters/bach-dien/runtime-meta.json'),table=json('src/runtime/bach-dien-alpha-scale.json');
 assert.deepEqual(Object.keys(table).sort(),Object.keys(profile.clips).sort());
 for(const [key,factor] of Object.entries(table)){
  const c=meta.clips[key],drawScale=440/c.cellH*(c.registration?.scale??1);
  const ratio=median(await heights('assets/characters/bach-dien',c))*registry.scales[profile.heroId]*drawScale*factor/target;
  assert.ok(Math.abs(ratio-1)<=.02,`bach-dien/${key}: ${ratio}`);
 }
 const source=readFileSync('scripts/bach-dien-canvas-runtime-v1.mjs','utf8');
 assert.match(source,/context\.translate\(0,64\);context\.scale\(factor,factor\);context\.translate\(0,-64\)/);
 assert.match(source,/drawBachDienAtlas\(context,fx\.kind/);
});

test('battle layout patch includes source-body alpha and applies it around the foot anchor',()=>{
 const source=readFileSync('scripts/battle-formation-scale-v1.mjs','utf8');
 assert.match(source,/context\.translate\(0,foot\);context\.scale\(fix,fix\);context\.translate\(0,-foot\)/);
 assert.match(source,/SOURCE_BODY_ALPHA_SCALE\[profile\?\.aliases\?\.\[0\]\]\?\.\[key\]/);
});
