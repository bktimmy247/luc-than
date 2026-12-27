// Âm Dương Song Đồng (ý tưởng chủ dự án duyệt 26/12/2026): hai lượt đèn thay phiên, Song Đăng Luân Chuyển, đèn vàng tắt một lần mỗi trận.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:0,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:song_dong',T=vm.runInNewContext('('+/const SONG_DONG=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const make=(o={})=>{const e=createSplusCombat({units:[H('song_dong',1,3,o.me),H('a',1,0,o.a),H('b',1,1,o.b),H('c',1,2,o.c),...['x','y','z'].map((k,i)=>H(k,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const act=(e,kind)=>{const n=e.events.length;assert.ok(e.act(ME,kind).ok);return e.events.slice(n);};
const hits=ev=>ev.filter(x=>x.type==='damage'&&x.sourceId===ME),heals=ev=>ev.filter(x=>x.type==='heal'&&x.sourceId===ME).map(x=>[x.targetId,x.amount]);
const hurt={a:{hp:5e5},b:{hp:7e5},c:{hp:9e5}};
const kill=e=>{const u=e.unit(ME);u.hp=1;e.unit('2:x').statuses.push({type:'taunted',sourceId:ME,splus:true,polarity:'debuff',expiresRound:9});e.act('2:x','basic');return u;};

