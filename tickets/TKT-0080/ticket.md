---
id: TKT-0080
title: Ông Phở phe địch lật mặt sang trái
status: REVIEW
phase: REVIEW
priority: P0
created: 2026-09-12T12:15:00.000Z
updated: 2026-09-12T12:15:00.000Z
acceptance_ids: ['L80-T1', 'L80-T2', 'L80-T3', 'L80-P1']
required_gates: ["vibelab","tdd"]
affected_paths: ['battle.html', 'tests/ong-pho-enemy-flip.test.mjs', 'scripts/qa-ong-pho-enemy-flip.mjs', 'docs/qa/L80-ONG-PHO-FLIP/', 'tickets/TKT-0080/ticket.md']
resource_locks: ["ong-pho-draw"]
parallel_wave: J
depends_on: ['TKT-0065']
conflicts_with: []
branch_hint: work/l80-ong-pho-enemy-flip-20260912
---
# TKT-0080 — Ông Phở bên địch lật sang trái

Owner 12/09: Tháp tầng 1 NPC `ong_hang_pho` vẽ sheet đứng nhìn phải (cùng hướng phe ta). Lục Ảnh / Đinh Lôi đã `flip` khi `TEAM_ENEMY`. `drawOngPhoGifHero` thiếu.

## Goal

Trong `drawOngPhoGifHero`, sau `context.save()`: `if (unit.team === TEAM_ENEMY) context.scale(-1, 1)`. Phe ta không lật. `isOngPho` giữ `sourceHeroId`.

## Keep

- Sheet idle/attack/skill/ultimate/hit/fall
- Pivot, cell 240×135
- Lục Ảnh / Đinh Lôi flip sẵn
- Campaign `#cs-prepare` đã mirror spec

## Non-goals

Không sửa `index.html` / `campaign-scene.js` / `tower-3d`. Không 72 tướng. Không merge tới `live`.

## Acceptance

- L80-T1: `drawOngPhoGifHero` scale −1 khi `TEAM_ENEMY`
- L80-T2: phe ta không scale trong hàm đó (chỉ nhánh địch)
- L80-T3: `isOngPho` nhận `sourceHeroId` (NPC Tháp `tw1_ong_hang_pho`)
- L80-P1: Chrome 390×844 Tháp tầng 1 — Ông Phở địch mặt trái

Builder → REVIEW. L80-T1…T3 GREEN. Chrome 390×844 + 768×1024 PASS. Safari NOT_RUN. Không merge tới `live`.
