# Bài tập 2: nâng một ulti cũ, dừng ở ảnh tĩnh

Làm **sau khi vòng 2 của bài tập đầu được duyệt**. Đọc trước [upgrade-ulti.md](upgrade-ulti.md).

Khi chủ game giao bài này thì nó thay cho "Bài 2" ghi trong nhận xét ở PR 711 (tàn dư trăng vỡ), vì phần dư âm đã nằm trong bài.

Mục đích: tự nâng được một ulti cũ mà người chơi vẫn nhận ra nó.

Giới hạn:
- **Chủ game chọn tướng.** Lệnh mẫu dưới đây dùng Bích Diệp Thuyền Phu vì đó là tướng đang được đề xuất. Lời nhắn của chủ game ghi tên khác thì đổi `slug` và mã. Chưa có tên thì chỉ làm Phần A, không gắn gì vào game.
- Dừng ở **ảnh tĩnh chờ duyệt**. Không quay video, không gộp, không đổi sát thương, không sửa tướng khác.
- Không đưa thư mục ảnh chụp vào commit. Ảnh nộp ghép thành một, hai tấm dưới 1 MB.

## Chuẩn bị
```bash
git fetch origin main
git switch -c nhap/bai-tap-2 origin/main
npm run build
git fetch --depth 1 origin claude/day-tom-vfx-tuong:refs/remotes/origin/day-tom
mkdir ../bt2
git archive -o ../bt2/cong-cu.tar origin/day-tom docs/agent-skill-kit/an-ba-dao-game/scripts/vfx
tar -xf ../bt2/cong-cu.tar -C ../bt2 --strip-components=3
cd ../bt2
python scripts/vfx/but_ve.py thu-co.png
```
Mở `thu-co.png`: thấy bốn nét cong, ngọn lửa, khói, hạt là bộ cọ chạy. Lần đầu chờ khoảng 20 giây. Đặt `CHROME_PATH` như bài 1. Các lệnh sau chạy trong `../bt2`; `../luc-than` là repo của bạn.

## Phần A. Mổ ulti cũ
```bash
node scripts/vfx/chup-moc.mjs ../luc-than truoc bich_diep_thuyen_phu doc ta 300,900,1300,1610,1900,2500,3200
```
Chụp ulti cũ **trước** khi gắn bất cứ gì. Bản dựng đã gắn hình mới thì ảnh "cũ" cũng ra hình mới; lỡ rồi thì `npm run build` lại từ main sạch.

Nộp: bảng ở mục 1 của bài học, và **một câu** nói vật chính của bản nâng là gì, đi thế nào, để lại gì.

Với Bích Diệp, câu trả lời phải chạm tới: sóng xanh, con thuyền lao theo sóng, lá xanh vỡ ra. Bản cũ sóng nằm ngang khoảng nửa giây rồi mất, địch đứng yên, sân trống.

## Phần B. Chạy thử đường ống bằng hình mẫu
Mượn cơn lốc mẫu để chắc máy chạy trọn vòng, **chưa tính là bài làm**.

```bash
python scripts/vfx/loc_mau.py ra
```
Lưu `khai.json`:

```json
{
  "npz": "ra/loc.npz",
  "clips": {
    "chinhsau":   {"lop": "sau", "goc": [293.75, 1012.5], "ms": 50, "vai": "vật chính, lớp sau, một vòng khép kín"},
    "chinhtruoc": {"lop": "tr",  "goc": [293.75, 1012.5], "ms": 50, "vai": "vật chính, lớp trước, một vòng khép kín"},
    "chinhtan":   {"lop": "bg",  "goc": [475, 1193.75],   "ms": 56, "vai": "vật chính bung ra rồi tan"},
    "manh":       {"lop": "lv",  "goc": [320, 120],       "ms": 50, "vai": "mảnh dư âm"}
  },
  "bang": {"chinh": ["chinhsau", "chinhtruoc", "chinhtan"]}
}
```
Rồi chạy vòng này. Mỗi lần sửa hình hay sửa cảnh đều lặp lại đúng vòng này:

```bash
python scripts/vfx/dong_trang.py ../luc-than bich-diep-thuyen-phu khai.json
node scripts/vfx/gan.mjs ../luc-than bich-diep-thuyen-phu scripts/vfx/mau-painter.js bang-mau.json
cd ../luc-than
node scripts/hero/resync-authored-runtime.mjs
cd ../bt2
node scripts/vfx/nap.mjs ../luc-than bich-diep-thuyen-phu
node scripts/vfx/chup-moc.mjs ../luc-than sau bich_diep_thuyen_phu doc ta 300,900,1300,1610,1900,2500,3200
python scripts/vfx/ghep_nhip.py so-sanh.jpg "Ulti cũ=truoc:300,900,1300,1610,1900,2500,3200" "Bản nâng=sau:300,900,1300,1610,1900,2500,3200"
```
**Đạt khi:** sân tối lại, lốc sinh từ tướng ở 900, cuốn địch lên ở 1610, bung ở 1900, lông còn bay ở 2500, sân về bình thường ở 3200.

