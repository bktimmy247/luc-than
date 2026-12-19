---
id: TKT-0164
title: Đồng bộ bảng chỉ đường ở Thành Chính
status: REVIEW
baseline: 17df0ff0
---

Bốn lối vào Hắc Thị, Đấu Trường, Chiêu Mộ và Tháp còn dùng nền đen, khác bộ
gỗ chỉ vàng của Giang Hồ Đồ. Đổi sang bảng gỗ sẵn có, chữ kem rõ hơn,
vùng chạm cao tối thiểu 44 px, có viền focus và dấu khóa dễ thấy.
Giữ vị trí neo ở khung thường; trên khung hẹp, tách hai bảng ở chân cổng để
không đè vùng chạm. Không đổi handler, điều kiện mở, tài nguyên hoặc save.

Kiểm ở Thành Chính bản build thật: so trước/sau, bốn nút không đè nhau, kiểm
kích thước và hit-test trên ba khung. Khách mới phải vào được Hắc Thị và
Chiêu Mộ; Đấu Trường và Tháp vẫn báo mốc mở. Fixture save khách cục bộ đủ chương
phải vào được hai màn đó. Chromium không thay kiểm iPhone thật.
