# Màn Bày trận — visual pass 2026-09-09

## Scope

Lát cắt này tiếp tục đúng luồng chủ dự án đã mô tả: Chinh chiến → Xuất chiến → Bày trận → Xuất trận. Chỉ chỉnh lớp trình bày của màn Bày trận; owner save đội hình, validator đội 1–6, tích xanh thêm/bỏ và kéo đổi vị trí vẫn dùng nguồn hiện có.

## Đã cập nhật

- Header Bày trận có đối chiếu lực chiến người chơi/đối thủ, tên đối thủ và số slot đang dùng.
- Slot tướng trên battlefield phản hồi slot đang chọn bằng trạng thái aria và highlight; canvas battlefield vẫn là lớp hiển thị nhân vật.
- Thẻ dự bị giữ đủ năm cột trên mobile, có badge cấp bậc/hệ khi dữ liệu có, cấp tướng và trạng thái Đang ra trận.
- Tích xanh của tướng đã triển khai vẫn là affordance chính để bỏ tướng; bấm dự bị vẫn thêm tướng theo logic cũ.
- CSS dùng cùng ngôn ngữ vàng/ngọc/lục của màn game, có safe-area và breakpoint nhỏ.

## Source và preview

- Branch: `work/l12-preparation-ui-20260909`
- Source commit: `74b39762f048422932e2fe269fca6466e0e84982`
- Documentation commit: `26cf0b31850f17e7d21e08b2b73562726cb44064`
- Files: `src/ui/campaign-scene.js`, `src/ui/campaign-scene.css`
- Preview: https://luc-than-ofuzhksre-cuong-duc-ai-s-projects.vercel.app
- Deployment: `dpl_2J4qafuJBCUFqitf9ygBoNhLCgv3`, READY, exact source commit and documentation parent SHA verified; later evidence-only commits do not change this preview.
- Vercel build log: Build Completed in 5s.

## Review status

- JavaScript parse check: PASS.
- Preview build: READY.
- Mobile/Safari/device viewport: NOT_RUN; available browser backend has no viewport emulation.
- Full pointer/touch visual pass: pending manual review on the preview.
- Production: unchanged; this branch has not been merged to main.

Giữ nguyên các cơ chế thời lượng phân số ở trạng thái REVIEW; lát cắt UI này không làm tròn hoặc đổi combat timing.
