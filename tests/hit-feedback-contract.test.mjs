import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';

const bridge=readFileSync('src/runtime/splus-battle-bridge.js','utf8');
function bridgeContext(){
  const calls=[];
  const c=vm.createContext({addFloater:(...args)=>calls.push(args)});
  vm.runInContext(bridge,c);
  c.target={id:'victim',hp:100,x:300,y:400};
  return {c,calls};
}
test('damage 1 and every critical hit escape an active S+ presentation batch immediately',()=>{
  const {c,calls}=bridgeContext();
  vm.runInContext('splusPresentation=new Map();splusFloater(target,1);splusFloater(target,27,false,true);splusFloater(target,3);',c);
  assert.equal(calls.length,3,'never aggregate or swallow separate hit events');
  assert.equal(calls[0][1],'−1');
  assert.match(calls[1][1],/BẠO KÍCH.*27/);
  assert.equal(calls[2][1],'−3');
});
test('S+ critical metadata reaches the shared damage painter even outside a batch',()=>{
  const {c,calls}=bridgeContext();
  vm.runInContext('splusFloater(target,1,false,true);splusFloater(target,0);',c);
  assert.equal(calls.length,1);assert.match(calls[0][1],/BẠO KÍCH.*1/);
});
test('healing flush detaches its batch before emission (no merge-back then clear loss)',()=>{
  const {c,calls}=bridgeContext();
  vm.runInContext('splusPresentation=new Map();splusFloater(target,4,true);flushSplusPresentation();flushSplusPresentation();',c);
  assert.equal(calls.length,1);assert.equal(calls[0][1],'+4');
});

function feedbackContext(){
  let now=100;
  const c=vm.createContext({performance:{now:()=>now},floaters:[],getUnit:id=>c.unit?.id===id?c.unit:null,battleCharacterBody:u=>({centerX:u.x,topY:u.y-140,footY:u.y,height:140}),Core:{clamp:(n,a,b)=>Math.max(a,Math.min(b,n))}});
  const path='src/runtime/battle-hit-feedback.js';
  if(existsSync(path))vm.runInContext(readFileSync(path,'utf8'),c);
  c.unit={id:'victim',x:300,y:400,hp:100};
  return {c,tick:n=>{now+=n;}};
}
test('rapid hits stay in one ordered column without six-hit lane reuse',()=>{
  const {c,tick}=feedbackContext();
  for(let i=1;i<=12;i++){vm.runInContext(`addBattleHitFloater(unit,'−${i}','yellow')`,c);tick(30);}
  assert.equal(c.floaters.length,3);
  assert.deepEqual(Array.from(c.floaters,f=>f.text),['−10','−11','−12']);
  for(let i=1;i<c.floaters.length;i++){
    assert.equal(c.floaters[i].x-c.floaters[i-1].x,3);
    assert.equal(c.floaters[i].y-c.floaters[i-1].y,14);
  }
  assert.equal(c.floaters.at(-1).y,240,'uses head bounds, not a hard-coded foot offset');
});
test('a floater follows its victim including a lethal hit, and rage loss is not damage',()=>{
  const {c}=feedbackContext();
  vm.runInContext("addBattleHitFloater(unit,'−1','yellow');unit.x+=40;unit.y-=20;unit.hp=0;updateBattleHitFloater(floaters[0],0);addBattleHitFloater(unit,'−12 NỘ','yellow');",c);
  assert.equal(c.floaters[0].x,340);assert.equal(c.floaters[0].y,220);
  assert.equal(c.floaters[0].isDamage,true);assert.equal(c.floaters[1].isDamage,false);
});
test('shared foot shadow uses foot bounds, a light neutral fill and balanced canvas state',()=>{
  const {c}=feedbackContext();const calls=[];
  c.ctx={save(){calls.push('save');},restore(){calls.push('restore');},beginPath(){},ellipse(...a){calls.push(a);},fill(){calls.push(this.fillStyle);}};
  vm.runInContext('drawBattleFootShadow(ctx,unit,100)',c);
  assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');
  assert.deepEqual(calls[1].slice(0,2),[300,402]);
  assert.match(calls[2],/0\.18/);
});
test('authored shadow follows the painted spear pose and disappears during shadow vanish',()=>{
  const {c}=feedbackContext();
  Object.assign(c,{state:{battleId:1},HONG_THUONG_META:{clips:{hit:{durationMs:200}}},hongThuongElapsed:()=>400,hongThuongBodyPos:()=>({x:800,y:420})});
  c.unit._hongThuongAction={battleId:1,action:'ultimate'};
  assert.equal(c.battleFeedbackBody(c.unit).centerX,800);
  assert.equal(c.battleFeedbackBody(c.unit).footY,420);
  delete c.unit._hongThuongAction;
  Object.assign(c,{TICH_DAO_META:{clips:{hit:{durationMs:200}}},tichDaoElapsed:()=>400,tichDaoBodyPos:()=>({x:700,y:450}),tichDaoPhaseAt:()=>({visible:false})});
  c.unit._tichDaoAction={battleId:1,action:'ultimate'};
  assert.equal(c.battleFeedbackBody(c.unit).visible,false);
});
test('counter, reaction and shield-absorbed amounts use numeric style, but rage/status labels do not',()=>{
  // Owner 19/12/2026: a shield hit is designed like normal damage (same staircase and cap), in teal with a shield mark.
  const one=text=>{const {c}=feedbackContext();c.addBattleHitFloater(c.unit,text,'white');return c.floaters[0];};
  assert.deepEqual(['PHẢN 1','⚗ −12','VIỆN KÍCH −3','BIẾN CỐ −4','⛊2','\u{1F6E1} −7','−12 NỘ','HỘ TƯỚNG −15%'].map(t=>one(t).isDamage),
   [true,true,true,true,true,true,false,false]);
  assert.deepEqual(['⛊2','\u{1F6E1} −7','−5'].map(t=>[one(t).isShield,one(t).text]),[[true,'−2'],[true,'−7'],[false,'−5']],'shield lines carry the amount like a damage number');
});

