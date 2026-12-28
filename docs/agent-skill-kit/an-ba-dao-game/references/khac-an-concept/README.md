# Khắc Ấn Lão Tượng — Thiên Ngọc Trấn (concept VFX)

**Bản dựng thử riêng, chưa tích hợp game.** Không ghi source/runtime, không thay dữ liệu tướng, không có HP giả, không tạo trạng thái choáng giả. Tên kỹ năng chính thức vẫn là **Tuyệt Kỹ Khắc**. Hình nền/sprite và âm thanh gốc lấy từ chính repo đã được chủ sở hữu cung cấp.

## Sức nặng thay vì vòng sáng
- 1722–2822 ms: trường cảnh tối ngọc xám, ấn khắc hình thú và chữ nổi gốc tụ trên tay lão tượng.
- Ba con dấu kích thước .75 → .925 → 1.1 của nguồn, rơi tăng tốc trong 300ms, bóng hình vuông tăng dần; vật thể dừng dứt khoát ở mặt đất. Ba hàng mục tiêu giữ đúng nhịp 3222/3402/3582ms trên bố cục đối xứng minh họa (độ trễ thực của game vẫn theo hàm nhóm/dist).
- Tái dùng chính ấn ngọc gốc ở frame 11, mặt nổi/viền đồng/tượng thú, tách vòng rune khỏi vật thể; tăng sắc và chi tiết vừa phải, không vẽ lại thành hình phẳng. Các mảnh gốc 13–19 đã bỏ phần thân ấn trùng; thêm bụi khoáng, mảnh ngọc có mặt cắt, dấu hằn vuông dập xuống đá, tan dần.
- Ấn vàng phụ và dấu đỏ chân địch từ chính ATK frame3/12–14, là phần trang trí nguồn đã có, không thêm damage. Dư âm sau 4032ms chỉ để thể hiện dấu chân/âm thanh; không kéo dài cast thật.
- Tướng/mục tiêu nằm giữa hậu cảnh vật thể và tiền cảnh mảnh vụn nhỏ; không che mặt bằng cả lớp trắng. Không chớp trắng.

## Hợp đồng nguồn bắt buộc nếu triển khai về sau
`hero_splus_khac_an_lao_tuong`, AOE damage power 2, choáng 1 lượt 50% theo dữ liệu gốc; không sửa odds, hit index, damage, timing, SFX, logic. Release 2822, hit index 0 tại 3222, recovery/vfxEnd 4032. Source area fall impactFrame13; stageVariant waves, group mặc định3, order rows, step90, groupGap2, fall300, kích thước [.75,1.1]. Với 6 mục tiêu đối xứng thành 3 hàng: mỗi mục tiêu đúng 1 hit index; 3222,3402,3582. Source postprocess dồn vào room nếu cần; bố cục minh họa giữ đúng hàm gốc. Âm thanh gốc: ultimate-vfx 2822, ultimate 3170 (lead52), ultimate-hit 3222. Không nhạc.

## Dựng thử
Đọc repo game tại main đã được ghi nhận 25a143d51c3a3655dc01a8f9338b3d7634fffc70. Python3 + Pillow + numpy, ffmpeg. Không cài đặt tự động. Chạy ngoài thư mục game, dùng out riêng.
```sh
python render-khac-an-demo.py --root /path/to/luc-than --out /path/to/private-review/khac-an
```
Ảnh tĩnh 12 mốc, provenance asset SHA256, review-plan.json, video 540×960 45fps 5.3s (có nhãn demo); `--frames-only` nếu cần chỉ ảnh. Build asset kiểm cạnh alpha trong suốt, không điểm trắng (RGB tối đa198), nguồn atlas đúng SHA. Không đưa asset/video vào production source. Nếu chủ duyệt concept: mở riêng PR draft, parity x1/x3 native hit/HP/choáng/nộ, mutation/guardrails, CI và hai preview, clip game thật; chờ duyệt mới gộp. 
