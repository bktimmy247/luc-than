# Battle Tutorial v1 — coach-mark 5 bước cho trận đầu tiên

Chủ sở hữu: Nếp (nhánh `feat/nep-battle-tutorial-20261025`).
Trạng thái: chờ owner duyệt trên iPhone thật.

## Vì sao có tính năng này

`battle.html` trước đây không có hướng dẫn nào: người mới vào trận đầu thấy 6 tướng
tự đánh, ba nút ở góc và một dải mục tiêu mà không biết cái nào là gì. Tutorial này
dạy đúng 5 thứ, theo thứ tự người chơi cần biết, rồi thả cho trận chạy.

## Người chơi thấy gì

| Bước | Tiêu đề | Khoanh sáng vào | Nội dung |
|---|---|---|---|
| 1 | Đội hình 6 đấu 6 | dải trên cùng (`.battle-ribbon`) | số tướng sống + hiệp hiện tại, tối đa 15 hiệp |
| 2 | Mục tiêu trận | `#objectiveHud`, lùi về `.feature-pills` | mục tiêu riêng từng ải, quá hạn xét theo HP |
| 3 | Nộ khí và kỹ năng | `#actionButtons` (khi bàn kỹ năng đã hiện) | tích nộ → chạm kỹ năng → chọn mục tiêu; 100 nộ = tuyệt kỹ |
| 4 | Tự động và tốc độ | `.quick-controls` | ◇ Tự động đánh hộ, ›› tăng tốc |
| 5 | Sẵn sàng xuất trận | (thẻ giữa màn hình) | nhắc giữ 1× ở trận đầu |

- Nền tối 4 mảnh quanh vùng khoanh, vòng sáng vàng, thẻ giấy sẫm cùng tông UI game.
- Chạm nền tối hoặc `Tiếp` để sang bước; `Bỏ qua hướng dẫn` để vào trận ngay.
- Bàn phím: `Enter`/`→` tiến, `Esc` bỏ qua.
- Bước nào không tìm thấy phần tử đang hiện (ví dụ bàn kỹ năng ẩn vì đang Tự động)
  thì thẻ tự căn giữa thay vì khoanh sai chỗ.

## Khi nào hiện

- Chỉ **trận đầu tiên** của tài khoản mới: `P.battleTutorial.seen === false`
  (mặc định trong `defaultPlayer()`).
- Save cũ (đã chơi nhiều trận) được `migrateSave()` đánh dấu `seen: true` → không bị
  chèn ngang trận đang chơi.
- Xong hoặc bỏ qua → `battle.html` gửi `battle-tutorial-done` → `index.html` lưu cờ
  và `persist()`. `localStorage` (`hv.battleTutorial.v1`) là đường dự phòng khi mở
  thẳng `battle.html`.
- `?qa=tutorial` mở lại hướng dẫn trên mọi trận và **không** ghi cờ (không làm bẩn
  save của chủ).

## Kiến trúc

```
src/runtime/battle-tutorial-v1.js     IIFE thuần: overlay, spotlight, thẻ, cổng
scripts/battle-tutorial-v1.mjs        patchBattleTutorial() + patchBattleShellUrl()
scripts/build-static.mjs              gọi 2 patch trên ở CUỐI pipeline
index.html                            defaultPlayer / migrateSave / nhận message
```

Vì sao là build patch chứ không sửa thẳng `battle.html`: file là monolith ~670KB và
đang có hàng chục owner patch khác cùng ghi vào. Sửa tay sẽ xung đột với Tôm và với
các anchor phía trên (bài học 25/10: hai agent cùng một working copy làm fail build).

Thứ tự quan trọng:

1. `combat-domain-3q-adapter-v1.mjs` neo nguyên văn dòng `const url = \`battle.html?embedded=1…\``
   để chèn `fixtureSuffix`. Vì vậy **không** sửa dòng đó trong `index.html`; patch của
   tutorial chạy cuối và nối thêm `${tutorialSuffix}` sau khi 3Q đã chạy.
2. `battle-entry-fail-open-v1.mjs` thay `setTimeout(beginBattle, 250)` bằng vòng retry
   `[50,400,1200,2500]`. Cổng tutorial bọc đúng lời gọi bên trong vòng đó.

## Hợp đồng với battle.html

```js
window.__hvBattleTutorial.wanted()        // có phải trận đầu và chưa xử lý?
window.__hvBattleTutorial.show(fn)        // mở hướng dẫn, giữ fn tới khi xong/bỏ qua
window.__hvBattleTutorial.isActive()      // đang mở?
window.__hvBattleTutorial.next() / .skip()
window.__hvBattleTutorial.current()       // id bước đang hiện
```

`battle.html` phải gọi `__hvNotifyBattleReady()` **trước** `show()`: `index.html` còn
phủ tấm "Đang vào trận…" cho tới khi nhận `battle-ready`, nếu không tấm phủ sẽ che
mất hướng dẫn.

Trận chỉ bắt đầu sau khi hướng dẫn đóng — nghĩa là không có chuyện đánh nhau chạy
sau lưng người chơi đang đọc.

## QA

```bash
npm run build
cd dist && python -m http.server 8123 --bind 127.0.0.1
cd C:\lt\tools\pw && set PLAYWRIGHT_BROWSERS_PATH=C:\lt\tools\pw\browsers
node battle-tutorial-shot.mjs     # -> docs/qa/battle-tutorial/step-1..5 + step-6
```

Ảnh QA hiện có: `docs/qa/battle-tutorial/step-1.png` … `step-6-battle-started.png`
(iPhone 13 WebKit, 390×664). Kết quả lần chạy gần nhất: 5/5 bước không lỗi trang,
sau bước 5 trận vào `HIỆP 01/15`, `localStorage` không ghi ở chế độ QA.

## Việc còn lại (owner quyết)

- Chạy thử trên iPhone thật trong luồng index → campaign (iframe + tấm phủ).
- Có muốn hiện lại cho tài khoản cũ (hiện đang bỏ qua) hay không.
- Bản dịch/giọng đọc cho 5 câu chữ — hiện chỉ có chữ.
