---
id: TKT-0032
title: Lịch Luyện lacquer + immutable daily domain
status: REVIEW
phase: REFACTOR
priority: P1
created: 2026-09-11T19:10:00.000Z
updated: 2026-09-11T19:20:00.000Z
acceptance_ids: ["L21-T1","L21-T2","L21-T3","L21-P1","L21-P2","L21-P3","L21-P4"]
required_gates: ["vibelab","tdd"]
affected_paths: ["src/domain/daily/daily-run.mjs","src/ui/daily-runtime.js","src/ui/daily-screen.css","scripts/daily-runtime-v1.mjs","scripts/build-static.mjs","tests/daily-run.test.mjs","scripts/qa-daily-screen.mjs","assets/daily/"]
resource_locks: ["daily-screen"]
---
# TKT-0032 — Lịch Luyện sơn mài + domain Nhật Ký Mơ

Goal: Lift the live Lịch Luyện loop (điểm danh 28 ngày, Chợp Mắt, Ca Trực Đêm, 14 việc vặt + Sôi Nổi, 5 việc tuần + Danh Vọng, nhật ký 40 dòng) into a pure domain module and a lacquer screen in the same style as Tháp / Mộng Lộ / Chợ / Gọi Mộng / Đấu Trường / Săn Boss / Lễ Hội. Sign-in, nap, idle, quest and milestone claims go through `hvRunCommittedTransaction`. Keep the existing hub buttons (dock Lịch Luyện + side Nhiệm vụ). Do **not** change rewards, windows, idle formula, or quest lists.

Non-goals: new currency, Combat V2, second hub listener, seed/banner (D01/D02), changing 12-id roster, wrapping `questProgress`.

Branch: `work/l21-daily-onto-main` from main `42b0e24`. Do not merge until owner says `live`.

## Keep (live formulas)

- stamCap 120 · regen 5 phút · nap +50⚡ · trưa 11–14 · tối 18–21
- idle 12h · 🪙60/h · `floor(hrs×60×(1+0.5×chương)×guild×clan)` · `ga_bao_thuc` ×1.15 · min 0.02h
- điểm danh: n%28 → 💎120 · n%14 → 💎60 · n%7 → 💎30 · else 🪙120 · +1🐚 · `meo_mun` +2⚡
- 14 việc vặt · Sôi Nổi 20/40/60/80 → 🪙200 / 💎20 / 🪙400 / 💎50
- 5 việc tuần · Danh Vọng 25/50/75/100 → 🪙500 / 💎40 / 🪙900 / 💎90 · weekIndex = floor(today()/7)
- nhật ký max 40 · rollover giữ chuỗi/signInDay, reset quests/naps/Sôi Nổi/guild donated

## Acceptance

- L21-T1: frozen catalog; 14 quests; mốc ngày/tuần; sign-in 28/14/7; idle 12h/60g; nap 50
- L21-T2: first sign-in 🪙120 +1🐚; day 7/14/28 gems; already claimed; meo_mun +2⚡; input not mutated
- L21-T3: nap noon/eve +50 cap 120; idle formula + pet ×1.15; min 0.02h
- L21-P1: claim quest pts+reward; act 20→🪙200; weekly quest+mốc; input not mutated
- L21-P2: day rollover resets quests/naps/signInClaimed, keeps streak; weekly weekIndex; chapters untouched
- L21-P3: rollQuests maps all 14; journal max 40; idle uses chapterMult only
- L21-P4: lacquer `#hvDailyRoot`; no second `data-art-go="daily"`; inject after festival

Builder moves this ticket to REVIEW. Do not mark MERGED/DONE.

## Result

- GREEN 7/7 `tests/daily-run.test.mjs` (L21-T1..T3 + L21-P1..P4)
- Chrome 390×844 save mới: dock Lịch Luyện → Nhật Ký Mơ, điểm danh +🪙120 +1🐚, ca trực 2h +🪙120, q_win +🪙200. Evidence `docs/qa/L21-DAILY/`
- Safari / device: NOT_RUN
- Deploy: not done — owner gõ `live` mới squash-merge
- Ticket Board: TICKET_BOARD_NOT_AVAILABLE — không giả claim
