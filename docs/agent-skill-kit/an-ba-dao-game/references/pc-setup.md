# Máy PC cần gì, và tài liệu nào đang cũ

## Cần có
| Thứ | Dùng để | Thiếu thì |
| --- | --- | --- |
| Node 22 trở lên, git | dựng game, test | không làm được gì |
| `npm install` trong repo (có `sharp`) | dựng, hero-doctor, nhập gói tướng | hỏi chủ game trước khi cài trên máy |
| Khoảng 5 GB trống | bản tải nông 1,5 GB, bản dựng 1,4 GB | dọn chỗ trước |
| Chrome và `CHROME_PATH` | chụp trong trận | chỉ đọc và chạy test được |
| Python 3 với `numpy`, `pillow` | vẽ và đóng trang hiệu ứng | không làm được hình mới |
| thêm `scipy`, `opencv-python-headless` | tách nền | không đóng gói được tướng |
| thêm `opencv-python-headless`, `numba` | bộ cọ trong `scripts/vfx/` | không vẽ được nét lớn; hỏi chủ game trước khi cài |
| `ffmpeg` | clip, tiếng | không tách khung, không trộn tiếng |
| `gh` hoặc quyền đẩy GitHub | mở PR nháp | giao tệp cho chủ game |

PowerShell: `$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"` rồi chạy lệnh trong cùng cửa sổ.

## Việc phụ thuộc tài khoản hoặc công cụ có thể không có
- **Tạo ảnh và clip:** cần tài khoản tạo ảnh/clip của chủ game và tín dụng. Không có thì dừng ở câu lệnh viết sẵn và nhờ chủ game tạo.
- **Giọng:** cần tài khoản đọc giọng. Không có thì giao câu thoại, chờ tệp.
- **Trình đóng gói Kiếm Thế và Blender:** nằm ngoài repo, script tìm ở `KIEMTHE_PACKAGER_DIR` hoặc thư mục skills của OpenClaw. Tự kiểm xem máy có không. Không có thì dùng bộ Python ở nhánh `ban-giao`.
- **iPhone thật:** chỉ chủ game có. Không báo thay.
- **Nghe tiếng:** không nghe được thì ghi "chưa nghe".

Báo rõ thiếu gì ngay từ đầu, đừng làm nửa chừng rồi thay bằng hình tạm.

## Tải và đọc
```bash
git clone --depth 1 https://github.com/bktimmy247/luc-than.git
cd luc-than
git fetch --depth 1 origin ban-giao:refs/remotes/origin/ban-giao
git show origin/ban-giao:huong-dan/DUNG-TUONG.md
git show origin/ban-giao:huong-dan/TIEU-CHUAN-ULTI.md
```
Nhánh `ban-giao` chỉ để đọc, **không bao giờ gộp**. Cần chạy công cụ trong đó thì mở thư mục riêng: `git worktree add --detach ../ban-giao origin/ban-giao`. Hai chỗ cũ trong nhánh: bảng ai đang làm tướng nào, và mẫu hình Tiểu Linh (nay so với tướng mới trong game). Bộ cọ `net3.py` trong đó thiếu một tệp nên không chạy; dùng `scripts/vfx/but_ve.py` của bộ kỹ năng này.

## Tài liệu trên main lệch với code (soát 27/12/2026)
| Tài liệu | Chỗ lệch | Làm theo |
| --- | --- | --- |
| `HERO-INTEGRATION-STANDARD.md` | lệnh "một lần xong" `scripts/integrate-hero.mjs` gọi các script đã bị xóa ở PR 486 | [new-hero.md](new-hero.md), hoặc lấy lại script như dưới |
| cùng tài liệu | nói đăng ký ở 3 file, và có 89–90 test trượt sẵn | thực tế khoảng 40 file; main nay gần như xanh hết |
| `ULTI-VFX-GUIDE.md` | cho "mục tiêu lóe trắng 120–180 ms" | bỏ, dùng màu hệ. `impact.flash` là 0 |
| `AGENTS.md` | ulti một địch "trần 600%" | không còn trần, `VFX-HUONG-DAN-CHI-TIET.md` mục 9 đã đúng |
| `hero-voice-lines.md` | nhắc `scripts/hero/clean-voice.py` đã xóa | cắt lặng và chỉnh âm lượng bằng ffmpeg |
| mọi tài liệu | chưa nói về `ultimate.acting` và `basic.act` | [ulti-vfx.md](ulti-vfx.md) và chú thích trong `src/runtime/` |

Script đã xóa vẫn còn trong lịch sử. Ví dụ lấy lại một tệp để đọc hoặc chạy ở thư mục tạm, đừng đưa lại vào repo:

```bash
git fetch --depth 1 origin bef97c4082dcf2316e375b6169b2a51a92a1d871
git show bef97c4082dcf2316e375b6169b2a51a92a1d871:scripts/qa-idle-frames.mjs > ../qa-idle-frames.mjs
```
Các tệp cùng cảnh: `scripts/hero/find-idle-loop.py`, `pack-idle-fixed-loop.py`, `portrait-landmark-check.mjs`, `clean-voice.py`, `scripts/qa-authored-battle.mjs`, `qa-detail-probe.mjs`, `qa-idle-source-parity.mjs`.

## Đã thử tới đâu
Bộ tài liệu này được soát trên Linux với main `4102c19`.

- **Đã chạy:** tải mới, dựng game (khoảng 3 phút), resync, hero-doctor, chụp ảnh tĩnh, cả bộ test, bài tập đầu tiên, tạo bộ kịch bản tướng, chụp giả iPhone, giả lập cân bằng.
- **Có một chỗ thay thế:** máy thử không cài `sharp`, dùng bản giả bằng Python. CI của PR thì chạy `sharp` thật và qua hết.
- **Ngày 28/12/2026, main `b8c78bd`:** chạy đủ bài tập 2 và mọi công cụ trong `scripts/vfx/`.
- **Chưa chạy:** mọi lệnh trên Windows và PowerShell, trình đóng gói Kiếm Thế, Blender, tạo ảnh/clip/giọng, iPhone thật.
