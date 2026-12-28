import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import sharp from 'sharp';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const slug='tam-lo-hong-nu',HERO='assets/characters/'+slug+'/hero.json',VFX='assets/vfx/'+slug+'/provenance.json',BASE='25a143d51c3a3655dc01a8f9338b3d7634fffc70';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),now=json(HERO),spec=now.battle.actions.ultimate,meta=json(VFX),clips=meta.clips,body=json('assets/characters/'+slug+'/runtime-meta.json').clips.ultimate;
const old=p=>{try{return JSON.parse(execFileSync('git',['show',BASE+':'+p],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));}catch{return null;}};
test('owner original heart-salvo kit, clock, cue and stage plan stay byte-identical apart from furnace visual metadata',()=>{
 const previous=old(HERO);if(previous){const n=structuredClone(now);delete n.battle.actions.ultimate.cinematic.furnace;assert.deepEqual(n,previous);}
 assert.deepEqual([spec.release,spec.hits,spec.vfxEnd,spec.recovery],[1430,[1830],3590,4032]);assert.equal(now.battle.tempo.ultimate,1.2);
 assert.equal(spec.area.stage.mode,'volley');assert.equal(spec.area.stageVariant.kind,'salvo');assert.equal(spec.area.stageVariant.n,3);
 assert.equal(now.kit.ultimate.fx.power,2);assert.equal(spec.sfx.length,3);
});
test('real authored effects: first target impact heals injured ally exactly once; every enemy receives one damage and burn',()=>{
 const u=(id,key,team,slot,more={})=>({id,sourceId:'hero_splus_'+key,team,slot,hp:100000,maxHp:100000,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...more});
 const e=createSplusCombat({units:[u('me','tam_lo_hong_nu',1,0),u('friend','a',1,1,{hp:40000}),u('enemy1','b',2,0),u('enemy2','c',2,1)],rng:()=>.5});e.start();
 const cast=e.act('me','ultimate','enemy1',{deferAuthored:true});assert.ok(cast.ok);assert.equal(e.events.filter(x=>x.type==='heal'&&x.targetId==='friend').length,0);
 e.resolveAuthoredImpact('me',cast.castId,'enemy1',0);
 const heal=e.events.filter(x=>x.type==='heal'&&x.targetId==='friend');assert.equal(heal.length,1);assert.ok(heal[0].amount>0);
 assert.ok(e.hasStatus('enemy1','burn'));
 e.resolveAuthoredImpact('me',cast.castId,'enemy2',0);e.finishAuthoredCast('me',cast.castId);
 assert.equal(e.events.filter(x=>x.type==='heal'&&x.targetId==='friend').length,1);assert.ok(e.hasStatus('enemy2','burn'));
 for(const id of ['enemy1','enemy2'])assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId==='me'&&x.targetId===id&&x.action==='ultimate'&&!x.secondary).length,1);
});
test('new baked pages have intact hashes/alpha, no near-white or hard edge, and cast stays under 28 MiB',async()=>{
 let total=0,peak=0;
 for(const k of spec.cinematic.furnace.art){const c=clips[k];assert.ok(c);for(const p of c.pages){
  const file='assets/vfx/'+slug+'/'+p.file,buf=readFileSync(file);assert.equal(createHash('sha256').update(buf).digest('hex'),p.sha256);
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,p.cols*c.cellW);assert.equal(info.height,p.rows*c.cellH);
  const mib=info.width*info.height*4/2**20;total+=mib;peak=Math.max(peak,mib);assert.ok(mib<=12);
  let visible=0;for(let n=0;n<p.frames;n++)for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const a=((Math.floor(n/p.cols)*c.cellH+y)*info.width+n%p.cols*c.cellW+x)*4;if(data[a+3]>=16){visible++;assert.ok(Math.min(data[a],data[a+1],data[a+2])<=235,k);assert.ok(x>0&&y>0&&x<c.cellW-1&&y<c.cellH-1,k);}}
  assert.ok(visible>0,k);
 }}
 const oldMiB=['vfx-basic','vfx-ultimate'].reduce((n,k)=>n+clips[k].atlasWidth*clips[k].atlasHeight*4/2**20,0);
 const bodyMiB=body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4/2**20,0);
 assert.ok(total+oldMiB+bodyMiB<=28);
 console.log('Tam Lo new decoded',total.toFixed(3),'MiB; conservative old clips + body + new',(total+oldMiB+bodyMiB).toFixed(3),'MiB; peak page',peak.toFixed(3),'MiB');
});
function fixture(team='player',count=6,reduced=false,skip=false){
 const caster={id:'me',hp:100000,team,x:team==='player'?535:1065,y:520,slot:0,h:230},friend={id:'friend',hp:40000,team,x:caster.x-(team==='player'?180:-180),y:520,slot:4,h:230};
 const foe=team==='player'?'enemy':'player',enemies=Array.from({length:count},(_,i)=>({id:'e'+i,team:foe,hp:100000,x:(team==='player'?1065:535)+(i>=3?(team==='player'?170:-170):0),y:340+180*(i%3),slot:i,h:230,statuses:[]}));
 const units=[caster,friend,...enemies],g={Math,Number,Map,Set,Array,Object,String,JSON,Promise,console,performance:{now:()=>0},state:{battleId:1},document:{createElement:()=>({getContext:()=>null}),querySelector:()=>null},REDUCED_MOTION:reduced,TEAM_ENEMY:'enemy',__hvIsSkipping:()=>skip,getUnit:id=>units.find(u=>u.id===id),units};g.window=g;vm.createContext(g);
 for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(read(f),g,{filename:f});g.authoredBodyHeight=u=>u.h||230;
 let depth=0,draws=[];const ctx=new Proxy({globalAlpha:1},{get(t,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;if(k in t)return t[k];return(...a)=>a.forEach(o=>{if(typeof o==='number')assert.ok(Number.isFinite(o),String(k));});},set(t,k,v){if(typeof v==='number')assert.ok(Number.isFinite(v));t[k]=v;return true;}});
 g.authoredSprite=(c,d,key,fr,x,y,s)=>{assert.ok(d.clips[key]);assert.ok(fr>=0&&fr<d.clips[key].frames);assert.ok(Number.isFinite(s)&&s>0);draws.push(key);return true;};
 const def={slug,clips},info={actor:caster,targets:enemies.map(e=>e.id),spec,def,start:0};info.stagePlan=g.authoredStagePlan(spec,caster,enemies,clips[spec.area.vfx]);
 return {g,ctx,info,units,friend,enemies,draws,depth:()=>depth};
}
test('read-only furnace painter tracks only actual native salvo markers, finite bounded layers, no fake heal, mirrored teams and sparse foes',()=>{
 const previous=old(HERO)?.battle.actions.ultimate||spec;
 for(const team of ['player','enemy'])for(const n of [1,2,6])for(const reduced of [false,true]){
  const q=fixture(team,n,reduced),{g,ctx,info,units,friend,enemies,draws}=q;
  const baseline=g.authoredStagePlan(previous,info.actor,enemies,clips[spec.area.vfx]);
  assert.equal(JSON.stringify(info.stagePlan),JSON.stringify(baseline));assert.equal(info.stagePlan.hits.length,n);
  const plan=JSON.stringify(info.stagePlan),before=JSON.stringify(units);let any=0;
  for(let age=0;age<spec.recovery+200;age+=35){
   draws.length=0;g.drawTamLoFurnace(ctx,info,age,true);g.drawAuthoredStage(ctx,info,age);
   assert.equal(q.depth(),0);assert.ok(draws.length<=220);assert.ok(!draws.some(k=>k.includes('heal')), 'fully unchanged HP must not show heal');any+=draws.length;
  }
  assert.ok(any>0);assert.equal(JSON.stringify(info.stagePlan),plan);assert.equal(JSON.stringify(units),before);
 }
 const q=fixture();q.g.drawTamLoFurnace(q.ctx,q.info,1600,true);q.friend.hp+=700;q.draws.length=0;q.g.drawTamLoFurnace(q.ctx,q.info,1830,true);q.g.drawAuthoredStage(q.ctx,q.info,1830);assert.ok(q.draws.some(k=>k.includes('heal')),'native observed positive HP delta shows recovery');assert.equal(q.friend.hp,40700);
 const skip=fixture('player',6,false,true);skip.g.drawTamLoFurnace(skip.ctx,skip.info,1830,true);skip.g.drawAuthoredStage(skip.ctx,skip.info,1830);assert.equal(skip.draws.length,0);
});
