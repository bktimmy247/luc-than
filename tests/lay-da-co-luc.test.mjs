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
// Owner 23/12/2026 ("auto pilot làm các tướng còn lại"): the cocked drawing comes from another clip of the same hero.
// slug -> [clip, cocked drawing, first drawing of the blow (basic clip), marker]
const BORROWED={'nguyet-diep':['ultimate',2,3,'release'],'kinh-ho-yeu':['ultimate',6,4,'release'],'toan-ban-thuong-nhan':['ultimate',4,5,'release'],'khaos':['ultimate',8,null,'release'],'lang-nguyet':['run',11,2,'release']};
const src=readFileSync('src/runtime/authored-hero.js','utf8');
const grab=name=>{const i=src.indexOf('function '+name+'(');return src.slice(i,src.indexOf('\n}',i)+2);};
const ctx=vm.createContext({TEAM_ENEMY:'enemy',authoredBodyHeight:()=>200,authoredBasicFeelReduced:()=>false,VFX_TIMING:JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8')),Math,Number,Array});
vm.runInContext(readFileSync('src/runtime/vfx-clock.js','utf8')+src.slice(src.indexOf('var AUTHORED_BASIC_WINDUP='),src.indexOf('function authoredBodyFrame('))+grab('authoredBodyFrame')+grab('authoredWindupOffset'),ctx);
const load=slug=>{
 const hero=JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8')),meta=JSON.parse(readFileSync(`assets/characters/${slug}/runtime-meta.json`,'utf8'));
 const spec=hero.battle.actions.basic,clip=(meta.clips||meta)[spec.clip],tempo=hero.battle.tempo.basic;
 const clock=game=>ctx.makeVfxClock(slug,'basic',spec.release,spec.vfxEnd,game*tempo,(spec.vfxEnd-spec.release)/tempo,ctx.vfxLeadPlan(spec.release,clip.durationMs/clip.frames,tempo,ctx.vfxLeadConfig(slug,'basic')));
 return {spec,clip,meta:meta.clips||meta,windup:ctx.AUTHORED_BASIC_WINDUP[slug],def:{slug,battle:hero.battle,clips:{basic:clip,idle:clip}},clock};
};
for(const [slug,[cocked,blow,by]] of Object.entries(HEROES)){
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
for(const [slug,[from,cocked,blow,by]] of Object.entries(BORROWED)){
 test(`${slug}: borrows its cocked drawing from ${from}, holds it and strikes in time`,()=>{
  const {spec,clip,clock,windup,meta}=load(slug),bf=windup.frames,def={slug,battle:{actions:{basic:spec}},clips:meta},m={kind:'basic'};
  assert.deepEqual([...ctx.authoredWindupClips(def,'basic')],[from],'its sheet is decoded before the attack');assert.equal(ctx.authoredWindupClips(def,'ultimate').length,0);
  assert.equal(bf[0][0],0);for(let i=1;i<bf.length;i++)assert.ok(bf[i][0]>bf[i-1][0],'times only go forward');assert.ok(bf.at(-1)[0]<clip.durationMs);
  for(const [t,n,k] of bf){
   assert.ok(n>=0&&n<meta[k||'basic'].frames);
   for(const dt of [0,1]){assert.equal(ctx.authoredBodyFrame(def,m,t+dt),n);assert.equal(ctx.authoredBodyClip(def,m,t+dt),k||'basic');assert.equal(ctx.authoredWindupScale(def,m,t+dt),k?windup.scale||1:1);}
  }
  const i=bf.findIndex(x=>x[1]===cocked&&x[2]===from),next=bf[i+1][0];
  if(blow!=null)assert.ok(bf.find(x=>x[1]===blow&&!x[2])[0]<=spec[by],'the blow is out by the release');else assert.ok(next<=spec[by]);
  for(const [game,min] of [[1,.12],[2,.06],[3,.04]]){const c=clock(game),hold=(ctx.vfxClockWall(c,next)-ctx.vfxClockWall(c,bf[i][0]))/1000;assert.ok(hold>=min&&hold<=.45,`x${game} hold ${hold}`);}
  const p=windup.pull,off=(team,t)=>ctx.authoredWindupOffset({team},def,m,t);
  assert.ok(p.back<=.05&&p.to<=spec.release);assert.ok(off('player',p.to)<0&&off('enemy',p.to)>0,'away from the foe on both sides');
  // another action of the same hero never borrows
  assert.equal(ctx.authoredBodyClip(def,{kind:'hit'},0),'hit');
 });
}
test('Lăng Nguyệt stays on screen after her shot',()=>{
 const {windup}=load('lang-nguyet');for(const [t,n,k] of windup.frames)if(!k)assert.ok(n<=7,`drawing ${n} at ${t}: she slides out of the cell from 8 on`);
});
test('heroes without a schedule keep the even spread',()=>{
 const def={slug:'none',battle:{actions:{basic:{}}},clips:{basic:{frames:18,durationMs:1800},idle:{frames:1,durationMs:1}}};
 for(let t=0;t<1800;t+=50)assert.equal(ctx.authoredBodyFrame(def,{kind:'basic'},t),Math.floor(t/100));
 assert.equal(ctx.authoredWindupOffset({team:'player'},def,{kind:'basic'},900),0);
});
