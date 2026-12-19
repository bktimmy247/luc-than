import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as progress from '../src/domain/campaign/player-progress.mjs';
const read = path => readFileSync(new URL('../' + path, import.meta.url),'utf8');
const region = (s,a,b) => {const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j);};

test('campaign gate recommends an immediately claimable chest or points to tasks without changing saves',()=>{
 const scene=read('src/ui/folded/afk-chest-runtime-v1-body.html');
 const nodes = new Map();
 const node = selector => {if(!nodes.has(selector))nodes.set(selector,{setAttribute(k,v){this[k]=v;}});return nodes.get(selector);};
 const player = {unlockedChapters:[0,1,2],clearedChapters:[0,1],campaignStages:{2:0}};
 progress.hvMigratePlayerProgress(player);player.hvPlayerProgress.xp=progress.hvLevelXp(21)-112;
 const start=structuredClone(player);
 const ctx=vm.createContext({...progress,P:player,window:{},sceneState:{root:{querySelector:node}},sceneNumber:String,
  currentCheckpoint:()=>({chapterIndex:2,stageIndex:0}),setSceneText:(selector,text)=>{node(selector).textContent=text;}});
 vm.runInContext(read('src/ui/player-progress-runtime.js')+region(scene,'function updatePlayerLevelUi(', 'function updateSceneNumbers('),ctx);
 ctx.updatePlayerLevelUi({claimable:false},120);
 assert.equal(node('[data-player-gate-text]').textContent,'Thiếu 112 EXP để lên cấp 21');
 assert.equal(node('[data-player-gate-chest]').hidden,true);
 assert.equal(node('[data-player-gate-quests]').hidden,false);
 assert.equal(node('[data-hv-afk-challenge]').disabled,true);
 ctx.updatePlayerLevelUi({claimable:true},80);
 assert.equal(node('[data-player-gate-chest]').textContent,'Rương: +80 EXP');
 assert.equal(node('[data-player-gate-chest]').hidden,false);
 assert.equal(node('[data-player-gate-quests]').hidden,false);
 ctx.updatePlayerLevelUi({claimable:true},112);
 assert.equal(node('[data-player-gate-chest]').hidden,false);
 assert.equal(node('[data-player-gate-quests]').hidden,true);
 assert.deepEqual(player,start);
 progress.hvAddPlayerXp(player,112);ctx.updatePlayerLevelUi({claimable:false},0);
 assert.equal(node('[data-player-gate]').hidden,true);
 assert.equal(node('[data-hv-afk-challenge]').disabled,false);
});

test('campaign shell and folded summon altar use the same guidance as the source owners',()=>{
 const index=read('index.html');
 for (const path of ['src/domain/campaign/player-progress.mjs','src/ui/player-progress-runtime.js']){
  assert.ok(index.includes(read(path).replace(/^export\s+/gm,'').trim()));
 }
 const folded=read('src/ui/folded/summon-reveal-v1-body.html');
 assert.ok(folded.includes(read('src/ui/summon-altar.js').trim()));
 assert.ok(folded.includes(read('src/ui/summon-reveal.js').trim()));
 assert.ok(read('src/ui/folded/summon-reveal-v1-head.html').includes(read('src/ui/summon-altar.css').trim()));
 assert.match(folded,/aria-describedby="hvaStarterNote"/);
});
