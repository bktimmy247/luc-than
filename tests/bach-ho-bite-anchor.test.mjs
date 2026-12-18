import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
const context=vm.createContext({window:{},Map,Set,Math,Number,innerWidth:1280,TEAM_ENEMY:'enemy',state:{speed:1},AUTHORED_HEROES:{enemy:{bodyBounds:{leftPx:-32,rightPx:48,heightPx:180},clips:{idle:{body:180}}}},battleCharacterScale:()=>.75,battleCharacterDepthScale:()=>1,battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x})});
vm.runInContext(source,context);
const def={clips:{tiger:{cellH:202,pivot:180,foot:101,biteAnchor:{frame:9,x:248,y:110}}}};
for(const [x,y] of [[750,340],[1100,700]]) test(`bite anchor follows target at ${x},${y}`,()=>{
 const target={x,y,team:'enemy',sourceId:'enemy'},actor={x:200,team:'player'};
 const h=135*1.9,p=context.authoredBitePlacement(def,'tiger',target,actor,h),s=h/202;
 assert.ok(p.x>=p.left&&p.x<=p.left+(p.right-p.left)*.15);
 assert.ok(Math.abs(p.xDraw+(248-180)*s-p.x)<1e-9);
 assert.ok(Math.abs(p.yDraw+(110-101)*s-(y-135*.575))<1e-9);
});
test('mirrored attacker bites the opposite edge',()=>{
 const t={x:200,y:500,team:'player',sourceId:'enemy'},p=context.authoredBitePlacement(def,'tiger',t,{x:900,team:'enemy'},200);
 assert.ok(p.x>=p.right-(p.right-p.left)*.15&&p.x<=p.right);
 assert.ok(Math.abs(p.xDraw-(248-180)*200/202-p.x)<1e-9);
});

test('no hard clip: the tiger is drawn whole and the bitten body is redrawn over it, under the UI',()=>{
 const calls=[];
 const target={id:'bite-target',x:700,y:400,hp:10};
 const info={def:{},spec:{release:0,area:{vfx:'tiger',anchor:'bite'}},actor:{team:'player'}};
 const scope=vm.createContext({
  window:{},Map,Set,Math,Number,TEAM_ENEMY:'enemy',
  drawUnit:()=>calls.push('body'),
  drawUnitHud:()=>calls.push('hud'),
 });
 vm.runInContext(source,scope);
 scope.drawAuthoredSolar=undefined;
 scope.authoredBiteLayers=()=>[{info,t:target,age:100}];
 scope.authoredBodyHeight=()=>135;
 scope.authoredBitePlacement=()=>({xDraw:700,yDraw:390,mirror:false});
 scope.drawAuthoredVfxClip=(_ctx,_def,clip,_age,_x,_y,_height,opts)=>{
  assert.equal(clip,'tiger');
  assert.equal(opts.clipRight,undefined,'the whole tiger is drawn');
  calls.push('tiger');
 };
 scope.drawAuthoredBiteLayer({clip(){assert.fail('no hard clip plane on the tiger');}},100);
 assert.deepEqual(calls,['tiger','body','hud'],'tiger -> body redraw -> deferred HUD');
 const area=source.slice(source.indexOf("else if(spec.area&&age>=spec.release&&age<=spec.vfxEnd)"),source.indexOf('if(spec.impact)for'));
 assert.match(area,/if\(a\.anchor==='bite'\)continue;/,'the main area pass must not draw the bite a second time');
 const install=readFileSync(new URL('../scripts/authored-hero-install.mjs',import.meta.url),'utf8');
 assert.match(install,/drawAuthoredBiteLayer\(ctx,time\);\\n    drawEffects\(ctx, time\);/,'bite layer runs before damage numbers/effects');
 assert.match(install,/authoredHudGate\(unit, time\)\) return;/);
});
test('HUD gate: bitten unit HUD is deferred, body-only pass paints no HUD',()=>{
 const target={id:'t',x:700,y:400,hp:10,team:'enemy',sourceId:'enemy'},other={id:'o',hp:10};
 const ctx2=vm.createContext({window:{},Map,Set,Math,Number,performance:{now:()=>1000},TEAM_ENEMY:'enemy',state:{battleId:1},getUnit:id=>id==='t'?target:null});
 vm.runInContext(source,ctx2);
 vm.runInContext("authoredActions.add({battleId:1,start:1,speed:1,spec:{release:0,vfxEnd:5000,area:{vfx:'tiger',anchor:'bite'}},targets:['t'],actor:{x:0,team:'player'},def:{clips:{}}})",ctx2);
 assert.equal(ctx2.authoredHudGate(target,1000),false);
 assert.equal(ctx2.authoredHudGate(other,1000),true);
 vm.runInContext('authoredBiteHudPass=true',ctx2);assert.equal(ctx2.authoredHudGate(target,1000),true);
 vm.runInContext('authoredBiteHudPass=false;authoredBodyOnlyPass=true',ctx2);assert.equal(ctx2.authoredHudGate(other,1000),false);
});
