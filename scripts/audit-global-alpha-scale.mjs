// Coverage audit, not a visual proof: the manifest is currently authored-only.
// --strict fails until every registered family has per-clip corrections.
import { readFileSync } from 'node:fs';
import { loadHeroPresentations } from './hero-presentation-registry.mjs';
import { loadAuthoredHeroes } from './authored-hero-install.mjs';

export function auditGlobalAlphaScale(root = process.cwd()) {
  const registry = loadHeroPresentations(root);
  const authored = loadAuthoredHeroes(root);
  const table = JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json', import.meta.url), 'utf8'));
  const sourceTable = JSON.parse(readFileSync(new URL('../src/runtime/source-body-alpha-scale.json', import.meta.url), 'utf8'));
  sourceTable.be_an = JSON.parse(readFileSync(new URL('../src/runtime/be-an-alpha-scale.json', import.meta.url), 'utf8'));
  sourceTable['co-nuong'] = JSON.parse(readFileSync(new URL('../src/runtime/co-nuong-alpha-scale.json', import.meta.url), 'utf8'));
  sourceTable['bach-dien'] = JSON.parse(readFileSync(new URL('../src/runtime/bach-dien-alpha-scale.json', import.meta.url), 'utf8'));
  Object.assign(sourceTable, JSON.parse(readFileSync(new URL('../src/runtime/custom-alpha-scale.json', import.meta.url), 'utf8')));
  const byId = new Map(authored.map(h => [registry.aliases[h.hero.slug], h]));
  const families = Object.values(registry.profiles).map(profile => {
    const h = byId.get(profile.heroId);
    const slug = h?.hero.slug || profile.aliases[0];
    const correction = sourceTable[slug] || (h?.hero.battle?.owner === 'legacy' ? null : table[slug]);
    const declared = h && h.hero.battle?.owner !== 'legacy' ? Object.keys(h.meta.clips) : Object.keys(profile.clips);
    // These are drawn by the build-injected Thầy Mỏ renderer but absent from its presentation manifest.
    if (slug === 'thay-mo') declared.push('run', 'fall-die');
    const missing = [...new Set(declared)].filter(key => !(Number.isFinite(correction?.[key]) && correction[key] > 0));
    return { id: profile.heroId, slug, states: [...new Set(declared)], missing };
  });
  return { families, familyCount: families.length, completeFamilies: families.filter(x => !x.missing.length).length,
    missingFamilies: families.filter(x => x.missing.length) };
}

if (process.argv[1]?.replaceAll('\\','/').endsWith('/audit-global-alpha-scale.mjs')) {
  const audit = auditGlobalAlphaScale();
  console.log(JSON.stringify(audit, null, 2));
  if (process.argv.includes('--strict') && audit.missingFamilies.length) process.exitCode = 1;
}
