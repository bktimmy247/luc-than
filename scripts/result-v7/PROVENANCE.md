# Result screen v7 art provenance

Backdrop: no new art. The screen shows the arena the battle was fought in (`window.__HV_BATTLE_MAPS.source()`, from `assets/battle/backgrounds-v1/`), warmed for victory and drained of colour for defeat with CSS. Fallback: `20-san-hoi-mua-vang.png`.

Panels and buttons: the Giang Hồ Đồ kit already in the game (`assets/ui/kit/ghd/`): `plaque.webp` (MVP name), `card.webp` (reward and tip panel, 9-slice), `btn-red.webp` and `btn-jade.webp`.

Baked by scripts in this folder (Pillow + numpy), from repo art only:

- `assets/result-v7/title-*.webp` (`bake.py`): "Chiến Thắng" and "Thất Bại" in Lobster (SIL Open Font License 1.1, Google Fonts `ofl/lobster`); the defeat title sits on a darkened `assets/ui/expedition/ribbon-warm.webp`.
- `assets/result-v7/icons/*.webp` (`bake_icons.py`): reward and tip icons in the bag's item-icon family. The gold frame is cut from `assets/result-victory-v6/tinh-thong.png`; contents come from `assets/items/materials/gold.png`, `assets/ui/menu-v3233/icons/resource-gem-imagen.png`, `assets/result-icons-art/hero-shard-imagen.png` and `assets/result-defeat-v4/*.png`. Tinh Thông and Sách EXP are the bag's own icons resized.

Rays: `assets/vfx/bach-nhan-dong-nhan/vfx-bd-light-372dfa82.webp`. No AI generation, no new sound.
