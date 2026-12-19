# Lục Thần: rà source và kiểm chứng trước khi gộp

Mốc so sánh: `e1ed236` trên `main`. Nhánh này là bản nháp, không thay nhánh chính hay deploy production. Tách commit dọn source (không đổi hành vi) khỏi commit sửa lỗi/UX để dễ xem diff và quay lại.

## Mốc kiểm thử

- [CI gốc](https://github.com/bktimmy247/luc-than/actions/runs/50099891815): build qua; 3.213/3.216 test qua. Ba test đỏ: `bach-ho-bite-anchor`, `ref17-flourish`, `ult-spectacle`.
- [Guardrails gốc](https://github.com/bktimmy247/luc-than/actions/runs/50099891973): qua luồng khách từ hub, vào trận, kết quả và quay về. Không thay cho kiểm save online, giao dịch hay Safari trên iPhone thật.
- So sánh output build của từng lần tách source với mốc trên. Chỉ cập nhật test gắn với cách triển khai khi có bằng chứng hành vi tương đương; không bỏ qua test đỏ để tạo trạng thái xanh.

## Phạm vi rà

| Luồng | Tiêu chí nghiệm thu | Trạng thái tại mốc |
| --- | --- | --- |
| Khởi đầu và Chiêu Mộ | Tài khoản mới chỉ có Bé An; kiểm ải 1-1, hướng dẫn, lượt x10 một lần, tải lại không nhận trùng | Chưa đạt; main cấp roster ở cả khởi tạo và migration. So sánh nhánh onboarding đang làm; không sửa đè. |
| Save cũ và đồng bộ | Không mất tướng, đội hình, Ngọc, trang bị; tải lại/đăng nhập vẫn giữ | Chưa xác minh runtime; phải có fixture save cũ và kiểm cả client/server. |
| Kinh tế | Đối chiếu nguồn/giá bằng code thực chạy; giữ số dư và không đổi giá ngầm | Hành Tẩu vẫn thưởng Ngọc khi lặp. Main đã giới hạn gói 10 mảnh Vàng ở nhóm không phải S+; kiểm thêm kho ngày sinh trước cập nhật. Cần chốt mức/tần suất Ngọc, không tự rebalance. |
| Tính năng | Chiêu Mộ, hành trình, đấu trường, trang bị, quà, shop, các màn bị khóa | Tách lỗi tái hiện được khỏi tính năng cố ý khóa/chưa phát hành; chưa đánh dấu qua. |
| UI/UX | Luồng chính trên mobile, nút quay lại, chữ sai hoặc mô tả không khớp tác dụng, trạng thái rỗng/đang tải | Cần rà game thật, không suy từ tên file. |
| Combat và VFX | 2D, không chớp trắng, không đổi damage/hit marker khi chỉ sửa hình; giữ chỉnh tay; clip trước/sau trong trận thật x1/x3 | Tuân thủ [chuẩn ulti](ULTI-VFX-GUIDE.md) và [hướng dẫn chi tiết](VFX-HUONG-DAN-CHI-TIET.md). Không đè #545 Nghiệp Hỏa, #548 Dạ Diệp. |
| Build và cấu trúc | Bớt nguồn trùng giữa domain, UI và HTML ghép; giữ thứ tự script và đầu ra | Tránh lặp phạm vi #513; mỗi lần tách chỉ một cụm, có phép đối chiếu `dist`. |

## VFX cần đối chiếu riêng

1. Tiểu Linh: pháp trận hoa đào đánh đơn, không đổi đích trúng.
2. Lăng Nguyệt: giáo gió và lốc xanh ngọc đánh đơn.
3. Nguyệt Điệp: gộp hình ảnh thành các đợt kiếm lớn; không tự đổi 18 hit đang có.
4. Khiết Đan: giữ mưa sao chổi, thêm sắc xanh đêm và dư ảnh sát đất.
5. Thiết Hạc, Thiết Thi, Cân Hồn, Đinh Ba, Xích Nhật: bổ sung sắc hệ/vệt lưu/nhịp hình ảnh, giữ stage variant đã chỉnh.

Đây là danh sách đối chiếu, **không phải** danh sách VFX đã sửa hoặc đã đo trên thiết bị thật.
