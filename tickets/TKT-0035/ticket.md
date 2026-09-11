---
id: TKT-0035
title: Màn Tướng hiện lại trên #heroesScreen
status: REVIEW
phase: REFACTOR
priority: P0
created: 2026-09-12T03:40:00.000Z
updated: 2026-09-12T03:40:00.000Z
acceptance_ids: ["L24-T1","L24-T2","L24-T3","L24-T4","L24-P1"]
required_gates: ["vibelab","tdd"]
affected_paths: ["src/ui/hero-roster-runtime.js","scripts/hero-roster-phase-a-v4.mjs","tests/hero-roster-route.test.mjs"]
resource_locks: ["hero-roster-portal"]
---
# TKT-0035 — Màn Tướng không hiện

Goal: Owner 12/09 «màn Tướng bị lỗi gì rồi ko hiện ra». Roster `#hvHeroRosterV4` đang portal `document.body` + `body.hero-roster-active #heroesScreen{display:none!important}` + `height:100dvh`. `#heroesScreen` bị `replaceChildren()` trống. Nếu lớp fixed/100dvh không vẽ (iOS / iframe preview Grok), màn trắng. Gắn roster lại trong `#heroesScreen`, màn đó là portal `position:fixed;inset:0` (pattern Trợ trận), không ẩn màn, không phụ thuộc 100dvh để tính chiều cao.

Non-goals: Combat V2 / seed / banner / roster 12 ID / `heroStats` / 11 nan Trợ trận / Lịch Luyện / thêm listener / thêm `data-art-go` / visual Bày trận.

Branch: `work/l24-hero-roster-visible-20260912` from main `8282bc1`.

## Keep (live)

- 12 ID `OFFICIAL_ROSTER_12_IDS`, `buildRosterView`, portrait, tap → `renderHeroDetail` + `showScreen('heroDetail')`
- Một chủ quản route: wrap `showScreen`, không `document.addEventListener` click/pointer
- Dock Tướng `data-art-go="heroes"` → `navTo('heroes')`
- `#hvHeroRosterV4[hidden]{display:none!important}`
- L04a vẫn có `height:100vh!important;height:100dvh!important` trong source CSS

## Acceptance

- L24-T1: runtime `screen.replaceChildren(root)`, không `document.body.append(root)`
- L24-T2: CSS không `body.hero-roster-active #heroesScreen{display:none`
- L24-T3: khi roster active, `#heroesScreen` là `position:fixed;inset:0`; `#hvHeroRosterV4` `position:absolute;inset:0` và `height:auto!important` sau 100dvh
- L24-T4: một route owner (wrap showScreen, back `data-nav=heroes`, không listener document)
- L24-P1: Chrome 390×844 và 768×1024 — chạm Tướng → 12 thẻ, portal cao > 400px, roster nằm trong `#heroesScreen`

Builder moves this ticket to REVIEW. Do not mark MERGED/DONE.

## Result

- GREEN `tests/hero-roster-route.test.mjs` (L04a + L24-T1..T4)
- Chrome 390×844 + 768×1024: evidence `docs/qa/L24-HERO-ROSTER/` — 12 thẻ, portal full viewport, roster nằm trong `#heroesScreen`
- Safari / device: NOT_RUN
- Ticket Board: TICKET_BOARD_NOT_AVAILABLE — không giả claim / MERGED / DONE
