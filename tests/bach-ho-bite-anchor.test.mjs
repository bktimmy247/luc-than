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
