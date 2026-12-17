# Hướng dẫn chi tiết làm VFX ulti (cho agent)

- Viết ngày 17/12/2026 theo yêu cầu của chủ dự án: "viết 1 bản hướng dẫn tạo vfx 1 cách tường tận chi tiết để agent khác đọc cũng biết cách làm".
- Tài liệu này là **sổ tay làm việc**: file nào, khối nào, số nào, lệnh nào, sai ở đâu. Nó **không thay** `docs/ULTI-VFX-GUIDE.md` (5 tiêu chuẩn, `feel`, `backdrop`, `spectacle`, `stageVariant`, checklist). Đọc tài liệu đó trước, rồi dùng tài liệu này khi bắt tay làm.
- Mọi quy tắc ở đây đều đến từ lời chủ dự án hoặc từ lỗi đã gặp thật trong các đợt ulti 14–17/12/2026 (PR 528, 530, 550, 553, 554, 555, 557, 560). Mỗi quy tắc ghi kèm lý do để agent sau không tự "sửa cho hợp lý" rồi lặp lại lỗi cũ.

## Mục lục

1. Quy tắc cứng (đọc trước khi làm bất cứ gì)
2. Bản đồ file và đường đi của dữ liệu
3. Một ulti chạy thế nào: đồng hồ, release, hits, stage plan
4. Chỉ dùng hình vẽ tay của chính tướng
5. Các khối hoa mỹ (flourish): `strike`, `sweep`, `wash`, `linger`, `slashes`
6. Không chớp trắng: bảng `AUTHORED_VFX_HOLD`
7. Vệt chém sắc nét
8. Hiệu ứng chạm mép khung: lấp bằng đối xứng, không cắt, không làm mờ
9. Ulti đánh 1 địch và ulti toàn đội: hình và sát thương
10. Quy trình một đợt làm ulti, từ đề xuất đến gộp
11. Quay video trước/sau trong trận thật
12. Kiểm thử, CI và các lỗi có sẵn trên main
13. Làm cùng agent khác và các PR đang mở
14. Lỗi đã gặp và cách tránh
15. Phụ lục: công cụ nhỏ (soi khung, tìm khung trắng, giải mã video, ghép video)

---

## 1. Quy tắc cứng

| Quy tắc | Lý do / nguồn |
|---|---|
| **Không chớp trắng ở bất cứ đâu.** Không lóe màn hình trắng, không khung clip gần trắng, không cut-in trắng, không lóe trắng khi chí mạng. | Chủ dự án 17/12/2026: "e ko được dùng chớp trắng nữa rất khó chịu". Test `tests/ref17-flourish.test.mjs` "no white flash anywhere". |
| **Chủ thể hiệu ứng là hình vẽ tay của chính tướng** (khung trong atlas `vfx-ultimate`, `vfx-basic`… của tướng đó). Code chỉ được dời, co giãn, cắt, nhuộm màu, làm mờ dần. | Chủ dự án 14/12/2026: "e làm như trẻ con vậy đó ... tí code nhìn chán vc". |
| **Không phủ tranh chân dung to lên màn.** Tướng phải diễn hoạt được nhìn thấy. | "như thế diễn hoạt tướng sẽ ko thấy ... nhân vật diễn hoạt luôn trên nền background đó". |
| **Không cắt thẳng, không làm mờ mép** khi hiệu ứng chạm mép khung. Lấp phần thiếu bằng nửa đối xứng. | "ôi e ơi sao e xoá luôn 1 nửa vậy", "đừng làm mờ và cắt đi như thế", "mirro phía bên đối diện". Xem mục 8. |
| **Khối chủ dự án đã chỉnh giữ nguyên từng byte**: `dim`, `zoom`, `slowmo`, `impact`, `cutin`, `storm`, `quake`, `area.*`, `feel`. Chỉ **thêm** khối hoặc khóa mới. Ngoại lệ duy nhất đã được chấp nhận: `area.stageVariant.size`, `mainSize`, `color`. | Test "the change is additive" so với `origin/main`. |
| **Không sửa tay `battle.html` hay `dist/`.** Sau mỗi lần sửa `src/` hoặc `hero.json`, chạy `node scripts/hero/resync-authored-runtime.mjs`; `--check` phải in `IN SYNC`. | `AGENTS.md`. |
| **Không thêm script vá** (patch script) hay chèn bằng regex vào `index.html`/`battle.html`. | `AGENTS.md`. |
| **Không tự gộp PR.** Mỗi lần gộp cần chủ dự án nói rõ bằng lời ("Gộp đi", "Đồng ý, gộp 532 và 533"…). Câu chọn tướng ("Làm cả 7") **không** phải lời cho gộp. | Quy tắc dự án. |
| **Âm thanh ulti giữ nguyên** trừ khi chủ dự án yêu cầu riêng. Không đổi `playbackRate`, không đổi cao độ, không âm tổng hợp bằng code, không dùng ElevenLabs. | Chủ dự án đã bác bộ âm mới: "ko ưng các âm thanh này ... âm thanh thì giữ nguyên". |
| **Không cài thư viện, không tải trình duyệt** khi chưa có đồng ý. Không đăng nhập Facebook để xem video tham khảo. | Quy tắc dự án. |
| **iPhone thật: báo `NOT_RUN`** nếu chưa đo. Chrome responsive không thay iPhone. | `docs/ULTI-VFX-GUIDE.md` mục 7. |
| PR: không commit rỗng, không đóng rồi mở lại PR, không mở link preview Vercel. | Quy tắc dự án. |

---

## 2. Bản đồ file và đường đi của dữ liệu

