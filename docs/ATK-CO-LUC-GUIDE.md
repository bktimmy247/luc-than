# Đòn đánh thường (ATK) trông có lực: hướng dẫn cho agent

Viết 26/12/2026, số đo lấy từ main `438489a`. Đọc file này trước khi làm hoặc sửa **đòn đánh thường** của bất kỳ tướng nào. Ulti có tài liệu riêng: `docs/ULTI-VFX-GUIDE.md`.

Ba loại nội dung được tách riêng: **mục 1 là luật của chủ dự án** (bắt buộc), **mục 2–4 là số đo và cách chạy của code**, **mục 5 là gợi ý của agent viết tài liệu**. Khi chúng khác nhau, theo mục 1.

**Tóm một câu:** tướng lấy đà bằng chính thân mình, tăng tốc vào địch, chạm đúng lúc số sát thương và tiếng nổ ra, hình khựng một nhịp, địch bị hất theo hướng đòn, rồi tướng lướt về chỗ. Tất cả gọn trong khoảng 1,3–1,5 giây và nhỏ hơn hẳn ulti của chính tướng đó.

## 1. Luật của chủ dự án

| Luật | Lời chủ dự án |
|---|---|
| Đủ năm phần: trọng lượng, quán tính, lấy đà, va chạm, dư lực. | 14/12: "Animation phải có trọng lượng, quán tính, anticipation, impact và follow-through" |
| Không hoành tráng như ulti. | 24/12: "atk thì cũng đừng hoành tráng quá dễ nhầm với ulti" |
| Đánh xong tự về chỗ, không diễn đoạn chạy hay nhảy lùi về. | 24/12: "ko có đoạn chạy về nhé đánh xong là tự trở lại vị trí cũ chứ ko phải chạy về như thế" |
| Tướng tự đánh bằng thân và vũ khí. Không thay bằng hình con thú hay vũ khí bay sang địch. Mỗi tướng một kiểu đánh. | 24/12: "ê sao e cứ làm cùng 1 concept là con thú với hình vũ khí rồi bay qua địch thế?" |
| Địch bị đẩy lùi vẫn phải thấy là trúng đòn. | 19/12: "lùi nhưng vẫn phải dính hit chứ lùi mà ko có hit thì là né" |
| Hiệu ứng không vẽ bằng code: vòng, dải, tia. | 24/12: "e lại đi vào ngõ cụt toàn vẽ bằng code" |
| Không primitive, không đèn LED rẻ tiền, không billboard phẳng, không chớp trắng, không để hiệu ứng bị cắt ở mép khung. | 14/12 ("Không dùng hình khối primitive, hiệu ứng đèn LED rẻ tiền hoặc billboard phẳng…"), 17/12 ("e ko được dùng chớp trắng nữa"), 19/12 ("chú ý ko để chiếu bị dính mép frame nhìn rất chán") |
| Tiếng có chiều sâu, có lực va chạm, khớp hình. | 14/12: "SFX phải có chiều sâu, lực va chạm và đồng bộ với animation" |
| Tiếng lấy từ tiếng sẵn có của tướng hoặc nguồn miễn phí, không lặp một tiếng ở quá nhiều tướng. | 24/12: "phối với sfx hợp lý trên các nền tảng miễn phí cũng như là sẵn có ở mỗi tướng rồi nhé đừng cho lặp lại giống nhau cùng 1 sfx quá nhiều lần" |

Ngoài ra: giữ 2D canvas (chủ dự án chọn 14/12); mở PR nháp, chỉ gộp khi chủ dự án đồng ý. Các đợt làm lại ATK đã báo chủ dự án là **giữ nguyên tổng sát thương, số mục tiêu và hiệu ứng trạng thái**, nên hãy giữ như vậy trừ khi được yêu cầu đổi.

**Tướng giữ ATK gốc** (chủ dự án đã chọn, đừng làm lại nếu không được yêu cầu): Thổ A, Huyết Ảnh, Hỏa Tinh Lân, Thạch Thai Mẫu, Tịnh Mặc, Lăng Vân, Bạch Diện, Bé An, Cổ Nương, Kỷ Vân, Linh Đồng, Tiểu Phong, Hồ Nương (`tich-dao`). NYX (chủ dự án tự chỉnh 19/12) và Tử Điệp Tiên cũng để nguyên.

