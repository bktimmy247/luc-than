Before: chưa có sát thủ nào đánh theo kiểu để lại vết thương rồi chờ đúng lúc mới mở.

After: có tướng mới **Tuyết Vô Ngân** (SSR, hệ Thủy, sát thủ). Mỗi nhát chém để lại một vết tuyết nằm im trên người địch, và vết mở ra khi địch vừa dùng xong tuyệt kỹ.

Tướng mới gồm luật chiêu, hình và động tác, hiệu ứng băng, icon chiêu, ảnh đại diện, câu thoại màn tướng và âm thanh tạm.

Chiêu:
- **Nhất Bộ Vô Ngân** (đánh thường): 40% Công lên địch đang mang vết, không có thì địch có Công cao nhất. Để lại 1 vết tuyết.
- **Nhất Thiểm Khai Tuyết** (tuyệt kỹ, 60 nộ): ba vệt xuyên qua một địch, một nhịp lặng, rồi băng mọc dọc các vết chém và vỡ ra. Tổng 200% Công nhân số địch còn sống, thấp nhất 280%, bằng tổng của các tuyệt kỹ đánh lan. Mọi vết tuyết trên kẻ đó mở theo.
- **Vết Tuyết Ngủ** (nội tại): vết giữ 2 hiệp, tối đa 3. Mỗi vết gây 90% Công khi mở, từ 2 vết trở lên thì mỗi vết mạnh thêm 15%. Vết mở khi địch dùng xong tuyệt kỹ, khi đủ 3 vết, hoặc khi hết hiệp.

How: luật nằm trong `splus-mechanics.mjs` (`TUYET`). Trong trận, `battle.html` tạo bộ luật với `staged:true` và gọi `afterUltimate` sau khi địch đã về chỗ, nên băng nở đúng trên người địch. Lớp hình trên người địch có thêm `perch.byStacks`: 1, 2 hoặc 3 vết thì vẽ đúng 1, 2 hoặc 3 nét. Hiệu ứng tuyệt kỹ lấy từ khung gốc 1280x720 và khai `acting.fine` để iPhone giữ đủ điểm ảnh. Cờ này đã có trong bản chính từ #671.

Kiểm tra:
- Bộ kiểm tra của game chạy đủ ở máy dựng: chỉ năm kiểm tra đo ảnh cần thư viện ảnh là để CI của PR này chạy. 10 kiểm tra riêng cho Tuyết Vô Ngân đều đạt.
- Kiểm tra luồng chơi: đội mười lượt quay đầu của tài khoản mới đổi theo danh sách tướng, nên bản mẫu (lực chiến, máu, màn kết quả) được cập nhật, như lần thêm Mị Ma.
- Tỷ lệ thắng giả lập 53,0% ±2,7 (1.331 trận), nhắm 50 đến 55%.
- Đã xem ảnh trong trận thật ở màn dọc và màn ngang với thiết lập iPhone, cả khi anh đứng phía ta và phía địch.
- Chưa thử trên iPhone thật, chưa nghe được âm thanh. Tiếng chiêu đang mượn từ các tướng có sẵn.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
