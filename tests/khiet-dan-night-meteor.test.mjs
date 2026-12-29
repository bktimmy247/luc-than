import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import sharp from 'sharp';
const root='assets/vfx/khiet-dan/',hpath='assets/characters/khiet-dan/hero.json';
const hero=()=>JSON.parse(readFileSync(hpath,'utf8')),pack=()=>JSON.parse(readFileSync(root+'provenance.json','utf8'));
const keys=['sky','meteor','pool','cloud','blast','shards'].map(k=>'vfx-bd-night-'+k);
const sha=b=>createHash('sha256').update(b).digest('hex');
const str=x=>JSON.stringify(x,null,2)+'\n';
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const clips=pack().clips;
const bi=hero().battle.actions.ultimate.cinematic.backdrop;

test('the old Khiết Đan spec and VFX metadata remain byte-exact apart from the opt-in visual layer, including original SFX',()=>{
 const h=hero(),u=h.battle.actions.ultimate,p=pack(),b=u.cinematic.backdrop;
 assert.deepEqual(u.hits,[3100,3600,4050,4500,4950,5400]);assert.equal(u.release,2700);assert.equal(u.vfxEnd,5800);assert.equal(u.recovery,6000);
 assert.equal(h.kit.ultimate.fx.power,2);assert.equal(h.kit.ultimate.fx.target,'aoe_enemy');assert.equal(h.battle.tempo.ultimate,1.2);
 const timing=JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8'));assert.deepEqual(timing.heroes['khiet-dan'],{ultimate:2800,basic:'original',lead:'original'});
 assert.equal(u.area.rain.count,42);
 assert.equal(b.theme,'night-meteor');assert.deepEqual(b.art,keys);
 assert.equal(b.to+b.out,u.recovery);assert.equal(u.cinematic.linger.hit,5);
 assert.equal(u.sfx.length,3);
 delete u.cinematic.backdrop;delete u.cinematic.linger;
 for(const k of keys)delete p.clips[k];
 // Main df6364a6: all old body, basic, passive, kit, area, cinematic, SFX, and timing knobs compare exact.
 assert.equal(sha(str(h)),'13a155d5c6dd020779f50f0a6d17083342f71f337cc08e7d67875f37fc446a49');
 assert.equal(sha(str(p)),'a683c8b6e391a120233711dd103138863e4d6824cd86745de6e0cc62e940db6c');
});

test('night scene pages are transparent and bounded; only owner-approved snow meteor has local white highlights',async()=>{
 let sum=0;
 for(const k of keys){
  const c=clips[k],f=readFileSync(root+c.file);assert.equal(sha(f),c.sha256);
  assert.match(c.file,new RegExp('^'+k+'-'+c.sha256.slice(0,8)+'\\.webp$'));
  const {data,info}=await sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);assert.equal(c.blend,'source-over');sum+=info.width*info.height*4;
  assert.ok(info.width*info.height*4<=12*2**20&&info.width<=4096&&info.height<=4096);
  // Owner 29/12: falling snow star may have localized white highlights.
  // Only this exact meteor derivative is allowed; floor/impact/sky/cloud/shards
  // still have the original strictly zero near-white pixel gate.
  const snow=k==='vfx-bd-night-meteor'&&c.snowSource?.sha256==='20c4b9eebd181124d68713cf716236fba196ec6ca80f4afd30edded0bfd23893';
  for(let n=0;n<c.frames;n++){
   let white=0,brightSnow=0;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
    const i=((Math.floor(n/c.cols)*c.cellH+y)*info.width+n%c.cols*c.cellW+x)*4;
    if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(data[i+3],0,k+' padded edge');
    const min=Math.min(data[i],data[i+1],data[i+2]);
    if(snow){
     if(data[i+3]>0)assert.ok(Math.max(data[i],data[i+1],data[i+2])<=250,'no visible pure-white pixels in snow meteor');
     if(data[i+3]>=128&&min>200)white++;
     if(data[i+3]>=128&&min>=225)brightSnow++;
    }else assert.ok(!(data[i+3]>=128&&min>200),k+' near-white');
   }
   if(snow){
    assert.ok(white<=c.cellW*c.cellH*.095,'white remains localized on small comet silhouette');
    assert.ok(brightSnow>=c.cellW*c.cellH*.01,'visible snow-white star highlights');
   }
  }
  if(snow){
   const oldFile=readFileSync(root+c.snowSource.file);assert.equal(sha(oldFile),c.snowSource.sha256);
   const old=await sharp(oldFile).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(old.info.width,info.width);assert.equal(old.info.height,info.height);
   for(let i=3;i<data.length;i+=4)assert.equal(data[i],old.data[i],'alpha/geometry identical to approved #758');
  }
 }
 assert.ok(sum<=10*2**20,'scene textures ≤10 decoded MiB');
 const a=JSON.parse(readFileSync('assets/characters/khiet-dan/runtime-meta.json','utf8')).clips.ultimate;
 const bodyBytes=a.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0),legacy=clips['vfx-ultimate'].atlasWidth*clips['vfx-ultimate'].atlasHeight*4+clips['vfx-ultimate-impact'].atlasWidth*clips['vfx-ultimate-impact'].atlasHeight*4;
 assert.ok(sum+bodyBytes+legacy<=28*2**20,'whole cast including old fallback ≤28 decoded MiB');
});

