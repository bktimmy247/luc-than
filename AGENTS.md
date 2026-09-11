# Hồn Việt / Lục Thần — hướng dẫn bắt đầu

Đọc `docs/HANDOFF-2026-09-11.md` rồi `docs/LUNA-HANDOFF.md` trước khi sửa game.

Bàn giao mới nhất **11/09/2026**: TKT-0030 Săn Boss REVIEW trên `work/l19-hunt-20260911`. TKT-0028 Gọi Mộng live `4deed0e` (PR #29). TKT-0029 Đấu Trường live `9bd266a` (PR #30). Live `https://luc-than.vercel.app/` đã có Trợ trận 11 nan, Tháp, Mộng Lộ, Chợ Mộng, Gọi Mộng, Đấu Trường. Gợi ý tiếp sau `live`: Lễ Hội. Safari/device vẫn NOT_RUN. Combat V2 42 tướng không phải việc hiện tại.

- **Được tái sử dụng code mẫu theo yêu cầu của anh.** Đọc `docs/HERMES-CODE-REUSE-GUIDE.md`.
- Runtime production được tạo bởi `scripts/build-static.mjs`. Không dùng chỉnh sửa riêng trong `dist/` làm kết quả bàn giao.
- Chạy `npm test` và kiểm tra UI thực tế. Không force push.

## Quy tắc workflow bắt buộc — Vibe Builder + VibeLab

- **vibe-builder** là entrypoint xây sản phẩm.
- **vibe-lab** là gate: contract → ticket → RED → GREEN → evidence → REVIEW.
- Builder không tự chuyển ticket sang MERGED hoặc DONE.
