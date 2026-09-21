import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../skill-test.html', import.meta.url), 'utf8');
const copyScript = readFileSync(new URL('../scripts/copy-skill-test.mjs', import.meta.url), 'utf8');
const qa = readFileSync(new URL('../scripts/qa-skill-test-browser.mjs', import.meta.url), 'utf8');

test('skill test exposes one-click controls for all authored hero actions and reset', () => {
  for (const hero of ['luc-anh','dinh-loi','ong-pho']) assert.ok(page.includes(`data-hero-tab="${hero}"`), hero);
  for (const action of ['basic','skill','ultimate']) assert.ok(page.includes(`data-action="${action}"`), action);
  assert.ok(page.includes('id="resetBattle"'));
  assert.ok(page.includes("qaForceLucAnhAction"));
  assert.ok(page.includes("qaForceDinhLoiAction"));
  assert.ok(page.includes("qaForceOngPhoAction"));
});

test('skill test runs the real battle trace contract start impact complete and returns home', () => {
  assert.ok(page.includes("e.type==='action:start'"));
  assert.ok(page.includes("e.type==='marker:impact'"));
  assert.ok(page.includes("e.type==='action:complete'"));
  assert.ok(page.includes('Math.hypot(unit.x-unit.baseX,unit.y-unit.baseY)<=2'));
  assert.ok(page.includes('battle.html?embedded=1&qaPhase01=1'));
});

test('skill test is shipped in dist and browser QA covers desktop mobile reset and every action', () => {
  assert.ok(copyScript.includes("dist', 'skill-test.html"));
  assert.ok(qa.includes("['desktop',1280,800,1]"));
  assert.ok(qa.includes("['mobile',390,844,2]"));
  assert.ok(qa.includes("for (const action of ACTIONS)"));
  assert.ok(qa.includes("await page.click('#resetBattle')"));
  assert.ok(qa.includes("run.httpErrors.length===0"));
  assert.ok(qa.includes("run.networkFailures.length===0"));
});
