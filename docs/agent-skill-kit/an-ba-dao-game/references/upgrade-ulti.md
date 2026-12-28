# Nâng một ulti cũ mà vẫn là nó

Đọc sau [ulti-vfx.md](ulti-vfx.md) và [owner-rules.md](owner-rules.md). Bài này dành cho việc "làm ulti cũ đẹp hơn", khác với làm ulti mới.

**Luật gốc:** nâng cấp là giữ ý của ulti cũ và làm nó to, rõ, có nhịp hơn. Đổi sang ý khác, dù đẹp, là làm sai việc. Muốn đổi ý thì hỏi chủ game trước.

## 1. Mổ ulti cũ trước khi vẽ
Chụp ulti cũ ở 7–8 mốc, xem từng khung, điền bảng này. Chưa điền xong thì chưa mở bộ cọ.

| Câu hỏi | Giữ hay đổi |
| --- | --- |
| Vật chính là gì, hình gì? | **giữ** |
| Hai màu chính, màu đối nằm ở đâu? | **giữ** |
| Nó sinh ra từ đâu, đi đường nào? | **giữ** |
| Nó kết thế nào? | **giữ ý**, làm mạnh hơn |
| Mấy cú chạm, tổng sát thương bao nhiêu? | tổng **không đổi** |
| Địch làm gì trong lúc đó? | thường là đứng yên: phải sửa |
| Sau cú cuối sân còn gì? | thường là trống: phải thêm |
| Chỗ nào mờ, đục, che chữ, gần trắng? | sửa |

Phép thử: đưa ảnh bản nâng cho người từng chơi, không nói tên. Họ phải gọi đúng tên chiêu cũ.

## 2. Bảy việc làm nó đẹp hẳn
| Việc | Làm bằng gì trong game |
| --- | --- |
| Cả sân tối về **một màu** trong 0,2–0,5 giây, chiêu là nguồn sáng duy nhất | `acting.grades` (màu rất tối, `alpha` .86–.90) và một `A.dot` lớn ở lớp `floor` |
| Đồng đội tạm khuất để không tranh chỗ | `acting.front.clear` với bán kính rất rộng: `{"from":160,"to":2500,"ms":280,"rx":9,"ry":9}` |
| **Một** vật khổng lồ, gần hết chiều cao màn dọc | khung vẽ toàn màn, để trong `bytes` và `palettes` |
| Vật có khối: lớp sau tối, lớp trước sáng, **địch bay ở giữa** | hai clip cùng pha, vẽ ở `mid` và `over`, địch vẽ bằng `A.unit` ở giữa |
| Thắt lại 100–150 ms rồi mới bung | co `sx` xuống .5–.65 ngay trước `hits` |
| Trúng lệch nhau từng người | cộng 16–45 ms theo `s.row`, `s.col` hoặc `s.n` |
| Còn chuyện sau cú cuối | mảnh rơi, cháy hoặc chìm dần, tắt lần lượt; có thể thêm một nhịp nổ nhỏ dưới chân từng địch |

Hai điều hay bị quên:
- Chỗ người ta hay đặt **khung trắng** thì đặt một nhịp **tối** 60–90 ms. Lực như nhau, không vi phạm luật chớp trắng.
- Giữ dáng 3–5 khung, vung trong 1 khung, để vệt nằm lại khoảng 5 khung. Vung đều đều thì không có lực.

## 3. Ví dụ chính: cơn lốc
Ulti cũ của Thiết Phiến Kê Nữ là lốc lông vũ lửa. Bản nâng giữ nguyên lốc.

![Tám nhịp của bản nâng](anh/loc-tam-nhip.jpg)

| Ulti cũ | Bản nâng |
| --- | --- |
| phễu lông đỏ cam, dải lửa vàng | vẽ lại nét sắc, cao gần hết màn |
| vòng lá xanh nhạt ở chân | giữ, làm màu đối |
| hai lốc cắt chéo sân địch | giữ làm phần mở, sinh từ cú xoay của tướng, rồi nhập làm một |
| phủ cam cả sân | thành nâu đỏ rất tối, đồng đội khuất |
| địch đứng yên | bị cuốn bay vòng quanh lốc, mỗi người một độ cao |
| nổ tâm trắng | lốc thắt lại rồi bung ngang, lõi cam |
| lông rơi rồi hết | lông cháy dở, lốc con dưới chân từng địch nổ lần cuối |

