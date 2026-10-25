# Thành Chính — Đệ Nhất Sơn Trang

Owner selected the lakeside wuxia manor mockup with a lowered stone sword, clear upper icon areas and lowered right pine. PR review only; no merge or production promotion.

## Runtime change
Final build patch replaces the old city art and removes duplicate foreground gateway. HUD, buttons and gameplay stay live. Single composed image, no independent foreground parallax. Baseline main: 696a708ca876125b434a74f9b20774714fde55ef.

## Asset provenance
Built-in image generation. Approved UI mockup: exec-2fda4bca-2085-436a-a66c-0066ddb2f264.png. Environment-only extraction: exec-c8e55774-b630-4a00-9ac9-5f2427c1f029.png. Prompt: remove all UI/browser/text; retain lakeside martial manor, stone gate, courtyard, blue-gray roofs, lowered sword at left and lowered pine at right, clear upper sky; reconstruct covered environment and lower approach. Generated extraction is approximate, not pixel-identical to mockup.
Runtime: assets/hub/an-ba-dao/main-city-manor-v2.webp, 941x1672, 266148 bytes, WebP quality 92. No UI baked into asset. Supersedes palace version.

## Verification
- Inspected generated clean environment: no visible UI/text, lowered sword, clear upper side icon areas.
- 3 targeted patch tests PASS locally after asset path change.
- Full build/npm test and real desktop/mobile game screenshot/interactions: NOT RUN locally; private clone unavailable. Await new PR CI.
- Physical Safari/iPhone: NOT RUN.
- Production: NOT DEPLOYED by agent.
- Workflow skill/ticket-board unavailable; no claim/lease/full gate PASS asserted.
- DRAFT REVIEW; runtime aesthetic acceptance pending.

![Current scene](../../assets/hub/an-ba-dao/main-city-manor-v2.webp)
