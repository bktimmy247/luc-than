---
id: TKT-0166
title: Tụ Bảo Các tủ bảo vật men ngọc
status: REVIEW
baseline: aacc2b77
---

Tách riêng khỏi Hắc Thị #581: chỉ sửa điểm đổi Tụ Bảo Các, không đổi catalog,
giá, giao dịch, phần thưởng, save, giao diện Bách Bảo Rương hoặc Hắc Thị.

- A1: tủ đủ 6 món, giá đọc nhanh, đúng “Rương Chí Bảo” và hai giá “Mảnh SSR”.
- A2: chạm chỉ chọn món; một nút Đổi duy nhất, báo chính xác điểm thiếu.
- A3: dùng giao dịch cũ, trừ đúng 400 để nhận Rương Báu, hoặc 3.000 để nhận
  40 mảnh SSR; giữ Vàng/Ngọc/Sò. Vẫn về Chợ Lục Châu và vào Hắc Thị.
- A4: ảnh nền chỉ dùng khi mở Tụ Bảo Các, có chữ/số thật; không ảnh nặng chặn khởi động.

RED: hồi quy kệ mới chưa đạt trên main. GREEN: chạy runtime gấp trong Chromium
320×568, 390×844, 1280×800: sáu nhãn, một nút Đổi, chọn không trừ điểm,
thiếu đúng 1.080 khi có 420 điểm cho Rương Chí Bảo, đổi đúng quà A3.
Không có lỗi runtime trong luồng này. iPhone/Safari vật lý chưa thử.

### 19/12 · Biển tên và nút Đổi theo concept đã duyệt

Thay hình chữ nhật bo góc bằng biển giấy ngà vai vát, lá ngọc và viền đồng;
nút Đổi men xanh, nẹp đồng hai tầng. Giá cạnh dấu sen, tên chính xác.
Điểm lấy từ `st().pts`; 420 là dữ liệu kiểm thử, không in vào ảnh hoặc HTML.
