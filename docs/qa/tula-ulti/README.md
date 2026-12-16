# Nghiệp Hỏa Tu La — bản nâng cấp VFX để duyệt (DRAFT)

Baseline: `origin/main` tại `4fd30919`. Nhánh `feat/ulti-vfx-nghiep-hoa-tu-la`, worktree `C:/lt/wt-tula-ulti`. Không merge, không deploy.

## Thay đổi

Chỉ thêm `cinematic.karmicFire` và `feel.debris`; không dùng/copy code từ nhánh chưa merge.

- Gồng 1450–2480 ms: ba dải từ **chính atlas authored vfx-ultimate** quay vào pháp thân. Mỗi dải có pha riêng; lượt sau lưng vẽ trước tướng, lượt trước vẽ sau tướng. Tắt trong 240 ms sau release.
- Chạm 2880 ms: lớp bùng cao 2,2 thân, 620 ms nguồn, không thêm hit. Chủ thể vẫn là tranh gốc, không vòng tròn/LED hay portrait cut-in.
- Mặt đất: bản phản chiếu lửa ép phối cảnh, tách thời điểm khỏi lớp bùng.
- Phía trước: 14 tàn lửa authored/mục tiêu, bay lệch pha, sống 1050 ms nguồn; 7 mảnh cắt từ pixel thật của sân, bụi và nảy theo `feel` hiện hành. Trần toàn cục debris vẫn 48.
- Tái dùng ảnh đã có qua cache chung, warm lúc vào trận. **0 atlas mới, 0 âm thanh mới**, không filter/shadowBlur/WebGL.
- Giữ mọi lớp cũ; xem `preservation.json` và test khóa literal/semantic.

## Các giá trị không đổi

Release **2480**, đúng **1 hit tại 2880**, recovery/vfxEnd **4032**, lunge **240 ms**, `area` scale **1,6**, shake **7**; damage **2,8x** và mục tiêu của engine không đổi.

Giữ nguyên từng block `dim`, `zoom`, `slowmo`, `impact`, `feel.charge/push/victim/shock/scorch/bloom`, toàn bộ 3 cue/file SFX, clip gốc, luật trạng thái. `battle.html` được sinh bởi `resync-authored-runtime.mjs`, không merge tay.

## Đối chiếu 5 chuẩn

1. Trọng lượng: gồng + hút pixel cảnh; slowmo `{at:2880,ms:6,factor:.06}` không đổi. 100 ms danh nghĩa; **115,98 ms thực** vì phase B 1800 ms / 1552 ms nguồn. Flash mục tiêu **160 ms**, knock **0,24 thân**, hồi **520 ms**, tham số overshoot sin **0,12** của runtime chung. Không sửa timing để làm đẹp số.
2. Nhiều lớp: dưới / thân / trước / màn hình, có envelope riêng. Charge/shock vẫn lấy mẫu **canvas cảnh thật**. Shock **560 ms**, scorch **1800 ms thật**, tàn lửa mới **1050 ms nguồn ≈1217,78 ms thật**. Không thêm méo ảnh chồng lớp.
3. Camera: bộ dim/zoom/push/slowmo/impact cũ giữ nguyên; shake **420 ms**, không thêm shake mới. Zoom fade-out và decay chung được giữ; camera không được lớp mới ghi vào. Không thêm full-screen white flash; tint kem alpha 0,12 của owner được giữ.
4. Chủ thể: pixel authored từ `vfxulti.mp4` đang dùng; mảnh sân lấy pixel thật. Giữ cả ô tranh, clamp hình quay trong khung thay vì cắt/feather mép. Không tải thêm tranh/khối code làm chủ thể.
5. **Chưa đạt gate âm mới 4 lớp / peak ≤33 ms.** Đọc `f992146d` và `eed5c79b`: owner đã nghe và yêu cầu giữ âm gốc, không phải revert do lỗi kỹ thuật. Vì vậy không tái đưa mix đã bị bỏ. File hit gốc có sample peak **678,549 ms**, RMS 10 ms peak **348,776 ms** tính từ đầu file; không được gọi đây là peak đồng bộ contact. Cue vẫn phát tại marker hit; QA threshold **50 ms giữ nguyên**, không nới. Test priority pool qua: reaction priority 0 không cắt cue caster.

## Kiểm chứng

