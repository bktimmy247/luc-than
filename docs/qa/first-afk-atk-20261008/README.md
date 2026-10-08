# First AFK encounter investigation — 2026-10-08

Owner clarifies all heroes affected on first encounter. NOT FIXED, do not claim a per-hero configuration fix.

Baseline main 3a8cab7. Diagnostic runtime cde5d14bb2125693584789c19c90fde0bb40690a; normal full build workflow 37717809460, job 113118252987. New QA observes the real guest login/campaign, unchanged squad/time/renderer, cold cache. Existing qa-real-host-afk only checked aggregate ATK across ~30 seconds; that can pass even if initial encounter fails.

Normal Chromium cold load: Ong Pho drew 61 distinct ATK frames starting farmTime6583ms; Dinh Loi64 starting6683ms; Thay Mo82 by11983ms starting6883ms. This does NOT reproduce the owner's all-hero missing first attack in the normal profile.

100ms latency/375000 bytes/sec profile: after bounded90s, farmTime6888ms, farmReady=false. Ong Pho8 distinct frames, Dinh Loi4, Thay Mo0. Whole presentation waits on assets. This is an observed startup stall, not yet established as the exact iPhone root cause. Need inspect pending cache/resource requests before choosing a fix; do not remove readiness gate and silently consume animation windows.

Co Dao Ganh Hoi, Lac Yen, Cung Thu Tre are in default squad but have no farmAttackSpecs entry. Their fallback is not authored ATK animation and this affects more than first encounter. Do not count fallback or later rounds as success for authored first-ATK acceptance.

Initial harness mistakenly included absent local /api/health in assetErrors; narrowed that predicate to /assets/ for subsequent runs, preserving report from original run. Source runtime unchanged. No physical iPhone capture or source fix yet. Audio PR292 and all-screen art/video cleanup remain separate pending work.
