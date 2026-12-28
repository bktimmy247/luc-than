import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';import sharp from 'sharp';
const root='assets/vfx/hoa-nghiet-nu/',hpath='assets/characters/hoa-nghiet-nu/hero.json';
const hero=()=>JSON.parse(readFileSync(hpath,'utf8')),pack=()=>JSON.parse(readFileSync(root+'provenance.json','utf8'));
const keys=['grove','root','floor','bloom','heal','petal'].map(k=>'vfx-nb-'+k),sha=b=>createHash('sha256').update(b).digest('hex'),str=x=>JSON.stringify(x,null,2)+'\n';
const runtime=readFileSync('src/runtime/authored-hero.js','utf8'),clips=pack().clips,u=hero().battle.actions.ultimate,bd=u.cinematic.backdrop;
test('exact native Hoa Nghiet Nu ultimate stage, owner umbrella body/plant art, damage/Heal/Lifesteal and timing retained',()=>{
 const h=hero(),q=h.battle.actions.ultimate,p=pack();
 assert.equal(q.release,1930);assert.deepEqual(q.hits,[2330]);assert.equal(q.recovery,4032);assert.equal(q.vfxEnd,4032);
 assert.equal(q.area.stage.mode,'wave');assert.equal(q.area.stageVariant.kind,'trail');assert.equal(h.kit.ultimate.fx.power,2);
 assert.equal(h.kit.ultimate.fx.target,'aoe_enemy');assert.equal(h.kit.ultimate.cost,60);assert.equal(h.battle.tempo.ultimate,1.2);
 const effect=readFileSync('src/domain/combat/authored-effects-registry.mjs','utf8');
 assert.match(effect,/hoa_nghiet_nu:.*"pctAtk":0\.6.*"status":"lifesteal","value":0\.15,"turns":2/);
 assert.deepEqual(q.cinematic.backdrop.art,keys);assert.equal(q.cinematic.backdrop.theme,'nightbloom');assert.equal(q.cinematic.backdrop.to+q.cinematic.backdrop.out,4032);
 assert.deepEqual(q.sfx.slice(-2).map(x=>[x.cue,x.at]),[['hoa-nghiet-nu-ultimate-thorn-snap','release'],['hoa-nghiet-nu-ultimate-sap','hit']]);
 q.sfx.splice(-2);delete q.cinematic.backdrop;for(const k of keys)delete p.clips[k];
 for(const k of ['hoa-nghiet-nu-ultimate-thorn-snap','hoa-nghiet-nu-ultimate-sap']){delete h.sfx[k];delete p.sfx[k];}
 assert.equal(sha(str(h)),'2f7c1aa8c9a3b8d5f517b666f599f2e1fbe532c1ad23eacc7a22099b22000b52');
 assert.equal(sha(str(p)),'70125e7871a025dad4e4ab46f852494d7aa460d7b3eb2e5da5077fb96b7d039f');
});
test('six content-hashed source-over atlases with clean transparent edge, no near-white and cast texture budget',async()=>{
 let sum=0;for(const k of keys){
  const c=clips[k],f=readFileSync(root+c.file);assert.equal(sha(f),c.sha256);
  const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);assert.equal(c.blend,'source-over');sum+=info.width*info.height*4;
  assert.ok(c.atlasWidth<=4096&&c.atlasHeight<=4096&&c.atlasWidth*c.atlasHeight*4<=12*2**20);
  for(let i=0;i<c.frames;i++)for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
   const index=((Math.floor(i/c.cols)*c.cellH+y)*info.width+i%c.cols*c.cellW+x)*4;
   if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(data[index+3],0,k+' padded edge');
   assert.ok(!(data[index+3]>=128&&Math.min(data[index],data[index+1],data[index+2])>200),k+' near-white');
  }
 }
 assert.ok(sum<=10*2**20);const a=JSON.parse(readFileSync('assets/characters/hoa-nghiet-nu/runtime-meta.json','utf8')).clips.ultimate;
 const body=a.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0),old=['vfx-ultimate','vfx-basic'].reduce((n,key)=>n+clips[key].atlasWidth*clips[key].atlasHeight*4,0);
 assert.ok(sum+body+old<=27*2**20);
});
function scope({enemy=false,size=6,reduced=false,skip=false,ready=true,mobile=true}={}){
 const xs=enemy?(mobile?[720,630]:[530,390]):(mobile?[870,960]:[1070,1230]),as=enemy?(mobile?[960,870]:[1230,1070]):(mobile?[630,720]:[390,530]);
 const slots=Array.from({length:size},(_,i)=>({id:'e'+i,x:xs[Math.floor(i/3)],y:[340,520,700][i%3],slot:i,team:enemy?'player':'enemy',h:91,hp:90}));
 const allies=Array.from({length:6},(_,i)=>({id:i===1?'me':'a'+i,x:as[Math.floor(i/3)],y:[340,520,700][i%3],slot:i,team:enemy?'enemy':'player',h:91,hp:90})),actor=allies[1];
 const map=Object.fromEntries([...slots,...allies].map(t=>[t.id,t]));const def={clips:Object.fromEntries(keys.map(k=>{const c=clips[k];return[k,{...c,pages:[{cols:c.cols,rows:c.rows,src:c.file}]}]}))};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,units:[...slots,...allies],__hvIsSkipping:()=>skip,getUnit:id=>map[id],authoredBodyHeight:t=>t.h,
 battleViewportSize:()=>({width:mobile?390:960,height:mobile?804:540}),battleWorldCropForViewport:()=>mobile?{left:589,right:1011,top:0,bottom:870,width:422,height:870}:{left:0,right:1600,top:0,bottom:870,width:1600,height:870},
 authoredPage:(d,k)=>({key:k,w:d.clips[k].atlasWidth,h:d.clips[k].atlasHeight}),authoredReady:()=>ready});
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 const info={actor,spec:u,def,targets:slots.map(t=>t.id),stagePlan:{hits:slots.map((t,i)=>({...t,at:2330+Math.floor(i/3)*560,h:t.h}))}};
 return {s,info,slots,allies};
}
function recorder(){
 let depth=0,ops=0,images={},bad=[],trans=[];const target={};
 const ctx=new Proxy(target,{get(_,k){
  if(k in target)return target[k];
  if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;
  if(k==='drawImage')return(im,sx,sy,sw,sh,x,y,w,h)=>{ops++;images[im.key]=(images[im.key]||0)+1;if(![sx,sy,sw,sh,x,y,w,h].every(Number.isFinite)||sx<0||sy<0||sw<=0||sh<=0||sx+sw>im.w||sy+sh>im.h||w<=0||h<=0)bad.push(k);};
  if(k==='translate')return(x,y)=>{trans.push([x,y]);if(![x,y].every(Number.isFinite))bad.push(k)};
  if(k==='fillRect')return(...a)=>{ops++;if(!a.every(Number.isFinite))bad.push(k);};
  return(...a)=>{if(a.some(x=>typeof x==='number'&&!Number.isFinite(x)))bad.push(k);};
 },set(_,k,v){if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha');if(k==='filter'||k==='shadowBlur')bad.push(k);target[k]=v;return true;}});
 return {ctx,images,bad,trans,depth:()=>depth,ops:()=>ops};
}
test('native stage-plan source contact times drive visuals; allied sap starts only at the first real hit; mirrored and partial targets',()=>{
 for(const enemy of [false,true])for(const mobile of [true,false])for(const size of [2,6]){
  const {s,info,slots}=scope({enemy,mobile,size}),r=recorder();
  s.drawAuthoredBackdrop(r.ctx,info,bd,2329,false);s.drawAuthoredBackdrop(r.ctx,info,bd,2329,true);
  assert.equal(r.images['vfx-nb-heal'],undefined,'no fake preheal');
  for(const age of [2330,2430,2890,3060,3510,3950]){
   const q=recorder();s.drawAuthoredBackdrop(q.ctx,info,bd,age,false);s.drawAuthoredBackdrop(q.ctx,info,bd,age,true);
   assert.deepEqual(q.bad,[],String(age));assert.equal(q.depth(),0);assert.ok(q.ops()<170,'bounded in-game draw count');
   if(age===2430)assert.ok(q.images['vfx-nb-heal']>0,'true heal from first contact');
  }
  assert.equal(info.stagePlan.hits.length,size);assert.deepEqual(info.stagePlan.hits.map(h=>h.at),slots.map((_,i)=>2330+Math.floor(i/3)*560));
 }
});
test('all six layers appear, reduced motion and absent art safely fallback, skip draws nothing',()=>{
 for(const reduced of [false,true]){
  const {s,info}=scope({reduced});const images={};
  for(let age=1030;age<=4050;age+=17){
   const q=recorder();s.drawAuthoredBackdrop(q.ctx,info,bd,age,false);s.drawAuthoredBackdrop(q.ctx,info,bd,age,true);
   assert.deepEqual(q.bad,[]);assert.equal(q.depth(),0);assert.ok(q.ops()<170);
   for(const [k,v]of Object.entries(q.images))images[k]=(images[k]||0)+v;
  }
  for(const k of keys.filter(k=>!reduced||!k.endsWith('petal')))assert.ok(images[k]>0,k);
 }
 for(const flags of [{skip:true},{ready:false}]){
  const {s,info}=scope(flags),q=recorder();s.drawAuthoredBackdrop(q.ctx,info,bd,2200,false);
  assert.ok(!info.nightbloomActive);assert.equal(q.ops(),0);
 }
});
test('folded runtime has exact content-hashed art and both added cues; numbers on top are active-only',()=>{
 const html=readFileSync('battle.html','utf8'),m=readFileSync('src/ui/folded/mobile-render-sfx-head.html','utf8');
 for(const k of keys)assert.ok(html.includes(clips[k].file),k);
 for(const cue of ['hoa-nghiet-nu-ultimate-thorn-snap','hoa-nghiet-nu-ultimate-sap'])assert.ok(m.includes(cue));
 const state={battleId:3},authoredActions=new Set(),g=vm.createContext({state,authoredActions,REDUCED_MOTION:false,__hvIsSkipping:()=>false});
 vm.runInContext(readFileSync('src/runtime/ult-acting.js','utf8'),g);assert.equal(g.ultActing.numbersOnTop(),false);
 authoredActions.add({spec:u,nightbloomActive:true,battleId:3,start:100});assert.equal(g.ultActing.numbersOnTop(),true);state.battleId=4;assert.equal(g.ultActing.numbersOnTop(),false);
});
