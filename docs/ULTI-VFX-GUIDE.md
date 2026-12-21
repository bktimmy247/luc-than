# Hướng dẫn làm VFX ulti cho đẹp — 5 tiêu chuẩn của chủ dự án (bản 2D)

- Ngày khóa: 14/12/2026. Áp dụng cho mọi agent sửa hoặc làm mới **ultimate** (animation, VFX, camera, SFX) của tướng authored (`assets/characters/<slug>/hero.json`).
- Nguồn: 5 tiêu chuẩn chủ dự án đặt ngày 14/12/2026, bản tùy biến cho 2D đã được chủ dự án chọn ("Hướng 1"), và bản thử ulti Thạch Diện Phật Tử.
- Sổ tay chi tiết từng bước (khối hoa mỹ, không chớp trắng, lấp mép, quay video, test): `docs/VFX-HUONG-DAN-CHI-TIET.md`.
- Đọc kèm: `docs/COMBAT-HIT-FEEDBACK-STANDARD.md` (số damage, bóng chân), `docs/GLM-HERO-VFX-SFX-GUIDE.md` (chọn asset, ZIP tướng), `docs/HERO-INTEGRATION-STANDARD.md` (cấu trúc tướng). Tài liệu này không thay các tài liệu đó; nó nói riêng về **cảm giác ulti**.

## 1. Năm tiêu chuẩn (nguyên văn chủ dự án)

1. Animation phải có trọng lượng, quán tính, anticipation, impact và follow-through.
2. VFX phải có nhiều lớp, shader động, geometry chi tiết và timing chuyên nghiệp.
3. Ultimate phải có cinematic camera và cảm giác bùng nổ.
4. Không dùng hình khối primitive, hiệu ứng đèn LED rẻ tiền hoặc billboard phẳng để thay thế geometry 3D phức tạp.
5. SFX phải có chiều sâu, lực va chạm và đồng bộ với animation.

Thêm hai quy tắc chủ dự án đã nói (13/12/2026): **học VFX đang có trong repo trước rồi xây thêm lên; không thay cái đã đẹp.** Và không dùng tín dụng ElevenLabs khi chưa có đồng ý của chủ dự án.

## 2. Hiểu tiêu chuẩn trong game này

Trận đánh vẽ bằng **canvas 2D**, tướng và VFX là sprite vẽ tay theo khung, chạy chính trên **iPhone Safari**. Chủ dự án đã chọn **Hướng 1: giữ 2D, không thêm WebGL hay 3D**. Đổi công nghệ là quyết định của chủ dự án, agent không tự làm.

| Tiêu chuẩn | Trong 2D nghĩa là |
|---|---|
| 1. Trọng lượng, anticipation, impact, follow-through | Nhịp thời gian: pha gồng đọc được, camera nghiêng vào người tung chiêu, hitstop 80–140 ms ở cú trúng chính, mục tiêu lóe trắng và bị đẩy lùi rồi hồi về có quá đà ~10%, dư âm ≥ 400 ms. Lunge/dash dùng ease, không trượt đều. |
| 2. Nhiều lớp, "shader động", timing | Tối thiểu 4 lớp: **dưới** (vết cháy/decal phối cảnh trên nền), **thân** (clip VFX vẽ tay), **trước** (mảnh vỡ, tia lửa, bụi), **màn hình** (tối nền, lóe). "Shader động" = méo ảnh từ pixel thật của cảnh (khúc xạ, sóng xung kích) + lớp sáng cộng (bloom) + đổi tông theo pha. Mỗi lớp có thời điểm vào/ra riêng, không bật tắt cùng lúc. |
| 3. Cinematic camera, bùng nổ | Dùng đủ bộ có sẵn: `dim`, `zoom`, `impact`, `slowmo` (+ `feel.push`). Camera luôn về chỗ cũ, rung có giới hạn, không quá nửa giây. Tiếng, lóe, rung, hitstop rơi vào **cùng một khung trúng**. |
| 4. Không primitive / billboard | Chủ thể của hiệu ứng phải là **ảnh vẽ tay hoặc pixel thật** của cảnh (ví dụ mảnh vỡ cắt từ chính nền sân, méo ảnh nền). Hình vẽ bằng code (vòng tròn, gradient, tia thẳng) chỉ được làm **lớp phụ** cho ánh sáng hoặc méo, không bao giờ là chủ thể. Chiều sâu: decal theo phối cảnh nền, bóng đổ, sắp theo trục y, che khuất trước/sau nhân vật. |
| 5. SFX chiều sâu, lực, đồng bộ | Mỗi tiếng ulti đủ lớp: đầu nhọn (transient), thân, trầm (sub), đuôi vang. Đỉnh âm trùng khung trúng, lệch tối đa 1 khung (~33 ms). Tiếng của người tung chiêu không bị cắt khi trúng nhiều mục tiêu. |

