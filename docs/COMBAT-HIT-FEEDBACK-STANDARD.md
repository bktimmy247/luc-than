# Quy định chung: số sát thương và bóng chân

Owner approved: 18/10/2026. References: IMG_7503.png, IMG_7504.png supplied in the task.

## Hợp đồng bắt buộc

1. Mỗi sự kiện gây mất HP phải có feedback trên đúng người nhận, kể cả giá trị 1 và hit kết liễu. Hiện tại nguồn chân lý là damage event hoặc legacy settlement; không suy ra damage từ âm thanh hay số sprite VFX.
2. Hit nhiều nhịp hiển thị tại từng marker va chạm của timeline hiện hành. Không dồn popup hit đến recovery/cuối combo. Mỗi mục tiêu chỉ giữ tối đa 3 popup damage đang hiển thị: hit mới đẩy dòng cũ lên và bỏ dòng cũ nhất khỏi màn hình; lịch sử hit/settlement không bị cắt. Không tạo hit/HP giả để khớp số trang trí. SFX, VFX và settlement dùng clock tác giả hiện hành ở x1/x2/x3.
3. Damage thường màu vàng. Chí mạng màu đỏ đô (#bd3a56 → #9e2345 → #74152f), có ngôi sao va chạm vector trước số; ký hiệu không phụ thuộc font/emoji. Số giữ đúng giá trị settlement, hiển thị ít nhất 3 chữ số bằng zero-padding (1 → 001, 27 → 027); không tăng damage/game balance. Chữ đậm nghiêng, viền tương phản, bounce ngắn rồi nổi đều.
4. Các số của một mục tiêu xếp một cột theo thời gian, bước dòng 14 world px, chồng nhẹ viền/chân chữ; dòng sau dịch vào tâm trận 3 world px so với dòng trước (đảo chiều theo phe). Vẽ dòng sau trước, dòng cũ đè lên sau cùng. Căn lại cả cụm tại mỗi hit để không giãn hàng do thời gian bay; giữ nguyên lifetime và từng giá trị damage. Không lệch ngẫu nhiên hoặc tái sử dụng lane mỗi 6 hit. Neo theo body/head và theo mục tiêu khi di chuyển. Chữ dài phải vừa chiều ngang viewport.
5. Miss/miễn/chặn/khiên/nộ/heal là feedback riêng; không bịa HP damage bằng 1 nếu engine báo 0. Chỉ số mất nộ không được vẽ thành damage vàng.
6. Bóng chân dùng oval trung tính alpha 0.18, bán kính tỷ lệ thân, tỷ lệ dẹt 0.22. Vẽ đúng một lần trước dispatch tướng, không phụ thuộc phe/độ hiếm. Dùng chân đã đăng ký, theo pose di chuyển của Hồng Thương/Tịch Dao, không còn bóng khi Tịch Dao ẩn hoặc fall đã kết thúc. Không chỉnh alpha gốc của asset để làm bóng.

7. HUD “Tổng sát thương” tính riêng từng lượt ra đòn của từng tướng, cộng mọi hit và mục tiêu từ delta ledger damage của tướng đó; hiện sau recovery. Không cộng cả đội/hiệp, không cộng từ 3 popup đang thấy, không cộng heal thành damage. HUD dùng chung trong iframe và full-page; reset khi đổi trận.

## Owner trong source

- `src/runtime/splus-battle-bridge.js`: damage event → số, ngay lúc impact; chỉ healing được gom. Flush tách batch trước khi phát.
- `src/runtime/{tieu-phong,tich-dao,hong-thuong}.js`: giữ nguyên marker/resolver; bỏ vòng requeue-then-clear đã làm mất damage.
- `src/runtime/battle-hit-feedback.js`: neo body, hàng số, follow target, bóng chân chung.
- `src/runtime/damage-floater-renderer.js`: font, màu, dấu chí mạng vector và clamp chiều ngang.
- `scripts/battle-hit-feedback-v1.mjs`: nối owner cuối vào build, sau owner-refresh và mọi renderer tướng. Không chỉ sửa `dist`.

## Gate cho tướng mới / thay đổi combat

- Test damage 1, crit/non-crit, miss, shield, lethal, nhiều hit cùng mục tiêu, AoE và hủy/đổi trận.
- Đối chiếu events với popup theo target/amount/critical; test marker của các cast deferred, không chỉ kiểm chuỗi tên trong source.
- Kiểm hình/nhịp trong full game ở desktop/mobile, hai phe, x1/x2/x3; kiểm số không bị VFX che, bị crop; chỉ chồng nhẹ có chủ đích, không che mất chữ số.
- Kiểm bóng khi idle/run/attack/fall, airborne và phase ẩn; không vẽ hai bóng.
- Ghi riêng source/unit, full build, browser, physical iPhone/Safari và deploy. Không gọi source pass là đã live.

## Số chí mạng: đập vào rồi đứng yên (26/12/2026)

Chủ dự án gửi video một game khác và chê số chí mạng của mình "chưa được như họ". Mục này thay các mô tả chí mạng cũ ở mục 3 và 4 phía trên; damage, mục tiêu và cân bằng không đổi.

- **Khung đầu là khung to nhất.** Chí mạng hiện ra ở 2,3 lần cỡ nghỉ (mỗi nấc chuỗi thêm 0,08), rồi co đều (đường thẳng, không giảm tốc) về cỡ nghỉ trong 180 ms. Video mẫu co trong khoảng 100 ms; chủ dự án xem hai bản cạnh nhau và chọn bản chậm hơn này (27/12/2026). Số đang to không vượt mép trên màn hình. Không phình từ nhỏ, không nảy lại, không lắc ngang, không chạy chữ số cuối. Máy yếu vẫn luôn vẽ khung to nhất.
- **Rồi đứng yên và mờ đi tại chỗ.** Cả cột số của mục tiêu đang có chí mạng không bay lên. Dòng đang nghỉ không phồng khi dòng mới tới: chênh lệch to và nhỏ chính là lực.
- **Cỡ nghỉ bằng số đánh thường (18 px).** Trước đó chỉ khoảng 14 px, nhỏ hơn cả đòn thường. Mọi dòng trong chuỗi nghỉ cùng cỡ. Ý "to quá" của chủ dự án ngày 17/12 vẫn giữ: cỡ nghỉ còn 0,58 bản đầu tiên (31 px).
- **Viền dày gần đen**, chữ từ hồng xuống đỏ, vừa đập vào thì sáng hơn. Không chớp trắng, kể cả trên chữ. **Giữ nhãn BẠO KÍCH** (chủ dự án yêu cầu 26/12/2026, không được tự bỏ): nằm dưới dòng chí mạng mới nhất, font Paytone One, to rồi co cùng số, có ngôi sao vector đứng trước.
- **Chồng số hơi lệch ngang** (tối đa 7 px, cố định theo dòng); dòng mới đè 1/3 dòng trước, các dòng cách nhau 90 ms để không dính vào nhau khi co chậm.
- Giữ nguyên các ý đã chốt 17/12: kéo ngang 1,4 lần, mỗi dòng 4 chữ số khi đủ lớn, nổ ngay trên đầu, không thêm số 0.
- **Một chí mạng nảy đúng 3 dòng** (chủ dự án 27/12/2026: "chí mạng thì nảy 3 dòng như mẫu đi"; trước đó đòn lớn nảy 4 đến 5 dòng), cộng lại đúng bằng damage thật; chí mạng dưới 30 vẫn 1 dòng. Trên một mục tiêu không bao giờ quá 3 dòng damage, kể cả khi nhiều chí mạng nối nhau.
- Giảm chuyển động: không đập to, không chạy chữ số, cột số không trượt.
- Điện thoại dọc, khi hai cột địch cùng ăn chí mạng: số hàng trước phình về phía giữa sân thay vì chui dưới số hàng sau.