Nhịp ở tốc độ x1, tổng vẫn 200% chia bốn phần bằng nhau:

| Mốc (giây) | Việc xảy ra |
| --- | --- |
| 0,25–1,0 | tướng xoay, lốc nhỏ quanh người, sân tối dần |
| 1,0–1,7 | hai lốc cắt chéo, cú 1 ở 1,50 |
| 1,65–2,7 | nhập thành lốc lớn, địch bay vòng, cú 2 ở 2,25, vài lông to lướt sát ống kính |
| 2,7–2,85 | lốc thắt lại: lấy đà |
| 2,86 | bung khắp sân, cú 3, rung mạnh nhất |
| 3,1–3,6 | lông rơi, lốc con hiện dưới chân từng địch |
| 3,58–4,4 | lốc con nổ lần lượt, cú 4, lông cháy tàn |

Đọc và chạy lại bản này. **Chỉ để đọc**: nhánh chưa được chủ game duyệt vào game, không gộp, không đẩy gì lên đó.

```bash
git fetch --depth 1 origin claude/thiet-phien-loc-lua:refs/remotes/origin/mau-loc
git show origin/mau-loc:src/runtime/ult-painters.js > ../mau-loc-painters.js     # tìm locLua
git worktree add --detach ../mau-loc origin/mau-loc
```
Muốn xem nó chạy thì vào `../mau-loc`, `npm run build`, rồi chụp bằng `chup-moc.mjs` với mã `thiet_phien_ke_nu`, mốc `900,1250,1560,2050,2500,3050,3400,3700`. Xong thì `git worktree remove ../mau-loc`.

Cách dựng:
1. `loc_mau.py` vẽ **một vòng quay khép kín 12 khung**, tách lớp sau và lớp trước. Lốc nhỏ, lốc lớn, lốc con đều là hình đó ở cỡ khác, nên rẻ bộ nhớ (cả chiêu khoảng 16 MB lúc chạy).
2. Khung bung vẽ riêng trên trang rộng hơn màn hình, hai mép tan dần.
3. Cảnh `locLua` trong `ult-painters.js` lo đường đi, địch bay, hạt và dư âm.

## 4. Mẫu thứ hai: cận chiến, người khổng lồ ánh sáng
![Ulti cũ và bản thử cận chiến](anh/can-chien-truoc-sau.jpg)

Cùng tướng đó từng có một bản thử khác: bóng tướng khổng lồ bằng ánh sáng múa phía sau, hai cú quét, rồi một chiếc quạt che nửa sân. Kỹ thuật dùng được, nhưng **bản này bị loại**, vì ulti cũ là lốc còn nó là cận chiến.

Chọn mẫu theo ulti cũ, không theo sở thích:

| Ulti cũ là | Dùng |
| --- | --- |
| lốc, sóng, mưa, rừng, bầy, vùng lửa | mẫu cơn lốc: một vật khép kín, địch bị cuốn trong đó |
| chém, đấm, quạt, vũ khí quét, phân thân, triệu hồi | mẫu cận chiến |

Nếu làm mẫu cận chiến:
- Bóng khổng lồ lấy từ **chính khung ulti của tướng**: `manh.py nguoi …`. Chỉ viền và nét sáng, lòng tối nhìn xuyên được, chân tan vào sương.
- Cú vung chỉ 1–2 khung. Khung trước nằm lại 150 ms rồi mờ, mắt tự nối thành một đường dài.
- Vòng gió dưới sàn là **một** tranh nhìn từ trên (`vong`), lúc chạy ép dẹt .34 rồi xoay. Không vẽ nhiều khung.
- Hai màu đối nhau: quét một màu, cú kết màu kia.
- Code: nhánh `claude/vfx-nghich-menh-thu`, cảnh `phapVu`, cũng chỉ để đọc.

