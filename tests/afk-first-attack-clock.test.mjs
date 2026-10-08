import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/ui/campaign-scene.js',import.meta.url),'utf8');
const draw=src.slice(src.indexOf('function drawScene('),src.indexOf('function sceneTick('));
function fixture(preparing=false){
 const requests=[],pick={id:'hero',row:'front',slot:0};
 const ctx=new Proxy({}, {get:()=>()=>{}});
 const sceneState={active:true,canvas:{width:390,getContext:()=>ctx},width:390,height:600,farmTime:6600,farmReady:false,draft:preparing?[pick]:null};
 const scope={sceneState,Math,sceneImages:new Map(),campaignBattleOpen:()=>false,reducedMotion:{matches:false},preparationEnemies:()=>[],savedSceneSquad:()=>[pick],
 sampleCampaignFarm:()=>({phase:'attack',actors:[{...pick,attackTime:400}]}),campaignWorldForChapter:()=>({}),syncCampaignMap(){},drawCampaignFarm(){},
 campaignFarmActorPose:()=>({x:10,y:10,bodyH:50,castTime:50}),homePartyPose:()=>({x:10}),campaignActorArtId:id=>id,
 farmAttackSpecs:{hero:{src:'attack',frames:20,ms:30}},farmAttackPacks:{},farmRunPacks:{},spriteSpecs:{hero:{}},preparationIdlePacks:{},preparationDrag:null,
 campaignPagedSprite:()=>({spec:{src:'attack-page-0'}}),preparationSpriteFor:(_pick,time)=>({spec:{src:'idle-page-'+Math.floor(time/100)}}),
 portraitSrc:()=> 'poster',imageForScene:src=>{requests.push(src);return {complete:false,naturalWidth:0};}};
 vm.createContext(scope);vm.runInContext(draw,scope);
 return {scope,requests,draw(time){requests.length=0;scope.drawScene(time);return [...requests];}};
}
test('pending first ATK does not churn idle pages while the farm clock is held',()=>{
 const f=fixture(),first=f.draw(10000),later=f.draw(20000);
 assert.equal(f.scope.sceneState.farmReady,false);
 assert.deepEqual(later,first,'wall time must not enqueue fresh idle atlas pages ahead of the waiting attack');
});
test('preparation still animates on wall time without a farm clock',()=>{
 const f=fixture(true);assert.notDeepEqual(f.draw(10000),f.draw(20000));
});
