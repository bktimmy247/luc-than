# Official hero registration — first migration

The production host roster is authored in `src/domain/hero/official-roster.mjs`.
It preserves the existing 16 IDs and order; it does not add heroes or change economy.
Each entry records whether current identity art comes from CHARACTER_MANIFEST or
the legacy role-art owner. Existing legacy role art is preserved explicitly.

`scripts/official-hero-registry-v1.mjs` runs after hero data/asset installers. It
generates one frozen OFFICIAL_HERO_IDS binding before DATA initialization, connects
fresh-profile unlock and existing save migration to it, and retains
OFFICIAL_ROSTER_12_IDS as a compatibility alias for current UI callers.
The historical name does not mean there are only twelve playable heroes.

The three arrays in the root HTML remain legacy template inputs for this bounded
migration. They must agree and retain registry prefix order or the build fails.
Hero-specific installers no longer extend those arrays. The final adapter verifies
data and identity contracts for every official ID and required manifest asset files.
Catalog extraction supports both old literal fixtures and the new shared binding.

Adding a hero still requires its actual data, art and combat integration. Register
its ID here once those owners exist. This module does not claim to unify battle-ID
normalization, renderer dispatch or the separate 42-hero encyclopedia.

Validation baseline: main ebe7b8596f91a9846822d144330d5b345eb9d19f.
RED: independent arrays and missing registration guards reproduced locally.
Local focused suite and PR build/browser workflows provide current evidence.
Physical iOS and production are not certified. PR301 body-visibility work is a
separate unmerged branch and is not included in this change.