## 5. Lỗi đã mắc, đừng lặp
| Thấy trong ảnh | Vì sao | Sửa |
| --- | --- | --- |
| chùm nổ như **ngôi sao phẳng** (còn thấy ở ảnh cận chiến trên) | gai to, đều nhau, cùng màu | gai mảnh, dài ngắn lệch hẳn, xen gai mực đen, rỗng ruột dần: `gai` |
| bóng người như **tượng hổ phách** | tô đặc lòng | lòng tối nhìn xuyên, chỉ viền và nét rực |
| lốc **giật từng nấc** | 12 khung thay nhau cái rụp | khung này tan sang khung kế; khung chẵn và lẻ giữ hai `slot` riêng (hàm `quay` trong `mau-painter.js`) |
| hình **nhảy một cái** ngay lúc trúng | vật bắt đầu đổi hướng đúng khung có số máu | dời lúc đổi hướng ra sau cú chạm 30–50 ms |
| mép nổ **cắt thẳng đứng** | trang chỉ rộng bằng màn | vẽ trang rộng hơn, mép tan dần |
| iPhone **mất hình** đúng lúc nổ | máy bỏ hình lâu không vẽ | gọi `A.sheet(tên)` ở mọi khung từ đầu chiêu |
| màn ngang hiệu ứng **không ra từ tướng** | tướng đứng xa hơn trong tranh dọc | cộng `off(A)` vào mọi điểm sinh ra từ tướng |
| ulti sóng, thuyền, kiếm… nhìn vẫn ra **cái lốc** | để nguyên hàm `quay` và khung 12 hình khép kín của mẫu, chỉ thay hình bên trong | chỉ vật thật sự xoay mới dùng `quay`. Vật lao tới thì vẽ 8–12 khung chạy **một lượt** theo thời gian, như clip `chinhtan`: `A.spr(tên,(t-mốc)/60,x,y,cỡ)`, và cho `x` đi từ tướng sang địch |
| hiệu ứng chỉ chạm **một hàng địch** mà cả sáu người mất máu | một vật đặt giữa sân | mỗi hàng có phần của nó, hoặc vật đủ cao để trùm cả ba hàng; ở màn ngang phải phóng to theo sân |
| địch thành **khối tối** suốt hơn nửa giây | lớp ám sau cú chạm để đậm tới 1 | sau cú chạm tối đa .5 và nhả hết trong 400 ms |
| nhịp trong ảnh lệch nhịp trong dữ liệu | game còn co giãn thời gian | `tempo.ultimate` là 1 và `"ultimate": "original"` trong `vfx-timing.json` |

## 6. Công cụ
Ở [../scripts/vfx/](../scripts/vfx/). Cần Python 3 với `numpy`, `pillow`, `opencv-python-headless`, `numba`; thiếu gói nào thì hỏi chủ game trước khi cài. Chép ra ngoài repo rồi dùng, đừng sửa tại chỗ.

| Tệp | Làm gì |
| --- | --- |
| `but_ve.py` | bộ cọ: nét, ngọn lửa, khói, hạt, quầng |
| `khung_vat.py` | khuôn trống để vẽ vật chính của tướng mình |
| `loc_mau.py` | ví dụ hoàn chỉnh: cơn lốc |
| `manh.py` | gai trúng đòn, vòng gió, bóng người ánh sáng |
| `dong_trang.py` | đóng trang ảnh, ghi `provenance.json`, tạo bảng màu, báo lỗi mép và điểm trắng |
| `mau-painter.js` | khung cảnh vẽ: sân tối, vật bay tới, địch bị cuốn, bung, dư âm |
| `gan.mjs` | gắn cảnh vẽ vào ulti của một tướng, không đổi sát thương |
| `nap.mjs` | đưa thay đổi vào `dist` đã dựng, khỏi dựng lại cả game |
| `chup-moc.mjs` | ảnh tĩnh đúng mốc ms, màn dọc giả iPhone hoặc màn ngang, cả hai phe |
| `ghep_nhip.py` | ghép ảnh trước/sau thành một tấm |

## 7. Kiểm trước khi nộp
- [ ] Bảng ở mục 1 đủ, bốn dòng "giữ" còn nhận ra trong ảnh.
- [ ] Ảnh ở từng mốc `hits`, giữa các mốc, và 0,6–1 giây sau cú cuối.
- [ ] Màn dọc, màn ngang, phe ta, phe địch.
- [ ] Không gần trắng, không chạm mép (`dong_trang.py` thoát mã 0).
- [ ] Máu tụt đúng tổng như bản cũ. Đo bằng `qa-atk-ba-tuong.mjs`, trước và sau.
- [ ] Đọc được số máu và nhận ra mặt tướng ở ảnh thu còn bề ngang 390.
- [ ] Chụp hai ảnh cách nhau 25 ms giữa lúc vật đang quay: phải khác nhau. Giống hệt là còn giật.
- [ ] Đặt cạnh ulti cũ cùng cỡ. Có chỗ nào cũ đẹp hơn thì ghi ra, đừng giấu.
- [ ] Không quay video khi chủ game chưa bảo.
