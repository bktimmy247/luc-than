import {installHeroPresentation} from './helpers/hero-presentation.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {createHash} from 'node:crypto';
import {createHeroVisibilityCache} from '../src/render/hero-visibility-cache.mjs';
import {patchTichDaoBattle,patchTichDaoHost,tichDaoCampaignDescriptor} from '../scripts/tich-dao-runtime-v1.mjs';
import {patchKyVanHost} from '../scripts/ky-van-runtime-v1.mjs';
import {patchTieuPhongHost} from '../scripts/tieu-phong-runtime-v1.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const meta=JSON.parse(read('assets/characters/tich-dao/runtime-meta.json'));
const TICH_DAO_SCALE=key=>423/(meta.clips[key]?.content?.frameHeightPx||423);
const TICH_DAO_VFX_H=key=>meta.vfx?.clips?.[key]?.display?.heightPx||300;
function harness(){
 let now=0,releases=0;const draws=[],requests=[],huds=[],translates=[],vdraws=[];
 const actor={id:'td',sourceId:'hero_splus_tich_dao',team:'player',hp:100,x:200,y:400,state:'idle',stateStarted:0};
 const c=vm.createContext({__hvHeroVisibility:createHeroVisibilityCache(),TICH_DAO_META:meta,performance:{now:()=>now},state:{battleId:1,speed:1,sound:true},TEAM_ENEMY:'enemy',AbortController,console,
  BACH_DIEN_LOADER:{ensure:clip=>{requests.push(clip.src);return {image:{src:clip.src,complete:true,naturalWidth:2000}};},acquire:async()=>({release:()=>releases++})},
  window:{HonVietSfx:{prepare:async()=>true,play:()=>true}},__hvIsSkipping:()=>false,__hvSkipVisualAssets:fn=>fn(),
  battleCharacterDepthScale:()=>1,battleCharacterScale:()=>.5,drawUnitHud:(...a)=>huds.push(a)});
 installHeroPresentation(c);vm.runInContext(read('src/runtime/tich-dao.js'),c);
 const ctx={save(){},restore(){},translate(x,y){translates.push({x,y,t:now});},scale(){},drawImage(...a){draws.push(a);}};
 const vctx={save(){},restore(){},translate(){},scale(){},drawImage(...a){vdraws.push(a);}};
 return {c,actor,ctx,draws,requests,huds,translates,vdraws,setTime:t=>now=t,releases:()=>releases,
  translateAt:t=>{const rel=translates.filter(p=>p.t<=t);return rel.length?rel[rel.length-1]:{x:0,y:0};},
  vdraw:()=>{vdraws.length=0;return c.drawTichDaoVfx(vctx,now);},
  draw:()=>{draws.length=0;huds.length=0;return c.drawTichDaoHero(ctx,actor,now);}};
}

