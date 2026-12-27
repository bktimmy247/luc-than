# Hướng dẫn chi tiết làm VFX ulti (cho agent)

- Viết ngày 17/12/2026 theo yêu cầu của chủ dự án: "viết 1 bản hướng dẫn tạo vfx 1 cách tường tận chi tiết để agent khác đọc cũng biết cách làm".
- Viết lại và mở rộng ngày 19/12/2026, sau khi chủ dự án chê đợt làm lại 10 tướng SSR mã cũ (PR 593, bản đầu): "sao tự dưng e làm vfx kém thế? e ko thấy chiêu thức của 10 tướng này thật tầm thường à? vfx ko biết cho trí tưởng tượng bay xa chút à? nhìn đơn điệu quá vậy? ... hãy sáng tạo đi", rồi yêu cầu "e viết 1 bản hướng dẫn ... về làm vfx ulti phong phú được ko để agent khác biết làm". Phần mới là mục 0 (thước đo sáng tạo), mục 16 (vì sao một đợt bị chê là tầm thường), mục 17 (lựa chọn chủ dự án đã chốt cho từng tướng), mục 18 (tướng chạy runtime cũ, không phải authored) và mục 19 (checklist trước khi gửi chủ dự án).
- Tài liệu này là **sổ tay làm việc**: file nào, khối nào, số nào, lệnh nào, sai ở đâu. Nó **không thay** `docs/ULTI-VFX-GUIDE.md` (5 tiêu chuẩn, `feel`, `backdrop`, `spectacle`, `stageVariant`, checklist). Đọc tài liệu đó trước, rồi dùng tài liệu này khi bắt tay làm.
- Mọi quy tắc ở đây đều đến từ lời chủ dự án hoặc từ lỗi đã gặp thật trong các đợt ulti 14–19/12/2026 (PR 528, 530, 550, 553, 554, 555, 557, 560, 565, 566, 571, 574, 593). Mỗi quy tắc ghi kèm lý do để agent sau không tự "sửa cho hợp lý" rồi lặp lại lỗi cũ.

## Mục lục

0. Thước đo sáng tạo: một ulti phong phú cần có gì (đọc đầu tiên)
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
16. Vì sao một đợt bị chê là "tầm thường": bài học PR 593
17. Lựa chọn chủ dự án đã chốt cho từng tướng (không được đảo ngược)
18. Tướng chạy runtime cũ (không phải authored): `legacyUltFeel` và cảnh riêng `legacyUltScene`
19. Checklist trước khi gửi video cho chủ dự án

---

## 0. Thước đo sáng tạo: một ulti phong phú cần có gì

Chủ dự án không chấm một ulti theo "có hiệu ứng hay chưa". Ông chấm theo **cảm giác**: nhìn có hoành tráng, có lực, có đã mắt, có khác các tướng khác không. Lời gốc: "rơi nhiều đợt hoặc 1 đợt nhưng nhiều cái bao phủ sân địch để tạo cảm giác hoành tráng có lực", "có hàng ngàn ý tưởng diễn đạt vfx khác của hàng trăm nghìn game kiểu đánh theo lượt này có thể tham khảo", "hãy sáng tạo đi". Một ulti chỉ được coi là xong khi đạt đủ các điểm dưới đây.

### 0.1 Mỗi tướng một ulti "chữ ký", không dùng chung khuôn

- Bắt đầu từ **tướng là ai**: tên chiêu, vũ khí, nguyên tố, tính cách, màu trang phục. Ví dụ "Thiên Lôi Châm Trận" là trận pháp kim châm gọi sét, nên ulti phải có trận pháp dưới chân địch, kim châm cắm xuống và sét giáng theo từng kim. "Ông Phở" là ông bán phở, nên ulti là hơi nước bếp đêm, nồi nước dùng lan dưới chân địch, rồi một con sóng nước phở cuốn qua với hoa hồi, ớt, sợi phở văng ra.
- Mỗi tướng có **ngôn ngữ hình khối riêng**: sét gãy khúc, lưỡi trăng khuyết, vòng xoáy, giọt mực, lá bùa chữ nhật, cánh hoa năm cánh, mặt nạ. Hai tướng trong cùng một đợt không được dùng cùng một hình chủ đạo.
- **Cấm một khuôn cho cả đợt.** Thêm "tối nền + rung + khựng + tách số" giống nhau cho 10 tướng là chỉnh cảm giác đòn đánh, không phải VFX. Đó chính là lý do bản đầu của PR 593 bị chê (mục 16).

