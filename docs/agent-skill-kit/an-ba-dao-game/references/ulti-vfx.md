# Làm VFX ulti: từ ý tưởng tới khung hình trong game

Đọc sau `combat-vfx.md` và [owner-rules.md](owner-rules.md). Sửa cho đẹp một ulti đang có thì đọc thêm [upgrade-ulti.md](upgrade-ulti.md). Nền tảng nằm ở `docs/ULTI-VFX-GUIDE.md` và `docs/VFX-HUONG-DAN-CHI-TIET.md`; file này ghi phần hai tài liệu đó chưa có: khối `acting`, cách vẽ và cách soi. Đòn thường có tài liệu riêng: `docs/ATK-CO-LUC-GUIDE.md` (PR 674).

## 1. Ý tưởng
1. Mở tranh tướng, clip ulti, mô tả chiêu. Ý phải lấy từ vũ khí, dáng và chất liệu nhìn thấy, không suy từ cái tên.
2. Viết một câu: tướng làm gì, địch bị gì, cuối cùng còn lại gì trên sàn. Câu đó dùng được cho tướng khác thì bỏ.
3. Chia ba tới bốn nhịp, mỗi nhịp một hình khác nhau: gồng, phóng, cao trào, dư âm.
4. Đối chiếu ulti cùng hệ đang có. Trùng cách kết thì đổi.
5. Vẽ hoặc dựng ảnh tĩnh từng nhịp trên đúng khung điện thoại dọc, gửi chủ game. Có lời duyệt mới dựng vào game.

## 2. Hình đẹp nhờ đâu
- Sân tối vừa, chiêu là thứ sáng nhất, vẫn đọc được bản đồ và số.
- Hiệu ứng bật ra từ chính cú đánh của tướng, không có vật từ đâu rơi xuống.
- Nét nhọn hai đầu, ba tới năm mảng màu, giữa có khe tối, mép rách, lõi sáng mà không trắng.
- Hạt lệch cỡ mạnh: rất nhiều hạt li ti, rất ít hạt to.
- Địch phải đổi dáng rõ (lùi, bẹp, văng) mà vẫn nhận ra. Không che kín địch suốt chiêu.
- Tướng đổi dáng theo nhịp, dùng khung có sẵn của clip ulti.

## 3. Tạo khung hiệu ứng
Ba nguồn, chọn theo việc:

| Nguồn | Hợp với | Cách xử lý |
| --- | --- | --- |
| Clip hoặc tranh nền đen | lửa, băng, nét chém lớn | độ sáng thành độ đục, nhuộm theo dải màu hệ, đỉnh sáng hạ dưới trắng |
| Clip nền xanh lá | vật có khối, con thú | tách nền, khử ám xanh, giữ mảng liền |
| Vẽ bằng numpy | bụi, hạt, quầng, dư âm nhỏ | tính năng lượng trên số thực, đổi ra màu ở bước cuối: `1 - exp(-E)` |

- Lấy khung gốc 1280×720. Lấy từ bản thu nhỏ là vào iPhone sẽ mờ.
- Cho hiệu ứng tự loãng trước mép ô ít nhất 8–20 điểm. Mép bị cắt thì vá bằng ảnh đối xứng, không làm mờ cả cạnh.
- Màu trong hiệu ứng: kênh nhỏ nhất không quá 200 ở điểm đục. Kiểm bằng số, không tin mắt.
- Thêm bóng tối rất mỏng dưới nét sáng để đọc được trên sân vàng.
- Kết: ăn mòn dần từ mép vào, để lại hạt và vệt sàn. Không giảm độ đục cả tấm.

Đóng thành trang ảnh lưới:
- Tên `<clip>-<8 ký tự đầu sha256>.webp`, để trong `assets/vfx/<slug>/`.
- Thêm dòng trong `provenance.json` của tướng: `file, frames, cols, rows, cellW, cellH, atlasWidth, atlasHeight, frameMs, blend, pivot, foot, role, keying, sha256, bytes`.
- Mỗi trang giải nén (rộng × cao × 4) không quá 12 MiB, cạnh không quá 4096. Một ulti giữ dưới 44 MiB, cần cùng lúc để ra chiêu không quá 28 MiB.
- Vượt ngân sách: giảm số khung trước, cắt sát ô sau, hoặc dùng `bytes` với `palettes` (một byte mỗi điểm). Giảm độ nét là cách cuối.

## 4. Đưa vào game bằng `acting`
Hầu hết ulti mới dùng khối này. Code: `src/runtime/ult-acting.js` (chú thích đầu file là bảng đầy đủ) và phần `acting` trong `src/runtime/authored-hero.js`. Dữ liệu: `assets/characters/<slug>/hero.json` → `battle.actions.ultimate`.

`acting` **chỉ vẽ**. Sát thương và lúc trừ máu nằm ở `hits`, luật nằm ở bộ chiêu. Đổi hình thì không được đụng hai chỗ đó.

