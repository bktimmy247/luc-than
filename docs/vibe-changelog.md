## 11/09/2026 — bỏ chrome Rút lui / Bật tiếng (TKT-0010)

Nhánh `work/l12-hide-chrome-20260911`. Gỡ overlay **Rút lui** và floating **Bật tiếng**. Loa vẫn unlock khi chạm. HUD Âm/tốc độ/tự động giữ; HUD Rút lui luôn ẩn. 11/11 tests; Chrome 390×844 không còn hai nút góc; Safari NOT_RUN.

## 11/09/2026 — Bậc Thầy Trang Bị kích hoạt (TKT-0009)


Nhánh `work/l13-gear-master-20260911`. 12 ô cùng +N (N≥1) cộng HP 40N / Công 4N / Thủ 3N / Tốc 1N cho toàn đội. Thanh 0/1 → 15/15. 14/14 tests; Chrome 390×844 Lv1 **Đã kích hoạt**; Safari NOT_RUN.

## 11/09/2026 — Dung luyện trên bảng trang bị (TKT-0008)

Nhánh `work/l13-account-gear-20260910`. Nút Dung luyện mở màn riêng: tab Dung luyện nấu đồ thừa lấy Tinh Lực (b5/a8/s12/ss18/ssr28 + lvl×2), tab Cường hóa cường hóa từ túi. Không nấu món đang mặc (P.gear / P.equip) hay khóa. 12/12 tests; Chrome 390×844 toast rỗng + nấu +5 Tinh Lực; Safari NOT_RUN.

## 10/09/2026 — Trợ trận → Trang bị 12 ô (TKT-0007)

Nhánh `work/l13-account-gear-20260910`. Dock Trợ trận mở vòng trợ trận; Trang bị là bảng 12 ô account-wide (I–XII), cường hóa / mặc nhanh / tháo nhanh. Bonus cộng vào toàn roster qua `heroStats`. Dung luyện và các nan khác vẫn khóa. 10/10 tests; Chrome 390×844 title visible, 12/12 filled; Safari NOT_RUN.

## 10/09/2026 — màn tối preview iPhone (TKT-0006b)

Xuất chiến trong preview iframe đi thẳng vào battle.html. 6/6 tests; nested canvas PASS; Safari NOT_RUN.

## 10/09/2026 — vào trận sau Bày trận (TKT-0006)

Nhánh `work/l12-battle-enter-20260910`. Xuất chiến vào trận thật; lớp che không kẹt vì thiếu contentDocument/config. 4/4 tests; Chrome sandbox checked; Safari/device NOT_RUN; main unchanged.

## 10/09/2026 — chạm tướng trên sân để gỡ (TKT-0005)

Nhánh `work/l12-field-tap-remove-20260910`. Chạm tướng đang ra trận trên Bày trận gỡ ngay, không cần tích xanh dưới chân dung. 4/4 field-remove tests; 26 focused PASS; Chrome sandbox checked; Safari/device NOT_RUN; main unchanged.

## 10/09/2026 — kéo thả không nuốt lần chạm ô trống (TKT-0004)

Nhánh `work/l12-drag-tap-20260910`. Pointerdown trên ô trống gỡ `suppressSlotClick`; drop xóa selection. Không redesign Bày trận. 13/13 pointer tests; 44 focused PASS; Chrome sandbox checked; Safari/device NOT_RUN; main unchanged.

## 10/09/2026 — ô trống cố định trên Bày trận (TKT-0003)

Nhánh `work/l12-fixed-slots-20260910`. Campaign board 6 ô cố định, kéo vào lỗ trống, save `slot`. Không redesign Bày trận. 67 focused PASS; Chrome sandbox checked; Safari/device NOT_RUN; main unchanged.

## 10/09/2026 — sửa âm rèn trong trận (TKT-0002)

Code `235c66699a0340f36300b1d3c54d4039217ede8f`, nhánh `work/l12-pointer-lifecycle-20260909`. Tách `forge-reveal` riêng cho rèn; bỏ shared impact sound khỏi combat và chặn sự kiện rèn trong battle channel. Âm ra chiêu giữ nguyên; không thêm âm thay thế, không sửa asset/VFX/damage timing/UI/balance.

RED 0/5 → GREEN 5/5. Focused 13 PASS / 1 thiếu dist; full local 386/418 PASS, 32 lỗi thiếu assets/dist/sharp; không full-green. Preview exact SHA READY: https://luc-than-9a271tpx7-cuong-duc-ai-s-projects.vercel.app/.

Chrome QA đã rèn thành công (`forge-reveal`) → trận 6v4 (`basic`, `ultimate`) → Victory (`victory`, active0) → Xác nhận về ải1-2 (battleActive false). MVP Cô Đào 737 damage/3 kills;16 actions/2 rounds. Có quan sát VFX/số sát thương. Chưa thu/nghe audio, chưa Safari/mobile; telemetry không thay nghiệm thu âm sắc. [Evidence](qa/L12-SFX/evidence.json). Vibe gate còn OPEN vì full local verification; chưa DONE/MERGED.

Main/production không đổi. Visual pass Bày trận `74b3976` vẫn bị từ chối/revert; không khôi phục. Next: owner nghe preview xác nhận tiếng rèn đã hết; bổ sung device/full checkout verification. Không mở rộng mapping âm riêng từng tướng trong lát cắt này.

## Tiếp tục 10/09/2026 — pointer lifecycle, chờ kiểm chứng bổ sung

