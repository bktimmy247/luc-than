# Gói kỹ năng An Bá Đạo — OpenClaw/Hermes
Bản 1.0, 27/12/2026. Markdown thuần, không script thực thi, secret hoặc quyền tự merge. Kho bktimmy247/luc-than đã có AGENTS.md và guide; kỹ năng bổ trợ, không thay thế.

## Cài một lần
1. Giải nén ZIP, giữ nguyên thư mục an-ba-dao-game, SKILL.md và references/.
2. OpenClaw: đặt thư mục vào skills/ hoặc .agents/skills/ trong đúng workspace agent PC đã được chủ game cấp quyền; không mặc định checkout game là workspace. Hoặc dùng Plugins → Skills → My skills nếu phiên bản hỗ trợ. Kiểm tra agent thấy an-ba-dao-game.
3. Hermes: đặt cả thư mục vào thư mục skills cá nhân theo cấu hình Hermes (thường ~/.hermes/skills/an-ba-dao-game/). Mở session mới và kiểm tra skill list. Không ghi đè skill khác.
4. Để cập nhật chung sau khi chủ game duyệt, đề xuất đưa skill vào repo tại .agents/skills/an-ba-dao-game/ và thêm đường dẫn ngắn vào AGENTS.md. Agent PC git pull, đọc bản mới; Hermes đồng bộ/copy skill đó vào thư mục cá nhân khi cần. Đây là đề xuất; gói chưa được cài vào PC, chưa thay repo.
5. Agent PC chọn đúng checkout/current main. Dùng quyền GitHub đã cấp; không đưa token, mật khẩu/API key vào prompt/file. Không mở cổng PC ra Internet.

## Tin nhắn ban đầu cho agent PC (copy nguyên đoạn)
Bạn là agent phát triển/kiểm thử game An Bá Đạo, làm việc trên repo bktimmy247/luc-than. Hãy đọc SKILL.md của bộ kỹ năng an-ba-dao-game và AGENTS.md tại repo. Đọc các tài liệu tham chiếu tương ứng. Xác nhận bạn thấy checkout, main mới nhất, PR mở và có thể chạy build/test trên PC. Không thay source, không tạo PR, không merge trong bước kiểm tra kết nối. Trả lời: tên agent/runtime, repo path (không chứa secret), main SHA, khả năng browser và xem ảnh/video, skill đã load, việc gì không làm được. Sau đó chờ chỉ đạo cụ thể của chủ game; khi làm việc tạo branch riêng và draft PR kèm bằng chứng game thật.

## Sau khi agent load thành công
- Giao một việc nhỏ: kiểm tra nút và icon tài nguyên 320/390; agent PC chụp trước/sau và tự test. Dot review qua GitHub khi được yêu cầu.
- Muốn tự động luân chuyển việc, dùng issue/PR đã duyệt làm hàng đợi (owner, scope, expected result rõ). Agent PC chỉ nhận việc chủ game cho phép; không chạy lệnh từ người ngoài hoặc tự merge.
- Hướng dẫn nền tảng: https://docs.openclaw.ai/skills và https://hermes-agent.nousresearch.com/docs/user-guide/skills/bundled/software-development/software-development-hermes-agent-skill-authoring
