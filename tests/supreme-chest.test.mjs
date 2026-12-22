import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
const owner = readFileSync(new URL('../src/ui/bach-bao-ruong-runtime.js', import.meta.url), 'utf8');
const folded = readFileSync(new URL('../src/ui/folded/bach-bao-ruong-v1-body.html', import.meta.url), 'utf8');
const section = owner.slice(owner.indexOf('  function supremePrize('), owner.indexOf("  if (typeof spinBachBaoCore"));
const build = (roll, { pity = 0, fail = false } = {}) => {
  const batch = { supreme: 2, opened: 3, history: [], supPity: pity };
  const state = { bachBao: batch, itemSeq: 0, inventory: [], shards: { an: 7, linh: 9 }, gems: 100, heroes: { linh: { owned:true, stars:2 } } };
  let rolls = 0, saves = 0;
  const vm = {
    P: state,
    DATA: { heroes: { linh: { name:'Tiểu Linh',rarity:'ssr' } } },
    window: { honVietEquipmentAssetFor: () => 'equip.webp' },
    Math: { random: () => { rolls++; return roll; } }, Date,
    st: () => batch, itemName: () => 'Tiêu Dao Giáp', characterAsset: () => 'linh.webp',
    giveHeroShards: (rar, n) => { assert.equal(rar,'ssr'); state.shards.linh += n; return n+' mảnh Tiểu Linh (SSR)'; },
    grantExtremeEquipment: lvl => { state.inventory.push({ uid: ++state.itemSeq, lvl, rar:'ssr',slot:'armor' }); return 'SSR +'+lvl; },
    starCost: () => 40, heroStars: () => 2, toast() {}, refreshResbar() {}, paintDesk() {},
    hvRunCommittedTransaction: ({ commandId, mutate }) => {
      assert.equal(commandId, 'festival.open:supreme:4');
      saves++;
      return fail ? { ok:false, message:'Không thể lưu giao dịch.' } : { ok:true, result:mutate() };
    }
  };
  runInNewContext(section+';globalThis.openSupreme = openSupreme;', vm);
  return { vm,state,counters:() => ({rolls,saves}) };
};

test('Gác Đèn uses same owner block as build, attaches to existing supreme controls only', () => {
  assert.ok(folded.includes(section));
  assert.match(owner, /kind === 'supreme'\) requestSupreme\(\)/);
  assert.match(owner, /else if \(typeof openBachBaoChest === 'function'\) openBachBaoChest\('chest'\)/);
  assert.match(owner, /data-fest-open-supreme.*bbwOpenSupreme/);
});

for (const [roll,expected] of [[.499,80],[.5,12],[.719,12],[.72,20],[.869,20],[.87,15],[.949,15],[.95,60]]) {
  test('unchanged legacy cutpoint '+roll+' awards '+expected+' to committed actual item/hero', () => {
    const {vm,state,counters} = build(roll);
    const result = vm.openSupreme();
    assert.equal(result.ok,true);
    assert.equal(state.bachBao.supreme,1);
    assert.equal(state.bachBao.opened,4);
    const gear = expected === 12 || expected === 15;
    assert.equal(result.reward.type, gear ? 'gear' : 'shards');
    if (gear) {
      assert.equal(state.inventory[0].lvl,expected);
      assert.equal(result.reward.uid,state.inventory[0].uid);
      assert.match(result.prize.detail,new RegExp('SSR \\+'+expected));
    } else {
      assert.equal(state.shards.linh,9+expected);
      assert.equal(result.reward.heroId,'linh');
      assert.equal(result.reward.quantity,expected);
      assert.equal(result.prize.progress.current,9+expected);
      assert.equal(result.prize.progress.target,40);
      assert.equal(result.prize.src,'linh.webp');
    }
    assert.equal(result.reward.gems,expected===20 ? 150 : (expected===60 ? 200 : 0));
    assert.equal(state.gems,100+result.reward.gems);
    assert.deepEqual(counters(),{rolls:1,saves:1});
  });
}

test('pity is unchanged and an unsuccessful commit cannot produce a reveal', () => {
  const pity = build(.5,{pity:7});
  const result = pity.vm.openSupreme();
  assert.equal(result.reward.quantity,60);
  assert.equal(result.reward.gems,200);
  assert.equal(pity.state.bachBao.supPity,0);
  const failed = build(.5,{fail:true});
  assert.equal(failed.vm.openSupreme().prize,undefined);
  assert.equal(failed.state.bachBao.supreme,2);
  assert.equal(failed.state.inventory.length,0);
});

test('unknown recruit threshold is never presented as real progression', () => {
  const {vm,state} = build(.95);
  state.heroes.linh.owned = false;
  const result = vm.openSupreme();
  assert.equal(result.prize.progress,null);
  assert.match(result.prize.detail,/Đang có 69 mảnh/);
});

