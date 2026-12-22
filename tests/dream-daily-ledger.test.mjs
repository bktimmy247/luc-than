import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dailyQuestDefinition, weeklyQuestDefinition, ACT_MILESTONES, WEEKLY_MILESTONES } from '../src/domain/daily/daily-run.mjs';
const read = f => readFileSync(new URL('../'+f,import.meta.url),'utf8');
const canonical='src/ui/daily-runtime.js';
const folded='src/ui/folded/daily-runtime-v1-body.html';
function section(file, end) {
  const s=read(file);
  const a=s.indexOf('  const DREAM_DEST ='), b=s.indexOf(end,a);
  assert.ok(a>=0 && b>a); return s.slice(a,b);
}
function api(file) {
  const quests=[{id:'q_win',progress:3,claimed:false},{id:'q_tower',progress:0,claimed:false,variant:'accessible'},{id:'q_skill',progress:1,claimed:false}];
  const w=[{id:'w_rogue',progress:6,claimed:false}];
  return runInNewContext(section(file,'  function renderLacquer()')+
    '\n({today: dreamRows(P.daily.quests,false).map(x=>dreamQuestCard(x,false)),week:dreamQuestCard(dreamRows(P.weekly.quests,true)[0],true),dailyMiles:dreamMilestones(ACT_MILESTONES,20,[],false),weekMiles:dreamMilestones(WEEKLY_MILESTONES,100,[25],true)})',{
    P:{daily:{quests},weekly:{quests:w}}, dailyQuestDefinition, weeklyQuestDefinition, ACT_MILESTONES, WEEKLY_MILESTONES,
    rewardLabel: x=>x.gold?'+'+x.gold+' Vàng':'Thưởng',navTo(){},featLocked: go=>go==='tower',openLichWheel(){}
  });
}
test('Journal rendering stays in sync in the shipping folded owner',()=>{
  assert.equal(section(canonical,'  function honVietSignIn()'),section(folded,'  function honVietSignIn()'));
  const css=read('src/ui/daily-screen.css');
  assert.ok(read('src/ui/folded/daily-runtime-v1-head.html').includes(css.slice(css.indexOf('/* Nhật Ký Mơ: all headings'))));
});
for(const file of [canonical,folded]){
  test(file+' displays actual readiness, milestones and safe quest navigation',()=>{
    const a=api(file);
    assert.match(a.today[0],/data-daily-claim="q_win"/);
    assert.match(a.today[0],/Thắng 3 trận/);
    assert.match(a.today[1],/data-dream-quest-go="win"/);
    assert.doesNotMatch(a.today[1],/data-dream-quest-go="tower"/);
    assert.match(a.today[2],/aria-valuenow="1"/);
    assert.doesNotMatch(a.today[2],/data-dream-quest-go/);
    assert.match(a.week,/data-daily-wclaim="w_rogue"/);
    assert.doesNotMatch(a.dailyMiles,/data-daily-act="20" disabled/);
    assert.match(a.dailyMiles,/data-daily-act="40" disabled/);
    assert.match(a.weekMiles,/data-daily-weekm="25" disabled/);
    assert.doesNotMatch(a.weekMiles,/data-daily-weekm="100" disabled/);
    assert.match(section(file,'  function honVietSignIn()'),/if \(go === 'train'\) \{ navTo\('hub'\); openLichWheel\(\); return; \}/);
  });
}

test('Journal uses the canonical Giang Hồ buttons and puts navigation above the work list',()=>{
  const css=read('src/ui/daily-screen.css');
  assert.match(css,/\.hv-dream-back\{[^}]*ghd\/back\.webp/);
  assert.match(css,/\.is-claim\{[^}]*ghd\/btn-red\.webp/);
  const owner=section(canonical,'  function honVietSignIn()');
  assert.ok(owner.indexOf('<nav class="hv-dream-tabs"') < owner.indexOf('class="hv-dream-content"'));
});
