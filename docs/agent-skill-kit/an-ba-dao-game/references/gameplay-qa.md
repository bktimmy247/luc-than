# Gameplay, hiệu năng, giao dịch và kiểm thử

## Suy nghĩ như người chơi
Đọc hoạt động, unlock, nguồn vật phẩm trước khi đổi thưởng. Loop thỏa mãn: chọn thử thách → kiếm đồ hữu ích → thấy mạnh lên → thử thách khó hơn. Hoạt động tồn tại vì sao, học/kiếm gì, trùng lặp gì, chi phí/thời gian hợp lý không. Hiện giá trị, xác suất/pity rõ; tránh áp lực hoặc che giấu chi phí.

## Đường dữ liệu
- Fresh guest chỉ Bé An, không unlock toàn bộ ngoài QA fixture; giữ save/roster cũ. Đừng chạm account production, nạp tiền hoặc dữ liệu thật.
- Nếu sửa thưởng, tìm owner transaction, accepted battle session/context, command/receipt identity. Logic kinh tế không nằm trong CSS.
- Test before→after: tài nguyên, roster/gear UID, phí, progression, report/mail. Mỗi hành động hợp lệ chỉ thưởng/trừ một lần; retry/reload/replay callback không duplicate. Save fail có recovery.
- Săn Boss: hai trận cùng boss/ngày là attempt độc lập, rollover đúng boss/ngày gốc; reward/gear/pity/mail atomic. Hành Tẩu: voyage ID phân biệt run, floor nhận đúng Ấn/blessing, advance, loss không thưởng. Tháp: rule hiển thị khớp min(5, team size), toggle riêng, accepted floor/trial. Giáo Trường: thắng/thua về hall, phí đúng live, thắng thưởng/thua không.
- #661, #678, #646, #677, #680 là ví dụ lịch sử logic return/receipt; main hiện tại và test thật mới xác thực.

## Hiệu năng theo thứ tự người chơi gặp
1. Màn tải: nền + % hiện ngay, không chờ toàn roster. Ưu tiên shell/loading, starter Bé An, màn đầu.
2. Vào game sớm; tải ngầm theo progression, route, nhu cầu. Throttle khi combat/UI bận, không block input.
3. Ảnh nén chất lượng hợp lý, cache atlas chung, preload thật cần, lazy load tướng/màn chưa gặp. Không cache trùng/decode hàng trăm ảnh cùng frame. Xem network, image decode, long task, FPS/memory.
4. Đo cùng viewport/throttling/cache/fixture trước-sau. Báo time-to-visible shell, time-to-interactive, bytes/request, frame drop. Test cold/warm và save mới/cũ; nêu physical Safari chưa test.

## Ma trận tự chơi
- Ải 1-1, sau trận, chiêu mộ/unlock, save reload; giữ roster cũ.
- Giáo Trường/Rèn Binh: thắng/thua frame/direct, về đúng; nâng cấp ×1/×5, chi phí/số tăng, không trừ stamina ngoài trận.
- Tháp: chọn/bỏ/chọn Ấn; trận thật, mốc/Ấn/shard/mail, loss/retry.
- Hành Tẩu: chọn lối/Phúc Duyên thật, thắng tầng 1/advance, run mới, loss/reload. Inspect UI active, đừng nhắm root legacy.
- Săn Boss: real reward SSR nếu fixture pity đúng, so đồ cũ/mới, trang bị chủ động, UID/receipt/phí đúng.
- Rương treo máy: fixture một giờ; preview/claim một lần, nhấn lại/reload không nhận trùng. Đối chiếu rate hiện hành, không hardcode.
- Hắc Thị/Tụ Bảo Các, Bách Bảo Rương, Hoa Đăng, Hòm thư, Nhật ký, Arena, Trợ trận và mọi mode đã sửa: test thao tác thật, locked/empty/insufficient/disabled, số state sống.
- 320×740 và 390×844 mobile; desktop nếu hỗ trợ. Đo action visible/hit target, không nút bị che. Chữ tiếng Việt, 0 unexpected JS exception/asset error.
- CI: đọc workflow thực tế, build/npm test + guardrails/browser QA tương ứng. Full test xanh không thay actual browser. Merge exact head/base/gate đã duyệt; check post-merge main/deploy. Provider quota là lớp deploy riêng.

## Báo cáo
Main SHA / PR head / built revision / browser OS & viewport. Test case, fixture, thao tác, before→after, expected/observed, screenshot/video, JS/assets, reload. PASS/FAIL/NOT_RUN riêng; không gọi Chromium là iPhone vật lý.
