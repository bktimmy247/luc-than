# Bách Nhãn Đồng Nhân – Tuyệt Kỹ Bách (Vạn Nhãn Khai, concept hình ảnh)

**DEMO độc lập, chưa tích hợp game. Không có HP, kết quả đánh thật, sát thương giả hay biểu tượng crit/kết liễu giả. Không gộp main, không có sửa file runtime game.**

## Giữ đúng nguồn

Bách Nhãn Đồng Nhân là xạ thủ (bạo kích), thân đồng nhân bọc giáp đồng có nhiều nhãn quan. Ulti source 14/12/2026 đã có `stageVariant:gaze`: một con mắt lớn trên đội hình và nhiều mắt nhỏ mở ra trên sân. `cinematic.backdrop.theme:eyes` đã có bóng tối, nền vẽ sẵn theo mẫu Kim Ô. Kiểm 24 frame original ulti cho thấy **cơ cấu mắt bằng đồng màu hổ phách, mí mắt và mống mắt có chất liệu thật, bánh răng/vòng phù văn**, mở mí rồi ngưng tụ và phóng cột quang vào đúng điểm hit. Các mắt nhỏ backdrop trước đó là hình mắt phẳng; concept mới dùng chính texture mắt đồng nguyên bản để nâng chất.

| Mốc nguồn | Nội dung |
|---|---|
| 1690ms | Màn bóng tối bắt đầu mở |
| 2290ms | Release |
| **2690ms** | **Một mốc AOE hit nguồn duy nhất**, impact frame13 |
| 4032ms | VFX end/recovery |

Mô tả kit: tăng sát thương bạo kích 30% cho bản thân hai lượt, kết liễu kẻ dưới 15% máu. Không mô phỏng chỉ số hoặc điều kiện kết liễu trong concept, không đổi công thức hay logic. Tất cả mắt phụ chỉ là hình ảnh tụ điểm, không tạo thêm tia gây sát thương/đòn đánh.

## Phương án nâng hình ảnh

1. Khí tím-đen và ánh đồng vào các hốc khói, giữ mái đền/đá ướt nhìn thấy. Nhiều lớp mắt đồng nhỏ nguyên bản hiện từ xa đến gần; kích thước, ánh hổ phách, vị trí và nhịp mở lệch nhau. Các phần tử nhỏ là crop trực tiếp từ mí/mống mắt trong atlas chủ game, **không dùng lại mắt vector phẳng**.
2. Mắt chủ nguyên bản rất lớn phía trên đội địch, bánh răng và hai tầng vòng phù văn gốc xoay ngược nhau trong khói, mí mắt mở từ từ. Mống mắt thật tối lại khi tụ khí rồi lóe hổ phách khu trú. Địch nằm trước lớp mắt chính, không bị che mặt.
3. Các mắt phụ thu ánh nhìn theo sợi tụ quang mảnh, hội về mắt chính rồi điểm ngắm. Không bắn nhiều hit. Vòng phù văn gốc được xoay trước khi chiếu xuống mặt đất, giữ đúng mặt phẳng đá, có phản xạ.
4. **Mốc 2690 duy nhất:** cột quang nguyên bản đổ xuống giữa đội hình. Tách phần mắt trên và cột vật liệu dưới bằng crop alpha để không thu nhỏ mắt khi đổi sang frame hit, có chồng biên khớp cột quang. Ánh hổ phách, mảnh đồng có khối lượng và bụi kim loại phát ra, sau đó rút dần. Không chớp trắng toàn màn.
5. Mắt khép và dư quang trên mặt đá trở lại bóng tối, không để vật thể trang trí lưu vĩnh viễn, không giả thêm trạng thái.

## Kiểm tra và giới hạn

- SHA nguồn atlas `vfx-ultimate-bc2f7d5c.webp`: `bc2f7d5cf1472cdf69213bb4f599ef30222deef10dacddaec391390c7937603f`. Bản crop dùng nguyên texture, alpha, hình mí/iris và màu đồng; cap gần trắng và feather biên.
- Đã dựng/check ảnh tĩnh 1900/2290/2520/2740/2920/3380ms; sửa plane vòng phù văn và nối phần mắt trên/cột quang nguồn để tránh hở, giữ mắt chính dễ nhận biết, địch/đồng nhân dễ đọc.
- Tám page-set concept giải mã khoảng 12,97MiB, page tối đa 5,03MiB. Đây là budget **standalone**, chưa xác nhận working set iPhone. Nếu tiến tới tích hợp cần phân cấp atlas, ưu tiên load đúng thời điểm, giữ original fallback, không thay tốc độ.
- Bản này chưa kiểm gameplay native vì không thay source. Khi được phép tích hợp: cùng combatSeed, 2/6 đối phương, hai phía và ×1/×3; so chính xác một AOE hit/mục tiêu, HP/Nộ/khiên/status, crit modifier, execute, source release/hit/recovery; CI + 2 preview đúng revision đạt và anh duyệt clip thật trước merge.

## Dựng video độc lập

Hai script chỉ đọc checkout được cung cấp, xuất sang thư mục review riêng. Không dùng thư mục game làm đích xuất.

```bash
python render-bach-nhan-demo.py --root /path/to/authorized/luc-than --out ./bach-nhan-review
```

Python3/numpy/Pillow/ffmpeg có sẵn; không tự cài. MP4 540×960/45fps/5s, 225 frame, nhãn **DEMO VFX • CHƯA TÍCH HỢP VÀO GAME**, 9 ảnh tĩnh, atlas+provenance riêng. Ba SFX đã có: `ultimate.wav` và `ultimate-vfx.wav` tại 2290, `ultimate-hit.wav` tại 2690; không nhạc mới, không lấy nguồn ngoài.
