# Thanh Đế Xuân Thần — Tam Lộ Xuân Mộc (concept VFX)

**Bản dựng thử riêng, chưa tích hợp game.** Không tạo HP giả, trạng thái hồi máu giả, không sửa cơ chế, source/runtime. Tên kỹ năng chính thức **Tuyệt Kỹ Thanh**. Hình nền, nhân vật, tán lá/mầm cây gốc và âm thanh lấy từ repo người dùng.

## Chất riêng: bức tường cây chuyển động trong nắng xuân
- 550–1450: mầm và gỗ xanh mọc lên sau chính Thanh Đế; tán lá ánh nắng gốc từ backdrop spring, ánh vàng ấm xuyên lá, không tối cả sân.
- Giữ đúng nguồn VFX cây thân turquoise nở hoa hồng nhạt (frame3–7 rồi 11–20, bỏ flash 8–10 trong bản concept), đặt cây nhỏ ở giữa từng cụm thành phần của ba làn, không thay identity, không làm đại thụ quả hay vườn đào khổng lồ.
- Mỗi làn là hai lớp gỗ xanh/bamboo có khối thân tròn, đốt, thớ gỗ, cành và lá đan xen. Bức tường mọc cao, tiến ngang theo vị trí source, thân cây nghiêng và mở dần khi tới đích. Đất có rêu/mầm lá, bóng thật dưới gỗ, ánh nắng và hạt phấn nhẹ, khác Quả Nhân đại thụ và Tiểu Linh tán vườn đào.
- Source lane t1850/1895/1940, theo trục ngang thật; bố cục minh họa 6 mục tiêu: 1850/1895/1940 trước, 2410/2455/2500 sau. Lá văng và nền xanh ở các mốc source. Không chèn heal/HP hay mục tiêu giả. Cảnh sáng dịu, tướng trước hậu cảnh gỗ, mắt/mặt rõ.
- Hình ảnh nâng cấp chỉ là vật liệu cây/ánh sáng và chuyển động diễn giải kỹ năng; không đổi cơ chế hồi máu.

## Hợp đồng nguồn nếu triển khai sau
`hero_splus_thanh_de_xuan_than`, 200% AOE và hồi 60% Công cho đồng đội gốc. Release1450, hitIndex0 1850, vfxEnd3610, recovery4032. Stage wave impactFrame8, variant wall, n=3, delay45, size [.78,.90], speed span/default spread560, lane theo box gốc; chỉ 1 hitIndex mỗi địch, không thêm heal/nộ. Native backdrop spring, tán lá/ánh nắng hiện hữu. Original SFX ultimate+ultimate-vfx 1450, ultimate-hit1850. Không BGM.

## Dựng thử ngoài repo game
Main đọc 25a143d51c3a3655dc01a8f9338b3d7634fffc70. Python3+numpy+Pillow+ffmpeg, không tự cài.
```sh
python render-thanh-de-demo.py --root /path/to/luc-than --out /path/to/private-review/thanh-de
```
Video 540×960/45fps/4.7s có nhãn demo, 13 stills, provenance SHA256, review-plan.json. `--frames-only` chỉ ảnh. Build kiểm SHA gốc, alpha mép bằng0, cap RGB198. Tám trang 9.054MiB decoded, max4.170MiB; không phải đo iPhone. Nếu owner duyệt, chỉ mở PR tích hợp draft riêng, x1/x3 kiểm exact HP/actual heal/status/nộ/cues và timing, CI/guardrails/hai preview chính, clip game thật rồi mới duyệt gộp. Không gộp bản concept.
