# Thao tác tay trong trận (kế hoạch #543 việc 0.3)

Mục đích: liệt kê mọi thứ người chơi tác động được vào trận ngoài đội hình và hạt giống. Đây là danh sách "input" giai đoạn 3 phải ghi lại và kiểm. Không sửa code.

Số dòng là của `battle.html` / `index.html` trên nhánh `feat/anti-cheat-p0-p1` (gốc main `4fd30919`), có thể lệch vài dòng; tìm lại bằng tên hàm.

Cột "Replay": replay là `core.serializeReplay(session)` (`streamlineReplay`, battle.html ~dòng 17940) gồm `seed, winner, reason, counters, rounds[].moves[].actions[] {actorId, action, kind, targetId, results, rngCalls}, events`. Replay ghi **kết quả** từng hành động (ai đánh ai, chiêu gì) nhưng **không** ghi hành động đó do người bấm hay do Tự động chọn, và không ghi các lệnh chiến thuật bên dưới như một input riêng.

| Thao tác | Hàm xử lý (battle.html) | Ảnh hưởng | Đã ghi vào replay chưa |
|---|---|---|---|
| Chọn hành động (đánh thường / chiêu / tuyệt kỹ) ở lượt tướng mình khi tắt Tự động | `splusInspectAction(action, button)` ~4797, nút `dom.actionButtons` ~17089 | Luật: quyết định chiêu dùng | Gián tiếp: `move.skillId`/`action.action` có, không đánh dấu là input tay |
| Chọn mục tiêu | `selectTarget(unitId)` ~11394 (gọi `performAction` ~12672), nút đơn vị ~10987 | Luật: quyết định mục tiêu | Gián tiếp: `action.targetId` có, không đánh dấu là input tay |
| Bật/tắt Tự động | `toggleAuto()` ~15209, `dom.autoButton` ~17071, `state.auto` | Luật: khi tắt, người chơi chọn thay AI (`__hvRunAiTurn`) | Chưa |
| Tốc độ x1/x2/x3 | `cycleSpeed()` ~15229, `#speedButton`, `#embeddedSpeedBadge` ~17078 | Chỉ hiển thị (nhịp hoạt ảnh); đo ở việc 0.1: chơi x3 cho cùng kết quả với bỏ qua | Chưa (không cần nếu đúng là chỉ hiển thị) |
| Bỏ qua trận | `__hvRequestBattleSkip()` ~10660, `#embeddedSkipButton` ~17079 | Chỉ hiển thị + bật `state.auto=true`; luật vẫn chạy. Nếu người chơi đang điều khiển tay thì phần còn lại do AI đánh | Chưa (`state.instantSkip`) |
| Lệnh chiến thuật (Battle Orders) | `useBattleOrder(orderId)` ~10899 | Luật | Chưa (có trong payload kết quả `battleOrders.used`, không trong replay) |
| Gọi hỗ trợ | `useSupportCall()` ~10268, `dom.supportCallButton` ~15207 | Luật | Chưa (payload `supportCall.history`) |
| Bẻ nhịp (Momentum Break) | `useMomentumBreak()` ~10846, ~17059 | Luật | Chưa (payload `momentum`) |
| Tài nguyên chiến đấu (Ý chí) | `useCombatResource(id)` ~10860, `dom.combatResourceActions` ~17060 | Luật | Chưa (payload `combatResources.history`) |
| Vật thể chiến trường | `useBattlefieldInteractable()` ~10878, ~17061 | Luật | Chưa (payload `battlefieldInteractables.history`) |
| Rẽ nhánh kế hoạch | `usePlanBranch(planId)` ~11118, ~11061 | Luật | Chưa (payload `planBranches`) |
| Nghi binh / double bluff / read-lock / counter-memory / memory-reset / commitment payoff | `usePlanFeint` ~11103, `useDoubleBluff` ~11104, `useReadLockResponse` ~11111, `useCounterMemorySeed` ~11108, `useMemoryResetGambit` ~11107, `useCommitmentPayoff` ~11113; nút ~11074-11079 | Luật | Chưa (payload `planFeints`, `bluffDetection`) |
| Hồi phục kế hoạch | `usePlanRecovery(id)` ~11128, ~17062 | Luật | Chưa (payload `planRecoveries`) |
| Âm thanh | `toggleSound()` ~15241, `dom.soundButton` ~17073; `document` `pointerdown` ~4071 chỉ mở AudioContext | Chỉ hiển thị | Không cần |
| Thoát trận | `dom.exitBattleButton` ~17082 (`splusReset`) | Bỏ trận, không có kết quả | Không áp dụng |
| Đánh lại khi thua | `#defeatRetry` ~17069 → `beginBattle()` ~14681 | Trận mới | Không áp dụng |
| Các nút màn kết quả (`resultReveal`, `victoryReport`, `rewardReport`, `rewardContinue`, `restartButton`, `[data-ref-nav]`) | ~17063-17074, `continueFromBattleResult` ~14899 | Chỉ hiển thị / điều hướng sau trận | Không áp dụng |

## Message từ trang chủ (index.html) gửi vào iframe trận

| Message | Nơi gửi (index.html) | Nơi nhận | Ảnh hưởng |
|---|---|---|---|
| `battle-settlement-error` | `finishIntegratedBattle` ~7386 | `src/ui/result-actions-runtime.js` (bật lại nút kết quả) | Chỉ hiển thị, sau trận |
| `preset-data` | xử lý `battle-preset-apply` ~7447 | Không tìm thấy nơi nhận trong battle.html hiện tại | Đổi `P.tactics`/`P.squad` của bản lưu cho trận SAU, không đổi trận đang đánh |

Cấu hình trận (`dataset.config` của iframe: đội hình, chỉ số, `combatSeed`, `objective`) do trang chủ dựng trước trận; với máy chủ kiểm trận, đó là input cần ký/kiểm, không phải thao tác tay.

## Cờ QA (đọc ở `QA_FLAGS` ~11206)

`qaGod`, `qaUlti`, `qaBoss` đổi luật trận (tướng mình không chết, nạp tuyệt kỹ, boss). Việc 0.4 đã đánh dấu trận có `qaGod`/`qaUlti` (`payload.qa`) và trang chủ không tính thưởng; chỉ chặn ở máy khách.

## Kết luận cho giai đoạn 3

Để máy chủ chạy lại đúng trận có thao tác tay, cần ghi thêm vào replay một luồng input có thứ tự: mỗi lần bật/tắt Tự động, mỗi lựa chọn hành động + mục tiêu khi tắt Tự động, và mỗi lệnh chiến thuật ở bảng trên (kèm lượt/hành động lúc bấm). Tốc độ và bỏ qua chỉ cần ghi nếu kiểm tra tất định cho thấy chúng lệch kết quả.
