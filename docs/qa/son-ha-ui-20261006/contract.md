# Sơn Hà — UI review contract

Owner: 2026-10-06, build freely including GPT Image; every merge requires explicit owner review. Baseline main 0cf636a. Existing missing Ticket Board waiver retained; no fake ticket/claim. Direct implementation, independent review surface, no production routing/save/combat changes. PR282 remains separate.

Direction: Sơn Hà linh giới, ivory paper / jade / antique bronze / vermilion, original Vietnamese đình and Đông Sơn details. Learn consistency and hierarchy from the provided reference, never copy its assets/trade dress.

A1: Five connected views (Sảnh, Chinh chiến, Tướng, Trận hình, Việc ngày) share live HUD and five-button dock. Campaign shows only current mission; no chapter selector. Canonical hero portraits reused.
A2: Tab changes, hero detail/back, squad selection and primary/secondary actions work; rapid tab changes settle on last selection.
A3: Preview-only rewards claim once, reflect actual demo balance, accessible modal and feedback. Empty/locked/error states explain next action. No localStorage/network save.
A4: Portrait 375/390/430 and desktop 1280: no horizontal overflow, 44px controls, safe areas, reduced motion, no asset/runtime errors. Screenshot review required.
A5: Isolated review URL and downloadable offline preview; visible demo label; help and local report export. Draft PR only, no automatic merge/deployment. Final aesthetic approval belongs to owner.

New assets: generated temple background; full prompt/provenance in assets/ui/son-ha-review/manifest.json. Canonical hero/relic artwork remains untouched. No new hero/animation artwork.
Rollback: remove isolated review files/build-copy step, or close Draft PR; existing game remains unchanged.
