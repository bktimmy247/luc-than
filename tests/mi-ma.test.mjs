// Mị Ma (Mộc SSR, pháp sư mê hoặc): Roi Tình Hút Phách, Nhất Vẫn Đoạt Tâm, [Mê Hoặc] / [Tỉnh Mộng], Mị Cốt Thiên Thành.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:mi_ma',has=(u,t)=>u.statuses.some(s=>s.splus&&s.type===t);
const hits=(e,src,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&(!target||x.targetId===target));
const near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
const charm=(e,id)=>{e.unit(id).splus??={};return e.addStatus(ME,id,{type:'meHoac',turns:1,polarity:'debuff',iconId:'meHoac'});};

test('basic: two lashes on the front foe, 30% of the damage comes back as her own health',()=>{
 const e=make([H('mi_ma',1,0,{hp:5e5}),H('a',2,0),H('b',2,3)]),before=e.unit(ME).hp;
 e.act(ME,'basic','2:a');const l=hits(e,ME);
 assert.equal(l.length,2);assert.ok(l.every(x=>x.targetId==='2:a'));assert.ok(near(l[1].amount/l[0].amount,.65/.45,.02));
 assert.ok(near(e.unit(ME).hp-before,(l[0].amount+l[1].amount)*.3,.01));
 assert.ok(!has(e.unit('2:a'),'meHoac'),'rng .5 misses the 25% roll');
});
test('basic: the second lash charms one time in four',()=>{
 const e=make([H('mi_ma'),H('a',2,0),H('b',2,1)],s=>s==='splus.mi-ma-charm'?.2:.5);
 e.act(ME,'basic','2:a');assert.ok(has(e.unit('2:a'),'meHoac'));
});
test('ultimate: 200% ATK on every living foe in two blows, the two strongest foes are charmed',()=>{
 const e=make([H('mi_ma'),H('a',2,0,{atk:900}),H('b',2,1,{atk:1500}),H('c',2,2,{atk:1200}),H('d',2,3,{atk:100})]);
 const single=make([H('mi_ma'),H('a',2,0)]);single.act(ME,'basic','2:a');const unit=hits(single,ME)[0].amount/.45;
 e.act(ME,'ultimate','2:a');
 for(const id of ['2:a','2:b','2:c','2:d']){const l=hits(e,ME,id);assert.equal(l.length,2);assert.ok(near(l[0].amount+l[1].amount,unit*2,.01),id);}
 assert.deepEqual(['2:a','2:b','2:c','2:d'].filter(id=>has(e.unit(id),'meHoac')),['2:b','2:c']);
});
test('a charmed unit cannot use its ultimate and strikes its nearest teammate, once',()=>{
 const e=make([H('mi_ma'),H('a',2,0,{hp:9e5}),H('b',2,3),H('c',2,2)]);charm(e,'2:a');
 assert.equal(e.canUse('2:a','ultimate'),false);assert.equal(e.chooseAction('2:a'),'basic');
 assert.deepEqual(e.targets('2:a','basic').map(u=>u.id),['2:b'],'the neighbour in the next row, not the far column');
 e.act('2:a','basic',ME);
 assert.equal(hits(e,'2:a',ME).length,0);assert.equal(hits(e,'2:a','2:b').length,1);
 assert.ok(!has(e.unit('2:a'),'meHoac'));assert.equal(e.canUse('2:a','ultimate'),true);
 assert.ok(!e.targets('2:a','basic').some(u=>u.team===2),'back on our side of the field afterwards');
});
test('charm beats taunt and confusion',()=>{
 const e=make([H('mi_ma'),H('t',1,1),H('a',2,0),H('b',2,1)],()=>.01);charm(e,'2:a');
 e.addStatus('1:t','2:a',{type:'taunted',turns:2,polarity:'debuff'});
 assert.deepEqual(e.targets('2:a','basic').map(u=>u.id),['2:b']);
});
test('area basics, a healer and the chaining assassin still strike exactly one teammate',()=>{
 for(const k of ['khiet_dan','nguyet_diep','tu_diep_tien','nyx','co_nuong','be_an','hong_thuong','tieu_phong','tich_dao','huyet_anh']){
  const e=make([H('mi_ma'),H('x',1,1),H(k,2,0),H('b',2,1,{hp:10}),H('c',2,4)],s=>/hit|variance|crit/.test(s)?.5:.01);charm(e,'2:'+k);
  if(!has(e.unit('2:'+k),'meHoac'))continue;
  e.act('2:'+k,'basic');const l=hits(e,'2:'+k);
  assert.ok(l.length>0,k+' lands a blow');assert.ok(l.filter(x=>!x.secondary).every(x=>x.targetId==='2:b'),k+' hits only the neighbour');
  assert.ok(e.unit('2:c').hp===1e6,k+' does not chase a second teammate');
 }
});
test('alone on the field a charmed unit still fights, at half damage',()=>{
 const blow=c=>{const e=make([H('mi_ma'),H('a',2,0)]);if(c)charm(e,'2:a');assert.deepEqual(e.targets('2:a','basic').map(u=>u.id),[ME]);e.act('2:a','basic',ME);return hits(e,'2:a',ME)[0].amount;};
 assert.ok(near(blow(true),blow(false)*.5));
});
test('Tỉnh Mộng: two rounds of immunity after the charm, then it can land again',()=>{
 const e=make([H('mi_ma'),H('a',2,0),H('b',2,1)]);charm(e,'2:a');e.act('2:a','basic');
 assert.ok(has(e.unit('2:a'),'tinhMong'));assert.equal(charm(e,'2:a'),null);
 e.beginRound(2);assert.equal(charm(e,'2:a'),null);e.beginRound(3);assert.equal(charm(e,'2:a'),null);
 e.beginRound(4);assert.ok(charm(e,'2:a'));
});
test('the ultimate passes over a foe that is awake and charms the next strongest',()=>{
 const e=make([H('mi_ma'),H('a',2,0,{atk:2000}),H('b',2,1,{atk:1500}),H('c',2,2,{atk:1200})]);
 charm(e,'2:a');e.act('2:a','basic');e.unit(ME).energy=100;e.act(ME,'ultimate');
 assert.deepEqual(['2:a','2:b','2:c'].filter(id=>has(e.unit(id),'meHoac')),['2:b','2:c']);
});
test('resist, control immunity and a cleanse all work against the charm',()=>{
 const e=make([H('mi_ma'),H('a',2,0,{effectResist:.6}),H('b',2,1),H('c',2,2)],()=>.5);
 assert.equal(charm(e,'2:a'),null);
 e.addStatus('2:b','2:b',{type:'controlImmune',turns:2});assert.equal(charm(e,'2:b'),null);
 charm(e,'2:c');e.cleanse('2:c');assert.ok(!has(e.unit('2:c'),'meHoac'));assert.ok(!has(e.unit('2:c'),'tinhMong'),'a cleanse gives no immunity');
});
test('an unused charm ends with the round',()=>{
 const e=make([H('mi_ma'),H('a',2,0),H('b',2,1)]);charm(e,'2:a');e.beginRound(2);
 assert.ok(!has(e.unit('2:a'),'meHoac'));assert.ok(has(e.unit('2:a'),'tinhMong'));
});
test('a unit that spends its turn outside act() (legacy heroes, a stun) loses the charm when the next turn starts',()=>{
 const e=make([H('mi_ma'),H('a',2,0),H('b',2,1)]);charm(e,'2:a');e.beginTurn('2:a');assert.ok(has(e.unit('2:a'),'meHoac'),'still charmed during its own turn');
 e.beginTurn('2:b');assert.ok(!has(e.unit('2:a'),'meHoac'));assert.ok(has(e.unit('2:a'),'tinhMong'));
});
test('passive: half of the damage a charmed foe deals to its own team heals her, capped, plus 15 rage once',()=>{
 const run=atk=>{const e=make([H('mi_ma',1,0,{hp:1e5,energy:0}),H('a',2,0,{atk}),H('b',2,1)]);charm(e,'2:a');e.act('2:a','basic');return {gain:e.unit(ME).hp-1e5,dealt:hits(e,'2:a','2:b')[0].amount,rage:e.unit(ME).energy};};
 const small=run(1000);assert.ok(near(small.gain,small.dealt*.5));assert.equal(small.rage,15);
 assert.equal(run(1e5).gain,1000,'never more than 100% of her own ATK');
});
