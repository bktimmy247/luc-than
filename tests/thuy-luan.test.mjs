// Thủy Luân Sơn Nữ (ý tưởng chủ dự án duyệt 27/12/2026): Múc Đầy Đổ Vơi, Bình Thủy Tương Phùng, nội tại Nước Chảy Chỗ Trũng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e4,maxHp:1e4,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(o={})=>{const e=createSplusCombat({units:[H('thuy_luan',1,3,o.me),H('a',1,0,o.a),H('b',1,1,o.b),H('c',1,2,o.c),H('foe',2,0)],rng:()=>.5});e.start();return e;};
const ME='1:thuy_luan',rows=(e,type,from=0)=>e.events.slice(from).filter(x=>x.type===type&&x.sourceId===ME).map(x=>[x.targetId,x.amount]);
const heals=(e,n)=>rows(e,'heal',n),scoops=(e,n)=>rows(e,'mucNuoc',n),harm=e=>e.events.filter(x=>x.type==='damage').length;

test('registered as a Water healer, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_thuy_luan,j=JSON.parse(read('assets/characters/thuy-luan/hero.json'));
 assert.ok(h);assert.equal(h.element,'water');assert.equal(h.role,'healer');assert.equal(j.host.archetype,'healer');assert.equal(j.host.he,'thuy');
 for(const id of ['thuy_luan','thuy-luan','hero_splus_thuy_luan'])assert.equal(resolveSplusExtraId(id),'hero_splus_thuy_luan');
});
test('basic: scoops 8% max HP from the fullest ally and pours twice as much on the emptiest',()=>{
 const e=make({a:{hp:4000},b:{hp:9000},me:{hp:8000},c:{hp:8000}});
 assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a']);assert.ok(e.act(ME,'basic','2:foe').ok);
 assert.deepEqual(scoops(e),[['1:b',800]]);assert.deepEqual(heals(e),[['1:a',1600]]);
 assert.equal(e.unit('1:b').hp,8200);assert.equal(e.unit('1:a').hp,5600);assert.equal(harm(e),0,'the scoop is not damage');
});
test('basic: never pours more than 170% ATK, and takes no more than it can pour',()=>{
 const e=make({a:{hp:4000},b:{hp:2e4,maxHp:2e4},c:{hp:9000},me:{hp:9000}});e.act(ME,'basic');assert.deepEqual(scoops(e),[['1:b',850]]);assert.deepEqual(heals(e),[['1:a',1700]]);
 const f=make({a:{hp:9400}});f.act(ME,'basic');assert.ok(scoops(f).every(([,v])=>v<=300),'only 600 is missing, so 300 is enough');
});
test('basic: nobody above half to scoop from: the wheel gives 100% ATK by itself',()=>{
 const e=make({a:{hp:2000},b:{hp:5000},c:{hp:4500},me:{hp:5000}});e.act(ME,'basic');assert.deepEqual(scoops(e),[]);assert.deepEqual(heals(e),[['1:a',1000]]);
});
test('ultimate: levels the team to its mean share of HP, nobody loses over 20%, then all get 100% ATK',()=>{
 const e=make({a:{hp:2000},b:{hp:1e4},c:{hp:6000},me:{hp:6000}});assert.equal(e.targets(ME,'ultimate').length,4);
 assert.ok(e.act(ME,'ultimate').ok);assert.deepEqual(scoops(e),[['1:b',2000]],'mean is 60%, he only gives 20%');
 assert.deepEqual(Object.fromEntries(['1:a','1:b','1:c',ME].map(i=>[i,e.unit(i).hp])),{'1:a':7000,'1:b':9000,'1:c':7000,[ME]:7000});assert.equal(harm(e),0);
});
test('ultimate: the fallen are neither counted nor brought back',()=>{
 const e=make({a:{hp:2000},c:{hp:6000},me:{hp:4000}});e.unit('1:b').hp=0;e.act(ME,'ultimate');assert.equal(e.unit('1:b').hp,0);assert.equal(e.unit('1:a').hp,5000,'mean of the three standing is 40%');
});
test('passive: a gap over 30% sends 50% ATK to the lowest at the start of a round, a smaller one does not',()=>{
 const e=make();e.unit('1:a').hp=6900;let n=e.events.length;e.beginRound(2);assert.deepEqual(heals(e,n),[['1:a',500]]);
 const f=make();f.unit('1:a').hp=7000;n=f.events.length;f.beginRound(2);assert.deepEqual(heals(f,n),[]);
});
test('a taunting foe cannot pull the ladle over; charmed, she splashes a teammate and heals nobody',()=>{
 const e=make();e.unit(ME).statuses.push({type:'taunted',id:'t',sourceId:'2:foe',polarity:'debuff',expiresRound:9});
 for(const k of ['basic','ultimate'])assert.ok(e.targets(ME,k).every(t=>t.team===1),k);
 const c=make();c.addStatus('2:foe',ME,{type:'meHoac',turns:1,polarity:'debuff'});c.act(ME,'basic');assert.deepEqual(heals(c),[]);assert.deepEqual(scoops(c),[]);assert.equal(c.events.filter(x=>x.type==='damage'&&x.sourceId===ME).length,1);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/thuy-luan/hero.json')),vfx=JSON.parse(read('assets/vfx/thuy-luan/provenance.json')).clips,acts=hero.battle.actions,html=read('battle.html');
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const THUY_LUAN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const [d,v] of [[k.basic.desc,[T.scoop,T.above,T.cap,T.own]],[k.ultimate.desc,[T.level,T.ult]],[k.passive.desc,[T.gap,T.trickle]]])for(const x of v)assert.ok(d.includes(pc(x)),pc(x));assert.equal(T.pour,2);assert.match(k.basic.desc,/gấp đôi/);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_thuy_luan;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged',()=>{
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=6);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('she hurts nobody on screen: no flash, no shake, no throw on her own team',()=>{
 const u=acts.ultimate;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.cinematic.impact.shake,0);assert.equal(u.hits.length,2);assert.equal(hero.kit.ultimate.fx.target,'aoe_ally');assert.equal(acts.basic.feel,false);
 for(const k of ['victim','victims','victimAll','vtint','vflash','shakes'])assert.equal(u.acting[k],undefined,k);
});
test('her heals have a look of their own: a bucket tips over the head',()=>{
 assert.equal(hero.battle.healRite,'pour');for(const s of ['Back','Front'])assert.match(html,new RegExp(`style==='pour'\\)return drawBattleHealPour${s}`));
});
test('a water lotus opens under whoever she heals: back half behind the hero, near petals over the feet, and the "+" stays',()=>{
 const B=hero.battle.healBloom,b=vfx[B.vfx],f=vfx[B.front];assert.ok(b&&f);assert.equal(b.frames,f.frames);assert.equal(b.frameMs,f.frameMs);assert.equal(b.cellW,f.cellW);assert.equal(b.pivot,f.pivot);
 assert.equal(b.cellH-b.foot,f.cellH-f.foot,'both halves end on the same line below the sole');assert.ok(B.open<b.frames*b.frameMs&&B.ms>=b.frames*b.frameMs);
 for(const k of ['basic','ultimate','other'])assert.equal(typeof B.at[k],'number',k);
 const back=/function drawBattleHealPourBack[\s\S]*?\n  }/.exec(html)[0],front=/function drawBattleHealPourFront[\s\S]*?\n  }/.exec(html)[0];
 assert.match(back,/drawBattleHealBloom\(context,f,false\)/);assert.match(front,/drawBattleHealBloom\(context,f,true\)/);assert.match(front,/drawBattleHealCross/);
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("thuy_luan:{hero:'assets/audio/voice-thuy-luan-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-thuy-luan-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
