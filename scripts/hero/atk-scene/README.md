# Đòn đánh thường vẽ sẵn
1. `node scripts/hero/atk-scene/bake.mjs <scene>` vẽ cảnh ra `artifacts/atk-scene/<slug>/` (cần `@napi-rs/canvas`, `sharp`; đặt `OUT=artifacts/atk-scene/`).
2. `python3 scripts/hero/atk-scene/sfx.py <slug>` trộn tiếng theo `sfx_recipes.py` (cần `numpy`, `ffmpeg`, tiếng gốc trong `artifacts/snd/raw/{pi,fd}`: gói `sonic-pi-samples` CC0 và `freedoom` BSD).
3. `node scripts/hero/atk-scene/install.mjs <slug>` gắn vào `hero.json`, rồi `node scripts/hero/resync-authored-runtime.mjs`.
   Tướng còn chạy mã riêng (Hồng Thương): thay bằng `install-legacy.mjs <slug>` rồi `python3 scripts/hero/atk-scene/pose-sheets.py <slug>` (cắt đúng các dáng đang dùng, để không đẩy ảnh tướng khác ra khỏi bộ nhớ), sau đó resync. Trận gọi qua `src/runtime/legacy-basic-scene.js`.
4. `python3 scripts/hero/atk-scene/credits.py` cập nhật `docs/SFX-DON-DANH-THUONG.md`.
