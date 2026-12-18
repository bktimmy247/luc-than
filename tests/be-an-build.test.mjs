import test from 'node:test';import assert from 'node:assert/strict';import vm from'node:vm';import{readFileSync}from'node:fs';
import{patchSplusBattleHtml}from'../scripts/build/splus-runtime.mjs';import{patchBeAnBattle,patchBeAnHost,beAnCampaignDescriptor,beAnIdlePages}from'../scripts/be-an-integration.mjs';
import{patchKyVanHost}from'../scripts/ky-van-runtime-v1.mjs';import{patchTieuPhongHost}from'../scripts/tieu-phong-runtime-v1.mjs';import{patchTichDaoHost}from'../scripts/tich-dao-runtime-v1.mjs';import{patchHongThuongHost}from'../scripts/hong-thuong-runtime-v1.mjs';import{patchCoNuongMainIndex}from'../scripts/co-nuong-main-integration.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),meta=JSON.parse(read('assets/characters/be-an/runtime-meta.json'));
test('real base battle + S+ + Bé An installer parse and retain one scheduler',()=>{
 const base=patchSplusBattleHtml(read('tests/fixtures/battle-pre-splus.html')),s=patchBeAnBattle(base,read('src/runtime/be-an.js'),meta);
 for(const match of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
 assert.equal((s.match(/async function advanceTurn\(/g)||[]).length,1);assert.equal(patchBeAnBattle(s,'',meta),s);
 assert.match(s,/if\(isBeAn\(actor\)\)return performBeAnAction/);assert.match(s,/if\(isBeAn\(unit\)\)return drawBeAnHero/);
 assert.match(s,/const authoredFallMs=isBeAn\(unit\)\?4000/);
 // The later shared total installer still sees exactly its two existing recovery anchors.
 assert.equal(s.split("setUnitState(actor,'idle',800);state.currentId=null;state.locked=false;").length,3);
});
test('host composes after all authored hero owners; Bé An is the new-player starter',()=>{
 let source=read('index.html'),scene=read('src/ui/folded/afk-chest-runtime-v1-body.html'),head=read('src/ui/folded/be-an-detail-layout-head.html');
 // S6-k2-reg: all six roster heroes and authored-hero-install are folded, so the shipped order is
 // read straight from the artifacts: host registration/dispatch/detail runtime in index.html,
 // scene assigns in the afk-chest body fragment, detail layout style in its head fragment.
 const s=source+'\n'+scene;
 const registration=s.slice(s.indexOf('/* BE_AN_HOST_V1 */'),s.indexOf('let P=null, MEMORY_ONLY=false;'));
 const c={DATA:{heroes:{}},CHARACTER_MANIFEST:{}};vm.runInNewContext(registration,c);assert.equal(c.DATA.heroes.be_an.name,'Bé An');assert.equal(c.CHARACTER_MANIFEST.be_an.assets.avatar,'assets/characters/be-an/avatar.webp');
 assert.equal(s.split('"co_nuong","be_an",').length-1,1);assert.match(s,/Object.assign\(runSpecs,\{be_an:/);
 assert.match(s,/Object.assign\(preparationIdlePacks,\{be_an:/);
 assert.match(head,/width:600px/);assert.match(head,/aspect-ratio:11\/7/);assert.match(s,/Object.assign\(farmAttackSpecs,\{be_an:/);
 const fresh=s.slice(s.indexOf('function defaultPlayer()'),s.indexOf('function loadSave()'));
 const migrate=s.slice(s.indexOf('function migrateSave(p)'),s.indexOf('function wipeSave()'));
 const c1={DATA:{heroes:{be_an:{},co_nuong:{},thay_mo:{}},daily:{stamCap:120}},initialHeroStars:()=>({stars:1}),SAVE_SCHEMA_VERSION:1,today:()=>5,rollQuests:()=>[],weeklyQuestState:()=>[]};
 const player=vm.runInNewContext(fresh+';defaultPlayer()',c1);
 assert.deepEqual(Object.keys(player.heroes).filter(id=>player.heroes[id].owned),['be_an']);
 assert.deepEqual(JSON.parse(JSON.stringify(player.squad)),[{id:'be_an',row:'front'}]);
 assert.doesNotMatch(migrate,/\.owned\s*=\s*true|p\.squad\s*=\s*defaultPlayer\(/);
 assert.match(migrate,/p\.squad=normalizeSquad\(p\.squad,p,true\)/);
});

test('Bé An formation uses native idle cells at the texture-budget scale (hero:doctor 4096 px / 32 MiB)',()=>{
 const desc=beAnCampaignDescriptor(meta,'idle'),pack=beAnIdlePages(meta);
 assert.equal(desc.cellW,264);assert.equal(desc.cellH,168);assert.equal(desc.body,120);
 assert.equal(pack.pageFrames,30);assert.equal(pack.pages.length,1);assert.equal(pack.pages[0].src,'assets/characters/be-an/'+meta.clips.idle.pages[0].file);assert.match(meta.clips.idle.pages[0].file,/^idle-0-[0-9a-f]{8}\.webp$/);
 assert.equal(pack.pages[0].cellW,264);assert.equal(pack.pages[0].cellH,168);
 assert.equal(pack.poster,null);
});

test('Bé An full hi-res metadata, impact timing and untouched Kiếm Thế shield survive conversion',()=>{const required=['idle','run','basic','ultimate','hit','fall-die','special','vfx-basic','vfx-ultimate','shield'];for(const k of required)assert.ok(meta.clips[k],`missing ${k}`);for(const k of required.slice(0,7)){assert.equal(meta.clips[k].cellW,264);assert.equal(meta.clips[k].cellH,168);assert.equal(meta.clips[k].body,120);}assert.equal(meta.clips.shield.cellW,224);assert.equal(meta.clips.shield.sourceInfo.frames_n,25);assert.equal(meta.timeline.basic.hits.length,2);assert.equal(meta.timeline.ultimate.hits.length,3);});

test('only a new Bé An solo on campaign 1-1 gets the opening duel', () => {
  const source = read('index.html');
  const code = source.slice(source.indexOf('function openingCampaignEncounter('), source.indexOf('function runBattle('));
  const choose = vm.runInNewContext(code + ';openingCampaignEncounter', {});
  const base = [{ id:'enemy', row:'back', stats:{ hp:2000, atk:500, def:99, spd:120, mp:3 } }, { id:'enemy2' }];
  const starter = [{ sourceHeroId:'be_an', hpMax:1000, atk:150, def:55, spd:100 }];
  const player = { flags:{ beAnOpening:true }, campaignStages:{}, clearedChapters:[] };
  const screen = { mode:'campaign', chapterIdx:0, campaignBattleIndex:0 };
  const id = 'lt_seal_0_0';
  const intro = choose(base,id,player,screen,starter);
  assert.deepEqual(JSON.parse(JSON.stringify(intro)), [
    {id:'enemy',row:'front',stats:{hp:700,atk:67,def:27,spd:85,mp:0}}
  ]);
  assert.equal(base[0].stats.hp, 2000);
  assert.equal(choose(base,id,{ ...player, flags:{} },screen,starter),base);
  assert.equal(choose(base,id,player,{...screen,campaignBattleIndex:1},starter),base);
  assert.equal(choose(base,id,player,{...screen,mode:'arena'},starter),base);
  assert.equal(choose(base,id,{...player,campaignStages:{0:1}},screen,starter),base);
  assert.equal(choose(base,id,player,screen,[...starter,{sourceHeroId:'thay_mo'}]),base);
  assert.equal(choose(base,'different',player,screen,starter),base);
});
