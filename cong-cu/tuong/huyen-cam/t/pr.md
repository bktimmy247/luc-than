Before: đồng đội trong đội mạnh ai nấy đánh, chưa có tướng nào được lợi từ việc cả đội ra tay liên tục.

After: có tướng mới **Huyền Cầm Vô Mục** (SSR, hệ Kim, hỗ trợ). Anh đếm từng lần đồng đội ra tay thành tiếng đàn, và để bảy sợi dây ở lại sân địch sau tuyệt kỹ.

Tướng mới gồm luật chiêu, hình và động tác, hiệu ứng dây âm, icon chiêu, ảnh đại diện, câu thoại màn tướng và âm thanh tạm.

Chiêu:
- **Nhất Huyền Điểm Phách** (đánh thường): 80% Công lên địch đối diện, tiếng vọng 30% Công sang 1 địch đứng gần nhất.
- **Thất Âm Tỏa Trận** (tuyệt kỹ): ba nhịp 25% + 25% + 50% Công lên toàn địch. Bảy dây ở lại tới lượt kế của anh, mỗi lần một đồng đội ra tay thì chém toàn địch thêm 20% Công, tối đa 5 lần. Tổng tối đa 200% Công mỗi địch, bằng các tướng đánh lan khác.
- **Nghe Phách Đếm Âm** (nội tại): không đòn nào trượt. Cứ 7 lần đội ra tay, dây tự ngân 25% Công lên toàn địch, người góp tiếng thứ bảy hồi 15 nộ.

How: luật nằm trong `splus-mechanics.mjs` (`HUYEN_CAM`). `battle.html` thêm một dòng gọi `heardAction` để bốn tướng dùng mã cũ cũng được tính là ra tay. Dây ở lại sau chiêu là lớp vẽ mới `battle.strings` trong `authored-hero.js`, chỉ chạy với tướng có khai báo. Cảnh tuyệt kỹ dùng `acting.scene` sẵn có, hình lớn giữ một byte mỗi điểm ảnh.

Kiểm tra:
- Bộ kiểm tra của game chạy đủ ở máy dựng: phần dùng được đều đạt, năm kiểm tra đo ảnh cần thư viện ảnh nên để CI của PR này chạy. 14 kiểm tra riêng cho Huyền Cầm đều đạt.
- Tỷ lệ thắng giả lập 51,4% ±2,8 (1.258 trận), nhắm 50 đến 55%.
- Đã xem ảnh trong trận thật ở màn dọc và màn ngang, cả khi anh đứng phía ta và phía địch.
- Chưa thử trên iPhone thật, chưa nghe được âm thanh. Tiếng chiêu đang mượn từ các tướng có sẵn.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
