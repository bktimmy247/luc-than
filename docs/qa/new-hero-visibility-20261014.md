# New hero visibility — review

Baseline main: ebe7b8596f91a9846822d144330d5b345eb9d19f.

Scope: route Ky Van and Tieu Phong body rendering through the existing shared
visibility cache; preserve timings, scale, position, mirroring, combat and assets.
The cache holds six shared hero snapshots (7.5 MiB maximum versus 5 MiB for four),
not six animation sheets. This is a bounded canvas allocation, not total device RAM.
Action/VFX readiness remains owned by existing leases. Cold first load still needs
a real ready image; no replacement hero is drawn. Defeated units never use standing
or the living-body snapshot. Page teardown uses the existing cache clear handler.

Local RED: eight regression cases failed on main (no snapshot; false paint success).
Local GREEN: 17 focused tests passed after the change, covering both heroes and teams,
forced missing images, reload, battle-ID change and cache teardown/recreation.
These are VM tests, not proof of successful campaign settlement/re-entry.

Full normal build, repository suite and browser renderer checks are assigned to
the PR workflows. Browser QA forces image-unavailable responses after real images
have painted, checks body snapshot draws and recovery, then completes an ultimate.
This is not physical low-memory eviction or iOS crash certification.

Physical iPhone/iPad, total RAM and production: NOT_RUN. No merge authorized for this
change yet. Existing unavailable VibeBuilder/VibeLab/ticket-board exception from the
conversation is retained; no ticket status is fabricated.
