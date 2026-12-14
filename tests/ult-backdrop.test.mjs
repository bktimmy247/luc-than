import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// Ultimate backdrops (owner 14/12/2026, "Làm cả 6 đi"): a scene painted in code behind the heroes for six ultis.
// Data checks on hero.json, then a dry-run of every theme over its whole window against a recording canvas.
const runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const HEROES={'thach-thai-mau':'rockfall','dang-lung-ngu-nu':'lantern-night','bach-nhan-dong-nhan':'eyes',
 'chuc-long-hoa-dong':'firesky','hai-nhan-dong-tu':'abyss','thanh-de-xuan-than':'spring'};
const ult=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8')).battle.actions.ultimate;

test('six ultis declare an owner-sourced backdrop inside their own timeline, dim untouched',()=>{
 for(const [slug,theme] of Object.entries(HEROES)){
  const u=ult(slug),c=u.cinematic,b=c.backdrop;
  assert.ok(b,slug);assert.equal(b.theme,theme,slug);
  assert.match(b.source,/owner 14\/12\/2026/,slug);
  assert.deepEqual(Object.keys(c).slice(Object.keys(c).indexOf('dim'),Object.keys(c).indexOf('dim')+2),['dim','backdrop'],slug);
  assert.equal(b.from,c.dim.from,slug);assert.ok(b.from<b.full&&b.full<=b.to,slug);
  const end=Math.max(u.vfxEnd,u.recovery,...u.hits);
  assert.ok(b.to+b.out<=end,`${slug} backdrop ends inside the ultimate`);
  assert.ok(b.alpha>0&&b.alpha<=1&&b.ground>0&&b.ground<=1,slug);
 }
});

function recorder(){
 const ops=[],bad=[];let depth=0;
 const num=(n,a)=>{for(const x of a)if(typeof x==='number'&&!Number.isFinite(x))bad.push(n);};
 const grad={addColorStop(o,c){if(!(o>=0&&o<=1))bad.push('stop:'+o);if(/NaN|undefined/.test(c))bad.push('color:'+c);}};
 const t={};
 const ctx=new Proxy(t,{
  get(_,k){if(k in t)return t[k];
   if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='save')return()=>{depth++;};if(k==='restore')return()=>{depth--;};
   return(...a)=>{num(k,a);if(k==='fill'||k==='stroke'||k==='fillRect')ops.push(k);};},
  set(_,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);
   if(k==='globalAlpha'&&!(v>=0&&v<=1))bad.push('alpha:'+v);
   if(k==='filter'||k==='shadowBlur')bad.push(k);
   if(typeof v==='string'&&/NaN|undefined/.test(v))bad.push(k+':'+v);t[k]=v;return true;}
 });
 return {ctx,ops,bad,depth:()=>depth};
}
function scope({reduced=false,skipping=false}={}){
 const a=runtime.indexOf('function authoredCinematicLevel('),b=runtime.indexOf('function drawAuthoredCinematic(');
 const c=runtime.indexOf('const AUTHORED_BACKDROP_HORIZON'),d=runtime.indexOf('// ---- full-screen ultimate overlay (opt-in');
 assert.ok(a>0&&b>a&&c>0&&d>c);
 const units={e1:{x:1065,y:340},e2:{x:1235,y:520},e3:{x:1065,y:700}};
 const s=vm.createContext({Math,Number,WORLD:{width:1600,height:870},REDUCED_MOTION:reduced,
  getUnit:id=>units[id],__hvIsSkipping:()=>skipping});
 vm.runInContext(runtime.slice(a,b)+'\n'+runtime.slice(c,d),s);
 return s;
}

test('every theme draws finite, bounded, balanced frames over its whole window',()=>{
 for(const reduced of [false,true]){
  const s=scope({reduced});
  for(const slug of Object.keys(HEROES)){
   const u=ult(slug),b=u.cinematic.backdrop,info={targets:['e1','e2','e3'],spec:u};
   let drawn=0;
   for(let age=b.from-100;age<=b.to+b.out+100;age+=23){
    const r=recorder();s.drawAuthoredBackdrop(r.ctx,info,b,age);
    assert.deepEqual(r.bad,[],`${slug}@${age}`);assert.equal(r.depth(),0,`${slug}@${age} save/restore`);
    assert.ok(r.ops.length<=140,`${slug}@${age} ${r.ops.length} ops`);
    if(age<b.from||age>b.to+b.out)assert.equal(r.ops.length,0,`${slug}@${age} outside window`);
    if(r.ops.length)drawn++;
   }
   assert.ok(drawn>10,slug);
  }
 }
});

test('skipping or an unknown theme draws nothing',()=>{
 const u=ult('thach-thai-mau'),b=u.cinematic.backdrop,mid=(b.full+b.to)/2,info={targets:['e1'],spec:u};
 let r=recorder();scope({skipping:true}).drawAuthoredBackdrop(r.ctx,info,b,mid);assert.equal(r.ops.length,0);
 r=recorder();scope().drawAuthoredBackdrop(r.ctx,info,{...b,theme:'nope'},mid);assert.equal(r.ops.length,0);
 r=recorder();scope().drawAuthoredBackdrop(r.ctx,{targets:[],spec:u},b,mid);assert.ok(r.ops.length>0,'no targets still draws');
});

test('battle.html carries the backdrop runtime and the data',()=>{
 const html=readFileSync('battle.html','utf8');
 assert.ok(html.includes('function drawAuthoredBackdrop('));
 assert.ok(html.includes('if(cin.backdrop)drawAuthoredBackdrop(ctx,info,cin.backdrop,age);'));
 for(const theme of Object.values(HEROES))assert.ok(html.includes(`"theme":"${theme}"`)||html.includes(`"theme": "${theme}"`),theme);
});
