---
id: TKT-0167
title: Giao diện đình hội Bách Bảo Rương
status: REVIEW
baseline: e2e70c6
---

Thay phần nhìn của bàn chơi theo concept đã duyệt, không thay Tụ Bảo Các,
Hắc Thị, cách quay, xác suất, số sò, điểm, thưởng hoặc lưu trữ.

A1: đình đỏ son, rương giữa vòng 22 ô, nút Quay viền đồng; viền hổ phách nhận
ra ô đang chạy mà không chớp trắng. Bảng sao, Sò, Điểm tích luỹ, Hũ và Bảo hiểm
vẫn hiện. A2: chọn 2/10/50, Quay/Tiếp, Thưởng/Đổi sò đều nối nút cũ.
A3: chạm chọn không trừ sò; một lượt 10 sò và điểm theo luật cũ; thưởng chỉ
nhận sau nút Thưởng. Không thay Tụ Bảo Các.

RED: source main chưa có lớp đình hội. GREEN: runtime gấp qua Chromium
320×568, 390×844, 1280×800; đủ 22 ô, đổi mức không trừ sò, một lượt trừ
đúng 10 sò, điểm 320 lên 330, sáng 1 ô và nhận thưởng xóa kết quả chờ.
Chưa thử iPhone vật lý.

Kiểm trong build game cục bộ ở cả ba khung: Lễ Hội → Bách Bảo Rương,
bỏ banner Hoa Đăng lặp, giữ thanh quay lại; kiểm tải hai ảnh mới và trọn lượt.

Chỉnh sau khi duyệt thử: bỏ mảng kem, đổi thanh đầu và bảng thao tác sang nâu
gỗ tối, nhãn sáng; ô thưởng là tông đồng trầm và nút Quay giữ vàng hổ phách.
Chỉ đổi CSS; không thay cách quay, phí sò, số điểm hay Tụ Bảo Các.

Theo ảnh mẫu anh gửi lại: tối ở gỗ, rèm và viền ngoài, không làm đen tấm giấy.
Tấm giấy ngà nằm trong khung gỗ dưới vòng; ô vàng nhạt, sơn son và nút đúc
mây bám hình mẫu. Giữ 22 ô theo gameplay thật (minh họa chỉ có 16).

Sau bản thử: tất cả ô thưởng luôn giữ opacity 1, kể cả trong lúc quay/giữ
kết quả; chỉ ô đang chọn có viền chạy. Bổ sung viền đổ bóng vật phẩm nhẹ
và chữ sáng riêng cho Lễ Hội, Sò và Vàng ở thanh đầu, không đổi gameplay.
