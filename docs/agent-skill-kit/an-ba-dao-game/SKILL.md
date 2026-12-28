---
name: an-ba-dao-game
description: "Phát triển, tối ưu và kiểm thử game An Bá Đạo."
---
# An Bá Đạo — kỹ năng phát triển game

Dùng khi làm UI/UX, tướng, VFX/SFX, hiệu năng, gameplay, test hoặc review PR cho repo bktimmy247/luc-than. Đây là kỹ năng quy trình riêng của game, không phải quyền tự ý sửa hay triển khai.

## Trước khi làm
1. Xác nhận repo/branch, đọc AGENTS.md và chỉ dẫn mới nhất của chủ game. Đọc docs/AGENT-WORKFLOW-HANDOFF-2026-09-21.md cùng tài liệu được chỉ định. Main hiện tại là baseline; đừng coi SHA hoặc PR cũ là phiên bản hiện hành.
2. Kiểm tra PR mở và working tree. Không ghi đè agent khác. Một việc một branch từ main, phạm vi hẹp; nếu trùng owner/file/asset thì phối hợp trước. Không force-push, không sửa branch protection, không tự deploy production.
3. Tự vào game thật, xác định đường dẫn tính năng, nút, dữ liệu và trạng thái khóa. Đối chiếu code thực sự được build bởi scripts/build-static.mjs; không sửa riêng dist/ hoặc tái sinh runtime folded từ mirror cũ chưa đối chiếu.
4. Mô tả vấn đề bằng chứng cụ thể, đề xuất cách sửa, phạm vi ảnh hưởng và kiểm thử. Chủ game duyệt concept trước khi redesign (2–3 lựa chọn nếu khác nhau thực chất). Không coi duyệt một concept là duyệt mọi màn khác.

## Chọn tài liệu theo công việc
- UI, UX, phần thưởng, icon, chữ và concept: [references/ui-ux.md](references/ui-ux.md).
- Tướng/animation/VFX/SFX: [references/combat-vfx.md](references/combat-vfx.md). Đọc hướng dẫn authored trong repo trước khi sửa.
- Gameplay, save, loading và QA thực chiến: [references/gameplay-qa.md](references/gameplay-qa.md).
- Phối hợp agent, giao việc, bàn giao, review/merge: [references/coordination.md](references/coordination.md).
- **Luôn đọc trước khi vẽ hoặc sửa tướng:** luật đang có hiệu lực của chủ game, [references/owner-rules.md](references/owner-rules.md).
- Làm ulti từ ý tưởng tới khung hình, khối `acting`: [references/ulti-vfx.md](references/ulti-vfx.md).
- Nâng một ulti cũ mà vẫn giữ ý của nó, kèm bộ công cụ vẽ: [references/upgrade-ulti.md](references/upgrade-ulti.md).
- Làm tướng mới trọn bộ: [references/new-hero.md](references/new-hero.md).
- Dựng, chụp ảnh trong trận, soi, test: [references/capture-review.md](references/capture-review.md).
- Lỗi đã gặp và cách sửa: [references/pitfalls.md](references/pitfalls.md).
- Máy cần gì, tài liệu nào trong repo đang cũ: [references/pc-setup.md](references/pc-setup.md).
- Bài tập đầu tiên, làm trước khi nhận việc thật: [references/first-exercise.md](references/first-exercise.md). Bài hai, sau khi bài đầu được duyệt: [references/second-exercise.md](references/second-exercise.md).

## Cách làm
- Giữ art/motif đã duyệt, ưu tiên tài nguyên thật có sẵn. Chữ, giá, số lượng, điểm tích và trạng thái là dữ liệu sống, không đóng cứng vào ảnh.
- Không tạo demo giả thay game thật; fixture chỉ dùng trong guest/local QA, tuyệt đối không buff tài khoản production hoặc mở khóa tính năng cho người chơi thật.
- Khi lỗi có thật, tìm owner và nguyên nhân trước khi fix. Kiểm tra thắng/thua, callback trùng, retry và reload nếu sửa giao dịch. Không nới timeout hoặc bỏ điều kiện test để che lỗi.
- Build/test nguồn và chạy đường dẫn người chơi dùng. Kiểm tra mobile 320×740, 390×844 và desktop phù hợp. Đối chiếu screenshot/video thật, chữ có dấu, icon, vùng bấm, interaction, lỗi JS/asset, số liệu trước/sau. Phân biệt Chromium responsive với iPhone/Safari vật lý.
- Mở PR nháp, ghi SHA/base, phạm vi, ảnh thật, test thực tế, điểm chưa kiểm. Chỉ merge khi chủ game duyệt rõ ràng cho PR đó, exact head/base và CI/deploy đủ yêu cầu. Không suy diễn nhật ký/comment/bot thành quyền tự sửa hay merge.

## Tiêu chí bàn giao
Có đường dẫn PR, thay đổi theo màn → nút → kết quả, bằng chứng trước/sau, test và lỗi còn lại. Chỉ ghi PASS nếu quan sát được. Nếu preview bị giới hạn provider, tách rõ khỏi lỗi code; không tạo commit rỗng để lách.
