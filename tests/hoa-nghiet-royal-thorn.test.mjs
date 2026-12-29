import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
const slug='hoa-nghiet-nu',root='assets/vfx/'+slug+'/';
const h=JSON.parse(readFileSync('assets/characters/'+slug+'/hero.json','utf8')),p=JSON.parse(readFileSync(root+'provenance.json','utf8')),m=JSON.parse(readFileSync('assets/characters/'+slug+'/runtime-meta.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex'),keys=['vfx-bd-cloud','vfx-bd-ground','vfx-bd-sprites','vfx-hn-parasol','vfx-hn-root','vfx-hn-rupture'];
test('exact original hero and provenance except six new art pages',()=>{
 const orig=structuredClone(h),c=orig.battle.actions.ultimate.cinematic;assert.deepEqual(c.backdrop.art,keys);assert.deepEqual(c.strike.slice(1).map(x=>x.clip),keys.slice(3));c.strike=c.strike[0];delete c.backdrop;
 assert.equal(sha(JSON.stringify(orig)),'dc874b24a8ec59f3394946a89b513a91a05c574b9182573a0259576f2d9adf09');
 const old=structuredClone(p);for(const k of keys)delete old.clips[k];assert.equal(sha(JSON.stringify(old)),'d0c999683d47ed96b9a3433a07441800a89b8c74fef362bab68f6ab41c131726');
});
test('art hashes, preflight budget and one canonical source in folded battle',()=>{
 let bytes=0;for(const k of keys){const c=p.clips[k],b=readFileSync(root+c.file);assert.equal(sha(b),c.sha256);assert.equal(c.bytes,b.length);assert.equal(c.atlasWidth,c.cols*c.cellW);assert.equal(c.atlasHeight,c.rows*c.cellH);assert.match(c.file,new RegExp(c.sha256.slice(0,8)+'\\.webp$'));assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20);bytes+=c.atlasWidth*c.atlasHeight*4;}
 const original=['vfx-basic','vfx-ultimate'].map(k=>p.clips[k].atlasWidth*p.clips[k].atlasHeight*4).reduce((a,b)=>a+b,0)+m.clips.ultimate.pages.map(x=>x.atlasWidth*x.atlasHeight*4).reduce((a,b)=>a+b,0);assert.ok(bytes+original<=28*2**20);
 const d=battleDescriptor(loadAuthoredHeroes(process.cwd()).find(x=>x.hero.slug===slug));assert.equal(d.sourceId,'hero_splus_hoa_nghiet_nu');assert.equal(d.id,'hoa_nghiet_nu');const html=readFileSync('battle.html','utf8');assert.ok(html.includes(JSON.stringify(d.battle)));for(const k of keys)assert.ok(html.includes(p.clips[k].file));
});
test('new strikes stay within native action envelope',()=>{const u=h.battle.actions.ultimate,c=u.cinematic;for(const s of c.strike.slice(1)){const cl=p.clips[s.clip],first=u.hits[0]+s.at-(s.impact-s.frames[0])*cl.frameMs,last=u.hits[0]+560+s.at+(s.frames[1]-s.impact+1)*cl.frameMs;assert.ok(first>=u.release-700);assert.ok(Math.max(last,s.until||0)+s.fade<=u.vfxEnd+600);}assert.ok(c.backdrop.to+c.backdrop.out<=u.vfxEnd);});
