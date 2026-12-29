import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const h=json('assets/characters/tieu-linh/hero.json'),u=h.battle.actions.ultimate,v=json('assets/vfx/tieu-linh/provenance.json');
const body=json('assets/characters/tieu-linh/runtime-meta.json').clips.ultimate;
const NEW=['vfx-peach-tree','vfx-peach-petal','vfx-peach-bloom','vfx-peach-mist','vfx-peach-floor','vfx-peach-sigil','vfx-peach-root','vfx-peach-pressure'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const code=read('src/runtime/authored-hero.js');
test('additive peach art leaves the old one-hit action, original clock and SFX intact',()=>{
 assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[2740,3140,4900,6000]);assert.equal(h.battle.tempo.ultimate,1.4);
 const timing=json('src/runtime/vfx-timing.json');assert.deepEqual(timing.heroes['tieu-linh'],{basic:'original',lead:'original'});assert.equal(timing.defaults.ultimate,1800);
 assert.equal(u.acting,undefined);assert.equal(u.area.vfx,'vfx-ultimate');assert.equal(u.area.single,true);
 assert.deepEqual(h.kit.ultimate.fx,{kind:'damage',target:'aoe_enemy',power:2.1});assert.equal(h.kit.ultimate.cost,60);
 assert.deepEqual(u.sfx,[{cue:'tieu-linh-ultimate',at:'release',lead:0},{cue:'tieu-linh-ultimate-vfx',at:'release',lead:0},{cue:'tieu-linh-ultimate-hit',at:'hit'}]);
 assert.equal(v.clips['vfx-basic'].sha256,'fe412f5eb6c4ab6790e3e3c0a964f318df996ce76755bac42cbe759f01e22a60');
 assert.equal(v.clips['vfx-ultimate'].sha256,'72edc3f3d1cd108e14cf30899f1eda372e1a13c76f8ed5e6557f9206462445bf');
 assert.match(code,/if\(authoredPeachReady\(def,kind\)\)vfxKeys\.push\(\.\.\.AUTHORED_PEACH_CLIPS\)/);
 for(const k of NEW)assert.ok(read('battle.html').includes(v.clips[k].file),'generated runtime contains '+k);
});
test('alpha packing, real content hashes and complete cast stay under 28 MiB',async()=>{
 let bytes=body.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0);
 for(const k of [...NEW,'vfx-basic','vfx-ultimate']){
  const c=v.clips[k];const size=c.atlasWidth*c.atlasHeight*4;bytes+=size;
  assert.ok(size<=12*2**20,k+' page size');
  if(!NEW.includes(k))continue;
  const b=readFileSync(new URL('../assets/vfx/tieu-linh/'+c.file,import.meta.url));
  assert.equal(sha(b),c.sha256);assert.ok(c.file.endsWith(c.sha256.slice(0,8)+'.webp'));assert.equal(b.length,c.bytes);
  // Sharp is a production dev dependency, so CI also checks every actual RGBA cell.
  const sharp=(await import('sharp')).default,decoded=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true}),a=decoded.data;
  assert.equal(decoded.info.width,c.atlasWidth);assert.equal(decoded.info.height,c.atlasHeight);assert.equal(decoded.info.channels,4);
  for(let n=0;n<c.frames;n++){
   const ox=n%c.cols*c.cellW,oy=Math.floor(n/c.cols)*c.cellH;let painted=0;
   for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){
    const i=((oy+y)*decoded.info.width+ox+x)*4;
    if(x===0||y===0||x===c.cellW-1||y===c.cellH-1)assert.equal(a[i+3],0,k+' cell '+n+' edge');
    if(k==='vfx-peach-tree'&&(x<8||x>=c.cellW-8||y<8))assert.equal(a[i+3],0,k+' actual eight-pixel canopy margin '+n);
    if(a[i+3]>=128){painted++;assert.ok(Math.min(a[i],a[i+1],a[i+2])<=200,k+' no white');}
   }
   // A very soft smoke frame can intentionally have no pixels over half opacity.
   if(!['vfx-peach-mist','vfx-peach-floor','vfx-peach-pressure'].includes(k))assert.ok(painted>0,k+' nonempty '+n);
  }
 }
 bytes+=376*202*4; // one reusable masked legacy seal scratch, not the whole old atlas.
 assert.ok(bytes<=28*2**20,'cast incl. seal scratch '+(bytes/2**20).toFixed(2)+' MiB');
});
function sandbox({team=1,n=6,mobile=true,reduced=false,skip=false}={}){
 const x=team===1?1060:540,actor={id:'actor',team,slot:0,x:1600-x,y:440,hp:90000},foes=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-team,slot:i,x:x+(team===1?1:-1)*(i>2?160:0),y:333+i%3*155,hp:90000,homeAnchor:{x:x+(team===1?1:-1)*(i>2?160:0),y:333+i%3*155}})),
 allies=[actor,{id:'ally',team,slot:2,x:actor.x,y:630,hp:45000}],units=[...allies,...foes];
 const calls=[],g=vm.createContext({Math,Number,Map,Set,Object,Array,String,JSON,console,REDUCED_MOTION:reduced,__HVIsSkipping:()=>skip,TEAM_ENEMY:2,units,WORLD:{width:1600,height:900},getUnit:id=>units.find(u=>u.id===id),battleViewportSize:()=>({width:mobile?390:960,height:mobile?844:540}),battleWorldCropForViewport:()=>mobile?{left:255,right:1345,top:40,bottom:870}:{left:0,right:1600,top:0,bottom:900}});
 const snippet=code.slice(code.indexOf('var AUTHORED_PEACH_CLIPS='),code.indexOf('function drawAuthoredCinematic(ctx,time)'));
 vm.runInContext(snippet,g);g.authoredFlourishSkip=()=>skip;g.authoredBodyHeight=()=>mobile?160:190;g.authoredFacing=a=>a.team===2?-1:1;
 const def={slug:'tieu-linh',clips:v.clips},info={actor,def,kind:'ultimate',peachLive:true,targets:foes.map(f=>f.id),spec:u};
 g.authoredSprite=(ctx,d,key,frame,x,y,scale,mirror,o)=>{
  assert.ok(NEW.includes(key));assert.ok(frame>=0&&frame<d.clips[key].frames);assert.ok([frame,x,y,scale,o.alpha,o.rotate].every(Number.isFinite));assert.ok(scale>0&&o.alpha>0&&o.alpha<=1);
  calls.push([key,frame,ctx.tx,ctx.ty,scale,o.alpha]);
 };
 let depth=0;const ctx={globalAlpha:1,tx:0,ty:0,stack:[],save(){this.stack.push([this.globalAlpha,this.tx,this.ty]);depth++;},restore(){const s=this.stack.pop();assert.ok(s);[this.globalAlpha,this.tx,this.ty]=s;depth--;},translate(x,y){assert.ok(Number.isFinite(x+y));this.tx+=x;this.ty+=y;},scale(x,y){assert.ok(Number.isFinite(x+y));},fillRect(){},fillStyle:null};
 return {g,info,units,calls,ctx,depth:()=>depth};
}
for(const team of [1,2])for(const n of [1,2,6])for(const mobile of [true,false])test('layer contract '+team+' '+n+' '+(mobile?'mobile':'landscape'),()=>{
 const q=sandbox({team,n,mobile}),before=JSON.stringify(q.units);let first=Infinity,last=0,peak=0;
 for(let age=0;age<=6100;age+=25){
  const c=q.calls.length;
  q.g.drawAuthoredPeachGrove(q.ctx,q.info,age,'under');q.g.drawAuthoredPeachGrove(q.ctx,q.info,age,'over');
  assert.equal(q.depth(),0);const drawn=q.calls.length-c;peak=Math.max(peak,drawn);
  if(drawn){first=Math.min(first,age);last=age;}
 }
 assert.ok(first>=1450&&first<2740&&last<6000,'native markers');
 assert.ok(peak>5&&peak<165,'bounded render calls '+peak);
 assert.ok(q.calls.some(c=>c[0]==='vfx-peach-tree'));assert.ok(q.calls.some(c=>c[0]==='vfx-peach-bloom'));assert.ok(q.calls.some(c=>c[0]==='vfx-peach-sigil'));assert.ok(q.calls.some(c=>c[0]==='vfx-peach-root'));assert.ok(q.calls.some(c=>c[0]==='vfx-peach-pressure'));
 assert.equal(JSON.stringify(q.units),before,'no combat mutation');
});
test('skip/basic/missing art no-op, reduced motion no flying petals',()=>{
 for(const opt of [{skip:true},{},{reduced:true}]){
  const q=sandbox(opt);
  if(!opt.skip&&!opt.reduced)q.info.kind='basic';
  for(let a=1600;a<6000;a+=100){q.g.drawAuthoredPeachGrove(q.ctx,q.info,a,'under');q.g.drawAuthoredPeachGrove(q.ctx,q.info,a,'over');}
  if(!opt.reduced)assert.equal(q.calls.length,0);
  else{assert.ok(q.calls.length>0);assert.ok(!q.calls.some(c=>c[0]==='vfx-peach-petal'));}
 }
 const q=sandbox();q.info.def={slug:'tieu-linh',clips:{}};q.g.drawAuthoredPeachGrove(q.ctx,q.info,3300,'under');assert.equal(q.calls.length,0);
});

