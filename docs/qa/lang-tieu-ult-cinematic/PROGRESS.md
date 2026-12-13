# Lăng Tiêu — ultimate cinematic (full-screen wrapper)

Mẫu cinematic toàn màn hình cho ultimate, thử trên Lăng Tiêu. Wrapper là opt-in:
`battle.actions.ultimate.cinematic` trong `hero.json`; không có block này thì
đường vẽ cũ giữ nguyên (Chu Tước `area.sweep`, Bạch Hổ `lunge.mode:"pounce"`,
Kim Ô `solar` không bật cinematic).

## Gộp main sau #514–#519

- Merge `origin/main` (665ee8e, gồm #514–#519) vào nhánh, xung đột duy nhất ở
  `battle.html` — khối sinh `AUTHORED_HEROES` bị cả hai bên sửa.
- Giữ nguyên cả hai phía: lấy `battle.html` của main rồi chạy
  `node scripts/hero/resync-authored-runtime.mjs` để sinh lại khối runtime từ
  `src/runtime/authored-hero.js` đã auto-merge (có cả cinematic wrapper, solar,
  pounce, sweep). Không hand-merge file sinh.
- Không đổi tham số của ba ultimate cũ.

## Kiểm chứng sau gộp (13/12/2026)

- `npm run build`: PASS (HERO DOCTOR PASS, gồm `lang_tieu`, `kim_o_chien_than`,
  `bach_ho_sat_than`, `chu_tuoc_hoa_than`).
- Test: 3013 tests / 2994 pass / 19 fail — đúng nhóm fail có sẵn, không phát sinh
  fail mới (baseline `C:/lt/qa-baseline/tests.log`).
- Smoke `record.mjs` (4 tướng, 1280×720, headless Chrome, dist build):
  - `lang_tieu`: cinematic bật, release/vfx-end đúng, 0 lỗi JS, 0 frame đen.
  - `chu_tuoc_hoa_than`: sweep-hit 3 mục tiêu, 0 lỗi JS, 0 frame đen.
  - `bach_ho_sat_than`: stage pounce-anticipate → release → pounce-return, 0 lỗi.
  - `kim_o_chien_than`: solar-shaft 3 tia, 0 lỗi JS, 0 frame đen.
  - Cả 4: frame cuối trùng khung idle (lệch ~4/255), không kẹt camera/overlay.

STATUS: MERGEABLE — đã gộp main (#514–#519), build + test + smoke 4 tướng PASS, chờ review (không merge).
