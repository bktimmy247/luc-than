// Bù Nhìn (tạo hình chủ dự án duyệt 29/12/2026): Vung Sào Đuổi Quạ, Đồng Không Một Bóng, nội tại Đứng Thay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES,SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES];
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:bu_nhin',PAL='1:pal',K='2:kim_tien';
// kim_tien đánh một địch hàng sau; pal đứng đúng chỗ đó và còn 30% máu
const make=(o={})=>{const e=createSplusCombat({catalog,units:[H('bu_nhin',1,0,o.me),H('mate',1,1),H('pal',1,4,{hp:o.hp??3e5}),H('kim_tien',2,3),...Array.from({length:3},(_,i)=>H('foe'+i,2,i))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const go=(e,id,kind='basic')=>{const n=e.events.length;assert.ok(e.act(id,kind).ok);return e.events.slice(n);};
const T=vm.runInNewContext('('+/const BU_NHIN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const straw=(e,id)=>e.unit(id).statuses.some(s=>s.type==='hinhRom');

test('passive: a single-target blow meant for a teammate under half health lands on him, at 70%',()=>{
 const e=make();assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[ME]);assert.deepEqual({...e.standIn(K,'basic')},{keeper:ME,ally:PAL});
 const ev=go(e,K),d=ev.filter(x=>x.type==='damage'&&x.sourceId===K);assert.equal(d.length,1);assert.equal(d[0].targetId,ME);assert.equal(e.unit(PAL).hp,3e5);
 assert.equal(ev.filter(x=>x.type==='dungThay').length,1);
 const p=make({hp:6e5});const full=go(p,K).find(x=>x.type==='damage'&&x.sourceId===K);assert.equal(full.targetId,PAL);
 assert.ok(Math.abs(d[0].amount/full.amount-T.take)<.01,d[0].amount/full.amount);
});
test('passive: once a round, and it comes back the next round',()=>{
 const e=make();go(e,K);assert.equal(e.standIn(K,'basic'),null);assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[PAL]);
 e.beginRound(2);assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[ME]);
});
test('passive: a healthy teammate, a taunt, a frozen or fallen Bù Nhìn: nobody steps in',()=>{
 assert.deepEqual(make({hp:5e5}).targets(K,'basic').map(t=>t.id),[PAL]);
 const a=make();a.addStatus(PAL,K,{type:'taunted',turns:1,polarity:'debuff'});assert.deepEqual(a.targets(K,'basic').map(t=>t.id),[PAL]);
 const z=make();z.addStatus(K,ME,{type:'timeFreeze',turns:1});assert.deepEqual(z.targets(K,'basic').map(t=>t.id),[PAL]);
 const d=make();const u=d.unit(ME);u.hp=0;u.dead=true;assert.deepEqual(d.targets(K,'basic').map(t=>t.id),[PAL]);
});
test('passive: a team-wide blow goes past him, and he takes his own share in full',()=>{
 const e=createSplusCombat({catalog,units:[H('bu_nhin',1,0),H('pal',1,4,{hp:3e5}),H('diem_nuong',2,3)],rng:()=>.5});e.start();
 assert.equal(e.targets('2:diem_nuong','ultimate').length,2);const d=hits(e,'2:diem_nuong',(go(e,'2:diem_nuong','ultimate'),0));
 const sum=id=>d.filter(x=>x.targetId===id).reduce((v,x)=>v+x.amount,0);assert.ok(Math.abs(sum(ME)/sum(PAL)-1)<.01);
});
test('basic: 80% and 10% less attack for a round',()=>{
 const e=make();const ev=go(e,ME);const d=ev.filter(x=>x.type==='damage'&&x.sourceId===ME);assert.equal(d.length,1);
 const s=e.unit(d[0].targetId).statuses.find(x=>x.type==='attackDown');assert.ok(s);assert.equal(s.power,T.weak);assert.equal(T.basic,.8);
});
test('ultimate: five beats on every foe, half of what a damage hero does, and every foe is taunted',()=>{
 const e=make();const d=go(e,ME,'ultimate').filter(x=>x.type==='damage'&&x.sourceId===ME);assert.equal(d.length,4*T.ultShares.length);
 assert.equal(T.ultPower,1);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b)-1)<1e-9);assert.ok(T.slam<T.ultShares.length);
 for(const id of [K,'2:foe0','2:foe1','2:foe2'])assert.ok(e.unit(id).statuses.some(s=>s.type==='taunted'),id);
});
test('ultimate: each teammate gets one straw double, which takes the next single-target blow whole',()=>{
 const e=make({hp:6e5});go(e,ME,'ultimate');assert.ok(straw(e,PAL)&&straw(e,'1:mate'));assert.ok(!straw(e,ME));e.cleanse(K);e.unit(K).statuses.length=0;
 const ev=go(e,K);assert.equal(e.unit(PAL).hp,6e5);assert.ok(ev.some(x=>x.type==='blockedHit'&&x.targetId===PAL&&x.iconId==='hinhRom'));assert.ok(!straw(e,PAL)&&straw(e,'1:mate'));
 go(e,K);assert.ok(e.unit(PAL).hp<6e5);
});
test('straw doubles let a team-wide blow through and stay for the next single one',()=>{
 const e=createSplusCombat({catalog,units:[H('bu_nhin',1,0),H('pal',1,4),H('diem_nuong',2,3)],rng:()=>.5});e.start();go(e,ME,'ultimate');e.unit('2:diem_nuong').statuses.length=0;go(e,'2:diem_nuong','ultimate');
 assert.ok(e.unit(PAL).hp<1e6);assert.ok(straw(e,PAL));
});

