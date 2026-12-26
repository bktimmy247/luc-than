# Chụp khung hình từ clip Flow ra tệp
Cần Chrome của chủ dự án đã kết nối và đang vào đúng tài khoản Flow có dự án này (hỏi anh ấy, đừng tự chọn tài khoản). Dùng thẻ RIÊNG của phiên mình. Chỉ xem và chụp: không tạo clip, không tải file, không mua gì.
1. Mở trang clip: https://flow.google.com/project/e48c0ab6-0a06-4f0d-aeff-cef33cb760cf/edit/<ID trong khung-hinh/<tướng>/CLIP.md>.
2. Lần đầu trong thẻ: chạy nội dung khung.js, rồi cất vào sessionStorage khóa __kh. Các clip sau: chờ 5 giây, (0,eval)(sessionStorage.getItem('__kh'));String(await __w()), rồi đưa chuột ra [1560,750].
3. Dáng người: await __k(k, khung đầu, bước, x0, y0, cao, cột) rồi zoom [0,0,1176,686]. Tách: python3 tach3.py <ra> <mốc mili giây> 1=idle 2=run ...
4. Hiệu ứng: await __f(k, khung) rồi zoom [0,0,1045,588], ra đúng 1280x720. k tối đa 3. Tách: bash loc.sh <mốc mili giây> <ra> ten1,ten2
5. Mỗi lượt gộp tối đa 6 tờ dáng hoặc 7 đến 8 khung hiệu ứng: quá 16 MB là mất cả lượt.
6. Mỗi phiên chỉ ghi ra tệp được khoảng 190 đến 250 MB cộng dồn rồi im lặng ngừng ghi (dòng "Image source" không còn hiện). Một tướng tốn khoảng 70 MB. Xóa ảnh cũ không giúp ghi lại; phiên mới thì ghi lại được.
7. Xong mỗi clip: đếm khung, chạy kiem.py <thư mục khung-hinh> <ảnh ra> để tìm khung nhảy.
Cửa sổ Chrome lúc đo: 1920x929, tỉ lệ 1. Cỡ khác thì vùng zoom phải tính lại.