test('legacy visual polish is gated to the new Tiểu Linh ultimate, preserving other heroes and ordinary attacks',()=>{
 const q=sandbox(),wa={color:'#e890b8',ground:.24,tint:.15,edge:.30};
 assert.equal(q.g.authoredPeachWash(q.info,wa).edge,.045);assert.deepEqual(wa,{color:'#e890b8',ground:.24,tint:.15,edge:.3});
 for(const i of [{...q.info,kind:'basic'},{...q.info,def:{...q.info.def,slug:'lang-nguyet'}},{...q.info,def:{slug:'tieu-linh',clips:{}}}])assert.equal(q.g.authoredPeachWash(i,wa),wa);
 assert.match(code,/flash:\(typeof authoredPeachLive==='function'&&authoredPeachLive\(info\)\)\?0:\(Number\(v.flash\)\|\|0\)/);
 assert.match(code,/g.globalCompositeOperation='destination-in';g.globalAlpha=1;/);
 assert.match(code,/drawAuthoredPeachSeal\(ctx,info,age,cx,cy\+\.13\*h,sealH,sealAlpha\*\.70,f<0\)/);
 assert.match(code,/else if\(spec.area&&age>=spec.release&&age<=spec.vfxEnd\)\{[\s\S]{0,240}if\(typeof authoredPeachLive==='function'&&authoredPeachLive\(info\)\)continue;/);
 for(const f of ['drawAuthoredFlourishSweep','authoredFlourishLingerPush','drawAuthoredFlourishStrikes'])assert.match(code.slice(code.indexOf('function '+f+'('),code.indexOf('function '+f+'(')+240),/typeof authoredPeachLive==='function'&&authoredPeachLive\(info\)\)return;/);
});


test('decoded assets gate persists for the cast; missing art returns legacy',()=>{
 const q=sandbox();const clips=Object.fromEntries(NEW.map(k=>[k,{pages:[{src:k}]}]));
 const def={slug:'tieu-linh',clips};q.g.authoredPage=(d,key)=>({complete:key!=='vfx-peach-root',naturalWidth:key==='vfx-peach-root'?0:10});q.g.authoredReady=a=>a?.complete&&a.naturalWidth>0;
 assert.equal(q.g.authoredPeachDecoded(def,'ultimate'),false);
 q.info.peachLive=false;q.g.drawAuthoredPeachGrove(q.ctx,q.info,3140,'under');q.g.drawAuthoredPeachGrove(q.ctx,q.info,3140,'over');assert.deepEqual(q.calls,[]);
 const wash={edge:.3};assert.equal(q.g.authoredPeachWash(q.info,wash),wash);
 q.g.authoredPage=()=>({complete:true,naturalWidth:10});assert.equal(q.g.authoredPeachDecoded(def,'ultimate'),true);
 assert.ok(code.includes('info.peachLive=authoredPeachDecoded(def,kind);'));
});
