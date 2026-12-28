# Khô Lâu Chẩm Nữ – Tuyệt Kỹ Khô (Mộng Hoa, đề xuất hình ảnh)

**DEMO VFX độc lập, chưa tích hợp vào game. Không có kết quả đánh thật, số sát thương giả hay trạng thái ngủ giả.** Không gộp main, không chứa file runtime game.

## Đối chiếu nguồn cũ

Khô Lâu Chẩm Nữ là pháp sư gây ngủ. Ảnh gốc là cô gái ngủ trên gối thêu hoa đỏ-vàng; atlas ulti gốc là lốc hoa đào hồng/xanh ngọc, vòng xoáy và cánh hoa, không có đầu lâu hoặc chuông. Quyết định chủ game ngày 14/12/2026: ba nhịp đập ru ngủ to dần, nhịp cuối mới trúng. Quyết định ngày 17/12: dòng hoa đào đi qua ba hàng địch, phủ màu tím hoa, cánh hoa lưu lại. Giữ đúng các dấu hiệu ấy, không tự gán kỹ năng chuông hoặc đầu lâu.

- Release nguồn: **2120ms**
- Ba nhịp VFX trong `stageVariant:pulse`: **2220, 2370, 2520ms** (n=3, gap=150ms). Đây là ba nhịp hình ảnh, không phải ba đòn sát thương.
- **Chỉ một mốc hit nguồn: 2520ms**; `vfxEnd/recovery=3029ms`. Một ulti AOE gây ngủ 1 lượt với xác suất 50% theo mô tả hiện tại, không giả định mọi địch ngủ. Giữ y nguyên kit, hit, hệ số, trạng thái và SFX.
- Nhịp âm thanh chủ game: `ultimate-vfx.wav` 2120ms, `ultimate.wav` 2220ms (lead 300ms trước hit), `ultimate-hit.wav` 2520ms. Không nhạc mới.

## Phương án Mộng Cảnh

1. Mở không gian mộng bằng hai lớp màn lụa tím hồng, ánh ngọc bồng bềnh, sương có độ sâu trước/sau. **Ảnh mộng** của chính cô gái ngủ trên gối xuất hiện phía sau đội hình, không sinh thêm nhân vật.
2. Ba gối mộng nhỏ trôi trong tầng nền, sử dụng nửa chiếc gối **đúng atlas idle của cô gái** cắt alpha và đối xứng, không gối vector phẳng. Mộng ảnh và gối vẫn ở phía sau nhân vật thật.
3. Nhịp 1 nhỏ, nhịp 2 mở vòng sâu hơn, nhịp 3 nở thành hoa mộng lớn. Vòng áp lực tím/ngọc phía dưới chân, hoa gốc nở phía sau, dải hoa gốc trôi qua ba hàng đúng mốc; cánh hoa xoay rơi ở mặt tiền. Không thêm lần hit, không chớp trắng toàn màn.
4. Sau hit: sương hoa và cánh hoa tan dần, không để vòng hoặc mộng ảnh tồn tại vĩnh viễn; dư âm hình ảnh bám theo linh cảm linger gốc. Nhân vật/tướng địch luôn có lớp trên màn/hậu cảnh.

## Kiểm tra concept

Đã kiểm atlas gốc qua ảnh 24 khung ulti, 16 khung basic và idle. Generator kiểm SHA nguồn và alpha biên (không viền cứng), cap near-white; đã dựng và xem ảnh tĩnh các mốc 2090/2270/2420/2580/2790ms bằng compositor concept. Đặc biệt chỉnh footprint để nữ tướng không cắt vào cạnh màn; các tướng địch nằm trước lớp mộng.

Đây chưa phải QA native: muốn tích hợp cần được phép sửa bộ runtime dùng chung, dùng chung combatSeed cho trước/sau, quan sát đúng **một hit mỗi target** tại 2520 (có thể engine stagger nội tại), kiểm xác suất/ngủ, HP/Nộ/khiên/trạng thái, ×1/×3, hai phía, 2/6 địch và 320/390/desktop. Không đổi tổng damage/cadence. Chỉ merge sau anh duyệt clip thật + CI và hai preview đúng revision đạt.

Atlas concept có 8 page-set, tổng giải mã khoảng 14.7MiB (mỗi page không quá 3.5MiB), đây là budget *bản dựng*, chưa xác nhận working set iPhone khi chạy cùng hero khác. Khi tích hợp thật cần chọn texture/lod phù hợp và chỉ preload vật liệu cần dùng; giữ original fallback, không đổi timing.

## Chạy bản dựng độc lập

Hai file dưới đây chỉ đọc checkout người dùng cung cấp, xuất vào thư mục review riêng (không ghi vào source game):
 
```bash
python render-kho-lau-demo.py --root /path/to/authorized/luc-than --out ./kho-lau-review
```

Yêu cầu sẵn có Python3/numpy/Pillow/ffmpeg; không tự cài gói. Xuất MP4 540×960/45fps/4,2s, có nhãn **DEMO VFX • CHƯA TÍCH HỢP VÀO GAME**, ảnh tĩnh 8 mốc, atlas + provenance riêng. Không có nhạc, chỉ ba SFX gốc theo source. `--frames-only` để xem ảnh trước khi dựng video.