## 3. Trước khi sửa: đọc và giữ

1. Mở `assets/characters/<slug>/hero.json` → `battle.actions.ultimate`: `release`, `hits[]`, `recovery`, `vfxEnd`, `sfx[]`, `area`, `lunge`, `cinematic`.
2. Xem ulti đang chạy trong game thật (preview build) ở tốc độ x1 và x3 trước khi đổi gì. Ghi lại cái gì đã đẹp.
3. **Mọi khối chủ dự án đã tinh chỉnh giữ nguyên từng byte** (`dim`, `zoom`, `slowmo`, `impact`, `cutin`, `storm`, `quake`, `area.*`…). Chỉ **thêm** khối mới. Nếu thấy một khối cũ không khớp checklist (ví dụ slowmo dài hơn 140 ms), ghi vào PR để chủ dự án quyết, không tự sửa.
4. Nếu ulti có đường vẽ riêng (`area.sweep` của Chu Tước, `ultimate.solar` của Kim Ô, `quake`, pounce), đọc đường đó trong `src/runtime/authored-hero.js` trước. Xem mục 8.

## 4. Bộ công cụ cinematic có sẵn (`battle.actions.ultimate.cinematic`)

Mọi thời gian tính bằng ms trên đồng hồ hành động (action clock, `src/runtime/vfx-clock.js`), tính từ lúc bắt đầu cast, trừ khi ghi khác.

| Khối | Trường | Tác dụng |
|---|---|---|
| `dim` | `from, full, to, out, alpha, color` | Tối nền. |
| `zoom` | `from, full, to, out, amount, focus` (`"enemies"`) | Camera đẩy vào khi trúng rồi lùi ra. `amount` 0.05–0.075. |
| `slowmo` | `at, ms, factor` | Hitstop. Thời gian thật ≈ `ms / factor` ở tốc độ x1. Muốn 80–140 ms với `factor 0.06` thì `ms` ≈ 5–8. |
| `impact` | `hit, flash, flashMs, flashColor, shake, shakeMs` | Lóe màn hình + rung ở hit số `hit`. Đặt `shake: 0` nếu ulti đã có `quake` riêng sở hữu rung. Bỏ hẳn khối nếu chủ dự án muốn tối đều không lóe. |
| `feel` | xem bảng dưới | Lớp cảm giác ulti hướng 1 (opt-in). |

**Lớp `cinematic.feel`** (mã ở `src/runtime/authored-hero.js`, khối `ultimate "feel" layer`; nếu chưa thấy `authoredFeelImpact` trong main thì lớp này còn ở PR nháp `feat/ult-feel-huong-1`, chờ chủ dự án duyệt):

| Khối | Trường | Tiêu chuẩn | Giá trị khởi điểm (Thạch Diện) |
|---|---|---|---|
| `push` | `from, full, to, out, amount` | anticipation: camera nghiêng vào người tung chiêu khi gồng | `500, 1700, 1790, 260, 0.06` |
| `charge` | `from, to, radius, strength` | anticipation: cảnh quanh người tung chiêu bị hút vào (méo pixel thật) | `900 → release, 1.5, 0.09` |
| `victim` | `flash, flashMs, knock, lift, delay, knockMs, recoverMs` | impact + follow-through trên mọi mục tiêu | `0.95, 170, 0.22, 0.05, 110, 150, 520` |
| `shock` | `radius, strength, ms, squash` | impact: sóng xung kích méo nền theo phối cảnh | `1.9, 0.1, 560, 0.42` |
| `debris` | `n, size, up, spread` | follow-through: mảnh cắt từ nền sân văng lên, nảy, nằm lại; bụi | `9, 0.1, 1.2, 0.8` |
| `scorch` | `ms, alpha, glow` | follow-through: vết cháy phối cảnh + ánh dội ngắn | `2200, 0.42, "#ffd36e"` |
| `bloom` | `alpha, scale` | nhiều lớp: lượt vẽ cộng thứ hai của clip VFX | `0.3, 1.2` |
| `hit` | số | hit nào kích `victim/shock/debris/scorch` | `0` |

