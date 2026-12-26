# Hai ulti để dành cho tướng mới sau này

Chủ dự án khen cả ba bản ulti (22/12/2026). Bản Tứ Ảnh Tuyệt Sát dùng cho Huyết Ảnh (PR 634). Hai bản dưới đây để dành cho hai tướng khác, chưa có trong mã game.

| Bản | Nhịp | Xem thử |
|---|---|---|
| 1. Nhất Thiểm (ĐÃ DÙNG cho Tuyết Vô Ngân, không có ở đây) | hạ thấp lấy đà, lao xuyên qua địch, đứng sau lưng, vết chém nổ sau | không có |
| 2. Huyết Nguyệt Giáng | nhảy lên trước trăng máu, phóng 4 nhát, bổ xuống, nứt đất, lưỡi liềm quét | không có, xem ảnh hiệu ứng |

## Có gì ở đây
- `2-huyet-nguyet-giang/ultimate.json`: khối `battle.actions.ultimate` đầy đủ, kèm danh sách hình (ô, số khung, điểm neo) và tiếng nó cần.
- `hieu-ung/`: mọi tấm hình (vết chém, khói, nổ, trăng, nứt đất, lưỡi liềm, thân người).
- `am-thanh/`: tiếng ulti của Huyết Ảnh, gồm cả tiếng tra kiếm mà game không còn dùng.
- `cong-cu/`: mã đã dùng. `art.py` vẽ lại hình từ clip gốc (clip gốc không có ở đây), `variants.mjs` giữ nhịp ba bản, `mk.mjs` tạo bản xem thử, `rec.mjs` + `mixv.py` quay và ghép tiếng, `prev.sh` xem nhanh từng nhịp. Các tệp này trỏ tới /tmp/ha và @REPO@: chép vào đúng chỗ đó hoặc sửa đường dẫn trước khi chạy.

## Dùng cho một tướng mới
1. Phần chạy là khối `acting` trong `src/runtime/authored-hero.js` (vào game cùng PR 634; `stage.js` + `hook.py` ở đây là bản gốc của nó nếu PR đó không được gộp).
2. Vẽ thân tướng mới: thay bảng khung `F` trong `art.py` bằng dáng của tướng đó. Các số ở `frames` trong ultimate.json trỏ vào thứ tự khung, nên phải trỏ lại. Đừng dùng lại hình người Huyết Ảnh.
3. Đổi màu cho khác Huyết Ảnh, giữ lõi sáng không trắng (chủ dự án không cho chớp trắng).
4. Chép khối `ultimate` vào hero.json của tướng, đổi tên tiếng, đổi `hits` cho khớp số nhát của bộ kỹ năng. Sát thương do bộ kỹ năng tính, khối này chỉ vẽ.
5. Tổng hình một chiêu nên dưới 44 MiB sau giải nén. Vượt mức đó game đứng chờ 4 giây trước khi ra chiêu.

Chưa thử trên iPhone thật.
