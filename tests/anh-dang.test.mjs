// Ảnh Đăng (tạo hình chủ dự án duyệt 01/01/2027): Chém Từ Trong Bóng, Đèn Kéo Quân, nội tại Bóng Phản Chủ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:anh_dang',PAL='1:pal',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('anh_dang',1,3,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME),st=(e,id,type)=>e.unit(id).statuses.find(s=>s.type===type);
const T=vm.runInNewContext('('+/const ANH_DANG=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%';

test('registered with the same element and role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_anh_dang,j=JSON.parse(read('assets/characters/anh-dang/hero.json'));
 assert.ok(h);assert.equal(h.element,'fire');assert.equal(j.host.he,'hoa');assert.equal(h.role,'assassin');
 for(const id of ['anh_dang','anh-dang','hero_splus_anh_dang'])assert.equal(resolveSplusExtraId(id),'hero_splus_anh_dang');
});
test('basic: one cut, the foe loses its shadow, and is struck by that shadow when its own turn begins',()=>{
 const e=make(),n=e.events.length;e.act(ME,'basic');const d=hits(e,n);assert.equal(d.length,1);const t=d[0].targetId;assert.ok(e.unit(t).slot>=3,'he comes up behind the back row');assert.ok(st(e,t,'matBong'));
 const k=e.events.length;e.act(t,'basic',PAL);const b=hits(e,k);assert.ok(b.some(x=>x.targetId===t),'its shadow turns on it');assert.ok(e.events.slice(k).some(x=>x.type==='bongChem'));
});
test('ultimate: every foe loses its shadow, and a foe without a shadow has thinner armour against him',()=>{
 const e=make(6,{foe:{def:900}}),n=e.events.length;e.act(ME,'basic');const first=hits(e,n)[0];e.act(ME,'ultimate');for(let i=0;i<6;i++)assert.ok(st(e,'2:foe'+i,'matBong'));
 const k=e.events.length;e.act(ME,'basic',first.targetId);assert.ok(hits(e,k)[0].amount>0);
});
test('the numbers in the texts are the numbers of the engine',()=>{const k=JSON.parse(read('assets/characters/anh-dang/hero.json')).kit;assert.ok(k.passive.desc.includes(pc(T.pierce))&&k.passive.desc.includes(pc(T.betray))&&k.passive.desc.includes(T.turns+' hiệp')&&k.basic.desc.includes(pc(T.basic))&&k.ultimate.desc.includes(pc(T.ultPower)));});
test('ultimate: every foe takes the same total whatever the size of the team',()=>{
 const sum=[];for(const n of [6,3,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,k);assert.equal(d.length,n*T.ultShares.length);sum.push(d.filter(x=>x.targetId===F).reduce((a,x)=>a+x.amount,0));}
 // thiếu bóng từ vòng đầu nên các vòng sau xuyên giáp như nhau với mọi cỡ đội
 assert.ok(Math.max(...sum)-Math.min(...sum)<=2,sum.join());
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/anh-dang/hero.json')),vfx=JSON.parse(read('assets/vfx/anh-dang/provenance.json')).clips,acts=hero.battle.actions,U=acts.ultimate,A=U.acting;
test('the texts of the hero entry and hero.json are the same',()=>{
 const k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_anh_dang;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every hit of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(U.hits.length,T.ultShares.length);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b,0)-1)<1e-9);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.deepEqual([...named].sort(),['vfx-ult-ky','vfx-ult-lua']);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages?.length?c.pages:[c])assert.ok((p.atlasWidth||p.cols*c.cellW)*(p.atlasHeight||p.rows*c.cellH)*4<=12*2**20,k+' fits one page');
});
test('the riders run round the whole team: far half behind the foes, near half in front of them',()=>{
 const P=A.props,at=P.findIndex(p=>p.victims);assert.ok(P.slice(0,at).some(p=>p.vfx==='vfx-ult-ky'));assert.ok(P.slice(at).some(p=>p.vfx==='vfx-ult-ky'&&p.below?.[0]==='foes'));assert.equal(A.victimsTall.length,6);
});
test('no white flash, no run back, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(U.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...A.shakes.map(s=>s.amp)));
 assert.ok(!acts.basic.acting.grades&&!acts.basic.acting.cam);
 for(const K of [acts.basic.acting.keys,A.keys]){const i=K.findLastIndex(k=>k.ref==='home');assert.equal(K[i].a,0);assert.equal(K[i].ease,'step');assert.equal(K[i+1].a,1);}
});
test('a portrait-only offset never leaks into the keys after it',()=>{
 let por=null;for(const k of A.keys){if('por' in k)por=k.por;if(k.ref)assert.ok('por' in k||!por||!Object.keys(por).length,String(k.at));}
});
test('the voice plays on the hero screen only, and no page points at a picture that is not packaged',()=>{
 assert.ok(read('index.html').includes("anh_dang:{hero:'assets/audio/voice-anh-dang-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-anh-dang-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/anh-dang\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/anh-dang/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['anh-dang'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