Kích thước (`knock`, `lift`, `radius`, `size`…) tính theo chiều cao thân tướng, nên cùng số dùng được cho tướng to nhỏ khác nhau. Mặc định an toàn và rẻ: không dùng `ctx.filter`, không `shadowBlur`; méo ảnh chỉ chép vùng quanh sóng; mảnh vỡ tối đa 48. `REDUCED_MOTION` chỉ giữ lóe và vết cháy.

Ghi nguồn trong khối: thêm `"source": "huong-1 <ngày> <ghi chú>"` để agent sau biết khối nào là mới.

**Nền ulti `cinematic.backdrop`** (chủ dự án 14/12/2026, "Làm cả 6 đi", rồi "học Kim ô ... làm cho thật"): một cảnh sau lưng các tướng, cho những ulti mà cả bầu trời hay cả sân đổi theo chiêu. Làm **đúng cách nền ulti Kim Ô**: mọi pixel cố định được vẽ sẵn ngoài game (nhiễu fbm có chiếu sáng cho khói/mây, tia sáng god-ray, vết nứt, caustic, tán lá, sprite vẽ tay) rồi xuất thành atlas có hash trong gói VFX của tướng (clip `vfx-bd-*`). Lúc chạy chỉ: chỉnh màu cả sân bằng một lớp `multiply` (sân giữ nguyên vân đá), rồi di chuyển, mờ dần, chồng các lớp ảnh: khói trôi (`source-over`), ánh sáng và vết nứt phát sáng (`lighter`), vài chục sprite. **Không vẽ chủ thể bằng hình code** (vòng tròn, gradient, đa giác): bản đầu làm vậy và trông như đồ chơi trẻ con. Vẽ trong không gian thế giới ngay sau `dim`, trước mọi tướng, nên tướng và VFX vẫn sáng ở trên. Không `ctx.filter`, không `shadowBlur`, không vòng lặp từng pixel. `REDUCED_MOTION` đứng yên khói và hạt; khi bỏ qua (skip) thì nền tắt như cut-in; ảnh chưa tải xong thì không vẽ gì (ảnh được chờ trước khi tung chiêu và làm nóng lúc vào trận).

| Trường | Tác dụng |
|---|---|
| `theme` | `rockfall` (Thạch Thai), `lantern-night` (Đăng Lung), `eyes` (Bách Nhãn), `firesky` (Chúc Long), `abyss` (Hải Nhãn), `spring` (Thanh Đế). Thêm chủ đề mới: một hàm trong `scripts/hero/ult_backdrops/themes.py` (vẽ ảnh) và một hàm trong `AUTHORED_BACKDROPS` ở `src/runtime/authored-hero.js` (dựng lớp). |
| `from, full, to, out` | Như `dim`: hiện dần, giữ, tắt dần. Đặt `from` bằng `dim.from` và `to + out` không vượt cuối ulti. |
| `alpha` | Độ đậm khói/mây/tán lá khi đầy (mặc định 0.9). |
| `ground` | Độ đậm các lớp mặt sân (vết nứt, caustic, vệt sáng; mặc định 1). Giảm nếu sân bị chìm. |
| `art` | Các clip ảnh cảnh cần (`vfx-bd-cloud`, `-light`, `-ground`, `-sprites`, `-extra`). Script build tự ghi. |
| `source` | Ghi nguồn, như các khối khác. |

Ảnh: `python3 scripts/hero/build-ult-backdrops.py` (numpy + PIL, seed cố định, khoảng 1 phút) vẽ lại cả 6 cảnh, xoá ảnh `vfx-bd-*` cũ, ghi `name-<sha8>.webp`, dòng provenance và `backdrop.art`; `--preview DIR` xuất ảnh ghép để xem. Sau đó chạy `node scripts/hero/resync-authored-runtime.mjs`. Ngân sách: mỗi trang ≤ 12 MiB giải nén, cả cảnh của một tướng ≤ 10 MiB (hiện 5,2 đến 8,8 MiB; Kim Ô dùng khoảng 43 MiB).

Test: `tests/ult-backdrop.test.mjs` kiểm hash, kích thước, phép tính lưới và ngân sách của atlas, rồi chạy mọi chủ đề qua cả cửa sổ trên canvas ghi lệnh (không NaN, nguồn ảnh nằm trong atlas, alpha và chế độ hoà trộn hợp lệ, save/restore cân, số lệnh vẽ có giới hạn, không vẽ khi skip hay khi ảnh chưa tải).