```
assets/characters/<slug>/hero.json        dữ liệu tướng; ulti ở battle.actions.ultimate
assets/vfx/<slug>/provenance.json          gói VFX của tướng (hero.json → "vfxMeta"); clips{} + nguồn gốc
assets/vfx/<slug>/<clip>-<sha8>.webp       atlas khung vẽ tay (hero.json → "vfxBase" + clip.file)
src/runtime/authored-hero.js               runtime vẽ ulti/VFX của tướng authored (nguồn thật)
src/runtime/vfx-clock.js                   đồng hồ hành động (ms tính từ lúc cast, theo tốc độ trận)
src/domain/combat/splus-mechanics.mjs      luật chiến đấu: sát thương ulti, số mục tiêu
scripts/hero/resync-authored-runtime.mjs   nhúng runtime + dữ liệu tướng vào battle.html
battle.html                                SINH RA. Không sửa tay.
dist/                                      SINH RA bởi npm run build. Không sửa tay.
tests/ult-*.test.mjs, tests/ref17-flourish.test.mjs   test của các đợt ulti
scripts/qa-ref17-ult-recording.mjs         quay ulti trong trận thật (Chrome headless)
.github/workflows/ref17-ult-recording.yml  chạy bản quay trên CI cho nhánh trước (main) và sau (PR)
```

**Clip trong gói VFX** (`provenance.json` → `clips["vfx-ultimate"]`):

| Trường | Ý nghĩa |
|---|---|
| `file` | tên atlas `.webp` (có hash). |
| `frames`, `cols`, `rows` | số khung và lưới của atlas. Khung `f` nằm ở cột `f % cols`, hàng `floor(f / cols)`. |
| `cellW`, `cellH` | cỡ một ô (px). |
| `frameMs` | mỗi khung kéo bao lâu (thường 60–90). |
| `pivot`, `foot` | điểm neo trong ô (x, y). |
| `blend` | `source-over` hoặc `lighter`. |
| `keying` | cách tách nền; nếu có "edges filled by scripts/hero/fill-vfx-edges.py" là đã lấp mép trên atlas. |

**Ulti trong `hero.json`** (`battle.actions.ultimate`):

| Trường | Ý nghĩa |
|---|---|
| `clip` | clip thân của tướng khi tung chiêu (thường `ultimate`). |
| `release` | ms lúc chiêu bung ra. |
| `hits[]` | ms của các cú trúng. Một phần tử = một đợt trúng. |
| `vfxEnd`, `recovery` | lúc VFX hết và lúc tướng hồi về. |
| `area` | cách VFX ulti phủ lên địch (`vfx`, `anchor`, `scale`, `shake`, `stage`, `stageVariant`, `sweep`…). |
| `cinematic` | camera và lớp màn: `dim`, `zoom`, `slowmo`, `impact`, `feel`, `backdrop`, `spectacle`, và các khối hoa mỹ ở mục 5. |
| `sfx[]` | âm thanh (không đổi). |

**Đường đi**: `hero.json` + atlas → resync nhúng vào `battle.html` → `npm run build` → `dist/`. Runtime đọc `info.spec = battle.actions.ultimate`, `info.def.clips = clips của tướng`.

---

## 3. Một ulti chạy thế nào

1. **Đồng hồ**: mọi số ms trong ulti là "tuổi" của hành động (age), tính từ lúc bắt đầu cast, chạy theo tốc độ trận (x1/x2/x3). Đặt mọi khối theo `release` và `hits[]`.
2. **Gồng → release → trúng → dư âm**: đọc `release`, `hits`, `vfxEnd`, `recovery` trước. Đặt khối mới quanh các mốc này.
3. **`area.stage` (dàn cảnh)**: khi ulti có đúng **một** phần tử trong `hits` và có `area.stage`, runtime lập **stage plan** (`authoredStagePlan`): mỗi địch có thời điểm trúng riêng (lan theo hàng, nhảy dây, rơi lần lượt…), chạm đúng khung `impactFrame` của clip. Khung chính trúng ở `hits[0]`. `mode`: `wave`, `chain`, `erupt`, `fall`, `volley`, `pull`.
4. **`area.stageVariant`**: biến thể của dàn cảnh (nhiều mảnh, nhiều đợt…). Bảng các `kind` ở `docs/ULTI-VFX-GUIDE.md` mục 13.
5. **Thứ tự vẽ trong một khung hình** (rút gọn):
   - `drawAuthoredCinematic`: tối nền (`dim`), nền ulti, **`wash` lớp nền**, đẩy `linger`, **`strike` lớp `under`** (dưới tướng).
   - Vẽ các tướng (lửa `linger` dưới chân vẽ trước tướng).
   - `drawAuthoredHeroVfx`: clip ulti, `area.stage`, **`sweep`**, **`strike` lớp trên**.
   - Lớp màn hình: **`wash` lớp trên** (nhuộm nhẹ + viền sáng), `slashes`, `impact`.
6. **Skip và giảm chuyển động**: khi người chơi bỏ qua (skip), mọi lớp hoa mỹ không vẽ. `REDUCED_MOTION` bỏ `slashes` và chuyển động `sweep`. Khối mới phải tôn trọng cả hai.

**Xem nhanh mốc thời gian và stage plan của một tướng** (không cần build):

```bash
node --input-type=module -e "
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const slug=process.argv[1];
const g={Math,Number,Map,Set,Array,Object,String,JSON,console,performance:{now:()=>0},state:{battleId:1},REDUCED_MOTION:false,TEAM_ENEMY:1,document:{createElement:()=>({getContext:()=>null})}};g.window=g;vm.createContext(g);
for(const f of ['src/runtime/numpy-rng.js','src/runtime/vfx-clock.js','src/runtime/authored-hero.js'])vm.runInContext(readFileSync(f,'utf8'),g);
const h=JSON.parse(readFileSync('assets/characters/'+slug+'/hero.json')),u=h.battle.actions.ultimate,p=JSON.parse(readFileSync(h.vfxMeta));
const en=[[1065,340],[1065,520],[1065,700],[1235,340],[1235,520],[1235,700]].map(([x,y],i)=>({id:'e'+i,x,y,h:230,team:1}));
const cl=p.clips[u.area?.vfx||'vfx-ultimate'],c={...cl,pages:[{cols:cl.cols,rows:cl.rows}],pageFrames:cl.frames};
console.log({release:u.release,hits:u.hits,vfxEnd:u.vfxEnd,recovery:u.recovery,stage:u.area?.stage,variant:u.area?.stageVariant?.kind,cinematic:Object.keys(u.cinematic||{})});
if(u.area?.stage)console.log(g.authoredStagePlan(u,{id:'a',x:300,y:520,team:0},en,c));
" tam-ti-lao-mau
```

