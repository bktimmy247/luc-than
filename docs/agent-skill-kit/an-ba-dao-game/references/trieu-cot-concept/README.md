# Triều Cốt Bà Bóng — Ngũ Triều Cốt Hải (concept VFX)

**Bản dựng thử riêng, chưa tích hợp game.** Không tạo HP/đổi vị trí/choáng/hỗn loạn giả, không thêm sát thương, không sửa source/runtime. Tên chính thức giữ **Tuyệt Kỹ Triều**. Hình nền cảng, sprite, sóng/vỡ tàu/xương cá/bàn tay xương và âm thanh từ chính repo người dùng.

## Chất riêng: biển tím đêm, xác tàu và xương cá trong nước
- 1110–2010ms: bà bóng trên nền bến cảng, gậy gọi nước. Lớp hơi biển đêm, vùng nước tràn có vân dòng chảy gồ ghề, không dùng vòng sáng phẳng làm chủ thể.
- Source nguyên gốc 3–12 là ngọn sóng tím uốn cong bao quanh xác tàu và xương cá thật; giữ nguyên motif, bổ sung thể tích nước tối, bọt phản chiếu, lớp sâu. Ba đường sóng source 1850–2400 đi qua ba hàng hậu cảnh.
- Năm bóng triều source hội tụ vào tâm: vòm nước có lực kéo, đường cong tăng tốc, nguyên xương cá và vật liệu xác tàu, không tính đòn mới. Mốc cosmetic 2450/2490/2530/2570/2610, từ ngoài vào tâm theo đúng `ring` source; mỗi instance start=t−420/end=t+260.
- Sóng chính đổ sập từ thời điểm 2410, thấp dần thành bề mặt nước/foam và mảnh gỗ/xương; bàn tay xương original ATK rise sau hit theo nhịp trang trí nguồn. Xương cá dưới chân giữ lại. Tiền cảnh chỉ mảnh nhỏ thấp, giữ mặt tướng rõ. Không chớp trắng.
- Không biến nhân vật thành thuyền phu hồi máu; giữ biển xác tàu ma tím tối và bóng xương nguồn.

## Hợp đồng nguồn nếu tích hợp sau
`hero_splus_trieu_cot_ba_bong`, damage 200% Công AOE, Hỗn Loạn 45%/1 lượt và giảm tốc20%/2 lượt theo dữ liệu gốc. Không sửa logic hay hiệu quả trạng thái. Release2010; hits[2410]; vfxEnd/recovery4032. Stage pull impactFrame14, variant ring. Planner gốc chuẩn hóa khoảng cách tâm với trọng số dọc1.6, spread mặc định380; trong bố cục 6 targets đối xứng, 2 mục tiêu giữa t2410 và 4 ngoài t2790, mỗi target đúng một index duy nhất. 5 bóng hội tụ là cosmetic. Source sweep, linger 14–15 (sau 300ms), strike 8–13 (sau60, rise200) giữ nguyên identity. SFX nguyên WAV cue ultimate+ultimate-vfx tại2010, ultimate-hit tại2410; không BGM.

## Dựng thử ngoài repo game
Main đọc 25a143d51c3a3655dc01a8f9338b3d7634fffc70. Python3 + Pillow/numpy + ffmpeg, không cài tự động.
```sh
python render-trieu-cot-demo.py --root /path/to/luc-than --out /path/to/private-review/trieu-cot
```
Video 540×960/45fps/5.1s, 12 stills, review-plan.json, provenance SHA. `--frames-only` chỉ ảnh. Build kiểm đúng atlas SHA, cạnh alpha0 và cap RGB198, 10 atlas 12.767MiB decoded tổng, max4.211MiB/page; không phải benchmark game. Chủ duyệt concept mới branch draft riêng, test native x1/x3 exact hit/HP/status/nộ/SFX, CI/guardrails và cả hai preview chính, gửi clip game thật. Không gộp concept.
