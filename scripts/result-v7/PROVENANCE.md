# Result screen v7 art provenance

Backdrop: no new art. The screen shows the arena the battle was fought in (`window.__HV_BATTLE_MAPS.source()`, from `assets/battle/backgrounds-v1/`), warmed for victory and drained of colour for defeat with CSS. Fallback: `20-san-hoi-mua-vang.png`.

Panels and buttons: the Giang Hồ Đồ kit already in the game (`assets/ui/kit/ghd/`): `plaque.webp` (MVP name), `card.webp` (reward and tip panel, 9-slice), `btn-red.webp` and `btn-jade.webp`.

Baked by scripts in this folder (Pillow + numpy), from repo art only:

- `assets/result-v7/title-*.webp` (`bake_titles.py`, since 21/12/2026): "Chiến Thắng" and "Thất Bại" in Alegreya SC Black (SIL Open Font License 1.1, Google Fonts `ofl/alegreyasc`, full Vietnamese coverage), carved gold for victory and steel for defeat; the defeat title sits on a darkened `assets/ui/expedition/ribbon-warm.webp`. Command: `python3 scripts/result-v7/bake_titles.py . assets/result-v7 AlegreyaSC-Black.ttf 900 0.03`. Owner asked for a nicer title font than the first Lobster bake (`bake.py`, 15/12/2026).
- `assets/result-v7/icons/*.webp` (`bake_icons.py`): reward and tip icons in the bag's item-icon family. The gold frame is cut from `assets/result-victory-v6/tinh-thong.png`; contents come from `assets/items/materials/gold.png`, `assets/ui/menu-v3233/icons/resource-gem-imagen.png`, `assets/result-icons-art/hero-shard-imagen.png` and `assets/result-defeat-v4/*.png`. Tinh Thông and Sách EXP are the bag's own icons resized.

Rays: `assets/vfx/bach-nhan-dong-nhan/vfx-bd-light-372dfa82.webp`. No AI generation, no new sound.

## Shared reward icons (owner 15/12/2026, "Đồng bộ luôn")

`scripts/result-reward-icons.mjs` now points every reward id at the framed family in
`assets/result-v7/icons/`. The in-battle reward cards (`RESULT_REWARD_ART_ICONS` in battle.html)
and the campaign AFK chest chips and flying loot (`sceneRewards` in campaign-scene.js and the
afk-chest fragment) use the same files. `icon-hoat-luc` is new: the game's resource energy art
in the same gold frame, baked by `bake_icons.py`. Item cells that already draw their own rarity
frame (mail, jobs, shops, the bag) keep their unframed item art.
