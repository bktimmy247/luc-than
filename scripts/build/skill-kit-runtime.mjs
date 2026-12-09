import {
  HERO_SKILL_KIT_REGISTRY,
  HERO_SKILL_KIT_SCHEMA,
  HERO_SKILL_KIT_VERSION
} from '../../src/domain/hero/skill-kit.mjs';

// S6-fold note: this owner's source-anchor edits (heroBattleProgression, normalizeCombatant
// skillKit field, battlePool skillKit field) are now folded directly into index.html.
// Only the <head> runtime <script> (which embeds computed registry/version/schema JSON)
// remains a build-time step, invoked from scripts/build-static.mjs.
export function buildHeroSkillKitRuntimeScript() {
  const registryJson = JSON.stringify(HERO_SKILL_KIT_REGISTRY);
  const versionJson = JSON.stringify(HERO_SKILL_KIT_VERSION);
  const schemaJson = JSON.stringify(HERO_SKILL_KIT_SCHEMA);
  return `<script id="hero-skill-kit-runtime-v1">
(()=>{
  const registry=${registryJson};
  const version=${versionJson};
  const schema=${schemaJson};
  const level=value=>Math.max(1,Math.min(5,Math.round(Number(value)||1)));
  globalThis.HON_VIET_SKILL_KIT_SCHEMA=schema;
  globalThis.HON_VIET_SKILL_KIT_VERSION=version;
  globalThis.HON_VIET_SKILL_KIT_REGISTRY=registry;
  globalThis.honVietSkillKitFor=id=>registry[String(id||'')]||null;
  globalThis.honVietSkillProgressionFor=(heroId,progression={})=>{
    const raw=progression?.skillLevels||{};
    const legacySkillLevels={basic:level(raw.basic),skill:level(raw.skill),ultimate:level(raw.ultimate)};
    const kit=registry[String(heroId||'')];
    if(!kit)return {kitVersion:'legacy-v1',mapped:false,legacySkillLevels,skillLevels:{...legacySkillLevels}};
    return {kitVersion:kit.kitVersion,mapped:true,sourceKitVersion:progression?.kitVersion||'legacy-v1',legacySkillLevels,skillLevels:{basic:Math.max(legacySkillLevels.basic,legacySkillLevels.skill),skill:legacySkillLevels.skill,ultimate:legacySkillLevels.ultimate},mapping:{...kit.legacySkillMap}};
  };
})();
</script>
`;
}
