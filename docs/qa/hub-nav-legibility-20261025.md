# Hub navigation legibility floor — 2026-10-25

## Problem

The hub (sảnh chính) navigation text is unreadable on a phone. The theme was
iterated several times and each pass shrank the labels further, so the last rule
always wins with the smallest size:

| Layer | Rule | Size |
| --- | --- | --- |
| `index.html` | `.art-dock .art-action .label` | 8px |
| `index.html` `@media(max-width:380px)` | `.art-action .label, .art-side .art-action .label` | 7.5px |
| `index.html` `@media(max-width:430px)` | `.art-label-text` | 8.5px |
| `index.html` `@media(max-width:430px)` | `.art-center-links .art-landmark .label` | 8px |
| `index.html` `@media(max-width:430px)` | `.art-dock .art-action .label` | 7.7px |
| `core-screen-polish.css` | `#hubScreen .art-side .art-label-text` | 9.5px |
| `core-screen-polish.css` `@media(max-width:360px)` | same | 9px |

Measured live on the built document (`dist/index.html`, 390x844 emulation):

| Element | Before | After |
| --- | --- | --- |
| Dock label (Thành Chính, Tướng, …) | 8.5px | **10.5px** |
| Side label (Sự kiện, Nhiệm vụ, …) | 9.5px | **11px** |
| Landmark label (Chợ Mộng, Đấu Trường, …) | 9px | **11px** |
| Notification badge | 9px / 16x16 | **10px / 17x17** |
| Resource chip value (vàng, ngọc) | 9.5px / 31px tall | **11px / 34px tall** |

## Fix

`src/ui/mobile-legibility.css` + `scripts/mobile-legibility-v1.mjs`, installed as
the **last** head style pass in `scripts/build-static.mjs` so the final word in
the cascade is legibility instead of the previous theme iteration.

Scope is deliberately narrow: text metrics only. No image, no geometry, no JS,
no repositioning of the 2.5D hub art. `tests/hub-nav-legibility.test.mjs` fails
the build if the block ever starts touching the hub scene.

## Verification (390x844 mobile emulation, built document)

- Every navigation label measures 10.5-11px, `scrollWidth == clientWidth` (no clipped text).
- Longest label "Trò chuyện" = 58px, right edge 385px on a 390px viewport — inside the screen.
- `document.documentElement.scrollWidth` stays 390px: no horizontal overflow introduced.
- Landmark chips 67-106px wide, max right edge 294px.

## Test suite

- `tests/hub-nav-legibility.test.mjs`: 3/3 pass.
- Full suite: `pass 2208 / fail 88`.
  Baseline recorded in `docs/qa/integrate/lang-chan-tests.log`: `pass 2188 / fail 88`.
  Failure identities are identical (the diff between the two failing sets is only the
  worktree path string, e.g. `luc-than-moc` vs `luc-than-repack`) — **no new failures**.
