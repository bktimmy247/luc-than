---
id: TKT-0165
title: Nhìn trạng thái món Hắc Thị trước khi bấm
status: REVIEW
baseline: aacc2b77
---

Bảng Hắc Thị cần cho thấy trước món còn mua được, thiếu Vàng, thiếu Ngọc,
đầy thể lực, không còn đủ chỗ nhận gói, hay đã mua hôm nay. Giữ giá trên
thẻ hàng còn bán, và giữ đường mở mô tả vật phẩm khi không thể mua.
Không đổi danh mục, giá, quà nhận, khóa hay số lần mua.

UI và giao dịch dùng cùng một hàm kiểm chỉ đọc. Thử thiếu/đủ đúng giá,
thiếu chỗ nhận trọn gói và ưu tiên dấu đã mua. Chơi khách cục bộ: vào Hắc Thị,
mua một cà phê hợp lệ, thấy trừ đúng Vàng, xem lại trạng thái và không mua
lại được. Màn nhỏ vẫn phải đọc được nhãn chặn.

## 19/12: quầy đồ cổ dưới đèn lồng (thay bản hai cột)

- Chọn món trên kệ ngang đưa hình, tên và giá lên bục, không mua.
- Một nút Mua dùng cổng kiểm và giao dịch hiện có. Không đổi quà,
  giá hay giới hạn; món đã mua vẫn xem được. Giữ vị trí kệ khi mua.
- Không thay Chợ Lục Châu / Tụ Bảo Các. Không nạp nền quầy ở màn chọn chợ.
- Khi đổi ngày trong lúc đang xem, cập nhật hàng trước khi cho mua.
- RED: hồi quy kệ mới thất bại trên 1b124697 (nút chọn/mua tách riêng).
- GREEN: kệ ngang, popup thông tin chỉ đọc, không sửa domain.
- Ảnh: xem [nguồn và thông số](../../assets/ui/shop/hac-thi-art.md).

### QA 19/12 (Chromium; iPhone/Safari thật chưa thử)

Build production chạy cục bộ. Từ Thành Chính bấm Hắc Thị → Hắc Thị,
320×568, 390×844, 1280×800: đủ 8 món; chạm ly cà phê đổi hình và giá
không trừ Vàng. Mua cà phê: −160 Vàng, +20 thể lực; sau đó «Đã mua».
Mua Gói Tinh Hỏa ở cuối kệ: −50 Ngọc, kệ không nhảy vị trí.
Kiểm vuốt cảm ứng Chromium 390×844 không tự chọn hay mua.
Về Chợ Lục Châu và vào/ra Tụ Bảo Các vẫn hoạt động. Không có lỗi JS
hoặc tải ảnh quầy. Build không nạp nền quầy khi còn ở màn chọn chợ.
