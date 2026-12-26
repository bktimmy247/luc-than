# Dựng Huyền Cầm Vô Mục từ clip Flow
PR 670, nhánh feat/huyen-cam. Đi theo ../ky-nuong/README.md; ở đây chỉ ghi chỗ khác. Mã đã đổi: xem PR 670 và 672.

1. **Khung hình.** Khung hình đặt ở @GOC@/src/<động tác>/NNN.png (`cong-cu/giai-khung.py` làm việc này). `meas.py` đo hộp người, đường chân và tìm chỗ khép vòng. Khung động tác cách nhau 2, hiệu ứng cách nhau 3. Chạy phải đúng 18 khung thật (hero doctor bắt buộc); trộn khung chạy làm hỏng chân, đừng trộn.
2. **Hiệu ứng nền đen.** `vfx.py`: độ sáng làm độ đục, khói đặc làm mờ thành sương, bỏ dấu sao. `under()` thêm bóng nâu mỏng để dây đọc được trên sân sáng.
3. **Khai báo.** `t/hero.mjs`, `t/por.py`, `t/hero.mjs`, `t/reg.py`, `t/reg2.py`, `t/reg3.py`, `t/sway.py`, `t/icons.py`, build-status-icons.py, rồi `t/sync1.sh`. `import-sixstate-pack.mjs <gói> <slug> hero_splus_<khóa>` (thiếu hero_splus_ thì doctor báo lỗi).
4. **Lớp mới trong game.** `battle.strings` ở authored-hero.js: hình ở lại sân địch theo bộ nhớ của tướng. Dùng lại được cho tướng khác có hiệu ứng ở lại.
5. **Cân.** `t/can.sh <tên> <máu> <công> <thủ> <tốc> <giây>` thử chỉ số ngay, không cần dựng lại. 1350/165/80/108 ra 51,4% ±2,8 (1258 trận); 1440/178/86 ra 58%.
6. **Ảnh.** `t/shots.mjs` cho từng chiêu, `t/shots3.mjs` với STR=1 LEFT=3 FIRST=1 chụp lúc đồng đội làm rung dây. Đường dẫn ảnh ghi đầy đủ.

## Bản nét cho iPhone (26/12 trưa, nhánh feat/huyen-cam-net)
- Khung gốc 1280x720 (không có trong nhánh này, tướng đã xong); `vfx.py` giữ số đo cũ, `n_()` nhân lên cỡ gốc; `vfx-ban-dau.py` là bản nhỏ trước đó. `acting.fine:true` dùng công tắc của PR Kỳ Nương (671).
- Sóng dây (`bend`): giữ đúng ít vệt như bản đầu và thêm màn rất mỏng. Tăng số vệt cho mượt sẽ thành tấm vải đặc, mất nét dây đàn.
- Tổng giữ lại khoảng 29 MiB (trần 44). Hiệu ứng ngoài tuyệt kỹ đều một trang.
