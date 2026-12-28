// Dạ Hỏa Phu Trạm (ý tưởng chủ dự án duyệt 27/12/2026): Tiếp Đuốc, Thiên Lý Truyền Hỏa, nội tại Lửa Không Được Tắt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {tickMixedStatuses} from '../src/domain/combat/mixed-status-tick.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e5,maxHp:1e5,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:phu_tram',A='1:ally_a',B='1:ally_b',F='2:foe';
const make=(o={})=>{const queue=[],e=createSplusCombat({units:[H('phu_tram',1,0,o.me),...(o.alone?[]:[H('ally_a',1,1,{atk:900,...o.a}),H('ally_b',1,2,{atk:1500,...o.b})]),H('foe',2,0,o.foe),H('foe2',2,1)],rng:()=>.5,onEvent:x=>{if(x.type==='extraTurn')queue.unshift(x.sourceId);}});e.start();e.queue=queue;return e;};
const torch=e=>['phu_tram','ally_a','ally_b'].map(k=>e.unit('1:'+k)).filter(u=>u?.statuses.some(s=>s.type==='duoc')).map(u=>u.id),hits=(e,id,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===id);

test('registered as a Fire support, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phu_tram,j=JSON.parse(read('assets/characters/phu-tram/hero.json'));
 assert.ok(h);assert.equal(h.element,'fire');assert.equal(j.host.he,'hoa');assert.equal(j.host.archetype,'support');
 for(const id of ['phu_tram','phu-tram','hero_splus_phu_tram'])assert.equal(resolveSplusExtraId(id),'hero_splus_phu_tram');
});
test('basic: one hit, then the torch goes to the teammate with the highest attack, +15 percent',()=>{
 const e=make(),before=e.stat(B,'atk');assert.ok(e.act(ME,'basic',F).ok);
 assert.equal(hits(e,ME).length,1);assert.deepEqual(torch(e),[B]);assert.ok(Math.abs(e.stat(B,'atk')/before-1.15)<1e-9);
});
test('one torch per team: it moves when someone else is stronger, and its own bonus does not keep it in place',()=>{
 const e=make();e.act(ME,'basic',F);e.unit(A).atk=1600;e.act(ME,'basic',F);assert.deepEqual(torch(e),[A]);
});
test('the torch burns for two rounds and the courier is 10 percent faster while someone holds it',()=>{
 const e=make(),slow=e.stat(ME,'speed');e.act(ME,'basic',F);assert.ok(Math.abs(e.stat(ME,'speed')/slow-1.1)<1e-9);
 e.beginRound(2);assert.deepEqual(torch(e),[B]);e.beginRound(3);assert.deepEqual(torch(e),[]);assert.equal(e.stat(ME,'speed'),slow);
});
test('the bearer falls: the torch jumps to the next strongest teammate',()=>{
 const e=make({b:{hp:1}});e.act(ME,'basic',F);assert.deepEqual(torch(e),[B]);e.act(F,'basic',B);
 if(e.unit(B).hp>0)e.damage(e.unit(F),e.unit(B),{raw:1e6,type:'true'});
 assert.equal(e.unit(B).hp,0);assert.deepEqual(torch(e),[A]);assert.equal(e.events.findLast(x=>x.type==='duocTrao').fromId,B);
});
test('ultimate: three hits on every foe, 25 30 45 percent, then the bearer gets one more turn',()=>{
 const e=make(),n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);
 for(const id of [F,'2:foe2']){const d=hits(e,ME,n).filter(x=>x.targetId===id).map(x=>x.amount);assert.equal(d.length,3);assert.ok(Math.abs(d[2]/d[0]-45/25)<.05,String(d));}
 assert.deepEqual(torch(e),[B],'nobody held it, so it is handed over first');assert.deepEqual(e.queue,[B]);
});
test('the gifted turn is a basic attack only, even with a full rage bar, and it ends there',()=>{
 const e=make();e.act(ME,'ultimate');e.beginTurn(B);
 assert.equal(e.giftedTurn(e.unit(B)),true);assert.equal(e.chooseAction(B),'basic');assert.equal(e.canUse(B,'ultimate'),false);assert.ok(e.act(B,'basic',F).ok);
 e.beginTurn(A);assert.equal(e.giftedTurn(e.unit(B)),false);assert.equal(e.canUse(B,'ultimate'),true);assert.equal(e.canUse(A,'ultimate'),true);
});
test('nothing ticks on a gifted turn: turn-counted effects keep their length',()=>{
 const e=make(),count=()=>e.unit(B).statuses.find(s=>s.type==='meHoac'||s.remainingTurns!=null)?.remainingTurns;
 e.unit(B).statuses.push({type:'dinhDat',splus:true,polarity:'debuff',power:0,stacks:1,remainingTurns:2,sourceId:F});e.act(ME,'ultimate');
 e.beginTurn(B);assert.deepEqual(tickMixedStatuses(e.unit(B),{tickStatuses:()=>assert.fail('legacy tick')},e),[]);e.consumeTurnStatuses(B);assert.equal(count(),2);
 e.beginTurn(B);e.consumeTurnStatuses(B);assert.equal(count(),1,'his own turn counts as before');
});
test('one gift a round, none to a teammate who cannot attack, none when he is alone',()=>{
 const e=make();e.act(ME,'ultimate');e.unit(ME).energy=100;e.act(ME,'ultimate');assert.equal(e.queue.length,1);
 e.beginRound(2);e.unit(ME).energy=100;e.act(ME,'ultimate');assert.equal(e.queue.length,2);
 const s=make();s.act(ME,'basic',F);s.unit(B).statuses.push({type:'stun',splus:true,polarity:'debuff',stacks:1,expiresRound:3,sourceId:F});s.act(ME,'ultimate');assert.equal(s.queue.length,0);
 const l=make({alone:true});assert.ok(l.act(ME,'basic',F).ok);assert.ok(l.act(ME,'ultimate').ok);assert.equal(l.queue.length,0);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/phu-tram/hero.json')),vfx=JSON.parse(read('assets/vfx/phu-tram/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const PHU_TRAM=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const v of [pc(T.basic),pc(T.torch),T.turns+' hiệp'])assert.ok(k.basic.desc.includes(v),v);assert.ok(k.ultimate.desc.includes(pc(T.ult)));assert.ok(k.passive.desc.includes(pc(T.haste)));
 assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b,0)-1)<1e-9);assert.equal(T.ultShares.length,acts.ultimate.hits.length);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phu_tram;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged',()=>{
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=8);for(const id of named)assert.ok(vfx[id],id);
 const cues=[...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)];
 for(const cue of cues)assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the bearer is seen holding the torch, and the runtime skips the ticks of a gifted turn',()=>{
 assert.equal(hero.battle.perch.status,'duoc');assert.ok(hero.battle.events.duocTrao&&hero.battle.events.duocLuot);assert.match(read('battle.html'),/combat\.giftedTurn\?\.\(unit\)/);
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(1,3),16)<160,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("phu_tram:{hero:'assets/audio/voice-phu-tram-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-phu-tram-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/phu-tram\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
