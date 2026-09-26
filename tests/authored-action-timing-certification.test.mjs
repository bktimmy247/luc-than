import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINH_DONG_TIMELINE } from '../src/combat-domain/linh-dong-presentation.mjs';
import { BACH_DIEN_TIMELINE } from '../src/combat-domain/bach-dien-presentation.mjs';
import { certifyAuthoredActionTiming } from '../src/combat-domain/authored-action-timing-certification.mjs';

const read = rel => fs.readFileSync(new URL('../'+rel, import.meta.url), 'utf8');
const linhPatch = read('scripts/linh-dong-timing-main-v1.mjs');
const bachPatch = read('scripts/bach-dien-canvas-runtime-v1.mjs');
const bachImpact = read('src/combat-domain/bach-dien-impact-owner.mjs');

test('Linh Đồng and Bạch Diện canonical timelines keep release < impact < recovery', () => {
  for (const [hero,timelines] of [['linh-dong',LINH_DONG_TIMELINE],['bach-dien',BACH_DIEN_TIMELINE]]) {
    for (const action of ['atk','ultimate']) {
      const t=timelines[action];
      assert.ok(t.releaseMs < t.impactMs, hero+' '+action+' release before impact');
      assert.ok(t.impactMs < t.recoveryEndMs, hero+' '+action+' impact before recovery');
      assert.equal(t.recoveryEndMs,t.character.durationMs,hero+' '+action+' character owns recovery end');
      assert.ok(t.combinedVfx?.file,hero+' '+action+' combined VFX required');
      assert.ok(t.sfx,hero+' '+action+' SFX required');
    }
  }
});

test('timing certifier accepts bounded real-world jitter and reports measured deltas', () => {
  const timeline=LINH_DONG_TIMELINE.atk;
  const trace=[
    {type:'action:start',at:1000},
    {type:'marker:release',at:1178,channels:['combinedVfx','sfx']},
    {type:'marker:impact',at:1535,channels:['damage','status'],duplicateCount:0},
    {type:'action:complete',at:1764}
  ];
  const result=certifyAuthoredActionTiming({trace,timeline});
  assert.equal(result.ok,true,result.errors.join('; '));
  assert.deepEqual(result.expected,{releaseMs:160,impactMs:500,completeMs:720});
  assert.deepEqual(result.actual,{releaseMs:178,impactMs:535,completeMs:764});
});

test('timing certifier rejects missing, duplicate, early and out-of-order markers', () => {
  const timeline=BACH_DIEN_TIMELINE.atk;
  const result=certifyAuthoredActionTiming({
    trace:[
      {type:'action:start',at:1000},
      {type:'marker:release',at:1010,channels:['combinedVfx']},
      {type:'marker:release',at:1020,channels:['combinedVfx','sfx']},
      {type:'marker:impact',at:1015,channels:['damage'],duplicateCount:1},
      {type:'action:complete',at:1200}
    ],
    timeline
  });
  assert.equal(result.ok,false);
  assert.ok(result.errors.some(error=>error.startsWith('marker:release:count=')));
  assert.ok(result.errors.some(error=>error.startsWith('impact:duplicates=')));
  assert.ok(result.errors.includes('marker-order-invalid'));
  assert.ok(result.errors.some(error=>error.startsWith('releaseMs:early=')));
});

test('authored release trace is emitted at the real release boundary, not delayed until impact', () => {
  assert.match(linhPatch,/if\(emitLinhDongRelease\(linhAction\)\) phase1Trace\?\.marker\('release'.*channels:\['combinedVfx','sfx'\]/);
  assert.match(bachPatch,/if\(emitBachDienRelease\(bachAction\)\) phase1Trace\?\.marker\(\\'release\\'.*channels:\[\\'combinedVfx\\',\\'sfx\\'\]/);
  assert.match(linhPatch,/if\(!usesLinhDong\) phase1Trace\?\.marker\('release'/);
  assert.match(bachPatch,/if\(!usesLinhDong&&!usesBachDien\) phase1Trace\?\.marker\('release'/);
});

test('VFX and SFX share the same authored release clock and impact resolution is deduped', () => {
  assert.match(linhPatch,/info\.clock\.advance\(LINH_DONG_TIMELINE\[info\.action\]\.releaseMs\);startLinhDongFx\([^\n]+\);playLinhDongSfx\(info\.action,info\);return true;/);
  assert.match(bachPatch,/info\.clock\.advance\(BACH_DIEN_TIMELINE\[info\.action\]\.releaseMs\);startBachDienFx\([^\n]+\);playBachDienSfx\(info\.action,info\);return true;/);
  assert.match(linhPatch,/const resolveAtImpact=!linhImpact\|\|!linhImpact\.impactResolved/);
  assert.match(bachImpact,/const spriteImpact=linhImpact\|\|bachImpact/);
  assert.match(bachImpact,/const resolveAtImpact=!spriteImpact\|\|!spriteImpact\.impactResolved/);
});


test('Bạch Diện timeline controller never moves elapsed time backwards', async () => {
  const { createBachDienTimelineController } = await import('../src/combat-domain/bach-dien-presentation.mjs');
  const seen=[];
  const clock=createBachDienTimelineController('atk',{onMarker:marker=>seen.push(marker.type)});
  clock.advance(0);
  clock.advance(500);
  clock.advance(200);
  assert.equal(clock.elapsedMs(),500);
  clock.advance(680);
  assert.equal(clock.elapsedMs(),680);
  assert.deepEqual(seen,['release','impact','recovery:end']);
});
