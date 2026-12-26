# Dựng một tướng từ khung hình tới PR

Đường này đã chạy thật với Kỳ Nương, Huyền Cầm và Tuyết Vô Ngân. `docs/HERO-INTEGRATION-STANDARD.md` trên `main` vẫn là chuẩn của repo; quy trình một lệnh ở đó cần tệp video gốc. Tướng ở đây chỉ có khung hình chụp từ Flow nên dùng bộ kịch bản riêng để ra cùng một loại gói 6 động tác, rồi nhập bằng `scripts/import-sixstate-pack.mjs` như thường.

**Trước hết:** hình nhân vật phải theo chất Tiểu Linh và được anh duyệt (`thiet-ke/tao-hinh/README.md`). Khi chưa duyệt thì chỉ làm luật chiêu, cân bằng, giọng và hiệu ứng.

## 1. Môi trường

- Node 22, Python 3, ffmpeg. Gói Python: `numpy scipy pillow opencv-python-headless openpyxl`.
- Chrome để chụp ảnh trong trận: bản của Playwright không tải được trong máy đám mây. Đã dùng gói npm `@sparticuz/chromium` ở một thư mục tạm, gọi `executablePath()` một lần thì có `/tmp/chromium`. Các kịch bản gọi đúng đường dẫn đó.
  ```bash
  mkdir -p /tmp/chr && cd /tmp/chr && npm init -y && npm i @sparticuz/chromium
  node -e "import('@sparticuz/chromium').then(async m=>console.log(await m.default.executablePath()))"
  ```
- Đặt `export CHROME_PATH=/tmp/chromium` trước khi chụp ảnh hay chạy kiểm tra có trình duyệt.
- Không cần cài gói của repo: `node --import <goc>/w/hook.mjs scripts/build-static.mjs` thay `sharp` bằng một bản giả gọi Python. Dựng cả game khoảng 3 phút.

## 2. Tạo bộ kịch bản cho tướng

```bash
cd /home/claude/luc-than && git fetch origin main && git switch -c feat/song-dong origin/main
python3 /home/claude/ban-giao/cong-cu/tao-bo-dung.py --slug song-dong --khoa song_dong \
  --ten "Âm Dương Song Đồng" --goc /root/sd --repo /home/claude/luc-than
```

Lệnh này lấy bộ mẫu Tuyết Vô Ngân (mới nhất), điền đường dẫn, đổi tên tướng, giải khung hình vào `/root/sd/src` và chép công cụ cân bằng vào `/root/sd/sim`. Muốn mẫu khác: `--mau huyen-cam` (hiệu ứng ở lại sân địch, tướng hỗ trợ) hoặc `--mau ky-nuong`.

**Chỉ tên và đường dẫn được đổi.** Luật chiêu, chữ, số, mốc thời gian, cách cắt khung, hiệu ứng, icon và mốc khuôn mặt vẫn là của tướng mẫu và phải viết lại. Đọc `README.md` của cả ba bộ trong `cong-cu/tuong/` trước, chúng ghi các lỗi đã gặp.

## 3. Thứ tự làm

| Bước | Tệp trong `<goc>` | Phải viết lại |
| --- | --- | --- |
| Đo khung, tìm vòng lặp | `meas.py` | tên động tác trong `src/` |
| Tách nền, đóng gói 6 động tác | `lib.py`, `build.py` | `AX`, `FT`, `S0`, `RUN`, `STATES`, `loopkey`; bỏ `hilt.py` (chỉ dành cho lỗi kiếm của tướng mẫu, thay bằng `from lib import key`) |
| Nhập gói | `node scripts/import-sixstate-pack.mjs <gói> <slug> hero_splus_<khóa>` | |
| Hiệu ứng | `vfx.py`, `t/prov.py`, `t/pal.py` | gần như toàn bộ `vfx.py` |
| Luật chiêu | `t/eng.py` | toàn bộ; mọi con số gom vào một hằng của tướng |
| Hồ sơ tướng | `t/hero.mjs`, `t/stats.json`, `t/acting.mjs` | toàn bộ chữ, số, dàn cảnh |
| Icon, ảnh đại diện, tiếng | `t/icons.py`, `t/por.py`, `t/sfx.py` | vùng cắt, tiếng mượn |
| Đăng ký vào mọi màn | `t/reg.py`, `t/reg2.py`, `t/reg3.py`, `t/sway.py` | neo sau tướng vừa thêm gần nhất, số đếm trong các kiểm tra |
| Đồng bộ | `t/sync1.sh` (sau mỗi lần đổi hero.json hoặc src/runtime), `t/quick.sh` | |
| Cân bằng | `t/can.sh <tên> <máu> <công> <thủ> <tốc> <giây>`, sau khi chạy `sim/dung.sh` | |
| Ảnh trong trận | `CHROME_PATH=/tmp/chromium IOS=1 node t/shots.mjs <ra> doc:390:844:3 us ultimate:600,1340` ; `foe` là phía địch | mốc chụp |
| Kiểm tra | `t/shard.sh`, và một `tests/<tướng>.test.mjs` riêng | |
| Câu thoại | `t/giong.sh <gốc> assets/audio/voice-<tướng>-hero.mp3` | |

## 4. Những chỗ hay hỏng

- Khung chạy đúng 18 khung thật, không trộn khung.
- Ulti: tổng sát thương đúng 200% Công nhân số địch còn sống (đơn hay lan). Hồi máu và hỗ trợ theo bộ chiêu trong `thiet-ke/`.
- Hiệu ứng ulti: khung gốc 1280x720, `acting.fine:true`, tổng giữ lại dưới 44 MiB. Chụp bằng Chrome máy tính không thấy lỗi mờ, phải giả iPhone.
- Không khung nào trắng sáng. Clip Flow hay tự thêm vệt gió trắng: nhảy khung, xóa hoặc nhuộm màu hệ. Từng chỗ ghi ở `khung-hinh/<tướng>/CLIP.md` và `KHUNG.md`.
- Tướng mới cần thêm: dòng riêng trong `TUNE` của `src/runtime/idle-sway.js`, dòng `skillIcons` trong hero-detail-tabs, đường dẫn ảnh đại diện khớp trong `index.html`, tiếng trong `src/ui/folded/mobile-render-sfx-head.html`, và vai trùng nhau ở hồ sơ tướng và bộ luật.
- Thêm tướng SSR làm đội quay đầu đổi: cập nhật `tests/golden/guardrails/structure.json`.
- Năm kiểm tra đo ảnh cần thư viện `sharp` thật, chỉ CI chạy được.
- Tiếng chiêu của các tướng mới đang mượn từ tướng có sẵn, chưa ai nghe bằng tai. Chưa thử trên iPhone thật. Nói rõ hai điều này khi báo anh.

## 5. Giọng màn tướng

Làm hai bản bằng ElevenLabs, đọc to rõ, không thì thầm, cho anh chọn. Câu thoại nằm trong bộ chiêu của tướng.
