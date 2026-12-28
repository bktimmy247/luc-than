# Tỏa Liên Tù Nữ — Đoạn Xiềng Phân Mạch (concept VFX)

**Bản dựng thử riêng, chưa tích hợp game.** Không giả lập HP/choáng/chậm tốc, không sửa source/runtime, không thêm damage. Tên chính thức giữ **Tuyệt Kỹ Tỏa**. Hình nền, sprite, khóa, vòng xích, mảnh nổ và âm thanh gốc lấy từ repo người dùng. Không BGM.

## Chất riêng: thép nặng và lực căng
- 360–1260ms: xiềng sắt rèn trói từ biên cảnh, hình chiếu mắt xích dày/rỗng, luân phiên cạnh và mặt; tướng gốc vật lộn. Khóa gốc hình đầu ngục với chữ nổi đỏ. Khi nhả nguồn, từng mắt xích đứt văng riêng.
- 1260–1660ms: xích chính lao đến địch gần nhất theo dây tăng tốc, võng theo sức nặng rồi căng khi chạm. Ba hàng xích ATK gốc ở hậu cảnh (1150–1640), chỉ trang trí như source. 
- 1660–2124ms trên bố cục minh họa: nhánh tách hai theo chính thuật toán `fork`; từng mục tiêu chỉ một hit index. Khóa chạm rồi bật, mảnh thép có mặt cắt và khói đỏ thể tích, sợi xích hồi lực; không biến xích thành đường laser/nét neon. 
- Sau chạm +350: vòng xích dưới chân giữ motif nguồn, thêm mắt xích có chiều trước/sau quanh chân, tan dần. Không vẽ trạng thái gameplay giả. Địch vẫn nằm trên mặt phẳng chính và nhìn rõ.
- Source owner `vfx-ultimate` 13 (lock), 15–22 (burst) và `vfx-basic` 1–4,10–11. Cắt alpha riêng, giữ chất liệu/hoa văn, RGB cap198; không trắng chớp. Các mắt sắt và bụi là raster vật liệu mới tự dựng.

## Hợp đồng nguồn nếu triển khai sau
`hero_splus_toa_lien_tu_nu`, 200% Công AOE; choáng 40%/1 lượt, giảm tốc20%/2 lượt theo dữ liệu gốc, không thay cơ chế. Release1260; hits[1660]; vfxEnd3420; recovery4032. Area chain impactFrame15 spread520; stageVariant fork. Hàm source chọn đầu bằng khoảng cách thường tới caster, rồi mỗi đời tối đa hai nhánh dùng khoảng cách có trọng số dọc1.6; step190, nhánh con j*42. Tương ứng minh họa đối xứng: caster→target3 1660, target3→4 1850, target3→5 1892, target4→6 2040, target4→2 2082, target5→1 2124. Sáu targets đúng sáu event source, không đòn phụ. Source đã có pop strike khóa, sweep, linger; giữ native logic. Cue ultimate và ultimate-vfx 1260; ultimate-hit1660, nguyên WAV repo. 

## Dựng ngoài repo game
Python3 + Pillow + numpy + ffmpeg (không cài tự động). Main 25a143d51c3a3655dc01a8f9338b3d7634fffc70.
```sh
python render-toa-lien-demo.py --root /path/to/luc-than --out /path/to/private-review/toa-lien
```
Video 540×960/45FPS/5.1s có nhãn demo; 13 mốc ảnh, review-plan.json, provenance asset + SHA. `--frames-only` chỉ ảnh. Build kiểm cạnh alpha/near-white, 7 trang ~5.41MiB decoded, max2.23MiB. Chưa đo iPhone/game performance. Nếu chủ duyệt mới branch tích hợp draft, chạy native x1/x3 parity HP/status/skill timing/SFX, guardrails/full CI + hai preview chính, chờ duyệt video game thật. Không gộp bản concept.
