// Native combat and actual atlas contract for the overnight Nguyệt Diệp review.
// Tests deliberately compare the exact before source, including old vfx-timing and slowmo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tests/fixtures/nguyet-diep-vfx-baseline.json'),after=json('assets/characters/nguyet-diep/hero.json');
const u0=before.battle.actions.ultimate,u1=after.battle.actions.ultimate,pack=json(after.vfxMeta),body=json('assets/characters/nguyet-diep/runtime-meta.json').clips;
const hash=x=>createHash('sha256').update(x).digest('hex');
test('the review only changes ultimate presentation. Actual 18 markers, occupied order, 92.5%, healing, status, and all native clocks are identical',()=>{
 const A=structuredClone(after),B=structuredClone(before);for(const x of [A,B]){delete x.battle.actions.ultimate.acting;delete x.battle.actions.ultimate.cinematic;}assert.deepEqual(A,B);
 assert.equal(u1.hits.length,18);assert.equal(after.kit.ultimate.fx.power,.925);
 assert.deepEqual(u0.hits,u1.hits);assert.deepEqual(u1.order,[0,1,2,5,4,3]);assert.equal(u1.waves,3);
 assert.deepEqual(u0.cinematic.slowmo,u1.cinematic.slowmo);assert.deepEqual(u0.cinematic.zoom,u1.cinematic.zoom);assert.equal(u1.cinematic.impact.flash,0);
 const timing=json('src/runtime/vfx-timing.json');assert.deepEqual(timing.heroes['nguyet-diep'],{ultimate:3900,basic:'original',lead:'original'});
 const g=vm.createContext({VFX_TIMING:timing});vm.runInContext(read('src/runtime/vfx-clock.js'),g);for(const speed of [1,2,3]){const clockOf=u=>({...g.makeVfxClock('nguyet-diep','ultimate',u.release,u.vfxEnd,speed,u.vfxEnd-u.release),slow:u.cinematic.slowmo});
 for(const at of [u1.release,...u1.hits,u1.recovery])assert.equal(g.vfxClockWall(clockOf(u0),at),g.vfxClockWall(clockOf(u1),at));}
 assert.ok(read('src/runtime/authored-hero.js').includes("if(st.nativeBody)return false;"));
 assert.ok(read('battle.html').includes(JSON.stringify(u1.acting)));
});
test('every new atlas has real zero-alpha outer edges, content-hash names, no near-white center, and the entire cast fits under 28 MiB',async()=>{
 let size=0;
 const c=body.ultimate;for(const pg of c.pages)size+=pg.atlasWidth*pg.atlasHeight*4/2**20;
 const old=pack.clips[u1.area.vfx];size+=old.atlasWidth*old.atlasHeight*4/2**20;
 for(const key of u1.acting.sprites){
  const c=pack.clips[key],p=new URL('../'+after.vfxBase+c.file,import.meta.url),raw=readFileSync(p);
  assert.equal(hash(raw),c.sha256);assert.ok(c.file.endsWith(c.sha256.slice(0,8)+'.webp'));const mb=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(mb<=12);size+=mb;
  const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);
  for(let i=0;i<c.frames;i++){let ink=0;const X=i%c.cols*c.cellW,Y=Math.floor(i/c.cols)*c.cellH;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const off=((Y+y)*info.width+X+x)*4,a=data[off+3];if(x===0||x===c.cellW-1||y===0||y===c.cellH-1)assert.equal(a,0,key+' cell '+i+' alpha edge');if(a>=8)ink++;if(a>=128){assert.ok(Math.min(data[off],data[off+1],data[off+2])<=200,key+' near-white');}}
   assert.ok(ink>20,key+' nonempty cell '+i);
  }
 }
 assert.ok(size<=28,'full concurrent cast '+size.toFixed(3)+' MiB');
 // No changes or invented SFX; the approved source WAVs remain the actual cues.
 for(const cue of u1.sfx){assert.equal(before.sfx[cue.cue],after.sfx[cue.cue]);assert.ok(existsSync(new URL('../assets/audio/sfx/'+after.sfx[cue.cue],import.meta.url)));}
});
function scope(slots){
 const units=slots.map(i=>({id:'foe'+i,slot:i,hp:90000,x:240+(i>2?78:0),y:320+(i%3)*143,h:95}));
 const g=vm.createContext({Math,Number,Map,Set,Array,Object,String,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>units.find(u=>u.id===id)});
 g.window=g;vm.runInContext(read('src/runtime/authored-hero.js'),g);vm.runInContext(read('src/runtime/ult-painters.js'),g);
 const plan=g.authoredHitPlan(u1,units.map(u=>u.id)),hitPlan=u1.hits.map((at,i)=>({at,index:plan[i].index,targets:plan[i].targets}));
 const P=vm.runInContext('ULT_PAINTERS["nguyet-diep-kiem-tran"]',g);
 return {hitPlan,P,units};
}
function frame(P,hitPlan,units,t,reduced=false){
 const draws=[];const L=units.map((u,n)=>({...u,u,n,row:u.slot%3,col:u.slot>=3?1:0}));
 const A={age:t,H:95,L,hitPlan,k:(a,b)=>{const v=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)));return v*v*(3-2*v);},r:(i,s)=>{const x=Math.sin(i*12.1+s*31.1)*14753;return x-Math.floor(x);},low:false,X:x=>x,Y:y=>y,P:()=>({x:110,y:410}),friends:()=>[{x:75,y:410,h:93}],dot(...v){assert.ok(v.slice(0,3).every(Number.isFinite));},spr(k,f,x,y,h,o){assert.ok(pack.clips['vfx-ult-'+k],k);assert.ok([f,x,y,h,o.a??1].every(Number.isFinite),k);assert.ok(h>0&&f>=0&&f<pack.clips['vfx-ult-'+k].frames,k);if((o.a??1)>.004)draws.push({k,f,x,y,h,o});}};
 for(const z of ['floor','mid','over'])P[z](A);return draws;
}
for(const slots of [[0,1,2,3,4,5],[1,4],[5]])test('each occupied slot gets exactly three tip contacts, no fake sword on missing lanes: '+slots.join(','),()=>{
 const {hitPlan,P,units}=scope(slots),expected=hitPlan.filter(p=>p.targets.length);
 assert.equal(expected.length,3*slots.length);
 const all0=JSON.stringify(units);
 for(const {at,targets,index} of expected){
  const q=units.find(x=>x.id===targets[0]);
  const hits=frame(P,hitPlan,units,at).filter(x=>x.k==='nd-sword');
  assert.ok(hits.some(d=>Math.abs(d.y-(q.y-.045*q.h))<1&&Math.abs(d.x-q.x)<q.h*.16), 'tip on native target at '+at);
  const before=frame(P,hitPlan,units,at-85).filter(x=>x.k==='nd-sword');
  assert.ok(before.some(d=>d.y<q.y-.08*q.h),'tip travels downward, no fall-free drift');
 }
 for(let t=0;t<=u1.recovery;t+=17){const D=frame(P,hitPlan,units,t);for(const d of D)assert.ok(d.o.a>=0&&d.o.a<=1.000001);}
 if(slots.length<6){const finalHit=expected.at(-1).at;assert.equal(frame(P,hitPlan,units,Math.min(u1.recovery,finalHit+220)).filter(x=>x.k==='nd-sword').length,0);}
 assert.equal(JSON.stringify(units),all0);
});
