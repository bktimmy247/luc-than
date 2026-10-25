# Thành Chính — palace/cloud art review

Owner requested PR review only; no merge or production promotion.
Baseline: 696a708ca876125b434a74f9b20774714fde55ef.

## Scope
Replace main-city scenery with the selected palace and bright cloud background, reduced mountains. Keep live HUD, icons, navigation, save and gameplay unchanged. The approved composite already contains gateway/stairs, so the obsolete foreground image is removed by the final build patch. Existing legacy source art remains for rollback. This review uses a single composite rather than independent foreground parallax; layer separation can follow owner visual approval.

## Asset provenance
- Source: image generation in owner conversation, compositing owner-selected palace with approved reduced-mountain background.
- Generation: built-in image tool; preview exec-c0fc47b6-400d-4ece-845e-497872a50b1f.png.
- Prompt: preserve exact red/wood palace, teal roofs, lotus medallions, stone gateway and stairs; composite centered over bright blue sky, white clouds, minimal distant mountains; no UI or text; soft mist at base.
- Runtime asset: assets/hub/an-ba-dao/main-city-v1.webp; 941×1672, 105792 bytes, WebP quality 92.

## Acceptance / verification
- Art generation preview visually inspected in conversation.
- Targeted patch tests: 3 PASS locally (PNG and generated lossless-WebP references; preserve controls; idempotency; reject markup drift).
- Full build and npm test: NOT RUN locally, private repository clone authentication unavailable. Await PR CI.
- Full normal-game desktop/mobile browser interaction and console/network checks: NOT RUN.
- Physical iPhone/Safari: NOT RUN.
- Production deployment: NOT REQUESTED / NOT RUN.
- Workflow skills vibelab-build and ticket-board are unavailable in this environment; no board claim/lease or full workflow PASS is asserted.
- Status: DRAFT REVIEW, pending CI and runtime visual evidence. Not merge-ready.

![Selected scene](../../assets/hub/an-ba-dao/main-city-v1.webp)
