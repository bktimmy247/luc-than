import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';import sharp from 'sharp';
const root='assets/vfx/toan-ban-thuong-nhan/',path='assets/characters/toan-ban-thuong-nhan/hero.json',hero=()=>JSON.parse(readFileSync(path,'utf8')),pack=()=>JSON.parse(readFileSync(root+'provenance.json','utf8'));
const keys=['abacus','coin','trail','blast','floor','haze'].map(k=>'vfx-ga-'+k),sha=b=>createHash('sha256').update(b).digest('hex'),str=x=>JSON.stringify(x,null,2)+'\n';
const runtime=readFileSync('src/runtime/authored-hero.js','utf8'),clips=pack().clips,u=hero().battle.actions.ultimate,bd=u.cinematic.backdrop;
test('original Toan Ban ultimate body, native stage/rain, 200% AOE, crit damage+30%, execute below 15%, exact config and original SFX',()=>{
 const h=hero(),a=h.battle.actions.ultimate,p=pack();
 assert.equal(a.release,2120);assert.deepEqual(a.hits,[2520]);assert.equal(a.recovery,3029);assert.equal(a.vfxEnd,3029);
 assert.equal(a.area.stage.mode,'volley');assert.equal(a.area.stageVariant.kind,'rain');assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.fx.target,'aoe_enemy');assert.equal(h.kit.ultimate.cost,60);assert.equal(h.battle.tempo.ultimate,1.2);
 assert.match(readFileSync('src/domain/combat/authored-effects-registry.mjs','utf8'),/toan_ban_thuong_nhan:.*"status":"critDamage","value":0\.3,"turns":2.*"do":"execute","belowHp":0\.15/);
 assert.deepEqual(a.cinematic.backdrop.art,keys);assert.equal(a.cinematic.backdrop.to+a.cinematic.backdrop.out,3029);
 assert.deepEqual(a.sfx.slice(-2).map(x=>[x.cue,x.at]),[['toan-ban-thuong-nhan-ultimate-count','release'],['toan-ban-thuong-nhan-ultimate-coinfall','hit']]);
 a.sfx.splice(-2);delete a.cinematic.backdrop;for(const k of keys)delete p.clips[k];
 for(const k of ['toan-ban-thuong-nhan-ultimate-count','toan-ban-thuong-nhan-ultimate-coinfall']){delete h.sfx[k];delete p.sfx[k];}
 assert.equal(sha(str(h)),'115d603b42a96be09a3b5efc2fd527ff6df929978d3f5c691e8ef07537dc0a35');
 assert.equal(sha(str(p)),'98ef670666a5423dfc0734142b439dfa85e8eea37089503c4df4e8040ae0b67e');
});
test('six content-addressed RGBA atlas pages, clean transparent edges, no near-white, antique coin true square opening, ≤3.5 MiB new',async()=>{
 let sum=0;for(const k of keys){
  const c=clips[k],f=readFileSync(root+c.file);assert.equal(sha(f),c.sha256);
  const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);assert.equal(c.blend,'source-over');sum+=info.width*info.height*4;
  assert.ok(c.atlasWidth<=4096&&c.atlasHeight<=4096&&c.atlasWidth*c.atlasHeight*4<=12*2**20);
  for(let i=0;i<c.frames;i++)for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
   const z=((Math.floor(i/c.cols)*c.cellH+y)*info.width+i%c.cols*c.cellW+x)*4;
   if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(data[z+3],0,k+' alpha edge');
   assert.ok(!(data[z+3]>=128&&Math.min(data[z],data[z+1],data[z+2])>200),k+' near-white');
  }
  if(k.endsWith('coin'))assert.ok(data[(Math.floor(c.cellH*.49)*info.width+Math.floor(c.cellW*.482))*4+3]<20,'true cut-out transparent square');
 }
 assert.ok(sum<=3.5*2**20);
 const a=JSON.parse(readFileSync('assets/characters/toan-ban-thuong-nhan/runtime-meta.json','utf8')).clips.ultimate,body=a.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0),old=['vfx-ultimate','vfx-basic'].reduce((n,k)=>n+clips[k].atlasWidth*clips[k].atlasHeight*4,0);
 assert.ok(sum+body+old<=28*2**20);
});
function scope({enemy=false,size=6,reduced=false,skip=false,ready=true,mobile=true}={}){
 const xs=enemy?(mobile?[720,630]:[530,390]):(mobile?[870,960]:[1070,1230]),as=enemy?(mobile?[960,870]:[1230,1070]):(mobile?[630,720]:[390,530]);
 const slots=Array.from({length:size},(_,i)=>({id:'e'+i,x:xs[Math.floor(i/3)],y:[340,520,700][i%3],slot:i,team:enemy?'player':'enemy',h:91,hp:90}));
 const actor={id:'me',x:as[1],y:520,team:enemy?'enemy':'player',h:91,hp:90},map=Object.fromEntries([...slots,actor].map(t=>[t.id,t])),def={clips:Object.fromEntries(keys.map(k=>{const c=clips[k];return[k,{...c,pages:[{cols:c.cols,rows:c.rows,src:c.file}]}]}))};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,__hvIsSkipping:()=>skip,getUnit:id=>map[id],authoredBodyHeight:t=>t.h,battleViewportSize:()=>({width:mobile?390:960,height:mobile?804:540}),battleWorldCropForViewport:()=>mobile?{left:589,right:1011,top:0,bottom:870,width:422,height:870}:{left:0,right:1600,top:0,bottom:870,width:1600,height:870},authoredPage:(d,k)=>({key:k,w:d.clips[k].atlasWidth,h:d.clips[k].atlasHeight}),authoredReady:()=>ready});
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 const info={actor,spec:u,def,targets:slots.map(t=>t.id),stagePlan:{hits:slots.map((t,i)=>({...t,at:2520+i*30}))}};
 return {s,info,slots};
}
function recorder(){
 let depth=0,ops=0,images={},bad=[];const target={};
 const ctx=new Proxy(target,{get(_,k){
  if(k in target)return target[k];if(k==='save')return()=>depth++;if(k==='restore')return()=>depth--;
  if(k==='drawImage')return(im,sx,sy,sw,sh,x,y,w,h)=>{ops++;images[im.key]=(images[im.key]||0)+1;if(![sx,sy,sw,sh,x,y,w,h].every(Number.isFinite)||sx<0||sy<0||sw<=0||sh<=0||sx+sw>im.w||sy+sh>im.h||w<=0||h<=0)bad.push(k);};
  if(k==='fillRect')return(...a)=>{ops++;if(!a.every(Number.isFinite))bad.push(k);};
  return(...a)=>{if(a.some(x=>typeof x==='number'&&!Number.isFinite(x)))bad.push(k);};
 },set(_,k,v){if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha');if(k==='filter'||k==='shadowBlur')bad.push(k);target[k]=v;return true;}});
 return {ctx,images,bad,depth:()=>depth,ops:()=>ops};
}
test('actual native stage-plan contact times drive one heavy coin per target plus harmless small coin visual trails, mirrored and partial size',()=>{
 for(const enemy of [false,true])for(const mobile of [false,true])for(const size of [2,6]){
  const {s,info,slots}=scope({enemy,mobile,size}),r=recorder();s.drawAuthoredBackdrop(r.ctx,info,bd,2200,false);
  assert.ok(info.goldAbacusActive);const plan=info.gaPlan;assert.equal(plan.flights.length,size*5);
  const primary=plan.flights.filter(f=>!f.decor);assert.equal(primary.length,size);
  for(const f of primary){const t=slots[f.i];assert.equal(f.land,info.stagePlan.hits[f.i].at);assert.ok(f.launch>=2104&&f.launch<f.land);assert.equal(f.ex,t.x);assert.ok(Math.abs(f.ey-t.y)<.05*t.h);assert.ok(f.sy<f.ey-f.h*.7);
   const A=s.authoredGoldAbacusFlight(f,f.launch),B=s.authoredGoldAbacusFlight(f,(f.launch+f.land)/2),C=s.authoredGoldAbacusFlight(f,f.land);
   assert.ok(Math.abs(C.x-f.ex)<1e-6&&Math.abs(C.y-f.ey)<1e-6);assert.ok(Math.hypot(C.x-B.x,C.y-B.y)>Math.hypot(B.x-A.x,B.y-A.y),'gravity-driven accelerating contact');
  }
 }
});
test('new two-pass scenes draw bounded finite rects; all six textures draw, no fake impact when skipped or not ready',()=>{
 for(const reduced of [false,true])for(const enemy of [false,true]){
  const {s,info}=scope({reduced,enemy}),images={};for(let age=1220;age<=3040;age+=17){
   const q=recorder();s.drawAuthoredBackdrop(q.ctx,info,bd,age,false);s.drawAuthoredBackdrop(q.ctx,info,bd,age,true);
   assert.deepEqual(q.bad,[]);assert.equal(q.depth(),0);assert.ok(q.ops()<200,'bounded in-game draw count');
   for(const [k,v]of Object.entries(q.images))images[k]=(images[k]||0)+v;
  }
  for(const k of keys.filter(k=>!reduced||!/(coin|trail)$/.test(k)))assert.ok(images[k]>0,k);
 }
 for(const flags of [{ready:false},{skip:true}]){const {s,info}=scope(flags),r=recorder();s.drawAuthoredBackdrop(r.ctx,info,bd,2200,false);assert.ok(!info.goldAbacusActive);assert.equal(r.ops(),0);}
});
test('folded source names all six exact assets and native added nonmusical cues; damage label only raised during this active layer',()=>{
 const html=readFileSync('battle.html','utf8'),m=readFileSync('src/ui/folded/mobile-render-sfx-head.html','utf8');for(const k of keys)assert.ok(html.includes(clips[k].file),k);
 for(const cue of ['toan-ban-thuong-nhan-ultimate-count','toan-ban-thuong-nhan-ultimate-coinfall'])assert.ok(m.includes(cue));
 const state={battleId:3},authoredActions=new Set(),g=vm.createContext({state,authoredActions,REDUCED_MOTION:false,__hvIsSkipping:()=>false});vm.runInContext(readFileSync('src/runtime/ult-acting.js','utf8'),g);assert.equal(g.ultActing.numbersOnTop(),false);
 authoredActions.add({spec:u,goldAbacusActive:true,battleId:3,start:100});assert.equal(g.ultActing.numbersOnTop(),true);state.battleId=4;assert.equal(g.ultActing.numbersOnTop(),false);
});

test('legacy warm wash falls back only while new artwork unavailable; active gold-abacus avoids broad yellow screen wash',()=>{
 const ctx={save(){},restore(){},fillRect(){this.ops++},ops:0,createRadialGradient(){return{addColorStop(){}}}},s=vm.createContext({WORLD:{width:1600,height:870},Math});
 const a=runtime.indexOf('function drawAuthoredFlourishWashGround('),b=runtime.indexOf('// Screen-crossing slash streaks',a);vm.runInContext(runtime.slice(a,b),s);
 for(const info of [undefined,{}, {goldAbacusActive:false}]){ctx.ops=0;s.drawAuthoredFlourishWashGround(ctx,{color:'#ab863f'},.8,info);s.drawAuthoredFlourishWashTop(ctx,{color:'#ab863f'},.8,1280,800,info);assert.ok(ctx.ops>0);}
 ctx.ops=0;s.drawAuthoredFlourishWashGround(ctx,{color:'#ab863f'},.8,{goldAbacusActive:true});s.drawAuthoredFlourishWashTop(ctx,{color:'#ab863f'},.8,1280,800,{goldAbacusActive:true});assert.equal(ctx.ops,0);
 assert.match(runtime,/if\(cin.wash&&!authoredFlourishSkip\(\)\)drawAuthoredFlourishWashGround/);
});