Sáu vị trí địch ở trên (x 1065/1235, y 340/520/700, cao thân 230) là đội hình chuẩn mà các test dùng; sân là 1600×870.

---

## 4. Chỉ dùng hình vẽ tay của chính tướng

1. **Soi toàn bộ khung** của `vfx-ultimate` và `vfx-basic` trước khi chọn (công cụ ở mục 15.1). Ghi lại: khung nào là đà gồng, khung nào là cú nổ chính, khung nào là tàn lửa/khói, khung nào gần trắng.
2. **Chọn đoạn khung theo vai trò**:
   - Mảnh rơi/mọc/nổ trên từng địch (`strike`): đoạn có hình rõ, kết thúc ở khung nổ (`impact`).
   - Hình lớn nằm sau lưng địch (`strike` với `layer: "under"`, `pieces: "one"`): khung có hình khối lớn (lò hương, mặt nạ, tượng…) giữ được lâu.
   - Sóng/lưỡi quét qua sân (`sweep`): khung lưỡi kiếm, sóng nước, tơ…
   - Lửa/băng còn cháy dưới chân (`linger`): khung tàn, cắt lấy dải dưới (`band`).
3. **Không lấy khung có viền chạm mép ô** làm mảnh to: chạm mép là thành đường cắt thẳng giữa sân (xem mục 8).
4. **Không lấy khung gần trắng** (xem mục 6). Nếu đoạn khung cần dùng có khung trắng ở giữa, thêm nó vào `AUTHORED_VFX_HOLD`.
5. **Màu nhuộm** (`wash.color`, `stageVariant.color`) lấy theo màu chủ đạo của chính khung vẽ (ví dụ Tàm Ti `#7ad8c0`, Tâm Lô `#e05090`), không tự chọn màu "cho đẹp".
6. Code được phép vẽ **lớp phụ**: ánh sáng phẳng toàn màn của `wash`, viền sáng, bóng. Không bao giờ vẽ chủ thể bằng vòng tròn, gradient, đa giác.

---

## 5. Các khối hoa mỹ trong `cinematic`

Có từ 17/12/2026 (chủ dự án: "Làm cả 5" sau video tham khảo). Mã ở `src/runtime/authored-hero.js`, khối chú thích `ulti flourishes from the 17/12/2026 reference video`, các hàm `drawAuthoredFlourish*` và `authoredStrikePieces`. Tất cả **tùy chọn**: tướng không khai báo thì không đi qua đường mới.

Mỗi khối mới phải có `"source"` ghi ngày và lời chủ dự án, ví dụ:
`"source": "owner 17/12/2026 (\"Làm cả 7\", đợt 3 sau \"Đề xuất tiếp\"): additive, chỉ dùng hình vẽ tay của chính tướng, không chớp trắng; <mô tả ngắn>"`.
Test của từng đợt khớp chuỗi này bằng regex, nên mỗi đợt dùng một chuỗi riêng.

### 5.1 `strike`: mảnh hình rơi/mọc/nổ đúng lúc trúng

Một khối hoặc một **danh sách** khối. Mỗi khối phát một đoạn khung `[a, b]` của clip **một lần** theo tốc độ của clip, sao cho khung `impact` rơi đúng thời điểm trúng của nạn nhân.

| Trường | Ý nghĩa | Giá trị đã dùng |
|---|---|---|
| `clip` | `vfx-ultimate`, `vfx-basic`… của chính tướng | |
| `frames` | `[a, b]` đoạn khung | `[5, 10]` |
| `impact` | khung chạm, trong `[a, b]` | `9` |
| `pieces` | `each` (mặc định: một mảnh mỗi địch), `fill` (chỉ mảnh trên đất trống giữa các địch), `one` (một mảnh lớn giữa phe địch) | |
| `fill` | số mảnh thêm trên đất trống (0–6) | `2` |
| `fillSize` | cỡ mảnh thêm `[min, max]` | |
| `layer` | `"under"`: vẽ trước các tướng như phông nền; bỏ trống: vẽ cùng VFX ulti (trên tướng) | |
| `size` | cỡ theo chiều cao thân, số hoặc `[min, max]` | `[0.45, 0.55]`; mảnh lớn `1.7–1.8` |
| `lift` | nâng lên theo chiều cao thân (mảnh lớn phía sau) | `0.35–0.5` |
| `entry` | `fall` (rơi từ trên), `rise` (mọc từ đất, bị cắt ở mặt đất), `pop` (phóng to vào), `unroll` (mở ngang như cuộn tranh), `none` | |
| `entryMs`, `from` | thời gian vào và độ cao xuất phát (`fall`) | `from: 1.3–1.4` |
| `at` | lệch so với thời điểm trúng (ms; âm = sớm hơn) | `-450 … 60` |
| `step` | khoảng cách giữa các địch khi **không** có stage plan | `70` |
| `until` | giữ mảnh tới tuổi hành động này (các khung qua lại ping-pong) | `2750–2900` |
| `fade` | thời gian tắt dần sau `until` | `300–350` |
| `alpha` | độ đậm | `0.75–0.9` |
| `mirror` | `alt`: mảnh xen kẽ lật ngang; `random` | |
| `flip`, `x`, `y` | lật chung; dời mảnh `one` | |

**Thời điểm**: có stage plan thì mỗi mảnh theo thời điểm trúng của địch đó; không có thì `hits[0] + i*step`; cộng thêm `at`.

**Ràng buộc test** (xem `tests/ult-strike*.test.mjs`):
- mảnh đầu tiên không vẽ trước `release - 700`;
- mảnh cuối không vẽ sau `max(vfxEnd, recovery) + 700`;
- `until + fade ≤ end + 600` với `end = max(vfxEnd, recovery, ...hits)`;
- `impact` nằm trong `frames`, mọi khung có thật trong clip;
- `layer` chỉ `under` hoặc trống, `pieces` chỉ `one`/`fill`/trống, `entry` thuộc danh sách trên;
- skip thì không vẽ gì; `save/restore` cân.

