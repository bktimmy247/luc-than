# Thêm mã quà tặng người chơi

Hai cách. **Không cần sửa game.** Mỗi mã mỗi tài khoản một lần.

## Cách 1 — Vercel (mã bí mật, nhanh)

1. Mở project gamma trên Vercel → **Settings** → **Environment Variables**.
2. Key: `GIFT_CODES`
3. Type: **Secret**
4. Value (một dòng JSON). Ví dụ sự kiện mảnh tướng:

```json
{"ANH20":{"label":"Sự kiện Lục Ảnh","gold":1000,"gems":80,"stam":20,"shards":{"luc_anh":20},"tinh":30}}
```

5. Environments: **Production** + **Preview**
6. Save → Deployments → bản Production đang Ready → **⋯** → **Redeploy**

Mã chỉ chữ/số. `ANH-20` = `ANH20`. Env **đè** file nếu trùng tên.

## Trường thưởng (chỉ ghi cái cần)

| Field | Ý |
|---|---|
| `label` | Tên hiện khi đổi |
| `gold` | Vàng |
| `gems` | Ngọc |
| `stam` | Thể lực |
| `tinh` | Tinh (rèn) |
| `hoat` | Hoạt |
| `so` | Sò |
| `essence` | Tinh hoa mộng |
| `shards` | Mảnh tướng `{ "id_tuong": số }` |

### ID 12 tướng live

`ong_hang_pho` `thay_mo` `lac_yen` `cung_thu_tre` `co_dao_ganh_hoi` `phong_tu` `thuy_nuong_roi_nuoc` `hong_lien_dao_nuong` `thach_quyen` `dinh_loi` `luc_anh` `to_diep`

Ví dụ chỉ mảnh, không vàng:

```json
{"PHO10":{"label":"Mảnh Ông Phở","shards":{"ong_hang_pho":10}}}
```

Nhiều tướng một mã:

```json
{"WAVE1":{"label":"Quà wave","shards":{"luc_anh":15,"thay_mo":10},"gems":200,"tinh":50}}
```

72 tướng (wave sau): ghi đúng `id` lúc mở, cùng field `shards`.

## Cách 2 — file trong repo

Sửa [`gift-codes.json`](../gift-codes.json). Commit / bảo em push.

## Người chơi

Hồ sơ (bấm Ông Phở) → **Mã đổi** → gõ mã → Xác định.

Mã cũ: `MONGGIOI` `ONGHANGPHO` `XOMDEM` `CATRUCDEM` `LUCTHAN` `THANHCHINH`.
