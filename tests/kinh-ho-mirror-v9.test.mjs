import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';
const h=JSON.parse(readFileSync('assets/characters/kinh-ho-yeu/hero.json')),u=h.battle.actions.ultimate,b=u.cinematic.backdrop,m=JSON.parse(readFileSync(h.vfxMeta));
const hash=b=>createHash('sha256').update(b).digest('hex'),r=readFileSync('src/runtime/authored-hero.js','utf8');
test('Kính Hồ V9: only new backdrop, entire old owner JSON mechanically and visually locked',()=>{
 const copy=structuredClone(h);delete copy.battle.actions.ultimate.cinematic.backdrop;
 assert.equal(hash(JSON.stringify(copy)),'865e624ab83b09062e3d40539091e808fe7466be6f0a90eb6e8b715bbcd71ae6');
 assert.deepEqual(u.hits,[2520]);assert.equal(u.release,2120);assert.equal(u.recovery,3029);assert.equal(u.area.stageVariant.kind,'mirror');
 assert.equal(b.from,u.cinematic.dim.from);assert.equal(b.to+b.out,u.recovery);assert.equal(b.theme,'mirror-tide-v9');
});
test('Five native material pages are content-hashed, compact, and kept in the original hero pack',()=>{
 let bytes=0;
 for(const name of b.art){
  const c=m.clips[name],buf=readFileSync(h.vfxBase+c.file);
  assert.equal(hash(buf),c.sha256);assert.ok(c.file.includes(c.sha256.slice(0,8)));
  const f=buf.toString('ascii',12,16);assert.ok(f==='VP8X'||f==='VP8L');
  const n=f==='VP8L'?buf.readUInt32LE(21):0;
  assert.deepEqual(f==='VP8X'?[1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)]:[1+(n&0x3fff),1+((n>>14)&0x3fff)],[c.atlasWidth,c.atlasHeight]);
  assert.equal(c.cols*c.cellW,c.atlasWidth);assert.equal(c.rows*c.cellH,c.atlasHeight);bytes+=c.atlasWidth*c.atlasHeight*4;
 }
 assert.ok(bytes<8*2**20,bytes);
});
const clips=Object.fromEntries(b.art.map(name=>{const c=m.clips[name];return [name,{...c,pages:[{src:h.vfxBase+c.file,cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]}]}));
const section=(a,z)=>r.slice(r.indexOf(a),r.indexOf(z));
for(const side of ['player','enemy'])for(const count of [1,2,6]){
 test('Mirror tide deterministic rear/front paint, '+side+' '+count+' foe(s), no native state changes',()=>{
  const units=Object.fromEntries(Array.from({length:count},(_,i)=>['e'+i,{x:side==='player'?1060+120*(i%2):420+120*(i%2),y:[340,520,700][Math.floor(i/2)]}]));
  for(const fallback of [null,'missing','reduced','skip']){
   const s=vm.createContext({Math,Number,TEAM_ENEMY:'enemy',WORLD:{width:1600,height:870},getUnit:id=>units[id],authoredBodyHeight:()=>118,authoredVisibleWorldRect:()=>({l:300,t:90,r:1310,b:810}),REDUCED_MOTION:fallback==='reduced',__hvIsSkipping:()=>fallback==='skip',authoredPage:(d,key)=>({...d.clips[key].pages[0],key}),authoredReady:p=>fallback!=='missing'||p.key!=='vfx-khy-mirror'});
   vm.runInContext(section('function authoredCinematicLevel(','function drawAuthoredCinematic(')+section('function authoredBackdropRand(','function authoredBackdropSmoke(')+section('const AUTHORED_KHY_V9_ART=','// themes with a second pass'),s);
   const info={def:{slug:h.slug,clips},spec:u,actor:{team:side},targets:Object.keys(units)},initial=JSON.stringify({units,targets:info.targets,spec:info.spec});
   let total=0,mir=0,fracture=0,front=0,depth=0;
   for(let age=1400;age<=3100;age+=11)for(const over of [false,true]){
    const ops=[];const ctx={save(){depth++},restore(){depth--},translate(...n){assert.ok(n.every(Number.isFinite))},rotate(n){assert.ok(Number.isFinite(n))},fillRect(){},drawImage(im,sx,sy,sw,sh,x,y,w,ht){assert.ok([sx,sy,sw,sh,x,y,w,ht].every(Number.isFinite));assert.ok(sx>=0&&sy>=0&&sx+sw<=im.atlasWidth&&sy+sh<=im.atlasHeight);assert.ok(this.globalAlpha>0&&this.globalAlpha<=1);ops.push(im.key)}};
    s.drawAuthoredMirrorTide(ctx,info,b,age,over);assert.equal(depth,0);assert.ok(ops.length<=40);
    if(fallback||age<=b.from||age>=u.recovery)assert.equal(ops.length,0);
    if(age<2520)assert.ok(!ops.includes('vfx-khy-shard'));
    total+=ops.length;if(ops.includes('vfx-khy-mirror'))mir++;
    if(ops.includes('vfx-khy-shard'))fracture++;
    if(over&&ops.includes('vfx-khy-surge'))front++;
   }
   if(!fallback)assert.ok(total>100&&mir>20&&fracture>10&&front>10,JSON.stringify({total,mir,fracture,front}));
   assert.equal(JSON.stringify({units,targets:info.targets,spec:info.spec}),initial);
  }
 });
}