Mốc chung của đòn, tính bằng ms ở tốc độ x1:
- `release`: lúc ra chiêu. `hits[]`: lúc từng cú chạm. `vfxEnd`, `recovery`: hết hình, về chỗ.
- `sfx[]`: `{cue, at, hit, lead}`; `lead` là phát sớm bao nhiêu ms.

Trong `acting`:

| Khóa | Làm gì |
| --- | --- |
| `scene: true` | bật sân khấu: có `props`, `parts`, `cam`… |
| `fine: true` | giữ đủ điểm ảnh trên iPhone. Thiếu nó thì máy ít bộ nhớ bỏ một nửa điểm ảnh, nhìn mờ |
| `keys` | đường đi của thân tướng: `{at, ref, dx, dy, rot, s, sx, sy, a, shake, ease, flip, clamp}` |
| `frames` | `[[ms, khung], …]`: khung nào của clip ulti hiện từ lúc nào |
| `ghosts` | tàn ảnh: `{from, to, every, ms, tint, alpha}` |
| `props` | vật hoặc hiệu ứng có đường bay riêng: `{vfx, z, keys, s, frames, until}` |
| `parts` | hạt: `{at, ms, n, ref, kind}`, `kind` là `dot`, `streak`, `drop`, `shard`, `sprite` |
| `ribbons`, `chains` | vệt theo đường bay, dây nối hai đường |
| `victim`, `victims`, `victimAll`, `victimLag` | địch bị hất, bẹp, văng |
| `cam`, `shakes`, `grades` | máy quay, rung, phủ màu sân (không phủ trắng) |
| `words` | chữ bút lông đóng lên sân |
| `painter`, `bytes`, `palettes`, `front` | cảnh vẽ toàn màn, dùng cho lửa, băng, tranh lớn |

Quy ước:
- `dx` dương là về phía địch, `dy` dương là xuống, đơn vị là một chiều cao thân. Phe bên kia tự lật gương, không viết hai bản.
- `ref`: `home` chỗ đứng, `target` mục tiêu, `foes` giữa đội địch, `foe0`…`foe5` từng ô, `stage` giữa màn hình.
- Khóa bỏ trống thì giữ giá trị của mốc trước. `ease`: `step`, `linear`, `in`, `out`, `io`, `hit`.
- Mốc cuối của `keys` phải về `home`, `a: 1`, `rot: 0`, `s: 1`. Thiếu là tướng kẹt lệch hoặc mất hình.
- `z` của `props`: `floor` dưới chân mọi người, `mid` quanh tướng, `over` trên cùng.
- `cinematic.impact.flash` là 0.

Mẫu ngắn đang chạy trong game (Tàn Nguyệt, một nhát chém):

```json
{"vfx": "vfx-ult-nhat", "z": "over", "s": 2.5, "until": 1010,
 "frames": [[670, 0], [755, 1], [860, 2], [925, 3]],
 "keys": [
  {"at": 670, "ref": "stage", "dx": -0.4, "dy": -0.7, "s": 0.5, "rot": -44, "a": 0, "clamp": false},
  {"at": 690, "a": 0.9},
  {"at": 755, "ref": "target", "dx": -0.06, "dy": -0.5, "s": 1, "rot": -14, "ease": "in"},
  {"at": 870, "s": 1.05, "rot": -11, "ease": "out"},
  {"at": 1010, "s": 1.1, "a": 0.8}]}
```

Cú chạm là mốc 760 trong `hits`, nên nét chém tới địch ở 755 và nằm lại một chút rồi mới tan.

Ulti nên mở ra đọc trong `hero.json`: `tan-nguyet` (gọn, đủ bốn nhịp), `tuyet-vo-ngan` (băng khung lớn), `ky-nuong` (chữ và đổi chỗ địch), `cu-luc` (nhấc địch làm vũ khí), `hoa-tinh-lan` (cảnh vẽ toàn màn).

## 5. Nhịp lực
- Lấy đà chậm và giữ dáng, lao nhanh gấp nhiều lần, dừng cứng khi chạm.
- Hình chạm, số máu và tiếng cùng một lúc, lệch không quá một khung hình.
- Cú cuối nặng nhất: địch bẹp, văng, rồi mới dậy.
- Hình cuối ở lại 0,6–1 giây sau cú cuối, tan từ từ, còn bụi hoặc vệt sàn.

## 6. Sau mỗi lần sửa
1. `node scripts/hero/resync-authored-runtime.mjs`, vì dữ liệu tướng nằm cả trong `battle.html`.
2. Dựng game, chụp ảnh tĩnh, soi theo [capture-review.md](capture-review.md).
3. Chạy test của tướng, `tests/ult-scene.test.mjs`, `tests/global-custom-alpha.test.mjs`.
4. Tướng mới dùng `scene` phải có trong danh sách của `tests/ult-scene.test.mjs` và có hàng `ultimate: "original"` trong `src/runtime/vfx-timing.json`.
