import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const page = readFileSync(new URL('../skill-test.html', import.meta.url), 'utf8');
const qa = readFileSync(new URL('../scripts/qa-skill-test-browser.mjs', import.meta.url), 'utf8');
const build = readFileSync(new URL('../scripts/build-static.mjs', import.meta.url), 'utf8');
const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

test('direct skill test and timing certifier are part of the distributable build', () => {
  assert.ok(build.includes("'skill-test.html'"));
  assert.ok(build.includes("'src/combat-domain/authored-action-timing-certification.mjs'"));
  assert.ok(page.includes('id="battleFrame"'));
  assert.ok(page.includes('window.__SKILL_TEST_QA__'));
  assert.ok(page.includes("import('./src/combat-domain/authored-action-timing-certification.mjs')"));
});

test('direct skill test exposes legacy authored heroes plus Linh Đồng and Bạch Diện canonical actions', () => {
  for (const hero of ['luc-anh','dinh-loi','ong-pho','linh-dong','bach-dien']) assert.ok(page.includes(`data-hero-tab="${hero}"`), hero);
  for (const action of ['basic','skill','ultimate']) assert.ok(page.includes(`data-action="${action}"`), action);
  assert.ok(page.includes('id="resetBattle"'));
  for (const hook of ['qaForceLucAnhAction','qaForceDinhLoiAction','qaForceOngPhoAction']) assert.ok(page.includes(hook), hook);
  for (const owner of ['__HV_LINH_DONG_QA','__HV_BACH_DIEN_QA']) assert.ok(page.includes(owner), owner);
  assert.match(page, /'linh-dong': \{[^\n]*actions:\['basic','ultimate'\]/);
  assert.match(page, /'bach-dien': \{[^\n]*actions:\['basic','ultimate'\]/);
  assert.ok(page.includes("button.disabled = value || !qa.ready || !supported.has(button.dataset.action)"));
});

test('direct skill test reports trace progression, timing certification and return home', () => {
  assert.ok(page.includes("e.type==='action:start'"));
  assert.ok(page.includes("e.type==='marker:impact'"));
  assert.ok(page.includes("e.type==='action:complete'"));
  assert.ok(page.includes('certifyAuthoredActionTiming({trace:row.trace,timeline})'));
  assert.ok(page.includes("timing certification failed"));
  assert.ok(page.includes('Math.hypot(unit.x-unit.baseX,unit.y-unit.baseY)<=2'));
});

test('browser QA clicks 13 canonical action controls on desktop and mobile', () => {
  assert.ok(qa.includes("['luc-anh','Lục Ảnh','qa-luc-anh',['basic','skill','ultimate']]"));
  assert.ok(qa.includes("['dinh-loi','Đình Lôi','qa-dinh-loi',['basic','skill','ultimate']]"));
  assert.ok(qa.includes("['ong-pho','Ông Phở','ong-pho-gif-test',['basic','skill','ultimate']]"));
  assert.ok(qa.includes("['linh-dong','Linh Đồng','qa-linh-dong',['basic','ultimate']]"));
  assert.ok(qa.includes("['bach-dien','Bạch Diện','qa-bach-dien',['basic','ultimate']]"));
  assert.ok(qa.includes("for (const action of actions)"));
  assert.ok(qa.includes("row.certification=row.result.lastRun.certification||null"));
  assert.ok(qa.includes("row.certification?.ok===true"));
  assert.ok(qa.includes("['desktop',1280,800,1]"));
  assert.ok(qa.includes("['mobile',390,844,2]"));
  assert.ok(qa.includes("await page.click('#resetBattle')"));
  assert.ok(qa.includes("run.exceptions.length===0"));
  assert.ok(qa.includes("run.criticalHttpErrors.length===0"));
  assert.ok(qa.includes("run.criticalNetworkFailures.length===0"));
  assert.ok(qa.includes("favicon"));
  assert.ok(qa.includes("item.canceled===true && item.type==='Media'"));
});

test('CI runs and uploads direct skill-test evidence', () => {
  assert.ok(ci.includes('Direct skill test browser QA'));
  assert.ok(ci.includes('node scripts/qa-skill-test-browser.mjs'));
  assert.ok(ci.includes('name: skill-test-evidence'));
  assert.ok(ci.includes('path: evidence/skill-test/'));
});

test('direct skill-test browser QA script parses in Node before browser execution', () => {
  const script = fileURLToPath(new URL('../scripts/qa-skill-test-browser.mjs', import.meta.url));
  const checked = spawnSync(process.execPath, ['--check', script], { encoding:'utf8' });
  assert.equal(checked.status, 0, checked.stderr || checked.stdout);
});
