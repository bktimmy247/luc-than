// Nê Pháo Đại Nương (ý tưởng chủ dự án duyệt 27/12/2026): Pháo Tung Trời rơi chậm một hiệp, Đại Địa Nhất Pháo, nội tại Đất Dẻo Bám Chân.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:0,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:ne_phao',foes=(n,extra={})=>['a','b','c','d','e','f'].slice(0,n).map((k,i)=>H(k,2,i,extra));
const make=(n=6,extra)=>{const e=createSplusCombat({units:[H('ne_phao',1,0),...foes(n,extra)],rng:()=>.5});e.start();return e;};
const since=(e,n,f)=>e.events.slice(n).filter(f),mine=x=>x.type==='damage'&&x.sourceId===ME;
const T=vm.runInNewContext('('+/const NE_PHAO=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const round=(e,r)=>{const n=e.events.length;e.beginRound(r);return since(e,n,()=>true);};

test('registered as a Thổ S+ marksman, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_ne_phao,j=JSON.parse(read('assets/characters/ne-phao/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(h.role,'marksman');assert.equal(j.host.archetype,'marksman');assert.equal(j.host.he,'tho');assert.equal(j.battle.range,'ranged');
 for(const id of ['ne_phao','ne-phao','hero_splus_ne_phao'])assert.equal(resolveSplusExtraId(id),'hero_splus_ne_phao');
});
test('basic: nothing lands in the round it is fired, the shell comes down when the next round begins',()=>{
 const e=make();e.unit('2:b').hp=1e6;e.unit('2:b').maxHp=2e6;for(const k of 'acdef')e.unit('2:'+k).hp=9e5;
 const n=e.events.length;assert.ok(e.act(ME,'basic').ok);assert.equal(since(e,n,mine).length,0);
 assert.deepEqual(e.shells().map(s=>[s.team,s.slot,s.sourceId]),[[2,1,ME]],'aimed at the foe with the most health left');
 const ev=round(e,2),hit=ev.filter(mine);assert.equal(e.shells().length,0);assert.equal(hit[0].targetId,'2:b');
 assert.ok(ev.findIndex(x=>x.type==='phaoRoi')<ev.findIndex(x=>x.type==='roundStart'),'before anybody acts');
 for(const x of hit.slice(1))assert.ok(x.amount<hit[0].amount*.5,'the squares beside it take less');assert.ok(hit.length>1);
});
test('it hits the square, not the person: whoever stands there takes it, and an empty square gives rage back',()=>{
 const swap=make();swap.unit('2:a').hp=2e6;swap.unit('2:a').maxHp=2e6;swap.act(ME,'basic');swap.unit('2:a').slot=5;swap.unit('2:f').slot=0;assert.equal(round(swap,2).find(mine).targetId,'2:f');
 const gone=make(1);gone.act(ME,'basic');gone.unit('2:a').slot=5;const was=gone.unit(ME).energy,ev=round(gone,2);assert.equal(ev.filter(mine).length,0);assert.equal(ev.find(x=>x.type==='phaoRoi').targetId??null,null);assert.ok(gone.unit(ME).energy>=was+T.refund);
});
test('a shell in the air still lands after she has fallen, and it cannot be dodged',()=>{
 const e=make(2,{evasion:1e4});e.act(ME,'basic');e.unit(ME).hp=0;e.unit(ME).dead=true;assert.ok(round(e,2).filter(mine).length>=1);
});
test('passive: whoever the shell hits is slowed and cannot be moved for one round',()=>{
 const e=make(1),t=()=>e.unit('2:a');e.act(ME,'basic');assert.ok(e.canMove(t()));round(e,2);const s=t().statuses.find(x=>x.type==='dinhDat');assert.ok(s);assert.equal(e.canMove(t()),false);
 round(e,3);round(e,4);assert.ok(!t().statuses.some(x=>x.type==='dinhDat'));assert.ok(e.canMove(t()));assert.ok(read('src/render/combat-status-presentation.mjs').includes("'dinhDat'"));
});
test('ultimate: every foe takes the three beats, 200% ATK in all, the burst the biggest',()=>{
 const e=make();e.unit(ME).energy=100;const n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const b=since(e,n,mine);assert.equal(b.length,18);
 for(const k of 'abcdef'){const x=b.filter(y=>y.targetId==='2:'+k).map(y=>y.amount);assert.equal(x.length,3);assert.ok(x[1]>x[0]&&x[1]>x[2]);assert.ok(e.unit('2:'+k).statuses.some(s=>s.type==='dinhDat'));}
 assert.ok(Math.abs(T.ult.reduce((a,c)=>a+c,0)-2)<1e-9);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/ne-phao/hero.json')),vfx=JSON.parse(read('assets/vfx/ne-phao/provenance.json')).clips,acts=hero.battle.actions,shells=hero.battle.shells;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_ne_phao;
 for(const v of [T.core,T.splash])assert.ok(k.basic.desc.includes(pc(v)),pc(v));assert.ok(k.ultimate.desc.includes('200%'));assert.ok(k.passive.desc.includes(pc(T.slow))&&k.passive.desc.includes(`${T.refund} nộ`));
 assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('the battle waits for the shells in both copies of the round code, before the round and after it',()=>{
 for(const f of ['battle.html','scripts/build/splus-runtime.mjs']){const s=read(f),a=s.indexOf('await authoredShellsFall(state.round+1,battleId)'),b=s.indexOf('.beginRound(state.round)',a),c=s.indexOf('await authoredShellsRest(battleId)',b);assert.ok(a>0&&b>a&&c>b,f);}
});
test('the warning follows the engine: shown for a shell in the air, gone once it has landed or the battle has changed',()=>{
 const src=read('src/runtime/authored-hero.js'),from=src.indexOf('var authoredShellLooks='),code=src.slice(from,src.indexOf('async function authoredShellsFall(',from));let list=[{team:2,slot:1,sourceId:ME,lands:2}];
 const g=vm.createContext({state:{battleId:'x'},units:[],splusCombat:()=>({shells:()=>list}),getUnit:id=>({id}),authoredDef:()=>({battle:{shells}}),authoredSpeed:()=>1});vm.runInContext(code,g);
 const look=t=>vm.runInContext(`authoredShellList(${t})`,g);assert.equal(look(5).length,1);assert.equal(look(90)[0].L.at,5);list=[];assert.equal(look(99).length,0);assert.equal(vm.runInContext('authoredShellLooks.size',g),0);
 list=[{team:2,slot:1,sourceId:ME,lands:2}];look(100);g.state.battleId='y';assert.equal(look(200)[0].L.at,200);
});
test('every clip and cue the hero names is packaged',()=>{
 const u=acts.ultimate;assert.equal(acts.basic.hits.length,1);assert.equal(u.hits.length,T.ult.length);
 for(const id of [shells.shot,shells.ring,shells.land,...u.acting.props.map(p=>p.vfx),...u.acting.parts.map(p=>p.vfx),...Object.keys(u.acting.bytes)].filter(Boolean))assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),shells.fallCue,shells.hitCue,hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c]){assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');assert.ok(existsSync(new URL('../assets/vfx/ne-phao/'+p.file,import.meta.url)),p.file);}
});
test('no white flash anywhere, no white in the big pictures, and something stays after the peak',()=>{
 const u=acts.ultimate,a=u.acting;assert.equal(u.cinematic.impact.flash,0);assert.equal(a.vflash,undefined);assert.equal(acts.basic.feel,false,'the shot itself touches nobody');
 for(const g of a.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
 for(const [k,hex] of Object.entries(a.palettes))for(let i=0;i<hex.length;i+=8)assert.ok(Math.min(...[0,2,4].map(o=>parseInt(hex.slice(i+o,i+o+2),16)))<=200,k);
 const last=u.hits.at(-1),floor=a.props.find(p=>p.vfx==='vfx-ult-nen');assert.ok(floor&&floor.until>last+900,'the shards stay on the floor');
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("ne_phao:{hero:'assets/audio/voice-ne-phao-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-ne-phao-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
