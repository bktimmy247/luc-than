# Chuẩn tích hợp tướng mới — một quy trình duy nhất (19/10/2026)

Tài liệu này áp dụng cho mọi tướng mới từ Khaos trở đi. Nó thay cho cách cũ là mỗi tướng có một script vá riêng (`*-integration.mjs`, `*-runtime-v1.mjs`). Cách cũ là nguyên nhân của ba lỗi lặp lại:

| Triệu chứng chủ dự án gặp | Nguyên nhân gốc đã tìm thấy trong code | Cách chuẩn này chặn lại |
|---|---|---|
| Tướng có ảnh nhưng không hiện ở màn Tướng và màn chọn đội | Tướng chỉ có asset, không ai đăng ký vào `DATA.heroes`, `CHARACTER_MANIFEST` và các danh sách roster | Installer chung tự đăng ký từ `hero.json`; `hero:doctor --dist` FAIL nếu thiếu |
| Ra trận nhưng tướng tàng hình | Atlas Bé An 3× rộng 6336–6912 px, mỗi trang 65–81 MiB khi giải nén. Thêm vào đó, LRU riêng 3 trang tạo lại `Image` mỗi khung hình, nên ảnh không bao giờ tải xong | Mọi atlas phải ≤ 4096 px và ≤ 32 MiB/trang (doctor FAIL nếu vượt). Mọi tướng dùng chung cache `window.__HV_NATIVE_ATLAS_CACHE` |
| Mất âm thanh khi đánh | SFX chỉ được tải và giải mã ở lần ra chiêu đầu, rồi bị bỏ nếu trễ hơn 150 ms (`expired`) | Mọi cue được khai báo trong `hero.json` và giải mã trước, ngay khi trận bắt đầu. `maxDelayMs` 600 ms chỉ còn là lưới an toàn |
| Load chậm mỗi lần thêm tướng | Mỗi tướng tự giải mã atlas khổng lồ, cạnh tranh RAM với tướng khác | Ngân sách 32 MiB/trang + cache chung có giới hạn byte + chỉ giải mã trang cần cho đòn sắp ra |

## 1. Một tướng = một thư mục

```
assets/characters/<slug>/
  hero.json            # nguồn sự thật duy nhất: id, chỉ số, kit, timeline, VFX, SFX
  runtime-meta.json    # clip nhân vật: frames, cols, cell, pivot, foot, body, durationMs, pages
  presentation.json    # kích thước thân để battle/formation scale đúng (hero-presentation-registry)
  avatar.webp, idle-0.webp, run-0.webp, basic-0.webp, ultimate-0.webp, hit-0.webp, fall-die-0.webp
assets/vfx/<slug>/      # atlas VFX + provenance.json (mã Kiếm Thế, frame gốc, sha256)
assets/audio/sfx/<slug>/ # WAV gốc (copy nguyên byte, không trim/mix)
```

Đã có mẫu thật: `assets/characters/khaos/hero.json`.

## 2. Các bước bắt buộc (theo đúng thứ tự)

1. **Đóng gói animation** bằng workflow `package-six-state-set` (Kiếm Thế): idle 30 frame PTS-spaced, IoU seam ≥ 0.92; năm state còn lại mỗi state 18 frame. Bắt buộc có contact sheet và `validate_package.py` PASS.
2. **Chọn VFX/SFX bằng mắt và tai**, không chọn theo tên mã. Trong kho SKILLPACK, mỗi frame PNG đã bị cắt viền; phải đặt từng frame lên canvas theo `ox/oy` trong `info.json`. Nhiều sprite là sprite 16 hướng chứ không phải animation; với loại này chỉ lấy đúng frame hướng phải. Ghi nguồn vào `provenance.json`. Ưu tiên cặp VFX+SFX có thật trong bảng skill gốc. Gửi preview cho chủ dự án duyệt.
3. **Viết `hero.json`**: `host` (chỉ số, hệ, phe), `kit` (nội tại, đánh thường, tuyệt kỹ — **chỉ 3 chiêu**), `battle.actions.basic/ultimate` với các mốc `release ≤ hits ≤ recovery` đo trên clip thật, VFX (`projectile`/`impact`/`area`), cue SFX, `events` (hiệu ứng khi nội tại kích hoạt), `sfx` (cue → file).
4. **Luật combat** trong `src/domain/combat/splus-mechanics.mjs`: thêm `AUTHORED_KITS.<key>` (số hit, đơn/AOE) và `AUTHORED_HIT.<key>`. Runtime gọi `resolveAuthoredImpact` đúng một lần cho mỗi target/hit tại mốc animation. Cập nhật mô tả trong `splus-profiles/*.mjs`.
5. **Test domain**: nội tại cộng tầng, ngưỡng kích hoạt, tiêu thụ dấu, mỗi hit chỉ resolve một lần, `finishAuthoredCast` idempotent.
6. **`npm test`**. Build tự chạy `hero:doctor` trước và sau khi cài. Doctor FAIL thì build dừng.
7. **Kiểm trên game thật** (preview build đầy đủ): màn Tướng, chi tiết tướng, chọn đội, ra trận, đánh thường, tuyệt kỹ, bị đánh, chết, Victory/Defeat. Ghi riêng những phần chưa kiểm (Safari/iPhone thật).
8. **PR trên nhánh mới**. Không đẩy thẳng `main`. Chỉ merge khi chủ dự án duyệt.

