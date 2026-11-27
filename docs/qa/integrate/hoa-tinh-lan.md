# Integrate hoa-tinh-lan (hero_splus_hoa_tinh_lan) — PASS

- pack: `C:\lt\packs\hoa-tinh-lan\out\hoa-tinh-lan-6state-20261127-080611`
- bundle: `C:\lt\packs\hoa-tinh-lan\bundle.json`
- date: 2026-11-27T01:30:00.000Z
- Mapping correction per owner: idle, run, atk, die -> fall-die (unchanged), **hit = clip-reference-pose.mp4** (copied to `hit.mp4`), **ultimate = vfx-ground-effect.mp4** (copied to `ultimate.mp4`). No new clips were generated.

| step | result | time | tail |
|---|---|---|---|
| intake | OK | - | 6 clips @1280x720 24fps, `--res 720 --no-vfx` |
| pack | OK | 341s | PASS |
| validate | OK | 1s | PASS |
| parity | OK | 2s | IDLE PARITY PASS |
| seam | OK | 5s | LOOP SEAM PASS (0.61x median) |
| import | OK | 10s | clips: idle/run/basic/ultimate/hit/fall-die mapped; body=171 foot=200 pivot=120 |
| vfx | skipped | - | `--no-vfx`: attack/ultimate VFX baked into state clips |
| sfx | OK | 1s | basic + ultimate kept clip audio |
| sfx-source | OK | 2s | 7 cues: 2 from clip, 5 from Kiếm Thế skillpack (basic-hit, ultimate-vfx, ultimate-hit, hit, passive) |
| scaffold | OK | 0s | hero.json/domain/test created from brief |
| portrait | OK | 1s | `portrait-cb7cc18e.webp` |
| landmark | OK | 0s | added `[50,27,22]` to `ROSTER_PORTRAIT_LANDMARKS` after reading `hoa-tinh-lan-portrait-grid.png` |
| hero-doctor | OK | - | hoa_tinh_lan: 6 clips, 6.4 MiB peak page, 6 cues |
| npm test (gate) | OK | - | `compare-test-fails.mjs` vs fresh `origin/main`-state baseline: **0 new fail** (fixed `tests/legacy-skill-map.test.mjs` hero-id list to include `hoa_tinh_lan`; pre-existing `tests/loading-lossless.test.mjs` EPERM temp-dir flake present in both baseline and candidate, untouched) |
| build | OK | - | `Authored heroes installed: ... hoa_tinh_lan ...` |

Not run (per task scope): battle QA, GIF evidence.

## Files changed for delivery
- `C:\lt\packs\hoa-tinh-lan\clips\hit.mp4` (copy of clip-reference-pose.mp4)
- `C:\lt\packs\hoa-tinh-lan\clips\ultimate.mp4` (copy of vfx-ground-effect.mp4)
- `assets/characters/hoa-tinh-lan/*` (hero.json, runtime-meta.json, presentation.json, atlases, portrait)
- `assets/audio/sfx/hoa-tinh-lan/*`
- `src/domain/hero/hoa-tinh-lan.mjs` (scaffolded)
- `src/domain/hero/roster-portrait.mjs` (+1 landmark line)
- `src/domain/combat/authored-effects-registry.mjs`, `src/domain/combat/splus-mechanics.mjs` (scaffold additions)
- `tests/hoa-tinh-lan.test.mjs` (scaffolded)
- `tests/legacy-skill-map.test.mjs` (+1 id `hoa_tinh_lan` in expected hero list)

## Deliver command (owner approval required before push)
```
node scripts/integrate-hero.mjs --slug hoa-tinh-lan --id hero_splus_hoa_tinh_lan \
  --brief C:/lt/briefs/hoa-tinh-lan.json --pack C:/lt/packs/hoa-tinh-lan/out/hoa-tinh-lan-6state-20261127-080611 \
  --no-vfx --deliver --branch feat/hoa-tinh-lan --title "feat(hero): hoa-tinh-lan"
```
No push/PR run — awaiting owner go-ahead.
