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

## 3. Shared UI system + first migrated screen (Hòm thư)

Measured while auditing: `src/` holds **54 CSS files**, **34 distinct font sizes**
(117 declarations below 11px), **27 different `hv-*-back` classes** for the same
control and **24** action-button styles. Nothing is wrong with an individual
screen — there is no shared scale to build from, so every feature invented its
own. A 20-screenshot pass over a shipped Vietnamese RPG showed the opposite: that
product is assembled from six repeated patterns, which is why it feels like one
product.

Added:

- `src/ui/design-tokens.css` — one type scale (7 steps, smallest 11px), one
  spacing scale (4/8/12/16/24/32), surfaces/ink/meaning colours, `--ui-touch: 44px`.
  Every token is `--ui-` prefixed so it cannot collide with the old theme vars.
- `src/ui/screen-shell.css` — the six patterns: `.ui-ribbon`, `.ui-close`,
  `.ui-tabs`, `.ui-row`, `.ui-btn--primary/secondary`, `.ui-empty`.
- `scripts/ui-system-v1.mjs` — installs both as the last style pass **before**
  the legibility floor, so a screen may override a shell default but 11px/44px
  still wins.

First screen migrated: **Hòm thư** (`#hvMailRoot`), chosen because it exercises
five of the six patterns with the least business risk.

| | Before | After |
| --- | --- | --- |
| Close control | `‹` text, 44px circle | `✕` (popup semantics), 44x44 `ui-close` |
| Header | plain centred `<b>Hòm thư</b>` | `ui-ribbon` title band |
| Actions | one 34px button in a header card | `Đóng` (secondary) + `Nhận tất cả` (primary), one bottom bar, both 44px |
| Mail item | inline-styled `div.section` | `ui-row`: icon → title → from → body → reward → action |
| Empty state | text "Hòm thư trống." | `ui-empty`: icon + "Hòm thư đang trống" + a sentence telling the player where the first mail comes from |

Measured on `dist/index.html` after the build:

- 0 elements below 11px, 0 tap targets below 44px, no horizontal overflow.
- Empty state renders at 180px tall with both title and guidance hint; the
  primary action correctly disables itself when nothing is claimable.
- Old `hv-*` hooks are kept, so existing handlers and `tests/mail-hall.test.mjs`
  still pass unchanged.

Tests: `tests/ui-system.test.mjs` 5/5 (token scale ascending and 11px floor, all
tokens `--ui-` prefixed, six patterns present, install order, and the migrated
mail markup including the empty state). Full suite `pass 2214 / fail 88` —
same 88 baseline failures, no new ones.

## 4. Hòm thư is a popup, not a takeover (owner request)

The first migration made mail a full-screen screen (`position:fixed; inset:0`
with a cream background). Owner asked for the opposite: a dialog that leaves
Thành Chính visible above and below, with only the surrounding area dimmed.

- `#hvMailRoot` is now the **scrim**: `background: rgba(16,11,6,.62)`, still
  `position:fixed; inset:0; overflow:auto`.
- `.hv-mail-panel` is the card: `max-width:560px`, `max-height:calc(100dvh - …)`,
  `border-radius:16px`, cream `#f3e4c4`, internal scroll on `.hv-mail-stage`.
- `role="dialog"` + `aria-modal="true"` on the card.
- Clicking the dimmed area closes the popup; clicking inside the card does not.
  Delegated on `#hvMailRoot`, never on `document`.
- `body.mail-hall-active #hubScreen{display:block!important}` keeps the hub
  painted behind the scrim — otherwise `showScreen('mail')` hides it and the
  "dimmed area" would be empty body colour instead of the scene.

Measured at 716x1466: panel 560x395 centred, **536px of dimmed hub above and
536px below**, hub art still laid out behind (678x727), scrim
`rgba(16,11,6,0.62)`, close ✕ 44x44.

This matches the pattern already used by two other halls: `#hvChatRoot .hv-chat-panel`
and `#hvBagRoot .hv-bag-panel` are cream cards, not full-screen backgrounds. So
`tests/cream-halls.test.mjs` (L103) was updated for mail from
`#hvMailRoot{…background:#f3e4c4}` to `#hvMailRoot .hv-mail-panel{…background:#f3e4c4}`
— the same contract, moved to the card, which is where the cream surface now is.

Tests: `tests/mail-popup.test.mjs` 3/3 (scrim is translucent, card is capped and
rounded, stage scrolls, dialog semantics, scrim-vs-card click behaviour, no
document listener). Full suite `pass 2217 / fail 88` — the 88 baseline
failures, none new.


