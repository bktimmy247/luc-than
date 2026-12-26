import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import{readFileSync}from'node:fs';
function painter(){return{font:'',lineWidth:1,shadowBlur:0,_scale:1,measureText(text){return{width:String(text).length*Number(this.font.match(/([\d.]+)px/)?.[1]||18)*.6};},translate(){},rotate(){},scale(x,y=x){(this._scales||(this._scales=[])).push([x,y]);this._scale=this._scales[0][0];},getTransform(){return{a:this._scale};},strokeText(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},createLinearGradient(){return{addColorStop(){}};}};}
const runtime=readFileSync('src/runtime/damage-floater-renderer.js','utf8');const c=vm.createContext({});vm.runInContext(runtime,c);
function drawn(text,isCrit,age,extra={}){const ctx=painter(),calls=[],fills=[];ctx.fillText=(t,x,y)=>{calls.push({text:t,font:ctx.font,y,fill:ctx.fillStyle});};const cx=vm.createContext({...extra});vm.runInContext(runtime,cx);cx.drawCompactDamageFloater(ctx,{text,isCrit,x:250,y:80},age,()=>({x:250}));return{ctx,calls};}
test('settled crit draws the BẠO KÍCH label, then its exact number, no smaller than an ordinary hit and stretched wide, in a thick near-black outline',()=>{const{ctx,calls}=drawn('BẠO KÍCH −12345',true,.5);assert.deepEqual(calls.map(c=>c.text),['BẠO KÍCH','−12345']);assert.match(calls[0].font,/ 8px "HV Damage Label"/);assert.match(calls[1].font,/ 18px/);assert.deepEqual(ctx._scales.at(-1),[1.4,1]);assert.ok(ctx.lineWidth>=4);assert.equal(ctx.strokeStyle,'#1d0509');assert.equal(ctx.shadowBlur,2);assert.ok(Math.abs(ctx.getTransform().a-1)<1e-9);});
test('a crit is never painted white, not even as it lands',()=>{assert.ok(!/#fff(?:fff)?['"]/i.test(runtime));});
test('crit is at its largest on its first frame, then shrinks evenly to rest',()=>{const at=(age,chain=1)=>drawnChain(chain,age);assert.ok(at(0)>=2.2&&at(0)<2.4);assert.ok(at(0,4)>at(0)&&at(0,4)<2.6);let prev=Infinity;for(let a=0;a<=.4;a+=.005){const p=at(a);assert.ok(p<=prev+1e-9&&p>=1-1e-9);prev=p;}assert.ok(Math.abs((at(0)-at(.03))-(at(.03)-at(.06)))<1e-9,'a straight shrink, not one that eases out');assert.ok(Math.abs(at(.2)-1)<1e-9);});
function drawnChain(chain,age){const ctx=painter();const cx=vm.createContext({});vm.runInContext(runtime,cx);cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −279',isCrit:true,chain,x:250,y:80},age,()=>({x:250}));return ctx.getTransform().a;}
test('numbers are never padded with a leading zero',()=>{assert.deepEqual(drawn('−84',false,.5).calls.map(x=>x.text),['−84']);assert.deepEqual(drawn('BẠO KÍCH −1084',true,.5).calls.map(x=>x.text),['BẠO KÍCH','−1084']);});
test('last digit ticks up and lands on the true digit; the number length never changes',()=>{const seen=[];for(let a=0;a<.12;a+=.01){const c=drawn('−184',false,a).calls;assert.deepEqual(c.map(x=>x.text).slice(0,1),['−18']);seen.push(c[1].text);}assert.equal(seen.at(-1),'4');assert.ok(new Set(seen).size>=3);assert.deepEqual(drawn('−184',false,.13).calls.map(x=>x.text),['−184']);assert.deepEqual(drawn('BẠO KÍCH −184',true,0).calls.map(x=>x.text),['BẠO KÍCH','−184'],'a crit shows its true number from the first frame');});
test('reduced motion: no slam and no tick for crits',()=>{const{ctx,calls}=drawn('BẠO KÍCH −279',true,0,{REDUCED_MOTION:true});assert.deepEqual(calls.map(c=>c.text),['BẠO KÍCH','−279']);assert.ok(ctx.getTransform().a<1.2);});
test('regular damage retains its number with compact bounded pop',()=>{const ctx=painter();let width=0;c.drawCompactDamageFloater(ctx,{text:'−184',isCrit:false,x:250,y:80},.09,(w,p)=>{width=w;assert.equal(p,10);return{x:250};});assert.match(ctx.font,/18px/);assert.ok(Math.abs(ctx.getTransform().a-1.18)<1e-6);assert.ok(width>0&&width<100);});
test('generated painter uses compact renderer and smaller non-damage text',()=>{const html=readFileSync('dist/battle.html','utf8');assert.ok(html.includes(runtime));assert.match(html,/drawCompactDamageFloater\(context,floater,age,visibleFloaterBounds\)/);assert.match(html,/const baseSize=floater.large\?16:13/);});

test('every crit of a chain rests at the same size; ordinary rows bounce when a newer hit lands, crits at rest do not stir',()=>{const size=chain=>{const ctx=painter(),fonts=[];ctx.fillText=()=>fonts.push(ctx.font);const cx=vm.createContext({});vm.runInContext(runtime,cx);cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −279',isCrit:true,chain,x:250,y:80,createdAt:0},.5,()=>({x:250}));return Number(fonts.at(-1).match(/ ([\d.]+)px/)[1]);};assert.equal(size(1),18);assert.equal(size(4),18);
 const pop=(bumpAt,age,isCrit=false)=>{const ctx=painter();const cx=vm.createContext({});vm.runInContext(runtime,cx);cx.drawCompactDamageFloater(ctx,{text:'−184',isCrit,x:250,y:80,createdAt:1000,bumpAt},age,()=>({x:250}));return ctx.getTransform().a;};assert.ok(pop(1400,.47)>1.05);assert.equal(pop(1400,.47,true),1);assert.ok(Math.abs(pop(1400,.6)-1)<1e-9);assert.ok(Math.abs(pop(undefined,.47)-1)<1e-9);});
test('digits and label use the bundled damage fonts, loaded once, with Arial as fallback',()=>{const added=[];const cx=vm.createContext({document:{fonts:{add:f=>added.push(f)}},FontFace:class{constructor(family,src,desc){Object.assign(this,{family,src,desc});}load(){return Promise.resolve(this);}}});vm.runInContext(runtime,cx);const ctx=painter(),fonts=[];ctx.fillText=()=>fonts.push(ctx.font);for(let i=0;i<3;i++)cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −279',isCrit:true,x:250,y:80},.5,()=>({x:250}));assert.deepEqual(added.map(f=>f.family),['HV Damage Digits','HV Damage Label']);assert.match(added[0].src,/assets\/fonts\/lilita-one-damage-digits\.woff2/);assert.match(added[1].src,/assets\/fonts\/paytone-one-bao-kich\.woff2/);assert.match(fonts[0],/"HV Damage Label","Arial"/);assert.match(fonts[1],/"HV Damage Digits","Arial"/);for(const f of ['lilita-one-damage-digits','paytone-one-bao-kich'])assert.ok(readFileSync('assets/fonts/'+f+'.woff2').length<8192);});
test('a line held to pop after the one before it is not drawn yet; an older chained crit drops its label',()=>{
  const ctx=painter(),calls=[];ctx.fillText=t=>calls.push(t);
  const cx=vm.createContext({performance:{now:()=>1000}});vm.runInContext(runtime,cx);
  cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −9',isCrit:true,x:250,y:80,createdAt:1040},0,()=>({x:250}));
  assert.deepEqual(calls,[]);
  cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −9',isCrit:true,x:250,y:80,createdAt:900,labelHidden:true},.5,()=>({x:250}));
  assert.deepEqual(calls,['−9']);
});
test('a pushed line draws where it glides from, not where it lands',()=>{
  const ctx=painter(),moves=[];ctx.translate=(x,y)=>moves.push(y);
  c.drawCompactDamageFloater(ctx,{text:'−5',x:250,y:80,pushY:12},.5,()=>({x:250}));
  assert.equal(moves[0]+moves[1],92);
});
test('only crit digits are stretched wide; ordinary damage keeps its shape',()=>{const crit=drawn('BẠO KÍCH −2345',true,.5).ctx,plain=drawn('−2345',false,.5).ctx;assert.deepEqual(crit._scales.at(-1),[1.4,1]);assert.ok(plain._scales.every(([x,y])=>x===y));});
test('a big crit landing near the top of the screen is held inside it, and moves back as it shrinks',()=>{
  const at=(age,viewTop)=>{const ctx=painter(),ys=[];ctx.translate=(x,y)=>ys.push(y);const cx=vm.createContext({});vm.runInContext(runtime,cx);
    cx.drawCompactDamageFloater(ctx,{text:'BẠO KÍCH −279',isCrit:true,x:250,y:30,viewTop},age,()=>({x:250}));return ys.slice(0,-1).reduce((a,b)=>a+b,0);};
  assert.equal(at(0,-Infinity),30);
  assert.ok(at(0,20)-18*.55*2.3>=20-1e-6);
  assert.equal(at(.5,20),30);
});