**Chưa chốt:** hiệu ứng vẽ tay từng khung thay cho hiệu ứng vẽ bằng code mới là bản thử, chủ dự án chưa duyệt. Các cảnh ATK đang có trong game vẫn còn vệt và hạt vẽ bằng code. Hãy học **chuyển động và nhịp** của chúng, không lấy phần hiệu ứng làm chuẩn. Trong lúc chờ (gợi ý của agent): cần hiệu ứng mới thì ưu tiên khung hình của chính tướng hoặc clip chủ dự án gửi, và hỏi trước khi làm hàng loạt. PR nháp #659 (ATK mới cho 7 tướng) đang tạm dừng vì lý do này.

## 2. Một đòn có lực, từng nhịp

Mốc mẫu là đòn cận chiến 1300 ms ở x1. "Thân" là chiều cao thân tướng.

| Nhịp | Mốc | Phải thấy gì | Số đo ở đòn đã gộp |
|---|---|---|---|
| **1. Lấy đà** | 0–300 ms, có tướng tới 460 | Thân đi **ngược** hướng đánh hoặc nén xuống, giữ một dáng đủ lâu để mắt đọc được. | 27/45 tướng ngả hoặc lùi ra sau 4–28% thân: Bạch Hổ 28%, Trúc Nhân 26%, Mộ Bia 18%. 18 tướng còn lại lấy đà bằng dáng gồng hoặc đoạn chạy vào. |
| **2. Tăng tốc** | tới 760 | Càng gần địch càng nhanh. Đi đều tốc độ là mất lực. | Mộ Bia, mỗi 67 ms đi được 0,27 → 0,36 → 0,45 → 0,54 thân ngay trước lúc húc. |
| **3. Chạm** | 760 | Hình chạm, số sát thương và tiếng nổ **cùng lúc**. | `hits[0]` = 760 ở 42/45 tướng. Test cho hình lệch mốc tối đa 20 ms. |
| **4. Khựng** | ngay khi chạm | Cả hình đứng lại một nhịp. Chỉ cú cuối của combo mới khựng. | 95 ms ở x1, 67 ở x2, 55 ở x3. |
| **5. Địch chịu lực** | 760–1000 | Văng, bẹp, gập hoặc lộn **theo hướng đòn**. Kiểu đánh khác nhau thì địch phản ứng khác nhau. | Mộ Bia: lùi 0,48 thân, người ép còn 73% bề ngang. Cốt Luân: bẹp còn 60% chiều cao. Hải Nhãn: phun lên 0,79 thân. |
| **6. Dư lực** | 760–1010 | Tướng còn đà: lún, trượt tới, giữ dáng kết đòn. Không bật về ngay. | Khoảng 250 ms ở các đòn áp sát dài 1300 ms. |
| **7. Về chỗ** | 1010–1200 | Lướt thẳng về ở dáng đứng, mặt vẫn hướng về địch. | Khoảng 180 ms, rồi đứng yên tới 1300. |

Độ dài cả đòn trong 45 tướng dùng cảnh vẽ sẵn: 21 tướng 1300 ms (áp sát), 22 tướng 1500 ms (đánh xa hoặc biến hình), Long Kỳ 1900, Tu La 2150. Khaos (khối riêng) 2080.

**Giới hạn để không lẫn với ulti:** 43/45 tướng không tối sân (`dim: 0`) và rung 3–5 px. Long Kỳ và Tu La (`dim: 0.62`, rung 14 px) được duyệt riêng, đừng lấy làm mức chung.

## 3. Nhịp nào chỉnh ở đâu

Code chạy trận: `src/runtime/authored-hero.js` (được chép vào `battle.html`; sửa xong phải chạy `node scripts/hero/resync-authored-runtime.mjs`). Dữ liệu: `assets/characters/<slug>/hero.json` → `battle.actions.basic`.

