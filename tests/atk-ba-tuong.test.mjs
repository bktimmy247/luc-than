// Owner 26/12/2026 ("với 3 tướng mới vào game a cũng muốn e làm cú đánh có lực"): the basics of Kỳ Nương, Huyền Cầm and Tuyết Vô
// Ngân run on battle.actions.basic.act (body schedule, attacker weight, one reaction per foe). Drawn only: same damage, same foes.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const SLUGS=['ky-nuong','huyen-cam','tuyet-vo-ngan'],src=readFileSync('src/runtime/authored-hero.js','utf8');
const hero=s=>JSON.parse(readFileSync(`assets/characters/${s}/hero.json`,'utf8')),basic=s=>hero(s).battle.actions.basic;
let now=1000;const units=new Map();
const c=vm.createContext({window:{},Map,Set,Math,Number,String,Promise,Object,Array,innerWidth:1280,TEAM_ENEMY:'enemy',state:{battleId:1,speed:1},AUTHORED_HEROES:{x:{}},battleHitStopUntil:0,
 battleCharacterBody:u=>({height:100,footY:u.y,centerX:u.x}),performance:{now:()=>now},requestAnimationFrame:()=>0,document:{querySelector:()=>null},motionDuration:m=>m,__hvIsSkipping:()=>false,REDUCED_MOTION:false,authoredScale:()=>1});
