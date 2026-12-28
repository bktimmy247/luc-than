// Kim Tiễn (tạo hình chủ dự án duyệt 28/12/2026): Một Nhát Gọn, Đoạn Mệnh Tuyến, nội tại Cắt Chỉ Mệnh.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:kim_tien',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('kim_tien',1,3,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const KIM_TIEN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const thread=u=>u.statuses.find(s=>s.type==='dutChi');

test('registered as a Metal assassin, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_kim_tien,j=JSON.parse(read('assets/characters/kim-tien/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(j.host.he,'kim');assert.equal(j.host.archetype,'assassin');
 for(const id of ['kim_tien','kim-tien','hero_splus_kim_tien'])assert.equal(resolveSplusExtraId(id),'hero_splus_kim_tien');
});
test('basic and ultimate both go for the foe with the lowest share of HP, whatever the row',()=>{
 const e=make();e.unit('2:foe4').hp=4e5;e.unit('2:foe1').hp=5e5;
 for(const a of ['basic','ultimate'])assert.deepEqual(e.targets(ME,a).map(t=>t.id??t),['2:foe4'],a);
});
test('each hit cuts a share of the ORIGINAL max HP, five times at most, and it never comes back',()=>{
 const e=make(1,{foe:{hp:10000,maxHp:10000,def:1e6}}),u=e.unit(F),step=10000*T.cut;
 for(let i=1;i<=T.cuts;i++){e.act(ME,'basic',F);assert.equal(u.maxHp,10000-i*step);assert.equal(thread(u).stacks,i);assert.ok(u.hp<=u.maxHp);}
 e.act(ME,'basic',F);assert.equal(u.maxHp,10000-T.cuts*step);
 e.cleanse(F);assert.ok(thread(u),'cleansing does not mend the thread');for(let r=2;r<9;r++)e.beginRound(r);assert.equal(u.maxHp,10000-T.cuts*step);assert.ok(thread(u));
});
test('one cut is capped by his attack, so a huge boss is not halved',()=>{
 const e=make(1,{foe:{hp:1e8,maxHp:1e8}});e.act(ME,'basic',F);assert.equal(1e8-e.unit(F).maxHp,Math.round(e.stat(ME,'atk')*T.cutCap));
});
test('ultimate: three cuts in the ratio of the table, total = 200% x living foes, never under the floor',()=>{
 const sum={};for(const n of [6,5,4,3,2,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);assert.equal(d.length,3);assert.equal(new Set(d.map(x=>x.targetId)).size,1);
  const t=d.reduce((a,x)=>a+x.amount,0);d.forEach((x,i)=>assert.ok(Math.abs(x.amount/t-T.ultShares[i])<.01));sum[n]=t/Math.max(T.ultFloor,2*n);assert.equal(thread(e.unit(d[0].targetId)).stacks,3);}
 for(const v of Object.values(sum))assert.ok(Math.abs(v/sum[6]-1)<.01,JSON.stringify(sum));
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/kim-tien/hero.json')),vfx=JSON.parse(read('assets/vfx/kim-tien/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.ultFloor)));assert.ok(k.ultimate.desc.includes('200%'));
 for(const v of [pc(T.cut),pc(T.cutCap),T.cuts+' nhát'])assert.ok(k.passive.desc.includes(v),v);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_kim_tien;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every cut of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=8);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('he does not run back: the figure over there fades while he fades in at home, and no frame is empty',()=>{
 const A=acts.ultimate.acting,k=A.keys,i=k.findIndex(q=>q.ref==='home'&&q.at>acts.ultimate.hits.at(-1)),c=A.clones[0].keys;
 const from=k[i].at,to=k[i+1].at;assert.equal(k[i].ease,'step');assert.equal(k[i].a,0);assert.equal(k[i+1].a,1);
 // the ease of a key is handed down to the next one ('step' would turn the fade into a hard cut), so the real pose code is asked
 const src=read('src/runtime/authored-hero.js'),pose=vm.runInNewContext(/var AUTHORED_ACTING_EASE=.*/.exec(src)[0]+/\nfunction authoredActingPose\([\s\S]*?\n\}/.exec(src)[0]+';authoredActingPose',{authoredActingPoint:()=>({x:0,y:0})});
 let mid=0;for(let t=from-20;t<=to+20;t+=8){const here=pose({k:1},k,t).a,there=pose({k:1},c,t).a;assert.ok(Math.abs(here+there-1)<.02||t<from,`${t}: ${here}+${there}`);if(here>.15&&there>.15)mid++;}assert.ok(mid>=10,'a real cross-fade, not a cut');
 assert.deepEqual(c.slice(1).map(q=>q.a),[1,0]);assert.equal(c[0].a,0);assert.ok(Math.abs(c[1].at-from)<=1);assert.equal(c[2].at,to);
 assert.equal(A.frames.findLast(q=>q[0]<=from)[1],0,'he stands at home in his ready pose');
 // and the fading figure is the very pose he held over there
 const held={};for(const q of k.slice(0,i))for(const n of ['ref','dx','dy','s'])if(q[n]!=null)held[n]=q[n];for(const n of ['ref','dx','dy'])assert.equal(c[0][n],held[n],n);assert.equal(c[0].s,held.s??1);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("kim_tien:{hero:'assets/audio/voice-kim-tien-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-kim-tien-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/kim-tien\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
