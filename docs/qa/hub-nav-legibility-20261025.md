# Hub + screen legibility floor — 2026-10-25

## 1. Hub navigation (sảnh chính)

The hub menu is unreadable on a phone. The theme was iterated several times and
each pass shrank the labels further, so the last rule always wins with the
smallest size:

| Layer | Rule | Size |
| --- | --- | --- |
| `index.html` | `.art-dock .art-action .label` | 8px |
| `index.html` `@media(max-width:380px)` | `.art-action .label, .art-side .art-action .label` | 7.5px |
| `index.html` `@media(max-width:430px)` | `.art-label-text` | 8.5px |
| `index.html` `@media(max-width:430px)` | `.art-center-links .art-landmark .label` | 8px |
| `index.html` `@media(max-width:430px)` | `.art-dock .art-action .label` | 7.7px |
| `core-screen-polish.css` | `#hubScreen .art-side .art-label-text` | 9.5px |
| `core-screen-polish.css` `@media(max-width:360px)` | same | 9px |

Measured live on the built document (390x844 emulation):

| Element | Before | After |
| --- | --- | --- |
| Dock label (Thành Chính, Tướng, …) | 8.5px | **10.5px** |
| Side label (Sự kiện, Nhiệm vụ, …) | 9.5px | **11px** |
| Landmark label (Chợ Mộng, Đấu Trường, …) | 9px | **11px** |
| Notification badge | 9px / 16x16 | **10px / 17x17** |
| Resource chip value (vàng, ngọc) | 9.5px / 31px tall | **11px / 34px tall** |

## 2. Per-screen audit (bấm từng nút)

Every hub button was opened on the built document and its panel measured for
text below 11px, tap targets under 44px, clipped text and elements outside the
viewport. Selectors below were read off the live elements.

| Nút | Panel | Chữ <11px trước | Sau | Ghi chú |
| --- | --- | --- | --- | --- |
| Sự kiện | `#hvFestivalRoot` | 1 | **0** | `.hv-fest-kicker` 10px |
| Nhiệm vụ | `#hvDailyRoot` | 1 | **0** | `.hv-daily-kicker` 10px |
| Hòm thư | `#hvMailRoot` | 0 | **0** | "Nhận"/"Nhận tất cả" cao 34px → **44px** |
| Chợ Mộng | `#hvShopRoot` | 1 | **0** | `.hv-shop-kicker` 10px |
| Lịch Luyện | `#hvLichRoot` | 11 | **0** | `.hv-lich-spoke > small > b` 9px |
| Chinh chiến | `#hvCampaignScene` | 4 | **0** | `.cs-eyebrow` 9px, minimap caption 9px, chest timer 10px |
| Trợ trận | `#hvGearRoot` | 0 | **0** | không có lỗi chữ |
| Tướng | `#hvHeroRosterV4` | **201** | **0** | stars 10px (x4/thẻ), `.v4-level` 10px, `.v4-element` 8px trong vòng 14px, `.v4-cardname` 10px, `.v4-dock button` 10px |
| Thành Chính | tab đang active sẵn | — | — | không phải overlay riêng |

Tap targets: filter dots on Tướng were 31px; an invisible `::after` ring grows
the hit area to **44x44** (verified with `elementFromPoint`: a point 20px above
the dot centre still resolves to that dot) without moving the circle.

`.v4-art` shows up as "clipped" (23 of them) — that is the intended portrait crop
inside the card, not a defect. The 10 elements outside the viewport are the
decorative parallax/veil layers of the hub, also intended.

### Buttons that cannot be opened yet

11 of 20 hub buttons are `is-locked` on a fresh account — Giao việc, Bạn bè,
Mộng Lộ, Săn Boss, Bang Hội, Rèn, Túi đồ, Trò chuyện, Đấu Trường, Gọi Mộng,
Tháp — so their screens could not be audited. They need progression (level /
unlock conditions) to open.

## Fix

`src/ui/mobile-legibility.css` + `scripts/mobile-legibility-v1.mjs`, installed as
the **last** head style pass in `scripts/build-static.mjs` so the final word in
the cascade is legibility instead of the previous theme iteration.

Scope is deliberately narrow: text metrics, tap-target rings and the element
badge box only. No image, no repositioning of the 2.5D hub art, no JS.

## Verification

- Hub at 390x844: all nav labels 10.5-11px, `scrollWidth == clientWidth`,
  longest label "Trò chuyện" 58px ending at x=385 on a 390px viewport,
  `documentElement.scrollWidth` stays 390px.
- Re-ran the per-button audit after the fix: 0 elements below 11px on all
  auditable screens (Tướng 201 → 0, Lịch Luyện 11 → 0, Chinh chiến 4 → 0).
- `tests/hub-nav-legibility.test.mjs`: 4/4 pass, including a guard rail that
  fails the build if this block ever touches hub art or hero card art.
- Full suite: `pass 2209 / fail 88`. Baseline `docs/qa/integrate/lang-chan-tests.log`
  is `pass 2188 / fail 88`; failure identities are identical (the only diff is the
  worktree path string) — no new failures.
