# Mid-battle audio interruption

Baseline: main ebe7b8596f91a9846822d144330d5b345eb9d19f. Source review only; no merge or deployment.

User reports a screen flash followed by lost sound during battle. This patch fixes a reproduced recovery gap, not a proven explanation for that screen flash. Full-document reload, device memory termination and physical Safari remain unverified.

The shared audio owner previously retried only on gestures and foreground visibility changes. An already-unlocked context becoming interrupted while visible stayed interrupted. A rejected retry also cleared the flag used to decide whether to retry on foreground.

The existing owner now listens to its device state changes, attempts recovery while visible after a successful unlock, and keeps recovery eligibility separate from current readiness. One pending recovery is shared, with no polling or page replacement. Real gestures retain their synchronous resume path. Music source, volume and per-battle SFX ownership are preserved.

RED: two new generated-manager tests failed on baseline. GREEN: 17 focused tests pass, covering visible interruption, rejected recovery then foreground, hidden/never-unlocked devices and existing one-device/music/mute contracts.

Scoped CI runs the full normal build/test suite and existing full-game audio browser audit with two suspensions during each of two battles on desktop and iPhone-platform Chromium. It checks the same context, music source, iframe document, one original trusted gesture and working SFX, then the existing result/return/re-entry flow. Chromium suspension is not physical WebKit interruption or device listening evidence. Screenshots/report are emitted in logs because artifact quota is already exhausted.

The earlier direct-skill exit counter assertion and result-motion desktop assertion are separate open findings; this change does not relax those tests or claim to fix them.
