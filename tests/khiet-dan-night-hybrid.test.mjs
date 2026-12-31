import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const root='assets/vfx/khiet-dan/';
const pack=JSON.parse(readFileSync(root+'provenance.json','utf8')).clips;
const hero=JSON.parse(readFileSync('assets/characters/khiet-dan/hero.json','utf8'));
const h=b=>createHash('sha256').update(b).digest('hex');
const shapes={
 meteor:[2,2,4,216,432,'vfx-bd-night-meteor-292ade44.webp','vfx-ultimate-d72855eb.webp'],
 pool:[4,2,8,300,160,'vfx-bd-night-pool-0e3eaf69.webp','vfx-basic-fe105381.webp'],
 blast:[4,2,8,300,248,'vfx-bd-night-blast-29244746.webp','vfx-ultimate-impact-96da3d8c.webp']
};
const v3Fixed={
 'vfx-bd-night-sky':'056f8fa81854b23d970886697632e85f7ea69ca0d5256bb81dfffb1980afd504',
 'vfx-bd-night-cloud':'2313d33db3172be9d5af0ca040bb6826b8f0821add4c91d08985f7820c51bed4',
 'vfx-bd-night-shards':'c6635c922e341d2aa2de6c0dec994a15411033618de0bb019a52be8092a10e58',
};
test('hybrid only substitutes three same-footprint night-scene pages; both original/V3 source artwork remains intact',()=>{
 for(const [suffix,[cols,rows,frames,cellW,cellH,base,legacy]] of Object.entries(shapes)){
  const key='vfx-bd-night-'+suffix,c=pack[key];
  assert.deepEqual([c.cols,c.rows,c.frames,c.cellW,c.cellH],[cols,rows,frames,cellW,cellH]);
  assert.equal(c.atlasWidth,cols*cellW);assert.equal(c.atlasHeight,rows*cellH);
  assert.notEqual(c.file,base);assert.notEqual(c.file,legacy);
  assert.deepEqual(c.hybridSources.map(x=>x.file),[base,legacy]);
  for(const {file,sha256} of c.hybridSources){assert.equal(h(readFileSync(root+file)),sha256);assert.ok(file.includes(sha256.slice(0,8)));}
  assert.equal(h(readFileSync(root+c.file)),c.sha256);
 }
 for(const [k,digest] of Object.entries(v3Fixed)){
  assert.equal(pack[k].sha256,digest);assert.equal(h(readFileSync(root+pack[k].file)),digest);
 }
});
test('trial uses the same one shared six-beat presentation; generated fold points to hybrid material, fallback and timing remain unchanged',()=>{
 const u=hero.battle.actions.ultimate,b=u.cinematic.backdrop;
 assert.equal(b.theme,'night-meteor');assert.equal(b.art.length,6);assert.equal(u.area.rain.count,42);
 assert.deepEqual(u.hits,[3100,3600,4050,4500,4950,5400]);
 assert.equal(u.release,2700);assert.equal(u.recovery,6000);
 // Exact union of the approved night-scene renderer and #754 canonical preflight;
 // both disjoint patch sets have been checked unchanged in the three-way sync.
 assert.equal(h(readFileSync('src/runtime/authored-hero.js')),'c08d1d62202f129a887db8c8ee1a8fa36dc76f53d08fa766d2fdc327a28b4762');
 const folded=readFileSync('battle.html','utf8');
 for(const suffix of Object.keys(shapes))assert.ok(folded.includes(pack['vfx-bd-night-'+suffix].file));
 assert.ok(folded.includes(pack['vfx-ultimate'].file)&&folded.includes(pack['vfx-ultimate-impact'].file));
});

test('staff blue variant preserves every non-meteor #758 page and only recolours the #761 immutable comet',()=>{
 const c=pack['vfx-bd-night-meteor'];
 assert.deepEqual(c.snowSource,{file:'vfx-bd-night-meteor-20c4b9ee.webp',sha256:'20c4b9eebd181124d68713cf716236fba196ec6ca80f4afd30edded0bfd23893'});
 assert.equal(h(readFileSync(root+c.snowSource.file)),c.snowSource.sha256);
 assert.notEqual(c.file,c.snowSource.file);
 assert.equal(c.staffSource.file,'vfx-bd-night-meteor-11d1fc31.webp');
 assert.equal(h(readFileSync(root+c.staffSource.file)),c.staffSource.sha256);
 assert.deepEqual(c.staffSource.rgb,[[28,73,146],[54,110,180],[86,145,205],[140,184,233],[175,214,254]]);
 assert.deepEqual(c.staffSource.roi,[169,60,194,80]);
 assert.equal(c.staffSource.pixels,247);
 assert.equal(c.staffSource.paletteSha256,'abd64cc3867377cc0feb60203a5362ca8e044a503f7576023bb7835345363bb9');
 assert.equal(pack['vfx-bd-night-pool'].sha256,'972bd502920fcb9ead214e45b0e5baba96c6c4246bf0ed51eb63dda772f4400b');
 assert.equal(pack['vfx-bd-night-blast'].sha256,'5958a133754b5492ea1a044e2ea467fad024338949720294f9fcd62a2f79b52e');
 assert.equal(h(readFileSync(root+pack['vfx-bd-night-pool'].file)),pack['vfx-bd-night-pool'].sha256);
 assert.equal(h(readFileSync(root+pack['vfx-bd-night-blast'].file)),pack['vfx-bd-night-blast'].sha256);
});
