import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';import sharp from 'sharp';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const hero=()=>json('assets/characters/lang-nguyet/hero.json'),provenance=()=>json('assets/vfx/lang-nguyet/provenance.json'),ultimate=()=>hero().battle.actions.ultimate;
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex');
const KEYS=['wind-rear','wind-front','floor','mist','inner','fore','ring','contact','native-arrow','leaf'];
test('approved visual-only upgrade preserves exact kit, host, basic, original bow/SFX, raw and effective clock',()=>{
 const h=hero(),u=h.battle.actions.ultimate;delete h.battle.actions.ultimate;
 assert.equal(hash(h),'cb3f59b3b4ef8646f0d87c6d45524bf8fb1221b260939d76223cbedb0231ba24','all non-ultimate data unchanged');
 assert.deepEqual({clip:u.clip,release:u.release,hits:u.hits,vfxEnd:u.vfxEnd,recovery:u.recovery},{clip:'ultimate',release:4110,hits:[4510],vfxEnd:6000,recovery:6000});
 assert.deepEqual(u.sfx,[{cue:'lang-nguyet-ultimate',at:'release',lead:0},{cue:'lang-nguyet-ultimate-vfx',at:'release',lead:0},{cue:'lang-nguyet-ultimate-hit',at:'hit'}]);
 assert.deepEqual(u.cinematic.slowmo,{at:4510,ms:6,factor:.06});assert.equal(json('src/runtime/vfx-timing.json').heroes['lang-nguyet'].ultimate,2200);
 assert.equal(u.cinematic.impact.flash,0);assert.equal(u.cinematic.feel.victim.flash,0);assert.equal(u.area,undefined);
 assert.equal(u.acting.painter,'lang-nguyet');assert.deepEqual(u.acting.sprites,KEYS.map(k=>'vfx-ult-'+k));
 const p=provenance();assert.equal(hash({'vfx-basic':p.clips['vfx-basic'],'vfx-ultimate':p.clips['vfx-ultimate']}),'3082df8d4ee18e7089985df23145620ad4c590db2f907d4981f74783d1915b55');assert.equal(hash(p.sfx),'a45be92498d3ea08ccacf80ab0b97369b79db3bc19c7d27c31f4c3aaf3ab0e63');
 const p2=json('assets/characters/lang-nguyet/runtime-meta.json').clips.ultimate;assert.equal(u.acting.frames.length,p2.frames);
 const b=read('battle.html');assert.ok(b.includes("'lang-nguyet':langNguyet")&&b.includes(JSON.stringify(u.acting.keys)),'canonical painter and data folded into game');
});
test('lossless phased artwork hashes, transparent cell margins and no near-white pixels; exact decoded budget',async()=>{
 const p=provenance(),clips=p.clips;let total=0;
 for(const name of KEYS){const c=clips['vfx-ult-'+name];assert.ok(c);assert.equal(c.pages.length,1,name+' never turns a page mid-cycle');const pg=c.pages[0];assert.equal(pg.frames,c.frames);assert.ok(pg.atlasWidth<=4096&&pg.atlasHeight<=4096);const bytes=pg.atlasWidth*pg.atlasHeight*4;assert.ok(bytes<=12*2**20,name);total+=bytes;
  const file=readFileSync(new URL('../assets/vfx/lang-nguyet/'+pg.file,import.meta.url));assert.equal(createHash('sha256').update(file).digest('hex'),pg.sha256);assert.equal(file.length,pg.bytes);
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});let bright=0,edge=0;
  for(let f=0;f<c.frames;f++){const X=f%pg.cols*c.cellW,Y=Math.floor(f/pg.cols)*c.cellH;for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const i=((Y+y)*info.width+X+x)*4,a=data[i+3];if(a>128&&Math.min(data[i],data[i+1],data[i+2])>200)bright++;if(a>8&&(x===0||y===0||x===c.cellW-1||y===c.cellH-1))edge++;}}
  assert.equal(bright,0,name+' near-white');assert.equal(edge,0,name+' clipped edge');
 }
 for(const k of ['wind-rear','wind-front'])assert.equal(clips['vfx-ult-'+k].frames,12);
 assert.ok(total>0&&total<44*2**20);const body=json('assets/characters/lang-nguyet/runtime-meta.json').clips.ultimate;const cast=total+body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);assert.ok(cast<=28*2**20,`${cast/2**20} MiB`);
 console.log('LĂNG atlas budget',JSON.stringify({totalMiB:total/2**20,castMiB:cast/2**20,maxPageMiB:Math.max(...KEYS.map(k=>clips['vfx-ult-'+k].pages[0].atlasWidth*clips['vfx-ult-'+k].pages[0].atlasHeight*4/2**20))}));
});
function fake(age,{low=false,reduced=false,targets=6,missing=false}={}){
 const ops=[],units=Array.from({length:targets},(_,n)=>({n,row:n%3,col:n>2?1:0,x:870+n*20,y:320+n%3*160,h:91,u:{hp:90000}}));const before=JSON.stringify(units);let depth=0;
 const ctx={globalAlpha:1,save(){depth++},restore(){depth--;this.globalAlpha=1}};
 const finite=(...args)=>assert.ok(args.flat(Infinity).filter(v=>typeof v==='number').every(Number.isFinite));
 const A={age,H:91,L:units,low,wide:false,ctx,X:x=>x,Y:y=>y,P:()=>({x:107,y:440}),k:(a,b)=>Math.max(0,Math.min(1,(age-a)/Math.max(1,b-a))),r:(i,s)=>((Math.sin(i*127.1+s*311.7)*43758.5453)%1+1)%1,
  dot(x,y,r,col,a){finite(x,y,r,a);if(a>.004)ops.push(['dot',col,a])},spr(k,f,x,y,h,o={}){finite(f,x,y,h,o.a??1,o.rot??0);if((o.a??1)>.004)ops.push(['sprite',k,f,o.a??1,o.slot??null]);},sheet(k){return missing?null:(f,x,y,h,a)=>{finite(f,x,y,h,a);ops.push(['sheet',k,f]);};},unit(i,x,y,o){finite(i,x,y,o.rot,o.sx,o.sy);ops.push(['unit',i,x,y]);}};
 const g=vm.createContext({Math,Number,REDUCED_MOTION:reduced});vm.runInContext(read('src/runtime/ult-painters.js'),g);const p=vm.runInContext("ULT_PAINTERS['lang-nguyet']",g);for(const layer of ['floor','mid','over']){ops.push(['layer',layer]);p[layer](A);}assert.equal(depth,0);assert.equal(JSON.stringify(units),before,'painter never mutates HP/positions');return ops;
}
test('real art depth order, adjacent-phase crossfade, actual-target-only contact/rings, lingering and reduced/low-memory fallback',()=>{
 const a=fake(4510),b=fake(4535),c=fake(4750),late=fake(5510),end=fake(6000);
 const index=(ops,kind,key)=>ops.findIndex(v=>v[0]===kind&&(key===undefined||v[1]===key));
 assert.ok(index(a,'sprite','wind-rear')<index(a,'unit')&&index(a,'unit')<index(a,'sprite','wind-front'));
 const phase=ops=>ops.filter(v=>v[0]==='sprite'&&v[1]==='wind-front').map(v=>[v[2],v[3],v[4]]);assert.notDeepEqual(phase(a),phase(b));assert.ok(phase(b).length===2&&phase(b)[0][2]!==phase(b)[1][2]);
 assert.equal(c.filter(v=>v[0]==='unit').length,6);assert.ok(c.some(v=>v[0]==='sprite'&&v[1]==='contact'));
 const one=fake(4700,{targets:1});assert.equal(one.filter(v=>v[0]==='unit').length,1);assert.equal(one.filter(v=>v[0]==='sprite'&&v[1]==='ring').length,1);assert.equal(one.filter(v=>v[0]==='sprite'&&v[1]==='contact').length,1);
 assert.ok(late.some(v=>v[0]==='sprite'&&v[1]==='ring')&&late.some(v=>v[0]==='sheet'&&v[1]==='leaf'));assert.equal(end.filter(v=>v[0]!=='layer').length,0);
 const rm=fake(4510,{reduced:true}),low=fake(4510,{low:true}),missing=fake(4510,{low:true,missing:true});assert.equal(rm.filter(v=>v[0]==='unit').length,0,'no double body in reduced motion');assert.ok(low.filter(v=>v[0]==='sheet').length<a.filter(v=>v[0]==='sheet').length);assert.ok(missing.some(v=>v[0]==='sprite'&&v[1]==='native-arrow'),'small native fallback still paints');
});
