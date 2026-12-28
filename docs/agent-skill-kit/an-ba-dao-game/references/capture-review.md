# Dựng, chụp và soi trong trận thật

Mặc định là **ảnh tĩnh**. Chỉ quay video khi chủ game bảo.

## Dựng và chụp
```bash
npm run build
node scripts/qa-atk-ba-tuong.mjs truoc tan_nguyet:player:1:ultimate
```
- Đặt `CHROME_PATH` tới Chrome trên máy trước khi chụp.
- Cú pháp: `<mã tướng>[:phe[:tốc độ[:ultimate]]]`, nhiều tướng cách nhau dấu phẩy. Mã là `id` trong `hero.json` (`tan_nguyet`), không phải tên thư mục (`tan-nguyet`).
- Phe `player` hoặc `enemy`. Bỏ `ultimate` là chụp đòn thường.
- Ảnh ở `evidence/atk3/<nhãn>/<tên>/fNNNN.jpg`, mỗi số là một khung 1/60 giây. `meta.json` có lịch trừ máu, lịch tiếng và lỗi trang.
- Script dùng đồng hồ giả nên không rớt khung. Vào chiêu có thể lệch vài khung giữa hai lần chạy, vì vậy so **khoảng cách** giữa các lần trừ máu, không so số tuyệt đối.
- Khung chụp là màn ngang 960×540. Cần điện thoại dọc, giả iPhone, đúng mốc ms thì dùng [../scripts/vfx/chup-moc.mjs](../scripts/vfx/chup-moc.mjs).
- So trước và sau: canh hai bộ ảnh theo lần tụt máu cuối trong `meta.json`, đừng canh theo số khung.
- Đừng chụp cùng lúc với chạy test. Máy nghẽn thì ảnh thiếu hình, dễ tưởng là lỗi.
- Không đưa thư mục `evidence/atk3/` vào commit. Nộp một, hai tấm ghép nhỏ.

## Soi bằng mắt
Ghép 6–8 ảnh theo mốc `hits` thành một tấm, xem ở cỡ điện thoại rồi trả lời:
1. Bốn nhịp có bốn hình khác nhau không?
2. Bỏ hết hiệu ứng ra, thân tướng có đang dùng lực không?
3. Nét chém có đi từ vũ khí tới đúng địch không?
4. Địch có đổi dáng không, có bị che kín không?
5. Số máu, thanh máu, mặt tướng có đọc được không?
6. Có mép cắt vuông, viền xanh, điểm trắng, bóng ma không?
7. Sau cú cuối, sân có còn dư âm không hay trống ngay?
8. Đặt cạnh ulti đã duyệt cùng cỡ, có yếu hơn không? Yếu hơn thì làm lại.

Test xanh không có nghĩa là đẹp, cũng không có nghĩa là **thấy được**. Lớp mới quá nhỏ hoặc nằm khuất vẫn qua hết test.

## Kiểm bằng máy
| Lệnh | Bắt lỗi gì |
| --- | --- |
| `node scripts/hero/resync-authored-runtime.mjs --check` | `battle.html` còn dữ liệu cũ |
| `node scripts/build/hero-doctor.mjs` | thiếu khung, trang ảnh quá cỡ, tiếng không có |
| `node --test tests/<slug>.test.mjs tests/ult-scene.test.mjs` | sai luật chiêu, màu trắng, quá ngân sách ảnh |
| `npm test` | toàn bộ (dựng lại game trước, mất nhiều phút) |

Mốc ngày 27/12/2026 trên main `4102c19`: 3.613 test. CI với `sharp` thật qua hết. Máy không có `sharp` thì vài test đo ảnh trượt, cài đủ rồi hãy kết luận. Test trượt trên main sạch thì ghi lại tên, không sửa chung vào việc của mình.

## Trên iPhone
- Chrome máy tính không cho thấy lỗi mờ và lỗi thiếu bộ nhớ của iPhone. Giả iPhone chỉ bắt được một phần.
- Báo "đã thử iPhone" chỉ khi cầm máy thật. Còn lại ghi "chưa thử iPhone thật".