test('a run of shield hits stays inside the damage cap instead of stacking up the screen',()=>{
  const {c}=feedbackContext();
  for(let i=0;i<12;i++)c.addBattleHitFloater(c.unit,'\u{1F6E1} −'+(10+i),'#7de3d0');
  const rows=Array.from(c.floaters).filter(f=>f.unitId===c.unit.id);
  assert.ok(rows.length<=3,`at most 3 lines on screen, got ${rows.length}`);
  assert.ok(rows.every(f=>f.isDamage&&f.isShield));
  assert.equal(rows.at(-1).text,'−21','the newest is at the head');
});

test('spaced hits reflow tightly after travel and mirror inward on the enemy side',()=>{
  const {c,tick}=feedbackContext();c.TEAM_ENEMY='enemy';c.unit.team='enemy';
  c.addBattleHitFloater(c.unit,'−1','yellow');
  c.updateBattleHitFloater(c.floaters[0],.6);
  c.unit.x+=20;c.unit.y-=10;tick(600);
  c.addBattleHitFloater(c.unit,'BẠO KÍCH 27','red');
  assert.equal(c.floaters[0].y,c.floaters[1].y-14);
  assert.equal(c.floaters[0].x,c.floaters[1].x+3);
  const before=c.floaters.map(f=>({x:f.x,y:f.y}));
  c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));
  assert.deepEqual(c.floaters.map(f=>({x:f.x,y:f.y})),before,'reflow must not apply victim movement twice');
  c.floaters.forEach(f=>c.updateBattleHitFloater(f,.1));
  assert.ok(Math.abs(c.floaters[1].y-c.floaters[0].y-14)<1e-9);
  // A crit stands where it landed, and its column stands with it (owner 26/12/2026, after his reference video).
  assert.deepEqual(c.floaters.map(f=>f.y),before.map(f=>f.y));
});

