# Đồ Giám scenery review

Baseline: main 512e461994a09b48d67bc562b19c56eb94f5c1e1. Owner requested a working review of the uploaded reference clip's layered hero display. No merge authorized. Backup work canceled by owner.

Scope: the existing roster owner's Đồ Giám tab gains six authored scene treatments, focused hero, four selectable peers, and a profile action. Tướng, sort, all original element filters, full catalog, ownership, detail and dock routes remain. Phong/Thổ retain their actual labels and elements and reuse the Mộng/Kim scenery respectively; combat data never changes.

Art: derives 800×1000 WebP scenery from existing hero-detail backgrounds (Lạc Yên, Bạch Diện, Thủy Nương, Cô Đào, Tố Điệp, Lục Ảnh). Reuses canonical preparation posters, trimming only transparent margins into separate static gallery images. No generated substitute heroes, foreign-game art, color-keying, animation-frame changes or combat atlas loads. Other character master art uses proportional contain; selected art has gentle compositing-only movement, not a new authored idle animation. Reduced motion disables it. Detail animations remain owned by the existing detail screen.

Rendered iteration: initial grid auto rows collapsed the stage and clipped the profile CTA. Explicit max-content rows fixed it. Master artwork for Bạch Diện had an opaque portrait backdrop, so the gallery now derives from the existing transparent preparation poster. Second run cf49444: 1733 tests passed; all nine original filter states, focus, profile opening/return, save preservation and reduced motion passed at 390×844, 620×930 and 1280×800; zero JS exceptions. The workflow failed only on three /api/health 404 probes because its server serves static dist. The scoped QA records these probes separately and still rejects every missing game asset. Final pass pending after peer label spacing and forced locked-state/back-button coverage.

Acceptance: six scene changes; focus selection; owned profile and return; locked state; no save changes; no horizontal overflow; mobile/desktop/ref viewport; reduced motion; no runtime or missing asset errors. Source RED: missing buildCodexStage export. GREEN: selection and six pre-existing route tests passed (8 total). Full build/tests and rendered browser acceptance run in scoped CI; results pending. Physical iOS not tested.

Existing owner waiver applies only to unavailable Vibe Builder/VibeLab/ticket tooling; no ticket status is invented. Current source work is for review, not merge or production.
