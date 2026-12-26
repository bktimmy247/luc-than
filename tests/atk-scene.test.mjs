import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Painted basic attacks (owner 23/12/2026): scene files baked by scripts/hero/atk-scene. Presentation only.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8'), sha = b => createHash('sha256').update(b).digest('hex');
const heroes = readdirSync('assets/characters').filter(s => existsSync(`assets/characters/${s}/hero.json`)).map(s => [s, JSON.parse(readFileSync(`assets/characters/${s}/hero.json`, 'utf8'))]).filter(([, h]) => h.battle?.actions?.basic?.scene);
const KEEP = ['tho-a', 'huyet-anh', 'hoa-tinh-lan', 'tu-diep-tien', 'khaos', 'hoa-co'];
const part = runtime.slice(runtime.indexOf('const authoredSceneStore='), runtime.indexOf('// Start of every paint: step the body'));
function sandbox(units) {
  const g = vm.createContext({ Math, Number, Map, Set, Object, Infinity, state: { battleId: 1 }, getUnit: id => units[id] || null, authoredBodyHeight: () => 190, authoredFeelSm: t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, fetch: () => new Promise(() => {}) });
  vm.runInContext(part + ';this.store=authoredSceneStore', g); return g;
}

test('heroes the owner asked to keep have no painted scene', () => { for (const s of KEEP) assert.ok(!heroes.some(([h]) => h === s), s); });

test('scene files are packed, named by their hash and light enough for a phone', () => {
  for (const [slug, h] of heroes) {
    const sc = h.battle.actions.basic.scene, buf = readFileSync(sc.src), c = JSON.parse(readFileSync(h.vfxMeta, 'utf8')).clips[sc.vfx], img = readFileSync(h.vfxBase + c.file);
    assert.ok(sc.src.includes(sha(buf).slice(0, 8)), slug); assert.ok(c.file.includes(sha(img).slice(0, 8)), slug);
    assert.ok(c.atlasWidth * c.atlasHeight * 4 < 12 * 1048576, slug + ' decoded'); assert.ok(img.length < 1.2e6 && buf.length < 120e3, slug + ' download');
    const clips = JSON.parse(readFileSync(`assets/characters/${slug}/${h.clipsMeta}`, 'utf8')).clips, d = JSON.parse(buf);
    for (const [, clip, f] of d.frames) { assert.ok(f < clips[clip].frames, slug + ' ' + clip + f); assert.ok(['basic', 'idle', ...sc.clips].includes(clip), slug + ' preloads ' + clip); }
    for (const l of Object.values(d.cells)) for (const fr of l) for (const q of fr) assert.ok(q[0] >= 0 && q[1] >= 0 && q[0] + q[2] <= c.atlasWidth && q[1] + q[3] <= c.atlasHeight, slug);
  }
});

test('markers: release, hits, end in order; the painted blow lands on the damage marker; the body is home at the end', () => {
  for (const [slug, h] of heroes) {
    const b = h.battle.actions.basic, d = JSON.parse(readFileSync(b.scene.src, 'utf8'));
    assert.ok(b.release > 200 && b.release < b.hits[0] && b.hits.every((v, i) => !i || v > b.hits[i - 1]) && b.hits.at(-1) < b.recovery, slug);
    assert.ok(b.recovery <= 2400 && b.recovery === d.total, slug + ' length');
    assert.ok(d.hits.some(x => Math.abs(x[0] - b.hits[0]) <= 20), slug + ' beat on the hit');
    assert.equal(h.battle.tempo.basic, 1, slug);
    if (d.pos) { const p = d.pos.at(-1); assert.ok(Math.abs(p[0]) < 3 && Math.abs(p[1]) < 3, slug + ' home'); }
  }
});