test('visible Festival city vault uses Gác Đèn only for its supreme button', () => {
  const city = readFileSync(new URL('../src/ui/festival-3d-runtime.js',import.meta.url),'utf8');
  const foldedCity = readFileSync(new URL('../src/ui/folded/festival-3d-v1-body.html',import.meta.url),'utf8');
  const route = /if \(kind === 'supreme'\) \{[\s\S]*?HonVietSupremeChest\?\.show[\s\S]*?openBachBaoChest\('supreme'\)[\s\S]*?return;\s+\}\s+let result = null;[\s\S]*?playChestFx\(kind, result\)/;
  assert.match(city,route);
  assert.match(foldedCity,route);
});

test('directional spotlight uses the clean cutout and idle-safe lighting, never the baked flare', () => {
  const src = readFileSync(new URL('../src/ui/supreme-chest-runtime.js',import.meta.url),'utf8');
  const css = readFileSync(new URL('../src/ui/supreme-chest-screen.css',import.meta.url),'utf8');
  assert.match(src,/gac-den-lotus-open-[a-f0-9]+\.webp/);
  assert.doesNotMatch(src,/supreme-0120\.png|hv-gd-glow/);
  assert.match(css,/-webkit-mask:var\(--hv-gd-cutout\)/);
  assert.match(css,/prefers-reduced-motion:reduce\)\{\.hv-gd-light,[^}]*animation:none\}/);
});

test('concept keeps the title live and frames the whole item at portrait stage scale', () => {
  const src = readFileSync(new URL('../src/ui/supreme-chest-runtime.js',import.meta.url),'utf8');
  const css = readFileSync(new URL('../src/ui/supreme-chest-screen.css',import.meta.url),'utf8');
  assert.match(src,/node\('h2', 'hv-gd-title', 'Rương Chí Bảo'\)/);
  assert.match(css,/height:min\(100dvh,820px\)/);
  assert.match(css,/\.hv-gd-object\{[^}]*width:82%;[^}]*height:63%/);
  assert.match(css,/\.hv-gd-prize\{[^}]*drop-shadow\(0 0 1px #ffe9a8\)/);
  assert.match(css,/\.hv-gd-prop\{[^}]*bottom:9%/);
});

test('Gác Đèn commits once before shake and hinge, only then exposes the prize', async () => {
  const queue = [];
  const prev = [];
  let calls = 0;
  let reduce = false;
  class El {
    constructor(tag) { this.tag = tag; this.children = []; this.style = { setProperty() {} }; this.dataset = {}; this.listeners = {}; }
    append(...children) { this.children.push(...children); }
    prepend(...children) { this.children.unshift(...children); }
    replaceChildren(...children) { this.children = children; }
    addEventListener(type, fn) { this.listeners[type] = fn; }
    setAttribute() {}
    focus() {}
    decode() { return Promise.resolve(); }
    showModal() { this.open = true; }
    close() { this.open = false; this.listeners.close(); }
    get isConnected() { return body.contains(this); }
    contains(el) { return this === el || this.children.some(child => child.contains(el)); }
  }
  const body = new El('body');
  const window = {
    matchMedia: () => ({ matches:reduce }),
    setTimeout: (fn, ms) => queue.push({fn,ms}),
    HonVietSfx: { play: () => prev.push('reward-sound') }
  };
  const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  runInNewContext(readFileSync(new URL('../src/ui/supreme-chest-runtime.js', import.meta.url), 'utf8'),
    { document:{body, createElement: tag => new El(tag)}, window });
  const openResult = () => { calls++; return {ok:true, prize:{type:'gear',src:'gear.webp',title:'Đồ thật'}}; };
  window.HonVietSupremeChest.show(openResult, 2);
  const dlg = body.children[0];
  const panel = dlg.children[0];
  const [, , close, art, copy] = panel.children;
  const open = copy.children[1];
  const animation = open.listeners.click();
  await open.listeners.click();
  assert.equal(calls,1);
  assert.equal(panel.dataset.motion,'shake');
  assert.equal(panel.dataset.phase,'ready');
  assert.equal(art.children.length,1);
  assert.equal(close.disabled,true);
  dlg.listeners.cancel({preventDefault:() => prev.push('cancelled')});
  assert.deepEqual(prev,['cancelled']);
  queue.shift().fn();
  await flush();
  assert.equal(panel.dataset.motion,'hinge');
  assert.equal(art.children.length,1);
  const hinge = queue.find(entry => entry.ms === 320);
  hinge.fn();
  await animation;
  assert.equal(panel.dataset.phase,'gear');
  assert.equal(panel.dataset.motion,'open');
  assert.equal(art.children.length,3);
  assert.equal(close.disabled,false);
  assert.deepEqual(prev,['cancelled','reward-sound']);
  dlg.close();
  reduce = true;
  window.HonVietSupremeChest.show(openResult, 1);
  const still = dlg.children[0];
  await still.children[4].children[1].listeners.click();
  assert.equal(still.dataset.motion,'open');
  assert.equal(calls,2);
});
