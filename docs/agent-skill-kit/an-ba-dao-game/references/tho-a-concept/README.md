# Thổ A – Sa Trường Thiết Bích (concept VFX, chưa tích hợp)

**Đây là bản dựng độc lập để duyệt hình ảnh, không phải video đánh thật trong game.** Không có dữ liệu HP, điểm sát thương, xác nhận gameplay hoặc nền nhạc thêm. Không gộp nhánh này vào main.

## Hình ảnh đề xuất

- Giữ nguyên thân Thổ A, thương vàng có tua đỏ và hiệu ứng va chạm xanh do anh cung cấp. Dùng riêng **khung 6 trước khi va chạm** từ atlas `vfx-ultimate-a04eb690.webp` để thấy đủ mũi thương nhọn; không kéo vệt xanh va chạm vào thân đạn đang bay.
- Giai đoạn 1: bốc lên, gió và bụi khoáng dồn vào tay, mỗi mục tiêu nhận đòn lao thẳng.
- Giai đoạn 2: hai lao có hai quỹ đạo khác nhau (lao thẳng, bóng lao vòng cao). Tăng tốc về đích, đầu lao luôn hướng đúng đường đi.
- Giai đoạn 3: mưa lao cắm xiên, sương đất phủ sau đội hình; các lao trang trí chỉ là hình ảnh của kế hoạch đã có.
- Giai đoạn 4: trường thương lớn bằng vật liệu thật, lao từ cao xuống, đất đá nứt và bật, bụi trầm/khối đá có trọng lượng, sau đó dư chấn rút dần. Không chớp trắng.
- Bản dựng minh họa **khiên nguyên bản vfx-passive** cho ba đồng minh trước sau nhịp đầu, không mô phỏng giá trị khiên/hit.

## Chốt kỹ thuật nguồn (không thay đổi)

| Mốc nguồn | Nội dung |
|---|---|
| 1300ms | Release |
| 1620ms | Loạt 1 (fan) |
| 2120ms | Loạt 2 (lao thẳng) |
| 2280ms | Loạt 2 (bóng lao) |
| 2780ms | Loạt 3 (rain) |
| 3820ms | Loạt 4 (giant) |
| 4900/5000ms | VFX end/recovery |

Bốn loạt có năm chỉ số hit thật, cộng stagger/ripple nguyên bản từng mục tiêu trong `authoredVolleyPlan`. Chỉ có VFX mới; không đổi kit, shield, cơ chế sát thương, SFX, nguồn clip, tempo. Mô tả hero ghi tổng 7,2% HP tối đa, trường `hero.kit.ultimate.fx` ghi 12%; **không tự cân lại**.

Khi đã được phép tích hợp, cần kiểm thử trước/sau với **cùng combatSeed** cho 2 và 6 địch, hai phía, ×1/×3; so từng target×hit index (10 hoặc 30 sự kiện), HP/Nộ/khiên/trạng thái trước/sau, native marker và âm thanh thật. Hai preview + CI phải qua và clip thật trong game phải được duyệt riêng.

## Nội dung bàn giao

- `build-tho-a-material-review.py`: sinh atlas concept từ atlas người dùng đã có và vật liệu tự vẽ seed xác định; kiểm SHA nguồn, alpha biên, không gần trắng.
- `render-tho-a-demo.py`: dùng ảnh nền và sprite hiện có trong checkout đã được cho phép, dựng **concept độc lập** 540×960/30fps, ghi nhãn rõ trên màn, không HUD/HP/sát thương giả. SFX cũ từ checkout được đặt theo mốc source; không có nhạc.
- Không chứa hoặc sửa `battle.html`, `src/runtime`, hero/provenance chính hoặc bất kỳ file game chạy thật nào.

Chạy ở thư mục riêng (không cần cài gói tự động):

```bash
python render-tho-a-demo.py --root /path/to/authorized/luc-than --out ./tho-a-concept-review
```

Python 3 + numpy/Pillow, ffmpeg có sẵn. Kết quả gồm MP4 concept, ảnh tĩnh 7 mốc, thư mục assets/provenance để xem. Script chỉ đọc checkout. Không dùng thư mục game làm đích xuất.

**Trạng thái:** phương án hình ảnh đã được dựng thử bằng ảnh tĩnh trong bộ render concept. Bản tích hợp game chưa có vì việc sửa file battle dùng chung bị chặn; chưa chạy native combat hoặc CI/preview cho phương án này. 