test('registered as a Hỏa S+ support, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_song_dong,j=JSON.parse(read('assets/characters/song-dong/hero.json'));
 assert.ok(h);assert.equal(h.element,'fire');assert.equal(h.role,'support');assert.equal(j.host.archetype,'support');assert.equal(j.host.he,'hoa');assert.equal(j.battle.range,'ranged');
 for(const id of ['song_dong','song-dong','hero_splus_song_dong'])assert.equal(resolveSplusExtraId(id),'hero_splus_song_dong');
});
test('basic: the coal lantern strikes one foe and burns it, the gold one heals the two weakest, in turns',()=>{
 const e=make(hurt);assert.equal(e.actionForm(ME,'basic'),null);
 const one=act(e,'basic');assert.equal(hits(one).length,1);assert.equal(heals(one).length,0);const foe=e.unit(hits(one)[0].targetId),burn=foe.statuses.find(s=>s.type==='burn');assert.ok(burn);assert.equal(burn.rawPerTick,1000*T.burn);
 assert.equal(e.actionForm(ME,'basic'),'gold');assert.deepEqual(e.targets(ME,'basic').map(u=>u.id),['1:a','1:b']);
 const two=act(e,'basic');assert.equal(hits(two).length,0);assert.deepEqual(heals(two),[['1:a',1000*T.gold[0]],['1:b',1000*T.gold[1]]]);
 assert.equal(hits(act(e,'basic')).length,1,'back to the coal lantern');
});
test('a taunt does not turn the healing lantern on a foe, charm does turn him on a friend',()=>{
 const e=make(hurt);act(e,'basic');e.unit(ME).statuses.push({type:'taunted',sourceId:'2:y',splus:true,polarity:'debuff',expiresRound:9});assert.equal(e.targets(ME,'basic')[0].team,1);
 const c=make(hurt);act(c,'basic');c.unit(ME).statuses.push({type:'meHoac',sourceId:'2:y',splus:true,polarity:'debuff',expiresRound:9});assert.equal(c.actionForm(ME,'basic'),null);const ev=act(c,'basic');assert.equal(heals(ev).length,0);assert.equal(hits(ev).length,1);assert.match(hits(ev)[0].targetId,/^1:/);
});
test('with nobody hurt his healing turn becomes a stronger coal strike, in that same action',()=>{
 const e=make(),base=hits(act(e,'basic'))[0].amount;assert.equal(e.actionForm(ME,'basic'),null);assert.equal(e.targets(ME,'basic')[0].team,2);
 const ev=act(e,'basic'),h=hits(ev);assert.equal(heals(ev).length,0);assert.equal(h.length,1);assert.ok(Math.abs(h[0].amount/base-(1+T.oil))<.02,String(h[0].amount/base));
 assert.ok(Math.abs(hits(act(e,'basic'))[0].amount/base-1)<.02,'the third turn is an ordinary one');
});
test('ultimate: two beats on every foe, one heal for every friend between them, half the damage of a striker',()=>{
 const e=make(hurt);e.unit(ME).energy=100;const ev=act(e,'ultimate'),h=hits(ev);assert.equal(h.length,6);
 for(const k of 'xyz'){const a=h.filter(x=>x.targetId==='2:'+k).map(x=>x.amount);assert.equal(a.length,2);assert.ok(a[1]>a[0]);}
 assert.deepEqual(heals(ev).filter(x=>x[1]>0),['a','b','c'].map(k=>['1:'+k,1000*T.ultHeal]));
 assert.ok(Math.abs(T.ult.reduce((a,b)=>a+b,0)-1)<1e-9);const at=t=>ev.findIndex(t);assert.ok(at(x=>x.type==='heal')>at(x=>x.type==='damage'));
});
test('passive: once a battle the gold lantern takes the killing blow, then he only attacks, harder',()=>{
 const e=make(hurt),before=hits(act(e,'basic'))[0].amount,n=e.events.length,u=kill(e);assert.equal(u.hp,1e6*T.last.hp);assert.ok(e.events.slice(n).some(x=>x.type==='denTat'));
 assert.equal(e.actionForm(ME,'basic'),'last');assert.ok(e.hud(ME).some(s=>s.type==='coDang'));
 for(let i=0;i<3;i++){const ev=act(e,'basic');assert.equal(heals(ev).length,0);assert.ok(Math.abs(hits(ev)[0].amount/before-(1+T.last.atk))<.02);}
 e.unit(ME).statuses=[];assert.equal(e.actionForm(ME,'ultimate'),'last','no cleanse can light the lantern again');
 kill(e);assert.ok(e.unit(ME).hp<=0,'only once');
});
test('ultimate with one lantern: three beats, 200% in all, no healing',()=>{
 const e=make(hurt);kill(e);e.unit(ME).energy=100;const ev=act(e,'ultimate');assert.equal(hits(ev).length,9);assert.equal(heals(ev).length,0);assert.ok(Math.abs(T.lastUlt.reduce((a,b)=>a+b,0)-2)<1e-9);
 const x=hits(ev).filter(h=>h.targetId==='2:x').map(h=>h.amount);assert.ok(x[2]>1.8*x[0]);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/song-dong/hero.json')),vfx=JSON.parse(read('assets/vfx/song-dong/provenance.json')).clips,meta=JSON.parse(read('assets/characters/song-dong/runtime-meta.json')),B=hero.battle,all={...B.actions,...B.forms};
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_song_dong;
 for(const v of [T.dark,T.burn,...T.gold,T.oil])assert.ok(k.basic.desc.includes(pc(v)),pc(v));for(const v of [T.ult[0],T.ult[2],T.ultHeal,2])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));for(const v of [T.last.hp,T.last.atk])assert.ok(k.passive.desc.includes(pc(v)));
 assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('each form the engine names has its staging, with as many hits as the kit',()=>{
 assert.deepEqual(Object.keys(B.forms).sort(),['basic_gold','basic_last','ultimate_last']);assert.equal(all.basic.hits.length,1);assert.equal(all.basic_last.hits.length,1);assert.equal(all.basic_gold.hits.length,1);assert.equal(all.ultimate.hits.length,3);assert.equal(all.ultimate_last.hits.length,3);
 assert.match(read('src/runtime/authored-hero.js'),/def\.battle\.forms\[kind\+'_'\+form\]\)\|\|def\.battle\.actions\[kind\]/);
});
test('on a skill two people step out of his two halves, and he is one body again at the end',()=>{
 for(const k of ['basic','basic_gold','ultimate']){const u=all[k],a=u.acting,first=n=>Math.min(...a.props.filter(p=>p.vfx===n).map(p=>p.keys[0].at)),gone=a.keys.find(q=>q.a===0).at,back=a.keys.filter(q=>q.a===1).at(-2).at;
  assert.equal(first('vfx-hac'),gone,k);assert.equal(first('vfx-bach'),gone,k);assert.ok(gone<=350&&gone<u.hits[0],k);assert.ok(back>u.hits.at(-1)&&back+220<=u.recovery,k);assert.equal(a.frames.at(-1)[1],0);
  for(const n of ['vfx-hac','vfx-bach'])assert.ok(a.props.filter(p=>p.vfx===n).every(p=>p.until<=back),k+': no double figure');}
 assert.ok(!all.basic_last.acting&&!JSON.stringify(all.ultimate_last).includes('vfx-bach'),'with the gold lantern out there is only one of them');
});
test('with the gold lantern out every body clip has a twin of the same cell, so only the picture changes',()=>{
 for(const [k,to] of Object.entries(B.form.clips)){const a=meta.clips[k],b=vfx[to];assert.ok(b,to);assert.deepEqual([b.frames,b.cellW,b.cellH,b.pivot,b.foot],[a.frames,a.cellW,a.cellH,a.pivot,a.foot],to);}
 const src=read('src/runtime/authored-hero.js'),from=src.indexOf('function authoredFormClip('),code=src.slice(from,src.indexOf('async function performAuthoredAction',from));let out=false,ready=true;
 const g=vm.createContext({splusCombat:()=>({unit:()=>({splus:{memory:{songDongLast:out}}})}),authoredPage:()=>1,authoredReady:()=>ready});vm.runInContext(code,g);g.def={battle:B,clips:vfx};
 const pick=k=>vm.runInContext(`authoredFormClip({id:1},def,'${k}')`,g);assert.equal(pick('idle'),'idle');out=true;assert.equal(pick('idle'),'vfx-co-idle');assert.equal(pick('ultimate'),'ultimate');ready=false;assert.equal(pick('idle'),'idle','keeps the old picture until the new one is decoded');
});
test('every clip and cue the hero names is packaged',()=>{
 const names=new Set([...Object.values(B.form.clips),...Object.values(B.healArt).map(a=>a.vfx),B.events.denTat.vfx,all.basic_last.projectile.vfx,all.basic_last.impact.vfx]);
 for(const a of Object.values(all)){const s=a.acting;if(!s)continue;for(const p of [...(s.props||[]),...(s.parts||[]),...(s.layers||[])])if(p.vfx)names.add(p.vfx);for(const [k,pal] of Object.entries(s.bytes||{})){names.add(k);assert.ok(s.palettes[pal],pal);}}
 for(const id of names)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(all).flatMap(a=>a.sfx.map(s=>s.cue)),B.reactions.hitCue,B.events.denTat.sfx])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c]){assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');assert.ok(existsSync(new URL('../assets/vfx/song-dong/'+p.file,import.meta.url)),p.file);}
 for(const k in all.ultimate_last.acting.bytes)assert.ok(all.ultimate.acting.bytes[k],'read once, with the palette of the first staging');
 assert.equal(all.ultimate_last.acting.palettes.haiden.length,all.ultimate.acting.palettes.hai.length,'the red palette keeps the order of the two-colour one');
});
test('no white flash anywhere, no white in the big pictures, and something stays after the peak',()=>{
 for(const k of ['ultimate','ultimate_last']){const u=all[k],a=u.acting;assert.equal(u.cinematic.impact.flash,0);assert.equal(a.vflash,undefined);
  for(const g of a.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
  for(const [n,hex] of Object.entries(a.palettes))for(let i=0;i<hex.length;i+=8)assert.ok(Math.min(...[0,2,4].map(o=>parseInt(hex.slice(i+o,i+o+2),16)))<=200,n);
  assert.ok(a.props.filter(p=>p.vfx==='vfx-ult-lua').some(p=>p.until>u.hits.at(-1)+900),k+': embers stay on the floor');}
});
test('his healing has a rite of its own, drawn behind and in front of the healed unit',()=>{
 const b=read('battle.html');assert.equal(B.healRite,'lantern');for(const s of ['Back','Front'])assert.ok(b.includes(`if(f.g.style==='lantern')return drawBattleHealLantern${s}(context,f);`));
 assert.ok(b.includes('drawBattleHealCross'));
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("song_dong:{hero:'assets/audio/voice-song-dong-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-song-dong-hero.mp3',import.meta.url)));
 for(const a of Object.values(all))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
