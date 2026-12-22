// Owner 19/12/2026 ("sao tự dưng e làm vfx kém thế? ... hãy sáng tạo đi"): the ten SSR ultimates on the older runtimes
// each play inside a scene of their own (src/runtime/legacy-ult-scene.js, art from scripts/hero/build-legacy-ult-scenes.py).
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync,existsSync} from 'node:fs';
const src=readFileSync('src/runtime/legacy-ult-scene.js','utf8'),battle=readFileSync('battle.html','utf8');
const art=JSON.parse(readFileSync('assets/vfx/legacy-ult/scenes.json','utf8'));
const SLUGS=['ky-van','linh-dong','co-nuong','tieu-phong','tich-dao','hong-thuong','bach-dien','luc-anh','ong-pho','thay-mo'];
// owner 21/12/2026 ("1 và 2 nhé"): ten authored heroes whose ultimates only flashed once
const AUTH=['dang-phat-yeu-co','khac-an-lao-tuong','chi-dien-hon-su','mong-diep-lang','tam-ti-lao-mau','can-hon-phan-quan','thiet-hac-dao-nhan','thiet-thi-ma-quan','xich-nhat-dao-dong','truc-nhan-vo-cot'];
const SINGLE=new Set(['can-hon-phan-quan','thiet-hac-dao-nhan','thiet-thi-ma-quan','xich-nhat-dao-dong','truc-nhan-vo-cot']);
function load(){
 let T=1000,draws=0;const foes=[0,1,2,3,4,5].map(i=>({id:'e'+i,x:1000+(i%3)*130,y:420+Math.floor(i/3)*170}));const actor={id:'a',x:400,y:520};const units=[actor,...foes];
 const ctx=new Proxy({},{get(t,k){if(k==='drawImage')return (...a)=>{draws++;assert.ok(a.slice(1).every(Number.isFinite),'finite drawImage args');};return typeof k==='string'&&!(k in t)?()=>{}:t[k];},set(t,k,v){t[k]=v;return true;}});
 const sb={WORLD:{width:1600,height:870},state:{battleId:1},units,getUnit:id=>units.find(u=>u.id===id)||null,REDUCED_MOTION:false,battleCharacterBody:()=>({height:160}),
  window:{__HV_NATIVE_ATLAS_CACHE:{ensure:()=>({complete:true,naturalWidth:8})}},performance:{now:()=>T},cameraZoom:0,cameraFocus:{x:0,y:0},Math};
 vm.createContext(sb);vm.runInContext(src+';this.L=legacyUltScene;this.U=drawLegacyUltSceneUnder;this.O=drawLegacyUltSceneOver;',sb);
 return {sb,ctx,actor,foes,set:t=>{T=t;},get draws(){return draws;}};
}
test('the clip table in the runtime is the baked scenes.json, and every atlas it names is committed',()=>{
 const m=src.match(/const LEGACY_ULT_SCENE_ART=(\{.*\});\n/);assert.ok(m);assert.deepEqual(JSON.parse(m[1]),art);
 assert.deepEqual(Object.keys(art).sort(),[...SLUGS,...AUTH].sort());
 for(const [slug,clips] of Object.entries(art)){for(const k of ['cloud','light'])assert.ok(clips[k],slug+' '+k);
  for(const c of Object.values(clips))assert.ok(existsSync('assets/vfx/legacy-ult/'+slug+'/'+c.file),c.file);}
});
test('the runtime ships verbatim inside battle.html and paints under and over the roster',()=>{
 assert.ok(battle.includes(src));
 const r=battle.indexOf('function render(time)');const under=battle.indexOf('drawLegacyUltSceneUnder(ctx, time)',r),units=battle.indexOf('.forEach((unit) => { drawBattleHealBack(ctx, unit, time); drawHeroShieldBack(ctx, unit, time); drawUnit(ctx, unit, time);',r),over=battle.indexOf('drawLegacyUltSceneOver(ctx, time)',r);
 assert.ok(r>0&&under>r&&units>under&&over>units);
 assert.ok(battle.includes("legacyUltScene.reset()"),'a battle reset drops the scene');
});
test('each of the ten heroes starts its own scene from its ultimate',()=>{
 const all=battle+readFileSync('src/runtime/splus-battle-bridge.js','utf8');
 for(const s of ['ky-van','linh-dong','co-nuong','tieu-phong','tich-dao','hong-thuong','bach-dien'])assert.ok(all.includes(`scene:'${s}'`),s);
 assert.ok(battle.includes("scene:usesOngPhoUltimate?'ong-pho':usesThayMoAuthored?'thay-mo':'luc-anh'"));
 // Hồng Thương keeps the owner's 26/10 decision: no shake
 assert.match(battle,/shake:false,scene:'hong-thuong'/);
});
test('the scenes never deal damage: they only listen to begin/beat/end',()=>{
 assert.doesNotMatch(src,/resolve[A-Z]\w*\(|\.act\(|damage\(|hp\s*-=|hp\s*=/);
});
for(const slug of SLUGS)test(`${slug}: the scene plays start to end without errors and fades out`,()=>{
 const L0=load(),L=L0.sb.L;L.start(slug,L0.actor,slug==='bach-dien'?[L0.foes[1]]:L0.foes);
 const n=slug==='co-nuong'?6:slug==='hong-thuong'?9:slug==='ky-van'?12:3;
 for(let age=0;age<6000;age+=33){L0.set(1000+age);const k=Math.floor((age-800)/250);
  if(age>=800&&k<n&&(age-800)%250<33)L.hit(L0.actor,{k,n,wave:Math.min(2,Math.floor(k*3/n)),targets:[L0.foes[k%6].id],kind:slug==='tich-dao'&&k===n-1?'execute':'hit'});
  if(age===800+n*250+500-((800+n*250+500)%33))L.end(L0.actor);
  L0.sb.U(L0.ctx,1000+age);L0.sb.O(L0.ctx,1000+age);}
 assert.equal(L.lastError,null,String(L.lastError&&L.lastError.stack));assert.ok(L0.draws>500);
 const before=L0.draws;L0.set(1000+12000);L0.sb.U(L0.ctx,13000);L0.sb.O(L0.ctx,13000);assert.equal(L0.draws,before,'nothing left on screen after the linger');
});
test('Lục Anh\'s falling ink no longer stops at the sides of its painted rectangle (owner 19/12/2026)',()=>{
 const c=art['luc-anh'].inkfall;assert.ok(c&&c.cols===8&&c.rows===8&&!c.additive);
 // a larger cell than the authored 320x220, drawn at the same 3x and centred where the authored cell was
 assert.ok(c.cellW/c.cellH>1.3&&c.cellW/c.cellH<1.45);
 const L0=load();let drawn=null;const ctx=new Proxy({},{get(t,k){if(k==='drawImage')return (...a)=>{drawn=a;};return typeof k==='string'&&!(k in t)?()=>{}:t[k];}});
 assert.equal(L0.sb.L.lucAnhInk(ctx,20,1150,420,false),true);
 assert.deepEqual(drawn.slice(5),[-624,-450,1248,900]);
 assert.equal(L0.sb.L.lucAnhInk(ctx,999,1150,420,true),true,'frame is clamped');
 const i=battle.indexOf("legacyUltScene.lucAnhInk(context,frame,anchor.x,anchor.y,battleVfxMirror(actor))");
 assert.ok(i>0&&battle.indexOf('drawLucAnhAtlas(context,key,frame,anchor.x,anchor.y,960,660',i)-i<200,'the authored cell is still the fallback');
});
for(const slug of AUTH)test(`${slug} (authored): the scene plays from the wind-up through each victim's hit and fades out`,()=>{
 const L0=load(),L=L0.sb.L,foes=SINGLE.has(slug)?[L0.foes[1]]:L0.foes;
 assert.equal(L.authoredScene({sourceId:slug.replace(/-/g,'_')}),slug);
 L.start(slug,L0.actor,foes,{hitAt:1600});
 for(let age=0;age<6000;age+=33){L0.set(1000+age);
  foes.forEach((f,i)=>{const at=1600+i*90;if(age>=at&&age-33<at)L.hit(L0.actor,{targets:[f.id]});});
  if(age===4026)L.end(L0.actor);
  L0.sb.U(L0.ctx,1000+age);L0.sb.O(L0.ctx,1000+age);}
 assert.equal(L.lastError,null,String(L.lastError&&L.lastError.stack));assert.ok(L0.draws>500);
 const before=L0.draws;L0.set(1000+12000);L0.sb.U(L0.ctx,13000);L0.sb.O(L0.ctx,13000);assert.equal(L0.draws,before,'nothing left on screen after the linger');
});
test('the legacy runtimes never get an authored scene, and the authored action opens, beats and closes it',()=>{
 const L=load().sb.L;for(const s of SLUGS)assert.equal(L.authoredScene({sourceId:s.replace(/-/g,'_')}),null,s);
 const a=readFileSync('src/runtime/authored-hero.js','utf8');
 assert.ok(battle.includes(a.slice(a.indexOf('function performAuthoredAction'),a.indexOf('function performAuthoredAction')+200)));
 assert.match(a,/legacyUltScene\.authoredScene\(actor\)/);assert.match(a,/legacyUltScene\.start\(sc,actor,/);
 assert.match(a,/if\(info\.scene\)try\{legacyUltScene\.hit\(actor,\{targets:\[H\.id\]\}\);/);
 assert.match(a,/if\(info\.scene\)try\{legacyUltScene\.end\(actor\);\}catch/);
 assert.ok(!/resolveAuthoredImpact|applyDamage|dealDamage/.test(src),'the scene never deals damage');
});