const CFG = JSON.parse(readFileSync('scripts/hero/atk-scene/heroes.json', 'utf8'));
test('every hero has sounds of his own: packed, hashed names, none shared, mapped for the battle', () => {
  const folded = readFileSync('src/ui/folded/mobile-render-sfx-head.html', 'utf8'), seen = new Map();
  for (const [slug, h] of heroes) {
    // owner 24/12/2026: some heroes keep the sounds of their former attack (atk-scene/heroes.json "cues"); those are their own basic pair, and a combo may play one of the two again on an earlier beat
    const cues = h.battle.actions.basic.sfx, kept = CFG[slug]?.cues; if (kept) assert.deepEqual([...new Set(cues.map(c => c.cue))].sort(), slug === 'bach-y-van-phong' ? ['van-phong-basic', 'van-phong-impact'] : [`${slug}-basic`, `${slug}-basic-hit`]); else { assert.ok(cues.length >= 3, slug); assert.equal(new Set(cues.map(c => c.cue)).size, cues.length, slug); }
    // a kept file may start with a little silence; its lead skips that and nothing more
    assert.ok(cues.some(c => c.at === 'hit' && (kept ? (c.lead || 0) <= 160 : !c.lead)), slug + ' hit sound');
    for (const c of cues.filter((c, i) => cues.findIndex(o => o.cue === c.cue) === i)) {
      const f = h.sfx[c.cue]; assert.ok(folded.includes(`"${c.cue}":"${f}"`), c.cue); const b = readFileSync('assets/audio/sfx/' + f), k = sha(b);
      if (kept) assert.ok(f.startsWith(slug + '/'), c.cue); else assert.ok(f.includes(k.slice(0, 8)), c.cue); assert.ok(!seen.has(k), c.cue + ' = ' + seen.get(k)); seen.set(k, c.cue);
    }
  }
  const src = JSON.parse(readFileSync('assets/audio/sfx/_sources/atk-credits.json', 'utf8')).sources;
  for (const s of src) { assert.ok(s.license && s.author && s.source, s.name); if (s.license !== 'game asset') assert.ok(s.heroes.length <= 3, s.name); assert.ok(!/NC|NonCommercial/i.test(s.license), s.name); }
});

test('the scene hangs on the real seats of both sides, and a second target gets its own blow', () => {
  for (const [slug, h] of heroes) {
    const b = h.battle.actions.basic, d = JSON.parse(readFileSync(b.scene.src, 'utf8'));
    for (const [home, to] of [[{ x: 535, y: 520 }, { x: 1235, y: 340 }], [{ x: 1065, y: 700 }, { x: 365, y: 340 }]]) {
      const units = { a: { id: 'a', ...home }, t: { id: 't', ...to }, v: { id: 'v', x: to.x, y: to.y + 150 } }, g = sandbox(units); g.store.set(b.scene.src, { ready: true, data: g.authoredSceneIndex(structuredClone(d)) });
      const plan = b.hits.map((_, i) => ({ targets: [i ? 'v' : 't'] })), p = g.authoredScenePlan({ spec: b, actor: units.a, targets: ['t'], plan });
      assert.ok(p, slug); assert.equal(p.dir, to.x > home.x ? 1 : -1); assert.equal(p.others.length, b.hits.length > 1 ? 1 : 0);
      assert.deepEqual([...g.authoredScenePoint(p, 'C', 400, 520)], [home.x, home.y]); assert.deepEqual([...g.authoredScenePoint(p, 'T', 880, 520)], [to.x, to.y]);
      const x = g.authoredScenePoint(p, 'X', 880, 520); assert.ok(Math.abs(x[0] - to.x) < 1e-6 && Math.abs(x[1] - to.y) < 1e-6);
    }
    if (b.hits.length > 1) assert.ok(d.echo != null, slug + ' echo');
  }
});

test('wiring: home on every way out, plain clip when the scene cannot load', () => {
  assert.ok(runtime.includes('if(info.scenic)abortHome=info.scenic.home;')); assert.ok(runtime.includes('if(info.scenic){authoredSceneHome(info);info.scenic=null;}'));
  assert.ok(runtime.includes('if(info.scenic)authoredSceneImpact(info,hit);')); const g = sandbox({ t: { id: 't', x: 1, y: 1 } });
  assert.equal(g.authoredScenePlan({ spec: { scene: { src: 'x' } }, actor: { x: 0, y: 0 }, targets: ['t'] }), null);
});