**Kinh nghiệm**:
- Mảnh lớn `pieces: "one"` + `layer: "under"` (lò hương rơi, mặt nạ hiện sau lưng) làm ulti "có không gian". Cỡ 1.7–1.8, `alpha` dưới 1 để tướng địch vẫn đọc được.
- **Không đặt mảnh to đè từng địch**: một vòng mặt nạ trên mỗi địch đã che kín địch (Chỉ Diện, đợt 3), phải bỏ.
- Mảnh nhỏ theo từng địch: cỡ 0.45–0.65, `rise`/`pop`, `at` quanh 0.
- Nếu `at` quá âm, mảnh hiện trước `release - 700` và test hỏng; sửa bằng cách bỏ bớt khung đầu (`frames[0]` lớn hơn) hoặc tăng `at`.

### 5.2 `sweep`: sóng/lưỡi quét qua sân (nhịp 1)

`{clip, frames:[a,b], from, to, size, lanes, trail, source}`. Hình của chính tướng bay từ người tung chiêu qua quá địch cuối, mỗi hàng địch một bản (`lanes`), `trail` để lại vệt. **Phải xong trước cú trúng đầu**: `from < to ≤ hits[0]`. Ví dụ Bạch Y: `vfx-basic [4,13]`, `1950 → 2450`, `size 1.3`, `lanes 3`, `trail 1`.

### 5.3 `wash`: cả cảnh nhuộm màu nguyên tố

`{color, from, full, to, out, ground, tint, edge, source}`. Sân được chỉnh màu trước khi vẽ tướng, rồi một lớp nhuộm nhẹ và viền sáng phủ lên. Ràng buộc: `from < full ≤ to` và `to + out ≤ end + 600`. Thường `from` ≈ `release`, `full` ≈ `hits[0]`. Đây là ánh sáng **phẳng màu**, không phải chớp: không đặt màu gần trắng, không cho bật tắt đột ngột (`full - from` ≥ khoảng 400 ms).

### 5.4 `linger`: lửa/băng còn cháy dưới chân sau cú trúng

`{clip, frames:[a,b], band:[y0,y1], hit, delay, ms, size, drop, alpha, source}`. Sau hit số `hit`, một dải (`band`, phần chiều cao ô, mặc định `[0.55, 1]`) của các khung tàn cháy dưới chân mỗi địch trong `ms` (mặc định 3200), sống lâu hơn hành động. Khung được cắt sẵn ngay lúc trúng nên vẫn vẽ được khi atlas ulti đã được giải phóng. Xóa khi đổi trận.

### 5.5 `slashes`: vệt chém chéo màn hình

`{clip, frame|frames, crop:[x0,y0,x1,y1], at, count, gap, ms, angle, length, thick, harden, glow, tint, source}`. Xem mục 7 để làm cho sắc.

---

## 6. Không chớp trắng: `AUTHORED_VFX_HOLD`

Nhiều clip vẽ tay có vài khung **gần trắng toàn phần** (lõi sao nổ trắng, vạch tốc độ trắng kiểu truyện tranh). Trên điện thoại chúng thành chớp trắng. Không sửa atlas; thay vào đó runtime **vẽ khung bên cạnh** thay cho khung trắng, ở mọi nơi clip được vẽ (clip ulti, `strike`, `linger`, `slashes`…).

```js
// src/runtime/authored-hero.js
var AUTHORED_VFX_HOLD={
 'thach-dien-phat-tu|vfx-ultimate':{6:5,7:5,8:5,9:11,10:11,14:13,15:13,16:13},
 // round N (owner <ngày> "<lời>"): ...
 '<slug>|<clip>':{<khung trắng>:<khung thay>, ...}
};
```

**Cách tìm khung trắng**:
1. Chạy công cụ soi khung (mục 15.1). Mỗi ô ghi `L<số>` = phần nghìn số điểm ảnh vừa sáng (độ sáng > 215) vừa đặc (alpha > 128).
2. Khung có `L` cao vọt hẳn so với hai khung bên cạnh, và nhìn ảnh thấy trắng xóa, là khung chớp.
3. **Cẩn thận**: `L` cao không phải lúc nào cũng là chớp. Mặt nạ trắng của Chỉ Diện có `L` cao ở khung 15–21 nhưng là hình vẽ, phải giữ. Luôn nhìn ảnh, không chỉ nhìn số.
4. Chọn khung thay là khung **liền kề, cùng clip, không trắng**. Khung thay không được tự nằm trong bảng (test kiểm).
5. Kiểm cả clip `vfx-basic` nếu `strike`/`slashes` dùng nó (Tâm Lô: khung `basic 11` là một vụ nổ trắng, nên `strike` dùng `basic [12,14]`).

**Ràng buộc test**: mỗi khung trong bảng có thật; khung thay có thật và không nằm trong bảng; khi chạy cả clip, khung trắng không bao giờ được vẽ, mọi khung khác vẫn chạy. Tướng không có mục trong bảng không đi đường mới.

**Các chớp trắng khác cũng cấm**: `impact.flash` trắng, `feel.victim.flash` trắng, cut-in quét trắng, lóe trắng khi chí mạng. Nếu cần nhấn cú trúng, dùng `slowmo`, `zoom`, rung, `wash` màu nguyên tố, mảnh vẽ tay.

**Lóe thân địch của `feel.victim`**: lớp `feel` vẽ bóng thân địch sáng lên khi trúng. Từ PR 560 (ulti đợt 3), ulti nào có `cinematic.wash` thì bóng này lấy **màu của `wash.color`** thay cho trắng (runtime, `authoredFeelFlash`); ulti không có `wash` vẫn lóe trắng. Vì vậy khi làm ulti mới, luôn thêm `wash` để địch không lóe trắng, và không sửa khối `feel` (khối chủ dự án đã chỉnh).

---

## 7. Vệt chém sắc nét

Chủ dự án 17/12/2026: "các vệt chém chéo đang bị mờ ko có chất lượng sắc nét". Nguyên nhân: kéo dãn một nét chém nhỏ theo cả hai chiều + quầng sáng mềm quanh nét + lớp cộng sáng đậm.

