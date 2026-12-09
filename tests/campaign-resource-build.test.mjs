import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('static pipeline installs campaign repair before final payload sync',()=>{
  const build=readFileSync(new URL('../scripts/build-static.mjs',import.meta.url),'utf8');
  // S6-P4 fold: the lifecycle owner no longer runs as a separate build step. Its patch is
  // pre-applied to the afk-chest body fragment, which installs at the same chain slot.
  const fold=build.indexOf('campaign-resource-lifecycle-v1 folded');
  const fragmentInstall=build.indexOf("fragment: 'afk-chest-runtime-v1-body.html'");
  const fragment=readFileSync(new URL('../src/ui/folded/afk-chest-runtime-v1-body.html',import.meta.url),'utf8');
  assert.equal(fragment.split('/* HV_CAMPAIGN_RESOURCE_LIFECYCLE_V1 */').length,2);
  // S6-P3 fold: result-character-motion build call retired; its fold comment sits at the same slot.
  assert.ok(fold>build.indexOf('result-character-motion-v1.mjs folded'));
  assert.ok(fragmentInstall>0&&fragmentInstall<build.indexOf('let embeddedIndex = readFileSync'));
  assert.doesNotMatch(build,/installCampaignResourceLifecycle\(root\)/);
});

test('final built campaign contains repair and parses',()=>{
  const index=readFileSync('dist/index.html','utf8');
  const script=index.match(/<script id="hv-afk-chest-runtime-v1">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script,'campaign runtime exists');
  assert.equal(script.split('/* HV_CAMPAIGN_RESOURCE_LIFECYCLE_V1 */').length,2);
  assert.match(script,/sceneImageOwner\.beginFrame\(\)/);
  assert.match(script,/sceneImageOwner\.endFrame\(\)/);
  assert.match(script,/const finishLoading = entry/);
  assert.doesNotMatch(script,/imageForScene\(farmAttackSpecs\[actor\.id\]\.src\);/);
  new vm.Script(script,{filename:'dist/index.html:campaign'});
});
