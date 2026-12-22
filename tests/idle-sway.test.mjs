// Owner 22/12/2026 ("đưa mọi tướng dáng idle trong trận đấu về đúng nhịp điệu idle của nhân vật bé An"): src/runtime/idle-sway.js.
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const src=readFileSync('src/runtime/idle-sway.js','utf8'),battle=readFileSync('battle.html','utf8');
const P=2833.333;
function load({search='',reduced=false}={}){
 const draws=[];let M={a:1,b:0,c:0,d:1,e:0,f:0};
 const canvas=()=>({width:0,height:0,getContext:()=>({setTransform(){},clearRect(){},drawImage(){}})});
 const ctx={shadowBlur:0,imageSmoothingQuality:'high',getTransform:()=>({...M}),setTransform(a,b,c,d,e,f){M=typeof a==='object'?{...a}:{a,b,c,d,e,f};},
  drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh){draws.push({m:{...M},sy,sh,dx,dy,dw,dh});}};
 const g={WeakMap,Math,Number,String,Map,REDUCED_MOTION:reduced,location:{search},performance:{now:()=>1e9},document:{createElement:canvas},
  battleCharacterBody:u=>({height:200,footY:u.y,centerX:u.x})};
 vm.createContext(g);vm.runInContext(src,g);return {S:g.idleSway,ctx,draws,matrix:()=>M};
}
const unit=(sourceId,extra={})=>({id:'u',sourceId,team:'player',slot:1,hp:10,state:'idle',x:100,y:500,homeAnchor:{x:100,y:500},...extra});
const img={src:'a.webp'};
const paint=(L,u,t)=>{L.draws.length=0;const open=L.S.enter(L.ctx,u,t),bent=L.S.paint(L.ctx,img,0,0,240,220,0,300,240,220);if(open)L.S.leave();return bent;};

test('battle.html carries the module verbatim, and every body painter goes through it',()=>{
 assert.ok(battle.includes('/* IDLE_SWAY_V1 */\n'+src+'/* IDLE_SWAY_END */'));
 assert.equal((battle.match(/idleSway\.enter\(/g)||[]).length,1);
 assert.ok((battle.match(/idleSway\.paint\(/g)||[]).length>=9);
 assert.ok((battle.match(/idleSway\.elapsed\(/g)||[]).length>=12);
});
test('bé An is the reference: she is never bent and keeps her clock',()=>{
 const L=load(),u=unit('hero_splus_be_an');assert.equal(L.S.enter(L.ctx,u,1000),false);assert.equal(L.S.elapsed(u,1234,2833),1234);
});
test('soles stay planted, bands meet without gap or overlap, the head travels as far as bé An\'s',()=>{
 const L=load(),u=unit('hero_new');let minX=1e9,maxX=-1e9;
 for(let t=0;t<P;t+=40){
  assert.ok(paint(L,u,t));
  const bands=L.draws.slice().sort((a,b)=>b.dy-a.dy);
  for(let i=1;i<bands.length;i++){assert.ok(Math.abs(bands[i].dy+bands[i].dh-bands[i-1].dy)<1e-6,'bands meet');assert.ok(Number.isInteger(bands[i-1].dy),'seam on a whole pixel');}
  const shift=(b,y)=>b.m.c*y+b.m.e;
  for(let i=1;i<bands.length;i++)assert.ok(Math.abs(shift(bands[i],bands[i-1].dy)-shift(bands[i-1],bands[i-1].dy))<1e-6,'no sideways step at a seam');
  const foot=bands.find(b=>b.dy<=500&&b.dy+b.dh>=500);assert.ok(Math.abs(shift(foot,500))<1e-6,'soles do not slide');assert.ok(bands.some(b=>b.dy===500),'ground line stays at the soles');
  const head=bands.find(b=>b.dy<=330&&b.dy+b.dh>=330);const x=shift(head,330);minX=Math.min(minX,x);maxX=Math.max(maxX,x);
 }
 const swing=(maxX-minX)/200*100;assert.ok(swing>4.5&&swing<8,'head swing '+swing.toFixed(1)+'% of the body');
});
test('an action takes over: the bend is gone within 90 ms, comes back gently, and the context is left untouched',()=>{
 const L=load(),u=unit('hero_new');for(let t=0;t<200;t+=16)paint(L,u,t);
 assert.equal(L.S.weightOf(u),1);u.state='attack';for(let t=200;t<=312;t+=16)paint(L,u,t);
 assert.equal(L.S.weightOf(u),0);assert.equal(paint(L,u,330),false);
 u.state='idle';paint(L,u,346);paint(L,u,362);assert.ok(L.S.weightOf(u)<.1);for(let t=378;t<900;t+=16)paint(L,u,t);assert.equal(L.S.weightOf(u),1);
 assert.deepEqual(L.matrix(),{a:1,b:0,c:0,d:1,e:0,f:0});assert.equal(L.ctx.imageSmoothingQuality,'high');
});
test('away from its slot, dead or in its own action a hero is not bent; outside drawUnit nothing is',()=>{
 for(const extra of [{x:180},{hp:0},{_tichDaoAction:{}},{state:'hurt'},{state:'run'}]){const L=load();assert.equal(paint(L,unit('hero_new',extra),0),false);}
 const L=load();assert.equal(L.S.paint(L.ctx,img,0,0,1,1,0,0,1,1),false);
});
test('one own-idle loop per bé An loop, never slower than 5 of 6 or faster than 1.6 times, heroes out of step, jumps absorbed',()=>{
 for(const ms of [2292,2833,3375,4032,4500,5760,6000]){const L=load(),u=unit('hero_new');const a=L.S.elapsed(u,0,ms);let b;for(let t=50;t<=1000;t+=50)b=L.S.elapsed(u,t,ms);const rate=(b-a)/1000;assert.ok(rate>.8&&rate<1.62,ms+' '+rate);}
 const L=load(),seen=new Set();for(const team of ['player','enemy'])for(let slot=0;slot<6;slot++)seen.add(Math.round(L.S.elapsed(unit('hero_new',{team,slot}),0,P)/P*50));
 assert.ok(seen.size>=11,'starting points differ');
 const u=unit('hero_new'),x=L.S.elapsed(u,100,P),y=L.S.elapsed(u,90000,P);assert.ok(y-x<=101);
});
test('?idleSway=0 and reduced motion leave the old idle alone; tuned strengths stay within bé An\'s range',()=>{
 for(const o of [{search:'?idleSway=0'},{reduced:true}]){const L=load(o),u=unit('hero_new');assert.equal(L.S.enter(L.ctx,u,0),false);assert.equal(L.S.elapsed(u,777,3000),777);}
 const T=load().S.TUNE;assert.ok(Object.keys(T).length>=69);for(const [k,v] of Object.entries(T))assert.ok(v[0]>=.35&&v[0]<=1&&v[1]>=0&&v[1]<1,k);
 assert.equal(T.hero_splus_be_an,undefined);
});