Cách làm đúng (đã có trong `drawAuthoredFlourishSlashes` và `authoredFlourishCell`):
- **Chỉ kéo dài theo chiều dài nét**; độ dày `thick` nhỏ hơn 1 nhiều so với độ kéo.
- **`harden`** (mặc định 3): alpha của nét được nâng lũy thừa, quầng mềm biến mất, mép nét gọn.
- **`glow`** nhẹ (mặc định 0.25) cho lớp cộng sáng.
- `crop` sát nét chém, `feather` nhỏ (0.12) chỉ ở mép bị cắt.
- `imageSmoothingQuality = 'high'`.
- Mỗi vệt quét vào dọc chiều dài (khoảng 32% thời gian đầu) rồi mờ dần, không bật tắt.

Test: `tests/ref17-flourish.test.mjs` "the screen slashes are thin, hard-edged blades, not a blown-up blur".

---

## 8. Hiệu ứng chạm mép khung

**Triệu chứng**: hình trong ô atlas chạm viền ô, nên khi vẽ ra sân thành một đường cắt thẳng giữa trận ("bị ulti chạm mép frame nên nhìn ko tự nhiên").

**Không được**: xóa nửa hình, làm mờ mép (bản 34/70 px và bản 8/16 px đều bị bỏ), thu nhỏ đến mất hình.

**Được**, theo thứ tự ưu tiên:
1. **Chọn khung không chạm mép** cho mảnh lớn (`strike`, `sweep`), hoặc dùng `crop` + `feather` chỉ khi cắt một dải có chủ đích (`linger` cắt dải dưới là cố ý).
2. **Giảm cỡ trong dàn cảnh** (`stageVariant.mainSize`, `size`) để hình không chạm mép **sân** 1600×870. Ví dụ Xích Nhật `mainSize 0.85`.
3. **Lấp mép trên atlas bằng đối xứng**: `python3 scripts/hero/fill-vfx-edges.py <slug> ...` (`--axis` chỉ định trục, `--dry` xem trước). Script tìm trục đối xứng của hiệu ứng, lấp góc bị khoét và nới ô sang trái/phải tối đa 96 px; `pivot` dịch theo nên clip không xê dịch. **Không dùng** cho hiệu ứng lệch một phía (quái thú, mũi tên, quả cầu bay): lật sẽ sinh bản sao. Danh sách tướng đã để nguyên ở `docs/ULTI-VFX-GUIDE.md` mục 12.
4. **Lấp lúc chạy bằng `AUTHORED_VFX_MIRROR`** (`src/runtime/authored-hero.js`): với mỗi khung bị cắt, ghi `[tâm x, tâm y, bán kính]` của hình tròn trong ô; runtime lấp phần thiếu bằng ảnh lật quanh trục của chính hình, cắt theo đĩa tròn nên không có đường nối thẳng. Atlas giữ nguyên.

> **Bảng `AUTHORED_VFX_MIRROR` đang do một agent khác quản lý** (việc sửa mép đòn đánh và ulti bằng đối xứng, chủ dự án giao 17/12/2026). Đừng sửa bảng này trong PR ulti của bạn. Nếu tướng bạn làm bị chạm mép, ghi vào PR và báo cho chủ dự án/coordinator để agent kia xử lý, hoặc chọn khung/cỡ khác (cách 1, 2).

Kiểm: xem video thật ở các ô địch hàng trên (y 340) và hàng sau (x 1235), nơi dễ chạm mép trên và mép phải nhất. Với ulti đánh 1 địch, quay đúng 1 nạn nhân (mục 9).

---

## 9. Ulti đánh 1 địch và ulti toàn đội

### Sát thương (`src/domain/combat/splus-mechanics.mjs`)

Chủ dự án 17/12/2026: "nếu tướng mà ulti đơn thì damage sẽ phải tương đương với ulti toàn đội của tướng khác", rồi chọn "Trần 600%".

```js
function soloUltPower(actor,base){return Math.max(base,Math.min(SOLO_ULT_CAP,SOLO_ULT_PER_FOE*foes(actor).length));}
// SOLO_ULT_PER_FOE = 2 (200% ATK cho mỗi địch còn sống), SOLO_ULT_CAP = 6 (600%), không thấp hơn giá trị cũ (base)
```

- Ulti đánh 1 địch gây **200% ATK × số địch còn sống**, tối đa **600%**, không thấp hơn hệ số cũ (2.8 hoặc 3.1).
- Bằng tổng của một ulti toàn đội 200% khi có 2–3 địch; từ 4 địch trở lên dừng ở 600% để không hạ gục ngay một tướng đầy máu.
- Test: `tests/solo-ult-damage.test.mjs` (danh sách `SOLO` các tướng đánh 1 địch). Thêm tướng đánh 1 địch mới thì thêm vào danh sách này.
- Đừng đổi số mục tiêu hay hệ số trong PR làm VFX. VFX chỉ là hình.

### Hình

- **Toàn đội** (có `area`, nhiều nạn nhân): dàn cảnh trải khắp phe địch; `strike` từng địch + mảnh lớn `one` phía sau đều hợp.
- **Đánh 1 địch** (`AUTHORED_KITS … ultimate.area:false`; stage plan chỉ có 1 nạn nhân): dồn thành màn to nhiều lớp **ngay trên địch đó**, không rải ra sân trống (rải ra trông như đánh cả đội). Các kiểu hợp: `pull` + `implode`, `erupt` + `pulse`/`grow`. Các kiểu có mảnh rơi/rải (`scatter`, `rain`) chạm mép trên ngay cả khi thu nhỏ.
- Khi quay video cho ulti đánh 1 địch, quay đúng 1 nạn nhân, ở cả hàng trên và hàng sau.
- Không dùng được `area.stage`: tướng có 2 đợt hit (Khaos: stage cần đúng 1 hit), tướng `battle.owner: legacy` (Bạch Diện: vẽ bằng runtime riêng trong battle.html).

---

## 10. Quy trình một đợt làm ulti

