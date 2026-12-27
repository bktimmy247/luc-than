// Dế Vương Thiết Cước (Mộc SSR, đột kích): Tung Càng Thách Đấu, Nhất Sới Định Vương, Gáy Thắng ([Thách Đấu]).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e7,maxHp:1e7,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:de_vuong',hits=(e,source=ME,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===source&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
const locked=(e,id)=>e.unit(id).statuses.some(s=>s.type==='thachDau'),wins=e=>e.unit(ME).statuses.find(s=>s.type==='gayThang')?.stacks||0;
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('de_vuong'),H('a',2,0)]);e.act(ME,'basic');return hits(e)[0].amount/.55;})();
const foes=()=>[H('a',2,0),H('b',2,1,{atk:1500}),H('c',2,2),H('d',2,4,{atk:3000})];
const team=()=>[H('de_vuong'),H('p',1,1),H('q',1,2)];

test('basic: two kicks of 55% on the front foe with the highest ATK, and the second one calls it out',()=>{
 const e=make([...team(),...foes()]);e.act(ME,'basic');
 assert.deepEqual(hits(e).map(x=>x.targetId),['2:b','2:b']);assert.ok(near(sum(hits(e)),unit*1.1));
 assert.ok(locked(e,'2:b'));assert.equal(e.events.filter(x=>x.type==='thachDau').length,1);
});
test('the lock works both ways: he goes back to the same foe, and that foe can only strike him',()=>{
 const e=make([...team(),...foes()]);e.act(ME,'basic');e.unit('2:c').atk=9000;
 assert.deepEqual(e.targets(ME,'basic').map(u=>u.id),['2:b']);assert.deepEqual(e.targets(ME,'ultimate').map(u=>u.id),['2:b']);
 for(const action of ['basic','ultimate'])assert.deepEqual(e.targets('2:b',action).map(u=>u.id),[ME]);
 assert.ok(e.targets('2:a','ultimate').length>0&&!locked(e,'2:a'),'nobody else is held');
});
test('a locked foe spends its team ultimate on him alone, and the rest of the team is untouched',()=>{
 for(const k of ['hoa_co','mi_ma','ky_van','linh_dong','co_nuong']){
  const e=make([...team(),H(k,2,0)]);e.act(ME,'basic');e.act(`2:${k}`,'ultimate');
  assert.ok(sum(hits(e,`2:${k}`,ME))>0,k);for(const id of ['1:p','1:q'])assert.equal(e.unit(id).hp,1e7,`${k} ${id}`);
 }
});
test('a locked healer still heals its own team',()=>{
 const e=make([...team(),H('tu_diep_tien',2,0),H('a',2,1,{hp:5e6})]);e.addStatus(ME,'2:tu_diep_tien',{type:'thachDau',turns:1,polarity:'debuff'});
 e.act('2:tu_diep_tien','ultimate');assert.ok(e.unit('2:a').hp>5e6);
});
test('while he duels, everyone outside the ring hurts him 25% less; his rival does not, and neither rule outlives the duel',()=>{
 const one=(who,duel)=>{const e=make([H('de_vuong'),H('a',2,0),H('b',2,1,{atk:1500})]);if(duel)e.act(ME,'basic');e.act(who,'basic',ME);return sum(hits(e,who,ME));};
 assert.ok(near(one('2:a',true)/one('2:a',false),.75));assert.ok(near(one('2:b',true)/one('2:b',false),1));
 const e=make([H('de_vuong'),H('a',2,0),H('b',2,1,{atk:1500})]);e.act(ME,'basic');e.beginRound(3);e.act('2:a','basic',ME);assert.ok(near(sum(hits(e,'2:a',ME)),one('2:a',false)));
});
test('ultimate: seven kicks 8:8:8:8:8:8:52 on the strongest foe of the whole team, together 200% ATK for every living foe',()=>{
 for(const n of [1,2,4]){const e=make([H('de_vuong'),...foes().slice(4-n)]);e.act(ME,'ultimate');const l=hits(e);
  assert.ok(l.every(x=>x.targetId==='2:d'));assert.equal(l.length,7);assert.ok(near(l[6].amount/l[0].amount,52/8,.02));
  assert.ok(near(sum(l),unit*Math.max(2.8,2*n)),`${n} foes`);assert.ok(locked(e,'2:d'));}
});
test('passive: when the foe he called out falls, to anyone, he gains 25 rage and 10% ATK, three times at most',()=>{
 const rivals=Array.from({length:5},(_,i)=>H('r'+i,2,i,{atk:5000-i*100}));const e=make([...team(),...rivals]);
 for(let i=0;i<4;i++){
  e.unit(ME).energy=0;e.act(ME,'basic');assert.ok(locked(e,`2:r${i}`));const before=e.unit(ME).energy;
  e.unit(`2:r${i}`).hp=1;e.damage('1:p',`2:r${i}`,{multiplier:1});
  assert.ok(e.unit(`2:r${i}`).dead);assert.equal(e.unit(ME).energy-before,25);assert.equal(wins(e),Math.min(3,i+1));
 }
 const plain=make([H('de_vuong'),H('r4',2,4)]);plain.act(ME,'basic');const strong=hits(e).length;e.act(ME,'basic');
 assert.ok(near(hits(e)[strong].amount/hits(plain)[0].amount,1.3));
 e.beginRound(9);assert.equal(wins(e),3,'it stays for the whole battle');
});
test('a foe that falls without his call gives him nothing',()=>{
 const e=make([...team(),...foes()]);e.unit('2:a').hp=1;e.unit(ME).energy=0;e.damage('1:p','2:a',{multiplier:1});assert.equal(e.unit(ME).energy,0);assert.equal(wins(e),0);
});
test('when he falls the ring is gone, and his rival is free again',()=>{
 const e=make([...team(),...foes()]);e.act(ME,'basic');e.unit(ME).hp=1;e.damage('2:a',ME,{multiplier:1});
 assert.ok(e.unit(ME).dead);assert.equal(locked(e,'2:b'),false);assert.ok(e.targets('2:b','ultimate').every(u=>u.id!==ME));
});
test('a tank that taunts the same foe later takes it over, and his later call takes it back',()=>{
 const e=make([...team(),...foes()]);e.act(ME,'basic');e.addStatus('1:p','2:b',{type:'taunted',turns:1,polarity:'debuff'});
 assert.equal(locked(e,'2:b'),false);assert.deepEqual(e.targets('2:b','basic').map(u=>u.id),['1:p']);
 e.act(ME,'basic');assert.deepEqual(e.targets('2:b','basic').map(u=>u.id),[ME]);
});
test('charmed, he kicks his own teammate and calls nobody out',()=>{
 const e=make([...team(),...foes()]);e.addStatus('2:a',ME,{type:'meHoac',turns:1,polarity:'debuff'});e.act(ME,'basic');
 assert.equal(hits(e)[0].targetId,'1:p');assert.ok(!e.units.some(u=>u.statuses.some(s=>s.type==='thachDau')));
});
