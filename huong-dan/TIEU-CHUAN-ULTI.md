# Tiêu chuẩn ulti (24/12/2026, bản 2)

Đọc trước khi làm bất kỳ ulti nào. **Mức chuẩn là mẫu chủ dự án gửi** (một clip và hai ảnh rồng của game khác, không đưa lên đây; cần xem thì xin anh ấy) và ulti Huyết Ảnh, Hỏa Tinh Lân đang có trong game.
Chủ dự án đã chê (24/12): 30 bản đợt 1, Tỏa Liên, Tiểu Linh, Toán Bàn, Hỏa Tinh Lân bản sáng 24/12. Không lấy bản nào trong số đó làm mẫu.

## Mẫu đẹp nhờ đâu
1. Sân gần đen, chiêu là thứ sáng nhất.
2. Tướng ra đòn, hiệu ứng bật ra từ chính cú đánh.
3. Năng lượng như vẽ tay: nét nhọn hai đầu, 3 đến 5 mảng màu tách rõ, khe tối bên trong, mép rách, lõi sáng. Không có vật rắn rơi xuống đầu địch.
4. Nét lớn quét gần hết màn dọc.
5. Lửa hay nước còn nằm trên sàn giữa các nhịp.
6. Mỗi nhịp một hình khác nhau.
KHÔNG chép: mảng nổ trắng xóa của mẫu (chủ dự án cấm chớp trắng).

## Lỗi gốc của các bản bị chê
Dựng đồ vật 3D trơn rồi thả xuống nên ra chất nhựa; địch đứng nguyên hoặc bị che kín; cụm nổ dùng chung; suy chiêu từ tên tướng mà không nhìn tranh (Khô Lâu là cô gái ngủ trên gối gỗ, không phải bộ xương).

## Luật làm
1. Mở tranh tướng, kỹ năng, mô tả trước. Chiêu lấy từ đó.
2. Không dùng vật 3D trơn. Dùng bộ cọ `cong-cu/co-ve/net3.py`: `dai` (cú quét), `tua` (lưỡi bật khỏi mép), `kim` (nét mực nhọn), `cot` (cột), `ngon` (rèm lưỡi nhọn), `vung` (vũng lỏng trên sàn), `khoi` (khói mực). Đổi bảng màu và hình theo từng tướng, không lặp lại bố cục của Hỏa Tinh Lân.
3. Ba đến bốn nhịp, hình khác nhau, dồn lên. Có dư âm trên sàn.
4. Địch đổi trạng thái rõ, vẫn nhận ra, vẫn đọc được số.
5. Tướng đổi dáng theo nhịp, dùng khung đánh có sẵn. Không để lộ mép cắt của khung.
6. Không chớp trắng. Khiên quay về phía địch. Tổng sát thương giữ nguyên. Không kỳ lân cho Hỏa Tinh Lân.

## Trước khi gửi
Đặt ảnh cạnh khung mẫu cùng cỡ, cùng khung dọc, xem ở cỡ điện thoại. Yếu hơn thì làm lại. Từng tướng một, ảnh tĩnh trước, quay video khi chủ dự án bảo.

## Bổ sung 25/12: ánh sáng, không phải đồ vật (CHỜ anh duyệt ảnh nhịp nổ Toán Bàn)
Anh chê bản nâng cấp Toán Bàn ngày 25/12: "vfx vẫn khá nhựa". Lỗi: năng lượng vẽ bằng cọ net3 bảng màu vàng ra kim loại đánh bóng (mảng đặc, chuyển màu bóng, viền tối, hình trơn kín). Đổi hình không cứu được, phải đổi chất.
1. Năng lượng là cộng sáng trên khung số thực, đổi màu ở bước cuối (1-exp(-E)). Không viền tối, không tô bóng, mép tự loãng, chỗ mỏng nhìn xuyên được. Bộ cọ: `cong-cu/co-ve/sang.py`.
2. Lấy chính nét của ulti cũ (phóng to 4 lần) làm nguồn sáng, chỉ giữ nét sáng nhất, rồi xé ra ngoài thành tia (`xoe`). Đây là cú nổ, không mọc gai.
3. Chỉ lõi mới sáng. Phần lớn là hổ phách loãng, giữa các tia phải có khe tối. Sáng đều là thành mảng vàng bệt.
4. Hạt cỡ rất lệch nhau: rất nhiều hạt li ti, rất ít hạt to. Kim sáng mảnh và dài ngắn khác nhau.
5. Chỉ đồ thật (tiền xu, bàn tính) mới có hình khối, và phải nhỏ.
6. Địch giữ màu gốc, viền sáng mỏng quanh người. Sân tối vừa (khoảng 0,70) để vẫn đọc được bản đồ. Trần màu là vàng nhạt, không trắng.
7. Kiểm: phóng to 2 lần, chỗ nào trông như đúc khuôn thì làm lại.