1. **Rà soát và đề xuất**: liệt kê tướng chưa được sửa gần đây (dò `git log -- assets/characters/<slug>/hero.json`, các khối `source` có ngày), xem video ulti hiện tại, đề xuất cho chủ dự án **chọn** (mỗi tướng một dòng: vấn đề hiện tại, ý tưởng, khung sẽ dùng). Chờ chủ dự án chọn; không tự làm.
2. **Nhánh mới từ main mới nhất**: `git fetch origin main && git switch -c feat/<tên> origin/main`. Mỗi đợt một nhánh, một PR nháp.
3. **Soi khung** từng tướng (mục 15.1), ghi khung nổ, khung trắng, khung chạm mép.
4. **Viết dữ liệu bằng một script tạm ngoài repo** (ví dụ `/tmp/apply.js` đọc `hero.json`, thêm khối mới, ghi lại với `JSON.stringify(h, null, 2) + '\n'` nếu file gốc dùng định dạng đó; kiểm `git diff` chỉ có phần thêm). Script này không commit (AGENTS.md cấm script vá). Chạy lại được sau `git checkout -- assets/characters`.
5. **Thêm `AUTHORED_VFX_HOLD`** cho các khung trắng, dưới một dòng chú thích ghi đợt và lời chủ dự án.
6. **Resync**: `node scripts/hero/resync-authored-runtime.mjs && node scripts/hero/resync-authored-runtime.mjs --check` → `IN SYNC`.
7. **Test của đợt**: chép test đợt trước (`tests/ult-strike-2.test.mjs`) thành test mới, đổi danh sách tướng và chuỗi `source`. Chạy test của đợt + các test ulti/flourish khác + bộ đầy đủ (mục 12).
8. **Quay video trước/sau** (mục 11) cho mọi tướng trong đợt. **Xem từng video**, sửa những gì thấy sai (che địch, chớp trắng, chạm mép), quay lại.
9. **PR nháp** với mô tả: Trước / Sau / danh sách tướng / Cách làm, ghi rõ test đã chạy, test chưa chạy, lỗi có sẵn trên main, iPhone `NOT_RUN`. Đính link trang video.
10. **Báo chủ dự án** kèm video; chờ lời gộp. Khi được nói "Gộp đi": kiểm main có đổi không, rebase nếu cần, chạy lại resync `--check`, rồi gộp kiểu squash có ghim sha:

```bash
gh api -X POST repos/<owner>/<repo>/pulls/<N>/ccr/ready_for_review
gh api -X PUT repos/<owner>/<repo>/pulls/<N>/merge -f merge_method=squash -f sha=<head sha>
```