**Chung cho mọi tướng có `hero.json`**

| Muốn chỉnh | Chỗ chỉnh |
|---|---|
| Mốc ra đòn, chạm, kết thúc | `release`, `hits[]`, `recovery` (ms). x2/x3 chỉ rút ngắn phần **trước** `release`. |
| Khựng, đẩy lùi, chớp màu, bụi | `AUTHORED_BASIC_FEEL`, tính bởi `authoredBasicBeat`, áp dụng ở `authoredBasicImpact`. Ghi đè từng tướng bằng `basic.feel: {…}`; `feel: false` là tắt. |
| Địch run, gập người | `authoredBasicHitPose`, các khóa `shudder*`, `flinch*` trong `AUTHORED_BASIC_FEEL`. Dùng chung cho mọi tướng, `basic.feel` không ghi đè được. |
| Tiếng | `sfx[]`: `{cue, at: "release" hoặc "hit", hit, lead}`; `lead` là số ms phát sớm trước mốc |

Mặc định: khựng 80 ms cận chiến, 58 ms đánh xa; đẩy 0,18 và 0,12 thân. Cú trước trong combo bằng 0,55 lực cú cuối và không khựng.

**Theo cách dựng đòn**

| Cách | Dùng khi | Chỗ chỉnh |
|---|---|---|
| **Cảnh vẽ sẵn** `basic.scene` (45 tướng) | Làm lại ATK bằng khung thân đã có | `scripts/hero/atk-scene/scenes/*.mjs`: `frames` = dáng thân, `pos(t)` = đường đi, ngả, co giãn của tướng, `vic(t)` = phản ứng của địch, `ret` = lúc lướt về (hàm `glideHome` trong `h.mjs`). `heroes.json`: `hits`, `shake`, `dim`, `cues`. Các bước lệnh: `scripts/hero/atk-scene/README.md`. |
| **Clip của tướng** | Tướng mới từ video chủ dự án gửi | Nhịp lấy đà: `lead` trong `src/runtime/vfx-timing.json` (70 ms mỗi khung, 2 khung cuối 130 ms). Lịch khung riêng và độ lùi: bảng `AUTHORED_BASIC_WINDUP`. Áp sát và về chỗ: `lunge` với `returnEarly`, `returnMs` (Huyết Ảnh 180, Mị Ma 200). Rung: `impact.shake`. |
| **Khối riêng** `surf`, `acting` | Khaos, Hoả Cơ | Đọc khối đó trong `hero.json`; không thêm khối mới nếu hai cách trên làm được. |
| **Tướng runtime cũ** (không có `hero.json`) | Bé An, Lục Ảnh, Đinh Lôi, Ông Phở… | Đã được khựng, rung, đẩy qua `authoredLegacyBasicHit`. Chưa dùng được `basic.scene` trên main. |

**Bẫy hay gặp**

- Cảnh vẽ sẵn không có `lunge`, nên code coi là đánh xa **dù tướng áp sát**. Chỉnh `holdRanged`, `knockRanged`; sửa `hold`, `knock` sẽ không có tác dụng.
- Cảnh vẽ sẵn rung bằng `scene.shake` (hàm `authoredSceneImpact`), không phải `impact.shake`.
- `install.mjs` ghi lại cả khối `basic`, gồm `feel`. Sửa tay trong `hero.json` rồi chạy lại là mất; sửa ở nguồn.
- Mốc trong file cảnh là thời gian bản vẽ, được `warp` đổi sang thời gian game: 1050 → 760 ms, 1400 → 1010 ms.
- Khựng chỉ dừng hình vẽ, đồng hồ đòn vẫn chạy. Đừng cộng thêm vào `hits`.

## 4. Đòn đã duyệt nên xem

