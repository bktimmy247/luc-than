import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const script = html => html.replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, '');
const sources = {
  modular: read('src/ui/audio-sfx-runtime.js'),
  folded: script(read('src/ui/folded/mobile-render-sfx-head.html')),
};
const nextTick = () => new Promise(resolve => setImmediate(resolve));

function fixture(source, { player, saved, parent, decoder } = {}) {
  let now = 100, savedReads = 0;
  const started = [], compress = [], destination = {};
  const node = extra => ({ ...extra, connect(to) { this.output = to; }, disconnect() {} });
  const c = {
    destination, state: 'running', currentTime: 1,
    decodeAudioData: decoder || (async () => ({ duration: 0.5 })),
    createGain: () => node({ gain: { value: 1 } }),
    createBufferSource: () => node({ start() { started.push(this); }, stop() {} }),
    createDynamicsCompressor: () => {
      const n = node({ threshold:{}, knee:{}, ratio:{}, attack:{}, release:{} });
      compress.push(n);
      return n;
    },
  };
  const window = {
    HonVietAudio: { context: () => c },
    localStorage: { getItem(key) {
      assert.equal(key, 'an_ba_dao_save_v1');
      savedReads++;
      return saved == null ? null : JSON.stringify(saved);
    } },
    addEventListener() {},
  };
  window.parent = parent || window;
  const sandbox = { window, URL, performance: { now: () => now }, console,
    document: { baseURI:'https://game.test/', documentElement: { dataset: {} }, addEventListener() {} },
    fetch: async () => ({ ok:true, arrayBuffer: async () => new ArrayBuffer(1) }) };
  if (player !== undefined) sandbox.P = player;
  vm.runInNewContext(source, sandbox);
  return { window, started, compress, destination, bus:window.HonVietSfx,
    levels:window.HonVietAudioLevels, tick(ms) { now += ms; }, reads:()=>savedReads };
}

for (const [name, source] of Object.entries(sources)) {
  test(`${name} audio: both UI and combat route through live SFX master without changing original cue levels`, async () => {
    const player = { profile: { vol: { sfx: 0.5 } } };
    const f = fixture(source, { player });
    assert.equal(f.levels.get('bgm'), 0.34);
    assert.equal(await f.bus.play('ui'), true);
    assert.equal(await f.bus.play('basic'), true);
    const ui = f.started[0].output, combat = f.started[1].output;
    const master = ui.output;
    assert.equal(ui.gain.value, 0.3);
    assert.equal(combat.gain.value, 0.38);
    assert.equal(combat.output, f.compress[0]);
    assert.equal(f.compress[0].output, master);
    assert.equal(master.output, f.destination);
    assert.equal(master.gain.value, 0.5);
    player.profile.vol.sfx = 0;
    f.bus.setVolume(0);
    assert.equal(master.gain.value, 0, 'already playing UI and combat fall to zero immediately');
    f.tick(100);
    for (const cue of ['ui', 'select', 'basic', 'ultimate', 'victory', 'defeat']) assert.equal(await f.bus.play(cue), false, cue);
    assert.equal(f.started.length, 2);

    player.profile.vol.sfx = 0.75;
    f.bus.setVolume(0.75);
    assert.equal(await f.bus.play('ui'), true);
    assert.equal(f.started[2].output.output, master);
    assert.equal(master.gain.value, 0.75);
  });

  test(`${name} audio: loading a cue is not allowed to restart sound after the profile is muted`, async () => {
    let decode;
    const player = { profile: { vol: { sfx: 1 } } };
    const f = fixture(source, { player, decoder: () => new Promise(resolve => { decode = resolve; }) });
    const request = f.bus.play('basic');
    await nextTick();
    assert.equal(typeof decode, 'function');
    player.profile.vol.sfx = 0;
    f.bus.setVolume(0);
    decode({ duration: 0.5 });
    assert.equal(await request, false);
    assert.equal(f.started.length, 0);
  });
}

