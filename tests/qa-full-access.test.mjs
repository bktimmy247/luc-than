import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const battle = readFileSync(new URL('../dist/battle.html', import.meta.url), 'utf8');

test('QA full access bypasses campaign progression gates without changing the normal-route gate owner', () => {
  assert.match(index, /const baseCampaignGate=typeof hvCampaignGate==='function'\?hvCampaignGate:null/);
  assert.match(index, /hvCampaignGate=function qaCampaignGate/);
  assert.match(index, /if\(!active\|\|!baseCampaignGate\)return baseCampaignGate\?baseCampaignGate\.apply\(this,arguments\):\{ok:false,code:'QA_GATE_UNAVAILABLE'/);
  assert.match(index, /return \{\.\.\.base,ok:true,code:'OPEN',qaBypass:true\}/);
  assert.match(index, /sandbox không lưu/);
});

test('QA token survives top-level battle return for repeat iPhone testing', () => {
  assert.match(battle, /const qaReturnToken=new URLSearchParams\(location\.search\)\.get\("qa"\)\|\|""/);
  assert.match(battle, /qaReturnToken==="unlock-all"\?["']&qa=unlock-all["']/);
  assert.match(battle, /index\.html\?hvBattleReturn=1/);
});

test('QA full access is present but opt-in', () => {
  assert.match(index, /id="hv-qa-full-access-v1"/);
  assert.match(index, /qa=unlock-all/);
  assert.match(index, /qaSafePersist/);
  assert.match(index, /data-testid="qa-full-access-panel"/);
  assert.match(index, /profile\.unlockedChapters=allChapters\.slice\(\)/);
  assert.match(index, /profile\.clearedChapters=allChapters\.slice\(\)/);
});

test('QA mode survives a Google/Facebook sign-in and never writes to the account cloud save', () => {
  // OAuth returns to "/?net_code=..." — the head carry script restores ?qa from this tab.
  assert.match(index, /<script id="hv-qa-carry">/);
  assert.ok(index.indexOf('id="hv-qa-carry"') < index.indexOf('id="hv-qa-full-access-v1"'));
  assert.match(index, /sessionStorage\.setItem\('hv\.qa\.carry',token\)/);
  // The account save loaded at sign-in becomes the real save, then QA reopens on it.
  assert.match(index, /const adoptReplacedPlayer=\(\)=>/);
  assert.match(index, /persist=function qaSafePersist\(\)\{\n\s+if\(writing\)return basePersist\(\);\n\s+adoptReplacedPlayer\(\);/);
  assert.match(index, /netUploadSave=f;/);
  assert.match(index, /netScheduleSync=f;/);
});

test('QA link gives plenty of stamina in the sandbox only', () => {
  assert.match(index, /const QA_STAMINA=9999;/);
  assert.match(index, /profile\.stamina=Math\.max\(QA_STAMINA,Number\(profile\.stamina\)\|\|0\);/);
  assert.match(index, /profile\.staminaTickAt=Date\.now\(\);/);
  // The real save is snapshotted before QA stamina is applied, so it is never written to the account.
  assert.ok(index.indexOf('let savedState=clone(P);') < index.indexOf('applyQa(P);'));
  assert.match(index, /P\.stamina = \(Number\(P\.stamina\) \|\| 0\) \+ 9999;/);
});