Code trên nhánh `work/l12-pointer-lifecycle-20260909`, commit `9518581aee5b1406bcba94616be92a7cf9aaf504`. Chỉ sửa ownership và cleanup của pointer trong `src/ui/campaign-scene.js`: bỏ qua pointer khác, giải phóng capture khi hủy/rời màn, redraw khi reduced motion. Không đổi CSS, bố cục, art hoặc combat owner. Visual pass `74b3976` vẫn bị từ chối, revert `0bac75d` vẫn là quyết định áp dụng.

- RED 0/9 PASS; GREEN 9/9; focused với scene lifetime 15/15. [Evidence và giới hạn](qa/L12-POINTER-LIFECYCLE/evidence.json).
- Preview code chính xác SHA trên: https://luc-than-6fmr7sf4u-cuong-duc-ai-s-projects.vercel.app/ — Vercel READY, build hoàn tất. Đây không phải deployment production.
- Chrome desktop 1363×936, QA sandbox: kéo đổi ô có tướng, thả ngoài, hủy/quay lại, tích xanh thêm/bỏ, đội trống bị chặn, một tướng vào trận đều đã kiểm. Đã thấy Defeat và MVP động; chưa kiểm Xác nhận sau thua/restart do phiên browser reset.
- Full local direct: 413 tests, 381 PASS / 32 FAIL vì thiếu dist/assets/sharp trong snapshot. Local build thiếu atlas metadata. Không full-green; mobile/touch/Safari và reduced-motion browser chưa chạy.
- Đã đọc vibe-builder/vibe-lab/ticket-board từ zip owner cung cấp; blocker thiếu skill ban đầu đã được giải quyết trong phiên triển khai. TKT-0001 và gate evidence-review chưa đóng. Sau reset, runner/trace trong /tmp không còn; không bịa trạng thái gate hoặc lease.
- Main được đọc lại ngày 10/09: `a6b5de61ebb4d1b136b5595766aa86b3a11fff29`. Không cập nhật main/production. Owner approval còn PENDING.

Bước tiếp: khôi phục runner từ zip, tiếp tục ticket/gate; kiểm lại đầy đủ thua → Xác nhận → Chinh chiến → trận mới trong host, rồi thiết bị mobile/Safari. Chưa mở rộng sang slot trống cố định, enemy preview, redesign hoặc balance.

## 2026-09-09 — Owner-approved promotion to main

Owner reviewed candidate `2f8049cf6a0882503e4d45ab5275f8ad48aff8ff` and explicitly requested promotion to main. This supersedes the earlier no-production instruction. PR: https://github.com/bktimmy247/luc-than/pull/17. Preview `dpl_Ewq2LZDGiBJUrR9GDY13tAsEN6pV` is READY for that exact candidate. Main auto-deploys production; deployment completion must be checked against the resulting merge SHA.

Approved scope includes hero-detail UI, campaign preparation/green-tick reserve selection/result routing, and the S+ V2 continuation. Build PASS; latest local suite: 409 tests, 407 PASS and 2 failures due to missing sharp. Earlier 411/414 counts are historical checkpoints. Mobile/Safari and full visual acceptance remain open; fractional-duration mechanics remain REVIEW and must not be rounded. Owner release approval does not close those technical review gates or mark a Ticket Board item DONE.

The promotion merge changes documentation only relative to the approved candidate; runtime/assets retain the approved blob SHAs. Earlier status and no-production statements below are historical.

## L11 browser crop/restart follow-up — `9decbaae`

The handoff branch preview is READY from the latest docs/evidence commit. Runtime Nung P/S1/Ult uses the 12×12 fire-atlas inset; Nung S1 presents one authored target, and both resolve and clean reload clear the dialog/target layer. Mobile/Safari/device and fractional timing remain open; no production promotion.

## L11 crop visual follow-up — `25c3a083`

The first 3×5 crop gutter still exposed small atlas ornaments in a local 126-region contact-sheet review. Widened the source rect inset to 12×12, reviewed all six 21-region sheets, and kept authored art bytes unchanged. S+ suite is 192/192 PASS; the two full-suite image-test failures are the existing missing-`sharp` checkout dependency. Browser/device and fractional-timing gates remain REVIEW.

## L11 scope/crop/restart follow-up — `e1f0b964`

Closed the source crop leak with a 3×5 atlas gutter and narrowed S+ target candidates to the authored scope. Full build/test is **414/414 PASS**; Nung S1 browser Cast shows exactly one target and resolves cleanly. Reload + start leaves one panel/strip and no stale target buttons. Desktop catalog is 42/126 with no horizontal overflow; mobile/Safari/device remains NOT_RUN because the browser has no viewport emulation. Fractional durations remain REVIEW; main/production unchanged.

Evidence: [scope/crop/restart](qa/L11-SPLUS-PROFILES/continuation-scope-crop-restart-20260908.json). Current status stays REVIEW / IN_PROGRESS.

## L11 latest checkpoint — 4a79095

Final source build/tests411/411; Vercel preview READY; Chrome battle15 rounds/139 actions/1649 events. Fixed browser-only pointer input bug. Crop/timing/target-picker/restart/device acceptance remains open; main unchanged. See [continuation](L11-CONTINUATION-2026-09-08.md).


## 2026-09-08 — L11 continuation · REVIEW / IN_PROGRESS

Continued from b6a2ae2 on the handoff branch; V2 handlers, live popup lifetime and source bridge corrected. Full build + 411/411 tests pass. Browser/126 crops, fractional timing and device gates remain open; no production V2 promotion. Details and actual evidence: [L11-CONTINUATION-2026-09-08.md](L11-CONTINUATION-2026-09-08.md).