| Tướng | File cảnh | Học gì |
|---|---|---|
| Mộ Bia Kiếm Khách | `scenes/w21.mjs` | Vác nặng, lùi lấy đà, tăng tốc rồi húc và ủi địch đi. |
| Trúc Nhân Vô Cốt | `scenes/w20.mjs` | Uốn cong thân như cây cung, giữ, rồi bắn mình đi. Lấy đà rõ nhất. |
| Ngư Cốt Kiếm Cơ | `scenes/w23.mjs` | Combo: ba nhát nhẹ, rút người lại, một nhát sâu. |
| Cốt Luân Thiết Nữ | `scenes/w21.mjs` | Lực đi xuống: nhào lên cao rồi nghiền, địch bẹp chứ không văng. |
| Hải Nhãn Đồng Tử | `scenes/w23.mjs` | Đứng xa vẫn có lực nhờ địch bị cuốn chìm rồi phun lên. |
| Khaos | khối `surf` | Cả người lao theo sóng mực rồi quật bút xuống. |

Vài đòn cũ như Toán Bàn (cóc vàng), Tỏa Liên (rắn xích), Thiết Phiến (gà lửa) dùng hình con vật tấn công. Chúng được duyệt **trước** lời nhắc 24/12: giữ nguyên trong game, không dùng làm khuôn cho tướng khác.

## 5. Gợi ý khi thiết kế (ý của agent, không phải luật)

1. Viết một câu trước khi vẽ: *tướng này dùng bộ phận nào, lực đi hướng nào, địch bị gì*. Không viết được thì ý chưa rõ.
2. So câu đó với các đòn đã có trong `heroes.json` (`name`, `desc`) để tránh trùng kiểu.
3. Thấy đòn nhẹ thì sửa theo thứ tự: lấy đà, tốc độ ngay trước lúc chạm, phản ứng của địch, tiếng. Tăng rung và ánh sáng để sau cùng.
4. Tắt hết hiệu ứng rồi xem lại. Chỉ còn thân tướng và địch mà vẫn thấy đau thì đòn đã có lực.
5. Một cú chính là đủ. Nhiều nhát thì để các nhát trước nhẹ hẳn.

## 6. Kiểm trước khi gửi video

**Xem bằng mắt trong trận thật**, x1 và chậm lại, đủ hai phe, thêm x2 và x3:

- [ ] Dừng hình ở nhịp lấy đà: nhìn ra tướng sắp đánh hướng nào.
- [ ] Lúc chạm: vũ khí hoặc thân thật sự tới người địch, số và tiếng ra cùng lúc.
- [ ] Địch phản ứng theo hướng đòn, không giống đang né.
- [ ] Không có đoạn chạy hay nhảy lùi về chỗ.
- [ ] Đặt cạnh ulti của chính tướng: ATK ngắn hơn, nhỏ hơn, không tối sân, không rung mạnh.
- [ ] Tướng tự đánh, và kiểu đánh khác các tướng gửi cùng đợt.
- [ ] Không chớp trắng, không hiệu ứng bị cắt ở mép, không mất khung thân.
- [ ] Tiếng: không trùng tướng khác. Một tiếng thu ngoài dùng cho nhiều nhất 3 tướng (mức do `tests/atk-scene.test.mjs` đặt), có nguồn và giấy phép (`docs/SFX-DON-DANH-THUONG.md`).
- [ ] Tổng sát thương, số mục tiêu, trạng thái bằng bản cũ.

**Chạy lệnh:**

```bash
node scripts/hero/resync-authored-runtime.mjs
node scripts/build/hero-doctor.mjs
node --test tests/atk-co-luc.test.mjs tests/atk-scene.test.mjs tests/lay-da-co-luc.test.mjs tests/basic-lead-snap.test.mjs
npm test
# quay trận thật, cần đã build và có Chrome, ffmpeg; kết quả ở evidence/atk/sau/, đừng commit
HV_ATK_PLAN="mo_bia_kiem_khach:basic+basic" node scripts/qa-atk-recording.mjs sau
```

`window.__HV_BASIC_FEEL_LOG` trong trang trận ghi lại từng cú: khựng bao nhiêu ms, đẩy bao xa. Không thấy dòng nào nghĩa là lớp lực chưa chạy.

Gửi chủ dự án video trong trận thật **có tiếng**, và nói rõ phần chưa kiểm (ví dụ iPhone thật).
