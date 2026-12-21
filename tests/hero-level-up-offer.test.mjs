import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const host=read('index.html');

function offer(level, gold, requested){
  const ctx=vm.createContext({P:{gold},heroLevel:()=>level});
  const source=host.match(/const HERO_LEVEL_CAP[\s\S]*?function heroLevelUpOffer\([^)]*\)\s*\{[\s\S]*?\n\}/)?.[0];
  assert.ok(source,'host publishes the offer from the live level-up cost');
  vm.runInContext(source,ctx);
  return JSON.parse(JSON.stringify(ctx.heroLevelUpOffer('be_an',requested)));
}

test('upgrade quote uses the total gold for all affordable levels',()=>{
  assert.deepEqual(offer(1,500,5),{count:3,total:360,nextCost:60,cap:false});
  assert.deepEqual(offer(1,900,5),{count:5,total:900,nextCost:60,cap:false});
  assert.deepEqual(offer(2,1000,1),{count:1,total:120,nextCost:120,cap:false});
});

test('upgrade quote respects insufficient gold and max level',()=>{
  assert.deepEqual(offer(1,59,5),{count:0,total:0,nextCost:60,cap:false});
  assert.deepEqual(offer(29,2000,5),{count:1,total:1740,nextCost:1740,cap:false});
  assert.deepEqual(offer(30,99999,5),{count:0,total:0,nextCost:0,cap:true});
});

test('both hero panels use the host quote, Vàng and the existing transaction button',()=>{
  for(const f of ['src/ui/hero-detail-tabs.js','src/ui/folded/hero-detail-tabs-body.html']){
    const s=read(f);
    assert.match(s,/heroLevelUpOffer\(id, count\)/);
    assert.match(s,/fmtGold\(offer\.total\)/);
    assert.match(s,/\+ ' Vàng'/);
    assert.match(s,/source\.click\(\)/,'keep original mutation owner');
    assert.doesNotMatch(s,/bạc\/cấp/);
  }
});
