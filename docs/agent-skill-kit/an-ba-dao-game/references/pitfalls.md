# Lỗi đã gặp thật và cách sửa

## Hình và VFX
| Lỗi | Vì sao | Sửa |
| --- | --- | --- |
| Nhìn như nhựa | vật 3D trơn, vàng đặc, viền tối, chuyển màu bóng | đổi chất: ánh sáng trong, mép loãng, khe tối. Đổi hình dáng không cứu được |
| Nhìn phẳng, rẻ | vòng tròn, dải, tia vẽ thẳng bằng code | lấy tranh hoặc khung clip làm nguồn, code chỉ xếp lớp và nhịp |
| Ulti nào cũng giống nhau | dùng chung cụm nổ và nền nứt | mỗi tướng một cái kết, đối chiếu tướng cùng hệ trước |
| Làm một loạt bản, bản nào cũng yếu | làm theo số lượng | từng tướng một, ảnh tĩnh trước, được duyệt mới sang tướng sau |
| Đánh mà địch đứng yên | quên `victim` | địch lùi, bẹp, văng theo hướng đòn |
| Hết chiêu thấy hụt | mọi lớp tắt cùng lúc | cho hạt, vệt sàn ở lại, hoặc thêm một nhịp sát thương |
| Mờ trên iPhone, nét trên máy tính | thiếu `fine: true`, hoặc phóng từ khung nhỏ | khung gốc 1280×720, `acting.fine: true`, chụp với giả iPhone |
| Nửa sau hiệu ứng hiện trễ | đòn thường chia làm hai trang ảnh, trang sau nạp chậm | đòn thường gói trong **một** trang |
| Mép vuông lộ ra | hiệu ứng chạm biên ô | tự loãng trước mép, hoặc vá bằng ảnh đối xứng |
| Vệt trắng trong clip | trình tạo clip tự thêm gió, sao | nhuộm sang màu hệ hoặc bỏ khung đó |
| Hiệu ứng nhảy khi máy chậm | tính theo giờ thật | tính theo đồng hồ của đòn, hoặc đếm khung đã vẽ |

## Dữ liệu và code
| Lỗi | Vì sao | Sửa |
| --- | --- | --- |
| Sửa `hero.json` mà game không đổi | `battle.html` chứa bản sao | chạy resync rồi `--check` |
| Tướng mất tiếng | quên bảng tiếng trong `src/ui/folded/mobile-render-sfx-head.html` | thêm cả ở đó, rồi xem lịch tiếng trong `meta.json` |
| Luật mới chạy trong test, không chạy trong trận | sửa một bản của bộ luật | sửa cả `splus-mechanics.mjs` và bản trong `src/ui/folded/` |
| Ảnh đại diện cũ hoặc trống | tên tệp đổi mã mà `index.html` còn mã cũ | tìm mã cũ bằng `git grep` |
| Trang trận trắng sau khi sửa `ult-acting.js` | chú thích `//` nằm giữa một hàm viết một dòng | dùng `/* */` hoặc để chú thích ở dòng riêng ngoài hàm |
| Trộn tay `battle.html` rồi hỏng | file sinh ra, dài một dòng | lấy bản main, chạy lại resync và bước đăng ký |
| Chụp không ra tướng | dùng `tan-nguyet` thay cho `tan_nguyet` | script chụp cần `id` |
| Script tiếng báo thiếu commit | bản tải git nông | tải thêm đúng commit đó |
| Tướng nhún hoặc trượt chân | mỗi động tác một tỷ lệ, một đường chân | đo lại, dùng chung một bộ số |

## Làm việc chung
- Vercel đỏ vì hết lượt hoặc vì commit chưa xác minh không phải lỗi code. Tách riêng khi báo, không tạo commit rỗng để chạy lại.
- Chép tay danh sách tướng dễ sót khi main vừa thêm tướng khác. Cập nhật main xong chạy lại test đếm tướng.
- Bảng trạng thái ở nhánh `ban-giao` có dòng đã cũ. Tin PR đang mở và lịch sử main hơn bảng đó.
