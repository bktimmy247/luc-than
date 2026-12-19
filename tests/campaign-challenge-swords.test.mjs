import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('../src/ui/campaign-scene.js',import.meta.url),'utf8'),css=readFileSync(new URL('../src/ui/campaign-scene.css',import.meta.url),'utf8');
test('AC01 decorative sword children retain the single challenge button and direct launch handler',()=>{
 assert.match(js,/cs-challenge-badge/);assert.match(js,/cs-sword-left/);assert.match(js,/cs-sword-right/);assert.match(js,/aria-label="Khiêu chiến"/);
 let launches=0;const fn=js.slice(js.indexOf('function sceneClick('),js.indexOf('window.HonVietCampaignScene'));
 const button={disabled:false,dataset:{},hasAttribute:k=>k==='data-hv-afk-challenge'};
 const click=runInNewContext(fn+'\nsceneClick;',{launchChallengeNow:()=>launches++});
 click({target:{closest:()=>button}});assert.equal(launches,1);button.disabled=true;click({target:{closest:()=>button}});assert.equal(launches,1);
});
test('AC02-03 swords have mirrored motion, collision flash and accessible static fallback',()=>{
 assert.match(css,/@keyframes cs-sword-left/);assert.match(css,/@keyframes cs-sword-right/);assert.match(css,/@keyframes cs-sword-flash/);
 assert.match(css,/prefers-reduced-motion:reduce[^]*cs-challenge[^]*animation:none/);
 assert.match(css,/cs-motion-paused[^]*animation-play-state:paused/);assert.match(css,/cs-challenge:focus-visible/);
});
test('AC04 the approved cloud sword is served in both builds with a mirrored right blade',()=>{
 const asset='assets/ui/campaign/challenge-sword-cloud-v3.webp';
 const fold=readFileSync(new URL('../src/ui/folded/afk-chest-runtime-v1-body.html',import.meta.url),'utf8');
 const style=readFileSync(new URL('../src/ui/folded/afk-chest-runtime-v1-head.html',import.meta.url),'utf8');
 for(const source of [js,fold]) assert.equal(source.split(asset).length-1,2);
 for(const source of [css,style]){
  assert.match(source,/\.cs-sword-right\{[^}]*scaleX\(-1\)/);
  const loop=source.split('@keyframes cs-sword-right')[1].split('@keyframes')[0];
  assert.equal(loop.match(/scaleX\(-1\)/g)?.length,4);
 }
 const bytes=readFileSync(new URL('../'+asset,import.meta.url));
 assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 assert.ok(bytes.length<30_000,'one shared sprite should stay under 30 KB');
});
