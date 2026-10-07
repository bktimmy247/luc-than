# Seamless battle entry — 2026-10-07

Status: REVIEW, Draft PR #287. Owner approval is required before merge.
Baseline: main 32cbbf1f5cdafc281318897398a2c2375e185e81 (approved PR #286).
Runtime: 88b78e4861c89073438abb40db9e419b2813239c.
Branch: fix/seamless-battle-entry-20261007.

## Problem and fix
The host displayed a full-screen green loading panel. The battle document then announced battle-ready before its queued automatic start, revealing the old Hồn Việt intro. Actual browser frame sampling reproduced both failures.

Keep the existing preparation battlefield backdrop through entry, use a small delayed loading label, hide the legacy intro before body paint only for the actual embedded entry contract, and notify readiness after successful beginBattle plus two animation frames. Preserve direct iOS navigation, config transports, audio ownership, combat, settlement, back/error recovery and manual standalone intro.

## Evidence
- RED: Actions 37642122111, QA-only revision 3839c50bec8d22431e132075dd5a734c0203f1c3. Desktop showed full-screen loading and intro; iPad code path showed intro. Automatic screenshots captured the green loader; animation-frame telemetry caught the brief intro.
- GREEN: Actions 37642952382, revision fc020f2c438598f3b8cb6e0fbbaa2a88ebebcfdc. Build and 1676 tests passed. Both entry profiles progressed at least two real actions with no intro/full-screen loader or runtime exceptions under 4x CPU throttling.
- Re-entry: desktop and iPhone code path each entered twice and progressed, no runtime or asset errors.
- Skip: mobile iframe, desktop iframe and direct iPhone paths each completed two real result cycles; no runtime or asset errors.
- Screenshots visually reviewed: desktop transition preserves battlefield backdrop; desktop and iPad battle screenshots show the live fight.
- Followup 88b78e4861c89073438abb40db9e419b2813239c restricts priming to embedded mode (standalone ?autostart=1 retains manual intro); focused 3/3 tests pass. Final clean workflow: 37643712609.

## Limits and handoff
Chromium with iPad/iPhone platform emulation exercises routing; physical Safari/WebKit is NOT_RUN.
No art, formations, targeting rules, battle timing or AFK changes. No production deployment or merge authorized for this PR.
Ticket Board remains unavailable under the existing owner-approved waiver; no ticket status fabricated.

## Final verification
Actions 37643712609 at runtime 88b78e4861c89073438abb40db9e419b2813239c: SUCCESS. Build, 1676/1676 tests, both entry transitions (no interstitial/intro, actual battle progression), two-entry desktop/iPhone loops and three two-cycle skip-result paths passed. Runtime and asset exceptions: zero in re-entry/skip checks. Final iPad battle screenshot visually inspected.

General CI/CD run 37643725308 completed build and 1676 tests, but failed Upload battle VFX evidence because the existing GitHub artifact storage quota is full. This infrastructure failure is NOT a green CI claim. The separate complete seamless-entry workflow passed and retains browser reports/screenshots in its logs. No lint/typecheck script exists in package.json.
