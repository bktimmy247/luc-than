# Làm một tướng mới từ đầu tới cuối

Chuẩn gốc: `docs/HERO-INTEGRATION-STANDARD.md`, nhưng lệnh "một lần xong" ở đó hiện không chạy hết trên main (lý do và cách lấy lại script: [pc-setup.md](pc-setup.md)). File này ghi đường đang dùng thật cho các tướng gần đây. Tướng nên mở ra làm mẫu: Tàn Nguyệt (PR 685), Tuyết Vô Ngân (PR 673).

## Thứ tự và điểm dừng

| Bước | Ra cái gì | Dừng chờ chủ game? |
| --- | --- | --- |
| 1. Ý tưởng và bộ chiêu | hệ, vai, độ hiếm, đòn thường, ulti, nội tại, con số | Có |
| 2. Hình đứng | 2–4 bản cùng chất với tướng mới trong game | **Có, bắt buộc** |
| 3. Clip | đứng, chạy, trúng đòn, ngã, đòn thường, ulti, hiệu ứng | Có, vì tốn tín dụng |
| 4. Tách nền, đóng gói | trang ảnh và `runtime-meta.json` | Không |
| 5. VFX, tiếng, icon, chân dung | tệp trong `assets/` | Không |
| 6. Luật chiêu, đăng ký mọi màn | code và dữ liệu | Không |
| 7. Cân bằng, test, ảnh trong trận | số đo và ảnh tĩnh | Không |
| 8. Giọng | hai bản đọc | Có, chọn bản |
| 9. PR nháp | ảnh, số đo, điểm chưa thử | **Có, mới được gộp** |

Trước bước 1: xem PR mở và nhánh `ban-giao` để chắc chưa ai làm tướng đó.

## Clip
- 16:9, 720p, 4 giây. Thân trên nền xanh lá `#00FF00`, hiệu ứng riêng trên nền đen.
- Khung đầu và khung cuối là cùng một hình đứng. Riêng clip ngã chỉ đặt khung đầu.
- Chừa mép rộng để vũ khí và cú ngã không ra ngoài khung.
- Câu lệnh ghi rõ: không vệt gió trắng, không sao, không bụi trắng, không thêm vũ khí, máy quay đứng yên.
- Soát từng clip trước khi dùng: khung cuối trùng khung đầu, không chạm mép, không dư tay hay vũ khí, không vệt trắng. Hỏng thì ghi lại chỗ hỏng rồi mới xin làm lại.
- Mẫu câu lệnh từng clip: `docs/HUONG-DAN-ANIMATION-VFX-SFX.md` và thư mục `thiet-ke/cau-lenh/` của nhánh `ban-giao`.

## Tách nền và đóng gói
- Tính trên ánh sáng tuyến tính, khử ám xanh ở mép, chỉ giữ mảng thân liền nhau.
- Đứng: 30 khung lặp khít. Các động tác khác: đúng 18 khung thật. Không trộn hai khung làm một, nhìn sẽ có bóng ma.
- Một tỷ lệ và một đường chân cho mọi động tác. Lệch chân là tướng trượt hoặc nhún.
- Ô 480×440, động tác vung rộng dùng 660. Đòn thường và ulti phải cao bằng dáng đứng.
- Nhập: `node scripts/import-sixstate-pack.mjs <thư mục gói> <slug> hero_splus_<khóa>`.
- Có trình đóng gói Kiếm Thế trên PC thì dùng đường trong tài liệu chuẩn. Không có thì dùng bộ Python (`lib.py`, `build.py`) trong `cong-cu/tuong/tuyet-vo-ngan/` của nhánh `ban-giao`; tệp `tao-bo-dung.py` chép bộ đó thành bộ của tướng mới. Chỉ tên và đường dẫn được đổi, còn luật, số, vùng cắt đều phải viết lại.

## Những nơi một tướng phải có mặt
Tài liệu chuẩn nói 3 file; thực tế khoảng 40. Mở phần Files của PR 685 đi theo từng dòng.

