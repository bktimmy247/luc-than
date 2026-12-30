// Lân Vũ (tạo hình chủ dự án duyệt 28/12/2026): Lân Ngoạm, Lân Xuất Sới, nội tại Lân Há Miệng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:lan_vu',PAL='1:pal',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('lan_vu',1,0,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const held=e=>e.unit(ME).statuses.find(s=>s.type==='nuotDon')?.stored||0,hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const LAN_VU=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as an Earth duelist, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_lan_vu,j=JSON.parse(read('assets/characters/lan-vu/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(j.host.he,'tho');assert.equal(j.host.archetype,'duelist');
 for(const id of ['lan_vu','lan-vu','hero_splus_lan_vu'])assert.equal(resolveSplusExtraId(id),'hero_splus_lan_vu');
});
test('the lion swallows half of the first blow of a round, and only that one',()=>{
 const e=make(),plain=make(6,{me:{sourceId:'hero_splus_nobody'}});plain.act(F,'basic',ME);const full=hits(plain,F)[0].amount;
 e.act(F,'basic',ME);assert.equal(hits(e,F)[0].amount,full-Math.round(full/2));assert.equal(held(e),Math.round(full/2));
 e.act('2:foe1','basic',ME);assert.equal(hits(e,'2:foe1')[0].amount,full);assert.equal(held(e),Math.round(full/2));
 e.beginRound(2);e.act(F,'basic',ME);assert.equal(held(e),2*Math.round(full/2));
});
test('one gulp is capped, and so is the belly',()=>{
 const e=make(6,{foe:{atk:50000}}),atk=e.stat(ME,'atk');e.act(F,'basic',ME);assert.equal(held(e),Math.round(atk*T.gulpCap));
 for(let r=2;r<6;r++){e.beginRound(r);e.act(F,'basic',ME);}assert.equal(held(e),Math.round(atk*T.belly));
});
test('ticks, the blow of a confused teammate and reflections are not food',()=>{
 const e=make();e.damage(e.unit(F),e.unit(ME),{raw:500,type:'true',dot:true});e.damage(e.unit(F),e.unit(ME),{raw:500,type:'true',secondary:true});e.damage(e.unit(PAL),e.unit(ME),{raw:500,type:'true'});
 assert.equal(held(e),0);
});
test('basic: one bite, and a full lion spits everything at the same foe, once',()=>{
 const e=make();e.act(F,'basic',ME);const h=held(e),n=e.events.length;assert.ok(h>0);e.act(ME,'basic',F);
 const d=hits(e,ME,n);assert.equal(d.length,2);assert.ok(d[1].secondary);assert.ok(e.events.slice(n).some(x=>x.type==='lanNha'&&x.amount===h));assert.equal(held(e),0);
 const m=e.events.length;e.act(ME,'basic',F);assert.equal(hits(e,ME,m).length,1,'an empty lion only bites');
});
test('ultimate: every foe takes the same total whatever the size of the team, last blow on all',()=>{
 const sum={};for(const n of [6,5,4,3,2,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);
  const per=Array.from({length:n},(_,i)=>d.filter(x=>x.targetId==='2:foe'+i).reduce((a,x)=>a+x.amount,0));sum[n]=per[0];
  for(const v of per)assert.ok(Math.abs(v/per[0]-1)<.02,n+': '+per);assert.equal(d.length,T.hops+n);}
 for(const v of Object.values(sum))assert.ok(Math.abs(v/sum[6]-1)<.02,JSON.stringify(sum));
});
test('ultimate: he crosses the formation in a zigzag, and the engine tells the stage the same path',()=>{
 const e=make(),r=e.act(ME,'ultimate',null,{deferAuthored:true});assert.deepEqual([...r.path],[...T.order].map(k=>'2:foe'+T.path[k]));
});
test('ultimate: what the lion holds is shared by the foes still standing at the last blow',()=>{
 const e=make(3);e.act(F,'basic',ME);const h=held(e),k=e.events.length;e.act(ME,'ultimate');
 const s=hits(e,ME,k).filter(x=>x.secondary);assert.equal(s.length,3);assert.equal(held(e),0);assert.equal(e.events.slice(k).find(x=>x.type==='lanNha').amount,Math.round(h/3));
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/lan-vu/hero.json')),vfx=JSON.parse(read('assets/vfx/lan-vu/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.hop+T.land)));assert.ok(k.ultimate.desc.includes(T.hops+' cú'));
 for(const v of [T.gulp,T.gulpCap,T.belly])assert.ok(k.passive.desc.includes(pc(v)),pc(v));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_lan_vu;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every landing of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.hops+1);assert.equal(acts.ultimate.hitTargets,'leap');
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=9);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the page really paints the flying lions: behind each hero as he is drawn, and in front of the last row',()=>{
 const page=read('battle.html'),A=acts.ultimate.acting;assert.equal(A.flyers.length,3);for(const f of A.flyers)assert.ok(vfx[f.head]&&vfx[f.body]);
 assert.match(page,/function drawBattleHealBack\(context,u,time\)\{\s*if\(typeof ultActing!=='undefined'\)ultActing\.weave\(context,u,time\);/);
 assert.match(page,/drawBattleHealFront\(ctx, unit, time\); \}\);\s*ultActing\.weave\(ctx, null, time\);/);
});
test('the three lions weave through the rows together, never at rest, and bite in passing at the very moment of the blow',()=>{
 const u=acts.ultimate,A=u.acting,F=A.flyers;assert.equal(F.length,3);
 assert.deepEqual(F.flatMap(f=>f.bites).sort((a,b)=>a-b),u.hits.slice(6,12));assert.deepEqual(Object.keys(A.bites).map(Number),[6,7,8,9,10,11]);
 for(const f of F){assert.ok(f.pace>1);assert.ok(!f.path.some(k=>k.still));for(const t of f.bites)assert.equal(f.mouth.findLast(m=>m[0]<=t)[1],2);}
 assert.ok(Math.max(...F.map(f=>f.path[0].at))<u.hits[6]-200&&Math.min(...F.map(f=>f.path.at(-1).at))>u.hits[11]+200,'all three in the air through every bite');
 // each lion crosses at least two different rows
 const slot=k=>T.path[T.order[Number(k.ref.slice(3))]]%3;for(const f of F)assert.equal(new Set(f.path.filter(k=>/^hop/.test(k.ref)).map(slot)).size,2);
 assert.ok(Math.min(...A.biteTrack.map(k=>k.dy??0))<-.3);
 for(let i=6;i<12;i++)assert.ok(u.sfx.some(q=>q.hit===i&&/ultimate-can-[12]$/.test(q.cue)));
});
test('a hit stop paints one moment twice: the flying lions are painted both times',()=>{
 for(const f of ['battle.html','src/runtime/ult-acting.js'])assert.match(read(f),/function weave\(ctx,u,time\)\{[\s\S]{0,700}if\(!u\)p\.weaveAt=null;/);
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
 assert.ok(read('index.html').includes("lan_vu:{hero:'assets/audio/voice-lan-vu-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-lan-vu-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/lan-vu\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
