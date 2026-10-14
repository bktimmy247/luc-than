import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {patchKyVanHost} from '../scripts/ky-van-runtime-v1.mjs';
import {patchTieuPhongHost} from '../scripts/tieu-phong-runtime-v1.mjs';
import {patchOfficialHeroRegistry} from '../scripts/official-hero-registry-v1.mjs';
import {extractCatalogFromRuntimeSource,readOfficialRosterIds} from '../src/domain/catalog/extract-catalog.mjs';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const host=()=>patchTieuPhongHost(patchKyVanHost(source));
function owners(html) {
  const shared=html.match(/const OFFICIAL_HERO_IDS=[^;]+;/)?.[0]||'';
  const official=html.match(/const OFFICIAL_ROSTER_12_IDS=[^;]+;/)[0];
  const migration=html.match(/const officialRoster12=[^;]+;/)[0];
  const unlock=html.match(/(\[[^\]\n]+\]|OFFICIAL_HERO_IDS)\.forEach\(id=>\{ if\(heroes\[id\]\) heroes\[id\]\.owned=true; \}\);/)[1];
  return vm.runInNewContext(shared+official+migration+';({official:OFFICIAL_ROSTER_12_IDS,migration:officialRoster12,unlock:'+unlock+'})');
}
test('roster, fresh-profile unlock and save migration share one frozen collection',()=>{
  const o=owners(patchOfficialHeroRegistry(host()));
  assert.equal(o.official,o.migration);assert.equal(o.official,o.unlock);
  assert.equal(o.official.length,16);assert.equal(Object.isFrozen(o.official),true);
  assert.deepEqual(Array.from(o.official.slice(-2)),['ky_van','tieu_phong']);
});
test('catalog extraction preserves IDs and all hero data after centralization',()=>{
  const before=extractCatalogFromRuntimeSource(host());
  const after=extractCatalogFromRuntimeSource(patchOfficialHeroRegistry(host()));
  assert.deepEqual(after.heroes,before.heroes);
  assert.equal(after.playableIds.length,16);
});
test('registration refuses an official hero without authored data or identity',()=>{
  const missingData=host().replace(' tieu_phong:{he:', ' unavailable_hero:{he:');
  assert.throws(()=>patchOfficialHeroRegistry(missingData),/tieu_phong/);
  const missingIdentity=host().replace('tieu_phong:{slug:', 'unavailable_hero:{slug:');
  assert.throws(()=>patchOfficialHeroRegistry(missingIdentity),/tieu_phong/);
});
test('registration fails loudly on a divergent ownership list',()=>{
  const divergent=host().replace('"ong_hang_pho","thay_mo"','"unknown_hero","thay_mo"');
  assert.throws(()=>patchOfficialHeroRegistry(divergent),/roster|Roster/);
});
test('registration is idempotent and keeps checking already generated catalogs',()=>{
  const patched=patchOfficialHeroRegistry(host());
  assert.equal(patchOfficialHeroRegistry(patched),patched);
  assert.throws(()=>patchOfficialHeroRegistry(patched.replace(' ky_van:{he:',' missing_hero:{he:')),/ky_van/);
});
test('Tiêu Phong host data no longer depends on Kỳ Vân extending a roster literal first',()=>{
  const patched=patchTieuPhongHost(source);
  assert.match(patched,/tieu_phong:\{he:/);
  assert.equal(owners(patched).official.length,14,'only the shared final owner publishes the roster');
});
test('shared audit reader resolves old literal and new canonical roster bindings',()=>{
  assert.equal(readOfficialRosterIds(source).length,14);
  assert.equal(readOfficialRosterIds(patchOfficialHeroRegistry(host())).length,16);
  assert.throws(()=>readOfficialRosterIds('const OFFICIAL_ROSTER_12_IDS=OFFICIAL_HERO_IDS;'),/OFFICIAL_HERO_IDS/);
});
