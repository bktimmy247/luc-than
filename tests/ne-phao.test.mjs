// Nê Pháo (ý tưởng chủ dự án duyệt 27/12/2026): Pháo Tung Trời (bắn hiệp này, rơi đầu hiệp sau, trúng ô), Đại Địa Nhất Pháo, nội tại Đất Dẻo Bám Chân.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:0,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:ne_phao',foes=(n,x={})=>['a','b','c','d','e','f'].slice(0,n).map((k,i)=>H(k,2,i,x[k]||{}));
const make=(n,x,me={})=>{const e=createSplusCombat({units:[H('ne_phao',1,0,me),H('m',1,1),...foes(n,x)],rng:()=>.5});e.start();return e;};
const act=(e,id=ME,kind='basic',target)=>{const n=e.events.length;assert.ok(e.act(id,kind,target).ok);return e.events.slice(n);};
const next=(e,r)=>{const n=e.events.length;e.beginRound(r);return e.events.slice(n);};
const dmg=(ev,id)=>ev.filter(x=>x.type==='damage'&&(!id||x.targetId===id)),stuck=e=>'abcdef'.split('').filter(k=>e.unit('2:'+k)?.statuses.some(s=>s.type==='dinhDat'));
const T=vm.runInNewContext('('+/const NE_PHAO=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as a Thổ S+ marksman, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_ne_phao,j=JSON.parse(read('assets/characters/ne-phao/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(h.role,'marksman');assert.equal(j.host.archetype,'marksman');assert.equal(j.host.he,'tho');
 for(const id of ['ne_phao','ne-phao','hero_splus_ne_phao'])assert.equal(resolveSplusExtraId(id),'hero_splus_ne_phao');
});
test('basic: nothing is hurt this round, one shell hangs over the square of the foe with the most health',()=>{
 const e=make(6,{d:{hp:2e6,maxHp:2e6}}),v=act(e);assert.equal(dmg(v).length,0);assert.deepEqual(e.shells().map(s=>[s.team,s.slot]),[[2,3]]);
 assert.equal(e.hud('2:d').find(x=>x.type==='phaoRoi')?.name,'Pháo Sắp Rơi');
});
test('the shell falls as the next round opens: 200% on the square, 55% on the squares beside it, once',()=>{
 const e=make(6,{b:{hp:2e6,maxHp:2e6}});act(e);const v=next(e,2),b=dmg(v);
 assert.deepEqual(b.map(x=>x.targetId),['2:b','2:a','2:c','2:e']);assert.ok(Math.abs(b[1].amount/b[0].amount-T.splash/T.shell)<.02);
 assert.equal(e.shells().length,0);assert.equal(dmg(next(e,3)).length,0);assert.ok(v.findIndex(x=>x.type==='shellLand')<v.findIndex(x=>x.type==='roundStart'));
});
test('it hits the square, not the foe: whoever was moved there takes it',()=>{
 const e=make(6,{a:{hp:2e6,maxHp:2e6}});act(e);const a=e.unit('2:a'),d=e.unit('2:d');[a.slot,d.slot]=[d.slot,a.slot];
 const b=dmg(next(e,2)).sort((x,y)=>y.amount-x.amount);assert.equal(b[0].targetId,'2:d');
});
test('an empty square gives her rage back and still splashes the neighbours',()=>{
 const e=make(6,{a:{hp:2e6,maxHp:2e6}});act(e);e.unit('2:a').hp=0;const was=e.unit(ME).energy,v=next(e,2);
 assert.equal(e.unit(ME).energy-was,T.rage);assert.deepEqual(dmg(v).map(x=>x.targetId),['2:b','2:d']);
});
test('the shell still falls when she is gone',()=>{const e=make(6);act(e);e.unit(ME).hp=0;assert.ok(dmg(next(e,2)).length>=3);});
test('passive: the hit are stuck in clay for that round, slower and not to be moved',()=>{
 const e=make(6);act(e);const before=e.modifiers?.('2:a')?.speed;next(e,2);assert.deepEqual(stuck(e),['a','b','d']);
 const s=e.unit('2:a').statuses.find(x=>x.type==='dinhDat');assert.equal(s.power,T.slow);assert.equal(e.hud('2:a').find(x=>x.type==='dinhDat')?.name,'Dính Đất');assert.equal(before??0,0);
 next(e,3);assert.deepEqual(stuck(e),[]);
});
test('ultimate: 200% ATK on every foe in the same turn, three beats of 40/100/60, and all of them stuck',()=>{
 const e=make(6);e.unit(ME).energy=100;const b=dmg(act(e,ME,'ultimate'));assert.equal(b.length,18);
 const a=b.filter(x=>x.targetId==='2:a').map(x=>x.amount);assert.ok(Math.abs(a[1]/a[0]-2.5)<.02);assert.ok(Math.abs(a[2]/a[0]-1.5)<.02);assert.equal(stuck(e).length,6);assert.equal(e.shells().length,0);
});
test('both status icons exist',()=>{const s=read('src/render/combat-status-presentation.mjs');for(const k of ["'phaoRoi'","'dinhDat'"])assert.ok(s.includes(k),k);});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/ne-phao/hero.json')),vfx=JSON.parse(read('assets/vfx/ne-phao/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_ne_phao;
 for(const v of [T.shell,T.splash])assert.ok(k.basic.desc.includes(pc(v)),pc(v));for(const v of [T.ultPower,...T.ultShares.map(x=>x*T.ultPower)])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));
 assert.ok(k.passive.desc.includes(pc(T.slow)));assert.ok(k.passive.desc.includes(`${T.rage} nộ`));assert.ok(k.passive.desc.includes(`${T.stickTurns} hiệp`));
 assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('the shell layer uses painted clips that exist, and the round waits for the landing',()=>{
 const s=hero.battle.shell;for(const k of ['vfx','muzzle','mark','burst'])assert.ok(vfx[s[k]],k);for(const c of [s.fallCue,s.landCue])assert.ok(existsSync(new URL('../assets/audio/sfx/'+hero.sfx[c],import.meta.url)),c);
 const b=read('battle.html'),i=b.indexOf('await authoredShellsFall(battleId)');assert.ok(i>0);assert.ok(b.indexOf('splusCombat().beginRound(state.round)',i)-i<600);assert.ok(b.includes('await authoredShellsSettle(battleId)'));
});
test('the ultimate is the bigger blow: no white flash, foes react to all three beats, voice file ships',()=>{
 assert.equal(acts.ultimate.hits.length,3);assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.ultimate.recovery>acts.basic.recovery*2);assert.equal(acts.basic.lunge,undefined);
 for(const p of acts.ultimate.acting.props)assert.ok(vfx[p.vfx],p.vfx);assert.ok(existsSync(new URL('../assets/audio/voice-ne-phao-hero.mp3',import.meta.url)));
});
