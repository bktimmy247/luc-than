# Dựng Tuyết Vô Ngân từ clip Flow (PR 673, nhánh feat/tuyet-vo-ngan)
Bộ mẫu MỚI NHẤT, nên lấy bộ này làm mẫu cho tướng sau. Đi theo ../ky-nuong/README.md và ../huyen-cam/README.md; ở đây chỉ ghi chỗ khác. Mã đã đổi: xem PR 673.
1. **Hiệu ứng nét.** Khung gốc 1280x720 (không có trong nhánh này, tướng đã xong) (tach2.py đọc số khung từ ô xanh góc phải dưới: đỏ = số khung x 2). Clip băng `vfx-ult-ice`: 28 khung 1088x704 cắt 1:1, 4 khung một trang, một lớp props cho cả chuỗi. `acting.fine:true` (cùng mã với PR 671).
2. **Chuôi kiếm thừa.** hilt.py + hilt.json: xóa chuôi còn trong vỏ ở atk 34 đến 58 và ulti 27 đến 34, vẽ miệng vỏ rỗng, nhuộm vệt chém lam băng.
3. **Lớp mới.** `perch.byStacks` (authored-hero.js): hình trên người địch đổi theo số tầng. `events.tuyetKhai`: băng nở khi vết mở. `staged:true` + `afterUltimate`: vết chỉ mở khi địch đã về chỗ.
4. **Cân.** `t/can.sh <tên> 1320 205 72 116 <giây>` ra 53,0% ±2,7 (1.331 trận). 1120/172/58/114 chỉ 37,6%.
5. **Ảnh.** `IOS=1` để giả iPhone. shots.mjs (chiêu), shots4.mjs (NTH= lần đánh thứ mấy), shots5.mjs (WATCH=0, chụp lúc vết mở); hai cái sau cần `t/alt.sh` trước.
6. **Ghép main.** Khi main đổi: lấy bản main của các tệp trùng rồi chạy lại eng, reg, reg2, reg3, sway, build-status-icons, sync1; reg3 phải chạy lại sau sway; chép roster-enemies.mjs vào index.html (test npc-la-tuong).
7. **Bản mẫu guardrails.** Thêm tướng SSR làm đội quay đầu đổi: sửa 4 số trong tests/golden/guardrails/structure.json.
