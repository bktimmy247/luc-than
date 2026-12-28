import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const h=JSON.parse(readFileSync('assets/characters/xich-nhat-dao-dong/hero.json'));
const m=JSON.parse(readFileSync('assets/vfx/xich-nhat-dao-dong/provenance.json'));
const digest=b=>createHash('sha256').update(b).digest('hex');
test('Xích Nhật original approved kit, timing, poses, props and SFX byte contract after removing only additive V8 props',()=>{
 const b=JSON.parse(JSON.stringify(h)),s=b.battle.actions.ultimate;
 const fresh=s.acting.props.filter(x=>x.vfx.startsWith('vfx-ult-v8-'));
 assert.equal(fresh.length,7);
 s.acting.props=s.acting.props.filter(x=>!x.vfx.startsWith('vfx-ult-v8-'));
 assert.equal(digest(JSON.stringify(b)),'12b8349cb5358d34956571c3c8468e4b15ea62ad24b3b75331a7cbf29d236b73');
 assert.deepEqual(s.hits,[2080]);assert.equal(s.release,300);assert.equal(s.recovery,3500);
 const pressure=fresh.find(p=>p.vfx==='vfx-ult-v8-pressure');
 assert.equal(pressure.keys[0].at,s.hits[0]);assert.equal(pressure.keys.at(-1).a,0);
 assert.ok(fresh.every(p=>p.keys.at(-1).a===0&&p.until<=s.vfxEnd));
});
test('Three new textures retain hashes, zero-border alpha, saturated palette and per-cast memory budget',async()=>{
 let vfx=0,fresh=0;
 for(const [k,c] of Object.entries(m.clips).filter(([k])=>k.startsWith('vfx-ult-'))){
  vfx+=c.atlasWidth*c.atlasHeight*4;
  if(!k.startsWith('vfx-ult-v8-'))continue;
  const b=readFileSync('assets/vfx/xich-nhat-dao-dong/'+c.file);assert.equal(digest(b),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));
  const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[c.atlasWidth,c.atlasHeight]);
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const i=(y*info.width+x)*4;
   if(x%c.cellW===0||y%c.cellH===0||x%c.cellW===c.cellW-1||y%c.cellH===c.cellH-1)assert.equal(data[i+3],0,k+' transparent boundary');
   if(data[i+3]>=128)assert.ok(Math.min(data[i],data[i+1],data[i+2])<=200,k+' no white');
  }
  fresh+=c.atlasWidth*c.atlasHeight*4;
 }
 const body=JSON.parse(readFileSync('assets/characters/xich-nhat-dao-dong/runtime-meta.json')).clips.ultimate;
 const total=vfx+body.pages.reduce((n,p)=>n+p.cols*p.rows*body.cellW*body.cellH*4,0);
 assert.ok(fresh<4*2**20);assert.ok(total<=28*2**20);
 console.log('New MiB',fresh/2**20,'total cast MiB',total/2**20);
});
