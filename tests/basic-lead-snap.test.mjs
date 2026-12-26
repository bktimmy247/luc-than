// Owner 15/12/2026: "phase A là lúc ra đòn khá chậm chạp, phase B vfx bay ra thì khá ổn".
// The basic attack's lead-in (source 0..release) replays on a snappier schedule (vfxLeadPlan);
// release -> vfxEnd (phase B) and every marker after release keep their wall length.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const config=JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8'));
const ctx=vm.createContext({VFX_TIMING:config});
vm.runInContext(readFileSync('src/runtime/vfx-clock.js','utf8'),ctx);
const heroes=readdirSync('assets/characters').filter(s=>existsSync(`assets/characters/${s}/hero.json`)&&existsSync(`assets/characters/${s}/runtime-meta.json`)).map(slug=>{
 const hero=JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8')),meta=JSON.parse(readFileSync(`assets/characters/${slug}/runtime-meta.json`,'utf8'));
 return {slug,hero,spec:hero.battle?.actions?.basic,clip:(meta.clips||meta)[hero.battle?.actions?.basic?.clip]};
}).filter(h=>h.spec&&h.clip&&h.hero.battle.owner!=='legacy');
const clocks=(h,game)=>{
 const tempo=Number(h.hero.battle.tempo?.basic)||1,s=h.spec,duration=Math.max(s.recovery,s.vfxEnd||0,...s.hits),end=Math.max(s.release+1,Number(s.vfxEnd)||duration);
 const orig=Math.max(1,(Number(s.vfxEnd||duration)-s.release)/tempo);
 const plan=ctx.vfxLeadPlan(s.release,h.clip.durationMs/h.clip.frames,tempo,ctx.vfxLeadConfig(h.slug,'basic'));
 return {plan,old:ctx.makeVfxClock(h.slug,'basic',s.release,end,game*tempo,orig),neu:ctx.makeVfxClock(h.slug,'basic',s.release,end,game*tempo,orig,plan),duration};
};
test('config: one central phase-A schedule for basic attacks',()=>{
 const c=config.lead.basic;
 assert.ok(c.frameMs>=50&&c.frameMs<=120,'wind-up frame stays readable');
 assert.ok(c.holdFrames>=1&&c.holdFrameMs>c.frameMs,'the cocked pose before release holds longer than a wind-up frame');
});
test('phase A only gets shorter; phase B and every post-release marker keep their wall length',()=>{
 let faster=0;
 for(const h of heroes)for(const game of [1,2,3]){
  const {old,neu,plan,duration}=clocks(h,game),s=h.spec;
  const shift=ctx.vfxClockWall(old,s.release)-ctx.vfxClockWall(neu,s.release);
  assert.ok(shift>=-1e-9,`${h.slug} x${game}: phase A never slower`);
  if(game===1&&plan&&!s.scene&&!s.act&&!s.acting)faster++;
  for(const at of [s.release,...s.hits,s.vfxEnd||duration,duration])
   assert.ok(Math.abs((ctx.vfxClockWall(old,at)-ctx.vfxClockWall(old,s.release))-(ctx.vfxClockWall(neu,at)-ctx.vfxClockWall(neu,s.release)))<1e-6,`${h.slug} x${game} marker ${at}`);
 }
 // few plain clips are left (24/12/2026) and some of them keep their own wind-up on purpose, hence 60%
 // painted scenes, `act` and `acting` bodies are authored at their final speed, so there is no wind-up left to shorten
 const clips=heroes.filter(h=>!h.spec.scene&&!h.spec.act&&!h.spec.acting).length;
 assert.ok(faster>=clips*0.6,`most heroes get a snappier wind-up (${faster}/${clips})`);
});
test('the warped clock is monotonic and age/wall are inverses before release',()=>{
 for(const h of heroes){
  const {neu}=clocks(h,1);let prev=-1;
  for(let src=0;src<=h.spec.release;src+=h.spec.release/37){
   const w=ctx.vfxClockWall(neu,src);assert.ok(w>prev-1e-9);prev=w;
   assert.ok(Math.abs(ctx.vfxClockAge(neu,w)-src)<1e-6,`${h.slug} src ${src}`);
  }
 }
});
test('anticipation: the last drawings before release hold longer than a wind-up drawing',()=>{
 const c=config.lead.basic;
 for(const h of heroes){
  const {plan}=clocks(h,1);if(!plan||plan.src.length<3)continue;
  const tempo=Number(h.hero.battle.tempo?.basic)||1,f=h.clip.durationMs/h.clip.frames,wind=(plan.wall[1]-plan.wall[0])/tempo/((plan.src[1]-plan.src[0])/f),hold=(plan.wall[2]-plan.wall[1])/tempo/((plan.src[2]-plan.src[1])/f);
  assert.ok(wind<=c.frameMs+1e-9&&hold<=c.holdFrameMs+1e-9);
  assert.ok(hold>=wind-1e-9,`${h.slug}: hold ${hold} >= wind-up ${wind}`);
 }
});
test('no plan means the exact old clock (legacy owners, ultimates, already-snappy heroes)',()=>{
 assert.equal(ctx.vfxLeadPlan(400,224,1.3,null),null);
 assert.equal(ctx.vfxLeadPlan(300,40,3,config.lead.basic),null);
 const a=ctx.makeVfxClock('be-an','ultimate',400,5000,2),b=ctx.makeVfxClock('be-an','ultimate',400,5000,2,null);
 for(const t of [0,100,200,400,900])assert.equal(ctx.vfxClockWall(a,t),ctx.vfxClockWall(b,t));
});
test('runtime: only basic attacks take a lead plan, and release cues keep their wall run-up',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8');
 assert.match(src,/leadCfg=kind==='basic'&&typeof vfxLeadPlan==='function'\?vfxLeadConfig\(def\.slug,kind\):null/);
 assert.match(src,/vfxClockWall\(info\.clock,spec\.release\)-lead\/speed/);
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes('function vfxLeadPlan(')&&html.includes('"lead":{"basic":'),'battle.html carries the resynced runtime');
});
