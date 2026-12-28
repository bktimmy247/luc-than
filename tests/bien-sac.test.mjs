// Biến Sắc Quái Khách (Mộc SSR, sát thủ): Lưỡi Cuốn Đoạt Y, Thiên Sắc Quy Không, Áo Mượn Đủ Màu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e7,maxHp:1e7,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:bien_sac',hits=(e,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===ME&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
const has=(e,id,type)=>e.unit(id).statuses.some(s=>s.type===type),taken=e=>e.events.filter(x=>x.type==='doatSac').map(x=>x.effect);
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('bien_sac'),H('a',2,0)]);e.act(ME,'basic');return hits(e)[0].amount/.35;})();
const foes=()=>[H('a',2,0),H('b',2,1),H('c',2,2),H('d',2,4)];
const give=(e,id,type,power=.2,turns=3,extra={})=>e.addStatus(id,id,{type,power,turns,polarity:'buff',...extra});

test('basic: two blades, 110% in all, on the foe with the most buffs, and one buff changes hands with its time',()=>{
 const e=make([H('bien_sac'),...foes()]);e.unit('2:d').hp=5e6;give(e,'2:b','attackUp',.3,4);give(e,'2:b','speedUp',.1,2);give(e,'2:c','critUp');
 const time=e.unit('2:b').statuses.find(s=>s.type==='attackUp').expiresRound;e.act(ME,'basic');
 assert.deepEqual(hits(e).map(x=>x.targetId),['2:b','2:b']);assert.ok(near(sum(hits(e)),unit*1.1));
 assert.deepEqual(taken(e),['attackUp'],'the longest-lasting one');assert.ok(!has(e,'2:b','attackUp')&&has(e,'2:b','speedUp'));
 const worn=e.unit(ME).statuses.find(s=>s.type==='attackUp');assert.equal(worn.expiresRound,time);assert.equal(worn.power,.3);assert.equal(worn.sourceId,ME);assert.ok(!has(e,ME,'stealth'));
});
test('a buff about to run out still lasts through his next turn',()=>{
 const e=make([H('bien_sac'),...foes()]);give(e,'2:b','attackUp',.3,1);e.act(ME,'basic');e.beginRound(2);assert.ok(has(e,ME,'attackUp'));e.beginRound(3);assert.ok(!has(e,ME,'attackUp'));
});
test('basic: nobody has a buff, so he cuts the weakest and hides until his next turn, once in two rounds',()=>{
 const e=make([H('bien_sac'),H('p',1,1),...foes()]);e.unit('2:c').hp=5e6;e.act(ME,'basic');
 assert.ok(hits(e).every(x=>x.targetId==='2:c'));assert.ok(has(e,ME,'stealth'));assert.ok(!e.targets('2:a','basic').some(u=>u.id===ME),'foes look elsewhere');
 e.beginRound(2);assert.ok(has(e,ME,'stealth'));e.act(ME,'basic');assert.ok(!has(e,ME,'stealth'),'striking shows him, and it is too soon to hide again');
 e.beginRound(3);e.act(ME,'basic');assert.ok(has(e,ME,'stealth'));
});
test('passive: 8% ATK for each buff he wears, four at most',()=>{
 const e=make([H('bien_sac'),...foes()]),base=e.stat(ME,'atk');for(const [i,t] of ['speedUp','critUp','evasionUp','armorUp','resistUp'].entries()){give(e,ME,t,.1);assert.ok(near(e.stat(ME,'atk'),base*(1+.08*Math.min(4,i+1)),.001));}
 assert.equal(e.hud(ME).find(x=>x.type==='aoMuon').stacks,4);
});
test('ultimate: one foe, five cuts and the tail, 8:8:8:8:8:60, together 200% ATK for every living foe',()=>{
 for(const n of [1,2,4]){const e=make([H('bien_sac'),...foes().slice(0,n)]);e.act(ME,'ultimate');const l=hits(e);
  assert.equal(new Set(l.map(x=>x.targetId)).size,1);assert.equal(l.length,6);assert.ok(near(l[5].amount/l[0].amount,60/8,.02));assert.ok(near(sum(l),unit*Math.max(2.8,2*n)),`${n} foes`);}
});
test('ultimate: every timed buff comes off before the tail lands, so the tail strikes with them on',()=>{
 const e=make([H('bien_sac'),...foes()]);for(const t of ['speedUp','critUp','evasionUp'])give(e,'2:d',t,.0001);e.act(ME,'ultimate');const l=hits(e);
 assert.ok(l.every(x=>x.targetId==='2:d'));assert.equal(taken(e).length,3);assert.ok(!e.unit('2:d').statuses.some(s=>s.polarity==='buff'));
 assert.ok(near(l[5].amount/l[4].amount,60/8*1.24,.02));
});
test('shields, bonus HP, lasting marks and his own allies are never robbed',()=>{
 const e=make([H('bien_sac'),...foes()]);e.addStatus('2:b','2:b',{type:'phanDiep',turns:2,polarity:'buff',bonusHp:50});e.addStatus('2:b','2:b',{type:'nhietAp',turns:null,polarity:'buff'});e.addStatus('2:b','2:b',{type:'waterShield',turns:2,polarity:'buff',shieldRemaining:90});give(e,'2:b','tinhMong');
 e.act(ME,'ultimate');assert.equal(taken(e).length,0);assert.equal(e.unit('2:b').statuses.length,4);
 const f=make([H('bien_sac'),H('p',1,1),...foes()]);give(f,'1:p','attackUp');f.addStatus('2:a',ME,{type:'meHoac',turns:1,polarity:'debuff'});f.act(ME,'basic');assert.equal(taken(f).length,0);assert.ok(has(f,'1:p','attackUp'));
});
test('the cocoon of Tử Điệp Tiên, once stolen, brings him back and nobody on the other side',()=>{
 const e=make([H('bien_sac'),...foes()]);e.addStatus('2:a','2:b',{type:'diepKen',turns:2,polarity:'buff'});e.act(ME,'basic');assert.ok(has(e,ME,'diepKen'));
 e.unit(ME).hp=1;e.act('2:a','ultimate');assert.ok(e.unit(ME).hp>1);
});
test('role, element and rarity agree between his profile, the roster entry and the combat kit',()=>{
 const h=JSON.parse(readFileSync('assets/characters/bien-sac/hero.json','utf8'));assert.equal(h.host.archetype,'assassin');assert.equal(h.host.he,'moc');assert.equal(h.host.rarity,'ssr');
 assert.deepEqual([h.battle.actions.basic.hits.length,h.battle.actions.ultimate.hits.length],[2,6]);assert.match(h.kit.ultimate.desc,/200% Công nhân số địch còn sống/);
});
test('his hero-screen line is packaged and wired to him',()=>{
 assert.ok(readFileSync('assets/audio/voice-bien-sac-hero.mp3').length>8000);assert.match(readFileSync('index.html','utf8'),/bien_sac:\{hero:'assets\/audio\/voice-bien-sac-hero\.mp3'\}/);
});