### `spectacle`: màn lớn của ulti (15/12/2026)

Chủ dự án xem video tham khảo thứ hai rồi chọn "làm 2,3,4": một màn lớn riêng cho mỗi ulti, vẽ sẵn theo phong cách của mình, không chép tranh của game khác. Giống `backdrop`, mọi điểm ảnh được vẽ offline vào gói VFX của tướng (`vfx-sp-main`, `vfx-sp-spark`, `vfx-sp-ground`); lúc chạy chỉ dời, co giãn và làm mờ các ô ảnh. Có hai lượt: ánh sáng mặt sân vẽ dưới các tướng (trong `drawAuthoredCinematic`), còn màn chính vẽ trên các tướng (cuối `drawAuthoredHeroVfx`), nên động tác của tướng và VFX trên từng mục tiêu vẫn thấy rõ. Chỉ là hình: đòn đánh, mốc `release`, sát thương và âm thanh giữ nguyên.

| Trường | Ý nghĩa |
|---|---|
| `kind` | `herd`: đàn thú hồn phi xuyên từng hàng địch, lần lượt quanh đòn trúng. |
| `count` | (`herd`) số con thú, mặc định 5. |
| `lead` | (`herd`) số ms con đầu tiên xuất phát trước đòn trúng, mặc định 420. |
| `alpha` | Độ đậm chung (mặc định 1). |
| `art` | Ba clip `vfx-sp-*`, được chờ trước khi ra đòn và nạp sẵn lúc vào trận. Script build tự ghi. |

Đang dùng: hổ hồn cho Bạch Hổ Sát Thần (dáng con hổ trong chính ulti của tướng, làm thành hồn sáng). Chủ dự án đã xem video trước/sau và không giữ ba kiểu còn lại (trăng khuyết cho Mộ Bia, Xích Nhật, Ngư Cốt; lân lửa cho Hoả Tinh Lân; cổng gương cho Kính Hồ Yêu), nên các kiểu đó đã được gỡ hẳn, năm tướng ấy giữ ulti như trước.

Giữ trong khung: đường đi được kẹp để ô ảnh không vượt mép 1600x870, tia lửa mờ hẳn trước khi chạm mép, vệt sáng mặt sân cũng bị kẹp. Giảm chuyển động (REDUCED_MOTION) và khi skip thì không vẽ; ảnh chưa giải mã xong thì không vẽ.

Ảnh: `python3 scripts/hero/build-ult-spectacles.py` (numpy + PIL, seed cố định, vài giây) vẽ lại bộ của Bạch Hổ, xoá ảnh `vfx-sp-*` cũ, ghi `name-<sha8>.webp`, dòng provenance và khối `spectacle`; `--preview DIR` xuất ảnh để xem. Sau đó chạy `node scripts/hero/resync-authored-runtime.mjs`. Ngân sách: mỗi tướng ≤ 8 MiB giải nén (Bạch Hổ hiện khoảng 2,7 MiB).

Test: `tests/ult-spectacle.test.mjs` kiểm hash, kích thước và ngân sách atlas, kiểm năm tướng bị bỏ không còn khối hay ảnh `vfx-sp-*`, rồi chạy từng khung của cả ulti với 6, 1 và 2 mục tiêu trên canvas ghi lệnh có theo dõi phép biến đổi: không NaN, save/restore cân, mọi ô ảnh nằm trong khung, không vẽ ngoài cửa sổ, không vẽ khi giảm chuyển động, skip hay ảnh chưa tải.

## 5. Các bước làm một ulti

1. **Chia pha** trên giấy: gồng → release → impact (hit chính) → dư âm. Ghi ms của từng pha từ `release`, `hits[]`, `recovery`.
2. **Anticipation**: `feel.push` từ đầu pha gồng tới `release`; `feel.charge` nếu chiêu "tụ lực". Kiểm ở x3 vẫn đọc được.
3. **Impact**: `slowmo.at` = thời điểm hit chính, 80–140 ms thật. `impact` lóe 100–160 ms, rung ≤ 500 ms. `zoom` đẩy vào đúng hit. `feel.victim` lóe 120–180 ms, knock có hồi ≥ 400 ms.
4. **Lớp**: đếm đủ 4 lớp (dưới `scorch`/decal; thân clip VFX vẽ tay; trước `debris`/tia lửa vẽ tay; màn hình `dim`/`impact`). Thêm `bloom` nếu clip vẽ theo từng nạn nhân.
5. **Follow-through**: `scorch.ms` ≥ 400 (thường 1800–2400), `debris` rơi và nằm lại. Không cắt dư âm trước `recovery`.
6. **SFX**: xem mục 6.
7. **Resync và test**: xem mục 9.
8. **Quay video trước/sau** (mục 10), điền checklist (mục 11) vào PR, mở **PR nháp**.

