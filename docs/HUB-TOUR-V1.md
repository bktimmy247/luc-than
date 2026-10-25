# Thành Chính Tour v1 — bàn tay chỉ nút cho người chơi mới

Người làm: Nếp (nhánh `feat/nep-hub-tour-20261025`).

## Vì sao

Người mới vào sảnh thấy ~25 nút nhưng không biết nút nào làm gì; vào trận rồi mới
giải thích (bản battle tutorial) là quá muộn. Tour này dạy **đúng một đường đi đầu
tiên**, bằng **bàn tay ngón trỏ có hoạt ảnh gõ** vào từng nút:

1. **Chinh chiến** (dock dưới sảnh) — mở tuyến nhiệm vụ chính, nơi kiếm vàng/thể lực.
2. **Khiêu chiến** (trong màn Chinh chiến) — tốn thể lực, vào 1 trận 6v6, thắng thì qua ải.
3. **Nút ‹ quay lại** — dấu ‹ góc trái luôn là đường về Thành Chính.
4. **Trợ trận** (dock) — đội hình 6 vị trí + trang bị.
5. **Tab Cường hóa** (trong Trợ trận) — nơi nâng cấp trang bị đang mặc.
6. **Nút Cường hóa** — đổ vàng/đá để tăng chỉ số; trần theo phẩm.
7. **Nút ‹ đóng bảng** — về lại Thành Chính, đi đánh tiếp.

Đi tiếp bằng nút **Tiếp** (không bắt bấm vào nút thật, tránh lạc màn); **Bỏ qua** luôn có.

## Hành vi

- Bàn tay SVG ngón trỏ, gõ 2 nhịp theo chu kỳ 1,5s, đầu ngón chạm **mép phải** nút để
  không che chữ; vòng sáng vàng nhấp nháy quanh nút; gợn sóng tại điểm chạm.
- Thẻ chữ đặt theo nguyên tắc: ưu tiên dưới nút → trên nút → (riêng bảng trang bị) đẩy
  lên đầu màn hình để không che danh sách đồ; luôn kẹp trong viewport.
- Tour tự đổi màn khi sang bước khác (`enter`), chờ nút xuất hiện (poll 120ms, tối đa
  ~3,6s) rồi mới đặt tay. Bước 4 thoát khỏi màn Chinh chiến bằng chính nút "Thành Chính"
  mà bước 3 vừa dạy.
- Lớp phủ chặn click để người chơi không bấm nhầm khi đang đọc; z-index 2 147 483 000
  (trên cả `#hvCampaignScene` = 100000).
- Cờ: `P.hubTour.seen`; save cũ được `migrateSave()` đánh dấu đã xem.
  `localStorage hv.hubTour.v1` chỉ là đường dự phòng. `?qa=tour` chạy lại, không ghi cờ.

## Tệp

```
src/runtime/hub-tour-v1.js     IIFE thuần: overlay, bàn tay, thẻ, điều hướng, cờ
scripts/hub-tour-v1.mjs        patchHubTour(): chèn <script> cuối index.html
scripts/build-static.mjs       gọi patch ở bước cuối pipeline
```

Không sửa markup nào khác trong `index.html` — tour dựng DOM riêng, dùng đúng
`data-art-go`, `data-gear-tab`, `data-gear-enhance`, `data-gear-close` có sẵn.

## QA

```bash
npm run build
cd dist && python -m http.server 8124 --bind 127.0.0.1
cd C:\lt\tools\pw && set PLAYWRIGHT_BROWSERS_PATH=C:\lt\tools\pw\browsers
node hub-tour-shot.mjs
```

Kết quả lần chạy gần nhất (iPhone 13 WebKit, 390×664, `?qa=tour`):
7/7 bước đặt đúng vòng sáng + bàn tay, 0 lỗi trang, đóng tour vào `teamScreen`.
Ảnh: `docs/qa/hub-tour/step-1..7.png`, `step-8-done.png`.

## Còn lại (owner)

- Chạy trên iPhone thật.
- Chữ 7 bước có thể sửa trực tiếp trong `STEPS` của module.
- Bản battle tutorial (#372) vẫn giữ làm lớp thứ hai khi vào trận đầu; nếu anh muốn
  bỏ để tránh hai lớp hướng dẫn thì đóng PR đó.
