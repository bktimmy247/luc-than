---
id: TKT-0163
title: Tranh màn tải xuất hiện cùng phần trăm
status: REVIEW
baseline: 17df0ff0
---

## Phạm vi

Mạng chậm có thể vẽ thanh 0% khi hình nền chính chưa về. Build nhúng một bản WebP
thu nhỏ của chính tranh màn tải vào HTML (ngân sách 6 KiB). CSS vẽ nền nhẹ ngay
dưới nền chính cùng tỉ lệ, để ảnh nét phủ lên khi về mà không đổi bố cục hay
thêm lượt tải. Thanh phần trăm có viền rõ trước khi ảnh khung xuất hiện,
phần trăm nhìn thấy và giá trị trợ năng dùng chung một số, tắt nội suy khi
người chơi bật giảm chuyển động.

Không đổi thứ tự tải atlas, save, logic trận hay asset minh họa gốc. PR này tách
khỏi #577, là thay đổi đường tải dữ liệu.

## Tiêu chí

- Chặn request ảnh nền nét trong Chromium: tranh nền vẫn thấy ngay khi hiện 0%.
- Nhả request: tranh chính thay đúng vị trí, không nhảy layout.
- Kiểm tra Chơi khách đến Sảnh ở khung nhỏ, điện thoại và desktop; giảm
  chuyển động không ảnh hưởng tiến độ. Chưa coi Chromium là kiểm thử iPhone thật.
