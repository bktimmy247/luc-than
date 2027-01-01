// Bạch Từ (tạo hình chủ dự án duyệt 01/01/2027): Cánh Tay Sứ, Nghìn Mảnh Một Thân, nội tại Vết Nứt Vá Vàng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:bach_tu',PAL='1:pal',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('bach_tu',1,0,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME),st=(e,id,type)=>e.unit(id).statuses.find(s=>s.type===type);
const T=vm.runInNewContext('('+/const BACH_TU=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%';

test('registered with the same element and role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_bach_tu,j=JSON.parse(read('assets/characters/bach-tu/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(j.host.he,'tho');assert.equal(h.role,'duelist');
 for(const id of ['bach_tu','bach-tu','hero_splus_bach_tu'])assert.equal(resolveSplusExtraId(id),'hero_splus_bach_tu');
});
test('passive: every 18% of her life lost leaves one golden seam, four at most, each raising her attack',()=>{
 const e=make(6,{me:{hp:5000,maxHp:5000,def:0}}),seam=()=>e.hud(ME).find(x=>x.id==='vaVang')?.stacks||0,a0=e.stat(ME,'atk');assert.equal(seam(),0);
 for(let r=0;r<12&&seam()<1&&e.unit(ME).hp>0;r++)e.act('2:foe'+r%6,'basic',ME);assert.ok(seam()>=1);assert.ok(e.stat(ME,'atk')>a0);assert.ok(seam()<=T.seamMax);
});
test('ultimate: she mends herself as she is made whole again: clean, healed, one more seam',()=>{
 const e=make(6,{me:{hp:4e5}}),hp=e.unit(ME).hp;e.act(ME,'ultimate');assert.ok(Math.abs(e.unit(ME).hp-hp-T.mend*1e6)<=1e6*.02,String(e.unit(ME).hp-hp));assert.equal(e.hud(ME).find(x=>x.id==='vaVang').stacks,1);
});
test('basic: the blade bites harder with every seam',()=>{
 const e=make(),n=e.events.length;e.act(ME,'basic',F);const a=hits(e,n)[0].amount;e.act(ME,'ultimate');const m=e.events.length;e.act(ME,'basic',F);assert.ok(hits(e,m)[0].amount>a);
});
test('the numbers in the texts are the numbers of the engine',()=>{const k=JSON.parse(read('assets/characters/bach-tu/hero.json')).kit;assert.ok(k.passive.desc.includes(pc(T.step))&&k.passive.desc.includes(pc(T.seam))&&k.basic.desc.includes(pc(T.basic))&&k.basic.desc.includes(pc(T.shard))&&k.ultimate.desc.includes(pc(T.ultPower))&&k.ultimate.desc.includes(pc(T.mend)));});
test('ultimate: every foe takes the same total whatever the size of the team',()=>{
 const sum=[];for(const n of [6,3,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,k);assert.equal(d.length,n*T.ultShares.length);sum.push(d.filter(x=>x.targetId===F).reduce((a,x)=>a+x.amount,0));}
 assert.ok(Math.max(...sum)-Math.min(...sum)<=2,sum.join());
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/bach-tu/hero.json')),vfx=JSON.parse(read('assets/vfx/bach-tu/provenance.json')).clips,acts=hero.battle.actions,U=acts.ultimate,A=U.acting;
test('the texts of the hero entry and hero.json are the same',()=>{
 const k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_bach_tu;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every hit of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(U.hits.length,T.ultShares.length);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b,0)-1)<1e-9);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.deepEqual([...named].sort(),['vfx-atk-manh','vfx-ult-cuon','vfx-ult-loc','vfx-ult-no']);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages?.length?c.pages:[c])assert.ok((p.atlasWidth||p.cols*c.cellW)*(p.atlasHeight||p.rows*c.cellH)*4<=12*2**20,k+' fits one page');
});
test('she is the storm: her body is gone from the shatter until the shards are one again',()=>{
 const gone=A.keys.find(k=>k.a===0),back=A.keys.find(k=>k.at>gone.at&&k.a===1);assert.ok(gone.at<U.hits[0]&&back.at>U.hits[2]&&back.at<U.hits[3]);
 assert.ok(A.props.filter(p=>p.vfx==='vfx-ult-loc').every(p=>p.rig&&p.solo));const cuon=A.props.find(p=>p.vfx==='vfx-ult-cuon');assert.deepEqual(cuon.keys.map(k=>k.ref).filter(r=>/^foe\d/.test(r)).sort(),['foe0','foe1','foe2','foe3','foe4','foe5']);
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
 assert.ok(read('index.html').includes("bach_tu:{hero:'assets/audio/voice-bach-tu-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-bach-tu-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/bach-tu\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/bach-tu/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['bach-tu'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
