# Thêm mã quà tặng người chơi

Hai cách. Mỗi mã mỗi tài khoản một lần.

Danh sách thưởng **tự lớn** khi anh thêm tướng vào `DATA.heroes` hoặc vật phẩm vào registry/item defs. Không cần sửa module mã quà.

Xem list hiện tại (sau live): mở  
`https://hon-viet-mong-gioi-v3-25-4-dinh-loi-gamma.vercel.app/api/gift`  
JSON `rewards.heroes` / `rewards.items` / `rewards.pets` / `rewards.currencies`.

## Cách 1 — Vercel

Settings → Environment Variables → `GIFT_CODES` (Secret, Production + Preview) → Redeploy.

```json
{"ANH20":{"label":"Sự kiện Lục Ảnh","shards":{"luc_anh":20},"items":{"equipment.weapon.ssr":1},"pets":{"kim-quy":1},"gems":80}}
```

## Trường thưởng

| Field | Ý | Tự bổ sung từ đâu |
|---|---|---|
| `gold` `gems` `stam` `tinh` `hoat` `so` `essence` | Tiền / nguyên liệu | Cố định |
| `shards` | Mảnh tướng `{ "id": số }` | Mọi id trong `DATA.heroes` (12 nay, 72 sau) |
| `items` | Vật phẩm `{ "id": số }` ghi `P.bag` | Equipment registry + `DATA.items.defs` mới |
| `pets` | Pet `{ "id": 1 }` | `ACCOUNT_PETS` + pet mới |

Tướng mới: thêm vào roster/`DATA.heroes` rồi dùng đúng `id` trong `shards`.  
Vật phẩm mới: thêm registry/defs rồi dùng đúng `id` trong `items`.

## Cách 2 — `gift-codes.json` trong repo

Commit / bảo em push. Env Vercel đè file nếu trùng mã.
