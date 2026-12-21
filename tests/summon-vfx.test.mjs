// Summon screen VFX remake (owner 21/12/2026: "phan trieu hoi vfx chua dep can lam lai").
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const FX=read('src/ui/summon-fx.js');
const CODE=FX.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');

test('the folded fragments carry the VFX source verbatim, ahead of the altar and the reveal',()=>{
 const body=read('src/ui/folded/summon-reveal-v1-body.html');
 const at=s=>body.indexOf(read(s).trim());
 assert.ok(at('src/ui/summon-fx.js')>0);
 assert.ok(at('src/ui/summon-fx.js')<at('src/ui/summon-altar.js'));
 assert.ok(at('src/ui/summon-altar.js')<at('src/ui/summon-reveal.js'));
 assert.equal(execFileSync('python3',['scripts/ui/fold-summon-reveal.py','--check'],{encoding:'utf8'}).trim(),'IN SYNC');
});

test('the atlas is a content-hashed file and every cell the runtime names lies inside it',()=>{
 const atlas=JSON.parse(FX.match(/const ATLAS = (\{.*?\}\});/)[1]);
 assert.match(atlas.src,/^assets\/ui\/summon\/summon-fx-[0-9a-f]{8}\.webp$/);
 assert.ok(existsSync(atlas.src));
 const bytes=readFileSync(atlas.src);
 assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,8),atlas.src.match(/([0-9a-f]{8})\.webp$/)[1]);
 assert.ok(bytes.length<450*1024,'atlas stays small for phones');
 const w=bytes.readUInt32LE(0x18)&0xffffff, h=(bytes.readUIntLE(0x1b,3)&0xffffff); // VP8X canvas size - 1
 for(const [name,[x,y,cw,ch]] of Object.entries(atlas.cells)){assert.ok(x>=0&&y>=0&&x+cw<=w+1&&y+ch<=h+1,name);}
 for(const m of FX.matchAll(/(?:tint|raw)\('([a-zA-Z]+\d?)'/g))assert.ok(atlas.cells[m[1]],m[1]);
});

test('no white flash, no bare canvas geometry, no per-frame filters or pixel reads, and no gacha logic',()=>{
 const altar=read('src/ui/summon-altar.js'),css=read('src/ui/summon-altar.css');
 assert.doesNotMatch(altar+css,/hva-flash|background:#fff\b/);
 assert.doesNotMatch(CODE,/\.arc\(|\.ellipse\(|createRadialGradient|createLinearGradient|\.filter\s*=|shadowBlur|getImageData|putImageData/);
 assert.doesNotMatch(CODE,/prepareSummonPull|GACHA|pity|gems|\bP\.|commitSummon|localStorage/);
 // the bright colour of each palette stays below white (max channel <= 0.9)
 for(const m of FX.matchAll(/\bl: \[(\d+), (\d+), (\d+)\]/g))assert.ok(Math.max(+m[1],+m[2],+m[3])<=232,m[0]);
 // the transition wash is the tier colour, never white
 assert.doesNotMatch(FX,/rgba\(255,\s*255,\s*255/);
});

function harness(){
 let now=0;const raf=[];const log={draws:0,maxFrame:0,frame:0,alphaBad:0,nonFinite:0,saves:0,restores:0,comps:new Set()};
 const ctx=()=>{const c={globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'',
  setTransform(...a){if(a.some(v=>!Number.isFinite(v)))log.nonFinite++;},clearRect(){},fillRect(){},beginPath(){},rect(){},clip(){},
  save(){log.saves++;},restore(){log.restores++;},
  drawImage(...a){log.draws++;log.frame++;log.comps.add(c.globalCompositeOperation);if(!(c.globalAlpha>0&&c.globalAlpha<=1))log.alphaBad++;if(a.slice(1).some(v=>!Number.isFinite(v)))log.nonFinite++;}};return c;};
 const mk=()=>({width:0,height:0,clientWidth:390,clientHeight:699,isConnected:true,className:'',style:{},getContext:ctx,remove(){this.isConnected=false;},after(){},classList:{add(){},remove(){},contains:()=>true}});
 const fxCanvas=mk();
 const panel={classList:{add(){},remove(){}},offsetWidth:1,querySelector:s=>s==='.hva-fx'?fxCanvas:null};
 const root={hidden:false,classList:{contains:()=>true},querySelector:()=>fxCanvas};
 const env={performance:{now:()=>now},requestAnimationFrame:f=>(raf.push(f),raf.length),cancelAnimationFrame(){},
  setTimeout:(f,ms)=>{raf.push(()=>{});return 1;},clearTimeout(){},matchMedia:()=>({matches:false}),navigator:{},Math,Promise,
  window:{devicePixelRatio:2},
  document:{hidden:false,addEventListener(){},createElement:t=>t==='div'?{className:'',style:{},animate:()=>({}),remove(){}}:mk(),body:{append(){}},
   getElementById:id=>id==='hvSummonRoot'?root:null,querySelector:()=>fxCanvas},
  Image:class{set src(v){this._s=v;queueMicrotask(()=>this.onload&&this.onload());}}};
 env.window.HV_SUMMON_FX=null;vm.createContext(env);vm.runInContext(FX,env);
 const pump=async ms=>{for(let t=0;t<ms;t+=16){now+=16;const q=raf.splice(0);log.maxFrame=Math.max(log.maxFrame,log.frame);log.frame=0;for(const f of q)f(now);await null;}};
 return {env,log,pump,panel,fxCanvas};
}

for(const tier of ['w','p','g'])test(`a ${tier} pull plays four beats on the altar, finite and balanced, then hands over`,async()=>{
 const {env,log,pump,panel}=harness();
 let done=false;env.window.HV_SUMMON_FX.charge(tier,panel).then(()=>{done=true;});
 await pump(1000);assert.equal(done,false,'still gathering');
 await pump(3000);assert.equal(done,true,'resolves when the beats end');
 assert.ok(log.draws>200);assert.equal(log.nonFinite,0);assert.equal(log.alphaBad,0);
 assert.equal(log.saves,log.restores,'save/restore balanced');
 assert.ok(log.maxFrame<=170,'draw calls per frame '+log.maxFrame);console.log('max draws per frame',tier,log.maxFrame);
 assert.ok([...log.comps].every(c=>['lighter','screen','source-over'].includes(c)));
});

test('the reveal stage and the SSR showcase draw from the same atlas and stop when their screen goes',async()=>{
 const {env,log,pump}=harness();
 const stage={append(){},getBoundingClientRect:()=>({left:0,top:0,width:390,height:699})};
 await pump(32);
 const fx=env.window.HV_SUMMON_FX.stageFx(stage);
 const el={getBoundingClientRect:()=>({left:150,top:300,right:230,bottom:445,width:80,height:145})};
 await pump(32);
 fx.beam(el,'g');fx.land(el,'g');fx.land(el,'p');fx.flip(el,'p');
 await pump(2000);assert.ok(log.draws>50);assert.equal(log.nonFinite,0);assert.equal(log.alphaBad,0);
 const pf={querySelector:()=>null,prepend(){}};
 const stop=env.window.HV_SUMMON_FX.showcase(pf);
 await pump(500);const n=log.draws;stop();await pump(200);assert.equal(log.draws,n,'stops drawing once the SSR screen closes');
});
