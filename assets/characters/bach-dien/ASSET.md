# Bạch Diện Thần Quân — reference kit (TKT-0152)

Nguồn bible owner 15/09/2026. Pack atlas **chưa có** — đợi video AI + Blender compositor native 480×440 / VFX 440×248.

- ID: `hero_splus_bach_dien` · alias `bach_dien`, `bach-dien`
- Hệ Âm Hồn · Sát thủ phép · hàng sau ô 5/6
- Extra ngoài lưới 42 (7 Âm Hồn giữ nguyên). Không nằm roster 12.
- Ảnh hiện có: chân dung / thẻ / HUD tham chiếu. **Không** atlas giả.
- Chroma animation: `#00FF00`. Isolated character vs VFX. Không Spine runtime.
- SFX sau pack: wav HonVietSfx, không ogg mới, không `new Audio`.

## Review đã chốt

| Bible | Runtime |
|---|---|
| Biến mất 0.5 hiệp | `stealth` 1 hiệp |
| Né đòn thành công | Incoming **miss** (không có % né authored) |
| Đổi 1 mặt nạ | Toggle Hỷ ↔ Nộ, không tiêu charges |
| Thế Thân Chi Diện | Crit vào mình khi còn mặt → miễn đòn, tiêu hết mặt, stealth |
| Khóa hành động + cấm hồi/buff | `stun` + `antiHeal` + `buffBan` 1 hiệp |
| Ult 100 Nộ | `actions.ultimate.cost = 100` |

## File

| File | Status |
|---|---|
| `avatar.webp` | reference bust |
| `card.webp` | reference full-body |
| `hud-icon.webp` | HUD Diện Khúc Luân Hồi |
| `PROMPTS.md` | 8 slot chroma, copy vào tool video |
| `basic/skill.json` `skill1/skill.json` `ultimate/skill.json` | chờ pack |
| `*-atlas.webp` | **cấm giả** cho đến khi owner gửi pack |
