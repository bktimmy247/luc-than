// Quy Giáp (tạo hình chủ dự án duyệt 29/12/2026): Mai Xoay, Hồ Gươm Dậy Sóng, nội tại Đòn Thấm Chậm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:quy_giap';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('quy_giap',1,1,o.me),H('weak',1,3,{atk:900}),H('strong',1,4,{atk:1600}),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const QUY_GIAP=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const waiting=(e,id)=>(e.hud(id).find(x=>x.type==='donCham')||{stacks:0}).stacks,has=(e,id,t)=>e.hud(id).some(x=>x.type===t);
/** Damage a plain body takes from one basic of foe0, and what he takes from the same blow. */
const duel=key=>{const e=createSplusCombat({units:[H(key,1,1),H('foe0',2,0)],rng:()=>.5});e.start();assert.ok(e.act('2:foe0','basic').ok);return [e,1e6-e.unit('1:'+key).hp];};

test('registered as a Water guardian, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_quy_giap,j=JSON.parse(read('assets/characters/quy-giap/hero.json'));
 assert.ok(h);assert.equal(h.role,'guardian');assert.equal(j.host.he,'thuy');assert.equal(j.host.archetype,'guardian');
 for(const id of ['quy_giap','quy-giap','hero_splus_quy_giap'])assert.equal(resolveSplusExtraId(id),'hero_splus_quy_giap');
});
test('basic: 80% on the foe facing him, slowed',()=>{
 const e=make(),k=e.events.length;assert.ok(e.act(ME,'basic').ok);const d=hits(e,ME,k);assert.equal(d.length,1);assert.ok(has(e,d[0].targetId,'speedDown'));
});
test('a blow lands 40% now, the shell keeps a quarter of the rest, and what is left comes out in three equal parts',()=>{
 const full=duel('plain')[1],[e,now]=duel('quy_giap');assert.ok(Math.abs(now/full-T.now)<.01,now+'/'+full);assert.equal(waiting(e,ME),T.parts);
 let hp=e.unit(ME).hp;const parts=[];for(let r=2;r<=6;r++){e.beginRound(r);parts.push(hp-e.unit(ME).hp);hp=e.unit(ME).hp;}
 for(const p of parts.slice(0,T.parts))assert.ok(Math.abs(p-full*(1-T.now)*(1-T.keep)/T.parts)<=2,parts.join());assert.deepEqual(parts.slice(T.parts),[0,0]);
 assert.ok(Math.abs(1e6-hp-full*(1-(1-T.now)*T.keep))<=2,'and nothing else is ever paid');assert.equal(waiting(e,ME),0);
});
test('healing pays off the waiting part first, then raises the bar',()=>{
 const [e,now]=duel('quy_giap'),wait=now*(1-T.now)*(1-T.keep)/T.now,hp=e.unit(ME).hp;
 e.heal(ME,ME,wait/2);assert.equal(e.unit(ME).hp,hp,'half the debt is gone, the bar has not moved');assert.ok(waiting(e,ME)>0);
 e.heal(ME,ME,wait/2+now/2);assert.equal(waiting(e,ME),0);assert.ok(Math.abs(e.unit(ME).hp-hp-now/2)<=3);
 for(let r=2;r<=5;r++)e.beginRound(r);assert.ok(Math.abs(e.unit(ME).hp-hp-now/2)<=3,'nothing left to come out');
});
test('the waiting part can finish him off, and a shield does not stop it',()=>{
 const [e]=duel('quy_giap');e.unit(ME).hp=1;e.unit(ME).shield=5e5;e.beginRound(2);assert.ok(e.unit(ME).hp<=0);
});
test('ultimate: three beats, 100% on each living foe, everyone taunted, every teammate under the shell for one round',()=>{
 for(const n of [6,3,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);
  for(let i=0;i<n;i++){const x=d.filter(v=>v.targetId==='2:foe'+i).map(v=>v.amount),sum=x.reduce((a,v)=>a+v,0);assert.equal(x.length,3);x.forEach((v,j)=>assert.ok(Math.abs(v/sum-T.ultShares[j])<.01));assert.ok(has(e,'2:foe'+i,'taunted'));}
  for(const id of ['1:weak','1:strong'])assert.ok(has(e,id,'maiChe'));assert.ok(!has(e,ME,'maiChe'));}
});
test('a teammate under the shell takes two thirds now and the last third slowly; without it, all at once',()=>{
 const hit=shell=>{const e=createSplusCombat({units:[H('quy_giap',1,4),H('plain',1,1),H('foe0',2,1)],rng:()=>.5});e.start();if(shell)assert.ok(e.act(ME,'ultimate').ok);e.unit('2:foe0').statuses=[];const k=e.unit('1:plain').hp;assert.ok(e.act('2:foe0','basic').ok);return [k-e.unit('1:plain').hp,e];};
 const [a]=hit(false),[b,e]=hit(true);assert.ok(a>0&&Math.abs(b/a-(1-T.share))<.01,b+'/'+a);assert.equal(waiting(e,'1:plain'),T.parts);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/quy-giap/hero.json')),vfx=JSON.parse(read('assets/vfx/quy-giap/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic))&&k.basic.desc.includes(pc(T.slow)+' Tốc'));assert.ok(k.ultimate.desc.includes(pc(T.ultPower))&&k.ultimate.desc.includes('một phần ba')&&Math.abs(T.share-1/3)<1e-9);
 assert.ok(k.passive.desc.includes(pc(T.now))&&k.passive.desc.includes(pc(1-T.now))&&k.passive.desc.includes('một phần tư')&&T.keep===.25&&k.passive.desc.includes(T.parts+' hiệp'));assert.ok(Math.abs(T.ultShares.reduce((x,y)=>x+y)-1)<1e-9);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_quy_giap;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=5);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).flatMap(e=>e.sfx||[])])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("quy_giap:{hero:'assets/audio/voice-quy-giap-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-quy-giap-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/quy-giap\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
