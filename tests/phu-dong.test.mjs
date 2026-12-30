// Phù Đổng (tạo hình chủ dự án duyệt 29/12/2026): Roi Quật Ngang, Nhổ Tre Đánh Giặc, nội tại Vươn Vai.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:phu_dong',PAL='1:pal';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('phu_dong',1,1,o.me),H('pal',1,3),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const PHU_DONG=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const step=e=>e.unit(ME).splus.memory.phuDong||0;

test('registered as a Metal duelist, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phu_dong,j=JSON.parse(read('assets/characters/phu-dong/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(h.role,'duelist');assert.equal(j.host.he,'kim');assert.equal(j.host.archetype,'duelist');
 for(const id of ['phu_dong','phu-dong','hero_splus_phu_dong'])assert.equal(resolveSplusExtraId(id),'hero_splus_phu_dong');
});
test('he enters small and grows one step at the start of every later round, up to the cap',()=>{
 const e=make(),atk=e.stat(ME,'atk'),def=e.stat(ME,'def');assert.equal(step(e),0);
 for(let r=2;r<=9;r++){e.beginRound(r);const s=Math.min(T.steps,r-1);assert.equal(step(e),s);assert.ok(Math.abs(e.stat(ME,'atk')/atk-(1+s*T.step))<1e-6);assert.ok(Math.abs(e.stat(ME,'def')/def-(1+s*T.step))<1e-6);}
 assert.equal(e.events.filter(x=>x.type==='vuonVai').length,T.steps);
 const s=e.hud(ME).find(x=>x.type==='vuonVai');assert.equal(s.stacks,T.steps);assert.equal(s.maxStacks,T.steps);
 e.cleanse(ME);assert.equal(step(e),T.steps,'nothing takes his growth away');
});
test('a teammate healing him makes him grow; several drops of one turn are one step',()=>{
 const units=[H('phu_dong',1,1,{hp:5e5}),H('tu_diep_tien',1,3),H('foe0',2,0)],e=createSplusCombat({units,rng:()=>.5});e.start();
 const D='1:tu_diep_tien';
 assert.ok(e.act(D,'ultimate').ok);assert.ok(e.events.some(x=>x.type==='heal'&&x.targetId===ME&&x.amount>0));assert.equal(step(e),1);
 const k=e.events.length;e.unit(ME).hp=1e5;assert.ok(e.act(D,'basic').ok);assert.ok(e.events.slice(k).filter(x=>x.type==='heal'&&x.targetId===ME&&x.amount>0).length>=1);assert.equal(step(e),2,'several drops of one turn are one step');
});
test('basic strikes the foe facing him; fully grown it sweeps on to the one behind in the same row',()=>{
 const e=make(),go=()=>{const k=e.events.length;assert.ok(e.act(ME,'basic').ok);return hits(e,ME,k);};
 assert.deepEqual(go().map(x=>x.targetId),['2:foe1']);
 for(let r=2;r<=T.steps;r++){e.beginRound(r);assert.equal(go().length,1);}
 e.beginRound(T.steps+1);let d=go();assert.deepEqual(d.map(x=>x.targetId),['2:foe1','2:foe4']);assert.ok(Math.abs(d[0].amount/d[1].amount-1)<.01);
 e.unit('2:foe1').hp=0;d=go();assert.deepEqual(d.map(x=>x.targetId),['2:foe0','2:foe3'],'the row follows whoever he strikes');
});
test('ultimate: four beats on every foe, 200% each in all, whatever the number of foes',()=>{
 assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b)-1)<1e-9);assert.equal(T.ultPower,2);
 const sum=n=>{const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);assert.equal(d.length,4*n);const one=d.filter(x=>x.targetId==='2:foe0').map(x=>x.amount),t=one.reduce((a,b)=>a+b);one.forEach((v,i)=>assert.ok(Math.abs(v/t-T.ultShares[i])<.01));return t;};
 const six=sum(6);for(const n of [1,3])assert.ok(Math.abs(sum(n)/six-1)<.01);
 const e=make(1),k=e.events.length;e.act(ME,'basic');assert.ok(Math.abs(hits(e,ME,k)[0].amount/six-T.basic/T.ultPower)<.01);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/phu-dong/hero.json')),vfx=JSON.parse(read('assets/vfx/phu-dong/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.basic.desc.includes(T.steps+' bậc'));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));
 for(const v of [pc(T.step)+' Công',pc(T.step)+' Giáp',T.steps+' bậc'])assert.ok(k.passive.desc.includes(v),v);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phu_dong;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=5);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).flatMap(e=>e.sfx||[])])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('the body on the field really grows with his steps, eased, and nobody else changes size',()=>{
 const src=read('src/runtime/ult-acting.js'),code=/var authoredGrowths=[\s\S]*?\nfunction authoredGrowthAt\([^\n]*\n/.exec(src)[0],G=hero.battle.grow;let now=0,n=0;
 const box={performance:{now:()=>now},state:{battleId:'b'},authoredDef:u=>u.id==='me'?hero:{battle:{}},splusCombat:()=>({unit:()=>({splus:{memory:{phuDong:n}}})})};
 const grow=vm.runInNewContext(code+';authoredGrowth',box),me={id:'me'};
 assert.equal(G.max,T.steps);assert.ok(G.from<1&&G.to>1);assert.equal(grow({id:'x'}),1);assert.equal(grow(me),G.from);
 let was=G.from;for(n=1;n<=G.max;n++){assert.ok(Math.abs(grow(me)-was)<1e-9,'no jump');now+=G.ms/2;assert.ok(grow(me)>was);now+=G.ms;const v=grow(me);assert.ok(Math.abs(v-(G.from+(G.to-G.from)*n/G.max))<1e-9);was=v;}
 for(const f of ['battle.html','scripts/battle-formation-scale-v1.mjs'])assert.ok(read(f).includes("(typeof authoredGrowth==='function'?authoredGrowth(unit):1)"),f);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("phu_dong:{hero:'assets/audio/voice-phu-dong-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-phu-dong-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/phu-dong\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