## Phần C. Vẽ vật của tướng mình
1. Chép `khung_vat.py` thành `vat_cua_toi.py` **cùng thư mục**, chép `mau-painter.js` thành `canh_cua_toi.js`. Chạy `python scripts/vfx/vat_cua_toi.py vat`, mở `vat/thu.jpg`.
2. Đổi `khai.json`: `npz` là `vat/vat.npz`; bốn `lop` là `sau`, `tr`, `tan`, `manh`; `goc` của ba clip đầu là `[293.75, 847.5]`, của `manh` là `[100, 60]`. Trong `canh_cua_toi.js` đổi `CAO_TAN` thành `1105`. Ở lệnh `gan.mjs` thay `mau-painter.js` bằng `canh_cua_toi.js`.
3. Nhìn `thu.jpg` cạnh cơn lốc mẫu. Khuôn trống thiếu ba thứ, bạn phải tự thêm:
   - **khối**: lốc có một thân liền phía sau các nét (hàm `than`), khuôn chỉ có nét rời;
   - **vật nhận ra được**: lốc có lông vũ; tướng của bạn có gì? Với Bích Diệp là mũi thuyền, bọt sóng, lá;
   - **màu đối**: lốc đỏ có vòng lá xanh ở chân.
4. Sửa cảnh: đường đi của vật phải theo ulti cũ, đừng để nguyên đường của mẫu. Ulti cũ không xoay thì bản nâng cũng **không xoay**: bỏ hàm `quay`, vẽ khung chạy một lượt (xem bảng lỗi ở mục 5 của bài học). Vòng lá ở chân là của cơn lốc, đừng bê sang tướng khác. Đổi `TOI` và màu trong `floor` theo hệ của tướng.
5. Tướng có hồi máu hoặc buff trong ulti thì đội nhà phải hiện lại **ngay ở cú chạm**, để thấy ai được hồi. Bích Diệp có hồi máu, nên lưu `chieu.json` như dưới và thêm nó vào cuối lệnh `gan.mjs`:

   ```json
   {"acting": {"front": {"from": 960, "to": 3300, "hud": [1530, 2960],
     "clear": {"from": 160, "to": 1560, "ms": 280, "rx": 9, "ry": 9}}}}
   ```
6. Sửa ít nhất **ba vòng**, mỗi vòng một điều, chụp lại và ghi lý do.

## Phần D. Kiểm
```bash
cd ../luc-than
node scripts/hero/resync-authored-runtime.mjs --check
node scripts/build/hero-doctor.mjs
node scripts/qa-atk-ba-tuong.mjs sau bich_diep_thuyen_phu:player:1:ultimate
node --test tests/bich-diep-thuyen-phu.test.mjs
node --test tests/vfx-clock.test.mjs tests/ref17-flourish.test.mjs tests/ult-painted-scene.test.mjs tests/ult-rhythm.test.mjs tests/ult-scene.test.mjs
```
- Sau khi đẩy PR, mở mục Checks, đọc **tên** từng test trượt rồi so với bảng dưới. `vfx-clock` phải qua hết.
- Máu hai mục tiêu cuối `meta.json` phải là `87185,86737`, đúng bằng ulti cũ. Bản cũ trừ hai lần cách nhau, bản nâng trừ cùng lúc: tổng không đổi là được.
- Chụp thêm `ngang ta` và `doc dich`.
- Sáu test sau **sẽ trượt và đó là đúng**, vì chúng giữ danh sách tướng đang dùng kiểu ulti nào. Ghi vào bài nộp, đừng sửa test khi chủ game chưa duyệt ảnh:

| Tệp | Số test | Vì sao |
| --- | --- | --- |
| `ref17-flourish.test.mjs` | 3 | tướng rời danh sách lớp phụ cũ |
| `ult-painted-scene.test.mjs` | 1 | thêm tên cảnh vẽ |
| `ult-rhythm.test.mjs` | 1 | bớt một tướng dùng `area.stage` |
| `ult-scene.test.mjs` | 1 | thêm một tướng dùng `scene` |

Trượt test nào khác là lỗi thật. Riêng ngân sách ảnh: thêm tạm `slug` vào danh sách `HEROES` của `ult-scene.test.mjs`, chạy tệp đó phải qua hết, rồi trả lại như cũ.

## Đạt khi
- [ ] Người xem gọi đúng tên ulti cũ.
- [ ] Đặt cạnh ulti cũ ở cùng mốc, bản nâng không nhỏ hơn, không tối hơn ở cú chạm và không mất hàng địch nào.
- [ ] Danh sách kiểm ở mục 7 của bài học qua hết.
- [ ] Vật chính là hình tự vẽ, không phải lốc mẫu hay khuôn trống đổi màu.
- [ ] Địch bị cuốn hoặc bị hất rõ ràng, lệch nhịp từng người.
- [ ] 0,6–1 giây sau cú cuối vẫn còn dư âm.
- [ ] Không video, không đổi sát thương.

## Nộp
PR nháp ghi rõ "bài tập, không gộp", gồm: bảng Phần A, một tấm trước/sau màn dọc 7 mốc, một tấm màn ngang và phe địch, ba vòng sửa, sáu test trượt có lý do, điều chưa kiểm được (iPhone thật, tiếng). Rồi **dừng, chờ chủ game duyệt ảnh**. Có lời duyệt mới sửa test, chia nhịp sát thương hay quay video.
