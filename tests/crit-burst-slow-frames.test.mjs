import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Owner 16/12/2026: "bạo kích nó ko nảy damage giống demo". The demo ran at a perfect 60 fps;
// a phone in a big ultimate paints a handful of frames a second. These tests play the real
// hit-feedback owner and damage painter through the battle's own update order (newest first)
// at slow frame rates and check that every crit line is still drawn through its pop and that
// the lines of one burst land on different frames.
const feedback=readFileSync('src/runtime/battle-hit-feedback.js','utf8');
const painter=readFileSync('src/runtime/damage-floater-renderer.js','utf8');
function battle(){
  let now=1000;
  const c=vm.createContext({performance:{now:()=>now},floaters:[],getUnit:id=>c.unit?.id===id?c.unit:null,
    battleCharacterBody:u=>({centerX:u.x,topY:u.y-140,footY:u.y,height:140}),Core:{clamp:(n,a,b)=>Math.max(a,Math.min(b,n))}});
  vm.runInContext(feedback,c);vm.runInContext(painter,c);
  c.unit={id:'victim',x:300,y:400,hp:100};
  const ctx={font:'',lineWidth:1,shadowBlur:0,_scale:1,measureText(text){return{width:String(text).length*Number(this.font.match(/(\d+)px/)?.[1]||18)*.6};},translate(){},rotate(){},scale(x){this._scale=x;},getTransform(){return{a:this._scale};},strokeText(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},createLinearGradient(){return{addColorStop(){}};}};
  const drawn=[];
  // One painted frame, as render() does it: update newest first, then draw.
  const frame=ms=>{
    now+=ms;
    for(let i=c.floaters.length-1;i>=0;i--){c.updateBattleHitFloater(c.floaters[i],Math.min(.05,ms/1000));if(c.floaters[i].life<=0)c.floaters.splice(i,1);}
    const shown=[];
    for(const f of c.floaters){if(!f.isCrit||f.held)continue;ctx._scale=1;c.drawCompactDamageFloater(ctx,f,(now-f.createdAt)/1000,()=>({x:f.x}));shown.push({f,age:f.anim});}
    drawn.push(shown);return shown;
  };
  return {c,frame,drawn};
}
for(const fps of [5,10,30,60]){
  test(`at ${fps} fps every crit line pops on screen and a burst's lines land on different frames`,()=>{
    const {c,frame,drawn}=battle();
    c.addBattleHitFloater(c.unit,'BẠO KÍCH −12345','red');
    const lines=c.floaters.filter(f=>f.isCrit);
    assert.equal(lines.length,5,'a 5-digit crit bursts into 5 lines');
    for(let i=0;i<Math.ceil(fps*2);i++)frame(1000/fps);
    const firstFrame=lines.map(f=>drawn.findIndex(list=>list.some(s=>s.f===f)));
    assert.ok(firstFrame.every(i=>i>=0),'every line is drawn');
    for(let i=1;i<firstFrame.length;i++)assert.ok(firstFrame[i]>firstFrame[i-1],`line ${i+1} lands after line ${i}: ${firstFrame}`);
    for(const f of lines){
      const ages=drawn.flat().filter(s=>s.f===f).map(s=>s.age);
      assert.equal(ages[0],0,'drawn first at the start of its pop');
      assert.ok(ages.filter(a=>a<.16).length>=Math.min(4,Math.ceil(.16*fps)),`pop drawn over several frames, got ${ages.slice(0,6)}`);
    }
    // The whole burst is up within a reasonable time even on a slow phone. Lines are 90 ms apart
    // since the owner picked the slower shrink (27/12/2026), so five lines need about 0.4 s.
    assert.ok(firstFrame.at(-1)<=Math.max(5,Math.ceil(.42*fps)),`last line at frame ${firstFrame.at(-1)}`);
  });
}
test('the hit-stop holds the battle, not the numbers: a crit still pops during the freeze',()=>{
  const {c,frame}=battle();
  c.addBattleHitFloater(c.unit,'BẠO KÍCH −20','red');
  const line=c.floaters.find(f=>f.isCrit);
  // render() passes delta 0 while the hit-stop holds the render clock
  frame(0);
  const before=line.anim;
  for(let i=0;i<3;i++)frame(25);
  assert.ok(line.anim>before,'the number keeps animating');
});
