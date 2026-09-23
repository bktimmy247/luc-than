# Hồn Việt battle architecture checkpoint — 2026-09-18

## Purpose

This branch applies the audited 3Q-derived resource/presentation patterns to the Hồn Việt runtime. It is a review checkpoint; main is not changed here.

## Root causes addressed

- Campaign cache now reserves decoded bytes before decode; it does not over-admit concurrent large assets.
- Purge/cancel settles pending promises exactly once and keeps loading/reserved counters non-negative.
- Campaign no longer turns a stale Battle overlay class into a permanent empty actor image.
- Failed campaign atlas admission removes the dead handle and retries; actor rendering uses an authored portrait fallback instead of silently skipping the actor.
- Native legacy character image owners are lazy on first use and clear on pagehide rather than creating their entire image set at battle boot.
- The presentation controller/trace gives action IDs and release/impact/recovery/complete lifecycle markers with duplicate guards.

## 3Q-derived facts vs Hồn Việt adaptation

The 3Q source proved: replay/timeline-driven resource planning, dedupe by model/effect ID, queued preload, shared pack ownership/ref-count, and delayed cleanup. The campaign-lite tier and Canvas implementation are Hồn Việt adaptations; they are not claimed as native 3Q features.

## Verification

- Focused campaign cache safety/fallback/trace tests: PASS.
- `npm run build`: PASS.
- `npm test`: EXIT 0.
- Build generated a battle payload with the Phase 1 opt-in trace.

## QA limitation

Browser/Android/LDPlayer visual and memory validation was not run locally because the AICoworker browser is attach-only/not running. The next acceptance gate is a hosted/device 6v6 run with `?qaPhase01=1`, exporting `window.__HV_BATTLE_PHASE1_TRACE.events()` and comparing action/marker/cache state with the IMG7408 video.

## Next engineering gate

Do not claim the mobile crash is eliminated until the same build is exercised on a real Android/WebView/LDPlayer target with memory and trace evidence.
