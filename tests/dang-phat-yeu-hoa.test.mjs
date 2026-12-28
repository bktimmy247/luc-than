// The draft keeps one native hit on every occupied enemy, +15 Nộ, and the original skill clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tests/fixtures/dang-phat-vfx-baseline.json'),after=json('assets/characters/dang-phat-yeu-co/hero.json');
const u0=before.battle.actions.ultimate,u1=after.battle.actions.ultimate,pack=json(after.vfxMeta),body=json('assets/characters/dang-phat-yeu-co/runtime-meta.json').clips;
const hash=x=>createHash('sha256').update(x).digest('hex');
test('only presentation changes. AOE 200% on the single native marker, original 60 Nộ cost/+15 self, body, all other logic intact',()=>{
 const A=structuredClone(after),B=structuredClone(before);
 for(const x of [A,B]){delete x.battle.actions.ultimate.acting;delete x.battle.actions.ultimate.cinematic;}
 assert.deepEqual(A,B);assert.deepEqual(u1.hits,[1890]);assert.equal(u1.release,1490);assert.equal(u1.recovery,4032);assert.equal(u1.vfxEnd,3650);
 assert.equal(after.kit.ultimate.fx.power,2);assert.equal(after.kit.ultimate.cost,60);
 // The original authored thorn-rose linger remains intact; the duplicate strike is replaced by the painter.
 assert.deepEqual(u1.cinematic.linger,u0.cinematic.linger);
 assert.deepEqual(u1.cinematic.slowmo,u0.cinematic.slowmo);assert.deepEqual(u1.cinematic.zoom,u0.cinematic.zoom);
 assert.equal(u1.cinematic.impact.flash,0);assert.equal(u1.acting.nativeBody,true);assert.equal(u1.acting.replaceArea,true);assert.equal(u1.acting.readStage,true);
 const timing=json('src/runtime/vfx-timing.json');
 assert.deepEqual(timing.heroes['dang-phat-yeu-co'],{basic:'original',lead:'original'});assert.equal(timing.defaults.ultimate,1800);
 const g=vm.createContext({VFX_TIMING:timing});vm.runInContext(read('src/runtime/vfx-clock.js'),g);
 for(const speed of [1,2,3]){
  const clockOf=u=>({...g.makeVfxClock('dang-phat-yeu-co','ultimate',u.release,u.vfxEnd,speed,u.vfxEnd-u.release),slow:u.cinematic.slowmo});
  for(const at of [u1.release,...u1.hits,u1.recovery])assert.equal(g.vfxClockWall(clockOf(u0),at),g.vfxClockWall(clockOf(u1),at));
 }
 const runtime=read('src/runtime/authored-hero.js');assert.ok(runtime.includes("if(st.nativeBody)return false;"));
 assert.ok(runtime.includes("if(kind==='ultimate'&&!spec.acting?.replaceArea&&typeof legacyUltScene"));
 assert.ok(runtime.includes('!info.stagePlan)info.stagePlan=authoredStagePlan(spec,u,victims,def.clips[spec.area.vfx])'));
 assert.ok(read('src/runtime/ult-acting.js').includes('info.stagePlan||p.previewStage')); // explicit opt-in only
 assert.ok(read('battle.html').includes(JSON.stringify(u1.acting)));
});
test('all new atlas cells are non-empty, content hashed and have transparent outer edges and no white frame; full conservative cast under 28 MiB',async()=>{
 let size=0;for(const p of body.ultimate.pages)size+=p.atlasWidth*p.atlasHeight*4/2**20;
 for(const key of [u1.area.vfx,u1.cinematic.linger.clip]){const c=pack.clips[key];size+=c.atlasWidth*c.atlasHeight*4/2**20;}
 for(const key of u1.acting.sprites){
  const c=pack.clips[key],p=new URL('../'+after.vfxBase+c.file,import.meta.url),raw=readFileSync(p);
  assert.equal(hash(raw),c.sha256);assert.ok(c.file.endsWith(c.sha256.slice(0,8)+'.webp'));const mb=c.atlasWidth*c.atlasHeight*4/2**20;assert.ok(mb<=12);size+=mb;
  const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);
  for(let i=0;i<c.frames;i++){let ink=0;const X=i%c.cols*c.cellW,Y=Math.floor(i/c.cols)*c.cellH;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const off=((Y+y)*info.width+X+x)*4,a=data[off+3];
    if(x===0||x===c.cellW-1||y===0||y===c.cellH-1)assert.equal(a,0,key+' alpha edge');if(a>=8)ink++;
    if(a>=128)assert.ok(Math.min(data[off],data[off+1],data[off+2])<=200,key+' near-white');}
   assert.ok(ink>20,key+' nonempty cell '+i);
  }
 }
 assert.ok(size<=28,'full concurrent cast '+size.toFixed(3)+' MiB');
 for(const c of u1.sfx){assert.equal(before.sfx[c.cue],after.sfx[c.cue]);assert.ok(existsSync(new URL('../assets/audio/sfx/'+after.sfx[c.cue],import.meta.url)));}
});
function scope(slots,reduced=false){
 const units=slots.map(i=>({id:'foe'+i,slot:i,hp:90000,x:240+(i>2?78:0),y:320+(i%3)*143,h:95}));
 const g=vm.createContext({Math,Number,Map,Set,Array,Object,String,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:reduced,TEAM_ENEMY:2,document:{createElement:()=>({getContext:()=>null})},getUnit:id=>units.find(u=>u.id===id)});
 g.window=g;vm.runInContext(read('src/runtime/authored-hero.js'),g);vm.runInContext(read('src/runtime/ult-painters.js'),g);
 g.authoredBodyHeight=u=>u.h||95;
 const actor={id:'me',x:110,y:410,h:95,team:1},basePlan=g.authoredHitPlan(u1,units.map(u=>u.id));
 assert.deepEqual(Array.from(basePlan[0].targets),units.map(u=>u.id));
 const native=g.authoredStagePlan(u1,actor,units,pack.clips[u1.area.vfx]);
 const hitPlan=native.hits.map(h=>({at:h.at,index:h.i,targets:[h.id]}));
 const P=vm.runInContext('ULT_PAINTERS["dang-phat-yeu-hoa"]',g);return {hitPlan,P,units};
}
function frame(P,hitPlan,units,t){
 const draws=[];const L=units.map((u,n)=>({...u,u,n,row:u.slot%3,col:u.slot>=3?1:0}));
 const A={age:t,H:95,L,hitPlan,k:(a,b)=>{const v=Math.max(0,Math.min(1,(t-a)/Math.max(1,b-a)));return v*v*(3-2*v);},r:(i,s)=>{const x=Math.sin(i*12.1+s*31.1)*14753;return x-Math.floor(x);},low:false,X:x=>x,Y:y=>y,P:(ref,dx=0,dy=0)=>({x:110+dx*95,y:410+dy*95}),dot(...v){assert.ok(v.slice(0,3).every(Number.isFinite));},spr(k,f,x,y,h,o){assert.ok(pack.clips['vfx-ult-'+k],k);assert.ok([f,x,y,h,o.a??1].every(Number.isFinite),k);assert.ok(h>0&&f>=0&&f<pack.clips['vfx-ult-'+k].frames,k);if((o.a??1)>.004)draws.push({k,f,x,y,h,o});}};
 for(const z of ['floor','mid','over'])P[z](A);return draws;
}
for(const slots of [[0,1,2,3,4,5],[1,4],[5]])for(const reduced of [false,true])test('one bite per target at its exact native chain stage, no fake empty slot: '+slots.join(',')+' reduced='+reduced,()=>{
 const {hitPlan,P,units}=scope(slots,reduced),orig=JSON.stringify(units);
 assert.deepEqual(Array.from(hitPlan.flatMap(h=>h.targets)).sort(),units.map(x=>x.id).sort());
 assert.equal(hitPlan.length,slots.length);
 assert.equal(Math.min(...hitPlan.map(h=>h.at)),1890);
 if(slots.length>1)assert.ok(Math.max(...hitPlan.map(h=>h.at))>1890,'native chain is staggered');
 for(const h of hitPlan){
  const q=units.find(u=>u.id===h.targets[0]),x=q.x-(q.slot>=3?.48:.42)*q.h,y=q.y+.055*q.h;
  const plant=d=>d.k==='dp-plant'&&d.f===12&&Math.abs(d.x-x)<.001&&Math.abs(d.y-y)<.001;
  assert.ok(!frame(P,hitPlan,units,h.at-1).some(plant),'no early bite '+q.id);
  const hit=frame(P,hitPlan,units,h.at);assert.equal(hit.filter(d=>plant(d)&&!d.o.clip).length,1,'one native whole bite '+q.id+' @'+h.at);
  assert.ok(hit.some(d=>d.k==='dp-vine'&&Math.abs(d.x-(q.x+(q.slot>=3?.16:-.14)*q.h))<.001&&Math.abs(d.y-(q.y-.28*q.h))<.001),'hair tip '+q.id+' @'+h.at);
 }
 for(let t=0;t<=u1.recovery;t+=17)for(const d of frame(P,hitPlan,units,t))assert.ok(d.o.a>=0&&d.o.a<=1.000001);
 assert.equal(frame(P,hitPlan,units,Math.max(...hitPlan.map(h=>h.at))+481).filter(x=>x.k==='dp-vine').length,0);
 assert.equal(frame(P,hitPlan,units,4032).length,0);
 assert.equal(JSON.stringify(units),orig);
});