## 6. SFX

- Cue khai báo trong `battle.actions.ultimate.sfx[]` (`{"cue", "at": "release"|"hit", "lead"}`), file nằm ở `assets/audio/sfx/<slug>/…` và được ánh xạ cue → file trong `hero.json`.
- **Mỗi cue mới phải có trong bản đồ cue đã gấp** ở `src/ui/folded/mobile-render-sfx-head.html` (`const authoredFiles = {...};`). Thiếu là build hỏng ở hero doctor (`scripts/build/hero-doctor.mjs`). Kiểm và làm mới bằng `authoredSfxMap` của `scripts/authored-hero-install.mjs`:

```bash
node --input-type=module -e "
import {readFileSync,writeFileSync} from 'node:fs';
const {loadAuthoredHeroes,authoredSfxMap}=await import(process.cwd()+'/scripts/authored-hero-install.mjs');
const map=authoredSfxMap(loadAuthoredHeroes(process.cwd()));
const p='src/ui/folded/mobile-render-sfx-head.html',s=readFileSync(p,'utf8'),k='const authoredFiles = ';
const i=s.indexOf(k)+k.length,j=s.indexOf(';\n',i),out=s.slice(0,i)+JSON.stringify(map)+s.slice(j);
console.log(out===s?'IN SYNC':'STALE');if(process.argv.includes('--write'))writeFileSync(p,out);
" -- --write
```

- Tiếng trúng chính: có đầu nhọn, thân, trầm, đuôi. Ghép từ thư viện âm thanh đã có trong repo trước; tạo mới bằng ElevenLabs chỉ khi chủ dự án đồng ý.
- Đỉnh âm lệch khung trúng tối đa ~33 ms. Đo bằng dạng sóng, không đoán.
- **Giới hạn 6 tiếng cùng lúc**: tiếng phản ứng của nạn nhân phải phát ở ưu tiên thấp (`priority 0`) để không cắt tiếng ulti của người tung chiêu khi trúng nhiều mục tiêu. Nếu runtime SFX của main chưa có tham số `priority` trong `src/ui/audio-sfx-runtime.js`, bản sửa đang ở PR nháp `feat/ult-feel-huong-1`; đừng tự viết lại lần nữa.
- `src/ui/audio-sfx-runtime.js` và `src/ui/folded/mobile-render-sfx-head.html` chứa cùng một runtime; sửa một bên thì sửa bên kia y hệt.

## 7. Hiệu năng điện thoại

- Ngân sách ảnh: atlas idle trong trận ≤ 8 MiB, trang khác ≤ 12 MiB (xem `AGENTS.md`).
- Méo ảnh (`charge`, `shock`) tốn mỗi khung: giữ `radius` ≤ ~2 thân, `shock.ms` ≤ ~650 ms, không chồng nhiều sóng lớn cùng lúc.
- Không thêm `ctx.filter` hay `shadowBlur` trong lớp chạy mỗi khung.
- **Chưa ai đo FPS trên iPhone thật cho lớp feel.** Báo rõ "iPhone NOT_RUN" nếu chưa đo; Chrome responsive không thay iPhone.

## 8. Giới hạn đã biết

- `feel` chỉ được kích trong vòng lặp `hits[]` thường. **Chưa nối** cho `area.sweep` (Chu Tước) và `ultimate.solar` (Kim Ô). Muốn dùng cho hai tướng này phải nối `authoredFeelImpact` vào đúng đường của chúng trước, có test.
- `feel.bloom` chỉ chạy khi `area` vẽ clip theo từng nạn nhân; với `area.single` thì không có tác dụng.
- Ulti có `quake` riêng: đặt `impact.shake: 0` để không rung hai lần.
- Khối `slowmo` chủ dự án đã chọn dài (ví dụ Lăng Tiêu `{at 4600, ms 180, factor 0.3}`) là chậm lại, không phải đóng băng; giữ nguyên, ghi vào PR.

## 9. Resync và kiểm thử