**Tài nguyên:** `assets/characters/<slug>/` (hero.json, presentation.json, runtime-meta.json, các trang ảnh), `assets/vfx/<slug>/`, `assets/audio/sfx/<slug>/`, `assets/audio/voice-<slug>-hero.mp3`, `assets/ui/skills/<slug>-{basic,ultimate,passive}.webp`, `docs/templates/hero-brief-<slug>.json`.

**Luật chiêu:**
- `src/domain/hero/<slug>.mjs`, `splus-extras.mjs` (giữa hai dấu `@scaffold`), `hero-tiers.mjs`, `splus-status.mjs`.
- `src/domain/combat/splus-mechanics.mjs`: `AUTHORED_KITS`, `AUTHORED_HIT`, mọi con số gom vào một hằng.
- Bản sao của bộ luật trong `src/ui/folded/splus-runtime-v1-head.html`. Hai bản phải giống nhau, sửa một bản là trận thật chạy luật cũ.

**Màn hình:**
- `index.html`: danh sách tướng, bậc, ảnh đại diện, hình đứng màn chi tiết, câu thoại.
- `battle.html`: mã tướng và phần trình bày, rồi chạy resync.
- `src/domain/hero/roster-portrait.mjs`: vị trí mắt và cỡ mặt, theo `docs/ROSTER-PORTRAIT-STANDARD.md`.
- `src/ui/hero-detail-tabs.js` và các bản trong `src/ui/folded/`: icon chiêu, danh sách đội, rương, màn kết quả.
- `src/ui/folded/mobile-render-sfx-head.html`: **bảng tiếng game thật sự nạp**. Thiếu là tướng câm.
- `src/runtime/idle-sway.js` (hàng riêng trong `TUNE`), `vfx-timing.json`, `authored-alpha-scale.json`.
- `src/render/combat-status-presentation.mjs` và `scripts/ui/build-status-icons.py` nếu có trạng thái mới.

**Test:** file riêng của tướng, cùng danh sách và số đếm trong `catalog-active-source`, `global-custom-alpha`, `hero-tiers`, `legacy-skill-map`, `roster-even-roles`, `ult-scene`, `golden/guardrails/structure.json`.

Cách tìm chỗ còn sót: `git grep -l "tan-nguyet\|tan_nguyet"` rồi so với `git grep -l` của tướng mới.

## Cân bằng
- Chạy bộ giả lập trong `cong-cu/can-bang/` của nhánh `ban-giao`; nó dùng đúng code trận.
- Đích: thắng 50–55%. Khoảng 5 phút cho sai số cỡ ±2,5 điểm mỗi tướng.
- Chỉnh máu, công, thủ, tốc trước. Không đổi tỷ lệ ulti để cứu số.
- Tướng không phải tank mà đỡ đòn ngang tank là sai vai.
- Ví dụ đối chiếu: Tàn Nguyệt 1300/200/70/118 ra khoảng 55%.

## Tiếng và giọng
- Tiếng chiêu: `python3 scripts/hero/act-sfx.py <slug>` trộn từ tiếng có sẵn. Cần numpy, ffmpeg và lịch sử git có commit `8499f93`, bản tải nông phải chạy trước `git fetch --depth 1 origin 8499f935fb8d583b31430cb8afa62426ed5e4b0e`.
- Cú chạm nằm ngay đầu tệp. Muốn vang sớm thì chỉnh `lead`, không chèn khoảng lặng.
- Giọng: hai bản, cắt lặng hai đầu, âm lượng khoảng −18,5 LUFS, khai trong `HERO_VOICE_LINES`, chỉ phát ở màn tướng. Thêm: `docs/hero-voice-lines.md`.
- Không nghe được bằng tai thì ghi "chưa nghe" trong PR.

## Trước khi mở PR
- `node scripts/hero/resync-authored-runtime.mjs --check` báo IN SYNC, hero-doctor PASS, cả bộ test xanh.
- Ảnh tĩnh: đứng, đòn thường, ulti đủ bốn nhịp, hai phe, màn tướng, màn chi tiết, khung điện thoại dọc.
- Ghi rõ: thử trên máy gì, tỷ lệ thắng, tiếng đã nghe chưa, đã thử iPhone thật chưa.