## 2026-09-08 — L10-SPLUS42 · REVIEW / IN_PROGRESS

Hồ sơ 42 tướng S+ và 42 icon của chủ dự án đã được chuyển thành catalog 6×7, 42 nội tại, 42 Kỹ năng 1, 42 Ultimate, status owner và bridge vào scheduler trận hiện có. Contract: [SPLUS42-COMBAT-CONTRACT.md](SPLUS42-COMBAT-CONTRACT.md). Trang production: [chọn 42 tướng để thử cơ chế](https://luc-than.vercel.app/splus-lab.html); mỗi tướng mở trận 6v6 thật tại `/battle.html?qaSplus42=<hero_id>`.

- Baseline upstream: `d3ee56cd1391208ae262652b383e5b7d443308c7`. Code chính: `2314c2ef522e5ad1b5a88ee7cc058a0a36b87d89`; code cuối sau browser QA: `889426acac6d3d860b3f945131969d93d8ce3107`. Đã push fast-forward lên main. Không làm lại L04b; không đổi seed/reward/save migration/roster sở hữu/art/audio cũ.
- Source/build owner: `src/domain/hero/splus-*.mjs`, `src/domain/combat/splus-mechanics.mjs`, `src/runtime/splus-battle-bridge.js`, `scripts/splus-runtime-v1.mjs`, `scripts/build-static.mjs`, `splus-lab.html`. HUD theo mục tiêu có nguồn, tên ấn, tầng, charge và thời hạn. Art mới chưa có: thẻ số/tên tạm, 42 icon manifest chưa có file ảnh; không coi art integrated.
- RED thật: 9 test đầu thiếu resolver; kit regression bắt miễn tử Cửu Triều, giáp Kén và splash khi kết liễu; browser follow-up bắt fixture chiếm chỗ tanker. GREEN cuối: **133 test S+**, combined focused+legacy **151 PASS / 0 FAIL**. 84 skill effects được kiểm bằng hành vi; source/bundle factory parity và không thêm scheduler. REFACTOR dùng chung factory, gom floater nhiều hit và ưu tiên vị trí tanker khi xếp fixture.
- `npm test` và `npm run build` local đã chạy, BLOCKED tại `asset-sources/luc-anh/idle-rgba-v1-atlas.webp.part01`; partial compile còn thiếu atlas Đinh Lôi. Targeted adapter compile PASS, không gọi là full build. Local Chrome `127.0.0.1:4173` bị `net::ERR_BLOCKED_BY_CLIENT`.
- Vercel full-source build **READY**, deployment `dpl_32S8AqbZtK3mtQ1nBacTKsj5Wpgz`, alias production đã gán. Embedded battle sync **1,077,714 bytes**; build hoàn tất 5 giây. Truy vấn runtime errors 1 giờ: **0**. [Machine deployment evidence](qa/L10-SPLUS42/vercel-code-deployment.json).
- Chrome production trên code cuối: **6/6 trận kết thúc, 951 hành động, 9,718 event, đủ 42 hero actor**, HP hữu hạn, slot tướng sống duy nhất, app-origin errors **0**. Mãng Xà kết thúc hiệp 13, năm trận còn lại đúng giới hạn hiệp 15. Lọc catalog đủ 7/hệ và 6 healer. Không khẳng định browser đã cast đủ 84 skill hoặc full speed/replay parity. [Machine battle evidence](qa/L10-SPLUS42/production-six-elements.json).
- Luồng thường: roster chuẩn bị 12 tướng, không có HUD S+, trận đầu thắng hiệp 2 / 16 hành động; Xác nhận xử lý kết quả và chuyển tới BOSS kế tiếp. Về Thành Chính chưa được xác minh riêng; không kết luận lỗi từ snapshot ngay sau click. [Legacy/catalog evidence](qa/L10-SPLUS42/production-legacy-and-catalog.json).
- Device capabilities `[]`; Ticket Board/claim/lease/lock, doctor/smoke, agent-browser/game-dev CLI không khả dụng. Chủ dự án đã cho phép tiếp tục source/test khi thiếu board; không giả claim. Workflow vibe-lab run `20260907-205925-epmcgpc`; trace và RED/GREEN log ở `docs/qa/L10-SPLUS42/`.
- Các hệ số/duration thiếu trong hồ sơ là **review defaults**, được liệt kê trong contract; chưa chốt balance hoặc khả năng vượt Tháp Nguyên Tố. Tổng ticket giữ **REVIEW / IN_PROGRESS**, không DONE/MERGED.

Bàn giao tiếp: review các mặc định còn thiếu, nhập atlas 42 tướng và 42 icon alpha do chủ dự án cung cấp, rồi nối chính sách mở/sở hữu tướng được duyệt. Khi backend có, chạy device + browser speed/replay matrix, kiểm riêng return navigation L04a và cập nhật Ticket Board. `tests/results/latest.md` và `docs/qa/L10-SPLUS42/evidence.json` là điểm vào evidence; phần dưới giữ lịch sử các lát cắt trước.

## 2026-09-07 — L04-A2 stale draft revision runtime wiring

- `scripts/return-context-v1.mjs` now reads the live `P.revision` when capturing a hero-detail return context and supplies it to both navigation and post-render resolution.
- RED was a real build-owner assertion failure; GREEN/REFACTOR focused L04 suite is `19/19 PASS` with syntax and diff checks passing.
- This slice changes only return-context lifecycle behavior. No seed, reward, balance, save migration, roster, art, audio, gameplay rule or dist-only change.
- Code commit `6e1bb9c28538ee65355f59f8bf6601b9934807d2`; Vercel
  `dpl_BkWWPdV3GGfwurfk3fSeY2hfMmYb` is READY and runtime errors are `0`.

## 2026-09-07 — L04-A2 hero-detail route/back viewport surface

- Added explicit `100vh`/`100dvh` sizing to the source-owned state roster portal;
  the fix keeps the single grid scroll owner and avoids new document-level route
  listeners.
- TDD evidence: RED was a real missing-height contract; GREEN route test `1/1`;
  REFACTOR focused route/roster/return-context/roster-plan `23/23 PASS` plus
  syntax and diff checks.
- Production Chrome now passes Ông Phở card → detail → back with one visible
  roster root, 12 cards and the selected card retained; app-origin errors `0`.
- Code commit `935a472c111b3d4096307cc5a95c434ee7bc9b1f`; Vercel
  `dpl_AspyJaphzeGFtuqNeFw7KwH5Rana` is READY. Device/Ticket Board/full local
  asset harness blockers remain; keep `REVIEW / IN_PROGRESS`.
- Chrome alias smoke: campaign and roster roots each `1` and visible, 12 roster
  cards, app-origin errors `0`; hero-card → detail was unstable and is not a
  PASS claim. Device capabilities are `[]`.
- Ticket remains `REVIEW / IN_PROGRESS`; Ticket Board, complete local asset
  checkout, doctor/smoke, archive and hero-detail route gates remain open.

## 2026-09-07 — L04b completed scene timer cleanup

- Source-owned `trackTimeout` now removes its one-shot disposer after the callback, preventing completed timer registrations from accumulating between campaign activations.
- RED was a real `pending=1` failure; GREEN/REFACTOR focused L04 suite is `18/18 PASS` with syntax checks passing.
- Code commit `e37c6df342e912a3c8ef15ac2ad5ed152547db21`; Vercel deployment `dpl_8ZUUaBWq4z4yd58Br8piF7UNN68N` is READY and runtime errors are 0.
- Production Chrome re-entry passed 20 Tướng → Chinh chiến rounds with one visible roster root and one visible campaign root. Device/Ticket Board/local complete-harness gates remain open; status stays REVIEW / IN_PROGRESS.
- No seed, reward, balance, save migration, roster, art, audio, gameplay rule or dist-only change.

## 2026-09-07 — L05c-f semantic impact-case coverage

- Added source-owned `impactTypeCoverage` counts and `impactCaseCoverage` flags for damage, heal, DoT, status and multi-hit impacts.
- RED recorded 3 focused failures; GREEN `10/10 PASS`; full combat regression `39/39 PASS`; syntax checks pass.
- Production deployment `dpl_6Zu9TgEAKBcgwAxWcLz9KQRSxZXy` is READY. Chrome fixture finished `28/81/219`, all semantic cases true, impact snapshots `219/219`, final snapshots `28/28`, `gaps=[]`.
- Evidence-only observer change; no seed, reward, balance, save migration, roster, art, audio or dist change. Status remains REVIEW / IN_PROGRESS.

## 2026-09-07 — L05c-d explicit final action snapshot

- Added source-owned `finalSnapshot` and `finalSnapshotBoundary=resolveAction.complete` to combat observation; report closes the final-action gap only with complete action coverage.
- Added boundary-missing regression and parity drift coverage; focused combat regression is `39/39 PASS` after RED → GREEN → REFACTOR.
- Production deployment `dpl_DZtRfRZGyWeDUnhxtQcVjn2GZAnZ` is READY. Chrome 1×/2× both finish `28/81/219`, final snapshots `28/28`, fingerprint `282374be`.
- Per-impact/device/Ticket Board/archive/game-dev blockers remain explicit; status stays REVIEW. No seed, reward, balance, save, roster, art or audio changes.

## 2026-09-07 — L05c-c round cap and replay/speed parity

- Added parity schema/projection/digest over full rule outcomes while ignoring session identity and presentation speed.
- Added source-owned opt-in `l05c-round-cap` browser fixture with terminal completion metadata and no action beyond round 15.
- Fixed fixture terminal handling so native early win/loss still works, then added a query-only sentinel to keep the cap fixture alive through round 15 without changing live/default combat.
- Verified `37/37` focused tests, source/build-owner syntax, inline payload compile, Vercel `READY`, production cap evidence and valid 1×/2× parity (`0757b35e`).
- Status remains `REVIEW`; next gate is device QA. No gameplay data, save migration, reward, roster, art or audio changes.

## L05c-b — Direct Combat Boundary Evidence (07/09/2026)

- Nối capture before/after ở build-owner runtime cho action-cost, `tickStatuses` DoT/heal/control/expired và metadata effect phase; report có coverage boundary và multi-hit counts.
- Commit [005dc3a](https://github.com/bktimmy247/luc-than/commit/005dc3a09661589ff7b96b6b7402212b1a26581e). Focused suite **34/34 pass**; Vercel production READY; Chrome fixture finished 28 action/81 result/219 impact, thấy burn DoT, regen/direct heal và 5 action multi-hit.
- Trạng thái **REVIEW**; report còn hai gap cũ, round cap 15/full replay/speed parity/device còn mở. Giữ `SOURCE_NOT_AVAILABLE` và `TICKET_BOARD_NOT_AVAILABLE` trung thực.


## v3.26.0 — Lục Ảnh Golden Complete
- Tích hợp Lục Ảnh thành Golden Character hoàn chỉnh: card/avatar/master, hero-detail Idle, Basic/Projectile/Impact, Skill 1, Ultimate, Hit, Run, Fall.
- Skill 1 `Kéo Đèn Lục Ảnh`: VFX hình nhân tại đủ 6 vị trí địch, giảm 20% Tốc trong 2 lượt.
- Ultimate `Độc Vân Phủ Thế`: VFX độc vân render x3 phủ toàn đội địch, gây Độc 3 lượt, mỗi lượt 6% HP tối đa.
- Chỉ dùng đúng 2 voice Lục Ảnh: mở giao diện tướng và Ultimate.
- Định tuyến 3 BGM mới: sảnh/tính năng, combat, và vượt ải-vượt tháp.
- `npm test`: 29/29 PASS; `npm run build`: PASS. Visual browser QA chưa đánh dấu PASS.
## v3.25.5 — Đình Lôi Starter Squad + Runtime Asset Package

- Kept the full `assets/` runtime package in the static preview build so the new QA package carries Đình Lôi's authored atlases and all battle/result assets.
- Moved Đình Lôi into the default 6v6 starter lineup for new saves: front row now opens with Ông Phở / Đình Lôi / Cô Đào Gánh Hội.
- Added a one-time save migration that injects Đình Lôi into older preview saves when he is still absent, replacing `phong_tu` first and otherwise preserving a 6-slot team safely.
- Preserved the v3.25.4 reference-combat spacing adapter so Đình Lôi still advances and casts using the readable game-mẫu lane distance rules.


## v3.25.4 — Đình Lôi Reference Spacing QA Patch

- Fixed `referenceCombatAnchor` for Đình Lôi so Basic no longer holds a fixed 205 px gap before the target. The release anchor now clamps to a readable reference-style standoff of 76–112 px, derived from target distance.
- Fixed support/ultimate cast anchoring so Đình Lôi no longer moves to an off-screen `x = ±42` lane. Skill and Ultimate now move from the base slot into a safe team combat line and keep `y` on the original lane.
- Basic approach now uses the standard `TIMING.approach` duration so the advance to strike distance is visible at runtime; Skill/Ultimate use a capped cast-lane move.
- Added regression coverage for the new reference spacing adapter and kept the authored impact/damage/return-home choreography intact.

# Changelog

## v3.24.7 — Official Roster 12 Runtime

- Đưa 12 tướng chính thức từ Ông Phở đến Tố Điệp vào dữ liệu runtime; khóa đúng tên, hệ, vai trò, chỉ số, Skill 1 và Ultimate, không tự thêm nội tại cho các tướng chưa có chuẩn passive chung.
- Hồ sơ mới và hồ sơ cũ được migrate để sở hữu đủ 12 tướng; đội mặc định dùng 6 tướng đầu và 6 tướng còn lại có thể thay trong kho đội hình/dự bị.
- Đồ Giám và pool chiêu mộ chính chỉ hiển thị roster Hồn Việt đã khóa, không lẫn roster prototype cũ.
- Thêm chế độ kiểm thử `?qa=roster12`: chia toàn bộ 12 tướng thành hai đội 6v6, tự chạy combat nhanh tới Victory/Defeat và dùng MVP động của trận.
- Đồng bộ lại `battle.html` vào engine nhúng trong `index.html`; thêm regression test chặn hai bản engine lệch byte.
- Runtime visual/animation Golden mới hoàn chỉnh cho Ông Phở và Thầy Mo; 10 tướng còn lại mới đạt tầng gameplay data/logic, chưa được tuyên bố hoàn thiện animation.

## v3.24.6 — Result Flow Runtime Repair

- Sửa hai khối CSS/JavaScript Victory V6 + Defeat V4 bị đóng gói với ký tự `\\n` dạng chữ làm trình duyệt không parse được result integration.
- Khóa package version theo đúng build mới và bổ sung regression test cho cú pháp inline script, MVP động, chuỗi Victory Run → Idle, Defeat Fall và các route phục hồi.
- Giữ nguyên campaign source-of-truth: trận 6v6 độc lập, tối đa 15 hiệp, thắng nối ải kế tiếp và thua dừng chuỗi.
- Visual/runtime browser QA chưa được đánh dấu PASS khi chưa có trình duyệt khả dụng để chụp và tương tác thật.

## v3.24.4 — Continuous Chinh Chiến (WIP, chưa đóng gói)

- Bỏ danh sách chọn 6 chương/ải khỏi đường chơi chính; màn Chinh Chiến chỉ hiện đúng nhiệm vụ hiện tại.
- Thắng trận và bấm `Tiếp tục` trên kết quả sẽ tự mở nhiệm vụ kế tiếp, không quay về bắt người chơi chọn lại.
- Kết thúc chương tự mở chương tiếp theo; mỗi nhiệm vụ vẫn trừ thể lực độc lập và dùng đội hình hiện tại.
- Khi thua mới dừng tuyến, hiển thị lối `Thử lại`, `Đổi đội hình` hoặc `Tăng lực chiến`.
- Giữ nguyên combat 6v6, giới hạn 15 hiệp và phân xử theo HP còn lại; không thêm wave hay quân tiếp viện nội trận.

## v3.24.3 — Large icon upscale and hub swap (WIP, chưa đóng gói)

- Upscale/sharpen bộ icon menu alpha lên 2× và tăng kích thước hiển thị hai bên để silhouette đọc rõ trên mobile lẫn desktop.
- Hoán đổi đúng ngữ nghĩa bố cục: `Đấu Trường` vào địa danh trung tâm trước đây là `Bang Hội`; `Bang Hội` vào vị trí icon đấu trường bên phải.
- Giữ icon hai bên nền trong suốt; chỉ nhãn địa danh trên công trình và dock điều hướng có nền riêng.

## v3.24.2 — Transparent icon and crisp hub pass (WIP, chưa đóng gói)

- Đưa icon chức năng hai bên về asset alpha lớn, đặt trực tiếp trên nền cảnh như game mẫu; bỏ toàn bộ thanh nền đen quanh icon.
- Chỉ giữ nhãn nền tối cho các địa danh gắn với công trình trung tâm; dock dưới là dải điều hướng độc lập, không bị hiểu là một phần của ngôi nhà.
- Gỡ lớp phủ toàn màn làm giảm độ nét, sharpen lại tiền cảnh cổng/bậc thang và giữ công trình trung tâm sắc nét.

## v3.24.1 — Hub depth pass (WIP, chưa đóng gói)

- Tách tiền cảnh cổng đá, mái hiên, đèn lồng và bậc thang thành PNG RGBA riêng; đặt đúng trục giữa để tạo occlusion rõ với công trình phía sau.
- Thêm bóng tiếp xúc, đổ bóng mềm và parallax rất nhẹ cho lớp tiền cảnh; giữ nguyên khoảng thở bầu trời, nhãn chức năng hai bên và dock năm nút tròn.
- Giữ kích thước nền 2048×3072, không quay lại khung cổng bao quanh màn hình.

## v3.24.0 — Reference hub composition (WIP, chưa đóng gói)

- Thay lớp cổng/khung bao quanh bằng một quần thể kiến trúc Việt Nam nổi, đặt cân giữa màn hình trên nền trời xanh và mây trắng.
- Đổi các chức năng hai bên thành nhãn nổi tối trong suốt có icon nhỏ, bám đúng nhịp bố cục của game mẫu nhưng giữ tên và asset Hồn Việt.
- Đổi dock dưới thành khay tối mềm với năm nút tròn nổi, có co nút/vòng sáng khi ấn.
- Bỏ thẻ nhiệm vụ lớn khỏi sảnh; đường vào Chinh chiến nằm ở dock như game mẫu. Dấu cộng tài nguyên vẫn dẫn thẳng tới hoạt động tương ứng.

## v3.23.9 — Vietnamese hub architecture frame (WIP, chưa đóng gói)

- Thêm lớp cổng/lầu chợ Việt Nam trong suốt làm kiến trúc đỡ nhóm chức năng hai bên, giữ hở lối đi trung tâm.
- Tăng độ nổi của icon bằng bóng tiếp xúc và tách icon khỏi nền cảnh thay vì phủ hộp UI.
- Thêm dấu `+` cho vàng/ngọc/thể lực; chạm hoặc dùng bàn phím sẽ mở Chinh chiến/Lịch Luyện để kiếm tài nguyên.

## v3.23.8 — Hub reference cleanup (WIP, chưa đóng gói)

- Gỡ toàn bộ lock glyph/placeholder đen khỏi icon Hub; trạng thái khóa chỉ còn là giảm nhẹ độ bão hòa.
- Thay emoji tiền/ngọc/thể lực bằng icon vector màu sạch, không phụ thuộc font emoji của thiết bị.
- Bỏ các khối hộp phủ quanh HUD tài nguyên, nhiệm vụ chính và dock dưới; icon/CTA đứng trực tiếp trên nền minh họa như reference.

## v3.23.7 — Direct hub entry (WIP, chưa đóng gói)

- Bỏ popup “Sảnh Hồn Việt” khi mở game.
- Mở thẳng giao diện sảnh, giữ nguyên dock và các CTA điều hướng trong sảnh.
- Xóa handler onboarding cũ để không còn lớp phủ làm mờ nền hoặc chặn thao tác.

## v3.23.6 — Reference loop cleanup (WIP, chưa đóng gói)

- Làm sạch onboarding và kết quả để đường chơi chính không chen lời dẫn chuyện.
- Giữ nguyên map → Khiêu chiến → trận tự động → kết quả → map; chữ chiến thắng/thất bại lấy đúng cấu hình của encounter.
- Nhánh Chinh chiến im lặng phần thư/nhật ký/chat cốt truyện; dock chính giữ đúng 5 điểm chạm: Thành Chính, Tướng, Trợ trận, Lịch Luyện, Chinh chiến.

## v3.23.5 — Reference campaign loop (WIP, chưa đóng gói)

- Đưa Chiến Dịch về đúng nhịp map → Khiêu chiến → một encounter 6v6 tự động → kết quả → quay lại map; mỗi lần chạm chỉ chạy một ải, không tự nối nhiều trận.
- Mọi ải campaign dùng luật 15 hiệp: loại khi một phe bị quét; nếu còn cả hai bên sau hiệp 15 thì xét tổng HP, tỉ lệ HP, số tướng sống và hòa tuyệt đối thuộc phe người chơi.
- Gỡ route buff khỏi đường chơi chính để chỉ đội hình/tướng quyết định kết quả; route/lore vẫn là lớp phụ không chặn CTA.
- Thêm dock điều hướng dưới chiến trường theo bố cục game mẫu (×3, tua nhanh, Thành Chính, Tướng, Trợ trận, Lịch Luyện, Chinh chiến), có message bridge an toàn về shell.

## Reference Parity Contract — toàn bộ UI/UX và logic (đang sản xuất)

- Khóa ba câu hỏi duyệt bắt buộc cho mọi chi tiết: đẹp độc lập, đúng toàn cảnh game mẫu và đúng bản sắc Mộng Giới.
- Thêm hệ chấm 7 trục: bố cục, tỷ lệ, hình ảnh, màu/sáng, phản hồi, luồng logic và bản sắc.
- Hủy tiêu chuẩn icon huy hiệu tròn cũ; cấm fallback sai nghĩa và cấm trùng chức năng.
- Chốt thứ tự rebuild toàn game từ global shell → Hub → Tướng → Trận Hình → Chiến Dịch → Gọi Mộng → tài nguyên → mode → xã hội → combat/kết quả.
- Chưa đóng gói; mọi evidence cũ chỉ có giá trị cho phạm vi đã quay và không đại diện toàn game.

## v3.23.1 — Visual Rebuild (WIP, chưa đóng gói)

- Tạo master visual Hub Hồn Việt mới và tách thành bốn layer runtime độc lập.
- Thêm parallax theo pointer với bốn cấp chiều sâu và fallback reduced-motion.
- Chroma-key/despill ba lớp alpha; loại bản sinh caro giả.
- Tạo asset pack 15 icon menu, tách thành PNG alpha 256×256 và nối 14 icon vào Hub.
- Thêm phản hồi chạm thống nhất cho icon: ngay khi ấn xuống vòng sáng bật đồng thời icon co; thả tay vòng sáng tắt ra ngoài, icon hồi kích thước rồi mới điều hướng sau 135ms.
- Loại đường dẫn dock cũ không tồn tại; dùng asset sạch hiện có làm fallback tạm để runtime không hiện biểu tượng ảnh hỏng trong giai đoạn WIP.
- Giữ trạng thái WIP; chưa release/đóng ZIP trước khi hoàn thành visual system và QA runtime.

## v3.23.0

- Tái cấu trúc sảnh thành ba địa danh trung tâm: Chợ Mộng, Bang Hội, Mộng Giới; bỏ các lối vào trùng nhau.
- Chuẩn hóa dock dưới thành năm mục và dọn bớt tiện ích phụ gây nặng giao diện.
- Thêm bảng tổng sát thương, tổng trị liệu hoặc tổng hiệu quả sau từng hành động; tính cả đánh lan và đòn nối.
- Đổi lời kêu gọi sau kết quả thành “Tiếp tục hành trình”, tránh ngụ ý nhiều wave trong cùng trận.
- Nâng build tag lên `HV-MG-3.23.0-PLAYER-JOURNEY-CORE`.

## v3.22.0

- Bỏ wave viện binh nội trận.
- Thêm giới hạn và phân xử 15 hiệp.
- Đổi HUD từ `LƯỢT` sang `HIỆP x/15`.
- Thêm lý do phân xử vào kết quả trận.
- Thêm transition con dấu đỏ khi kết thúc chương.
- Tích hợp animation con dấu do anh cung cấp: crop bỏ dấu góc, tăng tốc còn 2,25 giây, chroma-key thành APNG alpha và giữ CSS fallback.
- Cập nhật build tag.

## v3.24.5 — Victory V6 / Defeat V4 integration
- Integrated approved Victory V6 and Defeat V4 presentation into battle result flow.
- Result MVP is resolved dynamically from the player battle snapshot (damage, then kills) and name/stats are not hardcoded.
- Victory preserves Run -> Idle presentation using the actual MVP art rendered from the game's hero atlas.
- Defeat preserves one-way fall presentation and uses the actual MVP art.
- Defeat recovery icons are actionable routes: daily, heroes, summon, forge.
- Campaign result publishing remains the existing v3.24.4 source-of-truth.
- `npm test`: 4/4 PASS. `npm run build`: UNVERIFIED/BLOCKED because node_modules/vite is not installed in this source package/environment.

## v3.24.6 — L05c round-cap and full replay parity evidence (REVIEW)

- Exposed the authored combat fixture seed in `replayParity`, next to the
  existing full-replay-rule-outcome fingerprint, so speed parity is machine
  auditable without changing gameplay.
- RED: missing seed assertion; GREEN: L05c focused test `4/4 PASS`;
  REFACTOR: full combat suite `39/39 PASS`, syntax and diff checks pass.
- Production 1×/2× Chrome evidence: same seed `l05a-production-seed`, same
  fingerprint `86267582`, `93` actions, `644` impacts, round cap `15`, no
  round beyond cap, empty gaps, and visible `Khải hoàn` at `HIỆP 15/15`.
- Code commit `1a74d11bda0ce5add50d498f2b9d659f7a0f91ee`; Vercel deployment
  `dpl_32eET1QCRjaw17tDTzQh9xXsxdDU` READY; runtime-error query empty.
- Remains WIP/REVIEW pending device backend, Ticket Board, complete local
  asset harness and other previously recorded environment gates.

## v3.24.7 — L04b preparation timer scope (REVIEW)

- Centralized the existing campaign balance-refresh interval in
  `trackSceneTimer()` and registered it with the campaign activation lifetime
  for home, preparation and visibility-resume paths.
- RED: focused source contract failed `5 pass / 1 fail`; GREEN: `6/6 PASS`;
  REFACTOR: focused scene/route checks `11/11 PASS`, syntax and diff checks
  pass.
- Code commit `5bea38657178c70b39ddce55f3d1866242940dbb`; Vercel
  `dpl_A4rM7BwWDW6xzqzM6iHyjCvuf5VB` READY; embedded battle payload `952395`
  bytes; selected runtime errors `0`.
- Chrome production semantic smoke: 10 preparation open/cancel/re-entry
  cycles, one campaign root at end, stamina unchanged at `120/120`, and zero
  app-origin errors. Machine evidence:
  `docs/qa/L04b/l04b-preparation-timer-scope.json`.
- Remains WIP/REVIEW pending responsive/Safari device backend, Ticket Board,
  complete local asset harness, archive, doctor/smoke and game-dev gates.

## v3.24.8 — L03c save-failure fault injection (REVIEW)

- Added a QA-only one-shot `persist()` fault to the existing full-access bridge;
  it requires `qa=unlock-all` and is armed by `qaPersistFail=once|1|true` or
  the visible `Arm lỗi lưu` control. The normal route has no injected control.
- RED: `1 failure / 1 pass` on the baseline. GREEN: focused QA + transaction
  checks `9/9 PASS`. REFACTOR: changed-source syntax and `git diff --check`
  pass. No gameplay, seed, reward, balance, save migration, roster, art or
  audio behavior changed.
- Code commit `f99165d77d88be9f31c76569e7e9b01acdc943e0`; Vercel
  `dpl_9vxdxR6mwe5TXfhwF13epAZ489hP` READY; embedded battle `952395` bytes;
  selected runtime errors `0`.
- Chrome production: armed first quest claim kept `1/1`, `Nhận` enabled and
  gems `820` while showing `Lỗi lưu: đã mô phỏng`; retry committed to `840`,
  showed `HOÀN THÀNH VIỆC VẶT` and disabled `✓`. QA reload restored `820` and
  `0/1`; normal URL exposed no QA controls; app-origin errors `0`.
- Remains WIP/REVIEW pending device backend, Ticket Board, complete local asset
  harness, archive, doctor/smoke and game-dev gates. Evidence:
  `docs/qa/L03c/l03c-save-failure-browser.json`.

## v3.24.9 — L04b campaign lifecycle diagnostics (REVIEW)

- Added QA-only campaign scene diagnostics behind `?qaL04b=scene-lifetime`,
  including one-root/visibility, activation/scope generation, pending
  resources, timer/RAF/ResizeObserver state and image-cache counts. A DOM
  mirror makes the opt-in snapshot readable by the browser evidence controller;
  normal URLs remain unchanged.
- Code chain: `5979d493` → `eae7b4f1` → `7b1f2d6c` → `4f8511bd`. RED: two
  real baseline failures; GREEN: `2/2 PASS`; REFACTOR: `32/32 PASS`, syntax
  and `git diff --check` pass. No gameplay/economy/save/roster/art/audio rule
  changes.
- Vercel `dpl_C4J7JGkqBB5PHjy4BZ6L8aZDiDXM` READY; embedded battle
  `952395` bytes; selected runtime errors `0`.
- Chrome production: normal route had no QA snapshot; active snapshot stayed
  at one root and stable resources for 12 re-entry loops; exit disposed to
  zero activation resources; app-origin errors `0`. Evidence:
  `docs/qa/L04b/l04b-scene-lifetime-diagnostics.json`.
- Remains WIP/REVIEW pending device backend, Ticket Board/boot, complete local
  asset harness, archive, doctor/smoke and game-dev gates.


## Historical main handoff additions (03d4fdf)

## 2026-09-08 — Bàn giao L11 cho Luna: REVIEW / IN_PROGRESS

Chủ dự án yêu cầu chốt tiến độ trong lúc triển khai hồ sơ V2 và 126 nút chiêu. Source đang làm được lưu ở [handoff/l11-splus-profiles-v2-20260908](https://github.com/bktimmy247/luc-than/tree/handoff/l11-splus-profiles-v2-20260908), commit [`b6a2ae2`](https://github.com/bktimmy247/luc-than/commit/b6a2ae20a9b1b3071a8f5263740312e9d1465b04). Main nhận tài liệu/evidence; combat V2 chưa phát hành production.

[Bàn giao L11 đầy đủ](LUNA-HANDOFF-SPLUS-PROFILES-2026-09-08.md) là điểm bắt đầu mới nhất. Đã nhập 42 hồ sơ/126 chiêu, tạo 6 atlas ×21 vùng nút và viết UI giới thiệu/popup/bridge; resolver mới đồng bộ một phần. **23 test mới: 17 đạt, 6 fail; bộ S+ cũ trên WIP: 117/133 đạt, 16 fail; syntax: 17/17 đạt.** `npm test` dừng ở build do checkout local thiếu part01 atlas Lục Ảnh; GitHub đã xác nhận file gốc còn đủ. Browser/device V2 chưa chạy, REFACTOR chưa xong.

Tiếp tục sáu handler Cơ Trọng, Tiêu Hồn, Trầm Châu, Tuệ Y, Khaos, Hồi Ảnh; sau đó audit đủ84 S1/Ult và các passive theo hồ sơ mới. Không hiểu 6 fail là toàn bộ việc còn thiếu. [Machine checkpoint](qa/L11-SPLUS-PROFILES/handoff-checkpoint.json) và [log test](qa/L11-SPLUS-PROFILES/handoff-targeted.tap) ghi trạng thái thực. Ticket Board/claim-lock, doctor/smoke/boot và device backend vẫn thiếu; không giả claim, PASS, DONE hoặc MERGED.

Checkpoint WIP: 42 profiles +126 skill definitions/art prompts; 6 atlas PNG/WebP; catalog/details/popup UI và bridge; sửa common combat hooks, lưu tests RED/partial GREEN. Bàn giao theo yêu cầu owner trước khi handlers V2 và runtime QA hoàn tất. Source commit nằm trên nhánh handoff, không phải code release main.

