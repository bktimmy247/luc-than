import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),sha=p=>createHash('sha256').update(p).digest('hex');
const h=json('assets/characters/chi-dien-hon-su/hero.json'),u=h.battle.actions.ultimate,sp=u.cinematic.spectacle,pack=json('assets/vfx/chi-dien-hon-su/provenance.json'),body=json('assets/characters/chi-dien-hon-su/runtime-meta.json'),code=read('src/runtime/authored-hero.js');
const keys=['beam','mask','puppet','broken','silk','curtain','floor','rupture','shards'].map(k=>'vfx-theatre-'+k);
test('only appended Chi Dien V3 hero spectacle and provenance; old authored source and exact SFX/kit unaffected',()=>{
 const old=structuredClone(h);delete old.battle.actions.ultimate.cinematic.spectacle;assert.equal(sha(JSON.stringify(old,null,2)+'\n'),'a7ed84761d6e2c71cd4c20ffe8623ab7923f4556ea311cd3bdee9f09d3ebab5a');assert.equal(sha(read('assets/characters/chi-dien-hon-su/runtime-meta.json')),'39b614fac7d89a45fa4c30e3fe7e34f35bc58047d661fcee9658bc338912af6b');
 const v=structuredClone(pack);for(const k of keys)delete v.clips[k];assert.equal(sha(JSON.stringify(v,null,2)+'\n'),'24f27f41b6491fdbbbb6f5080f216be76e63ba9128231a5e7cdf4b3b100f88e9');
 assert.deepEqual(sp.art,keys);assert.equal(sp.kind,'soul-theatre');assert.deepEqual([u.release,...u.hits,u.vfxEnd,u.recovery],[1210,1610,3370,4032]);assert.equal(h.sourceId,'hero_splus_chi_dien_hon_su');
 assert.ok(code.includes("if(kind==='ultimate'&&spec.cinematic?.spectacle?.kind==='soul-theatre')info.theatreActive=authoredTheatreReady(info)"));
 assert.ok(code.includes("if(kind==='ultimate'&&!info.judgementActive&&typeof legacyUltScene"));
 assert.ok(!code.includes("if(authoredTheatrePaint(info))return;"));assert.ok(read('battle.html').includes(code));
 // Removing ONLY the freshly appended painter, dispatch, selection and read-only probe restores exact main runtime.
 const oldRuntime=code.replace(/\/\/ KHAC_AN_OPTIONAL_FALLBACK_BEGIN[\s\S]*?\/\/ KHAC_AN_OPTIONAL_FALLBACK_END\n/,'').replace(/  \/\/ KHAC_AN_OPTIONAL_SELECT_BEGIN[\s\S]*?  \/\/ KHAC_AN_OPTIONAL_SELECT_END\n/,'').replace(/\/\/ Hero-scoped painter source[\s\S]*?(?=function drawAuthoredSpectacle\(ctx)/,'').replace("\n if(sp?.kind==='soul-theatre'){ctx.save();try{drawAuthoredTheatre(ctx,info,age,under);}finally{ctx.restore();}return;}",'').replace(/  \/\/ Chỉ Diện's owner-approved add-on[^\n]*\n  if\(kind==='ultimate'&&spec\.cinematic\?\.spectacle\?\.kind==='soul-theatre'\)info\.theatreActive=authoredTheatreReady\(info\);\n/,'').replace(/\/\/ QA probe \(read-only\): Chỉ Diện[\s\S]*?(?=\/\/ QA probe \(read-only\): which authored action)/,'');
 assert.equal(sha(oldRuntime),'97bae35a8d8d4a81f31316063c7012d30d6457b0093c5c7c2ce31df32646baa0');
 assert.equal(sha(read('src/runtime/legacy-ult-scene.js')),'a067529ca2a46ca80f802356b87228c4a974fd470999567c4fb2ac3cedaabfc1');
});
test('each hashed atlas source and conservative simultaneous decoded bytes',()=>{
 let bytes=body.clips.ultimate.pages.reduce((n,p)=>n+p.atlasWidth*p.atlasHeight*4,0),extra=0;
 for(const k of [...keys,'vfx-basic','vfx-ultimate']){const c=pack.clips[k],b=readFileSync('assets/vfx/chi-dien-hon-su/'+c.file),z=c.atlasWidth*c.atlasHeight*4;
  assert.equal(sha(b),c.sha256);assert.equal(b.length,c.bytes);assert.ok(c.file.includes(c.sha256.slice(0,8)));assert.ok(z<=12*2**20);assert.ok(c.atlasWidth<=4096&&c.atlasHeight<=4096);bytes+=z;if(keys.includes(k)){extra+=z;assert.equal(sha(readFileSync(c.sourceSheet)),c.sourceSheetSha256);assert.ok(read('battle.html').includes(c.file));}}
 const legacy=JSON.parse(read('src/runtime/legacy-ult-scene.js').match(/const LEGACY_ULT_SCENE_ART=(.*?);/)[1])['chi-dien-hon-su'];assert.equal(Object.keys(legacy).length,8);
 const legacyBytes=Object.values(legacy).reduce((n,c)=>n+c.cellW*c.cellH*c.cols*c.rows*4,0);assert.equal(legacyBytes,8919680);
 assert.ok(extra<=3.3*2**20);assert.ok(bytes+legacyBytes<=28*2**20);
});
test('decoded RGBA borders and no near-white pixels in all new cells',async()=>{
 const sharp=(await import('sharp')).default;
 for(const k of keys){const c=pack.clips[k],{data,info}=await sharp('assets/vfx/chi-dien-hon-su/'+c.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,c.atlasWidth);assert.equal(info.height,c.atlasHeight);
  for(let n=0;n<c.frames;n++){let visible=0;const ox=n%c.cols*c.cellW,oy=Math.floor(n/c.cols)*c.cellH;for(let y=0;y<c.cellH;y++)for(let x=0;x<c.cellW;x++){const i=((oy+y)*info.width+ox+x)*4,a=data[i+3];if(x<3||y<3||x>=c.cellW-3||y>=c.cellH-3)assert.equal(a,0,k+' cell '+n+' border');if(a>=128){visible++;assert.ok(Math.min(data[i],data[i+1],data[i+2])<=205,k+' no white');}}assert.ok(visible>0||k==='vfx-theatre-rupture',k+' opacity');}
 }
});
function setup({side=1,n=6,mobile=true,reduced=false,skip=false,low=false,missing=null,active=true}={}){
 const actor={id:'me',team:side,x:side===1?560:1040,y:510,h:150,hp:90000},foes=Array.from({length:n},(_,i)=>({id:'foe'+i,team:3-side,x:(side===1?1030:570)+(i>=3?(side===1?155:-155):0),y:350+(i%3)*170,h:140+(i%3)*4,hp:90000}));
 const clips=Object.fromEntries([...keys,'vfx-ultimate'].map(k=>[k,{...pack.clips[k],pages:[{cols:pack.clips[k].cols,rows:pack.clips[k].rows}]}]));
 const plan={h:148,origin:{x:foes.reduce((a,v)=>a+v.x,0)/n,y:foes.reduce((a,v)=>a+v.y,0)/n},hits:foes.map((v,i)=>({id:v.id,at:1610+i*130,x:v.x,y:v.y,h:v.h,i}))},info={actor,def:{slug:'chi-dien-hon-su',clips},spec:u,kind:'ultimate',targets:foes.map(v=>v.id),stagePlan:plan,theatreActive:active};
 const sb=vm.createContext({Math,Number,Array,Object,String,JSON,WORLD:{width:1600,height:900},REDUCED_MOTION:reduced,__HV_BATTLE_LOW_MEMORY:low,__hvIsSkipping:()=>skip,performance:{now:()=>0},authoredFacing:u=>u.team===1?1:-1,authoredBodyHeight:u=>u.h,getUnit:id=>foes.find(v=>v.id===id),authoredBackdropRand:(i,k)=>{const q=Math.sin(i*127.1+k*311.7)*43758.5453;return q-Math.floor(q);},authoredBackdropSm:t=>t*t*(3-2*t),battleViewportSize:()=>({width:mobile?390:1280,height:mobile?844:800}),battleWorldCropForViewport:()=>mobile?{left:255,right:1345,top:40,bottom:900}:{left:0,right:1600,top:0,bottom:900},authoredBackdropImg:(d,k)=>missing===k?null:{naturalWidth:100,complete:true},authoredBackdropGrade:()=>{},authoredHoldFrame:(d,key,f)=>f===20?19:f});
 vm.runInContext(code.slice(code.indexOf('const AUTHORED_THEATRE_ART='),code.indexOf('function drawAuthoredSpectacle(ctx')),sb);
 const draws=[];let depth=0;const ctx={save(){depth++},restore(){depth--},translate(x,y){assert.ok(Number.isFinite(x+y));},rotate(a){assert.ok(Number.isFinite(a));},scale(x,y){assert.ok(Number.isFinite(x+y)&&x*y!==0)}};
 sb.authoredBackdropCell=(k,key,i,x,y,w,hh,a,blend)=>{assert.ok([...keys,'vfx-ultimate'].includes(key));assert.ok(i>=0&&i<clips[key].frames);assert.ok([x,y,w,hh,a].every(Number.isFinite)&&w>0&&hh>0&&a>0&&a<=1&&blend==='source-over');draws.push(key);};
 return {sb,info,draws,ctx,foes,depth:()=>depth};
}
for(const side of [1,2])for(const n of [1,2,6])for(const mobile of [true,false])test('material layered pose finite and bounded '+side+'/'+n+'/'+mobile,()=>{
 const q=setup({side,n,mobile,low:mobile}),old=JSON.stringify(q.info.stagePlan),units=JSON.stringify(q.foes);let peak=0;
 for(let a=0;a<4200;a+=20){const old=q.draws.length;q.sb.drawAuthoredTheatre(q.ctx,q.info,a,true);q.sb.drawAuthoredTheatre(q.ctx,q.info,a,false);assert.equal(q.depth(),0);peak=Math.max(peak,q.draws.length-old);const p=q.info.theatreVisual;if(p?.age===a){for(const v of [p.mask,p.beam]){assert.ok(v.x-v.w/2>=p.bounds.left-1);assert.ok(v.x+v.w/2<=p.bounds.right+1);assert.ok(v.y-v.h/2>=p.bounds.top-1);assert.ok(v.y+v.h/2<=p.bounds.bottom+1);}}}
 for(const k of keys)assert.ok(q.draws.includes(k),k+' paints');assert.ok(peak<155,'bounded draw calls '+peak);assert.equal(JSON.stringify(q.info.stagePlan),old);assert.equal(JSON.stringify(q.foes),units);
});
test('missing resident art, skip, reduced, other hero/basic or no active selection never suppress legacy',()=>{
 for(const opt of [{reduced:true},{skip:true},{missing:keys[0]},{active:false}]){const q=setup(opt);assert.equal(q.sb.authoredTheatrePaint(q.info),false);q.sb.drawAuthoredTheatre(q.ctx,q.info,1860,true);assert.equal(q.draws.length,0);}
 const q=setup();for(const [prop,value] of [['kind','basic'],['def',{...q.info.def,slug:'other'}]]){const old=q.info[prop];q.info[prop]=value;assert.equal(q.sb.authoredTheatrePaint(q.info),false);q.info[prop]=old;}
 assert.equal(q.sb.authoredTheatrePaint(q.info),true);
});
