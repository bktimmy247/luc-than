# Retired roster correction — local review

Owner approved retiring lac_yen, cung_thu_tre, co_dao_ganh_hoi, phong_tu, thuy_nuong_roi_nuoc, hong_lien_dao_nuong, thach_quyen, to_diep. Keep dinh_loi; do not filter by star count.

Root cause: index.html already defines RETIRED_HERO_IDS and activeRosterIds, but newer roster/details/campaign/summon/festival/shop consumers bypassed them.

Changes: apply existing retirement predicate to roster and detail navigation; reject direct retired detail calls; filter campaign reserve and saved preparation draft without changing saved hero ownership; filter summon/festival/shop pools, star grid and sortedOwnedIds.

Verification:
- Full suite before final saved-draft filter: 2370 pass / 1 fail (loading-lossless cleanup EPERM on Windows; no code assertion failed).
- Focused final campaign + retirement suite: 15/15 pass including old-save immutability and Dinh Loi/new hero retention.
- Build log reached final Forge tabs installed step. Combined build/browser runner exited 1 without browser output; reran browser QA separately and it exited 0 against generated dist.
- Real Chromium 430x932: 21 roster cards, 21 dex cards, no retired IDs, Dinh Loi retained. Deliberately owning all eight retired IDs does not show them; direct Co Dao detail redirects to roster. Evidence: evidence/retired-roster/report.json, roster.png, dex-dinh-loi.png, dinh-loi-detail.png. Viewed dex screenshot: 21/21 and Dinh Loi visible.

Limits: not yet pushed, merged or deployed. Browser verification pending. Changes do not delete assets or hero ownership. Legacy NPC/enemy definitions remain for campaign compatibility; this patch covers player roster surfaces, not removal of story characters.
