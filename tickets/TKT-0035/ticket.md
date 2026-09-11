---
id: TKT-0035
title: Màn Tướng hiện lại trên #heroesScreen
status: REVIEW
phase: REFACTOR
priority: P0
created: 2026-09-12T03:40:00.000Z
updated: 2026-09-12T03:55:00.000Z
acceptance_ids: ["L24-T1","L24-T2","L24-T3","L24-T4","L24-T5","L24-P1"]
required_gates: ["vibelab","tdd"]
affected_paths: ["src/ui/hero-roster-runtime.js","scripts/hero-roster-phase-a-v4.mjs","tests/hero-roster-route.test.mjs"]
resource_locks: ["hero-roster-portal"]
---
# TKT-0035 — Màn Tướng không hiện

Goal: Owner 12/09 «màn Tướng bị lỗi gì rồi ko hiện ra», rồi «vẫn thế» với ảnh header Hồn Việt + vùng trắng, không thẻ. Roster `#hvHeroRosterV4` từng portal `document.body` + ẩn `#heroesScreen` + `height:100dvh`. Lát 1 gắn lại trong `#heroesScreen` nhưng để `height:auto` sau 100dvh; Safari/iOS + iframe Grok co grid `1fr` về 0 — header còn, 12 thẻ mất. Lát 2: portal flex `inset:0` (pattern Trợ trận), không `height:auto`, khóa pixel height từ `visualViewport`.

Non-goals: Combat V2 / seed / banner / roster 12 ID / `heroStats` / 11 nan Trợ trận / Lịch Luyện / thêm listener click / thêm `data-art-go` / visual Bày trận.

Branch: `work/l24-hero-roster-visible-20260912` from main `8282bc1`.

## Keep (live)

- 12 ID `OFFICIAL_ROSTER_12_IDS`, `buildRosterView`, portrait, tap → `renderHeroDetail` + `showScreen('heroDetail')`
- Một chủ quản route: wrap `showScreen`, không `document.addEventListener` click/pointer
- Dock Tướng `data-art-go="heroes"` → `navTo('heroes')`
- `#hvHeroRosterV4[hidden]{display:none!important}`

## Acceptance

- L24-T1: runtime `screen.replaceChildren(root)`, không `document.body.append(root)`
- L24-T2: CSS không `body.hero-roster-active #heroesScreen{display:none`
- L24-T3: `#heroesScreen` flex column `position:fixed;inset:0;height:100%`; roster flex column; `.v4-grid` `flex:1 1 auto`; không `height:auto!important`
- L24-T4: một route owner (wrap showScreen, back `data-nav=heroes`, không listener document click)
- L24-T5: runtime khóa height từ `visualViewport` / `setProperty('height')`
- L24-P1: Chrome 390×844 và 768×1024 — chạm Tướng → 12 thẻ, grid > 200px, thẻ > 80px, filter + dock hiện, roster nằm trong `#heroesScreen`

Builder moves this ticket to REVIEW. Do not mark MERGED/DONE.

## Result

- GREEN `tests/hero-roster-route.test.mjs` (L04a + L24-T1..T5)
- Chrome 390×844 + 768×1024: evidence `docs/qa/L24-HERO-ROSTER/` — 12 thẻ, filter, dock, portal full viewport
- Safari / device: NOT_RUN
- Ticket Board: TICKET_BOARD_NOT_AVAILABLE — không giả claim / MERGED / DONE