```bash
node scripts/hero/resync-authored-runtime.mjs          # nhúng lại runtime + dữ liệu tướng vào battle.html
node scripts/hero/resync-authored-runtime.mjs --check  # phải in IN SYNC
node --test tests/<các test liên quan>.test.mjs
npm test                                               # đầy đủ; cần build (sharp)
```

- `battle.html` không sửa tay; luôn sinh lại bằng lệnh resync.
- Thêm test cho mỗi tướng: khối `feel` tồn tại và trong khoảng checklist (lóe 120–180 ms, knock > 0, hồi ≥ 400 ms, `scorch.ms` ≥ 400, `feel.hit` < số hit), các khối chủ dự án đã tinh chỉnh giữ nguyên (`assert.deepEqual`), tướng không opt-in không có `feel`, và `battle.html` có nhúng dữ liệu mới. Mẫu: `tests/ult-feel-rollout.test.mjs` (trên nhánh `feat/ult-feel-huong-1`).
- `npm test` cần `npm run build`, mà build cần `sharp` (devDependency). Cài thư viện repo cần chủ dự án đồng ý trước. Nếu chưa cài được, chạy các test không cần build và **ghi rõ test nào chưa chạy**.

## 10. Video trước và sau (bắt buộc cho mỗi ulti)

- **Trước** = main hiện tại, **sau** = nhánh của bạn. Cùng đội hình, cùng vị trí mục tiêu, cùng tốc độ. Quay ở **x1**, thêm một bản **x3** nếu pha gồng ngắn.
- Ghép cạnh nhau (trái trước, phải sau) và một ảnh nhiều khung chụp các nhịp: gồng, khung trúng, +150 ms, +400 ms, hết dư âm. Ví dụ ghép:

```bash
ffmpeg -i truoc.mp4 -i sau.mp4 -filter_complex "[0:v][1:v]hstack=inputs=2" -c:v libx264 -crf 20 -pix_fmt yuv420p <slug>-ult-truoc-sau.mp4
```

- Nguồn quay: game thật trên preview build (Chrome, khung iPhone 390×844 hoặc màn ngang 844×390), hoặc một harness Node chạy chính runtime thật (`src/runtime/*.js` + dữ liệu nhúng trong `battle.html`) vẽ ra canvas. Harness kiểu này cần thư viện canvas cho Node, **không có trong repo**: hỏi chủ dự án trước khi cài.
- Đính kèm video và ảnh nhịp vào PR. Không có video thì nói rõ là chưa có, không báo hoàn tất.

## 11. Checklist cho mỗi ulti (dán vào mô tả PR)

- [ ] Có pha gồng đọc được ở x3
- [ ] Hitstop 80–140 ms ở cú trúng chính
- [ ] Mục tiêu lóe trắng 120–180 ms, bị đẩy lùi, hồi về có quá đà
- [ ] Ít nhất 4 lớp: dưới, thân, trước, màn hình
- [ ] Chủ thể là ảnh vẽ tay hoặc pixel thật; hình vẽ bằng code chỉ làm lớp phụ
- [ ] Camera đẩy vào, rung có giới hạn (≤ 500 ms), về vị trí cũ
- [ ] Tiếng trúng có đầu nhọn, thân, trầm, đuôi; đỉnh lệch tối đa 1 khung
- [ ] Tiếng người tung chiêu không bị cắt khi trúng nhiều mục tiêu
- [ ] Cue mới có trong bản đồ cue đã gấp; `resync --check` IN SYNC
- [ ] Khối chủ dự án đã tinh chỉnh giữ nguyên từng byte
- [ ] Atlas trong ngân sách; FPS đã đo trên iPhone (hoặc ghi iPhone NOT_RUN)
- [ ] Video trước và sau + ảnh các nhịp đính kèm
- [ ] PR nháp; không gộp vào main khi chưa có chủ dự án duyệt

## 12. Nên và không nên

**Nên**
- Học ulti đẹp nhất hiện có (Thạch Diện, Lăng Tiêu, Hỏa Tinh Lân, Dạ Diệp, Chu Tước) và xây thêm lên.
- Thêm khối mới, giữ khối cũ; ghi `source` vào khối mới.
- Dùng pixel thật của cảnh (méo nền, mảnh cắt từ nền) cho chiều sâu.
- Cho mỗi lớp vào/ra theo pha riêng; dư âm kéo dài sau cú trúng.
- Báo riêng: test đã chạy, test chưa chạy, Chrome responsive, iPhone thật, production.