const u=hero().battle.actions.ultimate;
function scope({enemy=false,reduced=false,ready=true,skip=false,mobile=true}={}){
 const px=enemy?(mobile?[730,640]:[535,365]):(mobile?[870,960]:[1065,1235]);
 const slot=Array.from({length:6},(_,i)=>({x:px[Math.floor(i/3)],y:[340,520,700][i%3],slot:i,team:enemy?'player':'enemy',h:91,homeAnchor:{x:px[Math.floor(i/3)],y:[340,520,700][i%3]}}));
 const map=Object.fromEntries(slot.map((s,i)=>['e'+i,s]));
 const defs={slug:'khiet-dan',clips:Object.fromEntries(keys.map(k=>{const c=clips[k];return[k,{...c,pages:[{cols:c.cols,rows:c.rows,src:c.file,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight}]}]}))};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},TEAM_PLAYER:'player',TEAM_ENEMY:'enemy',REDUCED_MOTION:reduced,__hvIsSkipping:()=>skip,getUnit:id=>map[id],authoredBodyHeight:u=>u.h,
  battleViewportSize:()=>({width:mobile?390:960,height:mobile?804:540}),
  battleWorldCropForViewport:()=>mobile?{left:589,right:1011,top:0,bottom:870,width:422,height:870}:{left:0,right:1600,top:0,bottom:870,width:1600,height:870},
  battleFormationForViewport:()=>({[enemy?'player':'enemy']:slot}),
  authoredPage:(d,k)=>({key:k,w:d.clips[k].atlasWidth,h:d.clips[k].atlasHeight}),
  authoredReady:()=>ready});
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic('),c=runtime.indexOf('// ---- ultimate backdrop (opt-in'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 return {s,info:{targets:slot.map((_,j)=>'e'+j),actor:{x:enemy?960:640,y:520,team:enemy?'enemy':'player'},spec:u,def:defs},slot};
}
function recorder(){
 let depth=0,ops=0,images={},bad=[];const t={};
 const ctx=new Proxy(t,{get(_,k){
  if(k in t)return t[k];
  if(k==='save')return()=>depth++;
  if(k==='restore')return()=>depth--;
  if(k==='drawImage')return(im,sx,sy,sw,sh,x,y,w,h)=>{
   ops++;images[im.key]=(images[im.key]||0)+1;if(![sx,sy,sw,sh,x,y,w,h].every(Number.isFinite)||sx<0||sy<0||sw<=0||sh<=0||sx+sw>im.w||sy+sh>im.h||w<=0||h<=0)bad.push(k);
  };
  if(k==='fillRect')return(...a)=>{ops++;if(!a.every(Number.isFinite))bad.push(k);};
  return(...a)=>{if(a.some(x=>typeof x==='number'&&!Number.isFinite(x)))bad.push(k);};
 },set(_,k,v){if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha '+v);if(k==='filter'||k==='shadowBlur')bad.push(k);t[k]=v;return true;}});
 return {ctx,images,depth:()=>depth,ops:()=>ops,bad};
}

test('42 visual meteors: exact six primary tip contacts on each native marker, mirrored and clipped safely on mobile and landscape',()=>{
 for(const enemy of [false,true])for(const mobile of [false,true]){
  const {s,info,slot}=scope({enemy,mobile});const r=recorder();
  s.drawAuthoredBackdrop(r.ctx,info,bi,2750,false);
  assert.ok(info.nightMeteorActive);const plan=info.nightMeteorPlan;
  assert.equal(plan.flights.length,42);
  const main=plan.flights.filter(f=>!f.extra);assert.equal(main.length,36);
  for(let wave=0;wave<u.hits.length;wave++){
   const xs=main.filter(f=>f.wave===wave);assert.equal(xs.length,6);
   for(const f of xs){assert.equal(f.land,u.hits[wave]);assert.ok(f.launch>=u.release&&f.launch<f.land);
    assert.ok(f.sy<f.ey-f.h,'head falls down');assert.ok(Math.abs(f.ex-f.sx)/(f.ey-f.sy)>.32,'true forceful diagonal, not a vertical cylindrical shower');assert.ok(Math.abs(f.ex-slot[f.slot].x)<.12*f.h);assert.ok(Math.abs(f.ey-slot[f.slot].y)<.06*f.h);
    if(mobile)assert.ok(f.ex>=589&&f.ex<=1011);
   }
  }
  assert.ok(main.some(f=>f.wave===5&&f.large&&f.len>5*f.h),'final meteor is the signature heavy object');
  assert.equal(main.filter(f=>f.lead).length,6);
  assert.ok(main.find(f=>f.wave===4&&f.lead).len<main.find(f=>f.wave===3&&f.lead).len,'before final, smaller body creates contrast');
  assert.ok(main.filter(f=>f.wave===0).every(f=>Math.sign(f.ex-f.sx)===Math.sign(main[0].ex-main[0].sx)));
  assert.ok(main.filter(f=>f.wave===1).every(f=>Math.sign(f.ex-f.sx)===-Math.sign(main[0].ex-main[0].sx)),'successive showers come from opposite directions');
  assert.ok(new Set(main.filter(f=>f.wave===0).map(f=>f.variant)).size>=4,'visually distinct meteor masses');
 }
});
test('both native backdrop passes draw finite bounded source rectangles; not-ready and skip leave fallback enabled',()=>{
 for(const enemy of [false,true])for(const reduced of [false,true]){
  const {s,info}=scope({enemy,reduced});const count={};
  for(let age=1600;age<=6050;age+=17){
   const r=recorder();s.drawAuthoredBackdrop(r.ctx,info,bi,age,false);s.drawAuthoredBackdrop(r.ctx,info,bi,age,true);
   assert.deepEqual(r.bad,[],String(age));assert.equal(r.depth(),0);assert.ok(r.ops()<170,'bounded draw queue');
   for(const [k,v] of Object.entries(r.images))count[k]=(count[k]||0)+v;
   if(age<bi.from||age>bi.to+bi.out)assert.equal(r.ops(),0);
  }
  for(const k of keys.filter(k=>!reduced||!/(meteor|shards)$/.test(k)))assert.ok(count[k]>0,k+' was painted');
  if(reduced){assert.equal(count['vfx-bd-night-meteor'],undefined);assert.equal(count['vfx-bd-night-shards'],undefined);}
 }
 for(const flags of [{ready:false},{skip:true}]){
  const {s,info}=scope(flags);const r=recorder();s.drawAuthoredBackdrop(r.ctx,info,bi,3200,false);
  assert.equal(r.ops(),0);assert.ok(!info.nightMeteorActive);
 }
});
test('folded battle runtime and native SFX map contain this exact opt-in layer',()=>{
 const html=readFileSync('battle.html','utf8'),sfx=readFileSync('src/ui/folded/mobile-render-sfx-head.html','utf8');
 assert.ok(html.includes('function authoredNightMeteorPlan(k)'));
 for(const k of keys)assert.ok(html.includes(clips[k].file));
 for(const k of ['khiet-dan-ultimate','khiet-dan-ultimate-vfx','khiet-dan-ultimate-hit'])assert.ok(sfx.includes(k));
 assert.ok(!sfx.includes('khiet-dan-ultimate-night-'));
});

test('native floaters stay above the meteor shower only while the new visual owner is active',()=>{
 const state={battleId:3},authoredActions=new Set(),g=vm.createContext({state,authoredActions,REDUCED_MOTION:false,__hvIsSkipping:()=>false});
 vm.runInContext(readFileSync('src/runtime/ult-acting.js','utf8'),g);
 assert.equal(g.ultActing.numbersOnTop(),false);
 const i={spec:u,nightMeteorActive:true,battleId:3,start:100};authoredActions.add(i);assert.equal(g.ultActing.numbersOnTop(),true);
 i.nightMeteorActive=false;assert.equal(g.ultActing.numbersOnTop(),false);
 i.nightMeteorActive=true;i.battleId=2;assert.equal(g.ultActing.numbersOnTop(),false);
 i.battleId=3;i.spec={cinematic:{backdrop:{theme:'other'}}};assert.equal(g.ultActing.numbersOnTop(),false);
});


test('missing page at release locks old scene for the cast, no late mixed-layer aftermath',()=>{
 const {s,info}=scope({ready:false}),r=recorder();
 s.drawAuthoredBackdrop(r.ctx,info,bi,2700,false);
 assert.equal(info.nightMeteorMode,'fallback');assert.equal(info.nightMeteorActive,false);
 s.authoredReady=()=>true;
 s.drawAuthoredBackdrop(r.ctx,info,bi,4500,false);s.drawAuthoredBackdrop(r.ctx,info,bi,4500,true);
 assert.equal(r.ops(),0,'late decode cannot switch visual owner after release');
 const a=runtime.indexOf('function authoredFlourishLingerPush('),b=runtime.indexOf('function drawAuthoredFlourishLingers(',a);
 vm.runInContext(runtime.slice(a,b),s);
 s.authoredFlourishLingerPush(info,u.cinematic.linger,5400);
 assert.equal(info.lingerPushed,true,'fallback blocks new pool crop');
});
