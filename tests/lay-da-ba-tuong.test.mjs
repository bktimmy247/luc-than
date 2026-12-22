// Owner 22/12/2026 ("Làm cả 3 tướng"): Kỷ Vân, Tiểu Linh and Hồng Thương get a drawn-back pose in the basic attack, from
// drawings they already have. Tiểu Linh is in the authored table (lay-da-co-luc.test.mjs); the other two have own runtimes.
import {installHeroPresentation} from './helpers/hero-presentation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const load=(slug,name)=>{
 const src=readFileSync(`src/runtime/${slug}.js`,'utf8'),meta=JSON.parse(readFileSync(`assets/characters/${slug}/runtime-meta.json`,'utf8'));
 let now=0;const draws=[],moves=[],acquired=[];
 const c=vm.createContext({[name+'_META']:meta,TEAM_ENEMY:'enemy',state:{battleId:1,speed:1,sound:false},performance:{now:()=>now},console,AbortController,window:{},units:[],__hvIsSkipping:()=>false,__hvSkipVisualAssets:f=>f(),
  BACH_DIEN_LOADER:{ensure:x=>({image:{src:x.src,complete:true,naturalWidth:1}}),acquire:async l=>{acquired.push(...l.map(x=>x.file));return {release(){}};}},
  battleCharacterScale:()=>1,battleCharacterDepthScale:()=>1,drawUnitHud(){},__hvHeroVisibility:{finish:()=>true}});
 installHeroPresentation(c);vm.runInContext(src,c);
 c.battlePaintCharacter=(_,u,key,clip,img,frame)=>{draws.push([key,frame]);return true;};
 const ctx={save(){},restore(){},translate:x=>moves.push(x),scale:(x)=>moves.push('s'+x)};
 return {c,meta,ctx,draws,moves,acquired,at:t=>{now=t;}};
};
const actor=(id,team='player')=>({id:'a',sourceId:'hero_splus_'+id,team,x:300,y:500,hp:100,state:'idle'});
test('Kỷ Vân raises the needle behind the head, then throws it as the bolt starts',async()=>{
 for(const team of ['player','enemy']){
  const h=load('ky-van','KY_VAN'),u=actor('ky_van',team),info=await h.c.beginKyVanAction(u,'basic',{id:'e',x:600,y:500},1);
  assert.ok(info&&h.acquired.includes('ultimate.webp')&&h.acquired.includes('basic.webp'),'both sheets are ready before the attack');
  const draw=t=>{h.at(info.startedAt+t);h.draws.length=h.moves.length=0;h.c.drawKyVanHero(h.ctx,u,t);return [h.draws[0],h.moves[0]-u.x];};
  for(const t of [230,330,430,590]){const [[key,f],dx]=draw(t);assert.equal(key,'ultimate');assert.ok(f>=4&&f<=7);assert.ok(team==='enemy'?dx>0:dx<0,'back from the foe');assert.ok(Math.abs(dx)<=h.c.battleCharacterBody(u).height*.035+1e-9);}
  // from the throw on, the basic clip as authored
  for(let t=651;t<h.meta.clips.basic.durationMs;t+=97){const [d,dx]=draw(t);assert.deepEqual([...d],['basic',Math.floor(t/216.668)]);assert.equal(dx,0);}
  h.c.finishKyVanAction(info);
 }
});
test('Hồng Thương draws the spear back before the first thrust; the attack is not longer',async()=>{
 for(const team of ['player','enemy']){
  const h=load('hong-thuong','HONG_THUONG'),u=actor('hong_thuong',team),info=await h.c.beginHongThuongAction(u,'basic',{id:'e',x:600,y:500},1,{});
  assert.ok(info&&h.acquired.includes('ult-finisher.webp'));assert.equal(info.actionTotalMs,1120);
  const foe={id:'e',x:600,y:500,hp:100},hits=[];let now=info.startedAt;
  Object.assign(h.c,{getUnit:()=>foe,updateTeamCounters(){},splusStateView(){},sleepVisualMilliseconds:async ms=>{now+=ms*1.0001;h.at(now);return true;}});
  const engine={act:()=>({ok:true,castId:'c'}),resolveHongThuongHit:(a,c,id,i)=>hits.push([i,Math.round(now-info.startedAt)]),finishHongThuongCast(){hits.push(['end',Math.round(now-info.startedAt)]);}};
  await h.c.resolveHongThuongCast(engine,info,u,'basic',foe,1);
  assert.deepEqual(hits,[[0,340],[1,580],[2,820],['end',1120]]);
  const draw=t=>{h.at(info.startedAt+t);h.draws.length=h.moves.length=0;h.c.drawHongThuongHero(h.ctx,u,t);return {d:[...h.draws[0]],dx:h.moves[0]-info.spot.x,face:h.moves[1]};};
  for(const t of [95,150,260]){const x=draw(t);assert.deepEqual(x.d,['ult-finisher',0]);assert.equal(x.face,team==='enemy'?'s-1':'s1','faces the foe');assert.ok(team==='enemy'?x.dx>0:x.dx<0);assert.ok(Math.abs(x.dx)<=h.c.battleCharacterBody(u).height*.22+1e-9);}
  const hit=draw(340);assert.deepEqual(hit.d,['ult-finisher',3]);assert.equal(hit.dx,0,'back at arm\'s length when the spear lands');
  assert.deepEqual(draw(890).d[0],'basic');h.c.finishHongThuongAction(info);
 }
});
