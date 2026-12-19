import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
function extract(path,id){
  const code=read(path).match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))?.[1];
  assert.ok(code, id+' in '+path);
  return code.trim();
}
const managers=['index.html','battle.html','scripts/ios-audio-unlock-patch.mjs']
  .map(p=>extract(p,'honviet-ios-audio-unlock').split('\n})();',1)[0]+'\n})();');
const bridge=extract('battle.html','luc-anh-ultimate-voice-guaranteed');

function runtime(code,{parent,installBridge=false,failedDecode=false}={}){
  const clips=[],decoded=[];
  class Media extends EventTarget {
    constructor(url){super();this.src=url;this.volume=1;this.muted=false;this.currentTime=0;this.paused=true;this.style={};this.playCalls=[];clips.push(this);}
    setAttribute(){} load(){this.loaded=true;}
    pause(){this.paused=true;}
    play(){
      this.playCalls.push({muted:this.muted,volume:this.volume});
      if(this.plan){const plan=this.plan;this.plan=null;return plan();}
      this.paused=false;return Promise.resolve();
    }
  }
  class Context {
    state='running'; currentTime=1; destination={};
    createBuffer(){return {duration:0};}
    async decodeAudioData(){if(failedDecode)throw Error('unsupported codec');return {duration:3};}
    createBufferSource(){
      const n={connect(){},disconnect(){},start(){if(this.buffer?.duration>0)decoded.push(this);},stop(){this.stopped=true;}};
      return n;
    }
    createGain(){return {gain:{},connect(){},disconnect(){}};}
  }
  const document={documentElement:{dataset:{}},body:{appendChild(){}},addEventListener(){}};
  const window={document,AudioContext:Context,addEventListener(){},HonVietAudioLevels:{get:()=>1}};
  window.parent=parent||window;
  const c=vm.createContext({window,document,navigator:{},Audio:Media,Promise,console,setTimeout,clearTimeout,
    fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})});
  vm.runInContext(code,c);
  if(installBridge)vm.runInContext(bridge,c);
  return {window,clips,decoded,bus:window.HonVietAudio,active:()=>Number(document.documentElement.dataset.voiceCombatActive||0),
    v2:window.__HV_LUC_ANH_ULTIMATE_AUDIO_V2};
}

test('both production audio owners and the source generator retain the same lifecycle',()=>{
  assert.equal(managers[0],managers[1]);assert.equal(managers[0],managers[2]);
  assert.equal(bridge,extract('scripts/runtime-qa-polish-v2.mjs','luc-anh-ultimate-voice-guaranteed'));
});

test('standalone Lục Ảnh primes the supplied element silently, and casts track actual playback through stop and end',async()=>{
  const f=runtime(managers[1],{installBridge:true}),m=f.v2.audio;
  assert.ok(m.loaded);assert.equal(await f.v2.unlock(),true);
  assert.deepEqual(m.playCalls,[{muted:true,volume:0}]);assert.equal(f.active(),0);
  assert.equal(await f.v2.play(),true);assert.deepEqual(m.playCalls[1],{muted:false,volume:1});
  assert.equal(f.active(),1);assert.equal(f.decoded.length,0);
  m.currentTime=1;
  f.bus.stopCombat();
  assert.equal(f.active(),0);assert.equal(m.paused,true);assert.equal(m.currentTime,0);
  assert.equal(await f.v2.play(),false);assert.equal(m.playCalls.length,2);
  f.bus.beginCombat();assert.equal(await f.v2.play(),true);assert.equal(f.active(),1);
  m.dispatchEvent(new Event('ended'));assert.equal(f.active(),0);
});

test('embedded Lục Ảnh media uses host accounting and cannot restart after battle mute/exit during play()',async()=>{
  const host=runtime(managers[0]),inner=runtime(managers[1],{parent:host.window,installBridge:true});
  const m=inner.v2.audio;
  let finish;
  m.plan=()=>new Promise(resolve=>{finish=resolve;});
  const pending=inner.v2.play();assert.equal(typeof finish,'function');
  assert.equal(host.active(),0,'pending media play is not proof of sound');
  host.bus.stopCombat();
  assert.equal(m.paused,true);host.bus.beginCombat();
  finish();
  assert.equal(await pending,false);assert.equal(host.active(),0);assert.equal(host.decoded.length,0);
  assert.equal(await inner.v2.play(),true);
  assert.equal(host.active(),1);assert.equal(inner.active(),0);
  host.bus.stopCombat();assert.equal(host.active(),0);assert.equal(m.paused,true);
});

test('a cast queued behind silent trusted priming cannot resurrect after stop then unmute',async()=>{
  const f=runtime(managers[1],{installBridge:true}),m=f.v2.audio;
  let finish;
  m.plan=()=>new Promise(resolve=>{finish=resolve;});
  const priming=f.v2.unlock(),pending=f.v2.play();
  assert.deepEqual(m.playCalls,[{muted:true,volume:0}]);
  f.bus.stopCombat();f.bus.beginCombat();
  finish();
  assert.equal(await priming,true);assert.equal(await pending,false);
  assert.equal(f.active(),0);assert.equal(m.playCalls.length,1);
});

test('unavailable primed element falls back to a real Web Audio voice, still stopped via combat owner',async()=>{
  const f=runtime(managers[1],{installBridge:true});
  f.v2.audio.plan=()=>Promise.reject(Error('media autoplay blocked'));
  assert.equal(await f.v2.play(),true);
  assert.equal(f.active(),1);assert.equal(f.decoded.length,1);
  const decoded=f.decoded[0];
  f.bus.stopCombat();assert.equal(decoded.stopped,true);assert.equal(f.active(),0);
});

test('media fallback for decode failure is still counted and cancellable',async()=>{
  const f=runtime(managers[0],{failedDecode:true});
  assert.equal(await f.bus.playVoice('/assets/audio/voice-luc-anh-ultimate.mp3',5),true);
  assert.equal(f.active(),1);
  f.bus.stopCombat();assert.equal(f.clips[0].paused,true);assert.equal(f.active(),0);
});

test('an invalidated child cannot fall back through an otherwise-current shared audio owner',async()=>{
  const host=runtime(managers[0]),inner=runtime(managers[1],{parent:host.window,installBridge:true});
  let childActive=true, reject;
  inner.window.HonVietSfx={isBattleActive:()=>childActive};
  inner.v2.audio.plan=()=>new Promise((_,fail)=>{reject=fail;});
  const pending=inner.v2.play();assert.equal(typeof reject,'function');
  childActive=false;
  reject(Error('media failed after frame closed'));
  assert.equal(await pending,false);
  assert.equal(host.active(),0);assert.equal(host.decoded.length,0);assert.equal(host.clips.length,0);
});
