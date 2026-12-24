// node scripts/hero/atk-scene/install.mjs <slug>... : takes what bake.mjs wrote (BAKED dir) and wires it to the hero:
// hashed files under assets/vfx/<slug>/, the provenance entry, hero.json (basic action, kit text, cues), the attack clock and
// every folded copy of the kit text. Then run scripts/hero/resync-authored-runtime.mjs.
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const BAKED = process.env.BAKED || 'artifacts/atk-scene/', cfg = JSON.parse(readFileSync('scripts/hero/atk-scene/heroes.json', 'utf8'));
const sha = b => createHash('sha256').update(b).digest('hex'), read = f => JSON.parse(readFileSync(f, 'utf8'));
const TEXT = ['index.html', 'src/ui/folded/splus-runtime-v1-head.html', ...readdirSync('src/domain/hero').filter(f => f.endsWith('.mjs')).map(f => 'src/domain/hero/' + f), ...readdirSync('src/domain/hero/splus-profiles').map(f => 'src/domain/hero/splus-profiles/' + f)];
const SFXHEAD = 'src/ui/folded/mobile-render-sfx-head.html', timing = read('src/runtime/vfx-timing.json');
for (const slug of process.argv.slice(2)) {
  const c = cfg[slug], hf = `assets/characters/${slug}/hero.json`, hero = read(hf), dir = `assets/vfx/${slug}/`, pf = hero.vfxMeta, prov = read(pf), from = BAKED + slug + '/';
  for (const f of readdirSync(dir)) if (/^atk-scene-/.test(f)) rmSync(dir + f);
  const webp = readdirSync(from).find(f => f.endsWith('.webp')), img = readFileSync(from + webp), sc = read(from + 'atk-scene.json'), js = Buffer.from(JSON.stringify(sc)), jf = `atk-scene-${sha(js).slice(0, 8)}.json`;
  writeFileSync(dir + webp, img); writeFileSync(dir + jf, js);
  const { w, h } = sc.atlas;
  prov.clips['vfx-atk-scene'] = { file: webp, frames: 1, cols: 1, rows: 1, cellW: w, cellH: h, atlasWidth: w, atlasHeight: h, frameMs: 1000, blend: null, pivot: 0, foot: 0, role: `basic attack ${c.name} (hero.json battle.actions.basic.scene)`, generator: 'scripts/hero/atk-scene/bake.mjs (own renderer, fixed seeds)', sha256: sha(img), bytes: img.length };
  // ---- sounds: files made by sfx.py, hash in the name ----
  if (c.sfx) {
    const adir = `assets/audio/sfx/${slug}/`; mkdirSync(adir, { recursive: true });
    for (const k of Object.keys(hero.sfx)) if (k.startsWith(slug + '-atk-')) { delete hero.sfx[k]; if (prov.sfx) delete prov.sfx[k]; }
    for (const f of readdirSync(adir)) if (/^atk-.*-[0-9a-f]{8}\.wav$/.test(f)) rmSync(adir + f);
    for (const s of c.sfx) {
      const b = readFileSync(from + s.file + '.wav'), name = `${s.file}-${sha(b).slice(0, 8)}.wav`, cue = `${slug}-${s.file}`; writeFileSync(adir + name, b); hero.sfx[cue] = `${slug}/${name}`;
      (prov.sfx ??= {})[cue] = { file: `${slug}/${name}`, sha256: sha(b), generator: 'scripts/hero/atk-scene/sfx.py', layers: s.layers };
    }
  }
  const a = hero.battle.actions.basic, old = { ...hero.kit.basic };
  const total = sc.total, keep = {}; for (const k of ['source', 'targeting', 'hitTargets']) if (a[k] !== undefined) keep[k] = a[k];
  hero.battle.actions.basic = { clip: 'basic', release: c.release, hits: c.hits, vfxEnd: total, recovery: total, ...keep,
    scene: { source: 'owner 23/12/2026: đòn đánh thường mới cho mọi tướng, vẽ sẵn bằng scripts/hero/atk-scene', src: dir + jf, vfx: 'vfx-atk-scene', dim: c.dim, shake: c.shake, clips: c.clips },
    feel: { holdRanged: 95, knockRanged: .1, knockMs: 90, recoverMs: 420, recoil: 0, flash: .35, flashMs: 150, dust: 10 },
    sfx: c.sfx ? c.sfx.map(s => ({ cue: `${slug}-${s.file}`, at: s.at, ...(s.lead ? { lead: s.lead } : {}), ...(s.hit != null ? { hit: s.hit } : {}) })) : c.cues || a.sfx };
  hero.battle.tempo = { ...hero.battle.tempo, basic: 1 }; hero.kit.basic.name = c.name; hero.kit.basic.desc = c.desc;
  { // cues of the old basic that nothing plays any more
    const b = hero.battle, used = new Set([...Object.values(b.actions).flatMap(x => (x.sfx || []).map(e => e.cue)), ...Object.values(b.events || {}).map(e => e.sfx), b.reactions?.hitCue]);
    c.dead = Object.keys(hero.sfx).filter(k => !used.has(k)); for (const k of c.dead) delete hero.sfx[k];
  }
  timing.heroes[slug] = { ...timing.heroes[slug], basic: 'original', lead: 'original' };
  writeFileSync(hf, JSON.stringify(hero, null, 2) + '\n'); writeFileSync(pf, JSON.stringify(prov, null, 2) + '\n');
  let n = 0; for (const f of TEXT) { const s = readFileSync(f, 'utf8'); let o = s; if (old.desc !== c.desc) o = o.split(old.desc).join(c.desc); if (old.name !== c.name) { const at = o.split(c.desc); o = at.map((p, i) => i < at.length - 1 ? p.slice(0, -260) + p.slice(-260).split(old.name).join(c.name) : p).join(c.desc); } if (o !== s) { writeFileSync(f, o); n++; console.log('  text', f); } }
  let head = readFileSync(SFXHEAD, 'utf8'); if (c.sfx) { for (const k of c.dead) head = head.replace(new RegExp(`"${k}":"[^"]*",?`), ''); const own = Object.keys(hero.sfx).find(k => !k.startsWith(slug + '-atk-') && head.includes(`"${k}":"`)), anchor = `"${own}":"`; if (!own) throw new Error('sfx head: ' + slug); head = head.replace(new RegExp(`"${slug}-atk-[^"]*":"[^"]*",`, 'g'), ''); head = head.replace(anchor, () => c.sfx.map(s => `"${slug}-${s.file}":"${hero.sfx[slug + '-' + s.file]}",`).join('') + anchor); writeFileSync(SFXHEAD, head); }
  console.log(slug, webp, jf, 'texts', n);
}
{ const s = readFileSync('src/runtime/vfx-timing.json', 'utf8'), rows = Object.entries(timing.heroes).map(([k, v]) => `    ${JSON.stringify(k)}: { ${Object.entries(v).map(([a, b]) => `${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(', ')} }`).join(',\n'); writeFileSync('src/runtime/vfx-timing.json', s.slice(0, s.indexOf('"heroes": {') + 11) + '\n' + rows + '\n  }\n}\n'); }
