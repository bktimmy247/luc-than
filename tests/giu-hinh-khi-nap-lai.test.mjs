import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
// Owner relay 28/12/2026: ngay sau tuyệt kỹ của Phu Trạm chàng mất hình đúng một khung. Bộ nhớ ảnh dọn trang hình đang
// đứng để lấy chỗ cho chiêu, vài khung sau mới nạp lại; trong lúc đó phải vẽ khung đứng gần nhất chứ không để trống.
const src=readFileSync('src/runtime/authored-hero.js','utf8'),block=/var authoredSpares=new Map\(\);[\s\S]*?(?=function drawAuthoredHero\()/.exec(src)[0];
const setup=()=>{
 const g={window:{},page:{complete:true,naturalWidth:8},document:{createElement:()=>({width:0,height:0,getContext:()=>({clearRect(){},drawImage(){g.kept=(g.kept||0)+1;}})})}};
 vm.createContext(g);vm.runInContext('function authoredPage(){return page;}function authoredReady(i){return !!(i&&i.complete&&i.naturalWidth);}'+block,g);return g;
};
const def={clips:{idle:{pageFrames:30,cellW:240,cellH:220,pivot:120,foot:200,pages:[{cols:8}]}}};
test('a standing hero keeps his last idle cell while the page is being loaded again',()=>{
 const g=setup(),u={id:'me',hp:10,x:1,y:2},drawn=[],ctx={save(){},restore(){},translate(){},scale(...a){drawn.push(a);},drawImage(...a){drawn.push(a.slice(1));}};
 assert.equal(g.authoredSpareDraw(ctx,def,u,.5,false),false,'nothing kept yet');
 g.authoredSpareKeep(def,3,u,1000);g.authoredSpareKeep(def,4,u,1100);assert.equal(g.kept,1,'renewed about twice a second, not every frame');
 g.authoredSpareKeep(def,9,u,1500);assert.equal(g.kept,2);
 assert.equal(g.authoredSpareDraw(ctx,def,u,.5,true),true);assert.deepEqual(drawn,[[-.5,.5],[-120,-200,240,220]]);
 assert.equal(g.authoredSpareDraw(ctx,{clips:def.clips},u,.5,true),false,'another hero in the same slot');
 assert.equal(g.authoredSpareDraw(ctx,def,{...u,hp:0},.5,true),false,'the fallen are not brought back');
});
test('the body draw falls back to the kept cell, and the shipped battle carries it',()=>{
 for(const s of [src,readFileSync('battle.html','utf8')])assert.match(s,/if\(kind==='idle'\)authoredSpareKeep\(def,frame,u,time\);\}\s*else painted=authoredSpareDraw\(/);
});
