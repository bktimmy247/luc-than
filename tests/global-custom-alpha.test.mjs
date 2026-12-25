import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { auditGlobalAlphaScale } from '../scripts/audit-global-alpha-scale.mjs';
import { loadHeroPresentations } from '../scripts/hero-presentation-registry.mjs';
import { patchCustomAlphaRuntime } from '../scripts/custom-alpha-runtime.mjs';

const json = path => JSON.parse(readFileSync(path,'utf8'));
const specs=json('scripts/custom-alpha-specs.json'), corrections=json('src/runtime/custom-alpha-scale.json');
const registry=loadHeroPresentations();
const median=values=>{const v=values.slice().sort((a,b)=>a-b),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2;};
async function alphaHeights(file,w,h,cols,n,sx,sy,pad){
 const {data,info}=await sharp(file).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});const values=[];
 for(let i=0;i<n;i++){
  const x=(i%cols)*sx+pad,y=Math.floor(i/cols)*sy+pad;assert.ok(x+w<=info.width&&y+h<=info.height,`${file}: frame ${i}`);
  const row=yy=>{let j=(y+yy)*info.width+x;for(let k=0;k<w;k++)if(data[j+k])return true;return false;};
  let a=0,b=h-1;while(a<h&&!row(a))a++;while(b>=a&&!row(b))b--;if(b>=a)values.push(b-a+1);
 }
 assert.ok(values.length,`${file}: no visible frames`);return values;
}

test('all 72 registered families and declared states have a correction',()=>{
 const a=auditGlobalAlphaScale();assert.equal(a.familyCount,72);assert.equal(a.completeFamilies,72);assert.deepEqual(a.missingFamilies,[]);
});

test('custom renderer source frames meet canonical effective alpha height',async()=>{
 const r=json('assets/characters/hoa-tinh-lan/runtime-meta.json').clips.idle,p=r.pages[0];
 const reference=median(await alphaHeights(join('assets/characters/hoa-tinh-lan',p.file),r.cellW,r.cellH,p.cols,p.frames,r.cellW,r.cellH,0));
 const target=reference*registry.scales[registry.aliases['hoa-tinh-lan']];let count=0;
 for(const [slug,states] of Object.entries(specs))for(const [state,spec] of Object.entries(states)){
  const [file,w,h,cols,n,sx,sy,pad,drawHeight,registration]=spec;
  const image=join('dist/assets/characters',slug,file);
  const height=median(await alphaHeights(image,w,h,cols,n,sx,sy,pad));
  const actual=height*registry.scales[registry.aliases[slug]]*(drawHeight/h)*registration*corrections[slug][state];
  assert.ok(Number.isFinite(actual)&&Math.abs(actual/target-1)<=.02,`${slug}/${state}: ${actual/target}`);count++;
 }
 assert.equal(count,26); // Ông Phở paints every pose from one atlas at one scale, so his standing frame speaks for all
 for(const [slug,aliases] of Object.entries({'dinh-loi':{skill1:'idle'},'linh-dong':{skill1:'attack'},'luc-anh':{hit:'hurt',fall:'defeated',basic:'attack'},'thay-mo':{skill1:'basic'}}))
  for(const [alias,key] of Object.entries(aliases))assert.equal(corrections[slug][alias],corrections[slug][key]);
});

test('custom runtime patch is present in final build and keeps body/VFX owners separate',()=>{
 const html=readFileSync('dist/battle.html','utf8');assert.match(html,/CUSTOM_ALPHA_RUNTIME_V1/);
 assert.equal(patchCustomAlphaRuntime(html,corrections),html,'runtime patch idempotence');
 for(const slug of Object.keys(specs))assert.ok(html.includes(`CUSTOM_ALPHA["${slug}"]`)||html.includes(`CUSTOM_ALPHA['${slug}']`),slug);
 assert.match(html,/CUSTOM_ALPHA\["ong-pho"\]\.idle;context\.translate\(0,42\)/);
 assert.match(html,/DINH_LOI_CELL_H=270/);
 assert.match(html,/displayHeight:330/);
 assert.match(html,/LINH_DONG_REGISTRATION=Object.freeze/);
 assert.match(html,/drawThayMoAuthoredCell\(context,image,frame,6,480,440,0,480,440,348,dead\?"fall-die":"run"\)/);
});
