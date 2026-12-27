// Hồng Tuyến (ý tưởng chủ dự án duyệt 27/12/2026): Xuyên Kim Kết Chỉ, Vạn Tuyến Đồng Tâm, nội tại Đứt Chỉ Cháy Sang.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:0,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:hong_tuyen',foes=(n,x={})=>['a','b','c','d','e','f'].slice(0,n).map((k,i)=>H(k,2,i,x[k]||{}));
const make=(n,x)=>{const e=createSplusCombat({units:[H('hong_tuyen',1,0),H('m',1,1),...foes(n,x)],rng:()=>.5});e.start();return e;};
const act=(e,id=ME,kind='basic',target)=>{const n=e.events.length;assert.ok(e.act(id,kind,target).ok);return e.events.slice(n);};
const dmg=(ev,id)=>ev.filter(x=>x.type==='damage'&&(!id||x.targetId===id));
const ends=e=>'abcdef'.split('').filter(k=>e.unit('2:'+k)?.statuses.some(s=>s.type==='chiDo'));
const T=vm.runInNewContext('('+/const HONG_TUYEN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as a Hỏa S+ assassin, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_hong_tuyen,j=JSON.parse(read('assets/characters/hong-tuyen/hero.json'));
 assert.ok(h);assert.equal(h.element,'fire');assert.equal(h.role,'assassin');assert.equal(j.host.archetype,'assassin');assert.equal(j.host.he,'hoa');
 for(const id of ['hong_tuyen','hong-tuyen','hero_splus_hong_tuyen'])assert.equal(resolveSplusExtraId(id),'hero_splus_hong_tuyen');
});
test('basic: one stab on the foe opposite, then he and the foe standing nearest hold the two ends of one thread',()=>{
 const e=make(6),b=dmg(act(e));assert.equal(b.length,1);assert.equal(b[0].targetId,'2:a');assert.deepEqual(ends(e),['a','b']);
 const s=k=>e.unit('2:'+k).statuses.find(x=>x.type==='chiDo');assert.equal(s('a').partnerId,'2:b');assert.equal(s('b').partnerId,'2:a');
});
test('only one thread on the field: sewing again moves it, a lone foe gets none',()=>{
 const e=make(6);act(e);act(e);assert.equal(ends(e).length,2);const one=make(1);act(one);assert.deepEqual(ends(one),[]);
});
test('a direct hit on one end costs the other a quarter of it, whoever on her side struck',()=>{
 const e=make(6);act(e);const v=act(e,'1:m','basic'),hit=dmg(v).find(x=>!x.secondary),echo=dmg(v).filter(x=>x.secondary);
 assert.ok(['2:a','2:b'].includes(hit.targetId));assert.equal(echo.length,1);assert.notEqual(echo[0].targetId,hit.targetId);assert.ok(Math.abs(echo[0].amount-hit.amount*T.share)<=1,`${echo[0].amount} / ${hit.amount}`);
});
test('shared damage never bounces back, and burning is not shared',()=>{
 const e=make(6);act(e);const n=e.events.length;e.damage(ME,'2:a',{raw:1000,type:'true',dot:true,secondary:true});assert.equal(dmg(e.events.slice(n)).filter(x=>x.targetId==='2:b').length,0);
});
test('passive: one end falls, the other takes the fire and burns for two rounds, and the thread is gone',()=>{
 const q=make(6,{b:{hp:200}});act(q,ME);const v=act(q,'1:m','basic');
 assert.ok(q.unit('2:b').hp<=0);assert.ok(v.some(x=>x.type==='chiDoSnap'&&x.targetId==='2:a'));assert.deepEqual(ends(q),[]);
 const burn=q.unit('2:a').statuses.find(x=>x.type==='burn');assert.ok(burn);assert.equal(burn.rawPerTick,Math.round(1000*T.snapBurn));
});
test('cleansing one end takes the whole thread off',()=>{
 const e=make(6);act(e);e.cleanse('2:a');assert.deepEqual(ends(e),[]);
});
test('ultimate: half on the weakest foe, the rest shared, 200% ATK for each foe standing, three beats of 30/30/40',()=>{
 const e=make(6,{d:{hp:5e5}});e.unit(ME).energy=100;const b=dmg(act(e,ME,'ultimate'));assert.equal(b.length,18);
 const sum=k=>b.filter(x=>x.targetId==='2:'+k).reduce((a,x)=>a+x.amount,0),all=b.reduce((a,x)=>a+x.amount,0);assert.ok(Math.abs(sum('d')/all-T.main)<.01);assert.ok(Math.abs(sum('a')/all-.1)<.01);
 const d=b.filter(x=>x.targetId==='2:d').map(x=>x.amount);assert.ok(Math.abs(d[2]/d[0]-4/3)<.01);assert.ok(b.every(x=>!x.secondary),'the thread adds nothing to this blow');
 const lone=make(1);lone.unit(ME).energy=100;const l=dmg(act(lone,ME,'ultimate'));assert.equal(l.length,3);assert.ok(Math.abs(l.reduce((a,x)=>a+x.amount,0)/all-T.ultFloor/12)<.01);
});
test('the HUD shows the thread and the icon exists',()=>{
 const e=make(6);act(e);assert.equal(e.hud('2:a').find(x=>x.type==='chiDo')?.name,'Chỉ Đỏ');assert.ok(read('src/render/combat-status-presentation.mjs').includes("'chiDo'"));
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/hong-tuyen/hero.json')),vfx=JSON.parse(read('assets/vfx/hong-tuyen/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_hong_tuyen;
 for(const v of [T.basic,T.share])assert.ok(k.basic.desc.includes(pc(v)),pc(v));assert.ok(k.basic.desc.includes(`${T.turns} hiệp`));for(const v of [...T.ultShares,T.ultFloor])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));for(const v of [T.snapHit,T.snapBurn])assert.ok(k.passive.desc.includes(pc(v)),pc(v));
 assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged',()=>{
 const u=acts.ultimate,t=hero.battle.thread;assert.equal(acts.basic.hits.length,1);assert.equal(u.hits.length,T.ultShares.length);assert.equal(t.status,'chiDo');
 for(const id of [acts.basic.impact.vfx,t.vfx,t.ember,u.acting.seam.vfx,u.acting.seam.ember,...u.acting.props.map(p=>p.vfx)])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash anywhere, and the basic is smaller and shorter than the ultimate',()=>{
 const u=acts.ultimate,b=acts.basic;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.acting.vflash,undefined);
 for(const g of u.acting.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
 assert.ok(b.vfxEnd<u.vfxEnd*.58);assert.ok(b.impact.shake<Math.max(...u.acting.shakes.map(s=>s.amp))/2);assert.equal(b.acting,undefined);
 assert.ok(!b.act.frames.some(f=>f[1]===9)&&!u.acting.frames.some(f=>f[1]===14),'the two filmed frames with a white glint stay out');
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("hong_tuyen:{hero:'assets/audio/voice-hong-tuyen-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-hong-tuyen-hero.mp3',import.meta.url)));
});
