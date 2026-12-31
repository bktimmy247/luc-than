// Diêm Nương (tạo hình chủ dự án duyệt 29/12/2026): Hất Cào Muối, Nắng Rút Biển Cạn, nội tại Xát Muối.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:diem_nuong';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('diem_nuong',1,4,o.me),H('pal',1,3),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const DIEM_NUONG=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const ail=(e,i,...types)=>types.forEach(type=>assert.ok(e.addStatus('1:pal','2:foe'+i,{type,power:.1,turns:2,polarity:'debuff'}),type));
const left=(e,i,type)=>e.hud('2:foe'+i).find(x=>x.type===type)?.remainingRounds;

test('registered as a Water marksman, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_diem_nuong,j=JSON.parse(read('assets/characters/diem-nuong/hero.json'));
 assert.ok(h);assert.equal(h.role,'marksman');assert.equal(j.host.he,'thuy');assert.equal(j.host.archetype,'marksman');
 for(const id of ['diem_nuong','diem-nuong','hero_splus_diem_nuong'])assert.equal(resolveSplusExtraId(id),'hero_splus_diem_nuong');
});
test('basic: 100% on the foe with the most harmful effects, the one facing her while nobody has any',()=>{
 const go=e=>{const k=e.events.length;assert.ok(e.act(ME,'basic').ok);const d=hits(e,ME,k);assert.equal(d.length,1);return d[0];};
 const a=go(make());assert.equal(a.targetId,'2:foe1');
 const e=make();ail(e,5,'attackDown','speedDown');ail(e,0,'speedDown');const b=go(e);assert.equal(b.targetId,'2:foe5');
 assert.ok(Math.abs(b.amount/a.amount-(1+2*T.salt))<.01,b.amount/a.amount);
});
test('salt: 8% more for each harmful effect, five at most, on the ultimate as well; a boon on the foe does not count',()=>{
 const one=(...types)=>{const e=make(2);ail(e,1,...types);e.addStatus('2:foe1','2:foe1',{type:'attackUp',power:.1,turns:2,polarity:'buff'});const k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);const s=i=>d.filter(x=>x.targetId==='2:foe'+i).reduce((v,x)=>v+x.amount,0);return s(1)/s(0);};
 assert.ok(Math.abs(one()-1)<.01);assert.ok(Math.abs(one('attackDown','speedDown','healDown')-(1+3*T.salt))<.01);
 assert.ok(Math.abs(one('attackDown','speedDown','healDown','critDown','resistDown','damageDown','moveSlow')-(1+T.saltMax*T.salt))<.01);
});
test('basic keeps bleeding effects and lowered stats one round longer, and never a lock on their turn',()=>{
 const e=make(2);ail(e,1,'speedDown','attackDown','burn','stun','silence');const was=Object.fromEntries(['speedDown','attackDown','burn','stun','silence'].map(t=>[t,left(e,1,t)]));
 assert.ok(e.act(ME,'basic').ok);for(const t of ['speedDown','attackDown','burn'])assert.equal(left(e,1,t),was[t]+T.extend,t);for(const t of ['stun','silence'])assert.equal(left(e,1,t),was[t],t);
});
test('ultimate: three beats on every foe, 200% in all, so the total follows the foes still standing',()=>{
 const run=n=>{const e=make(n);const k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);return Array.from({length:n},(_,i)=>d.filter(x=>x.targetId==='2:foe'+i).map(x=>x.amount));};
 const six=run(6),one=run(1),sum=b=>b.flat().reduce((a,v)=>a+v,0);assert.ok(six.every(x=>x.length===T.ultShares.length));assert.ok(Math.abs(sum(six)/sum(one)-6)<.01);
 assert.equal(T.ultPower,2);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b)-1)<1e-9);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/diem-nuong/hero.json')),vfx=JSON.parse(read('assets/vfx/diem-nuong/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.basic.desc.includes('thêm '+T.extend+' hiệp'));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));
 assert.ok(k.passive.desc.includes(pc(T.salt))&&k.passive.desc.includes('nhiều nhất '+T.saltMax));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_diem_nuong;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=6);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('she stays at range: the basic throws salt in the same action, no dash and no delayed hit',()=>{
 assert.equal(acts.basic.lunge,undefined);assert.equal(acts.basic.projectile.vfx,'vfx-shot');assert.ok(acts.basic.hits.every(h=>h<acts.basic.recovery));
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("diem_nuong:{hero:'assets/audio/voice-diem-nuong-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-diem-nuong-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of her that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/diem-nuong\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