Commit: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit`, cuối message có dòng `Co-Authored-By`.

---

## 11. Quay video trước/sau trong trận thật

Workflow `.github/workflows/ref17-ult-recording.yml` (tên "Ref17 ulti recording") chạy trên PR vào `main`, hai job: `record (truoc)` dựng **main**, `record (sau)` dựng **đầu nhánh PR**, cùng chạy `scripts/qa-ref17-ult-recording.mjs` trong Chrome headless của runner, cùng đội hình.

**Thêm nhánh của bạn** (một sửa đổi nhỏ trong PR của bạn):
- Dòng `if:` của job: thêm `|| github.head_ref == 'feat/<nhánh>'`.
- `HV_REC_HEROES`: thêm một nhánh điều kiện `github.head_ref == 'feat/<nhánh>' && '<id1>,<id2>,...'`.
- **Id là trường `id` trong `hero.json`**, không phải slug. Ví dụ Bạch Y Vân Phong có `id` là `van_phong`, không phải `bach_y_van_phong` (lỗi đã gặp ở đợt 3: tướng không được quay).

**Lấy khung hình**: với `HV_EMIT_FRAMES=1`, script in từng khung JPEG vào log dạng
`HV_REC:<label>:<clip>:<i>:<t giây>:<base64>`. Tải log job (không cần tải artifact):

```bash
gh api "repos/<owner>/<repo>/actions/runs/<run>/jobs" --jq '.jobs[]|[.id,.name,.conclusion]|@tsv'
gh api repos/<owner>/<repo>/actions/jobs/<job id>/logs > sau.log
python3 decode.py sau.log out_sau     # công cụ ở mục 15.3 → out_sau/<label>/ult-<id>/00000.jpg + times.json
```

Nếu main chưa đổi kể từ lần quay trước, khung "truoc" cũ dùng lại được; chỉ cần đợi job "sau".

**Ghép video**: trên "TRƯỚC", dưới "SAU", cùng thời gian, 30 fps (mục 15.4). **Xem bằng mắt** ít nhất một lưới 16 khung từ lúc gồng đến hết dư âm cho mỗi tướng: địch có bị che không, có khung trắng không, có đường cắt thẳng không, mảnh có rơi đúng lúc trúng không.

**Chia sẻ**: video lưu vào thư mục file của dự án; nếu cuộc trò chuyện đã hết chỗ đính kèm, đăng một trang artifact chứa các video và gửi link.

Workflow không thay đo iPhone thật: vẫn ghi iPhone `NOT_RUN`.

---

## 12. Kiểm thử, CI và các lỗi có sẵn trên main

**Chạy cục bộ**:

```bash
node scripts/hero/resync-authored-runtime.mjs --check        # IN SYNC
node --test tests/ult-strike-3.test.mjs tests/ult-strike-2.test.mjs tests/ult-strike.test.mjs tests/ref17-flourish.test.mjs
node --test tests/ult-stage.test.mjs tests/ult-stage-variant.test.mjs tests/ult-cinematic.test.mjs tests/solo-ult-damage.test.mjs
npm test                                                     # đầy đủ; cần npm run build
```

**So với nền**: chạy bộ đầy đủ trên main trước khi sửa, lưu danh sách test hỏng; sau khi sửa chạy lại và so. PR đạt khi **danh sách hỏng y hệt** (không thêm test hỏng mới). Ngày 17/12/2026 bộ đầy đủ cục bộ có sẵn khoảng 141 test hỏng trên main (phần lớn cần môi trường build/trình duyệt).

**Lỗi có sẵn trên CI của main** (17/12/2026, main `b619f2f8`, không do PR ulti gây ra):

| Test | Ghi chú |
|---|---|
| `tests/bach-ho-bite-anchor.test.mjs` "no hard clip: the tiger is drawn whole…" | hỏng trên main. |
| `tests/ult-spectacle.test.mjs` "the cast waits for the spectacle art, the battle warms it, and both passes are wired" | hỏng trên main. |
| `tests/ref17-flourish.test.mjs` "the change is additive: every key main had is still byte-identical" | hỏng trên main (so với `origin/main` mà dữ liệu đã đổi sau đợt 1); trên PR thường qua hoặc hỏng giống main. |

Nếu CI của PR chỉ hỏng các test trên, để lại **một** bình luận trên PR giải thích chúng có sẵn trên main (kèm số run của main), không sửa chúng trong PR ulti, không tắt hay bỏ qua test.

**Không được**: tắt, `skip`, cách ly test cho xanh; commit rỗng để chạy lại CI; đóng mở lại PR.

**Test mới cho mỗi đợt** nên kiểm:
- mỗi tướng có khối mới, `source` đúng chuỗi của đợt, clip và khung có thật, `impact` trong đoạn;
- **additive**: so với `origin/main`, xóa các khối mới rồi `deepEqual` (chỉ cho phép `stageVariant.size/mainSize/color`);
- `AUTHORED_VFX_HOLD` có đủ các tướng của đợt, khung trắng không bao giờ được vẽ;
- vẽ thử cả ulti trên canvas giả (Proxy): số hữu hạn, khung trong clip, alpha trong (0,1], `save/restore` cân, không vẽ khi skip, nằm trong cửa sổ thời gian.

Mẫu: `tests/ult-strike-2.test.mjs`.

---

## 13. Làm cùng agent khác và các PR đang mở

- **Trước khi bắt đầu**: `gh api "repos/<owner>/<repo>/pulls?state=open&per_page=50" --jq '.[]|[.number,.head.ref,.title]|@tsv'`, rồi xem file của từng PR đang mở (`gh api repos/<owner>/<repo>/pulls/<N>/files --jq '.[].filename'`). **Không chọn tướng mà PR khác đang sửa** `hero.json` của nó.
- **Không đụng việc của agent khác**: bảng `AUTHORED_VFX_MIRROR`, các tướng của PR đang mở. Nếu bắt buộc phải chạm cùng file (`src/runtime/authored-hero.js`), chỉ **thêm** dòng ở chỗ riêng (ví dụ cuối bảng `AUTHORED_VFX_HOLD`, dưới chú thích của đợt bạn), không sắp xếp lại, không định dạng lại.
- **Khi main đổi trong lúc làm**: `git fetch origin main && git rebase origin/main`. Xung đột ở `battle.html` **không sửa tay**: lấy bản của main (`git checkout --theirs`/`--ours` tùy hướng rebase) rồi chạy lại resync; xung đột ở bảng trong `authored-hero.js`: giữ cả hai phía. Sau rebase chạy lại resync `--check` và test.
- Ghi trong PR các PR đang mở có thể đụng nhau (cùng file), để chủ dự án biết gộp thứ tự nào.
- Bình luận GitHub chỉ khi cần (giải thích lỗi có sẵn, lý do không làm một đề xuất), cuối có dòng ghi nguồn.

---

## 14. Lỗi đã gặp và cách tránh

| Đợt | Lỗi | Cách tránh |
|---|---|---|
| 14/12 | Nền ulti vẽ bằng vòng tròn/gradient trông như đồ chơi. | Vẽ ảnh offline vào atlas; code chỉ dời/làm mờ (xem `backdrop`). |
| 14/12 | Tranh chân dung to che mất diễn hoạt của tướng. | Không dùng tranh to; làm nền. |
| 14/12 | Sửa chạm mép bằng cách xóa nửa hình, rồi bằng làm mờ mép. | Lấp bằng đối xứng (mục 8). |
| 15/12 | Màn lớn (`spectacle`) cho 5 tướng bị chủ dự án bỏ, chỉ giữ Bạch Hổ. | Luôn có video trước/sau và để chủ dự án chọn từng tướng; gỡ hẳn cái bị bỏ. |
| 17/12 | Chớp trắng trong các ulti đã làm. | `AUTHORED_VFX_HOLD`, không `flash` trắng (mục 6). |
| 17/12 | Vệt chém chéo mờ. | Kéo một chiều, `harden`, `glow` nhẹ (mục 7). |
| 17/12 đợt 3 | Mảnh `strike` hiện quá sớm (trước `release - 700`). | Bỏ khung đầu hoặc tăng `at`. |
| 17/12 đợt 3 | Bản quay thiếu một tướng vì dùng slug thay cho `id`. | `HV_REC_HEROES` dùng `id` của `hero.json`. |
| 17/12 đợt 3 | Vòng mặt nạ to đặt trên từng địch che kín địch. | Mảnh to chỉ ở `pieces: "one"` + `layer: "under"` phía sau; mảnh trên từng địch giữ nhỏ (≤ 0.65). |
| 17/12 đợt 3 | Khung sao trắng trong `vfx-basic` lọt qua `strike`. | Soi cả `vfx-basic`; chọn đoạn khung tránh khung trắng hoặc thêm vào HOLD. |

---

## 15. Phụ lục: công cụ nhỏ

Các công cụ dưới đây dùng Python 3 + Pillow (và `ffmpeg` cho ghép video). Chạy chúng **ngoài repo** (ví dụ `/tmp/vfx-tools/`); không commit vào `scripts/`. Nếu máy chưa có Pillow hay ffmpeg, hỏi chủ dự án trước khi cài.

### 15.1 Soi khung và tìm khung trắng

```python
# sheets.py <repo> <slug> <out.jpg>  → bảng mọi khung vfx-ultimate và vfx-basic, mỗi ô ghi số khung và L (phần nghìn điểm ảnh gần trắng)
import json,sys
from PIL import Image,ImageDraw
root,slug,out=sys.argv[1:4]
h=json.load(open(f'{root}/assets/characters/{slug}/hero.json'));pv=json.load(open(root+'/'+h['vfxMeta']))
rows=[]
for key in ['vfx-ultimate','vfx-basic']:
    c=pv['clips'].get(key)
    if not c: continue
    im=Image.open(root+'/'+h['vfxBase']+c['file']).convert('RGBA')
    n=c['frames'];W=8;tw,th=220,130
    sheet=Image.new('RGBA',(W*tw,((n+W-1)//W)*th+16),(40,40,48,255));d=ImageDraw.Draw(sheet)
    d.text((4,2),f"{slug} {key} {n}f {c['cellW']}x{c['cellH']} {c.get('frameMs')}ms",fill=(255,255,0,255))
    for f in range(n):
        x=(f%c['cols'])*c['cellW'];y=(f//c['cols'])*c['cellH'];t=im.crop((x,y,x+c['cellW'],y+c['cellH']))
        L=t.convert('L').getdata();A=t.split()[3].getdata()
        hi=sum(1 for l,a in zip(L,A) if l>215 and a>128);lum=round(1000*hi/len(L))
        tt=t.copy();tt.thumbnail((tw-6,th-18));sheet.alpha_composite(tt,((f%W)*tw+3,16+(f//W)*th))
        d.text(((f%W)*tw+4,16+(f//W)*th+th-16),f"{f} L{lum}",fill=(255,200,0,255))
    rows.append(sheet)
S=Image.new('RGBA',(max(r.width for r in rows),sum(r.height for r in rows)),(0,0,0,255));y=0
for r in rows:S.alpha_composite(r,(0,y));y+=r.height
S.convert('RGB').save(out)
```

Đọc bảng: khung có `L` vọt cao so với hai bên **và** nhìn thấy trắng xóa → đưa vào HOLD. Khung có hình chạm viền ô → không dùng làm mảnh lớn.

### 15.2 Lưới 16 khung của một video

```python
# grid.py <thư mục khung> <out.jpg>  → 16 khung đều nhau trong một ảnh 4x4
import sys,os
from PIL import Image
d,out=sys.argv[1:3];fs=sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
pick=[fs[round(i*(len(fs)-1)/15)] for i in range(16)];w,h=Image.open(os.path.join(d,fs[0])).size;s=0.5
G=Image.new('RGB',(int(w*s)*4,int(h*s)*4))
for i,f in enumerate(pick):G.paste(Image.open(os.path.join(d,f)).resize((int(w*s),int(h*s))),((i%4)*int(w*s),(i//4)*int(h*s)))
G.save(out,quality=85)
```

### 15.3 Giải mã khung từ log CI

```python
# decode.py <log> <outdir>  → <outdir>/<label>/<clip>/NNNNN.jpg + times.json
import sys,os,base64,json
log,out=sys.argv[1],sys.argv[2];times={}
for line in open(log,encoding='utf8',errors='replace'):
    i=line.find('HV_REC:')
    if i<0: continue
    parts=line[i:].rstrip('\n').split(':',5)
    if len(parts)<6: continue
    _,label,clip,idx,t,b64=parts
    d=os.path.join(out,label,clip);os.makedirs(d,exist_ok=True)
    open(os.path.join(d,'%05d.jpg'%int(idx)),'wb').write(base64.b64decode(b64.strip()))
    times.setdefault((label,clip),{})[int(idx)]=float(t)
for (label,clip),tt in times.items():
    json.dump([tt[k] for k in sorted(tt)],open(os.path.join(out,label,clip,'times.json'),'w'))
    print(label,clip,len(tt))
```

### 15.4 Ghép video trước/sau

```python
# compose.py <dir truoc> <dir sau> <out.mp4> "<tiêu đề>"  → trên TRƯỚC, dưới SAU, 30 fps theo times.json
import json,sys,os,subprocess,tempfile
from PIL import Image,ImageDraw,ImageFont
A,B,out,title=sys.argv[1:5]
ta=json.load(open(A+'/times.json'));tb=json.load(open(B+'/times.json'))
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
def pick(t,ts):
    lo,hi=0,len(ts)-1
    while lo<hi:
        m=(lo+hi+1)//2
        if ts[m]<=t:lo=m
        else:hi=m-1
    return lo
tmp=tempfile.mkdtemp();w,h=Image.open(B+'/00000.jpg').size
for k in range(int(max(ta[-1],tb[-1])*30)):
    t=k/30;C=Image.new('RGB',(w,h*2+40),(12,12,12))
    C.paste(Image.open(A+'/%05d.jpg'%pick(t,ta)).convert('RGB'),(0,40));C.paste(Image.open(B+'/%05d.jpg'%pick(t,tb)).convert('RGB'),(0,h+40))
    d=ImageDraw.Draw(C);d.text((12,8),title,font=F,fill=(255,230,170))
    d.text((12,48),'TRƯỚC',font=F,fill=(220,220,220));d.text((12,h+48),'SAU',font=F,fill=(140,255,160))
    C.save(f'{tmp}/{k:05d}.jpg',quality=88)
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','30','-i',f'{tmp}/%05d.jpg','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-c:v','libx264','-pix_fmt','yuv420p','-crf','22','-movflags','+faststart',out],check=True)
```

---

## Ví dụ hoàn chỉnh: Tàm Ti Lão Mẫu (đợt 3, 17/12/2026)

Ulti dây tơ (`area.stage.mode: chain`, `stageVariant.kind: web`), `release 1814`, `hits [2214]`, `vfxEnd 3974`. Khối thêm vào `cinematic`:

```json
"sweep":  {"clip":"vfx-ultimate","frames":[3,9],"from":1700,"to":2200,"size":1.2,"lanes":3,"trail":1,"source":"owner 17/12/2026 (...): ..."},
"strike": {"clip":"vfx-ultimate","frames":[12,23],"impact":18,"size":[0.5,0.6],"entry":"pop","entryMs":220,"at":0,"source":"..."},
"wash":   {"color":"#7ad8c0","from":1700,"full":2150,"to":3300,"out":450,"ground":0.24,"tint":0.15,"edge":0.3,"source":"..."},
"linger": {"clip":"vfx-ultimate","frames":[22,23],"band":[0.4,1],"hit":0,"delay":300,"ms":2600,"size":1.2,"drop":0.08,"alpha":0.8,"source":"..."}
```

và trong `AUTHORED_VFX_HOLD`: `'tam-ti-lao-mau|vfx-ultimate':{19:18,20:22,21:22}` (ba khung lõi nổ trắng). `sweep` xong ở 2200, trước cú trúng 2214; `wash` kết thúc ở 3750, trước `end + 600`.
