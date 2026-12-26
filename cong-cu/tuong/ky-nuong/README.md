# Dựng một tướng mới từ clip Flow: đường đã đi với Thiên Cục Kỳ Nương
PR 668, nhánh feat/ky-nuong. Mã đã đổi: xem PR 668, 669 và 671 trên GitHub. Đường dẫn trong kịch bản để dạng @GOC@ (thư mục làm việc), @REPO@ (repo game), @BG@ (nhánh bàn giao): chạy `cong-cu/tao-bo-dung.py` để điền và đổi tên tướng một lần.

1. **Khung hình.** Khung động tác: @GOC@/khung-hinh (bộ khung Kỳ Nương không có trong nhánh này, tướng đã xong). `crop.py` rồi `build.py` tách nền, đo tâm chân, khép vòng đứng thở và chạy, ra gói 6 động tác. Nhập bằng scripts/import-sixstate-pack.mjs. Khung chạy tối đa 18, nếu không "hero doctor" báo lỗi.
2. **Hiệu ứng.** `vfx.py [tên…]` cắt nước từ clip thành atlas, `t/prov.py` chép vào assets/vfx, `t/pal.py` tính bảng 255 màu. Không có khung nào trắng sáng.
3. **Bộ nhớ ulti.** Lúc tung chiêu tối đa 28 MiB (tests/ult-scene). Hình lớn khai trong `acting.bytes` + `acting.palettes` thì chỉ giữ một byte mỗi điểm ảnh; từ PR này dùng được cho mọi lớp `props`.
4. **Luật chiêu.** splus-mechanics.mjs, một `tests/<tướng>.test.mjs` riêng. Tổng sát thương ulti phải là 200% Công nhân số địch còn sống.
5. **Dữ liệu tướng.** `t/hero.mjs` (chữ, chỉ số trong stats.json) và `t/acting.mjs` (mốc thời gian, dàn cảnh). `t/icons.py`, `t/por.py`, `t/sfx.py` làm icon, ảnh đại diện, tiếng.
6. **Đồng bộ.** `t/sync1.sh` sau mỗi lần đổi hero.json hoặc src/runtime. `t/quick.sh` chỉ đổi dữ liệu trong dist, đổi mã chạy thì phải dựng lại cả bản (khoảng 3 phút): `node --import @GOC@/w/hook.mjs scripts/build-static.mjs`.
7. **Cân.** cong-cu/can-bang, nhắm 50 đến 55%. Kỳ Nương 1250/171/64/109 ra 51,6% ±2,2.
8. **Ảnh tĩnh.** `t/shots.mjs <thư mục> doc:390:844:3 us ultimate:600,1340,…`; `foe` là phía địch; FOES và HPS đổi đội địch và máu; shots2.mjs có ME để thử tướng khác. Chạy nhiều nhất 2 trình duyệt một lúc. `t/rung-thu.mjs <id>` thử màn tướng có đứng yên không.
9. **Kiểm tra.** `t/shard.sh`; tệp hỏng vì thiếu sharp thì chạy lại với `NODE_OPTIONS="--import …/hook.mjs"`; 5 kiểm tra `extractChannel` chỉ CI chạy được. Luồng chơi: `CHROME_PATH=…/t/chrome.sh node tests/e2e/guardrails.mjs --dist dist --out …`.

Chỗ dễ quên khi thêm tướng (kiểm tra sẽ báo): danh sách trong tests/catalog-active-source, global-custom-alpha, hero-tiers, roster-even-roles, ult-scene, legacy-skill-map; TUNE trong idle-sway.js; skillIcons; hàng mặt trong roster-portrait.mjs và hai bản chép ở src/ui/folded; danh sách có thứ tự HV_RUNTIME_META_SLUGS trong team-3d-v1-body.html; bảng tiếng trong mobile-render-sfx-head.html.
Không để chú thích `//` trong hàm viết một dòng của ult-acting.js, trang trận sẽ hỏng.
10. **Câu thoại màn tướng.** `t/giong.sh <gốc> assets/audio/voice-<tướng>-hero.mp3`, một dòng trong HERO_VOICE_LINES của index.html, một kiểm tra, `t/giong-thu.mjs` thử phát và dừng.


## Hiệu ứng NÉT trên iPhone (26/12, đọc trước khi dựng hiệu ứng cho tướng mới)
Người dùng chê "vào trận vfx đang bị mờ chất lượng thấp". Đo trên màn 390x844 @3 thấy hai lỗi nhân lên nhau:
1. Khung nguồn là ảnh chụp nhỏ (783x440, 632x354), trong trận kéo to 3,3 đến 4,4 lần.
2. Tranh lớn khai trong `acting.bytes`/`heat` bị bộ máy lấy cách một điểm trên mọi iPhone (`lowMemory`, q=2 trong ult-acting.js), nên thực tế kéo to 7 đến 9 lần. Chụp bằng Chrome máy tính KHÔNG thấy lỗi này: phải giả iPhone (`IPHONE=1 node t/shots.mjs … doc:390:844:3 …`).

Cách làm:
- **Lấy khung cỡ gốc 1280x720** trong Chrome của người dùng, thẻ riêng, chỉ xem: mở trang clip trong Flow, đặt một canvas 1280x720 ở góc trái trên trang, tua video tới (khung+0,5)/24, vẽ lên canvas, rồi `computer zoom` vùng [0,0,1045,588] với save_to_disk (cửa sổ 1920 điểm, dpr 1, ra PNG đúng 1280x720). Vẽ mã 9 ô đen trắng ở góc để `tach-net.py` tự đặt tên khung. 9 đến 11 khung mỗi lượt browser_batch; navigate phải gọi riêng, không nằm trong batch.
- `vfx.py`: số đo viết theo khung cũ, nhân `KU`/`KA` lên 1280. `clean_` bớt nhiễu nén (bilateral) rồi mới làm nét ở `rs`. Ô 1280x720, 3 khung một trang (trang tối đa 12 MiB), `save(...,per=3)` ghi `pages` vào provenance.
- `acting.fine:true` giữ đủ điểm ảnh trên iPhone. Tổng giữ lại phải dưới 44 MiB (test ult-scene đo); bộ của Kỳ Nương khoảng 39 MiB.
- Bảng màu chạy lại sau prov.py (`pal.py` đã đọc nhiều trang).
- `vfx-basic` và các hiệu ứng ngoài `bytes` phải gọn trong MỘT trang (dưới 12 MiB): chia hai trang thì nửa sau không kịp nạp, hình biến mất giữa chừng.
- 255 màu trên tranh lớn lộ bậc màu: bảng màu ưu tiên điểm đặc (pal.py), và `fine` thêm hạt ±3 khi nạp. Hạt mạnh hơn nhìn như vải dệt.
- So độ phủ cũ và mới bằng kênh trong suốt trước khi chụp trong trận; góc phải dưới clip ulti-2 có dòng chữ nhỏ phải xóa.