vm.runInContext(src,c);c.getUnit=id=>units.get(id);c.isAuthoredHero=u=>!!u;
for(const s of SLUGS){
 const b=basic(s),A=b.act;
 test(`${s}: tracks go forward in time, start and end at rest, and stay a basic`,()=>{
  for(const rows of [A.frames,A.body,...A.foe])for(let i=1;i<rows.length;i++)assert.ok(rows[i][0]>rows[i-1][0],JSON.stringify(rows[i]));
  const meta=JSON.parse(readFileSync(`assets/characters/${s}/runtime-meta.json`,'utf8'));
  for(const [,n] of A.frames)assert.ok(Number.isInteger(n)&&n>=0&&n<meta.clips.basic.frames);
  assert.deepEqual(A.body[0].slice(0,6),[0,0,0,1,1,0]);
  for(const rows of [A.body,...A.foe])assert.deepEqual(rows.at(-1).slice(1,6),[0,0,1,1,0],'everyone is back on his own feet');
  assert.ok(A.body.at(-1)[0]<=b.recovery&&A.frames.at(-1)[0]<b.recovery&&b.recovery<=1500,'short');
  A.foe.forEach((f,i)=>assert.ok(b.hits[i]+110+f.at(-1)[0]<=b.recovery+420,'the foe is home soon after'));
  assert.equal(A.foe.length,b.hits.length);assert.equal(b.cinematic,undefined,'an old victim block would mute the reaction of the blow');
 });
 test(`${s}: he draws back from the foe, then his weight goes into the blow`,()=>{
  const back=Math.min(...A.body.map(r=>r[1])),low=A.body.find(r=>r[1]===back),peak=A.body.find(r=>r[0]>low[0]&&r[1]>0);
  assert.ok(back<=-.12&&low[0]<b.hits[0]);assert.ok(peak&&peak[0]<=b.hits[0]);
  const def={slug:s,battle:{actions:{basic:b}}},m={kind:'basic'};
  for(const [team,f] of [['player',1],['enemy',-1]]){const u={id:'u',x:300,y:300,team};
   assert.ok(c.authoredActBody(u,def,m,low[0]).x*f<0);assert.ok(c.authoredActBody(u,def,m,peak[0]).x*f>0);assert.equal(Math.abs(c.authoredActBody(u,def,m,b.recovery).x),0);}
  assert.equal(c.authoredActBody({id:'u',team:'player'},def,{kind:'ultimate'},300),null,'the ultimate is untouched');
 });
 test(`${s}: the blow holds the picture, throws the foe on both sides, and lets go`,()=>{
  for(const [team,ax,fx] of [['player',100,400],['enemy',400,100]]){
   const a={id:'a',x:ax,y:300,team,hp:9},f={id:'f',x:fx,y:300,team:team==='player'?'enemy':'player',hp:9};units.set('a',a);units.set('f',f);c.authoredFeel.knocks.clear();vm.runInContext('authoredBasicHoldAt=-1e9',c);
   const k=Number.isInteger(b.feel.main)?b.feel.main:b.hits.length-1,beat=c.authoredBasicBeat(b,k,1);assert.ok(beat.hold>=95&&beat.hold<=110);
   for(let i=0;i<b.hits.length;i++)if(i!==k){const q=c.authoredBasicBeat(b,i,1);assert.ok(q.hold===0&&q.jolt<beat.jolt,'the other hit is lighter');}
   c.authoredBasicImpact({actor:a,def:{col:'#4f9fdc'},spec:b,targets:['f'],plan:b.hits.map(()=>({targets:['f']}))},{...beat,jolt:0});
   const at=t=>{const keep=now;now+=beat.hold+t;const o=c.authoredFeelKnock(f,now);now=keep;return o;},d=team==='player'?1:-1;
   const far=[...Array(40)].map((_,i)=>at(i*25)).filter(Boolean),dx=Math.max(...far.map(o=>o.dx*d)),dy=Math.min(...far.map(o=>o.dy));
   assert.ok(dx>10||dy<-40,`thrown ${dx} ${dy}`);assert.ok(dx<=40&&dy>=-90,'still a basic');assert.equal(at(1200),null);
  }
 });
}
test('three foes, three reactions: thrown up, driven back quivering, folded over the cut',()=>{
 const f=s=>basic(s).act.foe[0],max=(r,i)=>Math.max(...r.map(x=>x[i]));
 assert.ok(max(f('ky-nuong'),2)>.5&&max(f('huyen-cam'),2)<.1&&max(f('tuyet-vo-ngan'),2)===0);
 assert.ok(basic('huyen-cam').act.hum[0][0]>0);
 assert.ok(Math.min(...f('tuyet-vo-ngan').map(x=>x[5]))<-.2,'head goes down toward the blade');
});
test('Tuyết Vô Ngân: the big sweep is the drawing on screen when the damage lands',()=>{
 const b=basic('tuyet-vo-ngan'),at=t=>b.act.frames.filter(r=>r[0]<=t).at(-1)[1];assert.equal(at(b.hits[0]),8);assert.ok(b.lunge.coil+b.lunge.dashMs<b.hits[0],'he is there before the cut');
 assert.ok(b.lunge.coil/3+b.lunge.dashMs/3<b.release/3+b.hits[0]-b.release,'also at x3');
});
test('Huyền Cầm: the plan of the battle page deals exactly the domain damage, the echo included',()=>{
 const b=basic('huyen-cam'),mk=()=>createSplusCombat({units:[{id:'1:me',team:1,slot:1,sourceId:'hero_splus_huyen_cam',atk:200,def:50,hp:1e6,maxHp:1e6,speed:200,accuracy:10000,evasion:0,crit:0},...[1,4].map(s=>({id:'2:'+s,team:2,slot:s,sourceId:'hero_splus_tieu_linh',atk:100,def:50,hp:1e6,maxHp:1e6,speed:10,accuracy:0,evasion:0,crit:0}))],rng:()=>.5});
 const sum=e=>e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:me').map(x=>[x.targetId,x.amount]);
 const plain=mk();plain.start();plain.act('1:me','basic');
 const e=mk();e.start();const cast=e.act('1:me','basic',undefined,{deferAuthored:true}),plan=c.authoredEachPlan(b,cast.targetIds);
 plan.forEach(s=>s.targets.forEach(id=>e.resolveAuthoredImpact('1:me',cast.castId,id,s.index)));e.finishAuthoredCast('1:me',cast.castId);
 assert.equal(sum(plain).length,2);assert.deepEqual(sum(e),sum(plain));
});
test('no foe reaction for heroes without act, reduced motion keeps everyone still',()=>{
 assert.equal(c.authoredActBody({id:'u',team:'player'},{battle:{actions:{basic:{}}}},{kind:'basic'},100),null);
 const v=vm.runInContext('REDUCED_MOTION=true;authoredActBody({id:"u",team:"player"},{battle:{actions:{basic:{act:{body:[[0,1,0,1,1,0]]}}}}},{kind:"basic"},0)',c);assert.equal(v,null);
});
