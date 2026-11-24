# Bạch Hổ Sát Thần — Bản năng săn mồi + Hổ Ấn

Owner chọn ngày 24/11/2026 (09:06): làm cả hai cơ chế.

## Luật (src/domain/combat/splus-mechanics.mjs, hằng số `BACH_HO`)

| Cơ chế | Luật | Số |
|---|---|---|
| Chọn mồi | Basic và Tuyệt kỹ luôn nhắm địch có % máu thấp nhất (bỏ qua chiến thuật "Ưu tiên mục tiêu" của đội; vẫn tôn trọng Khiêu khích và Ẩn thân như mọi tướng S+) | — |
| Săn mồi | Mục tiêu dưới `preyHp` máu nhận thêm `preyBonus` sát thương | 30% / +25% |
| Hạ gục | Giết được con mồi thì vồ ngay con mồi kế (máu thấp nhất) một đòn thường; tối đa 1 lần mỗi hành động | 110% |
| Hổ Ấn | Mỗi Basic (và cú vồ) để 1 vết vuốt, tối đa `maxMarks`, mất sau `markTurns` hiệp | 3 vết / 3 hiệp |
| Nổ Hổ Ấn | Tuyệt kỹ tiêu hết vết trên mục tiêu, nổ thêm `burstPerMark` × số vết | 40%/vết |

Số liệu là đề xuất, CHƯA chạy cân bằng (scripts/combat-balance-benchmark.mjs) — chỉnh ở `BACH_HO`.

## Sự kiện cho host/animation
`preyHunt` (đòn trúng con mồi), `pounce` (vồ sau hạ gục, `fromId`), `hoAn` (`stacks`), `hoAnBurst` (`consumed`). HUD có mục `hoAn` (icon `hoAn` chưa có ảnh).

Tích hợp 720p ở đợt 7 (24/11/2026), mốc mắt chân dung [60,22,8].

## Chưa làm
- Icon `hoAn` + chữ nổi trên battle.html cho các sự kiện trên.
- Mô tả skill trong hero.json/brief vẫn là bản scaffold ("hóa hổ trắng khổng lồ"); clip thật là hồn bạch hổ hiện sau lưng.
