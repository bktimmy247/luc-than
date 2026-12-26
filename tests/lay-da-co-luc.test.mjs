// Owner 22/12/2026 ("Soi tướng nào thiếu đà", "quay lại việc tạo đòn có lực"): eight heroes had a wind-up pose that
// flashed by, or threw after the foe was already hit. Their basic clip runs on its own schedule (AUTHORED_BASIC_WINDUP.frames) with a
// small backward slide while the pose is held (pull). Release, hits, sound and the total stay as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// slug -> [cocked drawing, first drawing of the blow, latest source ms marker the blow may start at]
const HEROES={'tieu-linh':[6,7,'release'],'qua-nhan-khong-mat':[14,15,'release'],'tam-ti-lao-mau':[14,15,'release'],'thanh-de-xuan-than':[8,9,'release'],'mong-diep-lang':[11,12,'release'],
 'ho-lo-thon-thien-dong':[10,11,'release'],'nghiep-hoa-tu-la':[8,9,'hit'],'dinh-ba-hai-tac-cam':[6,7,'hit']};
const src=readFileSync('src/runtime/authored-hero.js','utf8');
const grab=name=>{const i=src.indexOf('function '+name+'(');return src.slice(i,src.indexOf('\n}',i)+2);};
const ctx=vm.createContext({TEAM_ENEMY:'enemy',authoredBodyHeight:()=>200,authoredBasicFeelReduced:()=>false,VFX_TIMING:JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8')),Math,Number,Array});
vm.runInContext(readFileSync('src/runtime/vfx-clock.js','utf8')+src.slice(src.indexOf('var AUTHORED_BASIC_WINDUP='),src.indexOf('function authoredBodyFrame('))+grab('authoredBodyFrame')+grab('authoredWindupOffset'),ctx);
const load=slug=>{
 const hero=JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8')),meta=JSON.parse(readFileSync(`assets/characters/${slug}/runtime-meta.json`,'utf8'));
 const spec=hero.battle.actions.basic,clip=(meta.clips||meta)[spec.clip],tempo=hero.battle.tempo.basic;
 const clock=game=>ctx.makeVfxClock(slug,'basic',spec.release,spec.vfxEnd,game*tempo,(spec.vfxEnd-spec.release)/tempo,ctx.vfxLeadPlan(spec.release,clip.durationMs/clip.frames,tempo,ctx.vfxLeadConfig(slug,'basic')));
 return {spec,clip,windup:ctx.AUTHORED_BASIC_WINDUP[slug],def:{slug,battle:hero.battle,clips:{basic:clip,idle:clip}},clock};
};
for(const [slug,[cocked,blow,by]] of Object.entries(HEROES)){
 if(load(slug).spec.scene)continue; // owner 23/12/2026: new painted basic with its own wind-up (tests/atk-scene.test.mjs)
 test(`${slug}: the cocked pose is held, then the blow is out in time`,()=>{
  const {spec,clip,clock,windup}=load(slug),bf=windup.frames,at=n=>bf.find(x=>x[1]===n)[0];
  assert.equal(bf[0][0],0);
  for(let i=1;i<bf.length;i++)assert.ok(bf[i][0]>bf[i-1][0],'times only go forward');
  for(const [,n] of bf)assert.ok(Number.isInteger(n)&&n>=0&&n<clip.frames);
  assert.ok(bf.at(-1)[0]<clip.durationMs,'the attack is not longer than the clip');
  const limit=by==='hit'?spec.hits[0]:spec.release;
  assert.ok(at(blow)<=limit,`blow at ${at(blow)} by ${limit}`);
  for(const game of [1,2,3]){
   const c=clock(game),wall=x=>ctx.vfxClockWall(c,x),hold=wall(at(blow))-wall(at(cocked));
   if(game===1)assert.ok(hold>=225&&hold<=330,`x1 hold ${hold}`);
   assert.ok(hold>=70,`x${game} hold ${hold}`);
   const opening=wall(at(cocked))/bf.findIndex(x=>x[1]===cocked);
   assert.ok(hold>opening*2.5,'the pose stands out from the drawings before it');
  }
 });
 test(`${slug}: runtime plays that schedule and slides back only while the pose is held`,()=>{
  const {def,windup}=load(slug),m={kind:'basic'};
  for(const [t,n] of windup.frames){assert.equal(ctx.authoredBodyFrame(def,m,t),n);assert.equal(ctx.authoredBodyFrame(def,m,t+1),n);}
  const p=windup.pull,off=(team,t,kind='basic')=>ctx.authoredWindupOffset({team},def,{kind},t);
  assert.ok(Math.abs(off('player',p.to)+200*p.back)<1e-9&&Math.abs(off('enemy',p.to)-200*p.back)<1e-9,'away from the foe on both sides');
  assert.equal(off('player',p.from),0);assert.equal(off('player',p.to+(p.to-p.from)*.25),0);assert.equal(off('player',p.to,'hit'),0);
  assert.ok(p.back<=.05,'a small slide, never a jump');
 });
}
test('heroes without a schedule keep the even spread',()=>{
 const def={slug:'none',battle:{actions:{basic:{}}},clips:{basic:{frames:18,durationMs:1800},idle:{frames:1,durationMs:1}}};
 for(let t=0;t<1800;t+=50)assert.equal(ctx.authoredBodyFrame(def,{kind:'basic'},t),Math.floor(t/100));
 assert.equal(ctx.authoredWindupOffset({team:'player'},def,{kind:'basic'},900),0);
});