test('regression: campaign clips use the same fixed scale and foot anchor as battle',()=>{
 const idle=tichDaoCampaignDescriptor(meta,'idle-authored-0');
 for(const key of ['basic','run']){
  const clip=tichDaoCampaignDescriptor(meta,key),scale=idle.body/clip.body;
  assert.equal(scale,meta.clips[key].content.scale);
  assert.equal(clip.pivot/clip.cellW,.5);
  assert.equal(clip.foot/clip.cellH,1);
  assert.ok(Math.abs(meta.clips[key].content.frameHeightPx*scale-meta.clips['idle-authored-0'].content.frameHeightPx)<5);
 }
});
test('regression: dash has its combat-selected destination before impact',async()=>{
 for(const action of ['basic','ultimate']){
  const h=harness(),victim={id:'e5',x:1500,y:400};
  const engine={tichDaoOpeningTarget:()=>victim};
  h.c.getUnit=id=>id===victim.id?victim:null;
  h.setTime(1);await h.c.beginTichDaoAction(h.actor,action,null,1,engine);
  h.setTime(action==='basic'?301:400);h.draw();
  assert.ok(h.translates.at(-1).x>h.actor.x,'body must move before damage resolves');
 }
});
test('basic ATK trim: bỏ frame bay nhảy, hit cue rơi đúng cell chém, tổng 750ms',async()=>{
 const tl=meta.basicTimeline;
 assert.ok(tl,'runtime-meta phải có basicTimeline (2026-12-01: owner báo đòn thường thừa frame bay nhảy)');
 // Clip gốc 18 cell @224ms = 4032ms: 5 cell đứng yên, 3 cell bay/nhảy (5-7), rồi đứng thêm ~2.2s.
 assert.deepEqual(tl.phases.flatMap(p=>p.cells),[0,1,5,6,8,9,10]);
 for(const dropped of tl.droppedCells)assert.equal(tl.phases.flatMap(p=>p.cells).includes(dropped),false,'cell bay/nhảy '+dropped+' phải bị bỏ');
 assert.equal(meta.clips.basic.durationMs,750);
 assert.ok(Math.abs(meta.clips.basic.frameDurationsMs.reduce((a,b)=>a+b,0)-750)<.01);
 assert.equal(meta.clips.basic.releaseMs,300);
 assert.equal(meta.clips.basic.impactMs,300,'hit cue trùng release: cả hai rơi trên cell 6 (slash flash)');
 const h=harness();h.setTime(1);
 const info=await h.c.beginTichDaoAction(h.actor,'basic',null,1);
 h.c.__tdSetSpot(info,{x:900,y:400});
 assert.equal(h.actor.stateDuration,750);
 const seen=new Set();
 for(let t=0;t<749;t+=5){
  h.setTime(1+t);assert.equal(h.draw(),true);
  const d=h.draws.find(x=>x[0].src.endsWith('/basic-0-20f8c169.webp'));assert.ok(d,'frame phải vẽ ở '+t+'ms');
  seen.add(Math.round(d[1]/meta.clips.basic.cellW)+Math.round(d[2]/meta.clips.basic.cellH)*meta.clips.basic.cols);
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),[0,1,5,6,8,9,10],'không cell nào ngoài trim được vẽ');
 h.setTime(1+100);h.draw();assert.equal(h.translateAt(1+100).x,h.actor.x,'windup đứng tại nhà');
 h.setTime(1+290);h.draw();
 assert.equal(Math.round(h.draws.at(-1)[1]/meta.clips.basic.cellW)+Math.round(h.draws.at(-1)[2]/meta.clips.basic.cellH)*meta.clips.basic.cols,5,'trước hit cue là cell 5');
 assert.ok(Math.abs(h.translateAt(1+290).x-900)<2,'đã tới spot trước hit cue');
 h.setTime(1+300);h.draw();
 assert.equal(Math.round(h.draws.at(-1)[1]/meta.clips.basic.cellW)+Math.round(h.draws.at(-1)[2]/meta.clips.basic.cellH)*meta.clips.basic.cols,6,'hit cue rơi đúng cell 6 (slash flash)');
 h.setTime(1+749);h.draw();assert.ok(h.translateAt(1+749).x<h.translateAt(1+500).x,'750ms quay về nhà');
});
test('basic draws the clip body back to idle size (owner idle-parity rule 2026-12-01)',async()=>{
 const h=harness();h.setTime(1);
 // idle: dest Ä‘Ãºng 480x440 nhÆ° cÅ©
 await h.c.beginTichDaoAction(h.actor,'basic',null,1);h.setTime(1+500);
 h.draw();
 const idle=h.draws.find(d=>d[0].src.endsWith('/basic-0-20f8c169.webp'));
 assert.ok(idle,'basic frame painted');
 const c=TICH_DAO_SCALE('basic');
 // The source-body registration scales a clip by idleBody / clipBody. Tich Dao's basic/ultimate
 // were rendered from a wider camera (body 0.86 of idle, measured 2026-12-01), so the clip body
 // height is smaller than idle and the painted cell grows by the same factor: the body, not the
 // cell, matches idle. The foot origin stays at the bottom of the cell, so she stands on the ground.
 const pres=JSON.parse(readFileSync('assets/characters/tich-dao/presentation.json','utf8'));
 const expected=meta.clips.basic.cellH*(pres.clips.idle.bodyHeight/pres.clips.basic.bodyHeight);
 assert.ok(Math.abs(idle[8]-expected)<0.01,'basic destination '+idle[8]+' != '+expected);
 assert.ok(idle[8]>meta.clips.basic.cellH,'basic body was drawn too small and must now grow');
});
test('LOI-2: thÃ¢n dá»‹ch chuyá»ƒn tá»›i trÆ°á»›c máº·t Ä‘á»‹ch hÃ ng sau trong nhá»‹p chÃ©m rá»“i vá» nhÃ ',async()=>{
 const h=harness();h.setTime(1);
 const enemy={id:'e5',team:'enemy',slot:5,hp:100,maxHp:100,x:1500,y:400};
 const info=await h.c.beginTichDaoAction(h.actor,'ultimate',null,1);
 h.c.__tdSetSpot&&h.c.__tdSetSpot(info,{x:enemy.x-72,y:enemy.y+6});
 h.setTime(1+980);h.draw(); // phase-04 (2026-11-30: windup/settle shortened)
 const pos=h.translateAt(1+980);
 assert.ok(Math.abs(pos.x-(enemy.x-72))<2 && Math.abs(pos.y-(enemy.y+6))<2,'phase-04 body táº¡i spot Ä‘á»‹ch, got '+JSON.stringify(pos));
 h.setTime(1+3000);h.draw(); // phase-09 recovery: lerp vá» home
 const home=h.translateAt(1+3000);
 assert.ok(home.x<enemy.x-72-100,'phase-09 Ä‘ang quay vá» nhÃ , got '+home.x);
});
test('approved VFX/SFX: original clips and four event cues match pinned hashes',async()=>{
 const h=harness();h.setTime(1);
 h.c.spawnTichDaoVfx('rain',1500,400);
 h.setTime(1+100);h.vdraw();
 const rain=h.vdraws.find(d=>d[0].src.endsWith('/rain.webp'));
 assert.ok(rain,'rain vfx painted');
 const dh=TICH_DAO_VFX_H('rain');
 assert.ok(Math.abs(rain[8]-dh)<2,'rain height = meta display ('+dh+'), got '+rain[8]);
 assert.ok(rain[6]<400-dh*0.6,'rain top náº±m TRÃŠN Ä‘áº§u Ä‘á»‹ch (y='+Math.round(rain[6])+')');
 // SFX: meta + file tháº­t
 const sfx=meta.sfx;
 for(const k of ['blink','slash','sword-rain','execute-impact'])assert.ok(sfx?.[k]?.audio,'meta.sfx.'+k+' thiáº¿u');
 for(const k of ['blink','slash','sword-rain','execute-impact']){
  const f='assets/audio/sfx/tich-dao/'+sfx[k].file;
  assert.ok(existsSync(new URL('../'+f,import.meta.url)),'thiáº¿u file '+f);
 }
 for(const c of Object.values(meta.vfx.clips)){
  const bytes=readFileSync(new URL('../assets/vfx/tich-dao/'+c.file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
  assert.equal(c.blendMode,'screen');
 }
 for(const key of ['blink','slash','sword-rain','execute-impact']){
  const c=meta.sfx[key],bytes=readFileSync(new URL('../assets/audio/sfx/tich-dao/'+c.file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256);
 }

});

test('idle paints the 480x440 cell grid natively and prefetches the next page',()=>{
 const h=harness();h.draw();
 const body=h.draws[0];assert.ok(body[0].src.endsWith('/'+meta.clips['idle-authored-0'].file));
 assert.deepEqual(body.slice(1,5),[0,0,meta.idleVisual.cellW,meta.idleVisual.cellH]);
 assert.deepEqual(body.slice(5),[-meta.idleVisual.cellW/2*(meta.clips.idle.body/meta.idleVisual.contentSize[1]),-meta.idleVisual.cellH*(meta.clips.idle.body/meta.idleVisual.contentSize[1]),meta.idleVisual.cellW*(meta.clips.idle.body/meta.idleVisual.contentSize[1]),meta.idleVisual.cellH*(meta.clips.idle.body/meta.idleVisual.contentSize[1])]);
 assert.ok(h.requests.some(src=>src.endsWith('/'+meta.clips['idle-authored-1'].file)));
});
test('ultimate plays its nine authored phases and hides the body in the two vanish gaps',async()=>{
 const h=harness();h.setTime(1);
 const info=await h.c.beginTichDaoAction(h.actor,'ultimate',null,1);
 assert.equal(h.actor.stateDuration,meta.clips.ultimate.durationMs);
 const cellOf=phase=>meta.ultimateTimeline.phases.find(p=>p.id===phase).cells;
 // phase-02 dash-out: mid-phase sample (2026-11-30: windup/settle cut, phases now start earlier)
 h.setTime(1+400);assert.equal(h.draw(),true);
 const dash=h.draws.find(d=>d[0].src.endsWith('/ultimate-0-6a532818.webp'));
 assert.ok(dash,'phase-02 paints the dash sample');
 assert.deepEqual(dash.slice(1,5),[(cellOf('phase-02-dash-out')[1]%meta.clips.ultimate.cols)*meta.clips.ultimate.cellW,Math.floor(cellOf('phase-02-dash-out')[1]/meta.clips.ultimate.cols)*meta.clips.ultimate.cellH,meta.clips.ultimate.cellW,meta.clips.ultimate.cellH]);
 // phase-03 vanish gap: no body frame at all, HUD keeps its anchor
 h.setTime(1+730);assert.equal(h.draw(),true);
 assert.equal(h.draws.some(d=>d[0].src.endsWith('.webp')),false,'no sprite pixels in a vanish phase');
 assert.equal(h.huds.length,1,'HUD stays visible while hidden');
 // phase-04 reappear strike
 h.setTime(1+980);assert.equal(h.draw(),true);
 const strike=h.draws.find(d=>d[0].src.endsWith('/ultimate-0-6a532818.webp'));
 assert.ok(strike,'phase-04 repaints the body');
 assert.deepEqual(strike.slice(1,5),[(cellOf('phase-04-reappear-strike-1')[0]%meta.clips.ultimate.cols)*meta.clips.ultimate.cellW,Math.floor(cellOf('phase-04-reappear-strike-1')[0]/meta.clips.ultimate.cols)*meta.clips.ultimate.cellH,meta.clips.ultimate.cellW,meta.clips.ultimate.cellH]);
 // phase-05 second gap, then the combo returns
 h.setTime(1+1300);assert.equal(h.draw(),true);
 assert.equal(h.draws.some(d=>d[0].src.endsWith('.webp')),false);
 h.setTime(1+1800);assert.equal(h.draw(),true);
 assert.ok(h.draws.some(d=>d[0].src.endsWith('/ultimate-0-6a532818.webp')));
 h.c.cancelTichDaoActions();
 assert.equal(h.releases(),1);assert.equal(info.abort.signal.aborted,true);assert.equal(h.actor._tichDaoAction,undefined);
});
test('waitTichDaoMarker releases at the authored strike and recovery clocks',async()=>{
 const h=harness();h.setTime(1);
 const info=await h.c.beginTichDaoAction(h.actor,'basic',null,1);
 assert.equal(h.actor.stateDuration,meta.clips.basic.durationMs);
 h.c.sleepVisualMilliseconds=async()=>false;
 assert.equal(await h.c.waitTichDaoMarker(info,'release',1),false,'an interrupted scheduler never passes the marker');
 assert.equal(info.abort.signal.aborted,true);
 const h2=harness();h2.setTime(1);const info2=await h2.c.beginTichDaoAction(h2.actor,'ultimate',null,1);
 h2.setTime(1+980);
 assert.equal(await h2.c.waitTichDaoMarker(info2,'release',1),true,'ultimate release waits for the authored 775ms strike');
 assert.equal(h2.actor.stateDuration,meta.clips.ultimate.durationMs);
});
test('battle patch composes on the real Ká»· VÃ¢n + TiÃªu Phong text and is idempotent',()=>{
 const patched=patchTichDaoBattle(read('dist/battle.html'),read('src/runtime/tich-dao.js'),meta);
 assert.match(patched,/\/\* HV_TICH_DAO_V1 \*\//);
 assert.match(patched,/const shadowAction=isTichDao\(actor\)\?await beginTichDaoAction/);
 assert.match(patched,/result=(?:spearAction\?await resolveHongThuongCast\(e,spearAction,actor,action,target,battleId\):)?shadowAction\?await resolveTichDaoCast/,'Tá»‹ch Dao giá»¯ vá»‹ trÃ­ trong chuá»—i result; tÆ°á»›ng má»›i cáº¯m trÆ°á»›c Ä‘Ã³');
 assert.match(patched,/drawTichDaoVfx\(ctx, time\);/,'Cá»• Má»™ VFX overlays render in the effects pass');
 assert.match(patched,/if\(isTichDao\(unit\)\)return drawTichDaoHero/);
 assert.match(patched,/battleCharacterBody\(unit\)\.topY - 18/);
 assert.equal(patchTichDaoBattle(patched,read('src/runtime/tich-dao.js'),meta),patched);
});
test('host composes after Ká»· VÃ¢n + TiÃªu Phong and registers idle, ATK, run and detail',()=>{
 const shipped=read('index.html')+'\n'+read('src/ui/folded/afk-chest-runtime-v1-body.html');
 assert.match(shipped,/tich_dao:\{slug:'tich-dao'/);
 assert.match(shipped,/ tich_dao:\{he:'soul',faction:'am_hon',archetype:'duelist'/);
 assert.match(shipped,/startTichDaoDetailIdle\(\)/);
 assert.match(shipped,/Object\.assign\(farmAttackSpecs,\{tich_dao:/);
 // S6-k2-reg: authored-hero-install is folded, so the roster arrays end with the authored ids.
 assert.equal(shipped.split('"linh_dong","bach_dien","ky_van","tieu_phong","tich_dao","hong_thuong","be_an","bach_ho_sat_than"').length-1,2);
 assert.equal(shipped.split('"linh_dong","bach_dien","ky_van","tieu_phong","tich_dao","hong_thuong","co_nuong","be_an","bach_ho_sat_than"').length-1,1);
 const kyAt=shipped.indexOf('Object.assign(spriteSpecs,{ky_van:'),tpAt=shipped.indexOf('Object.assign(spriteSpecs,{tieu_phong:'),tdAt=shipped.indexOf('Object.assign(spriteSpecs,{tich_dao:');
 assert.ok(kyAt>=0&&tpAt>kyAt&&tdAt>tpAt,'tich dao registers after ky van and tieu phong');
 assert.equal(patchTichDaoHost(shipped,meta,''),shipped);
});


test('approved event timeline: conditional chained executions and speed-aware cues',async()=>{
 for(const speed of [1,2,3])for(const low of [false,true]){
  const h=harness(),played=[];let now=1;h.setTime(now);h.c.state.speed=speed;
  Object.assign(h.actor,{slot:0,maxHp:100,atk:100,energy:100,accuracy:100,crit:0});
  const foes=Array.from({length:6},(_,slot)=>({id:'e'+slot,slot,team:'enemy',hp:low&&slot>=3?2500:9000,maxHp:10000,x:1500,y:300+slot*30}));
  const e=createSplusCombat({units:[h.actor,...foes],mutate:true,rng:()=>.5});
  h.c.getUnit=id=>e.unit(id);h.c.splusPresentation=null;h.c.updateTeamCounters=()=>{};h.c.splusStateView=()=>{};
  h.c.sleepVisualMilliseconds=async ms=>{now+=ms;h.setTime(now);return true;};
  h.c.window.HonVietSfx.play=(cue,options)=>{played.push({cue,at:now,rate:options.playbackRate});return true;};
  const info=await h.c.beginTichDaoAction(h.actor,'ultimate',null,1,e);
  await h.c.waitTichDaoMarker(info,'impact',1);
  assert.equal((await h.c.resolveTichDaoCast(e,info,h.actor,'ultimate',null,1)).ok,true);
  const rain=played.filter(p=>p.cue==='tich-dao-sword-rain'),impact=played.filter(p=>p.cue==='tich-dao-execute-impact');
  assert.equal(rain.length,low?2:0);assert.equal(impact.length,rain.length);
  assert.equal(played.filter(p=>p.cue==='tich-dao-slash').length,3);
  for(let i=0;i<rain.length;i++){assert.ok(impact[i].at>rain[i].at);if(i)assert.ok(rain[i].at>impact[i-1].at);}
  assert.ok(played.every(p=>p.rate===speed));
  await h.c.waitTichDaoMarker(info,'recovery:end',1);h.c.finishTichDaoAction(info);
  assert.equal(h.actor._tichDaoAction,undefined);
 }
});

test('flower ring center follows enemy waist without changing its size or timing',()=>{
 const h=harness(),victim={x:1500,y:400};
 h.c.spawnTichDaoVfx('appear',victim.x,victim.y,null,victim);
 h.setTime(100);h.vdraw();
 const draw=h.vdraws.find(d=>d[0].src.endsWith('/flower.webp'));
 assert.ok(draw);
 assert.equal(draw[6]+draw[8]/2,400-310*.5*.5);
 assert.equal(draw[8],meta.vfx.clips.appear.display.heightPx);
});