test('generated painter preserves status order but paints earlier damage over later damage',async()=>{
  const {patchCompactDamageFloaters}=await import('../scripts/compact-damage-floaters-v1.mjs');
  const input='    for (const floater of floaters) {\n      if(floater.isDamage){\n        let pop=1;\n      }else{\n        const weight=floater.large?900:800;\nconst baseSize=floater.large?25:18;\ncontext.lineWidth=5;\n        context.strokeStyle="rgba(5,18,16,.85)";\n}}';
  const html=patchCompactDamageFloaters(input,'');
  const loop=html.match(/for \(const floater of (.*?)\) \{/)[1];
  const order=vm.runInNewContext(loop,{floaters:[{id:'heal1'},{id:'old',isDamage:true},{id:'heal2'},{id:'new',isDamage:true}]});
  assert.deepEqual(Array.from(order,f=>f.id),['heal1','heal2','new','old']);
  assert.equal(patchCompactDamageFloaters(html,''),html);
});

test('three-row cap is per victim and leaves healing/status feedback intact',()=>{
  const {c}=feedbackContext();const other={id:'other',x:500,y:400,hp:100};
  for(let i=1;i<=8;i++){c.addBattleHitFloater(c.unit,'−'+i,'yellow');c.addBattleHitFloater(other,'−'+i,'yellow');}
  c.addBattleHitFloater(c.unit,'+27','green');
  assert.equal(c.floaters.filter(f=>f.unitId==='victim'&&f.isDamage).length,3);
  assert.equal(c.floaters.filter(f=>f.unitId==='other'&&f.isDamage).length,3);
  assert.equal(c.floaters.filter(f=>!f.isDamage).length,1);
});

test('rows clear a crit: the row above clears its digits, a crit sits a little higher',()=>{
  const {c,tick}=feedbackContext();
  for(const t of ['−1','BẠO KÍCH 2','−3']){c.addBattleHitFloater(c.unit,t,'yellow');tick(60);c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));}
  assert.deepEqual(Array.from(c.floaters,f=>f.text),['−1','BẠO KÍCH 2','−3']);
  assert.equal(c.floaters[2].y-c.floaters[1].y,18);
  assert.equal(c.floaters[1].y-c.floaters[0].y,14);
});

test('crits within 450ms chain up, a slow crit restarts the chain, and landing bumps the rows above',()=>{
  const {c,tick}=feedbackContext();
  c.addBattleHitFloater(c.unit,'BẠO KÍCH 1','red');tick(70);
  c.addBattleHitFloater(c.unit,'−2','yellow');tick(70);
  c.addBattleHitFloater(c.unit,'BẠO KÍCH 3','red');
  assert.deepEqual(Array.from(c.floaters,f=>f.chain),[1,1,2]);
  assert.equal(c.floaters[0].bumpAt,c.floaters[2].createdAt);
  assert.equal(c.floaters[2].bumpAt,undefined);
  tick(600);c.addBattleHitFloater(c.unit,'BẠO KÍCH 4','red');
  assert.equal(c.floaters.at(-1).chain,1);
});

test('mass crit: every target keeps its own chain of three crit lines',()=>{
  const {c,tick}=feedbackContext();
  const units=[c.unit,{id:'b',x:500,y:400,hp:100},{id:'d',x:700,y:400,hp:100}];
  for(const t of ['BẠO KÍCH 1','BẠO KÍCH 2','BẠO KÍCH 3']){for(const u of units){c.addBattleHitFloater(u,t,'red');tick(30);}}
  for(const u of units)assert.equal(c.floaters.filter(f=>f.unitId===u.id).length,3,u.id);
  tick(30);c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));c.addBattleHitFloater(c.unit,'BẠO KÍCH 4','red');
  assert.equal(c.floaters.filter(f=>f.unitId===c.unit.id).length,3,'a mass crit chain stays at three lines');
  // A lone target's chain keeps four.
  const solo=feedbackContext();
  for(const t of ['BẠO KÍCH 1','BẠO KÍCH 2','BẠO KÍCH 3','BẠO KÍCH 4'])solo.c.addBattleHitFloater(solo.c.unit,t,'red');
  assert.equal(solo.c.floaters.length,4);
});

test('hits that land together pop 50ms apart, and the stack moves up only when each shows',()=>{
  const {c,tick}=feedbackContext();
  for(const t of ['BẠO KÍCH 1','BẠO KÍCH 2','BẠO KÍCH 3','BẠO KÍCH 4'])c.addBattleHitFloater(c.unit,t,'red');
  assert.deepEqual(Array.from(c.floaters,f=>f.createdAt-c.floaters[0].createdAt),[0,50,100,150]);
  // Each held line waits, then shows in turn.
  assert.deepEqual(Array.from(c.floaters,f=>f.held||false),[false,true,true,true]);
  const head=c.floaters[0].y;
  c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));
  assert.equal(c.floaters[0].y,head,'nothing moves before the next line shows');
  tick(100);c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));
  assert.equal(c.floaters[1].held,false);
  assert.ok(c.floaters[0].y<head,'the older line is pushed up');
  assert.equal(c.floaters[0].y+c.floaters[0].pushY,head,'and glides there from where it was');
  assert.equal(c.floaters[0].labelHidden,true,'the newest crit of a chain keeps the label');
  assert.equal(c.floaters[1].labelHidden,undefined);
  c.floaters.forEach(f=>c.updateBattleHitFloater(f,.2));
  assert.ok(Math.abs(c.floaters[0].pushY)<1,'the glide settles quickly');
});

