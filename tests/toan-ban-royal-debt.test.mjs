import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const slug='toan-ban-thuong-nhan',hero=JSON.parse(readFileSync('assets/characters/'+slug+'/hero.json')),pack=JSON.parse(readFileSync('assets/vfx/'+slug+'/provenance.json')),body=JSON.parse(readFileSync('assets/characters/'+slug+'/runtime-meta.json'));
const f=(x)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const C=hero.battle.actions.ultimate.cinematic,keys=['vfx-tb-royal-board','vfx-tb-royal-coin','vfx-tb-royal-burst','vfx-bd-cloud','vfx-bd-ground','vfx-bd-sprites'];
const source=pack.source.royalDebtV3;
test('old canonical hero, kit, hit clocks, stage rain, old sigil+tornado strikes, linger and SFX retain exact baseline fingerprint',()=>{
 const ref=structuredClone(hero),c=ref.battle.actions.ultimate.cinematic;
 assert.equal(ref.sourceId,'hero_splus_toan_ban_thuong_nhan');assert.equal(c.strike.length,5);
 assert.deepEqual(c.strike.slice(2).map(k=>k.clip),keys.slice(0,3));
 c.strike=c.strike.slice(0,2);delete c.backdrop;
 assert.equal(f(ref),'111e0bb57cf5f8293eaa5dee6cf3c3ef4bb36e5ed47f686757a00df40819376c');
 const p=structuredClone(pack);for(const k of keys)delete p.clips[k];delete p.source.royalDebtV3;
 assert.equal(f(p),'d12b75d6bc730655726ab8c87b2c52e1e2a203b4fe8b8bb05f9196bcc7289cad');
});
test('the three new strike layers are per material and land on real stage contact; the old ones still draw',()=>{
 const [board,coin,burst]=C.strike.slice(2);
 assert.equal(board.layer,'under');assert.equal(board.pieces,'one');assert.ok(board.at<0&&board.until>hero.battle.actions.ultimate.hits[0]);
 assert.equal(coin.entry,'fall');assert.equal(coin.at,0);assert.ok(coin.entryMs>0&&coin.from>1);
 assert.equal(burst.entry,'none');assert.equal(burst.at,0);
 assert.deepEqual(C.backdrop.art,keys);assert.equal(C.backdrop.theme,'rockfall');assert.ok(C.backdrop.from<C.backdrop.full&&C.backdrop.full<hero.battle.actions.ultimate.hits[0]);
 for(const b of C.strike.slice(2)){const p=pack.clips[b.clip];assert.ok(b.frames[1]<p.frames&&b.impact>=b.frames[0]&&b.impact<=b.frames[1]);assert.match(b.source,/Owner 29\/12\/2026/);}
 assert.equal(hero.battle.actions.ultimate.area.vfx,'vfx-ultimate');
});
test('all packed atlas bytes and original generated material source are fingerprinted; current cast stays within 28MiB',()=>{
 let bytes=0;
 for(const k of keys){const p=pack.clips[k],raw=readFileSync('assets/vfx/'+slug+'/'+p.file);assert.equal(raw.length,p.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),p.sha256);assert.ok(p.file.endsWith('-'+p.sha256.slice(0,8)+'.webp'));assert.equal(p.atlasWidth,p.cols*p.cellW);assert.equal(p.atlasHeight,p.rows*p.cellH);assert.ok(p.frames<=p.cols*p.rows);assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20);bytes+=p.atlasWidth*p.atlasHeight*4;}
 assert.equal(createHash('sha256').update(readFileSync(source.asset)).digest('hex'),source.sha256);
 const old=['vfx-basic','vfx-ultimate'].map(k=>pack.clips[k]).reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 const actor=body.clips.ultimate.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 assert.ok(bytes<4*2**20&&bytes+old+actor<=28*2**20,bytes+old+actor);
});
test('the canonical compiled battle descriptor has the same contact timing and one registration for either faction',()=>{
 const b=readFileSync('battle.html','utf8');assert.ok(b.includes(pack.clips[keys[0]].file));assert.ok(b.includes(pack.clips[keys[2]].file));assert.equal(hero.battle.actions.ultimate.hits[0],2520);assert.equal(hero.battle.actions.ultimate.release,2120);assert.equal(hero.battle.actions.ultimate.sfx.length,3);
});