**Không nên**
- Không làm chủ thể hiệu ứng bằng vòng tròn, gradient, tia thẳng vẽ bằng code, hay chấm sáng kiểu đèn LED.
- Không thay VFX vẽ tay đang đẹp bằng thứ vẽ bằng code.
- Không phủ tranh chân dung tướng to lên màn hình khi ulti. Chủ dự án 14/12/2026 đã thử bản tranh to cho Chúc Long Hỏa Đồng và Thạch Thai Mẫu rồi bỏ: "như thế diễn hoạt tướng sẽ ko thấy ... ko cần tranh mà là nhân vật diễn hoạt luôn trên nền background đó thôi miễn nền đẹp hoành tráng". Muốn hoành tráng hơn thì làm nền, để tướng diễn hoạt trên đó.
- Không để hiệu ứng ulti chạm mép khung ảnh thành đường cắt thẳng (chủ dự án 14/12/2026: "bị ulti chạm mép frame nên nhìn ko tự nhiên"). Cũng không làm mờ hay cắt bớt mép: cả bản mờ 34/70 px lẫn bản mềm mép 8/16 px đều bị bỏ ("đừng làm mờ và cắt đi như thế"). Chỗ thiếu thì bổ sung thêm hiệu ứng, lấy phần đối xứng bên kia của chính khung đó ("mirro phía bên đối diện của vfx đó để nó cảm giác đầy đặn"): chạy `python3 scripts/hero/fill-vfx-edges.py <slug>...` trên atlas vừa tách nền (tự tìm trục đối xứng của hiệu ứng, `--axis` để chỉ định tay, `--dry` để xem trước). Script lấp góc Gemini bị khoét bằng phần lật đối xứng ở những khung có hiệu ứng chạm góc đó, và nới ô sang trái/phải (tối đa 96 px) ở những hàng còn chạm mép để hiệu ứng kết thúc tự nhiên như phía bên kia; pivot dịch theo phần nới bên trái nên clip không xê dịch, không nhỏ đi. Xem kết quả từng tướng trước khi giữ: hiệu ứng lệch một phía (quái thú, mũi tên, quả cầu bay) bị lật sẽ sinh bản sao, nên để nguyên (14/12/2026 để nguyên chuc-long-hoa-dong, dang-phat-yeu-co, hau-tho-dia-mau, kho-lau-cham-nu, toan-ban-thuong-nhan, trung-co-dong-tu). Mép trên/dưới chưa lấp được vì phải tăng chiều cao ô, làm đổi cỡ vẽ của clip.
- Không sửa tay `battle.html` hoặc `dist/`.
- Không thêm WebGL/3D, không cài thư viện mới khi chủ dự án chưa đồng ý.
- Không dùng tín dụng ElevenLabs khi chưa có đồng ý.
- Không để lóe, rung, hitstop và tiếng lệch nhau; không rung quá nửa giây; không để camera lệch sau ulti.
- Không gộp vào main khi chưa có chủ dự án duyệt trên GitHub.

## 13. Biến thể dàn cảnh `area.stageVariant` (14/12/2026)

Chủ dự án (14/12/2026): trong cùng một kiểu dàn cảnh, các tướng không được trông giống nhau; ví dụ "rơi từ trời" có thể rơi nhiều đợt, hoặc một đợt nhưng nhiều mảnh phủ kín sân địch.

- Khối mới `battle.actions.ultimate.area.stageVariant` nằm ngay sau `area.stage`; `area.stage` giữ nguyên. Mã: `authoredStageVariant`, `drawAuthoredStagePieces`, `drawAuthoredStageLinks` trong `src/runtime/authored-hero.js`.
- Biến thể ghép **nhiều mảnh của cùng clip vẽ tay**, mỗi mảnh có thời điểm chạm, cỡ, cách vào (rơi, mọc lên, lướt qua, quay quanh, cuộn vào) và vị trí riêng. Không mảnh nào chạm cùng lúc với mảnh khác (cách nhau ≥ 30 ms), tối đa 12 mảnh, bloom chỉ trên mảnh chính, mảnh muộn mờ dần trước khi chiêu kết thúc.
- Sát thương vẫn trúng mỗi địch một lần, đúng lúc mảnh của địch đó chạm (hoặc lúc mảnh đang lướt đi qua), hit đầu đúng `hits[0]`, hit cuối trước `vfxEnd - 320`.