- Full Node suite sau build cuối: **3134/3134 PASS, 0 fail, 0 skip**. Lần đầu có 4 lỗi do CRLF và vị trí hook chen giữa assertion liền kề; đã sửa source sang LF, dời hook bổ sung ra trước spectacle, không nới test. 38 test Chu Tước/NYX và 21 test feel/spectacle/backdrop chạy lại PASS.
- Hero doctor source + dist: **58 tướng PASS**, gồm Kim Ô, Bạch Hổ, Chu Tước, Lăng Tiêu, Tu La. Tu La peak page **7,2 MiB**, không thêm atlas.
- Hai build sau sửa: **3533 file hash trùng hoàn toàn**; xem `build-determinism.json`.
- `resync --check`: **IN SYNC**; `git diff --check`: sạch.
- Smoke ulti thật Kim Ô / Bạch Hổ / Chu Tước / Lăng Tiêu: **0 JS error**; Tu La trước/sau x1/x3 cũng 0. Damage Tu La giữ **393**, chỉ mục tiêu e-0, không thêm hit.
- Desktop Chromium 1280×720, tổng 1031 frame sau: highlight >240 tối đa **0,3749%** (x1), **0,3721%** (x3), dưới 11% và dưới 5% ngoài impact. CSV đầy đủ lưu workspace. Đây là pixel thống kê, không thay đánh giá thẩm mỹ.
- Mobile Chromium 844×390, 1009 frame sau: highlight tối đa **0,5238% x1 / 0,5083% x3**, tất cả <11% và <5%. Trước mobile: **0,5180% / 0,5222%**.
- Contact quan sát trong trace Tu La: **463 ms sau release** ở cả x1/x3 (lý thuyết 463,918 ms); phase A nhanh theo speed, phase B giữ clock hiện hành.

## Bằng chứng

Workspace đầy đủ: `C:/Users/Admin/aicoworker/openclaw/workspace-main/projects/tula-ulti/`.

- Desktop: `before-1x.mp4`, `after-1x.mp4`, `before-3x.mp4`, `after-3x.mp4`; `tula-before-after-1x.mp4`, `tula-before-after-3x.mp4`.
- Mobile landscape 844×390: `tula-mobile-before-after-1x.mp4`, `tula-mobile-before-after-3x.mp4` — bản cạnh nhau căn cùng contact tại giây 3, không tăng tốc hậu kỳ; được đưa vào thư mục PR này.
- `mobile-beats-1x.jpg`, `mobile-beats-3x.jpg`: gồng / contact / +150 / +400 / +1100 ms, chọn theo timestamp trace thật.
- Desktop sheet cũ `tula-beats-*.jpg`: mốc **before** ước tính từ release, không dùng thay mobile trace chính xác.
- `qa-summary.json`, `hero-doctor.json`, `audio-original-analysis.json`, `preservation.json`.

Recorder: `node docs/qa/tula-ulti/record.mjs <out> <tag> <speed> [sourceId]`, đặt `TULA_MOBILE=1` để 844×390. Chạy trên `dist` thật; không mock renderer/damage. Video **không tiếng**, không dùng nó để chứng minh audio.

## Giới hạn / chưa hoàn thành

- **Chưa duyệt thẩm mỹ “wow” bằng mắt**: model hiện tại không nhận ảnh; công cụ vision thử trả quota/auth/model lỗi; local vision không đủ VRAM. Không bịa đã xem/đã nghe. Có ảnh/video thực để owner review, nhưng không tự đánh dấu đạt visual approval.
- Bốn lớp SFX và audio peak ≤33 ms **NOT_MET / giữ nguyên quyết định owner**. QA output-timestamp ≤50 ms **NOT_RUN** (đã đo source.start và peak buffer), threshold 50 ms không đổi.
- iPhone/Safari vật lý, FPS iPhone, production **NOT_RUN**. Chromium responsive không phải iPhone.
- Đây là checkpoint PR nháp có code/test/evidence, **không tuyên bố đạt trọn 5 chuẩn hay hoàn tất duyệt**.


### Bổ sung probe camera / audio thực

Chromium 844×390: sau action cameraZoom=0, cameraShake=0, cameraFlash=0; CSS transform=`none`, 0 animation còn chạy. Focus lưu mục tiêu nhưng nhân với `(1 - zoom)` bằng 0 nên không tạo lệch màn. Audio gốc có buffer thật 0,88 s trong context running; `source.start` trễ **8 ms** so marker impact, nhưng sample peak suy ra **+686,56 ms** (chưa tính output-device latency). **Không đạt peak ≤33 ms**; đây không phải phép đo output-timestamp của gate ≤50 ms, gate đó chưa chứng nhận. Không remix âm owner để che lỗi. Xem `camera-audio.json`.