### 0.2 Giải phẫu một ulti: bốn nhịp

| Nhịp | Làm gì | Ví dụ đã làm |
|---|---|---|
| **Gồng (anticipation)** | Báo trước điều lớn sắp đến: cảnh đổi màu, trận pháp vẽ dần dưới chân địch, mây kéo đến, vật thể bay vào vị trí. Kéo 0,5–2 giây, không để trống. | Kỷ Vân: mây bão kéo kín trời, trận pháp vàng tím xoay dưới đội địch. Thầy Mo: lá bùa bay khỏi tay, lượn quanh đội địch rồi dán lên từng địch. |
| **Phóng (release)** | Đòn đi ra: sét giáng, lưỡi quét, sóng cuốn. Nhanh, rõ hướng. | Tịch Dao: vệt trăng khuyết cắt chéo qua từng địch, mỗi nhát một góc. |
| **Cao trào (climax)** | Một khoảnh khắc đáng nhớ, to nhất, ở đòn cuối: một thứ chỉ tướng này có. | Bạch Diện: mặt nạ khổng lồ sau lưng mục tiêu nứt đỏ rồi vỡ tung thành mảnh. Tiểu Phong: một cơn lốc khổng lồ phủ cả đội hình ở đợt ba. Tịch Dao: đòn kết liễu nở thành một đóa hoa đỏ lớn. |
| **Dư âm (linger)** | Dấu vết còn lại vài giây rồi tan: kim cắm còn tóe điện, vết cháy, vết mực, tro bay, hơi nước bốc. Cảnh tan dần, không cắt phụt. | Kỷ Vân: kim vẫn cắm và lóe điện cho tới khi cảnh tan. Lục Anh: vết mực trên đất và vòng ensō còn lại. |

### 0.3 Các lớp phải có (từ sau ra trước)

1. **Cảnh (scene / backdrop)**: đổi màu cả sân bằng một lần `multiply` (sàn vẫn giữ vân), khói hoặc mây trôi ở mép khung, ánh sáng cộng (tia sáng, quầng trời, vũng sáng dưới chân địch). Đây là thứ làm ulti "hoành tráng". Chủ dự án đã khen nền ulti: "e làm khá đẹp rồi đó", "miễn nền đẹp hoành tráng".
2. **Dấu trên đất (ground decal)**: trận pháp, vết cháy, vũng độc, dòng sông hồn, vòng xoáy bụi. Vẽ ép dẹt theo phối cảnh (`scale(1, .42)`), xoay chậm, sáng lên theo từng đòn.
3. **Lớp giữa (dưới tướng)**: lốc, cột lửa, mạch độc phun, mặt nạ khổng lồ sau lưng mục tiêu.
4. **Tướng và địch** (không đè, không che diễn hoạt).
5. **Lớp đòn (trên tướng)**: tia sét, lưỡi chém, giáo rơi, sóng cuốn, mảnh vỡ, giọt văng, tia lửa. Mỗi lần chạm phải có một thứ chạm đúng vào người địch đúng lúc số nảy.
6. **Hạt bay khắp màn hình**: lá, cánh hoa, lông vũ, tro, mưa, bọt. Hạt có quỹ đạo, xoay, lật, có độ sâu, nhanh dần theo đợt.

### 0.4 Chất lượng hình