test('embedded battle sends audio through the host mute; direct battle reads saved levels once', async () => {
  const host=fixture(sources.folded,{ player:{ profile:{ vol:{ bgm:0, sfx:0 } } } });
  const child=fixture(sources.folded,{ parent:host.window });
  assert.equal(await child.bus.play('basic'),false);
  assert.equal(host.started.length,0);
  assert.equal(child.started.length,0);
  const direct=fixture(sources.folded,{ saved:{ profile:{ vol:{ bgm:0.65,sfx:0 } } } });
  assert.equal(direct.levels.get('bgm'),0.65);
  assert.equal(await direct.bus.play('basic'),false);
  assert.equal(await direct.bus.play('ui'),false);
  assert.equal(direct.reads(),1);
});

const hostHtml = read('index.html');
function resultFixture(level,{fallback=false}={}) {
  const plays=[], fades=[], media=[], pauses=[];
  class Audio {
    constructor(){ media.push(this); }
    async play(){plays.push({source:this.src,volume:this.volume,route:'media'});}
    pause(){pauses.push(this);}
  }
  const sandbox = {
    Audio, bgmPlayer:{pause(){}}, showScreen(){},
    window: { addEventListener(){}, HonVietAudioLevels:{ get:()=>level },
      HonVietAudio:{
        stopMusic:o=>fades.push(o),
        async playMusic(source, options) { plays.push({source,...options,route:'web'}); return !fallback; },
        async unlock(){ return true; },
      }
    },
  };
  const code=hostHtml.match(/<script id="honviet-result-audio-v1">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(code, 'the shipped result owner must be present');
  return { ...sandbox, ...vm.runInNewContext(code + '\n({showScreen})',sandbox), api:sandbox.window.__HV_RESULT_AUDIO, plays, fades, media, pauses };
}

test('shipped result owner never starts victory or defeat music over a zero music slider',async()=>{
  for (const kind of ['victory','defeat']) {
    const f=resultFixture(0,{fallback:true});
    await f.api.play(kind);
    assert.equal(f.plays.length,0);
    assert.equal(f.fades[0].fadeMs,120,'normal battle exit fade');
    f.showScreen('campaign');
    assert.equal(f.api.current(),'');
  }
});
test('shipped result owner scales Web Audio and the media fallback by the same music slider',async()=>{
  const a=resultFixture(.5);
  assert.equal(await a.api.play('victory'),true);
  assert.equal(a.plays[0].volume,.45);
  assert.equal(a.plays[0].category,'result');
  assert.equal(a.plays[0].loop,false);
  const b=resultFixture(.2,{fallback:true});
  assert.equal(await b.api.play('defeat'),true);
  assert.ok(Math.abs(b.plays[0].volume-.18)<1e-10);
  assert.equal(b.plays[1].volume,b.plays[0].volume);
  assert.equal(b.plays[1].route,'media');
});

test('shipped host BGM reads profile volume before entering a route, including zero on reload',async()=>{
  const at=hostHtml.indexOf('function playBgm(track)');
  const end=hostHtml.indexOf('function desiredBgm',at);
  assert.ok(at>=0&&end>at);
  const plays=[];
  let saved=0;
  const player={volume:.34,pause(){},async play(){plays.push({src:this.src,volume:this.volume});}};
  const sandbox={bgmPlayer:player,bgmTrack:'',bgmUnlocked:false,bgmRequest:0,bgmFallbackVolume:null,bgmFallbackBase:.34,
    BGM_TRACKS:{maincity:'hub.mp3',combat:'combat.mp3'},BGM_FALLBACKS:{maincity:'backup.mp3'},
    window:{HonVietAudioLevels:{get:()=>saved}}};
  const route=vm.runInNewContext(hostHtml.slice(at,end)+'\nplayBgm',sandbox);
  assert.equal(await route('maincity'),true);
  assert.equal(plays[0].volume,0,'muted saved profile is honored on first page entry');
  saved=.6;
  assert.equal(await route('combat'),true);
  assert.equal(await route('combat'),true);
  assert.equal(await route('maincity'),true);
  assert.deepEqual(plays.map(x=>x.volume),[0,.15,.15,.6]);
});
