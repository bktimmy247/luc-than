# Thanh Ngưu Mục Đồng (Thổ, SSR, hồi máu)
- Trạng thái: CHỜ ANH
- Ai đang làm: Bên A
- Cập nhật: 2026-12-26 21:20
- Nhánh, PR: feat/thanh-nguu, PR 679 (bản nháp, chưa gộp)
- Bước kế: chờ chủ dự án duyệt ảnh nhân vật theo tạo hình mới (2.5D gần giống 3D như Tiểu Linh), rồi mới quay lại 6 động tác và thay hình trong PR 679

## Đã xong (giữ nguyên khi thay hình)
- Luật chiêu: THANH_NGUU trong src/domain/combat/splus-mechanics.mjs, 15 kiểm tra trong tests/thanh-nguu.test.mjs.
- Chỉ số 1420 máu, 184 công, 88 thủ, 106 tốc: thắng giả lập 54,8% ±2,4 (1.652 trận). Luật "tank phải trâu nhất" không cho tướng hồi máu dày hơn mức này bao nhiêu.
- Hiệu ứng: cánh đồng lúa của tuyệt kỹ (cảnh mua-vang trong src/runtime/ult-painters.js), khóm mạ 3 lứa bên chân, làn âm, kiểu hồi máu riêng "harvest" trong battle.html. Khung gốc 1280x720, đã xem nét với thiết lập iPhone ở cả hai phía, màn dọc và màn ngang.
- Giọng màn tướng: hai bản nằm ở khung-hinh/thanh-nguu/ (giong-ban-1.mp3, giong-ban-2.mp3), bản 1 đang nằm trong game thử, anh chưa chọn. Tiếng chiêu là tiếng tạm tổng hợp bằng mã.
## Phải thay khi có hình mới
- assets/characters/thanh-nguu/: 6 động tác, ảnh màn tướng, ảnh đại diện.
- Icon đánh thường và tuyệt kỹ (có hình chú bé). Icon nội tại và icon trạng thái Mạ giữ lại.
- Mốc khuôn mặt trong roster-portrait.mjs và hai bản nhúng, hàng thanh_nguu trong idle-sway.js.
- Trong hero.json: release và hits của đòn thường, hàng frames của tuyệt kỹ, điểm bay ra của làn âm (projectile.from).
## Cần nhớ
- Không quay clip nào trước khi chủ dự án duyệt ảnh nhân vật. Không gộp PR 679 khi anh ấy chưa nói.
- Tuyệt kỹ nhắm vào đội mình: địch không bị đánh, không rung, không chớp.
- PR 676 (Cự Lực Đô Vật) cũng là hệ Thổ và sửa cùng các tệp danh sách tướng: PR nào gộp sau phải lấy bản main rồi thêm lại hàng của mình, sửa số đếm trong các kiểm tra.
- Bộ chiêu: thiet-ke/bo-chieu-13-tuong.md, mục 12. Ảnh đứng mới: trang-thai/tao-hinh-2-5d.md.