- **Không vẽ bằng hình học trần trên canvas** (vòng tròn, gradient, đường thẳng). Chủ dự án 14/12/2026: "e làm như trẻ con vậy đó??? ... tí code nhìn chán vc". Có hai nguồn hình được chấp nhận:
  - Khung vẽ tay của chính tướng trong atlas (`vfx-ultimate`, `vfx-basic`), dời, nhân bản, co giãn, nhuộm (mục 4, 5).
  - Hình **vẽ offline bằng renderer của mình** (numpy + PIL, seed cố định), nướng vào atlas có hash: khói fbm có đổ sáng, tia sáng, nứt đất, trận pháp, tia sét phân nhánh, ngọn lửa, cánh hoa, mặt nạ... Xem `scripts/hero/build-ult-backdrops.py`, `scripts/hero/build-be-an-winter.py`, và `scripts/hero/build-legacy-ult-scenes.py` (PR 593). Lúc chạy, code chỉ dời, co giãn, làm mờ dần và chồng các ô.
- Không `ctx.filter`, không `shadowBlur`, không xử lý từng điểm ảnh lúc chạy. Một khung hình nên dưới khoảng 150 lệnh `drawImage`.
- Lõi sáng luôn nhuộm màu và chặn trần (kênh sáng nhất ≤ 0,9) khi nướng ảnh, để chồng cộng (`lighter`) không thành trắng.

### 0.5 Học từ game thương mại

Chủ dự án đã gửi nhiều clip game đánh theo lượt. Khung trích đã lưu trong thư mục chung của dự án:

- `/mnt/project-files/luc-than-vfx/tham-khao-3/` (`sheet_01…07.jpg`, `combat_strip.jpg`): quảng cáo Phá Đảo Tam Giới. Điểm học: sân tối lại khi ulti nổ, sét tím xanh lõi sáng nhưng không trắng màn, số damage văng khắp sân, ô tổng sát thương đếm tăng liên tục.
- `/mnt/project-files/luc-than-vfx/ref17-5y/`: các ulti làm theo clip 17/12 (sóng lưỡi liềm quét qua từng hàng, băng gai mọc, kiếm lửa cắm đất và sàn dung nham, cả cảnh nhuộm màu nguyên tố, vệt chém chéo màn hình). Bản `-khong-chop` là bản đã bỏ chớp trắng, dùng làm chuẩn.
- `/mnt/project-files/luc-than-vfx/chi-mang-tham-khao/`: nhịp nảy số chí mạng từng khung (dòng sau đè 1/3 dòng trước, số 4 chữ số, giật mạnh).
- `/mnt/project-files/luc-than-vfx/mep-ulti-*`: ảnh và video hiệu ứng chạm mép khung (xem mục 8).

Những thủ pháp game thương mại dùng nhiều nhất và đáng dùng lại: **nhiều đợt** (3 đợt to dần), **phủ kín sân địch** (mỗi địch một mảnh, cộng một mảnh khổng lồ ở đòn cuối), **vật thể có trọng lượng** (rơi, cắm, nảy, vỡ), **đổi bối cảnh** (cả sân thành bão, đầm độc, tranh thủy mặc), **quỹ đạo có hướng** (từ tay tướng tới địch, không hiện ra từ hư không), **dư âm** (vết, tro, khói).

### 0.6 Ý tưởng thì nhiều, chọn ý hợp tướng

Khi đề xuất, mỗi tướng viết một dòng: tướng là ai, cảnh gì, gồng gì, phóng gì, cao trào gì, dư âm gì. Mười cảnh đã làm cho 10 tướng SSR mã cũ (PR 593) là ví dụ mẫu:

| Tướng | Cảnh | Cao trào |
|---|---|---|
| Kỷ Vân | Bão đêm tím, trận pháp vàng có quẻ bát quái dưới chân địch | Mỗi kim châm cắm xuống gọi một tia sét; kim còn cắm và tóe điện; trận pháp bùng ở đòn cuối |
| Linh Đồng | Sông hồn ban đêm, ma trơi có hốc mắt | Ba lượt đoàn ma trơi lao qua từng hàng địch, hồn địch bị rút lên; ấn câm lặng bừng dưới chân ở lượt cuối |
| Cổ Nương | Đầm độc tím xanh, bầy ngài cổ | Từng cặp ngài lao vào địch đúng lúc trúng; hai đòn cuối đầm phun cột độc |
| Tiểu Phong | Cuồng phong, lá bay | Đợt 1 lưỡi gió khuyết, đợt 2 lốc trên từng địch, đợt 3 một cơn lốc khổng lồ phủ cả đội hình |
| Tịch Dao | Trăng máu, mưa cánh hoa | Ấn hoa dưới chân địch đầy dần theo nhát chém; đòn kết liễu nở thành đóa hoa đỏ lớn |
| Hồng Thương | Hoàng hôn chiến trường đỏ, lông vũ đỏ rơi | Mỗi nhát từ trên cao trút một loạt giáo đỏ xuống toàn đội địch (không rung, không lóe) |
| Bạch Diện | Cõi mặt nạ, mặt nạ trắng mở mắt trong bóng tối | Mặt nạ khổng lồ trồi sau lưng mục tiêu, tay bóng tối bò lên chân, đòn trúng làm mặt nạ nứt đỏ rồi vỡ |
| Lục Ảnh | Tranh thủy mặc: núi mực xa, mưa mực | Hai nét bút lông khổng lồ gạch chéo đội hình, vòng ensō khép quanh địch; máy quay đứng yên |
| Ông Phở | Hơi nước bếp đêm, nồi nước dùng lan dưới chân | Sóng nước phở cuốn qua đội hình, hoa hồi, ớt, sợi phở văng ra, hơi nước bốc lên |
| Thầy Mo | Khói nhang, trận đồ đỏ | Lá bùa bay quanh rồi dán lên từng địch, tất cả bốc cháy thành cột lửa cùng lúc |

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
| **Số damage nảy theo từng lần chạm, tổng giữ nguyên.** Hình chạm bao nhiêu lần thì số nảy bấy nhiêu lần, đúng lúc chạm. Chia bằng `contactFraction` trong `splus-mechanics.mjs` (mỗi lần `1/n`), hiệu ứng phụ (choáng, câm, đóng băng) chỉ áp ở lần chạm cuối. Không tăng tổng sát thương khi thêm hình. | Chủ dự án: "nhớ là damage nảy tương ứng nhé", "Khiết Đan sao băng còn rơi thì còn nảy damage", "xem damage ulti bé an nảy tương ứng số lần nảy của Hải cẩu chưa". |
| **Giữ lựa chọn chủ dự án đã chốt cho từng tướng** (mục 17). Đề xuất mới không được lặng lẽ đảo ngược. | Ví dụ Hồng Thương: không rung màn hình, không lóe (26/10). |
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
function soloUltPower(actor,base){return Math.max(base,SOLO_ULT_PER_FOE*foes(actor).length);}
// SOLO_ULT_PER_FOE = 2 (200% ATK cho mỗi địch còn sống), không trần, không thấp hơn giá trị cũ (base)
```

- Ulti đánh 1 địch gây **200% ATK × số địch còn sống**, không trần (chủ dự án 20/12/2026: "tổng damage của ulti tướng đánh đơn phải bằng tổng damage ulti của tướng AOE để cân bằng game"), không thấp hơn hệ số cũ (2.8 hoặc 3.1).
- Luôn bằng tổng của một ulti toàn đội 200% đánh trúng mọi địch còn sống. Trần 600% (17/12) đã bỏ ngày 20/12.
- Test: `tests/solo-ult-damage.test.mjs` (danh sách `SOLO` các tướng đánh 1 địch). Thêm tướng đánh 1 địch mới thì thêm vào danh sách này.
- Áp cho cả tướng mã cũ có ulti đánh 1 địch (Bạch Diện, Lạc An, Minh Tỏa, Tiêu Hồn; chủ dự án 19/12/2026). Dạ Xoa giữ nguyên: ulti sát thương chuẩn 240% (khoảng 634% đòn thường).
- Trận thật chạy bản gập `src/ui/folded/splus-runtime-v1-head.html` (`SPLUS42`), không chạy module. Sửa luật thì sửa cả hai; test trong `solo-ult-damage` so hai bản.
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

---

## 16. Vì sao một đợt bị chê là "tầm thường": bài học PR 593

Bản đầu của PR 593 (19/12/2026, 10 tướng SSR mã cũ) chỉ thêm: tối nền quanh tướng và địch, rung màn hình, khựng khung ở đòn đầu mỗi đợt, tách số damage theo lần chạm. Video trước/sau sạch, không chớp trắng, test qua hết, nhưng chủ dự án chê: "vfx kém", "tầm thường", "đơn điệu", "kiến thức a gửi e đâu hết rồi". Lý do, để không lặp lại:

1. **Chỉ chỉnh cảm giác, không thêm hình.** Tối nền, rung, khựng là gia vị. Người xem không thấy thứ gì mới xuất hiện trên sân.
2. **Một khuôn cho cả 10 tướng.** Cùng một bộ tối/rung/khựng, chỉ khác con số. Mười ulti vẫn nhìn như mười ulti cũ.
3. **Sân không đổi.** Nền gạch be vẫn y nguyên trong lúc tung tuyệt kỹ. Ulti mạnh nhất của tướng phải đổi cả thế giới quanh nó (mục 0.3).
4. **Không có nhịp gồng và không có cao trào riêng.** Đòn đầu và đòn cuối trông như nhau.
5. **Hiệu ứng quá nhỏ so với màn hình.** Phần VFX chiếm một góc nhỏ quanh đội địch; game thương mại phủ kín sân địch và tràn ra cả khung.
6. **Không mở lại tài liệu tham khảo** chủ dự án đã gửi (mục 0.5) trước khi đề xuất.

Tự kiểm trước khi gửi: đặt video trước/sau cạnh nhau ở cỡ ảnh nhỏ. Nếu chỉ nhìn **một khung giữa ulti** mà không đoán được đó là tướng nào, ulti chưa có chữ ký. Nếu bản sau chỉ là bản trước tối hơn và rung hơn, làm lại.

---

## 17. Lựa chọn chủ dự án đã chốt cho từng tướng (không được đảo ngược)

| Tướng / chủ đề | Đã chốt | Nguồn |
|---|---|---|
| Mọi ulti | Không chớp trắng màn hình, không khung gần trắng, không cut-in trắng. | 17/12/2026 |
| Mọi ulti | Không tranh chân dung to che tướng; tướng diễn hoạt trên nền cảnh. | 14/12/2026 |
| Mọi ulti | Âm thanh giữ nguyên, không âm tổng hợp, không ElevenLabs. | 15/12/2026 |
| Mọi ulti | Số damage nảy theo từng lần chạm, tổng giữ nguyên. | 18–19/12/2026 |
| Ulti đánh 1 địch | Sát thương = 200% × số địch còn sống, không trần. | 17/12/2026 (PR 553), bỏ trần 20/12/2026 |
| Hồng Thương | Không rung màn hình, không lóe. Đứng trước hàng giữa đội địch, 3 đợt × 3 nhát lên toàn đội; hiệu ứng nhân lên ở từng địch. | 26/10/2026 |
| Lục Ảnh (Lục Anh) | Máy quay đứng yên khi ulti (không rung, không zoom). | 12/9/2026 |
| Bé An | Sân hóa mùa đông; damage nảy theo 6 lần hải cẩu chạm (con nhỏ, trượt bụng, cú đập, 3 lần nảy). | 18–19/12/2026 (PR 571, 574) |
| Khaos | Không dùng chữ; vết mực thủy mặc vẩy từ đầu bút lên từng địch, damage nảy theo từng loạt. | 18/12/2026 (PR 566) |
| Bạch Hổ Sát Thần | Giữ bầy hổ thần; các màn lớn khác của đợt 15/12 đã bỏ. | 15/12/2026 |
| Khiết Đan | Xoáy nước dưới chân địch (không trên đầu); sao băng còn rơi thì còn nảy damage. | 18/12/2026 |
| Hải Nhãn Đồng Tử, Bách Nhãn Đồng Nhân | Hiệu ứng chạm mép lấp bằng nửa đối xứng, không cắt, không làm mờ. | 14/12/2026 |
| Số chí mạng | Đập vào to nhất ngay khung đầu, co về trong 0,18 giây rồi đứng yên; nghỉ bằng cỡ số thường, viền dày gần đen, có nhãn BẠO KÍCH dưới dòng mới nhất (chủ dự án yêu cầu giữ). Mỗi chí mạng đúng 3 dòng. Nổ ngay trên đầu, số 4 chữ số không bắt đầu bằng 0, dòng sau đè 1/3 dòng trước. Chi tiết: `docs/COMBAT-HIT-FEEDBACK-STANDARD.md`. | 26/12/2026 (trước đó PR 547) |

Khi một đề xuất mới chạm vào các điểm này, ghi rõ trong đề xuất và hỏi trước, đừng tự đổi.

---

## 18. Tướng chạy runtime cũ (không phải authored): `legacyUltFeel` và `legacyUltScene`

Mười tướng SSR sau **không** đọc `hero.json → battle.actions.ultimate.cinematic`, nên các khối ở mục 5 không có tác dụng với họ: Kỷ Vân, Tiểu Phong, Tịch Dao, Hồng Thương (mỗi tướng một file `src/runtime/<slug>.js`, nhúng **nguyên văn** trong `battle.html`), Linh Đồng, Bạch Diện, Lục Ảnh, Ông Phở, Thầy Mo (code nằm thẳng trong `battle.html`), Cổ Nương (`src/runtime/splus-battle-bridge.js` và bản chép trong `battle.html`).

- **Sát thương**: chia theo lần chạm trong `src/domain/combat/splus-mechanics.mjs` (`deferContacts` + `resolveContactImpact(actorId, castId, targetId, index, count)` + `finishContactCast`, hoặc hàm riêng của tướng như `resolveCoNuongImpact`, `resolveTichDaoImpact`). File `src/ui/folded/splus-runtime-v1-head.html` là bản soi của `splus-mechanics.mjs`: sửa cả hai giống hệt.
- **Cảm giác** (`legacyUltFeel`, trong `src/runtime/hong-thuong.js`): `begin(actor, foes, {dim, shake, scene})` lúc tung chiêu, `beat(actor, shake, hold, info)` ở mỗi lần chạm, `end(actor)` khi xong. `info` = `{targets, wave, k, n, kind}` (ai trúng, đợt mấy, lần chạm thứ mấy trên tổng bao nhiêu, `kind: 'execute'` cho đòn kết liễu).
- **Cảnh riêng** (`legacyUltScene`, `src/runtime/legacy-ult-scene.js`, đến cùng PR 593; trước khi PR được gộp, đọc trên nhánh `feat/ult-10-legacy-ssr`): `begin(..., {scene: '<slug>'})` mở cảnh của tướng; mỗi `beat` đẩy một lần chạm vào cảnh; `end` cho cảnh tan trong khoảng 1,6 giây. Cảnh vẽ hai lượt trong `render()`: `drawLegacyUltSceneUnder` (sau `drawBeAnUnder`, trước tướng) và `drawLegacyUltSceneOver` (sau `drawHongThuongOnTop`). Cảnh không bao giờ gây sát thương.
- **Thêm hoặc sửa một cảnh**:
  1. Viết hàm vẽ trong `scripts/hero/build-legacy-ult-scenes.py` (khóa trong `SCENES`), trả về `cloud` (2 ô 800×435), `light` (1 ô cộng sáng), `ground` và `sprites` (danh sách `(key, ảnh, cột, hàng)`). Dùng lại `scripts/hero/ult_backdrops/paint.py` và `themes.py`. Lõi sáng qua `cap()`.
  2. Chạy `python3 scripts/hero/build-legacy-ult-scenes.py --only <slug> --preview /tmp/xem` (khoảng 1 phút cho 10 cảnh). Mở ảnh xem trước, sửa đến khi đẹp.
  3. Chép `assets/vfx/legacy-ult/scenes.json` vào hằng `LEGACY_ULT_SCENE_ART` (một dòng JSON gọn) trong `src/runtime/legacy-ult-scene.js`; test so hai bản.
  4. Viết `SCENES['<slug>'].under(k)` và `.over(k)`. `k` có `age` (ms từ lúc `begin`), `lv` (độ hiện của cả cảnh), `hits` (mỗi lần chạm có `at`), `foes` (x, y, h), `fx, fy` (tâm đội địch), `ax, ay` (vị trí tướng), `dir`. Dùng `cell`, `sprite`, `floorSigil`, `floorCell`, `grade`, `smoke`, `light`.
  5. Sửa file `src/runtime/legacy-ult-scene.js` và bản nhúng trong `battle.html` **giống hệt nhau** bằng thay chuỗi chính xác (python `str.replace`, kiểm số lần khớp = 1), không regex, không script vá.
  6. `node --test tests/legacy-ult-scene.test.mjs` (chạy từng cảnh từ đầu tới cuối trong vm, bắt lỗi, kiểm không còn gì trên màn sau khi tan).
- **Lần chạm đến sau sự kiện**: `beat` gọi đúng lúc damage nảy, nên thứ gì phải "đến" trước cú chạm (ngài lao vào, bùa bay tới) cần lịch dự đoán. Ví dụ Cổ Nương có lịch cố định `hitsAt` (1560, 1860, 2460, 2760, 3360, 3660 ms từ lúc `begin`), bầy ngài bổ nhào để tới đúng những mốc đó; tia sét Kỷ Vân thì giáng ngay sau sự kiện (50 ms), đủ nhanh để mắt thấy là một.
- **Bảo vệ tướng đã có lựa chọn riêng**: Hồng Thương gọi `begin(..., {dim:false, shake:false, scene:'hong-thuong'})` và `beat(actor, 0, 0, info)`; Lục Ảnh không zoom trong cảnh.

---

## 19. Checklist trước khi gửi video cho chủ dự án

- [ ] Mỗi tướng có một cảnh hoặc một hình chủ đạo riêng, không trùng tướng khác trong đợt (mục 0.1).
- [ ] Có đủ bốn nhịp: gồng, phóng, cao trào, dư âm (mục 0.2).
- [ ] Có cảnh hoặc dấu trên đất, có hạt bay, có thứ chạm vào người địch ở mỗi lần nảy số (mục 0.3).
- [ ] Không có hình học trần vẽ bằng code làm chủ thể (mục 0.4).
- [ ] Số damage nảy đúng số lần chạm, tổng bằng bản cũ (test so tổng), hiệu ứng phụ áp ở lần cuối.
- [ ] Không chớp trắng: đo phần điểm ảnh có L > 235 trên từng khung, bản sau không cao hơn bản trước đáng kể; xem khung cao nhất bằng mắt.
- [ ] Không đảo ngược lựa chọn ở mục 17.
- [ ] Hiệu ứng không che kín tướng hoặc địch quá 0,4 giây; không chạm mép bị cắt.
- [ ] `resync-authored-runtime.mjs --check` in `IN SYNC`; file `src/runtime/*.js` vẫn nằm nguyên văn trong `battle.html`.
- [ ] Test của đợt và test liên quan qua; lỗi còn lại trùng với `main`.
- [ ] Video trước/sau cho từng tướng (mục 11), đã tự xem từng video và sửa trước khi gửi.
- [ ] PR nháp, mô tả Trước/Sau/Cách làm; chờ chủ dự án nói gộp.
