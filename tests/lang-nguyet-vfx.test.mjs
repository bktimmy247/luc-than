import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
const base='25a143d51c3a3655dc01a8f9338b3d7634fffc70',slug='lang-nguyet',hp='assets/characters/'+slug+'/hero.json',vp='assets/vfx/'+slug+'/provenance.json';
const json=p=>JSON.parse(readFileSync(p,'utf8')),h=json(hp),u=h.battle.actions.ultimate,v=json(vp),body=json('assets/characters/'+slug+'/runtime-meta.json').clips.ultimate;
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const old=p=>{try{return JSON.parse(execFileSync('git',['show',base+':'+p],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));}catch{return null;}};
test('V8 stays a one-hit visual rework: same release, damage/status, recovery and native clock',()=>{
 assert.equal(h.kit.ultimate.fx.power,2.1);
 assert.deepEqual({release:u.release,hits:u.hits,recovery:u.recovery,vfxEnd:u.vfxEnd},{release:4110,hits:[4510],recovery:6000,vfxEnd:6000});
 assert.equal(json('src/runtime/vfx-timing.json').heroes[slug].ultimate,2200);
 assert.deepEqual(u.cinematic.slowmo,{at:4510,ms:6,factor:.06});
 assert.equal(u.cinematic.impact.flash,0);assert.equal(u.cinematic.feel.victim.flash,0);
 const previous=old(hp);
 if(previous){assert.deepEqual(h.host,previous.host);assert.deepEqual(h.kit,previous.kit);assert.deepEqual(h.battle.actions.basic,previous.battle.actions.basic);assert.deepEqual(h.battle.tempo,previous.battle.tempo);assert.deepEqual(h.battle.reactions,previous.battle.reactions);assert.deepEqual(h.art,previous.art);}
 assert.equal(u.acting.painter,'lang-nguyet-v8');
 assert.equal(u.acting.frames.at(-1)[1],body.frames-1);
 for(const p of ['vfx-basic','vfx-ultimate']){const prev=old(vp);if(prev)assert.deepEqual(v.clips[p],prev.clips[p]);}
});
test('three independent 8-phase volumetric cores and all scene pages have proven RGBA/size/hash',async()=>{
 let sum=0,peak=0;
 for(const k of u.acting.sprites){const c=v.clips[k];assert.ok(c,k);
  for(const p of c.pages){const file='assets/vfx/'+slug+'/'+p.file;assert.equal(sha(file),p.sha256,k+' hash');
   const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(info.width,p.cols*c.cellW);assert.equal(info.height,p.rows*c.cellH);
   const b=info.width*info.height*4/2**20;sum+=b;peak=Math.max(peak,b);assert.ok(b<=12,k+' page cap');
   let opaque=0,white=0,edge=0;
   for(let n=0;n<p.frames;n++)for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
    const a=((Math.floor(n/p.cols)*c.cellH+y)*info.width+n%p.cols*c.cellW+x)*4;
    if(data[a+3]>=16){opaque++;if(Math.min(data[a],data[a+1],data[a+2])>235)white++;if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)edge++;}
   }
   assert.ok(opaque>0,k+' visible art');assert.equal(white,0,k+' no white');assert.equal(edge,0,k+' feathered perimeter');
  }
 }
 for(let i=0;i<3;i++){const rear=v.clips['vfx-ult-v8-rear'+i],front=v.clips['vfx-ult-v8-front'+i];assert.equal(rear.frames,8);assert.equal(front.frames,8);assert.notEqual(rear.pages[0].sha256,front.pages[0].sha256);}
 const bodyMiB=body.pages.reduce((s,p)=>s+p.atlasWidth*p.atlasHeight*4/2**20,0);assert.ok(sum+bodyMiB<=28,'native cast cache budget');
 console.log('V8 decoded art',sum.toFixed(3),'MiB; cast with body',(sum+bodyMiB).toFixed(3),'MiB; largest page',peak.toFixed(3),'MiB');
});
test('approved V8 earth-impact sound adds one synchronized hit layer; native three original files remain unchanged',()=>{
 assert.deepEqual(u.sfx.slice(0,3),[{cue:'lang-nguyet-ultimate',at:'release',lead:0},{cue:'lang-nguyet-ultimate-vfx',at:'release',lead:0},{cue:'lang-nguyet-ultimate-hit',at:'hit'}]);
 assert.deepEqual(u.sfx.slice(3),[{cue:'lang-nguyet-ultimate-v8-earth',at:'hit'}]);
 for(const o of u.sfx){const p=v.sfx[o.cue];assert.equal(h.sfx[o.cue],p.file);assert.equal(sha('assets/audio/sfx/'+p.file),p.sha256);}
 const previous=old(vp);if(previous)for(const o of u.sfx.slice(0,3))assert.deepEqual(v.sfx[o.cue],previous.sfx[o.cue]);
});
