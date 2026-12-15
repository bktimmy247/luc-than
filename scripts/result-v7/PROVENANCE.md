# Result screen v7 art provenance

All files in `assets/result-v7/` are baked by `scripts/result-v7/bake.py` (Pillow + numpy) from art already in this repo:

- `scene-victory-*.webp`, `scene-defeat-*.webp`: crops and grades of `assets/hub/background-v3240/vietnamese-cloud-citadel.png`.
- `title-chien-thang-*.webp`: "Chiến Thắng" set in Lobster (SIL Open Font License 1.1, Google Fonts repo `ofl/lobster`), filled with a fire-gold gradient, bevel, outline and glow, in the style of `assets/ui/summon/title-thien-menh.webp`.
- `title-that-bai-*.webp`: "Thất Bại" in the same font with a steel fill on a darkened `assets/ui/expedition/ribbon-warm.webp`.

The screen also reuses `assets/ui/tower/climb-plaque.webp`, `assets/ui/kit/btn-primary.webp`, `assets/ui/kit/btn-secondary.webp` and `assets/vfx/bach-nhan-dong-nhan/vfx-bd-light-372dfa82.webp`. No AI generation, no new sound.