Không cần, và **không được**, viết `scripts/<hero>-integration.mjs` mới, chèn regex vào `index.html`/`battle.html`, hay tạo cache ảnh hoặc bộ điều khiển âm thanh riêng.

## 3. `hero:doctor` kiểm những gì

`node scripts/hero-doctor.mjs` kiểm source; thêm `--dist` để kiểm thêm bản build.

- Có đủ 6 clip `idle 30 / run, basic, ultimate, hit, fall-die 18`, mỗi clip có `durationMs`.
- Mọi trang atlas tồn tại, kích thước đúng `cols×cellW` × `rows×cellH`, cạnh dài nhất ≤ 4096 px, giải nén ≤ 32 MiB.
- Mốc timeline hợp lệ và không dài hơn clip. VFX được tham chiếu đều đã đóng gói. Cue SFX có khai báo và file tồn tại.
- `presentation.json` khớp `sourceId` và có đủ clip.
- Có luật domain `AUTHORED_KITS` / `AUTHORED_HIT`.
- Với `--dist`: tướng có trong `DATA.heroes`, `OFFICIAL_ROSTER_12_IDS`, `AUTHORED_HEROES` của battle; cue SFX có trong `HonVietSfx` ở cả host lẫn battle; không còn selector CSS bị regex roster làm hỏng.
- Bé An (tướng cũ) nằm trong `BUDGET_ENFORCED_LEGACY` và cũng phải đạt ngân sách.

## 4. Runtime chung `src/runtime/authored-hero.js`

- Vẽ tướng bằng `drawAuthoredHero`. Khi trang action chưa giải mã xong, vẫn vẽ idle chứ không để ô trống. Avatar chỉ là phương án cuối.
- Khi trận bắt đầu: giải mã mọi cue SFX của các tướng hero.json đang trên sân.
- Trước mỗi đòn: chờ giải mã trang clip và VFX của đòn (tối đa 4 s, quá hạn thì ghi `__HV_AUTHORED_LAST_TIMEOUT`) rồi mới cho engine resolve.
- VFX được scale theo chiều cao thân **người nhận**, không theo pixel CSS.
- Đổi tốc độ x1/x2/x3, hủy trận và bỏ qua đều dùng chung clock và `AbortController` của trận.

## 5. Trạng thái hiện tại

- Khaos là tướng đầu tiên dùng chuẩn này. VFX/SFX dùng bộ Thúy Yên (Băng Tung Vô Ảnh / Băng Tâm Tiên Tử), **đang chờ chủ dự án duyệt**.
- Bé An vẫn dùng runtime riêng nhưng đã sửa: dùng cache chung, giải mã trước SFX, đóng gói lại atlas 0.5× (trang lớn nhất 21.3 MiB). Bé An vẫn còn 96 frame mỗi state, chưa theo hợp đồng 18 frame (việc riêng, chưa làm).
- Các tướng cũ khác chưa chuyển sang `hero.json`; khi cập nhật tướng nào thì chuyển tướng đó.
- `main` có sẵn 90 test fail từ trước thay đổi này (CI bị chặn vì billing nên không ai thấy). Đó là việc riêng, cần xử lý sau.
