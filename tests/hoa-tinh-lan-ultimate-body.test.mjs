import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';import sharp from 'sharp';
// Owner 30/11/2026: Hoả Tinh Lân's ultimate drew ~0.75x of idle ("chiêu cuối bé hơn
// đứng thường"). Root cause: the shipped alpha-bbox manifest (PR #475) measured the
// explosion baked into the clip, not the body — 0.8678 vs the body truth ~1.16, and it
// clobbered the hand-set 1.23 (8690ab4f). scripts/measure-authored-body-scale.py now
// derives factors from BODY pixels (alpha>=128, below-foot fire dropped, narrow top
// rows dropped, VFX-dominated frames excluded) with the policy:
//   idle + fall-die keep the shipped factor (per-hero reference / corpse pose);
//   a clip whose body truth renders it >5% LARGER than shipped is applied
//     (the "VFX in bbox / camera too far" class, 55 clips incl. this ultimate);
//   a would-be shrink is kept and audited (pose suspicion, 4 clips).
// This test locks the committed manifest to that policy and re-measures the reported
// hero fresh from the atlases: ultimate body must match idle ±3% on screen.
const dir='assets/characters/hoa-tinh-lan';
const meta=JSON.parse(readFileSync(join(dir,'runtime-meta.json'),'utf8'));
const manifest=JSON.parse(readFileSync('src/runtime/authored-alpha-scale.json','utf8'));
const audit=JSON.parse(readFileSync('src/runtime/authored-body-scale-audit.json','utf8'));

// JS port of measure_clip() from scripts/measure-authored-body-scale.py.
async function measureClip(clip){
 const frames=[];
 for(const page of clip.pages){
  const {data,info}=await sharp(join(dir,page.file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<page.frames;i++){
   const x0=(i%page.cols)*clip.cellW,y0=Math.floor(i/page.cols)*clip.cellH;
   const foot=Math.round(clip.foot??clip.cellH);
   let minX=clip.cellW,maxX=-1,top=clip.cellH,bottom=-1;
   const runs=[];
   for(let yy=0;yy<clip.cellH;yy++){
    let rMin=clip.cellW,rMax=-1;
    if(yy<foot)for(let xx=0;xx<clip.cellW;xx++){
     if(data[((y0+yy)*info.width+x0+xx)*info.channels+3]>=128){if(xx<rMin)rMin=xx;if(xx>rMax)rMax=xx;if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;if(yy<top)top=yy;if(yy>bottom)bottom=yy;}
    }
    runs.push(rMax>=rMin?rMax-rMin+1:0);
   }
   if(bottom<top)continue;
   while(top<=bottom&&runs[top]<20)top++;
   if(top>bottom)continue;
   frames.push({h:bottom-top+1,w:maxX-minX+1,bottom});
  }
 }
 assert.ok(frames.length>0,'no visible body frames');
 const med=arr=>{const s=[...arr].sort((a,b)=>a-b);return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2;};
 const medW=med(frames.map(f=>f.w));
 const foot=Math.round(clip.foot??clip.cellH);
 const clean=frames.filter(f=>f.w<=1.25*medW&&f.bottom<=foot+6&&f.bottom>=foot-40);
 return {body:clean.length>=0.4*clip.frames?med(clean.map(f=>f.h)):null,clean:clean.length,raw:frames.length};
}

test('Hoả Tinh Lân ultimate body matches idle on screen within 3%',async()=>{
 const idle=await measureClip(meta.clips.idle),ulti=await measureClip(meta.clips.ultimate);
 assert.ok(idle.body,'idle body measurable');assert.ok(ulti.body,'ultimate body measurable');
 const f=manifest['hoa-tinh-lan'];
 const ratio=ulti.body*f.ultimate/(idle.body*f.idle);
 assert.ok(Math.abs(ratio-1)<=0.03,`ultimate body on screen ${ulti.body}x${f.ultimate} vs idle ${idle.body} (ratio ${ratio.toFixed(4)})`);
 // regression guard: the shipped 0.8678 failed this check (on-screen ~0.75x idle).
 assert.ok(Math.abs(ulti.body*0.8678/idle.body-1)>0.03,'the bug must fail the check without its correction');
});

test('manifest factors match the committed body-scale policy audit',()=>{
 const clips=audit.clips;
 assert.equal(Object.keys(clips).length,330,'every clip of every hero is audited');
 for(const [key,row] of Object.entries(clips)){
  const [slug,state]=key.split(':');
  assert.equal(manifest[slug][state],row.factor,`${key} matches policy factor`);
  if(row.decision==='kept')assert.equal(row.factor,row.shipped,`${key} kept its shipped factor`);
  else if(row.decision==='applied'){
   assert.ok(row.factor/row.shipped-1>0.05,`${key} applied only on a >5% grow (${(row.factor/row.shipped-1).toFixed(4)})`);
   assert.ok(row.factor>row.shipped,`${key} grew`);
  } else assert.fail(`${key} needs a decision`);
 }
 // The reported hero: ultimate applied; idle/run/hit/fall-die untouched.
 assert.equal(audit.clips['hoa-tinh-lan:ultimate'].decision,'applied');
 assert.equal(manifest['hoa-tinh-lan'].hit,audit.clips['hoa-tinh-lan:hit'].shipped);
 assert.equal(manifest['hoa-tinh-lan'].idle,audit.clips['hoa-tinh-lan:idle'].shipped);
 assert.equal(audit.clips['hoa-tinh-lan:fall-die'].decision,'kept');
});
