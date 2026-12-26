Before: chưa tướng nào dời được chỗ đứng của địch, xếp đội hình xong là yên tâm cả trận.

After: có tướng mới **Thiên Cục Kỳ Nương** (SSR, hệ Thủy, pháp sư). Nàng đổi chỗ hai địch cho nhau rồi chiếu tướng kẻ yếu máu nhất.

Tướng mới gồm luật chiêu trong máy tính trận, hình và động tác, hiệu ứng nước, icon chiêu, ảnh đại diện và âm thanh tạm.

Chiêu:
- **Lạc Tử Định Vị** (đánh thường): búng quân cờ nước vào 1 địch hàng trước, 100% Công.
- **Thiên Cục Chiếu Tướng** (tuyệt kỹ): đổi chỗ kẻ Công cao nhất hàng sau với kẻ Máu cao nhất hàng trước, cả hai chịu thêm 15% sát thương trong 2 hiệp. Sông tràn 100% Công lên mỗi địch, rồi chiếu tướng kẻ còn ít % máu nhất, 100% Công nhân số địch còn sống. Tổng vẫn là 200% Công mỗi địch như tướng đánh lan. Địch đang choáng, ngủ hoặc trói chân thì không bị đổi chỗ.
- **Quân Đã Đặt** (nội tại): quân cờ nằm lại trên ô, tối đa 3 ô trong 3 hiệp, ai đứng trên ô chịu thêm 10% sát thương.

How: luật nằm trong `splus-mechanics.mjs` (`KY_NUONG`, `quanCo`, `lechThe`). Cảnh ulti thêm `spec.swap`, `spec.corner` và `words` vào `ult-acting.js`, chỉ chạy với tướng khai báo. Năm hình nước lớn giữ một byte mỗi điểm ảnh bằng lối sẵn có (`bytes`, `palettes`), nên lúc tung chiêu không vượt mức bộ nhớ của game.

Kiểm tra:
- Bộ kiểm tra của game chạy đủ ở máy dựng: phần dùng được đều đạt, năm kiểm tra đo ảnh cần thư viện ảnh nên để CI của PR này chạy. 14 kiểm tra riêng cho Kỳ Nương đều đạt.
- Luồng chơi từ bản đồ vào trận đạt 42/42 bước.
- Mọi tướng trong game đều đổi chỗ được mà không mất lượt, không mất ô.
- Tỷ lệ thắng giả lập 51,6% ±2,2 (527 trận).
- Màn tướng đứng yên khi mở, khi bấm x1/x5 và khi vẽ lại.
- Chưa thử trên iPhone thật, chưa nghe được âm thanh. Tiếng nước đang mượn từ các tướng Thủy có sẵn, sẽ thay bằng tiếng gốc của clip khi có.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
