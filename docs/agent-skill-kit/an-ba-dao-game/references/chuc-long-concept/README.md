# Chúc Long Hỏa Đồng – Tuyệt Kỹ Chúc (Long Hỏa Trụ, bản duyệt hình ảnh)

**DEMO VFX ĐỘC LẬP, CHƯA TÍCH HỢP VÀO GAME. Không phải video combat thật, không có sát thương/HP hay trạng thái thiêu đốt giả. Không gộp main, không thay file game.**

## Đối chiếu nội dung gốc

Chúc Long Hỏa Đồng là pháp sư thiêu đốt. Thân tướng là cậu bé kết ấn, áo/tua lửa đỏ vàng. Source ulti 24 frame có rồng lửa đỏ-vàng bay đến, cuộn thành rồng quấn trụ rồi phun lửa dồn xuống mặt đất. ATK 16 frame có rồng lửa nhỏ bay ngang, phần cuối có vòng lửa lưu lại. Giữ nguyên art thật do anh cung cấp, không thay bằng rồng vector hoặc lốc lửa chung chung.

Chủ game 14/12/2026 duyệt `stageVariant:pillars` – cột rồng lửa bùng lần lượt gần tới xa, cột bổ sung ở chỗ trống. Backdrop `firesky` – trời đêm bừng đỏ, tàn lửa bay ngược. Chủ game 18/12 duyệt sweep rồng nhỏ ba hàng, wash màu cam, linger vòng lửa, strike rồng cuộn quanh địch. Bản này tôn trọng các lớp đó.

- Release nguồn **1130ms**; hit index nguồn **1530ms** (impact frame12); `vfxEnd/recovery=3029ms`.
- **Một hit index cho mỗi mục tiêu**, không phải một lần cho mỗi cột trang trí. Shared `pillars/pieces` thực tế lấy mục tiêu gần nhất trước, rồi dùng seed xáo các mục tiêu/cột phụ còn lại. Step mặc định 85ms; fill 2. Không tự sửa logic thứ tự. 
- Với bố cục review riêng 6 mục tiêu, cùng công thức seed cho 8 slot: true target ở 1530/1615/1700/1785/1955/2040ms; **cột phụ** 1870 và 2125ms chỉ để không gian bùng lửa. Nhãn này là mốc công thức VFX concept trên bố cục dựng, **không phải đo native game**. File `review-plan.json` xuất đầy đủ target id giả lập/chỉ điểm hình ảnh, vị trí, cosmetic flag.
- Kit gốc mô tả thiêu đốt 30% Công mỗi lượt trong 3 lượt; bản dựng không mô phỏng damage, không giả trạng thái cháy. Giữ nguyên khả năng, tempo, source clip và SFX.
- Sound source đúng ba cue sẵn có: `ultimate.wav` + `ultimate-vfx.wav` 1130ms, `ultimate-hit.wav` 1530ms. Không có nhạc mới.

## Phương án Long Hỏa Trụ

1. Trời hoàng hôn lửa đỏ đậm bốc khói dày; chính rồng cuộn gốc hiện thành long linh lớn trong nền khi tụ khí. Long linh chỉ hiệu ứng triệu hồi, không tấn công thêm. Các ánh lửa ở rìa trời nằm xa đội ta, không phải hit.
2. Ba hàng rồng lửa nhỏ **đúng source ATK frames 3–8** lao ngang, đầu hướng đi và tăng tốc. Một lớp nhiệt/khói lan gần → xa mang chuyển động toàn sân, giữ lịch target thật của `pieces()`.
3. Cột rồng chính đầu tiên có sức nặng, lớn hơn, đẩy mảng tro và thổi lửa thẳng đứng. Những cột thật tiếp theo mở cuộn rồng gốc, sau đó bùng trụ source frame12 trở đi. Tách fixed crop để nhìn rõ đầu/vảy rồng ngay cả trên điện thoại. Đất nung nứt cam đỏ, khói than đặc dưới chân, lửa và tàn lửa lên cao. **Cột phụ nhỏ chỉ là lửa, không có đầu rồng đánh mục tiêu.**
4. Vòng lửa gốc còn đọng đúng source, tro lắng và khói rút dần. Nền/hậu cảnh và cột chính nằm sau thân tướng, chỉ tàn tro nhỏ gần đất ở mặt tiền; ưu tiên mặt tướng đọc được. Không chớp trắng.

## Kiểm tra

- Source SHA ulti `d94104a3744c1983caca4b02d4618d23cabec559e0a083b3dad742d1ffbd7bd9`, ATK `348fbcd61b555766a2fbfd935d2f9a295bd08526ee18bd67d59395c7bb35c344`. Lưỡi lửa nền gốc `vfx-bd-extra-9052306c.webp` được đổi từ additive trên nền đen thành RGBA thật, không có hình chữ nhật đen khi compositing. Nguồn shape/texture rồng thật không vẽ lại.
- Generator kiểm SHA, alpha biên, không có RGB gần trắng ở pixel đục. Tám nhóm atlas concept giải mã 11,66MiB, page lớn nhất 2,71MiB. Đây là memory của bản dựng, chưa chạy trên iPhone thật hoặc working set game.
- Đã xem ảnh tĩnh 1120/1350/1735/1950/2200ms, kiểm rồng original, cột thật/cột phụ, cột chính lớn có trọng lượng và các lớp khói/lửa phía sau, tướng dễ đọc. Dời lớp lửa trời ra sát rìa để không giống hit đội ta.
- **Chưa QA combat native do không thay source game.** Nếu được phép tích hợp, cần cùng combatSeed, target 2/6 hai phía tốc độ ×1/×3, mỗi id/hit index đúng một lần, filler không có event, HP/Nộ/khiên/status và thời gian source giữ nguyên, QA 320/390/desktop; anh duyệt clip thật + CI và 2 preview đúng revision mới xét gộp.

## Dựng concept riêng

```bash
python render-chuc-long-demo.py --root /path/to/authorized/luc-than --out ./chuc-long-review
```

Cần sẵn Python3, numpy/Pillow và ffmpeg. Không tải nguồn ngoài, không thêm nhạc, không tự cài. Script chỉ đọc checkout được cho phép; xuất ra thư mục review riêng. MP4 540×960/45fps/4,2s (189 frame), nhãn **DEMO VFX · CHƯA TÍCH HỢP VÀO GAME**, 10 ảnh tĩnh, review-plan.json, atlas + provenance riêng. Có `--frames-only` để kiểm ảnh trước. Không ghi vào source game.