test('reduced motion: the stack still restacks but jumps instead of gliding',()=>{
  const {c,tick}=feedbackContext();c.REDUCED_MOTION=true;
  c.addBattleHitFloater(c.unit,'BẠO KÍCH 1','red');tick(100);c.addBattleHitFloater(c.unit,'BẠO KÍCH 2','red');
  assert.equal(c.floaters[0].pushY,0);
});

test('portrait phone: front-row numbers slide toward the middle, back row and desktop stay put',()=>{
  const {c}=feedbackContext();
  c.battleViewportSize=()=>({width:390,height:844});
  c.TEAM_ENEMY='enemy';
  let compact=true;c.battleUsesCompactFormation=()=>compact;
  const front={id:'f',slot:1,team:'enemy',x:870,y:520,hp:100},back={id:'k',slot:4,team:'enemy',x:960,y:520,hp:100};
  c.getUnit=id=>[front,back].find(u=>u.id===id)||null;
  c.addBattleHitFloater(front,'−10','yellow');c.addBattleHitFloater(back,'−11','yellow');
  assert.equal(c.floaters[0].x,822);assert.equal(c.floaters[0].anchorX,870);
  assert.equal(c.floaters[1].x,960);
  // A crit bursts right over the head, with no side lane (owner 17/12/2026: "nổ ngay trên đầu").
  c.addBattleHitFloater({...front,id:'h'},'BẠO KÍCH 12','red');
  assert.equal(c.floaters.at(-1).x,870);assert.equal(c.floaters.at(-1).y,520-140-12);
  c.updateBattleHitFloater(c.floaters[0],0);assert.equal(c.floaters[0].x,822,'following the victim keeps the lane');
  compact=false;c.addBattleHitFloater({...front,id:'g'},'−5','yellow');
  assert.equal(c.floaters.at(-1).x,870);
});

test('rows pushed to the top of the screen fade there instead of being cut off',()=>{
  const {c,tick}=feedbackContext();
  c.battleViewportSize=()=>({width:1600,height:870});c.battleWorldCropForViewport=()=>({top:0});
  c.unit.y=182;
  for(const t of ['BẠO KÍCH 1','BẠO KÍCH 2','BẠO KÍCH 3']){c.addBattleHitFloater(c.unit,t,'red');tick(60);c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));}
  const [oldest,middle,newest]=c.floaters;
  assert.ok(oldest.y<20&&oldest.life<=.22,'oldest row near the top fades fast');
  assert.ok(middle.y>=14&&middle.life>1,'rows with room keep their life');
  assert.equal(newest.life,1.05);
});