| Kiểu `area.stage.mode` | `kind` có sẵn |
|---|---|
| erupt / fall | `satellites` (nổ chính + nổ phụ lan dưới từng địch), `scatter` (đánh rải rác ngẫu nhiên), `sprout` (mọc lác đác khắp sân), `grow` (lớn dần thành khổng lồ), `pulse` (nhiều nhịp to dần), `rain` (một đợt nhiều mảnh rơi phủ sân), `waves` (nhiều đợt theo hàng, to dần), `colossal` (một khối khổng lồ, bóng đổ báo trước, hai vòng chấn động) |
| wave | `lanes` (nhiều làn song song), `wall` (bức tường nhiều làn), `ranks` (nhiều hàng nối nhau), `drift` (trôi bập bềnh), `cross` (hai phía lao vào), `trail` (để lại mảnh nở phía sau) |
| volley | `salvo` (nhiều loạt), `pillars` (cột bùng lần lượt gần ra xa), `rain`, `gaze` (mắt chính + nhiều mắt nhỏ lơ lửng) |
| chain | `hop` (mảnh nhỏ bung ở từng địch), `fork` (tách hai nhánh mỗi lần nhảy), `web` (kết mạng rồi nở giữa mạng), `strings` (giật dây từ trên cao) |
| pull | `implode` (co lại rồi nổ bung), `orbit` (xoáy nhỏ quay quanh), `ring` (từ vòng ngoài cuộn vào), `mirror` (bóng phản chiếu lệch nhịp) |

- Tinh chỉnh tùy chọn: `n`, `fill`, `size: [min,max]`, `step`, `delay`, `lift`, `mainSize`, `fallMs`, `riseMs`, `weave`, `alternate`. Ghi `source` như mọi khối mới.
- Test: `tests/ult-stage-variant.test.mjs`. Thạch Diện giữ một vụ nổ duy nhất làm mẫu.
- 17/12/2026 (chủ dự án: "tiếp tục làm vfx ulti các nhân vật e đề xuất đi"): thêm `area.stage` + `stageVariant` cho ba tướng trước đây bị gỡ kiểu trăng khuyết, lần này chỉ dùng clip ulti vẽ tay của chính tướng: Mộ Bia Kiếm Khách `erupt` + `sprout` (rừng kiếm mộ), Xích Nhật Đao Đồng `fall` + `colossal` với `mainSize` 0.85 (mặt trời đỏ rơi xuống, không chạm mép khung), Ngư Cốt Kiếm Cơ `erupt` + `satellites` (cá voi chính lao xuống, nước bung dưới từng địch). Hoả Tinh Lân không có clip ulti riêng, Kính Hồ Yêu đã có `mirror` từ trước, nên hai tướng này giữ nguyên.
- 17/12/2026 (chủ dự án chọn từ đợt rà soát: "ok vậy e làm các tướng 1 2 45678 nhé"): năm tướng có ulti chỉ đánh **1 địch** (`AUTHORED_KITS` … `ultimate.area:false`) nên `area.stage` chỉ có một nạn nhân; `stageVariant` được chọn để dồn thành màn to nhiều lớp ngay trên địch đó, không rải ra sân trống (rải ra sẽ trông như đánh cả đội): Cân Hồn Phán Quan `pull` + `implode` (impactFrame 14, mainSize 0.85, burstSize 0.65), Đinh Ba Hải Tặc Câm `erupt` (scale 2.0) + `pulse` 0.95 (13), Thiết Hạc Đạo Nhân `erupt` (scale 2.0) + `pulse` 0.8 (15), Thiết Thi Ma Quân `erupt` (scale 2.0) + `grow` 0.8 (10), Trúc Nhân Vô Cốt `erupt` (scale 2.0) + `pulse` 0.95 (17). Với 1 nạn nhân, khung của màn chỉ quanh địch đó, nên địch ở hàng trên (y 340) và hàng sau (x 1235) dễ làm hiệu ứng chạm mép trên/phải: các cỡ trên được chọn để không chạm mép ở mọi ô (các kiểu có mảnh rơi/rải như `scatter`, `rain` chạm mép trên ngay cả khi thu nhỏ). Khi duyệt một tướng đánh 1 địch, quay video với đúng 1 nạn nhân: Mộ Bia, Xích Nhật, Ngư Cốt cũng chỉ đánh 1 địch. Khaos (2 đợt đánh, `stage` cần đúng 1 hit) và Bạch Diện (`battle.owner: legacy`, vẽ bằng runtime riêng trong battle.html) không dùng được `area.stage`.
