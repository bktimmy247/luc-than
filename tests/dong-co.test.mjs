// Đồng Cổ (tạo hình chủ dự án duyệt 01/01/2027): Đấm Dội Vòng Đồng, Ba Nhịp Giậm Trống, nội tại Mặt Trống Dội Âm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:dong_co',PAL='1:pal',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('dong_co',1,0,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME),st=(e,id,type)=>e.unit(id).statuses.find(s=>s.type===type);
const T=vm.runInNewContext('('+/const DONG_CO=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%';

test('registered with the same element and role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_dong_co,j=JSON.parse(read('assets/characters/dong-co/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(j.host.he,'kim');assert.equal(h.role,'guardian');
 for(const id of ['dong_co','dong-co','hero_splus_dong_co'])assert.equal(resolveSplusExtraId(id),'hero_splus_dong_co');
});
test('passive: each enemy turn that strikes her leaves one beat in the drum, three at most; each beat sends one wave on',()=>{
 const e=make();const beat=()=>e.hud(ME).find(x=>x.id==='nhipDong')?.stacks||0;assert.equal(beat(),0);
 e.act(F,'basic',ME);assert.equal(beat(),1);for(const i of [1,2,3,4])e.act('2:foe'+i,'basic',ME);assert.equal(beat(),T.beatMax);
 const n=e.events.length;e.act(ME,'basic',F);const d=hits(e,n);assert.equal(d.length,1+T.beatMax);assert.equal(new Set(d.map(x=>x.targetId)).size,1+T.beatMax,'every wave goes to another foe');assert.equal(beat(),0);
});
test('ultimate: the last beat taunts the whole team, shields every ally and fills the drum',()=>{
 const e=make();e.act(ME,'ultimate');for(let i=0;i<6;i++)assert.ok(st(e,'2:foe'+i,'taunted'),'foe'+i);
 const give=e.events.filter(x=>/shield/i.test(x.type)).map(x=>x.targetId);assert.ok(give.includes(ME)&&give.includes(PAL));assert.equal(e.hud(ME).find(x=>x.id==='nhipDong').stacks,T.beatMax);
});
test('the numbers in the texts are the numbers of the engine',()=>{const k=JSON.parse(read('assets/characters/dong-co/hero.json')).kit;assert.ok(k.passive.desc.includes(pc(T.guard))&&k.basic.desc.includes(pc(T.basic))&&k.basic.desc.includes(pc(T.echo))&&k.ultimate.desc.includes(pc(T.ultPower))&&k.ultimate.desc.includes(pc(T.shield)));});
test('ultimate: every foe takes the same total whatever the size of the team',()=>{
 const sum=[];for(const n of [6,3,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,k);assert.equal(d.length,n*T.ultShares.length);sum.push(d.filter(x=>x.targetId===F).reduce((a,x)=>a+x.amount,0));}
 assert.ok(Math.max(...sum)-Math.min(...sum)<=2,sum.join());
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/dong-co/hero.json')),vfx=JSON.parse(read('assets/vfx/dong-co/provenance.json')).clips,acts=hero.battle.actions,U=acts.ultimate,A=U.acting;
test('the texts of the hero entry and hero.json are the same',()=>{
 const k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_dong_co;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every hit of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(U.hits.length,T.ultShares.length);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b,0)-1)<1e-9);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.deepEqual([...named].sort(),['vfx-atk-vong','vfx-ult-trong','vfx-ult-vanh']);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages?.length?c.pages:[c])assert.ok((p.atlasWidth||p.cols*c.cellW)*(p.atlasHeight||p.rows*c.cellH)*4<=12*2**20,k+' fits one page');
});
test('the foes stand on the drum head: drum under them, near feathers over them, and each beat throws them higher',()=>{
 const P=A.props,at=P.findIndex(p=>p.victims);assert.ok(P.slice(0,at).some(p=>p.vfx==='vfx-ult-trong')&&P.slice(at).some(p=>p.vfx==='vfx-ult-vanh'));
 for(const V of [A.victims,A.victimsTall]){assert.equal(V.length,6);}
 for(const v of A.victims){const top=U.hits.map((h,i)=>Math.min(...v.filter(k=>k.at>h&&k.at<(U.hits[i+1]||h+600)&&k.dy!=null).map(k=>k.dy)));assert.ok(top[0]>top[1]&&top[1]>top[2],top.join());}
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
 assert.ok(read('index.html').includes("dong_co:{hero:'assets/audio/voice-dong-co-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-dong-co-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/dong-co\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/dong-co/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['dong-co'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