test('a crit bursts into 3 to 5 rising crit lines that add up to exactly the damage dealt',()=>{
  const {c,tick}=feedbackContext();
  c.addBattleHitFloater(c.unit,'BẠO KÍCH −12345','red');
  const parts=Array.from(c.floaters,f=>Number(f.text.match(/\d+$/)[0]));
  assert.equal(parts.length,5,'a five-digit crit keeps all five lines');
  assert.equal(parts.reduce((a,b)=>a+b,0),12345);
  assert.ok(c.floaters.every(f=>f.isCrit&&/^BẠO KÍCH −\d+$/.test(f.text)));
  assert.deepEqual(Array.from(c.floaters,f=>f.createdAt-c.floaters[0].createdAt),[0,50,100,150,200]);
  assert.deepEqual(Array.from(c.battleCritBurstParts(12345,false)),parts,'the same hit always bursts the same way');
  // As many lines as keep each one at 1000 or more (owner 17/12/2026: "đưa lên 4 số"), 3 to 5.
  for(const [n,lines] of [[5000,3],[6000,4],[9300,5]]){
    const split=c.battleCritBurstParts(n,false);
    assert.equal(split.length,lines,String(n));assert.ok(Math.min(...split)>=1000,String(n));
  }
  assert.equal(c.battleCritBurstParts(3725,false).length,3,'a crit too small for 4-digit lines keeps 3');
  assert.deepEqual(Array.from(c.battleCritBurstParts(29,false)),[29],'tiny crits stay one line');
  tick(1000);
});
test('in a mass crit each burst is 3 lines, so stacks stay clear of the row above',()=>{
  const {c,tick}=feedbackContext();
  const units=[c.unit,{id:'b',x:500,y:400,hp:100},{id:'d',x:700,y:400,hp:100}];
  for(const u of units){c.addBattleHitFloater(u,'BẠO KÍCH −3725','red');tick(35);}
  assert.equal(c.floaters.filter(f=>f.unitId==='d').length,3);
  assert.equal(c.floaters.filter(f=>f.unitId==='d').reduce((s,f)=>s+Number(f.text.match(/\d+$/)[0]),0),3725);
});
test('battle.html embeds the current hit-feedback and damage-floater runtimes verbatim',()=>{
  const html=readFileSync('battle.html','utf8');
  for(const path of ['src/runtime/battle-hit-feedback.js','src/runtime/damage-floater-renderer.js'])
    assert.ok(html.includes(readFileSync(path,'utf8').trim()),path);
});

test('each newer crit line covers the bottom third of the line before it',()=>{
  const {c,tick}=feedbackContext();
  for(const t of ['BẠO KÍCH 1','BẠO KÍCH 2','BẠO KÍCH 3','BẠO KÍCH 4']){c.addBattleHitFloater(c.unit,t,'red');tick(60);c.floaters.forEach(f=>c.updateBattleHitFloater(f,0));}
  const rows=c.floaters.filter(f=>f.isCrit);
  assert.equal(rows.length,4);
  for(let i=1;i<rows.length;i++){
    const older=rows[i-1],newer=rows[i];
    const overlap=c.battleCritDigitHeight(older)/2+c.battleCritDigitHeight(newer)/2-(newer.y-older.y);
    assert.ok(Math.abs(overlap-c.battleCritDigitHeight(older)/3)<=1,`line ${i}: overlap ${overlap}`);
  }
});

test('the lines of a crit pile keep a small sideways offset each and never slide sideways as it grows',()=>{
  const {c,tick}=feedbackContext();
  c.addBattleHitFloater(c.unit,'BẠO KÍCH −12345','red');
  const lines=Array.from(c.floaters),seen=new Map();
  for(let i=0;i<30;i++){tick(17);for(let k=c.floaters.length-1;k>=0;k--)c.updateBattleHitFloater(c.floaters[k],.017);
    for(const f of lines)if(!f.held){if(!seen.has(f))seen.set(f,f.x);assert.equal(f.x,seen.get(f));}}
  assert.equal(seen.size,5);
  assert.ok(new Set(seen.values()).size>=3,'the pile is not a tidy column');
  assert.ok([...seen.values()].every(x=>Math.abs(x-300)<=8),'and stays over the head');
});

test('portrait phone: a front-row crit swells away from the back column only while that column takes crits too',()=>{
  const {c}=feedbackContext();c.TEAM_ENEMY='enemy';
  c.battleViewportSize=()=>({width:390,height:844});let compact=true;c.battleUsesCompactFormation=()=>compact;
  const front={id:'f',slot:1,team:'enemy',x:870,y:520,hp:100},back={id:'k',slot:4,team:'enemy',x:960,y:520,hp:100};
  c.getUnit=id=>[front,back].find(u=>u.id===id)||null;
  c.addBattleHitFloater(front,'BẠO KÍCH −20','red');const f=c.floaters[0];
  c.updateBattleHitFloater(f,0);assert.equal(f.lean,0,'alone it lands right over the head');
  c.addBattleHitFloater(back,'BẠO KÍCH −21','red');
  c.updateBattleHitFloater(f,0);assert.equal(f.lean,-1);
  c.updateBattleHitFloater(c.floaters[1],0);assert.equal(c.floaters[1].lean,0);
  compact=false;c.updateBattleHitFloater(f,0);assert.equal(f.lean,0);
});
