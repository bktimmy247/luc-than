---
id: TKT-0162
title: Vào Sảnh trước, tải atlas chiến đấu sau
status: REVIEW
baseline: 17df0ff0
---

# Màn tải vào Sảnh: chỉ chờ UI và idle

Màn tải sau đăng nhập trước đây chờ bộ atlas chiến đấu của cả đội đang chọn,
bao gồm đánh thường, kỹ năng và hiệu ứng. Chặn Sảnh chỉ bằng UI và clip idle
của đội đã lưu. Tiếp tục tải bộ chiến đấu ở ưu tiên thấp khi rảnh trong Sảnh:
đội đang chọn trước, tướng dự bị đã sở hữu sau. Khi đổi tài khoản, bật
tiết kiệm dữ liệu hoặc rời Sảnh, không bắt đầu batch không còn phù hợp.
Không đổi save, luật chiến đấu hay cổng sẵn sàng trước trận. `?bootAll=1`
giữ đường chẩn đoán tải đầy đủ.

## Kiểm tra

- RED → GREEN: test đường boot thật với bộ định thời mô phỏng; xác minh
  luồng Bình thường, Tiết kiệm dữ liệu và chẩn đoán.
- Với Bé An, số ảnh tướng trong hàng đợi chặn Sảnh giảm từ 44
  (7.941.690 byte) còn 1 (276.732 byte), theo manifest bản build.
  Không phải dung lượng của cả trang hay cam kết thời gian trên iPhone.