test('registered as a Wood guardian, HP-heavy, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_bu_nhin,j=JSON.parse(read('assets/characters/bu-nhin/hero.json'));
 assert.ok(h);assert.equal(h.role,'guardian');assert.equal(j.host.he,'moc');assert.equal(j.host.archetype,'guardian');assert.ok(j.host.stats.hp>=1800);
 for(const id of ['bu_nhin','bu-nhin','hero_splus_bu_nhin'])assert.equal(resolveSplusExtraId(id),'hero_splus_bu_nhin');
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/bu-nhin/hero.json')),vfx=JSON.parse(read('assets/vfx/bu-nhin/provenance.json')).clips,acts=hero.battle.actions,page=read('battle.html');
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic))&&k.basic.desc.includes(pc(T.weak)));assert.ok(k.ultimate.desc.includes(pc(T.ultPower))&&k.ultimate.desc.includes('khiêu khích '+T.taunt+' hiệp')&&k.ultimate.desc.includes(T.straw+' lượt'));
 assert.ok(k.passive.desc.includes(pc(T.under))&&k.passive.desc.includes(pc(T.take)));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_bu_nhin;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=7);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the page walks him in front of the ally before the blow and home after it',async()=>{
 const src=page.slice(page.indexOf('/* STAND_IN_V1 */'),page.indexOf('/* STAND_IN_END */'));assert.ok(src.length>200);assert.ok(page.includes("return typeof standInPlay!=='undefined'?standInPlay(actor,action,play):play();"));
 const U=(id,team,x)=>({id,team,x,y:600,hp:10,homeAnchor:{x,y:600}}),run=async(team,dead)=>{
  const k=U('k',team,300),a=U('a',team,500),foe=U('f',team==='enemy'?'player':'enemy',900),units=[k,a,foe],seen=[];
  const box=vm.createContext({state:{battleId:1},units,TEAM_ENEMY:'enemy',Math,Number,performance:{now:()=>0},authoredMotions:new Map(),authoredSpeed:()=>1,isAuthoredHero:()=>true,getUnit:id=>units.find(u=>u.id===id),battleCharacterBody:()=>({height:200}),
   splusCombat:()=>({standIn:id=>id==='f'?{keeper:'k',ally:'a'}:null}),tweenUnit:async(u,x,y)=>{u.x=x;u.y=y;return true;}});
  vm.runInContext(src+';this.play=standInPlay;',box);await box.play(foe,'basic',async()=>{seen.push(k.x);if(dead)k.hp=0;});return {k,at:seen[0],box,units};};
 const mine=await run('player');assert.ok(mine.at>560&&mine.at<700,'between his ally and the enemy');assert.equal(mine.k.x,300);
 const foe=await run('enemy');assert.ok(foe.at<440&&foe.at>300,'mirrored on the other side');assert.equal(foe.k.x,300);
 const fell=await run('player',true);assert.ok(fell.k.x>560,'he falls where he stood in');fell.k.hp=5;await fell.box.play(fell.k,'basic',async()=>{});assert.equal(fell.k.x,300,'and is back on his square once revived');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("bu_nhin:{hero:'assets/audio/voice-bu-nhin-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-bu-nhin-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/bu-nhin\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});

test('the giant is staged twice, once for each field, and the page draws only the one for the field it is on', () => {
  const acting = JSON.parse(readFileSync('assets/characters/bu-nhin/hero.json', 'utf8')).battle.actions.ultimate.acting;
  for (const vfx of ['vfx-ult-bunhin', 'vfx-ult-tay']) assert.deepEqual(acting.props.filter(p => p.vfx === vfx).map(p => p.field).sort(), ['tall', 'wide']);
  assert.match(readFileSync('src/runtime/ult-acting.js', 'utf8'), /if\(P\.field&&\(P\.field==='wide'\)!==!!p\.stage\.wide\)return;/);
});
